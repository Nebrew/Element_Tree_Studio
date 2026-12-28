"""Exercise the advanced manual course and playback and check the neutral example."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
    p=b.new_page(locale='ja-JP',viewport=dict(width=1920,height=1080))
    url=(Path(__file__).resolve().parents[1]/'Element_Tree_Studio_v1_83.html').as_uri()
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    p.evaluate("""()=>{
      const a=makeNode('U','element',300,100),b=makeNode('A','element',460,215);
      state.nodes=[a,b];state.edges=[makeEdge(a.id,b.id)];render();fit()
    }""")
    p.click('#tutorial')
    p.click('#edgesCourse')
    assert p.inner_text('#tutorialCount')=='1 / 3'
    p.evaluate("chooseSelection('edge',state.edges[0].id);render()")
    p.select_option('#lineStyle','dash')
    def advance():
        p.wait_for_selector('#tutorialNext.etsGuide')
        p.click('#tutorialNext')
    advance()
    for name in ['delink','ngMark','ngRotate']:
        p.click('label[for="'+name+'"]')
    advance()
    for name in ['ngMark','vertical']:
        p.click('label[for="'+name+'"]')
    p.wait_for_selector('#tutorialNext.etsGuide')
    p.click('#basicsCourse')
    assert p.inner_text('#tutorialCount')=='1 / 6'
    for _ in range(4):p.click('#tutorialNext')
    assert 'CV' not in p.inner_text('#tutorialBody')
    p.evaluate("changeLanguage('en')")
    assert 'CV' not in p.inner_text('#tutorialBody')
    p.click('#edgesCourse')
    saved=p.evaluate('JSON.stringify(state)')
    p.click('#demoStart')
    p.select_option('.demoBar select','2')
    p.wait_for_function("document.querySelector('.demoInfo span').textContent.includes('Demo complete')",timeout=40000)
    assert p.frames[-1].evaluate("state.edges[0].style==='dash' && state.edges[0].vertical && !state.edges[0].ng && !state.edges[0].ngRotate && !state.edges[0].delink")
    p.keyboard.press('Escape')
    assert p.evaluate('JSON.stringify(state)')==saved
    p.goto(url+'?demo=6&site=en')
    p.wait_for_selector('#demoHome')
    p.frames[-1].wait_for_selector('.demoCard')
    assert p.frames[-1].evaluate("state.domains[0].label==='Domain 1'")
    assert not errors, errors
    print('PASS')
