// ============================================================
//  MINISPIELE – gemeinsamer Rahmen für Darts, Billard, Kicker
//
//  Kümmert sich um alles, was bei jedem Spiel gleich ist:
//  Leinwand, Anzeige oben, Haus-Knopf, Optik, Ton, Vollbild, Startmenü,
//  Mitspieler, Pause, „Weiterspielen?“, Ergebnis und Speichern.
//  Ein Modul liefert nur noch seine Regeln und Bilder:
//
//    const r = erstelleRahmen({
//      gameId: 'darts', name: 'Darts', untertitel: { comic, edel, dos },
//      gegner: ['allein', 'computer', 'zuzweit'],     // was zur Wahl steht
//      standard: { … },                               // eigene Einstellungen
//      menue: [{ id, titel, optionen: (e) => [[wert, text, klein]], wenn: (e) => true, text: (e) => '' }],
//      anleitung: () => ['<b>…</b> …'],
//      neu() {},                 // neue Partie anlegen
//      merke() {},               // laufende Partie als JSON (oder null)
//      setzeFort(daten) {},      // gemerkte Partie laden
//      kurz(daten) {},           // ein Satz für „Weiterspielen“
//      rechne(dt) {},            // läuft nur, während gespielt wird
//      zeichne(g, { optik, bw, bh, flaeche, uhr }) {},
//      groesse() {},             // optional: Bildschirm gedreht o. Ä.
//      // Alles Weitere ist freiwillig:
//      computer: (einst) => ({ name, symbol, farbe }),   // eigener Computergegner statt „Computer“
//      siegSterne: (einst) => 1,                         // Sterne für einen Sieg gegen ihn (sonst die Stufe)
//      ohneStufe: true,                                  // keine Zeile „Leicht/Mittel/Schwer“
//      hilfeSeiten: (einst) => [{ id, titel, inhalt: ['<b>…</b> …'], aktiv }],   // „So geht’s“ mit mehreren Seiten
//      hilfeName: 'Regeln & Bedienung',                  // Name dafür (sonst „So geht’s“)
//    });
//    Ein menue-Eintrag { id, titel, schalter: [[einstellung, text]] } zeigt An/Aus-Schalter, auch in der Pause.
//    r.starte();
//
//  Gemeinsames Format (wie alle Module):
//   Start:  ?game=<id>&mode=solo|zuzweit&difficulty=1-5&lang=de&player=<profil>&ansicht=kacheln|liste|dos
//           ansicht → Start-Optik: Kacheln → Comic, Liste → Edel, DOS → DOS
//           difficulty 1–2 → Leicht, 3 → Mittel, 4–5 → Schwer (nur beim ersten Start)
//   Speicher: spielesammlung.v1.<id>
//     highscores, sterne           wie überall
//     fortschritt.spieler[<id>]    { spiele, siege, niederlagen, remis, sterne, bestes: { "<art>": zahl } }
//     fortschritt.einstellungen    zuletzt gewählte Einstellungen
//   Zwischenstand: spielesammlung.v1._laufend.<id>
//     daten = { einst, spieler: [ …Profile ], partie: … }
// ============================================================

import { leseStartParameter } from '../launch.js';
import { ladeSpielstand, speichereSpielstand, neuerHighscore, ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert } from '../storage.js';
import { erstelleSteuerung } from '../input.js';
import { alleProfile, profil, GAST } from '../profile.js';
import { richteVollbildEin } from '../vollbild.js';
import { beiUnterbrechung } from '../unterbrechung.js';
import { richteHausknopfEin } from '../hausknopf.js';
import * as klang from './klang.js';

export const STUFEN = { 1: 'Leicht', 2: 'Mittel', 3: 'Schwer' };
export const COMPUTER = Object.freeze({ id: 'computer', name: 'Computer', symbol: '🤖', farbe: '#5b6577' });
const GEGNER = { allein: 'Allein', computer: '🤖 Computer', zuzweit: '👫 Zu zweit' };
const OPTIKEN = { comic: 'Comic', edel: 'Edel', dos: 'DOS' };

