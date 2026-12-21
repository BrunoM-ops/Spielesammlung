// ============================================================
//  MATHE – Logik & Rätsel: die Bildschirme
//
//  Jedes Rätsel wird gleich gestartet:
//    const lauf = starteHaeuser(buehne, { stufe, optik, verteiler, beiEnde });
//    lauf.stopp();
//  beiEnde({ sterne, richtig, falsch }) – das Mathe-Modul zeigt dann das Ergebnis.
//  (Zahlenfolgen laufen über die Spielform „Übung“ aus js/lernspiele/.)
// ============================================================

import { html, warte, zahlenfeldHtml, verbindeZahlenfeld } from '../../js/lernspiele/werkzeuge.js';
import { spiele } from '../../js/lernspiele/klang.js';
import { haeuserRaetsel, luegenRaetsel, schlussAufgabe, zahlenmauer, ANTWORTEN } from './logik.js';

const sterneNachFehlern = (fehler) => (fehler === 0 ? 3 : fehler <= 2 ? 2 : 1);
const SYMBOLE = ['🦊', '🐻', '🐼', '🐸', '🦁', '🐯', '🐰', '🐨', '🐵', '🦄'];

// ============================================================
//  WER WOHNT WO?
// ============================================================
export function starteHaeuser(buehne, { stufe, optik, verteiler, beiEnde }) {
  const r = haeuserRaetsel(stufe);
  const n = r.kinder.length;
  // wahl[key][kind] = Index des Werts oder -1
  const wahl = Object.fromEntries(r.kategorien.map((k) => [k.key, Array(n).fill(-1)]));
  const fest = new Set();          // per Tipp verratene Felder
  let fehler = 0, tipps = 0, fertig = false;
  verteiler.setze(null);

  const kopfZeile = `<tr><th></th>${r.kategorien.map((k) => `<th>${html(k.titel)}</th>`).join('')}</tr>`;
  buehne.innerHTML = `<div class="raetsel haeuser${n > 3 ? ' vier' : ''}">
    <section class="karte hinweis-karte">
      <h2>Wer wohnt wo?</h2>
      <p class="leise-text">Lies die Hinweise und tippe in der Tabelle an, was zu wem gehört. Jedes ${r.kategorien.map((k) => k.titel).join(', jedes ')} gibt es nur <b>einmal</b>. Tipp auf einen Hinweis, um ihn abzuhaken.</p>
      <ol class="hinweise">${r.hinweise.map((h, i) => `<li><button type="button" class="hinweis" data-hinweis="${i}">${html(h)}</button></li>`).join('')}</ol>
    </section>
    <section class="karte tabelle-karte">
      <table class="logik-tabelle"><thead>${kopfZeile}</thead><tbody>
      ${r.kinder.map((name, i) => `<tr><th><span class="kind-symbol">${SYMBOLE[i]}</span>${html(name)}</th>
        ${r.kategorien.map((k) => `<td><div class="wahl-chips">${k.werte.map((w, v) => `<button type="button" class="wert" data-kind="${i}" data-key="${k.key}" data-v="${v}" title="${html(w.name)}">${w.symbol}</button>`).join('')}</div></td>`).join('')}</tr>`).join('')}
      </tbody></table>
      <p class="hilfe-text" id="lr-meldung"></p>
      <div class="knopf-reihe">
        <button type="button" class="knopf" id="lr-tipp">💡 Tipp</button>
        <button type="button" class="knopf haupt" id="lr-pruefen" data-start>Prüfen</button>
      </div>
    </section>
  </div>`;
  const meldung = buehne.querySelector('#lr-meldung');

  function zeichne() {
    buehne.querySelectorAll('.wert').forEach((b) => {
      const { kind, key, v } = b.dataset;
      const an = wahl[key][kind] === Number(v);
      b.setAttribute('aria-pressed', String(an));
      b.classList.toggle('fest', fest.has(`${key}-${kind}`) && an);
      // Was schon bei einem anderen Kind gewählt ist, wird blass
      b.classList.toggle('vergeben', !an && wahl[key].some((x, j) => x === Number(v) && j !== Number(kind)));
    });
  }

  buehne.querySelectorAll('.hinweis').forEach((b) => b.addEventListener('click', () => b.classList.toggle('erledigt')));
  buehne.querySelectorAll('.wert').forEach((b) => b.addEventListener('click', () => {
    if (fertig) return;
    const kind = Number(b.dataset.kind), key = b.dataset.key, v = Number(b.dataset.v);
    if (fest.has(`${key}-${kind}`)) return;
    if (wahl[key][kind] === v) wahl[key][kind] = -1;
    else {
      const anderer = wahl[key].indexOf(v);
      if (anderer >= 0 && !fest.has(`${key}-${anderer}`)) wahl[key][anderer] = -1;
      else if (anderer >= 0) return; // per Tipp verraten – bleibt
      wahl[key][kind] = v;
      // Fehlt in einer Spalte nur noch ein Feld, ist es klar – automatisch eintragen
      const leer = wahl[key].map((x, j) => (x < 0 ? j : -1)).filter((j) => j >= 0);
      if (leer.length === 1) wahl[key][leer[0]] = [...Array(n).keys()].find((x) => !wahl[key].includes(x));
    }
    spiele('tick', optik);
    meldung.textContent = '';
    zeichne();
  }));

  buehne.querySelector('#lr-tipp').addEventListener('click', () => {
    if (fertig) return;
    const falsche = [];
    r.kategorien.forEach((k) => { for (let i = 0; i < n; i++) if (wahl[k.key][i] !== r.loesung[k.key][i]) falsche.push([k.key, i]); });
    if (!falsche.length) { meldung.textContent = 'Alles schon richtig – tippe auf „Prüfen“!'; return; }
    const [key, i] = falsche[Math.floor(Math.random() * falsche.length)];
    const v = r.loesung[key][i];
    const anderer = wahl[key].indexOf(v);
    if (anderer >= 0) wahl[key][anderer] = -1;
    wahl[key][i] = v;
    fest.add(`${key}-${i}`);
    tipps++;
    const kat = r.kategorien.find((k) => k.key === key);
    meldung.innerHTML = `💡 ${html(r.kinder[i])}: ${kat.werte[v].symbol} ${html(kat.werte[v].name)} – das steht jetzt fest.`;
    zeichne();
  });

  buehne.querySelector('#lr-pruefen').addEventListener('click', async () => {
    if (fertig) return;
    const leer = r.kategorien.some((k) => wahl[k.key].includes(-1));
    if (leer) { meldung.textContent = 'Fülle erst alle Felder aus.'; spiele('falsch', optik); return; }
    let richtig = 0, alle = 0;
    r.kategorien.forEach((k) => { for (let i = 0; i < n; i++) { alle++; if (wahl[k.key][i] === r.loesung[k.key][i]) richtig++; } });
    if (richtig === alle) {
      fertig = true;
      spiele('sieg', optik);
      meldung.innerHTML = '🎉 <b>Gelöst!</b> Du hast es logisch herausgefunden.';
      buehne.querySelector('.logik-tabelle').classList.add('geloest');
      await warte(1600);
      beiEnde({ sterne: Math.max(1, 3 - Math.min(2, fehler + tipps)), richtig: 1, falsch: fehler, tipps });
      return;
    }
    fehler++;
    spiele('falsch', optik);
    meldung.innerHTML = `${richtig} von ${alle} Feldern stimmen. Lies die Hinweise noch einmal – passt jeder Hinweis zu deiner Tabelle?`;
  });

  zeichne();
  return { stopp() { fertig = true; } };
}

