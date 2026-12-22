// ============================================================
//  BILLARD – Ablauf und Bedienung
//
//  Start- und Speicherformat: siehe js/minispiele/rahmen.js
//    eigene Einstellungen: { spiel: 'jagd' | 'acht', anzahl: 6 | 10 | 15 }
//    bestes: raeumen-6 / raeumen-10 / raeumen-15 (Stöße, je weniger desto besser)
//
//  Bedienung: auf den Tisch zeigen = zielen, Kraft-Regler ziehen und loslassen = stoßen.
//  Darf man die weiße Kugel verschieben, zieht man sie mit dem Finger.
//  Tastatur/Gamepad: links/rechts zielen, hoch/runter Kraft, ok stößt.
// ============================================================

import { erstelleRahmen } from '../../js/minispiele/rahmen.js';
import { ton, rauschen } from '../../js/minispiele/klang.js';
import * as P from './physik.js';
import * as G from './regeln.js';
import * as O from './optiken.js';

const $ = (id) => document.getElementById(id);

let p = null;                 // laufende Partie
let phase = 'zielen';         // zielen | queue (stößt zu) | rollt | pause | computer
let winkel = 0, kraft = 0;    // Zielrichtung, Kraft 0…1
let tastenKraft = 0.4, dreht = 0;
let stoss = null, vorher = [];
let phaseZeit = 0;
let computer = null;          // geplanter Stoß des Computers
let finger = null;            // { id, art: 'zielen' | 'weisse' }
let faellt = [];              // Kugeln, die gerade ins Loch fallen
let letzterKlang = 0;
let mitte = { x: 0, y: 0 }, s = 1, hoch = false;
const bilder = new Map();     // Kugelnummer → { c, m, neu }

