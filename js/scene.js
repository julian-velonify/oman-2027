// Die Bilderwelt: gezeichnete Nachtszenen, Bögen und das Sternengitter.
const f = n => +n.toFixed(1);
const star8 = (x, y, r, c = '') => `<path class="${c}" d="M${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8 - Math.PI / 2, q = i % 2 ? r * .72 : r; return `${f(x + q * Math.cos(a))} ${f(y + q * Math.sin(a))}`; }).join('L')}z"/>`;
// Feste Zufallszahlen, damit der Himmel bei jedem Zeichnen gleich bleibt
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const sky = (w, h, n, seed, c = '#FFF3DC') => { const r = rnd(seed); return Array.from({ length: n }, (_, i) => `<circle cx="${f(r() * w)}" cy="${f(r() * h)}" r="${f(.6 + r() * 1.1)}" fill="${c}" opacity="${f(.35 + r() * .6)}"${i % 6 ? '' : ' class="twinkle"'}/>`).join(''); };
const moon = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="#F6C667" opacity=".09"/><path d="M${x + r * .35} ${y - r}A${r} ${r} 0 1 0 ${x + r} ${y + r * .4}A${r * .82} ${r * .82} 0 1 1 ${x + r * .35} ${y - r}z" fill="#FFDf9A"/>`;
const palm = (x, y, s, c = '#0D0A33') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M-2.500 0C0-14-1-27-4-40l3-1C3-27 4-14 3 0z"/><path d="M-2-40c-9-7-18-5-23 4 8-4 15-5 23-4zM-2-40c-5-10-14-13-22-8 9 0 16 3 22 8zM-2-40c2-10 11-15 20-11-9 2-15 5-20 11zM-2-40c9-6 18-3 22 6-7-5-14-6-22-6zM-2-40c-6 3-9 9-8 17 3-6 5-11 8-17zM-2-40c5 3 8 9 6 17-2-6-4-11-6-17z"/></g>`;
const win = (x, y, w = 5, h = 10) => `<path d="M${x} ${y + h}v-${h * .6}q0-${h * .3} ${w / 2}-${h * .5}q${w / 2} ${h * .2} ${w / 2} ${h * .5}v${h * .6}z" fill="#FFC95C"/>`;
const dome = (x, y, w, c) => `<path d="M${x} ${y}c-${w * .12}-${w * .3} ${w * .12}-${w * .62} ${w / 2}-${w * .86}c${w * .38} ${w * .24} ${w * .62} ${w * .56} ${w / 2} ${w * .86}z" fill="${c}"/><path d="M${x + w / 2} ${y - w * .84}v-${w * .22}" stroke="#F6C667" stroke-width="1.500"/><circle cx="${x + w / 2}" cy="${y - w * 1.08}" r="1.800" fill="#F6C667"/>`;
const minaret = (x, y, h, c) => `<path d="M${x} ${y}v-${h}h10v${h}z" fill="${c}"/><path d="M${x - 3} ${y - h * .66}h16v4h-16zM${x - 2} ${y - h}h14v3h-14z" fill="#F2A65A"/><path d="M${x} ${y - h}q-1-10 5-17 6 7 5 17z" fill="${c}"/><path d="M${x + 5} ${y - h - 16}v-8" stroke="#F6C667" stroke-width="1.500"/>${win(x + 3, y - h * .5, 4, 9)}`;
const dhow = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="bob"><path d="M-40-6c10 3 56 4 80-5-4 13-13 19-26 19h-30c-11 0-19-5-24-14z" fill="#5A1F3D"/><path d="M-38-3c16 4 52 4 74-4" stroke="#F6C667" stroke-width="1.800" fill="none"/><path d="M-4-6v-58" stroke="#2A0F33" stroke-width="2.500"/><path d="M-30-22C-20-50 2-68 24-78 16-52 14-34 20-14 4-12-14-14-30-22z" fill="#FFE9C4"/><path d="M-30-22C-20-50 2-68 24-78" stroke="#2A0F33" stroke-width="2" fill="none"/><path d="M4-64C0-44-2-28 0-14" stroke="#EBC68F" stroke-width="1.500" fill="none"/></g></g>`;
// Der fliegende Teppich mit vier Reisenden
const rider = (x, c, h) => `<path d="M${x - 7} 0c0-13 3-18 7-18s7 5 7 18z" fill="${c}"/><circle cx="${x}" cy="-23" r="5" fill="#C98A5E"/><path d="M${x - 5.500}-24c0-5 2.500-7 5.500-7s5.500 2 5.500 7z" fill="${h}"/>`;
const carpet = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="fly">${rider(-27, '#35C2B4', '#FFE9C4')}${rider(-9, '#FFE9C4', '#E84F6B')}${rider(9, '#F6C667', '#35C2B4')}${rider(27, '#E84F6B', '#F6C667')}<path d="M-56 1c16-9 30 7 56 1s38-10 56-2l-5 11c-16-7-32 1-52 5s-38-7-50-3z" fill="#C93B4E"/><path d="M-50 4c15-7 30 7 52 2s34-9 48-3" stroke="#F6C667" stroke-width="2" fill="none" stroke-dasharray="5 3"/><path d="M-56 1l-7-2M-54 5l-7 1M-53 9l-6 4M56 0l7-3M54 4l7 1M52 9l6 4" stroke="#F6C667" stroke-width="1.800" stroke-linecap="round"/></g></g>`;
const lamp = (x, y, s, on) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-400V0" stroke="#F6C667" stroke-width="1.200" opacity=".7"/>${on ? '<circle cy="18" r="30" fill="#FFB84D" opacity=".16"/>' : ''}<path d="M-5 0H5l3 6H-8z" fill="#F6C667"/><path d="M-8 6H8l6 13-9 15H-5l-9-15z" fill="${on ? '#F0654A' : '#3A3285'}"/><path d="M-8 6l3 28M8 6l-3 28M0 6v28M-14 19h28" stroke="#F6C667" stroke-width="1.200"/><path d="M-5 34H5L0 42z" fill="#F6C667"/></g>`;
const defs = (id, low) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141047"/><stop offset=".5" stop-color="#3A2C8F"/><stop offset=".8" stop-color="${low}"/><stop offset="1" stop-color="#F59A5B"/></linearGradient>`;

