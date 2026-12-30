// ============================================================
//  JUMP & RUN – Gegner der Wiese und der Endgegner
//
//  Jeder Gegner hat:
//    info        Text für den Infokasten (Fähigkeit, Angriff, Schwachstelle)
//    groesse     Kasten [Breite, Höhe]
//    stampfbar   darf man draufspringen?
//    bewege()    Verhalten pro Bild
//    zeichne()   Comic-Zeichnung (Füße bei 0,0, Blick nach rechts)
// ============================================================

import { T, bewege, feld, istFest, kanteVoraus, malDistel, malKristall, zeichneFeder, zeichneSeil, malSandblockAussen, malBroeckelAussen, zeichneStrom, zeichneSchluessel, zeichneStatue, zeichneStation, HELFER_INFO } from './welt.js';
import { UMRISS, fuelle, kreis, ellipse, rundesRechteck, glied, auge, bodenSchatten, gegenstand } from './zeichnen.js';

const SCHWERKRAFT = 2200;

function fallen(g, welt, dt) {
  g.vy = Math.min(900, g.vy + SCHWERKRAFT * dt);
  const r = bewege(g, welt, g.vx * dt, g.vy * dt);
  if (r.boden) g.vy = 0;
  g.amBoden = r.boden;
  return r;
}

/** Steht direkt vor dem Gegner eine einzelne Zinne (1 Feld hoch, darüber frei)? */
function zinneVorn(g, welt) {
  const fx = Math.floor((g.blick > 0 ? g.x + g.w + 3 : g.x - 3) / T);
  const fy = Math.floor((g.y + g.h - 2) / T);
  return istFest(feld(welt, fx, fy)) && !istFest(feld(welt, fx, fy - 1)) && !istFest(feld(welt, fx, fy - 2)) && !istFest(feld(welt, fx + g.blick, fy - 1));
}

function laufen(g, welt, dt, tempo, vorsichtig) {
  if (vorsichtig && g.amBoden && kanteVoraus(g, welt, g.blick)) g.blick *= -1;
  g.vx = tempo * g.blick;
  const r = fallen(g, welt, dt);
  if (r.wand) g.blick *= -1;
}

// ---------- Hilfen fürs Zeichnen ----------
function beinchen(ctx, x, y, zeit, versatz, farbe = UMRISS) {
  const w = Math.sin(zeit * 18 + versatz) * 4;
  ctx.strokeStyle = farbe; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + w, y); ctx.stroke();
}

function boeseBrauen(ctx, x, y, breite = 8) {
  ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - breite / 2, y - 3); ctx.lineTo(x + breite / 2, y + 1); ctx.stroke();
}

const FROSCH_FARBEN = {
  gruen: { bein: '#3f9e48', koerper: '#5cc64a', bauch: '#d9f5a8', punkte: null },
  sand: { bein: '#c99a3c', koerper: '#eac15a', bauch: '#fff1c4', punkte: '#c98a2e' },
};

function froschBild(ctx, g, zeit, F) {
  const sprung = !g.amBoden;
  const s = sprung ? 1.15 : 1 - Math.max(0, Math.sin(zeit * 3)) * 0.06;
  if (!sprung) bodenSchatten(ctx, 0, 0, 38);
  ctx.save(); ctx.scale(1 / s, s);
  if (sprung) {
    glied(ctx, -10, -10, -22, 4, 6, F.bein);
    glied(ctx, 8, -10, 18, 4, 6, F.bein);
  } else {
    ellipse(ctx, -12, -6, 10, 6, F.bein);
    ellipse(ctx, 10, -4, 7, 4, F.bein);
  }
  ellipse(ctx, 0, -15, 19, 14, F.koerper);
  ellipse(ctx, 4, -10, 11, 7, F.bauch, false);
  if (F.punkte) {
    ctx.fillStyle = F.punkte;
    for (const [x, y, r] of [[-10, -20, 3], [-3, -24, 2.2], [-13, -12, 2]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  }
  kreis(ctx, -4, -29, 7, F.koerper); kreis(ctx, 9, -29, 7, F.koerper);
  auge(ctx, -4, -30, 4.5, 4.5, 1, 0); auge(ctx, 9, -30, 4.5, 4.5, 1, 0);
  ctx.strokeStyle = UMRISS; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(9, -16, 8, 0.2, Math.PI - 0.8); ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,110,.45)'; ctx.beginPath(); ctx.ellipse(15, -18, 3, 2, 0, 0, 7); ctx.fill();
  ctx.restore();
}

// ---------- Krabben mit Kokosnuss-Panzer (Kokos-Küste) ----------
/** Zeichnet eine Krabbe. panzer: 2 = Helm + Rückenschale, 1 = nur Helm, 0 = ohne.
 *  schere: 'normal' | 'hoch' (Kokosnuss über dem Kopf) | 'vorn' (Kokosnuss in der Schere) | 'steckt' (im Sand) */
function krabbeBild(ctx, zeit, { panzer = 0, schere = 'normal', hut = false, lauf = 0, wut = false } = {}) {
  const tippel = Math.sin(lauf * 16) * 3;
  bodenSchatten(ctx, 0, 0, 56);
  // Beinchen
  for (const s of [-1, 1]) for (const i of [0, 1, 2]) {
    const bx = s * (12 + i * 7), w = (i % 2 ? tippel : -tippel);
    glied(ctx, bx, -12, bx + s * 10, -2 + w * 0.3, 3.5, '#c93b2e');
    glied(ctx, bx + s * 10, -2 + w * 0.3, bx + s * 13 + w, 0, 3, '#c93b2e');
  }
  // Rückenschale aus Kokosnuss
  if (panzer >= 2) {
    ctx.beginPath(); ctx.ellipse(0, -22, 31, 20, 0, Math.PI, 0); ctx.closePath(); fuelle(ctx, '#7a4a28');
    ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 2;
    for (const x of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(x - 6, -36); ctx.lineTo(x + 4, -24); ctx.stroke(); }
  }
  // Körper
  ellipse(ctx, 0, -18, 27, 15, wut ? '#ff5a3c' : '#e8463b');
  ctx.fillStyle = '#ff8a7a'; ctx.beginPath(); ctx.ellipse(-8, -24, 8, 4, -0.3, 0, 7); ctx.fill();
  // Stielaugen
  for (const ax of [-8, 8]) {
    glied(ctx, ax, -28, ax + 2, -42, 3, '#c93b2e');
    kreis(ctx, ax + 2, -45, 6, '#fff');
    kreis(ctx, ax + 4, -45, 2.8, UMRISS, false);
  }
  boeseBrauen(ctx, -6, -53, 9); boeseBrauen(ctx, 10, -53, 9);
  // Kokos-Helm
  if (panzer >= 1) {
    ctx.beginPath(); ctx.ellipse(0, -32, 18, 12, 0, Math.PI, 0); ctx.closePath(); fuelle(ctx, '#8a5530');
    ctx.fillStyle = '#5a3418'; for (const x of [-7, 0, 7]) { ctx.beginPath(); ctx.arc(x, -38, 1.8, 0, 7); ctx.fill(); }
  }
  // Kapitänshut
  if (hut) {
    const hy = panzer >= 1 ? -44 : -36;
    ctx.beginPath(); ctx.moveTo(-26, hy); ctx.quadraticCurveTo(0, hy - 30, 26, hy); ctx.quadraticCurveTo(0, hy - 6, -26, hy); ctx.closePath(); fuelle(ctx, '#2b3a6b');
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-22, hy - 2); ctx.quadraticCurveTo(0, hy - 8, 22, hy - 2); ctx.stroke();
    // Anker
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, hy - 20); ctx.lineTo(0, hy - 10); ctx.moveTo(-4, hy - 17); ctx.lineTo(4, hy - 17); ctx.moveTo(-5, hy - 12); ctx.quadraticCurveTo(0, hy - 7, 5, hy - 12); ctx.stroke();
  }
  // Scheren
  const schereZeichnen = (sx, sy, dreh, offen) => {
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(dreh);
    ellipse(ctx, 0, 0, 12, 9, '#e8463b');
    ctx.beginPath(); ctx.moveTo(6, -4); ctx.quadraticCurveTo(20, -14 - offen * 6, 22, -2); ctx.lineTo(8, 0); ctx.closePath(); fuelle(ctx, '#e8463b');
    ctx.beginPath(); ctx.moveTo(6, 4); ctx.quadraticCurveTo(18, 10 + offen * 4, 20, 4); ctx.lineTo(8, 2); ctx.closePath(); fuelle(ctx, '#c93b2e');
    ctx.restore();
  };
  const klapp = Math.max(0, Math.sin(zeit * 8)) ;
  if (schere === 'steckt') { schereZeichnen(30, -4, 1.3, 0); schereZeichnen(-30, -4, Math.PI - 1.3, 0); }
  else if (schere === 'hoch') {
    schereZeichnen(18, -46, -1.2, 0.2); schereZeichnen(-18, -46, Math.PI + 1.2, 0.2);
    kokosnuss(ctx, 0, -66, 13, zeit * 0);
  } else if (schere === 'vorn') {
    schereZeichnen(-28, -20, Math.PI - 0.4, klapp);
    schereZeichnen(34, -18, 0, 0.6); kokosnuss(ctx, 54, -18, 13, 0);
  } else { schereZeichnen(-30, -20, Math.PI - 0.4, klapp); schereZeichnen(30, -20, 0.4, klapp); }
}

