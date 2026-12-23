// ============================================================
//  SNAKE – Ablauf, Bedienung, Menüs, Speichern
//
//  Gemeinsames Format (wie alle Module):
//   Start:  ?game=snake&mode=solo&difficulty=1-5&lang=de&player=<profil>&ansicht=kacheln|liste|dos
//           ansicht bestimmt die Start-Optik: Kacheln → Comic, Liste → Edel, DOS → altes Handy
//           difficulty 1–2 → Gemütlich, 3 → Normal, 4–5 → Flott (nur beim allerersten Start)
//   Speicher: spielesammlung.v1.snake
//     highscores                   die besten 10 (Punkte, Name, Tempo-Stufe)
//     sterne                       alle gesammelten Sterne
//     fortschritt.spieler[<id>]    { rekord, spiele, gegessen, bester: { "<art>-<stufe>": punkte } }
//     fortschritt.einstellungen    { art, stufe, klang, knoepfe }
//   Zwischenstand: spielesammlung.v1._laufend.snake
//     daten = { art, stufe, layout, schlange, richtung, futter, bonus, gegessen, punkte, wachsen, schritte }
//
//  Bedienung:
//   Wischen auf dem Feld, Pfeil-Knöpfe, Pfeiltasten/WASD, Gamepad (Steuerkreuz/Stick).
//   ok = losfahren, zurück = Pause.
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeSpielstand, speichereSpielstand, neuerHighscore, ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert } from '../../js/storage.js';
import { erstelleSteuerung } from '../../js/input.js';
import { profil } from '../../js/profile.js';
import { richteVollbildEin } from '../../js/vollbild.js';
import { beiUnterbrechung } from '../../js/unterbrechung.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import { SPALTEN, ZEILEN, RICHTUNGEN, STUFEN, ARTEN, ANZAHL_LABYRINTHE, erstelleSpiel, ladeSpiel, merkeSpiel, schritt, lenke, tempo, sterneFuer } from './regeln.js';
import { OPTIKEN, optikFuerAnsicht, zeichneHintergrund, zeichneSpiel, neueEffekte, aktualisiereEffekte, futter } from './optiken.js';
import * as klang from './klang.js';

const GAME_ID = 'snake';
const start = leseStartParameter();
const spieler = profil(start.player);
const $ = (id) => document.getElementById(id);
const html = (t) => String(t).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const touchGeraet = matchMedia('(pointer: coarse)').matches;

// Name auf dem Handy in der DOS-Ansicht. Steht nur hier – vor einer Veröffentlichung
// ggf. austauschen (Nähe zu echten Marken vermeiden).
const HANDY_NAME = 'Tokia';

// ---------- Spielstand und Einstellungen ----------
const stand = ladeSpielstand(GAME_ID);
stand.fortschritt.spieler ??= {};
const mein = (stand.fortschritt.spieler[spieler.id] ??= { rekord: 0, spiele: 0, gegessen: 0, bester: {} });
mein.bester ??= {};
const einst = {
  art: 'frei',
  stufe: start.difficulty >= 4 ? 3 : start.difficulty >= 3 ? 2 : 1,
  klang: true,
  knoepfe: touchGeraet,
  ...(stand.fortschritt.einstellungen ?? {}),
};
klang.klangAn(einst.klang);

function speichern() {
  stand.fortschritt.einstellungen = { ...einst };
  speichereSpielstand(GAME_ID, stand);
}

// ---------- Zustand ----------
let optik = optikFuerAnsicht(start.ansicht);
let modus = 'menue';   // menue | spiel | pause | aus (Ende-Blinken) | ende
let s = null;          // das laufende Spiel (oder eine Vorführung im Menü)
let wartet = true;     // Schlange steht, bis man lenkt
let akku = 0;          // Zeit seit dem letzten Schritt
let effekte = [];
let ausZeit = 0;       // wie lange das Ende-Blinken noch dauert
let ebeneNeu = null;

// ============================================================
//  LEINWAND UND SKALIERUNG
// ============================================================
const leinwand = $('leinwand');
const ctx = leinwand.getContext('2d');
let dpr = 1, bw = 0, bh = 0;
let flaeche = { x: 0, y: 0, w: 1, h: 1 };

