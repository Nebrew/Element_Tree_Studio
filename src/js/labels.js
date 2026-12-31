function parseRichText(text='',legacy=false){
 const parts=[],groups=new Map(richTextGroups(text,legacy).map(g=>[g.start,g]));
 function emit(value,path,styles){
  if(!value)return;
  const prev=parts[parts.length-1],script=path.at(-1)||'normal';
  if(prev&&prev.script===script&&prev.scriptPath.join(',')===path.join(',')&&
   ['smallCaps','bold','italic','underline','strike'].every(k=>prev[k]===styles[k]))prev.text+=value;
  else parts.push({text:value,script,scriptPath:[...path],...styles});
 }
 function walk(start,end,path,styles){
  let buffer='';
  for(let i=start;i<end;){
   const g=groups.get(i);
   if(g){
    emit(buffer,path,styles);buffer='';
    const script=['sup','sub'].includes(g.kind);
    walk(g.content,g.close,script?[...path,g.kind]:path,script?styles:{...styles,[g.kind]:true});
    i=g.end;continue;
   }
   buffer+=text[i++];
  }
  emit(buffer,path,styles);
 }
 walk(0,text.length,[],{smallCaps:false,bold:false,italic:false,underline:false,strike:false});
 return parts;
}
// Both an actual line break (Shift+Enter) and the two typed characters \n
// are interpreted as line separators. Keep the original text in JSON.
function displayLines(n){
 return (n.text||'').replace(/\r\n?/g,'\n').replace(/\\n/g,'\n').split('\n');
}
function richNodeLines(n,legacy=!!n.legacyRichText){
 const rawLines=displayLines(n);
 if(legacy)return rawLines.map(line=>parseRichText(line,true));
 const lines=[[]];
 for(const part of parseRichText(rawLines.join('\n'))){
  part.text.split('\n').forEach((text,i)=>{
   if(i)lines.push([]);
   if(text)lines.at(-1).push({...part,text});
  });
 }
 return lines;
}
function displaySegmentLines(n){
 if(n.text==='')return [];
 const showBars=n.kind==='element'&&state.bars&&!n.hideBars;
 const rawLines=displayLines(n);
 return richNodeLines(n).map((parts,i)=>{
  if(!parts.length&&!rawLines[i])return [];
  return showBars?[{text:'|',scriptPath:[],autoBar:true},...parts,{text:'|',scriptPath:[],autoBar:true}]:parts;
 });
}
// Previously literal sequences must remain literal in imported v19 data.
function needsLegacyRichText(item,region=false){
 if(region)return typeof item.label==='string'&&(
  JSON.stringify(parseRichText(item.label,true))!==JSON.stringify(parseRichText(item.label))||
  needsLegacyRichText({text:item.label}));
 return typeof item.text==='string'&&
  JSON.stringify(richNodeLines(item,true))!==JSON.stringify(richNodeLines(item,false));
}
function displaySegments(n){return displaySegmentLines(n).flat()}
function segmentFontSize(base,script){
 const path=Array.isArray(script)?script:(script==='normal'?[]:[script]);
 let size=base;
 for(const _ of path)size=Math.max(10,size*SCRIPT_SCALE);
 return size;
}
function scriptBaselineShift(base,path){
 let shift=0,size=base;
 for(const level of path){
  shift+=(level==='sup'?SUP_SHIFT:-SUB_SHIFT)*size;
  size=Math.max(10,size*SCRIPT_SCALE);
 }
 return shift;
}
function segmentFontFamily(n){
 const name=n.font&&n.font!=='inherit'?n.font:
  (state.elementFont||'Times New Roman');
 return FONT_FAMILIES[name]||FONT_FAMILIES['Times New Roman'];
}
function label(n){return displayLines(n).join('\n')}
function labelExtents(n){
 const parts=displaySegments(n);
 let top=0,bottom=0;
 for(const part of parts){
  if(!part.scriptPath.length)continue;
  if(part.scriptPath.length===1){
   if(part.script==='sup')top=Math.max(top,n.size*.34);
   if(part.script==='sub')bottom=Math.max(bottom,n.size*.22);
  }else{
   const y=scriptBaselineShift(n.size,part.scriptPath);
   // Allow for the reduced glyph's ascenders/descenders as well as its baseline.
   top=Math.max(top,Math.max(0,y-n.size*.16));
   bottom=Math.max(bottom,Math.max(0,-y-n.size*.1));
  }
 }
 return {top,bottom};
}
const textMeasure=document.createElement('canvas').getContext('2d');
function labelPartMetrics(n,part,bold){
 const size=segmentFontSize(n.size,part.scriptPath);
 const variant=n.smallCaps||part.smallCaps?'small-caps ':'';
 const weight=bold||part.bold?'bold ':'';
 const posture=n.italic||part.italic?'italic ':'';
 if(!textMeasure)return {width:Array.from(part.text).length*size*.62};
 textMeasure.font=`${posture}${variant}${weight}${size}px ${segmentFontFamily(n)}`;
 textMeasure.textBaseline='alphabetic';
 return textMeasure.measureText(part.text);
}
function measureLabelPart(n,part,bold){
 return labelPartMetrics(n,part,bold).width;
}
function measureSegmentLine(n,parts,bold=false){
 return parts.reduce((width,part)=>width+measureLabelPart(n,part,bold),0);
}
function labelLineMetrics(n,parts,bold){
 let width=0,bodyStart=null,bodyEnd=null,ascent=-Infinity,descent=-Infinity;
 for(const part of parts){
  const metric=labelPartMetrics(n,part,bold);
  const end=width+metric.width;
  // Center the visible ink, including bars. Scripts must not move the base line.
  if(!part.scriptPath.length&&part.text.trim()&&Number.isFinite(metric.actualBoundingBoxAscent)&&Number.isFinite(metric.actualBoundingBoxDescent)){
   ascent=Math.max(ascent,metric.actualBoundingBoxAscent);
   descent=Math.max(descent,metric.actualBoundingBoxDescent);
  }
  if(!part.autoBar&&!part.scriptPath.length&&part.text.trim()){
   if(bodyStart===null)bodyStart=width;
   bodyEnd=end;
  }
  width=end;
 }
 const shift=state.labelCenter==='body'&&bodyStart!==null?(width-bodyStart-bodyEnd)/2:0;
 const baseline=ascent+descent>0?(ascent-descent)/2:n.size*.32;
 return {width,shift,baseline};
}
function labelLineStep(n){return n.size*1.35;}
function labelLineOffset(n,index,count){return (index-(count-1)/2)*labelLineStep(n);}
function dims(n,lines=displaySegmentLines(n)){
 if(n.text===''){
  const w=Math.max(78,n.size*2.6);
  return {w,h:Math.max(38,n.size*1.45),left:w/2,right:w/2,metrics:[]};
 }
 const bold=n.bold||(n.head&&['bold','both'].includes(state.headStyle));
 const ext=labelExtents(n),metrics=lines.map(parts=>labelLineMetrics(n,parts,bold));
 const left=6+Math.max(n.size*.55,...metrics.map(m=>m.width/2-m.shift));
 const right=6+Math.max(n.size*.55,...metrics.map(m=>m.width/2+m.shift));
 const h=n.size*1.45+(lines.length-1)*labelLineStep(n)+ext.top+ext.bottom;
 return {w:left+right,h,left,right,metrics};
}
function ink(){return state.dark?'#e4edf4':'#253344'}
function geometry(e,a=node(e.from),b=node(e.to),measure=dims){
 const dx=b.x-a.x,dy=b.y-a.y;
 function trim(n,xDirection){
  const d=measure(n);
  const side=xDirection<0?d.left:d.right;
  return Math.min(dx?side/Math.abs(dx):Infinity,dy?d.h/2/Math.abs(dy):Infinity,.45);
 }
 const ta=trim(a,dx),tb=trim(b,-dx);
 return {x1:a.x+dx*ta,y1:a.y+dy*ta,x2:b.x-dx*tb,y2:b.y-dy*tb};
}

// Annotations keep their two owner nodes. Optional tip coordinates are
// page-local overrides; moving an owner still moves its attached tip.
