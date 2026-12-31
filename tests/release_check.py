"""Exercise two real rotations without modifying the checkout."""
from pathlib import Path
import sys, shutil, tempfile
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from release import prepare, next_version
from build import ROOT, digest, read
from archive import verify, number

def advance(v):
    major,minor,*_=number(v)
    return f'{major}.{minor+1}'

with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)/'fixture'
    shutil.copytree(ROOT,root,ignore=shutil.ignore_patterns('.git','.artifacts','__pycache__','.venv','node_modules'))
    first=read(root/'releases.json')
    for _ in range(2):
        current=read(root/'releases.json')['current']
        for v in [current['pc'],'0.0','1.0d','1.0p','../test']:
            try:next_version(v,current['pc'])
            except ValueError:continue
            raise AssertionError(v)
        prepare(root,advance(current['pc']),advance(current['mobile']),'Fixture only')
    data=read(root/'releases.json')
    assert data['pc']['1.84.1']==first['pc']['1.84.1']
    assert data['current']['mobile'].endswith('p')
    for v,item in first['pc'].items():
        assert item['sha256']==digest(root/data['pc'][v]['path'])
    (root/data['pc']['1.84.1']['path']).write_bytes(b'fixture')
    try:verify(root,data)
    except ValueError:pass
    else:raise AssertionError('Mutation not detected')

# Build a real Git baseline and check mixed release and source edits.
from policy import classify,git
from audit import storage
from impact import changes,plan
with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)/'repo'
    shutil.copytree(ROOT,root,ignore=shutil.ignore_patterns('.git','.artifacts','__pycache__','.venv','node_modules'))
    git(root,'init','-q')
    git(root,'add','.')
    git(root,'-c','user.name=test','-c','user.email=t@example.org','commit','-qm','base')
    current=read(root/'releases.json')['current']
    prior=storage(root)
    prepare(root,advance(current['pc']),advance(current['mobile']),'Fixture only')
    assert storage(root)['versions']==prior['versions']+2 and storage(root)['bytes']>prior['bytes']
    def residual():
        return classify('HEAD',changes(root,'HEAD')[1],root)[0]
    assert not residual(),residual()
    with (root/'index.html').open('a') as f:f.write('<!-- real edit -->')
    assert residual()=={'index.html'}
    with (root/'tests/maintenance.py').open('a') as f:f.write('# edit')
    assert plan(residual())['full']
