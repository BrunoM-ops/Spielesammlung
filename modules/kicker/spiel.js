// ============================================================
//  KICKER – Ablauf und Bedienung
//
//  Start- und Speicherformat: siehe js/minispiele/rahmen.js
//    eigene Einstellungen: { tore: 3 | 5 | 10, schuss: 'allein' | 'selbst' }
//
//  Bedienung: Neben dem Tisch liegt auf jeder Seite ein Schieberegler für alle
//  eigenen Stangen, bei „Selbst schießen“ dazu ein Schussknopf. Allein gelten beide
//  Seiten für Rot (für Links- und Rechtshänder), hochkant liegt alles unten.
//  Auf dem Tisch selbst kann man auch schieben und zum Schießen tippen (gut für die Maus).
//  Zu zweit: quer spielt Spieler 1 links, Spieler 2 rechts; hochkant
//  unten und oben, dann liegt das iPad zwischen den beiden auf dem Tisch.
//  Tastatur: allein Pfeile + ok. Zu zweit: W/S + F gegen Pfeile + Enter,
//  oder zwei Gamepads (Stick + A).
// ============================================================

import { erstelleRahmen } from '../../js/minispiele/rahmen.js';
import { ton, rauschen, melodie } from '../../js/minispiele/klang.js';
import { erstelleSteuerung } from '../../js/input.js';
import * as P from './physik.js';
import * as O from './optiken.js';

const SPIELER_TEMPO = 9;                // so schnell folgen die Stangen dem Finger
let f = P.neuesFeld();
let tore = [0, 0];
let wunsch = [0, 0];                    // gewünschte Lage der Stangen je Team
let warte = 0, anstossZu = 0;           // Pause vor dem nächsten Anstoß
let zeit = 0, dreh = 0;
let letzterKlang = 0;
let teilchen = [];                      // Konfetti beim Tor
let mitte = { x: 0, y: 0 }, s = 1, hoch = false;
let bedienung = [];                     // je Seite { team, regler, knoepfe } – siehe groesse()
const finger = new Map();               // Finger → { art: 'regler' | 'schuss' | 'tisch', team, … }

const r = erstelleRahmen({
  gameId: 'kicker',
  name: 'Kicker',
  untertitel: { comic: 'Anpfiff!', edel: 'Der alte Holzkicker', dos: 'KICKER.EXE' },
  gegner: ['computer', 'zuzweit'],
  standard: { tore: 5, schuss: 'allein' },
  menue: [
    { id: 'tore', titel: 'Sieg bei', optionen: () => [[3, '3 Toren'], [5, '5 Toren'], [10, '10 Toren']] },
    {
      id: 'schuss', titel: 'Schießen', optionen: () => [['allein', 'Von allein'], ['selbst', 'Selbst schießen']],
      text: (e) => (e.schuss === 'allein' ? 'Die Figuren schießen, sobald der Ball vor ihnen liegt.' : 'Drück den runden Ball-Knopf am Rand, um zu schießen.'),
    },
  ],
  anleitung: (e) => [
    '<b>Bewegen:</b> Leg einen Finger auf den farbigen Schieber neben dem Tisch und schieb ihn hin und her. Alle deine Stangen bewegen sich mit.',
    '<b>Schießen:</b> „Von allein“ schießen die Figuren, sobald der Ball vor ihnen liegt. Bei „Selbst schießen“ drückst du dafür den runden Ball-Knopf. Mit der Maus klickst du einfach auf den Tisch.',
    '<b>Zielen:</b> Triffst du den Ball mit der Seite der Figur, fliegt er schräg. Schiebst du dabei, bekommt er noch mehr Drall.',
    ...(e.gegner === 'zuzweit' ? [
      '<b>Zu zweit:</b> Dreht das iPad hochkant und legt es zwischen euch: Einer spielt unten, einer oben. Quer spielt einer links und einer rechts.',
      '<b>Mit Tastatur:</b> W und S, Schuss mit F – gegen Pfeiltasten, Schuss mit Enter.'] : ['<b>Du bist Rot</b> und spielst nach rechts (hochkant: nach oben). Im Querformat kannst du die Schieber links und rechts benutzen, beide bewegen deine Stangen.']),
  ],
  klang(art, optik, v = 1) {
    const dos = optik === 'dos';
    if (art === 'schuss') { rauschen({ freq: 900, dauer: 0.05, laut: 0.35 }); ton({ freq: 260, bis: 130, dauer: 0.07, typ: dos ? 'square' : 'triangle', laut: dos ? 0.05 : 0.18 }); }
    else if (art === 'wand') ton({ freq: 190, bis: 120, dauer: 0.05, typ: dos ? 'square' : 'triangle', laut: 0.03 + 0.1 * v });
    else if (art === 'figur') ton({ freq: 520, bis: 400, dauer: 0.035, typ: dos ? 'square' : 'triangle', laut: 0.03 + 0.07 * v });
    else if (art === 'tor') { rauschen({ freq: 1100, guete: 0.4, dauer: 1.1, laut: 0.16 }); melodie([523, 659, 784, 1047], 0.09, { dauer: 0.18, typ: dos ? 'square' : 'triangle', laut: dos ? 0.05 : 0.12 }); }
    else if (art === 'pfiff') { ton({ freq: 2300, dauer: 0.22, typ: 'square', laut: 0.025 }); ton({ freq: 2350, dauer: 0.22, typ: 'square', laut: 0.025 }); }
  },
  vorschau() {
    groesse();
    f = P.neuesFeld();
    f.ball.y += 14;
    tore = [0, 0];
    teilchen = [];
  },
  neu() {
    groesse();
    tore = [0, 0];
    f = P.neuesFeld();
    bereiteAnstossVor(Math.random() < 0.5 ? 0 : 1, 1.8);
    if (r.spieler.length > 1 && !r.istComputer(1)) r.melde(hoch ? `${r.name(0)} unten, ${r.name(1)} oben` : `${r.name(0)} links, ${r.name(1)} rechts`, 'Bewegt eure Stangen mit dem Schieber auf eurer Seite.', 1.8);
    else r.melde('Los geht’s!', 'Du bist Rot. Bewege deine Stangen mit dem Schieber.', 1.8);
  },
  merke: () => (Math.max(...tore) < r.einst.tore ? { tore } : null),
  setzeFort(d) {
    groesse();
    tore = d.tore.slice();
    f = P.neuesFeld();
    bereiteAnstossVor(0, 1.4);
    r.melde(tore.join(' : '), 'Weiter geht’s!', 1.3);
  },
  kurz: (d) => `Stand ${d.tore.join(' : ')}`,
  rechne,
  zeichne,
  groesse,
});

