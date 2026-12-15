import { get, set, mine, setMine, members } from './store.js';
import { esc, icon, today, addDays, diff, shuffle } from './util.js';

export const START = '2026-12-21', WEEKS = 18, SURE = 4;
const WAIT = [0, 1, 3, 7, 16, 35];
export const COURSE = {}; export let LETTERS = [];
export async function loadCourse() {
  const j = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const [l, ...w] = await Promise.all([j('data/arabic/letters.json'), ...Array.from({ length: WEEKS }, (_, i) => j(`data/arabic/w${String(i + 1).padStart(2, '0')}.json`))]);
  LETTERS = l || []; w.forEach(x => x && (COURSE[x.week] = x));
}
export function override(rows) {
  const m = new Map(all().map(i => [i.id, i]));
  for (const r of rows) { const i = m.get(r.id); if (i) for (const k of ['ar', 'tr', 'de', 'note']) if (r[k]) i[k] = r[k]; }
}
// 18 Themen auf 13 Montage bis zum ersten Abflug verteilt, an manchen Montagen öffnen zwei
const MONDAYS = 13;
export const weekStart = w => addDays(START, Math.floor((w - 1) * MONDAYS / WEEKS) * 7);
export const isOpen = w => w === 1 || today() >= weekStart(w);
export const currentWeek = () => { const o = Array.from({ length: WEEKS }, (_, i) => i + 1).filter(isOpen); return o.find(w => weekDone(w) < 20) || o.at(-1); };
const box = id => mine(`words/${id}`, { b: 0 }).b;
export const weekDone = w => COURSE[w] ? COURSE[w].items.filter(i => box(i.id) > 0).length : 0;
export const doneWeeks = () => Object.keys(COURSE).map(Number).filter(w => weekDone(w) === COURSE[w].items.length);
// Ein Feld der Karte sind fünf Wörter. Geht für jede Person der Gruppe.
export const blockItems = (w, k) => COURSE[w]?.items.slice(k * 5, k * 5 + 5) || [];
export const blockDone = (w, k, n) => { const i = blockItems(w, k), x = get(`people/${n}/words`, {}); return i.length > 0 && i.every(o => x[o.id]?.b > 0); };
const all = () => Object.values(COURSE).flatMap(w => w.items);
export const due = () => { const t = today(); return all().filter(i => { const s = mine(`words/${i.id}`); return s && s.b > 0 && s.d <= t; }); };
export const standing = () => members().map(n => {
  const w = Object.values(get(`people/${n}/words`, {}));
  return { n, sure: w.filter(x => x.b >= SURE).length, seen: w.length, xp: get(`people/${n}/xp`, 0), active: w.length > 0 };
}).sort((a, b) => b.sure - a.sure || b.xp - a.xp);
export const streak = () => { const s = mine('streak', { n: 0, d: '' }); return s.d && diff(s.d, today()) <= 1 ? s.n : 0; };

// Aussprache
let voice = null;
const pick = () => { const v = speechSynthesis.getVoices().filter(x => x.lang.toLowerCase().startsWith('ar')); voice = v.find(x => x.lang === 'ar-SA') || v[0] || null; };
if ('speechSynthesis' in window) { pick(); speechSynthesis.addEventListener?.('voiceschanged', pick); }
export const hasVoice = () => !!voice;
export let onSay = null; export const whenSpeaking = f => { onSay = f; };
export function say(t) {
  if (!voice) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t.replace(/…/g, '')); u.voice = voice; u.lang = voice.lang; u.rate = .8;
  onSay?.(); speechSynthesis.speak(u); return true;
}
const snd = (t, c = '') => hasVoice() ? `<button class="snd ${c}" data-say="${esc(t)}" aria-label="Anhören">${icon('sound')}</button>` : '';

