// ============================================================
//  SCHACH – Partie-Code (PGN) und einfache Partieanalyse
//
//  PGN ist das übliche Format, in dem Schachpartien aufgeschrieben
//  und geteilt werden (z. B. „1. e4 e5 2. Nf3 Nc6 …“). Jede
//  Schach-App und Webseite kann es lesen.
//
//  Analyse: Für jede Stellung fragt der Computer (Stufe „Wolf“), was
//  der beste Zug wäre und wie gut der gespielte Zug ist. Verschlechtert
//  ein Zug die eigene Gewinnchance stark, ist er ein Patzer.
//  Das ist bewusst einfach gehalten.
// ============================================================

import { Chess } from './vendor/chess.js';
import { bewerte } from './ki.js';

const MATT = 1500;  // „Matt“ zählen wir als 15 Bauern Vorteil

/** Deutsche Figurenbuchstaben für die Anzeige: Nf3 → Sf3, Bxc4 → Lxc4 */
export function deutsch(san) {
  const d = { N: 'S', B: 'L', R: 'T', Q: 'D', K: 'K' };
  return san.replace(/[NBRQK]/g, (z) => d[z]);
}

/** Schreibt Kopfzeilen in das Spiel und gibt den PGN-Text zurück. */
export function erstellePgn(spiel, { weiss, schwarz, ergebnis }) {
  const heute = new Date();
  const datum = `${heute.getFullYear()}.${String(heute.getMonth() + 1).padStart(2, '0')}.${String(heute.getDate()).padStart(2, '0')}`;
  spiel.setHeader('Event', 'Spielesammlung');
  spiel.setHeader('Date', datum);
  spiel.setHeader('White', weiss);
  spiel.setHeader('Black', schwarz);
  spiel.setHeader('Result', ergebnis);
  return spiel.pgn();
}

/** Liest einen PGN-Text. Wirft einen Fehler, wenn er nicht passt. */
export function ladePgn(text) {
  const c = new Chess();
  c.loadPgn(String(text).trim());
  const kopf = c.getHeaders();
  const zuege = c.history({ verbose: true });
  if (!zuege.length) throw new Error('Keine Züge gefunden');
  return { kopf, zuege, startFen: zuege[0].before };
}

/** Ergebnis-Kürzel für die Kopfzeile. */
export function ergebnisKuerzel(sieger) {
  return sieger === 'w' ? '1-0' : sieger === 'b' ? '0-1' : '1/2-1/2';
}

// Gewinnchance (0–1) aus der Bewertung, wie bei großen Schach-Apps
const chance = (wert) => 1 / (1 + Math.pow(10, -wert / 400));
const begrenzt = (w) => Math.max(-MATT, Math.min(MATT, w));

export const ARTEN = {
  bester:   { zeichen: '!',  text: 'Bester Zug' },
  gut:      { zeichen: '✓',  text: 'Guter Zug' },
  ungenau:  { zeichen: '?!', text: 'Ungenau' },
  fehler:   { zeichen: '?',  text: 'Fehler' },
  patzer:   { zeichen: '??', text: 'Patzer' },
};

/**
 * Analysiert alle Züge. fortschritt(fertig, gesamt) wird zwischendurch
 * aufgerufen. Gibt null zurück, wenn abgebrochen wurde.
 */
export async function analysiere(zuege, startFen, fortschritt = () => {}) {
  const ergebnis = [];
  for (let i = 0; i < zuege.length; i++) {
    const z = zuege[i];
    // Bester Zug und Wert des gespielten Zugs stammen aus DERSELBEN Suche – so
    // sind sie gut vergleichbar.
    const r = await bewerte(z.before, z.from + z.to);
    if (!r) return null;
    const bester = r.from === z.from && r.to === z.to;
    const bestWert = begrenzt(r.wert ?? 0);
    const gespielt = begrenzt(r.gespieltWert ?? bestWert);
    const verlust = bester ? 0 : Math.max(0, chance(bestWert) - chance(gespielt));
    const art = bester ? 'bester' : verlust >= 0.3 ? 'patzer' : verlust >= 0.2 ? 'fehler' : verlust >= 0.1 ? 'ungenau' : 'gut';
    let besser = null;
    if (art === 'ungenau' || art === 'fehler' || art === 'patzer') {
      try {
        const m = new Chess(z.before).move({ from: r.from, to: r.to, promotion: 'q' });
        besser = { from: m.from, to: m.to, san: m.san };
      } catch { /* sollte nicht passieren */ }
    }
    ergebnis.push({ art, verlust, besser });
    fortschritt(i + 1, zuege.length);
  }

  const zusammenfassung = {};
  for (const farbe of ['w', 'b']) {
    const eigene = ergebnis.filter((_, i) => zuege[i].color === farbe);
    const zahl = (a) => eigene.filter((e) => e.art === a).length;
    const schnitt = eigene.reduce((s, e) => s + e.verlust, 0) / Math.max(1, eigene.length);
    zusammenfassung[farbe] = {
      zuege: eigene.length,
      bester: zahl('bester'), gut: zahl('gut'), ungenau: zahl('ungenau'), fehler: zahl('fehler'), patzer: zahl('patzer'),
      genauigkeit: Math.round(Math.max(0, Math.min(100, 100 - schnitt * 250))),
    };
  }
  return { zuege: ergebnis, zusammenfassung };
}
