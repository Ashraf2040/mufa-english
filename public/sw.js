/* MUFA English service worker — offline shell for the app shell and static assets.
   API calls (/api/*) are always network-only so accounts, progress and scores
   always come from the live Vercel backend, never a stale cache. */
const CACHE = 'mufa-english-v4';
const SHELL = ['/offline', '/icon-192.png', '/icon-512.png', '/manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('mufa-english-') && k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Never cache API or auth traffic — always go to the live backend.
  if (url.pathname.startsWith('/api/')) return;
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && (url.pathname.startsWith('/_next/static/') || url.pathname === '/offline' || /\.(png|jpg|jpeg|svg|css|js|webmanifest)$/.test(url.pathname))) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        // An app page can look usable while the network-only account and
        // lesson requests fail. Always show the offline explanation instead.
        const cache = await caches.open(CACHE);
        if (e.request.mode === 'navigate') {
          const offline = await cache.match('/offline');
          return offline || new Response('MUFA English is offline. Reconnect to use the app.', {
            status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        }
        const cached = await cache.match(e.request);
        if (cached) return cached;
        throw new Error('offline');
      })
  );
});
