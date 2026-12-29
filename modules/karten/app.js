// ============================================================
//  KARTENSPIELE – Rahmen für alle Kartenspiele
//  Auswahlfenster, Menü je Spiel, Regeln, Tutorial, Pause, Ergebnis, Speichern.
//
//  Ein Kartenspiel (Datei in spiele/) ist ein Objekt mit:
//    id, name, kurz, symbol: [karte, karte, karte]     fürs Auswahlfenster
//    stufen: [[1, 'Leicht', 'klein'], …], stufenText: { 1: '…' }
//    regeln: ['<b>…</b> …'] oder (hausregeln) => ['…']
//    hausregeln: [{ id, name, text, standard, wahl: [[wert, 'Beschriftung'], …], ohneUeblich?, mehrere? }]   optional, gibt es im Menü zur Auswahl.
//      mehrere: jede Möglichkeit einzeln an- und abwählbar, der Wert ist dann eine Liste, z. B. ['damen', 'buben'].
//      Das Spiel bekommt sie als k.einst.regeln = { id: wert }. Eine angefangene Partie behält ihre Regeln.
//    tutorial: [{ text, lade?, zeige?: [karten oder 'p:platz'], erlaubt?: (aktion) => bool }]
//      ohne erlaubt gibt es einen Weiter-Knopf, sonst geht es mit dem richtigen Zug weiter
//    neuText, neuFrage, dauerhaft                      optional, siehe blackjack.js
//    uebersicht: { knopf, titel, text, zeilen: [[name, text, karten, wie viele davon zählen]] }   optional, Spickzettel im Menü und mit k.uebersicht(zeile)
//    hinten: true                                      optional, steht erst unter „Weitere Spiele“
//    erstelle(k) → { neu({ vonVorn }), lade(daten), merke(), kurz(daten), groesse(), beende(),
//                    tippe(id, platz), greife(id), lege(ids, punkt), zurueck(), tipp(), knopf(id) }
//  Computergegner bekommen in ihrer Denkfunktion nur, was sie sehen dürfen:
//  ihre eigenen Karten und was offen auf dem Tisch liegt.
//
//  Gemeinsames Format (wie alle Module):
//   Start:  ?game=karten&mode=solo&difficulty=1-5&lang=de&player=<profil>&ansicht=kacheln|liste|dos
//           optional &spiel=solitaer springt direkt ins Menü eines Spiels
//   Speicher: spielesammlung.v1.karten
//     highscores  wie überall, zusätzlich mit "spiel": "solitaer" (die besten 10 je Spiel)
//     fortschritt.spieler[<profil>][<spiel>] = { spiele, siege, sterne, bestes: { "<art>-<stufe>": zahl }, … }
//     fortschritt.einstellungen = { klang, favoriten: { <profil>: ['maumau', …] }, stufen: { solitaer: 1, … }, hausregeln: { maumau: { bube: 'immer', … } } }
//   Zwischenstand: spielesammlung.v1._laufend.karten
//     daten = { partien: { "<profil>|<spiel>": { gespeichert, stufe, regeln, partie } } }   ein Platz je Kind und Spiel
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeSpielstand, speichereSpielstand, ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert } from '../../js/storage.js';
import { erstelleSteuerung } from '../../js/input.js';
import { alleProfile, profil, GAST } from '../../js/profile.js';
import { richteVollbildEin } from '../../js/vollbild.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import * as klang from '../../js/minispiele/klang.js';
import { ladeDeck, bildVon } from './kartenbilder.js';
import { karte } from './deck.js';
import { erstelleTisch } from './tisch.js';
import { SPIELE, KOMMT_BALD } from './spiele/index.js';

const GAME_ID = 'karten';
const OPTIKEN = { comic: 'Comic', edel: 'Edel', dos: 'DOS' };
const $ = (id) => document.getElementById(id);
const html = (t) => String(t).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const avatar = (p) => `<span class="avatar" style="--farbe:${html(p.farbe)}">${html(p.symbol)}</span>`;

const start = leseStartParameter();
const ich = profil(start.player);
const steuerung = erstelleSteuerung();

// ---------- Spielstand ----------
const stand = ladeSpielstand(GAME_ID);
stand.fortschritt.spieler ??= {};
const einst = (stand.fortschritt.einstellungen ??= {});
einst.klang ??= true;
einst.stufen ??= {};
einst.hausregeln ??= {};
einst.favoriten ??= {};             // { <profil>: ['maumau', …] }
const startStufe = start.difficulty >= 4 ? 3 : start.difficulty >= 3 ? 2 : 1;
klang.klangAn(einst.klang);

const speichern = () => speichereSpielstand(GAME_ID, stand);
function werte(p, spielId) {
  const alle = (stand.fortschritt.spieler[p.id] ??= {});
  const w = (alle[spielId] ??= {});
  for (const n of ['spiele', 'siege', 'sterne']) w[n] ??= 0;
  w.bestes ??= {};
  return w;
}

