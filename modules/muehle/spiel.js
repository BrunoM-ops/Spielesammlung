// ============================================================
//  MÜHLE – Ablauf, Bedienung und Anzeige
//
//  Gemeinsames Format (wie alle Module):
//   Start:  ?game=muehle&mode=solo|zuzweit&difficulty=1-5&lang=de&player=<profil>&ansicht=kacheln|liste|dos
//           ansicht bestimmt die Start-Optik: Kacheln → Comic, Liste → Holz, DOS → DOS
//   Speicher: spielesammlung.v1.muehle
//     sterne                       alle gesammelten Sterne
//     fortschritt.spieler[<id>]    { siege, niederlagen, remis, sterne } pro Profil
//     fortschritt.einstellungen    zuletzt gewählte Einstellungen
//   Zwischenstand: spielesammlung.v1._laufend.muehle (laufende Partie, siehe storage.js)
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeSpielstand, speichereSpielstand, ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert } from '../../js/storage.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import { erstelleSteuerung } from '../../js/input.js';
import { alleProfile, profil, GAST } from '../../js/profile.js';
import * as R from './regeln.js';
import { OPTIKEN, optikFuerAnsicht, pos, steinSvg } from './optiken.js';
import { spiele, klangAn } from './klang.js';

const start = leseStartParameter();
const GAME_ID = 'muehle';
const STUFEN = { 1: 'Leicht', 2: 'Mittel', 3: 'Schwer' };
const COMPUTER = { id: 'computer', name: 'Computer', symbol: '🤖', farbe: '#5b6577' };

const $ = (id) => document.getElementById(id);
const html = (t) => String(t).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));

// ---------- Einstellungen (werden gespeichert) ----------
const stand = ladeSpielstand(GAME_ID);
stand.fortschritt.spieler ??= {};
const einst = {
  gegner: start.mode === 'zuzweit' ? 'mensch' : 'computer',
  stufe: start.difficulty >= 4 ? 3 : start.difficulty >= 2 ? 2 : 1,
  hilfeZuege: true,
  hilfeWarnung: true,
  klang: true,
  farbwahl: 'haende', // 'haende' | 'abwechselnd'
  ...(stand.fortschritt.einstellungen ?? {}),
};
let spielerA = profil(start.player);          // wer am Gerät gestartet hat
let spielerB = GAST;                           // Mitspieler (zu zweit)
let naechsteFarbeA = stand.fortschritt.naechsteFarbeA ?? R.HELL;

function speichereEinst() {
  stand.fortschritt.einstellungen = { ...einst };
  stand.fortschritt.naechsteFarbeA = naechsteFarbeA;
  speichereSpielstand(GAME_ID, stand);
}

// ---------- Spielzustand ----------
let optik = optikFuerAnsicht(start.ansicht);
let s = R.neuesSpiel();
let spieler = { 1: COMPUTER, 2: COMPUTER };   // wer spielt welche Farbe
let computerFarbe = 0;                         // 0 = kein Computer
let verlauf = [];          // [{ s, wer }] Zustand vor jedem Zug
let auswahl = -1;          // ausgewählter eigener Stein (Ziehen)
let wartetSchlag = null;   // { von, nach } – Mühle geschlossen, Stein wählen
let letzterZug = null;
let rueckgaben = 0;
let laeuft = false;
let denkt = false;
let zugMarke = 0;          // macht laufende Computer-Züge ungültig (z. B. nach Zurücknehmen)
let cursor = -1;           // Tastatur/Gamepad-Auswahl
let neuGesetzt = -1;

const istComputer = (f) => f === computerFarbe;
const anDerReihe = () => !s.ende && laeuft && !denkt && !istComputer(s.amZug);

// ============================================================
//  ANZEIGE
// ============================================================

function setzeOptik(neu) {
  optik = neu;
  document.body.className = `optik-${optik}`;
  document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === optik)));
  $('brett-ebene').innerHTML = OPTIKEN[optik].brett();
  zeichne();
  if (!$('ebene').hidden) ebeneNeu?.();
}

/** Brett, wie es gerade aussieht (bei offener Mühle schon mit dem neuen Stein). */
function anzeigeBrett() {
  if (!wartetSchlag) return s.brett;
  const b = s.brett.slice();
  if (wartetSchlag.von >= 0) b[wartetSchlag.von] = 0;
  b[wartetSchlag.nach] = s.amZug;
  return b;
}

function ziele() {
  if (auswahl < 0) return [];
  return R.einfacheZuege(s).filter((z) => z.von === auswahl).map((z) => z.nach);
}

function schlagZiele() {
  return wartetSchlag ? R.schlagbar(anzeigeBrett(), R.gegner(s.amZug)) : [];
}

