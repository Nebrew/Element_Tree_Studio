const IPA_KEY_SETS={
 '母音':'i y ɨ ʉ ɯ u ɪ ʏ ʊ e ø ɘ ɵ ɤ o ə ɛ œ ɜ ɞ ʌ ɔ æ ɐ a ɶ ɑ ɒ ɚ ɝ',
 '子音':'ɸ β θ ð ʃ ʒ ʂ ʐ ɕ ʑ ç ʝ x ɣ χ ʁ ħ ʕ ʔ ʡ ʢ ɦ ʋ ɹ ɾ ɻ ɽ ɰ ɥ ʍ ɱ ɲ ŋ ɳ ɴ ʈ ɖ ɟ ɡ ɢ ɠ ɓ ɗ ʛ ɭ ʎ ʟ ɬ ɮ ɺ ʀ ʙ ʜ ǀ ǁ ǃ ǂ',
 '補助記号':'ˈ ˌ ː ˑ ‿ . | ‖ ↗ ↘ ˥ ˦ ˧ ˨ ˩ ꜛ ꜜ ʰ ʲ ʷ ⁿ ˠ ˤ ᵊ',
 '結合記号':'̥ ̊ ̬ ̹ ̜ ̟ ̠ ̈ ̽ ̩ ̯ ̤ ̰ ̼ ̪ ̺ ̃ ̝ ̞ ̘ ̙ ̚ ̴ ̻ ͡ ͜ ̏ ̀ ́ ̂ ̌'
};
const ipaNames={
 "i": [
  "非円唇前舌狭母音",
  "Close front unrounded vowel"
 ],
 "y": [
  "円唇前舌狭母音",
  "Close front rounded vowel"
 ],
 "ɨ": [
  "非円唇中舌狭母音",
  "Close central unrounded vowel"
 ],
 "ʉ": [
  "円唇中舌狭母音",
  "Close central rounded vowel"
 ],
 "ɯ": [
  "非円唇後舌狭母音",
  "Close back unrounded vowel"
 ],
 "u": [
  "円唇後舌狭母音",
  "Close back rounded vowel"
 ],
 "e": [
  "非円唇前舌半狭母音",
  "Close-mid front unrounded vowel"
 ],
 "ø": [
  "円唇前舌半狭母音",
  "Close-mid front rounded vowel"
 ],
 "ɘ": [
  "非円唇中舌半狭母音",
  "Close-mid central unrounded vowel"
 ],
 "ɵ": [
  "円唇中舌半狭母音",
  "Close-mid central rounded vowel"
 ],
 "ɤ": [
  "非円唇後舌半狭母音",
  "Close-mid back unrounded vowel"
 ],
 "o": [
  "円唇後舌半狭母音",
  "Close-mid back rounded vowel"
 ],
 "ɛ": [
  "非円唇前舌半広母音",
  "Open-mid front unrounded vowel"
 ],
 "œ": [
  "円唇前舌半広母音",
  "Open-mid front rounded vowel"
 ],
 "ɜ": [
  "非円唇中舌半広母音",
  "Open-mid central unrounded vowel"
 ],
 "ɞ": [
  "円唇中舌半広母音",
  "Open-mid central rounded vowel"
 ],
 "ʌ": [
  "非円唇後舌半広母音",
  "Open-mid back unrounded vowel"
 ],
 "ɔ": [
  "円唇後舌半広母音",
  "Open-mid back rounded vowel"
 ],
 "a": [
  "非円唇前舌広母音",
  "Open front unrounded vowel"
 ],
 "ɶ": [
  "円唇前舌広母音",
  "Open front rounded vowel"
 ],
 "ɑ": [
  "非円唇後舌広母音",
  "Open back unrounded vowel"
 ],
 "ɒ": [
  "円唇後舌広母音",
  "Open back rounded vowel"
 ],
 "ɸ": [
  "無声両唇摩擦音",
  "Voiceless bilabial fricative"
 ],
 "β": [
  "有声両唇摩擦音",
  "Voiced bilabial fricative"
 ],
 "θ": [
  "無声歯摩擦音",
  "Voiceless dental fricative"
 ],
 "ð": [
  "有声歯摩擦音",
  "Voiced dental fricative"
 ],
 "ʃ": [
  "無声後部歯茎摩擦音",
  "Voiceless postalveolar fricative"
 ],
 "ʒ": [
  "有声後部歯茎摩擦音",
  "Voiced postalveolar fricative"
 ],
 "ʂ": [
  "無声そり舌摩擦音",
  "Voiceless retroflex fricative"
 ],
 "ʐ": [
  "有声そり舌摩擦音",
  "Voiced retroflex fricative"
 ],
 "ɕ": [
  "無声歯茎硬口蓋摩擦音",
  "Voiceless alveolo-palatal fricative"
 ],
 "ʑ": [
  "有声歯茎硬口蓋摩擦音",
  "Voiced alveolo-palatal fricative"
 ],
 "ç": [
  "無声硬口蓋摩擦音",
  "Voiceless palatal fricative"
 ],
 "ʝ": [
  "有声硬口蓋摩擦音",
  "Voiced palatal fricative"
 ],
 "x": [
  "無声軟口蓋摩擦音",
  "Voiceless velar fricative"
 ],
 "ɣ": [
  "有声軟口蓋摩擦音",
  "Voiced velar fricative"
 ],
 "χ": [
  "無声口蓋垂摩擦音",
  "Voiceless uvular fricative"
 ],
 "ʁ": [
  "有声口蓋垂摩擦音",
  "Voiced uvular fricative"
 ],
 "ħ": [
  "無声咽頭摩擦音",
  "Voiceless pharyngeal fricative"
 ],
 "ʕ": [
  "有声咽頭摩擦音",
  "Voiced pharyngeal fricative"
 ],
 "ʜ": [
  "無声喉頭蓋摩擦音",
  "Voiceless epiglottal fricative"
 ],
 "ʢ": [
  "有声喉頭蓋摩擦音",
  "Voiced epiglottal fricative"
 ],
 "ɪ": [
  "非円唇前舌寄り準狭母音",
  "Near-close near-front unrounded vowel"
 ],
 "ʏ": [
  "円唇前舌寄り準狭母音",
  "Near-close near-front rounded vowel"
 ],
 "ʊ": [
  "円唇後舌寄り準狭母音",
  "Near-close near-back rounded vowel"
 ],
 "ə": [
  "曖昧母音",
  "Schwa"
 ],
 "æ": [
  "非円唇前舌準広母音",
  "Near-open front unrounded vowel"
 ],
 "ɐ": [
  "中舌準広母音",
  "Near-open central vowel"
 ],
 "ɚ": [
  "R音性曖昧母音",
  "Rhotic schwa"
 ],
 "ɝ": [
  "R音性中舌半広母音",
  "Rhotic open-mid central vowel"
 ],
 "ʔ": [
  "声門閉鎖音",
  "Glottal stop"
 ],
 "ʡ": [
  "喉頭蓋閉鎖音",
  "Epiglottal stop"
 ],
 "ɦ": [
  "有声声門摩擦音",
  "Voiced glottal fricative"
 ],
 "ʋ": [
  "有声唇歯接近音",
  "Voiced labiodental approximant"
 ],
 "ɹ": [
  "有声歯茎接近音",
  "Voiced alveolar approximant"
 ],
 "ɾ": [
  "有声歯茎はじき音",
  "Voiced alveolar tap"
 ],
 "ɻ": [
  "有声そり舌接近音",
  "Voiced retroflex approximant"
 ],
 "ɽ": [
  "有声そり舌はじき音",
  "Voiced retroflex flap"
 ],
 "ɰ": [
  "有声軟口蓋接近音",
  "Voiced velar approximant"
 ],
 "ɥ": [
  "有声両唇硬口蓋接近音",
  "Voiced labial-palatal approximant"
 ],
 "ʍ": [
  "無声両唇軟口蓋摩擦音",
  "Voiceless labial-velar fricative"
 ],
 "ɱ": [
  "唇歯鼻音",
  "Labiodental nasal"
 ],
 "ɲ": [
  "硬口蓋鼻音",
  "Palatal nasal"
 ],
 "ŋ": [
  "軟口蓋鼻音",
  "Velar nasal"
 ],
 "ɳ": [
  "そり舌鼻音",
  "Retroflex nasal"
 ],
 "ɴ": [
  "口蓋垂鼻音",
  "Uvular nasal"
 ],
 "ʈ": [
  "無声そり舌破裂音",
  "Voiceless retroflex plosive"
 ],
 "ɖ": [
  "有声そり舌破裂音",
  "Voiced retroflex plosive"
 ],
 "ɟ": [
  "有声硬口蓋破裂音",
  "Voiced palatal plosive"
 ],
 "ɡ": [
  "有声軟口蓋破裂音",
  "Voiced velar plosive"
 ],
 "ɢ": [
  "有声口蓋垂破裂音",
  "Voiced uvular plosive"
 ],
 "ɠ": [
  "有声軟口蓋入破音",
  "Voiced velar implosive"
 ],
 "ɓ": [
  "有声両唇入破音",
  "Voiced bilabial implosive"
 ],
 "ɗ": [
  "有声歯茎入破音",
  "Voiced alveolar implosive"
 ],
 "ʛ": [
  "有声口蓋垂入破音",
  "Voiced uvular implosive"
 ],
 "ɭ": [
  "有声そり舌側面接近音",
  "Voiced retroflex lateral approximant"
 ],
 "ʎ": [
  "有声硬口蓋側面接近音",
  "Voiced palatal lateral approximant"
 ],
 "ʟ": [
  "有声軟口蓋側面接近音",
  "Voiced velar lateral approximant"
 ],
 "ɬ": [
  "無声歯茎側面摩擦音",
  "Voiceless alveolar lateral fricative"
 ],
 "ɮ": [
  "有声歯茎側面摩擦音",
  "Voiced alveolar lateral fricative"
 ],
 "ɺ": [
  "有声歯茎側面はじき音",
  "Voiced alveolar lateral flap"
 ],
 "ʀ": [
  "口蓋垂ふるえ音",
  "Uvular trill"
 ],
 "ʙ": [
  "両唇ふるえ音",
  "Bilabial trill"
 ],
 "ǀ": [
  "歯吸着音",
  "Dental click"
 ],
 "ǁ": [
  "歯茎側面吸着音",
  "Alveolar lateral click"
 ],
 "ǃ": [
  "歯茎吸着音",
  "Alveolar click"
 ],
 "ǂ": [
  "硬口蓋歯茎吸着音",
  "Palatoalveolar click"
 ],
 "ˈ": [
  "第一強勢",
  "Primary stress"
 ],
 "ˌ": [
  "第二強勢",
  "Secondary stress"
 ],
 "ː": [
  "長音",
  "Long"
 ],
 "ˑ": [
  "半長音",
  "Half-long"
 ],
 "‿": [
  "連結",
  "Linking"
 ],
 ".": [
  "音節境界",
  "Syllable break"
 ],
 "|": [
  "小韻律境界",
  "Minor prosodic boundary"
 ],
 "‖": [
  "大韻律境界",
  "Major prosodic boundary"
 ],
 "↗": [
  "全体的な上昇",
  "Global rise"
 ],
 "↘": [
  "全体的な下降",
  "Global fall"
 ],
 "˥": [
  "超高調",
  "Extra-high tone"
 ],
 "˦": [
  "高調",
  "High tone"
 ],
 "˧": [
  "中調",
  "Mid tone"
 ],
 "˨": [
  "低調",
  "Low tone"
 ],
 "˩": [
  "超低調",
  "Extra-low tone"
 ],
 "ꜛ": [
  "アップステップ",
  "Upstep"
 ],
 "ꜜ": [
  "ダウンステップ",
  "Downstep"
 ],
 "ʰ": [
  "有気化",
  "Aspirated"
 ],
 "ʲ": [
  "硬口蓋化",
  "Palatalized"
 ],
 "ʷ": [
  "唇音化",
  "Labialized"
 ],
 "ⁿ": [
  "鼻腔開放",
  "Nasal release"
 ],
 "ˠ": [
  "軟口蓋化",
  "Velarized"
 ],
 "ˤ": [
  "咽頭化",
  "Pharyngealized"
 ],
 "ᵊ": [
  "上付き曖昧母音",
  "Superscript schwa"
 ],
 "̥": [
  "無声化",
  "Voiceless"
 ],
 "̊": [
  "無声化",
  "Voiceless"
 ],
 "̬": [
  "有声化",
  "Voiced"
 ],
 "̹": [
  "円唇性の増大",
  "More rounded"
 ],
 "̜": [
  "円唇性の減少",
  "Less rounded"
 ],
 "̟": [
  "前寄り",
  "Advanced"
 ],
 "̠": [
  "後ろ寄り",
  "Retracted"
 ],
 "̈": [
  "中舌化",
  "Centralized"
 ],
 "̽": [
  "中央寄り",
  "Mid-centralized"
 ],
 "̩": [
  "音節主音化",
  "Syllabic"
 ],
 "̯": [
  "非音節主音化",
  "Non-syllabic"
 ],
 "̤": [
  "息もれ声",
  "Breathy voiced"
 ],
 "̰": [
  "きしみ声",
  "Creaky voiced"
 ],
 "̼": [
  "舌唇音",
  "Linguolabial"
 ],
 "̪": [
  "歯音",
  "Dental"
 ],
 "̺": [
  "舌尖音",
  "Apical"
 ],
 "̃": [
  "鼻音化",
  "Nasalized"
 ],
 "̝": [
  "上げ",
  "Raised"
 ],
 "̞": [
  "下げ",
  "Lowered"
 ],
 "̘": [
  "舌根前進",
  "Advanced tongue root"
 ],
 "̙": [
  "舌根後退",
  "Retracted tongue root"
 ],
 "̚": [
  "聞こえる開放なし",
  "No audible release"
 ],
 "̴": [
  "軟口蓋化または咽頭化",
  "Velarized or pharyngealized"
 ],
 "̻": [
  "舌端音",
  "Laminal"
 ],
 "͡": [
  "上側の連結線",
  "Tie bar above"
 ],
 "͜": [
  "下側の連結線",
  "Tie bar below"
 ],
 "̏": [
  "超低調",
  "Extra-low tone"
 ],
 "̀": [
  "低調",
  "Low tone"
 ],
 "́": [
  "高調",
  "High tone"
 ],
 "̂": [
  "下降調",
  "Falling tone"
 ],
 "̌": [
  "上昇調",
  "Rising tone"
 ]
};
let ipaKeyCategory='母音';
// Simple broad IPA categories for quick visual scanning, not a phonological
// feature analysis. Near-close = 狭; open-mid/close-mid = 中; near-open = 広.
const IPA_VOWEL_CLOSE=new Set('i y ɨ ʉ ɯ u ɪ ʏ ʊ'.split(' '));
const IPA_VOWEL_OPEN=new Set('æ ɐ a ɶ ɑ ɒ'.split(' '));
const IPA_CONSONANT_SONORANT=new Set('ʋ ɹ ɾ ɻ ɽ ɰ ɥ ɱ ɲ ŋ ɳ ɴ ɭ ʎ ʟ ɺ ʀ ʙ'.split(' '));
const IPA_COLOR_LABELS={close:'狭母音',mid:'中母音',open:'広母音',obstruent:'阻害音',sonorant:'共鳴音'};
function ipaColorGroup(symbol,category){
 if(category==='母音')return IPA_VOWEL_CLOSE.has(symbol)?'close':IPA_VOWEL_OPEN.has(symbol)?'open':'mid';
 if(category==='子音')return IPA_CONSONANT_SONORANT.has(symbol)?'sonorant':'obstruent';
 return null;
}
const IPA_COMBINING=/^\p{Mark}/u;

