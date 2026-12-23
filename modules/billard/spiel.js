// ============================================================
//  BILLARD – Ablauf und Bedienung (Pool und Snooker)
//
//  Start- und Speicherformat: siehe js/minispiele/rahmen.js
//    eigene Einstellungen: { tisch: 'pool' | 'snooker', spiel: 'jagd' | 'acht' | 'neun', anzahl: 6 | 10 | 15,
//      rote: 6 | 10 | 15, regelnAcht, regelnNeun, regelnSnooker: 'einfach' | 'kneipe' | 'turnier',
//      computer: Gegner aus computer.js, hilfeWeg, hilfeAbprall: true | false }
//    bestes: raeumen-6 / raeumen-10 / raeumen-15 (Stöße, je weniger desto besser), snooker-serie (Punkte)
//
//  Bedienung: zielen, dann gedrückt halten. Der Kraftbalken pendelt auf und ab, loslassen = stoßen.
//    Finger: auf den Tisch zeigen = zielen, Kraftbalken neben dem Tisch halten (Finger wegziehen = abbrechen)
//    Maus:   bewegen = zielen, Maustaste halten (rechte Taste = abbrechen), Mausrad = fein zielen
//    Tastatur/Gamepad: links/rechts zielen, hoch/runter fein, ok halten,
//                      extra = weiße Kugel verschieben, wechseln = Loch für die 8 ansagen
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { erstelleRahmen } from '../../js/minispiele/rahmen.js';
import { ton, rauschen } from '../../js/minispiele/klang.js';
import * as P from './physik.js';
import * as G from './regeln.js';
import * as O from './optiken.js';
import { GEGNER, computerStoss, computerWahl, vorschlagLoch } from './computer.js';
import { hilfeSeiten } from './erklaerung.js';

const $ = (id) => document.getElementById(id);
const ZUG = 42;               // so weit (Tisch-Maß) geht der Queue bei voller Kraft zurück
const PENDEL = 1.1;           // Sekunden, die der Kraftbalken von leer bis voll braucht
const AB = 0.04;              // darunter ist es kein Stoß, sondern Abbrechen

let p = null;                 // laufende Partie
let phase = 'zielen';         // zielen | queue (stößt zu) | rollt | pause | computer | wahl
let winkel = 0, kraft = 0;    // Zielrichtung, Kraft 0…1
let dreht = 0;
let stoss = null, vorher = [];
let phaseZeit = 0;
let computer = null;          // geplanter Stoß des Computers
let finger = null;            // { id, art: 'zielen' | 'weisse' }
let laedt = null;             // Kraftbalken läuft: { quelle: 'taste' | 'maus' | 'balken', id, zeit }
let schiebt = false;          // weiße Kugel mit den Pfeiltasten verschieben
let mausRuhe = null;          // nach dem Feinzielen erst wieder folgen, wenn die Maus sich richtig bewegt
let zuletztGerechnet = 0, laeuftSeit = 0;
let faellt = [];              // Kugeln, die gerade ins Loch fallen
let letzterKlang = 0;
let mitte = { x: 0, y: 0 }, s = 1, hoch = false;
const bilder = new Map();     // Kugelnummer → { c, m, neu }

const mitRegeln = { acht: 'regelnAcht', neun: 'regelnNeun', snooker: 'regelnSnooker' };
const artVon = (e) => (e.tisch === 'snooker' ? 'snooker' : e.gegner === 'allein' ? 'raeumen' : e.spiel);
const REGELTEXT = {
  acht: { einfach: 'Erst alle Vollen oder Halben, dann die 8 in irgendein Loch.', kneipe: 'Die 8 muss ins gegenüberliegende Loch. Nach einem Foul: zwei Stöße.', turnier: 'Loch für die 8 ansagen, und eine Kugel muss an die Bande.' },
  neun: { einfach: 'Immer zuerst die kleinste Zahl treffen. Wer die 9 versenkt, gewinnt.', turnier: 'Dazu: Eine Kugel muss an die Bande, drei Fouls hintereinander verlieren.' },
  snooker: { einfach: 'Rot, Farbe, Rot, Farbe … Fouls bringen dem anderen Punkte.', turnier: 'Dazu: Nach einem Foul darf der andere nochmal stoßen oder zurücklegen.' },
};
const regelZeile = (art, namen) => ({
  id: mitRegeln[art], titel: 'Regeln', wenn: (e) => artVon(e) === art && e.gegner !== 'allein',
  optionen: () => namen, text: (e) => REGELTEXT[art][e[mitRegeln[art]]],
});
const EINFACH = ['einfach', 'Einfach'], TURNIER = ['turnier', 'Turnier'];

