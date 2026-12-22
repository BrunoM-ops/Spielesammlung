// ============================================================
//  DARTS – Regeln (ohne Anzeige)
//
//  Maße in Millimetern, Mitte der Scheibe = (0, 0), y zeigt nach unten.
//  Die Ringe sind etwas breiter als bei einer echten Scheibe,
//  damit Kinder sie besser treffen.
//
//  Sieben Spiele (variante):
//    jagd      Punktejagd: feste Zahl an Runden, die meisten Punkte gewinnen
//    runter    Auszählen (X01): von 101/301/501/701 genau auf 0
//                rein: 'egal' | 'doppel'              (Double In)
//                raus: 'egal' | 'doppel' | 'master'   (Double Out, Master Out = Doppel oder Dreifach)
//    cricket   15 bis 20 und Mitte je dreimal treffen; werten: 'punkte' | 'ohne'
//    uhr       Rund um die Uhr: 1, 2, 3 … der Reihe nach; ring: 'egal' | 'doppel' | 'dreifach'
//    shanghai  Runde 1 zählt nur die 1, Runde 2 nur die 2 …
//    halb      Halbieren: jede Runde ein Auftrag, wer ihn verpasst, verliert die Hälfte
//    bob       Bobs 27: Doppel 1 bis 20 und Mitte, verpasste Doppel kosten Punkte
//
//  Partie (als JSON speicherbar):
//    { variante, laenge, rein, raus, ring, werten, amZug, wurf: [Treffer], wechsel, ende,
//      spieler: [ { punkte, rest, drin, ziel, marken, pfeile, runden: [zahl] } ] }
//  Jeder Treffer bekommt „wert“: was er in diesem Spiel zählt.
// ============================================================

export const ZAHLEN = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export const BULL = 9, BULL_RING = 19;
export const DREI = [95, 108], DOPPEL = [157, 170];
export const PFEILE = 3;

/** Was trifft ein Pfeil an der Stelle (x, y)? */
export function bewerte(x, y) {
  const r = Math.hypot(x, y);
  if (r <= BULL) return { zahl: 25, faktor: 2, punkte: 50, name: 'Mitte' };
  if (r <= BULL_RING) return { zahl: 25, faktor: 1, punkte: 25, name: '25' };
  if (r > DOPPEL[1]) return { zahl: 0, faktor: 0, punkte: 0, name: 'Daneben' };
  const winkel = (Math.atan2(x, -y) * 180) / Math.PI;           // 0 = oben, im Uhrzeigersinn
  const zahl = ZAHLEN[Math.floor(((winkel + 360 + 9) % 360) / 18)];
  const faktor = r >= DOPPEL[0] ? 2 : r >= DREI[0] && r <= DREI[1] ? 3 : 1;
  return { zahl, faktor, punkte: zahl * faktor, name: ['', '', 'Doppel ', 'Dreifach '][faktor] + zahl };
}

/** Mitte eines Feldes, z. B. feldMitte(20, 3) = Dreifach-20. */
export function feldMitte(zahl, faktor = 1) {
  if (zahl === 25) return faktor === 2 ? { x: 0, y: 0 } : { x: 0, y: -(BULL + BULL_RING) / 2 };
  const r = faktor === 3 ? (DREI[0] + DREI[1]) / 2 : faktor === 2 ? (DOPPEL[0] + DOPPEL[1]) / 2 : (DREI[1] + DOPPEL[0]) / 2;
  const w = (ZAHLEN.indexOf(zahl) * 18 * Math.PI) / 180;
  return { x: Math.sin(w) * r, y: -Math.cos(w) * r };
}

export const CRICKET = [20, 19, 18, 17, 16, 15, 25];
/** Aufträge beim Halbieren. zahl 0 = jede Zahl, faktor 1 = ganzes Feld. */
export const HALB = [[15, 1], [16, 1], [0, 2], [17, 1], [18, 1], [0, 3], [19, 1], [20, 1], [25, 1]].map(([zahl, faktor]) => ({ zahl, faktor }));

