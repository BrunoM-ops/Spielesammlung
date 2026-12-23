// ============================================================
//  MINENSUCHER – Ablauf, Bedienung, Menüs, Speichern
//
//  Gemeinsames Format (wie alle Module):
//   Start:  ?game=minensucher&mode=solo&difficulty=1-5&lang=de&player=<profil>&ansicht=kacheln|liste|dos
//           ansicht bestimmt die Start-Optik: Kacheln → Comic, Liste → Edel, DOS → DOS
//           difficulty 1 → Klein, 2 → Mittel, 3 → Groß, 4–5 → Profi (nur beim allerersten Start)
//   Speicher: spielesammlung.v1.minensucher
//     highscores                   die besten 10 (Punkte, Name, Feldgröße)
//     sterne                       alle gesammelten Sterne
//     fortschritt.spieler[<id>]    { rekord, spiele, gewonnen, bestzeit: { "<art>-<stufe>": sekunden } }
//     fortschritt.einstellungen    { art, stufe, klang }
//   Zwischenstand: spielesammlung.v1._laufend.minensucher
//     daten = { art, stufe, mine, offen, fahne, knall, herzen, zeit, tipps, treffer }
//             (mine/offen/fahne/knall: je ein Text aus 0 und 1, ein Zeichen pro Feld)
//
//  Bedienung:
//   Antippen = graben (oder Fahne, je nach Werkzeug), lange drücken = immer Fahne.
//   Fertige Zahl antippen = alle übrigen Felder ringsum öffnen.
//   Tastatur/Gamepad: Pfeile = Feld wählen, ok = Werkzeug benutzen, extra = Fahne,
//   wechseln = Werkzeug wechseln, zurück = Pause. Maus: rechte Taste = Fahne.
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeSpielstand, speichereSpielstand, neuerHighscore, ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert } from '../../js/storage.js';
import { erstelleSteuerung } from '../../js/input.js';
import { profil } from '../../js/profile.js';
import { richteVollbildEin } from '../../js/vollbild.js';
import { beiUnterbrechung } from '../../js/unterbrechung.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import { STUFEN, ARTEN, erstelleSpiel, ladeSpiel, merkeSpiel, oeffne, setzeFahne, hilfe, istZu, minenUebrig, sterneFuer, punkteFuer } from './regeln.js';
import { OPTIKEN, optikFuerAnsicht, zeichneFeld, neueTeilchen, bewegeTeilchen, zeichneTeilchen } from './optiken.js';
import * as klang from './klang.js';

const GAME_ID = 'minensucher';
const start = leseStartParameter();
const spieler = profil(start.player);
const $ = (id) => document.getElementById(id);
const html = (t) => String(t).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const zeitText = (sek) => `${Math.floor(sek / 60)}:${String(Math.floor(sek % 60)).padStart(2, '0')}`;

// ---------- Spielstand und Einstellungen ----------
const stand = ladeSpielstand(GAME_ID);
stand.fortschritt.spieler ??= {};
const mein = (stand.fortschritt.spieler[spieler.id] ??= { rekord: 0, spiele: 0, gewonnen: 0, bestzeit: {} });
mein.bestzeit ??= {};
const einst = {
  art: 'ruhig',
  stufe: Math.min(4, start.difficulty),
  klang: true,
  ...(stand.fortschritt.einstellungen ?? {}),
};
klang.klangAn(einst.klang);

function speichern() {
  stand.fortschritt.einstellungen = { ...einst };
  speichereSpielstand(GAME_ID, stand);
}

// ---------- Zustand ----------
let optik = optikFuerAnsicht(start.ansicht);
let modus = 'menue';   // menue | spiel | pause | aus (kurz das Feld zeigen) | ende | ansehen
let s = null;          // das laufende Spiel (oder ein Beispielfeld im Menü)
let werkzeug = 'graben';
let tipp = null;       // gezeigte Hilfe
let zeiger = null;     // Feld-Auswahl mit Tastatur/Gamepad: { sp, ze }
let gedrueckt = null;  // Feld unter dem Finger
let ausZeit = 0;
let uhr = 0;
let anim = neueBewegungen();
let bewegtBis = 0;     // bis dahin läuft noch eine Bewegung
let teilchen = [];
let wackeln = 0;
let ebeneNeu = null;
let neuZeichnen = true; // spart Akku: gemalt wird nur, wenn sich etwas ändert

