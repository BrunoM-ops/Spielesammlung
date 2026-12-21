// ============================================================
//  MATHE – Logik & Rätsel: Rätsel erzeugen (ohne Bildschirm)
//
//  Alle Rätsel werden zufällig gebaut und vom Computer geprüft:
//  Es gibt immer genau EINE Lösung, die man durch Nachdenken findet.
//
//  haeuserRaetsel(stufe)   „Wer wohnt wo?“ – Kinder, Häuser, Tiere, Hobbys
//  luegenRaetsel(stufe)    „Wer lügt?“ – genau einer lügt / sagt die Wahrheit
//  schlussAufgabe(stufe)   Logische Schlüsse: Ja / Nein / Kann man nicht wissen
//  zahlenmauer(stufe)      Zahlenmauer mit Lücken, eindeutig ausrechenbar
//  zahlenfolge(stufe)      Zahlenfolge fortsetzen (Format der Lernspiele)
//
//  stufe: 1 = leicht, 2 = mittel, 3 = knifflig
// ============================================================

import { mischen } from '../../js/lernspiele/werkzeuge.js';

const zufallZahl = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const zufall = (liste) => liste[Math.floor(Math.random() * liste.length)];

// ============================================================
//  1. WER WOHNT WO?  (Logikgitter-Rätsel, „Einstein-Rätsel“ für Kinder)
// ============================================================

const NAMEN = ['Lena', 'Ben', 'Mia', 'Tom', 'Emma', 'Paul', 'Lea', 'Finn', 'Ida', 'Max'];

// Jede Eigenschaft weiß, wie man sie in einem Satz sagt.
const KATEGORIEN = {
  haus: {
    titel: 'Haus',
    werte: [
      { id: 'rot', symbol: '🟥', name: 'rot', wo: 'im roten Haus' },
      { id: 'gruen', symbol: '🟩', name: 'grün', wo: 'im grünen Haus' },
      { id: 'gelb', symbol: '🟨', name: 'gelb', wo: 'im gelben Haus' },
      { id: 'blau', symbol: '🟦', name: 'blau', wo: 'im blauen Haus' },
    ],
    ja: (w) => `wohnt ${w.wo}`,
    nein: (w) => `wohnt nicht ${w.wo}`,
    subjekt: (w) => `Das Kind ${w.wo}`,
  },
  tier: {
    titel: 'Tier',
    werte: [
      { id: 'hund', symbol: '🐶', name: 'Hund', akk: 'einen Hund', kein: 'keinen Hund', dat: 'dem Hund' },
      { id: 'katze', symbol: '🐱', name: 'Katze', akk: 'eine Katze', kein: 'keine Katze', dat: 'der Katze' },
      { id: 'pferd', symbol: '🐴', name: 'Pferd', akk: 'ein Pferd', kein: 'kein Pferd', dat: 'dem Pferd' },
      { id: 'hase', symbol: '🐰', name: 'Hase', akk: 'einen Hasen', kein: 'keinen Hasen', dat: 'dem Hasen' },
    ],
    ja: (w) => `hat ${w.akk}`,
    nein: (w) => `hat ${w.kein}`,
    subjekt: (w) => `Das Kind mit ${w.dat}`,
  },
  hobby: {
    titel: 'Hobby',
    werte: [
      { id: 'fussball', symbol: '⚽', name: 'Fußball', tut: 'spielt Fußball', tutNicht: 'spielt nicht Fußball', rel: 'das Fußball spielt' },
      { id: 'malen', symbol: '🎨', name: 'Malen', tut: 'malt gern', tutNicht: 'malt nicht gern', rel: 'das gern malt' },
      { id: 'schwimmen', symbol: '🏊', name: 'Schwimmen', tut: 'geht schwimmen', tutNicht: 'geht nicht schwimmen', rel: 'das schwimmen geht' },
      { id: 'gitarre', symbol: '🎸', name: 'Gitarre', tut: 'spielt Gitarre', tutNicht: 'spielt nicht Gitarre', rel: 'das Gitarre spielt' },
    ],
    ja: (w) => w.tut,
    nein: (w) => w.tutNicht,
    subjekt: (w) => `Das Kind, ${w.rel},`,
  },
};