const platz = (spielId) => `${ich.id}|${spielId}`;
const partien = () => ladeZwischenstand(GAME_ID)?.daten.partien ?? {};
function setzePartie(spielId, eintrag) {
  const alle = partien();
  if (eintrag) alle[platz(spielId)] = eintrag; else delete alle[platz(spielId)];
  if (Object.keys(alle).length) speichereZwischenstand(GAME_ID, { partien: alle }, ich.id);
  else loescheZwischenstand(GAME_ID);
}

// ---------- Zustand ----------
let optik = { kacheln: 'comic', liste: 'edel', dos: 'dos' }[start.ansicht] ?? 'comic';
let modus = 'auswahl';        // auswahl | menue | spiel | pause | ende
let spiel = null, partie = null;
let lernen = null;            // { nr, wartet } im Tutorial

const stufeVon = (s) => (s.stufen.some(([n]) => n === einst.stufen[s.id]) ? einst.stufen[s.id] : startStufe);

/** Gewählte Hausregeln eines Spiels. Unbekannte oder fehlende Werte fallen auf den Standard zurück. */
function hausregelnVon(s, gewaehlt = einst.hausregeln[s.id] ?? {}) {
  return Object.fromEntries((s.hausregeln ?? []).map((h) => {
    const g = gewaehlt[h.id];
    if (h.mehrere) return [h.id, Array.isArray(g) ? h.wahl.map(([w]) => w).filter((w) => g.includes(w)) : h.standard];
    return [h.id, h.wahl.some(([w]) => w === g) ? g : h.standard];
  }));
}
const eigeneRegeln = (s) => (s.hausregeln ?? []).filter((h) => String(hausregelnVon(s)[h.id]) !== String(h.standard)).length;

const TOENE = {
  karte: () => klang.rauschen({ freq: 2600, guete: 0.8, dauer: 0.05, laut: 0.1 }),
  legen: () => { klang.rauschen({ freq: 1500, guete: 0.9, dauer: 0.06, laut: 0.14 }); },
  ablage: () => klang.melodie([660, 990], 0.06, { dauer: 0.12, typ: optik === 'dos' ? 'square' : 'triangle', laut: optik === 'dos' ? 0.035 : 0.08 }),
  mischen: () => { for (let i = 0; i < 9; i++) klang.rauschen({ freq: 2200 + (i % 3) * 300, guete: 0.8, dauer: 0.04, laut: 0.07, nach: i * 0.055 }); },
  nein: () => klang.ton({ freq: 220, bis: 160, dauer: 0.14, typ: optik === 'dos' ? 'square' : 'sine', laut: optik === 'dos' ? 0.04 : 0.1 }),
  jeton: () => { klang.ton({ freq: 2100, dauer: 0.05, typ: 'triangle', laut: 0.06 }); klang.ton({ freq: 2700, dauer: 0.06, typ: 'triangle', laut: 0.05, nach: 0.04 }); },
  klopfen: () => { for (const nach of [0, 0.16]) klang.rauschen({ freq: 260, guete: 1.4, dauer: 0.09, laut: 0.4, nach }); },
  gewinn: () => klang.melodie([660, 880, 1175], 0.09, { dauer: 0.16, typ: optik === 'dos' ? 'square' : 'triangle', laut: optik === 'dos' ? 0.04 : 0.09 }),
};
const klinge = (art) => { if (TOENE[art]) TOENE[art](); else klang.gemeinsam(art, optik); };

// ---------- Meldung ----------
let meldungUhr = 0;
function melde(text, klein = '', dauer = 1.4) {
  const m = $('meldung');
  m.hidden = true;
  void m.offsetWidth;
  m.innerHTML = html(text) + (klein ? `<small>${html(klein)}</small>` : '');
  m.hidden = false;
  clearTimeout(meldungUhr);
  meldungUhr = setTimeout(() => { m.hidden = true; }, dauer * 1000);
}

// ============================================================
//  TISCH UND SCHNITTSTELLE FÜR DIE SPIELE
// ============================================================
const tisch = erstelleTisch($('tisch'), {
  tippe: (id, p) => { if (modus === 'spiel') partie?.tippe?.(id, p); },
  greife: (id) => (modus === 'spiel' ? partie?.greife?.(id) : null),
  lege: (ids, p) => { if (modus === 'spiel') partie?.lege?.(ids, p); },
});