export const html = (t) => String(t).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
export const avatar = (p) => `<span class="avatar" style="--farbe:${html(p.farbe)}">${html(p.symbol)}</span>`;
const sterneHtml = (n) => '★'.repeat(n) + `<span class="leer">${'★'.repeat(3 - n)}</span>`;

const GERUEST = `
  <canvas id="leinwand" aria-label="Spielfeld"></canvas>
  <header class="hud" id="hud">
    <button type="button" class="knopf" id="haus"></button>
    <button type="button" class="knopf" id="pause-knopf" aria-label="Pause" title="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 v14 M16 5 v14"/></svg></button>
    <div class="hud-titel" id="hud-titel"></div>
    <div class="schilder" id="schilder"></div>
    <div class="luecke"></div>
    <div class="optik-wahl" role="group" aria-label="Optik">${Object.entries(OPTIKEN).map(([id, n]) => `<button type="button" data-optik="${id}">${n}</button>`).join('')}</div>
    <button type="button" class="knopf" id="ton-knopf" aria-label="Ton">
      <svg class="an" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9 h4 l5 -4 v14 l-5 -4 H4 z M16 9 q2 3 0 6 M18.5 6.5 q4.5 5.5 0 11"/></svg>
      <svg class="aus" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9 h4 l5 -4 v14 l-5 -4 H4 z M16 9 l5 6 M21 9 l-5 6"/></svg>
    </button>
    <button type="button" class="knopf" id="vollbild" title="Vollbild" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9 V4 h5 M15 4 h5 v5 M20 15 v5 h-5 M9 20 H4 v-5"/></svg></button>
  </header>
  <div class="meldung" id="meldung" role="status" hidden></div>
  <div class="ebene" id="ebene" hidden></div>`;

