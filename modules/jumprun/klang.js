// ============================================================
//  JUMP & RUN – Geräusche und Musik (Chiptune: Melodie, Bass, Akkorde, Schlagzeug)
//  Alles wird im Browser erzeugt: keine Audiodateien, kein Speicher.
//
//  Musik-Format: je Stück mehrere Spuren, jede eine Liste aus [Ton, Länge].
//  Ton z. B. 'C5', '-' = Pause, 'C4+E4+G4' = Akkord. Länge in Achteln (1 = Achtel, 2 = Viertel).
//  schlag: Schlagzeug je Achtel: k = Pauke, s = Trommel, x = beides, h = Becken, - = nichts.
// ============================================================

let ctx = null;
let geraeusche = true;
let musikAn = true;
let laufendesStueck = null;
let uhr = 0;
let haupt = null;

export function einstellen({ musik, toene }) {
  if (toene !== undefined) geraeusche = toene;
  if (musik !== undefined) {
    musikAn = musik;
    if (!musikAn) stoppeMusik(); else if (laufendesStueck) spieleMusik(laufendesStueck.name, true);
  }
}

function audio() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ctx = new A();
    haupt = ctx.createGain();
    haupt.gain.value = stummAn ? 0 : 0.9;
    haupt.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Alles stumm (Ton-Knopf oben) – Musik und Geräusche. */
let stummAn = false;
export function stumm(wert) {
  stummAn = wert;
  if (haupt && ctx) haupt.gain.setValueAtTime(wert ? 0 : 0.9, ctx.currentTime);
}

/** Muss einmal bei einer Berührung aufgerufen werden (iPad-Regel). */
export function aufwecken() { audio(); }

function ton({ freq = 440, dauer = 0.1, typ = 'square', laut = 0.12, bis = null, start = 0, rauschen = false }) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const g = a.createGain();
  g.gain.setValueAtTime(laut, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dauer);
  g.connect(haupt);
  let q;
  if (rauschen) {
    const puffer = a.createBuffer(1, Math.ceil(a.sampleRate * dauer), a.sampleRate);
    const d = puffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    q = a.createBufferSource(); q.buffer = puffer;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    q.connect(f).connect(g);
  } else {
    q = a.createOscillator(); q.type = typ;
    q.frequency.setValueAtTime(freq, t);
    if (bis) q.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    q.connect(g);
  }
  q.start(t); q.stop(t + dauer + 0.02);
}

