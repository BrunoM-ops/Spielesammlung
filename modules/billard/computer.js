// ============================================================
//  BILLARD – Computergegner
//
//  Jeder sucht Stöße „Kugel → Loch“, probiert die besten im Kopf mit der
//  echten Physik und den echten Regeln aus und zielt dann je nach Können
//  ungenau. So passen die Gegner von allein zu jedem Spiel und jeder Regel.
//
//  zittern     Zielfehler (Bogenmaß), je kleiner desto besser
//  kraftfehler wie ungenau die Kraft ist (Anteil)
//  ideen       so viele Stöße probiert er vorher aus
//  wucht       stößt härter (> 1) oder sanfter (< 1)
//  stellung    achtet darauf, wo die Weiße danach liegt (0…1)
//  vorsicht    macht es dem anderen schwer, wenn nichts geht (0…1)
//  laune       wählt manchmal einfach irgendeinen Stoß (0…1)
// ============================================================

import { B, H, R, ZIELE, TISCH, schritt, inBewegung, tempo, strahl } from './physik.js';
import { erlaubte, platzFrei, wegFrei, weisse, werteAus, neuerStoss, schreibeMit, achtLoch, aufAcht, wertVon, BAULK } from './regeln.js';

export const GEGNER = {
  mia: { name: 'Mia', symbol: '🐣', farbe: '#ffd166', sterne: 1, text: 'Mia lernt noch. Sie trifft oft daneben.', zittern: 0.05, kraftfehler: 0.2, ideen: 4, wucht: 1, stellung: 0, vorsicht: 0, laune: 0.6 },
  karl: { name: 'Opa Karl', symbol: '👴', farbe: '#9bc1bc', sterne: 1, text: 'Opa Karl spielt sanft und gemütlich. Leichte Kugeln trifft er.', zittern: 0.024, kraftfehler: 0.1, ideen: 6, wucht: 0.85, stellung: 0, vorsicht: 0.2, laune: 0.15 },
  ben: { name: 'Ben', symbol: '💥', farbe: '#ff7b54', sterne: 2, text: 'Ben haut immer voll drauf. Das klappt mal toll und mal gar nicht.', zittern: 0.017, kraftfehler: 0.12, ideen: 6, wucht: 1.8, stellung: 0, vorsicht: 0, laune: 0.1 },
  lou: { name: 'Lou', symbol: '🦊', farbe: '#e07a3f', sterne: 2, text: 'Lou ist schlau: Geht nichts, versteckt Lou die weiße Kugel.', zittern: 0.012, kraftfehler: 0.06, ideen: 8, wucht: 1, stellung: 0.2, vorsicht: 1, laune: 0 },
  vika: { name: 'Viktoria', symbol: '🎩', farbe: '#8d6bc7', sterne: 3, text: 'Viktoria denkt einen Stoß voraus und verfehlt selten.', zittern: 0.006, kraftfehler: 0.03, ideen: 10, wucht: 1, stellung: 0.8, vorsicht: 0.8, laune: 0 },
  robo: { name: 'Robo 3000', symbol: '🤖', farbe: '#5b6577', sterne: 3, text: 'Robo 3000 trifft fast alles. Nur für Profis!', zittern: 0.0015, kraftfehler: 0.01, ideen: 14, wucht: 1, stellung: 1, vorsicht: 1, laune: 0 },
};

const glocke = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