/** Alle Möglichkeiten, n Dinge zu verteilen (Permutationen). */
function permutationen(n) {
  if (n === 1) return [[0]];
  const ergebnis = [];
  for (const p of permutationen(n - 1)) {
    for (let i = 0; i <= p.length; i++) ergebnis.push([...p.slice(0, i), n - 1, ...p.slice(i)]);
  }
  return ergebnis;
}

/**
 * Baut ein Rätsel:
 *   { kinder: ['Lena', …], kategorien: [{ key, titel, werte }], loesung: { haus: [2,0,1], … }, hinweise: [{ text, pruefe }] }
 * loesung[key][kind] = Index des Werts.
 */
export function haeuserRaetsel(stufe = 1) {
  const n = stufe >= 3 ? 4 : 3;
  const keys = stufe === 1 ? ['haus', 'tier'] : ['haus', 'tier', 'hobby'];
  const kinder = mischen(NAMEN).slice(0, n);
  const kategorien = keys.map((key) => ({ key, titel: KATEGORIEN[key].titel, werte: mischen(KATEGORIEN[key].werte).slice(0, n) }));
  const loesung = Object.fromEntries(keys.map((k) => [k, mischen([...Array(n).keys()])]));

  // Alle wahren Hinweise sammeln
  const kandidaten = [];
  const wertVon = (key, kind) => loesung[key][kind];
  kategorien.forEach((kat, ki) => {
    const K = KATEGORIEN[kat.key];
    for (let kind = 0; kind < n; kind++) {
      for (let w = 0; w < n; w++) {
        const wert = kat.werte[w];
        if (wertVon(kat.key, kind) === w) {
          kandidaten.push({ art: 'ja', gewicht: 1, text: `${kinder[kind]} ${K.ja(wert)}.`, pruefe: (b) => b[kat.key][kind] === w });
        } else {
          kandidaten.push({ art: 'nein', gewicht: 2, text: `${kinder[kind]} ${K.nein(wert)}.`, pruefe: (b) => b[kat.key][kind] !== w });
        }
      }
    }
    // Verbindungen zwischen zwei Eigenschaften
    kategorien.forEach((kat2, kj) => {
      if (kj <= ki) return;
      const K2 = KATEGORIEN[kat2.key];
      for (let w = 0; w < n; w++) {
        for (let v = 0; v < n; v++) {
          const kindMitW = loesung[kat.key].indexOf(w);
          const passt = loesung[kat2.key][kindMitW] === v;
          const subjekt = Math.random() < 0.5;
          const [A, B, wa, wb, ka, kb] = subjekt ? [K, K2, kat.werte[w], kat2.werte[v], kat.key, kat2.key] : [K2, K, kat2.werte[v], kat.werte[w], kat2.key, kat.key];
          const ia = subjekt ? w : v, ib = subjekt ? v : w;
          const pruefe = passt
            ? (b) => b[kb][b[ka].indexOf(ia)] === ib
            : (b) => b[kb][b[ka].indexOf(ia)] !== ib;
          kandidaten.push({ art: passt ? 'verbunden' : 'verbunden-nein', gewicht: passt ? 3 : 2, text: `${A.subjekt(wa)} ${passt ? B.ja(wb) : B.nein(wb)}.`, pruefe });
        }
      }
    });
  });

  // Alle denkbaren Belegungen
  const perms = permutationen(n);
  let belegungen = [{}];
  for (const k of keys) belegungen = belegungen.flatMap((b) => perms.map((p) => ({ ...b, [k]: p })));
  const passend = (hinweise) => belegungen.filter((b) => hinweise.every((h) => h.pruefe(b)));

  // Hinweise nehmen, bis die Lösung eindeutig ist. Verbindungen und „nicht“ bevorzugt –
  // sonst wäre es zu einfach („Lena wohnt im roten Haus“ verrät gleich alles).
  const sortiert = kandidaten.map((h) => ({ h, k: h.gewicht * Math.random() })).sort((a, b) => b.k - a.k).map((x) => x.h);
  let hinweise = [];
  let rest = belegungen;
  for (const h of sortiert) {
    const neu = rest.filter((b) => h.pruefe(b));
    if (neu.length < rest.length) { hinweise.push(h); rest = neu; }
    if (rest.length === 1) break;
  }
  // Überflüssige Hinweise wieder streichen
  for (const h of [...hinweise]) {
    const ohne = hinweise.filter((x) => x !== h);
    if (passend(ohne).length === 1) hinweise = ohne;
  }
  return { stufe, kinder, kategorien, loesung, hinweise: mischen(hinweise).map((h) => h.text) };
}

