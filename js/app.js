import { get, set, onChange, me, mine, setMine, members, exportAll } from './store.js';
import * as Sync from './sync.js';
import { esc, uid, iso, day, addDays, diff, today, fmt, arDigits, safeUrl, icon } from './util.js';
import { WPLACES, forecast, seasonAverage, sky, warnings } from './weather.js';
import { makeMap, pin, drive, geocode, AIRPORT } from './map.js';
import { hero, band } from './scene.js';
import { gate, cheer, music, playing, duck, radio, onRadio, tune, step } from './fx.js';
import { SONGS, LIVE } from './songs.js';
import * as Kasse from './kasse.js';
import * as L from './learn.js';
import * as Race from './race.js';

const app = document.getElementById('app'), nav = document.getElementById('nav'), sheet = document.getElementById('sheet');
const $ = (s, r = document) => r.querySelector(s);
const D = { places: [], routes: [], info: [], checklist: [], photos: {} };
const ui = { region: '', type: '', loved: false, open: true };
const TYPES = { wadi: 'Wadi', wueste: 'Wüste', berge: 'Berge', meer: 'Meer', stadt: 'Stadt', kultur: 'Kultur', essen: 'Essen' };
const STATUS = { idee: 'Idee', route: 'In der Route', gebucht: 'Gebucht' };
const place = id => D.places.find(p => p.id === id);
const TABS = [['start', 'Start'], ['guide', 'Guide'], ['reise', 'Reise'], ['arabisch', 'Arabisch'], ['liste', 'Liste']];
let map = null, tick = null, drawId = 0;

const items = i => Object.entries(get(`trip/plan/${i}`) || {}).filter(([, x]) => x).map(([id, x]) => ({ id, ...x })).sort((a, b) => (a.o || 0) - (b.o || 0));
const size = () => get('trip/size', 4);
const trip = () => ({ a: get('trip/start'), b: get('trip/end') });
const days = () => { const { a, b } = trip(); return a && b ? Array.from({ length: Math.min(60, Math.max(0, diff(a, b)) + 1) }, (_, i) => addDays(a, i)) : []; };
const stays = () => Object.entries(get('trip/stays', {})).map(([id, s]) => ({ id, ...s })).sort((x, y) => x.in.localeCompare(y.in) || x.out.localeCompare(y.out));
const routeStays = () => stays().filter(s => s.status !== 'idee');
const nightAt = d => routeStays().find(s => s.in <= d && d < s.out);
const hearts = id => Object.keys(get(`trip/hearts/${id}`, {}));
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); };
const sayBtn = t => L.hasVoice() ? `<button class="snd" data-say="${esc(t)}" aria-label="Anhören">${icon('sound')}</button>` : '';
const tools = () => `<button class="ib" data-a="radio" data-on="${playing() ? 1 : 0}" aria-label="${playing() ? 'Radio, Musik läuft' : 'Radio, Musik ist aus'}">${icon('note')}</button><button class="ib" data-a="settings" aria-label="Einstellungen">${icon('gear')}</button>`;
const head = (t, back, k) => k ? band(k, t, tools()) : `<div class="top">${back ? `<a class="ib" href="${back}" aria-label="Zurück">${icon('back')}</a>` : ''}<h1 style="flex:1">${t}</h1>${tools()}</div>`;
const photo = (p, c = '') => `<span class="arch ${c}">${D.photos[p.id] ? `<img src="photos/${p.id}.jpg" alt="" loading="lazy">` : icon(p.type)}</span>`;
const by = x => x.by ? `<small class="by">von ${esc(x.by)}</small>` : '';
const savedHtml = () => { const on = Sync.isLive(); return `<p class="saved ${on ? '' : 'off'}" id="saved">${icon(on ? 'check' : 'cloud', 's')}${on ? 'Gespeichert. Ihr seht alle dieselbe Reise.' : 'Auf diesem Gerät gespeichert. Wird für alle übertragen, sobald du verbunden bist.'}</p>`; };

/* ---------- Einrichtung ---------- */
const flight = n => get(`people/${n}/flight`) || {};
const list = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} und ${a.at(-1)}` : a[0] || '';
// Wer ist an diesem Tag schon im Land?
const present = d => members().filter(n => (flight(n).arr || '').slice(0, 10) <= d);
const firstFlight = () => members().map(n => flight(n).at).filter(Boolean).sort()[0];
const flightGroups = () => { const g = {}; members().forEach(n => { const f = flight(n); if (f.at) (g[f.at] ??= []).push(n); }); return Object.entries(g).sort(([x], [y]) => x < y ? -1 : 1); };
const flightLine = (at, n) => { const f = flight(n[0]); return `${esc(list(n))}: ${fmt(at.slice(0, 10), { weekday: 'short', day: 'numeric', month: 'long' })}, ${at.slice(11)} Uhr${f.from ? ` ab ${esc(f.from)}` : ''}${f.arr ? `, Landung ${fmt(f.arr.slice(0, 10), { day: 'numeric', month: 'long' })}, ${f.arr.slice(11)} Uhr` : ''}`; };
function vSetup() {
  const m = members(), known = !!trip().a && m.length;
  return `<div class="narrow" style="padding-top:4vh"><p lang="ar" dir="rtl" class="ar" style="font:400 3.500rem/1.3 var(--disp);color:var(--wadi);text-align:left">أهلًا</p><h1 style="font-size:2.750rem;margin:4px 0 10px">Oman 2027</h1><p class="lead" style="margin-bottom:24px">${known ? 'Ahlan heißt willkommen. Wer bist du?' : 'Ahlan heißt willkommen. Öffne den Link eurer Gruppe oder füg ihn hier ein, dann ist eure Reise da.'}</p>
  ${known ? `<div class="people">${m.map(p => `<button class="btn sec" data-a="iam" data-n="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : joinForm()}</div>`;
}
const standalone = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const joinForm = () => '<form data-f="join" class="inl" style="margin-top:12px"><input name="link" required autocomplete="off" placeholder="Einladungslink einfügen" aria-label="Einladungslink"><button class="btn sec">Verbinden</button></form>';
function settingsHtml() {
  const g = Sync.group(), t = trip();
  return `<h2 style="margin-top:0">Einstellungen</h2>
  <h3 style="margin-top:18px">Gemeinsam planen</h3>
  ${!Sync.available ? '<p class="mute">Das gemeinsame Google Sheet ist noch nicht verbunden. Bis dahin speichert jedes Gerät nur für sich.</p>'
    : g ? `<p class="mute">${Sync.isLive() ? 'Verbunden.' : 'Gerade offline. Änderungen werden später übertragen.'} Dabei: ${members().map(esc).join(', ')}. Wer den Link hat, kann mitplanen, also nur an eure Gruppe schicken.</p><button class="btn wide" style="margin-top:12px" data-a="invite">Einladungslink teilen</button>`
    : `<p class="mute">Füg den Einladungslink eurer Gruppe ein. Dann seht ihr alle denselben Plan und den Stand der Essens-Wette.</p>${joinForm()}`}
  <h3 style="margin-top:26px">Eure Flüge</h3><ul class="plain">${flightGroups().map(([at, n]) => `<li>${flightLine(at, n)}</li>`).join('')}${trip().b ? `<li>Rückflug: ${fmt(t.b, { weekday: 'short', day: 'numeric', month: 'long' })}${mine('flight/back') ? `, ${esc(mine('flight/back').slice(11))} Uhr` : ''} ab Maskat</li>` : ''}</ul>
  <h3 style="margin-top:26px">Dieses Gerät</h3><p class="mute">Du bist ${esc(me())}.</p>${standalone() ? '' : '<button class="btn sec wide" style="margin-top:12px" data-a="home">Auf den Homescreen legen</button>'}
  <div class="bar2" style="flex-wrap:wrap;justify-content:flex-start;margin-top:4px"><button class="txt" data-a="switch">Person wechseln</button><button class="txt" data-a="backup">Sicherung speichern</button><button class="txt" data-a="restore">Sicherung laden</button></div>
  <input type="file" id="file" accept="application/json,.json" hidden><div class="bar2"><span></span><button class="txt" data-a="close">Schließen</button></div>`;
}

