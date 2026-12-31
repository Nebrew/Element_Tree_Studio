"""Run validations and retain verbose logs only in local artifacts."""
import argparse, json, os, subprocess, sys, tempfile, shutil, time
from pathlib import Path
from build import ROOT, build, read, save, filename, digest
from archive import verify, mobile_record
from impact import all_jobs, changes, plan, git, KINDS

def preview(root,paths,tmp):
    # Validate originals before substituting an unreleased build in an isolated copy.
    if not any(p.startswith('src/') for p in paths):
        return root
    data=read(root/'releases.json')
    verify(root,data)
    work=tmp/'preview'
    shutil.copytree(root,work,ignore=shutil.ignore_patterns('.git','.artifacts','__pycache__','.venv','node_modules'))
    pc=data['current']['pc']
    html=work/filename(pc)
    html.write_bytes(build(work))
    data['pc'][pc]['sha256']=digest(html)
    for p in (work/'src/mobile').iterdir():
        if p.is_file():shutil.copyfile(p,work/'pwa'/p.name)
    data['mobile'][data['current']['mobile']]=mobile_record(work,work/'pwa')
    save(work/'releases.json',data)
    return work

def baseline(root,pivot,tmp):
    # Serve only the published entry points from git, never checkout over edits.
    dest=tmp/'base'
    manifest=json.loads(git(root,'show',pivot+':version.json'))
    files=['editor/index.html',filename(manifest['latest'])]
    files+=git(root,'ls-tree','-r','--name-only',pivot,'--','pwa').decode().splitlines()
    for name in files:
        p=dest/name
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_bytes(git(root,'show',pivot+':'+name))
    return dest

def run_job(work,out,job,args=()):
    log=out/(Path(job).stem+('-'+args[0] if args else '')+'.log')
    options=list(args[1:]) if args else []
    with log.open('w') as stream:
        try:
            result=subprocess.run([sys.executable,job,*options],cwd=work,timeout=420,
                         stdout=stream,stderr=subprocess.STDOUT,
                         env={**os.environ,'PYTHONUTF8':'1','PYTHONOPTIMIZE':'0'})
            ok=result.returncode==0
        except (OSError,subprocess.TimeoutExpired) as exc:
            print(exc,file=stream)
            ok=False
    if not ok:print('FAIL',log,log.read_text(errors='replace')[-700:],flush=True)
    return ok

def execute(jobs,all_tests,run,expand):
    results={}
    for job in jobs:results[job]=run(job)
    if expand and not all(results.values()):
        for job in sorted(all_tests-set(results)):results[job]=run(job)
    return results

def main():
    cli=argparse.ArgumentParser()
    modes=cli.add_mutually_exclusive_group()
    for key in ('quick','links','ui','full','auto'):modes.add_argument('--'+key,action='store_true')
    cli.add_argument('--base',help='Git branch, tag or commit')
    cli.add_argument('--plan',action='store_true',help='Print selection only')
    args=cli.parse_args()
    if (args.base or args.plan) and not args.auto:cli.error('--base/--plan require --auto')
    suites=all_jobs(ROOT)
    pivot=None
    if args.auto:
        try:
            pivot,paths,fallback=changes(ROOT,args.base)
        except (OSError,subprocess.CalledProcessError,ValueError):
            if args.base:cli.error('Cannot resolve base or merge base')
            paths,fallback={'src/'},True
        info=plan(paths,reason='no main reference' if fallback else None)
        info['base']=pivot
        print('Changes:',len(paths),'Features:',', '.join(info['features']),'Reason:',info['reason'] or 'mapped',flush=True)
        if args.plan:
            print(json.dumps(info,ensure_ascii=False,indent=2))
            return 0
    else:
        jobs=['scripts/check_links.py','tests/archive.py']
        if not args.links:jobs+=['tests/impact.py','tests/release_check.py']
        if args.ui:jobs+=['tests/'+n+'.py' for n in 'annotations domain_snap segments mobile_size mobile_hold tutorial_courses'.split()]
        info=dict(jobs=sorted(suites) if args.full else jobs,views=[],paths=[])
    out=ROOT/'.artifacts'/('check-'+str(time.time_ns()))
    out.mkdir(parents=True)
    print('Selected',len(info['jobs']),'/',len(suites),'Logs:',out,flush=True)
    with tempfile.TemporaryDirectory() as folder:
        tmp=Path(folder)
        work=ROOT
        if args.auto:
            try:work=preview(ROOT,info['paths'],tmp)
            except Exception as exc:
                print('Preview error:',exc)
                info.update(jobs=sorted(suites),views=sorted(KINDS),mobile_only=False,preview_error=str(exc))
        results=execute(info['jobs'],suites,lambda j:run_job(work,out,j),args.auto)
        if args.auto and not all(results.values()):
            info.update(views=sorted(KINDS),mobile_only=False)
        if info['views']:
            options=['--views',*info['views']]
            if info['mobile_only']:options+=['--mobile-only']
            try:
                if not pivot:raise ValueError('Git baseline unavailable')
                ref=baseline(ROOT,pivot,tmp)
            except (subprocess.CalledProcessError,OSError,ValueError,KeyError) as exc:
                print('Cannot capture baseline:',exc)
                results['git-baseline']=False
            else:
                for tag,folder in [('before',ref),('after',work)]:
                    opts=[tag,'--root',str(folder),'--out',str(out/tag),*options]
                    if tag=='after':opts+=['--against',str(out/'before')]
                    ok=run_job(ROOT,out,'scripts/visual_test.py',opts)
                    results['visual-'+tag]=ok
                    if not ok:break
                if results.get('visual-after'):
                    diffs=read(out/'after/diff.json')
                    info['changed_frames']=[k for k,v in diffs.items() if v]
                    print('Visual:',len(diffs),'Changed:',info['changed_frames'])
            if not all(results.values()):
                for j in sorted(suites-results.keys()):results[j]=run_job(work,out,j)
        if 'preview_error' in info:results['preview']=False
    failed=[j for j,v in results.items() if not v]
    info.update(results=results,skipped=sorted(suites-results.keys()))
    save(out/'summary.json',info)
    print('PASS',sum(results.values()),'FAIL',len(failed),'SKIP',len(info['skipped']),failed)
    return int(bool(failed))

if __name__=='__main__':sys.exit(main())
