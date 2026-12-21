(() => {
 const codes=['ja','en','fr','it','pt','de','hu'];
 const key='ets.site.language';
 const current=document.documentElement.lang;
 if(current==='ja' && new URLSearchParams(location.search).get('lang')!=='ja'){
  let lang;
  try{lang=localStorage.getItem(key)||localStorage.getItem('ets.ui.language')}catch{}
  if(!codes.includes(lang))lang=navigator.language.toLowerCase().split('-')[0];
  if(!codes.includes(lang))lang='en';
  if(lang!=='ja')location.replace(lang+'/'+location.search+location.hash);
 }
 document.addEventListener('change',e=>{
  if(e.target.id!=='siteLang'||!codes.includes(e.target.value))return;
  const code=e.target.value;
  try{localStorage.setItem(key,code)}catch{}
  location.assign((current==='ja'?'./':'../')+(code==='ja'?'?lang=ja':code+'/')+location.hash);
 });
})();