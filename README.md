# Spielesammlung

Offlinefähige Spiel- und Lernsammlung für das iPad. Reines HTML, CSS und JavaScript, ohne Bibliotheken und ohne Internet-Pflicht.

## Starten

- **Am Computer:** im Ordner `python3 -m http.server 8000` ausführen und `http://localhost:8000` öffnen.
  (Direkt per Doppelklick auf `index.html` geht nicht, weil Browser dann die JavaScript-Module blockieren.)
- **Auf dem iPad:** Seite über GitHub Pages in Safari öffnen → Teilen → „Zum Home-Bildschirm“. Danach läuft sie auch ohne Internet.

## Aufbau

| Datei | Zweck |
|---|---|
| `index.html`, `css/mantel.css`, `js/app.js` | Der Mantel: Startseite mit Kachel-, Listen- und DOS-Ansicht |
| `js/modules.js` | **Modul-Liste** – hier wird jedes Spiel/Lernmodul eingetragen |
| `js/icons.js` | Icons der Module |
| `js/launch.js` | Start-Parameter (Schnittstelle Mantel ↔ Modul) |
| `js/storage.js` | Speicherstände als JSON |
| `js/input.js` | Gemeinsame Steuerung (Touch, Tastatur, Gamepad) |
| `js/profile.js`, `js/profilwahl.js` | Spielerprofile („Wer spielt heute?“) für alle Module |
| `modules/muehle/` | Mühle mit drei Optiken (Comic, Holz, DOS) und Computergegner |
| `modules/schach/` | Schach mit drei Optiken, 8 Computerstufen (Elo ca. 400–1800), Elo-Erklärung, Partie-Code (PGN) zum Teilen und Nachspielen, einfache Partieanalyse |
| `modules/blockfall/` | Blockfall (Fallblock-Spiel): Klassisch, Ruhig, Sprint (20 Reihen); Halten, Vorschau, Landeplatz; drei Optiken (Comic-Baustelle, Edel, DOS); Wischen/Tippen oder Touch-Knöpfe |
| `modules/mensch/` | Mensch ärgere dich nicht: 2–4 Spieler/Computer, drei Optiken (Klassisch, Comic, DOS), drei Ansichten (Eine Seite, Brett dreht sich, Tisch) |
| `js/hausknopf.js` | Haus-Knopf ⌂ für alle Module: immer sichtbar oben links, merkt die laufende Partie und führt zur Spielesammlung |
| `js/zeiterfassung.js`, `js/statistik.js`, `js/statistikansicht.js` | **Statistik:** misst automatisch Spiel- und Lernzeit für jedes Modul mit Haus-Knopf, wertet sie aus und zeigt sie im Mantel (Säulen-Knopf oben) |
| `js/vollbild.js` | Vollbild-Knopf für alle Module: jederzeit hinein und heraus, mit Ersatzknopf, falls der eigentliche gerade nicht zu sehen ist |
| `js/kopfzeile.js`, `css/handy.css` | Gemeinsame Kopfzeile: ergänzt fehlende Vollbild-Knöpfe und passt Kopfzeile und Menüs ans Handy an. Wird mit dem Haus-Knopf geladen |
| `modules/deutsch/` | Deutsch „Richtig schreiben“ (Grundschule): 8 Rechtschreib-Themen (i/ie, groß/klein, Dehnungs-h, doppelte Mitlaute, ck/tz, d/t-b/p-g/k, ä/äu, s/ss/ß) mit 5 Übungen (Lückenwort, Buchstaben tippen, Merken & schreiben, Wort-Blitz, Fehler-Detektiv), Fehlerwörter, Vorlesen. Wörter und Regeln stehen in `themen.js`. Zweiter Bereich **Texte schreiben** (`texte.js`, `werkstatt.js`, `stadtplan.js`): Satzanfänge, treffende Wörter, Geschichten, Vergangenheit, wörtliche Rede, Anleitungen, Wegbeschreibung mit Stadtplan, Briefe, Beschreiben/Rätsel und eine Schreib-Werkstatt mit Checkliste und Schreibheft |
| `modules/jumprun/` | Jump & Run „Theo und der geklaute Riesenkürbis“ (Entwurf: Level 1 mit Endgegner). Level sind Text-Karten in `level/` |
| `modules/englisch/` | Englisch ab Klasse 3: 8 Bereiche mit 38 Themen (u. a. Hobbys mit Fußball/Reiten/Handball/Turnen, Schulfächer, Küche, Restaurant, Wegbeschreibung, Urlaub). Stufe 1 Wörter (Karten, Hören, Bild benennen, Buchstaben legen, Memory, Blitz-Runde), Stufe 2 Sätze (Satz-Puzzle, Lückensatz, Satz hören, Gespräche, Weg finden). Inhalte in `inhalte/<bereich>.js`, Format in `woerter.js` |
| `modules/niederlaendisch/` | Niederländisch für Einsteiger ab Klasse 3: 8 Bereiche mit 40 Themen, aufgebaut wie Englisch (gleiche Übungen und Stufen). Zusätzlich die Übung **de oder het?**, Aussprache-Tipps auf den Karten und niederländische Themen (Typisch Nederlands, Sinterklaas, Koningsdag). Hauptwörter stehen in `inhalte/<bereich>.js` immer mit Artikel (`'de kat'`, `'het huis'`) |
| `modules/spanisch/` | Spanisch für Anfänger, aufgebaut wie Englisch: 8 Bereiche mit 34 Themen, Hauptwörter immer mit Begleiter (el/la). Alle Übungen aus Englisch plus **el oder la?**. Inhalte in `inhalte/<bereich>.js`, Format in `woerter.js`; Listen prüfen mit `node werkzeuge/pruefe-spanisch.mjs` |
| `modules/mathe/` | Mathe in drei Bereichen: **Kopfrechnen** (kleines 1×1 mit Übungsreihe, großes 1×1 bis 20·20 mit Malkreuz, Plus/Minus bis 20/100/1000, Verdoppeln/Halbieren, Tempo-Spiele), **Logik & Rätsel** (Wer wohnt wo?, Wer lügt?, Logische Schlüsse, Zahlenmauern, Zahlenfolgen – zufällig erzeugt und eindeutig lösbar, 3 Stufen), **Meine Erfolge** (1×1-Tafeln 10×10 und 20×20) |
| `modules/brainjogging/` | Brainjogging: 24 Spiele in 5 Bereichen (Merken, Konzentration, Tempo, Knobeln mit Sudoku, Raten & Wörter), je 10 Stufen, die sich anpassen. Dazu Tagestraining mit Stempelkarte, Kopf-Check und Fortschritt pro Kind. Spiel-Format in `kontext.js`, Wörter und Rätsel in `daten.js` |
| `js/lernspiele/` | **Spielformen für alle Lernmodule** (Blitzrunde, Aufgaben-Regen, Stimmt's?, Duell, Übung), Zahlenfeld, Geräusche und die drei Optiken Comic/Edel/DOS. Ein Fach liefert nur eine „Aufgaben-Quelle“ (Format oben in `formate.js`) |
| `modules/ausbrecher/` | Ausbrecher (Breakout): 8 Level, 12 Extras (gute und fiese), drei Optiken (Edel, DOS, Space-Comic), Hardcore-Modus nach Level 8. Level sind Text-Karten in `level.js` |
| `modules/snake/` | Snake: Spielfeld ohne Rand, mit Rand oder Labyrinth; drei Tempos; Bonus nach jedem 5. Futter; drei Optiken (Comic-Luftschlange mit Party-Sachen, Edel-Dschungel mit Früchten, DOS als altes Handy mit Pixel-Display); Wischen oder Pfeil-Knöpfe, in der DOS-Ansicht ein graues Tastenhandy daneben (2/4/6/8, Name in `spiel.js` → `HANDY_NAME`) |
| `modules/minensucher/` | Minensucher: vier Feldgrößen (9×6 bis 20×13), Gemütlich (3 Herzen) oder Klassisch; jedes Feld ist ohne Raten lösbar; Tipp-Knopf mit Erklärung; drei Optiken (Comic-Blumenwiese, Edel-Seekarte, DOS). Regeln und Löser in `regeln.js` |
| `modules/darts/` | Darts mit sieben Spielen: Punktejagd, Auszählen (101 bis 701, mit Double In, Double Out oder Master Out und Rechen-Tipp), Cricket, Rund um die Uhr (auch nur Doppel/Dreifach), Shanghai, Halbieren, Bobs 27; allein, gegen den Computer oder zu zweit. Halten = zielen: Der Kreis wird kleiner, aber das Fadenkreuz pendelt weiter und schneller. Schwierigkeit in `zielen.js` (Tabelle `HAND`) |
| `modules/billard/` | Billard mit eigener Kugel-Physik. **Pool:** Abräumen (allein), Kugeljagd, 8-Ball (einfach, Kneipe, Turnier), 9-Ball. **Snooker:** 6, 10 oder 15 Rote, einfach oder Turnier (Freiball, Miss), auch allein. Stoßen: halten, der Kraftbalken pendelt, im richtigen Moment loslassen; zwei Zielhilfen einzeln schaltbar; sechs Computergegner mit eigenem Stil (`computer.js`). Regeln in `regeln.js`, Erklärungen in `erklaerung.js` |
| `modules/kicker/` | Kicker (Tischfußball): gegen den Computer oder zu zweit gleichzeitig an einem iPad (hochkant sitzt man sich gegenüber). Schieber am Rand bewegen die Stangen, Schuss von allein oder per Schussknopf |
| `modules/karten/` | Kartenspiele mit Auswahlfenster: **Solitär** (1 oder 3 Karten), **FreeCell** (4 oder 3 Zellen), **Spider** (1, 2 oder 4 Farben), **Pyramide** (Paare mit Summe 13), **Schwimmen**, **Mau-Mau**, **Skat** (gegen zwei Computer, Tutorial für Anfänger), **Doppelkopf**, **Canasta** , **Rommé** und **Poker** (Texas Hold’em, nur Spielchips) gegen drei Computergegner, **Blackjack** (nur Spielpunkte, Start 1.000). Favoriten je Profil stehen vorn, der Rest unter „Weitere Spiele“ (`hinten: true` legt ein Spiel von Anfang an dorthin, z. B. Spider). Drei Kartendecks: Comic-Zootiere (`tiere.js`), klassisch (`bilder/`), DOS-Pixel. Jedes Spiel hat Regeln und ein Tutorial zum Mitmachen. Mau-Mau, Doppelkopf, Canasta, Rommé, Poker und Skat haben wählbare Hausregeln (`hausregeln` in der Spieldatei). Poker und Skat haben einen Spickzettel (`uebersicht`). Neues Kartenspiel = eine Datei in `spiele/` (Format oben in `app.js`); Legespiele nutzen `legespiel.js` (Ziehen, Zurücknehmen, Tipps) und `suche.js` (prüft, ob ein Blatt aufgeht) |
| `js/minispiele/` | **Gemeinsamer Rahmen für kleine Spiele** (Darts, Billard, Kicker): Startmenü, Mitspieler, Pause, Weiterspielen, Ergebnis, Speichern, Klang und die drei Optiken. Ein neues Minispiel liefert nur Regeln und Bilder (Format oben in `rahmen.js`) |
| `sw.js`, `manifest.webmanifest` | Offline-Modus und Home-Bildschirm-App |
| `modules/_vorlage/` | Vorlage für ein neues Modul |

## Gemeinsames Format (für jedes neue Modul)

**Start:** `modules/<id>/index.html?game=<id>&mode=solo&difficulty=1&lang=de&player=<profil-id>&ansicht=kacheln`
- `mode`: `solo` oder `zuzweit`
- `difficulty`: 1–5 (bei Lernmodulen = Klassenstufe)
- `player`: gewähltes Spielerprofil (oder `gast`)
- `ansicht`: Ansicht des Mantels beim Start (`kacheln`, `liste`, `dos`) – Module dürfen daraus ihre Optik wählen

**Spielerprofile** (Schlüssel `spielesammlung.v1._profile`):
```json
{ "version": 1, "profile": [ { "id": "p…", "name": "Lea", "symbol": "🦊", "farbe": "#ff8a4c" } ], "aktiv": "p…" }
```
Module speichern Ergebnisse pro Profil in `fortschritt.spieler[<profil-id>]`.

**Speicherstand** (Schlüssel `spielesammlung.v1.<id>`):
```json
{ "version": 1, "gameId": "muehle", "highscores": [], "fortschritt": {}, "sterne": 0, "aktualisiert": "…" }
```

**Zwischenstand** (laufende Partie, Schlüssel `spielesammlung.v1._laufend.<id>`):
```json
{ "version": 1, "gameId": "schach", "player": "p…", "gespeichert": "…", "daten": { } }
```
Jedes Modul hat oben links den Haus-Knopf (`richteHausknopfEin`). Beim Verlassen (Haus-Knopf, App-Wechsel, Bildschirm aus) speichert das Modul seine Partie als Zwischenstand. Beim nächsten Öffnen fragt es „Weiterspielen?“. Ist die Partie zu Ende, wird der Zwischenstand gelöscht.

**Statistik** (Schlüssel `spielesammlung.v1._statistik`, wird automatisch gefüllt):
```json
{ "version": 1,
  "spieler": { "p…": { "name": "Lea", "tage": { "2026-12-21": { "mathe": { "sekunden": 640, "starts": 2 } } } } },
  "sitzungen": [ { "id": "s…", "spieler": "p…", "modul": "mathe", "beginn": "…", "sekunden": 640, "modus": "solo", "schwierigkeit": 1 } ] }
```
Module müssen dafür nichts tun, `richteHausknopfEin` startet die Messung. Ob es als Spielen oder Lernen zählt, bestimmt `kategorie` in `js/modules.js`. Die Uhr steht im Hintergrund und nach 3 Minuten ohne Eingabe. Auswerten: `auswertung({ spieler, von, bis })` aus `js/statistik.js`. `sitzungen` enthält nur die letzten 500, die Tageswerte bleiben vollständig.

**Steuerung:** `achse()` liefert die Richtung stufenlos (Stick) oder aus den Pfeiltasten. Sonst fragen Module nur Aktionen ab: `hoch`, `runter`, `links`, `rechts`, `ok`, `zurueck`, `extra` (zweite Aktionstaste, z. B. Schießen), `wechseln` (z. B. Waffe wechseln; Tasten C/Q/Tab, Gamepad Y/LB/RB). Ein Modul darf Gamepad-Knöpfe umbelegen: `erstelleSteuerung({ padBelegung: { 1: 'extra' } })`.

## Neues Modul hinzufügen

1. `modules/_vorlage/` kopieren, z. B. nach `modules/muehle/`.
2. In `js/modules.js` beim Eintrag `bereit: true` setzen.
3. In `sw.js` die Dateien des Moduls eintragen und `VERSION` erhöhen.

**Wichtig:** Die Startseite öffnet jedes Modul in einem Rahmen (`js/spielrahmen.js`), damit das Vollbild beim Wechsel erhalten bleibt. Deshalb:
- Zurück zur Startseite immer über `zurueckZumMantel()` bzw. den Haus-Knopf (`richteHausknopfEin`), nie über `location.href`.
- Vollbild nur über `richteVollbildEin()` (`js/vollbild.js`), Pausieren über `beiUnterbrechung()` (`js/unterbrechung.js`).

## Fremde Bausteine (Lizenzen)

Alles liegt im Projekt, nichts wird aus dem Internet geladen. Alle Lizenzen erlauben auch einen späteren Verkauf der App – Bedingung ist nur, den Lizenztext mitzuliefern (z. B. auf einer „Über diese App“-Seite).

| Baustein | Wofür | Lizenz | Datei |
|---|---|---|---|
| [chess.js](https://github.com/jhlywa/chess.js) 1.4.0 | Schachregeln (erlaubte Züge, Matt, Remis) | BSD-2-Clause | `modules/schach/vendor/chess.js` |
| Bildkarten (Bube, Dame, König) von Adrian Kennard, über [@letele/playing-cards](https://www.npmjs.com/package/@letele/playing-cards) 0.1.0, Farben und Ausschnitt angepasst | Klassisches Kartendeck | CC0 (gemeinfrei, kein Lizenztext nötig) | `modules/karten/bilder/` |
| [Fredoka](https://github.com/hafontia/Fredoka-One) (Schrift) | Spielschrift im Jump & Run | SIL Open Font License 1.1 | `modules/jumprun/schrift/` (Lizenztext `OFL.txt`) |
| [js-chess-engine](https://github.com/josefjadrny/js-chess-engine) 2.4.6 | Computergegner beim Schach | MIT | `modules/schach/vendor/ki-worker.js` (gebündelt aus `werkzeuge/ki-worker-quelle.js`) |

Bewusst **nicht** verwendet: Stockfish (GPL-Lizenz – würde beim Verkauf im App Store verlangen, den ganzen App-Quelltext offenzulegen, und verträgt sich schlecht mit den App-Store-Bedingungen).
