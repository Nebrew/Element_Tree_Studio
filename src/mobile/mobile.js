// Adapter for the shared v1.94.2 editor. Keep the original controls for PC mode.
(()=>{
 document.documentElement.dataset.etsMobile="1.12.2p";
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
   if(show&&panel===header)followEdit();
   if(!show)panel.classList.remove('mOpen','mLeaving','mEdit');
  };
 }
 // Keep the editing camera out of state.view, undo, saved projects and exports.
 let previewFrame=0,previewing=false;
 function followEdit(){
  cancelAnimationFrame(previewFrame);
  if(!mobile||current!=='edit'||isDemoFrame){
   if(previewing)svg.setAttribute('viewBox',cameraViewBox(state.view));
   previewing=false;return;
  }
  previewFrame=requestAnimationFrame(()=>{
   const find=(key,id)=>id&&drawing.querySelector('[data-'+key+'="'+CSS.escape(id)+'"]');
   const focus=find('domain-label',domainId)||find('edge',edgeId)||find('enclosure',enclosureId);
   const items=focus?[focus]:Array.from(selected,id=>find('node',id)).filter(Boolean);
   if(previewing)svg.setAttribute('viewBox',cameraViewBox(state.view));
   previewing=false;
   if(!items.length)return;
   const box=svg.getBoundingClientRect(),panel=header.getBoundingClientRect();
   const left=box.left+14,top=box.top+14;
   const right=Math.min(box.right,verticalDock.matches?panel.left:Infinity)-14;
   const bottom=Math.min(box.bottom,verticalDock.matches?Infinity:panel.top)-14;
   if(right<=left||bottom<=top)return;
   const rects=items.map(n=>n.getBoundingClientRect());
   const x=Math.min(...rects.map(r=>r.left)),y=Math.min(...rects.map(r=>r.top));
   const w=Math.max(...rects.map(r=>r.right))-x,h=Math.max(...rects.map(r=>r.bottom))-y;
   if(x>=left&&x+w<=right&&y>=top&&y+h<=bottom)return;
   const zoom=Math.min(1,(right-left)/Math.max(w,1),(bottom-top)/Math.max(h,1));
   const inv=svg.getScreenCTM().inverse();
   const center=new DOMPoint(x+w/2,y+h/2).matrixTransform(inv);
   const goal=new DOMPoint((left+right)/2,(top+bottom)/2).matrixTransform(inv);
   const v=state.view;
   svg.setAttribute('viewBox',cameraViewBox({
    x:center.x-(goal.x-v.x)/zoom,y:center.y-(goal.y-v.y)/zoom,w:v.w/zoom,h:v.h/zoom
   }));
   previewing=true;
  });
 }
 const editResize=new ResizeObserver(followEdit);
 editResize.observe(header);editResize.observe(svg);
 new MutationObserver(followEdit).observe(drawing,{childList:true});
 function open(name=''){
  if(typing)keyboard(false);
  current=current===name?'':name;
  for(const panel of [header,tools,regions]){
   drawer(panel,panels[current]===panel);
   if(!panel.classList.contains('mLeaving'))panel.classList.toggle('mEdit',current==='edit');
   if(panels[current]===panel)panel.scrollTop=0;
  }
  if(!current)document.activeElement?.blur();
  sync();followEdit();
 }
 for(const panel of [header,tools,regions]){
  const handle=document.createElement('div');handle.className='mHandle';
  handle.innerHTML='<strong>ETS Mobile 1.12.2p</strong>';
  const close=button(handle,'✕',()=>open());
  // Do not let a release from a departing panel close its successor.
  onTouchTap(close,()=>{if(panels[current]===panel)open()});panel.prepend(handle);
  let start;
  handle.onpointerdown=e=>{start=e.clientY;if(!e.target.closest('button'))handle.setPointerCapture(e.pointerId)};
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
  const connect=mode==='select';
  $(connect?'connect':'selectMode').click();
  open();
 }
 const arrowTool=button(document.body,'',()=>toggleAnnotation());
 arrowTool.id='mArrow';arrowTool.setAttribute('role','switch');
 function syncArrow(){
  arrowTool.hidden=!mobile||mode!=='connect'||!!current||isDemoFrame;
  arrowTool.setAttribute('aria-checked',String(arrowOn));
  arrowTool.textContent=lang('説明矢印','Arrows')+(arrowOn?' ON':' OFF');
  modes.classList.toggle('annotation',arrowOn);
 }
 const select=button(modes,'',()=>switchMode('pick'));
 const link=button(modes,'',()=>switchMode('link'));
 // A touch drag can suppress the next synthesized click on some browsers.
 // Handle touch release directly, retaining ordinary mouse and keyboard clicks.
 function onTouchTap(b,activate){
  let start=null;
  b.addEventListener('touchstart',e=>{
   start=e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  b.addEventListener('touchcancel',()=>{start=null});
  b.addEventListener('touchend',e=>{
   const down=start;start=null;
   if(!down||!e.cancelable)return;
   e.preventDefault();
   const end=e.changedTouches[0];
   if(!e.touches.length&&down.identifier===end.identifier&&Math.hypot(end.clientX-down.clientX,end.clientY-down.clientY)<12)activate();
  },{passive:false});
 }
 onTouchTap(select,()=>switchMode('pick'));
 onTouchTap(link,()=>switchMode('link'));
 const many=button(actions,'',()=>{multi=!multi;$('selectMode').click();open()});
 select.id='mSelect';link.id='mLink';many.id='mMulti';
 const edit=button(actions,'',()=>open('edit'));
 const copy=button(actions,'⧉',()=>{$('duplicate').click();open()});
 const remove=button(actions,'',()=>{$('remove').click();open()});
 const region=button(actions,'',()=>open('regions'));
 const more=button(actions,'•••',()=>open('tools'));
 remove.id='mRemove';more.id='mTools';menu.id='mFiles';
 function sync(){

  if(mobile&&uiLang==='en'){
   const transparent=$('exportBg').querySelector('[value=transparent]');
   if(transparent.textContent!=='Transparent (theme → black)')transparent.firstChild.data='Transparent (theme → black)';
  }
  if(mode!=='select')multi=false;
  modes.dataset.mode=mode;syncArrow();
  modes.setAttribute('aria-label',lang('操作モード','Mode'));
  for(const [b,jp,en] of helpers){
   b.title=lang(jp,en);b.setAttribute('aria-label',b.title);
  }
  redraw.textContent=lang('再整列','Redraw');redraw.title=$('redraw').textContent;
  const has=selected.size||domainId||edgeId||enclosureId;
  if(mobile&&current==="edit"&&!has){open();return}
  menu.textContent=lang('設定','File');select.textContent=lang('選択','Pick');
  many.textContent=lang('複数','Multi');link.textContent=arrowOn?lang('矢印','Arrow'):lang('接続','Link');syncArrow();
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
 // Keep the editor's numeric fields and change handlers as the source of truth.
 svg.addEventListener('editconnection',()=>{if(mobile&&current!=='edit')open('edit')});
 const sizeFields=[$('nodeSize'),$('regionSize'),$('annotation-weight')];
 const picker=document.createElement('dialog');
 picker.id='mSizePicker';picker.setAttribute('aria-labelledby','mSizeTitle');
 picker.innerHTML='<div class="mSizeHead"><button type="button"></button><strong id="mSizeTitle"></strong><button type="button"></button></div><div class="mSizeBody"><div class="mSizeRail"><div id="mSizeWheel" role="spinbutton" tabindex="0" aria-labelledby="mSizeTitle"></div></div><input id="mSizeNumber" type="number" inputmode="numeric" aria-labelledby="mSizeTitle" hidden><button type="button"></button></div>';
 document.body.append(picker);
 const [cancelSize,saveSize,switchSize]=picker.querySelectorAll('button');
 const wheel=$('mSizeWheel'),number=$('mSizeNumber'),rail=wheel.parentNode;
 let sizing=null;
 function previewSize(value){
  const s=sizing;
  if(!s||s.value===value)return;
  s.value=value;
  wheel.setAttribute('aria-valuenow',value);
  wheel.querySelector('.chosen')?.classList.remove('chosen');
  wheel.children[Math.round((value-s.min)/s.step)]?.classList.add('chosen');
  // Restore the live model before any autosave, undo or export can run.
  const before=s.targets.map(t=>t[s.prop]);
  try{
   s.targets.forEach(t=>t[s.prop]=value);
   domainRectCache=null;renderDiagram();
  }finally{
   s.targets.forEach((t,i)=>t[s.prop]=before[i]);
   domainRectCache=null;
  }
 }
 function readWheel(){
  const s=sizing;
  if(!s||rail.hidden||!wheel.clientHeight)return;
  const i=Math.round(wheel.scrollTop/wheel.firstElementChild.offsetHeight);
  previewSize(Math.max(s.min,Math.min(s.max,+(s.min+i*s.step).toFixed(1))));
 }
 function alignWheel(){
  if(sizing&&!rail.hidden)wheel.scrollTop=Math.round((sizing.value-sizing.min)/sizing.step)*wheel.firstElementChild.offsetHeight;
 }
 function finishSize(commit=false){
  const s=sizing;
  if(!s)return;
  if(commit){
   if(!number.hidden&&!number.reportValidity())return;
   readWheel();
  }
  sizing=null;picker.close();root.classList.remove('mSizing');
  if(commit&&s.targets.some(t=>t[s.prop]!==s.value)){
   s.field.value=s.value;
   s.field.dispatchEvent(new Event('change',{bubbles:true}));
  }else renderDiagram();
 }
 function showSizes(field){
  const weight=field.id==='annotation-weight',region=field.id==='regionSize';
  const targets=weight?[edge()].filter(Boolean):region?[currentDomain()].filter(Boolean):selectedNodes();
  if(!targets.length||sizing)return;
  const min=+field.min,max=+field.max;
  sizing={field,targets,min,max,step:weight ? 0.1 : 1,prop:weight?'weight':region?'fontSize':'size'};
  $('mSizeTitle').textContent=weight?lang('矢印の太さ','Arrow width'):region?lang('領域名の文字サイズ','Label size'):lang('文字サイズ','Node size');
  cancelSize.textContent=lang('キャンセル','Cancel');
  saveSize.textContent=lang('決定','Done');
  switchSize.textContent=lang('数値入力','Type size');
  number.hidden=true;rail.hidden=false;
  Object.assign(number,{min,max,step:sizing.step,required:true});
  wheel.setAttribute('aria-valuemin',min);wheel.setAttribute('aria-valuemax',max);
  wheel.replaceChildren();
  for(let i=0;i<=Math.round((max-min)/sizing.step);i++){
   const n=+(min+i*sizing.step).toFixed(1);
   const row=document.createElement('div');row.textContent=n;row.setAttribute('aria-hidden','true');
   row.onclick=()=>{previewSize(n);alignWheel()};wheel.append(row);
  }
  root.classList.add('mSizing');picker.showModal();
  previewSize(Math.max(min,Math.min(max,weight?+field.value:Math.round(+field.value))));
  alignWheel();wheel.focus({preventScroll:true});
 }
 wheel.onscroll=readWheel;
 wheel.onkeydown=e=>{
  const s=sizing;
  const n={ArrowDown:+(s.value+s.step).toFixed(1),ArrowUp:+(s.value-s.step).toFixed(1),Home:s.min,End:s.max}[e.key];
  if(n!==undefined){e.preventDefault();previewSize(Math.min(s.max,Math.max(s.min,n)));alignWheel()}
 };
 switchSize.onclick=()=>{
  if(number.hidden){
   readWheel();number.value=sizing.value;rail.hidden=true;number.hidden=false;
   switchSize.textContent=lang('ホイール','Wheel');number.focus();number.select();
  }else{
   number.hidden=true;rail.hidden=false;alignWheel();wheel.focus();
   switchSize.textContent=lang('数値入力','Type size');
  }
 };
 number.oninput=()=>{if(number.validity.valid)previewSize(+number.value)};
 cancelSize.onclick=()=>finishSize();saveSize.onclick=()=>finishSize(true);
 picker.oncancel=e=>{e.preventDefault();finishSize()};
 picker.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();finishSize(true)}};
 picker.onclick=e=>{if(e.target===picker&&e.clientY<picker.getBoundingClientRect().top)finishSize()};
 for(const field of sizeFields){
  field.addEventListener('click',()=>{if(mobile)showSizes(field)});
  field.addEventListener('keydown',e=>{if(mobile&&['Enter',' '].includes(e.key)){e.stopImmediatePropagation();e.preventDefault();showSizes(field)}},true);
 }
 window.addEventListener('pagehide',()=>finishSize());
 function apply(){
  finishSize();cancelBlank();quick.close();retry.close();
  mobile=isDemoFrame||(override??narrow.matches);
  if(mobile){workspace.classList.remove('hideLeft','hideRight');syncPanels()}
  for(const field of sizeFields)field.readOnly=mobile;
  keyboard(false);
  root.classList.toggle('etsPhone',mobile);syncArrow();if(!isDemoFrame)view.textContent=mobile?'PC':'Mobile';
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
 // A touch released above the new drawer must not activate its controls.
 let heldTouch=false;
 // Rendering may detach the original touch target before touchend reaches
 // the SVG. Reject the compatibility click on the newly exposed drawer.
 window.addEventListener('pointerdown',()=>{heldTouch=false},true);
 window.addEventListener('pointercancel',()=>{heldTouch=false},true);
 window.addEventListener('click',e=>{
  if(!heldTouch||!e.isTrusted||!e.detail||
     !(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents))return;
  heldTouch=false;
  e.preventDefault();e.stopImmediatePropagation();
 },true);
 svg.addEventListener('touchend',e=>{
  if(heldTouch&&e.cancelable)e.preventDefault();
  heldTouch=false;
 },{passive:false,capture:true});
 svg.addEventListener('touchcancel',()=>{heldTouch=false},true);
 let pendingDeselect=null;
 let pinching=false,distance=0;
 const HOLD_MS=550,DOUBLE_TAP_MS=320;
 function cancelCanvasPress(){
  clearTimeout(hold);lastTap=null;
 }
 function scheduleEdit(e,id,prepare){
  cancelCanvasPress();
  const press=lastTap={id,time:performance.now(),x:e.clientX,y:e.clientY,pointer:e.pointerId};
  hold=setTimeout(()=>{
   if(lastTap!==press||!mobile||current||mode!=='select'||pinching)return;
   cancelCanvasPress();
   if(!prepare())return;
   cancelLabelDrag();
   heldTouch=e.pointerType==='touch';
   open('edit');
  },HOLD_MS);
 }
 // Handles are lifted outside data-edge for hit testing. Arm before the
 // shared SVG drag handler captures the pointer and stops propagation.
 window.addEventListener('pointerdown',e=>{
  if(!mobile||!svg.contains(e.target)||e.pointerType!=='touch')return;
  if(!e.isPrimary){cancelCanvasPress();return}
  if(!e.target.closest('[data-arrow-handle]'))return;
  if(current){open();e.preventDefault();e.stopImmediatePropagation();return}
  const item=edge();
  if(item?.kind!=='arrow'||mode!=='select')return;
  scheduleEdit(e,null,()=>{
   if(arrowDrag?.pointer!==e.pointerId||edge()!==item)return false;
   endArrowDrag();
   return true;
  });
 },true);
 // Delay the blank-canvas tap until release. A hold must not clear the
 // selection: image export may be limited to the selected objects.
 const quick=document.createElement('dialog');
 quick.id='mFileMenu';quick.setAttribute('aria-labelledby','mFileTitle');
 quick.innerHTML='<strong id="mFileTitle"></strong>';
 document.body.append(quick);
 const commands=[
  ['load','JSONを読み込む','Open JSON'],
  ['save','JSONで保存','Save JSON'],
  ['png','PNGで保存','Export PNG'],
  ['svgExport','SVGで保存','Export SVG']
 ];
 const retry=document.createElement('dialog');
 retry.id='mSvgRetry';retry.setAttribute('aria-labelledby','mSvgMessage');
 const message=document.createElement('p');message.id='mSvgMessage';retry.append(message);
 document.body.append(retry);
 const asText=button(retry,'',()=>{
  retry.close();
  // exportSVG snapshots the option synchronously. Do not persist this override.
  const field=$('exportPaths'),previous=field.checked;
  try{field.checked=false;exportSVG()}finally{field.checked=previous}
 });
 const options=button(retry,'',()=>{
  retry.close();if(current!=='files')open('files');
  $('pngTab').click();$('svgOptions').open=true;
  requestAnimationFrame(()=>$('exportPaths').scrollIntoView({block:'center'}));
 });
 const back=button(retry,'',()=>retry.close());
 async function quickSVG(){
  if(svgExportRunning)return;
  const page=state,outline=$('exportPaths').checked;
  const job=exportSVG();
  if(!outline||!svgExportRunning)return;
  await job;
  if(!mobile||page!==state||document.querySelector('dialog[open]'))return;
  if(!$('outlineStatus').textContent.endsWith(tr(' フォントを選ぶか、パス化をオフにして再試行してください。')))return;
  message.textContent=lang('文字をパス化できませんでした。文字のまま保存すると、閲覧環境によって字体が変わることがあります。','Could not outline text. If saved as text, fonts may vary on other devices.');
  asText.textContent=lang('今回だけ文字のまま保存','Save as text this time');
  options.textContent=lang('画像出力設定を開く','Image settings');
  back.textContent=lang('キャンセル','Cancel');
  retry.showModal();
 }
 const actionsById=commands.map(([id])=>{
  const item=button(quick,'',()=>{quick.close();if(id==='svgExport')quickSVG();else $(id).click()});
  item.dataset.command=id;return item;
 });
 const dismiss=button(quick,'',()=>quick.close());
 quick.onclick=e=>{
  if(e.target!==quick)return;
  const b=quick.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)quick.close();
 };
 quick.onkeydown=e=>e.stopPropagation();
 let blank=null;
 function cancelBlank(){
  if(blank)clearTimeout(blank.timer);
  blank=null;
 }
 function startBlank(e){
  cancelCanvasPress();cancelBlank();
  stopFollowAnimation(true);
  const press=blank={pointer:e.pointerId,x:e.clientX,y:e.clientY,mode};
  press.timer=setTimeout(()=>{
   if(blank!==press)return;
   cancelBlank();
   if(!mobile||current||mode!==press.mode||gesture||pinching||touches.size!==1||
      document.hidden||document.querySelector('dialog[open]'))return;
   heldTouch=true;
   $('mFileTitle').textContent=lang('読み込み・保存','Open & save');
   commands.forEach(([id,jp,en],i)=>{
    actionsById[i].textContent=lang(jp,en);
    actionsById[i].disabled=$(id).disabled;
   });
   dismiss.textContent=lang('キャンセル','Cancel');
   quick.showModal();
  },HOLD_MS);
 }
 function resolveBlank(drag){
  const press=blank;
  cancelBlank();
  if(!mobile||current||pinching||gesture||mode!==press.mode)return;
  if(mode==='select'){
   if(drag)gesture={type:'pan',p:point({clientX:press.x,clientY:press.y}),client:{x:press.x,y:press.y},start:{view:{...state.view}},moved:false};
   chooseSelection('node');updateSelectionModeHint();
  }else source=null;
  render();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelBlank()});
 window.addEventListener('pagehide',()=>{cancelBlank();quick.close()});
 function resetTouches(){
  cancelBlank();
  cancelCanvasPress();pendingDeselect=null;heldTouch=false;touches.clear();pinching=false;
 }
 window.addEventListener('blur',resetTouches);
 function span(){const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}

 svg.addEventListener('pointerdown',e=>{
  if(!mobile)return;
  if(current){open();e.stopImmediatePropagation();return}
  if(e.pointerType==='touch'){
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
   svg.setPointerCapture(e.pointerId);
   if(touches.size>1){
    cancelBlank();pendingDeselect=null;cancelCanvasPress();if(gesture)finish();
    pinching=true;distance=span();e.stopImmediatePropagation();return;
   }
  }
  const id=e.target.closest('[data-node]')?.dataset.node;
  if(!isDemoFrame&&e.pointerType==='touch'&&e.isPrimary&&e.button===0&&!e.shiftKey&&
     !gesture&&!pinching&&!enclosureTargetEditingId&&!id&&
     !e.target.closest('[data-edge],[data-domain-label],[data-enclosure]')){
   startBlank(e);e.stopImmediatePropagation();return;
  }
  if(mode==='connect'&&!id&&e.button===0&&e.isPrimary){
   const hit=e.target.closest('[data-edge],[data-domain-label]');
   if(hit){
    multi=false;cancelCanvasPress();cancelBlank();
    if(e.pointerType==='touch')heldTouch=true;
    // Shared editor selects the hit and emits editconnection.
   }
  }
  if(mode!=='select'||e.button!==0)return;
  if(!id){
   const region=e.target.closest('[data-domain-label]')?.dataset.domainLabel;
   const line=e.target.closest('[data-edge]')?.dataset.edge;
   if(!region&&!line){cancelCanvasPress();return}
   scheduleEdit(e,null,()=>{
    if(gesture)return false;
    if(!region)return edgeId===line;
    if(!state.domains.some(d=>d.id===region)||domainId&&domainId!==region)return false;
    if(!domainId){chooseSelection('region',region);updateSelectionModeHint();render()}
    return true;
   });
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
  if(lastTap?.id===id&&performance.now()-lastTap.time<DOUBLE_TAP_MS){
   e.stopImmediatePropagation();cancelCanvasPress();
   chooseSelection('node',id);setPositionLock();render();
   notify(node(id).locked?lang('位置を固定しました','Position locked'):lang('位置固定を解除しました','Position unlocked'));
   return;
  }
  scheduleEdit(e,id,()=>{
   if(!selected.has(id))return false;
   if(gesture?.type==='node')finish();
   return true;
  });
 },true);
 svg.addEventListener('pointermove',e=>{
  if(!mobile)return;
  if(blank?.pointer===e.pointerId&&Math.hypot(e.clientX-blank.x,e.clientY-blank.y)>LABEL_DRAG_THRESHOLD)resolveBlank(true);
  if(pendingDeselect?.pointer===e.pointerId){
   if(Math.hypot(e.clientX-pendingDeselect.x,e.clientY-pendingDeselect.y)<8){
    e.stopImmediatePropagation();return;
   }
   pendingDeselect=null;
  }
  if(lastTap?.pointer===e.pointerId&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)>LABEL_DRAG_THRESHOLD)cancelCanvasPress();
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
   if(blank?.pointer===e.pointerId){
    if(type==='pointerup')resolveBlank(false);
    else cancelBlank();
   }
   if(pendingDeselect?.pointer===e.pointerId){
    const tap=pendingDeselect;
    pendingDeselect=null;
    if(type==='pointerup'&&mobile&&multi&&gesture?.type==='node'&&!gesture.moved&&
       selected.has(tap.id)&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<8){
     chooseSelection('node',tap.id,{toggle:true});
     updateSelectionModeHint();
    }
   }
   if(lastTap?.pointer===e.pointerId){
    clearTimeout(hold);
    // Keep only a completed node tap for double-tap recognition.
    if(type==='pointercancel'||!lastTap.id)lastTap=null;
   }
   touches.delete(e.pointerId);if(!touches.size)pinching=false;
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
