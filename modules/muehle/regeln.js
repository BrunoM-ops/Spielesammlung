// ============================================================
//  MÜHLE – Spielregeln und Computergegner
//  Reine Logik, kein Aussehen. Die Optiken lesen nur den Zustand.
//
//  Brett: 24 Punkte in drei Ringen (außen 0–7, Mitte 8–15, innen 16–23).
//  Jeder Ring läuft im Uhrzeigersinn ab der Ecke oben links.
//  Farben: 1 = hell (beginnt), 2 = dunkel, 0 = leer.
// ============================================================

export const HELL = 1;
export const DUNKEL = 2;
export const gegner = (f) => 3 - f;

// ---------- Brett-Geometrie ----------
/** Position jedes Punktes auf einem 7x7-Raster (0–6). */
export const PUNKTE = [];
for (let ring = 0; ring < 3; ring++) {
  const lo = ring, hi = 6 - ring, mi = 3;
  PUNKTE.push([lo, lo], [mi, lo], [hi, lo], [hi, mi], [hi, hi], [mi, hi], [lo, hi], [lo, mi]);
}

export const NACHBARN = PUNKTE.map(() => []);
export const MUEHLEN = [];
for (let ring = 0; ring < 3; ring++) {
  for (let i = 0; i < 8; i++) {
    const p = ring * 8 + i;
    NACHBARN[p].push(ring * 8 + (i + 1) % 8, ring * 8 + (i + 7) % 8);
    if (i % 2 === 1) {
      if (ring > 0) NACHBARN[p].push(p - 8);
      if (ring < 2) NACHBARN[p].push(p + 8);
    }
    if (i % 2 === 0) MUEHLEN.push([p, ring * 8 + i + 1, ring * 8 + (i + 2) % 8]);
  }
}
for (const i of [1, 3, 5, 7]) MUEHLEN.push([i, 8 + i, 16 + i]);

/** Zu jedem Punkt die zwei Mühlen, in denen er liegt. */
const MUEHLEN_VON = PUNKTE.map((_, p) => MUEHLEN.filter((m) => m.includes(p)));

// ---------- Zustand ----------
export const STEINE_PRO_SPIELER = 9;
const REMIS_NACH_ZUEGEN = 50; // Züge ohne Mühle in der Zieh-Phase

export function neuesSpiel() {
  return {
    brett: Array(24).fill(0),
    hand: [0, STEINE_PRO_SPIELER, STEINE_PRO_SPIELER], // noch zu setzende Steine je Farbe
    amZug: HELL,
    ruhig: 0,          // Züge ohne Mühle
    ende: null,        // null | { sieger: 1|2|0, grund: '…' }
  };
}

export function kopie(s) {
  return { brett: s.brett.slice(), hand: s.hand.slice(), amZug: s.amZug, ruhig: s.ruhig, ende: s.ende };
}

export function anzahl(s, f) {
  let n = 0;
  for (const x of s.brett) if (x === f) n++;
  return n;
}

/** 'setzen' | 'ziehen' | 'springen' */
export function phase(s, f = s.amZug) {
  if (s.hand[f] > 0) return 'setzen';
  return anzahl(s, f) === 3 ? 'springen' : 'ziehen';
}

export function inMuehle(brett, p) {
  const f = brett[p];
  return f !== 0 && MUEHLEN_VON[p].some((m) => brett[m[0]] === f && brett[m[1]] === f && brett[m[2]] === f);
}

/** Schließt der Stein von "von" nach "nach" (von = -1: setzen) eine Mühle? */
export function bildetMuehle(s, von, nach, f = s.amZug) {
  return MUEHLEN_VON[nach].some((m) => m.every((q) => q === nach || (q !== von && s.brett[q] === f)));
}

/** Welche gegnerischen Steine dürfen geschlagen werden? (Steine in Mühlen nur, wenn alle in Mühlen sind) */
export function schlagbar(brett, f) {
  const opfer = [];
  const frei = [];
  brett.forEach((x, p) => {
    if (x !== f) return;
    opfer.push(p);
    if (!inMuehle(brett, p)) frei.push(p);
  });
  return frei.length ? frei : opfer;
}

/** Einfache Züge ohne Schlagen: [{ von, nach }] */
export function einfacheZuege(s, f = s.amZug) {
  const z = [];
  const ph = phase(s, f);
  const leer = [];
  s.brett.forEach((x, p) => { if (x === 0) leer.push(p); });
  if (ph === 'setzen') {
    for (const p of leer) z.push({ von: -1, nach: p });
  } else {
    s.brett.forEach((x, von) => {
      if (x !== f) return;
      const ziele = ph === 'springen' ? leer : NACHBARN[von].filter((n) => s.brett[n] === 0);
      for (const nach of ziele) z.push({ von, nach });
    });
  }
  return z;
}

/** Vollständige Züge inklusive Schlagen: [{ von, nach, schlag }] (schlag = -1: kein Schlag) */
export function alleZuege(s) {
  const z = [];
  const f = s.amZug;
  for (const { von, nach } of einfacheZuege(s)) {
    if (bildetMuehle(s, von, nach)) {
      const b = s.brett.slice();
      if (von >= 0) b[von] = 0;
      b[nach] = f;
      for (const schlag of schlagbar(b, gegner(f))) z.push({ von, nach, schlag });
    } else {
      z.push({ von, nach, schlag: -1 });
    }
  }
  return z;
}

