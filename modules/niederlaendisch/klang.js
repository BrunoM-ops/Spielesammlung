// ============================================================
//  NIEDERLÄNDISCH – Aussprache und kleine Geräusche
//
//  Aussprache: Die Stimme ist im iPad eingebaut (Sprachausgabe von
//  iPadOS, Niederländisch). Sie braucht kein Internet und keine
//  Audiodateien. Gibt es keine Stimme, steht das Wort einfach da.
//
//  Geräusche (richtig/falsch/fertig) werden direkt erzeugt.
// ============================================================

import { sprich as sprichAllg, schweige as schweigeAllg, sprachEnde, kannSprechen as kann } from '../../js/sprache.js';

const sprache = window.speechSynthesis ?? null;
let stimme = null;
let tonAn = true;

let ohneNiederlaendisch = false; // Stimmen sind da, aber keine niederländische

/** Gibt es eine niederländische Stimme? (Eine deutsche würde alles falsch aussprechen.) */
export const kannSprechen = () => kann() && !ohneNiederlaendisch;
export { sprachEnde };

function waehleStimme() {
  if (!sprache) return;
  const alle = sprache.getVoices();
  // Niederlande zuerst, sonst Belgien (Flämisch)
  const passt = (v, l) => v.lang?.replace('_', '-').toLowerCase().startsWith(l);
  stimme = alle.find((v) => passt(v, 'nl-nl')) ?? alle.find((v) => passt(v, 'nl')) ?? null;
  ohneNiederlaendisch = alle.length > 0 && !stimme;
}
if (sprache) {
  waehleStimme();
  sprache.addEventListener?.('voiceschanged', waehleStimme);
}

/** Spricht einen niederländischen Text (Versprechen: erfüllt am Satzende). */
export function sprich(text, { langsam = false } = {}) {
  if (!kannSprechen()) return Promise.resolve();
  return sprichAllg(text, { lang: 'nl-NL', stimme, rate: langsam ? 0.6 : 0.85, pitch: 1.05 });
}

export function schweige() { schweigeAllg(); }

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
