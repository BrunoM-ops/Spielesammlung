// ============================================================
//  DOPPELKOPF – Regeln und Denken, ohne Anzeige
//  Grundlage sind die Turnierregeln des Deutschen Doppelkopf-Verbands (ohne Pflichtsolo).
//  Abweichungen wählt man im Fenster „Hausregeln“ (HAUSREGELN unten).
//
//  Karten: 0…51 wie überall, das zweite Exemplar hat +52.
//  Stand: { regeln, spieler: [{ h, punkte, tat }], start, runde, phase: 'vorbehalt' | 'spiel' | 'stich' | 'runde',
//           art: 'normal' | 'hochzeit' | ein Solo aus SOLI,
//           re: [wer gehört zu Re], offen: [true Re | false Kontra | null noch geheim],
//           alleine: Platz des Solospielers oder -1, hochzeit: null | { wer, klaerung },
//           schweine, super: Platz oder -1, stich: [{ p, k }], letzter: { wer, karten }, nr (gespielte Stiche),
//           gespielt: [Karten], fehlt: [[was jemand nicht mehr hat]], angespielt: [wie oft je Farbe],
//           versprochen: [hat Re gesagt, aber die Karte noch nicht gezeigt], augen, stiche: [je Platz], ereignisse, ansage: { re, kontra } (0…5), dran, schluss }
// ============================================================

import { mische, farbe, wert, karte } from '../deck.js';

export const SOLI = [
  ['damen', 'Damen-Solo'], ['buben', 'Buben-Solo'], ['fleischlos', 'Ohne Trumpf'], ['farbe0', 'Kreuz-Solo'], ['farbe1', 'Pik-Solo'], ['farbe2', 'Herz-Solo'], ['farbe3', 'Karo-Solo'],
  ['koenige', 'Königs-Solo'], ['damenbuben', 'Damen-Buben-Solo'],
];
/** Soli, bei denen nur Bilder Trumpf sind: Kartenwerte vom stärksten zum schwächsten */
const BILDER = { damen: [12], buben: [11], koenige: [13], damenbuben: [12, 11], fleischlos: [] };

export const HAUSREGELN = [
  { id: 'partner', name: 'Wer spielt zusammen?', text: 'Zwei gleiche Karten bestimmen, wer Partner ist. Das ist die Re-Partei.', standard: 'damen', wahl: [['damen', 'Die beiden Kreuz-Damen'], ['zehnen', 'Die beiden Herz 10']] },
  { id: 'schweinchen', name: 'Schweinchen (auch: Schweine)', text: 'Wer beide Karo-Asse (Füchse) hat, sagt „Schweinchen“. Sie sind dann stärker als die Herz 10. Superschweinchen (auch: Hyperschweinchen) sind beide Karo 9, sie schlagen sogar Schweinchen.', standard: 'nein', wahl: [['nein', 'Ohne'], ['ja', 'Schweinchen'], ['super', 'Mit Superschweinchen']] },
  { id: 'zweite', name: 'Zwei Herz 10 in einem Stich', text: 'Herz 10 heißt auch „Dulle“. Welche gewinnt, wenn beide im selben Stich liegen?', standard: false, wahl: [[false, 'Die erste'], [true, 'Die zweite']] },
  { id: 'neunen', name: 'Neunen', text: 'Ohne Neunen hat jeder 10 statt 12 Karten. Superschweinchen sind dann die beiden Karo 10.', standard: true, wahl: [[true, 'Mit Neunen'], [false, 'Ohne Neunen']] },
  { id: 'fuenf', name: 'Fünf Neunen auf der Hand', text: 'Hat jemand fünf oder mehr Neunen, wird bei manchen neu gegeben.', standard: false, wahl: [[false, 'Weiterspielen'], [true, 'Neu geben']] },
  { id: 'karlchen', name: 'Karlchen', text: 'Gewinnt ein Kreuz-Bube den letzten Stich, gibt das einen Extrapunkt.', standard: true, wahl: [[true, 'Zählt'], [false, 'Zählt nicht']] },
  { id: 'soli', name: 'Erlaubte Soli', text: 'Tippe an, was bei euch gespielt wird. Beim Solo spielt einer allein gegen alle drei. Ganz ohne Haken gibt es kein Solo.', standard: SOLI.slice(0, 7).map(([a]) => a), mehrere: true, wahl: SOLI },
  { id: 'soloVorn', name: 'Wer fängt beim Solo an?', text: 'Wer legt die erste Karte, wenn jemand ein Solo spielt?', standard: false, wahl: [[false, 'Wer ohnehin dran ist'], [true, 'Wer das Solo spielt']] },
  { id: 'spiele', name: 'Spiele pro Partie', text: 'So oft wird gegeben, dann steht der Sieger fest.', standard: 4, ohneUeblich: true, wahl: [[4, '4'], [8, '8'], [12, '12']] },
];
export const UEBLICH = Object.fromEntries(HAUSREGELN.map((h) => [h.id, h.standard]));