/** Führt einen vollständigen Zug aus und gibt den neuen Zustand zurück. */
export function fuehreAus(s, zug) {
  const n = kopie(s);
  const f = s.amZug;
  if (zug.von < 0) n.hand[f]--;
  else n.brett[zug.von] = 0;
  n.brett[zug.nach] = f;
  if (zug.schlag >= 0) {
    n.brett[zug.schlag] = 0;
    n.ruhig = 0;
  } else if (s.hand[1] + s.hand[2] === 0) {
    n.ruhig++;
  }
  n.amZug = gegner(f);
  n.ende = pruefeEnde(n);
  return n;
}

function pruefeEnde(s) {
  const f = s.amZug;
  if (anzahl(s, f) + s.hand[f] < 3) return { sieger: gegner(f), grund: 'steine' };
  if (einfacheZuege(s, f).length === 0) return { sieger: gegner(f), grund: 'blockiert' };
  if (s.ruhig >= REMIS_NACH_ZUEGEN) return { sieger: 0, grund: 'remis' };
  return null;
}

/** Kurzer Text-Schlüssel einer Stellung (für Wiederholungen). */
export function stellungsSchluessel(s) {
  return s.brett.join('') + s.amZug + s.hand[1] + s.hand[2];
}

/** Punkte, auf denen Farbe f im nächsten Zug eine Mühle schließen könnte. */
export function muehlenChancen(s, f) {
  const t = { ...s, amZug: f };
  const ziele = new Set();
  for (const { von, nach } of einfacheZuege(t, f)) if (bildetMuehle(t, von, nach, f)) ziele.add(nach);
  return [...ziele];
}

// ============================================================
//  COMPUTERGEGNER
//  stufe 1 = leicht (macht oft zufällige Züge),
//  stufe 2 = mittel (denkt 3 Halbzüge voraus),
//  stufe 3 = schwer (denkt so weit, wie es in ~0,8 s geht).
// ============================================================

const SIEG = 100000;

function bewerte(s, f) {
  if (s.ende) {
    if (s.ende.sieger === 0) return 0;
    return s.ende.sieger === f ? SIEG : -SIEG;
  }
  const g = gegner(f);
  let wert = 0;
  wert += 120 * ((anzahl(s, f) + s.hand[f]) - (anzahl(s, g) + s.hand[g]));
  // offene Zweier (zwei eigene + ein leerer Punkt in einer Linie) und fertige Mühlen
  for (const m of MUEHLEN) {
    let a = 0, b = 0, leer = 0;
    for (const p of m) {
      const x = s.brett[p];
      if (x === f) a++; else if (x === g) b++; else leer++;
    }
    if (a === 2 && leer === 1) wert += 14;
    if (b === 2 && leer === 1) wert -= 14;
    if (a === 3) wert += 22;
    if (b === 3) wert -= 22;
  }
  // Beweglichkeit zählt erst beim Ziehen
  if (phase(s, f) === 'ziehen') wert += 4 * einfacheZuege(s, f).length;
  if (phase(s, g) === 'ziehen') wert -= 4 * einfacheZuege(s, g).length;
  // Kreuzungspunkte mit 4 Nachbarn sind beim Setzen wertvoll
  if (s.hand[f] + s.hand[g] > 0) {
    for (const p of [9, 11, 13, 15]) {
      if (s.brett[p] === f) wert += 6; else if (s.brett[p] === g) wert -= 6;
    }
  }
  return wert;
}

function sortiere(zuege) {
  // Schläge zuerst prüfen – das macht die Suche schneller
  return zuege.sort((a, b) => (b.schlag >= 0) - (a.schlag >= 0));
}

class Zeitende extends Error {}

function suche(s, tiefe, alpha, beta, frist) {
  if (s.ende || tiefe === 0) return bewerte(s, s.amZug);
  if (frist && performance.now() > frist) throw new Zeitende();
  let bester = -Infinity;
  for (const zug of sortiere(alleZuege(s))) {
    const wert = -suche(fuehreAus(s, zug), tiefe - 1, -beta, -alpha, frist);
    if (wert > bester) bester = wert;
    if (wert > alpha) alpha = wert;
    if (alpha >= beta) break;
  }
  // schnellere Siege bevorzugen, Niederlagen hinauszögern
  return bester > SIEG / 2 ? bester - 1 : bester < -SIEG / 2 ? bester + 1 : bester;
}

function besteZuege(s, tiefe, frist) {
  let bester = -Infinity;
  let liste = [];
  for (const zug of sortiere(alleZuege(s))) {
    const wert = -suche(fuehreAus(s, zug), tiefe - 1, -Infinity, -bester + 1, frist);
    if (wert > bester) { bester = wert; liste = [zug]; }
    else if (wert === bester) liste.push(zug);
  }
  return liste;
}

const zufall = (liste) => liste[Math.floor(Math.random() * liste.length)];

/** Wählt einen Zug für den Computer. */
export function computerZug(s, stufe = 2) {
  const zuege = alleZuege(s);
  if (zuege.length === 1) return zuege[0];
  if (stufe <= 1) {
    // leicht: schließt meistens Mühlen, sonst oft zufällig
    if (Math.random() < 0.45) return zufall(zuege);
    return zufall(besteZuege(s, 1));
  }
  if (stufe === 2) {
    if (Math.random() < 0.1) return zufall(besteZuege(s, 1));
    return zufall(besteZuege(s, 3));
  }
  // schwer: immer tiefer suchen, bis die Zeit um ist
  const frist = performance.now() + 800;
  let beste = besteZuege(s, 2);
  for (let tiefe = 3; tiefe <= 8; tiefe++) {
    try {
      beste = besteZuege(s, tiefe, frist);
    } catch (e) {
      if (e instanceof Zeitende) break;
      throw e;
    }
  }
  return zufall(beste);
}
