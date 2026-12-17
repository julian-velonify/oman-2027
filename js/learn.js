import { get, set, mine, setMine, members } from './store.js';
import { esc, icon, today, addDays, diff, shuffle } from './util.js';

export const START = '2026-12-21', WEEKS = 18, SURE = 4;
const WAIT = [0, 1, 3, 7, 16, 35];
export const COURSE = {};
export async function loadCourse() {
  const j = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const w = await Promise.all(Array.from({ length: WEEKS }, (_, i) => j(`data/arabic/w${String(i + 1).padStart(2, '0')}.json`)));
  w.forEach(x => x && (COURSE[x.week] = x));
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

// Aussprache so geschrieben, wie man sie auf Deutsch liest
const SOFT = { 'ā': 'aa', 'ī': 'ii', 'ū': 'uu', 'ē': 'ee', 'ō': 'oo', 'ḥ': 'h', 'ṣ': 's', 'ḍ': 'd', 'ṭ': 't', 'ẓ': 'z', q: 'k', y: 'j' };
export const lies = t => t.normalize('NFC').toLowerCase().replace(/kh/g, 'ch').replace(/(^|[\s-])[ʿʾ]/g, '$1').replace(/[ʿʾ]/g, '’').replace(/[āīūēōḥṣḍṭẓqy]/g, c => SOFT[c]).replace(/iij/g, 'ij');
export const RULES = [['aa, ii, uu', 'lang gesprochen'], ['ch', 'rau wie in „Bach“, auch am Wortanfang'], ['h', 'immer deutlich hauchen, nie stumm'], ['gh', 'weit hinten wie ein deutsches r'], ['r', 'mit der Zungenspitze gerollt'], ['th, dh', 'wie im Englischen „think“ und „this“'], ['’', 'kurz absetzen, wie zwischen „be“ und „achten“'], ['z', 'summend wie das s in „Rose“'], ['w', 'wie im Englischen „water“']];
let voice = null;
const pick = () => { const v = speechSynthesis.getVoices().filter(x => x.lang.toLowerCase().startsWith('ar')); voice = v.find(x => /^ar[-_]SA/i.test(x.lang)) || v[0] || null; };
if ('speechSynthesis' in window) { pick(); speechSynthesis.addEventListener?.('voiceschanged', pick); }
export const hasVoice = () => !!voice;
export let onSay = null; export const whenSpeaking = f => { onSay = f; };
export function say(t, slow) {
  if (!voice) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t.replace(/…/g, '')); u.voice = voice; u.lang = voice.lang; u.rate = slow ? .5 : .8;
  onSay?.(); speechSynthesis.speak(u); return true;
}
const snd = (t, c = '') => hasVoice() ? `<button class="snd ${c}" data-say="${esc(t)}" aria-label="Anhören">${icon('sound')}</button>` : '';
const both = t => hasVoice() ? `<div class="two-snd">${snd(t, 'big')}<button class="slow" data-say="${esc(t)}" data-slow="1">Langsam</button></div>` : '';

// Nachsprechen: kurz aufnehmen und mit dem Original vergleichen. Die Aufnahme verlässt das Gerät nie.
let rec = null, mine_ = null;
const canRec = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
function dropRec() { if (rec) { clearTimeout(rec.t); rec.dead = true; try { rec.m.stop(); } catch {} rec.st.getTracks().forEach(t => t.stop()); rec = null; } if (mine_) { mine_.pause(); URL.revokeObjectURL(mine_.src); mine_ = null; } }
async function record(s) {
  if (rec) { rec.m.stop(); return; }
  dropRec(); if ('speechSynthesis' in window) speechSynthesis.cancel(); s.wait = true; show(true);
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: true }), m = new MediaRecorder(st), part = [], r = rec = { st, m };
    if (S?.q[S.at] !== s) return dropRec();
    m.ondataavailable = e => part.push(e.data);
    m.onstop = () => { clearTimeout(r.t); st.getTracks().forEach(t => t.stop()); if (r.dead) return; rec = null; mine_ = new Audio(URL.createObjectURL(new Blob(part, { type: m.mimeType }))); s.has = true; show(true); mine_.play().catch(() => {}); };
    m.start(); r.t = setTimeout(() => m.state === 'recording' && m.stop(), 4000);
  } catch { if (rec) dropRec(); s.deny = true; }
  s.wait = false; if (S?.q[S.at] === s) show(true);
}

