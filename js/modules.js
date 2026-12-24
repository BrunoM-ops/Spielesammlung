// ============================================================
//  MODUL-LISTE
//  Hier wird jedes Spiel und jedes Lernmodul eingetragen.
//  Neues Modul? Einfach einen Eintrag kopieren und anpassen.
//
//  id          eindeutiger Name, gleich wie der Ordner unter modules/
//  name        Anzeigename auf der Startseite
//  beschreibung  kurzer Untertitel
//  kategorie   'spiel' oder 'lernen'
//  icon        Name eines Icons aus js/icons.js
//  farbe       Hintergrundfarbe des Icons
//  modi        erlaubte Spielmodi, z. B. ['solo', 'zuzweit']
//  bereit      false = "Kommt bald", true = startbar
// ============================================================

export const MODULE = [
  // ---- Spiele ----
  { id: 'jumprun',     name: 'Jump & Run',     beschreibung: 'Theo und der Riesenkürbis', kategorie: 'spiel',  icon: 'jumprun',     farbe: '#3fa66b', modi: ['solo'],            bereit: true },
  { id: 'muehle',      name: 'Mühle',          beschreibung: 'Brettspiel zu zweit', kategorie: 'spiel',  icon: 'muehle',      farbe: '#b9773c', modi: ['solo', 'zuzweit'], bereit: true },
  { id: 'schach',      name: 'Schach',         beschreibung: 'Gegen Tiere oder zu zweit', kategorie: 'spiel',  icon: 'schach',      farbe: '#5b6577', modi: ['solo', 'zuzweit'], bereit: true },
  { id: 'mensch',      name: 'Mensch ärgere dich nicht', beschreibung: '2–4 Spieler, auch gegen Computer', kategorie: 'spiel',  icon: 'mensch',      farbe: '#c62828', modi: ['solo', 'zuzweit'], bereit: true },
  { id: 'minensucher', name: 'Minensucher',    beschreibung: 'Knobeln ohne Raten, 4 Größen', kategorie: 'spiel',  icon: 'minensucher', farbe: '#7a5bc4', modi: ['solo'],            bereit: true },
  { id: 'blockfall',   name: 'Blockfall',      beschreibung: 'Steine stapeln',      kategorie: 'spiel',  icon: 'blockfall',   farbe: '#e0662f', modi: ['solo'],            bereit: true },
  { id: 'ausbrecher',  name: 'Ausbrecher',     beschreibung: 'Ball und Balken, 8 Level', kategorie: 'spiel',  icon: 'ausbrecher',  farbe: '#2f8fd8', modi: ['solo'],            bereit: true },
  { id: 'snake',       name: 'Snake',          beschreibung: 'Schlange lenken, Futter sammeln', kategorie: 'spiel',  icon: 'snake',       farbe: '#4a9e3a', modi: ['solo'],            bereit: true },
  { id: 'darts',       name: 'Darts',          beschreibung: '301/501, Cricket, Shanghai und mehr', kategorie: 'spiel',  icon: 'darts',       farbe: '#d6455d', modi: ['solo', 'zuzweit'], bereit: true },
  { id: 'billard',     name: 'Billard',        beschreibung: '8-Ball, 9-Ball, Snooker und mehr', kategorie: 'spiel',  icon: 'billard',     farbe: '#1d8a63', modi: ['solo', 'zuzweit'], bereit: true },
  { id: 'kicker',      name: 'Kicker',         beschreibung: 'Tischfußball zu zweit oder allein', kategorie: 'spiel',  icon: 'kicker',      farbe: '#3b6fc4', modi: ['solo', 'zuzweit'], bereit: true },
  { id: 'karten',      name: 'Kartenspiele',   beschreibung: 'Solitär, Spider, Blackjack und mehr', kategorie: 'spiel',  icon: 'karten',      farbe: '#9c3a7a', modi: ['solo'],            bereit: true },

  // ---- Lernen ----
  { id: 'mathe',          name: 'Mathe',          beschreibung: '1×1 und Tempo-Spiele', kategorie: 'lernen', icon: 'mathe',   farbe: '#1f9e9a', modi: ['solo'], bereit: true },
  { id: 'deutsch',        name: 'Deutsch',        beschreibung: 'Richtig schreiben', kategorie: 'lernen', icon: 'deutsch', farbe: '#c9a227', modi: ['solo'], bereit: true },
  { id: 'englisch',       name: 'Englisch',       beschreibung: 'Ab Klasse 3: Wörter, Hören, Schreiben', kategorie: 'lernen', icon: 'sprache', kuerzel: 'EN', farbe: '#3d6fd1', modi: ['solo'], bereit: true },
  { id: 'brainjogging',   name: 'Brainjogging',   beschreibung: 'Merken, Knobeln, Sudoku und mehr', kategorie: 'lernen', icon: 'brainjogging', farbe: '#a8518f', modi: ['solo'], bereit: true },
  { id: 'niederlaendisch', name: 'Niederländisch', beschreibung: 'Wörter, Hören, Sätze, de oder het', kategorie: 'lernen', icon: 'sprache', kuerzel: 'NL', farbe: '#e07b28', modi: ['solo'], bereit: true },
  { id: 'spanisch',       name: 'Spanisch',       beschreibung: 'Für Anfänger: Wörter, Hören, Sätze', kategorie: 'lernen', icon: 'sprache', kuerzel: 'ES', farbe: '#c93f3f', modi: ['solo'], bereit: true },
];

export const KATEGORIEN = [
  { id: 'spiel',  titel: 'Spiele' },
  { id: 'lernen', titel: 'Lernen' },
];
