// ============================================================
//  AUSBRECHER – die drei Optiken
//    edel   dunkler Samt, Edelsteine, Gold (ruhig und elegant)
//    dos    wie ein alter PC aus den 90ern (16 Farben, grobe Pixel)
//    space  Comic im Weltall: Raumschiff, Planeten, Kristalle, „BOOM!“
//
//  Alles wird direkt gezeichnet – keine Bilddateien nötig.
// ============================================================

import { W, H, STEIN_B, STEIN_H, X0, Y0, SCHLAEGER_Y, SCHLAEGER_H, EXTRAS, ballRadius } from './welt.js';

export const OPTIKEN = {
  edel: { name: 'Edel' },
  dos: { name: 'DOS' },
  space: { name: 'Space' },
};

/** Kacheln → Space (Comic), Liste → Edel, DOS → DOS */
export function optikFuerAnsicht(ansicht) {
  return { kacheln: 'space', liste: 'edel', dos: 'dos' }[ansicht] ?? 'space';
}

// ---------- Farben ----------
const FARBEN = {
  edel:  { a: '#9b1b30', b: '#b8661c', c: '#c9a43a', d: '#1f7a54', e: '#1b6e78', f: '#23468f', g: '#5e3a87', H: '#3a3f4b', S: '#1d1e24', M: '#8a8f99', X: '#7a1020', '*': '#d4af37' },
  dos:   { a: '#FF5555', b: '#AA5500', c: '#FFFF55', d: '#55FF55', e: '#55FFFF', f: '#5555FF', g: '#FF55FF', H: '#AAAAAA', S: '#555555', M: '#AAAAAA', X: '#AA0000', '*': '#FFFF55' },
  space: { a: '#ff4d6d', b: '#ff9f1c', c: '#ffd23f', d: '#3ddc97', e: '#2ec4f1', f: '#5b7cfa', g: '#b15cff', H: '#7fe3ff', S: '#9a6bff', M: '#8892a6', X: '#ff3b3b', '*': '#ffd23f' },
};
const DOS_DUNKEL = { a: '#AA0000', b: '#552A00', c: '#AA5500', d: '#00AA00', e: '#00AAAA', f: '#0000AA', g: '#AA00AA', H: '#555555', S: '#000000', M: '#555555', X: '#550000', '*': '#AA5500' };
const LINIE = '#140f2b'; // Comic-Umriss

