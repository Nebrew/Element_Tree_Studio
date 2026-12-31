"""Local validation state and deterministic release comparison."""
import hashlib, json, os, sys, platform, subprocess, tempfile, tarfile, time
from pathlib import Path
from impact import git
from build import ROOT, build, read, save, digest, filename
from archive import verify, mobile_record
from release import prepare
from audit import storage

def snapshot(root):
    files=git(root,'ls-files','--cached','--others','--exclude-standard','-z')
    h=hashlib.sha256()
    for name in sorted(set(files.split(b'\0'))-{b''}):
        p=root/os.fsdecode(name)
        if p.is_file():h.update(name+b'\0'+digest(p).encode())
    return h.hexdigest()

def cache_key(tree):
    # Only pure stdlib diagnostics. Browser jobs are never eligible.
    return hashlib.sha256(repr((tree,sys.version,sys.platform,platform.platform(),
        digest(Path(sys.executable)),sorted(os.environ.items()),sys.path)).encode()).hexdigest()

def load(path):
    try:return read(path)
    except (OSError,ValueError):return None

def atomic(path,obj):
    tmp=path.with_suffix('.'+str(time.time_ns()))
    save(tmp,obj)
    tmp.replace(path)

def hit(record,key):
    return bool(key and isinstance(record,dict) and record.get('passed') is True and record==dict(key=key,passed=True))

def due(state,now,identity):
    try:
        stamp=state['full']
        ids=state['updates']
        if type(stamp) not in (int,float) or not isinstance(ids,list) or not all(isinstance(x,str) for x in ids) or len(ids)!=len(set(ids)):
            return 'invalid history'
        if state['failed'] is not False:return 'previous failure or interrupted'
        if type(stamp) not in (int,float) or not 0<=now-stamp<604800:return 'seven days or invalid clock'
        if len(set(ids)|({identity} if identity and identity!=state.get('covered') else set()))>=5:return 'fifth update'
    except (KeyError,TypeError):return 'unknown history'

def advance(state,now,identity,full,ok):
    if not ok:return {**(state if isinstance(state,dict) else {}),'failed':True}
    if full:return dict(full=now,updates=[],failed=False,covered=identity)
    return dict(state,updates=sorted(set(state['updates'])|({identity} if identity and identity!=state.get('covered') else set())))

def classify(pivot,paths,root=ROOT):
    """Replay only if the release pair changed. Keep every nonmatching edit."""
    actual=read(root/'releases.json')
    cur=actual['current']
    old=json.loads(git(root,'show',pivot+':releases.json'))
    if cur==old['current']:return paths,None
    verify(root,actual)
    with tempfile.TemporaryDirectory() as tmp:
        stage=Path(tmp)
        with subprocess.Popen(['git','archive',pivot],cwd=root,stdout=subprocess.PIPE) as proc:
            with tarfile.open(fileobj=proc.stdout,mode='r|') as tar:
                tar.extractall(stage,filter='data')
        if proc.wait():raise ValueError('archive failed')
        log=(root/'CHANGELOG.md').read_text()
        notes=log.split('## v',1)[1].split('\n',1)[1].split('## v',1)[0].strip()
        prepare(stage,cur['pc'],cur['mobile'],notes)
        # Compare source against pristine bump before accounting for its generated output.
        expected=read(stage/'releases.json')
        pc=filename(cur['pc'])
        generated=build(root)
        (stage/pc).write_bytes(generated)
        expected['pc'][cur['pc']]['sha256']=digest(stage/pc)
        for p in (root/'src/mobile').iterdir():
            if p.is_file():(stage/'pwa'/p.name).write_bytes(p.read_bytes())
        expected['mobile'][cur['mobile']]=mobile_record(stage,stage/'pwa')
        save(stage/'releases.json',expected)
        def same(a,b):
            return (not a.exists() and not b.exists()) or (a.is_file() and b.is_file() and a.read_bytes()==b.read_bytes())
        return {p for p in paths if not same(root/p,stage/p)},cur['pc']

# Explicit allowlist. Do not infer eligibility from an absence of browser imports.
CACHEABLE={'tests/quality.py','tests/archive.py','tests/impact.py','tests/release_check.py'}

def fingerprint(root,tree,pivot):
    import shutil, sysconfig
    try:
        executable=shutil.which('git')
        if not tree or not executable or not pivot:return None
        h=hashlib.sha256(cache_key(tree).encode())
        for piece in (pivot.encode(),str(root.resolve()).encode(),digest(Path(executable)).encode(),
                      git(root,'--version'),git(root,'config','--list','--null'),
                      repr(sysconfig.get_config_vars()).encode()):
            h.update(len(piece).to_bytes(8,'big')+piece)
        for p in sorted(Path(sysconfig.get_path('stdlib')).glob('*.py')):
            h.update(digest(p).encode())
        return h.hexdigest()
    except (ValueError,OSError,subprocess.SubprocessError):return None

def eligible(cache,key,job):
    return (job in CACHEABLE and isinstance(cache,dict) and
            hit(cache.get(job),key+':'+job) if key else False)
