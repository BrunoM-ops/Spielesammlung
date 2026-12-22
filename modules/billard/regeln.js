// ============================================================
//  BILLARD – Spielregeln (Pool und Snooker, ohne Anzeige)
//
//  Spiele (art):
//    raeumen  Abräumen (allein): alle Kugeln mit möglichst wenig Stößen versenken
//    jagd     Kugeljagd: jede versenkte Kugel zählt 1 Punkt
//    acht     8-Ball: erst alle Vollen (1–7) oder Halben (9–15), dann die schwarze 8
//    neun     9-Ball: immer zuerst die kleinste Zahl treffen, wer die 9 versenkt, gewinnt
//    snooker  Rot, Farbe, Rot, Farbe … dann die Farben der Reihe nach
//
//  Regel-Varianten (regeln):
//    einfach  für den Anfang: wenige Fouls
//    kneipe   (nur 8-Ball) 8 ins gegenüberliegende Loch, nach Foul zwei Stöße
//    turnier  nahe an den offiziellen Regeln
//
//  Partie (als JSON speicherbar):
//    { art, regeln, kugeln: [{ n, x, y, weg }], amZug, stoesse, punkte: [0, 0], anstoss,
//      frei: 'kopf' | 'ueberall' | 'd' | null,   die weiße Kugel darf hier verschoben werden
//      wahl: null | { art, optionen },            nach einem Foul muss amZug etwas entscheiden
//      ende: null | { sieger, grund },
//      8-Ball:  gruppen: [null | 'voll' | 'halb'], ansage: Loch für die 8, letztesLoch: [], extra: 0 | 1
//      9-Ball:  fouls: [0, 0]                     Fouls hintereinander
//      Snooker: dran: 'rot' | 'farbe' | 2…7, freiball, serie, beste: [], davor, zurueckgelegt }
//
//  Kugelnummern: 0 = weiß, Pool 1–15, Snooker-Farben 22–27 (Wert + 20), rote 31–45
// ============================================================

import { B, H, R, setzeTisch } from './physik.js';

const DREIECK = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
const RAUTE = [[1], [2, 3], [4, 9, 5], [6, 7], [8]];
const KOPF = { x: 50, y: H / 2 }, FUSS = 146;

// ---------- Snooker-Tisch ----------
export const BAULK = 41.3, D_RADIUS = 16.4;
export const PUNKTE = {
  2: { x: BAULK, y: H / 2 + D_RADIUS }, 3: { x: BAULK, y: H / 2 - D_RADIUS }, 4: { x: BAULK, y: H / 2 },
  5: { x: 100, y: H / 2 }, 6: { x: 150, y: H / 2 }, 7: { x: 181.8, y: H / 2 },
};
export const FARBNAMEN = { 1: 'Rot', 2: 'Gelb', 3: 'Grün', 4: 'Braun', 5: 'Blau', 6: 'Pink', 7: 'Schwarz' };
export const istRot = (n) => n > 30;
export const wertVon = (n) => (istRot(n) ? 1 : n - 20);

export const tischFuer = (art) => (art === 'snooker' ? 'snooker' : 'pool');
const startplatz = (p) => (p.art === 'snooker' ? { x: BAULK - 4, y: H / 2 + 8 } : KOPF);
const kugel = (n, x, y) => ({ n, x, y, vx: 0, vy: 0, weg: false });

export function neuePartie({ art, regeln = 'einfach', anzahl = 15, rote = 6, spieler = 1 }) {
  setzeTisch(tischFuer(art));
  const p = {
    art, regeln, kugeln: [], amZug: 0, stoesse: 0, punkte: Array(spieler).fill(0),
    anstoss: true, frei: art === 'snooker' ? 'd' : 'kopf', wahl: null, ende: null,
  };
  if (art === 'acht') Object.assign(p, { gruppen: Array(spieler).fill(null), ansage: null, letztesLoch: Array(spieler).fill(null), extra: 0 });
  if (art === 'neun') p.fouls = Array(spieler).fill(0);
  if (art === 'snooker') Object.assign(p, { dran: 'rot', freiball: false, serie: 0, beste: Array(spieler).fill(0), davor: null, zurueckgelegt: 0 });
  baueAuf(p, anzahl, rote);
  return p;
}