/** Alle geraden Stöße „erlaubte Kugel → Loch“ von (x, y) aus, beste zuerst. */
export function lochStoesse(p, x, y) {
  const liste = [];
  const nurLoch = p.regeln === 'turnier' ? null : achtLoch(p);
  for (const k of erlaubte(p)) {
    ZIELE.forEach((z, loch) => {
      if (nurLoch !== null && loch !== nurLoch) return;
      const lx = z.x - k.x, ly = z.y - k.y, l = Math.hypot(lx, ly);
      if (l < 0.5) return;
      const gx = k.x - (lx / l) * 2 * R, gy = k.y - (ly / l) * 2 * R;       // hier muss die Weiße hin
      if (gx < R - 0.2 || gx > B - R + 0.2 || gy < R - 0.2 || gy > H - R + 0.2) return;
      const wx = gx - x, wy = gy - y, w = Math.hypot(wx, wy);
      if (w < 0.5) return;
      const gerade = (wx * lx + wy * ly) / (w * l);                           // 1 = ganz gerade
      if (gerade < 0.28) return;
      if ((z.y === 0 || z.y === H) && Math.abs(ly) / l < 0.45) return;       // Mittelloch nur von vorn
      if (!wegFrei(p, x, y, gx, gy, [0, k.n]) || !wegFrei(p, k.x, k.y, z.x, z.y, [0, k.n])) return;
      const kraft = Math.min(0.8, 0.2 + (w + l / gerade) / 420);
      const punkte = p.art === 'snooker' ? wertVon(k.n) * 3 : p.art === 'neun' && k.n === 9 ? 30 : 0;
      liste.push({ winkel: Math.atan2(wy, wx), kraft, loch, wert: gerade * gerade * 100 - w * 0.12 - l * 0.22 + punkte });
    });
  }
  return liste.sort((a, b) => b.wert - a.wert);
}

/** Spielt einen Stoß im Kopf durch und gibt die Partie danach zurück. */
function probiere(p, idee, vorher) {
  const q = { ...p, punkte: [...p.punkte], kugeln: p.kugeln.map((k) => ({ ...k, vx: 0, vy: 0 })), davor: null, ansage: idee.loch ?? p.ansage };
  for (const f of ['gruppen', 'letztesLoch', 'fouls', 'beste']) if (p[f]) q[f] = [...p[f]];
  const v = tempo(idee.kraft);
  Object.assign(q.kugeln[0], { x: idee.x, y: idee.y, vx: Math.cos(idee.winkel) * v, vy: Math.sin(idee.winkel) * v });
  const stoss = neuerStoss();
  for (let i = 0; i < 700 && inBewegung(q.kugeln); i++) schritt(q.kugeln, 1 / 60, (art, a, b) => schreibeMit(stoss, art, a, b));
  return { q, erg: werteAus(q, stoss, vorher) };
}

function bewerte(p, idee, vorher, wer) {
  const ich = p.amZug, { q, erg } = probiere(p, idee, vorher);
  if (q.ende) return q.ende.sieger === ich ? 1000 : -1000;
  const plus = (q.punkte[ich] - p.punkte[ich]) - (q.punkte[1 - ich] - p.punkte[1 - ich]);
  let wert = plus * (p.art === 'snooker' ? 6 : 15) + (erg.foul ? -80 : erg.nochmal ? 60 : 0);
  const gewicht = q.amZug === ich ? wer.stellung : -wer.vorsicht;
  if (gewicht) {
    const w = weisse(q), bester = lochStoesse(q, w.x, w.y)[0]?.wert ?? -20;
    wert += gewicht * Math.max(-20, bester) * 0.5;
  }
  return wert;
}

