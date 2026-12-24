// ============================================================
//  KARTENDECK – Farben, Werte, Mischen
//
//  Eine Karte ist überall nur eine Zahl von 0 bis 51:
//    Zahl = Farbe * 13 + (Wert - 1)
//    Farbe: 0 Kreuz, 1 Pik, 2 Herz, 3 Karo     Wert: 1 Ass, 2…10, 11 Bube, 12 Dame, 13 König
//  Bei mehreren Decks geht es mit 52, 53 … weiter (zweites Kreuz-Ass = 52).
//  Dadurch bleiben Spielstände winzig und jedes Kartenspiel nutzt dieselben Bilder.
// ============================================================

export const FARBEN = [
  { id: 'kreuz', name: 'Kreuz', rot: false },
  { id: 'pik', name: 'Pik', rot: false },
  { id: 'herz', name: 'Herz', rot: true },
  { id: 'karo', name: 'Karo', rot: true },
];
const WERTE = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'];
const WERTNAMEN = { 1: 'Ass', 11: 'Bube', 12: 'Dame', 13: 'König' };

/** Das Bild des Jokers. Spiele mit Jokern geben ihnen eigene Nummern (104, 105 …) und zeigen dieses Bild. */
export const JOKER = 200;

export const farbe = (k) => Math.floor((k % 52) / 13);
export const wert = (k) => (k % 13) + 1;
export const istRot = (k) => farbe(k) >= 2;
export const karte = (f, w) => f * 13 + w - 1;
export const wertZeichen = (w) => WERTE[w];
/** „Herz-Dame“, „Pik 7“ */
export const kartenName = (k) => {
  if (k === JOKER) return 'Joker';
  const w = wert(k), f = FARBEN[farbe(k)].name;
  return WERTNAMEN[w] ? `${f}-${WERTNAMEN[w]}` : `${f} ${w}`;
};

/** Neues Kartendeck (oder mehrere), unsortiert gemischt wird erst mit mische(). */
export const neuesDeck = (anzahl = 1) => Array.from({ length: 52 * anzahl }, (_, i) => i);

/** Gleichmäßiger Zufall 0 … n-1, ohne Bevorzugung einzelner Karten. */
function zufall(n) {
  const grenze = Math.floor(2 ** 32 / n) * n, feld = new Uint32Array(1);
  do crypto.getRandomValues(feld); while (feld[0] >= grenze);
  return feld[0] % n;
}

/** Ehrlich mischen (Fisher-Yates). Kein Spiel darf danach noch Karten austauschen. */
export function mische(karten) {
  const k = [...karten];
  for (let i = k.length - 1; i > 0; i--) {
    const j = zufall(i + 1);
    [k[i], k[j]] = [k[j], k[i]];
  }
  return k;
}