function zeichne() {
  const o = OPTIKEN[optik];
  const b = anzeigeBrett();
  const f = s.amZug;
  const mensch = anDerReihe();
  const hilfe = einst.hilfeZuege && mensch;
  const zielListe = ziele();
  const schlagListe = schlagZiele();
  const ph = R.phase(s);
  const beweglich = hilfe && !wartetSchlag && ph !== 'setzen' && auswahl < 0
    ? new Set(R.einfacheZuege(s).map((z) => z.von)) : new Set();
  const chancen = hilfe && !wartetSchlag && (ph === 'setzen' || auswahl >= 0)
    ? new Set(R.einfacheZuege(s).filter((z) => (ph === 'setzen' || z.von === auswahl) && R.bildetMuehle(s, z.von, z.nach)).map((z) => z.nach))
    : new Set();
  const warnungen = einst.hilfeWarnung && mensch && !wartetSchlag ? new Set(R.muehlenChancen(s, R.gegner(f))) : new Set();
  const muehle = wartetSchlag ? new Set(R.MUEHLEN.filter((m) => m.includes(wartetSchlag.nach) && m.every((p) => b[p] === f)).flat()) : new Set();

  let teile = '';
  for (let p = 0; p < 24; p++) {
    const [x, y] = pos(p);
    const klassen = ['punkt'];
    let inhalt = '';
    if (b[p]) {
      klassen.push('stein');
      if (p === auswahl) klassen.push('ausgewaehlt');
      if (beweglich.has(p)) klassen.push('waehlbar');
      if (schlagListe.includes(p)) klassen.push('schlagbar');
      if (muehle.has(p)) klassen.push('in-muehle');
      if (p === neuGesetzt) klassen.push('neu');
      if (letzterZug && (p === letzterZug.nach) && !wartetSchlag) klassen.push('zuletzt');
      inhalt = `<g class="koerper">${o.stein(b[p])}</g>`;
    } else if (hilfe && (zielListe.includes(p))) {
      klassen.push('geist');
      inhalt = `<g class="koerper">${optik === 'dos' ? o.stein(f, true) : o.stein(f)}</g>`;
    }
    if (chancen.has(p)) klassen.push('chance');
    if (warnungen.has(p)) klassen.push('warnung');
    if (letzterZug && p === letzterZug.von && !b[p]) klassen.push('war-hier');
    if (p === cursor) klassen.push('cursor');
    if (ziehen?.aktiv && p === ziehen.von) klassen.push('gezogen');
    teile += `<g class="${klassen.join(' ')}" data-p="${p}" transform="translate(${x} ${y})">
      <circle class="ring" r="58"/>${inhalt}
      ${warnungen.has(p) ? '<g class="warn-zeichen"><circle r="20" cx="38" cy="-38"/><text x="38" y="-30" text-anchor="middle">!</text></g>' : ''}
      <circle class="treffer" r="58"/></g>`;
  }
  $('figuren').innerHTML = teile;
  neuGesetzt = -1;
  zeichneSeiten();
  zeichneStatus();
}

function zeichneSeiten() {
  for (const f of [1, 2]) {
    const p = spieler[f];
    const hand = s.hand[f];
    const name = p === COMPUTER ? `Computer · ${STUFEN[einst.stufe]}` : p.name;
    $(`seite-${f}`).className = `seite${s.amZug === f && laeuft && !s.ende ? ' dran' : ''}`;
    // Wie am echten Tisch: Spieler, daneben die noch zu setzenden Steine
    // und die geschlagenen Steine des Gegners
    const beute = R.STEINE_PRO_SPIELER - s.hand[R.gegner(f)] - R.anzahl(s, R.gegner(f));
    $(`seite-${f}`).innerHTML = `
      <div class="wer" title="${html(OPTIKEN[optik].farbnamen[f])}">
        <span class="avatar" style="--farbe:${html(p.farbe)}">${html(p.symbol)}</span>
        ${steinSvg(optik, f, 'abzeichen')}
      </div>
      <span class="name">${html(name)}</span>
      <span class="dran-hinweis">${optik === 'dos' ? '&gt; AM ZUG &lt;' : 'ist dran'}</span>
      <div class="vorrat" title="Noch ${hand} Steine zu setzen" aria-label="Noch ${hand} Steine zu setzen">${Array.from({ length: hand }, () => steinSvg(optik, f, 'klein')).join('')}</div>
      <div class="beute" title="${beute} Steine geschlagen" aria-label="${beute} Steine geschlagen">${Array.from({ length: beute }, () => steinSvg(optik, R.gegner(f), 'klein')).join('')}</div>`;
  }
}

