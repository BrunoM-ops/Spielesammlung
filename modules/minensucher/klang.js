// ============================================================
//  MINENSUCHER – Geräusche, direkt im Browser erzeugt (keine Audiodateien)
//  dos = Piepser, comic = Plopp, edel = weiche Glocken.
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

function ton({ freq = 440, dauer = 0.08, typ = 'sine', laut = 0.1, bis = null, nach = 0 }) {
  const a = an && audio();
  if (!a) return;
  const t = a.currentTime + nach;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(laut, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  g.connect(a.destination);
  const o = a.createOscillator();
  o.type = typ;
  o.frequency.setValueAtTime(freq, t);
  if (bis) o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  o.connect(g);
  o.start(t);
  o.stop(t + dauer + 0.02);
}

const folge = (liste, abstand, werte) => liste.forEach((freq, i) => ton({ ...werte, freq, nach: i * abstand }));

/** art: auf, vieleAuf, fahne, fahneWeg, knall, tipp, sieg */
export function spiele(art, optik) {
  const dos = optik === 'dos', comic = optik === 'comic';
  const typ = dos ? 'square' : comic ? 'triangle' : 'sine';
  const laut = dos ? 0.04 : 0.1;
  switch (art) {
    case 'auf': ton({ freq: dos ? 900 : comic ? 300 : 660, bis: comic ? 520 : null, dauer: dos ? 0.03 : 0.12, typ, laut }); break;
    case 'vieleAuf': folge(dos ? [700, 900, 1100] : [392, 523, 659, 784], 0.045, { dauer: dos ? 0.03 : 0.16, typ, laut: laut * 0.8 }); break;
    case 'fahne': folge(dos ? [1200] : [587, 880], 0.06, { dauer: 0.1, typ, laut }); break;
    case 'fahneWeg': folge(dos ? [600] : [880, 587], 0.06, { dauer: 0.1, typ, laut: laut * 0.7 }); break;
    case 'knall':
      ton({ freq: 180, bis: 40, dauer: 0.5, typ: dos ? 'square' : 'sawtooth', laut: dos ? 0.07 : 0.16 });
      ton({ freq: 95, bis: 30, dauer: 0.6, typ: 'triangle', laut: 0.2 });
      break;
    case 'tipp': folge([784, 1047], 0.09, { dauer: 0.18, typ, laut: laut * 0.8 }); break;
    case 'sieg': folge([523, 659, 784, 1047, 1319], 0.1, { dauer: 0.25, typ, laut }); break;
    default: break;
  }
}
