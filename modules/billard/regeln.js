// ============================================================
//  BILLARD – Spielregeln und Computergegner
//
//  Drei Spiele:
//    raeumen  Abräumen (allein): alle Kugeln mit möglichst wenig Stößen versenken
//    jagd     Kugeljagd: jede versenkte Kugel zählt 1 Punkt
//    acht     8-Ball: erst alle Vollen (1–7) oder Halben (9–15), dann die schwarze 8
//             (einfach gehalten: Man muss das Loch für die 8 nicht ansagen)
//
//  Partie (als JSON speicherbar):
//    { art, kugeln: [{ n, x, y, weg }], amZug, stoesse, punkte: [0, 0],
//      gruppen: [null | 'voll' | 'halb', …], anstoss, frei: 'kopf' | 'ueberall' | null, ende }
//    frei = die weiße Kugel darf verschoben werden
// ============================================================

import { B, H, R, ZIELE, schritt, inBewegung, tempo, strahl } from './physik.js';

export const START = { x: 50, y: H / 2 };
const DREIECK = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];

export function neuePartie({ art, anzahl = 15, spieler = 1 }) {
  const nummern = art === 'acht' ? DREIECK : Array.from({ length: anzahl }, (_, i) => i + 1);
  const kugeln = [{ n: 0, ...START, vx: 0, vy: 0, weg: false }];
  const wackel = () => (Math.random() - 0.5) * 0.05;   // damit nicht jeder Anstoß gleich läuft
  for (let reihe = 0, i = 0; i < nummern.length; reihe++) {
    for (let q = 0; q <= reihe && i < nummern.length; q++, i++) {
      kugeln.push({ n: nummern[i], x: 146 + reihe * (R * 1.745) + wackel(), y: H / 2 + (q - reihe / 2) * (2 * R + 0.06) + wackel(), vx: 0, vy: 0, weg: false });
    }
  }
  return {
    art, kugeln, amZug: 0, stoesse: 0, punkte: Array(spieler).fill(0),
    gruppen: Array(spieler).fill(null), anstoss: true, frei: 'kopf', ende: null,
  };
}

export const gruppeVon = (n) => (n === 0 || n === 8 ? null : n < 8 ? 'voll' : 'halb');
export const weisse = (p) => p.kugeln[0];
const uebrig = (p) => p.kugeln.filter((k) => k.n && !k.weg);
export const restVon = (p, wer) => uebrig(p).filter((k) => p.gruppen[wer] && gruppeVon(k.n) === p.gruppen[wer]);

/** Welche Kugeln darf der Spieler zuerst anspielen? */
export function erlaubte(p) {
  const da = uebrig(p);
  if (p.art !== 'acht') return da;
  const g = p.gruppen[p.amZug];
  if (!g) return p.anstoss ? da : da.filter((k) => k.n !== 8);
  const meine = da.filter((k) => gruppeVon(k.n) === g);
  return meine.length ? meine : da.filter((k) => k.n === 8);
}

/** Darf die weiße Kugel hier liegen? */
export function platzFrei(p, x, y) {
  const rechts = p.frei === 'kopf' ? START.x : B - R;
  return x >= R + 0.1 && x <= rechts && y >= R + 0.1 && y <= H - R - 0.1
    && p.kugeln.every((k) => !k.n || k.weg || Math.hypot(k.x - x, k.y - y) > 2 * R + 0.1);
}
function freierPlatz(p, x, y) {
  for (let d = 0; d < 80; d += 1.5) for (const v of [1, -1]) for (const [ax, ay] of [[1, 0], [0, 1]]) if (platzFrei(p, x + ax * d * v, y + ay * d * v)) return { x: x + ax * d * v, y: y + ay * d * v };
  return { x, y };
}

/**
 * Nach dem Stoß. stoss = { erste: Nummer|null, versenkt: [Nummern] }, vorher = erlaubte Nummern vor dem Stoß.
 * Ändert die Partie und gibt { foul, text, klein, nochmal } zurück.
 */