function zeichneStatus() {
  const f = s.amZug;
  const wer = spieler[f] === COMPUTER ? 'Der Computer' : spieler[f].name;
  let text = '';
  if (!laeuft) text = 'Mühle';
  else if (s.ende) text = s.ende.sieger ? `${spieler[s.ende.sieger] === COMPUTER ? 'Der Computer' : spieler[s.ende.sieger].name} gewinnt!` : 'Unentschieden!';
  else if (denkt || istComputer(f)) text = wartetSchlag ? 'Mühle! Der Computer nimmt einen Stein …' : 'Der Computer überlegt …';
  else if (wartetSchlag) text = `Mühle! ${wer}, nimm einen Stein weg.`;
  else {
    const ph = R.phase(s);
    text = ph === 'setzen' ? `${wer}: Setze einen Stein.`
      : auswahl >= 0 ? `${wer}: Wohin soll der Stein?`
        : ph === 'springen' ? `${wer}: Nur noch 3 Steine – du darfst springen!`
          : `${wer}: Wähle einen Stein zum Ziehen.`;
  }
  if (optik === 'dos') text = text.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss').replace(/…/g, '...');
  $('status').textContent = text;

  const gegenComputer = computerFarbe !== 0;
  $('sterne-anzeige').hidden = !gegenComputer || !laeuft;
  const moeglich = Math.max(1, 3 - rueckgaben);
  $('sterne-anzeige').innerHTML = '★'.repeat(moeglich) + `<span class="leer">${'★'.repeat(3 - moeglich)}</span>`;
  const kannZurueck = !!wartetSchlag || (computerFarbe ? verlauf.some((v) => !istComputer(v.wer)) : verlauf.length > 0);
  $('zuruecknehmen').disabled = !laeuft || !!s.ende || denkt || !kannZurueck;
  $('hilfe-knopf').setAttribute('aria-pressed', String(einst.hilfeZuege));
}

// ============================================================
//  SPIELABLAUF
// ============================================================

function tippe(p) {
  if (!anDerReihe()) return;
  const b = anzeigeBrett();
  const f = s.amZug;

  if (wartetSchlag) {
    if (schlagZiele().includes(p)) {
      zugFertig({ ...wartetSchlag, schlag: p });
    } else {
      spiele('fehler', optik);
    }
    return;
  }

  const ph = R.phase(s);
  if (ph === 'setzen') {
    if (b[p] === 0) basisZug(-1, p);
    else spiele('fehler', optik);
    return;
  }

  if (b[p] === f) {
    auswahl = auswahl === p ? -1 : p;
    zeichne();
  } else if (auswahl >= 0 && ziele().includes(p)) {
    basisZug(auswahl, p);
  } else {
    spiele('fehler', optik);
    if (auswahl >= 0) { auswahl = -1; zeichne(); }
  }
}

/** Stein setzen/ziehen. Bei Mühle wird erst noch ein Stein zum Schlagen gewählt. */
function basisZug(von, nach) {
  auswahl = -1;
  if (R.bildetMuehle(s, von, nach)) {
    wartetSchlag = { von, nach };
    neuGesetzt = nach;
    spiele('setzen', optik);
    setTimeout(() => spiele('muehle', optik), 120);
    zeichne();
  } else {
    zugFertig({ von, nach, schlag: -1 });
  }
}

function zugFertig(zug) {
  verlauf.push({ s, wer: s.amZug });
  if (!wartetSchlag) neuGesetzt = zug.nach;
  spiele(zug.schlag >= 0 ? 'schlagen' : 'setzen', optik);
  s = R.fuehreAus(s, zug);
  wartetSchlag = null;
  letzterZug = zug;
  auswahl = -1;
  // Dreimal dieselbe Stellung = Unentschieden
  const schluessel = R.stellungsSchluessel(s);
  if (!s.ende && verlauf.filter((v) => R.stellungsSchluessel(v.s) === schluessel).length >= 2) {
    s = { ...s, ende: { sieger: 0, grund: 'wiederholung' } };
  }
  zeichne();
  merkeZwischenstand();
  if (s.ende) setTimeout(spielEnde, 700);
  else if (istComputer(s.amZug)) computerZieht();
}

function computerZieht() {
  denkt = true;
  zeichne();
  const marke = ++zugMarke;
  // kurz warten, damit man den eigenen Zug noch sieht
  setTimeout(() => {
    if (marke !== zugMarke) return;
    const zug = R.computerZug(s, einst.stufe);
    const schritte = [];
    if (zug.von >= 0) schritte.push(() => { auswahl = zug.von; });
    schritte.push(() => {
      auswahl = -1;
      if (zug.schlag >= 0) { wartetSchlag = { von: zug.von, nach: zug.nach }; neuGesetzt = zug.nach; spiele('muehle', optik); }
    });
    let i = 0;
    const weiter = () => {
      if (marke !== zugMarke) return;
      if (i < schritte.length) {
        schritte[i++]();
        zeichne();
        setTimeout(weiter, 420);
      } else {
        denkt = false;
        zugFertig(zug);
      }
    };
    weiter();
  }, 350);
}

