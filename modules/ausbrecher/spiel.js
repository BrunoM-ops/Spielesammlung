// ============================================================
//  AUSBRECHER (Breakout) – Ablauf, Bedienung, Menüs, Speichern
//
//  Gemeinsames Format (wie alle Module):
//   Start:  ?game=ausbrecher&mode=solo&difficulty=1-5&lang=de&player=<profil>&ansicht=kacheln|liste|dos
//           ansicht bestimmt die Start-Optik: Kacheln → Space (Comic), Liste → Edel, DOS → DOS
//   Speicher: spielesammlung.v1.ausbrecher
//     highscores                   die besten 10 (Punkte, Name, Schwierigkeit)
//     sterne                       alle gesammelten Sterne
//     fortschritt.spieler[<id>]    { freigeschaltet, sterne: { <level>: 1–3 }, rekord } pro Profil
//     fortschritt.einstellungen    { stufe, klang }
//   Zwischenstand: spielesammlung.v1._laufend.ausbrecher
//     daten = { levelIdx, punkte, leben, verloren, stufe, steine }
//
//  Bedienung:
//   Finger/Maus bewegt den Balken, Loslassen/Klick schießt den Ball ab.
//   Tastatur/Gamepad: links/rechts, ok = abschießen, zurück = Pause.
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeSpielstand, speichereSpielstand, neuerHighscore, ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert } from '../../js/storage.js';
import { erstelleSteuerung } from '../../js/input.js';
import { profil } from '../../js/profile.js';
import { richteVollbildEin } from '../../js/vollbild.js';
import { beiUnterbrechung } from '../../js/unterbrechung.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import { LEVELS } from './level.js';
import { W, H, EXTRAS, STUFEN, erstelleWelt, schritt, abschiessen, neuerBall, restSteine, merkeSteine } from './welt.js';
import { OPTIKEN, optikFuerAnsicht, zeichneHintergrund, zeichneSzene, zeichneHinweis, zeichneLeiste, kapsel } from './optiken.js';
import * as klang from './klang.js';

const GAME_ID = 'ausbrecher';
const start = leseStartParameter();
const spieler = profil(start.player);
const $ = (id) => document.getElementById(id);
const html = (t) => String(t).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const COMIC_WOERTER = ['BOOM!', 'KRACH!', 'WUMMS!', 'ZAP!', 'POW!'];

// ---------- Spielstand und Einstellungen ----------
const stand = ladeSpielstand(GAME_ID);
stand.fortschritt.spieler ??= {};
const mein = (stand.fortschritt.spieler[spieler.id] ??= { freigeschaltet: 1, sterne: {}, rekord: 0 });
const einst = {
  stufe: start.difficulty >= 4 ? 3 : start.difficulty >= 2 ? 2 : 1,
  klang: true,
  ...(stand.fortschritt.einstellungen ?? {}),
};
// Hardcore gibt es erst, wenn alle 8 Level (normal) geschafft sind
const hardcoreFrei = () => (mein.sterne[LEVELS.length - 1] ?? 0) > 0;
if (einst.stufe === 4 && !hardcoreFrei()) einst.stufe = 3;
/** Freigeschaltete Level und Sterne: Hardcore wird getrennt gezählt. */
const fortschrittFuer = (stufe) => (stufe === 4 ? (mein.hardcore ??= { freigeschaltet: 1, sterne: {} }) : mein);
klang.klangAn(einst.klang);

function speichern() {
  stand.fortschritt.einstellungen = { ...einst };
  speichereSpielstand(GAME_ID, stand);
}

// ---------- Zustand ----------
let optik = optikFuerAnsicht(start.ansicht);
let modus = 'menue';   // menue | spiel | pause | zwischen | ende
let welt = null;       // die laufende Spielwelt (oder Vorführ-Welt im Menü)
let lauf = null;       // { levelIdx, punkte, leben, verloren, stufe }
let banner = null;     // { z1, z2, t } großer Text mitten im Feld
let nachlauf = 0;      // Sekunden, die der Ball nach dem letzten Stein noch weiterfliegt
let ebeneNeu = null;   // zeichnet das offene Menü neu (z. B. nach Optik-Wechsel)

