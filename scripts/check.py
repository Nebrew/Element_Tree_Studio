"""Run validations and retain verbose logs only in local artifacts."""
import argparse, json, os, subprocess, sys, tempfile, shutil, time
from pathlib import Path
from build import ROOT, build, read, save, filename, digest
from parallel import schedule
from archive import verify, mobile_record
from policy import snapshot, fingerprint, eligible, CACHEABLE, load, atomic, due, advance, classify
from history import restore
from audit import report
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

def execute(jobs,all_tests,run,expand,*,maximum=1,retry=None,report=None):
    results=schedule(jobs,run,retry,report if report is not None else {},maximum)
    if expand and not all(results.values()):
        for job in sorted(all_tests-set(results)):results[job]=run(job)
    return results

def main():
    cli=argparse.ArgumentParser()
    modes=cli.add_mutually_exclusive_group()
    for key in ('quick','links','ui','full','auto'):modes.add_argument('--'+key,action='store_true')
    cli.add_argument('--base',help='Git branch, tag or commit')
    cli.add_argument('--plan',action='store_true',help='Print selection only')
    for opt in ('no-cache','force','critical','official','shared'):
        cli.add_argument('--'+opt,action='store_true')
    cli.add_argument('--jobs', type=int, choices=range(1,5), default=4,
                     help='Upper bound for independent browser checks (1 = serial)')
    args=cli.parse_args()
    history=ROOT/'.artifacts/history.json'
    started=time.monotonic()
    state=load(history)
    history_head=None
    identity=None
    tree=None
    try:tree=snapshot(ROOT)
    except (OSError,subprocess.SubprocessError):pass
    if (args.critical or args.official) and not args.auto:cli.error('--critical/--official require --auto')
    if (args.base or args.plan) and not args.auto:cli.error('--base/--plan require --auto')
    suites=all_jobs(ROOT)
    pivot=None
    if args.auto:
        try:
            pivot,paths,fallback=changes(ROOT,args.base)
        except (OSError,subprocess.CalledProcessError,ValueError):
            if args.base:cli.error('Cannot resolve base or merge base')
            paths,fallback={'src/'},True
        if pivot and not fallback:
            try:
                remote=git(ROOT,'remote','get-url','origin').decode().strip()
                if remote.removesuffix('.git').endswith(('/Nebrew/Element_Tree_Studio',':Nebrew/Element_Tree_Studio')) or args.shared:
                    history_head,state=restore(ROOT,pivot,state if state is not None or not history.exists() else {})
                    print('History:',history_head)
            except (OSError,ValueError,TypeError,KeyError,AttributeError,subprocess.SubprocessError):
                print('Shared history unavailable; require full checks')
                state=None
        raw=paths
        reason='no main reference' if fallback or not tree else None
        if not reason:
            try:paths,identity=classify(pivot,raw)
            except Exception as exc:reason='release replay failed: '+str(exc)
        if not identity and paths and args.official:identity=tree
        if not args.official:identity=None
        reason=reason or ('critical fix' if args.critical else due(state,time.time(),identity))
        info=plan(paths,reason=reason)
        info['routine']=sorted(raw-paths)
        info['paths']=sorted(raw)
        if args.official:info['jobs']=sorted(set(info['jobs'])|{'tests/release_check.py'})
        info['base']=pivot
        print('Changes:',len(paths),'Features:',', '.join(info['features']),'Reason:',info['reason'] or 'mapped',flush=True)
        if args.plan:
            print(json.dumps(info,ensure_ascii=False,indent=2))
            return 0
    else:
        jobs=['scripts/check_links.py','tests/archive.py']
        if not args.links:jobs+=['tests/quality.py','tests/history_check.py']+['tests/impact.py','tests/release_check.py']
        if args.ui:jobs+=['tests/'+n+'.py' for n in 'annotations domain_snap segments mobile_size mobile_hold tutorial_courses'.split()]
        info=dict(jobs=sorted(suites) if args.full else jobs,views=[],paths=[])
    out=ROOT/'.artifacts'/('check-'+str(time.time_ns()))
    out.mkdir(parents=True)
    print('Selected',len(info['jobs']),'/',len(suites),'Logs:',out,flush=True)
    full=args.full or info.get('full',False)
    info['full']=full
    info.setdefault('reason','manual full' if full else 'manual subset')
    if args.auto or args.full:atomic(history,advance(state,0,None,False,False))
    cache=history.with_name('checks-v2.json')
    key=fingerprint(ROOT,tree,pivot) if tree and args.auto and not (full or args.no_cache or args.official) else None
    cached={} if args.force else load(cache)
    info['seconds']={}
    cache.unlink(missing_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        tmp=Path(folder)
        work=ROOT
        if args.auto and not args.official and 'releases.json' not in info['paths']:
            try:work=preview(ROOT,info['paths'],tmp)
            except Exception as exc:
                print('Preview error:',exc)
                info.update(jobs=sorted(suites),views=sorted(KINDS),mobile_only=False,preview_error=str(exc))
        if 'preview_error' in info:cached=False
        def run(j):
            if eligible(cached,key,j):
                info.setdefault('cached',[]).append(j)
                return True
            begin=time.monotonic()
            ok=run_job(work,out,j)
            info['seconds'][j]=round(time.monotonic()-begin,4)
            return ok
        def retry(job):
            retry_dir=out/'serial-retry'
            retry_dir.mkdir(exist_ok=True)
            begin=time.monotonic()
            ok=run_job(work,retry_dir,job)
            print('Serial retry',job,ok,flush=True)
            return dict(passed=ok,seconds=round(time.monotonic()-begin,4))
        info['parallel']={}
        results=execute(info['jobs'],suites,run,False,maximum=args.jobs,
                        retry=retry,report=info['parallel'])
        print('Peak jobs:',info['parallel']['peak'],flush=True)
        try:
            audit=report(work)
            save(out/'audit.json',audit)
            counts=audit['storage']
            prior=load(history.with_name('storage.json'))
            if pivot:
                listing=git(ROOT,'ls-tree','-rlz',pivot).split(b'\0')
                old=json.loads(git(ROOT,'show',pivot+':releases.json'))
                roots=[v['path'] for k in ('pc','mobile') for n,v in old[k].items() if n!=old['current'][k]]
                sizes=[int(x.split(b'\t',1)[0].split()[-1]) for x in listing if x and any(x.split(b'\t',1)[1].decode()==r or x.split(b'\t',1)[1].decode().startswith(r+'/') for r in roots)]
                prior=dict(files=len(sizes),bytes=sum(sizes),versions=len(roots))
            info['storage']=counts
            info['delta']={k:v-prior[k] for k,v in counts.items()} if prior else None
            print('Storage',counts,'growth',info['delta'])
            info['audit']={k:len(audit[k]) for k in ('shortcuts','translations','review')}
            print(info['audit'])
            if audit['shortcuts']:results['shortcuts']=False
            atomic(history.with_name('storage.json'),counts)
        except Exception as exc:
            print('Audit error',exc)
            results['audit']=False
        if not all(results.values()) and not full:
            for j in sorted((suites-results.keys())|set(info.get('cached',[]))):
                results[j]=run_job(work,out,j)
            info['escalated']=True
            if args.auto:info.update(views=sorted(KINDS),mobile_only=False)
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
                for j in sorted((suites-results.keys())|set(info.get("cached",[]))):results[j]=run_job(work,out,j)
        if 'preview_error' in info:results['preview']=False
    if tree and snapshot(ROOT)!=tree:results['concurrent edit']=False
    if key and fingerprint(ROOT,tree,pivot)!=key:key=None
    finished=time.time()
    if args.auto or args.full or not all(results.values()):
        updated=advance(state,finished,identity,full,all(results.values()) and bool(tree))
        updated['remote']=history_head
        atomic(history,updated)
        info['history']=updated
    if key and all(results.values()):
        atomic(cache,{j:dict(key=key+':'+j,passed=True) for j in CACHEABLE if results.get(j)})
    info.update(official=args.official,snapshot=tree,history_head=history_head,finished=finished,
                elapsed=round(time.monotonic()-started,4))
    print('Reused:',len(info.get('cached',[])),'Elapsed:',info['elapsed'])
    failed=[j for j,v in results.items() if not v]
    info.update(results=results,skipped=sorted(suites-results.keys()))
    save(out/'summary.json',info)
    print('PASS',sum(results.values()),'FAIL',len(failed),'SKIP',len(info['skipped']),failed)
    return int(bool(failed))

if __name__=='__main__':sys.exit(main())
