// ============================================================
//  POKER (Texas Hold’em) – Regeln und Denken, ohne Anzeige
//  Gespielt wird nur um Spielpunkte („Chips“). Alle Beträge sind Vielfache von 10.
//
//  Stand: { regeln, spieler: [{ h, chips, setzt, topf, passt, raus, tat, platz? }], geber, runde, strasse (0 vor den Tischkarten … 3 fünf Karten),
//           tisch: [Karten], deck, phase: 'spiel' | 'karten' | 'runde', dran, hoch, mindest,
//           offen: [wer noch handeln muss], gehandelt: [wer seit der letzten vollen Erhöhung dran war],
//           druck: [wie stark jemand diese Runde gesetzt hat], erhoeht (Zahl der Erhöhungen auf dieser Straße), schluss }
//    setzt = Einsatz auf dieser Straße, topf = Einsatz in der ganzen Runde
// ============================================================

import { mische, neuesDeck, wert, farbe } from '../deck.js';

export const HAUSREGELN = [
  { id: 'ende', name: 'Wie lange dauert eine Partie?', text: 'Entweder spielt ihr, bis einer alle Chips hat, oder nach einer festen Zahl von Runden gewinnt, wer am meisten hat.', standard: 'alle', ohneUeblich: true, wahl: [['alle', 'Bis einer alles hat'], [10, '10 Runden'], [20, '20 Runden']] },
  { id: 'steigt', name: 'Grundeinsätze', text: 'Zwei Spieler müssen in jeder Runde etwas setzen („Blinds“). Steigen sie, geht die Partie schneller zu Ende.', standard: 6, wahl: [[6, 'Steigen alle 6 Runden'], [3, 'Steigen alle 3 Runden'], [0, 'Bleiben gleich']] },
  { id: 'chips', name: 'Chips am Anfang', text: 'Mit mehr Chips dauert eine Partie länger.', standard: 1000, wahl: [[500, '500'], [1000, '1.000'], [2000, '2.000']] },
];
export const UEBLICH = Object.fromEntries(HAUSREGELN.map((h) => [h.id, h.standard]));

// ============================================================
//  BLÄTTER VERGLEICHEN
// ============================================================
export const BLAETTER = ['Höchste Karte', 'Ein Paar', 'Zwei Paare', 'Drilling', 'Straße', 'Flush', 'Full House', 'Vierling', 'Straight Flush', 'Royal Flush'];
const hoehe = (k) => (wert(k) === 1 ? 14 : wert(k));
/** Höchste Karte einer Straße in einer Menge von Höhen (als Bits), sonst 0. Das Ass darf auch unten liegen. */
function strasse(bits) {
  if (bits & (1 << 14)) bits |= 2;
  for (let o = 14; o >= 5; o--) if (((bits >> (o - 4)) & 31) === 31) return o;
  return 0;
}
/** Stärke des besten Blatts aus 2 bis 7 Karten als Zahl. Größer ist besser, gleich ist unentschieden. */
export function staerke(karten) {
  const anzahl = new Uint8Array(15), farben = [0, 0, 0, 0], menge = [0, 0, 0, 0];
  let alle = 0;
  for (const k of karten) { const x = hoehe(k), f = farbe(k); anzahl[x]++; farben[f] |= 1 << x; menge[f]++; alle |= 1 << x; }
  const zahl = (art, werte) => { let n = art; for (let i = 0; i < 5; i++) n = n * 15 + (werte[i] ?? 0); return n; };
  const f = menge.findIndex((n) => n >= 5);
  if (f >= 0) { const o = strasse(farben[f]); if (o) return zahl(o === 14 ? 9 : 8, [o]); }
  const vier = [], drei = [], zwei = [], einzeln = [];
  for (let x = 14; x >= 2; x--) if (anzahl[x]) { (anzahl[x] === 4 ? vier : anzahl[x] === 3 ? drei : anzahl[x] === 2 ? zwei : einzeln).push(x); }
  const rest = (weg, n) => { const r = []; for (let x = 14; x >= 2 && r.length < n; x--) if (anzahl[x] && !weg.includes(x)) r.push(x); return r; };
  if (vier.length) return zahl(7, [vier[0], ...rest([vier[0]], 1)]);
  if (drei.length && (drei.length > 1 || zwei.length)) return zahl(6, [drei[0], Math.max(drei[1] ?? 0, zwei[0] ?? 0)]);
  if (f >= 0) { const w = []; for (let x = 14; x >= 2 && w.length < 5; x--) if (farben[f] & (1 << x)) w.push(x); return zahl(5, w); }
  const o = strasse(alle);
  if (o) return zahl(4, [o]);
  if (drei.length) return zahl(3, [drei[0], ...rest([drei[0]], 2)]);
  if (zwei.length > 1) return zahl(2, [zwei[0], zwei[1], ...rest(zwei.slice(0, 2), 1)]);
  if (zwei.length) return zahl(1, [zwei[0], ...rest([zwei[0]], 3)]);
  return zahl(0, einzeln.slice(0, 5));
}
export const art = (s) => Math.floor(s / 15 ** 5);
/** Die Karten, die zum besten Blatt gehören (höchstens fünf). */
export function besteFuenf(karten) {
  if (karten.length <= 5) return [...karten];
  const ziel = staerke(karten);
  for (let i = 0; i < karten.length; i++) {
    const weniger = karten.filter((_, j) => j !== i);
    if (staerke(weniger) === ziel) return besteFuenf(weniger);
  }
  return [...karten];
}
const MEHR = { 2: 'Zweien', 3: 'Dreien', 4: 'Vieren', 5: 'Fünfen', 6: 'Sechsen', 7: 'Siebenen', 8: 'Achten', 9: 'Neunen', 10: 'Zehnen', 11: 'Buben', 12: 'Damen', 13: 'Könige', 14: 'Asse' };
const EINE = { 11: 'Bube', 12: 'Dame', 13: 'König', 14: 'Ass' };
/** „Zwei Paare: Könige und Neunen“ */
export function blattName(karten) {
  const s = staerke(karten), a = art(s), [x, y] = [Math.floor(s / 15 ** 4) % 15, Math.floor(s / 15 ** 3) % 15], eine = (n) => EINE[n] ?? String(n);
  return [`Höchste Karte: ${eine(x)}`, `Ein Paar ${MEHR[x]}`, `Zwei Paare: ${MEHR[x]} und ${MEHR[y]}`, `Drilling ${MEHR[x]}`, `Straße bis ${eine(x)}`, `Flush bis ${eine(x)}`, `Full House: ${MEHR[x]} und ${MEHR[y]}`, `Vierling ${MEHR[x]}`, `Straight Flush bis ${eine(x)}`, 'Royal Flush'][a];
}

