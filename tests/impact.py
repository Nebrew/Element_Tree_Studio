"""Selection rules, working tree discovery and fallback behavior. No browser needed."""
import sys, subprocess, tempfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from impact import plan, changes, all_jobs, KINDS, MATCH
from check import execute

assert 'PROJECT_RULES.md' in MATCH
for p in MATCH:
    assert not plan([p])['full'],p
for p in ['scripts/impact.py','scripts/check.py','src/js/core.js','src/js/files.js',
          'src/order.json','new.js','tests/missing.py','releases.json','src/js/bootstrap.js']:
    assert set(plan([p])['jobs'])==all_jobs(root),p
assert plan(['src/js/ipa.js','src/js/tutorial.js','src/js/nodes.js'])['full']
assert plan(list(MATCH)[:7])['full']
arrow=plan(['src/js/annotations/editor.js'])
assert set(arrow['views'])=={'line','arrow'} and 'export' in arrow['features']
assert {'tests/annotations.py','tests/maintenance.py','tests/mobile_files.py'}<=set(arrow['jobs'])
assert 'tests/ipa_history.py' not in arrow['jobs']
assert 'tests/mobile_size.py' in plan(['src/mobile/mobile.js'])['jobs']
assert 'tests/mobile_preview.py' in plan(['src/mobile/mobile.js'])['jobs']
assert plan(['src/mobile/mobile.js'])['mobile_only']
assert not plan(['README.md'])['views']
assert 'tests/website.py' in plan(['website/en/index.html'])['jobs']
assert set(plan(['src/css/editor.css'])['views'])==KINDS
assert {'arrows','export','regions','layout','links'}<=set(plan(['src/js/nodes.js'])['features'])
calls=[]
def run(job):
    calls.append(job)
    return job!='a'
assert execute(['a'],{'a','b'},run,True)=={'a':False,'b':True}
assert calls==['a','b']
assert execute(['b'],{'a','b'},run,True)=={'b':True}
with tempfile.TemporaryDirectory() as tmp:
    d=Path(tmp)
    def git(*args):
        subprocess.run(['git','-C',tmp,'-c','user.name=fixture','-c','user.email=test@localhost',*args],check=True,stdout=subprocess.DEVNULL)
    git('init','-q','-b','main')
    for f in ['a','b','c']:(d/f).write_text('base')
    git('add','.')
    git('commit','-qm','base')
    git('checkout','-qb','feature')
    git('mv','a','renamed file')
    git('commit','-qm','move')
    (d/'b').unlink()
    git('add','b')
    (d/'c').write_text('working')
    (d/'未追跡').write_text('new')
    assert changes(d)[1]=={'a','renamed file','b','c','未追跡'}
    assert changes(d,'HEAD')[1]=={'b','c','未追跡'}
    (d/'src').mkdir()
    (d/'src/order.json').write_text('["test.js"]')
    (d/'src/test.js').write_text('demo')
    (d/'preview.html').write_text('demo')
    assert 'preview.html' not in changes(d)[1]
    (d/'preview.html').write_text('other')
    assert 'preview.html' in changes(d)[1]
print('PASS impact')

from policy import due,advance,hit
state=advance(None,1,None,True,True)
assert due(None,1,None) and due({},1,None)
assert not due(state,604800,None) and due(state,604801,None)
for i in '11234':
    assert not due(state,2,i)
    state=advance(state,2,i,False,True)
assert due(state,2,'5') and not due(state,2,'4')
failed=advance(state,3,'5',True,False)
assert failed['updates']==state['updates'] and due(failed,3,None)
assert hit(dict(key='x',passed=True),'x')
assert not hit(None,'x') and not hit(dict(key='x',passed=False),'x')
assert not hit(dict(key='x',passed=True),'y')
assert 'tests/layout.py' in arrow['jobs']
assert 'tests/history_check.py' in arrow['jobs']
covered=advance(state,4,'5',True,True)
assert advance(covered,5,'5',False,True)['updates']==[]
