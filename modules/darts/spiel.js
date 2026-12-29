// ============================================================
//  DARTS – Ablauf und Bedienung
//
//  Start- und Speicherformat: siehe js/minispiele/rahmen.js
//    eigene Einstellungen: { variante, runden, start, rein, schluss, werten, uhrziel, ring, shanghai, hinweis }
//    bestes: jagd-5 (Punkte), runter-301-di-do, cricket, uhr-10-doppel (Pfeile, je weniger desto besser),
//            shanghai-7, halb, bob (Punkte)
//
//  Bedienung (Regeln dazu in zielen.js): halten = zielen, loslassen = werfen.
//    Finger    auf die Scheibe legen und halten; das Fadenkreuz steht über dem Finger
//    Maus      Fadenkreuz folgt der Maus, Maustaste halten
//    Tasten    Pfeiltasten bewegen, Leertaste/Enter halten
//    Gamepad   Stick bewegt, A/Kreuz halten
//    Abbrechen: vor dem Loslassen von der Scheibe herunterziehen
// ============================================================

import { erstelleRahmen, html } from '../../js/minispiele/rahmen.js';
import { ton, rauschen } from '../../js/minispiele/klang.js';
import * as R from './regeln.js';
import * as O from './optiken.js';
import * as Z from './zielen.js';

const $ = (id) => document.getElementById(id);
const FLUGZEIT = 0.26;
const SCHIEBEN = 150;        // Tempo des Fadenkreuzes mit Tasten und Stick (mm/s)
const FINGER_FREI = 0.7;     // so lange folgt das Ziel dem Finger noch sofort

let p = null;                // laufende Partie
let pfeile = [];             // steckende Pfeile { x, y, spieler, neigung }
let flug = null;             // { x, y, t }
let ziel = { x: 0, y: 0 };   // wohin gezielt wird (mm)
let halten = null;           // gerade gehalten { art: 'finger'|'maus'|'taste', hand, id, px, py, weg }
let zeiger = null;           // womit zuletzt gezielt wurde: 'maus' | 'taste' | null (Finger)
let sperre = 0;              // kurz nach einem Menü nicht gleich werfen
let warte = 0;               // Pause nach der Runde / bevor der Computer wirft
let computerZiel = null;
let mitte = { x: 0, y: 0 }, s = 1;

const SPIELE = {
  301: ['301', 'Der Klassiker: Wer kommt zuerst genau von 301 auf 0?'],
  501: ['501', 'Wie die Profis: Wer kommt zuerst genau von 501 auf 0?'],
  jagd: ['Punktejagd', 'Wer hat am Ende die meisten Punkte?'],
  cricket: ['Cricket', 'Triff 15 bis 20 und die Mitte je dreimal.'],
  uhr: ['Rund um die Uhr', 'Triff 1, 2, 3 … der Reihe nach.'],
  shanghai: ['Shanghai', 'Runde 1 zählt nur die 1, Runde 2 nur die 2 …'],
  halb: ['Halbieren', 'Jede Runde ein Auftrag. Verpasst? Dann sind die halben Punkte weg!'],
  runter: ['101 / 701', 'Wie 301, nur kürzer oder länger.'],
  bob: ['Bobs 27', 'Doppel-Training für Könner. Unter 0 ist Schluss.'],
};
// 301 und 501 stehen einzeln im Menü, sind aber dasselbe Spiel: runter (Auszählen)
const istX01 = (e) => ['301', '501', 'runter'].includes(e.variante);
const regeln = (e) => (istX01(e) ? 'runter' : e.variante);
const laenge = (e) => Number(e.variante) || e[LAENGE[e.variante]];
/** Ältere Einstellungen („Auszählen“ mit Start bei 301) auf das neue Menü übertragen. */
function einstellungenAnpassen(e) {
  if (e.variante === 'runter' && (e.start === 301 || e.start === 501)) {
    e.variante = String(e.start);
    e.start = 101;
  }
}
const LAENGE = { jagd: 'runden', runter: 'start', uhr: 'uhrziel', shanghai: 'shanghai' };
const NACH_PUNKTEN = ['jagd', 'shanghai', 'halb', 'bob'];   // hier gewinnen die meisten Punkte

