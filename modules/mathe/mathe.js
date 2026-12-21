// ============================================================
//  MATHE – Lernmodul
//
//  Start:  ?game=mathe&difficulty=1-5&player=<profil>&ansicht=kacheln|liste|dos
//          difficulty = Klassenstufe → wählt das passende Thema vor
//          ansicht → Start-Optik: Kacheln = Comic, Liste = Edel, DOS = DOS
//
//  Bildschirme:
//    Start        → 1×1-Übungsreihe · Tempo-Spiele · Meine 1×1-Tafel
//    Übungsreihe  → Reihen in sinnvoller Reihenfolge (2, 10, 5, Kern, 4, 8 …)
//    Reihe        → ① Entdecken  ② Üben (mit Tipps)  ③ Blitzrunde
//    Tempo-Spiele → Thema wählen, dann Blitzrunde / Regen / Stimmt's? / Duell
//    Tafel        → 10×10-Tafel: Welche Aufgaben sitzen schon?
//
//  Die Spielformen selbst liegen in js/lernspiele/ und sind für
//  andere Fächer wiederverwendbar.
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert, speichereSpielstand } from '../../js/storage.js';
import { profil } from '../../js/profile.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import { richteVollbildEin } from '../../js/vollbild.js';
import { $, html, mischen, sterneHtml, erstelleVerteiler, warte } from '../../js/lernspiele/werkzeuge.js';
import { FORMEN, blitzrunde, regen, stimmts, duell, uebung, ergebnisHtml } from '../../js/lernspiele/formate.js';
import { spiele, klangAn } from '../../js/lernspiele/klang.js';
import { REIHEN_FOLGE, REIHEN_GROSS, PLUSMINUS, THEMEN, thema, themaFuerKlasse, uebungsListe, erstelleQuelle, malAufgabe, punktefeld, malkreuz } from './aufgaben.js';
import { zahlenfolge } from './logik.js';
import { starteHaeuser, starteLuegen, starteSchluesse, starteMauern } from './logik-ui.js';
import { erstelleLernstand, SITZT } from './lernstand.js';

const GAME = 'mathe';
const start = leseStartParameter();
const ich = profil(start.player);
const lern = erstelleLernstand(ich.id, ich.name);
const verteiler = erstelleVerteiler();
const buehne = $('buehne');

// ---------- Optik ----------
let optik = { kacheln: 'comic', liste: 'edel', dos: 'dos' }[start.ansicht] ?? 'comic';

function setzeOptik(neu) {
  optik = neu;
  document.body.className = `optik-${optik}`;
  document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === optik)));
}
document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => setzeOptik(b.dataset.optik)));

// ---------- Ton ----------
let tonAn = lern.stand.fortschritt.ton !== false;
function setzeTon(an) {
  tonAn = an;
  klangAn(an);
  $('klang').setAttribute('aria-pressed', String(an));
  $('klang').classList.toggle('stumm', !an);
  lern.stand.fortschritt.ton = an;
}
$('klang').addEventListener('click', () => { setzeTon(!tonAn); lern.speichern(); });

richteVollbildEin($('vollbild'));

// ---------- Kopfzeile ----------
let lauf = null;          // laufende Spielform (zum Stoppen beim Verlassen)
let laufInfo = null;      // was läuft gerade (für den Zwischenstand)
let zurueckZu = null;

function kopf(titel, zurueck = null) {
  $('titel').textContent = titel;
  $('zurueck').hidden = !zurueck;
  zurueckZu = zurueck;
  $('sterne').textContent = lern.ich.sterne;
  verteiler.beiZurueck(() => (zurueckZu ? zurueckZu() : zurSammlung()));
}
$('zurueck').addEventListener('click', () => zurueckZu?.());

function stoppeLauf(behalten = false) {
  // Wer innerhalb von Mathe woanders hingeht, bricht die Übung bewusst ab
  if (!behalten && laufInfo?.art === 'uebung') loescheZwischenstand(GAME);
  lauf?.stopp();
  lauf = null;
  laufInfo = null;
  buehne.classList.remove('voll');
}

function zeige(inhalt) {
  stoppeLauf();
  buehne.scrollTop = 0;
  buehne.innerHTML = `<div class="seite-inhalt">${inhalt}</div>`;
  verteiler.fokusAufStart();
}