export const AUGEN = { 1: 11, 10: 10, 13: 4, 12: 3, 11: 2, 9: 0 };
export const augen = (k) => AUGEN[wert(k)];
const DAME = karte(0, 12), DULLE = karte(2, 10), FUCHS = karte(3, 1), KARL = karte(0, 11);
export const TRUMPF = 4;
export const schluessel = (regeln) => (regeln.partner === 'damen' ? DAME : DULLE);
export const soloName = (art) => SOLI.find(([a]) => a === art)?.[1];
/** Welche Soli sind nach den Hausregeln erlaubt? Ältere Spielstände kennen die Auswahl noch nicht. */
export const erlaubteSoli = (regeln) => SOLI.filter(([a]) => (regeln.soli ?? UEBLICH.soli).includes(a));
export const istSolo = (art) => art !== 'normal' && art !== 'hochzeit';

/** Für jede Karte: Farbe zum Bedienen (0…3 oder TRUMPF) und Stärke. Hängt vom Spiel ab. */
const tafeln = new Map();
export function tafel(st) {
  const schwein = st.schweine >= 0, sau = st.super >= 0, name = `${st.art}|${schwein}|${sau}|${st.regeln.neunen}`;
  let t = tafeln.get(name);
  if (t) return t;
  const typ = [], rang = [];
  const trumpffarbe = st.art.startsWith('farbe') ? Number(st.art[5]) : istSolo(st.art) ? -1 : 3;
  const bilder = trumpffarbe >= 0 ? [12, 11] : BILDER[st.art];
  for (let k = 0; k < 52; k++) {
    const f = farbe(k), w = wert(k);
    let r = { 1: 5, 10: 4, 13: 3, 12: 2, 11: 1, 9: 0 }[w] ?? 0, t2 = f;
    if (bilder.includes(w)) { t2 = TRUMPF; r = (w === 11 ? 23 : 33) - f; } else if (k === DULLE && trumpffarbe >= 0) { t2 = TRUMPF; r = 40; } else if (f === trumpffarbe) { t2 = TRUMPF; r += 10; }
    if (schwein && k === FUCHS) r = 50;
    if (sau && k === karte(3, st.regeln.neunen ? 9 : 10)) r = 60;
    typ[k] = typ[k + 52] = t2;
    rang[k] = rang[k + 52] = r;
  }
  tafeln.set(name, t = { typ, rang });
  return t;
}

/** Schlägt Karte b die bisher beste Karte a? */
function schlaegt(st, t, b, a) {
  if (t.typ[b] === t.typ[a]) return t.rang[b] > t.rang[a] || (st.regeln.zweite && t.typ[a] === TRUMPF && b % 52 === DULLE && a % 52 === DULLE);
  return t.typ[b] === TRUMPF;
}
export function fuehrt(st) {
  const t = tafel(st);
  let beste = st.stich[0];
  for (const x of st.stich) if (x !== beste && schlaegt(st, t, x.k, beste.k)) beste = x;
  return beste;
}
/** Welche Karten der Hand dürfen gelegt werden? */
export function erlaubt(st, h) {
  if (!st.stich.length) return [...h];
  const { typ } = tafel(st), muss = typ[st.stich[0].k], passend = h.filter((k) => typ[k] === muss);
  return passend.length ? passend : [...h];
}

