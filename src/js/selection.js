// Direct 1/2/3 selection keys (unlike Shift+Q, do not cycle or skip empty modes).
function selectTargetDirect(kind){
 if(!['node','region','edge'].includes(kind))return;

 if(mode!=='select')setMode('select');
 if(kind===selectionTarget){keyboardFocusTarget=kind;updateSelectionModeHint();render();return;}
 const focus=focusedSelectionNode(),region=currentDomain(),line=edge();
 if(kind==='node'){
  const n=connectFocusNode();
  chooseSelection('node',n?.id||null);
 }else if(kind==='region'){
  let id=region?.id||null;
  if(!id){
   const containing=focus?state.domains.filter(d=>d.members.includes(focus.id)):[];
   const possibilities=(containing.length?containing:state.domains).slice();
   possibilities.sort((a,b)=>{const x=domainRect(a),y=domainRect(b);return containing.length?(x.w*x.h-y.w*y.h):x.y-y.y||x.x-y.x;});
   id=possibilities[0]?.id||null;
  }
  chooseSelection('region',id);
 }else{
  let ref=focus?{x:focus.x,y:focus.y}:null;
  if(!ref&&region){const b=domainRect(region);ref={x:b.x+b.w/2,y:b.y+b.h/2};}
  if(!line)focusNearestEdge(ref);
  chooseSelection('edge',edgeId);
 }
 updateSelectionModeHint();render();
}
function navigateEdge(direction){
 if(mode!=='select'||selectionTarget!=='edge'||!state.edges.length)return false;
 let current=edge();
 if(!current){focusNearestEdge();render();return true;}
 const from=edgeCenter(current),horizontal=direction==='left'||direction==='right';
 const sign=(direction==='right'||direction==='down')?1:-1;
 const options=state.edges.filter(e=>e.id!==current.id&&(showArrows||e.kind!=='arrow')).map(e=>{
  const p=edgeCenter(e),dx=p.x-from.x,dy=p.y-from.y;
  const along=sign*(horizontal?dx:dy),perp=Math.abs(horizontal?dy:dx);
  return {e,along,perp,score:along+2.5*perp};
 }).filter(q=>q.along>.5).sort((a,b)=>a.score-b.score||a.perp-b.perp||a.along-b.along||a.e.id.localeCompare(b.e.id));
 if(!options.length)return false;
 chooseSelection('edge',options[0].e.id);render();return true;
}
// Enclosure rotation shares the left/right shortcuts with node movement.
// Editing the angle must NOT reset the manual position or scale offsets.
function rotateSelectedEnclosure(delta,recordUndo=true){
 if(mode!=='select')return false;
 const a=activeEnclosure();if(!a)return false;
 const apply=()=>{
  // Keep the stored angle within the inspector's [-360, 360] range.
  const next=a.rotation+delta;
  a.rotation=next>360?next-720:next< -360?next+720:next;
  rebaseEnclosureFollow(a);
 };
 if(recordUndo)mutate(apply);else{apply();changed();}
 return true;
}
function rotationShortcutDirection(e){
 if(!e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return 0;
 if(e.key==='Enter'||e.code==='NumpadEnter')return 5;
 if(e.code==='Quote'||(!e.code&&['*','：',':','＊'].includes(e.key)))return -5;
 return 0;
}
function rotationShortcutKey(e){return e.code||e.key;}
function rotateFromKey(e,delta){
 const a=activeEnclosure();
 if(!a)return moveSelectedPastNeighbor(delta<0?'left':'right');
 enclosureRotationHold={id:a.id,key:rotationShortcutKey(e),delta};
 return rotateSelectedEnclosure(delta);
}
// Shift+[ / Shift+] scales a selected highlight by 10% while retaining its
// center, aspect ratio and rotation.  The resized geometry becomes the manual
// scale offset for automatic node tracking. The inverse step reverses it.
const ENCLOSURE_KEYBOARD_SCALE=1.10;
function scaleSelectedEnclosure(enlarge){
 if(mode!=='select')return false;
 const a=activeEnclosure();if(!a)return false;
 const factor=enlarge?ENCLOSURE_KEYBOARD_SCALE:1/ENCLOSURE_KEYBOARD_SCALE;
 // The same factor for both dimensions avoids changing ellipse proportions.
 const limited=enlarge?Math.min(factor,20000/a.w,20000/a.h)
                     :Math.max(factor,20/a.w,20/a.h);
 if(Math.abs(limited-1)<1e-8)return false;
 mutate(()=>{
  a.w=Math.min(20000,Math.max(20,a.w*limited));
  a.h=Math.min(20000,Math.max(20,a.h*limited));
  rebaseEnclosureFollow(a);
 });
 return true;
}
// Region, enclosure, and connection line styles are separate data types.
// Regions/enclosures use 3 styles; edges retain transparent as a fourth style.
function cycleRegionLineStyle(){
 if(mode!=='select'||selectionTarget!=='region')return false;
 const d=currentDomain();if(!d)return false;
 const styles=['solid','dash','dot'];
 mutate(()=>d.line=styles[(styles.indexOf(d.line)+1)%styles.length]);
 return true;
}
function cycleEnclosureLineStyle(){
 if(mode!=='select')return false;
 const a=activeEnclosure();if(!a)return false;
 const styles=['solid','dash','dot'];
 const next=styles[(styles.indexOf(a.line)+1)%styles.length];
 mutate(()=>a.line=next);
 return true;
}
// Line style is independent of delinking and triangle shape. The selected
// connection keeps its identity; render() also refreshes the line-style menu.
function cycleEdgeLineStyle(){
 if(mode!=='select'||selectionTarget!=='edge')return false;
 const e=edge();
 if(!e){notify(tr('先に接続線を選択してください'));return true;}
 const styles=['solid','dash','dot','transparent'];
 const next=styles[(styles.indexOf(e.style)+1)%styles.length];
 mutate(()=>{if(next==='transparent'&&e.style!=='transparent')e.prevStyle=e.style;
  if(next!=='transparent')e.prevStyle=next;e.style=next;});
 return true;
}
// Shortcuts are exclusive with each other; changes are reflected in the inspector and Undo history.
function toggleEdgeTransparent(){
 if(mode!=='select'||selectionTarget!=='edge')return false;
 const e=edge();
 if(!e){notify(tr('先に接続線を選択してください'));return true;}
 mutate(()=>{
  if(e.style==='transparent')e.style=['solid','dash','dot'].includes(e.prevStyle)?e.prevStyle:'solid';
  else{e.prevStyle=['solid','dash','dot'].includes(e.style)?e.style:'solid';e.style='transparent';}
 });
 return true;
}
function shortcutEdgeDisplay(which){
 if(mode!=='select'||selectionTarget!=='edge')return false;
 const e=edge();
 if(!e){notify(tr('先に接続線を選択してください'));return true;}
 if(which==='triangle'&&e.kind!=='tree'){
  notify(tr('説明矢印は省略構造（三角形）にできません'));return true;
 }
 if(which==='triangle'&&!isTriangle(e)&&Math.abs(node(e.from).y-node(e.to).y)<1){
  notify(tr('三角形にするには、ノードを上下に離して配置してください'));return true;
 }
 mutate(()=>{
  if(which==='delink'||which==='ng'){
   const activate=which==='delink'?(!e.delink||isTriangle(e)):(!e.ng||isTriangle(e));
   e.shape='line';e.delink=which==='delink'&&activate;e.ng=which==='ng'&&activate;
  }else{
   const activate=!isTriangle(e);
   e.shape=activate?'triangle':'line';e.delink=false;e.ng=false;
  }
 });
 return true;
}
// The highest *drawn* node is chosen, with the leftmost breaking ties.
function highestNode(){return state.nodes.slice().sort((a,b)=>a.y-b.y||a.x-b.x)[0]}
function selectHighestNode(){
 if(mode!=='select'||selectionTarget!=='node'||!state.nodes.length)return false;
 const top=highestNode();
 chooseSelection('node',top.id);
 followNodeIntoView(top);render();return true;
}
// Jump to the visually leftmost/rightmost node. Ties are settled by vertical
// position and then by ID, so repeated shortcuts have a stable outcome.
function selectHorizontalExtremeNode(side){
 if(mode!=='select'||selectionTarget!=='node'||!state.nodes.length)return false;
 const direction=side==='left'?1:-1;
 const target=state.nodes.slice().sort((a,b)=>direction*(a.x-b.x)||a.y-b.y||a.id.localeCompare(b.id))[0];
 chooseSelection('node',target.id);
 followNodeIntoView(target);render();return true;
}
function navigateRegion(direction){
 if(mode!=='select'||selectionTarget!=='region'||!state.domains.length)return false;
 let current=currentDomain();
 if(!current){chooseSelection('region',state.domains[0].id);render();return true;}
 const from=domainRect(current),cx=from.x+from.w/2,cy=from.y+from.h/2;
 const horizontal=direction==='left'||direction==='right';
 const sign=(direction==='right'||direction==='down')?1:-1;
 const candidates=[];
 for(const d of state.domains){
  if(d.id===current.id)continue;
  const b=domainRect(d),dx=b.x+b.w/2-cx,dy=b.y+b.h/2-cy;
  const along=sign*(horizontal?dx:dy),perp=Math.abs(horizontal?dy:dx);
  if(along<=.5)continue;
  // Favor the intended axis; diagonal neighbors are still reachable.
  const score=along+perp*2.5;
  candidates.push({d,score,along,perp});
 }
 if(!candidates.length)return false;
 candidates.sort((a,b)=>a.score-b.score||a.perp-b.perp||a.along-b.along||a.d.id.localeCompare(b.d.id));
 chooseSelection('region',candidates[0].d.id);
 render();return true;
}

// Edit the last explicitly selected node or region without moving the canvas.
function focusSelectedLabel(){
 if(mode!=='select'||selectionTarget==='edge')return false;
 const d=currentDomain();
 const regionIsTarget=!!d&&(selectionTarget==='region'||keyboardFocusTarget==='region'||!selected.size);
 if(regionIsTarget){
  // A region's editor lives in the right-hand panel and may be scrolled offscreen.
  const field=$('regionLabel');
  if(field.hidden||$('regionEditor').hidden)return false;
  field.focus({preventScroll:true});field.select();return true;
 }
 const focus=focusedSelectionNode();
 if(selectionTarget!=='node'||!focus)return false;
 if(selected.size>1){
  chooseSelection('node',focus.id);render();
 }
 const field=$('nodeText');
 if(field.disabled||$('nodeEditor').hidden)return false;
 field.focus({preventScroll:true});field.select();return true;
}

// Settings on the left use accessible tabs; the right inspector keeps a fixed height.
function activateSettingsTab(kind, shouldFocus=false){
 queueGuide();
 for(const [name,tabId,panelId] of [['file','fileTab','filePanel'],['png','pngTab','pngPanel'],['ipa','ipaTab','ipaPanel']]){
  const active=kind===name,tab=$(tabId);
  tab.setAttribute('aria-selected',String(active));
  tab.tabIndex=active?0:-1;
  $(panelId).hidden=!active;
  if(active&&shouldFocus)tab.focus();
 }
}
bind('fileTab',()=>activateSettingsTab('file'));
bind('pngTab',()=>activateSettingsTab('png'));
bind('ipaTab',()=>activateSettingsTab('ipa'));
$('fileTab').parentElement.addEventListener('keydown',event=>{
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
 event.preventDefault();
 const order=['file','png','ipa'];
 const current=order.findIndex(kind=>$(kind+'Tab').getAttribute('aria-selected')==='true');
 const nextIndex=event.key==='Home'?0:event.key==='End'?order.length-1:
   (current+(event.key==='ArrowRight'?1:-1)+order.length)%order.length;
 activateSettingsTab(order[nextIndex],true);
});
activateSettingsTab('file');

// Self-contained IPA keypad: only #ipaInput is changed by character buttons.
// No diagram state, undo history, JSON fields or diagram clipboard are touched.