// Vielpass-Bogen: 9 Lappen je Seite, zusammen 18, einer je Arabisch-Thema
function foil(x0, x1, yb, yt) {
  const cx = (x0 + x1) / 2, P = [];
  const c = (t, sx) => { const b = [[sx, yb], [sx, yb - (yb - yt) * .62], [sx + (cx - sx) * .5, yt + (yb - yt) * .2], [cx, yt]], u = 1 - t; return [0, 1].map(k => u ** 3 * b[0][k] + 3 * u * u * t * b[1][k] + 3 * u * t * t * b[2][k] + t ** 3 * b[3][k]); };
  for (let i = 0; i <= 9; i++) P.push(c(i / 9, x0));
  for (let i = 8; i >= 0; i--) P.push(c(i / 9, x1));
  const mids = P.slice(1).map((p, i) => { const q = P[i], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy); return [(p[0] + q[0]) / 2 + dy / l * l * .62, (p[1] + q[1]) / 2 - dx / l * l * .62]; });
  return { d: `M${f(P[0][0])} ${f(P[0][1])}` + P.slice(1).map((p, i) => { const l = Math.hypot(p[0] - P[i][0], p[1] - P[i][1]); return `A${f(l * .54)} ${f(l * .54)} 0 0 1 ${f(p[0])} ${f(p[1])}`; }).join(''), mids };
}
const F = foil(34, 356, 250, 48);
const vine = m => `<g transform="${m}" fill="none" stroke="#FFD58A" stroke-width="2" stroke-linecap="round"><path d="M14 168C6 120 22 92 48 74S96 44 92 22c-2-11-17-11-17-1 0 6 7 7 9 3M22 116c-11-10-13-24-4-36 9 11 10 24 4 36zM42 80c-12-2-21-12-20-26 13 3 20 13 20 26zM70 60C60 53 56 42 61 31c10 6 13 17 9 29z"/><path d="M54 78c12 2 22-3 26-12-12-3-21 2-26 12zM34 98c10 4 19 1 24-7-9-4-18-1-24 7z" fill="#35C2B4" stroke="none"/><circle cx="31" cy="30" r="6" fill="#FFF3DC" stroke="none"/><circle cx="31" cy="30" r="2.500" fill="#C93B4E" stroke="none"/><circle cx="112" cy="14" r="4" fill="#FFF3DC" stroke="none"/></g>`;

