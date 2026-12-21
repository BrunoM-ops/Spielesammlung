// ============================================================
//  LERNSPIELE – kleine Geräusche, direkt im Browser erzeugt
//  (keine Audiodateien). Je Optik etwas anders:
//  DOS piept rechteckig, Edel klingt weich, Comic fröhlich.
//
//  spiele('richtig' | 'falsch' | 'tick' | 'ende' | 'sieg' | 'platzen', optik)
// ============================================================

let ctx = null;
let an = true;

export function klangAn(wert) { an = wert; }
export const istKlangAn = () => an;

function audio() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ctx = new A();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function ton(freq, dauer, typ = 'sine', laut = 0.15, bis = null, verz = 0) {
  const a = an && audio();
  if (!a) return;
  const t = a.currentTime + verz;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(laut, t + 0.01);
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

const MELODIEN = {
  richtig: [[660, 0.08], [990, 0.12]],
  falsch: [[200, 0.18]],
  tick: [[1200, 0.03]],
  platzen: [[500, 0.09, 1400]],
  ende: [[523, 0.12], [440, 0.12], [349, 0.25]],
  sieg: [[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.3]],
};

export function spiele(art, optik = 'comic') {
  const m = MELODIEN[art];
  if (!m) return;
  const typ = optik === 'dos' ? 'square' : optik === 'edel' ? 'sine' : 'triangle';
  const laut = optik === 'dos' ? 0.05 : art === 'tick' ? 0.05 : 0.16;
  let verz = 0;
  for (const [f, d, bis] of m) {
    ton(f, d, typ, laut, bis ?? null, verz);
    verz += d * 0.9;
  }
}
