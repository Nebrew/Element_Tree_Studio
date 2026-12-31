// Loaded only inside the disposable practice editor. The outer editor stays mounted.
function startTouchLesson({open,menu,more,link,select,edit,region,redraw,keys,close}){
 if(!isDemoFrame)return;
 const outer=id=>parent.document.getElementById(id),frame=window.frameElement;
 const play=outer('play'),practice=outer('practice'),tip=outer('tip');
 const text=(ja,en)=>uiLang==='ja'?ja:en;
 let step=Number(frame.dataset.step||0),manual=frame.dataset.mode==='manual';
 let paused=false,index=0,phase=0,timer,done=false;
 const ring=document.createElement('div');
 ring.id='touchRing';document.body.append(ring);
 const element=s=>[...keys.children].find(b=>b.textContent==='|'+s+'|');
 const item=i=>()=>drawing.querySelector('[data-node="'+state.nodes[i].id+'"]');
 const pick=i=>{chooseSelection('node',state.nodes[i].id);render()};
 const begin=()=>{source=state.nodes[1].id;render()};
 const end=()=>toggleTreeConnection(source,state.nodes[2].id);
 const history=document.querySelector('.mHistory');
 const tools=[more,'••• で操作を開きます。','Open tools with •••.'];
 const title=[
  ['|A| を2回素早くタップ。|U| を追加し、下の |A| と同じ段までドラッグします。','Double-tap |A|, add |U| and drag it down to the lower |A|’s level.'],
  ['接続で上の |A| と |U| をタップ。同じ2点で解除し、↶ で復元。','Link top |A| to |U|. Repeat to unlink, then undo with ↶.'],
  ['下の |A| を左へドラッグ。編集で文字サイズを変え、閉じて ↶。','Drag lower |A| left. Edit its size, close, then tap ↶.'],
  ['再整列で接続と段を保って横位置を整えます。','Tap Redraw to align nodes without changing levels or links.'],
  ['上の |A| を選び、••• で構造全体を選択。1段下へドラッグし、••• で左右反転。','Pick top |A|. Use ••• to select the tree. Drag down one level, then flip via •••.'],
  ['領域を開き、＋ V領域で3つを囲みます。','Open Area and add a V domain around the three nodes.'],
  ['通常の作図では余白を長押しして読み込み・保存。「設定」からも操作できます。✕ で元の図に戻ります。','When editing, hold blank canvas space to open or save, or use File. Close with ✕ to return to your work.']
 ];
 const scenes=[
  [[element('A'),'|A| を素早く2回タップして投射を作ります。','Double-tap |A| to project it.',b=>{b.click();b.click()},'twice'],
   [element('U'),'|U| を1回タップします。','Tap |U| once.'],
   [item(2),'|U| を下の |A| と同じ段までドラッグします。','Drag |U| down to the level of the lower |A|.',()=>{
    const u=state.nodes[2];
    u.y=tierY(u.tier);
    shiftTier(state.nodes[0].tier-u.tier);
   },'lowerU']],
  [[link,'接続をタップします。','Tap Link.'],
   [item(1),'上の |A| をタップ。','Tap the upper |A|.',begin],
   [item(2),'|U| に接続します。','Connect to |U|.',end],
   [item(1),'もう一度、上の |A| をタップ。','Tap the upper |A| again.',begin],
   [item(2),'同じ2点を選ぶと線が消えます。','Tap |U| again to unlink.',end],
   [history,'↶ で線を復元します。','Tap ↶ to restore the link.'],
   [select,'選択をタップして接続を終了します。','Tap Pick to leave link mode.']],
  [[item(0),'下の |A| を左にドラッグします。','Drag the lower |A| left.',()=>{pick(0);mutate(()=>state.nodes[0].x-=50)},'left'],
   [edit,'編集を開きます。','Tap Edit.'],
   [$('nodeSize'),'文字サイズなどを変更できます。','You can change the font size.',b=>{b.value=48;b.dispatchEvent(new Event('change'))}],
   [close,'編集を閉じます。','Close the editor panel.',()=>open()],
   [history,'文字サイズを元に戻します。','Undo the size change.']],
  [[redraw,...title[3],()=>redrawLayout()]],
  [[item(1),'上の |A| を選びます。','Select the upper |A|.',()=>pick(1)],tools,
   [$('component'),'構造全体を選択します。','Select the entire tree.'],
   [item(1),'まとめて1段下へドラッグします。','Drag the group down one level.',()=>shiftTier(1),'down'],tools,
   [$('mirrorX'),'左右を反転して |U| を左へ。','Flip the tree to put |U| on the left.']],
  [[region,'領域を開きます。','Tap Area.'],[$('regionV'),'3つをV領域で囲みます。','Add a V domain.']],
  [[menu,'設定を開きます。','Open File.'],[$('fileTab'),'基本設定・ファイルを選びます。','Choose Settings & files.'],
   [$('save'),'JSONで全ページを保存できます。','JSON saves all pages.',()=>{}],
   [$('png'),'PNGは現在のページです。実演では保存しません。','PNG exports this page. No file is saved in this demo.',()=>{}]]
 ];
 const target=c=>typeof c[0]==='function'?c[0]():c[0];
 function act(c){const b=target(c);if(c[3])c[3](b);else b.click()}
 function center(){
  if(!state.nodes.length)return;
  const xs=state.nodes.map(n=>n.x),ys=state.nodes.map(n=>tierY(n.tier));
  const aspect=svg.clientWidth/Math.max(1,svg.clientHeight);
  const w=Math.max(330,Math.max(...xs)-Math.min(...xs)+190,420*aspect);
  state.view={x:(Math.min(...xs)+Math.max(...xs)-w)/2,y:(Math.min(...ys)+Math.max(...ys)-w/aspect)/2,w,h:w/aspect};
  render();
 }
 function jump(n,mode=manual){
  if(n<0||n>=scenes.length)return;
  clearTimeout(timer);
  frame.dataset.step=n;frame.dataset.mode=mode?'manual':'auto';
  frame.srcdoc=frame.srcdoc;
 }
 function labels(){
  outer('counter').textContent=(manual?text('練習 ','Try '):text('実演 ','Demo '))+(step+1)+'/7';
  outer('back').disabled=!step;outer('forward').disabled=step===6;
  play.textContent=manual?text('▶ 実演','▶ Demo'):done?'↻':paused?'▶':'Ⅱ';
  play.setAttribute('aria-label',manual?text('実演','Demo'):done?text('最初から','Replay'):paused?text('再開','Resume'):text('一時停止','Pause'));
  practice.textContent=manual?text('やり直す','Reset'):text('試す','Try');
 }
 function show(c){
  const b=target(c);
  if(!b)return;
  if(b.closest('.mOpen'))b.scrollIntoView({block:'center',inline:'nearest'});
  const r=b.getBoundingClientRect();
  ring.hidden=!r.width;
  ring.style.left=r.left+r.width/2+'px';ring.style.top=r.top+r.height/2+'px';
  ring.style.setProperty('--delta',state.tierGap*svg.clientHeight/state.view.h+'px');
  ring.style.setProperty('--dx',-50*svg.clientWidth/state.view.w+'px');
  ring.className=c[4]||'tap';
 }
 // Follow the moving SVG node with the touch ring, including after rotation.
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let dragTime=0,lastFrame=0,raf;
 function dragU(now){
  if(paused||!phase||reduced.matches)return;
  if(lastFrame)dragTime+=now-lastFrame;
  lastFrame=now;
  const [lower,,u]=state.nodes;
  const t=Math.max(0,Math.min(1,(dragTime-220)/1000));
  u.y=tierY(u.tier)+(tierY(lower.tier)-tierY(u.tier))*t;
  renderDiagram();show(scenes[step][index]);
  if(t<1)raf=requestAnimationFrame(dragU);
 }
 function tick(){
  if(paused||done)return;
  const c=scenes[step][index];
  if(!phase){
   labels();tip.textContent=text(c[1],c[2]);center();show(c);phase=1;
   if(c[4]==='lowerU'){
    dragTime=lastFrame=0;
    raf=requestAnimationFrame(dragU);
   }
  }else{
   cancelAnimationFrame(raf);ring.hidden=true;act(c);center();phase=0;
   if(++index===scenes[step].length){
    index=0;
    if(step===6){
     done=true;labels();tip.textContent=text('実演終了。↻ で再生、✕ で元の図に戻ります。','Replay with ↻ or return to your diagram with ✕.');return;
    }
    step++;
   }
  }
  timer=setTimeout(tick,phase?1500:1050);
 }
 outer('leave').onclick=()=>outer('lesson').close();
 for(const [id,by] of [['back',-1],['forward',1]]){
  outer(id).onclick=()=>jump(step+by);
  outer(id).setAttribute('aria-label',by<0?text('前へ','Back'):text('次へ','Next'));
 }
 outer('leave').setAttribute('aria-label',text('終了','Exit'));
 practice.onclick=()=>jump(step,true);
 play.onclick=()=>{
  if(manual||done)return jump(done?0:step,false);
  paused=!paused;clearTimeout(timer);labels();
  cancelAnimationFrame(raf);
  if(!paused){
   const moving=phase&&scenes[step][index][4]==='lowerU';
   if(moving){lastFrame=0;raf=requestAnimationFrame(dragU)}
   timer=setTimeout(tick,moving?Math.max(150,1500-dragTime):400);
  }
 };
 followEnabled=false;smoothFollowEnabled=false;
 document.documentElement.classList.add('touchLesson');
 document.body.inert=!manual;
 for(let n=0;n<step;n++)for(const c of scenes[n])act(c);
 labels();ring.hidden=true;center();
 if(manual){
  tip.textContent=text(...title[step]);show(scenes[step][0]);
  document.addEventListener('pointerdown',()=>ring.hidden=true,{once:true,capture:true});
 }else tick();
 window.addEventListener('resize',()=>{if(manual){if(!ring.hidden)show(scenes[step][0])}else if(!done){center();if(phase)show(scenes[step][index])}});
}