export function kokosnuss(ctx, x, y, r, dreh = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(dreh);
  kreis(ctx, 0, 0, r, '#7a4a28');
  ctx.fillStyle = '#5a3418';
  for (const [px, py] of [[-r * 0.3, -r * 0.25], [r * 0.25, -r * 0.3], [0, r * 0.1]]) { ctx.beginPath(); ctx.arc(px, py, r * 0.14, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#a8703f'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 2.4, 3.4); ctx.stroke();
  ctx.restore();
}

// ============================================================
export const GEGNER = {
  kaefer: {
    info: {
      name: 'Krabbelkäfer',
      faehigkeit: 'Krabbelt stur geradeaus – auch über jede Kante.',
      angriff: 'Rempelt dich an.',
      schwachstelle: 'Draufspringen, Schwert oder Pfeil.',
    },
    groesse: [40, 30], stampfbar: true, punkte: 100,
    bewege(g, welt, dt) { laufen(g, welt, dt, 70, false); },
    zeichne(ctx, g, zeit) {
      bodenSchatten(ctx, 0, 0, 40);
      for (const [x, v] of [[-10, 0], [0, 2], [10, 4]]) beinchen(ctx, x, 0, g.lauf, v);
      ctx.beginPath(); ctx.ellipse(0, -14, 21, 15, 0, Math.PI, 0); ctx.lineTo(21, -6); ctx.quadraticCurveTo(0, -2, -21, -6); ctx.closePath();
      fuelle(ctx, '#6a4fd1');
      ctx.strokeStyle = UMRISS; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-2, -28); ctx.lineTo(-2, -5); ctx.stroke();
      ctx.fillStyle = '#ffd23f';
      for (const [x, y] of [[-12, -16], [7, -20], [12, -11], [-9, -24]]) { ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#ffffff66'; ctx.beginPath(); ctx.ellipse(-8, -23, 6, 3, -0.4, 0, 7); ctx.fill();
      kreis(ctx, 20, -12, 9, '#3a2d63');
      auge(ctx, 22, -14, 3.6, 4.2, 1, 0.2);
      boeseBrauen(ctx, 22, -19, 8);
      glied(ctx, 24, -20, 30, -28, 2, UMRISS);
    },
  },

  frosch: {
    info: {
      name: 'Hüpffrosch',
      faehigkeit: 'Springt dir hinterher.',
      angriff: 'Landet auf dir.',
      schwachstelle: 'Draufspringen, Schwert oder Pfeil.',
    },
    groesse: [38, 32], stampfbar: true, punkte: 150,
    bewege(g, welt, dt, spiel) {
      g.uhr = (g.uhr ?? 1 + Math.random()) - dt;
      if (g.amBoden) {
        g.vx = 0;
        g.blick = spiel.held.x + 15 > g.x + g.w / 2 ? 1 : -1;
        if (g.uhr <= 0) { g.vy = -760; g.vx = 170 * g.blick; g.uhr = 1.5; spiel.klang('quak', g); }
      }
      fallen(g, welt, dt);
    },
    zeichne(ctx, g, zeit) { froschBild(ctx, g, zeit, FROSCH_FARBEN.gruen); },
  },

  // Am Strand: der gleiche Hüpfer, nur sandgelb mit Punkten
  sandhuepfer: {
    info: {
      name: 'Sandhüpfer',
      faehigkeit: 'Ein sandgelber Hüpfer vom Strand – springt dir hinterher.',
      angriff: 'Landet auf dir.',
      schwachstelle: 'Draufspringen, Schwert oder Pfeil.',
    },
    groesse: [38, 32], stampfbar: true, punkte: 150,
    bewege(g, welt, dt, spiel) { GEGNER.frosch.bewege(g, welt, dt, spiel); },
    zeichne(ctx, g, zeit) { froschBild(ctx, g, zeit, FROSCH_FARBEN.sand); },
  },

  // Blubbermeer: Fisch schwimmt hin und her (Wände drehen ihn um)
  fisch: {
    info: {
      name: 'Blubberfisch',
      faehigkeit: 'Schwimmt hin und her – mal oben, mal unten.',
      angriff: 'Stupst dich an.',
      schwachstelle: 'Draufspringen, Schwert oder Pfeil.',
    },
    groesse: [44, 30], stampfbar: true, punkte: 150, fliegt: true,
    bewege(g, welt, dt) {
      g.startY ??= g.y;
      g.uhr = (g.uhr ?? 0) + dt;
      const r = bewege(g, welt, g.blick * 90 * dt, 0);
      if (r.wand) g.blick *= -1;
      g.y = g.startY + Math.sin(g.uhr * 2) * 14;
    },
    zeichne(ctx, g, zeit) {
      const s = Math.sin(zeit * 10) * 0.25;
      ctx.beginPath(); ctx.moveTo(-18, -15); ctx.lineTo(-32, -26 + s * 10); ctx.lineTo(-32, -4 - s * 10); ctx.closePath(); fuelle(ctx, '#ff8a3d');
      ellipse(ctx, 0, -15, 22, 14, '#ffb040');
      ctx.fillStyle = '#fff'; for (const x of [-8, 2]) ctx.fillRect(x, -28, 4, 26);
      ctx.beginPath(); ctx.moveTo(-4, -28); ctx.quadraticCurveTo(4, -38, 10, -28); ctx.closePath(); fuelle(ctx, '#ff8a3d');
      auge(ctx, 12, -18, 4.5, 4.5, 1, 0);
      boeseBrauen(ctx, 12, -24, 8);
      ctx.strokeStyle = UMRISS; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(19, -10, 3, 0.4, 2.6); ctx.stroke();
    },
  },

  // Blubbermeer: Kugelfisch – unbesiegbar, bläst sich auf; nur ausweichen oder mit dem Schild abwehren
  kugelfisch: {
    info: {
      name: 'Kugelfisch',
      faehigkeit: 'Treibt gemütlich auf und ab. Kommt ihm jemand zu nahe, bläst er sich zu einer Stachelkugel auf.',
      angriff: 'Piekst mit seinen Stacheln – auch von oben!',
      schwachstelle: 'Nicht zu besiegen. Weich ihm aus oder halte das Schild dagegen.',
    },
    groesse: [40, 36], stampfbar: false, punkte: 0, fliegt: true, gepanzert: () => true,
    bewege(g, welt, dt, spiel) {
      g.startY ??= g.y; g.startX ??= g.x;
      g.uhr = (g.uhr ?? (g.x % 7)) + dt;
      const h = spiel.held;
      const nah = Math.hypot(h.x + h.w / 2 - (g.x + g.w / 2), h.y + h.h / 2 - (g.y + g.h / 2)) < 3.2 * T;
      g.dick = Math.max(0, Math.min(1, (g.dick ?? 0) + (nah ? 3 : -1.2) * dt));
      const r = bewege(g, welt, g.blick * 35 * dt, 0);
      if (r.wand || Math.abs(g.x - g.startX) > 2.5 * T) g.blick *= -1;
      g.y = g.startY + Math.sin(g.uhr * 1.1) * 40;
    },
    zeichne(ctx, g, zeit) {
      const d = g.dick ?? 0, r = 15 + d * 9;
      ctx.save(); ctx.translate(0, -18);
      // Stacheln
      ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, l = r + 3 + d * 8;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-r + 2, 0); ctx.lineTo(-r - 12, -8 + Math.sin(zeit * 9) * 3); ctx.lineTo(-r - 12, 8 - Math.sin(zeit * 9) * 3); ctx.closePath(); fuelle(ctx, '#e9b93a');
      ellipse(ctx, 0, 0, r, r * (0.85 + d * 0.15), '#ffd65a');
      ctx.fillStyle = '#fff6cf'; ctx.beginPath(); ctx.ellipse(2, r * 0.35, r * 0.6, r * 0.35, 0, 0, 7); ctx.fill();
      auge(ctx, r * 0.45, -r * 0.2, 4.5, 4.5, 1, 0);
      ctx.strokeStyle = UMRISS; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(r * 0.75, r * 0.2, 3 + d * 2, 0, 7); ctx.stroke();
      ctx.restore();
    },
  },

  // Blubbermeer: Flitzfisch – schwimmt dir hinterher (immer gleich schnell), nur Schwert oder Pfeil helfen
  flitzfisch: {
    info: {
      name: 'Flitzfisch',
      faehigkeit: 'Ein spitzer Raubfisch. Hat er dich entdeckt, schwimmt er dir hinterher – aber nie schneller als du.',
      angriff: 'Schnappt zu.',
      schwachstelle: 'Draufspringen hilft nicht! Nur Schwert oder Pfeil. Das Schild schubst ihn zurück.',
    },
    groesse: [50, 26], stampfbar: false, punkte: 250, fliegt: true,
    bewege(g, welt, dt, spiel) {
      const h = spiel.held;
      g.stoss = Math.max(0, (g.stoss ?? 0) - dt);
      const dx = h.x + h.w / 2 - (g.x + g.w / 2), dy = h.y + h.h / 2 - (g.y + g.h / 2), d = Math.hypot(dx, dy) || 1;
      if (!g.verfolgt && d < 6 * T) g.verfolgt = true;
      if (g.verfolgt && d > 14 * T) g.verfolgt = false;
      let vx = 0, vy = 0;
      if (g.verfolgt && g.stoss <= 0) { vx = (dx / d) * 135; vy = (dy / d) * 135; g.blick = dx > 0 ? 1 : -1; }
      else if (g.stoss > 0) { vx = -Math.sign(dx) * 160; vy = -Math.sign(dy) * 60; }
      else { vx = g.blick * 60; }
      const r = bewege(g, welt, vx * dt, vy * dt);
      if (r.wand && !g.verfolgt) g.blick *= -1;
      g.flosse = (g.flosse ?? 0) + dt * (g.verfolgt ? 16 : 8);
    },
    zeichne(ctx, g, zeit) {
      const w = Math.sin(g.flosse ?? zeit * 8) * 0.3;
      ctx.beginPath(); ctx.moveTo(-20, -13); ctx.lineTo(-34, -24 + w * 12); ctx.lineTo(-34, -2 - w * 12); ctx.closePath(); fuelle(ctx, '#5e7fa8');
      ctx.beginPath(); ctx.moveTo(-24, -13); ctx.quadraticCurveTo(-4, -30, 26, -13); ctx.quadraticCurveTo(-4, 2, -24, -13); ctx.closePath(); fuelle(ctx, '#86a7cf');
      ctx.beginPath(); ctx.moveTo(-6, -22); ctx.lineTo(2, -32); ctx.lineTo(8, -21); ctx.closePath(); fuelle(ctx, '#5e7fa8');
      ctx.fillStyle = '#dfe9f5'; ctx.beginPath(); ctx.ellipse(2, -9, 16, 4, 0, 0, 7); ctx.fill();
      auge(ctx, 13, -16, 4, 4, 1, 0);
      boeseBrauen(ctx, 13, -22, 7);
      ctx.fillStyle = '#fff'; for (const x of [18, 22]) { ctx.beginPath(); ctx.moveTo(x, -11); ctx.lineTo(x + 2, -7); ctx.lineTo(x + 4, -11); ctx.fill(); }
    },
  },

  // Wolkenwege: Wirbelwind – tut nicht weh, schubst dich aber weg (nicht mit Schild)
  wirbel: {
    info: {
      name: 'Wirbelwind',
      faehigkeit: 'Ein kleiner Wirbelsturm, der hin und her saust.',
      angriff: 'Tut nicht weh – aber er schubst dich kräftig weg und hebt dich ein Stück an. Pass auf, wo du landest!',
      schwachstelle: 'Nicht zu besiegen. Halte das Schild nach vorn: Dann bleibst du stehen und er dreht ab. Manchmal hilft er dir sogar auf eine hohe Wolke!',
    },
    groesse: [46, 84], stampfbar: true, punkte: 0, harmlos: () => true, gepanzert: () => true,
    gestampft: () => 'wirbel',
    bewege(g, welt, dt, spiel) {
      laufen(g, welt, dt, 110, true);
      g.pause = Math.max(0, (g.pause ?? 0) - dt);
      const h = spiel?.held;
      if (!h || h.tot || g.pause > 0) return;
      if (h.x + h.w > g.x + 2 && h.x < g.x + g.w - 2 && h.y + h.h > g.y && h.y < g.y + g.h) {
        const weg = h.x + h.w / 2 > g.x + g.w / 2 ? 1 : -1;
        if (h.schild === 'vorn' && h.blick === -weg) {
          // Schild gegen den Wirbel: Theo bleibt stehen, der Wirbel dreht ab
          g.blick = -weg; g.pause = 0.5; h.vx = 0;
          spiel.klang('block');
        } else {
          // Der Sturm schubst Theo weg (und hebt ihn ein Stück an)
          h.vx = weg * 620; h.vy = Math.min(h.vy, -1000); h.doppel = false; h.amBoden = false;
          g.blick = -weg; g.pause = 0.8;
          spiel.klang('puste');
        }
        spiel.staub(h.x + h.w / 2, h.y + h.h, 6, '#ffffff');
      }
    },
    zeichne(ctx, g, zeit) {
      ctx.save(); ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const y = -6 - i * 12, r = 8 + i * 4.2, versatz = Math.sin(zeit * 6 + i * 0.8) * 6;
        ctx.strokeStyle = i % 2 ? 'rgba(200,225,245,.95)' : 'rgba(255,255,255,.95)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(versatz, y, r, 4, 0, zeit * 8 + i, zeit * 8 + i + 5); ctx.stroke();
      }
      ctx.strokeStyle = UMRISS; ctx.lineWidth = 2; ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.ellipse(Math.sin(zeit * 6 + 5.6) * 6, -78, 35, 6, 0, 0, 7); ctx.stroke();
      ctx.restore();
    },
  },

  // Klapperberg: Rollfelsen (kommen aus einer Felsquelle V und rollen bergab)
  rollfels: {
    info: {
      name: 'Rollfelsen',
      faehigkeit: 'Poltert den Berg hinunter. Prallt er an einen Buckelstein oder fällt eine Stufe hinab, springt er hoch!',
      angriff: 'Überrollt dich.',
      schwachstelle: 'Viel zu hart für Schwert und Pfeil! Drüberspringen, unter einem hochspringenden Felsen DRUNTER durchlaufen – oder das Schild nach vorn halten: Dann hüpft er über dich drüber.',
    },
    groesse: [44, 44], stampfbar: false, punkte: 50, gepanzert: () => true,
    schildSprung: true,
    bewege(g, welt, dt, spiel) {
      g.vx = g.blick * (g.tempo ?? 230);
      const vorher = g.vy;
      g.vy = Math.min(1100, g.vy + SCHWERKRAFT * dt);
      const r = bewege(g, welt, g.vx * dt, g.vy * dt);
      g.dreh = (g.dreh ?? 0) + (g.vx * dt) / 22;
      if (r.boden) {
        if (vorher > 420) { g.vy = -vorher * 0.42; spiel?.staub(g.x + g.w / 2, g.y + g.h, 4, '#a9acb8'); }
        else g.vy = 0;
      }
      if (r.wand) {
        // Nur ein Feld hoch? Dann springt er drüber – sonst zerbricht er.
        const fx = Math.floor((g.blick > 0 ? g.x + g.w + 2 : g.x - 2) / T);
        const fy = Math.floor((g.y + g.h - 2) / T);
        if (g.x > 1 && !istFest(feld(welt, fx, fy - 1)) && !istFest(feld(welt, fx, fy - 2))) {
          g.vy = -880; g.y -= 4;
          spiel?.klang('stampf', g);
          spiel?.staub(g.x + g.w / 2, g.y + g.h, 5, '#a9acb8');
        } else { g.weg = true; spiel?.staub(g.x + g.w / 2, g.y + g.h / 2, 8, '#8c8f9c'); }
      }
    },
    zeichne(ctx, g, zeit) {
      bodenSchatten(ctx, 0, 0, 40);
      ctx.save(); ctx.translate(0, -22); ctx.rotate((g.dreh ?? zeit * 3) * g.blick);
      ctx.beginPath();
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const r = 22 - (i % 3 === 0 ? 3 : 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); fuelle(ctx, '#8c8f9c');
      ctx.fillStyle = '#a9acb8'; ctx.beginPath(); ctx.ellipse(-7, -8, 7, 4, -0.5, 0, 7); ctx.fill();
      ctx.strokeStyle = '#5d6070'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(2, -2); ctx.lineTo(10, 6); ctx.lineTo(6, 14); ctx.moveTo(-12, 6); ctx.lineTo(-4, 10); ctx.stroke();
      ctx.restore();
    },
  },

  // Kokos-Küste: große Krabbe mit zwei Kokosnuss-Panzern. Jeder Treffer schlägt eine ab, der dritte besiegt sie.
  kokoskrabbe: {
    info: {
      name: 'Kokos-Krabbe',
      faehigkeit: 'Trägt zwei Kokosnüsse als Panzer: eine Schale auf dem Rücken und einen Helm. Kommt sie an eine Zinne, duckt sie sich kurz und hüpft drüber.',
      angriff: 'Krabbelt seitwärts auf dich zu und zwickt mit den Scheren.',
      schwachstelle: 'Die dicke Schale auf dem Rücken hält Schwert und Pfeil ab – die knackst du nur, wenn du draufspringst. Danach helfen auch Schwert und Pfeil: der Helm, dann ist sie besiegt.',
    },
    groesse: [56, 44], stampfbar: true, punkte: 400, panzer: 2,
    // Erste Panzerstufe: nur Draufspringen hilft
    gepanzert: (g) => (g.panzer ?? 2) >= 2,
    bewege(g, welt, dt, spiel) {
      g.wackel = Math.max(0, (g.wackel ?? 0) - dt);
      if (g.huepft) {
        // In der Luft über die Zinne
        g.vx = 240 * g.blick;
        const r = fallen(g, welt, dt);
        if (r.boden) g.huepft = false;
        return;
      }
      if (g.amBoden && g.wackel <= 0 && zinneVorn(g, welt)) {
        // Vor einer Zinne: 1 Sekunde Anlauf nehmen (ducken), dann drüberhüpfen
        g.lade = (g.lade ?? 0) + dt;
        g.vx = 0; fallen(g, welt, dt);
        if (g.lade >= 1) { g.lade = 0; g.huepft = true; g.vy = -820; g.amBoden = false; }
        return;
      }
      g.lade = 0;
      const nah = Math.abs(spiel.held.x - g.x) < 7 * T;
      if (nah && g.amBoden && g.wackel <= 0) g.blick = spiel.held.x + 15 > g.x + g.w / 2 ? 1 : -1;
      const tempo = g.wackel > 0 ? 0 : nah ? (g.panzer === 0 ? 150 : 95) : 50;
      // Eine Stufe von nur einem Feld (z. B. von einer Zinne herunter) ist kein Abgrund
      const fx = Math.floor((g.blick > 0 ? g.x + g.w + 3 : g.x - 3) / T), fy = Math.floor((g.y + g.h + 2) / T);
      const stufe = !istFest(feld(welt, fx, fy)) && istFest(feld(welt, fx, fy + 1));
      laufen(g, welt, dt, tempo, !stufe);
    },
    gestampft: () => 'panzer',
    zeichne(ctx, g, zeit) {
      if (g.wackel > 0) ctx.translate(Math.sin(zeit * 60) * 3, 0);
      if (g.lade > 0) {
        // Ducken und zittern vor dem Sprung
        const d = Math.min(1, g.lade);
        ctx.translate(Math.sin(zeit * 50) * d * 1.5, 0); ctx.scale(1 + d * 0.12, 1 - d * 0.2);
      } else if (g.huepft) ctx.scale(0.92, 1.1);
      krabbeBild(ctx, zeit, { panzer: g.panzer ?? 2, lauf: g.lauf, wut: g.panzer === 0 });
    },
  },

  biene: {
    info: {
      name: 'Brummbiene',
      faehigkeit: 'Fliegt in Wellen hin und her – Wände sind ihr egal.',
      angriff: 'Stupst dich mit dem Stachel.',
      schwachstelle: 'Draufspringen oder Pfeil.',
    },
    groesse: [36, 30], stampfbar: true, punkte: 150, fliegt: true,
    bewege(g, welt, dt) {
      g.heimX ??= g.x; g.heimY ??= g.y - 20;
      g.t = (g.t ?? 0) + dt;
      const altX = g.x;
      g.x = g.heimX + Math.sin(g.t * 0.7) * 150;
      g.y = g.heimY + Math.sin(g.t * 2.8) * 42;
      g.blick = g.x >= altX ? 1 : -1;
    },
    zeichne(ctx, g, zeit) {
      const flap = Math.sin(zeit * 40);
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.strokeStyle = 'rgba(43,35,56,.6)'; ctx.lineWidth = 2;
      for (const dx of [-6, 4]) {
        ctx.beginPath(); ctx.ellipse(dx, -30 - flap * 3, 8, 12 + flap * 3, -0.4, 0, 7); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-20, -15); ctx.lineTo(-28, -13); ctx.lineTo(-20, -11); ctx.closePath(); fuelle(ctx, UMRISS, false);
      ctx.save();
      ctx.beginPath(); ctx.ellipse(0, -14, 19, 13, 0, 0, Math.PI * 2);
      fuelle(ctx, '#ffcf2e');
      ctx.clip();
      ctx.fillStyle = UMRISS;
      for (const x of [-12, -2]) ctx.fillRect(x, -30, 6, 34);
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(0, -14, 19, 13, 0, 0, Math.PI * 2);
      ctx.lineWidth = 3; ctx.strokeStyle = UMRISS; ctx.stroke();
      auge(ctx, 11, -17, 4, 5, 1, 0);
      boeseBrauen(ctx, 11, -23, 8);
      glied(ctx, 12, -26, 16, -34, 2, UMRISS);
      kreis(ctx, 16, -35, 2.5, UMRISS, false);
    },
  },

  eichhorn: {
    info: {
      name: 'Eichel-Eddi',
      faehigkeit: 'Sitzt gern weit oben und zielt erstaunlich gut.',
      angriff: 'Wirft Eicheln im hohen Bogen.',
      schwachstelle: 'Eicheln mit dem Schild nach oben abwehren. Draufspringen, Schwert oder Pfeil.',
    },
    groesse: [34, 40], stampfbar: true, punkte: 200,
    bewege(g, welt, dt, spiel) {
      fallen(g, welt, dt);
      g.vx = 0;
      const h = spiel.held;
      const dx = h.x + h.w / 2 - (g.x + g.w / 2);
      g.blick = dx > 0 ? 1 : -1;
      g.uhr = (g.uhr ?? 1.2) - dt;
      g.wurf = Math.max(0, (g.wurf ?? 0) - dt);
      if (g.uhr <= 0 && Math.abs(dx) < 560 && !h.tot) {
        g.uhr = 2.1; g.wurf = 0.3;
        const flug = 1.05, schwer = 1400;
        const zx = h.x + h.w / 2 + h.vx * 0.4, zy = h.y + 20;
        const sx = g.x + g.w / 2 + g.blick * 10, sy = g.y + 4;
        spiel.geschosse.push({
          art: 'eichel', x: sx, y: sy, r: 9, schwer,
          vx: (zx - sx) / flug, vy: (zy - sy - 0.5 * schwer * flug * flug) / flug, leben: 4,
        });
        spiel.klang('wurf', g);
      }
    },
    zeichne(ctx, g, zeit) {
      bodenSchatten(ctx, 0, 0, 34);
      const wedel = Math.sin(zeit * 3) * 0.12;
      ctx.save(); ctx.translate(-10, -10); ctx.rotate(wedel);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-30, -4, -26, -46, -6, -44); ctx.bezierCurveTo(6, -42, 4, -30, -6, -28); ctx.bezierCurveTo(-14, -22, -8, -8, 6, -2); ctx.closePath();
      fuelle(ctx, '#e0832f');
      ctx.fillStyle = '#f5b46a'; ctx.beginPath(); ctx.ellipse(-12, -30, 5, 9, 0.3, 0, 7); ctx.fill();
      ctx.restore();
      ellipse(ctx, 0, -14, 13, 15, '#e8913a');
      ellipse(ctx, 4, -11, 7, 9, '#fbe3c2', false);
      kreis(ctx, 6, -31, 11, '#e8913a');
      ctx.beginPath(); ctx.moveTo(-2, -38); ctx.lineTo(-1, -50); ctx.lineTo(6, -40); ctx.closePath(); fuelle(ctx, '#e8913a');
      auge(ctx, 10, -33, 3.6, 4.2, 1, 0);
      boeseBrauen(ctx, 10, -38, 7);
      kreis(ctx, 17, -29, 2.5, UMRISS, false);
      ellipse(ctx, 2, -2, 7, 3.5, '#d97b2a');
      // Eichel in der Pfote
      const w = g.wurf > 0 ? -14 : 0;
      ctx.save(); ctx.translate(12, -18 + w);
      ellipse(ctx, 0, 2, 5, 6, '#b8742f'); rundesRechteck(ctx, -6, -6, 12, 6, 3); fuelle(ctx, '#6b4220', true, 2);
      ctx.restore();
    },
  },

  igel: {
    info: {
      name: 'Stachel-Igel',
      faehigkeit: 'Stacheln auf dem ganzen Rücken. Dreht an Kanten um.',
      angriff: 'Draufspringen tut weh!',
      schwachstelle: 'Nur Schwert oder Pfeil. Ohne Ausrüstung: drüberspringen.',
    },
    groesse: [42, 30], stampfbar: false, punkte: 200,
    bewege(g, welt, dt) { laufen(g, welt, dt, 50, true); },
    zeichne(ctx, g, zeit) {
      bodenSchatten(ctx, 0, 0, 42);
      for (const [x, v] of [[-10, 0], [8, 3]]) beinchen(ctx, x, 0, g.lauf, v);
      ctx.beginPath();
      const zacken = 11;
      for (let i = 0; i <= zacken; i++) {
        const a = Math.PI + (i / zacken) * Math.PI * 0.95;
        const r = i % 2 ? 19 : 28;
        ctx.lineTo(-3 + Math.cos(a) * r, -6 + Math.sin(a) * r * 0.95);
      }
      ctx.lineTo(10, -6); ctx.closePath();
      fuelle(ctx, '#6b4a33');
      ellipse(ctx, -4, -14, 15, 9, '#8a6448', false);
      ctx.beginPath(); ctx.moveTo(4, -22); ctx.quadraticCurveTo(26, -18, 26, -8); ctx.quadraticCurveTo(14, -2, 2, -5); ctx.closePath();
      fuelle(ctx, '#f0c99a');
      kreis(ctx, 26, -9, 3.5, UMRISS, false);
      auge(ctx, 14, -14, 3, 3.8, 1, 0);
    },
  },

  ritter: {
    info: {
      name: 'Ritterkäfer',
      faehigkeit: 'Hält ein dickes Holzschild nach vorne.',
      angriff: 'Rempelt dich an.',
      schwachstelle: 'Pfeile und Schwert prallen vorne ab: Draufspringen oder von hinten treffen!',
    },
    groesse: [42, 34], stampfbar: true, punkte: 300, schildVorn: true,
    bewege(g, welt, dt) { laufen(g, welt, dt, 55, true); },
    zeichne(ctx, g, zeit) {
      bodenSchatten(ctx, 0, 0, 42);
      for (const [x, v] of [[-10, 0], [0, 2], [8, 4]]) beinchen(ctx, x, 0, g.lauf, v);
      ctx.beginPath(); ctx.ellipse(-2, -15, 21, 16, 0, Math.PI, 0); ctx.lineTo(19, -6); ctx.quadraticCurveTo(0, -2, -23, -6); ctx.closePath();
      fuelle(ctx, '#2f9e8a');
      ctx.fillStyle = '#ffffff55'; ctx.beginPath(); ctx.ellipse(-10, -24, 7, 3, -0.4, 0, 7); ctx.fill();
      kreis(ctx, 16, -14, 9, '#1f5e54');
      // Helm
      ctx.beginPath(); ctx.arc(16, -16, 10, Math.PI, 0); ctx.closePath(); fuelle(ctx, '#c9d3df');
      auge(ctx, 19, -12, 3, 3.6, 1, 0);
      // Schild vorne
      ctx.save(); ctx.translate(27, -14);
      rundesRechteck(ctx, -6, -17, 12, 32, 6); fuelle(ctx, '#b07a4a');
      ctx.strokeStyle = '#7d4b2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 12); ctx.stroke();
      kreis(ctx, 0, -1, 3.5, '#c9d3df', true);
      ctx.restore();
    },
  },
  // ---------------- ab Level 2 ----------------
  schnecke: {
    info: {
      name: 'Schnirkel-Schnecke',
      faehigkeit: 'Kriecht langsam. Bei Gefahr verschwindet sie in ihrem harten Haus.',
      angriff: 'Rempelt dich an.',
      schwachstelle: 'Einmal draufspringen: Sie versteckt sich (Schwert und Pfeil prallen dann ab). Gleich nochmal draufspringen – weg ist sie!',
    },
    groesse: [44, 34], stampfbar: true, punkte: 250,
    bewege(g, welt, dt) {
      if (g.versteckt > 0) { g.versteckt -= dt; g.vx = 0; fallen(g, welt, dt); return; }
      laufen(g, welt, dt, 32, true);
    },
    gestampft(g, spiel) {
      if (g.versteckt > 0) return 'fliegt';
      g.versteckt = 3.2;
      spiel.klang('abprall');
      return 'gerettet';
    },
    gepanzert: (g) => g.versteckt > 0,
    harmlos: (g) => g.versteckt > 0,
    zeichne(ctx, g, zeit) {
      bodenSchatten(ctx, 0, 0, 44);
      const drin = g.versteckt > 0;
      if (!drin) {
        // Schneckenkörper mit Fühlern
        const welle = Math.sin(g.lauf * 6) * 2;
        ctx.beginPath(); ctx.moveTo(-22, 0); ctx.quadraticCurveTo(-24, -10, -10, -10); ctx.lineTo(16, -10 + welle);
        ctx.quadraticCurveTo(26, -12, 24, -26); ctx.quadraticCurveTo(28, -2, 22, 0); ctx.closePath();
        fuelle(ctx, '#cfe07a');
        glied(ctx, 20, -24, 18, -38, 2.5, UMRISS); glied(ctx, 24, -24, 28, -37, 2.5, UMRISS);
        auge(ctx, 18, -39, 3.4, 3.8, 1, 0); auge(ctx, 28, -38, 3.4, 3.8, 1, 0);
        ctx.strokeStyle = UMRISS; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(22, -18, 3, 0.2, Math.PI - 0.2); ctx.stroke();
      }
      // Haus mit Spirale
      const wackel = drin ? Math.sin(zeit * 20) * (g.versteckt > 2.8 ? 0.12 : 0) : 0;
      ctx.save(); ctx.translate(-4, -18); ctx.rotate(wackel);
      kreis(ctx, 0, 0, 17, '#e0832f');
      ctx.strokeStyle = '#8a4a1c'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.3) ctx.lineTo(Math.cos(a) * a * 1.15, Math.sin(a) * a * 1.15);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(-6, -9, 5, 3, -0.6, 0, 7); ctx.fill();
      if (drin && Math.sin(zeit * 3) > 0.6) auge(ctx, 12, 8, 2.6, 3, 1, 0);   // linst heraus
      ctx.restore();
    },
  },

  // ---------------- ab Level 3 (Wald) ----------------
  pilzling: {
    info: {
      name: 'Pilzling',
      faehigkeit: 'Stapft durch den Wald – auch über jede Kante.',
      angriff: 'Rempelt dich an.',
      schwachstelle: 'Draufspringen teilt ihn in zwei flinke Pilzchen! Schwert oder Pfeil erledigen ihn ganz.',
    },
    groesse: [40, 42], stampfbar: true, punkte: 150,
    bewege(g, welt, dt) { laufen(g, welt, dt, 55, false); },
    gestampft(g, spiel) {
      for (const r of [-1, 1]) spiel.neuerGegner('pilzchen', g.x + g.w / 2 + r * 12, g.y + g.h, { blick: r, vx: r * 160, vy: -420 });
      return 'platt';
    },
    zeichne(ctx, g, zeit) {
      bodenSchatten(ctx, 0, 0, 38);
      for (const [x, v] of [[-8, 0], [8, 3]]) beinchen(ctx, x, 0, g.lauf, v);
      rundesRechteck(ctx, -11, -24, 22, 20, 7); fuelle(ctx, '#f6ecd6');
      auge(ctx, 0, -15, 3, 3.6, 1, 0); auge(ctx, 7, -15, 3, 3.6, 1, 0);
      boeseBrauen(ctx, 4, -21, 12);
      ctx.beginPath(); ctx.moveTo(-22, -22); ctx.quadraticCurveTo(-22, -44, 0, -44); ctx.quadraticCurveTo(22, -44, 22, -22);
      ctx.quadraticCurveTo(0, -18, -22, -22); ctx.closePath();
      fuelle(ctx, '#8a4fc8');
      ctx.fillStyle = '#e9d8ff';
      for (const [px, py, r] of [[-11, -32, 4], [4, -38, 4.5], [13, -28, 3]]) { ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); }
    },
  },

  pilzchen: {
    info: {
      name: 'Pilzchen',
      faehigkeit: 'Klein und flink. Entsteht, wenn man auf einen Pilzling springt.',
      angriff: 'Rempelt dich an.',
      schwachstelle: 'Draufspringen, Schwert oder Pfeil.',
    },
    groesse: [26, 24], stampfbar: true, punkte: 50,
    bewege(g, welt, dt) {
      if (!g.amBoden && g.vy < 0) { fallen(g, welt, dt); return; }
      laufen(g, welt, dt, 115, false);
    },
    zeichne(ctx, g, zeit) {
      ctx.save(); ctx.scale(0.62, 0.62);
      GEGNER.pilzling.zeichne(ctx, g, zeit);
      ctx.restore();
    },
  },

  kraehe: {
    info: {
      name: 'Kra-Krähe',
      faehigkeit: 'Kreist hoch oben und wartet, bis du genau unter ihr bist.',
      angriff: 'Lässt Tannenzapfen auf dich fallen.',
      schwachstelle: 'Schild nach oben hält Zapfen ab. Pfeil oder Draufspringen.',
    },
    groesse: [46, 30], stampfbar: true, punkte: 250, fliegt: true,
    bewege(g, welt, dt, spiel) {
      g.heimX ??= g.x; g.heimY ??= g.y;
      g.t = (g.t ?? Math.random() * 6) + dt;
      g.uhr = Math.max(0, (g.uhr ?? 1) - dt);
      const altX = g.x;
      g.x = g.heimX + Math.sin(g.t * 0.55) * 230;
      g.y = g.heimY + Math.sin(g.t * 1.7) * 14;
      g.blick = g.x >= altX ? 1 : -1;
      const h = spiel.held;
      const dx = h.x + h.w / 2 - (g.x + g.w / 2);
      if (g.uhr <= 0 && Math.abs(dx) < 34 && h.y > g.y + 40 && !h.tot) {
        g.uhr = 1.8;
        spiel.geschosse.push({ art: 'zapfen', x: g.x + g.w / 2, y: g.y + g.h, r: 10, schwer: 1500, vx: (g.x - altX) / dt * 0.3, vy: 60, leben: 3 });
        spiel.klang('kraechz', g);
      }
    },
    zeichne(ctx, g, zeit) {
      const flap = Math.sin(zeit * 12 + (g.t ?? 0));
      // hinterer Flügel
      ctx.beginPath(); ctx.moveTo(-4, -16); ctx.quadraticCurveTo(-14, -30 - flap * 16, -30, -22 - flap * 18); ctx.quadraticCurveTo(-16, -14, -4, -12); ctx.closePath();
      fuelle(ctx, '#2e2a3d');
      // Körper
      ellipse(ctx, 0, -14, 20, 12, '#3b3550');
      ctx.beginPath(); ctx.moveTo(-18, -16); ctx.lineTo(-30, -22); ctx.lineTo(-30, -8); ctx.closePath(); fuelle(ctx, '#2e2a3d');
      kreis(ctx, 16, -22, 10, '#3b3550');
      ctx.beginPath(); ctx.moveTo(24, -25); ctx.lineTo(38, -21); ctx.lineTo(24, -17); ctx.closePath(); fuelle(ctx, '#f2b234');
      auge(ctx, 18, -24, 3.4, 4, 1, 0);
      boeseBrauen(ctx, 18, -29, 8);
      // vorderer Flügel
      ctx.beginPath(); ctx.moveTo(2, -16); ctx.quadraticCurveTo(-4, -36 - flap * 18, -20, -32 - flap * 20); ctx.quadraticCurveTo(-8, -14, 4, -10); ctx.closePath();
      fuelle(ctx, '#4a4366');
      glied(ctx, -2, -3, -4, 2, 2.5, '#f2b234'); glied(ctx, 4, -3, 4, 2, 2.5, '#f2b234');
    },
  },
  // ---------------- ab Level 5 (Höhle) ----------------
  fledermaus: {
    info: {
      name: 'Flatter-Fledermaus',
      faehigkeit: 'Hängt kopfüber an der Höhlendecke und schläft – bis du drunter durchläufst.',
      angriff: 'Stürzt sich im Bogen auf dich und flattert dann wieder hoch.',
      schwachstelle: 'Draufspringen, Schwert oder Pfeil. Tipp: Kurz warten, bis sie wieder oben hängt.',
    },
    groesse: [40, 30], stampfbar: true, punkte: 200, fliegt: true,
    bewege(g, welt, dt, spiel) {
      if (g.heimY === undefined) { g.heimX = g.x; g.heimY = Math.floor(g.y / T) * T; g.y = g.heimY; g.zustand = 'haengt'; g.uhr = 0; }
      g.uhr -= dt;
      const h = spiel.held;
      const dx = h.x + h.w / 2 - (g.x + g.w / 2), dy = h.y - g.y;
      if (g.zustand === 'haengt') {
        g.vx = 0;
        if (g.uhr <= 0 && Math.abs(dx) < 230 && dy > 40 && dy < 360 && !h.tot) {
          g.zustand = 'sturz'; g.uhr = 1.1; g.blick = Math.sign(dx) || 1;
          g.zielX = h.x + h.w / 2; g.zielY = h.y + 20; g.startX = g.x; g.startY = g.y; g.t = 0;
          spiel.klang('quiek', g);
        }
      } else if (g.zustand === 'sturz') {
        // Bogenflug durch den Punkt, wo der Held war, und darüber hinaus
        g.t += dt / 1.1;
        const t = Math.min(1, g.t);
        const zx = g.zielX - g.w / 2 + g.blick * 160;
        g.x = g.startX + (zx - g.startX) * t;
        g.y = g.startY + (g.zielY - g.startY) * Math.sin(t * Math.PI) - g.h / 2 * Math.sin(t * Math.PI);
        if (t >= 1) { g.zustand = 'zurueck'; }
      } else {
        const zx = g.heimX - g.x, zy = g.heimY - g.y, d = Math.hypot(zx, zy);
        if (d < 4) { g.x = g.heimX; g.y = g.heimY; g.zustand = 'haengt'; g.uhr = 1.6; }
        else { g.x += (zx / d) * 220 * dt; g.y += (zy / d) * 220 * dt; g.blick = Math.sign(zx) || g.blick; }
      }
    },
    zeichne(ctx, g, zeit) {
      if (g.zustand === 'haengt' || g.zustand === undefined) {
        // kopfüber, Flügel eingewickelt
        ctx.save(); ctx.translate(0, -30);
        glied(ctx, -4, 0, -4, 4, 2.5, UMRISS); glied(ctx, 4, 0, 4, 4, 2.5, UMRISS);
        ellipse(ctx, 0, 16, 13, 14, '#6a4f8a');
        ctx.beginPath(); ctx.moveTo(-13, 12); ctx.quadraticCurveTo(0, 34, 13, 12); fuelle(ctx, '#57406f', true, 2.5);
        kreis(ctx, 0, 30, 9, '#7d62a0');
        ctx.strokeStyle = UMRISS; ctx.lineWidth = 2;
        for (const ax of [-4, 4]) { ctx.beginPath(); ctx.arc(ax, 30, 2.4, Math.PI, 0); ctx.stroke(); }   // schläft
        ctx.restore();
        if (Math.sin(zeit * 1.5 + g.lauf) > 0.4) {
          ctx.font = '700 14px Fredoka, ui-rounded, system-ui, sans-serif'; ctx.fillStyle = '#d9d3e0'; ctx.textAlign = 'center';
          ctx.fillText('z', 16, -2 - ((zeit * 10) % 10));
        }
        return;
      }
      const flap = Math.sin(zeit * 22);
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 6, -16);
        ctx.quadraticCurveTo(s * 20, -34 - flap * 12, s * 30, -22 - flap * 14);
        ctx.quadraticCurveTo(s * 24, -16, s * 26, -10); ctx.quadraticCurveTo(s * 16, -14, s * 6, -8); ctx.closePath();
        fuelle(ctx, '#57406f', true, 2.5);
      }
      ellipse(ctx, 0, -14, 12, 11, '#6a4f8a');
      ctx.beginPath(); ctx.moveTo(-8, -22); ctx.lineTo(-10, -32); ctx.lineTo(-2, -24); ctx.closePath(); fuelle(ctx, '#6a4f8a', true, 2);
      ctx.beginPath(); ctx.moveTo(8, -22); ctx.lineTo(10, -32); ctx.lineTo(2, -24); ctx.closePath(); fuelle(ctx, '#6a4f8a', true, 2);
      auge(ctx, -4, -16, 3, 3.6, 1, 0.3); auge(ctx, 5, -16, 3, 3.6, 1, 0.3);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-3, -9); ctx.lineTo(-1, -5); ctx.lineTo(1, -9); ctx.fill();
    },
  },
};

