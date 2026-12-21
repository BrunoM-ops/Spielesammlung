// ============================================================
//  DEUTSCH – Richtig schreiben (Lernmodul, Grundschule)
//
//  Gemeinsames Format (wie alle Module):
//   Start:  ?game=deutsch&mode=solo&difficulty=1-5&lang=de&player=<profil>&ansicht=kacheln|liste|dos
//           difficulty = Klassenstufe (1–4, 5 zählt als 4)
//           ansicht bestimmt die Start-Optik: Kacheln → Comic, Liste → Edel, DOS → DOS
//   Speicher: spielesammlung.v1.deutsch
//     sterne                        alle gesammelten Sterne (Summe der Bestwerte)
//     highscores                    Wort-Blitz-Punkte (modus = "blitz:<thema>")
//     fortschritt.spieler[<id>]     { sterne: {"<thema>:<übung>": 0–3}, blitz: {"<thema>": punkte},
//                                     fehler: {"<thema>:<nr>": 1–5}, geuebt: Anzahl Aufgaben }
//     fortschritt.einstellungen     { klasse, optik, klang }
//   Zwischenstand: spielesammlung.v1._laufend.deutsch (laufende Übung)
//
//  Inhalte (Wörter, Regeln): themen.js
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeSpielstand, speichereSpielstand, neuerHighscore, ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert } from '../../js/storage.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import { erstelleSteuerung } from '../../js/input.js';
import { profil } from '../../js/profile.js';
import { THEMEN } from './themen.js';
import { THEMA, aufgabenVon, aufgabeZu, moeglichkeiten, mitFuellung, falscheSchreibung, waehleAufgaben, erklaerung, satzWoerter, mische, zufall, istGross } from './aufgaben.js';
import { erstelleTastatur } from './tastatur.js';
import { spiele, klangAn, vorlesen, kannVorlesen } from './klang.js';
import { richteWerkstattEin } from './werkstatt.js';

const GAME_ID = 'deutsch';
const start = leseStartParameter();
const spieler = profil(start.player);
const $ = (id) => document.getElementById(id);
const html = (t) => String(t).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Übungsarten ----------
const UEBUNGEN = [
  { id: 'luecke', name: 'Lückenwort', symbol: '▢', text: 'Was fehlt? Tippe die richtigen Buchstaben an.', anzahl: 10 },
  { id: 'tippen', name: 'Buchstaben tippen', symbol: '⌨', text: 'Schreib die fehlenden Buchstaben selbst.', anzahl: 10 },
  { id: 'schreiben', name: 'Merken & schreiben', symbol: '👁', text: 'Wort ansehen, merken, verdecken, aufschreiben.', anzahl: 8 },
  { id: 'blitz', name: 'Wort-Blitz', symbol: '⚡', text: '60 Sekunden: richtig oder falsch geschrieben?', zeit: 60 },
  { id: 'detektiv', name: 'Fehler-Detektiv', symbol: '🔍', text: 'Finde die falsch geschriebenen Wörter.', textSatz: 'Welche Wörter schreibt man groß?', anzahl: 5 },
];
const UEBUNG = Object.fromEntries(UEBUNGEN.map((u) => [u.id, u]));

// Besondere „Themen“: alles gemischt und die eigenen Fehlerwörter
const MIX = { id: 'mix', titel: 'Bunt gemischt', zeichen: '★', farbe: '#ff7b54', klasse: 1, regel: 'Alle Themen deiner Klassenstufe durcheinander. Denk an die Strategien: <b>Mitsprechen, Verlängern, Ableiten, Nachdenken, Merken</b>.' };
const FEHLER = { id: 'fehler', titel: 'Meine Fehlerwörter', zeichen: '✎', farbe: '#9a5bc4', klasse: 1, regel: 'Hier kommen die Wörter, die dir schon mal schwergefallen sind. Jedes Mal, wenn du eins richtig schreibst, verschwindet es ein Stück.' };

// ---------- Speicher ----------
const stand = ladeSpielstand(GAME_ID);
stand.fortschritt.spieler ??= {};
const einst = {
  klasse: Math.min(4, start.difficulty),
  klang: true,
  bereich: 'recht',   // 'recht' = Rechtschreibung, 'texte' = Texte schreiben
  ...(stand.fortschritt.einstellungen ?? {}),
  // Die Optik folgt wie bei den Spielen der Ansicht der Spielesammlung
  optik: { kacheln: 'comic', liste: 'edel', dos: 'dos' }[start.ansicht] ?? 'comic',
};
const meins = (stand.fortschritt.spieler[spieler.id] ??= {});
meins.sterne ??= {};
meins.blitz ??= {};
meins.fehler ??= {};
meins.geuebt ??= 0;
klangAn(einst.klang);

function speichern() {
  stand.fortschritt.einstellungen = { ...einst };
  speichereSpielstand(GAME_ID, stand);
}

function merkeFehler(key, falsch) {
  const n = meins.fehler[key] ?? 0;
  if (falsch) meins.fehler[key] = Math.min(5, n + 2);
  else if (n > 1) meins.fehler[key] = n - 1;
  else delete meins.fehler[key];
}

const fehlerKeys = () => Object.keys(meins.fehler).filter((k) => aufgabeZu(k));
const themenDerKlasse = () => THEMEN.filter((t) => t.klasse <= einst.klasse);

function themaVon(id) {
  return id === 'mix' ? MIX : id === 'fehler' ? FEHLER : THEMA[id];
}

/** Liste der Themen, aus denen eine Runde Aufgaben zieht. */
function quellThemen(id) {
  if (id === 'mix') return themenDerKlasse().length ? themenDerKlasse() : THEMEN;
  if (id === 'fehler') return THEMEN;
  return [THEMA[id]];
}

