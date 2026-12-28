"""Mouse projection, reversible connections, and the separate page course."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
    p=b.new_page(locale='ja-JP',viewport=dict(width=1920,height=1080))
    p.set_default_timeout(5000)
    errors=[]
    for event in ['pageerror','download','dialog']:
        p.on(event,lambda e:errors.append(str(e)))
    url=(Path(__file__).resolve().parents[1]/'Element_Tree_Studio_v1_84.html').as_uri()
    run=p.evaluate
    p.goto(url)
    def button(ch):return p.locator('.elementButton',has_text='|'+ch+'|')
    for ch in 'HAʔIUL':
        assert 'ダブルクリック' in button(ch).get_attribute('title')
        button(ch).dblclick()
        assert run('state.nodes.length===2 && state.edges.length===1 && state.nodes[0].tier===state.nodes[1].tier+1')
        p.click('#undo')
        assert run('state.nodes.length===0 && !state.edges.length')
    button('U').click()
    p.wait_for_timeout(410)
    button('U').click()
    assert run('state.nodes.length===2 && !state.edges.length')
    p.click('#undo')
    p.click('#undo')
    p.click('#tutorial')
    button('U').click()
    button('A').dblclick()
    assert run('state.nodes.length===3 && state.edges.length===1')
    def advance():
        p.wait_for_selector('#tutorialNext.etsGuide')
        p.click('#tutorialNext')
    advance()
    p.click('#connect')
    def pick(i):p.locator('#drawing [data-node]').nth(i).click()
    for a,c,count in [(2,0,2),(0,2,1),(2,0,2)]:
        pick(a);pick(c)
        assert run('state.edges.length')==count
    p.click('#selectMode')
    advance()
    pick(1)
    box=p.locator('#drawing [data-node]').nth(1).bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+40,y);p.mouse.up()
    p.fill('#nodeSize','48')
    p.keyboard.press('Enter')
    assert run('state.nodes[1].size===48')
    p.click('#undo')
    assert run('state.nodes[1].size===30')
    advance()
    p.click('#redraw')
    advance()
    pick(2)
    p.click('#component')
    p.click('#regionV')
    advance()
    assert run('state.domains[0].members.length===3')
    p.click('#pagesCourse')
    snapshot=run('JSON.stringify(project())')
    p.click('#demoStart')
    p.select_option('.demoBar select','2')
    p.wait_for_function("document.querySelector('.demoInfo span').textContent.includes('終了しました')",timeout=50000)
    assert p.frames[-1].evaluate("pages.length===2 && !pages[0].data.edges[0].delink && state.edges[0].delink && diffEnabled && previousEnabled && dialog.open")
    p.keyboard.press('Escape')
    assert run('JSON.stringify(project())')==snapshot
    assert not errors,errors
    print('PASS')
