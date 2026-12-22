// ============================================================
//  NIEDERLÄNDISCH – Lernmodul für Einsteiger ab Klasse 3
//
//   Start:  ?game=niederlaendisch&mode=solo&difficulty=3&lang=de&player=<profil>&ansicht=kacheln|liste|dos
//           ansicht bestimmt die Start-Optik: Kacheln → Comic, Liste → Edel, DOS → DOS
//
//   Ablauf: Thema wählen → Übung wählen → Runde (6–8 Aufgaben) → Sterne
//
//   Speicherstand (spielesammlung.v1.niederlaendisch), pro Profil:
//     fortschritt.spieler[<profil-id>] = {
//       sterne:  { "huisdieren:hoeren": 3, … },   beste Sterne je Thema und Übung
//       blitz:   { "huisdieren": 17, … },         Rekord der Blitz-Runde je Thema
//       woerter: { "kat": [5, 1], … }          [richtig, falsch] – schwierige Wörter kommen öfter
//     }
//   Zwischenstand (laufende Runde): { thema, uebung, runde }
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeSpielstand, speichereSpielstand, ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert, neuerHighscore } from '../../js/storage.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import { erstelleSteuerung } from '../../js/input.js';
import { profil } from '../../js/profile.js';
import { BEREICHE, THEMEN, artikelWoerter } from './woerter.js';
import { UEBUNGEN, mische, html } from './uebungen.js';
import { sprich, schweige, spiele, kannSprechen, sprachEnde } from './klang.js';

const GAME = 'niederlaendisch';
const $ = (id) => document.getElementById(id);
const start = leseStartParameter();
const spieler = profil(start.player);

// Stufe 1 = Wörter, Stufe 2 = Sätze (Vertiefung). „Farben & Formen“ hat nur eine Übung.
const STUFE_1 = ['karten', 'hoeren', 'benennen', 'schreiben', 'dehet', 'memory', 'blitz'];
// „de oder het?“ nur, wenn das Thema genug Wörter mit beiden Artikeln hat
const artikelOk = (t) => {
  const a = artikelWoerter(t.woerter);
  return a.length >= 5 && new Set(a.map((w) => w.artikel)).size === 2;
};
const stufe1 = (t) => t.nurUebungen ?? STUFE_1.filter((u) => u !== 'dehet' || artikelOk(t));
const stufe2 = (t) => (t.nurUebungen ? [] : [
  ...(t.saetze?.length ? ['puzzle', 'luecke', 'satzbild'] : []),
  ...(t.dialog?.length ? ['dialog'] : []),
  ...(t.weg ? ['weg'] : []),
]);
const uebungenVon = (t) => [...stufe1(t), ...stufe2(t)];
const bereichVon = (t) => BEREICHE.find((b) => b.id === t.bereich);

// Wort-Nachschlagen über alle Themen
const WOERTERBUCH = new Map();
THEMEN.forEach((t) => t.woerter.forEach((w) => WOERTERBUCH.has(w.nl) || WOERTERBUCH.set(w.nl, w)));

// ---------- Speicherstand ----------
const stand = ladeSpielstand(GAME);
stand.fortschritt.spieler ??= {};
const meins = (stand.fortschritt.spieler[spieler.id] ??= {});
meins.sterne ??= {};
meins.blitz ??= {};
meins.woerter ??= {};
const sichern = () => speichereSpielstand(GAME, stand);

// ---------- Optik ----------
const OPTIKEN = ['comic', 'edel', 'dos'];
let optik = { kacheln: 'comic', liste: 'edel', dos: 'dos' }[start.ansicht] ?? 'comic';
function setzeOptik(neu) {
  optik = neu;
  document.body.className = `optik-${optik}`;
  document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === optik)));
}
document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => setzeOptik(b.dataset.optik)));
setzeOptik(optik);

// ---------- Zustand ----------
let seite = 'bereiche'; // 'bereiche' | 'themen' | 'uebungen' | 'runde' | 'ende' | 'frage'
let thema = null;
let uebung = null;
let runde = null;
let aufraeumen = []; // Uhren und Tasten der laufenden Übung

function raeumeAuf() {
  aufraeumen.forEach((fn) => fn());
  aufraeumen = [];
  schweige();
}