function sterneVon(themaId) {
  return UEBUNGEN.reduce((s, u) => s + (meins.sterne[`${themaId}:${u.id}`] ?? 0), 0);
}

// ============================================================
//  OPTIK UND LEISTE
// ============================================================

function setzeOptik(neu) {
  einst.optik = neu;
  document.body.className = `optik-${neu}`;
  document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === neu)));
  speichern();
}

function leiste({ titel, zurueck = null }) {
  $('titel').innerHTML = titel;
  $('zurueck').hidden = !zurueck;
  zurueckAktion = zurueck;
  $('sterne-gesamt').textContent = `★ ${Object.values(meins.sterne).reduce((a, b) => a + b, 0)}`;
}
let zurueckAktion = null;

// ============================================================
//  BILDSCHIRM 1: THEMEN
// ============================================================

let ansicht = 'themen';
let runde = null;      // laufende Übung (siehe neueRunde)
let aufraeumen = [];   // Timer, Tastatur … der aktuellen Ansicht

function wechsleAnsicht(name) {
  aufraeumen.forEach((fn) => fn());
  aufraeumen = [];
  ansicht = name;
  window.speechSynthesis?.cancel();
}

function zeigeThemen(bereich = einst.bereich) {
  wechsleAnsicht('themen');
  runde = null;
  if (bereich !== einst.bereich) { einst.bereich = bereich; speichern(); }
  const texte = bereich === 'texte';
  leiste({ titel: texte ? 'Texte schreiben' : 'Richtig schreiben' });
  const karte = (t, extra = '') => {
    const st = sterneVon(t.id);
    const passend = t.klasse <= einst.klasse;
    return `<button type="button" class="karte thema ${passend ? '' : 'spaeter'}" data-thema="${t.id}" style="--farbe:${t.farbe}">
      <span class="zeichen">${html(t.zeichen)}</span>
      <span class="thema-text"><b>${html(t.titel)}</b>
        <small>${t.strategie ? `${t.strategie} · ` : ''}${extra || (passend ? `ab Klasse ${t.klasse}` : `eher ab Klasse ${t.klasse}`)}</small></span>
      <span class="mini-sterne" title="${st} von ${UEBUNGEN.length * 3} Sternen">★ ${st}</span>
    </button>`;
  };
  const anzahlFehler = fehlerKeys().length;
  $('buehne').innerHTML = `
    <section class="themen-seite">
      <div class="hallo">
        <span class="avatar" style="--farbe:${html(spieler.farbe)}">${html(spieler.symbol)}</span>
        <p>Hallo <b>${html(spieler.name)}</b>! ${texte ? 'Worüber schreiben wir heute?' : 'Welche Rechtschreib-Falle willst du knacken?'}</p>
        <div class="klassen" role="group" aria-label="Klassenstufe">
          ${[1, 2, 3, 4].map((k) => `<button type="button" class="chip" data-klasse="${k}" aria-pressed="${k === einst.klasse}">Klasse ${k}</button>`).join('')}
        </div>
      </div>
      <div class="bereiche" role="tablist" aria-label="Bereich">
        <button type="button" class="bereich-tab" role="tab" data-bereich="recht" aria-selected="${!texte}"><span>Aa</span> Rechtschreibung</button>
        <button type="button" class="bereich-tab" role="tab" data-bereich="texte" aria-selected="${texte}"><span>✍️</span> Texte schreiben</button>
      </div>
      <div class="themen-gitter">
        ${texte ? werkstatt.themenKarten() : `
        ${karte(MIX, `${themenDerKlasse().length} Themen`)}
        ${anzahlFehler ? karte(FEHLER, `${anzahlFehler} Wörter`) : ''}
        ${THEMEN.map((t) => karte(t)).join('')}`}
      </div>
    </section>`;
  $('buehne').querySelectorAll('[data-thema]').forEach((b) => b.addEventListener('click', () => zeigeThema(b.dataset.thema)));
  werkstatt.verbindeThemen($('buehne'));
  $('buehne').querySelectorAll('[data-bereich]').forEach((b) => b.addEventListener('click', () => zeigeThemen(b.dataset.bereich)));
  $('buehne').querySelectorAll('[data-klasse]').forEach((b) => b.addEventListener('click', () => {
    einst.klasse = Number(b.dataset.klasse);
    speichern();
    zeigeThemen();
  }));
  fokusErstes();
}

// ============================================================
//  BILDSCHIRM 2: EIN THEMA – Regel und Übungen
// ============================================================

function zeigeThema(id) {
  wechsleAnsicht('thema');
  const t = themaVon(id);
  leiste({ titel: html(t.titel), zurueck: zeigeThemen });
  const beispiele = id === 'mix' || id === 'fehler' ? [] : mische(aufgabenVon(t).filter((a) => !a.merkwort)).slice(0, t.art === 'satz' ? 2 : 4);
  const istSatz = t.art === 'satz';
  $('buehne').innerHTML = `
    <section class="thema-seite" style="--farbe:${t.farbe}">
      <div class="regel karte">
        <span class="zeichen gross">${html(t.zeichen)}</span>
        <div>
          <h2>${t.strategie ? `Strategie: ${t.strategie}` : 'So geht’s'}</h2>
          <p>${t.regel}</p>
          ${t.merk ? `<p class="merk">💡 ${t.merk}</p>` : ''}
          ${beispiele.length ? `<p class="beispiele">${beispiele.map((a) => `<span>${html(a.bild)} ${html(a.vor)}<b>${html(a.luecke)}</b>${html(a.nach)}</span>`).join('')}</p>` : ''}
        </div>
      </div>
      <div class="uebungen">
        ${UEBUNGEN.map((u) => {
          const st = meins.sterne[`${id}:${u.id}`] ?? 0;
          const extra = u.id === 'blitz' && meins.blitz[id] ? `<small class="rekord">Rekord: ${meins.blitz[id]} Punkte</small>` : '';
          return `<button type="button" class="karte uebung" data-uebung="${u.id}">
            <span class="symbol">${u.symbol}</span>
            <span><b>${u.name}</b><small>${istSatz && u.textSatz ? u.textSatz : u.text}</small>${extra}</span>
            <span class="drei-sterne">${'★'.repeat(st)}<span class="leer">${'★'.repeat(3 - st)}</span></span>
          </button>`;
        }).join('')}
      </div>
    </section>`;
  $('buehne').querySelectorAll('[data-uebung]').forEach((b) => b.addEventListener('click', () => starteRunde(id, b.dataset.uebung)));
  fokusErstes();
}

