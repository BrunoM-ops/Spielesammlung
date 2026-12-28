// ============================================================
//  MAU-MAU gegen drei Computergegner
//
//  Stand: { spieler: [{ h: [Karten], punkte, tat }], ablage (letzte = oben), stapel (letzte = nächste),
//           dran, start, runde, wunsch: null | Farbe, strafe (so viele zieht der Nächste), gezogen,
//           fertig: [Plätze in der Reihenfolge, in der sie fertig wurden],
//           fehlt: [[Farben, bei denen jemand ziehen musste]], phase: 'spiel' | 'runde', schluss }
//    Platz 0 ist der Mensch.
//  Aktionen: { art: 'leg', karte, wunsch? } | 'ziehen' | 'passen' (nach dem Ziehen) | 'weiter' (nächste Runde)
//
//  Hausregeln (st.regeln) stehen unten in HAUSREGELN. Was sie bewirken, steht in passt() und ziehe().
// ============================================================

import { mische, farbe, wert, karte, kartenName, FARBEN } from '../deck.js';
import { GEGNER } from '../gegner.js';
import { HOEHE } from '../tisch.js';
import { zeichenSvg } from '../kartenbilder.js';

const KARTEN = Array.from({ length: 52 }, (_, i) => i).filter((k) => wert(k) >= 7 || wert(k) === 1);
const BUBE = 11, GRENZE = 100, ZIEL = 10;
const istBube = (k) => wert(k) === BUBE;
/** Minuspunkte für eine Karte, die am Ende noch auf der Hand ist */
export const kostet = (k) => ({ 1: 11, 11: 20, 12: 10, 13: 10 }[wert(k)] ?? wert(k));
const summe = (h) => h.reduce((s, k) => s + kostet(k), 0);
const oben = (s) => s.ablage[s.ablage.length - 1];

export const HAUSREGELN = [
  { id: 'ende', name: 'Ende der Runde', text: 'Ist nach dem ersten Mau-Mau Schluss, oder spielen die anderen weiter, bis der Letzte feststeht? Dann gibt es Punkte für den Platz: 3, 2, 1 und 0.', standard: 'erster', wahl: [['erster', 'Beim ersten Mau-Mau'], ['alle', 'Bis zum Letzten spielen']] },
  { id: 'bube', name: 'Bube als Allesleger', text: 'Darf der Bube auf jede Karte? Eine Farbe wünschen darf man sich immer.', standard: 'immer', wahl: [['immer', 'Passt auf alles'], ['farbe', 'Nur bei gleicher Farbe']] },
  { id: 'bubeAufBube', name: 'Bube auf Bube', text: 'Manche sagen: „Bube auf Bube stinkt.“ Dann ist es verboten.', standard: true, wahl: [[true, 'Erlaubt'], [false, 'Verboten']] },
  { id: 'aussetzen', name: 'Aussetzen', text: 'Bei welcher Karte muss der Nächste aussetzen?', standard: 8, wahl: [[8, 'Bei der 8'], [1, 'Beim Ass'], [0, 'Nie']] },
  { id: 'verlaengern', name: '7 verlängern', text: 'Darf man auf eine 7 eine weitere 7 legen? Dann muss der Nächste vier Karten ziehen, dann sechs, dann acht.', standard: true, wahl: [[true, 'Erlaubt'], [false, 'Verboten']] },
  { id: 'sofort', name: 'Nach dem Ziehen', text: 'Du hast gezogen, und jetzt passt etwas. Darfst du es sofort legen?', standard: true, wahl: [[true, 'Sofort legen'], [false, 'Erst nächstes Mal']] },
  { id: 'karten', name: 'Karten am Anfang', text: 'Mit mehr Karten dauert eine Runde länger.', standard: 5, wahl: [[4, '4'], [5, '5'], [6, '6']] },
];
const UEBLICH = Object.fromEntries(HAUSREGELN.map((h) => [h.id, h.standard]));
/** Wird weitergespielt, bis der Letzte feststeht? */
const bisLetzter = (st) => st.regeln.ende === 'alle';

/** Darf Karte k jetzt gelegt werden? (s: Stand oder Sicht) */
export function passt(k, s) {
  if (s.strafe) return s.regeln.verlaengern && wert(k) === 7;
  if (istBube(k) && istBube(oben(s))) return s.regeln.bubeAufBube;
  if (istBube(k) && s.regeln.bube === 'immer') return true;
  if (s.wunsch !== null) return farbe(k) === s.wunsch;
  return farbe(k) === farbe(oben(s)) || wert(k) === wert(oben(s));
}

