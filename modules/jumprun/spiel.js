// ============================================================
//  JUMP & RUN – Spielablauf
//
//  Start:  ?game=jumprun&mode=solo&difficulty=1-5&lang=de&player=<profil>&ansicht=…
//  Speicherstand (Schlüssel "spielesammlung.v1.jumprun"):
//    sterne                         alle gesammelten Sterne
//    highscores                     beste Level-Ergebnisse
//    fortschritt.spieler[<id>]      { freigeschaltet, level: { <nr>: { geschafft, bestPunkte,
//                                     alleMuenzen, ohneTreffer, sterne } }, gesehen: [...] }
//    fortschritt.einstellungen      { musik, toene }
//  Zwischenstand: spielesammlung.v1._laufend.jumprun (laufendes Level, siehe storage.js)
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeSpielstand, speichereSpielstand, ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert } from '../../js/storage.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import { erstelleSteuerung, tastenName, padName } from '../../js/input.js';
import { profil } from '../../js/profile.js';
import { richteVollbildEin } from '../../js/vollbild.js';
import { beiUnterbrechung } from '../../js/unterbrechung.js';
import { T, DISTEL_INFO, KRISTALL_INFO, HELFER_INFO, FEDER_HOEHE, zeichneFeder, ladeLevel, feld, istFest, zeichneKacheln, zeichneHintergrund, zeichneDeko, zeichneZiel, zeichneHecke, zeichneSeil, zeichneScheibe, zeichneQuelle, zeichneStrom, zeichneBoe, bewege, muehlenPlatten, zeichneMuehle, zeichneSchluessel, zeichneStatue, zeichneStation, zeichneUeberWasser } from './welt.js';
import { abkuehlungAn, neuerHeld, bewegeHeld, angreifen, waffeBenutzen, schwertBereich, zeichneHeld, zeichneJunge, zeichnePfeil, HELD_TIPPS, STUFEN,
  ausStufe, stufeVon, wechseln, verliereAusruestung, naechsteAusruestung, nimmAusruestung } from './held.js';
import { zeichneFigur } from './gegner.js';
import { GEGNER, BOSS_INFOS, neuerBoss, bewegeBoss, bossOben, bossKoerper, bossGefaehrlich, bossGetroffen, zeichneBoss, zeichneGeschoss, zeichneVorschau, stern } from './gegner.js';
import { muenze, gegenstand, kreis, glied, fuelle, UMRISS } from './zeichnen.js';
import { stationHat, imWasser } from './held.js';
import * as klang from './klang.js';
import { erstelleTouch } from './touch.js';
import LEVEL_1 from './level/level-1.js';
import LEVEL_2 from './level/level-2.js';
import LEVEL_3 from './level/level-3.js';
import LEVEL_4 from './level/level-4.js';
import LEVEL_5 from './level/level-5.js';
import LEVEL_6 from './level/level-6.js';
import LEVEL_7 from './level/level-7.js';
import LEVEL_8 from './level/level-8.js';
import LEVEL_9 from './level/level-9.js';
import LEVEL_10 from './level/level-10.js';
import LEVEL_11 from './level/level-11.js';
import LEVEL_12 from './level/level-12.js';

const HELD_NAME = 'Theo';             // Name des Jungen – hier änderbar
const SCHRITT = 1 / 120;              // Physik rechnet 120-mal pro Sekunde
const SICHT_H = 13 * T;               // so viel Welt ist immer in der Höhe zu sehen

// Die 12 Level der Reise (gebaut sind die mit def)
const LEVELS = [
  { nummer: 1, welt: 'Wiese', name: 'Die Blumenwiese', farbe: '#bdf0a8', def: LEVEL_1 },
  { nummer: 2, welt: 'Wiese', name: 'Pusteblumen-Hügel', farbe: '#d9f5b0', def: LEVEL_2 },
  { nummer: 3, welt: 'Wald', name: 'Der Flüsterwald', farbe: '#9fd6a0', def: LEVEL_3 },
  { nummer: 4, welt: 'Wald', name: 'Pilzdorf', farbe: '#c7e6a3', def: LEVEL_4 },
  { nummer: 5, welt: 'Untergrund', name: 'Die Wurzelhöhlen', farbe: '#c9b7a3', def: LEVEL_5 },
  { nummer: 6, welt: 'Strand', name: 'Sandburg-Strand', farbe: '#ffe7a8', def: LEVEL_6 },
  { nummer: 7, welt: 'Strand', name: 'Die Kokos-Küste', farbe: '#ffd98a', def: LEVEL_7 },
  { nummer: 8, welt: 'Unterwasser', name: 'Das Blubbermeer', farbe: '#a8dcf5', def: LEVEL_8 },
  { nummer: 9, welt: 'Berg', name: 'Der Klapperberg', farbe: '#cfd3dc', def: LEVEL_9 },
  { nummer: 10, welt: 'Luft', name: 'Wolkenwege', farbe: '#e3f1ff', def: LEVEL_10 },
  { nummer: 11, welt: 'Luft', name: 'Die Windmühlen-Inseln', farbe: '#d6e8ff', def: LEVEL_11 },
  { nummer: 12, welt: 'Schloss', name: 'Das Wolkenschloss', farbe: '#e2cdf5', def: LEVEL_12 },
];

// ---------- Start, Profil, Speicherstand ----------
const start = leseStartParameter();
const GAME_ID = start.game || 'jumprun';
const spieler = profil(start.player);
const stand = ladeSpielstand(GAME_ID);
stand.fortschritt.spieler ??= {};
stand.fortschritt.einstellungen ??= { musik: true, toene: true };
stand.fortschritt.einstellungen.doppeltaste ??= false;   // eigener Doppelsprung-Knopf auf dem iPad (Standard: aus)
const mein = (stand.fortschritt.spieler[spieler.id] ??= { freigeschaltet: 1, level: {}, gesehen: [] });
const einst = stand.fortschritt.einstellungen;
klang.einstellen({ musik: einst.musik, toene: einst.toene });
const speichern = () => speichereSpielstand(GAME_ID, stand);

// ---------- Leinwand ----------
const leinwand = document.getElementById('leinwand');
const ctx = leinwand.getContext('2d');
let dpr = 1, skala = 1, sichtB = 800;

function groesseAnpassen() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  leinwand.width = Math.round(innerWidth * dpr);
  leinwand.height = Math.round(innerHeight * dpr);
  skala = leinwand.height / SICHT_H;
  sichtB = leinwand.width / skala;
}
addEventListener('resize', groesseAnpassen);
groesseAnpassen();

// ---------- Spielzustand ----------
// modus: 'menue' | 'start' | 'spiel' | 'lexikon' | 'pause' | 'sterben' | 'ziel'
let modus = 'menue';
let zeit = 0;
let levelNr = 1;
let versuch = 1;
const kam = { x: 0, y: 0 };
let gegner = [], gegenstaende = [], partikel = [], boss = null;
let punkte = 0, muenzen = 0, levelZeit = 0, getroffen = false;
let arenaAktiv = false, bossWeg = false, zielUhr = 0, todUhr = 0;
const gesehen = new Set(mein.gesehen);        // schon entdeckte Gegner/Ausrüstung
const ungelesen = new Set(mein.neu ?? []);    // rote Zahl am Info-i
// Spielmodi: Herzen pro Level. Hardcore erst, wenn das Level einmal geschafft ist.
const MODI = {
  leicht: { name: 'Leicht', herzen: 5, text: '5 Herzen, Waffen ohne Pause, Herzen gehen ins nächste Level mit', abkuehlung: false, mitnehmen: true },
  normal: { name: 'Normal', herzen: 3, text: '3 Herzen, Waffen brauchen Pausen', abkuehlung: true },
  hardcore: { name: 'Hardcore', herzen: 0, text: 'Keine Herzen – nur für geschaffte Level', abkuehlung: true },
};
mein.modus ??= mein.leicht ? 'leicht' : 'normal';
delete mein.leicht;
const maxHerzen = () => MODI[mein.modus]?.herzen ?? 3;   // so viele Herzen beim Start
const HERZ_GRENZE = 8;                                    // mit Herzchen aus dem Level höchstens so viele
const NEUSTART_HERZEN = 3;   // Leicht: wer ein Level (außer Level 1) neu startet, beginnt mit 3 Herzen
const hardcoreFrei = (nr) => !!mein.level[nr]?.geschafft;
const irgendeinLevelGeschafft = () => Object.values(mein.level).some((l) => l.geschafft);
let herzen = 3;
let halbesHerz = false;   // ein halbes Herz zählt erst, wenn ein zweites dazukommt
let sicher = null;                            // letzter sicherer Stand (Leicht-Modus)
let lexikonVon = 'spiel';                     // wohin das Lexikon zurückführt

const spiel = {
  held: null, welt: null, pfeile: [], geschosse: [],
  klang(name, quelle) {
    if (quelle && (quelle.x > kam.x + sichtB + 50 || quelle.x + quelle.w < kam.x - 50)) return;
    klang.spiele(name);
  },
  staub(x, y, anzahl = 4, farbe = '#fff') {
    for (let i = 0; i < anzahl; i++) {
      partikel.push({ art: 'staub', x: x + (Math.random() - 0.5) * 20, y: y - 4, vx: (Math.random() - 0.5) * 140, vy: -40 - Math.random() * 80, leben: 0.45, max: 0.45, r: 5 + Math.random() * 5, farbe });
    }
  },
  kisteGestossen,
  uhr: () => zeit,
  heldGetroffen,
  heldStirbt,
  tinte(x, y) {   // dunkle Tintenwolke, nimmt kurz die Sicht
    for (let i = 0; i < 7; i++) partikel.push({ art: 'tinte', x: x + (Math.random() - 0.5) * 80, y: y + (Math.random() - 0.5) * 60, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 80, leben: 3.2, max: 3.2, r: 40 + Math.random() * 30 });
  },
  bossBesiegt,
  waffeGewechselt() { touch.symbol(spiel.held); hudAktualisieren(); },
};

// ---------- Steuerung ----------
// Standard-Belegung für das Jump & Run (Aktion → Liste von Tasten bzw. Controller-Knöpfen).
// Jedes Profil kann sie im Menü "Tasten belegen" ändern (gespeichert in mein.tasten).
// Controller-Nummern: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 Back, 9 Start, 12–15 Steuerkreuz
const STANDARD_BELEGUNG = {
  tasten: {
    links: ['ArrowLeft', 'KeyA'], rechts: ['ArrowRight', 'KeyD'], hoch: ['ArrowUp', 'KeyW'], runter: ['ArrowDown', 'KeyS'],
    ok: ['Space', 'Enter'], schwert: ['KeyX', 'KeyJ'], bogen: ['KeyC', 'KeyK'], schild: ['KeyV', 'ShiftLeft'], extra: ['KeyF'],
    wechseln: ['KeyQ', 'Tab'], zurueck: ['Escape', 'Backspace'],
  },
  pad: {
    links: [14], rechts: [15], hoch: [12], runter: [13],
    ok: [0], schwert: [1], bogen: [2], schild: [4, 6], extra: [], wechseln: [3, 5], zurueck: [8, 9],
  },
};
const BELEGBAR = [
  ['links', 'Nach links'], ['rechts', 'Nach rechts'], ['hoch', 'Hoch', 'klettern, nach oben zielen und schlagen'],
  ['runter', 'Runter', 'nach unten schlagen'], ['ok', 'Springen', 'auch: im Menü bestätigen'],
  ['schwert', 'Schwert', 'wechselt kurz und schlägt'], ['bogen', 'Bogen', 'wechselt kurz und schießt'],
  ['schild', 'Schild', 'halten: stehen bleiben und abwehren'],
  ['extra', 'Angreifen', 'mit der Waffe in der Hand'], ['wechseln', 'Waffe wechseln'], ['zurueck', 'Pause / Zurück'],
];
const kopie = (b) => JSON.parse(JSON.stringify(b));
/** Eigene Belegung des Profils, fehlende Aktionen aus dem Standard. */
function meineBelegung() {
  const b = kopie(STANDARD_BELEGUNG);
  for (const art of ['tasten', 'pad']) {
    for (const [a] of BELEGBAR) if (Array.isArray(mein.tasten?.[art]?.[a])) b[art][a] = [...mein.tasten[art][a]];
  }
  return b;
}
const steuerung = erstelleSteuerung();
steuerung.belegen(meineBelegung());
const keineEingabe = { gedrueckt: () => false };
const touch = erstelleTouch(steuerung);
const istTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

steuerung.bei('ok', () => {
  if (modus === 'spiel') spiel.held.sprungPuffer = 0.13;
  else if (modus === 'lesen') weiterLesen();
  else if (modus === 'start') losGehts();
  else menueOk();
});
steuerung.bei('extra', () => { if (modus === 'spiel') angreifen(spiel.held, spiel); });
steuerung.bei('wechseln', waffeWechseln);
for (const w of ['schwert', 'bogen']) {
  steuerung.bei(w, () => {
    if (modus === 'spiel' && waffeBenutzen(spiel.held, w, spiel) === 'wechsel') klang.spiele('wechsel');
  });
}
function waffeWechseln() {
  if (modus !== 'spiel' || !wechseln(spiel.held)) return;
  klang.spiele('wechsel');   // Symbol und HUD folgen, wenn der Wechsel fertig ist (waffeGewechselt)
}
steuerung.bei('zurueck', () => {
  if (tastenMenue) tastenMenueZurueck();
  else if (modus === 'spiel') zeigePause();
  else if (modus === 'pause') weiter();
  else if (modus === 'lexikon') schliesseLexikon();
});
for (const [a, r] of [['hoch', -1], ['links', -1], ['runter', 1], ['rechts', 1]]) {
  steuerung.bei(a, () => { if (!['spiel', 'sterben', 'ziel', 'start'].includes(modus)) menueFokus(r); });
}
addEventListener('pointerdown', () => klang.aufwecken(), { passive: true });
leinwand.addEventListener('pointerdown', () => { if (modus === 'lesen') weiterLesen(); });

// ---------- Hinweis-Schild lesen: Spiel hält an, bis man weiterdrückt ----------
let lesenSeit = 0;
function schilderPruefen() {
  const held = spiel.held;
  for (const s of spiel.welt.schilder ?? []) {
    if (s.gelesen || !schildNah(s, held)) continue;
    // Kein Anhalten mehr: Die Sprechblase erscheint in der Nähe und verschwindet beim Weitergehen.
    s.gelesen = true;
    klang.spiele('info');
    return;
  }
}
function weiterLesen() {
  if (modus !== 'lesen' || zeit - lesenSeit < 0.5) return;   // kurz warten, damit man nicht aus Versehen wegdrückt
  modus = 'spiel';
}
const schildNah = (s, held) => Math.abs(held.x + held.w / 2 - s.x) < 3.5 * T && Math.abs(held.y + held.h - s.y) < 3 * T;
beiUnterbrechung(() => { if (modus === 'spiel') zeigePause(); });
document.getElementById('pause-knopf').addEventListener('click', () => { if (modus === 'spiel') zeigePause(); });
document.getElementById('info-knopf').addEventListener('click', () => zeigeLexikon('spiel'));
document.getElementById('wechsel-knopf').addEventListener('click', waffeWechseln);
// Doppelsprung-Knopf (im Pause-Menü einschaltbar): wirkt nur in der Luft wie ein zweiter Sprung
const doppelKnopf = document.getElementById('knopf-doppel');
const doppelKnopfZeigen = () => { doppelKnopf.hidden = !einst.doppeltaste; };
doppelKnopf.addEventListener('pointerdown', (e) => {
  e.preventDefault(); doppelKnopf.setPointerCapture(e.pointerId); doppelKnopf.classList.add('gedrueckt');
  if (modus === 'spiel' && !spiel.held.amBoden) { steuerung.loslassen('ok'); steuerung.druecke('ok'); }
});
for (const art of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  doppelKnopf.addEventListener(art, () => { doppelKnopf.classList.remove('gedrueckt'); steuerung.loslassen('ok'); });
}
document.getElementById('knopf-wechsel').addEventListener('pointerdown', (e) => { e.preventDefault(); waffeWechseln(); });
// Ton-Knopf: schaltet Musik und Geräusche zusammen stumm
const tonKnopf = document.getElementById('ton-knopf');
function tonAnzeigen() {
  tonKnopf.setAttribute('aria-pressed', String(!einst.stumm));
  tonKnopf.title = einst.stumm ? 'Ton an' : 'Ton aus';
}
tonKnopf.addEventListener('click', () => {
  einst.stumm = !einst.stumm;
  klang.stumm(einst.stumm);
  speichern();
  tonAnzeigen();
});
klang.stumm(!!einst.stumm);
tonAnzeigen();