// ============================================================
//  ABLAUF
// ============================================================
const STUFEN = [[10, 20], [20, 40], [30, 60], [50, 100], [80, 160], [120, 240], [200, 400], [300, 600], [500, 1000]];
export const blinds = (st) => (st.regeln.steigt ? STUFEN[Math.min(STUFEN.length - 1, Math.floor((st.runde - 1) / st.regeln.steigt))] : STUFEN[0]);
export const neuePartie = (regeln = UEBLICH) => ({
  regeln: { ...regeln }, runde: 0, geber: Math.floor(Math.random() * 4),
  spieler: [0, 1, 2, 3].map(() => ({ h: [], chips: regeln.chips, setzt: 0, topf: 0, passt: false, raus: false, tat: '' })),
});
const dabei = (st, p) => !st.spieler[p].raus && !st.spieler[p].passt;
/** Der nächste Platz ab p, auf den die Bedingung zutrifft */
function naechster(st, p, gilt) {
  for (let i = 1; i <= 4; i++) { const q = (p + i) % 4; if (gilt(q)) return q; }
  return -1;
}
export const topf = (st) => st.spieler.reduce((s, x) => s + x.topf, 0);

function zahle(st, p, n) {
  const s = st.spieler[p], betrag = Math.min(n, s.chips);
  s.chips -= betrag;
  s.setzt += betrag;
  s.topf += betrag;
  return betrag;
}

/** Neue Runde. deck nur fürs Tutorial. */
export function teileAus(st, deck = mische(neuesDeck())) {
  st.runde++;
  for (const s of st.spieler) Object.assign(s, { h: [], setzt: 0, topf: 0, passt: s.raus, tat: '' });
  const spielt = (q) => !st.spieler[q].raus, n = st.spieler.filter((s) => !s.raus).length;
  st.geber = naechster(st, st.geber, spielt);
  Object.assign(st, { strasse: 0, tisch: [], deck: [...deck], phase: 'spiel', schluss: null, druck: [0, 0, 0, 0], erhoeht: 0, gehandelt: [false, false, false, false] });
  // Zu zweit setzt der Geber den kleinen Einsatz und fängt an
  const klein = n === 2 ? st.geber : naechster(st, st.geber, spielt), gross = naechster(st, klein, spielt);
  for (let i = 0; i < 2; i++) for (let q = klein, j = 0; j < n; j++, q = naechster(st, q, spielt)) st.spieler[q].h.push(st.deck.pop());
  const [a, b] = blinds(st);
  zahle(st, klein, a);
  zahle(st, gross, b);
  st.spieler[klein].tat = `setzt ${st.spieler[klein].setzt}`;
  st.spieler[gross].tat = `setzt ${st.spieler[gross].setzt}`;
  st.hoch = b;
  st.mindest = b;
  st.offen = [0, 1, 2, 3].filter((q) => spielt(q) && st.spieler[q].chips > 0);
  st.dran = naechster(st, gross, (q) => st.offen.includes(q));
  pruefe(st);
}

