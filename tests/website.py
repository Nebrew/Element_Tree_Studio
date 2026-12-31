"""Serve a project subpath, including the Pages 404 fallback. Set ETS_BROWSER if needed."""
import json, os, re, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from xml.etree import ElementTree
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
prefix = '/Element_Tree_Studio/'
public = 'https://nebrew.github.io' + prefix
languages = 'ja en fr it pt de hu yi la'.split()
routes = {code: '' if code=='ja' else 'website/'+code+'/' for code in languages}
version = json.loads((root/'version.json').read_text())['latest']
download = 'Element_Tree_Studio_v'+version.replace('.','_')+'.html'
mobile = re.search(r'ETS Mobile (\d+(?:\.\d+)+p?)',(root/'pwa/index.html').read_text())[1]
assert {e.text for e in ElementTree.parse(root/'sitemap.xml').iterfind('.//{*}loc')} == {public+r for r in routes.values()}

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
    base='http://127.0.0.1:%d'%server.server_port+prefix
    browser=w.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
    p=browser.new_page(locale='en-US')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(6000)
    for code,path in routes.items():
        p.goto(base+(code+'/' if path else '')+'?source=test#guide')
        p.wait_for_url(base+path+'?source=test#guide')
        assert p.locator('html').get_attribute('lang')==code
        assert p.locator('link[rel=canonical]').get_attribute('href')==public+path
        assert p.locator('link[rel=alternate]').evaluate_all('els=>Object.fromEntries(els.map(a=>[a.hreflang,a.href]))')=={**{c:public+r for c,r in routes.items()},'x-default':public}
        assert p.locator('.language-links a').evaluate_all('els=>Object.fromEntries(els.map(a=>[a.lang,a.href]))')=={c:base+r for c,r in routes.items()}
        p.wait_for_function("v=>document.querySelector('#mobile-version').textContent===v",arg='v'+mobile)
        assert 'v'+version in p.locator('.label').first.inner_text()
        links=p.locator('a').evaluate_all('els=>els.map(a=>a.href)')
        for target in ['editor/','editor/?demo=1&site='+code,'pwa/',download]:
            assert base+target in links,(code,target)
        assert p.evaluate('document.styleSheets[0].cssRules.length>5 && [...document.images].every(i=>i.naturalWidth)')
        for width in (320,1366):
            p.set_viewport_size(dict(width=width,height=850))
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(code,width)
        print(code,'OK',flush=True)
    for code in ['en','la','yi','ja','la','fr','it','de','hu','pt','ja']:
        with p.expect_navigation():
            p.select_option('#siteLang',code)
        assert p.url==base+routes[code]+'#guide' and p.input_value('#siteLang')==code
    p.goto(base+'website/la/')
    p.click('.demoLink')
    p.wait_for_selector('#demoPlayer',timeout=20000)
    assert not errors,errors
    browser.close()
