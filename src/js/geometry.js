   const end=t===u?a:b,dx=k.x-end.x,dy=k.y-end.y;
   const len=Math.hypot(dx,dy)||1,r=width/(2*len);
   const x=end.x+dx*.45/len,y=end.y+dy*.45/len;
   g.append(el('path',{d:'M '+(x-dy*r)+' '+(y+dx*r)+' L '+t.x+' '+t.y+' L '+(x+dy*r)+' '+(y-dx*r)+' Z',fill:c}));
  }
  if(e.tip==='dot')g.append(el('circle',{transform,r:4,cx:-4,cy:0,fill:c}));
  else g.append(el('path',{transform,d:'M -12 -5 L 0 0 L -12 5'+(e.tip==='open'?'':' Z'),fill:e.tip==='open'?'none':c,stroke:c,'stroke-width':1.5,'stroke-linejoin':'round'}));
 }
 if(e.direction!=='back')head(v);
 if(e.direction==='back'||e.direction==='both')head(u);
 if(e.caption){
  const layer=el('g',{transform:'translate('+mid.x+' '+(mid.y-21)+')','data-arrow-label':'1'});
  const n={text:e.caption,size:17},lines=richNodeLines(n);
  appendRichLabel(layer,n,c,false,lines,lines.map(parts=>labelLineMetrics(n,parts,false)));
  g.append(layer);
 }
 if(active&&!clean){
  for(const [key,p] of [['a',u],['b',v],['bend',mid]]){
   const knob=el('g',{'data-arrow-handle':key,transform:'translate('+p.x+' '+p.y+')',cursor:'grab'});
   knob.append(el('circle',{r:12,fill:'transparent','pointer-events':'all'}),el('circle',{r:key==='bend'?6:4,fill:key==='bend'?'#8755d7':'#55447f',stroke:'white','stroke-width':1.5}));
   g.append(knob);
  }
 }
}
function offsetArrow(e,dx,dy){
 if(e.kind==='arrow')for(const key of ['a','b'])if(e[key+'x']!=null){
  e[key+'x']=Math.max(-1e6,Math.min(1e6,e[key+'x']+dx));
  e[key+'y']=Math.max(-1e6,Math.min(1e6,e[key+'y']+dy));
 }
 return e;
}
function validArrow(e){
 const num=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
 return num(e.bend??0,-500,500)&&num(e.weight??1.8,.5,8)&&
  ['forward','back','both'].includes(e.direction??'forward')&&['solid','open','dot'].includes(e.tip??'solid')&&
  (e.caption===undefined||typeof e.caption==='string'&&e.caption.length<=120)&&
  ['a','b'].every(k=>e[k+'x']===undefined&&e[k+'y']===undefined||num(e[k+'x'],-1e6,1e6)&&num(e[k+'y'],-1e6,1e6));
}
function isTriangle(e){return e.kind==='tree'&&e.shape==='triangle'}
function triangleGeometry(e,a=node(e.from),b=node(e.to),measure=dims){
 // The visual direction of a collapsed subtree is independent of the order
 // in which the two endpoints were clicked (and of the stored edge direction).
 const [upper,lower]=a.y<=b.y?[a,b]:[b,a];
 const ud=measure(upper),ld=measure(lower);
 const apex={x:upper.x,y:upper.y+ud.h/2+2};
 const by=lower.y-ld.h/2-(e.triangleGap??10);
 const half=(e.triangleWidth??80)/2;
 const left={x:lower.x-half,y:by},right={x:lower.x+half,y:by};
 return {apex,left,right,d:`M ${apex.x} ${apex.y} L ${left.x} ${left.y} L ${right.x} ${right.y} Z`};
}
function edgeDashPattern(style){return style==='dash'?'8 5':style==='dot'?'2 5':'none'}
// Transparent edges are editable guides, not image content.
// They remain visible only inside the editor with a distinctive purple dashed line.
function drawTransparentGuideBadge(g,x,y){
 const bg=state.dark?'#36284c':'#f3e9ff';
 const line=state.dark?'#d9afff':'#6e3ca0';
 const pill=el('g',{'pointer-events':'none'});
 pill.append(el('rect',{x:x-19,y:y-10,width:38,height:20,rx:5,
  fill:bg,stroke:line,'stroke-width':1.1}));
 pill.append(el('text',{x,y:y+3.5,'text-anchor':'middle',
  'font-family':'Arial, sans-serif','font-size':11,'font-weight':'bold',fill:line},tr('透明')));
 g.append(pill);
}
function appendRichLabel(group,n,color,isBold,lines,metrics){
 if(!lines.length)return;
 lines.forEach((parts,index)=>{
  if(!parts.length)return; // Blank line still contributes vertical spacing.
  const textNode=el('text',{'text-anchor':'middle','dominant-baseline':'alphabetic',
   'font-family':segmentFontFamily(n),'font-size':n.size,'font-weight':isBold?'bold':'normal',
   'font-style':n.italic?'italic':'normal',
   x:metrics[index].shift,y:labelLineOffset(n,index,lines.length)+metrics[index].baseline,fill:color});
  appendStyledSpans(textNode,parts,n.size,n.smallCaps);
  group.append(textNode);
  drawInlineRules(group,n,parts,metrics[index].shift-metrics[index].width/2,
   labelLineOffset(n,index,lines.length),color,isBold,true);
 });
}
// Draw rules as actual SVG lines, not text-decoration: they survive glyph outlining.
function drawInlineRules(group,n,parts,left,y,color,bold,central){
 if(!parts.some(p=>p.underline||p.strike))return;
 let x=left;
 for(const part of parts){
  const width=measureLabelPart(n,part,bold),size=segmentFontSize(n.size,part.scriptPath);
  const baseline=y-scriptBaselineShift(n.size,part.scriptPath);
  for(const [key,offset] of [['underline',central?.57:.13],['strike',central?-.01:-.30]]){
   if(!part[key]||n[key]||width<=0)continue;
   const yy=baseline+size*offset;
   group.append(el('line',{x1:x,x2:x+width,y1:yy,y2:yy,stroke:color,
    'stroke-width':Math.max(1.2,size/24),'stroke-linecap':'butt','pointer-events':'none',
    'data-inline-rule':key}));
  }
  x+=width;
 }
}
// Domain captions and node labels use identical rich-text attributes and nesting.
function appendStyledSpans(textNode,parts,baseSize,wholeSmallCaps=false){
 for(const part of parts){
  const attrs={};
  if(part.scriptPath.length){
   attrs['font-size']=segmentFontSize(baseSize,part.scriptPath);
   if(part.scriptPath.length===1)attrs['baseline-shift']=part.script==='sup'?'super':'sub';
   else attrs['baseline-shift']=scriptBaselineShift(baseSize,part.scriptPath)+'px';
  }
  if(wholeSmallCaps||part.smallCaps)attrs['font-variant']='small-caps';
  if(part.bold)attrs['font-weight']='bold';
  if(part.italic)attrs['font-style']='italic';
  textNode.append(el('tspan',attrs,part.text));
 }
}
// Region labels share the node text renderer, with their own font and size.
function domainLabelMetrics(d,active=false){
 const label={text:d.label,size:d.fontSize,font:d.font,kind:'label',legacyRichText:d.legacyRichText};
 const parts=parseRichText(label.text,!!d.legacyRichText);
 return {
  parts,
  family:segmentFontFamily(label),
  width:measureSegmentLine(label,parts,active),
  ext:labelExtents(label)
 };
}
function makeDomainLabel(d,tx,ty,right,color,metrics){
 const textNode=el('text',{class:'domain-label-text',x:tx,y:ty,
  'text-anchor':right?'end':'start','font-family':metrics.family,
  'font-size':d.fontSize,fill:color,'pointer-events':'none'});
 appendStyledSpans(textNode,metrics.parts,d.fontSize);
 if(!metrics.parts.some(p=>p.underline||p.strike))return textNode;
 const group=el('g',{'pointer-events':'none'});
 group.append(textNode);
 const label={size:d.fontSize,font:d.font};
 const width=measureSegmentLine(label,metrics.parts);
 drawInlineRules(group,label,metrics.parts,right?tx-width:tx,ty,color,false,false);
 return group;
}

