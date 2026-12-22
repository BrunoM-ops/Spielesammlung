// ============================================================
//  DARTS – Ablauf und Bedienung
//
//  Start- und Speicherformat: siehe js/minispiele/rahmen.js
//    eigene Einstellungen: { variante, runden, start, uhrziel, schluss }
//    bestes: jagd-5 / jagd-10 (Punkte), runter-101 … und uhr-10 / uhr-20 (Pfeile, je weniger desto besser)
//
//  Bedienung: Finger auf die Scheibe legen, zielen, loslassen = werfen.
//  Tastatur/Gamepad: Pfeile bewegen das Fadenkreuz, ok wirft.
// ============================================================

import { erstelleRahmen, html } from '../../js/minispiele/rahmen.js';
import { ton, rauschen } from '../../js/minispiele/klang.js';
import * as R from './regeln.js';
import * as O from './optiken.js';

const $ = (id) => document.getElementById(id);
const WACKELN = { 1: 14, 2: 22, 3: 31 };       // wie weit die Hand zittert (mm)
const FLUGZEIT = 0.26;

let p = null;                // laufende Partie
let pfeile = [];             // steckende Pfeile { x, y, spieler, neigung }
let flug = null;             // { x, y, t }
let ziel = { x: 0, y: 0 };   // wohin gezielt wird (mm)
let halten = null;           // Finger auf der Scheibe { id, dauer, touch, px, py }
let tasten = false;          // zuletzt mit Tastatur/Gamepad gezielt
let ruheZeit = 0;            // wie lange schon ruhig gezielt wird
let zeit = 0;
let warte = 0;               // Pause nach der Runde / bevor der Computer wirft
let computerZiel = null;
let mitte = { x: 0, y: 0 }, s = 1;

const LAENGE = { jagd: 'runden', runter: 'start', uhr: 'uhrziel' };