export function hero({ open, fresh = [], big, unit, sub, label }) {
  const bd = Array.from({ length: 13 }, (_, i) => `<path d="M${i * 30} 560l15-12 15 12-15 12z" fill="${i % 2 ? '#35C2B4' : '#FFE9C4'}"/><circle cx="${i * 30 + 15}" cy="560" r="3" fill="#C93B4E"/>`).join('');
  return `<svg class="hero" viewBox="0 0 390 574" role="img" aria-label="${label}"><defs>${defs('hs', '#C2508A')}<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9647A"/><stop offset=".25" stop-color="#4A3AA0"/><stop offset="1" stop-color="#141047"/></linearGradient><clipPath id="arch"><path d="${F.d}V546H34z"/></clipPath></defs>
<path d="M0 0h390v546H0z" fill="#D9503F"/>${vine('')}${vine('matrix(-1 0 0 1 390 0)')}
<path d="M11 250v290M379 250v290" stroke="#FFD58A" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round"/>
<g clip-path="url(#arch)"><rect width="390" height="450" fill="url(#hs)"/>${sky(390, 330, 80, 7)}${moon(80, 286, 18)}
<path d="M0 440l40-62 26 26 42-58 38 50 30-28 46 42 34-34 42 46 34-30 58 52v30H0z" fill="#6B3A8F"/><path d="M0 446l52-44 40 24 50-34 52 36 46-22 60 30 40-18 50 32v20H0z" fill="#43246F"/>
<path d="M40 446v-30h46v30zM86 446v-20h40v20zM246 446v-26h42v26zM288 446v-36h30v36zM318 446v-20h38v20z" fill="#2A1B5E"/>${win(50, 424)}${win(66, 424)}${win(98, 430)}${win(112, 430)}${win(256, 428)}${win(270, 428)}${win(300, 420)}${win(328, 432)}${win(342, 432)}
${minaret(138, 446, 92, '#FFE3B8')}${minaret(236, 446, 92, '#FFE3B8')}<path d="M150 446v-34h84v34z" fill="#FFE3B8"/><path d="M158 446v-20a8 9 0 0 1 16 0v20zM184 446v-22a8 10 0 0 1 16 0v22zM210 446v-20a8 9 0 0 1 16 0v20z" fill="#B7466B"/>${dome(168, 412, 48, '#F6C667')}
${palm(48, 452, .9)}${palm(340, 454, 1.1)}${palm(312, 452, .7)}<rect y="446" width="390" height="110" fill="url(#sea)"/>
<g stroke="#FFC98A" stroke-width="2" stroke-linecap="round" opacity=".75"><path d="M176 460h40M168 472h26M204 472h22M182 486h34M150 486h14M172 502h20M214 502h26M120 474h16M262 466h22M286 494h28M76 498h26"/></g>${dhow(106, 516, .82)}${carpet(196, 318, 1.15)}</g>
<path d="${F.d}V548H34z" fill="none" stroke="#FFD58A" stroke-width="4"/><path d="${F.d}V548H34z" fill="none" stroke="#7A1F33" stroke-width="1.200"/>
${F.mids.map(([x, y], i) => { const w = i + 1, on = open.includes(w); return `<g class="${fresh.includes(w) ? 'lit' : ''}">${on ? `<circle cx="${f(x)}" cy="${f(y)}" r="10" fill="#FFE08A" opacity=".35"/>` : ''}${star8(x, y, 5.5, on ? 's-on' : 's-off')}</g>`; }).join('')}
<rect y="546" width="390" height="28" fill="#1F1A5C"/>${bd}<path d="M0 546.500h390M0 573h390" stroke="#FFD58A" stroke-width="2.500"/>
<text x="195" y="124" class="d-ar" lang="ar">${sub}</text><text x="195" y="212" class="d-num">${big}</text><text x="195" y="240" class="d-unit">${unit}</text></svg>`;
}

