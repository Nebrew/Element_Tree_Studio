
// Shared style values are copied on demand. Never link page data or presets.
const styleFields=['elementFont','labelCenter','headStyle','bars','nodeGap','tierGap'];
const presetStore='ets.stylePresets.v1';
function styleValues(data){
 return Object.fromEntries(styleFields.map(k=>[k,data[k]]));
}
function readPresets(){
 const rows=JSON.parse(localStorage.getItem(presetStore)||'[]');
 if(!Array.isArray(rows))throw Error();
 return rows.map(({name,style})=>{
  if(typeof name!=='string'||!name.trim())throw Error();
  const data=validate({...fresh(),...styleValues(style)});
  return {name,style:styleValues(data)};
 });
}
function styleText(){
 $('applyStyles').textContent=L('他のページに設定を適用…','Apply to other pages…');
 $('presets').textContent=L('スタイルプリセット…','Style presets…');
}
function styleEditor(presets){
 stash();
 modal(presets?L('スタイルプリセット','Style presets'):L('他のページに設定を適用','Apply settings to other pages'));
 const group=title=>{
  const box=part(dialog,'fieldset','','styleBox');
  part(box,'legend',title);return box;
 };
 let source=styleValues(state),picker,items=[],notice;
 if(presets){
  const storeBox=group(L('このブラウザに保存','Saved in this browser'));
  const row=part(storeBox,'div','','pRow');
  picker=part(row,'select','','grow');
  function fail(){
   alert(L('プリセットを読み書きできません。ブラウザの保存設定を確認してください。','Cannot access presets. Check browser storage.'));
  }
  try{items=readPresets()}catch{fail();dialog.close();return}
  function persist(next,index){
   try{localStorage.setItem(presetStore,JSON.stringify(next))}catch{fail();return}
   items=next;refresh(index);
  }
  btn(row,L('現在の設定を保存','Save current style'),()=>{
   const name=prompt(L('プリセット名','Preset name'),current.name)?.trim();
   if(!name)return;
   const next=items.slice(),idx=next.findIndex(x=>x.name===name);
   if(idx!==-1&&!confirm(L('同名の設定を上書きしますか？','Overwrite this preset?')))return;
   const i=idx<0?next.length:idx;
   next[i]={name,style:styleValues(state)};persist(next,i);
  });
  const removePreset=btn(row,L('削除','Delete'),()=>{
   const i=picker.selectedIndex;
   if(i<0||!confirm(L('削除しますか？ ','Delete? ')+items[i].name))return;
   persist(items.filter((_,j)=>j!==i),0);
  });
  function refresh(index){
   picker.replaceChildren(...items.map(item=>new Option(item.name)));
   picker.selectedIndex=index;picker.disabled=removePreset.disabled=!items.length;
   picker.onchange();
  }
  picker.onchange=()=>{
   source=items[picker.selectedIndex]?.style;
   preview();update();
  };
  picker.reload=()=>refresh(0);
 }
 const summary=part(dialog,'p','','stylePreview');
 function preview(){
  summary.textContent=source?[source.elementFont,source.labelCenter==='body'?L('本文','Body'):L('ラベル全体','Full label'),
   ({bold:L('太字','Bold'),underline:L('下線','Underline'),both:L('太字＋下線','Bold + underline')})[source.headStyle],
   L('縦棒 ','Bars ')+(source.bars?'ON':'OFF'),L('横 ','Horizontal ')+source.nodeGap+' px',L('階層 ','Tier ')+source.tierGap+' px'].join('  ·  '):
   L('現在の設定を保存すると、ここから呼び出せます。','Save the current style to reuse it here.');
 }
 const fields=group(L('適用する項目','Settings to copy'));
 const grid=part(fields,'div','','styleGrid');
 const choices={};
 for(const [k,ja,en] of [
  ['elementFont','図の標準フォント','Default font'],['labelCenter','ノードラベルの中央基準','Label centering'],
  ['headStyle','主要部の表示方法','Head style'],['bars','縦棒の表示','Element bars'],
  ['nodeGap','横の標準間隔','Horizontal spacing'],['tierGap','階層間隔（縦位置を再計算）','Tier gap (reposition vertically)']
 ]){
  choices[k]=check(grid,L(ja,en),!k.endsWith('Gap'));choices[k].dataset.styleKey=k;
 }
 const reset=check(fields,L('ノード・領域の個別フォントを解除して標準に統一','Reset node and domain font overrides'),false);
 reset.dataset.styleKey='reset';
 choices.elementFont.onchange=()=>{
  reset.disabled=!choices.elementFont.checked;if(reset.disabled)reset.checked=false;
 };
 const targets=group(L('適用先','Destination'));
 const eligible=pages.filter(p=>presets||p!==current);
 const all=check(targets,presets?L('全ページ','All pages'):L('現在以外の全ページ','All other pages'),!presets);
 const list=part(targets,'div','','styleList');
 const checks=eligible.map(p=>check(list,(pages.indexOf(p)+1)+'  '+p.name+(p===current?L('（現在）',' (current)'):''),!presets||p===current));
 all.onchange=()=>checks.forEach(c=>c.checked=all.checked);
 notice=part(dialog,'small',eligible.length?L('変更はページごとに元に戻せます。タイトル・メモは変わりません。','Undo per page. Titles and notes stay unchanged.'):L('先にページを追加してください。','Add another page first.'));
 const actions=part(dialog,'div','','pRow');
 btn(actions,L('キャンセル','Cancel'),()=>dialog.close());
 const apply=btn(actions,'',()=>{
  const selected=eligible.filter((_,i)=>checks[i].checked);
  const keys=styleFields.filter(k=>choices[k].checked);
  if((reset.checked||choices.tierGap.checked)&&!confirm(L('個別フォントの解除または縦位置の再計算を含みます。続けますか？','Font overrides or vertical positions may change. Continue?')))return;
  try{
   const count=copyStyles(source,keys,reset.checked,selected);
   dialog.close();notify(count+L('ページを変更しました',' page(s) updated'));
  }catch(e){alert(e.message)}
 });
 apply.className='primary';
 function update(){
  const count=checks.filter(c=>c.checked).length;
  all.checked=count>0&&count===checks.length;all.indeterminate=count>0&&!all.checked;
  apply.textContent=L(count+'ページに適用','Apply to '+count+' page(s)');
  apply.disabled=!source||!count||!Object.values(choices).some(c=>c.checked);
 }
 fields.onchange=targets.onchange=update;
 if(picker)picker.reload();else{preview();update()}
}
function copyStyles(source,keys,reset,selected){
 stash();
 const original=state,changes=[];
 // Prepare every destination before committing anything. Reuse normal layout math.
 try{
  for(const p of selected){
   state=clone(p.data);domainRectCache=null;
   for(const k of keys){
    if(state[k]===source[k])continue;
    if(k==='tierGap')applyGapValue(k,source[k]);else state[k]=source[k];
   }
   if(reset&&keys.includes('elementFont')){
    for(const n of state.nodes)n.font='inherit';
    for(const d of state.domains)delete d.font;
   }
   if(signature(state)===signature(p.data))continue;
   updateFollowingEnclosures();validate(state);
   changes.push([p,state]);
  }
 }finally{state=original;domainRectCache=null}
 for(const [p,data] of changes){
  p.undo.push(p.data);p.redo=[];p.data=data;p.dirty=signature(data)!==baseline.get(p.id);
 }
 state=current.data;undoStack=current.undo;redoStack=current.redo;
 trimHistory();sync();refreshPrevious();scheduleAutoSave();
 return changes.length;
}
$('applyStyles').onclick=()=>styleEditor(false);
$('presets').onclick=()=>styleEditor(true);
$('styleScroll').onscroll=()=> $('filePanel').classList.toggle('scrolled',$('styleScroll').scrollTop>0);
styleText();