// ============================================================
//  RUNDE
// ============================================================

function neueRunde(themaId, uebungId) {
  const u = UEBUNG[uebungId];
  const quellen = quellThemen(themaId);
  const anzahl = u.zeit ? 60 : u.id === 'detektiv' ? u.anzahl * (quellen.every((q) => q.art === 'satz') ? 1 : 6) : u.anzahl;
  let aufgaben;
  if (themaId === 'fehler') {
    const keys = mische(fehlerKeys());
    aufgaben = keys.map(aufgabeZu);
    if (u.id === 'detektiv') aufgaben = aufgaben.filter((a) => a.art === 'wort');
    // zu wenige Fehlerwörter? mit gemischten Wörtern auffüllen
    if (aufgaben.length < anzahl) aufgaben = aufgaben.concat(waehleAufgaben(themenDerKlasse(), anzahl - aufgaben.length, meins.fehler, { nurWoerter: u.id === 'detektiv' }));
    aufgaben = aufgaben.slice(0, anzahl);
  } else {
    const nurWoerter = u.id === 'detektiv' && quellen.some((q) => q.art !== 'satz');
    aufgaben = waehleAufgaben(quellen, anzahl, meins.fehler, { nurWoerter });
  }
  return {
    thema: themaId, uebung: uebungId,
    keys: aufgaben.map((a) => a.key),
    index: 0, richtig: 0, falsch: 0, punkte: 0, combo: 0,
    fehlerListe: [],        // Keys der falsch gelösten Aufgaben
    restZeit: u.zeit ?? 0,
  };
}

function starteRunde(themaId, uebungId, fortsetzen = null) {
  runde = fortsetzen ?? neueRunde(themaId, uebungId);
  if (!runde.keys.length) { zeigeThema(themaId); return; }
  wechsleAnsicht('runde');
  const t = themaVon(runde.thema);
  leiste({ titel: `${html(t.titel)} · ${UEBUNG[runde.uebung].name}`, zurueck: () => { loescheZwischenstand(GAME_ID); zeigeThema(runde.thema); } });
  $('buehne').innerHTML = `
    <section class="runde" style="--farbe:${t.farbe}">
      <div class="fortschritt" id="fortschritt"></div>
      <div class="aufgabe karte" id="aufgabe"></div>
      <div class="rueckmeldung" id="rueckmeldung" aria-live="polite"></div>
      <div class="eingabe" id="eingabe"></div>
    </section>`;
  ({ luecke: rundeLuecke, tippen: rundeTippen, schreiben: rundeSchreiben, blitz: rundeBlitz, detektiv: rundeDetektiv })[runde.uebung]();
}

function speichereRunde() {
  if (runde && ansicht === 'runde') speichereZwischenstand(GAME_ID, { runde }, spieler.id);
}

function aktuelleAufgabe() {
  return aufgabeZu(runde.keys[runde.index]);
}

function zeigeFortschritt() {
  $('eingabe').hidden = false;
  const u = UEBUNG[runde.uebung];
  if (u.zeit) return; // Wort-Blitz zeigt die Zeit selbst
  const gesamt = u.id === 'detektiv' ? Math.ceil(runde.keys.length / detektivGroesse()) : runde.keys.length;
  const jetzt = u.id === 'detektiv' ? Math.floor(runde.index / detektivGroesse()) : runde.index;
  $('fortschritt').innerHTML = Array.from({ length: gesamt }, (_, i) => {
    const art = i < jetzt ? (runde.ergebnisse?.[i] === false ? 'falsch' : 'richtig') : i === jetzt ? 'jetzt' : '';
    return `<span class="punkt ${art}"></span>`;
  }).join('');
}

function vermerke(i, ok) {
  (runde.ergebnisse ??= [])[i] = ok;
}

/** Antwort werten: zählen, Fehlerwörter merken. */
function werte(a, ok) {
  meins.geuebt++;
  merkeFehler(a.key, !ok);
  if (ok) runde.richtig++;
  else {
    runde.falsch++;
    if (!runde.fehlerListe.includes(a.key)) runde.fehlerListe.push(a.key);
  }
  speichern();
}