function schnittstelle(s) {
  return {
    tisch, klinge, melde, speichern,
    get einst() { return { stufe: partieStufe, regeln: partieRegeln }; },
    get lernt() { return !!lernen; },
    get gefragt() { return !!lernen && !!s.tutorial[lernen.nr].erlaubt; },      // Tutorial: ist gerade ein Zug gefragt?
    get meins() { return werte(ich, s.id); },
    laeuft: () => modus === 'spiel',
    werte: (liste) => { $('schilder').innerHTML = liste.map(([n, w]) => `<div class="schild"><span class="name">${html(n)}</span><b>${html(w)}</b></div>`).join(''); },
    zurueckMoeglich: (ja) => { $('zurueck-knopf').disabled = !ja; },
    tippMoeglich: (ja) => { $('tipp-knopf').hidden = !ja; },
    auflage: (inhalt) => { $('auflage').innerHTML = inhalt; },
    knoepfe: (liste) => {
      $('leiste').innerHTML = liste.map((b) => `<button type="button" class="${b.klasse ?? `gross${b.haupt ? ' haupt' : ''}`}" data-knopf="${b.id}" ${b.name ? `aria-label="${b.name}"` : ''} ${b.aus ? 'disabled' : ''}>${b.html ?? html(b.text)}</button>`).join('');
      zeigeZiele();
    },
    merke: merkePartie,
    vergiss: () => { if (!lernen) setzePartie(s.id, null); },
    zaehle: (ergebnis) => { const w = werte(ich, s.id); w.spiele++; if (ergebnis > 0) w.siege++; },
    sterne: (n) => { werte(ich, s.id).sterne += n; stand.sterne += n; melde('★'.repeat(Math.min(5, n)), n === 1 ? 'Ein neuer Stern!' : `${n} neue Sterne!`, 1.8); },
    highscore: (punkte) => merkeHighscore(s, punkte),
    ende: (e) => zeigeEnde(s, e),
    uebersicht: (zeile = -1) => { setzeModus('pause'); merkePartie(); zeigeUebersicht(zeile); },     // hält das Spiel an
    // Tutorial: welcher Zug ist gerade gefragt?
    darf(a, still = false) {
      if (!lernen) return true;
      const ja = !lernen.wartet && !!s.tutorial[lernen.nr].erlaubt?.(a);
      if (!ja && !still) { klinge('nein'); $('lehrer').animate([{ scale: 1 }, { scale: 1.03 }, { scale: 1 }], 220); }
      return ja;
    },
    getan(a, warte = false) {
      if (!lernen) return;
      if (warte) { lernen.wartet = true; $('lehrer').classList.add('wartet'); } else lerneWeiter();
    },
    weiterLernen: () => { if (lernen?.wartet) lerneWeiter(); },
  };
}
let partieStufe = 1, partieRegeln = {};

function merkeHighscore(s, punkte) {
  if (!(punkte > 0)) return;
  const meine = stand.highscores.filter((h) => h.spiel === s.id), rest = stand.highscores.filter((h) => h.spiel !== s.id);
  const eintrag = { punkte, name: ich.name, modus: 'solo', schwierigkeit: partieStufe, datum: new Date().toISOString().slice(0, 10), spiel: s.id };
  // Bei fortlaufenden Punkten zählt nur der höchste Stand je Kind
  const andere = s.dauerhaft ? meine.filter((h) => h.name !== ich.name || h.punkte > punkte) : meine;
  stand.highscores = [...rest, ...[...andere, eintrag].sort((a, b) => b.punkte - a.punkte).slice(0, 10)];
}

function merkePartie() {
  if (!spiel || lernen || (modus !== 'spiel' && modus !== 'pause')) return;
  const daten = partie?.merke();
  if (daten) setzePartie(spiel.id, { gespeichert: new Date().toISOString(), stufe: partieStufe, regeln: partieRegeln, partie: daten });
}

// ============================================================
//  ANSICHTEN
// ============================================================
let ebeneNeu = null;
function zeigeEbene(baue) {
  ebeneNeu = () => { $('ebene').innerHTML = baue(); };
  ebeneNeu();
  $('ebene').hidden = false;
  $('ebene').scrollTop = 0;
}
function versteckeEbene() {
  $('ebene').hidden = true;
  $('ebene').innerHTML = '';
  ebeneNeu = null;
}

function setzeModus(m) {
  modus = m;
  const im = m === 'spiel' || m === 'pause';
  document.body.classList.toggle('im-spiel', im);
  document.body.dataset.spiel = spiel?.id ?? '';
  $('pause-knopf').hidden = !im || !!lernen;
  $('schilder').hidden = !im;
  $('zurueck-knopf').hidden = !im || !!lernen || !partie?.zurueck;
  if (!im) $('tipp-knopf').hidden = true;
  $('hud-titel').hidden = im;
  $('hud-titel').textContent = spiel && m !== 'auswahl' ? spiel.name : 'Kartenspiele';
  if (!im) { $('leiste').innerHTML = ''; $('lehrer').hidden = true; }
  $('meldung').hidden = true;
  baueHintergrund();
}

function raeumeAb() {
  partie?.beende?.();
  partie = null;
  lernen = null;
  tisch.leer();
  $('auflage').innerHTML = '';
}

const minikarten = (karten) => `<span class="mini">${karten.map((k) => `<img src="${bildVon(optik, k)}" alt="" draggable="false">`).join('')}</span>`;

// Ohne eigene Favoriten stehen alle Spiele vorn, die nicht mit „hinten“ markiert sind.
const stehtVorn = (s) => (einst.favoriten[ich.id]?.length ? einst.favoriten[ich.id].includes(s.id) : !s.hinten);
let waehltFavoriten = false, zeigtWeitere = false;
function schalteFavorit(id) {
  const vorn = SPIELE.filter(stehtVorn).map((s) => s.id);
  einst.favoriten[ich.id] = vorn.includes(id) ? vorn.filter((x) => x !== id) : [...vorn, id];
  speichern();
  ebeneNeu();
  $('ebene').querySelector(`[data-spiel="${id}"]`)?.focus({ preventScroll: true });
}

