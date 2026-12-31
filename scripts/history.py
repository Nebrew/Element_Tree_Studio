"""Exchange small, non-executable check summaries via a fast-forward-only ref."""
import json, math, re, sys, time
from pathlib import Path
from impact import git, ROOT, all_jobs
from policy import load, snapshot, due

REF='refs/heads/qa/history'
def sha(root,ref):
    return git(root,'rev-parse','--verify',ref).decode().strip()

def fetch(root):
    git(root,'fetch','--no-tags','origin',REF)
    head=sha(root,'FETCH_HEAD')
    return head,json.loads(git(root,'show',head+':result.json'))

def validate(record,base,now):
    if record.get('schema')!=1 or record.get('main')!=base:
        raise ValueError('missing or stale main history')
    state=record['state']
    if not isinstance(state,dict) or state.get('failed') is not False:
        raise ValueError('unconfirmed success')
    stamp=state['full']
    if type(stamp) not in (int,float) or not math.isfinite(stamp) or not 0<stamp<=now:
        raise ValueError('invalid timestamp')
    if state.get('covered') is not None and not re.fullmatch(r'[0-9a-f]{64}|[0-9]+(?:[.][0-9]+){1,2}',state['covered']):
        raise ValueError('invalid covered identity')
    if due(state,stamp,None) or not all(re.fullmatch(r'[0-9a-f]{64}|[0-9]+(?:[.][0-9]+){1,2}',s) for s in state['updates']):
        raise ValueError('invalid update list')
    return state

def restore(root,base,local):
    # A local failed/interrupted run must never be erased by a remote success.
    head,record=fetch(root)
    try:state=validate(record,base,time.time())
    except (ValueError,TypeError,KeyError,AttributeError):return head,None
    if local is not None:
        if not isinstance(local,dict) or local.get('failed') is not False:
            return head,None
        if local.get('remote')==head:return head,local
    return head,state

def record_for(root,summary,main):
    if not summary.get('official') or summary.get('cached') or summary['snapshot']!=snapshot(root):
        raise ValueError('require uncached official verification of this tree')
    if git(root,'status','--porcelain') or sha(root,'HEAD')!=main:
        raise ValueError('require clean merged main')
    checks=summary['results']
    required=all_jobs(root) if summary['full'] else set(summary['jobs'])
    if not required.issubset(checks) or not all(x is True for x in checks.values()):
        raise ValueError('incomplete or failed verification')
    state={k:summary['history'][k] for k in ('full','updates','failed')}
    state['covered']=summary['history'].get('covered')
    record=dict(schema=1,main=main,state=state,full_run=summary['full'],
                verified=summary['finished'],checks=sorted(checks))
    validate(record,main,time.time())
    return record

def publish(root,summary):
    import subprocess
    def write(data,*args):
        return subprocess.check_output(['git',*args],input=data,cwd=root).decode().strip()
    git(root,'fetch','--no-tags','origin','refs/heads/main')
    main=sha(root,'FETCH_HEAD')
    record=record_for(root,summary,main)
    head,previous=fetch(root)
    if previous==record:return head
    if head!=summary.get('history_head'):raise ValueError('history advanced, revalidate')
    blob=write((json.dumps(record,sort_keys=True)+'\n').encode(),'hash-object','-w','--stdin')
    tree=write(f'100644 blob {blob}\tresult.json\n'.encode(),'mktree')
    commit=write(('ETS checks '+main+'\n').encode(),'commit-tree',tree,'-p',head)
    git(root,'push','origin',commit+':'+REF)
    if fetch(root)!=(commit,record):raise ValueError('history readback mismatch')
    return commit

if __name__=='__main__':
    if len(sys.argv)!=3 or sys.argv[1]!='publish':
        sys.exit('usage: python scripts/history.py publish .artifacts/check-.../summary.json')
    print(publish(ROOT,load(Path(sys.argv[2]))))
