
function makeNode(text,kind,x,y){return {id:id(),text,kind,x,y,tier:Math.max(1,Math.round((y-100)/state.tierGap)+1),size:kind==='element'?30:22,font:'inherit',color:'auto',head:false,bold:false,italic:false,smallCaps:false,underline:false,strike:false,hideBars:kind==='element'&&text==='',box:'none'}}
// All manual additions are independent. Connected pairs are created only by the
// explicit two-tap projection shortcut or the dedicated connection workflow.
// Never create a diagram that exceeds the JSON reader's structural limits.
const limits=Object.freeze({nodes:2000,edges:5000,domains:500,enclosures:500});
function hasRoom(nodes,edges=0,domains=0){
 if(state.nodes.length+nodes<=limits.nodes&&state.edges.length+edges<=limits.edges&&
    state.domains.length+domains<=limits.domains)return true;
 notify(L('上限（2000ノード・5000接続・500領域）を超えます','Limit exceeded (2000 nodes, 5000 connections, 500 regions)'));
 return false;
}
function add(text,kind='element'){
 if(!hasRoom(1))return false;
 const anchor=node([...selected][0]);
 mutate(()=>{
  const tier=anchor?anchor.tier:Math.max(1,Math.min(2000,Math.round((state.view.y+state.view.h/2-100)/state.tierGap)+1));
  let x=anchor?anchor.x+110:state.view.x+state.view.w/2;
  const y=tierY(tier);
  const n=makeNode(text,kind,x,y),newBox=dims(n);
  while(state.nodes.some(n=>{
   if(n.tier!==tier)return false;
   const box=dims(n);
   if(state.labelCenter!=='body')return Math.abs(n.x-x)<Math.max(90,box.w);
   const clearance=x>=n.x?box.right+newBox.left:box.left+newBox.right;
   return Math.abs(n.x-x)<Math.max(90,clearance+12);
  }))x+=110;
  n.x=x;n.tier=tier;state.nodes.push(n);
  if(tutorialOpen&&tutorialStep===0&&['U','A'].includes(text))guide.ids[text]=n.id;
  chooseSelection('node',n.id,{keepDomain:true});
 });
}
// Both input methods share projection checks. Do not pair unlike input methods.
// The first press is an ordinary immediate add; the second press extends THAT
// node without creating a second Undo snapshot. No new head semantics are imposed.
const PROJECTION_DOUBLE_TAP_MS=350;
let pendingProjectionTap=null;
function addProjectionParent(lowerId){
 const lower=node(lowerId);
 if(!lower||lower.kind!=='element'||lower.locked||!hasRoom(1,1))return false;
 // Inserting a new highest tier must not create an out-of-range tier.
 if(lower.tier===1&&state.nodes.some(n=>n.tier>=2000)){
  notify(tr('最上段に投射を追加できません（段数が上限です）。最初のノードはそのまま残ります。'));
  return false;
 }
 if(lower.tier===1){
  for(const n of state.nodes)if(!n.locked){n.tier++;n.y=tierY(n.tier);}
 }
 const upperTier=lower.tier-1;
 // Move only the freshly added, unconnected lower node if the upper node would
 // overlap an existing label. Both projection nodes retain the same x position.
 const step=Math.max(110,state.nodeGap),newBox=dims(lower);
 let x=lower.x;
 for(let attempts=0;attempts<state.nodes.length+2;attempts++){
  const clash=state.nodes.some(n=>{
   if(n.id===lower.id||(n.tier!==upperTier&&n.tier!==lower.tier))return false;
   const box=dims(n);
   const clearance=x>=n.x?box.right+newBox.left:box.left+newBox.right;
   return Math.abs(n.x-x)<clearance+24;
  });
  if(!clash)break;
  x+=step;
 }
 lower.x=x;
 const upper=makeNode(lower.text,'element',x,tierY(upperTier));
 upper.tier=upperTier;
 state.nodes.push(upper);
 if(tutorialOpen&&!advanced&&lower.text==='A'&&guide.ids.A===lower.id)guide.ids.upper=upper.id;
 state.edges.push(makeEdge(upper.id,lower.id));
 chooseSelection('node',upper.id,{keepDomain:true});
 changed();
 notify(tr('同じエレメントを上下2段に接続しました（Undoは1回）。'));
 return true;
}
function insertElementFromKeyboard(e){
 insertElementTap(elementFromShortcut(e),'keyboard',performance.now());
}
function insertElementTap(symbol,input,now){

 if(!symbol)return;
 const pending=pendingProjectionTap;
 const canExtend=!!pending&&pending.input===input&&pending.symbol===symbol&&
  now-pending.time<=PROJECTION_DOUBLE_TAP_MS&&
  undoStack.at(-1)===pending.undoEntry&&
  mode==='select'&&selectionTarget==='node'&&
  !enclosureTargetEditingId&&
  !enclosureId&&selected.size===1&&selected.has(pending.nodeId)&&
  activeSelectionId===pending.nodeId&&
  state.nodes.length===pending.nodeCount&&state.edges.length===pending.edgeCount&&
  !!node(pending.nodeId)&&node(pending.nodeId).tier===pending.tier&&
  node(pending.nodeId).x===pending.x&&node(pending.nodeId).text===symbol;
 pendingProjectionTap=null;
 if(canExtend){
  addProjectionParent(pending.nodeId);
  return;
 }
 const eligible=mode==='select'&&(selectionTarget==='node'||input!=='keyboard')&&
  !enclosureTargetEditingId&&!enclosureId;
 if(mode==='select'&&selectionTarget==='edge'){
  chooseSelection('node');updateSelectionModeHint();
 }
 if(add(symbol)===false)return;
 if(eligible&&selected.size===1){
  const addedId=activeSelectionId,added=node(addedId);
  if(added){pendingProjectionTap={input,symbol,nodeId:addedId,time:now,
   undoEntry:undoStack.at(-1),nodeCount:state.nodes.length,
   edgeCount:state.edges.length,tier:added.tier,x:added.x};}
 }
}
function makeEdge(from,to,kind='tree'){return {id:id(),from,to,kind,style:'solid',color:'auto',delink:false,ng:false,ngRotate:true,vertical:false,shape:'line',triangleWidth:80,triangleGap:10}}
// Topological traversal, ignoring arrows. Visit each tree edge once.
function cyclic(edges=state.edges){
 const degree=new Map(state.nodes.map(n=>[n.id,0])),children=new Map();
 for(const e of edges){
  if(e.kind!=='tree')continue;
  if(!children.has(e.from))children.set(e.from,[]);
  children.get(e.from).push(e.to);
  degree.set(e.to,degree.get(e.to)+1);
 }
 const queue=[];
 for(const [id,count] of degree)if(count===0)queue.push(id);
 for(let i=0;i<queue.length;i++){
  for(const child of children.get(queue[i])||[]){
   const next=degree.get(child)-1;
   degree.set(child,next);
   if(next===0)queue.push(child);
  }
 }
 return queue.length<state.nodes.length;
}
function connect(a,b){if(!hasRoom(0,1))return;if(a===b)return notify(tr('同じノードには接続できません'));if(state.edges.some(e=>e.from===a&&e.to===b&&e.kind===('tree')))return notify(tr('すでに接続されています'));mutate(()=>state.edges.push(makeEdge(a,b,'tree')));if(cyclic())notify(tr('循環があります。この状態では自動整列できません'))}
// Enter in connect mode operates on the actively selected single node.
// First Enter stores the start node; next Enter on another node toggles their tree connection.
// Arrow annotations are intentionally not affected, and the data change remains undoable.