function zeigeAuswahl() {
  waehltFavoriten = zeigtWeitere = false;
  merkePartie();
  raeumeAb();
  spiel = null;
  setzeModus('auswahl');
  zeigeEbene(() => {
    const offen = partien();
    const vorn = SPIELE.filter(stehtVorn), andere = SPIELE.filter((s) => !stehtVorn(s));
    const kacheln = (liste) => `<div class="spielwahl">${liste.map((s) => {
        const w = stand.fortschritt.spieler[ich.id]?.[s.id];
        const p = offen[platz(s.id)];
        const zeile = s.dauerhaft && w?.punkte ? `${w.punkte.toLocaleString('de-DE')} Punkte` : p ? '▶ Angefangenes Spiel' : w?.sterne ? `★ ${w.sterne}` : '';
        return `<button type="button" class="spielkachel" data-spiel="${s.id}" ${s === vorn[0] ? 'data-standard' : ''} ${waehltFavoriten ? `aria-pressed="${stehtVorn(s)}"` : ''}>
          ${waehltFavoriten ? `<i class="stern" aria-hidden="true">${stehtVorn(s) ? '★' : '☆'}</i>` : ''}${minikarten(s.symbol)}<b>${html(s.name)}</b><span>${html(s.kurz)}</span><small>${zeile}</small></button>`;
      }).join('')}</div>`;
    return `
    <div class="karte breit">
      <h1>Kartenspiele</h1>
      <p class="untertitel">${waehltFavoriten ? 'Tippe an, was vorn stehen soll. Alles andere liegt dahinter.' : `Was möchtest du spielen, ${html(ich.name)}?`}</p>
      ${kacheln(waehltFavoriten ? SPIELE : vorn)}
      ${zeigtWeitere ? `<h3 class="weitere">Weitere Spiele</h3>${kacheln(andere)}` : ''}
      <div class="reihe">
        ${andere.length && !waehltFavoriten ? `<button type="button" class="gross klein" data-aktion="weitere">${zeigtWeitere ? 'Weniger zeigen' : `Weitere Spiele (${andere.length})`}</button>` : ''}
        <button type="button" class="gross klein ${waehltFavoriten ? 'haupt' : ''}" data-aktion="favoriten">${waehltFavoriten ? 'Fertig' : '☆ Favoriten wählen'}</button>
      </div>
      ${KOMMT_BALD.length ? `<p class="bald"><b>Kommt bald:</b> ${KOMMT_BALD.map(html).join(' · ')}</p>` : ''}
    </div>`;
  });
}

function zeigeMenue() {
  merkePartie();
  raeumeAb();
  setzeModus('menue');
  const s = spiel;
  zeigeEbene(() => {
    const offen = partien()[platz(s.id)], stufe = stufeVon(s);
    const neu = offen && s.dauerhaft ? `<button type="button" class="gross" data-aktion="vonvorn">${html(s.neuText)}</button>`
      : `<button type="button" class="gross ${offen ? '' : 'haupt'}" data-aktion="los" ${offen ? '' : 'data-standard'}>${offen ? 'Neues Spiel' : 'Los geht’s!'}</button>`;
    return `
    <div class="karte">
      ${minikarten(s.symbol)}
      <h1>${html(s.name)}</h1>
      <p class="untertitel">${html(s.kurz)}</p>
      ${offen ? `<div class="reihe"><button type="button" class="gross haupt" data-aktion="fortsetzen" data-standard>▶ Weiterspielen
        <small>${html(s.erstelle(schnittstelle(s)).kurz(offen.partie))}${s.dauerhaft ? '' : ` · ${html(s.stufen.find(([n]) => n === offen.stufe)?.[1] ?? '')}`} · ${wannGespeichert(offen.gespeichert)}</small></button></div>` : ''}
      <div class="wahl"><span class="wahl-titel">Stufe</span><div class="segment">${s.stufen.map(([n, t, klein]) => `
        <button type="button" data-stufe="${n}" aria-pressed="${n === stufe}">${t}<small>${klein}</small></button>`).join('')}</div></div>
      <p class="erklaerung">${html(s.stufenText[stufe])}</p>
      <div class="reihe">${neu}</div>
      <div class="reihe">
        <button type="button" class="gross klein" data-aktion="tutorial">Tutorial</button>
        <button type="button" class="gross klein" data-aktion="regeln">Regeln</button>
        ${s.uebersicht ? `<button type="button" class="gross klein" data-aktion="uebersicht">${html(s.uebersicht.knopf)}</button>` : ''}
        ${s.hausregeln ? `<button type="button" class="gross klein" data-aktion="hausregeln">Hausregeln${eigeneRegeln(s) ? ` (${eigeneRegeln(s)} geändert)` : ''}</button>` : ''}
        <button type="button" class="gross klein" data-aktion="erfolge">Erfolge</button>
        <button type="button" class="gross klein" data-aktion="auswahl">← Alle Spiele</button>
      </div>
    </div>`;
  });
}

const zurueckZiel = () => (modus === 'pause' ? 'pause' : 'menue');

