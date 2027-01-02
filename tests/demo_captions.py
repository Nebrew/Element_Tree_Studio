"""Validate demo caption placement in both languages and after a resize."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
    p=b.new_page(locale='ja-JP')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(7000)
    url=(Path(__file__).resolve().parents[1]/'Element_Tree_Studio_v1_94_2.html').as_uri()
    for lang,width,height,step in [('en',2560,1300,5),('ja',1366,850,1),('en',1920,1080,4),('ja',1024,768,3)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.goto(url+f'?demo={step}&site={lang}')
        p.wait_for_selector('#demoHome')
        f=p.frames[-1]
        f.wait_for_selector('.demoCard',state='attached')
        p.wait_for_timeout(450)
        if width>1100:
            assert f.evaluate("""()=>{
                const card=document.querySelector('.demoCard'),r=card.getBoundingClientRect(),s=svg.getBoundingClientRect();
                return !card.hidden && parseFloat(getComputedStyle(card).fontSize)>=24 &&
                r.top>=s.top && r.bottom<=s.bottom && r.left>=s.left && r.right<=s.right &&
                [...document.querySelectorAll('[data-node],[data-domain],.demoRing')].every(node=>{
                    const b=node.getBoundingClientRect();
                    return b.right<r.left||b.left>r.right||b.bottom<r.top||b.top>r.bottom;
                });
            }"""
            )
            assert p.locator('.demoBar progress').is_visible()
        else:
            assert p.evaluate("parseFloat(getComputedStyle(document.querySelector('.demoInfo span')).fontSize)>=20")
            p.set_viewport_size(dict(width=1920,height=1080))
            p.wait_for_selector('.demoBar.floating')
            assert f.locator('.demoCard').is_visible()
    assert not errors,errors
    print('PASS')
