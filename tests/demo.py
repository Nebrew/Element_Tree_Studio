"""Exercise the real player in an offline file, including a complete run."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
    p=b.new_page(locale='ja-JP',viewport=dict(width=1366,height=850))
    p.set_default_timeout(5000)
    errors=[]
    for event in ['pageerror','download','filechooser','dialog']:
        p.on(event,lambda obj:errors.append(str(obj)))
    p.goto((Path(__file__).resolve().parents[1]/'Element_Tree_Studio_v1_84_2.html').as_uri())
    run=p.evaluate
    run("add('H');addPage(true);add('I');zoom(1.2)")
    p.click('#tutorial')
    snapshot='JSON.stringify([project(),state.view,[...selected],undoStack,redoStack,localStorage.getItem(ipaStore)])'
    before=run(snapshot)
    p.click('#demoStart')
    p.select_option('.demoBar select','2')
    p.wait_for_function("document.querySelector('.demoBar kbd').textContent.includes('A')")
    p.click('.demoBar button:nth-of-type(2)')
    p.wait_for_timeout(200)
    f=p.frames[-1]
    frozen=f.evaluate('JSON.stringify(state)')
    p.keyboard.press('Shift+u')
    p.wait_for_timeout(1950)
    assert f.evaluate('JSON.stringify(state)')==frozen
    p.click('.demoBar button:nth-of-type(2)')
    f.wait_for_function('state.nodes.length===3 && state.nodes[2].y>tierY(1)+2 && state.nodes[2].tier===1',timeout=30000)
    assert f.evaluate("""()=>{
        const u=drawing.querySelectorAll('[data-node]')[2].getBoundingClientRect();
        const ring=document.querySelector('.demoRing').getBoundingClientRect();
        return Math.abs(u.top+u.height/2-ring.top-ring.height/2)<2 && u.top>drawing.querySelectorAll('[data-node]')[1].getBoundingClientRect().top;
    }""")
    p.wait_for_function("document.querySelector('.demoInfo span').textContent.includes('終了しました')",timeout=120000)
    assert f.evaluate("""state.nodes.length===3 && state.nodes.every(n=>n.size===30 && !n.head) && state.edges.length===2 && state.domains[0]?.label==="V" && state.domains[0].members.length===3 && state.nodes.map(n=>n.tier).join()==='3,2,3' && state.nodes[2].x<state.nodes[0].x && pages.length===1""")
    assert run(snapshot)==before
    p.click('.demoBar button:nth-of-type(2)')
    p.wait_for_function("document.querySelector('.demoBar kbd').textContent.includes('A')")
    p.keyboard.press('Escape')
    p.wait_for_selector('#demoPlayer',state='detached')
    assert run(snapshot)==before
    p.emulate_media(reduced_motion='reduce')
    p.set_viewport_size(dict(width=1024,height=768))
    run("changeLanguage('en')")
    p.click('#tutorialNext')
    p.click('#tutorialNext')
    before=run(snapshot)
    p.click('#demoStart')
    for step,button in [(3,None),(4,3),(3,1)]:
        if button:p.click('.demoBar button:nth-of-type(%d)'%button)
        p.wait_for_function("""n=>document.querySelector('.demoInfo strong').innerText.includes(n+' / 7') &&
            !document.querySelector('.demoInfo span').innerText.includes('Preparing')""",arg=step)
        assert p.frames[-1].evaluate('state.edges.length===2 && matchMedia("(prefers-reduced-motion: reduce)").matches')
    p.click('.demoBar button:nth-of-type(4)')
    p.wait_for_selector('#demoPlayer',state='detached')
    assert run('tutorialOpen && tutorialStep===2')
    assert run(snapshot)==before
    assert not errors,errors
    print('PASS')
