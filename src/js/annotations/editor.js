function toggleAnnotation(){
 arrowOn=!arrowOn;source=null;
 if(arrowOn)showArrows=true;
 updateSelectionModeHint();render();svg.focus({preventScroll:true});
}
function toggleLink(a,b){
 if(!arrowOn)return toggleTreeConnection(a,b);
 source=null;
 if(a===b){render();return notify(tr('同じノードには接続できません'))}
 const existing=state.edges.find(e=>e.kind==='arrow'&&e.from===a&&e.to===b);
 if(!existing&&!hasRoom(0,1))return;
 showArrows=true;
 mutate(()=>{
  if(existing)state.edges=state.edges.filter(e=>e!==existing);
  else state.edges.push(makeEdge(a,b,'arrow'));
 });
 return true;
}
function installAnnotationTools(){
 const toggle=$('arrow');
 toggle.setAttribute('role','switch');toggle.setAttribute('aria-keyshortcuts','V');
 const visibility=document.createElement('button');visibility.id='showArrows';
 toggle.after(visibility);
 visibility.onclick=()=>{
  showArrows=!showArrows;
  if(!showArrows&&edge()?.kind==='arrow')chooseSelection('node');
  updateSelectionModeHint();render();
 };
 const output=document.createElement('label');
 output.innerHTML='<input type="checkbox" id="includeArrows" checked> <span></span>';
 $('pngPanel').append(output);
 const panel=document.createElement('div');panel.id='annotationEditor';
 const lineRow=document.createElement('div');lineRow.id='lineRow';
 $('edgeEditor').prepend(lineRow);
 lineRow.append($('edgeStyleField'),...['delink','ngMark','ngRotate','vertical'].map(id=>$(id).closest('.toggleField')));
 $('edgeShapeEditor').after(panel);
 const fields=[
  ['bend','曲がり具合','Bend','<input type="range" min="-500" max="500" step="1">',0],
  ['direction','向き','Direction',['forward','back','both'],'forward'],
  ['tip','先端','Tip',['solid','open','dot'],'solid'],
  ['weight','太さ','Width','<input type="number" min="0.5" max="8" step="0.1">',1.8],
  ['caption','矢印ラベル','Arrow label','<input maxlength="120" type="text">','']
 ];
 const names={forward:['順方向','Forward'],back:['逆方向','Reverse'],both:['双方向','Both'],solid:['三角','Filled'],open:['開いた矢印','Open'],dot:['丸','Dot']};
 const controls=fields.map(([key,ja,en,widget,fallback])=>{
  const label=document.createElement('label');
  label.innerHTML='<span></span>'+(Array.isArray(widget)?'<select>'+widget.map(v=>'<option value="'+v+'"></option>').join('')+'</select>':widget);
  const input=label.lastElementChild;input.id='annotation-'+key;
  input.onchange=()=>{
   const e=edge();if(e?.kind!=='arrow')return;
   const value=typeof fallback==='number'?Number(input.value):input.value;
   if(!validArrow({...e,[key]:value})){input.value=e[key]??fallback;return}
   if(value!==(e[key]??fallback))mutate(()=>e[key]=value);
  };
  if(key==='bend')input.oninput=()=>{
   const e=edge();if(e?.kind!=='arrow')return;
   const old=e.bend;
   try{e.bend=Number(input.value);renderDiagram()}
   finally{if(old===undefined)delete e.bend;else e.bend=old}
  };
  panel.append(label);
  if(key==='weight'){
   const row=document.createElement('div');row.className='weightRow';label.append(row);
   const slider=input.cloneNode();slider.type='range';slider.id='weightSlider';
   slider.setAttribute('aria-label',L('太さ','Width'));row.append(slider,input);
   slider.oninput=()=>{input.value=slider.value;const item=edge();if(!item)return;
    const old=item.weight;try{item.weight=+slider.value;renderDiagram()}finally{if(old==null)delete item.weight;else item.weight=old}};
   slider.onchange=()=>{input.value=slider.value;input.onchange()};
  }
  if(key==='caption'){
   const tools=document.querySelector('[data-label-editor="regionLabel"]').cloneNode(true);
   tools.dataset.labelEditor=input.id;
   tools.querySelectorAll('button').forEach(b=>b.disabled=false);
   const group=document.createElement('div');group.className='wide';group.style.minWidth='0';
   panel.append(group);group.append(label,tools);bindRichEditor(input.id);
  }
  return e=>{
   label.firstChild.textContent=L(ja,en);
   if(key==='weight')$('weightSlider').value=e.weight??fallback;
   if(input.options)for(const opt of input.options)opt.textContent=L(...names[opt.value]);
   if(e&&input.value!==String(e[key]??fallback))input.value=e[key]??fallback;
  };
 });
 const shape=document.createElement('select'),reset=document.createElement('button'),help=document.createElement('small');
 shape.id='annotation-shape';shape.add(new Option('直線','0'));shape.add(new Option('曲線','1'));
 const row=document.createElement('div');row.append(shape);panel.prepend(row);panel.append(reset,help);
 shape.onchange=()=>{const e=edge();if(e?.kind==='arrow')mutate(()=>e.bend=shape.selectedIndex?60:0)};
 reset.onclick=()=>{const e=edge();if(e?.kind==='arrow')mutate(()=>{for(const k of ['ax','ay','bx','by'])delete e[k]})};
 return ()=>{
  const e=edge(),active=e?.kind==='arrow';
  panel.hidden=!active;
  $('vertical').disabled=active;$('vertical').closest('.toggleField').hidden=active;
  if(active){
   for(const refresh of controls)refresh(e);
   shape.selectedIndex=e.bend?1:0;shape.options[0].textContent=L('直線','Straight');shape.options[1].textContent=L('曲線','Curve');
   reset.textContent=L('両端を元のノードに再追従','Reattach both ends to nodes');
   reset.disabled=e.ax==null&&e.bx==null;
   help.textContent=L('中央をドラッグして曲げる。端をドラッグするとその位置に固定されます。再追従で元のノードと一緒に動きます。','Drag the center to bend. Drag either end to pin it in place.');
  }
  if(arrowOn&&mode==='connect')$('modeHint').textContent=L('始点 → 終点。再指定で矢印のみ解除。Vで通常の接続に戻ります。','Start → end. Repeat to remove the arrow only. V returns to tree links.');
  if(active)$('modeHint').textContent=L('説明矢印：Shift＋↑／↓ または Shift＋[／] で曲がりを調整。Enter で直線・曲線を切替。','Arrow: Shift+Up/Down or Shift+[ / ] adjusts bend. Enter toggles straight/curved.');
  toggle.setAttribute('aria-checked',String(arrowOn));
  toggle.textContent=L('説明矢印','Arrows');
  $('connect').textContent=arrowOn?L('矢印接続モード','Arrow mode'):tr('接続モード');
  $('modeSeg').classList.toggle('annotation',arrowOn);
  visibility.textContent=showArrows?L('矢印を隠す','Hide arrows'):L('矢印を表示','Show arrows');
  output.lastElementChild.textContent=L('説明矢印を出力','Export arrows');
 };
}
var syncAnnotations=installAnnotationTools();
var refreshSegments=installSegments();syncAnnotations();refreshSegments();
// Capture handle drags before ordinary edge selection. Only commit on release.
let arrowDrag=null;
function endArrowDrag(ev){
 const d=arrowDrag;
 if(!d||(ev?.pointerId!=null&&ev.pointerId!==d.pointer))return;
 arrowDrag=null;
 if(ev?.type==='pointerup'&&d.next&&edge()===d.e&&mode==='select')
  mutate(()=>Object.assign(d.e,d.next));
 else renderDiagram();
}
svg.addEventListener('pointerdown',ev=>{
 if(arrowDrag)endArrowDrag();
 const h=ev.target.closest('[data-arrow-handle]');
 if(!h||mode!=='select'||ev.button!==0||!ev.isPrimary||edge()?.kind!=='arrow')return;
 ev.preventDefault();ev.stopImmediatePropagation();stopFollowAnimation(true);
 const e=edge();arrowDrag={pointer:ev.pointerId,e,key:h.dataset.arrowHandle,start:point(ev),q:arrowGeometry(e)};
 svg.setPointerCapture(ev.pointerId);
},true);
svg.addEventListener('pointermove',ev=>{
 const d=arrowDrag;
 if(!d||ev.pointerId!==d.pointer)return;
 if(edge()!==d.e||mode!=='select')return endArrowDrag();
 const p=point(ev),dx=p.x-d.start.x,dy=p.y-d.start.y;
 if(!d.next&&Math.hypot(dx,dy)<1)return;
 const {key,q,e}=d;
 if(key==='bend'){
  const goal=dx*q.nx+dy*q.ny;
  let lo=-500,hi=500;
  for(let i=0;i<11;i++){
   const bend=(lo+hi)/2,m=arrowGeometry({...e,bend}).mid;
   if((m.x-q.mid.x)*q.nx+(m.y-q.mid.y)*q.ny<goal)lo=bend;else hi=bend;
  }
  d.next={bend:Math.round((lo+hi)/2)};
 }else{
  const tip=key==='a'?q.u:q.v;
  d.next={[key+'x']:tip.x+dx,[key+'y']:tip.y+dy};
  if(!validArrow({...e,...d.next}))return endArrowDrag();
 }
 const ix=state.edges.indexOf(e);
 state.edges[ix]={...e,...d.next};
 try{renderDiagram()}finally{state.edges[ix]=e}
},true);
for(const type of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(type,endArrowDrag,true);
window.addEventListener('blur',()=>endArrowDrag());
window.addEventListener('keydown',ev=>{if(arrowDrag){endArrowDrag();if(ev.key==='Escape'){ev.preventDefault();ev.stopImmediatePropagation()}}},true);
