// ============================================================
//  SNAKE – Spielregeln (ohne Zeichnen, ohne Bedienung)
//
//  Das Feld ist ein Gitter aus SPALTEN × ZEILEN Kästchen.
//  Die Schlange ist eine Liste von Kästchen, Kopf zuerst.
//  Bei jedem Schritt rückt sie ein Kästchen weiter.
// ============================================================

export const SPALTEN = 24;
export const ZEILEN = 16;

/** Tempo = Schritte pro Sekunde am Anfang. */
export const STUFEN = {
  1: { name: 'Gemütlich', tempo: 4.2, faktor: 1 },
  2: { name: 'Normal', tempo: 6, faktor: 1.5 },
  3: { name: 'Flott', tempo: 8.5, faktor: 2 },
};

export const ARTEN = {
  frei: { name: 'Ohne Rand', text: 'Am Rand kommst du auf der anderen Seite wieder raus.' },
  rand: { name: 'Mit Rand', text: 'Der Rand ist eine Wand – nicht dagegen fahren!' },
  labyrinth: { name: 'Labyrinth', text: 'Rand und Mauern im Feld. Für Profis.' },
};

/** Mauern im Labyrinth: [x, y, breite, höhe]. Reihe 8 bleibt frei (Startplatz). */
const LABYRINTHE = [
  [[5, 4, 14, 1], [5, 11, 14, 1]],
  [[5, 3, 1, 4], [18, 3, 1, 4], [5, 10, 1, 4], [18, 10, 1, 4], [9, 3, 6, 1], [9, 12, 6, 1]],
  [[3, 2, 7, 1], [14, 2, 7, 1], [3, 13, 7, 1], [14, 13, 7, 1], [3, 2, 1, 4], [20, 2, 1, 4], [3, 10, 1, 4], [20, 10, 1, 4]],
];
export const ANZAHL_LABYRINTHE = LABYRINTHE.length;

export const RICHTUNGEN = { hoch: [0, -1], runter: [0, 1], links: [-1, 0], rechts: [1, 0] };
const GEGENTEIL = { hoch: 'runter', runter: 'hoch', links: 'rechts', rechts: 'links' };

export const SORTEN = 5;          // verschiedene Futter-Bilder je Optik
const BONUS_ALLE = 5;             // nach jedem 5. Futter kommt ein Bonus
const BONUS_DAUER = 40;           // so viele Schritte bleibt er liegen

export function mauernFuer(art, layout) {
  const m = [];
  if (art !== 'labyrinth') return m;
  for (const [x, y, w, h] of LABYRINTHE[layout % LABYRINTHE.length]) {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) m.push({ x: x + i, y: y + j });
  }
  return m;
}

/** Neues Spiel. */
export function erstelleSpiel({ art = 'frei', stufe = 1, layout = 0 } = {}) {
  const s = {
    art, stufe, layout,
    mauern: mauernFuer(art, layout),
    schlange: [{ x: 6, y: 8 }, { x: 5, y: 8 }, { x: 4, y: 8 }, { x: 3, y: 8 }],
    richtung: 'rechts',
    warteschlange: [],
    futter: null,
    bonus: null,        // { x, y, sorte, rest }
    gegessen: 0,
    punkte: 0,
    wachsen: 0,
    schritte: 0,
    alterSchwanz: null, // wo das Schwanzende vor dem letzten Schritt war (für weiches Gleiten)
    ende: null,         // null | 'wand' | 'selbst' | 'voll'
  };
  s.futter = { ...freiesFeld(s), sorte: 0 };
  return s;
}

/** Stellt ein gespeichertes Spiel wieder her (Mauern werden neu berechnet). */
export function ladeSpiel(daten) {
  const s = { ...erstelleSpiel(daten), ...daten };
  s.mauern = mauernFuer(s.art, s.layout);
  s.warteschlange = [];
  s.alterSchwanz = null;
  return s;
}

/** Was gespeichert werden muss, um später weiterzuspielen. */
export function merkeSpiel(s) {
  const { art, stufe, layout, schlange, richtung, futter, bonus, gegessen, punkte, wachsen, schritte } = s;
  return { art, stufe, layout, schlange, richtung, futter, bonus, gegessen, punkte, wachsen, schritte };
}

/** Schritte pro Sekunde – wird mit jedem Futter ein kleines bisschen schneller (höchstens +35 %). */
export function tempo(s) {
  return STUFEN[s.stufe].tempo * (1 + Math.min(0.35, s.gegessen * 0.012));
}

/** Merkt sich eine Lenk-Eingabe (bis zu 3 im Voraus, damit schnelle Kurven klappen). */
export function lenke(s, name) {
  if (!RICHTUNGEN[name]) return false;
  const letzte = s.warteschlange.length ? s.warteschlange[s.warteschlange.length - 1] : s.richtung;
  if (name === letzte || name === GEGENTEIL[letzte]) return false;
  if (s.warteschlange.length >= 3) return false;
  s.warteschlange.push(name);
  return true;
}

