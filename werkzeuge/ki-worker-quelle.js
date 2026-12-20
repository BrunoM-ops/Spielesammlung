// ============================================================
//  Quelle für modules/schach/vendor/ki-worker.js
//  Rechnet den Computerzug im Hintergrund (Web Worker), damit
//  das Spiel währenddessen nicht ruckelt.
//
//  Engine: js-chess-engine 2.4.6 (MIT-Lizenz)
//  Neu bauen (nur nötig bei Engine-Update):
//    npm i js-chess-engine@2.4.6 esbuild
//    npx esbuild werkzeuge/ki-worker-quelle.js --bundle --format=iife --minify --legal-comments=inline \
//      --outfile=modules/schach/vendor/ki-worker.js
// ============================================================

import { ai } from 'js-chess-engine';

// Nachricht: { nr, fen, level, randomness, tiefe, analyse, gespielt }
// Antwort:   { nr, von, nach, wert, gespieltWert }   (z. B. von 'e2', nach 'e4')
//   wert (nur mit analyse): Bewertung der Stellung in Hundertstel-Bauern
//   aus Sicht dessen, der am Zug ist (+100 = ein Bauer besser).
//   gespieltWert: dieselbe Bewertung für den Zug „gespielt“ (z. B. 'e2e4').
self.onmessage = (e) => {
  const { nr, fen, level, randomness = 0, tiefe, analyse = false, gespielt } = e.data;
  try {
    const optionen = { level, play: false, randomness, analysis: analyse };
    if (tiefe) optionen.depth = { base: tiefe };
    const ergebnis = ai(fen, optionen);
    const [[von, nach]] = Object.entries(ergebnis.move);
    let gespieltWert;
    if (analyse && gespielt) {
      const treffer = ergebnis.analysis.find((a) => Object.entries(a.move)[0].join('').toLowerCase() === gespielt);
      gespieltWert = treffer?.score;
    }
    self.postMessage({ nr, von: von.toLowerCase(), nach: nach.toLowerCase(), wert: analyse ? ergebnis.bestScore : undefined, gespieltWert });
  } catch (fehler) {
    self.postMessage({ nr, fehler: String(fehler) });
  }
};