const kachel = ({ aktion, wert = '', symbol, titel, text = '', ecke = '', start: s = false, klasse = '' }) => `
  <button type="button" class="kachel ${klasse}" data-aktion="${aktion}" data-wert="${html(wert)}" ${s ? 'data-start' : ''}>
    ${ecke ? `<span class="ecke">${ecke}</span>` : ''}
    <span class="gross-symbol">${symbol}</span><b>${html(titel)}</b>${text ? `<small>${text}</small>` : ''}
  </button>`;

// Klicks auf Kacheln/Knöpfe mit data-aktion zentral behandeln
buehne.addEventListener('click', (e) => {
  const b = e.target.closest('[data-aktion]');
  if (!b) return;
  const w = b.dataset.wert;
  const aktionen = {
    reihen: () => zeigeReihen(w || 'klein'), spiele: () => zeigeSpiele(), tafel: () => zeigeTafel(Number(w) || 10), start: zeigeStart,
    kopfrechnen: zeigeKopfrechnen, logik: zeigeLogik, raetsel: () => starteRaetsel(w),
    stufe: () => { lern.ich.logikStufe = Number(w); lern.speichern(); zeigeLogik(); },
    reihe: () => zeigeReihe(w),
    entdecken: () => starteEntdecken(Number(w)),
    ueben: () => starteUebung(w),
    blitz: () => starteForm('blitzrunde', w, true),
    form: () => starteForm(w, spielThema),
    thema: () => { spielThema = w; zeigeSpiele(w); },
    schwach: () => starteSchwache(Number(w) || 10),
    nochmal: () => wiederholen?.(),
    sofort: () => {
      lern.ich.sofort = w === '1';
      lern.speichern();
      buehne.querySelectorAll('[data-aktion="sofort"]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.wert === w)));
    },
  };
  aktionen[b.dataset.aktion]?.();
});

let wiederholen = null;

// ---------- Einstellung: Zahl sofort werten oder mit OK bestätigen ----------
const sofortWerten = () => lern.ich.sofort !== false;
const eingabeChips = () => `
  <div class="chip-leiste eingabe-wahl" role="group" aria-label="Zahlen eintippen">
    <span class="leise-text">Zahlen eintippen:</span>
    <button type="button" class="chip" data-aktion="sofort" data-wert="1" aria-pressed="${sofortWerten()}" title="Wird gewertet, sobald genug Ziffern da sind">⚡ sofort werten</button>
    <button type="button" class="chip" data-aktion="sofort" data-wert="0" aria-pressed="${!sofortWerten()}" title="Erst mit OK – dann kann man nochmal prüfen">✓ mit OK bestätigen</button>
  </div>`;

// ============================================================
//  START
// ============================================================
function zeigeStart() {
  kopf('Mathe');
  const logikSterne = Object.entries(lern.ich.reihen).filter(([k]) => k.startsWith('logik-')).reduce((n, [, v]) => n + (v.uebung ?? 0), 0);
  zeige(`
    <p class="leise-text gruss">Hallo ${html(ich.gast ? '' : ich.name)} ${html(ich.symbol)} – was möchtest du heute machen?</p>
    <div class="kachel-raster gross">
      ${kachel({ aktion: 'kopfrechnen', symbol: '🧮', titel: 'Kopfrechnen', text: `Kleines und großes 1×1, Plus & Minus bis 1000, Tempo-Spiele.<br>Als Nächstes: <b>${html(thema(empfohleneReihe()).titel)}</b>`, start: true })}
      ${kachel({ aktion: 'logik', symbol: '🧩', titel: 'Logik & Rätsel', text: `Wer wohnt wo? Wer lügt? Logische Schlüsse, Zahlenmauern, Zahlenfolgen.${logikSterne ? `<br>★ ${logikSterne} Rätsel-Sterne` : ''}` })}
      ${kachel({ aktion: 'tafel', wert: '10', symbol: '🏆', titel: 'Meine Erfolge', text: `Kleines 1×1: <b>${lern.zaehleSitzt(10)} von 100</b> sitzen.<br>Großes 1×1: <b>${lern.zaehleSitzt(20) - lern.zaehleSitzt(10)} von 300</b> sitzen.` })}
    </div>`);
}

// ============================================================
//  KOPFRECHNEN
// ============================================================
function zeigeKopfrechnen() {
  kopf('Kopfrechnen', zeigeStart);
  const sterneVon = (liste) => liste.reduce((n, r) => n + (lern.ich.reihen[r]?.uebung ?? 0), 0);
  zeige(`
    <div class="kachel-raster">
      ${kachel({ aktion: 'reihen', wert: 'klein', symbol: '🪜', titel: 'Kleines 1×1', text: `Alle Reihen von 1 bis 10, Schritt für Schritt.<br>Als Nächstes: <b>${html(thema(empfohleneReihe()).titel)}</b>`, ecke: `★ ${sterneVon(REIHEN_FOLGE)}`, start: true })}
      ${kachel({ aktion: 'reihen', wert: 'gross', symbol: '🏔️', titel: 'Großes 1×1', text: '11er- bis 20er-Reihe, Quadratzahlen, bis 20 · 20. Mit dem Malkreuz.', ecke: `★ ${sterneVon(REIHEN_GROSS)}` })}
      ${kachel({ aktion: 'reihen', wert: 'plusminus', symbol: '➕', titel: 'Plus & Minus', text: 'Bis 20, bis 100, bis 1000 – und Verdoppeln & Halbieren.', ecke: `★ ${sterneVon(PLUSMINUS)}` })}
      ${kachel({ aktion: 'spiele', symbol: '⚡', titel: 'Tempo-Spiele', text: 'Blitzrunde, Aufgaben-Regen, Stimmt’s? und Duell zu zweit – für jedes Thema.' })}
    </div>`);
}

function empfohleneReihe(liste = REIHEN_FOLGE) {
  for (const r of liste) if ((lern.ich.reihen[r]?.uebung ?? 0) < 2) return r;
  return liste[liste.length - 1];
}

const GRUPPEN = {
  klein: { titel: 'Kleines 1×1', liste: REIHEN_FOLGE, text: 'Die Reihenfolge ist Absicht: Mit den leichten Reihen (2, 10, 5) kann man die schweren ausrechnen. Der gestrichelte Rahmen zeigt, was als Nächstes dran ist.' },
  gross: { titel: 'Großes 1×1', liste: REIHEN_GROSS, text: 'Der Trick beim großen 1×1: Zerlegen! 13 · 7 = 10 · 7 + 3 · 7 = 70 + 21. Das Malkreuz hilft dabei.' },
  plusminus: { titel: 'Plus & Minus', liste: PLUSMINUS, text: 'Erst bis 20 mit Zehnerübergang, dann bis 100 und bis 1000.' },
};
const gruppeVon = (id) => Object.keys(GRUPPEN).find((g) => GRUPPEN[g].liste.map(String).includes(String(id))) ?? 'klein';

// ============================================================
//  ÜBUNGSREIHE (Übersicht der Reihen)
// ============================================================
function zeigeReihen(gruppe = 'klein') {
  const G = GRUPPEN[gruppe] ?? GRUPPEN.klein;
  kopf(G.titel, zeigeKopfrechnen);
  const naechste = String(empfohleneReihe(G.liste));
  const kacheln = G.liste.map((r) => {
    const t = thema(r);
    const info = lern.ich.reihen[r] ?? {};
    const text = typeof r === 'number' ? reiheVorschau(r) : t.untertitel;
    return kachel({
      aktion: 'reihe', wert: r, symbol: `<span class="reihen-zahl">${html(t.symbol)}</span>`, titel: t.titel, text,
      ecke: sterneHtml(info.uebung ?? 0), start: String(r) === naechste, klasse: String(r) === naechste ? 'empfohlen' : '',
    });
  }).join('');
  zeige(`
    <p class="leise-text">${G.text}</p>
    <div class="kachel-raster">${kacheln}</div>`);
}

const reiheVorschau = (r) => `${r}, ${2 * r}, ${3 * r}, ${4 * r} …`;

// ============================================================
//  EINE REIHE: Entdecken · Üben · Blitzrunde
// ============================================================
function zeigeReihe(id) {
  const t = thema(id);
  const info = lern.reihe(id);
  kopf(t.titel, () => zeigeReihen(gruppeVon(id)));
  const istReihe = /^\d+$/.test(id);
  const rek = lern.ich.rekorde[`blitzrunde:${id}`] ?? 0;
  const schritte = [
    istReihe && kachel({ aktion: 'entdecken', wert: id, symbol: '①', titel: 'Entdecken', text: `Hüpfe die ${id}er-Reihe entlang und sieh, wie sie wächst.`, ecke: info.entdeckt ? '✓' : '', start: !info.entdeckt }),
    kachel({ aktion: 'ueben', wert: id, symbol: istReihe ? '②' : '✎', titel: 'Üben', text: '10 Aufgaben in Ruhe, mit Tipps. Fehler kommen am Ende noch mal.', ecke: sterneHtml(info.uebung ?? 0), start: !istReihe || (info.entdeckt && !info.uebung) }),
    kachel({ aktion: 'blitz', wert: id, symbol: istReihe ? '③' : '⚡', titel: 'Blitzrunde', text: `60 Sekunden so viele wie möglich.${rek ? `<br>Rekord: <b>${rek}</b>` : ''}`, ecke: sterneHtml(info.blitz ?? 0), start: !!info.uebung }),
  ].filter(Boolean).join('');
  const r = Number(id);
  const bild = !istReihe ? ''
    : r > 10 ? `<div class="karte reihe-bild">${malkreuz(7, r).html}<p class="leise-text">Beispiel: 7 · ${r} = 7 · 10 + 7 · ${r - 10} = ${70} + ${7 * (r - 10)} = ${7 * r}</p></div>`
      : `<div class="karte reihe-bild">${punktefeld(10, r, 5)}<p class="leise-text">10 · ${id} = ${10 * id}. Die Hälfte davon: 5 · ${id} = ${5 * id}.</p></div>`;
  zeige(`
    <div class="kachel-raster">${schritte}</div>
    ${eingabeChips()}
    <div class="chip-leiste"><button type="button" class="chip" data-aktion="thema" data-wert="${html(id)}">🎮 Tempo-Spiele mit „${html(t.titel)}“</button></div>
    ${bild}`);
}

// ---------- ① Entdecken: die Reihe entlanghüpfen ----------
function starteEntdecken(r) {
  stoppeLauf();
  kopf(`${r}er-Reihe entdecken`, () => zeigeReihe(String(r)));
  let schritt = 1;
  buehne.innerHTML = `<div class="spiel entdecken">
      <div class="zahlen-pfad" id="pfad">${Array.from({ length: 10 }, (_, i) => `<span class="pfad-feld" data-n="${i + 1}"><small>${i + 1} · ${r}</small><b></b></span>`).join('')}</div>
      <div class="entdecken-bild" id="bild"></div>
      <p class="hilfe-text" id="frage"></p>
      <div class="wahl drei" id="wahl"></div>
    </div>`;

  function zeigeSchritt() {
    $('bild').innerHTML = schritt > 1 ? punktefeld(schritt - 1, r) : '<p class="leise-text">Jeder Sprung ist eine Reihe mit ' + r + ' Punkten.</p>';
    document.querySelectorAll('.pfad-feld').forEach((f) => f.classList.toggle('jetzt', Number(f.dataset.n) === schritt));
    $('frage').innerHTML = schritt === 1 ? `Wo landest du nach dem <b>ersten</b> Sprung?` : `${schritt - 1} · ${r} = ${(schritt - 1) * r}. Noch einmal <b>${r}</b> weiter – wohin?`;
    const richtig = schritt * r;
    const falsche = mischen([...new Set([richtig + r, richtig - r, richtig + 1, richtig - 1, richtig + 2])].filter((x) => x > 0 && x !== richtig)).slice(0, 2);
    const optionen = mischen([richtig, ...falsche]);
    $('wahl').innerHTML = optionen.map((o) => `<button type="button" data-zahl="${o}">${o}</button>`).join('');
    const knoepfe = [...$('wahl').querySelectorAll('button')];
    knoepfe.forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); tippe(b); }));
    verteiler.setze({ links: () => tippe(knoepfe[0]), hoch: () => tippe(knoepfe[1]), runter: () => tippe(knoepfe[1]), rechts: () => tippe(knoepfe[2]), ziffer: (z) => knoepfe[z - 1] && tippe(knoepfe[z - 1]), ok: () => {} });
  }

  let gesperrt = false;
  async function tippe(b) {
    if (gesperrt) return;
    const n = Number(b.dataset.zahl);
    if (n !== schritt * r) {
      b.classList.add('falsch'); b.disabled = true;
      spiele('falsch', optik);
      $('frage').innerHTML = `Fast! Von ${(schritt - 1) * r} aus <b>${r}</b> weiterzählen: ${(schritt - 1) * r} + ${r} = ?`;
      return;
    }
    gesperrt = true;
    b.classList.add('richtig');
    spiele('richtig', optik);
    const feld = document.querySelector(`.pfad-feld[data-n="${schritt}"]`);
    feld.classList.add('fertig');
    feld.querySelector('b').textContent = n;
    lern.merke(`${schritt}x${r}`, true, 3000);
    await warte(380);
    schritt++;
    gesperrt = false;
    if (schritt <= 10) { zeigeSchritt(); return; }
    verteiler.setze(null);
    $('bild').innerHTML = punktefeld(10, r, 5);
    const neu = lern.sterneFuer(String(r), 'entdeckt', 1);
    spiele('sieg', optik);
    $('frage').innerHTML = `Super! Die ${r}er-Reihe: <b>${Array.from({ length: 10 }, (_, i) => (i + 1) * r).join(', ')}</b>${neu ? '<br>★ +1 Stern' : ''}`;
    $('wahl').innerHTML = `<div class="knopf-reihe" style="grid-column:1/-1"><button type="button" class="knopf gross haupt" data-aktion="ueben" data-wert="${r}" data-start>② Jetzt üben</button></div>`;
    $('wahl').classList.remove('drei');
    verteiler.fokusAufStart();
    $('sterne').textContent = lern.ich.sterne;
  }
  zeigeSchritt();
}

