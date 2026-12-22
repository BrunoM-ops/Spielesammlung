// ============================================================
//  MINENSUCHER – Regeln (ohne Anzeige)
//
//  Besonderheit: Das Feld wird erst beim ersten Tipp gebaut. Es wird so
//  lange neu gemischt, bis man es nur mit Nachdenken lösen kann – Raten
//  ist nie nötig. Dafür spielt ein kleiner „Löser“ das Feld einmal durch.
//  Derselbe Löser gibt im Spiel die Tipps mit Erklärung.
//
//  Felder sind durchnummeriert: i = y * b + x
// ============================================================

export const STUFEN = {
  1: { name: 'Klein',  b: 9,  h: 6,  minen: 7,  nurEinfach: true },
  2: { name: 'Mittel', b: 12, h: 8,  minen: 14 },
  3: { name: 'Groß',   b: 16, h: 10, minen: 27 },
  4: { name: 'Profi',  b: 20, h: 13, minen: 48 },
};

export const ARTEN = {
  ruhig:     { name: 'Gemütlich', herzen: 3, text: 'Du hast 3 Herzen. Eine Mine kostet ein Herz, dann geht es weiter.' },
  klassisch: { name: 'Klassisch', herzen: 1, text: 'Wie das Original: Eine Mine, und die Runde ist vorbei.' },
};

const leereListe = (n) => new Array(n).fill(0);

export function erstelleSpiel({ art = 'ruhig', stufe = 1 }) {
  const { b, h, minen } = STUFEN[stufe];
  return {
    art, stufe, b, h, minen,
    mine: null,               // entsteht beim ersten Tipp
    zahl: null,
    offen: leereListe(b * h),
    fahne: leereListe(b * h),
    knall: leereListe(b * h), // ausgelöste Minen (Gemütlich)
    herzen: ARTEN[art].herzen,
    zeit: 0, tipps: 0, treffer: 0,
    ende: null,               // 'gewonnen' | 'verloren'
  };
}

export function nachbarn(b, h, i) {
  const x = i % b, y = Math.floor(i / b), liste = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < b && ny < h) liste.push(ny * b + nx);
    }
  }
  return liste;
}

const zahlen = (b, h, mine) => mine.map((_, i) => nachbarn(b, h, i).reduce((n, j) => n + mine[j], 0));

// ============================================================
//  LÖSER: ein einzelner logischer Schluss
//  bekannt[i] = 1: hier liegt sicher eine Mine (Fahne oder ausgelöst)
//  Ergebnis: { art, sicher: [..], minen: [..], zahlen: [..] } oder null
// ============================================================
export function naechsterSchluss({ b, h, minen, zahl, offen }, bekannt, nurEinfach = false) {
  const gruppen = [];
  const beiFeld = new Map();
  for (let i = 0; i < b * h; i++) {
    if (!offen[i] || !zahl[i]) continue;
    let rest = zahl[i];
    const zu = [];
    for (const j of nachbarn(b, h, i)) {
      if (bekannt[j]) rest--;
      else if (!offen[j]) zu.push(j);
    }
    if (!zu.length) continue;
    if (rest === 0) return { art: 'fertig', sicher: zu, minen: [], zahlen: [i] };
    if (rest === zu.length) return { art: 'voll', sicher: [], minen: zu, zahlen: [i] };
    const gruppe = { i, rest, zu };
    gruppen.push(gruppe);
    for (const j of zu) beiFeld.set(j, [...(beiFeld.get(j) ?? []), gruppe]);
  }

  // Alle Minen gefunden – oder nur noch Minen übrig?
  const zuGesamt = [];
  let restGesamt = minen;
  for (let i = 0; i < b * h; i++) {
    if (bekannt[i]) restGesamt--;
    else if (!offen[i]) zuGesamt.push(i);
  }
  if (zuGesamt.length && restGesamt === 0) return { art: 'zaehlenSicher', sicher: zuGesamt, minen: [], zahlen: [] };
  if (zuGesamt.length && restGesamt === zuGesamt.length) return { art: 'zaehlenMinen', sicher: [], minen: zuGesamt, zahlen: [] };
  if (nurEinfach) return null;

  // Zwei Zahlen vergleichen: Braucht die eine genau so viele Minen mehr, wie sie
  // eigene Felder hat, sind diese alle Minen – und die der anderen sicher.
  for (const a of gruppen) {
    const andere = new Set(a.zu.flatMap((j) => beiFeld.get(j)));
    for (const c of andere) {
      if (c === a) continue;
      const nurC = c.zu.filter((j) => !a.zu.includes(j));
      if (c.rest - a.rest !== nurC.length) continue;
      const nurA = a.zu.filter((j) => !c.zu.includes(j));
      if (nurA.length || nurC.length) return { art: 'vergleich', sicher: nurA, minen: nurC, zahlen: [a.i, c.i] };
    }
  }
  return null;
}

