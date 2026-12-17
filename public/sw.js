// Instracta Mail service worker.
// - keeps the app shell available offline (mail data, sign-in and /api are never cached)
// - shows push notifications with Archive / Mark read actions, a badge count and quiet-hours support
// - tells open windows to refresh the moment new mail arrives
const CACHE = 'instracta-mail-v4';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.add('/index.html')).catch(() => {})); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then((res) => { if (res.ok && u.pathname.startsWith('/portal')) caches.open(CACHE).then((c) => c.put('/index.html', res.clone())); return res; }).catch(() => caches.match('/index.html'))); return; }
  if (u.pathname.startsWith('/assets/') || /\.(png|jpg|svg|webmanifest|woff2?)$/.test(u.pathname)) {
    e.respondWith(caches.open(CACHE).then(async (c) => { const hit = await c.match(r); if (hit) return hit; const res = await fetch(r); if (res.ok) c.put(r, res.clone()); return res; }));
  }
});

self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch {}
  const actions = d.toks ? [{ action: 'archive', title: 'Archive' }, { action: 'read', title: 'Mark read' }] : [];
  e.waitUntil((async () => {
    if (self.navigator && self.navigator.setAppBadge && d.badge != null) { try { await self.navigator.setAppBadge(d.badge); } catch {} }
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    cs.forEach((c) => c.postMessage({ type: 'mail' }));
    cs.forEach((c) => c.postMessage({ type: 'badge' }));
    // an open, visible window already shows the new mail: skip the banner
    if (cs.some((c) => c.visibilityState === 'visible' && c.focused)) return;
    await self.registration.showNotification(d.title || 'Instracta', {
      body: d.body || '', icon: '/mail-192.png', badge: '/mail-192.png', tag: d.tag, renotify: !!d.tag, silent: !!d.silent, actions,
      data: { url: d.url || '/portal/mail', mail: d.mail, toks: d.toks },
    });
  })());
});

self.addEventListener('notificationclick', (e) => {
  const n = e.notification, d = n.data || {};
  n.close();
  if ((e.action === 'archive' || e.action === 'read') && d.mail && d.toks && d.toks[e.action]) {
    e.waitUntil(fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'mail_action', id: d.mail, act: e.action, token: d.toks[e.action] }) })
      .then(() => self.clients.matchAll({ type: 'window' }).then((cs) => cs.forEach((c) => c.postMessage({ type: 'mail' })))).catch(() => {}));
    return;
  }
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => x.url.includes('/portal'));
    return c ? c.focus() : self.clients.openWindow(d.url || '/portal/mail');
  }));
});
