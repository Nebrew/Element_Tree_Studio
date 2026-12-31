function toggleKeyboardConnection(){
 if(mode!=='connect')return false;
 const focused=focusedSelectionNode();
 if(selected.size!==1||!focused){
  notify(tr('接続するノードを1つだけ選択してください'));return true;
 }
 if(!source){
  source=focused.id;edgeId=null;render();
  notify(tr('接続の始点を指定しました。WASD／矢印で終点へ移動してEnterを押してください'));
  return true;
 }
 if(source===focused.id){
  notify(tr('始点と終点が同じです。別のノードへ選択を移動してください'));return true;
 }
 return toggleLink(source,focused.id);
}
function toggleTreeConnection(from,to){
 if(from===to){source=null;notify(tr('同じノードには接続できません'));return false}
 // A tree link is considered present in either orientation. Removing both
 // directions (if present) avoids leaving an ambiguous duplicate relation.
 const existing=state.edges.filter(e=>e.kind==='tree'&&
  ((e.from===from&&e.to===to)||(e.from===to&&e.to===from)));
 if(existing.length){
  const removeIds=new Set(existing.map(e=>e.id));
  mutate(()=>{state.edges=state.edges.filter(e=>!removeIds.has(e.id));source=null;edgeId=null});
  if(tutorialOpen&&!advanced&&tutorialStep===1){
   const ids=guide.ids;
   if([from,to].includes(ids.upper)&&[from,to].includes(ids.U)){
    guide.deletedEdge=undoStack.at(-1);guideEvent('lineDelete');
   }
  }
  notify(L('接続線を削除しました（Ctrl/Cmd＋Zで元に戻せます）','Connection deleted. Ctrl/Cmd + Z to undo.'));
 }else{
  if(!hasRoom(0,1))return true;
  mutate(()=>{state.edges.push(makeEdge(from,to));source=null;edgeId=null});
  if(cyclic())notify(tr('接続を追加しましたが、循環があります。この状態では自動整列できません'));
  else notify(tr('接続を追加しました'));
 }
 return true;
}
// Expand in document edge order until the entire connected group is reached.
// Only the caller decides which edge kinds are eligible.
function connectedNodeIds(ids,edges){
 const group=new Set(ids);
 let again=true;
 while(again){
  again=false;
  for(const e of edges){
   if(group.has(e.from)&&!group.has(e.to)){group.add(e.to);again=true;}
   if(group.has(e.to)&&!group.has(e.from)){group.add(e.from);again=true;}
  }
 }
 return group;
}
function vGroup(ids){return connectedNodeIds(ids,state.edges.filter(e=>e.vertical));}
function enforceVertical(){let done=new Set();for(const n of state.nodes){if(done.has(n.id))continue;let group=vGroup([n.id]),x=[...group].map(node).find(q=>q.locked)?.x??n.x;for(let id of group){node(id).x=x;done.add(id)}}}
function remove(){if(enclosureId){const removing=enclosureId;mutate(()=>{state.enclosures=state.enclosures.filter(a=>a.id!==removing);enclosureId=null;});return;}if(!selected.size&&!edgeId)return;mutate(()=>{state.edges=state.edges.filter(e=>e.id!==edgeId&&!selected.has(e.from)&&!selected.has(e.to));state.nodes=state.nodes.filter(n=>!selected.has(n.id));state.domains=state.domains.map(d=>({...d,members:d.members.filter(k=>!selected.has(k))})).filter(d=>d.members.length);if(selectionTarget==='edge')chooseSelection('edge');else if(selectionTarget==='region')chooseSelection('region',domainId);else chooseSelection('node',null,{keepDomain:true})})}
function component(){
 const group=connectedNodeIds(selected,state.edges.filter(e=>e.kind==='tree'));
 chooseSelection('node',group,{keepDomain:true});
 render();
}
function selectDomainMembers(){
 let d=currentDomain();
 if(!d&&selected.size){
  const matches=state.domains.filter(d=>[...selected].every(k=>d.members.includes(k)));
  if(matches.length===1)d=matches[0];
  else if(matches.length>1)return notify(tr('複数の領域に含まれます。図の領域名をクリックするか、右側の一覧から選んでください'));
 }
 if(!d)return notify(tr('先に図の領域名をクリックするか、右側の領域一覧で対象を選んでください'));
 chooseSelection('node',d.members,{keepDomain:true});setMode('select');
 notify('「'+d.label+tr('」領域に所属する')+d.members.length+tr('ノードを選択しました'));
}
function duplicate(){
 const a=mode==='select'?activeEnclosure():null;
 if(a){
  if(state.enclosures.length>=500)return notify(tr('強調囲みは500個までです'));
  mutate(()=>{
   const copy=clone(a);
   copy.id=id();copy.x+=55;copy.y+=40;
   state.enclosures.push(copy);
   // Keep the shifted position as a manual offset even while following nodes.
   rebaseEnclosureFollow(copy);
   chooseSelection('node');enclosureId=copy.id;
  });
  scrollEnclosureInspectorToTop();
  notify(tr('強調囲みを複製しました（Shift+D）。元の囲みと独立して編集できます'));
  return true;
 }
 if(!selected.size)return notify(tr('複製するノードを選択してください'));
 const ns=selectedNodes();
 const es=state.edges.filter(e=>selected.has(e.from)&&selected.has(e.to));
 const groups=state.domains.filter(d=>d.members.every(k=>selected.has(k)));
 if(!hasRoom(ns.length,es.length,groups.length))return false;
 // Move the whole copy by the same amount, including at the last tier.
 const step=ns.some(n=>n.tier>=2000||n.y+state.tierGap>1e6)?0:1;
 const dx=ns.some(n=>n.x+70>1e6)?-70:70;
 if(ns.some(n=>Math.abs(n.x+dx)>1e6))return notify(L('複製先が座標の範囲外です','Copy outside coordinate limits'));
 mutate(()=>{
  const map=new Map();
  for(const n of ns){
   const c=clone(n);c.id=id();c.x+=dx;c.y+=step*state.tierGap;c.tier+=step;
   map.set(n.id,c.id);state.nodes.push(c);
  }
  for(const e of es)state.edges.push(offsetArrow({...clone(e),id:id(),from:map.get(e.from),to:map.get(e.to)},dx,step*state.tierGap));
  for(const d of groups)state.domains.push({...clone(d),id:id(),members:d.members.map(k=>map.get(k))});
  chooseSelection('node',[...map.values()],{keepDomain:true});
 });
 return true;
}
// Clipboard exchange is separate from diagram JSON: copy never modifies the
// diagram or Undo history. Only edges whose endpoints are both selected, and
// regions whose members are all selected, travel with the nodes.
const NODE_CLIPBOARD_PREFIX='ElementTreeStudio-Nodes-v1:';
const NODE_CLIPBOARD_MAX_CHARS=2*1024*1024;
const ENCLOSURE_CLIPBOARD_PREFIX='ElementTreeStudio-Enclosure-v1:';
let nodeClipboard=null,clipboardPasteSerial=0;
// Enclosure clipboard is separate from the legacy node clipboard. A pasted
// highlight only keeps its automatic follow if *all* referenced node IDs
// exist in the destination diagram. Otherwise, preserve its visible shape
// as an independent freely positioned annotation.
function selectedEnclosureSnapshot(){
 const a=mode==='select'?activeEnclosure():null;
 return a?{format:'ElementTreeStudioEnclosureClipboard',version:1,enclosure:clone(a)}:null;
}
function parseEnclosureClipboard(text){
 if(typeof text!=='string'||!text.startsWith(ENCLOSURE_CLIPBOARD_PREFIX)||text.length>NODE_CLIPBOARD_MAX_CHARS)return null;
 const payload=JSON.parse(text.slice(ENCLOSURE_CLIPBOARD_PREFIX.length));
 if(!payload||payload.format!=='ElementTreeStudioEnclosureClipboard'||payload.version!==1||
    !payload.enclosure||!Array.isArray(payload.enclosure.targets))throw Error(tr('強調囲みのコピー形式が不正です'));
 // Use the standard JSON validator with safe stand-in nodes so malformed
 // enclosure geometry, styles or IDs cannot bypass the import rules.
 const test=fresh();
 test.nodes=payload.enclosure.targets.map(target=>{
  const n=makeNode('','element',0,100);n.id=target;return n;
 });
 test.enclosures=[payload.enclosure];
 return validate(test).enclosures[0];
}
function pasteClipboardEnclosure(source){
 if(state.enclosures.length>=500){notify(tr('強調囲みは500個までです'));return false;}
 const pasteNumber=pasteExact?0:++clipboardPasteSerial;
 const existingIds=new Set([...state.nodes,...state.edges,...state.domains,...state.enclosures].map(x=>x.id));
 let newId;do{newId=id()}while(existingIds.has(newId));
 const currentTargets=new Set(state.nodes.map(n=>n.id));
 const allTargetsPresent=source.targets.length>0&&source.targets.every(k=>currentTargets.has(k));
 const copy=clone(source);copy.id=newId;
 // Offset repeated pastes, but bring a solitary enclosure to the current
 // viewport when pasting into a new/empty diagram.
 if(!pasteExact&&!state.nodes.length&&!state.enclosures.length){
  copy.x=state.view.x+state.view.w/2;copy.y=state.view.y+state.view.h/2;
 }else{copy.x+=70*pasteNumber;copy.y+=40*pasteNumber;}
 if(!allTargetsPresent){copy.targets=[];copy.follow=false;}
 else if(copy.follow)rebaseEnclosureFollow(copy);

 mutate(()=>{state.enclosures.push(copy);chooseSelection('node');enclosureId=copy.id;});
 if(mode!=='select')setMode('select');
 scrollEnclosureInspectorToTop();
 notify(tr('強調囲みを貼り付けました')+(!allTargetsPresent&&source.follow?tr('（追従対象がないため自動追従OFF）'):'')+tr('。Ctrl/Cmd＋Zで戻せます'));
 return true;
}
function selectedNodeSnapshot(){
 const ids=new Set([...selected].filter(k=>!!node(k)));
 if(!ids.size)return null;
 return {
  format:'ElementTreeStudioClipboard',version:2,
  nodes:state.nodes.filter(n=>ids.has(n.id)).map(clone),
  edges:state.edges.filter(e=>ids.has(e.from)&&ids.has(e.to)).map(clone),
  domains:state.domains.filter(d=>d.members.every(k=>ids.has(k))).map(clone),
  enclosures:state.enclosures.filter(a=>a.targets.length&&a.targets.every(k=>ids.has(k))).map(clone)
 };
}
function parseNodeClipboard(text){
 if(typeof text!=='string'||!text.startsWith(NODE_CLIPBOARD_PREFIX)||text.length>NODE_CLIPBOARD_MAX_CHARS)return null;
 const data=JSON.parse(text.slice(NODE_CLIPBOARD_PREFIX.length));
 if(!data||data.format!=='ElementTreeStudioClipboard'||![1,2].includes(data.version)||
  !Array.isArray(data.nodes)||!data.nodes.length||!Array.isArray(data.edges)||!Array.isArray(data.domains))throw Error(tr('コピーしたノードの形式を読み取れません'));
 // Reuse the same strict structural checks as JSON import, including ID,
 // member, geometry, maximum-count, and edge validation.
 const candidate=fresh();
 if(data.version===1)candidate.version=19;
 candidate.nodes=data.nodes;candidate.edges=data.edges;candidate.domains=data.domains;
 candidate.enclosures=data.enclosures||[];
 const checked=validate(candidate);
 return {format:data.format,version:data.version,nodes:checked.nodes,edges:checked.edges,domains:checked.domains,enclosures:checked.enclosures};
}
function insertClipboardNodes(data){
 if(state.enclosures.length+data.enclosures.length>500)return notify(tr('強調囲みは500個までです'));
 if(!hasRoom(data.nodes.length,data.edges.length,data.domains.length))return false;
 const number=pasteExact?0:++clipboardPasteSerial;
 const maxTier=Math.max(...data.nodes.map(n=>n.tier));
 const tierOffset=Math.min(number,Math.max(0,2000-maxTier));
 const dx=Math.min(10000,70*number);
 if([...data.nodes,...data.enclosures].some(n=>Math.abs(n.x+dx)>1e6||Math.abs(n.y+tierOffset*state.tierGap)>1e6)){
  notify(L('貼り付け先が座標の範囲外です','Paste outside coordinate limits'));
  return false;
 }
 const used=new Set([...state.nodes,...state.edges,...state.domains,...state.enclosures].map(item=>item.id));
 const newId=()=>{let k;do{k=id()}while(used.has(k));used.add(k);return k;};
 const idMap=new Map(),added=[];

 mutate(()=>{
  for(const original of data.nodes){
   const n=clone(original);n.id=newId();idMap.set(original.id,n.id);
   n.x+=dx;n.y+=tierOffset*state.tierGap;n.tier+=tierOffset;
   state.nodes.push(n);added.push(n.id);
  }
  for(const original of data.edges){
   state.edges.push(offsetArrow({...clone(original),id:newId(),from:idMap.get(original.from),to:idMap.get(original.to)},dx,tierOffset*state.tierGap));
  }
  for(const original of data.domains){
   state.domains.push({...clone(original),id:newId(),members:original.members.map(k=>idMap.get(k))});
  }
  for(const a of data.enclosures){
   state.enclosures.push({...clone(a),id:newId(),targets:a.targets.map(k=>idMap.get(k)),x:a.x+dx,y:a.y+tierOffset*state.tierGap});
  }
  chooseSelection('node',added);
 });
 if(mode!=='select')setMode('select');
 notify(added.length+(uiLang==='en'?(added.length===1?' node':' nodes')+' pasted. Undo with Ctrl/Cmd+Z.':'ノードを貼り付けました（Ctrl/Cmd＋Zで戻せます）'));
 return true;
}
function clipboardEditingBlocked(target){
 return /INPUT|TEXTAREA|SELECT/.test(target?.tagName||'')||target?.isContentEditable||
  $('helpDialog').open||$('shortcutsDialog').open;
}
// Use real browser clipboard events: this supports copy/paste between tabs and
// standalone local HTML files, not only within the current app instance.
document.addEventListener('copy',event=>{
 if(dialog.open||clipboardEditingBlocked(event.target)||mode!=='select'||!event.clipboardData)return;
 const enclosurePayload=selectedEnclosureSnapshot();
 if(enclosurePayload){
  const content=ENCLOSURE_CLIPBOARD_PREFIX+JSON.stringify(enclosurePayload);
  if(content.length>NODE_CLIPBOARD_MAX_CHARS)return notify(tr('コピーするデータが大きすぎます'));
  event.clipboardData.setData('text/plain',content);event.preventDefault();
  clipboardPasteSerial=0;
  notify(tr('強調囲みをコピーしました。Ctrl/Cmd＋Vで貼り付けできます'));return;
 }
 if(selectionTarget!=='node'||!selected.size)return;
 const payload=selectedNodeSnapshot();if(!payload)return;
 const content=NODE_CLIPBOARD_PREFIX+JSON.stringify(payload);
 if(content.length>NODE_CLIPBOARD_MAX_CHARS){notify(tr('コピーするデータが大きすぎます'));return;}
 event.clipboardData.setData('text/plain',content);
 event.preventDefault();
 nodeClipboard=payload;clipboardPasteSerial=0;
 notify(payload.nodes.length+(uiLang==='en'?(payload.nodes.length===1?' node':' nodes')+' copied. Paste with Ctrl/Cmd+V.':'ノードをコピーしました。Ctrl/Cmd＋Vで貼り付けできます'));
});
document.addEventListener('paste',event=>{
 if(dialog.open||clipboardEditingBlocked(event.target)||!event.clipboardData)return;
 const content=event.clipboardData.getData('text/plain');
 const isNodes=content.startsWith(NODE_CLIPBOARD_PREFIX);
 const isEnclosure=content.startsWith(ENCLOSURE_CLIPBOARD_PREFIX);
 if(!isNodes&&!isEnclosure)return; // Normal text paste stays native.
 event.preventDefault();
 try{
  if(isEnclosure){
   const payload=parseEnclosureClipboard(content);
   if(payload)pasteClipboardEnclosure(payload);
  }else{
   const payload=parseNodeClipboard(content);
   if(payload){nodeClipboard=payload;insertClipboardNodes(payload);}
  }
 }catch(err){notify(tr('貼り付けに失敗しました：')+err.message)}
});

