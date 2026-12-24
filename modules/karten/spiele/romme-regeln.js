// ============================================================
//  ROMMÉ – Regeln und Denken, ohne Anzeige
//
//  Karten: zwei Decks (0…51 und +52) und Joker (104, 105 …).
//  Auslage: { typ: 'satz', rang, karten } oder { typ: 'reihe', farbe, start, karten }
//    In einer Reihe liegt karten[i] auf Platz start + i (1 = Ass unten, 11 Bube … 14 = Ass oben).
//  Stand: { regeln, anzahl, spieler: [{ h, punkte, raus (hat schon ausgelegt), tat }], tisch: [Auslagen],
//           stapel, ablage (letzte = oben), dran, start, runde, genommen (Karte von der Ablage in diesem Zug),
//           summe (Punkte des ersten Auslegens in diesem Zug), handOffen (alles in einem Zug möglich),
//           gesehen: [[offen genommene Karten je Platz]], phase: 'ziehen' | 'legen' | 'runde', schluss }
//  Aktionen: 'stapel' | 'ablage' | { art: 'lege', karten } | { art: 'an', nr, karte } | { art: 'ab', karte }
//    machAktion() gibt null zurück oder einen Satz, warum es nicht geht.
// ============================================================

import { mische, farbe, wert, JOKER } from '../deck.js';

export const HAUSREGELN = [
  { id: 'anzahl', name: 'Mitspieler', text: 'Spielst du gegen alle drei oder nur gegen Leo?', standard: 4, ohneUeblich: true, wahl: [[4, 'Leo, Tara und Gina'], [2, 'Nur Leo']] },
  { id: 'erst', name: 'Erstes Auslegen', text: 'So viele Punkte müssen deine Karten zählen, wenn du zum ersten Mal auslegst.', standard: 40, wahl: [[40, '40 Punkte'], [30, '30 Punkte'], [0, 'Egal wie viel']] },
  { id: 'ablage', name: 'Karte von der Ablage nehmen', text: 'Ab wann darfst du statt vom Stapel die oberste abgelegte Karte nehmen?', standard: 'immer', wahl: [['immer', 'Von Anfang an'], ['raus', 'Erst nach dem Auslegen']] },
  { id: 'tausch', name: 'Joker tauschen', text: 'Darfst du einen Joker auf dem Tisch gegen die echte Karte tauschen und behalten?', standard: true, wahl: [[true, 'Erlaubt'], [false, 'Verboten']] },
  { id: 'hand', name: 'Rommé auf der Hand', text: 'Wer alle Karten in einem einzigen Zug loswird: Zählen die Minuspunkte der anderen dann doppelt?', standard: true, wahl: [[true, 'Doppelt'], [false, 'Einfach']] },
  { id: 'joker', name: 'Joker im Spiel', text: 'Mit mehr Jokern geht das Auslegen leichter.', standard: 6, wahl: [[6, '6'], [4, '4'], [2, '2']] },
  { id: 'runden', name: 'Runden pro Partie', text: 'Danach gewinnt, wer die wenigsten Punkte hat.', standard: 3, ohneUeblich: true, wahl: [[1, '1'], [3, '3'], [5, '5']] },
];
export const UEBLICH = Object.fromEntries(HAUSREGELN.map((h) => [h.id, h.standard]));

export const istJoker = (k) => k >= 104;
export const gesicht = (k) => (istJoker(k) ? JOKER : k % 52);
const platzWert = (p) => (p === 14 ? 11 : p > 10 ? 10 : p);
/** Minuspunkte auf der Hand */
export const kostet = (k) => (istJoker(k) ? 20 : wert(k) === 1 ? 11 : Math.min(10, wert(k)));
export const summeHand = (h) => h.reduce((s, k) => s + kostet(k), 0);
export const zaehlt = (m) => (m.typ === 'satz' ? m.karten.length * (m.rang === 1 ? 11 : Math.min(10, m.rang)) : m.karten.reduce((s, _, i) => s + platzWert(m.start + i), 0));
const genugEchte = (karten) => { const j = karten.filter(istJoker).length; return karten.length - j > j; };