// Zwei eigene Steuerungen für „Zu zweit“ an Tastatur oder Gamepads
const zweier = [
  erstelleSteuerung({ padNr: 0, tastenBelegung: { ArrowUp: null, ArrowDown: null, ArrowLeft: null, ArrowRight: null, Enter: null } }),
  erstelleSteuerung({ padNr: 1, tastenBelegung: { KeyW: null, KeyS: null, KeyA: null, KeyD: null, Space: null, KeyF: null, KeyX: null, KeyJ: null } }),
];
const zuZweit = () => r.spieler.length > 1 && !r.istComputer(1);

function schuss(team) {
  if (r.modus === 'spiel') P.schiesse(f, team);
}
for (const a of ['ok', 'extra']) {
  r.steuerung.bei(a, () => { if (!zuZweit()) schuss(0); });
  zweier.forEach((st, team) => st.bei(a, () => { if (zuZweit()) schuss(team); }));
}

const zwischen = (min, x, max) => Math.max(min, Math.min(max, x));

/** Verteilt den Platz: Tisch in die Mitte, Schieber und Schussknöpfe an den Rand. */
function groesse() {
  const fl = r.flaeche;
  hoch = r.bh > r.bw;
  const zwei = zuZweit(), selbst = r.einst.schuss === 'selbst';
  const lang = P.B + 2 * O.RAND + 3, kurz = P.H + 2 * (O.RAND + O.GRIFF);
  const rand = zwischen(76, (hoch ? fl.h : fl.w) * 0.1, 104);          // Platz für die Bedienung je Seite
  const radius = rand * 0.44, dick = rand * 0.76, luecke = 18;
  finger.clear();
  // Ein Regler ist ein Rechteck, in dem ein runder Griff (Durchmesser = dicke Seite) läuft
  if (hoch) {
    const oben = zwei ? rand : 0;                                       // allein nur unten
    s = Math.min((fl.h - oben - rand) / lang, fl.w / kurz);
    mitte = { x: fl.x + fl.w / 2, y: fl.y + oben + (fl.h - oben - rand) / 2 };
    const l = Math.min(320, fl.w - (selbst ? 4 * radius + 2 * luecke : 0));
    const leiste = (team, y) => ({
      team, regler: { x: mitte.x - l / 2, y: y - dick / 2, w: l, h: dick },
      knoepfe: selbst ? [-1, 1].map((v) => ({ x: mitte.x + v * (l / 2 + luecke + radius), y, r: radius })) : [],
    });
    const weg = (lang * s) / 2 + rand / 2;
    bedienung = [leiste(0, mitte.y + weg)];
    if (zwei) bedienung.push(leiste(1, mitte.y - weg));
  } else {
    s = Math.min((fl.w - 2 * rand) / lang, fl.h / kurz);
    mitte = { x: fl.x + fl.w / 2, y: fl.y + fl.h / 2 };
    const unten = selbst ? 2 * radius + luecke : 0;
    const l = Math.min(320, fl.h - unten - 8);
    const weg = (lang * s) / 2 + Math.min(90, (fl.w - lang * s) / 4);
    bedienung = [-1, 1].map((v, i) => {
      const x = mitte.x + v * weg, y = mitte.y - (l + unten) / 2;
      return {
        team: zwei ? i : 0, regler: { x: x - dick / 2, y, w: dick, h: l },
        knoepfe: selbst ? [{ x, y: y + l + luecke + radius, r: radius }] : [],
      };
    });
  }
}

