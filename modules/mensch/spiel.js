// ============================================================
//  MENSCH ÄRGERE DICH NICHT – Ablauf, Bedienung und Anzeige
//
//  Gemeinsames Format (wie alle Module):
//   Start:  ?game=mensch&mode=solo|zuzweit&difficulty=1-5&lang=de&player=<profil>&ansicht=kacheln|liste|dos
//           ansicht bestimmt die Start-Optik: Kacheln → Comic, Liste → Klassisch, DOS → DOS
//   Speicher: spielesammlung.v1.mensch
//     sterne                       alle gesammelten Sterne
//     fortschritt.spieler[<id>]    { spiele, siege, sterne } pro Profil
//     fortschritt.einstellungen    zuletzt gewählte Einstellungen
//     fortschritt.sitze            wer zuletzt auf welcher Farbe saß
//     fortschritt.partie           laufende Partie (zum Weiterspielen nach einer Pause)
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeSpielstand, speichereSpielstand } from '../../js/storage.js';
import { erstelleSteuerung } from '../../js/input.js';
import { alleProfile, profil, GAST } from '../../js/profile.js';
import { richteVollbildEin } from '../../js/vollbild.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import * as R from './regeln.js';
import { OPTIKEN, optikFuerAnsicht, figurPos, figurSvg, wuerfelSvg, FARBNAMEN, farbe } from './optiken.js';
import { spiele, klangAn } from './klang.js';

const start = leseStartParameter();
const GAME_ID = 'mensch';
const STUFEN = { 1: 'Leicht', 2: 'Mittel', 3: 'Schwer' };
const ANSICHTEN = {
  eine: { name: 'Eine Seite', text: 'Festes Brett – zum Weitergeben oder nebeneinander im Auto.' },
  drehen: { name: 'Brett dreht sich', text: 'Wer dran ist, hat seine Farbe immer unten links.' },
  tisch: { name: 'Tisch', text: 'iPad liegt in der Mitte: Jeder hat Würfel und Namen zu seiner Seite gedreht.' },
};
const TISCH_DREHUNG = [90, 180, -90, 0]; // Ecke oben links, oben rechts, unten rechts, unten links
const REIHENFOLGE_ANZEIGE = [2, 0, 1, 3]; // im Menü: Rot, Gelb, Grün, Schwarz

const $ = (id) => document.getElementById(id);
const html = (t) => String(t).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Einstellungen (werden gespeichert) ----------
const stand = ladeSpielstand(GAME_ID);
stand.fortschritt.spieler ??= {};
const einst = {
  stufe: start.difficulty >= 4 ? 3 : start.difficulty >= 2 ? 2 : 1,
  figuren: 4,
  ansicht: 'eine',
  schlagzwang: true,
  dreiVersuche: true,
  schuetteln: false,
  hilfe: true,
  klang: true,
  selbstZiehen: true, // Figur mit dem Finger ziehen (sonst läuft sie nach dem Antippen allein)
  ...(stand.fortschritt.einstellungen ?? {}),
};

// Sitze: je Farbe { typ: 'mensch'|'computer'|'frei', profil: <id> }
// (Farben 2 und 3 wurden getauscht, damit sie wie auf dem alten Brett liegen: alte Sitze umstellen)
if (stand.fortschritt.sitze && !stand.fortschritt.farbenV2) {
  const x = stand.fortschritt.sitze;
  [x[2], x[3]] = [x[3], x[2]];
  delete stand.fortschritt.partie;
}
stand.fortschritt.farbenV2 = true;
let sitze = stand.fortschritt.sitze ?? [
  { typ: start.mode === 'zuzweit' ? 'mensch' : 'computer', profil: 'gast' },
  { typ: 'frei', profil: 'gast' },
  { typ: 'mensch', profil: start.player },
  { typ: 'frei', profil: 'gast' },
];
// Wer im Mantel gewählt wurde, sitzt auf dem ersten Menschen-Platz
{
  const erster = REIHENFOLGE_ANZEIGE.find((i) => sitze[i].typ === 'mensch');
  if (erster !== undefined && start.player !== 'gast' && !sitze.some((x) => x.typ === 'mensch' && x.profil === start.player)) {
    sitze[erster] = { typ: 'mensch', profil: start.player };
  }
}

function speichereEinst() {
  stand.fortschritt.einstellungen = { ...einst };
  stand.fortschritt.sitze = sitze;
  speichereSpielstand(GAME_ID, stand);
}

// ---------- Spielzustand ----------
let optik = optikFuerAnsicht(start.ansicht);
let s = null;              // Regel-Zustand (regeln.js)
let spielSitze = null;     // Sitze dieser Partie (fest, auch wenn das Menü geändert wird)
let regeln = R.STANDARD_REGELN;
let anzeige = null;        // wo die Figuren gerade gezeichnet werden (für Animationen)
let phase = 'aus';         // aus | wuerfeln | rollt | waehlen | zieht | pause
let wurf = 0;              // aktuelle Augenzahl (0 = noch nicht gewürfelt)
let moeglich = [];         // erlaubte Züge für den aktuellen Wurf
let cursor = 0;            // Tastatur/Gamepad: welcher Zug ist markiert
let marke = 0;             // macht laufende Abläufe ungültig (neues Spiel)
let drehung = 0;           // Brett-Drehung in Vierteln (Ansicht „Brett dreht sich“)
let winkel = 0;            // Winkel fürs Animieren (läuft immer den kurzen Weg)
let meldung = '';          // kurzer Hinweis in der Statuszeile …
let meldungTimer = 0;      // … verschwindet nach ein paar Sekunden von selbst
let ersterSieger = -1;
let rollt = false;         // Würfel ist gerade in Bewegung
let gewaehlt = -1;         // „selbst ziehen“: angetippte Figur, deren Ziel gezeigt wird
let endeOffen = false;     // Sieger-Bildschirm wurde gezeigt, Weiterspielen um Plätze noch offen