/** Zeigt Lob oder die Erklärung. Bei Fehlern wartet sie auf „Weiter“. */
async function rueckmeldung(a, ok, { geschrieben = null } = {}) {
  const box = $('rueckmeldung');
  if (ok) {
    spiele('richtig');
    box.className = 'rueckmeldung gut';
    box.innerHTML = `<b>${zufall(['Super!', 'Richtig!', 'Klasse!', 'Genau!', 'Prima!', 'Stark!'])}</b>`;
    await warte(750);
    box.className = 'rueckmeldung';
    box.innerHTML = '';
    return;
  }
  spiele('falsch');
  box.className = 'rueckmeldung schlecht';
  box.innerHTML = `
    ${geschrieben !== null ? `<p class="vergleich">Du: <s>${html(geschrieben) || '…'}</s> → richtig: <b>${html(a.art === 'satz' ? a.wort : a.wort)}</b></p>` : `<p class="vergleich">Richtig ist: <b>${html(a.wort)}</b></p>`}
    <p class="erklaerung">${erklaerung(a)}</p>
    <button type="button" class="knopf haupt" id="weiter">Weiter ➜</button>`;
  await new Promise((r) => {
    $('weiter').addEventListener('click', r, { once: true });
    $('weiter').focus();
  });
  box.className = 'rueckmeldung';
  box.innerHTML = '';
}

async function naechste() {
  runde.index++;
  if (runde.index >= runde.keys.length) return beendeRunde();
  speichereRunde();
  ({ luecke: rundeLuecke, tippen: rundeTippen, schreiben: rundeSchreiben, blitz: rundeBlitz, detektiv: rundeDetektiv })[runde.uebung]();
}

function vorleseKnopf(text) {
  if (!kannVorlesen()) return '';
  return `<button type="button" class="knopf rund vorlesen" data-vorlesen="${html(text)}" title="Vorlesen" aria-label="Vorlesen">🔊</button>`;
}

function verbindeVorlesen() {
  $('buehne').querySelectorAll('[data-vorlesen]').forEach((b) => b.addEventListener('click', () => vorlesen(b.dataset.vorlesen, { langsam: true })));
}

/** Wort oder Satz mit sichtbarer Lücke. */
function mitLuecke(a, inhalt = '', klasse = '') {
  return `${html(a.vor)}<span class="luecke ${klasse}">${inhalt || '&nbsp;'}</span>${html(a.nach)}`;
}

function bildHtml(a) {
  return a.bild ? `<span class="bild" aria-hidden="true">${html(a.bild)}</span>` : '';
}

// ---------- Übung 1: Lückenwort ----------
function rundeLuecke() {
  zeigeFortschritt();
  const a = aktuelleAufgabe();
  const ganz = a.thema.ganzesWort || a.art === 'satz';
  $('aufgabe').innerHTML = `
    ${bildHtml(a)}
    <p class="wort ${a.art}">${a.art === 'satz' ? mitLuecke(a) : mitLuecke(a, '?')}</p>
    ${vorleseKnopf(a.art === 'satz' ? a.satz : a.wort)}`;
  const optionen = moeglichkeiten(a);
  $('eingabe').innerHTML = `<div class="wahl">${optionen.map((o) => `
    <button type="button" class="knopf wahl-knopf ${ganz ? 'ganz' : ''}" data-wahl="${html(o)}">${html(ganz ? (a.art === 'satz' ? o : mitFuellung(a, o)) : (o || '–'))}</button>`).join('')}</div>`;
  verbindeVorlesen();
  let fertig = false;
  $('eingabe').querySelectorAll('[data-wahl]').forEach((b) => b.addEventListener('click', async () => {
    if (fertig) return;
    fertig = true;
    const ok = b.dataset.wahl === a.luecke;
    b.classList.add(ok ? 'richtig' : 'falsch');
    $('aufgabe').querySelector('.luecke').innerHTML = html(a.luecke) || '·';
    $('aufgabe').querySelector('.luecke').classList.add(ok ? 'richtig' : 'falsch');
    if (!ok) $('eingabe').querySelector(`[data-wahl="${CSS.escape(a.luecke)}"]`)?.classList.add('loesung');
    vermerke(runde.index, ok);
    werte(a, ok);
    await rueckmeldung(a, ok);
    naechste();
  }));
  fokusErstes($('eingabe'));
}

// ---------- Tipp-Eingabe (für „Buchstaben tippen“ und „Merken & schreiben“) ----------
function tippFeld({ beiAenderung, beiFertig }) {
  let text = '';
  $('eingabe').innerHTML = '<div id="tasten"></div>';
  const tastatur = erstelleTastatur($('tasten'), {
    taste: (z) => { if (text.length < 24) { text += z; spiele('tipp'); beiAenderung(text); } },
    loeschen: () => { text = text.slice(0, -1); beiAenderung(text); },
    fertig: () => beiFertig(text),
  });
  aufraeumen.push(() => tastatur.beenden());
  tippModus = () => beiFertig(text);
  aufraeumen.push(() => { tippModus = null; });
  return tastatur;
}
let tippModus = null; // gesetzt, solange eine Tastatur offen ist (Enter = Fertig)

// ---------- Übung 2: Buchstaben tippen ----------
function rundeTippen() {
  zeigeFortschritt();
  const original = aktuelleAufgabe();
  let a = original;
  // Wo „nichts“ richtig sein kann (z. B. Dehnungs-h), gehört der Selbstlaut davor mit zur Lücke
  if (a.art === 'wort' && (a.thema.ganzesWort || !a.luecke || a.falsch.includes(''))) {
    a = { ...a, vor: a.vor.slice(0, -1), luecke: a.vor.slice(-1) + a.luecke, falsch: a.falsch.map((f) => a.vor.slice(-1) + f) };
  }
  const satz = a.art === 'satz';
  $('aufgabe').innerHTML = `
    ${bildHtml(a)}
    <p class="wort ${a.art}">${mitLuecke(a, '', 'tipp')}</p>
    ${satz ? `<p class="hinweis">Schreibe <b>${html(a.wort.toUpperCase())}</b> richtig in die Lücke – groß oder klein?</p>` : ''}
    ${vorleseKnopf(satz ? a.satz : a.wort)}`;
  verbindeVorlesen();
  const luecke = $('aufgabe').querySelector('.luecke');
  let fertig = false;
  tippFeld({
    beiAenderung: (t) => { luecke.innerHTML = html(t) || '&nbsp;'; },
    beiFertig: async (t) => {
      if (fertig || (!t && a.luecke)) return;
      fertig = true;
      $('eingabe').hidden = true;
      const ok = t === a.luecke;
      luecke.classList.add(ok ? 'richtig' : 'falsch');
      if (!ok) luecke.innerHTML = `<s>${html(t)}</s> ${html(a.luecke)}`;
      vermerke(runde.index, ok);
      werte(original, ok);
      await rueckmeldung(original, ok);
      naechste();
    },
  });
  fokusErstes($('eingabe'));
}

