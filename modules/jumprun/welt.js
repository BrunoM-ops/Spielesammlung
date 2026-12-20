// ============================================================
//  JUMP & RUN – die Welt: Karte lesen, Zusammenstöße, Kacheln
//  und Hintergrund zeichnen.
// ============================================================

import { UMRISS, fuelle, kreis, ellipse, rundesRechteck, glied } from './zeichnen.js';

export const T = 48;                 // Größe eines Feldes
const FEST = new Set(['#', 'X', '=', '?', '!', 'U']);
const GEGNER_ZEICHEN = { k: 'kaefer', r: 'frosch', i: 'biene', e: 'eichhorn', y: 'igel', R: 'ritter', M: 'maulwurf' };
const DEKO_ZEICHEN = { f: 'blumen', b: 'busch', g: 'gras', t: 'baum' };

/** Macht aus der Text-Karte eine Spielwelt. */
export function ladeLevel(def) {
  const zeilen = def.karte;
  const hoehe = zeilen.length;
  const breite = Math.max(...zeilen.map((z) => z.length));
  const karte = zeilen.map((z) => z.padEnd(breite, ' ').split(''));
  const w = {
    def, karte, breite, hoehe,
    pxBreite: breite * T, pxHoehe: hoehe * T,
    start: { x: 2 * T, y: (hoehe - 3) * T },
    gegner: [], muenzen: [], deko: [], kisten: new Map(),
    ziel: null, arena: null, boss: null, muenzenGesamt: 0,
    stoss: new Map(),             // Kisten, die gerade angestoßen wurden
  };
  let arenaVon = null;
  for (let y = 0; y < hoehe; y++) {
    for (let x = 0; x < breite; x++) {
      const c = karte[y][x];
      const leer = () => { karte[y][x] = ' '; };
      if (c === 'P') { w.start = { x: x * T + T / 2, y: (y + 1) * T }; leer(); }
      else if (c === 'o') { w.muenzen.push({ x: x * T + T / 2, y: y * T + T / 2, weg: false }); leer(); }
      else if (c === 'Z') { w.ziel = { x: x * T + T / 2, y: (y + 1) * T }; leer(); }
      else if (c === '[') { arenaVon = x; leer(); }
      else if (c === ']') { w.arena = { von: (arenaVon ?? x - 20) * T, bis: (x + 1) * T }; leer(); }
      else if (GEGNER_ZEICHEN[c]) {
        const g = { art: GEGNER_ZEICHEN[c], x: x * T + T / 2, y: (y + 1) * T };
        if (c === 'M') w.boss = g; else w.gegner.push(g);
        leer();
      } else if (DEKO_ZEICHEN[c]) { w.deko.push({ art: DEKO_ZEICHEN[c], x: x * T + T / 2, y: (y + 1) * T, saat: x * 7.3 }); leer(); }
      else if (c === '?' || c === '!') {
        w.kisten.set(`${x},${y}`, c === '!' ? 'ausruestung' : 'muenze');
        if (c === '?') w.muenzenGesamt++;
      }
    }
  }
  w.muenzenGesamt += w.muenzen.length;
  return w;
}

export function feld(w, fx, fy) {
  if (fy < 0 || fy >= w.hoehe || fx < 0 || fx >= w.breite) return ' ';
  return w.karte[fy][fx];
}

export const istFest = (c) => FEST.has(c);

/**
 * Bewegt ein Objekt (x, y, w, h = Kasten) und stoppt an festen Feldern.
 * Gibt zurück, ob es auf dem Boden steht, gegen eine Wand oder Decke stieß.
 */