/** Muss noch jemand handeln? Sonst kommen Karten oder die Abrechnung. */
function pruefe(st) {
  const drin = [0, 1, 2, 3].filter((q) => dabei(st, q));
  if (drin.length === 1) { rechneAb(st); return; }
  // Können nicht mindestens zwei noch setzen, muss nur noch zahlen, wer weniger gesetzt hat
  const mitChips = drin.filter((q) => st.spieler[q].chips > 0);
  if (mitChips.length < 2) st.offen = st.offen.filter((q) => st.spieler[q].setzt < Math.max(...drin.filter((x) => x !== q).map((x) => st.spieler[x].setzt)));
  if (st.offen.length) { if (!st.offen.includes(st.dran)) st.dran = naechster(st, st.dran, (q) => st.offen.includes(q)); return; }
  st.dran = -1;
  if (st.strasse === 3) rechneAb(st); else st.phase = 'karten';
}

/** Die nächsten Tischkarten aufdecken: erst drei, dann je eine. */
export function deckeAuf(st) {
  st.strasse++;
  for (let i = 0; i < (st.strasse === 1 ? 3 : 1); i++) st.tisch.push(st.deck.pop());
  for (const s of st.spieler) { s.setzt = 0; s.tat = s.raus ? '' : s.passt ? 'ausgestiegen' : s.chips ? '' : 'All-in'; }
  Object.assign(st, { hoch: 0, mindest: blinds(st)[1], erhoeht: 0, gehandelt: [false, false, false, false], phase: 'spiel' });
  st.offen = [0, 1, 2, 3].filter((q) => dabei(st, q) && st.spieler[q].chips > 0);
  st.dran = st.offen.length ? naechster(st, st.geber, (q) => st.offen.includes(q)) : -1;
  pruefe(st);
}

/** Was darf p gerade? zuZahlen, kleinste und größte Erhöhung (jeweils „auf“ diesen Betrag), 0 = geht nicht */
export function moeglich(st, p = st.dran) {
  const s = st.spieler[p], zuZahlen = Math.min(s.chips, Math.max(0, st.hoch - s.setzt)), alles = s.setzt + s.chips;
  // Höher setzen, als irgendein anderer noch mitgehen kann, bringt nichts
  const andere = Math.max(0, ...st.spieler.map((x, q) => (q !== p && dabei(st, q) && x.chips > 0 ? x.setzt + x.chips : 0)));
  const bis = Math.min(alles, andere), ab = Math.min(bis, st.hoch + st.mindest);
  return bis > st.hoch && !st.gehandelt[p] ? { zuZahlen, ab, bis } : { zuZahlen, ab: 0, bis: 0 };
}

/** a: { art: 'passen' } | { art: 'mit' } | { art: 'erhoehen', auf } */
export function handle(st, a) {
  const p = st.dran, s = st.spieler[p], m = moeglich(st, p);
  if (a.art === 'passen') { s.passt = true; s.tat = 'steigt aus'; } else if (a.art === 'mit') {
    const n = zahle(st, p, m.zuZahlen);
    s.tat = !n ? 'schiebt' : s.chips ? `geht mit (${n})` : 'geht All-in mit';
    if (n) st.druck[p] += 0.5;
  } else {
    const auf = Math.max(m.ab, Math.min(m.bis, Math.round(a.auf / 10) * 10)), mehr = auf - st.hoch, erster = st.hoch === 0;
    zahle(st, p, auf - s.setzt);
    s.tat = !s.chips ? `All-in: ${auf}` : erster ? `setzt ${auf}` : `erhöht auf ${auf}`;
    st.hoch = auf;
    st.erhoeht++;
    st.druck[p] += 1;
    // Nur eine volle Erhöhung gibt den anderen das Recht, selbst wieder zu erhöhen
    if (mehr >= st.mindest) { st.mindest = mehr; st.gehandelt = [false, false, false, false]; }
    st.offen = [0, 1, 2, 3].filter((q) => dabei(st, q) && st.spieler[q].chips > 0);
  }
  st.gehandelt[p] = true;
  st.offen = st.offen.filter((q) => q !== p);
  pruefe(st);
}