// ============================================================
//  LEINWAND UND SKALIERUNG
// ============================================================
const leinwand = $('leinwand');
const ctx = leinwand.getContext('2d');
const dosPuffer = document.createElement('canvas');
dosPuffer.width = (W + 32) / 2;
dosPuffer.height = (H + 32) / 2;
const dosCtx = dosPuffer.getContext('2d');
let feld = { x: 0, y: 0, s: 1 };
// Schiebeleiste unter dem Spielfeld (iPad): Dort liegt der Finger, so verdeckt er weder Ball noch Balken.
const mitLeiste = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
let leiste = null;
let dpr = 1;
let bw = 0, bh = 0;

function groesse() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  bw = window.innerWidth;
  bh = window.innerHeight;
  leinwand.width = Math.round(bw * dpr);
  leinwand.height = Math.round(bh * dpr);
  const oben = ($('hud').getBoundingClientRect().bottom || 56) + 18;
  const leisteH = mitLeiste ? Math.round(Math.max(56, Math.min(84, bh * 0.09))) : 0;
  const unten = mitLeiste ? leisteH + 34 : 14;
  const s = Math.min((bw - 40) / W, (bh - oben - unten) / H);
  feld = { s, x: (bw - W * s) / 2, y: oben + (bh - oben - unten - H * s) / 2 };
  leiste = mitLeiste ? { x: feld.x, y: feld.y + H * s + 24, b: W * s, h: leisteH } : null;
}
addEventListener('resize', groesse);

const feldX = (clientX) => (clientX - feld.x) / feld.s;

// ============================================================
//  EINGABE: Finger, Maus, Tastatur, Gamepad
// ============================================================
const steuerung = erstelleSteuerung();
let zielX = null;          // wohin der Finger/die Maus den Balken zieht
let zeigerUnten = false;

leinwand.addEventListener('pointerdown', (e) => {
  klang.aufwecken();
  zeigerUnten = true;
  zielX = feldX(e.clientX);
  leinwand.setPointerCapture?.(e.pointerId);
});
leinwand.addEventListener('pointermove', (e) => {
  if (zeigerUnten || e.pointerType === 'mouse') zielX = feldX(e.clientX);
});
const zeigerHoch = () => {
  if (!zeigerUnten) return;
  zeigerUnten = false;
  if (modus === 'spiel' && welt && !banner) abschiessen(welt);
};
leinwand.addEventListener('pointerup', zeigerHoch);
leinwand.addEventListener('pointercancel', () => { zeigerUnten = false; });

steuerung.bei('ok', () => {
  klang.aufwecken();
  if (modus === 'spiel' && welt) { if (banner) banner.t = Math.min(banner.t, 0.3); else abschiessen(welt); return; }
  if (!$('ebene').hidden) $('ebene').querySelector('[data-standard]')?.click();
});
steuerung.bei('zurueck', () => {
  if (modus === 'spiel') zeigePause();
  else if (modus === 'pause') weiter();
});
steuerung.bei('links', () => { zielX = null; });
steuerung.bei('rechts', () => { zielX = null; });

function eingabe() {
  if (modus !== 'spiel') return { ziel: null, richtung: 0 };
  const richtung = (steuerung.gedrueckt('rechts') ? 1 : 0) - (steuerung.gedrueckt('links') ? 1 : 0);
  return { ziel: richtung ? null : zielX, richtung };
}

// ============================================================
//  SPIELABLAUF
// ============================================================

function melde(art, d = {}) {
  if (modus !== 'spiel') return; // Vorführung im Menü: still und ohne Punkte
  switch (art) {
    case 'stein':
      lauf.punkte += d.punkte;
      klang.spiele('stein', optik, d);
      break;
    case 'extra':
      lauf.punkte += 20;
      if (d.art === 'leben') lauf.leben = Math.min(9, lauf.leben + 1);
      klang.spiele(d.gut ? 'extraGut' : 'extraSchlecht', optik);
      break;
    case 'explosion':
      klang.spiele('explosion', optik);
      welt.texte.push({ x: d.x, y: d.y - 10, text: COMIC_WOERTER[Math.floor(Math.random() * COMIC_WOERTER.length)], t: 0.7, max: 0.7, art: 'comic' });
      break;
    case 'ballWeg':
      if (!nachlauf) ballVerloren(); // nach dem letzten Stein kostet ein Ball kein Leben mehr
      break;
    case 'effektEnde':
      break;
    default:
      klang.spiele(art, optik);
  }
}

