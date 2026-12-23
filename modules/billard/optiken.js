// ============================================================
//  BILLARD – Bilder: Tisch, rollende Kugeln, Queue in drei Optiken
//    comic  türkisfarbener Tisch mit dicken Umrissen
//    edel   Holztisch mit grünem Filz und Messing
//    dos    EGA-Farben
//  Die Kugeln sind echte kleine 3D-Kugeln: Jeder Bildpunkt wird aus
//  der Drehung berechnet, deshalb rollen Zahlen und Streifen mit.
// ============================================================

import { merkBild, festerZufall, holz } from '../../js/minispiele/rahmen.js';
import { B, H, R, E, M, TISCH as ART, LOECHER } from './physik.js';
import { BAULK, D_RADIUS, PUNKTE } from './regeln.js';

export const RAND = 11;       // Holzrahmen um das Spielfeld
export const KUGELFARBEN = ['#ffffff', '#ffc91f', '#2257c9', '#e0322c', '#7a3fb0', '#ff7a1a', '#1f8f4d', '#8c2331', '#1d1d22'];
const DOSFARBEN = ['#ffffff', '#ffff55', '#5555ff', '#ff5555', '#ff55ff', '#aa5500', '#00aa00', '#aa0000', '#000000'];
// Snooker: Index = Wert der Kugel (0 = weiß, 1 = rot … 7 = schwarz)
const SNOOKERFARBEN = ['#ffffff', '#c8202a', '#ffd21f', '#128a4a', '#8a4b22', '#2460d0', '#ff8fb5', '#1d1d22'];
const SNOOKERDOS = ['#ffffff', '#ff5555', '#ffff55', '#005a00', '#aa5500', '#5555ff', '#ff55ff', '#000000'];
export const kugelFarbe = (n, optik = 'edel') => (n > 20
  ? (optik === 'dos' ? SNOOKERDOS : SNOOKERFARBEN)[n > 30 ? 1 : n - 20]
  : (optik === 'dos' ? DOSFARBEN : KUGELFARBEN)[n > 8 ? n - 8 : n]);
const istSchwarz = (n) => n === 8 || n === 27;

const TISCH = {
  comic: { filz: '#25b9b0', bande: '#1a938f', rahmen: '#ff9f43', linie: '#2b1d4a', loch: '#2b1d4a', punkt: '#fff3d1', breit: 1.1 },
  edel: { filz: '#1c6b43', bande: '#155536', rahmen: '#5a321a', linie: 'rgba(0,0,0,.5)', loch: '#060504', punkt: '#e6c98a', breit: 0.4 },
  dos: { filz: '#00aa00', bande: '#55ff55', rahmen: '#aa5500', linie: '#000000', loch: '#000000', punkt: '#ffff55', breit: 0.6 },
};

const raum = merkBild(), tisch = merkBild();

export function zeichneRaum(g, optik, bw, bh) {
  const bild = raum(`${optik}|${bw}|${bh}`, bw, bh, optik === 'dos' ? 0.5 : 1, (c) => {
    if (optik === 'comic') {
      c.fillStyle = '#ffd9ec';
      c.fillRect(0, 0, bw, bh);
      c.fillStyle = '#ffc7e2';
      for (let y = -40; y < bh + 40; y += 56) for (let x = ((y + 40) / 56) % 2 ? 28 : 0; x < bw + 40; x += 56) { c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); }
    } else if (optik === 'edel') {
      const l = c.createRadialGradient(bw / 2, bh / 2, 80, bw / 2, bh / 2, Math.max(bw, bh) * 0.72);
      l.addColorStop(0, '#4a2c19');
      l.addColorStop(1, '#0c0603');
      c.fillStyle = l;
      c.fillRect(0, 0, bw, bh);
    } else {
      c.fillStyle = '#000';
      c.fillRect(0, 0, bw, bh);
      c.fillStyle = '#0000aa';
      for (let y = 0; y < bh; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < bw; x += 8) c.fillRect(x, y, 2, 2);
    }
  });
  g.drawImage(bild, 0, 0, bw, bh);
}

