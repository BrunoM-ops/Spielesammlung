// ============================================================
//  CANASTA – Regeln und Denken, ohne Anzeige (klassisches Canasta)
//
//  Karten: zwei Decks (0…51 und +52) und vier Joker (104…107).
//  Stand: { regeln, anzahl (4 oder 2), spieler: [{ h, tat, gemeldet (hat schon selbst ausgelegt) }],
//           teams: [{ punkte, reihen: { <Rang>: [Karten] }, rote: [rote Dreien], raus (Erstmeldung geschafft), summe }],
//           stapel, ablage (letzte = oben), gefroren, dran, start, runde, weg: [[abgelegte Ränge je Platz]],
//           gesehen: [[Karten, die jemand mit einem Paket offen auf die Hand genommen hat]],
//           phase: 'ziehen' | 'legen' | 'runde', schluss }
//    Team eines Platzes: Platz % 2. Platz 0 ist der Mensch, zu viert gehört Platz 2 dazu.
//  Aktionen: { art: 'stapel' } | 'paket' | { art: 'lege', rang, karten } | { art: 'ab', karte } | 'schluss' (Stapel leer)
//    machAktion() gibt null zurück oder einen Satz, warum es nicht geht.
// ============================================================

import { mische, wert, istRot, JOKER } from '../deck.js';

export const HAUSREGELN = [
  { id: 'anzahl', name: 'Mitspieler', text: 'Zu viert spielst du mit Tara gegen Leo und Gina. Zu zweit spielst du allein gegen Leo, jeder bekommt dann 15 statt 11 Karten.', standard: 4, wahl: [[4, 'Zwei gegen zwei'], [2, 'Nur du und Leo']] },
  { id: 'ziel', name: 'Wie lange?', text: 'Gespielt wird, bis eine Seite so viele Punkte hat.', standard: 5000, wahl: [[5000, '5.000 Punkte'], [2500, '2.500 Punkte'], [0, 'Nur eine Runde']] },
  { id: 'erst', name: 'Erstes Auslegen', text: 'Beim ersten Mal müssen deine Karten genug Punkte zählen: 50, später 90 und 120, je nach Punktestand.', standard: 'staffel', wahl: [['staffel', '50, 90, 120'], ['fuenfzig', 'Immer 50'], ['ohne', 'Egal wie viel']] },
  { id: 'paket', name: 'Paket nehmen', text: 'Mit wem darf die oberste Karte zusammenpassen, damit du den ganzen Ablagestapel bekommst?', standard: 'normal', wahl: [['normal', 'Auch mit Joker oder Reihe'], ['paar', 'Nur mit zwei gleichen']] },
  { id: 'ziehen', name: 'Karten ziehen', text: 'Üblich ist zu viert eine Karte, zu zweit sind es zwei.', standard: 0, wahl: [[0, 'Wie gewohnt'], [1, 'Eine'], [2, 'Zwei']] },
  { id: 'canastas', name: 'Canastas zum Ausmachen', text: 'So viele Canastas braucht deine Seite, damit du fertig werden darfst. Üblich ist zu viert eins, zu zweit sind es zwei.', standard: 0, wahl: [[0, 'Wie gewohnt'], [1, 'Eins'], [2, 'Zwei']] },
];
export const UEBLICH = Object.fromEntries(HAUSREGELN.map((h) => [h.id, h.standard]));

export const istJoker = (k) => k >= 104;
export const gesicht = (k) => (istJoker(k) ? JOKER : k % 52);
/** Rang 1…13, Joker 0 */
export const rang = (k) => (istJoker(k) ? 0 : wert(k));
export const wild = (k) => istJoker(k) || wert(k) === 2;
export const rote3 = (k) => !istJoker(k) && wert(k) === 3 && istRot(k);
export const schwarze3 = (k) => !istJoker(k) && wert(k) === 3 && !istRot(k);
export const zaehlt = (k) => { const r = rang(k); return r === 0 ? 50 : r <= 2 ? 20 : r >= 8 ? 10 : 5; };
export const summe = (karten) => karten.reduce((s, k) => s + zaehlt(k), 0);
export const rein = (reihe) => !reihe.some(wild);

