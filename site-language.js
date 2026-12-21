// The editor uses the same preference. A shared URL alone must not change it.
(() => {
  const key = 'ets.ui.language';
  const lang = document.documentElement.lang;
  if (lang === 'ja' && new URLSearchParams(location.search).get('lang') !== 'ja') {
    let preferred;
    try { preferred = localStorage.getItem(key); } catch {}
    if (!['ja', 'en'].includes(preferred)) {
      preferred = /^ja(?:-|$)/i.test(navigator.language) ? 'ja' : 'en';
    }
    if (preferred === 'en') {
      location.replace('en/' + location.search + location.hash);
      return;
    }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-language]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    try { localStorage.setItem(key, link.dataset.language); } catch {}
  });
})();