const r = erstelleRahmen({
  gameId: 'darts',
  name: 'Darts',
  untertitel: { comic: 'Auf dem Jahrmarkt', edel: 'An der Holzwand', dos: 'DARTS.EXE' },
  gegner: ['allein', 'computer', 'zuzweit'],
  stufeImmer: true,
  stufenText: (e) => (e.gegner === 'computer' ? 'So sehr wackelt deine Hand – und so gut wirft der Computer.' : 'So sehr wackelt deine Hand beim Zielen.'),
  standard: { variante: 'jagd', runden: 5, start: 101, uhrziel: 10, schluss: 'egal' },
  menue: [
    {
      id: 'variante', titel: 'Spiel',
      optionen: () => [['jagd', 'Punktejagd'], ['runter', 'Auszählen'], ['uhr', 'Rund um die Uhr']],
      text: (e) => ({ jagd: 'Wer hat am Ende die meisten Punkte?', runter: 'Wer kommt als Erstes genau auf 0?', uhr: 'Triff 1, 2, 3 … der Reihe nach.' }[e.variante]),
    },
    { id: 'runden', titel: 'Runden', wenn: (e) => e.variante === 'jagd', optionen: () => [[3, '3'], [5, '5'], [10, '10']] },
    { id: 'start', titel: 'Start bei', wenn: (e) => e.variante === 'runter', optionen: () => [[101, '101'], [301, '301'], [501, '501']] },
    { id: 'schluss', titel: 'Letzter Pfeil', wenn: (e) => e.variante === 'runter', optionen: () => [['egal', 'Egal wo'], ['doppel', 'Im Doppel-Ring']] },
    { id: 'uhrziel', titel: 'Zahlen', wenn: (e) => e.variante === 'uhr', optionen: () => [[10, '1 bis 10'], [20, '1 bis 20 + Mitte']] },
  ],
  anleitung: () => [
    '<b>Werfen:</b> Finger auf die Scheibe legen, das Fadenkreuz ans Ziel schieben und loslassen. Du hast 3 Pfeile pro Runde.',
    '<b>Ruhige Hand:</b> Warte einen Moment, dann wackelt es weniger. Zu lange warten macht müde!',
    '<b>Punkte:</b> Es zählt die Zahl am Rand. Schmaler Ring außen = doppelt, schmaler Ring innen = dreifach. Mitte = 50, Ring darum = 25.',
    '<b>Auszählen:</b> Du musst genau auf 0 kommen. Wirfst du zu viel, zählt die ganze Runde nicht. Der Tipp zeigt dir einen Weg (D = doppelt, T = dreifach).',
    '<b>Rund um die Uhr:</b> Die leuchtende Zahl ist dran. Doppel und Dreifach zählen auch.',
  ],
  bestes: [
    ['jagd-3', 'Punktejagd, 3 Runden (Punkte)'], ['jagd-5', 'Punktejagd, 5 Runden (Punkte)'], ['jagd-10', 'Punktejagd, 10 Runden (Punkte)'],
    ['runter-101', 'Auszählen ab 101 (Pfeile)'], ['runter-301', 'Auszählen ab 301 (Pfeile)'], ['runter-501', 'Auszählen ab 501 (Pfeile)'],
    ['uhr-10', 'Rund um die Uhr bis 10 (Pfeile)'], ['uhr-20', 'Rund um die Uhr bis zur Mitte (Pfeile)'],
  ],
  klang(art, optik) {
    if (art === 'wurf') rauschen({ freq: 2600, dauer: 0.12, laut: 0.05 });
    else if (art === 'steckt') {
      if (optik === 'dos') ton({ freq: 180, bis: 70, dauer: 0.08, typ: 'square', laut: 0.08 });
      else { rauschen({ freq: optik === 'comic' ? 700 : 380, dauer: 0.07, laut: 0.4 }); ton({ freq: 150, bis: 80, dauer: 0.09, laut: 0.22 }); }
    } else if (art === 'daneben') ton({ freq: 220, bis: 110, dauer: 0.22, typ: optik === 'dos' ? 'square' : 'triangle', laut: 0.07 });
    else if (art === 'gut') { ton({ freq: 880, dauer: 0.12, typ: optik === 'dos' ? 'square' : 'triangle', laut: 0.06, nach: 0.06 }); ton({ freq: 1320, dauer: 0.2, typ: optik === 'dos' ? 'square' : 'triangle', laut: 0.06, nach: 0.15 }); }
  },
  vorschau() {
    p = null;
    pfeile = [{ x: 4, y: -101, spieler: 0, neigung: 0.1 }, { x: -20, y: 30, spieler: 0, neigung: -0.12 }, { x: 62, y: -60, spieler: 1, neigung: 0.2 }];
    raeumeAuf();
  },
  neu() {
    const e = r.einst;
    p = R.neuePartie({ variante: e.variante, laenge: e[LAENGE[e.variante]], doppel: e.schluss === 'doppel', anzahl: r.spieler.length });
    pfeile = [];
    raeumeAuf();
    zeigeTafeln();
  },
  merke: () => (p && !p.ende ? { p, pfeile } : null),
  setzeFort(d) {
    ({ p, pfeile } = d);
    raeumeAuf();
    if (p.wechsel) warte = 0.8;
    zeigeTafeln();
  },
  kurz: (d) => `${{ jagd: 'Punktejagd', runter: 'Auszählen', uhr: 'Rund um die Uhr' }[d.p.variante]} · ${d.p.spieler.map((x) => (d.p.variante === 'runter' ? x.rest : x.punkte)).join(' : ')}`,
  rechne,
  zeichne,
  groesse,
});

function raeumeAuf() {
  flug = halten = computerZiel = null;
  warte = 0;
  ruheZeit = 0;
  for (const id of ['wurf-tafel', 'verlauf-tafel']) $(id).hidden = true;
}

// ============================================================
//  AUFTEILUNG: Scheibe in die Mitte, Tafeln daneben oder darunter
// ============================================================
function groesse() {
  const f = r.flaeche;
  const quer = f.w > f.h * 1.25;
  const [a, b] = [$('wurf-tafel').style, $('verlauf-tafel').style];
  if (quer) {
    const d = Math.min(f.h, f.w - 2 * 170);
    mitte = { x: f.x + f.w / 2, y: f.y + f.h / 2 };
    s = d / 2 / (O.RAND + 6);
    const breit = Math.min(230, (f.w - d) / 2 - 12);
    Object.assign(a, { left: `${mitte.x - d / 2 - breit - 10}px`, top: `${f.y + 10}px`, width: `${breit}px`, height: 'auto', bottom: 'auto' });
    Object.assign(b, { left: `${mitte.x + d / 2 + 10}px`, top: `${f.y + 10}px`, width: `${breit}px`, height: 'auto', bottom: 'auto' });
  } else {
    const d = Math.min(f.w, f.h - 215);
    mitte = { x: f.x + f.w / 2, y: f.y + d / 2 + Math.max(0, (f.h - 215 - d) / 2) };
    s = d / 2 / (O.RAND + 6);
    const breit = Math.min(300, f.w / 2 - 6);
    Object.assign(a, { left: `${r.bw / 2 - breit - 5}px`, top: 'auto', bottom: '12px', width: `${breit}px`, height: '195px' });
    Object.assign(b, { left: `${r.bw / 2 + 5}px`, top: 'auto', bottom: '12px', width: `${breit}px`, height: '195px' });
  }
}

