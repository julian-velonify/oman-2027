# Oman 2027

Reiseseite mit Guide, Tagesplaner, Route mit Unterkünften, Arabisch-Kurs, Wetter und Checkliste. Reines HTML, CSS und JavaScript ohne Build-Schritt.

## Gemeinsame Daten über ein Google Sheet

1. Im Google Sheet **Erweiterungen > Apps Script** öffnen und den Inhalt von `sheet/Code.gs` einfügen.
2. Im Tab „Start“ je Person eine Zeile anlegen: `Name | Vorname`.
3. Die Funktion `einrichten` einmal ausführen und den Zugriff erlauben. Der Gruppencode steht danach im Tab „Start“.
4. **Bereitstellen > Neue Bereitstellung > Web-App**, ausführen als „Ich“, Zugriff „Jeder“.
5. Die Adresse (endet auf `/exec`) in `js/config.js` eintragen.
6. Einladungslink: `<Adresse der Seite>#einladung/<Gruppencode>`.

Der Gruppencode gehört nicht in dieses Repository. Wer ihn hat, kann mitlesen und mitschreiben.

Die Tabs „Orte“, „Vokabeln“ und „Checkliste“ überschreiben die Inhalte aus `data/`. „Daten“, „Unterkünfte“ und „Vokabelstand“ schreibt das Skript selbst.

Flüge stehen im Tab „Daten“ unter `people/<Name>/flight` mit `at` (Abflug), `arr` (Landung), `back` (Rückflug) und `from`. Zeitraum der Reise: `trip/start` und `trip/end`.

## Dienste

Open-Meteo (Wetter, Ortssuche), OpenStreetMap (Karte), OSRM (Fahrstrecken), jsDelivr und unpkg (Schriften, Leaflet).

## Bilder und Musik

- Fotos in `photos/` stammen von Wikimedia Commons. Urheber und Lizenz stehen in `data/photos.json` und auf jeder Ortsseite.
- `audio/oman.m4a` ist ein eigens für diese Seite erzeugtes Stück mit Oud, Ney und Trommeln. Zum Austauschen einfach eine andere Datei mit diesem Namen hochladen, für die ihr die Rechte habt.

## Das Wettrennen

Die Karte hat 72 Felder, ein Feld sind fünf Wörter, vier Felder ein Thema. Die Tore öffnen weiter montags. Die Position jeder Person ergibt sich aus ihren gelernten Wörtern (`js/race.js`). Die Essens-Wette zählt weiterhin die sicheren Wörter.

## Die Kasse

Ausgaben liegen unter `trip/costs/<id>`, Unterkünfte mit Preis zählen von selbst mit. Aufteilen geht gleich, nach Tagen (wer später landet, zahlt erst ab dann), nach Anteilen oder mit festen Beträgen. `js/money.js` rechnet in ganzen Cent. Beträge in Rial behalten den Kurs vom Tag des Eintrags (open.er-api.com).

## Das Radio

`js/songs.js` listet freie Lieder (Wikimedia Commons, mit Urheber und Lizenz) und Sender aus Maskat. Im Hintergrund laufen die Lieder reihum, bei jedem Öffnen beginnt ein anderes. Neue Lieder einfach dort ergänzen.