const laeuft = () => phase !== 'aus';
const istComputer = (i) => spielSitze?.[i]?.typ === 'computer';
const mensch = () => laeuft() && !s.ende && !istComputer(s.amZug);

function spielerVon(i, sitzListe = spielSitze ?? sitze) {
  const sitz = sitzListe[i];
  if (sitz.typ === 'computer') return { id: 'computer', name: `Computer`, symbol: '🤖', farbe: '#5b6577', computer: true };
  return profil(sitz.profil);
}
const nameVon = (i) => {
  const p = spielerVon(i);
  return p.computer ? `Computer ${FARBNAMEN[i]}` : p.gast ? FARBNAMEN[i] : p.name;
};
const ecke = (i) => (i + drehung) % 4;

// ============================================================
//  ANZEIGE
// ============================================================

function setzeOptik(neu) {
  optik = neu;
  document.body.classList.remove('optik-klassisch', 'optik-comic', 'optik-dos');
  document.body.classList.add(`optik-${optik}`);
  document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === optik)));
  $('brett-ebene').innerHTML = OPTIKEN[optik].brett();
  $('schrift').innerHTML = OPTIKEN[optik].schrift?.() ?? '';
  richteAuf();
  baueFiguren();
  zeichne();
  if (!$('ebene').hidden) ebeneNeu?.();
}

function setzeAnsicht(neu) {
  einst.ansicht = neu;
  document.body.classList.remove('ansicht-eine', 'ansicht-drehen', 'ansicht-tisch');
  document.body.classList.add(`ansicht-${neu}`);
  document.querySelectorAll('[data-ansicht]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ansicht === neu)));
  if (neu !== 'drehen') dreheZu(0);
  else if (laeuft() && !istComputer(s.amZug)) dreheZu((3 - s.amZug + 4) % 4);
  zeichne();
}

function dreheZu(k) {
  if (k === drehung) return;
  let delta = ((k - drehung) % 4 + 4) % 4;
  if (delta === 3) delta = -1;
  winkel += delta * 90;
  drehung = k;
  $('brett').style.transform = `rotate(${winkel}deg)`;
  document.querySelectorAll('#figuren .dreh').forEach((g) => { g.style.transform = `rotate(${-winkel}deg)`; });
  richteAuf();
}

/** Buchstaben auf dem Brett bleiben beim Drehen aufrecht. */
function richteAuf() {
  document.querySelectorAll('#brett-ebene .aufrecht').forEach((el) => { el.style.transform = `rotate(${-winkel}deg)`; });
}

/** Figuren einmal anlegen; danach werden sie nur verschoben (das gibt weiche Bewegungen). */
function baueFiguren() {
  const ebene = $('figuren');
  ebene.innerHTML = '';
  if (!s) return;
  for (let i = 0; i < 4; i++) {
    if (!s.aktiv[i]) continue;
    for (let k = 0; k < s.n; k++) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'figur');
      g.dataset.s = i;
      g.dataset.k = k;
      g.innerHTML = `<circle class="ring" r="44"/><g class="dreh" style="transform: rotate(${-winkel}deg)"><g class="koerper">${OPTIKEN[optik].figur(i)}</g></g><circle class="treffer" r="48"/>`;
      ebene.append(g);
    }
  }
  setzeFigurOrte(true);
}

function setzeFigurOrte(sofort = false) {
  document.querySelectorAll('#figuren .figur').forEach((g) => {
    const i = Number(g.dataset.s), k = Number(g.dataset.k);
    const [x, y] = figurPos(i, k, anzeige[i][k]);
    if (sofort) g.style.transition = 'none';
    g.style.transform = `translate(${x}px, ${y}px)`;
    if (sofort) { g.getBoundingClientRect(); g.style.transition = ''; }
  });
}

const figurEl = (i, k) => document.querySelector(`#figuren .figur[data-s="${i}"][data-k="${k}"]`);