// ---------- ② Üben ----------
function starteUebung(id, fortsetzen = null, eigeneListe = null, titel = null) {
  stoppeLauf();
  const t = thema(id);
  const istSchwach = String(id).startsWith('schwach'), istLogik = String(id).startsWith('logik-');
  const groesse = id === 'schwach20' ? 20 : 10;
  const zurueck = istSchwach ? () => zeigeTafel(groesse) : istLogik ? zeigeLogik : () => zeigeReihe(id);
  kopf(`${titel ?? t.titel} üben`, zurueck);
  const quelle = { titel: titel ?? t.titel, gemerkt: (a, ok, ms) => { if (!String(a.id).startsWith('folge-')) lern.merke(a.id, ok, ms); } };
  const aufgaben = eigeneListe ?? uebungsListe(t, 10);
  laufInfo = { art: 'uebung', id, titel };
  wiederholen = () => starteUebung(id, null, eigeneListe ? mischen(eigeneListe) : null, titel);
  lauf = uebung(buehne, {
    quelle, aufgaben, verteiler, optik, fortsetzen, sofort: sofortWerten(),
    beiEnde: (erg) => {
      lauf = null; laufInfo = null;
      loescheZwischenstand(GAME);
      const neu = istSchwach ? 0 : lern.sterneFuer(id, 'uebung', erg.sterne);
      const titelText = erg.sterne === 3 ? 'Alles richtig!' : erg.sterne === 2 ? 'Gut gemacht!' : 'Weiter so!';
      const weiter = istSchwach || istLogik ? '' : `<button type="button" class="knopf gross haupt" data-aktion="blitz" data-wert="${html(id)}" data-start>⚡ Blitzrunde</button>`;
      ergebnis(erg, titelText, neu, `
        <button type="button" class="knopf gross" data-aktion="nochmal">↻ Nochmal</button>${weiter}
        <button type="button" class="knopf gross" data-aktion="${istSchwach ? 'tafel' : istLogik ? 'logik' : 'reihe'}" data-wert="${istSchwach ? groesse : html(id)}">Fertig</button>`);
    },
  });
}

