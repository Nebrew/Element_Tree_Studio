// Adapter for the shared v1.85 editor. Keep the original controls for PC mode.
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
 const motion=matchMedia('(prefers-reduced-motion: no-preference)');
 const verticalDock=matchMedia('(orientation:landscape) and (max-height:550px)');
 const slides=new Map();
 function drawer(panel,show){
  const wasOpen=panel.classList.contains('mOpen')&&!panel.classList.contains('mLeaving');
  slides.get(panel)?.cancel();slides.delete(panel);
  panel.classList.remove('mLeaving');
  if(!mobile||!motion.matches||show===wasOpen||!panel.animate){
   panel.classList.toggle('mOpen',show);return;
  }
  panel.classList.add('mOpen');
  panel.classList.toggle('mLeaving',!show);
  const off={translate:verticalDock.matches?'100% 0':'0 100%',opacity:0};
  const visible={translate:'0 0',opacity:1};
  const anim=panel.animate(show?[off,visible]:[visible,off],{duration:180,easing:'ease-out'});
  slides.set(panel,anim);
  anim.onfinish=()=>{
   if(slides.get(panel)!==anim)return;
   slides.delete(panel);
   if(!show)panel.classList.remove('mOpen','mLeaving','mEdit');
  };
 }
 function open(name=''){
  if(typing)keyboard(false);
  current=current===name?'':name;
  for(const panel of [header,tools,regions]){
   drawer(panel,panels[current]===panel);
   if(!panel.classList.contains('mLeaving'))panel.classList.toggle('mEdit',current==='edit');
   if(panels[current]===panel)panel.scrollTop=0;
  }
  if(!current)document.activeElement?.blur();
  sync();
 }
 for(const panel of [header,tools,regions]){
  const handle=document.createElement('div');handle.className='mHandle';
  handle.innerHTML='<strong>ETS Mobile 1.5.2</strong>';
  button(handle,'✕',()=>open());panel.prepend(handle);
  let start;
  handle.onpointerdown=e=>{start=e.clientY;handle.setPointerCapture(e.pointerId)};
  handle.onpointerup=e=>{if(e.clientY-start>42||e.target===handle)open()};
 }
 const bar=document.querySelector('.bar');
 const handle=header.querySelector('.mHandle');
 new ResizeObserver(()=>requestAnimationFrame(()=>header.style.setProperty('--mobile-handle',handle.offsetHeight+'px'))).observe(handle);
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
 const modes=document.createElement('div');
 modes.id='mModes';modes.setAttribute('role','group');actions.append(modes);
 function switchMode(side){
  multi=false;
  const connect=mode==='select'||(mode==='arrow'&&side==='link');
  $(connect?'connect':'selectMode').click();
  open();
 }
 const select=button(modes,'',()=>switchMode('pick'));
 const link=button(modes,'',()=>switchMode('link'));
 const many=button(actions,'',()=>{multi=!multi;$('selectMode').click();open()});
 select.id='mSelect';link.id='mLink';many.id='mMulti';
 const edit=button(actions,'',()=>open('edit'));
 const copy=button(actions,'⧉',()=>{$('duplicate').click();open()});
 const remove=button(actions,'',()=>{$('remove').click();open()});
 const region=button(actions,'',()=>open('regions'));
 const more=button(actions,'•••',()=>open('tools'));
 remove.id='mRemove';more.id='mTools';menu.id='mFiles';
 // SVG guides are editor-only. Measure in diagram units before mounting the SVG.
 const originalBadge=drawTransparentGuideBadge;
 const ruler=document.createElement('canvas').getContext('2d');
 drawTransparentGuideBadge=function(group,x,y){
  originalBadge(group,x,y);
  const badge=group.lastElementChild,[rect,text]=badge.children;
  ruler.font='bold 11px Arial, sans-serif';
  const width=Math.max(38,Math.ceil(ruler.measureText(text.textContent).width)+14);
  let cx=x,scale=1;
  const item=state.edges.find(e=>e.id===group.dataset.edge);
  if(item&&isTriangle(item)){
   const {apex,left,right}=triangleGeometry(item);
   const height=left.y-apex.y;
   // Check both ends of the badge, including skewed and inverted triangles.
   const fits=k=>height&&[y-10*k-3,y+10*k+3].every(py=>{
    const t=(py-apex.y)/height;
    return t>0&&t<1&&cx-width*k/2-3>apex.x+t*(left.x-apex.x)&&
      cx+width*k/2+3<apex.x+t*(right.x-apex.x);
   });
   if(!fits(1)){
    const lo=Math.min(apex.x,left.x),hi=Math.max(apex.x,right.x);
    const v=state.view;
    const onRight=hi+width+10<=v.x+v.w;
    if(!onRight&&lo-width-10<v.x){
     // At high zoom both outside margins can be narrower than the guide.
     while(scale>.46&&!fits(scale))scale-=.05;
     if(!fits(scale)){
      const ink=rect.getAttribute('stroke');
      badge.replaceChildren(el('title',{},text.textContent),
       el('circle',{r:8,fill:rect.getAttribute('fill'),stroke:ink}),
       el('path',{d:'M-6 0Q0 -8 6 0Q0 8 -6 0M-5 -5L5 5',fill:'none',stroke:ink,'stroke-width':1.5}));
      badge.setAttribute('transform','translate('+x+' '+y+')');
      return;
     }
    }else{
     cx=onRight?hi+width/2+7:lo-width/2-7;
     const start=apex.x+2*((onRight?right:left).x-apex.x)/3;
     badge.prepend(el('line',{x1:start,y1:y,x2:cx,y2:y,stroke:rect.getAttribute('stroke'),'stroke-width':1}));
    }
   }
  }
  if(!item||!isTriangle(item)){
   const v=state.view;
   if(cx>=v.x&&cx<=v.x+v.w)cx=Math.max(v.x+width/2+2,Math.min(cx,v.x+v.w-width/2-2));
  }
  if(scale<1)badge.setAttribute('transform','translate('+x+' '+y+') scale('+scale+') translate('+(-x)+' '+(-y)+')');
  rect.setAttribute('width',width);rect.setAttribute('x',cx-width/2);
  text.setAttribute('x',cx);
 };
 // Keep the editor's validation and history as the single source of truth.
 const shapeSwitch=document.createElement('div');
 shapeSwitch.id='mShape';shapeSwitch.setAttribute('role','group');
 $('edgeShape').after(shapeSwitch);
 function flipShape(){
  const item=edge();
  if(!item||item.kind==='arrow')return;
  $('edgeShape').value=isTriangle(item)?'line':'triangle';
  $('edgeShape').dispatchEvent(new Event('change',{bubbles:true}));
  syncShape();
 }
 const straight=button(shapeSwitch,'',flipShape),collapsed=button(shapeSwitch,'',flipShape);
 function syncShape(){
  const item=edge(),triangle=!!item&&isTriangle(item);
  shapeSwitch.setAttribute('aria-label',$('edgeShapeEditor').querySelector('label').textContent);
  shapeSwitch.dataset.shape=triangle?'triangle':'line';
  straight.textContent=lang('直線','Line');collapsed.textContent=lang('省略構造','Collapsed');
  straight.setAttribute('aria-pressed',!triangle);collapsed.setAttribute('aria-pressed',triangle);
 }
 function sync(){
  syncShape();
  if(mobile&&uiLang==='en'){
   const transparent=$('exportBg').querySelector('[value=transparent]');
   if(transparent.textContent!=='Transparent (theme → black)')transparent.firstChild.data='Transparent (theme → black)';
  }
  if(mode!=='select')multi=false;
  modes.dataset.mode=mode;
  modes.setAttribute('aria-label',lang('操作モード','Mode'));
  for(const [b,jp,en] of helpers){
   b.title=lang(jp,en);b.setAttribute('aria-label',b.title);
  }
  redraw.textContent=lang('再整列','Redraw');redraw.title=$('redraw').textContent;
  const has=selected.size||domainId||edgeId||enclosureId;
  if(mobile&&current==="edit"&&!has){open();return}
  menu.textContent=lang('設定','File');select.textContent=lang('選択','Pick');
  many.textContent=lang('複数','Multi');link.textContent=lang('接続','Link');
  edit.textContent=lang('編集','Edit');remove.textContent=lang('削除','Del');
  region.textContent=lang('領域','Area');copy.title=lang('複製','Copy');more.title=lang('操作','Tools');
  edit.hidden=!has;remove.hidden=!has||!!domainId;copy.hidden=!selected.size||!!edgeId||!!domainId;

  for(const [b,on] of [[many,multi],[select,mode==='select'],[link,mode==='connect'],[menu,current==='files'],[edit,current==='edit'],[region,current==='regions'],[more,current==='tools']])b.setAttribute('aria-pressed',!!on);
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
 new ResizeObserver(()=>requestAnimationFrame(()=>root.style.setProperty('--dockHeight',dock.offsetHeight+'px'))).observe(dock);
 new MutationObserver(sync).observe($('statusBar'),{childList:true,subtree:true,characterData:true});
 function apply(){
  mobile=isDemoFrame||(override??narrow.matches);
  if(mobile){workspace.classList.remove('hideLeft','hideRight');syncPanels()}
  keyboard(false);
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
  if(mode!=='select'||e.button!==0)return;
  if(!id){
   const region=e.target.closest('[data-domain-label]')?.dataset.domainLabel;
   const line=e.target.closest('[data-edge]')?.dataset.edge;
   lastTap=null;
   if(!region&&!line)return;
   // Keep tap selection in the editor. A second tap on a label deselects it,
   // so restore the held label only after the long press has been recognized.
   const press=lastTap={x:e.clientX,y:e.clientY};
   hold=setTimeout(()=>{
    if(lastTap!==press||!mobile||current||mode!=='select'||pinching||gesture)return;
    lastTap=null;
    if(region){
     if(!state.domains.some(d=>d.id===region)||domainId&&domainId!==region)return;
     if(!domainId){chooseSelection('region',region);updateSelectionModeHint();render()}
    }else if(edgeId!==line)return;
    open('edit');
   },550);
   return;
  }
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
 // Keep the native selection API available without summoning the device IME.
 const field=$('ipaInput'),pad=document.createElement('div');
 pad.id='mIPA';field.after(pad);
 let typing=false;
 // Some browsers hide the caret on a readonly textarea. Mirror line wrapping
 // in a clipped layer so taps and the arrow buttons share a visible position.
 const mirror=document.createElement('div'),caret=document.createElement('span');
 mirror.id='mCaret';mirror.setAttribute('aria-hidden','true');
 field.after(mirror);
 function markPosition(){
  mirror.hidden=!mobile||typing||!field.offsetWidth||field.selectionStart!==field.selectionEnd||!field.value;
  if(mirror.hidden)return;
  const at=field.selectionStart,css=getComputedStyle(field);
  Object.assign(mirror.style,{font:css.font,lineHeight:css.lineHeight,letterSpacing:css.letterSpacing,
   padding:css.padding,top:(field.offsetTop+field.clientTop)+'px',left:(field.offsetLeft+field.clientLeft)+'px',
   width:field.clientWidth+'px',height:field.clientHeight+'px'});
  mirror.replaceChildren(field.value.slice(0,at),caret,field.value.slice(at)||'\u200b');
  mirror.scrollTop=field.scrollTop;
 }
 for(const type of ['focus','input','selectionchange','click','scroll','select'])field.addEventListener(type,markPosition);
 new ResizeObserver(()=>requestAnimationFrame(markPosition)).observe(field);

 function keyboard(on){
  const start=field.selectionStart,end=field.selectionEnd;
  // Refocus even after a tap on the readonly field: an existing focus
  // does not request a keyboard when inputMode changes.
  typing=false;
  if(document.activeElement===field)field.blur();
  typing=on;
  field.readOnly=mobile&&!typing;
  field.inputMode=field.readOnly?'none':'text';
  toggle.setAttribute('aria-pressed',String(typing));
  if(on){
   field.focus({preventScroll:true});
   if(document.activeElement!==field){keyboard(false);return}
  }
  field.setSelectionRange(start,end);markPosition();
 }
 const helpers=[];
 function helper(id,label,jp,en,fn){
  const b=button(pad,label,fn);
  b.id=id;b.type='button';b.setAttribute('aria-controls','ipaInput');
  b.onmousedown=e=>e.preventDefault();
  helpers.push([b,jp,en]);return b;
 }
 // Selection offsets count UTF-16 units. Move by code point so a combining
 // mark can be removed separately without splitting a supplementary letter.
 function change(action){
  const a=field.selectionStart,b=field.selectionEnd,s=field.value;
  const left=Math.max(0,a-(a>1&&s.codePointAt(a-2)>65535?2:1));
  const right=b+(s.codePointAt(b)>65535?2:b<s.length?1:0);
  field.focus({preventScroll:true});
  if(action==='left'||action==='right'){
   const at=action==='left'?(a===b?left:a):(a===b?right:b);
   field.setSelectionRange(at,at);markPosition();
  }else{
   const del=action==='delete';
   if(del&&!b)return;
   field.setRangeText(del?'':' ',del&&a===b?left:a,b,'end');
   field.dispatchEvent(new Event('input',{bubbles:true}));
  }
 }
 helper('mLeft','←','左へ','Move left',()=>change('left'));
 helper('mRight','→','右へ','Move right',()=>change('right'));
 helper('mSpace','␣','スペース','Space',()=>change('space'));
 helper('mDelete','⌫','直前の文字を削除','Backspace',()=>change('delete'));
 const toggle=helper('mKeyboard','⌨','端末キーボード','Device keyboard',()=>{
  keyboard(!(typing&&document.activeElement===field));
 });
 // Keep focus until click so the tap can distinguish closing from reopening.
 toggle.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)e.preventDefault()});
 field.addEventListener('blur',()=>{if(typing)keyboard(false)});
 // Some device keyboards dismiss without blurring. Watch the top-level
 // viewport (the embedded editor's own viewport may not shrink).
 const viewport=parent.visualViewport;
 let fullHeight=viewport?.height,shrunk=false;
 viewport?.addEventListener('resize',()=>{
  if(viewport.scale!==1)return;
  if(!typing){fullHeight=viewport.height;shrunk=false;return}
  if(fullHeight-viewport.height>120)shrunk=true;
  else if(shrunk&&viewport.height>=fullHeight-50){
   shrunk=false;keyboard(false);
  }
 });
 new MutationObserver(()=>{
  if(typing&&$('ipaPanel').hidden)keyboard(false);
 }).observe($('ipaPanel'),{attributes:true,attributeFilter:['hidden']});
 const legend=$('diffLegend');
 const holder=legend.parentNode;
 function placeLegend(){(mobile?$('pageTools'):holder).append(legend)}
 apply();
 if(isDemoFrame)startTouchLesson({open,menu,more,link,select,edit,region,redraw,keys,close:header.querySelector('.mHandle button')});
})();