// ============================================================
//  ABLAUF
// ============================================================
export const neuePartie = (regeln = UEBLICH) => ({
  regeln: { ...regeln }, spieler: [0, 1, 2, 3].map(() => ({ h: [], punkte: 0, tat: '' })), start: Math.floor(Math.random() * 4), runde: 0,
});
export function teileAus(st) {
  const karten = Array.from({ length: 104 }, (_, i) => i).filter((k) => wert(k) >= (st.regeln.neunen ? 9 : 10) || wert(k) === 1);
  st.neuGegeben = 0;
  for (;;) {
    const deck = mische(karten), n = karten.length / 4;
    st.spieler.forEach((s, i) => { s.h = deck.slice(i * n, (i + 1) * n); s.tat = ''; });
    if (!st.regeln.fuenf || !st.spieler.some((s) => s.h.filter((k) => wert(k) === 9).length >= 5)) break;
    st.neuGegeben++;
  }
  Object.assign(st, {
    phase: 'vorbehalt', art: 'normal', alleine: -1, hochzeit: null, schweine: -1, super: -1, stich: [], letzter: null, nr: 0, gespielt: [],
    re: st.spieler.map(() => false), offen: st.spieler.map(() => null), fehlt: st.spieler.map(() => []), angespielt: [0, 0, 0, 0],
    augen: [0, 0, 0, 0], stiche: [0, 0, 0, 0], ereignisse: [], ansage: { re: 0, kontra: 0 }, versprochen: [false, false, false, false], dran: st.start, schluss: null,
  });
  st.runde++;
}
const hatBeide = (h, k) => h.includes(k) && h.includes(k + 52);
export const hatHochzeit = (st, p) => hatBeide(st.spieler[p].h, schluessel(st.regeln));

/** wuensche[p]: 'normal' | 'hochzeit' | ein Solo. Solo geht vor Hochzeit, sonst zählt die Reihenfolge ab dem ersten Spieler. */
export function beginne(st, wuensche) {
  const reihe = [0, 1, 2, 3].map((i) => (st.start + i) % 4);
  const solo = reihe.find((p) => istSolo(wuensche[p])), s = schluessel(st.regeln);
  st.phase = 'spiel';
  if (solo !== undefined) {
    st.art = wuensche[solo];
    st.alleine = solo;
    st.re = st.re.map((_, i) => i === solo);
    st.offen = [...st.re];
    if (st.regeln.soloVorn) st.dran = solo;
    return;
  }
  st.re = st.spieler.map((x) => x.h.includes(s) || x.h.includes(s + 52));
  const paar = reihe.find((p) => hatHochzeit(st, p));
  if (paar !== undefined) {
    if (wuensche[paar] === 'hochzeit') {
      st.art = 'hochzeit';
      st.hochzeit = { wer: paar, klaerung: 0 };
      st.offen[paar] = true;
    } else st.alleine = paar;            // stille Hochzeit: niemand erfährt es
  }
  if (st.regeln.schweinchen !== 'nein') {
    st.schweine = st.spieler.findIndex((x) => hatBeide(x.h, FUCHS));
    if (st.schweine >= 0 && st.regeln.schweinchen === 'super') st.super = st.spieler.findIndex((x) => hatBeide(x.h, karte(3, st.regeln.neunen ? 9 : 10)));
  }
}

export function lege(st, k) {
  const p = st.dran, t = tafel(st), h = st.spieler[p].h;
  h.splice(h.indexOf(k), 1);
  if (!st.stich.length) { if (t.typ[k] < TRUMPF) st.angespielt[t.typ[k]]++; } else {
    const muss = t.typ[st.stich[0].k];
    if (t.typ[k] !== muss && !st.fehlt[p].includes(muss)) st.fehlt[p].push(muss);
  }
  st.stich.push({ p, k });
  st.gespielt.push(k);
  if (st.art === 'normal' && k % 52 === schluessel(st.regeln)) {
    st.offen[p] = true;
    st.versprochen[p] = false;
    const s = schluessel(st.regeln);
    // Beide Karten liegen offen: Jetzt weiß jeder, wer zusammengehört
    if (st.gespielt.includes(s) && st.gespielt.includes(s + 52)) st.offen = st.offen.map((x) => x === true);
  }
  if (st.stich.length < 4) st.dran = (p + 1) % 4; else st.phase = 'stich';
}