export function erstelleRahmen(def) {
  document.body.insertAdjacentHTML('afterbegin', GERUEST);
  const $ = (id) => document.getElementById(id);
  const start = leseStartParameter();
  const GAME_ID = def.gameId;
  const hilfeName = html(def.hilfeName ?? 'So geht’s');

  // ---------- Spielstand und Einstellungen ----------
  const stand = ladeSpielstand(GAME_ID);
  stand.fortschritt.spieler ??= {};
  const einst = {
    gegner: def.gegner[0],
    stufe: start.difficulty >= 4 ? 3 : start.difficulty >= 3 ? 2 : 1,
    mitspieler: 'gast',
    klang: true,
    ...def.standard,
    ...(stand.fortschritt.einstellungen ?? {}),
  };
  if (start.mode === 'zuzweit') einst.gegner = 'zuzweit';
  klang.klangAn(einst.klang);

  const ich = profil(start.player);
  const statistik = (p) => {
    const st = (stand.fortschritt.spieler[p.id] ??= {});
    for (const k of ['spiele', 'siege', 'niederlagen', 'remis', 'sterne']) st[k] ??= 0;
    st.bestes ??= {};
    return st;
  };
  function speichern() {
    stand.fortschritt.einstellungen = { ...einst };
    speichereSpielstand(GAME_ID, stand);
  }

  // ---------- Zustand ----------
  const steuerung = erstelleSteuerung(def.steuerung);
  const r = {
    modus: 'menue',      // menue | spiel | pause | ende
    optik: { kacheln: 'comic', liste: 'edel', dos: 'dos' }[start.ansicht] ?? 'comic',
    einst, steuerung, stand,
    spieler: [ich],      // [Spieler 1, Spieler 2] – allein nur einer
    leinwand: $('leinwand'),
    flaeche: { x: 0, y: 0, w: 1, h: 1 },
    bw: 1, bh: 1,
  };
  r.meins = () => statistik(ich);
  r.name = (i) => {
    const p = r.spieler[i];
    if (!p) return '';
    const doppelt = r.spieler.length === 2 && r.spieler[0].id === r.spieler[1].id;
    return doppelt ? `Spieler ${i + 1}` : p.name;
  };
  r.istComputer = (i) => r.spieler[i]?.id === COMPUTER.id;
  const derComputer = () => ({ ...COMPUTER, ...(def.computer?.(einst) ?? {}) });

  function baueSpieler() {
    if (einst.gegner === 'allein') r.spieler = [ich];
    else if (einst.gegner === 'computer') r.spieler = [ich, derComputer()];
    else {
      const b = profil(einst.mitspieler);
      r.spieler = [ich, b.id === ich.id ? GAST : b];
    }
  }

  // ---------- Leinwand ----------
  const ctx = r.leinwand.getContext('2d');
  let mass = 1;
  function groesse() {
    r.bw = innerWidth;
    r.bh = innerHeight;
    // DOS: halbe Auflösung, das ergibt die groben Pixel
    mass = r.optik === 'dos' ? 0.5 : Math.min(devicePixelRatio || 1, 2);
    r.leinwand.width = Math.round(r.bw * mass);
    r.leinwand.height = Math.round(r.bh * mass);
    const oben = Math.max(50, $('hud').getBoundingClientRect().bottom) + 8;
    r.flaeche = { x: 10, y: oben, w: Math.max(50, r.bw - 20), h: Math.max(50, r.bh - oben - 10) };
    r.mass = mass;
    def.groesse?.();
  }
  addEventListener('resize', groesse);

  // ---------- Anzeige oben ----------
  let schilderAlt = '';
  /** werte: pro Spieler { wert, klein, bild } – dran: Nummer des Spielers am Zug (oder -1) */
  r.zeigeStand = (werte, dran = -1) => {
    const neu = werte.map((w, i) => `<div class="schild${dran === i ? ' dran' : dran >= 0 ? ' wartet' : ''}">
      ${avatar(r.spieler[i])}<span class="name">${html(r.name(i))}</span><b>${html(w.wert)}</b>${w.klein ? `<small>${html(w.klein)}</small>` : ''}${w.bild ?? ''}</div>`).join('');
    if (neu !== schilderAlt) $('schilder').innerHTML = schilderAlt = neu;
  };

  function setzeModus(m) {
    r.modus = m;
    const imSpiel = m === 'spiel' || m === 'pause';
    document.body.classList.toggle('im-spiel', imSpiel);
    $('pause-knopf').hidden = !imSpiel;
    $('schilder').hidden = m === 'menue';
    $('hud-titel').hidden = m !== 'menue';
  }

  // ---------- Meldung in der Mitte ----------
  let meldungRest = 0;
  r.melde = (text, klein = '', dauer = 1.2) => {
    $('meldung').hidden = true;
    void $('meldung').offsetWidth;   // Animation neu starten
    $('meldung').innerHTML = html(text) + (klein ? `<small>${html(klein)}</small>` : '');
    $('meldung').hidden = false;
    meldungRest = dauer;
  };
  const meldungWeg = () => { $('meldung').hidden = true; meldungRest = 0; };

  r.klinge = (art, wert) => { if (!klang.gemeinsam(art, r.optik)) def.klang?.(art, r.optik, wert); };

  // ---------- Optik ----------
  function setzeOptik(neu) {
    r.optik = neu;
    for (const o of Object.keys(OPTIKEN)) document.body.classList.toggle(`optik-${o}`, o === neu);
    document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === neu)));
    schilderAlt = '';
    groesse();
    ebeneNeu?.();
  }

  // ============================================================
  //  MENÜS
  // ============================================================
  let ebeneNeu = null;
  function zeigeEbene(baue) {
    meldungWeg();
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

  const reihe = (id, titel, optionen, aktiv, klasse = '') => `
    <div class="wahl"><span class="wahl-titel">${titel}</span>
      <div class="segment ${klasse}">${optionen.map(([wert, text, klein]) => `
        <button type="button" data-einst="${id}" data-wert="${html(wert)}" aria-pressed="${String(wert) === String(aktiv)}">${text}${klein ? `<small>${klein}</small>` : ''}</button>`).join('')}</div>
    </div>`;

  const schalter = (m) => `
    <div class="wahl"><span class="wahl-titel">${m.titel}</span>
      <div class="segment">${m.schalter.map(([id, text]) => `
        <button type="button" data-schalter="${id}" aria-pressed="${!!einst[id]}">${einst[id] ? '✓ ' : ''}${text}<small>${einst[id] ? 'an' : 'aus'}</small></button>`).join('')}</div>
    </div>`;

  const offenePartie = () => {
    const z = ladeZwischenstand(GAME_ID);
    return z?.player === ich.id && z.daten?.partie ? z : null;
  };

  function zeigeTitel() {
    setzeModus('menue');
    baueSpieler();
    def.vorschau?.();
    const offen = offenePartie();
    zeigeEbene(() => {
      const leute = [...alleProfile().filter((p) => p.id !== ich.id), GAST];
      const mit = leute.some((p) => p.id === einst.mitspieler) ? einst.mitspieler : 'gast';
      const zeilen = def.menue.filter((m) => m.wenn?.(einst) ?? true).map((m) => {
        const text = m.text?.(einst);
        if (m.schalter) return schalter(m);
        return reihe(m.id, m.titel, m.optionen(einst), einst[m.id]) + (text ? `<p class="erklaerung">${html(text)}</p>` : '');
      }).join('');
      const mitStufe = !def.ohneStufe && (einst.gegner === 'computer' || def.stufeImmer);
      return `
      <div class="karte">
        <h1>${html(def.name)}</h1>
        <p class="untertitel">${html(def.untertitel[r.optik])} · ${html(ich.name)}</p>
        ${offen ? `<div class="reihe"><button type="button" class="gross haupt" data-aktion="fortsetzen" data-standard>▶ Weiterspielen
          <small>${html(def.kurz(offen.daten.partie, offen.daten.einst))} · gemerkt ${wannGespeichert(offen.gespeichert)}</small></button></div>` : ''}
        ${reihe('gegner', 'Gegner', def.gegner.map((g) => [g, GEGNER[g]]), einst.gegner)}
        ${einst.gegner === 'zuzweit' && leute.length > 1 ? reihe('mitspieler', 'Mitspieler', leute.map((p) => [p.id, `${avatar(p)}${html(p.name)}`]), mit, 'leute') : ''}
        ${zeilen}
        ${mitStufe ? reihe('stufe', 'Stufe', Object.entries(STUFEN).map(([n, t]) => [n, t]), einst.stufe) : ''}
        ${mitStufe && def.stufenText ? `<p class="erklaerung">${html(def.stufenText(einst))}</p>` : ''}
        <div class="reihe"><button type="button" class="gross ${offen ? '' : 'haupt'}" data-aktion="los" ${offen ? '' : 'data-standard'}>${offen ? 'Neues Spiel' : 'Los geht’s!'}</button></div>
        <div class="reihe">
          <button type="button" class="gross klein" data-aktion="anleitung">${hilfeName}</button>
          <button type="button" class="gross klein" data-aktion="erfolge">Erfolge</button>
          <button type="button" class="gross klein" data-aktion="mantel">⌂ Zur Sammlung</button>
        </div>
      </div>`;
    });
  }

  let hilfeSeite = null;
  function zeigeAnleitung() {
    hilfeSeite = null;
    zeigeEbene(() => {
      const seiten = def.hilfeSeiten?.(einst) ?? null;
      const seite = seiten?.find((s) => (hilfeSeite ? s.id === hilfeSeite : s.aktiv)) ?? seiten?.[0];
      return `
      <div class="karte">
        <h2>${hilfeName}</h2>
        ${seiten ? `<div class="segment leute">${seiten.map((s) => `<button type="button" data-seite="${s.id}" aria-pressed="${s === seite}">${s.titel}</button>`).join('')}</div>` : ''}
        <ul class="anleitung">${(seite?.inhalt ?? def.anleitung(einst)).map((t) => `<li>${t}</li>`).join('')}</ul>
        <div class="reihe"><button type="button" class="gross haupt" data-aktion="${r.modus === 'pause' ? 'pause' : 'titel'}" data-standard>Zurück</button></div>
      </div>`;
    });
  }

  function zeigeErfolge() {
    zeigeEbene(() => {
      const zeilen = [...alleProfile(), GAST].filter((p) => stand.fortschritt.spieler[p.id]?.spiele).map((p) => {
        const st = statistik(p);
        return `<tr><td>${avatar(p)} ${html(p.name)}</td><td>${st.spiele}</td><td>${st.siege}</td><td>${st.niederlagen}</td><td>★ ${st.sterne}</td></tr>`;
      }).join('');
      const bestes = (def.bestes ?? []).filter(([k]) => statistik(ich).bestes[k] != null)
        .map(([k, text]) => `<tr><td>${html(text)}</td><td><b>${statistik(ich).bestes[k]}</b></td></tr>`).join('');
      return `
      <div class="karte">
        <h2>Erfolge</h2>
        ${zeilen ? `<table class="tabelle"><tr><th></th><th>Spiele</th><th>Siege</th><th>Niederl.</th><th>Sterne</th></tr>${zeilen}</table>` : '<p>Noch nichts gespielt – leg los!</p>'}
        ${bestes ? `<p>Deine Bestwerte, ${html(ich.name)}:</p><table class="tabelle">${bestes}</table>` : ''}
        <div class="reihe"><button type="button" class="gross haupt" data-aktion="titel" data-standard>Zurück</button></div>
      </div>`;
    });
  }

  function zeigePause() {
    if (r.modus !== 'spiel' && r.modus !== 'pause') return;
    setzeModus('pause');
    merkeZwischenstand();
    zeigeEbene(() => `
      <div class="karte">
        <h2>Pause</h2>
        <div class="reihe"><button type="button" class="gross haupt" data-aktion="weiter" data-standard>▶ Weiter</button></div>
        ${(def.menue ?? []).filter((m) => m.schalter && (m.wenn?.(einst) ?? true)).map(schalter).join('')}
        <div class="reihe">
          <button type="button" class="gross klein" data-aktion="los">Neu starten</button>
          <button type="button" class="gross klein" data-aktion="anleitung">${hilfeName}</button>
          <button type="button" class="gross klein" data-aktion="titel">Menü</button>
        </div>
      </div>`);
  }

  function weiter() {
    setzeModus('spiel');
    versteckeEbene();
  }

  function neuesSpiel() {
    loescheZwischenstand(GAME_ID);
    baueSpieler();
    speichern();
    schilderAlt = '';
    weiter();
    def.neu();
    merkeZwischenstand();
  }

  // ---------- Zwischenstand ----------
  function merkeZwischenstand() {
    if (r.modus !== 'spiel' && r.modus !== 'pause') return;
    const partie = def.merke();
    if (!partie) return;
    const kurz = (p) => ({ id: p.id, name: p.name, symbol: p.symbol, farbe: p.farbe });
    speichereZwischenstand(GAME_ID, { einst: { ...einst }, spieler: r.spieler.map(kurz), partie }, ich.id);
  }
  r.merke = merkeZwischenstand;

  function setzeFort() {
    const z = offenePartie();
    if (!z) { zeigeTitel(); return; }
    Object.assign(einst, z.daten.einst, { klang: einst.klang });
    r.spieler = z.daten.spieler.map((p) => (p.id === COMPUTER.id ? derComputer() : alleProfile().find((x) => x.id === p.id) ?? { ...GAST, ...p }));
    schilderAlt = '';
    weiter();
    def.setzeFort(z.daten.partie);
  }

  // ============================================================
  //  ERGEBNIS
  //  sieger: 0 | 1 | -1 (unentschieden) | null (allein gespielt)
  //  bestes: { art, wert, kleinerIstBesser }   punkte: für die Highscore-Liste
  // ============================================================
  r.ende = ({ sieger = null, sterne = 0, titel = '', text = '', zahlen = [], bestes = null, punkte = 0 }) => {
    loescheZwischenstand(GAME_ID);
    setzeModus('ende');
    const gegenComputer = r.istComputer(1);
    if (gegenComputer && sieger === 0) sterne = def.siegSterne?.(einst) ?? einst.stufe;
    const gezaehlt = new Set();
    r.spieler.forEach((p, i) => {
      if (r.istComputer(i) || gezaehlt.has(p.id)) return;
      gezaehlt.add(p.id);
      const st = statistik(p);
      st.spiele++;
      if (sieger === null || r.spieler.length < 2) return;
      if (sieger === -1) st.remis++;
      else if (sieger === i) st.siege++;
      else st.niederlagen++;
    });
    const meins = statistik(ich);
    let rekord = false;
    if (bestes) {
      const alt = meins.bestes[bestes.art];
      rekord = alt == null || (bestes.kleinerIstBesser ? bestes.wert < alt : bestes.wert > alt);
      if (rekord) meins.bestes[bestes.art] = bestes.wert;
    }
    meins.sterne += sterne;
    stand.sterne += sterne;
    if (punkte > 0) stand.highscores = neuerHighscore(GAME_ID, { punkte, name: ich.name, modus: 'solo', schwierigkeit: einst.stufe }).highscores;
    speichern();
    const verloren = gegenComputer && sieger === 1;
    r.klinge(verloren ? 'verloren' : 'sieg');
    titel ||= sieger === -1 ? 'Unentschieden!' : `${r.name(sieger)} gewinnt!`;
    zeigeEbene(() => `
      <div class="karte">
        <h2>${html(titel)}</h2>
        ${text ? `<p>${html(text)}</p>` : ''}
        ${sieger === null || gegenComputer ? `<div class="ergebnis-sterne">${sterneHtml(sterne)}</div>` : ''}
        <div class="zahlen">${zahlen.map(([w, t]) => `<div><b>${html(w)}</b><span>${html(t)}</span></div>`).join('')}</div>
        ${rekord ? '<p><b>Neue Bestleistung!</b></p>' : ''}
        ${verloren ? '<p>Beim nächsten Mal klappt’s!</p>' : ''}
        <div class="reihe">
          <button type="button" class="gross haupt" data-aktion="los" data-standard>Nochmal</button>
          <button type="button" class="gross" data-aktion="titel">Menü</button>
        </div>
      </div>`);
  };

  // ============================================================
  //  BEDIENUNG
  // ============================================================
  const aktionen = {
    los: neuesSpiel, fortsetzen: setzeFort, weiter, pause: zeigePause, titel: zeigeTitel,
    anleitung: zeigeAnleitung, erfolge: zeigeErfolge, mantel: () => zurSammlung(),
  };
  $('ebene').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    klang.aufwecken();
    if (b.dataset.einst) {
      const { einst: id, wert } = b.dataset;
      einst[id] = typeof einst[id] === 'number' ? Number(wert) : wert;
      r.klinge('klick');
      speichern();
      baueSpieler();
      def.vorschau?.();
      ebeneNeu?.();
      $('ebene').querySelector(`[data-einst="${id}"][aria-pressed="true"]`)?.focus({ preventScroll: true });
    } else if (b.dataset.schalter) {
      const id = b.dataset.schalter;
      einst[id] = !einst[id];
      r.klinge('klick');
      speichern();
      ebeneNeu?.();
      $('ebene').querySelector(`[data-schalter="${id}"]`)?.focus({ preventScroll: true });
    } else if (b.dataset.seite) {
      hilfeSeite = b.dataset.seite;
      r.klinge('klick');
      ebeneNeu?.();
      $('ebene').querySelector(`[data-seite="${hilfeSeite}"]`)?.focus({ preventScroll: true });
    } else aktionen[b.dataset.aktion]?.();
  });

  // Menüs mit Tastatur oder Gamepad: zum nächsten Knopf in der Richtung springen
  function menueRichtung(a) {
    if ($('ebene').hidden) return;
    const knoepfe = [...$('ebene').querySelectorAll('button')];
    const jetzt = document.activeElement;
    if (!knoepfe.includes(jetzt)) { ($('ebene').querySelector('[data-standard]') ?? knoepfe[0])?.focus(); return; }
    const mitte = (el) => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
    const [x, y] = mitte(jetzt);
    let bester = null, besterWert = Infinity;
    for (const k of knoepfe) {
      const [kx, ky] = mitte(k);
      const vor = { hoch: y - ky, runter: ky - y, links: x - kx, rechts: kx - x }[a];
      const quer = a === 'hoch' || a === 'runter' ? Math.abs(kx - x) : Math.abs(ky - y) * 4;
      if (vor > 6 && vor + quer * 0.6 < besterWert) { besterWert = vor + quer * 0.6; bester = k; }
    }
    bester?.focus();
  }
  for (const a of ['hoch', 'runter', 'links', 'rechts']) steuerung.bei(a, () => menueRichtung(a));
  let ebeneSeit = 0;   // kurz sperren, damit ein Schuss mit „ok“ nicht gleich ins Menü tippt
  steuerung.bei('ok', () => {
    klang.aufwecken();
    if ($('ebene').hidden || performance.now() - ebeneSeit < 400) return;
    const f = document.activeElement;
    ($('ebene').contains(f) && f.matches('button') ? f : $('ebene').querySelector('[data-standard]'))?.click();
  });
  steuerung.bei('zurueck', () => {
    if (r.modus === 'spiel') zeigePause();
    else if (r.modus === 'pause') weiter();
  });
  new MutationObserver(() => { ebeneSeit = performance.now(); }).observe($('ebene'), { attributes: true, attributeFilter: ['hidden'] });

  document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => setzeOptik(b.dataset.optik)));
  $('ton-knopf').addEventListener('click', () => {
    einst.klang = !einst.klang;
    klang.klangAn(einst.klang);
    $('ton-knopf').setAttribute('aria-pressed', String(einst.klang));
    speichern();
  });
  $('ton-knopf').setAttribute('aria-pressed', String(einst.klang));
  $('pause-knopf').addEventListener('click', () => (r.modus === 'pause' ? weiter() : zeigePause()));
  r.leinwand.addEventListener('pointerdown', () => klang.aufwecken());
  richteVollbildEin($('vollbild'));
  const zurSammlung = richteHausknopfEin($('haus'), { speichern: merkeZwischenstand });
  beiUnterbrechung(() => { if (r.modus === 'spiel') zeigePause(); });

  // ============================================================
  //  HAUPTSCHLEIFE
  // ============================================================
  let zuletzt = 0, uhr = 0;
  function bild(jetzt) {
    const dt = Math.min(0.05, Math.max(0, (jetzt - zuletzt) / 1000));
    zuletzt = jetzt;
    uhr += dt;
    if (r.modus === 'spiel') {
      if (meldungRest > 0 && (meldungRest -= dt) <= 0) meldungWeg();
      def.rechne(dt);
    }
    ctx.setTransform(mass, 0, 0, mass, 0, 0);
    def.zeichne(ctx, { optik: r.optik, bw: r.bw, bh: r.bh, flaeche: r.flaeche, uhr });
    requestAnimationFrame(bild);
  }

  r.starte = () => {
    $('hud-titel').textContent = def.name;
    setzeModus('menue');
    setzeOptik(r.optik);
    zeigeTitel();
    requestAnimationFrame((t) => { zuletzt = t; bild(t); });
  };
  return r;
}