const r = erstelleRahmen({
  gameId: 'billard',
  name: 'Billard',
  untertitel: { comic: 'Kugeln, Löcher, Queue', edel: 'Der grüne Tisch', dos: 'BILLARD.EXE' },
  gegner: ['computer', 'zuzweit', 'allein'],
  ohneStufe: true,
  computer: (e) => GEGNER[e.computer] ?? GEGNER.mia,
  siegSterne: (e) => (GEGNER[e.computer] ?? GEGNER.mia).sterne,
  standard: { tisch: 'pool', spiel: 'acht', anzahl: 10, rote: 6, regelnAcht: 'einfach', regelnNeun: 'einfach', regelnSnooker: 'einfach', computer: 'mia', hilfeWeg: true, hilfeAbprall: true },
  menue: [
    {
      id: 'computer', titel: 'Wer?', wenn: (e) => e.gegner === 'computer',
      optionen: () => Object.entries(GEGNER).map(([id, g]) => [id, `${g.symbol} ${g.name}`, '★'.repeat(g.sterne)]),
      text: (e) => GEGNER[e.computer]?.text,
    },
    { id: 'tisch', titel: 'Tisch', optionen: () => [['pool', 'Pool-Billard'], ['snooker', 'Snooker']] },
    { id: 'spiel', titel: 'Spiel', wenn: (e) => e.tisch === 'pool' && e.gegner !== 'allein', optionen: () => [['jagd', 'Kugeljagd'], ['acht', '8-Ball'], ['neun', '9-Ball']] },
    regelZeile('acht', [EINFACH, ['kneipe', 'Kneipe'], TURNIER]),
    regelZeile('neun', [EINFACH, TURNIER]),
    regelZeile('snooker', [EINFACH, TURNIER]),
    {
      id: 'anzahl', titel: 'Kugeln', wenn: (e) => ['raeumen', 'jagd'].includes(artVon(e)),
      optionen: () => [[6, '6'], [10, '10'], [15, '15']],
      text: (e) => (e.gegner === 'allein' ? 'Räum den Tisch mit möglichst wenig Stößen leer.' : 'Jede versenkte Kugel zählt einen Punkt.'),
    },
    {
      id: 'rote', titel: 'Rote', wenn: (e) => e.tisch === 'snooker',
      optionen: () => [[6, '6', 'kurz'], [10, '10', 'mittel'], [15, '15', 'wie die Profis']],
      text: (e) => (e.gegner === 'allein' ? 'Räum ab und schaff eine möglichst hohe Serie.' : ''),
    },
    { id: 'hilfe', titel: 'Hilfen', schalter: [['hilfeWeg', 'Weiße Kugel'], ['hilfeAbprall', 'Abprallen']] },
  ],
  hilfeName: 'Regeln & Bedienung',
  anleitung: () => [],
  hilfeSeiten,
  bestes: [['raeumen-6', 'Abräumen, 6 Kugeln (Stöße)'], ['raeumen-10', 'Abräumen, 10 Kugeln (Stöße)'], ['raeumen-15', 'Abräumen, 15 Kugeln (Stöße)'], ['snooker-serie', 'Snooker allein, höchste Serie (Punkte)']],
  klang(art, optik, v = 1) {
    const dos = optik === 'dos';
    if (art === 'kugel') { if (dos) ton({ freq: 1500, dauer: 0.025, typ: 'square', laut: 0.02 + 0.05 * v }); else { ton({ freq: 2100, bis: 1500, dauer: 0.035, laut: 0.03 + 0.18 * v }); rauschen({ freq: 3600, dauer: 0.02, laut: 0.03 + 0.16 * v }); } }
    else if (art === 'bande') ton({ freq: 150, bis: 90, dauer: 0.08, typ: dos ? 'square' : 'triangle', laut: (dos ? 0.04 : 0.16) * v });
    else if (art === 'queue') { rauschen({ freq: 1500, dauer: 0.03, laut: 0.1 + 0.25 * v }); ton({ freq: 500, bis: 250, dauer: 0.05, typ: dos ? 'square' : 'triangle', laut: 0.08 }); }
    else if (art === 'loch') { ton({ freq: 240, bis: 90, dauer: 0.2, typ: dos ? 'square' : 'triangle', laut: dos ? 0.06 : 0.2 }); rauschen({ freq: 500, dauer: 0.22, laut: 0.12, nach: 0.08 }); }
    else if (art === 'foul') ton({ freq: 200, bis: 120, dauer: 0.35, typ: dos ? 'square' : 'sawtooth', laut: 0.06 });
  },
  vorschau() {
    const art = r.einst.tisch === 'snooker' ? 'snooker' : r.einst.spiel === 'neun' && r.einst.gegner !== 'allein' ? 'neun' : 'acht';
    p = G.neuePartie({ art, spieler: 2, rote: 15 });
    bilder.clear();
    faellt = [];
    phase = 'pause';
    $('kraft').hidden = $('wahl').hidden = true;
  },
  neu() {
    const e = r.einst, art = artVon(e);
    p = G.neuePartie({ art, regeln: r.spieler.length > 1 ? e[mitRegeln[art]] : 'einfach', anzahl: e.anzahl, rote: e.rote, spieler: r.spieler.length });
    beginne();
    r.melde(r.spieler.length > 1 ? `${r.name(0)} beginnt` : 'Anstoß!', 'Zielen, gedrückt halten, bei der richtigen Kraft loslassen. Die Weiße darfst du vorher verschieben.', 2.6);
  },
  merke: () => (p && !p.ende && phase !== 'rollt' && phase !== 'queue' && phase !== 'pause' ? p : null),
  setzeFort(d) {
    p = d;
    // Partien aus der ersten Fassung kennen die neuen Felder noch nicht
    p.regeln ??= 'einfach';
    p.wahl ??= null;
    if (p.art === 'acht') { p.letztesLoch ??= [null, null]; p.extra ??= 0; p.ansage ??= null; }
    P.setzeTisch(G.tischFuer(p.art));
    beginne();
  },
  kurz: (d) => ({ raeumen: `Abräumen · ${d.stoesse} Stöße`, jagd: `Kugeljagd · ${d.punkte.join(' : ')}`, acht: '8-Ball', neun: '9-Ball', snooker: `Snooker · ${d.punkte.join(' : ')}` }[d.art]),
  rechne,
  zeichne,
  groesse,
});

