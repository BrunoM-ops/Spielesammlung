// ============================================================
//  SCHACH – Geräusche, direkt im Browser erzeugt
//  (keine Audiodateien, braucht also keinen Speicherplatz)
//
//  Arten: ziehen (Plopp), schlagen, schach, sieg (Fanfare),
//         remis, niederlage, fehler, klick
//  DOS klingt wie der alte PC-Lautsprecher (Pieptöne).
// ============================================================

let ctx = null;
let an = true;

export function klangAn(wert) { an = wert; }

function audio() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ctx = new A();
  }
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}

// iPad/iPhone: Ton erst nach der ersten Berührung erlaubt. Außerdem soll
// er auch dann klingen, wenn der Lautlos-Schalter an ist (wie bei Spielen).
function freischalten() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* älteres Safari */ }
  const a = audio();
  if (!a) return;
  const stille = a.createBufferSource();
  stille.buffer = a.createBuffer(1, 1, 22050);
  stille.connect(a.destination);
  stille.start(0);
  if (a.state === 'running') {
    window.removeEventListener('pointerdown', freischalten, true);
    window.removeEventListener('keydown', freischalten, true);
  }
}
window.addEventListener('pointerdown', freischalten, true);
window.addEventListener('keydown', freischalten, true);

/** Ein einzelner Ton. */
function ton({ freq = 440, bis = null, dauer = 0.1, typ = 'sine', laut = 0.2, start = 0, anschlag = 0.005, filter = null }) {
  const a = an && audio();
  if (!a) return;
  const t = a.currentTime + start;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(laut, t + anschlag);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  let ziel = g;
  if (filter) {
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filter;
    f.connect(g);
    ziel = f;
  }
  g.connect(a.destination);
  const o = a.createOscillator();
  o.type = typ;
  o.frequency.setValueAtTime(freq, t);
  if (bis) o.frequency.exponentialRampToValueAtTime(bis, t + dauer * 0.8);
  o.connect(ziel);
  o.start(t);
  o.stop(t + dauer + 0.05);
}

/** Kurzes Rauschen (Holzklack, Rutschen). */
function rauschen({ freq = 1500, q = 3, dauer = 0.05, laut = 0.4, start = 0 }) {
  const a = an && audio();
  if (!a) return;
  const t = a.currentTime + start;
  const puffer = a.createBuffer(1, Math.ceil(a.sampleRate * dauer), a.sampleRate);
  const d = puffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const quelle = a.createBufferSource();
  quelle.buffer = puffer;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = a.createGain();
  g.gain.value = laut;
  quelle.connect(f).connect(g).connect(a.destination);
  quelle.start(t);
}

const PIEP = {
  ziehen: [[660, 0.04]],
  schlagen: [[330, 0.05], [220, 0.08]],
  schach: [[880, 0.06], [0, 0.04], [880, 0.06]],
  sieg: [[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.25]],
  remis: [[523, 0.12], [523, 0.12], [440, 0.2]],
  niederlage: [[392, 0.15], [330, 0.15], [262, 0.3]],
  fehler: [[110, 0.08]],
  klick: [[1200, 0.02]],
};

/** Spielt ein Geräusch passend zur Optik. */
export function spiele(art, optik) {
  if (!an) return;
  if (optik === 'dos') {
    let zeit = 0;
    for (const [f, d] of PIEP[art] ?? []) {
      if (f) ton({ freq: f, dauer: d, typ: 'square', laut: 0.05, start: zeit, anschlag: 0.002 });
      zeit += d + 0.02;
    }
    return;
  }
  const holz = optik === 'holz';
  switch (art) {
    case 'ziehen':
      // weiches „Plopp“: Ton fällt schnell nach unten, dazu ein leiser Klack
      ton({ freq: holz ? 340 : 520, bis: holz ? 140 : 220, dauer: 0.12, laut: 0.35, filter: 1800 });
      rauschen({ freq: holz ? 1800 : 2600, dauer: 0.03, laut: holz ? 0.35 : 0.15 });
      break;
    case 'schlagen':
      // zwei Figuren stoßen aneinander, die geschlagene kullert weg
      rauschen({ freq: holz ? 1400 : 2000, dauer: 0.04, laut: 0.5 });
      ton({ freq: 300, bis: 110, dauer: 0.16, laut: 0.35, filter: 1500 });
      rauschen({ freq: 900, q: 1.5, dauer: 0.12, laut: 0.2, start: 0.07 });
      ton({ freq: 520, bis: 260, dauer: 0.12, laut: 0.15, start: 0.09, typ: 'triangle' });
      break;
    case 'schach':
      ton({ freq: 880, dauer: 0.14, laut: 0.16, typ: 'triangle' });
      ton({ freq: 1175, dauer: 0.22, laut: 0.16, typ: 'triangle', start: 0.12 });
      break;
    case 'sieg': {
      // kleine Fanfare: Dreiklang hoch, dann langer Schlusston
      const fanfare = [[523, 0, 0.14], [659, 0.14, 0.14], [784, 0.28, 0.14], [1046, 0.42, 0.7]];
      for (const [f, s, d] of fanfare) {
        ton({ freq: f, dauer: d, laut: 0.12, typ: 'sawtooth', filter: 2200, start: s, anschlag: 0.02 });
        ton({ freq: f * 2, dauer: d, laut: 0.04, typ: 'triangle', start: s, anschlag: 0.02 });
      }
      [523, 659, 784].forEach((f) => ton({ freq: f, dauer: 0.9, laut: 0.06, typ: 'triangle', start: 0.42, anschlag: 0.03 }));
      break;
    }
    case 'remis':
      // freundlich, aber ohne Jubel: zwei weiche Akkorde
      [392, 494, 587].forEach((f) => ton({ freq: f, dauer: 0.5, laut: 0.07, typ: 'triangle', anschlag: 0.04 }));
      [440, 523, 659].forEach((f) => ton({ freq: f, dauer: 0.8, laut: 0.07, typ: 'triangle', start: 0.45, anschlag: 0.04 }));
      break;
    case 'niederlage':
      [[392, 0], [370, 0.25], [349, 0.5], [330, 0.75]].forEach(([f, s], i) =>
        ton({ freq: f, bis: i === 3 ? 250 : null, dauer: i === 3 ? 0.7 : 0.25, laut: 0.1, typ: 'triangle', start: s, anschlag: 0.02 }));
      break;
    case 'fehler':
      ton({ freq: 200, dauer: 0.09, typ: 'triangle', laut: 0.12 });
      break;
    case 'klick':
      rauschen({ freq: 3000, dauer: 0.015, laut: 0.15 });
      break;
    default:
  }
}
