function trimHistory(){
 stash();
 let budget=300;
 for(const p of [current,...pages.filter(p=>p!==current).reverse()]){
  for(const stack of [p.undo,p.redo]){
   stack.splice(0,Math.max(0,stack.length-Math.min(100,budget)));budget-=stack.length;
  }
 }
}
function activate(p,share=true,keepTabs=false){
 if(pendingTitleT){clearTimeout(pendingTitleT.timer);pendingTitleT=null}
 pendingProjectionTap=null;
 stopFollowAnimation(true);gesture=null;enclosureTargetEditingId=null;
 stash();projectSaved();
 const view=clone(state.view);
 current=p;state=p.data;undoStack=p.undo;redoStack=p.redo;
 if(share&&linked)state.view=view;
 else if(svg.clientHeight>0&&svg.clientWidth>0){
  const v=state.view,w=v.h*svg.clientWidth/svg.clientHeight;
  v.x+=(v.w-w)/2;v.w=w;
 }
 fitMode=false;chooseSelection('node');setMode('select',false);
 sync();
 if(keepTabs){
  refreshPrevious();
  const buttons=tabs.querySelectorAll('.pageStrip button');
  buttons.forEach((b,i)=>{if(pages[i]===p)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  tabs.children[1].disabled=p===pages[0];tabs.children[3].disabled=p===pages.at(-1);
 }else renderTabs();
 scheduleAutoSave();
 svg.focus({preventScroll:true});
}
function addPage(copy=false){
 if(copy)guideEvent("copy");
 stash();
 const data=copy?clone(state):fresh();
 if(!copy){data.dark=state.dark;data.view={x:0,y:0,w:svg.clientWidth,h:svg.clientHeight}}
 const p=makePage(data,copy?current.name+L(' のコピー',' copy'):'Page '+(pages.length+1));
 p.color=copy?current.color:null;
 pages.splice(pages.indexOf(current)+1,0,p);activate(p);
}
function pageChange(){renderTabs();updateSaveStatus();scheduleAutoSave()}
function movePage(p,to){
 if(to<0||to>=pages.length)return;
 pages.splice(pages.indexOf(p),1);pages.splice(to,0,p);pageChange();
}
function renamePage(p){
 const v=prompt(L('ページ名','Page name'),p.name);
 if(v?.trim()){p.name=v.trim();pageChange()}
}
function deletePage(p){
 if(pages.length<2||!confirm(L('ページを削除しますか？ ','Delete page? ')+p.name))return;
 stash();const i=pages.indexOf(p);pages.splice(i,1);
 p.undo=[];p.redo=[];removed.unshift({i,p});removed.length=Math.min(10,removed.length);
 if(p===current){undoStack=[];redoStack=[];activate(pages[Math.min(i,pages.length-1)],false)}
 else pageChange();
}
function recoverPage(){
 if(!removed.length)return;
 const {i,p}=removed.shift();pages.splice(i,0,p);activate(p,false);
}
function safeName(s){return (s.trim()||'ETS').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')}
function saveJSON(data,name){
 const b=new Blob([JSON.stringify(data)],{type:'application/json'});
 download(b,safeName(name)+'.json');
}
function saveProject(){
 saveJSON(project(),projectTitle||(pages.length===1?state.title:'ETS-project'));
 guideEvent('save');markSaved();render();notify(tr('JSONの保存を開始しました'));
}
function decodeFile(raw,name){
 if(raw?.format!==projectFormat){
  const data=validate(raw);data.title=importedTitle(data.title,name);
  return {items:[makePage(data)],index:0,title:''};
 }
 const bad=()=>{throw Error(L('プロジェクト形式が不正です','Invalid project'))};
 if(raw.version!==1||typeof raw.title!=='string'||!Array.isArray(raw.pages)||!raw.pages.length)bad();
 const ids=new Set();
 const items=raw.pages.map(row=>{
  if(!row||typeof row.name!=='string'||typeof row.id!=='string'||!row.id||ids.has(row.id)||
    (row.color!=null&&!/^#[0-9a-f]{6}$/i.test(row.color)))bad();
  ids.add(row.id);
  return {...makePage(validate(row.data),row.name),id:row.id,color:row.color||null};
 });
 const index=items.findIndex(p=>p.id===raw.activePageId);if(index<0)bad();
 return {items,index,title:raw.title};
}
function installPages(batch,append,restore=false){
 const incoming=batch.flatMap(b=>b.items);
 if(append){
  for(const p of incoming)p.id=id();
  pages=pages.concat(incoming);activate(incoming[0],false);
 }else{
  if((!projectSaved()||pages.length>1||state.nodes.length||state.enclosures.length||state.notes)&&
    !confirm(L('プロジェクト全体を置き換えますか？ 未保存の変更は失われます。','Replace the whole project? Unsaved changes will be lost.')))return;
  const ids=new Set();
  for(const p of incoming){if(ids.has(p.id))p.id=id();ids.add(p.id)}
  pages=incoming;removed=[];projectTitle=batch.length===1?batch[0].title:'';
  activate(pages[batch[0].index],false);
  if(!restore&&batch.length===1)markSaved();else orderSaved='';
  updateSaveStatus();
 }
}
$('file').multiple=true;
$('file').onchange=async()=>{
 const files=[...$('file').files];$('file').value='';
 if(!files.length)return;
 try{
  const batch=[];
  for(const f of files){
   try{
    if(f.size>JSON_FILE_LIMIT&&!confirm(L('10MBを超えます。読み込みますか？ ','Over 10 MB. Continue? ')+f.name))return;
    batch.push({...decodeFile(JSON.parse(await f.text()),f.name),file:f.name})
   }
   catch(e){throw Error(f.name+' — '+e.message)}
  }
  showImport(batch);
 }catch(e){alert(tr('読込失敗：')+e.message)}
};
bind('restore',async()=>{
 await recoveryReady;
 try{if(!restorable)return notify(tr('この起動前の自動保存はありません'));
 installPages([decodeFile(JSON.parse(restorable),null)],false,true)}
 catch(e){notify(tr('復元失敗：')+e.message)}
});
// Keep v1.64's recovery key intact. Use a separate fallback when IDB is unavailable.
const fallbackKey=KEY+'.project1';
let recoveryDB;
const dbReady=new Promise(resolve=>{
 if(isDemoFrame)return resolve(null);
 try{
  const req=indexedDB.open('ETS-projects',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('recovery');
  req.onerror=req.onblocked=()=>resolve(null);
  req.onsuccess=()=>resolve(req.result);
 }catch{resolve(null)}
});
// IndexedDB keys are versioned by the HTML path. Read the preceding PC version
// only as a fallback. Keep all writes on this version's own key.
// Preserve the Mobile adapter's path substitution when upgrading its editor.
const recoveryPath=(()=>{const key=location.pathname;return key})();
const priorPath=recoveryPath.replace(/\/Element_Tree_Studio_v1_90_4\.html$/, '/Element_Tree_Studio_v1_90_3.html');
function recoveryIO(db,value,key=recoveryPath){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('recovery',value?'readwrite':'readonly');
  const store=tx.objectStore('recovery');
  const req=value?store.put(value,key):store.get(key);
  tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error);
 });
}
const recoveryReady=dbReady.then(async db=>{
 recoveryDB=db;
 // Only consult the previous version when this path has no valid snapshot.
 function usable(entry){
  if(!Number.isFinite(entry?.time)||typeof entry.json!=='string')return false;
  try{decodeFile(JSON.parse(entry.json),null);return true}catch{return false}
 }
 async function readSnapshot(path){
  if(!db)return null;
  try{const entry=await recoveryIO(db,null,path);return usable(entry)?entry:null}
  catch{return null}
 }
 let last=await readSnapshot(recoveryPath);
 if(!last&&priorPath!==recoveryPath)last=await readSnapshot(priorPath);
 try{
  const backup=JSON.parse(localStorage.getItem(fallbackKey));
  if((!last||backup?.time>last.time)&&usable(backup))last=backup;
 }catch{}
 if(last){restorable=last.json;notify(tr('前回の作業は「自動保存を復元」から開けます'))}
});
async function storeProject(){
 if(isDemoFrame)return;
 await recoveryReady;
 const entry={time:Date.now(),json:JSON.stringify(project())};
 try{if(!recoveryDB)throw Error();await recoveryIO(recoveryDB,entry)}
 catch{localStorage.setItem(fallbackKey,JSON.stringify(entry))}
}
const tabs=$('pageBar'),dialog=document.createElement('dialog');
dialog.id='pageDialog';document.body.append(dialog);
function part(parent,tag,text,cls=''){
 const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.append(n);return n;
}
function btn(parent,text,action,hint=text){
 const b=part(parent,'button',text);b.title=hint;b.onclick=action;return b;
}
function modal(title,compact=false){
 dialog.replaceChildren();dialog.classList.toggle('compact',compact);
 const head=part(dialog,'div','','pRow');
 part(head,'strong',title,'grow');btn(head,'×',()=>dialog.close(),L('閉じる','Close'));
 if(!dialog.open){if(isDemoFrame)dialog.show();else dialog.showModal()}
}
function done(fn){return ()=>{dialog.close();fn()}}
// Domain membership is staged independently of both the live page and the selection.
function editMembership(operation){
 const batch=operation==='batch',editing=operation==='edit',adding=operation==='add';
 const original=state,chosen=new Set(selected),domains=state.domains;
 let target=editing?currentDomain():null;
 if(editing?!target:!chosen.size||!domains.length)return;
 const box=part(document.body,'dialog','');
 box.id='membershipDialog';box.setAttribute('aria-labelledby','memberTitle');
 const heading=part(box,'header','');
 const title=batch?L('所属領域を編集 · '+chosen.size+'ノード','Edit domains · '+countOf(chosen.size,'node')):editing?tr('所属ノードを編集'):adding?tr('既存領域に追加'):tr('所属領域から除外');
 part(heading,'strong',title+(editing?' · '+(domains.indexOf(target)+1)+'. '+target.label:'')).id='memberTitle';
 const close=btn(heading,'✕',()=>box.close(),L('閉じる','Close'));
 close.setAttribute('aria-label',close.title);
 part(box,'div',batch?L('橙枠が選択ノード。☑ 全員所属　☐ 全員除外　◩ 一部所属（元の状態）','Orange outlines mark selected nodes. ☑ All   ☐ None   ◩ Mixed (original)'):editing?L('図または一覧でノードを選びます。緑色のノードが所属します。','Toggle nodes in the diagram or list. Green nodes belong to the domain.'):
  L('オレンジ枠のノードを対象にします。一覧で領域を選んでください。','Orange outlines mark the selected nodes. Choose a domain from the list.'));
 if(batch||editing)part(box,'small',L('↑↓ 移動　Space 切替　Y / Enter 確定　Esc 中止','↑↓ Move · Space Toggle · Y / Enter Apply · Esc Cancel'));
 const body=part(box,'div','','memberBody');
 const map=el('svg',{id:'memberMap',class:editing?'editing':'','aria-hidden':'true'});
 body.append(map);
 const list=part(body,'div','');list.id='memberList';
 const foot=part(box,'footer','');
 const status=part(foot,'span','');status.id='memberStatus';status.setAttribute('role','status');
 btn(foot,L('キャンセル','Cancel'),()=>box.close()).id='memberCancel';
 const apply=btn(foot,L('確定','Apply'),commit);apply.id='memberApply';
 box.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
  const buttons=[...rows.values()],i=buttons.indexOf(e.target);
  if(i>=0&&['ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();buttons[(i+(e.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length].focus();
  }else if(e.key.toLowerCase()==='y'||(e.key==='Enter'&&i>=0)){
   e.preventDefault();if(!e.repeat)commit();
  }
 });
 const clearGlow=()=>drawing.querySelectorAll('.memberFocus').forEach(g=>g.classList.remove('memberFocus'));
 box.onclose=()=>{clearGlow();box.remove()};
 box.showModal();
 // Copy rendered artwork once. No change to the live SVG geometry, JSON or exports.
 const scene=el('g');
 for(const child of drawing.children)scene.append(child.cloneNode(true));
 map.append(scene);
 scene.querySelectorAll('[id]').forEach(g=>g.removeAttribute('id'));
 // Hidden domains are still editable. Draw their outlines only in this dialog.
 if(state.domainsVisible===false)for(const d of domains){
  const r=domainRect(d),g=el('g',{'data-domain':d.id});
  g.append(el('rect',{x:r.x,y:r.y,width:r.w,height:r.h,rx:8,fill:'none',stroke:'currentColor'}));
  scene.prepend(g);
 }
 const b=scene.getBBox(),pad=32;
 map.setAttribute('viewBox',[b.x-pad,b.y-pad,b.width+2*pad,b.height+2*pad].join(' '));
 const shapes=new Map([...scene.querySelectorAll('[data-node]')].map(g=>[g.dataset.node,g]));
 const frames=new Map([...scene.querySelectorAll('[data-domain]')].map(g=>[g.dataset.domain,g]));
 const rows=new Map(),changes=new Map(),initial=new Map();
 function proposed(d){
  if(!changes.has(d))return d.members;
  return changes.get(d)?[...new Set([...d.members,...chosen])]:d.members.filter(k=>!chosen.has(k));
 }
 let draft=new Set(target?.members),preview=null;
 function highlight(d){
  preview=d;clearGlow();
  for(const [key,g] of frames)g.classList.toggle('memberFocus',key===d?.id);
  for(const g of drawing.querySelectorAll('[data-domain]'))g.classList.toggle('memberFocus',g.dataset.domain===d?.id);
  const members=editing?draft:new Set(batch&&d?proposed(d):d?.members);
  for(const [key,g] of shapes){
   g.classList.toggle('memberOn',members.has(key));
   g.classList.toggle('memberPick',!editing&&chosen.has(key));
  }
  if(!editing)for(const [key,row] of rows)row.classList.toggle('preview',d!==target&&key===d?.id);
 }
 function refresh(){
  if(batch){
   let plus=0,minus=0,empty=null;
   domains.forEach((d,i)=>{
    const row=rows.get(d.id),value=changes.get(d)??initial.get(d);
    const n=proposed(d).length,delta=n-d.members.length;
    if(!n&&!empty)empty=(i+1)+'. '+d.label;
    plus+=Math.max(0,delta);minus+=Math.max(0,-delta);
    row.setAttribute('aria-checked',String(value));
    row.firstChild.textContent=value==='mixed'?'◩ ':value?'☑ ':'☐ ';
    row.lastChild.textContent=(i+1)+'. '+d.label+' · '+L(n+'ノード',countOf(n,'node'))+(delta?' ('+(delta>0?'+':'')+delta+')':'');
   });
   highlight(preview||domains[0]);
   apply.disabled=!!empty||!changes.size;
   status.textContent=empty?L(empty+' が空になります。',empty+' would be empty.'):'＋'+plus+'  −'+minus;
   return;
  }
  for(const [key,row] of rows){
   const on=editing?draft.has(key):target?.id===key;
   row.setAttribute('aria-pressed',String(on));
   row.firstChild.textContent=on?'✓ ':'';
  }
  highlight(target);
  const before=new Set(target?.members);
  let plus=0,minus=0;
  for(const k of draft)if(!before.has(k))plus++;
  for(const k of before)if(!draft.has(k))minus++;
  apply.disabled=!target||!draft.size||!(plus||minus);
  status.textContent=!rows.size?'':!target?L('領域を選択','Choose a domain'):!draft.size?
   L('領域には1つ以上のノードが必要です。','Keep at least one node in the domain.'):
   L('所属 '+draft.size+' ノード',countOf(draft.size,'node'))+'   ＋'+plus+'  −'+minus;
 }
 function toggle(k){
  if(draft.has(k))draft.delete(k);else draft.add(k);
  refresh();
 }
 function rowFor(id,label,fn){
  const row=btn(list,'',fn,label);
  part(row,'span','');part(row,'span',label);
  rows.set(id,row);return row;
 }
 if(batch){
  domains.forEach(d=>{
   const n=d.members.filter(k=>chosen.has(k)).length;
   initial.set(d,n===0?false:n===chosen.size?true:'mixed');
   const row=rowFor(d.id,d.label,()=>{
    const start=initial.get(d),value=changes.get(d)??start;
    const next=value==='mixed'?true:value?false:start==='mixed'?'mixed':true;
    if(next===start)changes.delete(d);else changes.set(d,next);
    preview=d;refresh();
   });
   row.setAttribute('role','checkbox');
   row.onpointerenter=row.onfocus=()=>highlight(d);
   row.onpointerleave=()=>highlight(domains.find(x=>rows.get(x.id)===document.activeElement)||d);
  });
 }else if(editing){
  for(const [i,n] of state.nodes.entries()){
   const label=(i+1)+'. '+(n.text||L('空','Empty'))+' · '+L('段 ','Level ')+n.tier;
   rowFor(n.id,label,()=>toggle(n.id));
  }
  map.onclick=e=>{
   const key=e.target.closest('[data-node]')?.dataset.node;
   if(!rows.has(key))return;
   toggle(key);rows.get(key).scrollIntoView({block:'nearest'});
  };
 }else{
  domains.forEach((d,i)=>{
   const ids=new Set(d.members);
   const delta=adding?[...chosen].filter(k=>!ids.has(k)):d.members.filter(k=>chosen.has(k));
   if(!delta.length)return;
   const label=(i+1)+'. '+d.label+' · '+L(ids.size+'ノード',countOf(ids.size,'node'))+(adding?'   ＋':'   −')+delta.length;
   const row=rowFor(d.id,label,()=>{
    target=d;draft=new Set(d.members);
    for(const k of delta)if(adding)draft.add(k);else draft.delete(k);
    refresh();
   });
   row.onpointerenter=e=>{if(e.pointerType!=='touch')highlight(d)};
   row.onfocus=()=>highlight(d);
   row.onpointerleave=row.onblur=()=>{if(preview===d)highlight(target)};
  });
  if(!rows.size)part(list,'p',adding?L('すべての領域に所属済みです。','Already in every domain.'):L('所属する領域がありません。','No domain contains these nodes.'));
 }
 function commit(){
  if(!box.open)return;
  if(batch){
   if(apply.disabled||state!==original||!changes.size)return;
   const updates=[...changes.keys()].map(d=>[d,proposed(d)]);
   if(updates.some(([d,ids])=>!state.domains.includes(d)||!ids.length))return;
   box.close();clearGlow();
   mutate(()=>{for(const [d,ids] of updates)d.members=ids});
   notify(L('所属領域を更新しました。','Updated domain membership.'));
   return;
  }
  if(apply.disabled||!target||!draft.size||state!==original||!state.domains.includes(target))return;
  box.close();clearGlow();
  mutate(()=>{target.members=[...draft]});
  notify(L('領域「'+target.label+'」の所属を更新しました。','Updated membership of “'+target.label+'”.'));
 }
 refresh();
 if(batch||editing)list.querySelector('button')?.focus();
}
function showImport(batch){
 modal(L('読み込み順と方法','Import order and mode'));
 batch.forEach((item,i)=>{
  const row=part(dialog,'div','','pRow');
  part(row,'span',item.file+' ('+item.items.length+')','grow');
  for(const d of [-1,1])btn(row,d<0?'↑':'↓',()=>{
   batch.splice(i,1);batch.splice(i+d,0,item);showImport(batch)
  }).disabled=!batch[i+d];
 });
 const row=part(dialog,'div','','pRow');
 btn(row,L('全体を置き換え','Replace project'),done(()=>installPages(batch,false)));
 btn(row,L('ページとして追加','Add as pages'),done(()=>installPages(batch,true))).className='primary';
 btn(row,L('キャンセル','Cancel'),()=>dialog.close());
}
function pageMenu(p){
 stash();modal(p.name,true);
 const action=(ja,en,fn)=>btn(dialog,L(ja,en),done(()=>{if(p!==current)activate(p);fn()}));
 action('空白ページを追加','New page',()=>addPage());
 action('複製','Duplicate',()=>addPage(true));
 action('ページ名を変更','Rename',()=>renamePage(p));
 const color=part(dialog,'label',L('タブの色 ','Tab color '));
 const picker=part(color,'input','');picker.type='color';picker.value=p.color||'#147d80';
 picker.oninput=()=>{p.color=picker.value;pageChange()};
 btn(color,'↺',()=>{p.color=null;pageChange();dialog.close()});
 const i=pages.indexOf(p);
 action('左へ移動','Move left',()=>movePage(p,i-1)).disabled=i===0;
 action('右へ移動','Move right',()=>movePage(p,i+1)).disabled=i===pages.length-1;
 action('単独JSONを保存','Save legacy JSON',()=>saveJSON(state,p.name));
 action('PNGを保存','Save PNG',()=>exportGroup([p],'png','single'));
 action('SVGを保存','Save SVG',()=>exportGroup([p],'svg','single'));
 action('削除','Delete',()=>deletePage(p)).disabled=pages.length===1;
}
function jumpPage(delta){
 const p=pages[pages.indexOf(current)+delta];if(p)activate(p);
}
// Native hover hints only. Rebuild from localized labels, never from a previous hint.
$('exportRange').addEventListener('change',updateKeyHints);
function updateKeyHints(){
 const mod=/Mac|iPhone|iPad/.test(navigator.platform)?'Cmd':'Ctrl';
 function hint(el,label,key){
  el.title=label+(uiLang==='ja'?'（'+key+'）':' ('+key+')');
 }
 const selection=$('exportRange').value==='selection';
 function exportHint(type){
  return L((selection?'現在のページの選択した項目のみ':'現在のページ全体')+'を'+type+'で出力',
   'Export '+(selection?'selected items on the current page':'the entire current page')+' as '+type);
 }
 const labels={
  png:exportHint('PNG'),svgExport:exportHint('SVG'),
  new:L('空白ページを追加','New page'),undo:L('元に戻す','Undo'),redo:L('やり直す','Redo'),
  save:L('全ページをJSON保存','Save all pages as JSON'),append:L('現在の図に結合','Merge into current page'),
  arrow:L('説明矢印','Arrows'),selectMode:L('ノード選択','Select nodes'),connect:L('接続モード','Connect nodes'),
  zoomIn:L('拡大','Zoom in'),zoomOut:L('縮小','Zoom out'),resetView:L('表示を100%に戻す','Reset zoom to 100%'),
  dark:L('ダークモード切替','Toggle dark mode'),enclosureEditTargets:L('囲む対象を変更','Edit targets'),
  enclosureRefit:L('対象に合わせ直す','Refit enclosure'),enclosureTargetApply:L('対象を確定','Apply targets'),
  enclosureTargetCancel:L('中止','Cancel')
 };
 const buttons={
  new:'Shift+S',undo:mod+'+Z',redo:mod+'+Shift+Z',redraw:'R',png:'Shift+P',svgExport:'Shift+X',dark:'Shift+B',
  fileTab:'5',pngTab:'6',ipaTab:'7',save:'Shift+J',load:'Shift+N',append:'Shift+O',
  addEnclosure:'Shift+E',enclosureEditTargets:'Y',enclosureRefit:'Shift+M',enclosureTargetApply:'Y',enclosureTargetCancel:'Esc',
  emptyElementAdd:'Shift+F',remove:'Delete / Backspace',selectMode:'1/Q',connect:'4/Q',arrow:'V',component:'C',all:mod+'+A',
  duplicate:'Shift+D',tierUp:'Shift+[',tierDown:'Shift+]',fit:'M',zoomOut:'Shift+,',zoomIn:'Shift+K',resetView:'0',
  regionV:'Shift+V',regionC:'Shift+C',regionCV:'Shift+R',regionCustom:'Shift+G'
 };
 for(const [id,key] of Object.entries(buttons)){
  const el=$(id);hint(el,labels[id]||el.firstChild.textContent.trim(),key);
 }
 for(const el of $('elements').children){
  const symbol=el.textContent.slice(1,-1);
  hint(el,L(el.textContent+' を追加（ダブルクリックで投射構造を作成）','Add '+el.textContent+' (double-click to create a projection)'),'Shift+'+(symbol==='ʔ'?'?':symbol));
 }
 const format={bold:'B',italic:'I',underline:'U',strike:'S'};
 for(const b of document.querySelectorAll('[data-inline-format]')){
  const key=format[b.dataset.inlineFormat];if(key)hint(b,b.getAttribute('aria-label'),mod+'+'+key);
 }
 for(const [id,key] of Object.entries({previousToggle:'O',diffToggle:'I',lockPosition:'F',guides:'G',verticalGuides:'B',snap:'8',verticalSnap:'9',followNode:'@',delink:'L',ngMark:'N',nodeHideBars:'Shift+\\'})){
  const el=$(id),label=el.closest('label')||el.labels[0];if(!label)continue;
  const title=(label.querySelector('.toggleText')||label).textContent.trim().replace(/[（(][GB89@][）)]$/,'').trim();
  hint(label,title,key);el.title=label.title;
 }
 hint($('title'),L('図のタイトル','Diagram title'),'T → T');
 hint(tabs.children[1],L('前のページ','Previous page'),'PageUp');
 hint(tabs.children[3],L('次のページ','Next page'),'PageDown');
 hint(tabs.children[4],labels.new,'Shift+S');
}

// Editor-only reference. The two drawings share the same SVG world coordinates.
const workspace=document.querySelector('.layout');
for(const type of ['transitionend','transitioncancel'])workspace.addEventListener(type,event=>{
 if(event.target===workspace&&event.propertyName==='grid-template-columns')queueStageResized();
});
function syncPanels(){
 for(const side of ['Left','Right']){
  const button=$('fold'+side),expanded=!workspace.classList.contains('hide'+side);
  const panel=workspace.querySelector(side==='Left'?'aside:first-child':'aside:last-child');
  panel.inert=!expanded;
  panel.id=panel.id||'panel'+side;
  button.setAttribute('aria-controls',panel.id);
  button.setAttribute('aria-expanded',String(expanded));
  button.title=L((side==='Left'?'左':'右')+'パネルを'+(expanded?'折りたたむ':'開く'),(expanded?'Collapse ':'Expand ')+side.toLowerCase()+' panel');
  button.setAttribute('aria-label',button.title);
  button.textContent=side==='Left'?(expanded?'◀':'▶'):(expanded?'▶':'◀');
 }
}
for(const side of ['Left','Right'])$('fold'+side).onclick=()=>{
 workspace.classList.toggle('hide'+side);syncPanels();queueStageResized();
};
let previousEnabled=false,previousSource=null,diffEnabled=false;
// Use stable item IDs across duplicated pages. Object key ordering is immaterial.
function differs(a,b,ignoreCoordinates=false){
 // A tier change always counts, even when incidental changes to x/y are ignored.
 const changed=k=>!(ignoreCoordinates&&(k==='x'||k==='y'))&&a[k]!==b[k];
 return Object.keys(a).some(changed)||Object.keys(b).some(changed);
}
function renderChanges(){
 const prev=diffEnabled&&pages[pages.indexOf(current)-1]?.data;
 const ghost=$('diffGhost'),legend=$('diffLegend');
 ghost.replaceChildren();legend.hidden=!prev;
 if(!prev)return;
 const includePosition=$('positionDiff').checked;
 const oldNodes=new Map(prev.nodes.map(n=>[n.id,n])),oldEdges=new Map(prev.edges.filter(e=>showArrows||e.kind!=='arrow').map(e=>[e.id,e]));
 let added=0,edited=0,links=0;
 const nodeMap=new Map(state.nodes.map(n=>[n.id,n])),edgeMap=new Map(state.edges.map(e=>[e.id,e]));
 for(const group of drawing.children){
  if(group.hasAttribute('data-node')){
   const id=group.dataset.node,n=nodeMap.get(id),before=oldNodes.get(id);
   oldNodes.delete(id);
   if(before&&!differs(n,before,!includePosition))continue;
   if(before)edited++;else added++;
   const color=before?'var(--edited)':'var(--added)';
   const rect=group.firstElementChild.cloneNode(false);
   rect.setAttribute('data-diff-mark',before?'edit':'add');
   rect.setAttribute('stroke',color);rect.setAttribute('stroke-width',2.5);
   rect.setAttribute('fill',color);rect.setAttribute('fill-opacity',.11);
   if(before)rect.setAttribute('stroke-dasharray','6 3');
   group.prepend(rect);
  }else if(group.hasAttribute('data-edge')){
   const id=group.dataset.edge,before=oldEdges.get(id);
   oldEdges.delete(id);
   if(before&&!differs(edgeMap.get(id),before))continue;
   links++;
   const halo=group.firstElementChild.cloneNode(false);
   halo.setAttribute('data-diff-mark','edge');halo.setAttribute('stroke','var(--links)');
   halo.setAttribute('stroke-width',7);halo.setAttribute('opacity',.56);halo.setAttribute('fill','none');
   group.prepend(halo);
  }
 }
 // Preserve original coordinates, even if the two pages have different viewports.
 if(oldNodes.size||oldEdges.size){
  const active=state,cache=domainRectCache;
  try{
   state={...prev,domains:[],enclosures:[]};domainRectCache=null;
   renderScene(ghost,[...oldNodes.values()],[...oldEdges.values()].filter(e=>e.style!=='transparent'),{mode:'export',palette:'paper'});
   for(const group of ghost.children){
    if(group.hasAttribute('data-node')){
     const n=oldNodes.get(group.dataset.node),d=dims(n);
     group.removeAttribute('data-node');
     group.prepend(el('rect',{x:-d.left-4,y:-d.h/2-4,width:d.w+8,height:d.h+8,rx:7,fill:'none',stroke:'var(--removed)','stroke-width':2,'stroke-dasharray':'3 3'}));
    }else group.removeAttribute('data-edge');
   }
  }finally{state=active;domainRectCache=cache}
 }
 const counts=[added,oldNodes.size,edited,links+oldEdges.size];
 const labels=uiLang==='ja'?['＋ 追加','− 削除',includePosition?'変更・移動':'変更','接続の変化']:['＋ Added','− Removed',includePosition?'Edited / moved':'Edited','Edge changes'];
 labels.forEach((label,i)=>legend.children[i].textContent=label+' '+counts[i]);
 $('diffNote').textContent=prev.nodes.length&&state.nodes.length&&added===state.nodes.length?
  L('共通のノードIDがありません','No matching node IDs'):counts.some(Boolean)?'':L('ノード・接続の差分なし','No node or edge changes');
}
$('positionDiff').onchange=()=>{renderDiagram();queueGuide();svg.focus({preventScroll:true})};
$('diffToggle').onchange=e=>{diffEnabled=e.target.checked;refreshPrevious();svg.focus({preventScroll:true})};
function updatePreviousOpacity(){
 const level=$('previousOpacity').value;
 $('previousPercent').value=level+'%';
 $('previousArtwork').setAttribute('opacity',level/100);
}
function refreshPrevious(){
 if(guide&&advanced==='pages')queueGuide();
 const prev=pages[pages.indexOf(current)-1],layer=$('previousArtwork');
 $('diffToggle').disabled=!prev;
 $('diffToggle').checked=!!prev&&diffEnabled;
 if(diffEnabled||!$('diffLegend').hidden)renderDiagram();
 const enabled=!!prev&&previousEnabled;
 $('previousToggle').disabled=!prev;
 $('previousToggle').checked=enabled;
 $('previousLevel').hidden=!enabled;
 updatePreviousOpacity();
 const sourceData=enabled?prev.data:null;
 if(sourceData===previousSource)return;
 previousSource=null;layer.replaceChildren();
 if(!sourceData)return;
 const active=state,cache=domainRectCache;
 try{
  state=sourceData;domainRectCache=null;
  renderScene(layer,state.nodes,state.edges,{mode:'export',palette:'paper'});
  // No editor hit targets or duplicate element lookups for cloned pages.
  for(const item of layer.querySelectorAll('[data-node],[data-edge],[data-domain],[data-enclosure]')){
   for(const attr of ['data-node','data-edge','data-domain','data-enclosure'])item.removeAttribute(attr);
  }
  previousSource=sourceData;
 }finally{state=active;domainRectCache=cache}
}
$('previousToggle').onchange=e=>{previousEnabled=e.target.checked;refreshPrevious();svg.focus({preventScroll:true})};
$('previousOpacity').oninput=updatePreviousOpacity;
function renderTabs(){
 syncPanels();refreshPrevious();
 queueGuide();
 tabs.replaceChildren();
 btn(tabs,'☰ '+L('ページ','Pages'),showPages,L('ページ一覧・一括出力','Pages and batch export'));
 btn(tabs,'‹',()=>jumpPage(-1),L('前へ','Previous')).disabled=current===pages[0];
 const strip=part(tabs,'div','','pageStrip');
 strip.onwheel=e=>{if(e.deltaY){e.preventDefault();strip.scrollLeft+=e.deltaY}};
 let active;
 pages.forEach((p,i)=>{
  const b=btn(strip,(i+1)+'  '+p.name,()=>{if(current!==p)activate(p,true,true)},p.name);
  if(p===current){active=b;b.setAttribute('aria-current','page')}
  if(p.color)b.style.borderBottom='3px solid '+p.color;
  b.ondblclick=()=>renamePage(p);
  b.oncontextmenu=e=>{e.preventDefault();pageMenu(p)};
  b.draggable=true;
  b.ondragstart=e=>e.dataTransfer.setData('application/x-ets-page',p.id);
  b.ondragover=e=>e.preventDefault();
  b.ondrop=e=>{e.preventDefault();const src=pages.find(x=>x.id===e.dataTransfer.getData('application/x-ets-page'));if(src)movePage(src,i)};
 });
 btn(tabs,'›',()=>jumpPage(1),L('次へ','Next')).disabled=current===pages.at(-1);
 btn(tabs,'＋',()=>addPage(),L('空白ページ','New page'));
 btn(tabs,'⧉',()=>addPage(true),L('ページを複製','Duplicate page'));
 btn(tabs,'⋯',()=>pageMenu(current),L('ページ操作','Page actions'));
 active.scrollIntoView({block:'nearest',inline:'nearest'});
 $('load').textContent=L('JSONを開く','Open JSON');
 $('append').textContent=L('図に結合','Merge into page');
 $('new').textContent=L('新規ページ','New page');$('new').title=L('空白ページを追加','New page');
 updateKeyHints();
 $('pageExport').textContent=L('複数ページをまとめて出力…','Export multiple pages…');
}
function check(parent,label,value){
 const l=part(parent,'label',''),input=part(l,'input','');input.type='checkbox';input.checked=value;l.append(' '+label);return input;
}
function showPages(){
 guideEvent('pages');
 stash();modal(L('ページ管理と一括出力','Pages and export'));
 const row=part(dialog,'div','','pRow');
 const title=part(row,'input','','grow');title.placeholder=L('プロジェクト名','Project name');title.value=projectTitle;
 title.oninput=()=>{projectTitle=title.value;updateSaveStatus();scheduleAutoSave()};
 const link=check(row,L('表示位置を同期','Sync view'),linked);link.onchange=()=>linked=link.checked;
 btn(row,L('削除を戻す','Restore page'),done(recoverPage)).disabled=!removed.length;
 const controls=part(dialog,'div','','pRow');
 const all=check(controls,L('全選択','Select all'),true);
 btn(controls,L('JSONを開く','Open JSON'),done(()=>$('file').click()));
 btn(controls,L('使い方','Quick guide'),()=>{
  const help=$('pagesHelp');help.hidden=!help.hidden;
 });
 const help=part(dialog,'p',L('＋で空白ページを追加、⧉で複製。タブをドラッグして並べ替え、右クリックで単独保存。PageUp / PageDown で移動。Ctrl+Shift+V で同じ位置に貼り付け。JSON保存は全ページが対象です。','Use + to add, ⧉ to duplicate. Drag tabs to reorder. Right-click to save one page. PageUp / PageDown to switch, Ctrl+Shift+V to paste in place. Save JSON includes all pages.'));
 help.id='pagesHelp';help.hidden=true;
 const list=part(dialog,'div','','pList');
 const checks=pages.map((p,i)=>{
  const r=part(list,'div','','pRow');
  const c=check(r,String(i+1),true);
  btn(r,p.name,done(()=>activate(p))).className='grow';
  part(r,'span',p.data.nodes.length+L(' ノード',' nodes'));
  part(r,'span',p.data.notes,'grow').title=p.data.notes;
  btn(r,'⋯',()=>pageMenu(p));return c;
 });
 all.onchange=()=>checks.forEach(c=>c.checked=all.checked);
 checks.forEach(c=>c.onchange=()=>{all.checked=checks.every(v=>v.checked);all.indeterminate=!all.checked&&checks.some(v=>v.checked)});
 const opts=part(dialog,'div','','pRow');
 const layout=part(opts,'select','');
 for(const [v,ja,en] of [['row','横並び','Row'],['column','縦並び','Column'],['grid','グリッド','Grid'],['individual','個別','Separate files']])layout.add(new Option(L(ja,en),v));
 const gap=part(part(opts,'label',L('間隔 px ','Gap px ')),'input','');gap.type='number';gap.min=0;gap.max=1000;gap.value=60;
 const arrow=part(opts,'input','');arrow.placeholder=L('記号','Symbol');arrow.setAttribute('list','pageSymbols');arrow.size=7;
 const symbols=part(dialog,'datalist','');symbols.id='pageSymbols';
 for(const s of ['→','⇒','↔','>'])symbols.append(new Option(s,s));
 const more=part(dialog,'div','','pRow');
 const common=check(more,L('共通トリミング','Shared bounds'),false);
 const names=check(more,L('ページ名','Names'),false);
 const nums=check(more,L('ページ番号','Numbers'),false);
 const letters=check(more,L('図番号 (a)','Labels (a)'),false);
 part(dialog,'small',L('余白・配色・PNG倍率は画像出力設定を使用。合成SVGでは文字を保持。空白ページは除外。','Uses image padding, palette and PNG scale. Combined SVG retains text. Blank pages skipped.'));
 const actions=part(dialog,'div','','pRow');
 for(const ext of ['png','svg'])btn(actions,ext.toUpperCase(),async()=>{
  const chosen=pages.filter((p,i)=>checks[i].checked&&(p.data.nodes.length||p.data.enclosures.length));
  if(!chosen.length)return alert(L('図を選択してください','Select non-empty pages'));
  if(!gap.checkValidity())return gap.reportValidity();
  const settings={gap:Number(gap.value),symbol:arrow.value,common:common.checked,names:names.checked,nums:nums.checked,letters:letters.checked};
  dialog.close();await exportGroup(chosen,ext,layout.value,settings);
 }).className='primary';
}
function composePages(group,layout,opts){
 const background=$('exportBg').value,pad=Number($('padding').value);
 const original=state,drawings=[];
 try{
  for(const p of group){
   state={...p.data,dark:original.dark};domainRectCache=null;
   const {root,artwork}=buildExportSVG(state.nodes,state.edges,{background});
   const [x,y,w,h]=root.getAttribute('viewBox').split(' ').map(Number);
   drawings.push({p,x,y,w,h,artwork});
  }
 }finally{state=original;domainRectCache=null}
 if(opts.common){
  const x=Math.min(...drawings.map(d=>d.x)),y=Math.min(...drawings.map(d=>d.y));
  const w=Math.max(...drawings.map(d=>d.x+d.w))-x,h=Math.max(...drawings.map(d=>d.y+d.h))-y;
  for(const d of drawings)Object.assign(d,{x,y,w,h});
 }
 const vertical=layout==='column',n=group.length;
 const cols=vertical?1:layout==='grid'?Math.ceil(Math.sqrt(n)):n,rows=Math.ceil(n/cols);
 const measure=document.createElement('canvas').getContext('2d');measure.font='18px sans-serif';
 const label=i=>i<26?String.fromCharCode(97+i):label(Math.floor(i/26)-1)+label(i%26);
 for(const [i,d] of drawings.entries()){
  d.caption=[opts.letters?'('+label(i)+')':'',opts.nums?pages.indexOf(d.p)+1:'',opts.names?d.p.name:''].filter(Boolean).join(' ');
  d.width=Math.max(d.w,Math.ceil(measure.measureText(d.caption).width)+4);
 }
 const symbol=vertical?({'→':'↓','⇒':'⇓','↔':'↕'}[opts.symbol]||opts.symbol):opts.symbol;
 const gap=Math.max(opts.gap||0,symbol?Math.ceil(measure.measureText(symbol).width)+28:0);
 const cap=drawings.some(d=>d.caption)?32:0;
 const widths=Array(cols).fill(0),heights=Array(rows).fill(0);
 drawings.forEach((d,i)=>{
  const c=i%cols,r=Math.floor(i/cols);
  widths[c]=Math.max(widths[c],d.width);heights[r]=Math.max(heights[r],d.h+cap);
 });
 const offsets=sizes=>{let pos=pad;return sizes.map(s=>{const v=pos;pos+=s+gap;return v})};
 const xs=offsets(widths),ys=offsets(heights);
 const width=xs.at(-1)+widths.at(-1)+pad,height=ys.at(-1)+heights.at(-1)+pad;
 const root=el('svg',{xmlns:NS,width,height,viewBox:'0 0 '+width+' '+height});
 const dark=background==='theme'&&state.dark;
 if(background!=='transparent')root.append(el('rect',{width,height,fill:dark?'#15212c':'white'}));
 function textAt(s,x,y){
  const t=el('text',{x,y,'text-anchor':'middle','font-size':18,'font-family':'sans-serif',fill:dark?'white':'black'});
  t.textContent=s;root.append(t);
 }
 drawings.forEach((d,i)=>{
  const c=i%cols,r=Math.floor(i/cols),cx=xs[c]+widths[c]/2,cy=ys[r]+(heights[r]-cap)/2;
  const g=el('g',{transform:'translate('+(cx-d.w/2-d.x)+' '+(cy-d.h/2-d.y)+')'});
  g.append(d.artwork);root.append(g);
  if(d.caption)textAt(d.caption,cx,ys[r]+heights[r]-7);
  if(symbol&&i<n-1){
   if(vertical)textAt(symbol,cx,ys[r+1]-gap/2+6);
   else if(c<cols-1)textAt(symbol,xs[c+1]-gap/2,cy+6);
  }
 });
 return {root,width,height};
}
async function exportGroup(chosen,ext,layout,opts={}){
 try{
  if(!chosen.some(p=>p.data.nodes.length||p.data.enclosures.length))throw Error(L('空白ページです','Blank page'));
  const scale=Number($('exportScale').value);
  const jobs=layout==='individual'?chosen.map(p=>[p]):[chosen];
  const outputs=jobs.map((group,i)=>({
   ...composePages(group,layout,opts),
   name:safeName(group.length===1?(layout==='individual'?String(i+1)+'-':'')+group[0].name:projectTitle||'ETS-pages')+'.'+ext
  }));
  for(const {root,width,height,name} of outputs){
   const blob=new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml;charset=utf-8'});
   if(ext==='svg'){download(blob,name);continue}
   if(width*scale>16000||height*scale>16000||width*height*scale*scale>64000000)throw Error(L('画像が大きすぎます。倍率を下げてください','Image too large. Reduce scale.'));
   const url=URL.createObjectURL(blob);
   try{
    const img=new Image();img.src=url;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=width*scale;canvas.height=height*scale;
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    const png=await new Promise(resolve=>canvas.toBlob(resolve));
    if(!png)throw Error('PNG');download(png,name);
   }finally{URL.revokeObjectURL(url)}
  }
 }catch(e){alert(e.message)}
}
$('pageExport').onclick=showPages;
let pasteExact=false;
window.addEventListener('keydown',e=>{
 if(dialog.open||e.isComposing||isDiagramShortcutBlocked(e))return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='v')pasteExact=e.shiftKey;
 if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&['PageUp','PageDown'].includes(e.key)){
  e.preventDefault();e.stopImmediatePropagation();jumpPage(e.key==='PageUp'?-1:1);
 }
},true);
window.addEventListener('keyup',()=>pasteExact=false);
window.addEventListener('blur',()=>pasteExact=false);