function zuruecknehmen() {
  if (!laeuft || s.ende || denkt) return;
  if (wartetSchlag) {
    // Mühle noch nicht fertig: einfach den halben Zug zurücknehmen (kostet nichts)
    wartetSchlag = null;
    zeichne();
    return;
  }
  if (!verlauf.length) return;
  if (computerFarbe) {
    // bis vor den letzten eigenen Zug zurück
    if (!verlauf.some((v) => !istComputer(v.wer))) return;
    let eintrag = verlauf.pop();
    while (istComputer(eintrag.wer)) eintrag = verlauf.pop();
    s = eintrag.s;
    rueckgaben++;
  } else {
    s = verlauf.pop().s;
  }
  zugMarke++;
  auswahl = -1;
  letzterZug = null;
  zeichne();
  merkeZwischenstand();
}

// ---------- Neues Spiel ----------
function neuesSpiel(farbeA) {
  const b = einst.gegner === 'computer' ? COMPUTER : spielerB;
  spieler = farbeA === R.HELL ? { 1: spielerA, 2: b } : { 1: b, 2: spielerA };
  computerFarbe = einst.gegner === 'computer' ? R.gegner(farbeA) : 0;
  naechsteFarbeA = R.gegner(farbeA);
  speichereEinst();
  s = R.neuesSpiel();
  verlauf = [];
  auswahl = -1;
  wartetSchlag = null;
  letzterZug = null;
  rueckgaben = 0;
  denkt = false;
  zugMarke++;
  laeuft = true;
  schliesseEbene();
  zeichne();
  merkeZwischenstand();
  if (istComputer(s.amZug)) computerZieht();
}

// ---------- Zwischenstand: laufende Partie merken und fortsetzen ----------
function merkeZwischenstand() {
  if (!laeuft) return;
  if (s.ende) { loescheZwischenstand(GAME_ID); return; }
  const kurz = (p) => ({ id: p.id, name: p.name, symbol: p.symbol, farbe: p.farbe });
  speichereZwischenstand(GAME_ID, {
    s, verlauf, letzterZug, rueckgaben,
    // halbe Mühle des Computers nicht merken – er zieht beim Fortsetzen neu
    wartetSchlag: istComputer(s.amZug) ? null : wartetSchlag,
    spieler: { 1: kurz(spieler[1]), 2: kurz(spieler[2]) },
    computerFarbe, gegner: einst.gegner, stufe: einst.stufe,
  }, spielerA.id);
}

function setzeFort(z) {
  const d = z.daten;
  const wer = (p) => (p.id === COMPUTER.id ? COMPUTER : (alleProfile().find((x) => x.id === p.id) ?? { ...GAST, ...p }));
  spieler = { 1: wer(d.spieler[1]), 2: wer(d.spieler[2]) };
  computerFarbe = d.computerFarbe;
  einst.gegner = d.gegner;
  einst.stufe = d.stufe;
  s = d.s;
  verlauf = d.verlauf ?? [];
  letzterZug = d.letzterZug;
  wartetSchlag = d.wartetSchlag;
  rueckgaben = d.rueckgaben ?? 0;
  auswahl = -1;
  denkt = false;
  zugMarke++;
  laeuft = true;
  schliesseEbene();
  zeichne();
  if (istComputer(s.amZug)) computerZieht();
}

function zeigeWeiterFrage(z) {
  zeigeEbene(() => {
    const p = z.daten.spieler;
    const name = (q) => (q.id === COMPUTER.id ? `Computer · ${STUFEN[z.daten.stufe]}` : q.name);
    $('ebene').innerHTML = `
      <div class="karte weiter-frage">
        <h1>Weiterspielen?</h1>
        <p class="gegen">${avatar(p[1])} ${html(name(p[1]))} <span class="leise">gegen</span> ${avatar(p[2])} ${html(name(p[2]))}</p>
        <p class="klein-text">Die Partie wurde ${wannGespeichert(z.gespeichert)} gemerkt.</p>
        <div class="reihe unten">
          <button type="button" class="knopf gross leise" data-aktion="verwerfen">Neues Spiel</button>
          <button type="button" class="knopf gross haupt" data-aktion="fortsetzen" data-start>▶ Weiterspielen</button>
        </div>
      </div>`;
  });  $('ebene').querySelector('[data-start]')?.focus({ preventScroll: true });
}