export const teamVon = (p) => p % 2;
export const zieht = (st) => st.regeln.ziehen || (st.anzahl === 2 ? 2 : 1);
export const braucht = (st) => st.regeln.canastas || (st.anzahl === 2 ? 2 : 1);
export const canastas = (team) => Object.values(team.reihen).filter((r) => r.length >= 7).length;
/** So viele Punkte muss das erste Auslegen zählen */
export function erstmeldung(st, team) {
  if (st.regeln.erst === 'ohne') return 0;
  const p = team.punkte;
  if (st.regeln.erst === 'fuenfzig') return 50;
  return p < 0 ? 15 : p < 1500 ? 50 : p < 3000 ? 90 : 120;
}

// ============================================================
//  ABLAUF
// ============================================================
export function neuePartie(regeln = UEBLICH) {
  return { regeln: { ...regeln }, anzahl: regeln.anzahl, spieler: Array.from({ length: regeln.anzahl }, () => ({ h: [], tat: '', gemeldet: false })), teams: [{ punkte: 0 }, { punkte: 0 }], start: Math.floor(Math.random() * regeln.anzahl), runde: 0 };
}
export function teileAus(st) {
  const deck = mische(Array.from({ length: 108 }, (_, i) => i));
  for (const s of st.spieler) Object.assign(s, { h: deck.splice(-(st.anzahl === 2 ? 15 : 11)), tat: '', gemeldet: false });
  for (const t of st.teams) Object.assign(t, { reihen: {}, rote: [], raus: false, summe: 0 });
  Object.assign(st, { stapel: deck, ablage: [], gefroren: false, dran: st.start, phase: 'ziehen', schluss: null, weg: st.spieler.map(() => []), gesehen: st.spieler.map(() => []) });
  st.runde++;
  st.start = (st.start + 1) % st.anzahl;
  st.spieler.forEach((_, p) => rote3Raus(st, p));
  do st.ablage.push(st.stapel.pop()); while (wild(st.ablage.at(-1)) || rote3(st.ablage.at(-1)));
  st.gefroren = st.ablage.length > 1;
}
/** Rote Dreien auslegen und ersetzen */
function rote3Raus(st, p, ersatz = true) {
  const s = st.spieler[p], t = st.teams[teamVon(p)];
  for (let i; (i = s.h.findIndex(rote3)) >= 0;) {
    t.rote.push(...s.h.splice(i, 1));
    if (ersatz && st.stapel.length) s.h.push(st.stapel.pop());
  }
}

/** Darf man diese Karten zu dieser Reihe legen? null = ja, sonst der Grund */
export function warumNicht(st, p, r, karten) {
  const s = st.spieler[p], t = st.teams[teamVon(p)], neu = [...(t.reihen[r] ?? []), ...karten], echte = neu.filter((k) => !wild(k)), wilde = neu.length - echte.length;
  const rest = s.h.length - karten.length;
  if (r === 2 || r === 0) return 'Joker und Zweien brauchen andere Karten, denen sie helfen.';
  if (echte.some((k) => rang(k) !== r)) return 'In einer Reihe liegen nur gleiche Karten, zum Beispiel lauter Könige.';
  if (r === 3) { if (wilde || neu.length < 3 || rest > 1 || canastas(t) < braucht(st)) return 'Schwarze Dreien darfst du nur auslegen, wenn du damit fertig wirst.'; return null; }
  if (neu.length < 3) return 'Du brauchst mindestens drei gleiche Karten.';
  if (echte.length < 2) return 'Mindestens zwei echte Karten müssen dabei sein.';
  if (wilde > 3) return 'Höchstens drei Joker oder Zweien in einer Reihe.';
  const danach = canastas({ reihen: { ...t.reihen, [r]: neu } });
  if (rest < 2 && danach < braucht(st)) return `Behalte zwei Karten. Fertig werden darfst du erst mit ${braucht(st) === 1 ? 'einem Canasta' : `${braucht(st)} Canastas`}.`;
  return null;
}
function legeHin(st, p, r, karten) {
  const s = st.spieler[p], t = st.teams[teamVon(p)];
  t.reihen[r] = [...(t.reihen[r] ?? []), ...karten];
  s.h = s.h.filter((k) => !karten.includes(k));
  if (!t.raus) {
    t.summe += summe(karten);
    if (t.summe >= erstmeldung(st, t)) t.raus = true;
  }
}

