const C = 'oman27-v9';
const FONT = /cdn\.jsdelivr\.net|unpkg\.com/;
const CORE = ['./', 'css/app.css', 'manifest.webmanifest', 'icon.svg', 'favicon.svg', ...['app', 'config', 'fx', 'kasse', 'money', 'songs', 'scene', 'learn', 'map', 'race', 'store', 'sync', 'util', 'weather'].map(n => `js/${n}.js`), ...['places', 'routes', 'info', 'checklist', 'photos', 'arabic/letters', ...Array.from({ length: 18 }, (_, i) => `arabic/w${String(i + 1).padStart(2, '0')}`)].map(n => `data/${n}.json`)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
// Eigene Dateien: erst Netz, sonst Cache. Schriften und Kartenbibliothek: erst Cache.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const own = u.origin === location.origin;
  // Musik wird in Stücken geholt. Das eigene Lied liegt ganz im Speicher und läuft so auch ohne Netz.
  if (own && u.pathname.includes('/audio/')) {
    e.respondWith((async () => {
      const c = await caches.open(C), full = await c.match(u.pathname) || await fetch(u.pathname).then(r => { if (r.ok) c.put(u.pathname, r.clone()); return r; });
      const m = /bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range') || ''); if (!m || !full.ok) return full;
      const b = await full.arrayBuffer(), from = +m[1], to = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1;
      return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Type': full.headers.get('content-type') || 'audio/mp4', 'Content-Range': `bytes ${from}-${to}/${b.byteLength}`, 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes' } });
    })()); return;
  }
  if (!own && !FONT.test(u.host)) return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    if (!own) { const hit = await c.match(e.request); if (hit) return hit; }
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (err) { const hit = await c.match(e.request); if (hit) return hit; throw err; }
  })());
});
