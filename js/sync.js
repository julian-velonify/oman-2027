// Gemeinsame Daten liegen in einem Google Sheet. Ein kleines Skript im Sheet nimmt Änderungen an
// und liefert den aktuellen Stand. Schlüssel ist der Gruppencode aus dem Einladungslink.
import { get, set, applyRemote, onQueue, me } from './store.js';
import { API_URL } from './config.js';

const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const API = (local && new URLSearchParams(location.search).get('api')) || API_URL;
export const available = !!API;
export const group = () => get('local/group');
let live = false, timer = null, running = null, version = -1;
const watchers = new Set();
export const onStatus = f => watchers.add(f);
export const isLive = () => live;
const status = v => { if (v !== live) { live = v; watchers.forEach(f => f(v)); } };
const out = () => get('local/out', []);

onQueue(path => {
  if (!group()) return;
  let l = out();
  if (!l.some(p => path === p || path.startsWith(p + '/'))) l = [...l.filter(p => !p.startsWith(path + '/')), path];
  set('local/out', l, true); plan(900);
});
const plan = ms => { clearTimeout(timer); timer = setTimeout(run, ms); };
async function call(body) {
  // Ohne Content-Type-Header, damit der Browser keine Vorabanfrage schickt. Apps Script kann die nicht beantworten.
  const r = await fetch(API, { method: 'POST', body: JSON.stringify({ code: group(), ...body }), signal: AbortSignal.timeout(25000) });
  const j = await r.json(); if (!j.ok) throw new Error(j.fehler || 'unbekannt'); return j;
}
export function run() {
  if (!API || !group()) return Promise.resolve(false);
  return running ??= (async () => {
    clearTimeout(timer); const neu = {}; out().forEach(p => neu[p] = get(p) ?? null);
    const g = group();
    try {
      const j = await call({ v: version, neu });
      if (g !== group()) return false;
      // Nur entfernen, was sich seit dem Absenden nicht wieder geändert hat.
      set('local/out', out().filter(p => !(p in neu) || JSON.stringify(get(p) ?? null) !== JSON.stringify(neu[p])), true);
      version = j.v; if (j.daten) applyRemote([['', j.daten]], out());
      status(true); return true;
    } catch (e) { status(false); return e.message === 'code' ? 'code' : false; }
    finally { running = null; if (!document.hidden) plan(out().length && live ? 900 : 25000); }
  })();
}
export async function contents() { try { return (await call({ inhalte: 1 })).inhalte; } catch { return null; } }
export const validCode = c => /^[a-z0-9]{24,64}$/.test(c || '');
export async function join(code) {
  await running; version = -1;
  set('local/group', undefined, true); set('trip', undefined, true);
  set('local/group', code, true); set('local/out', me() ? [`people/${me()}`] : [], true);
  const r = await run(); if (r === 'code') leave(); return r;
}
export function leave() { clearTimeout(timer); status(false); version = -1; set('local/group', undefined, true); set('local/out', undefined, true); }
export const inviteLink = () => `${location.origin}${location.pathname}${local ? location.search : ''}#einladung/${group()}`;
addEventListener('online', () => run());
document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); else if (out().length) run(); });
