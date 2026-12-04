// Pages come from the network when there is one, so a deploy shows up at once. Everything else is
// served from the cache and refreshed behind it.
const CACHE = 'kanjimasu-v1';
const CORE = ['/', '/icon.svg', '/manifest.webmanifest', '/data/kanji.json', '/data/words.json',
  ...['n5', 'n4', 'n3', 'n2', 'n1'].map((l) => `/data/strokes-${l}.json`)];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);
    const html = await (await cache.match('/')).text();
    await cache.addAll([...html.matchAll(/"(\/assets\/[^"]+)"/g)].map((m) => m[1]));
  })());
});

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(e.request);
        if (res.ok) e.waitUntil(cache.put('/', res.clone()));
        return res;
      } catch {
        return (await cache.match('/')) ?? Response.error();
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request);
    if (hit && url.pathname.startsWith('/assets/')) return hit;
    const fresh = fetch(e.request).then((res) => {
      if (res.ok) void cache.put(e.request, res.clone());
      return res;
    });
    if (!hit) return fresh;
    fresh.catch(() => {});
    return hit;
  })());
});
