// ============================================================
//  KICKER – Bilder: Tisch, Stangen, Figuren, Ball in drei Optiken
//    comic  Fußballrasen mit lustigen Köpfen
//    edel   alter Holzkicker mit Chromstangen
//    dos    EGA-Farben
//  Alles im Feld-Maß (0…200 × 0…112), nur Schieber und Schussknopf in Bildschirm-Punkten.
// ============================================================

import { merkBild, holz } from '../../js/minispiele/rahmen.js';
import { B, H, TOR, BALL, SCHUSSZEIT, figurY } from './physik.js';

export const RAND = 9;              // Holzrahmen
export const GRIFF = 8;             // Platz für die Griffe
const M = H / 2;
export const TEAM = {
  comic: [{ hemd: '#ff5d7d', hose: '#ffffff', haar: '#7a4a21' }, { hemd: '#3f8cff', hose: '#ffffff', haar: '#ffc93c' }],
  edel: [{ hemd: '#a3262a', hose: '#e9dcc0', haar: '#3b2414' }, { hemd: '#23457f', hose: '#e9dcc0', haar: '#3b2414' }],
  dos: [{ hemd: '#ff5555', hose: '#ffffff', haar: '#aa5500' }, { hemd: '#5555ff', hose: '#ffffff', haar: '#ffff55' }],
};
const FELD = {
  comic: { rasen: ['#5fcf6a', '#53c25f'], linie: '#ffffff', rahmen: '#ff9f43', strich: '#2b1d4a', tor: '#3b2c5e', netz: 'rgba(255,255,255,.5)' },
  edel: { rasen: ['#2f7448', '#2b6c43'], linie: 'rgba(240,232,205,.8)', rahmen: '#6a3f20', strich: 'rgba(0,0,0,.55)', tor: '#0c0805', netz: 'rgba(230,200,140,.35)' },
  dos: { rasen: ['#00aa00', '#00aa00'], linie: '#ffffff', rahmen: '#aa5500', strich: '#000000', tor: '#000000', netz: '#aaaaaa' },
};

const raum = merkBild(), tisch = merkBild();

