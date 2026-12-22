// ============================================================
//  MINISPIELE – Klang-Baukasten (keine Audiodateien nötig)
//  Jedes Modul baut sich daraus seine eigenen Geräusche.
// ============================================================

let ctx = null;
let an = true;

export function klangAn(wert) { an = wert; }
export function aufwecken() { if (an) audio(); }

function audio() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ctx = new A();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function huelle(a, t, laut, dauer) {
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, laut), t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  g.connect(a.destination);
  return g;
}

/** Ein Ton. bis = Frequenz am Ende (für Gleiter), nach = Verzögerung in Sekunden. */
export function ton({ freq = 440, dauer = 0.08, typ = 'sine', laut = 0.12, bis = null, nach = 0 }) {
  const a = an && audio();
  if (!a) return;
  const t = a.currentTime + nach;
  const o = a.createOscillator();
  o.type = typ;
  o.frequency.setValueAtTime(freq, t);
  if (bis) o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  o.connect(huelle(a, t, laut, dauer));
  o.start(t);
  o.stop(t + dauer + 0.02);
}

/** Kurzes Rauschen (Aufprall, Jubel …). freq = Klangfarbe. */
export function rauschen({ freq = 1200, guete = 1, dauer = 0.08, laut = 0.15, nach = 0 }) {
  const a = an && audio();
  if (!a) return;
  const t = a.currentTime + nach;
  const puffer = a.createBuffer(1, Math.ceil(a.sampleRate * dauer), a.sampleRate);
  const d = puffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const q = a.createBufferSource();
  q.buffer = puffer;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = guete;
  q.connect(f);
  f.connect(huelle(a, t, laut, dauer));
  q.start(t);
}

/** Mehrere Töne nacheinander. */
export function melodie(freqs, abstand, optionen = {}) {
  freqs.forEach((freq, i) => ton({ ...optionen, freq, nach: (optionen.nach ?? 0) + i * abstand }));
}

/** Klänge, die alle Minispiele gleich haben. */
export function gemeinsam(art, optik) {
  const typ = optik === 'dos' ? 'square' : optik === 'comic' ? 'triangle' : 'sine';
  const laut = optik === 'dos' ? 0.05 : 0.11;
  if (art === 'sieg') melodie([523, 659, 784, 1047, 1319], 0.11, { dauer: 0.25, typ, laut });
  else if (art === 'verloren') melodie([523, 440, 349], 0.2, { dauer: 0.35, typ, laut });
  else if (art === 'wechsel') melodie([660, 880], 0.09, { dauer: 0.12, typ, laut: laut * 0.6 });
  else if (art === 'klick') ton({ freq: 700, dauer: 0.05, typ, laut: laut * 0.5 });
  else return false;
  return true;
}