// ---------- Schwierige Aufgaben aus der Tafel ----------
function starteSchwache(groesse = 10) {
  const liste = lern.schwaechste(10, groesse).map(({ a, b }) => malAufgabe(a, b));
  if (!liste.length) return;
  starteUebung(groesse === 20 ? 'schwach20' : 'schwach', null, liste, 'Schwierige Aufgaben');
}

// ============================================================
//  TEMPO-SPIELE
// ============================================================
let spielThema = lern.stand.fortschritt.letztesThema ?? themaFuerKlasse(start.difficulty);

function zeigeSpiele(themaId = spielThema) {
  spielThema = themaId;
  kopf('Tempo-Spiele', zeigeKopfrechnen);
  const t = thema(themaId);
  const themen = [...Object.values(THEMEN)];
  const extra = /^\d+$/.test(themaId) ? `<button type="button" class="chip" data-aktion="thema" data-wert="${themaId}" aria-pressed="true">${html(t.titel)}</button>` : '';
  const chips = extra + themen.map((x) => `<button type="button" class="chip" data-aktion="thema" data-wert="${x.id}" aria-pressed="${x.id === themaId}">${html(x.titel)}</button>`).join('');
  const formen = Object.values(FORMEN).map((f, i) => {
    const rek = lern.ich.rekorde[`${f.id}:${themaId}`];
    return kachel({ aktion: 'form', wert: f.id, symbol: f.symbol, titel: f.name, text: f.text + (rek && f.id !== 'duell' ? `<br>Rekord: <b>${rek}</b>` : ''), start: i === 0 });
  }).join('');
  zeige(`
    <h2>Was rechnen wir?</h2>
    <div class="chip-leiste">${chips}</div>
    <h2>Welches Spiel?</h2>
    <div class="kachel-raster">${formen}</div>
    ${eingabeChips()}`);
}

