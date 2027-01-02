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
    for mobile in [True,False]:
        if mobile:
            p.goto(base+'pwa/')
            f=p.frames[1]
            f.wait_for_selector('#mDock')
            p.click('#help')
            assert p.locator('#guide h3').count()==6
            p.screenshot(path='/tmp/help.png')
            assert p.eval_on_selector('#guide article','a=>a.scrollWidth<=a.clientWidth && a.scrollHeight>a.clientHeight')
            p.click('#guide button')
            session=c.new_cdp_session(p)
            def touch(kind,x=0,y=0):
                session.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[] if kind=='End' else [dict(x=x,y=y)]))
        else:
            p=b.new_page(locale='en-US',viewport=dict(width=1440,height=940))
            p.goto(base+'Element_Tree_Studio_v1_94_1.html')
            f=p.main_frame
        f.evaluate("""()=>{add('U');add('A');chooseSelection('node',state.nodes.map(n=>n.id));createDomain('V');fit()}""")
        for inside in [False,True]:
            f.evaluate('v=>{state.domains[0].labelInside=v;render();fit()}',inside)
            for pos in ['br','tr','bl','tl']:
                p.wait_for_timeout(250)
                box=f.locator('#drawing [data-domain-label]').first.bounding_box()
                x,y=box['x']+box['width']/2,box['y']+box['height']/2
                r=f.locator('#drawing [data-domain] > rect').first.bounding_box()
                tx=r['x']+r['width']*(.85 if pos[1]=='r' else .15)
                ty=r['y']+r['height']*(.85 if pos[0]=='b' else .15)
                if mobile:
                    touch('Start',x,y);touch('Move',tx,ty)
                else:
                    p.mouse.move(x,y);p.mouse.down();p.mouse.move(tx,ty,steps=5)
                f.wait_for_function("!!labelDrag?.preview")
                preview=f.evaluate("""()=>{const t=labelDrag.preview.querySelector('text');
                    return ['x','y'].map(k=>t.getAttribute(k))}""")
                if mobile:touch('End')
                else:p.mouse.up()
                p.wait_for_timeout(90)
                assert preview==f.evaluate("""()=>{const t=drawing.querySelector('[data-domain-label] text');
                    return ['x','y'].map(k=>t.getAttribute(k))}"""),(inside,pos,preview)
                actual=f.evaluate("""()=>{const d=project().pages[0].data.domains[0];
                const t=buildExportSVG(state.nodes,state.edges).root.querySelector('.domain-label-text');
                return [d.pos,!!d.labelInside,$('regionPos').value,t.getAttribute('text-anchor')]}""")
                assert actual==[pos,inside,pos,'end' if pos[1]=='r' else 'start'],(mobile,pos,actual,errors,box,r)
            assert f.evaluate("()=>{undo();return state.domains[0].pos}")=='bl'
            f.evaluate('undo(true)')
        if not mobile:
            p.wait_for_timeout(200)
            box=f.locator('#drawing [data-domain-label]').first.bounding_box()
            x,y=box['x']+box['width']/2,box['y']+box['height']/2
            p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+150,y+100)
            assert f.evaluate("!!labelDrag?.preview")
            p.keyboard.press('Escape');p.mouse.up()
            assert f.evaluate("!labelDrag&&state.domains[0].pos==='tl'")
        f.evaluate("()=>{setMode('connect');source=state.nodes[0].id}")
        p.wait_for_timeout(300)
        label=f.locator('#drawing [data-domain-label]').first
        if mobile:label.tap()
        else:label.click()
        assert f.evaluate("mode==='select'&&!source&&domainId===state.domains[0].id&&!$('regionEditor').hidden")
        assert f.evaluate("$('domainSupplement').querySelectorAll('p').length===2&&!$('domainSupplement').open")
        if mobile:assert f.locator('.appHeader.mEdit').count()
        print('PASS',mobile,flush=True)
    assert not errors,errors
