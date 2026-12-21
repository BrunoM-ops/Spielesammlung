// ============================================================
//  DEUTSCH – TEXTE SCHREIBEN (Schreib-Werkstatt)
//  Übungen zum Aufsatz: Satzanfänge, treffende Wörter, Geschichten,
//  Anleitungen, Wegbeschreibung, Briefe … und freies Schreiben.
//
//  Speicher (im Profil, siehe spiel.js):
//    sterne["text:<thema>"]  0–3
//    schreibheft             [{ id, titel, text, datum, sterne }]  (eigene Texte)
//    entwuerfe["<titel>"]    angefangener Text
// ============================================================

import { TEXT_THEMEN } from './texte.js';
import { neuerWeg, beschreibe, verfaelsche, stadtplanSvg, GEBAEUDE } from './stadtplan.js';
import { erstelleTastatur } from './tastatur.js';
import { mische } from './aufgaben.js';

export const TEXT_THEMA = Object.fromEntries(TEXT_THEMEN.map((t) => [t.id, t]));

/**
 * ctx kommt aus spiel.js: { $, html, warte, spiele, vorlesen, kannVorlesen, meins, speichern,
 *   leiste, wechsleAnsicht, nachAufraeumen, fokusErstes, setzeTippModus, zeigeStart, klasse }
 */