export const farbeVon = (optik, z) => FARBEN[optik][z] ?? '#ffffff';

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mische(hex, ziel, anteil) {
  const a = rgb(hex);
  const b = ziel === 'w' ? [255, 255, 255] : [0, 0, 0];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * anteil)).join(',')})`;
}
function pille(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

// ============================================================
//  HINTERGRUND (ganzer Bildschirm, in CSS-Pixeln)
// ============================================================
let hgCache = { schluessel: '', bild: null };
let sterne = null;

function sternenfeld() {
  if (!sterne) {
    sterne = Array.from({ length: 160 }, () => ({ x: Math.random(), y: Math.random(), g: Math.random() < 0.15 ? 2.2 : Math.random() * 1.3 + 0.4, p: Math.random() * 6.3 }));
  }
  return sterne;
}

function maleHintergrund(optik, bw, bh) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bw));
  c.height = Math.max(1, Math.round(bh));
  const g = c.getContext('2d');
  if (optik === 'edel') {
    const v = g.createRadialGradient(bw / 2, bh * 0.45, 40, bw / 2, bh / 2, Math.max(bw, bh) * 0.75);
    v.addColorStop(0, '#2b2e36');
    v.addColorStop(1, '#0a0b0e');
    g.fillStyle = v;
    g.fillRect(0, 0, bw, bh);
    g.strokeStyle = 'rgba(212,175,55,.035)';
    g.lineWidth = 1;
    for (let x = -bh; x < bw; x += 14) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + bh, bh); g.stroke(); }
  } else if (optik === 'dos') {
    g.fillStyle = '#0000AA';
    g.fillRect(0, 0, bw, bh);
  } else {
    const v = g.createLinearGradient(0, 0, bw * 0.3, bh);
    v.addColorStop(0, '#0b0620');
    v.addColorStop(0.55, '#1b0b3d');
    v.addColorStop(1, '#06173a');
    g.fillStyle = v;
    g.fillRect(0, 0, bw, bh);
    // Nebel
    const nebel = [[0.18, 0.25, '#ff3fa4'], [0.82, 0.2, '#2ec4f1'], [0.7, 0.8, '#8a3dff'], [0.25, 0.85, '#1fd1a5']];
    for (const [nx, ny, f] of nebel) {
      const r = Math.max(bw, bh) * 0.38;
      const n = g.createRadialGradient(nx * bw, ny * bh, 0, nx * bw, ny * bh, r);
      const [cr, cg, cb] = rgb(f);
      n.addColorStop(0, `rgba(${cr},${cg},${cb},.28)`);
      n.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      g.fillStyle = n;
      g.fillRect(0, 0, bw, bh);
    }
    // Planet mit Ring (Comic: dicke Umrisse, Rasterpunkte)
    const px = bw * 0.9, py = bh * 0.86, pr = Math.min(bw, bh) * 0.26;
    g.save();
    g.lineWidth = 5;
    g.strokeStyle = LINIE;
    g.beginPath(); g.ellipse(px, py, pr * 1.75, pr * 0.42, -0.35, Math.PI, Math.PI * 2); g.stroke();
    const pg = g.createLinearGradient(px - pr, py - pr, px + pr, py + pr);
    pg.addColorStop(0, '#ffb35c');
    pg.addColorStop(1, '#c2366b');
    g.fillStyle = pg;
    g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
    g.clip();
    g.fillStyle = 'rgba(20,15,43,.35)';
    for (let y = py - pr; y < py + pr; y += 9) {
      for (let x = px - pr; x < px + pr; x += 9) {
        const d = (x - px + pr * 0.5) / pr;
        const rr = Math.max(0, Math.min(3.6, d * 2.6));
        if (rr > 0.3) { g.beginPath(); g.arc(x + ((y / 9) % 2) * 4.5, y, rr, 0, Math.PI * 2); g.fill(); }
      }
    }
    g.fillStyle = 'rgba(255,255,255,.18)';
    for (let k = 0; k < 4; k++) g.fillRect(px - pr, py - pr * 0.6 + k * pr * 0.38, pr * 2, pr * 0.1);
    g.restore();
    g.lineWidth = 5;
    g.strokeStyle = LINIE;
    g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#ffe1a8';
    g.lineWidth = 10;
    g.beginPath(); g.ellipse(px, py, pr * 1.75, pr * 0.42, -0.35, 0, Math.PI); g.stroke();
    g.lineWidth = 4;
    g.strokeStyle = LINIE;
    g.beginPath(); g.ellipse(px, py, pr * 1.75 + 5, pr * 0.42 + 5, -0.35, 0, Math.PI); g.stroke();
    // kleiner Mond
    const mx = bw * 0.08, my = bh * 0.14, mr = Math.min(bw, bh) * 0.05;
    g.fillStyle = '#c9d3ef';
    g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#9aa6c9';
    g.beginPath(); g.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.28, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(mx + mr * 0.35, my + mr * 0.3, mr * 0.18, 0, Math.PI * 2); g.fill();
    g.lineWidth = 4;
    g.strokeStyle = LINIE;
    g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.stroke();
  }
  return c;
}

export function zeichneHintergrund(ctx, optik, bw, bh, t) {
  const schluessel = `${optik}-${Math.round(bw)}-${Math.round(bh)}`;
  if (hgCache.schluessel !== schluessel) hgCache = { schluessel, bild: maleHintergrund(optik, bw, bh) };
  ctx.drawImage(hgCache.bild, 0, 0, bw, bh);
  if (optik === 'space') {
    for (const s of sternenfeld()) {
      const a = 0.45 + 0.55 * Math.sin(t * 1.6 + s.p) ** 2;
      ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      const x = s.x * bw, y = ((s.y + t * 0.004 * s.g) % 1) * bh;
      if (s.g > 2) {
        ctx.fillRect(x - 3, y - 0.6, 6, 1.2);
        ctx.fillRect(x - 0.6, y - 3, 1.2, 6);
      } else ctx.fillRect(x, y, s.g, s.g);
    }
    // ab und zu eine Sternschnuppe
    const z = (t % 9) / 1.1;
    if (z < 1) {
      const sx = bw * (0.15 + 0.5 * ((Math.floor(t / 9) * 0.37) % 1)), sy = bh * 0.08;
      ctx.strokeStyle = `rgba(255,255,255,${(1 - z).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx + z * 240, sy + z * 120);
      ctx.lineTo(sx + z * 240 - 70, sy + z * 120 - 35);
      ctx.stroke();
    }
  }
}

// ============================================================
//  SPIELFELD (in Spielpunkten 984 × 780)
// ============================================================

export function zeichneRahmen(ctx, optik) {
  if (optik === 'edel') {
    ctx.fillStyle = '#111317';
    ctx.fillRect(0, 0, W, H);
    const v = ctx.createRadialGradient(W / 2, H * 0.4, 50, W / 2, H / 2, W * 0.7);
    v.addColorStop(0, 'rgba(60,64,76,.45)');
    v.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#c8a75a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-5, -5, W + 10, H + 10);
    ctx.strokeStyle = 'rgba(200,167,90,.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-11, -11, W + 22, H + 22);
    // kleine Rauten in den Ecken
    ctx.fillStyle = '#c8a75a';
    for (const [x, y] of [[-8, -8], [W + 8, -8], [-8, H + 8], [W + 8, H + 8]]) {
      ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 7, y); ctx.fill();
    }
  } else if (optik === 'dos') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(-16, -16, W + 32, H + 32);
    ctx.strokeStyle = '#AAAAAA';
    ctx.lineWidth = 2;
    ctx.strokeRect(-12, -12, W + 24, H + 24);
    ctx.strokeRect(-6, -6, W + 12, H + 12);
  } else {
    ctx.fillStyle = 'rgba(8,4,24,.42)';
    pille(ctx, -8, -8, W + 16, H + 16, 22);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = LINIE;
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(46,196,241,.7)';
    pille(ctx, -3, -3, W + 6, H + 6, 18);
    ctx.stroke();
  }
}

