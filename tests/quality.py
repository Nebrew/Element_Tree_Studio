"""Standard-library only. No browser or external resources."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from audit import conflicts,translations,candidates,bindings
a=('Ctrl+Shift+A','select','node','one')
for b,expected in [(('Shift+Ctrl+A','*','node','two'),True),
                   (('Ctrl+Shift+A','connect','node','two'),False),
                   (('Ctrl+Shift+A','select','edge','two'),False),
                   (('Ctrl+A','select','node','two'),False)]:
    assert bool(list(conflicts([a,b])))==expected
assert not list(translations([('保存','Save')],['保存']))
assert len(list(translations([('保存','Save'),('保存','Store'),('開く','')],['閉じる'])))==3
sample='function orphan(){}\n'+'const abcdefghijklmnopqrstuv=42;\n'*7
assert len(list(candidates({'sample.js':sample})))>=2
assert not list(candidates({'sample.js':'function used(){} used()'}))
assert list(conflicts(bindings('| a | F | one |\n| b | F | two |')))
from audit import registry
entry="{id:'one',group:'plain',combo:'F',when:()=>mode==='select'&&selectionTarget==='node',run:f},"
def collision(second):
    return list(conflicts(registry('const KEYBOARD_COMMANDS=[\n'+entry+'\n'+second+'\n];')))
other=entry.replace('one','two')
assert collision(other)
assert not collision(other.replace('node','edge'))
assert not collision(other.replace('select','connect'))