// Bestwerte: jede Regel-Mischung hat ihren eigenen
const REIN = { egal: ['', ''], doppel: ['-di', ', Double In'] };
const RAUS = { egal: ['', ''], doppel: ['-do', ', Double Out'], master: ['-mo', ', Master Out'] };
const RING = { egal: ['', ''], doppel: ['-doppel', ', nur Doppel'], dreifach: ['-dreifach', ', nur Dreifach'] };
const bestArt = (q) => ({
  runter: `runter-${q.laenge}${REIN[q.rein][0]}${RAUS[q.raus][0]}`,
  uhr: `uhr-${q.laenge}${RING[q.ring][0]}`,
  cricket: 'cricket', halb: 'halb', bob: 'bob',
}[q.variante] ?? `${q.variante}-${q.laenge}`);

const r = erstelleRahmen({
  gameId: 'darts',
  name: 'Darts',
  untertitel: { comic: 'Auf dem Jahrmarkt', edel: 'An der Holzwand', dos: 'DARTS.EXE' },
  gegner: ['allein', 'computer', 'zuzweit'],
  stufeImmer: true,
  stufenText: (e) => (e.gegner === 'computer' ? 'So stark pendelt das Fadenkreuz – und so gut wirft der Computer.' : 'So stark pendelt das Fadenkreuz beim Zielen.'),
  standard: { variante: 'jagd', runden: 5, start: 101, rein: 'egal', schluss: 'egal', werten: 'punkte', uhrziel: 10, ring: 'egal', shanghai: 7, hinweis: 0 },
  menue: [
    {
      id: 'variante', titel: 'Spiel',
      optionen: () => Object.entries(SPIELE).map(([id, [name]]) => [id, name]),
      text: (e) => SPIELE[e.variante][1],
    },
    { id: 'runden', titel: 'Runden', wenn: (e) => e.variante === 'jagd', optionen: () => [[3, '3'], [5, '5'], [10, '10']] },
    { id: 'start', titel: 'Start bei', wenn: (e) => e.variante === 'runter', optionen: () => [[101, '101'], [701, '701']] },
    { id: 'rein', titel: 'Anfangen', wenn: istX01, optionen: () => [['egal', 'Egal wo'], ['doppel', 'Double In', 'erst ein Doppel']] },
    { id: 'schluss', titel: 'Aufhören', wenn: istX01, optionen: () => [['egal', 'Egal wo'], ['doppel', 'Double Out', 'mit Doppel'], ['master', 'Master Out', 'Doppel/Dreifach']] },
    { id: 'werten', titel: 'Wertung', wenn: (e) => e.variante === 'cricket' && e.gegner !== 'allein', optionen: () => [['punkte', 'Mit Punkten'], ['ohne', 'Ohne Punkte', 'nur Tempo']] },
    { id: 'uhrziel', titel: 'Zahlen', wenn: (e) => e.variante === 'uhr', optionen: () => [[10, '1 bis 10'], [20, '1 bis 20 + Mitte']] },
    { id: 'ring', titel: 'Wohin', wenn: (e) => e.variante === 'uhr', optionen: () => [['egal', 'Ganzes Feld'], ['doppel', 'Nur Doppel'], ['dreifach', 'Nur Dreifach']] },
    { id: 'shanghai', titel: 'Runden', wenn: (e) => e.variante === 'shanghai', optionen: () => [[7, '1 bis 7'], [20, '1 bis 20']] },
  ],
  anleitung: (e) => [
    '<b>Werfen:</b> Halten = zielen, loslassen = werfen. Mit dem Finger auf der Scheibe, mit der Maustaste, der Leertaste oder A am Controller. Du hast 3 Pfeile pro Runde.',
    '<b>Der Kreis:</b> Dein Pfeil landet irgendwo im Kreis. Nur antippen ist reines Glück, da ist er riesig. Hältst du länger, wird er winzig. Dafür pendelt das Fadenkreuz immer weiter und schneller. Lass los, wenn es genau über dein Ziel schwingt!',
    '<b>Doch nicht?</b> Zieh von der Scheibe herunter und lass dann los.',
    '<b>Punkte:</b> Es zählt die Zahl am Rand. Schmaler Ring außen = doppelt (D), schmaler Ring innen = dreifach (T). Mitte = 50, Ring darum = 25. Die Mitte gilt als Doppel.',
    ...{
      jagd: ['<b>Punktejagd:</b> Alles zählt. Nach der letzten Runde gewinnen die meisten Punkte.'],
      runter: ['<b>Auf 0 zählen:</b> Du musst genau auf 0 kommen. Wirfst du zu viel, zählt die ganze Runde nicht.',
        '<b>Double In:</b> Deine Punkte zählen erst ab dem ersten Doppel. <b>Double Out:</b> Der letzte Pfeil muss ein Doppel sein. <b>Master Out:</b> Doppel oder Dreifach.'],
      cricket: ['<b>Cricket:</b> Nur 15 bis 20 und die Mitte zählen. Drei Treffer schließen eine Zahl (Doppel = 2, Dreifach = 3 Treffer).',
        '<b>Mit Punkten:</b> Hast du eine Zahl zu und der andere nicht, bringt sie dir Punkte. Du gewinnst, wenn alles zu ist und du nicht hinten liegst.'],
      uhr: ['<b>Rund um die Uhr:</b> Die leuchtende Zahl ist dran. Bei „Ganzes Feld“ zählen Doppel und Dreifach auch.'],
      shanghai: ['<b>Shanghai:</b> In jeder Runde zählt nur die leuchtende Zahl. Triffst du sie in einer Runde einfach, doppelt und dreifach, hast du sofort gewonnen!'],
      halb: ['<b>Halbieren:</b> Du startest mit 40 Punkten. Aufträge: 15, 16, ein Doppel, 17, 18, ein Dreifach, 19, 20, Mitte. Kein Treffer in der Runde halbiert deine Punkte.'],
      bob: ['<b>Bobs 27:</b> Du startest mit 27 Punkten und wirfst auf Doppel 1, Doppel 2 … bis zur Mitte. Treffer bringen den Wert des Doppels. Triffst du keins, wird er einmal abgezogen.'],
    }[regeln(e)],
  ],
  bestes: [
    ...[3, 5, 10].map((n) => [`jagd-${n}`, `Punktejagd, ${n} Runden (Punkte)`]),
    ...[101, 301, 501, 701].flatMap((n) => Object.values(REIN).flatMap(([a, x]) => Object.values(RAUS).map(([b, y]) => [`runter-${n}${a}${b}`, `${n}${x}${y} (Pfeile)`]))),
    ['cricket', 'Cricket allein (Pfeile)'],
    ...[[10, 'bis 10'], [20, 'bis zur Mitte']].flatMap(([n, t]) => Object.values(RING).map(([a, x]) => [`uhr-${n}${a}`, `Rund um die Uhr ${t}${x} (Pfeile)`])),
    ...[7, 20].map((n) => [`shanghai-${n}`, `Shanghai bis ${n} (Punkte)`]),
    ['halb', 'Halbieren (Punkte)'], ['bob', 'Bobs 27 (Punkte)'],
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
    p = R.neuePartie({ variante: regeln(e), laenge: laenge(e), rein: istX01(e) ? e.rein : 'egal', raus: e.schluss, ring: e.ring, werten: e.werten, anzahl: r.spieler.length });
    pfeile = [];
    raeumeAuf();
    zeigeTafeln();
    // In den ersten Spielen kurz erklären, wie das Werfen geht
    if ((e.hinweis = (e.hinweis ?? 0) + 1) <= 6) r.melde('Halten und loslassen!', 'Nur antippen trifft kaum. Halte, bis der Kreis klein ist!', 3);
  },
  merke: () => (p && !p.ende ? { p, pfeile } : null),
  setzeFort(d) {
    ({ p, pfeile } = d);
    R.ergaenze(p);
    einstellungenAnpassen(r.einst);
    raeumeAuf();
    if (p.wechsel) warte = 0.8;
    zeigeTafeln();
  },
  kurz: (d) => `${d.p.variante === 'runter' ? d.p.laenge : SPIELE[d.p.variante][0]} · ${d.p.spieler.map((x) => (d.p.variante === 'runter' ? x.rest : d.p.variante === 'cricket' ? `${geschlossen(x)} von 7` : x.punkte)).join(' : ')}`,
  rechne,
  zeichne,
  groesse,
});