function neueBewegungen() { return { auf: new Map(), fahne: new Map() }; }

// ============================================================
//  LEINWAND UND SKALIERUNG
// ============================================================
const leinwand = $('leinwand');
const ctx = leinwand.getContext('2d');
const grund = document.createElement('canvas'); // Hintergrund, nur einmal gemalt
let dpr = 1, bw = 0, bh = 0;
let sicht = null;

function groesse() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  bw = window.innerWidth;
  bh = window.innerHeight;
  leinwand.width = grund.width = Math.round(bw * dpr);
  leinwand.height = grund.height = Math.round(bh * dpr);
  const g = grund.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  OPTIKEN[optik].hintergrund(g, bw, bh);
  berechneSicht();
}

// Hochkant wird das Feld gedreht, damit die Kästchen groß bleiben
function berechneSicht() {
  neuZeichnen = true;
  if (!s) return;
  const quer = bw >= bh;
  const oben = ($('hud').getBoundingClientRect().bottom || 52) + 24;
  const w = $('werkzeuge').getBoundingClientRect();
  const rechts = quer ? bw - w.left + 24 : 24;
  const unten = quer ? 24 : bh - w.top + 24;
  const spalten = quer ? s.b : s.h, zeilen = quer ? s.h : s.b;
  const platzB = bw - 24 - rechts, platzH = bh - oben - unten;
  const z = Math.max(12, Math.floor(Math.min(platzB / spalten, platzH / zeilen, 96)));
  sicht = {
    z, spalten, zeilen,
    x: Math.round(24 + (platzB - z * spalten) / 2),
    y: Math.round(oben + (platzH - z * zeilen) / 2),
    index: (sp, ze) => (quer ? ze * s.b + sp : sp * s.b + ze),
    ort: (i) => (quer ? { sp: i % s.b, ze: Math.floor(i / s.b) } : { sp: Math.floor(i / s.b), ze: i % s.b }),
  };
  if (zeiger) zeiger = { sp: Math.min(zeiger.sp, spalten - 1), ze: Math.min(zeiger.ze, zeilen - 1) };
}
addEventListener('resize', groesse);

function feldBei(px, py) {
  const sp = Math.floor((px - sicht.x) / sicht.z), ze = Math.floor((py - sicht.y) / sicht.z);
  return sp >= 0 && ze >= 0 && sp < sicht.spalten && ze < sicht.zeilen ? sicht.index(sp, ze) : null;
}

function mitte(i) {
  const { sp, ze } = sicht.ort(i);
  return { x: sicht.x + (sp + 0.5) * sicht.z, y: sicht.y + (ze + 0.5) * sicht.z };
}

// ============================================================
//  SPIELZÜGE
// ============================================================
function benutze(i, was = werkzeug) {
  if (modus !== 'spiel' || i == null) return;
  tipp = null;
  // Vor dem ersten Graben gibt es noch keine Minen, also auch keine Fahnen
  const fahne = was === 'fahne' && s.mine && !s.offen[i];
  if (!fahne && s.fahne[i]) { hinweis('Hier steht eine Fahne. Nimm sie erst weg.', 2); return; }
  verarbeite(fahne ? setzeFahne(s, i) : oeffne(s, i), i);
}

