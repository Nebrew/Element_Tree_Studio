// The Mobile help heading is the source of truth for every landing page.
(() => {
  const url = new URL('../../pwa/index.html', document.currentScript.src);
  const badge = document.getElementById('mobile-version');
  if (!badge) return;

  async function refresh() {
    try {
      const response = await fetch(url, {cache: 'no-cache'});
      if (!response.ok) throw new Error('Unavailable');
      const html = await response.text();
      const version = html.match(/ETS Mobile\s+v?(\d+\.\d+(?:\.\d+)?p?(?:-[\w.-]+)?)/);
      badge.textContent = version ? 'v' + version[1] : '';
    } catch {
      // Keep the editor link usable without inventing a fallback version.
      badge.textContent = '';
    }
  }
  refresh();
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
})();