function zeichne() {
  if (s) {
    const waehlen = phase === 'waehlen' && mensch();
    document.querySelectorAll('#figuren .figur').forEach((g) => {
      const i = Number(g.dataset.s), k = Number(g.dataset.k);
      const nr = waehlen ? moeglich.findIndex((z) => z.k === k && i === s.amZug) : -1;
      g.classList.toggle('waehlbar', nr >= 0);
      g.classList.toggle('ausgewaehlt', nr >= 0 && k === gewaehlt);
      g.classList.toggle('cursor', nr >= 0 && nr === cursor && tastaturBenutzt);
      g.classList.toggle('am-zug', i === s.amZug && laeuft() && !s.ende);
    });
    // Zielfelder als Hilfe
    let ziele = '';
    if (waehlen) {
      // Ohne Hilfe sind die Zielfelder unsichtbar, lassen sich aber trotzdem antippen
      moeglich.forEach((z, nr) => {
        if (gewaehlt >= 0 && z.k !== gewaehlt) return;
        const [x, y] = figurPos(s.amZug, z.k, z.nach);
        ziele += `<g class="ziel${z.schlag ? ' schlag' : ''}${einst.hilfe ? '' : ' versteckt'}${nr === cursor && tastaturBenutzt ? ' cursor' : ''}" data-nr="${nr}" transform="translate(${x} ${y})">
          <circle class="ziel-ring" r="40"/><circle class="treffer" r="48"/></g>`;
      });
    }
    $('ziele').innerHTML = ziele;
  }
  zeichneEcken();
  zeichneStatus();
}

function zeichneEcken() {
  const belegt = new Set();
  for (let i = 0; i < 4; i++) {
    const aktiv = s ? s.aktiv[i] : sitze[i].typ !== 'frei';
    if (!aktiv) continue;
    const e = ecke(i);
    belegt.add(e);
    const el = document.querySelector(`.ecke[data-ecke="${e}"]`);
    const p = spielerVon(i);
    const dran = laeuft() && !s.ende && s.amZug === i;
    const fertigPlatz = s ? s.plaetze.indexOf(i) : -1;
    const dreh = einst.ansicht === 'tisch' ? TISCH_DREHUNG[e] : 0;
    const zielAnzahl = s ? R.imZiel(s, i) : 0;
    let info;
    if (fertigPlatz >= 0) info = `🏁 Platz ${fertigPlatz + 1}`;
    else if (dran && phase === 'wuerfeln' && s.versuche > 0 && regeln.dreiVersuche && R.darfDreimal(s)) info = `Versuch ${s.versuche + 1} von 3`;
    else if (dran) info = optik === 'dos' ? '&gt; AM ZUG &lt;' : 'ist dran';
    else info = `Im Ziel: ${zielAnzahl}/${s ? s.n : einst.figuren}`;
    const wuerfelBar = dran && mensch() && phase === 'wuerfeln';
    el.innerHTML = `
      <div class="platte${dran ? ' dran' : ''}" style="--dreh:${dreh}deg; --spielerfarbe:${farbe(optik, i)}">
        <div class="wer">
          <span class="avatar" style="--farbe:${html(p.farbe)}">${html(p.symbol)}</span>
          ${figurSvg(optik, i, 'abzeichen')}
        </div>
        <span class="name">${html(nameVon(i))}</span>
        <span class="info">${info}</span>
        ${dran ? `<button type="button" class="wuerfel${rollt ? ' rollt' : ''}${wuerfelBar ? ' bereit' : ''}" data-wuerfel ${wuerfelBar ? '' : 'disabled'}
            aria-label="${wurf ? `Gewürfelt: ${wurf}` : 'Würfeln'}">${wuerfelSvg(optik, phase === 'wuerfeln' ? 0 : wurf, i)}
            ${wuerfelBar && einst.schuetteln && bewegungDa ? '<span class="schuettel-hinweis">schütteln!</span>' : ''}</button>` : ''}
      </div>`;
  }
  document.querySelectorAll('.ecke').forEach((el) => {
    if (!belegt.has(Number(el.dataset.ecke))) el.innerHTML = '';
  });
}

function zeichneStatus() {
  let text = '';
  if (!laeuft()) text = 'Mensch ärgere dich nicht';
  else if (s.ende) text = 'Spiel vorbei!';
  else {
    const wer = nameVon(s.amZug);
    if (meldung) text = meldung;
    else if (istComputer(s.amZug)) text = `${wer} ist dran …`;
    else if (phase === 'wuerfeln') text = einst.schuetteln && bewegungDa ? `${wer}: iPad schütteln zum Würfeln!` : `${wer}: Tippe auf den Würfel!`;
    else if (phase === 'waehlen' && einst.selbstZiehen) text = `${wer}: Zieh eine Figur ${wurf} ${wurf === 1 ? 'Feld' : 'Felder'} weit!`;
    else if (phase === 'waehlen') text = `${wer}: Welche Figur soll ${wurf} ${wurf === 1 ? 'Feld' : 'Felder'} ziehen?`;
    else text = `${wer} ist dran`;
  }
  if (optik === 'dos') text = text.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss').replace(/…/g, '...');
  $('status').textContent = text;
  $('hilfe-knopf').setAttribute('aria-pressed', String(einst.hilfe));
}

// ============================================================
//  SPIELABLAUF
// ============================================================

function speicherePartie() {
  if (!s || s.ende) { delete stand.fortschritt.partie; } else {
    stand.fortschritt.partie = { s, sitze: spielSitze, regeln, ersterSieger };
  }
  speichereSpielstand(GAME_ID, stand);
}

function beginneZug() {
  wurf = 0;
  moeglich = [];
  phase = 'wuerfeln';
  if (einst.ansicht === 'drehen' && !istComputer(s.amZug)) dreheZu((3 - s.amZug + 4) % 4);
  speicherePartie();
  zeichne();
  if (istComputer(s.amZug)) {
    const m = marke;
    setTimeout(() => { if (m === marke) wuerfle(); }, 500);
  }
}