function starteLevel(idx, gemerkt = null) {
  lauf = gemerkt
    ? { levelIdx: gemerkt.levelIdx, punkte: gemerkt.punkte, leben: gemerkt.leben, verloren: gemerkt.verloren ?? 0, stufe: gemerkt.stufe ?? einst.stufe }
    : { levelIdx: idx, punkte: lauf?.punkte ?? 0, leben: lauf?.leben ?? STUFEN[einst.stufe].leben, verloren: 0, stufe: lauf?.stufe ?? einst.stufe };
  welt = erstelleWelt(lauf.levelIdx, lauf.stufe, gemerkt?.steine ?? null);
  zielX = null;
  nachlauf = 0;
  modus = 'spiel';
  versteckeEbene();
  banner = { z1: `Level ${lauf.levelIdx + 1}`, z2: LEVELS[lauf.levelIdx].name, t: 1.8 };
  merkeZwischenstand();
}

/** Neues Spiel ab einem Level (Punkte und Leben von vorn). */
function neuesSpiel(idx) {
  lauf = null;
  loescheZwischenstand(GAME_ID);
  starteLevel(idx);
}

function ballVerloren() {
  klang.spiele('ballWeg', optik);
  lauf.leben -= 1;
  lauf.verloren += 1;
  welt.wackeln = 0.6;
  if (lauf.leben <= 0) { spielEnde(false); return; }
  welt.effekte = {};
  welt.extras = [];
  welt.schuesse = [];
  welt.netz = false;
  welt.beschleunigung = 0;
  neuerBall(welt);
  banner = { z1: lauf.leben === 1 ? 'Letztes Leben!' : `Noch ${lauf.leben} Leben`, z2: '', t: 1.2 };
  merkeZwischenstand();
}

function sterneFuer(verloren) {
  return verloren === 0 ? 3 : verloren === 1 ? 2 : 1;
}

function levelGeschafft() {
  modus = 'zwischen';
  const info = {};
  klang.spiele('level', optik);
  const idx = lauf.levelIdx;
  const sterne = sterneFuer(lauf.verloren);
  const bonus = 250 + idx * 50 + lauf.leben * 50;
  lauf.punkte += bonus;
  const fs = fortschrittFuer(lauf.stufe);
  const hardcoreVorher = hardcoreFrei();
  const vorher = fs.sterne[idx] ?? 0;
  if (sterne > vorher) { stand.sterne += sterne - vorher; fs.sterne[idx] = sterne; }
  fs.freigeschaltet = Math.max(fs.freigeschaltet, Math.min(LEVELS.length, idx + 2));
  if (!hardcoreVorher && hardcoreFrei()) info.hardcoreNeu = true;
  speichern();
  if (idx + 1 >= LEVELS.length) { spielEnde(true, { ...info, sterne, bonus }); return; }
  merkeZwischenstand();
  zeigeEbene(() => `
    <div class="karte">
      <h2>Level ${idx + 1} geschafft!</h2>
      <div class="ergebnis-sterne">${sterneHtml(sterne)}</div>
      <div class="zahlen">
        <div><b>+${bonus}</b><span>Bonus</span></div>
        <div><b>${lauf.punkte}</b><span>Punkte</span></div>
        <div><b>${lauf.leben}</b><span>Leben</span></div>
      </div>
      <p class="tipp">${sterne < 3 ? 'Ohne einen Ball zu verlieren gibt es 3 Sterne.' : 'Perfekt – kein Ball verloren!'}</p>
      <div class="reihe">
        <button class="gross haupt" data-aktion="naechstes" data-standard>Weiter: Level ${idx + 2}<small>${html(LEVELS[idx + 1].name)}</small></button>
        <button class="gross" data-aktion="titel">Menü</button>
      </div>
    </div>`);
}

