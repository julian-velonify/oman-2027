// Musik, Begrüßung beim Öffnen und der Glückwunsch, wenn etwas geschafft ist.
import { get, set } from './store.js';
import { esc, icon } from './util.js';
import { lattice, plaque, burst } from './scene.js';
import { say } from './learn.js';

/* Musik: läuft als Schleife über Web Audio, damit sie beim Vorlesen leiser werden kann. */
let ctx, gain, src, wanted = false, loading;
export const playing = () => wanted;
const paint = () => document.querySelectorAll('[data-a=music]').forEach(b => { b.setAttribute('aria-pressed', wanted); b.setAttribute('aria-label', wanted ? 'Musik ausschalten' : 'Musik einschalten'); });
async function load() {
  const b = await (await fetch('audio/oman.m4a')).arrayBuffer();
  const a = await ctx.decodeAudioData(b);
  src = ctx.createBufferSource(); src.buffer = a; src.loop = true; src.connect(gain); src.start();
}
// Muss direkt aus einer Berührung kommen, sonst bleibt das iPhone stumm.
export async function music(on) {
  wanted = on; set('local/music', on ? 1 : 0, true); paint();
  if (!on) { ctx?.suspend(); return true; }
  try {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); gain = ctx.createGain(); gain.gain.value = .0001; gain.connect(ctx.destination); }
    ctx.resume(); await (loading ??= load()); if (wanted) level(.5, 1.2); return true;
  } catch { loading = null; wanted = false; paint(); return false; }
}
const level = (v, s) => { if (!gain) return; const t = ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(v, t, s / 3); };
// Beim Vorlesen leiser
export function duck() { if (!wanted || !gain) return; level(.1, .2); clearTimeout(duck.t); duck.t = setTimeout(() => level(.5, 1), 2600); }
document.addEventListener('visibilitychange', () => { if (ctx && wanted) document.hidden ? ctx.suspend() : ctx.resume(); });
// Nach Anrufen oder Siri hält iOS den Ton an, die nächste Berührung holt ihn zurück.
document.addEventListener('pointerup', () => { if (ctx && wanted && ctx.state !== 'running') ctx.resume(); });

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
