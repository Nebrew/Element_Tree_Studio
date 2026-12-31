// Native controls own the values, validation, history and serialization.
function installSegments(){
 const entries=[];
 const labels={
  edgeShape:[['直線','Line'],['省略構造','Collapsed']],
  labelCenter:[['本文','Body'],['ラベル全体','Full label']],
  regionColorMode:[['種類別','By type'],['作成順','By order']],
  exportRange:[['ページ全体','Full page'],['選択項目','Selection']],
  regionLabelInside:[['外側','Outside'],['内側','Inside']]
 };
 for(const key of ['annotation-direction','annotation-tip','annotation-shape','edgeShape','enclosureShape','regionLabelInside','labelCenter','exportRange','regionColorMode','box','regionLine','enclosureLine']){
  const field=$(key),check=key==='regionLabelInside',source=check?field.parentElement:field;
  const bar=document.createElement('div');
  bar.className='segBar';bar.id=key==='edgeShape'?'mShape':key+'Seg';
  bar.setAttribute('role','group');source.classList.add('segSource');source.after(bar);
  const options=check?[false,true]:Array.from(field.options);
  bar.style.setProperty('--parts',options.length);
  const index=()=>check?Number(field.checked):field.selectedIndex;
  const buttons=options.map((option,i)=>{
   const b=document.createElement('button');b.type='button';bar.append(b);
   if(key.endsWith('Line')){
    const icon=el('svg',{viewBox:'0 0 48 16','aria-hidden':'true'});
    icon.append(el('line',{x1:4,x2:44,y1:8,y2:8,stroke:'currentColor','stroke-width':2.5,'stroke-linecap':'round','stroke-dasharray':({solid:'none',dash:'7 6',dot:'1 6'})[option.value]}));
    b.append(icon);
   }
   b.onclick=()=>{
    if(field.disabled)return;
    const next=options.length===2&&i===index()?1-i:i;
    if(next===index())return;
    if(check)field.checked=!!next;else field.selectedIndex=next;
    field.dispatchEvent(new Event('change',{bubbles:true}));refresh();
   };
   return b;
  });
  function refresh(){
   const pos=index();
   bar.setAttribute('aria-label',field.getAttribute('aria-label')||source.parentElement.querySelector('label')?.textContent.trim()||key);
   bar.style.setProperty('--at',Math.max(0,pos));
   bar.toggleAttribute('data-empty',pos<0);
   bar.toggleAttribute('data-alt',pos===1&&buttons.length===2);
   if(key==='edgeShape')bar.dataset.shape=field.value;
   buttons.forEach((b,i)=>{
    const name=labels[key]?L(...labels[key][i]):options[i].textContent;
    if(!key.endsWith('Line')&&b.textContent!==name)b.textContent=name;
    b.title=check?name:options[i].textContent;
    b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',i===pos);
    b.disabled=field.disabled||!!options[i].disabled;
   });
  }
  field.addEventListener('change',refresh);entries.push(refresh);
 }
 const bar=document.createElement('div');bar.className='segBar';bar.id='modeSeg';
 $('selectMode').before(bar);bar.append($('selectMode'),$('connect'));
 return ()=>{
  bar.style.setProperty('--at',mode==='connect'?1:0);
  bar.toggleAttribute('data-alt',mode==='connect');
  $('selectMode').setAttribute('aria-pressed',mode==='select');$('connect').setAttribute('aria-pressed',mode==='connect');
  for(const refresh of entries)refresh();
 };
}

// Keep the annotation switch independent of the active selection tool.