function groesse() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  bw = window.innerWidth;
  bh = window.innerHeight;
  leinwand.width = Math.round(bw * dpr);
  leinwand.height = Math.round(bh * dpr);
  const oben = ($('hud').getBoundingClientRect().bottom || 52) + 10;
  let rechts = 10, unten = 10;
  const steuerFeld = !$('handy').hidden ? $('handy') : !$('pfeile').hidden ? $('pfeile') : null;
  if (steuerFeld) {
    const p = steuerFeld.getBoundingClientRect();
    if (bw >= bh) rechts = Math.max(rechts, bw - p.left + 10);
    else unten = Math.max(unten, bh - p.top + 10);
  }
  flaeche = { x: 10, y: oben, w: Math.max(50, bw - 10 - rechts), h: Math.max(50, bh - oben - unten) };
}
addEventListener('resize', groesse);

// ============================================================
//  EINGABE: Wischen, Pfeil-Knöpfe, Tastatur, Gamepad
// ============================================================
// Wie auf alten Tastenhandys: 2 hoch, 4 links, 6 rechts, 8 runter, 5 los
const steuerung = erstelleSteuerung({ tastenBelegung: {
  Digit2: 'hoch', Numpad2: 'hoch', Digit8: 'runter', Numpad8: 'runter',
  Digit4: 'links', Numpad4: 'links', Digit6: 'rechts', Numpad6: 'rechts', Digit5: 'ok', Numpad5: 'ok',
} });

function lenkeSpieler(richtung) {
  klang.aufwecken();
  if (modus !== 'spiel' || !s) return;
  const angenommen = lenke(s, richtung);
  if (wartet) losfahren();
  return angenommen;
}

// Losfahren: der erste Schritt kommt sofort, so gleitet die Schlange ohne Ruckeln an
function losfahren() {
  wartet = false;
  akku = 1 / tempo(s) - 0.001;
  klang.spiele('start', optik);
}

for (const r of ['hoch', 'runter', 'links', 'rechts']) steuerung.bei(r, () => lenkeSpieler(r));

steuerung.bei('ok', () => {
  klang.aufwecken();
  if (modus === 'spiel' && wartet) { losfahren(); return; }
  if (!$('ebene').hidden) $('ebene').querySelector('[data-standard]')?.click();
});
steuerung.bei('zurueck', () => {
  if (modus === 'spiel') zeigePause();
  else if (modus === 'pause') weiter();
});

// Wischen: ab 22 Pixeln Bewegung zählt es als Richtung, danach kann man gleich weiterwischen
let wisch = null;
leinwand.addEventListener('pointerdown', (e) => {
  klang.aufwecken();
  wisch = { id: e.pointerId, x: e.clientX, y: e.clientY };
  leinwand.setPointerCapture?.(e.pointerId);
});
leinwand.addEventListener('pointermove', (e) => {
  if (!wisch || e.pointerId !== wisch.id) return;
  const dx = e.clientX - wisch.x, dy = e.clientY - wisch.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
  lenkeSpieler(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'rechts' : 'links') : (dy > 0 ? 'runter' : 'hoch'));
  wisch.x = e.clientX;
  wisch.y = e.clientY;
});
const wischEnde = () => { wisch = null; };
leinwand.addEventListener('pointerup', wischEnde);
leinwand.addEventListener('pointercancel', wischEnde);

for (const k of document.querySelectorAll('#pfeile [data-aktion], #handy [data-aktion]')) {
  const a = k.dataset.aktion;
  k.addEventListener('pointerdown', (e) => { e.preventDefault(); k.classList.add('aktiv'); steuerung.druecke(a); });
  const los = () => { k.classList.remove('aktiv'); steuerung.loslassen(a); };
  k.addEventListener('pointerup', los);
  k.addEventListener('pointercancel', los);
  k.addEventListener('pointerleave', los);
}

// ============================================================
//  SPIELABLAUF
// ============================================================
function neuesSpiel() {
  loescheZwischenstand(GAME_ID);
  s = erstelleSpiel({ art: einst.art, stufe: einst.stufe, layout: Math.floor(Math.random() * ANZAHL_LABYRINTHE) });
  los();
}

function los() {
  modus = 'spiel';
  wartet = true;
  akku = 0;
  effekte = [];
  versteckeEbene();
  merkeZwischenstand();
}