function baueAuf(p, anzahl, rote) {
  p.kugeln = [{ ...kugel(0, 0, 0), ...startplatz(p) }];
  const wackel = () => (Math.random() - 0.5) * 0.05;   // damit nicht jeder Anstoß gleich läuft
  const setze = (reihen, x) => reihen.forEach((reihe, i) => reihe.forEach((n, q) => {
    p.kugeln.push(kugel(n, x + i * R * 1.745 + wackel(), H / 2 + (q - (reihe.length - 1) / 2) * (2 * R + 0.06) + wackel()));
  }));
  const dreieck = (nummern) => { const reihen = []; for (let i = 0; i < nummern.length; i += reihen.length) reihen.push(nummern.slice(i, i + reihen.length + 1)); return reihen; };
  if (p.art === 'neun') setze(RAUTE, FUSS);
  else if (p.art === 'snooker') {
    for (const [w, ort] of Object.entries(PUNKTE)) p.kugeln.push(kugel(20 + Number(w), ort.x, ort.y));
    setze(dreieck(Array.from({ length: rote }, (_, i) => 31 + i)), PUNKTE[6].x + 2 * R + 0.4);
  } else setze(dreieck(p.art === 'acht' ? DREIECK : Array.from({ length: anzahl }, (_, i) => i + 1)), FUSS);
}

export const gruppeVon = (n) => (n === 0 || n === 8 ? null : n < 8 ? 'voll' : 'halb');
export const weisse = (p) => p.kugeln[0];
const uebrig = (p) => p.kugeln.filter((k) => k.n && !k.weg);
export const restVon = (p, wer) => uebrig(p).filter((k) => p.gruppen[wer] && gruppeVon(k.n) === p.gruppen[wer]);
const roteDa = (p) => uebrig(p).some((k) => istRot(k.n));

/** Welche Kugeln darf der Spieler zuerst anspielen? */
export function erlaubte(p) {
  const da = uebrig(p);
  if (p.art === 'neun') return da.length ? [da.reduce((a, b) => (b.n < a.n ? b : a))] : [];
  if (p.art === 'snooker') return p.freiball ? da : ballOn(p);
  if (p.art !== 'acht') return da;
  const g = p.gruppen[p.amZug];
  if (!g) return p.anstoss ? da : da.filter((k) => k.n !== 8);
  const meine = da.filter((k) => gruppeVon(k.n) === g);
  return meine.length ? meine : da.filter((k) => k.n === 8);
}
/** Snooker: die Kugeln, die eigentlich dran sind (ohne Freiball) */
function ballOn(p) {
  return uebrig(p).filter((k) => (p.dran === 'rot' ? istRot(k.n) : p.dran === 'farbe' ? !istRot(k.n) : k.n === 20 + p.dran));
}

/** Spielt der Spieler gerade auf die 8? */
export const aufAcht = (p) => p.art === 'acht' && !p.anstoss && !!p.gruppen[p.amZug] && !restVon(p, p.amZug).length;
/** In welches Loch muss die 8? null = egal. Löcher 0–5, das gegenüberliegende ist 5 − i. */
export function achtLoch(p) {
  if (!aufAcht(p)) return null;
  if (p.regeln === 'turnier') return p.ansage;
  if (p.regeln === 'kneipe') return p.letztesLoch[p.amZug] === null ? null : 5 - p.letztesLoch[p.amZug];
  return null;
}

// ============================================================
//  PLÄTZE
// ============================================================
const ohneKugel = (p, x, y, ausser = 0) => p.kugeln.every((k) => k.n === ausser || k.weg || Math.hypot(k.x - x, k.y - y) > 2 * R + 0.1);