// ============================================================
//  ABLAUF (ohne Anzeige, damit man ihn auch so prüfen kann)
// ============================================================
export const neuePartie = (anzahl = 4, regeln = UEBLICH) => ({
  regeln: { ...regeln },
  spieler: Array.from({ length: anzahl }, () => ({ h: [], punkte: 0, tat: '' })), start: Math.floor(Math.random() * anzahl), runde: 0,
});
export function teileAus(st) {
  const deck = mische(KARTEN);
  for (const s of st.spieler) { s.h = deck.splice(-st.regeln.karten); s.tat = ''; }
  Object.assign(st, { ablage: deck.splice(-1), stapel: deck, dran: st.start, wunsch: null, strafe: 0, gezogen: false, fertig: [], fehlt: st.spieler.map(() => []), phase: 'spiel', schluss: null });
  st.runde++;
  st.start = (st.start + 1) % st.spieler.length;
}
/** Der Nächste, der noch Karten hat */
function naechster(st, i) {
  const n = st.spieler.length;
  for (let j = 1; j < n; j++) if (st.spieler[(i + j) % n].h.length) return (i + j) % n;
  return i;
}

/** Karten vom Stapel nehmen. Ist er leer, wird die Ablage (ohne oberste Karte) neu gemischt. */
function nimm(st, p, anzahl) {
  for (let n = 0; n < anzahl; n++) {
    if (!st.stapel.length) st.stapel = mische(st.ablage.splice(0, st.ablage.length - 1));
    if (!st.stapel.length) return;          // alle Karten sind auf den Händen
    st.spieler[p].h.push(st.stapel.pop());
  }
}

export function ziehe(st, a) {
  const p = st.dran, s = st.spieler[p];
  if (a.art === 'leg') {
    s.h = s.h.filter((k) => k !== a.karte);
    st.ablage.push(a.karte);
    st.wunsch = istBube(a.karte) ? a.wunsch ?? null : null;
    s.tat = `legt ${kartenName(a.karte)}`;
    if (st.wunsch !== null) s.tat = `wünscht sich ${FARBEN[st.wunsch].name}`;
    if (!s.h.length) {
      (st.fertig ??= []).push(p);
      if (!bisLetzter(st) || st.spieler.filter((x) => x.h.length).length === 1) { beendeRunde(st, st.fertig[0]); return; }
    }
    let n = naechster(st, p);
    if (wert(a.karte) === 7) st.strafe += 2;
    if (wert(a.karte) === st.regeln.aussetzen) { st.spieler[n].tat = 'setzt aus'; n = naechster(st, n); }
    st.dran = n;
    st.gezogen = false;
    return;
  }
  if (a.art === 'ziehen') {
    if (st.strafe) {
      s.tat = `zieht ${st.strafe} Karten`;
      nimm(st, p, st.strafe);
      st.strafe = 0;
      st.fehlt[p] = [];
    } else {
      s.tat = 'zieht eine Karte';
      st.fehlt[p] = [...new Set([...st.fehlt[p], st.wunsch ?? farbe(oben(st))])];
      nimm(st, p, 1);
      // Passt jetzt etwas, darf man es gleich noch legen
      if (st.regeln.sofort && s.h.some((k) => passt(k, st))) { st.gezogen = true; return; }
    }
  }
  st.dran = naechster(st, p);
  st.gezogen = false;
}
function beendeRunde(st, wer) {
  const n = st.spieler.length;
  // Bis zum Letzten: Plätze bringen Punkte. Sonst zählen die Karten auf der Hand als Minuspunkte.
  if (bisLetzter(st)) st.fertig.push(st.spieler.findIndex((s) => s.h.length));
  const dazu = st.spieler.map((s, i) => (bisLetzter(st) ? n - 1 - st.fertig.indexOf(i) : summe(s.h)));
  st.spieler.forEach((s, i) => { s.punkte += dazu[i]; });
  st.phase = 'runde';
  st.schluss = { wer, dazu };
}
export const vorbei = (st) => st.spieler.some((s) => s.punkte >= (bisLetzter(st) ? ZIEL : GRENZE));

/** Nur das, was ein Mensch auf Platz i sehen und sich merken könnte. Reihenfolge der anderen: ab dem Nächsten. */
export function sichtVon(st, i) {
  const andere = st.spieler.map((_, n) => (i + 1 + n) % st.spieler.length).slice(0, -1).filter((n) => st.spieler[n].h.length);
  return {
    regeln: st.regeln, hand: [...st.spieler[i].h], ablage: [...st.ablage], wunsch: st.wunsch, strafe: st.strafe, gezogen: st.gezogen,
    stapel: st.stapel.length, andere: andere.map((n) => st.spieler[n].h.length), fehlt: andere.map((n) => [...st.fehlt[n]]),
  };
}