function verarbeite(ereignisse) {
  for (const e of ereignisse) {
    if (e.art === 'fressen' || e.art === 'bonus') {
      klang.spiele(e.art, optik);
      effekte.push(...neueEffekte(optik, e));
    } else if (e.art === 'bonusDa') klang.spiele('bonusDa', optik);
    else if (e.art === 'ende') {
      klang.spiele('ende', optik);
      modus = 'aus';
      ausZeit = e.grund === 'voll' ? 0.6 : 1.4;
      loescheZwischenstand(GAME_ID);
    }
  }
}

function spielEnde() {
  modus = 'ende';
  const punkte = s.punkte;
  const sterne = sterneFuer(s.gegessen);
  const neuerRekord = punkte > (mein.rekord ?? 0);
  if (neuerRekord) mein.rekord = punkte;
  const schluessel = `${s.art}-${s.stufe}`;
  mein.bester[schluessel] = Math.max(mein.bester[schluessel] ?? 0, punkte);
  mein.spiele = (mein.spiele ?? 0) + 1;
  mein.gegessen = (mein.gegessen ?? 0) + s.gegessen;
  stand.sterne += sterne;
  if (punkte > 0) {
    stand.highscores = neuerHighscore(GAME_ID, { punkte, name: spieler.name, modus: 'solo', schwierigkeit: s.stufe }).highscores;
  }
  speichern();
  if (neuerRekord && punkte > 0) klang.spiele('rekord', optik);
  const titel = s.ende === 'voll' ? 'Alles voll – geschafft!'
    : { comic: 'Hoppla!', edel: 'Oh, das war knapp', dos: 'Game over' }[optik];
  const grund = s.ende === 'wand' ? 'Gegen die Wand gefahren.' : s.ende === 'selbst' ? 'In den eigenen Schwanz gebissen.' : 'Die Schlange füllt das ganze Feld!';
  zeigeEbene(() => `
    <div class="karte">
      <h2>${titel}</h2>
      <p>${grund}</p>
      <div class="ergebnis-sterne">${sterneHtml(sterne)}</div>
      <div class="zahlen">
        <div><b>${punkte}</b><span>Punkte</span></div>
        <div><b>${s.schlange.length}</b><span>Länge</span></div>
        <div><b>${mein.rekord}</b><span>${neuerRekord ? 'Neuer Rekord!' : 'Dein Rekord'}</span></div>
      </div>
      <p class="tipp">${sterne < 3 ? `Für ${sterne + 1} Stern${sterne ? 'e' : ''}: ${[10, 25, 45][sterne]} mal fressen.` : 'Super – alle 3 Sterne!'}</p>
      ${rekordListe(punkte)}
      <div class="reihe">
        <button class="gross haupt" data-aktion="nochmal" data-standard>Nochmal</button>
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
      <p>${html(ARTEN[s.art].name)} · ${html(STUFEN[s.stufe].name)} · ${s.punkte} Punkte · Länge ${s.schlange.length}</p>
      <div class="reihe">
        <button class="gross haupt" data-aktion="weiter" data-standard>▶ Weiter</button>
      </div>
      <div class="reihe">
        <button class="gross klein" data-aktion="neustart">Neu starten</button>
        <button class="gross klein" data-aktion="anleitung" data-zurueck="pause">So geht's</button>
        <button class="gross klein" data-aktion="titel">Menü</button>
      </div>
    </div>`);
}

function weiter() {
  if (modus !== 'pause') return;
  modus = 'spiel';
  wartet = true;   // nach der Pause wartet die Schlange, bis man lenkt
  versteckeEbene();
}

// ---------- Zwischenstand ----------
function merkeZwischenstand() {
  if (!s || !['spiel', 'pause'].includes(modus) || s.ende) return;
  speichereZwischenstand(GAME_ID, merkeSpiel(s), spieler.id);
}

