"""Prepare a paired release in isolation. No commit or push."""
import argparse, tempfile, shutil, re, subprocess, sys
from pathlib import Path
from archive import archive, verify, mobile_record, number
from build import ROOT, read, save, filename, digest, build
from check_links import check

def next_version(raw,old,phone=False):
    if phone and not raw.endswith('p'):raw+='p'
    fmt=r'(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){1,2}'+('p' if phone else '')
    if not re.fullmatch(fmt,raw) or (number(raw)+(0,))[:3]<=(number(old)+(0,))[:3]:
        raise ValueError('Expected a new version higher than '+old)
    return raw

def freeze(root,v):
    dest=root/('mobile-v'+v)
    dest.mkdir()
    for name in ['mobile.js','mobile.css','lesson.js']:
        shutil.copyfile(root/'pwa'/name,dest/name)
    s=(root/'pwa/index.html').read_text()
    s=re.sub('^<link rel="(?:manifest|apple-touch-icon)".*?\n','',s,flags=re.M)
    a=s.index(" say('オンライン版・オフライン未確認'")
    b=s.index('\n}\nboot().catch',a)
    s=s[:a]+f" say('旧版 v{v} · オンライン専用','Archive v{v} · Online only');"+s[b:]
    s=s.replace('element-tree-studio-pwa-v1','ets-archive-'+v).replace('ets-mobile-project','ets-archive-project-'+v)
    (dest/'index.html').write_text(s)
    return mobile_record(root,dest)

def format_notes(notes):
    """One Markdown bullet per nonblank input line."""
    items = []
    for line in notes.splitlines():
        if not line.strip():
            continue
        body = re.sub(r'^(?:(?:[-*+](?:\s+|$)|[・•]\s*))+', '', line.strip())
        if not body:
            raise ValueError('Empty release note')
        items.append('- ' + body)
    if not items:
        raise ValueError('Missing release notes')
    return '\n'.join(items)


def prepare(root,pc,mobile,notes):
    d=read(root/'releases.json')
    verify(root,d)
    old,prev=d['current']['pc'],d['current']['mobile']
    pc=next_version(pc,old)
    mobile=next_version(mobile,prev,True)
    notes = format_notes(notes)
    d['mobile'][prev]=freeze(root,prev)
    before,after=filename(old),filename(pc)
    files=[root/n for n in ['LICENSE.md','TESTS.md','SPECIFICATION.md','SHORTCUTS.md','editor/index.html','index.html']]
    files.extend(root.glob('website/*/index.html'))
    files.extend(root.glob('tests/*.py'))
    files.extend(root/'src'/n for n in read(root/'src/order.json') if not n.startswith('vendor/'))
    files.extend(root.glob('src/mobile/*'))
    for p in files:
        s=p.read_text()
        t=s.replace(old,pc).replace(prev,mobile).replace(old.replace('.','_'),pc.replace('.','_'))
        if p.name=='pages.js':
            t,count=re.subn(r"(const priorPath=.*?, ')/Element_Tree_Studio_v[\d_]+.html",lambda m:m[1]+'/'+before,t)
            if count!=1:raise ValueError('Check autosave migration')
        if p.name=='maintenance.py':t=re.sub("^OLD = .*","OLD = '"+before+"'",t,flags=re.M)
        if s!=t:p.write_text(t)
    with (root/after).open('xb') as fp:fp.write(build(root))
    for p in root.glob('src/mobile/*'):shutil.copyfile(p,root/'pwa'/p.name)
    save(root/'version.json',{'latest':pc})
    base='https://nebrew.github.io/Element_Tree_Studio/'
    for log,title,path in [('CHANGELOG.md',pc,after),('pwa/CHANGELOG.md',mobile+'（作図本体 v'+pc+'）','pwa/')]:
        p=root/log
        text=p.read_text()
        if path=='pwa/':
            text=text.replace(']('+base+'pwa/)',']('+base+'mobile-v'+prev+'/)',1)
            text=re.sub('> .*?以前は','> ホーム画面への追加とオフライン利用は現行版のみ対応。v'+prev+'以前は',text,count=1)
        pos=text.index('## v')
        p.write_text(text[:pos]+f'## v{title}　[Web版を開く]({base}{path})\n\n{notes}\n\n'+text[pos:])
    d['current']=dict(pc=pc,mobile=mobile)
    d['pc'][pc]=dict(path=after,sha256=digest(root/after))
    d['mobile'][mobile]=mobile_record(root,root/'pwa')
    archive(root,d)
    check(root)
    subprocess.run([sys.executable,'tests/archive.py'],cwd=root,check=True)

def tracked(root):
    return {p.relative_to(root):digest(p) for p in root.rglob('*') if p.is_file() and not set(p.relative_to(root).parts)&{'.git','.artifacts','__pycache__'}}

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--pc',required=True)
    cli.add_argument('--mobile',required=True)
    cli.add_argument('--notes',required=True)
    cli.add_argument('--apply',action='store_true')
    args=cli.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        stage=Path(tmp)/'release'
        shutil.copytree(ROOT,stage,ignore=shutil.ignore_patterns('.git','.artifacts','__pycache__','.venv','node_modules'))
        initial=tracked(stage)
        prepare(stage,args.pc,args.mobile,args.notes)
        result=tracked(stage)
        changes=sorted(p for p in initial.keys()|result.keys() if initial.get(p)!=result.get(p))
        for p in changes:print('write' if p in result else 'move from',p)
        if args.apply:
            for p in changes:
                target=ROOT/p
                if target.is_symlink() or (digest(target) if target.exists() else None)!=initial.get(p):raise ValueError(target)
                if p not in result and digest(target) not in result.values() and not (p.name=='index.html' and (stage/'older_version/mobile'/p).exists()):raise ValueError(p)
            for p in changes:
                if p in result:
                    (ROOT/p.parent).mkdir(parents=True,exist_ok=True)
                    shutil.copyfile(stage/p,ROOT/p)
            for p in changes:
                if p not in result:(ROOT/p).unlink()
            for p in ROOT.glob('mobile-v*'):
                if not any(p.iterdir()):p.rmdir()
            check(ROOT)
        else:print('Dry run only. Add --apply to write.')