export function zeichneSzene(ctx, welt, optik, t) {
  zeichneRahmen(ctx, optik);
  for (const s of welt.steine) if (!s.weg) stein(ctx, optik, s, t);
  if (welt.netz) netz(ctx, optik, t);
  for (const sch of welt.schuesse) laser(ctx, optik, sch);
  for (const e of welt.extras) kapsel(ctx, optik, e.art, e.x, e.y, t, e.dreh);
  schlaeger(ctx, optik, welt, t);
  for (const b of welt.baelle) ball(ctx, optik, welt, b, t);
  for (const p of welt.partikel) partikel(ctx, optik, p);
  for (const tx of welt.texte) text(ctx, optik, tx);
}

// ---------- Steine ----------
function stein(ctx, optik, s, t) {
  const x = X0 + s.c * STEIN_B, y = Y0 + s.r * STEIN_H;
  const f = farbeVon(optik, s.typ === 'normal' ? s.z : s.z);
  const schaden = s.max !== Infinity && s.hp < s.max;
  if (optik === 'edel') {
    const bx = x + 3, by = y + 3, bw = STEIN_B - 6, bh = STEIN_H - 6;
    const v = ctx.createLinearGradient(0, by, 0, by + bh);
    if (s.typ === 'metall') {
      v.addColorStop(0, '#d6d9de'); v.addColorStop(0.5, '#8a8f99'); v.addColorStop(1, '#55595f');
    } else {
      v.addColorStop(0, mische(f, 'w', 0.28)); v.addColorStop(0.55, f); v.addColorStop(1, mische(f, 's', 0.35));
    }
    ctx.fillStyle = v;
    pille(ctx, bx, by, bw, bh, 3);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = s.typ === 'metall' ? '#e9ebef' : 'rgba(212,175,55,.85)';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.3)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(bx + 4, by + 3); ctx.lineTo(bx + bw - 4, by + 3); ctx.stroke();
    if (s.typ === 'sehrhart' || s.typ === 'hart') {
      // Einlegearbeit: kleine goldene Rauten = verbleibende Treffer
      ctx.fillStyle = '#d4af37';
      for (let k = 0; k < s.hp; k++) {
        const cx = x + STEIN_B / 2 + (k - (s.hp - 1) / 2) * 14, cy = y + STEIN_H / 2;
        ctx.beginPath(); ctx.moveTo(cx, cy - 5); ctx.lineTo(cx + 5, cy); ctx.lineTo(cx, cy + 5); ctx.lineTo(cx - 5, cy); ctx.fill();
      }
    }
    if (s.typ === 'metall') {
      ctx.fillStyle = '#4a4e55';
      for (const rx of [bx + 6, bx + bw - 6]) { ctx.beginPath(); ctx.arc(rx, by + bh / 2, 2.2, 0, 7); ctx.fill(); }
    }
    if (s.typ === 'spreng') {
      ctx.strokeStyle = '#f1c96b';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x + STEIN_B / 2, y + STEIN_H / 2, 7, 0, 7); ctx.stroke();
      ctx.fillStyle = `rgba(255,190,90,${0.5 + 0.4 * Math.sin(t * 6)})`;
      ctx.beginPath(); ctx.arc(x + STEIN_B / 2, y + STEIN_H / 2, 3, 0, 7); ctx.fill();
    }
    if (s.typ === 'schatz') schimmer(ctx, bx, by, bw, bh, t, 'rgba(255,255,255,.55)');
  } else if (optik === 'dos') {
    const bx = x + 2, by = y + 2, bw = STEIN_B - 4, bh = STEIN_H - 4;
    const blinkt = s.typ === 'schatz' && Math.floor(t * 3) % 2;
    ctx.fillStyle = blinkt ? '#FFFFFF' : f;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = s.typ === 'sehrhart' ? '#AAAAAA' : '#FFFFFF';
    ctx.fillRect(bx, by, bw, 4);
    ctx.fillRect(bx, by, 4, bh);
    ctx.fillStyle = DOS_DUNKEL[s.z] ?? '#000000';
    ctx.fillRect(bx, by + bh - 4, bw, 4);
    ctx.fillRect(bx + bw - 4, by, 4, bh);
    if (s.typ === 'metall') {
      ctx.fillStyle = '#555555';
      for (let k = 0; k < 8; k++) ctx.fillRect(bx + 8 + k * 8, by + 8 + (k % 2) * 6, 4, 4);
    }
    if (s.typ === 'hart' || s.typ === 'sehrhart') {
      ctx.fillStyle = s.typ === 'hart' ? '#000000' : '#FFFFFF';
      ctx.font = 'bold 20px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(s.hp), x + STEIN_B / 2, y + STEIN_H / 2 + 1);
    }
    if (s.typ === 'spreng') {
      ctx.fillStyle = '#FFFF55';
      ctx.font = 'bold 22px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('*', x + STEIN_B / 2, y + STEIN_H / 2 + 2);
    }
  } else {
    const bx = x + 3, by = y + 3, bw = STEIN_B - 6, bh = STEIN_H - 6;
    ctx.fillStyle = f;
    pille(ctx, bx, by, bw, bh, 7);
    ctx.fill();
    // Comic-Schatten unten, Licht oben
    ctx.save();
    ctx.clip();
    ctx.fillStyle = mische(f, 's', 0.32);
    ctx.fillRect(bx, by + bh * 0.62, bw, bh);
    ctx.fillStyle = 'rgba(255,255,255,.32)';
    ctx.fillRect(bx, by, bw, bh * 0.28);
    if (s.typ === 'hart' || s.typ === 'sehrhart') {
      // Kristallflächen
      ctx.strokeStyle = 'rgba(255,255,255,.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + bw * 0.2, by); ctx.lineTo(bx + bw * 0.35, by + bh);
      ctx.moveTo(bx + bw * 0.55, by); ctx.lineTo(bx + bw * 0.45, by + bh);
      ctx.moveTo(bx + bw * 0.8, by); ctx.lineTo(bx + bw * 0.7, by + bh);
      ctx.stroke();
    }
    if (s.typ === 'metall') {
      ctx.fillStyle = '#5c6478';
      ctx.fillRect(bx, by + bh / 2 - 1, bw, 2);
    }
    if (s.typ === 'schatz') schimmer(ctx, bx, by, bw, bh, t, 'rgba(255,255,255,.7)');
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = LINIE;
    pille(ctx, bx, by, bw, bh, 7);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.arc(bx + 8, by + 7, 2.4, 0, 7); ctx.fill();
    if (s.typ === 'metall') {
      ctx.fillStyle = LINIE;
      for (const rx of [bx + 7, bx + bw - 7]) { ctx.beginPath(); ctx.arc(rx, by + bh / 2, 2.4, 0, 7); ctx.fill(); }
    }
    if (s.typ === 'spreng') mine(ctx, x + STEIN_B / 2, y + STEIN_H / 2, t);
    if (s.typ === 'schatz') sternForm(ctx, x + STEIN_B / 2, y + STEIN_H / 2, 8, '#fff6c9');
  }
  if (schaden) risse(ctx, optik, x, y, s);
  if (s.blitz > 0) {
    ctx.fillStyle = `rgba(255,255,255,${(s.blitz / 0.12 * 0.6).toFixed(2)})`;
    ctx.fillRect(x + 3, y + 3, STEIN_B - 6, STEIN_H - 6);
  }
}

