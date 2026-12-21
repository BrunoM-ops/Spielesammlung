// ============================================================
//  LERNSPIELE – Spielformen, die für JEDES Fach funktionieren
//
//  Eine Spielform weiß nichts über Mathe, Deutsch oder Englisch.
//  Sie bekommt nur eine „Aufgaben-Quelle“ und fragt sie ab.
//
//  AUFGABEN-QUELLE (vom Lernmodul geliefert):
//    {
//      titel: '7er-Reihe',
//      aufgabe(): {                     // liefert die nächste Aufgabe
//        id: '7x8',                     // für den Lernstand (welche Aufgabe sitzt?)
//        frage: '7 · 8 = ?',            // „?“ wird zur Lücke
//        antwort: '56',                 // als Text
//        optionen: ['56','54','48','63'], // richtige + falsche (für Auswahl-Spiele)
//        hilfe: 'Tipp: 5 · 8 = 40 …',   // optional, HTML erlaubt (für die Übung)
//        bild: '<svg…>',                // optional, wird in der Übung bei Fehlern gezeigt
//      },
//      behauptung?(): { text, stimmt, aufgabe } // optional für „Stimmt's?“
//      gemerkt?(aufgabe, richtig, ms)   // optional: Lernstand mitschreiben
//    }
//
//  SPIELFORMEN (alle gleich aufgerufen):
//    const lauf = blitzrunde(buehne, { quelle, verteiler, optik, beiEnde, eingabe: 'zahl' | 'wahl' });
//    lauf.stopp()     // beim Verlassen
//  Zahlenfeld: sofort: true  → wird gewertet, sobald genug Ziffern da sind (schnell)
//              sofort: false → erst mit OK/Enter (weniger Tippfehler)
//  beiEnde(ergebnis) bekommt:
//    { form, punkte, richtig, falsch, msSchnitt, fehler: [aufgabe…], sterne? }
//
//  blitzrunde  – 60 Sekunden, so viele Aufgaben wie möglich
//  regen       – Aufgaben fallen herunter, vor dem Boden lösen (3 Herzen)
//  stimmts     – Stimmt das? Daumen hoch/runter, Kombo-Punkte
//  duell       – zwei Kinder an einem iPad, wer ist schneller?
//  uebung      – feste Reihe ohne Zeitdruck, mit Tipps und Wiederholung
// ============================================================

import { html, mischen, zufall, warte, countdown, zahlenfeldHtml, verbindeZahlenfeld, sterneHtml } from './werkzeuge.js';
import { spiele } from './klang.js';

export const FORMEN = {
  blitzrunde: { id: 'blitzrunde', name: 'Blitzrunde', symbol: '⚡', text: '60 Sekunden: so viele Aufgaben wie möglich.' },
  regen: { id: 'regen', name: 'Aufgaben-Regen', symbol: '🌧️', text: 'Löse die Aufgabe, bevor sie unten ankommt.' },
  stimmts: { id: 'stimmts', name: "Stimmt's?", symbol: '👍', text: 'Richtig oder falsch? Schnell entscheiden, Kombo sammeln!' },
  duell: { id: 'duell', name: 'Duell zu zweit', symbol: '⚔️', text: 'Zwei Kinder, ein iPad: Wer tippt zuerst richtig?' },
};

const gleich = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/** Frage mit Lücke als HTML. */
export function frageHtml(aufgabe, inhalt = '?', loesung = '') {
  const teile = String(aufgabe.frage).split('?');
  const luecke = `<span class="luecke">${html(inhalt)}</span>`;
  const text = teile.length > 1 ? teile.map(html).join(luecke) : `${html(aufgabe.frage)} ${luecke}`;
  return text + (loesung ? `<span class="loesung">${html(loesung)}</span>` : '');
}

function wahlHtml(optionen) {
  const kl = optionen.length === 3 ? ' drei' : '';
  return `<div class="wahl${kl}">${optionen.map((o, i) => `<button type="button" data-wahl="${i}">${html(o)}</button>`).join('')}</div>`;
}

