// ============================================================
//  SPANISCH – die einzelnen Übungen
//
//  Jede Übung hat:
//    name, es, bild, info   Anzeige im Menü
//    erzeuge(woerter, hilfen)  baut eine Runde: { aufgaben: [...] }
//                           (nur einfache Daten → lässt sich als
//                            Zwischenstand speichern)
//    zeige(ctx, aufgabe)    zeichnet eine Aufgabe auf ctx.buehne
//    sterne(runde)          optional: eigene Sterne-Regel (0–3)
//
//  ctx (vom Rahmen in spiel.js):
//    buehne      Element, in das gezeichnet wird
//    wort(es)    Wort-Objekt zu einem spanischen Wort
//    runde       Zustand der Runde (darf verändert werden)
//    treffer(ok, es)  eine Antwort werten (für Statistik und Sterne)
//    weiter()    nächste Aufgabe (oder Ende)
//    sprich(text, {langsam}), ton(art)
// ============================================================

import { satzZu, artikelVon, ohneArtikel, artikelWoerter, FORMEN, FORM_FARBEN, farbeZu, ZAHLWOERTER, ORDNUNGSZAHLEN } from './woerter.js';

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

/** n andere Wörter als Ablenkung (ohne gleiches Bild). */
function ablenker(woerter, w, n) {
  const bild = (x) => x.bild ?? x.farbe ?? x.zahl ?? x.text;
  const andere = woerter.filter((x) => x.es !== w.es && bild(x) !== bild(w));
  return mische(andere).slice(0, n).map((x) => x.es);
}