// ============================================================
//  FINGER: Schieber = Stangen, Knopf = Schuss
// ============================================================
const entlang = (e) => (hoch ? e.clientX : e.clientY);
/** Mitte des Reglers und Weg des Griffs von der Mitte bis zum Anschlag. */
function reglerWeg(g) {
  return hoch ? { mitte: g.x + g.w / 2, weg: (g.w - g.h) / 2 } : { mitte: g.y + g.h / 2, weg: (g.h - g.w) / 2 };
}
function getroffen(e) {
  const px = e.clientX, py = e.clientY;
  for (const b of bedienung) {
    // rundherum etwas Spielraum, damit man nicht genau hinschauen muss
    const knopf = b.knoepfe.find((k) => Math.hypot(px - k.x, py - k.y) < k.r + 8);
    if (knopf) return { art: 'schuss', team: b.team, knopf };
    const g = b.regler;
    if (px > g.x - 14 && px < g.x + g.w + 14 && py > g.y - 8 && py < g.y + g.h + 8) {
      const { mitte: m, weg } = reglerWeg(g);
      // Griff angefasst: Er bleibt genau unter dem Finger. Sonst springt er zum Finger.
      const abstand = entlang(e) - (m + wunsch[b.team] * weg);
      return { art: 'regler', team: b.team, regler: g, wert: entlang(e), versatz: Math.abs(abstand) < Math.min(g.w, g.h) / 2 ? abstand : 0 };
    }
  }
  const team = !zuZweit() ? 0 : hoch ? (e.clientY > mitte.y ? 0 : 1) : (e.clientX < mitte.x ? 0 : 1);
  return { art: 'tisch', team, wert: entlang(e) };
}
r.leinwand.addEventListener('pointerdown', (e) => {
  if (r.modus !== 'spiel') return;
  const q = getroffen(e);
  finger.set(e.pointerId, q);
  try { r.leinwand.setPointerCapture(e.pointerId); } catch { /* egal */ }
  if (q.art === 'schuss' || (q.art === 'tisch' && r.einst.schuss === 'selbst')) schuss(q.team);
});
r.leinwand.addEventListener('pointermove', (e) => {
  const q = finger.get(e.pointerId);
  if (!q || q.art === 'schuss') return;
  // Auf dem Tisch reicht ein kurzer Weg; die Regler wertet folgeReglern() aus
  if (q.art === 'tisch') wunsch[q.team] = zwischen(-1, wunsch[q.team] + (entlang(e) - q.wert) / (P.H * s * 0.2), 1);
  q.wert = entlang(e);
});
for (const a of ['pointerup', 'pointercancel']) r.leinwand.addEventListener(a, (e) => finger.delete(e.pointerId));

/** In jedem Bild, damit der Griff auch nach einem Tor unter dem ruhenden Finger bleibt. */
function folgeReglern() {
  for (const q of finger.values()) {
    if (q.art !== 'regler') continue;
    const { mitte: m, weg } = reglerWeg(q.regler);
    wunsch[q.team] = zwischen(-1, (q.wert - q.versatz - m) / weg, 1);
  }
}

function tasten(dt) {
  const lies = (st) => { const g = st.gedrueckt; return hoch ? (g('rechts') - g('links')) || (g('hoch') - g('runter')) : g('runter') - g('hoch'); };
  const quellen = zuZweit() ? zweier : [r.steuerung];
  quellen.forEach((st, team) => { wunsch[team] = Math.max(-1, Math.min(1, wunsch[team] + lies(st) * dt * 2.6)); });
}

// ============================================================
//  ABLAUF
// ============================================================
function bereiteAnstossVor(zu, pause) {
  anstossZu = zu;
  warte = pause;
  wunsch = [0, 0];
  teilchen = [];
  Object.assign(f.ball, { x: P.B / 2, y: P.H / 2, vx: 0, vy: 0 });
  f.tor = null;
}

