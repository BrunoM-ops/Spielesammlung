// ============================================================
//  JUMP & RUN – kleine Zeichenhelfer für den Comic-Stil
//  Alles wird mit Code gezeichnet (keine Bilddateien):
//  klare Farben, dicke dunkle Umrisse, ein heller Glanz.
// ============================================================

export const UMRISS = '#2b2338';
export const LINIE = 3;

/** Füllt den aktuellen Pfad und zieht den Comic-Umriss. */
export function fuelle(ctx, farbe, umriss = true, breite = LINIE) {
  ctx.fillStyle = farbe;
  ctx.fill();
  if (umriss) {
    ctx.lineWidth = breite;
    ctx.strokeStyle = UMRISS;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

export function kreis(ctx, x, y, r, farbe, umriss = true) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  fuelle(ctx, farbe, umriss);
}

export function ellipse(ctx, x, y, rx, ry, farbe, umriss = true, drehung = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), drehung, 0, Math.PI * 2);
  fuelle(ctx, farbe, umriss);
}

export function rundesRechteck(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
}

/** Dicker Strich mit Umriss (für Arme, Beine, Stöcke). */
export function glied(ctx, x1, y1, x2, y2, dicke, farbe) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = UMRISS;
  ctx.lineWidth = dicke + LINIE * 2 - 1;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = farbe;
  ctx.lineWidth = dicke;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

/** Comic-Auge: weiß mit Pupille und Glanzpunkt. */
export function auge(ctx, x, y, rx, ry, blickX = 1, blickY = 0, zu = false) {
  if (zu) {
    ctx.strokeStyle = UMRISS; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - rx, y); ctx.quadraticCurveTo(x, y + ry * 0.6, x + rx, y); ctx.stroke();
    return;
  }
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  fuelle(ctx, '#fff', true, 2);
  const pr = Math.min(rx, ry) * 0.5;
  kreis(ctx, x + blickX * rx * 0.35, y + blickY * ry * 0.3, pr, UMRISS, false);
  kreis(ctx, x + blickX * rx * 0.35 - pr * 0.35, y + blickY * ry * 0.3 - pr * 0.4, pr * 0.35, '#fff', false);
}

/** Weicher Schatten unter Figuren. */
export function bodenSchatten(ctx, x, y, breite) {
  ctx.fillStyle = 'rgba(40, 30, 60, .18)';
  ctx.beginPath();
  ctx.ellipse(x, y, breite / 2, breite / 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---------- Münze ----------
export function muenze(ctx, x, y, t, groesse = 1) {
  const dreh = Math.cos(t * 4 + x * 0.01);
  const rx = 11 * groesse * Math.max(0.18, Math.abs(dreh));
  const ry = 13 * groesse;
  ellipse(ctx, x, y, rx, ry, dreh > 0 ? '#ffc928' : '#f0a81c', true);
  if (rx > 5) {
    ellipse(ctx, x, y, rx * 0.55, ry * 0.6, dreh > 0 ? '#ffe27a' : '#ffc928', false);
    ctx.fillStyle = '#fff8';
    ctx.beginPath(); ctx.ellipse(x - rx * 0.35, y - ry * 0.4, rx * 0.18, ry * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------- Ausrüstungsgegenstände (aus den Kisten) ----------
export function gegenstand(ctx, art, x, y, t) {
  const schweben = Math.sin(t * 3) * 3;
  ctx.save();
  ctx.translate(x, y + schweben);
  // Leuchten
  const leuchten = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
  leuchten.addColorStop(0, 'rgba(255,250,200,.8)');
  leuchten.addColorStop(1, 'rgba(255,250,200,0)');
  ctx.fillStyle = leuchten;
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();

  if (art === 'ruestung') {
    // Helm mit Federbusch
    ctx.beginPath(); ctx.moveTo(-6, -14); ctx.quadraticCurveTo(4, -30, 16, -22); ctx.quadraticCurveTo(6, -20, 2, -12); ctx.closePath();
    fuelle(ctx, '#e8463b');
    ctx.beginPath(); ctx.arc(0, 0, 15, Math.PI, 0); ctx.lineTo(15, 6); ctx.lineTo(-15, 6); ctx.closePath();
    fuelle(ctx, '#c9d3df');
    rundesRechteck(ctx, -16, 2, 32, 7, 3); fuelle(ctx, '#9aa7b8');
    ctx.fillStyle = '#fff9'; ctx.beginPath(); ctx.ellipse(-6, -7, 4, 6, -0.5, 0, 7); ctx.fill();
  } else if (art === 'bogen') {
    ctx.rotate(-0.5);
    ctx.lineWidth = 7; ctx.strokeStyle = UMRISS; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-8, 0, 18, -1.2, 1.2); ctx.stroke();
    ctx.lineWidth = 4; ctx.strokeStyle = '#a9672e';
    ctx.beginPath(); ctx.arc(-8, 0, 18, -1.2, 1.2); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(-8 + 18 * Math.cos(-1.2), 18 * Math.sin(-1.2)); ctx.lineTo(-8 + 18 * Math.cos(1.2), 18 * Math.sin(1.2)); ctx.stroke();
    pfeilForm(ctx, -2, 0, 0, '#a9672e', '#e8463b');
  } else if (art === 'dreifach') {
    for (const w of [-0.45, 0, 0.45]) pfeilForm(ctx, -10, 0, w - 0.5, '#f2c230', '#3aa0e8');
    kreis(ctx, -10, 0, 5, '#f2c230');
  } else if (art === 'bonus') {
    muenze(ctx, 0, 0, t, 1.3);
  } else if (art === 'halbherz') {
    const herzPfad = () => { ctx.beginPath(); ctx.moveTo(0, 16); ctx.bezierCurveTo(-25, 0, -18, -20, 0, -9); ctx.bezierCurveTo(18, -20, 25, 0, 0, 16); ctx.closePath(); };
    herzPfad(); ctx.fillStyle = '#efe9f2'; ctx.fill();
    ctx.save(); herzPfad(); ctx.clip(); ctx.fillStyle = '#f4a0a8'; ctx.fillRect(-30, -30, 30, 60); ctx.restore();
    herzPfad(); ctx.lineWidth = 3; ctx.strokeStyle = UMRISS; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, 16); ctx.setLineDash([4, 3]); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
}

/** Pfeil von (x,y) aus in Richtung w (Bogenmaß). */
export function pfeilForm(ctx, x, y, w, schaft = '#a9672e', feder = '#e8463b', laenge = 30) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(w);
  glied(ctx, 0, 0, laenge, 0, 3, schaft);
  ctx.beginPath(); ctx.moveTo(laenge + 9, 0); ctx.lineTo(laenge - 2, -6); ctx.lineTo(laenge - 2, 6); ctx.closePath();
  fuelle(ctx, '#d7dde6', true, 2.5);
  ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(6, -6); ctx.lineTo(10, 0); ctx.lineTo(6, 6); ctx.closePath();
  fuelle(ctx, feder, true, 2);
  ctx.restore();
}
