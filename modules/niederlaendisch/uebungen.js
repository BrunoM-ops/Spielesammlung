// ============================================================
//  NIEDERLÄNDISCH – die einzelnen Übungen
//
//  Jede Übung hat:
//    name, nl, bild, info   Anzeige im Menü
//    erzeuge(woerter, hilfen)  baut eine Runde: { aufgaben: [...] }
//                           (nur einfache Daten → lässt sich als
//                            Zwischenstand speichern)
//    zeige(ctx, aufgabe)    zeichnet eine Aufgabe auf ctx.buehne
//    sterne(runde)          optional: eigene Sterne-Regel (0–3)
//
//  ctx (vom Rahmen in spiel.js):
//    buehne      Element, in das gezeichnet wird
//    wort(nl)    Wort-Objekt zu einem niederländischen Wort
//    runde       Zustand der Runde (darf verändert werden)
//    treffer(ok, nl)  eine Antwort werten (für Statistik und Sterne)
//    weiter()    nächste Aufgabe (oder Ende)
//    sprich(text, {langsam}), ton(art)
// ============================================================

import { satzZu, mitArtikel, artikelWoerter, ausspracheTipps, FORMEN, FORM_FARBEN, ZAHLWOERTER, ORDNUNGSZAHLEN } from './woerter.js';

// ---------- kleine Helfer ----------
export const mische = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const zufall = (a) => a[Math.floor(Math.random() * a.length)];
export const html = (t) => String(t).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));

/** Bild zu einem Wort: Emoji, Farbklecks oder große Zahl. */
export function bildHtml(w, klasse = '') {
  if (w.farbe) return `<span class="bild klecks ${klasse}" style="--klecks:${w.farbe}" aria-hidden="true"></span>`;
  if (w.text != null) return `<span class="bild zahl text ${klasse}" aria-hidden="true">${html(w.text)}</span>`;
  if (w.zahl != null) return `<span class="bild zahl ${klasse}" aria-hidden="true">${w.zahl}</span>`;
  return `<span class="bild emoji ${klasse}" aria-hidden="true">${w.bild}</span>`;
}

const LAUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9 h4 l5 -4 v14 l-5 -4 h-4 z"/><path d="M16 8.5 a5 5 0 0 1 0 7"/><path d="M18.5 6 a8.5 8.5 0 0 1 0 12"/></svg>';
export const lautKnopf = (gross = false) => `<button type="button" class="knopf laut ${gross ? 'riesig' : ''}" data-laut title="Anhören">${LAUT}</button>`;

/** Wort mit farbigem Artikel: „de“ blau, „het“ orange. */
const artikelHtml = (w) => (w.artikel ? `<i class="artikel ${w.artikel}">${w.artikel}</i> ` : '') + html(w.nl);
/** Kleine Aussprache-Hilfe unter der Karte. */
const tippsHtml = (w) => {
  const tipps = ausspracheTipps(w.nl);
  return tipps.length ? `<p class="aussprache">👄 ${tipps.map(([l, t]) => `<span><b>${l}</b> ${t}</span>`).join('')}</p>` : '';
};

/** n andere Wörter als Ablenkung (ohne gleiches Bild). */
function ablenker(woerter, w, n) {
  const bild = (x) => x.bild ?? x.farbe ?? x.zahl ?? x.text;
  const andere = woerter.filter((x) => x.nl !== w.nl && bild(x) !== bild(w));
  return mische(andere).slice(0, n).map((x) => x.nl);
}

/** Antwort-Knöpfe: Falsche werden ausgegraut, die Richtige leuchtet. */
function auswahl(ctx, aufgabe, knoepfe, { beiRichtig } = {}) {
  let erster = true;
  knoepfe.forEach((k) => k.addEventListener('click', () => {
    if (ctx.runde.gesperrt) return;
    if (k.dataset.nl === aufgabe.w) {
      ctx.runde.gesperrt = true;
      k.classList.add('richtig');
      ctx.treffer(erster, aufgabe.zaehlt ?? aufgabe.w);
      beiRichtig?.();
      ctx.weiterNachSprache(1300);
    } else {
      erster = false;
      k.classList.add('falsch');
      k.disabled = true;
      ctx.ton('falsch');
    }
  }));
}