// ============================================================
//  WER LÜGT?  (3 Rätsel pro Runde)
// ============================================================
export function starteLuegen(buehne, { stufe, optik, verteiler, beiEnde }) {
  let runde = 0, fehler = 0, aus = false;
  const RUNDEN = 3;
  verteiler.setze(null);

  function zeige() {
    const r = luegenRaetsel(stufe);
    let geloest = false;
    buehne.innerHTML = `<div class="raetsel luegen">
      <div class="kopfzeile"><span>Rätsel ${runde + 1} / ${RUNDEN}</span><span class="mitte">Wer lügt?</span><span></span></div>
      <section class="karte">
        <p class="geschichte">${html(r.geschichte.was)} Die Kinder sagen:</p>
        <div class="sprechblasen">${r.aussagen.map((a) => `<div class="sprecher"><span class="kind-symbol gross">${SYMBOLE[a.von]}</span><b>${html(r.kinder[a.von])}</b><span class="blase">„${html(a.text)}“</span></div>`).join('')}</div>
        <p class="regel">🔎 ${html(r.regelText)}</p>
      </section>
      <h2 class="frage">${html(r.geschichte.frage)}</h2>
      <div class="wahl antworten">${r.kinder.map((k, i) => `<button type="button" data-kind="${i}" ${i === 0 ? 'data-start' : ''}>${SYMBOLE[i]} ${html(k)}</button>`).join('')}</div>
      <div class="erklaerung" id="lr-erkl"></div>
    </div>`;
    const erkl = buehne.querySelector('#lr-erkl');
    buehne.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => {
      if (geloest || aus) return;
      const i = Number(b.dataset.kind);
      if (i === r.taeter) {
        geloest = true;
        b.classList.add('richtig');
        spiele('richtig', optik);
        erkl.innerHTML = `<div class="karte"><p><b>Richtig!</b> So kann man es beweisen – man probiert jede Möglichkeit aus:</p>
          <ul>${r.erklaerung.map((e) => `<li class="${e.ok ? 'gut' : ''}">${html(e.text)}</li>`).join('')}</ul>
          <div class="knopf-reihe"><button type="button" class="knopf haupt" id="lr-weiter" data-start>Weiter</button></div></div>`;
        buehne.querySelector('#lr-weiter').addEventListener('click', weiter);
        buehne.querySelector('#lr-weiter').focus({ preventScroll: true });
        erkl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else {
        fehler++;
        b.classList.add('falsch');
        b.disabled = true;
        spiele('falsch', optik);
        const e = r.erklaerung.find((x) => x.taeter === r.kinder[i]);
        erkl.innerHTML = `<div class="karte"><p><b>Das kann nicht sein.</b> ${html(e.text)}</p><p class="leise-text">Probier eine andere Möglichkeit.</p></div>`;
      }
    }));
    verteiler.fokusAufStart();
  }

  function weiter() {
    runde++;
    if (runde >= RUNDEN) { aus = true; spiele('sieg', optik); beiEnde({ sterne: sterneNachFehlern(fehler), richtig: RUNDEN, falsch: fehler }); return; }
    zeige();
  }
  zeige();
  return { stopp() { aus = true; } };
}

