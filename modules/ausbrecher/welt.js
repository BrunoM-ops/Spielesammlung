// ============================================================
//  AUSBRECHER – Spielwelt und Physik
//  (Ball, Schläger, Steine, Extras – ohne Zeichnen und ohne Menüs)
//
//  Das Spielfeld ist immer 984 × 780 „Spielpunkte“ groß und wird
//  zum Zeichnen passend auf den Bildschirm skaliert.
// ============================================================

import { LEVELS } from './level.js';

export const W = 984;
export const H = 780;
export const SPALTEN = 12;
export const STEIN_B = 80;
export const STEIN_H = 30;
export const X0 = 12;            // linker Rand der Steine
export const Y0 = 56;            // oberer Rand der Steine
export const SCHLAEGER_Y = H - 66;  // etwas höher, damit unten Luft bleibt
export const SCHLAEGER_H = 16;

const BREITE = { normal: 132, breit: 204, schmal: 82 };
// Hardcore: man startet schmal, „Breit“ bringt nur die normale Breite, „Schmal“ macht noch kleiner
const BREITE_HARDCORE = { normal: 82, breit: 132, schmal: 58 };
const BALL_R = { normal: 9, mini: 5 };
const MAX_BAELLE = 12;

// ---------- Steinarten ----------
const ARTEN = {
  H: { typ: 'hart', hp: 2, punkte: 20 },
  S: { typ: 'sehrhart', hp: 3, punkte: 40 },
  M: { typ: 'metall', hp: Infinity, punkte: 0 },
  X: { typ: 'spreng', hp: 1, punkte: 30 },
  '*': { typ: 'schatz', hp: 1, punkte: 25 },
};

// ---------- Extras (fallen aus Steinen) ----------
//  gut: true = hilft, false = ärgert (rote Kapsel)
//  dauer in Sekunden (0 = sofort / bis zum Ballverlust)
export const EXTRAS = {
  breit:   { name: 'Breit',     text: 'Der Balken wird breiter.',                 gut: true,  dauer: 20, gewicht: 3,   dos: 'B' },
  mehr:    { name: 'Mehrball',  text: 'Jeder Ball teilt sich in drei.',           gut: true,  dauer: 0,  gewicht: 2,   dos: 'M' },
  langsam: { name: 'Langsam',   text: 'Der Ball fliegt langsamer.',               gut: true,  dauer: 12, gewicht: 2,   dos: 'L' },
  kleber:  { name: 'Kleber',    text: 'Der Ball bleibt kleben. Loslassen schießt.', gut: true, dauer: 15, gewicht: 2,  dos: 'K' },
  laser:   { name: 'Laser',     text: 'Der Balken schießt von allein nach oben.', gut: true,  dauer: 10, gewicht: 2,   dos: 'Z' },
  feuer:   { name: 'Feuerball', text: 'Der Ball fliegt durch alle Steine.',       gut: true,  dauer: 7,  gewicht: 1,   dos: 'F' },
  netz:    { name: 'Netz',      text: 'Ein Netz unten fängt den Ball einmal auf.', gut: true, dauer: 0,  gewicht: 1.5, dos: 'N' },
  leben:   { name: 'Extraleben', text: 'Ein Leben mehr.',                         gut: true,  dauer: 0,  gewicht: 0.6, dos: '+' },
  schmal:  { name: 'Schmal',    text: 'Der Balken wird schmaler.',                gut: false, dauer: 20, gewicht: 2,   dos: 'S' },
  schnell: { name: 'Schnell',   text: 'Der Ball wird schneller.',                 gut: false, dauer: 12, gewicht: 2,   dos: 'T' },
  umkehr:  { name: 'Umkehr',    text: 'Links und rechts sind vertauscht!',        gut: false, dauer: 10, gewicht: 1.5, dos: 'U' },
  mini:    { name: 'Mini-Ball', text: 'Der Ball wird winzig.',                    gut: false, dauer: 12, gewicht: 1,   dos: 'W' },
};
// Diese heben sich gegenseitig auf
const GEGENTEIL = { breit: 'schmal', schmal: 'breit', langsam: 'schnell', schnell: 'langsam' };

