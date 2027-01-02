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
    for mobile in (False,True):
        if mobile:
            p=c.new_page()
            p.goto(base+'pwa/')
            f=p.frames[1]
            f.wait_for_selector('#mDock')
        else:
            p=b.new_page(viewport=dict(width=1440,height=950),locale='en-US')
            p.goto(base+'Element_Tree_Studio_v1_94_2.html')
            f=p.main_frame
        p.set_default_timeout(6500)
        p.on('pageerror',lambda e:errors.append(str(e)))
        run=f.evaluate
        run("""()=>{add('U');add('A');const [a,b]=state.nodes;b.x=a.x+165;b.y=a.y;b.tier=a.tier;
        chooseSelection('node',a.id);toggleTreeConnection(a.id,b.id);render();fit();zoom(1.55);svg.focus()}""")
        if mobile:
            f.tap('#mLink');f.tap('#mArrow')
        else:
            p.keyboard.press('v');p.keyboard.press('q')
        assert run("arrowOn&&mode==='connect'"),errors
        def hit(i):
            loc=f.locator('#drawing [data-node]').nth(i)
            if mobile:loc.tap()
            else:loc.click()
        hit(0);hit(1)
        assert run("state.edges.length===2&&state.edges[1].kind==='arrow'&&!cyclic()"),run('state.edges')
        run("chooseSelection('node')")
        if mobile:f.tap('#mSelect')
        else:p.keyboard.press('q')
        assert run("mode==='select'&&selected.has(highestNode().id)")
        run("""()=>{chooseSelection('edge',state.edges[1].id);render()}""")
        p.wait_for_timeout(350)
        assert run("""()=>{const input=$('annotation-caption'),tools=document.querySelector('[data-label-editor="annotation-caption"]');
        return input.parentNode.nextElementSibling===tools&&tools.getBoundingClientRect().top-input.getBoundingClientRect().bottom<12}""")
        assert run("""()=>{
          for(const tip of ['solid','open','dot'])for(const bend of [0,-70,70])for(const direction of ['forward','both','back'])for(const weight of [0.5,1.8,6,8]){
            const e={tip,bend,weight,direction,ax:10,ay:20,bx:150,by:20},g=el('g',{}),q=arrowGeometry(e,null,null);
            drawAnnotation(g,e,q,'black',{},false,true);
            const path=g.firstChild;
            if(path.getAttribute('stroke-linecap')!=='butt')return false;
            const start=path.getPointAtLength(0),end=path.getPointAtLength(path.getTotalLength());
            if(direction!=='forward'&&Math.hypot(start.x-10,start.y-20)<1)return false;
            if(direction!=='back'&&Math.hypot(end.x-150,end.y-20)<1)return false;
          }return true}""")
        def drag(key,dx,dy):
            r=f.locator('[data-arrow-handle="'+key+'"]').first.bounding_box()
            x,y=r['x']+r['width']/2,r['y']+r['height']/2
            if mobile:
                session=c.new_cdp_session(p)
                for kind,points in [('Start',[dict(x=x,y=y)]),('Move',[dict(x=x+dx,y=y+dy)]),('End',[])]:
                    session.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=points))
            else:
                p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+dx,y+dy,steps=6);p.mouse.up()
            p.wait_for_timeout(100)
        assert run("""()=>{const pick=(k,i)=>$('annotation-'+k+'Seg').children[i].click();
        pick('direction',1);pick('tip',2);pick('shape',1);
        const ok=edge().direction==='back'&&edge().tip==='dot'&&edge().bend===60;
        pick('shape',0);return ok&&edge().bend===0}""")
        drag('bend',0,45)
        assert run('edge().bend>0'),(errors,run('edge()'))
        drag('a',25,10)
        assert run('Number.isFinite(edge().ax)'),errors
        run("""()=>{for(const [k,v] of Object.entries({caption:'A → B',weight:3,direction:'both',tip:'open'})){
          const input=$('annotation-'+k);input.value=v;input.onchange()
        }}""")
        assert run("""()=>{const e=edge();validate(JSON.parse(JSON.stringify(state)));return e.direction==='both'&&e.weight===3&&e.caption==='A → B'&&e.tip==='open'}""")
        assert run("""()=>{const input=$('annotation-caption');input.focus();input.select();
        document.querySelector('[data-label-editor="annotation-caption"] [data-inline-format="bold"]').click();
        return edge().caption!=='A → B'&&drawing.querySelector('[data-arrow-label] tspan').textContent==='A → B'}""")
        assert run("""()=>{const build=()=>buildExportSVG(state.nodes,state.edges).root;
        $('showArrows').click();if(drawing.querySelector('[data-arrow-label]')||!build().querySelector('[data-arrow-label]'))return false;
        $('includeArrows').checked=false;const hidden=!build().querySelector('[data-arrow-label]');
        $('includeArrows').checked=true;$('showArrows').click();return hidden}""")
        assert run("""()=>{const bend=state.edges[1].bend;chooseSelection('node',state.nodes.map(n=>n.id));mirrorSelection();
        if(state.edges[1].bend!==-bend)return false;undo();return state.edges[1].bend===bend}""")
        run("()=>{setMode('connect');toggleLink(...state.nodes.map(n=>n.id))}")
        assert run("state.edges.length===1&&state.edges[0].kind==='tree'"),errors
        for arrow in (False,True):
            if arrow:
                run("()=>{setMode('connect');toggleLink(...state.nodes.map(n=>n.id))}")
            run("""()=>{const g=drawing.querySelectorAll('[data-edge]')[state.edges.length-1];
            g.dispatchEvent(new PointerEvent('pointerdown',{button:0,bubbles:true,pointerId:11}))}""")
            assert run("mode==='select'&&!$('edgeEditor').hidden&&edge()===state.edges.at(-1)"),errors
            if mobile:
                p.wait_for_timeout(350)
                assert f.locator('.appHeader.mEdit').count()
                if not arrow:
                    f.tap('.appHeader.mOpen .mHandle button')
                    assert run("!document.querySelector('.appHeader.mOpen:not(.mLeaving)')"), 'close tap lost'
                    f.wait_for_selector('.appHeader.mOpen',state='detached')
        if mobile:
            f.tap('#annotation-weight')
            f.wait_for_selector('#mSizePicker[open]')
            f.locator('#mSizeWheel').press('ArrowDown')
            f.tap('.mSizeHead button:last-child')
            assert run('edge().weight===1.9'),run('edge()')
            # Simulate a browser delivering touch events without a compatibility click.
            assert run("""()=>{
                const b=document.querySelector('.appHeader.mOpen .mHandle button');
                const send=(type,x=10)=>{
                    const t=new Touch({identifier:9,target:b,clientX:x,clientY:10});
                    return b.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,
                        touches:type==='touchstart'?[t]:[],changedTouches:[t]}));
                };
                const opened=()=>!!b.closest('.mOpen:not(.mLeaving)');
                send('touchstart');send('touchcancel');send('touchend');
                if(!opened())return false;
                send('touchstart');send('touchend',60);
                if(!opened())return false;
                send('touchstart');
                return !send('touchend')&&!opened();
            }"""), 'touch-only dismissal, cancellation or drag failed'
        else:
            p.keyboard.press('Shift+ArrowUp')
            assert run('edge().bend===-10')
            p.keyboard.press('Shift+]')
            assert run('edge().bend===0')
            p.keyboard.press('Enter')
            assert run('edge().bend===60')
            p.keyboard.press('Enter')
            assert run('edge().bend===0')
            run("()=>{const bar=$('weightSlider');bar.value=3.5;bar.oninput();bar.onchange()}")
            assert run('edge().weight===3.5')
        print('PASS',mobile,flush=True)
    assert not errors,errors