// ============================================================
//  ENDGEGNER: Baron von Buddel (Maulwurf)
// ============================================================

export const BOSS_INFOS = {};
BOSS_INFOS.maulwurf = {
  name: 'Baron von Buddel',
  faehigkeit: 'Gräbt sich unter der Wiese durch und taucht plötzlich auf.',
  angriff: 'Wirft Erdklumpen im hohen Bogen.',
  schwachstelle: 'Wenn ihm schwindelig ist: auf den Kopf springen! Schild nach oben hält Erdklumpen ab.',
};

function neuerMaulwurf(b) {
  return {
    art: 'maulwurf', x: b.x - 35, y: b.y - 70, w: 70, h: 70, bodenY: b.y,
    leben: 3, max: 3, zustand: 'schlaeft', uhr: 0, hoehe: 1, ziel: b.x, wuerfe: 0,
    blick: -1, schutz: 0, tot: false, todZeit: 0, lauf: 0,
  };
}

/** Ist der Maulwurf gerade über der Erde und damit treffbar? */
const maulwurfOben = (b) => !b.tot && ['auftauchen', 'werfen', 'schwindelig'].includes(b.zustand) && b.hoehe > 0.5;

function bewegeMaulwurf(b, dt, spiel) {
  const h = spiel.held;
  b.uhr -= dt;
  b.schutz = Math.max(0, b.schutz - dt);
  b.lauf += dt;
  if (b.tot) { b.todZeit += dt; b.vy = (b.vy ?? -600) + 1800 * dt; b.y += b.vy * dt; return; }
  const wut = b.leben === 1;
  switch (b.zustand) {
    case 'schlaeft': b.hoehe = 1; break;
    case 'start':
      if (b.uhr <= 0) { b.zustand = 'abtauchen'; b.uhr = 0.5; }
      break;
    case 'abtauchen':
      b.hoehe = Math.max(0, b.uhr / 0.5);
      if (b.uhr <= 0) {
        b.zustand = 'graben'; b.uhr = wut ? 1.0 : 1.4;
        // taucht mit etwas Abstand neben dem Helden auf (nie direkt unter ihm)
        const seite = Math.random() < 0.5 ? -1 : 1;
        const von = spiel.welt.arena.von + 90, bis = spiel.welt.arena.bis - 130;
        let ziel = h.x + h.w / 2 + seite * (170 + Math.random() * 110);
        if (ziel < von || ziel > bis) ziel = h.x + h.w / 2 - seite * (170 + Math.random() * 110);
        b.ziel = Math.max(von, Math.min(bis, ziel));
      }
      break;
    case 'graben': {
      b.hoehe = 0;
      const mitte = b.x + b.w / 2;
      const schritt = (wut ? 380 : 260) * dt;
      b.x += Math.sign(b.ziel - mitte) * Math.min(Math.abs(b.ziel - mitte), schritt);
      if (Math.random() < dt * 20) spiel.staub(b.x + b.w / 2, b.bodenY, 1, '#8a5a35');
      if (b.uhr <= 0) { b.zustand = 'auftauchen'; b.uhr = 0.45; spiel.klang('buddel'); }
      break;
    }
    case 'auftauchen':
      b.hoehe = 1 - Math.max(0, b.uhr / 0.45);
      b.blick = h.x + h.w / 2 > b.x + b.w / 2 ? 1 : -1;
      if (b.uhr <= 0) { b.zustand = 'werfen'; b.uhr = 0.5; b.wuerfe = wut ? 5 : 3; spiel.staub(b.x + b.w / 2, b.bodenY, 10, '#8a5a35'); }
      break;
    case 'werfen':
      b.hoehe = 1;
      b.blick = h.x + h.w / 2 > b.x + b.w / 2 ? 1 : -1;
      if (b.uhr <= 0) {
        if (b.wuerfe > 0) {
          b.wuerfe--; b.uhr = wut ? 0.38 : 0.5;
          const flug = 0.95 + Math.random() * 0.3, schwer = 1500;
          const zx = h.x + h.w / 2 + (Math.random() - 0.5) * 160;
          const sx = b.x + b.w / 2, sy = b.y + 10;
          spiel.geschosse.push({ art: 'erde', x: sx, y: sy, r: 12, schwer, vx: (zx - sx) / flug, vy: (h.y - sy - 0.5 * schwer * flug * flug) / flug, leben: 4 });
          spiel.klang('wurf');
        } else { b.zustand = 'schwindelig'; b.uhr = wut ? 1.1 : 1.6; }
      }
      break;
    case 'schwindelig':
      b.hoehe = 1;
      if (b.uhr <= 0) { b.zustand = 'abtauchen'; b.uhr = 0.5; }
      break;
  }
  b.y = b.bodenY - b.h * Math.max(0.0, b.hoehe);
}

function maulwurfGetroffen(b, spiel) {
  if (b.schutz > 0 || !maulwurfOben(b)) return false;
  b.leben--;
  b.schutz = 0.9;
  spiel.klang('bosstreffer');
  if (b.leben <= 0) { b.tot = true; b.vy = -700; spiel.bossBesiegt(); }
  else { b.zustand = 'abtauchen'; b.uhr = 0.35; }
  return true;
}