// ---------- Haus-Knopf, Zurück, Steuerung ----------
const zurSammlung = richteHausknopfEin($('haus'), {
  speichern: () => {
    if (seite === 'runde' && runde) speichereZwischenstand(GAME, { thema: thema.id, uebung, runde }, start.player);
    else if (seite !== 'frage') loescheZwischenstand(GAME);
  },
});

$('zurueck').addEventListener('click', zurueck);
function zurueck() {
  if (seite === 'runde' || seite === 'ende') { raeumeAuf(); runde = null; loescheZwischenstand(GAME); zeigeUebungen(thema); }
  else if (seite === 'uebungen') zeigeThemen(bereichVon(thema));
  else if (seite === 'themen') zeigeBereiche();
  else zurSammlung();
}

const steuerung = erstelleSteuerung();
['hoch', 'runter', 'links', 'rechts'].forEach((r) => steuerung.bei(r, () => { mitTasten = true; if (!tastenUebung[r]) bewegeFokus(r); }));
steuerung.bei('ok', () => {
  mitTasten = true;
  const f = document.activeElement;
  if (f && f !== document.body && $('inhalt').contains(f)) f.click();
  else bewegeFokus('rechts');
});
steuerung.bei('zurueck', zurueck);
const tastenUebung = {};
let mitTasten = false; // zuletzt Tastatur/Gamepad benutzt? Dann Fokus gleich setzen

/** Fokus zum nächsten Knopf in Pfeilrichtung (für Tastatur und Gamepad). */
function bewegeFokus(richtung) {
  const knoepfe = [...$('inhalt').querySelectorAll('button:not(:disabled)')].filter((k) => k.offsetParent);
  if (!knoepfe.length) return;
  const jetzt = document.activeElement;
  if (!knoepfe.includes(jetzt)) { knoepfe[0].focus(); return; }
  const a = jetzt.getBoundingClientRect();
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let bester = null, bestWert = Infinity;
  for (const k of knoepfe) {
    if (k === jetzt) continue;
    const b = k.getBoundingClientRect();
    const dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
    const vor = { rechts: dx, links: -dx, runter: dy, hoch: -dy }[richtung];
    const quer = richtung === 'rechts' || richtung === 'links' ? Math.abs(dy) : Math.abs(dx);
    if (vor <= 4) continue;
    const wert = vor + quer * 2.5;
    if (wert < bestWert) { bestWert = wert; bester = k; }
  }
  bester?.focus();
}

// ---------- Anzeige-Helfer ----------
const sterneText = (n, max = 3) => `${'★'.repeat(n)}<span class="leer">${'★'.repeat(Math.max(0, max - n))}</span>`;
const themaBild = (t) => `<span class="bild emoji">${t.bild}</span>`;
const themaSterne = (t) => uebungenVon(t).reduce((s, u) => s + (meins.sterne[`${t.id}:${u}`] ?? 0), 0);
const themaMax = (t) => uebungenVon(t).length * 3;
const gesamtSterne = () => Object.values(meins.sterne).reduce((s, n) => s + n, 0);
const klasseHinweis = (t) => (t.klasse > 3 ? `<span class="klasse">ab Kl. ${t.klasse}</span>` : '');

function setzeKopf(titel) {
  $('titel').innerHTML = titel;
  $('zurueck').hidden = seite === 'bereiche';
  $('stern-zahl').textContent = gesamtSterne();
}

function fokusErster() {
  if (!mitTasten) return;
  const k = $('inhalt').querySelector('[data-start]') ?? null;
  k?.focus({ preventScroll: true });
}

