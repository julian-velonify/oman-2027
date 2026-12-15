// Das Wettrennen: 72 Felder quer durch Oman. Ein Feld sind fünf Wörter, vier Felder sind ein Thema.
import { get, set, me, mine, members } from './store.js';
import { esc, icon, fmt } from './util.js';
import * as L from './learn.js';

const N = 72, STEP = 46, TOP = 300, BOT = 150, H = TOP + BOT + (N - 1) * STEP;
const tri = i => [0, 1, 2, 1, 0, -1, -2, -1][i % 8];
const at = i => i >= N ? [195, TOP - 100] : [195 + tri(i) * 54, H - BOT - i * STEP];
export const COL = ['#35C2B4', '#FF8A5C', '#F6C667', '#E85C9A', '#8FD45A', '#7FA8FF'];
export const color = n => COL[members().indexOf(n) % COL.length];
export const field = n => { let i = 0; while (i < N && L.blockDone(Math.floor(i / 4) + 1, i % 4, n)) i++; return i; };
export const ranking = () => { const s = new Map(L.standing().map(x => [x.n, x])); return members().map(n => ({ ...s.get(n), n, f: field(n) })).sort((a, b) => b.f - a.f || b.xp - a.xp); };
const LANDS = ['Maskat', 'Die Wadis', 'Die Berge', 'Nizwa', 'Die Wüste', 'Das Meer'];