// Öffnet ein Feld; bei einer 0 auch alle Felder ringsum. Gibt die neuen Felder zurück.
function decke(b, h, zahl, offen, start, gesperrt = null) {
  const neu = [];
  const stapel = [start];
  while (stapel.length) {
    const i = stapel.pop();
    if (offen[i] || gesperrt?.[i]) continue;
    offen[i] = 1;
    neu.push(i);
    if (!zahl[i]) stapel.push(...nachbarn(b, h, i));
  }
  return neu;
}

function ohneRatenLoesbar(b, h, minen, mine, zahl, start, nurEinfach) {
  const offen = leereListe(b * h), bekannt = leereListe(b * h);
  let uebrig = b * h - minen - decke(b, h, zahl, offen, start).length;
  while (uebrig > 0) {
    const s = naechsterSchluss({ b, h, minen, zahl, offen }, bekannt, nurEinfach);
    if (!s) return false;
    for (const i of s.minen) bekannt[i] = 1;
    for (const i of s.sicher) uebrig -= decke(b, h, zahl, offen, i).length;
  }
  return true;
}

/** Verteilt die Minen: rund um den ersten Tipp ist frei, und Raten ist nie nötig. */
export function verteileMinen(s, start, zufall = Math.random) {
  const { b, h, minen } = s;
  const frei = new Set([start, ...nachbarn(b, h, start)]);
  const plaetze = [];
  for (let i = 0; i < b * h; i++) if (!frei.has(i)) plaetze.push(i);
  let versuche = 0;
  do {
    versuche++;
    for (let k = 0; k < minen; k++) {
      const r = k + Math.floor(zufall() * (plaetze.length - k));
      [plaetze[k], plaetze[r]] = [plaetze[r], plaetze[k]];
    }
    s.mine = leereListe(b * h);
    for (let k = 0; k < minen; k++) s.mine[plaetze[k]] = 1;
    s.zahl = zahlen(b, h, s.mine);
    s.ohneRaten = ohneRatenLoesbar(b, h, minen, s.mine, s.zahl, start, STUFEN[s.stufe].nurEinfach);
  } while (!s.ohneRaten && versuche < 3000);
  return versuche;
}

// ============================================================
//  SPIELZÜGE – geben Ereignisse für Klang und Anzeige zurück
//  { art: 'auf', felder } | { art: 'knall', i } | { art: 'fahne', i, an } | { art: 'ende', wie }
// ============================================================
export const istZu = (s, i) => !s.offen[i] && !s.knall[i];
export const minenUebrig = (s) => s.minen - s.fahne.reduce((a, c) => a + c, 0) - s.knall.reduce((a, c) => a + c, 0);

function graben(s, felder) {
  const ereignisse = [];
  const auf = [];
  for (const i of felder) {
    if (s.ende || !istZu(s, i) || s.fahne[i]) continue;
    if (s.mine[i]) {
      s.knall[i] = 1;
      s.herzen--;
      s.treffer++;
      ereignisse.push({ art: 'knall', i });
      if (s.herzen <= 0) s.ende = 'verloren';
    } else auf.push(...decke(s.b, s.h, s.zahl, s.offen, i, s.fahne));
  }
  if (auf.length) ereignisse.unshift({ art: 'auf', felder: auf });
  if (!s.ende && s.offen.reduce((a, c) => a + c, 0) === s.b * s.h - s.minen) s.ende = 'gewonnen';
  if (s.ende) ereignisse.push({ art: 'ende', wie: s.ende });
  return ereignisse;
}

/** Tipp auf ein Feld: zu → graben, Zahl mit genug Fahnen → Rest ringsum öffnen. */
export function oeffne(s, i) {
  if (s.ende) return [];
  if (!s.mine) verteileMinen(s, i);
  if (!s.offen[i]) return graben(s, [i]);
  const rund = nachbarn(s.b, s.h, i);
  const markiert = rund.filter((j) => s.fahne[j] || s.knall[j]).length;
  return s.zahl[i] && markiert === s.zahl[i] ? graben(s, rund) : [];
}