/** Bild einmal malen und merken (für aufwendige Hintergründe). */
export function merkBild() {
  let schluessel = '', bild = null;
  return (neuerSchluessel, w, h, mass, male) => {
    if (schluessel !== neuerSchluessel) {
      schluessel = neuerSchluessel;
      bild = document.createElement('canvas');
      bild.width = Math.max(1, Math.round(w * mass));
      bild.height = Math.max(1, Math.round(h * mass));
      const g = bild.getContext('2d');
      g.scale(bild.width / w, bild.height / h);
      male(g, w, h);
    }
    return bild;
  };
}

/** Zufall mit festem Startwert, damit Hintergründe immer gleich aussehen. */
export function festerZufall(start) {
  let s = start;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/** Holzmaserung in ein Rechteck malen (Edel-Optik). */
export function holz(g, x, y, w, h, farbe = '#5a3a22', saat = 5) {
  const z = festerZufall(saat);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = farbe;
  g.fillRect(x, y, w, h);
  const quer = w >= h;
  const lang = quer ? w : h, breit = quer ? h : w;
  for (let i = 0; i < breit / 2.2; i++) {
    const q = z() * breit, amp = 1 + z() * 4, ph = z() * 6;
    g.strokeStyle = z() < 0.6 ? `rgba(20,8,0,${0.05 + z() * 0.13})` : `rgba(255,215,160,${0.02 + z() * 0.07})`;
    g.lineWidth = 0.6 + z() * 2;
    g.beginPath();
    for (let l = 0; l <= lang + 20; l += 20) {
      const v = q + Math.sin(l / 170 + ph) * amp;
      if (quer) g.lineTo(x + l, y + v); else g.lineTo(x + v, y + l);
    }
    g.stroke();
  }
  g.restore();
}