/** Ergeben diese Karten zusammen einen Satz oder eine Reihe? Reihenfolge egal. null = nein */
export function deute(karten) {
  if (karten.length < 3 || !genugEchte(karten)) return null;
  const joker = karten.filter(istJoker), echte = karten.filter((k) => !istJoker(k));
  if (karten.length <= 4 && echte.every((k) => wert(k) === wert(echte[0])) && new Set(echte.map(farbe)).size === echte.length) return { typ: 'satz', rang: wert(echte[0]), karten: [...echte, ...joker] };
  const f = farbe(echte[0]);
  if (!echte.every((k) => farbe(k) === f) || new Set(echte.map(wert)).size !== echte.length) return null;
  let beste = null;
  for (const assOben of [true, false]) {
    const ort = new Map(echte.map((k) => [wert(k) === 1 && assOben ? 14 : wert(k), k])), plaetze = [...ort.keys()].sort((a, b) => a - b);
    let von = plaetze[0], bis = plaetze.at(-1);
    let frei = joker.length - (bis - von + 1 - echte.length);
    if (frei < 0) continue;
    while (frei && bis < 14) { bis++; frei--; }
    while (frei && von > 1) { von--; frei--; }
    if (frei) continue;
    const rest = [...joker], m = { typ: 'reihe', farbe: f, start: von, karten: Array.from({ length: bis - von + 1 }, (_, i) => ort.get(von + i) ?? rest.pop()) };
    if (!beste || zaehlt(m) > zaehlt(beste)) beste = m;
  }
  return beste;
}

/** Karte an eine Auslage: { m: neue Auslage, joker?: frei gewordener Joker } oder null */
export function anlegen(m, k, tausch = true) {
  const n = m.karten.length;
  if (m.typ === 'satz') {
    if (istJoker(k)) { const karten = [...m.karten, k]; return n < 4 && genugEchte(karten) ? { m: { ...m, karten } } : null; }
    if (wert(k) !== m.rang || m.karten.some((x) => !istJoker(x) && farbe(x) === farbe(k))) return null;
    if (n < 4) return { m: { ...m, karten: [...m.karten.filter((x) => !istJoker(x)), k, ...m.karten.filter(istJoker)] } };
    const j = m.karten.findIndex(istJoker);
    return j >= 0 && tausch ? { m: { ...m, karten: m.karten.map((x, i) => (i === j ? k : x)) }, joker: m.karten[j] } : null;
  }
  const ende = m.start + n;                 // erster freier Platz oben
  if (istJoker(k)) {
    if (!genugEchte([...m.karten, k])) return null;
    return ende <= 14 ? { m: { ...m, karten: [...m.karten, k] } } : m.start > 1 ? { m: { ...m, start: m.start - 1, karten: [k, ...m.karten] } } : null;
  }
  if (farbe(k) !== m.farbe) return null;
  for (const p of wert(k) === 1 ? [14, 1] : [wert(k)]) {
    if (p === ende) return { m: { ...m, karten: [...m.karten, k] } };
    if (p === m.start - 1) return { m: { ...m, start: p, karten: [k, ...m.karten] } };
    const i = p - m.start;
    if (tausch && i >= 0 && i < n && istJoker(m.karten[i])) return { m: { ...m, karten: m.karten.map((x, q) => (q === i ? k : x)) }, joker: m.karten[i] };
  }
  return null;
}