/** Gibt { x, y, winkel, kraft, loch } zurück – x/y ist die Stelle der weißen Kugel, loch die Ansage für die 8. */
export function computerStoss(p, id) {
  const wer = GEGNER[id] ?? GEGNER.mia;
  const w = weisse(p), schluss = performance.now() + 450;
  const vorher = erlaubte(p).map((k) => k.n);
  const ungenau = (i) => ({
    ...i,
    winkel: i.winkel + glocke() * wer.zittern * (TISCH === 'snooker' ? 0.7 : 1),
    kraft: Math.max(0.08, Math.min(1, i.kraft * (1 + glocke() * wer.kraftfehler))),
  });
  if (p.anstoss) {
    if (p.art !== 'snooker') return { ...ungenau({ x: w.x, y: H / 2 + (Math.random() - 0.5) * 8, winkel: 0, kraft: 0.9 }), winkel: 0, anstoss: true };
    // Snooker: das Dreieck am Rand streifen
    const ziel = p.kugeln.filter((k) => k.n > 30).reduce((a, b) => (b.x + b.y * 0.6 > a.x + a.y * 0.6 ? b : a));
    const x = BAULK - 1, y = H / 2 + 6;
    return { ...ungenau({ x, y, winkel: Math.atan2(ziel.y + R * 1.5 - y, ziel.x - x), kraft: 0.5 }), anstoss: true };
  }

  // Darf er die Weiße hinlegen, probiert er einige Stellen
  const stellen = [{ x: w.x, y: w.y }];
  if (p.frei) for (let i = 0; i < 80 && stellen.length < 25; i++) { const s = { x: R + Math.random() * (B - 2 * R), y: R + Math.random() * (H - 2 * R) }; if (platzFrei(p, s.x, s.y)) stellen.push(s); }
  let ideen = stellen.flatMap((s) => lochStoesse(p, s.x, s.y).map((i) => ({ ...s, ...i }))).sort((a, b) => b.wert - a.wert).slice(0, wer.ideen);
  ideen.forEach((i) => { i.kraft = Math.min(1, i.kraft * wer.wucht); });
  if (Math.random() < wer.laune) ideen.sort(() => Math.random() - 0.5);
  // Wer auf Stellung spielt, überlegt jeden Stoß auch sanfter und kräftiger
  if (wer.stellung > 0.5) ideen = ideen.flatMap((i) => [i, { ...i, kraft: Math.min(1, i.kraft * 1.35) }, { ...i, kraft: i.kraft * 0.85 }]);

  let bester = null, besterWert = 20;
  for (const i of ideen) {
    if (performance.now() > schluss) break;
    const v = bewerte(p, i, vorher, wer);
    if (v > besterWert) { besterWert = v; bester = i; if (!wer.stellung) break; }
  }
  if (!bester) {
    // Kein Lochstoß möglich: wenigstens eine erlaubte Kugel treffen, zur Not über die Bande
    const ziele = p.kugeln.filter((k) => vorher.includes(k.n) && !k.weg).sort(() => Math.random() - 0.5).slice(0, 6);
    const richtungen = ziele.flatMap((k) => [-0.75, -0.35, 0, 0.35, 0.75].map((q) => {
      const d = Math.hypot(k.x - w.x, k.y - w.y);
      return Math.atan2(k.y - w.y, k.x - w.x) + Math.asin(Math.min(1, (q * 2 * R) / d));
    })).filter((a) => vorher.includes(strahl(p.kugeln, w.x, w.y, a).kugel?.n)).sort(() => Math.random() - 0.5);
    const direkt = richtungen.length;
    for (let i = 0; i < 90; i++) richtungen.push(Math.random() * 2 * Math.PI);
    let wert = -Infinity, n = 0;
    const ende = performance.now() + 450;
    for (const winkel of richtungen) {
      const kugel = strahl(p.kugeln, w.x, w.y, winkel).kugel;
      if (kugel && !vorher.includes(kugel.n)) continue;
      if (bester && (performance.now() > ende || (n >= direkt && wert > -60) || n >= direkt + wer.ideen * 6)) break;
      const kraft = n < direkt ? 0.22 + Math.random() * 0.35 : 0.45 + Math.random() * 0.2;
      n++;
      const idee = { x: w.x, y: w.y, winkel, kraft: Math.min(1, kraft * wer.wucht) };
      const v = bewerte(p, idee, vorher, wer) + Math.random();
      if (v > wert) { wert = v; bester = idee; }
    }
    bester ??= { x: w.x, y: w.y, winkel: Math.random() * 6.28, kraft: 0.5 };
  }
  if (aufAcht(p)) bester.loch ??= vorschlagLoch(p);
  return ungenau(bester);
}

/** Vorschlag für die Ansage: das Loch, in das die 8 am leichtesten geht. */
export function vorschlagLoch(p) {
  const w = weisse(p), acht = erlaubte(p)[0];
  if (!acht) return 0;
  const idee = lochStoesse(p, w.x, w.y)[0];
  if (idee) return idee.loch;
  const weit = ZIELE.map((z) => Math.hypot(z.x - acht.x, z.y - acht.y));
  return weit.indexOf(Math.min(...weit));
}

/** Entscheidung nach einem Foul: selbst spielen, wenn eine gute Kugel da ist. */
export function computerWahl(p) {
  const { optionen, art } = p.wahl, w = weisse(p);
  if (art === 'anstoss') return Math.random() < 0.7 ? 'selbst' : 'neu';
  if ((lochStoesse(p, w.x, w.y)[0]?.wert ?? 0) > 45 || p.frei) return 'selbst';
  return optionen.includes('zurueck') ? 'zurueck' : 'nochmal';
}
