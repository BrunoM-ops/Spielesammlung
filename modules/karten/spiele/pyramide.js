// ============================================================
//  PYRAMIDE – Regeln, Löser, Erklärung und Tutorial
//  Stapelnamen: p0…p27 = Pyramide (von oben nach unten), stapel, ablage, weg = abgeräumt
// ============================================================

import { neuesDeck, mische, wert, karte } from '../deck.js';
import { legespiel, ZU, nr, oben } from '../legespiel.js';
import { suche } from '../suche.js';
import { HOEHE } from '../tisch.js';

const ANZAHL = 28;
const FELDER = Array.from({ length: ANZAHL }, (_, i) => `p${i}`);
const ZEILE = [], SPALTE = [];
for (let r = 0; r < 7; r++) for (let c = 0; c <= r; c++) { ZEILE.push(r); SPALTE.push(c); }
/** Die zwei Karten, die auf Karte i liegen. */
const drauf = (i) => (ZEILE[i] === 6 ? [] : [i + ZEILE[i] + 1, i + ZEILE[i] + 2]);
const STUFEN = { 1: 0, 2: 3, 3: 2 };       // wie oft man durch den Stapel darf, 0 = beliebig
const paar = (a, b) => (b === undefined ? wert(a) === 13 : wert(a) + wert(b) === 13);

// ---------- Löser ----------
//  Kurzform: p Pyramide (Karte oder -1), d Stapel + Ablage, q Karten in der Ablage, r Runde
function zuege(z) {
  const neu = [], frei = [];
  for (let i = 0; i < ANZAHL; i++) if (z.p[i] >= 0 && drauf(i).every((j) => z.p[j] < 0)) frei.push(i);
  const ohne = (...i) => z.p.map((k, j) => (i.includes(j) ? -1 : k));
  const erreichbar = [], da = new Set();
  let q = z.q, r = z.r, n = 0;
  if (q > 0) { erreichbar.push([q, 0, r]); da.add(q); }
  for (let runde = 0; runde < 2 && z.d.length; runde++) {
    while (q < z.d.length) { q++; n++; if (!da.has(q)) { da.add(q); erreichbar.push([q, n, r]); } }
    if (z.runden && r + 1 >= z.runden) break;
    q = 0; r++; n++;
  }
  for (const [pos, blaettern, runde] of erreichbar.reverse()) {
    const k = z.d[pos - 1], vor = Array.from({ length: blaettern }, () => ({ art: 'stapel' }));
    const nimm = (p, von) => neu.push({ z: { ...z, p, d: z.d.filter((_, i) => i !== pos - 1), q: pos - 1, r: runde }, tue: [...vor, { art: 'weg', von }] });
    if (wert(k) === 13) { nimm(z.p, ['ablage']); continue; }
    for (const i of frei) if (paar(k, z.p[i])) nimm(ohne(i), ['ablage', `p${i}`]);
  }
  frei.forEach((i, a) => {
    if (wert(z.p[i]) === 13) neu.push({ z: { ...z, p: ohne(i) }, tue: [{ art: 'weg', von: [`p${i}`] }] });
    for (const j of frei.slice(a + 1)) if (paar(z.p[i], z.p[j])) neu.push({ z: { ...z, p: ohne(i, j) }, tue: [{ art: 'weg', von: [`p${i}`, `p${j}`] }] });
  });
  return neu;
}
const loeser = {
  zuege,
  name: (z) => `${z.p.map((k) => (k < 0 ? 0 : 1)).join('')}|${z.d.join('.')}|${z.q}|${z.runden ? z.r : ''}`,
  rest(z) {
    const uebrig = z.p.filter((k) => k >= 0);
    if (!uebrig.length) return 0;
    // Fehlt einer Karte jeder Partner, ist die Lage verloren
    const anzahl = Array(14).fill(0), imSpiel = Array(14).fill(0);
    for (const k of uebrig) { anzahl[wert(k)]++; imSpiel[wert(k)]++; }
    for (const k of z.d) imSpiel[wert(k)]++;
    let r = uebrig.length * 5 + z.r * 4;
    for (let w = 1; w <= 12; w++) if (anzahl[w] > imSpiel[13 - w]) r += 500;
    return r;
  },
};
const kurzform = (st) => ({
  p: FELDER.map((n) => st.s[n][0] ?? -1), d: [...st.s.ablage, ...st.s.stapel.map(nr).reverse()], q: st.s.ablage.length, r: st.runde, runden: st.runden,
});
export const loese = (st, grenze) => suche(kurzform(st), loeser, grenze);