const zuMm = (x, y) => ({ x: (x - mitte.x) / s, y: (y - mitte.y) / s });
const begrenze = (z) => { const d = Math.hypot(z.x, z.y), m = 215; return d > m ? { x: (z.x / d) * m, y: (z.y / d) * m } : z; };

// ============================================================
//  BEDIENUNG
// ============================================================
const bereit = () => r.modus === 'spiel' && p && !p.ende && !p.wechsel && !flug && !r.istComputer(p.amZug);

function zieleMitFinger() {
  // Das Fadenkreuz rutscht über den Finger, damit man es sehen kann
  const hoch = halten.touch ? 62 * Math.min(1, Math.max(0, halten.dauer - 0.08) / 0.25) : 0;
  ziel = begrenze(zuMm(halten.px, halten.py - hoch));
}
r.leinwand.addEventListener('pointerdown', (e) => {
  if (!bereit() || halten) return;
  halten = { id: e.pointerId, dauer: 0, touch: e.pointerType !== 'mouse', px: e.clientX, py: e.clientY };
  tasten = false;
  ruheZeit = 0;
  try { r.leinwand.setPointerCapture(e.pointerId); } catch { /* egal */ }
  zieleMitFinger();
});
r.leinwand.addEventListener('pointermove', (e) => {
  if (halten?.id !== e.pointerId) return;
  halten.px = e.clientX;
  halten.py = e.clientY;
});
r.leinwand.addEventListener('pointerup', (e) => {
  if (halten?.id !== e.pointerId) return;
  zieleMitFinger();
  halten = null;
  if (bereit()) wirf(gewackelt());
});
r.leinwand.addEventListener('pointercancel', () => { halten = null; });
r.steuerung.bei('ok', () => {
  if (!bereit() || halten) return;
  if (!tasten) { tasten = true; ruheZeit = 0; return; }   // erstes Drücken zeigt das Fadenkreuz
  wirf(gewackelt());
});

/** Zielpunkt mit Zittern: am Anfang stark, dann ruhiger, nach 4 Sekunden wieder mehr. */
function ruhe() {
  const a = Math.min(1, ruheZeit / 0.9);
  const muede = Math.min(1, Math.max(0, ruheZeit - 4) / 3);
  return a * (1 - 0.6 * muede);
}
function gewackelt() {
  const w = WACKELN[r.einst.stufe] * (1.9 - 1.1 * ruhe());
  return {
    x: ziel.x + w * (0.62 * Math.sin(zeit * 2.9) + 0.38 * Math.sin(zeit * 4.7 + 1)),
    y: ziel.y + w * (0.62 * Math.sin(zeit * 2.3 + 2) + 0.38 * Math.sin(zeit * 5.3)),
  };
}

function wirf(wo) {
  flug = { ...wo, t: 0 };
  ruheZeit = 0;
  r.klinge('wurf');
}

// ============================================================
//  ABLAUF
// ============================================================
function rechne(dt) {
  if (!p) return;
  zeit += dt;
  if (halten) { halten.dauer += dt; ruheZeit += dt; zieleMitFinger(); }
  else if (tasten && bereit()) {
    ruheZeit += dt;
    const g = r.steuerung.gedrueckt, v = 95 * dt;
    ziel = begrenze({ x: ziel.x + (g('rechts') - g('links')) * v, y: ziel.y + (g('runter') - g('hoch')) * v });
  }
  if (flug) {
    flug.t += dt / FLUGZEIT;
    if (flug.t >= 1) lande();
    return;
  }
  if (warte > 0) {
    warte -= dt;
    if (warte <= 0) nachDerPause();
    return;
  }
  if (!p.ende && !p.wechsel && r.istComputer(p.amZug)) {
    // Der Computer zielt kurz, dann wirft er
    computerZiel ??= { ...R.computerWurf(p, r.einst.stufe), t: 0 };
    computerZiel.t += dt;
    if (computerZiel.t > 0.75) { wirf({ x: computerZiel.x, y: computerZiel.y }); computerZiel = null; }
  }
}