function zeichneMaulwurf(ctx, b, zeit) {
  const mx = b.x + b.w / 2;
  // Erdhügel
  if (!b.tot) {
    ctx.beginPath();
    ctx.moveTo(mx - 52, b.bodenY + 2);
    ctx.quadraticCurveTo(mx, b.bodenY - 34 - (b.zustand === 'graben' ? Math.sin(zeit * 20) * 3 : 0), mx + 52, b.bodenY + 2);
    ctx.closePath();
    fuelle(ctx, '#8a5a35');
    ctx.fillStyle = '#a8734a';
    for (const [x, y] of [[-20, -10], [8, -18], [24, -6]]) { ctx.beginPath(); ctx.arc(mx + x, b.bodenY + y, 4, 0, 7); ctx.fill(); }
  }
  if (b.hoehe <= 0.02 && !b.tot) return;
  if (b.schutz > 0 && Math.floor(b.schutz * 16) % 2 === 0) return;
  ctx.save();
  // nur der Teil über der Erde ist sichtbar
  if (!b.tot) { ctx.beginPath(); ctx.rect(b.x - 80, b.y - 120, b.w + 160, b.bodenY - b.y + 120 - 6); ctx.clip(); }
  ctx.translate(mx, b.y + b.h);
  if (b.tot) ctx.rotate(b.todZeit * 6);
  ctx.scale(b.blick, 1);
  const wipp = b.zustand === 'schwindelig' ? Math.sin(zeit * 8) * 0.12 : 0;
  ctx.rotate(wipp);
  // Körper
  ctx.beginPath(); ctx.ellipse(0, -34, 34, 36, 0, 0, Math.PI * 2); fuelle(ctx, '#4a3b4f');
  ellipse(ctx, 6, -26, 20, 22, '#6b5a70', false);
  // Grabschaufeln (Hände)
  const wurf = b.zustand === 'werfen' && b.uhr > 0.25 ? -16 : 0;
  ellipse(ctx, 28, -22 + wurf, 11, 8, '#ffb3c1', true, -0.5);
  ellipse(ctx, -26, -18, 10, 7, '#ffb3c1', true, 0.5);
  // Nase
  ellipse(ctx, 32, -44, 10, 8, '#ff7f9c');
  ctx.fillStyle = '#fff8'; ctx.beginPath(); ctx.ellipse(30, -47, 3, 2, 0, 0, 7); ctx.fill();
  // Augen + Monokel
  if (b.zustand === 'schwindelig' || b.tot) {
    ctx.strokeStyle = UMRISS; ctx.lineWidth = 2.5;
    for (const ax of [8, 20]) { ctx.beginPath(); ctx.arc(ax, -52, 4, 0, Math.PI * 1.7); ctx.stroke(); }
  } else {
    kreis(ctx, 8, -52, 3, UMRISS, false); kreis(ctx, 20, -52, 3, UMRISS, false);
  }
  ctx.strokeStyle = '#ffc928'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(20, -52, 7, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(26, -48); ctx.quadraticCurveTo(30, -36, 24, -28); ctx.stroke();
  // Schnurrbart
  ctx.strokeStyle = UMRISS; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(26, -38); ctx.quadraticCurveTo(18, -34, 10, -40); ctx.moveTo(30, -36); ctx.quadraticCurveTo(26, -28, 16, -30); ctx.stroke();
  // Zylinder
  ctx.save(); ctx.translate(-2, -68); ctx.rotate(-0.15);
  rundesRechteck(ctx, -22, -4, 44, 8, 3); fuelle(ctx, '#2b2338');
  rundesRechteck(ctx, -14, -34, 28, 32, 4); fuelle(ctx, '#2b2338');
  ctx.fillStyle = '#e8463b'; ctx.fillRect(-13, -10, 26, 6);
  ctx.restore();
  ctx.restore();
  // Schwindel-Sterne
  if (b.zustand === 'schwindelig' && !b.tot) {
    for (let i = 0; i < 3; i++) {
      const a = zeit * 4 + (i * Math.PI * 2) / 3;
      stern(ctx, mx + Math.cos(a) * 30, b.y - 14 + Math.sin(a) * 8, 7, '#ffd23f');
    }
  }
}

// ============================================================
//  ENDGEGNER 2: Sir Uhu Eisenfeder (Wald) – gegen Pfeile und Schwert
//  gepanzert, nur Draufspringen hilft.
// ============================================================

BOSS_INFOS.eule = {
  name: 'Sir Uhu Eisenfeder',
  faehigkeit: 'Thront hoch oben im Baum. Seine Federn sind aus Eisen.',
  angriff: 'Wirft spitze Federn und stürzt sich im Sturzflug auf dich.',
  schwachstelle: 'Pfeile und Schwert prallen ab! Nach dem Sturzflug steckt er kurz mit dem Schnabel im Boden – dann auf den Kopf springen. Schild nach oben hält Federn ab.',
};

function neueEule(b) {
  return {
    art: 'eule', x: b.x - 38, y: b.y - 6 * T - 66, w: 76, h: 66, bodenY: b.y, sitzY: b.y - 6 * T,
    leben: 3, max: 3, zustand: 'schlaeft', uhr: 0, ziel: { x: b.x, y: b.y }, wuerfe: 0,
    blick: -1, schutz: 0, tot: false, todZeit: 0, lauf: 0,
  };
}

const euleOben = (b) => !b.tot && b.zustand === 'steckt';

function bewegeEule(b, dt, spiel) {
  const h = spiel.held;
  b.uhr -= dt;
  b.schutz = Math.max(0, b.schutz - dt);
  b.lauf += dt;
  if (b.tot) { b.todZeit += dt; b.vy = (b.vy ?? -600) + 1800 * dt; b.y += b.vy * dt; return; }
  const wut = b.leben === 1;
  const hx = h.x + h.w / 2;
  const mitte = () => b.x + b.w / 2;
  const fliegeZu = (zx, zy, tempo) => {
    const dx = zx - mitte(), dy = zy - (b.y + b.h);
    const d = Math.hypot(dx, dy);
    if (d < tempo * dt) { b.x += dx; b.y += dy; return true; }
    b.x += (dx / d) * tempo * dt; b.y += (dy / d) * tempo * dt;
    if (Math.abs(dx) > 4) b.blick = Math.sign(dx);
    return false;
  };
  switch (b.zustand) {
    case 'schlaeft': break;
    case 'start':
      b.blick = hx > mitte() ? 1 : -1;
      if (b.uhr <= 0) { b.zustand = 'sitzen'; b.uhr = 0.6; b.wuerfe = wut ? 4 : 3; }
      break;
    case 'sitzen':
      b.blick = hx > mitte() ? 1 : -1;
      if (b.uhr <= 0) {
        if (b.wuerfe > 0) {
          b.wuerfe--; b.uhr = wut ? 0.45 : 0.6;
          const sx = mitte() + b.blick * 20, sy = b.y + 40;
          const flug = 0.8, schwer = 900;
          const zx = hx + (Math.random() - 0.5) * 120, zy = h.y + 10;
          spiel.geschosse.push({ art: 'feder', x: sx, y: sy, r: 10, schwer, vx: (zx - sx) / flug, vy: (zy - sy - 0.5 * schwer * flug * flug) / flug, leben: 3 });
          spiel.klang('wurf');
        } else {
          b.zustand = 'zielen'; b.uhr = wut ? 0.45 : 0.7;
          b.ziel = { x: Math.max(spiel.welt.arena.von + 80, Math.min(spiel.welt.arena.bis - 80, hx)), y: b.bodenY };
          spiel.klang('kraechz');
        }
      }
      break;
    case 'zielen':
      b.blick = b.ziel.x > mitte() ? 1 : -1;
      if (b.uhr <= 0) b.zustand = 'sturz';
      break;
    case 'sturz':
      if (fliegeZu(b.ziel.x, b.ziel.y, wut ? 900 : 700)) {
        b.zustand = 'steckt'; b.uhr = wut ? 1.4 : 2.0;
        spiel.staub(mitte(), b.bodenY, 12, '#8a6a45');
        spiel.klang('stampf');
      }
      break;
    case 'steckt':
      if (b.uhr <= 0) {
        b.zustand = 'aufsteigen';
        const von = spiel.welt.arena.von + 120, bis = spiel.welt.arena.bis - 120;
        b.ziel = { x: von + Math.random() * (bis - von), y: b.sitzY };
      }
      break;
    case 'aufsteigen':
      if (fliegeZu(b.ziel.x, b.ziel.y, 420)) { b.zustand = 'sitzen'; b.uhr = 0.8; b.wuerfe = wut ? 4 : 3; }
      break;
  }
}

function euleGetroffen(b, spiel, art) {
  if (b.tot || b.schutz > 0) return false;
  if (art !== 'stampf' || !euleOben(b)) { b.schutz = 0.15; spiel.klang('abprall'); return false; }
  b.leben--;
  b.schutz = 0.9;
  spiel.klang('bosstreffer');
  if (b.leben <= 0) { b.tot = true; b.vy = -700; spiel.bossBesiegt(); }
  else {
    b.zustand = 'aufsteigen';
    b.ziel = { x: b.x + b.w / 2 + (b.x > (spiel.welt.arena.von + spiel.welt.arena.bis) / 2 ? -260 : 260), y: b.sitzY };
  }
  return true;
}

function zeichneEule(ctx, b, zeit) {
  const mx = b.x + b.w / 2;
  if (b.schutz > 0.2 && Math.floor(b.schutz * 16) % 2 === 0) return;
  const fliegt = ['sturz', 'aufsteigen'].includes(b.zustand);
  // Ast, auf dem er sitzt
  if (['schlaeft', 'start', 'sitzen', 'zielen'].includes(b.zustand) && !b.tot) {
    glied(ctx, mx - 70, b.y + b.h + 4, mx + 70, b.y + b.h - 2, 12, '#7d4b2a');
    ellipse(ctx, mx + 52, b.y + b.h - 10, 12, 7, '#3f9e48', true, -0.4);
  }
  ctx.save();
  ctx.translate(mx, b.y + b.h);
  if (b.tot) ctx.rotate(b.todZeit * 6);
  if (b.zustand === 'steckt') ctx.rotate(b.blick * 0.6);      // Schnabel im Boden
  if (b.zustand === 'sturz') ctx.rotate(b.blick * 0.5);
  ctx.scale(b.blick, 1);
  const flap = fliegt ? Math.sin(zeit * 18) : Math.sin(zeit * 2) * 0.15;
  // Flügel hinten
  ctx.beginPath(); ctx.moveTo(-10, -44); ctx.quadraticCurveTo(-50, -70 - flap * 26, -58, -30 - flap * 20); ctx.quadraticCurveTo(-36, -24, -14, -22); ctx.closePath();
  fuelle(ctx, '#6b5a4a');
  // Körper
  ellipse(ctx, 0, -32, 32, 32, '#8a6f55');
  // Eisen-Brustpanzer
  ctx.beginPath(); ctx.ellipse(4, -26, 21, 22, 0, 0, Math.PI * 2); fuelle(ctx, '#b9c2cf');
  ctx.strokeStyle = '#7d879b'; ctx.lineWidth = 2;
  for (const y of [-38, -28, -18]) { ctx.beginPath(); ctx.arc(4, y, 13, 0.3, Math.PI - 0.3); ctx.stroke(); }
  ctx.fillStyle = '#e9edf3'; ctx.beginPath(); ctx.ellipse(-4, -38, 5, 3, -0.5, 0, 7); ctx.fill();
  // Kopf mit Federohren
  ctx.beginPath(); ctx.moveTo(-20, -58); ctx.lineTo(-24, -80); ctx.lineTo(-8, -64); ctx.closePath(); fuelle(ctx, '#6b5a4a');
  ctx.beginPath(); ctx.moveTo(14, -62); ctx.lineTo(22, -84); ctx.lineTo(26, -60); ctx.closePath(); fuelle(ctx, '#6b5a4a');
  ellipse(ctx, 2, -56, 26, 18, '#8a6f55');
  // Helm-Streifen
  ctx.beginPath(); ctx.arc(2, -56, 24, Math.PI * 1.15, Math.PI * 1.85); ctx.lineWidth = 7; ctx.strokeStyle = '#9aa5b6'; ctx.stroke();
  // große Augen
  const zu = b.zustand === 'steckt' || b.tot;
  for (const ax of [-6, 14]) {
    kreis(ctx, ax, -56, 9, '#ffd23f');
    if (zu) { ctx.strokeStyle = UMRISS; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(ax, -56, 4, 0, Math.PI * 1.7); ctx.stroke(); }
    else kreis(ctx, ax + 2, -56, 4, UMRISS, false);
  }
  boeseBrauen(ctx, -6, -68, 12); boeseBrauen(ctx, 14, -68, 12);
  // Schnabel
  ctx.beginPath(); ctx.moveTo(2, -50); ctx.lineTo(10, -50); ctx.lineTo(6, -38); ctx.closePath(); fuelle(ctx, '#f2b234');
  // Flügel vorn
  ctx.beginPath(); ctx.moveTo(-4, -40); ctx.quadraticCurveTo(-30, -60 - flap * 30, -44, -24 - flap * 24); ctx.quadraticCurveTo(-24, -14, -2, -18); ctx.closePath();
  fuelle(ctx, '#9a7d60');
  // Krallen
  glied(ctx, -8, -2, -10, 4, 3, '#f2b234'); glied(ctx, 8, -2, 10, 4, 3, '#f2b234');
  ctx.restore();
  if (b.zustand === 'zielen' && Math.floor(zeit * 10) % 2 === 0) {
    ctx.font = '700 34px Fredoka, ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 6; ctx.strokeStyle = UMRISS; ctx.strokeText('!', mx, b.y - 30);
    ctx.fillStyle = '#ffd23f'; ctx.fillText('!', mx, b.y - 30);
  }
  if (b.zustand === 'steckt' && !b.tot) {
    for (let i = 0; i < 3; i++) {
      const a = zeit * 4 + (i * Math.PI * 2) / 3;
      stern(ctx, mx + Math.cos(a) * 34, b.y - 4 + Math.sin(a) * 8, 7, '#ffd23f');
    }
  }
}

// ---------- Endgegner 3: Kapitän Knackschere (Kokos-Küste) ----------
BOSS_INFOS.krabbe = {
  name: 'Kapitän Knackschere',
  faehigkeit: 'Riesenkrabbe mit Kapitänshut und Kokosnuss-Panzer.',
  angriff: 'Wirft Kokosnüsse – schau, wie er ausholt: Hebt er sie wackelnd über den Kopf, wirft er sie hoch in den Himmel und sie fällt von oben (Schatten am Boden!). Lehnt er sich zurück, fliegt sie geradeaus. Kippt er schräg, kommt sie im Bogen. Danach haut er die Schere in den Sand.',
  schwachstelle: 'Steckt seine Schere im Sand: erst mit Schwert oder Pfeil die Kokosnuss vom Kopf schlagen, dann auf ihn springen! Nach einem Treffer rollt er sich weg und braucht einen neuen Kokos-Helm. Das Schwert schlägt Kokosnüsse zurück, das Schild hält sie auf.',
};

function neueKrabbe(b) {
  return {
    art: 'krabbe', x: b.x - 50, y: b.y - 70, w: 100, h: 70, bodenY: b.y,
    leben: 3, max: 3, panzer: 2, zustand: 'schlaeft', uhr: 0, wuerfe: 0, wurfArt: 'oben',
    blick: -1, schutz: 0, tot: false, todZeit: 0, lauf: 0, vx: 0, dauer: 1, rollZiel: 0,
  };
}

function bewegeKrabbe(b, dt, spiel) {
  const h = spiel.held;
  b.uhr -= dt;
  b.schutz = Math.max(0, b.schutz - dt);
  if (b.tot) { b.todZeit += dt; b.vy = (b.vy ?? -600) + 1800 * dt; b.y += b.vy * dt; return; }
  const wut = b.leben === 1;
  const hx = h.x + h.w / 2, mitte = b.x + b.w / 2;
  const { von, bis } = spiel.welt.arena;
  switch (b.zustand) {
    case 'schlaeft': break;
    case 'start':
      b.blick = hx > mitte ? 1 : -1;
      if (b.uhr <= 0) { b.zustand = 'laufen'; b.uhr = 1.6; }
      break;
    case 'laufen': {
      // seitwärts auf den Helden zu
      b.blick = hx > mitte ? 1 : -1;
      b.lauf += dt;
      const tempo = wut ? 260 : 200;
      b.x += b.blick * tempo * dt;
      b.x = Math.max(von + 10, Math.min(bis - b.w - 10, b.x));
      if (b.uhr <= 0 || Math.abs(hx - mitte) < 70) { b.zustand = 'ausholen'; b.wuerfe = wut ? 4 : 3; b.uhr = 0.2; }
      break;
    }
    case 'ausholen':
      if (b.uhr <= 0) {
        if (b.wuerfe <= 0) { b.zustand = 'schlag'; b.uhr = 0.5; break; }
        // Nie dreimal dasselbe hintereinander
        const arten = ['oben', 'vorn', 'bogen'].filter((a) => !(a === b.wurfArt && a === b.vorher));
        b.vorher = b.wurfArt;
        b.wurfArt = arten[Math.floor(Math.random() * arten.length)];
        b.zustand = 'zielen'; b.dauer = b.uhr = wut ? 0.6 : 0.85;
        b.blick = hx > mitte ? 1 : -1;
      }
      break;
    case 'zielen':
      // Die Bewegung verrät, woher die Kokosnuss kommt (siehe zeichneKrabbe)
      if (b.uhr <= 0) {
        b.wuerfe--;
        if (b.wurfArt === 'oben') {
          // Hoch in den Himmel – und dort herunter, wo der Held gerade steht (Schatten am Boden)
          spiel.geschosse.push({ art: 'kokos', harmlos: true, x: mitte, y: b.y - 40, r: 13, schwer: 0, vx: 0, vy: -1500, leben: 0.6 });
          for (const dx of wut ? [-80, 80] : [0]) {
            spiel.geschosse.push({ art: 'kokos', abwehrbar: true, x: hx + dx, y: b.bodenY - 16 * T, bodenY: b.bodenY, r: 14, schwer: 1500, vx: 0, vy: 0, leben: 5, warte: 0.55 });
          }
        } else if (b.wurfArt === 'vorn') {
          const sx = mitte + b.blick * 60;
          spiel.geschosse.push({ art: 'kokos', abwehrbar: true, x: sx, y: b.bodenY - 30, r: 14, schwer: 0, vx: b.blick * (wut ? 560 : 460), vy: 0, leben: 3 });
        } else {
          // Im hohen Bogen genau dorthin, wo der Held steht
          const sx = mitte + b.blick * 40, sy = b.y - 10, t = wut ? 0.95 : 1.15, g = 1400;
          const zx = hx, zy = b.bodenY - 20;
          spiel.geschosse.push({ art: 'kokos', abwehrbar: true, x: sx, y: sy, r: 14, schwer: g, vx: (zx - sx) / t, vy: (zy - sy - 0.5 * g * t * t) / t, leben: 3 });
        }
        spiel.klang('wurf');
        b.zustand = 'werfen'; b.uhr = 0.25;
      }
      break;
    case 'werfen':      // kurz nachschwingen
      if (b.uhr <= 0) { b.zustand = 'ausholen'; b.uhr = wut ? 0.2 : 0.35; }
      break;
    case 'schlag':
      if (b.uhr <= 0) {
        b.zustand = 'steckt'; b.uhr = wut ? 1.8 : 2.2;
        spiel.staub(mitte + b.blick * 30, b.bodenY, 12, '#e3b66a');
        spiel.klang('stampf');
      }
      break;
    case 'steckt':
      if (b.uhr <= 0) { b.zustand = 'laufen'; b.uhr = wut ? 1.2 : 1.6; }
      break;
    case 'autsch':      // gerade getroffen: kurz benommen, ungefährlich
      if (b.uhr <= 0) {
        // Ans andere Ende der Arena rollen – weg vom Helden
        b.rollZiel = hx > (von + bis) / 2 ? von + 30 : bis - b.w - 30;
        b.zustand = 'rollen'; b.uhr = 1.4;
      }
      break;
    case 'rollen': {
      const d = b.rollZiel - b.x;
      b.blick = Math.sign(d) || b.blick;
      b.x += Math.sign(d) * Math.min(Math.abs(d), 520 * dt);
      b.lauf += dt * 3;
      if (Math.abs(d) < 4 || b.uhr <= 0) { b.zustand = 'laufen'; b.uhr = wut ? 0.8 : 1.2; spiel.staub(b.x + b.w / 2, b.bodenY, 8, '#e3b66a'); }
      break;
    }
  }
}

function krabbeGetroffen(b, spiel, art) {
  if (b.tot || b.schutz > 0) return false;
  if (b.zustand !== 'steckt') { b.schutz = 0.15; spiel.klang('abprall'); return false; }
  if (b.panzer > 0) {
    if (art === 'stampf') { b.schutz = 0.3; spiel.klang('abprall'); return false; }
    b.panzer--; b.schutz = 0.35;
    spiel.klang('ziegel');
    spiel.kokosAb?.(b.x + b.w / 2, b.y + 10);
    return true;
  }
  if (art !== 'stampf') { b.schutz = 0.15; spiel.klang('abprall'); return false; }
  b.leben--;
  b.schutz = 0.6;
  b.blitz = 0.35;                       // weißer Blitz: deutlich sichtbarer Treffer
  spiel.klang('bosstreffer');
  spiel.textPartikel?.(b.x + b.w / 2, b.y - 30, b.leben > 0 ? 'Treffer!' : 'Gewonnen!');
  spiel.staub(b.x + b.w / 2, b.y + 20, 10, '#fff');
  if (b.leben <= 0) { b.tot = true; b.vy = -700; spiel.bossBesiegt(); }
  else { b.panzer = 1; b.zustand = 'autsch'; b.uhr = 0.8; }   // benommen, rollt dann weg und setzt einen neuen Kokos-Helm auf
  return true;
}

function zeichneKrabbe(ctx, b, zeit) {
  const mx = b.x + b.w / 2;
  b.blitz = Math.max(0, (b.blitz ?? 0) - 1 / 60);
  if (b.schutz > 0.2 && b.zustand !== 'autsch' && Math.floor(b.schutz * 16) % 2 === 0) return;
  ctx.save();
  ctx.translate(mx, b.y + b.h);
  if (b.tot) ctx.rotate(b.todZeit * 6);
  // Ausholen sieht man am ganzen Körper
  const t = b.zustand === 'zielen' ? 1 - Math.max(0, b.uhr) / b.dauer : 0;   // 0 → 1
  let schere = b.zustand === 'steckt' || b.zustand === 'schlag' ? 'steckt' : 'normal';
  if (b.zustand === 'zielen' || b.zustand === 'werfen') {
    const nach = b.zustand === 'werfen';
    if (b.wurfArt === 'oben') {
      schere = nach ? 'normal' : 'hoch';
      ctx.translate(Math.sin(zeit * 40) * 2.5 * t, -Math.abs(Math.sin(zeit * 12)) * 10 * t);   // wippt und zittert
    } else if (b.wurfArt === 'vorn') {
      schere = nach ? 'normal' : 'vorn';
      ctx.rotate(-b.blick * (nach ? -0.12 : 0.22 * t));                // lehnt sich zurück, dann nach vorn
    } else {
      schere = nach ? 'normal' : 'hoch';
      ctx.rotate(b.blick * (nach ? 0.1 : -0.35 * t));                  // kippt schräg nach hinten
    }
  }
  if (b.zustand === 'rollen') { ctx.translate(0, -36); ctx.rotate(b.lauf * 9 * b.blick); ctx.translate(0, 36); }
  if (b.zustand === 'autsch') { ctx.translate(Math.sin(zeit * 50) * 4, 0); ctx.scale(1.12, 0.82); }
  ctx.scale(b.blick * 1.6, 1.6);
  krabbeBild(ctx, zeit, { panzer: b.panzer, schere, hut: true, lauf: b.lauf, wut: b.leben === 1 });
  if (b.blitz > 0) {
    ctx.globalAlpha = b.blitz / 0.35 * 0.8; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(0, -26, 40, 30, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
  if ((b.zustand === 'steckt' || b.zustand === 'autsch') && !b.tot) {
    for (let i = 0; i < 3; i++) {
      const a = zeit * 4 + (i * Math.PI * 2) / 3;
      stern(ctx, mx + Math.cos(a) * 40, b.y - 30 + Math.sin(a) * 8, 7, '#ffd23f');
    }
  }
}

// ---------- Endgegner 4: Oktavia (Blubbermeer) ----------
BOSS_INFOS.krake = {
  name: 'Oktavia',
  faehigkeit: 'Riesenkrake, schwimmt durch die ganze Grotte.',
  angriff: 'Bläst sich auf und spuckt Tintenkleckse (machen dunkle Wolken). Blubbert es am Boden, schießen gleich ARME aus dem Sand – schnell wegschwimmen!',
  schwachstelle: 'Nach dem Arm-Angriff ist sie müde und sinkt zu Boden (Sterne). Dann treffen Schwert, Pfeil oder Draufspringen. Das Schwert schlägt Tinte zurück.',
};

function neueKrake(b) {
  return {
    art: 'krake', x: b.x - 50, y: b.y - 90, w: 100, h: 90, bodenY: b.y,
    leben: 6, max: 6, zustand: 'schlaeft', uhr: 0, naechste: 'tinte', zx: b.x - 50, zy: b.y - 90,
    blick: -1, schutz: 0, tot: false, todZeit: 0, arme: [], puste: 0,
  };
}

function bewegeKrake(b, dt, spiel) {
  const h = spiel.held;
  const { von, bis } = spiel.welt.arena;
  const boden = spiel.welt.arena.boden;
  b.bodenArena = boden;
  b.uhr -= dt;
  b.schutz = Math.max(0, b.schutz - dt);
  // Arme aus dem Boden: erst Warnung (Blasen), dann hoch, dann wieder runter
  for (const a of b.arme) {
    a.uhr -= dt;
    if (a.phase === 'warn' && a.uhr <= 0) { a.phase = 'hoch'; a.uhr = 0.9; spiel.klang('stampf'); spiel.staub(a.x, boden, 8, '#d9c48a'); }
    else if (a.phase === 'hoch' && a.uhr <= 0) a.phase = 'weg';
    if (a.phase === 'hoch' && !h.tot) {
      const hoehe = Math.min(1, (0.9 - a.uhr) * 6) * 4.2 * T;
      if (h.x + h.w > a.x - 16 && h.x < a.x + 16 && h.y + h.h > boden - hoehe) spiel.heldGetroffen();
    }
  }
  b.arme = b.arme.filter((a) => a.phase !== 'weg');
  if (b.tot) { b.todZeit += dt; b.y -= 160 * dt; return; }
  const wut = b.leben <= 2;
  const hx = h.x + h.w / 2, mitte = b.x + b.w / 2;
  b.blick = hx > mitte ? 1 : -1;
  const hinZiel = (tempo) => {
    const dx = b.zx - b.x, dy = b.zy - b.y, d = Math.hypot(dx, dy);
    if (d > 2) { const s = Math.min(d, tempo * dt); b.x += (dx / d) * s; b.y += (dy / d) * s; }
    return d;
  };
  const neuesZiel = () => {
    b.zx = von + 40 + Math.random() * (bis - von - 80 - b.w);
    b.zy = boden - b.h - 2.5 * T - Math.random() * 3 * T;
  };
  switch (b.zustand) {
    case 'schlaeft': break;
    case 'start':
      if (b.uhr <= 0) { b.zustand = 'schwimmen'; b.uhr = 1.6; neuesZiel(); }
      break;
    case 'schwimmen':
      if (hinZiel(wut ? 230 : 170) < 4 && b.uhr > 0.4) neuesZiel();
      if (b.uhr <= 0) {
        b.zustand = b.naechste === 'tinte' ? 'aufblasen' : 'armeWarn';
        b.uhr = b.zustand === 'aufblasen' ? (wut ? 0.5 : 0.7) : 0.2;
        b.naechste = b.naechste === 'tinte' ? 'arme' : 'tinte';
        if (b.zustand === 'armeWarn') {
          // Zwei (wütend: drei) Arme, einer genau beim Helden
          const xs = wut ? [hx, hx - 170, hx + 170] : [hx, hx + (hx > (von + bis) / 2 ? -190 : 190)];
          for (const x of xs) if (x > von + 20 && x < bis - 20) b.arme.push({ x, phase: 'warn', uhr: 1.0 });
          b.uhr = 2.0;
        }
      }
      break;
    case 'aufblasen':
      b.puste = Math.min(1, b.puste + dt * 2);
      if (b.uhr <= 0) {
        const winkel = wut ? [-0.3, 0, 0.3] : [0];
        const grund = Math.atan2(h.y + h.h / 2 - (b.y + b.h * 0.6), hx - mitte);
        for (const w of winkel) {
          const v = wut ? 380 : 320;
          spiel.geschosse.push({ art: 'tinte', abwehrbar: true, x: mitte + Math.cos(grund) * 40, y: b.y + b.h * 0.6, r: 13, schwer: 0, vx: Math.cos(grund + w) * v, vy: Math.sin(grund + w) * v, leben: 3 });
        }
        spiel.tinte?.(mitte, b.y + b.h * 0.5);
        spiel.klang('wurf');
        b.puste = 0;
        b.zustand = 'schwimmen'; b.uhr = wut ? 1.1 : 1.5; neuesZiel();
      }
      break;
    case 'armeWarn':
      // schwebt nach oben in die Mitte, während die Arme kommen
      b.zx = (von + bis) / 2 - b.w / 2; b.zy = boden - b.h - 5 * T; hinZiel(200);
      if (b.uhr <= 0) { b.zustand = 'muede'; b.uhr = wut ? 2.0 : 2.5; b.zx = b.x; b.zy = boden - b.h; }
      break;
    case 'muede':
      hinZiel(260);
      if (b.uhr <= 0) { b.zustand = 'schwimmen'; b.uhr = 1.4; neuesZiel(); }
      break;
  }
  b.x = Math.max(von + 10, Math.min(bis - b.w - 10, b.x));
}

function krakeGetroffen(b, spiel, art) {
  if (b.tot || b.schutz > 0) return false;
  if (b.zustand !== 'muede') { b.schutz = 0.15; spiel.klang('abprall'); return false; }
  b.leben--;
  b.schutz = 1.0;
  spiel.klang('bosstreffer');
  spiel.textPartikel?.(b.x + b.w / 2, b.y - 20, b.leben > 0 ? 'Treffer!' : 'Gewonnen!');
  if (b.leben <= 0) { b.tot = true; b.arme = []; spiel.bossBesiegt(); }
  else { b.zustand = 'schwimmen'; b.uhr = 1.2; b.zy = b.y - 3 * T; b.zx = b.x; }
  return true;
}

/** Oktavia: lila Krake mit Perlenkrone, 6 Arme. puste 0..1 = aufgeblasen. */
function krakeBild(ctx, zeit, { puste = 0, muede = false, wut = false, blick = 1, froh = false } = {}) {
  const farbe = wut ? '#c0417a' : '#9b59c9', dunkel = wut ? '#8d2d5a' : '#6f3a99';
  // Arme
  for (let i = 0; i < 6; i++) {
    const x0 = -36 + i * 14.5;
    ctx.strokeStyle = UMRISS; ctx.lineWidth = 15; ctx.lineCap = 'round';
    const pfad = () => { ctx.beginPath(); ctx.moveTo(x0, -40); for (let k = 1; k <= 4; k++) ctx.lineTo(x0 + (i - 2.5) * k * 3 + Math.sin(zeit * 4 + i + k) * 6, -40 + k * 10); };
    pfad(); ctx.stroke();
    ctx.strokeStyle = dunkel; ctx.lineWidth = 10; pfad(); ctx.stroke();
  }
  // Kopf
  const s = 1 + puste * 0.18;
  ctx.save(); ctx.translate(0, -60); ctx.scale(s, s);
  ctx.beginPath(); ctx.ellipse(0, 0, 44, 40, 0, 0, Math.PI * 2); fuelle(ctx, farbe);
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.ellipse(-16, -18, 12, 8, -0.5, 0, 7); ctx.fill();
  for (const [x, y] of [[-24, -6], [22, -14], [6, -28]]) kreis(ctx, x, y, 4, dunkel, false);
  // Perlenkrone
  for (let i = -2; i <= 2; i++) kreis(ctx, i * 9, -39 + Math.abs(i) * 2, 5, '#fff6f0');
  if (muede) {
    for (const x of [-15, 15]) {
      ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.beginPath();
      for (let a = 0; a < 12; a += 0.5) ctx.lineTo(x + Math.cos(a + zeit * 6) * a * 0.8, 6 + Math.sin(a + zeit * 6) * a * 0.8);
      ctx.stroke();
    }
  } else {
    auge(ctx, -15, 6, 10, 11, blick, 0.3);
    auge(ctx, 15, 6, 10, 11, blick, 0.3);
    if (!froh) { boeseBrauen(ctx, -15, -6, 11); boeseBrauen(ctx, 15, -6, 11); }
  }
  // Mund (spitz beim Aufblasen)
  if (froh) { ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 20, 9, 0.2, Math.PI - 0.2); ctx.stroke(); }
  else if (puste > 0.2) kreis(ctx, 0, 26, 5 + puste * 3, '#3a1d4f');
  else { ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 30, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  ctx.restore();
}

function zeichneKrake(ctx, b, zeit) {
  const boden = b.bodenArena ?? b.bodenY;
  // Arme aus dem Boden (auch Warnung) – unabhängig vom Blinken
  for (const a of b.arme) {
    if (a.phase === 'warn') {
      ctx.fillStyle = Math.floor(zeit * 10) % 2 ? 'rgba(232,70,59,.55)' : 'rgba(43,35,56,.4)';
      ctx.beginPath(); ctx.ellipse(a.x, a.bodenY ?? boden, 26, 7, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const t = (zeit * 1.5 + i / 3) % 1; ctx.beginPath(); ctx.arc(a.x + Math.sin(t * 8 + i) * 8, (a.bodenY ?? boden) - t * 90, 4 + t * 4, 0, 7); ctx.stroke(); }
    } else if (a.phase === 'hoch') {
      const hoehe = Math.min(1, (0.9 - a.uhr) * 6) * 4.2 * T;
      const by = a.bodenY ?? boden;
      ctx.strokeStyle = UMRISS; ctx.lineWidth = 34; ctx.lineCap = 'round';
      const pfad = () => { ctx.beginPath(); ctx.moveTo(a.x, by + 10); for (let k = 1; k <= 6; k++) ctx.lineTo(a.x + Math.sin(zeit * 6 + k) * 7, by - (hoehe * k) / 6); };
      pfad(); ctx.stroke(); ctx.strokeStyle = '#9b59c9'; ctx.lineWidth = 26; pfad(); ctx.stroke();
      for (let k = 1; k < 6; k++) kreis(ctx, a.x + 6 + Math.sin(zeit * 6 + k) * 7, by - (hoehe * k) / 6, 4, '#e8c4f5', false);
    }
  }
  if (b.schutz > 0.2 && Math.floor(b.schutz * 16) % 2 === 0) return;
  const mx = b.x + b.w / 2;
  ctx.save(); ctx.translate(mx, b.y + b.h);
  if (b.tot) { ctx.rotate(Math.sin(b.todZeit * 10) * 0.3); ctx.globalAlpha = Math.max(0, 1 - b.todZeit / 2); }
  ctx.scale(1.15, 1.15);
  krakeBild(ctx, zeit, { puste: b.puste, muede: b.zustand === 'muede', wut: b.leben <= 2, blick: b.blick, froh: b.froh });
  ctx.restore();
  if (b.zustand === 'muede' && !b.tot) {
    for (let i = 0; i < 3; i++) { const a = zeit * 4 + (i * Math.PI * 2) / 3; stern(ctx, mx + Math.cos(a) * 44, b.y - 6 + Math.sin(a) * 8, 7, '#ffd23f'); }
  }
}

// ---------- Endgegner 5: Grummel (Klapperberg) ----------
BOSS_INFOS.golem = {
  name: 'Grummel',
  faehigkeit: 'Riesiger Steingolem mit einem Kristall auf dem Kopf.',
  angriff: 'Geht er zitternd in die Knie, springt er hoch und lässt Steine regnen (Schatten am Boden!) – die hält nur das Schild ab. Lehnt er sich nach vorn und scharrt mit dem Fuß, rollt er sich zur Kugel und donnert los – drüberspringen!',
  schwachstelle: 'Rollt er gegen die Wand, sitzt er benommen da und der Kristall leuchtet: draufspringen, Schwert oder Pfeil!',
};

function neuerGolem(b) {
  return {
    art: 'golem', x: b.x - 55, y: b.y - 110, w: 110, h: 110, bodenY: b.y, normH: 110,
    leben: 3, max: 3, zustand: 'schlaeft', uhr: 0, naechste: 'stampfen', blick: -1, vy: 0, roll: 0, abpraller: 0,
    schutz: 0, tot: false, todZeit: 0, lauf: 0,
  };
}

const golemKugel = (b) => b.zustand === 'rollen';

function bewegeGolem(b, dt, spiel) {
  const h = spiel.held;
  const { von, bis } = spiel.welt.arena;
  const boden = spiel.welt.arena.boden ?? b.bodenY;
  b.uhr -= dt;
  b.schutz = Math.max(0, b.schutz - dt);
  if (b.tot) { b.todZeit += dt; return; }
  const wut = b.leben === 1;
  const stufe = b.max - b.leben;                  // 0, 1, 2: jeder Treffer macht ihn etwas stärker
  const hx = h.x + h.w / 2, mitte = b.x + b.w / 2;
  // Kugel ist kleiner als der stehende Golem
  const zielH = golemKugel(b) ? 84 : b.normH;
  if (b.h !== zielH) { b.y += b.h - zielH; b.x += (b.w - zielH) / 2; b.w = b.h = zielH; if (zielH === b.normH) b.w = 110; }
  switch (b.zustand) {
    case 'schlaeft': break;
    case 'start': if (b.uhr <= 0) { b.zustand = 'laufen'; b.uhr = 1.4; } break;
    case 'laufen':
      b.blick = hx > mitte ? 1 : -1; b.lauf += dt;
      b.x += b.blick * (95 + stufe * 12) * dt;
      if (b.uhr <= 0) {
        b.zustand = b.naechste === 'stampfen' ? 'ducken' : 'zeigen';
        b.naechste = b.naechste === 'stampfen' ? 'rollen' : 'stampfen';
        b.uhr = b.zustand === 'ducken' ? 0.7 : 0.8;
      }
      break;
    case 'ducken':
      if (b.uhr <= 0) { b.zustand = 'sprung'; b.vy = -900; spiel.klang('sprung'); }
      break;
    case 'sprung':
      b.vy += 2200 * dt; b.y += b.vy * dt;
      if (b.y + b.h >= boden) {
        b.y = boden - b.h; b.vy = 0;
        spiel.klang('stampf'); spiel.staub(mitte, boden, 14, '#a9acb8');
        // Steine fallen von oben: einer genau beim Helden, die anderen verteilt
        const anzahl = 4 + stufe;
        for (let i = 0; i < anzahl; i++) {
          const x = i === 0 ? hx : von + 40 + Math.random() * (bis - von - 80);
          spiel.geschosse.push({ art: 'stein', abwehrbar: false, x, y: boden - 9 * T, bodenY: boden, r: 16, schwer: 1500, vx: 0, vy: 0, leben: 4, warte: 0.75 + i * 0.14 });
        }
        b.zustand = 'laufen'; b.uhr = 1.7 - stufe * 0.15;
      }
      break;
    case 'zeigen':
      b.blick = hx > mitte ? 1 : -1;
      if (b.uhr <= 0) { b.zustand = 'rollen'; b.abpraller = stufe >= 1 ? 1 : 0; spiel.klang('wurf'); }
      break;
    case 'rollen': {
      b.roll += b.blick * dt * 9;
      b.x += b.blick * (560 + stufe * 30) * dt;
      const anWand = b.blick > 0 ? b.x + b.w >= bis - 6 : b.x <= von + 6;
      if (anWand) {
        b.x = Math.max(von + 6, Math.min(bis - 6 - b.w, b.x));
        spiel.klang('stampf'); spiel.staub(b.blick > 0 ? b.x + b.w : b.x, boden - 40, 12, '#a9acb8');
        if (b.abpraller > 0) { b.abpraller--; b.blick *= -1; }
        else { b.zustand = 'benommen'; b.uhr = 2.4 - stufe * 0.2; }
      }
      break;
    }
    case 'benommen':
      if (b.uhr <= 0) { b.zustand = 'laufen'; b.uhr = 1.2; }
      break;
  }
  b.x = Math.max(von + 6, Math.min(bis - 6 - b.w, b.x));
}

function golemGetroffen(b, spiel, art) {
  if (b.tot || b.schutz > 0) return false;
  if (b.zustand !== 'benommen') { b.schutz = 0.15; spiel.klang('abprall'); return false; }
  b.leben--; b.schutz = 1.0;
  spiel.klang('bosstreffer');
  spiel.staub(b.x + b.w / 2, b.y + 10, 10, '#c9a8ff');
  if (b.leben <= 0) { b.tot = true; spiel.bossBesiegt(); }
  else { b.zustand = 'laufen'; b.uhr = 1.0; }
  return true;
}

function golemBild(ctx, zeit, { zustand = 'laufen', lauf = 0, wut = false, roll = 0, kristall = false, froh = false } = {}) {
  const stein = wut ? '#8f7f86' : '#8c8f9c', dunkel = '#6a6d7c', hell = '#b3b6c2';
  if (zustand === 'rollen') {
    ctx.save(); ctx.translate(0, -42); ctx.rotate(roll);
    ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const r = 42 - (i % 2) * 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); fuelle(ctx, stein);
    ctx.strokeStyle = dunkel; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 24, 0.3, 2.6); ctx.stroke();
    kreis(ctx, 0, -30, 7, '#b88cff');
    ctx.restore();
    return;
  }
  const duck = zustand === 'ducken' ? 14 : 0;
  const schritt = Math.sin(lauf * 6) * 6;
  // Beine
  rundesRechteck(ctx, -38, -36 + duck / 2, 28, 36 - duck / 2, 8); fuelle(ctx, dunkel);
  rundesRechteck(ctx, 10, -36 + duck / 2 - schritt * 0.3, 28, 36 - duck / 2, 8); fuelle(ctx, dunkel);
  ctx.save(); ctx.translate(0, duck);
  // Körper
  rundesRechteck(ctx, -50, -100, 100, 70, 22); fuelle(ctx, stein);
  ctx.fillStyle = hell; ctx.beginPath(); ctx.ellipse(-24, -84, 14, 7, -0.3, 0, 7); ctx.fill();
  ctx.fillStyle = dunkel; for (const [x, y] of [[20, -50], [-30, -46], [32, -82]]) { ctx.beginPath(); ctx.ellipse(x, y, 6, 4, 0, 0, 7); ctx.fill(); }
  // Arme
  const arm = zustand === 'ducken' ? -20 : schritt;
  rundesRechteck(ctx, -66, -92 + arm, 24, 52, 10); fuelle(ctx, stein);
  rundesRechteck(ctx, 42, -92 - arm, 24, 52, 10); fuelle(ctx, stein);
  // Gesicht
  if (zustand === 'benommen') {
    for (const x of [-16, 16]) { ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.beginPath(); for (let a = 0; a < 12; a += 0.5) ctx.lineTo(x + Math.cos(a + zeit * 6) * a * 0.7, -72 + Math.sin(a + zeit * 6) * a * 0.7); ctx.stroke(); }
  } else {
    auge(ctx, -16, -72, 8, 8, 1, 0.2); auge(ctx, 16, -72, 8, 8, 1, 0.2);
    if (!froh) { boeseBrauen(ctx, -16, -82, 10); boeseBrauen(ctx, 16, -82, 10); }
  }
  if (froh) { ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -58, 10, 0.2, Math.PI - 0.2); ctx.stroke(); }
  else { ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, -50); ctx.lineTo(-4, -54); ctx.lineTo(4, -50); ctx.lineTo(12, -54); ctx.stroke(); }
  // Kristall auf dem Kopf (leuchtet, wenn er benommen ist)
  if (kristall) { ctx.fillStyle = 'rgba(200,160,255,.45)'; ctx.beginPath(); ctx.arc(0, -112, 22 + Math.sin(zeit * 10) * 4, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-10, -100); ctx.lineTo(-6, -120); ctx.lineTo(0, -128); ctx.lineTo(6, -120); ctx.lineTo(10, -100); ctx.closePath();
  fuelle(ctx, kristall ? '#e2c8ff' : '#a77bea');
  ctx.restore();
}