// ============================================================
//  DENKEN – bekommt nur die Sicht von oben
// ============================================================
/** Farbe, von der nach dem Legen am meisten auf der Hand ist */
function lieblingsfarbe(hand) {
  const n = [0, 0, 0, 0];
  for (const k of hand) if (!istBube(k)) n[farbe(k)] += 1 + kostet(k) / 100;
  return n.indexOf(Math.max(...n));
}
/** Gute Faustregeln: Buben aufheben, bei der eigenen starken Farbe bleiben, 7 und Aussetzen gegen fast leere Hände */
function faustregel(s) {
  let beste = null, wertung = -Infinity;
  for (const k of s.hand) {
    if (!passt(k, s)) continue;
    let w = kostet(k) / 20;
    for (const x of s.hand) if (x !== k) w += (farbe(x) === farbe(k) ? 2 : 0) + (wert(x) === wert(k) ? 1 : 0);
    if (istBube(k)) w = s.andere[0] <= 2 ? 3 : -6;
    if (wert(k) === 7 || wert(k) === s.regeln.aussetzen) w += s.andere[0] <= 2 ? 6 : 1;
    if (w > wertung) { wertung = w; beste = k; }
  }
  if (beste === null) return { art: s.gezogen ? 'passen' : 'ziehen' };
  return { art: 'leg', karte: beste, wunsch: istBube(beste) ? lieblingsfarbe(s.hand.filter((k) => k !== beste)) : undefined };
}
/** Alle erlaubten Züge, beim Buben mit jeder Farbe, die man selbst noch hat */
function moeglich(s) {
  const zuege = [];
  for (const k of s.hand) {
    if (!passt(k, s)) continue;
    if (!istBube(k)) { zuege.push({ art: 'leg', karte: k }); continue; }
    const farben = [...new Set(s.hand.filter((x) => !istBube(x)).map(farbe))];
    for (const f of farben.length ? farben : [farbe(k)]) zuege.push({ art: 'leg', karte: k, wunsch: f });
  }
  return zuege;
}
/** Einen möglichen Tisch erfinden: unbekannte Karten zufällig verteilen, aber zu dem passend, was man gesehen hat */
function erfinde(s) {
  const bekannt = new Set([...s.hand, ...s.ablage]);
  const rest = KARTEN.filter((k) => !bekannt.has(k));
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const spieler = [{ h: [...s.hand], punkte: 0 }];
  s.andere.forEach((anzahl, n) => {
    const h = [];
    // Wer bei Herz ziehen musste, hat wahrscheinlich kein Herz und keinen Buben
    for (let i = rest.length - 1; i >= 0 && h.length < anzahl; i--) if (!s.fehlt[n].length || (!istBube(rest[i]) && !s.fehlt[n].includes(farbe(rest[i])))) h.push(...rest.splice(i, 1));
    while (h.length < anzahl) h.push(rest.pop());
    spieler.push({ h, punkte: 0 });
  });
  // Vorausgedacht wird immer nur bis zum nächsten Mau-Mau, alles danach ist zu ungewiss
  return { regeln: { ...s.regeln, ende: 'erster' }, spieler, ablage: [...s.ablage], stapel: rest, dran: 0, wunsch: s.wunsch, strafe: s.strafe, gezogen: s.gezogen, fertig: [], fehlt: spieler.map(() => []), phase: 'spiel' };
}
/** Profis spielen in Gedanken viele mögliche Runden zu Ende und nehmen den Zug, der im Schnitt am besten war. */
function vorausdenken(s, zuege) {
  const gut = zuege.map(() => 0);
  for (let n = 0; n < 160; n++) {
    const tisch = JSON.stringify(erfinde(s));
    zuege.forEach((a, i) => {
      const st = JSON.parse(tisch);
      ziehe(st, a);
      for (let z = 0; st.phase === 'spiel' && z < 80; z++) ziehe(st, faustregel(sichtVon(st, st.dran)));
      const p = st.spieler.map((x) => summe(x.h)), andere = p.slice(1).reduce((x, y) => x + y, 0) / (p.length - 1);
      gut[i] += andere - p[0];
    });
  }
  return zuege[gut.indexOf(Math.max(...gut))];
}

export function denke(sicht, stufe) {
  const zuege = moeglich(sicht);
  if (!zuege.length) return { art: sicht.gezogen ? 'passen' : 'ziehen' };
  // Anfänger legen einfach irgendetwas, das passt, und übersehen manchmal, dass etwas passt
  if (stufe === 1 && !sicht.strafe && !sicht.gezogen && Math.random() < 0.2) return { art: 'ziehen' };
  // Mittel macht ab und zu einen Fehler, Schwer nie
  if (stufe === 1 || (stufe === 2 && Math.random() < 0.15)) return zuege[Math.floor(Math.random() * zuege.length)];
  if (stufe === 2 || zuege.length === 1) return faustregel(sicht);
  return vorausdenken(sicht, zuege);
}

