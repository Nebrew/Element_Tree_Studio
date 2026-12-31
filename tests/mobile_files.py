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
    p.set_default_timeout(8500)
    f=p.frames[1]
    f.wait_for_selector('#mDock')
    f.evaluate("()=>{add('U');add('A');chooseSelection('node',state.nodes[0].id);render()}")
    p.wait_for_timeout(400)
    r=f.locator('#stage').bounding_box()
    x,y=r['x']+30,r['y']+80
    d=c.new_cdp_session(p)
    def send(kind,*points):
        d.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=a,y=b,id=i) for i,(a,b) in enumerate(points)]))
    def hold():
        send('Start',(x,y))
        p.wait_for_timeout(660)
        send('End')
        f.wait_for_selector('#mFileMenu[open]')
        assert f.evaluate('selected.size===1&&selected.has(state.nodes[0].id)'),errors
    hold()
    f.tap('#mFileMenu button:last-child')
    hold()
    p.touchscreen.tap(x,y)
    assert not f.evaluate("document.querySelector('#mFileMenu').open")
    for command,ext in [('save','json'),('png','png'),('svgExport','svg')]:
        if ext=='svg':
            f.evaluate("installedOutlineFonts=Promise.resolve([])")
        hold()
        with p.expect_download() as download:
            f.tap('[data-command="'+command+'"]')
            if ext=='svg':
                f.tap('#mSvgRetry button:first-of-type')
                assert f.is_checked('#exportPaths')
        file=download.value.path()
        assert download.value.suggested_filename.endswith('.'+ext)
        if ext=='json':assert len(json.loads(file.read_text())['pages'][0]['data']['nodes'])==2
        if ext=='png':assert file.read_bytes().startswith(b'\x89PNG')
        if ext=='svg':assert '<svg' in file.read_text()
        print(ext,'OK',flush=True)
    hold()
    with p.expect_file_chooser() as chooser:f.tap('[data-command=load]')
    chooser.value.set_files([])
    original_x=f.evaluate('state.view.x')
    send('Start',(x,y));send('Move',(x+70,y));p.wait_for_timeout(650);send('End')
    assert f.evaluate('state.view.x')!=original_x
    assert not f.evaluate("document.querySelector('#mFileMenu').open")
    send('Start',(x,y));send('Start',(x,y),(x+85,y));p.wait_for_timeout(650);send('End')
    assert not f.evaluate("document.querySelector('#mFileMenu').open")
    f.evaluate("()=>{chooseSelection('node',state.nodes[0].id);render()}")
    p.touchscreen.tap(x,y)
    assert not f.evaluate('selected.size')
    assert not errors,errors
    print('PASS')
