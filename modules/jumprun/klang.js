// ============================================================
//  JUMP & RUN – Geräusche und einstimmige Musik
//  Alles wird im Browser erzeugt: keine Audiodateien, kein Speicher.
//
//  Musik-Format: Liste aus [Ton, Länge]. Ton z. B. 'C5', '-' = Pause.
//  Länge in Achteln (1 = Achtel, 2 = Viertel, 4 = Halbe).
// ============================================================

let ctx = null;
let geraeusche = true;
let musikAn = true;
let laufendesStueck = null;
let naechsterTon = 0;
let position = 0;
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

/** Fröhliche, einstimmige Melodien – pro Welt eine. */
export const STUECKE = {
  wiese: {
    tempo: 150, typ: 'triangle', laut: 0.09,
    noten: [
      ['E5', 1], ['G5', 1], ['A5', 2], ['G5', 1], ['E5', 1], ['C5', 2],
      ['D5', 1], ['E5', 1], ['G5', 1], ['E5', 1], ['D5', 2], ['-', 2],
      ['E5', 1], ['G5', 1], ['A5', 2], ['C6', 1], ['A5', 1], ['G5', 2],
      ['A5', 1], ['G5', 1], ['E5', 1], ['D5', 1], ['C5', 2], ['-', 2],
      ['F5', 1], ['F5', 1], ['A5', 2], ['G5', 1], ['G5', 1], ['E5', 2],
      ['D5', 1], ['E5', 1], ['F5', 1], ['D5', 1], ['G5', 2], ['-', 2],
      ['E5', 1], ['G5', 1], ['C6', 2], ['H5', 1], ['A5', 1], ['G5', 2],
      ['E5', 1], ['D5', 1], ['E5', 1], ['D5', 1], ['C5', 3], ['-', 1],
    ],
  },
  wald: {
    tempo: 132, typ: 'triangle', laut: 0.09,
    noten: [
      ['A4', 1], ['C5', 1], ['E5', 2], ['D5', 1], ['C5', 1], ['H4', 2],
      ['C5', 1], ['D5', 1], ['E5', 1], ['G5', 1], ['E5', 2], ['-', 2],
      ['A4', 1], ['C5', 1], ['E5', 2], ['A5', 1], ['G5', 1], ['E5', 2],
      ['F5', 1], ['E5', 1], ['D5', 1], ['H4', 1], ['C5', 2], ['-', 2],
      ['F5', 1], ['E5', 1], ['D5', 2], ['E5', 1], ['D5', 1], ['C5', 2],
      ['D5', 1], ['C5', 1], ['H4', 1], ['G4', 1], ['A4', 2], ['-', 2],
      ['E5', 1], ['G5', 1], ['A5', 2], ['G5', 1], ['E5', 1], ['D5', 2],
      ['C5', 1], ['H4', 1], ['C5', 1], ['E5', 1], ['A4', 3], ['-', 1],
    ],
  },
  hoehle: {
    tempo: 120, typ: 'triangle', laut: 0.1,
    noten: [
      ['D4', 1], ['F4', 1], ['A4', 2], ['G4', 1], ['F4', 1], ['E4', 2],
      ['D4', 1], ['E4', 1], ['F4', 1], ['A4', 1], ['G4', 2], ['-', 2],
      ['A4', 1], ['C5', 1], ['D5', 2], ['C5', 1], ['A4', 1], ['G4', 2],
      ['F4', 1], ['G4', 1], ['A4', 1], ['E4', 1], ['D4', 2], ['-', 2],
      ['D5', 1], ['-', 1], ['A4', 1], ['-', 1], ['F4', 1], ['-', 1], ['D4', 2],
      ['E4', 1], ['F4', 1], ['G4', 1], ['C#4', 1], ['D4', 3], ['-', 1],
    ],
  },
  boss: {
    tempo: 170, typ: 'square', laut: 0.05,
    noten: [
      ['A3', 1], ['A3', 1], ['C4', 1], ['A3', 1], ['D#4', 1], ['D4', 1], ['C4', 1], ['A3', 1],
      ['A3', 1], ['A3', 1], ['C4', 1], ['A3', 1], ['E4', 2], ['D#4', 2],
      ['G3', 1], ['G3', 1], ['A#3', 1], ['G3', 1], ['D4', 1], ['C#4', 1], ['C4', 1], ['G3', 1],
      ['A3', 1], ['C4', 1], ['E4', 1], ['A4', 1], ['G#4', 2], ['-', 2],
    ],
  },
};

export function spieleMusik(name, neu = false) {
  const stueck = STUECKE[name];
  if (!stueck) return;
  if (laufendesStueck?.name === name && !neu && uhr) return;
  stoppeMusik();
  laufendesStueck = { name, ...stueck };
  if (!musikAn) return;
  const a = audio();
  if (!a) return;
  position = 0;
  naechsterTon = a.currentTime + 0.1;
  // Kleiner Takt-Planer: schaut immer 0,3 s voraus
  uhr = setInterval(() => {
    const s = laufendesStueck;
    if (!s || !ctx) return;
    while (naechsterTon < ctx.currentTime + 0.3) {
      const [n, laenge] = s.noten[position % s.noten.length];
      const dauer = (60 / s.tempo / 2) * laenge;
      const f = frequenz(n);
      if (f) {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, naechsterTon);
        g.gain.exponentialRampToValueAtTime(s.laut, naechsterTon + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, naechsterTon + dauer * 0.9);
        g.connect(haupt);
        const o = ctx.createOscillator();
        o.type = s.typ; o.frequency.value = f;
        o.connect(g); o.start(naechsterTon); o.stop(naechsterTon + dauer);
      }
      naechsterTon += dauer;
      position++;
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