export function werteAus(p, stoss, vorher) {
  const ich = p.amZug, anderer = (ich + 1) % p.punkte.length;
  const w = weisse(p);
  const weisseWeg = stoss.versenkt.includes(0);
  const versenkt = stoss.versenkt.filter((n) => n);
  let grund = weisseWeg ? 'Die Weiße ist im Loch.' : stoss.erste === null ? 'Keine Kugel getroffen.' : null;
  if (!grund && !vorher.includes(stoss.erste)) grund = p.gruppen[ich] ? (stoss.erste === 8 ? 'Die 8 ist erst am Schluss dran.' : 'Zuerst die falsche Kugel getroffen.') : 'Die 8 ist noch nicht dran.';
  const warAnstoss = p.anstoss;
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
  } else {
    const achtWeg = versenkt.includes(8);
    if (achtWeg && warAnstoss) {
      // Beim Anstoß gefallen: Die 8 kommt zurück auf den Tisch
      const acht = p.kugeln.find((k) => k.n === 8);
      Object.assign(acht, freierPlatz(p, 150, H / 2), { weg: false, vx: 0, vy: 0 });
      versenkt.splice(versenkt.indexOf(8), 1);
    } else if (achtWeg) {
      const durfte = vorher.length === 1 && vorher[0] === 8 && !grund;
      p.ende = { sieger: durfte ? ich : anderer, grund: durfte ? 'Die 8 ist drin!' : grund ? `Die 8 ist drin, aber: ${grund}` : 'Die 8 ist zu früh gefallen.' };
      return erg;
    }
    if (!p.gruppen[ich] && !grund && versenkt.length && !warAnstoss) {
      p.gruppen[ich] = gruppeVon(versenkt[0]);
      p.gruppen[anderer] = p.gruppen[ich] === 'voll' ? 'halb' : 'voll';
      erg.neueGruppe = p.gruppen[ich];
    }
    erg.nochmal = !grund && versenkt.some((n) => !p.gruppen[ich] || gruppeVon(n) === p.gruppen[ich]);
  }

  if (erg.foul && !erg.text) { erg.text = 'Foul!'; erg.klein = grund; }
  if (weisseWeg) Object.assign(w, freierPlatz(p, START.x, START.y), { weg: false, vx: 0, vy: 0 });
  if (erg.foul) p.frei = 'ueberall';   // die Weiße darf hingelegt werden
  if (!erg.nochmal && !p.ende) p.amZug = anderer;
  return erg;
}

// ============================================================
//  COMPUTER
//  Sucht Stöße „Kugel → Loch“, probiert die besten im Kopf
//  (mit der echten Physik) aus und zielt dann je nach Stufe ungenau.
// ============================================================
const ZITTERN = { 1: 0.035, 2: 0.013, 3: 0.003 };
const glocke = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

function wegFrei(p, x1, y1, x2, y2, ausser) {
  const ex = x2 - x1, ey = y2 - y1, l2 = ex * ex + ey * ey;
  return p.kugeln.every((k) => {
    if (k.weg || ausser.includes(k.n)) return true;
    const t = Math.max(0, Math.min(1, ((k.x - x1) * ex + (k.y - y1) * ey) / l2));
    return Math.hypot(k.x - x1 - t * ex, k.y - y1 - t * ey) > 2 * R - 0.1;
  });
}

function lochStoesse(p, x, y) {
  const liste = [];
  for (const k of erlaubte(p)) {
    for (const z of ZIELE) {
      const lx = z.x - k.x, ly = z.y - k.y, l = Math.hypot(lx, ly);
      if (l < 0.5) continue;
      const gx = k.x - (lx / l) * 2 * R, gy = k.y - (ly / l) * 2 * R;       // hier muss die Weiße hin
      if (gx < R - 0.2 || gx > B - R + 0.2 || gy < R - 0.2 || gy > H - R + 0.2) continue;
      const wx = gx - x, wy = gy - y, w = Math.hypot(wx, wy);
      if (w < 0.5) continue;
      const gerade = (wx * lx + wy * ly) / (w * l);                           // 1 = ganz gerade
      if (gerade < 0.28) continue;
      if ((z.y === 0 || z.y === H) && Math.abs(ly) / l < 0.45) continue;     // Mittelloch nur von vorn
      if (!wegFrei(p, x, y, gx, gy, [0, k.n]) || !wegFrei(p, k.x, k.y, z.x, z.y, [0, k.n])) continue;
      const kraft = Math.min(0.8, 0.2 + (w + l / gerade) / 420);
      liste.push({ winkel: Math.atan2(wy, wx), kraft, wert: gerade * gerade * 100 - w * 0.12 - l * 0.22 });
    }
  }
  return liste.sort((a, b) => b.wert - a.wert);
}