const r = erstelleRahmen({
  gameId: 'billard',
  name: 'Billard',
  untertitel: { comic: 'Kugeln, Löcher, Queue', edel: 'Der grüne Tisch', dos: 'BILLARD.EXE' },
  gegner: ['allein', 'computer', 'zuzweit'],
  stufeImmer: true,
  stufenText: (e) => (e.gegner === 'computer' ? 'So viel Zielhilfe bekommst du – und so gut spielt der Computer.' : 'Leicht: lange Ziellinie. Schwer: fast keine Hilfe.'),
  standard: { spiel: 'jagd', anzahl: 10 },
  menue: [
    {
      id: 'spiel', titel: 'Spiel', wenn: (e) => e.gegner !== 'allein',
      optionen: () => [['jagd', 'Kugeljagd'], ['acht', '8-Ball']],
      text: (e) => (e.spiel === 'jagd' ? 'Jede versenkte Kugel zählt einen Punkt.' : 'Erst alle Vollen oder Halben, dann die schwarze 8.'),
    },
    {
      id: 'anzahl', titel: 'Kugeln', wenn: (e) => e.gegner === 'allein' || e.spiel === 'jagd',
      optionen: () => [[6, '6'], [10, '10'], [15, '15']],
      text: (e) => (e.gegner === 'allein' ? 'Räum den Tisch mit möglichst wenig Stößen leer.' : ''),
    },
  ],
  anleitung: () => [
    '<b>Zielen:</b> Zeig mit dem Finger auf den Tisch. Die Linie zeigt, wohin die weiße Kugel rollt. Je weiter weg der Finger, desto genauer. Mit den Dreh-Knöpfen geht es ganz fein.',
    '<b>Stoßen:</b> Zieh den Kraft-Regler auf und lass los. Schiebst du ihn ganz zurück, passiert nichts.',
    '<b>Nochmal dran:</b> Versenkst du eine richtige Kugel, darfst du weiterspielen.',
    '<b>Foul:</b> Fällt die weiße Kugel ins Loch oder triffst du zuerst die falsche (oder gar keine), darf der andere die Weiße mit dem Finger hinlegen, wo er will.',
    '<b>8-Ball:</b> Die erste versenkte Kugel nach dem Anstoß bestimmt, wer die Vollen (1–7) und wer die Halben (mit Streifen) hat. Die schwarze 8 kommt ganz zum Schluss. Fällt sie zu früh, hast du verloren!',
  ],
  bestes: [['raeumen-6', 'Abräumen, 6 Kugeln (Stöße)'], ['raeumen-10', 'Abräumen, 10 Kugeln (Stöße)'], ['raeumen-15', 'Abräumen, 15 Kugeln (Stöße)']],
  klang(art, optik, v = 1) {
    const dos = optik === 'dos';
    if (art === 'kugel') { if (dos) ton({ freq: 1500, dauer: 0.025, typ: 'square', laut: 0.02 + 0.05 * v }); else { ton({ freq: 2100, bis: 1500, dauer: 0.035, laut: 0.03 + 0.18 * v }); rauschen({ freq: 3600, dauer: 0.02, laut: 0.03 + 0.16 * v }); } }
    else if (art === 'bande') ton({ freq: 150, bis: 90, dauer: 0.08, typ: dos ? 'square' : 'triangle', laut: (dos ? 0.04 : 0.16) * v });
    else if (art === 'queue') { rauschen({ freq: 1500, dauer: 0.03, laut: 0.1 + 0.25 * v }); ton({ freq: 500, bis: 250, dauer: 0.05, typ: dos ? 'square' : 'triangle', laut: 0.08 }); }
    else if (art === 'loch') { ton({ freq: 240, bis: 90, dauer: 0.2, typ: dos ? 'square' : 'triangle', laut: dos ? 0.06 : 0.2 }); rauschen({ freq: 500, dauer: 0.22, laut: 0.12, nach: 0.08 }); }
    else if (art === 'foul') ton({ freq: 200, bis: 120, dauer: 0.35, typ: dos ? 'square' : 'sawtooth', laut: 0.06 });
  },
  vorschau() {
    p = G.neuePartie({ art: 'acht', spieler: 2 });
    bilder.clear();
    faellt = [];
    phase = 'pause';
    $('kraft').hidden = true;
  },
  neu() {
    const art = r.einst.gegner === 'allein' ? 'raeumen' : r.einst.spiel;
    p = G.neuePartie({ art, anzahl: r.einst.anzahl, spieler: r.spieler.length });
    beginne();
    r.melde(r.spieler.length > 1 ? `${r.name(0)} beginnt` : 'Anstoß!', 'Die weiße Kugel darfst du vorher verschieben.', 1.8);
  },
  merke: () => (p && !p.ende && phase !== 'rollt' && phase !== 'queue' ? p : null),
  setzeFort(d) { p = d; beginne(); },
  kurz: (d) => (d.art === 'raeumen' ? `Abräumen · ${d.stoesse} Stöße` : d.art === 'jagd' ? `Kugeljagd · ${d.punkte.join(' : ')}` : '8-Ball'),
  rechne,
  zeichne,
  groesse,
});

function beginne() {
  bilder.clear();
  faellt = [];
  finger = computer = null;
  setzeKraft(0);
  $('kraft').hidden = false;
  naechsterStoss();
}

function naechsterStoss() {
  phaseZeit = 0;
  phase = r.istComputer(p.amZug) ? 'computer' : 'zielen';
  computer = null;
  const w = G.weisse(p);
  // Vorschlag: auf die nächste erlaubte Kugel zielen
  const ziele = G.erlaubte(p);
  if (p.anstoss) winkel = Math.atan2(P.H / 2 - w.y, 146 - w.x);
  else if (ziele.length) {
    const n = ziele.reduce((a, b) => (Math.hypot(b.x - w.x, b.y - w.y) < Math.hypot(a.x - w.x, a.y - w.y) ? b : a));
    winkel = Math.atan2(n.y - w.y, n.x - w.x);
  }
  zeigeStand();
}