function spielEnde(gewonnen, info = {}) {
  modus = 'ende';
  if (!gewonnen) klang.spiele('ende', optik);
  loescheZwischenstand(GAME_ID);
  const punkte = lauf.punkte;
  const neuerRekord = punkte > (mein.rekord ?? 0);
  if (neuerRekord) mein.rekord = punkte;
  if (punkte > 0) {
    stand.highscores = neuerHighscore(GAME_ID, { punkte, name: spieler.name, modus: 'solo', schwierigkeit: lauf.stufe }).highscores;
  }
  speichern();
  const nochmal = lauf.levelIdx;
  zeigeEbene(() => `
    <div class="karte">
      <h2>${gewonnen ? 'Alle Level geschafft!' : 'Game over'}</h2>
      ${gewonnen ? `<div class="ergebnis-sterne">${sterneHtml(info.sterne)}</div>` : ''}
      <div class="zahlen">
        <div><b>${punkte}</b><span>Punkte</span></div>
        <div><b>${mein.rekord}</b><span>${neuerRekord ? 'Neuer Rekord!' : 'Dein Rekord'}</span></div>
      </div>
      ${info.hardcoreNeu ? '<p><b>Neu: Hardcore-Modus!</b> Alle 8 Level nochmal – mit schmalem Balken, schnellerem Ball und nur einem Leben. Du findest ihn unten bei der Schwierigkeit.</p>' : ''}
      ${rekordListe(punkte)}
      <div class="reihe">
        ${gewonnen
          ? '<button class="gross haupt" data-aktion="level" data-level="0" data-standard>Nochmal von vorn</button>'
          : `<button class="gross haupt" data-aktion="level" data-level="${nochmal}" data-standard>Nochmal ab Level ${nochmal + 1}</button>`}
        <button class="gross" data-aktion="titel">Menü</button>
      </div>
    </div>`);
}

function zeigePause() {
  if (modus !== 'spiel') return;
  modus = 'pause';
  merkeZwischenstand();
  zeigeEbene(() => `
    <div class="karte">
      <h2>Pause</h2>
      <p>Level ${lauf.levelIdx + 1} · ${html(LEVELS[lauf.levelIdx].name)} · ${lauf.punkte} Punkte</p>
      <div class="reihe">
        <button class="gross haupt" data-aktion="weiter" data-standard>▶ Weiter</button>
        <button class="gross" data-aktion="neustart">Level neu starten</button>
        <button class="gross" data-aktion="extras" data-zurueck="pause">Extras erklärt</button>
        <button class="gross" data-aktion="titel">Menü</button>
      </div>
    </div>`);
}

function weiter() {
  if (modus !== 'pause') return;
  modus = 'spiel';
  versteckeEbene();
}

// ---------- Zwischenstand ----------
function merkeZwischenstand() {
  if (!lauf || !welt || !['spiel', 'pause', 'zwischen'].includes(modus)) return;
  const fertig = modus === 'zwischen';
  speichereZwischenstand(GAME_ID, {
    levelIdx: fertig ? lauf.levelIdx + 1 : lauf.levelIdx,
    punkte: lauf.punkte, leben: lauf.leben,
    verloren: fertig ? 0 : lauf.verloren,
    stufe: lauf.stufe,
    steine: fertig ? null : merkeSteine(welt),
  }, spieler.id);
}

// ============================================================
//  MENÜS
// ============================================================
function zeigeEbene(baue) {
  ebeneNeu = () => {
    $('ebene').innerHTML = baue();
    $('ebene').querySelectorAll('canvas[data-extra]').forEach(maleExtraBild);
  };
  ebeneNeu();
  $('ebene').hidden = false;
}

function versteckeEbene() {
  $('ebene').hidden = true;
  $('ebene').innerHTML = '';
  ebeneNeu = null;
}

const sterneHtml = (n) => '★'.repeat(n) + `<span class="leer">${'★'.repeat(3 - n)}</span>`;

