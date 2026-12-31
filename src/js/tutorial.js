const PAGE_STEPS=[{"title": "1. ページを複製する", "purpose": "図のあるページから始めます。", "instructions": ["下部の ⧉ を押します。"], "expected": "同じ図のコピーに移動します。", "tip": "図が空なら先に基本編で作図してください。", "shortcuts": []}, {"title": "2. コピーを編集する", "purpose": "複製先だけを変更します。", "instructions": ["接続線を選びます。", "delinking をオンにします。"], "expected": "選択した線に二重斜線が付きます。", "tip": "元のページはそのままです。", "shortcuts": [["L", "二重斜線を切り替える"]]}, {"title": "3. 前ページを透過表示する", "purpose": "前の図を薄く重ねます。", "instructions": ["「前ページを透過表示」をオンにします。"], "expected": "前の図と位置を比較できます。", "tip": "コピー側のノードを少し動かすと位置の違いが見えます。", "shortcuts": [["O", "透過表示"]]}, {"title": "4. 差分を見る", "purpose": "変更箇所を確認します。", "instructions": ["「差分表示」をオンにします。"], "expected": "変更した接続線が青で示されます。", "tip": "同じ段の位置変更は初期設定では比較しません。", "shortcuts": [["I", "差分表示"]]}, {"title": "5. 一括出力", "purpose": "複数ページの出力方法を確認します。", "instructions": ["左下の「ページ」を開きます。"], "expected": "対象ページと配置を選んでPNGまたはSVGで出力できます。", "tip": "実演中は出力しません。", "shortcuts": []}];
const BASIC_STEPS=[
{"title": "1. 投射と段の変更", "purpose": "上下の |A| と下段の |U| を作ります。", "instructions": ["左の |A| をダブルクリックします。", "上の |A| が選ばれた状態で |U| を追加します。", "|U| を下の |A| と同じ段までドラッグします。"], "expected": "下の |A| の右に |U| が並びます。", "tip": "投射は同じボタンを350ミリ秒以内に2回押すと作れます。", "shortcuts": [["Shift + A × 2", "投射を作成"], ["Shift + U", "|U| を追加"], ["Shift + ]", "1段下げる"]]},
{"title": "2. 接続線と元に戻す", "purpose": "上の |A| と |U| を結びます。", "instructions": ["接続モードで上の |A|、|U| の順に選びます。", "同じ2点を再び選んで接続線を削除します。", "「元に戻す」で削除した線を復元します。", "選択モードに戻ります。"], "expected": "上の |A| から下の2つへ線が伸びます。", "tip": "「元に戻す」は直前の編集を取り消します。", "shortcuts": [["4", "接続モード"], ["Ctrl / ⌘ + Z", "元に戻す"], ["1", "選択モード"]]},
{"title": "3. 位置と書式の編集", "purpose": "文字サイズなどを変更できます。", "instructions": ["下の |A| を選択します。", "左に少しドラッグします。", "上部で文字サイズを変更し、Enterで確定します。", "「元に戻す」で文字サイズを戻します。"], "expected": "移動した位置はそのままで文字サイズが戻ります。", "tip": "書式は上部の「選択した項目」で変更できます。", "shortcuts": [["Ctrl / ⌘ + Z", "元に戻す"]]},
{"title": "4. 再描画・整列", "purpose": "接続を保ったまま、ノードの横位置を整えます。", "instructions": ["上部の「再描画・整列」を押します。"], "expected": "段と接続はそのままで、横の間隔や枝の傾きが調整されます。", "tip": "整列済みの図や位置を固定したノードは動かないことがあります。", "shortcuts": [["R", "図を整列する"]]},
{"title": "5. 構造の移動と左右反転", "purpose": "構造全体をまとめて操作します。", "instructions": ["上の |A| を選び、「構造全体を選択」を押します。", "選択したノードを1段下までドラッグします。", "「左右反転」を押します。"], "expected": "下段の左に |U|、右に |A| が並びます。", "tip": "「1段下げる」でもまとめて移動できます。", "shortcuts": [["C", "構造全体を選択"], ["H", "左右反転"]]},
{"title": "6. V領域の作成", "purpose": "3つのノードをまとめて囲みます。", "instructions": ["構造全体を選択した状態で、右の「＋ V領域」を押します。"], "expected": "Vの枠に3つのノードが入ります。", "tip": "選択が外れた場合はノードを1つ選んで C を押します。", "shortcuts": [["Shift + V", "V領域を作成"]]},
{"title": "7. 図を保存する", "purpose": "編集用のJSONと画像の出力を確認します。", "instructions": ["「JSON保存」で図を保存します。", "PNGまたはSVGで画像を書き出します。", "画像出力設定で背景や余白を調整します。"], "expected": "JSONは後で開いて編集できます。", "tip": "実演ではファイルを保存しません。", "shortcuts": [["Shift + J", "JSON保存"], ["Shift + P", "PNGを書き出す"], ["Shift + X", "SVGを書き出す"]]}
];
const EDGE_STEPS=[{"title": "1. 接続線を選び、線種を変える", "purpose": "2つのノードを結ぶ線を使います。線がなければ基本編の手順で接続してください。", "instructions": ["選択モードで接続線をクリックします。", "上部の「線種」で「破線」を選びます。"], "expected": "選んだ接続線が破線になります。", "tip": "線を選ぶと、上部にその線の設定が表示されます。", "shortcuts": [["1", "選択モードに戻る"]]}, {"title": "2. 線上の記号を切り替える", "purpose": "同じ接続線で二重斜線と×印を試します。", "instructions": ["接続線を選び、delinking をオンにします。", "NG をオンにして×印に切り替えます。", "「×印を線の角度に合わせる」をオフにします。"], "expected": "二重斜線が×印に替わり、×印の向きが線の傾きに依存しなくなります。", "tip": "角度の設定はNGの×印だけに適用されます。", "shortcuts": [["L", "二重斜線を切り替える"], ["N", "×印を切り替える"]]}, {"title": "3. 接続を垂直に保つ", "purpose": "異なる段のノードを結ぶ線を使います。", "instructions": ["接続線を選び、NG をオフにします。", "「垂直接続を維持」をオンにします。"], "expected": "両端のノードが同じ横位置にそろいます。", "tip": "固定位置が異なる場合は先に位置の固定を解除してください。", "shortcuts": [["F", "ノードの位置固定を切り替える"]]}];
let advanced=demoEntry&&pageCourse?'pages':!!demoEntry&&edgeCourse;
let TUTORIAL_STEPS=advanced==='pages'?PAGE_STEPS:advanced?EDGE_STEPS:BASIC_STEPS;
function switchCourse(edges){
 advanced=edges;TUTORIAL_STEPS=edges==='pages'?PAGE_STEPS:edges?EDGE_STEPS:BASIC_STEPS;
 tutorialStep=0;clearGuide();startGuide();renderTutorial();$('tutorialBody').scrollTop=0;
}
$('basicsCourse').onclick=()=>switchCourse(false);
$('edgesCourse').onclick=()=>switchCourse(true);
$('pagesCourse').onclick=()=>switchCourse('pages');
let tutorialStep=0,tutorialOpen=false,tutorialCollapsed=false;
// Transient guidance only. Initial settings activation runs before guide initialization.
var guide;
function startGuide(){
 guide={ids:{},step:-1,checked:TUTORIAL_STEPS.map(()=>new Set())};
}
// Record observed practice actions separately from diagram snapshots and undo.
function guideEvent(action,id){
 if(!guide||!tutorialOpen||tutorialCollapsed)return;
 if(advanced==='pages'){
  if((action==='copy'&&tutorialStep===0)||(action==='pages'&&tutorialStep===4))guide.checked[tutorialStep].add(0);
  queueGuide();
 }
 if(advanced)return;
 const done=guide.checked[tutorialStep];
 if(tutorialStep===2){
  if(['pick','drag','size'].includes(action))done.add(0);
  if(action==='drag')done.add(1);
  if(action==='size'){done.add(2);done.delete(3)}
  if(action==='sizeUndo'&&done.has(2))done.add(3);
 }
 if(tutorialStep===3&&action==='align')done.add(0);
 if(tutorialStep===1&&action==='lineDelete'){done.add(0);done.add(1);done.delete(2)}
 if(tutorialStep===1&&action==='lineUndo')done.add(2);
 if(tutorialStep===4&&action==='mirror'&&selected.size>=3)done.add(2);
 if(tutorialStep===6){
  const index=['save','image','settings'].indexOf(action);
  if(index>=0)done.add(index);
 }
 queueGuide();
}
function clearGuide(){
 document.querySelectorAll('.etsGuide').forEach(el=>el.classList.remove('etsGuide'));
 drawing.querySelectorAll('[data-guide-ring]').forEach(el=>el.remove());
 $('tutorialPanel').classList.remove('guideLeft','guideNarrow','guideRight');
 $('tutorialInstructions').querySelectorAll('[aria-current]').forEach(el=>el.removeAttribute('aria-current'));
 if(guide)guide.last=null;
}
function queueGuide(){
 if(!guide||!tutorialOpen||guide.frame)return;
 guide.frame=requestAnimationFrame(()=>{
  guide.frame=0;
  if(!tutorialOpen||tutorialCollapsed){clearGuide();return}
  updateGuide();
 });
}
function updateGuide(){
 if(guide.step!==tutorialStep){
  guide.step=tutorialStep;guide.last=null;
 }
 const panel=$('tutorialPanel'),targets=[],rings=[];
 const element=s=>[...$('elements').children].find(b=>b.textContent==='|'+s+'|');
 const pair=['U','A'].map(s=>node(guide.ids[s])||state.nodes.find(n=>n.text===s));
 const [u,lower]=pair;
 const upper=node(guide.ids.upper)||state.nodes.find(n=>n.text==='A'&&n!==lower&&n.tier<lower.tier);
 const trio=[u,lower,upper].filter(Boolean);
 const linkedPair=(a,b)=>a&&b&&state.edges.some(e=>e.kind==='tree'&&((e.from===a.id&&e.to===b.id)||(e.to===a.id&&e.from===b.id)));
 const buttons=(...ids)=>targets.push(...ids.map(id=>typeof id==='string'?$(id):id));
 const mark=ns=>{
  for(const n of ns)if(n)rings.push(n);
  if(!rings.length)buttons('stage');
 };
 const done=guide.checked[tutorialStep];
 const check=(i,yes)=>yes?done.add(i):done.delete(i);
 if(advanced==='pages'){
  const line=edge();
  if(tutorialStep===0)buttons(tabs.querySelector('button:nth-last-child(2)'));
  if(tutorialStep===1){
   if(line)done.add(0);
   if(line?.delink)done.add(1);
   buttons(line?$('delink').closest('label'):'stage');
  }
  if(tutorialStep===2||tutorialStep===3){
   const control=$(tutorialStep===2?'previousToggle':'diffToggle');
   check(0,control.checked);buttons(control.closest('label'));
  }
  if(tutorialStep===4)buttons(tabs.firstElementChild);
 }else if(advanced){
  const line=edge();
  if(!line)buttons(mode!=='select'?'selectMode':state.edges.length?'stage':'connect');
  else if(tutorialStep===0){
   done.add(0);check(1,line.style==='dash');buttons('lineStyle');
  }else if(tutorialStep===1){
   if(line.delink)done.add(0);
   if(line.ng){done.add(0);done.add(1)}
   check(2,line.ng&&!line.ngRotate);
   buttons($(line.ng?'ngRotate':done.has(0)?'ngMark':'delink').closest('label'));
  }else{
   check(0,!line.ng);check(1,line.vertical);
   buttons($(line.ng?'ngMark':'vertical').closest('label'));
  }
 }else switch(tutorialStep){
  case 0:
   check(0,linkedPair(upper,lower));check(1,node(guide.ids.U));
   check(2,done.has(1)&&lower&&u.tier===lower.tier);
   if(!done.has(0))buttons(element('A'));
   else if(!done.has(1))buttons(element('U'));
   else if(!done.has(2)){
    mark([u]);
   }
   break;
  case 1:{
   const joined=linkedPair(upper,u);
   if(joined)done.add(0);
   check(3,done.has(2)&&joined&&mode==='select');
   if(!joined&&done.has(1)&&guide.deletedEdge===undoStack.at(-1))buttons('undo');
   else if(joined&&done.has(2))buttons('selectMode');
   else if(mode!=='connect')buttons('connect');
   else mark([source===upper?.id?u:upper]);
   break;
  }
  case 2:
   if(mode!=='select')buttons('selectMode');
   else if(!done.has(0))mark([lower]);
   else if(!done.has(1))mark([lower]);
   else if(!done.has(2))buttons('nodeSize');
   else if(!done.has(3))buttons('undo');
   break;
  case 3:buttons('redraw');break;
  case 4:{
   const group=trio.length===3&&trio.every(n=>selected.has(n.id));
   if(group&&!guide.groupStart)guide.groupStart=new Map(trio.map(n=>[n.id,n.tier]));
   if(group)done.add(0);
   if(group&&trio.every(n=>n.tier===guide.groupStart.get(n.id)+1))done.add(1);
   if(!group){if(selected.size)buttons('component');else mark([upper])}
   else if(!done.has(1))mark(trio);
   else buttons('mirrorX');
   break;
  }
  case 5:{
   check(0,state.domains.some(d=>d.id===guide.domain&&d.members.length>=3));
   if(selected.size>=3)buttons('regionV');
   else if(selected.size)buttons('component');
   else mark([upper]);
   break;
  }
  case 6:
   if(!done.has(0))buttons($('filePanel').hidden?'fileTab':'save');
   break;
 }
 const required=tutorialStep===6?1:TUTORIAL_STEPS[tutorialStep].instructions.length;
 const line=Array.from({length:required},(_,i)=>i).find(i=>!done.has(i));
 if(line===undefined){
  targets.length=0;rings.length=0;buttons('tutorialNext');
 }
 // Follow only the intended target. Never move keyboard focus or the drawing camera.
 const signature=[tutorialStep,line,...targets.map(t=>t.id||t.textContent),...rings.map(n=>n.id)].join('|');
 const changed=guide.last!==signature;
 guide.last=signature;
 const area=svg.getBoundingClientRect();
 const narrow=area.width<910&&tutorialStep<6;
 panel.classList.toggle('guideNarrow',narrow);
 panel.classList.toggle('guideLeft',!narrow&&tutorialStep<6);
 const focus=rings[0];
 if(focus&&area.width>0&&!gesture){
  const view=followDisplayView||state.view;
  const onLeft=(focus.x-view.x)/view.w<.46;
  panel.classList.toggle('guideRight',onLeft);
 }else if(!focus)panel.classList.remove('guideRight');
 const items=$('tutorialInstructions').children;
 for(const [i,item] of Array.from(items).entries()){
  item.toggleAttribute('data-checked',done.has(i));
  if(tutorialStep===6&&i>0)item.dataset.optional=uiLang==='ja'?'任意':'Optional';
  if(i===line)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
 }
 drawing.querySelectorAll('[data-guide-ring]').forEach(el=>el.remove());
 const groups=new Map([...drawing.querySelectorAll('[data-node]')].map(g=>[g.dataset.node,g]));
 for(const n of rings){
  const group=groups.get(n.id);if(!group)continue;
  const box=group.getBoundingClientRect();
  if(box.right<area.left||box.left>area.right||box.bottom<area.top||box.top>area.bottom){
   buttons('fit');continue;
  }
  const d=dims(n);
  group.append(el('rect',{'data-guide-ring':'',x:-d.left-7,y:-d.h/2-7,width:d.w+14,height:d.h+14,rx:9}));
 }
 document.querySelectorAll('.etsGuide').forEach(t=>{if(!targets.includes(t))t.classList.remove('etsGuide')});
 for(const t of targets)t.classList.add('etsGuide');
 if(changed&&line===undefined){
  const body=$('tutorialBody'),item=items[required-1];
  body.scrollTop+=item.getBoundingClientRect().top-body.getBoundingClientRect().top-8;
 }
 if(changed&&items[line]&&(tutorialStep||line)){
  const body=$('tutorialBody');
  const offset=items[line].getBoundingClientRect().top-body.getBoundingClientRect().top;
  if(offset<0||offset+items[line].offsetHeight>body.clientHeight-44)body.scrollTop+=offset-8;
 }
 if(changed&&!gesture){
  const target=targets.find(t=>t!==$('tutorialNext'))||(rings.length?svg:null);
  if(target&&!target.closest('#tutorialPanel'))target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 }
}