/** Kann Platz p den Ablagestapel nehmen? { paar: [Karten von der Hand], extra: [weitere Reihen für die Erstmeldung] } oder null */
export function paketPlan(st, p, hand = st.spieler[p].h) {
  const oben = st.ablage.at(-1), t = st.teams[teamVon(p)];
  if (oben === undefined || wild(oben) || rang(oben) === 3) return null;
  const r = rang(oben), gleiche = hand.filter((k) => rang(k) === r), wilde = hand.filter(wild).sort((a, b) => zaehlt(a) - zaehlt(b));
  const nurPaar = st.gefroren || !t.raus || st.regeln.paket === 'paar', reihe = t.reihen[r] ?? [];
  let paar = null;
  if (!nurPaar && reihe.length) paar = []; else if (gleiche.length >= 2) paar = gleiche.slice(0, 2); else if (!nurPaar && gleiche.length && wilde.length) paar = [gleiche[0], wilde[0]];
  if (!paar) return null;
  let extra = [];
  if (!t.raus) {
    const fehlt = erstmeldung(st, t) - t.summe - summe([oben, ...paar]);
    if (fehlt > 0) {
      const rest = hand.filter((k) => !paar.includes(k));
      extra = findeErste(rest.filter((k) => rang(k) !== r), fehlt, 0);
      if (!extra) return null;
    }
  }
  const danach = hand.length - paar.length - extra.reduce((s, x) => s + x.karten.length, 0) + st.ablage.length - 1;
  return danach >= 2 || canastas(t) >= braucht(st) ? { paar, extra } : null;
}

/** Sparsamste Auslage mit mindestens ziel Punkten: [{ rang, karten }] oder null. behalte: so viele Karten bleiben auf der Hand. */
export function findeErste(hand, ziel, behalte = 2) {
  const gruppen = {};
  for (const k of hand) if (!wild(k) && rang(k) !== 3) (gruppen[rang(k)] ??= []).push(k);
  const raenge = Object.keys(gruppen).map(Number).filter((r) => gruppen[r].length >= 2), wilde = hand.filter(wild).sort((a, b) => zaehlt(a) - zaehlt(b));
  let beste = null, kosten = Infinity;
  const suche = (i, wahl, w, n) => {
    if (n > hand.length - behalte) return;
    if (i === raenge.length) {
      if (!wahl.length) return;
      for (const helfer of [wilde.slice(0, w), wilde.slice(wilde.length - w)]) {
        const punkte = wahl.reduce((s, [r]) => s + summe(gruppen[r]), 0) + summe(helfer), c = w * 30 + summe(helfer) + n;
        if (punkte < ziel || c >= kosten) continue;
        const rest = [...helfer];
        beste = wahl.map(([r, x]) => ({ rang: r, karten: [...gruppen[r], ...rest.splice(0, x)] }));
        kosten = c;
        if (!w) break;
      }
      return;
    }
    const r = raenge[i], c = gruppen[r].length;
    suche(i + 1, wahl, w, n);
    for (let x = Math.max(0, 3 - c); x <= Math.min(3, wilde.length - w); x++) suche(i + 1, [...wahl, [r, x]], w + x, n + c + x);
  };
  suche(0, [], 0, 0);
  return beste;
}