// ---------- Seite 1: Bereiche ----------
function zeigeBereiche() {
  raeumeAuf();
  seite = 'bereiche';
  setzeKopf('Nederlands <small>ab Klasse 3</small>');
  $('inhalt').innerHTML = `
    <p class="begruessung"><span class="avatar" style="--farbe:${spieler.farbe}">${spieler.symbol}</span>
      Hallo${spieler.gast ? '' : ` ${html(spieler.name)}`}! <small>Was möchtest du heute üben?</small></p>
    ${kannSprechen() ? '' : '<p class="stimmen-hinweis">🔇 Auf diesem Gerät fehlt die niederländische Stimme. iPad: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Niederländisch. Üben geht auch ohne Ton.</p>'}
    <div class="themen bereiche">${BEREICHE.map((b, i) => {
      const haben = b.themen.reduce((s, t) => s + themaSterne(t), 0);
      const max = b.themen.reduce((s, t) => s + themaMax(t), 0);
      return `<button type="button" class="thema bereich" data-bereich="${b.id}" ${i === 0 ? 'data-start' : ''}>
        <span class="bild emoji">${b.bild}</span>
        <b>${html(b.nl)}</b><small>${html(b.de)}</small>
        <span class="mini-bilder" aria-hidden="true">${b.themen.map((t) => t.bild).join('')}</span>
        <span class="sterne-klein">★ ${haben}/${max}</span>
      </button>`;
    }).join('')}</div>`;
  $('inhalt').querySelectorAll('[data-bereich]').forEach((k) => k.addEventListener('click', () => zeigeThemen(BEREICHE.find((b) => b.id === k.dataset.bereich))));
  fokusErster();
}

// ---------- Seite 2: Themen eines Bereichs ----------
function zeigeThemen(b) {
  raeumeAuf();
  seite = 'themen';
  setzeKopf(`${html(b.nl)} <small>${html(b.de)}</small>`);
  $('inhalt').innerHTML = `
    <div class="themen">${b.themen.map((t, i) => `
      <button type="button" class="thema" data-thema="${t.id}" ${i === 0 ? 'data-start' : ''}>
        ${klasseHinweis(t)}
        ${themaBild(t)}
        <b>${html(t.nl)}</b><small>${html(t.de)}</small>
        <span class="sterne-klein">★ ${themaSterne(t)}/${themaMax(t)}</span>
      </button>`).join('')}
    </div>`;
  $('inhalt').querySelectorAll('[data-thema]').forEach((k) => k.addEventListener('click', () => {
    const t = THEMEN.find((x) => x.id === k.dataset.thema);
    if (t.nurUebungen?.length === 1) starteRunde(t, t.nurUebungen[0]);
    else zeigeUebungen(t);
  }));
  fokusErster();
}

// ---------- Seite 3: Übungen eines Themas (Stufe 1 und 2) ----------
function uebungsKnopf(t, id, erster) {
  const u = UEBUNGEN[id];
  const s = meins.sterne[`${t.id}:${id}`] ?? 0;
  const rekord = id === 'blitz' && meins.blitz[t.id] ? `<span class="rekord">Rekord: ${meins.blitz[t.id]}</span>` : '';
  return `<button type="button" class="uebung" data-uebung="${id}" ${erster ? 'data-start' : ''}>
    <span class="bild emoji">${u.bild}</span>
    <span class="text"><b>${html(u.name)}</b><small class="nl">${html(u.nl)}</small><small>${html(u.info)}</small></span>
    <span class="sterne">${sterneText(s)}${rekord}</span>
  </button>`;
}

function zeigeUebungen(t) {
  raeumeAuf();
  thema = t;
  if (t.nurUebungen?.length === 1) { zeigeThemen(bereichVon(t)); return; }
  seite = 'uebungen';
  setzeKopf(`${html(t.nl)} <small>${html(t.de)}</small>`);
  const s2 = stufe2(t);
  $('inhalt').innerHTML = `
    <div class="wortleiste" aria-label="Wörter im Thema">${t.woerter.map((w) => `<span title="${html(w.nl)}">${w.farbe ? `<i class="punkt" style="background:${w.farbe}"></i>` : html(w.text ?? w.zahl ?? w.bild)}</span>`).join('')}</div>
    <h2 class="stufe"><span>Stufe 1</span> Wörter <small>Woorden</small></h2>
    <div class="uebungen">${stufe1(t).map((id, i) => uebungsKnopf(t, id, i === 0)).join('')}</div>
    ${s2.length ? `
      <h2 class="stufe"><span>Stufe 2</span> Sätze <small>Zinnen – wenn du die Wörter kennst</small></h2>
      <div class="uebungen">${s2.map((id) => uebungsKnopf(t, id, false)).join('')}</div>` : ''}`;
  $('inhalt').querySelectorAll('[data-uebung]').forEach((k) => k.addEventListener('click', () => starteRunde(t, k.dataset.uebung)));
  fokusErster();
}