function schimmer(ctx, bx, by, bw, bh, t, farbe) {
  const p = ((t * 0.6) % 1.6) - 0.3;
  const sx = bx + p * bw;
  ctx.save();
  ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
  ctx.fillStyle = farbe;
  ctx.beginPath();
  ctx.moveTo(sx, by); ctx.lineTo(sx + 10, by); ctx.lineTo(sx - 4, by + bh); ctx.lineTo(sx - 14, by + bh);
  ctx.fill();
  ctx.restore();
}

function risse(ctx, optik, x, y, s) {
  const stufe = s.max - s.hp;
  ctx.strokeStyle = optik === 'dos' ? '#000000' : optik === 'edel' ? 'rgba(0,0,0,.65)' : LINIE;
  ctx.lineWidth = optik === 'dos' ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(x + 22, y + 4); ctx.lineTo(x + 30, y + 14); ctx.lineTo(x + 26, y + 26);
  if (stufe > 1) { ctx.moveTo(x + 58, y + 4); ctx.lineTo(x + 52, y + 16); ctx.lineTo(x + 60, y + 26); }
  ctx.stroke();
}

function mine(ctx, cx, cy, t) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.8);
  ctx.strokeStyle = LINIE;
  ctx.lineWidth = 3;
  for (let k = 0; k < 8; k++) {
    const w = (k / 8) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(Math.cos(w) * 5, Math.sin(w) * 5); ctx.lineTo(Math.cos(w) * 10, Math.sin(w) * 10); ctx.stroke();
  }
  ctx.fillStyle = '#2a1f3d';
  ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 7); ctx.fill();
  ctx.fillStyle = Math.sin(t * 8) > 0 ? '#ffe14d' : '#ff7b00';
  ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, 7); ctx.fill();
  ctx.restore();
}