function spielEnde() {
  const sieger = s.ende.sieger;
  let sterne = 0;
  const statistik = (p) => {
    if (!p || p === COMPUTER || p.gast) return null;
    return (stand.fortschritt.spieler[p.id] ??= { siege: 0, niederlagen: 0, remis: 0, sterne: 0 });
  };
  for (const f of [1, 2]) {
    const st = statistik(spieler[f]);
    if (!st) continue;
    if (sieger === 0) st.remis++;
    else if (sieger === f) st.siege++;
    else st.niederlagen++;
  }
  if (computerFarbe && sieger && !istComputer(sieger)) {
    sterne = Math.max(1, 3 - rueckgaben);
    stand.sterne += sterne;
    const st = statistik(spieler[sieger]);
    if (st) st.sterne += sterne;
  }
  speichereSpielstand(GAME_ID, stand);
  loescheZwischenstand(GAME_ID);
  if (sieger && !istComputer(sieger)) spiele('sieg', optik);
  zeigeEnde(sterne);
}

// ============================================================
//  BILDSCHIRME: Einstellungen, Hände, Ende
// ============================================================

let ebeneNeu = null; // zeichnet die offene Ebene neu (z. B. nach Optik-Wechsel)

function zeigeEbene(zeichner) {
  ebeneNeu = zeichner;
  $('ebene').hidden = false;
  zeichner();
  $('ebene').querySelector('[data-start], button')?.focus({ preventScroll: true });
}

function schliesseEbene() {
  $('ebene').hidden = true;
  $('ebene').innerHTML = '';
  ebeneNeu = null;
}

const avatar = (p, k = '') => `<span class="avatar ${k}" style="--farbe:${html(p.farbe)}">${html(p.symbol)}</span>`;
const wahl = (gruppe, wert, aktiv, text) => `<button type="button" class="wahl" data-gruppe="${gruppe}" data-wert="${html(wert)}" aria-pressed="${aktiv}">${text}</button>`;
const schalter = (name, an, text) => `<button type="button" class="schalter" data-schalter="${name}" aria-pressed="${an}"><span class="knubbel"></span>${text}</button>`;

function profilLeiste(gruppe, gewaehlt, ohne) {
  const liste = [...alleProfile().filter((p) => p.id !== ohne), GAST];
  return `<div class="profil-leiste">${liste.map((p) => `
    <button type="button" class="profil-knopf" data-gruppe="${gruppe}" data-wert="${html(p.id)}" aria-pressed="${p.id === gewaehlt}">
      ${avatar(p)}<span>${html(p.name)}</span></button>`).join('')}</div>`;
}

function zeigeEinstellungen() {
  zeigeEbene(() => {
    const st = stand.fortschritt.spieler;
    const tabelle = alleProfile().filter((p) => st[p.id]).map((p) => `
      <tr><td>${avatar(p, 'klein')} ${html(p.name)}</td><td>${st[p.id].siege}</td><td>${st[p.id].niederlagen}</td><td>${st[p.id].remis}</td><td>★ ${st[p.id].sterne}</td></tr>`).join('');
    $('ebene').innerHTML = `
      <div class="karte einstellungen">
        <h1>Mühle</h1>
        <h2>Wer spielt?</h2>
        ${profilLeiste('a', spielerA.id, null)}
        <h2>Gegen wen?</h2>
        <div class="reihe">
          ${wahl('gegner', 'computer', einst.gegner === 'computer', '🤖 Computer')}
          ${wahl('gegner', 'mensch', einst.gegner === 'mensch', '👫 Zu zweit am iPad')}
        </div>
        ${einst.gegner === 'computer' ? `
          <div class="reihe">
            ${[1, 2, 3].map((n) => wahl('stufe', n, einst.stufe === n, STUFEN[n])).join('')}
          </div>` : `
          <h2>Mitspieler</h2>
          ${profilLeiste('b', spielerB.id, spielerA.gast ? null : spielerA.id)}`}
        <h2>Wer bekommt welche Farbe?</h2>
        <div class="reihe">
          ${wahl('farbwahl', 'haende', einst.farbwahl === 'haende', '✊ Hände raten')}
          ${wahl('farbwahl', 'abwechselnd', einst.farbwahl === 'abwechselnd', '🔁 Abwechselnd')}
        </div>
        <h2>Hilfen</h2>
        <div class="spalte">
          ${schalter('hilfeZuege', einst.hilfeZuege, 'Erlaubte Züge als Geister-Steine zeigen')}
          ${schalter('hilfeWarnung', einst.hilfeWarnung, 'Warnen, wenn der Gegner eine Mühle bauen kann')}
          ${schalter('klang', einst.klang, 'Geräusche')}
        </div>
        ${einst.gegner === 'computer' ? '<p class="klein-text">Sieg gegen den Computer: bis zu 3 Sterne. Jedes Zurücknehmen kostet einen Stern (1 Stern bleibt immer).</p>' : ''}
        ${tabelle ? `<h2>Siege &amp; Sterne</h2><table class="tabelle"><tr><th></th><th>Siege</th><th>Niederl.</th><th>Remis</th><th>Sterne</th></tr>${tabelle}</table>` : ''}
        <div class="reihe unten">
          <button type="button" class="knopf gross leise" data-aktion="mantel">Zur Spielesammlung</button>
          ${laeuft && !s.ende ? '<button type="button" class="knopf gross leise" data-aktion="weiter">Weiterspielen</button>' : ''}
          <button type="button" class="knopf gross haupt" data-aktion="los" data-start>${laeuft && !s.ende ? 'Neues Spiel' : 'Los geht’s!'}</button>
        </div>
      </div>`;
  });
}

