 if(labelDrag?.pointer!==e.pointerId)return;
 moveLabelDrag(e);
 const a=labelDrag;
 cancelLabelDrag();
 if(!a?.pos)return;
 chooseSelection('region',a.d.id);
 updateSelectionModeHint();
 if(a.d.pos!==a.pos){
  mutate(()=>{a.d.pos=a.pos});
  if(fitMode)fit();
 }
 else render();
 const hit=labelHitTarget(a.d.id);
 if(hit&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const r=hit.lastElementChild.getBBox(),s=a.center;
  const x=a.dx+s.x-r.x+(s.width-r.width)/2,y=a.dy+s.y-r.y+(s.height-r.height)/2;
  hit.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'none'}],130);
 }
});
for(const type of ['pointercancel','lostpointercapture'])
 svg.addEventListener(type,e=>{if(labelDrag?.pointer===e.pointerId)cancelLabelDrag()});
window.addEventListener('blur',cancelLabelDrag);
window.addEventListener('keydown',e=>{if(e.key==='Escape')cancelLabelDrag()},true);
window.addEventListener('pointerdown',cancelLabelDrag,true);
svg.addEventListener('pointerdown',ev=>{if(ev.button!==0)return;stopFollowAnimation(true);const domainLabel=ev.target.closest('[data-domain-label]');
 if(domainLabel){

  if(mode==='connect'){
   setMode('select',false);
   chooseSelection('region',domainLabel.dataset.domainLabel);
   updateSelectionModeHint();render();scrollEnclosureInspectorToTop();svg.focus({preventScroll:true});
   svg.dispatchEvent(new Event('editconnection'));return;
  }
  if(mode!=='select')return;
  const newDomain=domainLabel.dataset.domainLabel;
  const d=state.domains.find(item=>item.id===newDomain);
  if(d&&ev.isPrimary&&!gesture){
   svg.setPointerCapture(ev.pointerId);
   labelDrag={pointer:ev.pointerId,d,start:point(ev),x:ev.clientX,y:ev.clientY};
  }
  // Preserve a second click on the same label as deselection, but a click
  // after selecting a different object type should always select this region.
  chooseSelection('region',selectionTarget==='region'&&domainId===newDomain?null:newDomain);
  updateSelectionModeHint();render();return;
 }
 const n=ev.target.closest('[data-node]'),enclosureHit=ev.target.closest('[data-enclosure]'),
  e=ev.target.closest('[data-edge]'),p=point(ev);
 if(enclosureHit&&mode==='select'&&selectionTarget!=='edge'&&selectionTarget!=='region'&&
    (ev.target.hasAttribute('data-enclosure-handle')||ev.target.hasAttribute('data-enclosure-hit'))){
  const obj=state.enclosures.find(a=>a.id===enclosureHit.dataset.enclosure);
  if(obj){
   const wasActive=enclosureId===obj.id;
   const handle=ev.target.getAttribute('data-enclosure-handle');
   if(!wasActive||selected.size||edgeId||domainId){chooseSelection('node');enclosureId=obj.id;scrollEnclosureInspectorToTop();}
   gesture={type:handle?'enclosure-resize':'enclosure-move',item:obj.id,handle,
    p,start:clone(state),moved:false};updateSelectionModeHint();render();
   svg.setPointerCapture(ev.pointerId);return;
  }
 }

 if(n){
  const nid=n.dataset.node;
  if(mode==='select')guideEvent('pick',nid);
  // Commit the connection only on release, so a drag cannot toggle an edge.
  if(mode==='connect'){
   gesture={type:'linkPress',pointer:ev.pointerId,id:nid,x:ev.clientX,y:ev.clientY,p,threshold:ev.pointerType==='touch'?12:7};
   svg.setPointerCapture(ev.pointerId);return;
  }
  if(mode!=='select'){
   // Clicking a node in connection mode must also focus it for keyboard navigation.
   chooseSelection('node',nid,{keepSource:true});
   if(source){if(mode==='connect')toggleLink(source,nid);else connect(source,nid);source=null}else source=nid;
   render();return;
  }
  // A node click changes the selection kind immediately, even after choosing
  // a region or connection with the mouse/keyboard.
  if(ev.shiftKey){chooseSelection('node',nid,{toggle:true});updateSelectionModeHint();render();return}
  chooseSelection('node',selected.has(nid)?[...selected]:[nid],{focus:nid});
  updateSelectionModeHint();
  const ys=new Set(selectedNodes().filter(n=>!n.locked).map(n=>n.id));
  if(ys.size)gesture={type:'node',p,start:clone(state),xs:horizontalMovers(ys),ys,anchorId:nid,moved:false};
  render();
 }else if(e){
  const fromConnect=mode==='connect';
  if(fromConnect)setMode('select',false);
  if(mode!=='select')return;
  chooseSelection('edge',e.dataset.edge);
  updateSelectionModeHint();render();scrollEnclosureInspectorToTop();svg.focus({preventScroll:true});
  if(fromConnect)svg.dispatchEvent(new Event('editconnection'));
  return;
 }else{
  if(mode!=='select'){source=null;render();return}
  gesture={type:ev.shiftKey?'box':'pan',p,start:clone(state),client:{x:ev.clientX,y:ev.clientY},moved:false};
  if(!ev.shiftKey){chooseSelection('node');updateSelectionModeHint();}
  render();
 }
 svg.setPointerCapture(ev.pointerId);
});
svg.addEventListener('pointermove',ev=>{
 if(gesture?.type==='linkPress'){
  const press=gesture;
  if(press.pointer!==ev.pointerId||Math.hypot(ev.clientX-press.x,ev.clientY-press.y)<press.threshold)return;
  gesture=null;
  if(mode!=='connect'||!node(press.id))return;
  setMode('select',false);chooseSelection('node',press.id);updateSelectionModeHint();
  if(!node(press.id).locked){
   const ys=new Set([press.id]);
   gesture={type:'node',p:press.p,start:clone(state),xs:horizontalMovers(ys),ys,anchorId:press.id,moved:false};
  }
  render();
 }
 if(!gesture)return;let g=gesture,p=point(ev),dx=p.x-g.p.x,dy=p.y-g.p.y;if(g.type==='pan'){if(Math.abs(ev.clientX-g.client.x)+Math.abs(ev.clientY-g.client.y)>2)fitMode=false;dx=(ev.clientX-g.client.x)*g.start.view.w/svg.clientWidth;dy=(ev.clientY-g.client.y)*g.start.view.h/svg.clientHeight;state.view.x=g.start.view.x-dx;state.view.y=g.start.view.y-dy;render()}else if(g.type==='node'){for(let n of state.nodes){let orig=g.start.nodes.find(a=>a.id===n.id);if(g.xs.has(n.id))n.x=orig.x+dx;if(g.ys.has(n.id))n.y=orig.y+dy}g.moved=g.moved||Math.abs(dx)+Math.abs(dy)>1;updateFollowingEnclosures();render()}else if(g.type==='enclosure-move'||g.type==='enclosure-resize'){
  const a=activeEnclosure(),orig=g.start.enclosures.find(q=>q.id===g.item);
  if(!a||!orig)return;
  if(g.type==='enclosure-move'){
   a.x=Math.round(Math.max(-1e6,Math.min(1e6,orig.x+dx))*10)/10;
   a.y=Math.round(Math.max(-1e6,Math.min(1e6,orig.y+dy))*10)/10;
  }else{
   const theta=orig.rotation*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);
   const lx=(p.x-orig.x)*c+(p.y-orig.y)*s;
   const ly=-(p.x-orig.x)*s+(p.y-orig.y)*c;
   a.w=Math.round(Math.max(20,Math.min(20000,2*Math.abs(lx)))*10)/10;
   a.h=Math.round(Math.max(20,Math.min(20000,2*Math.abs(ly)))*10)/10;
  }
  rebaseEnclosureFollow(a);g.moved=g.moved||Math.abs(dx)+Math.abs(dy)>1;render();
 }else{g.rect={x:Math.min(p.x,g.p.x),y:Math.min(p.y,g.p.y),w:Math.abs(dx),h:Math.abs(dy)};$('overlay').replaceChildren(el('rect',{x:g.rect.x,y:g.rect.y,width:g.rect.w,height:g.rect.h,fill:'#42bdb322',stroke:'#259d94','stroke-dasharray':'5 4'}))}});
