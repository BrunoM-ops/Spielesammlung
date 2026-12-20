// ============================================================
//  DEUTSCH – AUFGABEN
//  Macht aus den Einträgen in themen.js fertige Aufgaben,
//  baut falsche Schreibweisen und erklärt Fehler kindgerecht.
// ============================================================

import { THEMEN } from './themen.js';

export const THEMA = Object.fromEntries(THEMEN.map((t) => [t.id, t]));

const gross = (w) => w.charAt(0).toUpperCase() + w.slice(1);
const klein = (w) => w.charAt(0).toLowerCase() + w.slice(1);
const istGross = (w) => w.charAt(0) !== w.charAt(0).toLowerCase();

/** Ein Eintrag aus themen.js → Aufgabe. */
function zerlege(thema, eintrag, nr) {
  const key = `${thema.id}:${nr}`;
  if (thema.art === 'satz') {
    const m = eintrag.match(/^(.*?)\[(.+?)\](.*)$/);
    if (!m) return null;
    const [, vor, wort, nach] = m;
    return {
      key, thema, art: 'satz', vor, luecke: wort, nach, wort,
      falsch: [istGross(wort) ? klein(wort) : gross(wort)],
      satz: vor + wort + nach, bild: '', hilfe: '',
    };
  }
  let text = eintrag;
  const merkwort = text.startsWith('!');
  if (merkwort) text = text.slice(1);
  const [schreibung, bild = '', hilfe = ''] = text.split('|');
  const m = schreibung.match(/^(.*?)\{(.*?)\}(.*)$/);
  if (!m) return null;
  const [, vor, inhalt, nach] = m;
  const [richtig, ...eigene] = inhalt.split('/');
  let falsch = eigene.length ? eigene : (thema.optionen ?? []).filter((o) => o.toLowerCase() !== richtig.toLowerCase());
  // Großbuchstabe am Wortanfang (z. B. {I}nsel) auch bei den falschen Möglichkeiten
  if (!vor && istGross(richtig)) falsch = falsch.map(gross);
  return { key, thema, art: 'wort', vor, luecke: richtig, nach, wort: vor + richtig + nach, falsch, bild, hilfe, merkwort };
}

const CACHE = new Map();
export function aufgabenVon(thema) {
  if (!CACHE.has(thema.id)) CACHE.set(thema.id, thema.woerter.map((e, i) => zerlege(thema, e, i)).filter(Boolean));
  return CACHE.get(thema.id);
}

export function aufgabeZu(key) {
  const [id, nr] = key.split(':');
  const thema = THEMA[id];
  return thema ? aufgabenVon(thema).find((a) => a.key === key) ?? null : null;
}

/** Alle Lösungsmöglichkeiten einer Aufgabe in fester Reihenfolge (Kinder finden „ie“ immer am selben Platz). */
export function moeglichkeiten(a) {
  const alle = [a.luecke, ...a.falsch];
  const ordnung = a.thema.optionen;
  if (ordnung) return alle.sort((x, y) => ordnung.indexOf(x.toLowerCase()) - ordnung.indexOf(y.toLowerCase()));
  return alle.sort((x, y) => x.length - y.length || x.localeCompare(y)); // z. B. n vor nn
}

/** Wort/Satz mit einer anderen Füllung der Lücke. */
export function mitFuellung(a, fuellung) {
  return a.vor + fuellung + a.nach;
}

/** Eine zufällige falsche Schreibweise (für Wort-Blitz und Detektiv). */
export function falscheSchreibung(a) {
  return mitFuellung(a, zufall(a.falsch));
}

export function zufall(liste) {
  return liste[Math.floor(Math.random() * liste.length)];
}

