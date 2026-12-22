// ============================================================
//  DARTS – Regeln (ohne Anzeige)
//
//  Maße in Millimetern, Mitte der Scheibe = (0, 0), y zeigt nach unten.
//  Die Ringe sind etwas breiter als bei einer echten Scheibe,
//  damit Kinder sie besser treffen.
//
//  Drei Spiele:
//    jagd     Punktejagd: feste Zahl an Runden, die meisten Punkte gewinnen
//    runter   Auszählen: von 101/301/501 genau auf 0
//    uhr      Rund um die Uhr: 1, 2, 3 … der Reihe nach treffen
//
//  Partie (als JSON speicherbar):
//    { variante, laenge, doppel, amZug, wurf: [Treffer], wechsel, ende,
//      spieler: [ { punkte, rest, ziel, pfeile, runden: [zahl] } ] }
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

export function neuePartie({ variante, laenge, doppel = false, anzahl = 1 }) {
  return {
    variante, laenge, doppel, amZug: 0, wurf: [], wechsel: false, ende: null,
    spieler: Array.from({ length: anzahl }, () => ({ punkte: 0, rest: variante === 'runter' ? laenge : 0, ziel: 1, pfeile: 0, runden: [] })),
  };
}

const letztesZiel = (p) => (p.laenge >= 20 ? 21 : p.laenge);     // 21 steht für die Mitte
export const zielName = (z) => (z === 21 ? 'Mitte' : String(z));

/** Trägt einen Pfeil ein. Gibt zurück, was passiert ist: 'treffer' | 'daneben' | 'ueberworfen' | 'fertig' */
export function wirf(p, treffer) {
  if (p.ende || p.wechsel) return null;
  const s = p.spieler[p.amZug];
  p.wurf.push(treffer);
  s.pfeile++;
  let was = treffer.punkte ? 'treffer' : 'daneben';

  if (p.variante === 'jagd') {
    s.punkte += treffer.punkte;
  } else if (p.variante === 'runter') {
    const neu = s.rest - treffer.punkte;
    const erlaubt = p.doppel ? (neu === 0 ? treffer.faktor === 2 : neu >= 2) : neu >= 0;
    if (!erlaubt) {
      // Überworfen: Die ganze Runde zählt nicht
      s.rest += p.wurf.slice(0, -1).reduce((a, t) => a + t.punkte, 0);
      s.runden.push(0);
      p.wechsel = true;
      return 'ueberworfen';
    }
    s.rest = neu;
    if (neu === 0) was = 'fertig';
  } else {
    const gesucht = s.ziel === 21 ? 25 : s.ziel;
    was = treffer.zahl === gesucht ? 'treffer' : 'daneben';
    if (was === 'treffer') {
      treffer.gezaehlt = true;
      s.punkte++;
      if (s.ziel >= letztesZiel(p)) was = 'fertig';
      else s.ziel++;
    }
  }

  if (was === 'fertig') {
    rundeNotieren(p);
    p.ende = { sieger: p.amZug };
  } else if (p.wurf.length >= PFEILE) {
    rundeNotieren(p);
    p.wechsel = true;
  }
  return was;
}

function rundeNotieren(p) {
  const s = p.spieler[p.amZug];
  s.runden.push(p.variante === 'uhr' ? p.wurf.filter((t) => t.gezaehlt).length : p.wurf.reduce((a, t) => a + t.punkte, 0));
}

/** Pfeile herausziehen, der Nächste ist dran (oder das Spiel ist aus). */
export function naechster(p) {
  p.wechsel = false;
  p.wurf = [];
  p.amZug = (p.amZug + 1) % p.spieler.length;
  if (p.variante === 'jagd' && p.spieler.every((s) => s.runden.length >= p.laenge)) {
    const beste = Math.max(...p.spieler.map((s) => s.punkte));
    const vorn = p.spieler.map((s, i) => i).filter((i) => p.spieler[i].punkte === beste);
    p.ende = { sieger: vorn.length > 1 ? -1 : vorn[0] };
  }
}

// ---------- Rechen-Tipp: So kommst du auf 0 ----------
const FELDER = [
  ...Array.from({ length: 20 }, (_, i) => ({ zahl: 20 - i, faktor: 1, muehe: 1 })),
  ...Array.from({ length: 20 }, (_, i) => ({ zahl: 20 - i, faktor: 2, muehe: 4 })),
  { zahl: 25, faktor: 1, muehe: 4.5 }, { zahl: 25, faktor: 2, muehe: 5 },
  ...Array.from({ length: 20 }, (_, i) => ({ zahl: 20 - i, faktor: 3, muehe: 4.2 })),
].map((f) => ({ ...f, punkte: f.zahl * f.faktor }));

/** Leichtester Weg von „rest“ auf 0 mit höchstens n Pfeilen – oder null. */
export function wegZurNull(rest, n, doppel) {
  let bester = null;
  const suche = (r, uebrig, weg, muehe) => {
    if (bester && muehe >= bester.muehe) return;
    for (const f of FELDER) {
      if (f.punkte > r) continue;
      if (f.punkte === r && (!doppel || f.faktor === 2)) {
        if (!bester || muehe + f.muehe < bester.muehe) bester = { weg: [...weg, f], muehe: muehe + f.muehe };
      } else if (uebrig > 1 && r - f.punkte > (doppel ? 1 : 0)) suche(r - f.punkte, uebrig - 1, [...weg, f], muehe + f.muehe + 1.5);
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
  const s = p.spieler[p.amZug];
  let ziel;
  if (p.variante === 'uhr') ziel = s.ziel === 21 ? feldMitte(25, 2) : feldMitte(s.ziel, 1);
  else {
    const weg = p.variante === 'runter' && s.rest <= 100 ? wegZurNull(s.rest, PFEILE - p.wurf.length, p.doppel) : null;
    if (weg) ziel = feldMitte(weg[0].zahl, weg[0].faktor);
    else if (p.variante === 'runter' && s.rest < 60) ziel = feldMitte(1, 1);
    else ziel = stufe === 1 ? { x: 0, y: 0 } : stufe === 2 ? feldMitte(20, 1) : feldMitte(20, 3);
  }
  return { x: ziel.x + glocke() * STREUUNG[stufe], y: ziel.y + glocke() * STREUUNG[stufe] };
}
