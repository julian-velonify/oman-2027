// Musik, Begrüßung beim Öffnen und der Glückwunsch, wenn etwas geschafft ist.
import { get, set } from './store.js';
import { esc, icon } from './util.js';
import { lattice, plaque, burst } from './scene.js';
import { say } from './learn.js';
import { SONGS, LIVE } from './songs.js';

/* Musik: ein Lied nach dem anderen, bei jedem Öffnen beginnt ein anderes. Im Radio lässt sich alles gezielt wählen. */
const au = new Audio(); au.preload = 'none';
const ALL = [...SONGS, ...LIVE];
let wanted = false, now = null, picked = false, busy = false, fails = 0, paintRadio = () => {};
export const playing = () => wanted;
export const radio = () => ({ now: now || SONGS[get('local/song', 0) % SONGS.length], on: wanted, busy, picked });
export const onRadio = f => { paintRadio = f; };
const paint = () => { document.querySelectorAll('.ib[data-a=radio]').forEach(b => { b.dataset.on = wanted ? 1 : 0; b.setAttribute('aria-label', wanted ? 'Radio, Musik läuft' : 'Radio, Musik ist aus'); }); paintRadio(); };
// Auf dem iPhone lässt sich die Lautstärke nicht setzen. Dort hält die Musik beim Vorlesen kurz an.
au.volume = .5; const canFade = au.volume === .5;
let run = 0, again = false, quiet = false;
async function start(x, retry) {
  const r = ++run; again = !!retry; now = x; busy = true; wanted = true; set('local/music', 1, true);
  if (!x.live) set('local/song', (SONGS.indexOf(x) + 1) % SONGS.length, true);
  clearTimeout(duck.t); if (canFade) au.volume = x.live || picked ? .8 : .5;
  au.src = x.src; paint();
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: x.t, artist: x.who, album: 'Oman 2027' });
  if (quiet) { busy = false; return true; } // in einer Lektion nur bereitlegen
  try { await au.play(); fails = 0; return true; } catch (e) { return e.name === 'AbortError' && !au.error ? true : broken(x, r); }
}
// Lädt ein Lied nicht, kommt das nächste. Ohne Netz bleibt das eigene Stück aus dem Speicher.
async function broken(x, r) {
  if (r !== run || !wanted) return true; run++; busy = false;
  if (x.live && !again) return start(x, true);
  if (x.live || ++fails > 2) { if (!x.live && x.id !== 'oman') return start(SONGS.find(s => s.id === 'oman')); fails = 0; wanted = false; au.pause(); paint(); return false; }
  return start(SONGS[(SONGS.indexOf(x) + 1) % SONGS.length]);
}
// Muss direkt aus einer Berührung kommen, sonst bleibt das iPhone stumm.
export async function music(on) {
  if (on) { if (now && au.paused && !now.live && au.src) { wanted = true; set('local/music', 1, true); paint(); try { await au.play(); return true; } catch { return start(now); } } return start(now?.live ? now : radio().now); }
  wanted = false; busy = false; set('local/music', 0, true); clearTimeout(duck.t); au.pause(); if (now?.live) au.removeAttribute('src'); paint(); return true;
}
export const tune = id => { picked = true; return start(ALL.find(x => x.id === id)); };
export const step = n => { const l = now?.live ? LIVE : SONGS, x = radio().now; return start(l[(l.indexOf(x) + n + l.length) % l.length]); };
au.addEventListener('playing', () => { busy = false; paint(); });
au.addEventListener('waiting', () => { busy = true; paint(); });
au.addEventListener('error', () => { if (wanted && au.getAttribute('src')) broken(now, run); });
au.addEventListener('ended', () => { if (wanted) step(1); });
if ('mediaSession' in navigator) for (const [k, f] of [['play', () => music(true)], ['pause', () => music(false)], ['nexttrack', () => step(1)], ['previoustrack', () => step(-1)]]) try { navigator.mediaSession.setActionHandler(k, f); } catch {}
// In Lektionen ist Ruhe, damit du die Aussprache gut hörst.
export function hush(on) { if (on === quiet) return; quiet = on; clearTimeout(duck.t); duck.held = false; if (!wanted) return; if (on) au.pause(); else { if (canFade) au.volume = now.live || picked ? .8 : .5; const r = run; au.play().catch(e => { if (e.name !== 'AbortError') broken(now, r); }); } }
// Beim Vorlesen leiser
export function duck() {
  if (quiet || !wanted || au.paused && !duck.held) return; clearTimeout(duck.t);
  const v = now.live || picked ? .8 : .5;
  if (canFade) { au.volume = .12; duck.t = setTimeout(() => { au.volume = v; }, 2600); }
  else { duck.held = true; au.pause(); duck.t = setTimeout(() => { duck.held = false; if (wanted) au.play().catch(() => {}); }, 2600); }
}
// Hintergrundmusik schweigt, wenn die Seite zu ist. Selbst gewählte Sender laufen weiter.
document.addEventListener('visibilitychange', () => { if (!wanted || picked || quiet) return; document.hidden ? au.pause() : au.play().catch(() => {}); });
// Nach Anrufen oder Siri hält iOS den Ton an, die nächste Berührung holt ihn zurück.
document.addEventListener('click', e => { if (wanted && !quiet && au.paused && !duck.held && !busy && !e.target.closest('dialog,#gate,[data-a=radio]')) au.play().catch(() => {}); });

