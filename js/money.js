// Rechnet die gemeinsame Kasse. Alles in ganzen Cent, damit nichts durch Runden verloren geht.
import { get, members } from './store.js';
import { addDays, diff } from './util.js';

export const eur = c => (c / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
// "1.234,50" und "12.5". Beim Rial ist der Punkt immer ein Komma, weil es 1000 Baisa gibt.
export function num(s, cur = 'EUR') {
  s = String(s ?? '').replace(/[\s€]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (cur === 'EUR' && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^\d+(\.\d+)?$|^\.\d+$/.test(s) ? +s : NaN;
}
// Verteilt Cent nach Gewichten. Die Summe stimmt immer genau.
export function share(c, w) {
  const l = Object.entries(w).filter(([, x]) => x > 0), sum = l.reduce((a, [, x]) => a + x, 0); if (!sum) return {};
  const r = l.map(([n, x]) => { const e = c * x / sum, f = Math.floor(e + 1e-9); return { n, f, rest: e - f }; });
  let left = c - r.reduce((a, x) => a + x.f, 0);
  [...r].sort((a, b) => b.rest - a.rest).forEach(x => { if (left > 0) { x.f++; left--; } });
  return Object.fromEntries(r.map(x => [x.n, x.f]));
}
const landed = n => (get(`people/${n}/flight/arr`) || '').slice(0, 10);
// Jeder Tag kostet gleich viel und geht an die, die dann schon da sind.
export function byTime(who, a, b, incl) {
  const w = Object.fromEntries(who.map(n => [n, 0])), k = a && b ? diff(a, b) + (incl ? 1 : 0) : 0;
  if (k <= 0) return Object.fromEntries(who.map(n => [n, 1]));
  const first = who.map(landed).sort()[0];
  for (let i = 0; i < k; i++) { const d = addDays(a, i), p = who.filter(n => landed(n) <= d), q = p.length ? p : who.filter(n => landed(n) === first); q.forEach(n => { w[n] += 1 / q.length; }); }
  return w;
}
export function divide(x) {
  const who = (x.for?.length ? x.for : members()).filter(n => members().includes(n)), v = x.v || {};
  if (x.mode === 'betrag') return Object.fromEntries(who.map(n => [n, v[n] || 0]).filter(([, c]) => c));
  return share(x.c, x.mode === 'anteile' ? Object.fromEntries(who.map(n => [n, v[n] ?? 1])) : x.mode === 'zeit' ? byTime(who, x.d, x.d2, x.cat !== 'unterkunft') : Object.fromEntries(who.map(n => [n, 1])));
}
// Unterkünfte mit Preis gehören automatisch dazu, solange sie mehr als eine Idee sind.
export const entries = () => [
  ...Object.entries(get('trip/stays', {})).filter(([, s]) => s.status !== 'idee' && +s.price > 0).map(([id, s]) => ({ id, stay: 1, t: s.name, cat: 'unterkunft', c: Math.round(+s.price * 100), paid: s.paid || '', for: s.for, mode: s.mode || 'zeit', v: s.v, d: s.in, d2: s.out, by: s.by })),
  ...Object.entries(get('trip/costs', {})).map(([id, x]) => ({ id, ...x }))
].sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : (b.o || 0) - (a.o || 0));
export const spends = l => l.filter(x => x.cat !== 'zahlung');

export function balances(l = entries()) {
  const b = Object.fromEntries(members().map(n => [n, { net: 0, paid: 0, own: 0 }]));
  l.forEach(x => {
    if (x.cat === 'zahlung') { if (b[x.paid] && b[x.to]) { b[x.paid].net += x.c; b[x.to].net -= x.c; } return; }
    const s = divide(x); Object.entries(s).forEach(([n, c]) => { b[n].own += c; });
    if (!b[x.paid]) return; // noch nicht bezahlt: zählt zu den Kosten, aber niemand schuldet etwas
    b[x.paid].paid += x.c; b[x.paid].net += x.c; Object.entries(s).forEach(([n, c]) => { b[n].net -= c; });
  });
  return b;
}
// So wenige Überweisungen wie möglich: wer am meisten schuldet, zahlt an den, der am meisten bekommt.
export function debts(b = balances()) {
  const l = Object.entries(b).map(([n, x]) => ({ n, c: x.net })), r = [];
  for (;;) {
    const a = l.reduce((m, x) => x.c < m.c ? x : m), z = l.reduce((m, x) => x.c > m.c ? x : m), c = Math.min(-a.c, z.c);
    if (c <= 0) return r; a.c += c; z.c -= c; r.push({ a: a.n, b: z.n, c });
  }
}