const ipaLabel=(ja,en)=>uiLang==='ja'?ja:en;
const ipaSource=new Map(Object.entries(IPA_KEY_SETS).flatMap(([group,list])=>list.split(' ').map(ch=>[ch,group])));
const ipaStore='ets.ipa.history.v1';
let ipaRecent=[],ipaPinned=[];
try{
 const data=JSON.parse(localStorage.getItem(ipaStore));
 const valid=list=>Array.isArray(list)?[...new Set(list.filter(ch=>ipaSource.has(ch)))]:[];
 ipaPinned=valid(data?.pins).slice(0,8);
 ipaRecent=valid(data?.recent).filter(ch=>!ipaPinned.includes(ch)).slice(0,32-ipaPinned.length);
}catch{} // Storage can be disabled for local files.
function saveIPAHistory(){
 ipaRecent=ipaRecent.slice(0,32-ipaPinned.length);
 try{localStorage.setItem(ipaStore,JSON.stringify({pins:ipaPinned,recent:ipaRecent}))}catch{}
 if(ipaKeyCategory==='history')renderIPAKeys();
 else refreshIPARecent();
}
function editIPAHistory(event,ch){
 event.preventDefault();
 const menu=$('ipaHistoryMenu'),pinned=ipaPinned.includes(ch);
 menu.replaceChildren();
 function action(label,change){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.onclick=()=>{menu.hidePopover();ipaPinned=ipaPinned.filter(x=>x!==ch);ipaRecent=ipaRecent.filter(x=>x!==ch);change();saveIPAHistory()};
  menu.append(b);return b;
 }
 const pin=action(pinned?ipaLabel('ピン留め解除','Unpin'):ipaLabel('ピン留め','Pin'),()=>{(pinned?ipaRecent:ipaPinned).unshift(ch)});
 if(!pinned&&ipaPinned.length>=8){pin.disabled=true;pin.textContent+=ipaLabel('（上限8件）',' (limit 8)')}
 action(ipaLabel('履歴から削除','Remove from history'),()=>{});
 const rect=event.currentTarget.getBoundingClientRect();
 menu.showPopover();
 menu.style.left=Math.max(0,Math.min(event.clientX||rect.left,innerWidth-menu.offsetWidth))+'px';
 menu.style.top=Math.max(0,Math.min(event.clientY||rect.bottom,innerHeight-menu.offsetHeight))+'px';
 menu.querySelector('button:enabled').focus({preventScroll:true});
}
function refreshIPARecent(){
 const bar=$('ipaCategories'),clock=$('ipaHistory');
 if(!clock)return;
 bar.querySelectorAll('.ipaRecent').forEach(b=>b.remove());
 if(!bar.clientWidth)return;
 const needed=Array.from(bar.children).filter(b=>b!==clock).reduce((n,b)=>n+b.getBoundingClientRect().width+4,26);
 const host=needed>bar.clientWidth?document.querySelector('#ipaPanel .ipaComposerActions'):bar;
 if(clock.parentElement!==host)host.append(clock);
 if(host!==bar||ipaKeyCategory==='history')return;
 const used=Array.from(bar.children).reduce((n,b)=>n+b.getBoundingClientRect().width+4,-4);
 const count=Math.max(0,Math.min(8,Math.floor((bar.clientWidth-used)/35)));
 for(const ch of [...ipaPinned,...ipaRecent].slice(0,count)){
  const b=ipaButton(ch,true);b.classList.add('ipaRecent');bar.append(b);
 }
}
new ResizeObserver(refreshIPARecent).observe($('ipaCategories'));
const ipaMenu=document.createElement('div');ipaMenu.id='ipaHistoryMenu';ipaMenu.setAttribute('popover','manual');document.body.append(ipaMenu);
function closeIpaMenu(){if(ipaMenu.matches(':popover-open'))ipaMenu.hidePopover()}
document.addEventListener('pointerdown',e=>{if(!ipaMenu.contains(e.target))closeIpaMenu()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeIpaMenu()},true);
window.addEventListener('resize',closeIpaMenu);
function renderIPAKeys(){
 const categories=$('ipaCategories'),keys=$('ipaKeys'),legend=$('ipaColorLegend');
 categories.replaceChildren();keys.replaceChildren();legend.replaceChildren();
 keys.dataset.group=ipaKeyCategory==='補助記号'?'aux':ipaKeyCategory==='結合記号'?'combining':'segment';
 keys.scrollTop=0;
 const groups=ipaKeyCategory==='母音'?['close','mid','open']:ipaKeyCategory==='子音'?['obstruent','sonorant']:[];
 legend.hidden=!groups.length;
 for(const group of groups){const entry=document.createElement('span');entry.className='ipaLegendItem';
  const dot=document.createElement('span');dot.className='ipaLegendDot ipaTone-'+group;dot.setAttribute('aria-hidden','true');
  entry.append(dot,document.createTextNode(tr(IPA_COLOR_LABELS[group])));legend.append(entry);}
 for(const name of Object.keys(IPA_KEY_SETS)){
  const button=document.createElement('button');button.type='button';button.textContent=tr(name);
  button.setAttribute('aria-pressed',String(name===ipaKeyCategory));
  button.onclick=()=>{ipaKeyCategory=name;renderIPAKeys();};
  categories.append(button);
 }

 $('ipaHistory')?.remove();
 const history=ipaKeyCategory==='history';
 const clock=document.createElement('button');clock.type='button';clock.id='ipaHistory';
 clock.title=ipaLabel('最近使用した記号','Recently used symbols');
 clock.setAttribute('aria-label',clock.title);clock.setAttribute('aria-pressed',String(history));
 clock.innerHTML='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 5v5l3 2"/></svg>';
 clock.onclick=()=>{ipaKeyCategory='history';renderIPAKeys()};
 categories.append(clock);
 if(history){
  keys.dataset.group='history';legend.hidden=false;
  const clear=document.createElement('button');clear.type='button';clear.disabled=!ipaRecent.length;
  clear.textContent=ipaLabel('履歴を消去','Clear history');
  clear.title=ipaLabel('ピン留めした記号は残します','Keeps pinned symbols');
  clear.onclick=()=>{ipaRecent=[];saveIPAHistory()};
  legend.append(clear,document.createTextNode(ipaLabel('右クリックでピン留め・削除','Right-click to pin or remove')));
  if(!ipaRecent.length&&!ipaPinned.length)keys.textContent=ipaLabel('最近使用した記号はありません','No recent symbols');
 }
 for(const ch of history?[...ipaPinned,...ipaRecent]:IPA_KEY_SETS[ipaKeyCategory].split(' '))keys.append(ipaButton(ch,history));
 refreshIPARecent();
}
function ipaButton(symbol,fromHistory){
 const source=ipaSource.get(symbol);
  const button=document.createElement('button');button.type='button';
  const isCombining=IPA_COMBINING.test(symbol);
  const colorGroup=ipaColorGroup(symbol,source);
  if(fromHistory){
   if(source==='補助記号')button.classList.add('ipaAux');
   if(source==='結合記号')button.classList.add('ipaMark');
   if(ipaPinned.includes(symbol))button.dataset.pinned='';
   button.oncontextmenu=e=>editIPAHistory(e,symbol);
  }
  if(colorGroup)button.classList.add('ipaTone-'+colorGroup);
  button.textContent=(isCombining?'◌':'')+symbol;
  const [ja,en]=ipaNames[symbol];
  button.title=uiLang==='ja'?ja+'（'+en+'）':en;
  button.setAttribute('aria-label',button.textContent+' '+button.title+tr(' を挿入'));
  // Clicking must not steal the textarea's selection/caret position.
  button.addEventListener('mousedown',event=>event.preventDefault());
  button.onclick=()=>{
   const field=$('ipaInput'),start=field.selectionStart,end=field.selectionEnd;
   field.setRangeText(symbol,start,end,'end');field.focus({preventScroll:true});
   field.dispatchEvent(new Event('input',{bubbles:true}));
   if(!ipaPinned.includes(symbol)){
    ipaRecent=[symbol,...ipaRecent.filter(ch=>ch!==symbol)];
    saveIPAHistory();
   }
  };
  return button;
}
$('ipaInput').addEventListener('input',()=>{$('ipaCopyState').textContent=tr('記号を押すとカーソル位置に挿入します');});
$('ipaClear').addEventListener('click',()=>{$('ipaInput').value='';$('ipaInput').focus({preventScroll:true});$('ipaCopyState').textContent=tr('入力欄をクリアしました');});
$('ipaCopy').addEventListener('click',async()=>{
 const field=$('ipaInput'),value=field.value;
 if(!value){$('ipaCopyState').textContent=tr('コピーする文字列がありません');return;}
 let success=false;
 try{
  if(!navigator.clipboard?.writeText)throw Error('Clipboard API not available');
  await navigator.clipboard.writeText(value);success=true;
 }catch{
  // Offline file:// contexts and some browsers may require a legacy fallback.
  const start=field.selectionStart,end=field.selectionEnd;
  field.focus({preventScroll:true});field.select();
  try{success=!!document.execCommand('copy')}catch{}
  field.setSelectionRange(start,end);
 }
 $('ipaCopyState').textContent=success?tr('IPA文字列をコピーしました'):tr('コピーできませんでした。文字列を選択してCtrl/Cmd+Cをお試しください');
});
renderIPAKeys();

