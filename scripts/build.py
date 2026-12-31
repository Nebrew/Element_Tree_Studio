"""Assemble bytes in original script order. No bundler, network or reformatting."""
from pathlib import Path
import json, hashlib, argparse

ROOT=Path(__file__).resolve().parents[1]
def read(path):
    return json.loads(path.read_bytes())

def save(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def filename(v):
    return 'Element_Tree_Studio_v'+v.replace('.','_')+'.html'

def build(root):
    return b''.join((root/'src'/piece).read_bytes() for piece in read(root/'src/order.json'))

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--out',type=Path)
    out=cli.parse_args().out
    data=build(ROOT)
    if out:
        with out.open('xb') as f:f.write(data)
    elif data!=(ROOT/filename(read(ROOT/'releases.json')['current']['pc'])).read_bytes():
        raise SystemExit('Build differs from published HTML')
    print(hashlib.sha256(data).hexdigest())
