// ============================================================
//  BLOCKFALL – die drei Optiken (Comic, Edel, DOS)
//
//  Jede Optik weiß, wie man …
//   zelle(ctx, x, y, g, typ, art)   ein Kästchen malt (g = Größe in Pixeln)
//                                    art: 'fest' | 'aktiv' | 'geist' | 'blitz'
//   schacht(ctx, b, h, g)           den leeren Schacht malt
//   hintergrund(ctx, b, h, level)   die Szene hinter allem malt
//   jubel[n]                        den Text bei n Reihen
//
//  Die Farben der Steine sind bewusst eigene Paletten je Optik.
// ============================================================

export function optikFuerAnsicht(ansicht) {
  return { kacheln: 'comic', liste: 'edel', dos: 'dos' }[ansicht] ?? 'comic';
}

// kleiner Zufallsgenerator mit festem Startwert → Stadt sieht immer gleich aus
function zufall(saat) {
  let a = saat >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Farbe heller (f > 0) oder dunkler (f < 0) machen. */
function toene(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const z = f > 0 ? 255 : 0;
  const k = Math.abs(f);
  r = Math.round(r + (z - r) * k); g = Math.round(g + (z - g) * k); b = Math.round(b + (z - b) * k);
  return `rgb(${r},${g},${b})`;
}

function rundRechteck(ctx, x, y, b, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + b, y, x + b, y + h, r);
  ctx.arcTo(x + b, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + b, y, r);
  ctx.closePath();
}

// ============================================================
//  COMIC – „Baustelle über der Stadt“: kräftige Umrisse, Rasterpunkte,
//  der Himmel wird mit jedem Level später (Abend → Dämmerung → Nacht)
// ============================================================
const COMIC_FARBEN = { I: '#e4572e', O: '#2e86ab', T: '#f3a712', S: '#8e5ba6', Z: '#29a19c', J: '#f25f8a', L: '#7cb518' };
const TINTE = '#15131f';