export function neuePartie({ variante, laenge = 0, rein = 'egal', raus = 'egal', ring = 'egal', werten = 'punkte', anzahl = 1 }) {
  return {
    variante, rein, raus, ring, werten, amZug: 0, wurf: [], wechsel: false, ende: null,
    laenge: variante === 'halb' ? HALB.length : variante === 'bob' ? 21 : laenge,
    spieler: Array.from({ length: anzahl }, () => ({
      punkte: { halb: 40, bob: 27 }[variante] ?? 0,
      rest: variante === 'runter' ? laenge : 0,
      drin: rein !== 'doppel',
      ziel: 1, marken: {}, pfeile: 0, runden: [],
    })),
  };
}

/** Ältere Zwischenstände (vor Cricket und Double In) auf das neue Format bringen. */
export function ergaenze(p) {
  p.rein ??= 'egal';
  p.raus ??= p.doppel ? 'doppel' : 'egal';
  p.ring ??= 'egal';
  p.werten ??= 'punkte';
  for (const s of p.spieler) { s.drin ??= true; s.marken ??= {}; }
  for (const t of p.wurf) t.wert ??= p.variante === 'uhr' ? (t.gezaehlt ? 1 : 0) : t.punkte;
  return p;
}

const letztesZiel = (p) => (p.laenge >= 20 ? 21 : p.laenge);     // 21 steht für die Mitte
export const zielName = (z) => (z === 21 ? 'Mitte' : String(z));

/** Welches Feld ist gerade dran? { zahl, faktor } oder null. zahl 0 = jede Zahl, faktor 1 = ganzes Feld. */
export function gesucht(p, wer = p.amZug) {
  const s = p.spieler[wer];
  const runde = Math.min(p.laenge, s.runden.length + (p.wechsel || p.ende ? 0 : 1));
  if (p.variante === 'uhr') {
    if (s.ziel === 21) return { zahl: 25, faktor: p.ring === 'doppel' ? 2 : 1 };
    return { zahl: s.ziel, faktor: { egal: 1, doppel: 2, dreifach: 3 }[p.ring] };
  }
  if (p.variante === 'shanghai') return { zahl: runde, faktor: 1 };
  if (p.variante === 'halb') return HALB[runde - 1];
  if (p.variante === 'bob') return { zahl: runde === 21 ? 25 : runde, faktor: 2 };
  if (p.variante === 'runter' && !s.drin) return { zahl: 0, faktor: 2 };
  return null;
}
const passt = (t, z) => t.punkte > 0 && (z.zahl === 0 || t.zahl === z.zahl) && (z.faktor === 1 || t.faktor === z.faktor);
const zu = (s, zahl) => (s.marken[zahl] ?? 0) >= 3;
const summe = (p) => p.wurf.reduce((a, t) => a + t.wert, 0);

/** Trägt einen Pfeil ein. Gibt zurück, was passiert ist:
 *  'treffer' | 'daneben' | 'ueberworfen' | 'fertig' | 'shanghai' */
