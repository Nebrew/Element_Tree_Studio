"""Check official website demo links, normal editor entry and language isolation."""
import os, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
prefix='/Element_Tree_Studio/'
class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        return super().translate_path(path.removeprefix(prefix))
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(root),**kwargs)
    def log_message(self,*args): pass
    def send_error(self,code,*args):
        self.send_response(code)
        self.send_header('Content-Type','text/html')
        self.end_headers()
        self.wfile.write((root/'404.html').read_bytes())

with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server,sync_playwright() as w:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:%d/'%server.server_port+prefix[1:]
    browser=w.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
    p=browser.new_page(locale='ja-JP',viewport=dict(width=1366,height=850))
    p.set_default_timeout(18000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    for code in 'ja en de fr it la hu pt yi'.split():
        home=base+('' if code=='ja' else 'website/'+code+'/')
        p.goto(home)
        lang='ja' if code=='ja' else 'en'
        saved='en' if lang=='ja' else 'ja'
        p.evaluate("x=>localStorage.setItem('ets.ui.language',x)",saved)
        p.click('.demoLink')
        p.wait_for_function("document.querySelector('.demoBar kbd')?.textContent.includes('A')")
        assert p.evaluate('uiLang')==lang and p.frames[-1].evaluate('uiLang')==lang
        assert p.evaluate('localStorage.getItem(UI_LANGUAGE_KEY)')==saved
        assert p.evaluate("location.search==='' && !tutorialOpen")
        p.click('#demoHome')
        p.wait_for_url(home)
        print(code,'OK')
    for n in range(1,8):
        p.goto(base+'editor/?demo='+str(n))
        p.wait_for_selector('#demoHome')
        p.wait_for_function("!document.querySelector('.demoInfo span').textContent.includes('準備')")
        assert str(n)+' / 7' in p.inner_text('.demoInfo strong')
        assert p.frames[-1].evaluate('state.nodes.length')== (0 if n==1 else 3)
        p.keyboard.press('Escape')
        p.wait_for_selector('#demoPlayer',state='detached')
        assert p.evaluate('state.nodes.length===0 && !tutorialOpen')
    p.goto(base+'editor/?demo=5&site=ja')
    p.click('.demoBar button:nth-of-type(4)')
    assert p.evaluate('tutorialOpen && tutorialStep===0 && state.nodes.length===0')
    for query in ['', '?demo=8','?demo=0','?demo=x','?site=en']:
        p.goto(base+'editor/'+query)
        p.wait_for_selector('#tutorial')
        assert p.evaluate('!document.querySelector("#demoPlayer") && uiLang==="ja"')
    for n in range(1,4):
        p.goto(base+f'editor/?demo={n}&course=edges&site=en')
        p.wait_for_selector('#demoHome')
        p.wait_for_function("!document.querySelector('.demoInfo span').textContent.includes('Preparing')")
        assert str(n)+' / 3' in p.inner_text('.demoInfo strong')
        assert p.frames[-1].evaluate('advanced && state.edges.length===1')
    for n in range(1,6):
        p.goto(base+f'editor/?demo={n}&course=pages&site=ja')
        p.wait_for_selector('#demoHome')
        p.wait_for_function("!document.querySelector('.demoInfo span').textContent.includes('準備')")
        assert str(n)+' / 5' in p.inner_text('.demoInfo strong')
        assert p.frames[-1].evaluate("advanced==='pages' && state.domains[0].label==='V'")
    assert not errors,errors
    print('PASS')
