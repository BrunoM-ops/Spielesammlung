// ============================================================
//  DARTS – Zielen (ohne Anzeige, für Maus, Finger, Tasten und Controller gleich)
//
//  Halten = zielen, Loslassen = werfen. Der Pfeil landet zufällig irgendwo im Kreis.
//    antippen      riesiger Kreis über viele Zahlen, ein Treffer ist Glückssache
//    kurz halten   der Kreis schrumpft schnell etwa auf ein Zahlenfeld, das Pendeln beginnt
//    lange halten  winziger Kreis, aber jetzt pendelt das Fadenkreuz weit und schnell
//  Beim Pendeln kommt das Fadenkreuz immer wieder genau am Ziel vorbei:
//  Wer im richtigen Moment loslässt, trifft.
//
//  Alle Maße in Millimetern auf der Scheibe, Zeiten in Sekunden.
// ============================================================

export const HAND = {
  //    Kreis: Anfang → Ende, dauer bis er klein ist | Pendeln: Weite Anfang → Ende, Schwünge pro Sekunde Anfang → Ende
  1: { kreis: [105, 5], dauer: 1.5, weite: [4, 36], tempo: [0.35, 0.75] },
  2: { kreis: [120, 4], dauer: 1.7, weite: [6, 54], tempo: [0.4, 1] },
  3: { kreis: [135, 3], dauer: 1.9, weite: [8, 72], tempo: [0.45, 1.3] },
};
const ANTIPPEN = 0.2;            // so lange bleibt der Kreis riesig: Antippen allein reicht nicht
export const NACHFUEHREN = 45;   // so schnell (mm/s) lässt sich das Ziel beim Halten noch verschieben

const zwischen = ([a, b], t) => a + (b - a) * Math.min(1, Math.max(0, t));

/** Neuer Wurf. Jeder pendelt etwas anders, damit man den Takt nicht auswendig lernt. */
export const neueHand = () => ({
  t: 0,
  phase: Math.random() * 2 * Math.PI,
  richtung: Math.random() * 2 * Math.PI,
  eigen: 0.88 + Math.random() * 0.24,
});

/** Größe des Kreises: erst riesig, dann schrumpft er schnell und wird zum Schluss langsam genau. */
export function kreis(hand, stufe) {
  const { kreis: [anfang, ende], dauer } = HAND[stufe];
  const rest = 1 - Math.min(1, Math.max(0, (hand.t - ANTIPPEN) / (dauer - ANTIPPEN)));
  return ende + (anfang - ende) * rest ** 3;
}
export const istGenau = (hand, stufe) => hand.t >= HAND[stufe].dauer;

export function halteWeiter(hand, dt, stufe) {
  const h = HAND[stufe];
  hand.t += dt;
  const schritt = 2 * Math.PI * zwischen(h.tempo, hand.t / h.dauer) * hand.eigen * dt;
  hand.phase += schritt;
  hand.richtung += schritt * 0.22;   // die Pendelrichtung dreht sich langsam mit
}

/** So weit ist das Fadenkreuz gerade vom Ziel weg. */
export function pendeln(hand, stufe) {
  const h = HAND[stufe];
  const w = zwischen(h.weite, hand.t / h.dauer) * Math.sin(hand.phase);
  return { x: w * Math.cos(hand.richtung), y: w * Math.sin(hand.richtung) };
}

/** Zufälliger Punkt im Kreis um (x, y). */
export function landung({ x, y }, radius) {
  const r = radius * Math.sqrt(Math.random()), w = Math.random() * 2 * Math.PI;
  return { x: x + r * Math.cos(w), y: y + r * Math.sin(w) };
}