// ---------- Regeln ----------
export function austeilen(einst) {
  const runden = STUFEN[einst.stufe] ?? 0, bis = Date.now() + 2500;
  let st;
  do {
    const deck = mische(neuesDeck()), s = { weg: [], ablage: [] };
    for (const n of FELDER) s[n] = [deck.pop()];
    s.stapel = deck.map((k) => k + ZU);
    st = { s, runden, runde: 0 };
    if (loese(st, 1500).weg) return { ...st, loesbar: true };
  } while (Date.now() < bis);
  return st;
}
function wende(st, a) {
  const { s } = st;
  if (a.art === 'weg') {
    for (const n of a.von) { s.weg.push(s[n].pop()); st.punkte += 5; }
  } else if (s.stapel.length) s.ablage.push(nr(s.stapel.pop()));
  else {
    s.stapel = s.ablage.reverse().map((k) => k + ZU);
    s.ablage = [];
    st.runde++;
  }
}
function greifbar(st, name, i) {
  if (name === 'ablage') return i === st.s.ablage.length - 1;
  return name[0] === 'p' && drauf(Number(name.slice(1))).every((j) => !st.s[`p${j}`].length);
}
const nochmal = (st) => st.s.ablage.length > 0 && (!st.runden || st.runde + 1 < st.runden);

// ---------- Tutorial ----------
const K = (f, w) => karte(['kreuz', 'pik', 'herz', 'karo'].indexOf(f), w);
const uebung = {
  s: {
    ...Object.fromEntries(FELDER.map((n) => [n, []])), weg: [], ablage: [],
    p0: [K('herz', 5)], p1: [K('pik', 11)], p2: [K('karo', 6)], p3: [K('kreuz', 13)], p4: [K('herz', 9)], p5: [K('karo', 4)],
    stapel: [K('karo', 8), K('kreuz', 7), K('pik', 3), K('herz', 2)].map((k) => k + ZU),
  },
  punkte: 0, zuege: 0, runden: 0, runde: 0,
};
const nimmt = (...n) => (a) => a.art === 'weg' && a.von.length === n.length && n.every((x) => a.von.includes(x));
const deckt = (a) => a.art === 'stapel';