export function machAktion(st, a) {
  const p = st.dran, s = st.spieler[p], t = st.teams[teamVon(p)];
  if (st.phase === 'ziehen') {
    if (a.art === 'schluss' && !st.stapel.length) { beendeRunde(st, -1); return null; }
    if (a.art === 'stapel') {
      if (!st.stapel.length) return 'Der Stapel ist leer.';
      st.gezogen = [];
      const vorher = new Set(s.h);
      for (let i = 0; i < zieht(st) && st.stapel.length; i++) { s.h.push(st.stapel.pop()); rote3Raus(st, p); }
      st.gezogen = s.h.filter((k) => !vorher.has(k));
      // Die letzte Karte war eine rote Drei: Es gibt keinen Ersatz, die Runde ist zu Ende
      if (!st.gezogen.length) { beendeRunde(st, -1); return null; }
      s.tat = st.gezogen.length > 1 ? 'zieht zwei Karten' : 'zieht eine Karte';
    } else if (a.art === 'paket') {
      const plan = paketPlan(st, p);
      if (!plan) return 'Das Paket kannst du gerade nicht nehmen.';
      const oben = st.ablage.pop(), anzahl = st.ablage.length + 1;
      s.ersteRunde = !s.gemeldet;
      s.gemeldet = true;
      s.h.push(oben);
      legeHin(st, p, rang(oben), [...plan.paar, oben]);
      for (const e of plan.extra) legeHin(st, p, e.rang, e.karten);
      s.h.push(...st.ablage);
      st.gezogen = [...st.ablage];
      st.gesehen[p].push(...st.ablage.filter((k) => !rote3(k)));
      st.ablage = [];
      st.gefroren = false;
      rote3Raus(st, p, false);
      s.tat = `nimmt das Paket (${anzahl})`;
    } else return 'Zieh zuerst eine Karte oder nimm das Paket.';
    if (a.art === 'stapel') s.ersteRunde = !s.gemeldet;
    st.phase = 'legen';
    if (!s.h.length) beendeRunde(st, p);
    return null;
  }
  if (st.phase !== 'legen') return 'Die Runde ist vorbei.';
  if (a.art === 'lege') {
    const grund = warumNicht(st, p, a.rang, a.karten);
    if (grund) return grund;
    legeHin(st, p, a.rang, a.karten);
    s.gemeldet = true;
    s.tat = 'legt aus';
    if (!s.h.length) {
      if (!t.raus && canastas(t)) t.raus = true;      // ganze Hand auf einmal mit Canasta: keine Mindestpunkte
      beendeRunde(st, p);
    }
    return null;
  }
  if (a.art === 'ab') {
    if (!t.raus && t.summe) return `Zum ersten Auslegen brauchst du ${erstmeldung(st, t)} Punkte. Du hast erst ${t.summe}.`;
    if (s.h.length === 1 && canastas(t) < braucht(st)) return 'Fertig werden darfst du erst mit einem Canasta.';
    s.h = s.h.filter((k) => k !== a.karte);
    st.ablage.push(a.karte);
    if (wild(a.karte)) st.gefroren = true;
    st.weg[p].push(rang(a.karte));
    s.tat = '';
    st.gezogen = [];
    if (!s.h.length) { beendeRunde(st, p); return null; }
    st.dran = (p + 1) % st.anzahl;
    st.phase = 'ziehen';
    if (!st.stapel.length && !paketPlan(st, st.dran)) beendeRunde(st, -1);
    return null;
  }
  return 'Das geht jetzt nicht.';
}

function beendeRunde(st, wer) {
  const teile = st.teams.map((t, i) => {
    const reihen = Object.values(t.reihen), z = [];
    const echt = reihen.filter((r) => r.length >= 7 && rein(r)).length, gemischt = canastas(t) - echt;
    if (echt) z.push([`${echt}× echtes Canasta`, echt * 500]);
    if (gemischt) z.push([`${gemischt}× gemischtes Canasta`, gemischt * 300]);
    if (t.rote.length) z.push([`${t.rote.length}× rote Drei`, (t.rote.length === 4 ? 800 : t.rote.length * 100) * (t.raus ? 1 : -1)]);
    const liegt = reihen.reduce((s, r) => s + summe(r), 0), hand = st.spieler.reduce((s, x, p) => s + (teamVon(p) === i ? summe(x.h) : 0), 0);
    if (liegt) z.push(['Ausgelegte Karten', liegt]);
    if (wer >= 0 && teamVon(wer) === i) z.push(st.spieler[wer].ersteRunde ? ['Alles auf einmal ausgemacht', 200] : ['Ausgemacht', 100]);
    if (hand) z.push(['Karten auf der Hand', -hand]);
    return z;
  });
  const dazu = teile.map((z) => z.reduce((s, [, n]) => s + n, 0));
  st.teams.forEach((t, i) => { t.punkte += dazu[i]; });
  st.phase = 'runde';
  st.schluss = { wer, teile, dazu };
}
export const vorbei = (st) => !st.regeln.ziel || (st.teams.some((t) => t.punkte >= st.regeln.ziel) && st.teams[0].punkte !== st.teams[1].punkte);