// Lektion
let S = null, root, leave, onFinish;
export const whenDone = f => { onFinish = f; };
const clean = t => t.replace(/[؟?!.…،,]/g, '').trim();
export function startLesson(el, { week, part, review }, onLeave) {
  root = el; leave = onLeave;
  let items;
  if (review) items = shuffle(due()).slice(0, 12);
  else {
    const c = COURSE[week].items, fresh = c.filter(i => !box(i.id));
    const own = part == null ? null : blockItems(week, part), left = own?.filter(i => !box(i.id));
    items = own ? (left.length ? left : own) : fresh.length ? fresh.slice(0, 5) : shuffle(c).slice(0, 8);
    S = { isNew: own ? left.length > 0 : fresh.length > 0 };
  }
  if (!items.length) return onLeave();
  const isNew = !review && S.isNew, q = [], v = hasVoice(), mix = shuffle(items);
  // Zwei neue Wörter hören, gleich wiedererkennen, dann die nächsten
  if (isNew) for (let n = 0; n < items.length; n += 2) { const two = items.slice(n, n + 2); two.forEach(i => q.push({ k: 'card', i })); shuffle(two).forEach(i => q.push({ k: v ? 'hear' : 'mean', i })); }
  else mix.forEach((i, n) => q.push({ k: !v ? 'mean' : n % 3 === 2 ? 'sound' : 'hear', i }));
  if (items.length >= 4) q.push({ k: 'pairs', set: shuffle(items).slice(0, 4) });
  if (v) { mix.slice(0, 2).forEach(i => q.push({ k: 'speak', i })); mix.slice(2, 4).forEach(i => q.push({ k: 'which', i })); if (isNew) mix.slice(4, 5).forEach(i => q.push({ k: 'sound', i })); }
  else mix.slice(0, 3).forEach(i => q.push({ k: 'write', i }));
  S = { q, at: 0, miss: new Set(), items, xp: 0, combo: 0, week, part, review, right: 0, asked: 0 };
  show();
}
const options = (i, n = 2) => {
  const near = COURSE[+i.id.slice(1, 3)].items, pool = shuffle(near.filter(x => x.type === i.type)).concat(shuffle(near), shuffle(all()));
  const out = [i];
  for (const x of pool) { if (out.length > n) break; if (!out.some(o => o.de === x.de || lies(o.tr) === lies(x.tr))) out.push(x); }
  return shuffle(out);
};
const word = (i, c = '') => `<p class="lies ${c}">${esc(lies(i.tr))}</p>`;
function show(keep) {
  const s = S.q[S.at];
  if (!keep) dropRec();
  if (!s) return finish();
  const pct = Math.round(S.at / S.q.length * 100), i = s.i, talk = t => { if (!keep) say(t); };
  let h = '', next = '';
  if (s.k === 'card') {
    h = `<h1>Hör zu und sprich mit</h1><div class="word">${both(i.ar)}${word(i, 'huge')}<p class="de">${esc(i.de)}</p>
      ${i.gulf ? `<p class="gulf">In Oman hörst du auch <b>${esc(lies(i.gulf.tr))}</b></p>` : ''}${i.note ? `<p class="note">${esc(note(i.note))}</p>` : ''}</div>`;
    next = 'Weiter'; talk(i.ar);
  } else if (s.k === 'mean' || s.k === 'hear') {
    s.opt ??= options(i);
    h = `<h1>${s.k === 'hear' ? 'Was hörst du?' : 'Was heißt das?'}</h1><div class="word">${s.k === 'hear' ? both(i.ar) : word(i, 'huge')}</div>${opts(s.opt.map(o => [esc(o.de), o === i]))}`;
    if (s.k === 'hear') talk(i.ar);
  } else if (s.k === 'sound') {
    s.opt ??= options(i);
    h = `<h1>Welches Wort hast du gehört?</h1><div class="word">${both(i.ar)}</div>${opts(s.opt.map(o => [`<span class="lies">${esc(lies(o.tr))}</span>`, o === i]))}`;
    talk(i.ar);
  } else if (s.k === 'write') {
    s.opt ??= options(i);
    h = `<h1>Wie sagst du das?</h1><div class="word"><p class="de">${esc(i.de)}</p></div>${opts(s.opt.map(o => [`<span class="lies">${esc(lies(o.tr))}</span>`, o === i]))}`;
  } else if (s.k === 'which') {
    s.opt ??= options(i);
    h = `<h1>Wie klingt das?</h1><div class="word"><p class="de">${esc(i.de)}</p><p class="note">Hör dir alle drei an und wähl das richtige.</p></div><div class="opts">${s.opt.map((o, n) => `<button class="opt voice ${s.sel === n ? 'sel' : ''}" data-l="ear" data-n="${n}" aria-pressed="${s.sel === n}">${icon('sound')}Stimme ${n + 1}</button>`).join('')}</div>`;
    next = s.sel == null ? '' : 'Prüfen';
  } else if (s.k === 'speak') {
    const on = !!rec;
    h = `<h1>Sprich nach</h1><div class="word">${both(i.ar)}${word(i, 'huge')}<p class="de">${esc(i.de)}</p>
      ${canRec() && !s.deny ? `<button class="mic ${on ? 'on' : ''}" data-l="rec" ${s.wait ? 'disabled' : ''}>${icon('mic')}<span>${on ? 'Fertig' : s.has ? 'Noch mal aufnehmen' : 'Aufnehmen'}</span></button>${s.has && !on ? `<button class="txt" data-l="mine">Meine Aufnahme anhören</button>` : `<p class="note" role="status">${on ? 'Jetzt sprechen' : 'Deine Aufnahme hörst nur du. Sie wird nicht gespeichert.'}</p>`}` : '<p class="note">Sprich es zwei- oder dreimal laut nach.</p>'}</div>`;
    next = on ? '' : s.has || s.deny || !canRec() ? 'Klingt gut' : 'Laut gesprochen'; talk(i.ar);
  } else if (s.k === 'pairs') {
    s.l ??= shuffle(s.set); s.r ??= shuffle(s.set); s.ok ??= [];
    const b = (i, side) => `<button class="opt ${s.sel?.id === i.id && s.sel.side === side ? 'sel' : ''}" data-l="pair" data-id="${i.id}" data-side="${side}" ${s.ok.includes(i.id) ? 'disabled' : ''}>${side === 'a' ? (hasVoice() ? icon('sound') : '') + `<span class="lies">${esc(lies(i.tr))}</span>` : esc(i.de)}</button>`;
    h = `<h1>Finde die Paare</h1><div class="pairs"><div>${s.l.map(i => b(i, 'a')).join('')}</div><div>${s.r.map(i => b(i, 'd')).join('')}</div></div>`;
  }
  root.innerHTML = `<div class="lesson"><header><button class="ib" data-l="quit" aria-label="Lektion beenden">${icon('x')}</button><progress max="100" value="${pct}" aria-label="Fortschritt"></progress><span class="combo ${S.combo >= 3 ? 'hot' : ''}">${S.combo >= 3 ? icon('flame', 's') + S.combo : `${S.xp}`}</span></header><section>${h}</section>
    <footer id="lf">${next ? `<button class="btn" data-l="next">${next}</button>` : ''}</footer></div>`;
}
// In Notizen stehen Aussprachen wie „Antwort: ṣabāḥ an-nūr“
const note = t => /[āīūṣḥḍṭẓʿʾ]/.test(t) ? t.replace(/(: )(.+)$/, (_, a, b) => a + lies(b.replace(/\s*\([^)]*[\u0600-\u06ff][^)]*\)/, ''))) : t;
export const notiz = note;
const opts = o => `<div class="opts">${o.map(([t, ok], n) => `<button class="opt" data-l="opt" data-ok="${+ok}">${t}</button>`).join('')}</div>`;
function grade(ok) {
  const s = S.q[S.at]; S.asked++;
  if (ok) { S.right++; S.combo++; S.xp += (s.again ? 5 : 10) + (S.combo >= 3 ? Math.min(10, S.combo) : 0); }
  else { S.combo = 0; if (s.i) S.miss.add(s.i.id); S.q.push({ k: s.k, i: s.i, again: 1 }); }
  const sol = `<b>${esc(lies(s.i.tr))}</b><br>${esc(s.i.de)}`;
  const f = root.querySelector('#lf');
  f.className = ok ? 'good' : 'bad';
  f.innerHTML = `<div role="status"><strong>${ok ? S.combo >= 3 ? `${S.combo} in Folge, plus ${Math.min(10, S.combo)} Bonuspunkte` : 'Richtig' : 'Noch nicht. Das kommt gleich noch mal.'}</strong><p>${sol}</p></div><button class="btn" data-l="go">Weiter</button>`;
  f.querySelector('button').focus({ preventScroll: true });
  say(s.i.ar);
}
export function lessonClick(b) {
  const a = b.dataset.l, s = S?.q[S.at];
  if (a === 'quit') { if (S.at < 2 || confirm('Lektion abbrechen? Der Fortschritt dieser Lektion geht verloren.')) { dropRec(); S = null; leave(); } return; }
  if (a === 'leave') { S = null; leave(); return; }
  if (!s) return;
  if (a === 'go') { S.at++; return show(); }
  if (root.querySelector('#lf.good,#lf.bad')) return;
  if (a === 'next') {
    if (s.k === 'which') { root.querySelectorAll('.opt').forEach((o, n) => { o.disabled = true; o.append(` ${lies(s.opt[n].tr)}`); if (s.opt[n] === s.i) o.classList.add('yes'); else if (n === s.sel) o.classList.add('no'); }); return grade(s.opt[s.sel] === s.i); }
    if (s.k === 'speak') S.xp += 10; // Sprechen bringt immer Punkte, bewerten kannst nur du selbst
    S.at++; return show();
  }
  if (a === 'opt') {
    root.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (o.dataset.ok === '1') o.classList.add('yes'); });
    if (b.dataset.ok !== '1') b.classList.add('no');
    return grade(b.dataset.ok === '1');
  }
  if (a === 'ear') { s.sel = +b.dataset.n; say(s.opt[s.sel].ar); return show(true); }
  if (a === 'rec') return record(s);
  if (a === 'mine') { if (mine_) { mine_.currentTime = 0; mine_.play().catch(() => {}); } return; }
  if (a === 'pair') {
    const { id, side } = b.dataset;
    if (side === 'a') say(s.set.find(i => i.id === id).ar);
    if (!s.sel || s.sel.side === side) { s.sel = { id, side }; return show(true); }
    if (s.sel.id === id) { s.ok.push(id); s.sel = null; if (s.ok.length === s.set.length) { S.xp += 5; S.at++; return show(); } return show(true); }
    s.sel = null; show(true);
    root.querySelectorAll(`[data-id="${id}"][data-side="${side}"]`).forEach(x => { x.classList.add('no'); setTimeout(() => x.classList.remove('no'), 500); });
  }
}
function finish() {
  const t = today(), before = doneWeeks().length;
  for (const i of S.items) {
    const o = mine(`words/${i.id}`, { b: 0, d: t });
    let b = o.b;
    if (S.miss.has(i.id)) b = Math.max(1, b - 1); else if (!o.b) b = 1; else if (o.d <= t) b = Math.min(5, b + 1); else continue;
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
