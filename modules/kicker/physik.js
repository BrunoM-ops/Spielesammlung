// ============================================================
//  KICKER – Physik, Figuren und Computergegner (ohne Anzeige)
//
//  Das Feld ist 200 × 112 groß. Team 0 spielt nach rechts, Team 1 nach links.
//  Jedes Team hat vier Stangen; alle vier werden zusammen verschoben
//  (lage von -1 bis 1), damit man mit einem Finger spielen kann.
//
//  Spiel: { ball: { x, y, vx, vy }, lage: [0, 0], tempo: [0, 0], stangen: [ … ], ruhig, tor }
// ============================================================

export const B = 200, H = 112, BALL = 3;
export const TOR = 26;                                   // halbe Torbreite
const MITTE = H / 2;
export const FUSS = { tief: 1.9, breit: 3.1 };           // halbe Maße einer Figur
export const SCHUSSZEIT = 0.2, PAUSE = 0.34;
const REICHWEITE = 9.5;

// Aufbau: Team, Figuren, Abstand der Figuren, Weg nach oben/unten
const AUFBAU = [
  [0, 1, 0, 24], [0, 2, 40, 30], [1, 3, 32, 18], [0, 3, 32, 18],
  [1, 3, 32, 18], [0, 3, 32, 18], [1, 2, 40, 30], [1, 1, 0, 24],
];

export function neuesFeld() {
  return {
    ball: { x: B / 2, y: MITTE, vx: 0, vy: 0 },
    lage: [0, 0], tempo: [0, 0], ruhig: 0, tor: null,
    stangen: AUFBAU.map(([team, zahl, abstand, weg], i) => ({ team, zahl, abstand, weg, x: 12.5 + i * 25, schuss: 1, wartet: 0, gehoben: 0 })),
  };
}

/** Anstoß: Der Ball rollt langsam zu einem Team. */
export function anstoss(f, zu, zufall = Math.random) {
  Object.assign(f.ball, { x: B / 2, y: MITTE + (zufall() - 0.5) * 50, vx: (zu === 0 ? -1 : 1) * 42, vy: (zufall() - 0.5) * 46 });
  f.ruhig = 0;
  f.tor = null;
}

export const figurY = (f, s, i) => MITTE + (i - (s.zahl - 1) / 2) * s.abstand + f.lage[s.team] * s.weg;
const richtung = (team) => (team === 0 ? 1 : -1);

/** Schießen: eine Stange oder (ohne Angabe) alle Stangen des Teams. */
export function schiesse(f, team, nur = null) {
  let los = false;
  for (const s of f.stangen) {
    if (s.team !== team || (nur && s !== nur) || s.schuss < PAUSE) continue;
    s.schuss = 0;
    los = true;
  }
  return los;
}

/** Steht der Ball vor einer Figur dieser Stange? Gibt den seitlichen Versatz zurück oder null. */
export function vorDemFuss(f, s, reichweite = REICHWEITE) {
  const u = (f.ball.x - s.x) * richtung(s.team);
  if (u < -2 || u > reichweite) return null;
  for (let i = 0; i < s.zahl; i++) {
    const v = f.ball.y - figurY(f, s, i);
    if (Math.abs(v) < FUSS.breit + BALL * 0.8) return v;
  }
  return null;
}

/** Rechnet dt Sekunden weiter. wunsch = [lage0, lage1], schnell = [Tempo0, Tempo1] der Stangen. */
export function schritt(f, dt, wunsch, schnell, melde = () => {}) {
  for (const t of [0, 1]) {
    const alt = f.lage[t], ziel = Math.max(-1, Math.min(1, wunsch[t]));
    const d = Math.max(-schnell[t] * dt, Math.min(schnell[t] * dt, ziel - alt));
    f.lage[t] = alt + d;
    f.tempo[t] = d / dt;
  }
  const b = f.ball;
  const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 1.2));
  for (let i = 0; i < n && f.tor === null; i++) teil(f, dt / n, melde);
}