export function wirf(p, treffer) {
  if (p.ende || p.wechsel) return null;
  const s = p.spieler[p.amZug];
  const ziel = gesucht(p);
  p.wurf.push(treffer);
  s.pfeile++;
  treffer.wert = 0;
  let was = 'daneben';

  if (p.variante === 'jagd') {
    s.punkte += treffer.wert = treffer.punkte;
    if (treffer.punkte) was = 'treffer';
  } else if (p.variante === 'runter') {
    if (!s.drin && treffer.faktor === 2) s.drin = true;
    if (s.drin && treffer.punkte) {
      const neu = s.rest - treffer.punkte;
      const schluss = p.raus === 'egal' || treffer.faktor === 2 || (p.raus === 'master' && treffer.faktor === 3);
      // Bei Double Out und Master Out kommt man von 1 nicht mehr auf 0
      if (neu < 0 || (neu === 0 && !schluss) || (neu === 1 && p.raus !== 'egal')) {
        s.rest += summe(p);          // Überworfen: Die ganze Runde zählt nicht
        s.runden.push(0);
        p.wechsel = true;
        return 'ueberworfen';
      }
      s.rest = neu;
      treffer.wert = treffer.punkte;
      was = neu === 0 ? 'fertig' : 'treffer';
    }
  } else if (p.variante === 'cricket') {
    if (CRICKET.includes(treffer.zahl)) {
      const andere = p.spieler.filter((x) => x !== s);
      for (let i = 0; i < treffer.faktor; i++) {
        if (!zu(s, treffer.zahl)) s.marken[treffer.zahl] = (s.marken[treffer.zahl] ?? 0) + 1;
        else if (p.werten === 'punkte' && andere.some((x) => !zu(x, treffer.zahl))) s.punkte += treffer.zahl;
        else continue;
        treffer.wert++;
      }
      if (treffer.wert) was = 'treffer';
      if (CRICKET.every((z) => zu(s, z)) && andere.every((x) => s.punkte >= x.punkte)) was = 'fertig';
    }
  } else if (passt(treffer, ziel)) {
    was = 'treffer';
    if (p.variante === 'uhr') {
      treffer.wert = 1;
      s.punkte++;
      if (s.ziel >= letztesZiel(p)) was = 'fertig';
      else s.ziel++;
    } else {
      s.punkte += treffer.wert = treffer.punkte;
      // Einfach, Doppel und Dreifach in einer Runde = Shanghai, sofort gewonnen
      if (p.variante === 'shanghai' && new Set(p.wurf.filter((t) => t.wert).map((t) => t.faktor)).size === 3) was = 'shanghai';
    }
  }

  if (was === 'fertig' || was === 'shanghai') {
    s.runden.push(summe(p));
    p.ende = { sieger: p.amZug, shanghai: was === 'shanghai' };
  } else if (p.wurf.length >= PFEILE) {
    let runde = summe(p);
    if (!runde && p.variante === 'halb') runde = -Math.floor(s.punkte / 2);
    if (!runde && p.variante === 'bob') runde = -2 * ziel.zahl;
    if (runde < 0) s.punkte += runde;
    s.runden.push(runde);
    p.wechsel = true;
  }
  return was;
}

/** Pfeile herausziehen, der Nächste ist dran (oder das Spiel ist aus). */
export function naechster(p) {
  // Bobs 27: Wer unter 0 rutscht, ist raus
  const raus = p.variante === 'bob' && p.spieler[p.amZug].punkte < 0;
  if (raus) { p.ende = { sieger: p.spieler.length > 1 ? 1 - p.amZug : 0, raus: true }; return; }
  p.wechsel = false;
  p.wurf = [];
  p.amZug = (p.amZug + 1) % p.spieler.length;
  if (['jagd', 'shanghai', 'halb', 'bob'].includes(p.variante) && p.spieler.every((s) => s.runden.length >= p.laenge)) {
    const beste = Math.max(...p.spieler.map((s) => s.punkte));
    const vorn = p.spieler.map((s, i) => i).filter((i) => p.spieler[i].punkte === beste);
    p.ende = { sieger: vorn.length > 1 ? -1 : vorn[0] };
  }
}

// ---------- Sterne, wenn man allein spielt ----------
export function sterne(p) {
  const s = p.spieler[0];
  if (p.ende?.shanghai) return 3;
  // [3 Sterne, 2 Sterne]: so viele Punkte braucht man
  const punkte = {
    jagd: [p.laenge * 72, p.laenge * 42],
    shanghai: p.laenge >= 20 ? [520, 320] : [70, 40],
    halb: [400, 150],
    bob: [400, 0],
  }[p.variante];
  if (punkte) return s.punkte >= punkte[0] ? 3 : s.punkte >= punkte[1] ? 2 : 1;
  // … oder so wenige Pfeile
  const extra = (p.rein !== 'egal') + (p.raus !== 'egal');
  const mal = { egal: 1, doppel: 2, dreifach: 2.5 }[p.ring];
  const [drei, zwei] = {
    runter: { 101: [6, 12], 301: [15, 27], 501: [21, 39], 701: [30, 54] }[p.laenge]?.map((n, i) => n + extra * (i ? 6 : 3)),
    uhr: (p.laenge >= 20 ? [28, 48] : [14, 24]).map((n) => n * mal),
    cricket: [18, 33],
  }[p.variante];
  return s.pfeile <= drei ? 3 : s.pfeile <= zwei ? 2 : 1;
}