// ============================================================
//  LEVEL STARTEN
// ============================================================

/**
 * Herzen beim Levelstart. Leicht: In Level 1 gibt es 5, beim Weiterspielen nimmt man
 * die Herzen mit (auch nur 1 oder 2, auch bis zu 8), bei jedem anderen Start eines
 * späteren Levels gibt es 3. Normal und Hardcore: immer gleich viele.
 */
function startHerzen(nr, mit) {
  if (!MODI[mein.modus]?.mitnehmen) return maxHerzen();
  if (mit) return Math.min(HERZ_GRENZE, mit.herzen);
  return nr === 1 ? maxHerzen() : NEUSTART_HERZEN;
}

/**
 * Durchmarsch: Wer bei Level 1 anfängt und jedes Level mit „Weiter“ erreicht,
 * ohne ein Level neu zu starten, ist auf einem Durchmarsch (mein.lauf).
 */
function laufBeimStart(nr, mit, zwischen) {
  if (zwischen) return;                                   // Fortsetzen ändert nichts
  if (nr === 1 && !mit) mein.lauf = { modus: mein.modus };
  else if (!mit || mein.lauf?.modus !== mein.modus) mein.lauf = null;
  speichern();
}

function starteLevel(nr, ausruestung = {}, neuerVersuch = false, zwischen = null, mit = null) {
  const eintrag = LEVELS[nr - 1];
  if (!eintrag?.def) return zeigeLevelwahl();
  if (mein.modus === 'hardcore' && !hardcoreFrei(nr)) return zeigeLevelwahl();
  if (!zwischen) loescheZwischenstand(GAME_ID);   // neu begonnen: alter Zwischenstand gilt nicht mehr
  levelNr = nr;
  versuch = zwischen ? zwischen.versuch ?? 1 : neuerVersuch ? versuch + 1 : 1;
  const welt = ladeLevel(eintrag.def);
  spiel.welt = welt;
  spiel.held = neuerHeld(welt.start, ausruestung);
  spiel.held.taucher = !!eintrag.def.wasser;        // Unterwasser: Taucherglocke auf
  spiel.pfeile.length = 0;
  spiel.geschosse.length = 0;
  partikel = [];
  gegenstaende = [];
  gegner = welt.gegner.map((g) => machGegner(g.art, g.x, g.y));
  // Hinweis-Schilder (tipps in der Level-Datei): stehen auf dem Boden der Spalte
  welt.schilder = (eintrag.def.tipps ?? []).map((t) => {
    let fy = t.y !== undefined ? t.y + 1 : 0;          // in Höhlen: Zeile angeben (Decke!)
    while (fy < welt.hoehe && !istFest(feld(welt, t.x, fy))) fy++;
    return { x: t.x * T + T / 2, y: fy * T, text: t.text };
  });
  if (welt.arena) {
    // Boden der Arena: erster fester Block unter dem ]-Zeichen (für Hecken und Krakenarme)
    let fy = welt.arena.fy;
    while (fy < welt.hoehe - 1 && !istFest(feld(welt, welt.arena.fx, fy))) fy++;
    welt.arena.boden = fy * T;
  }
  boss = welt.boss ? neuerBoss(welt.boss) : null;
  punkte = 0; muenzen = 0; levelZeit = 0; getroffen = false;
  herzen = startHerzen(nr, mit); halbesHerz = !!mit?.halb && MODI[mein.modus]?.mitnehmen; sicher = null;
  laufBeimStart(nr, mit, zwischen);
  abkuehlungAn(MODI[mein.modus]?.abkuehlung ?? true);
  arenaAktiv = false; bossWeg = false; zielUhr = 0;
  if (zwischen) setzeFort(zwischen);
  kam.x = 0;
  kam.y = spiel.held.y + spiel.held.h / 2 - SICHT_H * 0.72;
  kameraFolgen(1);
  hudAktualisieren(true);
  document.getElementById('hud').hidden = false;
  document.getElementById('touch').hidden = !istTouch;
  doppelKnopfZeigen();
  touch.symbol(spiel.held);

  modus = 'start';
  zeigeEbene(`
    <div class="karte" style="width:min(460px,100%)">
      <p style="margin:0;font-weight:900;opacity:.6">${eintrag.welt} · Level ${nr} von 12 · ${MODI[mein.modus].name}</p>
      <h1>${eintrag.name}</h1>
      ${zwischen ? '<p><b>Weiter geht’s</b> – genau da, wo du aufgehört hast.</p>'
        : versuch > 1 ? `<p><b>Versuch ${versuch}</b> – du schaffst das!</p>` : '<p>Sammle alle Münzen für die goldene Münzkrone.</p>'}
      <div class="reihe"><button class="gross haupt" data-aktion="los" data-standard>Los!</button></div>
    </div>`, true);
  clearTimeout(starteLevel.uhr);
  starteLevel.uhr = setTimeout(() => { if (modus === 'start') losGehts(); }, versuch > 1 || zwischen ? 1600 : 2600);
}

/** Neuer Gegner, Füße bei (x, y). */
function machGegner(art, x, y, extra = {}) {
  const [w, h] = GEGNER[art].groesse;
  return { art, x: x - w / 2, y: y - h, w, h, vx: 0, vy: 0, blick: -1, aktiv: false, tot: null, todZeit: 0, lauf: Math.random() * 3, ...extra };
}
/** Gegner mitten im Spiel dazu (z. B. Pilzchen) – kurz harmlos, damit es fair bleibt. */
spiel.neuerGegner = (art, x, y, extra = {}) => { gegner.push(machGegner(art, x, y, { aktiv: true, schonung: 0.5, ...extra })); };

// ---------- Zwischenstand: laufendes Level merken und fortsetzen ----------
// Gemerkt wird alles, was sich im Level verändert: Held, Gegner, Münzen,
// geöffnete Kisten, Punkte und der Endgegner.
function merkeZwischenstand() {
  if (!spiel.welt || !['spiel', 'pause', 'start', 'info'].includes(modus) || spiel.held.tot) return;
  const w = spiel.welt;
  speichereZwischenstand(GAME_ID, {
    levelNr, versuch, punkte, muenzen, levelZeit, getroffen, arenaAktiv, bossWeg, herzen, halbesHerz,
    held: spiel.held, gegner, gegenstaende, boss,
    karte: w.karte.map((z, fy) => z.map((c, fx) => { const b = w.broeckel.get(`${fx},${fy}`); return b && !b.wackelt ? b.c ?? '~' : c; }).join('')),
    schluesselListe: w.schluessel,
    muenzenWeg: w.muenzen.map((m) => m.weg),
    herzenWeg: w.herzen.map((h) => h.weg),
    herzenListe: w.herzen,
    seileOffen: w.seile.map((s) => s.offen),
    scheibenGetroffen: w.scheiben.map((z) => z.getroffen),
    muenzenListe: w.muenzen,
    kisten: [...w.kisten],
  }, spieler.id);
}

function setzeFort(d) {
  const w = spiel.welt;
  w.karte = d.karte.map((z) => z.split(''));
  if (Array.isArray(d.muenzenListe)) w.muenzen = d.muenzenListe;
  else d.muenzenWeg.forEach((weg, i) => { if (w.muenzen[i]) w.muenzen[i].weg = weg; });
  if (Array.isArray(d.herzenListe)) w.herzen = d.herzenListe;
  else d.herzenWeg?.forEach((weg, i) => { if (w.herzen[i]) w.herzen[i].weg = weg; });
  w.kisten = new Map(d.kisten);
  if (Array.isArray(d.schluesselListe)) w.schluessel = d.schluesselListe;
  d.seileOffen?.forEach((o, i) => { const s = w.seile[i]; if (s && o) { s.offen = true; s.laenge = s.unten - s.oben; } });
  d.scheibenGetroffen?.forEach((g, i) => { if (w.scheiben[i]) w.scheiben[i].getroffen = g; });
  Object.assign(spiel.held, d.held, { sprungPuffer: 0, schild: null, klettert: false });
  gegner = d.gegner;
  gegenstaende = d.gegenstaende;
  boss = d.boss;
  ({ punkte, muenzen, levelZeit, getroffen, arenaAktiv, bossWeg } = d);
  if (Number.isFinite(d.herzen)) herzen = d.herzen;
  halbesHerz = !!d.halbesHerz;
  if (!Array.isArray(spiel.held.schlaege)) spiel.held.schlaege = [];
  if (!Array.isArray(spiel.held.schuesse)) spiel.held.schuesse = [];
  // Beim Verlassen lief gerade die Endgegner-Ansage: beim Betreten der Arena neu starten
  if (boss && arenaAktiv && boss.zustand === 'schlaeft') arenaAktiv = false;
}

function losGehts() {
  versteckeEbene();
  modus = 'spiel';
  klang.spieleMusik(arenaAktiv ? spiel.welt.def.musik + ':boss' : spiel.welt.def.musik);
}

// ============================================================
//  SPIEL-SCHRITT (Physik und Regeln)
// ============================================================

const ueberlappt = (a, b, rand = 0) =>
  a.x + rand < b.x + b.w && a.x + a.w - rand > b.x && a.y + rand < b.y + b.h && a.y + a.h - rand > b.y;

function schritt(dt) {
  const { held, welt } = spiel;
  levelZeit += modus === 'spiel' ? dt : 0;
  if (held.starre > 0) { held.starre -= dt; held.sprungPuffer = 0; }
  bewegeHeld(held, modus === 'spiel' && !(held.starre > 0) ? steuerung : keineEingabe, welt, dt, spiel);
  plattformenSchritt(dt);

  // Arena-Wände
  if (welt.arena && arenaAktiv && !held.tot) {
    held.x = Math.max(welt.arena.von + 6, Math.min(welt.arena.bis - held.w - 6, held.x));
  }
  if (welt.arena && !bossWeg && boss && !held.tot) {
    held.x = Math.min(welt.arena.bis - held.w - 6, held.x);
  }

  if (held.amBoden && !held.tot) {
    const fy = Math.floor((held.y + held.h + 2) / T);
    const fest = (x) => { const c = feld(welt, Math.floor(x / T), fy); return istFest(c) || c === '-' || c === '@'; };
    if (fest(held.x - 20) && fest(held.x + held.w + 20)) sicher = { x: held.x, y: held.y };
  }
  const stachelArt = welt.def.welt === 'hoehle' ? 'kristall' : 'distel';
  if (!gesehen.has(stachelArt) && modus === 'spiel') {
    const x0 = Math.floor((kam.x + 60) / T), x1 = Math.floor((kam.x + sichtB - 60) / T);
    for (let fx = x0; fx <= x1; fx++) {
      for (let fy = 0; fy < welt.hoehe; fy++) {
        if (welt.karte[fy][fx] === '^') { entdeckt(stachelArt, fx * T + T / 2, fy * T); fx = x1 + 1; break; }
      }
    }
  }
  federnSchritt(dt);
  sandUndSeile(dt);
  bergSchritt(dt);
  luftSchritt(dt);
  schlossSchritt(dt);
  kistenStoss(dt);
  stationenSchritt(dt);
  sammeln();
  if (modus === 'spiel') {
    gegnerSchritt(dt);
    if (modus !== 'spiel') return;            // Infokasten geöffnet
    bossSchritt(dt);
    pfeileSchritt(dt);
    geschosseSchritt(dt);
    zielPruefen();
  } else if (boss?.tot) bewegeBoss(boss, dt, spiel);
  partikelSchritt(dt);
  kameraFolgen(dt);

  if (modus === 'sterben') {
    todUhr -= dt;
    if (todUhr <= 0) starteLevel(levelNr, 0, true);
  } else if (modus === 'ziel') {
    zielUhr += dt;
    if (held.amBoden && zielUhr > 0.6 && zielUhr < 1.8 && Math.floor(zielUhr * 2) !== Math.floor((zielUhr - dt) * 2)) held.vy = -520;
    if (zielUhr > 2.4) zeigeErgebnis();
  }
}

/** Pusteblumen und Sprungpilze: Wer von oben drauffällt, fliegt hoch. */
function federnSchritt(dt) {
  const { held, welt } = spiel;
  for (const f of welt.federn) {
    f.druck = Math.max(0, f.druck - dt);
    if (f.weg > 0) { f.weg -= dt; continue; }
    if (modus === 'spiel' && !gesehen.has(f.art) && f.x > kam.x + 60 && f.x < kam.x + sichtB - 60) entdeckt(f.art, f.x, f.y - 60);
    if (held.tot || held.vy <= 0) continue;
    const oben = f.y - FEDER_HOEHE[f.art];
    const fuss = held.y + held.h;
    if (Math.abs(held.x + held.w / 2 - f.x) > 30 || fuss < oben || fuss > oben + 24) continue;
    held.y = oben - held.h;
    held.doppel = false; held.dreh = 0;
    f.druck = 0.25;
    if (f.art === 'pusteblume') {
      held.vy = -1250;
      held.schweben = 99;                          // hält dich, bis du landest
      f.weg = 10;                                  // wächst in 10 s nach
      spiel.klang('puste');
      for (let i = 0; i < 16; i++) {
        partikel.push({ art: 'schirmchen', x: f.x + (Math.random() - 0.5) * 40, y: oben + 20, vx: (Math.random() - 0.5) * 200, vy: -60 - Math.random() * 160, leben: 2.2, max: 2.2 });
      }
    } else {
      held.vy = steuerung.gedrueckt('ok') ? -1320 : -1050;
      spiel.klang('feder');
    }
  }
}

function kistenStoss(dt) {
  for (const [k, t] of spiel.welt.stoss) {
    if (t + dt > 0.2) spiel.welt.stoss.delete(k); else spiel.welt.stoss.set(k, t + dt);
  }
}

