// ============================================================
//  SNAKE – die drei Optiken
//    dos    altes Handy: grünes Pixel-Display, dunkle Punkte
//    comic  süße Luftschlange mit Partyhut, sammelt Party-Sachen
//    edel   freundliche Dschungel-Schlange, frisst Früchte (ruhig)
//
//  Alles wird direkt gezeichnet – keine Bilddateien nötig.
//  Koordinaten im Spiel: Kästchen (0 … SPALTEN-1, 0 … ZEILEN-1).
// ============================================================

import { SPALTEN, ZEILEN, RICHTUNGEN, schrittVon } from './regeln.js';

export const OPTIKEN = {
  comic: { name: 'Comic' },
  edel: { name: 'Edel' },
  dos: { name: 'DOS' },
};

/** Kacheln → Comic, Liste → Edel, DOS → DOS (altes Handy) */
export function optikFuerAnsicht(ansicht) {
  return { kacheln: 'comic', liste: 'edel', dos: 'dos' }[ansicht] ?? 'comic';
}

const Z = 32;                    // ein Kästchen = 32 Einheiten (Comic/Edel)
const W = SPALTEN * Z;
const H = ZEILEN * Z;
const LINIE = '#2b1d4a';         // Comic-Umriss
const PARTY = ['#ff6fa5', '#ffd23f', '#4cd6a0', '#4cc3ff', '#b98cff', '#ff9f43'];

function rr(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
}

// Zufall mit festem Startwert, damit Hintergründe immer gleich aussehen
function zufall(start) {
  let s = start;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

// ============================================================
//  HINTERGRUND (ganzer Bildschirm, CSS-Pixel, wird zwischengespeichert)
// ============================================================
let hg = { schluessel: '', bild: null };

export function zeichneHintergrund(ctx, optik, bw, bh) {
  const schluessel = `${optik}|${bw}|${bh}`;
  if (hg.schluessel !== schluessel) {
    hg = { schluessel, bild: maleHintergrund(optik, bw, bh) };
  }
  ctx.drawImage(hg.bild, 0, 0, bw, bh);
}

function maleHintergrund(optik, bw, bh) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bw));
  c.height = Math.max(1, Math.round(bh));
  const g = c.getContext('2d');
  const z = zufall(7);
  if (optik === 'dos') {
    const v = g.createLinearGradient(0, 0, 0, bh);
    v.addColorStop(0, '#2b3a5c');
    v.addColorStop(1, '#151c2e');
    g.fillStyle = v;
    g.fillRect(0, 0, bw, bh);
  } else if (optik === 'comic') {
    const v = g.createLinearGradient(0, 0, bw, bh);
    v.addColorStop(0, '#ffe1f0');
    v.addColorStop(1, '#dff0ff');
    g.fillStyle = v;
    g.fillRect(0, 0, bw, bh);
    // Konfetti am Rand
    for (let i = 0; i < 140; i++) {
      const x = z() * bw, y = z() * bh;
      g.save();
      g.translate(x, y);
      g.rotate(z() * 6.3);
      g.globalAlpha = 0.55;
      g.fillStyle = PARTY[i % PARTY.length];
      if (i % 3 === 0) { g.beginPath(); g.arc(0, 0, 3.5, 0, 7); g.fill(); } else g.fillRect(-5, -2, 10, 4);
      g.restore();
    }
  } else {
    const v = g.createRadialGradient(bw / 2, bh * 0.5, 60, bw / 2, bh / 2, Math.max(bw, bh) * 0.75);
    v.addColorStop(0, '#244a32');
    v.addColorStop(1, '#0b1a11');
    g.fillStyle = v;
    g.fillRect(0, 0, bw, bh);
    // große Dschungelblätter am Rand (ruhig, dunkel)
    const blaetter = 22;
    for (let i = 0; i < blaetter; i++) {
      const seite = i % 4;
      const u = z();
      let x, y, w;
      if (seite === 0) { x = u * bw; y = -20 + z() * 60; w = Math.PI / 2; }
      else if (seite === 1) { x = u * bw; y = bh + 20 - z() * 60; w = -Math.PI / 2; }
      else if (seite === 2) { x = -20 + z() * 60; y = u * bh; w = 0; }
      else { x = bw + 20 - z() * 60; y = u * bh; w = Math.PI; }
      blatt(g, x, y, 70 + z() * 90, w + (z() - 0.5) * 1.2, ['#16361f', '#1c432a', '#123020', '#21502f'][i % 4]);
    }
  }
  return c;
}

function blatt(g, x, y, laenge, winkel, farbe) {
  g.save();
  g.translate(x, y);
  g.rotate(winkel);
  g.fillStyle = farbe;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(laenge * 0.5, -laenge * 0.42, laenge, 0);
  g.quadraticCurveTo(laenge * 0.5, laenge * 0.42, 0, 0);
  g.fill();
  g.strokeStyle = 'rgba(120,180,110,.12)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(laenge * 0.92, 0);
  for (let i = 1; i < 5; i++) {
    const p = (laenge * i) / 5.5;
    g.moveTo(p, 0); g.lineTo(p + laenge * 0.12, -laenge * 0.16);
    g.moveTo(p, 0); g.lineTo(p + laenge * 0.12, laenge * 0.16);
  }
  g.stroke();
  g.restore();
}

// ============================================================
//  SPIELFELD
//  info = { dpr, flaeche: {x,y,w,h}, t (0…1 zwischen zwei Schritten), uhr, effekte, ende }
// ============================================================
export function zeichneSpiel(ctx, optik, s, info) {
  if (optik === 'dos') { zeichneHandy(ctx, s, info); return; }
  const { dpr, flaeche } = info;
  const rand = 26;
  const k = Math.min(flaeche.w / (W + rand * 2), flaeche.h / (H + rand * 2));
  const ox = flaeche.x + (flaeche.w - W * k) / 2;
  const oy = flaeche.y + (flaeche.h - H * k) / 2;
  ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);

  if (optik === 'comic') comicRahmen(ctx); else edelRahmen(ctx);

  ctx.save();
  rr(ctx, 0, 0, W, H, optik === 'comic' ? 16 : 10);
  ctx.clip();
  if (optik === 'comic') comicBoden(ctx); else edelBoden(ctx);

  for (const m of s.mauern) mauer(ctx, optik, m.x, m.y, s);
  if (s.futter) futter(ctx, optik, s.futter.sorte, (s.futter.x + 0.5) * Z, (s.futter.y + 0.5) * Z, Z / 2, info.uhr, false);
  if (s.bonus) {
    const blinkt = s.bonus.rest < 10 && Math.sin(info.uhr * 10) < -0.2;
    if (!blinkt) futter(ctx, optik, s.bonus.sorte, (s.bonus.x + 0.5) * Z, (s.bonus.y + 0.5) * Z, Z / 2, info.uhr, true);
  }
  schlange(ctx, optik, s, info);
  zeichneEffekte(ctx, optik, info.effekte);
  ctx.restore();
}

