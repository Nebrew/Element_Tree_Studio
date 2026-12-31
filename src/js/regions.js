function createDomain(label){
 if(!selected.size)return notify(tr('領域に含めるノードを先に選択してください'));
 if(state.domains.length>=500)return notify(tr('領域は500個までです'));
 mutate(()=>{
  // The setting supplies an initial value only. Never link a region's color to its preset.
  const kind=['V','C','CV'].includes(label)?label:'custom';
  const color=!state.autoRegionColor?'auto':state.regionColorMode==='order'
   ?REGION_ORDER_COLORS[state.regionColorStep%REGION_ORDER_COLORS.length]
   :state.regionDefaultColors[kind];
  const d={id:id(),label,fontSize:24,members:[...selected],line:'dash',color,fill:false,pad:18,pos:'tl'};
  state.domains.push(d);if(label==='V'&&d.members.length>=3&&tutorialOpen&&!advanced&&tutorialStep===5)guide.domain=d.id;state.regionColorStep++;chooseSelection('region',d.id);
 });
 notify(tr('領域を作成しました。上部の「選択した項目」で編集できます'));
}
// Y: select a region, then choose one or more nodes, then Y again to assign/remove.
// The pending target lives outside state so a half-finished operation never enters JSON or Undo.
const REGION_VALUE_FIELDS=[['regionLabel','label'],['regionSize','fontSize'],['regionLine','line'],['regionColor','color'],['regionPad','pad'],['regionPos','pos']];
function syncRegionList(){
 if(!currentDomain())domainId=null;
 const list=$('regionList');
 list.replaceChildren();
 const empty=document.createElement('option');
 empty.value='';
 empty.textContent=tr('領域を選択（')+state.domains.length+(uiLang==='en'?')':'）');
 list.append(empty);
 state.domains.forEach((d,i)=>{
  const option=document.createElement('option');
  option.value=d.id;
  option.textContent=(i+1)+'. '+d.label+' · '+(uiLang==='en'?countOf(d.members.length,'node'):d.members.length+'ノード');
  list.append(option);
 });
 list.value=domainId||'';list.hidden=list.previousElementSibling.hidden=state.domains.length<2;
}
function regionEditor(){
 syncRegionList();
 const d=currentDomain();
 $('regionEditor').hidden=!d;
 if(!d)return;
 for(const [key,prop] of REGION_VALUE_FIELDS)if(key!=='regionLabel'||$(key).value!==String(d[prop]))$(key).value=d[prop];
 $('regionFill').checked=d.fill;
 $('regionFont').value=d.font??'inherit';
 $('regionLabelInside').checked=Boolean(d.labelInside);
 $('regionLabelFrameAuto').checked=d.labelFrameReserve===undefined;
 // A color created from a custom preset may not be present in the named-color menu.
 const colorMenu=$('regionColor');colorMenu.querySelectorAll('[data-custom-region-color]').forEach(o=>o.remove());
 if(![...colorMenu.options].some(o=>o.value===d.color)){
  const option=document.createElement('option');option.value=d.color;option.textContent=tr('カスタム（')+d.color+(uiLang==='en'?')':'）');option.dataset.customRegionColor='true';colorMenu.append(option);
 }
 colorMenu.value=d.color;$('regionCustomColor').value=d.color==='auto'?'#287dba':d.color;
 const b=domainRect(d),outsiders=state.nodes.filter(n=>!d.members.includes(n.id)&&n.x>=b.x&&n.x<=b.x+b.w&&n.y>=b.y&&n.y<=b.y+b.h);$('regionWarning').textContent=outsiders.length?tr('注意：所属していないノードが枠内に')+outsiders.length+tr('個あります。選択範囲や余白、配置を調整してください。'):tr('所属ノード：')+d.members.length+tr('個。枠はノードの移動に追従します。')}
