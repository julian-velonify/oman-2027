// Die Tür: 18 Felder, eines je Arabisch-Woche. Dahinter liegt die Landschaft.
const PW = 44, PH = 80;
const pos = n => { const r = Math.floor(n / 6), c = n % 6; return { x: 37 + c * 47 + (c > 2 ? 7 : 0), y: 212 + r * 84 }; };
const star = (x, y, r, c) => `<g transform="translate(${x} ${y})" class="${c}"><rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}"/><rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" transform="rotate(45)"/></g>`;
const carve = `<symbol id="carve" viewBox="0 0 44 80"><rect width="44" height="80" class="d-panel"/><path d="M0 80V0h44" class="d-lo"/><path d="M44 0v80H0" class="d-hi"/><rect x="5" y="5" width="34" height="70" class="d-line"/>${star(22, 40, 9.5, 'd-line')}<circle cx="22" cy="40" r="4" class="d-dot"/><path d="M22 8c6 5 6 11 0 16-6-5-6-11 0-16zM22 72c6-5 6-11 0-16-6 5-6 11 0 16zM8 8c6 1 9 4 10 9M36 8c-6 1-9 4-10 9M8 72c6-1 9-4 10-9M36 72c-6-1-9-4-10-9" class="d-line"/></symbol>`;
const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0c2-14 1-26-2-40" stroke="#10241F" stroke-width="3.500" fill="none"/><path d="M-2-40c-9-7-18-5-23 4 8-4 15-5 23-4zM-2-40c-5-10-14-13-22-8 9 0 16 3 22 8zM-2-40c2-10 11-15 20-11-9 2-15 5-20 11zM-2-40c9-6 18-3 22 6-7-5-14-6-22-6zM-2-40c-6 3-9 9-8 17 3-6 5-11 8-17zM-2-40c5 3 8 9 6 17-2-6-4-11-6-17z" fill="#0A4F48"/></g>`;
const scene = `<g clip-path="url(#doorclip)"><rect x="30" y="206" width="300" height="256" fill="#F6C65B"/><rect x="30" y="206" width="300" height="60" fill="#F0A85A"/><circle cx="238" cy="262" r="24" fill="#FFF3D0"/>
<path d="M30 320l38-52 24 22 34-48 40 52 26-22 36 34 30-26 34 30 38-18v90H30z" fill="#C86A6A"/><path d="M30 346l50-40 34 26 44-34 52 40 40-22 80 34v60H30z" fill="#8E3F5C"/>
<path d="M76 350v-38h6v-5h6v5h6v-5h6v5h6v-5h6v5h4v38z" fill="#E9D2A6"/><path d="M116 350v-22h34v22z" fill="#D9BC88"/><path d="M92 350v-12a5 5 0 0 1 10 0v12z" fill="#8E3F5C"/>
<path d="M30 352c60-14 110 6 170-4s90-10 130-2v60H30z" fill="#E8A317"/><path d="M190 350c40-18 90-16 140 0v30c-50-8-100-6-140-30z" fill="#F3BE4B"/>
<path d="M30 384c50-10 90 8 150 2s100-12 150-2v80H30z" fill="#0B6B62"/><path d="M30 404c50-10 90 8 150 2s100-12 150-2M30 426c50-10 90 8 150 2s100-12 150-2M30 446c50-10 90 8 150 2s100-12 150-2" stroke="#5FC2B2" stroke-width="3" fill="none"/>
<path d="M206 420h64c-5 12-12 16-22 16h-24c-9 0-15-6-18-16z" fill="#10241F"/><path d="M236 420v-50c18 8 28 26 28 44-10-4-18-4-28-2z" fill="#FBFCFB"/>${palm(58, 392, 1)}${palm(166, 390, .8)}</g>`;

export function door({ open, fresh = [], big, unit, sub, label }) {
  let p = '';
  for (let n = 0; n < 18; n++) {
    const { x, y } = pos(n), w = n + 1, isOpen = open.includes(w), anim = fresh.includes(w);
    p += `<a href="#arabisch/${w}" aria-label="Woche ${w}, ${isOpen ? 'geschafft' : 'noch geschlossen'}"><rect x="${x}" y="${y}" width="${PW}" height="${PH}" fill="transparent"/>${isOpen && !anim ? '' : `<use href="#carve" x="${x}" y="${y}" width="${PW}" height="${PH}" class="${anim ? 'd-opening' : ''}"/>`}</a>`;
  }
  let holes = '';
  for (let n = 0; n < 18; n++) { const { x, y } = pos(n); holes += `<rect x="${x}" y="${y}" width="${PW}" height="${PH}"/>`; }
  const studs = y => Array.from({ length: 13 }, (_, i) => `<circle cx="${36 + i * 24}" cy="${y}" r="2.600" class="d-stud"/>`).join('');
  return `<svg class="door" viewBox="0 0 360 474" role="group" aria-label="${label}"><defs>${carve}<clipPath id="doorclip">${holes}</clipPath></defs>
<path d="M8 474V178C8 84 98 26 180 4c82 22 172 80 172 174v296z" class="d-stone"/><path d="M22 474V180C22 94 104 40 180 19c76 21 158 75 158 161v294z" class="d-frame"/>
<text x="180" y="72" class="d-ar" lang="ar">${sub}</text><text x="180" y="140" class="d-num">${big}</text><text x="180" y="168" class="d-unit">${unit}</text>
<rect x="22" y="182" width="316" height="20" class="d-beam"/>${studs(192)}${scene}${p}<rect x="177" y="204" width="6" height="270" class="d-beam"/>
</svg>`;
}