function rechneAb(st) {
  const s = st.spieler, drin = [0, 1, 2, 3].filter((q) => dabei(st, q)), gewinn = [0, 0, 0, 0];
  // Was niemand mitgegangen ist, bekommt man einfach zurück
  const oben = [0, 1, 2, 3].reduce((a, b) => (s[b].topf > s[a].topf ? b : a)), zweiter = Math.max(...s.map((x, q) => (q === oben ? 0 : x.topf)));
  const zurueck = s[oben].topf - zweiter;
  s[oben].topf -= zurueck;
  s[oben].chips += zurueck;
  const gesamt = topf(st), kraft = drin.length > 1 ? s.map((x, q) => (drin.includes(q) ? staerke([...x.h, ...st.tisch]) : -1)) : null;
  // Haupttopf und Nebentöpfe: Jeder kann von jedem nur so viel gewinnen, wie er selbst gesetzt hat
  let unten = 0;
  const sieger = new Set();
  for (const grenze of [...new Set(drin.map((q) => s[q].topf))].sort((a, b) => a - b)) {
    const inhalt = s.reduce((n, x) => n + Math.max(0, Math.min(x.topf, grenze) - unten), 0), um = drin.filter((q) => s[q].topf >= grenze);
    const beste = kraft ? Math.max(...um.map((q) => kraft[q])) : 0;
    const gut = um.filter((q) => !kraft || kraft[q] === beste).sort((a, b) => ((a - st.geber + 3) % 4) - ((b - st.geber + 3) % 4));
    const teil = Math.floor(inhalt / gut.length / 10) * 10;
    let rest = inhalt - teil * gut.length;
    for (const q of gut) { const extra = Math.min(10, rest); rest -= extra; gewinn[q] += teil + extra; sieger.add(q); }
    unten = grenze;
  }
  gewinn.forEach((g, q) => { s[q].chips += g; });
  const nochDa = s.filter((x) => !x.raus).length, neuRaus = [0, 1, 2, 3].filter((q) => !s[q].raus && !s[q].chips);
  for (const q of neuRaus) { s[q].raus = true; s[q].platz = nochDa - neuRaus.length + 1; }
  st.schluss = { gewinn, sieger: [...sieger], topf: gesamt, zeigen: drin.length > 1, drin };
  for (const x of s) x.topf = x.setzt = 0;
  st.phase = 'runde';
  st.dran = -1;
}

/** Ist die Partie vorbei? */
export const vorbei = (st) => st.phase === 'runde' && (st.spieler[0].raus || st.spieler.filter((s) => !s.raus).length === 1 || (st.regeln.ende !== 'alle' && st.runde >= st.regeln.ende));
/** Platz 1 … 4 von Spieler p */
export const rang = (st, p) => (st.spieler[p].raus ? st.spieler[p].platz : 1 + st.spieler.filter((s) => s.chips > st.spieler[p].chips).length);

// ============================================================
//  SICHT – nur das, was ein Mensch auf Platz p wissen kann
// ============================================================
export function sichtVon(st, p) {
  const { regeln, runde, geber, strasse: s, tisch, hoch, mindest, gehandelt, druck, erhoeht, offen } = st;
  return JSON.parse(JSON.stringify({
    ich: p, h: st.spieler[p].h, regeln, runde, geber, strasse: s, tisch, hoch, mindest, gehandelt, druck, erhoeht, offen, topf: topf(st),
    spieler: st.spieler.map(({ chips, setzt, topf: t, passt, raus }) => ({ chips, setzt, topf: t, passt, raus })),
  }));
}