/** Nur das Würfelbild tauschen (die Roll-Bewegung des Knopfs läuft dabei weiter). */
function zeigeWuerfel() {
  const b = document.querySelector('[data-wuerfel]');
  if (b) b.innerHTML = wuerfelSvg(optik, wurf, s.amZug);
}

async function wuerfle() {
  if (phase !== 'wuerfeln' || s.ende) return;
  const m = marke;
  phase = 'rollt';
  // Würfel rollt aus: erst schneller, dann immer langsamer wechselnde Seiten
  const schnell = istComputer(s.amZug);
  const pausen = schnell ? [55, 70, 90, 115, 145] : [70, 80, 95, 115, 140, 170, 210];
  rollt = true;
  zeichneEcken(); // Würfel bekommt die Roll-Bewegung (läuft einmal, langsam auslaufend)
  for (const pause of pausen) {
    let neu = 1 + Math.floor(Math.random() * 6);
    for (let n = 0; n < 5 && neu === wurf; n++) neu = 1 + Math.floor(Math.random() * 6); // nicht zweimal dieselbe Seite
    wurf = neu;
    zeigeWuerfel();
    spiele('wurfTick', optik);
    await warte(pause);
    if (m !== marke) return;
  }
  wurf = 1 + Math.floor(Math.random() * 6);
  rollt = false;
  s = { ...s, versuche: s.versuche + 1 };
  zeichne();
  if (wurf === 6) spiele('sechs', optik);
  await warte(schnell ? 250 : 350);
  if (m !== marke) return;
  nachWurf();
}

function nachWurf() {
  const m = marke;
  moeglich = R.zuege(s, wurf, regeln);
  if (!moeglich.length) {
    if (regeln.dreiVersuche && R.darfDreimal(s) && s.versuche < 3) {
      melde(istComputer(s.amZug) ? '' : `Keine 6 – noch ${3 - s.versuche}× würfeln!`);
      phase = 'wuerfeln';
      wurf = 0;
      zeichne();
      if (istComputer(s.amZug)) setTimeout(() => { if (m === marke) wuerfle(); }, 400);
      return;
    }
    melde(istComputer(s.amZug) && R.darfDreimal(s) ? '' : `${nameVon(s.amZug)}: Keine Figur kann ziehen.`);
    phase = 'pause';
    zeichne();
    setTimeout(() => { if (m === marke) naechsterSpieler(); }, istComputer(s.amZug) ? 700 : 1100);
    return;
  }
  cursor = 0;
  gewaehlt = -1;
  if (moeglich.length === 1 && (istComputer(s.amZug) || !einst.selbstZiehen)) {
    phase = 'pause';
    zeichne();
    setTimeout(() => { if (m === marke) ziehe(moeglich[0]); }, istComputer(s.amZug) ? 350 : 450);
    return;
  }
  if (istComputer(s.amZug)) {
    phase = 'pause';
    zeichne();
    const zug = R.computerZug(s, moeglich, einst.stufe);
    setTimeout(() => { if (m === marke) ziehe(zug); }, 600);
    return;
  }
  phase = 'waehlen';
  zeichne();
}

async function ziehe(zug, direkt = false) {
  if (phase === 'zieht') return;
  gewaehlt = -1;
  const m = marke;
  const i = s.amZug;
  phase = 'zieht';
  melde('');
  zeichne();
  const el = figurEl(i, zug.k);
  el.parentNode.append(el); // nach oben legen
  if (direkt) {
    // mit dem Finger gezogen: Figur liegt schon fast am Ziel, nur noch einrasten
    anzeige[i][zug.k] = zug.nach;
    setzeFigurOrte();
    spiele(zug.von === -1 ? 'raus' : 'schritt', optik);
    await warte(200);
  } else if (zug.von === -1) {
    el.classList.add('laeuft');
    anzeige[i][zug.k] = 0;
    setzeFigurOrte();
    spiele('raus', optik);
    await warte(300);
  } else {
    el.classList.add('laeuft');
    for (let p = zug.von + 1; p <= zug.nach; p++) {
      anzeige[i][zug.k] = p;
      setzeFigurOrte();
      spiele('schritt', optik);
      await warte(160);
      if (m !== marke) return;
    }
  }
  el.classList.remove('laeuft');
  if (zug.schlag) {
    const opfer = figurEl(zug.schlag.s, zug.schlag.k);
    opfer.classList.add('geschlagen');
    spiele('schlagen', optik);
    anzeige[zug.schlag.s][zug.schlag.k] = -1;
    setzeFigurOrte();
    await warte(550);
    opfer.classList.remove('geschlagen');
    melde(`Ärgerlich! ${nameVon(zug.schlag.s)} muss zurück ins Haus.`, 2600);
  }
  if (m !== marke) return;
  const warFertig = s.plaetze.length;
  s = R.fuehreAus(s, zug);
  anzeige = s.fig.map((f) => f.slice());
  if (zug.nach >= R.BAHN && zug.von < R.BAHN) spiele('ziel', optik);

  if (s.plaetze.length > warFertig) {
    // jemand ist fertig geworden
    const platz = s.plaetze.length;
    if (platz === 1) {
      ersterSieger = i;
      wertung(i);
    }
    speicherePartie();
    zeichne();
    await warte(600);
    if (m !== marke) return;
    if (platz === 1 || s.ende) { phase = 'pause'; zeigeEnde(); return; }
    naechsterSpieler();
    return;
  }
  if (wurf === 6) {
    // Bei einer 6 darf man nochmal
    s = { ...s, versuche: 0 };
    if (!zug.schlag) melde(`${nameVon(i)} hat eine 6 – nochmal würfeln!`);
    beginneZug();
    return;
  }
  setTimeout(() => { if (m === marke) naechsterSpieler(); }, zug.schlag ? 700 : 150);
}

