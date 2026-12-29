// ============================================================
//  SKAT – Regeln und Denken, ohne Anzeige
//  Grundlage ist die Internationale Skatordnung. Nicht dabei: Schneider/Schwarz ansagen, offene Farbspiele, Kontra und Re.
//  Abweichungen wählt man im Fenster „Hausregeln“ (HAUSREGELN unten).
//
//  Stand: { regeln, spieler: [{ h, punkte, tat }] (drei), geber, runde,
//           phase: 'reizen' | 'skat' (aufnehmen oder Hand?) | 'druecken' | 'ansage' | 'spiel' | 'stich' | 'runde',
//           reiz: { sager, hoerer, wer: 'sagt' | 'hoert' | 'allein', teil: 1 | 2 }, gebot (0 = noch keins), skat: [2 Karten],
//           allein: Platz des Alleinspielers oder -1 (Ramsch), art: 0…3 Farbe | 'grand' | 'null' | 'ramsch', hand, ouvert, spitzen,
//           stich: [{ p, k }], letzter: { wer, karten, plaetze, augen }, nr, gespielt, fehlt: [[was jemand nicht mehr hat]],
//           augen, stiche: [je Platz], dran, schluss }
// ============================================================

import { mische, farbe, wert, karte } from '../deck.js';

export const HAUSREGELN = [
  { id: 'passen', name: 'Wenn alle passen', text: 'Beim Ramsch spielt jeder für sich, und wer die meisten Augen bekommt, verliert. Nur die Buben sind Trumpf.', standard: 'neu', wahl: [['neu', 'Neu geben'], ['ramsch', 'Ramsch spielen']] },
  { id: 'zaehlung', name: 'Punkte zählen', text: 'Im Verein gibt es für jedes gewonnene Spiel 50 Punkte dazu, für jedes verlorene 50 weg, und die beiden anderen bekommen dann je 40.', standard: 'normal', wahl: [['normal', 'Nur der Spielwert'], ['verein', 'Wie im Verein']] },
  { id: 'spiele', name: 'Spiele pro Partie', text: 'So oft wird gegeben, dann steht der Sieger fest.', standard: 6, ohneUeblich: true, wahl: [[3, '3'], [6, '6'], [12, '12']] },
];
export const UEBLICH = Object.fromEntries(HAUSREGELN.map((h) => [h.id, h.standard]));

export const TRUMPF = 4;
const AUGEN = { 1: 11, 10: 10, 13: 4, 12: 3, 11: 2 };
export const augen = (k) => AUGEN[wert(k)] ?? 0;
export const summeAugen = (karten) => karten.reduce((s, k) => s + augen(k), 0);
export const ALLE = Array.from({ length: 52 }, (_, i) => i).filter((k) => wert(k) >= 7 || wert(k) === 1);
export const GRUND = { 0: 12, 1: 11, 2: 10, 3: 9, grand: 24 };
export const ARTEN = [0, 1, 2, 3, 'grand', 'null'];
export const artName = (a) => ({ 0: 'Kreuz', 1: 'Pik', 2: 'Herz', 3: 'Karo', grand: 'Grand', null: 'Null', ramsch: 'Ramsch' }[a]);
const NULLWERT = { '00': 23, 10: 35, '01': 46, 11: 59 };            // Hand, Ouvert
/** Alle Zahlen, die man beim Reizen sagen kann */
export const REIZWERTE = [...new Set([
  ...[9, 10, 11, 12].flatMap((g) => Array.from({ length: 17 }, (_, i) => g * (i + 2))), ...Array.from({ length: 10 }, (_, i) => 24 * (i + 2)), 23, 35, 46, 59,
])].sort((a, b) => a - b);
export const naechstesGebot = (g) => REIZWERTE.find((x) => x > g);