export function bewege(o, welt, dx, dy, { einweg = true } = {}) {
  const r = { boden: false, wand: 0, decke: null };
  // --- waagerecht ---
  o.x += dx;
  if (o.x < 0) { o.x = 0; r.wand = -1; }
  const oben = Math.floor(o.y / T);
  const unten = Math.floor((o.y + o.h - 0.01) / T);
  if (dx > 0) {
    const fx = Math.floor((o.x + o.w - 0.01) / T);
    for (let fy = oben; fy <= unten; fy++) if (istFest(feld(welt, fx, fy))) { o.x = fx * T - o.w; r.wand = 1; break; }
  } else if (dx < 0) {
    const fx = Math.floor(o.x / T);
    for (let fy = oben; fy <= unten; fy++) if (istFest(feld(welt, fx, fy))) { o.x = (fx + 1) * T; r.wand = -1; break; }
  }
  // --- senkrecht ---
  const untenVorher = o.y + o.h;
  o.y += dy;
  const links = Math.floor((o.x + 1) / T);
  const rechts = Math.floor((o.x + o.w - 1) / T);
  if (dy > 0) {
    const fy = Math.floor((o.y + o.h) / T);
    for (let fx = links; fx <= rechts; fx++) {
      const c = feld(welt, fx, fy);
      if (istFest(c) || (einweg && c === '-' && untenVorher <= fy * T + 0.5)) {
        o.y = fy * T - o.h; r.boden = true; break;
      }
    }
  } else if (dy < 0) {
    const fy = Math.floor(o.y / T);
    let besteDist = Infinity;
    const mitte = o.x + o.w / 2;
    for (let fx = links; fx <= rechts; fx++) {
      if (istFest(feld(welt, fx, fy))) {
        const d = Math.abs((fx + 0.5) * T - mitte);
        if (d < besteDist) { besteDist = d; r.decke = { fx, fy }; }
      }
    }
    if (r.decke) o.y = (fy + 1) * T;
  }
  return r;
}

/** Steht ein Gegner an einer Kante? (für Gegner, die nicht herunterfallen) */
export function kanteVoraus(o, welt, richtung) {
  const fx = Math.floor((richtung > 0 ? o.x + o.w + 2 : o.x - 2) / T);
  const fy = Math.floor((o.y + o.h + 2) / T);
  const c = feld(welt, fx, fy);
  return !(istFest(c) || c === '-');
}

export function stichtDistel(o, welt) {
  const links = Math.floor((o.x + 6) / T), rechts = Math.floor((o.x + o.w - 6) / T);
  const fy = Math.floor((o.y + o.h - 4) / T);
  for (let fx = links; fx <= rechts; fx++) {
    if (feld(welt, fx, fy) === '^' && o.y + o.h > fy * T + T * 0.45) return true;
  }
  return false;
}

// ============================================================
//  KACHELN – werden einmal pro Bildschirmgröße vorgezeichnet
// ============================================================

const RAND = 10;                 // Platz für Grasbüschel über dem Feld
let cache = new Map();
let cacheSkala = 0;

function kachelBild(schluessel, skala, maler) {
  if (cacheSkala !== skala) { cache = new Map(); cacheSkala = skala; }
  let bild = cache.get(schluessel);
  if (!bild) {
    bild = document.createElement('canvas');
    bild.width = Math.ceil((T + RAND * 2) * skala);
    bild.height = Math.ceil((T + RAND * 2) * skala);
    const c = bild.getContext('2d');
    c.scale(skala, skala);
    c.translate(RAND, RAND);
    maler(c);
    cache.set(schluessel, bild);
  }
  return bild;
}