// ---------- Übung 3: Merken & schreiben ----------
function rundeSchreiben() {
  zeigeFortschritt();
  const a = aktuelleAufgabe();
  const satz = a.art === 'satz';
  // Phase 1: ansehen
  $('aufgabe').innerHTML = `
    ${bildHtml(a)}
    <p class="wort gross-wort ${a.art}">${satz ? `${html(a.vor)}<b class="ziel">${html(a.wort)}</b>${html(a.nach)}` : html(a.wort)}</p>
    <p class="hinweis">Schau dir ${satz ? 'das markierte Wort' : 'das Wort'} genau an. Sprich leise mit.</p>
    ${vorleseKnopf(satz ? a.satz : a.wort)}`;
  $('eingabe').innerHTML = '<button type="button" class="knopf haupt gross-knopf" id="gemerkt">Gemerkt – verdecken!</button>';
  verbindeVorlesen();
  if (einst.klang) vorlesen(satz ? a.satz : a.wort);
  $('gemerkt').addEventListener('click', () => {
    // Phase 2: verdeckt aufschreiben
    window.speechSynthesis?.cancel();
    $('aufgabe').innerHTML = `
      ${bildHtml(a)}
      <p class="wort ${a.art}">${satz ? mitLuecke(a, '', 'tipp') : '<span class="luecke tipp lang">&nbsp;</span>'}</p>
      <p class="hinweis">Jetzt schreib ${satz ? 'das Wort' : 'es'} auswendig.</p>
      ${vorleseKnopf(satz ? a.satz : a.wort)}`;
    verbindeVorlesen();
    const luecke = $('aufgabe').querySelector('.luecke');
    let fertig = false;
    tippFeld({
      beiAenderung: (t) => { luecke.innerHTML = html(t) || '&nbsp;'; },
      beiFertig: async (t) => {
        if (fertig || !t) return;
        fertig = true;
        $('eingabe').hidden = true;
        const ok = t === a.wort;
        luecke.classList.add(ok ? 'richtig' : 'falsch');
        if (!ok) luecke.innerHTML = satz ? html(a.wort) : `${html(a.vor)}<span class="stelle">${html(a.luecke)}</span>${html(a.nach)}`;
        vermerke(runde.index, ok);
        werte(a, ok);
        await rueckmeldung(a, ok, { geschrieben: t });
        naechste();
      },
    });
    fokusErstes($('eingabe'));
  });
  $('gemerkt').focus();
}

// ---------- Übung 4: Wort-Blitz ----------
function rundeBlitz() {
  const a = aktuelleAufgabe();
  const zeigeRichtig = Math.random() < 0.5;
  const gezeigt = zeigeRichtig ? (a.art === 'satz' ? a.satz : a.wort) : (a.art === 'satz' ? mitFuellung(a, a.falsch[0]) : falscheSchreibung(a));
  $('fortschritt').innerHTML = `
    <div class="zeitleiste"><span id="zeitbalken" style="width:${(runde.restZeit / 60) * 100}%"></span></div>
    <span class="blitz-info"><b id="blitz-punkte">${runde.punkte}</b> Punkte ${runde.combo >= 3 ? `<span class="combo">🔥 ${runde.combo}er-Serie</span>` : ''}</span>`;
  $('aufgabe').innerHTML = `${bildHtml(a)}<p class="wort blitz-wort ${a.art}">${html(gezeigt)}</p>`;
  $('eingabe').innerHTML = `<div class="blitz-knoepfe">
    <button type="button" class="knopf blitz-ja" data-antwort="ja">✓ <small>richtig</small></button>
    <button type="button" class="knopf blitz-nein" data-antwort="nein">✗ <small>falsch</small></button></div>`;

  // Uhr läuft nur einmal pro Runde
  if (!runde.uhr) {
    let letzte = performance.now();
    const id = setInterval(() => {
      const jetzt = performance.now();
      runde.restZeit = Math.max(0, runde.restZeit - (jetzt - letzte) / 1000);
      letzte = jetzt;
      const balken = $('zeitbalken');
      if (balken) balken.style.width = `${(runde.restZeit / 60) * 100}%`;
      if (runde.restZeit <= 5 && Math.ceil(runde.restZeit) !== runde.letzterTick) { runde.letzterTick = Math.ceil(runde.restZeit); spiele('tick'); }
      if (runde.restZeit <= 0) { clearInterval(id); runde.uhr = null; beendeRunde(); }
    }, 100);
    runde.uhr = id;
    aufraeumen.push(() => { clearInterval(id); runde && (runde.uhr = null); });
  }

  let fertig = false;
  const antworte = async (sagtRichtig) => {
    if (fertig || ansicht !== 'runde') return;
    fertig = true;
    const ok = sagtRichtig === zeigeRichtig;
    meins.geuebt++;
    merkeFehler(a.key, !ok);
    if (ok) {
      runde.richtig++;
      runde.combo++;
      runde.punkte += 10 + Math.min(10, Math.floor(runde.combo / 3) * 2);
      spiele(runde.combo % 5 === 0 ? 'combo' : 'richtig');
    } else {
      runde.falsch++;
      runde.combo = 0;
      runde.punkte = Math.max(0, runde.punkte - 5);
      if (!runde.fehlerListe.includes(a.key)) runde.fehlerListe.push(a.key);
      spiele('falsch');
    }
    speichern();
    const box = $('aufgabe');
    box.classList.add(ok ? 'blitz-gut' : 'blitz-schlecht');
    if (!ok) box.querySelector('.wort').innerHTML = `${zeigeRichtig ? '' : `<s>${html(gezeigt)}</s> `}<b>${html(a.art === 'satz' ? a.satz : a.wort)}</b>`;
    await warte(ok ? 280 : 1300);
    box.classList.remove('blitz-gut', 'blitz-schlecht');
    if (ansicht !== 'runde' || runde.restZeit <= 0) return;
    runde.index = (runde.index + 1) % runde.keys.length;
    rundeBlitz();
  };
  $('eingabe').querySelectorAll('[data-antwort]').forEach((b) => b.addEventListener('click', () => antworte(b.dataset.antwort === 'ja')));
  blitzAntwort = antworte;
}
let blitzAntwort = null;