/** Für jede Karte: Farbe zum Bedienen (0…3 oder TRUMPF) und Stärke */
const tafeln = {};
export function tafel(art) {
  if (tafeln[art]) return tafeln[art];
  const typ = [], rang = [];
  for (const k of ALLE) {
    const f = farbe(k), w = wert(k);
    if (art === 'null') { typ[k] = f; rang[k] = w === 1 ? 14 : w; continue; }
    if (w === 11) { typ[k] = TRUMPF; rang[k] = 23 - f; continue; }
    typ[k] = f === art ? TRUMPF : f;
    rang[k] = { 1: 7, 10: 6, 13: 5, 12: 4, 9: 3, 8: 2, 7: 1 }[w];
  }
  return (tafeln[art] = { typ, rang });
}
const schlaegt = (t, b, a) => (t.typ[b] === t.typ[a] ? t.rang[b] > t.rang[a] : t.typ[b] === TRUMPF);
export function fuehrt(st) {
  const t = tafel(st.art);
  let beste = st.stich[0];
  for (const x of st.stich) if (x !== beste && schlaegt(t, x.k, beste.k)) beste = x;
  return beste;
}
export function erlaubt(st, h) {
  if (!st.stich.length) return [...h];
  const { typ } = tafel(st.art), muss = typ[st.stich[0].k], passend = h.filter((k) => typ[k] === muss);
  return passend.length ? passend : [...h];
}

/** Spitzen: positiv „mit“, negativ „ohne“. Gezählt wird mit den Karten des Skats. */
export function spitzen(karten, art) {
  const reihe = [0, 1, 2, 3].map((f) => karte(f, 11));
  if (art !== 'grand') reihe.push(...[1, 10, 13, 12, 9, 8, 7].map((w) => karte(art, w)));
  const mit = karten.includes(reihe[0]);
  let n = 0;
  while (n < reihe.length && karten.includes(reihe[n]) === mit) n++;
  return mit ? n : -n;
}
/** Spielwert, bevor gespielt wird */
export const spielwert = (karten, art, hand = false, ouvert = false) => (art === 'null' ? NULLWERT[`${+hand}${+ouvert}`] : GRUND[art] * (Math.abs(spitzen(karten, art)) + 1 + (hand ? 1 : 0)));

// ============================================================
//  ABLAUF
// ============================================================
export const neuePartie = (regeln = UEBLICH) => ({ regeln: { ...regeln }, spieler: [0, 1, 2].map(() => ({ h: [], punkte: 0, tat: '' })), geber: Math.floor(Math.random() * 3), runde: 0 });
export function teileAus(st, deck = mische(ALLE)) {
  st.geber = (st.geber + 1) % 3;
  st.runde++;
  const vorn = (st.geber + 1) % 3, mitte = (st.geber + 2) % 3;
  st.spieler.forEach((s, p) => { const i = (p - vorn + 3) % 3; s.h = deck.slice(i * 10, i * 10 + 10); s.tat = ''; });
  Object.assign(st, {
    phase: 'reizen', reiz: { sager: mitte, hoerer: vorn, wer: 'sagt', teil: 1 }, gebot: 0, skat: deck.slice(30), allein: -1, art: null, hand: false, ouvert: false, spitzen: 0,
    stich: [], letzter: null, nr: 0, gespielt: [], fehlt: [[], [], []], augen: [0, 0, 0], stiche: [0, 0, 0], dran: -1, schluss: null,
  });
}

// ---------- Reizen ----------
export const reizDran = (st) => (st.reiz.wer === 'hoert' ? st.reiz.hoerer : st.reiz.sager);
/** Um welche Zahl geht es gerade? */
export const reizZahl = (st) => (st.reiz.wer === 'hoert' ? st.gebot : naechstesGebot(st.gebot));
export function reize(st, ja) {
  const r = st.reiz, p = reizDran(st);
  if (ja) {
    if (r.wer === 'hoert') { st.spieler[p].tat = 'sagt Ja'; r.wer = 'sagt'; return; }
    st.gebot = naechstesGebot(st.gebot);
    st.spieler[p].tat = `sagt ${st.gebot}`;
    if (r.wer === 'allein') bekommt(st, p); else r.wer = 'hoert';
    return;
  }
  st.spieler[p].tat = 'passt';
  if (r.wer === 'allein') {
    if (st.regeln.passen === 'neu') { st.phase = 'eingepasst'; return; }
    st.art = 'ramsch';
    beginne(st);
    return;
  }
  const sieger = r.wer === 'hoert' ? r.sager : r.hoerer;
  if (r.teil === 1) { st.reiz = { sager: st.geber, hoerer: sieger, wer: 'sagt', teil: 2 }; return; }
  if (st.gebot) bekommt(st, sieger); else st.reiz = { sager: sieger, hoerer: -1, wer: 'allein', teil: 3 };       // beide anderen haben gepasst
}
function bekommt(st, p) { st.allein = p; st.phase = 'skat'; }