// Compute all horizontal targets before modifying any node: incompatible
// vertical groups abort without a partial layout change or Undo entry.
function horizontalAlignmentTargets(nodes,space){
 const targets=new Map(),center=nodes.reduce((sum,n)=>sum+n.x,0)/nodes.length;
 const boxes=nodes.map(n=>dims(n));
 const step=Math.max(state.nodeGap,...(state.labelCenter==='body'
  ?boxes.slice(1).map((box,i)=>boxes[i].right+box.left+36)
  :boxes.map(box=>box.w+36)));
 for(let i=0;i<nodes.length;i++){
  const x=space?center+(i-(nodes.length-1)/2)*step:center;
  for(const nid of vGroup([nodes[i].id])){
   if(targets.has(nid)&&Math.abs(targets.get(nid)-x)>.01)return null;
   targets.set(nid,x);
  }
 }
 return targets;
}
function align(axis,space=false){
 const ns=selectedNodes();
 if(ns.length<2)return notify(tr('Shift＋クリックで2つ以上のノードを選択してください'));
 const before=clone(state);
 ns.sort((a,b)=>a[axis]-b[axis]);
 if(axis==='x'){
  const targets=horizontalAlignmentTargets(ns,space);
  if(!targets)return notify(tr('同じ垂直系列を横に分離できません。接続の「垂直接続を維持」を解除してください。'));
  const movable=horizontalMovers(selected);
  const anchor=ns.find(n=>!movable.has(n.id));
  const offset=anchor?anchor.x-targets.get(anchor.id):0;
  for(const [id,x] of targets)if(movable.has(id))node(id).x=x+offset;
 }else{
  const start=space?Math.min(...ns.map(n=>n.tier)):Math.round(ns.reduce((a,n)=>a+n.tier,0)/ns.length);
  if(start+(space?ns.length-1:0)>2000)return notify(tr('段の上限を超えます'));
  const anchor=ns.find(n=>n.locked);
  const offset=anchor?anchor.tier-start-(space?ns.indexOf(anchor):0):0;
  if(start+offset<1||start+offset+(space?ns.length-1:0)>2000)return notify(tr('段は1〜2000で指定してください'));
  ns.forEach((n,i)=>{if(!n.locked){n.tier=start+offset+(space?i:0);n.y=anchor&&!space?anchor.y:tierY(n.tier)}});
 }
 rememberUndo(before);
 changed();
 notify(space?tr('選択ノードを標準間隔で配置しました'):tr('選択ノードの位置を揃えました'));
}
function tierY(t){return 100+(t-1)*state.tierGap}
function drawGuides(){
 const g=$('guidesLayer');g.replaceChildren();
 const v=followDisplayView||state.view;
 if(state.verticalGuides){
  // A world-coordinate pattern keeps the grid fixed as the camera moves.
  // One pattern and rectangle avoid creating thousands of individual lines.
  const gap=state.nodeGap,defs=el('defs'),pattern=el('pattern',{
   id:'verticalGuidePattern',patternUnits:'userSpaceOnUse',width:gap,height:11,x:-gap/2,y:0
  });
  pattern.append(el('line',{x1:gap/2,y1:0,x2:gap/2,y2:11,stroke:ink(),opacity:.12,'stroke-dasharray':'4 7'}));
  defs.append(pattern);g.append(defs,el('rect',{x:v.x,y:v.y,width:v.w,height:v.h,fill:'url(#verticalGuidePattern)'}));
 }
 if(!state.guides)return;
 const start=Math.max(1,Math.floor((v.y-100)/state.tierGap)+1),end=Math.min(2000,Math.ceil((v.y+v.h-100)/state.tierGap)+1);
 for(let t=start;t<=end;t++){
  const y=tierY(t);
  g.append(el('line',{x1:v.x,y1:y,x2:v.x+v.w,y2:y,stroke:ink(),opacity:.12,'stroke-dasharray':'4 7'}));
  g.append(el('text',{x:v.x+12,y:y-10,fill:ink(),opacity:.45,'font-size':12,'font-family':'Arial, sans-serif'},tr('段 ')+t));
 }
}
function shiftTier(delta){if(!selected.size)return notify(tr('段を変更するノードを選択してください'));const ns=selectedNodes().filter(n=>!n.locked);if(!ns.length)return;if(ns.some(n=>n.tier+delta<1||n.tier+delta>2000))return notify(tr('段は1〜2000で指定してください'));guideEvent('edit');mutate(()=>ns.forEach(n=>{n.tier+=delta;n.y=tierY(n.tier)}))}
// Build a deterministic spanning forest for shared structures, then enforce vertical columns.
function arrange(){const es=state.edges.filter(e=>e.kind==='tree'&&node(e.from).tier!==node(e.to).tier).map(e=>node(e.from).tier<node(e.to).tier?{...e}:{...e,from:e.to,to:e.from}),children=new Map(state.nodes.map(n=>[n.id,[]])),parent=new Map();
// Prefer a vertical parent when a node is shared by several parents.
for(const n of state.nodes){const incoming=es.filter(e=>e.to===n.id).sort((a,b)=>Number(b.vertical)-Number(a.vertical)||node(a.from).x-node(b.from).x);if(incoming.length){parent.set(n.id,incoming[0].from);children.get(incoming[0].from).push(n.id)}}for(const ids of children.values())ids.sort((a,b)=>node(a).x-node(b).x);
const boxes=new Map(state.nodes.map(n=>[n.id,dims(n)]));
const box=id=>boxes.get(id);
const positions=new Map();
function subtree(id){
 const childrenIds=children.get(id);
 const ownBox=box(id);
 if(!childrenIds.length)return {left:-ownBox.left,right:ownBox.right,points:new Map([[id,0]])};
 let cursor=0;
 const all=new Map(),roots=[];
 const bodyCentered=state.labelCenter==='body';
 for(const child of childrenIds){
  const branch=subtree(child);
  const previousRoot=roots.at(-1);
  const desired=bodyCentered&&previousRoot!==undefined?previousRoot+state.nodeGap:-Infinity;
  const shift=Math.max(cursor-branch.left,desired);
  for(const [key,x] of branch.points)all.set(key,x+shift);
  roots.push(all.get(child));
  cursor=shift+branch.right+(bodyCentered?36:Math.max(36,state.nodeGap-box(child).w));
 }
 const vertical=es.find(e=>e.from===id&&e.vertical&&childrenIds.includes(e.to));
 const center=vertical?all.get(vertical.to):(roots[0]+roots.at(-1))/2;
 const points=new Map([[id,0]]);
 let left=-ownBox.left,right=ownBox.right;
 for(const [key,x] of all){
  const offset=x-center;
  points.set(key,offset);
  left=Math.min(left,offset-box(key).left);
  right=Math.max(right,offset+box(key).right);
 }
 return {left,right,points};
}
const roots=state.nodes.filter(n=>!parent.has(n.id)).sort((a,b)=>a.x-b.x);let cursor=0;for(const r of roots){const t=subtree(r.id),shift=cursor-t.left;for(const[k,x]of t.points)positions.set(k,x+shift);cursor=shift+t.right+state.nodeGap}
const groups=[],membership=new Map(),seen=new Set();for(const n of state.nodes){if(seen.has(n.id))continue;const ns=[...vGroup([n.id])].map(node).sort((a,b)=>a.tier-b.tier),tiers=new Set();for(const q of ns){if(tiers.has(q.tier))return tr('同じ垂直系列に同じ段のノードがあります。段を変更するか、垂直接続を解除してください。');tiers.add(q.tier);seen.add(q.id)}const g={ns,x:positions.get(ns[0].id),key:groups.length};groups.push(g);ns.forEach(n=>membership.set(n.id,g))}
const rows=new Map();for(const n of state.nodes){if(!rows.has(n.tier))rows.set(n.tier,[]);rows.get(n.tier).push(n)}const sorted=groups.slice().sort((a,b)=>a.x-b.x||a.key-b.key),rank=new Map(sorted.map((g,i)=>[g,i])),adj=new Map(groups.map(g=>[g,[]]));for(const ns of rows.values()){ns.sort((a,b)=>rank.get(membership.get(a.id))-rank.get(membership.get(b.id)));for(let i=1;i<ns.length;i++){const a=membership.get(ns[i-1].id),b=membership.get(ns[i].id);adj.get(a).push({to:b,gap:Math.max(state.nodeGap,box(ns[i-1].id).right+box(ns[i].id).left+36)})}}
const target=new Map(groups.map(g=>[g,g.x]));for(const g of sorted)for(const e of adj.get(g))target.set(e.to,Math.max(target.get(e.to),target.get(g)+e.gap));const oldCenter=state.nodes.reduce((a,n)=>a+n.x,0)/state.nodes.length,newCenter=groups.reduce((a,g)=>a+target.get(g)*g.ns.length,0)/state.nodes.length;// Propagate upper bounds backwards from pinned columns, then place left to right.
const upper=new Map(),pins=new Map();
for(const g of groups){const pin=g.ns.find(n=>n.locked);if(pin)pins.set(g,pin.x)}
for(const g of [...sorted].reverse()){
 let max=pins.get(g)??Infinity;
 for(const e of adj.get(g))max=Math.min(max,upper.get(e.to)-e.gap);
 upper.set(g,max);
}
const lower=new Map();
for(const g of sorted){
 const min=lower.get(g)??-Infinity,max=upper.get(g);
 if(min>max+.001||(pins.has(g)&&pins.get(g)>max+.001))return L('固定位置の間に必要な間隔を確保できません','Insufficient space between locked nodes');
 const x=pins.get(g)??Math.max(min,Math.min(max,target.get(g)+oldCenter-newCenter));
 for(const n of g.ns)if(!n.locked)n.x=x;
 for(const e of adj.get(g))lower.set(e.to,Math.max(lower.get(e.to)??-Infinity,x+e.gap));
}
return null}
function separateRegionsHorizontally(){
 if(!state.regionAvoidOverlap||state.domainsVisible===false||state.domains.length<2)return {moved:0,remaining:0};
 // Column groups keep every vertical connection in one x position.
 const parent=new Map(state.nodes.map(n=>[n.id,n.id]));
 const root=id=>{while(parent.get(id)!==id)id=parent.get(id);return id};
 for(const e of state.edges)if(e.vertical){const a=root(e.from),b=root(e.to);if(a!==b)parent.set(b,a)}
 const members=new Map();for(const n of state.nodes){const k=root(n.id);if(!members.has(k))members.set(k,[]);members.get(k).push(n)}
 const columns=[...members.values()].map(ns=>({ns,x:ns[0].x})).sort((a,b)=>a.x-b.x);
 const index=new Map();columns.forEach((col,i)=>col.ns.forEach(n=>index.set(n.id,i)));
 let moved=0;
 // One iteration resolves one separable region pair. Never reorder columns.
 for(let pass=0;pass<Math.min(100,state.domains.length*4);pass++){
  domainRectCache=null;
  const overlaps=remainingRegionOverlaps();let candidate=null;
  for(const item of overlaps){
   const aIds=item.a.members,bIds=item.b.members;
   const aIndexes=aIds.map(id=>index.get(id)),bIndexes=bIds.map(id=>index.get(id));
   const aMax=Math.max(...aIndexes),aMin=Math.min(...aIndexes),bMax=Math.max(...bIndexes),bMin=Math.min(...bIndexes);
   let first,last,cut;
   if(aMax<bMin){first=item.a;last=item.b;cut=bMin}
   else if(bMax<aMin){first=item.b;last=item.a;cut=aMin}
   else continue; // Interleaved/shared columns cannot be separated without damaging structure.
   const left=first.rect,right=last.rect;
   const excess=left.x+left.w-right.x-state.regionOverlapTolerance;
   if(excess<=.5)continue;
   if(!candidate||excess>candidate.excess)candidate={cut,excess};
  }
  if(!candidate)break;
  const delta=Math.min(2000,candidate.excess+.5);
  const fixed=c=>c.ns.some(n=>n.locked);
  if(columns.slice(candidate.cut).some(fixed)){
   if(columns.slice(0,candidate.cut).some(fixed))break;
   for(const col of columns.slice(0,candidate.cut)){col.x-=delta;for(const n of col.ns)n.x-=delta}
   moved++;continue;
  }
  for(let i=candidate.cut;i<columns.length;i++){
   columns[i].x+=delta;
   for(const n of columns[i].ns)n.x+=delta;
  }
  moved++;
 }
 domainRectCache=null;
 return {moved,remaining:remainingRegionOverlaps().length};
}
function redrawLayout(){
 if(!state.nodes.length)return notify(tr('エレメントを追加してください'));
 const before=clone(state),error=arrange();
 if(error){state=before;domainRectCache=null;return notify(error)}
 const result=separateRegionsHorizontally();
 rememberUndo(before);changed();guideEvent("align");
 if(!state.regionAvoidOverlap||state.domainsVisible===false)return notify(tr('段・上下位置・接続を保持して、横間隔と枝の傾きを整えました'));
 if(result.remaining)return notify(tr('横間隔を調整しました。')+result.remaining+tr('組の領域は共有・交錯した配置などのため分離できません（必要なら手動調整してください）'));
 notify(result.moved?tr('領域の重なりを軽減しました（')+result.moved+tr('段階の横方向調整）。必要なら「全体表示」を押してください'):tr('領域の重なりを確認しました。許容範囲内です'));
}
function bounds(ns,es=[]){
 if(!ns.length)return {x:0,y:0,w:100,h:100};
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const include=(x,y,margin=0)=>{minX=Math.min(minX,x-margin);minY=Math.min(minY,y-margin);maxX=Math.max(maxX,x+margin);maxY=Math.max(maxY,y+margin)};
 for(const n of ns){const d=dims(n);include(n.x-d.left,n.y-d.h/2,5);include(n.x+d.right,n.y+d.h/2,5)}
 for(const e of es){
  if(isTriangle(e)){
   const t=triangleGeometry(e);for(const p of [t.apex,t.left,t.right])include(p.x,p.y,3);
  }else{const p=geometry(e);include(p.x1,p.y1,14);include(p.x2,p.y2,14)}
 }
 return {x:minX,y:minY,w:maxX-minX,h:maxY-minY};
}
// Fit to the actual visible artwork, not estimated node/domain geometry.
// The scene is measured in SVG user units; guides and selection handles are excluded.
function visibleArtworkBounds(){
 if(!state.nodes.length&&!state.enclosures.length)return null;
 const probe=el('g',{'pointer-events':'none','aria-hidden':'true'});
 svg.append(probe);
 try{
  renderScene(probe,state.nodes,state.edges,{mode:'export',palette:'theme'});
  const b=probe.getBBox();
  if([b.x,b.y,b.width,b.height].every(Number.isFinite)&&b.width>=0&&b.height>=0)
   return {x:b.x,y:b.y,w:b.width,h:b.height};
 }catch(err){console.warn(tr('図形の実測範囲を取得できませんでした。座標から計算します。'),err)}
 finally{probe.remove()}
 // Safe fallback, e.g. on a browser that cannot measure detached SVG text.
 return expandBoundsWithEnclosures(state.nodes.length?domainBounds(state.nodes,state.edges):null,state.enclosures);
}
function fit(){
 stopFollowAnimation(true);
 const b=visibleArtworkBounds();
 if(!b)return notify(tr('全体表示するノードがありません'));
 const rect=svg.getBoundingClientRect();
 const stageW=rect.width||svg.clientWidth,stageH=rect.height||svg.clientHeight;
 if(!(stageW>0&&stageH>0))return notify(tr('プレビューのサイズを取得できませんでした'));
 const aspect=stageW/stageH;
 // Keep 5% on each side, while respecting the *visible* canvas aspect ratio.
 const fillRatio=.9;
 const w=Math.max(160,(b.w||1)/fillRatio,(b.h||1)*aspect/fillRatio);
 const h=w/aspect;
 state.view={x:b.x+b.w/2-w/2,y:b.y+b.h/2-h/2,w,h};
 fitMode=true;
 render();
}

