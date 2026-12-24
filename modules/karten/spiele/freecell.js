// ============================================================
//  FREECELL – Regeln, Löser, Erklärung und Tutorial
//  Stapelnamen: t0…t7 = Reihen, f0…f3 = freie Zellen, z0…z3 = Zielstapel
// ============================================================

import { neuesDeck, mische, farbe, wert, istRot, karte, FARBEN } from '../deck.js';
import { legespiel, oben } from '../legespiel.js';
import { suche } from '../suche.js';
import { HOEHE } from '../tisch.js';

const REIHEN = ['t0', 't1', 't2', 't3', 't4', 't5', 't6', 't7'];
const ZIELE = ['z0', 'z1', 'z2', 'z3'];
const zellen = (st) => Object.keys(st.s).filter((n) => n[0] === 'f').sort();
const passtAufReihe = (k, unten) => istRot(k) !== istRot(unten) && wert(k) === wert(unten) - 1;
/** Ab welcher Stelle ist die Reihe unten schon richtig geordnet? */
const ordnungAb = (s) => { let i = s.length - 1; while (i > 0 && passtAufReihe(s[i], s[i - 1])) i--; return Math.max(0, i); };
/** So viele Karten darf man auf einmal bewegen: jede freie Zelle hilft, jede leere Reihe verdoppelt. */
const amStueck = (freie, leere) => (freie + 1) * 2 ** leere;

// ---------- Löser ----------
function zuege(z) {
  const neu = [];
  const mach = (a, aendere) => {
    const n = { z: [...z.z], t: [...z.t], f: [...z.f] };
    aendere(n);
    neu.push({ z: n, tue: [a] });
  };
  const freie = z.f.filter((k) => k === null).length, leere = z.t.filter((t) => !t.length).length;
  const leer = z.t.findIndex((t) => !t.length), zelle = z.f.indexOf(null);
  const zug = (von, nach, n = 1) => ({ art: 'zug', von, nach, n });
  z.f.forEach((k, i) => {
    if (k === null) return;
    if (z.z[farbe(k)] === wert(k) - 1) mach(zug(`f${i}`, `z${farbe(k)}`), (n) => { n.f[i] = null; n.z[farbe(k)]++; });
    z.t.forEach((t, j) => {
      if (t.length ? passtAufReihe(k, oben(t)) : j === leer) mach(zug(`f${i}`, `t${j}`), (n) => { n.f[i] = null; n.t[j] = [...t, k]; });
    });
  });
  z.t.forEach((s, i) => {
    if (!s.length) return;
    const k = oben(s), ab = ordnungAb(s);
    if (z.z[farbe(k)] === wert(k) - 1) mach(zug(`t${i}`, `z${farbe(k)}`), (n) => { n.t[i] = s.slice(0, -1); n.z[farbe(k)]++; });
    if (zelle >= 0) mach(zug(`t${i}`, `f${zelle}`), (n) => { n.t[i] = s.slice(0, -1); n.f[zelle] = k; });
    z.t.forEach((t, j) => {
      if (i === j) return;
      if (t.length) {
        const wieviel = wert(oben(t)) - wert(k), a = s.length - wieviel;
        if (wieviel >= 1 && a >= ab && passtAufReihe(s[a], oben(t)) && wieviel <= amStueck(freie, leere)) mach(zug(`t${i}`, `t${j}`, wieviel), (n) => { n.t[i] = s.slice(0, a); n.t[j] = [...t, ...s.slice(a)]; });
      } else if (j === leer && ab > 0) {
        const wieviel = Math.min(s.length - ab, amStueck(freie, leere - 1));
        mach(zug(`t${i}`, `t${j}`, wieviel), (n) => { n.t[i] = s.slice(0, -wieviel); n.t[j] = s.slice(-wieviel); });
      }
    });
  });
  return neu;
}
const loeser = {
  zuege,
  name: (z) => `${z.z.join()}|${z.f.filter((k) => k !== null).sort((a, b) => a - b).join('.')}|${z.t.map((t) => t.join('.')).sort().join('/')}`,
  rest(z) {
    const fertig = z.z[0] + z.z[1] + z.z[2] + z.z[3];
    if (fertig === 52) return 0;
    let r = (52 - fertig) * 4;
    for (const k of z.f) if (k !== null) r += 3;
    for (const t of z.t) {
      if (!t.length) { r -= 3; continue; }
      let kleinste = wert(t[0]);
      for (let i = 1; i < t.length; i++) {
        if (!passtAufReihe(t[i], t[i - 1])) r += 2;             // Bruch in der Ordnung
        if (wert(t[i]) > kleinste) r += 2;                      // liegt auf einer kleineren Karte
        kleinste = Math.min(kleinste, wert(t[i]));
      }
      for (let i = 0; i < t.length; i++) if (z.z[farbe(t[i])] === wert(t[i]) - 1) r += (t.length - 1 - i) * 2;
    }
    return Math.max(1, r);
  },
};
const kurzform = (st) => ({ z: ZIELE.map((n) => st.s[n].length), t: REIHEN.map((n) => st.s[n]), f: zellen(st).map((n) => st.s[n][0] ?? null) });
export const loese = (st, grenze) => suche(kurzform(st), loeser, grenze);

