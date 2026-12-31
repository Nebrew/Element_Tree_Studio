"""Check visible controls, excluding canvas overlays and scrollable strips."""
import os, threading, functools
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

probe="""()=>{
 const issues=[], groups=new Map()
 for(const el of document.querySelectorAll('button,select,input:not([type=hidden])')){
   const r=el.getBoundingClientRect(), s=getComputedStyle(el)
   if(!r.width||!r.height||s.visibility!='visible'||s.position=='absolute'||el.closest('svg,[inert]'))continue
   let scroll=false
   for(let p=el.parentElement;p;p=p.parentElement)
     if(['auto','scroll'].includes(getComputedStyle(p).overflowX)&&p.scrollWidth>p.clientWidth)scroll=true
   if(scroll||r.bottom<=0||r.top>=innerHeight)continue
   const name=el.id||el.outerHTML.slice(0,60)
   if(r.left < -2||r.right>innerWidth+2)issues.push(['overflow',name])
   const siblings=groups.get(el.parentElement)||[]
   for(const [a,id] of siblings)
     if(Math.min(a.right,r.right)-Math.max(a.left,r.left)>3&&Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>3)
       issues.push(['overlap',id,name])
   siblings.push([r,name]);groups.set(el.parentElement,siblings)
 }
 return issues
}"""
root=Path(__file__).resolve().parents[1]
with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root))) as server,sync_playwright() as w:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=w.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
    p=browser.new_page()
    p.set_content('<button>A</button><button style="margin-left:-20px">B</button><button style="position:relative;left:110vw">C</button>')
    assert {x[0] for x in p.evaluate(probe)}=={'overflow','overlap'}
    errors=[]
    for width in (360,430,1280,1536):
        phone=width<600
        p=browser.new_page(viewport=dict(width=width,height=900),is_mobile=phone,has_touch=phone)
        p.goto(f'http://127.0.0.1:{server.server_port}/'+('pwa/' if phone else 'editor/'))
        if phone:p.frame_locator('iframe').first.locator('#mDock').wait_for()
        f=p.frames[1] if phone else p.main_frame
        f.wait_for_selector('#drawing',state='attached')
        for action in ('void 0',"add('U');render()","add('A');chooseSelection('node',state.nodes.map(n=>n.id));createDomain('V');render()"):
            f.evaluate('()=>{'+action+'}')
            p.wait_for_timeout(450)
            for issue in f.evaluate(probe):errors.append((width,action,issue))
        p.close()
    browser.close()
    assert not errors,errors[:10]