function lande() {
  const { x, y } = flug;
  flug = null;
  const wer = p.amZug;
  const treffer = R.bewerte(x, y);
  // Ein Pfeil neben der Scheibe fällt herunter
  if (Math.hypot(x, y) < O.RAND) pfeile.push({ x, y, spieler: wer, neigung: Math.sin(x * 12.9 + y * 78.2) * 0.22 });
  const was = R.wirf(p, treffer);
  r.klinge('steckt');
  if (was === 'ueberworfen') { r.klinge('daneben'); r.melde('Zu viel!', 'Diese Runde zählt nicht.', 1.5); }
  else if (was === 'fertig') warte = 0.9;
  else if (treffer.punkte === 0) { r.klinge('daneben'); r.melde('Daneben!', '', 0.7); }
  else if (p.variante === 'uhr' ? was === 'treffer' : treffer.punkte >= 25) r.klinge('gut');
  if (p.wechsel) warte = was === 'ueberworfen' ? 1.7 : 1.3;
  zeigeTafeln();
  if (!p.ende) r.merke();
}

function nachDerPause() {
  if (!p.ende) {
    pfeile = [];
    R.naechster(p);
  }
  if (p.ende) { zeigeEnde(); return; }
  if (p.spieler.length > 1) {
    r.melde(r.istComputer(p.amZug) ? 'Der Computer wirft' : `${r.name(p.amZug)} ist dran`, '', 1);
    r.klinge('wechsel');
  }
  zeigeTafeln();
  r.merke();
}

function zeigeEnde() {
  const ich = p.spieler[0];
  const allein = p.spieler.length === 1;
  const art = `${p.variante}-${p.laenge}`;
  let sterne = 0;
  if (allein) {
    // Grenzen für 3, 2 und 1 Stern
    if (p.variante === 'jagd') { const schnitt = ich.punkte / ich.pfeile; sterne = schnitt >= 24 ? 3 : schnitt >= 14 ? 2 : 1; }
    else {
      const g = { 'runter-101': [9, 15], 'runter-301': [21, 33], 'runter-501': [33, 51], 'uhr-10': [18, 30], 'uhr-20': [42, 66] }[art];
      sterne = ich.pfeile <= g[0] ? 3 : ich.pfeile <= g[1] ? 2 : 1;
    }
  }
  const gewonnen = p.ende.sieger === 0;
  const bestes = p.variante === 'jagd' ? { art, wert: ich.punkte } : gewonnen ? { art, wert: ich.pfeile, kleinerIstBesser: true } : null;
  r.ende({
    sieger: allein ? null : p.ende.sieger,
    sterne,
    titel: allein ? (p.variante === 'jagd' ? `${ich.punkte} Punkte!` : 'Geschafft!') : '',
    zahlen: allein
      ? [[ich.pfeile, 'Pfeile'], ...(p.variante === 'uhr' ? [] : [[Math.round(ich.runden.reduce((a, x) => a + x, 0) / ich.runden.length), 'pro Runde'], [Math.max(...ich.runden), 'beste Runde']])]
      : p.spieler.map((x, i) => [p.variante === 'runter' ? x.rest : p.variante === 'uhr' ? `${x.punkte}` : x.punkte, p.variante === 'runter' ? `Rest ${r.name(i)}` : r.name(i)]),
    bestes,
    punkte: p.variante === 'jagd' ? ich.punkte : 0,
  });
}

