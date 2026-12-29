// Browsers drop a page transition if the next page takes more than about 4
// seconds to be ready, which on a slow connection it could on a first visit.
// So once this page has loaded, the scripts and styles of the site's other
// pages it links to are fetched quietly, ready for the click. `ready` can say
// it's time sooner: the homepage's own load also waits for its recordings.
export function initPrefetch(ready) {
  if (import.meta.env.DEV || navigator.connection?.saveData) return;

  const added = new Set();
  function prefetch(href) {
    if (added.has(href)) return;
    added.add(href);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = href;
    // Module scripts and Vite's stylesheets are requested with CORS; matching
    // it lets the page reuse what was fetched.
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  }

  async function run() {
    const pages = new Set(
      [...document.querySelectorAll('a[href]')]
        .map((a) => new URL(a.href))
        .filter((u) => u.origin === location.origin && u.pathname !== location.pathname
          && (u.pathname === '/' || u.pathname.endsWith('.html')))
        .map((u) => u.pathname),
    );
    for (const page of pages) {
      try {
        const doc = new DOMParser().parseFromString(await (await fetch(page)).text(), 'text/html');
        doc.querySelectorAll('script[src^="/assets/"], link[href^="/assets/"]')
          .forEach((el) => prefetch(el.getAttribute('src') ?? el.getAttribute('href')));
      } catch { /* offline: the link still works as usual */ }
    }
  }

  let started = false;
  const whenIdle = () => {
    if (started) return;
    started = true;
    (window.requestIdleCallback ?? setTimeout)(run);
  };
  ready?.then(whenIdle);
  if (document.readyState === 'complete') whenIdle();
  else window.addEventListener('load', whenIdle, { once: true });
}