/** Darf die weiße Kugel hier liegen? */
export function platzFrei(p, x, y) {
  if (p.frei === 'd' && (x > BAULK || Math.hypot(x - BAULK, y - H / 2) > D_RADIUS)) return false;
  const rechts = p.frei === 'kopf' ? KOPF.x : B - R;
  return x >= R + 0.1 && x <= rechts && y >= R + 0.1 && y <= H - R - 0.1 && ohneKugel(p, x, y);
}
function weisseZurueck(p) {
  const s = startplatz(p);
  let ort = s;
  suche: for (let d = 0; d < 80; d += 0.8) for (let i = 0; i < 16; i++) {
    const x = s.x + Math.cos(i * Math.PI / 8) * d, y = s.y + Math.sin(i * Math.PI / 8) * d;
    if (platzFrei(p, x, y)) { ort = { x, y }; break suche; }
  }
  Object.assign(weisse(p), ort, { weg: false, vx: 0, vy: 0 });
}
/** Eine Kugel auf ihren Punkt zurücklegen. Ist er besetzt, rückt sie Richtung Fußbande (dann zurück). */
function aufbauen(p, n, orte) {
  const k = p.kugeln.find((q) => q.n === n);
  k.weg = true;
  let ort = orte.find((o) => ohneKugel(p, o.x, o.y, n));
  for (let d = 0; !ort && d < B; d += 0.25) for (const v of [1, -1]) {
    const x = orte[0].x + d * v;
    if (!ort && x > R && x < B - R && ohneKugel(p, x, orte[0].y, n)) ort = { x, y: orte[0].y };
  }
  Object.assign(k, ort ?? orte[0], { weg: false, vx: 0, vy: 0 });
}

/** Ist der gerade Weg für eine Kugel frei? */
export function wegFrei(p, x1, y1, x2, y2, ausser) {
  const ex = x2 - x1, ey = y2 - y1, l2 = ex * ex + ey * ey || 1;
  return p.kugeln.every((k) => {
    if (k.weg || ausser.includes(k.n)) return true;
    const t = Math.max(0, Math.min(1, ((k.x - x1) * ex + (k.y - y1) * ey) / l2));
    return Math.hypot(k.x - x1 - t * ex, k.y - y1 - t * ey) > 2 * R - 0.05;
  });
}
/** Snooker: Ist keine erlaubte Kugel an beiden Rändern gerade anspielbar? */
function istGesnookert(p) {
  const w = weisse(p), on = ballOn(p), nummern = [0, ...on.map((k) => k.n)];
  return on.length > 0 && on.every((k) => {
    const d = Math.hypot(k.x - w.x, k.y - w.y), qx = -(k.y - w.y) / d, qy = (k.x - w.x) / d;
    return [1, -1].some((v) => !wegFrei(p, w.x, w.y, k.x + qx * 1.98 * R * v, k.y + qy * 1.98 * R * v, nummern));
  });
}

// ============================================================
//  STOSS MITSCHREIBEN UND AUSWERTEN
// ============================================================
/** erste: zuerst getroffene Kugel, versenkt/loecher: Nummern und Löcher, bande: Kugel nach dem Treffer an der Bande */
export const neuerStoss = () => ({ erste: null, versenkt: [], loecher: [], bande: false, anBande: [] });
/** Als melde-Funktion von schritt() benutzen. */
export function schreibeMit(stoss, art, a, b) {
  if (art === 'stoss') { if (stoss.erste === null && (a.n === 0 || b.n === 0)) stoss.erste = a.n || b.n; }
  else if (art === 'loch') { stoss.versenkt.push(a.n); stoss.loecher.push(b); }
  else if (stoss.erste !== null) { stoss.bande = true; if (a.n && !stoss.anBande.includes(a.n)) stoss.anBande.push(a.n); }
}

/** Vor dem Stoß: Lage merken, damit sie beim Snooker zurückgelegt werden kann. */
export function vorDemStoss(p) {
  if (p.art === 'snooker' && p.regeln === 'turnier') p.davor = { kugeln: p.kugeln.map((k) => ({ ...k })), dran: p.dran, freiball: p.freiball };
}

/**
 * Nach dem Stoß. vorher = erlaubte Nummern vor dem Stoß.
 * Ändert die Partie und gibt { foul, text, klein, nochmal, neueGruppe } zurück.
 */