function zeigeHaende() {
  // Zufällig: in welcher Hand liegt welche Farbe?
  const inHand = Math.random() < 0.5 ? [R.HELL, R.DUNKEL] : [R.DUNKEL, R.HELL];
  let gewaehlt = -1;
  zeigeEbene(() => {
    const o = OPTIKEN[optik];
    const offen = gewaehlt >= 0;
    const farbeA = offen ? inHand[gewaehlt] : 0;
    const hand = (i) => {
      const inhalt = offen
        ? `<span class="hand-bild offen">${optik === 'dos' ? '' : '🫴'}</span>${steinSvg(optik, inHand[i], 'hand-stein')}`
        : `<span class="hand-bild">${optik === 'dos' ? '[ ? ]' : '✊'}</span>`;
      return `<button type="button" class="hand ${i ? 'rechts' : 'links'}${offen && i === gewaehlt ? ' gewaehlt' : ''}" data-hand="${i}" ${offen ? 'disabled' : ''}>${inhalt}
        <span class="hand-name">${i ? 'Rechts' : 'Links'}</span></button>`;
    };
    const gegnerName = einst.gegner === 'computer' ? 'der Computer' : spielerB.name;
    const gross = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    $('ebene').innerHTML = `
      <div class="karte haende">
        <h1>${offen ? (farbeA === R.HELL ? `${html(spielerA.name)} fängt an!` : `${html(gross(gegnerName))} fängt an!`) : `${avatar(spielerA)} ${html(spielerA.name)}, tippe auf eine Hand!`}</h1>
        <div class="hand-reihe">${hand(0)}${hand(1)}</div>
        ${offen ? `<p class="ergebnis">${html(spielerA.name)} spielt <b>${o.farbnamen[farbeA]}</b>, ${html(gegnerName)} spielt <b>${o.farbnamen[R.gegner(farbeA)]}</b>.<br>${o.farbnamen[R.HELL]} beginnt.</p>
          <div class="reihe unten"><button type="button" class="knopf gross haupt" data-aktion="haende-los" data-start>Los geht’s!</button></div>`
          : '<p class="ergebnis">In einer Hand ist der helle Stein – der fängt an.</p>'}
      </div>`;
    $('ebene').querySelectorAll('[data-hand]').forEach((b) => b.addEventListener('click', () => {
      gewaehlt = Number(b.dataset.hand);
      spiele('setzen', optik);
      ebeneNeu();
      $('ebene').querySelector('[data-start]')?.focus();
    }));
    $('ebene').querySelector('[data-aktion="haende-los"]')?.addEventListener('click', () => neuesSpiel(farbeA));
  });
}

function zeigeEnde(sterne) {
  const sieger = s.ende.sieger;
  const grund = { steine: 'Nur noch 2 Steine übrig.', blockiert: 'Kein Zug mehr möglich.', remis: 'Lange keine Mühle mehr.', wiederholung: 'Dreimal dieselbe Stellung.' }[s.ende.grund] ?? '';
  zeigeEbene(() => {
    const p = sieger ? spieler[sieger] : null;
    const verlorenGegenComputer = sieger && istComputer(sieger);
    $('ebene').innerHTML = `
      <div class="karte ende">
        ${p ? avatar(p, 'riesig') : '<span class="avatar riesig" style="--farbe:#9a94a6">🤝</span>'}
        <h1>${p ? (verlorenGegenComputer ? 'Der Computer gewinnt.' : `${html(p.name)} gewinnt!`) : 'Unentschieden!'}</h1>
        <p>${grund}</p>
        ${sterne ? `<p class="gewonnen-sterne">${'★'.repeat(sterne)}<span class="leer">${'★'.repeat(3 - sterne)}</span></p>
          <p>${sterne === 3 ? 'Perfekt – ohne Zurücknehmen!' : `Du hast ${rueckgaben}× zurückgenommen.`}</p>` : ''}
        ${verlorenGegenComputer ? '<p>Beim nächsten Mal klappt’s! Probier doch eine leichtere Stufe.</p>' : ''}
        <div class="reihe unten">
          <button type="button" class="knopf gross leise" data-aktion="menue">Einstellungen</button>
          <button type="button" class="knopf gross leise" data-aktion="brett">Brett ansehen</button>
          <button type="button" class="knopf gross haupt" data-aktion="los" data-start>Nochmal!</button>
        </div>
      </div>`;
  });
}

