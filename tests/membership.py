"""Domain editing via desktop context menu, mobile inspector and Y."""
import os, threading
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server,sync_playwright() as w:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    b=w.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
    for mobile in [False,True]:
        p=b.new_page(locale='ja-JP' if mobile else 'en-US',has_touch=mobile,is_mobile=mobile,
                     viewport=dict(width=390,height=844) if mobile else dict(width=1440,height=900))
        p.set_default_timeout(5500)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        if mobile:
            p.goto('http://127.0.0.1:%d/pwa/'%server.server_port)
            f=p.frames[1];f.wait_for_selector('#mDock')
        else:
            p.goto((root/'Element_Tree_Studio_v1_88_1.html').as_uri())
            f=p.main_frame
        run=f.evaluate
        tap=f.tap if mobile else f.click
        run("""()=>{add('A');createDomain('V');add('U');createDomain('V');add('I');fit()}""")
        members='state.domains.map(d=>d.members.map(id=>node(id).text).sort().join(""))'
        saved=run('JSON.stringify(project())')
        if mobile:
            tap('#mDock button:text-is("編集")')
            tap('#addMembers')
        else:
            f.locator('#drawing [data-node]').nth(2).click(button='right')
            tap('#pageDialog button:text-is("Add to existing domain")')
            f.hover('#memberList button:nth-child(2)')
            assert run('drawing.querySelector(".memberFocus").dataset.domain===state.domains[1].id')
        assert f.locator('#memberList button').count()==2
        tap('#memberList button:first-child')
        assert run('JSON.stringify(project())')==saved
        tap('#memberApply')
        assert run(members)==['AI','U']
        tap('#excludeMembers');tap('#memberList button');tap('#memberApply')
        assert run(members)==['A','U']
        tap(".mHistory" if mobile else "#undo")
        assert run(members)==['AI','U']
        if mobile:f.wait_for_selector("header.appHeader.mOpen",state="hidden")
        f.wait_for_selector('.mLeaving',state='detached')
        tap('#drawing [data-domain-label]')
        if mobile:tap('#mDock button:text-is("編集")')
        tap('#editMembers')
        assert f.locator('#memberMap .memberOn').count()==2
        tap('#memberList button:first-child');tap('#memberList button:nth-child(3)')
        assert f.is_disabled('#memberApply')
        tap('#memberCancel')
        assert run(members)==['AI','U']
        depth=run('undoStack.length')
        tap('#editMembers')
        tap('#memberMap [data-node].memberOn')
        tap('#memberList button:nth-child(2)')
        tap('#memberApply')
        assert run(members)==['IU','U']
        assert run('undoStack.length')==depth+1
        tap(".mHistory" if mobile else "#undo")
        assert run(members)==['AI','U']
        if not mobile:
            run("chooseSelection('region',state.domains[0].id);render();svg.focus()")
            p.keyboard.press('y')
            p.keyboard.press('ArrowDown');p.keyboard.press('Space')
            p.keyboard.press('y')
            assert run(members)==['AIU','U']
            run("chooseSelection('node',state.nodes.map(n=>n.id));render()")
            tap('#excludeMembers');tap('#memberList button')
            assert f.is_disabled('#memberApply')
            p.keyboard.press('Escape')
            f.wait_for_selector('#membershipDialog',state='detached')
            assert run(members)==['AIU','U']
            def select_pair():
                run("chooseSelection('node',state.nodes.slice(0,2).map(n=>n.id));render();svg.focus()")
                p.keyboard.press('y')
                f.wait_for_selector('#memberList [role=checkbox]')
            def keys(*seq):
                for key in seq:p.keyboard.press(key)
            select_pair()
            checks=f.locator('#memberList [role=checkbox]')
            assert checks.nth(0).get_attribute('aria-checked')=='true'
            assert checks.nth(1).get_attribute('aria-checked')=='mixed'
            keys('ArrowDown','Space','Space')
            assert f.is_disabled('#memberApply')
            keys('Space')
            assert checks.nth(1).get_attribute('aria-checked')=='mixed'
            keys('ArrowUp','Space','Enter')
            assert run(members)==['I','U']
            keys('Control+z')
            assert run(members)==['AIU','U']
            select_pair()
            keys('Space','ArrowDown','Space','Escape')
            f.wait_for_selector('#membershipDialog',state='detached')
            assert run(members)==['AIU','U']
            select_pair()
            keys('Space','ArrowDown','Space','y')
            assert run(members)==['I','AU']
            keys('Control+z')
            assert run(members)==['AIU','U']
        assert not errors,errors
        print('PASS','mobile' if mobile else 'desktop')
        p.close()
