// ============================================================
//  DEUTSCH – Geräusche und Vorlesen
//  Geräusche werden mit Web Audio erzeugt (keine Dateien nötig).
//  Vorlesen nutzt die eingebaute Sprachausgabe des iPads
//  (funktioniert auch offline mit der deutschen Stimme).
// ============================================================

let ctx = null;
let an = true;

export function klangAn(wert) { an = wert; }

function ton(frequenz, start, dauer, { typ = 'sine', lautstaerke = 0.18 } = {}) {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = typ;
  osc.frequency.setValueAtTime(frequenz, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(lautstaerke, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dauer + 0.05);
}

const KLAENGE = {
  richtig: () => { ton(660, 0, 0.12); ton(990, 0.09, 0.2); },
  falsch: () => { ton(220, 0, 0.25, { typ: 'triangle', lautstaerke: 0.22 }); },
  tipp: () => ton(520, 0, 0.05, { lautstaerke: 0.08 }),
  combo: () => { ton(784, 0, 0.1); ton(988, 0.07, 0.1); ton(1319, 0.14, 0.22); },
  fertig: () => { [523, 659, 784, 1047].forEach((f, i) => ton(f, i * 0.12, 0.3)); },
  tick: () => ton(1200, 0, 0.03, { typ: 'square', lautstaerke: 0.05 }),
};

export function spiele(name) {
  if (!an) return;
  try { KLAENGE[name]?.(); } catch { /* kein Ton möglich */ }
}

// ---------- Vorlesen ----------
let stimme = null;
function deutscheStimme() {
  if (stimme) return stimme;
  const alle = window.speechSynthesis?.getVoices?.() ?? [];
  stimme = alle.find((v) => v.lang === 'de-DE' && v.localService) ?? alle.find((v) => v.lang?.startsWith('de')) ?? null;
  return stimme;
}
window.speechSynthesis?.addEventListener?.('voiceschanged', () => { stimme = null; deutscheStimme(); });

export const kannVorlesen = () => 'speechSynthesis' in window;

export function vorlesen(text, { langsam = false } = {}) {
  if (!kannVorlesen()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'de-DE';
  const v = deutscheStimme();
  if (v) u.voice = v;
  u.rate = langsam ? 0.6 : 0.85;
  speechSynthesis.speak(u);
}