function syncRegionOverlapControls(){
 $('regionAvoidOverlap').checked=state.regionAvoidOverlap;
 $('regionOverlapTolerance').disabled=!state.regionAvoidOverlap;
 $('regionOverlapTolerance').value=state.regionOverlapTolerance;
 $('regionOverlapValue').textContent=state.regionOverlapTolerance+' px';
}
function syncRegionColorControls(){
 $('autoRegionColor').checked=state.autoRegionColor;
 $('regionColorMode').value=state.regionColorMode;
 $('regionColorMode').disabled=!state.autoRegionColor;
 const fixed=state.regionColorMode==='fixed';
 $('regionModeSummary').textContent=tr(fixed?'種類別':'作成順');
 $('regionPresetColors').hidden=!fixed;
 for(const [kind,control] of [['V','presetRegionV'],['C','presetRegionC'],['CV','presetRegionCV'],['custom','presetRegionCustom']]){
  const create=$('region'+(kind==='custom'?'Custom':kind));
  create.classList.add('domainKind');
  create.style.setProperty('--kind',state.regionDefaultColors[kind]);
  $(control).value=state.regionDefaultColors[kind];$(control).disabled=!state.autoRegionColor;
 }
 $('regionColorHint').textContent=!state.autoRegionColor
  ?tr('オフ：新しい領域はテーマ追従色になります。既存領域は変更しません。')
  :fixed?tr('種類ごとの初期色を変更できます。新しい領域だけに適用し、作成済みの色は維持します。')
  :tr('青 → 赤紫 → 緑 → 紫の順に繰り返し着色します。作成済みの色は維持します。');
}
// Hints are derived from the same live mode/selection state as the key handlers.
// This is a global UI preference, not part of the diagram or Undo history.
function shortcutGuideModel(){
 const hint=(key,description)=>({key,description});
 const focused=document.activeElement;
 const inTextField=focused&&((focused.matches('input:not([type=checkbox]):not([type=radio]):not([type=color]):not([type=range]), textarea, select'))||focused.isContentEditable);
 if(inTextField){
  if(focused.id==='nodeText')return {title:tr('ラベル入力中'),items:[hint('Ctrl/Cmd+B/I/U/S',tr('部分書式')),hint('Shift+Enter',tr('改行')),hint('\\n',tr('改行記法')),hint('Enter',tr('編集終了'))]};
  if(focused.id==='regionLabel')return {title:tr('ラベル入力中'),items:[hint('Ctrl/Cmd+B/I/U/S',tr('部分書式')),hint('Enter',tr('編集終了'))]};
  if(focused.id==='title')return {title:tr('タイトル入力中'),items:[hint('Enter',tr('編集終了'))]};
  return {title:tr('入力中'),items:[]};
 }
 if(enclosureTargetEditingId)return {title:tr('Y：強調囲みの対象変更'),items:[hint(tr('Shift＋クリック'),tr('複数選択')),hint(tr('Shift＋矢印'),tr('選択を追加')),hint('Y',tr('囲む対象を確定')),hint('Esc',tr('中止'))]};
 if(mode==='connect'&&arrowOn)return {title:tr('説明矢印'),items:[hint('V',tr('接続モード')),hint('Enter',tr('始点 → 終点')),hint('Q',tr('選択へ'))]};
 if(mode==='connect'){
  if(!state.nodes.length)return {title:tr('接続モード'),items:[hint('Shift+F',tr('ノード追加')),hint('Q',tr('選択に戻る')),hint('Esc',tr('中断'))]};
  if(selected.size!==1)return {title:tr('接続モード'),items:[hint(tr('クリック'),tr('ノード選択')),hint('Q',tr('選択に戻る')),hint('Esc',tr('中断'))]};
  return {title:source?tr('接続：終点待ち'):tr('接続：始点待ち'),items:[hint(tr('WASD / 矢印'),tr('ノード移動')),hint('Enter',source?tr('接続・解除'):tr('始点を指定')),hint('Shift+9',tr('ノードの色切替')),hint('Q',tr('選択へ')),hint('Esc',tr('中断'))]};
 }

 if(selectionTarget==='region'){
  if(currentDomain())return {title:tr('領域選択'),items:[hint('Y',tr('所属ノードの追加・除外')),hint('Shift+9',tr('領域色')),hint('.',tr('線種')),hint(tr('WASD / 矢印'),tr('領域選択')),hint('Delete',tr('領域削除'))]};
  return {title:tr('領域選択'),items:[hint(tr('WASD / 矢印'),tr('領域を選択')),hint('Shift+Q',tr('選択切替'))]};
 }
 if(selectionTarget==='edge'){
  const e=edge();
  if(!e)return {title:tr('線選択'),items:[hint(tr('WASD / 矢印'),tr('接続線を選択')),hint('Shift+Q',tr('選択切替'))]};
  return {title:e.kind==='arrow'?tr('説明矢印選択'):tr('接続線選択'),items:e.kind==='arrow'?
   [hint('L','delinking'),hint('N','NG（×）'),hint('.',tr('線種変更')),hint('Shift+9',tr('色切替')),hint('Delete',tr('削除'))]:
   [hint('L','delinking'),hint('N','NG（×）'),hint('T',tr('三角形')),hint('P',tr('透明')),hint('.',tr('線種変更')),hint('Shift+9',tr('色切替'))]};
 }
 if(enclosureId&&activeEnclosure())return {title:tr('強調囲み選択'),items:[hint('Y',tr('囲む対象を変更')),hint('Shift+M',tr('対象に合わせ直す')),hint('Shift+: / Shift+Enter',tr('左右に5°回転・長押し可')),hint('Shift+[ / Shift+]',tr('10%拡大/縮小')),hint('Shift+D',tr('囲みを複製')),hint('Ctrl+C / Ctrl+V',tr('コピー・貼付')),hint(tr('ドラッグ'),tr('輪郭で移動')),hint(tr('四隅の点'),tr('サイズ調整')),hint('.',tr('線種を切替')),hint('Shift+9',tr('色を順次切替')),hint('Delete',tr('囲みを削除'))]};
 if(selected.size>1)return {title:(uiLang==='en'?countOf(selected.size,'node')+' selected':selected.size+'ノード選択'),items:[hint('Y',L('所属領域を編集','Edit domains')),hint('Shift+E',tr('強調囲みを追加')),hint(tr('Shift+矢印'),tr('複数選択を追加')),hint('Shift+: / Shift+Enter',tr('左右入替')),hint('Shift+9',tr('色を順次切替')),hint('Shift+D',tr('複製')),hint('Ctrl+B',tr('太字一括')),hint('Delete',tr('削除'))]};
 if(selected.size===1)return {title:tr('ノード選択'),items:[hint('Y',L('所属領域を編集','Edit domains')),hint('Shift+E',tr('強調囲みを追加')),hint('Enter',tr('ラベル編集')),hint('Ctrl+C',tr('コピー')),hint('Shift+: / Shift+Enter',tr('左右へ移動')),hint('Shift+9',tr('色を順次切替')),hint(tr('Shift+矢印'),tr('複数選択')),hint('Shift+D',tr('複製')),hint('Delete',tr('削除'))]};
 if(!state.nodes.length)return {title:tr('図が空です'),items:[hint('Shift+F',tr('空エレメント')),hint('Shift+A',tr('|A|追加')),hint('Shift+J',tr('JSON保存'))]};
 return {title:tr('未選択'),items:[hint('E',tr('最上位')),hint('Z / X',tr('左右端')),hint('R',tr('再描画')),hint('0',tr('100%表示'))]};
}
function renderShortcutGuide(){
 const bar=$('statusBar'),toggle=$('guideToggle');
 toggle.checked=guideVisible;
 bar.classList.toggle('guideOff',!guideVisible);
 // Preserve the bar height even when the guide is off.
 if(!guideVisible)return;
 const model=shortcutGuideModel(),items=$('shortcutGuideItems');
 if(![tr('入力中'),tr('ラベル入力中'),tr('タイトル入力中')].includes(model.title))model.items.push({key:'@',description:tr('追従切替')},{key:'ー',description:tr('PNG背景')},{key:'1–4',description:tr('モード選択')});
 $('shortcutGuideContext').textContent=model.title;
 items.replaceChildren();
 for(const item of model.items){
  const wrapper=document.createElement('span');wrapper.className='shortcutGuideItem';
  const key=document.createElement('kbd');key.textContent=item.key;
  const desc=document.createElement('span');desc.textContent=item.description;
  wrapper.append(key,desc);items.append(wrapper);
 }
}
function renderDiagram(){
 drawGuides();
 document.body.classList.toggle('dark',state.dark);
 svg.setAttribute('viewBox',cameraViewBox(followDisplayView||state.view));
 drawing.replaceChildren();
 renderScene(drawing,state.nodes,state.edges,{mode:'preview'});
 renderChanges();
}
function updateDiagramStatus(){
 $('status').textContent=(uiLang==='en'?`${countOf(state.nodes.length,'node')} · ${countOf(state.edges.length,'connection')} · ${selected.size} selected`:`${state.nodes.length} ノード · ${state.edges.length} 接続 · ${selected.size} 選択`)+
  (enclosureId?tr(' · 強調囲みを選択中'):'')+
  (edgeId?tr(' · 接続を選択中'):'')+
  (domainId?tr(' · 領域を編集中'):'')+
  (enclosureTargetEditingId?tr(' · Y：強調囲みの対象を選択中'):'')+
  (mode==='select'&&selectionTarget!=='node'?' · '+(selectionTarget==='region'?tr('領域'):tr('線'))+(uiLang==='en'?' selection mode':'選択モード'):'');
}
function updateHistoryControls(){
 $('undo').disabled=!undoStack.length;
 $('redo').disabled=!redoStack.length;
 updateSaveStatus();
}
function updateAlignmentControls(){
 for(const k of ['alignX','alignY','spaceX','spaceY','mirrorX']){
  $(k).disabled=selected.size<2;
  $(k).title=(selected.size<2?tr('Shift＋クリックで2つ以上のノードを選択してください'):k==='mirrorX'?tr('左右反転'):'')+(k==='mirrorX'?' (H)':'');
 }
}
function render(){
 // Invalidate derived geometry before any inspector or drawing reads it.
 domainRectCache=null;
 $('domainsVisible').checked=state.domainsVisible!==false;
 syncRegionOverlapControls();
 syncRegionColorControls();
 regionEditor();
 renderDiagram();
 updateDiagramStatus();
 renderShortcutGuide();
 updateHistoryControls();
 updateAlignmentControls();
 editor();
 queueGuide();
}
function sync(){
 domainRectCache=null;
 for(const k of ['title','notes','headStyle','elementFont','labelCenter'])$(k).value=state[k];
 $('bars').checked=state.bars;
 $('guides').checked=state.guides;
 $('verticalGuides').checked=state.verticalGuides;
 $('snap').checked=state.snap;
 $('verticalSnap').checked=state.verticalSnap;
 for(const k of ['tierGap','nodeGap'])syncGapControls(k);
 $('domainsVisible').checked=state.domainsVisible!==false;
 syncRegionColorControls();
 render();
}
// v1.54: Each inspector updater owns one selection type.  No panel or input is
// rebuilt here: maintaining the same DOM nodes preserves focus and caret state.
// Selection state and workflow transitions remain managed by chooseSelection().
function editorContext(){
 const enclosure=activeEnclosure();
 const nodes=enclosure?[]:selectedNodes();
 const connection=enclosure?null:edge();
 const regionActive=!enclosure&&mode==='select'&&
  (selectionTarget==='region'||(currentDomain()&&keyboardFocusTarget==='region'&&!connection));
 const region=regionActive?currentDomain():null;
 return {enclosure,nodes,connection,regionActive,region};
}
function updateEditorVisibility(ctx){
 const {enclosure,nodes,connection,regionActive}=ctx;
 $('regionTopEditor').hidden=!regionActive;
 $('enclosureEditor').hidden=!enclosure;
 $('enclosureTargetPicker').hidden=!enclosureTargetEditingId;
 $('nodeEditor').hidden=regionActive||!nodes.length;
 $('memberActions').hidden=$('nodeEditor').hidden||mode!=='select'||!state.domains.length||!!enclosureTargetEditingId;
 $('lockField').hidden=$('nodeEditor').hidden||!!enclosureTargetEditingId;
 const levels=nodes.map(n=>n.blur||0);
 $('nodeBlur').checked=!!levels.length&&levels.every(Boolean);
 $('nodeBlur').indeterminate=!$('nodeBlur').checked&&levels.some(Boolean);
 $('blurLevel').hidden=!$('nodeBlur').checked;
 $('blurStrength').value=levels[0]||3;
 $('blurValue').value=levels.every(v=>v===levels[0])?$('blurStrength').value:'—';
 const allLocked=nodes.length>0&&nodes.every(n=>n.locked);
 $('lockPosition').checked=allLocked;
 $('lockPosition').indeterminate=!allLocked&&nodes.some(n=>n.locked);
 $('nodeTier').disabled=allLocked;
 $('edgeEditor').hidden=regionActive||!connection;
 $('colorEditor').hidden=regionActive||(!nodes.length&&!connection);
 $('noSelectionHint').hidden=!!enclosureTargetEditingId||regionActive||
  !!nodes.length||!!connection||!!enclosure;
}
function updateEditorSelectionInfo(ctx){
 if(enclosureTargetEditingId){
  const picked=selectedNodes();
  $('enclosureTargetSelectionInfo').textContent=tr('現在の選択：')+(uiLang==='en'?countOf(picked.length,'node'):picked.length+'ノード')+
   (picked.length?'（'+picked.slice(0,5).map(n=>n.text||tr('空ラベル')).join('、')+
   (picked.length>5?tr(' ほか'):'')+'）':tr('（ノードを選択してください）'));
 }
 const {enclosure,nodes,connection,regionActive,region}=ctx;
 $('selectionInfo').textContent=enclosureTargetEditingId?tr('囲む対象を選択中'):
  enclosure?tr('強調囲みを編集中'):
  region?tr('領域「')+region.label+tr('」を編集中'):
  regionActive?tr('領域を選択'):
  connection?tr('接続を編集中'):
  nodes.length?(uiLang==='en'?countOf(nodes.length,'node')+' selected':`${nodes.length} ノードを選択`):tr('未選択');
}
function updateNodeEditor(nodes){
 if(!nodes.length)return;
 const n=nodes[0];
 $('nodeTier').value=n.tier;
 if($('nodeText').value!==n.text)$('nodeText').value=n.text;
 $('nodeText').disabled=nodes.length!==1;
 syncInlineFormatButtons('nodeText',nodes.length===1);
 $('nodeSize').value=n.size;
 $('nodeFont').value=nodes.every(item=>(item.font||'inherit')===(n.font||'inherit'))?(n.font||'inherit'):'mixed';
 for(const k of ['head','bold','italic','smallCaps','underline','strike'])$(k).checked=n[k];
 $('box').value=n.box;
 const elements=nodes.filter(q=>q.kind==='element');
 $('nodeBarsField').hidden=!elements.length;
 $('nodeHideBars').checked=elements.length>0&&elements.every(q=>q.hideBars===true);
 $('nodeHideBars').indeterminate=elements.some(q=>q.hideBars===true)&&
  !elements.every(q=>q.hideBars===true);
}
function updateEdgeEditor(connection){
 if(!connection)return;
 const e=connection;
 $('edgeInfo').textContent=(uiLang==='en'?`${node(e.from).text} → ${node(e.to).text}${e.kind==='arrow'?' (annotation arrow)':''}`:`${node(e.from).text} → ${node(e.to).text}${e.kind==='arrow'?'（説明矢印）':''}`);
 $('lineStyle').value=e.style;
 $('delink').checked=e.delink;
 $('delink').disabled=isTriangle(e);
 $('ngMark').checked=e.ng===true;
 $('ngMark').disabled=isTriangle(e);
 $('ngRotate').checked=e.ngRotate!==false;
 $('ngRotate').disabled=isTriangle(e)||!e.ng;
 $('vertical').checked=e.vertical;
 $('edgeShapeEditor').hidden=e.kind==='arrow';
 $('edgeShape').value=e.shape||'line';
 $('triangleEditor').hidden=!isTriangle(e);
 $('triangleWidth').value=e.triangleWidth??80;
 $('triangleGap').value=e.triangleGap??10;
}
function updateEnclosureEditor(enclosure){
 if(!enclosure)return;
 const a=enclosure;
 $('enclosureFollow').checked=a.follow;
 $('enclosureFollow').disabled=!a.targets.length;
 const targets=a.targets.map(node).filter(Boolean);
 const labels=targets.slice(0,4).map(n=>(n.text||tr('空ラベル')).replace(/\n/g,' ').replace(/\\n/g,' ').slice(0,18));
 $('enclosureTargetsInfo').textContent=tr('囲む対象：')+(uiLang==='en'?countOf(targets.length,'node'):targets.length+'ノード')+
  (labels.length?'（'+labels.join('、')+(targets.length>4?tr(' ほか'):'')+'）':tr('（未設定）'));
 $('enclosureTargetsInfo').title=targets.map(n=>n.text||tr('空ラベル')).join(' / ');
 $('enclosureRefit').disabled=!a.targets.length;
 for(const [k,p] of [
  ['enclosureShape','shape'],['enclosureAngle','rotation'],
  ['enclosureWidth','w'],['enclosureHeight','h'],
  ['enclosureX','x'],['enclosureY','y'],
  ['enclosureStroke','strokeWidth'],['enclosureOpacity','opacity'],
  ['enclosureLine','line']
 ])$(k).value=a[p];
 $('enclosureAutoColorHint').hidden=a.color!=='auto';
 $('enclosureColor').value=a.color==='auto'?'#939393':a.color;
 syncEnclosureSwatches(a.color);
}
function editor(){
 const ctx=editorContext();
 updateEditorVisibility(ctx);
 updateEditorSelectionInfo(ctx);
 updateNodeEditor(ctx.nodes);
 updateEdgeEditor(ctx.connection);
 updateEnclosureEditor(ctx.enclosure);
 syncAnnotations?.();refreshSegments?.();
}