const GERAEUSCHE = {
  sprung: () => ton({ freq: 300, bis: 720, dauer: 0.16, typ: 'square', laut: 0.07 }),
  wechsel: () => { ton({ freq: 700, dauer: 0.06, typ: 'square', laut: 0.05 }); ton({ freq: 1050, dauer: 0.08, typ: 'square', laut: 0.05, start: 0.06 }); },
  doppel: () => ton({ freq: 500, bis: 1100, dauer: 0.14, typ: 'triangle', laut: 0.1 }),
  muenze: () => { ton({ freq: 988, dauer: 0.07, laut: 0.07 }); ton({ freq: 1319, dauer: 0.22, laut: 0.07, start: 0.07 }); },
  stampf: () => { ton({ freq: 260, bis: 90, dauer: 0.14, typ: 'triangle', laut: 0.3 }); ton({ freq: 500, dauer: 0.08, rauschen: true, laut: 0.12 }); },
  kiste: () => ton({ freq: 180, bis: 120, dauer: 0.1, typ: 'triangle', laut: 0.3 }),
  ziegel: () => ton({ freq: 1400, dauer: 0.25, rauschen: true, laut: 0.25 }),
  ausruestung: () => [523, 659, 784, 1047, 1319].forEach((f, i) => ton({ freq: f, dauer: 0.12, laut: 0.07, start: i * 0.07 })),
  erscheint: () => ton({ freq: 400, bis: 900, dauer: 0.35, typ: 'triangle', laut: 0.15 }),
  treffer: () => { ton({ freq: 600, bis: 150, dauer: 0.35, typ: 'sawtooth', laut: 0.08 }); },
  tod: () => [659, 587, 523, 392, 330].forEach((f, i) => ton({ freq: f, dauer: 0.16, laut: 0.08, start: i * 0.13, typ: 'triangle' })),
  schwert: () => ton({ freq: 2500, bis: 600, dauer: 0.12, rauschen: true, laut: 0.18 }),
  pfeil: () => ton({ freq: 900, bis: 300, dauer: 0.1, typ: 'triangle', laut: 0.12 }),
  block: () => { ton({ freq: 1800, dauer: 0.08, typ: 'square', laut: 0.06 }); ton({ freq: 2400, dauer: 0.12, typ: 'sine', laut: 0.08, start: 0.02 }); },
  abprall: () => ton({ freq: 1500, bis: 2200, dauer: 0.08, typ: 'square', laut: 0.06 }),
  quak: () => ton({ freq: 220, bis: 140, dauer: 0.12, typ: 'square', laut: 0.05 }),
  wurf: () => ton({ freq: 500, bis: 250, dauer: 0.12, typ: 'triangle', laut: 0.08 }),
  buddel: () => ton({ freq: 300, dauer: 0.4, rauschen: true, laut: 0.25 }),
  bosstreffer: () => { ton({ freq: 200, bis: 60, dauer: 0.4, typ: 'sawtooth', laut: 0.12 }); ton({ freq: 800, dauer: 0.2, rauschen: true, laut: 0.15 }); },
  ziel: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => ton({ freq: f, dauer: 0.16, laut: 0.08, start: i * 0.11, typ: 'square' })),
  quiek: () => { ton({ freq: 2200, bis: 3200, dauer: 0.07, typ: 'square', laut: 0.03 }); ton({ freq: 2400, bis: 3400, dauer: 0.07, typ: 'square', laut: 0.03, start: 0.1 }); },
  kraechz: () => { ton({ freq: 420, bis: 260, dauer: 0.18, typ: 'sawtooth', laut: 0.05 }); ton({ freq: 380, bis: 240, dauer: 0.16, typ: 'sawtooth', laut: 0.05, start: 0.2 }); },
  feder: () => ton({ freq: 180, bis: 900, dauer: 0.3, typ: 'sine', laut: 0.2 }),
  puste: () => { ton({ freq: 3000, dauer: 0.5, rauschen: true, laut: 0.12 }); ton({ freq: 600, bis: 1200, dauer: 0.4, typ: 'sine', laut: 0.08 }); },
  herz: () => [659, 880, 1175].forEach((f, i) => ton({ freq: f, dauer: 0.12, laut: 0.08, start: i * 0.08, typ: 'sine' })),
  info: () => { ton({ freq: 880, dauer: 0.08, laut: 0.06 }); ton({ freq: 660, dauer: 0.12, laut: 0.06, start: 0.08 }); },
};

export function spiele(name) {
  if (!geraeusche) return;
  GERAEUSCHE[name]?.();
}

