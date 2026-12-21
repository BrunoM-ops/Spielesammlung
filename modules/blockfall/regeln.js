// ============================================================
//  BLOCKFALL – Spielregeln (ohne Anzeige, ohne Bedienung)
//
//  Das Feld ist 10 Kästchen breit und 22 hoch. Die oberen 2 Reihen
//  sind unsichtbar: Dort erscheinen die neuen Steine.
//  Alles hier ist reines JSON, damit eine laufende Partie als
//  Zwischenstand gespeichert werden kann.
//
//  Drehen mit „Wandsprüngen“ (Stein rutscht ein Stück zur Seite,
//  wenn er sonst nicht drehen könnte) – so wie man es von modernen
//  Fallblock-Spielen kennt.
// ============================================================

export const BREITE = 10;
export const HOEHE = 22;          // inkl. 2 unsichtbarer Reihen
export const VERSTECKT = 2;
export const TYPEN = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

// Form jedes Steins in Grundstellung (1 = Kästchen)
const FORMEN = {
  I: ['....', 'XXXX', '....', '....'],
  O: ['XX', 'XX'],
  T: ['.X.', 'XXX', '...'],
  S: ['.XX', 'XX.', '...'],
  Z: ['XX.', '.XX', '...'],
  J: ['X..', 'XXX', '...'],
  L: ['..X', 'XXX', '...'],
};

// Alle 4 Drehstellungen vorberechnen: [typ][rot] = [[x, y], …]
function drehe90(zeilen) {
  const n = zeilen.length;
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => zeilen[n - 1 - x][y]).join(''));
}
export const STELLUNGEN = {};
for (const t of TYPEN) {
  let z = FORMEN[t];
  STELLUNGEN[t] = [];
  for (let r = 0; r < 4; r++) {
    const zellen = [];
    z.forEach((zeile, y) => [...zeile].forEach((c, x) => { if (c === 'X') zellen.push([x, y]); }));
    STELLUNGEN[t].push(zellen);
    z = drehe90(z);
  }
}
export const BOXGROESSE = (t) => FORMEN[t].length;