function starteNeuesSpiel() {
  if (einst.farbwahl === 'haende') zeigeHaende();
  else neuesSpiel(naechsteFarbeA);
}

// Klicks in den Bildschirmen
$('ebene').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.gruppe) {
    const { gruppe, wert } = b.dataset;
    if (gruppe === 'a') {
      spielerA = profil(wert);
      if (spielerB.id === spielerA.id && !spielerA.gast) spielerB = GAST;
    } else if (gruppe === 'b') spielerB = profil(wert);
    else if (gruppe === 'stufe') einst.stufe = Number(wert);
    else einst[gruppe] = wert;
    speichereEinst();
    ebeneNeu();
    $('ebene').querySelector(`[data-gruppe="${gruppe}"][data-wert="${CSS.escape(wert)}"]`)?.focus({ preventScroll: true });
  } else if (b.dataset.schalter) {
    const name = b.dataset.schalter;
    einst[name] = !einst[name];
    klangAn(einst.klang);
    speichereEinst();
    b.setAttribute('aria-pressed', String(einst[name]));
  } else if (b.dataset.aktion === 'los') starteNeuesSpiel();
  else if (b.dataset.aktion === 'weiter' || b.dataset.aktion === 'brett') { schliesseEbene(); zeichne(); }
  else if (b.dataset.aktion === 'menue') zeigeEinstellungen();
  else if (b.dataset.aktion === 'mantel') zurSammlung();
  else if (b.dataset.aktion === 'fortsetzen') {
    const z = ladeZwischenstand(GAME_ID);
    if (z) setzeFort(z); else zeigeEinstellungen();
  } else if (b.dataset.aktion === 'verwerfen') { loescheZwischenstand(GAME_ID); zeigeEinstellungen(); }
});

// ============================================================
//  BEDIENUNG: Antippen, Tastatur, Gamepad
// ============================================================

$('figuren').addEventListener('click', (e) => {
  if (klickSperre) return; // Klick nach dem Ziehen mit dem Finger nicht doppelt zählen
  const g = e.target.closest('[data-p]');
  if (g) tippe(Number(g.dataset.p));
});

$('menue').addEventListener('click', () => (s.ende && laeuft ? zeigeEnde(0) : zeigeEinstellungen()));
$('zuruecknehmen').addEventListener('click', zuruecknehmen);
$('hilfe-knopf').addEventListener('click', () => {
  einst.hilfeZuege = !einst.hilfeZuege;
  einst.hilfeWarnung = einst.hilfeZuege;
  speichereEinst();
  zeichne();
});
document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => setzeOptik(b.dataset.optik)));

// nächster Punkt/Knopf in einer Richtung
function naechstes(von, kandidaten, richtung) {
  let bestes = null, besterWert = Infinity;
  for (const k of kandidaten) {
    const dx = k.x - von.x, dy = k.y - von.y;
    const passt = { hoch: dy < -4, runter: dy > 4, links: dx < -4, rechts: dx > 4 }[richtung];
    if (!passt) continue;
    const senkrecht = richtung === 'hoch' || richtung === 'runter';
    const wert = (senkrecht ? Math.abs(dy) : Math.abs(dx)) + 3 * (senkrecht ? Math.abs(dx) : Math.abs(dy));
    if (wert < besterWert) { besterWert = wert; bestes = k; }
  }
  return bestes;
}

