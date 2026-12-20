// ============================================================
//  ENGLISCH – Aussprache und kleine Geräusche
//
//  Aussprache: Die Stimme ist im iPad eingebaut (Sprachausgabe von
//  iPadOS, britisches Englisch). Sie braucht kein Internet und keine
//  Audiodateien. Gibt es keine Stimme, steht das Wort einfach da.
//
//  Geräusche (richtig/falsch/fertig) werden direkt erzeugt.
// ============================================================

const sprache = window.speechSynthesis ?? null;
let stimme = null;
let tonAn = true;

export const kannSprechen = () => !!sprache;

function waehleStimme() {
  if (!sprache) return;
  const alle = sprache.getVoices();
  // Britisch zuerst (wie in der Schule), sonst irgendein Englisch
  stimme = alle.find((v) => v.lang === 'en-GB' && /Daniel|Kate|Serena|Martha|Arthur/i.test(v.name))
    ?? alle.find((v) => v.lang === 'en-GB')
    ?? alle.find((v) => v.lang?.startsWith('en'))
    ?? null;
}
if (sprache) {
  waehleStimme();
  sprache.addEventListener?.('voiceschanged', waehleStimme);
}

/** Spricht einen englischen Text. langsam = für das genaue Hinhören. */
export function sprich(text, { langsam = false } = {}) {
  if (!sprache || !text) return;
  sprache.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = stimme?.lang ?? 'en-GB';
  if (stimme) u.voice = stimme;
  u.rate = langsam ? 0.6 : 0.85;
  u.pitch = 1.05;
  sprache.speak(u);
}

export function schweige() { sprache?.cancel(); }

export function klangAn(wert) { tonAn = wert; }

let ctx = null;
function audio() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ctx = new A();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function ton(freq, dauer, typ = 'triangle', laut = 0.14, bis = null) {
  const a = tonAn && audio();
  if (!a) return;
  const t = a.currentTime;
  const g = a.createGain();
  g.gain.setValueAtTime(laut, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dauer);
  g.connect(a.destination);
  const o = a.createOscillator();
  o.type = typ;
  o.frequency.setValueAtTime(freq, t);
  if (bis) o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  o.connect(g);
  o.start(t);
  o.stop(t + dauer + 0.02);
}

/** art: 'richtig' | 'falsch' | 'tipp' | 'fertig' – DOS piept rechteckig */
export function spiele(art, optik) {
  const typ = optik === 'dos' ? 'square' : 'triangle';
  const laut = optik === 'dos' ? 0.05 : 0.14;
  const folge = {
    richtig: [[660, 0.09], [988, 0.14]],
    falsch: [[220, 0.16]],
    tipp: [[520, 0.05]],
    fertig: [[523, 0.12], [659, 0.12], [784, 0.12], [1046, 0.25]],
  }[art] ?? [];
  folge.forEach(([f, d], i) => setTimeout(() => ton(f, d, typ, laut), i * 100));
}