function kisteGestossen(fx, fy) {
  const welt = spiel.welt, held = spiel.held;
  const c = feld(welt, fx, fy);
  const schluessel = `${fx},${fy}`;
  // Gegner, die auf der Kiste stehen, fliegen weg
  for (const g of gegner) {
    if (!g.tot && g.aktiv && Math.abs(g.y + g.h - fy * T) < 6 && g.x + g.w > fx * T && g.x < (fx + 1) * T) besiege(g, 0, 'fliegt');
  }
  if (c === '&' || c === '$') {
    // Versteckte Kiste in der Decke: wird sichtbar und lässt etwas herunterfallen
    welt.stoss.set(schluessel, 0);
    welt.karte[fy][fx] = 'U';
    textPartikel(fx * T + T / 2, fy * T + T + 30, 'Versteck!');
    spiel.klang('erscheint');
    if (c === '&') welt.herzen.push({ x: fx * T + T / 2, y: fy * T + T + 18, weg: false, faellt: true, vy: 0 });
    else for (let i = 0; i < 5; i++) welt.muenzen.push({ x: fx * T + T / 2 + (i - 2) * 26, y: fy * T + T + 18, weg: false, faellt: true, vy: -120 - i * 30 });
    hudAktualisieren();
  } else if (c === '?' || c === '!') {
    welt.stoss.set(schluessel, 0);
    welt.karte[fy][fx] = 'U';
    const inhalt = welt.kisten.get(schluessel);
    if (inhalt === 'muenze') {
      muenzen++;
      punkte += 10;
      spiel.klang('muenze');
      partikel.push({ art: 'muenze', x: fx * T + T / 2, y: fy * T - 10, vy: -620, vx: 0, leben: 0.55, max: 0.55 });
    } else {
      gegenstandAus(fx, fy);
    }
  } else if (c === 's') {
    sandWeg(fx, fy);
  } else if (c === '%' && !held.ruestung) {
    // Ohne Rüstung bleibt der Ziegel ganz, aber das Versteck gibt seinen Inhalt trotzdem frei
    welt.karte[fy][fx] = '=';
    welt.stoss.set(schluessel, 0);
    gegenstandAus(fx, fy, true);
  } else if ((c === '=' || c === '%') && held.ruestung) {
    welt.karte[fy][fx] = ' ';
    if (c === '%') gegenstandAus(fx, fy, true);      // versteckt unter dem Ziegel
    punkte += 50;
    spiel.klang('ziegel');
    for (let i = 0; i < 4; i++) {
      partikel.push({ art: 'ziegel', x: fx * T + T / 2, y: fy * T + T / 2, vx: (i % 2 ? 1 : -1) * (120 + Math.random() * 80), vy: -500 - (i < 2 ? 200 : 0), leben: 1.2, max: 1.2, dreh: Math.random() * 6 });
    }
  } else if (istFest(c)) {
    welt.stoss.set(schluessel, 0);
    spiel.klang('kiste');
  }
}

/** Sandblock zerbröselt (Schwert, Pfeil oder Kopfstoß). */
function sandWeg(fx, fy) {
  const welt = spiel.welt;
  if (feld(welt, fx, fy) !== 's') return;
  welt.karte[fy][fx] = ' ';
  punkte += 20;
  spiel.klang('ziegel');
  for (let i = 0; i < 10; i++) {
    partikel.push({ art: 'funke', x: fx * T + 8 + Math.random() * 32, y: fy * T + 8 + Math.random() * 32, vx: (Math.random() - 0.5) * 260, vy: -120 - Math.random() * 260, leben: 0.6, max: 0.6, farbe: i % 2 ? '#e8c27c' : '#c99a55' });
  }
}

/** Schwert gegen Sandblöcke; eingerollte Seile fallen herunter. */
function sandUndSeile(dt) {
  const { held, welt } = spiel;
  const schwert = schwertBereich(held);
  if (schwert) {
    for (let fy = Math.floor(schwert.y / T); fy <= Math.floor((schwert.y + schwert.h) / T); fy++) {
      for (let fx = Math.floor(schwert.x / T); fx <= Math.floor((schwert.x + schwert.w) / T); fx++) sandWeg(fx, fy);
    }
  }
  for (const s of welt.seile) {
    if (s.offen) { s.laenge = Math.min(s.unten - s.oben, s.laenge + 900 * dt); s.schnitt = Math.max(0, (s.schnitt ?? 0) - dt); }
    // Auch mit dem Schwert oder einem Kopfstoß (Doppelsprung!) bekommt man die Rolle los
    else if (!held.tot) {
      const rolle = { x: s.x - 18, y: s.oben + 8, w: 36, h: 42 };
      if ((schwert && ueberlappt(rolle, schwert)) || (held.vy < 0 && ueberlappt(rolle, { x: held.x, y: held.y - 6, w: held.w, h: 14 }))) seilFaellt(s);
    }
    if (modus === 'spiel' && !gesehen.has('seil') && s.x > kam.x + 60 && s.x < kam.x + sichtB - 60) entdeckt('seil', s.x, s.oben + 30);
  }
  if (!gesehen.has('sandblock') && modus === 'spiel') {
    const x0 = Math.floor((kam.x + 60) / T), x1 = Math.floor((kam.x + sichtB - 60) / T);
    for (let fx = x0; fx <= x1; fx++) for (let fy = 0; fy < welt.hoehe; fy++) {
      if (welt.karte[fy]?.[fx] === 's') { entdeckt('sandblock', fx * T + T / 2, fy * T); return; }
    }
  }
}

/** Klapperberg: Felsquellen lassen Rollfelsen los, Bröckelplatten brechen weg und kommen wieder. */
function bergSchritt(dt) {
  const { held, welt } = spiel;
  for (const q of welt.quellen) {
    // nur aktiv, wenn die Quelle in der Nähe des Bildschirms ist
    if (q.x < kam.x - 200 || q.x > kam.x + sichtB + 700) continue;
    q.uhr -= dt;
    if (q.uhr <= 0 && modus === 'spiel') {
      q.uhr = q.takt ?? 3.4;
      spiel.neuerGegner('rollfels', q.x - 30, q.y, { blick: -1, schonung: 0, vy: -200 });
    }
  }
  // Bröckelplatten
  if (held.amBoden && !held.tot) {
    const fy = Math.floor((held.y + held.h + 2) / T);
    for (const fx of [Math.floor((held.x + 4) / T), Math.floor((held.x + held.w - 4) / T)]) {
      const c = feld(welt, fx, fy);
      if (c !== '~' && c !== '*') continue;
      const k = `${fx},${fy}`;
      if (!welt.broeckel.has(k)) { welt.broeckel.set(k, { fx, fy, c, uhr: c === '*' ? 0.7 : 0.45, wackelt: true }); spiel.klang(c === '*' ? 'puste' : 'abprall'); }
      const art = c === '~' ? 'broeckel' : 'hauchwolke';
      if (!gesehen.has(art) && modus === 'spiel') entdeckt(art, fx * T + T / 2, fy * T);
    }
  }
  for (const [k, b] of welt.broeckel) {
    b.uhr -= dt;
    if (b.wackelt && b.uhr <= 0) {
      b.wackelt = false; b.uhr = 4;
      welt.karte[b.fy][b.fx] = ' ';
      if (b.c === '*') { spiel.staub(b.fx * T + T / 2, b.fy * T + 20, 6, '#ffffff'); continue; }
      for (let i = 0; i < 4; i++) partikel.push({ art: 'ziegel', x: b.fx * T + 10 + i * 9, y: b.fy * T + 10, vx: (Math.random() - 0.5) * 120, vy: -80, leben: 1, max: 1, dreh: Math.random() * 6 });
    } else if (!b.wackelt && b.uhr <= 0) {
      const platz = { x: b.fx * T, y: b.fy * T, w: T, h: T };
      if (ueberlappt(held, platz)) { b.uhr = 0.5; continue; }
      welt.karte[b.fy][b.fx] = b.c ?? '~';
      welt.broeckel.delete(k);
    }
  }
}

/** Mühlenflügel und Pendelwolken: Wer von oben landet, fährt mit. */
function plattformenSchritt(dt) {
  const { held, welt } = spiel;
  if (held.tot || !welt.muehlen.length || held.klettert) return;
  const t = levelZeit, vorher = levelZeit - (modus === 'spiel' ? dt : 0);
  for (const m of welt.muehlen) {
    if (Math.abs(m.x - held.x) > 8 * T) continue;
    const jetzt = muehlenPlatten(m, t), alt = muehlenPlatten(m, vorher);
    for (let i = 0; i < jetzt.length; i++) {
      const p = jetzt[i], dx = p.x - alt[i].x, dy = p.y - alt[i].y;
      if (held.vy < 0) continue;
      if (held.x + held.w - 6 < p.x || held.x + 6 > p.x + p.w) continue;
      const fuss = held.y + held.h;
      if (fuss < p.y - 4 || fuss > p.y + Math.max(10, held.vy * dt + Math.abs(dy) + 6)) continue;
      held.y = p.y - held.h;
      held.x += dx;
      held.vy = 0; held.amBoden = true; held.doppel = false;
      return;
    }
  }
}

/** Wolkenschloss: Schlüssel einsammeln, Türen aufschließen, Feuerstatuen spucken Feuer. */
let tuerHinweis = 0;
function schlossSchritt(dt) {
  const { held, welt } = spiel;
  const sichtbar = (x) => x > kam.x + 40 && x < kam.x + sichtB - 40;
  tuerHinweis = Math.max(0, tuerHinweis - dt);
  for (const s of welt.statuen) {
    if (modus === 'spiel' && !gesehen.has('feuerstatue') && sichtbar(s.x)) entdeckt('feuerstatue', s.x, s.y - 90);
    if (s.x < kam.x - 100 || s.x > kam.x + sichtB + 100) continue;
    s.uhr -= dt;
    if (s.uhr <= 0 && modus === 'spiel') {
      s.uhr = 2.6;
      spiel.geschosse.push({ art: 'feuer', abwehrbar: true, x: s.x + s.blick * 30, y: s.y - 54, r: 12, schwer: 0, vx: s.blick * 300, vy: 0, leben: 4 });
      spiel.klang('wurf', { x: s.x, w: 1 });
    }
  }
  if (held.tot) return;
  for (const k of welt.schluessel) {
    if (k.weg) continue;
    if (modus === 'spiel' && !gesehen.has('schluessel') && sichtbar(k.x)) entdeckt('schluessel', k.x, k.y - 30);
    if (Math.abs(k.x - (held.x + held.w / 2)) < 32 && Math.abs(k.y - (held.y + held.h / 2)) < 44) {
      k.weg = true; held.schluessel = (held.schluessel ?? 0) + 1;
      spiel.klang('herz'); textPartikel(k.x, k.y - 20, 'Schlüssel!');
    }
  }
  // Tür direkt vor Theo?
  const fy0 = Math.floor((held.y + 4) / T), fy1 = Math.floor((held.y + held.h - 4) / T);
  for (const fx of [Math.floor((held.x - 6) / T), Math.floor((held.x + held.w + 6) / T)]) {
    for (let fy = fy0; fy <= fy1; fy++) {
      if (feld(welt, fx, fy) !== ':') continue;
      if (!(held.schluessel > 0)) {
        if (tuerHinweis <= 0) { textPartikel(fx * T + T / 2, fy * T - 10, 'Verschlossen! Such den Schlüssel.'); tuerHinweis = 2.5; }
        return;
      }
      held.schluessel--;
      let y = fy; while (feld(welt, fx, y - 1) === ':') y--;
      while (feld(welt, fx, y) === ':') {
        welt.karte[y][fx] = ' ';
        for (let i = 0; i < 4; i++) partikel.push({ art: 'funke', x: fx * T + T / 2, y: y * T + T / 2, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 300, leben: 0.6, max: 0.6, farbe: '#ffd23f' });
        y++;
      }
      spiel.klang('erscheint'); textPartikel(fx * T + T / 2, fy * T - 10, 'Offen!');
      return;
    }
  }
}

/** Himmel: Luftströme tragen nach oben, Windböen schieben zur Seite. */
function luftSchritt(dt) {
  const { held, welt } = spiel;
  if (held.tot) return;
  const mitte = held.x + held.w / 2;
  for (const s of welt.stroeme) {
    if (modus === 'spiel' && !gesehen.has('strom') && s.x > kam.x + 60 && s.x < kam.x + sichtB - 60) entdeckt('strom', s.x, s.unten - 80);
    if (Math.abs(mitte - s.x) > 34 || held.y + held.h < s.oben || held.y > s.unten) continue;
    // stärker als die Schwerkraft: Theo schwebt hinauf (oben wird es schwächer)
    const oben = held.y + held.h - s.oben < 60;
    held.vy = Math.max(oben ? -120 : -460, held.vy - (oben ? 6600 : 9000) * dt);   // Schwerkraft ohne Sprungtaste ist 6000
    if (held.amBoden && !oben) { held.vy = -320; held.amBoden = false; }
    held.doppel = false; held.schweben = 0;
    if (Math.random() < dt * 8) spiel.staub(mitte, held.y + held.h, 1, '#ffffff');
  }
  for (const b of welt.def.boeen ?? []) {
    const s = boeStaerke(b);
    // Ankündigung: leises Pusten, wenn eine Böe in der Nähe losgeht
    const nr = Math.floor((levelZeit + (b.versatz ?? 0)) / b.takt);
    if (b.angesagt !== nr && s !== 0 && mitte > (b.von - 14) * T && mitte < (b.bis + 14) * T) { b.angesagt = nr; spiel.klang('puste'); }
    if (mitte < b.von * T || mitte > b.bis * T || s === 0) continue;
    const kraft = b.kraft * s;
    // Schild nach vorn gegen den Wind: Theo bleibt fast stehen
    const schild = held.schild === 'vorn' && held.blick === -Math.sign(kraft);
    bewege(held, welt, kraft * (schild ? 0.08 : 1) * dt, 0);
  }
}
const sanft = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
/** Stärke der Böe mit Richtung: 0 = Pause, ±1 = volle Böe. Sie kündigt sich an, schwillt weich an und ab
 *  und kann (wechsel: true) von Böe zu Böe die Richtung ändern – immer über eine ruhige Pause. */
function boeStaerke(b) {
  const zeitpunkt = levelZeit + (b.versatz ?? 0);
  const t = zeitpunkt % b.takt;
  const richtung = b.wechsel && Math.floor(zeitpunkt / b.takt) % 2 ? -1 : 1;
  const voll = b.takt * 0.5;
  let s;
  if (t < 1.2) s = 0.18 * sanft(t / 1.2);                         // Vorwarnung: erste leichte Striche
  else if (t < 2.0) s = 0.18 + 0.82 * sanft((t - 1.2) / 0.8);      // schwillt an
  else if (t < voll) s = 1;
  else s = 1 - sanft((t - voll) / 0.9);                            // klingt weich ab
  return s * richtung;
}

/** Ausrüstungs-Ständer: gibt Schwert (Rüstung) oder einfachen Bogen, wenn der Held es nicht hat. */
function stationenSchritt(dt) {
  const { held, welt } = spiel;
  for (const st of welt.stationen) {
    st.neu = Math.max(0, st.neu - dt);
    if (modus === 'spiel' && !gesehen.has('station') && st.x > kam.x + 60 && st.x < kam.x + sichtB - 60) entdeckt('station', st.x, st.y - 60);
    if (held.tot || st.neu > 0 || stationHat(held, st.art)) continue;
    if (!ueberlappt(held, { x: st.x - 22, y: st.y - 80, w: 44, h: 80 })) continue;
    nimmAusruestung(held, st.art);
    st.neu = 0.5;                                  // wächst danach wieder nach
    spiel.klang('ausruestung');
    textPartikel(st.x, st.y - 90, st.art === 'bogen' ? 'Bogen!' : 'Schwert!');
    touch.symbol(held);
    hudAktualisieren();
  }
}

function seilFaellt(s) {
  if (!s || s.offen) return;
  s.offen = true;
  s.schnitt = 0.6;
  spiel.klang('erscheint');
  textPartikel(s.x, s.oben + 20, 'Seil!');
}

/** Ausrüstung kommt aus einer Kiste (oder einem zerbrochenen Ziegel) heraus. */
function gegenstandAus(fx, fy, versteckt = false) {
  let art = naechsteAusruestung(spiel.held);
  // Schon alles beisammen? Dann gibt es ein halbes Herz (im Hardcore-Modus Punkte).
  if (art === 'bonus' && maxHerzen()) art = 'halbherz';
  gegenstaende.push({ art, x: fx * T + T / 2, y: fy * T + T / 2, zielY: fy * T - T / 2 - 4, steigt: true, w: 36, h: 36 });
  spiel.klang('erscheint');
  if (versteckt) textPartikel(fx * T + T / 2, fy * T - 20, 'Versteck!');
}

