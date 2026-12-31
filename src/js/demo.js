function startDemo(entry=0){
 const player=document.createElement('dialog');
 player.id='demoPlayer';player.setAttribute('aria-label',L('自動実演','Guided demo'));
 player.innerHTML='<div class="demoScreen"></div><div class="demoBar"><div class="demoInfo"><strong></strong><span aria-live="polite"></span></div><kbd></kbd></div>';
 const screen=player.firstChild,bar=player.lastChild,caption=bar.querySelector('span');
 const progress=part(bar.querySelector('.demoInfo'),'progress','');
 const total=TUTORIAL_STEPS.length;progress.max=total;progress.setAttribute('aria-label',L('実演の進捗','Demo progress'));
 let step=entry?entry-1:tutorialStep,paused=false,finished=false,port;
 const prev=btn(bar,'◀',()=>seek(step-1),L('前の段階','Previous step'));
 const pause=btn(bar,'',()=>{
  if(finished)return seek(0);
  paused=!paused;syncPlay();
 });
 const next=btn(bar,'▶',()=>seek(step+1),L('次の段階','Next step'));
 const speed=part(bar,'select','');speed.setAttribute('aria-label',L('再生速度','Playback speed'));
 for(const rate of [0.5,1,1.5,2])speed.add(new Option(rate+'×',rate,false,rate===1));
 speed.onchange=syncPlay;
 const practice=btn(bar,L('自分で試す','Try it'),()=>{
  player.close();
  if(entry){tutorialStep=0;openTutorial();return}
  tutorialStep=step;tutorialCollapsed=false;renderTutorial();queueGuide();
  $('tutorialHeading').focus({preventScroll:true});
 },L('手動練習は現在の図に反映されます','Manual practice edits your current diagram'));
 btn(bar,L('終了','Exit'),()=>player.close());
 if(entry){
  const site=demoSite||(uiLang==='ja'?'ja':'en');
  const back=btn(bar,L('公式サイトに戻る','Back to website'),()=>{
   const root=location.protocol==='file:'?'https://nebrew.github.io/Element_Tree_Studio/':'./';
   location.assign(root+(site==='ja'?'':site+'/'));
  });
  back.id='demoHome';
 }
 function syncPlay(){
  pause.textContent=finished?L('もう一度','Replay'):paused?L('▶ 再開','▶ Resume'):L('Ⅱ 一時停止','Ⅱ Pause');
  port?.postMessage({paused,rate:Number(speed.value)});
 }
 function title(){
  bar.querySelector('strong').textContent=L('自動実演','Demo')+'  '+(step+1)+' / '+total+'   '+tr(TUTORIAL_STEPS[step].title).replace(/^\d+\.\s*/,'');
  progress.value=step+1;prev.disabled=step===0;next.disabled=step===total-1;
 }
 function scaleScreen(){
  const frame=screen.firstChild;
  if(!frame||!screen.clientWidth||!screen.clientHeight)return;
  const scale=Math.min(1,screen.clientWidth/1320,screen.clientHeight/805);
  frame.style.width=screen.clientWidth/scale+'px';
  frame.style.height=screen.clientHeight/scale+'px';
  frame.style.transform='scale('+scale+')';
 }
 const observer=new ResizeObserver(()=>requestAnimationFrame(scaleScreen));observer.observe(screen);
 function seek(index){
  bar.classList.remove('floating');port?.close();step=index;finished=paused=false;title();
  caption.textContent=L('実演を準備中…','Preparing demo…');bar.querySelector('kbd').textContent='';
  const frame=document.createElement('iframe');
  frame.title=L('実演専用の図','Practice diagram');frame.inert=true;
  frame.setAttribute('sandbox','allow-scripts');
  const channel=new MessageChannel();port=channel.port1;
  port.onmessage=({data})=>{
   if(frame!==screen.firstChild)return;
   if('floating' in data){bar.classList.toggle('floating',data.floating);return}
   step=data.step;title();caption.textContent=data.text;bar.querySelector('kbd').textContent=data.key;
   if(data.done){finished=true;syncPlay();practice.classList.add('primary')}
  };
  practice.classList.remove('primary');
  frame.onload=()=>{
   if(frame!==screen.firstChild)return;
   frame.contentWindow.postMessage({demo:true,index,edges:advanced,lang:uiLang,dark:state.dark},'*',[channel.port2]);
  };
  frame.srcdoc=demoSource;screen.replaceChildren(frame);scaleScreen();syncPlay();
 }
 for(const type of ['paste','copy','cut','drop'])player.addEventListener(type,e=>e.stopPropagation());
 player.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.key==='Escape'){e.preventDefault();player.close()}
 });
 player.addEventListener('close',()=>{observer.disconnect();port?.close();player.remove()},{once:true});
 document.body.append(player);player.showModal();seek(step);pause.focus();
}
$('demoStart').onclick=()=>startDemo();
if(demoEntry){
 // A reload after entering the editor must not launch a second demo.
 try{history.replaceState(null,'',location.pathname+location.hash)}catch{}
 startDemo(demoEntry);
}
if(isDemoFrame)window.addEventListener('message',function initDemo(e){
 if(e.source!==parent||!e.data?.demo||!e.ports.length)return;
 window.removeEventListener('message',initDemo);
 playDemo(e.data,e.ports[0]);
});
function playDemo({index,lang,dark,edges},port){
 advanced=edges;TUTORIAL_STEPS=edges==='pages'?PAGE_STEPS:edges?EDGE_STEPS:BASIC_STEPS;
 changeLanguage(lang);state.dark=dark;followEnabled=false;smoothFollowEnabled=false;
 sync();render();
 const cursor=part(document.body,'div','','demoPointer'),ring=part(document.body,'div','','demoRing');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const item=i=>drawing.querySelector('[data-node="'+state.nodes[i].id+'"]');
 const pick=(...ids)=>{chooseSelection('node',ids.map(i=>state.nodes[i].id));render()};
 const addSample=(label,x,tier)=>{
  const n=makeNode(label,'element',x,100+(tier-1)*state.tierGap);
  state.nodes.push(n);pick(state.nodes.length-1);center();
 };
 function center(){
  const h=325,w=h*svg.clientWidth/Math.max(1,svg.clientHeight);
  state.view={x:300-w/2,y:160+(state.nodes.length&&state.nodes.every(n=>n.tier>1)?state.tierGap:0)-h/2,w,h};render();
 }
 const element=s=>[...$('elements').children].find(b=>b.textContent==='|'+s+'|');
 const beginLine=()=>{source=state.nodes[1].id;render()};
 const finishLine=()=>toggleTreeConnection(source,state.nodes[2].id);
 const basicScenes=[
  [
   [()=>element('A'),'|A| をダブルクリックして投射を作ります。','Double-click |A| to create a projection.','Shift + A × 2',()=>{
    if(!state.nodes.length)addSample('A',245,1);
    addProjectionParent(state.nodes[0].id);center();
   },false,true],
   [()=>element('U'),'上の |A| の右に |U| を追加します。','Add |U| to the right of the upper |A|.','Shift + U',()=>addSample('U',355,1)],
   [()=>item(2),'|U| を下の |A| と同じ段までドラッグします。','Drag |U| down to the level of the lower |A|.','',()=>{
    const u=state.nodes[2];
    u.y=tierY(u.tier);
    shiftTier(state.nodes[0].tier-u.tier);
   },'lowerU']
  ],[
   ['connect','接続モードに切り替えます。','Switch to Connect mode.','4',()=>setMode('connect')],
   [()=>item(1),'上の |A| を始点にします。','Start at the upper |A|.','',beginLine],
   [()=>item(2),'|U| をクリックして接続します。','Click |U| to connect.','',finishLine],
   [()=>item(1),'同じ2点を再び指定すると、','Select the same pair again.','',beginLine],
   [()=>item(2),'接続線を削除できます。','This deletes the line.','',finishLine],
   ['undo','「元に戻す」で接続線を復元します。','Undo restores the deleted line.','Ctrl / ⌘ + Z',()=>undo()],
   ['selectMode','選択モードに戻ります。','Return to Select mode.','1',()=>setMode('select')]
  ],[
   [()=>item(0),'下の |A| を選びます。','Select the lower |A|.','',()=>pick(0)],
   [()=>item(0),'横にドラッグします。','Drag it horizontally.','',()=>{state.nodes[0].x=190;render()},true],
   ['nodeSize','文字サイズなどを変更できます。','You can change font size and formatting.','Enter',()=>{$('nodeSize').value=48;$('nodeSize').onchange()}],
   ['undo','文字サイズを元に戻します。','Restore the original size.','Ctrl / ⌘ + Z',()=>undo()]
  ],[
   ['redraw','横位置を整えます。段と接続は変わりません。','Align the nodes while keeping levels and connections.','R',()=>{
    redrawLayout();
    const offset=300-(state.nodes[0].x+state.nodes[2].x)/2;
    for(const n of state.nodes)n.x+=offset;
    center();
   }]
  ],[
   [()=>item(1),'上の |A| を選択します。','Select the upper |A|.','',()=>pick(1)],
   ['component','構造全体を選択します。','Select the whole tree.','C',component],
   [()=>item(1),'まとめて1段下へドラッグします。','Drag the whole tree down one level.','',()=>{
    for(const n of state.nodes)n.y=tierY(n.tier);
    shiftTier(1);center();
   },'group'],
   ['mirrorX','左右を反転して |U| を左に移します。','Flip the tree to put |U| on the left.','H',mirrorSelection]
  ],[
   ['regionV','3つのノードをV領域で囲みます。','Create a V domain around the three nodes.','Shift + V',()=>$('regionV').click()]
  ],[
   ['fileTab','基本設定・ファイルを開きます。','Open the file settings.','5',()=>activateSettingsTab('file')],
   ['save','全ページをJSONで保存できます。','Save all pages as JSON.','Shift + J'],
   ['png','現在のページをPNGで出力します。','Export the current page as PNG.','Shift + P'],
   ['svgExport','SVGでも出力できます。','You can also export SVG.','Shift + X'],
   ['pngTab','背景や余白を調整できます。','Adjust the background and margins.','6',()=>activateSettingsTab('png')]
  ]
 ];
 const toggle=id=>()=>$(id).click();
 const control=id=>()=>$(id).closest('label');
 const edgeScenes=[
  [
   [()=>drawing.querySelector('[data-edge]'),'接続線を選択します。','Select the connection.','',()=>{chooseSelection('edge',state.edges[0].id);render()}],
   ['lineStyle','線種を破線にします。','Choose a dashed line.','',()=>{$('lineStyle').value='dash';$('lineStyle').onchange()}]
  ],[
   [control('delink'),'接続解除を示す二重斜線を付けます。','Add a double slash for delinking.','L',toggle('delink')],
   [control('ngMark'),'NGの×印に切り替えます。','Switch to the NG cross.','N',toggle('ngMark')],
   [control('ngRotate'),'線の傾きに合わせず、×印の向きを固定します。','Keep the cross at a fixed angle.','',toggle('ngRotate')]
  ],[
   [control('ngMark'),'NGの×印を外します。','Remove the NG cross.','N',toggle('ngMark')],
   [control('vertical'),'垂直接続を維持し、横位置をそろえます。','Keep the connection vertical.','',toggle('vertical')]
  ]
 ];
 const pageScenes=[
  [[()=>tabs.querySelector('button:nth-last-child(2)'),'図のあるページを複製します。','Duplicate the page.','',()=>addPage(true)]],
  [
   [()=>item(0),'コピーの下の |A| を少し右に動かします。','Move the lower |A| slightly to the right on the copy.','',()=>{state.nodes[0].x=420;render()},true],
   [()=>drawing.querySelector('[data-edge]'),'コピーの接続線を選択します。','Select a line on the copy.','',()=>{chooseSelection('edge',state.edges[0].id);render()}],
   [control('delink'),'コピーだけに二重斜線を付けます。','Add a double slash on the copy only.','L',toggle('delink')]
  ],
  [[control('previousToggle'),'元の図を薄く重ねます。','Overlay the previous page.','O',toggle('previousToggle')]],
  [[control('diffToggle'),'変更した接続線を青で示します。','The edited connection appears in blue.','I',toggle('diffToggle')]],
  [
   [()=>tabs.firstElementChild,'ページ管理を開きます。','Open the page manager.','',showPages],
   [()=>dialog.querySelector('.pList'),'出力するページを選べます。','Choose the pages to export.',''],
   [()=>dialog.querySelector('select'),'横並びや縦並びを選べます。','Choose a row or column layout.',''],
   [()=>dialog.lastElementChild,'PNG・SVGで一括出力できます。','Export the selected pages as PNG or SVG.','']
  ]
 ];
 const scenes=edges==='pages'?pageScenes:edges?edgeScenes:basicScenes;
 if(edges==='pages'){
  for(const scene of basicScenes.slice(0,6))for(const cue of scene)cue[4]?.();
  pick();
 }else if(edges){
  addSample('U',250,1);addSample('A',380,2);
  connect(state.nodes[0].id,state.nodes[1].id);pick();
 }
 for(const scene of scenes.slice(0,index))for(const cue of scene)cue[4]?.();
 $('toast').style.display='none';
 let step=index,num=0,elapsed=0,last=0,paused=false,rate=1,acted=false;
 let fromX=innerWidth/2,fromY=innerHeight/2;
 port.onmessage=({data})=>{paused=data.paused;rate=data.rate;last=0};
 // Keep the caption inside the preview. Reserve the final node and domain
 // bounds up front so dragging and domain creation do not push it around.
 const card=part(document.body,'div','','demoCard');
 const heading=part(card,'strong',''),message=part(card,'div',''),hint=part(card,'kbd','');
 let side=edges?'left':'right',visible=false;
 function positionCard(){
  if(!card.isConnected)return;
  if(dialog.open){card.hidden=true;visible=false;port.postMessage({floating:false});return}
  const stage=svg.getBoundingClientRect(),mid=stage.left+stage.width/2;
  const scale=stage.height/325;
  let lo=mid-120*scale,hi=mid+(step<2?115:196)*scale;
  for(const shape of drawing.querySelectorAll('[data-node],[data-domain],[data-domain-label]')){
   const rect=shape.getBoundingClientRect();
   lo=Math.min(lo,rect.left);hi=Math.max(hi,rect.right);
  }
  const slots={left:[stage.left+Math.max(70,47*scale),lo-20],right:[hi+24,stage.right-18]};
  card.hidden=false;
  let found=false;
  for(const where of [side,side==='left'?'right':'left']){
   const [a,b]=slots[where],width=Math.min(424,Math.floor(b-a));
   if(width<230)continue;
   card.style.width=width+'px';
   for(let size=Math.min(30,Math.floor(width/12));size>=18;size-=2){
    card.style.fontSize=size+'px';
    if(card.offsetHeight>stage.height-16)continue;
    card.style.left=Math.round((a+b-width)/2)+'px';
    card.style.top=Math.round(stage.top+(stage.height-card.offsetHeight)/2)+'px';
    found=true;side=where;break;
   }
   if(found)break;
  }
  card.hidden=!found;
  if(visible!==found){visible=found;port.postMessage({floating:found})}
 }
 const layout=new ResizeObserver(()=>requestAnimationFrame(positionCard));layout.observe(svg);
 function begin(){
  const [target,ja,en,key]=scenes[step][num];
  if(!edges&&step===4&&num===2){
   const h=420,w=h*svg.clientWidth/Math.max(1,svg.clientHeight);
   state.view={x:300-w/2,y:215-h/2,w,h};render();
  }
  if(edges||step===5||step===6)side='left';else side='right';
  heading.textContent='STEP '+(step+1)+' / '+scenes.length+'  ·  '+tr(TUTORIAL_STEPS[step].title).replace(/^\d+\.\s*/,'');
  message.textContent=L(ja,en);hint.textContent=key;
  port.postMessage({step,text:L(ja,en),key});
  positionCard();
  if(visible&&!reduced.matches)card.animate([{opacity:.3},{opacity:1}],{duration:200});
  const el=typeof target==='string'?$(target):target();
  el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  acted=false;elapsed=0;ring.classList.remove('hit');
 }
 function tick(now){
  if(!paused&&last)elapsed+=Math.min(now-last,100)*rate;
  last=now;
  const [target,,,,action,drag,doubleTap]=scenes[step][num];
  if(doubleTap&&elapsed>=940&&!state.nodes.length){
   addSample('A',245,1);ring.classList.add('hit');
  }
  if(drag&&!acted&&elapsed>=1000&&!reduced.matches){
   const fraction=Math.min(1,(elapsed-1000)/900);
   if(drag==='lowerU'){
    const [lower,,u]=state.nodes;
    u.y=tierY(u.tier)+(tierY(lower.tier)-tierY(u.tier))*fraction;
   }else if(drag==='group'){
    for(const n of state.nodes)n.y=tierY(n.tier)+state.tierGap*fraction;
   }else state.nodes[0].x=edges==='pages'?355+65*fraction:245-55*fraction;
   domainRectCache=null;renderDiagram();
  }
  const el=typeof target==='string'?$(target):target();
  const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  const t=reduced.matches?1:Math.min(1,elapsed/720),k=t*t*(3-2*t);
  let px=fromX+(x-fromX)*k,py=fromY+(y-fromY)*k;
  if(visible&&k<1){
   // Route cross-panel motions along the outside of the caption.
   const box=card.getBoundingClientRect(),left=box.left-32,right=box.right+10;
   const above=box.top-38,below=box.bottom+12;
   if(((fromY<above && y>below)||(y<above && fromY>below))&&Math.max(fromX,x)>left&&Math.min(fromX,x)<right){
    const via=fromX>right||x>right?right:left;
    const u=Math.min(1,k*3),v=Math.min(1,Math.max(0,3*k-1)),w=Math.max(0,3*k-2);
    px=fromX+(via-fromX)*u+(x-via)*w;py=fromY+(y-fromY)*v;
   }
  }
  cursor.style.transform='translate('+px+'px,'+py+'px)';
  Object.assign(ring.style,{left:r.left-4+'px',top:r.top-4+'px',width:r.width+8+'px',height:r.height+8+'px'});
  if(!acted&&elapsed>=(drag?1900:1150)){
   acted=true;
   if(doubleTap){ring.classList.remove('hit');void ring.offsetWidth}
   ring.classList.add('hit');action?.();positionCard();
  }
  if(elapsed>=3650){
   fromX=x;fromY=y;
   if(++num===scenes[step].length){num=0;step++}
   if(step===scenes.length){
    cursor.remove();ring.remove();card.remove();layout.disconnect();
    port.postMessage({floating:false});
    port.postMessage({step:scenes.length-1,text:L('実演が終了しました。ファイルは保存されていません。','Demo complete. No files were saved.'),key:'',done:true});
    return;
   }
   begin();
  }
  requestAnimationFrame(tick);
 }
 begin();requestAnimationFrame(tick);
}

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