/** Fertigen Stich an den Gewinner geben. */
export function raeume(st) {
  const { p: wer, k: beste } = fuehrt(st), karten = st.stich.map((x) => x.k), wertStich = karten.reduce((s, k) => s + augen(k), 0);
  st.augen[wer] += wertStich;
  st.stiche[wer]++;
  st.nr++;
  if (wertStich >= 40) st.ereignisse.push({ art: 'doppelkopf', wer });
  if (st.schweine < 0) for (const x of st.stich) if (x.k % 52 === FUCHS && x.p !== wer) st.ereignisse.push({ art: 'fuchs', wer, von: x.p });
  const letzter = !st.spieler[wer].h.length;
  if (letzter && beste % 52 === KARL && st.regeln.karlchen) st.ereignisse.push({ art: 'karlchen', wer });
  if (st.hochzeit && !st.hochzeit.klaerung) {
    if (wer !== st.hochzeit.wer) st.re[wer] = true; else if (st.nr === 3) st.alleine = wer;
    if (wer !== st.hochzeit.wer || st.nr === 3) { st.hochzeit.klaerung = st.nr; st.offen = [...st.re]; }
  }
  st.letzter = { wer, karten, augen: wertStich };
  st.stich = [];
  st.dran = wer;
  st.phase = 'spiel';
  if (letzter) {
    st.phase = 'runde';
    st.schluss = rechneAb(st);
    st.offen = [...st.re];
    st.schluss.dazu.forEach((d, i) => { st.spieler[i].punkte += d; });
    st.start = (st.start + 1) % 4;
  }
}

// ---------- Ansagen ----------
export const ANSAGEN = ['', '', 'Keine 90', 'Keine 60', 'Keine 30', 'Schwarz'];
const ZIEL = [0, 0, 90, 60, 30, 0];
export const ansageName = (stufe, re) => (stufe === 1 ? (re ? 'Re' : 'Kontra') : ANSAGEN[stufe]);
/** Nächste mögliche Ansage (1…5) des Spielers p mit n Handkarten, sonst 0 */
export function naechsteAnsage(st, p, n) {
  if (st.phase !== 'spiel' || (st.hochzeit && !st.hochzeit.klaerung)) return 0;
  const ich = st.re[p] ? 're' : 'kontra', andere = st.re[p] ? 'kontra' : 're', stufe = st.ansage[ich] + 1;
  if (stufe > 5) return 0;
  const weg = (st.regeln.neunen ? 0 : 2) + (st.hochzeit ? st.hochzeit.klaerung - 1 : 0);
  let mindestens = 12 - stufe - weg;
  // Auf eine Ansage der anderen darf man noch eine Karte später antworten
  if (stufe === 1 && st.ansage[andere]) mindestens = Math.min(mindestens, 12 - st.ansage[andere] - weg - 1);
  return n >= mindestens ? stufe : 0;
}
export function sageAn(st, p) {
  const ich = st.re[p] ? 're' : 'kontra';
  st.ansage[ich]++;
  if (st.art === 'normal' && st.re[p] && st.offen[p] === null) st.versprochen[p] = true;
  st.offen[p] = st.re[p];
  return ansageName(st.ansage[ich], st.re[p]);
}