function zeichneGolem(ctx, b, zeit) {
  if (b.schutz > 0.2 && Math.floor(b.schutz * 16) % 2 === 0) return;
  const mx = b.x + b.w / 2;
  ctx.save(); ctx.translate(mx, b.y + b.h);
  if (b.tot) { ctx.globalAlpha = Math.max(0, 1 - b.todZeit / 1.5); ctx.translate(Math.sin(b.todZeit * 40) * 4, b.todZeit * 30); }
  ctx.scale(b.blick, 1);
  // Ankündigung nur über den Körper: Zittern vor dem Sprung, Vorbeugen und Scharren vor dem Rollen
  if (b.zustand === 'ducken') ctx.translate(Math.sin(zeit * 48) * 3, 0);
  if (b.zustand === 'zeigen') {
    const k = Math.min(1, 1 - b.uhr / 0.8);
    ctx.rotate(0.28 * k);
    for (let i = 0; i < 3; i++) {
      const p = (zeit * 3 + i / 3) % 1;
      ctx.fillStyle = `rgba(169,172,184,${0.7 * (1 - p)})`;
      ctx.beginPath(); ctx.ellipse(-46 - p * 40, -6 - p * 14, 8 + p * 8, 5 + p * 4, 0, 0, 7); ctx.fill();
    }
  }
  golemBild(ctx, zeit, { zustand: b.zustand, lauf: b.lauf, wut: b.leben === 1, roll: b.roll, kristall: b.zustand === 'benommen', froh: b.froh });
  ctx.restore();
  if (b.zustand === 'benommen' && !b.tot) {
    for (let i = 0; i < 3; i++) { const a = zeit * 4 + (i * Math.PI * 2) / 3; stern(ctx, mx + Math.cos(a) * 44, b.y - 30 + Math.sin(a) * 8, 7, '#ffd23f'); }
  }
}