function starteForm(form, themaId, ausReihe = false) {
  stoppeLauf();
  const t = thema(themaId);
  lern.stand.fortschritt.letztesThema = ausReihe ? lern.stand.fortschritt.letztesThema : themaId;
  const zurueck = ausReihe ? () => zeigeReihe(themaId) : () => zeigeSpiele(themaId);
  kopf(`${FORMEN[form].name} · ${t.titel}`, zurueck);
  const quelle = erstelleQuelle(t, lern);
  wiederholen = () => starteForm(form, themaId, ausReihe);
  const beiEnde = (erg) => {
    lauf = null;
    if (form === 'duell') {
      const n = erg.namen[erg.sieger];
      ergebnis({ ...erg, sterne: null, punkte: `${erg.stand[0]} : ${erg.stand[1]}` }, `${n.symbol} ${n.name} gewinnt!`, 0, `
        <button type="button" class="knopf gross haupt" data-aktion="nochmal" data-start>↻ Revanche</button>
        <button type="button" class="knopf gross" data-aktion="spiele">Andere Spiele</button>`, true);
      return;
    }
    const rekord = lern.rekord(`${form}:${themaId}`, erg.punkte, start.difficulty);
    let neu = 0;
    if (ausReihe) {
      // Sterne für die Blitzrunde einer Reihe: 8 / 14 / 20 richtige (gemischt: 6 / 12 / 18)
      const grenzen = /^\d+$/.test(themaId) ? [8, 14, 20] : [6, 12, 18];
      const sterne = grenzen.filter((g) => erg.punkte >= g).length;
      erg.sterne = null;
      erg.blitzSterne = sterne;
      neu = lern.sterneFuer(themaId, 'blitz', sterne);
    }
    ergebnis(erg, form === 'regen' ? 'Der Regen hat gewonnen!' : 'Zeit ist um!', neu, `
      <button type="button" class="knopf gross haupt" data-aktion="nochmal" data-start>↻ Nochmal</button>
      <button type="button" class="knopf gross" data-aktion="${ausReihe ? 'reihe' : 'spiele'}" data-wert="${html(themaId)}">Fertig</button>`, false, rekord === 'neu');
  };
  const optionen = { quelle, verteiler, optik, beiEnde, sofort: sofortWerten() };
  if (form === 'blitzrunde') lauf = blitzrunde(buehne, optionen);
  else if (form === 'regen') lauf = regen(buehne, optionen);
  else if (form === 'stimmts') lauf = stimmts(buehne, optionen);
  else if (form === 'duell') lauf = duell(buehne, { ...optionen, spieler: [ich.gast ? null : ich, null] });
}

