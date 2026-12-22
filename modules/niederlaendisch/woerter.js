// ============================================================
//  WÖRTER, SÄTZE UND DIALOGE FÜR NIEDERLÄNDISCH
//
//  Gliederung:  Bereich → Thema → Stufe 1 (Wörter) + Stufe 2 (Sätze)
//  Die Inhalte stehen in inhalte/<bereich>.js – dort einfach ergänzen.
//
//  Ein Thema:
//    { id, nl, de, bild, klasse,           klasse = ab welcher Klassenstufe
//      woerter: [ ['de kat', 'Katze', '🐱'], … ],
//      saetze:  [ ['Ik heb een hond.', 'Ich habe einen Hund.', '🐶', 'hond'], … ],
//      dialog:  [ ['Hoe heet je?', 'Wie heißt du?', 'Ik heet Lea.', ['falsch 1', 'falsch 2']], … ],
//      weg: true                          optional: Weg-Spiel (nur Wegbeschreibung) }
//
//  Wort als Liste: [niederländisch, deutsch, Emoji, Satzart]
//    Hauptwörter immer MIT Artikel schreiben: 'de kat', 'het huis'.
//    Der Artikel wird abgetrennt (→ w.artikel) und in „de of het?“ geübt.
//    Dasselbe Wort in mehreren Themen: gleiche Übersetzung und gleiches Bild nehmen.
//  Wort als Objekt (für Sonderbilder): { nl, de, farbe | zahl | text, satz }
//  Satzart – wie der Satz zum Bild klingt:
//    (leer) „Dat is een kat.“          mehr   „Dat zijn schoenen.“
//    stoff  „Dat is kaas.“             die    „Dat is de maan.“
//    mijn   „Dat is mijn oma.“         het    „Het is rood.“
//    ben    „Ik ben blij.“             hou    „Ik hou van lezen.“
//    kan    „Ik kan rennen.“           ruf    „Hallo!“
//  Satz: [niederländisch, deutsch, Emoji, Lückenwort] – das Lückenwort muss im Satz vorkommen.
// ============================================================

import ich from './inhalte/ich.js';
import zuhause from './inhalte/zuhause.js';
import schule from './inhalte/schule.js';
import essen from './inhalte/essen.js';
import tiere from './inhalte/tiere.js';
import hobbys from './inhalte/hobbys.js';
import unterwegs from './inhalte/unterwegs.js';
import feste from './inhalte/feste.js';

function wort(w) {
  if (!Array.isArray(w)) return w;
  const [, artikel, nl] = /^(?:(de|het) )?(.+)$/.exec(w[0]);
  return { nl, artikel, de: w[1], bild: w[2], satz: w[3] };
}
const satz = ([nl, de, bild, luecke]) => ({ nl, de, bild, luecke });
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
const BESCHREIBEN = { id: 'beschrijven', nl: 'Beschrijf het', de: 'Farben & Formen beschreiben', bild: '🔷', klasse: 3, nurUebungen: ['formen'] };

export const BEREICHE = [ich, zuhause, schule, essen, tiere, hobbys, unterwegs, feste].map((b) => ({
  ...b,
  themen: [...b.themen, ...(b === schule ? [BESCHREIBEN] : [])].map((t) => thema(t, b)),
}));

export const THEMEN = BEREICHE.flatMap((b) => b.themen);

/** Wort mit Artikel: „de kat“, „het huis“ – oder nur das Wort, wenn es keinen hat. */
export const mitArtikel = (w) => (w.artikel ? `${w.artikel} ${w.nl}` : w.nl);

/** Der Satz zum Bild: „Dat is een kat.“, „Dat zijn schoenen.“, „Het is rood.“ … */
export function satzZu(w) {
  switch (w.satz) {
    case 'mehr': return `Dat zijn ${w.nl}.`;
    case 'stoff': return `Dat is ${w.nl}.`;
    case 'die': return `Dat is ${mitArtikel(w)}.`;
    case 'het': return `Het is ${w.nl}.`;
    case 'mijn': return `Dat is mijn ${w.nl}.`;
    case 'ben': return `Ik ben ${w.nl}.`;
    case 'hou': return `Ik hou van ${w.nl}.`;
    case 'kan': return `Ik kan ${w.nl}.`;
    case 'ruf': return `${w.nl[0].toUpperCase()}${w.nl.slice(1)}!`;
    default: return `Dat is een ${w.nl}.`;
  }
}

// ---- „de of het?“ ----
// Bei diesen Wörtern ist beides richtig – darum nicht abfragen.
const BEIDES = ['liniaal'];
/** Wörter, bei denen „de oder het“ gefragt werden kann (Mehrzahl ist immer „de“). */
export const artikelWoerter = (woerter) => woerter.filter((w) => w.artikel && w.satz !== 'mehr' && !BEIDES.includes(w.nl));

// ---- Aussprache-Tipps für deutsche Kinder ----
const LAUTE = [
  [/ui/, 'ui', 'klingt fast wie „öi“'],
  [/oe/, 'oe', 'klingt wie „u“ in „gut“'],
  [/(?<![ei])eu/, 'eu', 'klingt wie „ö“ in „schön“'],
  [/ij|ei/, 'ij / ei', 'klingt fast wie „äi“'],
  [/sch(?!$)/, 'sch', 'sprich „s“ und dann „ch“ wie in „ach“'],
  [/(?<!n)g/, 'g', 'klingt wie „ch“ in „ach“'],
  [/uu|(?<![aeiou])u(?=[bdfgklmnprstvz][aeiou])/, 'u / uu', 'klingt wie „ü“'],
  [/(?<!t)z/, 'z', 'klingt wie „s“ in „Sonne“'],
];
// Lehnwörter, die anders gesprochen werden
const AUSNAHMEN = ['museum', 'giraf', 'spaghetti', 'gamen', 'computer', 'hamburger', 'gym'];
/** Bis zu zwei Tipps, wie man das Wort ausspricht: [['oe', 'klingt wie …'], …] */
export function ausspracheTipps(nl) {
  if (AUSNAHMEN.includes(nl)) return [];
  return LAUTE.filter(([muster]) => muster.test(nl)).slice(0, 2).map(([, laut, tipp]) => [laut, tipp]);
}

// ---- Für „Farben & Formen“ (Beschreiben) ----
export const FORMEN = [
  { nl: 'cirkel', artikel: 'de', de: 'Kreis', mehr: 'cirkels' },
  { nl: 'vierkant', artikel: 'het', de: 'Quadrat', mehr: 'vierkanten' },
  { nl: 'driehoek', artikel: 'de', de: 'Dreieck', mehr: 'driehoeken' },
  { nl: 'ster', artikel: 'de', de: 'Stern', mehr: 'sterren' },
  { nl: 'hart', artikel: 'het', de: 'Herz', mehr: 'harten' },
];
// Grundform → gebeugte Form („rood“ → „de rode ster“)
export const FORM_FARBEN = { rood: 'rode', blauw: 'blauwe', geel: 'gele', groen: 'groene', oranje: 'oranje', paars: 'paarse', roze: 'roze' };
export const ZAHLWOERTER = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien'];
export const ORDNUNGSZAHLEN = ['eerste', 'tweede', 'derde', 'vierde'];
