// ============================================================
//  WÖRTER, SÄTZE UND DIALOGE FÜR ENGLISCH (ab Klasse 3)
//
//  Gliederung:  Bereich → Thema → Stufe 1 (Wörter) + Stufe 2 (Sätze)
//  Die Inhalte stehen in inhalte/<bereich>.js – dort einfach ergänzen.
//  Britisches Englisch wie in der Schule (colour, rubber, mum).
//
//  Ein Thema:
//    { id, en, de, bild, klasse,           klasse = ab welcher Klassenstufe
//      woerter: [ ['cat', 'Katze', '🐱'], … ],
//      saetze:  [ ['I have got a dog.', 'Ich habe einen Hund.', '🐶', 'dog'], … ],
//      dialog:  [ ['How are you?', 'Wie geht es dir?', "I'm fine.", ['falsch 1', 'falsch 2']], … ],
//      weg: true                          optional: Weg-Spiel (nur Wegbeschreibung) }
//
//  Wort als Liste: [englisch, deutsch, Emoji, Satzart]
//  Wort als Objekt (für Sonderbilder): { en, de, farbe | zahl | text, satz }
//  Satzart – wie der Satz zum Bild klingt:
//    (leer) „It's a cat.“ / „It's an apple.“    mehr  „They're jeans.“
//    ohne   „It's red.“                         my    „It's my mum.“
//    im     „I'm happy.“                        like  „I like reading.“
//    can    „I can run.“                        ruf   „Hello!“
//  Satz: [englisch, deutsch, Emoji, Lückenwort] – das Lückenwort muss im Satz vorkommen.
// ============================================================

import ich from './inhalte/ich.js';
import zuhause from './inhalte/zuhause.js';
import schule from './inhalte/schule.js';
import essen from './inhalte/essen.js';
import tiere from './inhalte/tiere.js';
import hobbys from './inhalte/hobbys.js';
import unterwegs from './inhalte/unterwegs.js';
import feste from './inhalte/feste.js';

const wort = (w) => (Array.isArray(w) ? { en: w[0], de: w[1], bild: w[2], satz: w[3] } : w);
const satz = ([en, de, bild, luecke]) => ({ en, de, bild, luecke });
const dialog = ([frage, frageDe, antwort, falsch]) => ({ frage, frageDe, antwort, falsch });

function thema(t, bereich) {
  return {
    ...t,
    bereich: bereich.id,
    woerter: (t.woerter ?? []).map(wort),
    saetze: (t.saetze ?? []).map(satz),
    dialog: (t.dialog ?? []).map(dialog),
  };
}

// Sonder-Thema „Farben & Formen“ (Beschreiben) – hat keine Wortliste
const BESCHREIBEN = { id: 'describe', en: 'Describe it', de: 'Farben & Formen beschreiben', bild: '🔷', klasse: 3, nurUebungen: ['formen'] };
schule.themen.push(BESCHREIBEN);

export const BEREICHE = [ich, zuhause, schule, essen, tiere, hobbys, unterwegs, feste].map((b) => ({
  ...b,
  themen: b.themen.map((t) => thema(t, b)),
}));

export const THEMEN = BEREICHE.flatMap((b) => b.themen);

/** Der Satz zum Bild: „It's a cat.“, „It's an apple.“, „They're jeans.“, „It's red.“ … */
export function satzZu(w) {
  const gross = (t) => t[0].toUpperCase() + t.slice(1);
  switch (w.satz) {
    case 'mehr': return `They're ${w.en}.`;
    case 'ohne': return `It's ${w.en}.`;
    case 'my': return `It's my ${w.en}.`;
    case 'im': return `I'm ${w.en}.`;
    case 'like': return `I like ${w.en}.`;
    case 'can': return `I can ${w.en}.`;
    case 'ruf': return `${gross(w.en)}!`;
    default: return `It's ${/^[aeiou]/i.test(w.en) ? 'an' : 'a'} ${w.en}.`;
  }
}

// ---- Für „Farben & Formen“ (Beschreiben) ----
export const FORMEN = [
  { en: 'circle', de: 'Kreis', mehr: 'circles' },
  { en: 'square', de: 'Quadrat', mehr: 'squares' },
  { en: 'triangle', de: 'Dreieck', mehr: 'triangles' },
  { en: 'star', de: 'Stern', mehr: 'stars' },
  { en: 'heart', de: 'Herz', mehr: 'hearts' },
];
export const FORM_FARBEN = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink'];
export const ZAHLWOERTER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const ORDNUNGSZAHLEN = ['first', 'second', 'third', 'fourth'];