// ---------- Rechen-Tipp: So kommst du auf 0 ----------
const FELDER = [
  ...Array.from({ length: 20 }, (_, i) => ({ zahl: 20 - i, faktor: 1, muehe: 1 })),
  ...Array.from({ length: 20 }, (_, i) => ({ zahl: 20 - i, faktor: 2, muehe: 4 })),
  { zahl: 25, faktor: 1, muehe: 4.5 }, { zahl: 25, faktor: 2, muehe: 5 },
  ...Array.from({ length: 20 }, (_, i) => ({ zahl: 20 - i, faktor: 3, muehe: 4.2 })),
].map((f) => ({ ...f, punkte: f.zahl * f.faktor }));

/** Leichtester Weg von „rest“ auf 0 mit höchstens n Pfeilen – oder null. */
export function wegZurNull(rest, n, raus = 'egal') {
  const schluss = (f) => raus === 'egal' || f.faktor === 2 || (raus === 'master' && f.faktor === 3);
  let bester = null;
  const suche = (r, uebrig, weg, muehe) => {
    if (bester && muehe >= bester.muehe) return;
    for (const f of FELDER) {
      if (f.punkte > r) continue;
      if (f.punkte === r && schluss(f)) {
        if (!bester || muehe + f.muehe < bester.muehe) bester = { weg: [...weg, f], muehe: muehe + f.muehe };
      } else if (uebrig > 1 && r - f.punkte > (raus === 'egal' ? 0 : 1)) suche(r - f.punkte, uebrig - 1, [...weg, f], muehe + f.muehe + 1.5);
    }
  };
  if (rest > 0 && rest <= n * 60) suche(rest, n, [], 0);
  return bester?.weg ?? null;
}

export const feldName = (f) => (f.zahl === 25 ? (f.faktor === 2 ? 'Mitte' : '25') : ['', '', 'D', 'T'][f.faktor] + f.zahl);

// ---------- Computer ----------
const STREUUNG = { 1: 40, 2: 23, 3: 14 };
const glocke = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

/** Wohin wirft der Computer? */
export function computerWurf(p, stufe) {
  const s = p.spieler[p.amZug], anderer = p.spieler[1 - p.amZug];
  const auftrag = gesucht(p);
  let ziel;
  if (auftrag) {
    // zahl 0 = beliebiges Doppel oder Dreifach: die 20 ist die beste
    ziel = feldMitte(auftrag.zahl || 20, auftrag.zahl === 25 ? 2 : auftrag.faktor);
  } else if (p.variante === 'cricket') {
    // Liegt er hinten, sammelt er Punkte auf einer Zahl, die beim Gegner noch offen ist
    const melken = p.werten === 'punkte' && s.punkte < anderer.punkte && CRICKET.find((z) => zu(s, z) && !zu(anderer, z));
    const zahl = melken || CRICKET.find((z) => !zu(s, z)) || 20;
    ziel = feldMitte(zahl, zahl === 25 ? 2 : stufe === 3 ? 3 : 1);
  } else {
    const weg = p.variante === 'runter' && s.rest <= 170 ? wegZurNull(s.rest, PFEILE - p.wurf.length, p.raus) : null;
    if (weg) ziel = feldMitte(weg[0].zahl, weg[0].faktor);
    else if (p.variante === 'runter' && s.rest < 60) ziel = feldMitte(s.rest % 2 ? 1 : 2, 1);
    else ziel = stufe === 1 ? { x: 0, y: 0 } : stufe === 2 ? feldMitte(20, 1) : feldMitte(20, 3);
  }
  return { x: ziel.x + glocke() * STREUUNG[stufe], y: ziel.y + glocke() * STREUUNG[stufe] };
}