function malBoden(c, oben, links, rechts, sorte) {
  // Erde
  const r = 10;
  c.beginPath();
  c.moveTo(links ? r : -1, 0);
  c.lineTo(rechts ? T - r : T + 1, 0);
  if (rechts) c.quadraticCurveTo(T, 0, T, r);
  c.lineTo(rechts ? T : T + 1, T + 1);
  c.lineTo(links ? 0 : -1, T + 1);
  c.lineTo(links ? 0 : -1, links ? r : 0);
  if (links) c.quadraticCurveTo(0, 0, r, 0);
  c.closePath();
  c.fillStyle = '#b4733f';
  c.fill();
  // Steinchen und dunklere Schichten
  c.fillStyle = '#9c5f31';
  const s = sorte * 13;
  c.beginPath(); c.ellipse(12 + (s % 11), 30, 6, 3.5, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(34 - (s % 7), 16 + (s % 5), 4, 2.6, 0, 0, 7); c.fill();
  c.fillStyle = '#c98a52';
  c.beginPath(); c.ellipse(30 + (s % 5), 38, 5, 2.8, 0, 0, 7); c.fill();
  // Umriss an offenen Seiten
  c.strokeStyle = UMRISS; c.lineWidth = 3; c.lineCap = 'round';
  if (links) { c.beginPath(); c.moveTo(0, oben ? 8 : 0); c.lineTo(0, T + 1); c.stroke(); }
  if (rechts) { c.beginPath(); c.moveTo(T, oben ? 8 : 0); c.lineTo(T, T + 1); c.stroke(); }
  if (oben) {
    // Grasdecke mit Wellenkante
    c.beginPath();
    c.moveTo(links ? -3 : -1, -2);
    c.lineTo(rechts ? T + 3 : T + 1, -2);
    c.lineTo(rechts ? T + 3 : T + 1, 12);
    const zacken = 4;
    for (let i = zacken; i >= 0; i--) {
      const x = (i / zacken) * T;
      c.quadraticCurveTo(x + T / zacken / 2, 19 + ((i + sorte) % 2) * 3, x, 12);
    }
    if (links) c.lineTo(-3, 12);
    c.closePath();
    c.fillStyle = '#5cc64a';
    c.fill();
    c.lineWidth = 3; c.strokeStyle = UMRISS; c.stroke();
    // heller Streifen oben
    c.fillStyle = '#8be06a';
    c.fillRect(links ? 2 : 0, 1, T - (links ? 2 : 0) - (rechts ? 2 : 0), 4);
    // Grashalme
    c.strokeStyle = UMRISS; c.lineWidth = 2.5;
    c.fillStyle = '#5cc64a';
    for (const hx of [10 + sorte * 4, 30 - sorte * 3]) {
      c.beginPath(); c.moveTo(hx - 4, -1); c.lineTo(hx - 1, -9); c.lineTo(hx + 1, -2); c.lineTo(hx + 4, -7); c.lineTo(hx + 6, -1);
      c.fill(); c.stroke();
    }
  }
}

function malKiste(c, art) {
  rundesRechteck(c, 1.5, 1.5, T - 3, T - 3, 7);
  if (art === 'U') {
    fuelle(c, '#b07a4a');
    c.fillStyle = '#8f5d34';
    for (const [x, y] of [[8, 8], [T - 8, 8], [8, T - 8], [T - 8, T - 8]]) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); }
    return;
  }
  fuelle(c, '#ffb627');
  c.fillStyle = '#ffd766';
  rundesRechteck(c, 5, 5, T - 10, 8, 4); c.fill();
  c.fillStyle = '#e08a14';
  rundesRechteck(c, 5, T - 11, T - 10, 6, 3); c.fill();
  c.fillStyle = UMRISS;
  for (const [x, y] of [[7, 7], [T - 7, 7], [7, T - 7], [T - 7, T - 7]]) { c.beginPath(); c.arc(x, y, 2.3, 0, 7); c.fill(); }
  c.font = '700 30px Fredoka, ui-rounded, system-ui, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 5; c.strokeStyle = UMRISS; c.strokeText('?', T / 2, T / 2 + 2);
  c.fillStyle = '#fff'; c.fillText('?', T / 2, T / 2 + 2);
}

function malZiegel(c) {
  rundesRechteck(c, 1.5, 1.5, T - 3, T - 3, 5);
  fuelle(c, '#d9623b');
  c.strokeStyle = '#9e3b22'; c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(4, T / 2); c.lineTo(T - 4, T / 2);
  c.moveTo(T / 2, 4); c.lineTo(T / 2, T / 2);
  c.moveTo(T / 4, T / 2); c.lineTo(T / 4, T - 4);
  c.moveTo(T * 3 / 4, T / 2); c.lineTo(T * 3 / 4, T - 4);
  c.stroke();
  c.fillStyle = '#f08a5e';
  c.fillRect(5, 5, T / 2 - 8, 4); c.fillRect(T / 2 + 3, 5, T / 2 - 8, 4);
}

function malStein(c) {
  rundesRechteck(c, 1.5, 1.5, T - 3, T - 3, 9);
  fuelle(c, '#a5aec0');
  c.fillStyle = '#c4ccd9';
  rundesRechteck(c, 6, 6, T - 18, 9, 4); c.fill();
  c.fillStyle = '#8590a5';
  c.beginPath(); c.ellipse(T - 14, T - 13, 7, 5, 0.3, 0, 7); c.fill();
  c.strokeStyle = '#7d879b'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(10, T - 10); c.lineTo(18, T - 18); c.lineTo(16, T - 26); c.stroke();
}