/** Falls die Quelle keine Behauptung liefert: aus einer Aufgabe bauen. */
function behauptungAus(quelle) {
  if (quelle.behauptung) return quelle.behauptung();
  const a = quelle.aufgabe();
  const stimmt = Math.random() < 0.5;
  const falsche = (a.optionen ?? []).filter((o) => !gleich(o, a.antwort));
  const zeige = stimmt || !falsche.length ? a.antwort : zufall(falsche);
  const text = a.frage.includes('?') ? a.frage.replace('?', zeige) : `${a.frage} → ${zeige}`;
  return { text, stimmt: gleich(zeige, a.antwort), aufgabe: a, richtigText: a.frage.replace('?', a.antwort) };
}

// ------------------------------------------------------------
//  Eine Frage stellen (Zahlenfeld oder Auswahl)
//  Ergebnis: Promise { richtig, ms, eingabe } – oder null bei Abbruch
// ------------------------------------------------------------
function stelleFrage(bereich, a, { eingabe, verteiler, optik, versuche = 1, zeigeHilfe = null, kurz = false, sofort = true }) {
  let abgebrochen = false;
  let abbrechen = () => {};
  const promise = new Promise((fertig) => {
    const t0 = performance.now();
    let text = '';
    let fehlversuche = 0;
    let gesperrt = false;
    const modus = eingabe === 'wahl' || !/^\d+$/.test(String(a.antwort)) ? 'wahl' : 'zahl';
    const optionen = modus === 'wahl' ? mischen(a.optionen ?? [a.antwort]) : [];

    bereich.innerHTML = `<div class="aufgabe${String(a.frage).length > 14 ? ' lang' : ''}">${frageHtml(a)}</div>
      <p class="hilfe-text"></p>
      ${modus === 'zahl' ? zahlenfeldHtml() : wahlHtml(optionen)}`;
    const feld = bereich.querySelector('.aufgabe');
    const hilfe = bereich.querySelector('.hilfe-text');

    const zeige = () => { feld.innerHTML = frageHtml(a, text || '?'); };

    abbrechen = () => { abgebrochen = true; verteiler.setze(null); fertig(null); };

    async function pruefe(wert, knopf) {
      if (gesperrt || abgebrochen) return;
      const ok = gleich(wert, a.antwort);
      const ms = performance.now() - t0;
      if (ok) {
        gesperrt = true;
        spiele('richtig', optik);
        feld.classList.add('richtig');
        feld.innerHTML = frageHtml(a, a.antwort);
        knopf?.classList.add('richtig');
        await warte(kurz ? 220 : 420);
        if (!abgebrochen) { verteiler.setze(null); fertig({ richtig: fehlversuche === 0, ms, eingabe: wert, fehlversuche }); }
        return;
      }
      fehlversuche++;
      spiele('falsch', optik);
      feld.classList.remove('falsch'); void feld.offsetWidth; feld.classList.add('falsch');
      knopf?.classList.add('falsch');
      if (fehlversuche < versuche) {
        // Noch ein Versuch – mit Tipp
        text = '';
        zeige();
        if (zeigeHilfe) hilfe.innerHTML = zeigeHilfe(a);
        if (knopf) { knopf.disabled = true; }
        return;
      }
      gesperrt = true;
      feld.innerHTML = frageHtml(a, wert, `richtig: ${a.antwort}`);
      bereich.querySelectorAll('[data-wahl]').forEach((b) => { if (gleich(b.textContent, a.antwort)) b.classList.add('richtig'); });
      await warte(kurz ? 900 : 1700);
      if (!abgebrochen) { verteiler.setze(null); fertig({ richtig: false, ms, eingabe: wert, fehlversuche }); }
    }

    if (modus === 'zahl') {
      const laenge = String(a.antwort).length;
      const ziffer = (z) => {
        if (gesperrt) return;
        if (text.length >= 4) return;
        text += z;
        zeige();
        if (sofort && text.length >= laenge) pruefe(text);  // sofort prüfen, sobald genug Ziffern da sind
      };
      const loeschen = () => { if (!gesperrt) { text = text.slice(0, -1); zeige(); } };
      const ok = () => { if (text) pruefe(text); };
      verbindeZahlenfeld(bereich.querySelector('.zahlenfeld'), { ziffer, loeschen, ok });
      verteiler.setze({ ziffer, loeschen, ok });
    } else {
      const knoepfe = [...bereich.querySelectorAll('[data-wahl]')];
      knoepfe.forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); pruefe(optionen[+b.dataset.wahl], b); }));
      // Tastatur/Gamepad: Pfeile wie ein Steuerkreuz (2×2), Ziffern 1–4
      const nimm = (i) => knoepfe[i] && !knoepfe[i].disabled && pruefe(optionen[i], knoepfe[i]);
      const spalten = knoepfe.length === 3 ? 3 : 2;
      verteiler.setze({
        ziffer: (z) => nimm(+z - 1),
        links: () => nimm(0), rechts: () => nimm(spalten === 3 ? 2 : 1),
        hoch: () => nimm(spalten === 3 ? 1 : 0), runter: () => nimm(spalten === 3 ? 1 : 2),
        ok: () => {}, extra: () => nimm(3),
      });
    }
  });
  return { promise, abbrechen: () => abbrechen() };
}