// ============================================================
export const UEBUNGEN = {
  // ---------- 1. Karten: anschauen, anhören, umdrehen ----------
  karten: {
    name: 'Wörter entdecken', nl: 'Kijk en luister', bild: '🃏',
    info: 'Wörter anschauen und anhören. Umdrehen zeigt Deutsch.',
    erzeuge: (woerter) => ({ aufgaben: woerter.map((w) => ({ w: w.nl })), ohneWertung: true }),
    zeige(ctx, a) {
      const w = ctx.wort(a.w);
      const r = ctx.runde;
      ctx.buehne.innerHTML = `
        <p class="anweisung">Kijk en luister! <small>Tippe auf die Karte: Du hörst das Wort. Sag es laut nach – nur für dich, das iPad hört nicht zu.</small></p>
        <button type="button" class="karteikarte" id="karte" title="Anhören">
          <span class="vorne">${bildHtml(w, 'gross')}<b class="wort-gross">${artikelHtml(w)}</b><span class="satz">${html(satzZu(w))}</span></span>
          <span class="hinten"><b class="wort-gross">${html(w.de)}</b><span class="satz">${html(mitArtikel(w))}</span></span>
        </button>
        ${tippsHtml(w)}
        <div class="reihe">
          <button type="button" class="knopf" id="vor" ${r.nr === 0 ? 'disabled' : ''}>‹</button>
          <button type="button" class="knopf" id="langsam" title="Langsam anhören">🐢 Langsam</button>
          <button type="button" class="knopf" id="drehen" title="Deutsch zeigen">↻ Deutsch</button>
          <button type="button" class="knopf haupt" id="nach">${r.nr === r.aufgaben.length - 1 ? 'Fertig ✓' : 'Weiter ›'}</button>
        </div>
        <p class="leise">Karte ${r.nr + 1} von ${r.aufgaben.length}</p>`;
      const karte = ctx.buehne.querySelector('#karte');
      karte.addEventListener('click', () => {
        if (karte.classList.contains('umgedreht')) karte.classList.remove('umgedreht');
        ctx.sprich(`${mitArtikel(w)}. ${satzZu(w)}`);
      });
      ctx.buehne.querySelector('#drehen').addEventListener('click', () => karte.classList.toggle('umgedreht'));
      ctx.buehne.querySelector('#langsam').addEventListener('click', () => ctx.sprich(mitArtikel(w), { langsam: true }));
      ctx.buehne.querySelector('#vor').addEventListener('click', () => { r.nr -= 2; ctx.weiter(); });
      ctx.buehne.querySelector('#nach').addEventListener('click', () => ctx.weiter());
      ctx.sprich(mitArtikel(w));
    },
    sterne: () => 1, // fürs Anschauen gibt es einen Stern
  },

  // ---------- 2. Hören: Wort hören, passendes Bild antippen ----------
  hoeren: {
    name: 'Hör genau!', nl: 'Luister en tik', bild: '👂',
    info: 'Du hörst ein Wort. Tippe das passende Bild an.',
    erzeuge: (woerter, alle) => ({
      aufgaben: woerter.slice(0, 8).map((w) => ({ w: w.nl, wahl: mische([w.nl, ...ablenker(alle, w, 3)]) })),
    }),
    zeige(ctx, a) {
      const w = ctx.wort(a.w);
      ctx.buehne.innerHTML = `
        <p class="anweisung">Luister en tik! <small>Hör zu und tippe das Bild an.</small></p>
        <div class="reihe">${lautKnopf(true)}${ctx.ohneStimme ? `<b class="wort-gross">${html(w.nl)}</b>` : ''}</div>
        <div class="raster vier">${a.wahl.map((nl) => `
          <button type="button" class="wahl bildwahl" data-nl="${html(nl)}" aria-label="Bild">${bildHtml(ctx.wort(nl))}</button>`).join('')}
        </div>`;
      ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(w.nl, { langsam: ctx.runde.langsam = !ctx.runde.langsam }));
      auswahl(ctx, a, [...ctx.buehne.querySelectorAll('[data-nl]')], {
        beiRichtig: () => {
          ctx.buehne.querySelector('.richtig').insertAdjacentHTML('beforeend', `<b class="unterschrift">${html(mitArtikel(w))}</b>`);
          ctx.sprich(satzZu(w));
        },
      });
      ctx.runde.langsam = false;
      ctx.sprich(w.nl);
    },
  },

  // ---------- 3. Benennen: Bild sehen, richtiges Wort wählen ----------
  benennen: {
    name: 'Was ist das?', nl: 'Wat is dat?', bild: '🖼️',
    info: 'Du siehst ein Bild. Welches Wort passt?',
    erzeuge: (woerter, alle) => ({
      aufgaben: woerter.slice(0, 8).map((w) => ({ w: w.nl, wahl: mische([w.nl, ...ablenker(alle, w, 3)]) })),
    }),
    zeige(ctx, a) {
      const w = ctx.wort(a.w);
      ctx.buehne.innerHTML = `
        <p class="anweisung">Wat is dat? <small>Was ist das? Lies und tippe an.</small></p>
        <div class="einzelbild">${bildHtml(w, 'riesig')}</div>
        <div class="raster zwei">${a.wahl.map((nl) => `
          <button type="button" class="wahl wortwahl" data-nl="${html(nl)}">${html(nl)}</button>`).join('')}
        </div>`;
      auswahl(ctx, a, [...ctx.buehne.querySelectorAll('[data-nl]')], {
        beiRichtig: () => {
          ctx.buehne.querySelector('.anweisung').innerHTML = `${html(satzZu(w))} <small>${html(mitArtikel(w))} = ${html(w.de)}</small>`;
          ctx.sprich(satzZu(w));
        },
      });
    },
  },

  // ---------- 4. Schreiben: Buchstaben in der richtigen Reihenfolge ----------
  schreiben: {
    name: 'Buchstaben legen', nl: 'Leg het woord', bild: '🔤',
    info: 'Lege das Wort aus Buchstaben-Steinen.',
    erzeuge: (woerter) => ({
      aufgaben: woerter.filter((w) => w.nl.replace(/[^\p{L}]/gu, '').length <= 10).slice(0, 6).map((w) => ({ w: w.nl })),
    }),
    zeige(ctx, a) {
      const w = ctx.wort(a.w);
      const zeichen = [...w.nl];
      // Leerzeichen und Bindestriche sind schon da
      const offen = zeichen.map((z, i) => (/\p{L}/u.test(z) ? i : -1)).filter((i) => i >= 0);
      const steine = mische(offen.map((i) => zeichen[i]));
      let pos = 0;
      let fehlerfrei = true;
      ctx.buehne.innerHTML = `
        <p class="anweisung">Leg het woord! <small>Lege das Wort: ${html(w.de)}</small></p>
        <div class="reihe">${bildHtml(w, 'gross')}${lautKnopf()}</div>
        <div class="luecken">${zeichen.map((z, i) => (offen.includes(i) ? '<span class="luecke"></span>' : `<span class="luecke fest">${z === ' ' ? '&nbsp;' : html(z)}</span>`)).join('')}</div>
        <div class="steine">${steine.map((z) => `<button type="button" class="wahl stein" data-z="${html(z)}">${html(z)}</button>`).join('')}</div>
        <div class="reihe"><button type="button" class="knopf leise" id="tipp">💡 Tipp</button></div>`;
      const luecken = [...ctx.buehne.querySelectorAll('.luecke')];
      const tippe = (k) => {
        if (pos >= offen.length || k.disabled) return;
        if (k.dataset.z === zeichen[offen[pos]]) {
          luecken[offen[pos]].textContent = k.dataset.z;
          luecken[offen[pos]].classList.add('voll');
          k.disabled = true;
          k.classList.add('weg');
          pos++;
          ctx.ton('tipp');
          if (pos === offen.length) {
            ctx.buehne.querySelector('.luecken').classList.add('geschafft');
            ctx.treffer(fehlerfrei, w.nl);
            ctx.sprich(w.nl);
            ctx.weiterNachSprache(1500);
          } else {
            // Fokus bleibt bei den Steinen (für Tastatur/Gamepad)
            ctx.buehne.querySelector('.stein:not(:disabled)')?.focus({ preventScroll: true });
          }
        } else {
          fehlerfrei = false;
          k.classList.remove('wackeln'); void k.offsetWidth; k.classList.add('wackeln');
          ctx.ton('falsch');
        }
      };
      ctx.buehne.querySelectorAll('.stein').forEach((k) => k.addEventListener('click', () => tippe(k)));
      ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(w.nl, { langsam: true }));
      ctx.buehne.querySelector('#tipp').addEventListener('click', () => {
        if (pos >= offen.length) return;
        fehlerfrei = false;
        const k = [...ctx.buehne.querySelectorAll('.stein:not(:disabled)')].find((s) => s.dataset.z === zeichen[offen[pos]]);
        k?.classList.add('tipp-leuchten');
        setTimeout(() => k?.classList.remove('tipp-leuchten'), 1200);
      });
      ctx.sprich(w.nl);
    },
  },

  // ---------- 5. de of het? Der richtige Artikel ----------
  dehet: {
    name: 'de oder het?', nl: 'De of het?', bild: '🔀',
    info: 'Welcher Artikel gehört zum Wort?',
    erzeuge: (woerter) => ({ aufgaben: artikelWoerter(woerter).slice(0, 8).map((w) => ({ w: w.nl })) }),
    zeige(ctx, a) {
      const w = ctx.wort(a.w);
      ctx.buehne.innerHTML = `
        <p class="anweisung">De of het? <small>Tipp: Oft ist <b>de</b> = der/die und <b>het</b> = das. Aber nicht immer!</small></p>
        <div class="einzelbild">${bildHtml(w, 'riesig')}</div>
        <p class="satz-gross"><span class="lueckenwort">___</span> ${html(w.nl)} <small>${html(w.de)}</small></p>
        <div class="raster zwei">${['de', 'het'].map((x) => `
          <button type="button" class="wahl wortwahl artikel ${x}" data-nl="${x}">${x}</button>`).join('')}
        </div>`;
      auswahl(ctx, { w: w.artikel, zaehlt: w.nl }, [...ctx.buehne.querySelectorAll('[data-nl]')], {
        beiRichtig: () => {
          const l = ctx.buehne.querySelector('.lueckenwort');
          l.textContent = w.artikel;
          l.classList.add('gefuellt');
          ctx.sprich(mitArtikel(w));
        },
      });
    },
  },

  // ---------- 6. Memory: Bild und Wort finden ----------
  memory: {
    name: 'Memory', nl: 'Zoek de paren', bild: '🧩',
    info: 'Finde immer Bild und Wort, die zusammengehören.',
    erzeuge: (woerter) => {
      const paare = woerter.slice(0, 6).map((w) => w.nl);
      const karten = mische(paare.flatMap((nl) => [{ nl, art: 'bild' }, { nl, art: 'wort' }]));
      return { aufgaben: [{ karten, gefunden: [], versuche: 0 }] };
    },
    zeige(ctx, a) {
      ctx.buehne.innerHTML = `
        <p class="anweisung">Zoek de paren! <small>Finde Bild und Wort.</small></p>
        <div class="memory">${a.karten.map((k, i) => `
          <button type="button" class="wahl memo ${a.gefunden.includes(k.nl) ? 'offen paar' : ''}" data-i="${i}">
            <span class="memo-vorne">${k.art === 'bild' ? bildHtml(ctx.wort(k.nl)) : `<b>${html(k.nl)}</b>`}</span>
            <span class="memo-hinten">?</span>
          </button>`).join('')}
        </div>
        <p class="leise" id="versuche">Versuche: ${a.versuche}</p>`;
      const knoepfe = [...ctx.buehne.querySelectorAll('.memo')];
      let offen = [];
      knoepfe.forEach((k) => k.addEventListener('click', () => {
        const karte = a.karten[k.dataset.i];
        if (offen.length === 2 || k.classList.contains('offen')) return;
        k.classList.add('offen');
        offen.push(k);
        ctx.sprich(karte.nl);
        if (offen.length < 2) return;
        a.versuche++;
        ctx.buehne.querySelector('#versuche').textContent = `Versuche: ${a.versuche}`;
        const [x, y] = offen.map((o) => a.karten[o.dataset.i]);
        if (x.nl === y.nl) {
          a.gefunden.push(x.nl);
          offen.forEach((o) => o.classList.add('paar'));
          offen = [];
          ctx.ton('richtig');
          if (a.gefunden.length * 2 === a.karten.length) {
            ctx.runde.fehler = Math.max(0, a.versuche - a.gefunden.length);
            ctx.weiterNachSprache(1000);
          }
        } else {
          setTimeout(() => { offen.forEach((o) => o.classList.remove('offen')); offen = []; }, 1100);
        }
      }));
    },
    // 6 Paare: bis 3 Fehlversuche = 3 Sterne, bis 7 = 2 Sterne
    sterne: (r) => (r.fehler <= 3 ? 3 : r.fehler <= 7 ? 2 : 1),
  },

  // ---------- 7. Blitz-Runde: Stimmt das? So schnell wie möglich ----------
  blitz: {
    name: 'Blitz-Runde', nl: 'Snelle quiz', bild: '⚡',
    info: '60 Sekunden: Passt das Wort zum Bild? Ja oder Nein!',
    erzeuge: () => ({ aufgaben: [{ zeit: 60, punkte: 0, serie: 0, frage: null }], blitz: true }),
    zeige(ctx, a) {
      const alle = ctx.themaWoerter;
      ctx.buehne.innerHTML = `
        <div class="blitz-kopf"><span class="uhr" id="uhr">⏱ ${a.zeit}</span><span class="punkte" id="punkte">⚡ ${a.punkte}</span></div>
        <div class="balken"><i id="zeitbalken" style="width:${(a.zeit / 60) * 100}%"></i></div>
        <div class="blitz-karte" id="frage"></div>
        <div class="reihe gross-reihe">
          <button type="button" class="wahl ja-nein nein" data-a="nein" title="Falsch (←)">✗</button>
          <button type="button" class="wahl ja-nein ja" data-a="ja" title="Richtig (→)">✓</button>
        </div>
        <p class="leise">Taste ← = falsch, → = richtig</p>`;
      const neueFrage = () => {
        const w = zufall(alle);
        const stimmt = Math.random() < 0.5;
        const gezeigt = stimmt ? w.nl : (ablenker(alle, w, 1)[0] ?? w.nl);
        a.frage = { w: w.nl, gezeigt };
        zeigeFrage();
      };
      const zeigeFrage = () => {
        const w = ctx.wort(a.frage.w);
        ctx.buehne.querySelector('#frage').innerHTML = `${bildHtml(w, 'gross')}<b class="wort-gross">${html(a.frage.gezeigt)}</b>`;
      };
      const antwort = (ja) => {
        if (a.zeit <= 0) return;
        const ok = (a.frage.w === a.frage.gezeigt) === ja;
        const karte = ctx.buehne.querySelector('#frage');
        karte.classList.remove('gut', 'schlecht'); void karte.offsetWidth;
        karte.classList.add(ok ? 'gut' : 'schlecht');
        if (ok) { a.serie++; a.punkte += a.serie >= 5 ? 2 : 1; ctx.ton('richtig'); } else { a.serie = 0; ctx.ton('falsch'); }
        ctx.treffer(ok, a.frage.w, { nurStatistik: true });
        ctx.buehne.querySelector('#punkte').textContent = `⚡ ${a.punkte}${a.serie >= 5 ? ' 🔥' : ''}`;
        neueFrage();
      };
      ctx.buehne.querySelectorAll('[data-a]').forEach((k) => k.addEventListener('click', () => antwort(k.dataset.a === 'ja')));
      ctx.taste('links', () => antwort(false));
      ctx.taste('rechts', () => antwort(true));
      if (a.frage) zeigeFrage(); else neueFrage();
      ctx.uhr(() => {
        a.zeit--;
        ctx.buehne.querySelector('#uhr').textContent = `⏱ ${a.zeit}`;
        ctx.buehne.querySelector('#zeitbalken').style.width = `${(a.zeit / 60) * 100}%`;
        if (a.zeit <= 0) { ctx.runde.punkte = a.punkte; ctx.weiter(); return false; }
        return true;
      });
    },
    sterne: (r) => (r.punkte >= 20 ? 3 : r.punkte >= 12 ? 2 : r.punkte >= 1 ? 1 : 0),
  },

  // ---------- 8. Farben & Formen: beschreiben und verstehen ----------
  formen: {
    name: 'Farben & Formen', nl: 'Beschrijf het', bild: '🔷',
    info: '„Tik op de blauwe ster.“ – Farben, Formen und Zahlen verstehen und beschreiben.',
    erzeuge: () => ({
      aufgaben: Array.from({ length: 8 }, (_, i) => formAufgabe(['tippe', 'beschreibe', 'zaehle'][i % 3])),
    }),
    zeige(ctx, a) {
      const form = FORMEN.find((f) => f.nl === a.form);
      const gebeugt = FORM_FARBEN[a.farbe];
      const ziel = a.art === 'zaehle' ? `${gebeugt} ${form.mehr}` : `${form.artikel} ${gebeugt} ${form.nl}`;
      if (a.art === 'tippe') {
        ctx.buehne.innerHTML = `
          <p class="anweisung">Tik op ${html(ziel)}! <small>Tippe die richtige Form an.</small></p>
          <div class="reihe">${lautKnopf()}</div>
          <div class="raster formen">${a.felder.map((f, i) => `<button type="button" class="wahl formwahl" data-nl="${i === a.loesung ? 'ziel' : 'nein' + i}" aria-label="Form">${formSvg(f.form, f.farbe)}</button>`).join('')}</div>`;
        const satz = `Tik op ${ziel}.`;
        ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(satz));
        auswahl(ctx, { w: 'ziel' }, [...ctx.buehne.querySelectorAll('[data-nl]')], { beiRichtig: () => ctx.sprich(`Ja! ${ziel}.`) });
        ctx.sprich(satz);
      } else if (a.art === 'beschreibe') {
        ctx.buehne.innerHTML = `
          <p class="anweisung">Wat zie je? <small>Welcher Satz beschreibt das Bild?</small></p>
          <div class="einzelbild">${formSvg(a.form, a.farbe, 'riesig')}</div>
          <div class="raster eins">${a.saetze.map((s) => `<button type="button" class="wahl wortwahl" data-nl="${html(s)}">${html(s)}</button>`).join('')}</div>`;
        auswahl(ctx, { w: a.saetze[a.loesung] }, [...ctx.buehne.querySelectorAll('[data-nl]')], { beiRichtig: () => ctx.sprich(a.saetze[a.loesung]) });
      } else {
        const frage = `Hoeveel ${ziel} zie je?`;
        ctx.buehne.innerHTML = `
          <p class="anweisung">${html(frage)} <small>Wie viele? Zähle genau.</small></p>
          <div class="reihe">${lautKnopf()}</div>
          <div class="szene">${a.felder.map((f) => formSvg(f.form, f.farbe)).join('')}</div>
          <div class="raster vier zahlen">${a.wahl.map((z) => `<button type="button" class="wahl wortwahl" data-nl="${z}">${ZAHLWOERTER[z]}</button>`).join('')}</div>`;
        ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(frage));
        auswahl(ctx, { w: String(a.anzahl) }, [...ctx.buehne.querySelectorAll('[data-nl]')], {
          beiRichtig: () => ctx.sprich(`${ZAHLWOERTER[a.anzahl]} ${a.anzahl === 1 ? einForm(a.farbe, form) : ziel}.`),
        });
        ctx.sprich(frage);
      }
    },
  },

  // ============================================================
  //  STUFE 2: SÄTZE (Vertiefung)
  // ============================================================

  // ---------- Satz-Puzzle: Wörter in die richtige Reihenfolge ----------
  puzzle: {
    name: 'Satz-Puzzle', nl: 'Bouw de zin', bild: '🧱', stufe: 2,
    info: 'Lege den niederländischen Satz aus Wort-Steinen.',
    erzeuge: (_w, _a, t) => ({ aufgaben: mische(t.saetze).slice(0, 6).map(({ nl, de, bild }) => ({ nl, de, bild })) }),
    zeige(ctx, a) {
      const woerter = a.nl.split(' ');
      const steine = mische(woerter.map((w, i) => ({ w, i })));
      let pos = 0;
      let fehlerfrei = true;
      ctx.buehne.innerHTML = `
        <p class="anweisung">Bouw de zin! <small>${html(a.de)}</small></p>
        <div class="reihe"><span class="bild emoji gross">${a.bild}</span>${lautKnopf()}</div>
        <div class="satzzeile" id="zeile">${woerter.map(() => '<span class="satzluecke"></span>').join('')}</div>
        <div class="steine">${steine.map((s) => `<button type="button" class="wahl stein wortstein" data-w="${html(s.w)}">${html(s.w)}</button>`).join('')}</div>
        <div class="reihe"><button type="button" class="knopf leise" id="tipp">💡 Tipp</button></div>`;
      const luecken = [...ctx.buehne.querySelectorAll('.satzluecke')];
      const tippe = (k) => {
        if (pos >= woerter.length || k.disabled) return;
        if (k.dataset.w === woerter[pos]) {
          luecken[pos].textContent = k.dataset.w;
          luecken[pos].classList.add('voll');
          k.disabled = true;
          k.classList.add('weg');
          pos++;
          ctx.ton('tipp');
          if (pos === woerter.length) {
            ctx.buehne.querySelector('#zeile').classList.add('geschafft');
            ctx.treffer(fehlerfrei, null);
            ctx.sprich(a.nl);
            ctx.weiterNachSprache(2200);
          } else ctx.buehne.querySelector('.stein:not(:disabled)')?.focus({ preventScroll: true });
        } else {
          fehlerfrei = false;
          k.classList.remove('wackeln'); void k.offsetWidth; k.classList.add('wackeln');
          ctx.ton('falsch');
        }
      };
      ctx.buehne.querySelectorAll('.stein').forEach((k) => k.addEventListener('click', () => tippe(k)));
      ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(a.nl, { langsam: true }));
      ctx.buehne.querySelector('#tipp').addEventListener('click', () => {
        if (pos >= woerter.length) return;
        fehlerfrei = false;
        const k = [...ctx.buehne.querySelectorAll('.stein:not(:disabled)')].find((x) => x.dataset.w === woerter[pos]);
        k?.classList.add('tipp-leuchten');
        setTimeout(() => k?.classList.remove('tipp-leuchten'), 1200);
      });
      ctx.sprich(a.nl);
    },
  },

  // ---------- Lückensatz: das fehlende Wort einsetzen ----------
  luecke: {
    name: 'Lückensatz', nl: 'Vul het woord in', bild: '✍️', stufe: 2,
    info: 'Welches Wort fehlt im Satz?',
    erzeuge: (_w, alle, t) => {
      const kandidaten = [...new Set([...t.saetze.map((s) => s.luecke), ...alle.map((w) => w.nl).filter((e) => !e.includes(' '))])];
      return {
        aufgaben: mische(t.saetze).slice(0, 6).map(({ nl, de, bild, luecke }) => {
          const gross = /^[A-Z]/.test(luecke);
          const passend = (x) => (gross ? x[0].toUpperCase() + x.slice(1) : x.toLowerCase() === x ? x : x);
          const falsch = mische(kandidaten.filter((k) => k.toLowerCase() !== luecke.toLowerCase())).slice(0, 2).map(passend);
          return { nl, de, bild, luecke, wahl: mische([luecke, ...falsch]) };
        }),
      };
    },
    zeige(ctx, a) {
      const teile = a.nl.split(' ').map((t) => (t.replace(/[.,!?]/g, '') === a.luecke ? t.replace(a.luecke, '<span class="lueckenwort">_____</span>') : html(t)));
      ctx.buehne.innerHTML = `
        <p class="anweisung">Vul het woord in! <small>${html(a.de)}</small></p>
        <div class="einzelbild"><span class="bild emoji riesig">${a.bild}</span></div>
        <p class="satz-gross">${teile.join(' ')}</p>
        <div class="raster drei">${a.wahl.map((w) => `<button type="button" class="wahl wortwahl" data-nl="${html(w)}">${html(w)}</button>`).join('')}</div>`;
      auswahl(ctx, { w: a.luecke }, [...ctx.buehne.querySelectorAll('[data-nl]')], {
        beiRichtig: () => {
          const l = ctx.buehne.querySelector('.lueckenwort');
          l.textContent = a.luecke;
          l.classList.add('gefuellt');
          ctx.sprich(a.nl);
        },
      });
    },
  },

  // ---------- Satz hören: passendes Bild finden ----------
  satzbild: {
    name: 'Hör den Satz', nl: 'Luister naar de zin', bild: '🎧', stufe: 2,
    info: 'Du hörst einen Satz. Welches Bild passt dazu?',
    erzeuge: (_w, _a, t) => ({
      aufgaben: mische(t.saetze).slice(0, 6).map(({ nl, de, bild }) => {
        const andere = mische([...new Set(t.saetze.map((s) => s.bild).filter((b) => b !== bild))]).slice(0, 2);
        return { nl, de, bild, wahl: mische([bild, ...andere]) };
      }),
    }),
    zeige(ctx, a) {
      ctx.buehne.innerHTML = `
        <p class="anweisung">Luister en tik! <small>Hör den Satz und tippe das passende Bild an.</small></p>
        <div class="reihe">${lautKnopf(true)}<button type="button" class="knopf leise" id="text">📝 Satz zeigen</button></div>
        <p class="satz-gross" id="satz" ${ctx.ohneStimme ? '' : 'hidden'}>${html(a.nl)}</p>
        <div class="raster drei">${a.wahl.map((b) => `<button type="button" class="wahl bildwahl" data-nl="${html(b)}" aria-label="Bild"><span class="bild emoji">${b}</span></button>`).join('')}</div>`;
      ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(a.nl, { langsam: ctx.runde.langsam = !ctx.runde.langsam }));
      ctx.buehne.querySelector('#text').addEventListener('click', () => { ctx.buehne.querySelector('#satz').hidden = false; });
      auswahl(ctx, { w: a.bild }, [...ctx.buehne.querySelectorAll('[data-nl]')], {
        beiRichtig: () => {
          const satz = ctx.buehne.querySelector('#satz');
          satz.hidden = false;
          satz.innerHTML = `${html(a.nl)}<small>${html(a.de)}</small>`;
          ctx.sprich(a.nl);
        },
      });
      ctx.runde.langsam = false;
      ctx.sprich(a.nl);
    },
  },

  // ---------- Dialog: die passende Antwort wählen ----------
  dialog: {
    name: 'Gespräche', nl: 'Praat met mij', bild: '💬', stufe: 2,
    info: 'Jemand fragt dich etwas. Welche Antwort passt?',
    erzeuge: (_w, _a, t) => ({
      aufgaben: mische(t.dialog).slice(0, 6).map((d) => ({ ...d, wahl: mische([d.antwort, ...d.falsch]) })),
    }),
    zeige(ctx, a) {
      const person = ['🧑', '👩', '👨', '👧', '👦', '👵'][Math.floor(Math.random() * 6)];
      ctx.buehne.innerHTML = `
        <p class="anweisung">Praat met mij! <small>Was antwortest du?</small></p>
        <div class="gespraech">
          <span class="bild emoji gross">${person}</span>
          <div class="sprechblase"><b>${html(a.frage)}</b><small>${html(a.frageDe)}</small></div>
          ${lautKnopf()}
        </div>
        <div class="raster eins">${a.wahl.map((w) => `<button type="button" class="wahl wortwahl antwort" data-nl="${html(w)}">${html(w)}</button>`).join('')}</div>`;
      ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(a.frage));
      auswahl(ctx, { w: a.antwort }, [...ctx.buehne.querySelectorAll('[data-nl]')], { beiRichtig: () => ctx.sprich(a.antwort) });
      ctx.sprich(a.frage);
    },
  },

  // ---------- Weg-Spiel: Wegbeschreibung verstehen ----------
  weg: {
    name: 'Weg finden', nl: 'Zoek de weg', bild: '🧭', stufe: 2,
    info: 'Folge der Wegbeschreibung auf dem Stadtplan.',
    erzeuge: () => ({ aufgaben: Array.from({ length: 6 }, (_, i) => wegAufgabe(i % 3 === 2 ? 'beschreibe' : 'finde')) }),
    zeige(ctx, a) {
      const ort = (k) => a.orte[k];
      const zelle = (k) => {
        const o = ort(k);
        return `<button type="button" class="wahl ort ${a.art === 'beschreibe' && k === a.ziel ? 'gesucht' : ''}" data-nl="${k}" ${a.art === 'beschreibe' ? 'disabled' : ''} title="Ort">
          <span class="bild emoji">${o.bild}</span><small>${a.art === 'finde' ? '' : html(o.nl)}</small></button>`;
      };
      const plan = `
        <div class="stadtplan ${a.art === 'beschreibe' ? 'klein' : ''}">
          <div></div><div class="strasse oben">${zelle('oben')}</div><div></div>
          ${[3, 2, 1].map((n) => `
            <div class="seite-l kreuz-h">${zelle(`${n}l`)}</div>
            <div class="strasse kreuzung kreuz-h">${n === 2 ? '<span class="ampel">🚦</span>' : ''}</div>
            <div class="seite-r kreuz-h">${zelle(`${n}r`)}</div>`).join('')}
          <div></div><div class="strasse start"><span class="bild emoji">🧒</span><span class="pfeil">⬆</span></div><div></div>
        </div>`;
      if (a.art === 'finde') {
        ctx.buehne.innerHTML = `
          <p class="anweisung">Zoek de weg! <small>Folge der Beschreibung. Wo kommst du an?</small></p>
          <div class="reihe"><p class="satz-gross weg-text">${html(a.text)}</p>${lautKnopf()}</div>
          ${plan}`;
        ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(a.text, { langsam: true }));
        auswahl(ctx, { w: a.ziel }, [...ctx.buehne.querySelectorAll('.ort')], {
          beiRichtig: () => ctx.sprich(`Ja! Dat is ${mitArtikel(ort(a.ziel))}.`),
        });
        ctx.sprich(a.text);
      } else {
        ctx.buehne.innerHTML = `
          <p class="anweisung">Hoe kom ik bij ${html(mitArtikel(ort(a.ziel)))}? <small>Welche Beschreibung führt zum leuchtenden Ort?</small></p>
          ${plan}
          <div class="raster eins">${a.wahl.map((t, i) => `<button type="button" class="wahl wortwahl antwort" data-nl="${i}">${html(t)}</button>`).join('')}</div>`;
        auswahl(ctx, { w: String(a.loesung) }, [...ctx.buehne.querySelectorAll('.antwort')], { beiRichtig: () => ctx.sprich(a.wahl[a.loesung]) });
        ctx.sprich(`Hoe kom ik bij ${mitArtikel(ort(a.ziel))}?`);
      }
    },
  },
};

