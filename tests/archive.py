"""Validate archive links, entry points, and the shared v1.84.1 snapshot."""
import json,re,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[1]
import sys
sys.path.insert(0, str(root/'scripts'))
from release import format_notes
from check_links import check_notes

def test_notes():
    expected = '- A\n- B\n- C\n- D'
    assert format_notes(' A\r\n\n- B\n・C\n* D') == expected
    assert format_notes(expected) == expected
    check_notes('## v2\n'+expected, 'fixture')
    for invalid in ('', 'A', '- ', '- - B', '- A\nB'):
        try:
            check_notes('## v2\n- OK\n## v1\n'+invalid, 'fixture')
        except ValueError:
            continue
        raise AssertionError(invalid)
    for empty in (' ', '・', '- '):
        try:
            format_notes(empty)
        except ValueError:
            continue
        raise AssertionError(empty)

test_notes()

def read(path):return (root/path).read_text()
def links(path):return re.findall(r'https://nebrew.github.io/Element_Tree_Studio/([^\s)]*)',read(path))
def routes(name):return json.loads(re.search('const '+name+r'=(\[.*?\]);',read('404.html'))[1])
for url in links('CHANGELOG.md')+links('pwa/CHANGELOG.md'):
    url=url.split("?")[0].split("#")[0]
    path=root/url
    if url.endswith('/'):path=path/'index.html'
    assert path.is_file(),url
for name in routes('desktop'):
    assert 'older_version/'+name in links('CHANGELOG.md')
    assert not (root/name).exists()
for name in routes('mobile'):
    folder='older_version/mobile/'+name+'/'
    assert folder in links('pwa/CHANGELOG.md')
    assert not (root/name).exists()
    for ref in re.findall(r"""['"]((?:\.\.?/)+[\w./-]+)['"]""",read(folder+'index.html')):
        assert (root/folder/ref).is_file(),(name,ref)
shared='Element_Tree_Studio_v1_84_1.html'
assert shared in links('CHANGELOG.md')
assert hashlib.sha256((root/shared).read_bytes()).hexdigest()=='31e0377accf42c72a362810111e1070615bd23ce6a15d53e77d83e3ca7f11704'
print('PASS archive')