// ============================================================
//  2. WER LÜGT?  (Wahrheit und Lüge – mit Widerspruchsbeweis)
// ============================================================

const GESCHICHTEN = [
  { was: 'Jemand hat den letzten Keks aus der Dose genascht.', tat: 'den Keks genascht', frage: 'Wer hat den Keks genascht?' },
  { was: 'Jemand hat den Ball in Nachbars Garten geschossen.', tat: 'den Ball rübergeschossen', frage: 'Wer hat den Ball rübergeschossen?' },
  { was: 'Jemand hat ein lustiges Gesicht an die Tafel gemalt.', tat: 'an die Tafel gemalt', frage: 'Wer hat an die Tafel gemalt?' },
  { was: 'Jemand hat die Blumenvase umgestoßen.', tat: 'die Vase umgestoßen', frage: 'Wer hat die Vase umgestoßen?' },
  { was: 'Jemand hat das Lieblingsbuch der Lehrerin versteckt.', tat: 'das Buch versteckt', frage: 'Wer hat das Buch versteckt?' },
];

/**
 * { geschichte, kinder, aussagen: [{ von, text }], regel: 'einer-luegt'|'einer-wahr', taeter, erklaerung: [ … ] }
 */
export function luegenRaetsel(stufe = 1) {
  const n = stufe >= 3 ? 4 : 3;
  const g = zufall(GESCHICHTEN);
  for (let versuch = 0; versuch < 500; versuch++) {
    const kinder = mischen(NAMEN).slice(0, n);
    const regel = stufe === 1 ? 'einer-luegt' : zufall(['einer-luegt', 'einer-wahr']);
    // Aussagen: jede ist eine Funktion „stimmt, wenn Täter = t?“
    const aussagen = kinder.map((name, i) => {
      const anderer = zufall([...Array(n).keys()].filter((j) => j !== i));
      const art = zufall(['ichNicht', 'ichNicht', 'xWar', 'xNicht', 'ichWar']);
      switch (art) {
        case 'ichNicht': return { von: i, text: 'Ich war es nicht.', stimmt: (t) => t !== i };
        case 'ichWar': return { von: i, text: 'Ich war es!', stimmt: (t) => t === i };
        case 'xWar': return { von: i, text: `${kinder[anderer]} war es.`, stimmt: (t) => t === anderer };
        default: return { von: i, text: `${kinder[anderer]} war es nicht.`, stimmt: (t) => t !== anderer };
      }
    });
    const wahreBei = (t) => aussagen.filter((a) => a.stimmt(t)).length;
    const passt = (t) => (regel === 'einer-luegt' ? wahreBei(t) === n - 1 : wahreBei(t) === 1);
    const moeglich = [...Array(n).keys()].filter(passt);
    if (moeglich.length !== 1) continue;
    // Nicht zu leicht: niemand soll einfach „Ich war es!“ rufen und damit alles verraten
    if (aussagen.filter((a) => a.text === 'Ich war es!').length > 1) continue;
    const taeter = moeglich[0];
    const erklaerung = [...Array(n).keys()].map((t) => {
      const wahr = aussagen.filter((a) => a.stimmt(t)).map((a) => kinder[a.von]);
      const luegner = aussagen.filter((a) => !a.stimmt(t)).map((a) => kinder[a.von]);
      const ok = t === taeter;
      return {
        taeter: kinder[t], ok,
        text: `Angenommen, ${kinder[t]} war es. Dann `
          + (luegner.length ? `${luegner.length === 1 ? 'lügt' : 'lügen'} ${aufzaehlen(luegner)}` : 'lügt niemand')
          + (wahr.length ? `${luegner.length ? ',' : ':'} ${aufzaehlen(wahr)} ${wahr.length === 1 ? 'sagt' : 'sagen'} die Wahrheit. ` : '. ')
          + (ok ? '✔ Das passt zur Regel!' : `✘ Das passt nicht zur Regel: ${regel === 'einer-luegt' ? `${luegner.length === 0 ? 'kein Lügner' : `${luegner.length} Lügner`} statt genau einem.` : `${wahr.length === 0 ? 'Niemand sagt' : `${wahr.length} sagen`} die Wahrheit statt genau einer.`}`),
      };
    });
    return {
      stufe, geschichte: g, kinder, regel, taeter,
      aussagen: aussagen.map(({ von, text }) => ({ von, text })),
      regelText: regel === 'einer-luegt' ? 'Genau ein Kind lügt, alle anderen sagen die Wahrheit.' : 'Nur ein einziges Kind sagt die Wahrheit, alle anderen lügen.',
      erklaerung,
    };
  }
  return luegenRaetsel(Math.max(1, stufe - 1));
}