// ---------- Rahmen und Boden ----------
function comicRahmen(g) {
  rr(g, -12, -12, W + 24, H + 24, 26);
  g.fillStyle = '#ffffff';
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = LINIE;
  g.stroke();
  // Wimpelkette oben
  const n = 16;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-4, -12);
  for (let i = 0; i <= n; i++) g.lineTo(-4 + ((W + 8) * i) / n, -12 + Math.sin((i / n) * Math.PI) * 6);
  g.stroke();
  for (let i = 0; i < n; i++) {
    const x1 = -4 + ((W + 8) * i) / n, x2 = -4 + ((W + 8) * (i + 1)) / n;
    const y1 = -12 + Math.sin((i / n) * Math.PI) * 6, y2 = -12 + Math.sin(((i + 1) / n) * Math.PI) * 6;
    g.beginPath();
    g.moveTo(x1 + 3, y1);
    g.lineTo(x2 - 3, y2);
    g.lineTo((x1 + x2) / 2, (y1 + y2) / 2 + 16);
    g.closePath();
    g.fillStyle = PARTY[i % PARTY.length];
    g.fill();
    g.lineWidth = 2;
    g.stroke();
  }
}

let comicBodenBild = null;
function comicBoden(g) {
  if (!comicBodenBild) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const b = c.getContext('2d');
    b.fillStyle = '#fff8ec';
    b.fillRect(0, 0, W, H);
    for (let y = 0; y < ZEILEN; y++) {
      for (let x = 0; x < SPALTEN; x++) {
        if ((x + y) % 2) continue;
        b.fillStyle = '#fff0d6';
        b.fillRect(x * Z, y * Z, Z, Z);
      }
    }
    const z = zufall(3);
    for (let i = 0; i < 60; i++) {
      b.fillStyle = PARTY[i % PARTY.length];
      b.globalAlpha = 0.18;
      b.beginPath();
      b.arc(z() * W, z() * H, 3 + z() * 3, 0, 7);
      b.fill();
    }
    comicBodenBild = c;
  }
  g.drawImage(comicBodenBild, 0, 0);
}

function edelRahmen(g) {
  rr(g, -14, -14, W + 28, H + 28, 18);
  const v = g.createLinearGradient(0, -14, 0, H + 14);
  v.addColorStop(0, '#6e5230');
  v.addColorStop(1, '#4a361e');
  g.fillStyle = v;
  g.fill();
  g.lineWidth = 1.5;
  g.strokeStyle = 'rgba(212,175,55,.55)';
  rr(g, -6, -6, W + 12, H + 12, 12);
  g.stroke();
}

let edelBodenBild = null;
function edelBoden(g) {
  if (!edelBodenBild) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const b = c.getContext('2d');
    const v = b.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.7);
    v.addColorStop(0, '#36572f');
    v.addColorStop(1, '#253f22');
    b.fillStyle = v;
    b.fillRect(0, 0, W, H);
    for (let y = 0; y < ZEILEN; y++) {
      for (let x = 0; x < SPALTEN; x++) {
        if ((x + y) % 2) continue;
        b.fillStyle = 'rgba(255,255,220,.025)';
        b.fillRect(x * Z, y * Z, Z, Z);
      }
    }
    // ein paar Grashalme und Moos-Flecken
    const z = zufall(11);
    for (let i = 0; i < 70; i++) {
      const x = z() * W, y = z() * H;
      b.strokeStyle = 'rgba(150,200,110,.13)';
      b.lineWidth = 1.5;
      b.beginPath();
      b.moveTo(x, y);
      b.quadraticCurveTo(x + 2, y - 5, x + (z() - 0.5) * 6, y - 9);
      b.stroke();
    }
    edelBodenBild = c;
  }
  g.drawImage(edelBodenBild, 0, 0);
}

function mauer(g, optik, x, y) {
  const px = x * Z, py = y * Z;
  if (optik === 'comic') {
    rr(g, px + 1.5, py + 1.5, Z - 3, Z - 3, 6);
    g.fillStyle = '#b98cff';
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = LINIE;
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.45)';
    g.fillRect(px + 6, py + 6, Z - 18, 4);
  } else {
    // Stein mit Moos
    rr(g, px + 1, py + 1, Z - 2, Z - 2, 5);
    const v = g.createLinearGradient(px, py, px, py + Z);
    v.addColorStop(0, '#7b7466');
    v.addColorStop(1, '#4e493f');
    g.fillStyle = v;
    g.fill();
    g.fillStyle = 'rgba(110,170,80,.55)';
    g.beginPath();
    g.ellipse(px + Z * 0.5, py + 4, Z * 0.42, 4, 0, 0, Math.PI);
    g.fill();
  }
}

// ============================================================
//  FUTTER
// ============================================================
export function futter(g, optik, sorte, cx, cy, r, uhr, bonus) {
  // ganz sanftes Schweben (Edel noch ruhiger als Comic)
  const hub = optik === 'comic' ? Math.sin(uhr * 2.4 + cx) * 1.6 : Math.sin(uhr * 1.4 + cx) * 0.8;
  g.save();
  g.translate(cx, cy + hub);
  g.scale(1.15, 1.15);
  if (bonus) {
    const puls = 1 + Math.sin(uhr * 2.2) * 0.05;
    g.scale(1.15 * puls, 1.15 * puls);
    g.globalAlpha = 0.35;
    g.fillStyle = optik === 'comic' ? '#fff27a' : '#f3d36b';
    g.beginPath();
    g.arc(0, 0, r * 1.05, 0, 7);
    g.fill();
    g.globalAlpha = 1;
  }
  if (optik === 'comic') (bonus ? COMIC_BONUS : COMIC_FUTTER)[sorte % (bonus ? 3 : 5)](g, r, uhr);
  else (bonus ? EDEL_BONUS : EDEL_FUTTER)[sorte % (bonus ? 3 : 5)](g, r, uhr);
  g.restore();
}