function sternForm(ctx, cx, cy, r, farbe) {
  ctx.fillStyle = farbe;
  ctx.strokeStyle = LINIE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const w = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.45 : r;
    ctx.lineTo(cx + Math.cos(w) * rr, cy + Math.sin(w) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// ---------- Schläger ----------
function schlaeger(ctx, optik, welt, t) {
  const s = welt.schlaeger;
  const x = s.x - s.b / 2, y = SCHLAEGER_Y, b = s.b, h = SCHLAEGER_H;
  const fx = welt.effekte;
  if (optik === 'edel') {
    const v = ctx.createLinearGradient(0, y, 0, y + h);
    v.addColorStop(0, '#fbeec4'); v.addColorStop(0.45, '#d4af37'); v.addColorStop(1, '#7a5c1e');
    ctx.fillStyle = v;
    pille(ctx, x, y, b, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#2b2e36';
    ctx.fillRect(s.x - 10, y + h / 2 - 1.5, 20, 3);
    if (fx.laser) { ctx.fillStyle = '#e9ebef'; ctx.fillRect(x + 6, y - 7, 6, 8); ctx.fillRect(x + b - 12, y - 7, 6, 8); }
    if (fx.kleber) { ctx.fillStyle = 'rgba(120,220,160,.8)'; pille(ctx, x + 6, y - 3, b - 12, 4, 2); ctx.fill(); }
  } else if (optik === 'dos') {
    ctx.fillStyle = '#55FFFF';
    ctx.fillRect(x + 12, y, b - 24, h);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 12, y, b - 24, 4);
    ctx.fillStyle = '#00AAAA';
    ctx.fillRect(x + 12, y + h - 4, b - 24, 4);
    ctx.fillStyle = fx.umkehr && Math.floor(t * 6) % 2 ? '#FFFF55' : '#FF55FF';
    ctx.fillRect(x, y + 2, 12, h - 4);
    ctx.fillRect(x + b - 12, y + 2, 12, h - 4);
    if (fx.laser) { ctx.fillStyle = '#FF5555'; ctx.fillRect(x + 2, y - 8, 8, 10); ctx.fillRect(x + b - 10, y - 8, 8, 10); }
    if (fx.kleber) { ctx.fillStyle = '#55FF55'; ctx.fillRect(x + 12, y - 4, b - 24, 4); }
  } else {
    ctx.save();
    ctx.translate(s.x, y + h / 2);
    ctx.rotate(Math.max(-0.12, Math.min(0.12, s.kippen)));
    // Triebwerke
    const flamme = 10 + Math.sin(t * 40) * 3 + Math.random() * 3;
    for (const ex of [-b / 2 + 18, b / 2 - 18]) {
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.moveTo(ex - 7, h / 2); ctx.lineTo(ex, h / 2 + flamme); ctx.lineTo(ex + 7, h / 2); ctx.fill();
      ctx.fillStyle = '#ffe66d';
      ctx.beginPath(); ctx.moveTo(ex - 3.5, h / 2); ctx.lineTo(ex, h / 2 + flamme * 0.6); ctx.lineTo(ex + 3.5, h / 2); ctx.fill();
    }
    // Rumpf
    const v = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    v.addColorStop(0, '#f1f4fb'); v.addColorStop(1, '#8592b5');
    ctx.fillStyle = v;
    pille(ctx, -b / 2, -h / 2, b, h, h / 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = LINIE;
    ctx.stroke();
    // Cockpit
    ctx.fillStyle = fx.umkehr ? '#ff4d6d' : '#2ec4f1';
    ctx.beginPath(); ctx.ellipse(0, -h / 2, 14, 10, 0, Math.PI, 0); ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.beginPath(); ctx.ellipse(-5, -h / 2 - 5, 3.5, 2, -0.4, 0, 7); ctx.fill();
    // Streifen
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(-b / 2 + 10, -1.5, 14, 3);
    ctx.fillRect(b / 2 - 24, -1.5, 14, 3);
    if (fx.laser) {
      ctx.fillStyle = '#ff4d6d';
      for (const ex of [-b / 2 + 10, b / 2 - 10]) {
        ctx.beginPath(); ctx.moveTo(ex - 4, -h / 2 + 2); ctx.lineTo(ex, -h / 2 - 10); ctx.lineTo(ex + 4, -h / 2 + 2); ctx.fill(); ctx.stroke();
      }
    }
    if (fx.kleber) { ctx.fillStyle = 'rgba(61,220,151,.9)'; pille(ctx, -b / 2 + 16, -h / 2 - 3, b - 32, 4, 2); ctx.fill(); }
    ctx.restore();
  }
}

// ---------- Ball ----------
function ball(ctx, optik, welt, b, t) {
  const r = ballRadius(welt);
  const feuer = !!welt.effekte.feuer;
  if (optik === 'dos') {
    ctx.fillStyle = feuer ? (Math.floor(t * 12) % 2 ? '#FFFF55' : '#FF5555') : '#FFFFFF';
    const g = Math.max(6, Math.round(r * 1.6 / 2) * 2);
    ctx.fillRect(Math.round(b.x / 2) * 2 - g / 2, Math.round(b.y / 2) * 2 - g / 2, g, g);
    return;
  }
  // Leuchtspur
  const sp = b.spur;
  for (let i = 0; i < sp.length - 2; i += 2) {
    const a = (i / sp.length) * (optik === 'space' ? 0.5 : 0.25);
    ctx.fillStyle = feuer ? `rgba(255,140,40,${a})` : optik === 'space' ? `rgba(255,120,220,${a})` : `rgba(212,175,55,${a})`;
    ctx.beginPath(); ctx.arc(sp[i], sp[i + 1], r * (0.4 + (i / sp.length) * 0.6), 0, 7); ctx.fill();
  }
  if (optik === 'edel') {
    const v = ctx.createRadialGradient(b.x - r * 0.35, b.y - r * 0.35, r * 0.1, b.x, b.y, r);
    v.addColorStop(0, '#ffffff');
    v.addColorStop(1, feuer ? '#e0662f' : '#cfc6b3');
    ctx.fillStyle = v;
    ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, 7); ctx.fill();
  } else {
    const glow = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r * 2.6);
    glow.addColorStop(0, feuer ? 'rgba(255,160,40,.7)' : 'rgba(255,90,210,.65)');
    glow.addColorStop(1, 'rgba(255,90,210,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(b.x, b.y, r * 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = feuer ? '#ffe66d' : '#ffe9fb';
    ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, 7); ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = LINIE;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(b.x - r * 0.35, b.y - r * 0.35, r * 0.3, 0, 7); ctx.fill();
  }
}

// ---------- Extras ----------
export function kapsel(ctx, optik, art, x, y, t, dreh = 0) {
  const e = EXTRAS[art];
  const w = 50, h = 24;
  if (optik === 'dos') {
    ctx.fillStyle = e.gut ? '#00AA00' : '#AA0000';
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = e.gut ? '#55FF55' : '#FF5555';
    ctx.fillRect(x - w / 2, y - h / 2, w, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e.dos, x, y + 2);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  if (optik === 'space') ctx.rotate(Math.sin(dreh * 4) * 0.12);
  if (optik === 'edel') {
    const v = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    const f = e.gut ? '#1f7a54' : '#9b1b30';
    v.addColorStop(0, mische(f, 'w', 0.3)); v.addColorStop(1, mische(f, 's', 0.3));
    ctx.fillStyle = v;
    pille(ctx, -w / 2, -h / 2, w, h, h / 2);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#d4af37';
    ctx.stroke();
    symbol(ctx, art, 0, 0, 9, '#fbeec4');
  } else {
    ctx.fillStyle = e.gut ? '#3ddc97' : '#ff4d6d';
    pille(ctx, -w / 2, -h / 2, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    pille(ctx, -w / 2 + 6, -h / 2 + 3, w - 12, 5, 2.5);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = LINIE;
    pille(ctx, -w / 2, -h / 2, w, h, h / 2);
    ctx.stroke();
    symbol(ctx, art, 0, 0, 9, LINIE);
  }
  ctx.restore();
}

/** Kleines Bild für jedes Extra (auch für die Erklärung im Menü). */
export function symbol(ctx, art, x, y, s, farbe) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 10, s / 10);
  ctx.fillStyle = farbe;
  ctx.strokeStyle = farbe;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const dreieck = (x1, y1, x2, y2, x3, y3) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.fill(); };
  const kreis = (cx, cy, r) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); };
  switch (art) {
    case 'breit':
      ctx.fillRect(-7, -2, 14, 4);
      dreieck(-15, 0, -8, -6, -8, 6); dreieck(15, 0, 8, -6, 8, 6);
      break;
    case 'schmal':
      ctx.fillRect(-3, -2, 6, 4);
      dreieck(-6, 0, -14, -6, -14, 6); dreieck(6, 0, 14, -6, 14, 6);
      break;
    case 'mehr':
      kreis(-8, 3, 3.5); kreis(0, -4, 3.5); kreis(8, 3, 3.5);
      break;
    case 'langsam': // Schnecke
      ctx.beginPath(); ctx.arc(1, -1, 6, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.arc(1, -1, 2.5, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(12, 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, 6); ctx.lineTo(-11, -2); ctx.stroke();
      break;
    case 'schnell': // Doppelpfeil »
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-10, -6); ctx.lineTo(-3, 0); ctx.lineTo(-10, 6); ctx.moveTo(-1, -6); ctx.lineTo(6, 0); ctx.lineTo(-1, 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(10, 6); ctx.stroke();
      break;
    case 'kleber': // Tropfen
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(7, 1, 0, 7); ctx.quadraticCurveTo(-7, 1, 0, -8); ctx.fill();
      break;
    case 'laser':
      ctx.fillRect(-8, -2, 3, 10); ctx.fillRect(5, -2, 3, 10);
      dreieck(-6.5, -9, -10, -2, -3, -2); dreieck(6.5, -9, 3, -2, 10, -2);
      break;
    case 'feuer': // Flamme
      ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(9, 0, 5, 7); ctx.quadraticCurveTo(0, 10, -5, 7); ctx.quadraticCurveTo(-9, 0, 0, -9); ctx.fill();
      break;
    case 'netz':
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.moveTo(-12, 5); ctx.lineTo(12, 5);
      for (let k = -12; k <= 12; k += 6) { ctx.moveTo(k, -3); ctx.lineTo(k, 7); }
      ctx.stroke();
      break;
    case 'leben': // Herz
      ctx.beginPath(); ctx.moveTo(0, 7); ctx.bezierCurveTo(-12, -1, -6, -10, 0, -4); ctx.bezierCurveTo(6, -10, 12, -1, 0, 7); ctx.fill();
      break;
    case 'umkehr':
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(10, -3); ctx.moveTo(10, 4); ctx.lineTo(-10, 4); ctx.stroke();
      dreieck(13, -3, 7, -7, 7, 1); dreieck(-13, 4, -7, 0, -7, 8);
      break;
    case 'mini':
      kreis(0, 0, 2.5);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-6, 0); ctx.moveTo(11, 0); ctx.lineTo(6, 0); ctx.moveTo(0, -8); ctx.lineTo(0, -5); ctx.moveTo(0, 8); ctx.lineTo(0, 5); ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
}

// ---------- Laser, Netz, Partikel, Texte ----------
function laser(ctx, optik, s) {
  if (optik === 'dos') { ctx.fillStyle = '#FFFF55'; ctx.fillRect(s.x - 2, s.y - 10, 4, 14); return; }
  ctx.fillStyle = optik === 'edel' ? '#f4e3b2' : '#ff4d6d';
  ctx.fillRect(s.x - 1.5, s.y - 14, 3, 16);
  if (optik === 'space') { ctx.fillStyle = 'rgba(255,77,109,.35)'; ctx.fillRect(s.x - 4, s.y - 16, 8, 20); }
}

function netz(ctx, optik, t) {
  if (optik === 'dos') {
    ctx.fillStyle = Math.floor(t * 4) % 2 ? '#55FFFF' : '#00AAAA';
    for (let x = 0; x < W; x += 24) ctx.fillRect(x, H - 10, 16, 4);
    return;
  }
  ctx.strokeStyle = optik === 'edel' ? 'rgba(212,175,55,.9)' : 'rgba(46,196,241,.95)';
  ctx.lineWidth = optik === 'edel' ? 2 : 4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) ctx.lineTo(x, H - 8 + Math.sin(x / 30 + t * 6) * (optik === 'edel' ? 1 : 3));
  ctx.stroke();
}