export function richteWerkstattEin(ctx) {
  const { $, html, spiele, meins } = ctx;
  meins.schreibheft ??= [];
  meins.entwuerfe ??= {};
  let runde = null;

  const sterneHtml = (n) => `${'★'.repeat(n)}<span class="leer">${'★'.repeat(3 - n)}</span>`;
  const mitLuecke = (text, inhalt = '', klasse = '') => html(text).replace('___', `<span class="luecke ${klasse}">${inhalt || '&nbsp;'}</span>`);

  // ---------- Übersicht ----------
  function themenKarten() {
    const k = ctx.klasse();
    return TEXT_THEMEN.map((t) => {
      const st = meins.sterne[`text:${t.id}`] ?? 0;
      const passend = t.klasse <= k;
      const extra = t.art === 'schreiben' ? `${meins.schreibheft.length} Texte im Heft` : t.art === 'weg' ? 'Stadtplan' : `${t.aufgaben.length} Aufgaben`;
      return `<button type="button" class="karte thema ${passend ? '' : 'spaeter'}" data-text-thema="${t.id}" style="--farbe:${t.farbe}">
        <span class="zeichen klein-schrift">${html(t.zeichen)}</span>
        <span class="thema-text"><b>${html(t.titel)}</b><small>${extra} · ${passend ? `ab Klasse ${t.klasse}` : `eher ab Klasse ${t.klasse}`}</small></span>
        ${t.art === 'schreiben' ? '' : `<span class="drei-sterne">${sterneHtml(st)}</span>`}
      </button>`;
    }).join('');
  }

  function verbindeThemen(bereich) {
    bereich.querySelectorAll('[data-text-thema]').forEach((b) => b.addEventListener('click', () => zeigeThema(b.dataset.textThema)));
  }

  // ---------- Ein Thema ----------
  function zeigeThema(id) {
    ctx.wechsleAnsicht('text-thema');
    const t = TEXT_THEMA[id];
    ctx.leiste({ titel: html(t.titel), zurueck: () => ctx.zeigeStart('texte') });
    let unten = '';
    if (t.art === 'schreiben') {
      unten = `<div class="uebungen">${t.aufgaben.map((a, i) => `
        <button type="button" class="karte uebung" data-impuls="${i}">
          <span class="symbol bild-symbol">${a.bild}</span>
          <span><b>${html(a.titel)}</b><small>${html(a.impuls)}</small>${meins.entwuerfe[a.titel] ? '<small class="rekord">Angefangen – weiterschreiben</small>' : ''}</span>
        </button>`).join('')}</div>
        ${meins.schreibheft.length ? `<div class="karte schreibheft"><h2>📒 Mein Schreibheft</h2>${meins.schreibheft.map((e) => `
          <details><summary><b>${html(e.titel)}</b> <small>${html(e.datum)} · ${sterneHtml(e.sterne ?? 0)}</small></summary>
          <p class="heft-text">${html(e.text)}</p>
          <p class="heft-knoepfe">${ctx.kannVorlesen() ? `<button type="button" class="knopf" data-heft-lesen="${html(e.id)}">🔊 Vorlesen</button>` : ''}
          <button type="button" class="knopf" data-heft-loeschen="${html(e.id)}">🗑 Löschen</button></p></details>`).join('')}</div>` : ''}`;
    } else {
      const n = t.art === 'weg' ? 6 : Math.min(8, t.aufgaben.length);
      unten = `<button type="button" class="knopf haupt gross-knopf" id="text-los">Los geht’s! <small>(${n} Aufgaben)</small></button>`;
    }
    $('buehne').innerHTML = `
      <section class="thema-seite" style="--farbe:${t.farbe}">
        <div class="regel karte">
          <span class="zeichen gross klein-schrift">${html(t.zeichen)}</span>
          <div><h2>So geht’s</h2><p>${t.regel}</p>${t.merk ? `<p class="merk">💡 ${t.merk}</p>` : ''}</div>
        </div>
        ${unten}
      </section>`;
    $('text-los')?.addEventListener('click', () => starteRunde(id));
    $('buehne').querySelectorAll('[data-impuls]').forEach((b) => b.addEventListener('click', () => zeigeSchreiben(id, Number(b.dataset.impuls))));
    $('buehne').querySelectorAll('[data-heft-lesen]').forEach((b) => b.addEventListener('click', () => {
      const e = meins.schreibheft.find((x) => x.id === b.dataset.heftLesen);
      if (e) ctx.vorlesen(e.text);
    }));
    $('buehne').querySelectorAll('[data-heft-loeschen]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.sicher !== 'ja') { b.dataset.sicher = 'ja'; b.textContent = 'Wirklich löschen?'; return; }
      meins.schreibheft = meins.schreibheft.filter((x) => x.id !== b.dataset.heftLoeschen);
      ctx.speichern();
      zeigeThema(id);
    }));
    ctx.fokusErstes();
  }

  // ---------- Runde ----------
  function aufgabenFuer(t) {
    if (t.art === 'weg') {
      return ['ziel', 'wahl', 'luecken', 'ziel', 'wahl', 'luecken'].map((art) => ({ art: `weg-${art}`, weg: neuerWeg() }));
    }
    return mische(t.aufgaben).slice(0, 8);
  }

  function starteRunde(id) {
    const t = TEXT_THEMA[id];
    runde = { thema: id, aufgaben: aufgabenFuer(t), index: 0, richtig: 0, falsch: 0 };
    ctx.wechsleAnsicht('text-runde');
    ctx.leiste({ titel: html(t.titel), zurueck: () => zeigeThema(id) });
    $('buehne').innerHTML = `
      <section class="runde text-runde" style="--farbe:${t.farbe}">
        <div class="fortschritt" id="fortschritt"></div>
        <div class="aufgabe karte text-aufgabe" id="aufgabe"></div>
        <div class="rueckmeldung" id="rueckmeldung" aria-live="polite"></div>
        <div class="eingabe" id="eingabe"></div>
      </section>`;
    zeigeAufgabe();
  }

  function zeigeAufgabe() {
    $('fortschritt').innerHTML = runde.aufgaben.map((_, i) => {
      const art = i < runde.index ? (runde.ergebnisse?.[i] === false ? 'falsch' : 'richtig') : i === runde.index ? 'jetzt' : '';
      return `<span class="punkt ${art}"></span>`;
    }).join('');
    $('eingabe').hidden = false;
    const a = runde.aufgaben[runde.index];
    ({ wahl: aufgabeWahl, reihenfolge: aufgabeReihenfolge, zuordnen: aufgabeZuordnen,
      'weg-ziel': wegZiel, 'weg-wahl': wegWahl, 'weg-luecken': wegLuecken })[a.art](a);
    ctx.fokusErstes($('eingabe').children.length ? $('eingabe') : $('aufgabe'));
  }

  async function fertig(ok, tipps) {
    (runde.ergebnisse ??= [])[runde.index] = ok;
    if (ok) runde.richtig++; else runde.falsch++;
    meins.geuebt++;
    ctx.speichern();
    spiele(ok ? 'richtig' : 'falsch');
    const box = $('rueckmeldung');
    box.className = `rueckmeldung ${ok ? 'gut text-gut' : 'schlecht'}`;
    box.innerHTML = `<b>${ok ? ['Super!', 'Richtig!', 'Klasse!', 'Genau!'][Math.floor(Math.random() * 4)] : 'Nicht ganz:'}</b>
      ${tipps.map((t) => `<p class="erklaerung">${t}</p>`).join('')}
      <button type="button" class="knopf haupt" id="weiter">Weiter ➜</button>`;
    $('eingabe').hidden = true;
    await new Promise((r) => { $('weiter').addEventListener('click', r, { once: true }); $('weiter').focus(); });
    box.className = 'rueckmeldung';
    box.innerHTML = '';
    runde.index++;
    if (runde.index >= runde.aufgaben.length) beende();
    else zeigeAufgabe();
  }

  function beende() {
    const r = runde;
    const quote = r.richtig / Math.max(1, r.richtig + r.falsch);
    const sterne = quote >= 0.9 ? 3 : quote >= 0.7 ? 2 : quote >= 0.5 ? 1 : 0;
    const key = `text:${r.thema}`;
    const vorher = meins.sterne[key] ?? 0;
    if (sterne > vorher) { meins.sterne[key] = sterne; ctx.sterneDazu(sterne - vorher); }
    ctx.speichern();
    spiele('fertig');
    ctx.wechsleAnsicht('text-ergebnis');
    const t = TEXT_THEMA[r.thema];
    ctx.leiste({ titel: html(t.titel), zurueck: () => zeigeThema(r.thema) });
    $('buehne').innerHTML = `
      <section class="ergebnis karte" style="--farbe:${t.farbe}">
        <div class="gewonnen-sterne">${[0, 1, 2].map((i) => `<span class="${i < sterne ? 'voll' : 'leer'}" style="--i:${i}">★</span>`).join('')}</div>
        <h2>${sterne === 3 ? 'Spitze – du bist ein echter Schreib-Profi!' : sterne === 2 ? 'Richtig gut!' : sterne === 1 ? 'Gut gemacht – weiter üben!' : 'Übung macht den Meister!'}</h2>
        <p class="zahlen"><b>${r.richtig}</b> richtig · <b>${r.falsch}</b> falsch</p>
        <div class="ergebnis-knoepfe">
          <button type="button" class="knopf haupt" id="nochmal">Nochmal</button>
          <button type="button" class="knopf" id="themen">Alle Themen</button>
        </div>
      </section>`;
    $('nochmal').addEventListener('click', () => starteRunde(r.thema));
    $('themen').addEventListener('click', () => ctx.zeigeStart('texte'));
    runde = null;
    $('nochmal').focus();
  }

  // ---------- Aufgabe: Auswählen ----------
  function zerlegeOption(o) {
    const richtig = o.startsWith('+');
    const [text, warum = ''] = (richtig ? o.slice(1) : o).split('|');
    return { text, warum, richtig };
  }

  function aufgabeWahl(a) {
    const optionen = mische(a.optionen.map(zerlegeOption));
    const lang = optionen.some((o) => o.text.length > 26);
    $('aufgabe').innerHTML = `
      <p class="frage">${html(a.frage)}</p>
      ${a.text ? `<p class="text-satz">${mitLuecke(a.text)}</p>` : ''}
      ${ctx.kannVorlesen() && a.text ? `<button type="button" class="knopf rund vorlesen" id="lesen" aria-label="Vorlesen">🔊</button>` : ''}`;
    $('lesen')?.addEventListener('click', () => ctx.vorlesen(a.text.replace('___', '…'), { langsam: true }));
    $('eingabe').innerHTML = `<div class="wahl ${lang ? 'lang' : ''}">${optionen.map((o, i) => `
      <button type="button" class="knopf wahl-knopf text-wahl" data-i="${i}">${html(o.text)}</button>`).join('')}</div>`;
    let fertigGeklickt = false;
    $('eingabe').querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => {
      if (fertigGeklickt) return;
      fertigGeklickt = true;
      const o = optionen[Number(b.dataset.i)];
      const beste = optionen.find((x) => x.richtig);
      const luecke = $('aufgabe').querySelector('.luecke');
      if (luecke) { luecke.textContent = o.text; luecke.classList.add(o.richtig ? 'richtig' : 'falsch'); }
      const tipps = o.richtig ? [html(o.warum)] : [`<s>${html(o.text)}</s>: ${html(o.warum)}`, `Besser: <b>${html(beste.text)}</b> – ${html(beste.warum)}`];
      fertig(o.richtig, tipps);
    }));
  }

  // ---------- Aufgabe: Reihenfolge ----------
  function aufgabeReihenfolge(a) {
    const karten = mische(a.saetze.map((text, i) => ({ text, i })));
    const gewaehlt = [];
    $('aufgabe').innerHTML = `<p class="frage">${a.bild ? `<span class="bild klein">${a.bild}</span> ` : ''}${html(a.frage)}</p>
      <p class="hinweis">Tippe die Sätze nacheinander an. Antippen in der Liste nimmt einen Satz wieder heraus.</p>
      <ol class="reihe" id="reihe"></ol>
      <div class="satz-karten" id="satz-karten"></div>`;
    $('eingabe').innerHTML = '<button type="button" class="knopf haupt" id="pruefen" disabled>Prüfen 🔍</button>';
    function zeichne() {
      $('reihe').innerHTML = gewaehlt.map((k, n) => `<li><button type="button" class="satz-karte gewaehlt" data-raus="${n}"><span class="nr">${n + 1}</span>${html(k.text)}</button></li>`).join('')
        || '<li class="leer-hinweis">Hier entsteht deine Reihenfolge …</li>';
      $('satz-karten').innerHTML = karten.filter((k) => !gewaehlt.includes(k)).map((k) => `<button type="button" class="satz-karte" data-rein="${k.i}">${html(k.text)}</button>`).join('');
      $('pruefen').disabled = gewaehlt.length !== karten.length;
      $('reihe').querySelectorAll('[data-raus]').forEach((b) => b.addEventListener('click', () => { gewaehlt.splice(Number(b.dataset.raus), 1); zeichne(); }));
      $('satz-karten').querySelectorAll('[data-rein]').forEach((b) => b.addEventListener('click', () => {
        gewaehlt.push(karten.find((k) => k.i === Number(b.dataset.rein)));
        spiele('tipp');
        zeichne();
        if (gewaehlt.length === karten.length) $('pruefen').focus();
        else $('satz-karten').querySelector('button')?.focus({ preventScroll: true });
      }));
    }
    zeichne();
    $('pruefen').addEventListener('click', () => {
      const ok = gewaehlt.every((k, n) => k.i === n);
      $('reihe').querySelectorAll('.satz-karte').forEach((b, n) => b.classList.add(gewaehlt[n].i === n ? 'richtig' : 'falsch'));
      $('reihe').querySelectorAll('button').forEach((b) => { b.disabled = true; });
      const tipps = ok ? ['Die Reihenfolge stimmt – so versteht jeder den Text.']
        : ['So ist es richtig:', `<ol class="loesung-liste">${a.saetze.map((s) => `<li>${html(s)}</li>`).join('')}</ol>`];
      fertig(ok, tipps);
    });
  }

  // ---------- Aufgabe: Zuordnen ----------
  function aufgabeZuordnen(a) {
    const zeilen = mische(a.saetze.map(([text, gruppe]) => ({ text, gruppe, wahl: -1 })));
    $('aufgabe').innerHTML = `<p class="frage">${html(a.frage)}</p>
      <div class="zuordnen">${zeilen.map((z, i) => `
        <div class="zuordnen-zeile"><p>${html(z.text)}</p>
          <div class="segment" role="group">${a.gruppen.map((g, n) => `<button type="button" class="chip" data-zeile="${i}" data-gruppe="${n}" aria-pressed="false">${html(g)}</button>`).join('')}</div>
        </div>`).join('')}</div>`;
    $('eingabe').innerHTML = '<button type="button" class="knopf haupt" id="pruefen" disabled>Prüfen 🔍</button>';
    $('aufgabe').querySelectorAll('[data-zeile]').forEach((b) => b.addEventListener('click', () => {
      const z = zeilen[Number(b.dataset.zeile)];
      z.wahl = Number(b.dataset.gruppe);
      b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      spiele('tipp');
      $('pruefen').disabled = zeilen.some((x) => x.wahl < 0);
    }));
    $('pruefen').addEventListener('click', () => {
      let ok = true;
      zeilen.forEach((z, i) => {
        const richtig = z.wahl === z.gruppe;
        if (!richtig) ok = false;
        $('aufgabe').querySelectorAll(`[data-zeile="${i}"]`).forEach((b) => {
          b.disabled = true;
          if (Number(b.dataset.gruppe) === z.gruppe) b.classList.add('loesung');
          if (Number(b.dataset.gruppe) === z.wahl) b.classList.add(richtig ? 'richtig' : 'falsch');
        });
      });
      fertig(ok, ok ? ['Alles richtig zugeordnet!'] : ['Die grün umrandeten Felder sind richtig.']);
    });
  }

  // ---------- Stadtplan-Aufgaben ----------
  const liste = (saetze) => `<ol class="weg-liste">${saetze.map((s) => `<li>${html(s)}</li>`).join('')}</ol>`;

  function wegZiel(a) {
    const w = a.weg;
    $('aufgabe').innerHTML = `<p class="frage">Lies die Wegbeschreibung. Wo kommst du an? Tippe das Gebäude an.</p>
      <div class="weg-feld"><div class="plan" id="plan">${stadtplanSvg({ weg: w, klickbar: true })}</div>${liste(beschreibe(w))}</div>`;
    $('eingabe').innerHTML = '';
    let erledigt = false;
    $('plan').querySelectorAll('[data-haus]').forEach((g) => {
      const waehle = () => {
        if (erledigt) return;
        erledigt = true;
        const i = Number(g.dataset.haus);
        const richtigI = GEBAEUDE.indexOf(w.ziel);
        const ok = i === richtigI;
        $('plan').innerHTML = stadtplanSvg({ weg: w, zeigeWeg: true, markiert: [{ i: richtigI, klasse: 'richtig' }, ...(ok ? [] : [{ i, klasse: 'falsch' }])] });
        fertig(ok, ok ? [`Genau! Der Weg führt ${w.ziel.zu} ${w.ziel.symbol}.`]
          : [`Der Weg führt ${w.ziel.zu}. Er ist jetzt eingezeichnet – verfolge ihn mit dem Finger.`]);
      };
      g.addEventListener('click', waehle);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter') waehle(); });
    });
  }

  function wegWahl(a) {
    const w = a.weg;
    const richtig = beschreibe(w).join(' ');
    const varianten = new Set([richtig]);
    for (let n = 0; n < 20 && varianten.size < 3; n++) varianten.add(beschreibe(verfaelsche(w)).join(' '));
    const optionen = mische([...varianten]);
    $('aufgabe').innerHTML = `<p class="frage">Der Weg ${w.ziel.zu} ist eingezeichnet. Welche Beschreibung stimmt?</p>
      <div class="weg-feld"><div class="plan">${stadtplanSvg({ weg: w, zeigeWeg: true })}</div>
      <div class="weg-optionen">${optionen.map((o, i) => `<button type="button" class="knopf weg-option" data-i="${i}">${html(o.replace('Geh von 🧒 aus in Pfeilrichtung los. ', ''))}</button>`).join('')}</div></div>`;
    $('eingabe').innerHTML = '';
    let erledigt = false;
    $('aufgabe').querySelectorAll('.weg-option').forEach((b) => b.addEventListener('click', () => {
      if (erledigt) return;
      erledigt = true;
      const ok = optionen[Number(b.dataset.i)] === richtig;
      b.classList.add(ok ? 'richtig' : 'falsch');
      fertig(ok, ok ? ['Genau so geht der Weg.'] : ['Richtig wäre:', liste(beschreibe(w))]);
    }));
  }

  function wegLuecken(a) {
    const w = a.weg;
    // Lücken: jedes Abbiegen und die Seite des Ziels
    const luecken = [];
    const saetze = beschreibe(w).map((s) => {
      const m = s.match(/^(Bieg dort )(links|rechts)( ab\.)$/) || s.match(/^(.*auf der )(linken|rechten)( Seite\.)$/);
      if (!m) return html(s);
      const optionen = m[2].endsWith('en') ? ['linken', 'rechten'] : ['links', 'rechts'];
      luecken.push({ richtig: m[2], optionen, wahl: -1 });
      return `${html(m[1])}<button type="button" class="luecke-knopf" data-l="${luecken.length - 1}">?</button>${html(m[3])}`;
    });
    $('aufgabe').innerHTML = `<p class="frage">Der Weg ${w.ziel.zu} ist eingezeichnet. Ergänze die Beschreibung: Tippe auf die Fragezeichen.</p>
      <div class="weg-feld"><div class="plan">${stadtplanSvg({ weg: w, zeigeWeg: true })}</div>
      <ol class="weg-liste">${saetze.map((s) => `<li>${s}</li>`).join('')}</ol></div>`;
    $('eingabe').innerHTML = '<button type="button" class="knopf haupt" id="pruefen" disabled>Prüfen 🔍</button>';
    $('aufgabe').querySelectorAll('[data-l]').forEach((b) => b.addEventListener('click', () => {
      const l = luecken[Number(b.dataset.l)];
      l.wahl = (l.wahl + 1) % l.optionen.length;
      b.textContent = l.optionen[l.wahl];
      spiele('tipp');
      $('pruefen').disabled = luecken.some((x) => x.wahl < 0);
    }));
    $('pruefen').addEventListener('click', () => {
      let ok = true;
      $('aufgabe').querySelectorAll('[data-l]').forEach((b) => {
        const l = luecken[Number(b.dataset.l)];
        const r = l.optionen[l.wahl] === l.richtig;
        if (!r) { ok = false; b.textContent = `${l.optionen[l.wahl]} → ${l.richtig}`; }
        b.classList.add(r ? 'richtig' : 'falsch');
        b.disabled = true;
      });
      fertig(ok, ok ? ['Perfekt beschrieben!'] : ['Tipp: Dreh dich in Gedanken in die Richtung, in die du gerade gehst. Wo ist dann links?']);
    });
  }

  // ============================================================
  //  FREIES SCHREIBEN
  // ============================================================

  /** Automatische Checkliste für einen eigenen Text. */
  function pruefeText(text, a) {
    const sauber = text.trim();
    const saetze = sauber.split(/(?<=[.!?…])["“”]?\s+/).map((s) => s.trim()).filter(Boolean);
    const ergebnisse = [];
    ergebnisse.push({ ok: saetze.length >= a.minSaetze, text: `Mindestens ${a.minSaetze} Sätze (du hast ${saetze.length})` });
    const klein = saetze.filter((s) => { const z = s.replace(/^[„"“(]/, '').charAt(0); return z && z === z.toLowerCase() && z !== z.toUpperCase(); });
    ergebnisse.push({ ok: !klein.length, text: klein.length ? `Satzanfang groß – prüfe: „${klein[0].slice(0, 20)}…“` : 'Jeder Satz beginnt groß' });
    ergebnisse.push({ ok: /[.!?…]["“”]?$/.test(sauber), text: 'Am Ende steht ein Satzzeichen (. ! ?)' });
    const anfaenge = {};
    saetze.forEach((s) => { const w = s.replace(/^[„"“(]/, '').split(/[\s,]+/)[0]?.toLowerCase(); if (w) anfaenge[w] = (anfaenge[w] ?? 0) + 1; });
    const oft = Object.entries(anfaenge).filter(([w, n]) => n >= 3 || (n >= 2 && ['dann', 'und', 'da'].includes(w)));
    ergebnisse.push({ ok: !oft.length, text: oft.length ? `Abwechslungsreiche Satzanfänge – „${oft[0][0]}“ steht ${oft[0][1]}× vorne` : 'Abwechslungsreiche Satzanfänge' });
    const unddann = (sauber.toLowerCase().match(/und dann/g) ?? []).length;
    ergebnisse.push({ ok: unddann <= 1, text: unddann > 1 ? `„und dann“ kommt ${unddann}× vor – probier: danach, später, kurz darauf` : 'Kein „und dann … und dann“' });
    const klein2 = sauber.toLowerCase();
    (a.pruefe ?? []).forEach((p) => ergebnisse.push({ ok: p.woerter.some((w) => new RegExp(`(^|[^a-zäöüß])${w}([^a-zäöüß]|$)`).test(klein2)), text: p.text }));
    return ergebnisse;
  }

  function zeigeSchreiben(themaId, nr) {
    const a = TEXT_THEMA[themaId].aufgaben[nr];
    ctx.wechsleAnsicht('schreiben');
    ctx.leiste({ titel: html(a.titel), zurueck: () => zeigeThema(themaId) });
    let text = meins.entwuerfe[a.titel] ?? '';
    let speicherTimer = 0;
    $('buehne').innerHTML = `
      <section class="runde schreib-seite" style="--farbe:${TEXT_THEMA[themaId].farbe}">
        <div class="karte impuls"><span class="bild">${a.bild}</span><p>${html(a.impuls)}</p></div>
        <div class="satz-hilfen">${a.karten.map((k) => `<button type="button" class="chip karten-chip" data-karte="${html(k)}">${html(k)}</button>`).join('')}</div>
        <div class="karte schreibfeld" id="schreibfeld" aria-live="polite"></div>
        <div class="schreib-knoepfe">
          ${ctx.kannVorlesen() ? '<button type="button" class="knopf" id="text-lesen">🔊 Vorlesen</button>' : ''}
          <button type="button" class="knopf" id="text-pruefen">✔ Prüfen</button>
          <button type="button" class="knopf haupt" id="text-fertig">📒 Ins Schreibheft</button>
        </div>
        <div id="tasten"></div>
      </section>`;
    const zeichne = () => {
      $('schreibfeld').innerHTML = `${html(text).replace(/\n/g, '<br>')}<span class="cursor"></span>`;
      $('schreibfeld').scrollTop = $('schreibfeld').scrollHeight;
      clearTimeout(speicherTimer);
      speicherTimer = setTimeout(() => {
        if (text.trim()) meins.entwuerfe[a.titel] = text; else delete meins.entwuerfe[a.titel];
        ctx.speichern();
      }, 600);
    };
    const tippe = (z) => { if (text.length < 2000) { text += z; zeichne(); } };
    const tastatur = erstelleTastatur($('tasten'), {
      text: true,
      taste: (z) => { tippe(z); spiele('tipp'); },
      loeschen: () => { text = text.slice(0, -1); zeichne(); },
      fertig: () => zeigeCheckliste(),
    });
    ctx.nachAufraeumen(() => { tastatur.beenden(); clearTimeout(speicherTimer); if (text.trim()) meins.entwuerfe[a.titel] = text; ctx.speichern(); });
    ctx.setzeTippModus(() => tippe('\n'));
    $('buehne').querySelectorAll('[data-karte]').forEach((b) => b.addEventListener('click', () => {
      const davor = text && !/\s$/.test(text) ? ' ' : '';
      tippe(davor + b.dataset.karte + ' ');
      b.blur();
    }));
    $('text-lesen')?.addEventListener('click', () => ctx.vorlesen(text || 'Noch steht nichts da.'));
    function pruefe() {
      const ergebnisse = pruefeText(text, a);
      const n = ergebnisse.filter((e) => e.ok).length;
      spiele(n === ergebnisse.length ? 'combo' : 'tipp');
      return { n, gesamt: ergebnisse.length, html: `<h3>Checkliste: ${n} von ${ergebnisse.length}</h3><ul>${ergebnisse.map((e) => `<li class="${e.ok ? 'ok' : 'nok'}">${e.ok ? '✅' : '✏️'} ${html(e.text)}</li>`).join('')}</ul>` };
    }
    function zeigeCheckliste() {
      const { html: inhalt } = pruefe();
      const ebene = $('ebene');
      ebene.hidden = false;
      ebene.innerHTML = `<div class="dialog karte checkliste" role="dialog" aria-modal="true">${inhalt}
        <div class="ergebnis-knoepfe"><button type="button" class="knopf haupt" id="weiterschreiben">Weiterschreiben ✍️</button></div></div>`;
      const zu = () => { ebene.hidden = true; ebene.innerHTML = ''; };
      $('weiterschreiben').addEventListener('click', zu);
      $('weiterschreiben').focus();
      ctx.nachAufraeumen(zu);
    }
    $('text-pruefen').addEventListener('click', zeigeCheckliste);
    $('text-fertig').addEventListener('click', () => {
      if (!text.trim()) return;
      const { n, gesamt } = pruefe();
      const sterne = n === gesamt ? 3 : n >= gesamt - 1 ? 2 : n >= gesamt / 2 ? 1 : 0;
      meins.schreibheft.unshift({ id: `t${Date.now().toString(36)}`, titel: a.titel, text: text.trim(), datum: new Date().toLocaleDateString('de-DE'), sterne });
      meins.schreibheft = meins.schreibheft.slice(0, 50);
      delete meins.entwuerfe[a.titel];
      text = '';
      ctx.speichern();
      spiele('fertig');
      zeigeThema(themaId);
    });
    zeichne();
  }

  return { themenKarten, verbindeThemen, zeigeThema };
}