function beginne() {
  bilder.clear();
  faellt = [];
  finger = laedt = computer = null;
  setzeKraft(0);
  $('kraft').hidden = false;
  naechsterStoss();
}

function naechsterStoss() {
  phaseZeit = 0;
  computer = null;
  laedt = null;
  schiebt = false;
  phase = p.wahl ? 'wahl' : r.istComputer(p.amZug) ? 'computer' : 'zielen';
  if (phase === 'zielen' && G.aufAcht(p) && p.regeln === 'turnier') p.ansage ??= vorschlagLoch(p);
  const w = G.weisse(p);
  // Vorschlag: auf die nächste erlaubte Kugel zielen
  const ziele = G.erlaubte(p);
  if (p.anstoss) winkel = Math.atan2(P.H / 2 - w.y, 146 - w.x);
  else if (ziele.length) {
    const n = ziele.reduce((a, b) => (Math.hypot(b.x - w.x, b.y - w.y) < Math.hypot(a.x - w.x, a.y - w.y) ? b : a));
    winkel = Math.atan2(n.y - w.y, n.x - w.x);
  }
  zeigeWahl();
  zeigeStand();
}

function zeigeStand() {
  $('kraft').classList.toggle('aus', phase !== 'zielen');
  const punkt = (n) => `<i style="background:${n > 8 && n < 16 ? `linear-gradient(#fff 25%, ${O.kugelFarbe(n)} 25% 75%, #fff 75%)` : O.kugelFarbe(n)}"></i>`;
  if (p.art === 'raeumen') { r.zeigeStand([{ wert: p.stoesse, klein: 'Stöße' }]); return; }
  r.zeigeStand(p.punkte.map((x, i) => {
    const dran = i === p.amZug;
    if (p.art === 'jagd') return { wert: x, klein: x === 1 ? 'Kugel' : 'Kugeln' };
    if (p.art === 'neun') {
      const n = G.erlaubte(p)[0]?.n;
      return { wert: dran && n ? `Zuerst ${n}` : '', klein: p.regeln === 'turnier' && p.fouls[i] ? `${p.fouls[i]}. Foul` : '', bild: dran && n ? `<span class="kugeln immer">${punkt(n)}</span>` : '' };
    }
    if (p.art === 'snooker') {
      const farben = p.freiball ? [31, 22, 23, 24, 25, 26, 27] : p.dran === 'rot' ? [31] : p.dran === 'farbe' ? [22, 23, 24, 25, 26, 27] : [20 + p.dran];
      const text = p.freiball ? 'Freiball' : p.dran === 'rot' ? 'Rot' : p.dran === 'farbe' ? 'Farbe' : G.FARBNAMEN[p.dran] ?? '';
      return { wert: x, klein: dran && !p.ende ? text + (p.serie ? ` · Serie ${p.serie}` : '') : '', bild: dran && !p.ende ? `<span class="kugeln immer">${farben.map(punkt).join('')}</span>` : '' };
    }
    const rest = G.restVon(p, i), g = p.gruppen[i];
    return { wert: g ? rest.length || '8' : '–', klein: !g ? '' : !rest.length ? 'jetzt die 8!' : g === 'voll' ? 'Volle' : 'Halbe', bild: `<span class="kugeln">${rest.map((k) => punkt(k.n)).join('')}</span>` };
  }), p.punkte.length > 1 ? p.amZug : -1);
}

// ---------- Entscheidung nach einem Foul ----------
const WAHLTEXT = {
  selbst: () => 'Selbst spielen',
  nochmal: () => `${r.name(1 - p.amZug)} nochmal`,
  zurueck: () => 'Zurücklegen, nochmal',
  neu: () => 'Neu aufbauen',
};
let wahlNr = 0;
function zeigeWahl() {
  const an = phase === 'wahl' && !r.istComputer(p.amZug);
  $('wahl').hidden = !an;
  if (!an) return;
  wahlNr = 0;
  $('wahl').innerHTML = '<span></span>' + p.wahl.optionen.map((o) => `<button type="button" data-wahl="${o}"></button>`).join('');
  $('wahl').firstChild.textContent = `${r.name(p.amZug)}, was möchtest du?`;
  $('wahl').querySelectorAll('button').forEach((b) => { b.textContent = WAHLTEXT[b.dataset.wahl](); });
  markiereWahl(0);
}
function markiereWahl(schritt) {
  const alle = [...$('wahl').querySelectorAll('button')];
  wahlNr = (wahlNr + schritt + alle.length) % alle.length;
  alle.forEach((b, i) => b.classList.toggle('gewaehlt', i === wahlNr));
}
function waehle(was) {
  const wer = r.name(p.amZug), pc = r.istComputer(p.amZug);
  if (pc && was !== 'selbst') r.melde({ nochmal: `${wer}: „Du nochmal!“`, zurueck: `${wer}: „Zurücklegen, bitte!“`, neu: `${wer} baut neu auf` }[was], was === 'zurueck' ? 'Du versuchst denselben Stoß noch einmal.' : '', 2.2);
  G.entscheide(p, was);
  if (was === 'neu') bilder.clear();
  naechsterStoss();
  r.merke();
}
$('wahl').addEventListener('click', (e) => {
  const b = e.target.closest('[data-wahl]');
  if (b && phase === 'wahl' && r.modus === 'spiel') waehle(b.dataset.wahl);
});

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
const nah = (t, x, y, d) => Math.hypot(t.x - x, t.y - y) < d;

function artDesGriffs(t, maus) {
  const w = G.weisse(p);
  if (p.frei && nah(t, w.x, w.y, maus ? P.R * 1.3 : 7)) return 'weisse';
  if (G.aufAcht(p) && p.regeln === 'turnier') {
    const i = P.LOECHER.findIndex((l) => nah(t, l.x, l.y, 9));
    if (i >= 0) { p.ansage = i; r.klinge('klick'); r.merke(); return 'loch'; }
  }
  return maus ? 'stoss' : 'zielen';
}

r.leinwand.addEventListener('pointerdown', (e) => {
  const maus = e.pointerType === 'mouse';
  document.body.classList.toggle('mit-maus', maus);
  if (!bereit() || finger || laedt) return;
  if (maus && e.button !== 0) return;
  const t = zumTisch(e.clientX, e.clientY);
  const art = artDesGriffs(t, maus);
  try { r.leinwand.setPointerCapture(e.pointerId); } catch { /* egal */ }
  if (art === 'stoss') { laedt = { quelle: 'maus', id: e.pointerId, zeit: 0 }; return; }
  finger = { id: e.pointerId, art };
  if (art === 'zielen') bewege(t);
});
r.leinwand.addEventListener('pointermove', (e) => {
  if (!bereit()) return;
  if (laedt?.id === e.pointerId) { if (e.buttons & 2) brichAb(); return; }
  const t = zumTisch(e.clientX, e.clientY);
  if (finger?.id === e.pointerId) bewege(t);
  else if (e.pointerType === 'mouse' && !finger && !laedt && !e.buttons) {
    document.body.classList.add('mit-maus');
    if (mausRuhe && Math.hypot(e.clientX - mausRuhe.x, e.clientY - mausRuhe.y) < 12) return;
    mausRuhe = null;
    ziele(t);
  }
});
r.leinwand.addEventListener('pointerup', (e) => {
  if (laedt?.id === e.pointerId) { loslassen(); return; }
  if (finger?.id !== e.pointerId) return;
  if (finger.art === 'weisse') r.merke();
  finger = null;
});
r.leinwand.addEventListener('pointercancel', (e) => {
  if (laedt?.id === e.pointerId) brichAb();
  if (finger?.id === e.pointerId) finger = null;
});
r.leinwand.addEventListener('contextmenu', (e) => e.preventDefault());
r.leinwand.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (!bereit() || finger || laedt) return;
  mausRuhe = { x: e.clientX, y: e.clientY };
  winkel += Math.sign(e.deltaY || e.deltaX) * 0.0025;
}, { passive: false });