// ---------------- Musik ----------------
const NOTEN = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, H: 2, B: 2 };
function frequenz(n) {
  const m = /^([A-H])(#|b)?(\d)$/.exec(n);
  if (!m) return 0;
  const halb = NOTEN[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12;
  return 440 * 2 ** (halb / 12);
}

/** Kurzschrift für Noten: 'E5 G5:2 -:2 C4+E4+G4:4 E2*6'
 *  Ton:Länge (Länge in Achteln, ohne Angabe 1), '-' = Pause, '+' = Akkord, '*6' = sechsmal hintereinander. */
function n(text) {
  const liste = [];
  for (const teil of text.trim().split(/[\s|]+/)) {
    if (!teil) continue;
    const [kern, mal] = teil.split('*');
    const [ton, laenge] = kern.split(':');
    for (let i = 0; i < Number(mal ?? 1); i++) liste.push([ton, Number(laenge ?? 1)]);
  }
  return liste;
}

const WIESE = {
  tempo: 150,
  spuren: [
    { typ: 'triangle', laut: 0.09, noten: [
      ['E5', 1], ['G5', 1], ['A5', 2], ['G5', 1], ['E5', 1], ['C5', 2],
      ['D5', 1], ['E5', 1], ['G5', 1], ['E5', 1], ['D5', 2], ['-', 2],
      ['E5', 1], ['G5', 1], ['A5', 2], ['C6', 1], ['A5', 1], ['G5', 2],
      ['A5', 1], ['G5', 1], ['E5', 1], ['D5', 1], ['C5', 2], ['-', 2],
      ['F5', 1], ['F5', 1], ['A5', 2], ['G5', 1], ['G5', 1], ['E5', 2],
      ['D5', 1], ['E5', 1], ['F5', 1], ['D5', 1], ['G5', 2], ['-', 2],
      ['E5', 1], ['G5', 1], ['C6', 2], ['H5', 1], ['A5', 1], ['G5', 2],
      ['E5', 1], ['D5', 1], ['E5', 1], ['D5', 1], ['C5', 3], ['-', 1],
    ] },
    // hüpfender Bass: Grundton – Quinte
    { typ: 'triangle', laut: 0.07, kurz: 0.5, noten: n(`
      C3:2 G2:2 C3:2 G2:2 | G2:2 D3:2 G2:2 D3:2 | C3:2 G2:2 C3:2 G2:2 | G2:2 D3:2 G2:2 D3:2
      F2:2 C3:2 F2:2 C3:2 | G2:2 D3:2 G2:2 D3:2 | C3:2 G2:2 C3:2 G2:2 | G2:2 D3:2 C3:2 -:2`) },
  ],
  schlag: '--h---h-',
};

const WALD = {
  tempo: 124,
  spuren: [
    // ruhige Flöte
    { typ: 'sine', laut: 0.12, noten: [
      ['A4', 1], ['C5', 1], ['E5', 2], ['D5', 1], ['C5', 1], ['H4', 2],
      ['C5', 1], ['D5', 1], ['E5', 1], ['G5', 1], ['E5', 2], ['-', 2],
      ['A4', 1], ['C5', 1], ['E5', 2], ['A5', 1], ['G5', 1], ['E5', 2],
      ['F5', 1], ['E5', 1], ['D5', 1], ['H4', 1], ['C5', 2], ['-', 2],
      ['F5', 1], ['E5', 1], ['D5', 2], ['E5', 1], ['D5', 1], ['C5', 2],
      ['D5', 1], ['C5', 1], ['H4', 1], ['G4', 1], ['A4', 2], ['-', 2],
      ['E5', 1], ['G5', 1], ['A5', 2], ['G5', 1], ['E5', 1], ['D5', 2],
      ['C5', 1], ['H4', 1], ['C5', 1], ['E5', 1], ['A4', 3], ['-', 1],
    ] },
    { typ: 'triangle', laut: 0.06, noten: n(`
      A2:4 E3:4 | C3:4 G2:4 | A2:4 E3:4 | G2:4 C3:4 | F2:4 C3:4 | G2:4 E2:4 | A2:4 E3:4 | A2:4 -:4`) },
  ],
};

export const STUECKE = {
  // Level 1 und 2: fröhlich und hüpfend
  wiese: WIESE,
  // Level 3: ruhige Flöte im Wald
  wald: WALD,
  // Level 4: Wald, etwas frech (kurze, gezupfte Töne)
  wald2: {
    tempo: 150,
    spuren: [
      { typ: 'square', laut: 0.045, kurz: 0.55, noten: n(`
        E5 - G5 E5 D#5 E5 - H4 | C5 - E5 C5 H4 C5 - A4 | G4 A4 H4 C5 D5 E5 F#5 G5 | F#5 - D#5 - E5:2 -:2
        E5 - G5 E5 D#5 E5 - H4 | A5 - G5 F#5 E5 D#5 E5 F#5 | G5 F#5 E5 D5 C5 H4 A4 G4 | F#4 - A4 - H4:2 -:2`) },
      { typ: 'triangle', laut: 0.08, kurz: 0.4, noten: n(`
        E3:2 H2:2 E3:2 H2:2 | A2:2 E3:2 A2:2 E3:2 | C3:2 C3:2 D3:2 D3:2 | H2:2 F#3:2 E3:2 -:2
        E3:2 H2:2 E3:2 H2:2 | A2:2 A2:2 H2:2 H2:2 | E3:2 E3:2 C3:2 C3:2 | H2:2 F#3:2 H2:2 -:2`) },
    ],
    schlag: 'h---h-h-',
  },
  // Level 5: tief, sparsam, mit Echo
  hoehle: {
    tempo: 100,
    spuren: [
      { typ: 'triangle', laut: 0.1, echo: true, noten: [
        ['D4', 1], ['F4', 1], ['A4', 2], ['G4', 1], ['F4', 1], ['E4', 2],
        ['D4', 1], ['E4', 1], ['F4', 1], ['A4', 1], ['G4', 2], ['-', 2],
        ['A4', 1], ['C5', 1], ['D5', 2], ['C5', 1], ['A4', 1], ['G4', 2],
        ['F4', 1], ['G4', 1], ['A4', 1], ['E4', 1], ['D4', 2], ['-', 2],
        ['D5', 1], ['-', 1], ['A4', 1], ['-', 1], ['F4', 1], ['-', 1], ['D4', 2],
        ['E4', 1], ['F4', 1], ['G4', 1], ['C#4', 1], ['D4', 3], ['-', 1],
      ] },
      { typ: 'sine', laut: 0.11, noten: n('D2:8 A1:8 D2:8 A1:8 D2:8 A1:8') },
    ],
    schlag: 'k-------',
  },
  // Level 6: Strand-Reggae – Akkorde auf der Zwei und Vier
  strand: null,
  strand2: null,
  // Level 8: langsamer Walzer mit Blubberblasen
  meer: {
    tempo: 120, takt: 6, blasen: true,
    spuren: [
      { typ: 'sine', laut: 0.12, echo: true, noten: n(`
        A4:3 C5 F5:2 | E5:4 D5:2 | D5:3 F5 A5:2 | G5:4 F5:2 | F5:2 A4:2 C5:2 | E5:2 G5:2 E5:2 | D5:3 C5 Hb4:2 | F4:6`) },
      { typ: 'triangle', laut: 0.07, noten: n('F2:2 -:4 C2:2 -:4 D2:2 -:4 Hb1:2 -:4 F2:2 -:4 C2:2 -:4 Hb1:2 C2:2 -:2 F2:2 -:4') },
      { typ: 'sine', laut: 0.03, kurz: 0.6, noten: n(`
        -:2 A3+C4+F4:2 A3+C4+F4:2 | -:2 G3+C4+E4:2 G3+C4+E4:2 | -:2 A3+D4+F4:2 A3+D4+F4:2 | -:2 Hb3+D4+F4:2 Hb3+D4+F4:2
        -:2 A3+C4+F4:2 A3+C4+F4:2 | -:2 G3+C4+E4:2 G3+C4+E4:2 | -:2 Hb3+D4+F4:2 G3+C4+E4:2 | -:2 A3+C4+F4:2 -:2`) },
    ],
  },
  // Level 9: Rock am Klapperberg – rauer Bass und Schlagzeug
  berg: {
    tempo: 210,
    spuren: [
      { typ: 'square', laut: 0.04, noten: n(`
        E4 G4 A4:2 E4 G4 H4 A4 | G4 A4 E4:2 -:2 D4 E4 | E4 G4 A4:2 E4 G4 H4 A4 | D5:2 H4:2 A4:2 G4 A4
        E5:2 D5 H4 A4:2 G4:2 | A4 H4 D5:2 H4:2 -:2 | E5:2 D5 E5 G5:2 E5:2 | D5 H4 A4 G4 E4:4`) },
      { typ: 'sawtooth', laut: 0.05, kurz: 0.7, noten: n(`
        E2*6 G2 A2 | E2*6 D2 D2 | E2*6 G2 A2 | D2*4 G2*4 | C2*8 | D2*8 | E2*8 | H1*4 E2*4`) },
    ],
    schlag: 'khshkksh',
  },
  // Level 10: schwebend über den Wolken
  wolken: {
    tempo: 104,
    spuren: [
      { typ: 'sine', laut: 0.12, echo: true, noten: n(`
        G5:4 E5:2 D5:2 | C5:4 D5:2 E5:2 | G5:4 A5:2 G5:2 | E5:6 -:2 | A5:4 G5:2 E5:2 | D5:4 E5:2 G5:2 | A5:2 G5:2 E5:2 D5:2 | C5:6 -:2`) },
      { typ: 'sine', laut: 0.025, noten: n(`
        C4+E4+G4:8 A3+C4+E4:8 C4+E4+G4:8 H3+D4+G4:8 A3+C4+F4:8 H3+D4+G4:8 A3+C4+F4:8 C4+E4+G4:8`) },
    ],
  },
  // Level 11: Windmühlen – dreht sich im Dreivierteltakt
  muehle: {
    tempo: 170, takt: 6,
    spuren: [
      { typ: 'triangle', laut: 0.08, noten: n(`
        G4 H4 D5 G5 D5 H4 | C5 E5 G5 C6 G5 E5 | D5 F#5 A5 D6 A5 F#5 | G5:2 D5:2 H4:2
        E5 G5 H5 E6 H5 G5 | C5 E5 G5 C6 G5 E5 | A5:2 F#5:2 D5:2 | G5:4 -:2`) },
      { typ: 'triangle', laut: 0.07, kurz: 0.5, noten: n(`
        G2:2 D3:2 D3:2 | C3:2 G3:2 G3:2 | D3:2 A3:2 A3:2 | G2:2 D3:2 D3:2
        E2:2 H2:2 H2:2 | C3:2 G3:2 G3:2 | D3:2 A3:2 A3:2 | G2:2 D3:2 -:2`) },
    ],
    schlag: 'k---h-',
  },
  // Level 12: feierlich und geheimnisvoll im Wolkenschloss
  schloss: {
    tempo: 110,
    spuren: [
      { typ: 'triangle', laut: 0.1, echo: true, noten: n(`
        D5:3 E5 F5:2 A5:2 | G5:4 F5:2 E5:2 | D5:3 E5 F5:2 G5:2 | E5:2 C#5:2 A4:4
        F5:3 G5 A5:2 D6:2 | C6:2 Hb5:2 A5:2 G5:2 | F5:2 E5:2 D5:2 C#5:2 | D5:6 -:2`) },
      { typ: 'square', laut: 0.018, noten: n(`
        D3+F3+A3:8 Hb2+D3+F3:8 G2+Hb2+D3:8 A2+C#3+E3:8`) },
      { typ: 'sine', laut: 0.1, noten: n('D2:8 Hb1:8 G1:8 A1:8') },
    ],
  },
  // Alter Endgegner-Marsch (falls ein Level keine eigene Musik hat)
  boss: {
    tempo: 170,
    spuren: [{ typ: 'square', laut: 0.05, noten: [
      ['A3', 1], ['A3', 1], ['C4', 1], ['A3', 1], ['D#4', 1], ['D4', 1], ['C4', 1], ['A3', 1],
      ['A3', 1], ['A3', 1], ['C4', 1], ['A3', 1], ['E4', 2], ['D#4', 2],
      ['G3', 1], ['G3', 1], ['A#3', 1], ['G3', 1], ['D4', 1], ['C#4', 1], ['C4', 1], ['G3', 1],
      ['A3', 1], ['C4', 1], ['E4', 1], ['A4', 1], ['G#4', 2], ['-', 2],
    ] }],
    schlag: 'k-s-k-s-',
  },
};
STUECKE.strand = {
  tempo: 150,
  spuren: [
    { typ: 'triangle', laut: 0.1, noten: n(`
      E5:2 G5 E5 -:2 C5:2 | F5:2 A5 F5 -:2 C5:2 | D5:2 G5 D5 - H4 D5:2 | E5 D5 C5:2 -:4
      G5:2 A5 G5 E5:2 C5:2 | A5:2 C6 A5 F5:2 -:2 | G5 F5 D5 H4 D5:2 G5:2 | E5:2 D5 C5 C5:2 -:2`) },
    // Reggae-Akkorde kurz auf der Zwei und Vier
    { typ: 'square', laut: 0.018, kurz: 0.35, noten: n(`
      -:2 C4+E4+G4:2 -:2 C4+E4+G4:2 | -:2 C4+F4+A4:2 -:2 C4+F4+A4:2 | -:2 H3+D4+G4:2 -:2 H3+D4+G4:2 | -:2 C4+E4+G4:2 -:2 C4+E4+G4:2`) },
    { typ: 'triangle', laut: 0.09, noten: n(`
      C3:3 -:1 G2 A2 C3:2 | F2:3 -:1 C3 D3 F2:2 | G2:3 -:1 D3 E3 G2:2 | C3:3 -:1 G2 A2 C3:2`) },
  ],
  schlag: 'h-h-x-h-',
};
// Level 7: derselbe Strand, schneller und mit mehr Schlagzeug
STUECKE.strand2 = { ...STUECKE.strand, tempo: 178, schlag: 'h-hkx-hk' };

/** Endgegner: die Musik des Levels, schneller und mit kräftigem Schlagzeug. */
function bossFassung(name) {
  const s = STUECKE[name];
  if (!s) return STUECKE.boss;
  return { ...s, tempo: Math.round(s.tempo * 1.28), blasen: false, schlag: s.takt === 6 ? 'k-sk-s' : 'k-skk-s-' };
}

let echoEingang = null;
function echo() {
  if (echoEingang || !ctx) return echoEingang;
  const d = ctx.createDelay(1); d.delayTime.value = 0.32;
  const r = ctx.createGain(); r.gain.value = 0.32;
  const nass = ctx.createGain(); nass.gain.value = 0.5;
  d.connect(r).connect(d); d.connect(nass).connect(haupt);
  echoEingang = d;
  return d;
}

function spieleTon(f, start, dauer, typ, laut, mitEcho) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(laut, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dauer * 0.9);
  g.connect(haupt);
  if (mitEcho) g.connect(echo());
  const o = ctx.createOscillator();
  o.type = typ; o.frequency.value = f;
  o.connect(g); o.start(start); o.stop(start + dauer);
}

function rauschen(start, dauer, filter, laut) {
  const puffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dauer), ctx.sampleRate);
  const d = puffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const q = ctx.createBufferSource(); q.buffer = puffer;
  const f = ctx.createBiquadFilter(); f.type = filter === 'hoch' ? 'highpass' : 'bandpass'; f.frequency.value = filter === 'hoch' ? 7000 : 1800;
  const g = ctx.createGain(); g.gain.setValueAtTime(laut, start); g.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
  q.connect(f).connect(g).connect(haupt); q.start(start); q.stop(start + dauer + 0.01);
}