// ---------- Übung 5: Fehler-Detektiv ----------
const detektivGroesse = () => (aufgabeZu(runde.keys[0])?.art === 'satz' ? 1 : 6);

function rundeDetektiv() {
  zeigeFortschritt();
  const erste = aktuelleAufgabe();
  if (erste.art === 'satz') return detektivSatz(erste);

  const gruppe = runde.keys.slice(runde.index, runde.index + 6).map(aufgabeZu);
  const anzahlFalsch = 1 + Math.floor(Math.random() * Math.min(3, gruppe.length - 1));
  const falsch = new Set(mische(gruppe.map((_, i) => i)).slice(0, anzahlFalsch));
  const karten = gruppe.map((a, i) => ({ a, falsch: falsch.has(i), text: falsch.has(i) ? falscheSchreibung(a) : a.wort }));
  $('aufgabe').innerHTML = `<p class="hinweis">Hier haben sich <b>${anzahlFalsch === 1 ? 'ein Fehler' : `${anzahlFalsch} Fehler`}</b> versteckt. Tippe die falschen Wörter an!</p>
    <div class="detektiv-gitter">${karten.map((k, i) => `
      <button type="button" class="knopf wortkarte" data-i="${i}" aria-pressed="false">${k.a.bild ? `<span class="bild klein">${html(k.a.bild)}</span>` : ''}${html(k.text)}</button>`).join('')}</div>`;
  $('eingabe').innerHTML = '<button type="button" class="knopf haupt" id="pruefen">Prüfen 🔍</button>';
  $('aufgabe').querySelectorAll('.wortkarte').forEach((b) => b.addEventListener('click', () => {
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    spiele('tipp');
  }));
  let fertig = false;
  $('pruefen').addEventListener('click', async () => {
    if (fertig) return;
    fertig = true;
    let alleOk = true;
    const fehlerTexte = [];
    $('aufgabe').querySelectorAll('.wortkarte').forEach((b) => {
      const k = karten[Number(b.dataset.i)];
      const markiert = b.getAttribute('aria-pressed') === 'true';
      const ok = markiert === k.falsch;
      meins.geuebt++;
      merkeFehler(k.a.key, !ok);
      if (ok) runde.richtig++;
      else {
        runde.falsch++;
        alleOk = false;
        if (!runde.fehlerListe.includes(k.a.key)) runde.fehlerListe.push(k.a.key);
        fehlerTexte.push(erklaerung(k.a));
      }
      b.classList.add(ok ? 'richtig' : 'falsch');
      if (k.falsch) b.innerHTML = `${k.a.bild ? `<span class="bild klein">${html(k.a.bild)}</span>` : ''}<s>${html(k.text)}</s> <b>${html(k.a.wort)}</b>`;
    });
    speichern();
    vermerke(Math.floor(runde.index / 6), alleOk);
    $('eingabe').innerHTML = '';
    await detektivRueckmeldung(alleOk, fehlerTexte);
    runde.index += 5; // naechste() zählt noch eins dazu
    naechste();
  });
  fokusErstes($('aufgabe'));
}

function detektivSatz(a) {
  const teile = satzWoerter(a.satz);
  $('aufgabe').innerHTML = `<p class="hinweis">Tippe alle Wörter an, die man <b>groß</b> schreibt.</p>
    <p class="satz-detektiv">${teile.map((t, i) => `<button type="button" class="satzwort" data-i="${i}" aria-pressed="false">${html(t.wort.toLowerCase())}</button>${html(t.zeichen)}`).join(' ')}</p>
    ${vorleseKnopf(a.satz)}`;
  $('eingabe').innerHTML = '<button type="button" class="knopf haupt" id="pruefen">Prüfen 🔍</button>';
  verbindeVorlesen();
  $('aufgabe').querySelectorAll('.satzwort').forEach((b) => b.addEventListener('click', () => {
    const an = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(an));
    const w = teile[Number(b.dataset.i)].wort.toLowerCase();
    b.textContent = an ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    spiele('tipp');
  }));
  let fertig = false;
  $('pruefen').addEventListener('click', async () => {
    if (fertig) return;
    fertig = true;
    let alleOk = true;
    $('aufgabe').querySelectorAll('.satzwort').forEach((b) => {
      const t = teile[Number(b.dataset.i)];
      const soll = istGross(t.wort);
      const ok = (b.getAttribute('aria-pressed') === 'true') === soll;
      if (!ok) alleOk = false;
      b.textContent = t.wort;
      b.classList.add(ok ? (soll ? 'richtig' : 'neutral') : 'falsch');
    });
    vermerke(runde.index, alleOk);
    werte(a, alleOk);
    $('eingabe').innerHTML = '';
    const tipps = alleOk ? [] : ['Groß schreibst du: den <b>Satzanfang</b>, <b>Namen</b> und <b>Nomen</b> (der, die, das passt davor).', erklaerung(a)];
    await detektivRueckmeldung(alleOk, tipps);
    naechste();
  });
  fokusErstes($('aufgabe'));
}