// ---------- Regeln ----------
const STUFEN = { 1: { zellen: 4, grenze: 500 }, 2: { zellen: 4, grenze: 6000 }, 3: { zellen: 3, grenze: 6000 } };

export function austeilen(einst) {
  const stufe = STUFEN[einst.stufe] ?? STUFEN[1], bis = Date.now() + 2500;
  let st;
  do {
    const deck = mische(neuesDeck()), s = {};
    for (const n of [...ZIELE, ...REIHEN]) s[n] = [];
    for (let i = 0; i < stufe.zellen; i++) s[`f${i}`] = [];
    deck.forEach((k, i) => s[REIHEN[i % 8]].push(k));
    st = { s };
    if (loese(st, stufe.grenze).weg) return { ...st, loesbar: true };
  } while (Date.now() < bis);
  return st;
}

function wende(st, a) {
  st.s[a.nach].push(...st.s[a.von].splice(-a.n));
  if (a.nach[0] === 'z' && a.von[0] !== 'z') st.punkte += 10;
  if (a.von[0] === 'z' && a.nach[0] !== 'z') st.punkte = Math.max(0, st.punkte - 15);
}

function passt(st, karten, von, nach) {
  const s = st.s[nach], k = karten[0];
  if (nach[0] === 'f') return karten.length === 1 && !s.length && von[0] !== 'f';
  if (nach[0] === 'z') return karten.length === 1 && Number(nach[1]) === farbe(k) && s.length === wert(k) - 1;
  if (s.length && !passtAufReihe(k, oben(s))) return false;
  const freie = zellen(st).filter((n) => !st.s[n].length).length;
  const leere = REIHEN.filter((n) => !st.s[n].length && n !== nach).length;
  return karten.length <= amStueck(freie, leere);
}

// ---------- Tutorial ----------
const K = (f, w) => karte(['kreuz', 'pik', 'herz', 'karo'].indexOf(f), w);
const uebung = {
  s: {
    z0: [], z1: [], z2: [], z3: [], f0: [], f1: [], f2: [], f3: [],
    t0: [K('pik', 1), K('karo', 12)], t1: [K('karo', 10), K('kreuz', 9)], t2: [K('pik', 7), K('herz', 6)], t3: [K('herz', 8)],
    t4: [K('kreuz', 13)], t5: [K('herz', 11), K('pik', 10)], t6: [K('karo', 4), K('pik', 2)], t7: [K('herz', 4), K('kreuz', 3)],
  },
  punkte: 0, zuege: 0,
};
const zug = (von, nach) => (a) => a.art === 'zug' && a.von === von && (nach.length === 1 ? a.nach[0] === nach : a.nach === nach);

