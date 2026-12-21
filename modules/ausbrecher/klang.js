// ============================================================
//  AUSBRECHER – Geräusche, direkt im Browser erzeugt
//  (keine Audiodateien). Jede Optik klingt etwas anders:
//  edel = weiche Glockentöne, dos = PC-Piepser, space = Laser-Sounds.
// ============================================================

let ctx = null;
let an = true;

export function klangAn(wert) { an = wert; }
export function aufwecken() { audio(); }

function audio() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ctx = new A();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function ton({ freq = 440, dauer = 0.08, typ = 'sine', laut = 0.15, bis = null, rauschen = false, nach = 0 }) {
  const a = an && audio();
  if (!a) return;
  const t = a.currentTime + nach;
  const g = a.createGain();
  g.gain.setValueAtTime(laut, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dauer);
  g.connect(a.destination);
  let quelle;
  if (rauschen) {
    const puffer = a.createBuffer(1, Math.ceil(a.sampleRate * dauer), a.sampleRate);
    const d = puffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    quelle = a.createBufferSource();
    quelle.buffer = puffer;
    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    quelle.connect(filter).connect(g);
  } else {
    quelle = a.createOscillator();
    quelle.type = typ;
    quelle.frequency.setValueAtTime(freq, t);
    if (bis) quelle.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    quelle.connect(g);
  }
  quelle.start(t);
  quelle.stop(t + dauer + 0.02);
}

const folge = (liste, abstand, fn) => liste.forEach((x, i) => fn(x, i * abstand));

let letzterStein = 0;

/** art: wand, schlaeger, stein, hart, metall, explosion, extraGut, extraSchlecht, laser, netz, ballWeg, level, ende */
export function spiele(art, optik, daten = {}) {
  const typ = optik === 'dos' ? 'square' : optik === 'space' ? 'sawtooth' : 'sine';
  const leise = optik === 'dos' ? 0.06 : 0.14;
  switch (art) {
    case 'wand': ton({ freq: 300, dauer: 0.04, typ, laut: leise * 0.6 }); break;
    case 'schlaeger':
      if (optik === 'space') ton({ freq: 220, bis: 440, dauer: 0.09, typ: 'triangle', laut: 0.16 });
      else ton({ freq: optik === 'dos' ? 440 : 392, dauer: 0.07, typ, laut: leise });
      break;
    case 'stein': {
      // Kette = immer höhere Töne
      const jetzt = performance.now();
      const stufe = Math.min(daten.faktor ?? 1, 5);
      if (jetzt - letzterStein < 25) break; // nicht zu viele gleichzeitig
      letzterStein = jetzt;
      const f = [523, 587, 659, 784, 880][stufe - 1] * (1 + Math.random() * 0.03);
      if (optik === 'edel') { ton({ freq: f * 2, dauer: 0.35, typ: 'sine', laut: 0.09 }); ton({ freq: f * 3, dauer: 0.2, typ: 'sine', laut: 0.03 }); }
      else if (optik === 'dos') ton({ freq: f, dauer: 0.05, typ: 'square', laut: 0.05 });
      else ton({ freq: f * 1.5, bis: f * 0.7, dauer: 0.12, typ: 'square', laut: 0.06 });
      break;
    }
    case 'hart': ton({ freq: 180, dauer: 0.08, typ: optik === 'dos' ? 'square' : 'triangle', laut: leise }); break;
    case 'metall': ton({ freq: 1400, dauer: 0.12, typ: 'triangle', laut: 0.05 }); break;
    case 'explosion':
      ton({ freq: 900, dauer: 0.45, rauschen: true, laut: 0.3 });
      ton({ freq: 120, bis: 40, dauer: 0.4, typ: 'sine', laut: 0.25 });
      break;
    case 'extraGut': folge([523, 659, 784, 1047], 0.06, (f, n) => ton({ freq: f, dauer: 0.1, typ, laut: leise, nach: n })); break;
    case 'extraSchlecht': folge([392, 311, 247], 0.08, (f, n) => ton({ freq: f, dauer: 0.12, typ, laut: leise, nach: n })); break;
    case 'laser': ton({ freq: 1600, bis: 500, dauer: 0.08, typ: optik === 'edel' ? 'triangle' : 'square', laut: 0.03 }); break;
    case 'netz': ton({ freq: 660, bis: 990, dauer: 0.15, typ: 'triangle', laut: 0.12 }); break;
    case 'ballWeg': ton({ freq: 440, bis: 80, dauer: 0.6, typ, laut: leise * 1.3 }); break;
    case 'level': folge([523, 659, 784, 1047, 1319], 0.09, (f, n) => ton({ freq: f, dauer: 0.18, typ, laut: leise, nach: n })); break;
    case 'ende': folge([392, 349, 311, 262], 0.18, (f, n) => ton({ freq: f, dauer: 0.25, typ, laut: leise, nach: n })); break;
    default: break;
  }
}