// ---------- Schwierigkeit ----------
export const STUFEN = {
  1: { name: 'Leicht', tempo: 360, leben: 5, ungluecksFaktor: 0.4, chance: 0.18 },
  2: { name: 'Normal', tempo: 430, leben: 3, ungluecksFaktor: 1,   chance: 0.15 },
  3: { name: 'Schwer', tempo: 520, leben: 1, ungluecksFaktor: 1.3, chance: 0.13 },
  // erst nach allen 8 Leveln: schmaler Balken, schnellerer Ball
  4: { name: 'Hardcore', tempo: 580, leben: 1, ungluecksFaktor: 1.3, chance: 0.15, hardcore: true },
};

const zufall = (a, b) => a + Math.random() * (b - a);

/** Baut die Welt für ein Level. steine = gespeicherte Treffer (zum Weiterspielen). */
export function erstelleWelt(levelIdx, stufe, gemerkteSteine = null) {
  const level = LEVELS[levelIdx];
  const steine = [];
  level.karte.forEach((zeile, r) => {
    [...zeile].forEach((z, c) => {
      if (z === '.' || z === ' ') return;
      const art = ARTEN[z] ?? { typ: 'normal', hp: 1, punkte: 10 };
      steine.push({ r, c, z, typ: art.typ, hp: art.hp, max: art.hp, punkte: art.punkte, blitz: 0, weg: false });
    });
  });
  if (gemerkteSteine) {
    const hp = new Map(gemerkteSteine.map(([r, c, h]) => [`${r},${c}`, h]));
    for (const s of steine) {
      if (s.typ === 'metall') continue;
      const h = hp.get(`${s.r},${s.c}`);
      if (h === undefined) s.weg = true; else s.hp = h;
    }
  }
  const raster = new Array(SPALTEN * 20).fill(null);
  steine.forEach((s) => { if (!s.weg) raster[s.r * SPALTEN + s.c] = s; });

  const cfg = STUFEN[stufe] ?? STUFEN[2];
  const breiten = cfg.hardcore ? BREITE_HARDCORE : BREITE;
  const welt = {
    levelIdx, stufe, cfg, breiten,
    steine, raster,
    schlaeger: { x: W / 2, b: breiten.normal, ziel: W / 2, kippen: 0 },
    baelle: [],
    extras: [],         // fallende Kapseln
    schuesse: [],       // Laserschüsse
    partikel: [],
    texte: [],          // schwebende Punkte und Comic-Wörter
    explosionen: [],    // Sprengsteine, die gleich zünden
    effekte: {},        // aktive Extras: name -> Restzeit
    netz: false,
    laserTakt: 0,
    beschleunigung: 0,  // wird mit jedem Schlägertreffer etwas schneller
    kette: 0,           // Steine hintereinander ohne Schlägerkontakt
    zeit: 0,
    wackeln: 0,
  };
  neuerBall(welt);
  return welt;
}

/** Steine, die noch zerstört werden müssen. */
export const restSteine = (welt) => welt.steine.filter((s) => !s.weg && s.typ !== 'metall').length;

/** Für den Zwischenstand: [Reihe, Spalte, Treffer übrig] aller Steine. */
export const merkeSteine = (welt) => welt.steine.filter((s) => !s.weg && s.typ !== 'metall').map((s) => [s.r, s.c, s.hp]);

/** Neuer Ball liegt auf dem Schläger. */
export function neuerBall(welt) {
  welt.baelle = [{ x: welt.schlaeger.x, y: SCHLAEGER_Y - BALL_R.normal, vx: 0, vy: 0, klebt: true, versatz: 0, spur: [] }];
}

export function tempo(welt) {
  let t = welt.cfg.tempo + welt.levelIdx * 14;
  if (welt.effekte.langsam) t *= 0.7;
  if (welt.effekte.schnell) t *= 1.35;
  return t * (1 + welt.beschleunigung);
}

export const ballRadius = (welt) => (welt.effekte.mini ? BALL_R.mini : BALL_R.normal);

/** Abschießen aller klebenden Bälle. */
export function abschiessen(welt) {
  const v = tempo(welt);
  let geschossen = false;
  for (const b of welt.baelle) {
    if (!b.klebt) continue;
    const rel = Math.max(-1, Math.min(1, b.versatz / (welt.schlaeger.b / 2)));
    const winkel = rel * 0.9 + (rel === 0 ? zufall(-0.25, 0.25) : 0);
    b.vx = Math.sin(winkel) * v;
    b.vy = -Math.cos(winkel) * v;
    b.klebt = false;
    geschossen = true;
  }
  return geschossen;
}