function probiere(p, x, y, winkel, kraft) {
  const kugeln = p.kugeln.map((k) => ({ n: k.n, x: k.x, y: k.y, vx: 0, vy: 0, weg: k.weg }));
  Object.assign(kugeln[0], { x, y, vx: Math.cos(winkel) * tempo(kraft), vy: Math.sin(winkel) * tempo(kraft) });
  const stoss = { erste: null, versenkt: [] };
  for (let i = 0; i < 700 && inBewegung(kugeln); i++) {
    schritt(kugeln, 1 / 60, (art, a, b) => {
      if (art === 'stoss' && stoss.erste === null && (a.n === 0 || b.n === 0)) stoss.erste = a.n || b.n;
      if (art === 'loch') stoss.versenkt.push(a.n);
    });
  }
  return stoss;
}

/** Gibt { x, y, winkel, kraft } zurück – x/y ist die Stelle der weißen Kugel. */
export function computerStoss(p, stufe) {
  const w = weisse(p);
  if (p.anstoss) return { x: w.x, y: H / 2 + (Math.random() - 0.5) * 8, winkel: 0, kraft: 0.9, anstoss: true };
  const vorher = erlaubte(p).map((k) => k.n);
  // Darf er die Weiße hinlegen, probiert er einige Stellen
  const stellen = [{ x: w.x, y: w.y }];
  if (p.frei) for (let i = 0; i < 30; i++) { const s = { x: R + Math.random() * (B - 2 * R), y: R + Math.random() * (H - 2 * R) }; if (platzFrei(p, s.x, s.y)) stellen.push(s); }
  let ideen = stellen.flatMap((s) => lochStoesse(p, s.x, s.y).map((i) => ({ ...s, ...i }))).sort((a, b) => b.wert - a.wert).slice(0, 12);
  if (stufe === 1 && ideen.length > 2) ideen = ideen.slice(0, 6).sort(() => Math.random() - 0.5);

  const eigene = (n) => vorher.includes(n);
  const gut = (i) => {
    const s = probiere(p, i.x, i.y, i.winkel, i.kraft);
    if (s.versenkt.includes(0) || !eigene(s.erste)) return -50;
    if (p.art === 'acht' && s.versenkt.includes(8) && !(vorher.length === 1 && vorher[0] === 8)) return -100;
    return s.versenkt.reduce((a, n) => a + (eigene(n) ? 10 : -6), 0);
  };
  let bester = null, besterWert = 0;
  for (const i of ideen) {
    const v = gut(i);
    if (v > besterWert) { besterWert = v; bester = i; if (stufe < 3) break; }
  }
  if (!bester) {
    // Kein Lochstoß möglich: wenigstens eine erlaubte Kugel treffen (auch über Bande gesucht)
    let wert = -Infinity;
    for (let i = 0; i < 72; i++) {
      const winkel = (i / 72) * 2 * Math.PI + Math.random() * 0.05;
      const direkt = strahl(p.kugeln, w.x, w.y, winkel).kugel;
      if (direkt && !eigene(direkt.n)) continue;
      const kraft = 0.4 + Math.random() * 0.25;
      const v = gut({ x: w.x, y: w.y, winkel, kraft }) + Math.random();
      if (v > wert) { wert = v; bester = { x: w.x, y: w.y, winkel, kraft }; }
    }
    bester ??= { x: w.x, y: w.y, winkel: Math.random() * 6.28, kraft: 0.5 };
  }
  return { ...bester, winkel: bester.winkel + glocke() * ZITTERN[stufe] };
}