function zeigeStand() { r.zeigeStand([{ wert: tore[0] }, { wert: tore[1] }]); }

function rechne(dt) {
  zeit += dt;
  zeigeStand();
  tasten(dt);
  folgeReglern();
  for (const t of teilchen) { t.x += t.vx * dt; t.y += t.vy * dt; t.vx *= 0.97; t.vy *= 0.97; t.rest -= dt; }
  teilchen = teilchen.filter((t) => t.rest > 0);

  if (r.istComputer(1)) wunsch[1] = P.computerLage(f, 1, r.einst.stufe, zeit);
  const schnell = [SPIELER_TEMPO, r.istComputer(1) ? P.COMPUTER[r.einst.stufe].schnell : SPIELER_TEMPO];
  if (warte > 0) {
    // Der Ball liegt still (Anstoß oder Torjubel), die Stangen darf man schon bewegen
    warte -= dt;
    const ball = { ...f.ball };
    P.schritt(f, dt, wunsch, schnell);
    Object.assign(f.ball, ball);
    f.ruhig = 0;
    if (warte > 0) return;
    if (Math.max(...tore) >= r.einst.tore) { ende(); return; }
    P.anstoss(f, anstossZu);
    r.klinge('pfiff');
    return;
  }
  if (r.istComputer(1)) P.schiesseVonAllein(f, 1, dt, P.COMPUTER[r.einst.stufe].warte);
  if (r.einst.schuss === 'allein') {
    P.schiesseVonAllein(f, 0, dt, 0.06);
    if (zuZweit()) P.schiesseVonAllein(f, 1, dt, 0.06);
  }
  P.schritt(f, dt, wunsch, schnell, (art, wert) => {
    if (art === 'tor') return;
    if (art === 'schuss') r.klinge('schuss');
    else if (performance.now() - letzterKlang > 60) { letzterKlang = performance.now(); r.klinge(art, Math.min(1, (wert ?? 0) / 200)); }
  });
  dreh += (f.ball.vx * dt) / P.BALL;
  if (f.tor !== null) tor(f.tor);
}

function tor(team) {
  tore[team]++;
  r.klinge('tor');
  r.melde('TOR!', `${r.name(team)} trifft · ${tore[0]} : ${tore[1]}`, 1.5);
  const seite = team === 0 ? P.B : 0;
  const ball = { x: team === 0 ? P.B + 4 : -4, y: f.ball.y };
  bereiteAnstossVor(1 - team, 1.7);
  Object.assign(f.ball, ball);
  const farben = [O.TEAM[r.optik][team].hemd, '#ffffff', '#ffd23f'];
  teilchen = Array.from({ length: 46 }, (_, i) => ({
    x: seite, y: ball.y, vx: (team === 0 ? -1 : 1) * (15 + Math.random() * 95), vy: (Math.random() - 0.5) * 130,
    rest: 0.6 + Math.random() * 0.9, farbe: farben[i % 3], w: Math.random() * 3,
  }));
  zeigeStand();
  r.merke();
}

function ende() {
  const sieger = tore[0] > tore[1] ? 0 : 1;
  r.ende({ sieger, zahlen: tore.map((t, i) => [t, r.name(i)]), text: Math.min(...tore) === 0 ? 'Zu null!' : '' });
}

// ============================================================
//  ANZEIGE
// ============================================================
function zeichne(g, { optik, bw, bh }) {
  O.zeichneRaum(g, optik, bw, bh);
  g.save();
  g.translate(mitte.x, mitte.y);
  if (hoch) g.rotate(-Math.PI / 2);
  g.scale(s, s);
  g.translate(-P.B / 2, -P.H / 2);
  O.zeichneTisch(g, optik, s * r.mass);
  O.zeichneBall(g, optik, f.ball, dreh);
  for (const q of f.stangen) O.zeichneStange(g, optik, f, q);
  for (const t of teilchen) {
    g.globalAlpha = Math.min(1, t.rest * 2);
    g.fillStyle = t.farbe;
    g.save(); g.translate(t.x, t.y); g.rotate(t.w + t.rest * 6); g.fillRect(-1.2, -0.7, 2.4, 1.4); g.restore();
  }
  g.globalAlpha = 1;
  g.restore();
  const gehalten = [...finger.values()];
  for (const b of bedienung) {
    const { mitte: m, weg } = reglerWeg(b.regler);
    O.zeichneRegler(g, optik, b.regler, m + wunsch[b.team] * weg, b.team, hoch, gehalten.some((q) => q.regler === b.regler));
    for (const k of b.knoepfe) O.zeichneSchussknopf(g, optik, k, b.team, gehalten.some((q) => q.knopf === k));
  }
}

r.starte();