function trommel(art, start) {
  if (art === 'k' || art === 'x') {
    const g = ctx.createGain(); g.gain.setValueAtTime(0.22, start); g.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(140, start); o.frequency.exponentialRampToValueAtTime(45, start + 0.14);
    o.connect(g).connect(haupt); o.start(start); o.stop(start + 0.18);
  }
  if (art === 's' || art === 'x') rauschen(start, 0.12, 'mitte', 0.09);
  if (art === 'h') rauschen(start, 0.035, 'hoch', 0.035);
}

export function spieleMusik(name, neu = false) {
  const [grund, zusatz] = name.split(':');
  const stueck = zusatz === 'boss' ? bossFassung(grund) : STUECKE[name];
  if (!stueck) return;
  if (laufendesStueck?.name === name && !neu && uhr) return;
  stoppeMusik();
  laufendesStueck = { name, ...stueck };
  if (!musikAn) return;
  const a = audio();
  if (!a) return;
  const achtel = 60 / stueck.tempo / 2;
  const beginn = a.currentTime + 0.1;
  // Jede Spur hat ihre eigene Stelle; das Schlagzeug läuft im Achtel-Raster
  const spuren = stueck.spuren.map((s) => ({ ...s, pos: 0, zeit: beginn }));
  let schlagZeit = beginn, schlagPos = 0;
  // Kleiner Takt-Planer: schaut immer 0,3 s voraus
  uhr = setInterval(() => {
    if (!laufendesStueck || !ctx) return;
    const bis = ctx.currentTime + 0.3;
    for (const sp of spuren) {
      while (sp.zeit < bis) {
        const [ton, laenge] = sp.noten[sp.pos % sp.noten.length];
        const dauer = achtel * laenge;
        if (ton !== '-') for (const t of ton.split('+')) { const f = frequenz(t); if (f) spieleTon(f, sp.zeit, dauer * (sp.kurz ?? 1), sp.typ, sp.laut, sp.echo); }
        sp.zeit += dauer; sp.pos++;
      }
    }
    while (schlagZeit < bis) {
      const muster = stueck.schlag;
      if (muster) { const c = muster[schlagPos % muster.length]; if (c !== '-') trommel(c, schlagZeit); }
      // Blubberblasen: ab und zu ein kleines aufsteigendes "Blubb"
      if (stueck.blasen && Math.random() < 0.12) {
        const g = ctx.createGain(), t = schlagZeit + Math.random() * achtel;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.04, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(500 + Math.random() * 400, t); o.frequency.exponentialRampToValueAtTime(1400 + Math.random() * 600, t + 0.12);
        o.connect(g).connect(haupt); o.start(t); o.stop(t + 0.14);
      }
      schlagZeit += achtel; schlagPos++;
    }
  }, 100);
}

export function stoppeMusik() {
  clearInterval(uhr);
  uhr = 0;
}

export function vergissMusik() {
  stoppeMusik();
  laufendesStueck = null;
}
