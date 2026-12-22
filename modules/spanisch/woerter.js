// ============================================================
//  WÖRTER, SÄTZE UND DIALOGE FÜR SPANISCH (Anfänger)
//
//  Gliederung:  Bereich → Thema → Stufe 1 (Wörter) + Stufe 2 (Sätze)
//  Die Inhalte stehen in inhalte/<bereich>.js – dort einfach ergänzen.
//  Spanisch wie in Spanien (patata, coche, zumo).
//
//  Ein Thema:
//    { id, es, de, bild, schwer,           schwer = true zeigt den Hinweis „schwerer“
//      woerter: [ ['el gato', 'Katze', '🐱'], … ],     Hauptwörter immer MIT el/la/los/las
//      saetze:  [ ['Tengo un perro.', 'Ich habe einen Hund.', '🐶', 'perro'], … ],
//      dialog:  [ ['¿Qué tal?', 'Wie geht es dir?', 'Muy bien.', ['falsch 1', 'falsch 2']], … ],
//      weg: true                          optional: Weg-Spiel (nur Wegbeschreibung) }
//
//  Wort als Liste: [spanisch, deutsch, Emoji, Satzart]
//  Wort als Objekt (für Sonderbilder): { es, de, farbe | zahl | text, satz }
//  Satzart – wie der Satz zum Bild klingt:
//    (leer)  „Es un gato.“ / „Es una casa.“ / „Son unos zapatos.“ (aus dem Artikel)
//    ohne    „Es rojo.“ / „Es pan.“            mi     „Es mi madre.“
//    estoy   „Estoy cansado.“                  tengo  „Tengo hambre.“
//    gusta   „Me gusta leer.“                  puedo  „Puedo correr.“   se  „Sé esquiar.“ (können = gelernt haben)
//    ruf     „¡Hola!“
//    ganzer Satz (z. B. 'Hace sol.')           wird genau so benutzt
//  Satz: [spanisch, deutsch, Emoji, Lückenwort] – das Lückenwort muss im Satz vorkommen.
//
//  Prüfen, ob alle Listen stimmen:  node werkzeuge/pruefe-spanisch.mjs
// ============================================================

import ich from './inhalte/ich.js';
import zuhause from './inhalte/zuhause.js';
import schule from './inhalte/schule.js';
import essen from './inhalte/essen.js';
import tiere from './inhalte/tiere.js';
import hobbys from './inhalte/hobbys.js';
import unterwegs from './inhalte/unterwegs.js';
import feste from './inhalte/feste.js';

const wort = (w) => (Array.isArray(w) ? { es: w[0], de: w[1], bild: w[2], satz: w[3] } : w);
const satz = ([es, de, bild, luecke]) => ({ es, de, bild, luecke });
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

export const BEREICHE = [ich, zuhause, schule, essen, tiere, hobbys, unterwegs, feste].map((b) => ({
  ...b,
  themen: b.themen.map((t) => thema(t, b)),
}));

export const THEMEN = BEREICHE.flatMap((b) => b.themen);

// ---------- Artikel (el, la, los, las) ----------
/** „el gato“ → „el“ (oder '' ohne Artikel) */
export const artikelVon = (es) => /^(el|la|los|las) /.exec(es)?.[1] ?? '';
/** „el gato“ → „gato“ */
export const ohneArtikel = (es) => es.replace(/^(el|la|los|las) /, '');

/** Wörter für „el oder la?“ – leer, wenn das Thema zu wenige oder nur eine Sorte hat.
 *  „el agua“ fehlt absichtlich: Es ist weiblich und hat trotzdem „el“. */
export function artikelWoerter(woerter) {
  const passend = woerter.filter((w) => /^(el|la) /.test(w.es) && w.es !== 'el agua');
  const la = passend.filter((w) => artikelVon(w.es) === 'la').length;
  return passend.length >= 6 && la >= 2 && passend.length - la >= 2 ? passend : [];
}

/** Der Satz zum Bild: „Es un gato.“, „Son unas gafas.“, „Es rojo.“ … */
export function satzZu(w) {
  const kurz = ohneArtikel(w.es);
  const artikel = artikelVon(w.es);
  const mehrere = artikel === 'los' || artikel === 'las';
  switch (w.satz) {
    case 'ohne': return `${mehrere ? 'Son' : 'Es'} ${kurz}.`;
    case 'mi': return mehrere ? `Son mis ${kurz}.` : `Es mi ${kurz}.`;
    case 'estoy': return `Estoy ${kurz}.`;
    case 'tengo': return `Tengo ${kurz}.`;
    case 'gusta': return `Me gusta ${kurz}.`;
    case 'puedo': return `Puedo ${kurz}.`;
    case 'se': return `Sé ${kurz}.`;
    case 'ruf': return /^[¡¿]/.test(kurz) ? kurz : `¡${kurz[0].toUpperCase()}${kurz.slice(1)}!`;
    case undefined: return `${{ el: 'Es un', la: 'Es una', los: 'Son unos', las: 'Son unas' }[artikel] ?? 'Es'} ${kurz}.`;
    default: return w.satz;
  }
}

// ---- Für „Farben & Formen“ (Beschreiben) ----
// id = Name des Bildes in uebungen.js, w = weiblich (la estrella roja)
export const FORMEN = [
  { id: 'circle', es: 'círculo', de: 'Kreis', mehr: 'círculos' },
  { id: 'square', es: 'cuadrado', de: 'Quadrat', mehr: 'cuadrados' },
  { id: 'triangle', es: 'triángulo', de: 'Dreieck', mehr: 'triángulos' },
  { id: 'star', es: 'estrella', de: 'Stern', mehr: 'estrellas', w: true },
  { id: 'heart', es: 'corazón', de: 'Herz', mehr: 'corazones' },
];
// id der Farbe → spanisch: [männlich, weiblich, männlich viele, weiblich viele]
const FARBWOERTER = {
  red: ['rojo', 'roja', 'rojos', 'rojas'],
  blue: ['azul', 'azul', 'azules', 'azules'],
  yellow: ['amarillo', 'amarilla', 'amarillos', 'amarillas'],
  green: ['verde', 'verde', 'verdes', 'verdes'],
  orange: ['naranja', 'naranja', 'naranjas', 'naranjas'],
  purple: ['morado', 'morada', 'morados', 'moradas'],
  pink: ['rosa', 'rosa', 'rosas', 'rosas'],
};
export const FORM_FARBEN = Object.keys(FARBWOERTER);
/** Farbe passend zur Form: círculo rojo, estrella roja, estrellas rojas */
export const farbeZu = (farbe, form, mehrere = false) => FARBWOERTER[farbe][(form.w ? 1 : 0) + (mehrere ? 2 : 0)];
export const ZAHLWOERTER = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
export const ORDNUNGSZAHLEN = ['primer', 'segundo', 'tercer'];
