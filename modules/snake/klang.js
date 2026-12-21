// ============================================================
//  SNAKE – Geräusche, direkt im Browser erzeugt (keine Audiodateien)
//  dos = Handy-Piepser, comic = lustiges Plopp, edel = weiche Marimba.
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

function ton({ freq = 440, dauer = 0.08, typ = 'sine', laut = 0.12, bis = null, nach = 0 }) {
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

const folge = (liste, abstand, fn) => liste.forEach((x, i) => fn(x, i * abstand));

/** art: fressen, bonus, bonusDa, lenken, ende, start, rekord */
export function spiele(art, optik) {
  const dos = optik === 'dos', comic = optik === 'comic';
  switch (art) {
    case 'fressen':
      if (dos) ton({ freq: 1760, dauer: 0.05, typ: 'square', laut: 0.05 });
      else if (comic) ton({ freq: 380, bis: 900, dauer: 0.12, typ: 'triangle', laut: 0.16 });
      else { ton({ freq: 784, dauer: 0.35, laut: 0.1 }); ton({ freq: 1568, dauer: 0.2, laut: 0.025 }); }
      break;
    case 'bonus':
      if (dos) folge([1760, 2093, 2637], 0.06, (f, n) => ton({ freq: f, dauer: 0.05, typ: 'square', laut: 0.05, nach: n }));
      else if (comic) { ton({ freq: 300, bis: 1200, dauer: 0.35, typ: 'sawtooth', laut: 0.08 }); folge([784, 988, 1175, 1568], 0.07, (f, n) => ton({ freq: f, dauer: 0.12, typ: 'triangle', laut: 0.1, nach: n + 0.1 })); }
      else folge([659, 784, 988, 1319], 0.1, (f, n) => ton({ freq: f, dauer: 0.4, laut: 0.08, nach: n }));
      break;
    case 'bonusDa':
      if (dos) ton({ freq: 2637, dauer: 0.04, typ: 'square', laut: 0.04 });
      else ton({ freq: comic ? 1047 : 880, dauer: 0.25, typ: comic ? 'triangle' : 'sine', laut: 0.06 });
      break;
    case 'ende':
      if (dos) folge([880, 660, 440], 0.12, (f, n) => ton({ freq: f, dauer: 0.1, typ: 'square', laut: 0.05, nach: n }));
      else if (comic) ton({ freq: 600, bis: 120, dauer: 0.7, typ: 'triangle', laut: 0.14 });
      else folge([523, 440, 392], 0.22, (f, n) => ton({ freq: f, dauer: 0.5, laut: 0.08, nach: n }));
      break;
    case 'start':
      if (dos) ton({ freq: 1320, dauer: 0.06, typ: 'square', laut: 0.04 });
      else ton({ freq: comic ? 660 : 523, dauer: 0.15, typ: comic ? 'triangle' : 'sine', laut: 0.07 });
      break;
    case 'rekord':
      folge([523, 659, 784, 1047, 1319], 0.1, (f, n) => ton({ freq: f, dauer: 0.22, typ: dos ? 'square' : comic ? 'triangle' : 'sine', laut: dos ? 0.05 : 0.1, nach: n }));
      break;
    default: break;
  }
}
