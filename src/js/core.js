
const APP_VERSION='1.90.4', CURRENT_JSON_VERSION=21, JSON_FILE_LIMIT=10*1024*1024;
const REGION_DEFAULT_COLORS={V:'#287dba',C:'#ad5270',CV:'#23806a',custom:'#8b61bb'};
const REGION_ORDER_COLORS=['#287dba','#ad5270','#23806a','#8b61bb'];
// Allowed font names are an allowlist: JSON and SVG cannot inject CSS or URLs.
const FONT_FAMILIES={
 'Georgia':'Georgia, Times New Roman, serif', // legacy element appearance
 'Times New Roman':'"Times New Roman", Times, serif',
 'Arial':'Arial, sans-serif',
 'DejaVu Sans':'"DejaVu Sans", "Noto Sans", sans-serif'
};
const FONT_NAMES=Object.keys(FONT_FAMILIES);
const NODE_SWATCH_COLORS=['auto','#147d80','#376bb5','#b54561','#9868bd','#d78b22','#505b69','#b94a3b','#518747','#239ac2','#cc7c99'];
const GUIDE_PREF_KEY='element-tree-studio-shortcut-guide';
const FOLLOW_PREF_KEY='element-tree-studio-node-follow';
const FOLLOW_SMOOTH_PREF_KEY='element-tree-studio-node-follow-smooth';
// Preferences are not part of the diagram; unavailable storage keeps defaults.
function readEnabledPreference(key){
 try{return localStorage.getItem(key)!=='false';}
 catch{return true;}
}
let guideVisible=readEnabledPreference(GUIDE_PREF_KEY);
let followEnabled=readEnabledPreference(FOLLOW_PREF_KEY);
let smoothFollowEnabled=readEnabledPreference(FOLLOW_SMOOTH_PREF_KEY);
// Persisted document: defaults and schema / migration live independently of UI state.
const fresh=()=>({format:'ElementTreeStudio',version:CURRENT_JSON_VERSION,domains:[],enclosures:[],domainsVisible:true,regionAvoidOverlap:true,regionOverlapTolerance:15,autoRegionColor:true,regionColorMode:'fixed',regionDefaultColors:{...REGION_DEFAULT_COLORS},regionColorStep:0,nodeGap:110,keepTiers:true,tierGap:115,guides:true,verticalGuides:false,snap:true,verticalSnap:false,title:'Untitled',notes:'',bars:true,headStyle:'underline',elementFont:'Times New Roman',labelCenter:'body',dark:true,nodes:[],edges:[],view:{x:0,y:0,w:1000,h:700}});
// Transient selection and interaction state. Never serialize these variables.
let domainId=null, enclosureId=null, enclosureTargetEditingId=null;
let enclosureRotationHold=null; // one Undo step per continuous key press
let fitMode=false; // Only window-resize re-fits when the user last chose 全体表示.
let followAnimation=null, followDisplayView=null; // Camera-only, never serialized.
function stopFollowAnimation(keepCurrent=false){
 if(keepCurrent&&followDisplayView&&state){state.view.x=followDisplayView.x;state.view.y=followDisplayView.y;}
 if(followAnimation)cancelAnimationFrame(followAnimation.raf);
 followAnimation=null;followDisplayView=null;
}
function cameraViewBox(v){return `${v.x} ${v.y} ${v.w} ${v.h}`;}
function startFollowAnimation(from){
 if(!smoothFollowEnabled||!followEnabled||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const goal={...state.view};
 stopFollowAnimation();
 followDisplayView={...goal,x:from.x,y:from.y};
 const motion={raf:0,started:null};followAnimation=motion;
 const tick=timestamp=>{
  if(followAnimation!==motion)return;
  if(motion.started===null)motion.started=timestamp;
  const t=Math.min(1,(timestamp-motion.started)/220),ease=1-Math.pow(1-t,3);
  followDisplayView={...goal,x:from.x+(goal.x-from.x)*ease,y:from.y+(goal.y-from.y)*ease};
  svg.setAttribute('viewBox',cameraViewBox(followDisplayView));
  drawGuides();
  if(t<1)motion.raf=requestAnimationFrame(tick);
  else{followAnimation=null;followDisplayView=null;svg.setAttribute('viewBox',cameraViewBox(state.view));}
 };
 motion.raf=requestAnimationFrame(tick);
}
let state=fresh();
let selected=new Set(),activeSelectionId=null,edgeId=null;
let arrowOn=false,showArrows=true;
let selectionTarget='node',keyboardFocusTarget='node',mode='select',source=null;
let gesture=null;
// History and persistence are separate from selection and pointer gestures.
let undoStack=[],redoStack=[],autoTimer,restorable=null;
try{restorable=localStorage.getItem(KEY)}catch{}
const activeEnclosure=()=>state.enclosures.find(a=>a.id===enclosureId);
function selectedNodes(){return state.nodes.filter(n=>selected.has(n.id));}
const svg=$('stage'),drawing=$('drawing');const id=()=> 'id'+Date.now().toString(36)+Math.random().toString(36).slice(2,9);const node=id=>state.nodes.find(n=>n.id===id),edge=()=>state.edges.find(e=>e.id===edgeId);
// v1.54 audit: normal selection is mutually exclusive across node / region / edge.
// The only intentional exception is preserving selected nodes alongside a region
// while editing its membership (keepNodes / keepDomain). The Y workflows keep
// their pending target IDs outside JSON and must not be folded into selection.
// v1.45: The selection transition is UI-only; never write it into saved JSON.
// Keep explicit exceptions for the region inspector (keepNodes), the membership
// workflow (keepDomain), and pending keyboard connections (keepSource).
function chooseSelection(kind, targets=null, opts={}){
 if(!['node','region','edge'].includes(kind))throw Error('Unknown selection kind: '+kind);
 const {extend=false,toggle=false,focus=null,keepDomain=false,keepNodes=false,keepSource=false}=opts;
 if(kind==='node'){
  const supplied=targets==null?[]:typeof targets==='string'?[targets]:Array.from(targets);
  const ids=supplied.filter(k=>!!node(k));
  if(toggle&&ids.length===1){
   const next=new Set(selected);if(next.has(ids[0]))next.delete(ids[0]);else next.add(ids[0]);selected=next;
  }else selected=extend?new Set([...selected,...ids]):new Set(ids);
  activeSelectionId=focus&&selected.has(focus)?focus:(ids.length&&selected.has(ids.at(-1))?ids.at(-1):[...selected].at(-1)||null);
  edgeId=null;
  if(!keepDomain)domainId=null;
 }else if(kind==='region'){
  domainId=targets&&state.domains.some(d=>d.id===targets)?targets:null;
  edgeId=null;
  if(!keepNodes){selected.clear();activeSelectionId=null;}
 }else{
  edgeId=targets&&state.edges.some(e=>e.id===targets)?targets:null;
  domainId=null;
  selected.clear();activeSelectionId=null;
 }
 if(!keepSource)source=null;
 if(enclosureTargetEditingId&&kind!=='node')enclosureTargetEditingId=null;
 enclosureId=null;
 selectionTarget=kind;keyboardFocusTarget=kind;
}

function notify(t){$('toast').textContent=t;$('toast').style.display='block';clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('toast').style.display='none',3400)}
// Drop obsolete redo entries before allocating the shared history budget.
function rememberUndo(snapshot){
 redoStack.length=0;
 undoStack.push(snapshot);
 trimHistory();
}
function record(){rememberUndo(clone(state))}
function mutate(action){
 record();
 action();
 changed();
}
function isJSONSaved(){return projectSaved();}
function updateSaveStatus(){
 if(isDemoFrame){$('saveState').textContent=uiLang==='ja'?'自動実演 · 保存されません':'Demo · Saving disabled';return}
 $('saveState').textContent=isJSONSaved()?tr('JSON保存済み'):tr('JSON未保存');
}
let saveRevision=0;
function scheduleAutoSave(){
 if(isDemoFrame)return;
 clearTimeout(autoTimer);
 saveRevision++;
 autoTimer=setTimeout(flushAutoSave,400);
}
async function flushAutoSave(){
 if(autoTimer==null)return;
 clearTimeout(autoTimer);autoTimer=null;
 const revision=saveRevision;
 try{
  await storeProject();
  if(revision===saveRevision)$('saveState').textContent=(isJSONSaved()?tr('JSON保存済み'):tr('JSON未保存'))+tr(' · 自動保存済み');
 }catch{
  if(revision===saveRevision)$('saveState').textContent=tr('自動保存不可 · JSON保存してください');
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushAutoSave()});
window.addEventListener('pagehide',flushAutoSave);
function changed(){
 updateFollowingEnclosures();
 render();
 scheduleAutoSave();
}
function undo(redo=false){
 enclosureTargetEditingId=null;
 stopFollowAnimation(true);
 fitMode=false;
 const from=redo?redoStack:undoStack,to=redo?undoStack:redoStack;
 if(!from.length)return;
 to.push(clone(state));
 state=from.pop();
 if(!redo&&guide?.deletedEdge===state)guideEvent('lineUndo');
 if(!redo&&guide?.sizeEdit===state)guideEvent("sizeUndo");
 chooseSelection('node');
 updateSelectionModeHint();
 updateFollowingEnclosures();
 sync();
 scheduleAutoSave();
}
function el(tag,attrs={},text){let x=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))x.setAttribute(k,v);if(text!==undefined)x.textContent=text;return x}
const SCRIPT_SCALE=.66,SUP_SHIFT=.5,SUB_SHIFT=.24;
// Styling tokens may be nested in any order: !{b{i{abc}}} and
// i{!{b{abc}}} express the same three independent style properties.
// Malformed markup is kept as literal text. JSON stores the original markup.
const INLINE_FORMATS=Object.freeze({
 bold:'b',italic:'i',smallCaps:'sc',underline:'u',strike:'s',sup:'^',sub:'!'
});
const INLINE_SHORTCUTS=Object.freeze({b:'bold',i:'italic',u:'underline',s:'strike'});
const INLINE_MARKERS=Object.entries(INLINE_FORMATS).map(([kind,token])=>({kind,token:token+'{',length:token.length+1}));
function richMarkerAt(text,i,legacy=false){
 for(const marker of INLINE_MARKERS){
  if(legacy&&(marker.kind==='underline'||marker.kind==='strike'))continue;
  if(text.startsWith(marker.token,i))return marker;
 }
 return null;
}
function richClosingBrace(text,open,end){
 let depth=1;
 for(let i=open+1;i<end;i++){
  if(text[i]==='{')depth++;
  else if(text[i]==='}'&&--depth===0)return i;
 }
 return -1;
}
// Source ranges are shared by rendering and safe editor insertion.
function richTextGroups(text,legacy=false){
 const groups=[];
 function walk(start,end){
  for(let i=start;i<end;){
   const marker=richMarkerAt(text,i,legacy);
   const close=marker?richClosingBrace(text,i+marker.length-1,end):-1;
   if(close<0){i++;continue;}
   const content=i+marker.length;
   groups.push({kind:marker.kind,start:i,content,close,end:close+1});
   walk(content,close);i=close+1;
  }
 }
 walk(0,text.length);return groups;
}
