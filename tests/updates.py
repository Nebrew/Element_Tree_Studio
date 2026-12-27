"""Offline release-check tests. Run with Python + Playwright Chromium."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
base = 'https://nebrew.github.io/Element_Tree_Studio/'
manifest = (root / 'version.json').read_text()
version = json.loads(manifest)['latest']
file = root / ('Element_Tree_Studio_v' + version.replace('.', '_') + '.html')
assert "const APP_VERSION='" + version + "'" in file.read_text()


def test(page, local):
    requests, errors, downloads = [], [], []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('download', lambda item: downloads.append(item))
    page.set_default_timeout(3000)
    latest = str(int(version.split('.')[0]) + 1) + '.0'
    target = 'Element_Tree_Studio_v' + latest.replace('.', '_') + '.html'
    fixture = f"Element Tree Studio <script>const APP_VERSION='{latest}'</script>"

    def reply(route):
        url = route.request.url
        if url == base + file.name:
            return route.fulfill(path=file)
        requests.append(url)
        if body is None:
            return route.abort()
        route.fulfill(body=fixture if url == base + target else body,
                      headers={'Access-Control-Allow-Origin': '*'})

    body = manifest
    page.route('https://**/*', reply)
    page.goto(file.as_uri() if local else base + file.name)
    page.keyboard.press('Shift+u')
    before = page.evaluate('JSON.stringify(project())')
    page.click('#help')
    assert not requests
    assert page.evaluate('compareRelease("1.100","1.99.9")>0 && compareRelease("1.78.0","1.78")===0')
    for body, expected in [(manifest, 'current'), ('{"latest":"1.77"}', 'ahead'),
                           (None, 'error'), ('{"latest":"../bad"}', 'error'),
                           (json.dumps({'latest': latest, 'url': 'https://invalid.example'}), 'available')]:
        page.click('#checkUpdate')
        page.wait_for_function('expected=>releaseState.phase===expected', arg=expected)
        assert page.is_visible('#openUpdate') == (expected == 'available')
    assert requests == [base + 'version.json'] * 5 and not downloads
    assert page.get_attribute('#openUpdate', 'href') == base + target
    assert page.is_visible('#downloadUpdate') == local
    if local:
        with page.expect_download() as event:
            page.click('#downloadUpdate')
        assert event.value.suggested_filename == target
        assert event.value.path().read_text() == fixture
    assert page.evaluate('JSON.stringify(project())') == before
    page.evaluate('changeLanguage("en")')
    assert page.inner_text('#checkUpdate') == 'Check for updates'
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
        for local in (True, False):
            test(browser.new_page(locale='ja-JP'), local)
        browser.close()
        print('PASS')