function verarbeite(ereignisse, von) {
  neuZeichnen = true;
  for (const e of ereignisse) {
    if (e.art === 'auf') {
      klang.spiele(e.felder.length > 5 ? 'vieleAuf' : 'auf', optik);
      const a = sicht.ort(von);
      for (const i of e.felder) { // wie eine Welle vom Finger aus
        const o = sicht.ort(i);
        const beginn = uhr + Math.hypot(o.sp - a.sp, o.ze - a.ze) * 0.028;
        anim.auf.set(i, beginn);
        bewegtBis = Math.max(bewegtBis, beginn + 0.25);
      }
    } else if (e.art === 'fahne') {
      klang.spiele(e.an ? 'fahne' : 'fahneWeg', optik);
      anim.fahne.set(e.i, uhr);
      bewegtBis = Math.max(bewegtBis, uhr + 0.25);
    } else if (e.art === 'knall') {
      klang.spiele('knall', optik);
      wackeln = 0.4;
      const m = mitte(e.i);
      teilchen.push(...neueTeilchen(optik, 'knall', m.x, m.y, sicht.z));
      if (!s.ende) hinweis(`Bumm! Noch ${s.herzen} ${s.herzen === 1 ? 'Herz' : 'Herzen'}.`, 2.5);
    } else if (e.art === 'ende') {
      modus = 'aus';
      gedrueckt = null;
      hinweis('');
      loescheZwischenstand(GAME_ID);
      ausZeit = 1.8;
      if (e.wie === 'gewonnen') {
        klang.spiele('sieg', optik);
        teilchen.push(...neueTeilchen(optik, 'sieg', 0, -10, sicht.z, bw));
      }
    }
  }
  if (ereignisse.length) merkeZwischenstand();
}

function zeigeTipp() {
  if (modus !== 'spiel') return;
  klang.aufwecken();
  if (!s.mine) { hinweis('Fang einfach irgendwo an. Beim ersten Mal ist nie eine Mine da.', 4); return; }
  if (tipp) return; // derselbe Tipp steht noch da
  tipp = hilfe(s);
  if (!tipp) return;
  s.tipps++;
  klang.spiele('tipp', optik);
  // Text dorthin, wo er die markierten Felder nicht verdeckt
  const ys = [...tipp.zahlen, ...tipp.sicher, ...tipp.minen, ...tipp.falsch].map((i) => mitte(i).y);
  const schnitt = ys.reduce((a, y) => a + y, 0) / ys.length;
  hinweis(tipp.text, 0, schnitt > sicht.y + sicht.z * sicht.zeilen / 2 ? 'oben' : 'unten');
  neuZeichnen = true;
  merkeZwischenstand();
}

function setzeWerkzeug(neu) {
  werkzeug = neu;
  document.querySelectorAll('[data-werkzeug]').forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.werkzeug === neu)));
}
document.querySelectorAll('[data-werkzeug]').forEach((k) => k.addEventListener('click', () => setzeWerkzeug(k.dataset.werkzeug)));
$('tipp-knopf').addEventListener('click', zeigeTipp);

// ---------- Hinweis-Zettel ----------
let hinweisWeg = 0; // Uhrzeit, wann er verschwindet (0 = bleibt)
function hinweis(text, sekunden = 0, ort = 'unten') {
  const el = $('hinweis');
  el.hidden = !text;
  el.textContent = text;
  el.className = `hinweis ${ort}`;
  hinweisWeg = text && sekunden ? uhr + sekunden : 0;
}

// ============================================================
//  EINGABE: Finger/Maus, Tastatur, Gamepad
// ============================================================
const steuerung = erstelleSteuerung();
const RICHTUNG = { hoch: [0, -1], runter: [0, 1], links: [-1, 0], rechts: [1, 0] };

function bewegeZeiger(r) {
  if (modus !== 'spiel') return;
  neuZeichnen = true;
  if (!zeiger) { zeiger = { sp: Math.floor(sicht.spalten / 2), ze: Math.floor(sicht.zeilen / 2) }; return; }
  const [dx, dy] = RICHTUNG[r];
  zeiger = {
    sp: Math.min(sicht.spalten - 1, Math.max(0, zeiger.sp + dx)),
    ze: Math.min(sicht.zeilen - 1, Math.max(0, zeiger.ze + dy)),
  };
}

let wiederholAb = 0; // Richtung gehalten: Zeiger läuft weiter
for (const r of Object.keys(RICHTUNG)) steuerung.bei(r, () => { bewegeZeiger(r); wiederholAb = uhr + 0.35; });