// ---------- Runde ----------
/** Wörter für eine Runde: unbekannte und schwierige zuerst, dann gemischt. */
function waehleWoerter(t) {
  const wert = (w) => {
    const [r = 0, f = 0] = meins.woerter[w.nl] ?? [];
    return r - 2 * f + Math.random() * 3;
  };
  const sortiert = [...t.woerter].sort((a, b) => wert(a) - wert(b));
  return mische(sortiert.slice(0, 8)).concat(sortiert.slice(8));
}

function starteRunde(t, id) {
  thema = t;
  uebung = id;
  const u = UEBUNGEN[id];
  const woerter = id === 'karten' ? t.woerter : waehleWoerter(t);
  runde = { ...u.erzeuge(woerter, t.woerter, t), nr: 0, richtig: 0, fehler: 0 };
  zeigeRunde();
}

function zeigeRunde() {
  raeumeAuf();
  seite = 'runde';
  const u = UEBUNGEN[uebung];
  setzeKopf(`${html(u.nl)} <small>${html(thema.nl === u.nl ? thema.de : thema.nl)}</small>`);
  const viele = runde.aufgaben.length > 1;
  $('inhalt').innerHTML = `
    ${viele ? `<div class="fortschritt">${runde.aufgaben.map((_, i) => `<i class="${i < runde.nr ? 'fertig' : i === runde.nr ? 'jetzt' : ''}"></i>`).join('')}</div>` : ''}
    <section class="buehne" id="buehne"></section>`;
  runde.gesperrt = false;
  u.zeige(ctx, runde.aufgaben[runde.nr]);
  bewegeFokusSpaeter();
}

// Bei Tastatur/Gamepad gleich den ersten Knopf wählen
addEventListener('keydown', () => { mitTasten = true; }, { capture: true });
addEventListener('pointerdown', () => { mitTasten = false; }, { capture: true });
function bewegeFokusSpaeter() {
  if (!mitTasten) return;
  const k = $('buehne').querySelector('.wahl:not(:disabled), button:not(:disabled)');
  k?.focus({ preventScroll: true });
}

const ctx = {
  get buehne() { return $('buehne'); },
  get runde() { return runde; },
  get themaWoerter() { return thema.woerter; },
  get ohneStimme() { return !kannSprechen(); },
  wort: (nl) => WOERTERBUCH.get(nl),
  sprich: (text, opt) => sprich(text, opt),
  ton: (art) => spiele(art, optik),
  treffer(ok, nl, { nurStatistik = false } = {}) {
    if (WOERTERBUCH.has(nl)) {
      const s = (meins.woerter[nl] ??= [0, 0]);
      s[ok ? 0 : 1]++;
    }
    if (nurStatistik) return;
    if (ok) runde.richtig++; else runde.fehler++;
    spiele(ok ? 'richtig' : 'falsch', optik);
  },
  /** Weiter zur nächsten Aufgabe – aber erst, wenn der Satz zu Ende gesprochen
   *  ist (sonst bricht die Stimme mitten im Satz ab) und mindestens ms vergangen sind. */
  weiterNachSprache(ms = 1200) {
    const dieseRunde = runde;
    const nr = runde?.nr;
    Promise.all([new Promise((r) => setTimeout(r, ms)), sprachEnde()]).then(() => {
      if (runde === dieseRunde && runde?.nr === nr && seite === 'runde') ctx.weiter();
    });
  },
  weiter() {
    if (!runde) return;
    runde.nr = Math.max(0, runde.nr + 1);
    if (runde.nr >= runde.aufgaben.length) rundeEnde();
    else zeigeRunde();
  },
  /** Taste für die laufende Übung belegen (z. B. ← und → in der Blitz-Runde). */
  taste(aktion, fn) {
    tastenUebung[aktion] = true;
    const weg = steuerung.bei(aktion, fn);
    aufraeumen.push(() => { weg(); delete tastenUebung[aktion]; });
  },
  /** Sekunden-Uhr: fn() wird jede Sekunde gerufen, bis sie false liefert. */
  uhr(fn) {
    const id = setInterval(() => { if (!fn()) clearInterval(id); }, 1000);
    aufraeumen.push(() => clearInterval(id));
  },
};