/** Halbes Herz: Das erste wird gemerkt, mit dem zweiten gibt es ein ganzes Herz. */
function halbesHerzNehmen(x, y) {
  spiel.klang('herz');
  if (herzen >= HERZ_GRENZE) { punkte += 500; textPartikel(x, y - 10, '+500'); }
  else if (halbesHerz) { halbesHerz = false; herzen++; textPartikel(x, y - 10, '+½♥ = +♥'); }
  else { halbesHerz = true; textPartikel(x, y - 10, '+½♥'); }
  hudAktualisieren();
}

function sammeln() {
  const held = spiel.held;
  if (held.tot) return;
  // Herzchen und Münzen aus versteckten Kisten fallen bis auf den Boden
  for (const d of [...spiel.welt.herzen, ...spiel.welt.muenzen]) {
    if (!d.faellt || d.weg) continue;
    d.vy = Math.min(700, d.vy + 1600 * SCHRITT);
    const neuY = d.y + d.vy * SCHRITT;
    if (d.vy > 0 && istFest(feld(spiel.welt, Math.floor(d.x / T), Math.floor((neuY + 20) / T)))) {
      d.y = Math.floor((neuY + 20) / T) * T - 22; d.faellt = false;
    } else d.y = neuY;
  }
  for (const hz of spiel.welt.herzen) {
    if (hz.weg) continue;
    if (Math.abs(hz.x - (held.x + held.w / 2)) < 30 && Math.abs(hz.y - (held.y + held.h / 2)) < 42) {
      hz.weg = true;
      if (maxHerzen() && herzen < HERZ_GRENZE) { herzen++; textPartikel(hz.x, hz.y - 10, '+♥'); }
      else { punkte += 500; textPartikel(hz.x, hz.y - 10, '+500'); }
      spiel.klang('herz');
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        partikel.push({ art: 'funke', x: hz.x, y: hz.y, vx: Math.cos(a) * 180, vy: Math.sin(a) * 180, leben: 0.4, max: 0.4, farbe: '#ff8fa3' });
      }
      hudAktualisieren();
    }
  }
  for (const m of spiel.welt.muenzen) {
    if (m.weg) continue;
    if (Math.abs(m.x - (held.x + held.w / 2)) < 30 && Math.abs(m.y - (held.y + held.h / 2)) < 42) {
      m.weg = true; muenzen++; punkte += 10;
      spiel.klang('muenze');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        partikel.push({ art: 'funke', x: m.x, y: m.y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, leben: 0.3, max: 0.3, farbe: '#ffe27a' });
      }
    }
  }
  for (const g of gegenstaende) {
    if (g.steigt) {
      g.y = Math.max(g.zielY, g.y - 140 * SCHRITT);
      if (g.y <= g.zielY) g.steigt = false;
      continue;
    }
    if (g.weg) continue;
    if (Math.abs(g.x - (held.x + held.w / 2)) < 36 && Math.abs(g.y - (held.y + held.h / 2)) < 48) {
      g.weg = true;
      if (g.art === 'bonus') { punkte += 1000; textPartikel(g.x, g.y, '+1000'); spiel.klang('muenze'); continue; }
      if (g.art === 'halbherz') { halbesHerzNehmen(g.x, g.y); continue; }
      const neu = { ruestung: 1, bogen: 2, dreifach: 3 }[g.art];
      nimmAusruestung(held, g.art);
      punkte += 500;
      spiel.klang('ausruestung');
      touch.symbol(held);
      hudAktualisieren();
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        partikel.push({ art: 'funke', x: g.x, y: g.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, leben: 0.5, max: 0.5, farbe: '#fff4a8' });
      }
      entdeckt(`stufe${neu}`, g.x, g.y);
    }
  }
  gegenstaende = gegenstaende.filter((g) => !g.weg);
}

/** Gepanzerter Gegner (Kokos-Krabbe): Treffer schlägt erst eine Kokosnuss ab. true = noch nicht besiegt. */
function panzerAb(g, richtung) {
  const typ = GEGNER[g.art];
  if (!typ.panzer) return false;
  g.panzer ??= typ.panzer;
  if (g.panzer <= 0) return false;
  if ((g.wackel ?? 0) > 0.25) return true;          // gerade erst getroffen
  g.panzer--;
  g.wackel = 0.45; g.schonung = 0.45;
  g.x += richtung * 14;
  spiel.klang('ziegel');
  kokosAb(g.x + g.w / 2, g.y + 6);
  punkte += 50;
  return true;
}

function kokosAb(x, y) {
  textPartikel(x, y - 24, 'Knack!');
  for (const s of [-1, 1]) partikel.push({ art: 'kokos', x: x + s * 8, y, vx: s * (120 + Math.random() * 80), vy: -420, leben: 1.1, max: 1.1, dreh: s });
}
spiel.kokosAb = kokosAb;
spiel.textPartikel = (x, y, t) => textPartikel(x, y, t);

function besiege(g, richtung, art = 'fliegt') {
  const typ = GEGNER[g.art];
  g.tot = art;
  g.todZeit = 0;
  if (art === 'fliegt') { g.vy = -520; g.vx = richtung * 140; }
  punkte += typ.punkte;
  textPartikel(g.x + g.w / 2, g.y - 6, `+${typ.punkte}`);
  spiel.klang('stampf');
}

function gegnerSchritt(dt) {
  const { held, welt } = spiel;
  const schwert = schwertBereich(held);
  const heldMitte = held.x + held.w / 2;
  for (const g of gegner) {
    if (g.weg) continue;
    const typ = GEGNER[g.art];
    if (!g.aktiv) {
      if (g.x < kam.x + sichtB + 96 && g.x + g.w > kam.x - 96) g.aktiv = true; else continue;
    }
    if (g.tot) {
      g.todZeit += dt;
      if (g.tot === 'fliegt') { g.vy += 2200 * dt; g.y += g.vy * dt; g.x += g.vx * dt; }
      if (g.todZeit > (g.tot === 'platt' ? 0.5 : 2.5)) g.weg = true;
      continue;
    }
    // Neuer Gegner? Kleines i fliegt ins Info-Lexikon.
    if (!gesehen.has(g.art) && g.x > kam.x + 40 && g.x + g.w < kam.x + sichtB - 40) entdeckt(g.art, g.x + g.w / 2, g.y);
    g.lauf += dt * (Math.abs(g.vx) > 1 || typ.fliegt ? 1 : 0.2);
    typ.bewege(g, welt, dt, spiel);
    if (g.y > welt.pxHoehe + 80) { g.weg = true; continue; }
    if (held.tot) continue;

    const gMitte = g.x + g.w / 2;
    const zumHelden = heldMitte > gMitte ? 1 : -1;

    // Schwert
    if (schwert && ueberlappt(g, schwert) && g.schwung !== held.schwungNr) {
      g.schwung = held.schwungNr;
      if ((typ.schildVorn && g.blick === zumHelden) || typ.gepanzert?.(g)) {
        spiel.klang('abprall');
        g.x -= g.blick * 18;
        funken(gMitte + g.blick * 20, g.y + 10);
      } else if (!panzerAb(g, -zumHelden)) besiege(g, -zumHelden);
      continue;
    }

    if (g.schonung > 0) { g.schonung -= dt; continue; }
    // Berührung mit dem Helden. Großzügig: Wer von oben kommt, springt drauf;
    // Schaden gibt es nur bei einem klaren Treffer von der Seite.
    if (!ueberlappt(held, g, 4)) continue;
    const fuss = held.y + held.h;
    const vonOben = held.vy > -80 && fuss <= g.y + g.h * 0.65 + Math.max(0, held.vy) * SCHRITT * 2;
    const seitlich = held.x + 10 < g.x + g.w && held.x + held.w - 10 > g.x && fuss > g.y + 12 && held.y + 8 < g.y + g.h;
    // Hält das Schild in Richtung Gegner? (vorn, schräg nach oben oder über den Kopf)
    const schildHaelt = held.schild === 'vorn' ? zumHelden === -held.blick
      : held.schild === 'oben' ? g.y + g.h < held.y + 34
      : held.schild === 'schraeg' ? (gMitte - heldMitte) * held.blick > -10 && g.y < held.y + 40 : false;
    if (vonOben && typ.stampfbar) {
      held.y = g.y - held.h;
      held.vy = imWasser(held, welt) ? -240 : steuerung.gedrueckt('ok') ? -900 : -560;   // unter Wasser nur ein kleiner Schubs
      held.doppel = false;
      const art = typ.gestampft?.(g, spiel) ?? 'platt';
      if (art === 'panzer') { if (!panzerAb(g, held.blick)) besiege(g, held.blick); }
      else if (art === 'platt') { besiege(g, 0, 'platt'); g.h = 12; g.y += 18; }
      else if (art === 'fliegt') besiege(g, held.blick);
      else if (!art) heldGetroffen();
    } else if (schildHaelt && typ.schildSprung) {
      // Felsen prallen vom Schild ab und hüpfen über den Helden drüber
      g.vy = -980; g.y -= 6; g.schonung = 0.7;
      spiel.klang('block');
      funken(heldMitte + held.blick * 18, held.y + 30);
    } else if (schildHaelt) {
      // Schild-Stoß: Gegner wird zurückgeschubst
      const weg = held.schild === 'oben' ? 0 : held.blick;
      g.blick = weg || g.blick;
      g.x += weg * 20;
      if (held.schild !== 'vorn') g.y -= 16;
      if (g.verfolgt) g.stoss = 0.6;                 // Verfolger halten kurz Abstand
      held.vx = -weg * 120;
      spiel.klang('block');
      funken(heldMitte + held.blick * 18, held.y + (held.schild === 'vorn' ? 30 : 4));
    } else if (vonOben && !typ.harmlos?.(g)) {
      heldGetroffen();
    } else if (seitlich && !typ.harmlos?.(g)) heldGetroffen();
  }
}

function bossSchritt(dt) {
  const { held, welt } = spiel;
  if (!boss || !welt.arena) return;
  if (!arenaAktiv && !bossWeg && held.x > welt.arena.von + 3 * T) {
    arenaAktiv = true;
    klang.spieleMusik(spiel.welt.def.musik + ':boss');
    entdeckt(boss.art, boss.x + boss.w / 2, boss.y);
    boss.zustand = 'start'; boss.uhr = 1.4;
    return;
  }
  if (!arenaAktiv && !boss.tot) return;
  bewegeBoss(boss, dt, spiel);
  if (boss.tot || held.tot) return;
  const schwert = schwertBereich(held);
  if (schwert && bossKoerper(boss) && ueberlappt(boss, schwert) && boss.schwung !== held.schwungNr) {
    boss.schwung = held.schwungNr;
    if (!bossGetroffen(boss, spiel, 'schwert')) funken(boss.x + boss.w / 2 - held.blick * 20, held.y + 20);
  }
  if (ueberlappt(held, boss, 10)) {
    const vonOben = held.vy > -80 && held.y + held.h <= boss.y + boss.h * 0.5 + Math.max(0, held.vy) * SCHRITT * 2;
    if (vonOben && bossOben(boss)) {
      held.vy = -950;
      held.doppel = false;
      held.y = boss.y - held.h;
      bossGetroffen(boss, spiel, 'stampf');
    } else if (bossGefaehrlich(boss)) heldGetroffen();
  }
}

function bossBesiegt() {
  punkte += 2000;
  bossWeg = true;
  textPartikel(boss.x + boss.w / 2, boss.y - 20, '+2000');
  setTimeout(() => {
    arenaAktiv = false;
    if (modus === 'spiel') klang.spieleMusik(spiel.welt.def.musik);
  }, 1600);
  for (let i = 0; i < 30; i++) {
    partikel.push({ art: 'funke', x: boss.x + boss.w / 2, y: boss.y, vx: (Math.random() - 0.5) * 600, vy: -Math.random() * 600, leben: 1, max: 1, farbe: ['#ffd23f', '#ff6f91', '#7bc4ff', '#7ed37a'][i % 4] });
  }
}

function pfeileSchritt(dt) {
  const { welt } = spiel;
  const liste = spiel.pfeile;
  for (let i = liste.length - 1; i >= 0; i--) {
    const p = liste[i];
    p.leben -= dt;
    if (p.abgeprallt) p.vy += 1800 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const v = Math.hypot(p.vx, p.vy) || 1;
    const spitzeX = p.x + (p.vx / v) * 14, spitzeY = p.y + (p.vy / v) * 14;
    if (!p.abgeprallt) {
      // Eingerolltes Seil oder Zielscheibe getroffen?
      const seil = welt.seile.find((s) => !s.offen && Math.abs(spitzeX - s.x) < 22 && spitzeY > s.oben - 6 && spitzeY < s.oben + 52);
      const scheibe = welt.scheiben.find((z) => !z.getroffen && Math.hypot(spitzeX - z.x, spitzeY - z.y) < 30);
      if (seil || scheibe) {
        if (scheibe) { scheibe.getroffen = true; spiel.klang('kiste'); }
        seilFaellt(seil ?? scheibe.seil);
        liste.splice(i, 1);
        continue;
      }
      const fx = Math.floor(spitzeX / T), fy = Math.floor(spitzeY / T);
      if (feld(welt, fx, fy) === 's') { sandWeg(fx, fy); liste.splice(i, 1); continue; }
    }
    if (p.leben <= 0 || istFest(feld(welt, Math.floor(spitzeX / T), Math.floor(spitzeY / T)))) {
      if (p.leben > 0) funken(spitzeX, spitzeY);
      liste.splice(i, 1);
      continue;
    }
    if (p.abgeprallt) continue;
    const spitze = { x: spitzeX - 8, y: spitzeY - 8, w: 16, h: 16 };
    let weg = false;
    for (const g of gegner) {
      if (g.weg || g.tot || !g.aktiv || !ueberlappt(spitze, g, -4)) continue;
      const typ = GEGNER[g.art];
      if ((typ.schildVorn && Math.sign(p.vx) === -g.blick) || typ.gepanzert?.(g)) {
        p.abgeprallt = true; p.vx *= -0.35; p.vy = -380;
        spiel.klang('abprall');
        funken(spitzeX, spitzeY);
      } else { if (!panzerAb(g, Math.sign(p.vx) || spiel.held.blick)) besiege(g, Math.sign(p.vx) || spiel.held.blick); weg = true; }
      break;
    }
    if (!weg && boss && bossKoerper(boss) && ueberlappt(spitze, boss, 4)) {
      if (bossGetroffen(boss, spiel, 'pfeil')) weg = true;
      else { p.abgeprallt = true; p.vx *= -0.3; p.vy = -300; }
    }
    if (weg) liste.splice(i, 1);
  }
}