// ============================================================
//  EIN SCHRITT DER SIMULATION
//  eingabe: { ziel: x | null, richtung: -1/0/1 }
//  melde(art, daten): für Geräusche und Punkte
// ============================================================
export function schritt(welt, dt, eingabe, melde) {
  welt.zeit += dt;
  welt.wackeln = Math.max(0, welt.wackeln - dt * 3);

  // ---- Effekte laufen ab ----
  for (const [name, rest] of Object.entries(welt.effekte)) {
    if (rest === Infinity) continue;
    welt.effekte[name] = rest - dt;
    if (welt.effekte[name] <= 0) {
      delete welt.effekte[name];
      if (name === 'kleber') abschiessen(welt);
      melde('effektEnde', { name });
    }
  }

  // ---- Schläger bewegen ----
  const sch = welt.schlaeger;
  const B = welt.breiten;
  const zielB = welt.effekte.breit ? B.breit : welt.effekte.schmal ? B.schmal : B.normal;
  sch.b += (zielB - sch.b) * Math.min(1, dt * 10);
  const umkehr = !!welt.effekte.umkehr;
  const vorher = sch.x;
  if (eingabe.ziel !== null && eingabe.ziel !== undefined) {
    const ziel = umkehr ? W - eingabe.ziel : eingabe.ziel;
    sch.x += (ziel - sch.x) * Math.min(1, dt * 28);
  } else if (eingabe.richtung) {
    sch.x += (umkehr ? -eingabe.richtung : eingabe.richtung) * 820 * dt;
  }
  sch.x = Math.max(sch.b / 2 + 4, Math.min(W - sch.b / 2 - 4, sch.x));
  sch.kippen += ((sch.x - vorher) / Math.max(dt, 0.001) / 2000 - sch.kippen) * Math.min(1, dt * 12);

  // ---- Laser ----
  if (welt.effekte.laser) {
    welt.laserTakt -= dt;
    if (welt.laserTakt <= 0 && welt.baelle.some((b) => !b.klebt)) {
      welt.laserTakt = 0.32;
      welt.schuesse.push({ x: sch.x - sch.b / 2 + 10, y: SCHLAEGER_Y - 4 }, { x: sch.x + sch.b / 2 - 10, y: SCHLAEGER_Y - 4 });
      melde('laser');
    }
  }
  for (const s of welt.schuesse) {
    s.y -= 950 * dt;
    const st = steinBei(welt, s.x, s.y);
    if (st) { s.weg = true; triffStein(welt, st, melde, true); }
    if (s.y < 0) s.weg = true;
  }
  welt.schuesse = welt.schuesse.filter((s) => !s.weg);

  // ---- Bälle ----
  const r = ballRadius(welt);
  const v = tempo(welt);
  for (const b of welt.baelle) {
    if (b.klebt) {
      b.x = sch.x + b.versatz;
      b.y = SCHLAEGER_Y - r;
      continue;
    }
    // immer gleich schnell (Tempo-Extras wirken sofort)
    const jetzt = Math.hypot(b.vx, b.vy) || 1;
    b.vx *= v / jetzt;
    b.vy *= v / jetzt;
    const schritte = Math.max(1, Math.ceil((v * dt) / 4));
    const teil = dt / schritte;
    for (let i = 0; i < schritte && !b.weg && !b.klebt; i++) bewegeBall(welt, b, teil, r, melde);
    b.spur.push(b.x, b.y);
    if (b.spur.length > 16) b.spur.splice(0, 2);
  }
  const vorherAnzahl = welt.baelle.length;
  welt.baelle = welt.baelle.filter((b) => !b.weg);
  if (welt.baelle.length === 0 && vorherAnzahl > 0) melde('ballWeg');

  // ---- Sprengsteine zünden ----
  for (const e of welt.explosionen) {
    e.t -= dt;
    if (e.t > 0) continue;
    e.fertig = true;
    melde('explosion', { x: e.x, y: e.y });
    welt.wackeln = 1;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const n = welt.raster[(e.r + dr) * SPALTEN + (e.c + dc)];
        if (!n || n.weg || n.typ === 'metall' || e.c + dc < 0 || e.c + dc >= SPALTEN) continue;
        n.hp = 1;
        triffStein(welt, n, melde, true);
      }
    }
    for (let k = 0; k < 26; k++) {
      const w = Math.random() * Math.PI * 2;
      const g = zufall(80, 420);
      welt.partikel.push({ x: e.x, y: e.y, vx: Math.cos(w) * g, vy: Math.sin(w) * g, t: zufall(0.4, 0.9), max: 0.9, farbe: k % 3 ? 'X' : 'c', groesse: zufall(3, 7) });
    }
  }
  welt.explosionen = welt.explosionen.filter((e) => !e.fertig);

  // ---- Extras fallen ----
  for (const e of welt.extras) {
    e.y += 165 * dt;
    e.dreh += dt;
    if (e.y + 11 >= SCHLAEGER_Y && e.y - 11 <= SCHLAEGER_Y + SCHLAEGER_H && Math.abs(e.x - sch.x) <= sch.b / 2 + 22) {
      e.weg = true;
      nimmExtra(welt, e.art, melde);
    }
    if (e.y > H + 20) e.weg = true;
  }
  welt.extras = welt.extras.filter((e) => !e.weg);

  // ---- Partikel und Texte ----
  for (const p of welt.partikel) {
    p.t -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 600 * dt;
  }
  welt.partikel = welt.partikel.filter((p) => p.t > 0);
  if (welt.partikel.length > 400) welt.partikel.splice(0, welt.partikel.length - 400);
  for (const t of welt.texte) { t.t -= dt; t.y -= 40 * dt; }
  welt.texte = welt.texte.filter((t) => t.t > 0);
  for (const s of welt.steine) if (s.blitz > 0) s.blitz -= dt;
}

