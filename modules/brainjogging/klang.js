// ============================================================
//  BRAINJOGGING – einzelne Töne (für die Leuchtfolge)
//  Alle anderen Geräusche kommen aus js/lernspiele/klang.js.
// ============================================================

import { istKlangAn } from '../../js/lernspiele/klang.js';

const TOENE = [262, 330, 392, 523, 587, 659, 784, 880, 988];
let ctx = null;

/** Spielt den Ton zu Feld nr (0–8). */
export function feldTon(nr, ms = 300) {
  if (!istKlangAn()) return;
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  ctx ??= new A();
  if (ctx.state === 'suspended') ctx.resume();
  const t = ctx.currentTime;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
  const o = ctx.createOscillator();
  o.type = 'triangle';
  o.frequency.value = TOENE[nr % TOENE.length];
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + ms / 1000 + 0.02);
}