function geschosseSchritt(dt) {
  const { held, welt } = spiel;
  const liste = spiel.geschosse;
  for (let i = liste.length - 1; i >= 0; i--) {
    const s = liste[i];
    if (s.warte > 0) { s.warte -= dt; continue; }      // Schatten zeigt erst, wo es herunterfällt
    s.leben -= dt;
    s.vy += s.schwer * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.leben <= 0 || s.y > welt.pxHoehe + 50 || (s.vy > 0 && istFest(feld(welt, Math.floor(s.x / T), Math.floor((s.y + s.r * 0.5) / T))))) {
      if (s.leben > 0 && s.y < welt.pxHoehe) spiel.staub(s.x, s.y + s.r, 3, s.art === 'erde' ? '#a8734a' : '#d9b58a');
      liste.splice(i, 1);
      continue;
    }
    if (!s.harmlos && s.vx && istFest(feld(welt, Math.floor((s.x + Math.sign(s.vx) * s.r) / T), Math.floor(s.y / T)))) { spiel.staub(s.x, s.y, 3, '#d9b58a'); liste.splice(i, 1); continue; }
    if (s.harmlos || held.tot) continue;
    // Das Schwert schlägt Kokosnüsse zurück
    const schwert = s.abwehrbar && schwertBereich(held);
    if (schwert && s.x + s.r > schwert.x && s.x - s.r < schwert.x + schwert.w && s.y + s.r > schwert.y - 20 && s.y - s.r < schwert.y + schwert.h) {
      s.harmlos = true; s.vx = schwert.richtung === 'oben' ? (s.x > held.x + held.w / 2 ? 160 : -160) : held.blick * 520; s.vy = schwert.richtung === 'oben' ? -700 : -520; s.schwer = 1600;
      punkte += 30; spiel.klang('block'); funken(s.x, s.y); textPartikel(s.x, s.y - 20, 'Pong!');
      continue;
    }
    const nah = s.x + s.r > held.x && s.x - s.r < held.x + held.w && s.y + s.r > held.y && s.y - s.r < held.y + held.h;
    if (!nah) continue;
    const heldMitte = held.x + held.w / 2;
    const blockOben = held.schild === 'oben' && s.vy > 0 && s.y < held.y + 26;
    const blockVorn = held.schild === 'vorn' && Math.sign(s.x - heldMitte) === held.blick;
    // Schräg: alles, was von vorn-oben kommt (auch fast senkrecht von oben vor dem Kopf)
    const blockSchraeg = held.schild === 'schraeg' && (s.x - heldMitte) * held.blick > -8 && s.y < held.y + 40;
    if (blockOben || blockVorn || blockSchraeg) {
      s.harmlos = true;
      s.vx = blockVorn || blockSchraeg ? held.blick * 260 : (s.x > heldMitte ? 200 : -200);
      s.vy = -480;
      punkte += 20;
      spiel.klang('block');
      funken(s.x, s.y);
    } else {
      liste.splice(i, 1);
      heldGetroffen();
    }
  }
}

/** Fahne wird in ~1,6 s hochgezogen (sanft abbremsend). */
function fahnenHoehe() {
  if (modus !== 'ziel' && zielUhr <= 0) return 0;
  const t = Math.min(1, zielUhr / 1.6);
  return 1 - (1 - t) ** 3;
}

function zielPruefen() {
  const { held, welt } = spiel;
  if (!welt.ziel || held.tot) return;
  if (held.x + held.w / 2 >= welt.ziel.x - 8) {
    modus = 'ziel';
    zielUhr = 0;
    held.vx = 0;
    klang.vergissMusik();
    klang.spiele('ziel');
  }
}

function heldGetroffen() {
  const held = spiel.held;
  if (held.tot || held.unverwundbar > 0 || modus !== 'spiel') return;
  getroffen = true;
  // Erst die Herzen, dann die Ausrüstung: Solange Herzen da sind, bleibt alles.
  if (herzen > 0) return herzVerlieren();
  const weg = verliereAusruestung(held);
  if (weg) {
    held.unverwundbar = 1.8;
    held.vy = Math.min(held.vy, -300);
    spiel.klang('treffer');
    textPartikel(held.x + held.w / 2, held.y - 10, weg === 'bogen' ? '− Bogen' : '− Rüstung');
    touch.symbol(held);
    hudAktualisieren();
    for (let i = 0; i < 8; i++) {
      partikel.push({ art: 'ziegel', farbe: '#c9d3df', x: held.x + held.w / 2, y: held.y + 20, vx: (Math.random() - 0.5) * 400, vy: -300 - Math.random() * 300, leben: 0.9, max: 0.9, dreh: i });
    }
  } else heldStirbt();
}

/** Ein Herz weg, kurz unverwundbar, weiter geht's (nicht im Hardcore-Modus). */
function herzVerlieren() {
  const held = spiel.held;
  herzen--;
  held.unverwundbar = 1.8;
  held.vy = Math.min(held.vy, -350);
  spiel.klang('treffer');
  textPartikel(held.x + held.w / 2, held.y - 10, '−♥');
  hudAktualisieren();
}

function heldStirbt(gefallen = false) {
  const held = spiel.held;
  if (held.tot) return;
  if (gefallen && herzen > 0 && sicher) {
    // Ins Loch gefallen: Herz weg und zurück auf den letzten sicheren Boden
    herzen--;
    held.x = sicher.x; held.y = sicher.y; held.vx = 0; held.vy = 0;
    held.unverwundbar = 1.8;
    held.starre = 0.5;            // kurz stillstehen, damit man nicht gleich wieder ins Loch läuft
    spiel.klang('treffer');
    hudAktualisieren();
    return;
  }
  held.tot = true;
  held.todZeit = 0;
  held.vy = -820;
  held.vx = 0;
  getroffen = true;
  modus = 'sterben';
  todUhr = 2.2;
  klang.vergissMusik();
  klang.spiele('tod');
}

function funken(x, y) {
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * Math.PI * 2;
    partikel.push({ art: 'funke', x, y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, leben: 0.22, max: 0.22, farbe: '#fff' });
  }
}

/** Epilog: alte Bekannte stehen am Weg und erzählen etwas, wenn Theo vorbeikommt. */
function zeichneEpilogFigur(f) {
  const held = spiel.held, x = f.x * T + T / 2;
  let fy = f.y ?? 0; while (fy < spiel.welt.hoehe && !istFest(feld(spiel.welt, f.x, fy))) fy++;
  const boden = fy * T;
  zeichneFigur(ctx, f.art, x, boden, zeit);
  const nah = Math.abs(held.x + held.w / 2 - x) < 3.5 * T;
  if (!nah) {
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = '700 22px Fredoka, ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('💬', x, boden - (f.hoehe ?? 140) - 10 + Math.sin(zeit * 3) * 4);
    return;
  }
  if (!f.gelesen) { f.gelesen = true; spiel.klang('erscheint'); }
  // Sprechblase
  ctx.font = '600 17px Fredoka, ui-rounded, system-ui, sans-serif'; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  const zeilen = [], max = 300;
  for (const absatz of f.text.split('\n')) {
    let z = '';
    for (const wort of absatz.split(' ')) { const t = z ? z + ' ' + wort : wort; if (ctx.measureText(t).width > max && z) { zeilen.push(z); z = wort; } else z = t; }
    zeilen.push(z);
  }
  const bw = max + 28, bh = zeilen.length * 22 + 42;
  const bx = Math.max(kam.x + 10, Math.min(kam.x + sichtB - bw - 10, x - bw / 2)), by = boden - (f.hoehe ?? 140) - bh - 16;
  ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = UMRISS; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 16); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 10, by + bh - 1); ctx.lineTo(x, by + bh + 16); ctx.lineTo(x + 10, by + bh - 1); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 10, by + bh); ctx.lineTo(x, by + bh + 16); ctx.lineTo(x + 10, by + bh); ctx.stroke();
  ctx.fillStyle = '#7a4fc9'; ctx.font = '700 17px Fredoka, ui-rounded, system-ui, sans-serif';
  ctx.fillText(f.name, bx + 14, by + 10);
  ctx.fillStyle = UMRISS; ctx.font = '600 17px Fredoka, ui-rounded, system-ui, sans-serif';
  zeilen.forEach((z, i) => ctx.fillText(z, bx + 14, by + 34 + i * 22));
  ctx.textBaseline = 'alphabetic';
}

function textPartikel(x, y, text) {
  partikel.push({ art: 'text', x, y, vx: 0, vy: -90, leben: 0.8, max: 0.8, text });
}

function partikelSchritt(dt) {
  for (const p of partikel) {
    p.leben -= dt;
    p.x += (p.vx ?? 0) * dt;
    p.y += (p.vy ?? 0) * dt;
    if (p.art === 'ziegel' || p.art === 'kokos') p.vy += 1800 * dt;
    if (p.art === 'muenze') p.vy += 1600 * dt;
    if (p.art === 'staub') { p.vx *= 0.92; p.vy *= 0.92; }
    if (p.art === 'tinte') { p.vx *= 0.97; p.vy *= 0.97; }
    if (p.art === 'schirmchen') { p.vx *= 0.98; p.vy = p.vy * 0.97 + 30 * dt; p.x += Math.sin(p.leben * 4) * 20 * dt; }
  }
  partikel = partikel.filter((p) => p.leben > 0);
}

function kameraFolgen(dt) {
  const { held, welt } = spiel;
  const ziel = held.x + held.w / 2 - sichtB * 0.42 + held.blick * sichtB * 0.05;
  kam.x += (ziel - kam.x) * Math.min(1, dt * 5);
  let min = 0, max = welt.pxBreite - sichtB;
  if (arenaAktiv && welt.arena) {
    min = welt.arena.von - T * 0.5;
    max = welt.arena.bis - sichtB + T * 0.5;
    if (max < min) min = max = (welt.arena.von + welt.arena.bis - sichtB) / 2;
  }
  kam.x = Math.max(min, Math.min(max, kam.x));
  // Hoch und runter: Bei hohen Karten (z. B. Höhlen) läuft die Kamera mit.
  const unten = Math.max(0, welt.pxHoehe - SICHT_H);
  // Ruhezone: Die Kamera bewegt sich erst, wenn Theo zu weit oben oder unten im Bild ist.
  const mitteY = held.y + held.h / 2;
  let zielY = kam.y;
  if (mitteY - kam.y > SICHT_H * 0.72) zielY = mitteY - SICHT_H * 0.72;
  else if (mitteY - kam.y < SICHT_H * 0.35) zielY = mitteY - SICHT_H * 0.35;
  // Berg- und Himmelslevel: Steht Theo, rückt die Kamera so, dass mehr Himmel (und was herunterkommt) zu sehen ist.
  if (welt.def.kamera === 'boden' && held.amBoden) zielY = mitteY - SICHT_H * 0.62;
  kam.y += (zielY - kam.y) * Math.min(1, dt * 6);
  kam.y = Math.max(0, Math.min(unten, kam.y));
}

// ============================================================
//  ZEICHNEN
// ============================================================

function zeichne() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!spiel.welt) {
    ctx.setTransform(skala, 0, 0, skala, 0, 0);
    zeichneHintergrund(ctx, zeit * 40, 0, sichtB, SICHT_H, zeit);
    return;
  }
  const { welt, held } = spiel;
  ctx.setTransform(skala, 0, 0, skala, 0, 0);
  zeichneHintergrund(ctx, kam.x, kam.y, sichtB, SICHT_H, zeit, welt.def.welt);
  if (welt.def.wasserlinie != null) zeichneUeberWasser(ctx, kam.x, kam.y, sichtB, welt.def.wasserlinie * T - kam.y, zeit);

  const px = Math.round(kam.x * skala), py = Math.round(kam.y * skala);
  ctx.setTransform(skala, 0, 0, skala, -px, -py);
  const links = px / skala - 2 * T, rechts = px / skala + sichtB + 2 * T;
  const sichtbar = (x) => x > links && x < rechts;

  for (const d of welt.deko) if (sichtbar(d.x)) zeichneDeko(ctx, d, zeit, false);
  if (welt.ziel && sichtbar(welt.ziel.x)) zeichneZiel(ctx, welt.ziel, zeit, fahnenHoehe());
  for (const g of gegenstaende) if (g.steigt) gegenstand(ctx, g.art, g.x, g.y, zeit);
  zeichneKacheln(ctx, welt, px / skala, py / skala, sichtB, SICHT_H, skala, zeit);
  for (const s of welt.seile) if (sichtbar(s.x)) zeichneSeil(ctx, s, zeit);
  for (const q of welt.quellen) if (sichtbar(q.x)) zeichneQuelle(ctx, q, zeit);
  for (const s of welt.stroeme) if (sichtbar(s.x)) zeichneStrom(ctx, s, zeit);
  for (const m of welt.muehlen) if (Math.abs(m.x - (kam.x + sichtB / 2)) < sichtB) zeichneMuehle(ctx, m, levelZeit, welt);
  for (const z of welt.scheiben) if (sichtbar(z.x)) zeichneScheibe(ctx, z, zeit);
  for (const st of welt.stationen) if (sichtbar(st.x)) zeichneStation(ctx, st, zeit, stationHat(held, st.art), gegenstand);
  for (const d of welt.deko) if (sichtbar(d.x)) zeichneDeko(ctx, d, zeit, true);
  for (const f of welt.federn) if (sichtbar(f.x)) zeichneFeder(ctx, f, zeit);
  for (const s of welt.schilder) if (sichtbar(s.x)) schild(ctx, s, held);
  for (const m of welt.muenzen) if (!m.weg && sichtbar(m.x)) muenze(ctx, m.x, m.y, zeit);
  for (const k of welt.schluessel) if (!k.weg && sichtbar(k.x)) zeichneSchluessel(ctx, k.x, k.y, zeit);
  for (const s of welt.statuen) if (sichtbar(s.x)) zeichneStatue(ctx, s, zeit);
  for (const f of welt.def.epilog ?? []) if (sichtbar(f.x * T)) zeichneEpilogFigur(f);
  for (const hz of welt.herzen) if (!hz.weg && sichtbar(hz.x)) herzchen(ctx, hz.x, hz.y, zeit);
  for (const g of gegenstaende) if (!g.steigt) gegenstand(ctx, g.art, g.x, g.y, zeit);

  if (boss && (arenaAktiv || boss.tot || sichtbar(boss.x))) zeichneBoss(ctx, boss, zeit);
  for (const g of gegner) {
    if (g.weg || !sichtbar(g.x)) continue;
    ctx.save();
    ctx.translate(g.x + g.w / 2, g.y + g.h);
    if (g.tot === 'platt') ctx.scale(1.3, 0.35);
    if (g.tot === 'fliegt') { ctx.translate(0, -g.h / 2); ctx.rotate(Math.PI); ctx.translate(0, -g.h / 2); }
    ctx.scale(g.blick, 1);
    GEGNER[g.art].zeichne(ctx, g, zeit);
    ctx.restore();
  }
  if (held.schweben > 0 && !held.tot) schirmchen(ctx, held.x + held.w / 2, held.y - 6, zeit);
  zeichneHeld(ctx, held, zeit);
  for (const p of spiel.pfeile) zeichnePfeil(ctx, p);
  for (const s of spiel.geschosse) zeichneGeschoss(ctx, s, zeit);

  // Dornenhecken der Arena
  if (welt.arena && boss) {
    const boden = welt.arena.boden ?? welt.pxHoehe - 2 * T;
    if (arenaAktiv) zeichneHecke(ctx, welt.arena.von, boden, 9 * T, zeit);
    if (!bossWeg || arenaAktiv) zeichneHecke(ctx, welt.arena.bis, boden, 9 * T, zeit);
  }

  for (const p of partikel) zeichnePartikel(p);
  for (const b of welt.def.boeen ?? []) zeichneBoe(ctx, b, kam.x, kam.y, sichtB, SICHT_H, zeit, boeStaerke(b));

  // Boss-Lebensleiste
  if (boss && arenaAktiv && !boss.tot) {
    ctx.setTransform(skala, 0, 0, skala, 0, 0);
    const bw = 260, bx = sichtB / 2 - bw / 2, by = SICHT_H - 40;
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.strokeStyle = UMRISS; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(bx - 6, by - 26, bw + 12, 46, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = UMRISS; ctx.font = '700 15px Fredoka, ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(boss.titel ?? BOSS_INFOS[boss.art].name, sichtB / 2, by - 8);
    for (let i = 0; i < boss.max; i++) {
      const w = (bw - (boss.max - 1) * 8) / boss.max;
      ctx.fillStyle = i < boss.leben ? '#e8463b' : '#e4e0ea';
      ctx.beginPath(); ctx.roundRect(bx + i * (w + 8), by, w, 12, 6); ctx.fill(); ctx.stroke();
    }
  }
  // Schlüssel, die Theo gerade bei sich trägt
  if (spiel.held.schluessel > 0) {
    ctx.setTransform(skala, 0, 0, skala, 0, 0);
    for (let i = 0; i < spiel.held.schluessel; i++) zeichneSchluessel(ctx, 40 + i * 44, 92, 0);
  }
  hudAktualisieren();
}