// Wandsprünge (Standard-Tabellen, y zeigt hier nach UNTEN)
const K = (liste) => liste.map(([x, y]) => [x, -y]);
const SPRUNG_NORMAL = {
  '0>1': K([[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]]),
  '1>0': K([[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]),
  '1>2': K([[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]),
  '2>1': K([[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]]),
  '2>3': K([[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]),
  '3>2': K([[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]]),
  '3>0': K([[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]]),
  '0>3': K([[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]),
};
const SPRUNG_I = {
  '0>1': K([[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]]),
  '1>0': K([[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]]),
  '1>2': K([[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]),
  '2>1': K([[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]]),
  '2>3': K([[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]]),
  '3>2': K([[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]]),
  '3>0': K([[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]]),
  '0>3': K([[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]),
};

// ---------- Spielarten ----------
export const MODI = {
  klassisch: { name: 'Klassisch', text: 'Endlos. Alle 10 Reihen wird es schneller.' },
  ruhig:     { name: 'Ruhig',     text: 'Das Tempo bleibt immer gleich. Zum Üben.' },
  sprint:    { name: 'Sprint',    text: 'Schaffe 20 Reihen so schnell du kannst.' },
};
export const SPRINT_ZIEL = 20;

/**
 * Millisekunden pro Reihe beim Fallen. Bewusst sanfter als bei den
 * Profi-Spielen (Kinder!): Level 1 = 1 s, Level 5 ≈ 0,5 s,
 * Level 10 ≈ 0,23 s, schneller als 0,08 s wird es nie.
 */
export function fallZeit(level) {
  return Math.max(80, 1000 * Math.pow(0.85, Math.max(1, level) - 1));
}

// ---------- Neues Spiel ----------
export function neuesSpiel({ modus = 'klassisch', startLevel = 1 } = {}) {
  const s = {
    feld: new Array(BREITE * HOEHE).fill(0),
    stein: null,
    schlange: [],
    halten: null,
    gehalten: false,
    punkte: 0,
    reihen: 0,
    level: startLevel,
    startLevel,
    modus,
    kombo: -1,
    serie: false,        // zweimal hintereinander 4 Reihen → Bonus
    zeit: 0,             // gespielte Zeit in ms
    vierer: 0,           // wie oft 4 Reihen auf einmal
    loeschen: null,      // Reihen, die gerade verschwinden (Animation)
    ende: null,          // null | { grund: 'voll' | 'geschafft' }
  };
  fuelleSchlange(s);
  naechsterStein(s);
  return s;
}

// „Beutel“: alle 7 Steine gemischt, dann wieder alle 7 – so kommt jeder Stein regelmäßig
function fuelleSchlange(s) {
  while (s.schlange.length < 7) {
    const beutel = TYPEN.slice();
    for (let i = beutel.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [beutel[i], beutel[j]] = [beutel[j], beutel[i]];
    }
    s.schlange.push(...beutel);
  }
}

function startStein(typ) {
  // erscheint ganz oben im sichtbaren Feld (die 2 unsichtbaren Reihen sind Platz zum Drehen)
  return { typ, rot: 0, x: typ === 'O' ? 4 : 3, y: typ === 'I' ? 1 : 2 };
}

function naechsterStein(s, typ = null) {
  if (!typ) {
    typ = s.schlange.shift();
    fuelleSchlange(s);
  }
  s.stein = startStein(typ);
  if (!passt(s.feld, s.stein)) {
    s.ende = { grund: 'voll' };
    return false;
  }
  return true;
}

// ---------- Abfragen ----------
export function zellen(stein) {
  return STELLUNGEN[stein.typ][stein.rot].map(([x, y]) => [stein.x + x, stein.y + y]);
}

export function passt(feld, stein) {
  for (const [x, y] of zellen(stein)) {
    if (x < 0 || x >= BREITE || y >= HOEHE) return false;
    if (y >= 0 && feld[y * BREITE + x]) return false;
  }
  return true;
}

export function amBoden(s) {
  return !!s.stein && !passt(s.feld, { ...s.stein, y: s.stein.y + 1 });
}

/** Wo der Stein landen würde (für den Schatten-Stein). */
export function geistY(s) {
  if (!s.stein) return 0;
  let y = s.stein.y;
  while (passt(s.feld, { ...s.stein, y: y + 1 })) y++;
  return y;
}

// ---------- Bewegen ----------
export function schiebe(s, dx) {
  if (!s.stein || s.ende) return false;
  const neu = { ...s.stein, x: s.stein.x + dx };
  if (!passt(s.feld, neu)) return false;
  s.stein = neu;
  return true;
}

/** Fällt eine Reihe. false = geht nicht, liegt auf. */
export function fallEins(s) {
  if (!s.stein || s.ende) return false;
  const neu = { ...s.stein, y: s.stein.y + 1 };
  if (!passt(s.feld, neu)) return false;
  s.stein = neu;
  return true;
}

/** richtung: +1 = im Uhrzeigersinn, -1 = gegen den Uhrzeigersinn */
export function drehe(s, richtung) {
  if (!s.stein || s.ende || s.stein.typ === 'O') return false;
  const von = s.stein.rot;
  const nach = (von + richtung + 4) % 4;
  const tabelle = s.stein.typ === 'I' ? SPRUNG_I : SPRUNG_NORMAL;
  for (const [dx, dy] of tabelle[`${von}>${nach}`]) {
    const neu = { ...s.stein, rot: nach, x: s.stein.x + dx, y: s.stein.y + dy };
    if (passt(s.feld, neu)) { s.stein = neu; return true; }
  }
  return false;
}

/** Stein beiseitelegen bzw. mit dem gehaltenen tauschen (einmal pro Stein). */
export function halte(s) {
  if (!s.stein || s.ende || s.gehalten) return false;
  const jetzt = s.stein.typ;
  const vorher = s.halten;
  s.halten = jetzt;
  if (vorher) naechsterStein(s, vorher); else naechsterStein(s);
  s.gehalten = true;
  return true;
}

// ---------- Einrasten und Reihen ----------
const GRUNDPUNKTE = [0, 100, 300, 500, 800];
export const REIHEN_NAMEN = ['', 'Einfach', 'Doppel', 'Dreifach', 'Vierfach'];

/**
 * Stein festsetzen. Gibt zurück, was passiert ist:
 * { reihen: [y…], punkte, vierer, serie, kombo, ueberLevel, ende }
 * Volle Reihen bleiben noch stehen (s.loeschen) – erst raeumeAuf() entfernt sie,
 * damit die Anzeige sie vorher aufleuchten lassen kann.
 */
export function rasteEin(s) {
  if (!s.stein || s.ende) return null;
  const typNr = TYPEN.indexOf(s.stein.typ) + 1;
  let ganzOben = true;
  for (const [x, y] of zellen(s.stein)) {
    if (y >= 0) s.feld[y * BREITE + x] = typNr;
    if (y >= VERSTECKT) ganzOben = false;
  }
  s.stein = null;

  const volle = [];
  for (let y = 0; y < HOEHE; y++) {
    let voll = true;
    for (let x = 0; x < BREITE; x++) if (!s.feld[y * BREITE + x]) { voll = false; break; }
    if (voll) volle.push(y);
  }

  const n = volle.length;
  let punkte = GRUNDPUNKTE[n] * s.level;
  let serieBonus = false;
  if (n === 4) {
    if (s.serie) { punkte = Math.round(punkte * 1.5); serieBonus = true; }
    s.serie = true;
    s.vierer++;
  } else if (n > 0) s.serie = false;
  if (n > 0) {
    s.kombo++;
    if (s.kombo > 0) punkte += 50 * s.kombo * s.level;
  } else s.kombo = -1;
  s.punkte += punkte;

  const levelVorher = s.level;
  s.reihen += n;
  // Level steigt alle 10 Reihen (ab dem Start-Level gerechnet)
  s.level = s.modus === 'sprint' ? s.startLevel : s.startLevel + Math.floor(s.reihen / 10);

  s.loeschen = n ? volle : null;
  s.gehalten = false;

  if (s.modus === 'sprint' && s.reihen >= SPRINT_ZIEL) s.ende = { grund: 'geschafft' };
  else if (ganzOben && !n) s.ende = { grund: 'voll' };

  if (!n && !s.ende) naechsterStein(s);
  return { reihen: volle, punkte, serie: serieBonus, kombo: s.kombo, ueberLevel: s.level > levelVorher, ende: s.ende };
}

/** Volle Reihen entfernen und den nächsten Stein holen (nach der Animation). */
export function raeumeAuf(s) {
  if (!s.loeschen) return;
  const rest = [];
  for (let y = 0; y < HOEHE; y++) {
    if (!s.loeschen.includes(y)) rest.push(...s.feld.slice(y * BREITE, (y + 1) * BREITE));
  }
  s.feld = new Array(s.loeschen.length * BREITE).fill(0).concat(rest);
  s.loeschen = null;
  if (!s.ende) naechsterStein(s);
}

/** Ganz nach unten fallen lassen. Gibt die Zahl der Reihen zurück (für Punkte). */
export function hartFallen(s) {
  if (!s.stein || s.ende) return 0;
  const ziel = geistY(s);
  const weg = ziel - s.stein.y;
  s.stein = { ...s.stein, y: ziel };
  s.punkte += weg * 2;
  return weg;
}

export function weicherFall(s) {
  if (fallEins(s)) { s.punkte += 1; return true; }
  return false;
}

/** Wie hoch der Stapel ist (0 = leer, 20 = bis oben). */
export function stapelHoehe(s) {
  for (let y = 0; y < HOEHE; y++) {
    for (let x = 0; x < BREITE; x++) if (s.feld[y * BREITE + x]) return HOEHE - y;
  }
  return 0;
}