function zeigeRegeln() {
  zeigeEbene(() => `
    <div class="karte">
      <h2>So geht ${html(spiel.name)}</h2>
      <ul class="anleitung">${(typeof spiel.regeln === 'function' ? spiel.regeln(modus === 'pause' ? partieRegeln : hausregelnVon(spiel)) : spiel.regeln).map((t) => `<li>${t}</li>`).join('')}</ul>
      <div class="reihe">
        <button type="button" class="gross haupt" data-aktion="${zurueckZiel()}" data-standard>Zurück</button>
        ${modus === 'pause' ? '' : '<button type="button" class="gross" data-aktion="tutorial">Tutorial starten</button>'}
      </div>
    </div>`);
}

/** Spickzettel, z. B. die Reihenfolge der Pokerblätter. zeile: die eigene hervorheben. */
function zeigeUebersicht(zeile = -1) {
  const u = spiel.uebersicht, ziel = modus === 'pause' ? 'weiter' : 'menue';
  zeigeEbene(() => `
    <div class="karte uebersicht">
      <h2>${html(u.titel)}</h2>
      <p class="untertitel">${html(u.text)}</p>
      <ol>${u.zeilen.map(([name, text, karten, zaehlt = karten.length], i) => `<li class="${i === zeile ? 'meins' : ''}">
        <span class="kartenreihe">${karten.map((k, n) => `<img src="${bildVon(optik, k)}" alt="" draggable="false" class="${n < zaehlt ? '' : 'egal'}">`).join('')}</span>
        <span><b>${html(name)}</b>${i === zeile ? '<em>Das hast du gerade</em>' : ''}<small>${html(text)}</small></span></li>`).join('')}</ol>
      <div class="reihe"><button type="button" class="gross haupt" data-aktion="${ziel}" data-standard>${ziel === 'weiter' ? '▶ Weiterspielen' : 'Zurück'}</button></div>
    </div>`);
}

function zeigeHausregeln() {
  zeigeEbene(() => {
    const r = hausregelnVon(spiel);
    return `
    <div class="karte">
      <h2>Hausregeln für ${html(spiel.name)}</h2>
      <p class="untertitel">So spielt ihr zu Hause? Die Auswahl gilt ab dem nächsten neuen Spiel.</p>
      ${spiel.hausregeln.map((h) => `<div class="hausregel"><b>${html(h.name)}</b><p>${html(h.text)}</p>
        <div class="segment${h.mehrere ? ' mehrere' : ''}" role="group" aria-label="${html(h.name)}">${h.wahl.map(([w, t], i) => `
          <button type="button" data-regel="${h.id}" data-nr="${i}" aria-pressed="${h.mehrere ? r[h.id].includes(w) : r[h.id] === w}">${html(t)}${(h.mehrere ? h.standard.includes(w) : w === h.standard) && !h.ohneUeblich ? '<small>üblich</small>' : ''}</button>`).join('')}</div></div>`).join('')}
      <div class="reihe">
        <button type="button" class="gross haupt" data-aktion="menue" data-standard>Fertig</button>
        <button type="button" class="gross" data-aktion="standardregeln" ${eigeneRegeln(spiel) ? '' : 'disabled'}>Alles wie üblich</button>
      </div>
    </div>`;
  });
}
function standardregeln() {
  delete einst.hausregeln[spiel.id];
  speichern();
  ebeneNeu?.();
}

const BESTES = { punkte: 'Meiste Punkte', zuege: 'Wenigste Züge' };
function zeigeErfolge() {
  zeigeEbene(() => {
    const zeilen = [...alleProfile(), GAST].map((p) => [p, stand.fortschritt.spieler[p.id]?.[spiel.id]]).filter(([, w]) => w?.spiele)
      .map(([p, w]) => `<tr><td>${avatar(p)} ${html(p.name)}</td><td>${w.spiele}</td><td>${w.siege}</td><td>★ ${w.sterne}</td>${spiel.dauerhaft ? `<td>${(w.rekord ?? 1000).toLocaleString('de-DE')}</td>` : ''}</tr>`).join('');
    const b = werte(ich, spiel.id).bestes;
    const bestes = spiel.stufen.flatMap(([n, t]) => Object.entries(BESTES).filter(([a]) => b[`${a}-${n}`] != null).map(([a, text]) => `<tr><td>${t}: ${text}</td><td><b>${b[`${a}-${n}`]}</b></td></tr>`)).join('');
    return `
    <div class="karte">
      <h2>Erfolge bei ${html(spiel.name)}</h2>
      ${zeilen ? `<table class="tabelle"><tr><th></th><th>Runden</th><th>Gewonnen</th><th>Sterne</th>${spiel.dauerhaft ? '<th>Rekord</th>' : ''}</tr>${zeilen}</table>` : '<p>Noch nichts gespielt, leg los!</p>'}
      ${bestes ? `<p>Deine Bestwerte, ${html(ich.name)}:</p><table class="tabelle">${bestes}</table>` : ''}
      <div class="reihe"><button type="button" class="gross haupt" data-aktion="menue" data-standard>Zurück</button></div>
    </div>`;
  });
}