// ============================================================
//  LOGISCHE SCHLÜSSE  (8 Aufgaben pro Runde)
// ============================================================
export function starteSchluesse(buehne, { stufe, optik, verteiler, beiEnde }) {
  const ANZAHL = 8;
  let nr = 0, richtig = 0, aus = false;
  const gesehen = new Set();
  verteiler.setze(null);

  function neu() {
    let a;
    for (let i = 0; i < 20; i++) { a = schlussAufgabe(stufe); if (!gesehen.has(a.saetze.join())) break; }
    gesehen.add(a.saetze.join());
    let beantwortet = false;
    buehne.innerHTML = `<div class="raetsel schluesse">
      <div class="kopfzeile"><span>${nr + 1} / ${ANZAHL}</span><span class="mitte">Logische Schlüsse</span><span>✔ ${richtig}</span></div>
      ${nr === 0 ? '<p class="leise-text">Wichtig: Es zählt nur, was in den Sätzen steht – nicht, was in echt stimmt.</p>' : ''}
      <section class="karte saetze">${a.saetze.map((s) => `<p>${html(s)}</p>`).join('')}</section>
      <h2 class="frage">${html(a.frage)}</h2>
      <div class="wahl drei antworten">${ANTWORTEN.map((t, i) => `<button type="button" data-antwort="${i}" ${i === 0 ? 'data-start' : ''}>${t === 'Ja' ? '👍 Ja' : t === 'Nein' ? '👎 Nein' : '🤷 Kann man<br>nicht wissen'}</button>`).join('')}</div>
      <div class="erklaerung" id="lr-erkl"></div>
    </div>`;
    const erkl = buehne.querySelector('#lr-erkl');
    buehne.querySelectorAll('[data-antwort]').forEach((b) => b.addEventListener('click', () => {
      if (beantwortet || aus) return;
      beantwortet = true;
      const gewaehlt = ANTWORTEN[Number(b.dataset.antwort)];
      const ok = gewaehlt === a.antwort;
      if (ok) richtig++;
      b.classList.add(ok ? 'richtig' : 'falsch');
      buehne.querySelectorAll('[data-antwort]').forEach((x) => { if (ANTWORTEN[Number(x.dataset.antwort)] === a.antwort) x.classList.add('richtig'); });
      spiele(ok ? 'richtig' : 'falsch', optik);
      erkl.innerHTML = `<div class="karte"><p><b>${ok ? 'Richtig!' : `Die Antwort ist: ${html(a.antwort)}.`}</b> ${a.erklaerung}</p>
        <div class="knopf-reihe"><button type="button" class="knopf haupt" id="lr-weiter" data-start>Weiter</button></div></div>`;
      const w = buehne.querySelector('#lr-weiter');
      w.addEventListener('click', () => {
        nr++;
        if (nr >= ANZAHL) {
          aus = true;
          const sterne = richtig >= ANZAHL ? 3 : richtig >= ANZAHL - 2 ? 2 : 1;
          spiele(sterne === 3 ? 'sieg' : 'ende', optik);
          beiEnde({ sterne, richtig, falsch: ANZAHL - richtig });
        } else neu();
      });
      w.focus({ preventScroll: true });
    }));
    verteiler.fokusAufStart();
  }
  neu();
  return { stopp() { aus = true; } };
}