export function mische(liste) {
  const l = liste.slice();
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

/**
 * Wählt Aufgaben für eine Runde. Wörter, die das Kind schon mal falsch
 * hatte (fehler[key] > 0), kommen öfter dran.
 */
export function waehleAufgaben(themen, anzahl, fehler = {}, { nurWoerter = false } = {}) {
  let pool = themen.flatMap(aufgabenVon);
  if (nurWoerter) pool = pool.filter((a) => a.art === 'wort');
  const gewicht = (a) => 1 + 3 * Math.min(3, fehler[a.key] ?? 0);
  const gewaehlt = [];
  while (gewaehlt.length < anzahl && pool.length) {
    let summe = pool.reduce((s, a) => s + gewicht(a), 0);
    let r = Math.random() * summe;
    const i = pool.findIndex((a) => (r -= gewicht(a)) < 0);
    gewaehlt.push(pool.splice(i < 0 ? 0 : i, 1)[0]);
  }
  return gewaehlt;
}

// ---------- Erklärungen ----------
const hervor = (a, text = a.luecke) => `${a.vor}<b>${text || '·'}</b>${a.nach}`;

/** Kurze, kindgerechte Erklärung, warum die Lösung so geschrieben wird. */
export function erklaerung(a) {
  const l = a.luecke.toLowerCase();
  switch (a.thema.id) {
    case 'ie':
      if (a.merkwort) return `<b>${a.wort}</b> ist ein Merkwort: Das i klingt lang, trotzdem schreibt man nur i.`;
      return l === 'ie'
        ? `Sprich langsam: ${hervor(a)}. Das i klingt <b>lang</b> → ie.`
        : `Sprich langsam: ${hervor(a)}. Das i klingt <b>kurz</b> → nur i.`;
    case 'gross':
      if (!istGross(a.luecke)) return `<b>${a.wort}</b> ist kein Nomen (man kann nicht „der/die/das“ davorsetzen) → klein.`;
      if (!a.vor.trim()) return `<b>${a.wort}</b> steht am <b>Satzanfang</b> → groß.`;
      return `Nomen-Probe: Passt <b>der, die</b> oder <b>das</b> vor <b>${a.wort}</b>? Ja → groß.`;
    case 'dehnung':
      return l === 'h'
        ? `<b>${a.wort}</b> ist ein Merkwort <b>mit h</b>. Das h macht den Selbstlaut lang.`
        : `<b>${a.wort}</b> hat <b>kein h</b>. Die meisten Wörter mit langem Selbstlaut haben keins.`;
    case 'doppel':
      return l.length === 2 && l[0] === l[1]
        ? `Sprich in Silben: ${hervor(a)}. Der Selbstlaut davor klingt <b>kurz</b> → doppelt.`
        : `${hervor(a)}: Der Selbstlaut davor klingt <b>lang</b> → nur ein Mitlaut.`;
    case 'ck-tz':
      if (l === 'ck' || l === 'tz') return `${hervor(a)}: Kurzer Selbstlaut davor → <b>${l}</b>.`;
      if (/[lnr]$/i.test(a.vor)) return `${hervor(a)}: Nach <b>l, n, r</b> steht nie ck oder tz.`;
      if (/(au|ei|eu|äu)$/i.test(a.vor)) return `${hervor(a)}: Nach <b>au, ei, eu</b> steht nie ck oder tz.`;
      return `${hervor(a)}: Der Selbstlaut davor klingt lang → nur <b>${l}</b>.`;
    case 'auslaut':
      return `Verlängere: <b>${a.hilfe}</b> – jetzt hörst du das <b>${l}</b> deutlich.`;
    case 'ableiten':
      return a.hilfe
        ? `Leite ab: <b>${a.hilfe}</b> → darum ${hervor(a)}.`
        : `Es gibt kein verwandtes Wort mit a oder au → ${hervor(a)}.`;
    case 's-laute':
      if (l === 'ss') return `${hervor(a)}: Kurzer Selbstlaut davor → <b>ss</b>.`;
      if (l === 'ß') return `${hervor(a)}: Langer Selbstlaut (oder au/ei/eu) und das s zischt → <b>ß</b>.`;
      return a.hilfe ? `Verlängere: <b>${a.hilfe}</b> – das s summt → <b>s</b>.` : `${hervor(a)}: Das s summt wie eine Biene → <b>s</b>.`;
    default:
      return a.thema.merk ?? '';
  }
}

/** Satz in Wörter zerlegen (für den Satz-Detektiv). */
export function satzWoerter(satz) {
  return satz.split(' ').map((teil) => {
    const m = teil.match(/^([^.,!?]+)([.,!?]*)$/);
    return m ? { wort: m[1], zeichen: m[2] } : { wort: teil, zeichen: '' };
  });
}

export { gross, klein, istGross };