// ---------- Abrechnung ----------
export function rechneAb(st) {
  const A = { re: 0, kontra: 0 }, S = { re: 0, kontra: 0 }, partei = (p) => (st.re[p] ? 're' : 'kontra');
  st.augen.forEach((a, p) => { A[partei(p)] += a; S[partei(p)] += st.stiche[p]; });
  const { re, kontra } = st.ansage, solo = st.alleine >= 0;
  // Absage geschafft? Bei „Schwarz“ darf der Gegner keinen Stich haben.
  const unter = (gegner, stufe) => (stufe === 5 ? S[gegner] === 0 : A[gegner] < ZIEL[stufe]);
  let siegRe, siegKontra;
  if (re >= 2) siegRe = unter('kontra', re); else siegRe = kontra >= 2 ? !unter('re', kontra) : A.re >= (kontra && !re ? 120 : 121);
  if (kontra >= 2) siegKontra = unter('re', kontra); else siegKontra = re >= 2 ? !unter('kontra', re) : !siegRe;
  const sieger = siegRe ? 're' : siegKontra ? 'kontra' : null, posten = [];
  if (sieger) {
    const verlierer = sieger === 're' ? 'kontra' : 're', ab = st.ansage[verlierer];
    posten.push(['Gewonnen', 1]);
    [90, 60, 30].forEach((z) => { if (A[verlierer] < z) posten.push([`Unter ${z}`, 1]); });
    if (!S[verlierer]) posten.push(['Schwarz', 1]);
    if (re) posten.push(['Re angesagt', 2]);
    if (kontra) posten.push(['Kontra angesagt', 2]);
    for (const n of [re, kontra]) for (let i = 2; i <= n; i++) posten.push([`${ANSAGEN[i]} angesagt`, 1]);
    // Der Gegner hat sich zu viel vorgenommen und ist deutlich gescheitert
    for (let i = 2; i <= ab; i++) if (A[sieger] >= [0, 0, 120, 90, 60, 30][i]) posten.push([`Trotz „${ANSAGEN[i]}“`, 1]);
    if (!solo && sieger === 'kontra') posten.push(['Gegen die Alten', 1]);
  }
  let wertRe = posten.reduce((s, [, n]) => s + n, 0) * (sieger === 'kontra' ? -1 : 1);
  const extra = [];
  if (!solo) {
    for (const e of st.ereignisse) {
      if (e.art === 'fuchs' && st.re[e.wer] === st.re[e.von]) continue;
      extra.push([{ doppelkopf: 'Doppelkopf', fuchs: 'Fuchs gefangen', karlchen: 'Karlchen' }[e.art], partei(e.wer)]);
      wertRe += st.re[e.wer] ? 1 : -1;
    }
  }
  const dazu = st.re.map((r) => (solo ? (r ? 3 : -1) : r ? 1 : -1) * wertRe);
  return { sieger, augen: A, posten, extra, wert: wertRe, dazu, solo };
}

// ============================================================
//  SICHT – nur das, was ein Mensch auf Platz p wissen kann
// ============================================================
export function sichtVon(st, p) {
  const { regeln, art, stich, gespielt, fehlt, angespielt, offen, augen: a, stiche, ansage, schweine, super: sau, ereignisse, versprochen, nr, start, dran, phase, hochzeit } = st;
  return JSON.parse(JSON.stringify({
    ich: p, h: st.spieler[p].h, anzahl: st.spieler.map((s) => s.h.length), binRe: st.re[p], bekannt: offen,
    // Ein offenes Solo kennt jeder, eine stille Hochzeit nur, wer sie hat
    alleine: istSolo(art) || hochzeit?.klaerung || st.alleine === p ? st.alleine : -1,
    regeln, art, stich, gespielt, fehlt, angespielt, augen: a, stiche, ansage, schweine, super: sau, ereignisse, versprochen, nr, start, dran, phase, hochzeit,
  }));
}

// ============================================================
//  DENKEN – bekommt nur die Sicht
// ============================================================
const alleKarten = (regeln) => Array.from({ length: 104 }, (_, i) => i).filter((k) => wert(k) >= (regeln.neunen ? 9 : 10) || wert(k) === 1);

