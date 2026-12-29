"""PC v1.79. Run with Playwright Chromium, optionally set ETS_BROWSER."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os
from playwright.sync_api import sync_playwright


def check(p, tmp):
    p.set_default_timeout(3500)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.on('dialog', lambda d: d.accept())
    p.goto((Path(__file__).resolve().parents[1] / 'Element_Tree_Studio_v1_87_1.html').as_uri())
    run = p.evaluate
    assert p.is_disabled('#previousToggle')
    run("""()=>{
      const [a,b,c,d]=state.nodes=[100,180,360,100].map((x,i)=>makeNode('UAHL'[i],'element',x,i===3?tierY(2):100));
      a.bold=true;
      state.edges=[makeEdge(a.id,b.id),{...makeEdge(a.id,d.id),vertical:true}];
      chooseSelection('node',a.id);createEnclosure();
      chooseSelection('node',[a.id,b.id]);createDomain('CV');
      chooseSelection('node',[a.id,b.id,c.id]);render();fit()
    }""")
    xs = 'state.nodes.map(n=>n.x)'
    start = run(xs)
    p.click('#mirrorX')
    assert run(xs) == start  # partial vertical column
    run("chooseSelection('node',state.nodes.map(n=>n.id));setPositionLock(true)")
    p.click('#mirrorX')
    assert run(xs) == start
    run('setPositionLock(false);fit()')
    before = run('signature(state)')
    position = run('state.enclosures[0].x')
    p.locator('#drawing [data-node]').first.click(button='right')
    p.locator('#pageDialog').get_by_text('左右反転', exact=True).click()
    assert run(xs) == [360, 280, 100, 360]
    assert run('state.enclosures[0].x') == position + 260
    assert run('state.nodes[0].bold && state.nodes[0].text==="U" && validate(state).domains.length===1')
    p.click('#undo')
    assert run('signature(state)') == before
    p.click('#redo')
    assert run(xs) == [360, 280, 100, 360]
    run("addPage(true);state.nodes[1].text='CHANGED';state.nodes[1].x+=50;changed();markSaved();$('exportPaths').checked=false")
    data = run('JSON.stringify(project())')

    def export(ext):
        with p.expect_download() as d:
            run('export'+ext+'()')
        out = tmp / ('sample.'+ext.lower())
        d.value.save_as(out)
        return out.read_bytes()

    svg, png = export('SVG'), export('PNG')
    p.click('#previousToggle + .toggleTrack')
    assert run('''$("previousArtwork").getAttribute("opacity")==="0.25" &&
      $("previousArtwork").children.length>4 && !$("previousArtwork").textContent.includes("CHANGED") &&
      getComputedStyle($("previousArtwork").querySelector('text')).pointerEvents==="none"''')
    p.focus('#previousOpacity')
    p.keyboard.press('End')
    assert run('$("previousArtwork").getAttribute("opacity")==="0.6"')
    assert run('JSON.stringify(project())') == data and run('projectSaved()')
    assert export('SVG') == svg and export('PNG') == png
    run('zoom(0.8)')
    assert run('$("previousArtwork").getScreenCTM().a===drawing.getScreenCTM().a')
    p.locator('.pageStrip button').first.click()
    assert p.is_disabled('#previousToggle') and not run('$("previousArtwork").childElementCount')
    run("state.nodes[0].text='UPDATED';changed()")
    p.locator('.pageStrip button').last.click()
    assert run('$("previousArtwork").textContent.includes("UPDATED")')
    run("movePage(current,0)")
    assert p.is_disabled('#previousToggle')
    run("movePage(current,1);deletePage(pages[0])")
    assert p.is_disabled('#previousToggle')
    run("recoverPage();jumpPage(1);changeLanguage('en')")
    assert p.inner_text('#mirrorX') == 'Flip horizontally'
    assert 'Show previous page' in p.inner_text('#previousTools')
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as driver, TemporaryDirectory() as tmp:
        browser = driver.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
        check(browser.new_page(locale='ja-JP', viewport={'width': 1366, 'height': 850}), Path(tmp))
        browser.close()
        print('PASS')