// ============================================================
//  MENÜS
// ============================================================
function zeigeEbene(baue) {
  ebeneNeu = () => {
    $('ebene').innerHTML = baue();
    $('ebene').querySelectorAll('canvas[data-futter]').forEach(maleFutterBild);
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
  let gezeigt = false;
  return `<ol class="rekorde">${liste.map((h, i) => {
    const neu = !gezeigt && h.punkte === markiert && h.datum === new Date().toISOString().slice(0, 10);
    if (neu) gezeigt = true;
    return `<li class="${neu ? 'neu' : ''}"><span>${i + 1}. ${html(h.name || 'Gast')} <small class="leise">${STUFEN[h.schwierigkeit]?.name ?? ''}</small></span><b>${h.punkte}</b></li>`;
  }).join('')}</ol>`;
}

const TITEL = {
  comic: ['Snake', 'Die Party-Luftschlange'],
  edel: ['Snake', 'Im Dschungel'],
  dos: ['SNAKE', 'Klassik-Handy · 1999'],
};

function zeigeTitel() {
  modus = 'menue';
  vorfuehrung();
  const offen = ladeZwischenstand(GAME_ID);
  const fortsetzen = offen?.player === spieler.id && ARTEN[offen.daten.art] ? offen : null;
  const [titel, untertitel] = TITEL[optik];
  const bester = mein.bester[`${einst.art}-${einst.stufe}`] ?? 0;
  zeigeEbene(() => `
    <div class="karte">
      <h1>${titel}</h1>
      <p class="untertitel">${untertitel} · ${html(spieler.name)}</p>
      ${fortsetzen ? `<div class="reihe"><button class="gross haupt" data-aktion="fortsetzen" data-standard>▶ Weiterspielen
        <small>${fortsetzen.daten.punkte} Punkte · gemerkt ${wannGespeichert(fortsetzen.gespeichert)}</small></button></div>` : ''}
      <div class="wahl"><span class="wahl-titel">Spielfeld</span>
        <div class="segment">${Object.entries(ARTEN).map(([id, a]) => `
          <button data-aktion="art" data-wert="${id}" aria-pressed="${id === einst.art}">${a.name}</button>`).join('')}</div>
      </div>
      <p class="erklaerung" id="art-text">${html(ARTEN[einst.art].text)}</p>
      <div class="wahl"><span class="wahl-titel">Tempo</span>
        <div class="segment">${Object.entries(STUFEN).map(([n, st]) => `
          <button data-aktion="stufe" data-wert="${n}" aria-pressed="${Number(n) === einst.stufe}">${st.name}</button>`).join('')}</div>
      </div>
      <div class="reihe">
        <button class="gross ${fortsetzen ? '' : 'haupt'}" data-aktion="los" ${fortsetzen ? '' : 'data-standard'}>${fortsetzen ? 'Neues Spiel' : 'Los geht\'s!'}
          ${bester ? `<small>Dein Bestes hier: ${bester}</small>` : ''}</button>
      </div>
      <div class="reihe">
        <button class="gross klein" data-aktion="anleitung" data-zurueck="titel">So geht's</button>
        <button class="gross klein" data-aktion="rekorde">Rekorde</button>
        <button class="gross klein" data-aktion="knoepfe">${optik === 'dos' ? 'Handy-Tasten' : 'Pfeil-Knöpfe'}: ${einst.knoepfe ? 'an' : 'aus'}</button>
        <button class="gross klein" data-aktion="mantel">⌂ Zur Sammlung</button>
      </div>
    </div>`);
}

function zeigeAnleitung(zurueck) {
  const bilder = optik === 'dos' ? '' : `
    <div class="bilder">${[0, 1, 2, 3, 4].map((n) => `<canvas data-futter="${n}" width="88" height="88"></canvas>`).join('')}
      <span class="trenner"></span>${[0, 1, 2].map((n) => `<canvas data-futter="${n}" data-bonus="1" width="88" height="88"></canvas>`).join('')}</div>`;
  const futterName = { comic: 'Party-Sachen', edel: 'Früchte', dos: 'Futter-Punkte' }[optik];
  const bonusName = { comic: 'Torte, Discokugel oder Krone', edel: 'goldene Früchte', dos: 'Käfer' }[optik];
  zeigeEbene(() => `
    <div class="karte">
      <h2>So geht's</h2>
      ${bilder}
      <ul class="anleitung">
        <li><b>Lenken:</b> auf dem Feld wischen, ${optik === 'dos' ? `am ${HANDY_NAME}-Handy 2 = hoch, 4 = links, 6 = rechts, 8 = runter (5 = los, C = Pause)` : 'Pfeil-Knöpfe'}, Pfeiltasten oder Gamepad.</li>
        <li><b>Fressen:</b> Sammle ${futterName}. Jedes Mal wird die Schlange länger.</li>
        <li><b>Bonus:</b> Nach jedem 5. Futter kommen ${bonusName}. Sie bleiben nur kurz – je schneller, desto mehr Punkte.</li>
        <li><b>Aufpassen:</b> Nicht in den eigenen Schwanz beißen! Bei „Mit Rand“ und „Labyrinth“ auch nicht gegen die Wand.</li>
        <li><b>Sterne:</b> 10 mal fressen = 1 Stern, 25 = 2 Sterne, 45 = 3 Sterne.</li>
      </ul>
      <div class="reihe"><button class="gross haupt" data-aktion="${zurueck === 'pause' ? 'pause-zurueck' : 'titel'}" data-standard>Zurück</button></div>
    </div>`);
}

function zeigeRekorde() {
  const zeilen = Object.entries(ARTEN).map(([id, a]) => `<li><span>${html(a.name)}</span><b>${
    Object.keys(STUFEN).map((n) => mein.bester[`${id}-${n}`] ?? '–').join(' · ')}</b></li>`).join('');
  zeigeEbene(() => `
    <div class="karte">
      <h2>Rekorde</h2>
      ${rekordListe() || '<p>Noch keine Rekorde – spiel los!</p>'}
      <p>Dein Bestes je Spielfeld (${Object.values(STUFEN).map((st) => st.name).join(' · ')}):</p>
      <ol class="rekorde">${zeilen}</ol>
      <p>${mein.spiele ?? 0} Spiele · ${mein.gegessen ?? 0} mal gefressen · ${stand.sterne} Sterne gesammelt</p>
      <div class="reihe"><button class="gross haupt" data-aktion="titel" data-standard>Zurück</button></div>
    </div>`);
}

function maleFutterBild(c) {
  const g = c.getContext('2d');
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, 44, 44);
  futter(g, optik, Number(c.dataset.futter), 22, 22, c.dataset.bonus ? 14 : 17, 0, !!c.dataset.bonus);
}