// A completed drag is one history entry. Snap only the moved nodes, using
// the original drag snapshot rather than the last intermediate pointer event.
function snapDraggedNodes(g){
 const moved=state.nodes.filter(n=>g.ys.has(n.id));
 if(state.verticalSnap){
  // Snap the grabbed node's drawing axis and translate the entire horizontal
  // drag group (including vertically locked connections) by the same amount.
  const anchor=moved.find(n=>n.id===g.anchorId&&g.xs.has(n.id))||moved.find(n=>g.xs.has(n.id));
  if(anchor){
   const dx=Math.round(anchor.x/state.nodeGap)*state.nodeGap-anchor.x;
   for(const n of state.nodes)if(g.xs.has(n.id))n.x+=dx;
  }
 }
 if(state.snap&&moved.length){
  const first=moved[0],orig=g.start.nodes.find(n=>n.id===first.id);
  let delta=Math.round((first.y-orig.y)/state.tierGap);
  delta=Math.max(1-Math.min(...moved.map(n=>n.tier)),
   Math.min(2000-Math.max(...moved.map(n=>n.tier)),delta));
  for(const n of moved){n.tier+=delta;n.y=tierY(n.tier);}
 }
}
function finish(ev){
 if(!gesture)return;
 if(gesture.type==='linkPress'){
  if(ev?.pointerId!=null&&ev.pointerId!==gesture.pointer)return;
  const press=gesture;gesture=null;
  if(ev?.type!=='pointerup'||mode!=='connect'||!node(press.id))return;
  if(Math.hypot(ev.clientX-press.x,ev.clientY-press.y)>=press.threshold){setMode('select');return}
  const nid=press.id;
  chooseSelection('node',nid,{keepSource:true});
  if(source){toggleLink(source,nid);source=null}else source=nid;
  render();return;
 }
 const g=gesture;
 gesture=null;
 if((g.type==='enclosure-move'||g.type==='enclosure-resize')&&g.moved){
  rememberUndo(g.start);
  changed();
 }
 if(g.type==='node'&&g.moved){
  snapDraggedNodes(g);
  if(state.nodes.some((n,i)=>g.ys.has(n.id)&&(n.x!==g.start.nodes[i].x||n.y!==g.start.nodes[i].y)))guideEvent('drag');
  rememberUndo(g.start);
  changed();
 }
 if(g.type==='box'&&g.rect){
  const r=g.rect;
  chooseSelection('node',state.nodes.filter(n=>n.x>=r.x&&n.x<=r.x+r.w&&n.y>=r.y&&n.y<=r.y+r.h).map(n=>n.id));
  updateSelectionModeHint();
 }
 $('overlay').replaceChildren();
 render();
}
svg.addEventListener('lostpointercapture',ev=>{if(gesture?.type==='linkPress')finish(ev)});svg.addEventListener('pointerup',finish);svg.addEventListener('pointercancel',finish);
// Use the full preview work area for mouse-wheel / trackpad zoom, including the
// small toolbar area. Keep the shortcut guide's own scrolling independent.
const previewWork=svg.closest('.work');
previewWork.addEventListener('wheel',ev=>{
 if(ev.target.closest('#statusBar, #tutorialPanel'))return;
 if(!ev.cancelable)return;
 if(!Number.isFinite(ev.deltaY)||ev.deltaY===0)return;
 const r=svg.getBoundingClientRect();if(!(r.width>0&&r.height>0))return;
 ev.preventDefault();
 stopFollowAnimation(true);
 // DOM wheel deltas can be pixels, lines or pages depending on the device.
 // Normalize them while bounding extreme steps from free-spinning wheels.
 const pixels=ev.deltaY*(ev.deltaMode===1?16:ev.deltaMode===2?r.height:1);
 const scaled=Math.max(-3,Math.min(3,pixels/100));
 const factor=Math.pow(1.12,scaled);
 const p=point({clientX:Math.max(r.left,Math.min(r.right,ev.clientX)),
                 clientY:Math.max(r.top,Math.min(r.bottom,ev.clientY))});
 zoom(factor,p);
},{passive:false,capture:true});
function bind(id,f){$(id).onclick=f}const buttonColors={H:['#a85d13','#fff0d9','#f7bd69','#4c351d'],ʔ:['#9c4661','#fce7ef','#f2a4bd','#482b39'],A:['#a34b32','#ffebe3','#f7aa91','#492e29'],I:['#365caf','#e7edff','#abc2ff','#28344e'],U:['#187a66','#e1f4ec','#82d8bb','#213e37'],L:['#7850ab','#f0e8fb','#d1b0f6','#382c49']};for(let e of ELEMENTS){let b=document.createElement('button');b.textContent='|'+e+'|';b.className='elementButton';buttonColors[e].forEach((c,i)=>b.style.setProperty(['--element-ink','--element-bg','--element-dark-ink','--element-dark-bg'][i],c));b.onclick=event=>{
 if(!event.detail){pendingProjectionTap=null;add(e);return}
 insertElementTap(e,b,event.timeStamp);
};$('elements').append(b)}
for(let c of NODE_SWATCH_COLORS){
 for(const target of ['colors','enclosureColors']){
  let b=document.createElement('button');b.type='button';b.className='swatch';b.dataset.color=c;
  b.title=c==='auto'?tr('テーマ追従'):c;
  b.setAttribute('aria-label',c==='auto'?tr('テーマ追従'):c);
  b.setAttribute('aria-pressed','false');
  if(c==='auto')b.textContent='◐';else b.style.background=c;
  b.onclick=()=>setColor(c);$(target).append(b);
 }
}
function setColor(c){
 const a=activeEnclosure();
 if(mode==='select'&&a)mutate(()=>a.color=c);
 else mutate(()=>{if(edge())edge().color=c;else selectedNodes().forEach(n=>n.color=c)});
}
function syncEnclosureSwatches(color){
 for(const b of $('enclosureColors').querySelectorAll('button[data-color]')){
  b.setAttribute('aria-pressed',String(b.dataset.color===color));
 }
}
// Move the selected horizontal block beyond its nearest same-tier neighbor.
// vGroup includes all vertically locked nodes so these edges remain aligned.
// Use actual label bounds (rather than just centers), and keep a fixed 24px
// space from nonselected nodes on every affected tier.
const HORIZONTAL_JUMP_PX=80,HORIZONTAL_JUMP_GAP=24;
function moveSelectedPastNeighbor(side){
 if(mode!=='select'||selectionTarget!=='node'||!selected.size)return false;
 const focus=focusedSelectionNode();if(!focus)return false;
 const movingIds=horizontalMovers(selected);
 const moving=state.nodes.filter(n=>movingIds.has(n.id));
 const row=moving.filter(n=>n.tier===focus.tier);
 if(!row.length)return false;
 const rowLeft=Math.min(...row.map(n=>n.x-dims(n).left));
 const rowRight=Math.max(...row.map(n=>n.x+dims(n).right));
 const low=Math.min(...row.map(n=>n.x)),high=Math.max(...row.map(n=>n.x));
 const candidates=state.nodes.filter(n=>!movingIds.has(n.id)&&n.tier===focus.tier&&
    (side==='left'?n.x<low-0.01:n.x>high+0.01));
 candidates.sort((a,b)=>side==='left'?b.x-a.x:a.x-b.x);
 const target=candidates[0]||null;
 let dx=target?(side==='left'
     ?target.x-dims(target).left-HORIZONTAL_JUMP_GAP-rowRight
     :target.x+dims(target).right+HORIZONTAL_JUMP_GAP-rowLeft)
    :(side==='left'?-HORIZONTAL_JUMP_PX:HORIZONTAL_JUMP_PX);
 // Once past the immediate neighbor, push just far enough to avoid other
 // nodes on tiers occupied by vertically bound members as well.
 const stationary=state.nodes.filter(n=>!movingIds.has(n.id));
 for(let count=0;count<=stationary.length;count++){
  let adjusted=dx;
  for(const a of moving){
   const aBounds=dims(a);
   for(const b of stationary){
    if(a.tier!==b.tier)continue;
    const bBounds=dims(b);
    if(a.x+dx+aBounds.right+HORIZONTAL_JUMP_GAP<=b.x-bBounds.left ||
       b.x+bBounds.right+HORIZONTAL_JUMP_GAP<=a.x+dx-aBounds.left)continue;
    const boundary=side==='left'
      ?b.x-bBounds.left-HORIZONTAL_JUMP_GAP-(a.x+aBounds.right)
      :b.x+bBounds.right+HORIZONTAL_JUMP_GAP-(a.x-aBounds.left);
    adjusted=side==='left'?Math.min(adjusted,boundary):Math.max(adjusted,boundary);
   }
  }
  if(Math.abs(adjusted-dx)<1e-7)break;
  dx=adjusted;
 }
 if(!Number.isFinite(dx)||Math.abs(dx)<0.01)return false;
 mutate(()=>moving.forEach(n=>{n.x+=dx}));
 followNodeIntoView(focus);render();
 return true;
}
// Shift+9 uses the same palette for node, connection, enclosure and region.
// A region's own color changes; automatic region-color preferences are untouched.
function cycleSelectedColor(){
 if(mode==='connect'){
  if(!selected.size)return false;
  const focus=focusedSelectionNode();if(!focus)return false;
  const currentIndex=NODE_SWATCH_COLORS.indexOf(focus.color||'auto');
  const next=NODE_SWATCH_COLORS[(currentIndex+1)%NODE_SWATCH_COLORS.length];
  mutate(()=>selectedNodes().forEach(n=>n.color=next));
  notify(tr('選択ノードの色：')+(next==='auto'?tr('テーマ追従'):next));
  return true;
 }
 if(mode!=='select')return false;
 const a=activeEnclosure();
 const e=selectionTarget==='edge'?edge():null;
 const d=selectionTarget==='region'?currentDomain():null;
 const focus=!a&&!e&&!d&&selectionTarget==='node'&&selected.size?focusedSelectionNode():null;
 const target=a||e||d||focus;
 if(!target)return false;
 const currentIndex=NODE_SWATCH_COLORS.indexOf(target.color||'auto');
 const next=NODE_SWATCH_COLORS[(currentIndex+1)%NODE_SWATCH_COLORS.length];
 if(a)mutate(()=>a.color=next);
 else if(e)mutate(()=>e.color=next);
 else if(d)mutate(()=>d.color=next);
 else mutate(()=>selectedNodes().forEach(n=>n.color=next));
 const label=a?tr('強調囲み'):e?tr('接続線'):d?tr('領域'):tr('選択ノード');
 notify(label+tr('の色：')+(next==='auto'?tr('テーマ追従'):next));
 return true;
}