function ergebnis(erg, titel, neueSterne, knoepfe, ohneWerte = false, rekord = false) {
  verteiler.setze(null);
  const extra = erg.blitzSterne != null ? `<div class="sterne-gross">${sterneHtml(erg.blitzSterne)}</div>` : '';
  buehne.classList.remove('voll');
  buehne.innerHTML = `<div class="seite-inhalt" style="align-items:center">
      ${ohneWerte
        ? `<div class="ergebnis karte"><h1>${html(titel)}</h1><div class="grosse-zahl">${html(erg.punkte)}</div><div class="knopf-reihe">${knoepfe}</div></div>`
        : ergebnisHtml(erg, { titel, rekord, knoepfe })}
    </div>`;
  if (extra) buehne.querySelector('.ergebnis h1').insertAdjacentHTML('afterend', extra);
  if (neueSterne) buehne.querySelector('.ergebnis h1').insertAdjacentHTML('afterend', `<div class="neu-rekord">★ +${neueSterne} ${neueSterne === 1 ? 'Stern' : 'Sterne'}</div>`);
  $('sterne').textContent = lern.ich.sterne;
  verteiler.fokusAufStart();
}

// ============================================================
//  MEINE ERFOLGE: 1×1-Tafel (klein 10×10 oder groß 20×20)
// ============================================================
function zeigeTafel(groesse = 10) {
  kopf('Meine Erfolge', zeigeStart);
  const n = groesse;
  let zellen = '<span class="tafel-kopf">·</span>' + Array.from({ length: n }, (_, i) => `<span class="tafel-kopf">${i + 1}</span>`).join('');
  for (let a = 1; a <= n; a++) {
    zellen += `<span class="tafel-kopf">${a}</span>`;
    for (let b = 1; b <= n; b++) {
      const i = lern.info(`${a}x${b}`);
      const stufe = !i ? 'neu' : i.box >= 5 ? 'b5' : i.box >= SITZT ? 'b3' : i.box >= 1 ? 'b1' : 'b0';
      const klein = n > 10 && a <= 10 && b <= 10 ? ' klein-1x1' : '';
      zellen += `<span class="tafel-zelle ${stufe}${klein}" title="${a} · ${b} = ${a * b}">${a * b}</span>`;
    }
  }
  const sitzt = n > 10 ? lern.zaehleSitzt(20) - lern.zaehleSitzt(10) : lern.zaehleSitzt(10);
  const von = n > 10 ? 300 : 100;
  const schwach = lern.schwaechste(10, n).length;
  const logik = Object.entries(lern.ich.reihen).filter(([k]) => k.startsWith('logik-')).reduce((x, [, v]) => x + (v.uebung ?? 0), 0);
  zeige(`
    <div class="erfolge-zeile">
      <span class="karte erfolg"><b>★ ${lern.ich.sterne}</b>Sterne gesamt</span>
      <span class="karte erfolg"><b>${lern.zaehleSitzt(10)}/100</b>kleines 1×1</span>
      <span class="karte erfolg"><b>${lern.zaehleSitzt(20) - lern.zaehleSitzt(10)}/300</b>großes 1×1</span>
      <span class="karte erfolg"><b>★ ${logik}</b>Rätsel-Sterne</span>
    </div>
    <div class="chip-leiste">
      <button type="button" class="chip" data-aktion="tafel" data-wert="10" aria-pressed="${n === 10}">Kleines 1×1 (10 × 10)</button>
      <button type="button" class="chip" data-aktion="tafel" data-wert="20" aria-pressed="${n === 20}">Großes 1×1 (20 × 20)</button>
    </div>
    <p class="leise-text">Jedes Feld ist eine Aufgabe (Zeile · Spalte). Je grüner, desto sicherer sitzt sie. <b>${sitzt} von ${von}</b> sitzen schon.${n > 10 ? ' Das kleine 1×1 ist oben links blass dargestellt.' : ''}</p>
    <div class="tafel-rahmen karte"><div class="tafel${n > 10 ? ' gross' : ''}">${zellen}</div></div>
    <div class="legende">
      <span><i class="tafel-zelle neu"></i> noch nicht geübt</span>
      <span><i class="tafel-zelle b0"></i> zuletzt falsch</span>
      <span><i class="tafel-zelle b1"></i> wird besser</span>
      <span><i class="tafel-zelle b3"></i> sitzt</span>
      <span><i class="tafel-zelle b5"></i> sitzt richtig fest</span>
    </div>
    <div class="knopf-reihe">
      ${schwach ? `<button type="button" class="knopf gross haupt" data-aktion="schwach" data-wert="${n}" data-start>🎯 Die ${schwach} schwierigsten üben</button>` : '<p class="leise-text">Spiel ein paar Runden – dann zeigt die Tafel, was du schon kannst.</p>'}
    </div>`);
}