export default legespiel({
  id: 'pyramide', name: 'Pyramide', kurz: 'Paare finden, die 13 ergeben', symbol: [K('herz', 6), K('kreuz', 13), K('karo', 7)],
  nachziehstapel: 'stapel',
  stufen: [[1, 'Leicht', 'beliebig oft'], [2, 'Mittel', '3 Runden'], [3, 'Schwer', '2 Runden']],
  stufenText: {
    1: 'Du darfst den Stapel so oft durchgehen, wie du möchtest.',
    2: 'Du darfst dreimal durch den Stapel gehen.',
    3: 'Nur zwei Runden durch den Stapel. Überlege gut, welche Karte du wofür nimmst.',
  },
  regeln: [
    '<b>Ziel:</b> Räume die ganze Pyramide ab.',
    '<b>Paare:</b> Nimm immer zwei Karten weg, die zusammen 13 ergeben: zum Beispiel 10 und 3 oder 6 und 7.',
    '<b>Werte:</b> Das Ass zählt 1, der Bube 11, die Dame 12. Der König zählt 13 und geht allein weg.',
    '<b>Frei</b> ist eine Karte erst, wenn keine andere mehr auf ihr liegt.',
    '<b>Stapel oben links:</b> Tippe darauf, um eine neue Karte aufzudecken. Auch sie darf Teil eines Paars sein.',
    '<b>Bedienung:</b> Tippe erst die eine, dann die andere Karte an. Oder zieh eine auf die andere.',
    '<b>Punkte:</b> 5 für jede abgeräumte Karte.',
    '<b>Gemischt wird ehrlich.</b> Vor dem Austeilen sucht der Computer nach einem Weg, der aufgeht. Findet er keinen, mischt er neu.',
  ],
  tutorial: [
    { lade: uebung, text: 'Willkommen bei Pyramide! Du räumst die Karten weg, immer zwei zusammen, die 13 ergeben.' },
    { text: 'Der König zählt schon allein 13. Tippe ihn an, dann ist er weg.', zeige: [K('kreuz', 13)], erlaubt: nimmt('p3') },
    { text: '9 und 4 ergeben 13. Tippe erst die eine und dann die andere Karte an.', zeige: [K('herz', 9), K('karo', 4)], erlaubt: nimmt('p4', 'p5') },
    { text: 'Jetzt sind Bube und 6 frei. Der Bube zählt 11, es fehlt also eine 2. Tippe oben links auf den Stapel.', zeige: [K('herz', 2)], erlaubt: deckt },
    { text: 'Da ist die 2! Zieh sie auf den Buben oder tippe beide an.', zeige: [K('herz', 2), K('pik', 11)], erlaubt: nimmt('ablage', 'p1') },
    { text: 'Für die 6 brauchst du eine 7. Decke weiter auf.', zeige: [K('pik', 3)], erlaubt: deckt },
    { text: 'Eine 3 hilft hier nicht. Decke noch eine Karte auf.', zeige: [K('kreuz', 7)], erlaubt: deckt },
    { text: '6 und 7, das passt!', zeige: [K('kreuz', 7), K('karo', 6)], erlaubt: nimmt('ablage', 'p2') },
    { text: 'Nur noch die 5 an der Spitze. Decke die letzte Karte auf.', zeige: [K('karo', 8)], erlaubt: deckt },
    { text: '5 und 8 ergeben 13. Räum die Spitze ab!', zeige: [K('karo', 8), K('herz', 5)], erlaubt: nimmt('ablage', 'p0') },
    { text: 'Geschafft, so geht Pyramide! Oben helfen dir der Pfeil zum Zurücknehmen und die Lampe für einen Tipp.' },
  ],
  austeilen, wende, loese, greifbar, paar,
  passt: () => false,
  ziele: () => [],
  stapelAktion: (st, name) => (name === 'stapel' && (st.s.stapel.length || nochmal(st)) ? { art: 'stapel' } : null),
  sperre: () => 'Der Stapel ist aufgebraucht',
  ende(st) {
    if (st.s.stapel.length || nochmal(st)) return '';
    const frei = [...FELDER, 'ablage'].filter((n) => st.s[n].length && greifbar(st, n, st.s[n].length - 1)).map((n) => oben(st.s[n]));
    return frei.some((a, i) => paar(a) || frei.slice(i + 1).some((b) => paar(a, b))) ? '' : 'Kein Paar mehr übrig';
  },
  stellung: (st) => JSON.stringify([st.s, st.runde]),
  zielText: () => '',
  gewonnen: (st) => FELDER.every((n) => !st.s[n].length),
  aufraeumen: () => null,
  layout(st, b, h) {
    const w = Math.floor(Math.min(b / 7.7, h / 5.15, 150)), breit = Math.min(w * 1.1, (b - w) / 6.05), stufe = Math.min(w * 0.62, (h - w * HOEHE - 10) / 6);
    const x0 = b / 2 - w / 2, y0 = 4, links = x0 - 3 * breit;
    return {
      w,
      plaetze: [
        { id: 'stapel', x: links, y: y0, text: nochmal(st) ? '↻' : '✕', tipp: !st.s.stapel.length && nochmal(st) },
        { id: 'weg', x: x0 + 3 * breit, y: y0 },
      ],
      z: (name) => (name[0] === 'p' ? ZEILE[Number(name.slice(1))] * 2 : 0),
      ort(name, i) {
        if (name === 'stapel') return { x: links + Math.min(3, Math.floor(i / 8)), y: y0 - Math.min(3, Math.floor(i / 8)) };
        if (name === 'ablage') return { x: links + breit, y: y0 };
        if (name === 'weg') return { x: x0 + 3 * breit, y: y0 };
        const n = Number(name.slice(1));
        return { x: x0 + (SPALTE[n] - ZEILE[n] / 2) * breit, y: y0 + ZEILE[n] * stufe };
      },
    };
  },
});