async function detektivRueckmeldung(ok, tipps) {
  const box = $('rueckmeldung');
  spiele(ok ? 'richtig' : 'falsch');
  box.className = `rueckmeldung ${ok ? 'gut' : 'schlecht'}`;
  box.innerHTML = `<b>${ok ? 'Fall gelöst! 🕵️' : 'Fast! Schau genau hin:'}</b>
    ${tipps.map((t) => `<p class="erklaerung">${t}</p>`).join('')}
    <button type="button" class="knopf haupt" id="weiter">Weiter ➜</button>`;
  await new Promise((r) => { $('weiter').addEventListener('click', r, { once: true }); $('weiter').focus(); });
  box.className = 'rueckmeldung';
  box.innerHTML = '';
}

// ============================================================
//  ERGEBNIS
// ============================================================

function sterneFuer(r) {
  if (r.uebung === 'blitz') return r.punkte >= 200 ? 3 : r.punkte >= 120 ? 2 : r.punkte >= 50 ? 1 : 0;
  const quote = r.richtig / Math.max(1, r.richtig + r.falsch);
  return quote >= 0.9 ? 3 : quote >= 0.7 ? 2 : quote >= 0.5 ? 1 : 0;
}

function beendeRunde() {
  const r = runde;
  wechsleAnsicht('ergebnis');
  loescheZwischenstand(GAME_ID);
  const sterne = sterneFuer(r);
  const schluessel = `${r.thema}:${r.uebung}`;
  const vorher = meins.sterne[schluessel] ?? 0;
  let neuerRekord = false;
  if (sterne > vorher) {
    meins.sterne[schluessel] = sterne;
    stand.sterne += sterne - vorher;
  }
  if (r.uebung === 'blitz') {
    if (r.punkte > (meins.blitz[r.thema] ?? 0)) { meins.blitz[r.thema] = r.punkte; neuerRekord = r.punkte > 0; }
    speichern();
    if (r.punkte > 0) {
      const neu = neuerHighscore(GAME_ID, { punkte: r.punkte, name: spieler.name, modus: `blitz:${r.thema}`, schwierigkeit: einst.klasse });
      stand.highscores = neu.highscores;
    }
  }
  speichern();
  spiele('fertig');

  const t = themaVon(r.thema);
  leiste({ titel: `${html(t.titel)} · ${UEBUNG[r.uebung].name}`, zurueck: () => zeigeThema(r.thema) });
  const fehler = r.fehlerListe.map(aufgabeZu).filter(Boolean);
  const lob = sterne === 3 ? 'Spitze! Alles im Griff!' : sterne === 2 ? 'Richtig gut!' : sterne === 1 ? 'Gut gemacht – weiter üben!' : 'Übung macht den Meister!';
  $('buehne').innerHTML = `
    <section class="ergebnis karte" style="--farbe:${t.farbe}">
      <div class="gewonnen-sterne">${[0, 1, 2].map((i) => `<span class="${i < sterne ? 'voll' : 'leer'}" style="--i:${i}">★</span>`).join('')}</div>
      <h2>${lob}</h2>
      <p class="zahlen">${r.uebung === 'blitz' ? `<b>${r.punkte}</b> Punkte · ` : ''}<b>${r.richtig}</b> richtig · <b>${r.falsch}</b> falsch
        ${neuerRekord ? '<br><span class="rekord">🏆 Neuer Rekord!</span>' : ''}</p>
      ${fehler.length ? `<div class="fehler-liste"><h3>Diese Wörter üben wir noch:</h3>
        ${fehler.map((a) => `<p><span class="bild klein">${html(a.bild)}</span> <b>${html(a.art === 'satz' ? a.satz : a.wort)}</b><br><small>${erklaerung(a)}</small></p>`).join('')}</div>` : ''}
      <div class="ergebnis-knoepfe">
        <button type="button" class="knopf haupt" id="nochmal">Nochmal</button>
        <button type="button" class="knopf" id="andere">Andere Übung</button>
        <button type="button" class="knopf" id="themen">Alle Themen</button>
      </div>
    </section>`;
  $('nochmal').addEventListener('click', () => starteRunde(r.thema, r.uebung));
  $('andere').addEventListener('click', () => zeigeThema(r.thema));
  $('themen').addEventListener('click', () => zeigeThemen());
  runde = null;
  $('nochmal').focus();
}

// ============================================================
//  WEITERSPIELEN?
// ============================================================

