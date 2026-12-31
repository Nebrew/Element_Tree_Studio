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
    d=c.new_cdp_session(p)
    def nodepoint(i):
        r=f.locator('#drawing [data-node]').nth(i).bounding_box()
        return (r['x']+r['width']/2,r['y']+r['height']/2)
    def touch(kind,x=0,y=0):
        d.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[] if kind=='End' else [dict(x=x,y=y)]))
    def double():
        x,y=nodepoint(0)
        for _ in range(2):p.touchscreen.tap(x,y)
        p.wait_for_timeout(200)
    double()
    assert f.evaluate('state.nodes[0].locked'),errors
    x,y=nodepoint(0)
    touch('Start',x,y);p.wait_for_timeout(700);touch('End')
    f.wait_for_selector('.mEdit #nodeEditor')
    f.tap('#boxSeg button:nth-child(2)')
    assert f.evaluate('state.nodes[0].box==="circle"')
    f.tap('#mDock button:text-is("編集")');p.wait_for_timeout(400)
    double()
    assert f.evaluate('!state.nodes[0].locked')
    print('PASS lock and edit')
    f.tap('#mLink')
    p.touchscreen.tap(*nodepoint(0))
    x,y=nodepoint(1)
    touch('Start',x,y);touch('Move',x+46,y);touch('End')
    p.wait_for_timeout(300)
    assert f.evaluate("mode==='select'&&!source&&state.edges.length===1"),errors
    print('PASS touch drag')
    p=b.new_page(locale='en-US',viewport=dict(width=1440,height=940))
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(4500)
    p.goto(base+'Element_Tree_Studio_v1_90_4.html')
    f=p.main_frame
    f.evaluate("()=>{add('U');add('A');chooseSelection('node',state.nodes.map(n=>n.id));createDomain('V');fit()}")
    for key in ['regionLabelInside','regionLine']:
        p.click('#'+key+'Seg button:nth-child(1)')
    assert f.evaluate("state.domains[0].labelInside")
    p.click('#regionLineSeg button:nth-child(3)')
    assert f.evaluate("state.domains[0].line==='dot'")
    p.click('#regionLineSeg button:nth-child(3)')
    assert f.evaluate("state.domains[0].line==='dot'")
    f.evaluate("chooseSelection('node',state.nodes.map(n=>n.id));createEnclosure();render()")
    p.click('#enclosureShapeSeg button:nth-child(2)')
    p.click('#enclosureLineSeg button:nth-child(3)')
    assert f.evaluate("activeEnclosure().line==='dot'")
    p.click('#labelCenterSeg button:nth-child(1)')
    p.click('#pngTab')
    p.click('#exportRangeSeg button:nth-child(2)')
    assert f.evaluate("$('exportRange').value==='selection'")
    p.click('#fileTab')
    p.click('#selectMode')
    assert f.evaluate("mode==='connect'")
    p.click('#connect')
    assert f.evaluate("mode==='select'")
    p.click('#connect')
    p.mouse.click(*nodepoint(0))
    x,y=nodepoint(1);before=f.evaluate('state.nodes[1].x')
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+65,y,steps=5);p.mouse.up()
    assert f.evaluate("mode==='select'&&!source&&!state.edges.length&&state.nodes[1].x!=="+str(before)),errors
    f.evaluate("state.autoRegionColor=false;state.regionDefaultColors.V='#aabbcc';render()")
    assert f.evaluate("$('regionV').style.getPropertyValue('--kind')==='#aabbcc'")
    assert not errors,errors
    print('PASS desktop')