// ---------- Endgegner 6: Grolli (Windmühlen-Inseln) ----------
BOSS_INFOS.grolli = {
  name: 'Grolli',
  faehigkeit: 'Grummelige Donnerwolke, die über der Insel schwebt.',
  angriff: 'Wo es am Boden GELB blinkt, schlägt gleich ein Blitz ein – weg da! Bläst er die Backen auf, pustet er dich mit Sturm zur Seite. Kleine Regentropfen tun auch weh.',
  schwachstelle: 'Nach seinen Blitzen ist er erschöpft und sinkt tief herab (Sterne): draufspringen, Schwert oder Pfeil! Er braucht 4 Treffer.',
};

function neuerGrolli(b) {
  return {
    art: 'grolli', x: b.x - 60, y: b.y - 6 * T, w: 120, h: 76, bodenY: b.y,
    leben: 4, max: 4, zustand: 'schlaeft', uhr: 0, naechste: 'blitz', blick: -1, blitze: [], puste: 0, wind: 0,
    schutz: 0, tot: false, todZeit: 0,
  };
}

function bewegeGrolli(b, dt, spiel) {
  const h = spiel.held;
  const { von, bis } = spiel.welt.arena;
  const boden = spiel.welt.arena.boden ?? b.bodenY;
  b.bodenArena = boden;
  b.uhr -= dt;
  b.schutz = Math.max(0, b.schutz - dt);
  // Blitze: erst gelbe Warnung am Boden, dann Einschlag
  for (const z of b.blitze) {
    z.uhr -= dt;
    if (z.phase === 'warn' && z.uhr <= 0) { z.phase = 'schlag'; z.uhr = 0.28; spiel.klang('bosstreffer'); spiel.staub(z.x, boden, 8, '#fff3a0'); }
    else if (z.phase === 'schlag' && z.uhr <= 0) z.phase = 'weg';
    if (z.phase === 'schlag' && !h.tot && Math.abs(h.x + h.w / 2 - z.x) < 30 && h.y + h.h > b.y + b.h) spiel.heldGetroffen();
  }
  b.blitze = b.blitze.filter((z) => z.phase !== 'weg');
  if (b.tot) { b.todZeit += dt; b.y -= 120 * dt; return; }
  const wut = b.leben <= 2;
  const hx = h.x + h.w / 2, mitte = b.x + b.w / 2;
  const hoch = boden - 6.2 * T;
  const gleite = (zx, zy, tempo) => {
    const dx = zx - b.x, dy = zy - b.y, d = Math.hypot(dx, dy);
    if (d > 1) { const s = Math.min(d, tempo * dt); b.x += (dx / d) * s; b.y += (dy / d) * s; }
  };
  b.blick = hx > mitte ? 1 : -1;
  switch (b.zustand) {
    case 'schlaeft': break;
    case 'start': if (b.uhr <= 0) { b.zustand = 'schweben'; b.uhr = 1.6; } break;
    case 'schweben':
      gleite(hx - b.w / 2 + Math.sin(spiel.uhr() * 1.3) * 120, hoch + Math.sin(spiel.uhr() * 2) * 14, wut ? 260 : 200);
      // ab und zu ein Regentropfen
      if (Math.random() < dt * (wut ? 2.2 : 1.4)) spiel.geschosse.push({ art: 'tropfen', x: mitte + (Math.random() - 0.5) * 80, y: b.y + b.h, r: 8, schwer: 900, vx: 0, vy: 120, leben: 3 });
      if (b.uhr <= 0) {
        b.zustand = b.naechste; b.naechste = b.naechste === 'blitz' ? 'pusten' : 'blitz';
        if (b.zustand === 'blitz') {
          b.uhr = wut ? 2.6 : 2.4; b.serie = wut ? 5 : 3; b.takt = 0;
        } else { b.uhr = 0.8; b.puste = 0; b.wind = 0; }
      }
      break;
    case 'blitz':
      gleite(b.x, hoch - 20, 120);
      b.takt -= dt;
      if (b.serie > 0 && b.takt <= 0) {
        // immer dort, wo der Held gerade ist (im Wutmodus zusätzlich daneben)
        b.blitze.push({ x: hx, phase: 'warn', uhr: wut ? 0.7 : 0.85 });
        if (wut && b.serie % 2) b.blitze.push({ x: hx + (Math.random() < 0.5 ? -130 : 130), phase: 'warn', uhr: 0.85 });
        b.serie--; b.takt = wut ? 0.5 : 0.65;
      }
      if (b.serie <= 0 && !b.blitze.length) { b.zustand = 'muede'; b.uhr = wut ? 2.0 : 2.6; }
      break;
    case 'pusten':
      // Backen aufblasen (Warnung), dann Sturm vom Grolli weg
      b.puste = Math.min(1, b.puste + dt * 1.4);
      if (b.puste >= 1) {
        b.wind += dt;
        const richtung = hx > mitte ? 1 : -1;
        bewege(h, spiel.welt, richtung * (wut ? 330 : 260) * dt, 0);
        h.x = Math.max(von + 6, Math.min(bis - h.w - 6, h.x));
        if (Math.random() < dt * 20) spiel.staub(h.x + h.w / 2, h.y + h.h / 2, 1, '#ffffff');
        if (b.wind > (wut ? 2.2 : 1.8)) { b.zustand = 'schweben'; b.uhr = wut ? 1.2 : 1.6; b.puste = 0; }
      }
      break;
    case 'muede':
      gleite(b.x, boden - b.h - 24, 320);
      if (b.uhr <= 0) { b.zustand = 'schweben'; b.uhr = 1.4; }
      break;
  }
  b.x = Math.max(von + 6, Math.min(bis - b.w - 6, b.x));
}

function grolliGetroffen(b, spiel, art) {
  if (b.tot || b.schutz > 0) return false;
  if (b.zustand !== 'muede') { b.schutz = 0.15; spiel.klang('abprall'); return false; }
  b.leben--; b.schutz = 1.0;
  spiel.klang('bosstreffer');
  if (b.leben <= 0) { b.tot = true; b.blitze = []; spiel.bossBesiegt(); }
  else { b.zustand = 'schweben'; b.uhr = 1.3; }
  return true;
}

function grolliBild(ctx, zeit, { muede = false, puste = 0, wut = false, blick = 1, froh = false } = {}) {
  const farbe = froh ? '#f4f7ff' : wut ? '#5d6077' : '#7e8299', hell = froh ? '#ffffff' : wut ? '#7b7f97' : '#a3a8bf';
  const s = 1 + puste * 0.12;
  ctx.save(); ctx.scale(s, s);
  ctx.fillStyle = UMRISS;
  const blasen = [[-38, -30, 30], [0, -46, 38], [38, -30, 30], [-20, -20, 28], [22, -20, 28]];
  for (const [x, y, r] of blasen) { ctx.beginPath(); ctx.arc(x, y, r + 3, 0, 7); ctx.fill(); }
  ctx.fillStyle = farbe; for (const [x, y, r] of blasen) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.fillStyle = hell; ctx.beginPath(); ctx.arc(-8, -58, 14, 0, 7); ctx.fill();
  if (muede) {
    for (const x of [-16, 16]) { ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.beginPath(); for (let a = 0; a < 11; a += 0.5) ctx.lineTo(x + Math.cos(a + zeit * 6) * a * 0.7, -36 + Math.sin(a + zeit * 6) * a * 0.7); ctx.stroke(); }
  } else {
    auge(ctx, -16, -36, 8, 9, blick, 0.3); auge(ctx, 16, -36, 8, 9, blick, 0.3);
    if (!froh) { boeseBrauen(ctx, -16, -48, 10); boeseBrauen(ctx, 16, -48, 10); }
  }
  if (froh) { ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -18, 9, 0.2, Math.PI - 0.2); ctx.stroke(); kreis(ctx, -30, -22, 6, 'rgba(255,140,160,.5)', false); kreis(ctx, 30, -22, 6, 'rgba(255,140,160,.5)', false); }
  else if (puste > 0.2) { kreis(ctx, -30, -20, 8 + puste * 6, '#c7cbe0'); kreis(ctx, 30, -20, 8 + puste * 6, '#c7cbe0'); kreis(ctx, 0, -16, 4 + puste * 2, '#2b2338'); }
  else { ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -8, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  // kleine Blitze an der Seite, wenn er wütend ist
  if (wut && Math.floor(zeit * 6) % 2) {
    ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.moveTo(52, -40); ctx.lineTo(62, -24); ctx.lineTo(56, -24); ctx.lineTo(64, -8); ctx.lineTo(50, -28); ctx.lineTo(56, -28); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function zeichneGrolli(ctx, b, zeit) {
  const boden = b.bodenArena ?? b.bodenY;
  for (const z of b.blitze) {
    if (z.phase === 'warn') {
      ctx.fillStyle = Math.floor(zeit * 12) % 2 ? 'rgba(255,225,74,.85)' : 'rgba(255,170,40,.5)';
      ctx.beginPath(); ctx.ellipse(z.x, boden - 2, 30, 8, 0, 0, 7); ctx.fill();
    } else {
      ctx.strokeStyle = '#fff6a8'; ctx.lineWidth = 12; ctx.lineJoin = 'round';
      const pfad = () => { ctx.beginPath(); ctx.moveTo(z.x + 10, b.y + b.h - 10); let y = b.y + b.h; let i = 0; while (y < boden) { y += 40; ctx.lineTo(z.x + (i++ % 2 ? 16 : -16), Math.min(y, boden)); } };
      pfad(); ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; pfad(); ctx.stroke();
    }
  }
  if (b.schutz > 0.2 && Math.floor(b.schutz * 16) % 2 === 0) return;
  const mx = b.x + b.w / 2;
  ctx.save(); ctx.translate(mx, b.y + b.h);
  if (b.tot) ctx.globalAlpha = Math.max(0, 1 - b.todZeit / 2);
  grolliBild(ctx, zeit, { muede: b.zustand === 'muede', puste: b.puste, wut: b.leben <= 2, blick: b.blick, froh: b.froh });
  ctx.restore();
  if (b.zustand === 'pusten' && b.puste >= 1) {
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) for (const r of [-1, 1]) {
      const x = mx + r * (60 + ((zeit * 500 + i * 70) % 500)), y = b.y + b.h + 40 + i * 22;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r * 50, y); ctx.stroke();
    }
  }
  if (b.zustand === 'muede' && !b.tot) {
    for (let i = 0; i < 3; i++) { const a = zeit * 4 + (i * Math.PI * 2) / 3; stern(ctx, mx + Math.cos(a) * 50, b.y - 4 + Math.sin(a) * 8, 7, '#ffd23f'); }
  }
}

// ---------- Endgegner 7: Zauberer Zappelbart (Wolkenschloss) – drei Gestalten ----------
BOSS_INFOS.zauberer = {
  name: 'Zauberer Zappelbart',
  faehigkeit: 'Der Herr des Wolkenschlosses. Verwandelt sich zweimal: erst in einen Feuerdrachen, dann in einen Elementargeist mit den Kräften ALLER Endgegner.',
  angriff: '1. Zauberer: Zauberkugeln, dann verschwindet er und taucht woanders auf. 2. Drache: lässt Feuer regnen. Zittert er und senkt den Kopf (Schatten am Boden), stürzt er herab. 3. Elementargeist: Blitze (gelb am Boden), Steine (Schatten) und Tinte mit Kokosnüssen.',
  schwachstelle: 'Zauberer: nach dem Zaubern kurz außer Puste. Drache: nach dem Sturzflug keucht er am Boden. Geist: nach zwei Angriffen sinkt er müde herab. Dann: draufspringen, Schwert oder Pfeil! Das Schwert schlägt Kugeln, Feuer und Tinte zurück.',
};
const ZAUBER_PHASEN = [
  null,
  { titel: 'Zauberer Zappelbart', leben: 2, w: 70, h: 112 },
  { titel: 'Zappelbart – Feuerdrache', leben: 2, w: 150, h: 104 },
  { titel: 'Zappelbart – Elementargeist', leben: 3, w: 130, h: 130 },
];