export function nimmSkat(st) { st.spieler[st.allein].h.push(...st.skat); st.neu = st.skat; st.skat = []; st.phase = 'druecken'; }
export function spieleHand(st) { st.hand = true; st.phase = 'ansage'; }
export function druecke(st, zwei) {
  const s = st.spieler[st.allein];
  s.h = s.h.filter((k) => !zwei.includes(k));
  st.skat = [...zwei];
  st.neu = [];
  st.phase = 'ansage';
}
export function sageAn(st, art, ouvert = false) {
  st.art = art;
  st.ouvert = art === 'null' && ouvert;
  st.spitzen = art === 'null' ? 0 : spitzen([...st.spieler[st.allein].h, ...st.skat], art);
  beginne(st);
}
function beginne(st) {
  st.phase = 'spiel';
  st.dran = (st.geber + 1) % 3;
  for (const s of st.spieler) s.tat = '';
}

export function lege(st, k) {
  const p = st.dran, t = tafel(st.art), h = st.spieler[p].h;
  h.splice(h.indexOf(k), 1);
  if (st.stich.length) {
    const muss = t.typ[st.stich[0].k];
    if (t.typ[k] !== muss && !st.fehlt[p].includes(muss)) st.fehlt[p].push(muss);
  }
  st.stich.push({ p, k });
  st.gespielt.push(k);
  if (st.stich.length < 3) st.dran = (p + 1) % 3; else st.phase = 'stich';
}
export function raeume(st) {
  const { p: wer } = fuehrt(st), karten = st.stich.map((x) => x.k), a = summeAugen(karten);
  st.augen[wer] += a;
  st.stiche[wer]++;
  st.nr++;
  st.letzter = { wer, karten, plaetze: st.stich.map((x) => x.p), augen: a };
  st.stich = [];
  st.dran = wer;
  st.phase = 'spiel';
  // Null ist verloren, sobald der Alleinspieler einen Stich bekommt
  if (!st.spieler[wer].h.length || (st.art === 'null' && wer === st.allein)) {
    st.phase = 'runde';
    st.schluss = rechneAb(st);
    st.schluss.dazu.forEach((d, i) => { st.spieler[i].punkte += d; });
  }
}

// ---------- Abrechnung ----------
export function rechneAb(st) {
  if (st.art === 'ramsch') return rechneRamsch(st);
  const a = st.allein, posten = [];
  let gewonnen, w, zaehlt = 0;
  const meine = st.augen[a] + summeAugen(st.skat), stiche = st.stiche[a];
  if (st.art === 'null') { gewonnen = !stiche; w = NULLWERT[`${+st.hand}${+st.ouvert}`]; } else {
    gewonnen = meine >= 61;
    const n = Math.abs(st.spitzen), schwarz = stiche === 10 || stiche === 0, schneider = schwarz || meine >= 90 || meine <= 30;
    posten.push([`${st.spitzen > 0 ? 'Mit' : 'Ohne'} ${n}`, n], ['Spiel', 1]);
    if (st.hand) posten.push(['Hand', 1]);
    if (schneider) posten.push(['Schneider', 1]);
    if (schwarz) posten.push(['Schwarz', 1]);
    zaehlt = posten.reduce((s, [, x]) => s + x, 0);
    w = GRUND[st.art] * zaehlt;
  }
  const ueberreizt = w < st.gebot;
  if (ueberreizt) {
    gewonnen = false;
    if (st.art !== 'null') w = GRUND[st.art] * Math.ceil(st.gebot / GRUND[st.art]);
  }
  const punkte = gewonnen ? w : -2 * w, dazu = [0, 0, 0], verein = st.regeln.zaehlung === 'verein';
  dazu[a] = punkte + (verein ? (gewonnen ? 50 : -50) : 0);
  if (verein && !gewonnen) dazu.forEach((_, i) => { if (i !== a) dazu[i] = 40; });
  return { allein: a, gewonnen, augen: meine, gegen: 120 - meine, posten, zaehlt, wert: w, punkte, ueberreizt, dazu };
}
function rechneRamsch(st) {
  const a = [...st.augen];
  a[st.letzter.wer] += summeAugen(st.skat);              // der Skat gehört zum letzten Stich
  const alles = st.stiche.findIndex((n) => n === 10), dazu = [0, 0, 0];
  if (alles >= 0) { dazu[alles] = 120; return { ramsch: true, augen: a, durchmarsch: alles, dazu, verlierer: [] }; }
  const hoch = Math.max(...a), mal = st.stiche.includes(0) ? 2 : 1, verlierer = [0, 1, 2].filter((p) => a[p] === hoch);
  for (const p of verlierer) dazu[p] = -hoch * mal;
  return { ramsch: true, augen: a, durchmarsch: -1, jungfrau: mal === 2, dazu, verlierer };
}