// Inline formatting is distinct from whole-node style switches.
// Both the toolbar and existing Ctrl/Cmd shortcuts use this same operation.
function inlineLabelTarget(field){
 if(!field||field.disabled||field.closest('[hidden]'))return null;
 const ctx=editorContext();
 if(field.id==='annotation-caption'&&edge()?.kind==='arrow')return {item:edge(),prop:'caption',kind:'edge'};
 if(field.id==='nodeText'&&ctx.nodes.length===1&&!ctx.regionActive)
  return {item:ctx.nodes[0],prop:'text',kind:'node'};
 if(field.id==='regionLabel'&&ctx.region)
  return {item:ctx.region,prop:'label',kind:'region'};
 return null;
}
function syncInlineFormatButtons(id,enabled){
 document.querySelectorAll('[data-label-editor="'+id+'"] button').forEach(button=>button.disabled=!enabled);
}
function validLabelValue(field,value){
 if(value.length>field.maxLength)return tr('文字数は')+field.maxLength+tr('文字までです');
 if(field.id==='regionLabel'&&!value.trim())return tr('領域ラベルは空欄にできません');
 return '';
}
function writeLabelValue(target,value){
 if(target.kind==='node'&&target.item[target.prop]!==value)guideEvent('edit');
 target.item[target.prop]=value;
 if(target.item.legacyRichText&&!needsLegacyRichText(target.item,target.kind==='region'))
  delete target.item.legacyRichText;
}
function commitLabelField(field){
 const target=inlineLabelTarget(field);
 if(!target)return;
 const reason=validLabelValue(field,field.value);
 if(reason){field.value=target.item[target.prop];notify(reason);return;}
 if(field.value===target.item[target.prop])return;
 mutateLabelValue(target,field.value,field.selectionStart,field.selectionEnd,field.selectionDirection);
}
// Reject positions inside a grapheme or a literal newline escape.
// In old browsers the fallback still guards surrogate pairs and marks.
function labelCharacterBoundary(text,index){
 if(index===0||index===text.length)return true;
 if(text.slice(index-1,index+1)==='\\n'||text.slice(index-1,index+1)==='\r\n')return false;
 if(typeof Intl.Segmenter==='function'){
  return [...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].some(p=>p.index===index);
 }
 return !/^[\uDC00-\uDFFF\p{Mark}\u200D]/u.test(text.slice(index))&&text[index-1]!=='\u200D';
}
function planInlineFormat(text,start,end,kind,legacy=false){
 const token=INLINE_FORMATS[kind];
 if(!token||start<0||end<start||end>text.length)return {error:tr('書式を指定できません')};
 if(legacy)return {error:tr('旧形式の文字列を保持しています。既存の記法を確認してから部分書式を使用してください')};
 if(!labelCharacterBoundary(text,start)||!labelCharacterBoundary(text,end))
  return {error:tr('結合文字や改行記号の途中には書式を挿入できません')};
 const groups=richTextGroups(text);
 for(const g of groups){
  const outside=end<=g.start||start>=g.end;
  const within=start>=g.content&&end<=g.close;
  const contains=start<=g.start&&end>=g.end;
  if(!outside&&!within&&!contains)return {error:tr('既存の書式記号を途中まで選択しています')};
 }
 if(!['sup','sub'].includes(kind)&&groups.some(g=>g.kind===kind&&
   ((start>=g.content&&end<=g.close)||(start===g.start&&end===g.end))))
  return {unchanged:true};
 const prefix=token+'{',next=text.slice(0,start)+prefix+text.slice(start,end)+'}'+text.slice(end);
 const nextGroups=richTextGroups(next);
 if(!nextGroups.some(g=>g.kind===kind&&g.start===start&&g.close===end+prefix.length))
  return {error:tr('既存の書式と組み合わせると記法が崩れるため、挿入できません')};
 // A new wrapper must not turn previously literal characters into markup.
 const plain=value=>parseRichText(value).map(p=>p.text).join('');
 if(plain(text)!==plain(next))return {error:tr('既存の文字列の表示が変わるため、書式を挿入できません')};
 return {value:next,start:start+prefix.length,end:end+prefix.length};
}
const inlineComposing=new WeakSet(),inlineHistory=new WeakMap(),toolbarSelection=new WeakMap();
function mutateLabelValue(target,value,start,end,direction,enhanced=false){
 const old=target.item[target.prop]??'';
 mutate(()=>{
  if(enhanced)delete target.item.legacyRichText;
  writeLabelValue(target,value);
 });
 inlineHistory.set(undoStack.at(-1),{id:target.item.id,kind:target.kind,
  start:Math.min(start,old.length),end:Math.min(end,old.length),direction});
}
function labelFocus(field,start,end,direction='none'){
 field.focus({preventScroll:true});
 field.setSelectionRange(start,end,direction);
 renderShortcutGuide();
}
function applyInlineFormat(field,kind,useCaret=true){
 const target=inlineLabelTarget(field);
 if(!target||inlineComposing.has(field))return false;
 const before=field.value,remembered=toolbarSelection.get(field);
 const focused=document.activeElement===field;
 const canRestore=remembered&&remembered.id===target.item.id&&remembered.value===before;
 const start=focused||useCaret&&canRestore?field.selectionStart:before.length;
 const end=focused||useCaret&&canRestore?field.selectionEnd:start;
 const direction=field.selectionDirection;
 const legacy=target.item.legacyRichText&&needsLegacyRichText({...target.item,[target.prop]:before},target.kind==='region');
 const result=planInlineFormat(before,start,end,kind,legacy);
 if(result.error||result.unchanged){
  labelFocus(field,start,end,direction);
  if(result.error)notify(result.error);
  return true;
 }
 const reason=validLabelValue(field,result.value);
 if(reason){labelFocus(field,start,end,direction);notify(reason);return true;}
 // Preserve a pending typed draft as its own meaningful history step, so
 // one Undo removes only the formatting, not the text the user just typed.
 if((target.item[target.prop]??'')!==before&&!validLabelValue(field,before))
  mutateLabelValue(target,before,start,end,direction);
 field.value=result.value;
 mutateLabelValue(target,result.value,start,end,direction,true);
 labelFocus(field,result.start,result.end,direction);
 return true;
}
function undoInlineFormat(field,redo){
 const target=inlineLabelTarget(field);
 if(!target||field.value!==target.item[target.prop])return false;
 const from=redo?redoStack:undoStack,to=redo?undoStack:redoStack;
 const mark=inlineHistory.get(from.at(-1));
 if(!mark||mark.id!==target.item.id||mark.kind!==target.kind)return false;
 const restore={id:mark.id,kind:mark.kind,start:field.selectionStart,end:field.selectionEnd,direction:field.selectionDirection};
 undo(redo);
 inlineHistory.set(to.at(-1),restore);
 chooseSelection(mark.kind,mark.id);render();
 labelFocus(field,Math.min(mark.start,field.value.length),Math.min(mark.end,field.value.length),mark.direction);
 return true;
}
for(const id of ['nodeText','regionLabel'])bindRichEditor(id);
function bindRichEditor(fieldId){
 const field=$(fieldId),tools=document.querySelector('[data-label-editor="'+fieldId+'"]');
 field.onchange=()=>commitLabelField(field);
 field.addEventListener('compositionstart',()=>inlineComposing.add(field));
 field.addEventListener('compositionend',()=>inlineComposing.delete(field));
 field.addEventListener('focusout',e=>{
  const target=inlineLabelTarget(field);
  if(target&&tools.contains(e.relatedTarget))toolbarSelection.set(field,{id:target.item.id,value:field.value});
  else toolbarSelection.delete(field);
 });
 tools.addEventListener('focusout',e=>{
  if(!tools.contains(e.relatedTarget)&&e.relatedTarget!==field)toolbarSelection.delete(field);
 });
 for(const button of tools.querySelectorAll('button')){
  // Keep the native textarea selection when using a mouse or touch.
  button.addEventListener('pointerdown',e=>{if(document.activeElement===field)e.preventDefault()});
  button.addEventListener('mousedown',e=>{if(document.activeElement===field)e.preventDefault()});
  button.addEventListener('click',()=>applyInlineFormat(field,button.dataset.inlineFormat,tools.contains(document.activeElement)));
 }
 field.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||e.keyCode===229||inlineComposing.has(field)||
   !(e.ctrlKey||e.metaKey)||e.altKey)return;
  const key=e.key.toLowerCase(),kind=!e.shiftKey&&INLINE_SHORTCUTS[key];
  if(kind){
   e.preventDefault();e.stopPropagation();
   if(!e.repeat)applyInlineFormat(field,kind);
  }else if(key==='z'&&undoInlineFormat(field,e.shiftKey)){
   e.preventDefault();e.stopPropagation();
  }
 });
}