function teil(f, dt, melde) {
  const b = f.ball;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const v = Math.hypot(b.vx, b.vy);
  const faktor = Math.min(1, 320 / (v || 1)) * (1 - 0.22 * dt);
  b.vx *= faktor;
  b.vy *= faktor;

  // Damit es flott bleibt, rollt der Ball immer langsam auf die nächste Stange zu
  if (Math.abs(b.vx) < 38) b.vx += (b.vx < 0 ? -1 : 1) * 60 * dt;

  // Wände oben und unten; die Ränder sind leicht schräg, damit der Ball nicht liegen bleibt
  if (b.y < BALL) { b.y = BALL; if (b.vy < 0) { melde('wand', -b.vy); b.vy *= -0.75; } }
  if (b.y > H - BALL) { b.y = H - BALL; if (b.vy > 0) { melde('wand', b.vy); b.vy *= -0.75; } }
  if (b.y < 9) b.vy += 34 * dt;
  if (b.y > H - 9) b.vy -= 34 * dt;

  // Stirnseiten mit Tor
  const imTor = Math.abs(b.y - MITTE) < TOR - 1.2;
  for (const [vorn, seite, team] of [[b.x, -1, 1], [B - b.x, 1, 0]]) {
    if (vorn >= BALL) continue;
    if (imTor || vorn < 0) {
      b.y = Math.max(MITTE - TOR + BALL, Math.min(MITTE + TOR - BALL, b.y));
      if (vorn < -BALL) { f.tor = team; melde('tor', team); return; }
    } else {
      b.x = seite < 0 ? BALL : B - BALL;
      if (b.vx * seite > 0) { melde('wand', Math.abs(b.vx)); b.vx *= -0.75; }
    }
  }

  let nah = false;
  for (const s of f.stangen) {
    const r = richtung(s.team);
    s.schuss += dt;
    const u = (b.x - s.x) * r;
    // Kommt der Ball von hinten, klappen die eigenen Figuren hoch und lassen ihn durch
    const durch = u < 1.5 && b.vx * r > 8 && u > -42;
    s.gehoben += ((durch ? 1 : 0) - s.gehoben) * Math.min(1, dt * 14);
    if (Math.abs(u) > 14) continue;
    if (s.schuss < SCHUSSZEIT * 0.6) {
      const seitlich = vorDemFuss(f, s);
      if (seitlich !== null && b.vx * r < 120) {
        b.vx = r * (195 + Math.random() * 60);
        b.vy = (seitlich / (FUSS.breit + BALL)) * 105 + f.tempo[s.team] * s.weg * 0.3 + (Math.random() - 0.5) * 24;
        b.x = Math.max(b.x * r, (s.x + r * 3) * r) * r;
        f.ruhig = 0;
        melde('schuss', s.team);
        continue;
      }
    }
    if (durch) continue;
    for (let i = 0; i < s.zahl; i++) {
      const fy = figurY(f, s, i);
      const nx = Math.max(-FUSS.tief, Math.min(FUSS.tief, b.x - s.x)), ny = Math.max(-FUSS.breit, Math.min(FUSS.breit, b.y - fy));
      let dx = b.x - s.x - nx, dy = b.y - fy - ny;
      let d = Math.hypot(dx, dy);
      if (d >= BALL) continue;
      if (d < 1e-4) { dx = b.x >= s.x ? 1 : -1; dy = 0; d = 1e-4; b.x = s.x + dx * (FUSS.tief + BALL); } else { dx /= d; dy /= d; b.x += dx * (BALL - d); b.y += dy * (BALL - d); }
      const fv = f.tempo[s.team] * s.weg;
      const vn = b.vx * dx + (b.vy - fv) * dy;
      const feder = dx * r > 0.5 ? 1.22 : 1.7;   // vorn wird der Ball fast gestoppt, damit man ihn schießen kann
      if (vn < 0) { b.vx -= feder * vn * dx; b.vy -= feder * vn * dy; if (vn < -25) melde('figur', -vn); }
      nah = true;
    }
  }

  // Liegt der Ball fest, wackelt der Tisch ein bisschen
  f.ruhig = Math.hypot(b.vx, b.vy) < 16 || (nah && Math.abs(b.vx) < 10) ? f.ruhig + dt : Math.max(0, f.ruhig - 2 * dt);
  if (f.ruhig > 1.3) {
    f.ruhig = 0;
    b.vx += (Math.random() < 0.5 ? -1 : 1) * (28 + Math.random() * 22);
    b.vy += (MITTE - b.y) * 0.5 + (Math.random() - 0.5) * 40;
    melde('wackeln');
  }
}

// ============================================================
//  SCHIESSEN VON ALLEIN und COMPUTER
// ============================================================
/** Schießt, sobald der Ball kurz vor einer Figur liegt. warte = Reaktionszeit in Sekunden. */
export function schiesseVonAllein(f, team, dt, warte) {
  let los = false;
  for (const s of f.stangen) {
    if (s.team !== team) continue;
    if (vorDemFuss(f, s, 7.5) !== null && f.ball.vx * richtung(team) < 60) {
      s.wartet += dt;
      if (s.wartet > warte) { los = schiesse(f, team, s) || los; s.wartet = 0; }
    } else s.wartet = Math.max(0, s.wartet - dt * 0.5);
  }
  return los;
}

export const COMPUTER = {
  1: { schnell: 1.1, fehler: 9, warte: 0.2, zielt: 0 },
  2: { schnell: 1.7, fehler: 6, warte: 0.12, zielt: 0.5 },
  3: { schnell: 2.6, fehler: 3.5, warte: 0.05, zielt: 1 },
};

/** Wohin schiebt der Computer seine Stangen? */
export function computerLage(f, team, stufe, zeit) {
  const k = COMPUTER[stufe], r = richtung(team), b = f.ball;
  // Wichtig ist die Stange, die den Ball als nächste vor sich hat
  let s = null, nah = Infinity;
  for (const q of f.stangen) {
    if (q.team !== team) continue;
    const u = (b.x - q.x) * r;
    if (u > -2 && u < nah) { nah = u; s = q; }
  }
  if (!s) return f.lage[team];
  let y = b.y;
  if (b.vx * r < -20) {
    y += b.vy * Math.min(0.7, nah / Math.abs(b.vx));
    if (y < BALL) y = 2 * BALL - y;
    if (y > H - BALL) y = 2 * (H - BALL) - y;
  }
  y += k.fehler * (0.65 * Math.sin(zeit * 1.7 + team * 2) + 0.35 * Math.sin(zeit * 3.9 + 1));
  if (nah < 9 && k.zielt) {
    // etwas neben den Ball stellen, damit er Richtung Tor fliegt
    const weit = team === 0 ? B - b.x : b.x;
    const quer = ((MITTE - b.y) / Math.max(20, weit)) * 220;
    y -= k.zielt * Math.max(-3.8, Math.min(3.8, (quer / 105) * (FUSS.breit + BALL)));
  }
  // Figur mit dem kürzesten Weg nehmen
  let beste = f.lage[team], weg = Infinity;
  for (let i = 0; i < s.zahl; i++) {
    const l = (y - MITTE - (i - (s.zahl - 1) / 2) * s.abstand) / s.weg;
    const g = Math.max(-1, Math.min(1, l)), kosten = Math.abs(g - f.lage[team]) + Math.abs(l - g) * 6;
    if (kosten < weg) { weg = kosten; beste = g; }
  }
  return beste;
}