// ============================================================
//  SICHT – nur das, was ein Mensch auf Platz p wissen kann
// ============================================================
export function sichtVon(st, p) {
  const { regeln, art, stich, gespielt, fehlt, augen: a, stiche, nr, geber, dran, phase, allein, gebot, hand, ouvert } = st;
  return JSON.parse(JSON.stringify({
    ich: p, h: st.spieler[p].h, anzahl: st.spieler.map((s) => s.h.length), regeln, art, stich, gespielt, fehlt, augen: a, stiche, nr, geber, dran, phase, allein, gebot, hand, ouvert,
    skat: p === allein && !hand ? st.skat : null,           // den gedrückten Skat kennt nur der Alleinspieler
    offen: ouvert && p !== allein ? st.spieler[allein].h : null,
  }));
}

// ============================================================
//  DENKEN – bekommt nur die Sicht
// ============================================================
/** Schnelle Faustregel für Platz p. Sieht im Stand z nur p's Hand und was offen ist. */
function faustregel(z, p) {
  const h = z.spieler[p].h, darf = erlaubt(z, h);
  if (darf.length === 1) return darf[0];
  const t = tafel(z.art), weg = new Uint8Array(52);
  for (const k of z.gespielt) weg[k] = 1;
  for (const k of h) weg[k] = 1;
  if (p === z.allein && !z.hand) for (const k of z.skat ?? []) weg[k] = 1;
  if (z.art === 'null') return nullRegel(z, p, darf, t, weg);
  const ramsch = z.art === 'ramsch', solo = p === z.allein;
  const freund = (q) => q === p || (!ramsch && !solo && q !== z.allein);
  const offen = [0, 0, 0, 0, 0];
  for (const k of ALLE) if (!weg[k]) offen[t.typ[k]]++;
  const nach = [];
  for (let i = 1; i < 3 - z.stich.length; i++) nach.push((p + i) % 3);
  const gegner = nach.filter((q) => !freund(q));
  /** Wie wahrscheinlich hält die Karte gegen die Gegner, die noch kommen? */
  const haelt = (k) => {
    let ok = 1;
    const typ = t.typ[k];
    let hoeher = 0;
    for (const x of ALLE) if (!weg[x] && t.typ[x] === typ && t.rang[x] > t.rang[k]) hoeher++;
    const muss = z.stich.length ? t.typ[z.stich[0].k] : typ;
    for (const q of gegner) {
      const ohne = z.fehlt[q].includes(muss), keinTrumpf = z.fehlt[q].includes(TRUMPF) || !offen[TRUMPF];
      if (typ === TRUMPF) { if (!keinTrumpf && (muss === TRUMPF || ohne)) ok *= 0.62 ** hoeher; else if (muss !== TRUMPF && !ohne) ok *= hoeher ? 0.85 : 1; } else if (ohne) ok *= keinTrumpf ? 1 : 0.2; else {
        ok *= 0.6 ** hoeher;
        if (!keinTrumpf) ok *= offen[typ] >= 5 ? 0.93 : offen[typ] >= 3 ? 0.75 : offen[typ] ? 0.5 : 0.25;
      }
    }
    return ok;
  };
  const teuer = (k) => (t.typ[k] === TRUMPF ? (t.rang[k] >= 20 ? 3 + (t.rang[k] - 20) * 1.2 : 1.2) : t.rang[k] === 7 ? 3 : 0);
  let liegt = 0;
  for (const x of z.stich) liegt += augen(x.k);
  const vorn = z.stich.length ? fuehrt(z) : null, vornFreund = vorn && freund(vorn.p), vornHaelt = vorn ? haelt(vorn.k) : 0;
  const trumpf = h.filter((k) => t.typ[k] === TRUMPF).length;
  let beste = darf[0], wertung = -Infinity;
  for (const k of darf) {
    const a = augen(k), topf = liegt + a + nach.length * 3.5;
    let w;
    if (ramsch) {
      const s = !vorn || schlaegt(t, k, vorn.k) ? haelt(k) : 0;
      w = -s * (topf + 4) + (1 - s) * (a * 1.2 + t.rang[k] * 0.15);
    } else {
      w = -teuer(k);
      if (!vorn || schlaegt(t, k, vorn.k)) {
        const s = haelt(k);
        w += (2 * s - 1) * topf;
        if (vornFreund) w -= (2 * vornHaelt - 1) * topf - a * 0.2;
        // Der Alleinspieler zieht Trumpf, solange er mehr hat als die anderen
        if (!vorn && solo && t.typ[k] === TRUMPF && offen[TRUMPF]) w += trumpf >= offen[TRUMPF] ? 7 : 2;
        if (!vorn && !solo) {
          // Gegenspieler: Trumpf nicht verschenken, kurze Farbe zum Freund, lange zum Feind
          if (t.typ[k] === TRUMPF) w -= 5;
          else if (z.fehlt[z.allein]?.includes(t.typ[k])) w += a ? -4 : 2;
        }
      } else w += vornFreund ? (2 * vornHaelt - 1) * a * 1.1 : -a * 1.3;
    }
    if (w > wertung) { wertung = w; beste = k; }
  }
  return beste;
}
function nullRegel(z, p, darf, t, weg) {
  const vorn = z.stich.length ? fuehrt(z) : null, solo = p === z.allein, letzter = z.stich.length === 2;
  const drueber = (k) => ALLE.filter((x) => !weg[x] && t.typ[x] === t.typ[k] && t.rang[x] > t.rang[k]).length;
  const drunter = (k) => ALLE.filter((x) => !weg[x] && t.typ[x] === t.typ[k] && t.rang[x] < t.rang[k]).length;
  const nimm = (liste, gut) => liste.reduce((b, k) => (gut(k) > gut(b) ? k : b));
  if (solo) {
    if (!vorn) return nimm(darf, (k) => drueber(k) * 2 - drunter(k) * 3 - t.rang[k] * 0.1);
    const muss = t.typ[vorn.k], drunterBleiben = darf.filter((k) => t.typ[k] !== muss || t.rang[k] < t.rang[vorn.k]);
    if (drunterBleiben.length) return nimm(drunterBleiben, (k) => (t.typ[k] === muss ? t.rang[k] : drunter(k) * 2 + t.rang[k] * 0.3));
    return nimm(darf, (k) => -t.rang[k]);
  }
  // Gegenspieler: Der Alleinspieler soll den Stich bekommen
  if (vorn?.p === z.allein) {
    const bleibt = darf.filter((k) => !schlaegt(t, k, vorn.k));
    if (bleibt.length) return nimm(bleibt, (k) => t.rang[k]);
  }
  if (!vorn) return nimm(darf, (k) => drueber(k) - t.rang[k] * 0.4 - (z.fehlt[z.allein].includes(t.typ[k]) ? 9 : 0));
  // Kommt der Alleinspieler noch, tief bleiben, sonst hohe Karten loswerden
  const kommt = !letzter && (p + 1) % 3 === z.allein;
  return nimm(darf, (k) => (kommt && t.typ[k] === t.typ[vorn.k] ? -1 : 1) * t.rang[k]);
}

