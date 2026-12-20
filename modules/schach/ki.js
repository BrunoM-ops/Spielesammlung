// ============================================================
//  SCHACH – Computergegner
//
//  Die eigentliche Rechenarbeit macht die freie Engine
//  „js-chess-engine“ (MIT-Lizenz) in einem Hintergrund-Prozess
//  (vendor/ki-worker.js). So bleibt das Brett flüssig.
//
//  Die 8 Stufen mischen Engine-Stärke (level 1–5), etwas Zufall
//  und ab und zu einen ganz zufälligen Zug. Die Elo-Zahlen sind
//  GESCHÄTZT (durch Test-Partien der Stufen gegeneinander), keine
//  offizielle Wertung.
// ============================================================

export const STUFEN = [
  { nr: 1, tier: '🐣', name: 'Küken',  elo: 400,  text: 'Kennt die Regeln, zieht aber oft irgendwas.', zufall: 0.6,  level: 1, randomness: 400 },
  { nr: 2, tier: '🐭', name: 'Maus',   elo: 600,  text: 'Schlägt gern, passt aber kaum auf.',          zufall: 0.25, level: 1, randomness: 150 },
  { nr: 3, tier: '🐰', name: 'Hase',   elo: 800,  text: 'Denkt einen Zug voraus.',                     zufall: 0.05, level: 2, randomness: 80 },
  { nr: 4, tier: '🦔', name: 'Igel',   elo: 1000, text: 'Verteidigt seine Figuren.',                   zufall: 0,    level: 2, randomness: 25 },
  { nr: 5, tier: '🐱', name: 'Katze',  elo: 1200, text: 'Findet kleine Tricks.',                       zufall: 0,    level: 3, randomness: 15 },
  { nr: 6, tier: '🐺', name: 'Wolf',   elo: 1400, text: 'Rechnet mehrere Züge voraus.',                zufall: 0,    level: 4, randomness: 10 },
  { nr: 7, tier: '🐻', name: 'Bär',    elo: 1600, text: 'Spielt wie ein guter Vereinsspieler.',        zufall: 0,    level: 5, randomness: 5 },
  { nr: 8, tier: '🐉', name: 'Drache', elo: 1800, text: 'Sehr stark – braucht etwas Bedenkzeit.',      zufall: 0,    level: 5, randomness: 0, tiefe: 5 },
];

/** Startparameter difficulty 1–5 → Stufe 1–8 */
export function stufeAusSchwierigkeit(d) {
  return { 1: 1, 2: 3, 3: 5, 4: 6, 5: 7 }[d] ?? 3;
}

let worker = null;
let nummer = 0;
const offen = new Map();

function holeWorker() {
  if (!worker) {
    worker = new Worker(new URL('./vendor/ki-worker.js', import.meta.url));
    worker.onmessage = (e) => {
      const { nr, von, nach, wert, gespieltWert, fehler } = e.data;
      const fertig = offen.get(nr);
      offen.delete(nr);
      if (fertig) fertig(fehler ? null : { from: von, to: nach, wert, gespieltWert });
    };
  }
  return worker;
}

/** Fragt die Engine nach einem Zug für die Stellung (FEN). */
function frageEngine(fen, { level, randomness = 0, tiefe, analyse = false, gespielt }) {
  return new Promise((fertig) => {
    const nr = ++nummer;
    offen.set(nr, fertig);
    holeWorker().postMessage({ nr, fen, level, randomness, tiefe, analyse, gespielt });
  });
}

/**
 * Zug des Computers. spiel = chess.js-Objekt.
 * Antwort: { from, to, promotion } – oder null.
 */
export async function computerZug(spiel, stufeNr) {
  const st = STUFEN[stufeNr - 1] ?? STUFEN[0];
  const zuege = spiel.moves({ verbose: true });
  if (!zuege.length) return null;
  if (st.zufall && Math.random() < st.zufall) {
    const z = zuege[Math.floor(Math.random() * zuege.length)];
    return { from: z.from, to: z.to, promotion: z.promotion };
  }
  const z = await frageEngine(spiel.fen(), st);
  return z && { ...z, promotion: 'q' }; // null = abgebrochen oder Fehler

}

/** Ein guter Zug als Tipp für den Menschen (immer ordentlich stark). */
export async function tippZug(spiel) {
  return frageEngine(spiel.fen(), { level: 4, randomness: 0 });
}

/**
 * Für die Partieanalyse: bester Zug und Bewertung einer Stellung.
 * gespielt: der wirklich gespielte Zug, z. B. 'e2e4'.
 * Antwort: { from, to, wert, gespieltWert } – in Hundertstel-Bauern aus
 * Sicht dessen, der am Zug ist. Matt = sehr große Zahl (±999999).
 */
export function bewerte(fen, gespielt) {
  return frageEngine(fen, { level: 4, analyse: true, gespielt });
}

/** Alle laufenden Anfragen vergessen (z. B. nach Zurücknehmen). */
export function vergiss() {
  offen.forEach((fertig) => fertig(null));
  offen.clear();
}