function bewegeBall(welt, b, dt, r, melde) {
  const sch = welt.schlaeger;
  const altY = b.y;
  b.x += b.vx * dt;
  b.y += b.vy * dt;

  // Wände
  if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx); melde('wand'); }
  if (b.x > W - r) { b.x = W - r; b.vx = -Math.abs(b.vx); melde('wand'); }
  if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy); melde('wand'); }

  // Schläger
  const links = sch.x - sch.b / 2 - r;
  const rechts = sch.x + sch.b / 2 + r;
  if (b.vy > 0 && b.y + r >= SCHLAEGER_Y && altY + r <= SCHLAEGER_Y + 6 && b.x >= links && b.x <= rechts) {
    const rel = Math.max(-1, Math.min(1, (b.x - sch.x) / (sch.b / 2)));
    const winkel = rel * 1.05; // bis etwa 60° zur Seite
    const v = Math.hypot(b.vx, b.vy);
    b.vx = Math.sin(winkel) * v;
    b.vy = -Math.cos(winkel) * v;
    b.y = SCHLAEGER_Y - r;
    welt.kette = 0;
    welt.beschleunigung = Math.min(0.22, welt.beschleunigung + 0.004);
    if (welt.effekte.kleber) {
      b.klebt = true;
      b.versatz = b.x - sch.x;
    }
    melde('schlaeger');
    return;
  }

  // Netz unten
  if (welt.netz && b.y + r >= H - 8 && b.vy > 0) {
    b.vy = -Math.abs(b.vy);
    b.y = H - 8 - r;
    welt.netz = false;
    melde('netz');
  }
  // Ball verloren
  if (b.y - r > H) { b.weg = true; return; }

  // Steine
  const c0 = Math.floor((b.x - r - X0) / STEIN_B);
  const c1 = Math.floor((b.x + r - X0) / STEIN_B);
  const r0 = Math.floor((b.y - r - Y0) / STEIN_H);
  const r1 = Math.floor((b.y + r - Y0) / STEIN_H);
  for (let zr = r0; zr <= r1; zr++) {
    for (let zc = c0; zc <= c1; zc++) {
      if (zr < 0 || zc < 0 || zc >= SPALTEN) continue;
      const s = welt.raster[zr * SPALTEN + zc];
      if (!s || s.weg) continue;
      const sx = X0 + zc * STEIN_B;
      const sy = Y0 + zr * STEIN_H;
      const nx = Math.max(sx, Math.min(b.x, sx + STEIN_B));
      const ny = Math.max(sy, Math.min(b.y, sy + STEIN_H));
      const dx = b.x - nx;
      const dy = b.y - ny;
      const d = Math.hypot(dx, dy);
      if (d >= r) continue;
      const durch = welt.effekte.feuer && s.typ !== 'metall';
      if (!durch) {
        // abprallen: an der Seite, an der der Ball am wenigsten tief steckt
        if (d > 0.001) {
          if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.sign(dx) * Math.abs(b.vx);
          else b.vy = Math.sign(dy) * Math.abs(b.vy);
          b.x = nx + (dx / d) * (r + 0.05);
          b.y = ny + (dy / d) * (r + 0.05);
        } else {
          b.vy = -b.vy;
          b.x -= b.vx * dt * 2;
          b.y -= b.vy * dt * 2;
        }
        steilGenug(b);
      }
      triffStein(welt, s, melde, false);
      if (!durch) return; // pro Teilschritt nur ein Abprall
    }
  }
}

