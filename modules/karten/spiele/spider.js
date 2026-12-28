// ============================================================
//  SPIDER – Regeln, Löser, Erklärung und Tutorial
//  104 Karten. Stapelnamen: t0…t9 = Reihen, z0…z7 = fertige Folgen, stapel = Nachziehstapel
// ============================================================

import { mische, farbe, wert, karte } from '../deck.js';
import { legespiel, ZU, zu, nr, oben } from '../legespiel.js';
import { suche } from '../suche.js';
import { HOEHE } from '../tisch.js';

const REIHEN = Array.from({ length: 10 }, (_, i) => `t${i}`);
const FOLGEN = Array.from({ length: 8 }, (_, i) => `z${i}`);
const FARBWAHL = { 1: [1], 2: [1, 2], 3: [0, 1, 2, 3] };      // nur Pik | Pik und Herz | alle vier

const folgt = (k, unten) => farbe(k) === farbe(unten) && wert(k) === wert(unten) - 1;
/** Ab welcher Stelle liegt unten eine Folge in einer Farbe? */
const folgeAb = (s) => { let i = s.length - 1; while (i > 0 && !zu(s[i - 1]) && folgt(s[i], s[i - 1])) i--; return Math.max(0, i); };
const fertigeFolge = (s) => s.length >= 13 && wert(oben(s)) === 1 && wert(s[s.length - 13]) === 13 && folgeAb(s) <= s.length - 13;

// ---------- Züge (für Löser und Spiel gleich) ----------
//  Kurzform: t Reihen, d Nachziehstapel, f fertige Folgen
function lege(z, aendere) {
  const n = { t: [...z.t], d: z.d, f: z.f };
  aendere(n);
  for (let i = 0; i < 10; i++) {
    let s = n.t[i];
    if (fertigeFolge(s)) { s = s.slice(0, -13); n.f++; }
    if (s.length && zu(oben(s))) s = [...s.slice(0, -1), nr(oben(s))];
    n.t[i] = s;
  }
  return n;
}
function zuege(z) {
  const neu = [];
  const leer = z.t.findIndex((s) => !s.length);
  if (z.d.length && leer < 0) {
    neu.push({ z: lege(z, (n) => { n.d = z.d.slice(0, -10); for (let i = 0; i < 10; i++) n.t[i] = [...z.t[i], nr(z.d[z.d.length - 1 - i])]; }), tue: [{ art: 'stapel' }] });
  }
  z.t.forEach((s, i) => {
    if (!s.length) return;
    const ab = folgeAb(s);
    const zug = (j, a) => neu.push({ z: lege(z, (n) => { n.t[i] = s.slice(0, a); n.t[j] = [...z.t[j], ...s.slice(a)]; }), tue: [{ art: 'zug', von: `t${i}`, nach: `t${j}`, n: s.length - a }] });
    z.t.forEach((u, j) => {
      if (i === j) return;
      if (!u.length) { if (j === leer && ab > 0) zug(j, ab); return; }
      const a = s.length - (wert(oben(u)) - wert(oben(s)));
      // Eine Folge nur teilen, wenn sie dadurch in ihrer Farbe weiterwächst
      if (a < s.length && a >= ab && wert(s[a]) === wert(oben(u)) - 1 && (a === ab || farbe(s[a]) === farbe(oben(u)))) zug(j, a);
    });
  });
  return neu;
}
function rest(z) {
  if (z.f === 8) return 0;
  let r = (8 - z.f) * 26 + z.d.length * 1.4;
  for (const s of z.t) {
    if (!s.length) { r -= 8; continue; }
    for (let i = 0; i < s.length; i++) {
      if (zu(s[i])) r += 5;
      else if (i && !zu(s[i - 1])) r += folgt(s[i], s[i - 1]) ? -1 : wert(s[i]) === wert(s[i - 1]) - 1 ? 1 : 3;
    }
  }
  return Math.max(1, r + 100);
}
const loeser = { zuege, rest, name: (z) => `${z.d.length}|${z.t.map((s) => s.map((k) => (zu(k) ? k : k % 52)).join('.')).sort().join('/')}` };
const kurzform = (st) => ({ t: REIHEN.map((n) => st.s[n]), d: st.s.stapel, f: FOLGEN.filter((n) => st.s[n].length).length });
export const loese = (st, grenze) => suche(kurzform(st), loeser, Math.min(grenze, st.farben === 3 ? 2500 : 6000));

/** Kein sicherer Weg bekannt: ein Zug, der die Lage verbessert, sonst neue Karten. */
function vorschlag(st) {
  const z = kurzform(st), jetzt = rest(z);
  const alle = zuege(z).map((n) => ({ a: n.tue[0], r: rest(n.z) })).sort((a, b) => a.r - b.r);
  return (alle.find((x) => x.a.art === 'zug' && x.r < jetzt) ?? alle.find((x) => x.a.art === 'stapel')
    // Leere Reihe füllen, damit neu ausgeteilt werden kann
    ?? (st.s.stapel.length ? alle.find((x) => !st.s[x.a.nach]?.length) : null))?.a ?? null;
}