// ============================================================
//  LOGIK & RÄTSEL
// ============================================================
const RAETSEL = {
  haeuser: { symbol: '🏠', titel: 'Wer wohnt wo?', text: 'Hinweise lesen, kombinieren, Tabelle ausfüllen. Es gibt genau eine Lösung!' },
  luegen: { symbol: '🤥', titel: 'Wer lügt?', text: 'Einer flunkert. Probier jede Möglichkeit aus – wo gibt es einen Widerspruch?' },
  schluesse: { symbol: '🧠', titel: 'Logische Schlüsse', text: 'Ja, Nein – oder kann man es gar nicht wissen? Achtung, Fallen!' },
  mauern: { symbol: '🧱', titel: 'Zahlenmauern', text: 'Jeder Stein ist die Summe der zwei darunter. Manchmal muss man rückwärts rechnen.' },
  folgen: { symbol: '🔢', titel: 'Zahlenfolgen', text: 'Wie geht es weiter? Finde die Regel hinter den Zahlen.' },
};
const STUFEN = { 1: 'leicht', 2: 'mittel', 3: 'knifflig' };
const logikStufe = () => lern.ich.logikStufe ?? (start.difficulty <= 2 ? 1 : start.difficulty === 3 ? 2 : 3);

function zeigeLogik() {
  kopf('Logik & Rätsel', zeigeStart);
  const st = logikStufe();
  const kacheln = Object.entries(RAETSEL).map(([id, r], i) => kachel({
    aktion: 'raetsel', wert: id, symbol: r.symbol, titel: r.titel, text: r.text,
    ecke: sterneHtml(lern.ich.reihen[`logik-${id}-${st}`]?.uebung ?? 0), start: i === 0,
  })).join('');
  zeige(`
    <div class="chip-leiste" role="group" aria-label="Schwierigkeit">
      <span class="leise-text">Schwierigkeit:</span>
      ${Object.entries(STUFEN).map(([n, t]) => `<button type="button" class="chip" data-aktion="stufe" data-wert="${n}" aria-pressed="${Number(n) === st}">${'●'.repeat(Number(n))} ${t}</button>`).join('')}
    </div>
    <div class="kachel-raster">${kacheln}</div>`);
}