// ---------- Farben & Formen: Aufgaben und Bilder ----------
const FARBEN = Object.keys(FORM_FARBEN);
const FORM_FARBE = { rood: '#e53935', blauw: '#1e66d0', geel: '#fbc02d', groen: '#2e9d48', oranje: '#fb8c00', paars: '#8e44ad', roze: '#f06292' };
const FORM_PFAD = {
  cirkel: '<circle cx="50" cy="50" r="38"/>',
  vierkant: '<rect x="14" y="14" width="72" height="72" rx="6"/>',
  driehoek: '<path d="M50 10 L90 86 H10 Z"/>',
  ster: '<path d="M50 8 L61 38 L93 38 L67 57 L77 89 L50 70 L23 89 L33 57 L7 38 L39 38 Z"/>',
  hart: '<path d="M50 88 C20 66 6 50 6 32 C6 18 17 9 29 9 C38 9 46 14 50 22 C54 14 62 9 71 9 C83 9 94 18 94 32 C94 50 80 66 50 88 Z"/>',
};

export function formSvg(form, farbe, klasse = '') {
  return `<svg class="form ${klasse}" viewBox="0 0 100 100" aria-hidden="true"><g fill="${FORM_FARBE[farbe]}">${FORM_PFAD[form]}</g></svg>`;
}