function zeichnePartikel(p) {
  const a = Math.max(0, p.leben / p.max);
  if (p.art === 'staub') {
    ctx.globalAlpha = a * 0.8;
    kreis(ctx, p.x, p.y, p.r * (1.4 - a * 0.4), p.farbe, false);
    ctx.globalAlpha = 1;
  } else if (p.art === 'funke') {
    ctx.globalAlpha = a;
    stern(ctx, p.x, p.y, 6 * a + 2, p.farbe);
    ctx.globalAlpha = 1;
  } else if (p.art === 'schirmchen') {
    ctx.globalAlpha = Math.min(1, a * 2);
    ctx.strokeStyle = '#8f98ad'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + 9); ctx.stroke();
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + i * 3, p.y - 5); ctx.stroke(); }
    ctx.globalAlpha = 1;
  } else if (p.art === 'muenze') {
    muenze(ctx, p.x, p.y, zeit * 3);
  } else if (p.art === 'tinte') {
    ctx.globalAlpha = Math.min(1, a * 2) * 0.85;
    kreis(ctx, p.x, p.y, p.r * (1.6 - a * 0.6), '#1e1230', false);
    ctx.globalAlpha = 1;
  } else if (p.art === 'kokos') {
    // halbe Kokosnuss-Schale fliegt weg
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.dreh * zeit * 8);
    ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI, 0); ctx.closePath(); fuelle(ctx, '#7a4a28');
    ctx.fillStyle = '#fff6e0'; ctx.fillRect(-9, -2, 18, 3);
    ctx.restore();
  } else if (p.art === 'ziegel') {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.dreh + zeit * 10);
    ctx.fillStyle = p.farbe ?? '#d9623b'; ctx.strokeStyle = UMRISS; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.rect(-8, -6, 16, 12); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (p.art === 'text') {
    ctx.globalAlpha = Math.min(1, a * 2);
    ctx.font = '700 20px Fredoka, ui-rounded, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = UMRISS; ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = '#fff'; ctx.fillText(p.text, p.x, p.y);
    ctx.globalAlpha = 1;
  }
}

// ---------- Anzeige oben ----------
const hudWerte = {};
function hudSetze(id, wert) {
  if (hudWerte[id] === wert) return;
  hudWerte[id] = wert;
  const el = document.getElementById(id);
  if (id === 'wechsel-knopf') {
    el.hidden = !wert || istTouch;
    const rund = document.getElementById('knopf-wechsel');
    rund.hidden = !wert;
    rund.dataset.waffe = wert;
    el.dataset.waffe = wert;
    return;
  }
  if (id === 'hud-stufe' || id === 'hud-herzen') el.innerHTML = wert; else el.textContent = wert;
}
function hudAktualisieren(neu = false) {
  if (!spiel.welt) return;
  if (neu) for (const k of Object.keys(hudWerte)) delete hudWerte[k];
  const eintrag = LEVELS[levelNr - 1];
  hudSetze('hud-level', `${levelNr} · ${eintrag.name}`);
  const h = spiel.held;
  const teile = [true, h.ruestung, h.bogen >= 1, h.bogen >= 2];
  const aktiv = h.ruestung || h.bogen ? (h.waffe === 'bogen' && h.bogen ? (h.bogen === 2 ? 'Dreifachpfeil' : 'Bogen') : 'Schwert') : 'Junge';
  hudSetze('hud-stufe', teile.map((an) => `<i class="${an ? 'an' : ''}"></i>`).join('') + `<span>${aktiv}</span>`);
  const kannWechseln = h.ruestung && h.bogen > 0;
  hudSetze('wechsel-knopf', kannWechseln ? h.waffe : '');
  hudSetze('hud-muenzen', String(muenzen));
  hudSetze('hud-muenzen-max', `/${spiel.welt.muenzenGesamt}`);
  hudSetze('hud-punkte', `${punkte} P`);
  const max = maxHerzen();
  const halb = halbesHerz && herzen < HERZ_GRENZE;
  hudSetze('hud-herzen', max ? '♥'.repeat(herzen) + (halb ? '<span class="halb">♥</span>' : '') + '<span class="leer">' + '♥'.repeat(Math.max(0, HERZ_GRENZE - herzen - (halb ? 1 : 0))) + '</span>' : '');
  document.getElementById('hud-herzen').hidden = !max;
}

function badgeAktualisieren(neu = false) {
  const b = document.getElementById('info-zahl');
  b.textContent = ungelesen.size;
  b.hidden = ungelesen.size === 0;
  if (neu) { b.classList.remove('hupf'); void b.offsetWidth; b.classList.add('hupf'); }
}

// ============================================================
//  MENÜS UND KÄSTEN
// ============================================================

const ebene = document.getElementById('ebene');
let vorschauen = [];                // kleine Leinwände, die mitanimiert werden

function zeigeEbene(html, durchsichtig = false) {
  ebene.innerHTML = html;
  ebene.hidden = false;
  ebene.classList.toggle('durchsichtig', durchsichtig);
  vorschauen = [...ebene.querySelectorAll('canvas[data-vorschau]')];
  const standard = ebene.querySelector('[data-standard]');
  if (standard && !istTouch) standard.focus();
}

function versteckeEbene() {
  ebene.hidden = true;
  ebene.innerHTML = '';
  vorschauen = [];
}

function menueKnoepfe() { return [...ebene.querySelectorAll('button:not([disabled])')]; }

function menueFokus(r) {
  const k = menueKnoepfe();
  if (!k.length) return;
  const i = k.indexOf(document.activeElement);
  k[(i + r + k.length) % k.length].focus();
}

function menueOk() {
  if (ebene.hidden) return;
  const k = menueKnoepfe();
  const ziel = k.includes(document.activeElement) ? document.activeElement : ebene.querySelector('[data-standard]');
  ziel?.click();
}

ebene.addEventListener('click', (e) => {
  const knopf = e.target.closest('button');
  if (!knopf) return;
  klang.aufwecken();
  const a = knopf.dataset.aktion;
  const nr = Number(knopf.dataset.level);
  if (a === 'los') losGehts();
  else if (a === 'fortsetzen') {
    const z = ladeZwischenstand(GAME_ID);
    if (z?.player === spieler.id) starteLevel(z.daten.levelNr, {}, false, z.daten);
  } else if (a === 'weiterspielen') {
    if (mein.modus === 'hardcore') zeigeLevelwahl();
    else starteLevel(Math.min(mein.freigeschaltet, LEVELS.filter((l) => l.def).length));
  }
  else if (a === 'levelwahl') zeigeLevelwahl();
  else if (a === 'level') starteLevel(nr);
  else if (a === 'titel') zeigeTitel();
  else if (a === 'hilfe') zeigeHilfe(knopf.dataset.zurueck);
  else if (a === 'mantel') zurSammlung();
  else if (a === 'weiter') weiter();
  else if (a === 'neu') { versteckeEbene(); starteLevel(levelNr); }
  else if (a === 'lex') zeigeLexikon(lexikonVon, knopf.dataset.art);
  else if (a === 'lex-zu') schliesseLexikon();
  else if (a === 'infos') zeigeLexikon('titel');
  else if (a === 'mehr-hilfe') zeigeMehrHilfe();
  else if (a === 'hilfe-pruefen') pruefeMehrHilfe();
  else if (a === 'infos-zurueck') zeigeLexikon(lexikonVon);
  else if (a === 'modus') { mein.modus = knopf.dataset.wert; speichern(); if (knopf.dataset.zurueck === 'levelwahl') zeigeLevelwahl(); else zeigeTitel(); }
  else if (a === 'naechstes') { const h = spiel.held; starteLevel(levelNr + 1, { ruestung: h.ruestung, bogen: h.bogen, waffe: h.waffe }, false, null, { herzen, halb: halbesHerz }); }
  else if (a === 'musik' || a === 'toene' || a === 'doppeltaste') {
    einst[a] = !einst[a];
    if (a === 'doppeltaste') doppelKnopfZeigen(); else klang.einstellen({ [a]: einst[a] });
    knopf.setAttribute('aria-pressed', String(einst[a]));
    knopf.textContent = einst[a] ? 'An' : 'Aus';
    speichern();
  } else if (a === 'pause-zurueck') zeigePause();
  else if (a === 'tasten') zeigeTastenMenue(knopf.dataset.zurueck, 'tasten');
  else if (a === 'tasten-art') zeigeTastenMenue(tastenMenue.zurueck, knopf.dataset.wert);
  else if (a === 'tasten-neu') tasteAbfangen(knopf.dataset.wert);
  else if (a === 'tasten-weg') tasteEntfernen(knopf.dataset.wert, knopf.dataset.k);
  else if (a === 'tasten-standard') tastenStandard();
  else if (a === 'tasten-fertig') tastenMenueZurueck();
});

// ---------- Menü "Tasten belegen" (pro Profil, Tastatur und Controller getrennt) ----------
let tastenMenue = null;        // { zurueck, art, wartet, notiz, abbrechen, uhr }
const kName = (art, k) => (art === 'pad' ? padName(Number(k)) : tastenName(k));

function belegtText(art) {
  const b = meineBelegung()[art];
  const n = (a) => b[a].map((k) => kName(art, k)).join(' / ') || '–';
  return `${n('links')} ${n('rechts')} laufen, ${n('ok')} springt, ${n('schwert')} Schwert, ${n('bogen')} Bogen, ${n('schild')} Schild, ${n('wechseln')} wechselt, ${n('zurueck')} = Pause`;
}

function zeigeTastenMenue(zurueck = 'titel', art = 'tasten', notiz = '') {
  tastenMenue?.abbrechen?.();
  clearTimeout(tastenMenue?.uhr);
  tastenMenue = { zurueck, art, wartet: null, notiz };
  zeichneTastenMenue();
}

function zeichneTastenMenue(fokus) {
  const { art, wartet, notiz } = tastenMenue;
  const b = meineBelegung()[art];
  const reihen = BELEGBAR.map(([a, name, info]) => `
    <div class="tasten-reihe">
      <div class="tasten-name"><b>${name}</b>${info ? `<small>${info}</small>` : ''}</div>
      <div class="tasten-liste">
        ${b[a].map((k) => `<button class="tasten-chip" data-aktion="tasten-weg" data-wert="${a}" data-k="${k}" title="Entfernen">${kName(art, k)} <span aria-hidden="true">✕</span></button>`).join('')}
        <button class="tasten-plus${wartet === a ? ' wartet' : ''}" data-aktion="tasten-neu" data-wert="${a}">${wartet === a ? (art === 'pad' ? 'Knopf drücken …' : 'Taste drücken …') : '＋'}</button>
      </div>
    </div>`).join('');
  zeigeEbene(`
    <div class="karte tasten-karte">
      <h2>🎮 Tasten belegen</h2>
      <p class="tasten-wer">Gilt für <b>${String(spieler.symbol ?? '')} ${String(spieler.name ?? 'dieses Profil').replace(/[<>&"]/g, '')}</b>. Tippe auf ＋ und drücke dann die neue Taste. Tippe auf eine Taste, um sie zu entfernen.</p>
      <div class="modus-wahl tasten-art" role="group" aria-label="Gerät">
        <button data-aktion="tasten-art" data-wert="tasten" aria-pressed="${art === 'tasten'}"><b>⌨️ Tastatur</b></button>
        <button data-aktion="tasten-art" data-wert="pad" aria-pressed="${art === 'pad'}"><b>🎮 Controller</b></button>
      </div>
      ${art === 'pad' ? '<p class="tasten-wer">Der linke Stick läuft immer. Knopfnamen wie beim Xbox-Controller (A, B, X, Y …).</p>' : ''}
      <p class="tasten-notiz" aria-live="polite">${notiz}</p>
      <div class="tasten-tabelle">${reihen}</div>
      <div class="reihe">
        <button class="gross haupt" data-aktion="tasten-fertig" data-standard>Fertig</button>
        <button class="gross" data-aktion="tasten-standard">↺ Standard</button>
      </div>
    </div>`);
  if (fokus) ebene.querySelector(fokus)?.focus();
}

function tasteAbfangen(aktion) {
  const tm = tastenMenue;
  tm.abbrechen?.();
  clearTimeout(tm.uhr);
  tm.wartet = aktion;
  tm.notiz = '';
  zeichneTastenMenue(`[data-aktion="tasten-neu"][data-wert="${aktion}"]`);
  tm.abbrechen = steuerung.lauschen((e) => {
    clearTimeout(tm.uhr);
    tm.wartet = null;
    if (e.art !== (tm.art === 'pad' ? 'pad' : 'taste')) {
      tm.notiz = tm.art === 'pad' ? 'Das war die Tastatur – bitte einen Controller-Knopf drücken.' : 'Das war der Controller – bitte eine Taste drücken.';
      zeichneTastenMenue(`[data-aktion="tasten-neu"][data-wert="${aktion}"]`);
      return;
    }
    tasteSetzen(tm.art, aktion, tm.art === 'pad' ? e.nr : e.code);
  });
  tm.uhr = setTimeout(() => {        // nach 8 Sekunden ohne Taste: abbrechen
    tm.abbrechen?.();
    tm.wartet = null;
    if (tastenMenue === tm) zeichneTastenMenue();
  }, 8000);
}

function speichereBelegung(b) {
  mein.tasten = b;
  steuerung.belegen(b);
  speichern();
}

function tasteSetzen(art, aktion, k) {
  const b = meineBelegung();
  const name = (a) => BELEGBAR.find(([x]) => x === a)[1];
  const vorher = BELEGBAR.map(([a]) => a).filter((a) => a !== aktion && b[art][a].includes(k));
  if (b[art][aktion].includes(k)) {
    tastenMenue.notiz = `„${kName(art, k)}“ ist schon bei ${name(aktion)}.`;
  } else {
    for (const a of vorher) b[art][a] = b[art][a].filter((x) => x !== k);
    b[art][aktion].push(k);
    tastenMenue.notiz = vorher.length
      ? `⚠️ „${kName(art, k)}“ war vorher bei ${vorher.map(name).join(', ')} – jetzt nur noch bei ${name(aktion)}.`
      : `✓ „${kName(art, k)}“ ist jetzt ${name(aktion)}.`;
    speichereBelegung(b);
  }
  zeichneTastenMenue(`[data-aktion="tasten-neu"][data-wert="${aktion}"]`);
}

function tasteEntfernen(aktion, k) {
  const b = meineBelegung();
  const art = tastenMenue.art;
  const wert = art === 'pad' ? Number(k) : k;
  b[art][aktion] = b[art][aktion].filter((x) => x !== wert);
  speichereBelegung(b);
  tastenMenue.notiz = b[art][aktion].length ? '' : `Achtung: ${BELEGBAR.find(([x]) => x === aktion)[1]} hat jetzt keine Taste mehr.`;
  zeichneTastenMenue(`[data-aktion="tasten-neu"][data-wert="${aktion}"]`);
}

function tastenStandard() {
  const art = tastenMenue.art;
  const b = meineBelegung();
  b[art] = kopie(STANDARD_BELEGUNG[art]);
  speichereBelegung(b);
  tastenMenue.notiz = `↺ ${art === 'pad' ? 'Controller' : 'Tastatur'} ist wieder auf Standard.`;
  zeichneTastenMenue('[data-aktion="tasten-standard"]');
}

