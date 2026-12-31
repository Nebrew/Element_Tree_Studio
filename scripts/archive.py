"""Maintain the existing Pages layout. Loaders keep their versioned storage keys."""
from pathlib import Path
import re, os, shutil, json
from build import ROOT, read, save, filename, digest

PC=re.compile(r'Element_Tree_Studio_v([0-9_]+)\.html')
def number(v):
    return tuple(map(int,v.rstrip('p').split('.')))

def inventory(root):
    pc={}
    mobile={}
    for folder in [root,root/'older_version']:
        for p in sorted(folder.glob('Element_Tree_Studio_v*.html')):
            v=PC.fullmatch(p.name)[1].replace('_','.')
            if v in pc:raise ValueError(p)
            pc[v]={'path':p.relative_to(root).as_posix(),'sha256':digest(p)}
    for folder in [root,root/'older_version/mobile']:
        for d in sorted(folder.glob('mobile-v*')):
            v=d.name[8:]
            if v in mobile:raise ValueError(d)
            mobile[v]=mobile_record(root,d)
    return dict(pc=pc,mobile=mobile)

def mobile_record(root,d):
    return dict(path=d.relative_to(root).as_posix(),pc=PC.search((d/'index.html').read_text())[1].replace('_','.'),
                hashes={p.name:digest(p) for p in sorted(d.iterdir()) if p.is_file() and p.suffix not in ('.md',)})

def keep(data,kind):
    versions=sorted(data[kind],key=number,reverse=True)
    return set(versions[:data['retention']['recent']])|set(data['retention']['pinned'][kind])

def verify(root,data):
    records=inventory(root)
    records['mobile'][data['current']['mobile']]=mobile_record(root,root/'pwa')
    for kind in records:
        if records[kind]!=data[kind]:raise ValueError('Release files changed: '+kind)
        if max(data[kind],key=number)!=data['current'][kind]:raise ValueError('Stale '+kind)
    if mobile_record(root,root/'pwa')['pc']!=data['current']['pc']:raise ValueError('Mobile core mismatch')

def archive(root,data):
    # Only move releases outside retention. Never relocate a historical archive twice.
    for kind in ('pc','mobile'):
        for v,item in data[kind].items():
            old=item['path']
            if old.startswith('older_version/') or v in keep(data,kind):continue
            new=('older_version/' if kind=='pc' else 'older_version/mobile/')+old
            if (root/new).exists() or old=='pwa':raise ValueError(new)
            (root/old).rename(root/new)
            item['path']=new
            log=root/('CHANGELOG.md' if kind=='pc' else 'pwa/CHANGELOG.md')
            log.write_text(log.read_text().replace('/Element_Tree_Studio/'+old+('' if kind=='pc' else '/'),'/Element_Tree_Studio/'+new+('' if kind=='pc' else '/')))
    for item in data['mobile'].values():
        if item['path']=='pwa':continue
        d=root/item['path']
        p=d/'index.html'
        target=root/data['pc'][item['pc']]['path']
        ref=Path(os.path.relpath(target,d)).as_posix()
        text=p.read_text()
        updated=re.sub(r'(?:\.\./)+(?:older_version/)?'+re.escape(target.name),ref,text)
        if item["path"].startswith("older_version/"):
            updated=updated.replace('"../pwa/','"../../../pwa/')
        if updated!=text:
            p.write_text(updated)
            item['hashes']['index.html']=digest(p)
    lists={k:[Path(i['path']).name for i in data[k].values() if i['path'].startswith('older_version/')] for k in ('pc','mobile')}
    p=root/'404.html'
    s=p.read_text()
    for var,key in [('desktop','pc'),('mobile','mobile')]:
        s=re.sub('const '+var+r'=\[.*?\];','const '+var+'='+json.dumps(lists[key])+';',s)
    p.write_text(s)
    p=root/'older_version/recover.html'
    p.write_text(re.sub(r'for\(const file of \[.*?\]\)', 'for(const file of '+json.dumps(lists['pc'])+')',p.read_text()))
    save(root/'releases.json',data)

if __name__=='__main__':
    d=read(ROOT/'releases.json')
    verify(ROOT,d)
    archive(ROOT,d)
    verify(ROOT,d)
