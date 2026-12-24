// ============================================================
//  SOLITÄR (Klondike) – Regeln, Löser, Erklärung und Tutorial
//  Stapelnamen: t0…t6 = Reihen, z0…z3 = Zielstapel (Kreuz, Pik, Herz, Karo),
//               stapel = Nachziehstapel (verdeckt), ablage = aufgedeckte Karten
// ============================================================

import { neuesDeck, mische, farbe, wert, istRot, karte, FARBEN } from '../deck.js';
import { legespiel, ZU, zu, nr, oben } from '../legespiel.js';
import { suche } from '../suche.js';
import { HOEHE } from '../tisch.js';

const REIHEN = ['t0', 't1', 't2', 't3', 't4', 't5', 't6'];
const ZIELE = ['z0', 'z1', 'z2', 'z3'];
const STUFEN = {
  1: { ziehe: 1, runden: 0 },
  2: { ziehe: 3, runden: 0 },
  3: { ziehe: 3, runden: 3 },         // nur dreimal durch den Stapel
};
const passtAufReihe = (k, unten) => istRot(k) !== istRot(unten) && wert(k) === wert(unten) - 1;

// ---------- Löser ----------
//  Kurzform: z Zielstapel (Anzahl je Farbe), t Reihen { v: verdeckt, k: Karten }, d Stapel + Ablage, p Karten in der Ablage
function kurzform(st) {
  return {
    z: ZIELE.map((n) => st.s[n].length),
    t: REIHEN.map((n) => ({ v: st.s[n].filter(zu).length, k: st.s[n].map(nr) })),
    d: [...st.s.ablage.map(nr), ...st.s.stapel.map(nr).reverse()],
    p: st.s.ablage.length, r: st.runde, ziehe: st.ziehe, runden: st.runden,
  };
}
function zuege(z) {
  const neu = [];
  const mach = (tue, aendere) => {
    const n = { ...z, z: [...z.z], t: [...z.t] };
    aendere(n);
    neu.push({ z: n, tue });
  };
  const weg = (n, i, anzahl) => {
    const k = n.t[i].k.slice(0, -anzahl);
    n.t[i] = { k, v: Math.min(n.t[i].v, Math.max(0, k.length - 1)) };
  };
  const dazu = (n, j, karten) => { n.t[j] = { v: n.t[j].v, k: [...n.t[j].k, ...karten] }; };
  // Welche Karten des Stapels sind durch Weiterblättern erreichbar?
  const erreichbar = [];
  let p = z.p, r = z.r, dreh = 0;
  const da = new Set();
  if (p > 0) { erreichbar.push([p, 0, r]); da.add(p); }
  for (let durchgang = 0; durchgang < 2 && z.d.length; durchgang++) {
    while (p < z.d.length) {
      p = Math.min(p + z.ziehe, z.d.length);
      dreh++;
      if (!da.has(p)) { da.add(p); erreichbar.push([p, dreh, r]); }
    }
    if (z.runden && r + 1 >= z.runden) break;
    p = 0; r++; dreh++;
  }
  erreichbar.reverse();      // was zuletzt kommt, wird zuerst probiert: lieber wenig blättern
  const leereReihe = z.t.findIndex((t) => !t.k.length);
  for (const [q, d, runde] of erreichbar) {
    const k = z.d[q - 1], f = farbe(k), w = wert(k);
    const blaettern = Array.from({ length: d }, () => ({ art: 'stapel' }));
    const nimm = (n) => { n.d = z.d.filter((_, i) => i !== q - 1); n.p = q - 1; n.r = runde; };
    if (z.z[f] === w - 1) mach([...blaettern, { art: 'zug', von: 'ablage', nach: `z${f}`, n: 1 }], (n) => { nimm(n); n.z[f]++; });
    for (let j = 0; j < 7; j++) {
      const ziel = z.t[j].k;
      if (ziel.length ? passtAufReihe(k, oben(ziel)) : w === 13 && j === leereReihe) mach([...blaettern, { art: 'zug', von: 'ablage', nach: `t${j}`, n: 1 }], (n) => { nimm(n); dazu(n, j, [k]); });
    }
  }
  for (let i = 0; i < 7; i++) {
    const { k, v } = z.t[i];
    if (!k.length) continue;
    const letzte = oben(k), f = farbe(letzte);
    if (z.z[f] === wert(letzte) - 1) mach([{ art: 'zug', von: `t${i}`, nach: `z${f}`, n: 1 }], (n) => { weg(n, i, 1); n.z[f]++; });
    for (let a = v; a < k.length; a++) {
      // Ganze offene Reihe umlegen – oder einen Teil, wenn darunter eine Karte frei wird, die abgelegt werden kann
      if (a > v && z.z[farbe(k[a - 1])] !== wert(k[a - 1]) - 1) continue;
      const teil = k.slice(a);
      for (let j = 0; j < 7; j++) {
        if (j === i) continue;
        const ziel = z.t[j].k;
        if (ziel.length ? passtAufReihe(k[a], oben(ziel)) : wert(k[a]) === 13 && a > 0 && j === leereReihe) {
          mach([{ art: 'zug', von: `t${i}`, nach: `t${j}`, n: teil.length }], (n) => { weg(n, i, teil.length); dazu(n, j, teil); });
        }
      }
    }
  }
  return neu;
}
const loeser = {
  zuege,
  name: (z) => `${z.z.join()}|${z.t.map((t) => `${t.v}:${t.k.join('.')}`).sort().join('/')}|${z.p}|${z.d.length}|${z.runden ? z.r : ''}`,
  rest(z) {
    const fertig = z.z[0] + z.z[1] + z.z[2] + z.z[3];
    if (fertig === 52) return 0;
    let r = (52 - fertig) * 2 + z.d.length;
    for (const { k, v } of z.t) {
      r += v * 6;
      // Verdeckte Karten, die bald gebraucht werden, zählen extra
      for (let i = 0; i < v; i++) if (wert(k[i]) <= z.z[farbe(k[i])] + 2) r += 3;
    }
    return r;
  },
};
export const loese = (st, grenze) => suche(kurzform(st), loeser, grenze);