steuerung.bei('ok', () => {
  klang.aufwecken();
  if (modus === 'spiel') {
    if (zeiger) benutze(sicht.index(zeiger.sp, zeiger.ze)); else bewegeZeiger('hoch');
  } else if (modus === 'ansehen') zeigeErgebnis();
  else if (!$('ebene').hidden) $('ebene').querySelector('[data-standard]')?.click();
});
steuerung.bei('extra', () => { if (zeiger) benutze(sicht.index(zeiger.sp, zeiger.ze), 'fahne'); });
steuerung.bei('wechseln', () => { if (modus === 'spiel') setzeWerkzeug(werkzeug === 'graben' ? 'fahne' : 'graben'); });
steuerung.bei('zurueck', () => {
  if (modus === 'spiel') zeigePause();
  else if (modus === 'pause') weiter();
  else if (modus === 'ansehen') zeigeErgebnis();
});

const LANGE = 0.36; // Sekunden bis „lange gedrückt“
let finger = null;
function fingerWeg() { finger = null; gedrueckt = null; neuZeichnen = true; }

leinwand.addEventListener('pointerdown', (e) => {
  klang.aufwecken();
  if (modus === 'ansehen') { zeigeErgebnis(); return; }
  if (modus !== 'spiel' || finger) return;
  zeiger = null;
  neuZeichnen = true;
  const i = feldBei(e.clientX, e.clientY);
  if (i == null) return;
  if (e.button === 2) { benutze(i, 'fahne'); return; }
  finger = { id: e.pointerId, x: e.clientX, y: e.clientY, i, seit: uhr };
  gedrueckt = werkzeug === 'graben' && istZu(s, i) && !s.fahne[i] ? i : null;
  leinwand.setPointerCapture?.(e.pointerId);
});
leinwand.addEventListener('pointermove', (e) => {
  if (finger?.id === e.pointerId && Math.hypot(e.clientX - finger.x, e.clientY - finger.y) > Math.max(16, sicht.z * 0.5)) fingerWeg();
});
leinwand.addEventListener('pointerup', (e) => {
  if (finger?.id !== e.pointerId) return;
  const { i } = finger;
  fingerWeg();
  benutze(i);
});
leinwand.addEventListener('pointercancel', fingerWeg);
addEventListener('contextmenu', (e) => e.preventDefault());

// ============================================================
//  SPIELABLAUF
// ============================================================
function los(neu) {
  s = neu;
  modus = 'spiel';
  setzeWerkzeug('graben');
  tipp = null;
  zeiger = null;
  finger = null;
  gedrueckt = null;
  anim = neueBewegungen();
  teilchen = [];
  versteckeEbene();
  berechneSicht();
  hinweis(s.mine ? '' : 'Tipp auf irgendein Feld. Das erste ist immer sicher.');
}

const neuesSpiel = () => los(erstelleSpiel({ art: einst.art, stufe: einst.stufe }));

let ergebnis = null;
function spielEnde() {
  const gewonnen = s.ende === 'gewonnen';
  const punkte = punkteFuer(s), sterne = sterneFuer(s);
  const neuerRekord = punkte > (mein.rekord ?? 0);
  if (neuerRekord) mein.rekord = punkte;
  mein.spiele = (mein.spiele ?? 0) + 1;
  let neueBestzeit = false;
  if (gewonnen) {
    mein.gewonnen = (mein.gewonnen ?? 0) + 1;
    const k = `${s.art}-${s.stufe}`;
    const zeit = Math.floor(s.zeit);
    neueBestzeit = !s.tipps && zeit < (mein.bestzeit[k] ?? Infinity); // Bestzeit zählt nur ohne Tipps
    if (neueBestzeit) mein.bestzeit[k] = zeit;
    stand.highscores = neuerHighscore(GAME_ID, { punkte, name: spieler.name, modus: 'solo', schwierigkeit: s.stufe }).highscores;
    stand.sterne += sterne;
  }
  speichern();
  ergebnis = { gewonnen, punkte, sterne, neuerRekord, neueBestzeit };
  zeigeErgebnis();
}