/** Hinweis in der Statuszeile, der nach ms Millisekunden verschwindet. */
function melde(text, ms = 1800) {
  meldung = text;
  clearTimeout(meldungTimer);
  if (text) meldungTimer = setTimeout(() => { meldung = ''; zeichneStatus(); }, ms);
  zeichneStatus();
}

function naechsterSpieler() {
  s = { ...s, amZug: R.naechster(s), versuche: 0 };
  beginneZug();
}

/** Sterne und Statistik, wenn der erste Spieler fertig ist. */
function wertung(sieger) {
  const computer = spielSitze.filter((x, i) => s.aktiv[i] && x.typ === 'computer').length;
  for (let i = 0; i < 4; i++) {
    if (!s.aktiv[i] || spielSitze[i].typ !== 'mensch') continue;
    const p = spielerVon(i);
    if (p.gast) continue;
    const st = (stand.fortschritt.spieler[p.id] ??= { spiele: 0, siege: 0, sterne: 0 });
    st.spiele++;
    if (i === sieger) st.siege++;
  }
  if (!istComputer(sieger) && computer > 0) {
    const sterne = Math.min(3, computer + (einst.stufe === 3 ? 1 : 0));
    stand.sterne += sterne;
    const p = spielerVon(sieger);
    if (!p.gast) stand.fortschritt.spieler[p.id].sterne += sterne;
    letzteSterne = sterne;
  } else letzteSterne = 0;
  speichereSpielstand(GAME_ID, stand);
  if (!istComputer(sieger)) spiele('sieg', optik);
}
let letzteSterne = 0;

// ---------- Neues Spiel / Weiterspielen ----------
function neuesSpiel() {
  spielSitze = sitze.map((x) => ({ ...x }));
  regeln = { schlagzwang: einst.schlagzwang, dreiVersuche: einst.dreiVersuche };
  s = R.neuesSpiel(spielSitze.map((x) => x.typ !== 'frei'), einst.figuren);
  ersterSieger = -1;
  letzteSterne = 0;
  starte(`${nameVon(s.amZug)} beginnt – das Los hat entschieden!`);
}

function setzeFort() {
  const p = stand.fortschritt.partie;
  spielSitze = p.sitze;
  regeln = p.regeln;
  s = { ...p.s, versuche: p.s.versuche ?? 0 };
  ersterSieger = p.ersterSieger ?? -1;
  if (s.plaetze.includes(s.amZug)) s = { ...s, amZug: R.naechster(s) };
  starte('Weiter geht’s!');
}

function starte(text) {
  marke++;
  endeOffen = false;
  anzeige = s.fig.map((f) => f.slice());
  drehung = 0;
  winkel = 0;
  $('brett').style.transition = 'none';
  $('brett').style.transform = '';
  $('brett').getBoundingClientRect();
  $('brett').style.transition = '';
  richteAuf();
  schliesseEbene();
  baueFiguren();
  beginneZug();
  melde(text, 2200);
}

// ============================================================
//  BILDSCHIRME: Einstellungen, Ende
// ============================================================

let ebeneNeu = null;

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

function sitzZeile(i) {
  const sitz = sitze[i];
  const knopf = (typ, text) => `<button type="button" class="sitz-wahl" data-sitz="${i}" data-typ="${typ}" aria-pressed="${sitz.typ === typ}">${text}</button>`;
  const profile = [...alleProfile(), GAST];
  return `
    <div class="sitz${sitz.typ === 'frei' ? ' frei' : ''}">
      <div class="sitz-kopf">
        ${figurSvg(optik, i, 'sitz-figur')}
        <b class="sitz-farbe" style="--spielerfarbe:${farbe(optik, i)}">${FARBNAMEN[i]}</b>
        <div class="sitz-knoepfe">${knopf('mensch', '🙂 Mensch')}${knopf('computer', '🤖 Computer')}${knopf('frei', '— frei')}</div>
      </div>
      ${sitz.typ === 'mensch' ? `<div class="profil-leiste">${profile.map((p) => `
        <button type="button" class="profil-knopf" data-sitz="${i}" data-profil="${html(p.id)}" aria-pressed="${p.id === sitz.profil}">
          ${avatar(p, 'klein')}<span>${html(p.name)}</span></button>`).join('')}</div>` : ''}
    </div>`;
}