function mitte(el) {
  const r = el.getBoundingClientRect();
  return { el, x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function bewege(richtung) {
  if (!$('ebene').hidden) {
    const knoepfe = [...$('ebene').querySelectorAll('button:not([disabled])')];
    const aktuell = knoepfe.includes(document.activeElement) ? document.activeElement : null;
    const ziel = aktuell ? naechstes(mitte(aktuell), knoepfe.map(mitte), richtung)?.el : knoepfe[0];
    ziel?.focus();
    return;
  }
  if (cursor < 0) cursor = 0;
  else {
    const punkte = R.PUNKTE.map((_, p) => ({ p, x: pos(p)[0], y: pos(p)[1] }));
    const ziel = naechstes({ x: pos(cursor)[0], y: pos(cursor)[1] }, punkte.filter((k) => k.p !== cursor), richtung);
    if (ziel) cursor = ziel.p;
  }
  zeichne();
}

// ---------- Steine mit dem Finger ziehen (Schieben und Springen) ----------
// Antippen funktioniert weiterhin. Wer den Stein festhält und bewegt,
// zieht ihn direkt auf das Ziel.
let ziehen = null;      // { von, x0, y0, aktiv, schwebe, hover }
let klickSperre = false;

/** Welcher Brettpunkt liegt unter dem Finger? (klappt auch beim schrägen Holzbrett) */
function punktUnter(x, y) {
  for (const el of document.elementsFromPoint(x, y)) {
    const g = el.closest?.('#figuren [data-p]');
    if (g) return Number(g.dataset.p);
  }
  return -1;
}

function zieheEnde() {
  ziehen?.schwebe?.remove();
  ziehen = null;
}

$('brett').addEventListener('pointerdown', (e) => {
  const g = e.target.closest('#figuren [data-p]');
  if (!g || !anDerReihe() || wartetSchlag || R.phase(s) === 'setzen' || e.button > 0) return;
  const p = Number(g.dataset.p);
  if (s.brett[p] !== s.amZug) return;
  ziehen = { von: p, x0: e.clientX, y0: e.clientY, aktiv: false, schwebe: null, hover: -1 };
});

window.addEventListener('pointermove', (e) => {
  if (!ziehen) return;
  if (!ziehen.aktiv) {
    if (Math.hypot(e.clientX - ziehen.x0, e.clientY - ziehen.y0) < 10) return;
    ziehen.aktiv = true;
    // Finger festhalten, auch wenn das Brett gleich neu gezeichnet wird
    try { $('brett').setPointerCapture(e.pointerId); } catch { /* egal */ }
    auswahl = ziehen.von;
    zeichne();
    const groesse = $('brett').getBoundingClientRect().width * 0.11;
    ziehen.schwebe = document.createElement('div');
    ziehen.schwebe.className = 'schwebe-stein';
    ziehen.schwebe.style.width = ziehen.schwebe.style.height = `${groesse}px`;
    ziehen.schwebe.innerHTML = steinSvg(optik, s.amZug);
    document.body.append(ziehen.schwebe);
  }
  ziehen.schwebe.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -60%)`;
  const p = punktUnter(e.clientX, e.clientY);
  const neu = ziele().includes(p) ? p : -1;
  if (neu !== ziehen.hover) {
    document.querySelector('#figuren .ziel-hover')?.classList.remove('ziel-hover');
    if (neu >= 0) document.querySelector(`#figuren [data-p="${neu}"]`)?.classList.add('ziel-hover');
    ziehen.hover = neu;
  }
});

window.addEventListener('pointerup', (e) => {
  if (!ziehen) return;
  if (!ziehen.aktiv) { ziehen = null; return; } // nur angetippt: das erledigt der Klick
  const von = ziehen.von;
  const ziel = punktUnter(e.clientX, e.clientY);
  zieheEnde();
  klickSperre = true;
  setTimeout(() => { klickSperre = false; }, 50);
  if (ziele().includes(ziel)) {
    basisZug(von, ziel);
  } else {
    // zurück an den alten Platz
    auswahl = -1;
    if (ziel !== von) spiele('fehler', optik);
    zeichne();
  }
});

window.addEventListener('pointercancel', () => {
  if (!ziehen) return;
  const warAktiv = ziehen.aktiv;
  zieheEnde();
  if (warAktiv) { auswahl = -1; zeichne(); }
});

const steuerung = erstelleSteuerung();
['hoch', 'runter', 'links', 'rechts'].forEach((r) => steuerung.bei(r, () => bewege(r)));
steuerung.bei('ok', () => {
  if (!$('ebene').hidden) document.activeElement?.closest('.ebene button')?.click();
  else if (cursor >= 0) tippe(cursor);
});
steuerung.bei('zurueck', () => {
  if (!$('ebene').hidden) { if (laeuft && !s.ende) { schliesseEbene(); zeichne(); } return; }
  if (auswahl >= 0) { auswahl = -1; zeichne(); } else zeigeEinstellungen();
});

// ---------- Los ----------
const zurSammlung = richteHausknopfEin($('haus'), { speichern: merkeZwischenstand });
klangAn(einst.klang);
setzeOptik(optik);
const offen = ladeZwischenstand(GAME_ID);
if (offen) zeigeWeiterFrage(offen); else zeigeEinstellungen();