function kopf(titel) {
  return `<div class="spiel">
    <div class="kopfzeile"><span id="lf-links"></span><span class="mitte">${html(titel)}</span><span id="lf-rechts"></span></div>
    <div class="zeitbalken" id="lf-balken"><i></i></div>
    <div class="spiel" id="lf-frage"></div>
  </div>`;
}

const schnitt = (zeiten) => (zeiten.length ? Math.round(zeiten.reduce((s, z) => s + z, 0) / zeiten.length) : 0);

// ============================================================
//  BLITZRUNDE – 60 Sekunden
// ============================================================
export function blitzrunde(buehne, { quelle, verteiler, optik, beiEnde, eingabe = 'zahl', dauer = 60, sofort = true }) {
  let laeuft = true, aktuell = null, timer = 0;
  const erg = { form: 'blitzrunde', punkte: 0, richtig: 0, falsch: 0, zeiten: [], fehler: [] };
  buehne.innerHTML = kopf(quelle.titel);
  const links = buehne.querySelector('#lf-links'), rechts = buehne.querySelector('#lf-rechts');
  const balken = buehne.querySelector('#lf-balken'), bereich = buehne.querySelector('#lf-frage');
  links.textContent = '✔ 0';
  rechts.textContent = `${dauer} s`;

  (async () => {
    await countdown(buehne, () => spiele('tick', optik));
    if (!laeuft) return;
    const ende = performance.now() + dauer * 1000;
    const zeit = () => {
      const rest = Math.max(0, ende - performance.now());
      rechts.textContent = `${Math.ceil(rest / 1000)} s`;
      balken.firstElementChild.style.transform = `scaleX(${rest / (dauer * 1000)})`;
      balken.classList.toggle('knapp', rest < 10000);
      if (rest <= 0) { schluss(); return; }
      timer = requestAnimationFrame(zeit);
    };
    timer = requestAnimationFrame(zeit);
    while (laeuft) {
      const a = quelle.aufgabe();
      aktuell = stelleFrage(bereich, a, { eingabe, verteiler, optik, kurz: true, sofort });
      const r = await aktuell.promise;
      if (!r) break;
      quelle.gemerkt?.(a, r.richtig, r.ms);
      if (r.richtig) { erg.richtig++; erg.zeiten.push(r.ms); } else { erg.falsch++; erg.fehler.push(a); }
      erg.punkte = erg.richtig;
      links.textContent = `✔ ${erg.richtig}`;
    }
  })();

  function schluss() {
    if (!laeuft) return;
    laeuft = false;
    cancelAnimationFrame(timer);
    aktuell?.abbrechen();
    verteiler.setze(null);
    spiele('ende', optik);
    erg.msSchnitt = schnitt(erg.zeiten);
    beiEnde(erg);
  }

  return { stopp() { laeuft = false; cancelAnimationFrame(timer); aktuell?.abbrechen(); verteiler.setze(null); } };
}

