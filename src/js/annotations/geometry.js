function arrowGeometry(e,a=node(e.from),b=node(e.to),measure=dims){
 const start=e.ax==null?a:{x:e.ax,y:e.ay},end=e.bx==null?b:{x:e.bx,y:e.by};
 const dx=end.x-start.x,dy=end.y-start.y,len=Math.hypot(dx,dy)||1;
 const nx=-dy/len,ny=dx/len;
 const base={x:(start.x+end.x)/2,y:(start.y+end.y)/2};
 const bend=e.bend||0;
 const control={x:base.x+2*bend*nx,y:base.y+2*bend*ny};
 function tip(n,attached){
  if(!attached)return n;
  const d=measure(n),x=control.x-n.x,y=control.y-n.y;
  const t=Math.min(x?((x<0?d.left:d.right)+2)/Math.abs(x):Infinity,y?(d.h/2+2)/Math.abs(y):Infinity,.91);
  return {x:n.x+t*x,y:n.y+t*y};
 }
 const u=tip(start,e.ax==null),v=tip(end,e.bx==null);
 const mid={x:(u.x+2*control.x+v.x)/4,y:(u.y+2*control.y+v.y)/4};
 const path='M '+u.x+' '+u.y+' Q '+control.x+' '+control.y+' '+v.x+' '+v.y;
 return {u,v,mid,control,path,nx,ny};
}
function drawAnnotation(g,e,q,c,attrs,active,clean){
 const {u,v,control,mid,path}=q,width=e.weight||1.8;
 const curve={d:path,fill:'none','stroke-linecap':'round'};
 if(!clean)g.append(el('path',{...curve,stroke:active?'#9873ef':'transparent','stroke-width':20,opacity:.25,'pointer-events':'stroke'}));
 // Trim only the visible shaft. Keep the full quadratic for hit testing,
 // tangent angles, handles and labels. Restrict the Bezier to [lo,hi].
 const scale=1+(width-1.8)*.08;
 const startHead=e.direction==='back'||e.direction==='both',endHead=e.direction!=='back';
 const inset=e.tip==='dot'?4*scale:Math.max(2*scale,1.38*width);
 const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 const at=t=>mix(mix(u,control,t),mix(control,v,t),t);
 function trim(tip,reverse){
  let a=0,b=startHead&&endHead ? 0.5 : 1;
  for(let i=0;i<16;i++){
   const t=(a+b)/2,p=at(reverse?1-t:t);
   if(Math.hypot(p.x-tip.x,p.y-tip.y)<inset)a=t;else b=t;
  }
  return b;
 }
 const lo=startHead?trim(u,false):0,hi=endHead?1-trim(v,true):1;
 const a=at(lo),b=at(hi),k=mix(mix(u,control,lo),mix(control,v,lo),hi);
 if(hi>lo)g.append(el('path',{...curve,...attrs,d:'M '+a.x+' '+a.y+' Q '+k.x+' '+k.y+' '+b.x+' '+b.y,stroke:c,'stroke-linecap':'butt','stroke-width':width}));

 function head(t){
  const angle=Math.atan2(t.y-control.y,t.x-control.x)*180/Math.PI;
  const transform='translate('+t.x+' '+t.y+') rotate('+angle+') scale('+scale+')';
  if(e.tip==='open'){
