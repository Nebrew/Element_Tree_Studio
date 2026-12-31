"""Read-only source diagnostics. Findings require human review."""
import re, json, itertools, unicodedata
from collections import defaultdict
from build import ROOT, read

def conflicts(rows):
    seen=defaultdict(list)
    for chord,mode,target,action in rows:
        parts=chord.lower().replace('control','ctrl').split('+')
        key='+'.join(sorted(parts[:-1])+parts[-1:])
        for m,t,a in seen[key]:
            if all(x==y or '*' in (x,y) for x,y in [(m,mode),(t,target)]) and a!=action:
                yield key,a,action
        seen[key].append((mode,target,action))

def bindings(doc):
    for line in doc.splitlines():
        if not line.startswith('| ') or '分類 |' in line:continue
        _,category,keys,action,*_=map(str.strip,line.split('|'))
        for token in re.split(r'\s*/\s*',keys.replace('Ctrl/Cmd','CtrlCmd')):
            token=token.split('（')[0]
            if keys.startswith('Shift+') and ' / ' not in keys and '+' not in token:
                token='Shift+'+token
            mode,target='*','*'
            if token=='Shift+Enter':
                mode={'選択':'canvas','書式':'input'}.get(category,'*')
            if token=='Shift+矢印':target='node'
            for mod in (['Ctrl','Cmd'] if 'CtrlCmd' in token else ['']):
                for key in (list('WASD') if token=='WASD' else [token]):
                    yield key.replace('CtrlCmd',mod),mode,target,line

def translations(pairs,required):
    seen=defaultdict(set)
    norm=lambda s:' '.join(unicodedata.normalize('NFKC',s).split()).casefold()
    for ja,en in pairs:
        seen[norm(ja)].add((ja,en))
        if not ja.strip() or not en.strip() or re.search('[ぁ-ん一-龥]',en):
            yield 'blank or Japanese in English',ja,en
    for values in seen.values():
        if len(values)>1 and len({en for _,en in values})>1 and {ja for ja,_ in values}!={"結合記号","結合記号 "}:yield 'variants',sorted(values)
    for k in sorted(set(required)-{k for k,v in pairs}):yield 'missing',k

def candidates(files):
    source='\n'.join(files.values())
    from collections import Counter
    counts=Counter(re.findall(r"\w+",source))
    blocks=defaultdict(list)
    for path,s in files.items():
        if path.startswith('tests/'):continue
        for m in re.finditer(r'\bfunction\s+(\w+)\s*\(',s):
            name=m[1]
            if counts[name]==1:
                yield 'single occurrence',path,s.count('\n',0,m.start())+1,name
        lines=[' '.join(x.split()) for x in s.splitlines()]
        if not path.endswith('.js') or 'i18n/' in path:continue
        for i in range(len(lines)-5):
            block='\n'.join(lines[i:i+6])
            if len(block)>160:blocks[block].append([path,i+1])
    repeated=[v for v in blocks.values() if len(v)>1]
    for block,loc in blocks.items():
        if len(loc)>1 and not any([[p,i-1] for p,i in loc]==x for x in repeated):yield 'six matching lines',loc,block[:90]

def storage(root):
    d=read(root/'releases.json')
    files=[]
    for k in ('pc','mobile'):
        for v,item in d[k].items():
            if v==d['current'][k]:continue
            p=root/item['path']
            files.extend([p] if p.is_file() else list(x for x in p.rglob('*') if x.is_file()))
    return dict(files=len(files),bytes=sum(x.stat().st_size for x in files),
                versions=len(d['pc'])+len(d['mobile'])-2)

def report(root):
    files={str(p.relative_to(root)):p.read_text() for p in (root/'src').rglob('*')
           if p.suffix in ('.html','.js') and 'vendor' not in p.parts}
    dictionary=files['src/i18n/english.js'].split('};')[0]
    pairs=json.loads(dictionary.partition('=')[2]+'}',object_pairs_hook=list)
    source='\n'.join(files.values())
    labels=re.findall(r"""\btr\(['"]([^'"]+)['"]\)""",source)
    # Preserve whitespace of literal tr() fragments. Static text uses trim().
    bilingual={'日本語','RTSL-1.0 · License / 配布ライセンス'}
    dynamic=set(re.findall(r"""(?:\bL\(|uiLang==='ja'\?)'([^']+)'[,:]'[^']+'""",source))
    static=re.findall(r'>\s*([^<>\n]*[ぁ-ん一-龥][^<>\n]*)<',files['src/html/editor.html'])
    labels.extend(k.strip() for k in static if k.strip() not in bilingual|dynamic)
    return dict(shortcuts=list(conflicts(registry(files['src/js/shortcuts.js'])))+list(conflicts(bindings((root/'SHORTCUTS.md').read_text()))),
                translations=list(translations(pairs,labels)),
                review=list(candidates({**files,**{str(p.relative_to(root)):p.read_text() for p in (root/'tests').glob('*.py')}})),storage=storage(root))

def registry(source):
    for row in source.split('const KEYBOARD_COMMANDS=[')[1].split('];')[0].splitlines():
        if not row.strip().startswith('{id:'):continue
        ident,group,combo=re.search(r"id:'([^']+)',group:'([^']+)',combo:(?:tr\()?'([^']+)'",row).groups()
        condition=row.partition('when:')[2].partition(',run:')[0]
        def value(name):
            m=re.search(name+r"==='(\w+)'",condition)
            return m[1] if m else '*'
        target='enclosure' if '!!activeEnclosure()' in condition and '||' not in condition else value('selectionTarget')
        for key,_,_,_ in bindings('| command | '+combo+' | '+ident+' |'):
            yield group+'/'+key,value('mode'),target,ident