const geschlossen = (x) => R.CRICKET.filter((z) => (x.marken[z] ?? 0) >= 3).length;

function raeumeAuf() {
  flug = halten = computerZiel = null;
  warte = 0;
  sperre = 0.3;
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

/** Das Fadenkreuz rutscht über den Finger, damit man es sehen kann. */
function fingerZiel() {
  const hoch = 62 * Math.min(1, Math.max(0, halten.hand.t - 0.08) / 0.25);
  return zuMm(halten.px, halten.py - hoch);
}
function beginne(art, mehr = {}) {
  halten = { art, hand: Z.neueHand(), ...mehr };
  zeiger = art === 'finger' ? null : art;
  $('meldung').hidden = true;   // nichts soll die Scheibe verdecken
}
function lassLos() {
  const { hand, weg } = halten;
  halten = null;
  if (weg || !bereit()) return;
  const stufe = r.einst.stufe, ab = Z.pendeln(hand, stufe);
  wirf(Z.landung({ x: ziel.x + ab.x, y: ziel.y + ab.y }, Z.kreis(hand, stufe)));
}

r.leinwand.addEventListener('pointerdown', (e) => {
  if (!bereit() || halten || sperre > 0 || e.button !== 0) return;
  const maus = e.pointerType === 'mouse';
  beginne(maus ? 'maus' : 'finger', { id: e.pointerId, px: e.clientX, py: e.clientY });
  try { r.leinwand.setPointerCapture(e.pointerId); } catch { /* egal */ }
  ziel = begrenze(zuMm(e.clientX, e.clientY));
});
r.leinwand.addEventListener('pointermove', (e) => {
  if (halten?.id === e.pointerId) {
    halten.px = e.clientX;
    halten.py = e.clientY;
  } else if (!halten && e.pointerType === 'mouse') {
    zeiger = 'maus';
    ziel = begrenze(zuMm(e.clientX, e.clientY));
  }
});
r.leinwand.addEventListener('pointerup', (e) => { if (halten && halten.id === e.pointerId) lassLos(); });
r.leinwand.addEventListener('pointercancel', (e) => { if (halten && halten.id === e.pointerId) halten = null; });
r.steuerung.bei('ok', () => { if (bereit() && !halten && sperre <= 0) beginne('taste'); });
addEventListener('blur', () => { halten = null; });

/** Ziel bewegen. Beim Halten geht das nur noch langsam: Sonst könnte man das Pendeln einfach ausgleichen. */
function bewegeZiel(dt) {
  if (halten && halten.art !== 'taste') {
    const wohin = halten.art === 'finger' ? fingerZiel() : zuMm(halten.px, halten.py);
    halten.weg = Math.hypot(wohin.x, wohin.y) > O.RAND + 25;
    if (halten.weg) return;
    const dx = wohin.x - ziel.x, dy = wohin.y - ziel.y, weit = Math.hypot(dx, dy);
    const frei = halten.art === 'finger' && halten.hand.t < FINGER_FREI;
    const k = frei || !weit ? 1 : Math.min(1, (Z.NACHFUEHREN * dt) / weit);
    ziel = begrenze({ x: ziel.x + dx * k, y: ziel.y + dy * k });
    return;
  }
  const a = r.steuerung.achse();
  if (!a.x && !a.y) return;
  if (!halten) zeiger = 'taste';
  const v = (halten ? Z.NACHFUEHREN : SCHIEBEN * Math.max(0.3, Math.hypot(a.x, a.y))) * dt;
  ziel = begrenze({ x: ziel.x + a.x * v, y: ziel.y + a.y * v });
}

function wirf(wo) {
  flug = { ...wo, t: 0 };
  r.klinge('wurf');
}

// ============================================================
//  ABLAUF
// ============================================================
function rechne(dt) {
  if (!p) return;
  sperre -= dt;
  if (bereit()) {
    bewegeZiel(dt);
    if (halten) {
      Z.halteWeiter(halten.hand, dt, r.einst.stufe);
      if (halten.art === 'taste' && !r.steuerung.gedrueckt('ok')) lassLos();
    }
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
  if (Math.hypot(x, y) < O.RAND) r.klinge('steckt');
  if (was === 'ueberworfen') { r.klinge('daneben'); r.melde('Zu viel!', 'Diese Runde zählt nicht.', 1.5); }
  else if (was === 'shanghai') { warte = 1.6; r.klinge('gut'); r.melde('Shanghai!', 'Einfach, doppelt und dreifach', 1.6); }
  else if (was === 'fertig') warte = 0.9;
  else if (treffer.punkte === 0) { r.klinge('daneben'); r.melde('Daneben!', '', 0.7); }
  else if (p.variante === 'jagd' || p.variante === 'runter' ? treffer.wert >= 25 : was === 'treffer') r.klinge('gut');
  if (p.wechsel) warte = was === 'ueberworfen' ? 1.7 : 1.3;
  const runde = p.spieler[wer].runden.at(-1);
  if (p.wechsel && runde < 0) { r.klinge('daneben'); r.melde(p.variante === 'halb' ? 'Halbiert!' : 'Kein Doppel!', `${runde} Punkte`.replace('-', '−'), 1.3); }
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
  const nachPunkten = NACH_PUNKTEN.includes(p.variante);
  let sterne = 0;
  if (allein && !p.ende.raus) sterne = R.sterne(p);
  const gewonnen = p.ende.sieger === 0;
  const bestes = allein || nachPunkten || gewonnen ? { art: bestArt(p), wert: nachPunkten ? ich.punkte : ich.pfeile, kleinerIstBesser: !nachPunkten } : null;
  // Cricket gegen andere hat andere Regeln als allein und zählt nicht als Bestwert
  const zaehlt = bestes && !p.ende.raus && !p.ende.shanghai && (allein || p.variante !== 'cricket');
  const endstand = (x) => (p.variante === 'runter' ? x.rest : p.variante === 'cricket' && p.werten === 'ohne' ? `${geschlossen(x)}/7` : x.punkte);
  r.ende({
    sieger: allein ? null : p.ende.sieger,
    sterne,
    titel: !allein ? '' : p.ende.raus ? 'Unter 0 – vorbei!' : p.ende.shanghai ? 'Shanghai!' : nachPunkten ? `${ich.punkte} Punkte!` : 'Geschafft!',
    text: !allein && p.ende.shanghai ? 'Mit einem Shanghai!' : allein && p.ende.raus ? `Du bist bis Runde ${ich.runden.length} von ${p.laenge} gekommen.` : '',
    zahlen: allein
      ? [[ich.pfeile, 'Pfeile'], ...(!['jagd', 'runter'].includes(p.variante) ? [] : [[Math.round(ich.runden.reduce((a, x) => a + x, 0) / ich.runden.length), 'pro Runde'], [Math.max(...ich.runden), 'beste Runde']])]
      : p.spieler.map((x, i) => [endstand(x), p.variante === 'runter' ? `Rest ${r.name(i)}` : r.name(i)]),
    bestes: zaehlt ? bestes : null,
    punkte: p.variante === 'jagd' ? ich.punkte : 0,
  });
}

// ============================================================
//  ANZEIGE
// ============================================================
const feldText = ({ zahl, faktor }) => {
  const ring = ['', '', 'Doppel', 'Dreifach'][faktor];
  if (zahl === 0) return `ein ${ring}`;
  if (zahl === 25) return faktor === 2 ? 'genau die Mitte (50)' : 'die Mitte (25 oder 50)';
  return ring ? `${ring} ${zahl}` : `die ${zahl}`;
};
const MARKEN = ['', '╱', '✕', '⊗'];

function schild(sp) {
  if (p.variante === 'runter') return { wert: sp.rest, klein: sp.drin ? 'übrig' : 'wartet auf Doppel' };
  if (p.variante === 'uhr') return { wert: sp.punkte >= (p.laenge >= 20 ? 21 : p.laenge) ? '✓' : R.zielName(sp.ziel), klein: 'gesucht' };
  if (p.variante === 'cricket') return p.werten === 'ohne' || p.spieler.length < 2 ? { wert: `${geschlossen(sp)}/7`, klein: 'zu' } : { wert: sp.punkte, klein: `${geschlossen(sp)}/7 zu` };
  return { wert: sp.punkte, klein: 'Punkte' };
}

function cricketTafel() {
  return `<table class="cricket"><tr><th></th>${p.spieler.map((_, i) => `<th>${html(r.name(i))}</th>`).join('')}</tr>
    ${R.CRICKET.map((z) => `<tr class="${p.spieler.every((x) => (x.marken[z] ?? 0) >= 3) ? 'zu' : ''}"><th>${z === 25 ? 'Mitte' : z}</th>${p.spieler.map((x) => `<td>${MARKEN[x.marken[z] ?? 0]}</td>`).join('')}</tr>`).join('')}</table>`;
}

function zeigeTafeln() {
  const x = p.spieler[p.amZug];
  r.zeigeStand(p.spieler.map(schild), p.spieler.length > 1 ? p.amZug : -1);

  const weg = p.variante === 'runter' && x.drin && !p.wechsel && !p.ende ? R.wegZurNull(x.rest, R.PFEILE - p.wurf.length, p.raus) : null;
  const auftrag = !p.wechsel && !p.ende && R.gesucht(p);
  const nurTreffer = p.variante === 'uhr' || p.variante === 'cricket';     // hier zählen Treffer statt Punkte
  const wurf = Array.from({ length: R.PFEILE }, (_, i) => p.wurf[i]);
  const runde = Math.min(p.laenge, x.runden.length + (p.wechsel || p.ende ? 0 : 1));
  $('wurf-tafel').innerHTML = `
    <h3>${NACH_PUNKTEN.includes(p.variante) ? `Runde ${runde} von ${p.laenge}` : p.spieler.length > 1 ? html(r.name(p.amZug)) : 'Diese Runde'}</h3>
    ${wurf.map((t) => (t ? `<div class="pfeil-zeile"><span>${t.name}</span><b>${nurTreffer ? '✓'.repeat(t.wert) || '–' : t.wert}</b></div>` : '<div class="pfeil-zeile offen"><span>–</span><b></b></div>')).join('')}
    ${nurTreffer ? '' : `<div class="summe"><span>Summe</span><b>${p.wurf.reduce((a, t) => a + t.wert, 0)}</b></div>`}
    ${weg ? `<p class="tipp-zeile">Tipp für 0:<br><b>${weg.map(R.feldName).join(' + ')}</b></p>` : ''}
    ${auftrag ? `<p class="tipp-zeile">${p.variante === 'runter' ? 'Zum Anfangen' : 'Triff'}:<br><b>${feldText(auftrag)}</b></p>` : ''}`;
  $('verlauf-tafel').innerHTML = p.variante === 'cricket' ? cricketTafel() : `
    <h3>${p.variante === 'uhr' ? 'Treffer pro Runde' : 'Punkte pro Runde'}</h3>
    <table><tr>${p.spieler.map((_, i) => `<th>${html(r.name(i))}</th>`).join('')}</tr>
    ${(() => {
    const n = Math.max(...p.spieler.map((sp) => sp.runden.length));
    const ab = Math.max(0, n - (r.bw > r.bh ? 10 : 5));
    return Array.from({ length: n - ab }, (_, i) => `<tr>${p.spieler.map((sp) => `<td>${String(sp.runden[ab + i] ?? '&nbsp;').replace('-', '−')}</td>`).join('')}</tr>`).join('') || `<tr>${p.spieler.map(() => '<td>–</td>').join('')}</tr>`;
  })()}</table>`;
  for (const id of ['wurf-tafel', 'verlauf-tafel']) $(id).hidden = false;
}

function zeichne(g, { optik, bw, bh, uhr }) {
  if (r.modus !== 'spiel') { halten = null; sperre = 0.3; }   // Pause bricht den Wurf ab
  O.zeichneWand(g, optik, bw, bh, mitte);
  g.save();
  g.translate(mitte.x, mitte.y);
  O.zeichneScheibe(g, optik, s, r.mass);
  g.scale(s, s);
  const auftrag = p && r.modus === 'spiel' && !p.ende && !p.wechsel && R.gesucht(p);
  if (auftrag) O.zeichneZiel(g, optik, auftrag.zahl, auftrag.faktor, uhr);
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
    const stufe = r.einst.stufe;
    let wo = null, radius = 0, genau = false;
    if (halten) {
      const ab = Z.pendeln(halten.hand, stufe);
      wo = { x: ziel.x + ab.x, y: ziel.y + ab.y };
      radius = Z.kreis(halten.hand, stufe);
      genau = Z.istGenau(halten.hand, stufe);
    } else if (zeiger && bereit()) {
      wo = ziel;
      radius = Z.HAND[stufe].kreis[0];
    } else if (computerZiel && warte <= 0) {
      const rest = 0.8 - computerZiel.t;
      wo = { x: computerZiel.x + Math.sin(uhr * 7) * 16 * rest, y: computerZiel.y + Math.cos(uhr * 6) * 16 * rest };
      radius = 8 + rest * 45;
    }
    if (wo) {
      g.save();
      g.globalAlpha = halten?.weg ? 0.25 : 1;
      g.translate(wo.x, wo.y);
      O.zeichneFadenkreuz(g, optik, radius, { genau, ruhig: !halten });
      g.restore();
    }
  }
  g.restore();
}

einstellungenAnpassen(r.einst);
r.starte();