/** Der Tisch im Feld-Maß (0…200 × 0…100). mass = Bildpunkte pro Einheit. */
export function zeichneTisch(g, optik, mass) {
  const w = B + 2 * RAND + 8, h = H + 2 * RAND + 8;
  const snooker = ART === 'snooker', loch = E - 2.5 + (snooker ? 0.9 : 0);
  const bild = tisch(`${optik}|${ART}|${mass}`, w, h, mass, (c) => {
    const f = TISCH[optik];
    c.translate(RAND + 4, RAND + 4);
    const kasten = (x, y, b, t, r) => { c.beginPath(); if (optik !== 'dos' && c.roundRect) c.roundRect(x, y, b, t, r); else c.rect(x, y, b, t); };
    if (optik !== 'dos') { c.fillStyle = 'rgba(0,0,0,.28)'; kasten(-RAND + 1, -RAND + 2.5, B + 2 * RAND, H + 2 * RAND, 8); c.fill(); }
    // Rahmen
    c.save();
    kasten(-RAND, -RAND, B + 2 * RAND, H + 2 * RAND, 8);
    c.fillStyle = f.rahmen;
    c.fill();
    if (optik === 'edel') {
      c.clip();
      holz(c, -RAND, -RAND, B + 2 * RAND, RAND, f.rahmen, 3);
      holz(c, -RAND, H, B + 2 * RAND, RAND, f.rahmen, 9);
      holz(c, -RAND, 0, RAND, H, f.rahmen, 14);
      holz(c, B, 0, RAND, H, f.rahmen, 21);
    }
    c.restore();
    c.strokeStyle = optik === 'edel' ? '#a87c3f' : f.linie;
    c.lineWidth = optik === 'edel' ? 0.5 : 1.2;
    kasten(-RAND, -RAND, B + 2 * RAND, H + 2 * RAND, 8);
    c.stroke();
    // Filz (geht unter die Bande)
    const D = 4.6;
    c.fillStyle = f.filz;
    c.fillRect(-D, -D, B + 2 * D, H + 2 * D);
    if (optik === 'edel') {
      const l = c.createRadialGradient(B / 2, H / 2, 10, B / 2, H / 2, 125);
      l.addColorStop(0, 'rgba(190,255,190,.2)');
      l.addColorStop(1, 'rgba(0,15,5,.5)');
      c.fillStyle = l;
      c.fillRect(-D, -D, B + 2 * D, H + 2 * D);
    } else if (optik === 'dos') {
      c.fillStyle = 'rgba(0,0,0,.16)';
      for (let y = -4; y < H + 4; y += 2) for (let x = y % 4 ? -4 : -3; x < B + 4; x += 2) c.fillRect(x, y, 0.8, 0.8);
    }
    // Kopflinie und Fußpunkt
    c.strokeStyle = 'rgba(255,255,255,.28)';
    c.lineWidth = 0.4;
    if (snooker) c.strokeStyle = 'rgba(255,255,255,.5)';
    const linie = snooker ? BAULK : 50;
    c.beginPath(); c.moveTo(linie, 0); c.lineTo(linie, H); c.stroke();
    if (snooker) { c.beginPath(); c.arc(BAULK, H / 2, D_RADIUS, Math.PI / 2, Math.PI * 1.5); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.45)';
    for (const o of snooker ? Object.values(PUNKTE) : [{ x: 50, y: H / 2 }, { x: 146, y: H / 2 }]) { c.beginPath(); c.arc(o.x, o.y, snooker ? 0.6 : 0.8, 0, 7); c.fill(); }
    // Banden-Kissen
    c.fillStyle = f.bande;
    c.strokeStyle = f.linie;
    c.lineWidth = f.breit * 0.7;
    c.lineJoin = 'round';
    const kissen = [
      [[E, 0], [B / 2 - M, 0], [B / 2 - M + 1.2, -D], [E - 4.6, -D]], [[B / 2 + M, 0], [B - E, 0], [B - E + 4.6, -D], [B / 2 + M - 1.2, -D]],
      [[0, E], [0, H - E], [-D, H - E + 4.6], [-D, E - 4.6]],
    ];
    for (const spiegel of [false, true]) {
      for (const k of kissen) {
        c.beginPath();
        k.forEach(([x, y], i) => { const px = spiegel ? B - x : x, py = spiegel ? H - y : y; if (i) c.lineTo(px, py); else c.moveTo(px, py); });
        c.closePath();
        c.fill();
        c.stroke();
      }
    }
    // Löcher
    for (const l of LOECHER) {
      const mitteLoch = l.x === B / 2;
      const x = mitteLoch ? l.x : l.x + Math.sign(l.x - 100) * 1.6, y = mitteLoch ? l.y - Math.sign(50 - l.y) * 1 : l.y + Math.sign(l.y - 50) * 1.6;
      c.beginPath();
      c.arc(x, y, loch, 0, 7);
      c.fillStyle = f.loch;
      c.fill();
      c.strokeStyle = optik === 'edel' ? '#c49a50' : optik === 'comic' ? '#fff3d1' : '#aaaaaa';
      c.lineWidth = optik === 'edel' ? 0.7 : 1;
      c.stroke();
      if (optik === 'comic') { c.beginPath(); c.arc(x, y, loch + 0.6, 0, 7); c.strokeStyle = f.linie; c.lineWidth = 0.7; c.stroke(); }
    }
    // Zielpunkte auf dem Rahmen
    c.fillStyle = f.punkt;
    const punkt = (x, y) => { c.beginPath(); c.moveTo(x, y - 1.2); c.lineTo(x + 1.2, y); c.lineTo(x, y + 1.2); c.lineTo(x - 1.2, y); c.fill(); };
    if (!snooker) for (const x of [25, 50, 75, 125, 150, 175]) { punkt(x, -RAND + 3.1); punkt(x, H + RAND - 3.1); }
    if (!snooker) for (const y of [25, 50, 75]) { punkt(-RAND + 3.1, y); punkt(B + RAND - 3.1, y); }
  });
  g.drawImage(bild, -RAND - 4, -RAND - 4, w, h);
}