function ziele(t) {
  const w = G.weisse(p);
  if (!nah(t, w.x, w.y, 5)) winkel = Math.atan2(t.y - w.y, t.x - w.x);
}
function bewege(t) {
  const w = G.weisse(p);
  if (finger.art === 'weisse') {
    if (G.platzFrei(p, t.x, t.y)) { w.x = t.x; w.y = t.y; }
  } else if (finger.art === 'zielen') ziele(t);
}
/** Losgelassen: stoßen. Nur kurz getippt oder der Balken fast leer: nichts passiert. */
function loslassen() {
  const kurz = laedt.zeit < 0.15;
  laedt = null;
  if (bereit() && !kurz && kraft > AB) stosse(); else setzeKraft(0);
}
function brichAb() { laedt = null; setzeKraft(0); }

function setzeKraft(k) {
  kraft = Math.max(0, Math.min(1, k));
  const voll = `${Math.round(kraft * 100)}%`;
  $('schiene').style.setProperty('--lang', `${hoch ? $('schiene').clientWidth : $('schiene').clientHeight}px`);
  $('schiene').style.setProperty('--kraft', kraft);
  $('fuellung').style[hoch ? 'width' : 'height'] = voll;
  $('fuellung').style[hoch ? 'height' : 'width'] = '100%';
  $('kraft-text').textContent = kraft > 0.03 ? voll : 'Halten';
}
// Der Kraftbalken neben dem Tisch: halten und loslassen
$('schiene').addEventListener('pointerdown', (e) => {
  if (!bereit() || finger || laedt) return;
  laedt = { quelle: 'balken', id: e.pointerId, zeit: 0 };
  try { $('schiene').setPointerCapture(e.pointerId); } catch { /* egal */ }
});
$('schiene').addEventListener('pointermove', (e) => {
  if (laedt?.id !== e.pointerId) return;
  const b = $('schiene').getBoundingClientRect(), weit = 70;   // Finger weit weggezogen = abbrechen
  if (e.clientX < b.left - weit || e.clientX > b.right + weit || e.clientY < b.top - weit || e.clientY > b.bottom + weit) brichAb();
});
$('schiene').addEventListener('pointerup', (e) => { if (laedt?.id === e.pointerId) loslassen(); });
$('schiene').addEventListener('pointercancel', (e) => { if (laedt?.id === e.pointerId) brichAb(); });

