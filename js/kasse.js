// Die gemeinsame Kasse: Ausgaben eintragen, aufteilen, Gesamtkosten sehen und ausgleichen.
import { get, set, me, members } from './store.js';
import { esc, icon, fmt, today, uid, diff } from './util.js';
import { color } from './race.js';
import * as M from './money.js';

const CATS = { unterkunft: ['Unterkünfte', 'bed'], auto: ['Mietwagen', 'car'], sprit: ['Tanken und Fahren', 'fuel'], essen: ['Essen und Trinken', 'essen'], tour: ['Ausflüge und Eintritt', 'ticket'], flug: ['Flüge', 'plane'], kauf: ['Einkäufe', 'bag'], rest: ['Sonstiges', 'coin'] };
const MODES = { gleich: 'Gleich', zeit: 'Nach Tagen', anteile: 'Anteile', betrag: 'Beträge' };
const RATE = 2.42; // Euro je Rial, Stand Dezember 2026, falls kein aktueller Kurs da ist
const { eur } = M, list = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} und ${a.at(-1)}` : a[0] || '';
const dot = n => `<i class="pdot" style="background:${color(n)}"></i>`;
const you = (n, big) => n === me() ? big ? 'Du' : 'dir' : esc(n);
const dec = (c, d = 2) => (c / 10 ** d).toFixed(d).replace('.', ',');

export async function loadRate() {
  const r = get('local/rate'); if (r && Date.now() - r.at < 432e5) return;
  try { const j = await (await fetch('https://open.er-api.com/v6/latest/OMR')).json(); if (j.rates?.EUR > 0) set('local/rate', { v: j.rates.EUR, at: Date.now() }, true); } catch {}
}
export function summary() {
  const n = M.balances()[me()]?.net || 0, l = M.spends(M.entries());
  return { total: l.reduce((a, x) => a + x.c, 0), text: !l.length ? 'Noch keine Ausgaben' : n > 0 ? `Du bekommst ${eur(n)}` : n < 0 ? `Du schuldest ${eur(-n)}` : 'Bei dir ist alles ausgeglichen', n };
}
export const ownStays = () => M.entries().filter(x => x.stay).reduce((a, x) => a + (M.divide(x)[me()] || 0), 0);

function row(x) {
  const pay = x.cat === 'zahlung', s = pay ? {} : M.divide(x), mine = s[me()] || 0, who = Object.keys(s);
  const open = !pay && !x.paid, get_ = x.paid === me() ? x.c - mine : -mine;
  const sub = pay ? '' : `${open ? 'Noch nicht bezahlt' : `${x.paid === me() ? 'Du hast' : `${esc(x.paid)} hat`} ${eur(x.c)} bezahlt`}, für ${who.length === members().length ? 'alle' : esc(list(who))}`;
  const right = pay ? '' : open ? `<small>dein Anteil</small>${eur(mine)}` : x.paid === me() && get_ ? `<small>du bekommst</small><b class="plus">${eur(get_)}</b>` : x.paid === me() ? '<small>nur für dich</small>' : mine ? `<small>du schuldest</small><b class="minus">${eur(mine)}</b>` : '<small>nicht beteiligt</small>';
  return `<li><button class="row cost" data-a="${x.stay ? 'stay' : pay ? 'settle' : 'cost'}" data-id="${x.id}">${icon(pay ? 'swap' : CATS[x.cat]?.[1] || 'coin')}<div><h3>${pay ? `${you(x.paid, 1)} ${x.paid === me() ? 'hast' : 'hat'} ${you(x.to)} ${eur(x.c)} gegeben` : esc(x.t)}</h3><p>${fmt(x.d)}${sub ? `. ${sub}` : ''}${x.cur === 'OMR' ? ` (${dec(x.amt, 3)} OMR)` : ''}</p></div><span class="amt">${right}</span></button></li>`;
}
export function view() {
  const l = M.entries(), sp = M.spends(l), b = M.balances(l), d = M.debts(b), my = b[me()], total = sp.reduce((a, x) => a + x.c, 0), open = sp.filter(x => !x.paid).reduce((a, x) => a + x.c, 0);
  const add = `<div class="kadd"><button class="btn" data-a="cost">${icon('plus')}Ausgabe</button><button class="btn sec" data-a="stay">${icon('bed')}Unterkunft</button></div>`;
  if (!l.length) return `${add}<div class="empty"><h3>Eure gemeinsame Kasse</h3><p>Tragt ein, wer was bezahlt hat und für wen. Die Kasse rechnet aus, wer am Ende wem etwas gibt. Unterkünfte mit Preis kommen von selbst dazu.</p></div>`;
  const cats = Object.keys(CATS).map(k => [k, sp.filter(x => (CATS[x.cat] ? x.cat : 'rest') === k).reduce((a, x) => a + x.c, 0)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  return `<section class="saldo"><p>${my.net > 0 ? 'Du bekommst noch' : my.net < 0 ? 'Du schuldest noch' : 'Bei dir ist alles ausgeglichen'}</p>${my.net ? `<strong class="${my.net > 0 ? 'plus' : 'minus'}">${eur(Math.abs(my.net))}</strong>` : ''}
    ${d.length ? `<ul>${d.map(x => `<li>${dot(x.a)}<span>${you(x.a, 1)} ${x.a === me() ? 'gibst' : 'gibt'} ${you(x.b)} <b>${eur(x.c)}</b></span><button class="txt" data-a="settle" data-from="${esc(x.a)}" data-to="${esc(x.b)}" data-c="${x.c}">Begleichen</button></li>`).join('')}</ul>` : ''}</section>${add}
  <h2>Die Reise kostet bisher ${eur(total)}</h2><dl class="kfacts"><div><dt>Schon bezahlt</dt><dd>${eur(total - open)}</dd></div><div><dt>Noch offen</dt><dd>${eur(open)}</dd></div><div><dt>Dein Anteil</dt><dd>${eur(my.own)}</dd></div></dl>
  <ul class="kcats">${cats.map(([k, c]) => `<li>${icon(CATS[k][1])}<span>${CATS[k][0]}</span><b>${eur(c)}</b><span class="bar"><i style="width:${c / cats[0][1] * 100}%"></i></span></li>`).join('')}</ul>
  <h2>Pro Person</h2><table class="kper"><thead><tr><th scope="col">Name</th><th scope="col">Bezahlt</th><th scope="col">Anteil</th><th scope="col">Stand</th></tr></thead><tbody>${members().map(n => `<tr><th scope="row">${dot(n)}${esc(n)}</th><td>${eur(b[n].paid)}</td><td>${eur(b[n].own)}</td><td class="${b[n].net > 0 ? 'plus' : b[n].net < 0 ? 'minus' : ''}">${b[n].net > 0 ? '+' : ''}${eur(b[n].net)}</td></tr>`).join('')}</tbody></table>
  <h2>Alle Einträge</h2><ul class="rows">${l.map(row).join('')}</ul><p style="margin-top:14px"><button class="txt" data-a="csv">Als Tabelle speichern</button></p>`;
}

/* ---------- Formulare ---------- */
const payer = (v, label = 'Bezahlt von') => `<label class="f">${label}<select name="paid"><option value="">Noch nicht bezahlt</option>${members().map(n => `<option ${n === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
export function splitHtml(x, modes = Object.keys(MODES)) {
  const m = members(), on = n => !x.for?.length || x.for.includes(n), mode = x.mode || modes[0];
  return `<fieldset class="split"><legend>Aufteilen</legend><div class="modes">${modes.map(k => `<label><input type="radio" name="mode" value="${k}" ${k === mode ? 'checked' : ''}><span>${MODES[k]}</span></label>`).join('')}</div>
  <ul>${m.map((n, i) => `<li><label class="ck"><input type="checkbox" name="w${i}" ${on(n) ? 'checked' : ''}><span>${dot(n)}${esc(n)}</span></label><input name="v${i}" inputmode="decimal" autocomplete="off" aria-label="Wert für ${esc(n)}" value="${x.v?.[n] == null ? '' : x.mode === 'betrag' ? dec(x.v[n]) : String(x.v[n]).replace('.', ',')}"><output data-o="${i}"></output></li>`).join('')}</ul><p class="small" data-sp role="status"></p></fieldset>`;
}
// Liest das Formular, rechnet sofort mit und sagt, was noch fehlt.
export function read(f) {
  const stay = f.dataset.f === 'stay', v = n => f.elements[n]?.value ?? '', cur = v('cur') || 'EUR', raw = M.num(stay ? v('price') : v('amt'), cur), rate = cur === 'OMR' ? M.num(v('rate'), 'OMR') : 1;
  const c = Math.round(raw * rate * 100) || 0, m = members(), mode = v('mode') || 'gleich', who = m.filter((_, i) => f.elements[`w${i}`].checked), val = {}; let err = '';
  if (mode === 'betrag' || mode === 'anteile') who.forEach(n => { const s = v(`v${m.indexOf(n)}`), z = s === '' ? (mode === 'anteile' ? 1 : 0) : M.num(s, mode === 'anteile' ? 'OMR' : 'EUR'); if (isNaN(z)) err = `Der Wert bei ${n} ist keine Zahl.`; val[n] = mode === 'betrag' ? Math.round((z || 0) * 100) : z || 0; });
  const x = { c, cat: stay ? 'unterkunft' : v('cat'), mode, for: who, v: val, d: stay ? v('in') : v('d'), d2: stay ? v('out') : v('d2') };
  const sum = Object.values(val).reduce((a, b) => a + b, 0);
  if (!who.length) err = 'Wähl mindestens eine Person aus.';
  else if (!err && mode === 'betrag' && sum !== c) err = sum < c ? `Noch ${eur(c - sum)} zu verteilen.` : `${eur(sum - c)} zu viel verteilt.`;
  else if (!err && mode === 'anteile' && !sum) err = 'Mindestens ein Anteil muss größer als null sein.';
  return { x, cur, raw, rate, err, shares: who.length && c ? M.divide(x) : {} };
}
export function live(f) {
  const r = read(f), m = members(), need = r.x.mode === 'betrag' || r.x.mode === 'anteile', car = r.x.cat === 'auto', z = f.querySelector('[data-zeit]');
  if (z) { z.hidden = !car; const o = f.querySelector('[name=mode][value=zeit]'); o.closest('label').hidden = !car; if (!car && o.checked) { f.querySelector('[name=mode][value=gleich]').checked = true; return live(f); } f.querySelector('[data-dl]').textContent = car ? 'Abholung' : 'Datum'; }
  const rf = f.querySelector('[data-rate]'); if (rf) { rf.hidden = r.cur !== 'OMR'; rf.querySelector('p').textContent = r.raw > 0 && r.rate > 0 ? `Das sind ${eur(r.x.c)}.` : ''; }
  m.forEach((n, i) => { const on = r.x.for.includes(n), vi = f.elements[`v${i}`]; vi.hidden = !need || !on; vi.placeholder = r.x.mode === 'anteile' ? '1' : '0,00'; f.querySelector(`[data-o="${i}"]`).textContent = on ? r.x.mode === 'betrag' ? '€' : r.x.c ? eur(r.shares[n] || 0) : '' : 'nicht dabei'; });
  const p = f.querySelector('[data-sp]'), k = r.x.mode === 'zeit' && r.x.d && r.x.d2 ? 'Jeder Tag geht nur an die, die dann schon im Land sind.' : r.x.mode === 'anteile' ? 'Zum Beispiel 2 für jemanden, der doppelt so viel trägt.' : '';
  p.textContent = r.err && (r.x.c || !r.x.for.length) ? r.err : k; p.classList.toggle('late', !!r.err && !!r.x.c);
}
export function costForm(id) {
  const x = id ? get(`trip/costs/${id}`) : { cat: 'essen', d: today(), paid: me(), cur: today() >= (get('trip/start') || '9') ? 'OMR' : 'EUR' }; if (!x) return '';
  const rate = x.rate || get('local/rate/v', RATE);
  return `<form data-f="cost" data-id="${id || ''}"><h2 style="margin-top:0">${id ? 'Ausgabe bearbeiten' : 'Ausgabe eintragen'}</h2>
  <div class="two amtrow"><label class="f">Betrag<input name="amt" required inputmode="decimal" autocomplete="off" placeholder="0,00" value="${x.amt == null ? '' : dec(x.amt, x.cur === 'OMR' ? 3 : 2)}"></label><label class="f">Währung<select name="cur"><option value="EUR">Euro</option><option value="OMR" ${x.cur === 'OMR' ? 'selected' : ''}>Rial (OMR)</option></select></label></div>
  <div data-rate><label class="f">Kurs, Euro für 1 Rial<input name="rate" inputmode="decimal" value="${(+rate).toFixed(4).replace('.', ',')}"></label><p class="small mute" style="margin-top:4px"></p></div>
  <label class="f">Wofür?<input name="t" required maxlength="80" placeholder="z. B. Abendessen in Nizwa" value="${esc(x.t || '')}"></label>
  <div class="two"><label class="f">Kategorie<select name="cat">${Object.entries(CATS).filter(([k]) => k !== 'unterkunft').map(([k, t]) => `<option value="${k}" ${k === x.cat ? 'selected' : ''}>${t[0]}</option>`).join('')}</select></label>${payer(x.paid)}</div>
  <div class="two"><label class="f"><span data-dl>Datum</span><input type="date" name="d" required value="${esc(x.d)}"></label><label class="f" data-zeit>Rückgabe<input type="date" name="d2" value="${esc(x.d2 || '')}"></label></div>
  ${splitHtml(x, ['gleich', 'zeit', 'anteile', 'betrag'])}
  <div class="bar2">${id ? `<button type="button" class="txt del" data-a="delcost" data-id="${id}">Löschen</button>` : '<button type="button" class="txt" data-a="close">Abbrechen</button>'}<button class="btn">Speichern</button></div></form>`;
}
export function settleForm(b) {
  const id = b.id, x = id ? get(`trip/costs/${id}`) : { paid: b.from, to: b.to, c: +b.c, d: today() }; if (!x) return '';
  const sel = (n, v, t) => `<label class="f">${t}<select name="${n}">${members().map(m => `<option ${m === v ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>`;
  return `<form data-f="settle" data-id="${id || ''}"><h2 style="margin-top:0">Schulden begleichen</h2><p class="mute">Das Geld gebt ihr euch selbst, bar oder per Überweisung. Hier haltet ihr nur fest, dass es erledigt ist.</p>
  <div class="two">${sel('paid', x.paid, 'Wer hat gezahlt?')}${sel('to', x.to, 'An wen?')}</div><div class="two"><label class="f">Betrag in €<input name="amt" required inputmode="decimal" autocomplete="off" value="${dec(x.c)}"></label><label class="f">Datum<input type="date" name="d" required value="${esc(x.d)}"></label></div>
  <div class="bar2">${id ? `<button type="button" class="txt del" data-a="delcost" data-id="${id}">Löschen</button>` : '<button type="button" class="txt" data-a="close">Abbrechen</button>'}<button class="btn">Ist bezahlt</button></div></form>`;
}
// Gibt das Feld mit dem Fehler zurück oder den fertigen Eintrag.
export function cost(f) {
  const r = read(f), v = Object.fromEntries(new FormData(f)), id = f.dataset.id || uid(), old = f.dataset.id ? get(`trip/costs/${id}`) : null;
  if (!(r.raw > 0) || r.raw > 1e6) return { bad: ['amt', 'Bitte einen Betrag wie 12,50 eingeben.'] };
  if (r.cur === 'OMR' && !(r.rate > 0)) return { bad: ['rate', 'Bitte den Kurs als Zahl eingeben.'] };
  if (!r.x.c) return { bad: ['amt', 'Der Betrag ist zu klein.'] };
  const car = v.cat === 'auto'; if (car && v.d2 && v.d2 < v.d) return { bad: ['d2', 'Die Rückgabe muss nach der Abholung liegen.'] };
  if (r.x.mode === 'zeit' && !v.d2) return { bad: ['d2', 'Für das Aufteilen nach Tagen fehlt die Rückgabe.'] };
  if (r.err) return { split: r.err };
  return { id, x: { t: v.t.trim(), cat: v.cat, amt: Math.round(r.raw * (r.cur === 'OMR' ? 1e3 : 100)), cur: r.cur, ...(r.cur === 'OMR' ? { rate: r.rate } : {}), c: r.x.c, paid: v.paid, d: v.d, ...(car && v.d2 ? { d2: v.d2 } : {}), ...split(r), by: old?.by || me(), o: old?.o || Date.now() } };
}
// Sind alle dabei, bleibt die Liste trotzdem stehen, damit sich alte Einträge nie von selbst ändern.
export const split = r => ({ mode: r.x.mode, for: r.x.for, ...(Object.keys(r.x.v).length ? { v: r.x.v } : {}) });
export function settle(f) {
  const v = Object.fromEntries(new FormData(f)), c = Math.round(M.num(v.amt) * 100); if (!(c > 0)) return { bad: ['amt', 'Bitte einen Betrag wie 12,50 eingeben.'] };
  if (v.paid === v.to) return { bad: ['to', 'Bitte zwei verschiedene Personen wählen.'] };
  const old = f.dataset.id ? get(`trip/costs/${f.dataset.id}`) : null;
  return { id: f.dataset.id || uid(), x: { cat: 'zahlung', paid: v.paid, to: v.to, c, d: v.d, by: old?.by || me(), o: old?.o || Date.now() } };
}
export function csv() {
  const q = s => { s = String(s ?? ''); if (/^[=+\-@]/.test(s) && !/^-?[\d,]+$/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; }, m = members();
  return '﻿' + [['Datum', 'Wofür', 'Kategorie', 'Betrag €', 'Bezahlt von', ...m.map(n => `Anteil ${n}`)], ...M.entries().map(x => { const s = x.cat === 'zahlung' ? {} : M.divide(x); return [x.d, x.cat === 'zahlung' ? `Ausgleich an ${x.to}` : x.t, x.cat === 'zahlung' ? 'Ausgleich' : CATS[x.cat]?.[0], dec(x.c), x.paid || 'offen', ...m.map(n => dec(s[n] || 0))]; })].map(r => r.map(q).join(';')).join('\r\n');
}