/* ---------- Start ---------- */
function left() {
  // Alle zählen zusammen bis zum ersten Abflug. Wer später fliegt, sieht danach den eigenen Flug.
  const f = firstFlight(), at = f && Date.now() < new Date(f) ? f : mine('flight/at'); if (!at) return null;
  const ms = new Date(at) - Date.now();
  return { ms, d: Math.floor(ms / 864e5), h: Math.floor(ms / 36e5) % 24, m: Math.floor(ms / 6e4) % 60 };
}
function countText() {
  const c = left();
  if (!c || c.ms <= 0) return { big: 'Los!', unit: 'Gute Reise', sub: 'رحلة سعيدة' };
  return { big: c.d, unit: `${c.d === 1 ? 'Tag' : 'Tage'}, ${c.h} Std. und ${c.m} Min. bis zum Abflug`, sub: arDigits(c.d) };
}
function togetherHtml() {
  const g = flightGroups(), line = (d, h, p) => `<li><time datetime="${d}">${day(d).getDate()}.<small>${fmt(d, { month: 'long' })}</small></time><div><h3>${h}</h3><p class="mute">${p}</p></div></li>`;
  return `<section class="crew"><h2>Unsere Reise</h2><ul>${g.map(([at, n], i) => { const a = flight(n[0]).arr; return line(at.slice(0, 10), `${esc(list(n))} ${n.length > 1 ? 'heben' : 'hebt'} ab`, `${fmt(at.slice(0, 10), { weekday: 'long' })}, ${esc(at.slice(11))} Uhr${flight(n[0]).from ? ` ab ${esc(flight(n[0]).from)}` : ''}${a ? `, Landung ${fmt(a.slice(0, 10), { weekday: 'long' })} um ${esc(a.slice(11))} Uhr` : ''}${g.length > 1 && i === g.length - 1 ? '. Ab dann seid ihr vollzählig' : ''}`); }).join('')}${line(trip().b, 'Alle fliegen zurück', `${fmt(trip().b, { weekday: 'long' })}${mine('flight/back') ? `, ${esc(mine('flight/back').slice(11))} Uhr` : ''} ab Maskat`)}</ul>${savedHtml()}</section>`;
}
// Jeden Tag ein anderer Ort, auf den ihr euch freuen könnt
function dreamHtml() {
  const l = D.places.filter(p => D.photos[p.id] && p.season === 'gut'); if (!l.length) return '';
  const p = l[Math.abs(diff('2026-12-01', today())) % l.length];
  return `<a class="dream" href="#guide/${p.id}">${photo(p)}<div><h2>${esc(p.name)}</h2><p>${esc(p.text.split('. ')[0].replace(/\.$/, ''))}.</p><p class="more">Heute davon träumen</p></div></a>`;
}
function betHtml() {
  const win = get('trip/winner');
  if (win) return `<h2>Das Essen geht an ${esc(win.n)}</h2><p class="mute">${win.sure} sichere Vokabeln beim Abflug. Die anderen zahlen.</p>`;
  const s = L.standing(), max = Math.max(1, ...s.map(x => x.sure)), act = s.filter(x => x.active), lead = s[0];
  const tie = act.length > 1 && s[0].sure === s[1].sure && s[0].xp === s[1].xp;
  return `<h2>Wer bekommt das Essen?</h2><p class="mute">${firstFlight() ? `Stichtag ist der erste Abflug am ${fmt(firstFlight().slice(0, 10), { day: 'numeric', month: 'long' })}. ` : ''}Wer dann die meisten Vokabeln sicher kann, wird in Oman von den anderen eingeladen.</p>
  <ul class="bet">${s.map((x, i) => `<li class="${x.n === me() ? 'me' : ''}"><span>${i + 1}.</span><span class="nm">${esc(x.n)}</span><span class="bar"><i style="width:${x.sure / max * 100}%"></i></span><b>${x.sure}</b></li>`).join('')}</ul>
  <p class="small mute">${lead.sure === 0 ? 'Noch hat niemand ein sicheres Wort. Sicher ist ein Wort, wenn du es über gut zwei Wochen immer wieder richtig hattest.' : tie ? 'Gleichstand.' : `${esc(lead.n)} führt.`} ${s.length < size() ? (Sync.group() ? 'Es fehlen noch Leute.' : 'Verbinde dich mit der Gruppe, damit ihr euch vergleichen könnt.') : ''}</p>${s.length < size() && Sync.available ? `<button class="txt" data-a="${Sync.group() ? 'invite' : 'settings'}">${Sync.group() ? 'Einladungslink teilen' : 'Mit der Gruppe verbinden'}</button>` : ''}`;
}
function vStart() {
  const done = L.doneWeeks(), seen = mine('doorSeen', []), fresh = done.filter(w => !seen.includes(w)), w = L.currentWeek(), due = L.due().length, n = L.weekDone(w);
  if (fresh.length) setTimeout(() => setMine('doorSeen', done, true), 600);
  const cl = checks().filter(c => !c.done), late = cl.filter(c => c.date && c.date <= today()), next = [...cl].sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))[0], c = countText();
  return `${head(`Hallo ${esc(me())}`)}<div class="startgrid"><div>${hero({ open: done, fresh, ...c, label: `${c.big} ${c.unit}. ${done.length} von 18 Sternen leuchten.` })}
    <p class="small mute" style="text-align:center;margin-top:12px">${done.length ? `${done.length} von 18 Sternen leuchten auf deinem Bogen.` : 'Jedes geschaffte Arabisch-Thema lässt einen Stern auf dem Bogen leuchten.'}</p></div>
  <div>${togetherHtml()}<div class="weather" id="w"></div><div id="ww"></div>
  <ul class="rows" style="margin-top:20px">
    <li><a class="row" href="#${due ? 'arabisch/wiederholen' : 'arabisch'}">${icon('arabisch')}<div><h3>${due ? `${due} ${due === 1 ? 'Wort' : 'Wörter'} wiederholen` : `Thema ${w}: ${esc(L.COURSE[w]?.title || '')}`}</h3><p>${due ? 'Heute fällig' : (() => { const r = Race.ranking(), i = r.findIndex(x => x.n === me()); return `Du stehst auf Feld ${Math.min(72, r[i].f + 1)}, Platz ${i + 1} von ${r.length}`; })()}</p></div>${icon('next')}</a></li>
    <li><a class="row" href="#liste">${icon('liste')}<div><h3>${next ? esc(next.text) : 'Alles erledigt'}</h3><p class="${late.length ? 'late' : ''}">${late.length ? `${late.length} ${late.length === 1 ? 'Punkt ist' : 'Punkte sind'} fällig` : `${cl.length} Punkte offen`}</p></div>${icon('next')}</a></li>
    <li><a class="row" href="#reise/route">${icon('bed')}<div><h3>Unterkünfte</h3><p>${stays().length ? `${stays().length} gesammelt, ${gaps().n} ${gaps().n === 1 ? 'Nacht' : 'Nächte'} offen` : 'Noch keine eingetragen'}</p></div>${icon('next')}</a></li>
    <li><a class="row" href="#reise/kasse">${icon('coin')}<div><h3>Kasse</h3><p>${Kasse.summary().text}</p></div>${icon('next')}</a></li>
  </ul>${dreamHtml()}${betHtml()}</div></div>`;
}
async function fillStart(id) {
  const p = WPLACES.find(x => x.n === get('local/wplace')) || WPLACES[0], el = $('#w');
  const sel = `<select data-c="wplace" aria-label="Ort für das Wetter">${WPLACES.map(x => `<option ${x === p ? 'selected' : ''}>${x.n}</option>`).join('')}</select>`;
  el.innerHTML = `${icon('cloud')}<div class="t">Wetter lädt</div><div>${sel}</div>`;
  const r = await forecast(p); if (id !== drawId) return;
  if (!r) { el.innerHTML = `${icon('cloud')}<div class="t">Kein Wetter verfügbar</div><div>${sel} <span class="mute small">Prüfe deine Verbindung.</span></div>`; return; }
  const c = r.d.current, d = r.d.daily, s = sky(c.weather_code, c.is_day), z = new Date().toLocaleTimeString('de-DE', { timeZone: 'Asia/Muscat', hour: '2-digit', minute: '2-digit' });
  el.innerHTML = `${s.i}<div class="t">${Math.round(c.temperature_2m)} °C, ${s.t}</div><div>${sel}<p class="mute small">Dort ist es ${z} Uhr. Gefühlt ${Math.round(c.apparent_temperature)} °C, Wind ${Math.round(c.wind_speed_10m)} km/h, UV bis ${Math.round(d.uv_index_max[0] ?? 0)}. Sonne ${d.sunrise[0].slice(11)} bis ${d.sunset[0].slice(11)}.${r.stale ? ` Stand ${new Date(r.at).toLocaleString('de-DE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}, gerade offline.` : ''}</p></div>`;
  $('#ww').innerHTML = warnings(d).map(x => `<p class="warn">${x}</p>`).join('');
}

/* ---------- Guide ---------- */
const heart = id => { const h = hearts(id), on = h.includes(me()); return `<button class="heart" data-a="heart" data-id="${id}" aria-pressed="${on}" aria-label="${on ? 'Nicht mehr merken' : 'Will ich sehen'}${h.length ? `, bisher ${esc(h.join(', '))}` : ''}">${icon('heart')}${h.length || ''}</button>`; };
const season = p => `<span class="tag ${esc(p.season)}">${{ gut: 'Gute Reisezeit', okay: 'Nicht die beste Zeit', schwierig: 'Schwierig' }[p.season] || ''}</span>`;
function vGuide() {
  const l = D.places.filter(p => (!ui.region || p.region === ui.region) && (!ui.type || p.type === ui.type) && (!ui.loved || hearts(p.id).length));
  const chip = (k, v, t) => `<button class="chip" data-a="filter" data-k="${k}" data-v="${esc(v)}" aria-pressed="${ui[k] === v}">${esc(t)}</button>`;
  return `${head('Guide', '', 'guide')}<nav class="seg" aria-label="Guide"><a href="#guide" aria-current="page">Orte</a><a href="#guide/infos">Gut zu wissen</a></nav>
  <div class="chips"><button class="chip" data-a="loved" aria-pressed="${ui.loved}">Unsere Herzen</button>${[...new Set(D.places.map(p => p.region))].map(r => chip('region', r, r)).join('')}</div>
  <div class="chips">${Object.entries(TYPES).filter(([k]) => D.places.some(p => p.type === k)).map(([k, t]) => chip('type', k, t)).join('')}</div>
  ${l.length ? [...new Set(l.map(p => p.region))].map(r => `<section><h2>${esc(r)}</h2><ul class="tiles">${l.filter(p => p.region === r).map(p => `<li><a href="#guide/${p.id}">${photo(p)}<h3>${esc(p.name)}</h3><p>${esc(p.duration)}${p.fourwd ? ', nur mit 4x4' : ''}</p>${p.season === 'gut' ? '' : season(p)}</a>${heart(p.id)}</li>`).join('')}</ul></section>`).join('')
    : `<div class="empty"><h3>Hier ist noch nichts</h3><p>${ui.loved ? 'Tippt bei Orten auf das Herz. Dann seht ihr hier, was ihr alle wollt.' : 'Zu diesem Filter gibt es keinen Ort.'}</p><button class="btn sec" data-a="nofilter">Filter zurücksetzen</button></div>`}`;
}
function vPlace(p) {
  const h = hearts(p.id), g = `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`;
  return `${head(esc(p.name), '#guide')}<div class="narrow">${photo(p, 'shot')}<p class="ar" lang="ar" dir="rtl" style="text-align:left;color:var(--wadi);font:400 2.250rem/1.4 var(--disp)">${esc(p.ar)}</p><p class="lead" style="margin:10px 0 16px">${esc(p.text)}</p>
  ${p.tip ? `<p class="warn">${esc(p.tip)}</p>` : ''}
  <dl class="facts"><div><dt>Ende März</dt><dd>${season(p)} ${esc(p.seasonNote)}</dd></div><div><dt>Beste Zeit</dt><dd>${esc(p.best)}</dd></div><div><dt>Dauer</dt><dd>${esc(p.duration)}</dd></div><div><dt>Anfahrt</dt><dd>${esc(p.drive)}</dd></div><div><dt>Auto</dt><dd>${p.fourwd ? '4x4 nötig' : 'Normaler Mietwagen reicht'}</dd></div><div><dt>Kosten</dt><dd>${esc(p.cost)}</dd></div><div><dt>Wetter</dt><dd id="pw">Lädt</dd></div></dl>
  <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><button class="btn" data-a="toplan" data-id="${p.id}">${icon('plus')}In den Plan</button>${heart(p.id)}<span class="small mute">${h.length ? `${esc(h.join(', '))} ${h.length > 1 ? 'wollen' : 'will'} hin` : ''}</span></div>
  <p style="margin-top:18px"><a href="${g}" target="_blank" rel="noopener">In Google Maps öffnen</a></p>
  <p class="small mute" style="margin-top:22px">Geprüft ${esc(p.checked)}. Quellen: ${(p.sources || []).map(safeUrl).filter(Boolean).map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace('www.', ''))}</a>`).join(', ')}</p>${D.photos[p.id] ? `<p class="small mute">Foto: <a href="${esc(D.photos[p.id].page)}" target="_blank" rel="noopener">${esc(D.photos[p.id].by)}, Wikimedia Commons</a>, ${D.photos[p.id].lu ? `<a href="${esc(D.photos[p.id].lu)}" target="_blank" rel="noopener">${esc(D.photos[p.id].lic)}</a>` : esc(D.photos[p.id].lic)}, zugeschnitten</p>` : ''}</div>`;
}
async function fillPlace(p, id) {
  const [r, m] = await Promise.all([forecast(p), seasonAverage(p)]); if (id !== drawId) return;
  const c = r?.d.current;
  $('#pw').textContent = [c ? `Jetzt ${Math.round(c.temperature_2m)} °C, ${sky(c.weather_code).t}.` : '', m ? `Vom 21. März bis 5. April 2026 waren es im Schnitt ${m.min} bis ${m.max} °C, an ${m.wet} von ${m.n} Tagen gab es Regen.` : ''].filter(Boolean).join(' ') || 'Gerade nicht verfügbar';
}
const vInfo = () => `${head('Guide', '', 'guide')}<nav class="seg" aria-label="Guide"><a href="#guide">Orte</a><a href="#guide/infos" aria-current="page">Gut zu wissen</a></nav>
  <p class="warn" style="margin:0 auto 14px">Die Sicherheitslage in der Region kann sich schnell ändern. <a href="https://www.auswaertiges-amt.de/de/service/laender/oman-node/omansicherheit-204160" target="_blank" rel="noopener">Aktuelle Hinweise des Auswärtigen Amts</a></p>
  <div>${D.info.map(i => `<details><summary>${esc(i.title)}${icon('next')}</summary><ul>${i.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="small mute">${(i.sources || []).map(safeUrl).filter(Boolean).map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace('www.', ''))}</a>`).join(', ')}</p></details>`).join('')}</div>`;

/* ---------- Reise ---------- */
const seg = r => `<nav class="seg" aria-label="Reise">${[['', 'Tage'], ['/route', 'Route'], ['/kasse', 'Kasse']].map(([k, t], i) => `<a href="#reise${k}" ${i === r ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
const vKasse = () => `${head('Reise', '', 'reise')}${seg(2)}<div class="kasse">${Kasse.view()}</div>`;
function gaps() {
  const n = days().slice(0, -1).filter(d => !nightAt(d)), r = [];
  n.forEach(d => { const l = r.at(-1); if (l && addDays(l[1], 1) === d) l[1] = d; else r.push([d, d]); });
  return { n: n.length, t: r.map(([a, b]) => `${fmt(a)} bis ${fmt(addDays(b, 1))}`).join(', ') };
}
function who(d, i, ds) {
  const p = present(d), all = members().length, neu = members().filter(n => (flight(n).arr || '').slice(0, 10) === d), back = d === ds.at(-1) && mine('flight/back');
  const t = [neu.length ? `${esc(list(neu))} ${neu.length > 1 ? 'landen' : 'landet'} um ${flight(neu[0]).arr.slice(11)} Uhr.` : '', p.length < all ? (neu.length ? '' : `Noch zu ${['', 'allein', 'zweit', 'dritt'][p.length] || p.length}: ${esc(list(p))}.`) : neu.length && i ? 'Ab heute seid ihr vollzählig.' : '', i ? '' : 'Das erste Zimmer am besten schon ab der Nacht davor buchen.', back ? `Rückflug um ${esc(back.slice(11))} Uhr, also nachts zum Flughafen.` : ''].filter(Boolean).join(' ');
  return t ? `<p class="small who">${t}</p>` : '';
}
function vDays() {
  const ds = days(), any = ds.some((_, i) => items(i).length);
  return `${head('Reise', '', 'reise')}${seg(0)}${savedHtml()}${any ? '' : `<div class="empty"><h3>Mit einer Route starten</h3><p>Nimm einen Vorschlag und passt ihn an, oder füllt die Tage selbst.</p><div style="display:flex;flex-wrap:wrap;gap:10px">${D.routes.map(r => `<button class="btn sec" data-a="route" data-id="${r.id}">${r.days} Tage</button>`).join('')}</div></div>`}
  <div>${ds.map((d, i) => { const n = nightAt(d), l = items(i);
    const pic = l.map(x => x.p && place(x.p)).find(Boolean); return `<section class="day"><header><div><h3>Tag ${i + 1}</h3><p>${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}</p>${who(d, i, ds)}<p class="small mute" data-w="${i}"></p>
    ${i < ds.length - 1 ? `<p class="night">${icon('bed', 's')}${n ? esc(n.name) : '<a href="#reise/route">Unterkunft fehlt</a>'}</p>` : ''}</div>${pic ? photo(pic) : ''}</header>
    <ul>${l.map(x => { const p = x.p && place(x.p); return `<li>${p ? `<a href="#guide/${p.id}">${esc(p.name)}</a>` : `<span>${esc(x.t || 'Eintrag')}${by(x)}</span>`}<select data-c="move" data-day="${i}" data-id="${x.id}" aria-label="Verschieben"><option value="">Tag ${i + 1}</option>${ds.map((_, j) => j === i ? '' : `<option value="${j}">Tag ${j + 1}</option>`).join('')}</select><button class="ib" data-a="unplan" data-day="${i}" data-id="${x.id}" aria-label="Entfernen">${icon('x', 's')}</button></li>`; }).join('')}</ul>
    <button class="txt" data-a="add" data-day="${i}">Etwas hinzufügen</button></section>`; }).join('')}</div>${any ? '<p style="margin-top:20px"><button class="txt del" data-a="clearplan">Plan leeren</button></p>' : ''}`;
}
async function fillDays(id) {
  days().forEach(async (d, i) => {
    const n = nightAt(d), p = n?.lat ? n : items(i).map(x => place(x.p)).find(Boolean) || WPLACES[0];
    const ahead = diff(today(), d); let t = '';
    if (ahead >= 0 && ahead < 15) { const r = await forecast(p), k = r?.d.daily.time.indexOf(d); if (k >= 0) t = `${sky(r.d.daily.weather_code[k]).t}, ${Math.round(r.d.daily.temperature_2m_min[k])} bis ${Math.round(r.d.daily.temperature_2m_max[k])} °C`; }
    else { const m = await seasonAverage(p); if (m) t = `Schnitt um diese Zeit: ${m.min} bis ${m.max} °C`; }
    if (id === drawId) { const e = $(`[data-w="${i}"]`); if (e) e.textContent = t; }
  });
}
const host = u => { try { const h = new URL(u).hostname.replace('www.', ''); return /airbnb|abnb/.test(h) ? 'Airbnb' : /booking/.test(h) ? 'Booking' : h; } catch { return ''; } };
function vRoute() {
  const s = stays(), r = s.filter(x => x.status !== 'idee'), ideas = s.filter(x => x.status === 'idee'), g = gaps(), sum = r.reduce((a, x) => a + (+x.price || 0), 0);
  const item = (x, n) => { const u = safeUrl(x.url); return `<li class="stay"><span class="pin ${n ? '' : 'idea'}" style="flex:none">${n || '?'}</span><div><h3>${esc(x.name)}</h3><p class="mute">${fmt(x.in)} bis ${fmt(x.out)}, ${diff(x.in, x.out)} ${diff(x.in, x.out) === 1 ? 'Nacht' : 'Nächte'}${x.price ? `, ${(+x.price).toLocaleString('de-DE')} €` : ''}</p>${x.note ? `<p class="small">${esc(x.note)}</p>` : ''}${by(x)}<div class="act">${x.status === 'gebucht' ? '<span class="tag">Gebucht</span>' : ''}${x.lat ? '' : '<span class="tag schwierig">Ort fehlt</span>'}${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${icon('link', 's')}${esc(host(u))}</a>` : ''}</div></div><button class="ib" data-a="stay" data-id="${x.id}" aria-label="${esc(x.name)} bearbeiten">${icon('edit', 's')}</button></li>`; };
  return `${head('Reise', '', 'reise')}${seg(1)}${savedHtml()}<div class="routegrid"><div class="map" id="map"></div><div>
  <button class="btn wide" data-a="stay">${icon('plus')}Unterkunft eintragen</button>
  ${s.length ? '' : `<div class="empty"><h3>Eure Route entsteht hier</h3><p>Kopier den Link aus Airbnb oder Booking, trag den Ort ein und die Karte verbindet alle Stationen ab Flughafen Maskat.</p></div>`}
  ${r.length ? `<p class="mute" style="margin:16px 0 4px" id="sum">${r.length} ${r.length === 1 ? 'Station' : 'Stationen'}${sum ? `, zusammen ${sum.toLocaleString('de-DE')} €, dein Anteil ${(Kasse.ownStays() / 100).toLocaleString('de-DE', { maximumFractionDigits: 0 })} €` : ''}</p>` : ''}
  ${r.length && g.n ? `<p class="warn">Noch ohne Unterkunft: ${g.t}</p>` : ''}
  <ul>${r.map((x, i) => `<li class="leg" data-leg="${x.id}">${i ? 'Weiterfahrt' : 'Ab Flughafen Maskat'}</li>${item(x, i + 1)}`).join('')}${r.length ? '<li class="leg" data-leg="end">Zurück zum Flughafen</li>' : ''}</ul>
  ${ideas.length ? `<h2>Ideen</h2><ul>${ideas.map(x => item(x)).join('')}</ul>` : ''}</div></div>`;
}
async function fillRoute(id) {
  try {
    const m = await makeMap($('#map')); if (!m) return; if (id !== drawId) return m.remove();
    map = m; const G = window.L, r = routeStays().filter(x => x.lat), pts = [AIRPORT, ...r, AIRPORT], nums = routeStays();
    G.marker([AIRPORT.lat, AIRPORT.lon], { icon: pin('M', 'air'), title: AIRPORT.name }).addTo(m).bindPopup(esc(AIRPORT.name));
    new Set(days().flatMap((_, i) => items(i).map(x => x.p))).forEach(q => { const p = place(q); if (p) G.marker([p.lat, p.lon], { icon: pin('', 'pl'), title: p.name }).addTo(m).bindPopup(`<a href="#guide/${p.id}">${esc(p.name)}</a>`); });
    stays().filter(x => x.lat).forEach(x => { const n = nums.findIndex(y => y.id === x.id); G.marker([x.lat, x.lon], { icon: pin(n < 0 ? '?' : n + 1, n < 0 ? 'idea' : ''), title: x.name, zIndexOffset: 500 }).addTo(m).bindPopup(`<b>${esc(x.name)}</b><br>${fmt(x.in)} bis ${fmt(x.out)}`); });
    const at = stays().filter(x => x.lat).map(x => [x.lat, x.lon]);
    if (at.length) m.fitBounds([[AIRPORT.lat, AIRPORT.lon], ...at], { padding: [36, 36], maxZoom: 11 });
    if (!r.length) return;
    const d = await drive(pts); if (id !== drawId) return;
    G.polyline(d.line, { color: '#F0654A', weight: 5, opacity: .85, dashArray: d.road ? null : '6 8' }).addTo(m);
    d.legs.forEach((l, i) => { const e = $(`[data-leg="${i < r.length ? r[i].id : 'end'}"]`); if (e) e.textContent += d.road ? `, ${l.km} km, ca. ${l.min > 59 ? `${Math.floor(l.min / 60)} Std. ` : ''}${l.min % 60} Min.` : `, ${l.km} km Luftlinie`; });
    const s = $('#sum'); if (s && d.road) s.append(`, ${d.legs.reduce((a, l) => a + l.km, 0)} km`);
  } catch { const e = $('#map'); if (e && id === drawId) e.innerHTML = '<p style="padding:24px">Die Karte lädt gerade nicht. Prüfe deine Verbindung. Eure Unterkünfte sind gespeichert.</p>'; }
}
async function staySheet(id) {
  const { a, b } = trip(), last = routeStays().at(-1), start = last && last.out < b ? last.out : a, s = id ? get(`trip/stays/${id}`) : { in: start, out: addDays(start, 1), status: 'route' };
  open(`<form data-f="stay" data-id="${id || ''}"><h2 style="margin-top:0">${id ? 'Unterkunft bearbeiten' : 'Unterkunft eintragen'}</h2>
  <label class="f">Link<input name="url" type="url" inputmode="url" placeholder="https://www.airbnb.de/rooms/..." value="${esc(s.url || '')}"></label>
  <label class="f">Name<input name="name" required maxlength="80" value="${esc(s.name || '')}"></label>
  <div class="two"><label class="f">Check-in<input type="date" name="in" required value="${esc(s.in)}"></label><label class="f">Check-out<input type="date" name="out" required value="${esc(s.out)}"></label></div>
  <div class="two"><label class="f">Gesamtpreis in €<input type="number" name="price" min="0" step="0.01" inputmode="decimal" value="${esc(s.price || '')}"></label><label class="f">Status<select name="status">${Object.entries(STATUS).map(([k, t]) => `<option value="${k}" ${s.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
  <label class="f" for="q">Wo liegt sie?</label><div class="inl"><input id="q" placeholder="z. B. Nizwa" enterkeyhint="search"><button type="button" class="btn sec" data-a="geo">Suchen</button></div><p class="small mute" id="qr" role="status" style="margin-top:6px">Ort suchen oder auf die Karte tippen. Airbnb zeigt vor der Buchung nur die ungefähre Lage.</p>
  <div class="map mini" id="mini"></div><input type="hidden" name="lat" value="${esc(s.lat || '')}"><input type="hidden" name="lon" value="${esc(s.lon || '')}">
  <label class="f">Notiz<input name="note" maxlength="200" value="${esc(s.note || '')}"></label>
  <label class="f">Bezahlt von<select name="paid"><option value="">Noch nicht bezahlt</option>${members().map(n => `<option ${n === s.paid ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>${Kasse.splitHtml(s, ['zeit', 'gleich', 'anteile', 'betrag'])}
  <div class="bar2">${id ? `<button type="button" class="txt del" data-a="delstay" data-id="${id}">Löschen</button>` : '<button type="button" class="txt" data-a="close">Abbrechen</button>'}<button class="btn">Speichern</button></div></form>`);
  Kasse.live($('form', sheet));
  try {
    const m = await makeMap($('#mini'), s.lat ? [s.lat, s.lon] : [22.9, 58.3], s.lat ? 11 : 6); if (!m) return;
    let k; const put = (lat, lon, z) => { $('[name=lat]', sheet).value = lat.toFixed(5); $('[name=lon]', sheet).value = lon.toFixed(5); if (k) k.setLatLng([lat, lon]); else k = window.L.marker([lat, lon], { icon: pin('') }).addTo(m); if (z) m.setView([lat, lon], z); };
    if (s.lat) put(+s.lat, +s.lon); m.on('click', e => { put(e.latlng.lat, e.latlng.lng); $('#qr').textContent = 'Markierung gesetzt.'; }); sheet._put = put; sheet._map = m; setTimeout(() => m.invalidateSize(), 60);
  } catch { $('#mini')?.remove(); }
}
async function geo() {
  const q = $('#q').value.trim(), o = $('#qr'); if (!q) return;
  const hit = [...WPLACES.map(w => ({ ...w, name: w.n })), ...D.places].find(p => p.name.toLowerCase().includes(q.toLowerCase()));
  if (hit) { sheet._put?.(hit.lat, hit.lon, 11); o.textContent = `${hit.name} gefunden. Tippe auf die Karte, um genauer zu werden.`; return; }
  o.textContent = 'Suche läuft';
  try { const r = await geocode(q); if (!r.length) o.textContent = 'Nichts gefunden. Tippe die Lage auf der Karte an.'; else { sheet._put?.(r[0].lat, r[0].lon, 11); o.textContent = `${r[0].name}${r[0].sub ? `, ${r[0].sub}` : ''} gefunden. Tippe auf die Karte, um genauer zu werden.`; } }
  catch { o.textContent = 'Die Suche klappt gerade nicht. Tippe die Lage auf der Karte an.'; }
}

/* ---------- Arabisch ---------- */
const offline = () => `${head('Arabisch', '', 'arabisch')}<div class="empty"><h3>Die Lektionen laden nicht</h3><p>Prüfe deine Verbindung und lade die Seite neu.</p></div>`;
const vRace = () => Object.keys(L.COURSE).length ? Race.board(tools()) : offline();
function vArabic() {
  if (!Object.keys(L.COURSE).length) return offline();
  return `${head('Themen', '#arabisch')}${L.hasVoice() ? '' : '<p class="small mute">Auf diesem Gerät ist keine arabische Stimme installiert. Auf dem iPhone findest du sie unter Einstellungen, Bedienungshilfen, Gesprochene Inhalte, Stimmen.</p>'}
  <ul class="rows weeks">${Array.from({ length: 18 }, (_, i) => { const k = i + 1, c = L.COURSE[k], o = L.isOpen(k), d = L.weekDone(k); if (!c) return ''; const b = `<span class="n">${k}</span><div><h3>${esc(c.title)}</h3><p class="small mute">${o ? `${d} von 20` : `Ab ${fmt(L.weekStart(k), { day: 'numeric', month: 'long' })}`}</p></div>`; return `<li class="${d >= 20 ? 'done' : o ? '' : 'lock'}">${o ? `<a href="#arabisch/${k}">${b}${icon('next')}</a>` : `<div>${b}</div>`}</li>`; }).join('')}</ul>
  <h2>Die Schrift</h2><p class="mute" style="margin-bottom:12px">28 Buchstaben, gelesen von rechts nach links.</p><div class="letters">${L.LETTERS.map(l => `<div><span class="ar" lang="ar">${esc(l.ar)}</span>${esc(l.name)}</div>`).join('')}</div>${betHtml()}`;
}
function vWeek(w) {
  const c = L.COURSE[w]; if (!c) return vArabic();
  if (!L.isOpen(w)) return `${head(`Thema ${w}`, '#arabisch/liste')}<div class="empty"><h3>${esc(c.title)}</h3><p>Dieses Thema öffnet am ${fmt(L.weekStart(w), { day: 'numeric', month: 'long' })}.</p><a class="btn sec" href="#arabisch">Zum aktuellen Thema</a></div>`;
  const n = L.weekDone(w);
  return `${head(`Thema ${w}: ${esc(c.title)}`, '#arabisch/liste')}<a class="btn wide" style="max-width:420px;margin-left:0" href="${n < 20 ? '#arabisch' : `#lernen/${w}`}">${n < 20 ? 'Auf der Karte weiterspielen' : 'Noch mal üben'}</a>
  <p class="small mute" style="margin-top:14px">Die Balken zeigen, wie sicher du bist. Ab vier Balken zählt das Wort für die Wette.</p>
  <ul class="rows vocab" style="margin-top:10px">${c.items.map(i => { const b = mine(`words/${i.id}/b`, 0); return `<li>${sayBtn(i.ar)}<div><span class="ar" lang="ar" dir="rtl" style="text-align:left">${esc(i.ar)}</span><span class="tr">${esc(i.tr)}</span><br>${esc(i.de)}</div><span class="boxes" role="img" aria-label="Stufe ${b} von 5">${[1, 2, 3, 4, 5].map(x => `<i class="${x <= b ? 'on' : ''}"></i>`).join('')}</span></li>`; }).join('')}</ul>`;
}

/* ---------- Liste ---------- */
function checks() {
  const a = trip().a, own = Object.entries(get('trip/checks', {})).map(([id, c]) => ({ id, ...c })).filter(c => c.scope !== 'ich' || c.by === me());
  return [...D.checklist, ...own].map(c => ({ ...c, done: c.scope === 'ich' ? mine(`checks/${c.id}`) : get(`trip/done/${c.id}`), date: a && c.dueDays != null ? addDays(a, -c.dueDays) : '' }));
}
function vList() {
  const l = checks(), s = l.filter(c => !ui.open || !c.done), cats = [...new Set(l.map(c => c.cat))], n = l.filter(c => c.done).length;
  return `${head('Checkliste', '', 'liste')}<div><progress style="width:100%" max="${l.length}" value="${n}" aria-label="Erledigt"></progress><p class="mute" style="margin:6px 0 12px">${n} von ${l.length} erledigt</p></div>
  <div class="chips"><button class="chip" data-a="open" data-v="1" aria-pressed="${ui.open}">Offen</button><button class="chip" data-a="open" data-v="" aria-pressed="${!ui.open}">Alle</button><button class="chip" data-a="addcheck">Punkt hinzufügen</button></div>
  ${s.length ? cats.map(k => { const x = s.filter(c => c.cat === k).sort((a, b) => a.date.localeCompare(b.date)); return x.length ? `<section><h2 style="margin-top:22px">${esc(k)}</h2><ul class="rows">${x.map(c => `<li><label class="ck"><input type="checkbox" data-c="check" data-id="${esc(c.id)}" data-scope="${c.scope}" ${c.done ? 'checked' : ''}><span><span class="x">${esc(c.text)}</span><small>${c.scope === 'ich' ? 'Jede Person selbst' : c.done ? `Für alle, erledigt von ${esc(c.done)}` : 'Einmal für alle'}</small></span><small class="${!c.done && c.date && c.date <= today() ? 'late' : ''}">${c.by ? `<button class="ib" data-a="delcheck" data-id="${esc(c.id)}" aria-label="Löschen">${icon('x', 's')}</button>` : c.date ? `bis ${fmt(c.date)}` : ''}</small></label></li>`).join('')}</ul></section>` : ''; }).join('') : '<div class="empty"><h3>Alles erledigt</h3><p>Ihr seid startklar. Über „Alle“ siehst du die ganze Liste.</p></div>'}`;
}

/* ---------- Radio ---------- */
function radioHtml() {
  const r = radio(), n = r.now, all = [...SONGS, ...LIVE], at = all.indexOf(n), x = 24 + at * 312 / (all.length - 1);
  const row = s => `<li><button class="row" data-a="tune" data-id="${s.id}" ${s === n ? 'aria-current="true"' : ''}>${icon(s === n && r.on ? 'sound' : s.live ? 'live' : 'note')}<div><h3>${esc(s.t)}${s.ar ? ` <span lang="ar" dir="rtl">${s.ar}</span>` : ''}</h3><p>${esc(s.who)}. ${esc(s.from)}</p></div></button></li>`;
  return `<div class="radio" data-radio><h2 style="margin-top:0">Radio Oman</h2><div class="tuner"><svg viewBox="0 0 360 58" aria-hidden="true">${Array.from({ length: 53 }, (_, i) => `<path d="M${24 + i * 6} ${i % 4 ? 30 : 22}V42" stroke="${i % 4 ? '#6A5FC0' : '#C9BFEA'}" stroke-width="1.500"/>`).join('')}<g class="needle" style="transform:translateX(${x}px)"><path d="M0 12V50" stroke="#F6C667" stroke-width="3" stroke-linecap="round"/><path d="M0 2l7 8-7 8-7-8z" fill="#F6C667"/></g></svg>
  <p class="r-t" role="status">${esc(n.t)}</p><p class="mute">${r.busy && r.on ? 'Wird geladen' : `${esc(n.who)}. ${esc(n.from)}`}</p>
  <div class="r-b"><button class="ib" data-a="rprev" aria-label="Zurück">${icon('skip', 'flip')}</button><button class="btn" data-a="music" aria-label="${r.on ? 'Anhalten' : 'Abspielen'}">${icon(r.on ? 'pause' : 'play')}</button><button class="ib" data-a="rnext" aria-label="Weiter">${icon('skip')}</button></div></div>
  <h3>Live aus Maskat</h3><ul class="rows">${LIVE.map(row).join('')}</ul><h3>Lieder</h3><p class="small mute">Laufen nacheinander. Bei jedem Öffnen der App beginnt ein anderes.</p><ul class="rows">${SONGS.map(row).join('')}</ul>
  <details><summary>Quellen der Lieder${icon('next')}</summary><ul>${SONGS.filter(s => s.page).map(s => `<li><a href="${esc(s.page)}" target="_blank" rel="noopener">${esc(s.t)}</a>, ${esc(s.who)}, ${s.lic[1] ? `<a href="${s.lic[1]}" target="_blank" rel="noopener">${s.lic[0]}</a>` : s.lic[0]}</li>`).join('')}</ul><p class="small mute">Alle über Wikimedia Commons.</p></details><div class="bar2"><span></span><button class="txt" data-a="close">Schließen</button></div></div>`;
}
onRadio(() => {
  const o = $('[data-radio]', sheet); if (!o) return; const a = document.activeElement, k = a?.dataset?.a, id = a?.dataset?.id, y = sheet.scrollTop, d = $('details', o).open, from = $('.needle', o).style.transform;
  o.outerHTML = radioHtml(); const n = $('.needle', sheet), to = n.style.transform; if (from !== to) { n.style.transform = from; n.getBoundingClientRect(); n.style.transform = to; }
  $('details', sheet).open = d; sheet.scrollTop = y; if (k) $(`[data-a=${k}]${id ? `[data-id="${id}"]` : ''}`, sheet)?.focus({ preventScroll: true });
});
const noSound = () => toast('Das lädt gerade nicht. Prüfe deine Verbindung oder wähl etwas anderes.');

/* ---------- Fenster ---------- */
function open(h) { sheet.innerHTML = h; sheet._put = null; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
function close() {
  if (location.hash.startsWith('#einladung') && sheet.open) history.replaceState(null, '', location.pathname + location.search + '#start'); sheet._map?.remove(); sheet._map = null; if (sheet.open) sheet.close(); sheet.innerHTML = ''; }
sheet.addEventListener('click', e => { if (e.target === sheet) close(); });
sheet.addEventListener('cancel', e => { e.preventDefault(); close(); });
function addSheet(i) {
  const l = [...D.places].sort((a, b) => hearts(b.id).length - hearts(a.id).length);
  open(`<h2 style="margin-top:0">Für Tag ${+i + 1}</h2><form data-f="own" data-day="${i}" class="inl"><input name="t" required maxlength="80" placeholder="Eigener Eintrag" aria-label="Eigener Eintrag"><button class="btn sec">Dazu</button></form><h3 style="margin:22px 0 8px">Aus dem Guide</h3><ul class="rows">${l.map(p => `<li><button class="row" data-a="pick" data-day="${i}" data-id="${p.id}">${icon(p.type)}<div><h3>${esc(p.name)}</h3><p>${esc(p.region)}, ${esc(p.duration)}${hearts(p.id).length ? `, Herz von ${esc(hearts(p.id).join(', '))}` : ''}</p></div></button></li>`).join('')}</ul>`);
}
const plan = (i, x) => set(`trip/plan/${i}/${uid()}`, { o: Date.now(), by: me(), ...x });

/* ---------- Ablauf ---------- */
function draw(keep) {
  const id = ++drawId, y = scrollY; map?.remove(); map = null; clearInterval(tick);
  const [tab, sub] = (location.hash.slice(1) || 'start').split('/');
  const ready = me() && mine('flight/at') && trip().a && trip().b;
  nav.hidden = !ready; document.body.classList.toggle('racing', !!ready && tab === 'arabisch' && !sub); document.body.classList.toggle('learning', !ready || tab === 'lernen');
  if (!ready) { app.innerHTML = vSetup(); return; }
  nav.innerHTML = TABS.map(([k, t]) => `<a href="#${k}" ${k === tab || (tab === 'lernen' && k === 'arabisch') ? 'aria-current="page"' : ''}>${icon(k)}${t}</a>`).join('');
  if (tab === 'lernen') {
    const [w, part] = String(sub).split('-').map(Number), ok = part == null || (part >= 0 && part < 4 && (part + (w - 1) * 4) <= Race.field(me())); if (!ok) { location.hash = 'arabisch'; return; } if (sub !== 'wiederholen' && !(L.COURSE[w] && L.isOpen(w))) { location.hash = 'arabisch'; return; }
    L.startLesson(app, sub === 'wiederholen' ? { review: true } : { week: w, part }, () => { location.hash = 'arabisch'; }); scrollTo(0, 0); return;
  }
  if (tab === 'guide') { const p = sub && place(sub); app.innerHTML = p ? vPlace(p) : sub === 'infos' ? vInfo() : vGuide(); if (p) fillPlace(p, id); }
  else if (tab === 'reise') { app.innerHTML = sub === 'route' ? vRoute() : sub === 'kasse' ? vKasse() : vDays(); sub === 'route' ? fillRoute(id) : sub !== 'kasse' && fillDays(id); }
  else if (tab === 'arabisch') { if (sub === 'wiederholen') { location.replace('#lernen/wiederholen'); return; } app.innerHTML = sub === 'liste' ? vArabic() : sub ? vWeek(+sub) : vRace(); if (!sub) { if (keep !== true) { Race.show(me()); Race.arrive(toast); app.focus({ preventScroll: true }); return; } } }
  else if (tab === 'liste') app.innerHTML = vList();
  else { app.innerHTML = vStart(); fillStart(id); tick = setInterval(() => { const c = countText(), n = $('.d-num'); if (!n) return; n.textContent = c.big; $('.d-unit').textContent = c.unit; $('.d-ar').textContent = c.sub; }, 2e4); }
  if (keep === true) scrollTo(0, y); else { scrollTo(0, 0); app.focus({ preventScroll: true }); }
}
const A = {
  iam: b => { set('local/me', b.dataset.n, true); location.hash = 'start'; draw(); },
  settings: () => open(settingsHtml()),
  goto: b => Race.show(b.dataset.n, true), tile: b => toast(Race.tileInfo(+b.dataset.i)),
  radio: () => open(radioHtml()),
  music: async () => { if (!await music(!playing())) noSound(); }, tune: async b => { if (!await tune(b.dataset.id)) noSound(); },
  rnext: async () => { if (!await step(1)) noSound(); }, rprev: async () => { if (!await step(-1)) noSound(); },
  cost: b => { open(Kasse.costForm(b.dataset.id)); const f = $('form', sheet); Kasse.live(f); if (!b.dataset.id) f.amt.focus(); },
  settle: b => open(Kasse.settleForm(b.dataset)),
  delcost: b => { if (confirm('Diesen Eintrag für alle löschen?')) { close(); set(`trip/costs/${b.dataset.id}`, undefined); toast('Eintrag gelöscht'); } },
  csv: () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([Kasse.csv()], { type: 'text/csv' })), download: `oman-kasse-${today()}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3); },
  invite: async () => { const u = Sync.inviteLink(); try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'Oman 2027', text: 'Plan mit uns die Oman-Reise', url: u }); else { await navigator.clipboard.writeText(u); toast('Link kopiert'); } } catch (e) { if (e.name !== 'AbortError') prompt('Diesen Link kopieren:', u); } },
  home: () => {
    // Der Code steht kurz in der Adresse, damit das Homescreen-Symbol die Gruppe kennt.
    if (Sync.group()) history.replaceState(null, '', `${location.pathname}${location.search}#einladung/${Sync.group()}`);
    open(`<h2 style="margin-top:0">Auf den Homescreen</h2><ol class="steps"><li>Tipp in Safari auf das Teilen-Symbol, das Quadrat mit dem Pfeil nach oben.</li><li>Wähl „Zum Home-Bildschirm“ und dann „Hinzufügen“.</li><li>Öffne Oman über das neue Symbol und tipp deinen Namen an.</li></ol><p class="small mute">Mach das jetzt, solange dieses Fenster offen ist.${Sync.group() ? ' So ist eure Gruppe gleich verbunden.' : ''}</p><div class="bar2"><span></span><button class="btn" data-a="homedone">Fertig</button></div>`);
  },
  homedone: () => { close(); },
  switch: () => { close(); set('local/me', undefined); },
  backup: () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([exportAll()], { type: 'application/json' })), download: `oman-2027-${today()}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3); },
  restore: () => $('#file').click(),
  close, geo, filter: b => { ui[b.dataset.k] = ui[b.dataset.k] === b.dataset.v ? '' : b.dataset.v; draw(true); },
  loved: () => { ui.loved = !ui.loved; draw(true); }, nofilter: () => { Object.assign(ui, { region: '', type: '', loved: false }); draw(); },
  heart: b => { const p = `trip/hearts/${b.dataset.id}/${me()}`; set(p, get(p) ? undefined : 1); },
  toplan: b => open(`<h2 style="margin-top:0">An welchem Tag?</h2><ul class="rows">${days().map((d, i) => `<li><button class="row" data-a="pick" data-day="${i}" data-id="${b.dataset.id}"><div><h3>Tag ${i + 1}</h3><p>${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}</p></div></button></li>`).join('')}</ul>`),
  pick: b => { close(); plan(b.dataset.day, { p: b.dataset.id }); cheer(`${place(b.dataset.id).name} steht an Tag ${+b.dataset.day + 1}`); },
  add: b => addSheet(b.dataset.day), unplan: b => set(`trip/plan/${b.dataset.day}/${b.dataset.id}`, undefined),
  clearplan: () => { if (confirm('Alle Einträge aus dem Tagesplan entfernen? Unterkünfte bleiben.')) set('trip/plan', undefined); },
  route: b => {
    const r = D.routes.find(x => x.id === b.dataset.id), n = days().length, p = {};
    r.stops.forEach(s => { if (s.day > n) return; const l = [...(s.note ? [{ t: `${s.base}: ${s.note}` }] : []), ...s.places.map(q => ({ p: q }))]; p[s.day - 1] = Object.fromEntries(l.map((x, o) => [uid(), { o, ...x }])); });
    set('trip/plan', p); cheer(r.days > n ? `Eure Reise hat ${n} Tage. Die Route ist gekürzt.` : 'Eure Route steht, für alle vier');
  },
  stay: b => staySheet(b.dataset.id), delstay: b => { if (confirm('Diese Unterkunft löschen?')) { close(); set(`trip/stays/${b.dataset.id}`, undefined); } },
  open: b => { ui.open = !!b.dataset.v; draw(true); }, delcheck: b => set(`trip/checks/${b.dataset.id}`, undefined),
  addcheck: () => open(`<form data-f="check"><h2 style="margin-top:0">Punkt hinzufügen</h2><label class="f">Was fehlt?<input name="text" required maxlength="120"></label><label class="f">Kategorie<select name="cat">${[...new Set(D.checklist.map(c => c.cat))].map(c => `<option>${esc(c)}</option>`).join('')}</select></label><label class="f">Für wen?<select name="scope"><option value="gruppe">Einmal für alle</option><option value="ich">Nur für mich</option></select></label><div class="bar2"><button type="button" class="txt" data-a="close">Abbrechen</button><button class="btn">Hinzufügen</button></div></form>`)
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say],[data-l],[data-a]'); if (!b) return;
  if (b.dataset.say) return L.say(b.dataset.say); if (b.dataset.l) return L.lessonClick(b);
  if (b.closest('label')) e.preventDefault(); A[b.dataset.a]?.(b);
});
document.addEventListener('change', e => {
  const t = e.target, c = t.dataset.c;
  if (c === 'wplace') set('local/wplace', t.value);
  if (c === 'check' && t.checked) cheer(checks().find(x => x.id === t.dataset.id)?.text.split(':')[0]);
  if (c === 'check') t.dataset.scope === 'ich' ? setMine(`checks/${t.dataset.id}`, t.checked || undefined) : set(`trip/done/${t.dataset.id}`, t.checked ? me() : undefined);
  if (c === 'move' && t.value) { const f = `trip/plan/${t.dataset.day}/${t.dataset.id}`, x = get(f); set(f, undefined, true); set(`trip/plan/${t.value}/${t.dataset.id}`, { ...x, o: Date.now() }); toast(`Verschoben auf Tag ${+t.value + 1}`); }
  if (t.id === 'file' && t.files[0]) restore(t.files[0]);
  if (t.name === 'url' && t.form?.dataset.f === 'stay') { // Datum steht oft im Link
    try { const u = new URL(t.value), q = u.searchParams, i = q.get('check_in') || q.get('checkin'), o = q.get('check_out') || q.get('checkout'), ok = /^\d{4}-\d\d-\d\d$/; if (ok.test(i) && ok.test(o)) { t.form.in.value = i; t.form.out.value = o; toast('Daten aus dem Link übernommen'); } } catch {}
  }
});
document.addEventListener('input', e => { const f = e.target.form; if (f?.dataset.f === 'cost' || f?.dataset.f === 'stay') Kasse.live(f); });
document.addEventListener('keydown', e => { if (e.target.id === 'q' && e.key === 'Enter') { e.preventDefault(); geo(); } });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f));
  const bad = (n, m) => { f[n].setCustomValidity(m); f[n].reportValidity(); f[n].addEventListener('input', () => f[n].setCustomValidity(''), { once: true }); };
  if (f.dataset.f === 'join') {
    invited(v.link.trim().split('einladung/').pop()).then(() => draw());
  } else if (f.dataset.f === 'stay') {
    if (v.out <= v.in) return bad('out', 'Der Check-out muss nach dem Check-in liegen.');
    if (v.url && !safeUrl(v.url)) return bad('url', 'Bitte einen vollständigen Link mit https:// einfügen.');
    const r = Kasse.read(f); if (+v.price > 0 && r.err) { $('[data-sp]', f).scrollIntoView({ block: 'center' }); return toast(r.err); }
    const s = { ...(+v.price > 0 ? { paid: v.paid, ...Kasse.split(r) } : {}), url: v.url, name: v.name.trim(), in: v.in, out: v.out, price: v.price, status: v.status, note: v.note, by: f.dataset.id ? get(`trip/stays/${f.dataset.id}/by`, me()) : me() };
    if (v.lat) { s.lat = +v.lat; s.lon = +v.lon; } const id = f.dataset.id || uid(); close(); set(`trip/stays/${id}`, s); cheer(`${s.name} ist für alle gespeichert`);
  } else if (f.dataset.f === 'cost' || f.dataset.f === 'settle') {
    const pay = f.dataset.f === 'settle', r = pay ? Kasse.settle(f) : Kasse.cost(f); if (r.bad) return bad(...r.bad);
    if (r.split) { $('[data-sp]', f).scrollIntoView({ block: 'center' }); return toast(r.split); }
    close(); set(`trip/costs/${r.id}`, r.x); if (location.hash !== '#reise/kasse') location.hash = 'reise/kasse'; pay ? cheer('Schulden beglichen') : toast(`${r.x.t} ist für alle eingetragen`);
  } else if (f.dataset.f === 'own') { close(); plan(f.dataset.day, { t: v.t.trim() }); cheer(`${v.t.trim()} steht an Tag ${+f.dataset.day + 1}`); }
  else if (f.dataset.f === 'check') { close(); set(`trip/checks/${uid()}`, { text: v.text.trim(), cat: v.cat, scope: v.scope, by: me() }); }
});
addEventListener('hashchange', async () => { close(); if (location.hash.startsWith('#einladung')) await invited(); draw(); });
async function restore(file) {
  try {
    const d = JSON.parse(await file.text()); if (!d.trip?.start || !d.people) throw 0;
    if (!confirm('Aktuelle Daten durch diese Sicherung ersetzen?')) return;
    set('trip', d.trip, true); Object.entries(d.people).forEach(([k, x]) => set(`people/${k}`, x, true)); if (d.me) set('local/me', d.me, true); close(); draw(); toast('Sicherung geladen');
  } catch { toast('Diese Datei ist keine Sicherung der App.'); }
}
async function invited(code) {
  if (!code) { const h = location.hash.slice(1).split('/'); if (h[0] !== 'einladung') return; code = h[1]; history.replaceState(null, '', location.pathname + location.search + '#start'); }
  if (code === Sync.group()) { Sync.run(); fromSheet(); return; }
  if (!Sync.available || !Sync.validCode(code)) return toast('Dieser Einladungslink funktioniert nicht.');
  if (trip().a && !confirm('Dieser Gruppe beitreten? Dein bisheriger Plan auf diesem Gerät wird durch den gemeinsamen ersetzt. Deine Vokabeln bleiben.')) return;
  close(); app.innerHTML = '<p class="lead" role="status" style="padding-top:30vh;text-align:center">Eure Reise wird geladen</p>';
  const r = await Sync.join(code); if (r === true) fromSheet();
  else toast(r === 'code' ? 'Der Gruppencode stimmt nicht.' : 'Keine Verbindung. Die Daten kommen, sobald du online bist.');
}
// Inhalte aus dem Sheet ergänzen oder überschreiben die Dateien aus dem Repository.
async function fromSheet() {
  const c = await Sync.contents(); if (!c) return;
  const num = x => x === '' || isNaN(+x) ? undefined : +x, yes = x => x === true || /^(ja|true|wahr|x)$/i.test(x), txt = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '').map(([k, v]) => [k, typeof v === 'number' || typeof v === 'boolean' ? v : String(v)]));
  const merge = (n, rows, fix) => { const old = new Map(D[n].map(x => [x.id, x])); const l = rows.map(r => ({ ...old.get(String(r.id)), ...fix(txt(r)) })).filter(Boolean); if (l.length) D[n] = l; };
  if (c.orte) merge('places', c.orte, r => ({ ...r, lat: num(r.lat), lon: num(r.lon), fourwd: yes(r.fourwd), sources: String(r.sources || '').split(/\s+/).filter(Boolean) }));
  if (c.checkliste) merge('checklist', c.checkliste, r => ({ ...r, dueDays: num(r.dueDays) ?? null, scope: r.scope === 'gruppe' ? 'gruppe' : 'ich' }));
  if (c.vokabeln) L.override(c.vokabeln.map(txt));
  if (!location.hash.startsWith('#lernen') && me() && !sheet.open) draw(true);
}
function winner() {
  const at = firstFlight(); if (!at || Date.now() < new Date(at) || get('trip/winner') || (Sync.group() && !Sync.isLive())) return;
  const s = L.standing(); if (!s[0]?.sure) return;
  set('trip/winner', { n: s.filter(x => x.sure === s[0].sure && x.xp === s[0].xp).map(x => x.n).join(' und '), sure: s[0].sure }, true);
}
// Eine laufende Lektion nie durch fremde Änderungen unterbrechen.
onChange(() => { if (!location.hash.startsWith('#lernen')) draw(true); });
Sync.onStatus(v => { if (v) winner(); const e = $('#saved'); if (e) e.outerHTML = savedHtml(); });
L.whenDone(t => cheer(t)); L.whenSpeaking(duck);
// Bei jedem Öffnen, auch wenn das iPhone die Seite nur aus dem Hintergrund holt
let away = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) away = Date.now(); else if (away && Date.now() - away > 6e5 && !sheet.open && !location.hash.startsWith('#lernen')) gate(me()); });
gate(me());
const j = n => fetch(`data/${n}.json`).then(r => r.json()).then(x => D[n] = x).catch(() => {});
await Promise.all([...Object.keys(D).map(j), L.loadCourse()]);
if (location.hash.startsWith('#einladung')) await invited(); else if (Sync.group()) { Sync.run(); fromSheet(); }
winner(); draw(); Kasse.loadRate();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
