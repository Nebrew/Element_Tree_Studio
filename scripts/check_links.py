"""Offline checks for project-relative HTML, Markdown and PWA dependencies."""
import re, json
from urllib.parse import urljoin,urlsplit,unquote
from html.parser import HTMLParser
from archive import ROOT, read, verify, filename, keep
from build import build

BASE='https://nebrew.github.io/Element_Tree_Studio/'
class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs=[]
    def handle_starttag(self,tag,attrs):
        self.refs.extend(v for k,v in attrs if k in ('href','src') and v)

def check_notes(history, log):
    sections = re.split(r'^## v', history, flags=re.M)[1:]
    if not sections:
        raise ValueError(f'{log}: missing version heading')
    for section in sections:
        title, *lines = section.splitlines()
        items = [line for line in lines if line.strip()]
        if not items or any(not re.match(r'^- (?![-*+] |[・•])\S', line) for line in items):
            raise ValueError(f'{log} v{title.split("　")[0]}: expected "- " before each note')


def check(root):
    data=read(root/'releases.json')
    verify(root,data)
    pc,m=data['current']['pc'],data['current']['mobile']
    name=filename(pc)
    errors=[]
    def require(ok,detail):
        if not ok:errors.append(str(detail))
    require(build(root)==(root/name).read_bytes(),'Build mismatch')
    require(read(root/'version.json')['latest']==pc,'version.json')
    require("APP_VERSION='"+pc+"'" in (root/name).read_text(),'APP_VERSION')
    require(re.fullmatch(r'\d+\.\d+(?:\.\d+)?p',m),'mobile suffix')
    require(re.fullmatch(r'\d+\.\d+(?:\.\d+)?d',data['development']),'development suffix')
    for k in ('pc','mobile'):
        for v,item in data[k].items():
            require((v in keep(data,k))!=item['path'].startswith('older_version/'),item['path'])
    for file in (root/'src/mobile').iterdir():
        require(file.read_bytes()==(root/'pwa'/file.name).read_bytes(),file)
    for path,token in [('editor/index.html',name),('pwa/sw.js',name),('pwa/sw.js','mobile-'+m+'-'),('pwa/mobile.js','ETS Mobile '+m),('pwa/index.html','ETS Mobile '+m),('LICENSE.md','–v'+pc)]:
        require(token in (root/path).read_text(),path+' missing '+token)
    for p in [root/'index.html',*root.glob('website/*/index.html')]:
        require(name in p.read_text() and 'v'+pc in p.read_text(),p)
    def link(p,ref):
        url=urljoin(BASE+p.relative_to(root).as_posix(),ref)
        if not url.startswith(BASE):return
        path=root/unquote(urlsplit(url[len(BASE):]).path)
        if path.is_dir():path=path/'index.html'
        require(path.is_file(),str(p)+' -> '+ref)
    for p in [root/'index.html',root/'404.html',root/'editor/index.html',*root.glob('website/*/index.html'),*root.glob('*.md'),*root.glob('pwa/*.md'),root/'older_version/README.md']:
        text=p.read_text()
        if p.suffix=='.md':refs=re.findall(r'\]\(([^) ]+)\)',text)
        else:
            parser=Links()
            parser.feed(text)
            refs=parser.refs
        for ref in refs:link(p,ref)
    for item in data['mobile'].values():
        p=root/item['path']/'index.html'
        for ref in re.findall(r"""['"]((?:\.\.?/)+[\w./-]+)['"]""",p.read_text()):link(p,ref)
    for ref in re.findall(r"'(\.\.?/[^']+)'",(root/'pwa/sw.js').read_text()):link(root/'pwa/sw.js',ref)
    for icon in read(root/'pwa/manifest.webmanifest')['icons']:link(root/'pwa/index.html',icon['src'])
    recovery=(root/'older_version/recover.html').read_text()
    for var,key,log in [('desktop','pc','CHANGELOG.md'),('mobile','mobile','pwa/CHANGELOG.md')]:
        routes=json.loads(re.search('const '+var+r'=(\[.*?\]);',(root/'404.html').read_text())[1])
        history=(root/log).read_text(encoding='utf-8')
        check_notes(history, log)
        for item in data[key].values():
            path=item['path']
            require(BASE+path+('/' if key=='mobile' else '') in history,path+' missing history')
            if path.startswith('older_version/'):
                require(path.split('/')[-1] in routes,path+' missing redirect')
                if key=='pc':require(path.split('/')[-1] in recovery,path+' missing recovery')
    if errors:raise ValueError('\n'.join(errors))
    print('PASS links, release inventory and build',pc,m)

if __name__=='__main__':check(ROOT)
