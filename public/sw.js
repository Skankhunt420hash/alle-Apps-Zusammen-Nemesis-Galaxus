// Offline-Betrieb: Seite aus dem Netz, sonst aus dem Speicher. Dateien mit Hash im Namen aus dem Speicher.
const C = 'meister-1';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['./', './manifest.webmanifest', './icon-192.png'])).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('message', e => { if (Array.isArray(e.data)) e.waitUntil(caches.open(C).then(c => Promise.all(e.data.map(u => c.match(u).then(r => r || c.add(u).catch(() => {})))))); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const merke = r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; };
  e.respondWith(u.pathname.includes('/assets/') ? caches.match(e.request).then(r => r || fetch(e.request).then(merke)) : fetch(e.request).then(merke).catch(() => caches.match(e.request).then(r => r || caches.match('./'))));
});