// ============================================================
//  ZAHLENMAUERN  (3 Mauern pro Runde)
// ============================================================
export function starteMauern(buehne, { stufe, optik, verteiler, beiEnde }) {
  const RUNDEN = 3;
  let runde = 0, fehler = 0, aus = false;

  function neu() {
    const m = zahlenmauer(stufe);
    const offen = new Set(m.versteckt);
    let aktiv = null, text = '';
    const wert = (k) => { const [ri, i] = k.split('-').map(Number); return m.reihen[ri][i]; };
    const reihenHtml = [...m.reihen].map((reihe, ri) => ({ reihe, ri })).reverse().map(({ reihe, ri }) => `
      <div class="mauer-reihe">${reihe.map((z, i) => {
        const k = `${ri}-${i}`;
        return offen.has(k) ? `<button type="button" class="stein offen" data-stein="${k}">?</button>` : `<span class="stein">${z}</span>`;
      }).join('')}</div>`).join('');
    buehne.innerHTML = `<div class="raetsel mauer">
      <div class="kopfzeile"><span>Mauer ${runde + 1} / ${RUNDEN}</span><span class="mitte">Zahlenmauer</span><span>${fehler ? `✘ ${fehler}` : ''}</span></div>
      <p class="leise-text">Jeder Stein ist die Summe der beiden Steine darunter. Tippe auf ein Fragezeichen.${stufe >= 2 ? ' Manchmal musst du minus rechnen!' : ''}</p>
      <div class="mauer-bau">${reihenHtml}</div>
      ${zahlenfeldHtml()}
    </div>`;
    const steine = [...buehne.querySelectorAll('.stein.offen')];
    const waehle = (b) => {
      if (!b) return;
      aktiv = b; text = '';
      steine.forEach((s) => s.classList.toggle('aktiv', s === b));
    };
    steine.forEach((s) => s.addEventListener('click', () => waehle(s)));
    waehle(steine[0]);

    async function pruefe() {
      if (!aktiv || !text || aus) return;
      const k = aktiv.dataset.stein;
      if (Number(text) === wert(k)) {
        spiele('richtig', optik);
        aktiv.textContent = text;
        aktiv.classList.remove('offen', 'aktiv');
        aktiv.classList.add('geloest');
        aktiv.disabled = true;
        offen.delete(k);
        const naechster = steine.find((s) => offen.has(s.dataset.stein));
        if (!naechster) {
          await warte(700);
          runde++;
          if (runde >= RUNDEN) { aus = true; verteiler.setze(null); spiele('sieg', optik); beiEnde({ sterne: sterneNachFehlern(fehler), richtig: RUNDEN, falsch: fehler }); }
          else neu();
          return;
        }
        waehle(naechster);
      } else {
        fehler++;
        spiele('falsch', optik);
        aktiv.classList.remove('wackeln'); void aktiv.offsetWidth; aktiv.classList.add('wackeln');
        aktiv.textContent = '?';
        text = '';
        buehne.querySelector('.kopfzeile span:last-child').textContent = `✘ ${fehler}`;
      }
    }
    const ziffer = (z) => { if (!aktiv || text.length >= 4) return; text += z; aktiv.textContent = text; };
    const loeschen = () => { if (!aktiv) return; text = text.slice(0, -1); aktiv.textContent = text || '?'; };
    verbindeZahlenfeld(buehne.querySelector('.zahlenfeld'), { ziffer, loeschen, ok: pruefe });
    const naechsterStein = (d) => { const i = steine.indexOf(aktiv); const offene = steine.filter((s) => offen.has(s.dataset.stein)); const j = offene.indexOf(aktiv); waehle(offene[(j + d + offene.length) % offene.length] ?? steine[i]); };
    verteiler.setze({ ziffer, loeschen, ok: pruefe, rechts: () => naechsterStein(1), links: () => naechsterStein(-1), hoch: () => naechsterStein(-1), runter: () => naechsterStein(1) });
  }
  neu();
  return { stopp() { aus = true; verteiler.setze(null); } };
}