const comic = {
  name: 'Comic',
  farben: COMIC_FARBEN,
  jubel: ['', 'Zack!', 'Doppel-Wumms!', 'Dreifach-Bäm!', 'KAWUMM!'],
  partikel: ['#ffd23f', '#ffffff', '#ff6b35'],
  zelle(ctx, x, y, g, typ, art) {
    const f = COMIC_FARBEN[typ];
    const r = g * 0.14;
    const l = Math.max(1.5, g * 0.08);
    if (art === 'geist') {
      ctx.save();
      rundRechteck(ctx, x + l, y + l, g - 2 * l, g - 2 * l, r);
      ctx.fillStyle = 'rgba(255,255,255,.10)';
      ctx.fill();
      ctx.setLineDash([g * 0.18, g * 0.12]);
      ctx.lineWidth = l;
      ctx.strokeStyle = f;
      ctx.stroke();
      ctx.restore();
      return;
    }
    rundRechteck(ctx, x + l / 2, y + l / 2, g - l, g - l, r);
    ctx.fillStyle = art === 'blitz' ? '#ffffff' : f;
    ctx.fill();
    if (art !== 'blitz') {
      // Licht oben links, Schatten unten rechts (flach, wie gezeichnet)
      ctx.save();
      ctx.clip();
      ctx.fillStyle = toene(f, -0.28);
      ctx.beginPath(); ctx.moveTo(x + g, y); ctx.lineTo(x + g, y + g); ctx.lineTo(x, y + g); ctx.lineTo(x + g * 0.2, y + g * 0.8); ctx.lineTo(x + g * 0.8, y + g * 0.8); ctx.lineTo(x + g * 0.8, y + g * 0.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath(); ctx.ellipse(x + g * 0.3, y + g * 0.28, g * 0.13, g * 0.07, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    rundRechteck(ctx, x + l / 2, y + l / 2, g - l, g - l, r);
    ctx.lineWidth = l;
    ctx.strokeStyle = TINTE;
    ctx.stroke();
  },
  schacht(ctx, b, h, g) {
    ctx.fillStyle = 'rgba(18, 20, 38, .92)';
    ctx.fillRect(0, 0, b, h);
    ctx.strokeStyle = 'rgba(255,255,255,.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = g; x < b - 1; x += g) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, h); }
    for (let y = g; y < h - 1; y += g) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(b, Math.round(y) + 0.5); }
    ctx.stroke();
  },
  hintergrund(ctx, b, h, level) {
    const zeit = level <= 2 ? 0 : level <= 4 ? 1 : 2;   // 0 Abend, 1 Dämmerung, 2 Nacht
    const himmel = [
      ['#ffcf70', '#ff8a5b', '#c8467a'],
      ['#f7905f', '#9b4f96', '#3b2c6b'],
      ['#1b1f4b', '#14163a', '#0b0c22'],
    ][zeit];
    const verlauf = ctx.createLinearGradient(0, h, 0, 0);
    verlauf.addColorStop(0, himmel[0]); verlauf.addColorStop(0.45, himmel[1]); verlauf.addColorStop(1, himmel[2]);
    ctx.fillStyle = verlauf;
    ctx.fillRect(0, 0, b, h);

    // Rasterpunkte wie im gedruckten Comic
    const abstand = Math.max(10, Math.round(Math.min(b, h) / 60));
    ctx.fillStyle = zeit === 2 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.16)';
    for (let y = 0; y < h * 0.8; y += abstand) {
      const rad = (1 - y / (h * 0.8)) * abstand * 0.34 + 0.4;
      for (let x = (y / abstand) % 2 ? abstand / 2 : 0; x < b; x += abstand) {
        ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
      }
    }

    const zz = zufall(7);
    const boden = h * 0.86;
    // Sterne + Mond oder große Abendsonne
    if (zeit === 2) {
      ctx.fillStyle = '#fff8d6';
      for (let i = 0; i < 90; i++) {
        const sx = zz() * b, sy = zz() * h * 0.6, sr = zz() * 1.8 + 0.5;
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
      const mx = b * 0.8, my = h * 0.2, mr = Math.min(b, h) * 0.07;
      ctx.fillStyle = '#fff1b8'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(200,170,90,.45)';
      [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.16], [-0.05, 0.4, 0.12]].forEach(([dx, dy, rr]) => { ctx.beginPath(); ctx.arc(mx + dx * mr, my + dy * mr, rr * mr, 0, Math.PI * 2); ctx.fill(); });
      ctx.lineWidth = 4; ctx.strokeStyle = TINTE; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.stroke();
    } else {
      const sr = Math.min(b, h) * (zeit === 0 ? 0.16 : 0.12);
      const sx = b * 0.74, sy = boden - h * (zeit === 0 ? 0.24 : 0.12);
      ctx.fillStyle = zeit === 0 ? '#fff0a8' : '#ffb36b';
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = TINTE; ctx.stroke();
      // Streifen über der Sonne
      ctx.fillStyle = himmel[1];
      for (let i = 0; i < 4; i++) ctx.fillRect(sx - sr - 4, sy + sr * (0.2 + i * 0.2), sr * 2 + 8, sr * (0.04 + i * 0.025));
    }

    // Hintere Häuser: nur Umriss, ohne Linien
    const fern = ['#e0727a', '#5d3d80', '#0f1233'][zeit];
    ctx.fillStyle = fern;
    for (let x = -20; x < b;) {
      const bw = 40 + zz() * 80, bh = h * (0.18 + zz() * 0.3);
      ctx.fillRect(x, boden - bh, bw, bh);
      x += bw - 4;
    }
    // Vordere Häuser mit kräftigen Umrissen und Fenstern
    const nah = ['#7a2f57', '#2c1f4f', '#1a1c3a'][zeit];
    const fenster = zeit === 0 ? 'rgba(255,230,160,.35)' : '#ffd96a';
    for (let x = -30; x < b;) {
      const bw = 70 + zz() * 110, bh = h * (0.12 + zz() * 0.22);
      const top = boden - bh;
      ctx.fillStyle = nah; ctx.fillRect(x, top, bw, bh + 4);
      ctx.lineWidth = 4; ctx.strokeStyle = TINTE; ctx.strokeRect(x, top, bw, bh + 4);
      if (zz() < 0.4) { // Wassertank auf dem Dach
        const tx = x + bw * 0.6, tw = bw * 0.2;
        ctx.fillRect(tx, top - tw * 0.9, tw, tw * 0.7); ctx.strokeRect(tx, top - tw * 0.9, tw, tw * 0.7);
        ctx.beginPath(); ctx.moveTo(tx + 3, top - tw * 0.2); ctx.lineTo(tx + 3, top); ctx.moveTo(tx + tw - 3, top - tw * 0.2); ctx.lineTo(tx + tw - 3, top); ctx.stroke();
      }
      const fw = 9, fh = 12;
      for (let fy = top + 14; fy < boden - 16; fy += 26) {
        for (let fx = x + 12; fx < x + bw - 16; fx += 22) {
          if (zz() < (zeit === 0 ? 0.5 : 0.35)) { ctx.fillStyle = fenster; ctx.fillRect(fx, fy, fw, fh); }
        }
      }
      x += bw + 6 + zz() * 20;
    }

    // Baukran links: Gitterturm, Ausleger, Haken mit einem Stein
    const kx = Math.max(40, b * 0.06), kTop = h * 0.12, kb = Math.max(22, b * 0.022);
    ctx.lineWidth = 3; ctx.strokeStyle = TINTE;
    ctx.fillStyle = '#f2b134';
    ctx.fillRect(kx, kTop, kb, boden - kTop); ctx.strokeRect(kx, kTop, kb, boden - kTop);
    ctx.beginPath();
    for (let y = kTop; y < boden; y += kb) { ctx.moveTo(kx, y); ctx.lineTo(kx + kb, y + kb); ctx.moveTo(kx + kb, y); ctx.lineTo(kx, y + kb); }
    ctx.stroke();
    const auslegerEnde = Math.min(b * 0.42, kx + b * 0.36);
    ctx.fillRect(kx - kb * 2, kTop - kb * 0.8, auslegerEnde - kx + kb * 2, kb * 0.8);
    ctx.strokeRect(kx - kb * 2, kTop - kb * 0.8, auslegerEnde - kx + kb * 2, kb * 0.8);
    ctx.beginPath();
    for (let x = kx; x < auslegerEnde - kb; x += kb) { ctx.moveTo(x, kTop - kb * 0.8); ctx.lineTo(x + kb, kTop); }
    ctx.stroke();
    ctx.fillStyle = '#4b4f5c'; ctx.fillRect(kx - kb * 2.4, kTop - kb * 0.4, kb * 1.4, kb * 1.4); ctx.strokeRect(kx - kb * 2.4, kTop - kb * 0.4, kb * 1.4, kb * 1.4);
    ctx.fillStyle = '#9ad1f5'; ctx.fillRect(kx - 2, kTop, kb + 4, kb * 0.9); ctx.strokeRect(kx - 2, kTop, kb + 4, kb * 0.9);
    const hx = auslegerEnde - kb, hy = kTop + h * 0.22;
    ctx.beginPath(); ctx.moveTo(hx, kTop); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy + 6, 6, 0, Math.PI); ctx.stroke();
    const kg = Math.max(16, kb * 0.9);
    [[0, 0], [1, 0], [2, 0], [1, 1]].forEach(([cx, cy]) => comic.zelle(ctx, hx - kg * 1.5 + cx * kg, hy + 14 + cy * kg, kg, 'T', 'fest'));

    // Straße
    ctx.fillStyle = '#1d1b29'; ctx.fillRect(0, boden, b, h - boden);
    ctx.fillStyle = '#f2b134';
    for (let x = 10; x < b; x += 70) ctx.fillRect(x, boden + (h - boden) * 0.5, 36, 5);
    ctx.lineWidth = 4; ctx.strokeStyle = TINTE; ctx.beginPath(); ctx.moveTo(0, boden); ctx.lineTo(b, boden); ctx.stroke();
  },
};

