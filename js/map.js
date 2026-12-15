import { esc } from './util.js';
let ready;
export function leaflet() {
  return ready ??= new Promise((ok, no) => {
    const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', integrity: 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=', crossOrigin: '' });
    const s = Object.assign(document.createElement('script'), { src: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', integrity: 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=', crossOrigin: '', onload: () => ok(window.L), onerror: () => { ready = null; no(new Error('Karte')); } });
    document.head.append(l, s);
  });
}
export const AIRPORT = { lat: 23.593, lon: 58.284, name: 'Flughafen Maskat' };
export async function makeMap(el, center = [22.9, 58.3], zoom = 7) {
  const L = await leaflet();
  if (!el.isConnected) return null;
  const m = L.map(el, { scrollWheelZoom: false }).setView(center, zoom);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap' }).addTo(m);
  return m;
}
export const pin = (txt, cls = '') => window.L.divIcon({ className: '', html: `<span class="pin ${cls}">${esc(txt)}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] });
const R = {};
// Fahrstrecke über den öffentlichen OSRM-Dienst, sonst Luftlinie.
export async function drive(points) {
  const key = points.map(p => `${(+p.lon).toFixed(4)},${(+p.lat).toFixed(4)}`).join(';');
  if (R[key]) return R[key];
  try {
    const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${key}?overview=simplified&geometries=geojson`, { signal: AbortSignal.timeout(9000) });
    const j = await r.json();
    if (j.code !== 'Ok') throw 0;
    return R[key] = { road: true, line: j.routes[0].geometry.coordinates.map(c => [c[1], c[0]]), legs: j.routes[0].legs.map(l => ({ km: Math.round(l.distance / 1000), min: Math.round(l.duration / 60) })) };
  } catch {
    const legs = points.slice(1).map((p, i) => ({ km: Math.round(air(points[i], p)) }));
    return { road: false, line: points.map(p => [p.lat, p.lon]), legs };
  }
}
function air(a, b) {
  const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export async function geocode(q) {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=de&countryCode=OM`, { signal: AbortSignal.timeout(8000) });
  return ((await r.json()).results || []).map(x => ({ name: x.name, sub: x.admin1 || '', lat: x.latitude, lon: x.longitude }));
}
