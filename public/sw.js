// Instracta portal service worker: keeps the app shell available offline.
// Portal data, sign-in and /api are never cached.
const CACHE = 'instracta-portal-v1';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.add('/index.html')).catch(() => {})); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // the portal no longer sends alerts: drop any push subscription an older version created
    try { const s = await self.registration.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch {}
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then((res) => { if (res.ok && u.pathname.startsWith('/portal')) caches.open(CACHE).then((c) => c.put('/index.html', res.clone())); return res; }).catch(() => caches.match('/index.html'))); return; }
  if (u.pathname.startsWith('/assets/') || /\.(png|jpg|svg|webmanifest|woff2?)$/.test(u.pathname)) {
    e.respondWith(caches.open(CACHE).then(async (c) => { const hit = await c.match(r); if (hit) return hit; const res = await fetch(r); if (res.ok) c.put(r, res.clone()); return res; }));
  }
});