// ============================================================
//  TUTORIAL (mit festen Karten und festen Zügen der Gegner)
// ============================================================
const K = (f, w) => karte(['kreuz', 'pik', 'herz', 'karo'].indexOf(f), w);
const leg = (f, w) => ({ art: 'leg', karte: K(f, w) });
const uebung = {
  regeln: UEBLICH,
  spieler: [
    { h: [K('karo', 7), K('herz', 8), K('herz', 13), K('pik', 11)], punkte: 0, tat: '' },
    { h: [K('herz', 9), K('pik', 9), K('pik', 13), K('karo', 13), K('kreuz', 1)], punkte: 0, tat: '' },
    { h: [K('karo', 9), K('herz', 10), K('pik', 8), K('herz', 1), K('kreuz', 13)], punkte: 0, tat: '' },
    { h: [K('kreuz', 9), K('herz', 12), K('pik', 1), K('karo', 1), K('pik', 10)], punkte: 0, tat: '' },
  ],
  ablage: [K('karo', 10)],
  stapel: [K('kreuz', 7), K('kreuz', 8), K('kreuz', 10), K('kreuz', 11), K('kreuz', 12), K('pik', 7), K('herz', 11), K('karo', 11), K('herz', 7), K('pik', 12), K('karo', 12), K('karo', 8)],
  dran: 0, start: 1, runde: 1, wunsch: null, strafe: 0, gezogen: false, fehlt: [[], [], [], []], phase: 'spiel', schluss: null,
  drehbuch: [{ art: 'ziehen' }, leg('karo', 9), leg('kreuz', 9), leg('herz', 9), leg('herz', 10), leg('herz', 12), leg('pik', 8), leg('pik', 13), leg('kreuz', 13), { art: 'ziehen' }],
};
const legt = (f, w) => (a) => a.art === 'leg' && a.karte === K(f, w);