// ============================================================
//  KUGELN
// ============================================================
const ziffern = new Map();
/** Die Zahl als Muster aus g × g Punkten (0…1). g passt zur Kugelgröße, damit nichts flimmert. */
function ziffer(n, g) {
  const id = n * 1000 + g;
  if (!ziffern.has(id)) {
    const c = document.createElement('canvas');
    c.width = c.height = g;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.scale(g / 32, g / 32);
    x.font = `900 ${n > 9 ? 18.5 : 26}px "Arial Rounded MT Bold", Arial, sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(n, 16, 17.5);
    const d = x.getImageData(0, 0, g, g).data;
    ziffern.set(id, Float32Array.from({ length: g * g }, (_, i) => d[i * 4 + 3] / 255));
  }
  return ziffern.get(id);
}
/** Muster weich ablesen (zwischen den Punkten gemischt), u und v von 0 bis 1. */
function lies(muster, g, u, v) {
  const x = u * g - 0.5, y = v * g - 0.5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
  const w = (p, q) => (p < 0 || q < 0 || p >= g || q >= g ? 0 : muster[q * g + p]);
  return (w(i, j) * (1 - a) + w(i + 1, j) * a) * (1 - b) + (w(i, j + 1) * (1 - a) + w(i + 1, j + 1) * a) * b;
}

export const neueDrehung = (n) => {
  // leicht gekippt, damit die Reihe lebendig aussieht
  const m = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  rolle(m, Math.sin(n * 7.3) * 1.1, Math.cos(n * 4.1) * 1.1);
  return m;
};

/** Dreht die Kugel so, als wäre sie um (dx, dy) gerollt (dx, dy in Bildschirm-Richtung). */
export function rolle(m, dx, dy) {
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return;
  const a = d / R, ux = -dy / d, uy = dx / d;
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  const r = [t * ux * ux + c, t * ux * uy, s * uy, t * ux * uy, t * uy * uy + c, -s * ux, -s * uy, s * ux, c];
  const alt = m.slice();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[i * 3 + j] = r[i * 3] * alt[j] + r[i * 3 + 1] * alt[3 + j] + r[i * 3 + 2] * alt[6 + j];
}

/** Dreht eine liegende Kugel sanft so, dass man ihre Zahl lesen kann. Gibt true zurück, wenn sie fertig ist. */
export function zeigeZahl(m, n, dt) {
  const z = neueDrehung(n), a = Math.min(1, dt * 7);
  if (z.reduce((s, w, i) => s + Math.abs(w - m[i]), 0) < 0.03) { z.forEach((w, i) => { m[i] = w; }); return true; }
  z.forEach((w, i) => { m[i] += (w - m[i]) * a; });
  // wieder zu einer sauberen Drehung machen (drei senkrechte Achsen der Länge 1)
  const laenge = (i) => { const l = Math.hypot(m[i], m[i + 1], m[i + 2]) || 1; m[i] /= l; m[i + 1] /= l; m[i + 2] /= l; };
  laenge(0);
  const d = m[0] * m[3] + m[1] * m[4] + m[2] * m[5];
  for (let i = 0; i < 3; i++) m[3 + i] -= d * m[i];
  laenge(3);
  m[6] = m[1] * m[5] - m[2] * m[4]; m[7] = m[2] * m[3] - m[0] * m[5]; m[8] = m[0] * m[4] - m[1] * m[3];
  return false;
}

const hex = (f) => [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16));

/**
 * Malt die Kugel in ihr eigenes kleines Bild. Alle Kanten (Streifen, Zahlenkreis, Umriss, Schatten)
 * laufen über etwa einen Bildpunkt weich aus. Nur DOS bleibt absichtlich eckig.
 */
export function maleKugel(c, n, m, optik) {
  const g = c.getContext('2d');
  const d = c.width, r = d / 2;
  const bild = g.createImageData(d, d);
  const p = bild.data;
  const comic = optik === 'comic', dos = optik === 'dos';
  const farbe = hex(kugelFarbe(n, optik)), weiss = optik === 'edel' ? [246, 240, 222] : [255, 255, 255];
  const umriss = comic ? [43, 29, 74] : istSchwarz(n) ? [170, 170, 170] : [0, 0, 0], rot = [224, 70, 60];
  const mitZahl = n > 0 && n <= 15, halb = n > 8 && n <= 15;
  const fein = d > 90 ? 64 : d > 44 ? 32 : 16, zahl = mitZahl ? ziffer(n, fein) : null;
  const rand = comic ? 0.87 : dos ? 0.86 : 1;
  const px1 = 1 / (r * rand);                                             // ein Bildpunkt auf der Kugel
  // 0…1: wie weit liegt a über der Grenze b, weich über die Breite w
  const kante = dos ? (a, b) => (a > b ? 1 : 0) : (a, b, w) => { const t = (a - b) / w + 0.5; return t < 0 ? 0 : t > 1 ? 1 : t; };
  const f = [0, 0, 0];
  const mische = (zu, a) => { if (a > 0) for (let i = 0; i < 3; i++) f[i] += (zu[i] - f[i]) * a; };
  for (let py = 0; py < d; py++) {
    for (let px = 0; px < d; px++) {
      const x = (px + 0.5 - r) / r, y = (py + 0.5 - r) / r, l = Math.hypot(x, y);
      if (l > 1) continue;
      const i = (py * d + px) * 4;
      const X = x / rand, Y = y / rand, z = Math.sqrt(Math.max(0, 1 - X * X - Y * Y));
      const by = m[1] * X + m[4] * Y + m[7] * z, bz = m[2] * X + m[5] * Y + m[8] * z, bx = m[0] * X + m[3] * Y + m[6] * z;
      // So schnell ändert sich ein Wert q auf der Kugel von Punkt zu Punkt (am Rand schneller)
      const breite = (q) => px1 * Math.sqrt(Math.max(0.02, 1 - q * q)) * Math.min(4, 1 / Math.max(0.2, z)) * 1.1;
      const grund = n === 0 ? weiss : farbe;
      f[0] = grund[0]; f[1] = grund[1]; f[2] = grund[2];
      if (halb) mische(weiss, kante(Math.abs(by), 0.55, breite(by)));
      if (mitZahl && Math.abs(bz) > 0.7) {
        const kreis = kante(Math.abs(bz), 0.83, breite(bz));
        mische(weiss, kreis);
        const u = 0.5 + (bx * Math.sign(bz) / 0.55) * 0.4375, v = 0.5 + (by / 0.55) * 0.4375;
        mische([20, 20, 24], kreis * lies(zahl, fein, u, v));
      } else if (n === 0 && !dos) for (const q of [bx, by, bz]) if (Math.abs(q) > 0.9) mische(rot, kante(Math.abs(q), 0.965, breite(q)));
      if (!dos) {
        const licht = -0.45 * X - 0.6 * Y + 0.66 * z;
        if (comic) {
          const dunkel = 1 - 0.24 * (1 - kante(licht, 0.12, px1 * 1.6));
          f[0] *= dunkel; f[1] *= dunkel; f[2] *= dunkel;
          mische([255, 255, 255], kante(licht, 0.965, px1 * 0.6));
        } else {
          const h = 0.42 + 0.62 * Math.max(0, licht), glanz = Math.max(0, licht) ** 34 * 225;
          for (let k = 0; k < 3; k++) f[k] = f[k] * h + glanz;
        }
      }
      if (rand < 1) mische(umriss, kante(l, rand, 1.1 / r));
      p[i] = f[0]; p[i + 1] = f[1]; p[i + 2] = f[2];
      p[i + 3] = dos ? 255 : Math.min(1, (1 - l) * r) * 255;
    }
  }
  g.putImageData(bild, 0, 0);
}

// ============================================================
//  QUEUE UND ZIELHILFE (im Feld-Maß)
// ============================================================
const QUEUE = 128;            // Länge des Queues
const dicke = (t) => (0.62 + 1.1 * t) * (ART === 'snooker' ? 0.8 : 1);
const queueBild = merkBild();

/** Der edle Queue: Ahorn mit Maserung, dunkler Griff mit Einlagen, Messingringe. Spitze rechts. */
function edlerQueue(mass) {
  const hoehe = 4;
  return queueBild(`${ART}|${mass}`, QUEUE, hoehe, mass * 1.5, (c) => {
    const m = hoehe / 2, x = (t) => QUEUE * (1 - t);
    const stueck = (von, bis) => { c.beginPath(); c.moveTo(x(von), m - dicke(von)); c.lineTo(x(bis), m - dicke(bis)); c.lineTo(x(bis), m + dicke(bis)); c.lineTo(x(von), m + dicke(von)); c.closePath(); };
    // Holz mit Maserung: lange, leicht wellige Fasern, dazu kurze Poren
    const holzstueck = (von, bis, farbe, dunkel, hell, fasern, saat) => {
      const z = festerZufall(saat);
      c.save();
      stueck(von, bis);
      c.fillStyle = farbe;
      c.fill();
      c.clip();
      const a = x(bis), l = x(von) - a;
      for (let i = 0; i < fasern; i++) {
        const y = m + (z() * 2 - 1) * dicke(bis), ph = z() * 6, amp = 0.05 + z() * 0.2, ab = a + z() * l * 0.6, lang = l * (0.3 + z() * 0.9);
        c.strokeStyle = z() < 0.68 ? dunkel : hell;
        c.globalAlpha = 0.25 + z() * 0.6;
        c.lineWidth = 0.05 + z() * 0.13;
        c.beginPath();
        for (let q = ab; q <= ab + lang; q += 2) c.lineTo(q, y + Math.sin(q / 9 + ph) * amp + Math.sin(q / 23 + ph * 2) * amp);
        c.stroke();
      }
      for (let i = 0; i < l * 2; i++) {
        c.strokeStyle = dunkel;
        c.globalAlpha = 0.3 + z() * 0.4;
        c.lineWidth = 0.07;
        const q = a + z() * l, y = m + (z() * 2 - 1) * dicke(bis);
        c.beginPath(); c.moveTo(q, y); c.lineTo(q + 0.5 + z() * 1.4, y); c.stroke();
      }
      c.restore();
    };
    holzstueck(0.035, 0.6, '#d8ab68', '#8f5a26', '#f6dcaa', 34, 11);
    holzstueck(0.6, 1, '#4a2113', '#1d0a05', '#94512c', 46, 23);
    // Einlagen: helle Spitzen, die in den dunklen Griff laufen
    for (const [y, l, farbe] of [[0, 0.13, '#e3bd7c'], [0, 0.1, '#6d1f1a'], [-0.75, 0.09, '#e3bd7c'], [0.75, 0.09, '#e3bd7c']]) {
      const t = 0.615, b = dicke(t);
      c.save();
      stueck(t, 1); c.clip();
      c.fillStyle = farbe;
      c.beginPath(); c.moveTo(x(t), m + y * b - 0.42 * b); c.lineTo(x(t + l), m + y * b * 1.1); c.lineTo(x(t), m + y * b + 0.42 * b); c.fill();
      c.restore();
    }
    // Ringe, Spitze und Leder
    const ring = (von, bis, farbe) => { stueck(von, bis); c.fillStyle = farbe; c.fill(); };
    ring(0.594, 0.6, '#c9a050'); ring(0.6, 0.609, '#f1ead8'); ring(0.609, 0.615, '#c9a050');
    ring(0.79, 0.795, '#c9a050'); ring(0.93, 0.935, '#c9a050'); ring(0.985, 1, '#17100c');
    ring(0.012, 0.035, '#f1ead8'); ring(0, 0.012, '#3f7fae');
    // Rundung: oben Glanz, unten Schatten
    stueck(0, 1);
    const l = c.createLinearGradient(0, m - dicke(1), 0, m + dicke(1));
    for (const [t, f] of [[0, 'rgba(0,0,0,.3)'], [0.22, 'rgba(255,255,255,.08)'], [0.36, 'rgba(255,255,255,.42)'], [0.5, 'rgba(255,255,255,.04)'], [0.72, 'rgba(0,0,0,.12)'], [1, 'rgba(0,0,0,.55)']]) l.addColorStop(t, f);
    c.fillStyle = l;
    c.fill();
  });
}

/** Der Queue zeigt auf (x, y). abstand = wie weit er zurückgezogen ist, mass = Bildpunkte pro Einheit. */
export function zeichneQueue(g, optik, x, y, winkel, abstand, mass) {
  g.save();
  g.translate(x, y);
  g.rotate(winkel);
  const a = -R - 1.2 - abstand, lang = QUEUE;
  if (optik !== 'dos') {
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.beginPath(); g.moveTo(a, 1.6); g.lineTo(a - lang, 1); g.lineTo(a - lang, 4.4); g.lineTo(a, 2.8); g.fill();
  }
  if (optik === 'edel') {
    g.drawImage(edlerQueue(mass), a - lang, -2, lang, 4);
    g.restore();
    return;
  }
  const teil = (von, bis, farbe) => {
    g.beginPath();
    g.moveTo(a - lang * von, -dicke(von)); g.lineTo(a - lang * bis, -dicke(bis)); g.lineTo(a - lang * bis, dicke(bis)); g.lineTo(a - lang * von, dicke(von));
    g.closePath();
    g.fillStyle = farbe;
    g.fill();
    if (optik === 'comic') { g.strokeStyle = '#2b1d4a'; g.lineWidth = 0.7; g.stroke(); }
  };
  const f = { comic: ['#4cc3ff', '#ffffff', '#ffe3a3', '#ff6fa5'], dos: ['#55ffff', '#ffffff', '#ffff55', '#aa0000'] }[optik];
  teil(0, 0.012, f[0]);
  teil(0.012, 0.035, f[1]);
  teil(0.035, 0.6, f[2]);
  teil(0.6, 1, f[3]);
  g.restore();
}

/** Kraft als Ring um die weiße Kugel, damit man beim Loslassen nicht wegschauen muss. */
export function zeichneKraftring(g, optik, x, y, kraft, hoch) {
  const ab = hoch ? 0 : -Math.PI / 2, r = R + 3;
  g.save();
  g.lineWidth = 1.5;
  g.strokeStyle = 'rgba(0,0,0,.4)';
  g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  g.strokeStyle = optik === 'dos' ? (kraft < 0.4 ? '#55ff55' : kraft < 0.75 ? '#ffff55' : '#ff5555') : `hsl(${135 - 135 * kraft} 90% 60%)`;
  g.beginPath(); g.arc(x, y, r, ab, ab + Math.max(0.01, kraft) * 2 * Math.PI); g.stroke();
  g.restore();
}

/**
 * Die zwei Hilfen, einzeln schaltbar:
 *   weg     Projektion der weißen Kugel: Linie und Umriss dort, wo sie zuerst trifft
 *   abprall wohin die getroffene Kugel rollt (dick) und wohin die weiße abprallt (dünn)
 */
export function zeichneZielhilfe(g, optik, von, treff, winkel, { weg, abprall }, gut) {
  const f = optik === 'dos' ? '#ffffff' : 'rgba(255,255,255,.85)';
  g.save();
  g.strokeStyle = f;
  g.lineWidth = optik === 'dos' ? 0.8 : 0.5;
  if (weg) {
    g.setLineDash([2.4, 1.8]);
    if (Math.hypot(treff.x - von.x, treff.y - von.y) > R) { g.beginPath(); g.moveTo(von.x + Math.cos(winkel) * R, von.y + Math.sin(winkel) * R); g.lineTo(treff.x, treff.y); g.stroke(); }
    g.setLineDash([]);
    g.beginPath(); g.arc(treff.x, treff.y, R - 0.2, 0, 7); g.stroke();
    if (treff.kugel && !gut) {
      // falsche Kugel: ein Kreuz im Kreis
      const k = R * 0.58;
      g.strokeStyle = optik === 'dos' ? '#ff5555' : '#ff4a4a';
      g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(treff.x - k, treff.y - k); g.lineTo(treff.x + k, treff.y + k); g.moveTo(treff.x + k, treff.y - k); g.lineTo(treff.x - k, treff.y + k); g.stroke();
    }
  }
  if (abprall && treff.kugel) {
    const k = treff.kugel, dx = (k.x - treff.x) / (2 * R), dy = (k.y - treff.y) / (2 * R);
    // höchstens bis zur Bande
    const bis = (o, d, max) => (d > 1e-6 ? (max - o) / d : d < -1e-6 ? -o / d : Infinity);
    const pfeil = (x, y, ax, ay, lang, dick, spitze) => {
      const l = Math.max(0, Math.min(lang, bis(x, ax, B), bis(y, ay, H)));
      if (l < 1) return;
      const ex = x + ax * l, ey = y + ay * l;
      g.lineWidth = dick;
      g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey);
      if (l > spitze) { g.moveTo(ex - (ax * 0.8 + ay * 0.6) * spitze, ey - (ay * 0.8 - ax * 0.6) * spitze); g.lineTo(ex, ey); g.lineTo(ex - (ax * 0.8 - ay * 0.6) * spitze, ey - (ay * 0.8 + ax * 0.6) * spitze); }
      g.stroke();
    };
    const wx = Math.cos(winkel), wy = Math.sin(winkel), voll = wx * dx + wy * dy;   // 1 = ganz gerade getroffen
    g.strokeStyle = { comic: '#ffe95c', edel: '#ffd98a', dos: '#ffff55' }[optik];
    pfeil(k.x, k.y, dx, dy, 12 + 38 * voll, 0.8, 2.6);
    const qx = wx - voll * dx, qy = wy - voll * dy, q = Math.hypot(qx, qy);
    g.strokeStyle = f;
    if (q > 0.05) pfeil(treff.x, treff.y, qx / q, qy / q, 30 * q, 0.45, 1.8);
  }
  g.restore();
}

/** Angesagtes Loch für die 8: ein leuchtender Ring. */
export function zeichneLochMarke(g, optik, loch, uhr) {
  g.save();
  g.strokeStyle = { comic: '#ffe95c', edel: '#ffd98a', dos: '#ffff55' }[optik];
  g.lineWidth = 1.3;
  g.beginPath(); g.arc(loch.x, loch.y, E - 0.4 + 0.6 * Math.sin(uhr * 5), 0, 7); g.stroke();
  g.restore();
}