// Entering connection mode must not inherit a region or line as the active
// selection. Use the previous selection to find a sensible starting node so
// WASD/arrow and Enter work immediately, including after Shift+Q navigation.
function connectFocusNode(){
 const current=focusedSelectionNode();
 if(current)return current;
 if(selectionTarget==='edge'&&edge())return node(edge().from)||node(edge().to);
 if(selectionTarget==='region'&&currentDomain()){
  const members=currentDomain().members.map(node).filter(Boolean);
  return members.sort((a,b)=>a.y-b.y||a.x-b.x)[0]||null;
 }
 return state.nodes.slice().sort((a,b)=>a.y-b.y||a.x-b.x)[0]||null;
}
function setMode(m,redraw=true){
 if(mode==='connect'&&m==='select'&&!selected.size&&state.nodes.length&&redraw)chooseSelection('node',highestNode().id);
 if(m!=='select')enclosureTargetEditingId=null;

 const target=m==='connect'?connectFocusNode():null;
 mode=m;source=null;
 if(m!=='select')chooseSelection('node',m==='connect'?(target?.id||null):[...selected]);
 for(const [bid,v] of [['connect','connect'],['selectMode','select']])$(bid).classList.toggle('active',m===v);
 updateSelectionModeHint();if(redraw)render();
}
function updateSelectionModeHint(){
 const regionMode=mode==='select'&&selectionTarget==='region';
 const edgeMode=mode==='select'&&selectionTarget==='edge';
 $('selectMode').textContent=regionMode?tr('選択モード（領域）'):edgeMode?tr('選択モード（線）'):tr('選択モード');


 $('modeHint').textContent=regionMode
  ?tr('領域選択：WASD／矢印で移動、Enterでラベル編集、Delete／Backspaceで削除。Shift＋Qで線選択へ。')
  :edgeMode
  ?tr('線選択：WASD／矢印で移動。L：delinking、N：NG（×）、T：三角形、P：透明（プレビューでは紫色）、.：線種切替、Delete／Backspace：削除。Shift＋Qでノード選択へ。')
  :mode==='select'
  ?tr('ノード選択：Eで最上位、WASD／矢印で移動、Enterでラベル編集。Shift＋Qで領域選択へ。')
  :mode==='connect'?tr('クリック、またはノードを選択してEnterで始点を指定 → WASD／矢印で移動してEnterで接続／解除。選択ノードはShift+9で色変更。Qで選択モードへ。Escで中断。')
  :tr('矢印の始点 → 終点の順にクリック。Qキーで接続モードへ。');
}
