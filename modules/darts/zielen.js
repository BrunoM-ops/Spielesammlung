// ============================================================
//  DARTS – Zielen (ohne Anzeige, für Maus, Finger, Tasten und Controller gleich)
//
//  Halten = zielen, Loslassen = werfen. Der Pfeil landet zufällig irgendwo im Kreis.
//    kurz halten   großer Kreis (größer als ein Zahlenfeld), das Fadenkreuz ist ruhig
//    lange halten  winziger Kreis, aber das Fadenkreuz pendelt immer weiter und schneller
//  Beim Pendeln kommt das Fadenkreuz immer wieder genau am Ziel vorbei:
//  Wer im richtigen Moment loslässt, trifft.
//
//  Alle Maße in Millimetern auf der Scheibe, Zeiten in Sekunden.
// ============================================================

export const HAND = {
  //    Kreis: Anfang → Ende, dauer bis er klein ist | Pendeln: Weite Anfang → Ende, Schwünge pro Sekunde Anfang → Ende
  1: { kreis: [48, 5], dauer: 1.5, weite: [4, 36], tempo: [0.35, 0.75] },
  2: { kreis: [56, 4], dauer: 1.7, weite: [6, 54], tempo: [0.4, 1] },
  3: { kreis: [64, 3], dauer: 1.9, weite: [8, 72], tempo: [0.45, 1.3] },
};
const PENDEL_VOLL = 1.5;         // nach dauer × 1,5 pendelt es am stärksten
export const NACHFUEHREN = 45;   // so schnell (mm/s) lässt sich das Ziel beim Halten noch verschieben

const zwischen = ([a, b], t) => a + (b - a) * Math.min(1, Math.max(0, t));

/** Neuer Wurf. Jeder pendelt etwas anders, damit man den Takt nicht auswendig lernt. */
export const neueHand = () => ({
  t: 0,
  phase: Math.random() * 2 * Math.PI,
  richtung: Math.random() * 2 * Math.PI,
  eigen: 0.88 + Math.random() * 0.24,
});

export const kreis = (hand, stufe) => zwischen(HAND[stufe].kreis, hand.t / HAND[stufe].dauer);
export const istGenau = (hand, stufe) => hand.t >= HAND[stufe].dauer;

export function halteWeiter(hand, dt, stufe) {
  const h = HAND[stufe];
  hand.t += dt;
  const schritt = 2 * Math.PI * zwischen(h.tempo, hand.t / (h.dauer * PENDEL_VOLL)) * hand.eigen * dt;
  hand.phase += schritt;
  hand.richtung += schritt * 0.22;   // die Pendelrichtung dreht sich langsam mit
}

/** So weit ist das Fadenkreuz gerade vom Ziel weg. */
export function pendeln(hand, stufe) {
  const h = HAND[stufe];
  const w = zwischen(h.weite, hand.t / (h.dauer * PENDEL_VOLL)) * Math.sin(hand.phase);
  return { x: w * Math.cos(hand.richtung), y: w * Math.sin(hand.richtung) };
}

/** Zufälliger Punkt im Kreis um (x, y). */
export function landung({ x, y }, radius) {
  const r = radius * Math.sqrt(Math.random()), w = Math.random() * 2 * Math.PI;
  return { x: x + r * Math.cos(w), y: y + r * Math.sin(w) };
}
