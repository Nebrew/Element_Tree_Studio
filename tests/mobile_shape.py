"""Run with Playwright Chromium. Use a disposable origin for all autosaves."""
import os, threading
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
    c=b.new_context(locale='en-US',has_touch=True,is_mobile=True,viewport=dict(width=390,height=844))
    p=c.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(9500)
    def load(path):
        p.goto(base+path+'/')
        frame=p.frames[1]
        frame.wait_for_selector('#mDock')
        return frame
    f=load('pwa')
    f.evaluate("""()=>{add('U');add('U');Object.assign(state.nodes[1],{tier:3,y:tierY(3),x:state.nodes[0].x});toggleTreeConnection(...state.nodes.map(n=>n.id));chooseSelection('edge',state.edges[0].id);fit()}""")
    f.tap('#mDock button:text-is("Edit")')
    f.select_option('#lineStyle','transparent')
    p.wait_for_timeout(350)
    assert f.is_hidden('#edgeShape')
    for side,result in [(1,'triangle'),(1,'line'),(2,'triangle')]:
        f.tap('#mShape button:nth-child(%d)'%side)
        assert f.evaluate('edge().shape')==result
        assert f.get_attribute('#mShape','data-shape')==result
        assert f.evaluate("""()=>{const t=drawing.querySelector('[data-edge] text'),b=t.getBBox(),r=t.previousElementSibling.getBBox();return t.textContent==='Transparent'&&b.x>=r.x&&b.x+b.width<=r.x+r.width}""")
    f.tap('#mDock button:text-is("Edit")')
    p.wait_for_timeout(350)

    f.tap('#mDock button:text-is("Edit")')
    p.wait_for_timeout(350)

    for width in [20,80,400]:
        f.evaluate('n=>{edge().triangleWidth=n;render()}',width)
        assert f.evaluate("""()=>{const b=drawing.querySelector('[data-edge] text, [data-edge] circle').getBoundingClientRect(),v=svg.getBoundingClientRect();return b.left>=v.left&&b.right<=v.right}""")
    f.evaluate("changeLanguage('ja')")
    f.wait_for_selector('#mShape button:text-is("省略構造")')
    assert '透明' in f.locator('#exportBg option[value=transparent]').inner_text()
    f.evaluate("changeLanguage('en')")
    f.wait_for_selector('#mShape button:text-is("Collapsed")')
    f.evaluate("edge().kind='arrow';render()")
    assert f.is_hidden('#mShape')
    assert not errors,errors
    print('PASS')