// Auto-follow only runs after keyboard node selection/navigation. Camera-only:
// neither diagram coordinates nor Undo history nor JSON content are affected.
function followNodeIntoView(target){
 if(!followEnabled||fitMode||!target)return false;
 const before={...(followDisplayView||state.view)};
 const v=state.view,d=dims(target);
 if(![v.x,v.y,v.w,v.h,target.x,target.y,d.w,d.h].every(Number.isFinite)||v.w<=0||v.h<=0)return false;
 let moved=false;
 const padX=v.w*.1,padY=v.h*.1;
 const left=target.x-d.left-5,right=target.x+d.right+5;
 const top=target.y-d.h/2-5,bottom=target.y+d.h/2+5;
 if(right-left>v.w-2*padX){
  const x=(left+right-v.w)/2;
  if(Math.abs(x-v.x)>1e-6){v.x=x;moved=true;}
 }else if(left<v.x+padX){v.x=left-padX;moved=true;}
 else if(right>v.x+v.w-padX){v.x=right-v.w+padX;moved=true;}
 if(bottom-top>v.h-2*padY){
  const y=target.y-v.h/2;
  if(Math.abs(y-v.y)>1e-6){v.y=y;moved=true;}
 }else if(top<v.y+padY){v.y=top-padY;moved=true;}
 else if(bottom>v.y+v.h-padY){v.y=bottom-v.h+padY;moved=true;}
 if(moved){fitMode=false;startFollowAnimation(before);}
 return moved;
}