// Lektion
let S = null, root, leave, onFinish;
export const whenDone = f => { onFinish = f; };
const clean = t => t.replace(/[؟?!.…،,]/g, '').trim();
export function startLesson(el, { week, part, review }, onLeave) {
  root = el; leave = onLeave;
  let items, letters = [];
  if (review) items = shuffle(due()).slice(0, 12);
  else {
    const c = COURSE[week].items, fresh = c.filter(i => !box(i.id));
    const own = part == null ? null : blockItems(week, part), left = own?.filter(i => !box(i.id));
    items = own ? (left.length ? left : own) : fresh.length ? fresh.slice(0, 5) : shuffle(c).slice(0, 8);
    if (fresh.length === c.length) letters = LETTERS.filter(l => l.week === week);
    S = { isNew: own ? left.length > 0 : fresh.length > 0 };
  }
  if (!items.length) return onLeave();
  const isNew = !review && S.isNew, q = [];
  if (isNew) {
    letters.forEach(l => q.push({ k: 'letter', l }));
    items.forEach(i => q.push({ k: 'card', i }));
    letters.forEach(l => q.push({ k: 'letterq', l }));
  }
  if (items.length >= 4) q.push({ k: 'pairs', set: shuffle(items).slice(0, 5) });
  shuffle(items).forEach((i, n) => q.push({ k: hasVoice() && n % 3 === 1 ? 'hear' : 'mean', i }));
  shuffle(items).forEach(i => q.push({ k: clean(i.ar).split(/\s+/).length > 1 ? 'build' : 'write', i }));
  S = { q, at: 0, miss: new Set(), items, xp: 0, combo: 0, week, part, review, right: 0, asked: 0 };
  show();
}
const options = (i, n = 3) => {
  const near = COURSE[+i.id.slice(1, 3)].items, pool = shuffle(near.filter(x => x.type === i.type)).concat(shuffle(near), shuffle(all()));
  const out = [i];
  for (const x of pool) { if (out.length > n) break; if (!out.some(o => o.de === x.de || clean(o.ar) === clean(x.ar))) out.push(x); }
  return shuffle(out);
};
const ar = (t, c = '') => `<span lang="ar" dir="rtl" class="ar ${c}">${esc(t)}</span>`;
function show() {
  const s = S.q[S.at];
  if (!s) return finish();
  const pct = Math.round(S.at / S.q.length * 100);
  let h = '', next = '';
  if (s.k === 'card') {
    const i = s.i;
    h = `<h1>Neu für dich</h1><div class="word">${ar(i.ar, 'huge')}<p class="tr">${esc(i.tr)}</p>${snd(i.ar, 'big')}<p class="de">${esc(i.de)}</p>
      ${i.gulf ? `<p class="gulf">In Oman oft auch ${ar(i.gulf.ar)} <span class="tr">${esc(i.gulf.tr)}</span></p>` : ''}${i.note ? `<p class="note">${esc(i.note)}</p>` : ''}
      ${i.ex ? `<div class="ex">${ar(i.ex.ar)}${snd(i.ex.ar)}<p><span class="tr">${esc(i.ex.tr)}</span><br>${esc(i.ex.de)}</p></div>` : ''}</div>`;
    next = 'Weiter'; say(i.ar);
  } else if (s.k === 'letter') {
    const l = s.l;
    h = `<h1>Ein neuer Buchstabe</h1><div class="word">${ar(l.ar, 'huge')}<p class="de">${esc(l.name)}</p><p class="note">${esc(l.hint)}</p>
      <dl class="forms">${['allein', 'am Anfang', 'in der Mitte', 'am Ende'].map((n, x) => `<div><dt>${n}</dt><dd>${ar(l.forms[x])}</dd></div>`).join('')}</dl></div>`;
    next = 'Weiter';
  } else if (s.k === 'letterq') {
    s.opt ??= shuffle([s.l, ...shuffle(LETTERS.filter(x => x.name !== s.l.name)).slice(0, 3)]);
    h = `<h1>Welcher Buchstabe ist das?</h1><div class="word">${ar(s.l.ar, 'huge')}</div>${opts(s.opt.map(o => [esc(o.name), o === s.l]))}`;
  } else if (s.k === 'mean' || s.k === 'hear') {
    s.opt ??= options(s.i);
    h = `<h1>${s.k === 'hear' ? 'Was hörst du?' : 'Was heißt das?'}</h1><div class="word">${s.k === 'hear' ? snd(s.i.ar, 'big') : ar(s.i.ar, 'huge') + `<p class="tr">${esc(s.i.tr)}</p>` + snd(s.i.ar)}</div>${opts(s.opt.map(o => [esc(o.de), o === s.i]))}`;
    say(s.i.ar);
  } else if (s.k === 'write') {
    s.opt ??= options(s.i);
    h = `<h1>Wie heißt das auf Arabisch?</h1><div class="word"><p class="de">${esc(s.i.de)}</p></div>${opts(s.opt.map(o => [`${ar(o.ar)}<small>${esc(o.tr)}</small>`, o === s.i]))}`;
  } else if (s.k === 'build') {
    const t = clean(s.i.ar).split(/\s+/);
    s.bank ??= shuffle([...t, ...shuffle(all().filter(x => x.type === 'word' && !t.includes(clean(x.ar)) && !/\s/.test(clean(x.ar)))).slice(0, 2).map(x => clean(x.ar))]);
    s.put ??= [];
    h = `<h1>Baue den Satz</h1><div class="word"><p class="de">${esc(s.i.de)}</p><p class="tr">${esc(s.i.tr)}</p></div>
      <div class="line" dir="rtl" aria-label="Dein Satz">${s.put.map((b, n) => `<button class="tok" data-l="unput" data-n="${n}" lang="ar">${esc(s.bank[b])}</button>`).join('')}</div>
      <div class="bank" dir="rtl">${s.bank.map((b, n) => `<button class="tok" data-l="put" data-n="${n}" lang="ar" ${s.put.includes(n) ? 'disabled' : ''}>${esc(b)}</button>`).join('')}</div>`;
    next = s.put.length ? 'Prüfen' : '';
  } else if (s.k === 'pairs') {
    s.l ??= shuffle(s.set); s.r ??= shuffle(s.set); s.ok ??= [];
    const b = (i, side) => `<button class="opt ${s.sel?.id === i.id && s.sel.side === side ? 'sel' : ''}" data-l="pair" data-id="${i.id}" data-side="${side}" ${s.ok.includes(i.id) ? 'disabled' : ''}>${side === 'a' ? ar(i.ar) : esc(i.de)}</button>`;
    h = `<h1>Finde die Paare</h1><div class="pairs"><div>${s.r.map(i => b(i, 'd')).join('')}</div><div>${s.l.map(i => b(i, 'a')).join('')}</div></div>`;
  }
  root.innerHTML = `<div class="lesson"><header><button class="ib" data-l="quit" aria-label="Lektion beenden">${icon('x')}</button><progress max="100" value="${pct}" aria-label="Fortschritt"></progress><span class="combo ${S.combo >= 3 ? 'hot' : ''}">${S.combo >= 3 ? icon('flame', 's') + S.combo : `${S.xp}`}</span></header><section>${h}</section>
    <footer id="lf">${next ? `<button class="btn" data-l="next">${next}</button>` : ''}</footer></div>`;
}
const opts = o => `<div class="opts">${o.map(([t, ok], n) => `<button class="opt" data-l="opt" data-ok="${+ok}">${t}</button>`).join('')}</div>`;
function grade(ok) {
  const s = S.q[S.at]; S.asked++;
  if (ok) { S.right++; S.combo++; S.xp += (s.again ? 5 : 10) + (S.combo >= 3 ? Math.min(10, S.combo) : 0); }
  else { S.combo = 0; if (s.i) S.miss.add(s.i.id); S.q.push({ k: s.k, i: s.i, l: s.k === 'letterq' ? s.l : undefined, again: 1 }); }
  const sol = s.i ? `${ar(s.i.ar)} <span class="tr">${esc(s.i.tr)}</span><br>${esc(s.i.de)}` : s.l ? `${ar(s.l.ar)} ist ${esc(s.l.name)}` : '';
  const f = root.querySelector('#lf');
  f.className = ok ? 'good' : 'bad';
  f.innerHTML = `<div role="status"><strong>${ok ? S.combo >= 3 ? `${S.combo} in Folge, plus ${Math.min(10, S.combo)} Bonuspunkte` : 'Richtig' : 'Noch nicht. Das kommt gleich noch mal.'}</strong><p>${sol}</p></div><button class="btn" data-l="go">Weiter</button>`;
  f.querySelector('button').focus({ preventScroll: true });
  if (s.i) say(s.i.ar);
}
export function lessonClick(b) {
  const a = b.dataset.l, s = S?.q[S.at];
  if (a === 'quit') { if (S.at < 2 || confirm('Lektion abbrechen? Der Fortschritt dieser Lektion geht verloren.')) { S = null; leave(); } return; }
  if (a === 'leave') { S = null; leave(); return; }
  if (!s) return;
  if (a === 'go') { S.at++; return show(); }
  if (root.querySelector('#lf.good,#lf.bad')) return;
  if (a === 'next') {
    if (s.k !== 'build') { S.at++; return show(); }
    return grade(s.put.map(n => s.bank[n]).join(' ') === clean(s.i.ar).split(/\s+/).join(' '));
  }
  if (a === 'opt') {
    root.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (o.dataset.ok === '1') o.classList.add('yes'); });
    if (b.dataset.ok !== '1') b.classList.add('no');
    return grade(b.dataset.ok === '1');
  }
  if (a === 'put') { s.put.push(+b.dataset.n); return show(); }
  if (a === 'unput') { s.put.splice(+b.dataset.n, 1); return show(); }
  if (a === 'pair') {
    const { id, side } = b.dataset;
    if (side === 'a') say(s.set.find(i => i.id === id).ar);
    if (!s.sel || s.sel.side === side) { s.sel = { id, side }; return show(); }
    if (s.sel.id === id) { s.ok.push(id); s.sel = null; if (s.ok.length === s.set.length) { S.xp += 5; S.at++; } return show(); }
    s.sel = null; show();
    root.querySelectorAll(`[data-id="${id}"][data-side="${side}"]`).forEach(x => { x.classList.add('no'); setTimeout(() => x.classList.remove('no'), 500); });
  }
}
function finish() {
  const t = today(), before = doneWeeks().length;
  for (const i of S.items) {
    const o = mine(`words/${i.id}`, { b: 0, d: t });
    let b = o.b;
    if (S.miss.has(i.id)) b = 1; else if (!o.b) b = 1; else if (o.d <= t) b = Math.min(5, b + 1); else continue;
    setMine(`words/${i.id}`, { b, d: addDays(t, WAIT[b]) }, true);
  }
  const st = mine('streak', { n: 0, d: '' });
  if (st.d !== t) setMine('streak', { n: st.d && diff(st.d, t) === 1 ? st.n + 1 : 1, d: t }, true);
  setMine('xp', mine('xp', 0) + S.xp, true);
  const wrong = S.asked - S.right, stars = wrong === 0 ? 3 : wrong <= 2 ? 2 : 1, key = S.part == null ? '' : `stars/${S.week}-${S.part}`;
  if (key && stars > mine(key, 0)) setMine(key, stars, true);
  const opened = doneWeeks().length > before, n = S.week ? weekDone(S.week) : 0;
  const fld = S.part == null ? 0 : (S.week - 1) * 4 + S.part + 1;
  root.innerHTML = `<div class="lesson done"><section><div class="stars" role="img" aria-label="${stars} von 3 Sternen">${[1, 2, 3].map(x => `<svg viewBox="-12 -12 24 24" class="${x <= stars ? 'on' : ''}"><path d="M0-10.500l3 6.600 7.200.8-5.400 4.900 1.500 7.100L0 5.300l-6.300 3.600 1.500-7.100-5.400-4.900 7.200-.8z"/></svg>`).join('')}</div><h1>${opened ? `Thema ${S.week} geschafft` : fld ? `Feld ${fld} geschafft` : 'Aufgefrischt'}</h1>
    <p class="lead">${opened ? 'Ein neuer Stern leuchtet auf deinem Bogen.' : fld ? `${n} von 20 Einträgen aus Thema ${S.week} kennst du jetzt.` : 'Die Wörter wandern weiter ins Langzeitgedächtnis.'}</p>
    <ul class="sum"><li><b>${S.xp}</b> Punkte</li><li><b>${S.right} von ${S.asked}</b> richtig</li><li><b>${mine('streak').n}</b> ${mine('streak').n === 1 ? 'Tag' : 'Tage'} in Folge</li></ul></section>
    <footer><button class="btn" data-l="leave">Weiter auf der Karte</button></footer></div>`;
  S.at = 1e9; onFinish?.(opened ? `Thema ${S.week}` : '');
}