export function werteAus(p, stoss, vorher) {
  if (p.art === 'snooker') return werteSnooker(p, stoss, vorher);
  const ich = p.amZug, anderer = (ich + 1) % p.punkte.length;
  const weisseWeg = stoss.versenkt.includes(0);
  const versenkt = stoss.versenkt.filter((n) => n);
  const turnier = p.regeln === 'turnier', warAnstoss = p.anstoss, loch8 = achtLoch(p);
  let grund = weisseWeg ? 'Die Weiße ist im Loch.' : stoss.erste === null ? 'Keine Kugel getroffen.' : null;
  if (!grund && !vorher.includes(stoss.erste)) {
    grund = p.art === 'neun' ? `Zuerst musst du die ${vorher[0]} treffen.`
      : p.gruppen[ich] ? (stoss.erste === 8 ? 'Die 8 ist erst am Schluss dran.' : 'Zuerst die falsche Kugel getroffen.') : 'Die 8 ist noch nicht dran.';
  }
  const lahm = turnier && warAnstoss && !versenkt.length && stoss.anBande.length < 4;   // zu schwacher Anstoß
  if (!grund && turnier && !versenkt.length) {
    if (!warAnstoss && !stoss.bande) grund = 'Nach dem Treffer kam keine Kugel an die Bande.';
    else if (lahm && p.art === 'neun') grund = 'Beim Anstoß müssen 4 Kugeln an die Bande.';
  }
  p.anstoss = false;
  p.stoesse++;
  p.frei = null;
  const erg = { foul: !!grund, text: '', klein: '', nochmal: false };

  if (p.art === 'raeumen') {
    p.punkte[0] += versenkt.length;
    if (!uebrig(p).length) p.ende = { sieger: 0 };
    erg.nochmal = true;
    if (weisseWeg) { p.stoesse++; erg.text = 'Hoppla!'; erg.klein = 'Weiße im Loch: 1 Stoß extra.'; } else erg.foul = false;
  } else if (p.art === 'jagd') {
    // Bei einem Foul bekommt der andere die versenkten Kugeln
    p.punkte[grund ? anderer : ich] += versenkt.length;
    erg.nochmal = !grund && versenkt.length > 0;
    const rest = uebrig(p).length, [a, b] = p.punkte;
    if (!rest || Math.abs(a - b) > rest) p.ende = { sieger: a === b ? -1 : a > b ? 0 : 1 };
  } else if (p.art === 'neun') {
    if (versenkt.includes(9)) {
      if (!grund) { p.ende = { sieger: ich, grund: 'Die 9 ist drin!' }; return erg; }
      aufbauen(p, 9, [{ x: FUSS, y: H / 2 }]);
    }
    p.fouls[ich] = grund ? p.fouls[ich] + 1 : 0;
    if (turnier && p.fouls[ich] >= 3) { p.ende = { sieger: anderer, grund: `Drei Fouls hintereinander. ${grund}` }; return erg; }
    if (turnier && p.fouls[ich] === 2) grund += ' Noch ein Foul und das Spiel ist verloren!';
    erg.nochmal = !grund && versenkt.length > 0;
  } else {
    if (versenkt.includes(8) && warAnstoss) {
      // Beim Anstoß gefallen: Die 8 kommt zurück auf den Tisch
      aufbauen(p, 8, [{ x: FUSS, y: H / 2 }]);
      versenkt.splice(versenkt.indexOf(8), 1);
    } else if (versenkt.includes(8)) {
      const dran = vorher.length === 1 && vorher[0] === 8;
      const richtig = loch8 === null || stoss.loecher[stoss.versenkt.indexOf(8)] === loch8;
      const durfte = dran && !grund && richtig;
      p.ende = { sieger: durfte ? ich : anderer, grund: durfte ? 'Die 8 ist drin!' : grund ? `Die 8 ist drin, aber: ${grund}` : !dran ? 'Die 8 ist zu früh gefallen.' : 'Die 8 ist im falschen Loch gelandet.' };
      return erg;
    }
    if (!p.gruppen[ich] && !grund && versenkt.length && !warAnstoss) {
      p.gruppen[ich] = gruppeVon(versenkt[0]);
      p.gruppen[anderer] = p.gruppen[ich] === 'voll' ? 'halb' : 'voll';
      erg.neueGruppe = p.gruppen[ich];
    }
    // Für die Kneipenregel: Wo ist die letzte eigene Kugel gefallen?
    stoss.versenkt.forEach((n, i) => p.gruppen.forEach((g, wer) => { if (n && g && gruppeVon(n) === g) p.letztesLoch[wer] = stoss.loecher[i]; }));
    erg.nochmal = !grund && versenkt.some((n) => !p.gruppen[ich] || gruppeVon(n) === p.gruppen[ich]);
    if (!grund && !erg.nochmal && p.extra) { p.extra = 0; erg.nochmal = true; erg.text = 'Zweiter Stoß'; erg.klein = 'Du darfst wegen des Fouls nochmal.'; } else if (!erg.nochmal) p.extra = 0;
    p.ansage = null;
  }

  if (erg.foul && !erg.text) { erg.text = 'Foul!'; erg.klein = grund; }
  // Nach einem Foul darf die Weiße hingelegt werden. In der Kneipe nur, wenn sie im Loch war.
  if (erg.foul) p.frei = p.regeln === 'kneipe' && p.art === 'acht' ? (weisseWeg ? 'kopf' : null) : turnier && warAnstoss && p.art === 'acht' ? 'kopf' : 'ueberall';
  if (weisseWeg) weisseZurueck(p);
  if (!erg.nochmal && !p.ende) p.amZug = anderer;
  if (erg.foul && p.art === 'acht' && p.regeln === 'kneipe' && !aufAcht(p)) { p.extra = 1; erg.klein += ' Der andere hat zwei Stöße.'; }
  if (!erg.foul && lahm && p.art === 'acht') {
    p.wahl = { art: 'anstoss', optionen: ['selbst', 'neu'] };
    erg.text = 'Zu schwacher Anstoß';
    erg.klein = 'Es müssen 4 Kugeln an die Bande kommen.';
  }
  return erg;
}

