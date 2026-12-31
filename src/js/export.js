function exportSceneItems(){
 const only=$('exportRange').value==='selection';
 const nodes=only?selectedNodes():state.nodes;
 const nodeIds=new Set(nodes.map(n=>n.id));
 const edges=state.edges.filter(e=>nodeIds.has(e.from)&&nodeIds.has(e.to));
 const enclosures=only?state.enclosures.filter(a=>a.id===enclosureId):state.enclosures;
 return {nodes,edges,enclosures};
}
function exportPalette(background){
 return background==='paper'?'paper':background==='theme'?'theme':'light';
}
function buildExportSVG(nodes,edges,{padding=0,background='transparent',enclosures=state.enclosures}={}){
 if($('includeArrows')?.checked===false)edges=edges.filter(e=>e.kind!=='arrow');
 const visibleEdges=edges.filter(e=>e.style!=='transparent');
 let b=expandBoundsWithEnclosures(nodes.length?domainBounds(nodes,visibleEdges):null,enclosures);
 if(!b)b={x:0,y:0,w:100,h:100};
 const root=el('svg',{xmlns:NS,width:Math.ceil(b.w+2*padding),height:Math.ceil(b.h+2*padding),
  viewBox:`${b.x-padding} ${b.y-padding} ${b.w+padding*2} ${b.h+padding*2}`});
 const artwork=el('g');root.append(artwork);
 renderScene(artwork,nodes,edges,{mode:'export',palette:exportPalette(background),enclosures});
 // Measure the actual text, region captions and line decorations in SVG units.
 // Always detach the temporary element, including when getBBox() throws.
 document.body.append(root);
 try{
  root.style.position='fixed';root.style.left='-100000px';
  const actual=artwork.getBBox();
  if([actual.x,actual.y,actual.width,actual.height].every(Number.isFinite)){
   const x=Math.min(b.x,actual.x),y=Math.min(b.y,actual.y);
   b={x,y,w:Math.max(b.x+b.w,actual.x+actual.width)-x,
    h:Math.max(b.y+b.h,actual.y+actual.height)-y};
  }
 }finally{root.remove()}
 // SVG getBBox excludes filter effects.
 const bleed=nodes.reduce((m,n)=>n.blur?Math.max(m,Math.ceil(4*blurRadius(n))):m,0);
 padding+=bleed;
 const width=Math.ceil(b.w+padding*2),height=Math.ceil(b.h+padding*2);
 root.removeAttribute('style');root.setAttribute('width',width);root.setAttribute('height',height);
 root.setAttribute('viewBox',`${b.x-padding} ${b.y-padding} ${width} ${height}`);
 if(background!=='transparent')root.insertBefore(el('rect',{x:b.x-padding,y:b.y-padding,
  width,height,fill:background==='theme'?(state.dark?'#15212c':'#fafcfd'):'#ffffff'}),artwork);
 return {root,artwork,width,height};
}
async function exportPNG(){
 const {nodes,edges,enclosures}=exportSceneItems();
 if(!nodes.length&&!enclosures.length)return notify(tr('出力するノード・強調囲みがありません'));
 const padding=Number($('padding').value),scale=Number($('exportScale').value);
 if(!Number.isFinite(padding)||padding<0||padding>300)return notify(tr('余白は0〜300です'));
 const background=$('exportBg').value;
 let output;
 try{output=buildExportSVG(nodes,edges,{padding,background,enclosures})}
 catch(err){console.error(err);return notify(tr('PNGの描画範囲を取得できませんでした'))}
 const {root,width,height}=output;
 if(width*scale>16000||height*scale>16000||width*height*scale*scale>64000000)
  return notify(tr('画像が大きすぎます。倍率や構造間隔を小さくしてください'));
 const outputName=filename('png');
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml;charset=utf-8'}));
 try{
  await document.fonts.ready;
  const img=new Image();
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url});
  const canvas=document.createElement('canvas');canvas.width=width*scale;canvas.height=height*scale;
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNG encoding failed');
  download(blob,outputName);notify(tr('PNGの保存を開始しました'));
 }catch(err){console.error(err);notify(tr('PNG出力に失敗しました。倍率を下げて再試行してください'))}
 finally{URL.revokeObjectURL(url)}
}
bind('png',exportPNG);
// SVG outline export uses the browser's text positions and HarfBuzz glyph outlines.
const outlineFallbackFamilies={
 serif:['Times New Roman','Liberation Serif','Noto Serif','DejaVu Serif'],
 'sans-serif':['Arial','Liberation Sans','DejaVu Sans','Noto Sans'],
 monospace:['Courier New','Liberation Mono','DejaVu Sans Mono']
};
const outlineExtraFamilies=['Segoe UI','Lucida Sans Unicode','Yu Gothic','Meiryo','MS Gothic','Noto Sans CJK JP','Noto Serif CJK JP','Noto Sans Symbols 2'];
const outlineAliases={
 'times new roman':['Liberation Serif','Tinos'],
 arial:['Liberation Sans','Arimo']
};
const outlineFontKey=s=>s.trim().replace(/^["']|["']$/g,'').toLowerCase();
const outlineFontFiles=new Map();
let installedOutlineFonts=null, svgExportRunning=false;
const OUTLINE_PREF_KEY='element-tree-studio-svg-outlines';
try{$('exportPaths').checked=localStorage.getItem(OUTLINE_PREF_KEY)!=='false'}catch{}
function updateOutlineControls(){
 $('pathState').textContent=tr($('exportPaths').checked?'パス化 ON':'パス化 OFF');
 $('outlineFontControls').hidden=!$('exportPaths').checked}
$('exportPaths').onchange=()=>{
 try{localStorage.setItem(OUTLINE_PREF_KEY,String($('exportPaths').checked))}catch{}
 updateOutlineControls();
};
$('outlineFontFiles').onchange=()=>{
 const input=$('outlineFontFiles');
 for(const file of input.files){
  if(outlineFontFiles.size>=24)break;
  outlineFontFiles.set(file.name,file);
 }
 input.value='';
 $('outlineStatus').textContent=outlineFontFiles.size+tr('個のフォントファイルを選択済み。SVGを書き出してください。');
};
updateOutlineControls();

const manualOutlineSources=new WeakMap();
const installedOutlineSources=new WeakMap();
const maxOutlineFontBytes=48*1024*1024;
function readOutlineFaces(hb,bytes){
 const view=new DataView(bytes);
 if(bytes.byteLength<12||bytes.byteLength>maxOutlineFontBytes)throw Error(tr('フォントファイルのサイズが対応範囲外です'));
 const signature=view.getUint32(0);
 const collection=signature===0x74746366; // ttcf
 if(!collection&&![0x00010000,0x4f54544f,0x74727565].includes(signature))
  throw Error(tr('TTF・OTF・TTC形式のフォントを選んでください'));
 const count=collection?view.getUint32(8):1;
 if(count<1||count>64||collection&&12+count*4>bytes.byteLength)throw Error(tr('フォントを読み込めません'));
 const blob=new hb.Blob(bytes);
 const faces=[];
 for(let index=0;index<count;index++){
  const face=new hb.Face(blob,index);
  if(!face.referenceTable('cmap')||!face.upem)continue;
  const names=face.listNames();
  const readNames=ids=>[...new Set(names.filter(entry=>ids.includes(entry.nameId))
   .map(entry=>face.getName(entry.nameId,entry.language)).filter(Boolean))];
  const family=readNames([1,16]);
  if(!family.length)continue;
  const style=readNames([2,17]).join(' ');
  const os2=face.referenceTable('OS/2');
  const os2view=os2&&new DataView(os2.buffer,os2.byteOffset,os2.byteLength);
  const weight=os2view?.byteLength>=6?os2view.getUint16(4):/bold/i.test(style)?700:400;
  const italic=/italic|oblique|斜体/i.test(style)||Boolean(os2view?.byteLength>=64&&(os2view.getUint16(62)&0x201));
  faces.push({face,font:new hb.Font(face),family:new Set(family.map(outlineFontKey)),
   name:family[0],weight,italic,paths:new Map(),smallCaps:face.getTableFeatureTags('GSUB').includes('smcp')});
 }
 if(!faces.length)throw Error(tr('文字の輪郭を持つフォントを読み込めません'));
 return faces;
}
async function loadOutlineFaces(hb,source,local){
 const cache=local?installedOutlineSources:manualOutlineSources;
 if(!cache.has(source)){
  cache.set(source,(async()=>{
   const file=local?await source.blob():source;
   if(file.size>maxOutlineFontBytes)throw Error(tr('フォントファイルは48MB以下にしてください'));
   return readOutlineFaces(hb,await file.arrayBuffer());
  })());
 }
 return cache.get(source);
}
function outlineFamilies(cssFamily){
 const families=cssFamily.split(',').map(outlineFontKey);
 return [...new Set(families.flatMap(name=>[name,...(outlineAliases[name]||[]),...(outlineFallbackFamilies[name]||[])])
  .concat(outlineExtraFamilies,outlineFallbackFamilies['sans-serif']).map(outlineFontKey))];
}
function compareOutlineFaces(a,b,style){
 const distance=face=>Number(face.italic!==style.italic)*1000+Math.abs(face.weight-style.weight);
 return distance(a)-distance(b);
}
function makeOutlineFontResolver(hb,manual,installed){
 const byFamily=new Map();
 for(const source of installed){
  const family=outlineFontKey(source.family);
  if(!byFamily.has(family))byFamily.set(family,[]);
  byFamily.get(family).push(source);
 }
 const cache=new Map();
 function orderedFaces(family,style){
  const id=[family,style.weight,style.italic].join('/');
  if(!cache.has(id)){
   cache.set(id,(async()=>{
    const direct=manual.filter(face=>face.family.has(family));
    const sources=(byFamily.get(family)||[]).slice().sort((a,b)=>{
     const attributes=source=>({weight:/bold/i.test(source.style)?700:400,italic:/italic|oblique/i.test(source.style)});
     return compareOutlineFaces(attributes(a),attributes(b),style);
    });
    // Most families have four faces. Load only enough for the usual bold/italic variants.
    const available=await Promise.allSettled(sources.slice(0,8).map(source=>loadOutlineFaces(hb,source,true)));
    return [...direct,...available.flatMap(r=>r.status==='fulfilled'?r.value:[])]
     .filter(face=>face.family.has(family)).sort((a,b)=>compareOutlineFaces(a,b,style));
   })());
  }
  return cache.get(id);
 }
 return async (cluster,style)=>{
  const variants=[...new Set([cluster,cluster.normalize('NFC')])];
  for(const family of style.families){
   for(const face of await orderedFaces(family,style)){
    const supported=variants.find(value=>Array.from(value).every(char=>
     /\p{Default_Ignorable_Code_Point}/u.test(char)||face.font.nominalGlyph(char.codePointAt(0))!==undefined));
    if(supported!==undefined)return {face,text:supported};
   }
  }
  throw Error('「'+cluster.slice(0,18)+tr('」をパス化できるフォントがありません。')+style.families[0]+tr(' など、図で使うフォントを選んでください。'));
 };
}
function svgAddressableText(span){
 const raw=span.textContent;
 const count=span.getNumberOfChars();
 if(raw.length===count)return raw;
 // SVG collapses whitespace across tspans. Use the browser's addressable length
 // to distinguish a retained inter-span space from trimmed edge spaces.
 const collapsed=raw.replace(/[\t\r\n ]+/g,' ');
 return [collapsed,collapsed.trimEnd(),collapsed.trimStart(),collapsed.trim()]
  .find(value=>value.length===count)??collapsed.slice(0,count);
}
function glyphOutline(hb,face,glyph){
 if(!face.paths.has(glyph))face.paths.set(glyph,face.font.glyphToPath(glyph));
 return face.paths.get(glyph);
}
function shapedOutline(hb,run){
 const buffer=new hb.Buffer();
 buffer.addText(run.text);
 buffer.guessSegmentProperties();
 const features=run.nativeCaps?[hb.Feature.fromString('smcp')]:[];
 hb.shape(run.face.font,buffer,features);
 return buffer.getGlyphInfosAndPositions();
}
function outlineBaselineOffset(computed){
 if(!textMeasure||computed.dominantBaseline!=='central')return 0;
 // SVG geometry returns the central baseline for these labels, whereas glyph
 // outlines use the alphabetic baseline of each span at its own font size.
 textMeasure.font=[computed.fontStyle,computed.fontWeight,computed.fontSize,computed.fontFamily].join(' ');
 const metrics=textMeasure.measureText('M');
 return ((metrics.fontBoundingBoxAscent??0)-(metrics.fontBoundingBoxDescent??0))/2;
}
async function outlineSpan(hb,span,resolveFont,group){
 const string=svgAddressableText(span);
 if(!string.trim())return;
 const computed=getComputedStyle(span);
 const style={families:outlineFamilies(computed.fontFamily),size:parseFloat(computed.fontSize),
  italic:computed.fontStyle!=='normal',weight:Number(computed.fontWeight),smallCaps:computed.fontVariantCaps==='small-caps'};
 const baselineOffset=outlineBaselineOffset(computed);
 const segments=new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(string);
 const runs=[];
 for(const {segment,index} of segments){
  const {face,text}=await resolveFont(segment,style);
  const upper=text.toUpperCase();
  const caps=style.smallCaps&&upper!==text;
  const nativeCaps=style.smallCaps&&face.smallCaps;
  const syntheticCaps=caps&&!nativeCaps&&Array.from(upper).every(char=>face.font.nominalGlyph(char.codePointAt(0))!==undefined);
  const previous=runs.at(-1);
  const direction=/[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}]/u.test(text)?'rtl':
   /[\p{Letter}\p{Number}]/u.test(text)?'ltr':previous?.direction??'ltr';
  const value=syntheticCaps?upper:text;
  if(previous?.face===face&&previous.syntheticCaps===syntheticCaps&&previous.nativeCaps===nativeCaps&&previous.direction===direction){
   previous.text+=value;
   previous.end=index+segment.length;
  }else runs.push({face,text:value,index,end:index+segment.length,syntheticCaps,nativeCaps,direction});
 }
 const attrNumber=n=>Number(n.toFixed(5));
 for(const run of runs){
  const glyphs=shapedOutline(hb,run);
  const start=span.getStartPositionOfChar(run.index);
  const end=span.getEndPositionOfChar(run.end-1);
  const width=span.getSubStringLength(run.index,run.end-run.index);
  const {face}=run;
  const em=style.size/face.face.upem;
  const naturalWidth=glyphs.reduce((sum,glyph)=>sum+glyph.xAdvance,0);
  const scaleX=naturalWidth>0&&width>0?width/naturalWidth:em;
  const scaleY=run.syntheticCaps?em*.70:em;
  const shear=style.italic&&!face.italic?.22*scaleY:0;
  const syntheticBold=style.weight>=600&&face.weight<600;
  let x=Math.min(start.x,end.x),y=start.y+baselineOffset;
  for(const glyph of glyphs){
   const path=glyphOutline(hb,face,glyph.codepoint);
   if(path){
    const transform=[scaleX,0,shear,-scaleY,x+glyph.xOffset*scaleX,y-glyph.yOffset*scaleY].map(attrNumber);
    const attrs={d:path,transform:'matrix('+transform.join(' ')+')'};
    if(syntheticBold){
     attrs.stroke='currentColor';
     attrs['stroke-width']=attrNumber(face.face.upem*.023);
     attrs['stroke-linejoin']='round';
    }
    group.append(el('path',attrs));
   }else if(glyph.codepoint===0)throw Error('「'+run.text+tr('」の文字の輪郭を取得できません'));
   x+=glyph.xAdvance*scaleX;
   y-=glyph.yAdvance*scaleY;
  }
 }
}
async function outlineExportText(root,artwork,padding,installed){
 const labels=Array.from(artwork.querySelectorAll('text'));
 if(!labels.some(label=>label.textContent.trim())){labels.forEach(label=>label.remove());return;}
 const hb=await loadOutlineEngine();
 const results=await Promise.allSettled([...outlineFontFiles.values()].map(file=>loadOutlineFaces(hb,file,false)));
 const manual=results.flatMap(r=>r.status==='fulfilled'?r.value:[]);
 const resolveFont=makeOutlineFontResolver(hb,manual,installed);
 if(!manual.length&&!installed.length){
  const rejection=results.find(result=>result.status==='rejected');
  throw rejection?.reason??Error(tr('文字のパス化にはフォントへのアクセス許可かフォントファイルが必要です。'));
 }
 root.style.position='fixed';
 root.style.left='-100000px';
 document.body.append(root);
 try{
  for(const label of labels){
   const fill=getComputedStyle(label).fill;
   const group=el('g',{fill,color:fill,'aria-label':label.textContent});
   const transform=label.getAttribute('transform');
   if(transform)group.setAttribute('transform',transform);
   for(const span of label.childElementCount?label.children:[label])await outlineSpan(hb,span,resolveFont,group);
   label.replaceWith(group);
  }
  const box=artwork.getBBox(), before=root.getAttribute('viewBox').split(/\s+/).map(Number);
  const x=Math.min(before[0],box.x-padding),y=Math.min(before[1],box.y-padding);
  const width=Math.ceil(Math.max(before[0]+before[2],box.x+box.width+padding)-x);
  const height=Math.ceil(Math.max(before[1]+before[3],box.y+box.height+padding)-y);
  root.setAttribute('viewBox',[x,y,width,height].join(' '));
  root.setAttribute('width',width);
  root.setAttribute('height',height);
  const bg=root.firstElementChild;
  if(bg?.localName==='rect'){
   for(const [key,value] of Object.entries({x,y,width,height}))bg.setAttribute(key,value);
  }
 }finally{
  root.remove();
  root.removeAttribute('style');
 }
}

async function exportSVG(){
 if(svgExportRunning)return;
 const {nodes,edges,enclosures}=exportSceneItems();
 if(!nodes.length&&!enclosures.length)return notify(tr('出力するノード・強調囲みがありません'));
 const padding=Number($('padding').value);
 if(!Number.isFinite(padding)||padding<0||padding>300)return notify(tr('余白は0〜300です'));
 const background=$('exportBg').value,outline=$('exportPaths').checked;
 const outputName=filename('svg'),sourceState=state;
 const needsFonts=outline&&(nodes.some(n=>n.text.trim())||
  (state.domainsVisible!==false&&includedDomains(nodes).some(d=>d.label.trim())));
 // Ask within the button or shortcut event: browser font access needs user activation.
 if(needsFonts&&!installedOutlineFonts&&!outlineFontFiles.size&&typeof window.queryLocalFonts==='function'){
  installedOutlineFonts=window.queryLocalFonts().catch(()=>[]);
 }
 svgExportRunning=true;
 $('svgExport').disabled=true;
 if(outline)$('outlineStatus').textContent=tr('SVGを準備しています…');
 try{
  await document.fonts.ready;
  // Domain and font helpers read the active page. Never mix pages after an await.
  if(state!==sourceState)return notify(L('ページが変わったためSVG出力を中止しました','Page changed. SVG export cancelled.'));
  const {root,artwork}=buildExportSVG(nodes,edges,{padding,background,enclosures});
  if(outline)await outlineExportText(root,artwork,padding,await (installedOutlineFonts??[]));
  const xml=new XMLSerializer().serializeToString(root);
  const blob=new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n',xml],{type:'image/svg+xml;charset=utf-8'});
  download(blob,outputName);
  if(outline)$('outlineStatus').textContent=tr('文字をパス化したSVGを書き出しました。');
  notify(outline?tr('パス化したSVGの保存を開始しました'):tr('SVGの保存を開始しました'));
 }catch(err){
  console.error(err);
  if(outline){
   activateSettingsTab('png');
   $('svgOptions').open=true;
   requestAnimationFrame(()=>$('outlineStatus').scrollIntoView({block:'nearest'}));
   $('outlineStatus').textContent=err.message+tr(' フォントを選ぶか、パス化をオフにして再試行してください。');
   notify(tr('SVGの文字をパス化できませんでした。画像出力設定を確認してください'));
   // A later click can prompt again after a denied or unavailable permission.
   if(installedOutlineFonts&&!(await installedOutlineFonts).length)installedOutlineFonts=null;
  }else notify(tr('SVG出力に失敗しました。画像出力設定を確認してください'));
 }finally{
  svgExportRunning=false;
  $('svgExport').disabled=false;
 }
}
bind('svgExport',exportSVG);


// Choose a single node, using the last explicitly clicked / keyboard-selected
// node as the focus when a multi-selection is active.
function focusedSelectionNode(){
 const ids=[...selected].filter(k=>!!node(k));
 if(!ids.length)return null;
 return node(ids.includes(activeSelectionId)?activeSelectionId:ids[ids.length-1]);
}
function navigateSelection(direction,extend=false){
 if(extend && (mode!=='select'||selectionTarget!=='node'))return false;
 const from=focusedSelectionNode();
 if(!from)return false; // Do not change selection when nothing is selected.
 const candidates=state.nodes.filter(n=>n.id!==from.id);
 let next=null;
 if(direction==='left'||direction==='right'){
  // Horizontal movement is restricted to the same *tier*.
  const forward=direction==='right'?1:-1;
  next=candidates.filter(n=>n.tier===from.tier&&(n.x-from.x)*forward>0.01)
   .sort((a,b)=>Math.abs(a.x-from.x)-Math.abs(b.x-from.x)||Math.abs(a.y-from.y)-Math.abs(b.y-from.y))[0];
 }else{
  const forward=direction==='down'?1:-1;
  const inDirection=n=>(n.y-from.y)*forward>0.01;
  // Tree edges take precedence over visually adjacent unconnected nodes.
  // Connection orientation does not override the drawn up/down positions.
  const linkedIds=new Set();
  for(const e of state.edges){
   if(e.kind!=='tree')continue;
   if(e.from===from.id)linkedIds.add(e.to);
   if(e.to===from.id)linkedIds.add(e.from);
  }
  const linked=candidates.filter(n=>linkedIds.has(n.id)&&inDirection(n));
  if(linked.length){
   // With more than one branch, prefer the closest horizontal alignment.
   next=linked.sort((a,b)=>Math.abs(a.x-from.x)-Math.abs(b.x-from.x)||Math.abs(a.y-from.y)-Math.abs(b.y-from.y))[0];
  }else{
   // If no eligible tree connection exists, use the nearest visible tier.
   next=candidates.filter(inDirection)
    .sort((a,b)=>Math.abs(a.y-from.y)-Math.abs(b.y-from.y)||Math.abs(a.x-from.x)-Math.abs(b.x-from.x))[0];
  }
 }
 if(!next)return false;
 chooseSelection('node',next.id,{extend,keepSource:mode==='connect'});
 followNodeIntoView(next);
 render();
 return true;
}

// Selection target is UI state, separate from saved node/domain data.
function edgeCenter(e){
 if(e.kind==='arrow')return arrowGeometry(e).mid;
 if(isTriangle(e)){
  const t=triangleGeometry(e);
  return {x:(t.apex.x+t.left.x+t.right.x)/3,y:(t.apex.y+t.left.y+t.right.y)/3};
 }
 const p=geometry(e);
 return {x:(p.x1+p.x2)/2,y:(p.y1+p.y2)/2};
}
function focusNearestEdge(ref){
 if(!state.edges.length){edgeId=null;return;}
 const p=ref||{x:state.view.x+state.view.w/2,y:state.view.y+state.view.h/2};
 edgeId=state.edges.filter(e=>showArrows||e.kind!=='arrow').sort((a,b)=>{
  const x=edgeCenter(a),y=edgeCenter(b);
  const da=(x.x-p.x)**2+(x.y-p.y)**2,db=(y.x-p.x)**2+(y.y-p.y)**2;
  return da-db||a.id.localeCompare(b.id);
 })[0]?.id||null;
}
function toggleSelectionTarget(){
 if(mode!=='select')return false;

 // Skip empty kinds so Shift+Q remains useful on an unannotated tree.
 const order=['node','region','edge'];
 let index=order.indexOf(selectionTarget);
 let target='node';
 for(let k=0;k<3;k++){
  index=(index+1)%3;
  const candidate=order[index];
  if(candidate==='region'&&!state.domains.length)continue;
  if(candidate==='edge'&&!state.edges.length)continue;
  target=candidate;break;
 }
 if(target==='region'){
  const focus=focusedSelectionNode();
  if(!currentDomain()){
   const containing=focus?state.domains.filter(d=>d.members.includes(focus.id)):[];
   const sorted=(containing.length?containing:state.domains).slice().sort((a,b)=>{
    const ra=domainRect(a),rb=domainRect(b);
    return containing.length?(ra.w*ra.h-rb.w*rb.h):((ra.y-rb.y)||(ra.x-rb.x));
   });
   domainId=sorted[0]?.id||null;
  }
  chooseSelection('region',domainId);
 }else if(target==='edge'){
  const focus=focusedSelectionNode();
  const region=currentDomain();
  let ref=focus?{x:focus.x,y:focus.y}:null;
  if(!ref&&region){const r=domainRect(region);ref={x:r.x+r.w/2,y:r.y+r.h/2};}
  if(!edge())focusNearestEdge(ref);
  chooseSelection('edge',edgeId);
 }else{
  chooseSelection('node',selected);
 }
 updateSelectionModeHint();render();
 return true;
}