function zeigePause() {
  if (lernen || (modus !== 'spiel' && modus !== 'pause')) return;
  setzeModus('pause');
  merkePartie();
  zeigeEbene(() => `
    <div class="karte">
      <h2>Pause</h2>
      <div class="reihe"><button type="button" class="gross haupt" data-aktion="weiter" data-standard>▶ Weiter</button></div>
      <div class="reihe">
        <button type="button" class="gross klein" data-aktion="${spiel.neuFrage ? 'vonvorn' : 'los'}">${html(spiel.neuText ?? 'Neu starten')}</button>
        <button type="button" class="gross klein" data-aktion="regeln">Regeln</button>
        <button type="button" class="gross klein" data-aktion="menue">Menü</button>
        <button type="button" class="gross klein" data-aktion="auswahl">Alle Spiele</button>
      </div>
    </div>`);
}

function frageVonVorn() {
  zeigeEbene(() => `
    <div class="karte">
      <h2>Wirklich von vorn?</h2>
      <p>${html(spiel.neuFrage)}</p>
      <div class="reihe">
        <button type="button" class="gross haupt" data-aktion="${zurueckZiel()}" data-standard>Nein, zurück</button>
        <button type="button" class="gross" data-aktion="neustart">Ja, neu starten</button>
      </div>
    </div>`);
}

function zeigeEnde(s, { sieg, titel, text = '', zahlen = [], sterne = 0, bestes = [], punkte = 0 }) {
  const w = werte(ich, s.id);
  w.spiele++;
  if (sieg) w.siege++;
  w.sterne += sterne;
  stand.sterne += sterne;
  let rekord = '';
  for (const [art, zahl, name, kleiner] of bestes) {
    const id = `${art}-${partieStufe}`, alt = w.bestes[id];
    if (alt != null && (kleiner ? zahl >= alt : zahl <= alt)) continue;
    w.bestes[id] = zahl;
    if (alt != null) rekord ||= `Neuer Rekord: ${name}!`;
  }
  merkeHighscore(s, punkte);
  speichern();
  setzeModus('ende');
  zeigeEbene(() => `
    <div class="karte">
      <h2>${html(titel)}</h2>
      <div class="ergebnis-sterne">${'★'.repeat(sterne)}<span class="leer">${'★'.repeat(3 - sterne)}</span></div>
      ${text ? `<p>${html(text)}</p>` : ''}
      <div class="zahlen">${zahlen.map(([z, t]) => `<div><b>${html(z)}</b><span>${html(t)}</span></div>`).join('')}</div>
      ${rekord ? `<p><b>${html(rekord)}</b></p>` : ''}
      <div class="reihe">
        <button type="button" class="gross haupt" data-aktion="los" data-standard>Nochmal</button>
        <button type="button" class="gross" data-aktion="menue">Menü</button>
        <button type="button" class="gross" data-aktion="auswahl">Alle Spiele</button>
      </div>
    </div>`);
}

// ---------- Spielen ----------
function betrete(stufe, regeln = hausregelnVon(spiel)) {
  partieStufe = stufe;
  partieRegeln = regeln;
  partie = spiel.erstelle(schnittstelle(spiel));
  setzeModus('spiel');
  versteckeEbene();
  $('tipp-knopf').hidden = !partie.tipp || !!lernen;
  $('zurueck-knopf').disabled = true;
  $('auflage').innerHTML = '';
  $('leiste').innerHTML = '';
}
function neuesSpiel({ vonVorn = false } = {}) {
  const stufe = modus === 'pause' ? partieStufe : stufeVon(spiel);
  raeumeAb();
  setzePartie(spiel.id, null);
  betrete(stufe);
  partie.neu({ vonVorn });
  merkePartie();
}
function setzeFort() {
  const p = partien()[platz(spiel.id)];
  if (!p) { zeigeMenue(); return; }
  betrete(spiel.dauerhaft ? stufeVon(spiel) : p.stufe, hausregelnVon(spiel, p.regeln ?? {}));
  try { partie.lade({ ...p.partie, sofort: true }); } catch (e) { console.warn(e); neuesSpiel(); }
}
function weiter() {
  setzeModus('spiel');
  versteckeEbene();
  $('tipp-knopf').hidden = !partie.tipp || !!lernen;
  partie.groesse();
  if (lernen) tisch.leuchte(spiel.tutorial[lernen.nr].zeige ?? []);
}

