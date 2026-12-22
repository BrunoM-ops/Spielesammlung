// ============================================================
//  STATISTIK – Spiel- und Lernzeiten (Daten und Auswertung)
//
//  Gemessen wird automatisch für jedes Modul (siehe zeiterfassung.js).
//  Hier stehen das Speicherformat und die Funktionen zum Auswerten.
//
//  Speicher-Schlüssel: "spielesammlung.v1._statistik"
//  {
//    "version": 1,
//    "spieler": {
//      "p1a2b3": {
//        "name": "Lea",                       // damit gelöschte Spieler lesbar bleiben
//        "tage": {
//          "2026-12-21": {                    // Tag in Ortszeit
//            "mathe": { "sekunden": 640, "starts": 2 }
//          }
//        }
//      }
//    },
//    "sitzungen": [                           // die letzten 500 Spielrunden, älteste zuerst
//      { "id": "s…", "spieler": "p1a2b3", "modul": "mathe", "beginn": "2026-12-21T15:04:00.000Z",
//        "sekunden": 640, "modus": "solo", "schwierigkeit": 1 }
//    ]
//  }
//
//  Ob etwas Spielen oder Lernen ist, steht NICHT in den Daten, sondern
//  kommt aus der "kategorie" in modules.js. Neue Felder dürfen jederzeit
//  dazukommen, alte Einträge bleiben gültig.
//
//  Benutzung (auch für spätere Ideen wie Belohnungen oder Zeitlimits):
//    auswertung({ spieler: 'p1a2b3', von: '2026-12-15', bis: '2026-12-21' })
//    auswertung({ von: tagesSchluessel() })   // heute, alle Spieler
// ============================================================

import { MODULE } from './modules.js';

const SCHLUESSEL = 'spielesammlung.v1._statistik';
const MAX_SITZUNGEN = 500;

export function ladeStatistik() {
  try {
    const d = JSON.parse(localStorage.getItem(SCHLUESSEL));
    if (d && d.spieler) return { ...d, sitzungen: Array.isArray(d.sitzungen) ? d.sitzungen : [] };
  } catch { /* leer */ }
  return { version: 1, spieler: {}, sitzungen: [] };
}

function speichere(d) {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(d));
    return true;
  } catch {
    return false; // Speicher voll
  }
}

/** Datum als "2026-12-21" in Ortszeit (so sortiert es sich richtig). */
export function tagesSchluessel(datum = new Date()) {
  const zwei = (n) => String(n).padStart(2, '0');
  return `${datum.getFullYear()}-${zwei(datum.getMonth() + 1)}-${zwei(datum.getDate())}`;
}

/** Tag vor n Tagen, z. B. tagZurueck(6) = Beginn der letzten 7 Tage. */
export function tagZurueck(n, datum = new Date()) {
  return tagesSchluessel(new Date(datum.getFullYear(), datum.getMonth(), datum.getDate() - n));
}

/**
 * Schreibt Zeit gut. sitzung = { id, spieler, name, modul, beginn, modus, schwierigkeit }.
 * Die erste Buchung einer Sitzung zählt zugleich als ein Start.
 */
export function bucheZeit(sitzung, sekunden) {
  const d = ladeStatistik();
  const person = (d.spieler[sitzung.spieler] ??= { name: sitzung.name, tage: {} });
  person.name = sitzung.name;
  const tag = (person.tage[tagesSchluessel()] ??= {});
  const eintrag = (tag[sitzung.modul] ??= { sekunden: 0, starts: 0 });
  eintrag.sekunden += sekunden;

  const alt = d.sitzungen.findLast?.((s) => s.id === sitzung.id) ?? d.sitzungen.find((s) => s.id === sitzung.id);
  if (alt) alt.sekunden += sekunden;
  else {
    const { id, spieler, modul, beginn, modus, schwierigkeit } = sitzung;
    d.sitzungen.push({ id, spieler, modul, beginn, sekunden, modus, schwierigkeit });
    d.sitzungen = d.sitzungen.slice(-MAX_SITZUNGEN);
    eintrag.starts += 1;
  }
  return speichere(d);
}

const kategorieVon = (modulId) => MODULE.find((m) => m.id === modulId)?.kategorie ?? 'spiel';

/**
 * Zählt zusammen. Ohne "spieler" für alle, ohne "von"/"bis" ohne Zeitgrenze.
 * Ergebnis (alles in Sekunden):
 *   { spiel, lernen,
 *     module:  [ { id, kategorie, sekunden, starts, zuletzt } ]   längste zuerst
 *     tage:    { "2026-12-21": { spiel, lernen } }
 *     spieler: { "p1a2b3": { name, spiel, lernen } } }
 */
export function auswertung({ spieler = null, von = '', bis = '9999' } = {}) {
  const erg = { spiel: 0, lernen: 0, module: [], tage: {}, spieler: {} };
  const module = {};
  for (const [id, person] of Object.entries(ladeStatistik().spieler)) {
    if (spieler && spieler !== id) continue;
    for (const [tag, eintraege] of Object.entries(person.tage)) {
      if (tag < von || tag > bis) continue;
      for (const [modulId, { sekunden, starts }] of Object.entries(eintraege)) {
        const kat = kategorieVon(modulId);
        const m = (module[modulId] ??= { id: modulId, kategorie: kat, sekunden: 0, starts: 0, zuletzt: tag });
        m.sekunden += sekunden;
        m.starts += starts;
        if (tag > m.zuletzt) m.zuletzt = tag;
        erg[kat] += sekunden;
        (erg.tage[tag] ??= { spiel: 0, lernen: 0 })[kat] += sekunden;
        (erg.spieler[id] ??= { name: person.name, spiel: 0, lernen: 0 })[kat] += sekunden;
      }
    }
  }
  erg.module = Object.values(module).sort((a, b) => b.sekunden - a.sekunden);
  return erg;
}

/** 4000 → „1 Std. 7 Min.“ */
export function dauerText(sekunden) {
  if (!sekunden) return '0 Min.';
  if (sekunden < 60) return 'unter 1 Min.';
  const min = Math.round(sekunden / 60);
  const std = Math.floor(min / 60);
  if (!std) return `${min} Min.`;
  return min % 60 ? `${std} Std. ${min % 60} Min.` : `${std} Std.`;
}
