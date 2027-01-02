const KEYBOARD_COMMANDS=[
 {id:'mirror-x',group:'plain',combo:'H',category:'選択',key:'h',when:()=>mode==='select'&&selectionTarget==='node'&&selected.size>=2&&!enclosureTargetEditingId,run:mirrorSelection},
 {id:'previous-art',group:'plain',combo:'O',category:'表示',key:'o',when:()=>!$('previousToggle').disabled,run:()=>$('previousToggle').click()},
 {id:'previous-diff',group:'plain',combo:'I',category:'表示',key:'i',when:()=>!$('diffToggle').disabled,run:()=>$('diffToggle').click()},
 {id:'lock-position',group:'plain',combo:'F',category:'選択',key:'f',when:()=>mode==='select'&&selectionTarget==='node'&&selected.size&&!enclosureTargetEditingId,run:()=>setPositionLock()},
 {id:'extend-node-selection',group:'shift',combo:tr('Shift+矢印'),category:'選択',match:e=>!!arrowDirection(e),when:()=>mode==='select'&&selectionTarget==='node',run:e=>navigateSelection(arrowDirection(e),true)},
 {id:'jump-node-left',group:'shift',combo:'Shift+:',category:'選択',match:e=>e.code==='Quote'||(!e.code&&['*','：',':','＊'].includes(e.key)),when:()=>mode==='select'&&(!!activeEnclosure()||(selectionTarget==='node'&&selected.size>0)),run:e=>rotateFromKey(e,-5)},
 {id:'jump-node-right',group:'shift',combo:'Shift+Enter',category:'選択',match:e=>e.key==='Enter'||e.code==='NumpadEnter',when:()=>mode==='select'&&(!!activeEnclosure()||(selectionTarget==='node'&&selected.size>0)),run:e=>rotateFromKey(e,5)},
 {id:'create-enclosure',group:'shift',combo:'Shift+E',category:'選択',key:'e',when:()=>mode==='select'&&selectionTarget==='node'&&selected.size>0,run:createEnclosure},
 {id:'refit-enclosure',group:'shift',combo:'Shift+M',category:'選択',key:'m',when:()=>mode==='select'&&!!activeEnclosure(),run:refitActiveEnclosure},
 {id:'cycle-selected-color',group:'shift',combo:'Shift+9',category:'書式',match:e=>e.code==='Digit9'||(!e.code&&['(',')','９'].includes(e.key)),when:()=>mode==='connect'&&selected.size>0||mode==='select'&&(!!activeEnclosure()||(selectionTarget==='edge'&&!!edge())||(selectionTarget==='region'&&!!currentDomain())||(selectionTarget==='node'&&selected.size>0)),run:cycleSelectedColor},
 {id:'new',group:'shift',combo:'Shift+S',category:'ファイル',key:'s',run:()=>$('new').click()},
 {id:'theme',group:'shift',combo:'Shift+B',category:'表示',key:'b',run:()=>$('dark').click()},
 {id:'save-json',group:'shift',combo:'Shift+J',category:'ファイル',key:'j',run:save},
 {id:'append-json',group:'shift',combo:'Shift+O',category:'ファイル',key:'o',run:()=>$('appendFiles').click()},
 {id:'open-json',group:'shift',combo:'Shift+N',category:'ファイル',key:'n',run:()=>$('file').click()},
 {id:'zoom-in',group:'shift',combo:'Shift+K',category:'表示',key:'k',run:()=>zoom(1/1.2)},
 {id:'zoom-out',group:'shift',combo:'Shift+,',category:'表示',match:e=>e.code==='Comma'||['<','＜'].includes(e.key),run:()=>zoom(1.2)},
 {id:'duplicate',group:'shift',combo:'Shift+D',category:'選択',key:'d',when:()=>mode==='select'&&(!!activeEnclosure()||(selectionTarget==='node'&&selected.size>0)),run:duplicate},
 {id:'export-png',group:'shift',combo:'Shift+P',category:'ファイル',key:'p',run:exportPNG},
 {id:'export-svg',group:'shift',combo:'Shift+X',category:'ファイル',key:'x',run:exportSVG},
 {id:'enclosure-scale',group:'shift',combo:'Shift+[ / Shift+]',category:'選択',match:e=>!!tierDirection(e),when:()=>mode==='select'&&!!activeEnclosure(),run:e=>scaleSelectedEnclosure(tierDirection(e)<0)},
 {id:'tier-change',group:'shift',combo:'Shift+[ / Shift+]',category:'選択',match:e=>!!tierDirection(e),when:()=>mode==='select'&&selectionTarget==='node'&&selected.size>0,run:e=>shiftTier(tierDirection(e))},
 {id:'node-bars',group:'shift',combo:'Shift+\\',category:'書式',match:e=>e.code==='Backslash'||e.code==='IntlYen'||['|','｜'].includes(e.key),when:()=>mode==='select'&&selectionTarget==='node'&&selected.size>0,run:()=>{
  const elements=state.nodes.filter(n=>selected.has(n.id)&&n.kind==='element');
  if(!elements.length){notify(tr('エレメントを選択してください'));return;}
  const hide=!elements.every(n=>n.hideBars===true);
  mutate(()=>elements.forEach(n=>n.hideBars=hide));
  notify(tr('個別ラベルの縦棒を')+(hide?tr('非表示'):(uiLang==='en'?'shown':'表示'))+tr('にしました'));
 }},
 {id:'insert-element',group:'shift',combo:'Shift+A/I/U/H/L/?',category:'エレメント',match:e=>!!elementFromShortcut(e),run:insertElementFromKeyboard},
 {id:'insert-empty',group:'shift',combo:'Shift+F',category:'エレメント',key:'f',run:()=>{
  if(mode==='select'&&selectionTarget!=='node'){chooseSelection('node');updateSelectionModeHint();}
  add('','element');
 }},
 {id:'create-region',group:'shift',combo:'Shift+C/V/R/G',category:'領域',match:e=>!!regionFromShortcut(e),run:e=>createDomain(regionFromShortcut(e))},
 {id:'edit-membership-or-enclosure',group:'plain',combo:'Y',category:'領域',key:'y',when:()=>mode==='select',run:changeTargetsByY},
 {id:'redraw',group:'plain',combo:'R',category:'表示',key:'r',run:redrawLayout},
 {id:'fit',group:'plain',combo:'M',category:'表示',key:'m',run:fit},
 {id:'reset-view',group:'plain',combo:'0',category:'表示',key:'0',run:()=>$('resetView').click()},
 {id:'toggle-guides',group:'plain',combo:'G',category:'表示',key:'g',run:()=>$('guides').click()},
 {id:'toggle-vertical-guides',group:'plain',combo:'B',category:'表示',key:'b',run:()=>$('verticalGuides').click()},
 {id:'toggle-snap',group:'plain',combo:'8',category:'表示',key:'8',run:()=>$('snap').click()},
 {id:'toggle-vertical-snap',group:'plain',combo:'9',category:'表示',key:'9',run:()=>$('verticalSnap').click()},
 {id:'component',group:'plain',combo:'C',category:'選択',key:'c',when:()=>mode==='select'&&selectionTarget==='node'&&selected.size>0,run:component},
 {id:'extreme-node',group:'plain',combo:'Z / X',category:'選択',match:e=>['z','x'].includes(e.key.toLowerCase()),when:()=>mode==='select'&&selectionTarget==='node',run:e=>selectHorizontalExtremeNode(e.key.toLowerCase()==='z'?'left':'right')},
 {id:'enclosure-style',group:'plain',combo:'.',category:'書式',match:e=>e.key==='.'||e.code==='Period',when:()=>mode==='select'&&!!activeEnclosure(),run:cycleEnclosureLineStyle},
 {id:'region-style',group:'plain',combo:'.',category:'領域',match:e=>e.key==='.'||e.code==='Period',when:()=>mode==='select'&&selectionTarget==='region'&&!!currentDomain(),run:cycleRegionLineStyle},
 {id:'edge-style',group:'plain',combo:'.',category:'接続線',match:e=>e.key==='.'||e.code==='Period',when:()=>mode==='select'&&selectionTarget==='edge',run:cycleEdgeLineStyle},
 {id:'edge-transparent',group:'plain',combo:'P',category:'接続線',key:'p',when:()=>mode==='select'&&selectionTarget==='edge',run:toggleEdgeTransparent},
 {id:'edge-delink',group:'plain',combo:'L',category:'接続線',key:'l',when:()=>mode==='select'&&selectionTarget==='edge',run:()=>shortcutEdgeDisplay('delink')},
 {id:'edge-ng',group:'plain',combo:'N',category:'接続線',key:'n',when:()=>mode==='select'&&selectionTarget==='edge',run:()=>shortcutEdgeDisplay('ng')},
 {id:'annotation-toggle',group:'plain',combo:'V',category:'モード',key:'v',run:toggleAnnotation},
 {id:'highest-node',group:'plain',combo:'E',category:'選択',key:'e',when:e=>mode==='select'&&selectionTarget==='node'&&!e.target.closest('[role=tab]'),run:selectHighestNode},
 {id:'navigate',group:'plain',combo:tr('WASD / 矢印'),category:'選択',match:e=>!!movementDirection(e),run:e=>{
  const d=movementDirection(e);
  return mode==='select'&&selectionTarget==='edge'?navigateEdge(d):
    mode==='select'&&selectionTarget==='region'?navigateRegion(d):navigateSelection(d);
 }}
];
function arrowDirection(e){return ({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'})[e.key]||null;}
function movementDirection(e){return ({w:'up',s:'down',a:'left',d:'right',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'})[e.key.length===1?e.key.toLowerCase():e.key]||null;}
function tierDirection(e){return e.code==='BracketLeft'||e.key==='['||e.key==='{'?-1:
 e.code==='BracketRight'||e.key===']'||e.key==='}'?1:0;}
function elementFromShortcut(e){const key=e.key.toUpperCase();return (e.code==='Slash'||['?','？'].includes(key))?'ʔ':({A:'A',I:'I',U:'U',H:'H',L:'L'})[key]||null;}
function regionFromShortcut(e){return ({C:'C',V:'V',R:'CV',G:tr('領域')})[e.key.toUpperCase()]||null;}
function keyboardMatches(e,command){return command.match?command.match(e):e.key.toLowerCase()===command.key;}
function dispatchKeyboardCommand(e,group){
 for(const command of KEYBOARD_COMMANDS){
  if(command.group!==group||!keyboardMatches(e,command)||command.when&&!command.when(e))continue;
  const result=command.run(e);
  if(result===false)continue; // Retain normal browser behavior if no target exists.
  e.preventDefault();return true;
 }
 return false;
}
// Independent of the keyboard event handler: checks that each documented
// single-action command has a unique identifier and a usable help category.
function keyboardRegistryDiagnostics(){
 const ids=new Set(),problems=[];
 for(const command of KEYBOARD_COMMANDS){
  if(ids.has(command.id))problems.push('duplicate ID: '+command.id);
  ids.add(command.id);
  if(!shortcutCategoryNames.includes(command.category)||!command.combo)problems.push('undocumented: '+command.id);
 }
 return problems;
}

document.addEventListener('keyup',e=>{
 if(enclosureRotationHold&&(rotationShortcutKey(e)===enclosureRotationHold.key||e.key==='Shift'))enclosureRotationHold=null;
});
window.addEventListener('blur',()=>{enclosureRotationHold=null;pendingProjectionTap=null});
document.addEventListener('pointerdown',e=>{
 if(e.button!==0||pendingProjectionTap?.input!==e.target.closest?.('.elementButton'))pendingProjectionTap=null;
},true);
document.addEventListener('keydown',()=>{if(pendingProjectionTap?.input!=='keyboard')pendingProjectionTap=null},true);
function isDiagramShortcutBlocked(e){
 return (e.target.closest?.('#tutorialPanel')&&['PageUp','PageDown'].includes(e.key))||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable||e.isComposing||e.keyCode===229||$('fbDialog').open||$('helpDialog').open||$('shortcutsDialog').open;
}
function handleDiagramKeyDown(e){
 if(dialog.open)return;
 // Only two consecutive physical presses of the SAME shifted element key form
 // a pair. Other input or unrelated shortcuts cancel the pending second tap.
 if(pendingProjectionTap&&!['Shift','Control','Alt','Meta'].includes(e.key)&&
   (e.repeat||!e.shiftKey||e.ctrlKey||e.metaKey||e.altKey||
    elementFromShortcut(e)!==pendingProjectionTap.symbol))pendingProjectionTap=null;
 if(e.defaultPrevented)return;
 if(isDiagramShortcutBlocked(e))return;
 const mod=e.ctrlKey||e.metaKey;
 if(!mod&&!e.altKey&&mode==='select'&&edge()?.kind==='arrow'){
  const delta=e.shiftKey?(tierDirection(e)||({ArrowUp:-1,ArrowDown:1}[e.key]||0)):0;
  const enter=!e.shiftKey&&e.key==='Enter'&&!e.target.closest('a,button,summary,[role=tab]');
  if(delta||enter){
   e.preventDefault();if(e.repeat)return;
   const item=edge(),bend=item.bend||0;
   mutate(()=>item.bend=enter?(bend?0:60):Math.max(-500,Math.min(500,bend+delta*10)));
   return;
  }
 }
 // Browser-generated repeat events rotate only a still-selected enclosure.
 // Subsequent steps don't create further Undo snapshots for the same hold.
 if(e.repeat){
  const turn=rotationShortcutDirection(e),held=enclosureRotationHold,a=activeEnclosure();
  if(!mod&&!e.altKey&&held&&turn===held.delta&&a&&a.id===held.id&&
    mode==='select'&&rotationShortcutKey(e)===held.key){
   e.preventDefault();rotateSelectedEnclosure(turn,false);
  }
  return;
 }
 const plainT=!mod&&!e.altKey&&!e.shiftKey&&!e.repeat&&e.key.toLowerCase()==='t';
 if(plainT){e.preventDefault();handleTitleT();return;}
 if(pendingTitleT&&!['Shift','Control','Alt','Meta'].includes(e.key))commitSingleT();
 if(!mod&&!e.altKey&&!e.repeat){
  // JIS ー and US -, and US Shift+2 / JIS @, retain their established semantics.
  if(!e.shiftKey&&(e.code==='Minus'||['-','ー','－','−'].includes(e.key))){e.preventDefault();cycleExportBackground();return;}
  if(e.key==='@'||e.key==='＠'){e.preventDefault();setFollowEnabled(!followEnabled);svg.focus({preventScroll:true});return;}
  if(!e.shiftKey&&['5','6','7'].includes(e.key)){
   e.preventDefault();activateSettingsTab(({5:'file',6:'png',7:'ipa'})[e.key]);
   // Do not focus title, the IPA entry field, or any other input.
   svg.focus({preventScroll:true});return;
  }
  if(!e.shiftKey&&['1','2','3','4'].includes(e.key)){
   e.preventDefault();
   if(e.key==='4'){if(mode!=='connect')setMode('connect');}
   else selectTargetDirect(({1:'node',2:'region',3:'edge'})[e.key]);
   svg.focus({preventScroll:true});return;
  }
  if(e.shiftKey&&e.key.toLowerCase()==='q'&&mode==='select'){e.preventDefault();toggleSelectionTarget();return;}
  if(!e.shiftKey&&e.key.toLowerCase()==='q'){e.preventDefault();setMode(mode==='connect'?'select':'connect');svg.focus({preventScroll:true});return;}
  if(dispatchKeyboardCommand(e,e.shiftKey?'shift':'plain'))return;
 }
 if(!mod&&!e.altKey&&!e.shiftKey&&!e.repeat&&e.key==='Enter'&&!e.target.closest('a,button,summary,[role=tab]')){
  if(mode==='connect'){e.preventDefault();toggleKeyboardConnection();return;}
  if(mode==='select'&&focusSelectedLabel()){e.preventDefault();return;}
 }
 // Formatting is intentionally modal: Ctrl/Cmd+S means strikethrough on
 // selected nodes, and otherwise cannot silently create a JSON download.
 if(mod&&!e.altKey&&!e.shiftKey&&!e.repeat&&mode==='select'&&selectionTarget==='node'&&selected.size&&!edgeId){
  const property=INLINE_SHORTCUTS[e.key.toLowerCase()];
  if(property){
   e.preventDefault();const ns=selectedNodes();
   const enable=!ns.every(n=>n[property]);mutate(()=>ns.forEach(n=>n[property]=enable));
   notify((property==='bold'?tr('太字'):property==='italic'?tr('斜体'):property==='underline'?tr('下線'):tr('取り消し線'))+tr('を')+(enable?'ON':'OFF')+tr('にしました'));return;
  }
 }
 if(mod&&e.key.toLowerCase()==='z'){e.preventDefault();undo(e.shiftKey);}
 else if(mod&&e.key.toLowerCase()==='s'){e.preventDefault();notify(tr('JSON保存は Shift+J または「JSON保存」ボタンを使ってください'));}
 else if(mod&&e.key.toLowerCase()==='a'){e.preventDefault();$('all').click();}
 else if(!mod&&!e.altKey&&!e.shiftKey&&(e.key==='Delete'||e.key==='Backspace')){
  e.preventDefault();
  if(mode==='select'){
   const regionActive=(selectionTarget==='region'||(keyboardFocusTarget==='region'&&!selected.size&&!edgeId));
   if(regionActive){if(currentDomain())deleteActiveDomain();return;}
   if(selectionTarget==='edge'){if(edge())remove();return;}
  }
  remove();
 }
 else if(e.key==='Escape'){if(enclosureTargetEditingId){e.preventDefault();finishEnclosureTargetEdit(false);return;}if(mode!=='connect')chooseSelection('node');setMode('select');}
}
document.addEventListener('keydown',handleDiagramKeyDown);
window.addEventListener('beforeunload',e=>{if(!isDemoFrame&&!projectSaved()){e.preventDefault();e.returnValue=''}});
// Keep the central canvas within the window even when toolbar buttons wrap.
const updateHeaderHeight=()=>document.documentElement.style.setProperty('--header-height',document.querySelector('header').getBoundingClientRect().height+'px');
updateHeaderHeight();
if(window.ResizeObserver){new ResizeObserver(()=>requestAnimationFrame(updateHeaderHeight)).observe(document.querySelector('header'))}else window.addEventListener('resize',updateHeaderHeight);
// Preserve camera scale on resize; only automatically fit again after pressing 全体表示.
let stageSize={w:svg.clientWidth,h:svg.clientHeight},resizeFrame=0;
function stageResized(){
 // Let the SVG viewport resize natively while the tracks move. Fit/redraw once at rest.
 if(document.querySelector('.layout').getAnimations?.().some(a=>a.transitionProperty==='grid-template-columns'&&a.playState==='running'))return;
 const w=svg.clientWidth,h=svg.clientHeight;
 if(w<1||h<1||(Math.abs(w-stageSize.w)<.5&&Math.abs(h-stageSize.h)<.5))return;
 stopFollowAnimation(true);
 stageSize={w,h};
 if(fitMode&&state.nodes.length){fit();return;}
 const v=state.view;
 // Keeping the vertical SVG-unit scale preserves apparent font/node sizes.
 const nextW=Math.max(1,v.h*w/h),centerX=v.x+v.w/2;
 v.x=centerX-nextW/2;v.w=nextW;
 render();
}
function queueStageResized(){if(resizeFrame)cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;stageResized()})}
if(window.ResizeObserver)new ResizeObserver(queueStageResized).observe(svg);
else window.addEventListener('resize',queueStageResized);
// Pages own independent v20 documents. Keep transient state out of project JSON.
const L=(ja,en)=>uiLang==='ja'?ja:en;
const projectFormat='ElementTreeStudioProject';
const makePage=(data,name=data.title)=>({id:id(),name,color:null,data,undo:[],redo:[]});
let current=makePage(state,'Page 1'),pages=[current],removed=[],projectTitle='',linked=false;
function stash(){
 current.data=state;current.undo=undoStack;current.redo=redoStack;
}
function project(){
 stash();
 return {format:projectFormat,version:1,title:projectTitle,activePageId:current.id,
 pages:pages.map(({id,name,color,data})=>({id,name,color,data}))};
}
function signature(data){const {view,...content}=data;return JSON.stringify(content)}
let baseline=new Map(),orderSaved='';
function orderKey(){return JSON.stringify([projectTitle,pages.map(p=>[p.id,p.name,p.color])])}
function markSaved(){
 stash();orderSaved=orderKey();baseline=new Map(pages.map(p=>[p.id,signature(p.data)]));
 for(const p of pages)p.dirty=false;
}
function projectSaved(){
 current.dirty=baseline.get(current.id)!==signature(state);
 return orderSaved===orderKey()&&!pages.some(p=>p.dirty);
}