function rekordListe(markiert = -1) {
  const liste = (stand.highscores ?? []).slice(0, 5);
  if (!liste.length) return '';
  let markiertGezeigt = false;
  return `<ol class="rekorde">${liste.map((h, i) => {
    const neu = !markiertGezeigt && h.punkte === markiert && h.datum === new Date().toISOString().slice(0, 10);
    if (neu) markiertGezeigt = true;
    return `<li class="${neu ? 'neu' : ''}"><span>${i + 1}. ${html(h.name || 'Gast')} <small class="leise">${STUFEN[h.schwierigkeit]?.name ?? ''}</small></span><b>${h.punkte}</b></li>`;
  }).join('')}</ol>`;
}

function zeigeTitel() {
  modus = 'menue';
  lauf = null;
  welt = erstelleWelt(0, 2);   // Vorführung im Hintergrund
  banner = null;
  const offen = ladeZwischenstand(GAME_ID);
  const fortsetzen = offen?.player === spieler.id && LEVELS[offen.daten.levelIdx] ? offen : null;
  const untertitel = { edel: 'Edition Noir', dos: 'Version 1.0 · (C) 1992', space: 'Mission im All' }[optik];
  zeigeEbene(() => `
    <div class="karte">
      <h1>Ausbrecher</h1>
      <p class="untertitel">${untertitel} · ${html(spieler.name)}</p>
      ${fortsetzen ? `<div class="reihe"><button class="gross haupt" data-aktion="fortsetzen" data-standard>▶ Weiterspielen: Level ${fortsetzen.daten.levelIdx + 1}
        <small>${fortsetzen.daten.punkte} Punkte · gemerkt ${wannGespeichert(fortsetzen.gespeichert)}</small></button></div>` : ''}
      <div class="levels">${LEVELS.map((l, i) => {
        const fs = fortschrittFuer(einst.stufe);
        const frei = i < fs.freigeschaltet;
        const st = fs.sterne[i] ?? 0;
        return `<button class="levelkarte" data-aktion="level" data-level="${i}" ${frei ? '' : 'disabled'} ${!fortsetzen && i === fs.freigeschaltet - 1 ? 'data-standard' : ''}>
          <small>Level ${i + 1}</small>${html(l.name)}
          ${frei ? `<span class="sterne">${sterneHtml(st)}</span>` : '<span class="schloss">🔒</span>'}
        </button>`;
      }).join('')}</div>
      <div class="stufen-wahl" role="group" aria-label="Schwierigkeit">${Object.entries(STUFEN).map(([n, s]) => `
        <button data-aktion="stufe" data-wert="${n}" aria-pressed="${Number(n) === einst.stufe}" ${s.hardcore && !hardcoreFrei() ? 'disabled title="Erst alle 8 Level schaffen"' : ''}>${s.hardcore && !hardcoreFrei() ? '🔒 ' : ''}${s.name}<small>${s.hardcore ? (hardcoreFrei() ? 'schmal &amp; schnell' : 'nach Level 8') : `${s.leben} Leben`}</small></button>`).join('')}
      </div>
      <p class="tipp">Finger auf die Leiste unter dem Spielfeld legen und schieben, Loslassen schießt den Ball. Fang die grünen Kapseln – die roten ärgern dich!</p>
      <div class="reihe">
        <button class="gross" data-aktion="extras" data-zurueck="titel">Extras erklärt</button>
        <button class="gross" data-aktion="rekorde">Rekorde</button>
      </div>
      <button class="klein-link" data-aktion="mantel">Zurück zur Sammlung</button>
    </div>`);
}