/* ---------- Zeichnungen ---------- */
const O = 'stroke="#2A1247" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"';
const g = (x, y, s, h) => `<g transform="translate(${x} ${y}) scale(${s})">${h}</g>`;
const shadow = (w, h = w * .28) => `<ellipse cy="2" rx="${w}" ry="${h}" fill="#2A1247" opacity=".22"/>`;
const palm = (x, y, s = 1) => g(x, y, s, `${shadow(18)}<path d="M-5 0C-2-22-4-40-9-58l8-2C5-40 7-20 5 0z" fill="#B9743F" ${O}/><path d="M-4-14h9M-4-27h9M-6-40h9" stroke="#7A4526" stroke-width="2"/><path d="M-5-58c-13-13-30-9-37 6 10-5 17-5 22-2-8 3-12 10-11 19 8-9 16-13 26-14 0 9 4 17 12 21 1-10 0-16-4-21 10-2 18 2 25 12 3-11-1-19-10-23 6-2 13-1 20 4-4-14-20-19-32-9 1-8-3-15-11-19 1 9 1 17 0 26z" fill="#3FAE5C" ${O}/><circle cx="-8" cy="-50" r="3.500" fill="#E8843A" ${O}/><circle cx="0" cy="-49" r="3.500" fill="#E8843A" ${O}/>`);
const house = (x, y, s, c = '#FFF0D2', d = '#E7C79A') => g(x, y, s, `${shadow(40, 13)}<path d="M-34-8v-42l34-14 34 14v42L0 8z" fill="${c}" ${O}/><path d="M0 8v-44l34-14v42z" fill="${d}" ${O}/><path d="M-34-50L0-36l34-14L0-64z" fill="#FFF8E6" ${O}/><path d="M-22-4v-18q6-12 12 1v21z" fill="#1F8E86" ${O}/><path d="M12-8v-14l10-5v15z" fill="#5B3FA8" ${O}/>`);
const dome = (x, y, s) => g(x, y, s, `${shadow(62, 16)}<path d="M-48 0v-34h96V0z" fill="#FFF0D2" ${O}/><path d="M-30 0v-16q8-14 16 0V0zM-8 0v-20q8-15 16 0V0zM14 0v-16q8-14 16 0V0z" fill="#C4507A" ${O}/><path d="M-28-34c-6-20 8-38 28-50 20 12 34 30 28 50z" fill="#FFC24A" ${O}/><path d="M-12-40c-2-14 2-26 10-36" stroke="#FFE7A8" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M0-84v-10" ${O}/><circle cy="-97" r="4" fill="#FFC24A" ${O}/>${[-60, 50].map(a => `<path d="M${a} 2v-84h11v84z" fill="#FFF0D2" ${O}/><path d="M${a - 3}-56h17v7h-17z" fill="#FF8A5C" ${O}/><path d="M${a}-82q0-10 5.500-17 5.500 7 5.500 17z" fill="#FFC24A" ${O}/>`).join('')}`);
const dhow = (x, y, s) => g(x, y, s, `<g class="bob"><path d="M-46-8c16 8 64 8 96-10-4 18-14 26-30 26h-38c-14 0-24-6-28-16z" fill="#A5502F" ${O}/><path d="M-42-2c20 6 60 5 86-5" stroke="#FFC24A" stroke-width="3" fill="none"/><path d="M0-10v-62" ${O}/><path d="M-34-24C-22-54 4-74 30-84 20-58 20-36 26-16 6-14-16-16-34-24z" fill="#FFF8E6" ${O}/><path d="M-8-46c8-8 18-15 28-20" stroke="#E85C9A" stroke-width="4" fill="none"/></g><path d="M-58 12q10-6 20 0t20 0 20 0 20 0 20 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`);
const pool = (x, y, s) => g(x, y, s, `<path d="M-62 0c0-20 30-30 64-28 36 2 60 12 58 30-2 20-32 28-64 26C-38 26-62 18-62 0z" fill="#E9C58B" ${O}/><path d="M-50 0c2-14 26-22 52-20 28 1 46 9 45 22-2 14-24 20-50 18C-30 18-51 12-50 0z" fill="#27C0C4" ${O}/><path d="M-30-4q8-6 16 0t16 0M0 9q8-6 16 0t16 0" stroke="#C9FBF4" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-66-2q2-14 14-14 12 0 10 12-10 8-24 2z" fill="#C98E5B" ${O}/><path d="M42 18q4-14 18-10 10 4 4 14-12 6-22-4z" fill="#C98E5B" ${O}/>`);
const peaks = (x, y, s, snow) => g(x, y, s, `<path d="M-86 10L-40-62l22 26L14-92l46 60 12-14 30 56z" fill="#B5654A" ${O}/><path d="M14-92l46 60 12-14 30 56H22l-16-44z" fill="#8C4660"/><path d="M-40-62l8 34-14 38M14-92L6-34l16 44" stroke="#2A1247" stroke-width="2" fill="none"/><path d="M-62-26h16M-70-10h24M30-30h16M40-12h26" stroke="#F0A070" stroke-width="3" stroke-linecap="round"/>${snow ? '<path d="M-60 6q12-12 26-4 10-10 24 0v8h-50z" fill="#57B56A" ' + O + '/>' : ''}`);
const fort = (x, y, s) => g(x, y, s, `${shadow(66, 17)}<path d="M-64 0v-40h7v-7h9v7h8v-7h9v7h8v-7h9v7h24v40z" fill="#EBB36E" ${O}/><path d="M-12 8v-82h8v-9h11v9h9v-9h12v9h9v-9h11v9h8V8q-34 14-68 0z" fill="#F7CB88" ${O}/><path d="M32 13v-87h24V8q-11 5-24 5z" fill="#D9985A"/><path d="M-12-52q34 12 68 0" stroke="#B9743F" stroke-width="3" fill="none"/><path d="M-46 0v-18q8-13 16 0V0z" fill="#7A3A2A" ${O}/><path d="M6-26v-10q5-7 10 0v10zM26-26v-10q5-7 10 0v10z" fill="#5B2D52"/><path d="M22-83v-26" ${O}/><path d="M22-109q10-5 18 0t14 0v14q-8 5-14 0t-18 0z" fill="#E5484D" ${O}/>`);
const camel = (x, y, s) => g(x, y, s, `${shadow(44, 10)}<path d="M-26-30l-4 30h7l6-24M-12-28l0 28h7l3-26M16-28l2 28h7l0-28M26-32l6 32h7l-4-36" fill="#C98544" ${O}/><path d="M-34-44c2-12 14-14 22-14 4-14 22-18 28 0 10 0 16 4 20 8 8-4 10-14 12-26 1-8 8-11 15-9 7 1 11 5 12 10-5 3-11 4-15 4-1 18-5 34-20 41-10 5-50 6-62 2-10-3-14-9-12-16z" fill="#E9A85C" ${O}/><path d="M-10-57c5-12 20-14 25 0l4 18q-16 6-33 0z" fill="#D63F5A" ${O}/><path d="M-12-48h30" stroke="#FFC24A" stroke-width="3"/><circle cx="66" cy="-79" r="2" fill="#2A1247"/><path d="M-34-42q-7 6-5 16" fill="none" ${O}/>`);
const tent = (x, y, s) => g(x, y, s, `${shadow(58, 15)}<path d="M-56 4L-34-34Q0-62 34-34L56 4z" fill="#D63F5A" ${O}/><path d="M-56 4l22-38q6-7 12-11L-34 4zM-12 4l2-53h20l2 53zM34 4L22-45q6 4 12 11L56 4z" fill="#FFF0D2" ${O}/><path d="M-12 4L0-34 12 4z" fill="#5B2D52" ${O}/><path d="M0-52v-14" ${O}/><path d="M0-66l16 5-16 6z" fill="#FFC24A" ${O}/>`);
const fire = (x, y, s) => g(x, y, s, `<circle cy="-8" r="34" fill="#FFB84D" opacity=".25"/><path d="M-16 2l32-8M-16-6l32 8" stroke="#7A4526" stroke-width="6" stroke-linecap="round"/><path class="flick" d="M-10-4c-4-12 6-16 6-28 10 6 8 14 10 18 2-3 3-5 3-8 6 8 4 18-4 20z" fill="#FF8A3C" ${O}/>`);
const turtle = (x, y, s) => g(x, y, s, `${shadow(36, 9)}<path d="M-30-4q-12 2-14 12 12 0 20-8zM24-2q10 6 10 16-12-2-18-12z" fill="#6FBF73" ${O}/><path d="M30-12q18-10 22 2 0 10-22 8z" fill="#8AD98A" ${O}/><path d="M-34 0q2-28 34-28t34 28q-34 10-68 0z" fill="#2E8F6B" ${O}/><path d="M-12-26l-8 14 10 14M12-26l8 14-10 14M-20-12h40" stroke="#1C5C4A" stroke-width="2.500" fill="none"/><circle cx="44" cy="-11" r="2" fill="#2A1247"/>`);
const light = (x, y, s) => g(x, y, s, `${shadow(34, 10)}<path d="M-22 2l7-84h30l7 84q-22 8-44 0z" fill="#FFF8E6" ${O}/><path d="M-18-34h36l2 20h-40zM-16-66h31l1 14h-33z" fill="#E5484D" ${O}/><path d="M-13-82v-16h26v16z" fill="#FFE27A" ${O}/><path d="M-18-98h36L0-114z" fill="#1F8E86" ${O}/>`);
const tree = (x, y, s) => g(x, y, s, `${shadow(30, 8)}<path d="M-4 0c0-16-12-20-16-30M2 0c2-18 12-22 18-32M-1 0l0-34" stroke="#8A5A3A" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-44-30q4-18 24-18 14-12 32-2 24-2 30 18-20 10-42 2-22 10-44 0z" fill="#7DB54B" ${O}/>`);
const burner = (x, y, s) => g(x, y, s, `${shadow(26, 8)}<path d="M-20 0l6-18h28l6 18z" fill="#FFF8E6" ${O}/><path d="M-16-18q-14-26 2-36h28q16 10 2 36z" fill="#F7CB88" ${O}/><path d="M-12-54l3-12 6 10 3-14 4 14 6-10 3 12z" fill="#FFC24A" ${O}/><g class="smoke2"><path d="M-2-72c-10-12 10-18 0-32s6-18 2-26" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".6"/></g>`);
const dune = (x, y, s, c = '#F9B963') => g(x, y, s, `<path d="M-80 8C-50-30-20-44 4-40c30 6 50 30 84 48z" fill="${c}" ${O}/><path d="M4-40C-8-20 8-8-14 8h102C54-10 34-34 4-40z" fill="#E08A45"/><path d="M-40-4q10-10 22-12" stroke="#FFDf9A" stroke-width="3" fill="none" stroke-linecap="round"/>`);
const feast = (x, y) => g(x, y, 1, `<path d="M-120 34L-70-6h140l50 40-60 26H-60z" fill="#C93B4E" ${O}/><path d="M-100 32l40-30h120l40 30-50 19h-100z" fill="none" stroke="#FFC24A" stroke-width="3" stroke-dasharray="8 5"/><ellipse cy="20" rx="42" ry="17" fill="#FFC24A" ${O}/><ellipse cy="16" rx="34" ry="13" fill="#FFF8E6" ${O}/><path d="M-22 14q4-22 22-22t22 22q-22 9-44 0z" fill="#F2A23C" ${O}/><path d="M-10-2q10-8 18 2" stroke="#8A4A1E" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-76 22q-2-18 6-22v-9h8v9q10 6 6 22z" fill="#FFC24A" ${O}/><path d="M60 24v-12h16v12q-8 5-16 0z" fill="#FFF8E6" ${O}/>`);

