"""Compare ink-to-line gaps at 4x, including engines ignoring SVG central baseline."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('ETS_BROWSER'))
    p=b.new_page()
    for version in ['1_88_2','1_94_1']:
        p.goto((Path(__file__).resolve().parents[1]/('older_version' if version=='1_88_2' else '')/('Element_Tree_Studio_v'+version+'.html')).as_uri())
        for letter in ['U','I','A']:
            gaps=p.evaluate("""async letter=>{
              const a=makeNode(letter,'element',60,80),b=makeNode(letter,'element',60,195);
              a.y=80;b.y=195;
              const line=geometry({},a,b);
              const root=el('svg',{width:480,height:1080,viewBox:'0 0 120 270',xmlns:'http://www.w3.org/2000/svg'});
              for(const n of [a,b]){
               const group=el('g',{transform:'translate(60 '+n.y+')'});
               appendRichLabel(group,n,'black',false,displaySegmentLines(n),dims(n).metrics);
               group.querySelector('text').removeAttribute('dominant-baseline');
               root.append(group);
              }
              const img=new Image();img.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(root));await img.decode();
              const c=document.createElement('canvas');c.width=480;c.height=1080;
              const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
              const pixels=ctx.getImageData(0,0,480,1080).data,rows=[];
              for(let i=3;i<pixels.length;i+=4)if(pixels[i]>100)rows.push(Math.floor(i/1920)/4);
              if(!rows.length)throw Error('No ink');
              return [line.y1-rows.filter(y=>y<130).at(-1),rows.find(y=>y>130)-line.y2]
            }""",letter)
            print(version,letter,gaps)
            if version=='1_94_1':assert min(gaps)>2 and abs(gaps[0]-gaps[1])<2
