"""Playwright tests for PC v1.82.2."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os
from playwright.sync_api import sync_playwright


def check(p, tmp):
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(4000)
    p.goto((Path(__file__).resolve().parents[1] / 'Element_Tree_Studio_v1_82_2.html').as_uri())
    key, run = p.keyboard.press, p.evaluate
    run('svg.focus()')
    key('o')
    key('i')
    assert run('$("diffToggle").disabled && !diffEnabled && !previousEnabled')
    key('Shift+h')
    key('Shift+i')
    assert run('state.nodes.map(n=>n.text).join("")==="HI"')
    with p.expect_file_chooser():
        key('Shift+o')
    run("chooseSelection('node',state.nodes.map(n=>n.id));render();svg.focus()")
    xs = run('state.nodes.map(n=>n.x)')
    key('h')
    assert run('state.nodes.map(n=>n.x)') == xs[::-1]
    run("""()=>{
      state.nodes=['A','U','H','I'].map((t,i)=>makeNode(t,'element',100+110*i,100));
      const [a,u,h,i]=state.nodes;
      state.edges=[makeEdge(a.id,u.id),makeEdge(h.id,i.id)];
      addPage(true);state.nodes.pop();state.nodes[1].text='L';
      state.nodes.push(makeNode('A','element',540,100));
      state.edges.pop();state.edges[0].style='dash';changed();fit();svg.focus();
      $('exportPaths').checked=false;
    }""")
    def export(ext):
        with p.expect_download() as result:
            run('export'+ext+'()')
        target = tmp / ext
        result.value.save_as(target)
        return target.read_bytes()

    p.wait_for_timeout(200)
    original = run('JSON.stringify(project())')
    images = [export(ext) for ext in ('PNG','SVG')]
    key('i')
    assert run('diffEnabled && $("diffGhost").childElementCount===2')
    assert run('drawing.querySelectorAll("[data-diff-mark]").length===3')
    assert run('getComputedStyle($("diffGhost").querySelector("text")).pointerEvents==="none"')
    key('o')
    assert run('previousEnabled && diffEnabled && $("previousArtwork").childElementCount>0')
    p.wait_for_timeout(200)
    assert run('JSON.stringify(project())') == original
    assert images == [export(ext) for ext in ('PNG','SVG')]
    run('chooseSelection("node",state.nodes[0].id);render()')
    p.focus('#nodeText')
    p.keyboard.type('hoi')
    assert run('previousEnabled && diffEnabled')
    run('svg.focus();activate(pages[0])')
    assert run('$("diffLegend").hidden && !$("diffGhost").childElementCount')
    run('activate(pages[1]);changeLanguage("en")')
    assert 'Added' in p.inner_text('#diffLegend')
    key('i')
    assert run('!diffEnabled && previousEnabled')
    run("changeLanguage('ja');addPage(true);svg.focus()")
    key('i')
    run("state.nodes[0].x+=25;state.nodes[0].y+=18;render()")
    edits = """drawing.querySelectorAll('[data-diff-mark="edit"]').length"""
    assert not run(edits)
    for count in (1,0):
        p.click('#positionDiffField .toggleTrack')
        assert run(edits)==count
    run("++state.nodes[0].tier;render()")
    assert run(edits)==1
    for motion,width in [('no-preference',1024),('no-preference',1366),('reduce',1920)]:
        p.emulate_media(reduced_motion=motion)
        run("window.anim=[];workspace.ontransitionrun=e=>{if(e.target===workspace)window.anim.push(e.propertyName)};true")
        p.set_viewport_size({'width':width,'height':840})
        p.wait_for_timeout(150)
        before = run('svg.clientWidth')
        for side in ['Left','Right']:
            p.click('#fold'+side)
            p.wait_for_timeout(330)
            assert run('svg.clientWidth') > before
            before = run('svg.clientWidth')
        assert run('Array.from(workspace.querySelectorAll("aside")).every(a=>a.inert && getComputedStyle(a).visibility==="hidden")')
        p.click('#foldLeft')
        p.click('#foldRight')
        p.wait_for_timeout(330)
        assert ('grid-template-columns' in run('window.anim')) == (motion=='no-preference')
        assert run('Array.from(workspace.querySelectorAll("aside")).every(a=>!a.inert && a.clientWidth)')
    for selection,label in [("all","現在のページ全体"),("selection","選択した項目のみ")]:
        run("""value=>{ $("exportRange").value=value; $("exportRange").dispatchEvent(new Event("change")) }""",selection)
        for button in ("png","svgExport"):
            assert label in p.get_attribute("#"+button,"title")
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as driver, TemporaryDirectory() as tmp:
        browser = driver.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
        check(browser.new_page(locale='ja-JP', viewport={'width': 1366, 'height': 850}), Path(tmp))
        browser.close()
        print('PASS')