// Fein drehen: Knöpfe halten
const gehalten = { links: false, rechts: false };
document.querySelectorAll('[data-dreh]').forEach((k) => {
  k.addEventListener('pointerdown', () => { gehalten[k.dataset.dreh] = true; });
  for (const a of ['pointerup', 'pointercancel', 'pointerleave']) k.addEventListener(a, () => { gehalten[k.dataset.dreh] = false; });
});

// Tastatur und Gamepad. laeuftSeit: „ok“ aus dem Menü soll nicht gleich stoßen.
const frisch = () => performance.now() - laeuftSeit < 350 || !laeuftSeit;
r.steuerung.bei('ok', () => {
  if (r.modus !== 'spiel' || frisch()) return;
  if (phase === 'wahl' && !r.istComputer(p.amZug)) { waehle(p.wahl.optionen[wahlNr]); return; }
  if (!bereit() || laedt || finger) return;
  schiebt = false;
  laedt = { quelle: 'taste', zeit: 0 };
});
r.steuerung.bei('extra', () => { if (bereit() && p.frei && !laedt) { schiebt = !schiebt; r.klinge('klick'); if (!schiebt) r.merke(); } });
r.steuerung.bei('wechseln', () => {
  if (!bereit() || !G.aufAcht(p) || p.regeln !== 'turnier') return;
  p.ansage = [1, 2, 5, 0, 3, 4][p.ansage ?? 0];   // einmal rundherum
  r.klinge('klick');
});
for (const [a, v] of [['links', -1], ['rechts', 1]]) r.steuerung.bei(a, () => { if (r.modus === 'spiel' && phase === 'wahl' && !r.istComputer(p.amZug)) markiereWahl(v); });