function zeigeExtras(zurueck) {
  const zeile = (art) => `
    <div class="extra-zeile"><canvas data-extra="${art}" width="116" height="60"></canvas>
      <div><b>${html(EXTRAS[art].name)}</b><span>${html(EXTRAS[art].text)}</span></div></div>`;
  const gute = Object.keys(EXTRAS).filter((a) => EXTRAS[a].gut);
  const boese = Object.keys(EXTRAS).filter((a) => !EXTRAS[a].gut);
  zeigeEbene(() => `
    <div class="karte" style="width:min(820px,100%)">
      <h2>Extras</h2>
      <p class="tipp">Manche Steine lassen Kapseln fallen. Fang sie mit dem Balken!</p>
      <div class="extras-liste">
        <div class="extras-spalte"><h3 class="gut-titel">Helfen dir</h3>${gute.map(zeile).join('')}</div>
        <div class="extras-spalte"><h3 class="schlecht-titel">Ärgern dich</h3>${boese.map(zeile).join('')}
          <h3>Besondere Steine</h3>
          <div class="extra-zeile"><span style="font-size:22px;text-align:center">★</span><div><b>Schatzstein</b><span>Glänzt und lässt immer ein gutes Extra fallen.</span></div></div>
          <div class="extra-zeile"><span style="font-size:22px;text-align:center">✸</span><div><b>Sprengstein</b><span>Sprengt alle Steine drumherum mit weg.</span></div></div>
          <div class="extra-zeile"><span style="font-size:22px;text-align:center">▦</span><div><b>Harte Steine</b><span>Brauchen 2 oder 3 Treffer. Metall geht gar nicht kaputt.</span></div></div>
        </div>
      </div>
      <div class="reihe"><button class="gross haupt" data-aktion="${zurueck === 'pause' ? 'pause-zurueck' : 'titel'}" data-standard>Zurück</button></div>
    </div>`);
}

function zeigeRekorde() {
  zeigeEbene(() => `
    <div class="karte">
      <h2>Rekorde</h2>
      ${rekordListe() || '<p>Noch keine Rekorde – spiel los!</p>'}
      <p>Dein bester: <b>${mein.rekord ?? 0}</b> Punkte</p>
      <div class="reihe"><button class="gross haupt" data-aktion="titel" data-standard>Zurück</button></div>
    </div>`);
}

// ---------- Tipps vor manchen Leveln (siehe tipp in level.js) ----------
let tippWeiter = null;
const TIPP_BILDER = {
  // Balken mit drei Pfeilen: links schräg, Mitte gerade, rechts schräg
  winkel: `<svg class="tipp-bild" viewBox="0 0 220 110" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M62 78 L24 30 M24 30 h16 M24 30 v16"/><path d="M110 74 V22 M98 34 l12 -12 l12 12"/><path d="M158 78 L196 30 M196 30 h-16 M196 30 v16"/>
    </g>
    <rect x="40" y="84" width="140" height="16" rx="8" fill="var(--akzent)"/>
    <circle cx="62" cy="76" r="6" fill="currentColor"/><circle cx="158" cy="76" r="6" fill="currentColor"/>
  </svg>`,
};

function mitTipp(idx, los, stufe = einst.stufe) {
  const tipp = LEVELS[idx]?.tipp;
  if (!tipp || stufe === 4) { los(); return; } // im Hardcore-Modus keine Tipps mehr
  tippWeiter = los;
  zeigeEbene(() => `
    <div class="karte tipp-karte">
      <p class="tipp-marke">Tipp</p>
      <h2>${html(tipp.titel)}</h2>
      ${TIPP_BILDER[tipp.bild] ?? ''}
      <p class="tipp-text">${html(tipp.text)}</p>
      <div class="reihe"><button class="gross haupt" data-aktion="tipp-los" data-standard>Los geht's: Level ${idx + 1}</button></div>
    </div>`);
}

function maleExtraBild(c) {
  const g = c.getContext('2d');
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, 58, 30);
  kapsel(g, optik, c.dataset.extra, 29, 15, 0, 0);
}