function zeigeErgebnis() {
  modus = 'ende';
  hinweis('');
  const { gewonnen, punkte, sterne, neuerRekord, neueBestzeit } = ergebnis;
  const titel = gewonnen
    ? { comic: 'Geschafft!', edel: 'Freie Fahrt', dos: 'Alles klar!' }[optik]
    : { comic: 'Bumm!', edel: 'Auf Grund gelaufen', dos: 'Game over' }[optik];
  const richtig = s.fahne.filter((f, i) => f && s.mine[i]).length;
  const text = gewonnen
    ? { comic: 'Aus allen Minen sind Blumen geworden.', edel: 'Alle Minen sind geborgen, die Karte ist fertig.', dos: 'Alle Minen entschärft.' }[optik]
    : `${richtig} von ${s.minen} Minen hattest du schon richtig markiert.`;
  const hilfen = [s.treffer && `${s.treffer} ${s.treffer === 1 ? 'Mine' : 'Minen'} erwischt`, s.tipps && `${s.tipps} ${s.tipps === 1 ? 'Tipp' : 'Tipps'} benutzt`].filter(Boolean).join(', ');
  zeigeEbene(() => `
    <div class="karte">
      <h2>${titel}</h2>
      <p>${text}</p>
      ${gewonnen ? `<div class="ergebnis-sterne">${sterneHtml(sterne)}</div>` : ''}
      <div class="zahlen">
        ${gewonnen ? `<div><b>${punkte}</b><span>${neuerRekord ? 'Neuer Rekord!' : 'Punkte'}</span></div>` : ''}
        <div><b>${zeitText(s.zeit)}</b><span>${neueBestzeit ? 'Neue Bestzeit!' : 'Zeit'}</span></div>
      </div>
      <p>${gewonnen ? (hilfen ? `${hilfen}. Ohne Mine und ohne Tipp gibt es 3 Sterne.` : 'Ohne Mine und ohne Tipp: alle 3 Sterne!')
        : 'Raten ist nie nötig. Wenn du nicht weiterweißt, hilft der Tipp-Knopf.'}</p>
      <div class="reihe">
        <button class="gross haupt" data-aktion="los" data-standard>Nochmal</button>
      </div>
      <div class="reihe">
        <button class="gross klein" data-aktion="ansehen">Feld ansehen</button>
        <button class="gross klein" data-aktion="titel">Menü</button>
      </div>
    </div>`);
}