// ============================================================
//  SICHT – nur das, was ein Mensch auf Platz p sieht
// ============================================================
const teamsKopie = (teams) => teams.map((t) => ({ ...t, rote: [...t.rote], reihen: Object.fromEntries(Object.entries(t.reihen).map(([r, k]) => [r, [...k]])) }));
export function sichtVon(st, p) {
  const { regeln, anzahl, ablage, gefroren, phase, runde } = st;
  return {
    ich: p, hand: [...st.spieler[p].h], karten: st.spieler.map((s) => s.h.length), gemeldet: st.spieler.map((s) => s.gemeldet), ersteRunde: !!st.spieler[p].ersteRunde, stapel: st.stapel.length,
    regeln, anzahl, teams: teamsKopie(st.teams), ablage: [...ablage], gefroren, phase, weg: st.weg.map((w) => [...w]), runde,
    // Was offen genommen wurde und nicht wieder aufgetaucht ist, haben die anderen noch auf der Hand
    gesehen: st.gesehen.map((g, i) => g.filter((k) => st.spieler[i].h.includes(k))),
  };
}

// ============================================================
//  DENKEN – gibt eine Liste von Aktionen zurück: eine zum Ziehen oder alle zum Auslegen und Ablegen
// ============================================================
export function denke(s, stufe) {
  if (stufe === 3) return vorausdenken(s);
  return s.phase === 'ziehen' ? [ziehen(alsStand(s), s, stufe)] : auslegen(alsStand(s), s, stufe);
}
/** Die Sicht in die Form eines Stands bringen: fremde Hände sind leer, nur ihre Größe ist bekannt */
const alsStand = (s) => ({ ...s, teams: teamsKopie(s.teams), spieler: s.karten.map((_, i) => ({ h: i === s.ich ? [...s.hand] : [] })) });