function werteSnooker(p, stoss, vorher) {
  const ich = p.amZug, anderer = (ich + 1) % p.punkte.length, allein = p.punkte.length === 1;
  const weisseWeg = stoss.versenkt.includes(0), erste = stoss.erste;
  const versenkt = stoss.versenkt.filter((n) => n);
  const trifft = erste !== null && vorher.includes(erste);
  const wertDran = p.dran === 'rot' ? 1 : p.dran === 'farbe' ? (trifft ? wertVon(erste) : 0) : p.dran;
  // Diese Kugeln dürfen fallen (beim Freiball zählt die angespielte Kugel mit)
  const darf = (n) => (p.dran === 'rot' && istRot(n)) || n === 20 + p.dran || ((p.dran === 'farbe' || p.freiball) && n === erste);
  const falsche = versenkt.filter((n) => !darf(n));

  let grund = null;
  if (weisseWeg) grund = 'Die Weiße ist im Loch.';
  else if (erste === null) grund = 'Keine Kugel getroffen.';
  else if (!trifft) grund = `${FARBNAMEN[wertVon(erste)]} war nicht dran.`;
  else if (falsche.length) grund = `${FARBNAMEN[wertVon(falsche[0])]} durfte nicht fallen.`;

  const erg = { foul: !!grund, text: '', klein: '', nochmal: false };
  const richtige = grund ? [] : versenkt;
  const farbeFertig = typeof p.dran === 'number' && richtige.includes(20 + p.dran);
  const nurSchwarz = p.dran === 7;
  p.anstoss = false;
  p.stoesse++;
  p.frei = weisseWeg ? 'd' : null;

  if (grund) {
    const strafe = p.dran === 'farbe' && erste !== null && istRot(erste) ? 7
      : Math.max(4, wertDran, trifft || erste === null ? 0 : wertVon(erste), ...falsche.map(wertVon));
    if (allein) p.punkte[0] = Math.max(0, p.punkte[0] - strafe); else p.punkte[anderer] += strafe;
    erg.text = 'Foul!';
    erg.klein = `${grund} ${allein ? `${strafe} Punkte weg.` : `${strafe} Punkte für den anderen.`}`;
    p.serie = 0;
  } else if (richtige.length) {
    const plus = p.dran === 'rot' ? richtige.length : wertDran;
    p.punkte[ich] += plus;
    p.serie += plus;
    p.beste[ich] = Math.max(p.beste[ich], p.serie);
    erg.nochmal = true;
    erg.plus = plus;
  } else p.serie = 0;

  // Farben kommen zurück auf ihren Punkt, außer am Schluss die richtig versenkte
  for (const n of versenkt.filter((k) => !istRot(k) && !(farbeFertig && k === 20 + p.dran)).sort((a, b) => b - a)) {
    aufbauen(p, n, [PUNKTE[n - 20], ...[7, 6, 5, 4, 3, 2].map((w) => PUNKTE[w])]);
  }
  // Was ist als Nächstes dran?
  const dranVorher = p.dran;
  if (farbeFertig) p.dran = p.dran + 1;
  else if (p.dran === 'rot' && richtige.length) p.dran = 'farbe';
  else if (typeof p.dran !== 'number') p.dran = roteDa(p) ? 'rot' : 2;
  p.freiball = false;

  // Ende: Schwarz ist gefallen, Foul auf Schwarz oder uneinholbarer Vorsprung
  if (p.dran === 8 || (nurSchwarz && !allein && grund)) {
    if (!allein && p.punkte[0] === p.punkte[1]) {
      p.dran = 7;
      aufbauen(p, 27, [PUNKTE[7]]);
      p.amZug = Math.random() < 0.5 ? 0 : 1;
      p.frei = 'd';
      weisseZurueck(p);
      p.serie = 0;
      return { foul: false, nochmal: false, text: 'Gleichstand!', klein: 'Die Schwarze kommt zurück und entscheidet.' };
    }
    p.ende = { sieger: allein ? 0 : p.punkte[0] > p.punkte[1] ? 0 : 1 };
    return erg;
  }
  if (!allein && p.dran === 7 && Math.abs(p.punkte[0] - p.punkte[1]) > 7) {
    p.ende = { sieger: p.punkte[0] > p.punkte[1] ? 0 : 1, grund: 'Der Vorsprung ist mit der Schwarzen nicht mehr aufzuholen.' };
    return erg;
  }
  if (weisseWeg) weisseZurueck(p);
  if (allein) { erg.nochmal = true; return erg; }
  if (!erg.nochmal) p.amZug = anderer;

  if (grund) {
    if (!weisseWeg && istGesnookert(p)) { p.freiball = true; erg.klein += ' Freiball!'; }
    if (p.regeln === 'turnier') {
      const miss = !trifft && p.davor && p.zurueckgelegt < 3;
      if (p.davor) p.davor.dran = dranVorher;
      p.wahl = { art: 'foul', optionen: miss ? ['selbst', 'nochmal', 'zurueck'] : ['selbst', 'nochmal'] };
      if (miss) erg.klein += ' Und ein Miss.';
    }
  } else p.zurueckgelegt = 0;
  return erg;
}

/** Entscheidung nach einem Foul ausführen. */
export function entscheide(p, was) {
  p.wahl = null;
  const anderer = (p.amZug + 1) % p.punkte.length;
  if (was === 'selbst') { p.zurueckgelegt = 0; return; }
  if (was === 'neu') {
    p.anstoss = true;
    p.frei = 'kopf';
    baueAuf(p, 15, 0);
  } else {
    p.amZug = anderer;
    p.freiball = false;
    if (was === 'zurueck' && p.davor) {
      p.zurueckgelegt++;
      p.kugeln = p.davor.kugeln.map((k) => ({ ...k }));
      p.dran = p.davor.dran;
      p.freiball = p.davor.freiball;
      p.frei = null;
    }
  }
}

/** Snooker: So viele Punkte liegen höchstens noch auf dem Tisch. */
export function restPunkte(p) {
  if (typeof p.dran === 'number') { let s = 0; for (let w = p.dran; w <= 7; w++) s += w; return s; }
  return uebrig(p).filter((k) => istRot(k.n)).length * 8 + 27 + (p.dran === 'farbe' ? 7 : 0);
}
