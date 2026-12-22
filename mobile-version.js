// The Mobile help heading is the source of truth for every landing page.
(() => {
  const url = new URL('pwa/index.html', document.currentScript.src);
  const badge = document.getElementById('mobile-version');
  if (!badge) return;

  async function refresh() {
    try {
      const response = await fetch(url, {cache: 'no-cache'});
      if (!response.ok) throw new Error('Unavailable');
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      const title = page.querySelector('dialog h2')?.textContent.trim();
      const version = title?.match(/^ETS Mobile\s+(v\d+\.\d+(?:\.\d+)?(?:-[\w.-]+)?)$/);
      badge.textContent = version?.[1] || '';
    } catch {
      // Keep the editor link usable without inventing a fallback version.
      badge.textContent = '';
    }
  }
  refresh();
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
})();