// ============================================================
//  AUFGABEN-REGEN – fällt herunter, wird immer schneller
// ============================================================
export function regen(buehne, { quelle, verteiler, optik, beiEnde }) {
  let laeuft = true, timer = 0, herzen = 3, fallZeit = 9000;
  const erg = { form: 'regen', punkte: 0, richtig: 0, falsch: 0, zeiten: [], fehler: [] };
  buehne.innerHTML = `<div class="spiel" style="flex:1">
      <div class="kopfzeile"><span id="lf-links">0 Punkte</span><span class="mitte">${html(quelle.titel)}</span><span id="lf-rechts" class="herzen"></span></div>
      <div class="regen" id="lf-regen"><div class="boden"></div></div>
      <div id="lf-wahl" style="width:100%"></div>
    </div>`;
  buehne.classList.add('voll');
  buehne.firstElementChild.style.padding = '8px 16px 16px';
  buehne.firstElementChild.style.height = '100%';
  const links = buehne.querySelector('#lf-links'), rechts = buehne.querySelector('#lf-rechts');
  const feld = buehne.querySelector('#lf-regen'), wahl = buehne.querySelector('#lf-wahl');
  const zeigeHerzen = () => { rechts.textContent = '❤️'.repeat(herzen) + '🤍'.repeat(3 - herzen); };
  zeigeHerzen();

  let tropfen = null, a = null, t0 = 0, gesperrt = false, optionen = [];

  function neu() {
    if (!laeuft) return;
    a = quelle.aufgabe();
    optionen = mischen(a.optionen ?? [a.antwort]);
    tropfen = document.createElement('div');
    tropfen.className = 'tropfen';
    tropfen.innerHTML = frageHtml(a, '?');
    tropfen.style.left = `${25 + Math.random() * 50}%`;
    feld.append(tropfen);
    wahl.innerHTML = wahlHtml(optionen);
    const knoepfe = [...wahl.querySelectorAll('[data-wahl]')];
    knoepfe.forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); waehle(+b.dataset.wahl, b); }));
    verteiler.setze({
      ziffer: (z) => knoepfe[+z - 1] && waehle(+z - 1, knoepfe[+z - 1]),
      links: () => waehle(0, knoepfe[0]), rechts: () => waehle(1, knoepfe[1]), hoch: () => waehle(0, knoepfe[0]), runter: () => waehle(2, knoepfe[2]),
      extra: () => waehle(3, knoepfe[3]), ok: () => {},
    });
    gesperrt = false;
    t0 = performance.now();
    timer = requestAnimationFrame(fallen);
  }

  function fallen() {
    if (!laeuft || gesperrt) return;
    const anteil = (performance.now() - t0) / fallZeit;
    const max = feld.clientHeight - tropfen.offsetHeight - 10;
    tropfen.style.top = `${Math.min(1, anteil) * max}px`;
    if (anteil >= 1) { verloren(true); return; }
    timer = requestAnimationFrame(fallen);
  }

  async function waehle(i, knopf) {
    if (gesperrt || !laeuft || !knopf) return;
    if (gleich(optionen[i], a.antwort)) {
      gesperrt = true;
      const ms = performance.now() - t0;
      quelle.gemerkt?.(a, true, ms);
      erg.richtig++; erg.zeiten.push(ms);
      erg.punkte += 10 + Math.round(10 * Math.max(0, 1 - ms / fallZeit));  // schneller = mehr Punkte
      links.textContent = `${erg.punkte} Punkte`;
      knopf.classList.add('richtig');
      tropfen.innerHTML = frageHtml(a, a.antwort);
      tropfen.classList.add('platzt');
      spiele('platzen', optik);
      fallZeit = Math.max(2600, fallZeit * 0.93);
      await warte(350);
      tropfen.remove();
      neu();
    } else {
      knopf.classList.add('falsch');
      knopf.disabled = true;
      spiele('falsch', optik);
      verloren(false);
    }
  }

  async function verloren(gelandet) {
    herzen--;
    zeigeHerzen();
    erg.falsch++;
    erg.fehler.push(a);
    quelle.gemerkt?.(a, false, performance.now() - t0);
    if (gelandet || herzen <= 0) {
      gesperrt = true;
      cancelAnimationFrame(timer);
      tropfen.classList.add('landet');
      tropfen.innerHTML = frageHtml(a, a.antwort);
      wahl.querySelectorAll('[data-wahl]').forEach((b) => { if (gleich(b.textContent, a.antwort)) b.classList.add('richtig'); });
      if (gelandet) spiele('falsch', optik);
      await warte(1300);
      tropfen.remove();
      if (herzen <= 0) { schluss(); return; }
      neu();
    }
  }

  function schluss() {
    laeuft = false;
    cancelAnimationFrame(timer);
    verteiler.setze(null);
    buehne.classList.remove('voll');
    spiele('ende', optik);
    erg.msSchnitt = schnitt(erg.zeiten);
    beiEnde(erg);
  }

  countdown(buehne, () => spiele('tick', optik)).then(() => laeuft && neu());
  return { stopp() { laeuft = false; cancelAnimationFrame(timer); verteiler.setze(null); buehne.classList.remove('voll'); } };
}