/** Pfeiltasten, solange man zielt. */
function tastenZielen(dt) {
  const g = r.steuerung.gedrueckt;
  const quer = g('rechts') - g('links'), laengs = g('runter') - g('hoch');
  if (schiebt) {
    const w = G.weisse(p), v = dt * 28;
    const [x, y] = hoch ? [-laengs * v, quer * v] : [quer * v, laengs * v];
    if (G.platzFrei(p, w.x + x, w.y + y)) { w.x += x; w.y += y; }
    return;
  }
  const dreh = Math.sign(quer + gehalten.rechts - gehalten.links);
  dreht = dreh ? Math.min(1, dreht + dt / 1.4) : 0;
  winkel += dreh * dt * (0.03 + 1.1 * dreht * dreht) + laengs * dt * 0.02;
}

/** Der Kraftbalken pendelt, solange gehalten wird. */
function pendle(dt) {
  if (!laedt) return;
  laedt.zeit += dt;
  const t = (laedt.zeit / PENDEL) % 2;
  if (laedt.quelle === 'taste' && !r.steuerung.gedrueckt('ok')) loslassen();
  else setzeKraft(t < 1 ? t : 2 - t);
}

function stosse() {
  phase = 'queue';
  phaseZeit = 0;
  vorher = G.erlaubte(p).map((k) => k.n);
  G.vorDemStoss(p);
  stoss = G.neuerStoss();
  finger = laedt = null;
  schiebt = false;
  zeigeStand();
}

