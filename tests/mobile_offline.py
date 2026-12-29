"""Run with Playwright Chromium. Use a disposable origin for all autosaves."""
import json, os, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(Path(__file__).resolve().parents[1]),**kwargs)
    def log_message(self,*args):pass

with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server,sync_playwright() as w:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:%d/'%server.server_port
    b=w.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
    c=b.new_context(locale='ja-JP',has_touch=True,is_mobile=True,viewport=dict(width=390,height=844))
    p=c.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(base+'pwa/')
    p.frames[1].wait_for_selector('#mDock')
    p.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    c.set_offline(True)
    p.reload()
    f=p.frames[1]
    f.wait_for_selector('#mDock')
    assert f.evaluate('APP_VERSION')==json.loads((Path(__file__).resolve().parents[1]/'version.json').read_text())['latest']
    f.evaluate("""()=>{add('U');chooseSelection('node',state.nodes.map(n=>n.id));createDomain('V');fit()}""")
    p.wait_for_timeout(300)
    r=f.locator('#drawing [data-domain-label]').first.bounding_box()
    x,y=r['x']+r['width']/2,r['y']+r['height']/2
    d=c.new_cdp_session(p)
    def send(kind,points):
        d.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=a,y=b,id=i) for i,(a,b) in enumerate(points)]))
    send('Start',[(x,y)])
    send('Move',[(x+45,y+55)])
    f.wait_for_function('!!labelDrag?.preview')
    send('Start',[(x+45,y+55),(x+110,y+70)])
    send('End',[])
    p.wait_for_timeout(650)
    assert f.evaluate("!labelDrag&&state.domains[0].pos==='tl'")
    assert not errors,errors
    print('PASS offline and pinch')