/* Begrüßung */
const DAY = h => h >= 4 && h < 11 ? ['صباح الخير', 'ṣabāḥ al-khair', 'Guten Morgen'] : h >= 17 || h < 4 ? ['مساء الخير', 'masāʾ al-khair', 'Guten Abend'] : ['السلام عليكم', 'as-salāmu ʿalaykum', 'Friede sei mit euch'];
const MORE = [['أهلًا وسهلًا', 'ahlan wa sahlan', 'Herzlich willkommen'], ['يا هلا ومرحبا', 'yā hala w marḥaba', 'Hallo und willkommen'], ['مرحبًا', 'marḥaban', 'Hallo']];
const el = document.getElementById('gate');
let shown = false;
export function gate(name) {
  if (shown) return; shown = true;
  // Abwechselnd ein Gruß zur Tageszeit und ein allgemeiner
  const n = get('local/greet', 0); set('local/greet', n + 1, true);
  const g = n % 2 ? MORE[(n >> 1) % MORE.length] : DAY(new Date().getHours()), quiet = get('local/music') === 0;
  el.innerHTML = `<div class="leaf l">${lattice()}</div><div class="leaf r">${lattice().replaceAll('girih', 'girih2')}</div><div class="gate-in">${plaque()}<p class="g-ar" lang="ar" dir="rtl">${g[0]}</p><p class="g-tr">${g[1]}</p><p class="g-de">${g[2]}${name ? `, ${esc(name)}` : ''}</p>
    <button class="btn" data-g="${quiet ? 0 : 1}">${quiet ? 'Eintreten' : `${icon('note')}Eintreten`}</button><button class="txt" data-g="${quiet ? 1 : 0}">${quiet ? 'Mit Musik eintreten' : 'Ohne Musik'}</button></div>`;
  el.className = ''; el.hidden = false; document.body.classList.add('gated'); document.getElementById('app').inert = true; document.getElementById('nav').inert = true;
  el.querySelector('.btn').focus({ preventScroll: true });
  el.onclick = e => {
    const b = e.target.closest('[data-g]'); if (!b || el.classList.contains('go')) return;
    music(b.dataset.g === '1'); say(g[0]);
    el.classList.add('go'); document.body.classList.remove('gated'); document.getElementById('app').inert = false; document.getElementById('nav').inert = false; document.getElementById('app').focus({ preventScroll: true });
    setTimeout(() => { el.hidden = true; el.innerHTML = ''; shown = false; }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 50 : 1500);
  };
}

/* Glückwunsch */
const box = document.getElementById('cheer');
export function cheer(what) {
  box.innerHTML = `${burst()}<p class="c-ar" lang="ar" dir="rtl">لقد نجحت!</p><p class="c-tr">laqad najaḥt</p><p class="c-de">Du hast es geschafft</p>${what ? `<p class="c-w">${esc(what)}</p>` : ''}`;
  box.classList.remove('on'); void box.offsetWidth; box.classList.add('on'); say('لقد نجحت');
  clearTimeout(cheer.t); cheer.t = setTimeout(() => { box.classList.remove('on'); }, 2900);
}