export function setzeFahne(s, i) {
  if (s.ende || !s.mine || !istZu(s, i)) return [];
  s.fahne[i] = s.fahne[i] ? 0 : 1;
  return [{ art: 'fahne', i, an: !!s.fahne[i] }];
}

/** Tipp mit Erklärung: { text, sicher, minen, zahlen, falsch } */
export function hilfe(s) {
  if (s.ende || !s.mine) return null;
  const leer = { sicher: [], minen: [], zahlen: [], falsch: [] };
  const falsch = s.fahne.findIndex((f, i) => f && !s.mine[i]);
  if (falsch >= 0) return { ...leer, falsch: [falsch], text: 'Diese Fahne stimmt nicht. Nimm sie wieder weg.' };
  const bekannt = s.fahne.map((f, i) => (f || s.knall[i] ? 1 : 0));
  const e = naechsterSchluss(s, bekannt);
  if (!e) {
    const i = s.mine.findIndex((m, k) => !m && !s.offen[k]);
    return i < 0 ? null : { ...leer, sicher: [i], text: 'Hier ist es sicher. Grab dieses Feld auf.' };
  }
  const z = e.zahlen.map((i) => s.zahl[i]);
  const text = {
    fertig: `Die ${z[0]} hat schon alle Minen gefunden. ${e.sicher.length > 1 ? 'Die grünen Felder sind' : 'Das grüne Feld ist'} sicher.`,
    voll: e.minen.length > 1
      ? `Die ${z[0]} passt nur, wenn unter allen roten Feldern Minen liegen. Setz dort Fahnen.`
      : `Die ${z[0]} passt nur, wenn unter dem roten Feld eine Mine liegt. Setz dort eine Fahne.`,
    vergleich: `Vergleich die ${z[0]} und die ${z[1]}. ${[
      e.minen.length ? (e.minen.length > 1 ? 'Unter allen roten Feldern liegen Minen.' : 'Unter Rot liegt eine Mine.') : '',
      e.sicher.length ? 'Grün ist sicher.' : ''].filter(Boolean).join(' ')}`,
    zaehlenSicher: 'Alle Minen sind gefunden. Der Rest ist sicher.',
    zaehlenMinen: 'Es sind nur noch Minen übrig. Setz überall Fahnen.',
  }[e.art];
  return { ...leer, ...e, text };
}

/** 3 Sterne ohne Mine und ohne Tipp, 2 Sterne mit einer Hilfe, sonst 1. */
export function sterneFuer(s) {
  if (s.ende !== 'gewonnen') return 0;
  return Math.max(1, 3 - s.treffer - s.tipps);
}

/** Punkte: große Felder zählen mehr, schnell sein gibt etwas dazu, Hilfen kosten. */
export function punkteFuer(s) {
  if (s.ende !== 'gewonnen') return 0;
  const grund = s.minen * 20;
  const eile = Math.max(0, Math.round(s.minen * 10 - s.zeit));
  const abzug = (s.treffer + s.tipps) * 20;
  return Math.max(10, grund + eile - abzug + (s.art === 'klassisch' ? s.minen * 5 : 0));
}

// ---------- Zwischenstand ----------
export function merkeSpiel(s) {
  const t = (l) => l.join('');
  return {
    art: s.art, stufe: s.stufe, mine: t(s.mine), offen: t(s.offen), fahne: t(s.fahne), knall: t(s.knall),
    herzen: s.herzen, zeit: Math.round(s.zeit), tipps: s.tipps, treffer: s.treffer,
  };
}

/** Baut die gemerkte Partie wieder auf – oder null, wenn etwas nicht passt. */
export function ladeSpiel(d) {
  if (!d || !ARTEN[d.art] || !STUFEN[d.stufe]) return null;
  const s = erstelleSpiel(d);
  for (const k of ['mine', 'offen', 'fahne', 'knall']) {
    if (typeof d[k] !== 'string' || d[k].length !== s.b * s.h) return null;
    s[k] = [...d[k]].map((z) => (z === '1' ? 1 : 0));
  }
  s.zahl = zahlen(s.b, s.h, s.mine);
  for (const k of ['herzen', 'zeit', 'tipps', 'treffer']) s[k] = Number(d[k]) || 0;
  return s.herzen > 0 ? s : null;
}