// ============================================================
//  ANZEIGE
// ============================================================
function zeigeTafeln() {
  const x = p.spieler[p.amZug];
  r.zeigeStand(p.spieler.map((sp) => (
    p.variante === 'runter' ? { wert: sp.rest, klein: 'übrig' }
      : p.variante === 'uhr' ? { wert: sp.punkte >= (p.laenge >= 20 ? 21 : p.laenge) ? '✓' : R.zielName(sp.ziel), klein: 'gesucht' }
        : { wert: sp.punkte, klein: 'Punkte' })), p.spieler.length > 1 ? p.amZug : -1);

  const weg = p.variante === 'runter' && !p.wechsel && !p.ende ? R.wegZurNull(x.rest, R.PFEILE - p.wurf.length, p.doppel) : null;
  const wurf = Array.from({ length: R.PFEILE }, (_, i) => p.wurf[i]);
  const runde = Math.min(p.laenge, x.runden.length + (p.wechsel || p.ende ? 0 : 1));
  $('wurf-tafel').innerHTML = `
    <h3>${p.variante === 'jagd' ? `Runde ${runde} von ${p.laenge}` : p.spieler.length > 1 ? html(r.name(p.amZug)) : 'Diese Runde'}</h3>
    ${wurf.map((t) => (t ? `<div class="pfeil-zeile"><span>${t.name}</span><b>${p.variante === 'uhr' ? (t.gezaehlt ? '✓' : '–') : t.punkte}</b></div>` : '<div class="pfeil-zeile offen"><span>–</span><b></b></div>')).join('')}
    ${p.variante === 'uhr' ? '' : `<div class="summe"><span>Summe</span><b>${p.wurf.reduce((a, t) => a + t.punkte, 0)}</b></div>`}
    ${weg ? `<p class="tipp-zeile">Tipp für 0:<br><b>${weg.map(R.feldName).join(' + ')}</b></p>` : ''}`;
  $('verlauf-tafel').innerHTML = `
    <h3>${p.variante === 'uhr' ? 'Treffer pro Runde' : 'Punkte pro Runde'}</h3>
    <table><tr>${p.spieler.map((_, i) => `<th>${html(r.name(i))}</th>`).join('')}</tr>
    ${(() => {
    const n = Math.max(...p.spieler.map((sp) => sp.runden.length));
    const ab = Math.max(0, n - (r.bw > r.bh ? 10 : 5));
    return Array.from({ length: n - ab }, (_, i) => `<tr>${p.spieler.map((sp) => `<td>${sp.runden[ab + i] ?? '&nbsp;'}</td>`).join('')}</tr>`).join('') || `<tr>${p.spieler.map(() => '<td>–</td>').join('')}</tr>`;
  })()}</table>`;
  for (const id of ['wurf-tafel', 'verlauf-tafel']) $(id).hidden = false;
}

function zeichne(g, { optik, bw, bh, uhr }) {
  O.zeichneWand(g, optik, bw, bh, mitte);
  g.save();
  g.translate(mitte.x, mitte.y);
  O.zeichneScheibe(g, optik, s, r.mass);
  g.scale(s, s);
  if (p && r.modus === 'spiel' && !p.ende && !p.wechsel && p.variante === 'uhr') {
    const z = p.spieler[p.amZug].ziel;
    O.zeichneZiel(g, optik, z === 21 ? 25 : z, 1, uhr);
  }
  for (const q of pfeile) {
    g.save();
    g.translate(q.x, q.y);
    O.zeichnePfeil(g, optik, q.spieler, q.neigung);
    g.restore();
  }
  if (flug) {
    const t = Math.min(1, flug.t), rest = 1 - t;
    g.save();
    g.translate(flug.x * t, flug.y + rest * 230 - Math.sin(t * Math.PI) * 60);
    O.zeichnePfeil(g, optik, p.amZug, 0, 1 + rest * 1.6);
    g.restore();
  } else if (r.modus === 'spiel' && p && !p.ende && !p.wechsel) {
    const wo = halten || (tasten && bereit()) ? gewackelt() : computerZiel && warte <= 0 ? { x: computerZiel.x + Math.sin(uhr * 7) * 16 * (0.8 - computerZiel.t), y: computerZiel.y + Math.cos(uhr * 6) * 16 * (0.8 - computerZiel.t) } : null;
    if (wo) {
      g.save();
      g.translate(wo.x, wo.y);
      O.zeichneFadenkreuz(g, optik, halten || tasten ? ruhe() : 0.5);
      g.restore();
    }
  }
  g.restore();
}

r.starte();