function zeigeStand() {
  $('kraft').classList.toggle('aus', phase !== 'zielen');
  if (p.art === 'raeumen') { r.zeigeStand([{ wert: p.stoesse, klein: 'Stöße' }]); return; }
  r.zeigeStand(p.punkte.map((x, i) => {
    if (p.art === 'jagd') return { wert: x, klein: x === 1 ? 'Kugel' : 'Kugeln' };
    const rest = G.restVon(p, i), g = p.gruppen[i];
    const punkt = (n) => `<i style="background:${n > 8 ? `linear-gradient(#fff 25%, ${O.kugelFarbe(n)} 25% 75%, #fff 75%)` : O.kugelFarbe(n)}"></i>`;
    return { wert: g ? rest.length || '8' : '–', klein: !g ? '' : !rest.length ? 'jetzt die 8!' : g === 'voll' ? 'Volle' : 'Halbe', bild: `<span class="kugeln">${rest.map((k) => punkt(k.n)).join('')}</span>` };
  }), p.amZug);
}

// ============================================================
//  AUFTEILUNG: im Hochformat steht der Tisch senkrecht
// ============================================================
function groesse() {
  const f = r.flaeche;
  hoch = r.bh > r.bw;
  const w = f.w - (hoch ? 0 : 72), h = f.h - (hoch ? 76 : 0);
  const lang = P.B + 2 * O.RAND + 4, kurz = P.H + 2 * O.RAND + 4;
  s = hoch ? Math.min(h / lang, w / kurz) : Math.min(w / lang, h / kurz);
  mitte = { x: f.x + w / 2, y: f.y + h / 2 };
  bilder.clear();
  setzeKraft(kraft);
}
/** Bildschirm → Tisch */
function zumTisch(x, y) {
  const a = (x - mitte.x) / s, b = (y - mitte.y) / s;
  return hoch ? { x: P.B / 2 - b, y: P.H / 2 + a } : { x: P.B / 2 + a, y: P.H / 2 + b };
}
/** Tisch → Bildschirm */
function zumSchirm(x, y) {
  const a = (x - P.B / 2) * s, b = (y - P.H / 2) * s;
  return hoch ? { x: mitte.x + b, y: mitte.y - a } : { x: mitte.x + a, y: mitte.y + b };
}

// ============================================================
//  BEDIENUNG
// ============================================================
const bereit = () => r.modus === 'spiel' && phase === 'zielen' && p && !p.ende;

r.leinwand.addEventListener('pointerdown', (e) => {
  if (!bereit() || finger) return;
  const t = zumTisch(e.clientX, e.clientY), w = G.weisse(p);
  finger = { id: e.pointerId, art: p.frei && Math.hypot(t.x - w.x, t.y - w.y) < 7 ? 'weisse' : 'zielen' };
  try { r.leinwand.setPointerCapture(e.pointerId); } catch { /* egal */ }
  bewege(t);
});
r.leinwand.addEventListener('pointermove', (e) => {
  if (finger?.id === e.pointerId && bereit()) bewege(zumTisch(e.clientX, e.clientY));
});
for (const art of ['pointerup', 'pointercancel']) {
  r.leinwand.addEventListener(art, (e) => {
    if (finger?.id !== e.pointerId) return;
    if (finger.art === 'weisse') r.merke();
    finger = null;
  });
}
function bewege(t) {
  const w = G.weisse(p);
  if (finger.art === 'weisse') {
    if (G.platzFrei(p, t.x, t.y)) { w.x = t.x; w.y = t.y; }
  } else if (Math.hypot(t.x - w.x, t.y - w.y) > 5) winkel = Math.atan2(t.y - w.y, t.x - w.x);
}

// Kraft-Regler: ziehen und loslassen
let regler = null;
function setzeKraft(k) {
  kraft = Math.max(0, Math.min(1, k));
  const voll = `${Math.round(kraft * 100)}%`, weg = `calc(${kraft} * (100% - 26px) + 2px)`;
  $('schiene').style.setProperty('--lang', `${hoch ? $('schiene').clientWidth : $('schiene').clientHeight}px`);
  $('fuellung').style[hoch ? 'width' : 'height'] = voll;
  $('fuellung').style[hoch ? 'height' : 'width'] = '100%';
  $('griff').style[hoch ? 'left' : 'top'] = weg;
  $('griff').style[hoch ? 'top' : 'left'] = '4px';
  $('kraft-text').textContent = kraft > 0.03 ? voll : 'Kraft';
}
$('schiene').addEventListener('pointerdown', (e) => {
  if (!bereit() || regler) return;
  regler = { id: e.pointerId, ab: hoch ? e.clientX : e.clientY };
  try { $('schiene').setPointerCapture(e.pointerId); } catch { /* egal */ }
});
$('schiene').addEventListener('pointermove', (e) => {
  if (regler?.id !== e.pointerId || !bereit()) return;
  const b = $('schiene').getBoundingClientRect();
  setzeKraft(((hoch ? e.clientX : e.clientY) - regler.ab) / ((hoch ? b.width : b.height) * 0.8));
});
$('schiene').addEventListener('pointerup', (e) => {
  if (regler?.id !== e.pointerId) return;
  regler = null;
  if (bereit() && kraft > 0.03) stosse(); else setzeKraft(0);
});
$('schiene').addEventListener('pointercancel', () => { regler = null; setzeKraft(0); });

// Fein drehen: Knöpfe halten
const gehalten = { links: false, rechts: false };
document.querySelectorAll('[data-dreh]').forEach((k) => {
  k.addEventListener('pointerdown', () => { gehalten[k.dataset.dreh] = true; });
  for (const a of ['pointerup', 'pointercancel', 'pointerleave']) k.addEventListener(a, () => { gehalten[k.dataset.dreh] = false; });
});
r.steuerung.bei('ok', () => {
  if (!bereit() || regler) return;
  if (kraft < 0.03) setzeKraft(tastenKraft);        // erst zeigen, beim zweiten Mal stoßen
  else { tastenKraft = kraft; stosse(); }
});

function stosse() {
  phase = 'queue';
  phaseZeit = 0;
  vorher = G.erlaubte(p).map((k) => k.n);
  stoss = { erste: null, versenkt: [] };
  finger = null;
  zeigeStand();
}

// ============================================================
//  ABLAUF
// ============================================================
function rechne(dt) {
  phaseZeit += dt;
  faellt = faellt.filter((f) => (f.t += dt / 0.28) < 1);
  // Liegen alle Kugeln still, drehen sie sich so, dass man die Zahlen lesen kann
  if (phase !== 'rollt') for (const [n, b] of bilder) if (n && !b.lesbar) { b.lesbar = O.zeigeZahl(b.m, n, dt); b.neu = true; }
  if (phase === 'zielen') {
    const g = r.steuerung.gedrueckt;
    const dreh = (g('rechts') || gehalten.rechts ? 1 : 0) - (g('links') || gehalten.links ? 1 : 0);
    dreht = dreh ? Math.min(1, dreht + dt / 1.4) : 0;
    winkel += dreh * dt * (0.03 + 1.1 * dreht * dreht);
    const mehr = g('hoch') - g('runter');
    if (mehr) setzeKraft(Math.max(0.05, (kraft || tastenKraft) + mehr * dt * 0.55));
  } else if (phase === 'computer') computerDenkt();
  else if (phase === 'queue' && phaseZeit > 0.09) {
    const w = G.weisse(p), v = P.tempo(kraft);
    w.vx = Math.cos(winkel) * v;
    w.vy = Math.sin(winkel) * v;
    r.klinge('queue', kraft);
    setzeKraft(0);
    phase = 'rollt';
    phaseZeit = 0;
  } else if (phase === 'rollt') {
    const alt = p.kugeln.map((k) => [k.x, k.y]);
    P.schritt(p.kugeln, dt, melde);
    p.kugeln.forEach((k, i) => {
      const b = bilder.get(k.n), dx = k.x - alt[i][0], dy = k.y - alt[i][1];
      if (!b || (!dx && !dy)) return;
      if (hoch) O.rolle(b.m, dy, -dx); else O.rolle(b.m, dx, dy);
      b.neu = true;
      b.lesbar = false;
    });
    if (!P.inBewegung(p.kugeln)) { phase = 'pause'; phaseZeit = 0; }
  } else if (phase === 'pause' && phaseZeit > 0.35) auswerten();
}

function melde(art, a, b, v) {
  if (art === 'stoss') {
    if (stoss.erste === null && (a.n === 0 || b.n === 0)) stoss.erste = a.n || b.n;
    if (v > 6 && performance.now() - letzterKlang > 22) { letzterKlang = performance.now(); r.klinge('kugel', Math.min(1, v / 260)); }
  } else if (art === 'bande') { if (b > 12) r.klinge('bande', Math.min(1, b / 220)); }
  else {
    stoss.versenkt.push(a.n);
    faellt.push({ n: a.n, x: a.x, y: a.y, loch: P.LOECHER[b], t: 0 });
    r.klinge('loch');
  }
}

function auswerten() {
  const alterSpieler = p.amZug;
  const erg = G.werteAus(p, stoss, vorher);
  if (p.ende) { ende(); return; }
  if (erg.foul) r.klinge('foul');
  const wechsel = p.amZug !== alterSpieler;
  const jetzt = r.istComputer(p.amZug) ? 'Der Computer ist dran' : `${r.name(p.amZug)} ist dran`;
  const hinlegen = p.frei && !r.istComputer(p.amZug) ? 'Du darfst die weiße Kugel verschieben.' : '';
  if (erg.text) r.melde(erg.text, [erg.klein, wechsel ? `${jetzt}.` : '', hinlegen].filter(Boolean).join(' '), 2.4);
  else if (erg.neueGruppe) r.melde(`${r.name(alterSpieler)}: die ${erg.neueGruppe === 'voll' ? 'Vollen (1–7)' : 'Halben (9–15)'}`, 'Diese Kugeln musst du versenken, dann die 8.', 2.4);
  else if (wechsel) { r.melde(jetzt, '', 1); r.klinge('wechsel'); }
  naechsterStoss();
  r.merke();
}

function ende() {
  $('kraft').hidden = true;
  zeigeStand();
  if (p.art === 'raeumen') {
    const n = p.kugeln.length - 1, schnitt = p.stoesse / n;
    r.ende({
      sterne: schnitt <= 1.5 ? 3 : schnitt <= 2.5 ? 2 : 1,
      titel: 'Tisch leer!',
      zahlen: [[p.stoesse, 'Stöße'], [n, 'Kugeln']],
      bestes: { art: `raeumen-${n}`, wert: p.stoesse, kleinerIstBesser: true },
      punkte: Math.round((n * 100) / p.stoesse),
    });
  } else {
    r.ende({
      sieger: p.ende.sieger, text: p.ende.grund ?? '',
      zahlen: p.art === 'jagd' ? p.punkte.map((x, i) => [x, r.name(i)]) : p.punkte.map((_, i) => [G.restVon(p, i).length, `Rest ${r.name(i)}`]),
    });
  }
}

/** Der Computer legt die Weiße hin, dreht den Queue zum Ziel, zieht auf und stößt. */
function computerDenkt() {
  if (phaseZeit < 0.7) return;
  const w = G.weisse(p);
  if (!computer) {
    computer = { ...G.computerStoss(p, r.einst.stufe), ab: winkel };
    if (p.frei && !computer.anstoss) { w.x = computer.x; w.y = computer.y; } else if (computer.anstoss) w.y = computer.y;
    phaseZeit = 0.7;
    return;
  }
  const t = Math.min(1, (phaseZeit - 0.7) / 0.8), weich = t * t * (3 - 2 * t);
  const d = Math.atan2(Math.sin(computer.winkel - computer.ab), Math.cos(computer.winkel - computer.ab));
  winkel = computer.ab + d * weich;
  if (t >= 1) setzeKraft(computer.kraft * Math.min(1, (phaseZeit - 1.5) / 0.5));
  if (phaseZeit > 2.2) { winkel = computer.winkel; setzeKraft(computer.kraft); stosse(); }
}

// ============================================================
//  ANZEIGE
// ============================================================
function kugelBild(n, optik) {
  const d = Math.max(8, Math.round(2 * P.R * s * r.mass));
  let b = bilder.get(n);
  if (!b || b.optik !== optik || b.c.width !== d) {
    const c = document.createElement('canvas');
    c.width = c.height = d;
    b = { c, m: b?.m ?? O.neueDrehung(n), optik, neu: true };
    bilder.set(n, b);
  }
  if (b.neu) { O.maleKugel(b.c, n, b.m, optik); b.neu = false; }
  return b.c;
}

function zeichne(g, { optik, bw, bh, uhr }) {
  O.zeichneRaum(g, optik, bw, bh);
  if (!p) return;
  const aufTisch = () => {
    g.save();
    g.translate(mitte.x, mitte.y);
    if (hoch) g.rotate(-Math.PI / 2);
    g.scale(s, s);
    g.translate(-P.B / 2, -P.H / 2);
  };
  aufTisch();
  O.zeichneTisch(g, optik, s * r.mass);
  g.restore();

  const w = G.weisse(p);
  const zielt = r.modus !== 'menue' && (phase === 'zielen' || phase === 'queue' || (phase === 'computer' && computer));
  const da = p.kugeln.filter((k) => !k.weg);
  const rad = P.R * s;
  if (optik !== 'dos') {
    g.fillStyle = 'rgba(0,0,0,.3)';
    for (const k of da) { const q = zumSchirm(k.x, k.y); g.beginPath(); g.ellipse(q.x + rad * 0.22, q.y + rad * 0.38, rad, rad * 0.95, 0, 0, 7); g.fill(); }
  }
  if (zielt && phase === 'zielen') {
    aufTisch();
    const treff = P.strahl(p.kugeln, w.x, w.y, winkel);
    O.zeichneZielhilfe(g, optik, w, treff, winkel, r.einst.stufe, !treff.kugel || G.erlaubte(p).includes(treff.kugel));
    g.restore();
  }
  for (const f of faellt) {
    const t = f.t, q = zumSchirm(f.x + (f.loch.x - f.x) * t, f.y + (f.loch.y - f.y) * t), d = rad * (1 - 0.45 * t);
    g.globalAlpha = 1 - t * t;
    g.drawImage(kugelBild(f.n, optik), q.x - d, q.y - d, 2 * d, 2 * d);
    g.globalAlpha = 1;
  }
  for (const k of da) {
    const q = zumSchirm(k.x, k.y);
    g.drawImage(kugelBild(k.n, optik), q.x - rad, q.y - rad, 2 * rad, 2 * rad);
  }
  if (p.frei && phase === 'zielen' && r.modus === 'spiel') {
    // Die Weiße darf verschoben werden: kleine Pfeile rundherum
    const q = zumSchirm(w.x, w.y), a = rad * (1.75 + 0.18 * Math.sin(uhr * 5));
    g.fillStyle = { comic: '#ffe95c', edel: '#ffd98a', dos: '#ffff55' }[optik];
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(q.x, q.y); g.rotate((i * Math.PI) / 2);
      g.beginPath(); g.moveTo(a + rad * 0.55, 0); g.lineTo(a, -rad * 0.42); g.lineTo(a, rad * 0.42); g.fill(); g.restore();
    }
  }
  if (zielt) {
    aufTisch();
    const zu = phase === 'queue' ? Math.max(0, 1 - phaseZeit / 0.09) : 1;
    O.zeichneQueue(g, optik, w.x, w.y, winkel, kraft * 26 * zu);
    g.restore();
  }
}

r.starte();