function malBrett(c) {
  c.fillStyle = '#7d4b2a';
  c.fillRect(8, 10, 5, T - 14); c.fillRect(T - 13, 10, 5, T - 14);
  rundesRechteck(c, -1, 0, T + 2, 13, 4);
  fuelle(c, '#c98a4b');
  c.fillStyle = '#e0a868'; c.fillRect(2, 3, T - 4, 3);
  c.fillStyle = UMRISS; c.beginPath(); c.arc(8, 7, 1.8, 0, 7); c.arc(T - 8, 7, 1.8, 0, 7); c.fill();
}

function malDistel(c) {
  glied(c, T / 2, T, T / 2, T * 0.55, 4, '#4f9e45');
  glied(c, T / 2, T * 0.8, T / 2 - 10, T * 0.68, 3, '#4f9e45');
  glied(c, T / 2, T * 0.85, T / 2 + 10, T * 0.72, 3, '#4f9e45');
  c.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = Math.PI + (i / 11) * Math.PI;
    const r = i % 2 ? 9 : 17;
    c.lineTo(T / 2 + Math.cos(a) * r, T * 0.52 + Math.sin(a) * r);
  }
  c.closePath();
  fuelle(c, '#a14fc7');
  ellipse(c, T / 2, T * 0.56, 9, 7, '#5f9e3d');
}

/** Zeichnet die sichtbaren Kacheln. */
export function zeichneKacheln(ctx, welt, kamX, kamY, sichtB, sichtH, skala, zeit) {
  const x0 = Math.max(0, Math.floor(kamX / T) - 1), x1 = Math.min(welt.breite - 1, Math.ceil((kamX + sichtB) / T));
  const y0 = Math.max(0, Math.floor(kamY / T) - 1), y1 = Math.min(welt.hoehe - 1, Math.ceil((kamY + sichtH) / T));
  const k = welt.karte;
  const boden = (fx, fy) => feld(welt, fx, fy) === '#';
  for (let fy = y0; fy <= y1; fy++) {
    for (let fx = x0; fx <= x1; fx++) {
      const c = k[fy][fx];
      if (c === ' ') continue;
      let bild = null;
      if (c === '#') {
        const oben = !boden(fx, fy - 1), links = !boden(fx - 1, fy), rechts = !boden(fx + 1, fy);
        const sorte = (fx * 7 + fy * 3) % 2;
        bild = kachelBild(`#${+oben}${+links}${+rechts}${sorte}`, skala, (cc) => malBoden(cc, oben, links, rechts, sorte));
      } else if (c === '?' || c === '!' || c === 'U') bild = kachelBild(c === 'U' ? 'U' : '?', skala, (cc) => malKiste(cc, c));
      else if (c === '=') bild = kachelBild('=', skala, malZiegel);
      else if (c === 'X') bild = kachelBild('X', skala, malStein);
      else if (c === '-') bild = kachelBild('-', skala, malBrett);
      else if (c === '^') bild = kachelBild('^', skala, malDistel);
      if (!bild) continue;
      const stoss = welt.stoss.get(`${fx},${fy}`);
      const hoch = stoss ? Math.sin(Math.min(1, stoss / 0.18) * Math.PI) * 10 : 0;
      ctx.drawImage(bild, fx * T - RAND, fy * T - RAND - hoch, T + RAND * 2, T + RAND * 2);
      // Glitzern auf Kisten
      if ((c === '?' || c === '!') && Math.sin(zeit * 2 + fx) > 0.94) {
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        const gx = fx * T + 12 + ((zeit * 60) % 24), gy = fy * T + 10 - hoch;
        ctx.beginPath(); ctx.moveTo(gx, gy - 6); ctx.lineTo(gx + 2, gy - 1); ctx.lineTo(gx + 7, gy); ctx.lineTo(gx + 2, gy + 1);
        ctx.lineTo(gx, gy + 6); ctx.lineTo(gx - 2, gy + 1); ctx.lineTo(gx - 7, gy); ctx.lineTo(gx - 2, gy - 1); ctx.fill();
      }
    }
  }
}

