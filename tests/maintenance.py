"""Run with Python + Playwright Chromium. Set ETS_BROWSER or ETS_FONT to override local paths."""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OLD = 'Element_Tree_Studio_v1_90_3.html'
NEW = 'Element_Tree_Studio_v1_90_4.html'


def check(page, url, folder):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    page.set_default_timeout(6000)
    run = page.evaluate
    key = page.keyboard.press

    # Real storage, same origin, separate versioned paths. No user profile is used.
    page.goto(url + OLD)
    run('recoveryReady')
    # A stale fallback must not mask the newer IndexedDB project on upgrade.
    run("localStorage.setItem(fallbackKey,JSON.stringify({time:1,json:JSON.stringify(project())}))")
    key('Shift+u')
    run('storeProject()')
    page.goto(url + NEW)
    run('recoveryReady')
    assert run('!!restorable && !state.nodes.length')
    run("$('restore').click()")
    page.wait_for_function("state.nodes[0]?.text==='U'")
    assert run('!projectSaved() && keyboardRegistryDiagnostics().length===0')
    assert run("english['構造全体を選択']==='Select connected structure'")
    run('chooseSelection("node",state.nodes[0].id);svg.focus()')
    key('f')
    run('setNodeBlur(3);addPage(true)')
    key('Shift+a')
    assert run('state.nodes.length===2')
    key('Control+z')
    assert run('state.nodes.length===1')
    key('Control+Shift+z')
    assert run('state.nodes.length===2')
    run('deletePage(current);recoverPage();scheduleAutoSave();window.dispatchEvent(new Event("pagehide"))')
    page.wait_for_function("async()=> (await recoveryIO(recoveryDB))?.json===JSON.stringify(project())")
    assert run('''async()=>JSON.parse((await recoveryIO(recoveryDB,null,priorPath)).json).pages.length===1''')
    page.reload()
    run('recoveryReady')
    run("$('restore').click()")
    page.wait_for_function('pages.length===2')
    assert run('current===pages[1] && state.nodes[0].locked && state.nodes[0].blur===3')
    run('activate(pages[0]);markSaved();activate(pages[1])')
    assert run('projectSaved()')

    # Reject a broken batch atomically. A good merge is reversible in one step.
    assert run('''()=>{
      const input=clone(state),before=signature(state),count=undoStack.length;
      try{appendStates([{data:input},{data:{}}]);return false}catch{}
      if(signature(state)!==before||undoStack.length!==count)return false;
      appendStates([{data:input},{data:input}]);
      if(state.nodes.length!==6||input.nodes.length!==2)return false;
      validate(state);undo();
      return signature(state)===before&&projectSaved();
    }''')

    # Tier and collection limits, cycle detection, duplicate and invalid edges.
    assert run("""()=>{
      const [a,b]=state.nodes;
      a.tier=2000;a.y=tierY(2000);chooseSelection('node',a.id);duplicate();
      if(state.nodes.length!==3||state.nodes[2].tier!==2000)return false;
      const ab=makeEdge(a.id,b.id),ba=makeEdge(b.id,a.id);
      state.edges=[ab,ba];edgeId=ab.id;
      if(!cyclic()||cyclic([ab,{...ba,kind:'arrow'}]))return false;
      $('reverse').click();
      if(ab.from!==a.id)return false;
      const file=project();
      decodeFile(file);
      const bad=clone(file);bad.pages[1].data.edges[1].from='missing';
      try{decodeFile(bad);return false}catch{}
      chooseSelection('node',a.id);
      const last=undoStack.length;
      while(state.nodes.length<2000)state.nodes.push(makeNode('A','element',100,100));
      add('I');duplicate();
      return state.nodes.length===2000&&last===undoStack.length;
    }""")
    page.reload()
    run('recoveryReady')
    page.locator('#tutorial').click()
    key('Shift+u')
    assert run('state.nodes.length===1')
    run('closeTutorial();state.nodes[0].font="DejaVu Sans";setNodeBlur(4)')
    page.locator('#nodeText').focus()
    key('Shift+a')
    assert run('state.nodes.length===1')
    run('svg.focus();changeLanguage("en")')
    assert run('document.querySelector(".blurControls").innerText.includes("Blur")')
    font = Path(os.environ.get('ETS_FONT', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
    if font.is_file():
        page.locator('#outlineFontFiles').set_input_files(font)
        with page.expect_download() as result:
            run("async()=>{$('exportPaths').checked=true;await exportSVG();if($('outlineStatus').textContent.includes('failed'))throw Error($('outlineStatus').textContent)}")
        target = folder / 'outline.svg'
        result.value.save_as(target)
        root = ElementTree.parse(target)
        assert root.find('.//{*}feGaussianBlur') is not None
        assert root.find('.//{*}path') is not None and root.find('.//{*}text') is None
    else:
        print('SKIP outline: supply DejaVuSans.ttf via ETS_FONT')
    with page.expect_download() as result:
        run('exportPNG()')
    target = folder / 'image.png'
    result.value.save_as(target)
    assert target.read_bytes().startswith(b'\x89PNG')
    assert not errors, errors


if __name__ == '__main__':
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, TemporaryDirectory() as tmp, sync_playwright() as driver:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = driver.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
        try:
            check(browser.new_page(locale='ja-JP'), f'http://127.0.0.1:{server.server_port}/', Path(tmp))
            print('PASS')
        finally:
            browser.close()
            server.shutdown()