$('ebene').addEventListener('click', (e) => {
  const knopf = e.target.closest('button');
  if (!knopf || knopf.disabled) return;
  klang.aufwecken();
  const a = knopf.dataset.aktion;
  if (a === 'los' || a === 'nochmal') neuesSpiel();
  else if (a === 'fortsetzen') {
    const z = ladeZwischenstand(GAME_ID);
    if (z?.player === spieler.id) { s = ladeSpiel(z.daten); los(); } else zeigeTitel();
  } else if (a === 'art' || a === 'stufe') {
    if (a === 'art') einst.art = knopf.dataset.wert; else einst.stufe = Number(knopf.dataset.wert);
    speichern();
    zeigeTitel();
  } else if (a === 'knoepfe') {
    einst.knoepfe = !einst.knoepfe;
    speichern();
    zeigePfeile();
    zeigeTitel();
  } else if (a === 'weiter') weiter();
  else if (a === 'neustart') { s = erstelleSpiel({ art: s.art, stufe: s.stufe, layout: s.layout }); loescheZwischenstand(GAME_ID); los(); }
  else if (a === 'anleitung') zeigeAnleitung(knopf.dataset.zurueck);
  else if (a === 'pause-zurueck') { modus = 'spiel'; zeigePause(); }
  else if (a === 'rekorde') zeigeRekorde();
  else if (a === 'titel') { if (modus === 'pause') merkeZwischenstand(); zeigeTitel(); }
  else if (a === 'mantel') zurSammlung();
});

// ---------- Vorführung im Menü: die Schlange fährt allein herum ----------
function vorfuehrung() {
  s = erstelleSpiel({ art: 'frei', stufe: 1 });
  wartet = false;
  effekte = [];
}

function vorfuehrLenken() {
  // fährt zum Futter und weicht dem eigenen Körper aus
  const k = s.schlange[0];
  const ziel = s.futter ?? k;
  const frei = (r) => {
    const [dx, dy] = RICHTUNGEN[r];
    const x = (k.x + dx + SPALTEN) % SPALTEN, y = (k.y + dy + ZEILEN) % ZEILEN;
    return !s.schlange.slice(0, -1).some((t) => t.x === x && t.y === y);
  };
  const wunsch = Math.abs(ziel.x - k.x) > Math.abs(ziel.y - k.y)
    ? (ziel.x > k.x ? 'rechts' : 'links') : (ziel.y > k.y ? 'runter' : 'hoch');
  if (frei(wunsch) && lenke(s, wunsch)) return;
  if (frei(s.richtung)) return;
  ['hoch', 'runter', 'links', 'rechts'].some((r) => frei(r) && lenke(s, r));
}