// ============================================================
//  AUFTEILEN: Welche Sätze und Reihen holen am meisten aus einer Hand heraus?
//  Gibt { gruppen: [[Karten]], punkte, rest: [Karten] } zurück. jokerPreis: so ungern wird ein Joker verbraucht.
// ============================================================
export function teileAuf(hand, jokerPreis = 6) {
  const karten = hand.filter((k) => !istJoker(k)).sort((a, b) => a % 52 - b % 52), joker = hand.filter(istJoker);
  const da = new Map();                     // Bild 0…51 → Karten davon
  for (const k of karten) da.set(k % 52, [...(da.get(k % 52) ?? []), k]);
  const zahl = new Uint8Array(52), folge = [...da.keys()].sort((a, b) => a - b);
  for (const [b, x] of da) zahl[b] = x.length;
  const merke = new Map();
  let schritte = 0;
  /** Alle Gruppen, in denen Bild b die Karte mit der kleinsten Nummer ist */
  const moeglich = (b, j) => {
    const f = Math.floor(b / 13), w = (b % 13) + 1, liste = [];
    // Satz: gleiche Zahl in den höheren Farben
    const andere = [];
    for (let g = f + 1; g < 4; g++) if (zahl[g * 13 + w - 1]) andere.push(g * 13 + w - 1);
    for (let maske = 1; maske < 1 << andere.length; maske++) {
      const teil = [b, ...andere.filter((_, i) => maske & (1 << i))];
      if (teil.length >= 3) liste.push([teil, 0]);
      if (j && teil.length <= 3 && teil.length >= 2) liste.push([teil, 1]);
    }
    // Reihe: ab hier aufwärts, Joker füllen Lücken. Das Ass (kleinste Nummer) darf auch oben ans Ende.
    const starts = w === 1 ? [1, 14] : [w];
    for (const s of starts) {
      if (s === 14) {
        for (let unten = 12; unten >= 5; unten--) {
          const teil = [b];
          let l = 0;
          for (let p = unten; p <= 13; p++) { const x = f * 13 + p - 1; if (zahl[x]) teil.push(x); else l++; }
          if (l > j || l > 2) break;
          if (teil.length > l && zahl[f * 13 + unten - 1]) liste.push([teil, l, unten]);
          if (!l && j && teil.length === 2 && unten === 13) liste.push([teil, 1, 12]);
        }
        // Dame/König + Ass mit einem Joker
        if (j) for (const x of [12, 13]) if (zahl[f * 13 + x - 1]) liste.push([[b, f * 13 + x - 1], 1, 12]);
        continue;
      }
      const teil = [b];
      let l = 0;
      for (let p = s + 1; p <= 13 && p < s + 9; p++) {
        const x = f * 13 + p - 1;
        if (zahl[x]) {
          teil.push(x);
          if (teil.length + l >= 3 && teil.length > l) liste.push([[...teil], l, s]);
          if (teil.length === 2 && l === 0 && j) liste.push([[...teil], 1, p < 13 ? s : s - 1]);
        } else if (++l > j || l > 2) break;
      }
    }
    return liste;
  };
  const preis = (teil, l, start) => {
    // Joker zählen in der Auslage so viel wie die Karte, die sie ersetzen
    if (start === undefined) return (teil.length + l) * platzWert(teil[0] % 13 ? (teil[0] % 13) + 1 : 14);
    let s = 0;
    for (let i = 0; i < teil.length + l; i++) s += platzWert(start + i);
    return s;
  };
  const suche = (i, j) => {
    while (i < folge.length && !zahl[folge[i]]) i++;
    if (i >= folge.length) return { p: 0, g: null };
    const name = `${i}|${j}|${folge.slice(i).map((b) => zahl[b]).join('')}`;
    const alt = merke.get(name);
    if (alt) return alt;
    const b = folge[i];
    zahl[b]--;
    let beste = suche(i, j);                // diese Karte bleibt übrig
    zahl[b]++;
    if (++schritte < 2500) for (const [teil, l, start] of moeglich(b, j)) {
      for (const x of teil) zahl[x]--;
      const r = suche(i, j - l), p = r.p + preis(teil, l, start) - l * jokerPreis;
      for (const x of teil) zahl[x]++;
      if (p > beste.p) beste = { p, g: { teil, l, vor: r.g } };
    }
    merke.set(name, beste);
    return beste;
  };
  const e = suche(0, joker.length), gruppen = [], vorrat = new Map([...da].map(([b, x]) => [b, [...x]])), uebrig = [...joker];
  for (let g = e.g; g; g = g.vor) gruppen.push([...g.teil.map((b) => vorrat.get(b).pop()), ...uebrig.splice(0, g.l)]);
  const weg = new Set(gruppen.flat()), fertig = gruppen.filter((g) => deute(g));
  return { gruppen: fertig, punkte: fertig.reduce((s, g) => s + zaehlt(deute(g)), 0), rest: hand.filter((k) => !weg.has(k)) };
}