const wuerfel = (n) => Math.floor(Math.random() * n);
/** Einen möglichen Tisch erfinden, der zu allem passt, was man gesehen hat. */
function erfinde(s) {
  const t = tafel(s.art), bekannt = new Set([...s.gespielt, ...s.h, ...(s.skat ?? []), ...(s.offen ?? [])]);
  const rest = ALLE.filter((k) => !bekannt.has(k));
  const einer = () => {
    for (let versuch = 0; ; versuch++) {
      const streng = versuch < 25, haende = [[], [], [], s.skat ? [...s.skat] : []], platz = [...s.anzahl, 2];
      haende[s.ich] = [...s.h];
      if (s.offen) haende[s.allein] = [...s.offen];
      const darf = (q, k) => platz[q] > haende[q].length && (q === 3 || !streng || !s.fehlt[q].includes(t.typ[k]));
      const reihe = rest.map((k) => [k, [0, 1, 2, 3].filter((q) => darf(q, k)).length + Math.random()]).sort((a, b) => a[1] - b[1]);
      let ok = true;
      for (const [k] of reihe) {
        const wer = [0, 1, 2, 3].filter((q) => darf(q, k));
        if (!wer.length) { ok = false; break; }
        let n = wuerfel(wer.reduce((x, q) => x + platz[q] - haende[q].length, 0)), q = wer[0];
        for (q of wer) { n -= platz[q] - haende[q].length; if (n < 0) break; }
        haende[q].push(k);
      }
      if (ok) return haende;
    }
  };
  let haende = einer();
  // Der Alleinspieler hat sicher ein gutes Blatt: das bessere von zweien annehmen
  if (s.allein >= 0 && s.allein !== s.ich && !s.offen && s.art !== 'null') {
    const zweite = einer(), gut = (h) => h[s.allein].reduce((n, k) => n + (t.typ[k] === TRUMPF ? 3 : 0) + (wert(k) === 1 ? 2 : wert(k) === 10 ? 0.5 : 0), 0);
    if (gut(zweite) > gut(haende)) haende = zweite;
  }
  return {
    regeln: s.regeln, art: s.art, spieler: haende.slice(0, 3).map((h) => ({ h, punkte: 0 })), skat: haende[3], allein: s.allein, hand: s.hand, ouvert: s.ouvert, gebot: s.gebot, spitzen: 1,
    stich: s.stich.map((x) => ({ ...x })), gespielt: [...s.gespielt], fehlt: s.fehlt.map((f) => [...f]), augen: [...s.augen], stiche: [...s.stiche], nr: s.nr, geber: s.geber, dran: s.dran, phase: 'spiel', letzter: null,
  };
}
const kopie = (z) => ({ ...z, spieler: z.spieler.map((s) => ({ h: [...s.h], punkte: 0 })), stich: [...z.stich], gespielt: [...z.gespielt], fehlt: z.fehlt.map((f) => [...f]), augen: [...z.augen], stiche: [...z.stiche] });
function spieleZuEnde(z) {
  for (;;) {
    if (z.phase === 'stich') raeume(z);
    if (z.phase === 'runde') return z.schluss;
    lege(z, faustregel(z, z.dran));
  }
}
/** Wie gut ist das Ergebnis für p? Gewinnen zählt am meisten, dann die Augen. */
function nutzen(z, p) {
  const e = z.schluss;
  if (e.ramsch) return (e.dazu[p] - (e.dazu.reduce((a, b) => a + b, 0) - e.dazu[p]) / 2) / 60;
  const gut = z.art === 'null' ? (e.gewonnen ? 1 : -1) : (e.augen >= 61 ? 1 : 0) + (e.augen >= 90 ? 0.12 : e.augen <= 30 ? -0.12 : 0) + e.augen * 0.006;
  return p === z.allein ? gut : -gut;
}