/** Antwort-Knöpfe: Falsche werden ausgegraut, die Richtige leuchtet. */
function auswahl(ctx, aufgabe, knoepfe, { beiRichtig } = {}) {
  let erster = true;
  knoepfe.forEach((k) => k.addEventListener('click', () => {
    if (ctx.runde.gesperrt) return;
    if (k.dataset.es === aufgabe.w) {
      ctx.runde.gesperrt = true;
      k.classList.add('richtig');
      ctx.treffer(erster, aufgabe.statistik ?? aufgabe.w);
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
    name: 'Wörter entdecken', es: 'Mira y escucha', bild: '🃏',
    info: 'Wörter anschauen und anhören. Umdrehen zeigt Deutsch.',
    erzeuge: (woerter) => ({ aufgaben: woerter.map((w) => ({ w: w.es })), ohneWertung: true }),
    zeige(ctx, a) {
      const w = ctx.wort(a.w);
      const r = ctx.runde;
      ctx.buehne.innerHTML = `
        <p class="anweisung">¡Mira y escucha! <small>Tippe auf die Karte: Du hörst das Wort. Sag es laut nach – nur für dich, das iPad hört nicht zu.</small></p>
        <button type="button" class="karteikarte" id="karte" title="Anhören">
          <span class="vorne">${bildHtml(w, 'gross')}<b class="wort-gross">${html(w.es)}</b><span class="satz">${html(satzZu(w))}</span></span>
          <span class="hinten"><b class="wort-gross">${html(w.de)}</b><span class="satz">${html(w.es)}</span></span>
        </button>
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
        ctx.sprich(`${w.es}. ${satzZu(w)}`);
      });
      ctx.buehne.querySelector('#drehen').addEventListener('click', () => karte.classList.toggle('umgedreht'));
      ctx.buehne.querySelector('#langsam').addEventListener('click', () => ctx.sprich(w.es, { langsam: true }));
      ctx.buehne.querySelector('#vor').addEventListener('click', () => { r.nr -= 2; ctx.weiter(); });
      ctx.buehne.querySelector('#nach').addEventListener('click', () => ctx.weiter());
      ctx.sprich(w.es);
    },
    sterne: () => 1, // fürs Anschauen gibt es einen Stern
  },

  // ---------- 2. Hören: Wort hören, passendes Bild antippen ----------
  hoeren: {
    name: 'Hör genau!', es: 'Escucha y toca', bild: '👂',
    info: 'Du hörst ein Wort. Tippe das passende Bild an.',
    erzeuge: (woerter, alle) => ({
      aufgaben: woerter.slice(0, 8).map((w) => ({ w: w.es, wahl: mische([w.es, ...ablenker(alle, w, 3)]) })),
    }),
    zeige(ctx, a) {
      const w = ctx.wort(a.w);
      ctx.buehne.innerHTML = `
        <p class="anweisung">¡Escucha y toca! <small>Hör zu und tippe das Bild an.</small></p>
        <div class="reihe">${lautKnopf(true)}${ctx.ohneStimme ? `<b class="wort-gross">${html(w.es)}</b>` : ''}</div>
        <div class="raster vier">${a.wahl.map((es) => `
          <button type="button" class="wahl bildwahl" data-es="${html(es)}" aria-label="Bild">${bildHtml(ctx.wort(es))}</button>`).join('')}
        </div>`;
      ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(w.es, { langsam: ctx.runde.langsam = !ctx.runde.langsam }));
      auswahl(ctx, a, [...ctx.buehne.querySelectorAll('[data-es]')], {
        beiRichtig: () => {
          ctx.buehne.querySelector('.richtig').insertAdjacentHTML('beforeend', `<b class="unterschrift">${html(w.es)}</b>`);
          ctx.sprich(satzZu(w));
        },
      });
      ctx.runde.langsam = false;
      ctx.sprich(w.es);
    },
  },

  // ---------- 3. Benennen: Bild sehen, richtiges Wort wählen ----------
  benennen: {
    name: 'Was ist das?', es: '¿Qué es?', bild: '🖼️',
    info: 'Du siehst ein Bild. Welches Wort passt?',
    erzeuge: (woerter, alle) => ({
      aufgaben: woerter.slice(0, 8).map((w) => ({ w: w.es, wahl: mische([w.es, ...ablenker(alle, w, 3)]) })),
    }),
    zeige(ctx, a) {
      const w = ctx.wort(a.w);
      ctx.buehne.innerHTML = `
        <p class="anweisung">¿Qué es? <small>Was ist das? Lies und tippe an.</small></p>
        <div class="einzelbild">${bildHtml(w, 'riesig')}</div>
        <div class="raster zwei">${a.wahl.map((es) => `
          <button type="button" class="wahl wortwahl" data-es="${html(es)}">${html(es)}</button>`).join('')}
        </div>`;
      auswahl(ctx, a, [...ctx.buehne.querySelectorAll('[data-es]')], {
        beiRichtig: () => {
          ctx.buehne.querySelector('.anweisung').innerHTML = `${html(satzZu(w))} <small>${html(w.de)}</small>`;
          ctx.sprich(satzZu(w));
        },
      });
    },
  },

  // ---------- 3b. Artikel: el oder la? ----------
  artikel: {
    name: 'el oder la?', es: '¿El o la?', bild: '🔀',
    info: 'Männlich oder weiblich? Wähle den richtigen Begleiter.',
    erzeuge: (woerter) => ({ aufgaben: artikelWoerter(woerter).slice(0, 8).map((w) => ({ w: w.es })) }),
    zeige(ctx, a) {
      const w = ctx.wort(a.w);
      ctx.buehne.innerHTML = `
        <p class="anweisung">¿El o la? <small>${html(w.de)} – welcher Begleiter passt?</small></p>
        <div class="einzelbild">${bildHtml(w, 'riesig')}</div>
        <p class="wort-gross"><span class="lueckenwort">___</span> ${html(ohneArtikel(w.es))}</p>
        <div class="raster zwei">${['el', 'la'].map((x) => `
          <button type="button" class="wahl wortwahl artikelwahl" data-es="${x}">${x}</button>`).join('')}
        </div>`;
      auswahl(ctx, { w: artikelVon(w.es), statistik: w.es }, [...ctx.buehne.querySelectorAll('[data-es]')], {
        beiRichtig: () => {
          const l = ctx.buehne.querySelector('.lueckenwort');
          l.textContent = artikelVon(w.es);
          l.classList.add('gefuellt');
          ctx.sprich(w.es);
        },
      });
    },
  },

  // ---------- 4. Schreiben: Buchstaben in der richtigen Reihenfolge ----------
  schreiben: {
    name: 'Buchstaben legen', es: 'Escribe la palabra', bild: '🔤',
    info: 'Lege das Wort aus Buchstaben-Steinen.',
    erzeuge: (woerter) => ({
      aufgaben: woerter.filter((w) => ohneArtikel(w.es).replace(/[^\p{L}]/gu, '').length <= 10).slice(0, 6).map((w) => ({ w: w.es })),
    }),
    zeige(ctx, a) {
      const w = ctx.wort(a.w);
      const zeichen = [...w.es];
      // Artikel (el/la), Leerzeichen und ¡! ¿? sind schon da
      const vorn = w.es.length - ohneArtikel(w.es).length;
      const offen = zeichen.map((z, i) => (i >= vorn && /\p{L}/u.test(z) ? i : -1)).filter((i) => i >= 0);
      const steine = mische(offen.map((i) => zeichen[i]));
      let pos = 0;
      let fehlerfrei = true;
      ctx.buehne.innerHTML = `
        <p class="anweisung">¡Escribe la palabra! <small>Lege das Wort: ${html(w.de)}</small></p>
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
            ctx.treffer(fehlerfrei, w.es);
            ctx.sprich(w.es);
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
      ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(w.es, { langsam: true }));
      ctx.buehne.querySelector('#tipp').addEventListener('click', () => {
        if (pos >= offen.length) return;
        fehlerfrei = false;
        const k = [...ctx.buehne.querySelectorAll('.stein:not(:disabled)')].find((s) => s.dataset.z === zeichen[offen[pos]]);
        k?.classList.add('tipp-leuchten');
        setTimeout(() => k?.classList.remove('tipp-leuchten'), 1200);
      });
      ctx.sprich(w.es);
    },
  },

  // ---------- 5. Memory: Bild und Wort finden ----------
  memory: {
    name: 'Memory', es: 'Busca las parejas', bild: '🧩',
    info: 'Finde immer Bild und Wort, die zusammengehören.',
    erzeuge: (woerter) => {
      const paare = woerter.slice(0, 6).map((w) => w.es);
      const karten = mische(paare.flatMap((es) => [{ es, art: 'bild' }, { es, art: 'wort' }]));
      return { aufgaben: [{ karten, gefunden: [], versuche: 0 }] };
    },
    zeige(ctx, a) {
      ctx.buehne.innerHTML = `
        <p class="anweisung">¡Busca las parejas! <small>Finde Bild und Wort.</small></p>
        <div class="memory">${a.karten.map((k, i) => `
          <button type="button" class="wahl memo ${a.gefunden.includes(k.es) ? 'offen paar' : ''}" data-i="${i}">
            <span class="memo-vorne">${k.art === 'bild' ? bildHtml(ctx.wort(k.es)) : `<b>${html(k.es)}</b>`}</span>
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
        ctx.sprich(karte.es);
        if (offen.length < 2) return;
        a.versuche++;
        ctx.buehne.querySelector('#versuche').textContent = `Versuche: ${a.versuche}`;
        const [x, y] = offen.map((o) => a.karten[o.dataset.i]);
        if (x.es === y.es) {
          a.gefunden.push(x.es);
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

  // ---------- 6. Blitz-Runde: Stimmt das? So schnell wie möglich ----------
  blitz: {
    name: 'Blitz-Runde', es: '¡Rápido!', bild: '⚡',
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
        const gezeigt = stimmt ? w.es : (ablenker(alle, w, 1)[0] ?? w.es);
        a.frage = { w: w.es, gezeigt };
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

  // ---------- 7. Farben & Formen: beschreiben und verstehen ----------
  formen: {
    name: 'Farben & Formen', es: 'Describe la forma', bild: '🔷',
    info: '„Toca la estrella azul.“ – Farben, Formen und Zahlen verstehen und beschreiben.',
    erzeuge: () => ({
      aufgaben: Array.from({ length: 8 }, (_, i) => formAufgabe(['tippe', 'beschreibe', 'zaehle'][i % 3])),
    }),
    zeige(ctx, a) {
      const f = FORMEN.find((x) => x.id === a.form);
      if (a.art === 'tippe') {
        const ziel = `${f.w ? 'la' : 'el'} ${f.es} ${farbeZu(a.farbe, f)}`;
        const satz = `Toca ${ziel}.`;
        ctx.buehne.innerHTML = `
          <p class="anweisung">¡Toca ${html(ziel)}! <small>Tippe die richtige Form an.</small></p>
          <div class="reihe">${lautKnopf()}</div>
          <div class="raster formen">${a.felder.map((x, i) => `<button type="button" class="wahl formwahl" data-es="${i === a.loesung ? 'ziel' : 'nein' + i}" aria-label="Form">${formSvg(x.form, x.farbe)}</button>`).join('')}</div>`;
        ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(satz));
        auswahl(ctx, { w: 'ziel' }, [...ctx.buehne.querySelectorAll('[data-es]')], { beiRichtig: () => ctx.sprich(`¡Sí! Es ${ziel}.`) });
        ctx.sprich(satz);
      } else if (a.art === 'beschreibe') {
        ctx.buehne.innerHTML = `
          <p class="anweisung">¿Qué es? <small>Welcher Satz beschreibt das Bild?</small></p>
          <div class="einzelbild">${formSvg(a.form, a.farbe, 'riesig')}</div>
          <div class="raster eins">${a.saetze.map((s) => `<button type="button" class="wahl wortwahl" data-es="${html(s)}">${html(s)}</button>`).join('')}</div>`;
        auswahl(ctx, { w: a.saetze[a.loesung] }, [...ctx.buehne.querySelectorAll('[data-es]')], { beiRichtig: () => ctx.sprich(a.saetze[a.loesung]) });
      } else {
        const mehr = `${f.mehr} ${farbeZu(a.farbe, f, true)}`;
        const frage = `¿Cuánt${f.w ? 'as' : 'os'} ${mehr} hay?`;
        ctx.buehne.innerHTML = `
          <p class="anweisung">${html(frage)} <small>Wie viele? Zähle genau.</small></p>
          <div class="reihe">${lautKnopf()}</div>
          <div class="szene">${a.felder.map((x) => formSvg(x.form, x.farbe)).join('')}</div>
          <div class="raster vier zahlen">${a.wahl.map((z) => `<button type="button" class="wahl wortwahl" data-es="${z}">${z === 1 && f.w ? 'una' : ZAHLWOERTER[z]}</button>`).join('')}</div>`;
        ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(frage));
        auswahl(ctx, { w: String(a.anzahl) }, [...ctx.buehne.querySelectorAll('[data-es]')], {
          beiRichtig: () => ctx.sprich(a.anzahl === 1
            ? `Hay un${f.w ? 'a' : ''} ${f.es} ${farbeZu(a.farbe, f)}.`
            : `Hay ${ZAHLWOERTER[a.anzahl]} ${mehr}.`),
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
    name: 'Satz-Puzzle', es: 'Ordena la frase', bild: '🧱', stufe: 2,
    info: 'Lege den spanischen Satz aus Wort-Steinen.',
    erzeuge: (_w, _a, t) => ({ aufgaben: mische(t.saetze).slice(0, 6).map(({ es, de, bild }) => ({ es, de, bild })) }),
    zeige(ctx, a) {
      const woerter = a.es.split(' ');
      const steine = mische(woerter.map((w, i) => ({ w, i })));
      let pos = 0;
      let fehlerfrei = true;
      ctx.buehne.innerHTML = `
        <p class="anweisung">¡Ordena la frase! <small>${html(a.de)}</small></p>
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
            ctx.sprich(a.es);
            ctx.weiterNachSprache(2200);
          } else ctx.buehne.querySelector('.stein:not(:disabled)')?.focus({ preventScroll: true });
        } else {
          fehlerfrei = false;
          k.classList.remove('wackeln'); void k.offsetWidth; k.classList.add('wackeln');
          ctx.ton('falsch');
        }
      };
      ctx.buehne.querySelectorAll('.stein').forEach((k) => k.addEventListener('click', () => tippe(k)));
      ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(a.es, { langsam: true }));
      ctx.buehne.querySelector('#tipp').addEventListener('click', () => {
        if (pos >= woerter.length) return;
        fehlerfrei = false;
        const k = [...ctx.buehne.querySelectorAll('.stein:not(:disabled)')].find((x) => x.dataset.w === woerter[pos]);
        k?.classList.add('tipp-leuchten');
        setTimeout(() => k?.classList.remove('tipp-leuchten'), 1200);
      });
      ctx.sprich(a.es);
    },
  },

  // ---------- Lückensatz: das fehlende Wort einsetzen ----------
  luecke: {
    name: 'Lückensatz', es: 'Completa la frase', bild: '✍️', stufe: 2,
    info: 'Welches Wort fehlt im Satz?',
    erzeuge: (_w, alle, t) => {
      const kandidaten = [...new Set([...t.saetze.map((s) => s.luecke), ...alle.map((w) => ohneArtikel(w.es)).filter((e) => !/[ ¡¿]/.test(e))])];
      return {
        aufgaben: mische(t.saetze).slice(0, 6).map(({ es, de, bild, luecke }) => {
          const gross = /^[A-Z]/.test(luecke);
          const passend = (x) => (gross ? x[0].toUpperCase() + x.slice(1) : x);
          const falsch = mische(kandidaten.filter((k) => k.toLowerCase() !== luecke.toLowerCase())).slice(0, 2).map(passend);
          return { es, de, bild, luecke, wahl: mische([luecke, ...falsch]) };
        }),
      };
    },
    zeige(ctx, a) {
      const teile = a.es.split(' ').map((t) => (t.replace(/[.,!?¡¿]/g, '') === a.luecke ? t.replace(a.luecke, '<span class="lueckenwort">_____</span>') : html(t)));
      ctx.buehne.innerHTML = `
        <p class="anweisung">¡Completa la frase! <small>${html(a.de)}</small></p>
        <div class="einzelbild"><span class="bild emoji riesig">${a.bild}</span></div>
        <p class="satz-gross">${teile.join(' ')}</p>
        <div class="raster drei">${a.wahl.map((w) => `<button type="button" class="wahl wortwahl" data-es="${html(w)}">${html(w)}</button>`).join('')}</div>`;
      auswahl(ctx, { w: a.luecke }, [...ctx.buehne.querySelectorAll('[data-es]')], {
        beiRichtig: () => {
          const l = ctx.buehne.querySelector('.lueckenwort');
          l.textContent = a.luecke;
          l.classList.add('gefuellt');
          ctx.sprich(a.es);
        },
      });
    },
  },

  // ---------- Satz hören: passendes Bild finden ----------
  satzbild: {
    name: 'Hör den Satz', es: 'Escucha la frase', bild: '🎧', stufe: 2,
    info: 'Du hörst einen Satz. Welches Bild passt dazu?',
    erzeuge: (_w, _a, t) => ({
      aufgaben: mische(t.saetze).slice(0, 6).map(({ es, de, bild }) => {
        const andere = mische([...new Set(t.saetze.map((s) => s.bild).filter((b) => b !== bild))]).slice(0, 2);
        return { es, de, bild, wahl: mische([bild, ...andere]) };
      }),
    }),
    zeige(ctx, a) {
      ctx.buehne.innerHTML = `
        <p class="anweisung">¡Escucha y toca! <small>Hör den Satz und tippe das passende Bild an.</small></p>
        <div class="reihe">${lautKnopf(true)}<button type="button" class="knopf leise" id="text">📝 Satz zeigen</button></div>
        <p class="satz-gross" id="satz" ${ctx.ohneStimme ? '' : 'hidden'}>${html(a.es)}</p>
        <div class="raster drei">${a.wahl.map((b) => `<button type="button" class="wahl bildwahl" data-es="${html(b)}" aria-label="Bild"><span class="bild emoji">${b}</span></button>`).join('')}</div>`;
      ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(a.es, { langsam: ctx.runde.langsam = !ctx.runde.langsam }));
      ctx.buehne.querySelector('#text').addEventListener('click', () => { ctx.buehne.querySelector('#satz').hidden = false; });
      auswahl(ctx, { w: a.bild }, [...ctx.buehne.querySelectorAll('[data-es]')], {
        beiRichtig: () => {
          const satz = ctx.buehne.querySelector('#satz');
          satz.hidden = false;
          satz.innerHTML = `${html(a.es)}<small>${html(a.de)}</small>`;
          ctx.sprich(a.es);
        },
      });
      ctx.runde.langsam = false;
      ctx.sprich(a.es);
    },
  },

  // ---------- Dialog: die passende Antwort wählen ----------
  dialog: {
    name: 'Gespräche', es: 'Habla conmigo', bild: '💬', stufe: 2,
    info: 'Jemand fragt dich etwas. Welche Antwort passt?',
    erzeuge: (_w, _a, t) => ({
      aufgaben: mische(t.dialog).slice(0, 6).map((d) => ({ ...d, wahl: mische([d.antwort, ...d.falsch]) })),
    }),
    zeige(ctx, a) {
      const person = ['🧑', '👩', '👨', '👧', '👦', '👵'][Math.floor(Math.random() * 6)];
      ctx.buehne.innerHTML = `
        <p class="anweisung">¡Habla conmigo! <small>Was antwortest du?</small></p>
        <div class="gespraech">
          <span class="bild emoji gross">${person}</span>
          <div class="sprechblase"><b>${html(a.frage)}</b><small>${html(a.frageDe)}</small></div>
          ${lautKnopf()}
        </div>
        <div class="raster eins">${a.wahl.map((w) => `<button type="button" class="wahl wortwahl antwort" data-es="${html(w)}">${html(w)}</button>`).join('')}</div>`;
      ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(a.frage));
      auswahl(ctx, { w: a.antwort }, [...ctx.buehne.querySelectorAll('[data-es]')], { beiRichtig: () => ctx.sprich(a.antwort) });
      ctx.sprich(a.frage);
    },
  },

  // ---------- Weg-Spiel: Wegbeschreibung verstehen ----------
  weg: {
    name: 'Weg finden', es: 'Encuentra el camino', bild: '🧭', stufe: 2,
    info: 'Folge der Wegbeschreibung auf dem Stadtplan.',
    erzeuge: () => ({ aufgaben: Array.from({ length: 6 }, (_, i) => wegAufgabe(i % 3 === 2 ? 'beschreibe' : 'finde')) }),
    zeige(ctx, a) {
      const ort = (k) => a.orte[k];
      const zelle = (k) => {
        const o = ort(k);
        return `<button type="button" class="wahl ort ${a.art === 'beschreibe' && k === a.ziel ? 'gesucht' : ''}" data-es="${k}" ${a.art === 'beschreibe' ? 'disabled' : ''} title="${html(o.es)}">
          <span class="bild emoji">${o.bild}</span><small>${a.art === 'finde' ? '' : html(o.es)}</small></button>`;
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
          <p class="anweisung">¡Encuentra el camino! <small>Folge der Beschreibung. Wo kommst du an?</small></p>
          <div class="reihe"><p class="satz-gross weg-text">${html(a.text)}</p>${lautKnopf()}</div>
          ${plan}`;
        ctx.buehne.querySelector('[data-laut]').addEventListener('click', () => ctx.sprich(a.text, { langsam: true }));
        auswahl(ctx, { w: a.ziel }, [...ctx.buehne.querySelectorAll('.ort')], {
          beiRichtig: () => ctx.sprich(`¡Sí! Es ${ort(a.ziel).es}.`),
        });
        ctx.sprich(a.text);
      } else {
        ctx.buehne.innerHTML = `
          <p class="anweisung">¿Cómo llego ${html(zu(ort(a.ziel).es))}? <small>Welche Beschreibung führt zum leuchtenden Ort?</small></p>
          ${plan}
          <div class="raster eins">${a.wahl.map((t, i) => `<button type="button" class="wahl wortwahl antwort" data-es="${i}">${html(t)}</button>`).join('')}</div>`;
        auswahl(ctx, { w: String(a.loesung) }, [...ctx.buehne.querySelectorAll('.antwort')], { beiRichtig: () => ctx.sprich(a.wahl[a.loesung]) });
        ctx.sprich(`¿Cómo llego ${zu(ort(a.ziel).es)}?`);
      }
    },
  },
};

// ---------- Farben & Formen: Aufgaben und Bilder ----------
const FORM_FARBE = { red: '#e53935', blue: '#1e66d0', yellow: '#fbc02d', green: '#2e9d48', orange: '#fb8c00', purple: '#8e44ad', pink: '#f06292' };
const FORM_PFAD = {
  circle: '<circle cx="50" cy="50" r="38"/>',
  square: '<rect x="14" y="14" width="72" height="72" rx="6"/>',
  triangle: '<path d="M50 10 L90 86 H10 Z"/>',
  star: '<path d="M50 8 L61 38 L93 38 L67 57 L77 89 L50 70 L23 89 L33 57 L7 38 L39 38 Z"/>',
  heart: '<path d="M50 88 C20 66 6 50 6 32 C6 18 17 9 29 9 C38 9 46 14 50 22 C54 14 62 9 71 9 C83 9 94 18 94 32 C94 50 80 66 50 88 Z"/>',
};

export function formSvg(form, farbe, klasse = '') {
  return `<svg class="form ${klasse}" viewBox="0 0 100 100" aria-hidden="true"><g fill="${FORM_FARBE[farbe]}">${FORM_PFAD[form]}</g></svg>`;
}

function formAufgabe(art) {
  const farbe = zufall(FORM_FARBEN);
  const form = zufall(FORMEN).id;
  if (art === 'tippe') {
    // Ablenker teilen Farbe ODER Form – man muss beides verstehen
    const felder = [{ form, farbe }];
    let schutz = 0;
    while (felder.length < 6 && schutz++ < 200) {
      const f = Math.random() < 0.5
        ? { form, farbe: zufall(FORM_FARBEN) }
        : Math.random() < 0.6 ? { form: zufall(FORMEN).id, farbe } : { form: zufall(FORMEN).id, farbe: zufall(FORM_FARBEN) };
      if (!felder.some((x) => x.form === f.form && x.farbe === f.farbe)) felder.push(f);
    }
    const gemischt = mische(felder);
    return { art, form, farbe, felder: gemischt, loesung: gemischt.findIndex((f) => f.form === form && f.farbe === farbe) };
  }
  if (art === 'beschreibe') {
    const satz = (fa, fo) => { const f = FORMEN.find((x) => x.id === fo); return `Es un${f.w ? 'a' : ''} ${f.es} ${farbeZu(fa, f)}.`; };
    const andereFarbe = zufall(FORM_FARBEN.filter((f) => f !== farbe));
    const andereForm = zufall(FORMEN.filter((f) => f.id !== form)).id;
    const saetze = mische([satz(farbe, form), satz(andereFarbe, form), satz(farbe, andereForm)]);
    return { art, form, farbe, saetze, loesung: saetze.indexOf(satz(farbe, form)) };
  }
  // zaehle: 1–6 gesuchte Formen zwischen anderen
  const anzahl = 1 + Math.floor(Math.random() * 6);
  const felder = Array.from({ length: anzahl }, () => ({ form, farbe }));
  const extra = 3 + Math.floor(Math.random() * 4);
  for (let i = 0; i < extra; i++) {
    let f;
    do { f = { form: zufall(FORMEN).id, farbe: zufall(FORM_FARBEN) }; } while (f.form === form && f.farbe === farbe);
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
  { es: 'el hospital', bild: '🏥' }, { es: 'la iglesia', bild: '⛪' }, { es: 'el supermercado', bild: '🏪' }, { es: 'la estación', bild: '🚉' },
  { es: 'el parque', bild: '🏞️' }, { es: 'el banco', bild: '🏦' }, { es: 'el hotel', bild: '🏨' }, { es: 'el castillo', bild: '🏰' },
  { es: 'el cine', bild: '🎦' }, { es: 'el museo', bild: '🏛️' }, { es: 'la escuela', bild: '🏫' }, { es: 'el zoo', bild: '🦁' },
  { es: 'el estadio', bild: '🏟️' },
];
const PLAETZE = ['oben', '1l', '1r', '2l', '2r', '3l', '3r'];

/** „a“ + Ort: a + el wird zu „al“ (al parque), a la bleibt (a la estación). */
const zu = (ort) => `a ${ort}`.replace(/^a el /, 'al ');

/** Wegbeschreibung zu einem Platz: oben = Straßenende, „2l“ = zweite Kreuzung links. */
function wegText(platz) {
  if (platz === 'oben') return 'Sigue todo recto hasta el final de la calle.';
  const n = Number(platz[0]);
  const wo = n === 2 && Math.random() < 0.5 ? 'en el semáforo' : `en el ${ORDNUNGSZAHLEN[n - 1]} cruce`;
  return `Sigue todo recto. Gira a la ${platz[1] === 'l' ? 'izquierda' : 'derecha'} ${wo}.`;
}

function wegAufgabe(art) {
  const gewaehlt = mische(ORTE).slice(0, PLAETZE.length);
  const orte = Object.fromEntries(PLAETZE.map((p, i) => [p, gewaehlt[i]]));
  const ziel = zufall(PLAETZE);
  // Bei „finde“ wird der Name nicht verraten: gesucht ist der Ort auf dem Plan
  if (art === 'finde') return { art, orte, ziel, text: `${wegText(ziel)} ¿Qué ves?` };
  const wahl = mische([ziel, ...mische(PLAETZE.filter((p) => p !== ziel)).slice(0, 2)]);
  return { art, orte, ziel, wahl: wahl.map(wegText), loesung: wahl.indexOf(ziel) };
}