function umriss(g, breite = 2.4) {
  g.lineWidth = breite;
  g.strokeStyle = LINIE;
  g.lineJoin = 'round';
  g.stroke();
}

// ---- Comic: Party-Sachen ----
const COMIC_FUTTER = [
  // Luftballon
  (g, r) => {
    g.beginPath();
    g.moveTo(0, r * 0.45);
    g.quadraticCurveTo(r * 0.25, r * 0.75, -r * 0.05, r * 0.98);
    g.lineWidth = 1.8; g.strokeStyle = LINIE; g.stroke();
    g.beginPath();
    g.ellipse(0, -r * 0.18, r * 0.58, r * 0.68, 0, 0, 7);
    g.fillStyle = '#ff5d7a'; g.fill(); umriss(g);
    g.beginPath();
    g.moveTo(-r * 0.12, r * 0.52); g.lineTo(r * 0.12, r * 0.52); g.lineTo(0, r * 0.42); g.closePath();
    g.fillStyle = '#ff5d7a'; g.fill(); umriss(g, 1.6);
    g.fillStyle = 'rgba(255,255,255,.75)';
    g.beginPath(); g.ellipse(-r * 0.22, -r * 0.42, r * 0.12, r * 0.2, -0.5, 0, 7); g.fill();
  },
  // Geschenk
  (g, r) => {
    rr(g, -r * 0.62, -r * 0.3, r * 1.24, r * 0.95, 3);
    g.fillStyle = '#4cc3ff'; g.fill(); umriss(g);
    rr(g, -r * 0.74, -r * 0.52, r * 1.48, r * 0.3, 3);
    g.fillStyle = '#4cc3ff'; g.fill(); umriss(g);
    g.fillStyle = '#ffd23f';
    g.fillRect(-r * 0.12, -r * 0.51, r * 0.24, r * 1.15);
    g.beginPath();
    g.ellipse(-r * 0.28, -r * 0.68, r * 0.26, r * 0.16, 0.4, 0, 7);
    g.ellipse(r * 0.28, -r * 0.68, r * 0.26, r * 0.16, -0.4, 0, 7);
    g.fill(); umriss(g, 2);
  },
  // Cupcake
  (g, r) => {
    g.beginPath();
    g.moveTo(-r * 0.55, 0); g.lineTo(r * 0.55, 0); g.lineTo(r * 0.4, r * 0.75); g.lineTo(-r * 0.4, r * 0.75); g.closePath();
    g.fillStyle = '#ff9fc8'; g.fill(); umriss(g);
    g.beginPath();
    for (let i = -1; i <= 1; i++) { g.moveTo(i * r * 0.2, r * 0.08); g.lineTo(i * r * 0.16, r * 0.68); }
    g.lineWidth = 1.4; g.strokeStyle = 'rgba(43,29,74,.45)'; g.stroke();
    g.beginPath();
    g.arc(-r * 0.3, -r * 0.08, r * 0.3, Math.PI * 0.5, Math.PI * 1.6);
    g.arc(0, -r * 0.3, r * 0.34, Math.PI * 1.05, Math.PI * 1.95);
    g.arc(r * 0.3, -r * 0.08, r * 0.3, Math.PI * 1.4, Math.PI * 0.5);
    g.closePath();
    g.fillStyle = '#fff4fb'; g.fill(); umriss(g);
    g.beginPath(); g.arc(0, -r * 0.66, r * 0.15, 0, 7); g.fillStyle = '#ff4d6d'; g.fill(); umriss(g, 1.8);
    [['#4cc3ff', -0.3, -0.15], ['#ffd23f', 0.2, -0.3], ['#4cd6a0', 0.3, -0.05]].forEach(([f, x, y]) => {
      g.fillStyle = f; g.fillRect(r * x, r * y, r * 0.14, r * 0.06);
    });
  },
  // Bonbon
  (g, r) => {
    g.rotate(-0.35);
    g.beginPath();
    g.moveTo(-r * 0.38, 0); g.lineTo(-r * 0.85, -r * 0.32); g.lineTo(-r * 0.85, r * 0.32); g.closePath();
    g.moveTo(r * 0.38, 0); g.lineTo(r * 0.85, -r * 0.32); g.lineTo(r * 0.85, r * 0.32); g.closePath();
    g.fillStyle = '#d6b8ff'; g.fill(); umriss(g, 2);
    g.beginPath(); g.ellipse(0, 0, r * 0.45, r * 0.38, 0, 0, 7);
    g.fillStyle = '#b98cff'; g.fill(); umriss(g);
    g.beginPath(); g.moveTo(-r * 0.15, -r * 0.34); g.quadraticCurveTo(0, 0, -r * 0.15, r * 0.34);
    g.moveTo(r * 0.12, -r * 0.36); g.quadraticCurveTo(r * 0.27, 0, r * 0.12, r * 0.36);
    g.lineWidth = 2.4; g.strokeStyle = '#fff'; g.stroke();
  },
  // Lolli
  (g, r) => {
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, r * 0.98);
    g.lineWidth = 3.5; g.strokeStyle = LINIE; g.stroke();
    g.lineWidth = 1.8; g.strokeStyle = '#fff'; g.stroke();
    g.beginPath(); g.arc(0, -r * 0.18, r * 0.55, 0, 7);
    g.fillStyle = '#ffd23f'; g.fill(); umriss(g);
    g.beginPath();
    for (let a = 0; a < 12; a += 0.25) {
      const rad = (a / 12) * r * 0.48;
      const x = Math.cos(a) * rad, y = -r * 0.18 + Math.sin(a) * rad;
      if (a === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.lineWidth = 2.4; g.strokeStyle = '#ff5d7a'; g.stroke();
  },
];

const COMIC_BONUS = [
  // Torte mit Kerze
  (g, r, uhr) => {
    rr(g, -r * 0.75, 0, r * 1.5, r * 0.62, 4);
    g.fillStyle = '#ffd9a0'; g.fill(); umriss(g);
    rr(g, -r * 0.5, -r * 0.42, r, r * 0.46, 4);
    g.fillStyle = '#ff9fc8'; g.fill(); umriss(g);
    g.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-r * 0.36 + i * r * 0.24, -r * 0.4, r * 0.09, 0, Math.PI); g.fill(); }
    g.fillStyle = '#4cc3ff'; g.fillRect(-r * 0.06, -r * 0.82, r * 0.12, r * 0.4);
    const f = 1 + Math.sin(uhr * 6) * 0.08;
    g.beginPath(); g.ellipse(0, -r * 0.94, r * 0.09 * f, r * 0.15 * f, 0, 0, 7);
    g.fillStyle = '#ffb02e'; g.fill();
  },
  // Discokugel
  (g, r, uhr) => {
    g.beginPath(); g.moveTo(0, -r * 0.62); g.lineTo(0, -r); g.lineWidth = 2; g.strokeStyle = LINIE; g.stroke();
    g.beginPath(); g.arc(0, 0, r * 0.62, 0, 7);
    g.fillStyle = '#d7defa'; g.fill();
    g.save(); g.clip();
    g.strokeStyle = 'rgba(43,29,74,.35)'; g.lineWidth = 1.2;
    for (let i = -3; i <= 3; i++) {
      g.beginPath(); g.moveTo(-r, i * r * 0.18); g.lineTo(r, i * r * 0.18); g.stroke();
      g.beginPath(); g.ellipse(0, 0, Math.abs(i) * r * 0.2, r * 0.62, 0, 0, 7); g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,.9)';
    g.fillRect(-r * 0.36, -r * 0.4, r * 0.18, r * 0.16);
    g.fillStyle = PARTY[Math.floor(uhr * 2) % PARTY.length];
    g.globalAlpha = 0.6;
    g.fillRect(r * 0.12, r * 0.05, r * 0.18, r * 0.16);
    g.restore();
    g.beginPath(); g.arc(0, 0, r * 0.62, 0, 7); umriss(g);
  },
  // Krone
  (g, r) => {
    g.beginPath();
    g.moveTo(-r * 0.7, r * 0.45); g.lineTo(-r * 0.75, -r * 0.4); g.lineTo(-r * 0.35, -r * 0.05);
    g.lineTo(0, -r * 0.6); g.lineTo(r * 0.35, -r * 0.05); g.lineTo(r * 0.75, -r * 0.4); g.lineTo(r * 0.7, r * 0.45);
    g.closePath();
    g.fillStyle = '#ffd23f'; g.fill(); umriss(g);
    [['#ff4d6d', 0], ['#4cc3ff', -0.4], ['#4cd6a0', 0.4]].forEach(([f, x]) => {
      g.beginPath(); g.arc(r * x, r * 0.22, r * 0.1, 0, 7); g.fillStyle = f; g.fill(); umriss(g, 1.4);
    });
  },
];

