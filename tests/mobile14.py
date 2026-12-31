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
    for path in ('mobile-v1.2.1','mobile-v1.3','mobile-v1.4','mobile-v1.4.1','mobile-v1.4.2','mobile-v1.4.3','mobile-v1.5','mobile-v1.5.1','mobile-v1.5.2','mobile-v1.6','mobile-v1.6.1','mobile-v1.7','mobile-v1.7.1','mobile-v1.8','mobile-v1.9','pwa'):
        f=load(('older_version/mobile/' if (Path(__file__).resolve().parents[1] / 'older_version' / 'mobile' / path).is_dir() else '')+path)
        tap_pair(f)
        print(path,'projection OK')
    # Touch adapter
    # Switching modes must toggle back on a repeated Link tap.
    pos=f.locator('#mModes').bounding_box()
    for selector,mode,multi in [
        ('#mMulti','select','true'),('#mLink','connect','false'),
        ('#mLink','select','false'),('#mSelect','connect','false'),
        ('#mMulti','select','true'),('#mSelect','connect','false'),
        ('#mSelect','select','false')]:
        f.tap(selector)
        assert f.evaluate('mode')==mode
        assert f.get_attribute('#mMulti','aria-pressed')==multi
        assert f.locator('#mModes').bounding_box()==pos
    f.tap('#mFiles')
    f.tap('#ipaTab')
    f.tap('#ipaInput')
    assert f.evaluate('''()=>{
      const y=$("ipaInput").getBoundingClientRect().top,keys=$("ipaKeys");
      keys.scrollTop=keys.scrollHeight;
      const ok=keys.scrollTop>0&&$("ipaInput").getBoundingClientRect().top===y;
      keys.scrollTop=0;return ok;
    }''')
    locked='document.querySelector("#ipaInput").readOnly && $("ipaInput").inputMode==="none"'
    assert f.evaluate(locked)
    f.tap('#ipaKeys button')
    assert f.evaluate(locked+' && $("ipaInput").value.length>0')
    f.evaluate('''()=>{const t=$("ipaInput"); t.value="ã𝼀";t.setSelectionRange(4,4)}''')
    f.tap('#mLeft')
    f.tap('#mDelete')
    assert f.input_value('#ipaInput')=='a𝼀'
    f.tap('#mRight')
    f.tap('#mDelete')
    f.tap('#mSpace')
    assert f.input_value('#ipaInput')=='a '
    f.evaluate('$("ipaInput").setSelectionRange(0,2)')
    f.tap('#mSpace')
    assert f.input_value('#ipaInput')==' '
    f.tap('#mKeyboard')
    assert f.evaluate('!$("ipaInput").readOnly && document.activeElement===$("ipaInput")')
    f.tap('#mKeyboard')
    assert f.evaluate(locked)
    f.tap('#mKeyboard')
    f.evaluate('$("ipaInput").blur()')
    assert f.evaluate(locked)
    f.tap('#mKeyboard')
    assert f.evaluate('document.activeElement===$("ipaInput")&&!$("ipaInput").readOnly')
    f.tap('#fileTab')
    assert f.evaluate(locked)
    f.tap('#mFiles')
    f.tap('#mDock .elementButton:nth-child(5)')
    # Drag U down one level with a touch, without opening the tools drawer.
    f.tap('#fit')
    p.wait_for_timeout(300)
    box=f.locator('#drawing [data-node]').nth(2).bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    dy=f.evaluate('state.tierGap*svg.getScreenCTM().d')
    touch=c.new_cdp_session(p)
    for i in range(9):
        touch.send('Input.dispatchTouchEvent',dict(type='touchMove' if i else 'touchStart',
            touchPoints=[dict(x=x,y=y+dy*i/8)]))
    touch.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    touch.detach()
    assert f.evaluate('state.nodes[0].tier===state.nodes[2].tier')
    f.tap('#mLink')
    for count in (2,1):
        for i in (1,2):
            f.tap('[data-node="'+f.evaluate('state.nodes[%d].id'%i)+'"]')
        assert f.evaluate('state.edges.length')==count
    f.tap('.mHistory')
    assert f.evaluate('state.edges.length===2')
    f.tap('#mSelect')
    f.tap('#pageBar>button:nth-last-child(2)')
    f.tap('#previousTools label:nth-child(2)')
    assert f.evaluate('previousEnabled')
    f.tap('#previousTools label:first-child')
    assert f.evaluate('diffEnabled')
    p.wait_for_timeout(800)
    f.evaluate('flushAutoSave()')
    baseline=f.evaluate('JSON.stringify(project())')
    saved=f.evaluate('(async()=> (await recoveryIO(recoveryDB)).json)()')
    assert f.evaluate('s=>JSON.parse(s).pages.every((p,i)=>signature(p.data)===signature(pages[i].data))',saved)
    p.wait_for_function('navigator.serviceWorker.controller!==null')
    c.set_offline(True)
    p.tap('#learn')
    p.wait_for_selector('#counter:text("1/7")')
    g=p.frames[-1]
    g.wait_for_function('state.nodes.length===3 && state.nodes[2].y>tierY(state.nodes[2].tier)+2 && state.nodes[2].tier<state.nodes[0].tier',timeout=20000)
    assert g.evaluate('''()=>{const r=drawing.querySelectorAll('[data-node]')[2].getBoundingClientRect();
      return Math.abs(r.top+r.height/2-parseFloat($('touchRing').style.top))<2 && !document.querySelector('.mOpen')}''')
    p.tap('#play')
    p.tap('#practice')
    p.wait_for_selector('#counter:text("練習")')
    g=p.frames[-1]
    g.wait_for_function('!document.body.inert')
    tap_pair(g)
    for n in range(2,8):
        p.tap('#forward')
        p.wait_for_selector('#counter:text("練習 %s/7")'%n)
        g=p.frames[-1]
        g.wait_for_selector('#mDock')
        assert g.evaluate('isDemoFrame && state.nodes.length===3')
        if n>=3: assert g.evaluate('state.edges.length===2')
        if n>=6: assert g.evaluate('state.nodes[2].x<state.nodes[0].x')
        if n==7: assert g.evaluate('state.domains[0].label==="V"')
    p.tap('#leave')
    assert f.evaluate('JSON.stringify(project())')==baseline
    p.reload()
    f=p.frames[1]
    f.wait_for_selector('#mDock')
    f.wait_for_function('restorable!==null')
    assert f.evaluate('restorable')==saved
    assert not errors,errors
    print('PASS')
