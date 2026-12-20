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

// Nachricht: { nr, fen, level, randomness, tiefe }
// Antwort:   { nr, von, nach }   (z. B. von 'e2', nach 'e4')
self.onmessage = (e) => {
  const { nr, fen, level, randomness = 0, tiefe } = e.data;
  try {
    const optionen = { level, play: false, randomness };
    if (tiefe) optionen.depth = { base: tiefe };
    const [[von, nach]] = Object.entries(ai(fen, optionen).move);
    self.postMessage({ nr, von: von.toLowerCase(), nach: nach.toLowerCase() });
  } catch (fehler) {
    self.postMessage({ nr, fehler: String(fehler) });
  }
};