$('ebene').addEventListener('click', (e) => {
  const knopf = e.target.closest('button');
  if (!knopf || knopf.disabled) return;
  klang.aufwecken();
  const a = knopf.dataset.aktion;
  if (a === 'level') mitTipp(Number(knopf.dataset.level), () => neuesSpiel(Number(knopf.dataset.level)));
  else if (a === 'fortsetzen') {
    const z = ladeZwischenstand(GAME_ID);
    if (z?.player === spieler.id) { lauf = null; starteLevel(z.daten.levelIdx, z.daten); } else zeigeTitel();
  } else if (a === 'naechstes') mitTipp(lauf.levelIdx + 1, () => starteLevel(lauf.levelIdx + 1), lauf.stufe);
  else if (a === 'tipp-los') { const los = tippWeiter; tippWeiter = null; los?.(); }
  else if (a === 'stufe') {
    einst.stufe = Number(knopf.dataset.wert);
    speichern();
    ebeneNeu?.(); // Level-Auswahl zeigt je nach Modus andere Sterne
  } else if (a === 'weiter') weiter();
  else if (a === 'neustart') {
    const { punkte, leben, stufe } = lauf;
    modus = 'spiel';
    starteLevel(lauf.levelIdx, { levelIdx: lauf.levelIdx, punkte, leben, stufe, verloren: 0, steine: null });
  } else if (a === 'extras') zeigeExtras(knopf.dataset.zurueck);
  else if (a === 'pause-zurueck') { modus = 'spiel'; zeigePause(); }
  else if (a === 'rekorde') zeigeRekorde();
  else if (a === 'titel') { if (modus === 'pause') merkeZwischenstand(); zeigeTitel(); }
  else if (a === 'mantel') zurSammlung();
});

// ---------- Optik, Ton, Vollbild ----------
function setzeOptik(neu) {
  optik = OPTIKEN[neu] ? neu : 'space';
  document.body.classList.remove('optik-edel', 'optik-dos', 'optik-space');
  document.body.classList.add(`optik-${optik}`);
  document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === optik)));
  hudAlt = '';
  groesse();
  ebeneNeu?.();
}
document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => setzeOptik(b.dataset.optik)));

$('ton-knopf').addEventListener('click', () => {
  einst.klang = !einst.klang;
  klang.klangAn(einst.klang);
  $('ton-knopf').setAttribute('aria-pressed', String(einst.klang));
  $('ton-knopf').title = einst.klang ? 'Ton aus' : 'Ton an';
  speichern();
});
$('ton-knopf').setAttribute('aria-pressed', String(einst.klang));
$('pause-knopf').addEventListener('click', () => (modus === 'pause' ? weiter() : zeigePause()));
richteVollbildEin($('vollbild'));

const zurSammlung = richteHausknopfEin($('haus'), { speichern: merkeZwischenstand });
beiUnterbrechung(() => zeigePause());

// ============================================================
//  ANZEIGE OBEN
// ============================================================
let hudAlt = '';
function aktualisiereHud() {
  const imSpiel = lauf && modus !== 'menue';
  $('pause-knopf').style.display = imSpiel && modus !== 'ende' ? '' : 'none';
  if (!imSpiel) {
    if (hudAlt !== 'menue') {
      hudAlt = 'menue';
      $('hud-level').innerHTML = 'Ausbrecher';
      $('hud-leben').textContent = '';
      $('hud-leben').style.display = 'none';
      $('hud-punkte').parentElement.style.display = 'none';
      $('hud-effekte').innerHTML = '';
    }
    return;
  }
  const fx = Object.entries(welt.effekte).map(([n, t]) => [n, Math.ceil(t)]);
  if (welt.netz) fx.push(['netz', 0]);
  const neu = JSON.stringify([lauf.levelIdx, lauf.leben, lauf.punkte, fx]);
  if (neu === hudAlt) return;
  hudAlt = neu;
  $('hud-level').innerHTML = `Level ${lauf.levelIdx + 1} <small class="leise">${html(LEVELS[lauf.levelIdx].name)}${lauf.stufe === 4 ? ' · Hardcore' : ''}</small>`;
  $('hud-leben').style.display = lauf.leben > 0 ? '' : 'none';
  $('hud-leben').textContent = lauf.leben <= 5 ? '♥'.repeat(lauf.leben) : `♥ × ${lauf.leben}`;
  $('hud-punkte').parentElement.style.display = '';
  $('hud-punkte').textContent = lauf.punkte;
  $('hud-effekte').innerHTML = fx.map(([n, t]) =>
    `<span class="chip ${EXTRAS[n].gut ? '' : 'schlecht'}">${html(EXTRAS[n].name)}${t ? ` <i>${t}</i>` : ''}</span>`).join('');
}