/** Schnelle Faustregel für Platz p. Sieht im Stand z nur p's Hand und was offen ist. */
function faustregel(z, p) {
  const t = tafel(z), h = z.spieler[p].h, darf = erlaubt(z, h);
  if (darf.length === 1) return darf[0];
  const ich = z.re[p], wissen = z.offen;
  const freund = (q) => (q === p ? 1 : wissen[q] === null ? (z.hochzeit && ich && !z.hochzeit.klaerung ? 0 : -0.25) : wissen[q] === ich ? 1 : -1);
  // Welche Karten sind für p noch nicht aufgetaucht?
  const weg = new Uint8Array(104);
  for (const k of z.gespielt) weg[k] = 1;
  for (const k of h) weg[k] = 1;
  const offen = [0, 0, 0, 0, 0], unbekannt = z.karten;
  for (const k of unbekannt) if (!weg[k]) offen[t.typ[k]]++;
  let gegner = 0;
  for (let i = z.stich.length + 1; i < 4; i++) { const q = (p + i - z.stich.length) % 4; if (freund(q) < 1) gegner++; }
  /** Wie wahrscheinlich hält die Karte gegen die, die noch kommen? */
  const haelt = (k) => {
    if (!gegner) return 1;
    const typ = t.typ[k];
    let hoeher = 0;
    for (const x of unbekannt) if (!weg[x] && t.typ[x] === typ && t.rang[x] > t.rang[k]) hoeher++;
    let ok = Math.exp(-hoeher * gegner * 0.09);
    if (typ !== TRUMPF && offen[TRUMPF]) ok *= Math.max(0.1, 1 - gegner * (0.1 + 0.2 * Math.max(0, z.angespielt[typ] - (z.stich.length ? 1 : 0))) - (offen[typ] < 3 ? 0.4 : 0));
    return ok;
  };
  const teuer = (k) => (t.typ[k] === TRUMPF ? (t.rang[k] >= 40 ? 12 : t.rang[k] === 33 ? 8 : t.rang[k] >= 30 ? 5.5 : t.rang[k] >= 20 ? 2.5 : 1) : t.rang[k] === 5 ? 3 : 0);
  let liegt = 0;
  for (const x of z.stich) liegt += augen(x.k);
  const vorn = z.stich.length ? fuehrt(z) : null, vornHaelt = vorn ? haelt(vorn.k) : 0, vornFreund = vorn ? freund(vorn.p) : 0;
  let beste = darf[0], wertung = -Infinity;
  for (const k of darf) {
    const a = augen(k), topf = liegt + a + (3 - z.stich.length) * 3.5;
    let w = -teuer(k);
    if (!vorn || schlaegt(z, t, k, vorn.k)) {
      const s = haelt(k);
      w += (2 * s - 1) * topf;
      if (vornFreund === 1) w -= (2 * vornHaelt - 1) * topf - a * 0.2;      // dem Partner nichts wegstechen
      if (k % 52 === FUCHS && z.schweine < 0) w += s * 6 - (1 - s) * 5;
    } else {
      w += vornFreund * (2 * vornHaelt - 1) * a * 1.1 - (vornFreund < 1 ? a * 0.3 : 0);
      if (k % 52 === FUCHS && z.schweine < 0) w += vornFreund > 0 ? 3 * vornHaelt : -5;
    }
    if (w > wertung) { wertung = w; beste = k; }
  }
  return beste;
}