function rundeEnde() {
  raeumeAuf();
  const u = UEBUNGEN[uebung];
  const anteil = runde.richtig / Math.max(1, runde.aufgaben.length);
  const neu = u.sterne ? u.sterne(runde) : anteil >= 0.9 ? 3 : anteil >= 0.6 ? 2 : 1;
  const schluessel = `${thema.id}:${uebung}`;
  const alt = meins.sterne[schluessel] ?? 0;
  if (neu > alt) { stand.sterne += neu - alt; meins.sterne[schluessel] = neu; }
  let rekordText = '';
  if (uebung === 'blitz') {
    const vorher = meins.blitz[thema.id] ?? 0;
    if (runde.punkte > vorher) { meins.blitz[thema.id] = runde.punkte; rekordText = vorher ? '🏆 Neuer Rekord!' : ''; }
  }
  sichern();
  if (uebung === 'blitz' && runde.punkte > 0) {
    stand.highscores = neuerHighscore(GAME, { punkte: runde.punkte, name: spieler.name, schwierigkeit: start.difficulty }).highscores;
  }
  loescheZwischenstand(GAME);
  spiele('fertig', optik);

  seite = 'ende';
  const lob = neu === 3 ? ['Uitstekend!', 'Super gemacht!'] : neu === 2 ? ['Goed gedaan!', 'Gut gemacht!'] : ['Goed geprobeerd!', 'Weiter üben – das wird!'];
  sprich(lob[0]);
  const details = uebung === 'blitz' ? `${runde.punkte} Punkte` : u.sterne && uebung === 'memory' ? `${runde.fehler} Fehlversuche`
    : runde.ohneWertung ? `${runde.aufgaben.length} Wörter angeschaut` : `${runde.richtig} von ${runde.aufgaben.length} gleich richtig`;
  setzeKopf(`${html(u.nl)} <small>${html(thema.nl === u.nl ? thema.de : thema.nl)}</small>`);
  $('inhalt').innerHTML = `
    <section class="ende">
      <p class="gross-sterne">${sterneText(neu)}</p>
      <h2>${lob[0]} <small>${lob[1]}</small></h2>
      <p>${details} ${rekordText}</p>
      <div class="reihe">
        <button type="button" class="knopf" id="andere">Andere Übung</button>
        <button type="button" class="knopf haupt" id="nochmal" data-start>↻ Nochmal</button>
      </div>
    </section>`;
  $('nochmal').addEventListener('click', () => starteRunde(thema, uebung));
  $('andere').addEventListener('click', () => { runde = null; thema.nurUebungen ? zeigeThemen(bereichVon(thema)) : zeigeUebungen(thema); });
  fokusErster();
  runde = null;
}

// ---------- Weiterspielen? ----------
function zeigeWeiterFrage(z) {
  const t = THEMEN.find((x) => x.id === z.daten.thema);
  const u = UEBUNGEN[z.daten.uebung];
  if (!t || !u || !z.daten.runde) { loescheZwischenstand(GAME); zeigeBereiche(); return; }
  seite = 'frage';
  setzeKopf('Nederlands');
  $('inhalt').innerHTML = `
    <section class="ende">
      <h2>Weiterüben?</h2>
      <p>${themaBild(t)} <b>${html(t.nl)}</b> · ${html(u.name)}</p>
      <p class="leise">Die Runde wurde ${wannGespeichert(z.gespeichert)} gemerkt.</p>
      <div class="reihe">
        <button type="button" class="knopf" id="neu">Neu anfangen</button>
        <button type="button" class="knopf haupt" id="fortsetzen" data-start>▶ Weiter</button>
      </div>
    </section>`;
  $('neu').addEventListener('click', () => { loescheZwischenstand(GAME); zeigeBereiche(); });
  $('fortsetzen').addEventListener('click', () => {
    thema = t; uebung = z.daten.uebung; runde = z.daten.runde;
    loescheZwischenstand(GAME);
    zeigeRunde();
  });
  fokusErster();
}

const offen = ladeZwischenstand(GAME);
if (offen && (offen.player ?? 'gast') === start.player) zeigeWeiterFrage(offen);
else zeigeBereiche();

// Zum Testen in der Konsole
window.niederlaendisch = { stand, THEMEN };
