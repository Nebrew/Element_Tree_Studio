"""Capture the same fixture in two builds, with a shared browser and fonts."""
import os, argparse, json, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--out',type=Path,required=True)
parser.add_argument('--against',type=Path)
parser.add_argument('--html',type=Path)
parser.add_argument('--views',nargs='+',choices=['node','region','line','arrow'],default=['node','region','line','arrow'])
parser.add_argument('--mobile-only',action='store_true')
parser.add_argument('--root',type=Path,default=root)
args=parser.parse_args()
root=args.root.resolve()
dest=args.out.resolve()
if args.against and args.against.resolve()==dest:raise ValueError("Use separate folders")
dest.mkdir(parents=True,exist_ok=True)
report={}
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def capture(page,name):
    file=dest/(name+'.png')
    page.screenshot(path=file,animations='disabled')
    if args.against:
        ref=args.against/file.name

        diff=ImageChops.difference(Image.open(ref).convert('RGB'),Image.open(file).convert('RGB'))
        report[name]=diff.getbbox()
        if report[name]:diff.save(dest/(name+'.diff.png'))

with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server,sync_playwright() as w:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:%d/'%server.server_port
    b=w.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
    for phone in ((True,) if args.mobile_only else (False,True)):
        p=b.new_page(locale='ja-JP',viewport={'width':390 if phone else 1440,'height':844 if phone else 960},is_mobile=phone,has_touch=phone,reduced_motion='reduce')
        p.clock.set_fixed_time('2026-01-01T00:00:00Z')
        if args.html:
            p.route('**/Element_Tree_Studio_v*.html',lambda route:route.fulfill(path=args.html,content_type='text/html'))
        p.goto(base+('pwa/' if phone else 'editor/'))
        if phone:p.frame_locator('iframe').first.locator('#mDock').wait_for()
        else:p.wait_for_selector('#drawing',state='attached')
        f=p.frames[1] if phone else p.main_frame
        f.add_style_tag(content="*{transition:none!important;animation:none!important}")
        f.evaluate("""()=>{add('U');add('A');let [a,b]=state.nodes;b.x=a.x+165;b.y=a.y+110;b.tier=2;
        chooseSelection('node',[a.id,b.id]);createDomain('V');
        state.edges=[{...makeEdge(a.id,b.id),ng:true,delink:true},{...makeEdge(a.id,b.id),kind:'arrow',weight:6,bend:65,caption:'A^{2}_{i}'}];render();fit()}""")
        p.wait_for_timeout(1800)
        for theme in ('dark','light'):
            for kind in args.views:
                f.evaluate("""([dark,k])=>{state.dark=dark;chooseSelection(k==='node'?'node':k==='region'?'region':'edge',k==='node'?state.nodes[0].id:k==='region'?state.domains[0].id:state.edges[+(k==='arrow')].id);render();fit()}""",[theme=='dark',kind])
                if phone and kind!='node':f.evaluate("svg.dispatchEvent(new Event('editconnection'))")
                p.wait_for_timeout(780)
                capture(p,('mobile' if phone else 'pc')+'-'+theme+'-'+kind)
                if phone and kind!='node':
                    f.tap('.appHeader .mHandle button')
                    p.wait_for_timeout(320)
        p.close()
    b.close()
(dest/'diff.json').write_text(json.dumps(report,indent=2))
print('Changed frames:',[k for k,v in report.items() if v])
