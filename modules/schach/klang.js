// ============================================================
//  SCHACH – kleine Geräusche (wie bei Mühle), direkt im Browser erzeugt
//  (keine Audiodateien, braucht also keinen Speicherplatz)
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
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function ton({ freq = 440, dauer = 0.08, typ = 'sine', laut = 0.2, bis = null, rauschen = false }) {
  const a = an && audio();
  if (!a) return;
  const t = a.currentTime;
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
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 4;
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

/** Geräusche je Optik: setzen (ziehen), schach, schlagen, sieg, fehler */

export function spiele(art, optik) {
  if (art === 'schach') art = 'muehle'; // gleiche kleine Fanfare
  if (optik === 'dos') {
    // PC-Lautsprecher: rechteckige Pieptöne
    const t = { setzen: [[660, 0.05]], muehle: [[523, 0.07], [659, 0.07], [784, 0.1]], schlagen: [[220, 0.12]], sieg: [[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.2]], fehler: [[110, 0.1]] }[art] ?? [];
    t.forEach(([f, d], i) => setTimeout(() => ton({ freq: f, dauer: d, typ: 'square', laut: 0.06 }), i * 90));
    return;
  }
  if (art === 'setzen') {
    if (optik === 'holz') ton({ freq: 1400, dauer: 0.06, rauschen: true, laut: 0.6 });
    else ton({ freq: 520, bis: 900, dauer: 0.09, typ: 'triangle', laut: 0.18 });
  } else if (art === 'muehle') {
    [523, 659, 784].forEach((f, i) => setTimeout(() => ton({ freq: f, dauer: 0.16, typ: 'triangle', laut: 0.15 }), i * 90));
  } else if (art === 'schlagen') {
    ton({ freq: 600, bis: 180, dauer: 0.18, typ: 'triangle', laut: 0.18 });
  } else if (art === 'sieg') {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => ton({ freq: f, dauer: 0.22, typ: 'triangle', laut: 0.15 }), i * 120));
  } else if (art === 'fehler') {
    ton({ freq: 200, dauer: 0.08, typ: 'triangle', laut: 0.1 });
  }
}
