// ============================================================
//  BRAINJOGGING – Lernmodul
//
//  Start:  ?game=brainjogging&player=<profil>&ansicht=kacheln|liste|dos
//          ansicht → Start-Optik: Kacheln = Comic, Liste = Edel, DOS = DOS
//
//  Bildschirme:
//    Start          → Tagestraining · Kopf-Check · Fortschritt · 5 Bereiche
//    Tagestraining  → 4 kurze Spiele aus verschiedenen Bereichen → Stempel
//    Kopf-Check     → 3 feste Tests, 1× pro Tag gewertet
//    Bereich        → Spiele → Anleitung mit Stufe 1–10 → Spiel → Ergebnis
//
//  Die Spiele liegen in spiele/, ihr Format steht in kontext.js.
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert } from '../../js/storage.js';
import { profil } from '../../js/profile.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import { richteVollbildEin } from '../../js/vollbild.js';
import { $, html, mischen, zufall, sterneHtml, erstelleVerteiler, countdown } from '../../js/lernspiele/werkzeuge.js';
import { spiele as klang, klangAn } from '../../js/lernspiele/klang.js';
import { BEREICHE, SPIELE } from './spiele/index.js';
import { erstelleKontext } from './kontext.js';
import { erstelleStand, heute, GAME, MAX_STUFE } from './stand.js';

const start = leseStartParameter();
const ich = profil(start.player);
const stand = erstelleStand(ich.id, ich.name);
const verteiler = erstelleVerteiler();
const buehne = $('buehne');
const bereich = (id) => BEREICHE.find((b) => b.id === id);

// ---------- Optik, Ton, Vollbild ----------
let optik = 'comic';
function setzeOptik(neu) {
  optik = neu;
  document.body.className = `optik-${optik}`;
  document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === optik)));
}
document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => setzeOptik(b.dataset.optik)));
setzeOptik({ kacheln: 'comic', liste: 'edel', dos: 'dos' }[start.ansicht] ?? 'comic');

let tonAn = stand.stand.fortschritt.ton !== false;
function setzeTon(an) {
  tonAn = an;
  klangAn(an);
  $('klang').setAttribute('aria-pressed', String(an));
  $('klang').classList.toggle('stumm', !an);
  stand.stand.fortschritt.ton = an;
}
setzeTon(tonAn);
$('klang').addEventListener('click', () => { setzeTon(!tonAn); stand.speichern(); });
richteVollbildEin($('vollbild'));

// ---------- Gerüst ----------
let lauf = null;       // { k, id, stufe, weg } – das laufende Spiel
let zurueckZu = null;

function kopf(titel, zurueck = null) {
  $('titel').textContent = titel;
  $('zurueck').hidden = !zurueck;
  zurueckZu = zurueck;
  $('sterne').textContent = stand.ich.sterne;
  verteiler.beiZurueck(() => (zurueckZu ? zurueckZu() : zurSammlung()));
}
$('zurueck').addEventListener('click', () => zurueckZu?.());

function stoppe() {
  lauf?.k.stopp();
  lauf = null;
}

function zeige(inhalt) {
  stoppe();
  buehne.innerHTML = `<div class="seite-inhalt bj-seite">${inhalt}</div>`;
  buehne.scrollTop = 0;
  verteiler.fokusAufStart();
}

const kachel = ({ aktion, wert = '', symbol, titel, text = '', ecke = '', klasse = '', start: s = false }) => `
  <button type="button" class="kachel ${klasse}" data-aktion="${aktion}" data-wert="${html(wert)}" ${s ? 'data-start' : ''}>
    ${ecke ? `<span class="ecke">${ecke}</span>` : ''}<span class="gross-symbol">${symbol}</span><b>${html(titel)}</b>${text ? `<small>${text}</small>` : ''}
  </button>`;
const knopf = (aktion, text, { wert = '', haupt = false } = {}) => `<button type="button" class="knopf gross ${haupt ? 'haupt' : ''}" data-aktion="${aktion}" data-wert="${html(wert)}" ${haupt ? 'data-start' : ''}>${text}</button>`;