/** Nach „een“ bleibt die Farbe bei het-Wörtern ohne -e: „een rood hart“, aber „een rode ster“. */
const einForm = (farbe, form) => `${form.artikel === 'het' ? farbe : FORM_FARBEN[farbe]} ${form.nl}`;

function formAufgabe(art) {
  const farbe = zufall(FARBEN);
  const form = zufall(FORMEN).nl;
  if (art === 'tippe') {
    // Ablenker teilen Farbe ODER Form – man muss beides verstehen
    const felder = [{ form, farbe }];
    let schutz = 0;
    while (felder.length < 6 && schutz++ < 200) {
      const f = Math.random() < 0.5
        ? { form, farbe: zufall(FARBEN) }
        : Math.random() < 0.6 ? { form: zufall(FORMEN).nl, farbe } : { form: zufall(FORMEN).nl, farbe: zufall(FARBEN) };
      if (!felder.some((x) => x.form === f.form && x.farbe === f.farbe)) felder.push(f);
    }
    const gemischt = mische(felder);
    return { art, form, farbe, felder: gemischt, loesung: gemischt.findIndex((f) => f.form === form && f.farbe === farbe) };
  }
  if (art === 'beschreibe') {
    const satz = (fa, fo) => `Dat is een ${einForm(fa, FORMEN.find((f) => f.nl === fo))}.`;
    const andereFarbe = zufall(FARBEN.filter((f) => f !== farbe));
    const andereForm = zufall(FORMEN.filter((f) => f.nl !== form)).nl;
    const saetze = mische([satz(farbe, form), satz(andereFarbe, form), satz(farbe, andereForm)]);
    return { art, form, farbe, saetze, loesung: saetze.indexOf(satz(farbe, form)) };
  }
  // zaehle: 1–6 gesuchte Formen zwischen anderen
  const anzahl = 1 + Math.floor(Math.random() * 6);
  const felder = Array.from({ length: anzahl }, () => ({ form, farbe }));
  const extra = 3 + Math.floor(Math.random() * 4);
  for (let i = 0; i < extra; i++) {
    let f;
    do { f = { form: zufall(FORMEN).nl, farbe: zufall(FARBEN) }; } while (f.form === form && f.farbe === farbe);
    felder.push(f);
  }
  const wahl = new Set([anzahl]);
  while (wahl.size < 4) {
    const z = anzahl + zufall([-2, -1, 1, 2, 3]);
    if (z >= 1 && z <= 9) wahl.add(z);
  }
  return { art, form, farbe, anzahl, felder: mische(felder), wahl: [...wahl].sort((x, y) => x - y) };
}

