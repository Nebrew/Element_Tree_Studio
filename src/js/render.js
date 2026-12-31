function renderScene(target,nodes,edges,{mode='preview',palette='theme',enclosures=state.enclosures}={}){
 if(mode!=='preview'&&mode!=='export')throw Error('Unknown rendering mode: '+mode);
 const clean=mode==='export';
 drawDomains(target,nodes,palette,clean);
 drawEnclosureArtwork(target,enclosures,palette);
 const color=c=>palette==='paper'?'#111111':c==='auto'?(palette==='theme'?ink():'#111111'):c;
 // A selected edge is painted last so that its highlight remains visible where branches cross.
 const displayEdges=!clean&&edgeId
  ?[...edges.filter(e=>e.id!==edgeId),...edges.filter(e=>e.id===edgeId)]
  :edges;
 const highlightColor=state.dark?'#58f1da':'#078d84';
 function selectedHalo(g,shape,attrs){
  g.append(el(shape,{...attrs,stroke:highlightColor,'stroke-width':19,opacity:.18,fill:'none','pointer-events':'none',
   'stroke-linecap':'round','stroke-linejoin':'round'}));
  g.append(el(shape,{...attrs,stroke:highlightColor,'stroke-width':10,opacity:.82,fill:'none','pointer-events':'none',
   'stroke-linecap':'round','stroke-linejoin':'round'}));
 }
 function selectedDots(g,points){
  for(const p of points)g.append(el('circle',{cx:p.x,cy:p.y,r:3.7,
   fill:highlightColor,stroke:state.dark?'#15212c':'#fafcfd','stroke-width':1.4,
   'pointer-events':'none'}));
 }
 // Geometry is local to this render, so edits and page changes cannot reuse stale metrics.
 const byId=new Map(nodes.map(n=>[n.id,n])),metrics=new Map();
 function measure(n){
  if(!metrics.has(n)){
   const lines=displaySegmentLines(n);
   metrics.set(n,{lines,d:dims(n,lines)});
  }
  return metrics.get(n).d;
 }
 for(const e of displayEdges){
  if(e.kind==='arrow'&&!showArrows&&(!clean||target.closest('svg')===svg))continue;
  // PNG export skips all visual pieces of transparent edges, including arrowheads,
  // delinking marks and omitted-subtree triangles. Nodes and relationships remain.
  if(clean&&e.style==='transparent')continue;
  const hidden=e.style==='transparent';
  const c=hidden?(state.dark?'#d9afff':'#7544a8'):color(e.color);
  const g=el('g',{'data-edge':e.id});
  const edgeAttrs={'stroke-width':hidden?2.7:1.8,
   'stroke-dasharray':hidden?'6 5':edgeDashPattern(e.style)};
  if(isTriangle(e)){
   const t=triangleGeometry(e,byId.get(e.from),byId.get(e.to),measure);
   if(!clean){
    // Hit area is independent of visible line color and stays clickable.
    g.append(el('path',{d:t.d,fill:'transparent',stroke:'transparent','stroke-width':14,'pointer-events':'all'}));
    if(e.id===edgeId)selectedHalo(g,'path',{d:t.d});
   }
   g.append(el('path',{d:t.d,fill:'none',stroke:c,...edgeAttrs,
    'stroke-linejoin':'round','pointer-events':clean?'none':'stroke'}));
   if(hidden&&!clean){
    const cx=(t.apex.x+t.left.x+t.right.x)/3;
    const cy=(t.apex.y+t.left.y+t.right.y)/3;
    drawTransparentGuideBadge(g,cx,cy);
   }
   if(!clean&&e.id===edgeId)selectedDots(g,[t.apex,t.left,t.right]);
  }else{
   const arrow=e.kind==='arrow'?arrowGeometry(e,byId.get(e.from),byId.get(e.to),measure):null;
   const p=arrow?{x1:arrow.u.x,y1:arrow.u.y,x2:arrow.v.x,y2:arrow.v.y}:geometry(e,byId.get(e.from),byId.get(e.to),measure);
   if(arrow)drawAnnotation(g,e,arrow,c,edgeAttrs,e.id===edgeId,clean);
   else{
    if(!clean){
     g.append(el('line',{...p,stroke:'transparent','stroke-width':20}));
     if(e.id===edgeId)selectedHalo(g,'line',p);
    }
    g.append(el('line',{...p,stroke:c,...edgeAttrs,'stroke-linecap':'round'}));
   }
   if(e.ng){
    // Per-edge NG rotation: match the connection when enabled, or keep the X
    // upright when disabled. Preview and PNG/SVG exports share this geometry.
    const mx=(arrow?.mid.x??(p.x1+p.x2)/2),my=(arrow?.mid.y??(p.y1+p.y2)/2);
    const angle=e.ngRotate===false?0:Math.atan2(p.y2-p.y1,p.x2-p.x1)*180/Math.PI;
    const half=7.5;
    const ngSymbol=el('g',{'data-ng-mark':'true',transform:`rotate(${angle} ${mx} ${my})`,'pointer-events':'none'});
    ngSymbol.append(el('line',{x1:mx-half,y1:my-half,x2:mx+half,y2:my+half,stroke:c,'stroke-width':2.3,'stroke-linecap':'round'}));
    ngSymbol.append(el('line',{x1:mx-half,y1:my+half,x2:mx+half,y2:my-half,stroke:c,'stroke-width':2.3,'stroke-linecap':'round'}));
    g.append(ngSymbol);
   }
   if(e.delink){
    let mx=(arrow?.mid.x??(p.x1+p.x2)/2),my=(arrow?.mid.y??(p.y1+p.y2)/2);
    let a=Math.atan2(p.y2-p.y1,p.x2-p.x1),ux=Math.cos(a),uy=Math.sin(a),vx=Math.cos(a+1.05),vy=Math.sin(a+1.05);
    for(let t of [-3,3])g.append(el('line',{x1:mx+t*ux-9*vx,y1:my+t*uy-9*vy,
     x2:mx+t*ux+9*vx,y2:my+t*uy+9*vy,stroke:c,'stroke-width':2}));
   }
   if(hidden&&!clean){
    const dx=p.x2-p.x1,dy=p.y2-p.y1,length=Math.hypot(dx,dy)||1;
    const cx=(arrow?.mid.x??(p.x1+p.x2)/2)-dy/length*11;
    const cy=(arrow?.mid.y??(p.y1+p.y2)/2)+dx/length*11;
    drawTransparentGuideBadge(g,cx,cy);
   }
   if(!arrow&&!clean&&e.id===edgeId)selectedDots(g,[{x:p.x1,y:p.y1},{x:p.x2,y:p.y2}]);
  }
  target.append(g);
 }
 for(const n of nodes){
  const d=measure(n),{lines}=metrics.get(n);
  const g=el('g',{'data-node':n.id,transform:`translate(${n.x},${n.y})`,'aria-label':n.text===''?(clean?(n.kind==='element'?'空エレメント':'空ラベル'):(n.kind==='element'?tr('空エレメント'):tr('空ラベル'))):n.text}),c=color(n.color);
  if(!clean){
   g.append(el('rect',{x:-d.left-4,y:-d.h/2-4,width:d.w+8,height:d.h+8,rx:7,
    fill:selected.has(n.id)?'#42bdb322':'transparent',stroke:selected.has(n.id)?'#259d94':'none','stroke-width':1.5}));
   if(n.locked&&$('showLocks').checked)drawLock(g,d);
   if(source===n.id)g.append(el('rect',{x:-d.left-7,y:-d.h/2-7,width:d.w+14,height:d.h+14,
    fill:'none',stroke:'#e29c43','stroke-dasharray':'4 3'}));
  }
  // Empty nodes stay selectable in the editor, but their placeholder frame
  // and hint are never exported. Explicit box shapes, if chosen, still export.
  if(!clean&&n.text===''){
   g.append(el('rect',{x:-d.left+2,y:-d.h/2+2,width:d.w-4,height:d.h-4,rx:6,
    fill:'none',stroke:c,'stroke-width':1.4,'stroke-dasharray':'4 4',opacity:.65,
    'pointer-events':'stroke'}));
   g.append(el('text',{'text-anchor':'middle','dominant-baseline':'central',
    'font-family':'Arial, sans-serif','font-size':10,fill:c,opacity:.68,
    'pointer-events':'none'},n.kind==='element'?tr('空エレメント'):tr('空ラベル')));
  }
  if(n.box==='rect')g.append(el('rect',{x:-d.left,y:-d.h/2,width:d.w,height:d.h,fill:'none',stroke:c}));
  if(n.box==='circle')g.append(el('ellipse',{cx:(d.right-d.left)/2,rx:d.w/2,ry:d.h/2,fill:'none',stroke:c}));
  const isBold=n.bold||(n.head&&['bold','both'].includes(state.headStyle));
  let labelLayer=g;
  if(n.blur&&n.text){
   const id='ets-blur-'+(++blurSequence),pad=n.size;
   const filter=el('filter',{id,filterUnits:'userSpaceOnUse',x:-d.left-pad,y:-d.h/2-pad,width:d.w+2*pad,height:d.h+2*pad});
   filter.append(el('feGaussianBlur',{stdDeviation:blurRadius(n)}));
   labelLayer=el('g',{filter:'url(#'+id+')'});
   g.append(filter,labelLayer);
  }
  appendRichLabel(labelLayer,n,c,isBold,lines,d.metrics);
  // Draw independent rules explicitly: SVG text-decoration can be offset by dominant-baseline.
  // Head gets an overline, underline stays below the glyph, strike crosses the glyph.
  if(n.head&&['underline','both'].includes(state.headStyle))drawTextRule(labelLayer,n,c,-.53,lines,d);
  if(n.underline)drawTextRule(labelLayer,n,c,.57,lines,d);
  if(n.strike)drawTextRule(labelLayer,n,c,-.01,lines,d);
  target.append(g);
 }
 if(!clean){
  drawEnclosureEditorOverlay(target,enclosures);
  // Endpoint handles must remain above node hit boxes.
  for(const h of target.querySelectorAll('[data-arrow-handle]'))target.append(h);
 }
}
// Text width is measured with the same family and weight used in the SVG text element.
function drawTextRule(group,n,color,yRatio,lines,d){
 if(n.text==='')return;
 const ext=labelExtents(n);
 for(let i=0;i<lines.length;i++){
  if(!lines[i].length)continue;
  const {width,shift}=d.metrics[i];
  const lineWidth=Math.min(d.w-8,Math.max(n.size*.55,width));
  const y=labelLineOffset(n,i,lines.length)+n.size*yRatio+(yRatio<0?-ext.top*.55:ext.bottom*.2);
  group.append(el('line',{x1:shift-lineWidth/2-1.2,x2:shift+lineWidth/2+1.2,y1:y,y2:y,
   stroke:color,'stroke-width':Math.max(1.2,n.size/24),'stroke-linecap':'butt',
   'pointer-events':'none'}));
 }
}
// Keep the caption's contribution separate from the member artwork bounds.
// A saved reserve means automatic caption adjustment is OFF. The measured
// minimum width, row height and anchor are frozen, not the frame coordinates.
function liveDomainLabelReserve(d){
 if(!d.labelInside)return {minWidth:0,row:0,pos:d.pos};
 const metrics=domainLabelMetrics(d,true);
 return {minWidth:metrics.width+20,row:d.fontSize*1.35+metrics.ext.top+metrics.ext.bottom+8,pos:d.pos};
}
function setDomainLabelFrameAuto(d,enabled){
 if(enabled)delete d.labelFrameReserve;
 else if(d.labelFrameReserve===undefined)d.labelFrameReserve=liveDomainLabelReserve(d);
}
function rawDomainRect(d){
 const ns=d.members.map(node).filter(Boolean),ids=new Set(d.members),es=state.edges.filter(e=>e.style!=='transparent'&&ids.has(e.from)&&ids.has(e.to));
 const b=bounds(ns,es);
 const rect={x:b.x-d.pad,y:b.y-d.pad,w:b.w+2*d.pad,h:b.h+2*d.pad};
 const reserve=d.labelFrameReserve??liveDomainLabelReserve(d);
 const extraWidth=Math.max(0,reserve.minWidth-rect.w);
 if(reserve.pos.endsWith('r'))rect.x-=extraWidth;
 rect.w+=extraWidth;
 if(reserve.pos.startsWith('t'))rect.y-=reserve.row;
 rect.h+=reserve.row;
 return rect;
}
let domainRectCache=null;
function rectIntersection(a,b){return {x:Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),y:Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y))}}
function containedRect(a,b){return a.x>=b.x-1&&a.y>=b.y-1&&a.x+a.w<=b.x+b.w+1&&a.y+a.h<=b.y+b.h+1}
function shareRegionMembers(a,b){return a.members.some(k=>b.memberIds.has(k))}
function reducibleDomainPair(a,b){return !shareRegionMembers(a,b)&&!containedRect(a.rect,b.rect)&&!containedRect(b.rect,a.rect)}
function effectiveDomainRects(){
 return domainRectCache??=computeDomainRects(state.domains);
}
// Preview layouts never replace the live cache or alter the project.
function computeDomainRects(domains){
 const items=domains.map(d=>({d,rect:rawDomainRect(d),memberIds:new Set(d.members),members:d.members,
  shrink:{l:0,r:0,t:0,b:0}}));
 const tolerance=state.regionOverlapTolerance;
 if(state.regionAvoidOverlap&&items.length>1){
  // Iteratively trim only the facing sides of unrelated regions. Respect 4px per-side minimum.
  function trim(a,sa,b,sb,amount){
   const va=Math.max(0,a.d.pad-4-a.shrink[sa]),vb=Math.max(0,b.d.pad-4-b.shrink[sb]);
   const x=Math.min(va,amount/2),y=Math.min(vb,amount/2);
   const extra=Math.min(va-x,Math.max(0,amount-x-y));
   const more=Math.min(vb-y,Math.max(0,amount-x-y-extra));
   a.shrink[sa]+=x+extra;b.shrink[sb]+=y+more;
   return x+y+extra+more;
  }
  function applyRect(q){
   const r=rawDomainRect(q.d);q.rect={x:r.x+q.shrink.l,y:r.y+q.shrink.t,
    w:r.w-q.shrink.l-q.shrink.r,h:r.h-q.shrink.t-q.shrink.b};
  }
  // Deterministic ordering for repeatable PNG exports (and independent of canvas zoom).
  for(let pass=0;pass<4;pass++){
   let changes=0;
   for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
    const a=items[i],b=items[j];if(!reducibleDomainPair(a,b))continue;
    const overlap=rectIntersection(a.rect,b.rect);
    if(overlap.x<=tolerance+.01||overlap.y<=tolerance+.01)continue;
    const ca=a.rect.x+a.rect.w/2,cb=b.rect.x+b.rect.w/2;
    const da=a.rect.y+a.rect.h/2,db=b.rect.y+b.rect.h/2;
    // Prefer shrinking the axis on which less overlap must be eliminated.
    const verticalFirst=overlap.y<overlap.x&&Math.abs(da-db)>1;
    if(verticalFirst){
     changes+=da<db?trim(a,'b',b,'t',overlap.y-tolerance):trim(a,'t',b,'b',overlap.y-tolerance);
    }else{
     changes+=ca<=cb?trim(a,'r',b,'l',overlap.x-tolerance):trim(a,'l',b,'r',overlap.x-tolerance);
    }
    applyRect(a);applyRect(b);
   }
   if(changes<.01)break;
  }
 }
 return new Map(items.map(item=>[item.d.id,item.rect]));
}
function domainRect(d){return effectiveDomainRects().get(d.id)||rawDomainRect(d)}
function remainingRegionOverlaps(){
 if(!state.regionAvoidOverlap||state.domainsVisible===false)return [];
 const rects=effectiveDomainRects(),tolerance=state.regionOverlapTolerance,remaining=[];
 const items=state.domains.map(d=>({d,rect:rects.get(d.id),memberIds:new Set(d.members),members:d.members}));
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
  const a=items[i],b=items[j];if(!reducibleDomainPair(a,b))continue;
  const v=rectIntersection(a.rect,b.rect);
  if(v.x>tolerance+.5&&v.y>tolerance+.5)remaining.push({a,b,overlap:v});
 }
 return remaining;
}
function includedDomains(ns){const ids=new Set(ns.map(n=>n.id));return state.domains.filter(d=>d.members.every(k=>ids.has(k)))}
function domainLabelPosition(d,b,metrics){
 const right=d.pos.endsWith('r'),bottom=d.pos.startsWith('b');
 const tx=right?b.x+b.w-5:b.x+5;
 const insideBaseline=bottom
  ?b.y+b.h-6-d.fontSize*.3-metrics.ext.bottom
  :b.y+6+d.fontSize*1.05+metrics.ext.top;
 const outsideBaseline=bottom?b.y+b.h+8+d.fontSize*.8:b.y-9;
 return {right,tx,ty:d.labelInside?insideBaseline:outsideBaseline};
}
function drawDomains(target,ns,palette,clean=false){
 if(state.domainsVisible===false)return;
 const ds=includedDomains(ns).slice().sort((a,b)=>{
  const x=domainRect(a),y=domainRect(b);return y.w*y.h-x.w*x.h;
 });
 for(const d of ds){
  const b=domainRect(d),c=palette==='paper'?'#111111':d.color==='auto'?(palette==='theme'?ink():'#111111'):d.color;
  const g=el('g',{'data-domain':d.id,'pointer-events':'none'});
  g.append(el('rect',{x:b.x,y:b.y,width:b.w,height:b.h,rx:8,fill:d.fill?c:'none',
   'fill-opacity':d.fill?.07:0,stroke:c,'stroke-width':1.5,
   'stroke-dasharray':d.line==='dash'?'7 5':d.line==='dot'?'2 5':'none'}));
  const metrics=domainLabelMetrics(d,!clean&&domainId===d.id);
  const {right,tx,ty}=domainLabelPosition(d,b,metrics);
  if(!clean){
   // Match the label's font and selected weight when sizing its click target.
   const hitWidth=Math.max(24,metrics.width+12);
   const hitX=right?tx-hitWidth+6:tx-6;
   const hitY=ty-d.fontSize*1.05-metrics.ext.top;
   const hitHeight=d.fontSize*1.35+metrics.ext.top+metrics.ext.bottom;
   const hit=el('g',{'data-domain-label':d.id,class:domainId===d.id?'active':''});
   hit.append(el('rect',{class:'domain-label-target',x:hitX,y:hitY,
    width:hitWidth,height:hitHeight,rx:4,fill:'transparent','pointer-events':'all'}));
   hit.append(makeDomainLabel(d,tx,ty,right,c,metrics));
   g.append(hit);
   g.removeAttribute('pointer-events');
  }else{
   g.append(makeDomainLabel(d,tx,ty,right,c,metrics));
  }
  target.append(g);
 }
}
function domainBounds(ns,es=[]){
 const b=bounds(ns,es);
 if(state.domainsVisible===false)return {x:b.x-2,y:b.y-2,w:b.w+4,h:b.h+4};
 let x=b.x,y=b.y,right=b.x+b.w,bottom=b.y+b.h;
 for(const d of includedDomains(ns)){
  const r=domainRect(d);
  x=Math.min(x,r.x);y=Math.min(y,r.y);
  right=Math.max(right,r.x+r.w);bottom=Math.max(bottom,r.y+r.h);
  if(d.labelInside&&d.labelFrameReserve===undefined)continue;
  const metrics=domainLabelMetrics(d);
  const {right:anchoredRight,tx,ty}=domainLabelPosition(d,r,metrics);
  x=Math.min(x,anchoredRight?tx-metrics.width-5:tx-5);
  right=Math.max(right,anchoredRight?tx+5:tx+metrics.width+5);
  y=Math.min(y,ty-d.fontSize*1.05-metrics.ext.top-4);
  bottom=Math.max(bottom,ty+d.fontSize*.3+metrics.ext.bottom+4);
 }
 return {x:x-2,y:y-2,w:right-x+4,h:bottom-y+4};
}
function currentDomain(){return state.domains.find(d=>d.id===domainId)}