// ============================================================
//  ABLAUF
// ============================================================
export const neuePartie = (regeln = UEBLICH) => ({
  regeln: { ...regeln }, anzahl: regeln.anzahl, spieler: Array.from({ length: regeln.anzahl }, () => ({ h: [], punkte: 0, raus: false, tat: '' })), start: Math.floor(Math.random() * regeln.anzahl), runde: 0,
});
export function teileAus(st) {
  const deck = mische(Array.from({ length: 104 + st.regeln.joker }, (_, i) => i));
  for (const s of st.spieler) Object.assign(s, { h: deck.splice(-13), raus: false, tat: '' });
  Object.assign(st, { tisch: [], ablage: deck.splice(-1), stapel: deck, dran: st.start, genommen: null, summe: 0, handOffen: false, gezogen: [], gesehen: st.spieler.map(() => []), phase: 'ziehen', schluss: null, zug: 0 });
  st.runde++;
  st.start = (st.start + 1) % st.anzahl;
}
export const darfAblage = (st, p) => st.ablage.length > 0 && (st.regeln.ablage === 'immer' || st.spieler[p].raus);

export function machAktion(st, a) {
  const p = st.dran, s = st.spieler[p];
  if (st.phase === 'ziehen') {
    if (a.art === 'stapel') {
      if (!st.stapel.length) st.stapel = mische(st.ablage.splice(0, st.ablage.length - 1));
      if (!st.stapel.length) { beendeRunde(st, -1); return null; }
      st.genommen = null;
      st.gezogen = [st.stapel.pop()];
      s.tat = 'zieht vom Stapel';
    } else if (a.art === 'ablage') {
      if (!darfAblage(st, p)) return 'Von der Ablage darfst du erst nehmen, wenn du schon ausgelegt hast.';
      st.genommen = st.ablage.pop();
      st.gezogen = [st.genommen];
      st.gesehen[p].push(st.genommen);
      s.tat = 'nimmt von der Ablage';
    } else return 'Zieh zuerst eine Karte.';
    s.h.push(...st.gezogen);
    st.handOffen = !s.raus;
    st.summe = 0;
    st.phase = 'legen';
    return null;
  }
  if (st.phase !== 'legen') return 'Die Runde ist vorbei.';
  const weg = (karten) => { s.h = s.h.filter((k) => !karten.includes(k)); };
  if (a.art === 'lege') {
    const m = deute(a.karten);
    if (!m) return 'Das passt nicht zusammen. Du brauchst drei oder vier gleiche in verschiedenen Farben oder mindestens drei in einer Reihe, alle in derselben Farbe.';
    st.tisch.push(m);
    weg(a.karten);
    if (!s.raus) { st.summe += zaehlt(m); if (st.summe >= st.regeln.erst) s.raus = true; }
    s.tat = 'legt aus';
  } else if (a.art === 'an') {
    if (!s.raus) return st.regeln.erst ? `Anlegen darfst du erst, wenn du selbst ${st.regeln.erst} Punkte ausgelegt hast.` : 'Anlegen darfst du erst, wenn du selbst etwas ausgelegt hast.';
    const neu = anlegen(st.tisch[a.nr], a.karte, st.regeln.tausch);
    if (!neu) return 'Die Karte passt hier nicht an.';
    st.tisch[a.nr] = neu.m;
    weg([a.karte]);
    if (neu.joker !== undefined) s.h.push(neu.joker);
    s.tat = neu.joker !== undefined ? 'tauscht einen Joker' : 'legt an';
  } else if (a.art === 'ab') {
    if (!s.raus && st.summe) return `Zum ersten Auslegen brauchst du ${st.regeln.erst} Punkte. Du hast erst ${st.summe}.`;
    if (a.karte === st.genommen && s.h.length > 1) return 'Die Karte, die du gerade von der Ablage genommen hast, darfst du nicht gleich wieder ablegen.';
    weg([a.karte]);
    st.ablage.push(a.karte);
    s.tat = '';
    st.genommen = null;
    st.gezogen = [];
    st.zug++;
    if (s.h.length) {
      st.dran = (p + 1) % st.anzahl;
      st.phase = 'ziehen';
      if (st.zug >= 100 * st.anzahl) beendeRunde(st, -1);        // sicherheitshalber: niemand kommt voran
      return null;
    }
  } else return 'Das geht jetzt nicht.';
  if (!s.h.length) beendeRunde(st, p);
  return null;
}
function beendeRunde(st, wer) {
  const doppelt = wer >= 0 && st.handOffen && st.regeln.hand;
  const dazu = st.spieler.map((s) => summeHand(s.h) * (doppelt ? 2 : 1));
  st.spieler.forEach((s, i) => { s.punkte += dazu[i]; });
  st.phase = 'runde';
  st.schluss = { wer, dazu, doppelt };
}
export const vorbei = (st) => st.runde >= st.regeln.runden;