/** Die letzten Karten ganz genau durchrechnen (alle Karten bekannt). Liefert die Augen des Alleinspielers ab hier. */
function genau(z, a, b) {
  if (!z.haende[z.dran].length) return 0;
  const t = z.t, h = z.haende[z.dran], p = z.dran, max = p === z.allein;
  let darf = h;
  if (z.stich.length) { const muss = t.typ[z.stich[0].k], passend = h.filter((k) => t.typ[k] === muss); if (passend.length) darf = passend; }
  let bestes = max ? -1 : 999;
  for (const k of darf) {
    const ohne = h.filter((x) => x !== k), stich = [...z.stich, { p, k }], haende = [...z.haende];
    haende[p] = ohne;
    let w;
    if (stich.length < 3) w = genau({ ...z, haende, stich, dran: (p + 1) % 3 }, a, b);
    else {
      let v = stich[0];
      for (const x of stich) if (x !== v && schlaegt(t, x.k, v.k)) v = x;
      const n = v.p === z.allein ? augen(stich[0].k) + augen(stich[1].k) + augen(stich[2].k) : 0;
      w = n + genau({ ...z, haende, stich: [], dran: v.p }, a - n, b - n);
    }
    if (max) { if (w > bestes) bestes = w; if (w > a) a = w; } else { if (w < bestes) bestes = w; if (w < b) b = w; }
    if (a >= b) break;
  }
  return bestes;
}