export function zeichneRaum(g, optik, bw, bh) {
  const bild = raum(`${optik}|${bw}|${bh}`, bw, bh, optik === 'dos' ? 0.5 : 1, (c) => {
    if (optik === 'comic') {
      c.fillStyle = '#bfe7ff';
      c.fillRect(0, 0, bw, bh);
      c.fillStyle = '#aadcfa';
      for (let i = -bh; i < bw; i += 70) { c.beginPath(); c.moveTo(i, bh); c.lineTo(i + bh, 0); c.lineTo(i + bh + 35, 0); c.lineTo(i + 35, bh); c.fill(); }
    } else if (optik === 'edel') {
      const l = c.createRadialGradient(bw / 2, bh / 2, 80, bw / 2, bh / 2, Math.max(bw, bh) * 0.72);
      l.addColorStop(0, '#4d3120');
      l.addColorStop(1, '#0e0704');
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

export function zeichneTisch(g, optik, mass) {
  const w = B + 2 * RAND + 6, h = H + 2 * RAND + 6;
  const bild = tisch(`${optik}|${mass}`, w, h, mass, (c) => {
    const f = FELD[optik];
    c.translate(RAND + 3, RAND + 3);
    const kasten = (x, y, b, t, r) => { c.beginPath(); if (optik !== 'dos' && c.roundRect) c.roundRect(x, y, b, t, r); else c.rect(x, y, b, t); };
    if (optik !== 'dos') { c.fillStyle = 'rgba(0,0,0,.28)'; kasten(-RAND + 1, -RAND + 2, B + 2 * RAND, H + 2 * RAND, 6); c.fill(); }
    kasten(-RAND, -RAND, B + 2 * RAND, H + 2 * RAND, 6);
    c.fillStyle = f.rahmen;
    c.fill();
    if (optik === 'edel') {
      c.save(); c.clip();
      holz(c, -RAND, -RAND, B + 2 * RAND, RAND, f.rahmen, 3);
      holz(c, -RAND, H, B + 2 * RAND, RAND, f.rahmen, 9);
      holz(c, -RAND, 0, RAND, H, f.rahmen, 14);
      holz(c, B, 0, RAND, H, f.rahmen, 21);
      c.restore();
    }
    kasten(-RAND, -RAND, B + 2 * RAND, H + 2 * RAND, 6);
    c.strokeStyle = optik === 'edel' ? '#b98a48' : f.strich;
    c.lineWidth = optik === 'edel' ? 0.5 : 1.2;
    c.stroke();
    // Tore
    for (const x of [-RAND + 1.4, B]) {
      c.fillStyle = f.tor;
      c.fillRect(x, M - TOR, RAND - 1.4, 2 * TOR);
      c.strokeStyle = f.netz;
      c.lineWidth = 0.35;
      c.beginPath();
      for (let y = M - TOR + 3; y < M + TOR; y += 4) { c.moveTo(x, y); c.lineTo(x + RAND - 1.4, y); }
      for (let i = 2; i < RAND - 1; i += 2.6) { c.moveTo(x + i, M - TOR); c.lineTo(x + i, M + TOR); }
      c.stroke();
    }
    // Rasen
    for (let i = 0; i < 10; i++) { c.fillStyle = f.rasen[i % 2]; c.fillRect(i * 20, 0, 20.3, H); }
    if (optik === 'dos') { c.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += 2) for (let x = y % 4 ? 0 : 1; x < B; x += 2) c.fillRect(x, y, 0.8, 0.8); }
    c.strokeStyle = f.linie;
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(B / 2, 0); c.lineTo(B / 2, H);
    c.moveTo(B / 2 + 15, M); c.arc(B / 2, M, 15, 0, 7);
    c.rect(0, M - 36, 27, 72); c.rect(B - 27, M - 36, 27, 72);
    c.rect(0, M - TOR, 11, 2 * TOR); c.rect(B - 11, M - TOR, 11, 2 * TOR);
    c.stroke();
    c.fillStyle = f.linie;
    c.beginPath(); c.arc(B / 2, M, 1.2, 0, 7); c.fill();
    if (optik === 'edel') {
      const l = c.createRadialGradient(B / 2, M, 10, B / 2, M, 125);
      l.addColorStop(0, 'rgba(255,240,190,.16)'); l.addColorStop(1, 'rgba(0,10,0,.45)');
      c.fillStyle = l; c.fillRect(0, 0, B, H);
    }
    c.strokeStyle = f.strich;
    c.lineWidth = optik === 'edel' ? 0.6 : 1;
    c.strokeRect(0, 0, B, H);
    // Torpfosten und offene Torlinie
    for (const x of [0, B]) {
      c.strokeStyle = f.linie; c.lineWidth = 0.9;
      c.beginPath(); c.moveTo(x, M - TOR); c.lineTo(x, M + TOR); c.stroke();
      c.fillStyle = '#fff';
      for (const y of [M - TOR, M + TOR]) { c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); c.strokeStyle = f.strich; c.lineWidth = 0.5; c.stroke(); }
    }
  });
  g.drawImage(bild, -RAND - 3, -RAND - 3, w, h);
}

/** Stange mit Griff und Figuren. */
export function zeichneStange(g, optik, f, s) {
  const dos = optik === 'dos', comic = optik === 'comic';
  const strich = comic ? '#2b1d4a' : dos ? '#000' : 'rgba(0,0,0,.6)';
  const r = s.team === 0 ? 1 : -1, t = TEAM[optik][s.team];
  const lage = f.lage[s.team] * s.weg;
  // Griffe: Team 0 unten, Team 1 oben
  const rausUnten = H + RAND + 2 + Math.max(-1.5, lage * 0.08), rausOben = -RAND - 2 + Math.min(1.5, lage * 0.08);
  if (!dos) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(s.x + 0.6, 0, 1.6, H); }
  g.fillStyle = comic ? '#cfd3e6' : '#aaaaaa';
  if (optik === 'edel') { const l = g.createLinearGradient(s.x - 0.8, 0, s.x + 0.8, 0); l.addColorStop(0, '#8b8f96'); l.addColorStop(0.4, '#ffffff'); l.addColorStop(1, '#5d6168'); g.fillStyle = l; }
  g.fillRect(s.x - 0.8, rausOben, 1.6, rausUnten - rausOben);
  if (comic || dos) { g.strokeStyle = strich; g.lineWidth = 0.4; g.strokeRect(s.x - 0.8, rausOben, 1.6, rausUnten - rausOben); }
  g.fillStyle = t.hemd;
  g.strokeStyle = strich;
  g.lineWidth = comic ? 0.8 : 0.4;
  g.beginPath();
  const gy = s.team === 0 ? rausUnten - 1.5 : rausOben - 5;
  if (!dos && g.roundRect) g.roundRect(s.x - 2.2, gy, 4.4, 6.5, 1.5); else g.rect(s.x - 2.2, gy, 4.4, 6.5);
  g.fill(); g.stroke();

  // Schwung: vor dem Schuss kurz nach hinten, dann weit nach vorn
  const k = s.schuss < SCHUSSZEIT ? Math.sin((s.schuss / SCHUSSZEIT) * Math.PI) : 0;
  const bein = r * (k * 8 - s.gehoben * 7);
  for (let i = 0; i < s.zahl; i++) {
    const y = figurY(f, s, i);
    g.save();
    g.translate(s.x, y);
    if (!dos) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(1 + bein * 0.5, 1.6, 3 + Math.abs(bein) * 0.5, 4, 0, 0, 7); g.fill(); }
    // Beine und Schuhe
    g.strokeStyle = strich;
    g.lineWidth = comic ? 0.7 : 0.35;
    const fuss = bein + r * 1.6;
    for (const seite of [-1.5, 1.5]) {
      g.fillStyle = t.hose;
      g.beginPath(); g.rect(Math.min(0, fuss), seite - 1, Math.abs(fuss), 2); g.fill(); g.stroke();
      g.fillStyle = dos ? '#000' : '#26202e';
      g.beginPath();
      if (dos) g.rect(fuss - 1.2, seite - 1.3, 2.4, 2.6); else g.ellipse(fuss, seite, 1.6, 1.35, 0, 0, 7);
      g.fill();
    }
    // Hemd
    g.fillStyle = t.hemd;
    g.beginPath();
    if (dos) g.rect(-2.2, -4.2, 4.4, 8.4); else g.ellipse(0, 0, 2.5, 4.5, 0, 0, 7);
    g.fill(); g.stroke();
    // Kopf
    g.fillStyle = optik === 'edel' ? '#e2b98c' : '#ffd9b0';
    g.beginPath();
    if (dos) g.rect(-1.8, -1.9, 3.6, 3.8); else g.arc(0, 0, 2.15, 0, 7);
    g.fill(); g.stroke();
    g.fillStyle = t.haar;
    g.beginPath();
    if (dos) g.rect(r > 0 ? -1.8 : 0.2, -1.9, 1.6, 3.8);
    else g.arc(0, 0, 2.15, r > 0 ? Math.PI * 0.55 : -Math.PI * 0.45, r > 0 ? Math.PI * 1.45 : Math.PI * 0.45);
    g.fill();
    if (comic) { g.fillStyle = '#2b1d4a'; for (const q of [-0.8, 0.8]) { g.beginPath(); g.arc(r * 0.95, q, 0.34, 0, 7); g.fill(); } }
    g.restore();
  }
}