function renderTutorial(){
 queueGuide();
 const panel=$('tutorialPanel'),step=TUTORIAL_STEPS[tutorialStep];
 panel.hidden=!tutorialOpen;
 panel.dataset.collapsed=String(tutorialCollapsed);
 $('tutorial').setAttribute('aria-expanded',String(tutorialOpen));
 $('tutorial').classList.toggle('active',tutorialOpen);
 $('tutorialCollapse').setAttribute('aria-expanded',String(!tutorialCollapsed));
 $('tutorialCollapse').setAttribute('aria-label',tutorialCollapsed?tr('チュートリアルを展開する'):tr('チュートリアルを折りたたむ'));
 $('tutorialCollapse').title=tutorialCollapsed?tr('展開'):tr('折りたたむ');
 $('tutorialCollapse').textContent=tutorialCollapsed?'+':'−';
 $('tutorialCount').textContent=(tutorialStep+1)+' / '+TUTORIAL_STEPS.length;
 const track=$('tutorialProgressTrack');
 $('basicsCourse').textContent=uiLang==='ja'?'基本編':'Basics';
 $('edgesCourse').textContent=uiLang==='ja'?'応用・接続線':'Connections';
 $('basicsCourse').setAttribute('aria-pressed',String(!advanced));
 $('edgesCourse').setAttribute('aria-pressed',String(advanced===true));
 $('pagesCourse').textContent=uiLang==='ja'?'応用・ページ':'Pages';
 $('pagesCourse').setAttribute('aria-pressed',String(advanced==='pages'));
 const count=TUTORIAL_STEPS.length;
 track.setAttribute('aria-valuemax',count);track.style.gridTemplateColumns='repeat('+count+',1fr)';
 if(track.children.length!==count)track.replaceChildren(...TUTORIAL_STEPS.map(()=>document.createElement('span')));
 track.setAttribute('aria-valuenow',String(tutorialStep+1));
 [...track.children].forEach((part,index)=>part.classList.toggle('done',index<=tutorialStep));
 $('tutorialStepTitle').textContent=tr(step.title);
 $('tutorialPurpose').textContent=tr(step.purpose);
 $('tutorialInstructions').replaceChildren(...step.instructions.map(instruction=>{const li=document.createElement('li');li.textContent=tr(instruction);return li;}));
 $('tutorialExpected').textContent=tr(step.expected);
 $('tutorialTip').textContent=tr(step.tip);
 $('tutorialShortcutsList').replaceChildren(...step.shortcuts.map(([combo,description])=>{
  const li=document.createElement('li'),key=document.createElement('kbd'),meaning=document.createElement('span');
  key.textContent=tr(combo);meaning.textContent=tr(description);li.append(key,meaning);return li;
 }));
 $('demoStart').textContent=uiLang==='ja'?'▶ 自動実演':'▶ Demo';
 $('tutorialPrev').disabled=tutorialStep===0;
 $('tutorialNext').textContent=tutorialStep===TUTORIAL_STEPS.length-1?tr('完了'):tr('次へ →');
}
function openTutorial(){workspace.classList.remove('hideLeft','hideRight');syncPanels();tutorialOpen=true;tutorialCollapsed=false;startGuide();renderTutorial();$('tutorialHeading').focus({preventScroll:true});}
function closeTutorial(){tutorialOpen=false;clearGuide();renderTutorial();$('tutorial').focus({preventScroll:true});}
function toggleTutorial(){if(tutorialOpen)closeTutorial();else openTutorial();}
// Keep wheel events on the tutorial separate from zooming the SVG preview.
// The body scrolls natively; when the pointer is on the panel header, scroll
// the body explicitly so the entire tutorial surface behaves consistently.
$('tutorialPanel').addEventListener('wheel',event=>{
 if(!tutorialOpen||tutorialCollapsed)return;
 if(event.target.closest('.tutorialBody'))return;
 if(!event.cancelable||!Number.isFinite(event.deltaY))return;
 const body=$('tutorialBody');
 const px=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?body.clientHeight:1);
 body.scrollTop+=px;event.preventDefault();
},{passive:false});
$('tutorial').addEventListener('click',toggleTutorial);
$('tutorialClose').addEventListener('click',closeTutorial);
$('tutorialCollapse').addEventListener('click',()=>{tutorialCollapsed=!tutorialCollapsed;renderTutorial();});
$('tutorialPrev').addEventListener('click',()=>{tutorialStep=Math.max(0,tutorialStep-1);renderTutorial();$('tutorialBody').scrollTop=0;});
$('tutorialAllShortcuts').addEventListener('click',()=>{
 $('shortcutsDialog').showModal();
 $('shortcutSearchInput').focus({preventScroll:true});
});
$('tutorialNext').addEventListener('click',()=>{
 if(tutorialStep<TUTORIAL_STEPS.length-1){tutorialStep++;renderTutorial();$('tutorialBody').scrollTop=0;}
 else closeTutorial();
});
$('tutorialRestart').addEventListener('click',()=>{tutorialStep=0;tutorialCollapsed=false;startGuide();renderTutorial();$('tutorialBody').scrollTop=0;});
// Allow diagram shortcuts while preserving native tutorial navigation.
// Handle Escape here; do not change the canvas's existing Escape behavior.
$('tutorialPanel').addEventListener('keydown',event=>{
 if(event.key==='Escape'){
  event.preventDefault();event.stopPropagation();closeTutorial();return;
 }
 if(['Enter',' ','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(event.key))event.stopPropagation();
});
renderTutorial();

// v1.45: Single-action keyboard commands are registered here. More complex
// sequences (T→T, Enter connection, Escape) remain explicit in the handler.
// Each record carries stable metadata for documentation and collision tests.