export default {
  id: 'maumau', name: 'Mau-Mau', kurz: 'Werde deine Karten als Erster los', symbol: [K('karo', 7), K('pik', 11), K('herz', 8)],
  stufen: [[1, 'Leicht', 'legen drauflos'], [2, 'Mittel', 'spielen überlegt'], [3, 'Schwer', 'denken voraus']],
  stufenText: {
    1: 'Deine Gegner legen irgendeine Karte, die passt, und übersehen manchmal eine. Deine passenden Karten stehen etwas hoch, und die Lampe hilft dir.',
    2: 'Deine Gegner heben sich Buben auf und lassen dich im richtigen Moment ziehen oder aussetzen. Ab und zu machen sie einen Fehler. Die Lampe hilft dir.',
    3: 'Deine Gegner merken sich gelegte Karten und denken mehrere Züge voraus. Ohne Lampe.',
  },
  hausregeln: HAUSREGELN,
  regeln: (r) => [
    `<b>Ziel:</b> Werde ${r.ende === 'alle' ? 'möglichst früh ' : ''}alle Karten los. Jeder bekommt ${r.karten}, gespielt wird mit 32 Karten.`,
    '<b>Legen:</b> Eine Karte passt, wenn sie dieselbe Farbe oder dasselbe Bild hat wie die oberste. Auf Herz 9 passen also alle Herzen und alle Neunen.',
    `<b>Nichts passt?</b> Dann ziehst du eine Karte. ${r.sofort ? 'Passt jetzt etwas, darfst du es sofort legen.' : 'Legen darfst du erst wieder, wenn du das nächste Mal dran bist.'}`,
    `<b>7:</b> Der Nächste zieht zwei Karten und legt nichts. ${r.verlaengern ? 'Hat er selbst eine 7, darf er sie legen. Dann zieht der Übernächste vier, und so weiter.' : 'Eine weitere 7 darauf ist verboten.'}`,
    r.aussetzen ? `<b>${r.aussetzen === 8 ? '8' : 'Ass'}:</b> Der Nächste setzt aus.` : '<b>Aussetzen</b> gibt es nicht, auch die 8 ist eine ganz normale Karte.',
    `<b>Bube:</b> ${r.bube === 'immer' ? 'Passt fast immer, nur nicht gegen eine 7' : 'Passt nur bei gleicher Farbe, oder wenn seine Farbe gewünscht ist'}. ${r.bubeAufBube ? 'Auch Bube auf Bube geht.' : 'Bube auf Bube ist verboten.'} Du wünschst dir eine Farbe, die als Nächstes kommen muss.`,
    '<b>Mau:</b> Bei der letzten Karte ruft das Spiel „Mau“ für dich, vergessen kannst du es nicht.',
    r.ende === 'alle' ? `<b>Weiterspielen:</b> Wer fertig ist, schaut zu. Die anderen spielen weiter, bis nur noch einer Karten hat. Der ist Letzter. Eine 7${{ 8: ' oder eine 8', 1: ' oder ein Ass' }[r.aussetzen] ?? ''} als letzte Karte wirkt trotzdem auf den Nächsten.` : '<b>Ende der Runde:</b> Sobald jemand keine Karten mehr hat, ist die Runde vorbei.',
    r.ende === 'alle' ? `<b>Punkte:</b> Der Erste bekommt 3 Punkte, der Zweite 2, der Dritte 1, der Letzte keinen. Hat jemand ${ZIEL} Punkte, ist Schluss. Die meisten Punkte gewinnen.` : `<b>Punkte:</b> Wer fertig ist, bekommt keine. Alle anderen zählen ihre Karten: Bube 20, Ass 11, König und Dame 10, sonst die Zahl. Hat jemand ${GRENZE} Punkte, ist Schluss. Die wenigsten Punkte gewinnen.`,
    '<b>Die erste Karte</b> in der Mitte hat keine Wirkung, egal welche es ist.',
    '<b>Faire Gegner:</b> Die Computer sehen nur ihre eigenen Karten und was offen liegt. Bessere Karten bekommen sie nie.',
  ],
  tutorial: [
    { lade: uebung, text: 'Willkommen bei Mau-Mau! Wer zuerst alle Karten los ist, gewinnt die Runde. Zum Üben hast du nur vier Karten.', zeige: [K('karo', 7), K('herz', 8), K('herz', 13), K('pik', 11)] },
    { text: 'In der Mitte liegt Karo 10. Passen würde jedes Karo oder jede 10. Tippe auf deine Karo 7.', zeige: [K('karo', 7)], erlaubt: legt('karo', 7) },
    { text: 'Gegen deine 7 hatte Leo nichts, er musste zwei Karten ziehen. Jetzt liegt Kreuz 9. Nichts passt, nur der Bube: Der passt fast immer. Tippe ihn an.', zeige: [K('pik', 11)], erlaubt: (a) => a.art === 'bube' },
    { text: 'Mit dem Buben wünschst du dir eine Farbe. Du hast noch zwei Herzen, also wünsch dir Herz.', erlaubt: (a) => a.art === 'f2' || (a.art === 'leg' && a.wunsch === 2) },
    { text: 'Alle mussten Herz legen. Jetzt deine Herz 8: Damit muss Leo aussetzen.', zeige: [K('herz', 8)], erlaubt: legt('herz', 8) },
    { text: 'Tara hat auch eine 8 gelegt, Gina musste aussetzen. Dein König passt nicht auf Pik 8. Tippe auf den Stapel und zieh eine Karte.', zeige: [K('pik', 12)], erlaubt: (a) => a.art === 'ziehen' },
    { text: 'Glück gehabt, die Pik-Dame passt! Nach dem Ziehen darfst du sie gleich legen.', zeige: [K('pik', 12)], erlaubt: legt('pik', 12) },
    { text: 'Deine letzte Karte! Oben liegt ein König, und deiner passt dazu. Leg ihn.', zeige: [K('herz', 13)], erlaubt: legt('herz', 13) },
    { text: 'Mau-Mau, du bist fertig! Die anderen bekommen Punkte für ihre restlichen Karten. Wer am Ende die wenigsten hat, gewinnt. Viel Spaß!' },
  ],

  erstelle(k) {
    let st = null, uhr = 0, wuenscht = null, hinweis = '', lage = null, eilig = false;    // eilig: Du bist fertig und willst nicht zuschauen
    const dran = () => st.phase === 'spiel' && st.dran === 0;
    const wer = (i) => (i === 0 ? 'Du' : GEGNER[i - 1].name);
    const zeichen = (f, groesse) => `<svg viewBox="-14 -14 28 28" width="${groesse}" height="${groesse}" style="vertical-align:middle;color:${FARBEN[f].rot ? '#e5304f' : '#1d1b2e'}">${zeichenSvg(FARBEN[f].id, 0, 0, 1, 'currentColor')}</svg>`;

    /** Erreichter Platz (1, 2 …), wenn bis zum Letzten gespielt wird, sonst 0 */
    const platzVon = (p) => (bisLetzter(st) ? (st.fertig ?? []).indexOf(p) + 1 : 0);

    // ---------- Anzeige ----------
    function zeichne(mehr = {}) {
      const { clientWidth: b, clientHeight: hoehe } = k.tisch.el, h = hoehe - 78, liste = [];
      const w = Math.floor(Math.min(b / 7.4, (h - 130) / 3.7, 150)), g = Math.floor(w * 0.64);
      const auf = st.phase === 'runde', hilft = dran() && (k.lernt || k.einst.stufe === 1);
      const yHand = h - w * HOEHE - 4, yOben = 6, yMitte = (yOben + g * HOEHE + yHand - 48) / 2 - w * HOEHE / 2 + 10;
      const seite = Math.min(b * 0.02, 20), eng = b < 1000;
      const ySeite = Math.max(yOben + 34, eng ? yMitte - g * HOEHE - 40 : yMitte - g * 0.2);
      const xStapel = b / 2 - w * 1.12, xAblage = b / 2 + w * 0.12;
      lage = { w, yHand };
      const karteHin = (id, offen, x, y, breite, z, griff, verzug = 0) => liste.push({ id, karte: id, offen, x, y, w: breite, z, griff, verzug: mehr.austeilen ? verzug : 0, vonX: xStapel, vonY: yMitte });

      st.stapel.forEach((id, i) => { const n = Math.min(3, st.stapel.length - 1 - i); karteHin(id, false, xStapel - n * 2, yMitte + n * 2, w, i, i === st.stapel.length - 1 && dran() && !st.gezogen); });
      const versatz = [[0, 0], [-5, 3], [4, 5], [-3, -4]];
      st.ablage.forEach((id, i) => { const [dx, dy] = versatz[i % 4]; karteHin(id, true, xAblage + dx, yMitte + dy, w, 40 + i, false, 1.6); });

      const eigene = st.spieler[0], hand = [...eigene.h].sort((x, y) => farbe(x) - farbe(y) || wert(x) - wert(y));
      const abstand = Math.min(w * 1.06, (b - 2 * seite - w) / Math.max(1, hand.length - 1)), x0 = b / 2 - (w + abstand * (hand.length - 1)) / 2;
      hand.forEach((id, i) => karteHin(id, true, x0 + i * abstand, yHand - (id === wuenscht || (hilft && passt(id, st)) ? 16 : 0), w, 100 + i, dran(), i * 0.25));

      const breitMax = Math.min(b * 0.3, g * 3.4), orte = [];
      st.spieler.forEach((s, p) => {
        if (!p) return;
        const a = Math.min(g * 0.45, (breitMax - g) / Math.max(1, s.h.length - 1)), breit = g + a * Math.max(0, s.h.length - 1);
        const x = p === 1 ? seite : p === 3 ? b - seite - breit : b / 2 - breit / 2, y = p === 2 ? yOben : ySeite;
        orte[p] = { x, y, breit };
        s.h.forEach((id, i) => karteHin(id, auf, x + i * a, y, g, 60 * (p + 3) + i, false, i * 0.25 + p * 0.06));
      });
      k.tisch.zeige(liste, [], mehr);
      k.tisch.leuchte(wuenscht === null ? [] : [wuenscht]);

      let extra = '';
      st.spieler.forEach((s, p) => {
        if (!p) return;
        const o = orte[p], G = GEGNER[p - 1], sieger = auf && st.schluss.wer === p, platz = platzVon(p);
        const x = p === 2 ? o.x + o.breit + 10 : p === 1 ? seite : b - seite, y = p === 2 ? yOben + 4 : ySeite + g * HOEHE + 8;
        const text = platz ? `${platz}. Platz${auf ? `, +${st.schluss.dazu[p]}` : ''}` : auf ? (sieger ? 'Mau-Mau!' : `+${st.schluss.dazu[p]} Punkte`) : st.dran === p && s.denkt ? 'überlegt …' : s.tat;
        extra += `<div class="mitspieler${!auf && st.dran === p ? ' dran' : ''}${p === 3 ? ' rechts' : ''}" style="left:${x}px;top:${y}px">
          <span class="avatar" style="--farbe:${G.farbe}">${G.symbol}</span><span><b>${G.name}</b> <span class="stand">${s.punkte} P.</span><small>${text || '&nbsp;'}</small></span></div>`;
      });
      const platz = platzVon(0), mau = platz ? `${platz}. Platz${auf ? `, +${st.schluss.dazu[0]}` : ''}` : eigene.h.length === 1 ? 'Mau!' : `${eigene.h.length} Karten`;
      extra += `<div class="blatt-info${dran() ? ' dran' : ''}${auf ? ((bisLetzter(st) ? platz === st.spieler.length : st.schluss.wer) ? ' verloren' : ' sieg') : ''}" style="left:${b / 2}px;top:${yHand - 38}px;padding-left:12px"><b>${dran() ? 'Du bist dran' : 'Du'}</b><span>${auf && !platz ? (st.schluss.wer ? `+${st.schluss.dazu[0]} Punkte` : 'Mau-Mau!') : mau}</span></div>`;
      const neben = xAblage + w + (eng ? w * 0.45 : 70), mitteY = yMitte + w * HOEHE / 2;
      if (st.wunsch !== null && !auf) extra += `<div class="summe wunsch" style="left:${neben}px;top:${mitteY}px">${zeichen(st.wunsch, 30)}</div>`;
      if (st.strafe) extra += `<div class="summe wunsch" style="left:${neben}px;top:${mitteY}px">+${st.strafe}</div>`;
      if (hinweis) extra += `<div class="einsatz rat" style="left:${b / 2}px;top:${auf ? mitteY : yMitte - 26}px">${hinweis}</div>`;
      k.auflage(extra);
      k.werte([['Punkte', eigene.punkte], ['Runde', st.runde]]);
      k.tippMoeglich(dran() && !k.lernt && k.einst.stufe < 3);
      if (auf) k.knoepfe(k.lernt ? [] : [{ id: 'weiter', text: vorbei(st) ? 'Zum Ergebnis' : 'Nächste Runde', haupt: true }]);
      else if (!eigene.h.length) k.knoepfe([{ id: 'eilig', text: 'Schnell zu Ende spielen', aus: eilig }]);
      else if (wuenscht !== null) k.knoepfe(FARBEN.map((f, i) => ({ id: `f${i}`, html: `${zeichen(i, 26)} ${f.name}`, klasse: 'gross farbwahl' })));
      else {
        const zieh = { id: 'ziehen', text: st.strafe && dran() ? `${st.strafe} Karten ziehen` : 'Karte ziehen', aus: !dran() || st.gezogen };
        k.knoepfe(dran() && st.gezogen ? [{ id: 'passen', text: 'Nicht legen, weiter' }] : [zieh]);
      }
    }

    // ---------- Ablauf ----------
    function fuehreAus(a) {
      const p = st.dran, strafe = st.strafe;
      ziehe(st, a);
      wuenscht = null;
      hinweis = '';
      delete st.spieler[p].denkt;
      const rest = st.spieler[p].h.length, neben = naechster(st, p);
      k.klinge(a.art === 'leg' ? 'legen' : 'karte');
      if (a.art === 'leg' && st.phase === 'spiel') {
        const aussetzen = wert(a.karte) === st.regeln.aussetzen && neben === 0 ? 'Du setzt aus.' : '';
        if (!rest) { k.klinge(p ? 'ablage' : 'gewinn'); if (!eilig) k.melde(p ? `${wer(p)}: Mau-Mau!` : 'Mau-Mau!', `Platz ${st.fertig.length}. ${aussetzen || (p ? '' : 'Die anderen spielen weiter.')}`, 1.8); }
        else if (rest === 1) { k.klinge('ablage'); k.melde(p ? `${wer(p)}: Mau!` : 'Mau!', p ? 'Nur noch eine Karte.' : 'Nur noch eine Karte, gleich hast du es.', 1.5); }
        else if (wert(a.karte) === st.regeln.aussetzen && neben === 0) k.melde('Du setzt aus', `${wer(p)} legt ${kartenName(a.karte)}.`, 1.5);
        else if (st.wunsch !== null) k.melde(`${wer(p)} ${p ? 'wünscht sich' : 'wünschst dir'} ${FARBEN[st.wunsch].name}`, '', 1.5);
      } else if (a.art === 'ziehen' && !p && !strafe && !st.gezogen) k.melde('Passt leider nicht', '', 1.1);
      if (st.phase === 'runde') zeigeSchluss(true);
      zeichne();
      k.merke();
      if (st.phase === 'spiel') weiterMachen();
    }

    function zeigeSchluss(klang = false) {
      const { wer: held } = st.schluss, ende = vorbei(st);
      if (bisLetzter(st)) {
        hinweis = `${st.fertig.map((p, i) => `<b>${i + 1}.</b> ${wer(p)}`).join(' &nbsp; ')}${ende ? `<br>${ZIEL} Punkte sind erreicht, das Spiel ist zu Ende.` : ''}`;
        if (klang) k.klinge(st.fertig.at(-1) ? 'gewinn' : 'nein');
        return;
      }
      hinweis = `<b>Mau-Mau!</b> ${held ? `${wer(held)} ist fertig.` : 'Du bist alle Karten los.'}${ende ? ` Jemand hat ${GRENZE} Punkte erreicht, das Spiel ist zu Ende.` : ''}`;
      if (klang) k.klinge(held ? 'nein' : 'gewinn');
    }

    /** Ist ein Computer dran, denkt er kurz nach und zieht. */
    function weiterMachen() {
      clearTimeout(uhr);
      uhr = 0;
      if (!st || st.phase !== 'spiel' || st.dran === 0) { if (k.lernt) k.weiterLernen(); return; }
      st.spieler[st.dran].denkt = true;
      zeichne();
      uhr = setTimeout(() => {
        uhr = 0;
        if (!k.laeuft()) return;                     // Pause: geht in groesse() weiter
        fuehreAus(k.lernt ? st.drehbuch.shift() : denke(sichtVon(st, st.dran), k.einst.stufe));
      }, k.lernt ? 1100 : eilig ? 90 : st.spieler[0].h.length ? 1300 : 900);
    }

    function mach(a) {
      if (!st || !k.darf(a)) return;
      if (a.art === 'weiter') {
        if (st.phase !== 'runde') return;
        if (vorbei(st)) schluss(); else runde();
        return;
      }
      if (!dran() || (a.art === 'ziehen' && st.gezogen) || (a.art === 'passen' && !st.gezogen)) return;
      const lernt = k.lernt;
      fuehreAus(a);
      if (lernt) k.getan(a, st.phase === 'spiel' && st.dran !== 0);
    }

    function warumNicht(id) {
      const o = oben(st), r = st.regeln;
      if (st.strafe) return r.verlaengern ? 'Gegen eine 7 hilft nur eine 7. Sonst musst du ziehen.' : 'Du musst erst ziehen.';
      if (istBube(id) && istBube(o)) return 'Bube auf Bube ist bei euch verboten.';
      const geht = [FARBEN[st.wunsch ?? farbe(o)].name];
      if (!istBube(o)) geht.push(kartenName(o).split(/[ -]/)[1]);
      if (r.bube === 'immer' && (r.bubeAufBube || !istBube(o))) geht.push('ein Bube');
      return `Hier passt nur ${geht.join(', ').replace(/, ([^,]*)$/, ' oder $1')}.`;
    }

    /** Eine eigene Karte ausspielen. Beim Buben kommt erst die Frage nach der Farbe. */
    function spiele(id) {
      if (!passt(id, st)) {
        k.klinge('nein');
        k.tisch.wackle([id]);
        if (!k.lernt) { hinweis = warumNicht(id); zeichne(); }
        return;
      }
      // Auch der letzte Bube wünscht noch etwas, wenn danach weitergespielt wird
      if (istBube(id) && (st.spieler[0].h.length > 1 || (bisLetzter(st) && st.spieler.filter((s) => s.h.length).length > 2))) {
        if (wuenscht === id) { if (!k.lernt) { wuenscht = null; zeichne(); } return; }
        if (!k.darf({ art: 'bube', karte: id })) return;
        wuenscht = id;
        hinweis = 'Welche Farbe wünschst du dir?';
        k.klinge('legen');
        zeichne();
        if (k.lernt) k.getan({ art: 'bube', karte: id });
        return;
      }
      mach({ art: 'leg', karte: id });
    }

    function runde() {
      teileAus(st);
      hinweis = '';
      wuenscht = null;
      eilig = false;
      k.tisch.leer();
      k.klinge('mischen');
      zeichne({ austeilen: true });
      k.merke();
      uhr = setTimeout(weiterMachen, 2200);
    }

    function schluss() {
      const p = st.spieler.map((s) => s.punkte), runden = st.runde, viel = bisLetzter(st), platz = 1 + p.filter((x) => (viel ? x > p[0] : x < p[0])).length, sieg = platz === 1;
      k.vergiss();
      st = null;
      k.klinge(sieg ? 'sieg' : 'verloren');
      k.ende({
        sieg, titel: sieg ? 'Du hast gewonnen!' : `Platz ${platz} von ${p.length}`, sterne: sieg ? k.einst.stufe : 0,
        text: p.map((x, i) => [x, wer(i)]).sort((x, y) => (viel ? y[0] - x[0] : x[0] - y[0])).map(([x, n]) => `${n}: ${x}`).join(' · '),
        zahlen: [[p[0], 'Punkte'], [runden, runden === 1 ? 'Runde' : 'Runden']],
      });
    }

    const eigen = (id) => st.spieler[0].h.includes(id);
    return {
      neu() { clearTimeout(uhr); st = neuePartie(4, k.einst.regeln); runde(); },
      lade(daten) {
        clearTimeout(uhr);
        uhr = 0;
        k.tisch.leer();
        st = JSON.parse(JSON.stringify(daten.st));
        wuenscht = null;
        eilig = false;
        hinweis = '';
        if (st.phase === 'runde') zeigeSchluss();
        zeichne({ sofort: true });
        if (!k.lernt) weiterMachen();
      },
      merke: () => (st ? { st } : null),
      kurz: ({ st: s }) => `Runde ${s.runde}, ${s.spieler[0].punkte} Punkte`,
      groesse() {
        if (!st) return;
        zeichne({ sofort: true });
        if (!uhr && !k.lernt) weiterMachen();
      },
      beende() { clearTimeout(uhr); uhr = 0; },
      tipp() {
        if (!dran()) return;
        const a = denke(sichtVon(st, 0), 3);
        wuenscht = null;
        if (a.art === 'leg') {
          const w = wert(a.karte), nah = GEGNER[0].name;
          const warum = a.wunsch !== undefined && (st.spieler[0].h.length > 1 || bisLetzter(st)) ? `und wünsch dir ${FARBEN[a.wunsch].name}` : w === 7 ? `dann muss ${nah} ziehen` : w === st.regeln.aussetzen ? `dann setzt ${nah} aus` : 'das passt gut';
          hinweis = `<b>${kartenName(a.karte)}</b> legen, ${warum}`;
        } else hinweis = a.art === 'ziehen' ? (st.strafe ? '<b>Ziehen:</b> Daran führt kein Weg vorbei.' : '<b>Ziehen:</b> Keine Karte passt.') : '<b>Weiter</b>';
        zeichne();
        k.tisch.leuchte([a.art === 'leg' ? a.karte : st.stapel[st.stapel.length - 1]]);
      },
      knopf: (id) => {
        if (id === 'eilig') { if (!st || eilig) return; eilig = true; k.klinge('klick'); zeichne(); weiterMachen(); } else if (id[0] !== 'f') mach({ art: id });
        else if (wuenscht !== null) mach({ art: 'leg', karte: wuenscht, wunsch: Number(id[1]) });
      },
      tippe(id) {
        if (id === null || !dran()) return;
        if (eigen(id)) spiele(id); else if (st.stapel.includes(id)) mach({ art: 'ziehen' });
      },
      greife: (id) => (dran() && eigen(id) ? [id] : null),
      lege(ids, p) {
        if (!dran() || !eigen(ids[0])) return;
        if (p.y < lage.yHand - lage.w * 0.15) spiele(ids[0]);
      },
    };
  },
};
