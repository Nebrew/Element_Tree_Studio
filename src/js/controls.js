function syncGapControls(key){
 $(key).value=state[key];$(key+'Slider').value=state[key];
}
function applyGapValue(key,value){
 state[key]=value;
 if(key==='tierGap')state.nodes.forEach(n=>{if(!n.locked)n.y=tierY(n.tier)});
}
function bindGapControls(key){
 const number=$(key),slider=$(key+'Slider');
 let sliderEditing=false;
 const finish=()=>{
  if(!sliderEditing)return;
  sliderEditing=false;
  syncGapControls(key);
  if(key==='nodeGap')notify(tr('再描画すると新しい横間隔を適用します'));
 };
 number.onchange=()=>{
  const value=Number(number.value);
  if(!number.value||!Number.isFinite(value)||value<60||value>300){
   syncGapControls(key);return notify((key==='nodeGap'?tr('横の間隔'):tr('段の間隔'))+tr('は60〜300pxです'));
  }
  if(value!==state[key]){
   mutate(()=>applyGapValue(key,value));
   if(key==='nodeGap')notify(tr('再描画すると新しい横間隔を適用します'));
  }
  syncGapControls(key);
 };
 slider.oninput=()=>{
  const value=Number(slider.value);
  if(value===state[key])return;
  // Capture one undo snapshot for a continuous slider gesture.
  if(!sliderEditing){record();sliderEditing=true;}
  applyGapValue(key,value);number.value=value;changed();
 };
 slider.onchange=finish;
 slider.addEventListener('blur',finish);
 slider.addEventListener('pointercancel',finish);
}
for(const key of ['nodeGap','tierGap'])bindGapControls(key);
$('domainsVisible').onchange=()=>mutate(()=>state.domainsVisible=$('domainsVisible').checked);
$('autoRegionColor').onchange=()=>mutate(()=>state.autoRegionColor=$('autoRegionColor').checked);
$('regionColorMode').onchange=()=>mutate(()=>state.regionColorMode=$('regionColorMode').value);
for(const [kind,control] of [['V','presetRegionV'],['C','presetRegionC'],['CV','presetRegionCV'],['custom','presetRegionCustom']]){
 $(control).onchange=()=>{
  const color=$(control).value;
  if(!/^#[0-9a-f]{6}$/i.test(color))return notify(tr('色を選択してください'));
  mutate(()=>state.regionDefaultColors[kind]=color);
 };
}
$('regionCustomColor').onchange=()=>{
 if(!currentDomain())return;
 const color=$('regionCustomColor').value;
 mutate(()=>currentDomain().color=color);
};
$('regionAvoidOverlap').onchange=()=>mutate(()=>state.regionAvoidOverlap=$('regionAvoidOverlap').checked);
$('regionOverlapTolerance').oninput=()=>{$('regionOverlapValue').textContent=$('regionOverlapTolerance').value+' px'};
$('regionOverlapTolerance').onchange=()=>{
 const value=Number($('regionOverlapTolerance').value);
 if(!Number.isInteger(value)||value<0||value>50)return syncRegionOverlapControls();
 mutate(()=>state.regionOverlapTolerance=value);
};
bind('regionV',()=>createDomain('V'));bind('regionC',()=>createDomain('C'));bind('regionCV',()=>createDomain('CV'));bind('regionCustom',()=>createDomain(tr('領域')));$('regionList').onchange=()=>{chooseSelection('region',$('regionList').value||null,{keepNodes:true});updateSelectionModeHint();render()};
for(const [key,prop] of [...REGION_VALUE_FIELDS,['regionFill','fill']].filter(([key])=>key!=='regionLabel'))$(key).onchange=()=>{if(!currentDomain())return;const val=(prop==='pad'||prop==='fontSize')?Number($(key).value):prop==='fill'?$(key).checked:$(key).value;if(prop==='fontSize'&&(!Number.isFinite(val)||val<8||val>100)){regionEditor();return notify(tr('領域名の文字サイズは8〜100pxです'))}if(prop==='label'&&(!val.trim()||val.length>80)||prop==='pad'&&(!Number.isFinite(val)||val<4||val>150)){regionEditor();return notify(tr('ラベルは1〜80文字、余白は4〜150pxで指定してください'))}mutate(()=>currentDomain()[prop]=val)};
$('regionLabelInside').onchange=()=>{
 const domain=currentDomain();
 if(!domain)return;
 mutate(()=>{
  if($('regionLabelInside').checked)domain.labelInside=true;
  else delete domain.labelInside;
 });
};
$('regionLabelFrameAuto').onchange=()=>{
 const domain=currentDomain();
 if(!domain)return;
 const enabled=$('regionLabelFrameAuto').checked;
 if(enabled===(domain.labelFrameReserve===undefined))return;
 mutate(()=>setDomainLabelFrameAuto(domain,enabled));
};
$('regionFont').onchange=()=>{
 const domain=currentDomain();
 if(!domain)return;
 const font=$('regionFont').value;
 if(font!=='inherit'&&!FONT_NAMES.includes(font)){regionEditor();return;}
 mutate(()=>{
  // Omit the field in JSON when using the default, as in older diagrams.
  if(font==='inherit')delete domain.font;
  else domain.font=font;
 });
};
bind('regionSelect',selectDomainMembers);
bind('addMembers',()=>editMembership('add'));
bind('excludeMembers',()=>editMembership('exclude'));
bind('editMembers',()=>editMembership('edit'));
function deleteActiveDomain(){if(!currentDomain())return false;mutate(()=>{state.domains=state.domains.filter(d=>d.id!==domainId);domainId=null;keyboardFocusTarget='node'});return true}
bind('regionDelete',deleteActiveDomain);
bind('enclosureEditTargets',startEnclosureTargetEdit);
bind('enclosureTargetApply',()=>finishEnclosureTargetEdit(true));
bind('enclosureTargetCancel',()=>finishEnclosureTargetEdit(false));
$('enclosureFollow').onchange=()=>{
 const a=activeEnclosure();if(!a)return;
 const enable=$('enclosureFollow').checked;
 if(enable&&!a.targets.length){editor();return notify(tr('先に「囲む対象を変更」からノードを指定してください'));}
 mutate(()=>{if(enable){a.follow=true;rebaseEnclosureFollow(a);}else a.follow=false;});
};
bind('enclosureRefit',refitActiveEnclosure);
for(const [control,prop,low,high] of [
 ['enclosureAngle','rotation',-360,360],['enclosureWidth','w',20,20000],
 ['enclosureHeight','h',20,20000],['enclosureX','x',-1000000,1000000],
 ['enclosureY','y',-1000000,1000000],['enclosureStroke','strokeWidth',.5,30],
 ['enclosureOpacity','opacity',.1,1]]){
 $(control).onchange=()=>{
  const a=activeEnclosure();if(!a)return;
  const value=Number($(control).value);
  if(!Number.isFinite(value)||value<low||value>high){editor();return notify(tr('強調囲みの設定値が範囲外です'))}
  mutate(()=>{const current=activeEnclosure();if(current){current[prop]=value;rebaseEnclosureFollow(current);}});
 };
}
for(const [control,prop] of [['enclosureShape','shape'],['enclosureColor','color'],['enclosureLine','line']]){
 $(control).onchange=()=>{if(!activeEnclosure())return;mutate(()=>{const a=activeEnclosure();a[prop]=$(control).value;rebaseEnclosureFollow(a);})};
}

bind('tierUp',()=>shiftTier(-1));bind('tierDown',()=>shiftTier(1));$('nodeTier').onchange=()=>{const t=Number($('nodeTier').value);if(!Number.isInteger(t)||t<1||t>2000){editor();return notify(tr('段は1〜2000の整数です'))}if(selectedNodes().some(n=>!n.locked&&n.tier!==t))guideEvent('edit');mutate(()=>selectedNodes().filter(n=>!n.locked).forEach(n=>{n.tier=t;n.y=tierY(t)}))};for(const k of ['guides','verticalGuides','snap','verticalSnap'])$(k).onchange=()=>mutate(()=>state[k]=$(k).checked);
$('followNode').checked=followEnabled;
$('smoothFollow').checked=smoothFollowEnabled;
function syncFollowSwitches(){
 $('followNode').checked=followEnabled;
 $('smoothFollow').checked=smoothFollowEnabled;
 $('smoothFollow').disabled=!followEnabled;
}
function setFollowEnabled(enabled){
 followEnabled=!!enabled;
 if(!followEnabled){stopFollowAnimation(true);render();}
 syncFollowSwitches();
 try{localStorage.setItem(FOLLOW_PREF_KEY,String(followEnabled))}catch{}
}
$('followNode').addEventListener('change',()=>{
 setFollowEnabled($('followNode').checked);
 svg.focus({preventScroll:true});
});
$('smoothFollow').addEventListener('change',()=>{
 smoothFollowEnabled=$('smoothFollow').checked;
 if(!smoothFollowEnabled){stopFollowAnimation(true);render();}
 try{localStorage.setItem(FOLLOW_SMOOTH_PREF_KEY,String(smoothFollowEnabled))}catch{}
 svg.focus({preventScroll:true});
});
syncFollowSwitches();
bind('connect',()=>{setMode(mode==='connect'?'select':'connect');svg.focus({preventScroll:true})});bind('arrow',toggleAnnotation);bind('selectMode',ev=>{if(ev.isTrusted&&mode==='select'){setMode('connect');svg.focus({preventScroll:true});return}chooseSelection('node',selected);setMode('select');updateSelectionModeHint();svg.focus({preventScroll:true})});bind('emptyElementAdd',()=>add('','element'));bind('addEnclosure',createEnclosure);bind('remove',remove);bind('duplicate',duplicate);bind('component',component);bind('domainAll',selectDomainMembers);bind('all',()=>{chooseSelection('node',state.nodes.map(n=>n.id));updateSelectionModeHint();render()});bind('alignX',()=>align('x'));bind('alignY',()=>align('y'));bind('spaceX',()=>align('x',true));bind('spaceY',()=>align('y',true));bind('fit',fit);bind('zoomIn',()=>zoom(1/1.2));bind('zoomOut',()=>zoom(1.2));bind('resetView',()=>{stopFollowAnimation(true);fitMode=false;state.view={x:0,y:0,w:svg.clientWidth,h:svg.clientHeight};render()});bind('undo',()=>undo());bind('redo',()=>undo(true));bind('redraw',redrawLayout);bind('dark',()=>mutate(()=>state.dark=!state.dark));bind('help',()=>{selectHelpTab(0);$('helpDialog').showModal()});bind('closeHelp',()=>$('helpDialog').close());bind('guideFullList',()=>$('shortcutsDialog').showModal());
$('guideToggle').addEventListener('change',event=>{
 guideVisible=event.target.checked;
 try{localStorage.setItem(GUIDE_PREF_KEY,String(guideVisible))}catch{}
 renderShortcutGuide();
});
// Text fields disable drawing shortcuts; keep the context guide in sync with focus.
document.addEventListener('focusin',event=>{if(event.target.matches('input,textarea,select,[contenteditable]')){if(pendingTitleT){clearTimeout(pendingTitleT.timer);pendingTitleT=null;}renderShortcutGuide()}});
document.addEventListener('focusout',event=>{if(event.target.matches('input,textarea,select,[contenteditable]'))requestAnimationFrame(renderShortcutGuide)});

// Shortcut search uses the table already shown in the dialog as its source of truth.
const shortcutCategoryNames=['すべて','エレメント','領域','モード','選択','接続線','書式','表示','ファイル'];
let activeShortcutCategory='すべて';
const shortcutTables=[...$('shortcutsDialog').querySelectorAll('.shortcutGroups section')];
// Categories belong to each row, not to its position in the table.
// Adding a shortcut row therefore cannot shift the categories of later rows.
shortcutTables.forEach((section,groupIndex)=>{
 const fallback=['エレメント','選択','ファイル'][groupIndex];
 for(const row of section.querySelectorAll('tr')){
  if(!row.querySelector('td'))continue;
  if(!shortcutCategoryNames.includes(row.dataset.category)){
   console.warn(tr('ショートカットのカテゴリが未定義:'),row.textContent.trim());
   row.dataset.category=fallback;
  }
 }
});
const shortcutFilters=$('shortcutCategoryFilters');
for(const category of shortcutCategoryNames){
 const button=document.createElement('button');button.type='button';button.dataset.category=category;button.textContent=tr(category);
 button.setAttribute('aria-pressed',String(category===activeShortcutCategory));
 button.addEventListener('click',()=>{
  activeShortcutCategory=category;
  updateShortcutSearch();
 });
 shortcutFilters.append(button);
}
function normalizeShortcutQuery(value){return value.normalize('NFKC').toLocaleLowerCase('ja-JP').replace(/\s+/g,' ').trim()}
function updateShortcutSearch(){
 const raw=$('shortcutSearchInput').value,query=normalizeShortcutQuery(raw);
 let count=0;
 for(const section of shortcutTables){
  let found=0;
  for(const row of section.querySelectorAll('tr')){
   if(!row.querySelector('td'))continue;
   const matchCategory=activeShortcutCategory==='すべて'||row.dataset.category===activeShortcutCategory;
   const source=row.textContent+' '+tr(row.dataset.category||'');const aliases=source.replace(/Ctrl\/Cmd\+/g,'Ctrl+').concat(' ',source.replace(/Ctrl\/Cmd\+/g,'Cmd+'));
   const matchText=!query||normalizeShortcutQuery(source).includes(query)||normalizeShortcutQuery(aliases).includes(query)||normalizeShortcutQuery(row.dataset.category||'').includes(query);
   row.hidden=!(matchCategory&&matchText);
   if(!row.hidden){found++;count++;}
  }
  section.hidden=found===0;
 }
 for(const button of shortcutFilters.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.category===activeShortcutCategory));
 $('shortcutSearchClear').hidden=!raw;
 $('shortcutSearchResultCount').textContent=(uiLang==='en'?countOf(count,'shortcut'):`${count} 件のショートカット`);
 $('shortcutSearchEmpty').hidden=count>0;
}
$('shortcutSearchInput').addEventListener('input',updateShortcutSearch);
$('shortcutSearchClear').addEventListener('click',()=>{$('shortcutSearchInput').value='';updateShortcutSearch();$('shortcutSearchInput').focus()});
function resetShortcutSearch(){
 $('shortcutSearchInput').value='';activeShortcutCategory='すべて';updateShortcutSearch();
}
$('shortcutsDialog').addEventListener('close',resetShortcutSearch);

resetShortcutSearch();
bind('shortcuts',()=>{$('shortcutsDialog').showModal();$('shortcutSearchInput').focus({preventScroll:true})});bind('closeShortcuts',()=>$('shortcutsDialog').close());
bind('new',()=>addPage());
function filename(ext){return (state.title.trim()||'ElementTree').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')+'.'+ext}
function download(blob,name){let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();if(/\.(?:png|svg)$/i.test(name))guideEvent("image");setTimeout(()=>URL.revokeObjectURL(u),2000)}