function frageWeiterspielen(z) {
  const r = z.daten.runde;
  const t = themaVon(r?.thema);
  if (!r || !t || !UEBUNG[r.uebung] || !r.keys?.every(aufgabeZu)) { loescheZwischenstand(GAME_ID); return false; }
  const ebene = $('ebene');
  ebene.hidden = false;
  ebene.innerHTML = `<div class="dialog karte" role="dialog" aria-modal="true">
      <h2>Weiterüben?</h2>
      <p><b>${html(t.titel)}</b> · ${UEBUNG[r.uebung].name}<br><small>gespeichert ${wannGespeichert(z.gespeichert)}</small></p>
      <div class="ergebnis-knoepfe">
        <button type="button" class="knopf haupt" id="weiter-ja">Weiterüben</button>
        <button type="button" class="knopf" id="weiter-nein">Neu anfangen</button>
      </div></div>`;
  const zu = () => { ebene.hidden = true; ebene.innerHTML = ''; };
  $('weiter-ja').addEventListener('click', () => { zu(); r.uhr = null; starteRunde(r.thema, r.uebung, r); });
  $('weiter-nein').addEventListener('click', () => { zu(); loescheZwischenstand(GAME_ID); zeigeThemen(); });
  $('weiter-ja').focus();
  return true;
}

// ============================================================
//  STEUERUNG (Touch, Tastatur, Gamepad)
//  Pfeile bewegen den Fokus zum nächsten Knopf in diese Richtung,
//  „ok“ drückt ihn. Buchstaben-Tasten bleiben fürs Schreiben frei.
// ============================================================

function sichtbareKnoepfe() {
  const ebene = $('ebene');
  const bereich = ebene.hidden ? document : ebene;
  return [...bereich.querySelectorAll('button:not([disabled]):not([hidden])')].filter((b) => b.offsetParent !== null);
}

function fokusErstes(bereich = $('buehne')) {
  // Auf Touch-Geräten keinen Fokusrahmen erzwingen; nur merken, wo man anfängt
  const b = bereich?.querySelector('button:not([disabled])');
  if (b && nutztTasten) b.focus();
}
let nutztTasten = false;

function bewegeFokus(richtung) {
  nutztTasten = true;
  const knoepfe = sichtbareKnoepfe();
  const jetzt = document.activeElement;
  if (!knoepfe.includes(jetzt)) { (knoepfe.find((b) => $('buehne').contains(b)) ?? knoepfe[0])?.focus(); return; }
  const r0 = jetzt.getBoundingClientRect();
  const c0 = { x: r0.left + r0.width / 2, y: r0.top + r0.height / 2 };
  const [dx, dy] = { links: [-1, 0], rechts: [1, 0], hoch: [0, -1], runter: [0, 1] }[richtung];
  let beste = null;
  let besteWertung = Infinity;
  for (const b of knoepfe) {
    if (b === jetzt) continue;
    const r = b.getBoundingClientRect();
    const vx = r.left + r.width / 2 - c0.x;
    const vy = r.top + r.height / 2 - c0.y;
    const vor = vx * dx + vy * dy;          // Abstand in Pfeilrichtung
    if (vor <= 4) continue;
    const seit = Math.abs(vx * dy) + Math.abs(vy * dx); // Abstand quer dazu
    const wertung = vor + seit * 2.5;
    if (wertung < besteWertung) { besteWertung = wertung; beste = b; }
  }
  beste?.focus();
}

const steuerung = erstelleSteuerung({
  // Buchstaben, Löschen und Tab nicht als Spieltasten belegen – die braucht das Schreiben
  tastenBelegung: { KeyW: null, KeyA: null, KeyS: null, KeyD: null, KeyX: null, KeyJ: null, KeyF: null, KeyC: null, KeyQ: null, Backspace: null, Tab: null, Space: null },
});

for (const r of ['links', 'rechts', 'hoch', 'runter']) {
  steuerung.bei(r, () => {
    // Wort-Blitz: links = richtig, rechts = falsch (wenn kein Knopf gewählt ist)
    if (ansicht === 'runde' && runde?.uebung === 'blitz' && blitzAntwort && (r === 'links' || r === 'rechts')) {
      blitzAntwort(r === 'links');
      return;
    }
    bewegeFokus(r);
  });
}
steuerung.bei('ok', () => {
  nutztTasten = true;
  const jetzt = document.activeElement;
  if (jetzt instanceof HTMLButtonElement && sichtbareKnoepfe().includes(jetzt)) jetzt.click();
  else if (tippModus) tippModus();
  else bewegeFokus('runter');
});
steuerung.bei('zurueck', () => {
  if (!$('ebene').hidden) return;
  if (zurueckAktion) zurueckAktion();
  else zurSammlung();
});

// ============================================================
//  START
// ============================================================

const werkstatt = richteWerkstattEin({
  $, html, warte, spiele, vorlesen, kannVorlesen, meins, speichern, leiste, wechsleAnsicht, fokusErstes,
  nachAufraeumen: (fn) => aufraeumen.push(fn),
  setzeTippModus: (fn) => { tippModus = fn; aufraeumen.push(() => { tippModus = null; }); },
  zeigeStart: zeigeThemen,
  klasse: () => einst.klasse,
  sterneDazu: (n) => { stand.sterne += n; },
});

const zurSammlung = richteHausknopfEin($('haus'), { speichern: speichereRunde });
$('zurueck').addEventListener('click', () => zurueckAktion?.());
document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => setzeOptik(b.dataset.optik)));
$('klang').addEventListener('click', () => {
  einst.klang = !einst.klang;
  klangAn(einst.klang);
  $('klang').setAttribute('aria-pressed', String(einst.klang));
  $('klang').textContent = einst.klang ? '🔊' : '🔇';
  speichern();
});
$('klang').setAttribute('aria-pressed', String(einst.klang));
$('klang').textContent = einst.klang ? '🔊' : '🔇';
addEventListener('pointerdown', () => { nutztTasten = false; }, { capture: true });

setzeOptik(einst.optik);
zeigeThemen();
const offen = ladeZwischenstand(GAME_ID);
if (offen && offen.player === spieler.id) frageWeiterspielen(offen);