const AKTIONEN = {
  start: zeigeStart,
  tag: zeigeTag,
  tagSpiel: (id) => zeigeInfo(id, TAG),
  check: zeigeCheck,
  checkLos: () => { checkTeile = []; checkWeiter(); },
  checkWeiter: () => checkWeiter(),
  fortschritt: zeigeFortschritt,
  bereich: zeigeBereich,
  info: (id) => zeigeInfo(id, FREI),
  los: () => infoZu && starteSpiel(infoZu.id, infoZu.weg),
  stufe: aendereStufe,
};
buehne.addEventListener('click', (e) => {
  const b = e.target.closest('[data-aktion]');
  if (b) AKTIONEN[b.dataset.aktion]?.(b.dataset.wert);
});

// ============================================================
//  START
// ============================================================
function zeigeStart() {
  kopf('Brainjogging');
  const tag = holeTag();
  const check = stand.checkHeute();
  zeige(`
    <p class="leise-text gruss">Hallo ${html(ich.gast ? '' : ich.name)} ${html(ich.symbol)} – Zeit für ein bisschen Kopf-Training!</p>
    <div class="start-oben">
      ${kachel({ aktion: 'tag', symbol: tag.stempel ? '🏅' : '📅', titel: 'Tagestraining', klasse: 'gross-kachel', start: true,
    text: tag.stempel ? 'Für heute geschafft! Morgen gibt es neue Spiele.' : `4 kurze Spiele, jeden Tag andere.<br>Heute geschafft: <b>${tag.fertig.length} von ${tag.plan.length}</b>` })}
      ${kachel({ aktion: 'check', symbol: check ? tierFuer(check.wert).bild : '🩺', titel: 'Kopf-Check', text: check ? `Heute: <b>${check.wert} Punkte</b>` : '3 kurze Tests: Welches Tier bist du heute?' })}
      ${kachel({ aktion: 'fortschritt', symbol: '📈', titel: 'Mein Fortschritt', text: `${stand.ich.stempel} Stempel gesammelt` })}
    </div>
    <h2>Frei spielen</h2>
    <div class="bereiche">${BEREICHE.map((b) => kachel({ aktion: 'bereich', wert: b.id, symbol: b.symbol, titel: b.name, text: `${b.spiele.length} Spiele`, klasse: `b-${b.id}` })).join('')}</div>`);
}

function zeigeBereich(id) {
  const b = bereich(id);
  kopf(b.name, zeigeStart);
  zeige(`<div class="kachel-raster">${b.spiele.map((s, i) => {
    const info = stand.spiel(s.id);
    return kachel({ aktion: 'info', wert: s.id, symbol: s.symbol, titel: s.name, klasse: `b-${id}`, start: i === 0,
      text: `${html(s.text)}<br><b>Stufe ${info.stufe}</b>`, ecke: info.n ? sterneHtml(info.sterne[info.stufe] ?? info.sterne[info.stufe - 1] ?? 0) : '' });
  }).join('')}</div>`);
}

// ============================================================
//  ANLEITUNG vor dem Spiel (mit Stufe)
//  „weg“ sagt, woher man kommt und wie es danach weitergeht.
// ============================================================
let infoZu = null;

const FREI = { zurueck: (id) => zeigeBereich(SPIELE[id].bereich) };
const TAG = { tag: true, zurueck: () => zeigeTag() };

