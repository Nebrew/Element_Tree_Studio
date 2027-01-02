"""Bounded concurrency for independent browser subprocesses only."""
from collections import deque
from concurrent.futures import ThreadPoolExecutor, wait, FIRST_COMPLETED
import os
from pathlib import Path

# Long cases first. New jobs stay serial until reviewed for shared state.
ORDER = ['tests/'+name+'.py' for name in """
demo mobile14 mobile_preview site_demo interaction84 mobile_size membership
tutorial_courses mobile_hold domain_snap annotations mobile_files layout
maintenance mobile_offline mobile_shape baseline comparison demo_captions
ipa_history mirror_previous segments updates website
""".split()]


def capacity(cpus, free_mb, load):
    if cpus < 2 or free_mb < 2400 or load >= cpus * .9:
        return 1
    if cpus >= 4 and free_mb >= 4800 and load < cpus * .75:
        return 4
    return 2


def resources():
    """Take the lower of host and visible cgroup v2 limits."""
    try:
        cpus = len(os.sched_getaffinity(0)) if hasattr(os,'sched_getaffinity') else os.cpu_count()
        free = next(int(line.split()[1])//1024 for line in Path('/proc/meminfo').read_text().splitlines()
                    if line.startswith('MemAvailable:'))
        group = Path('/sys/fs/cgroup')
        if (group/'cpu.max').exists():
            quota, period = (group/'cpu.max').read_text().split()
            if quota != 'max':
                cpus = min(cpus, int(quota)/int(period))
        if (group/'memory.max').exists():
            limit = (group/'memory.max').read_text().strip()
            if limit != 'max':
                free = min(free, (int(limit)-int((group/'memory.current').read_text()))//2**20)
        load = os.getloadavg()[0]
        return dict(cpus=cpus, free_mb=free, load=round(load,2), limit=capacity(cpus,free,load))
    except (OSError, StopIteration, ValueError, TypeError, AttributeError, ArithmeticError, IndexError):
        return dict(limit=1, reason='resource data unavailable')


def schedule(jobs, run, retry, report, maximum, probe=resources):
    pending = deque(j for j in ORDER if j in jobs)
    report.update(maximum=maximum, peak=1, limits=[], retries={})
    if maximum == 1 or len(pending) < 2:
        return {j:run(j) for j in jobs}
    results = {j:run(j) for j in jobs if j not in ORDER}
    # A failed precondition warrants conservative scheduling.
    if not all(results.values()):
        results.update((job,run(job)) for job in pending)
        return results
    active = {}
    failures = []
    ceiling = min(maximum,2)
    with ThreadPoolExecutor(max_workers=maximum) as pool:
        while pending or active:
            sample = probe()
            limit = min(ceiling, sample['limit'])
            if not report['limits'] or limit != report['limits'][-1]['workers']:
                report['limits'].append(dict(sample, workers=limit, remaining=len(pending)))
            while pending and len(active) < limit:
                job = pending.popleft()
                active[pool.submit(run,job)] = job
            report['peak'] = max(report['peak'],len(active))
            done,_ = wait(active, timeout=2, return_when=FIRST_COMPLETED)
            for future in done:
                job = active.pop(future)
                results[job] = future.result()
                if not results[job]:
                    failures.append(job)
            # Never cancel in-flight checks when load rises. Drain before refilling.
            ceiling = 1 if failures else maximum
    # Diagnostic retries cannot turn a failed run into a green build.
    for job in failures:
        report['retries'][job] = (retry or run)(job)
    return results