/** Einen möglichen Tisch erfinden: alles Unbekannte zufällig auf Hände und Stapel verteilen */
function erfinde(s) {
  const weg = new Set([...s.hand, ...s.ablage, ...s.gesehen.flat(), ...s.teams.flatMap((t) => [...t.rote, ...Object.values(t.reihen).flat()])]), rest = [];
  for (let k = 0; k < 108; k++) if (!weg.has(k)) rest.push(k);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const dreien = rest.filter(rote3), andere = rest.filter((k) => !rote3(k));
  const spieler = s.karten.map((n, i) => ({ h: i === s.ich ? [...s.hand] : [...s.gesehen[i], ...andere.splice(0, n - s.gesehen[i].length)], gemeldet: s.gemeldet[i], ersteRunde: i === s.ich && s.ersteRunde, tat: '' }));
  const stapel = andere;
  for (const d of dreien) stapel.splice(Math.floor(Math.random() * (stapel.length + 1)), 0, d);
  return { spieler, stapel };
}
/** Profis probieren in Gedanken mehrere Möglichkeiten und spielen die Runde jeweils zu Ende. */
function vorausdenken(s) {
  const wege = [];
  if (s.phase === 'ziehen') {
    wege.push([{ art: s.stapel ? 'stapel' : 'schluss' }]);
    if (paketPlan(alsStand(s), s.ich)) wege.push([{ art: 'paket' }]);
  } else {
    const voll = auslegen(alsStand(s), s, 2), ohne = !s.teams[teamVon(s.ich)].summe || s.teams[teamVon(s.ich)].raus;
    const ende = voll.at(-1);
    const dazu = (taten, hand) => {
      const st = alsStand(s);
      for (const k of abwurfListe(st, s, hand, 3).slice(0, 4)) wege.push([...taten, { art: 'ab', karte: k }]);
    };
    if (ende.art !== 'ab') wege.push(voll);
    else {
      const gelegt = new Set(voll.flatMap((a) => a.karten ?? []));
      const rest = s.hand.filter((k) => !gelegt.has(k));
      dazu(voll.slice(0, -1), rest);
      // Oder erst einmal nichts zeigen
      if (gelegt.size && ohne && rest.length > 1) dazu([], s.hand);
    }
  }
  if (wege.length === 1) return wege[0];
  const gut = wege.map(() => 0), ich = teamVon(s.ich);
  for (let n = 0; n < 14; n++) {
    const tisch = erfinde(s);
    wege.forEach((weg, i) => {
      const st = { ...s, dran: s.ich, start: 0, schluss: null, teams: teamsKopie(s.teams), ablage: [...s.ablage], weg: s.weg.map((w) => [...w]), gesehen: s.gesehen.map(() => []), stapel: [...tisch.stapel], spieler: tisch.spieler.map((x) => ({ ...x, h: [...x.h] })) };
      for (const a of weg) if (st.phase !== 'runde') machAktion(st, a);
      for (let z = 0; st.phase !== 'runde' && z < 250; z++) for (const a of denke(sichtVon(st, st.dran), 2)) if (st.phase !== 'runde') machAktion(st, a);
      if (st.schluss) gut[i] += st.schluss.dazu[ich] - st.schluss.dazu[1 - ich];
    });
  }
  return wege[gut.indexOf(Math.max(...gut))];
}

function ziehen(st, s, stufe) {
  const plan = paketPlan(st, s.ich), n = s.ablage.length;
  if (!plan) return { art: s.stapel ? 'stapel' : 'schluss' };
  let ja = true;
  if (stufe === 1) ja = Math.random() < 0.6;
  else {
    const wilde = plan.paar.filter(wild).length + plan.extra.reduce((x, e) => x + e.karten.filter(wild).length, 0);
    const andereFertig = Math.min(...s.karten.filter((_, i) => teamVon(i) !== teamVon(s.ich))) <= 2;
    ja = n >= 2 + wilde || !plan.paar.length;
    if (andereFertig && s.teams[1 - teamVon(s.ich)].raus && canastas(s.teams[1 - teamVon(s.ich)]) && n > 6) ja = false;
  }
  if (ja) return { art: 'paket' };
  return { art: s.stapel ? 'stapel' : 'schluss' };
}