$('customColor').onchange=()=>setColor($('customColor').value);
$('nodeHideBars').onchange=()=>{const hide=$('nodeHideBars').checked;const ns=state.nodes.filter(n=>selected.has(n.id)&&n.kind==='element');if(ns.length)mutate(()=>ns.forEach(n=>n.hideBars=hide))};
for(let k of ['head','bold','italic','smallCaps','underline','strike','box','nodeSize','nodeFont'])$(k).onchange=()=>{let val=['head','bold','italic','smallCaps','underline','strike'].includes(k)?$(k).checked:$(k).value;if(k==='nodeSize'){val=Number(val);if(!Number.isFinite(val)||val<12||val>100){editor();return notify(tr('文字サイズは12〜100です'))}}if(k==='nodeSize'&&selectedNodes().some(n=>n.size!==val))guideEvent('size');mutate(()=>{for(let n of selectedNodes())n[k==='nodeSize'?'size':k==='nodeFont'?'font':k]=val});if(k==='nodeSize'&&tutorialOpen&&tutorialStep===2&&!advanced)guide.sizeEdit=undoStack.at(-1)};
$('edgeShape').onchange=()=>{
 const e=edge();if(!e||e.kind==='arrow')return;
 const shape=$('edgeShape').value;
 if(shape==='triangle'&&Math.abs(node(e.to).y-node(e.from).y)<1){editor();return notify(tr('三角形にするには、ノードを上下に離して配置してください'))}
 mutate(()=>{e.shape=shape;if(shape==='triangle'){e.delink=false;e.ng=false;}});
};
for(const [control,prop,min,max] of [['triangleWidth','triangleWidth',20,400],['triangleGap','triangleGap',0,120]]){
 $(control).onchange=()=>{const e=edge();if(!e||!isTriangle(e))return;
  const value=Number($(control).value);if(!Number.isInteger(value)||value<min||value>max){editor();return notify((uiLang==='en'?`${control==='triangleWidth'?'Triangle width':'Label gap'} must be ${min}–${max} px.`:`${control==='triangleWidth'?'三角形の幅':'ラベルとの間隔'}は${min}〜${max}pxで指定してください`))}
  mutate(()=>e[prop]=value);
 };
}
for(let [k,prop]of [['lineStyle','style'],['delink','delink'],['ngMark','ng'],['vertical','vertical']])$(k).onchange=()=>{if(!edge())return;mutate(()=>{let e=edge();if(k==='lineStyle'){const next=$(k).value;if(next==='transparent'&&e.style!=='transparent')e.prevStyle=e.style;e.style=next;if(next!=='transparent'&&['solid','dash','dot'].includes(next))e.prevStyle=next;}else {e[prop]=$(k).checked;if(e[prop]&&(prop==='delink'||prop==='ng')){e.shape='line';if(prop==='delink')e.ng=false;else e.delink=false;}}if(e.vertical){
 const group=[...vGroup([e.from])].map(node),fixed=group.filter(n=>n.locked);
 if(fixed.some(n=>n.x!==fixed[0].x)){
  e.vertical=false;notify(L('固定位置が異なるため垂直にできません','Locked positions conflict'));return;
 }
 const x=fixed[0]?.x??node(e.from).x;for(const n of group)n.x=x;
}})};
$('ngRotate').onchange=()=>{if(!edge()||!edge().ng||isTriangle(edge()))return;mutate(()=>edge().ngRotate=$('ngRotate').checked)};
bind('reverse',()=>{
 const e=edge();
 if(!e)return;
 if(state.edges.some(other=>other.from===e.to&&other.to===e.from&&other.kind===e.kind))
  return notify(tr('すでに接続されています'));
 mutate(()=>{
  [e.from,e.to]=[e.to,e.from];
  if(e.kind==='arrow'){
   e.bend=-(e.bend||0);
   [e.ax,e.bx]=[e.bx,e.ax];[e.ay,e.by]=[e.by,e.ay];
  }
 });
 if(cyclic())notify(tr('循環があります。この状態では自動整列できません'));
});
for(let k of ['title','notes','bars','headStyle','elementFont','labelCenter'])$(k).onchange=()=>mutate(()=>state[k]=k==='bars'?$(k).checked:$(k).value);