export function zeichneBall(g, optik, ball, dreh) {
  g.save();
  g.translate(ball.x, ball.y);
  if (optik !== 'dos') { g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.arc(0.7, 1.1, BALL, 0, 7); g.fill(); }
  g.beginPath(); g.arc(0, 0, BALL, 0, 7);
  if (optik === 'edel') { const l = g.createRadialGradient(-1, -1.2, 0.3, 0, 0, BALL); l.addColorStop(0, '#fffbe8'); l.addColorStop(1, '#d5b676'); g.fillStyle = l; } else g.fillStyle = optik === 'dos' ? '#ffff55' : '#fff';
  g.fill();
  if (optik === 'comic') {
    g.save(); g.clip(); g.rotate(dreh);
    g.fillStyle = '#2b1d4a';
    g.beginPath(); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.lineTo(Math.cos(a) * 1.15, Math.sin(a) * 1.15); } g.fill();
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.beginPath(); g.arc(Math.cos(a) * 3, Math.sin(a) * 3, 0.85, 0, 7); g.fill(); }
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, BALL, 0, 7);
  g.strokeStyle = optik === 'edel' ? 'rgba(70,40,10,.6)' : optik === 'comic' ? '#2b1d4a' : '#000';
  g.lineWidth = optik === 'edel' ? 0.3 : 0.7;
  g.stroke();
  g.restore();
}