function aufzaehlen(liste) {
  if (liste.length <= 1) return liste.join('');
  return `${liste.slice(0, -1).join(', ')} und ${liste[liste.length - 1]}`;
}

// ============================================================
//  3. LOGISCHE SCHLÜSSE  (Ja / Nein / Kann man nicht wissen)
//  Wichtig: Es zählt nur, was in den Sätzen steht – nicht, was in
//  echt stimmt. Deshalb kommen auch Drachen und Fantasie-Tiere vor.
// ============================================================

const GRUPPEN = [
  { pl: 'Drachen', sg: 'ein Drache', kein: 'Kein Drache', name: 'Fauchi' },
  { pl: 'Katzen von Frau Klein', sg: 'eine Katze von Frau Klein', kein: 'Keine Katze von Frau Klein', name: 'Minka' },
  { pl: 'Kinder der Klasse 3b', sg: 'ein Kind der Klasse 3b', kein: 'Kein Kind der Klasse 3b', name: 'Jonas' },
  { pl: 'Roboter in der Fabrik', sg: 'ein Roboter in der Fabrik', kein: 'Kein Roboter in der Fabrik', name: 'Robo-7' },
  { pl: 'Pinguine im Zoo', sg: 'ein Pinguin im Zoo', kein: 'Kein Pinguin im Zoo', name: 'Pingo' },
  { pl: 'Zauberer im Märchenwald', sg: 'ein Zauberer im Märchenwald', kein: 'Kein Zauberer im Märchenwald', name: 'Merlo' },
];
const EIGENSCHAFTEN = [
  { alle: 'können pfeifen', einer: 'kann pfeifen', nicht: 'kann nicht pfeifen', frage: 'Kann {N} pfeifen?' },
  { alle: 'tragen eine rote Mütze', einer: 'trägt eine rote Mütze', nicht: 'trägt keine rote Mütze', frage: 'Trägt {N} eine rote Mütze?' },
  { alle: 'mögen Erdbeereis', einer: 'mag Erdbeereis', nicht: 'mag kein Erdbeereis', frage: 'Mag {N} Erdbeereis?' },
  { alle: 'haben grüne Füße', einer: 'hat grüne Füße', nicht: 'hat keine grünen Füße', frage: 'Hat {N} grüne Füße?' },
  { alle: 'können rückwärts laufen', einer: 'kann rückwärts laufen', nicht: 'kann nicht rückwärts laufen', frage: 'Kann {N} rückwärts laufen?' },
];
const WENN = [
  { wenn: 'es regnet', dann: 'ist der Schulhof nass', nichtWenn: 'es regnet nicht', nichtDann: 'der Schulhof ist nicht nass', fWenn: 'Regnet es?', fDann: 'Ist der Schulhof nass?', ist: 'Es regnet.', istDann: 'Der Schulhof ist nass.' },
  { wenn: 'Tim Hausaufgaben hat', dann: 'trägt er seinen blauen Rucksack', nichtWenn: 'Tim hat keine Hausaufgaben', nichtDann: 'Tim trägt seinen blauen Rucksack nicht', fWenn: 'Hat Tim Hausaufgaben?', fDann: 'Trägt Tim seinen blauen Rucksack?', ist: 'Tim hat Hausaufgaben.', istDann: 'Tim trägt seinen blauen Rucksack.' },
  { wenn: 'die Ampel rot ist', dann: 'bleibt Oma stehen', nichtWenn: 'die Ampel ist nicht rot', nichtDann: 'Oma bleibt nicht stehen', fWenn: 'Ist die Ampel rot?', fDann: 'Bleibt Oma stehen?', ist: 'Die Ampel ist rot.', istDann: 'Oma bleibt stehen.' },
  { wenn: 'der Drache niest', dann: 'kommt Feuer aus seiner Nase', nichtWenn: 'der Drache niest nicht', nichtDann: 'aus seiner Nase kommt kein Feuer', fWenn: 'Hat der Drache geniest?', fDann: 'Kommt Feuer aus seiner Nase?', ist: 'Der Drache niest.', istDann: 'Aus seiner Nase kommt Feuer.' },
];
const FANTASIE = ['Zorks', 'Blibse', 'Wummel', 'Fliepen', 'Gnorke'];
const FARBEN = ['lila', 'gestreift', 'flauschig', 'kitzlig'];

