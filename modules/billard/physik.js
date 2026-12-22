// ============================================================
//  BILLARD – Physik (ohne Anzeige)
//
//  Der Tisch ist 200 × 100 groß, eine Kugel hat den Radius 3,1.
//  Eine Kugel: { n, x, y, vx, vy, weg }   n = 0 ist die weiße, weg = versenkt
// ============================================================

export const B = 200, H = 100, R = 3.1;
export const VOLL = 470;                       // schnellster Stoß
const BREMSE = 21, LUFT = 0.42;                // Filz bremst
const BANDE = 0.78, STOSS = 0.955;

// Löcher: Eine Kugel fällt, wenn ihre Mitte näher als r am Lochmittelpunkt ist
export const LOECHER = [
  { x: -0.5, y: -0.5, r: 6.4 }, { x: B / 2, y: -3, r: 5.7 }, { x: B + 0.5, y: -0.5, r: 6.4 },
  { x: -0.5, y: H + 0.5, r: 6.4 }, { x: B / 2, y: H + 3, r: 5.7 }, { x: B + 0.5, y: H + 0.5, r: 6.4 },
];
// Wohin man zielt, um in ein Loch zu treffen
export const ZIELE = [[2.2, 2.2], [B / 2, 0], [B - 2.2, 2.2], [2.2, H - 2.2], [B / 2, H], [B - 2.2, H - 2.2]].map(([x, y]) => ({ x, y }));

// Banden als Strecken, mit schrägen Ecken an den Löchern
const E = 8.2, M = 6.6;
export const BANDEN = [];
for (const [y, a] of [[0, -1], [H, 1]]) {
  BANDEN.push([E, y, B / 2 - M, y], [B / 2 + M, y, B - E, y]);
  BANDEN.push([E, y, E - 5, y + 5 * a], [B - E, y, B - E + 5, y + 5 * a]);
  BANDEN.push([B / 2 - M, y, B / 2 - M + 1.5, y + 6 * a], [B / 2 + M, y, B / 2 + M - 1.5, y + 6 * a]);
}
for (const [x, a] of [[0, -1], [B, 1]]) {
  BANDEN.push([x, E, x, H - E], [x, E, x + 5 * a, E - 5], [x, H - E, x + 5 * a, H - E + 5]);
}

export const inBewegung = (kugeln) => kugeln.some((k) => !k.weg && (k.vx || k.vy));

/** Rechnet dt Sekunden weiter. melde(art, …) wird bei Stößen, Banden und Löchern aufgerufen. */
export function schritt(kugeln, dt, melde = () => {}) {
  let schnell = 0;
  for (const k of kugeln) if (!k.weg) schnell = Math.max(schnell, Math.abs(k.vx) + Math.abs(k.vy));
  if (!schnell) return;
  const n = Math.max(1, Math.ceil((schnell * dt) / 1.3));
  for (let i = 0; i < n; i++) teilschritt(kugeln, dt / n, melde);
}

function teilschritt(kugeln, dt, melde) {
  for (const k of kugeln) {
    if (k.weg || (!k.vx && !k.vy)) continue;
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    const v = Math.hypot(k.vx, k.vy);
    const neu = v - (BREMSE + LUFT * v) * dt;
    if (neu <= 1) k.vx = k.vy = 0;
    else { k.vx *= neu / v; k.vy *= neu / v; }
  }
  for (let i = 0; i < kugeln.length; i++) {
    const a = kugeln[i];
    if (a.weg) continue;
    for (let j = i + 1; j < kugeln.length; j++) {
      const b = kugeln[j];
      if (b.weg || (!a.vx && !a.vy && !b.vx && !b.vy)) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= 4 * R * R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      const tief = (2 * R - d) / 2 + 0.0005;
      a.x -= nx * tief; a.y -= ny * tief;
      b.x += nx * tief; b.y += ny * tief;
      const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (vn <= 0) continue;
      const p = (vn * (1 + STOSS)) / 2;
      a.vx -= p * nx; a.vy -= p * ny;
      b.vx += p * nx; b.vy += p * ny;
      melde('stoss', a, b, vn);
    }
  }
  for (const k of kugeln) {
    if (k.weg || (!k.vx && !k.vy)) continue;
    const loch = LOECHER.findIndex((l) => (k.x - l.x) ** 2 + (k.y - l.y) ** 2 < l.r * l.r);
    if (loch >= 0 || k.x < -R || k.x > B + R || k.y < -R || k.y > H + R) {
      const l = loch >= 0 ? loch : LOECHER.reduce((best, q, i) => (Math.hypot(k.x - q.x, k.y - q.y) < Math.hypot(k.x - LOECHER[best].x, k.y - LOECHER[best].y) ? i : best), 0);
      k.weg = true;
      k.vx = k.vy = 0;
      melde('loch', k, l);
      continue;
    }
    if (k.x > R && k.x < B - R && k.y > R && k.y < H - R) continue;
    for (const [x1, y1, x2, y2] of BANDEN) {
      const ex = x2 - x1, ey = y2 - y1;
      const t = Math.max(0, Math.min(1, ((k.x - x1) * ex + (k.y - y1) * ey) / (ex * ex + ey * ey)));
      const dx = k.x - x1 - t * ex, dy = k.y - y1 - t * ey;
      const d = Math.hypot(dx, dy);
      if (d >= R || d === 0) continue;
      const nx = dx / d, ny = dy / d;
      k.x = x1 + t * ex + nx * (R + 0.0005);
      k.y = y1 + t * ey + ny * (R + 0.0005);
      const vn = k.vx * nx + k.vy * ny;
      if (vn >= 0) continue;
      const tx = k.vx - vn * nx, ty = k.vy - vn * ny;
      k.vx = tx * 0.96 - vn * nx * BANDE;
      k.vy = ty * 0.96 - vn * ny * BANDE;
      melde('bande', k, -vn);
    }
  }
}

/** kraft 0…1 → Geschwindigkeit */
export const tempo = (kraft) => 26 + (VOLL - 26) * kraft ** 1.6;

/** Wohin läuft die weiße Kugel? Gibt { x, y, kugel } am ersten Treffpunkt zurück. */
export function strahl(kugeln, x, y, winkel) {
  const dx = Math.cos(winkel), dy = Math.sin(winkel);
  let t = Infinity, kugel = null;
  if (dx > 1e-6) t = Math.min(t, (B - R - x) / dx);
  if (dx < -1e-6) t = Math.min(t, (R - x) / dx);
  if (dy > 1e-6) t = Math.min(t, (H - R - y) / dy);
  if (dy < -1e-6) t = Math.min(t, (R - y) / dy);
  t = Math.max(0, t);
  for (const k of kugeln) {
    if (k.weg || k.n === 0) continue;
    const ox = k.x - x, oy = k.y - y;
    const vor = ox * dx + oy * dy;
    if (vor <= 0) continue;
    const quer2 = ox * ox + oy * oy - vor * vor;
    if (quer2 >= 4 * R * R) continue;
    const treff = vor - Math.sqrt(4 * R * R - quer2);
    if (treff < t) { t = Math.max(0, treff); kugel = k; }
  }
  return { x: x + dx * t, y: y + dy * t, kugel };
}
