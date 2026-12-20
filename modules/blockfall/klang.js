// ============================================================
//  BLOCKFALL – kleine Geräusche, direkt im Browser erzeugt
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

// Kurze Tonfolge: [[Frequenz, Dauer], …] im Abstand von schritt Sekunden
function folge(noten, typ, laut, schritt = 0.08) {
  noten.forEach(([f, d], i) => setTimeout(() => ton({ freq: f, dauer: d, typ, laut }), i * schritt * 1000));
}

/**
 * Geräusche je Optik:
 *  schieben, drehen, landen, fallen (ganz runter), halten,
 *  reihen1 … reihen4, level, ende, geschafft
 */
export function spiele(art, optik) {
  const dos = optik === 'dos';
  const edel = optik === 'edel';
  const welle = dos ? 'square' : edel ? 'sine' : 'triangle';
  const leise = dos ? 0.05 : 0.14;
  switch (art) {
    case 'schieben': ton({ freq: dos ? 880 : 700, dauer: 0.025, typ: welle, laut: leise * 0.45 }); break;
    case 'drehen': ton({ freq: dos ? 1046 : 600, bis: dos ? null : 820, dauer: 0.05, typ: welle, laut: leise * 0.6 }); break;
    case 'landen':
      if (dos) ton({ freq: 140, dauer: 0.05, typ: 'square', laut: 0.05 });
      else ton({ freq: edel ? 2200 : 900, dauer: 0.06, rauschen: true, laut: edel ? 0.25 : 0.45 });
      break;
    case 'fallen':
      if (dos) folge([[440, 0.03], [220, 0.05]], 'square', 0.05, 0.03);
      else ton({ freq: 500, bis: 120, dauer: 0.12, typ: welle, laut: leise });
      break;
    case 'halten': ton({ freq: 392, bis: 523, dauer: 0.08, typ: welle, laut: leise * 0.7 }); break;
    case 'reihen1': folge([[523, 0.12], [659, 0.14]], welle, leise); break;
    case 'reihen2': folge([[523, 0.1], [659, 0.1], [784, 0.16]], welle, leise); break;
    case 'reihen3': folge([[523, 0.1], [659, 0.1], [784, 0.1], [988, 0.18]], welle, leise); break;
    case 'reihen4':
      folge([[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.12], [784, 0.08], [1046, 0.3]], welle, leise * 1.1, 0.07);
      if (!dos && !edel) ton({ freq: 160, dauer: 0.3, rauschen: true, laut: 0.5 });   // Comic: KAWUMM
      break;
    case 'level': folge([[784, 0.08], [988, 0.08], [1175, 0.08], [1568, 0.2]], welle, leise, 0.06); break;
    case 'ende': folge([[392, 0.18], [330, 0.18], [262, 0.18], [196, 0.4]], welle, leise, 0.16); break;
    case 'geschafft': folge([[523, 0.12], [659, 0.12], [784, 0.12], [1046, 0.4]], welle, leise, 0.12); break;
    default: break;
  }
}