function starteRaetsel(art) {
  stoppeLauf();
  const st = logikStufe();
  const id = `logik-${art}-${st}`;
  const r = RAETSEL[art];
  if (art === 'folgen') {
    const liste = [];
    while (liste.length < 8) { const f = zahlenfolge(st); if (!liste.some((x) => x.id === f.id)) liste.push(f); }
    starteUebung(id, null, liste, `${r.titel} (${STUFEN[st]})`);
    return;
  }
  kopf(`${r.titel} · ${STUFEN[st]}`, zeigeLogik);
  wiederholen = () => starteRaetsel(art);
  const beiEnde = (erg) => {
    lauf = null;
    const neu = lern.sterneFuer(id, 'uebung', erg.sterne);
    const titel = erg.sterne === 3 ? 'Super gedacht!' : erg.sterne === 2 ? 'Gut gemacht!' : 'Geschafft!';
    ergebnis({ ...erg, form: 'logik' }, titel, neu, `
      <button type="button" class="knopf gross haupt" data-aktion="nochmal" data-start>↻ Neues Rätsel</button>
      <button type="button" class="knopf gross" data-aktion="logik">Fertig</button>`);
  };
  const start_ = { haeuser: starteHaeuser, luegen: starteLuegen, schluesse: starteSchluesse, mauern: starteMauern }[art];
  lauf = start_(buehne, { stufe: st, optik, verteiler, beiEnde });
}

// ============================================================
//  HAUS-KNOPF und WEITERSPIELEN
// ============================================================
// Nur eine angefangene Übung wird gemerkt. Tempo-Spiele dauern höchstens
// eine Minute – da lohnt sich kein „Weiterspielen?“.
function speichern() {
  lern.speichern();
  const z = lauf?.zustand?.();
  if (z && laufInfo?.art === 'uebung' && z.index < z.liste.length) {
    speichereZwischenstand(GAME, { ...laufInfo, zustand: z }, ich.id);
  }
}

const zurSammlung = richteHausknopfEin($('haus'), { speichern, vorVerlassen: () => stoppeLauf(true) });

function weiterFrage(z) {
  const d = z.daten;
  const titel = d.titel ?? thema(d.id).titel;
  $('ebene').hidden = false;
  $('ebene').innerHTML = `<div class="karte">
      <h1>Weiterüben?</h1>
      <p>${html(titel)} – Aufgabe ${d.zustand.index + 1} von ${d.zustand.liste.length}</p>
      <p class="leise-text">Gemerkt ${wannGespeichert(z.gespeichert)}.</p>
      <div class="knopf-reihe">
        <button type="button" class="knopf gross" id="neu">Neu anfangen</button>
        <button type="button" class="knopf gross haupt" id="weiter" data-start>▶ Weiterüben</button>
      </div></div>`;
  const schliessen = () => { $('ebene').hidden = true; $('ebene').innerHTML = ''; };
  $('neu').addEventListener('click', () => { schliessen(); loescheZwischenstand(GAME); });
  $('weiter').addEventListener('click', () => { schliessen(); starteUebung(d.id, d.zustand, null, d.titel); });
  verteiler.fokusAufStart();
}

// ============================================================
//  LOS
// ============================================================
setzeOptik(optik);
setzeTon(tonAn);
zeigeStart();
const offen = ladeZwischenstand(GAME);
if (offen && offen.player === ich.id && offen.daten?.art === 'uebung') weiterFrage(offen);
else if (offen) loescheZwischenstand(GAME);

// Für Tests in der Konsole
window.__mathe = { lern, speichern: () => speichereSpielstand(GAME, lern.stand) };