// ============================================================
//  STIMMT'S? – richtig oder falsch, Kombo für Serien
// ============================================================
export function stimmts(buehne, { quelle, verteiler, optik, beiEnde, dauer = 45 }) {
  let laeuft = true, timer = 0, kombo = 0, gesperrt = true, b = null, t0 = 0;
  const erg = { form: 'stimmts', punkte: 0, richtig: 0, falsch: 0, zeiten: [], fehler: [], besteKombo: 0 };
  buehne.innerHTML = `<div class="spiel">
      <div class="kopfzeile"><span id="lf-links">0 Punkte</span><span class="mitte">${html(quelle.titel)}</span><span id="lf-rechts">${dauer} s</span></div>
      <div class="zeitbalken" id="lf-balken"><i></i></div>
      <div class="aufgabe" id="lf-satz">…</div>
      <div class="kombo" id="lf-kombo"></div>
      <div class="stimmt-knoepfe">
        <button type="button" class="ja" data-antwort="1">✓<small>stimmt</small></button>
        <button type="button" class="nein" data-antwort="0">✗<small>stimmt nicht</small></button>
      </div>
    </div>`;
  const links = buehne.querySelector('#lf-links'), rechts = buehne.querySelector('#lf-rechts');
  const balken = buehne.querySelector('#lf-balken'), satz = buehne.querySelector('#lf-satz'), komboEl = buehne.querySelector('#lf-kombo');

  const neu = () => { b = behauptungAus(quelle); satz.className = 'aufgabe'; satz.textContent = b.text; gesperrt = false; t0 = performance.now(); };

  async function antwort(sagtStimmt) {
    if (gesperrt || !laeuft) return;
    gesperrt = true;
    const ok = sagtStimmt === b.stimmt;
    const ms = performance.now() - t0;
    if (b.aufgabe) quelle.gemerkt?.(b.aufgabe, ok, ms);
    if (ok) {
      kombo++;
      erg.besteKombo = Math.max(erg.besteKombo, kombo);
      const mal = 1 + Math.floor(kombo / 5);
      erg.punkte += 10 * mal; erg.richtig++; erg.zeiten.push(ms);
      komboEl.textContent = kombo >= 3 ? `🔥 ${kombo}er-Serie${mal > 1 ? ` · ×${mal} Punkte` : ''}` : '';
      satz.classList.add('richtig');
      spiele('richtig', optik);
      await warte(200);
    } else {
      kombo = 0; erg.falsch++;
      if (b.aufgabe) erg.fehler.push(b.aufgabe);
      komboEl.textContent = '';
      satz.classList.add('falsch');
      if (b.richtigText) satz.innerHTML = `${html(b.text)}<span class="loesung">richtig: ${html(b.richtigText)}</span>`;
      spiele('falsch', optik);
      await warte(1100);
    }
    links.textContent = `${erg.punkte} Punkte`;
    if (laeuft) neu();
  }

  buehne.querySelectorAll('[data-antwort]').forEach((k) => k.addEventListener('pointerdown', (e) => { e.preventDefault(); antwort(k.dataset.antwort === '1'); }));

  countdown(buehne, () => spiele('tick', optik)).then(() => {
    if (!laeuft) return;
    verteiler.setze({ links: () => antwort(true), rechts: () => antwort(false), ok: () => {}, ziffer: (z) => (z === '1' ? antwort(true) : z === '2' ? antwort(false) : 0) });
    const ende = performance.now() + dauer * 1000;
    const zeit = () => {
      const rest = Math.max(0, ende - performance.now());
      rechts.textContent = `${Math.ceil(rest / 1000)} s`;
      balken.firstElementChild.style.transform = `scaleX(${rest / (dauer * 1000)})`;
      balken.classList.toggle('knapp', rest < 10000);
      if (rest <= 0) {
        laeuft = false; verteiler.setze(null); spiele('ende', optik);
        erg.msSchnitt = schnitt(erg.zeiten);
        beiEnde(erg);
        return;
      }
      timer = requestAnimationFrame(zeit);
    };
    timer = requestAnimationFrame(zeit);
    neu();
  });
  return { stopp() { laeuft = false; cancelAnimationFrame(timer); verteiler.setze(null); } };
}