// ---------- Tutorial ----------
function starteTutorial() {
  merkePartie();
  raeumeAb();
  lernen = { nr: -1 };
  betrete(1, hausregelnVon(spiel, {}));
  lerneWeiter();
}
function lerneWeiter() {
  lernen.nr++;
  lernen.wartet = false;
  const schritte = spiel.tutorial, s = schritte[lernen.nr];
  if (!s) { zeigeMenue(); return; }
  const letzter = lernen.nr === schritte.length - 1;
  $('lehrer').classList.remove('wartet');
  $('lehrer').innerHTML = `
    <img src="${bildVon(optik, karte(0, 13))}" alt="">
    <div class="lehrer-text"><small>Schritt ${lernen.nr + 1} von ${schritte.length}</small><p>${html(s.text)}</p></div>
    <div class="lehrer-knoepfe">
      ${s.erlaubt ? '' : `<button type="button" class="gross haupt" data-lehrer="${letzter ? 'fertig' : 'weiter'}" data-standard>${letzter ? 'Fertig' : 'Weiter'}</button>`}
      ${letzter ? '' : '<button type="button" class="gross klein" data-lehrer="ende">Beenden</button>'}
    </div>`;
  $('lehrer').hidden = false;
  setzeFlaeche();
  if (s.lade) partie.lade({ st: s.lade, sofort: true }); else partie.groesse();
  tisch.leuchte(s.zeige ?? []);
  zeigeZiele();
}
$('lehrer').addEventListener('click', (e) => {
  const a = e.target.closest('[data-lehrer]')?.dataset.lehrer;
  if (!a) return;
  klinge('klick');
  if (a === 'weiter') lerneWeiter(); else zeigeMenue();
});
/** Im Tutorial den gefragten Knopf hervorheben (z. B. „Stehen“). */
function zeigeZiele() {
  const erlaubt = lernen && !lernen.wartet && spiel?.tutorial[lernen.nr]?.erlaubt;
  for (const b of $('leiste').querySelectorAll('[data-knopf]')) {
    const id = b.dataset.knopf;
    const a = /^j\d/.test(id) ? { art: 'setzen', wert: Number(id.slice(1)) } : { art: id };
    b.classList.toggle('leuchtet', !!erlaubt && !!erlaubt(a));
  }
}

// ============================================================
//  OPTIK UND GRÖSSE
// ============================================================
function baueHintergrund() {
  const t = $('tuch'), bj = spiel?.id === 'blackjack' && (modus === 'spiel' || modus === 'pause');
  document.body.classList.toggle('tisch-blackjack', bj);
  if (!bj) { t.innerHTML = ''; return; }
  const regel = partieStufe === 3 && !lernen ? 'GEBER ZIEHT BIS 17, AUCH MIT ASS' : 'GEBER ZIEHT BIS 16 UND STEHT AB 17';
  t.innerHTML = optik === 'dos'
    ? `<pre>═══════ BLACKJACK ZAHLT 3 ZU 2 ═══════\n${regel}</pre>`
    : `<svg viewBox="0 0 1000 340" aria-hidden="true"><defs><path id="b1" d="M90 60 Q500 330 910 60"/><path id="b2" d="M130 112 Q500 358 870 112"/></defs>
      <path d="M60 30 Q500 330 940 30 M130 134 Q500 384 870 134" class="linie"/>
      <text class="t1"><textPath href="#b1" startOffset="50%" text-anchor="middle">BLACKJACK ZAHLT 3 ZU 2</textPath></text>
      <text class="t2"><textPath href="#b2" startOffset="50%" text-anchor="middle">${regel}</textPath></text></svg>`;
}

function setzeFlaeche() {
  const obenRand = Math.max(50, $('hud').getBoundingClientRect().bottom) + 12;
  const unten = $('lehrer').hidden ? 8 : $('lehrer').getBoundingClientRect().height + 18;
  document.body.style.setProperty('--oben', `${obenRand}px`);
  document.body.style.setProperty('--unten', `${unten}px`);
}
function groesse() {
  setzeFlaeche();
  partie?.groesse();
  if (lernen) tisch.leuchte(spiel.tutorial[lernen.nr].zeige ?? []);
}
addEventListener('resize', groesse);

async function setzeOptik(neu) {
  optik = neu;
  document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === neu)));
  await ladeDeck(neu);
  if (optik !== neu) return;              // inzwischen wurde etwas anderes gewählt
  for (const o of Object.keys(OPTIKEN)) document.body.classList.toggle(`optik-${o}`, o === neu);
  tisch.setzeOptik(neu);
  const bild = $('lehrer').querySelector('img');
  if (bild) bild.src = bildVon(optik, karte(0, 13));
  baueHintergrund();
  ebeneNeu?.();
  groesse();
}