// ---------- Regeln ----------
function verteile(stufe) {
  const farben = FARBWAHL[stufe], jeFarbe = 8 / farben.length, alle = [];
  for (const f of farben) for (let d = 0; d < jeFarbe; d++) for (let w = 1; w <= 13; w++) alle.push(karte(f, w) + 52 * d);
  const deck = mische(alle), s = {};
  for (const n of [...FOLGEN, ...REIHEN]) s[n] = [];
  for (let i = 0; i < 54; i++) s[REIHEN[i % 10]].push(deck.pop() + (i < 44 ? ZU : 0));
  s.stapel = deck.map((k) => k + ZU);
  return { s, punkte: 500, farben: stufe };
}
export function austeilen(einst) {
  const stufe = FARBWAHL[einst.stufe] ? einst.stufe : 1, bis = Date.now() + 2500;
  let st;
  do {
    st = verteile(stufe);
    if (stufe === 3) return st;            // vier Farben: einfach gemischt, wie am echten Tisch
    if (loese(st, 6000).weg) return { ...st, loesbar: true };
  } while (Date.now() < bis);
  return st;
}
function wende(st, a) {
  const { s } = st;
  if (a.art === 'stapel') for (const n of REIHEN) s[n].push(nr(s.stapel.pop()));
  else s[a.nach].push(...s[a.von].splice(-a.n));
  st.punkte = Math.max(0, st.punkte - 1);
  for (const n of REIHEN) {
    if (fertigeFolge(s[n])) {
      s[FOLGEN.find((z) => !s[z].length)].push(...s[n].splice(-13).reverse());
      st.punkte += 100;
    }
    if (s[n].length && zu(oben(s[n]))) s[n].push(nr(s[n].pop()));
  }
}
const passt = (st, karten, von, nach) => nach[0] === 't' && (!st.s[nach].length || wert(karten[0]) === wert(oben(st.s[nach])) - 1);

// ---------- Tutorial ----------
const P = (w, d = 0) => karte(1, w) + 52 * d;
const reihe = (von, bis, d) => Array.from({ length: von - bis + 1 }, (_, i) => P(von - i, d));
const uebung = {
  s: {
    ...Object.fromEntries(FOLGEN.map((n) => [n, []])),
    t0: [P(4, 1) + ZU, P(9)], t1: [P(3, 1) + ZU, P(10)], t2: [P(2, 2) + ZU, P(13, 2)], t3: [...reihe(13, 3, 3)], t4: [P(8, 1) + ZU, P(6, 1)],
    t5: [P(5, 2) + ZU, P(12, 2)], t6: [P(13, 1)], t7: [P(9, 2) + ZU, P(4, 2)], t8: [P(11, 1) + ZU, P(7, 2)], t9: [P(11, 2)],
    stapel: [P(8, 4), P(5, 5), P(10, 4), P(6, 5), P(3, 4), P(12, 5), P(2, 3), P(9, 5), P(6, 4), P(1, 4)].map((k) => k + ZU),
  },
  punkte: 500, zuege: 0, farben: 1,
};
// Die Karten kommen von hinten: t0 bekommt die letzte (Ass), t3 die viertletzte (2)
const zug = (von, nach) => (a) => a.art === 'zug' && a.von === von && a.nach === nach;