// ============================================================
//  DUELL – zwei Kinder, ein iPad (oben/unten)
// ============================================================
export function duell(buehne, { quelle, verteiler, optik, beiEnde, spieler = [], ziel = 10 }) {
  let laeuft = true, a = null, gesperrt = false;
  const punkte = [0, 0];
  const namen = [spieler[0] ?? { name: 'Spieler 1', symbol: '🙂', farbe: '#2f8fd8' }, spieler[1] ?? { name: 'Spieler 2', symbol: '😎', farbe: '#d6455d' }];
  const seite = (i) => `<section class="duell-haelfte ${i === 1 ? 'oben' : 'unten'}" data-seite="${i}">
      <div class="wer"><span class="avatar" style="--farbe:${html(namen[i].farbe)}">${html(namen[i].symbol)}</span> ${html(namen[i].name)}</div>
      <div class="aufgabe"></div><div class="wahl-platz" style="width:100%"></div></section>`;
  buehne.classList.add('voll');
  buehne.innerHTML = `<div class="duell">${seite(1)}
      <div class="duell-mitte"><span class="stand" id="lf-stand">0 : 0</span><span class="leise-text">Wer zuerst ${ziel} hat, gewinnt!</span></div>
      ${seite(0)}</div>`;
  const haelften = [0, 1].map((i) => buehne.querySelector(`[data-seite="${i}"]`));
  const stand = buehne.querySelector('#lf-stand');

  function neu() {
    a = quelle.aufgabe();
    gesperrt = false;
    haelften.forEach((h, i) => {
      h.classList.remove('punkt', 'gesperrt');
      h.querySelector('.aufgabe').innerHTML = frageHtml(a, '?');
      const optionen = mischen(a.optionen ?? [a.antwort]);
      const platz = h.querySelector('.wahl-platz');
      platz.innerHTML = wahlHtml(optionen);
      platz.querySelectorAll('[data-wahl]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); tippt(i, optionen[+b.dataset.wahl], b); }));
    });
  }

  async function tippt(i, wert, knopf) {
    if (gesperrt || !laeuft || haelften[i].classList.contains('gesperrt')) return;
    if (gleich(wert, a.antwort)) {
      gesperrt = true;
      punkte[i]++;
      stand.textContent = `${punkte[0]} : ${punkte[1]}`;
      haelften[i].classList.add('punkt');
      haelften[i].querySelector('.aufgabe').innerHTML = frageHtml(a, a.antwort);
      knopf.classList.add('richtig');
      spiele('richtig', optik);
      await warte(800);
      if (!laeuft) return;
      if (punkte[i] >= ziel) {
        laeuft = false;
        buehne.classList.remove('voll');
        spiele('sieg', optik);
        beiEnde({ form: 'duell', punkte: punkte[i], sieger: i, stand: [...punkte], namen });
        return;
      }
      neu();
    } else {
      knopf.classList.add('falsch');
      spiele('falsch', optik);
      haelften[i].classList.add('gesperrt');   // kurz Pause zur Strafe
      setTimeout(() => haelften[i].classList.remove('gesperrt'), 1300);
    }
  }

  verteiler.setze({ ok: () => {} });
  countdown(buehne, () => spiele('tick', optik)).then(() => laeuft && neu());
  return { stopp() { laeuft = false; verteiler.setze(null); buehne.classList.remove('voll'); } };
}

// ============================================================
//  ÜBUNG – feste Liste ohne Zeitdruck, mit Tipps
//  - Bei einem Fehler: Tipp anzeigen, zweiter Versuch
//  - Falsche Aufgaben kommen am Ende noch einmal dran
//  - Sterne: 0 Fehler = 3, bis 2 Fehler = 2, sonst 1
//  fortsetzen: Zustand aus lauf.zustand() (für „Weiterspielen?“)
// ============================================================
export function uebung(buehne, { quelle, aufgaben, verteiler, optik, beiEnde, fortsetzen = null, sofort = true }) {
  let laeuft = true, aktuell = null;
  const z = fortsetzen ?? { liste: aufgaben, index: 0, fehler: [], wiederholt: false, richtig: 0 };
  buehne.innerHTML = `<div class="spiel">
      <div class="kopfzeile"><span id="lf-links"></span><span class="mitte">${html(quelle.titel)}</span><span id="lf-rechts"></span></div>
      <div class="zeitbalken" id="lf-balken"><i></i></div>
      <div class="spiel" id="lf-frage"></div>
    </div>`;
  const links = buehne.querySelector('#lf-links'), rechts = buehne.querySelector('#lf-rechts');
  const balken = buehne.querySelector('#lf-balken').firstElementChild, bereich = buehne.querySelector('#lf-frage');

  (async () => {
    while (laeuft && z.index < z.liste.length) {
      const a = z.liste[z.index];
      links.textContent = `${Math.min(z.index + 1, z.liste.length)} / ${z.liste.length}`;
      rechts.textContent = z.wiederholt ? '🔁 Wiederholung' : `✔ ${z.richtig}`;
      balken.style.transform = `scaleX(${z.index / z.liste.length})`;
      const hilfeFn = (x) => `${x.hilfe ?? ''}${x.bild ? `<div class="hilfe-bild">${x.bild}</div>` : ''}`;
      aktuell = stelleFrage(bereich, a, { eingabe: 'zahl', verteiler, optik, versuche: 2, zeigeHilfe: hilfeFn, sofort });
      const r = await aktuell.promise;
      if (!r) return;
      quelle.gemerkt?.(a, r.richtig, r.ms);
      if (r.richtig) z.richtig++;
      else if (!z.fehler.some((f) => f.id === a.id)) z.fehler.push(a);
      z.index++;
      // Am Ende: falsche Aufgaben noch einmal (nur einmal anhängen)
      if (z.index >= z.liste.length && !z.wiederholt && z.fehler.length) {
        z.wiederholt = true;
        z.zaehlFehler = z.fehler.length;
        z.liste = [...z.liste, ...mischen(z.fehler)];
        bereich.innerHTML = `<div class="aufgabe" style="font-size:32px">🔁 Jetzt noch einmal ${z.fehler.length === 1 ? 'die Aufgabe, die schwierig war' : `die ${z.fehler.length} Aufgaben, die schwierig waren`}.</div>`;
        await warte(1800);
      }
    }
    if (!laeuft) return;
    balken.style.transform = 'scaleX(1)';
    const fehler = z.zaehlFehler ?? z.fehler.length;
    const sterne = fehler === 0 ? 3 : fehler <= 2 ? 2 : 1;
    spiele(sterne === 3 ? 'sieg' : 'ende', optik);
    beiEnde({ form: 'uebung', punkte: z.richtig, richtig: z.liste.length - fehler, falsch: fehler, fehler: z.fehler, sterne });
  })();

  return {
    stopp() { laeuft = false; aktuell?.abbrechen(); verteiler.setze(null); },
    zustand: () => ({ ...z }),
  };
}

/** Gemeinsamer Ergebnis-Bildschirm. Knöpfe liefert das Modul als HTML. */
export function ergebnisHtml(erg, { titel = 'Geschafft!', rekord = false, knoepfe = '' } = {}) {
  const sek = erg.msSchnitt ? (erg.msSchnitt / 1000).toFixed(1).replace('.', ',') : null;
  const fehler = (erg.fehler ?? []).slice(0, 12).map((a) => `<span>${html(a.frage.replace('?', a.antwort))}</span>`).join('');
  return `<div class="ergebnis karte">
      <h1>${html(titel)}</h1>
      ${erg.sterne != null ? `<div class="sterne-gross">${sterneHtml(erg.sterne)}</div>` : `<div class="grosse-zahl">${erg.punkte}</div><div class="leise-text">${erg.form === 'blitzrunde' ? 'richtige Aufgaben' : 'Punkte'}</div>`}
      ${rekord ? '<div class="neu-rekord">🏆 Neuer Rekord!</div>' : ''}
      <div class="werte">
        ${erg.richtig != null ? `<span><b>${erg.richtig}</b>richtig</span>` : ''}
        ${erg.falsch != null ? `<span><b>${erg.falsch}</b>falsch</span>` : ''}
        ${sek ? `<span><b>${sek} s</b>pro Aufgabe</span>` : ''}
        ${erg.besteKombo ? `<span><b>${erg.besteKombo}</b>beste Serie</span>` : ''}
      </div>
      ${fehler ? `<p class="leise-text">Diese üben wir noch:</p><div class="fehler-liste">${fehler}</div>` : ''}
      <div class="knopf-reihe">${knoepfe}</div>
    </div>`;
}