const wuerfel = (n) => Math.floor(Math.random() * n);
/** Einen möglichen Tisch erfinden, der zu allem passt, was man gesehen hat. */
function erfinde(s) {
  const bekannt = new Set([...s.gespielt, ...s.h]), t = tafel(s), key = schluessel(s.regeln);
  const rest = alleKarten(s.regeln).filter((k) => !bekannt.has(k));
  const schwein = [FUCHS, FUCHS + 52], sau = [karte(3, s.regeln.neunen ? 9 : 10), karte(3, s.regeln.neunen ? 9 : 10) + 52];
  const geheim = s.art === 'normal', keyOffen = rest.filter((k) => k % 52 === key);
  for (let versuch = 0; ; versuch++) {
    const streng = versuch < 25, haende = [[], [], [], []], platz = s.anzahl.map((n, i) => (i === s.ich ? 0 : n));
    haende[s.ich] = [...s.h];
    const darf = (q, k) => platz[q] > haende[q].length && (!streng || (!s.fehlt[q].includes(t.typ[k])
      && (s.schweine < 0 || !schwein.includes(k) || q === s.schweine) && (s.super < 0 || !sau.includes(k) || q === s.super)
      && (s.hochzeit === null || k % 52 !== key || q === s.hochzeit.wer)
      && !(geheim && k % 52 === key && s.bekannt[q] === false)));
    // Schwer unterzubringende Karten zuerst
    const reihe = rest.map((k) => [k, [1, 2, 3].filter((i) => darf((s.ich + i) % 4, k)).length + Math.random()]).sort((a, b) => a[1] - b[1]);
    let ok = true;
    // Wer Re gesagt hat, ohne seine Karte zu zeigen, muss eine haben
    if (geheim && streng) for (const k of keyOffen) {
      const q = s.versprochen.findIndex((v, i) => v && i !== s.ich && !haende[i].some((x) => x % 52 === key));
      if (q >= 0 && darf(q, k)) haende[q].push(k);
    }
    for (const [k] of reihe) {
      if (haende.some((h) => h.includes(k))) continue;
      const wer = [0, 1, 2, 3].filter((q) => q !== s.ich && darf(q, k));
      if (!wer.length) { ok = false; break; }
      let n = wuerfel(wer.reduce((x, q) => x + platz[q] - haende[q].length, 0)), q = wer[0];
      for (q of wer) { n -= platz[q] - haende[q].length; if (n < 0) break; }
      haende[q].push(k);
    }
    // Beide Schlüsselkarten auf einer Hand hätte fast jeder als Hochzeit angesagt
    if (ok && geheim && streng && haende.some((h, i) => i !== s.ich && hatBeide(h, key))) ok = false;
    if (!ok) continue;
    const spieler = haende.map((h) => ({ h, punkte: 0 }));
    let re, alleine = s.alleine;
    if (geheim) re = haende.map((h, i) => s.bekannt[i] === true || h.some((k) => k % 52 === key));
    else re = s.bekannt.map((b, i) => (i === s.ich ? s.binRe : b === true));
    if (geheim && re.filter(Boolean).length === 1) alleine = re.indexOf(true);
    return {
      regeln: s.regeln, art: s.art, spieler, re, alleine, offen: [...s.bekannt], stich: s.stich.map((x) => ({ ...x })), gespielt: [...s.gespielt], karten: alleKarten(s.regeln),
      fehlt: s.fehlt.map((f) => [...f]), angespielt: [...s.angespielt], augen: [...s.augen], stiche: [...s.stiche], ansage: { ...s.ansage }, ereignisse: [...s.ereignisse],
      schweine: s.schweine, super: s.super, versprochen: [...s.versprochen], nr: s.nr, start: s.start, dran: s.ich, phase: 'spiel', hochzeit: s.hochzeit && { ...s.hochzeit },
    };
  }
}
const kopie = (z) => ({
  ...z, versprochen: [...z.versprochen], spieler: z.spieler.map((s) => ({ h: [...s.h], punkte: 0 })), re: [...z.re], offen: [...z.offen], stich: [...z.stich], gespielt: [...z.gespielt], fehlt: z.fehlt.map((f) => [...f]),
  angespielt: [...z.angespielt], augen: [...z.augen], stiche: [...z.stiche], ereignisse: [...z.ereignisse], hochzeit: z.hochzeit && { ...z.hochzeit },
});
function spieleZuEnde(z) {
  for (;;) {
    if (z.phase === 'stich') raeume(z);
    if (z.phase === 'runde') return z.schluss;
    lege(z, faustregel(z, z.dran));
  }
}
const nutzen = (e, z, p) => e.dazu[p] + 0.015 * (z.re[p] ? e.augen.re : e.augen.kontra);

