import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
    p=b.new_page(locale='ja-JP')
    p.set_default_timeout(2500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    root=Path(__file__).resolve().parents[1]
    run=p.evaluate
    def load(v):
        p.goto(((root/'older_version' if v=='1_80_1' else root)/('Element_Tree_Studio_v'+v+'.html')).as_uri())
        p.click('#ipaTab')
    def dimensions():
        results=[]
        for width in (1024,1366,1920):
            p.set_viewport_size(dict(width=width,height=850))
            p.wait_for_timeout(180)
            print(width,p.locator('.ipaRecent').count())
            assert run('ipaCategories.scrollWidth<=ipaCategories.clientWidth')
            results.append(run('[ipaCategories.clientHeight,ipaKeys.clientHeight,svg.clientHeight,...Array.from(ipaCategories.children).slice(0,4).map(x=>x.offsetWidth)]'))
        return results
    load('1_80_1') # Historical comparison fixture
    historical=dimensions()
    load('1_94_1')
    old=dimensions()
    # Compare IPA controls across releases. The app header changed since 1.80.1.
    for a,b in zip(historical,old):
        assert a[:2]+a[3:]==b[:2]+b[3:] and b[2]>0
    p.click('#ipaHistory')
    assert not p.locator('#ipaKeys button').count()
    for i in range(4):
        p.locator('#ipaCategories button').nth(i).click()
        p.locator('#ipaKeys button').first.click()
    assert run('ipaRecent.length===4 && !ipaInput.value.includes("◌")')
    p.click('.ipaRecent')
    assert run('ipaRecent.length===4 && ipaInput.value.endsWith(ipaRecent[0].repeat(2))')
    p.click('.ipaRecent',button='right')
    p.click('#ipaHistoryMenu button:first-child')
    assert run('ipaPinned.length===1')
    run("ipaKeyCategory='子音';renderIPAKeys();Array.from(ipaKeys.children).slice(0,40).forEach(b=>b.click())")
    assert run('ipaRecent.length===31')
    assert dimensions()==old
    p.reload()
    p.click('#ipaTab')
    p.click('#ipaHistory')
    assert p.locator('#ipaKeys button').count()==32
    assert run('ipaKeys.firstChild.offsetHeight>=38 && ipaKeys.firstChild.hasAttribute("data-pinned")')
    p.click('#ipaColorLegend button')
    assert p.locator('#ipaKeys button').count()==1
    run("changeLanguage('en')")
    assert p.get_attribute('#ipaHistory','title')=='Recently used symbols'
    for idx in [1,2]:
        p.click('#ipaKeys button',button='right')
        p.click('#ipaHistoryMenu button:nth-child(%d)'%idx)
        assert run('ipaPinned.length===0')
    assert run('ipaRecent.length===0')
    p.set_viewport_size(dict(width=1366,height=850))
    p.wait_for_selector('.ipaComposerActions #ipaHistory')
    assert run('ipaCategories.scrollWidth<=ipaCategories.clientWidth')
    assert not errors, errors
    print('PASS')