function tastenMenueZurueck() {
  const z = tastenMenue?.zurueck;
  tastenMenue?.abbrechen?.();
  clearTimeout(tastenMenue?.uhr);
  tastenMenue = null;
  if (z === 'pause') zeigePause();
  else zeigeHilfe(z ?? 'titel');
}

/** Drei Knöpfe: Leicht, Normal, Hardcore (Hardcore erst nach einem geschafften Level). */
function modusWahl(zurueck) {
  return `<div class="modus-wahl" role="group" aria-label="Spielmodus">${Object.entries(MODI).map(([id, m]) => {
    const zu = id === 'hardcore' && !irgendeinLevelGeschafft();
    return `<button data-aktion="modus" data-wert="${id}" data-zurueck="${zurueck}" aria-pressed="${mein.modus === id}" ${zu ? 'disabled' : ''}>
      <b>${m.name} ${m.herzen ? `<span class="herzchen">${'♥'.repeat(m.herzen)}</span>` : '💀'}</b>
      <small>${zu ? '🔒 Erst ein Level schaffen' : m.text}</small></button>`;
  }).join('')}</div>`;
}

function sterneHtml(n) {
  return '★'.repeat(n) + `<span class="leer">${'★'.repeat(3 - n)}</span>`;
}

function zeigeTitel() {
  modus = 'menue';
  spiel.welt = null;
  document.getElementById('hud').hidden = true;
  document.getElementById('touch').hidden = true;
  klang.vergissMusik();
  const weiterNr = Math.min(mein.freigeschaltet, LEVELS.filter((l) => l.def).length);
  const offen = ladeZwischenstand(GAME_ID);
  const fortsetzen = offen?.player === spieler.id && LEVELS[offen.daten.levelNr - 1]?.def ? offen : null;
  zeigeEbene(`
    <div class="karte">
      <h1>${HELD_NAME} und der<br>geklaute Riesenkürbis</h1>
      <canvas data-vorschau="stufen" style="width:100%;height:150px"></canvas>
      <div class="geschichte">
        <p>Opa Willi hat den größten Kürbis der Welt gezüchtet. Heute Nacht hat ihn Wolkenkönigin Fluffa
        mit einem riesigen Staubsauger in den Himmel gesaugt – für ihre Kürbissuppen-Party im Wolkenschloss.</p>
        <p>${HELD_NAME} packt sein Pausenbrot ein und läuft los: über Wiesen, durch Wälder, unter die Erde,
        ans Meer, auf Berge und bis hinauf in die Wolken.</p>
      </div>
      ${modusWahl('titel')}
      <p class="hinweis-quer">Tipp: Das iPad quer halten.</p>
      <div class="reihe">
        ${fortsetzen ? `<button class="gross haupt" data-aktion="fortsetzen" data-standard>▶ Weiterspielen: Level ${fortsetzen.daten.levelNr}
          <small class="unterzeile">gemerkt ${wannGespeichert(fortsetzen.gespeichert)}</small></button>` : ''}
        <button class="gross${fortsetzen ? '' : ' haupt'}" data-aktion="weiterspielen" ${fortsetzen ? '' : 'data-standard'}>${fortsetzen ? (mein.level[1]?.geschafft ? `Level ${weiterNr} neu` : 'Neu anfangen') : mein.level[1]?.geschafft ? `Weiter: Level ${weiterNr}` : 'Spielen'}</button>
        <button class="gross" data-aktion="levelwahl">Level wählen</button>
        <button class="gross" data-aktion="hilfe" data-zurueck="titel">Steuerung</button>
        <button class="gross" data-aktion="infos">Infos${ungelesen.size ? ` <span class="zahl">${ungelesen.size}</span>` : ''}</button>
      </div>
      <button class="klein-link" data-aktion="mantel">Zurück zur Sammlung</button>
    </div>`);
}

function zeigeLevelwahl() {
  modus = 'menue';
  const karten = LEVELS.map((l) => {
    const offen = l.def && l.nummer <= mein.freigeschaltet && (mein.modus !== 'hardcore' || hardcoreFrei(l.nummer));
    const e = mein.level[l.nummer];
    return `<button class="levelkarte" style="--farbe:${l.farbe}" data-aktion="level" data-level="${l.nummer}" ${offen ? '' : 'disabled'}>
      <small>${l.nummer} · ${l.welt}</small>${l.name}
      ${e?.geschafft ? `<span class="sterne">${sterneHtml(e.sterne)}</span>` : ''}
      ${offen ? '' : `<span class="schloss">${!l.def ? '🚧' : mein.modus === 'hardcore' && l.nummer <= mein.freigeschaltet ? '💀🔒' : '🔒'}</span>`}
    </button>`;
  }).join('');
  zeigeEbene(`
    <div class="karte" style="width:min(820px,100%)">
      <h2>Level wählen</h2>
      ${modusWahl('levelwahl')}
      <p>Geschaffte Level kannst du jederzeit wieder spielen. Hardcore gibt es für jedes Level, das du schon einmal geschafft hast. 🚧 = wird noch gebaut.</p>
      ${mein.modus === 'leicht' ? `<p><b>Leicht:</b> Deine Herzen kommen mit ins nächste Level. Startest du ein Level neu, hast du 3 Herzen (Level 1: 5). Schaffst du alles ab Level 1 ohne Neustart, bekommst du den 🏆 Durchmarsch.${mein.durchmarsch?.leicht ? ' <b>Schon geschafft! 🏆</b>' : ''}</p>` : ''}
      <div class="levelgitter">${karten}</div>
      <div class="reihe"><button class="gross" data-aktion="titel" data-standard>Zurück</button></div>
    </div>`);
}

function zeigeHilfe(zurueck = 'titel') {
  zeigeEbene(`
    <div class="karte">
      <h2>So steuerst du ${HELD_NAME}</h2>
      <ul class="hilfe-liste">
        <li><b>iPad:</b> links das Steuerkreuz (laufen, hoch/runter zielen), rechts der große Knopf zum Springen, der kleine für Schwert oder Pfeil und der blaue Schild-Knopf.</li>
        <li><b>Tastatur:</b> ${belegtText('tasten')}.</li>
        <li><b>Controller:</b> Stick läuft immer. ${belegtText('pad')}.</li>
        <li><b>Schwert- und Bogen-Taste:</b> Hast du die andere Waffe in der Hand, wechselt ${HELD_NAME} erst kurz (0,35 Sekunden) und schlägt bzw. schießt dann.</li>
        <li><b>Waffe wechseln:</b> Knopf oben in der Mitte (auf dem iPad über dem Springen-Knopf) oder die Wechsel-Taste – sobald du Rüstung und Bogen hast.</li>
        <li><b>Schwert und Bogen</b> (Normal und Hardcore): 3 schnelle Schläge oder Schüsse, dann 1,5 Sekunden Pause. Wer langsamer kämpft, kann immer weiter. Im leichten Modus gibt es keine Pause.</li>
        <li><b>Doppelsprung:</b> In der Luft nochmal springen – so kommst du an hohe Kisten und Ausrüstung. Im Pause-Menü kannst du dafür einen eigenen Knopf einschalten.</li>
        <li><b>Klettern:</b> Vor einem Seil <b>hoch</b> halten, <b>runter</b> = hinab, Springen oder zur Seite = loslassen.</li>
        <li><b>Länger drücken</b> = höher springen. Auf Gegner springen und dabei den Sprungknopf halten = extra hoch.</li>
        <li><b>Schild:</b> Schild-Taste halten = ${HELD_NAME} bleibt stehen und hält das Schild nach vorn, mit <b>hoch</b> über den Kopf, mit <b>hoch + Seite</b> schräg nach oben. Im Sprung fliegt er weiter, lenkt aber nicht. Mit dem Bogen in der Hand wechselt er dafür erst kurz zum Schwert.</li>
        <li><b>Richtungen:</b> <b>Hoch</b>, <b>hoch + Seite</b> oder <b>runter</b> halten und zuschlagen = Schwert nach oben, schräg oben oder unten (z. B. gegen kleine Pilze). Mit dem Bogen: <b>hoch</b> = nach oben, <b>hoch + Seite</b> = schräg nach oben, auch im Laufen.</li>
        <li><b>Treffer:</b> Zuerst ist ein Herz weg – deine Ausrüstung behältst du. Erst ohne Herzen verlierst du die Waffe in der Hand. Ohne Herzen und ohne Ausrüstung beginnt das Level von vorn.</li>
        <li><b>Herzchen</b> im Level geben ein Herz dazu – bis zu 8.</li>
      </ul>
      <div class="reihe">
        <button class="gross haupt" data-aktion="${zurueck === 'pause' ? 'pause-zurueck' : 'titel'}" data-standard>Alles klar</button>
        <button class="gross" data-aktion="tasten" data-zurueck="${zurueck}">🎮 Tasten belegen</button>
      </div>
    </div>`);
}

function zeigePause() {
  if (modus !== 'spiel' && modus !== 'pause') return;
  modus = 'pause';
  merkeZwischenstand();
  klang.stoppeMusik();
  touch.alleLos();
  const schalter = (a, text) => `<div class="schalter">${text}<button data-aktion="${a}" aria-pressed="${einst[a]}">${einst[a] ? 'An' : 'Aus'}</button></div>`;
  zeigeEbene(`
    <div class="karte" style="width:min(460px,100%)">
      <h2>Pause</h2>
      ${schalter('musik', 'Musik')}
      ${schalter('toene', 'Geräusche')}
      ${schalter('doppeltaste', 'Extra-Knopf für den Doppelsprung (iPad)')}
      <div class="reihe">
        <button class="gross haupt" data-aktion="weiter" data-standard>Weiter</button>
        <button class="gross" data-aktion="neu">Level neu starten</button>
        <button class="gross" data-aktion="hilfe" data-zurueck="pause">Steuerung</button>
        <button class="gross" data-aktion="tasten" data-zurueck="pause">🎮 Tasten</button>
        <button class="gross" data-aktion="levelwahl">Level wählen</button>
      </div>
      <button class="klein-link" data-aktion="mantel">Zurück zur Sammlung</button>
    </div>`);
}

function weiter() {
  versteckeEbene();
  modus = 'spiel';
  klang.spieleMusik(arenaAktiv ? spiel.welt.def.musik + ':boss' : spiel.welt.def.musik);
}

/** Holzschild; steht Theo davor, erscheint der Hinweis in einer Sprechblase. */
function schild(ctx, s, held) {
  const { x, y } = s;
  ctx.fillStyle = '#7d4b2a'; ctx.fillRect(x - 4, y - 46, 8, 46);
  ctx.beginPath(); ctx.roundRect(x - 26, y - 74, 52, 34, 6);
  ctx.fillStyle = '#c98a4b'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = UMRISS; ctx.stroke();
  ctx.font = '700 24px Fredoka, ui-rounded, system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff4d6';
  ctx.fillText('?', x, y - 56);
  if (!schildNah(s, held)) return;
  const lesen = modus === 'lesen';
  // Sprechblase mit Zeilenumbruch
  ctx.font = '600 17px Fredoka, ui-rounded, system-ui, sans-serif';
  const breite = 300, zeilen = [];
  for (const absatz of s.text.split('\n')) {
    let zeile = '';
    for (const wort of absatz.split(' ')) {
      const probe = zeile ? zeile + ' ' + wort : wort;
      if (ctx.measureText(probe).width > breite - 28 && zeile) { zeilen.push(zeile); zeile = wort; } else zeile = probe;
    }
    zeilen.push(zeile);
  }
  const h = (zeilen.length + (lesen ? 1.4 : 0)) * 22 + 20;
  // Die Sprechblase soll keine Kisten oder Wände verdecken: einmal einen freien Platz suchen
  if (s.versatz === undefined) {
    const frei = (dx, dy) => {
      const x0 = x - breite / 2 + dx, y0 = y - 96 - h - dy;
      for (let fy = Math.floor(y0 / T); fy <= Math.floor((y0 + h + 16) / T); fy++)
        for (let fx = Math.floor(x0 / T); fx <= Math.floor((x0 + breite) / T); fx++) if (istFest(feld(spiel.welt, fx, fy))) return false;
      return true;
    };
    s.versatz = 0; s.hoeher = 0;
    suche: for (const dy of [0, T, 2 * T]) for (const dx of [0, -110, 110, -150, 150]) if (frei(dx, dy)) { s.versatz = dx; s.hoeher = dy; break suche; }
  }
  const bx = x - breite / 2 + s.versatz, by = y - 96 - h - s.hoeher;
  ctx.beginPath(); ctx.roundRect(bx, by, breite, h, 16);
  const sx = Math.max(bx + 24, Math.min(bx + breite - 24, x));
  ctx.moveTo(sx - 12, by + h); ctx.lineTo(x, by + h + 16 + s.hoeher); ctx.lineTo(sx + 12, by + h);
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillRect(sx - 10, by + h - 3, 20, 5);
  ctx.fillStyle = UMRISS; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  zeilen.forEach((z, i) => ctx.fillText(z, bx + 14, by + 11 + i * 22));
  if (lesen && Math.floor(zeit * 2) % 2 === 0) {
    ctx.font = '700 16px Fredoka, ui-rounded, system-ui, sans-serif'; ctx.fillStyle = '#e0832f'; ctx.textAlign = 'right';
    ctx.fillText(istTouch ? '▶ Weiter: Tippen' : '▶ Weiter: Springen drücken', bx + breite - 14, by + 11 + (zeilen.length + 0.4) * 22);
  }
}

/** Herzchen zum Einsammeln: pocht leicht und schwebt auf und ab. */
function herzchen(ctx, x, y, zeit) {
  const s = 1 + Math.sin(zeit * 6) * 0.08;
  ctx.save(); ctx.translate(x, y + Math.sin(zeit * 2.5) * 4); ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.bezierCurveTo(-22, 0, -16, -18, 0, -8);
  ctx.bezierCurveTo(16, -18, 22, 0, 0, 14);
  ctx.closePath();
  ctx.fillStyle = '#ff4d6d'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = UMRISS; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-7, -6, 4, 2.5, -0.6, 0, 7); ctx.fill();
  ctx.restore();
}

/** Pusteblumen-Schirm über Theos Kopf, solange er schwebt. */
function schirmchen(ctx, x, y, zeit) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(zeit * 5) * 0.12);
  glied(ctx, 0, 0, 0, -34, 3, '#5cc64a');
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(0, -40, 18, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(150,160,180,.9)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(Math.cos(a) * 16, -40 + Math.sin(a) * 16); ctx.stroke();
  }
  ctx.restore();
}

// ---------- Info-Lexikon (das i oben) ----------
const LEXIKON = [
  { art: 'stufe1', gruppe: 'Ausrüstung' }, { art: 'stufe2', gruppe: 'Ausrüstung' }, { art: 'stufe3', gruppe: 'Ausrüstung' },
  ...Object.keys(GEGNER).map((art) => ({ art, gruppe: 'Gegner' })),
  { art: 'distel', gruppe: 'Gefahren' }, { art: 'kristall', gruppe: 'Gefahren' }, { art: 'broeckel', gruppe: 'Gefahren' }, { art: 'hauchwolke', gruppe: 'Gefahren' }, { art: 'feuerstatue', gruppe: 'Gefahren' },
  { art: 'pusteblume', gruppe: 'Helfer' }, { art: 'sprungpilz', gruppe: 'Helfer' }, { art: 'seil', gruppe: 'Helfer' }, { art: 'station', gruppe: 'Helfer' }, { art: 'sandblock', gruppe: 'Helfer' }, { art: 'strom', gruppe: 'Helfer' }, { art: 'schluessel', gruppe: 'Helfer' },
  { art: 'maulwurf', gruppe: 'Endgegner' }, { art: 'eule', gruppe: 'Endgegner' }, { art: 'krabbe', gruppe: 'Endgegner' }, { art: 'krake', gruppe: 'Endgegner' }, { art: 'golem', gruppe: 'Endgegner' }, { art: 'grolli', gruppe: 'Endgegner' }, { art: 'zauberer', gruppe: 'Endgegner' },
];