// ---------- Weg-Spiel: Stadtplan und Beschreibungen ----------
const ORTE = [
  { nl: 'ziekenhuis', artikel: 'het', bild: '🏥' }, { nl: 'kerk', artikel: 'de', bild: '⛪' }, { nl: 'supermarkt', artikel: 'de', bild: '🏪' },
  { nl: 'station', artikel: 'het', bild: '🚉' }, { nl: 'park', artikel: 'het', bild: '🏞️' }, { nl: 'postkantoor', artikel: 'het', bild: '🏣' },
  { nl: 'bakker', artikel: 'de', bild: '🥐' }, { nl: 'hotel', artikel: 'het', bild: '🏨' }, { nl: 'kasteel', artikel: 'het', bild: '🏰' },
  { nl: 'bioscoop', artikel: 'de', bild: '🎦' }, { nl: 'speeltuin', artikel: 'de', bild: '🛝' }, { nl: 'museum', artikel: 'het', bild: '🏛️' },
  { nl: 'school', artikel: 'de', bild: '🏫' }, { nl: 'dierentuin', artikel: 'de', bild: '🦁' },
];
const PLAETZE = ['oben', '1l', '1r', '2l', '2r', '3l', '3r'];

/** Wegbeschreibung zu einem Platz: oben = Straßenende, „2l“ = zweite Kreuzung links. */
function wegText(platz) {
  if (platz === 'oben') return 'Ga rechtdoor tot het einde van de straat.';
  const n = Number(platz[0]);
  const wo = n === 2 && Math.random() < 0.5 ? 'bij het stoplicht' : `bij de ${ORDNUNGSZAHLEN[n - 1]} kruising`;
  return `Ga rechtdoor. Ga ${wo} ${platz[1] === 'l' ? 'linksaf' : 'rechtsaf'}.`;
}

function wegAufgabe(art) {
  const gewaehlt = mische(ORTE).slice(0, PLAETZE.length);
  const orte = Object.fromEntries(PLAETZE.map((p, i) => [p, gewaehlt[i]]));
  const ziel = zufall(PLAETZE);
  if (art === 'finde') return { art, orte, ziel, text: `${wegText(ziel)} Wat zie je daar?` };
  const andere = mische(PLAETZE.filter((p) => p !== ziel)).slice(0, 2);
  const wahl = mische([ziel, ...andere]);
  return { art, orte, ziel, wahl: wahl.map(wegText), loesung: wahl.indexOf(ziel) };
}