export const ANTWORTEN = ['Ja', 'Nein', 'Kann man nicht wissen'];

const gross = (t) => t[0].toUpperCase() + t.slice(1);

/** { saetze: [..], frage, antwort: 'Ja'|'Nein'|'Kann man nicht wissen', erklaerung } */
export function schlussAufgabe(stufe = 1) {
  const formen = stufe === 1 ? ['alle-ja', 'kein-nein', 'wenn-ja', 'alle-ja']
    : stufe === 2 ? ['alle-ja', 'kein-nein', 'wenn-ja', 'alle-umkehr', 'alle-tollens', 'wenn-tollens']
      : ['alle-umkehr', 'alle-tollens', 'einige', 'wenn-umkehr', 'wenn-nicht', 'kette', 'kette-umkehr', 'wenn-tollens'];
  const form = zufall(formen);
  const G = zufall(GRUPPEN), E = zufall(EIGENSCHAFTEN), W = zufall(WENN);
  const N = G.name;
  const f = E.frage.replace('{N}', N);
  const [A, B] = mischen(FANTASIE).slice(0, 2);
  const C = zufall(FARBEN);
  switch (form) {
    case 'alle-ja': return { saetze: [`Alle ${G.pl} ${E.alle}.`, `${N} ist ${G.sg}.`], frage: f, antwort: 'Ja',
      erklaerung: `Wenn es für <b>alle</b> gilt, dann auch für ${N}.` };
    case 'kein-nein': return { saetze: [`${G.kein} ${E.einer}.`, `${N} ist ${G.sg}.`], frage: f, antwort: 'Nein',
      erklaerung: `Wenn es für <b>keinen</b> gilt, dann auch nicht für ${N}.` };
    case 'alle-umkehr': return { saetze: [`Alle ${G.pl} ${E.alle}.`, `${N} ${E.einer}.`], frage: `Ist ${N} ${G.sg}?`, antwort: 'Kann man nicht wissen',
      erklaerung: `Vorsicht, Falle! Auch andere könnten das. Nur weil ${N} es kann, muss ${N} nicht dazugehören.` };
    case 'alle-tollens': return { saetze: [`Alle ${G.pl} ${E.alle}.`, `${N} ${E.nicht}.`], frage: `Ist ${N} ${G.sg}?`, antwort: 'Nein',
      erklaerung: `Wäre ${N} ${G.sg}, dann müsste es auch für ${N} gelten. Tut es aber nicht – das wäre ein <b>Widerspruch</b>. Also: Nein.` };
    case 'einige': return { saetze: [`Einige ${G.pl} ${E.alle}.`, `${N} ist ${G.sg}.`], frage: f, antwort: 'Kann man nicht wissen',
      erklaerung: `„Einige“ heißt: nicht unbedingt alle. Ob ${N} dazugehört, steht nirgends.` };
    case 'wenn-ja': return { saetze: [`Wenn ${W.wenn}, dann ${W.dann}.`, W.ist], frage: W.fDann, antwort: 'Ja',
      erklaerung: 'Die Bedingung ist erfüllt – also passiert auch das Dann.' };
    case 'wenn-umkehr': return { saetze: [`Wenn ${W.wenn}, dann ${W.dann}.`, W.istDann], frage: W.fWenn, antwort: 'Kann man nicht wissen',
      erklaerung: 'Falle! Das Dann kann auch einen anderen Grund haben. Der Satz sagt nur, was passiert, <i>wenn</i> die Bedingung stimmt.' };
    case 'wenn-nicht': return { saetze: [`Wenn ${W.wenn}, dann ${W.dann}.`, `${gross(W.nichtWenn)}.`], frage: W.fDann, antwort: 'Kann man nicht wissen',
      erklaerung: 'Der Satz sagt nichts darüber, was passiert, wenn die Bedingung <i>nicht</i> stimmt.' };
    case 'wenn-tollens': return { saetze: [`Wenn ${W.wenn}, dann ${W.dann}.`, `${gross(W.nichtDann)}.`], frage: W.fWenn, antwort: 'Nein',
      erklaerung: 'Wäre die Bedingung erfüllt, müsste auch das Dann passieren. Ist es aber nicht – <b>Widerspruch</b>. Also: Nein.' };
    case 'kette': return { saetze: [`Alle ${A} sind ${B}.`, `Alle ${B} sind ${C}.`], frage: `Sind alle ${A} ${C}?`, antwort: 'Ja',
      erklaerung: `Jeder von den ${A} ist auch einer von den ${B} – und die sind alle ${C}. Eine Kette: ${A} → ${B} → ${C}.` };
    default: return { saetze: [`Alle ${A} sind ${B}.`, `Alle ${B} sind ${C}.`], frage: `Sind alle, die ${C} sind, ${A}?`, antwort: 'Kann man nicht wissen',
      erklaerung: `Die Kette geht nur in eine Richtung: ${A} → ${B} → ${C}. Es kann auch andere geben, die ${C} sind.` };
  }
}