// ---------- Optik, Ton, Vollbild, Pfeile ----------
function setzeOptik(neu) {
  optik = OPTIKEN[neu] ? neu : 'comic';
  document.body.classList.remove('optik-comic', 'optik-edel', 'optik-dos');
  document.body.classList.add(`optik-${optik}`);
  document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === optik)));
  effekte = [];
  hudAlt = '';
  zeigePfeile();
  if (modus === 'menue') zeigeTitel(); else ebeneNeu?.();
}
document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => setzeOptik(b.dataset.optik)));

// Pfeil-Knöpfe – in der DOS-Ansicht stattdessen das Tastenhandy
function zeigePfeile() {
  $('pfeile').hidden = !einst.knoepfe || optik === 'dos';
  $('handy').hidden = !einst.knoepfe || optik !== 'dos';
  groesse();
}
$('handy-marke').textContent = HANDY_NAME;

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
//  ANZEIGE OBEN UND HINWEIS
// ============================================================
let hudAlt = '';
function aktualisiereHud() {
  const imSpiel = s && modus !== 'menue';
  const neu = imSpiel ? `${modus}|${s.punkte}|${s.schlange.length}|${wartet}` : 'menue';
  if (neu === hudAlt) return;
  hudAlt = neu;
  $('pause-knopf').style.display = imSpiel && (modus === 'spiel' || modus === 'pause') ? '' : 'none';
  $('hud-punkte-feld').style.display = imSpiel ? '' : 'none';
  $('hud-laenge-feld').style.display = imSpiel ? '' : 'none';
  $('hud-titel').style.display = imSpiel ? 'none' : '';
  if (imSpiel) {
    $('hud-punkte').textContent = s.punkte;
    $('hud-laenge').textContent = s.schlange.length;
  }
  $('handy-zeile1').textContent = !imSpiel ? 'Snake' : modus === 'pause' ? 'Pause' : modus === 'spiel' && wartet ? 'Taste 5' : `Länge ${s.schlange.length}`;
  $('handy-zeile2').textContent = String(imSpiel ? s.punkte : mein.rekord ?? 0).padStart(4, '0');
  const hinweis = $('hinweis');
  if (modus === 'spiel' && wartet) {
    const wie = optik === 'dos' && einst.knoepfe ? 'Drück 2, 4, 6 oder 8 am Handy' : touchGeraet ? 'Wisch in eine Richtung' : 'Drück eine Pfeiltaste';
    hinweis.innerHTML = `${wie}, dann geht's los!
      <small>${html(ARTEN[s.art].name)} · ${html(STUFEN[s.stufe].name)}</small>`;
    hinweis.hidden = false;
  } else hinweis.hidden = true;
}

// ============================================================
//  HAUPTSCHLEIFE
// ============================================================
let zuletzt = performance.now();
let uhr = 0;

function bild(jetzt) {
  const dt = Math.min(1 / 20, (jetzt - zuletzt) / 1000);
  zuletzt = jetzt;
  uhr += dt;

  if (s && ((modus === 'spiel' && !wartet) || modus === 'menue')) {
    akku += dt;
    const dauer = 1 / tempo(s);
    while (akku >= dauer && (modus === 'spiel' || modus === 'menue')) {
      akku -= dauer;
      if (modus === 'menue') {
        vorfuehrLenken();
        schritt(s);
        if (s.ende || s.schlange.length > 40) vorfuehrung();
      } else verarbeite(schritt(s));
    }
  }
  if (modus === 'aus') {
    ausZeit -= dt;
    if (ausZeit <= 0) spielEnde();
  }
  effekte = aktualisiereEffekte(effekte, dt);
  zeichne();
  aktualisiereHud();
  requestAnimationFrame(bild);
}

function zeichne() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  zeichneHintergrund(ctx, optik, bw, bh);
  if (!s) return;
  const t = modus === 'spiel' || modus === 'menue' ? Math.min(1, akku * tempo(s)) : 1;
  zeichneSpiel(ctx, optik, s, { dpr, flaeche, t, uhr, effekte, wartet: modus === 'spiel' && wartet });
}

// ============================================================
//  LOS GEHT'S
// ============================================================
setzeOptik(optik);
zeigePfeile();
zeigeTitel();
requestAnimationFrame(bild);