// ============================================================
//  SICHT – nur das, was ein Mensch auf Platz p sieht und sich merken kann
// ============================================================
export function sichtVon(st, p) {
  const { regeln, anzahl, tisch, ablage, phase, genommen, summe, dran } = st;
  return {
    ich: p, dran, h: [...st.spieler[p].h], raus: st.spieler.map((s) => s.raus), karten: st.spieler.map((s) => s.h.length), regeln, anzahl,
    tisch: tisch.map((m) => ({ ...m, karten: [...m.karten] })), ablage: [...ablage], phase, genommen, summe, gesehen: st.gesehen.map((g, i) => g.filter((k) => st.spieler[i].h.includes(k))),
  };
}

// ============================================================
//  DENKEN – gibt eine Liste von Aktionen zurück: eine zum Ziehen oder alle zum Auslegen und Ablegen
// ============================================================
/** So oft übersehen die Computer etwas. Bei Schwer passiert das nie. */
const FEHLER = { 1: { nehmen: 0.5, anlegen: 0.4, ablegen: 0.5 }, 2: { nehmen: 0.25, anlegen: 0.15, ablegen: 0.2 }, 3: { nehmen: 0, anlegen: 0, ablegen: 0 } };

export function denke(s, stufe) {
  return s.phase === 'ziehen' ? [{ art: nimmtAblage(s, stufe) ? 'ablage' : 'stapel' }] : auslegen(s, stufe);
}

function nimmtAblage(s, stufe) {
  const k = s.ablage.at(-1), raus = s.raus[s.ich];
  if (k === undefined || (s.regeln.ablage === 'raus' && !raus)) return false;
  if (Math.random() < FEHLER[stufe].nehmen) return false;
  if (istJoker(k)) return true;
  if (raus && s.tisch.some((m) => anlegen(m, k, s.regeln.tausch))) return stufe > 1;
  const vorher = teileAuf(s.h), nachher = teileAuf([...s.h, k]);
  if (nachher.rest.includes(k)) return false;
  return summeHand(nachher.rest) < summeHand(vorher.rest) || (!raus && nachher.punkte > vorher.punkte);
}