// ============================================================
//  4. ZAHLENMAUERN
//  Jeder Stein ist die Summe der zwei Steine darunter.
// ============================================================

/** { reihen: [[…unten…], …, [oben]], versteckt: Set('r-i') } – r=0 ist die unterste Reihe. */
export function zahlenmauer(stufe = 1) {
  const hoehe = stufe === 1 ? 3 : 4;
  const max = stufe === 1 ? 10 : stufe === 2 ? 15 : 30;
  for (let versuch = 0; versuch < 200; versuch++) {
    const unten = Array.from({ length: hoehe }, () => zufallZahl(1, max));
    const reihen = [unten];
    while (reihen[reihen.length - 1].length > 1) {
      const r = reihen[reihen.length - 1];
      reihen.push(r.slice(1).map((x, i) => r[i] + x));
    }
    const alle = reihen.flatMap((r, ri) => r.map((_, i) => `${ri}-${i}`));
    // Stufe 1: nur oben/mittig verstecken (nur plus). Ab Stufe 2 auch unten (minus rechnen).
    const erlaubt = stufe === 1 ? alle.filter((k) => !k.startsWith('0-')) : alle;
    const ziel = stufe === 1 ? 3 : stufe === 2 ? 5 : 7;
    const versteckt = new Set();
    for (const k of mischen(erlaubt)) {
      if (versteckt.size >= ziel) break;
      versteckt.add(k);
      if (!loesbar(reihen, versteckt)) versteckt.delete(k);
    }
    if (stufe >= 2 && ![...versteckt].some((k) => k.startsWith('0-'))) continue; // soll auch Minus brauchen
    if (versteckt.size >= Math.min(ziel, alle.length - hoehe)) return { reihen, versteckt: [...versteckt] };
  }
  return zahlenmauer(1);
}