function eintragText(art) {
  if (art.startsWith('stufe')) {
    const t = HELD_TIPPS[art.slice(5)];
    return { titel: t.titel, html: `<p>${t.text}</p>` };
  }
  const helfer = !!HELFER_INFO[art];
  const info = BOSS_INFOS[art] ? BOSS_INFOS[art] : art === 'distel' ? DISTEL_INFO : art === 'kristall' ? KRISTALL_INFO : HELFER_INFO[art] ?? GEGNER[art].info;
  return {
    titel: info.name,
    html: `<dl>
      <dt>${helfer ? 'Was passiert' : 'Kann'}</dt><dd>${info.faehigkeit}</dd>
      <dt>${helfer ? 'Gefahr' : 'Angriff'}</dt><dd>${info.angriff}</dd>
      <dt>${helfer ? 'Tipp' : 'Schwäche'}</dt><dd>${info.schwachstelle}</dd>
    </dl>`,
  };
}

/** Etwas Neues entdeckt: kleines i fliegt vom Gegner zum Info-Knopf, rote Zahl zählt hoch. */
function entdeckt(art, weltX, weltY) {
  if (gesehen.has(art)) return;
  gesehen.add(art);
  ungelesen.add(art);
  mein.gesehen = [...gesehen];
  mein.neu = [...ungelesen];
  speichern();
  klang.spiele('info');
  // Kleine Sprechblasen-Wolke erscheint beim Neuen und schwebt zum Info-Knopf.
  // Das Spiel läuft dabei einfach weiter.
  const i = document.createElement('div');
  i.className = 'info-wolke';
  i.innerHTML = '<span class="info-i">i</span><b>Neu!</b>';
  const sx = ((weltX - kam.x) * skala) / dpr, sy = ((weltY - kam.y) * skala) / dpr - 40;
  i.style.left = `${sx}px`; i.style.top = `${sy}px`;
  document.body.append(i);
  const knopf = document.getElementById('info-knopf');
  const ziel = knopf.getBoundingClientRect();
  requestAnimationFrame(() => i.classList.add('auf'));
  setTimeout(() => {
    i.classList.add('fliegt');
    i.style.transform = `translate(${ziel.left + ziel.width / 2 - sx}px, ${ziel.top + ziel.height / 2 - sy}px) scale(.35)`;
    i.style.opacity = '.6';
  }, 1100);
  setTimeout(() => {
    i.remove();
    badgeAktualisieren(true);
    knopf.classList.remove('leuchtet'); void knopf.offsetWidth; knopf.classList.add('leuchtet');
  }, 2000);
}

function zeigeLexikon(von = 'spiel', auswahl = null) {
  if (von === 'spiel' && modus !== 'spiel' && modus !== 'lexikon') return;
  lexikonVon = von;
  if (modus === 'spiel') { modus = 'lexikon'; klang.stoppeMusik(); touch.alleLos(); }
  const neu = new Set(ungelesen);
  ungelesen.clear();
  mein.neu = [];
  speichern();
  badgeAktualisieren();
  const sichtbar = LEXIKON.filter((e) => gesehen.has(e.art));
  auswahl ??= sichtbar.find((e) => neu.has(e.art))?.art ?? sichtbar[0]?.art ?? null;
  let gruppe = '';
  const liste = LEXIKON.map((e) => {
    const kopf = e.gruppe !== gruppe ? `<h3>${(gruppe = e.gruppe)}</h3>` : '';
    if (!gesehen.has(e.art)) return `${kopf}<button class="lex-eintrag zu" disabled><span class="lex-bild">?</span><span>Noch nicht entdeckt</span></button>`;
    return `${kopf}<button class="lex-eintrag" data-aktion="lex" data-art="${e.art}" aria-pressed="${e.art === auswahl}">
      <canvas data-vorschau="${e.art}"></canvas><span>${eintragText(e.art).titel}</span>${neu.has(e.art) ? '<em>NEU</em>' : ''}</button>`;
  }).join('') + `<h3>Noch mehr Hilfe</h3><button class="lex-eintrag" data-aktion="mehr-hilfe"><span class="lex-bild">🗝️</span><span>Noch mehr Hilfe?</span></button>`;
  const detail = auswahl ? eintragText(auswahl) : null;
  zeigeEbene(`
    <div class="karte lexikon">
      <h2>Infos</h2>
      <div class="lex-inhalt">
        <div class="lex-liste">${liste}</div>
        <div class="lex-detail">${detail
          ? `<canvas data-vorschau="${auswahl}" class="gross-bild"></canvas><h2>${detail.titel}</h2>${detail.html}`
          : '<p>Noch nichts entdeckt. Lauf los!</p>'}</div>
      </div>
      <div class="reihe"><button class="gross haupt" data-aktion="lex-zu" data-standard>${von === 'spiel' ? 'Weiter spielen' : 'Zurück'}</button></div>
    </div>`);
  ebene.querySelector('.lex-eintrag[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
}

// ---------- Heimlicher Erwachsenen-Knopf: alle gebauten Level freischalten ----------
// Gültige E-Mail-Form eingeben (wird NICHT gespeichert und NICHT gesendet).
// Hardcore bleibt gesperrt, bis ein Level wirklich geschafft ist. Später einfach löschen.
const EMAIL_FORM = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i;

function zeigeMehrHilfe(fehler = '') {
  zeigeEbene(`
    <div class="karte mehr-hilfe">
      <h2>Noch mehr Hilfe?</h2>
      <p>Wenn du noch mehr Hilfe benötigst, gib hier eine gültige E-Mail-Adresse ein.</p>
      <input id="hilfe-mail" type="email" inputmode="email" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="name@beispiel.de">
      ${fehler ? `<p class="fehler">${fehler}</p>` : ''}
      <div class="reihe">
        <button class="gross haupt" data-aktion="hilfe-pruefen">Freischalten</button>
        <button class="gross" data-aktion="infos-zurueck" data-standard>Zurück</button>
      </div>
    </div>`);
  const feld = ebene.querySelector('#hilfe-mail');
  feld.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ebene.querySelector('[data-aktion=hilfe-pruefen]').click(); } });
  if (!istTouch) feld.focus();
}

function pruefeMehrHilfe() {
  const wert = ebene.querySelector('#hilfe-mail')?.value.trim() ?? '';
  if (!EMAIL_FORM.test(wert)) return zeigeMehrHilfe('Das ist keine gültige E-Mail-Adresse.');
  const gebaut = LEVELS.filter((l) => l.def).length;
  mein.freigeschaltet = Math.max(mein.freigeschaltet, gebaut);
  speichern();
  zeigeEbene(`
    <div class="karte mehr-hilfe">
      <h2>🔓 Alle Level frei!</h2>
      <p>Du kannst jetzt alle ${gebaut} Level in „Level wählen" spielen. Den Hardcore-Modus gibt es weiter erst, wenn ein Level geschafft ist.</p>
      <div class="reihe"><button class="gross haupt" data-aktion="levelwahl" data-standard>Level wählen</button>
      <button class="gross" data-aktion="infos-zurueck">Zurück</button></div>
    </div>`);
}

function schliesseLexikon() {
  if (lexikonVon === 'spiel') weiter(); else zeigeTitel();
}

function zeichneVorschauen() {
  for (const v of vorschauen) zeichneEineVorschau(v);
}

function zeichneEineVorschau(vorschau) {
  const art = vorschau.dataset.vorschau;
  if (art === 'stufen' || art.startsWith('stufe')) {
    const c = vorschau.getContext('2d');
    const w = vorschau.clientWidth, h = vorschau.clientHeight;
    if (vorschau.width !== Math.round(w * dpr)) { vorschau.width = Math.round(w * dpr); vorschau.height = Math.round(h * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const stufen = art === 'stufen' ? [0, 1, 2, 3] : [Number(art.slice(5))];
    const s = Math.min(1.6, (h - (art === 'stufen' ? 34 : 12)) / 82);
    stufen.forEach((st, i) => {
      const x = (w / (stufen.length + 1)) * (i + 1);
      c.save(); c.translate(x, h - 6); c.scale(s, s);
      c.fillStyle = 'rgba(40,30,60,.15)'; c.beginPath(); c.ellipse(0, 0, 18, 4, 0, 0, 7); c.fill();
      const fake = { ...ausStufe(st), vx: 330, vy: 0, phase: zeit * 12 + i, amBoden: true, angriff: 0, schuss: 0, schild: null, blinzeln: 1, lande: 0 };
      const p = { bob: -2.5 * Math.abs(Math.cos(fake.phase)), neigung: 0.1, mund: 'laecheln', bein: [], arm: [] };
      for (let j = 0; j < 2; j++) {
        const ph = fake.phase + j * Math.PI;
        p.bein[j] = { a: 0.8 * Math.sin(ph), k: 0.25 + 1.05 * Math.max(0, Math.cos(ph)) };
        p.arm[j] = { b: -0.75 * Math.sin(ph), e: 0.9 };
      }
      zeichneJunge(c, fake, p, zeit);
      c.restore();
      if (art === 'stufen') {
        c.font = '700 13px Fredoka, ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = UMRISS;
        c.fillText(STUFEN[st].name, x, 14);
      }
    });
  } else zeichneVorschau(vorschau, art, zeit);
}

// ---------- Ergebnis am Levelende ----------
function zeigeErgebnis() {
  if (modus === 'menue') return;
  modus = 'menue';
  const welt = spiel.welt;
  const alle = muenzen >= welt.muenzenGesamt;
  const muenzPunkte = muenzen * 100;
  const zeitPunkte = Math.max(0, Math.round(420 - levelZeit)) * 10;
  const kronePunkte = alle ? 5000 : 0;
  const summe = punkte + muenzPunkte + zeitPunkte + kronePunkte;
  const sterne = 1 + (alle ? 1 : 0) + (getroffen ? 0 : 1);

  // Speichern
  const alt = mein.level[levelNr] ?? { geschafft: false, bestPunkte: 0, alleMuenzen: false, ohneTreffer: false, sterne: 0 };
  const neueSterne = Math.max(0, sterne - alt.sterne);
  mein.level[levelNr] = {
    geschafft: true,
    bestPunkte: Math.max(alt.bestPunkte, summe),
    alleMuenzen: alt.alleMuenzen || alle,
    ohneTreffer: alt.ohneTreffer || !getroffen,
    sterne: Math.max(alt.sterne, sterne),
  };
  mein.freigeschaltet = Math.max(mein.freigeschaltet, levelNr + 1);
  stand.sterne += neueSterne;
  stand.highscores.push({ punkte: summe, name: spieler.name, modus: `level${levelNr}`, schwierigkeit: start.difficulty, datum: new Date().toISOString().slice(0, 10) });
  stand.highscores.sort((a, b) => b.punkte - a.punkte);
  stand.highscores = stand.highscores.slice(0, 10);
  speichern();
  loescheZwischenstand(GAME_ID);

  const naechstes = LEVELS[levelNr];
  // Durchmarsch geschafft: alle gebauten Level ab Level 1 am Stück, ohne Neustart
  const durchmarsch = !naechstes?.def && mein.lauf?.modus === mein.modus;
  if (durchmarsch) { (mein.durchmarsch ??= {})[mein.modus] = true; mein.lauf = null; speichern(); }
  zeigeEbene(`
    <div class="karte" style="width:min(520px,100%)">
      <h2>Level geschafft!</h2>
      <div class="grosse-sterne">${sterneHtml(sterne)}</div>
      <div>
        ${alle ? '<span class="auszeichnung">👑 Goldene Münzkrone</span>' : ''}
        ${!getroffen ? '<span class="auszeichnung">🛡️ Kein Kratzer</span>' : ''}
        ${durchmarsch ? '<span class="auszeichnung">🏆 Durchmarsch: das ganze Spiel ohne Neustart!</span>' : ''}
      </div>
      <table class="ergebnis">
        <tr><td>Gegner, Kisten & Co.</td><td>${punkte}</td></tr>
        <tr><td>Münzen ${muenzen} von ${welt.muenzenGesamt} × 100</td><td>${muenzPunkte}</td></tr>
        <tr><td>Zeit-Bonus (${Math.round(levelZeit)} s)</td><td>${zeitPunkte}</td></tr>
        ${alle ? `<tr><td>Alle Münzen!</td><td>${kronePunkte}</td></tr>` : ''}
        <tr class="summe"><td>Gesamt</td><td>${summe}</td></tr>
      </table>
      ${mein.level[levelNr].bestPunkte > summe ? `<p>Dein Rekord: <b>${mein.level[levelNr].bestPunkte}</b></p>` : ''}
      <div class="reihe">
        ${naechstes?.def
          ? `<button class="gross haupt" data-aktion="naechstes" data-standard>Weiter zu Level ${levelNr + 1}</button>`
          : `<button class="gross haupt" disabled>Level ${levelNr + 1} wird noch gebaut</button>`}
        <button class="gross" data-aktion="neu" ${naechstes?.def ? '' : 'data-standard'}>Nochmal</button>
        <button class="gross" data-aktion="levelwahl">Level wählen</button>
      </div>
    </div>`);
}

// ============================================================
//  HAUPTSCHLEIFE
// ============================================================

let letzte = performance.now();
let rest = 0;
function schleife(jetzt) {
  const dt = Math.min(0.05, (jetzt - letzte) / 1000);
  letzte = jetzt;
  zeit += dt;
  if (['spiel', 'sterben', 'ziel'].includes(modus)) {
    rest += dt;
    while (rest >= SCHRITT) {
      schritt(SCHRITT);
      rest -= SCHRITT;
      if (modus === 'spiel') schilderPruefen();
      if (!['spiel', 'sterben', 'ziel'].includes(modus)) { rest = 0; break; }
    }
  }
  zeichne();
  zeichneVorschauen();
  requestAnimationFrame(schleife);
}

const zurSammlung = richteHausknopfEin(document.getElementById('haus'), {
  speichern: merkeZwischenstand,
  vorVerlassen: () => klang.vergissMusik(),
});
richteVollbildEin(document.getElementById('vollbild'));
// Erst die Spielschrift laden, damit auch die gezeichneten Texte sie benutzen
await Promise.race([document.fonts?.load('700 30px Fredoka'), new Promise((ok) => setTimeout(ok, 1500))]).catch(() => {});
badgeAktualisieren();
zeigeTitel();
requestAnimationFrame(schleife);

// Zum Testen in der Browser-Konsole erreichbar
window.jumprun = {
  spiel, starteLevel,
  get modus() { return modus; }, get kam() { return kam; }, get boss() { return boss; }, get platten() { return spiel.welt.muehlen.flatMap((m) => muehlenPlatten(m, levelZeit)); },
  allesGesehen() { for (const a of [...Object.keys(GEGNER), 'maulwurf', 'eule', 'krabbe', 'krake', 'golem', 'grolli', 'zauberer', 'broeckel', 'hauchwolke', 'strom', 'schluessel', 'feuerstatue', 'distel', 'kristall', 'pusteblume', 'sprungpilz', 'seil', 'station', 'sandblock', 'stufe1', 'stufe2', 'stufe3']) gesehen.add(a); },
  get herzen() { return herzen; }, get gegner() { return gegner; }, set herzen(v) { herzen = v; }, bossBesiegtTest() { bossBesiegt(); },
};