// ============================================================
//  DENKEN – bekommt nur die Sicht
// ============================================================
/** Grobe Güte zweier Startkarten: hohe Karten, Paare, gleiche Farbe, nah beieinander */
function startGuete([a, b]) {
  const x = Math.max(hoehe(a), hoehe(b)), y = Math.min(hoehe(a), hoehe(b));
  if (x === y) return 20 + x * 2;
  return x + y * 0.75 + (farbe(a) === farbe(b) ? 2.5 : 0) - Math.min(4, x - y - 1) * 0.8;
}
/** Wie oft gewinnt mein Blatt? Fremde Karten und Tischkarten werden immer wieder zufällig ergänzt. */
export function chance(s, anzahl, mitDruck = true) {
  const weg = new Set([...s.h, ...s.tisch]), rest = neuesDeck().filter((k) => !weg.has(k));
  const andere = [0, 1, 2, 3].filter((q) => q !== s.ich && !s.spieler[q].raus && !s.spieler[q].passt);
  let summe = 0;
  for (let n = 0; n < anzahl; n++) {
    let ende = rest.length;
    const zieh = () => { const i = Math.floor(Math.random() * ende--), k = rest[i]; rest[i] = rest[ende]; rest[ende] = k; return k; };
    const haende = andere.map((q) => {
      // Wer viel gesetzt hat, hat wahrscheinlich bessere Karten: das beste von mehreren Blättern nehmen
      let beste = [zieh(), zieh()];
      const mal = mitDruck ? Math.min(4, Math.round(s.druck[q] + Math.random() - 0.5)) : 0;
      if (mal > 0) {
        const guete = (h) => (s.tisch.length ? staerke([...h, ...s.tisch]) : startGuete(h));
        let g = guete(beste);
        for (let i = 0; i < mal; i++) { const x = [rest[Math.floor(Math.random() * ende)], rest[Math.floor(Math.random() * ende)]]; if (x[0] === x[1]) continue; const gx = guete(x); if (gx > g) { beste = tausche(rest, beste, x, ende); g = gx; } }
      }
      return beste;
    });
    const tisch = [...s.tisch];
    while (tisch.length < 5) tisch.push(zieh());
    const meine = staerke([...s.h, ...tisch]);
    let gleich = 1, gut = true;
    for (const h of haende) { const x = staerke([...h, ...tisch]); if (x > meine) { gut = false; break; } if (x === meine) gleich++; }
    if (gut) summe += 1 / gleich;
  }
  return summe / anzahl;
}
/** Die gezogenen Karten alt liegen hinter „ende“. Sie kommen zurück ins Deck, dafür gehen neu heraus. */
function tausche(rest, alt, neu, ende) {
  alt.forEach((k, i) => { const a = rest.indexOf(k, ende), b = rest.indexOf(neu[i]); rest[a] = neu[i]; rest[b] = k; });
  return neu;
}

/** Was tun? Ergebnis wie bei handle(). */
export function denke(s, stufe) {
  const ich = s.spieler[s.ich], m = moeglich(alsTisch(s), s.ich), gegner = s.spieler.filter((x, q) => q !== s.ich && !x.raus && !x.passt).length;
  const c = stufe === 1 ? chance(s, 60, false) + (Math.random() - 0.5) * 0.3 : chance(s, stufe === 2 ? 150 : 400, stufe === 3);
  const preis = m.zuZahlen / Math.max(1, s.topf + m.zuZahlen), gleich = 1 / (gegner + 1), vorteil = c / gleich;
  const mit = { art: 'mit' }, setze = (anteil) => ({ art: 'erhoehen', auf: s.hoch + Math.max(s.mindest, Math.round((s.topf + m.zuZahlen) * anteil / 10) * 10) });
  const kann = m.bis > 0 && s.erhoeht < 3;
  if (stufe === 1) {
    if (kann && c > 0.62 && Math.random() < 0.4) return { art: 'erhoehen', auf: m.ab };
    return !m.zuZahlen || c + 0.1 > preis ? mit : { art: 'passen' };
  }
  // Letzter in der Reihe: Alle haben geschoben, da lohnt sich auch mal ein Bluff
  const letzter = s.offen.length === 1;
  if (kann) {
    const stark = stufe === 3 ? 1.35 : 1.55;
    if (vorteil > stark && c > preis + 0.12 && Math.random() < 0.85) {
      const anteil = stufe === 3 ? (vorteil > 2.1 ? 0.8 : 0.55) + Math.random() * 0.2 : 0.5;
      const zug = setze(anteil);
      // Mehr als zwei Drittel der Chips? Dann gleich alles, aber nur mit einem richtig guten Blatt
      if (zug.auf - ich.setzt > ich.chips * 0.66) return c > 0.62 ? { art: 'erhoehen', auf: m.bis } : mit;
      return zug;
    }
    if (stufe === 3 && !m.zuZahlen && letzter && s.strasse && gegner <= 2 && Math.random() < 0.3) return setze(0.5);
  }
  if (!m.zuZahlen) return mit;
  // Große Beträge brauchen etwas Sicherheit dazu
  const viel = m.zuZahlen / Math.max(1, ich.chips), sicher = stufe === 3 ? 0.01 + viel * 0.05 : 0.02;
  return c > preis + sicher ? mit : { art: 'passen' };
}
const alsTisch = (s) => ({ ...s, dran: s.ich });