// ---- Edel: Früchte ----
function kugel(g, x, y, rad, hell, dunkel) {
  const v = g.createRadialGradient(x - rad * 0.35, y - rad * 0.4, rad * 0.1, x, y, rad);
  v.addColorStop(0, hell);
  v.addColorStop(1, dunkel);
  g.fillStyle = v;
  g.beginPath();
  g.arc(x, y, rad, 0, 7);
  g.fill();
}
function stiel(g, x1, y1, x2, y2) {
  g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2 + 2, (y1 + y2) / 2, x2, y2);
  g.lineWidth = 2; g.strokeStyle = '#5a3d1e'; g.lineCap = 'round'; g.stroke();
}
function blaettchen(g, x, y, w, l = 7) {
  g.save(); g.translate(x, y); g.rotate(w);
  g.beginPath(); g.ellipse(l * 0.5, 0, l * 0.55, l * 0.25, 0, 0, 7);
  g.fillStyle = '#5aa845'; g.fill();
  g.restore();
}
function schatten(g, r) {
  g.fillStyle = 'rgba(0,0,0,.22)';
  g.beginPath(); g.ellipse(0, r * 0.78, r * 0.55, r * 0.14, 0, 0, 7); g.fill();
}

const EDEL_FUTTER = [
  // Apfel
  (g, r) => {
    schatten(g, r);
    kugel(g, -r * 0.18, r * 0.05, r * 0.5, '#f0646a', '#9e1f2a');
    kugel(g, r * 0.18, r * 0.05, r * 0.5, '#e8545c', '#8e1b24');
    stiel(g, 0, -r * 0.38, r * 0.08, -r * 0.7);
    blaettchen(g, r * 0.08, -r * 0.6, -0.5, r * 0.5);
  },
  // Orange
  (g, r) => {
    schatten(g, r);
    kugel(g, 0, r * 0.05, r * 0.6, '#ffc062', '#d36a12');
    g.fillStyle = 'rgba(120,60,0,.18)';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(Math.cos(i) * r * 0.3, r * 0.05 + Math.sin(i * 2) * r * 0.3, 1, 0, 7); g.fill(); }
    blaettchen(g, 0, -r * 0.52, -0.4, r * 0.45);
  },
  // Kirschen
  (g, r) => {
    schatten(g, r);
    stiel(g, -r * 0.3, r * 0.1, r * 0.1, -r * 0.75);
    stiel(g, r * 0.32, r * 0.2, r * 0.1, -r * 0.75);
    kugel(g, -r * 0.3, r * 0.3, r * 0.34, '#e04a5f', '#7d0f22');
    kugel(g, r * 0.32, r * 0.38, r * 0.34, '#e04a5f', '#7d0f22');
    blaettchen(g, r * 0.1, -r * 0.72, 0.3, r * 0.5);
  },
  // Weintrauben
  (g, r) => {
    schatten(g, r);
    stiel(g, 0, -r * 0.4, r * 0.05, -r * 0.75);
    const p = [[-0.3, -0.25], [0, -0.28], [0.3, -0.25], [-0.16, 0.05], [0.16, 0.05], [0, 0.35]];
    p.forEach(([x, y]) => kugel(g, r * x, r * y, r * 0.2, '#a77ad6', '#4b2a78'));
    blaettchen(g, r * 0.05, -r * 0.7, -0.6, r * 0.5);
  },
  // Birne
  (g, r) => {
    schatten(g, r);
    kugel(g, 0, r * 0.22, r * 0.5, '#e2ea7a', '#8c9a24');
    kugel(g, 0, -r * 0.22, r * 0.3, '#e2ea7a', '#9aa82c');
    stiel(g, 0, -r * 0.48, r * 0.12, -r * 0.78);
  },
];