function vorausdenken(s, anzahl) {
  const darf = erlaubt(s, s.h);
  if (darf.length === 1) return darf[0];
  const gut = darf.map(() => 0), exakt = s.h.length <= 5 && s.art !== 'null' && s.art !== 'ramsch', schluss = Date.now() + 160;
  for (let n = 0; n < anzahl && (n < 5 || Date.now() < schluss); n++) {        // höchstens so lange, dass es auf dem iPad nicht stockt
    const tisch = erfinde(s);
    darf.forEach((k, i) => {
      const z = kopie(tisch);
      lege(z, k);
      if (!exakt) { spieleZuEnde(z); gut[i] += nutzen(z, s.ich); return; }
      if (z.phase === 'stich') raeume(z);
      const a = z.augen[z.allein] + summeAugen(z.skat) + (z.phase === 'runde' ? 0 : genau({ haende: z.spieler.map((x) => x.h), stich: z.stich, dran: z.dran, allein: z.allein, t: tafel(z.art) }, -1, 999));
      gut[i] += ((a >= 61 ? 1 : 0) + (a >= 90 ? 0.12 : a <= 30 ? -0.12 : 0) + a * 0.006) * (s.ich === s.allein ? 1 : -1);
    });
  }
  return darf[gut.indexOf(Math.max(...gut))];
}

/** Welche Karte? */
export function denke(sicht, stufe) {
  const darf = erlaubt(sicht, sicht.h);
  if (darf.length === 1) return darf[0];
  if (stufe === 1 && Math.random() < 0.3) return darf[wuerfel(darf.length)];
  if (stufe < 3) return faustregel({ ...sicht, spieler: sicht.anzahl.map((_, i) => ({ h: i === sicht.ich ? sicht.h : [] })) }, sicht.ich);
  return vorausdenken(sicht, 40);
}