// v1.51: follow targets are purely visual references, never domain membership.
// Work in the enclosure's rotated coordinates, so even tilted ellipses cover
// the target nodes. Preserve manual changes as a center offset and size ratio.
function enclosureFollowBase(a,refs=a.targets){
 if(!Array.isArray(refs)||!refs.length)return null;
 const theta=a.rotation*Math.PI/180,c=Math.cos(theta),si=Math.sin(theta);
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,count=0;
 for(const nid of refs){
  const n=node(nid);if(!n)continue;
  count++;
  const d=dims(n),hh=d.h/2+5;
  for(const dx of [-d.left-5,d.right+5])for(const dy of [-hh,hh]){
   const x=n.x+dx,y=n.y+dy;
   const localX=x*c+y*si,localY=-x*si+y*c;
   minX=Math.min(minX,localX);maxX=Math.max(maxX,localX);
   minY=Math.min(minY,localY);maxY=Math.max(maxY,localY);
  }
 }
 if(!count)return null;
 const cx=(minX+maxX)/2,cy=(minY+maxY)/2;
 return {x:cx*c-cy*si,y:cx*si+cy*c,
  w:Math.max(100,(maxX-minX)*1.5),h:Math.max(70,(maxY-minY)*1.85)};
}
function enclosureGeometryLimit(value,min,max){return Math.max(min,Math.min(max,value));}
// Called after any direct change to an enclosure's x/y/w/h/rotation.
// Editing while following does not cause a jump: the *current* geometry is
// retained and only its relationship to the targets is recalibrated.
function rebaseEnclosureFollow(a){
 if(!a.follow)return;
 const base=enclosureFollowBase(a);if(!base)return;
 a.followOffsetX=a.x-base.x;a.followOffsetY=a.y-base.y;
 a.followScaleW=a.w/base.w;a.followScaleH=a.h/base.h;
}
// Called at transaction boundaries, and explicitly during node dragging.
// It is deliberately NOT called by render() or export, which stay read-only.
function updateFollowingEnclosures(){
 for(const a of state.enclosures){
  if(!a.follow)continue;
  const live=a.targets.filter(k=>!!node(k));
  if(live.length!==a.targets.length)a.targets=live;
  const base=enclosureFollowBase(a);
  if(!base){a.follow=false;continue;} // keep the last visible position
  a.x=enclosureGeometryLimit(base.x+a.followOffsetX,-1000000,1000000);
  a.y=enclosureGeometryLimit(base.y+a.followOffsetY,-1000000,1000000);
  a.w=enclosureGeometryLimit(base.w*a.followScaleW,20,20000);
  a.h=enclosureGeometryLimit(base.h*a.followScaleH,20,20000);
 }
}
// Y on an enclosure uses the same two-stage interaction as region membership,
// but it REPLACES the visual enclosure target set and fits the new bounds.
// Picking never touches the diagram; accepting creates one Undo step.
function startEnclosureTargetEdit(){
 const a=activeEnclosure();if(!a||mode!=='select')return false;

 enclosureTargetEditingId=a.id;
 chooseSelection('node',a.targets.filter(k=>!!node(k)));
 updateSelectionModeHint();render();
 notify(tr('囲む対象を選択してください。Shift＋クリックで複数選択し、もう一度Yで確定（Escで中止）'));
 return true;
}
function finishEnclosureTargetEdit(apply){
 const targetId=enclosureTargetEditingId;if(!targetId)return false;
 const a=state.enclosures.find(v=>v.id===targetId);
 if(!a){enclosureTargetEditingId=null;chooseSelection('node');render();notify(tr('強調囲みが見つからないため編集を中止しました'));return true;}
 if(apply&&mode!=='select')return finishEnclosureTargetEdit(false);
 const ids=[...selected].filter(k=>!!node(k));
 if(apply&&!ids.length){notify(tr('囲むノードを1つ以上選択してください（Shift＋クリック／Shift＋矢印で複数選択可）'));return true;}
 if(apply){
  // Calculate the candidate geometry before mutating anything. This also
  // handles rotated ellipses and text labels with multiple lines.
  const base=enclosureFollowBase(a,ids);
  if(!base||![base.x,base.y,base.w,base.h].every(Number.isFinite)||
     Math.abs(base.x)>1000000||Math.abs(base.y)>1000000||base.w>20000||base.h>20000){
   notify(tr('囲む範囲が大きすぎるため変更できません（幅・高さは最大20000px）'));return true;
  }
  mutate(()=>{
   a.targets=ids;
   Object.assign(a,base); // Fit the NEW targets immediately, even when follow is OFF.
   a.followOffsetX=0;a.followOffsetY=0;
   a.followScaleW=1;a.followScaleH=1;
   // Retain follow ON/OFF, rotation, shape, stroke and colors.
   enclosureTargetEditingId=null;
   chooseSelection('node');enclosureId=targetId;
  });
  scrollEnclosureInspectorToTop();
  notify(tr('強調囲みを新しい')+ids.length+tr('ノードに合わせました（Ctrl/Cmd＋Zで元に戻せます）'));
 }else{
  enclosureTargetEditingId=null;chooseSelection('node');enclosureId=targetId;render();
  notify(tr('囲む対象の変更を中止しました'));
 }
 return true;
}
function changeTargetsByY(){
 if(mode!=='select')return false;
 if(enclosureTargetEditingId)return finishEnclosureTargetEdit(true);
 if(activeEnclosure())return startEnclosureTargetEdit();
 if(selectionTarget==='region'&&currentDomain())editMembership('edit');
 else if(selectionTarget==='node'&&selected.size){
  if(state.domains.length)editMembership('batch');
  else notify(L('先に領域を作成してください。','Create a domain first.'));
 }else notify(L('ノード、領域または強調囲みを選択してください。','Select nodes, a domain or an enclosure.'));
 return true;
}
function refitActiveEnclosure(){
 const a=activeEnclosure();if(!a)return false;
 const base=enclosureFollowBase(a);
 if(!base){notify(tr('囲む対象のノードを指定してください'));return true;}
 if(base.w>20000||base.h>20000||Math.abs(base.x)>1000000||Math.abs(base.y)>1000000){notify(tr('囲む範囲が大きすぎて合わせ直せません'));return true;}
 mutate(()=>{Object.assign(a,base);a.followOffsetX=0;a.followOffsetY=0;a.followScaleW=1;a.followScaleH=1;});
 notify(tr('選択中の強調囲みを対象ノードに合わせ直しました（回転・色・線種は維持）'));
 return true;
}
// Independent purely visual highlights: they never add domain membership or links.
function enclosureShapeElement(a,attributes={}){
 const common={...attributes,transform:`rotate(${a.rotation} ${a.x} ${a.y})`};
 if(a.shape==='rect')return el('rect',{x:a.x-a.w/2,y:a.y-a.h/2,width:a.w,height:a.h,rx:0,...common});
 return el('ellipse',{cx:a.x,cy:a.y,rx:a.w/2,ry:a.h/2,...common});
}
function drawEnclosureArtwork(target,enclosures,palette){
 for(const a of enclosures){
  const c=palette==='paper'?'#111111':a.color==='auto'?(palette==='theme'?ink():'#111111'):a.color;
  target.append(enclosureShapeElement(a,{'data-enclosure-art':a.id,fill:'none',stroke:c,
   'stroke-width':a.strokeWidth,opacity:a.opacity,
   'stroke-dasharray':edgeDashPattern(a.line),'pointer-events':'none'}));
 }
}
function drawEnclosureEditorOverlay(target,enclosures){
 if(mode!=='select'||selectionTarget==='edge'||selectionTarget==='region'||enclosureTargetEditingId)return;
 for(const a of enclosures){
  const g=el('g',{'data-enclosure':a.id,'aria-label':tr('強調囲み')});
  // Transparent stroke-only hit area: clicks inside an ellipse still reach the nodes.
  g.append(enclosureShapeElement(a,{'data-enclosure-hit':a.id,fill:'none',stroke:'transparent',
   'stroke-width':Math.max(16,a.strokeWidth+12),'pointer-events':'stroke'}));
  if(a.id===enclosureId){
   g.append(enclosureShapeElement(a,{fill:'none',stroke:'#19b7a7','stroke-width':1.8,
    'stroke-dasharray':'4 4','pointer-events':'none'}));
   for(const [name,sx,sy] of [['nw',-1,-1],['ne',1,-1],['sw',-1,1],['se',1,1]]){
    const rad=a.rotation*Math.PI/180,lx=sx*a.w/2,ly=sy*a.h/2;
    const x=a.x+lx*Math.cos(rad)-ly*Math.sin(rad);
    const y=a.y+lx*Math.sin(rad)+ly*Math.cos(rad);
    g.append(el('circle',{'data-enclosure-handle':name,cx:x,cy:y,r:6.2,
     fill:state.dark?'#163e3c':'#ffffff',stroke:'#1ba99c','stroke-width':2.4,
     'pointer-events':'all'}));
   }
  }
  target.append(g);
 }
}
function enclosureRect(a){
 const theta=a.rotation*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);
 const rx=a.w/2,ry=a.h/2;
 const dx=a.shape==='ellipse'?Math.hypot(rx*c,ry*s):Math.abs(rx*c)+Math.abs(ry*s);
 const dy=a.shape==='ellipse'?Math.hypot(rx*s,ry*c):Math.abs(rx*s)+Math.abs(ry*c);
 const margin=a.strokeWidth/2+3;
 return {x:a.x-dx-margin,y:a.y-dy-margin,w:2*(dx+margin),h:2*(dy+margin)};
}
function expandBoundsWithEnclosures(base,enclosures){
 if(!enclosures.length)return base;
 let x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity;
 if(base){x=base.x;y=base.y;right=x+base.w;bottom=y+base.h;}
 for(const a of enclosures){const r=enclosureRect(a);x=Math.min(x,r.x);y=Math.min(y,r.y);right=Math.max(right,r.x+r.w);bottom=Math.max(bottom,r.y+r.h)}
 return {x,y,w:right-x,h:bottom-y};
}
function scrollEnclosureInspectorToTop(){
 const body=$('selectionPanel').querySelector('.selectionBody');
 if(body)body.scrollTop=0;
}
function createEnclosure(){
 if(mode!=='select'||selectionTarget!=='node'||!selected.size)return notify(tr('強調囲みを追加するには、ノードを1つ以上選択してください'));
 if(state.enclosures.length>=500)return notify(tr('強調囲みは500個までです'));
 const ns=selectedNodes();
 const targets=ns.map(n=>n.id);
 const obj={id:id(),shape:'ellipse',x:0,y:0,w:100,h:70,rotation:0,
  color:'#939393',strokeWidth:4,opacity:.85,line:'solid',
  follow:true,targets,followOffsetX:0,followOffsetY:0,followScaleW:1,followScaleH:1};
 const base=enclosureFollowBase(obj);Object.assign(obj,base);
 mutate(()=>{state.enclosures.push(obj);chooseSelection('node');enclosureId=obj.id;});
 scrollEnclosureInspectorToTop();
 notify(tr('強調囲みを追加しました。輪郭をドラッグして位置を調整できます'));
}

// v1.46: explicitly select preview/export rendering; never infer the mode from
// SVG parentage. Keep scene() as a small compatibility wrapper for older tests.
function scene(target,nodes,edges,clean=false,palette='theme'){
 return renderScene(target,nodes,edges,{mode:clean?'export':'preview',palette});
}
let blurSequence=0;
function blurRadius(n,level=n.blur){return n.size*level/100}