const GOLD_HELL = '#ffe9a0';
const GOLD_DUNKEL = '#b3821b';
const EDEL_BONUS = [
  // goldene Ananas
  (g, r) => {
    schatten(g, r);
    for (let i = -2; i <= 2; i++) {
      g.save(); g.translate(0, -r * 0.35); g.rotate(i * 0.35);
      g.beginPath(); g.ellipse(0, -r * 0.25, r * 0.1, r * 0.3, 0, 0, 7);
      g.fillStyle = '#4f9a3c'; g.fill(); g.restore();
    }
    g.beginPath(); g.ellipse(0, r * 0.15, r * 0.42, r * 0.55, 0, 0, 7);
    const v = g.createRadialGradient(-r * 0.15, 0, 2, 0, r * 0.15, r * 0.6);
    v.addColorStop(0, GOLD_HELL); v.addColorStop(1, GOLD_DUNKEL);
    g.fillStyle = v; g.fill();
    g.save(); g.clip();
    g.strokeStyle = 'rgba(110,70,10,.35)'; g.lineWidth = 1.2;
    for (let i = -4; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * r * 0.2 - r, -r * 0.6); g.lineTo(i * r * 0.2 + r, r * 1.2); g.stroke();
      g.beginPath(); g.moveTo(i * r * 0.2 + r, -r * 0.6); g.lineTo(i * r * 0.2 - r, r * 1.2); g.stroke();
    }
    g.restore();
  },
  // Sternfrucht
  (g, r) => {
    schatten(g, r);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r * 0.32 : r * 0.72;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    g.closePath();
    const v = g.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r * 0.75);
    v.addColorStop(0, GOLD_HELL); v.addColorStop(1, GOLD_DUNKEL);
    g.fillStyle = v; g.fill();
    g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,240,190,.4)'; g.stroke();
  },
  // goldene Banane
  (g, r) => {
    schatten(g, r);
    g.beginPath();
    g.moveTo(-r * 0.7, -r * 0.35);
    g.quadraticCurveTo(-r * 0.2, r * 0.75, r * 0.7, -r * 0.2);
    g.quadraticCurveTo(-r * 0.1, r * 0.3, -r * 0.7, -r * 0.35);
    const v = g.createLinearGradient(0, -r * 0.3, 0, r * 0.5);
    v.addColorStop(0, GOLD_HELL); v.addColorStop(1, GOLD_DUNKEL);
    g.fillStyle = v; g.fill();
    g.fillStyle = '#5a3d1e';
    g.beginPath(); g.arc(-r * 0.7, -r * 0.35, 2.2, 0, 7); g.arc(r * 0.7, -r * 0.2, 2, 0, 7); g.fill();
  },
];

// ============================================================
//  SCHLANGE (Comic und Edel: weich gleitend)
// ============================================================

/** Punkte der Schlange (Kopf zuerst) in Kästchen, mit weichem Übergang t (0…1). */
function punkteDerSchlange(s, t) {
  const sch = s.schlange;
  const pts = [];
  if (sch.length > 1) {
    const [dx, dy] = schrittVon(sch[1], sch[0]);
    pts.push({ x: sch[1].x + dx * t, y: sch[1].y + dy * t });
  } else pts.push({ ...sch[0] });
  for (let i = 1; i < sch.length; i++) pts.push({ x: sch[i].x, y: sch[i].y });
  if (s.alterSchwanz) {
    const letzter = sch[sch.length - 1];
    const [dx, dy] = schrittVon(letzter, s.alterSchwanz);
    pts.push({ x: letzter.x + dx * (1 - t), y: letzter.y + dy * (1 - t) });
  }
  return pts;
}

/** Zerlegt die Punkte in Stücke – beim Durchgang durch den Rand gibt es einen Sprung. */
function stuecke(pts) {
  const liste = [[pts[0]]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (Math.abs(a.x - b.x) > 1.01 || Math.abs(a.y - b.y) > 1.01) liste.push([]);
    liste[liste.length - 1].push(b);
  }
  return liste;
}

function schlange(g, optik, s, info) {
  const t = s.ende || info.wartet ? 1 : info.t;
  const pts = punkteDerSchlange(s, t);
  // Beim Durchgang durch den Rand: auch auf der anderen Seite zeichnen
  const versaetze = [[0, 0]];
  const kopf = pts[0];
  if (kopf.x < 0) versaetze.push([SPALTEN, 0]);
  if (kopf.x > SPALTEN - 1) versaetze.push([-SPALTEN, 0]);
  if (kopf.y < 0) versaetze.push([0, ZEILEN]);
  if (kopf.y > ZEILEN - 1) versaetze.push([0, -ZEILEN]);
  const schwanz = pts[pts.length - 1];
  if (schwanz.x < 0) versaetze.push([SPALTEN, 0]);
  if (schwanz.x > SPALTEN - 1) versaetze.push([-SPALTEN, 0]);
  if (schwanz.y < 0) versaetze.push([0, ZEILEN]);
  if (schwanz.y > ZEILEN - 1) versaetze.push([0, -ZEILEN]);
  for (const [vx, vy] of versaetze) {
    g.save();
    g.translate(vx * Z, vy * Z);
    if (optik === 'comic') comicSchlange(g, s, pts, info);
    else edelSchlange(g, s, pts, info);
    g.restore();
  }
}

const mitte = (p) => [(p.x + 0.5) * Z, (p.y + 0.5) * Z];

function pfad(g, stueck) {
  g.beginPath();
  stueck.forEach((p, i) => {
    const [x, y] = mitte(p);
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  });
}

function vorneFutter(s) {
  const [dx, dy] = RICHTUNGEN[s.warteschlange[0] ?? s.richtung];
  const k = s.schlange[0];
  const x = (k.x + dx + SPALTEN) % SPALTEN, y = (k.y + dy + ZEILEN) % ZEILEN;
  return (s.futter && s.futter.x === x && s.futter.y === y) || (s.bonus && s.bonus.x === x && s.bonus.y === y);
}