// A vertical series shares one horizontal coordinate, but not a tier.
function mirrorSelection(){
 const ns=selectedNodes();
 if(ns.length<2||gesture)return;
 if(ns.some(n=>n.locked))return notify(L('固定されたノードが含まれるため左右反転できません','Unlock selected nodes before flipping.'));
 const xs=ns.map(n=>n.x),left=Math.min(...xs),right=Math.max(...xs);
 if(left===right)return notify(L('選択したノードは同じ横位置にあります','All selected nodes have the same horizontal position.'));
 const positions=new Map(ns.map(n=>[n.id,left+(right-n.x)]));
 // Do not move unselected members of a vertical chain.
 for(const e of state.edges){
  if(!e.vertical||positions.has(e.from)===positions.has(e.to))continue;
  const [inside,outside]=positions.has(e.from)?[e.from,e.to]:[e.to,e.from];
  if(Math.abs(positions.get(inside)-node(outside).x)>.01)
   return notify(L('垂直接続を維持するには、同じ列でつながるノードも選択してください','Select the other vertically linked nodes to keep them aligned.'));
 }
 mutate(()=>{
  for(const n of ns)n.x=positions.get(n.id);
  for(const e of state.edges)if(e.kind==='arrow'&&positions.has(e.from)&&positions.has(e.to)){
   if(e.bend)e.bend=-e.bend;
   for(const k of ['ax','bx'])if(e[k]!=null)e[k]=left+right-e[k];
  }
 });
 guideEvent('mirror');
 if(!isDemoFrame)svg.focus({preventScroll:true});
}
bind('mirrorX',mirrorSelection);
function horizontalMovers(ids){
 const result=vGroup(ids);
 for(const n of state.nodes)if(n.locked&&result.has(n.id)){
  for(const k of vGroup([n.id]))result.delete(k);
 }
 return result;
}
function setPositionLock(value){
 const ns=selectedNodes();
 if(!ns.length||gesture)return;
 const lock=value??!ns.every(n=>n.locked);
 if(ns.some(n=>!!n.locked!==lock))mutate(()=>{
  for(const n of ns){if(lock)n.locked=true;else delete n.locked}
 });
 svg.focus({preventScroll:true});
}
function drawLock(g,d){
 const badge=el('g',{'data-lock-badge':'',transform:'translate('+(d.right+1)+' '+(-d.h/2-9)+')','pointer-events':'none'});
 badge.append(el('rect',{width:16,height:16,rx:5,fill:'var(--accent)'}),
 el('path',{d:'M5 7V5a3 3 0 0 1 6 0v2 M4 7H12V13H4Z',fill:'none',stroke:'var(--panel)','stroke-width':1.6,'stroke-linejoin':'round'}));
 g.append(badge);
}
function setNodeBlur(level){
 const ns=selectedNodes();
 if(ns.some(n=>(n.blur||0)!==level))mutate(()=>{
  for(const n of ns){if(level)n.blur=level;else delete n.blur}
 });
 else render();
}
$('nodeBlur').onchange=()=>setNodeBlur($('nodeBlur').checked?3:0);
$('blurStrength').oninput=e=>{
 const level=Number(e.target.value);
 $('blurValue').value=level;
 // Preview directly in the SVG. Commit only once per slider gesture.
 for(const f of drawing.querySelectorAll('[data-node] feGaussianBlur')){
  const id=f.closest('[data-node]').dataset.node;
  if(selected.has(id))f.setAttribute('stdDeviation',blurRadius(node(id),level));
 }
};
$('blurStrength').onchange=e=>setNodeBlur(Number(e.target.value));
$('lockPosition').onchange=()=>setPositionLock();
$('showLocks').onchange=()=>{
 try{localStorage.setItem('ets.showLocks',String($('showLocks').checked))}catch{}
 render();
};
try{$('showLocks').checked=localStorage.getItem('ets.showLocks')!=='false'}catch{}
svg.addEventListener('contextmenu',e=>{
 const hit=e.target.closest('[data-node]');
 if(!hit||mode!=='select'||gesture||enclosureTargetEditingId)return;
 e.preventDefault();
 const nid=hit.dataset.node;
 chooseSelection('node',selected.has(nid)?[...selected]:[nid],{focus:nid});
 updateSelectionModeHint();render();
 const ns=selectedNodes();
 modal(uiLang==='ja'?ns.length+' ノード':countOf(ns.length,'node'),true);
 dialog.classList.add('nodeActions');
 const action=(text,fn,key)=>btn(dialog,text,done(fn),!key?text:uiLang==='ja'?text+'（'+key+'）':text+' ('+key+')');
 if(state.domains.length){
  action(tr('既存領域に追加'),()=>editMembership('add'));
  action(tr('所属領域から除外'),()=>editMembership('exclude'));
 }
 if(ns.length>=2)action(tr('左右反転'),mirrorSelection,'H');
 if(ns.some(n=>!n.locked))action(ns.length>1?L('すべて固定','Lock all'):L('位置を固定','Lock position'),()=>setPositionLock(true),'F');
 if(ns.some(n=>n.locked))action(ns.length>1?L('すべて解除','Unlock all'):L('固定を解除','Unlock position'),()=>setPositionLock(false),ns.every(n=>n.locked)?'F':'');
 if(ns.some(n=>!n.blur))action(L('ぼかしを適用','Apply blur'),()=>setNodeBlur(3));
 if(ns.some(n=>n.blur))action(L('ぼかしを解除','Remove blur'),()=>setNodeBlur(0));
 if(ns.length===1)action(L('ラベルを編集','Edit label'),focusSelectedLabel,'Enter');
 action(L('コピー','Copy'),async()=>{
  const payload=selectedNodeSnapshot();
  if(!payload)return;
  const text=NODE_CLIPBOARD_PREFIX+JSON.stringify(payload);
  if(text.length>NODE_CLIPBOARD_MAX_CHARS)return notify(tr('コピーするデータが大きすぎます'));
  try{await navigator.clipboard.writeText(text);clipboardPasteSerial=0;notify(L('コピーしました','Copied'))}
  catch{svg.focus();notify(L('Ctrl/Cmd+C でコピーしてください','Press Ctrl/Cmd+C to copy'))}
 },/Mac|iPhone|iPad/.test(navigator.platform)?'Cmd+C':'Ctrl+C');
 action(L('複製','Duplicate'),duplicate,'Shift+D');
 action(L('削除','Delete'),remove,'Delete');
 dialog.style.left=Math.max(0,Math.min(e.clientX,innerWidth-dialog.offsetWidth-6))+'px';
 dialog.style.top=Math.max(0,Math.min(e.clientY,innerHeight-dialog.offsetHeight-6))+'px';
});
dialog.addEventListener('click',e=>{
 if(!dialog.classList.contains('nodeActions')||e.target!==dialog)return;
 const b=dialog.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
});
dialog.addEventListener('close',()=>{
 dialog.classList.remove('nodeActions');dialog.style.left='';dialog.style.top='';
});