function zeigeEinstellungen() {
  zeigeEbene(() => {
    const anzahl = sitze.filter((x) => x.typ !== 'frei').length;
    const computer = sitze.some((x) => x.typ === 'computer');
    const gespeichert = stand.fortschritt.partie && !laeuft();
    const st = stand.fortschritt.spieler;
    const tabelle = alleProfile().filter((p) => st[p.id]).map((p) => `
      <tr><td>${avatar(p, 'klein')} ${html(p.name)}</td><td>${st[p.id].spiele}</td><td>${st[p.id].siege}</td><td>★ ${st[p.id].sterne}</td></tr>`).join('');
    $('ebene').innerHTML = `
      <div class="karte einstellungen">
        <h1>Mensch ärgere dich nicht</h1>
        ${gespeichert ? '<div class="reihe"><button type="button" class="knopf gross haupt breit" data-aktion="fortsetzen">▶ Gespeicherte Partie weiterspielen</button></div>' : ''}
        <h2>Wer spielt mit?</h2>
        <div class="sitze">${REIHENFOLGE_ANZEIGE.map(sitzZeile).join('')}</div>
        ${anzahl < 2 ? '<p class="warnung-text">Mindestens 2 Farben müssen mitspielen.</p>' : ''}
        ${computer ? `<h2>Computer</h2><div class="reihe">${[1, 2, 3].map((n) => wahl('stufe', n, einst.stufe === n, STUFEN[n])).join('')}</div>` : ''}
        <h2>Spiellänge</h2>
        <div class="reihe">
          ${wahl('figuren', 4, einst.figuren === 4, '4 Figuren (klassisch)')}
          ${wahl('figuren', 2, einst.figuren === 2, '2 Figuren (kurz)')}
        </div>
        <h2>Ansicht</h2>
        <div class="reihe">${Object.entries(ANSICHTEN).map(([id, a]) => wahl('ansicht', id, einst.ansicht === id, a.name)).join('')}</div>
        <p class="klein-text">${ANSICHTEN[einst.ansicht].text}</p>
        <h2>Regeln</h2>
        <div class="spalte">
          ${schalter('schlagzwang', einst.schlagzwang, 'Schlagzwang: Wer schlagen kann, muss schlagen')}
          ${schalter('dreiVersuche', einst.dreiVersuche, '3× würfeln, wenn keine Figur ziehen kann')}
        </div>
        <p class="klein-text">Immer gilt: Mit der 6 raus, das Startfeld frei machen, bei einer 6 nochmal würfeln. Im Ziel darf man nicht über eigene Figuren springen.</p>
        <h2>Figuren ziehen</h2>
        <div class="reihe">
          ${wahl('selbstZiehen', 'ja', einst.selbstZiehen, '👆 Selbst mit dem Finger')}
          ${wahl('selbstZiehen', 'nein', !einst.selbstZiehen, '🏃 Läuft automatisch')}
        </div>
        <p class="klein-text">${einst.selbstZiehen ? 'Du ziehst die Figur selbst auf ihr Zielfeld (oder tippst erst die Figur, dann das Ziel an).' : 'Du tippst die Figur an, sie läuft dann allein. Gibt es nur einen Zug, passiert er von selbst.'}</p>
        <h2>Bedienung</h2>
        <div class="spalte">
          ${schalter('schuetteln', einst.schuetteln, 'iPad schütteln zum Würfeln')}
          ${schalter('hilfe', einst.hilfe, 'Zielfelder anzeigen')}
          ${schalter('klang', einst.klang, 'Geräusche')}
        </div>
        ${computer ? '<p class="klein-text">Gewinnst du gegen den Computer, gibt es einen Stern pro Computer-Gegner (auf „Schwer“ einen extra, höchstens 3).</p>' : ''}
        ${tabelle ? `<h2>Siege &amp; Sterne</h2><table class="tabelle"><tr><th></th><th>Spiele</th><th>Siege</th><th>Sterne</th></tr>${tabelle}</table>` : ''}
        <div class="reihe unten">
          <button type="button" class="knopf gross leise" data-aktion="mantel">Zur Spielesammlung</button>
          ${laeuft() && !s.ende ? '<button type="button" class="knopf gross leise" data-aktion="weiter">Weiterspielen</button>' : ''}
          <button type="button" class="knopf gross haupt" data-aktion="los" data-start ${anzahl < 2 ? 'disabled' : ''}>${laeuft() && !s.ende ? 'Neues Spiel' : 'Los geht’s!'}</button>
        </div>
      </div>`;
  });
}

function zeigeEnde() {
  endeOffen = true;
  zeigeEbene(() => {
    const sieger = ersterSieger;
    const p = spielerVon(sieger);
    const verloren = istComputer(sieger) && spielSitze.some((x, i) => s.aktiv[i] && x.typ === 'mensch');
    const uebrig = [0, 1, 2, 3].filter((i) => s.aktiv[i] && !s.plaetze.includes(i));
    const rangliste = s.plaetze.length > 1 || s.ende
      ? `<ol class="rangliste">${[...s.plaetze, ...uebrig].map((i) => `<li>${figurSvg(optik, i, 'klein')} ${html(nameVon(i))}</li>`).join('')}</ol>` : '';
    $('ebene').innerHTML = `
      <div class="karte ende">
        <div class="sieger-bild">${avatar(p, 'riesig')}${figurSvg(optik, sieger, 'sieger-figur')}</div>
        <h1>${html(nameVon(sieger))} gewinnt!</h1>
        ${letzteSterne ? `<p class="gewonnen-sterne">${'★'.repeat(letzteSterne)}<span class="leer">${'★'.repeat(3 - letzteSterne)}</span></p>` : ''}
        ${verloren ? '<p>Beim nächsten Mal klappt’s! Probier doch eine leichtere Computer-Stufe.</p>' : ''}
        ${rangliste}
        <div class="reihe unten">
          <button type="button" class="knopf gross leise" data-aktion="menue">Einstellungen</button>
          ${!s.ende && uebrig.length > 1 ? `<button type="button" class="knopf gross leise" data-aktion="platz">Weiter um Platz ${s.plaetze.length + 1}</button>` : ''}
          <button type="button" class="knopf gross haupt" data-aktion="los" data-start>Nochmal!</button>
        </div>
      </div>`;
  });
}