function zeigeInfo(id, weg) {
  infoZu = { id, weg };
  const s = SPIELE[id];
  kopf(s.name, () => weg.zurueck(id));
  zeige(`<div class="karte info">
      <div class="info-symbol">${s.symbol}</div>
      <p class="info-text">${s.anleitung}</p>
      <p class="leise-text">Trainiert: ${html(s.trainiert)}</p>
      <div class="stufen-wahl"><button type="button" class="knopf" data-aktion="stufe" data-wert="-1" aria-label="Leichter">−</button>
        <span id="stufe"></span><button type="button" class="knopf" data-aktion="stufe" data-wert="1" aria-label="Schwerer">+</button></div>
      <div class="knopf-reihe">${knopf('los', '▶ Los!', { haupt: true })}</div>
    </div>`);
  zeigeStufe();
}
function zeigeStufe() {
  const { stufe, sterne } = stand.spiel(infoZu.id);
  $('stufe').innerHTML = `Stufe <b>${stufe}</b> von ${MAX_STUFE}<small>${sterneHtml(sterne[stufe] ?? 0)}</small>`;
  buehne.querySelector('[data-aktion="stufe"][data-wert="-1"]').disabled = stufe <= 1;
  buehne.querySelector('[data-aktion="stufe"][data-wert="1"]').disabled = stufe >= MAX_STUFE;
}
function aendereStufe(um) {
  stand.setzeStufe(infoZu.id, stand.spiel(infoZu.id).stufe + Number(um));
  zeigeStufe();
}

// ============================================================
//  SPIELEN und ERGEBNIS
// ============================================================
function starteSpiel(id, weg, { stufe = stand.spiel(id).stufe, fortsetzen = null, check = false, beiEnde = null } = {}) {
  stoppe();
  loescheZwischenstand(GAME);
  const s = SPIELE[id];
  kopf(check ? 'Kopf-Check' : `${s.name} · Stufe ${stufe}`, () => { loescheZwischenstand(GAME); if (check) zeigeCheck(); else zeigeInfo(id, weg); });
  buehne.scrollTop = 0;
  const k = erstelleKontext(buehne, {
    stufe, verteiler, check, fortsetzen, optik: () => optik,
    beiEnde: (erg) => { lauf = null; loescheZwischenstand(GAME); (beiEnde ?? ((e) => zeigeErgebnis(id, stufe, weg, e)))(erg); },
  });
  lauf = { k, id, stufe, tag: !!weg?.tag };
  s.starte(k);
}

const LOB = ['Dranbleiben!', 'Gut gemacht!', 'Stark!', 'Spitze!'];

function zeigeErgebnis(id, stufe, weg, erg) {
  const r = stand.runde(id, stufe, erg.quote);
  const stempel = weg.tag && stand.tagFertig(id);
  klang(r.sterne >= 2 || stempel ? 'sieg' : 'ende', optik);
  infoZu = { id, weg };
  kopf(SPIELE[id].name, () => weg.zurueck(id));
  const stufenText = r.wechsel > 0 ? `<div class="neu-rekord">⬆️ Weiter mit Stufe ${stufe + 1}!</div>`
    : r.wechsel < 0 ? `<p class="leise-text">Als Nächstes üben wir mit Stufe ${stufe - 1}.</p>` : '';
  const offen = weg.tag ? holeTag().plan.find((x) => !holeTag().fertig.includes(x)) : null;
  const knoepfe = weg.tag
    ? (offen ? knopf('tagSpiel', '▶ Nächstes Spiel', { wert: offen, haupt: true }) : knopf('tag', 'Fertig', { haupt: true })) + knopf('los', '↻ Nochmal')
    : knopf('los', r.wechsel > 0 ? '▶ Nächste Stufe' : '↻ Nochmal', { haupt: true }) + knopf('bereich', 'Andere Spiele', { wert: SPIELE[id].bereich });
  zeige(`<div class="ergebnis karte">
      <h1>${stempel ? '🏅 Tagesstempel!' : LOB[r.sterne]}</h1>
      <div class="sterne-gross">${sterneHtml(r.sterne)}</div>
      ${r.neu ? `<div class="leise-text">★ +${r.neu} ${r.neu === 1 ? 'Stern' : 'Sterne'}</div>` : ''}
      <div class="werte">${(erg.werte ?? []).map(([w, t]) => `<span><b>${html(w)}</b>${html(t)}</span>`).join('')}</div>
      ${erg.text ? `<p class="hilfe-text">${erg.text}</p>` : ''}${stufenText}
      <div class="knopf-reihe">${knoepfe}</div>
    </div>`);
}

