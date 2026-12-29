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
    p.goto(base+'pwa/')
    f=p.frames[1]
    p.set_default_timeout(4500)
    f.wait_for_selector('#mDock')
    f.evaluate("()=>{add('U');add('I');chooseSelection('node',state.nodes.map(n=>n.id));render()}")
    for region in (False,True):
        if region:
            f.evaluate("()=>{chooseSelection('node',state.nodes.map(n=>n.id));createDomain('V')}")
        p.wait_for_timeout(350)
        if not f.locator('.appHeader.mEdit').count():
            f.get_by_role('button',name='編集',exact=True).first.tap()
        field='#regionSize' if region else '#nodeSize'
        before=f.evaluate('[JSON.stringify(project()),undoStack.length]')
        f.tap(field)
        f.wait_for_selector('#mSizePicker[open]')
        if not region:
            wheel=f.locator('#mSizeWheel').bounding_box()
            d=c.new_cdp_session(p)
            for i in range(6):
                d.send('Input.dispatchTouchEvent',dict(type='touchMove' if i else 'touchStart',touchPoints=[dict(x=wheel['x']+55,y=wheel['y']+163-i*22)]))
                p.wait_for_timeout(55)
            d.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
            p.wait_for_timeout(800)
            assert int(f.get_attribute('#mSizeWheel','aria-valuenow'))>30
        f.evaluate("document.querySelector('#mSizeWheel').scrollTop=800")
        p.wait_for_timeout(450)
        assert f.evaluate("document.querySelector('#mSizeWheel').getAttribute('aria-valuenow')")==('28' if region else '32')
        assert before==f.evaluate('[JSON.stringify(project()),undoStack.length]')
        f.tap('#mSizePicker button')
        assert before==f.evaluate('[JSON.stringify(project()),undoStack.length]')
        f.tap(field)
        f.tap('#mSizePicker .mSizeBody button')
        f.fill('#mSizeNumber','101')
        f.tap('#mSizePicker .mSizeHead button:last-child')
        assert f.locator('#mSizePicker[open]').count()
        f.fill('#mSizeNumber','49')
        f.tap('#mSizePicker .mSizeHead button:last-child')
        assert f.evaluate("state.domains[0].fontSize===49" if region else "state.nodes.every(n=>n.size===49)")
        assert f.evaluate('undoStack.length')==before[1]+1
        f.evaluate('undo()')
        assert before==f.evaluate('[JSON.stringify(project()),undoStack.length]')
        print('PASS',field)
    p.click('#view')
    assert f.evaluate("!$('nodeSize').readOnly&&!$('regionSize').readOnly")
    assert not errors,errors