// ============================================================
//  EDEL – Schmucksteine auf dunklem Samt mit feinen Goldlinien
// ============================================================
const EDEL_FARBEN = { I: '#1f8f6a', O: '#b3203a', T: '#2b54b8', S: '#7b3fb0', Z: '#cf9426', J: '#2696ad', L: '#c45f80' };

const edel = {
  name: 'Edel',
  farben: EDEL_FARBEN,
  jubel: ['', 'Einfach', 'Doppel', 'Dreifach', 'Vierfach'],
  partikel: ['#f3d48a', '#fff6dc', '#c9a24a'],
  zelle(ctx, x, y, g, typ, art) {
    const f = EDEL_FARBEN[typ];
    const p = Math.max(1, g * 0.05);           // Fuge
    const k = g * 0.2;                          // Facettenbreite
    const x0 = x + p, y0 = y + p, x1 = x + g - p, y1 = y + g - p;
    if (art === 'geist') {
      ctx.strokeStyle = 'rgba(232, 200, 120, .55)';
      ctx.lineWidth = Math.max(1, g * 0.05);
      ctx.strokeRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);
      ctx.fillStyle = 'rgba(232, 200, 120, .07)';
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      return;
    }
    if (art === 'blitz') {
      ctx.fillStyle = '#fff6dc'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      return;
    }
    const facette = (farbe, pkte) => { ctx.fillStyle = farbe; ctx.beginPath(); pkte.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill(); };
    facette(toene(f, 0.45), [[x0, y0], [x1, y0], [x1 - k, y0 + k], [x0 + k, y0 + k]]);    // oben
    facette(toene(f, 0.2), [[x0, y0], [x0 + k, y0 + k], [x0 + k, y1 - k], [x0, y1]]);     // links
    facette(toene(f, -0.35), [[x1, y0], [x1, y1], [x1 - k, y1 - k], [x1 - k, y0 + k]]);   // rechts
    facette(toene(f, -0.55), [[x0, y1], [x0 + k, y1 - k], [x1 - k, y1 - k], [x1, y1]]);   // unten
    const tafel = ctx.createLinearGradient(x0 + k, y0 + k, x1 - k, y1 - k);
    tafel.addColorStop(0, toene(f, 0.15)); tafel.addColorStop(1, toene(f, -0.2));
    ctx.fillStyle = tafel;
    ctx.fillRect(x0 + k, y0 + k, x1 - x0 - 2 * k, y1 - y0 - 2 * k);
    // Glanzlicht
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.moveTo(x0 + k, y0 + k); ctx.lineTo(x0 + k + (x1 - x0 - 2 * k) * 0.55, y0 + k); ctx.lineTo(x0 + k, y0 + k + (y1 - y0 - 2 * k) * 0.55); ctx.closePath(); ctx.fill();
    if (art === 'aktiv') {
      ctx.strokeStyle = 'rgba(255, 236, 190, .55)'; ctx.lineWidth = 1;
      ctx.strokeRect(x0 + 0.5, y0 + 0.5, x1 - x0 - 1, y1 - y0 - 1);
    }
  },
  schacht(ctx, b, h, g) {
    const v = ctx.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, '#0d0f18'); v.addColorStop(1, '#07080d');
    ctx.fillStyle = v; ctx.fillRect(0, 0, b, h);
    ctx.fillStyle = 'rgba(214, 180, 106, .22)';
    for (let x = g; x < b - 1; x += g) for (let y = g; y < h - 1; y += g) ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
  },
  hintergrund(ctx, b, h) {
    const v = ctx.createRadialGradient(b / 2, h * 0.45, 0, b / 2, h * 0.45, Math.max(b, h) * 0.75);
    v.addColorStop(0, '#22263a'); v.addColorStop(0.6, '#12141f'); v.addColorStop(1, '#06070b');
    ctx.fillStyle = v; ctx.fillRect(0, 0, b, h);
    // Art-déco-Fächer in den unteren Ecken
    ctx.strokeStyle = 'rgba(214, 180, 106, .16)';
    ctx.lineWidth = 1.2;
    const r = Math.min(b, h) * 0.55;
    for (const [cx, start, ende] of [[0, -Math.PI / 2, 0], [b, Math.PI, Math.PI * 1.5]]) {
      for (let i = 1; i <= 9; i++) { ctx.beginPath(); ctx.arc(cx, h, (r * i) / 9, start, ende); ctx.stroke(); }
      for (let i = 0; i <= 8; i++) {
        const a = start + ((ende - start) * i) / 8;
        ctx.beginPath(); ctx.moveTo(cx, h); ctx.lineTo(cx + Math.cos(a) * r, h + Math.sin(a) * r); ctx.stroke();
      }
    }
  },
};