// ---- Comic: Luftschlange ----
function comicSchlange(g, s, pts, info) {
  const dicke = Z * 0.62;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const teile = stuecke(pts);
  // Umriss
  for (const st of teile) { pfad(g, st); g.lineWidth = dicke + 6; g.strokeStyle = LINIE; g.stroke(); }
  // bunte Streifen (vom Schwanz zum Kopf, damit der Kopf oben liegt)
  for (let i = pts.length - 2; i >= 0; i--) {
    const a = pts[i], b = pts[i + 1];
    if (Math.abs(a.x - b.x) > 1.01 || Math.abs(a.y - b.y) > 1.01) continue;
    const [x1, y1] = mitte(a), [x2, y2] = mitte(b);
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
    g.lineWidth = dicke; g.strokeStyle = PARTY[i % PARTY.length]; g.stroke();
  }
  // Glanzlinie
  for (const st of teile) {
    pfad(g, st);
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.55)';
    g.setLineDash([6, 10]); g.stroke(); g.setLineDash([]);
  }
  // Ringel am Schwanzende (wie bei einer echten Luftschlange)
  const ende = pts[pts.length - 1], vor = pts[pts.length - 2] ?? ende;
  const [ex, ey] = mitte(ende);
  const wink = Math.atan2(ende.y - vor.y, ende.x - vor.x);
  g.save(); g.translate(ex, ey); g.rotate(wink);
  g.beginPath();
  for (let a = 0; a < 9; a += 0.3) {
    const rad = 2 + a * 1.2;
    const x = 6 + Math.cos(a + Math.PI) * rad * 0.8 + a * 1.2, y = Math.sin(a + Math.PI) * rad * 0.8;
    if (a === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.lineWidth = 6; g.strokeStyle = LINIE; g.stroke();
  g.lineWidth = 3; g.strokeStyle = PARTY[(pts.length - 2) % PARTY.length]; g.stroke();
  g.restore();

  // Kopf
  const [kx, ky] = mitte(pts[0]);
  const [dx, dy] = RICHTUNGEN[s.richtung];
  const r = Z * 0.5;
  g.beginPath(); g.arc(kx, ky, r, 0, 7);
  g.fillStyle = '#ff8fbf'; g.fill(); umriss(g, 3);
  // Bäckchen
  g.fillStyle = 'rgba(255,90,130,.5)';
  g.beginPath(); g.ellipse(kx - r * 0.55 + dx * 3, ky + r * 0.3, r * 0.18, r * 0.12, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(kx + r * 0.55 + dx * 3, ky + r * 0.3, r * 0.18, r * 0.12, 0, 0, 7); g.fill();
  // Augen schauen in Fahrtrichtung
  const ax = dx * r * 0.18, ay = dy * r * 0.12;
  for (const seite of [-1, 1]) {
    const x = kx + seite * r * 0.34 + ax, y = ky - r * 0.12 + ay;
    if (s.ende && s.ende !== 'voll') {
      g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4);
      g.lineWidth = 2.5; g.strokeStyle = LINIE; g.stroke();
      continue;
    }
    g.beginPath(); g.ellipse(x, y, r * 0.24, r * 0.29, 0, 0, 7);
    g.fillStyle = '#fff'; g.fill(); umriss(g, 2);
    // Blinzeln ab und zu
    const blinzeln = Math.sin(info.uhr * 0.9) > 0.985;
    if (blinzeln) { g.fillStyle = '#ff8fbf'; g.fill(); continue; }
    g.beginPath(); g.arc(x + dx * 2.5, y + dy * 2.5, r * 0.13, 0, 7); g.fillStyle = LINIE; g.fill();
    g.beginPath(); g.arc(x + dx * 2.5 - 1.5, y + dy * 2.5 - 2, r * 0.05, 0, 7); g.fillStyle = '#fff'; g.fill();
  }
  // Mund: offen, wenn Futter direkt vorne liegt
  g.beginPath();
  if (vorneFutter(s) && !s.ende) { g.ellipse(kx + ax, ky + r * 0.42, r * 0.16, r * 0.14, 0, 0, 7); g.fillStyle = '#7a1838'; g.fill(); }
  else { g.arc(kx + ax, ky + r * 0.3, r * 0.17, 0.2, Math.PI - 0.2); g.lineWidth = 2.2; g.strokeStyle = LINIE; g.stroke(); }
  // Partyhut
  g.save();
  const hr = r * 1.4;
  g.translate(kx - dx * 2, ky - r * 0.66);
  g.rotate(-0.25 + dx * 0.12);
  g.beginPath(); g.moveTo(-hr * 0.36, 0); g.lineTo(hr * 0.36, 0); g.lineTo(0, -hr * 0.95); g.closePath();
  g.fillStyle = '#ffd23f'; g.fill();
  g.save(); g.clip();
  g.strokeStyle = '#4cc3ff'; g.lineWidth = 3.5;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-hr, -i * hr * 0.32 + 4); g.lineTo(hr, -i * hr * 0.32 - 6); g.stroke(); }
  g.restore();
  g.beginPath(); g.moveTo(-hr * 0.36, 0); g.lineTo(hr * 0.36, 0); g.lineTo(0, -hr * 0.95); g.closePath(); umriss(g, 2.2);
  g.beginPath(); g.arc(0, -hr * 0.98, hr * 0.14, 0, 7); g.fillStyle = '#ff5d7a'; g.fill(); umriss(g, 1.8);
  g.restore();
}