function zeigePause() {
  if (modus !== 'spiel') return;
  modus = 'pause';
  fingerWeg();
  merkeZwischenstand();
  zeigeEbene(() => `
    <div class="karte">
      <h2>Pause</h2>
      <p>${html(ARTEN[s.art].name)} · ${html(STUFEN[s.stufe].name)} · ${zeitText(s.zeit)}</p>
      <div class="reihe">
        <button class="gross haupt" data-aktion="weiter" data-standard>▶ Weiter</button>
      </div>
      <div class="reihe">
        <button class="gross klein" data-aktion="neustart">Neues Feld</button>
        <button class="gross klein" data-aktion="anleitung" data-zurueck="pause">So geht's</button>
        <button class="gross klein" data-aktion="titel">Menü</button>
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
  if (!s?.mine || !['spiel', 'pause'].includes(modus) || s.ende) return;
  speichereZwischenstand(GAME_ID, merkeSpiel(s), spieler.id);
}

// ============================================================
//  MENÜS
// ============================================================
function zeigeEbene(baue) {
  ebeneNeu = () => { $('ebene').innerHTML = baue(); };
  ebeneNeu();
  $('ebene').hidden = false;
  neuZeichnen = true;
}

function versteckeEbene() {
  $('ebene').hidden = true;
  $('ebene').innerHTML = '';
  ebeneNeu = null;
  neuZeichnen = true;
}

const sterneHtml = (n) => '★'.repeat(n) + `<span class="leer">${'★'.repeat(3 - n)}</span>`;

const TITEL = {
  comic: 'Die Blumenwiese',
  edel: 'Die geheime Seekarte',
  dos: 'Klassik · 1992',
};

function zeigeTitel() {
  modus = 'menue';
  hinweis('');
  tipp = null;
  zeiger = null;
  teilchen = [];
  beispielfeld();
  const gemerkt = ladeZwischenstand(GAME_ID);
  const offen = gemerkt?.player === spieler.id ? ladeSpiel(gemerkt.daten) : null;
  const zeit = mein.bestzeit[`${einst.art}-${einst.stufe}`];
  const st = STUFEN[einst.stufe];
  zeigeEbene(() => `
    <div class="karte">
      <h1>Minensucher</h1>
      <p class="untertitel">${TITEL[optik]} · ${html(spieler.name)}</p>
      ${offen ? `<div class="reihe"><button class="gross haupt" data-aktion="fortsetzen" data-standard>▶ Weiterspielen
        <small>${html(STUFEN[offen.stufe].name)} · ${zeitText(offen.zeit)} · gemerkt ${wannGespeichert(gemerkt.gespeichert)}</small></button></div>` : ''}
      <div class="wahl"><span class="wahl-titel">Feld</span>
        <div class="segment">${Object.entries(STUFEN).map(([n, x]) => `
          <button data-aktion="stufe" data-wert="${n}" aria-pressed="${Number(n) === einst.stufe}">${x.name}<small>${x.minen} Minen</small></button>`).join('')}</div>
      </div>
      <div class="wahl"><span class="wahl-titel">Spielart</span>
        <div class="segment">${Object.entries(ARTEN).map(([id, a]) => `
          <button data-aktion="art" data-wert="${id}" aria-pressed="${id === einst.art}">${a.name}</button>`).join('')}</div>
      </div>
      <p class="erklaerung">${html(ARTEN[einst.art].text)}</p>
      <div class="reihe">
        <button class="gross ${offen ? '' : 'haupt'}" data-aktion="los" ${offen ? '' : 'data-standard'}>${offen ? 'Neues Spiel' : 'Los geht\'s!'}
          ${zeit != null ? `<small>Deine Bestzeit (${st.name}): ${zeitText(zeit)}</small>` : ''}</button>
      </div>
      <div class="reihe">
        <button class="gross klein" data-aktion="anleitung" data-zurueck="titel">So geht's</button>
        <button class="gross klein" data-aktion="rekorde">Rekorde</button>
        <button class="gross klein" data-aktion="mantel">⌂ Zur Sammlung</button>
      </div>
    </div>`);
}

function zeigeAnleitung(zurueck) {
  zeigeEbene(() => `
    <div class="karte">
      <h2>So geht's</h2>
      <ul class="anleitung">
        <li><b>Ziel:</b> Öffne alle Felder, unter denen keine Mine liegt.</li>
        <li><b>Zahlen:</b> Eine 2 heißt: Von den 8 Feldern ringsum haben genau 2 eine Mine.</li>
        <li><b>Graben:</b> Feld antippen. Das erste Feld ist immer sicher.</li>
        <li><b>Fahne:</b> Lange drücken oder das Fahnen-Werkzeug nehmen. So merkst du dir, wo eine Mine liegt.</li>
        <li><b>Schneller:</b> Stehen um eine Zahl schon alle Fahnen, tipp auf die Zahl. Dann öffnet sich der Rest.</li>
        <li><b>Tipp:</b> Die Glühbirne zeigt dir den nächsten Schritt und erklärt ihn. Raten musst du nie.</li>
        <li><b>Sterne:</b> Ohne Mine und ohne Tipp gibt es 3 Sterne.</li>
      </ul>
      <div class="reihe"><button class="gross haupt" data-aktion="${zurueck === 'pause' ? 'pause-zurueck' : 'titel'}" data-standard>Zurück</button></div>
    </div>`);
}

function zeigeRekorde() {
  const liste = (stand.highscores ?? []).slice(0, 5);
  const beste = Object.entries(ARTEN).map(([id, a]) => `<li><span>${a.name}</span><b>${
    Object.keys(STUFEN).map((n) => (mein.bestzeit[`${id}-${n}`] == null ? '–' : zeitText(mein.bestzeit[`${id}-${n}`]))).join(' · ')}</b></li>`).join('');
  zeigeEbene(() => `
    <div class="karte">
      <h2>Rekorde</h2>
      ${liste.length ? `<ol class="rekorde">${liste.map((h, i) => `<li><span>${i + 1}. ${html(h.name || 'Gast')}
        <small class="leise">${STUFEN[h.schwierigkeit]?.name ?? ''}</small></span><b>${h.punkte}</b></li>`).join('')}</ol>` : '<p>Noch keine Rekorde. Spiel los!</p>'}
      <p>Deine Bestzeiten ohne Tipps (${Object.values(STUFEN).map((x) => x.name).join(' · ')}):</p>
      <ol class="rekorde">${beste}</ol>
      <p>${mein.spiele ?? 0} Spiele · ${mein.gewonnen ?? 0} gewonnen · ${stand.sterne} Sterne gesammelt</p>
      <div class="reihe"><button class="gross haupt" data-aktion="titel" data-standard>Zurück</button></div>
    </div>`);
}

$('ebene').addEventListener('click', (e) => {
  const knopf = e.target.closest('button');
  if (!knopf) return;
  klang.aufwecken();
  const a = knopf.dataset.aktion;
  if (a === 'los') neuesSpiel();
  else if (a === 'neustart') los(erstelleSpiel({ art: s.art, stufe: s.stufe }));
  else if (a === 'fortsetzen') {
    const alt = ladeSpiel(ladeZwischenstand(GAME_ID)?.daten);
    if (alt) los(alt); else zeigeTitel();
  } else if (a === 'art' || a === 'stufe') {
    einst[a] = a === 'stufe' ? Number(knopf.dataset.wert) : knopf.dataset.wert;
    speichern();
    zeigeTitel();
  } else if (a === 'weiter') weiter();
  else if (a === 'anleitung') zeigeAnleitung(knopf.dataset.zurueck);
  else if (a === 'pause-zurueck') { modus = 'spiel'; zeigePause(); }
  else if (a === 'rekorde') zeigeRekorde();
  else if (a === 'ansehen') { modus = 'ansehen'; versteckeEbene(); hinweis('Zum Weitermachen tippen'); }
  else if (a === 'titel') zeigeTitel();
  else if (a === 'mantel') zurSammlung();
});

// Hinter dem Menü: ein halb gelöstes Feld in der gewählten Größe
function beispielfeld() {
  s = erstelleSpiel({ art: einst.art, stufe: einst.stufe });
  oeffne(s, Math.floor(s.h / 2) * s.b + 1);
  s.mine.forEach((m, i) => { if (m && i % 3 === 0) s.fahne[i] = 1; });
  anim = neueBewegungen();
  berechneSicht();
}

// ---------- Optik, Ton, Vollbild ----------
function setzeOptik(neu) {
  optik = OPTIKEN[neu] ? neu : 'comic';
  document.body.classList.remove('optik-comic', 'optik-edel', 'optik-dos');
  document.body.classList.add(`optik-${optik}`);
  document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === optik)));
  groesse();
  if (modus === 'menue') zeigeTitel(); else if (modus === 'ende') zeigeErgebnis(); else ebeneNeu?.();
}
document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => setzeOptik(b.dataset.optik)));

$('ton-knopf').addEventListener('click', () => {
  einst.klang = !einst.klang;
  klang.klangAn(einst.klang);
  zeigeTon();
  speichern();
});
function zeigeTon() {
  $('ton-knopf').setAttribute('aria-pressed', String(einst.klang));
  $('ton-knopf').title = einst.klang ? 'Ton aus' : 'Ton an';
}
zeigeTon();
$('pause-knopf').addEventListener('click', () => (modus === 'pause' ? weiter() : zeigePause()));
richteVollbildEin($('vollbild'));

const zurSammlung = richteHausknopfEin($('haus'), { speichern: merkeZwischenstand });
beiUnterbrechung(() => zeigePause());

// ============================================================
//  ANZEIGE OBEN
// ============================================================
const HERZ = '<path d="M12 20.5 C4 14.5 2.5 10.5 3.5 7.5 C4.8 3.6 9.8 3.4 12 7.2 C14.2 3.4 19.2 3.6 20.5 7.5 C21.5 10.5 20 14.5 12 20.5 Z"/>';
let hudAlt = '';
function aktualisiereHud() {
  const imSpiel = modus !== 'menue';
  const neu = imSpiel ? [modus, minenUebrig(s), Math.floor(s.zeit), s.herzen].join('|') : 'menue';
  if (neu === hudAlt) return;
  hudAlt = neu;
  $('pause-knopf').style.display = modus === 'spiel' || modus === 'pause' ? '' : 'none';
  $('hud-minen-feld').style.display = imSpiel ? '' : 'none';
  $('hud-zeit-feld').style.display = imSpiel ? '' : 'none';
  $('hud-herzen').style.display = imSpiel && s.art === 'ruhig' ? '' : 'none';
  $('hud-titel').style.display = imSpiel ? 'none' : '';
  $('werkzeuge').classList.toggle('unsichtbar', modus !== 'spiel' && modus !== 'pause');
  if (!imSpiel) return;
  $('hud-minen').textContent = minenUebrig(s);
  $('hud-zeit').textContent = zeitText(s.zeit);
  $('hud-herzen').setAttribute('aria-label', `${s.herzen} Herzen`);
  $('hud-herzen').innerHTML = Array.from({ length: ARTEN[s.art].herzen }, (_, i) =>
    `<svg viewBox="0 0 24 24" aria-hidden="true" class="${i < s.herzen ? '' : 'weg'}">${HERZ}</svg>`).join('');
}

// ============================================================
//  HAUPTSCHLEIFE
// ============================================================
let zuletzt = performance.now();
let tippStand = ''; // Text des Tipps im letzten Durchgang

function bild(jetzt) {
  const vergangen = (jetzt - zuletzt) / 1000;
  const dt = Math.min(1 / 20, vergangen);
  zuletzt = jetzt;
  uhr += dt;

  if (modus === 'spiel') {
    if (s.mine) s.zeit += Math.min(1, vergangen);
    if (finger && uhr - finger.seit > LANGE) {
      const { i } = finger;
      fingerWeg();
      benutze(i, 'fahne');
    }
    if (zeiger && uhr > wiederholAb) {
      const r = Object.keys(RICHTUNG).find((x) => steuerung.gedrueckt(x));
      if (r) { bewegeZeiger(r); wiederholAb = uhr + 0.09; }
    }
  } else if (modus === 'aus') {
    ausZeit -= dt;
    if (ausZeit <= 0) spielEnde();
  }
  if (hinweisWeg && uhr > hinweisWeg) hinweis('');
  // Ist der Tipp erledigt oder weggetippt, verschwindet auch sein Text
  if (!tipp && tippStand) { if ($('hinweis').textContent === tippStand) hinweis(''); }
  tippStand = tipp?.text ?? '';

  if (neuZeichnen || uhr < bewegtBis + 0.1 || teilchen.length || wackeln > 0) {
    neuZeichnen = false;
    wackeln = Math.max(0, wackeln - dt);
    teilchen = bewegeTeilchen(teilchen, dt);
    zeichne();
  }
  aktualisiereHud();
  requestAnimationFrame(bild);
}

function zeichne() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(grund, 0, 0);
  const w = wackeln * 14;
  ctx.setTransform(dpr, 0, 0, dpr, Math.sin(uhr * 70) * w * dpr, Math.cos(uhr * 57) * w * 0.6 * dpr);
  zeichneFeld(ctx, optik, s, {
    sicht, anim, jetzt: uhr, tipp, gedrueckt,
    zeiger: zeiger && modus === 'spiel' ? sicht.index(zeiger.sp, zeiger.ze) : null,
  });
  zeichneTeilchen(ctx, teilchen);
}

// ============================================================
//  LOS GEHT'S
// ============================================================
setzeOptik(optik);
requestAnimationFrame(bild);