// ============================================================
//  ABLAUF
// ============================================================
function rechne(dt) {
  const jetzt = performance.now();
  if (jetzt - zuletztGerechnet > 250) {
    // Neu gestartet oder aus der Pause zurück: angefangenen Stoß vergessen
    laeuftSeit = jetzt;
    if (phase === 'zielen') { finger = laedt = null; setzeKraft(0); }
  }
  zuletztGerechnet = jetzt;
  phaseZeit += dt;
  faellt = faellt.filter((f) => (f.t += dt / 0.28) < 1);
  // Liegen alle Kugeln still, drehen sie sich so, dass man die Zahlen lesen kann
  if (phase !== 'rollt') for (const [n, b] of bilder) if (n && !b.lesbar) { b.lesbar = O.zeigeZahl(b.m, n, dt); b.neu = true; }
  if (phase === 'zielen') { if (!laedt) tastenZielen(dt); pendle(dt); }
  else if (phase === 'computer') computerDenkt();
  else if (phase === 'wahl') { if (r.istComputer(p.amZug) && phaseZeit > 1.8) waehle(computerWahl(p)); }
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
  G.schreibeMit(stoss, art, a, b);
  if (art === 'stoss') {
    if (v > 6 && performance.now() - letzterKlang > 22) { letzterKlang = performance.now(); r.klinge('kugel', Math.min(1, v / 260)); }
  } else if (art === 'bande') { if (b > 12) r.klinge('bande', Math.min(1, b / 220)); }
  else {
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
  const dran = `${r.name(p.amZug)} ist dran`;
  const mensch = !r.istComputer(p.amZug);
  const hinlegen = p.frei && mensch ? 'Du darfst die weiße Kugel verschieben.' : '';
  if (erg.text) r.melde(erg.text, [erg.klein, wechsel ? `${dran}.` : '', hinlegen].filter(Boolean).join(' '), 2.8);
  else if (erg.neueGruppe) r.melde(`${r.name(alterSpieler)}: die ${erg.neueGruppe === 'voll' ? 'Vollen (1–7)' : 'Halben (9–15)'}`, 'Diese Kugeln musst du versenken, dann die 8.', 2.4);
  else if (wechsel) { r.melde(dran, '', 1); r.klinge('wechsel'); }
  else if (erg.plus) r.melde(`+${erg.plus}`, p.serie > erg.plus ? `Serie: ${p.serie}` : '', 0.9);
  if (mensch && !erg.foul && G.aufAcht(p) && p.regeln !== 'einfach' && G.erlaubte(p).length) {
    r.melde('Jetzt die 8!', p.regeln === 'turnier' ? 'Tipp das Loch an, in das sie soll.' : G.achtLoch(p) === null ? '' : 'Sie muss in das leuchtende Loch.', 2.4);
  }
  naechsterStoss();
  r.merke();
}

function ende() {
  $('kraft').hidden = $('wahl').hidden = true;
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
  } else if (p.art === 'snooker' && p.punkte.length === 1) {
    const voll = (p.kugeln.length - 7) * 8 + 27, anteil = p.punkte[0] / voll;
    r.ende({
      sterne: anteil > 0.6 ? 3 : anteil > 0.3 ? 2 : 1,
      titel: 'Tisch leer!',
      zahlen: [[p.punkte[0], 'Punkte'], [p.beste[0], 'höchste Serie'], [p.stoesse, 'Stöße']],
      bestes: { art: 'snooker-serie', wert: p.beste[0] },
      punkte: p.punkte[0],
    });
  } else {
    r.ende({
      sieger: p.ende.sieger, text: p.ende.grund ?? '',
      zahlen: p.art === 'neun' ? [[p.stoesse, 'Stöße']] : p.art !== 'acht' ? p.punkte.map((x, i) => [x, r.name(i)]) : p.punkte.map((_, i) => [G.restVon(p, i).length, `Rest ${r.name(i)}`]),
    });
  }
}