/** Verhindert, dass der Ball fast waagerecht ewig hin und her fliegt. */
function steilGenug(b) {
  const v = Math.hypot(b.vx, b.vy);
  const min = v * 0.28;
  if (Math.abs(b.vy) < min) {
    b.vy = Math.sign(b.vy || -1) * min;
    b.vx = Math.sign(b.vx || 1) * Math.sqrt(v * v - min * min);
  }
}

function steinBei(welt, x, y) {
  const c = Math.floor((x - X0) / STEIN_B);
  const r = Math.floor((y - Y0) / STEIN_H);
  if (c < 0 || c >= SPALTEN || r < 0) return null;
  const s = welt.raster[r * SPALTEN + c];
  return s && !s.weg ? s : null;
}

export const steinMitte = (s) => ({ x: X0 + s.c * STEIN_B + STEIN_B / 2, y: Y0 + s.r * STEIN_H + STEIN_H / 2 });

function triffStein(welt, s, melde, vonLaser) {
  const m = steinMitte(s);
  s.blitz = 0.12;
  if (s.typ === 'metall') { melde('metall', m); return; }
  s.hp -= 1;
  if (s.hp > 0) { melde('hart', m); return; }

  // Stein ist kaputt
  s.weg = true;
  welt.raster[s.r * SPALTEN + s.c] = null;
  if (!vonLaser) welt.kette += 1;
  const faktor = Math.min(1 + Math.floor(Math.max(0, welt.kette - 1) / 3), 5);
  const punkte = s.punkte * faktor;
  melde('stein', { ...m, punkte, faktor, typ: s.typ });
  welt.texte.push({ x: m.x, y: m.y, text: `+${punkte}`, t: 0.8, max: 0.8, art: faktor > 1 ? 'kette' : 'punkte' });
  for (let k = 0; k < 10; k++) {
    welt.partikel.push({
      x: m.x + zufall(-30, 30), y: m.y + zufall(-10, 10), vx: zufall(-160, 160), vy: zufall(-220, 40),
      t: zufall(0.35, 0.7), max: 0.7, farbe: s.z, groesse: zufall(3, 6),
    });
  }
  if (s.typ === 'spreng') welt.explosionen.push({ r: s.r, c: s.c, x: m.x, y: m.y, t: 0.09 });

  // Extra fallen lassen?
  if (s.typ === 'schatz' || Math.random() < welt.cfg.chance) {
    welt.extras.push({ art: waehleExtra(welt, s.typ === 'schatz'), x: m.x, y: m.y, dreh: 0 });
  }
}

function waehleExtra(welt, nurGute) {
  const liste = Object.entries(EXTRAS)
    .filter(([, e]) => !nurGute || e.gut)
    .map(([name, e]) => [name, e.gut ? e.gewicht : e.gewicht * welt.cfg.ungluecksFaktor]);
  let summe = liste.reduce((a, [, g]) => a + g, 0) * Math.random();
  for (const [name, g] of liste) {
    summe -= g;
    if (summe <= 0) return name;
  }
  return 'breit';
}

function nimmExtra(welt, art, melde) {
  const e = EXTRAS[art];
  const sch = welt.schlaeger;
  if (GEGENTEIL[art]) delete welt.effekte[GEGENTEIL[art]];
  if (e.dauer) welt.effekte[art] = e.dauer;
  if (art === 'mehr') {
    const neu = [];
    for (const b of welt.baelle) {
      if (neu.length + welt.baelle.length >= MAX_BAELLE) break;
      const v = Math.hypot(b.vx, b.vy) || tempo(welt);
      const w = b.klebt ? -Math.PI / 2 : Math.atan2(b.vy, b.vx);
      for (const d of [-0.35, 0.35]) {
        neu.push({ x: b.x, y: b.y, vx: Math.cos(w + d) * v, vy: Math.sin(w + d) * v, klebt: false, versatz: 0, spur: [] });
      }
    }
    welt.baelle.push(...neu);
  }
  if (art === 'netz') welt.netz = true;
  welt.texte.push({ x: sch.x, y: SCHLAEGER_Y - 26, text: e.name + (e.gut ? '!' : ' …'), t: 1.1, max: 1.1, art: e.gut ? 'gut' : 'schlecht' });
  melde('extra', { art, gut: e.gut });
}
