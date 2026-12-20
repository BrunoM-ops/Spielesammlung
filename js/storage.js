// ============================================================
//  SPEICHERSTÄNDE (gemeinsames JSON-Format für alle Module)
//
//  Jedes Modul hat einen eigenen Eintrag im Speicher des iPads:
//    Schlüssel: "spielesammlung.v1.<spiel-id>"
//    Inhalt:
//    {
//      "version": 1,
//      "gameId": "muehle",
//      "highscores": [ { "punkte": 120, "name": "Lea", "modus": "solo", "schwierigkeit": 2, "datum": "2026-12-20" } ],
//      "fortschritt": { },      // frei für das Modul, z. B. Lernstand pro Klassenstufe
//      "sterne": 0,             // gesammelte Sterne / Belohnungen
//      "aktualisiert": "2026-12-20T12:00:00.000Z"
//    }
// ============================================================

const PREFIX = 'spielesammlung.v1.';
const MAX_HIGHSCORES = 10;

function leer(gameId) {
  return { version: 1, gameId, highscores: [], fortschritt: {}, sterne: 0, aktualisiert: null };
}

function lesen(schluessel) {
  try {
    return JSON.parse(localStorage.getItem(schluessel));
  } catch {
    return null;
  }
}

function schreiben(schluessel, wert) {
  try {
    localStorage.setItem(schluessel, JSON.stringify(wert));
    return true;
  } catch {
    return false; // z. B. Speicher voll oder privater Modus
  }
}

/** Lädt den Spielstand eines Moduls (oder einen leeren). */
export function ladeSpielstand(gameId) {
  return { ...leer(gameId), ...(lesen(PREFIX + gameId) ?? {}) };
}

/** Speichert den kompletten Spielstand eines Moduls. */
export function speichereSpielstand(gameId, daten) {
  return schreiben(PREFIX + gameId, { ...daten, version: 1, gameId, aktualisiert: new Date().toISOString() });
}

/** Trägt einen Highscore ein und behält die besten 10. */
export function neuerHighscore(gameId, { punkte, name = '', modus = 'solo', schwierigkeit = 1 }) {
  const stand = ladeSpielstand(gameId);
  stand.highscores.push({ punkte, name, modus, schwierigkeit, datum: new Date().toISOString().slice(0, 10) });
  stand.highscores.sort((a, b) => b.punkte - a.punkte);
  stand.highscores = stand.highscores.slice(0, MAX_HIGHSCORES);
  speichereSpielstand(gameId, stand);
  return stand;
}

/** Gibt Sterne dazu (z. B. nach einer gelösten Lernrunde). */
export function sterneDazu(gameId, anzahl = 1) {
  const stand = ladeSpielstand(gameId);
  stand.sterne += anzahl;
  speichereSpielstand(gameId, stand);
  return stand.sterne;
}

// ---- Einstellungen des Mantels (z. B. gewählte Ansicht) ----
const EINSTELLUNGEN = PREFIX + '_einstellungen';

export function ladeEinstellungen() {
  return { ansicht: 'kacheln', ...(lesen(EINSTELLUNGEN) ?? {}) };
}

export function speichereEinstellungen(einst) {
  return schreiben(EINSTELLUNGEN, einst);
}