const gleich = (a, b) => a && b && a.x === b.x && a.y === b.y;

function belegt(s, x, y) {
  return s.schlange.some((t) => t.x === x && t.y === y)
    || s.mauern.some((m) => m.x === x && m.y === y)
    || (s.futter && s.futter.x === x && s.futter.y === y)
    || (s.bonus && s.bonus.x === x && s.bonus.y === y);
}

function freiesFeld(s) {
  const frei = [];
  const kopf = s.schlange[0];
  for (let y = 0; y < ZEILEN; y++) {
    for (let x = 0; x < SPALTEN; x++) {
      if (belegt(s, x, y)) continue;
      frei.push({ x, y, nah: Math.abs(x - kopf.x) + Math.abs(y - kopf.y) < 3 });
    }
  }
  if (!frei.length) return null;
  // nicht direkt vor die Nase legen, wenn es anders geht
  const weiter = frei.filter((f) => !f.nah);
  const liste = weiter.length ? weiter : frei;
  const f = liste[Math.floor(Math.random() * liste.length)];
  return { x: f.x, y: f.y };
}

/** Ein Schritt. Gibt eine Liste von Ereignissen zurück: fressen, bonus, bonusWeg, ende. */
export function schritt(s) {
  const ereignisse = [];
  if (s.ende) return ereignisse;
  if (s.warteschlange.length) s.richtung = s.warteschlange.shift();
  const [dx, dy] = RICHTUNGEN[s.richtung];
  const kopf = s.schlange[0];
  let x = kopf.x + dx;
  let y = kopf.y + dy;

  if (s.art === 'frei') {
    x = (x + SPALTEN) % SPALTEN;
    y = (y + ZEILEN) % ZEILEN;
  } else if (x < 0 || y < 0 || x >= SPALTEN || y >= ZEILEN) {
    s.ende = 'wand';
    ereignisse.push({ art: 'ende', grund: 'wand' });
    return ereignisse;
  }
  if (s.mauern.some((m) => m.x === x && m.y === y)) {
    s.ende = 'wand';
    ereignisse.push({ art: 'ende', grund: 'wand' });
    return ereignisse;
  }
  // Das Schwanzende rückt mit – dort darf der Kopf hin (außer die Schlange wächst gerade).
  const koerper = s.wachsen > 0 ? s.schlange : s.schlange.slice(0, -1);
  if (koerper.some((t) => t.x === x && t.y === y)) {
    s.ende = 'selbst';
    ereignisse.push({ art: 'ende', grund: 'selbst' });
    return ereignisse;
  }

  s.schlange.unshift({ x, y });
  s.schritte += 1;
  if (s.wachsen > 0) { s.wachsen -= 1; s.alterSchwanz = null; } else s.alterSchwanz = s.schlange.pop();

  const kopfNeu = s.schlange[0];
  if (gleich(kopfNeu, s.futter)) {
    s.gegessen += 1;
    s.wachsen += 1;
    const punkte = Math.round(10 * STUFEN[s.stufe].faktor);
    s.punkte += punkte;
    ereignisse.push({ art: 'fressen', x, y, sorte: s.futter.sorte, punkte });
    s.futter = null;
    const f = freiesFeld(s);
    if (!f) {
      s.ende = 'voll';
      ereignisse.push({ art: 'ende', grund: 'voll' });
      return ereignisse;
    }
    s.futter = { ...f, sorte: s.gegessen % SORTEN };
    if (s.gegessen % BONUS_ALLE === 0 && !s.bonus) {
      const b = freiesFeld(s);
      if (b) {
        s.bonus = { ...b, sorte: Math.floor(s.gegessen / BONUS_ALLE) % 3, rest: BONUS_DAUER };
        ereignisse.push({ art: 'bonusDa' });
      }
    }
  } else if (gleich(kopfNeu, s.bonus)) {
    const punkte = Math.round((30 + s.bonus.rest * 2) * STUFEN[s.stufe].faktor);
    s.punkte += punkte;
    ereignisse.push({ art: 'bonus', x, y, punkte, sorte: s.bonus.sorte });
    s.bonus = null;
  }
  if (s.bonus) {
    s.bonus.rest -= 1;
    if (s.bonus.rest <= 0) { s.bonus = null; ereignisse.push({ art: 'bonusWeg' }); }
  }
  return ereignisse;
}

/** Abstand zwischen zwei Kästchen, über den Rand hinweg gedacht (für weiches Gleiten). */
export function schrittVon(a, b) {
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  if (dx > 1) dx -= SPALTEN; else if (dx < -1) dx += SPALTEN;
  if (dy > 1) dy -= ZEILEN; else if (dy < -1) dy += ZEILEN;
  return [dx, dy];
}

/** Sterne für ein Spiel: 1 ab 10 Futter, 2 ab 25, 3 ab 45. */
export function sterneFuer(gegessen) {
  return gegessen >= 45 ? 3 : gegessen >= 25 ? 2 : gegessen >= 10 ? 1 : 0;
}
