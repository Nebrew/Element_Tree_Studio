function save(){saveProject()}
bind('save',save);bind('load',()=>$('file').click());bind('append',()=>$('appendFiles').click());
// Convert historical JSON in a cloned object, before validating today's schema.
// The migration itself is pure with respect to the live diagram and never
// rewrites a user's original JSON file. v1.50 adds v13 for independent enclosures.
function migrateLegacyJSON(s){
 const originalVersion=s.version;
 if(originalVersion===1){
  s.tierGap=115;s.guides=true;s.snap=true;
  const ys=[...new Set(s.nodes.map(n=>n.y))].sort((a,b)=>a-b),rows=[];
  for(const y of ys)if(!rows.length||y-rows[rows.length-1]>35)rows.push(y);
  for(const n of s.nodes)n.tier=Math.max(1,rows.reduce((best,y,i)=>Math.abs(y-n.y)<Math.abs(rows[best]-n.y)?i:best,0)+1);
 }
 if(s.nodeGap===undefined)s.nodeGap=110;
 if(s.verticalGuides===undefined)s.verticalGuides=false;
 if(s.verticalSnap===undefined)s.verticalSnap=false;
 s.keepTiers=true; // Legacy behavior: this field is always enabled.
 if(s.elementFont===undefined)s.elementFont='Georgia';
 if(s.labelCenter===undefined)s.labelCenter='full';
 for(const n of s.nodes){
  if(n&&n.font===undefined)n.font='inherit';
  if(originalVersion<18&&n&&n.kind==='label'&&n.font==='inherit')n.font='Arial';
  if(n&&n.smallCaps===undefined)n.smallCaps=false; // v16: preserve old labels
  if(n&&n.italic===undefined)n.italic=false; // v17: preserve old labels
  if(n&&originalVersion<6&&n.strike===undefined)n.strike=false;
  if(n&&originalVersion<10&&n.hideBars===undefined)n.hideBars=false;
 }
 for(const e of s.edges){
  if(!e)continue;
  if(originalVersion<4){e.shape='line';e.triangleWidth=80;e.triangleGap=10;}
  if(originalVersion<11&&e.prevStyle===undefined)e.prevStyle=e.style==='transparent'?'solid':e.style;
  if(originalVersion<12&&e.ng===undefined)e.ng=false;
  // v1.54.3: optional per-edge display setting; old JSON keeps rotated NG.
  if(e.ngRotate===undefined)e.ngRotate=true;
 }
 if(originalVersion<13)s.enclosures=[];
 if(originalVersion<14&&Array.isArray(s.enclosures))for(const a of s.enclosures){
  if(!a)continue;
  a.follow=false;a.targets=[];a.followOffsetX=0;a.followOffsetY=0;a.followScaleW=1;a.followScaleH=1;
 }
 if(originalVersion<3)s.domains=[];
 if(originalVersion<5)s.domainsVisible=true;
 if(originalVersion<6)s.autoRegionColor=true;
 if(originalVersion<7){
  s.regionColorMode='fixed';s.regionDefaultColors={...REGION_DEFAULT_COLORS};
  s.regionColorStep=Array.isArray(s.domains)?s.domains.length:0;
 }
 if(originalVersion<8){s.regionAvoidOverlap=false;s.regionOverlapTolerance=15;}
 if(Array.isArray(s.domains))for(const d of s.domains)if(d&&d.fontSize===undefined)d.fontSize=24;
 if(originalVersion<18&&Array.isArray(s.domains))for(const d of s.domains)if(d&&d.font===undefined)d.font='Arial';
 if(originalVersion<19&&Array.isArray(s.domains))for(const d of s.domains)if(d)delete d.labelFrameReserve;
 if(originalVersion<20){
  for(const n of s.nodes)if(n&&needsLegacyRichText(n))n.legacyRichText=true;
  if(Array.isArray(s.domains))for(const d of s.domains)if(d&&needsLegacyRichText(d,true))d.legacyRichText=true;
 }
 if(originalVersion<21)for(const e of s.edges)if(e?.kind==='arrow')e.vertical=false;
 s.version=CURRENT_JSON_VERSION;
 return s;
}
function validDomainLabelReserve(r){
 return r!==null&&typeof r==='object'&&!Array.isArray(r)&&
  Number.isFinite(r.minWidth)&&r.minWidth>=0&&r.minWidth<=1000000&&
  Number.isFinite(r.row)&&r.row>=0&&r.row<=1000000&&
  ['tl','tr','bl','br'].includes(r.pos);
}
const validJSONColor=c=>typeof c==='string'&&(c==='auto'||/^#[0-9a-f]{6}$/i.test(c));
function validate(s){
 const fail=()=>{throw Error(tr('Element Tree Studio の有効なJSONではありません'))};
 try{s=clone(s)}catch{fail()}
 if(!s||s.format!=='ElementTreeStudio'||!Number.isInteger(s.version)||s.version<1||s.version>CURRENT_JSON_VERSION||
  !Array.isArray(s.nodes)||!Array.isArray(s.edges)||s.nodes.length>limits.nodes||s.edges.length>limits.edges)fail();
 s=migrateLegacyJSON(s);
 if(typeof s.title!=='string'||typeof s.notes!=='string'||typeof s.bars!=='boolean'||
  typeof s.dark!=='boolean'||!FONT_NAMES.includes(s.elementFont)||!['body','full'].includes(s.labelCenter)||!['underline','bold','both'].includes(s.headStyle))fail();
 const ids=new Map(),edgeKeys=new Set(),pairs=new Set();
 for(const n of s.nodes){
  if(!n||typeof n.id!=='string'||!n.id||ids.has(n.id)||
   !['element','label'].includes(n.kind)||typeof n.text!=='string'||n.text.length>200||
   !Number.isFinite(n.x)||!Number.isFinite(n.y)||Math.abs(n.x)>1e6||Math.abs(n.y)>1e6||
   (n.blur!==undefined&&(!Number.isInteger(n.blur)||n.blur<1||n.blur>10))||
   (n.locked!==undefined&&typeof n.locked!=="boolean")||!Number.isFinite(n.size)||n.size<12||n.size>100||!['inherit',...FONT_NAMES].includes(n.font)||!validJSONColor(n.color)||
   !['none','circle','rect'].includes(n.box)||
   ['head','bold','italic','smallCaps','underline','strike','hideBars'].some(k=>typeof n[k]!=='boolean')||
   (n.legacyRichText!==undefined&&typeof n.legacyRichText!=='boolean')||
   !Number.isInteger(n.tier)||n.tier<1||n.tier>2000)fail();
  ids.set(n.id,n);
 }
 for(const e of s.edges){
  if(!e)fail();
  if(e.kind==='arrow'&&!validArrow(e))fail();
  const pair=JSON.stringify([e.from,e.to,e.kind]);
  if(typeof e.id!=='string'||!e.id||ids.has(e.id)||edgeKeys.has(e.id)||pairs.has(pair)||
   !ids.has(e.from)||!ids.has(e.to)||e.from===e.to||!['tree','arrow'].includes(e.kind)||
   !['solid','dash','dot','transparent'].includes(e.style)||!validJSONColor(e.color)||
   typeof e.delink!=='boolean'||typeof e.ng!=='boolean'||typeof e.ngRotate!=='boolean'||typeof e.vertical!=='boolean'||
   (e.prevStyle!==undefined&&!['solid','dash','dot'].includes(e.prevStyle))||
   (e.ng&&e.delink)||(e.ng&&e.shape==='triangle')||
   !['line','triangle'].includes(e.shape)||(e.kind==='arrow'&&(e.shape!=='line'||e.vertical))||
   !Number.isInteger(e.triangleWidth)||e.triangleWidth<20||e.triangleWidth>400||
   !Number.isInteger(e.triangleGap)||e.triangleGap<0||e.triangleGap>120)fail();
  if(e.vertical&&Math.abs(ids.get(e.from).x-ids.get(e.to).x)>.01)fail();
  edgeKeys.add(e.id);pairs.add(pair);
 }
 if(!s.view||['x','y','w','h'].some(k=>!Number.isFinite(s.view[k]))||s.view.w<=0||s.view.h<=0||
  !Number.isFinite(s.nodeGap)||s.nodeGap<60||s.nodeGap>300||typeof s.keepTiers!=='boolean'||
  !Number.isFinite(s.tierGap)||s.tierGap<60||s.tierGap>300||typeof s.guides!=='boolean'||typeof s.verticalGuides!=='boolean'||typeof s.snap!=='boolean'||typeof s.verticalSnap!=='boolean'||
  typeof s.domainsVisible!=='boolean'||typeof s.autoRegionColor!=='boolean'||
  !['fixed','order'].includes(s.regionColorMode)||!s.regionDefaultColors||
  typeof s.regionDefaultColors!=='object'||Array.isArray(s.regionDefaultColors)||
  !['V','C','CV','custom'].every(k=>typeof s.regionDefaultColors[k]==='string'&&/^#[0-9a-f]{6}$/i.test(s.regionDefaultColors[k]))||
  !Number.isSafeInteger(s.regionColorStep)||s.regionColorStep<0||s.regionColorStep>1e9||
  typeof s.regionAvoidOverlap!=='boolean'||!Number.isInteger(s.regionOverlapTolerance)||
  s.regionOverlapTolerance<0||s.regionOverlapTolerance>50)fail();
 if(!Array.isArray(s.enclosures)||s.enclosures.length>limits.enclosures)fail();
 const enclosureIds=new Set();
 for(const a of s.enclosures){
  if(!a||typeof a.id!=='string'||!a.id||ids.has(a.id)||edgeKeys.has(a.id)||enclosureIds.has(a.id)||
    !['ellipse','rect'].includes(a.shape)||
    ![a.x,a.y,a.w,a.h,a.rotation,a.strokeWidth,a.opacity].every(Number.isFinite)||
    Math.abs(a.x)>1e6||Math.abs(a.y)>1e6||a.w<20||a.w>20000||a.h<20||a.h>20000||
    a.rotation< -360||a.rotation>360||a.strokeWidth<.5||a.strokeWidth>30||
    a.opacity<.1||a.opacity>1||typeof a.color!=='string'||!(a.color==='auto'||/^#[0-9a-f]{6}$/i.test(a.color))||
    !['solid','dash','dot'].includes(a.line)||typeof a.follow!=='boolean'||
    !Array.isArray(a.targets)||a.targets.length>2000||
    new Set(a.targets).size!==a.targets.length||a.targets.some(k=>typeof k!=='string'||!ids.has(k))||
    (a.follow&&!a.targets.length)||
    ![a.followOffsetX,a.followOffsetY,a.followScaleW,a.followScaleH].every(Number.isFinite)||
    Math.abs(a.followOffsetX)>2000000||Math.abs(a.followOffsetY)>2000000||
    a.followScaleW<=0||a.followScaleW>1000||a.followScaleH<=0||a.followScaleH>1000)fail();
  enclosureIds.add(a.id);
 }
 if(!Array.isArray(s.domains)||s.domains.length>limits.domains)fail();
 const domainIds=new Set();
 for(const d of s.domains){
  if(!d||!Number.isFinite(d.fontSize)||d.fontSize<8||d.fontSize>100||(d.font!==undefined&&!FONT_NAMES.includes(d.font))||
   (d.legacyRichText!==undefined&&typeof d.legacyRichText!=='boolean')||
   (d.labelInside!==undefined&&typeof d.labelInside!=='boolean')||
   (d.labelFrameReserve!==undefined&&!validDomainLabelReserve(d.labelFrameReserve))||
   typeof d.id!=='string'||!d.id||ids.has(d.id)||edgeKeys.has(d.id)||domainIds.has(d.id)||enclosureIds.has(d.id)||
   typeof d.label!=='string'||!d.label.trim()||d.label.length>80||
   !Array.isArray(d.members)||!d.members.length||d.members.length>2000||
   new Set(d.members).size!==d.members.length||d.members.some(k=>!ids.has(k))||
   !['dash','dot','solid'].includes(d.line)||!['tl','tr','bl','br'].includes(d.pos)||
   !validJSONColor(d.color)||typeof d.fill!=='boolean'||!Number.isFinite(d.pad)||d.pad<4||d.pad>150)fail();
  domainIds.add(d.id);
 }
 return s;
}
function importedTitle(jsonTitle,sourceFileName=null){
 const title=typeof jsonTitle==='string'?jsonTitle.trim():'';
 if(title&&title!=='Untitled')return title;
 const basename=typeof sourceFileName==='string'?sourceFileName.replace(/\.json$/i,'').trim():'';
 return basename||title||'Untitled';
}


function appendStates(items){
 // Build a detached candidate. On any error preserve both the live page and its history.
 const incoming=items.map(item=>({name:item.name,data:validate(item.data)}));
 const total=key=>state[key].length+incoming.reduce((sum,item)=>sum+item.data[key].length,0);
 if(total('nodes')>limits.nodes||total('edges')>limits.edges)
  throw Error(tr('結合後は2000ノード・5000接続以内にしてください'));
 if(total('domains')>limits.domains)throw Error(tr('領域は合計500個以内にしてください'));
 if(total('enclosures')>limits.enclosures)throw Error(tr('強調囲みは合計500個以内にしてください'));
 if(!incoming.some(v=>v.data.nodes.length||v.data.enclosures.length))
  return notify(tr('選択したJSONには追加する構造がありません'));
 const next=clone(state),added=[];
 const used=new Set([...state.nodes,...state.edges,...state.domains,...state.enclosures].map(v=>v.id));
// Appending a single JSON into an empty Untitled diagram adopts its title;
// adding to an existing diagram never overwrites the existing figure's title.
if(!state.nodes.length&&!state.enclosures.length&&incoming.length===1&&(!state.title.trim()||state.title.trim()==='Untitled')){
 next.title=importedTitle(incoming[0].data.title,incoming[0].name);
}
 const freshId=()=>{let k;do{k=id()}while(used.has(k));used.add(k);return k};
 const extent=diagram=>expandBoundsWithEnclosures(diagram.nodes.length?bounds(diagram.nodes):null,diagram.enclosures);
 for(const {data:v,name} of incoming){
  if(!v.nodes.length&&!v.enclosures.length)continue;
  const b=extent(v),previous=extent(next),map=new Map();
  const dx=previous?previous.x+previous.w+state.nodeGap-b.x:0;
  // validate() already cloned the input; no second deep copy is necessary.
  for(const n of v.nodes){
   const nid=freshId();map.set(n.id,nid);
   next.nodes.push({...n,id:nid,x:n.x+dx});added.push(nid);
  }
  for(const e of v.edges)next.edges.push(offsetArrow({...e,id:freshId(),from:map.get(e.from),to:map.get(e.to)},dx,0));
  for(const d of v.domains)next.domains.push({...d,id:freshId(),members:d.members.map(k=>map.get(k))});
  for(const a of v.enclosures)next.enclosures.push({...a,id:freshId(),x:a.x+dx,targets:a.targets.map(k=>map.get(k))});
  if(v.notes.trim())next.notes+=(next.notes?'\n\n':'')+'【追加：'+(v.title||name||'Untitled')+'】\n'+v.notes;
 }
 validate(next);
 enclosureTargetEditingId=null;
 record();state=next;updateFollowingEnclosures();chooseSelection('node',added);setMode('select',false);fit();sync();scheduleAutoSave();
 notify(incoming.length+tr('ファイルから')+added.length+tr('ノードを追加しました。接続モードで既存の構造とつなげられます'))}
$('appendFiles').onchange=async()=>{const files=Array.from($('appendFiles').files);if(!files.length)return;try{const items=[];for(const f of files){if(f.size>JSON_FILE_LIMIT)throw Error(f.name+tr('：JSONは10MB以下にしてください'));try{items.push({name:f.name,data:validate(JSON.parse(await f.text()))})}catch(e){throw Error(f.name+'：'+e.message)}}appendStates(items)}catch(e){notify(tr('追加できませんでした（現在の図は保持）：')+e.message)}finally{$('appendFiles').value=''}};

// The image exporter uses exactly the same scene renderer as the preview,
// but explicitly requests output-only artwork (no editor guides/handles).