/** Der Computer legt die Weiße hin, dreht den Queue zum Ziel, zieht auf und stößt. */
function computerDenkt() {
  if (phaseZeit < 0.7) return;
  const w = G.weisse(p);
  if (!computer) {
    computer = { ...computerStoss(p, r.einst.computer), ab: winkel };
    if (p.frei) { w.x = computer.x; w.y = computer.y; }
    if (computer.loch !== undefined && p.regeln === 'turnier') p.ansage = computer.loch;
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
  const zielt = r.modus !== 'menue' && r.modus !== 'ende' && (phase === 'zielen' || phase === 'queue' || (phase === 'computer' && computer));
  const da = p.kugeln.filter((k) => !k.weg);
  const rad = P.R * s;
  if (optik !== 'dos') {
    g.fillStyle = 'rgba(0,0,0,.3)';
    for (const k of da) { const q = zumSchirm(k.x, k.y); g.beginPath(); g.ellipse(q.x + rad * 0.22, q.y + rad * 0.38, rad, rad * 0.95, 0, 0, 7); g.fill(); }
  }
  if (zielt && phase === 'zielen') {
    aufTisch();
    const treff = P.strahl(p.kugeln, w.x, w.y, winkel);
    O.zeichneZielhilfe(g, optik, w, treff, winkel, { weg: r.einst.hilfeWeg, abprall: r.einst.hilfeAbprall }, !treff.kugel || G.erlaubte(p).includes(treff.kugel));
    g.restore();
  }
  const loch = zielt ? G.achtLoch(p) : null;
  if (loch !== null) { aufTisch(); O.zeichneLochMarke(g, optik, P.LOECHER[loch], uhr); g.restore(); }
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
    const q = zumSchirm(w.x, w.y), a = rad * (1.75 + 0.18 * Math.sin(uhr * (schiebt ? 14 : 5)));
    g.fillStyle = { comic: '#ffe95c', edel: '#ffd98a', dos: '#ffff55' }[optik];
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(q.x, q.y); g.rotate((i * Math.PI) / 2);
      g.beginPath(); g.moveTo(a + rad * 0.55, 0); g.lineTo(a, -rad * 0.42); g.lineTo(a, rad * 0.42); g.fill(); g.restore();
    }
  }
  if (zielt) {
    aufTisch();
    const zu = phase === 'queue' ? Math.max(0, 1 - phaseZeit / 0.09) : 1;
    O.zeichneQueue(g, optik, w.x, w.y, winkel, kraft * ZUG * zu, s * r.mass);
    if (kraft > 0 && phase !== 'queue') O.zeichneKraftring(g, optik, w.x, w.y, kraft, hoch);
    g.restore();
  }
}

// Beim Öffnen steht immer der Computer als Gegner bereit. Zu zweit oder allein wählt man selbst.
if (leseStartParameter().mode !== 'zuzweit') r.einst.gegner = 'computer';
r.starte();
