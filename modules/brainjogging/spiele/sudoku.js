// ============================================================
//  SUDOKU – Rätsel erzeugen und lösen (4×4, 6×6, 9×9)
//  Jedes Rätsel wird frisch erzeugt und hat genau eine Lösung.
// ============================================================

import { mischen } from '../../../js/lernspiele/werkzeuge.js';

const KAESTCHEN = { 4: [2, 2], 6: [2, 3], 9: [3, 3] }; // [Zeilen, Spalten] pro Kästchen

export const kaestchen = (n) => KAESTCHEN[n];

function kastenNr(n, i) {
  const [z, s] = KAESTCHEN[n];
  return Math.floor(Math.floor(i / n) / z) * (n / s) + Math.floor((i % n) / s);
}

/** Zählt Lösungen (hört bei „max“ auf). Leere Felder sind 0. */
export function zaehleLoesungen(n, feld, max = 2) {
  const f = [...feld];
  const zeile = Array(n).fill(0), spalte = Array(n).fill(0), kasten = Array(n).fill(0);
  const setze = (i, bit) => { zeile[Math.floor(i / n)] ^= bit; spalte[i % n] ^= bit; kasten[kastenNr(n, i)] ^= bit; };
  for (let i = 0; i < f.length; i++) if (f[i]) setze(i, 1 << f[i]);
  const alle = (1 << (n + 1)) - 2;
  let gefunden = 0;
  (function suche() {
    // Das Feld mit den wenigsten Möglichkeiten zuerst – das geht am schnellsten
    let bestes = -1, moeglich = 0, wenigste = 99;
    for (let i = 0; i < f.length; i++) {
      if (f[i]) continue;
      const m = alle & ~(zeile[Math.floor(i / n)] | spalte[i % n] | kasten[kastenNr(n, i)]);
      let anzahl = 0;
      for (let x = m; x; x &= x - 1) anzahl++;
      if (anzahl < wenigste) { wenigste = anzahl; bestes = i; moeglich = m; if (anzahl < 2) break; }
    }
    if (bestes < 0) { gefunden++; return; }
    for (let z = 1; z <= n && gefunden < max; z++) {
      if (!(moeglich & (1 << z))) continue;
      f[bestes] = z; setze(bestes, 1 << z);
      suche();
      f[bestes] = 0; setze(bestes, 1 << z);
    }
  })();
  return gefunden;
}

/** Erzeugt { raetsel, loesung } mit etwa „vorgaben“ sichtbaren Zahlen. */
export function erzeuge(n, vorgaben) {
  const [kz, ks] = KAESTCHEN[n];
  const bereich = (a) => [...Array(a).keys()];
  // Gültiges Grundmuster, dann Zeilen, Spalten und Ziffern mischen
  const zeilen = mischen(bereich(n / kz)).flatMap((b) => mischen(bereich(kz)).map((x) => b * kz + x));
  const spalten = mischen(bereich(n / ks)).flatMap((b) => mischen(bereich(ks)).map((x) => b * ks + x));
  const ziffern = mischen(bereich(n)).map((x) => x + 1);
  const loesung = zeilen.flatMap((z) => spalten.map((s) => ziffern[(ks * (z % kz) + Math.floor(z / kz) + s) % n]));
  const raetsel = [...loesung];
  let da = n * n;
  for (const i of mischen(bereich(n * n))) {
    if (da <= vorgaben) break;
    raetsel[i] = 0;
    if (zaehleLoesungen(n, raetsel) === 1) da--;
    else raetsel[i] = loesung[i];
  }
  return { raetsel, loesung };
}