// Kopfbilder der anderen Bereiche
const dunes = `<path d="M0 150c60-34 110-30 160-8s90 4 130-14 70-14 100-4v76H0z" fill="#A8406F"/><path d="M0 172c50-30 120-34 190-6s140-20 200-14v48H0z" fill="#DD6A55"/><path d="M190 166c50-36 110-42 200-20v54H150z" fill="#F0905A"/><path d="M0 188c90-26 170-8 240-4s110-10 150-14v30H0z" fill="#F6B765"/>`;
const tent = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 0L0-26 30 0z" fill="#C93B4E"/><path d="M-12 0L0-26 12 0z" fill="#FFE9C4"/><path d="M-5 0L0-16 5 0z" fill="#FFB84D"/><path d="M0-26v-7" stroke="#F6C667" stroke-width="2"/></g>`;
const SC = {
  guide: `${moon(212, 60, 17)}${dunes}${tent(262, 150, .8)}${tent(298, 154, .6)}${palm(352, 160, .7, '#2A1247')}${palm(226, 160, .55, '#2A1247')}`,
  reise: `${moon(196, 62, 14)}<path d="M0 150l60-40 40 26 54-44 50 40 44-26 60 36 82-30v50H0z" fill="#5E3591"/><rect y="148" width="390" height="60" fill="#2A2480"/><g stroke="#FFC98A" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M40 162h30M120 170h24M190 160h36M250 176h30M330 164h26M80 184h30M200 188h28"/></g>${dhow(90, 176, .55)}${carpet(276, 92, 1.05)}`,
  arabisch: `${dunes}<g class="smoke" fill="none" stroke-linecap="round"><path d="M316 116c16-9-8-17 6-27s26-2 24-17" stroke="#35C2B4" stroke-width="9" opacity=".55"/><path d="M316 116c10-10-12-18-2-30s12-6 8-18" stroke="#FFE9C4" stroke-width="4" opacity=".7"/></g><text x="240" y="72" class="sc-ar" lang="ar">ض</text><text x="214" y="108" class="sc-ar" style="font-size:28px" lang="ar">ع</text><text x="284" y="96" class="sc-ar" style="font-size:24px" lang="ar">ق</text><g transform="translate(262 150)"><path d="M-44-8c10 22 60 24 78 2l22-26c-12-2-22 4-30 10-20-8-50-8-70 14z" fill="#F6C667"/><path d="M-42-6c-20-4-24-26-8-28 8 0 8 10 2 10" fill="none" stroke="#F6C667" stroke-width="5"/><path d="M-20-20c6-14 28-14 34 0z" fill="#E09A3A"/><circle cx="-3" cy="-34" r="4" fill="#F6C667"/><path d="M-18 14h30l8 10h-46z" fill="#E09A3A"/><path d="M-30 0c18 8 44 8 60-2" stroke="#A8406F" stroke-width="2.500" fill="none"/></g>`,
  liste: `${moon(110, 102, 15)}${[[196, 92, .9], [236, 112, .75], [276, 82, 1.05], [318, 108, .8], [358, 80, .95]].map(([x, y, s]) => lamp(x, y, s, 1)).join('')}<path d="M0 200v-26h40v-14h22v14h60v-20h16v20h70v-12h30v12h152v26z" fill="#2A1247"/>${dome(142, 176, 44, '#2A1247')}${win(18, 180)}${win(78, 180)}${win(96, 180)}${win(250, 180)}${win(300, 180)}`
};
export function band(k, title, extra) {
  const n = 13, w = 390 / n, sc = Array.from({ length: n }, (_, i) => `A${w / 2} 11 0 0 0 ${f(390 - (i + 1) * w)} 188`).join('');
  return `<header class="band"><svg viewBox="0 0 390 204" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>${defs('bs', '#B84A86')}<clipPath id="bc"><path d="M-400-200H790V188H390${sc}H-400z"/></clipPath></defs><g clip-path="url(#bc)"><rect x="-400" y="-200" width="1190" height="420" fill="url(#bs)"/>${sky(390, 120, 46, 11)}${SC[k]}</g><path d="M390 188${sc}" fill="none" stroke="#FFD58A" stroke-width="3"/></svg><div class="bt"><h1>${title}</h1>${extra}</div></header>`;
}

// Sternengitter für die Türflügel der Begrüßung
export const lattice = () => {
  const s = star8(40, 40, 17), q = [[0, 0], [80, 0], [0, 80], [80, 80]].map(([x, y]) => star8(x, y, 17)).join('');
  return `<svg class="lat" aria-hidden="true"><defs><pattern id="girih" width="80" height="80" patternUnits="userSpaceOnUse"><g fill="none" stroke="#E9B44C" stroke-width="2">${s}${q}<path d="M40 23V0M40 57v23M23 40H0M57 40h23M28 28L12 12M52 28l16-16M28 52L12 68M52 52l16 16M40 8l8-8M40 8l-8-8M40 72l8 8M40 72l-8 8M8 40l-8 8M8 40l-8-8M72 40l8 8M72 40l8-8"/></g><circle cx="40" cy="40" r="4" fill="#F0654A"/><circle r="4" fill="#35C2B4"/><circle cx="80" r="4" fill="#35C2B4"/><circle cy="80" r="4" fill="#35C2B4"/><circle cx="80" cy="80" r="4" fill="#35C2B4"/></pattern></defs><rect width="100%" height="100%" fill="url(#girih)"/></svg>`;
};
const PF = foil(14, 286, 190, 30);
export const plaque = () => `<svg class="plq" viewBox="0 0 300 430" preserveAspectRatio="none" aria-hidden="true"><path d="${PF.d}V416H14z" fill="#17134A" stroke="#E9B44C" stroke-width="4"/><path d="M26 196V404H274V196" fill="none" stroke="#F0654A" stroke-width="2"/></svg>`;
export const burst = () => `<svg class="burst" viewBox="-200 -200 400 400" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => { const a = i * 15 * Math.PI / 180, r = i % 2 ? 150 : 178, c = ['#F6C667', '#F0654A', '#35C2B4', '#FFF3DC'][i % 4]; return `<g style="--x:${f(Math.cos(a) * r)}px;--y:${f(Math.sin(a) * r)}px;fill:${c}">${star8(0, 0, i % 3 ? 7 : 11)}</g>`; }).join('')}</svg>`;
