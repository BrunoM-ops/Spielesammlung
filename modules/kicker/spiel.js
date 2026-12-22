// ============================================================
//  KICKER – Ablauf und Bedienung
//
//  Start- und Speicherformat: siehe js/minispiele/rahmen.js
//    eigene Einstellungen: { tore: 3 | 5 | 10, schuss: 'allein' | 'selbst' }
//
//  Bedienung: Finger auf der eigenen Seite hin und her schieben bewegt alle
//  eigenen Stangen. Geschossen wird von allein oder durch Antippen (zweiter Finger).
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
const finger = new Map();               // Finger → { team, wert }

const r = erstelleRahmen({
  gameId: 'kicker',
  name: 'Kicker',
  untertitel: { comic: 'Anpfiff!', edel: 'Der alte Holzkicker', dos: 'KICKER.EXE' },
  gegner: ['computer', 'zuzweit'],
  standard: { tore: 5, schuss: 'allein' },
  menue: [
    { id: 'tore', titel: 'Sieg bei', optionen: () => [[3, '3 Toren'], [5, '5 Toren'], [10, '10 Toren']] },
    {
      id: 'schuss', titel: 'Schießen', optionen: () => [['allein', 'Von allein'], ['selbst', 'Selbst tippen']],
      text: (e) => (e.schuss === 'allein' ? 'Die Figuren schießen, sobald der Ball vor ihnen liegt.' : 'Tippe mit einem zweiten Finger, um zu schießen.'),
    },
  ],
  anleitung: (e) => [
    '<b>Bewegen:</b> Leg einen Finger auf den Tisch und schieb ihn hin und her. Alle deine Stangen bewegen sich mit.',
    '<b>Schießen:</b> „Von allein“ schießen die Figuren, sobald der Ball vor ihnen liegt. Bei „Selbst tippen“ tippst du mit einem zweiten Finger auf den Tisch.',
    '<b>Zielen:</b> Triffst du den Ball mit der Seite der Figur, fliegt er schräg. Schiebst du dabei, bekommt er noch mehr Drall.',
    ...(e.gegner === 'zuzweit' ? [
      '<b>Zu zweit:</b> Dreht das iPad hochkant und legt es zwischen euch: Einer spielt unten, einer oben. Quer spielt einer links und einer rechts.',
      '<b>Mit Tastatur:</b> W und S, Schuss mit F – gegen Pfeiltasten, Schuss mit Enter.'] : ['<b>Du bist Rot</b> und spielst nach rechts (hochkant: nach oben).']),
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
    f = P.neuesFeld();
    f.ball.y += 14;
    tore = [0, 0];
    teilchen = [];
  },
  neu() {
    tore = [0, 0];
    f = P.neuesFeld();
    bereiteAnstossVor(Math.random() < 0.5 ? 0 : 1, 1.8);
    if (r.spieler.length > 1 && !r.istComputer(1)) r.melde(hoch ? `${r.name(0)} unten, ${r.name(1)} oben` : `${r.name(0)} links, ${r.name(1)} rechts`, 'Schiebt den Finger auf eurer Seite hin und her.', 1.8);
    else r.melde('Los geht’s!', 'Du bist Rot. Schieb deinen Finger hin und her.', 1.8);
  },
  merke: () => (Math.max(...tore) < r.einst.tore ? { tore } : null),
  setzeFort(d) {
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

function groesse() {
  const fl = r.flaeche;
  hoch = r.bh > r.bw;
  const lang = P.B + 2 * O.RAND + 3, kurz = P.H + 2 * (O.RAND + O.GRIFF);
  s = hoch ? Math.min(fl.h / lang, fl.w / kurz) : Math.min(fl.w / lang, fl.h / kurz);
  mitte = { x: fl.x + fl.w / 2, y: fl.y + fl.h / 2 };
  finger.clear();
}

// ============================================================
//  FINGER: schieben = Stangen, tippen = Schuss
// ============================================================
const entlang = (e) => (hoch ? e.clientX : e.clientY);
r.leinwand.addEventListener('pointerdown', (e) => {
  if (r.modus !== 'spiel') return;
  const team = !zuZweit() ? 0 : hoch ? (e.clientY > mitte.y ? 0 : 1) : (e.clientX < mitte.x ? 0 : 1);
  finger.set(e.pointerId, { team, wert: entlang(e) });
  try { r.leinwand.setPointerCapture(e.pointerId); } catch { /* egal */ }
  if (r.einst.schuss === 'selbst') schuss(team);
});
r.leinwand.addEventListener('pointermove', (e) => {
  const q = finger.get(e.pointerId);
  if (!q) return;
  // Ein Drittel der Tischbreite reicht für den ganzen Weg der Stangen
  const d = (entlang(e) - q.wert) / (P.H * s * 0.2);
  q.wert = entlang(e);
  wunsch[q.team] = Math.max(-1, Math.min(1, wunsch[q.team] + d));
});
for (const a of ['pointerup', 'pointercancel']) r.leinwand.addEventListener(a, (e) => finger.delete(e.pointerId));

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
}

r.starte();