function auslegen(st, s, stufe) {
  const p = s.ich, taten = [], t = st.teams[teamVon(p)], ich = st.spieler[p];
  const tu = (r, karten) => {
    if (!karten.length || warumNicht(st, p, r, karten)) return false;
    legeHin(st, p, r, karten);
    taten.push({ art: 'lege', rang: r, karten });
    return true;
  };
  const echteVon = (r) => ich.h.filter((k) => rang(k) === r && !wild(k)), wilde = () => ich.h.filter(wild).sort((a, b) => zaehlt(a) - zaehlt(b));
  const raenge = [1, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4];

  // Erstes Auslegen (oder ein angefangenes fertig machen)
  if (!t.raus) {
    const plan = findeErste(ich.h, erstmeldung(st, t) - t.summe, 2);
    if (plan) for (const e of plan) tu(e.rang, e.karten);
  }
  if (t.raus) {
    for (const r of raenge) if (t.reihen[r]) { const e = echteVon(r); if (!tu(r, e)) for (const k of e) tu(r, [k]); }
    for (const r of raenge) if (!t.reihen[r] && echteVon(r).length >= 3) tu(r, echteVon(r)) || tu(r, echteVon(r).slice(0, 3));
    // Joker und Zweien machen ein Canasta voll
    const lang = () => raenge.filter((r) => t.reihen[r] && t.reihen[r].length < 7).sort((a, b) => t.reihen[b].length - t.reihen[a].length);
    for (const r of lang()) {
      const fehlt = 7 - t.reihen[r].length;
      if (stufe === 1 ? Math.random() < 0.4 && wilde().length : wilde().length >= fehlt && t.reihen[r].filter(wild).length + fehlt <= 3) tu(r, wilde().slice(0, stufe === 1 ? 1 : fehlt));
    }
    if (stufe > 1 && canastas(t) >= braucht(st)) fertigWerden();
  }
  if (ich.h.length) taten.push({ art: 'ab', karte: abwerfen(st, s, ich.h, stufe) });
  return taten;

  /** Kommt man jetzt mit allem raus? Paare mit Jokern ergänzen, übrige Joker anlegen, eine Karte ablegen. */
  function fertigWerden() {
    const sicher = { h: [...ich.h], reihen: JSON.stringify(t.reihen), taten: taten.length };
    for (const r of raenge) { const e = echteVon(r); if (!t.reihen[r] && e.length === 2 && wilde().length) tu(r, [...e, wilde()[0]]); }
    for (const w of wilde()) {
      if (ich.h.length <= 1) break;
      const r = raenge.find((x) => t.reihen[x] && t.reihen[x].filter(wild).length < 3);
      if (r) tu(r, [w]);
    }
    const dreien = ich.h.filter(schwarze3);
    if (dreien.length >= 3 && ich.h.length - dreien.length <= 1) tu(3, dreien);
    if (ich.h.length <= 1) return;
    ich.h = sicher.h;
    t.reihen = JSON.parse(sicher.reihen);
    taten.length = sicher.taten;
  }
}

/** Welche Karte ablegen? */
const abwerfen = (st, s, hand, stufe) => {
  if (stufe === 1 && Math.random() < 0.5) { const n = hand.filter((k) => !wild(k)); if (n.length) return n[Math.floor(Math.random() * n.length)]; }
  return abwurfListe(st, s, hand, stufe)[0];
};
/** Karten nach Wertung, die entbehrlichste zuerst. Gleiche Ränge nur einmal. */
function abwurfListe(st, s, hand, stufe) {
  const gegner = s.teams[1 - teamVon(s.ich)], paket = s.ablage.length, naechster = (s.ich + 1) % s.anzahl;
  const eilig = Math.min(...s.karten.filter((_, i) => teamVon(i) !== teamVon(s.ich))) <= 4 && gegner.raus;
  const liste = new Map();
  for (const k of hand) {
    const r = rang(k), gleiche = hand.filter((x) => rang(x) === r).length;
    let w = wild(k) ? 45 : gleiche === 1 ? 0 : gleiche === 2 ? 7 : 11;
    if (eilig && !wild(k)) w -= zaehlt(k) * 0.4;
    if (stufe > 1) {
      if (schwarze3(k)) w = paket >= 4 ? -12 : 2;
      else if (!wild(k) && gegner.reihen[r]) w += st.gefroren ? 3 : 12 + paket;
    }
    if (stufe === 3 && !wild(k) && !schwarze3(k)) {
      if (s.weg[naechster].includes(r)) w -= 4;                // die sammelt der Nächste wohl nicht
      if (s.weg.flat().filter((x) => x === r).length >= 3) w -= 2;
    }
    // Paket einfrieren, wenn es groß ist und nur die anderen es leicht bekommen
    if (stufe === 3 && r === 2 && !s.gefroren && paket >= 6 && gegner.raus && !s.teams[teamVon(s.ich)].raus && hand.filter(wild).length >= 2) w = -8;
    w += Math.random() * 0.5;
    const name = schwarze3(k) ? 3 : r;
    if (!liste.has(name) || liste.get(name)[1] > w) liste.set(name, [k, w]);
  }
  return [...liste.values()].sort((a, b) => a[1] - b[1]).map(([k]) => k);
}
