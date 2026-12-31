"""Two disposable Git clones, no network or account."""
import json, subprocess, tempfile, time, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from history import fetch, publish, restore, sha, validate
from policy import snapshot, eligible, fingerprint, CACHEABLE

def run(root,*args):
    subprocess.run(['git',*map(str,args)],cwd=root,check=True,capture_output=True)

def rejects(fn):
    try:fn()
    except (ValueError,subprocess.CalledProcessError):return
    raise AssertionError('accepted unsafe history')

with tempfile.TemporaryDirectory() as d:
    base=Path(d)
    repo=base/'writer'
    reader=base/'reader'
    run(base,'init','--bare','-b','main','remote')
    run(base,'clone',base/'remote',repo)
    run(repo,'config','user.name','test')
    run(repo,'config','user.email','test@example.org')
    def commit(msg):
        run(repo,'add','.')
        run(repo,'commit','-m',msg)
    (repo/'source').write_text('a')
    commit('app')
    run(repo,'push','origin','main')
    main=sha(repo,'HEAD')
    state=dict(full=time.time(),updates=[],failed=False)
    run(repo,'switch','--orphan','qa/history')
    (repo/'result.json').write_text(json.dumps(dict(schema=1,state=state,main=main)))
    commit('initial history')
    run(repo,'push','origin','qa/history')
    run(repo,'switch','main')
    run(base,'clone',base/'remote',reader)
    head,loaded=restore(reader,main,None)
    assert loaded==state
    assert restore(reader,main,dict(state,failed=True))[1] is None
    assert restore(reader,'wrong',None)[1] is None
    for bad in (dict(state,full=time.time()+60),dict(state,failed=True),dict(state,updates=['1.2','1.2'])):
        rejects(lambda:validate(dict(schema=1,state=bad,main=main),main,time.time()))
    summary=dict(official=True,snapshot=snapshot(repo),full=False,jobs=['test'],results={'test':True},
                 history=dict(state,updates=['1.2']),history_head=head,finished=time.time())
    rejects(lambda:publish(repo,dict(summary,cached=['test'])))
    rejects(lambda:publish(repo,dict(summary,results={'test':False})))
    updated=publish(repo,summary)
    assert updated!=head and restore(reader,main,None)[1]['updates']==['1.2']
    assert publish(repo,summary)==updated
    rejects(lambda:publish(repo,dict(summary,finished=time.time())))
    key=fingerprint(repo,snapshot(repo),main)
    assert key
    for job in CACHEABLE:
        cache={job:dict(key=key+':'+job,passed=True)}
        assert eligible(cache,key,job)
        assert not eligible(cache,None,job) and not eligible(cache,key,'tests/layout.py')
        assert not eligible(cache,key+'changed',job)
    (repo/'source').write_text('b')
    assert key!=fingerprint(repo,snapshot(repo),main)
    rejects(lambda:publish(repo,summary))
print('PASS history and cache')