// ---------- Regeln ----------
function verteile({ ziehe, runden }) {
  const deck = mische(neuesDeck());
  const s = {};
  for (const n of [...ZIELE, ...REIHEN]) s[n] = [];
  REIHEN.forEach((n, i) => { for (let j = 0; j <= i; j++) s[n].push(deck.pop() + (j < i ? ZU : 0)); });
  s.stapel = deck.map((k) => k + ZU);
  s.ablage = [];
  return { s, ziehe, runden, runde: 0 };
}

export function austeilen(einst) {
  const regeln = STUFEN[einst.stufe] ?? STUFEN[1];
  const bis = Date.now() + 2500;
  let st;
  // Ehrlich mischen, aber Blätter weglegen, für die der Löser keinen Weg findet
  do {
    st = verteile(regeln);
    if (loese(st, 2500).weg) return { ...st, loesbar: true };
  } while (Date.now() < bis);
  return st;
}

function wende(st, a) {
  const { s } = st;
  if (a.art === 'stapel') {
    if (s.stapel.length) for (let i = 0; i < st.ziehe && s.stapel.length; i++) s.ablage.push(nr(s.stapel.pop()));
    else {
      s.stapel = s.ablage.reverse().map((k) => k + ZU);
      s.ablage = [];
      st.runde++;
    }
    return;
  }
  const karten = s[a.von].splice(-a.n);
  s[a.nach].push(...karten);
  const zumZiel = a.nach[0] === 'z', vomZiel = a.von[0] === 'z';
  if (zumZiel && !vomZiel) st.punkte += 10;
  else if (vomZiel && !zumZiel) st.punkte = Math.max(0, st.punkte - 15);
  else if (a.von === 'ablage') st.punkte += 5;
  const letzte = oben(s[a.von]);
  if (letzte !== undefined && zu(letzte)) { s[a.von].push(nr(s[a.von].pop())); st.punkte += 5; }
}

function passt(st, karten, von, nach) {
  const s = st.s[nach], k = karten[0];
  if (nach[0] === 'z') return karten.length === 1 && Number(nach[1]) === farbe(k) && s.length === wert(k) - 1;
  if (nach[0] !== 't') return false;
  if (!s.length) return wert(k) === 13;
  return !zu(oben(s)) && passtAufReihe(k, oben(s));
}