function neuerZauberer(b) {
  const z = { art: 'zauberer', x: b.x - 35, y: b.y - 112, w: 70, h: 112, bodenY: b.y, phase: 1, leben: 2, max: 2, titel: ZAUBER_PHASEN[1].titel,
    zustand: 'schlaeft', uhr: 0, blick: -1, schutz: 0, tot: false, todZeit: 0, blitze: [], angriffe: 0, folge: 0, takt: 0, serie: 0, vy: 0 };
  return z;
}

function setzePhase(b, p) {
  const d = ZAUBER_PHASEN[p];
  const mitteX = b.x + b.w / 2, unten = b.y + b.h;
  b.phase = p; b.leben = b.max = d.leben; b.titel = d.titel;
  b.w = d.w; b.h = d.h; b.x = mitteX - b.w / 2; b.y = unten - b.h;
}

function bewegeZauberer(b, dt, spiel) {
  const h = spiel.held;
  const { von, bis } = spiel.welt.arena;
  const boden = spiel.welt.arena.boden ?? b.bodenY;
  b.bodenArena = boden;
  b.uhr -= dt; b.takt -= dt;
  b.schutz = Math.max(0, b.schutz - dt);
  for (const z of b.blitze) {
    z.uhr -= dt;
    if (z.phase === 'warn' && z.uhr <= 0) { z.phase = 'schlag'; z.uhr = 0.28; spiel.klang('bosstreffer'); spiel.staub(z.x, boden, 8, '#fff3a0'); }
    else if (z.phase === 'schlag' && z.uhr <= 0) z.phase = 'weg';
    if (z.phase === 'schlag' && !h.tot && Math.abs(h.x + h.w / 2 - z.x) < 30) spiel.heldGetroffen();
  }
  b.blitze = b.blitze.filter((z) => z.phase !== 'weg');
  const hx = h.x + h.w / 2, hy = h.y + h.h / 2, mitte = b.x + b.w / 2;
  if (b.tot) {
    // Aufklärung: der kleine Zauberer sitzt da, erzählt kurz und spaziert dann nach rechts davon
    b.todZeit += dt;
    b.y = Math.min(boden - b.h, b.y + 300 * dt);
    if (b.todZeit > 5) { b.blick = 1; b.x += 90 * dt; }
    return;
  }
  const gleite = (zx, zy, tempo) => {
    const dx = zx - b.x, dy = zy - b.y, d = Math.hypot(dx, dy);
    if (d > 1) { const s = Math.min(d, tempo * dt); b.x += (dx / d) * s; b.y += (dy / d) * s; }
    return d;
  };
  const kugel = (art, winkel, tempo, extra = {}) => {
    const sx = mitte + b.blick * b.w * 0.4, sy = b.y + b.h * 0.35;
    const a = Math.atan2(hy - sy, hx - sx) + winkel;
    spiel.geschosse.push({ art, abwehrbar: true, x: sx, y: sy, r: 12, schwer: 0, vx: Math.cos(a) * tempo, vy: Math.sin(a) * tempo, leben: 4, ...extra });
  };
  if (b.zustand !== 'verwandeln') b.blick = hx > mitte ? 1 : -1;
  switch (b.zustand) {
    case 'schlaeft': break;
    case 'start': if (b.uhr <= 0) { b.zustand = 'zaubern'; b.uhr = 0.9; } break;
    case 'verwandeln':
      if (b.uhr <= 0) {
        setzePhase(b, b.phase + 1);
        if (b.phase === 2) { b.zustand = 'fliegen'; b.uhr = 2.4; b.takt = 0.8; }
        else { b.zustand = 'schweben'; b.uhr = 1.4; }
      }
      break;
    // ----- Gestalt 1: Zauberer -----
    case 'zaubern':
      if (b.uhr <= 0) {
        for (const w of [-0.28, 0, 0.28]) kugel('magie', w, 280);
        spiel.klang('wurf');
        b.zustand = 'puste'; b.uhr = 1.7;
      }
      break;
    case 'puste': if (b.uhr <= 0) { b.zustand = 'weg'; b.uhr = 0.35; } break;
    case 'weg':
      if (b.uhr <= 0) {
        // Taucht an einer anderen Stelle wieder auf – möglichst weit weg von Theo
        const plaetze = [von + 2 * T, (von + bis) / 2 - b.w / 2, bis - 2 * T - b.w];
        plaetze.sort((p, q) => Math.abs(q + b.w / 2 - hx) - Math.abs(p + b.w / 2 - hx));
        b.x = plaetze[Math.random() < 0.7 ? 0 : 1];
        b.zustand = 'auftauchen'; b.uhr = 0.35;
      }
      break;
    case 'auftauchen': if (b.uhr <= 0) { b.zustand = 'zaubern'; b.uhr = 0.8; } break;
    // ----- Gestalt 2: Feuerdrache -----
    case 'fliegen': {
      const t = spiel.uhr();
      gleite((von + bis) / 2 - b.w / 2 + Math.sin(t * 0.9) * (bis - von) * 0.35, boden - 6 * T + Math.sin(t * 2.4) * 16, 260);
      if (b.takt <= 0) {
        b.takt = b.leben === 1 ? 0.55 : 0.8;
        spiel.geschosse.push({ art: 'feuer', abwehrbar: true, x: mitte, y: b.y + b.h * 0.7, r: 12, schwer: 700, vx: Math.sign(hx - mitte) * (60 + Math.random() * 120), vy: 60, leben: 4 });
        spiel.klang('wurf');
      }
      if (b.uhr <= 0) { b.zustand = 'zielen'; b.uhr = 0.75; }
      break;
    }
    case 'zielen':
      gleite(hx - b.w / 2, boden - 6 * T, 420);
      if (b.uhr <= 0) { b.zustand = 'sturz'; b.vy = 300; }
      break;
    case 'sturz':
      b.vy += 2600 * dt; b.y += b.vy * dt;
      if (b.y + b.h >= boden) { b.y = boden - b.h; b.zustand = 'keucht'; b.uhr = b.leben === 1 ? 1.9 : 2.3; spiel.klang('stampf'); spiel.staub(mitte, boden, 16, '#b6acc9'); }
      break;
    case 'keucht': if (b.uhr <= 0) { b.zustand = 'fliegen'; b.uhr = 2.4; b.takt = 0.6; } break;
    // ----- Gestalt 3: Elementargeist (alle Kräfte der Endgegner) -----
    case 'schweben':
      gleite(hx - b.w / 2 + Math.sin(spiel.uhr()) * 140, boden - 6.4 * T, 220);
      if (b.uhr <= 0) {
        const arten = ['blitz', 'steine', 'tinte'];
        b.zustand = arten[b.folge % 3]; b.folge++;
        b.serie = b.zustand === 'blitz' ? 4 : b.zustand === 'steine' ? 5 : 1; b.takt = 0.2; b.uhr = 3;
      }
      break;
    case 'blitz':
      if (b.serie > 0 && b.takt <= 0) { b.blitze.push({ x: hx, phase: 'warn', uhr: 0.75 }); b.serie--; b.takt = 0.55; }
      if (b.serie <= 0 && !b.blitze.length) naechsterAngriff(b);
      break;
    case 'steine':
      if (b.serie > 0 && b.takt <= 0) {
        const x = b.serie === 5 ? hx : von + 40 + Math.random() * (bis - von - 80);
        spiel.geschosse.push({ art: 'stein', abwehrbar: false, x, y: boden - 9 * T, bodenY: boden, r: 16, schwer: 1500, vx: 0, vy: 0, leben: 4, warte: 0.7 });
        b.serie--; b.takt = 0.25;
      }
      if (b.serie <= 0 && b.uhr <= 1.4) naechsterAngriff(b);
      break;
    case 'tinte':
      if (b.serie > 0) {
        spiel.tinte?.(mitte, b.y + b.h / 2);
        for (const w of [-0.3, 0, 0.3]) kugel('tinte', w, 330, { r: 13 });
        // und von der Seite rollt eine Kokosnuss heran
        const links = hx > (von + bis) / 2;
        spiel.geschosse.push({ art: 'kokos', abwehrbar: true, x: links ? von + 20 : bis - 20, y: boden - 30, r: 14, schwer: 0, vx: links ? 420 : -420, vy: 0, leben: 4 });
        spiel.klang('wurf'); b.serie = 0;
      }
      if (b.uhr <= 1.6) naechsterAngriff(b);
      break;
    case 'muede':
      gleite(b.x, boden - b.h, 300);
      if (b.uhr <= 0) { b.zustand = 'schweben'; b.uhr = 1.2; }
      break;
  }
  b.x = Math.max(von + 6, Math.min(bis - b.w - 6, b.x));
}

function naechsterAngriff(b) {
  b.angriffe++;
  if (b.angriffe % 2 === 0) { b.zustand = 'muede'; b.uhr = b.leben === 1 ? 2.0 : 2.4; }
  else { b.zustand = 'schweben'; b.uhr = 0.9; }
}

const zaubererVerwundbar = (b) => !b.tot && ['puste', 'keucht', 'muede'].includes(b.zustand);

function zaubererGetroffen(b, spiel, art) {
  if (b.tot || b.schutz > 0) return false;
  if (!zaubererVerwundbar(b)) { b.schutz = 0.15; spiel.klang('abprall'); return false; }
  b.leben--; b.schutz = 1.0;
  spiel.klang('bosstreffer');
  if (b.leben > 0) {
    if (b.phase === 1) { b.zustand = 'weg'; b.uhr = 0.3; }
    else if (b.phase === 2) { b.zustand = 'fliegen'; b.uhr = 2.2; b.takt = 0.8; }
    else { b.zustand = 'schweben'; b.uhr = 1.2; }
    return true;
  }
  if (b.phase < 3) {
    // Verwandlung!
    b.zustand = 'verwandeln'; b.uhr = 2.2; b.schutz = 2.2; b.blitze = [];
    spiel.klang('erscheint');
    for (let i = 0; i < 3; i++) spiel.staub(b.x + b.w / 2, b.y + b.h / 2, 10, ['#c9a8ff', '#ffd23f', '#ff8fa3'][i]);
    return true;
  }
  // Endgültig besiegt: wird wieder zum kleinen Zauberer
  setzePhase(b, 1); b.titel = ZAUBER_PHASEN[1].titel;
  b.tot = true; b.blitze = []; b.zustand = 'besiegt';
  spiel.bossBesiegt();
  return true;
}

/** Zauberer Zappelbart: lila Mantel mit Sternen, Spitzhut, langer zappelnder Bart, Zauberstab. */
function zaubererBild(ctx, zeit, { zauber = 0, puste = false, froh = false, traurig = false } = {}) {
  // Mantel
  ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(-26, -50, -16, -70); ctx.lineTo(16, -70); ctx.quadraticCurveTo(26, -50, 30, 0); ctx.closePath();
  fuelle(ctx, '#6a3fb0');
  for (const [x, y] of [[-14, -20], [10, -40], [16, -12]]) stern(ctx, x, y, 4, '#ffd23f');
  // Kopf
  kreis(ctx, 0, -80, 15, '#f5d3b3');
  // Bart (zappelt!)
  ctx.beginPath(); ctx.moveTo(-13, -78);
  for (let i = 0; i <= 6; i++) ctx.lineTo(-10 + i * 0.6 + Math.sin(zeit * 9 + i) * 3, -70 + i * 7);
  ctx.quadraticCurveTo(0, -20 + Math.sin(zeit * 9) * 3, 6 + Math.sin(zeit * 9 + 6) * 3, -28);
  for (let i = 6; i >= 0; i--) ctx.lineTo(10 - i * 0.6 + Math.sin(zeit * 9 + i + 1) * 3, -70 + i * 7);
  ctx.lineTo(13, -78); ctx.closePath(); fuelle(ctx, '#f4f4f8');
  // Augen
  if (puste || traurig) { for (const x of [-6, 6]) { ctx.strokeStyle = UMRISS; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, -82, 3.5, traurig ? Math.PI * 1.1 : 0.2, traurig ? Math.PI * 1.9 : Math.PI - 0.2, traurig); ctx.stroke(); } }
  else { auge(ctx, -6, -83, 3.5, 4, 1, 0); auge(ctx, 6, -83, 3.5, 4, 1, 0); if (!froh) { boeseBrauen(ctx, -6, -89, 6); boeseBrauen(ctx, 6, -89, 6); } }
  // Hut
  ctx.beginPath(); ctx.moveTo(-24, -92); ctx.lineTo(24, -92); ctx.lineTo(6, -132); ctx.quadraticCurveTo(14, -140, 20, -136); ctx.lineTo(-2, -132); ctx.closePath(); fuelle(ctx, '#6a3fb0');
  stern(ctx, 2, -108, 5, '#ffd23f');
  // Zauberstab
  ctx.strokeStyle = UMRISS; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(22, -40); ctx.lineTo(34, -84); ctx.stroke();
  ctx.strokeStyle = '#8a5a35'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(22, -40); ctx.lineTo(34, -84); ctx.stroke();
  if (zauber > 0) { ctx.fillStyle = `rgba(200,160,255,${0.3 + zauber * 0.4})`; ctx.beginPath(); ctx.arc(34, -88, 14 + zauber * 10 + Math.sin(zeit * 20) * 3, 0, 7); ctx.fill(); }
  stern(ctx, 34, -88, 7, '#ffe14a');
  if (puste) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 3; i++) { const t = (zeit + i / 3) % 1; ctx.beginPath(); ctx.arc(18 + t * 20, -78 - t * 20, 3 + t * 4, 0, 7); ctx.fill(); } }
}

/** Feuerdrache (mit Zauberhut und Bart – man erkennt ihn noch!). */
function drachenBild(ctx, zeit, { fluegel = 0, keucht = false } = {}) {
  // Flügel
  const f = Math.sin(fluegel) * 0.5;
  for (const r of [-1, 1]) {
    ctx.save(); ctx.translate(r * 20, -70); ctx.rotate(r * (-0.6 + f));
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 70, -40); ctx.lineTo(r * 60, -8); ctx.lineTo(r * 74, 10); ctx.lineTo(r * 40, 6); ctx.closePath(); fuelle(ctx, '#c4553f');
    ctx.restore();
  }
  // Körper
  ctx.beginPath(); ctx.ellipse(-6, -42, 50, 34, 0, 0, 7); fuelle(ctx, '#e8663f');
  ctx.fillStyle = '#ffcf7a'; ctx.beginPath(); ctx.ellipse(0, -34, 28, 20, 0, 0, 7); ctx.fill();
  // Schwanz
  ctx.strokeStyle = UMRISS; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-50, -40); ctx.quadraticCurveTo(-80, -20 + Math.sin(zeit * 4) * 8, -70, -60); ctx.stroke();
  ctx.strokeStyle = '#e8663f'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-50, -40); ctx.quadraticCurveTo(-80, -20 + Math.sin(zeit * 4) * 8, -70, -60); ctx.stroke();
  // Beine
  for (const x of [-24, 14]) { rundesRechteck(ctx, x, -16, 18, 16, 6); fuelle(ctx, '#c4553f'); }
  // Kopf
  ctx.beginPath(); ctx.ellipse(46, -70, 28, 22, 0.2, 0, 7); fuelle(ctx, '#e8663f');
  kreis(ctx, 66, -64, 3, UMRISS, false);
  if (keucht) {
    ctx.beginPath(); ctx.moveTo(60, -56); ctx.quadraticCurveTo(70, -40, 64, -34); ctx.lineTo(58, -54); ctx.closePath(); fuelle(ctx, '#ff8fa3');
    for (const x of [36, 50]) { ctx.strokeStyle = UMRISS; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 4, -78); ctx.lineTo(x + 4, -74); ctx.moveTo(x - 4, -74); ctx.lineTo(x + 4, -78); ctx.stroke(); }
  } else { auge(ctx, 44, -76, 5, 6, 1, 0); boeseBrauen(ctx, 44, -84, 8); }
  // Bart und Hut
  ctx.beginPath(); ctx.moveTo(40, -54); ctx.quadraticCurveTo(46, -24 + Math.sin(zeit * 9) * 4, 52, -54); ctx.closePath(); fuelle(ctx, '#f4f4f8');
  ctx.beginPath(); ctx.moveTo(26, -86); ctx.lineTo(58, -90); ctx.lineTo(38, -124); ctx.closePath(); fuelle(ctx, '#6a3fb0');
  stern(ctx, 40, -100, 4, '#ffd23f');
}

/** Elementargeist: wirbelnder Geist mit Bart; um ihn kreisen Wasser, Stein, Blitz und Kokosnuss. */
function geistBild(ctx, zeit, { muede = false } = {}) {
  const g = ctx.createRadialGradient(0, -70, 10, 0, -70, 70);
  g.addColorStop(0, '#f1e6ff'); g.addColorStop(1, '#9d7be0');
  ctx.fillStyle = g; ctx.strokeStyle = UMRISS; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-54, -70); ctx.quadraticCurveTo(-56, -130, 0, -132); ctx.quadraticCurveTo(56, -130, 54, -70);
  for (let i = 0; i <= 6; i++) ctx.lineTo(54 - i * 18, -20 + (i % 2 ? -14 : 0) + Math.sin(zeit * 5 + i) * 5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (muede) { for (const x of [-18, 18]) { ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.beginPath(); for (let a = 0; a < 11; a += 0.5) ctx.lineTo(x + Math.cos(a + zeit * 6) * a * 0.7, -86 + Math.sin(a + zeit * 6) * a * 0.7); ctx.stroke(); } }
  else { auge(ctx, -18, -88, 9, 10, 1, 0.2); auge(ctx, 18, -88, 9, 10, 1, 0.2); boeseBrauen(ctx, -18, -100, 11); boeseBrauen(ctx, 18, -100, 11); }
  ctx.beginPath(); ctx.moveTo(-22, -66); ctx.quadraticCurveTo(0, -10 + Math.sin(zeit * 9) * 6, 22, -66); ctx.closePath(); fuelle(ctx, '#f4f4f8');
  ctx.beginPath(); ctx.moveTo(-34, -124); ctx.lineTo(34, -124); ctx.lineTo(6, -176); ctx.closePath(); fuelle(ctx, '#6a3fb0');
  stern(ctx, 2, -146, 6, '#ffd23f');
  const kreisend = [['#7fc4ff', 'wasser'], ['#8c8f9c', 'stein'], ['#ffe14a', 'blitz'], ['#7a4a28', 'kokos']];
  kreisend.forEach(([farbe], i) => {
    const a = zeit * 1.8 + (i * Math.PI) / 2;
    kreis(ctx, Math.cos(a) * 78, -76 + Math.sin(a) * 30, 11, farbe);
  });
}