// ---------- Drücken, Spiel aussuchen, Reizen ----------
/** Wie gut sind zehn Karten für ein Spiel? Nur zum Vergleichen beim Drücken. */
function guete(h, art) {
  const t = tafel(art);
  let g = 0;
  for (let f = 0; f < 4; f++) {
    const da = h.filter((k) => t.typ[k] === f).map((k) => t.rang[k]).sort((a, b) => b - a);
    if (!da.length) { g += art === 'null' ? 4 : 5; continue; }
    if (art === 'null') {
      // Von unten nach oben: Eine Karte ist sicher, wenn genug kleinere daneben liegen
      [...da].reverse().forEach((r, i) => { const frei = (r === 14 ? 7 : r - 7) - i; g -= Math.max(0, frei - i) * 1.4; });
      continue;
    }
    const ass = da[0] === 7, zehn = da.includes(6);
    if (ass) g += 7;
    if (zehn) g += ass ? 6 : da.length > 1 ? 0 : -5;
    g -= da.filter((r) => r < 6).length * (ass ? 2.2 : 3.4);
  }
  return art === 'null' ? g : g + h.filter((k) => t.typ[k] === TRUMPF).reduce((n, k) => n + 6 + (t.rang[k] >= 20 ? 3 : 0), 0);
}
/** Die zwei besten Karten zum Drücken für ein bestimmtes Spiel */
export function besteDruecken(h, art) {
  let beste = null, wertung = -Infinity;
  for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) {
    const g = guete(h.filter((_, x) => x !== i && x !== j), art) + (art === 'null' ? 0 : (augen(h[i]) + augen(h[j])) * 0.45);
    if (g > wertung) { wertung = g; beste = [h[i], h[j]]; }
  }
  return beste;
}
/** Leere Sicht für Proben, bevor das Spiel losgeht */
const probeSicht = (st, p, h, art, skat) => ({
  ich: p, h, anzahl: [10, 10, 10], regeln: st.regeln, art, stich: [], gespielt: [], fehlt: [[], [], []], augen: [0, 0, 0], stiche: [0, 0, 0], nr: 0, geber: st.geber, dran: (st.geber + 1) % 3,
  allein: p, gebot: 0, hand: !skat, ouvert: false, skat, offen: null,
});
function quote(st, p, h, art, skat, anzahl) {
  let gut = 0;
  for (let n = 0; n < anzahl; n++) { const z = erfinde(probeSicht(st, p, h, art, skat)); if (spieleZuEnde(z).gewonnen) gut++; }
  return gut / anzahl;
}
/** Mit zwölf Karten: welches Spiel, und was wird gedrückt? → { art, weg, quote, wert } */
export function planeSpiel(st, p, stufe) {
  const h = st.spieler[p].h, plaene = ARTEN.map((art) => {
    const weg = besteDruecken(h, art), bleibt = h.filter((k) => !weg.includes(k));
    return { art, weg, bleibt, wert: spielwert(h, art), g: guete(bleibt, art) + (art === 'null' ? 62 : art === 'grand' ? 14 : 0) };
  });
  const moeglich = plaene.filter((x) => x.wert >= st.gebot), wahl = (moeglich.length ? moeglich : plaene).sort((a, b) => b.g - a.g).slice(0, 4);
  for (const x of wahl) { x.quote = quote(st, p, x.bleibt, x.art, x.weg, stufe === 1 ? 14 : 36); const w = Math.max(x.wert, st.gebot); x.nutzen = x.quote * w - (1 - x.quote) * 2 * w * (x.wert < st.gebot ? 1.5 : 1); }
  return wahl.sort((a, b) => b.nutzen - a.nutzen)[0];
}
/** Wie hoch lohnt sich Reizen? → { bis, art, quote }, bis 0 = gleich passen */
export function reizGrenze(st, p, stufe) {
  const h = st.spieler[p].h, rest = ALLE.filter((k) => !h.includes(k));
  const arten = ARTEN.map((art) => [art, guete(h, art) + (art === 'null' ? 62 : art === 'grand' ? 14 : 0)]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([a]) => a);
  const reicht = { 1: 0.8, 2: 0.68, 3: 0.6 }[stufe], anzahl = stufe === 1 ? 24 : 50;
  let bestes = { bis: 0, art: arten[0], quote: 0 };
  for (const art of arten) {
    let gut = 0;
    for (let n = 0; n < anzahl; n++) {
      const a = wuerfel(rest.length), b = (a + 1 + wuerfel(rest.length - 1)) % rest.length, zwoelf = [...h, rest[a], rest[b]], weg = besteDruecken(zwoelf, art);
      const z = erfinde(probeSicht(st, p, zwoelf.filter((k) => !weg.includes(k)), art, weg));
      if (spieleZuEnde(z).gewonnen) gut++;
    }
    const q = gut / anzahl, bis = spielwert(h, art);
    if (q >= reicht ? bis > bestes.bis : !bestes.bis && q > bestes.quote) bestes = { bis: q >= reicht ? bis : 0, art, quote: q };
  }
  return bestes;
}
