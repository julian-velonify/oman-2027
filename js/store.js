// Alle Daten laufen über get/set mit Pfaden ("trip/stays/abc").
// trip/... und people/... werden in der Gruppe geteilt, local/... bleibt auf dem Gerät.
const KEY = 'oman27';
let db = {};
try { db = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { db = {}; }
const listeners = new Set();
let queue = () => {};
export const onQueue = f => { queue = f; };

export function get(path, fallback) {
  let node = db;
  for (const k of path.split('/')) {
    if (node == null || typeof node !== 'object' || !Object.hasOwn(node, k)) return fallback;
    node = node[k];
  }
  return node ?? fallback;
}
function put(path, value) {
  const keys = path.split('/'), last = keys.pop();
  let node = db;
  for (const k of keys) {
    if (!Object.hasOwn(node, k) || typeof node[k] !== 'object' || node[k] === null) node[k] = {};
    node = node[k];
  }
  if (value == null) delete node[last]; else node[last] = value;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch { alert('Speichern hat nicht geklappt. Der Speicher des Browsers ist voll oder gesperrt.'); }
}
const emit = p => listeners.forEach(f => f(p));
export function set(path, value, silent) {
  put(path, value);
  if (!path.startsWith('local/')) queue(path);
  save(); if (!silent) emit(path);
}
// Vergleich unabhängig von der Reihenfolge der Schlüssel
const sort = j => JSON.stringify(JSON.parse(j), (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
// Änderungen aus der Gruppe: anwenden, ohne sie zurückzuschicken. Noch nicht gesendete eigene Änderungen gewinnen.
export function applyRemote(changes, pending) {
  const before = JSON.stringify([db.trip, db.people]);
  const keep = pending.map(p => [p, get(p)]);
  for (const [p, v] of changes) p ? put(p, v) : (put('trip', v?.trip), put('people', v?.people));
  keep.forEach(([p, v]) => put(p, v));
  save(); if (sort(before) !== sort(JSON.stringify([db.trip, db.people]))) emit('remote');
}
export const onChange = f => listeners.add(f);
export const exportAll = () => JSON.stringify({ trip: db.trip, people: db.people, me: db.local?.me }, null, 1);
export const members = () => Object.keys(get('people', {}));
export const me = () => get('local/me');
export const mine = (p, d) => get(`people/${me()}/${p}`, d);
export const setMine = (p, v, s) => set(`people/${me()}/${p}`, v, s);