// ============================================================
//  DEKO und HINTERGRUND der Wiese
// ============================================================

export function zeichneDeko(ctx, d, zeit, vorne) {
  const { x, y, saat } = d;
  const wiegen = Math.sin(zeit * 1.6 + saat) * 0.06;
  if (d.art === 'baum' && !vorne) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-8, -60, -10, -110); ctx.lineTo(10, -110); ctx.quadraticCurveTo(8, -60, 14, 0); ctx.closePath();
    fuelle(ctx, '#8a5530');
    ctx.rotate(wiegen * 0.4);
    for (const [bx, by, r, f] of [[-34, -120, 34, '#3f9e48'], [32, -124, 36, '#3f9e48'], [0, -158, 44, '#4fb552'], [-20, -138, 30, '#5cc65c'], [22, -150, 26, '#68d266']]) {
      kreis(ctx, bx, by, r, f);
    }
    for (const [ax, ay] of [[-18, -150], [20, -128], [6, -178]]) kreis(ctx, ax, ay, 5, '#e8463b');
    ctx.restore();
  } else if (d.art === 'busch' && vorne) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(wiegen * 0.3);
    for (const [bx, by, r] of [[-22, -14, 18], [22, -14, 18], [0, -24, 24]]) kreis(ctx, bx, by, r, '#3fa14a');
    ctx.fillStyle = '#3fa14a'; ctx.fillRect(-30, -14, 60, 13);
    ctx.fillStyle = '#6ad06a';
    ctx.beginPath(); ctx.ellipse(-6, -32, 9, 5, -0.3, 0, 7); ctx.fill();
    ctx.restore();
  } else if (d.art === 'blumen' && vorne) {
    for (const [i, f] of [[-14, '#ff6f91'], [0, '#ffd23f'], [14, '#7bc4ff']]) {
      const h = 18 + ((saat + i) % 9);
      ctx.save(); ctx.translate(x + i, y); ctx.rotate(wiegen * 2);
      glied(ctx, 0, 0, 0, -h, 2.5, '#3f9e48');
      for (let b = 0; b < 5; b++) {
        const a = (b / 5) * Math.PI * 2;
        ellipse(ctx, Math.cos(a) * 6, -h + Math.sin(a) * 6, 5, 5, f, true);
      }
      kreis(ctx, 0, -h, 4, '#ffb627');
      ctx.restore();
    }
  } else if (d.art === 'gras' && vorne) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(wiegen * 2);
    ctx.beginPath();
    ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-14, -14, -20, -22); ctx.quadraticCurveTo(-6, -14, -4, -4);
    ctx.quadraticCurveTo(-2, -22, 2, -30); ctx.quadraticCurveTo(6, -18, 4, -4);
    ctx.quadraticCurveTo(10, -16, 20, -20); ctx.quadraticCurveTo(14, -10, 14, 0); ctx.closePath();
    fuelle(ctx, '#56bd4a');
    ctx.restore();
  }
}

/** Hintergrund: Himmel, Sonne, Wolken und Hügel in mehreren Ebenen. */
export function zeichneHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit) {
  const himmel = ctx.createLinearGradient(0, 0, 0, sichtH);
  himmel.addColorStop(0, '#5cb8ff');
  himmel.addColorStop(0.65, '#bfe6ff');
  himmel.addColorStop(1, '#fff4d6');
  ctx.fillStyle = himmel;
  ctx.fillRect(0, 0, sichtB, sichtH);

  // Sonne mit langsam drehenden Strahlen
  const sx = sichtB - 140, sy = 110;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(zeit * 0.1);
  ctx.fillStyle = 'rgba(255, 236, 140, .45)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(10, -90); ctx.lineTo(-10, -90); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  kreis(ctx, sx, sy, 44, '#ffd84a');
  ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(sx - 12, sy - 12, 18, 0, 7); ctx.fill();

  // Wolken (Ebene 0.15)
  const wolkenAbstand = 520;
  const wv = kamX * 0.15 + zeit * 8;
  for (let i = Math.floor(wv / wolkenAbstand) - 1; i <= Math.floor((wv + sichtB) / wolkenAbstand) + 1; i++) {
    const x = i * wolkenAbstand - wv + ((i * 137) % 200);
    const y = 70 + ((i * 89) % 140);
    wolke(ctx, x, y, 0.8 + ((i * 31) % 5) / 10);
  }

  // Ferne Hügel (0.25) und nahe Hügel (0.5)
  huegel(ctx, kamX * 0.25, sichtB, sichtH - 150 - kamY * 0.1, 90, 0.004, '#9fd8a0', '#8cc88f', 1);
  huegel(ctx, kamX * 0.5, sichtB, sichtH - 90 - kamY * 0.2, 70, 0.007, '#6cc069', '#5aae58', 2);
}