export default legespiel({
  hinten: true,          // liegt im Auswahlfenster unter „Weitere Spiele“
  id: 'spider', name: 'Spider', kurz: 'Lange Reihen vom König bis zum Ass', symbol: [P(1), P(12), P(13)],
  nachziehstapel: 'stapel', stapelText: 'Teile neue Karten aus',
  stufen: [[1, 'Leicht', '1 Farbe'], [2, 'Mittel', '2 Farben'], [3, 'Schwer', '4 Farben']],
  stufenText: {
    1: 'Alle Karten sind Pik. Ideal zum Kennenlernen.',
    2: 'Pik und Herz. Jetzt musst du auf die Farben achten.',
    3: 'Alle vier Farben. Das geht nicht jedes Mal auf, auch bei Profis nicht.',
  },
  regeln: [
    '<b>Ziel:</b> Baue acht komplette Folgen vom König bis zum Ass in einer Farbe. Ist eine fertig, wandert sie von allein nach oben.',
    '<b>Legen:</b> Jede Karte darf auf eine, die um eins höher ist. Die Farbe ist dabei egal.',
    '<b>Zusammen bewegen</b> darfst du Karten nur, wenn sie in einer Farbe lückenlos aufeinander folgen.',
    '<b>Verdeckte Karten</b> drehen sich um, sobald sie frei liegen.',
    '<b>Eine leere Reihe</b> darf jede Karte aufnehmen. Sie ist sehr wertvoll.',
    '<b>Neue Karten:</b> Tippe oben links auf den Stapel, dann bekommt jede Reihe eine Karte. Das geht fünfmal und nur, wenn keine Reihe leer ist.',
    '<b>Punkte:</b> Du startest mit 500. Jeder Zug kostet 1, jede fertige Folge bringt 100.',
    '<b>Gemischt wird ehrlich.</b> Bei einer und zwei Farben sucht der Computer vorher einen Weg, der aufgeht. Bei vier Farben teilt er einfach aus.',
  ],
  tutorial: [
    { lade: uebung, text: 'Willkommen bei Spider! Du baust Folgen vom König bis zum Ass. Oben rechts ist Platz für acht fertige Folgen.', zeige: ['p:z0'] },
    { text: 'Jede Karte darf auf eine, die um eins höher ist. Tippe auf die 9 ganz links, sie passt auf die 10.', zeige: [P(9), P(10)], erlaubt: zug('t0', 't1') },
    { text: 'Darunter hat sich eine Karte umgedreht. 10 und 9 gehören jetzt zusammen. Tippe auf die 10, dann wandern beide auf den Buben.', zeige: [P(10), P(11, 2)], erlaubt: zug('t1', 't9') },
    { text: 'Hier fehlen nur noch 2 und Ass bis zur fertigen Folge! Tippe oben links auf den Stapel: Jede Reihe bekommt eine neue Karte.', zeige: [P(1, 4)], erlaubt: (a) => a.art === 'stapel' },
    { text: 'Eine 2 ist genau an der richtigen Stelle gelandet, und ganz links liegt ein Ass. Tippe es an!', zeige: [P(1, 4), P(2, 3)], erlaubt: zug('t0', 't3') },
    { text: 'König bis Ass, die Folge ist komplett und wandert nach oben! Schaffst du alle acht, hast du gewonnen. Tipp: Räume früh eine Reihe leer.' },
  ],
  austeilen, wende, passt, loese, vorschlag,
  greifbar: (st, name, i) => name[0] === 't' && !zu(st.s[name][i]) && i >= folgeAb(st.s[name]),
  istAblage: (name) => name[0] === 'z',
  ziele(st, karten) {
    // Gleiche Farbe zuerst, leere Reihe zuletzt
    const guete = (n) => { const s = st.s[n]; return !s.length ? 2 : farbe(oben(s)) === farbe(karten[0]) ? 0 : 1; };
    return [...REIHEN].sort((a, b) => guete(a) - guete(b));
  },
  stapelAktion: (st, name) => (name === 'stapel' && st.s.stapel.length && REIHEN.every((n) => st.s[n].length) ? { art: 'stapel' } : null),
  sperre: (st) => (st.s.stapel.length ? 'Fülle erst die leeren Reihen' : ''),
  stellung: (st) => JSON.stringify(st.s),
  zielText: (nach, auf) => (auf ? `passt auf ${auf}` : 'in die leere Reihe legen'),
  gewonnen: (st) => FOLGEN.every((n) => st.s[n].length),
  aufraeumen: () => null,
  layout(st, b, h) {
    const w = Math.floor(Math.min(b / 10.95, h / 4.7, 130)), abstand = Math.min(w * 0.14, (b - 10 * w) / 11);
    const links = (b - 10 * w - 9 * abstand) / 2, x = (i) => links + i * (w + abstand);
    const y0 = Math.max(4, w * 0.05), y1 = y0 + w * HOEHE + w * 0.22, dicht = w * 0.15, offen = w * 0.4;
    const mass = REIHEN.map((n) => {
      const s = st.s[n], v = s.filter(zu).length, o = Math.max(0, s.length - v - 1), platz = h - y1 - w * HOEHE - 6;
      const eng = v ? Math.max(w * 0.06, Math.min(dicht, (platz - o * offen) / v)) : 0;
      return { v, eng, weit: o ? Math.min(offen, (platz - v * eng) / o) : offen };
    });
    const zx = (i) => x(9) - (7 - i) * w * 0.62;
    return {
      w,
      plaetze: [
        { id: 'stapel', x: x(0), y: y0 },
        ...FOLGEN.map((n, i) => ({ id: n, x: zx(i), y: y0 })),
        ...REIHEN.map((n, i) => ({ id: n, x: x(i), y: y1 })),
      ],
      z: (name) => (name[0] === 'z' ? Number(name[1]) * 20 : 0),
      ort(name, i) {
        // Fünf kleine Stufen zeigen, wie oft noch ausgeteilt werden kann
        if (name === 'stapel') return { x: x(0) + Math.floor(i / 10) * w * 0.16, y: y0 };
        if (name[0] === 'z') return { x: zx(Number(name[1])), y: y0 };
        const r = Number(name[1]), { v, eng, weit } = mass[r];
        return { x: x(r), y: y1 + Math.min(i, v) * eng + Math.max(0, i - v) * weit };
      },
    };
  },
});