// ============================================================
//  DOS – VGA-Farben, harte Pixelkanten, Textmodus-Gefühl
// ============================================================
const DOS_FARBEN = { I: '#ff5555', O: '#55ffff', T: '#ffff55', S: '#ff55ff', Z: '#55ff55', J: '#5555ff', L: '#aa5500' };

const dos = {
  name: 'DOS',
  farben: DOS_FARBEN,
  jubel: ['', '1 REIHE', '2 REIHEN', '3 REIHEN', '*** 4 REIHEN ***'],
  partikel: ['#ffffff', '#ffff55', '#55ffff'],
  zelle(ctx, x, y, g, typ, art) {
    x = Math.round(x); y = Math.round(y);
    const n = Math.round(g);
    const f = DOS_FARBEN[typ];
    const k = Math.max(2, Math.round(n / 8));
    if (art === 'geist') {
      ctx.fillStyle = '#555555';
      for (let yy = 0; yy < n - 1; yy += 2) for (let xx = (yy / 2) % 2 ? 1 : 0; xx < n - 1; xx += 2) {
        if (yy < k || yy >= n - k - 1 || xx < k || xx >= n - k - 1) ctx.fillRect(x + xx, y + yy, 1, 1);
      }
      return;
    }
    ctx.fillStyle = art === 'blitz' ? '#ffffff' : f;
    ctx.fillRect(x, y, n - 1, n - 1);
    if (art === 'blitz') return;
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.fillRect(x, y, n - 1, k); ctx.fillRect(x, y, k, n - 1);
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.fillRect(x, y + n - 1 - k, n - 1, k); ctx.fillRect(x + n - 1 - k, y, k, n - 1);
  },
  schacht(ctx, b, h, g) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, b, h);
    ctx.fillStyle = '#555';
    for (let x = g / 2; x < b; x += g) for (let y = g / 2; y < h; y += g) ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
  },
  hintergrund(ctx, b, h) {
    ctx.fillStyle = '#0000aa'; ctx.fillRect(0, 0, b, h);
    // ░-Muster wie in alten DOS-Programmen
    ctx.fillStyle = '#5555ff';
    for (let y = 0; y < h; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < b; x += 4) ctx.fillRect(x, y, 1, 1);
  },
};

export const OPTIKEN = { comic, edel, dos };