/** Lässt sich die Mauer Schritt für Schritt ausrechnen? */
function loesbar(reihen, versteckt) {
  const bekannt = new Set(reihen.flatMap((r, ri) => r.map((_, i) => `${ri}-${i}`)).filter((k) => !versteckt.has(k)));
  let weiter = true;
  while (weiter) {
    weiter = false;
    for (let ri = 1; ri < reihen.length; ri++) {
      for (let i = 0; i < reihen[ri].length; i++) {
        const dreier = [`${ri}-${i}`, `${ri - 1}-${i}`, `${ri - 1}-${i + 1}`];
        const fehlt = dreier.filter((k) => !bekannt.has(k));
        if (fehlt.length === 1) { bekannt.add(fehlt[0]); weiter = true; }
      }
    }
  }
  return reihen.every((r, ri) => r.every((_, i) => bekannt.has(`${ri}-${i}`)));
}

// ============================================================
//  5. ZAHLENFOLGEN  (als Aufgabe im Lernspiele-Format)
// ============================================================

export function zahlenfolge(stufe = 1) {
  const regeln = stufe === 1 ? ['plus', 'plus', 'minus']
    : stufe === 2 ? ['plus', 'minus', 'mal2', 'wechsel', 'wachsend']
      : ['mal2', 'wechsel', 'wachsend', 'quadrat', 'plusminus', 'mal3'];
  const regel = zufall(regeln);
  let folge = [], hilfe = '';
  if (regel === 'plus') {
    const d = stufe === 1 ? zufallZahl(2, 5) : zufallZahl(3, 12);
    let x = zufallZahl(0, 20);
    for (let i = 0; i < 6; i++) { folge.push(x); x += d; }
    hilfe = 'Tipp: Um wie viel wird es jedes Mal größer?';
  } else if (regel === 'minus') {
    const d = zufallZahl(2, stufe === 1 ? 5 : 11);
    let x = d * 6 + zufallZahl(0, 20);
    for (let i = 0; i < 6; i++) { folge.push(x); x -= d; }
    hilfe = 'Tipp: Um wie viel wird es jedes Mal kleiner?';
  } else if (regel === 'mal2' || regel === 'mal3') {
    const m = regel === 'mal2' ? 2 : 3;
    let x = zufallZahl(1, m === 2 ? 5 : 2);
    for (let i = 0; i < (m === 2 ? 6 : 5); i++) { folge.push(x); x *= m; }
    hilfe = `Tipp: Hier wird nicht plus gerechnet. Vergleiche: Wie oft passt die eine Zahl in die nächste?`;
  } else if (regel === 'wechsel') {
    const a = zufallZahl(2, 6), b = zufallZahl(1, 4);
    let x = zufallZahl(1, 10);
    for (let i = 0; i < 7; i++) { folge.push(x); x += i % 2 === 0 ? a : -b; }
    hilfe = `Tipp: Schau abwechselnd: einmal geht es hoch, einmal runter.`;
  } else if (regel === 'wachsend') {
    let x = zufallZahl(1, 10), d = zufallZahl(1, 3);
    for (let i = 0; i < 6; i++) { folge.push(x); x += d; d++; }
    hilfe = 'Tipp: Schreib dir die Abstände auf. Wie ändern sich die Abstände?';
  } else if (regel === 'quadrat') {
    const s = zufallZahl(1, 4);
    for (let i = s; i < s + 6; i++) folge.push(i * i);
    hilfe = 'Tipp: 1 · 1, 2 · 2, 3 · 3 … Erkennst du die Zahlen?';
  } else {
    const a = zufallZahl(5, 10), b = zufallZahl(2, 4);
    let x = zufallZahl(10, 20);
    for (let i = 0; i < 7; i++) { folge.push(x); x += i % 2 === 0 ? a : -b; }
    hilfe = 'Tipp: Abwechselnd plus und minus – aber nicht gleich viel.';
  }
  const antwort = folge.pop();
  const kandidaten = [antwort + 1, antwort - 1, antwort + 2, antwort + (folge[folge.length - 1] - folge[folge.length - 2]), antwort * 2].filter((z) => z >= 0 && z !== antwort);
  const optionen = mischen([antwort, ...mischen([...new Set(kandidaten)]).slice(0, 3)]).map(String);
  return { id: `folge-${folge.join(',')}`, frage: `${folge.join(', ')}, ?`, antwort: String(antwort), optionen, hilfe };
}