// Enter commits the current label, tier, or font-size field via blur/change
// and returns keyboard focus to the selected diagram item on the SVG canvas.
// Text entry in other controls remains unaffected.
for(const inputId of ['nodeText','nodeTier','nodeSize','regionLabel','title']){
 $(inputId).addEventListener('keydown',event=>{
  if(event.key!=='Enter'||event.isComposing||event.keyCode===229||
     event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
  event.preventDefault();event.stopPropagation();
  if(event.repeat)return;
  event.currentTarget.blur();
  svg.focus({preventScroll:true});
 });
}

// Cycle through the existing PNG background modes without changing the active tab.
// The message shows the full selected name, even when PNG settings are hidden.
$('pngPanel').addEventListener('change',()=>guideEvent('settings'));
function cycleExportBackground(){
 guideEvent('settings');
 const control=$('exportBg');
 const options=[...control.options];
 const index=options.findIndex(option=>option.value===control.value);
 const next=options[(index+1)%options.length];
 control.value=next.value;
 notify(tr('PNG背景・配色：')+next.textContent);
}

// A double-tap T opens the title field from *any* drawing mode.
// A single T still toggles an edge's triangle display. Delay that action
// only for the double-tap window, so TT never changes the diagram en route.
const TITLE_T_DOUBLE_TAP_MS=300;
let pendingTitleT=null;
function commitSingleT(){
 if(!pendingTitleT)return;
 const pending=pendingTitleT;
 clearTimeout(pending.timer);pendingTitleT=null;
 if(pending.edgeId && mode==='select' && selectionTarget==='edge' &&
    edgeId===pending.edgeId && edge())shortcutEdgeDisplay('triangle');
}
function focusTitleEditor(){
 activateSettingsTab('file'); // Ensure the title field is visible even from PNG settings.
 const field=$('title');
 field.focus({preventScroll:true});field.select();
 renderShortcutGuide();
}
function handleTitleT(){
 const now=performance.now();
 if(pendingTitleT && now-pendingTitleT.time <= TITLE_T_DOUBLE_TAP_MS){
  clearTimeout(pendingTitleT.timer);pendingTitleT=null;
  focusTitleEditor();
  return;
 }
 commitSingleT();
 const candidate={time:now,edgeId:mode==='select'&&selectionTarget==='edge'&&edge()?edgeId:null,timer:null};
 candidate.timer=setTimeout(()=>{if(pendingTitleT===candidate)commitSingleT()},TITLE_T_DOUBLE_TAP_MS);
 pendingTitleT=candidate;
}



// v1.49 tutorial: UI-only state. Never place these fields into state/JSON/Undo.