function zoom(f,anchor=null){
 stopFollowAnimation(true);fitMode=false;
 const rect=svg.getBoundingClientRect();
 if(!(rect.width>0&&rect.height>0))return;
 const v=state.view,oldW=v.w,oldH=v.h;
 if(!(Number.isFinite(oldW)&&oldW>0&&Number.isFinite(oldH)&&oldH>0&&Number.isFinite(f)&&f>0))return;
 const w=Math.min(20000,Math.max(100,oldW*f)),h=w*rect.height/rect.width;
 // Wheel zoom keeps the position under the pointer stable; button zoom uses the center.
 const a=anchor&&Number.isFinite(anchor.x)&&Number.isFinite(anchor.y)
  ?anchor:{x:v.x+oldW/2,y:v.y+oldH/2};
 v.x=a.x-(a.x-v.x)*(w/oldW);
 v.y=a.y-(a.y-v.y)*(h/oldH);
 v.w=w;v.h=h;render();
}
function point(ev){let p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
// Mouse selection always follows the clicked object type in selection mode.
// The numbered keys / Shift+Q still explicitly choose a target for keyboard navigation.
const LABEL_DRAG_THRESHOLD=6;
let labelDrag=null;
function labelHitTarget(id){
 return drawing.querySelector('[data-domain-label="'+CSS.escape(id)+'"]');
}
function previewLabelRect(d,box){
 if(!d.labelInside||d.labelFrameReserve!==undefined)return box;
 if(!state.regionAvoidOverlap||state.domains.length===1)return rawDomainRect(d);
 const domains=state.domains.map(item=>item.id===d.id?d:item);
 return computeDomainRects(domains).get(d.id);
}
function cancelLabelDrag(){
 if(!labelDrag)return;
 labelDrag.ghost?.remove();
 labelDrag.preview?.remove();
 labelDrag=null;
}
function moveLabelDrag(e){
 const a=labelDrag;
 if(!a||a.pointer!==e.pointerId)return;
 if(mode!=='select'||state.domainsVisible===false||!state.domains.includes(a.d))return cancelLabelDrag();
 if(a.ghost&&!a.ghost.isConnected)return cancelLabelDrag();
 if(!a.ghost){
  if(Math.hypot(e.clientX-a.x,e.clientY-a.y)<=LABEL_DRAG_THRESHOLD)return;
  const hit=labelHitTarget(a.d.id);
  if(!hit)return cancelLabelDrag();
  a.ghost=el('g',{'pointer-events':'none'});
  a.ghost.append(hit.lastElementChild.cloneNode(true));
  a.preview=el('g',{'pointer-events':'none',opacity:.55});
  svg.append(a.preview,a.ghost);
  a.box=domainRect(a.d);
  a.center=a.ghost.getBBox();
 }
 const p=point(e),b=a.box;
 a.dx=p.x-a.start.x;a.dy=p.y-a.start.y;
 a.ghost.setAttribute('transform','translate('+a.dx+' '+a.dy+')');
 const pos=(p.y<b.y+b.h/2?'t':'b')+(p.x<b.x+b.w/2?'l':'r');
 if(pos===a.pos)return;
 a.pos=pos;
 const d={...a.d,pos},m=domainLabelMetrics(d,true);
 const {right,tx,ty}=domainLabelPosition(d,previewLabelRect(d,b),m);
 a.preview.replaceChildren(makeDomainLabel(d,tx,ty,right,'var(--accent)',m));
}
svg.addEventListener('pointermove',moveLabelDrag);
svg.addEventListener('pointerup',e=>{