// ============================================================
//  TAGESTRAINING – 4 kurze Spiele, jeden Tag eine andere Mischung
// ============================================================
function planeTag() {
  // Was gestern dran war, kommt heute möglichst nicht wieder
  const letzter = stand.ich.tage[Object.keys(stand.ich.tage).sort().at(-1)]?.plan ?? [];
  const eins = (id) => {
    const kurz = bereich(id).spiele.filter((s) => s.kurz);
    const neu = kurz.filter((s) => !letzter.includes(s.id));
    return zufall(neu.length ? neu : kurz).id;
  };
  return [...mischen(['merken', 'konzentration', 'tempo']), Math.random() < 0.25 ? 'knobeln' : 'raten'].map(eins);
}
function holeTag() { return stand.tag(planeTag); }

function zeigeTag() {
  const tag = holeTag();
  kopf('Tagestraining', zeigeStart);
  const naechstes = tag.plan.find((x) => !tag.fertig.includes(x));
  zeige(`
    <p class="leise-text">${tag.stempel ? '🏅 Super, der Stempel für heute ist gesammelt! Du kannst alles noch einmal spielen.' : 'Schaffe alle vier Spiele, dann bekommst du den Stempel für heute. Es kommt nur aufs Mitmachen an.'}</p>
    <div class="kachel-raster vier">${tag.plan.map((id, i) => {
    const s = SPIELE[id], fertig = tag.fertig.includes(id);
    return kachel({ aktion: 'tagSpiel', wert: id, symbol: s.symbol, titel: s.name, klasse: `b-${s.bereich} ${id === naechstes ? 'empfohlen' : ''} ${fertig ? 'fertig' : ''}`, start: id === naechstes,
      text: `${i + 1}. ${html(bereich(s.bereich).name)}`, ecke: fertig ? '✅' : '' });
  }).join('')}</div>
    <div class="knopf-reihe">${naechstes ? knopf('tagSpiel', tag.fertig.length ? '▶ Weiter' : '▶ Los geht’s', { wert: naechstes }) : knopf('start', 'Fertig')}</div>`);
}

// ============================================================
//  KOPF-CHECK – immer die gleichen 3 Tests, damit man sich mit sich
//  selbst vergleichen kann. Ein Spaß-Wert, kein Intelligenztest.
// ============================================================
const CHECK_TESTS = [['farbwoerter', 1], ['blitzzahlen', 4], ['zahlenjagd', 5]];
const TIERE = [
  { ab: 0, bild: '🐨', name: 'gemütlicher Koala' }, { ab: 25, bild: '🐢', name: 'schlaue Schildkröte' },
  { ab: 40, bild: '🐿️', name: 'flinkes Eichhörnchen' }, { ab: 55, bild: '🦊', name: 'pfiffiger Fuchs' },
  { ab: 70, bild: '🐬', name: 'blitzgescheiter Delfin' }, { ab: 85, bild: '🦉', name: 'weise Eule' },
];
const tierFuer = (wert) => TIERE.findLast((t) => wert >= t.ab);
let checkTeile = [];

function zeigeCheck() {
  const heuteWert = stand.checkHeute();
  kopf('Kopf-Check', zeigeStart);
  zeige(`<div class="karte info">
      <div class="info-symbol">${heuteWert ? tierFuer(heuteWert.wert).bild : '🩺'}</div>
      ${heuteWert ? `<p class="info-text">Heute bist du ein <b>${tierFuer(heuteWert.wert).name}</b> mit <b>${heuteWert.wert} Punkten</b>. Du kannst weiter üben, gewertet wird morgen wieder.</p>`
    : '<p class="info-text">Drei kurze Tests, zusammen etwa 3 Minuten. Am Ende siehst du, welches Tier heute in deinem Kopf wohnt. Der erste Check am Tag zählt.</p>'}
      <ol class="check-liste">${CHECK_TESTS.map(([id]) => `<li>${SPIELE[id].symbol} ${html(SPIELE[id].name)}</li>`).join('')}</ol>
      <p class="leise-text">Nur zum Spaß: Vergleiche dich mit dir selbst, nicht mit anderen.</p>
      <div class="knopf-reihe">${knopf('checkLos', '▶ Los!', { haupt: true })}</div></div>`);
}