export default legespiel({
  id: 'freecell', name: 'FreeCell', kurz: 'Alle Karten offen, reine Köpfchensache', symbol: [K('karo', 13), K('kreuz', 12), K('herz', 11)],
  stufen: [[1, 'Leicht', '4 Zellen, sanft'], [2, 'Mittel', '4 Zellen'], [3, 'Schwer', 'nur 3 Zellen']],
  stufenText: {
    1: 'Vier freie Zellen und eine Verteilung, die sich gut lösen lässt.',
    2: 'Vier freie Zellen und eine normale Verteilung.',
    3: 'Nur drei freie Zellen. Hier musst du gut vorausplanen.',
  },
  regeln: [
    '<b>Ziel:</b> Sortiere alle 52 Karten nach oben rechts auf die vier Zielstapel. Jede Farbe beginnt mit dem Ass und endet mit dem König.',
    '<b>Alle Karten liegen offen.</b> Es gibt keine Überraschungen, du kannst alles planen.',
    '<b>In den Reihen</b> legst du abwärts und immer abwechselnd rot und schwarz, zum Beispiel eine rote 6 auf eine schwarze 7.',
    '<b>Freie Zellen oben links:</b> Hier kannst du einzelne Karten parken. Sind alle voll, wird es eng.',
    '<b>Eine leere Reihe</b> darf jede Karte aufnehmen. Sie ist noch wertvoller als eine freie Zelle.',
    '<b>Mehrere Karten auf einmal:</b> Eigentlich bewegst du immer nur eine. Sind genug Plätze frei, erledigt die App das für dich am Stück. Bei vier freien Zellen gehen fünf Karten.',
    '<b>Bedienung:</b> Tippe eine Karte an, dann springt sie auf den besten Platz. Oder zieh sie selbst dorthin.',
    '<b>Punkte:</b> 10 für jede Karte im Ziel. Je weniger Züge, desto besser ist deine Bestleistung.',
    '<b>Gemischt wird ehrlich.</b> Vor dem Austeilen sucht der Computer nach einem Weg, der aufgeht. Findet er keinen, mischt er neu.',
  ],
  tutorial: [
    { lade: uebung, text: 'Willkommen bei FreeCell! Alle Karten liegen offen. Du sollst sie oben rechts nach Farben sortieren, vom Ass bis zum König.', zeige: ['p:z0', 'p:z1', 'p:z2', 'p:z3'] },
    { text: 'Oben links sind vier freie Zellen. Dort darfst du einzelne Karten parken.', zeige: ['p:f0', 'p:f1', 'p:f2', 'p:f3'] },
    { text: 'Unter der Karo-Dame liegt ein Ass! Legen wir die Dame zur Seite: Sie passt auf den schwarzen König. Tippe sie an.', zeige: [K('karo', 12), K('kreuz', 13)], erlaubt: zug('t0', 't4') },
    { text: 'Prima. Jetzt ist das Pik-Ass frei. Tippe es an, dann wandert es ins Ziel.', zeige: [K('pik', 1)], erlaubt: zug('t0', 'z1') },
    { text: 'Die Pik 2 kann gleich hinterher.', zeige: [K('pik', 2)], erlaubt: zug('t6', 'z1') },
    { text: 'In den Reihen legst du abwärts, immer rot und schwarz im Wechsel. Die rote 8 passt auf die schwarze 9.', zeige: [K('herz', 8), K('kreuz', 9)], erlaubt: zug('t3', 't1') },
    { text: 'Du kannst auch mehrere passende Karten zusammen bewegen. Tippe auf die Pik 7, die Herz 6 kommt mit.', zeige: [K('pik', 7), K('herz', 6)], erlaubt: zug('t2', 't1') },
    { text: 'Jetzt parken wir eine Karte. Zieh die Kreuz 3 nach oben links in eine freie Zelle.', zeige: [K('kreuz', 3), 'p:f0', 'p:f1', 'p:f2', 'p:f3'], erlaubt: zug('t7', 'f') },
    { text: 'Geschafft! Halte immer ein paar Zellen frei und räume Reihen leer. Oben helfen dir der Pfeil zum Zurücknehmen und die Lampe für einen Tipp.' },
  ],
  austeilen, wende, passt, loese,
  greifbar: (st, name, i) => (name[0] === 't' ? i >= ordnungAb(st.s[name]) : i === st.s[name].length - 1),
  istAblage: (name) => name[0] === 'z',
  ziele: (st) => [...ZIELE, ...REIHEN.filter((n) => st.s[n].length), ...REIHEN.filter((n) => !st.s[n].length), ...zellen(st)],
  stellung: (st) => JSON.stringify(st.s),
  zielText: (nach, auf) => (nach[0] === 'z' ? 'kann oben ins Ziel' : nach[0] === 'f' ? 'in eine freie Zelle parken' : auf ? `passt auf ${auf}` : 'in die leere Reihe legen'),
  gewonnen: (st) => ZIELE.every((n) => st.s[n].length === 13),
  aufraeumen(st) {
    // Sobald in jeder Reihe die Werte nur noch kleiner werden, geht der Rest von allein
    if (REIHEN.some((n) => st.s[n].some((k, i, s) => i && wert(k) > wert(s[i - 1])))) return null;
    for (const n of [...zellen(st), ...REIHEN]) {
      const k = oben(st.s[n]);
      if (k !== undefined && passt(st, [k], n, `z${farbe(k)}`)) return { art: 'zug', von: n, nach: `z${farbe(k)}`, n: 1 };
    }
    return null;
  },
  layout(st, b, h) {
    const w = Math.floor(Math.min(b / 9.1, h / 4.7, 146));
    const abstand = Math.min(w * 0.18, (b - 8 * w) / 9), links = (b - 8 * w - 7 * abstand) / 2;
    const x = (i) => links + i * (w + abstand), y0 = Math.max(4, w * 0.05), y1 = y0 + w * HOEHE + w * 0.22;
    const schritt = REIHEN.map((n) => Math.min(w * 0.39, (h - y1 - w * HOEHE - 6) / Math.max(1, st.s[n].length - 1)));
    return {
      w,
      plaetze: [
        ...zellen(st).map((n, i) => ({ id: n, x: x(i), y: y0 })),
        ...ZIELE.map((n, i) => ({ id: n, x: x(4 + i), y: y0, zeichen: FARBEN[i].id })),
        ...REIHEN.map((n, i) => ({ id: n, x: x(i), y: y1 })),
      ],
      ort(name, i) {
        const r = Number(name[1]);
        if (name[0] === 'f') return { x: x(r), y: y0 };
        if (name[0] === 'z') return { x: x(4 + r), y: y0 };
        return { x: x(r), y: y1 + i * schritt[r] };
      },
    };
  },
});
