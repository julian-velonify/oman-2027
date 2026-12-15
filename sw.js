const C = 'oman27-v6';
const FONT = /cdn\.jsdelivr\.net|unpkg\.com/;
const CORE = ['./', 'css/app.css', 'manifest.webmanifest', 'icon.svg', ...['app', 'config', 'fx', 'scene', 'learn', 'map', 'race', 'store', 'sync', 'util', 'weather'].map(n => `js/${n}.js`), ...['places', 'routes', 'info', 'checklist', 'photos', 'arabic/letters', ...Array.from({ length: 18 }, (_, i) => `arabic/w${String(i + 1).padStart(2, '0')}`)].map(n => `data/${n}.json`)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
// Eigene Dateien: erst Netz, sonst Cache. Schriften und Kartenbibliothek: erst Cache.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const own = u.origin === location.origin;
  if (!own && !FONT.test(u.host)) return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    if (!own) { const hit = await c.match(e.request); if (hit) return hit; }
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (err) { const hit = await c.match(e.request); if (hit) return hit; throw err; }
  })());
});
