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
    c=b.new_context(locale='ja-JP',has_touch=True,is_mobile=True,viewport=dict(width=390,height=844))
    p=c.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(9500)
    def load(path):
        p.goto(base+path+'/')
        frame=p.frames[1]
        frame.wait_for_selector('#mDock')
        return frame
    def tap_pair(f):
        box=f.locator('#mDock .elementButton').nth(2).bounding_box()
        for _ in range(2):p.touchscreen.tap(box['x']+15,box['y']+15)
        assert f.evaluate('state.nodes.length===2&&state.edges.length===1')
    f=load('pwa')
    tap_pair(f)
    f.evaluate("()=>{chooseSelection('node',state.nodes.map(n=>n.id));createDomain('V');chooseSelection('node');fit()}")
    p.wait_for_timeout(500)
    session=c.new_cdp_session(p)
    def touch(kind,points):
        session.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]))
    def press(selector,action='hold'):
        box=f.locator('#drawing '+selector).first.bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        touch('Start',[(x,y)])
        if action=='move':touch('Move',[(x+22,y)])
        if action=='pinch':touch('Start',[(x,y),(x+55,y)])
        p.wait_for_timeout(60 if action in ('tap','connect') else 650)
        touch('End',[])
        p.wait_for_timeout(240)
        assert f.is_visible('.appHeader.mEdit.mOpen')==(action in ('hold','connect')),(selector,action,f.evaluate('[domainId,edgeId,mode]'))
    for target,editor in [('[data-domain-label]','#regionEditor'),('[data-edge]','#edgeEditor'),('[data-node]','#nodeEditor')]:
        if target!='[data-node]':
            press(target,'move')
            press(target,'pinch')
            f.evaluate("chooseSelection('node');render()")
            press(target,'tap')
            assert f.evaluate('!!(domainId||edgeId)')
        press(target)
        assert f.is_visible(editor)
        assert not f.is_visible("#membershipDialog"),target
        f.tap('.appHeader .mHandle button')
        p.wait_for_timeout(300)
        print(target,'OK')
    for target,editor in [('[data-domain-label]','#regionEditor'),('[data-edge]','#edgeEditor')]:
        f.tap('#mLink')
        assert f.evaluate("mode==='connect'")
        press(target,'connect')
        assert f.evaluate("mode==='select'") and f.is_visible(editor)
        f.tap('.appHeader .mHandle button')
        p.wait_for_timeout(350)
    assert not errors,errors
    print('PASS')