// ============================================================
//  BEDIENUNG am Rand (Maße in Bildschirm-Punkten)
// ============================================================
const LEISTE = {
  comic: { bahn: '#ffffff', rille: '#cfd3e6', strich: '#2b1d4a', dick: 3, zeichen: '#ffffff' },
  edel: { bahn: 'rgba(20,11,5,.75)', rille: 'rgba(226,184,110,.35)', strich: 'rgba(226,184,110,.7)', dick: 1.5, zeichen: '#f3e3c6' },
  dos: { bahn: '#000000', rille: '#aaaaaa', strich: '#ffffff', dick: 2, zeichen: '#ffffff' },
};

function scheibe(g, optik, x, y, radius, farbe, gedrueckt) {
  const l = LEISTE[optik], dos = optik === 'dos';
  const form = (d) => { g.beginPath(); if (dos) g.rect(x - radius - d, y - radius - d, 2 * (radius + d), 2 * (radius + d)); else g.arc(x, y, radius + d, 0, 7); };
  if (gedrueckt) { form(6); g.fillStyle = dos ? '#ffff55' : 'rgba(255,225,120,.6)'; g.fill(); }
  form(0);
  g.fillStyle = farbe;
  g.fill();
  if (optik === 'edel') {
    const v = g.createRadialGradient(x - radius * 0.35, y - radius * 0.4, 2, x, y, radius);
    v.addColorStop(0, 'rgba(255,255,255,.4)'); v.addColorStop(0.6, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)');
    g.fillStyle = v;
    g.fill();
  }
  g.strokeStyle = l.strich;
  g.lineWidth = l.dick;
  g.stroke();
}

/** Schieber: Bahn b = { x, y, w, h }, der Griff sitzt entlang der Bahn bei „lage“. */
export function zeichneRegler(g, optik, b, lage, team, quer, gedrueckt) {
  const l = LEISTE[optik], breit = Math.min(b.w, b.h);
  const mx = b.x + b.w / 2, my = b.y + b.h / 2;
  g.save();
  g.beginPath();
  if (optik !== 'dos' && g.roundRect) g.roundRect(b.x, b.y, b.w, b.h, breit / 2); else g.rect(b.x, b.y, b.w, b.h);
  g.fillStyle = l.bahn; g.fill();
  g.strokeStyle = l.strich; g.lineWidth = l.dick; g.stroke();
  g.fillStyle = l.rille;
  if (quer) g.fillRect(b.x + breit / 2, my - 3, b.w - breit, 6); else g.fillRect(mx - 3, b.y + breit / 2, 6, b.h - breit);
  // Griff mit zwei Pfeilen und Rillen für den Finger
  const radius = breit / 2 - 4;
  g.translate(quer ? lage : mx, quer ? my : lage);
  if (quer) g.rotate(Math.PI / 2);
  scheibe(g, optik, 0, 0, radius, TEAM[optik][team].hemd, gedrueckt);
  g.fillStyle = l.zeichen;
  const p = radius * 0.3;
  for (const v of [-1, 1]) { g.beginPath(); g.moveTo(0, v * radius * 0.8); g.lineTo(-p, v * radius * 0.44); g.lineTo(p, v * radius * 0.44); g.fill(); }
  for (const v of [-1, 0, 1]) g.fillRect(-radius * 0.45, v * radius * 0.2 - 1, radius * 0.9, 2);
  g.restore();
}

/** Schussknopf: k = { x, y, r } */
export function zeichneSchussknopf(g, optik, k, team, gedrueckt) {
  g.save();
  scheibe(g, optik, k.x, k.y, gedrueckt ? k.r - 3 : k.r, TEAM[optik][team].hemd, gedrueckt);
  g.translate(k.x, k.y);
  g.scale(k.r / 5.5, k.r / 5.5);
  zeichneBall(g, optik, { x: 0, y: 0 }, 0);
  g.restore();
}