function auslegen(s, stufe) {
  const taten = [], tisch = s.tisch.map((m) => ({ ...m })), ich = s.ich;
  let h = [...s.h], raus = s.raus[ich];
  const nimm = (karten) => { h = h.filter((k) => !karten.includes(k)); };
  let plan = teileAuf(h);
  if (!raus && plan.punkte + s.summe < s.regeln.erst) plan = teileAuf(h, 0);
  // Anfänger legen erst aus, wenn es ohne Joker geht, oder übersehen es auch mal
  if (raus || (plan.gruppen.length && plan.punkte + s.summe >= s.regeln.erst && !(stufe === 1 && Math.random() < 0.35))) {
    for (const g of plan.gruppen) { taten.push({ art: 'lege', karten: g }); tisch.push(deute(g)); nimm(g); raus = true; }
  }
  if (raus) {
    // Anlegen, solange etwas passt. Joker nur, wenn man damit fertig wird.
    for (let weiter = true; weiter && h.length;) {
      weiter = false;
      for (const k of h) {
        if (istJoker(k) && h.length > 2) continue;
        const nr = tisch.findIndex((m) => anlegen(m, k, s.regeln.tausch));
        if (nr < 0 || Math.random() < FEHLER[stufe].anlegen) continue;
        const neu = anlegen(tisch[nr], k, s.regeln.tausch);
        tisch[nr] = neu.m;
        taten.push({ art: 'an', nr, karte: k });
        nimm([k]);
        if (neu.joker !== undefined) h.push(neu.joker);
        weiter = true;
        break;
      }
    }
    // Ein getauschter Joker macht vielleicht noch etwas fertig
    if (h.some(istJoker)) for (const g of teileAuf(h).gruppen) { taten.push({ art: 'lege', karten: g }); tisch.push(deute(g)); nimm(g); }
  }
  if (h.length) taten.push({ art: 'ab', karte: abwerfen(s, h, tisch, raus, stufe) });
  return taten;
}

/** Welche Karte hilft am wenigsten? */
function abwerfen(s, h, tisch, raus, stufe) {
  let wahl = h.filter((k) => k !== s.genommen);
  if (!wahl.length) return h[0];
  if (wahl.some((k) => !istJoker(k))) wahl = wahl.filter((k) => !istJoker(k));
  if (Math.random() < FEHLER[stufe].ablegen) return wahl[Math.floor(Math.random() * wahl.length)];
  const fest = new Set(teileAuf(h).gruppen.flat());
  // Welche Karten sind schon weg? Schwer zählt mit, Mittel sieht nur auf die eigene Hand.
  const weg = new Uint8Array(52);
  for (const k of h) if (!istJoker(k)) weg[k % 52]++;
  if (stufe === 3) for (const k of [...s.ablage, ...tisch.flatMap((m) => m.karten), ...s.gesehen.flatMap((g, i) => (i === s.ich ? [] : g))]) if (!istJoker(k)) weg[k % 52]++;
  const frei = (f, p) => (p < 1 || p > 14 ? 0 : 2 - Math.min(2, weg[f * 13 + ((p - 1) % 13)]));
  const naechster = (s.ich + 1) % s.anzahl, eilig = Math.min(...s.karten.filter((_, i) => i !== s.ich)) <= 4;
  let beste = wahl[0], wertung = Infinity;
  for (const k of wahl) {
    const f = farbe(k), w = wert(k);
    let gut = fest.has(k) ? 60 : 0;
    for (const x of h) {
      if (x === k || istJoker(x)) continue;
      if (wert(x) === w && farbe(x) !== f) { let n = 0; for (let g = 0; g < 4; g++) if (g !== f && g !== farbe(x)) n += frei(g, w); gut += n * 1.6; }
      if (farbe(x) === f) for (const [a, b] of w === 1 || wert(x) === 1 ? [[w, wert(x)], [w === 1 ? 14 : w, wert(x) === 1 ? 14 : wert(x)]] : [[w, wert(x)]]) {
        const d = Math.abs(a - b), u = Math.min(a, b);
        if (d === 1) gut += (frei(f, u - 1) + frei(f, u + 2)) * 1.6; else if (d === 2) gut += frei(f, u + 1) * 1.6;
      }
    }
    // Vor dem ersten Auslegen sind hohe Karten nützlich, danach nur noch teuer
    gut -= kostet(k) * (raus ? 0.55 : eilig ? 0.5 : 0.12);
    if (stufe === 3) {
      if (s.raus[naechster] && tisch.some((m) => anlegen(m, k, s.regeln.tausch))) gut += 3;
      // Dem Nächsten nichts geben, was zu seinen offen genommenen Karten passt
      for (const x of s.gesehen[naechster]) if (!istJoker(x) && (wert(x) === w || (farbe(x) === f && Math.abs(wert(x) - w) <= 2))) gut += 4;
    }
    gut += Math.random() * 0.3;
    if (gut < wertung) { wertung = gut; beste = k; }
  }
  return beste;
}