function checkWeiter() {
  const nr = checkTeile.length;
  if (nr >= CHECK_TESTS.length) { checkErgebnis(); return; }
  const [id, stufe] = CHECK_TESTS[nr];
  const s = SPIELE[id];
  kopf('Kopf-Check', zeigeCheck);
  zeige(`<div class="karte info"><p class="leise-text">Test ${nr + 1} von ${CHECK_TESTS.length}</p><div class="info-symbol">${s.symbol}</div>
      <h1>${html(s.name)}</h1><p class="info-text">${CHECK_TEXT[id]}</p><div class="knopf-reihe"><button type="button" class="knopf gross haupt" id="bereit" data-start>▶ Bereit</button></div></div>`);
  $('bereit').addEventListener('click', async () => {
    const karte = buehne.querySelector('.info');
    $('bereit').disabled = true;
    await countdown(buehne, () => klang('tick', optik));
    if (!karte.isConnected) return; // inzwischen zurückgegangen
    starteSpiel(id, null, { stufe, check: true, beiEnde: (erg) => { checkTeile.push(erg.mass ?? 0); klang('ende', optik); checkWeiter(); } });
  }, { once: true });
}
const CHECK_TEXT = {
  farbwoerter: 'Tippe 30 Sekunden lang die <b>Farbe</b> der Schrift an, nicht das Wort.',
  blitzzahlen: 'Merke dir, wo die Zahlen stehen. Tippe sie dann von klein nach groß an.',
  zahlenjagd: 'Tippe die Zahlen von 1 bis 25 der Reihe nach an, so schnell du kannst.',
};

function checkErgebnis() {
  const wert = Math.round(checkTeile.reduce((a, b) => a + b, 0) / checkTeile.length);
  const vorher = stand.ich.checks.filter((c) => c.datum !== heute()).at(-1);
  const gezaehlt = stand.check(wert);
  const t = tierFuer(wert);
  klang('sieg', optik);
  kopf('Kopf-Check', zeigeStart);
  zeige(`<div class="ergebnis karte"><h1>${wert} von 100 Punkten</h1><div class="info-symbol">${t.bild}</div>
      <p class="info-text">Heute wohnt in deinem Kopf: <b>${t.name}</b>!</p>
      <div class="werte">${CHECK_TESTS.map(([id], i) => `<span><b>${checkTeile[i]}</b>${html(SPIELE[id].name)}</span>`).join('')}</div>
      <p class="leise-text">${!gezaehlt ? 'Das war eine Übungsrunde. Gewertet ist der erste Check von heute.' : vorher ? (wert > vorher.wert ? `Besser als beim letzten Mal (${vorher.wert})!` : `Beim letzten Mal waren es ${vorher.wert}. Jeder Tag ist anders.`) : 'Dein erster Check! Morgen kannst du dich damit vergleichen.'}</p>
      <div class="knopf-reihe">${knopf('start', 'Fertig', { haupt: true })}</div></div>`);
}