function partikel(ctx, optik, p) {
  const a = Math.max(0, p.t / p.max);
  if (optik === 'dos') {
    ctx.fillStyle = farbeVon('dos', p.farbe);
    ctx.fillRect(Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4, 4, 4);
    return;
  }
  ctx.globalAlpha = a;
  ctx.fillStyle = optik === 'edel' && Math.random() < 0.3 ? '#d4af37' : farbeVon(optik, p.farbe);
  if (optik === 'space') {
    ctx.beginPath(); ctx.arc(p.x, p.y, p.groesse * 0.7, 0, 7); ctx.fill();
  } else ctx.fillRect(p.x - p.groesse / 2, p.y - p.groesse / 2, p.groesse * 0.8, p.groesse * 0.8);
  ctx.globalAlpha = 1;
}

function text(ctx, optik, tx) {
  const a = Math.min(1, tx.t / tx.max * 2);
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const farbe = tx.art === 'schlecht' ? 'schlecht' : tx.art === 'gut' ? 'gut' : tx.art;
  if (optik === 'dos') {
    if (tx.art === 'comic') { ctx.globalAlpha = 1; return; }
    ctx.font = `bold ${tx.art === 'punkte' ? 18 : 24}px "Courier New", monospace`;
    ctx.fillStyle = { gut: '#55FF55', schlecht: '#FF5555', kette: '#FF55FF', punkte: '#FFFF55' }[farbe] ?? '#FFFFFF';
    ctx.fillText(tx.text.toUpperCase(), tx.x, tx.y);
  } else if (optik === 'edel') {
    if (tx.art === 'comic') { ctx.globalAlpha = 1; return; }
    ctx.font = `italic ${tx.art === 'punkte' ? 17 : 22}px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = { gut: '#bfe8cf', schlecht: '#f3a6b0', kette: '#fbeec4', punkte: '#d4af37' }[farbe] ?? '#ffffff';
    ctx.fillText(tx.text, tx.x, tx.y);
  } else {
    const gross = tx.art === 'comic' ? 46 : tx.art === 'punkte' ? 20 : 26;
    ctx.save();
    ctx.translate(tx.x, tx.y);
    if (tx.art === 'comic') {
      const s = 1 + (1 - tx.t / tx.max) * 0.3;
      ctx.rotate(-0.15);
      ctx.scale(s, s);
      sternForm(ctx, 0, 0, 62, '#ffd23f');
    }
    ctx.font = `900 ${gross}px "Avenir Next Condensed", "Arial Black", Impact, sans-serif`;
    ctx.lineWidth = tx.art === 'comic' ? 7 : 5;
    ctx.strokeStyle = LINIE;
    ctx.strokeText(tx.text, 0, 0);
    ctx.fillStyle = { gut: '#3ddc97', schlecht: '#ff4d6d', kette: '#ffd23f', punkte: '#ffffff', comic: '#ff4d6d' }[farbe] ?? '#ffffff';
    ctx.fillText(tx.text, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/** Großer Hinweis mitten im Feld („Loslassen zum Abschießen“, „Level 3“). */
export function zeichneHinweis(ctx, optik, zeile1, zeile2, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const y = H * 0.62;
  if (optik === 'dos') {
    ctx.font = 'bold 34px "Courier New", monospace';
    ctx.fillStyle = '#FFFF55';
    ctx.fillText(zeile1.toUpperCase(), W / 2, y);
    if (zeile2) { ctx.font = 'bold 22px "Courier New", monospace'; ctx.fillStyle = '#AAAAAA'; ctx.fillText(zeile2.toUpperCase(), W / 2, y + 38); }
  } else if (optik === 'edel') {
    ctx.font = '36px Georgia, "Times New Roman", serif';
    ctx.fillStyle = '#fbeec4';
    ctx.fillText(zeile1, W / 2, y);
    if (zeile2) { ctx.font = 'italic 20px Georgia, serif'; ctx.fillStyle = '#c8a75a'; ctx.fillText(zeile2, W / 2, y + 36); }
  } else {
    ctx.font = '900 40px "Avenir Next Condensed", "Arial Black", Impact, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = LINIE;
    ctx.strokeText(zeile1, W / 2, y);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(zeile1, W / 2, y);
    if (zeile2) {
      ctx.font = '800 22px "Avenir Next", system-ui, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeText(zeile2, W / 2, y + 40);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(zeile2, W / 2, y + 40);
    }
  }
  ctx.globalAlpha = 1;
}


// ============================================================
//  SCHIEBELEISTE unter dem Spielfeld (Bildschirm-Pixel)
//  r = { x, y, b, h }, knopfX = Mitte des Griffs, knopfB = Breite
// ============================================================
export function zeichneLeiste(ctx, optik, r, knopfX, knopfB, gedrueckt, t) {
  const kx = Math.max(r.x + knopfB / 2, Math.min(r.x + r.b - knopfB / 2, knopfX));
  const mitte = r.y + r.h / 2;
  const pfeile = (farbe) => {
    ctx.fillStyle = farbe;
    for (const [x, s] of [[r.x + 26, -1], [r.x + r.b - 26, 1]]) {
      ctx.beginPath(); ctx.moveTo(x + s * 9, mitte); ctx.lineTo(x - s * 5, mitte - 9); ctx.lineTo(x - s * 5, mitte + 9); ctx.fill();
    }
  };
  if (optik === 'dos') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(r.x, r.y, r.b, r.h);
    ctx.strokeStyle = '#AAAAAA';
    ctx.lineWidth = 3;
    ctx.strokeRect(r.x + 1.5, r.y + 1.5, r.b - 3, r.h - 3);
    ctx.fillStyle = '#555555';
    for (let x = r.x + 12; x < r.x + r.b - 12; x += 16) ctx.fillRect(x, mitte - 2, 8, 4);
    pfeile('#AAAAAA');
    ctx.fillStyle = gedrueckt ? '#FFFFFF' : '#55FFFF';
    ctx.fillRect(kx - knopfB / 2, r.y + 8, knopfB, r.h - 16);
    ctx.fillStyle = '#00AAAA';
    for (let k = -1; k <= 1; k++) ctx.fillRect(kx + k * 10 - 2, r.y + 16, 4, r.h - 32);
    return;
  }
  if (optik === 'edel') {
    ctx.fillStyle = 'rgba(17,19,23,.92)';
    pille(ctx, r.x, r.y, r.b, r.h, r.h / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,167,90,.7)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200,167,90,.25)';
    ctx.beginPath(); ctx.moveTo(r.x + 44, mitte); ctx.lineTo(r.x + r.b - 44, mitte); ctx.stroke();
    pfeile('rgba(200,167,90,.55)');
    const v = ctx.createLinearGradient(0, r.y + 6, 0, r.y + r.h - 6);
    v.addColorStop(0, '#fbeec4'); v.addColorStop(0.5, '#d4af37'); v.addColorStop(1, '#7a5c1e');
    ctx.fillStyle = v;
    pille(ctx, kx - knopfB / 2, r.y + 6, knopfB, r.h - 12, (r.h - 12) / 2);
    ctx.fill();
    if (gedrueckt) { ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.strokeStyle = 'rgba(43,46,54,.6)';
    ctx.lineWidth = 2;
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(kx + k * 8, r.y + 16); ctx.lineTo(kx + k * 8, r.y + r.h - 16); ctx.stroke(); }
    return;
  }
  ctx.fillStyle = 'rgba(27,18,64,.9)';
  pille(ctx, r.x, r.y, r.b, r.h, r.h / 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = LINIE;
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(46,196,241,.6)';
  pille(ctx, r.x + 4, r.y + 4, r.b - 8, r.h - 8, (r.h - 8) / 2);
  ctx.stroke();
  pfeile('rgba(255,255,255,.35)');
  const hub = gedrueckt ? 0 : 3;
  ctx.fillStyle = LINIE;
  pille(ctx, kx - knopfB / 2 + 3, r.y + 9, knopfB, r.h - 14, (r.h - 14) / 2);
  ctx.fill();
  ctx.fillStyle = gedrueckt ? '#ffe66d' : '#ffd23f';
  pille(ctx, kx - knopfB / 2 + (3 - hub), r.y + 6 + (3 - hub), knopfB, r.h - 14, (r.h - 14) / 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = LINIE;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20,15,43,.55)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(kx + k * 9 + (3 - hub), r.y + 18 + (3 - hub)); ctx.lineTo(kx + k * 9 + (3 - hub), r.y + r.h - 20 + (3 - hub)); ctx.stroke(); }
  ctx.lineCap = 'butt';
}