// Klicks in den Bildschirmen
$('ebene').addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.typ) {
    const i = Number(b.dataset.sitz);
    sitze[i] = { ...sitze[i], typ: b.dataset.typ };
    speichereEinst();
    ebeneNeu();
    return;
  }
  if (b.dataset.profil) {
    const i = Number(b.dataset.sitz);
    const id = b.dataset.profil;
    // Ein Profil kann nur eine Farbe spielen (außer Gast)
    if (id !== 'gast') sitze.forEach((x, j) => { if (j !== i && x.profil === id) x.profil = 'gast'; });
    sitze[i] = { ...sitze[i], profil: id };
    speichereEinst();
    ebeneNeu();
    return;
  }
  if (b.dataset.gruppe) {
    const { gruppe, wert } = b.dataset;
    if (gruppe === 'stufe' || gruppe === 'figuren') einst[gruppe] = Number(wert);
    else if (gruppe === 'ansicht') setzeAnsicht(wert);
    else if (gruppe === 'selbstZiehen') { einst.selbstZiehen = wert === 'ja'; zeichne(); }
    speichereEinst();
    ebeneNeu();
    return;
  }
  if (b.dataset.schalter) {
    const name = b.dataset.schalter;
    einst[name] = !einst[name];
    if (name === 'schuetteln' && einst.schuetteln) await erlaubeBewegung();
    klangAn(einst.klang);
    speichereEinst();
    b.setAttribute('aria-pressed', String(einst[name]));
    zeichne();
    return;
  }
  const aktion = b.dataset.aktion;
  if (aktion === 'los') {
    if (einst.schuetteln) await erlaubeBewegung();
    neuesSpiel();
  } else if (aktion === 'fortsetzen') {
    if (einst.schuetteln) await erlaubeBewegung();
    setzeFort();
  } else if (aktion === 'weiter') { if (endeOffen) zeigeEnde(); else { schliesseEbene(); zeichne(); } }
  else if (aktion === 'platz') { endeOffen = false; schliesseEbene(); naechsterSpieler(); }
  else if (aktion === 'menue') zeigeEinstellungen();
  else if (aktion === 'mantel') zurSammlung();
});

// ============================================================
//  BEDIENUNG: Würfel, Figuren, Schütteln, Tastatur, Gamepad
// ============================================================

let tastaturBenutzt = false;

document.querySelector('.spielfeld').addEventListener('click', (e) => {
  if (e.target.closest('[data-wuerfel]')) {
    tastaturBenutzt = false;
    if (einst.schuetteln && bewegungDa) {
      melde('Schüttle das iPad, um zu würfeln!');
      e.target.closest('[data-wuerfel]').classList.add('wackeln');
      return;
    }
    wuerfle();
    return;
  }
  if (phase !== 'waehlen' || !mensch() || klickSperre) return;
  const ziel = e.target.closest('#ziele .ziel');
  if (ziel) { tastaturBenutzt = false; ziehe(moeglich[Number(ziel.dataset.nr)], einst.selbstZiehen); return; }
  const fig = e.target.closest('#figuren .figur');
  if (!fig) return;
  const i = Number(fig.dataset.s), k = Number(fig.dataset.k);
  const zug = i === s.amZug ? moeglich.find((z) => z.k === k) : null;
  if (!zug) { spiele('fehler', optik); return; }
  tastaturBenutzt = false;
  if (einst.selbstZiehen) {
    // Selbst ziehen: Antippen wählt die Figur, dann aufs Zielfeld tippen (oder gleich ziehen)
    gewaehlt = gewaehlt === k ? -1 : k;
    zeichne();
  } else ziehe(zug);
});

// ---------- Figur mit dem Finger ziehen ----------
let finger = null; // { k, el, x0, y0, aktiv }

/** Bildschirm-Punkt → Punkt auf dem Brett (klappt auch, wenn das Brett gedreht ist) */
function brettPunkt(x, y) {
  const pt = $('brett').createSVGPoint();
  pt.x = x;
  pt.y = y;
  return pt.matrixTransform($('figuren').getScreenCTM().inverse());
}

$('brett').addEventListener('pointerdown', (e) => {
  const fig = e.target.closest('#figuren .figur.waehlbar');
  if (!fig || phase !== 'waehlen' || !mensch() || e.button > 0) return;
  finger = { k: Number(fig.dataset.k), el: fig, x0: e.clientX, y0: e.clientY, aktiv: false };
});