// ============================================================
//  BEDIENUNG
// ============================================================
const aktionen = {
  los: () => neuesSpiel(), neustart: () => neuesSpiel({ vonVorn: true }), vonvorn: frageVonVorn, fortsetzen: setzeFort, weiter,
  pause: zeigePause, menue: zeigeMenue, auswahl: zeigeAuswahl, regeln: zeigeRegeln, erfolge: zeigeErfolge, tutorial: starteTutorial,
  uebersicht: () => zeigeUebersicht(), hausregeln: zeigeHausregeln, standardregeln,
  favoriten: () => { waehltFavoriten = !waehltFavoriten; zeigtWeitere = false; ebeneNeu(); },
  weitere: () => { zeigtWeitere = !zeigtWeitere; ebeneNeu(); },
};
$('ebene').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  klang.aufwecken();
  klinge('klick');
  if (b.dataset.spiel && waehltFavoriten) schalteFavorit(b.dataset.spiel);
  else if (b.dataset.spiel) {
    spiel = SPIELE.find((s) => s.id === b.dataset.spiel);
    zeigeMenue();
  } else if (b.dataset.stufe) {
    einst.stufen[spiel.id] = Number(b.dataset.stufe);
    speichern();
    ebeneNeu?.();
    $('ebene').querySelector('[data-stufe][aria-pressed="true"]')?.focus({ preventScroll: true });
  } else if (b.dataset.regel) {
    const { regel, nr } = b.dataset;
    const h = spiel.hausregeln.find((x) => x.id === regel), oben = $('ebene').scrollTop;
    const jetzt = hausregelnVon(spiel), wahl = h.wahl[nr][0];
    einst.hausregeln[spiel.id] = { ...jetzt, [regel]: !h.mehrere ? wahl : jetzt[regel].includes(wahl) ? jetzt[regel].filter((w) => w !== wahl) : [...jetzt[regel], wahl] };
    speichern();
    ebeneNeu?.();
    $('ebene').scrollTop = oben;
    $('ebene').querySelector(`[data-regel="${regel}"][data-nr="${nr}"]`)?.focus({ preventScroll: true });
  } else aktionen[b.dataset.aktion]?.();
});
$('leiste').addEventListener('click', (e) => {
  const b = e.target.closest('[data-knopf]');
  if (!b || modus !== 'spiel') return;
  klang.aufwecken();
  const id = b.dataset.knopf;
  partie?.knopf?.(id);
  if (mitTasten) $('leiste').querySelector(`[data-knopf="${id}"]:not(:disabled)`)?.focus();
});
$('zurueck-knopf').addEventListener('click', () => { if (modus === 'spiel') partie?.zurueck?.(); });
$('tipp-knopf').addEventListener('click', () => { if (modus === 'spiel') partie?.tipp?.(); });
$('pause-knopf').addEventListener('click', () => (modus === 'pause' ? weiter() : zeigePause()));
$('tisch').addEventListener('pointerdown', () => klang.aufwecken());
document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => setzeOptik(b.dataset.optik)));
$('dreh-hinweis').addEventListener('click', () => { $('dreh-hinweis').hidden = true; });
$('ton-knopf').addEventListener('click', () => {
  einst.klang = !einst.klang;
  klang.klangAn(einst.klang);
  $('ton-knopf').setAttribute('aria-pressed', String(einst.klang));
  speichern();
});
$('ton-knopf').setAttribute('aria-pressed', String(einst.klang));

// Tastatur und Gamepad: zum nächsten Knopf oder zur nächsten Karte in der Richtung springen
let mitTasten = false;
addEventListener('pointerdown', () => { mitTasten = false; }, { capture: true });
const waehlbar = () => ($('ebene').hidden
  ? [...document.querySelectorAll('#tisch .griff, #leiste button:not(:disabled), #lehrer button')]
  : [...$('ebene').querySelectorAll('button')]);
function richtung(a) {
  mitTasten = true;
  const alle = waehlbar(), jetzt = document.activeElement;
  if (!alle.includes(jetzt)) { (alle.find((x) => x.hasAttribute('data-standard')) ?? alle[0])?.focus(); return; }
  // Bei gefächerten Karten zählt der sichtbare obere Streifen
  const mitte = (el) => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + (el.classList.contains('k') ? 14 : b.height / 2)]; };
  const [x, y] = mitte(jetzt);
  let bester = null, besterWert = Infinity;
  for (const n of alle) {
    const [nx, ny] = mitte(n);
    const vor = { hoch: y - ny, runter: ny - y, links: x - nx, rechts: nx - x }[a];
    const quer = a === 'hoch' || a === 'runter' ? Math.abs(nx - x) : Math.abs(ny - y);
    if (vor > 6 && vor + quer * 1.6 < besterWert) { besterWert = vor + quer * 1.6; bester = n; }
  }
  bester?.focus();
}
for (const a of ['hoch', 'runter', 'links', 'rechts']) steuerung.bei(a, () => richtung(a));
steuerung.bei('ok', () => {
  klang.aufwecken();
  mitTasten = true;
  const alle = waehlbar(), f = document.activeElement;
  const ziel = alle.includes(f) ? f : alle.find((x) => x.hasAttribute('data-standard'));
  if (!ziel) return;
  if (ziel.matches('button')) ziel.click(); else tisch.waehle(ziel);
});
steuerung.bei('zurueck', () => {
  if (lernen) zeigeMenue();
  else if (modus === 'spiel') zeigePause();
  else if (modus === 'pause') weiter();
  else if (modus === 'menue' || modus === 'ende') zeigeAuswahl();
});
steuerung.bei('extra', () => { if (!$('tipp-knopf').hidden) $('tipp-knopf').click(); });
steuerung.bei('wechseln', () => { if (!$('zurueck-knopf').hidden) $('zurueck-knopf').click(); });

richteVollbildEin($('vollbild'));
richteHausknopfEin($('haus'), { speichern: merkePartie });

// ---------- Los ----------
const direkt = new URLSearchParams(location.search).get('spiel');
await setzeOptik(optik);
spiel = SPIELE.find((s) => s.id === direkt) ?? null;
if (spiel) zeigeMenue(); else zeigeAuswahl();
setzeFlaeche();
