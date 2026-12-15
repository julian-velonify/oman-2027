/**
 * Oman 2027: verbindet die Webseite mit diesem Google Sheet.
 * Einrichtung: Funktion "einrichten" einmal ausführen, dann als Web-App bereitstellen
 * (Ausführen als: Ich, Zugriff: Jeder). Der Gruppencode steht danach im Tab "Start".
 */
var NAMEN = []; // optional, z. B. ['Anna', 'Ben']. Sonst im Tab "Start" eintragen.
var INHALT = { orte: 'Orte', vokabeln: 'Vokabeln', checkliste: 'Checkliste' };

function tab_(n, kopf) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName(n);
  if (!s) { s = ss.insertSheet(n); if (kopf) s.getRange(1, 1, 1, kopf.length).setValues([kopf]).setFontWeight('bold'); s.setFrozenRows(1); }
  return s;
}
function einrichten() {
  var p = PropertiesService.getScriptProperties(), code = p.getProperty('CODE');
  if (!code) { code = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 32); p.setProperty('CODE', code); }
  var s = tab_('Start', ['Was', 'Wert']);
  var zeilen = s.getDataRange().getValues(), hat = zeilen.some(function (z) { return z[0] === 'Gruppencode'; });
  if (hat) zeilen.forEach(function (z, i) { if (z[0] === 'Gruppencode') s.getRange(i + 1, 2).setValue(code); });
  else s.appendRow(['Gruppencode', code]);
  tab_('Daten', ['Pfad', 'Wert']);
  var baum = lesen_();
  var namen = NAMEN.concat(zeilen.filter(function (z) { return z[0] === 'Name' && z[1]; }).map(function (z) { return String(z[1]); }));
  namen.forEach(function (n) { if (!((baum.people || {})[n])) setzen_(baum, 'people/' + n + '/seit', new Date().toISOString().slice(0, 10)); });
  schreiben_(baum);
}

function doGet() { return antwort_({ ok: true, info: 'Oman 2027' }); }
function doPost(e) {
  var q; try { q = JSON.parse(e.postData.contents); } catch (x) { return antwort_({ ok: false, fehler: 'format' }); }
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('CODE') || q.code !== p.getProperty('CODE')) return antwort_({ ok: false, fehler: 'code' });
  if (q.inhalte) return antwort_({ ok: true, inhalte: inhalte_() });
  var lock = LockService.getScriptLock(); if (!lock.tryLock(15000)) return antwort_({ ok: false, fehler: 'belegt' });
  try {
    var v = Number(p.getProperty('V') || 0), pfade = Object.keys(q.neu || {});
    if (pfade.length) {
      if (pfade.length > 600) return antwort_({ ok: false, fehler: 'zu viel' });
      var baum = lesen_();
      pfade.forEach(function (k) { if (/^(trip|people)(\/[^\/]+)*$/.test(k) && !/(^|\/)(__proto__|constructor|prototype)(\/|$)/.test(k)) setzen_(baum, k, q.neu[k]); });
      schreiben_(baum); p.setProperty('V', String(++v));
      return antwort_({ ok: true, v: v, daten: baum });
    }
    if (q.v === v) return antwort_({ ok: true, v: v });
    return antwort_({ ok: true, v: v, daten: lesen_() });
  } finally { lock.releaseLock(); }
}
function antwort_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function setzen_(baum, pfad, wert) {
  var k = pfad.split('/'), l = k.pop(), n = baum;
  k.forEach(function (x) { if (typeof n[x] !== 'object' || n[x] === null) n[x] = {}; n = n[x]; });
  if (wert === null || wert === undefined) delete n[l]; else n[l] = wert;
}
function lesen_() {
  var baum = {};
  tab_('Daten', ['Pfad', 'Wert']).getDataRange().getValues().slice(1).forEach(function (z) {
    if (!z[0]) return; try { setzen_(baum, String(z[0]), JSON.parse(z[1])); } catch (x) {}
  });
  return baum;
}
// Eine Zeile je Eintrag auf Ebene drei, z. B. trip/stays/abc oder people/Anna/words
function schreiben_(baum) {
  var z = [];
  Object.keys(baum).forEach(function (a) { Object.keys(baum[a] || {}).forEach(function (b) {
    var w = baum[a][b];
    if (w && typeof w === 'object' && !Array.isArray(w)) Object.keys(w).forEach(function (c) { z.push([a + '/' + b + '/' + c, JSON.stringify(w[c])]); });
    else z.push([a + '/' + b, JSON.stringify(w)]);
  }); });
  tabelle_('Daten', ['Pfad', 'Wert'], z); uebersicht_(baum);
}
function tabelle_(n, kopf, z) {
  var s = tab_(n, kopf), alt = s.getLastRow() - 1;
  if (z.length) s.getRange(2, 1, z.length, kopf.length).setNumberFormat('@').setValues(z);
  if (alt > z.length) s.getRange(z.length + 2, 1, alt - z.length, kopf.length).clearContent();
}
// Lesbare Tabs. Werden bei jeder Änderung neu geschrieben.
function uebersicht_(b) {
  var t = b.trip || {}, u = t.stays || {}, p = b.people || {};
  tabelle_('Unterkünfte', ['Name', 'Check-in', 'Check-out', 'Preis €', 'Status', 'Link', 'Notiz'], Object.keys(u).map(function (k) { return u[k]; })
    .sort(function (x, y) { return String(x['in']).localeCompare(String(y['in'])); })
    .map(function (x) { return [x.name, x['in'], x.out, x.price, x.status, x.url, x.note].map(function (w) { return w == null ? '' : String(w); }); }));
  tabelle_('Vokabelstand', ['Name', 'Sicher', 'Gelernt', 'Punkte', 'Abflug'], Object.keys(p).map(function (n) {
    var w = p[n].words || {}, k = Object.keys(w);
    return [n, String(k.filter(function (i) { return w[i].b >= 4; }).length), String(k.length), String(p[n].xp || 0), (p[n].flight || {}).at || ''];
  }));
}
function inhalte_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), r = {};
  Object.keys(INHALT).forEach(function (k) {
    var s = ss.getSheetByName(INHALT[k]); if (!s) return;
    var v = s.getDataRange().getValues(), h = v.shift();
    r[k] = v.filter(function (z) { return z[0] !== ''; }).map(function (z) { var o = {}; h.forEach(function (n, i) { if (n) o[n] = z[i]; }); return o; });
  });
  return r;
}