// Ein Bild je Thema, abwechselnd links und rechts vom Weg
const ART = [
  (x, y) => dome(x, y, .95), (x, y) => burner(x - 34, y - 6, .9) + house(x + 24, y + 12, .85), (x, y) => dhow(x, y, .95),
  (x, y) => pool(x, y, .95) + palm(x + 50, y - 12, .9), (x, y) => peaks(x, y - 8, .7) + palm(x - 50, y + 16, .8) + palm(x + 46, y + 20, .7), (x, y) => pool(x, y + 6, .8) + tree(x - 34, y - 20, .8),
  (x, y) => peaks(x, y, .85, 1), (x, y) => house(x - 26, y - 8, .8, '#E9B47C', '#C98850') + house(x + 30, y + 14, .8, '#F3C892', '#D49A60'), (x, y) => peaks(x, y, .85) + tree(x - 40, y + 22, .7),
  (x, y) => fort(x, y, .9), (x, y) => palm(x - 44, y, .9) + palm(x + 2, y + 14, 1.1) + palm(x + 48, y - 2, .85), (x, y) => house(x - 22, y, .85, '#F3C892', '#D49A60') + burner(x + 42, y + 12, .8),
  (x, y) => camel(x, y, .95), (x, y) => tent(x, y - 8, .9) + fire(x + 48, y + 26, .8), (x, y) => dune(x, y, .8) + camel(x - 10, y + 24, .6),
  (x, y) => light(x - 20, y, .9) + palm(x + 36, y + 10, .8), (x, y) => turtle(x, y - 6, 1) + turtle(x + 50, y - 44, .55), (x, y) => dhow(x, y, .95)
];
// Landschaften von unten nach oben, dazu die Tageszeit: Morgen in Maskat, Nacht am Meer
const GROUND = [['#F7D9A0', '#EFC684'], ['#A8D672', '#93C75F'], ['#E7A277', '#DA8F66'], ['#F2C27E', '#E7B069'], ['#F6A85A', '#EC9546'], ['#3D57B8', '#3349A3']];
const yAt = i => H - BOT - i * STEP;
let cache = '';
function scenery() {
  if (cache) return cache;
  let s = '';
  for (let k = 5; k >= 0; k--) {
    const b = k ? yAt(k * 12 - .5) + 30 : H, t = k < 5 ? yAt(k * 12 + 11.5) + 30 : 0, [c, d] = GROUND[k];
    const edge = k < 5 ? `M0 ${t}C60 ${t - 34} 120 ${t + 26} 195 ${t}S320 ${t - 30} 390 ${t}` : 'M0 0H390';
    s += `<path d="${edge}V${b + 44}H0z" fill="${c}"/>`;
    for (let y = t + 60, r = 0; y < b - 10; y += 46, r++) for (let x = (r % 2) * 80 - 20; x < 420; x += 160) s += `<path d="M${x} ${y}l40-22 40 22-40 22z" fill="${d}" opacity=".6"/>`;
    if (k < 5) s += `<path d="${edge}" fill="none" stroke="#2A1247" stroke-width="2.500" opacity=".5"/>`;
  }
  // Meer am Anfang und ein Bachlauf durch die Wadis
  s += `<path d="M0 ${H - 92}c50-24 90 8 150-6s140-26 240 4v${100}H0z" fill="#2FB5C4" ${O}/><path d="M20 ${H - 50}q10-7 20 0t20 0M120 ${H - 30}q10-7 20 0t20 0M290 ${H - 56}q10-7 20 0t20 0M230 ${H - 22}q10-7 20 0t20 0" stroke="#D6FBF6" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const st = yAt(60) - 30; for (let i = 0; i < 46; i++) { const x = i * 97 % 390, y = 20 + i * 211 % (st - 60); s += `<circle cx="${x}" cy="${y}" r="${1 + i % 3 * .6}" fill="#FFF3DC" opacity="${.4 + i % 4 * .15}"/>`; }
  for (let i = 0; i < 9; i++) { const x = i * 143 % 360, y = 260 + i * 61; s += `<path d="M${x} ${y}q10-7 20 0t20 0" stroke="#8FB2FF" stroke-width="2.500" fill="none" stroke-linecap="round" opacity=".7"/>`; }
  s += `<circle cx="318" cy="66" r="44" fill="#F6C667" opacity=".14"/><path d="M328 40A26 26 0 1 0 344 76 21 21 0 1 1 328 40z" fill="#FFDF9A" ${O}/>`;
  ART.forEach((a, k) => { const [, y] = at(k * 4 + 2), left = k % 2 === 0; s += a(left ? 84 : 306, y + 34); });
  return cache = s;
}
const tile = (i, st, stars) => {
  const [x, y] = at(i), p = { done: ['#4FC36B', '#2E8F4C'], now: ['#FFD25A', '#D98E1F'], open: i % 2 ? ['#FFE9C0', '#C98850'] : ['#F2B878', '#A8623A'], lock: i % 2 ? ['#CDBFD8', '#8474A0'] : ['#B9A8CC', '#766594'] }[st];
  const b = `<path d="M-40 0v11Q-40 15-35 18L-6 34Q0 37 6 34L35 18Q40 15 40 11V0z" fill="${p[1]}" ${O}/><path d="M-6-21.500Q0-25 6-21.500L36-4.500Q42 0 36 4.500L6 21.500Q0 25-6 21.500L-36 4.500Q-42 0-36-4.500z" fill="${p[0]}" ${O}/><path d="M-5-15Q0-18 5-15L26-3Q30 0 26 3L5 15Q0 18-5 15L-26 3Q-30 0-26-3z" fill="none" stroke="#fff" stroke-width="2" opacity=".45"/>`;
  const t = st === 'done' ? `<path d="M-12-1l8 8L12-8" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>${[0, 1, 2].map(k => `<circle cx="${-13 + k * 13}" cy="${27 - Math.abs(k - 1) * 4 + 3}" r="4" fill="${k < stars ? '#FFD25A' : '#1F6B3A'}" stroke="#2A1247" stroke-width="1.500"/>`).join('')}` : `<text y="8" class="t-n">${i + 1}</text>`;
  return `<g transform="translate(${x} ${y})">${b}${t}</g>`;
};
// Spielfigur mit Kumma, der bestickten Kappe
const figure = (n, own) => { const c = color(n); return `<ellipse cy="3" rx="17" ry="6" fill="#2A1247" opacity=".35"/><path d="M-16 0c0-8 5-11 7-18 1-5 0-8-2-11h22c-2 3-3 6-2 11 2 7 7 10 7 18q-16 8-32 0z" fill="${c}" ${O}/><path d="M-12-2q3-5 5-12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/><circle cy="-38" r="13" fill="#E2A87C" ${O}/><path d="M-13-40q0-15 13-15t13 15q-13 6-26 0z" fill="#FFF8E6" ${O}/><path d="M-10-43l4-4 4 4 4-4 4 4 4-4" stroke="${c}" stroke-width="2" fill="none"/><circle cx="-4.500" cy="-34" r="1.700" fill="#2A1247"/><circle cx="4.500" cy="-34" r="1.700" fill="#2A1247"/><path d="M-3.500-29.500q3.500 3 7 0" stroke="#2A1247" stroke-width="1.700" fill="none" stroke-linecap="round"/><g transform="translate(0 -68)"><rect x="${-n.length * 4.2 - 8}" y="-12" width="${n.length * 8.4 + 16}" height="21" rx="10.500" fill="${own ? '#FFF3DC' : '#1B1140'}" stroke="${c}" stroke-width="2.500"/><text y="3.500" class="t-b" fill="${own ? '#1B1140' : '#FFF3DC'}">${esc(n)}</text></g>`; };
const spread = [[0, 0], [-46, -10], [46, -10], [0, -62]];

export function board(tools) {
  const r = ranking(), my = field(me()), cur = Math.min(my, N - 1), w = Math.floor(cur / 4) + 1, open = L.isOpen(w), due = L.due().length;
  const old = get('local/seen') || {}, from = old[me()] ?? my;
  const tiles = Array.from({ length: N }, (_, i) => N - 1 - i).map(i => {
    const t = Math.floor(i / 4) + 1, k = i % 4, st = i < my ? 'done' : i === my && L.isOpen(t) ? 'now' : L.isOpen(t) ? 'open' : 'lock';
    const a = tile(i, st, mine(`stars/${t}-${k}`, 1));
    return st === 'done' || st === 'now' ? `<a href="#lernen/${t}-${k}" aria-label="Feld ${i + 1}, ${esc(L.COURSE[t]?.title || '')}, ${st === 'done' ? 'geschafft, noch mal spielen' : 'jetzt spielen'}">${a}</a>` : `<g data-a="tile" data-i="${i}">${a}</g>`;
  }).join('');
  const signs = Array.from({ length: 18 }, (_, k) => { const [, y] = at(k * 4 + 2), x = k % 2 ? 306 : 84, o = L.isOpen(k + 1), title = L.COURSE[k + 1]?.title || '', s = o ? title : `Ab ${fmt(L.weekStart(k + 1), { day: 'numeric', month: 'short' })}`, z = Math.min(148, Math.max(70, s.length * 7 + 24)); return `<g transform="translate(${x} ${y + 66})"><rect x="${-z / 2}" y="-13" width="${z}" height="26" rx="8" fill="${o ? '#FFF3DC' : '#4A3A78'}" ${O}/><text y="4.500" class="t-s" fill="${o ? '#2A1247' : '#FFF3DC'}"${s.length * 7 > 132 ? ' textLength="132" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(s)}</text></g>`; }).join('');
  const lands = LANDS.map((n, k) => { const y = yAt(k * 12) + 24; return `<text x="${k % 2 ? 14 : 376}" y="${y}" text-anchor="${k % 2 ? 'start' : 'end'}" class="t-l" fill="${k === 5 ? '#FFF3DC' : '#2A1247'}">${n}</text>`; }).join('');
  const by = {}; r.forEach(x => (by[x.f] ??= []).push(x.n));
  const figs = Object.entries(by).sort(([a], [b]) => b - a).map(([f, ns]) => { ns.sort((a, b) => (b === me()) - (a === me())); return ns.map((n, i) => { const [x, y] = at(+f), [dx, dy] = spread[i % 4]; return [n, x + dx, y + dy - 2]; }).sort((a, b) => a[2] - b[2]).map(([n, x, y]) => `<g class="fig" data-n="${esc(n)}" data-f="${n === me() ? Math.min(from, my) : f}" style="transform:translate(${x}px,${y}px)"><g class="hop">${figure(n, n === me())}</g></g>`).join(''); }).join('');
  const inW = my >= N ? 4 : my % 4, st = L.streak();
  return `<section class="race"><header class="race-top"><div class="bt"><h1>Arabisch</h1>${tools}</div><ol class="runners">${r.map((x, i) => `<li><button data-a="goto" data-n="${esc(x.n)}" class="${x.n === me() ? 'me' : ''}" style="--c:${color(x.n)}"><b>${i + 1}</b><span>${esc(x.n)}</span><small>${x.f >= N ? 'Im Ziel' : `Feld ${x.f + 1}`}</small></button></li>`).join('')}</ol></header>
  <svg class="board" viewBox="0 0 390 ${H}" role="group" aria-label="Spielkarte durch Oman mit ${N} Feldern">${scenery()}${feast(195, TOP - 120)}<text x="195" y="112" class="t-z">Das Festessen</text>${lands}${signs}${tiles}<g id="figs">${figs}</g></svg>
  <footer class="race-bar"><div class="rb-top"><span><b>${mine('xp', 0)}</b> Punkte</span>${st ? `<span class="flame">${icon('flame', 's')}${st} ${st === 1 ? 'Tag' : 'Tage'}</span>` : ''}<span class="rb-t">${my >= N ? 'Alle Themen geschafft' : `Thema ${w}, ${inW} von 4`}</span></div>
  <progress max="4" value="${inW}" aria-label="Fortschritt im Thema"></progress>
  <div class="rb-go"><a class="btn sec sq" href="#arabisch/liste" aria-label="Alle Themen und Wörter">${icon('liste')}</a>${my < N && open ? `<a class="btn" href="#lernen/${w}-${my % 4}">Feld ${my + 1} spielen</a>` : due ? '' : `<a class="btn" href="#lernen/${Math.max(1, w - 1)}-${(new Date().getDate()) % 4}">Wörter üben</a>`}${due ? `<a class="btn ${my < N && open ? 'sec' : ''}" href="#lernen/wiederholen">${due} auffrischen</a>` : ''}</div>
  ${my < N && !open ? `<p class="small mute">Das nächste Tor öffnet am ${fmt(L.weekStart(w), { day: 'numeric', month: 'long' })}.</p>` : ''}</footer></section>`;
}
export const show = (n, smooth) => { const f = document.querySelector(`.fig[data-n="${CSS.escape(n)}"]`), b = document.querySelector('.board'); if (!f || !b) return; const y = at(field(n))[1] / H * b.getBoundingClientRect().height + b.getBoundingClientRect().top + scrollY; scrollTo({ top: y - innerHeight * .5, behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant' }); };
// Nach einem Feld hüpft die eigene Figur weiter. Wer überholt wurde, erfährt es beim nächsten Besuch.
export function arrive(toast) {
  const old = get('local/seen'), r = ranking(), now = Object.fromEntries(r.map(x => [x.n, x.f])), my = now[me()];
  set('local/seen', now, true); if (!old) return;
  const a = old[me()] ?? my, el = document.querySelector(`.fig[data-n="${CSS.escape(me())}"]`);
  if (my > a && el && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const fr = []; for (let i = a; i <= my; i++) { const [x, y] = at(i); if (i > a) { const [px, py] = at(i - 1); fr.push({ transform: `translate(${(x + px) / 2}px,${Math.min(y, py) - 46}px)`, easing: 'ease-in' }); } fr.push({ transform: `translate(${x}px,${y - 2}px)`, easing: 'ease-out' }); }
    el.animate(fr, { duration: Math.min(2600, 750 * (my - a)), delay: 500, fill: 'backwards' });
  }
  const past = r.filter(x => x.n !== me() && (old[x.n] ?? 0) >= a && x.f < my).map(x => x.n), lost = r.filter(x => x.n !== me() && (old[x.n] ?? 0) <= a && x.f > my).map(x => x.n);
  if (past.length) setTimeout(() => toast(`Du hast ${past.join(' und ')} überholt`), 1500); else if (lost.length) setTimeout(() => toast(`${lost.join(' und ')} ${lost.length > 1 ? 'haben' : 'hat'} dich überholt`), 700);
}
export const tileInfo = i => { const t = Math.floor(i / 4) + 1; return L.isOpen(t) ? `Erst Feld ${field(me()) + 1} spielen` : `Feld ${i + 1} öffnet am ${fmt(L.weekStart(t), { day: 'numeric', month: 'long' })}`; };