// ============================================================
//  HAUPTSCHLEIFE
// ============================================================
let zuletzt = performance.now();
let uhr = 0;

function bild(jetzt) {
  const dt = Math.min(1 / 30, (jetzt - zuletzt) / 1000);
  zuletzt = jetzt;
  uhr += dt;

  if (welt) {
    if (modus === 'spiel') {
      if (banner) {
        banner.t -= dt;
        if (banner.t <= 0) banner = null;
        // während des Banners darf man den Balken schon bewegen, der Ball wartet
        schritt(welt, dt, eingabe(), melde);
      } else {
        schritt(welt, dt, eingabe(), melde);
      }
      // Letzter Stein weg: Ball fliegt noch kurz weiter, dann kommt „Geschafft!“
      if (modus === 'spiel' && restSteine(welt) === 0) {
        if (!nachlauf) nachlauf = 0.5;
        else if ((nachlauf -= dt) <= 0) { nachlauf = 0; levelGeschafft(); }
      }
    } else if (modus === 'menue') {
      // Vorführung: der Computer spielt
      const b = welt.baelle[0];
      if (b?.klebt) abschiessen(welt);
      schritt(welt, dt, { ziel: b ? b.x + Math.sin(uhr) * 30 : W / 2, richtung: 0 }, melde);
      if (!welt.baelle.length || restSteine(welt) === 0) welt = erstelleWelt(Math.floor(Math.random() * LEVELS.length), 2);
    }
  }
  zeichne();
  aktualisiereHud();
  requestAnimationFrame(bild);
}

function zeichne() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  zeichneHintergrund(ctx, optik, bw, bh, uhr);
  if (!welt) return;
  const w = welt.wackeln;
  const dx = w ? (Math.random() - 0.5) * 10 * w : 0;
  const dy = w ? (Math.random() - 0.5) * 10 * w : 0;
  const hinweis = hinweisText();

  if (optik === 'dos') {
    dosCtx.setTransform(1, 0, 0, 1, 0, 0);
    dosCtx.clearRect(0, 0, dosPuffer.width, dosPuffer.height);
    dosCtx.setTransform(0.5, 0, 0, 0.5, 8, 8);
    zeichneSzene(dosCtx, welt, optik, uhr);
    if (hinweis) zeichneHinweis(dosCtx, optik, hinweis[0], hinweis[1], hinweis[2]);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(dosPuffer, feld.x - 16 * feld.s + dx, feld.y - 16 * feld.s + dy, (W + 32) * feld.s, (H + 32) * feld.s);
    ctx.imageSmoothingEnabled = true;
  } else {
    ctx.setTransform(dpr * feld.s, 0, 0, dpr * feld.s, dpr * (feld.x + dx), dpr * (feld.y + dy));
    zeichneSzene(ctx, welt, optik, uhr);
    if (hinweis) zeichneHinweis(ctx, optik, hinweis[0], hinweis[1], hinweis[2]);
  }
  if (leiste && modus !== 'menue') {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sch = welt.schlaeger;
    zeichneLeiste(ctx, optik, leiste, leiste.x + sch.x * feld.s, Math.max(64, sch.b * feld.s), zeigerUnten, uhr);
  }
}

function hinweisText() {
  if (modus !== 'spiel') return null;
  if (banner) return [banner.z1, banner.z2, Math.min(1, banner.t * 2)];
  if (welt.baelle.length && welt.baelle.every((b) => b.klebt) && !welt.effekte.kleber) {
    const touch = matchMedia('(pointer: coarse)').matches;
    return [touch ? 'Loslassen zum Abschießen' : 'Klick oder Leertaste', touch ? 'Finger auf die Leiste unten legen und schieben' : 'Maus oder Pfeiltasten bewegen den Balken', 0.55 + 0.45 * Math.abs(Math.sin(uhr * 2.5))];
  }
  return null;
}

// ============================================================
//  LOS GEHT'S
// ============================================================
setzeOptik(optik);
groesse();
zeigeTitel();
requestAnimationFrame(bild);