renderTabs();state.view={x:0,y:0,w:svg.clientWidth,h:svg.clientHeight};markSaved();updateSelectionModeHint();sync();if(restorable)notify(tr('前回の作業は「自動保存を復元」から開けます'));
let composingUI=false,pendingUI='';
document.addEventListener('compositionstart',()=>composingUI=true,true);
document.addEventListener('compositionend',()=>{
 composingUI=false;
 if(pendingUI){const next=pendingUI;pendingUI='';queueMicrotask(()=>changeLanguage(next))}
},true);
const aboutTabs=[...$('helpTabs').children];
function selectHelpTab(index){
 aboutTabs.forEach((tab,i)=>{
  const active=i===index;
  tab.tabIndex=active?0:-1;
  tab.setAttribute('aria-selected',String(active));
  const panel=$(tab.getAttribute('aria-controls'));
  panel.hidden=!active;
  if(active)panel.scrollTop=0;
 });
}
aboutTabs.forEach((tab,i)=>{
 tab.onclick=()=>selectHelpTab(i);
 tab.onkeydown=e=>{
  const n=aboutTabs.length;
  const index=({ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1})[e.key];
  if(!Number.isInteger(index))return;
  e.preventDefault();selectHelpTab(index);aboutTabs[index].focus();
 };
});
// The editor remains offline until the user explicitly requests a release check.
const releaseBase='https://nebrew.github.io/Element_Tree_Studio/';
const releaseState={phase:'idle',latest:''};
function releaseParts(value){
 if(typeof value!=='string'||!/^\d{1,5}\.\d{1,5}(?:\.\d{1,5})?$/.test(value))throw Error('Invalid version');
 const [major,minor,patch=0]=value.split('.').map(Number);
 return [major,minor,patch];
}
function compareRelease(a,b){
 const left=releaseParts(a),right=releaseParts(b);
 return left[0]-right[0]||left[1]-right[1]||left[2]-right[2];
}
function releaseFile(version){return 'Element_Tree_Studio_v'+version.replaceAll('.','_')+'.html'}
async function fetchRelease(file,timeout){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
 try{
  const response=await fetch(releaseBase+file,{signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('Release unavailable');
  return await response.text();
 }finally{clearTimeout(timer)}
}
function renderRelease(){
 const {phase,latest}=releaseState;
 const local=location.protocol==='file:',busy=phase==='checking'||phase==='downloading';
 const messages={
  idle:'',checking:L('更新を確認中…','Checking for updates…'),
  current:L('最新版を使用しています。','You are using the latest version.'),
  ahead:L('使用中の版は公開版より新しいです。','Your version is newer than the published release.'),
  available:L('新版 v'+latest+' が公開されています。','Version '+latest+' is available.'),
  error:L('更新を確認できませんでした。接続を確認して再試行してください。','Check failed. Check your connection and try again.'),
  downloading:L('ダウンロードの準備中…','Preparing download…'),
  started:L('v'+latest+' のダウンロードを開始しました。','Download started for v'+latest+'.'),
  failed:L('ダウンロードできませんでした。再試行するか、最新版を開いてください。','Download failed. Try again or open the latest release.')
 };
 $('checkUpdate').textContent=L('更新を確認','Check for updates');
 $('checkUpdate').disabled=busy;
 $('updateHistory').textContent=L('更新履歴','Release notes');
 $('updateStatus').textContent=messages[phase];
 $('openUpdate').hidden=!latest;
 $('openUpdate').textContent=L('最新版を開く','Open latest version');
 if(latest)$('openUpdate').href=releaseBase+releaseFile(latest);
 else $('openUpdate').removeAttribute('href');
 $('downloadUpdate').hidden=!latest||!local;
 $('downloadUpdate').disabled=busy;
 $('downloadUpdate').textContent=L('最新版をダウンロード','Download latest version');
}
$('checkUpdate').onclick=async()=>{
 releaseState.latest='';releaseState.phase='checking';renderRelease();
 try{
  const {latest}=JSON.parse(await fetchRelease('version.json',8000));
  const diff=compareRelease(latest,APP_VERSION);
  releaseState.phase=diff>0?'available':diff===0?'current':'ahead';
  if(diff>0)releaseState.latest=latest;
 }catch{releaseState.phase='error'}
 renderRelease();
};
$('downloadUpdate').onclick=async()=>{
 const {latest}=releaseState;
 if(!latest)return;
 releaseState.phase='downloading';renderRelease();
 try{
  const file=releaseFile(latest),html=await fetchRelease(file,30000);
  if(!html.includes("const APP_VERSION='"+latest+"'")||!html.includes('Element Tree Studio'))throw Error('Unexpected file');
  download(new Blob([html],{type:'text/html;charset=utf-8'}),file);
  releaseState.phase='started';
 }catch{releaseState.phase='failed'}
 renderRelease();
};
renderRelease();
function changeLanguage(next){
 if(composingUI){pendingUI=next;return}
 if(next===uiLang)return;
 const fields=[...document.querySelectorAll('input:not([type=file]),textarea')].map(el=>[el,el.value,el.selectionStart,el.selectionEnd]);
 uiLang=next;
 try{localStorage.setItem(UI_LANGUAGE_KEY,next)}catch{}
 translatePage();renderRelease();renderTabs();styleText();updateOutlineControls();
 $("ipaCopyState").textContent=tr('記号を押すと入力欄に挿入します');
 $("outlineStatus").textContent=outlineFontFiles.size?outlineFontFiles.size+tr('個のフォントファイルを選択済み。SVGを書き出してください。'):'';
 for(const button of shortcutFilters.children)button.textContent=tr(button.dataset.category);
 $('toast').style.display='none';
 renderIPAKeys();renderTutorial();updateShortcutSearch();updateSelectionModeHint();render();
 for(const [el,value,start,end] of fields){
  if(el.value!==value)el.value=value;
  if(start!==null)el.setSelectionRange(start,end);
 }
 updateHeaderHeight();
 stageSize={w:svg.clientWidth,h:svg.clientHeight};
}
languagePicker.addEventListener('change',()=>changeLanguage(languagePicker.value));
// A pristine copy captured before initialization. The player never receives a project.

// Session-only reports. Never copy keyboard input, error messages or DOM text into the trace.
;(()=>{
 if(isDemoFrame)return;
 const reports=[],trace=[],on=$('fbOn'),log=$('fbTrace'),dialog=$('fbDialog');
 let active=null,original=null;
 const kinds={bug:['不具合','Bug'],feature:['機能追加','Feature'],improvement:['改善','Improvement'],translation:['翻訳','Translation']};
 const areas={other:['その他','Other'],node:['ノード','Node'],connection:['接続','Connection'],region:['領域','Region'],ipa:['IPA','IPA'],panel:['パネル','Panel'],pages:['ページ','Pages'],files:['入出力','Import/export']};
 function preview(){
  $('fbText').textContent=$('fbPreview').open?JSON.stringify(batch(),(k,v)=>k==='screenshot'?'[PNG/JPEG]':v,2):'';
 }
 function batch(){return {schema:'nebrew.feedback.v1',app:'Element Tree Studio',reports}}
 function list(){
  $('fbList').replaceChildren(...reports.map((r,i)=>{
   const b=document.createElement('button');
   b.textContent='#'+(i+1)+' · '+L(...kinds[r.kind])+' / '+L(...areas[r.area]);
   b.onclick=()=>edit(r);return b;
  }));
  $('fbClear').disabled=$('fbExport').disabled=!reports.length;
  preview();
 }
 function imagePreview(){
  $('fbImage').hidden=$('fbRemove').hidden=!active.screenshot;
  if(active.screenshot)$('fbImage').src=active.screenshot;
  else $('fbImage').removeAttribute('src');
 }
 function edit(r){
  original=reports.includes(r)?r:null;
  active={...r};
  $('fbTitle').textContent=tr(original?'報告の編集':'フィードバックを入力');
  $('fbDelete').hidden=!original;
  for(const [key,options] of [['Kind',kinds],['Area',areas]]){
   const el=$('fb'+key);
   el.replaceChildren(...Object.entries(options).map(([v,label])=>new Option(L(...label),v)));
   el.value=r[key.toLowerCase()];
  }
  $('fbNote').value=r.note;
  $('fbFile').value='';$('fbExtras').open=false;
  const {project:attached,screenshot,note,...info}=r;
  $('fbInfo').textContent=JSON.stringify({...info,projectAttached:!!attached},null,2);
  imagePreview();
  dialog.showModal();
  $('fbForm').scrollTop=0;
  $('fbNote').focus({preventScroll:true});
 }
 languagePicker.addEventListener('change',list);
 $('fbFile').onchange=e=>{
  const f=e.target.files[0],r=active;if(!f)return;
  if(f.size>2000000||!['image/png','image/jpeg'].includes(f.type)){
   e.target.value='';alert(L('画像の形式または容量を確認してください','Check image type and size'));return;
  }
  const reader=new FileReader();
  $('fbSave').disabled=true;
  reader.onloadend=()=>{
   if(active!==r||$('fbFile').files[0]!==f)return;
   $('fbSave').disabled=false;
   if(reader.result){r.screenshot=reader.result;imagePreview()}
   else alert(L('画像を読み込めませんでした','Could not read image'));
  };
  reader.readAsDataURL(f);
 };
 $('fbRemove').onclick=()=>{delete active.screenshot;$('fbFile').value='';$('fbSave').disabled=false;imagePreview()};
 $('fbSave').onclick=()=>{
  active.kind=$('fbKind').value;active.area=$('fbArea').value;active.note=$('fbNote').value;
  if(original)reports[reports.indexOf(original)]=active;
  else reports.push(active);
  dialog.close();list();
 };
 $('fbCancel').onclick=()=>dialog.close();
 dialog.onclose=()=>{active=original=null;$('fbSave').disabled=false;$('fbImage').removeAttribute('src');$('fbInfo').textContent='';$('fbNote').value='';$('fbFile').value=''};
 $('fbDelete').onclick=()=>{reports.splice(reports.indexOf(original),1);dialog.close();list()};
 $('fbClear').onclick=()=>{if(confirm(L('全件削除しますか？','Delete all reports?'))){reports.length=0;list()}};
 $('fbPreview').ontoggle=preview;
 $('fbExport').onclick=()=>download(new Blob([JSON.stringify(batch(),null,2)],{type:'application/json'}),'ETS-feedback-'+Date.now()+'.json');
 on.onchange=()=>{
  $('fbQuick').hidden=$('fbTools').hidden=!on.checked;
  if(!on.checked){trace.length=0;log.checked=$('fbData').checked=false}
 };
 log.onchange=()=>{trace.length=0};
 function record(action){
  if(!on.checked||!log.checked)return;
  trace.push({time:Date.now(),action,mode,page:pages.indexOf(current)+1});
  if(trace.length>50)trace.shift();
 }
 const buttons=new Map([...document.querySelectorAll('button[id]')].map(b=>[b,b.id]));
 document.addEventListener('click',e=>{
  if(e.target.closest?.('#helpDialog,#fbDialog,#fbQuick,#help'))return;
  const action=buttons.get(e.target.closest?.('button'));
  if(action)record(action);
 },true);
 for(const type of ['pointerdown','pointerup','wheel'])svg.addEventListener(type,()=>record('canvas.'+type),true);
 window.addEventListener('error',e=>record(e.error instanceof TypeError?'TypeError':'error'));
 window.addEventListener('unhandledrejection',()=>record('unhandledrejection'));
 function diagnose(){
  const invalidPages=[];
  let valid=false;
  try{
   const raw=JSON.parse(JSON.stringify(project()));
   raw.pages.forEach((p,i)=>{try{validate(p.data)}catch{invalidPages.push(i+1)}});
   decodeFile(raw,'check.json');valid=true;
  }catch{}
  return {valid,invalidPages,pageCount:pages.length};
 }
 function show(d){
  $('fbResult').textContent=d.valid?L('整合性検査に合格 · ','Passed · ')+d.pageCount+L('ページ',d.pageCount===1?' page':' pages'):
   d.invalidPages.length?L('要確認ページ ','Check pages ')+d.invalidPages.join(', '):L('プロジェクト構造に問題があります','Invalid project structure');
 }
 $('fbCheck').onclick=()=>show(diagnose());
 function capture(){
  const r={id:id(),time:new Date().toISOString(),kind:'bug',area:edgeId?'connection':selected.size?'node':'other',note:'',
   version:APP_VERSION,mobileVersion:document.documentElement.dataset.etsMobile||null,
   language:uiLang,platform:navigator.platform,viewport:[innerWidth,innerHeight],pixelRatio:devicePixelRatio,
   zoom:svg.clientWidth/state.view.w,mode,page:pages.indexOf(current)+1,
   selected:[...selected],edgeId,diagnostics:diagnose()};
  if(log.checked)r.history=trace.slice();
  if($('fbData').checked)r.project=clone(project());
  edit(r);

 }
 $('fbQuick').onclick=$('fbNew').onclick=capture;
 $('helpDialog').addEventListener('close',()=>{$('fbResult').textContent=''});
})();