// ---- Edel: freundliche Dschungel-Schlange ----
function edelSchlange(g, s, pts, info) {
  const dicke = Z * 0.7;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const teile = stuecke(pts);
  // weicher Schatten
  g.save();
  g.translate(2, 4);
  for (const st of teile) { pfad(g, st); g.lineWidth = dicke; g.strokeStyle = 'rgba(0,0,0,.22)'; g.stroke(); }
  g.restore();
  for (const st of teile) { pfad(g, st); g.lineWidth = dicke + 3; g.strokeStyle = '#2f6a2c'; g.stroke(); }
  for (const st of teile) { pfad(g, st); g.lineWidth = dicke - 1; g.strokeStyle = '#62b04a'; g.stroke(); }
  for (const st of teile) { pfad(g, st); g.lineWidth = dicke * 0.35; g.strokeStyle = 'rgba(200,235,140,.35)'; g.stroke(); }
  // Punkte auf dem Rücken
  g.fillStyle = 'rgba(236,214,110,.55)';
  for (let i = 2; i < pts.length - 1; i += 2) {
    const [x, y] = mitte(pts[i]);
    g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill();
  }

  // Kopf (gedreht in Fahrtrichtung)
  const [kx, ky] = mitte(pts[0]);
  const [dx, dy] = RICHTUNGEN[s.richtung];
  const winkel = Math.atan2(dy, dx);
  g.save();
  g.translate(kx, ky);
  g.rotate(winkel);
  // Zunge, ganz gemütlich alle paar Sekunden
  const zunge = (info.uhr % 4.5) < 0.5 && !s.ende;
  if (zunge) {
    const l = Math.sin(((info.uhr % 4.5) / 0.5) * Math.PI) * 10;
    g.beginPath(); g.moveTo(Z * 0.4, 0); g.lineTo(Z * 0.4 + l, 0);
    g.lineTo(Z * 0.4 + l + 4, -3); g.moveTo(Z * 0.4 + l, 0); g.lineTo(Z * 0.4 + l + 4, 3);
    g.lineWidth = 1.8; g.strokeStyle = '#c0394b'; g.lineCap = 'round'; g.stroke();
  }
  g.beginPath(); g.ellipse(2, 0, Z * 0.52, Z * 0.44, 0, 0, 7);
  g.fillStyle = '#2f6a2c'; g.fill();
  g.beginPath(); g.ellipse(2, 0, Z * 0.48, Z * 0.4, 0, 0, 7);
  const v = g.createRadialGradient(0, -4, 2, 2, 0, Z * 0.5);
  v.addColorStop(0, '#8fd06a'); v.addColorStop(1, '#58a43f');
  g.fillStyle = v; g.fill();
  // Augen (oben und unten am Kopf, schauen nach vorn)
  for (const seite of [-1, 1]) {
    const ex = 6, ey = seite * Z * 0.2;
    g.beginPath(); g.ellipse(ex, ey, 5.4, 5, 0, 0, 7); g.fillStyle = '#fffbe8'; g.fill();
    if (s.ende && s.ende !== 'voll') {
      g.beginPath(); g.moveTo(ex - 4, ey); g.lineTo(ex + 4, ey); g.lineWidth = 2; g.strokeStyle = '#1d3a1b'; g.stroke();
    } else {
      g.beginPath(); g.arc(ex + 1.6, ey, 3.1, 0, 7); g.fillStyle = '#1d2a1a'; g.fill();
      g.beginPath(); g.arc(ex + 2.4, ey - 1.2, 1.1, 0, 7); g.fillStyle = '#fff'; g.fill();
    }
  }
  // freundliches Lächeln vorne
  g.beginPath();
  if (vorneFutter(s) && !s.ende) { g.ellipse(Z * 0.38, 0, 3, 5, 0, 0, 7); g.fillStyle = '#5a1f26'; g.fill(); }
  else { g.arc(Z * 0.2, 0, 7, -0.7, 0.7); g.lineWidth = 1.6; g.strokeStyle = '#1d3a1b'; g.stroke(); }
  g.restore();
}

// ============================================================
//  EFFEKTE (kleine Freude beim Fressen – Edel sehr zurückhaltend)
// ============================================================
export function neueEffekte(optik, e) {
  const x = (e.x + 0.5) * Z, y = (e.y + 0.5) * Z;
  const liste = [{ art: 'text', x, y: y - 12, text: `+${e.punkte}`, t: 0, max: optik === 'edel' ? 1.1 : 0.8 }];
  if (optik === 'comic') {
    const n = e.art === 'bonus' ? 18 : 9;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * Math.PI * 2, v = 60 + Math.random() * 90;
      liste.push({ art: 'konfetti', x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 60, farbe: PARTY[i % PARTY.length], dreh: Math.random() * 6, t: 0, max: 0.8 });
    }
  } else if (optik === 'edel') {
    liste.push({ art: 'ring', x, y, t: 0, max: e.art === 'bonus' ? 1 : 0.7, gold: e.art === 'bonus' });
  }
  return liste;
}

export function aktualisiereEffekte(liste, dt) {
  for (const f of liste) {
    f.t += dt;
    if (f.art === 'konfetti') { f.vy += 260 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.dreh += dt * 8; }
  }
  return liste.filter((f) => f.t < f.max);
}

function zeichneEffekte(g, optik, liste = []) {
  for (const f of liste) {
    const a = 1 - f.t / f.max;
    g.save();
    g.globalAlpha = Math.max(0, a);
    if (f.art === 'konfetti') {
      g.translate(f.x, f.y); g.rotate(f.dreh);
      g.fillStyle = f.farbe; g.fillRect(-4, -2, 8, 4);
    } else if (f.art === 'ring') {
      g.beginPath(); g.arc(f.x, f.y, 10 + (f.t / f.max) * 22, 0, 7);
      g.lineWidth = 2; g.strokeStyle = f.gold ? 'rgba(243,211,107,.8)' : 'rgba(220,240,190,.55)'; g.stroke();
    } else if (f.art === 'text') {
      const y = f.y - (f.t / f.max) * (optik === 'edel' ? 14 : 26);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (optik === 'comic') {
        g.font = '900 18px "Avenir Next", "Arial Rounded MT Bold", system-ui, sans-serif';
        g.lineWidth = 4; g.strokeStyle = LINIE; g.strokeText(f.text, f.x, y);
        g.fillStyle = '#ffd23f'; g.fillText(f.text, f.x, y);
      } else {
        g.font = 'italic 15px Georgia, serif';
        g.fillStyle = '#f3e2a8'; g.fillText(f.text, f.x, y);
      }
    }
    g.restore();
  }
}

// ============================================================
//  DOS: altes Handy mit grünem Pixel-Display
//  Ein Kästchen = 4 × 4 Display-Punkte. Oben eine Zeile für die Punkte.
// ============================================================
const LCD_B = 104;   // Display-Punkte waagrecht
const LCD_H = 76;    // Display-Punkte senkrecht
const FX = 4, FY = 9; // wo das Spielfeld im Display anfängt
const LCD_HELL = '#b4c98c';
const LCD_DUNKEL = '#1f2a14';
const ZIFFERN = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111',
};
let lcdHg = { schluessel: '', bild: null };