function wolke(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(-40, 8, 24, Math.PI * 0.5, Math.PI * 1.5);
  ctx.arc(-14, -12, 28, Math.PI, Math.PI * 1.9);
  ctx.arc(22, -8, 30, Math.PI * 1.2, Math.PI * 2);
  ctx.arc(48, 10, 22, Math.PI * 1.5, Math.PI * 0.5);
  ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(80, 110, 160, .35)'; ctx.stroke();
  ctx.fillStyle = '#e4f1ff';
  ctx.beginPath(); ctx.ellipse(4, 24, 50, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function huegel(ctx, verschiebung, sichtB, basis, hoehe, frequenz, farbe, punkte, saat) {
  ctx.beginPath();
  ctx.moveTo(0, basis + 400);
  for (let x = 0; x <= sichtB + 20; x += 20) {
    const wx = x + verschiebung;
    const y = basis - hoehe * (0.55 + 0.3 * Math.sin(wx * frequenz + saat) + 0.15 * Math.sin(wx * frequenz * 2.7 + saat * 3));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(sichtB + 20, basis + 400);
  ctx.closePath();
  ctx.fillStyle = farbe; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(40, 80, 50, .35)'; ctx.stroke();
  // Büsche/Punkte auf den Hügeln
  ctx.fillStyle = punkte;
  const abstand = 90;
  for (let i = Math.floor(verschiebung / abstand); i < (verschiebung + sichtB) / abstand + 1; i++) {
    const wx = i * abstand + ((i * 53) % 40);
    const x = wx - verschiebung;
    const y = basis - hoehe * (0.55 + 0.3 * Math.sin(wx * frequenz + saat) + 0.15 * Math.sin(wx * frequenz * 2.7 + saat * 3));
    ctx.beginPath(); ctx.arc(x, y + 30 + ((i * 17) % 30), 9 + (i % 3) * 3, 0, Math.PI * 2); ctx.fill();
  }
}

/** Ziel-Fahne. */
export function zeichneZiel(ctx, ziel, zeit, erreicht) {
  const { x, y } = ziel;
  glied(ctx, x, y, x, y - 240, 7, '#e9edf3');
  kreis(ctx, x, y - 246, 9, '#ffc928');
  rundesRechteck(ctx, x - 22, y - 14, 44, 16, 4); fuelle(ctx, '#a5aec0');
  const fy = erreicht ? y - 60 : y - 228;
  ctx.beginPath();
  ctx.moveTo(x + 4, fy);
  for (let i = 0; i <= 8; i++) {
    const px = x + 4 + i * 8;
    ctx.lineTo(px, fy + Math.sin(zeit * 6 - i * 0.7) * 4 * (i / 8));
  }
  for (let i = 8; i >= 0; i--) {
    const px = x + 4 + i * 8;
    ctx.lineTo(px, fy + 42 + Math.sin(zeit * 6 - i * 0.7) * 4 * (i / 8));
  }
  ctx.closePath();
  fuelle(ctx, '#3fb85a');
  ctx.font = '700 24px Fredoka, ui-rounded, system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff'; ctx.fillText('★', x + 36, fy + 22);
}

/** Dornenhecke, die die Arena schließt. */
export function zeichneHecke(ctx, x, boden, hoehe, zeit) {
  for (let i = 0; i < hoehe; i += 34) {
    const wackeln = Math.sin(zeit * 3 + i) * 2;
    kreis(ctx, x + wackeln, boden - i - 18, 22, i % 68 ? '#2f7d3a' : '#3a8f45');
    ctx.fillStyle = '#e8463b';
    ctx.beginPath(); ctx.arc(x + wackeln + 8, boden - i - 26, 4, 0, 7); ctx.fill();
  }
}