function zeichneZauberer(ctx, b, zeit) {
  const boden = b.bodenArena ?? b.bodenY;
  if (b.phase === 2 && b.zustand === 'zielen') {
    ctx.fillStyle = 'rgba(43,35,56,.3)';
    ctx.beginPath(); ctx.ellipse(b.x + b.w / 2, boden - 3, 40 + Math.sin(zeit * 12) * 6, 9, 0, 0, 7); ctx.fill();
  }
  for (const z of b.blitze) {
    if (z.phase === 'warn') {
      ctx.fillStyle = Math.floor(zeit * 12) % 2 ? 'rgba(255,225,74,.85)' : 'rgba(255,170,40,.5)';
      ctx.beginPath(); ctx.ellipse(z.x, boden - 2, 30, 8, 0, 0, 7); ctx.fill();
    } else {
      const pfad = () => { ctx.beginPath(); ctx.moveTo(z.x, boden - 9 * T); let y = boden - 9 * T, i = 0; while (y < boden) { y += 44; ctx.lineTo(z.x + (i++ % 2 ? 16 : -16), Math.min(y, boden)); } };
      ctx.strokeStyle = '#fff6a8'; ctx.lineWidth = 12; ctx.lineJoin = 'round'; pfad(); ctx.stroke();
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; pfad(); ctx.stroke();
    }
  }
  if (b.schutz > 0.2 && b.zustand !== 'verwandeln' && Math.floor(b.schutz * 16) % 2 === 0) return;
  const mx = b.x + b.w / 2;
  ctx.save(); ctx.translate(mx, b.y + b.h);
  if (b.zustand === 'weg') ctx.globalAlpha = Math.max(0, b.uhr / 0.35);
  if (b.zustand === 'auftauchen') ctx.globalAlpha = 1 - Math.max(0, b.uhr / 0.35);
  if (b.zustand === 'verwandeln') {
    // wirbelt immer schneller und leuchtet
    ctx.rotate(Math.sin(zeit * 30) * 0.2);
    ctx.fillStyle = 'rgba(255,240,200,.6)'; ctx.beginPath(); ctx.arc(0, -b.h / 2, 60 + Math.sin(zeit * 20) * 10, 0, 7); ctx.fill();
  }
  ctx.scale(b.blick, 1);
  if (b.phase === 1) zaubererBild(ctx, zeit, { zauber: b.zustand === 'zaubern' ? 1 - Math.max(0, b.uhr) : 0, puste: b.zustand === 'puste', traurig: b.tot });
  else if (b.phase === 2) {
    // Vor dem Sturzflug: der Drache zittert und senkt den Kopf – statt eines Pfeils
    if (b.zustand === 'zielen') { ctx.translate(Math.sin(zeit * 50) * 3, 0); ctx.rotate(0.3); }
    drachenBild(ctx, zeit, { fluegel: zeit * (b.zustand === 'keucht' ? 2 : 12), keucht: b.zustand === 'keucht' });
  }
  else geistBild(ctx, zeit, { muede: b.zustand === 'muede' });
  ctx.restore();
  if (zaubererVerwundbar(b)) {
    for (let i = 0; i < 3; i++) { const a = zeit * 4 + (i * Math.PI * 2) / 3; stern(ctx, mx + Math.cos(a) * 40, b.y - 14 + Math.sin(a) * 8, 7, '#ffd23f'); }
  }
  if (b.tot && b.todZeit < 5 && b.todZeit > 0.6) {
    const text = 'Oh je … ich wollte doch nur nicht mehr allein sein. Komm mit, ich erkläre dir alles!';
    ctx.font = '600 16px Fredoka, ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const bw = 360, bx = mx - bw / 2, by = b.y - 70;
    ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = UMRISS; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, 50, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = UMRISS; ctx.fillText(text.slice(0, 48), mx, by + 21); ctx.fillText(text.slice(48), mx, by + 41);
  }
}

/** Figuren für den Epilog: alte Bekannte, ganz friedlich. */
export function zeichneFigur(ctx, art, x, boden, zeit) {
  const b = { x: 0, y: 0, w: 0, h: 0, blick: -1, schutz: 0, tot: false, froh: true, leben: 3, panzer: 0, lauf: zeit, blitze: [], arme: [], puste: 0, roll: 0, todZeit: 0 };
  ctx.save(); ctx.translate(x, boden);
  if (art === 'zauberer') { ctx.scale(-1, 1); zaubererBild(ctx, zeit, { froh: true }); }
  else {
    const masse = { maulwurf: [70, 70, 'werfen'], eule: [76, 66, 'aufsteigen'], krabbe: [100, 70, 'laufen'], krake: [100, 90, 'schwimmen'], golem: [110, 110, 'laufen'], grolli: [120, 76, 'schweben'] }[art];
    if (masse) {
      Object.assign(b, { art, x: -masse[0] / 2, y: -masse[1], w: masse[0], h: masse[1], zustand: masse[2], normH: masse[1], hoehe: 1, bodenY: 0 });
      if (art === 'grolli') ctx.translate(0, -50 + Math.sin(zeit * 2) * 6);
      zeichneBoss(ctx, b, zeit);
    }
  }
  ctx.restore();
}

// ---------- Verteiler: ein Ort für alle Endgegner ----------
const BOSSE = {
  maulwurf: { neu: neuerMaulwurf, bewege: bewegeMaulwurf, oben: maulwurfOben, getroffen: maulwurfGetroffen, zeichne: zeichneMaulwurf,
    koerper: maulwurfOben, gefaehrlich: (b) => maulwurfOben(b) && b.schutz <= 0 },
  eule: { neu: neueEule, bewege: bewegeEule, oben: euleOben, getroffen: euleGetroffen, zeichne: zeichneEule,
    koerper: (b) => !b.tot && b.zustand !== 'schlaeft',
    gefaehrlich: (b) => !b.tot && b.schutz <= 0 && !['schlaeft', 'steckt', 'start'].includes(b.zustand) },
  krabbe: { neu: neueKrabbe, bewege: bewegeKrabbe, oben: (b) => !b.tot && b.zustand === 'steckt', getroffen: krabbeGetroffen, zeichne: zeichneKrabbe,
    koerper: (b) => !b.tot && b.zustand !== 'schlaeft',
    gefaehrlich: (b) => !b.tot && b.schutz <= 0 && !['schlaeft', 'steckt', 'start', 'schlag', 'autsch', 'rollen'].includes(b.zustand) },
  zauberer: { neu: neuerZauberer, bewege: bewegeZauberer, oben: zaubererVerwundbar, getroffen: zaubererGetroffen, zeichne: zeichneZauberer,
    koerper: (b) => !b.tot && !['schlaeft', 'weg', 'verwandeln'].includes(b.zustand),
    gefaehrlich: (b) => !b.tot && b.schutz <= 0 && b.phase > 1 && !['schlaeft', 'start', 'keucht', 'muede', 'verwandeln'].includes(b.zustand) },
  grolli: { neu: neuerGrolli, bewege: bewegeGrolli, oben: (b) => !b.tot && b.zustand === 'muede', getroffen: grolliGetroffen, zeichne: zeichneGrolli,
    koerper: (b) => !b.tot && b.zustand !== 'schlaeft',
    gefaehrlich: (b) => !b.tot && b.schutz <= 0 && !['schlaeft', 'start', 'muede'].includes(b.zustand) },
  golem: { neu: neuerGolem, bewege: bewegeGolem, oben: (b) => !b.tot && b.zustand === 'benommen', getroffen: golemGetroffen, zeichne: zeichneGolem,
    koerper: (b) => !b.tot && b.zustand !== 'schlaeft',
    gefaehrlich: (b) => !b.tot && b.schutz <= 0 && !['schlaeft', 'start', 'benommen'].includes(b.zustand) },
  krake: { neu: neueKrake, bewege: bewegeKrake, oben: (b) => !b.tot && b.zustand === 'muede', getroffen: krakeGetroffen, zeichne: zeichneKrake,
    koerper: (b) => !b.tot && b.zustand !== 'schlaeft',
    gefaehrlich: (b) => !b.tot && b.schutz <= 0 && !['schlaeft', 'muede', 'start'].includes(b.zustand) },
};
export const neuerBoss = (b) => BOSSE[b.art].neu(b);
export const bewegeBoss = (b, dt, spiel) => BOSSE[b.art].bewege(b, dt, spiel);
/** Kann man ihm gerade auf den Kopf springen? */
export const bossOben = (b) => BOSSE[b.art].oben(b);
/** Prallt ein Pfeil an ihm ab bzw. trifft er ihn? */
export const bossKoerper = (b) => BOSSE[b.art].koerper(b);
/** Tut eine Berührung gerade weh? */
export const bossGefaehrlich = (b) => BOSSE[b.art].gefaehrlich(b);
/** art: 'stampf' | 'schwert' | 'pfeil'. Gibt true zurück, wenn es ein Treffer war. */
export const bossGetroffen = (b, spiel, art) => BOSSE[b.art].getroffen(b, spiel, art);
export const zeichneBoss = (ctx, b, zeit) => BOSSE[b.art].zeichne(ctx, b, zeit);

export function stern(ctx, x, y, r, farbe) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  fuelle(ctx, farbe, true, 2);
}

/** Feindliche Geschosse (Eicheln, Erdklumpen). */
export function zeichneGeschoss(ctx, s, zeit) {
  if (s.art === 'feuer' || s.art === 'magie') {
    const feuer = s.art === 'feuer';
    ctx.fillStyle = feuer ? 'rgba(255,150,40,.45)' : 'rgba(200,160,255,.45)';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 6 + Math.sin(zeit * 30) * 2, 0, 7); ctx.fill();
    kreis(ctx, s.x, s.y, s.r, feuer ? '#ff7a2f' : '#a77bea');
    kreis(ctx, s.x - 3, s.y - 3, s.r * 0.45, feuer ? '#ffe14a' : '#f1e6ff', false);
    return;
  }
  if (s.art === 'tropfen') {
    ctx.fillStyle = '#7fc4ff'; ctx.strokeStyle = UMRISS; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s.x, s.y - 12); ctx.quadraticCurveTo(s.x + 8, s.y, s.x, s.y + 6); ctx.quadraticCurveTo(s.x - 8, s.y, s.x, s.y - 12); ctx.fill(); ctx.stroke();
    return;
  }
  if (s.art === 'tinte') {
    ctx.fillStyle = '#2a1a3a';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
    for (let i = 0; i < 3; i++) { const a = zeit * 6 + i * 2.1; kreis(ctx, s.x + Math.cos(a) * s.r * 0.9, s.y + Math.sin(a) * s.r * 0.9, 5, '#2a1a3a', false); }
    kreis(ctx, s.x - 4, s.y - 4, 3, 'rgba(255,255,255,.5)', false);
    return;
  }
  if (s.art === 'kokos' || s.art === 'stein') {
    if (s.bodenY && !s.harmlos && s.y < s.bodenY - 20) {
      // Schatten am Boden: Hier fällt gleich etwas herunter! Wird größer, je näher es kommt.
      const blink = Math.floor(zeit * 10) % 2 === 0;
      const nahe = Math.max(0, Math.min(1, 1 - (s.bodenY - s.y) / (16 * T)));
      ctx.fillStyle = blink ? 'rgba(43,35,56,.45)' : 'rgba(232,70,59,.5)';
      ctx.beginPath(); ctx.ellipse(s.x, s.bodenY - 2, 12 + nahe * 14, 4 + nahe * 3, 0, 0, 7); ctx.fill();
      if (s.warte > 0) return;
    }
    if (s.art === 'stein') {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(zeit * 3);
      ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; ctx.lineTo(Math.cos(a) * s.r * (i % 2 ? 0.85 : 1), Math.sin(a) * s.r * (i % 2 ? 0.85 : 1)); }
      ctx.closePath(); fuelle(ctx, '#8c8f9c');
      ctx.fillStyle = '#b3b6c2'; ctx.beginPath(); ctx.ellipse(-4, -5, 5, 3, -0.4, 0, 7); ctx.fill();
      ctx.restore();
      return;
    }
    kokosnuss(ctx, s.x, s.y, s.r, zeit * (s.vx ? 10 * Math.sign(s.vx) : 3));
    return;
  }
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(zeit * 8);
  if (s.art === 'eichel') {
    ellipse(ctx, 0, 3, 7, 8, '#b8742f');
    rundesRechteck(ctx, -8, -8, 16, 8, 4); fuelle(ctx, '#6b4220', true, 2);
  } else if (s.art === 'feder') {
    ctx.rotate(-zeit * 8 + Math.atan2(s.vy, s.vx));
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(0, -8, 14, 0); ctx.quadraticCurveTo(0, 8, -14, 0); ctx.closePath();
    fuelle(ctx, '#b9c2cf', true, 2);
    ctx.strokeStyle = '#7d879b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.stroke();
  } else if (s.art === 'zapfen') {
    ellipse(ctx, 0, 0, 8, 12, '#8a5a35');
    ctx.strokeStyle = '#5a3820'; ctx.lineWidth = 2;
    for (const y of [-6, -1, 4]) { ctx.beginPath(); ctx.moveTo(-7, y); ctx.lineTo(0, y + 4); ctx.lineTo(7, y); ctx.stroke(); }
  } else {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const r = s.r * (i % 2 ? 0.8 : 1); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); fuelle(ctx, '#8a5a35');
    ctx.fillStyle = '#5cc64a'; ctx.fillRect(-4, -s.r, 8, 4);
  }
  ctx.restore();
}

/** Zeichnet einen Gegner für den Infokasten (eigene kleine Leinwand). */
export function zeichneVorschau(canvas, art, zeit = 0) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || 120, h = canvas.clientHeight || 100;
  canvas.width = w * dpr; canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  if (art === 'eule') {
    const b = { art, x: -38, y: -66, w: 76, h: 66, bodenY: 0, zustand: 'aufsteigen', uhr: 0, blick: 1, schutz: 0, tot: false };
    const s = Math.min(1.2, (h - 8) / 96);
    ctx.save(); ctx.translate(w / 2, h - 4); ctx.scale(s, s); ctx.translate(0, 0);
    zeichneBoss(ctx, b, zeit);
    ctx.restore();
    return;
  }
  if (art === 'zauberer') {
    const s = Math.min(1.2, (h - 8) / 150);
    ctx.save(); ctx.translate(w / 2, h - 4); ctx.scale(s, s); zaubererBild(ctx, zeit, {}); ctx.restore();
    return;
  }
  if (art === 'schluessel') { zeichneSchluessel(ctx, w / 2, h / 2, zeit); return; }
  if (art === 'feuerstatue') {
    const s = Math.min(1.2, (h - 8) / 100);
    ctx.save(); ctx.translate(w / 2, h - 4); ctx.scale(s, s); zeichneStatue(ctx, { x: 0, y: 0, blick: 1, uhr: (zeit % 2.6) }, zeit); ctx.restore();
    return;
  }
  if (art === 'grolli') {
    const b = { art, x: -60, y: -76, w: 120, h: 76, leben: 4, zustand: 'schweben', blitze: [], puste: 0, blick: 1, schutz: 0, tot: false };
    const s = Math.min(1, (h - 8) / 110);
    ctx.save(); ctx.translate(w / 2, h - 4); ctx.scale(s, s);
    zeichneBoss(ctx, b, zeit);
    ctx.restore();
    return;
  }
  if (art === 'golem') {
    const b = { art, x: -55, y: -110, w: 110, h: 110, normH: 110, leben: 3, zustand: 'benommen', lauf: zeit, roll: 0, blick: 1, schutz: 0, tot: false };
    const s = Math.min(1, (h - 8) / 150);
    ctx.save(); ctx.translate(w / 2, h - 4); ctx.scale(s, s);
    zeichneBoss(ctx, b, zeit);
    ctx.restore();
    return;
  }
  if (art === 'krake') {
    const b = { art, x: -50, y: -90, w: 100, h: 90, leben: 3, zustand: 'schwimmen', arme: [], puste: 0, blick: 1, schutz: 0, tot: false };
    const s = Math.min(1, (h - 8) / 160);
    ctx.save(); ctx.translate(w / 2, h - 4); ctx.scale(s, s);
    zeichneBoss(ctx, b, zeit);
    ctx.restore();
    return;
  }
  if (art === 'krabbe') {
    const b = { art, x: -50, y: -70, w: 100, h: 70, panzer: 2, leben: 3, zustand: 'laufen', lauf: zeit, blick: 1, schutz: 0, tot: false };
    const s = Math.min(1, (h - 8) / 150);
    ctx.save(); ctx.translate(w / 2, h - 4); ctx.scale(s, s);
    zeichneBoss(ctx, b, zeit);
    ctx.restore();
    return;
  }
  if (art === 'maulwurf') {
    const b = { art, x: -35, y: -70, w: 70, h: 70, bodenY: 0, hoehe: 1, zustand: 'werfen', uhr: 0, blick: 1, schutz: 0, tot: false };
    const s = Math.min(1.3, (h - 8) / 118);
    ctx.save(); ctx.translate(w / 2, h - 4); ctx.scale(s, s);
    zeichneBoss(ctx, b, zeit);
    ctx.restore();
    return;
  }
  if (art === 'strom') {
    ctx.save(); ctx.translate(w / 2, 0); zeichneStrom(ctx, { x: 0, oben: 6, unten: h - 4 }, zeit); ctx.restore();
    return;
  }
  if (art === 'hauchwolke') {
    ctx.save(); ctx.translate(w / 2 - 48, h / 2 - 16);
    ctx.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(zeit * 2));
    ctx.fillStyle = '#eef6ff'; ctx.strokeStyle = '#9fb7d6'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.ellipse(48, 16, 46, 16, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
    return;
  }
  if (art === 'broeckel') {
    const s = Math.min(1.6, (h - 8) / 60);
    ctx.save(); ctx.translate(w / 2, h - 4); ctx.scale(s, s); ctx.translate(-24, -44); malBroeckelAussen(ctx); ctx.restore();
    return;
  }
  if (art === 'station') {
    const s = Math.min(1.5, (h - 8) / 90);
    ctx.save(); ctx.translate(w / 2, h - 4); ctx.scale(s, s);
    zeichneStation(ctx, { x: 0, y: 0, art: Math.floor(zeit / 2) % 2 ? 'bogen' : 'ruestung', neu: 0 }, zeit, false, gegenstand);
    ctx.restore();
    return;
  }
  if (art === 'seil' || art === 'sandblock') {
    const s = Math.min(1.6, (h - 8) / 70);
    ctx.save(); ctx.translate(w / 2, h - 4); ctx.scale(s, s);
    if (art === 'seil') zeichneSeil(ctx, { x: 0, oben: -66, offen: Math.floor(zeit / 2) % 2 === 1, laenge: 66 }, zeit);
    else { ctx.translate(-24, -48); malSandblockAussen(ctx); }
    ctx.restore();
    return;
  }
  if (HELFER_INFO[art]) {
    const s = Math.min(1.4, (h - 8) / 100);
    ctx.save(); ctx.translate(w / 2, h - 4); ctx.scale(s, s);
    zeichneFeder(ctx, { art, x: 0, y: 0, druck: 0, weg: 0 }, zeit);
    ctx.restore();
    return;
  }
  if (art === 'distel' || art === 'kristall') {
    const s = Math.min(2, (h - 6) / 50);
    ctx.save(); ctx.translate(w / 2 - 24 * s, h - 4 - 48 * s); ctx.scale(s, s); (art === 'kristall' ? malKristall : malDistel)(ctx); ctx.restore();
    return;
  }
  const typ = GEGNER[art];
  const s = Math.min(1.8, (h - 16) / (typ.groesse[1] + 22));
  ctx.save(); ctx.translate(w / 2, h - 8); ctx.scale(s, s);
  typ.zeichne(ctx, { lauf: zeit, amBoden: true, uhr: 1, wurf: 0, panzer: typ.panzer }, zeit);
  ctx.restore();
}