export function zeichneHandy(ctx, s, info) {
  const { dpr, flaeche } = info;
  const rahmen = 0.075; // Handy-Rand um das Display (Anteil)
  const d = Math.min(flaeche.w / (LCD_B * (1 + rahmen * 2)), flaeche.h / (LCD_H * (1 + rahmen * 2.6)));
  const lw = LCD_B * d, lh = LCD_H * d;
  const lx = flaeche.x + (flaeche.w - lw) / 2;
  const ly = flaeche.y + (flaeche.h - lh) / 2;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Gehäuse um das Display
  const p = lw * rahmen;
  rr(ctx, lx - p, ly - p * 1.2, lw + p * 2, lh + p * 2.4, p * 1.4);
  const gv = ctx.createLinearGradient(0, ly - p, 0, ly + lh + p);
  gv.addColorStop(0, '#9aa0a5');
  gv.addColorStop(1, '#5d6368');
  ctx.fillStyle = gv;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,.12)';
  ctx.stroke();

  // Display mit „leeren“ Punkten (einmal gemalt, zwischengespeichert)
  const schluessel = `${Math.round(lw * dpr)}x${Math.round(lh * dpr)}`;
  if (lcdHg.schluessel !== schluessel) lcdHg = { schluessel, bild: maleLcd(d * dpr) };
  ctx.drawImage(lcdHg.bild, lx, ly, lw, lh);

  // Punkte setzen
  const an = new Uint8Array(LCD_B * LCD_H);
  const setze = (x, y) => { if (x >= 0 && y >= 0 && x < LCD_B && y < LCD_H) an[y * LCD_B + x] = 1; };
  const loesche = (x, y) => { if (x >= 0 && y >= 0 && x < LCD_B && y < LCD_H) an[y * LCD_B + x] = 0; };
  const kasten = (x, y, w, h) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) setze(x + i, y + j); };

  // Rahmen ums Feld (bei „Ohne Rand“ gestrichelt)
  const gestrichelt = s.art === 'frei';
  for (let x = FX - 2; x <= FX + SPALTEN * 4 + 1; x++) {
    if (gestrichelt && x % 2) continue;
    setze(x, FY - 2); setze(x, FY + ZEILEN * 4 + 1);
  }
  for (let y = FY - 2; y <= FY + ZEILEN * 4 + 1; y++) {
    if (gestrichelt && y % 2) continue;
    setze(FX - 2, y); setze(FX + SPALTEN * 4 + 1, y);
  }

  // Punkte-Anzeige oben links
  zahl(setze, FX, 1, String(s.punkte).padStart(4, '0'));
  // Bonus-Uhr oben rechts
  if (s.bonus) {
    kaeferMuster(setze, FX + SPALTEN * 4 - 22, 1, info.uhr);
    zahl(setze, FX + SPALTEN * 4 - 11, 1, String(s.bonus.rest).padStart(2, '0'));
  }

  for (const m of s.mauern) kasten(FX + m.x * 4, FY + m.y * 4, 4, 4);

  if (s.futter) {
    const bx = FX + s.futter.x * 4, by = FY + s.futter.y * 4;
    setze(bx + 1, by); setze(bx, by + 1); setze(bx + 2, by + 1); setze(bx + 1, by + 2);
  }
  if (s.bonus) kaeferMuster(setze, FX + s.bonus.x * 4 - 1, FY + s.bonus.y * 4 - 1, info.uhr, true);

  // Schlange: blinkt nach dem Ende
  const sichtbar = !s.ende || s.ende === 'voll' || Math.floor(info.uhr * 4) % 2 === 0;
  if (sichtbar) {
    const sch = s.schlange;
    sch.forEach((t) => kasten(FX + t.x * 4, FY + t.y * 4, 3, 3));
    for (let i = 0; i < sch.length - 1; i++) {
      const a = sch[i], b = sch[i + 1];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      if (Math.abs(dx) + Math.abs(dy) !== 1) continue; // Sprung über den Rand
      const l = dx === 1 || dy === 1 ? a : b; // das linke/obere Kästchen bekommt die Verbindung
      if (dx) kasten(FX + l.x * 4 + 3, FY + l.y * 4, 1, 3);
      else kasten(FX + l.x * 4, FY + l.y * 4 + 3, 3, 1);
    }
    // Auge und Mund
    const k = sch[0];
    const hx = FX + k.x * 4, hy = FY + k.y * 4;
    const auge = { rechts: [2, 0], links: [0, 0], hoch: [0, 0], runter: [0, 2] }[s.richtung];
    loesche(hx + auge[0], hy + auge[1]);
    if (vorneFutter(s) && !s.ende) {
      const mund = { rechts: [2, 1], links: [0, 1], hoch: [1, 0], runter: [1, 2] }[s.richtung];
      loesche(hx + mund[0], hy + mund[1]);
    }
  }

  // dunkle Punkte malen
  ctx.fillStyle = LCD_DUNKEL;
  const g = d * 0.86;
  for (let y = 0; y < LCD_H; y++) {
    for (let x = 0; x < LCD_B; x++) {
      if (an[y * LCD_B + x]) ctx.fillRect(lx + x * d, ly + y * d, g, g);
    }
  }
}

function maleLcd(d) {
  const c = document.createElement('canvas');
  c.width = Math.round(LCD_B * d);
  c.height = Math.round(LCD_H * d);
  const g = c.getContext('2d');
  const v = g.createLinearGradient(0, 0, c.width, c.height);
  v.addColorStop(0, '#c2d69a');
  v.addColorStop(1, LCD_HELL);
  g.fillStyle = v;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(31,42,20,.07)';
  for (let y = 0; y < LCD_H; y++) for (let x = 0; x < LCD_B; x++) g.fillRect(x * d, y * d, d * 0.86, d * 0.86);
  return c;
}

function zahl(setze, x, y, text) {
  [...text].forEach((z, i) => {
    const m = ZIFFERN[z];
    for (let j = 0; j < 15; j++) if (m[j] === '1') setze(x + i * 4 + (j % 3), y + Math.floor(j / 3));
  });
}

// kleiner Käfer als Bonus (zwei Bilder, wechseln langsam)
function kaeferMuster(setze, x, y, uhr, klein = false) {
  const bilder = klein
    ? ['10001', '01110', '11111', '01110', '10001', '00000']
    : ['1000001', '0111110', '1101011', '0111110', '1000001'];
  const bilder2 = klein
    ? ['01010', '01110', '11111', '01110', '01010', '00000']
    : ['0100010', '0111110', '1101011', '0111110', '0100010'];
  const b = Math.floor(uhr * 2.5) % 2 ? bilder2 : bilder;
  b.forEach((zeile, j) => [...zeile].forEach((z, i) => { if (z === '1') setze(x + i, y + j); }));
}
