(() => {
 const codes=['ja','en','fr','it','pt','de','hu','yi','la'];
 const names=['日本語','English','Français','Italiano','Português','Deutsch','Magyar','ייִדיש','Lingua Latina'];
 const key='ets.site.language';
 const current=document.documentElement.lang;
 // Use the same destinations as the static language links, including on file://.
 const href=code=>document.querySelector('a[data-site-language="'+code+'"]:not(#preferredLanguage)').href;
 const save=code=>{try{localStorage.setItem(key,code)}catch{}};
 // Keep language URLs stable. No automatic redirects, including for crawlers.
 function refreshLanguage(){
  const link=document.getElementById('preferredLanguage');
  document.getElementById('siteLang').value=current;
  if(!link)return;
  link.hidden=true;
  let lang;
  try{lang=localStorage.getItem(key)||localStorage.getItem('ets.ui.language')}catch{}
  if(!codes.includes(lang))lang=navigator.language.toLowerCase().split('-')[0];
  if(!codes.includes(lang))lang='en';
  if(lang!=='ja'){
   link.href=href(lang);link.lang=lang;link.hreflang=lang;
   link.dir=lang==='yi'?'rtl':'ltr';
   link.textContent=names[codes.indexOf(lang)]+(lang==='yi'?' ←':' →');link.hidden=false;
   link.dataset.siteLanguage=lang;
  }
 }
 document.addEventListener('DOMContentLoaded',refreshLanguage);
 window.addEventListener('pageshow',event=>{if(event.persisted)refreshLanguage()});
 document.addEventListener('click',e=>{
  const link=e.target.closest('a[data-site-language]');
  if(link&&codes.includes(link.dataset.siteLanguage))save(link.dataset.siteLanguage);
 });
 document.addEventListener('change',e=>{
  if(e.target.id!=='siteLang'||!codes.includes(e.target.value))return;
  const code=e.target.value;save(code);
  location.assign(href(code)+location.hash);
 });
})();