// ============================================================
//  MEIN FORTSCHRITT – Stempelkarte, Bereiche, letzte Kopf-Checks
// ============================================================
function zeigeFortschritt() {
  kopf('Mein Fortschritt', zeigeStart);
  const jetzt = new Date();
  const tage = new Date(jetzt.getFullYear(), jetzt.getMonth() + 1, 0).getDate();
  const versatz = (new Date(jetzt.getFullYear(), jetzt.getMonth(), 1).getDay() + 6) % 7; // Woche beginnt am Montag
  const kalender = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((t) => `<small>${t}</small>`).join('')
    + '<span></span>'.repeat(versatz)
    + Array.from({ length: tage }, (_, i) => {
      const d = heute(new Date(jetzt.getFullYear(), jetzt.getMonth(), i + 1));
      return `<span class="tag ${d === heute() ? 'heute' : ''}">${stand.ich.tage[d]?.stempel ? '🏅' : i + 1}</span>`;
    }).join('');
  const stufen = BEREICHE.map((b) => {
    const gespielt = b.spiele.filter((s) => stand.ich.spiele[s.id]?.n);
    const mittel = gespielt.length ? gespielt.reduce((a, s) => a + stand.spiel(s.id).stufe, 0) / gespielt.length : 0;
    return `<li><span>${b.symbol} ${html(b.name)}</span><b>${mittel ? `Stufe ${mittel.toFixed(1).replace('.', ',').replace(',0', '')}` : 'noch nicht gespielt'}</b><small>${gespielt.length} von ${b.spiele.length} Spielen ausprobiert</small></li>`;
  }).join('');
  const checks = stand.ich.checks.slice(-6).reverse().map((c) => `<li><span>${tierFuer(c.wert).bild} ${c.datum.split('-').reverse().slice(0, 2).join('.')}.</span><b>${c.wert} Punkte</b></li>`).join('');
  zeige(`<div class="fortschritt">
      <section class="karte"><h2>${jetzt.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</h2><div class="kalender">${kalender}</div><p class="leise-text">${stand.ich.stempel} Stempel insgesamt</p></section>
      <section class="karte"><h2>Meine Bereiche</h2><ul class="werte-liste">${stufen}</ul></section>
      <section class="karte"><h2>Kopf-Checks</h2>${checks ? `<ul class="werte-liste">${checks}</ul>` : '<p class="leise-text">Noch kein Check gemacht.</p>'}</section>
      <section class="karte"><h2>Was bringt das?</h2><p class="leise-text">Durch Üben wirst du in genau diesen Spielen und in ähnlichen Aufgaben besser. Allgemein klüger macht Brainjogging nach heutigem Wissen kaum. Es soll vor allem Spaß machen, genau wie Lesen, Toben und Brettspiele.</p></section>
    </div>`);
}

// ============================================================
//  HAUS-KNOPF und WEITERSPIELEN
//  Gemerkt werden nur Knobelspiele ohne Zeit (Sudoku, Lichter …).
// ============================================================
function speichern() {
  stand.speichern();
  const daten = lauf?.k.zustand?.();
  if (daten) speichereZwischenstand(GAME, { id: lauf.id, stufe: lauf.stufe, tag: lauf.tag, zustand: daten }, ich.id);
}
const zurSammlung = richteHausknopfEin($('haus'), { speichern, vorVerlassen: stoppe });

function weiterFrage(z) {
  const { id, stufe, tag, zustand } = z.daten;
  $('ebene').hidden = false;
  $('ebene').innerHTML = `<div class="karte"><h1>Weiterspielen?</h1><p>${html(SPIELE[id].name)}, Stufe ${stufe}</p>
      <p class="leise-text">Gemerkt ${wannGespeichert(z.gespeichert)}.</p>
      <div class="knopf-reihe"><button type="button" class="knopf gross" id="neu">Nein, zum Menü</button><button type="button" class="knopf gross haupt" id="weiter" data-start>▶ Weiterspielen</button></div></div>`;
  const zu = () => { $('ebene').hidden = true; $('ebene').innerHTML = ''; };
  $('neu').addEventListener('click', () => { zu(); loescheZwischenstand(GAME); });
  $('weiter').addEventListener('click', () => {
    zu();
    const heutig = tag && holeTag().plan.includes(id);
    starteSpiel(id, heutig ? TAG : FREI, { stufe, fortsetzen: zustand });
  });
  verteiler.fokusAufStart();
}

zeigeStart();
const z = ladeZwischenstand(GAME);
if (z && z.player === ich.id && SPIELE[z.daten.id]) weiterFrage(z);