window.addEventListener('pointermove', (e) => {
  if (!finger) return;
  if (!finger.aktiv) {
    if (Math.hypot(e.clientX - finger.x0, e.clientY - finger.y0) < 10) return;
    finger.aktiv = true;
    try { $('brett').setPointerCapture(e.pointerId); } catch { /* egal */ }
    gewaehlt = finger.k;
    zeichne();
    finger.el.parentNode.append(finger.el);
    finger.el.classList.add('gezogen');
  }
  const p = brettPunkt(e.clientX, e.clientY);
  finger.el.style.transform = `translate(${p.x}px, ${p.y - 30}px)`;
});

window.addEventListener('pointerup', (e) => {
  if (!finger) return;
  const { k, el, aktiv } = finger;
  finger = null;
  if (!aktiv) return; // nur angetippt: das erledigt der Klick
  el.classList.remove('gezogen');
  klickSperre = true;
  setTimeout(() => { klickSperre = false; }, 60);
  const p = brettPunkt(e.clientX, e.clientY);
  // Ziel in der Nähe des Fingers?
  const zug = moeglich.find((z) => {
    if (z.k !== k) return false;
    const [x, y] = figurPos(s.amZug, z.k, z.nach);
    return Math.hypot(p.x - x, p.y - 30 - y) < 62 || Math.hypot(p.x - x, p.y - y) < 62;
  });
  if (zug && phase === 'waehlen') ziehe(zug, true);
  else {
    spiele('fehler', optik);
    setzeFigurOrte(); // zurück an den alten Platz
  }
});

window.addEventListener('pointercancel', () => {
  if (!finger) return;
  finger.el.classList.remove('gezogen');
  finger = null;
  setzeFigurOrte();
});
let klickSperre = false;

$('menue').addEventListener('click', () => (endeOffen ? zeigeEnde() : zeigeEinstellungen()));
$('hilfe-knopf').addEventListener('click', () => { einst.hilfe = !einst.hilfe; speichereEinst(); zeichne(); });

document.querySelectorAll('[data-ansicht]').forEach((b) => b.addEventListener('click', () => {
  setzeAnsicht(b.dataset.ansicht);
  speichereEinst();
  if (!$('ebene').hidden) ebeneNeu?.();
}));
document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => setzeOptik(b.dataset.optik)));

// ---------- Schütteln ----------
// iPad: Bewegungssensor muss einmal nach einem Antippen erlaubt werden.
let bewegungDa = false;    // kommen wirklich Sensordaten? (sonst bleibt Antippen erlaubt)
let bewegungLauscht = false;
let letztesSchuetteln = 0;

async function erlaubeBewegung() {
  try {
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      const antwort = await DeviceMotionEvent.requestPermission();
      if (antwort !== 'granted') return;
    }
  } catch { return; }
  if (bewegungLauscht) return;
  bewegungLauscht = true;
  window.addEventListener('devicemotion', (e) => {
    const a = e.acceleration;
    if (!a || a.x === null) return;
    if (!bewegungDa) { bewegungDa = true; zeichne(); }
    const staerke = Math.hypot(a.x, a.y, a.z);
    const jetzt = Date.now();
    if (staerke > 14 && jetzt - letztesSchuetteln > 1200 && einst.schuetteln && phase === 'wuerfeln' && mensch() && $('ebene').hidden) {
      letztesSchuetteln = jetzt;
      melde('');
      wuerfle();
    }
  });
}

// ---------- Tastatur / Gamepad ----------
const steuerung = erstelleSteuerung();
function bewegeCursor(schritt) {
  if (!$('ebene').hidden) {
    const knoepfe = [...$('ebene').querySelectorAll('button:not([disabled])')];
    const i = knoepfe.indexOf(document.activeElement);
    knoepfe[(i + schritt + knoepfe.length) % knoepfe.length]?.focus();
    return;
  }
  if (phase !== 'waehlen' || !moeglich.length) return;
  tastaturBenutzt = true;
  gewaehlt = -1;
  cursor = (cursor + schritt + moeglich.length) % moeglich.length;
  zeichne();
}
steuerung.bei('links', () => bewegeCursor(-1));
steuerung.bei('hoch', () => bewegeCursor(-1));
steuerung.bei('rechts', () => bewegeCursor(1));
steuerung.bei('runter', () => bewegeCursor(1));
steuerung.bei('ok', () => {
  if (!$('ebene').hidden) { document.activeElement?.closest('.ebene button')?.click(); return; }
  if (phase === 'wuerfeln' && mensch()) wuerfle();
  else if (phase === 'waehlen' && mensch()) {
    if (!tastaturBenutzt) { tastaturBenutzt = true; zeichne(); return; }
    ziehe(moeglich[cursor]);
  }
});
steuerung.bei('zurueck', () => {
  if (!$('ebene').hidden) { if (laeuft() && !s.ende && !endeOffen) { schliesseEbene(); zeichne(); } return; }
  zeigeEinstellungen();
});

// ---------- Los ----------
// Haus-Knopf: laufende Partie merken (ohne Partie nichts überschreiben)
const zurSammlung = richteHausknopfEin($('haus'), { speichern: () => { if (s) speicherePartie(); } });
klangAn(einst.klang);
setzeAnsicht(einst.ansicht);
setzeOptik(optik);
richteVollbildEin($('vollbild'));
zeigeEinstellungen();