function vorausdenken(s, anzahl) {
  const darf = erlaubt(s, s.h).filter((k, i, a) => a.findIndex((x) => x % 52 === k % 52) === i);   // gleiche Karten nur einmal prüfen
  if (darf.length === 1) return darf[0];
  const gut = darf.map(() => 0);
  for (let n = 0; n < anzahl; n++) {
    const tisch = erfinde(s);
    darf.forEach((k, i) => { const z = kopie(tisch); lege(z, k); gut[i] += nutzen(spieleZuEnde(z), z, s.ich); });
  }
  return darf[gut.indexOf(Math.max(...gut))];
}

/** Welche Karte? */
export function denke(sicht, stufe) {
  const darf = erlaubt(sicht, sicht.h);
  if (darf.length === 1) return darf[0];
  if (stufe === 1 && Math.random() < 0.35) return darf[wuerfel(darf.length)];
  if (stufe < 3) return faustregel(alsTisch(sicht), sicht.ich);
  return vorausdenken(sicht, 28);
}
/** Die Sicht in die Form eines Stands bringen: fremde Hände bleiben leer. */
function alsTisch(s) {
  return { ...s, karten: alleKarten(s.regeln), offen: s.bekannt, spieler: s.anzahl.map((_, i) => ({ h: i === s.ich ? s.h : [] })), re: s.anzahl.map((_, i) => (i === s.ich ? s.binRe : s.bekannt[i] === true)) };
}

/** Lohnt sich eine Ansage? stufe 1 sagt nie an. */
export function willAnsagen(sicht, stufe, ansage) {
  if (stufe === 1 || !ansage) return false;
  const anzahl = 40;
  let gut = 0;
  for (let n = 0; n < anzahl; n++) {
    const z = erfinde(sicht), e = spieleZuEnde(z), re = z.re[sicht.ich];
    const gegner = re ? e.augen.kontra : e.augen.re;
    if (ansage === 1 ? gegner < 115 : ansage === 5 ? gegner === 0 : gegner < ZIEL[ansage] - 6) gut++;
  }
  return gut / anzahl >= (stufe === 3 ? 0.8 : 0.9);
}

/** Vor dem ersten Stich: normal, Hochzeit oder ein Solo? */
export function wuensche(st, p, stufe) {
  const normal = hatHochzeit(st, p) ? 'hochzeit' : 'normal';
  if (stufe === 1) return normal;
  const s = sichtVon(st, p), h = st.spieler[p].h;
  const probe = (art) => {
    let summe = 0;
    const solo = istSolo(art), re = solo || h.some((k) => k % 52 === schluessel(st.regeln));
    const x = { ...s, art, alleine: solo ? p : -1, binRe: re, phase: 'spiel', dran: st.start, bekannt: solo ? s.bekannt.map((_, i) => i === p) : art === 'hochzeit' ? s.bekannt.map((_, i) => (i === p ? true : null)) : s.bekannt, hochzeit: art === 'hochzeit' ? { wer: p, klaerung: 0 } : null };
    for (let n = 0; n < 30; n++) { const z = erfinde(x); z.dran = solo && st.regeln.soloVorn ? p : st.start; summe += nutzen(spieleZuEnde(z), z, p); }
    return summe / 30;
  };
  // Nur Soli ansehen, bei denen das Blatt danach aussieht
  const zaehl = (f) => h.filter(f).length, asse = zaehl((k) => wert(k) === 1);
  const moeglich = erlaubteSoli(st.regeln).map(([a]) => a).filter((a) => (a === 'koenige' ? zaehl((k) => wert(k) === 13) >= 4 : a === 'damenbuben' ? zaehl((k) => wert(k) === 12 || wert(k) === 11) >= 7 : a === 'damen' ? zaehl((k) => wert(k) === 12) >= 3 : a === 'buben' ? zaehl((k) => wert(k) === 11) >= 3 : a === 'fleischlos' ? asse >= 4 : h.filter((k) => tafel({ ...s, art: a }).typ[k] === TRUMPF).length >= 9));
  if (!moeglich.length) return normal;
  const basis = probe(normal);
  let beste = normal, w = basis + (stufe === 3 ? 1.5 : 3);
  for (const a of moeglich) { const x = probe(a); if (x > w && x > 1) { w = x; beste = a; } }
  return beste;
}
