// ============================================================
//  HAUS-KNOPF ⌂ (für alle Module)
//
//  Ein kleiner Knopf, der immer sichtbar ist und zurück zur
//  Spielesammlung führt. Vorher wird die laufende Partie gespeichert,
//  damit man später weiterspielen kann.
//
//  Benutzung im Modul:
//    const zurSammlung = richteHausknopfEin($('haus'), { speichern: () => { … } });
//    // zurSammlung() auch für andere „Zur Spielesammlung“-Knöpfe verwenden
//
//  speichern() wird außerdem aufgerufen, wenn das iPad die Seite in den
//  Hintergrund schickt (App gewechselt, Bildschirm aus). So geht auch
//  dann nichts verloren, wenn iPadOS die Seite später beendet.
//
//  Nebenbei startet hier die Zeiterfassung für die Statistik. Ein Modul
//  mit Haus-Knopf wird dadurch automatisch mitgezählt. Auch die gemeinsame
//  Kopfzeile (Vollbild-Knopf, Handy) kommt von hier, siehe kopfzeile.js.
// ============================================================

import { zurueckZumMantel } from './launch.js';
import { starteZeiterfassung } from './zeiterfassung.js';
import { richteKopfzeileEin } from './kopfzeile.js';

export const HAUS_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5 L12 4 l8.5 7.5"/><path d="M6 10 v9.5 h4.5 v-5.5 h3 v5.5 H18 V10"/></svg>';

export function richteHausknopfEin(knopf, { speichern = () => {}, vorVerlassen = () => {} } = {}) {
  const sicher = (fn) => { try { fn(); } catch (e) { console.warn(e); } };
  sicher(starteZeiterfassung);
  sicher(richteKopfzeileEin);
  const zurSammlung = () => {
    sicher(speichern);
    sicher(vorVerlassen);
    zurueckZumMantel();
  };
  if (knopf) {
    if (!knopf.innerHTML.trim()) knopf.innerHTML = HAUS_SVG;
    knopf.title ||= 'Zur Spielesammlung';
    knopf.setAttribute('aria-label', 'Zur Spielesammlung');
    knopf.addEventListener('click', zurSammlung);
  }
  addEventListener('pagehide', () => sicher(speichern));
  document.addEventListener('visibilitychange', () => { if (document.hidden) sicher(speichern); });
  return zurSammlung;
}
