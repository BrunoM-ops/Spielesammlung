// ============================================================
//  MENSCH ÄRGERE DICH NICHT – Geräusche, direkt im Browser erzeugt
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
    filter.Q.value = 3;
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

const folge = (liste, abstand, fn) => liste.forEach((x, i) => setTimeout(() => fn(x), i * abstand));

/** Geräusche: wurfTick, schritt, raus, schlagen, ziel, sechs, sieg, fehler */
export function spiele(art, optik) {
  if (optik === 'dos') {
    const t = {
      wurfTick: [[420 + Math.random() * 200, 0.02]], schritt: [[880, 0.025]],
      raus: [[392, 0.06], [784, 0.08]], schlagen: [[440, 0.08], [220, 0.08], [110, 0.15]],
      ziel: [[523, 0.07], [659, 0.07], [784, 0.12]], sechs: [[988, 0.05], [988, 0.05]],
      sieg: [[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.25]], fehler: [[110, 0.1]],
    }[art] ?? [];
    folge(t, 70, ([f, d]) => ton({ freq: f, dauer: d, typ: 'square', laut: 0.05 }));
    return;
  }
  const holz = optik === 'klassisch';
  if (art === 'wurfTick') {
    // ein leises „Klack“ pro Würfelseite
    ton({ freq: holz ? 1700 + Math.random() * 500 : 700 + Math.random() * 300, dauer: holz ? 0.035 : 0.04, rauschen: holz, typ: 'triangle', laut: holz ? 0.3 : 0.06 });
  } else if (art === 'schritt') {
    if (holz) ton({ freq: 1300, dauer: 0.04, rauschen: true, laut: 0.35 });
    else ton({ freq: 700, bis: 950, dauer: 0.05, typ: 'triangle', laut: 0.1 });
  } else if (art === 'raus') {
    ton({ freq: 400, bis: 900, dauer: 0.16, typ: 'triangle', laut: 0.16 });
  } else if (art === 'schlagen') {
    ton({ freq: 700, bis: 120, dauer: 0.35, typ: 'triangle', laut: 0.2 });
    if (holz) setTimeout(() => ton({ freq: 900, dauer: 0.08, rauschen: true, laut: 0.6 }), 40);
  } else if (art === 'ziel') {
    folge([659, 784, 988], 90, (f) => ton({ freq: f, dauer: 0.16, typ: 'triangle', laut: 0.14 }));
  } else if (art === 'sechs') {
    folge([784, 1046], 80, (f) => ton({ freq: f, dauer: 0.1, typ: 'triangle', laut: 0.12 }));
  } else if (art === 'sieg') {
    folge([523, 659, 784, 1046, 1318], 120, (f) => ton({ freq: f, dauer: 0.24, typ: 'triangle', laut: 0.14 }));
  } else if (art === 'fehler') {
    ton({ freq: 200, dauer: 0.08, typ: 'triangle', laut: 0.1 });
  }
}
