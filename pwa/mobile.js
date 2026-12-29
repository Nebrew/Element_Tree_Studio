// Adapter for the shared v1.84.1 editor. Keep the original controls for PC mode.
(()=>{
 const root=document.documentElement, view=parent.document.getElementById('view');
 const narrow=matchMedia('(max-width:1000px), (pointer:coarse)');
 const header=document.querySelector('.appHeader'), [tools,regions]=document.querySelectorAll('.layout>aside');
 const dock=document.createElement('div');
 dock.id='mDock';
 const actions=document.createElement('div'), keys=document.createElement('div');
 keys.className='elements';
 dock.append(actions,keys);document.body.append(dock);
 let mobile=false,override=null,multi=false,current='',lastTap=null,hold;
 const lang=(jp,en)=>$('uiLanguage').value==='ja'?jp:en;
 $('uiLanguage').addEventListener('change',()=>requestAnimationFrame(sync));
 function button(row,text,fn){
  const b=document.createElement('button');b.textContent=text;b.onclick=fn;row.append(b);return b;
 }
 const panels={files:header,edit:header,tools,regions};
 function open(name=''){
  current=current===name?'':name;
  for(const panel of [header,tools,regions]){
   panel.classList.toggle('mOpen',panels[current]===panel);
   panel.classList.toggle('mEdit',current==='edit');
   if(panels[current]===panel)panel.scrollTop=0;
  }
  if(!current)document.activeElement?.blur();
  sync();
 }
 for(const panel of [header,tools,regions]){
  const handle=document.createElement('div');handle.className='mHandle';
  handle.innerHTML='<strong>ETS Mobile 1.4</strong>';
  button(handle,'✕',()=>open());panel.prepend(handle);
  let start;
  handle.onpointerdown=e=>{start=e.clientY;handle.setPointerCapture(e.pointerId)};
  handle.onpointerup=e=>{if(e.clientY-start>42||e.target===handle)open()};
 }
 const bar=document.querySelector('.bar');
 const handle=header.querySelector('.mHandle');
 new ResizeObserver(()=>header.style.setProperty('--mobile-handle',handle.offsetHeight+'px')).observe(handle);
 const settings=header.querySelector('.settingsTabs');
 function startOfTab(){
  if(!mobile||current!=='files')return;
  header.scrollTop=settings.parentElement.offsetTop-handle.offsetHeight;
 }
 settings.addEventListener('click',()=>requestAnimationFrame(startOfTab));
 settings.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key))startOfTab();
 });
 // Drop the long license disclosure and its previous scroll position on exit.
 const help=$('helpDialog');
 new MutationObserver(()=>{
  if(!mobile)return;
  for(const panel of help.querySelectorAll('[role=tabpanel]')){
   if(panel.hidden)panel.querySelectorAll('details[open]').forEach(d=>d.open=false);
   else panel.scrollTop=0;
  }
 }).observe(help,{subtree:true,attributes:true,attributeFilter:['hidden']});
 for(const [id,title] of [['undo','↶'],['redo','↷']]){
  const b=button(bar,title,()=>$(id).click());b.className='mHistory';b.style.order='-1';
  b.setAttribute('aria-label',id);
 }
 const redraw=button(bar,'',()=>{open();$('redraw').click()});
 redraw.className='mRedraw';$('fit').after(redraw);
 const menu=button(actions,'',()=>open('files'));
 const select=button(actions,'',()=>{multi=false;$('selectMode').click();open()});
 const many=button(actions,'',()=>{multi=!multi;$('selectMode').click();open()});
 const link=button(actions,'',()=>{multi=false;$(mode==='select'?'connect':'selectMode').click();open()});
 const edit=button(actions,'',()=>open('edit'));
 const copy=button(actions,'⧉',()=>{$('duplicate').click();open()});
 const remove=button(actions,'',()=>{$('remove').click();open()});
 const region=button(actions,'',()=>open('regions'));
 const more=button(actions,'•••',()=>open('tools'));
 function sync(){
  redraw.textContent=lang('再整列','Redraw');redraw.title=$('redraw').textContent;
  const has=selected.size||domainId||edgeId||enclosureId;
  menu.textContent=lang('設定','File');select.textContent=lang('選択','Pick');
  many.textContent=lang('複数','Multi');link.textContent=lang('接続','Link');
  edit.textContent=lang('編集','Edit');remove.textContent=lang('削除','Del');
  region.textContent=lang('領域','Area');copy.title=lang('複製','Copy');more.title=lang('操作','Tools');
  edit.hidden=!has;remove.hidden=!has||!!domainId;copy.hidden=!selected.size||!!edgeId||!!domainId;
  select.hidden=!!has;
  for(const [b,on] of [[many,multi],[link,mode!=='select'],[menu,current==='files'],[edit,current==='edit'],[region,current==='regions'],[more,current==='tools']])b.setAttribute('aria-pressed',!!on);
 }
 for(const key of [...$('elements').children,$('emptyElementAdd')]){
  const b=key.cloneNode(false);b.removeAttribute('id');b.textContent=key.id?'＋':key.textContent;
  b.onclick=()=>{
   open();
   if(key.id)key.click();
   else {
    insertElementTap(key.textContent.slice(1,-1),b,performance.now());
   }
   const n=node(activeSelectionId);
   if(!n)return;
   const v=state.view,y=tierY(n.tier);
   if(n.x<v.x+32||n.x>v.x+v.w-32||y<v.y+32||y>v.y+v.h-32){
    fitMode=false;v.x=n.x-v.w/2;v.y=y-v.h/2;render();
   }
  };keys.append(b);
 }
 new ResizeObserver(()=>root.style.setProperty('--dockHeight',dock.offsetHeight+'px')).observe(dock);
 new MutationObserver(sync).observe($('statusBar'),{childList:true,subtree:true,characterData:true});
 function apply(){
  mobile=isDemoFrame||(override??narrow.matches);
  if(mobile){workspace.classList.remove('hideLeft','hideRight');syncPanels()}
  root.classList.toggle('etsPhone',mobile);if(!isDemoFrame)view.textContent=mobile?'PC':'Mobile';
  multi=false;placeLegend();open();requestAnimationFrame(()=>{updateHeaderHeight();render()});
 }
 narrow.onchange=apply;if(!isDemoFrame)view.onclick=()=>{override=!mobile;apply()};
 for(const id of ['tierDown','tierUp','component','mirrorX','regionV','regionC','regionCV','regionCustom']){
  $(id).addEventListener('click',()=>{if(mobile)open()});
 }
 const touches=new Map();
 dialog.addEventListener('toggle',()=>{
  const help=$('pagesHelp');
  if(mobile&&dialog.open&&help)help.textContent=lang('＋で新規作成、⧉で複製。各ページの⋯から移動や単独保存ができます。チェックしたページをまとめて出力できます。','Tap + to add, ⧉ to duplicate, or ⋯ to move or save one page. Check pages for batch export.');
 });
 // A hold shows the localized name without inserting the symbol.
 const ipa=$('ipaKeys');
 let press,handled;
 const cancelPress=()=>{clearTimeout(press?.timer);press=null};
 ipa.addEventListener('pointerdown',e=>{
  cancelPress();handled=null;
  const key=e.target.closest('button');
  if(!mobile||!key||e.button!==0)return;
  press={x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
   handled=key;notify(key.textContent+'  '+key.title);
  },500)};
 });
 ipa.addEventListener('pointermove',e=>{
  if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>9)cancelPress();
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,cancelPress,true);
 ipa.addEventListener('contextmenu',e=>{if(mobile)e.preventDefault()});
 ipa.addEventListener('click',e=>{
  if(handled===e.target&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
  handled=null;
 },true);
 svg.addEventListener('contextmenu',e=>{
  if(mobile&&e.pointerType!=='mouse'){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 let pendingDeselect=null;
 let pinching=false,distance=0;
 function span(){const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 function inspect(){open('edit');if(selected.size===1&&$('nodeText').offsetWidth)$('nodeText').focus()}
 svg.addEventListener('pointerdown',e=>{
  if(!mobile)return;
  if(current){open();e.stopImmediatePropagation();return}
  if(e.pointerType==='touch'){
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
   svg.setPointerCapture(e.pointerId);
   if(touches.size>1){
    pendingDeselect=null;clearTimeout(hold);lastTap=null;if(gesture)finish();
    pinching=true;distance=span();e.stopImmediatePropagation();return;
   }
  }
  const id=e.target.closest('[data-node]')?.dataset.node;
  if(!id||mode!=='select')return;
  if(multi){
   // Let the editor start its normal group drag. Only a tap removes the node.
   if(selected.has(id)&&e.button===0&&!e.shiftKey){
    pendingDeselect={id,pointer:e.pointerId,x:e.clientX,y:e.clientY};
    return;
   }
   e.stopImmediatePropagation();chooseSelection('node',id,{toggle:true});updateSelectionModeHint();render();sync();return;
  }
  if(lastTap?.id===id&&performance.now()-lastTap.time<320){
   e.stopImmediatePropagation();lastTap=null;inspect();return;
  }
  lastTap={id,time:performance.now(),x:e.clientX,y:e.clientY};
  hold=setTimeout(()=>{if(gesture?.type==='node'){finish();open('edit')}},550);
 },true);
 svg.addEventListener('pointermove',e=>{
  if(!mobile)return;
  if(pendingDeselect?.pointer===e.pointerId){
   if(Math.hypot(e.clientX-pendingDeselect.x,e.clientY-pendingDeselect.y)<8){
    e.stopImmediatePropagation();return;
   }
   pendingDeselect=null;
  }
  if(lastTap&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)>6){clearTimeout(hold);lastTap=null}
  if(!touches.has(e.pointerId))return;
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(!pinching)return;
  e.stopImmediatePropagation();
  if(touches.size!==2)return;
  const [a,b]=touches.values(),next=span();
  if(distance>5&&next>5)zoom(distance/next,point({clientX:(a.x+b.x)/2,clientY:(a.y+b.y)/2}));
  distance=next;
 },true);
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  svg.addEventListener(type,e=>{
   if(pendingDeselect?.pointer===e.pointerId){
    const tap=pendingDeselect;
    pendingDeselect=null;
    if(type==='pointerup'&&mobile&&multi&&gesture?.type==='node'&&!gesture.moved&&
       selected.has(tap.id)&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<8){
     chooseSelection('node',tap.id,{toggle:true});
     updateSelectionModeHint();
    }
   }
   clearTimeout(hold);touches.delete(e.pointerId);if(!touches.size)pinching=false;
   if(mobile)requestAnimationFrame(sync);
  },true);
 }
 const legend=$('diffLegend');
 const holder=legend.parentNode;
 function placeLegend(){(mobile?$('pageTools'):holder).append(legend)}
 apply();
 if(isDemoFrame)startTouchLesson({open,menu,more,link,edit,region,redraw,keys,close:header.querySelector('.mHandle button')});
})();