// ---------- Tutorial ----------
const K = (f, w) => karte(['kreuz', 'pik', 'herz', 'karo'].indexOf(f), w);
const uebung = {
  s: {
    z0: [], z1: [], z2: [], z3: [],
    t0: [K('herz', 7)], t1: [K('karo', 9) + ZU, K('pik', 8)], t2: [K('kreuz', 12) + ZU, K('herz', 1)],
    t3: [K('karo', 6) + ZU, K('karo', 11)], t4: [K('pik', 4) + ZU, K('kreuz', 10)], t5: [K('herz', 9) + ZU, K('kreuz', 5)], t6: [K('pik', 2) + ZU, K('herz', 3)],
    stapel: [K('karo', 3), K('pik', 9), K('herz', 13), K('karo', 13)].map((k) => k + ZU).concat(K('herz', 2) + ZU), ablage: [],
  },
  punkte: 0, zuege: 0, ziehe: 1, runden: 0, runde: 0,
};
const zug = (von, nach) => (a) => a.art === 'zug' && a.von === von && a.nach === nach;

export default legespiel({
  id: 'solitaer', name: 'Solitär', kurz: 'Der Klassiker zum Sortieren', symbol: [K('kreuz', 11), K('herz', 12), K('pik', 13)],
  nachziehstapel: 'stapel',
  stufen: [[1, 'Leicht', '1 Karte'], [2, 'Mittel', '3 Karten'], [3, 'Schwer', '3 Karten, 3 Runden']],
  stufenText: {
    1: 'Du deckst immer eine Karte auf und darfst den Stapel beliebig oft durchgehen.',
    2: 'Du deckst immer drei Karten auf, nur die oberste zählt.',
    3: 'Drei Karten auf einmal, und du darfst nur dreimal durch den Stapel gehen.',
  },
  regeln: [
    '<b>Ziel:</b> Sortiere alle 52 Karten nach oben auf die vier Zielstapel. Jede Farbe beginnt mit dem Ass und endet mit dem König: A, 2, 3 … 10, B, D, K.',
    '<b>In den Reihen</b> legst du abwärts und immer abwechselnd rot und schwarz, zum Beispiel eine rote 7 auf eine schwarze 8. Passende Karten darfst du zusammen verschieben.',
    '<b>Verdeckte Karten</b> drehen sich um, sobald sie frei liegen.',
    '<b>Eine leere Reihe</b> darf nur ein König füllen, allein oder mit seinen Karten.',
    '<b>Nachziehstapel oben links:</b> Tippe darauf, um neue Karten aufzudecken. Ist er leer, tippe auf den Kreis und er wird umgedreht.',
    '<b>Bedienung:</b> Tippe eine Karte an, dann springt sie auf den besten Platz. Oder zieh sie selbst dorthin.',
    '<b>Punkte:</b> 10 für jede Karte im Ziel, 5 fürs Umdrehen oder Anlegen aus dem Stapel. Holst du eine Karte aus dem Ziel zurück, kostet das 15.',
    '<b>Gemischt wird ehrlich.</b> Vor dem Austeilen sucht der Computer nach einem Weg, der aufgeht. Findet er keinen, mischt er neu.',
  ],
  tutorial: [
    { lade: uebung, text: 'Willkommen bei Solitär! Du sollst alle Karten nach Farben sortieren. Oben rechts liegen dafür vier Zielstapel.', zeige: ['p:z0', 'p:z1', 'p:z2', 'p:z3'] },
    { text: 'Jeder Zielstapel beginnt mit einem Ass. Hier liegt schon eins! Tippe auf das Herz-Ass.', zeige: [K('herz', 1)], erlaubt: zug('t2', 'z2') },
    { text: 'Super! Darunter hat sich eine Karte umgedreht. In den Reihen legst du abwärts und immer abwechselnd rot und schwarz. Tippe auf die rote 7, sie passt auf die schwarze 8.', zeige: [K('herz', 7), K('pik', 8)], erlaubt: zug('t0', 't1') },
    { text: 'Jetzt ist eine Reihe leer. Dorthin darf nur ein König. Wir suchen einen: Tippe oben links auf den Stapel.', zeige: [K('herz', 2)], erlaubt: (a) => a.art === 'stapel' },
    { text: 'Eine Herz 2! Sie passt auf das Herz-Ass im Ziel. Tippe sie an.', zeige: [K('herz', 2)], erlaubt: zug('ablage', 'z2') },
    { text: 'Und die Herz 3 liegt ganz rechts auch schon bereit.', zeige: [K('herz', 3)], erlaubt: zug('t6', 'z2') },
    { text: 'Decke noch eine Karte vom Stapel auf.', zeige: [K('karo', 13)], erlaubt: (a) => a.art === 'stapel' },
    { text: 'Ein König! Zieh ihn mit dem Finger auf den leeren Platz links oder tippe ihn an.', zeige: [K('karo', 13), 'p:t0'], erlaubt: zug('ablage', 't0') },
    { text: 'Auf den roten König passt eine schwarze Dame. Tippe sie an.', zeige: [K('kreuz', 12), K('karo', 13)], erlaubt: zug('t2', 't0') },
    { text: 'Mehr musst du nicht wissen. Oben helfen dir der Pfeil zum Zurücknehmen und die Lampe für einen Tipp. Viel Spaß!' },
  ],
  austeilen, wende, passt, loese,
  greifbar(st, name, i) {
    const s = st.s[name];
    if (name === 'stapel') return false;
    return name[0] === 't' ? !zu(s[i]) : i === s.length - 1;
  },
  istAblage: (name) => name[0] === 'z',
  ziele(st) {
    // Erst ins Ziel, dann auf eine Karte, zuletzt in eine leere Reihe
    return [...ZIELE, ...REIHEN.filter((n) => st.s[n].length), ...REIHEN.filter((n) => !st.s[n].length)];
  },
  stapelAktion(st, name) {
    if (name !== 'stapel') return null;
    if (st.s.stapel.length) return { art: 'stapel' };
    return st.s.ablage.length && (!st.runden || st.runde + 1 < st.runden) ? { art: 'stapel' } : null;
  },
  stellung: (st) => JSON.stringify([st.s, st.runde]),
  zielText: (nach, auf) => (nach[0] === 'z' ? 'kann oben ins Ziel' : auf ? `passt auf ${auf}` : 'passt in die leere Reihe'),
  gewonnen: (st) => ZIELE.every((n) => st.s[n].length === 13),
  aufraeumen(st) {
    if (st.s.stapel.length || st.s.ablage.length || REIHEN.some((n) => st.s[n].some(zu))) return null;
    for (const n of REIHEN) {
      const k = oben(st.s[n]);
      if (k !== undefined && passt(st, [k], n, `z${farbe(k)}`)) return { art: 'zug', von: n, nach: `z${farbe(k)}`, n: 1 };
    }
    return null;
  },
  layout(st, b, h) {
    const w = Math.floor(Math.min(b / 8.05, h / 4.55, 158));
    const abstand = Math.min(w * 0.22, (b - 7 * w) / 8), links = (b - 7 * w - 6 * abstand) / 2;
    const x = (i) => links + i * (w + abstand), y0 = Math.max(4, w * 0.05), y1 = y0 + w * HOEHE + w * 0.2;
    const offen = w * 0.39, dicht = w * 0.15;
    const mass = REIHEN.map((n) => {
      const s = st.s[n], v = s.filter(zu).length, o = Math.max(0, s.length - v - 1);
      // Wird die Reihe zu lang, rücken erst die verdeckten Karten zusammen, dann die offenen
      const platz = h - y1 - w * HOEHE - 6;
      const eng = v ? Math.max(w * 0.06, Math.min(dicht, (platz - o * offen) / v)) : 0;
      return { v, eng, weit: o ? Math.min(offen, (platz - v * eng) / o) : offen };
    });
    const runden = st.runden && st.runde + 1 >= st.runden;
    return {
      w,
      plaetze: [
        { id: 'stapel', x: x(0), y: y0, text: runden ? '✕' : '↻', tipp: !st.s.stapel.length },
        ...ZIELE.map((n, i) => ({ id: n, x: x(3 + i), y: y0, zeichen: FARBEN[i].id })),
        ...REIHEN.map((n, i) => ({ id: n, x: x(i), y: y1 })),
      ],
      ort(name, i) {
        if (name === 'stapel') return { x: x(0) + Math.min(3, Math.floor(i / 8)), y: y0 - Math.min(3, Math.floor(i / 8)) };
        if (name === 'ablage') {
          const l = st.s.ablage.length, sicht = st.ziehe === 3 ? Math.min(3, l) : 1;
          return { x: x(1) + Math.max(0, i - (l - sicht)) * w * 0.32, y: y0 };
        }
        if (name[0] === 'z') return { x: x(3 + Number(name[1])), y: y0 };
        const r = Number(name[1]), { v, eng, weit } = mass[r];
        return { x: x(r), y: y1 + Math.min(i, v) * eng + Math.max(0, i - v) * weit };
      },
    };
  },
});
