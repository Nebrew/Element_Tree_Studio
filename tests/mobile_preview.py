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
    f=load('pwa')
    run=f.evaluate
    session=c.new_cdp_session(p)
    def press(target):
        r=f.locator(target).first.bounding_box()
        x,y=r['x']+r['width']/2,r['y']+r['height']/2
        session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=x,y=y)]))
        p.wait_for_timeout(740)
        session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        p.wait_for_timeout(420)
    run("""()=>{add('U');add('A');const [a,b]=state.nodes;b.x=a.x+145;b.y=a.y;
    state.edges=[{...makeEdge(a.id,b.id),kind:'arrow',bend:30}];chooseSelection('node');render();fit()}""")
    p.wait_for_timeout(400)
    def close():
        f.tap('.appHeader .mHandle button')
        p.wait_for_timeout(340)
        assert run("svg.getAttribute('viewBox')===cameraViewBox(state.view)")
    press('#drawing [data-edge] path')
    assert f.is_visible('.mEdit #annotationEditor'),errors
    close()
    for handle in ['bend','a','b']:
        run("()=>{chooseSelection('edge',state.edges[0].id);render()}")
        before=run('JSON.stringify(state)')
        press('[data-arrow-handle="'+handle+'"]')
        assert f.is_visible('.mEdit #annotationEditor'),(handle,errors)
        close()
        assert run('JSON.stringify(state)')==before
    run("setMode('connect')")
    f.tap('#drawing [data-edge] path')
    p.wait_for_timeout(400)
    assert run("mode==='select'&&edge()?.kind==='arrow'") and f.is_visible('.mEdit #annotationEditor')
    close()
    for width,height in [(844,390),(390,844)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.wait_for_timeout(500)
        for kind in ['node','arrow','line','region']:
            selector=run("""k=>{
              const [a,b]=state.nodes;
              if(!state.domains.length){chooseSelection('node',[a.id,b.id]);createDomain('V')}
              state.edges[0].kind=k==='line'?'tree':'arrow';
              chooseSelection(k==='node'||k==='region'?k:'edge',k==='node'?a.id:k==='region'?state.domains[0].id:state.edges[0].id);
              const sel=k==='node'?'[data-node]':k==='region'?'[data-domain-label]':'[data-edge]';
              fitMode=false;state.view={x:a.x-40,y:a.y-40,w:svg.clientWidth,h:svg.clientHeight};render();
              const r=drawing.querySelector(sel).getBoundingClientRect(),box=svg.getBoundingClientRect();
              state.view.x+=r.left+r.width/2-box.left-box.width*.73;
              state.view.y+=r.top+r.height/2-box.top-box.height*.82;
              render();return '#drawing '+sel
            }""",kind)
            before=run('JSON.stringify(state.view)')
            f.tap('#mDock button:text-is("編集")')
            p.wait_for_timeout(500)
            panel=f.locator('.appHeader').bounding_box()
            item=f.locator(selector).first.bounding_box()
            stage=f.locator('#stage').bounding_box()
            assert item['x']>=stage['x']-1 and item['y']>=stage['y']-1,(kind,item,stage)
            assert item['y']+item['height']<=panel['y'] or item['x']+item['width']<=panel['x'],(kind,item,panel)
            close()
            assert before==run('JSON.stringify(state.view)'),(kind,before,run('state.view'))
            print(width,kind,'PASS',flush=True)
    assert not errors,errors
