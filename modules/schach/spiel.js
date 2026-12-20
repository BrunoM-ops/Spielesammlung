// ============================================================
//  SCHACH – Ablauf, Bedienung und Anzeige
//
//  Gemeinsames Format (wie alle Module):
//   Start:  ?game=schach&mode=solo|zuzweit&difficulty=1-5&lang=de&player=<profil>&ansicht=kacheln|liste|dos
//           ansicht bestimmt die Start-Optik: Kacheln → Comic, Liste → Holz, DOS → DOS
//   Speicher: spielesammlung.v1.schach
//     sterne                       alle gesammelten Sterne
//     fortschritt.spieler[<id>]    { siege, niederlagen, remis, sterne, besteStufe } pro Profil
//     fortschritt.einstellungen    zuletzt gewählte Einstellungen
//     fortschritt.partien          die letzten 20 Partien als PGN (zum Nachspielen)
//   Zwischenstand: spielesammlung.v1._laufend.schach (laufende Partie, siehe storage.js)
//
//  Regeln: chess.js (BSD-Lizenz)   Computer: js-chess-engine (MIT-Lizenz)
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeSpielstand, speichereSpielstand, ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert } from '../../js/storage.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import { erstelleSteuerung } from '../../js/input.js';
import { alleProfile, profil, GAST } from '../../js/profile.js';
import { Chess } from './vendor/chess.js';
import { OPTIKEN, optikFuerAnsicht, feldXY, figurSvg, ALLE_FELDER, FELD, FIGUR_NAMEN, FIGUR_WERT } from './optiken.js';
import { STUFEN, stufeAusSchwierigkeit, computerZug, tippZug, vergiss } from './ki.js';
import { spiele, klangAn } from './klang.js';
import { erstellePgn, ladePgn, ergebnisKuerzel, analysiere, deutsch, ARTEN } from './partie.js';
import { richteVollbildEin } from '../../js/vollbild.js';

const start = leseStartParameter();
const GAME_ID = 'schach';
const gegner = (f) => (f === 'w' ? 'b' : 'w');

const $ = (id) => document.getElementById(id);
const html = (t) => String(t).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));

// ---------- Einstellungen (werden gespeichert) ----------
const stand = ladeSpielstand(GAME_ID);
stand.fortschritt.spieler ??= {};
const einst = {
  gegner: start.mode === 'zuzweit' ? 'mensch' : 'computer',
  stufe: stufeAusSchwierigkeit(start.difficulty),
  hilfeZuege: true,
  hilfeWarnung: true,
  klang: true,
  drehen: false,       // zu zweit: Brett drehen, wenn Schwarz dran ist
  farbwahl: 'haende',  // 'haende' | 'abwechselnd'
  ...(stand.fortschritt.einstellungen ?? {}),
};
let spielerA = profil(start.player);
let spielerB = GAST;
let naechsteFarbeA = stand.fortschritt.naechsteFarbeA ?? 'w';

function speichereEinst() {
  stand.fortschritt.einstellungen = { ...einst };
  stand.fortschritt.naechsteFarbeA = naechsteFarbeA;
  speichereSpielstand(GAME_ID, stand);
}

const computerProfil = () => {
  const st = STUFEN[einst.stufe - 1];
  return { id: 'computer', name: st.name, symbol: st.tier, farbe: '#5b6577', computer: true, elo: st.elo };
};

// ---------- Spielzustand ----------
let optik = optikFuerAnsicht(start.ansicht);
let spiel = new Chess();
let spieler = { w: GAST, b: GAST };
let computerFarbe = null;   // 'w' | 'b' | null
let auswahl = null;         // ausgewähltes Feld, z. B. 'e2'
let cursor = null;          // Tastatur/Gamepad-Feld
let letzterZug = null;      // chess.js-Zug (verbose)
let animiere = null;        // Zug, der beim nächsten Zeichnen gleiten soll
let tipp = null;            // { from, to }
let rueckgaben = 0;
let tipps = 0;
let laeuft = false;
let denkt = false;
let tippSucht = false;
let aufgegeben = null;      // Farbe, die aufgegeben hat
let zugMarke = 0;           // macht laufende Computer-Züge ungültig
let gezeichnetesBrett = '';
let nachspiel = null;       // Nachspiel-Modus: { zuege, index, analyse, … }
let echtesSpiel = null;     // laufendes Spiel, solange nachgespielt wird

const istComputer = (f) => f === computerFarbe;
const istVorbei = () => !!aufgegeben || spiel.isGameOver();
const anDerReihe = () => !nachspiel && laeuft && !istVorbei() && !denkt && !istComputer(spiel.turn());
const name = (f) => (spieler[f].computer ? `${spieler[f].name} (Computer)` : spieler[f].name);

function gedreht() {
  if (nachspiel) return nachspiel.gedreht;
  if (computerFarbe) return computerFarbe === 'w';
  return einst.drehen && laeuft && spiel.turn() === 'b';
}

// ============================================================
//  ANZEIGE
// ============================================================

function setzeOptik(neu) {
  optik = neu;
  document.body.className = `optik-${optik}${nachspiel ? ' nachspiel-modus' : ''}`;
  document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === optik)));
  gezeichnetesBrett = '';
  zeichne();
  if (!$('ebene').hidden) ebeneNeu?.();
}

function zugListe(von) {
  return von ? spiel.moves({ square: von, verbose: true }) : [];
}

/** Eigene Figuren, die angegriffen sind und schlecht gedeckt. */
function haengendeFiguren(f) {
  const r = [];
  for (const feld of ALLE_FELDER) {
    const p = spiel.get(feld);
    if (!p || p.color !== f || p.type === 'k') continue;
    const angreifer = spiel.attackers(feld, gegner(f));
    if (!angreifer.length) continue;
    const verteidiger = spiel.attackers(feld, f);
    const billigster = Math.min(...angreifer.map((a) => FIGUR_WERT[spiel.get(a).type] || 100));
    if (!verteidiger.length || billigster < FIGUR_WERT[p.type]) r.push(feld);
  }
  return r;
}

function koenigsFeld(f) {
  return ALLE_FELDER.find((x) => { const p = spiel.get(x); return p && p.type === 'k' && p.color === f; });
}

function zeichne() {
  const o = OPTIKEN[optik];
  const dreh = gedreht();
  const brettKey = `${optik}-${dreh}`;
  if (brettKey !== gezeichnetesBrett) {
    $('brett-ebene').innerHTML = o.brett(dreh);
    gezeichnetesBrett = brettKey;
  }
  const f = spiel.turn();
  const mensch = anDerReihe();
  const hilfe = einst.hilfeZuege && mensch;
  const ziele = zugListe(auswahl);
  const zielFelder = new Map(ziele.map((z) => [z.to, z]));
  const beweglich = hilfe && !auswahl ? new Set(spiel.moves({ verbose: true }).map((z) => z.from)) : new Set();
  const warnungen = einst.hilfeWarnung && mensch ? new Set(haengendeFiguren(f)) : new Set();
  const schachFeld = spiel.inCheck() ? koenigsFeld(f) : null;
  const ausgewaehlteFigur = auswahl ? spiel.get(auswahl) : null;

  // Welche Figuren gleiten gerade? (Zug + Turm bei Rochade)
  const gleiten = new Map();
  if (animiere) {
    gleiten.set(animiere.to, animiere.from);
    if (animiere.flags.includes('k') || animiere.flags.includes('q')) {
      const reihe = animiere.from[1];
      const [tv, tn] = animiere.flags.includes('k') ? ['h', 'f'] : ['a', 'd'];
      gleiten.set(tn + reihe, tv + reihe);
    }
  }

  const feldSvg = (feld) => {
    const [x, y] = feldXY(feld, dreh);
    const p = spiel.get(feld);
    const kl = ['feld'];
    let stil = '';
    let inhalt = '';
    if (letzterZug && (feld === letzterZug.from || feld === letzterZug.to)) kl.push('zuletzt');
    if (feld === auswahl) kl.push('ausgewaehlt');
    if (feld === cursor) kl.push('cursor');
    if (feld === schachFeld) kl.push('schach');
    if (beweglich.has(feld)) kl.push('waehlbar');
    if (p) inhalt = `<g class="koerper" transform="translate(5 5)">${o.figur(p.type, p.color)}</g>`;
    if (hilfe && zielFelder.has(feld)) {
      if (p || zielFelder.get(feld).flags.includes('e')) kl.push('schlagziel');
      else {
        kl.push('geist');
        inhalt = `<g class="koerper" transform="translate(5 5)">${optik === 'dos' ? o.figur(ausgewaehlteFigur.type, ausgewaehlteFigur.color, true) : o.figur(ausgewaehlteFigur.type, ausgewaehlteFigur.color)}</g>`;
      }
    }
    if (gleiten.has(feld)) {
      const [ax, ay] = feldXY(gleiten.get(feld), dreh);
      kl.push('gleitet');
      stil = ` style="--dx:${ax - x};--dy:${ay - y}"`;
    }
    const bewertung = nachspiel && letzterZug && feld === letzterZug.to ? nachspiel.analyse?.zuege[nachspiel.index - 1] : null;
    const abzeichen = bewertung ? `<g transform="translate(90 20)"><g class="abzeichen art-${bewertung.art}"><circle r="20"/><text y="8" text-anchor="middle">${ARTEN[bewertung.art].zeichen}</text></g></g>` : '';
    const warn = abzeichen || warnungen.has(feld)
      ? abzeichen || '<g class="warn-zeichen" transform="translate(92 18)"><circle r="17"/><text y="9" text-anchor="middle">!</text></g>' : '';
    return `<g class="${kl.join(' ')}" data-feld="${feld}" transform="translate(${x} ${y})"${stil}>
      <rect class="markierung" width="${FELD}" height="${FELD}"/>
      <circle class="ziel-ring" cx="55" cy="55" r="47"/>
      ${inhalt}${warn}
      <rect class="treffer" width="${FELD}" height="${FELD}"/></g>`;
  };

  // Geschlagene Figur blendet aus (bei en passant steht sie neben dem Zielfeld)
  let weg = '';
  if (animiere?.captured) {
    const feld = animiere.flags.includes('e') ? animiere.to[0] + animiere.from[1] : animiere.to;
    const [x, y] = feldXY(feld, dreh);
    weg = `<g class="feld geschlagen-weg" transform="translate(${x} ${y})"><g transform="translate(5 5)">${o.figur(animiere.captured, gegner(animiere.color))}</g></g>`;
  }
  const normal = ALLE_FELDER.filter((x) => !gleiten.has(x)).map(feldSvg).join('');
  const oben = [...gleiten.keys()].map(feldSvg).join('');
  $('figuren').innerHTML = normal + weg + oben;
  animiere = null;

  zeichnePfeil(dreh);
  zeichneSeiten(dreh);
  zeichneStatus();
}

function zeichnePfeil(dreh) {
  if (!tipp) { $('pfeile').innerHTML = ''; return; }
  const mitte = (feld) => feldXY(feld, dreh).map((n) => n + FELD / 2);
  const [x1, y1] = mitte(tipp.from);
  const [x2, y2] = mitte(tipp.to);
  const w = Math.atan2(y2 - y1, x2 - x1);
  const ex = x2 - Math.cos(w) * 34, ey = y2 - Math.sin(w) * 34;
  const spitze = [[0, 0], [-46, -30], [-46, 30]].map(([a, b]) => [
    x2 + a * Math.cos(w) - b * Math.sin(w), y2 + a * Math.sin(w) + b * Math.cos(w)]).map((p) => p.join(',')).join(' ');
  $('pfeile').innerHTML = `<line class="tipp-pfeil" x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}"/><polygon class="tipp-spitze" points="${spitze}"/>`;
}

const START_ANZAHL = { p: 8, n: 2, b: 2, r: 2, q: 1 };

/** Figuren der Farbe f, die schon geschlagen wurden. */
function geschlagen(f) {
  const da = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  for (const feld of ALLE_FELDER) {
    const p = spiel.get(feld);
    if (p && p.color === f && p.type !== 'k') da[p.type]++;
  }
  const weg = [];
  for (const t of ['q', 'r', 'b', 'n', 'p']) for (let i = da[t]; i < START_ANZAHL[t]; i++) weg.push(t);
  return weg;
}

function zeichneSeiten(dreh) {
  const material = (f) => geschlagen(gegner(f)).reduce((s, t) => s + FIGUR_WERT[t], 0);
  const farbeOben = dreh ? 'w' : 'b';
  for (const [id, f] of [['seite-oben', farbeOben], ['seite-unten', gegner(farbeOben)]]) {
    const p = nachspiel ? nachspiel.spieler[f] : spieler[f];
    const beute = geschlagen(gegner(f));
    const vorsprung = material(f) - material(gegner(f));
    const dran = !nachspiel && laeuft && !istVorbei() && spiel.turn() === f;
    $(id).className = `seite${dran ? ' dran' : ''}`;
    $(id).innerHTML = `
      <span class="avatar" style="--farbe:${html(p.farbe)}">${html(p.symbol)}</span>
      <div>
        <div class="name">${html(p.name)}</div>
        <div class="unter">${figurSvg(optik, 'k', f)}${OPTIKEN[optik].farbnamen[f]}${p.computer ? ` · ca. ${p.elo}` : ''}</div>
      </div>
      <div class="beute" title="Geschlagene Figuren">${beute.map((t) => figurSvg(optik, t, gegner(f))).join('')}${vorsprung > 0 ? `<span class="plus">+${vorsprung}</span>` : ''}</div>
      <div class="dran-text">${denkt && istComputer(f) ? 'überlegt …' : 'am Zug'}</div>`;
  }
}

function dosText(t) {
  return optik === 'dos' ? t.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss').replace(/…/g, '...') : t;
}

function zeichneStatus() {
  const f = spiel.turn();
  let text;
  if (nachspiel) text = nachspielText();
  else if (!laeuft) text = 'Schach';
  else if (istVorbei()) text = 'Spiel vorbei';
  else if (denkt) text = `${spieler[f].name} überlegt …`;
  else if (tippSucht) text = 'Ich suche einen guten Zug …';
  else if (tipp) {
    const p = spiel.get(tipp.from);
    text = `Tipp: ${FIGUR_NAMEN[p.type]} von ${tipp.from} nach ${tipp.to}.`;
  } else if (spiel.inCheck()) text = `Schach! ${spieler[f].name}, rette deinen König!`;
  else if (auswahl) text = `${spieler[f].name}: Wohin soll ${FIGUR_NAMEN[spiel.get(auswahl).type] === 'Dame' ? 'die Dame' : `der ${FIGUR_NAMEN[spiel.get(auswahl).type]}`}?`;
  else text = `${spieler[f].name} (${OPTIKEN[optik].farbnamen[f]}) ist am Zug.`;
  $('status').textContent = dosText(text);

  const gegenComputer = !!computerFarbe;
  $('sterne-anzeige').hidden = !gegenComputer || !laeuft || !!nachspiel;
  const moeglich = Math.max(1, 3 - rueckgaben - tipps);
  $('sterne-anzeige').innerHTML = '★'.repeat(moeglich) + `<span class="leer">${'★'.repeat(3 - moeglich)}</span>`;
  const menschFarben = computerFarbe ? [gegner(computerFarbe)] : ['w', 'b'];
  const kannZurueck = spiel.history({ verbose: true }).some((z) => menschFarben.includes(z.color));
  $('zuruecknehmen').disabled = !!nachspiel || !laeuft || istVorbei() || !kannZurueck;
  $('tipp-knopf').disabled = !anDerReihe() || tippSucht;
  $('hilfe-knopf').setAttribute('aria-pressed', String(einst.hilfeZuege));
}

// ============================================================
//  SPIELABLAUF
// ============================================================

function tippe(feld) {
  if (!anDerReihe()) return;
  const f = spiel.turn();
  const p = spiel.get(feld);
  if (auswahl) {
    const passende = zugListe(auswahl).filter((z) => z.to === feld);
    if (passende.length) {
      if (passende.some((z) => z.promotion)) zeigeUmwandlung(auswahl, feld);
      else ziehe({ from: auswahl, to: feld });
      return;
    }
    if (p && p.color === f && feld !== auswahl) {
      auswahl = zugListe(feld).length ? feld : null;
      if (!auswahl) spiele('fehler', optik);
    } else {
      if (feld !== auswahl) spiele('fehler', optik);
      auswahl = null;
    }
    zeichne();
    return;
  }
  if (p && p.color === f && zugListe(feld).length) {
    auswahl = feld;
    zeichne();
  } else {
    spiele('fehler', optik);
  }
}

function ziehe(eingabe) {
  let zug;
  try { zug = spiel.move(eingabe); } catch { spiele('fehler', optik); return; }
  letzterZug = zug;
  animiere = zug;
  auswahl = null;
  tipp = null;
  if (zug.captured) spiele('schlagen', optik);
  else spiele('ziehen', optik);
  if (spiel.inCheck() && !spiel.isCheckmate()) setTimeout(() => spiele('schach', optik), 150);
  zeichne();
  merkeZwischenstand();
  if (istVorbei()) setTimeout(spielEnde, 900);
  else if (istComputer(spiel.turn())) computerZieht();
}

async function computerZieht() {
  denkt = true;
  zeichne();
  const marke = ++zugMarke;
  const beginn = Date.now();
  let zug = await computerZug(spiel, einst.stufe);
  if (marke !== zugMarke) return;
  if (!zug) {
    // Notfall: irgendein erlaubter Zug
    const alle = spiel.moves({ verbose: true });
    const z = alle[Math.floor(Math.random() * alle.length)];
    zug = { from: z.from, to: z.to, promotion: z.promotion };
  }
  // kurz warten, damit man den eigenen Zug noch sieht
  await new Promise((r) => setTimeout(r, Math.max(0, 550 - (Date.now() - beginn))));
  if (marke !== zugMarke) return;
  auswahl = zug.from;
  zeichne();
  await new Promise((r) => setTimeout(r, 380));
  if (marke !== zugMarke) return;
  denkt = false;
  ziehe(zug);
}

function zuruecknehmen() {
  if (!laeuft || istVorbei()) return;
  zugMarke++;
  vergiss();
  denkt = false;
  tippSucht = false;
  if (computerFarbe) {
    const mensch = gegner(computerFarbe);
    if (!spiel.history({ verbose: true }).some((z) => z.color === mensch)) return;
    let z;
    do { z = spiel.undo(); } while (z && z.color !== mensch);
    rueckgaben++;
  } else {
    spiel.undo();
  }
  const verlauf = spiel.history({ verbose: true });
  letzterZug = verlauf[verlauf.length - 1] ?? null;
  auswahl = null;
  tipp = null;
  zeichne();
  merkeZwischenstand();
}

async function holeTipp() {
  if (!anDerReihe() || tippSucht) return;
  tippSucht = true;
  auswahl = null;
  zeichne();
  const marke = zugMarke;
  const z = await tippZug(spiel);
  tippSucht = false;
  if (marke !== zugMarke || !z) { zeichne(); return; }
  tipp = z;
  if (computerFarbe) tipps++;
  zeichne();
}

// ---------- Neues Spiel ----------
function neuesSpiel(farbeA) {
  const b = einst.gegner === 'computer' ? computerProfil() : spielerB;
  spieler = farbeA === 'w' ? { w: spielerA, b } : { w: b, b: spielerA };
  computerFarbe = einst.gegner === 'computer' ? gegner(farbeA) : null;
  naechsteFarbeA = gegner(farbeA);
  speichereEinst();
  spiel = new Chess();
  zugMarke++;
  vergiss();
  auswahl = null;
  letzterZug = null;
  tipp = null;
  rueckgaben = 0;
  tipps = 0;
  aufgegeben = null;
  denkt = false;
  tippSucht = false;
  laeuft = true;
  schliesseEbene();
  zeichne();
  merkeZwischenstand();
  if (istComputer(spiel.turn())) computerZieht();
}

// ---------- Zwischenstand: laufende Partie merken und fortsetzen ----------
function merkeZwischenstand() {
  if (!laeuft) return;
  const echt = nachspiel ? echtesSpiel.spiel : spiel;   // beim Nachspielen das echte Spiel merken
  if (aufgegeben || echt.isGameOver()) { loescheZwischenstand(GAME_ID); return; }
  const kurz = (p) => ({ id: p.id, name: p.name, symbol: p.symbol, farbe: p.farbe, computer: !!p.computer, elo: p.elo });
  speichereZwischenstand(GAME_ID, {
    zuege: echt.history(), rueckgaben, tipps,
    spieler: { w: kurz(spieler.w), b: kurz(spieler.b) },
    computerFarbe, gegner: einst.gegner, stufe: einst.stufe,
  }, spielerA.id);
}

function setzeFort(z) {
  const d = z.daten;
  const neu = new Chess();
  try { for (const san of d.zuege) neu.move(san); } catch { loescheZwischenstand(GAME_ID); zeigeEinstellungen(); return; }
  einst.gegner = d.gegner;
  einst.stufe = d.stufe;
  const wer = (p) => (p.computer ? computerProfil() : (alleProfile().find((x) => x.id === p.id) ?? { ...GAST, ...p }));
  spieler = { w: wer(d.spieler.w), b: wer(d.spieler.b) };
  computerFarbe = d.computerFarbe;
  spiel = neu;
  const verlauf = spiel.history({ verbose: true });
  letzterZug = verlauf[verlauf.length - 1] ?? null;
  zugMarke++;
  vergiss();
  auswahl = null;
  tipp = null;
  rueckgaben = d.rueckgaben ?? 0;
  tipps = d.tipps ?? 0;
  aufgegeben = null;
  denkt = false;
  tippSucht = false;
  laeuft = true;
  schliesseEbene();
  zeichne();
  if (istComputer(spiel.turn())) computerZieht();
}

function zeigeWeiterFrage(z) {
  zeigeEbene(() => {
    const p = z.daten.spieler;
    const name = (q) => (q.computer ? `${q.name} (Computer)` : q.name);
    const zuege = Math.ceil(z.daten.zuege.length / 2);
    $('ebene').innerHTML = `
      <div class="karte weiter-frage">
        <h1>Weiterspielen?</h1>
        <p class="gegen">${avatar(p.w)} ${html(name(p.w))} <span class="leise">gegen</span> ${avatar(p.b)} ${html(name(p.b))}</p>
        <p class="klein-text">${zuege ? `Zug ${zuege} · ` : ''}gemerkt ${wannGespeichert(z.gespeichert)}</p>
        <div class="reihe unten">
          <button type="button" class="knopf gross leise" data-aktion="verwerfen">Neues Spiel</button>
          <button type="button" class="knopf gross haupt" data-aktion="fortsetzen" data-start>▶ Weiterspielen</button>
        </div>
      </div>`;
  });  $('ebene').querySelector('[data-start]')?.focus({ preventScroll: true });
}

function ergebnis() {
  if (aufgegeben) return { sieger: gegner(aufgegeben), grund: `${name(aufgegeben)} hat aufgegeben.` };
  if (spiel.isCheckmate()) return { sieger: gegner(spiel.turn()), grund: 'Schachmatt!' };
  if (spiel.isStalemate()) return { sieger: null, grund: 'Patt: Wer dran ist, kann nicht ziehen, steht aber nicht im Schach.' };
  if (spiel.isThreefoldRepetition()) return { sieger: null, grund: 'Dreimal dieselbe Stellung.' };
  if (spiel.isInsufficientMaterial()) return { sieger: null, grund: 'Zu wenig Figuren, um noch Schachmatt zu setzen.' };
  return { sieger: null, grund: '50 Züge lang wurde nichts geschlagen und kein Bauer bewegt.' };
}

function spielEnde() {
  const { sieger, grund } = ergebnis();
  let sterne = 0;
  const statistik = (p) => {
    if (!p || p.computer || p.gast) return null;
    return (stand.fortschritt.spieler[p.id] ??= { siege: 0, niederlagen: 0, remis: 0, sterne: 0, besteStufe: 0 });
  };
  for (const f of ['w', 'b']) {
    const st = statistik(spieler[f]);
    if (!st) continue;
    if (!sieger) st.remis++;
    else if (sieger === f) st.siege++;
    else st.niederlagen++;
  }
  if (computerFarbe && sieger && !istComputer(sieger)) {
    sterne = Math.max(1, 3 - rueckgaben - tipps);
    stand.sterne += sterne;
    const st = statistik(spieler[sieger]);
    if (st) {
      st.sterne += sterne;
      st.besteStufe = Math.max(st.besteStufe ?? 0, einst.stufe);
    }
  }
  const pgn = erstellePgn(spiel, { weiss: name('w'), schwarz: name('b'), ergebnis: ergebnisKuerzel(sieger) });
  const kurz = (p) => ({ name: p.name, symbol: p.symbol, farbe: p.farbe, computer: !!p.computer, elo: p.elo });
  stand.fortschritt.partien = [{ pgn, datum: new Date().toISOString().slice(0, 10), weiss: kurz(spieler.w), schwarz: kurz(spieler.b), ergebnis: ergebnisKuerzel(sieger), gedreht: computerFarbe === 'w' }, ...(stand.fortschritt.partien ?? [])].slice(0, 20);
  speichereSpielstand(GAME_ID, stand);
  loescheZwischenstand(GAME_ID);
  if (!sieger) spiele('remis', optik);
  else if (istComputer(sieger)) spiele('niederlage', optik);
  else spiele('sieg', optik);
  zeichne();
  zeigeEnde(sieger, grund, sterne);
}

// ============================================================
//  BILDSCHIRME: Einstellungen, Elo, Hände, Umwandlung, Ende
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
const schalter = (n, an, text) => `<button type="button" class="schalter" data-schalter="${n}" aria-pressed="${an}"><span class="knubbel"></span>${text}</button>`;

function profilLeiste(gruppe, gewaehlt, ohne) {
  const liste = [...alleProfile().filter((p) => p.id !== ohne), GAST];
  return `<div class="profil-leiste">${liste.map((p) => `
    <button type="button" class="profil-knopf" data-gruppe="${gruppe}" data-wert="${html(p.id)}" aria-pressed="${p.id === gewaehlt}">
      ${avatar(p)}<span>${html(p.name)}</span></button>`).join('')}</div>`;
}

function stufenWahl() {
  const beste = stand.fortschritt.spieler[spielerA.id]?.besteStufe ?? 0;
  const st = STUFEN[einst.stufe - 1];
  return `
    <div class="stufen">${STUFEN.map((s) => `
      <button type="button" class="stufe" data-gruppe="stufe" data-wert="${s.nr}" aria-pressed="${s.nr === einst.stufe}" title="${html(s.text)}">
        <span class="tier">${s.tier}</span>${html(s.name)}<span class="elo">ca. ${s.elo} Elo</span>
        ${s.nr <= beste ? '<span class="geschafft" title="Schon besiegt">🏅</span>' : ''}
      </button>`).join('')}
    </div>
    <p class="stufe-text">${st.tier} <b>${html(st.name)}:</b> ${html(st.text)}</p>`;
}

function zeigeEinstellungen() {
  zeigeEbene(() => {
    const st = stand.fortschritt.spieler;
    const tabelle = alleProfile().filter((p) => st[p.id]).map((p) => `
      <tr><td>${avatar(p, 'klein')} ${html(p.name)}</td><td>${st[p.id].siege}</td><td>${st[p.id].niederlagen}</td><td>${st[p.id].remis}</td><td>★ ${st[p.id].sterne}</td>
      <td>${st[p.id].besteStufe ? `${STUFEN[st[p.id].besteStufe - 1].tier} ${STUFEN[st[p.id].besteStufe - 1].elo}` : '–'}</td></tr>`).join('');
    const imSpiel = laeuft && !istVorbei();
    $('ebene').innerHTML = `
      <div class="karte einstellungen">
        <h1>Schach</h1>
        <h2>Wer spielt?</h2>
        ${profilLeiste('a', spielerA.id, null)}
        <h2>Gegen wen?</h2>
        <div class="reihe">
          ${wahl('gegner', 'computer', einst.gegner === 'computer', '🤖 Computer')}
          ${wahl('gegner', 'mensch', einst.gegner === 'mensch', '👫 Zu zweit am iPad')}
        </div>
        ${einst.gegner === 'computer' ? `
          <div class="h2-zeile"><h2>Wie stark ist der Computer?</h2>
            <button type="button" class="knopf info" data-aktion="elo">❓ Was ist Elo?</button></div>
          ${stufenWahl()}` : `
          <h2>Mitspieler</h2>
          ${profilLeiste('b', spielerB.id, spielerA.gast ? null : spielerA.id)}`}
        <h2>Wer bekommt welche Farbe?</h2>
        <div class="reihe">
          ${wahl('farbwahl', 'haende', einst.farbwahl === 'haende', '✊ Hände raten')}
          ${wahl('farbwahl', 'abwechselnd', einst.farbwahl === 'abwechselnd', '🔁 Abwechselnd')}
        </div>
        <h2>Hilfen</h2>
        <div class="spalte">
          ${schalter('hilfeZuege', einst.hilfeZuege, 'Erlaubte Züge als Geister-Figuren zeigen')}
          ${schalter('hilfeWarnung', einst.hilfeWarnung, 'Warnen, wenn eine eigene Figur in Gefahr ist')}
          ${einst.gegner === 'mensch' ? schalter('drehen', einst.drehen, 'Brett drehen, wenn Schwarz dran ist') : ''}
          ${schalter('klang', einst.klang, 'Geräusche')}
        </div>
        ${einst.gegner === 'computer' ? '<p class="klein-text">Sieg gegen den Computer: bis zu 3 Sterne. Jedes Zurücknehmen und jeder Tipp kostet einen Stern (1 Stern bleibt immer). 🏅 = Stufe schon besiegt.</p>' : ''}
        ${tabelle ? `<h2>Siege &amp; Sterne</h2><table class="tabelle"><tr><th></th><th>Siege</th><th>Niederl.</th><th>Remis</th><th>Sterne</th><th>Bester Sieg</th></tr>${tabelle}</table>` : ''}
        <div class="reihe unten">
          <button type="button" class="knopf gross leise" data-aktion="mantel">Zur Spielesammlung</button>
          <button type="button" class="knopf gross leise" data-aktion="partien">📜 Partien</button>
          ${imSpiel ? '<button type="button" class="knopf gross leise" data-aktion="aufgeben">🏳️ Aufgeben</button>' : ''}
          ${imSpiel ? '<button type="button" class="knopf gross leise" data-aktion="weiter">Weiterspielen</button>' : ''}
          <button type="button" class="knopf gross haupt" data-aktion="los" data-start>${imSpiel ? 'Neues Spiel' : 'Los geht’s!'}</button>
        </div>
      </div>`;
  });
}

function zeigeElo() {
  const proz = (elo) => `${(elo / 3000) * 100}%`;
  const vorbilder = [[400, 'Anfänger'], [1000, 'Hobby'], [1500, 'Verein'], [2000, 'Experte'], [2500, 'Groß-<br>meister'], [2800, 'Welt-<br>spitze']];
  zeigeEbene(() => {
    $('ebene').innerHTML = `
      <div class="karte elo-karte">
        <h1>Was ist Elo?</h1>
        <p><b>Elo ist eine Punktzahl für Schachspieler</b> – so ähnlich wie ein Level in einem Videospiel. Je höher die Zahl, desto stärker spielt jemand.
          Erfunden hat sie Arpad Elo, ein Physik-Professor aus den USA, der selbst gern Schach gespielt hat.</p>
        <p>🏆 Gewinnst du, bekommst du Punkte dazu. Verlierst du, gibst du welche ab.<br>
          💪 Gegen jemand Stärkeren zu gewinnen bringt viele Punkte, gegen jemand Schwächeren nur wenige.<br>
          ⚖️ 200 Punkte Unterschied heißt: Der Stärkere gewinnt ungefähr 3 von 4 Partien.</p>
        <div class="elo-leiter">
          ${STUFEN.map((s) => `<span class="elo-marke" style="left:${proz(s.elo)}" title="${html(s.name)}"><span class="gross">${s.tier}</span></span>`).join('')}
          ${vorbilder.map(([e, t]) => `<span class="elo-marke oben" style="left:${proz(e)}">${t}<br>${e}</span>`).join('')}
        </div>
        <p class="klein-text">Unten die Computer-Tiere, oben echte Spieler. Wer gerade die Regeln gelernt hat, liegt bei etwa 400.
          Die besten Spieler der Welt haben über 2800. Die Zahlen unserer Tiere sind geschätzt – echte Elo bekommt man in Turnieren.</p>
        <div class="reihe unten"><button type="button" class="knopf gross haupt" data-aktion="menue" data-start>Verstanden!</button></div>
      </div>`;
  });
}

function zeigeHaende() {
  const inHand = Math.random() < 0.5 ? ['w', 'b'] : ['b', 'w'];
  let gewaehlt = -1;
  zeigeEbene(() => {
    const o = OPTIKEN[optik];
    const offen = gewaehlt >= 0;
    const farbeA = offen ? inHand[gewaehlt] : null;
    const hand = (i) => {
      const inhalt = offen
        ? `<span class="hand-bild offen">${optik === 'dos' ? '' : '🫴'}</span>${figurSvg(optik, 'p', inHand[i], 'hand-figur')}`
        : `<span class="hand-bild">${optik === 'dos' ? '[ ? ]' : '✊'}</span>`;
      return `<button type="button" class="hand ${i ? 'rechts' : 'links'}${offen && i === gewaehlt ? ' gewaehlt' : ''}" data-hand="${i}" ${offen ? 'disabled' : ''}>${inhalt}
        <span class="hand-name">${i ? 'Rechts' : 'Links'}</span></button>`;
    };
    const gegnerName = einst.gegner === 'computer' ? computerProfil().name : spielerB.name;
    $('ebene').innerHTML = `
      <div class="karte haende">
        <h1>${offen ? `${html(farbeA === 'w' ? spielerA.name : gegnerName)} fängt an!` : `${avatar(spielerA)} ${html(spielerA.name)}, tippe auf eine Hand!`}</h1>
        <div class="hand-reihe">${hand(0)}${hand(1)}</div>
        ${offen ? `<p class="ergebnis">${html(spielerA.name)} spielt <b>${o.farbnamen[farbeA]}</b>, ${html(gegnerName)} spielt <b>${o.farbnamen[gegner(farbeA)]}</b>.<br>${o.farbnamen.w} beginnt.</p>
          <div class="reihe unten"><button type="button" class="knopf gross haupt" data-aktion="haende-los" data-start>Los geht’s!</button></div>`
          : `<p class="ergebnis">In einer Hand ist ein ${o.farbnamen.w === 'Weiß' ? 'weißer' : 'weisser'} Bauer – ${o.farbnamen.w} fängt an.</p>`}
      </div>`;
    $('ebene').querySelectorAll('[data-hand]').forEach((b) => b.addEventListener('click', () => {
      gewaehlt = Number(b.dataset.hand);
      spiele('ziehen', optik);
      ebeneNeu();
      $('ebene').querySelector('[data-start]')?.focus();
    }));
    $('ebene').querySelector('[data-aktion="haende-los"]')?.addEventListener('click', () => neuesSpiel(farbeA));
  });
}

function zeigeUmwandlung(von, nach) {
  const f = spiel.turn();
  zeigeEbene(() => {
    $('ebene').innerHTML = `
      <div class="karte umwandlung">
        <h1>Dein Bauer ist am Ziel! 🎉</h1>
        <p class="ergebnis">In welche Figur soll er sich verwandeln?</p>
        <div class="wahl-figuren">${['q', 'r', 'b', 'n'].map((t) => `
          <button type="button" data-figur="${t}" ${t === 'q' ? 'data-start' : ''}>${figurSvg(optik, t, f)}<span>${FIGUR_NAMEN[t]}</span></button>`).join('')}
        </div>
        <div class="reihe unten"><button type="button" class="knopf gross leise" data-aktion="weiter">Doch nicht</button></div>
      </div>`;
    $('ebene').querySelectorAll('[data-figur]').forEach((b) => b.addEventListener('click', () => {
      schliesseEbene();
      ziehe({ from: von, to: nach, promotion: b.dataset.figur });
    }));
  });
}

function zeigeEnde(sieger, grund, sterne) {
  zeigeEbene(() => {
    const p = sieger ? spieler[sieger] : null;
    const verlorenGegenComputer = sieger && istComputer(sieger);
    $('ebene').innerHTML = `
      <div class="karte ende">
        ${p ? avatar(p, 'riesig') : '<span class="avatar riesig" style="--farbe:#9a94a6">🤝</span>'}
        <h1>${p ? (verlorenGegenComputer ? `${html(p.name)} (Computer) gewinnt.` : `${html(p.name)} gewinnt!`) : 'Unentschieden!'}</h1>
        <p>${html(grund)}</p>
        ${sterne ? `<p class="gewonnen-sterne">${'★'.repeat(sterne)}<span class="leer">${'★'.repeat(3 - sterne)}</span></p>
          <p>${sterne === 3 ? 'Perfekt – ganz ohne Hilfe!' : `Zurückgenommen: ${rueckgaben}× · Tipps: ${tipps}×`}</p>
          ${einst.stufe < STUFEN.length ? `<p>Traust du dich an ${STUFEN[einst.stufe].tier} <b>${STUFEN[einst.stufe].name}</b> (ca. ${STUFEN[einst.stufe].elo})?</p>` : '<p>Du hast den Drachen besiegt! 🐉</p>'}` : ''}
        ${verlorenGegenComputer ? '<p>Beim nächsten Mal klappt’s! Probier doch eine leichtere Stufe.</p>' : ''}
        <div class="reihe unten">
          <button type="button" class="knopf gross leise" data-aktion="menue">Einstellungen</button>
          <button type="button" class="knopf gross leise" data-aktion="ansehen">🔍 Partie ansehen</button>
          <button type="button" class="knopf gross haupt" data-aktion="los" data-start>Nochmal!</button>
        </div>
      </div>`;
  });
}

// ============================================================
//  NACHSPIELEN: Partie Zug für Zug ansehen, Analyse, Code teilen
// ============================================================

let abspielUhr = 0;

/** Öffnet eine gespeicherte oder eingefügte Partie. false = Code unlesbar. */
function starteNachspiel(eintrag, { analysieren = false } = {}) {
  if (!eintrag) return false;
  let daten;
  try { daten = ladePgn(eintrag.pgn); } catch { return false; }
  const ersatz = (n, f) => ({ name: n && n !== '?' ? n : (f === 'w' ? 'Weiß' : 'Schwarz'), symbol: f === 'w' ? '⚪' : '⚫', farbe: '#9a94a6' });
  if (!nachspiel) echtesSpiel = { spiel, letzterZug, tipp, auswahl };
  stoppeAbspielen();
  nachspiel = {
    zuege: daten.zuege, startFen: daten.startFen, index: daten.zuege.length, pgn: eintrag.pgn,
    spieler: { w: eintrag.weiss ?? ersatz(daten.kopf.White, 'w'), b: eintrag.schwarz ?? ersatz(daten.kopf.Black, 'b') },
    gedreht: !!eintrag.gedreht, analyse: null, analyseStand: null,
  };
  schliesseEbene();
  document.body.classList.add('nachspiel-modus');
  $('nachspiel').hidden = false;
  geheZu(nachspiel.zuege.length);
  if (analysieren) starteAnalyse();
  return true;
}

function beendeNachspiel() {
  if (!nachspiel) return;
  stoppeAbspielen();
  vergiss();
  nachspiel = null;
  document.body.classList.remove('nachspiel-modus');
  $('nachspiel').hidden = true;
  ({ spiel, letzterZug, tipp, auswahl } = echtesSpiel);
  echtesSpiel = null;
  zeichne();
  if (!laeuft || istVorbei()) zeigeEinstellungen();
}

/** Zeigt die Stellung nach i Zügen (0 = Anfang). */
function geheZu(i, animieren = false) {
  const n = nachspiel.zuege.length;
  i = Math.max(0, Math.min(n, i));
  const c = new Chess(nachspiel.startFen);
  for (let k = 0; k < i; k++) c.move(nachspiel.zuege[k].san);
  spiel = c;
  nachspiel.index = i;
  letzterZug = i ? nachspiel.zuege[i - 1] : null;
  animiere = animieren ? letzterZug : null;
  tipp = (i && nachspiel.analyse?.zuege[i - 1].besser) || null;
  auswahl = null;
  if (animieren && letzterZug) spiele(letzterZug.captured ? 'schlagen' : 'ziehen', optik);
  zeichne();
  zeichneNachspielLeiste();
}

function nachspielText() {
  const { index, zuege, analyse } = nachspiel;
  if (!index) return 'Anfangsstellung';
  const z = zuege[index - 1];
  const nr = `${Math.ceil(index / 2)}.${z.color === 'b' ? '..' : ''} ${deutsch(z.san)}`;
  const b = analyse?.zuege[index - 1];
  if (!b) return `Zug ${nr}`;
  return `${nr} – ${ARTEN[b.art].text}${b.besser ? `. Besser wäre ${deutsch(b.besser.san)}` : ''}`;
}

function zeichneNachspielLeiste() {
  if (!nachspiel) return;
  const { index, zuege, analyse, analyseStand } = nachspiel;
  $('np-zaehler').textContent = `${index} / ${zuege.length}`;
  $('np-play').innerHTML = abspielUhr
    ? '<svg viewBox="0 0 24 24"><path d="M8 5 v14 M16 5 v14"/></svg><span>Pause</span>'
    : '<svg viewBox="0 0 24 24"><path d="M7 4 l12 8 l-12 8 z"/></svg><span>Abspielen</span>';
  $('np-analyse').innerHTML = analyseStand !== null
    ? `⏳ <span>${Math.round(analyseStand * 100)} %</span>`
    : analyse ? '📊 <span>Auswertung</span>' : '🔍 <span>Analyse</span>';
  $('np-zuege').innerHTML = zuege.map((z, i) => {
    const art = analyse?.zuege[i].art;
    const zeichen = art && art !== 'gut' ? `<sup>${ARTEN[art].zeichen}</sup>` : '';
    return `${z.color === 'w' ? `<span class="np-nr">${i / 2 + 1}.</span>` : ''}<button type="button" class="np-zug${i === index - 1 ? ' aktiv' : ''}${art ? ` art-${art}` : ''}" data-zug="${i + 1}">${html(deutsch(z.san))}${zeichen}</button>`;
  }).join('');
  $('np-zuege').querySelector('.aktiv')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

function stoppeAbspielen() {
  clearInterval(abspielUhr);
  abspielUhr = 0;
  zeichneNachspielLeiste();
}

function abspielen() {
  if (abspielUhr) { stoppeAbspielen(); return; }
  if (nachspiel.index >= nachspiel.zuege.length) geheZu(0);
  abspielUhr = setInterval(() => {
    if (!nachspiel || nachspiel.index >= nachspiel.zuege.length) { stoppeAbspielen(); return; }
    geheZu(nachspiel.index + 1, true);
  }, 1300);
  zeichneNachspielLeiste();
}

async function starteAnalyse() {
  const np = nachspiel;
  if (!np) return;
  if (np.analyse) { zeigeAuswertung(); return; }
  if (np.analyseStand !== null) return;
  np.analyseStand = 0;
  zeichneNachspielLeiste();
  const a = await analysiere(np.zuege, np.startFen, (fertig, gesamt) => {
    np.analyseStand = fertig / gesamt;
    if (nachspiel === np) zeichneNachspielLeiste();
  });
  np.analyseStand = null;
  if (nachspiel !== np) return;
  np.analyse = a;
  geheZu(np.index);
  if (a) zeigeAuswertung();
}

function zeigeAuswertung() {
  stoppeAbspielen();
  const { analyse, spieler: sp } = nachspiel;
  const erster = analyse.zuege.findIndex((z) => z.art === 'fehler' || z.art === 'patzer');
  zeigeEbene(() => {
    const block = (f) => {
      const z = analyse.zusammenfassung[f];
      const p = sp[f];
      const lob = z.genauigkeit >= 85 ? 'Super gespielt! 🌟' : z.genauigkeit >= 70 ? 'Gut gemacht! 👍' : z.genauigkeit >= 50 ? 'Da geht noch was. 💪' : 'Knifflige Partie – weiter üben! 🙂';
      return `
        <div class="auswertung-spieler">
          ${avatar(p)}
          <div class="wer-text"><b>${html(p.name)}</b> <span class="klein-text">(${OPTIKEN[optik].farbnamen[f]})</span><br>${lob}</div>
          <div class="genau" title="Genauigkeit">${z.genauigkeit}<small>%</small></div>
        </div>
        <div class="auswertung-zahlen">
          <span class="art-bester">! ${z.bester} beste</span><span class="art-gut">✓ ${z.gut} gute</span>
          <span class="art-ungenau">?! ${z.ungenau} ungenau</span><span class="art-fehler">? ${z.fehler} Fehler</span><span class="art-patzer">?? ${z.patzer} Patzer</span>
        </div>`;
    };
    $('ebene').innerHTML = `
      <div class="karte auswertung">
        <h1>Auswertung</h1>
        ${block('w')}${block('b')}
        <p class="klein-text">Genauigkeit heißt: Wie nah waren die Züge am besten Zug, den der Computer (Stufe 🐺 Wolf) findet?
          Unten in der Zugliste sind die Züge farbig markiert. Bei Fehlern zeigt ein grüner Pfeil, was besser gewesen wäre.</p>
        <div class="reihe unten">
          ${erster >= 0 ? '<button type="button" class="knopf gross leise" data-aktion="erster-fehler">Zum ersten Fehler</button>' : ''}
          <button type="button" class="knopf gross haupt" data-aktion="weiter" data-start>Partie ansehen</button>
        </div>
      </div>`;
    $('ebene').querySelector('[data-aktion="erster-fehler"]')?.addEventListener('click', () => { schliesseEbene(); geheZu(erster + 1); });
  });
}

function zeigeCode() {
  stoppeAbspielen();
  const pgn = nachspiel.pgn;
  zeigeEbene(() => {
    $('ebene').innerHTML = `
      <div class="karte code-karte">
        <h1>Partie-Code</h1>
        <p>So schreibt man Schachpartien auf: Das Format heißt <b>PGN</b>. Jede Schach-App und viele Webseiten können es lesen –
          zum Verschicken, Aufheben oder Nachspielen.</p>
        <textarea id="pgn-text" readonly rows="8">${html(pgn)}</textarea>
        <p class="klein-text" id="code-meldung" role="status"></p>
        <div class="reihe unten">
          <button type="button" class="knopf gross leise" data-aktion="weiter">Zurück</button>
          ${navigator.share ? '<button type="button" class="knopf gross leise" data-aktion="teilen">📤 Teilen</button>' : ''}
          <button type="button" class="knopf gross haupt" data-aktion="kopieren" data-start>📋 Kopieren</button>
        </div>
      </div>`;
    const meldung = (t) => { $('code-meldung').textContent = t; };
    $('ebene').querySelector('[data-aktion="kopieren"]').addEventListener('click', () => {
      const ersatz = () => { $('pgn-text').select(); meldung(document.execCommand('copy') ? 'Kopiert! ✓' : 'Bitte den Text markieren und kopieren.'); };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(pgn).then(() => meldung('Kopiert! ✓'), ersatz);
      else ersatz();
    });
    $('ebene').querySelector('[data-aktion="teilen"]')?.addEventListener('click', () => {
      navigator.share({ title: 'Schachpartie', text: pgn }).catch(() => {});
    });
  });
}

function zeigePartien(meldung = '') {
  zeigeEbene(() => {
    const liste = stand.fortschritt.partien ?? [];
    $('ebene').innerHTML = `
      <div class="karte partien">
        <h1>Partien</h1>
        <h2>Zuletzt gespielt</h2>
        ${liste.length ? `<div class="partie-liste">${liste.map((p, i) => `
          <button type="button" class="partie-eintrag" data-partie="${i}">
            <span class="links">${avatar(p.weiss, 'klein')} ${html(p.weiss.name)}</span>
            <span class="erg">${html(p.ergebnis === '1/2-1/2' ? '½ : ½' : p.ergebnis.replace('-', ' : '))}</span>
            <span class="rechts">${html(p.schwarz.name)} ${avatar(p.schwarz, 'klein')}</span>
            <span class="datum">${html(p.datum.split('-').reverse().join('.'))}</span>
          </button>`).join('')}</div>` : '<p class="klein-text">Noch keine Partie gespeichert. Nach jedem Spiel landet sie hier.</p>'}
        <h2>Partie-Code einfügen</h2>
        <textarea id="pgn-eingabe" rows="4" placeholder="1. e4 e5 2. Nf3 Nc6 …"></textarea>
        ${meldung ? `<p class="fehler-text" role="alert">${html(meldung)}</p>` : ''}
        <div class="reihe unten">
          <button type="button" class="knopf gross leise" data-aktion="menue">Zurück</button>
          <button type="button" class="knopf gross haupt" data-aktion="code-laden">Ansehen</button>
        </div>
      </div>`;
    $('ebene').querySelectorAll('[data-partie]').forEach((b) => b.addEventListener('click', () => starteNachspiel(liste[Number(b.dataset.partie)])));
    $('ebene').querySelector('[data-aktion="code-laden"]').addEventListener('click', () => {
      const text = $('pgn-eingabe').value;
      if (!starteNachspiel({ pgn: text })) zeigePartien('Dieser Code konnte nicht gelesen werden. Bitte die ganze Partie einfügen.');
    });
  });
}

$('nachspiel').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || !nachspiel) return;
  if (b.dataset.zug) { stoppeAbspielen(); geheZu(Number(b.dataset.zug)); return; }
  const was = b.dataset.np;
  if (was !== 'play' && was !== 'analyse') stoppeAbspielen();
  if (was === 'anfang') geheZu(0);
  else if (was === 'zurueck') geheZu(nachspiel.index - 1);
  else if (was === 'vor') geheZu(nachspiel.index + 1, true);
  else if (was === 'ende') geheZu(nachspiel.zuege.length);
  else if (was === 'play') abspielen();
  else if (was === 'analyse') starteAnalyse();
  else if (was === 'code') zeigeCode();
  else if (was === 'schliessen') beendeNachspiel();
});

function starteNeuesSpiel() {
  if (einst.farbwahl === 'haende') zeigeHaende();
  else neuesSpiel(naechsteFarbeA);
}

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
    const n = b.dataset.schalter;
    einst[n] = !einst[n];
    klangAn(einst.klang);
    speichereEinst();
    b.setAttribute('aria-pressed', String(einst[n]));
  } else if (b.dataset.aktion === 'los') starteNeuesSpiel();
  else if (b.dataset.aktion === 'weiter' || b.dataset.aktion === 'brett') { schliesseEbene(); zeichne(); }
  else if (b.dataset.aktion === 'menue') zeigeEinstellungen();
  else if (b.dataset.aktion === 'elo') zeigeElo();
  else if (b.dataset.aktion === 'ansehen') starteNachspiel(stand.fortschritt.partien?.[0], { analysieren: true });
  else if (b.dataset.aktion === 'partien') zeigePartien();
  else if (b.dataset.aktion === 'mantel') zurSammlung();
  else if (b.dataset.aktion === 'fortsetzen') {
    const z = ladeZwischenstand(GAME_ID);
    if (z) setzeFort(z); else zeigeEinstellungen();
  } else if (b.dataset.aktion === 'verwerfen') { loescheZwischenstand(GAME_ID); zeigeEinstellungen(); }
  else if (b.dataset.aktion === 'aufgeben') {
    // Wer gibt auf? Gegen den Computer der Mensch, zu zweit wer gerade dran ist.
    aufgegeben = computerFarbe ? gegner(computerFarbe) : spiel.turn();
    zugMarke++;
    vergiss();
    denkt = false;
    schliesseEbene();
    spielEnde();
  }
});

// ============================================================
//  BEDIENUNG: Antippen, Tastatur, Gamepad
// ============================================================

$('figuren').addEventListener('click', (e) => {
  const g = e.target.closest('[data-feld]');
  if (g) tippe(g.dataset.feld);
});

$('menue').addEventListener('click', () => {
  if (nachspiel) beendeNachspiel();
  else if (istVorbei() && laeuft) zeigeEnde(ergebnis().sieger, ergebnis().grund, 0);
  else zeigeEinstellungen();
});
$('zuruecknehmen').addEventListener('click', zuruecknehmen);
$('tipp-knopf').addEventListener('click', holeTipp);
$('hilfe-knopf').addEventListener('click', () => {
  einst.hilfeZuege = !einst.hilfeZuege;
  einst.hilfeWarnung = einst.hilfeZuege;
  speichereEinst();
  zeichne();
});
document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => setzeOptik(b.dataset.optik)));

// nächster Knopf in einer Richtung (für die Bildschirme)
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
  const dreh = gedreht();
  if (!cursor) cursor = auswahl ?? (dreh ? 'd7' : 'e2');
  else {
    // in Bildschirm-Richtung bewegen, egal wie das Brett gedreht ist
    let [x, y] = feldXY(cursor, dreh);
    x += { links: -FELD, rechts: FELD }[richtung] ?? 0;
    y += { hoch: -FELD, runter: FELD }[richtung] ?? 0;
    cursor = ALLE_FELDER.find((f) => { const [fx, fy] = feldXY(f, dreh); return fx === x && fy === y; }) ?? cursor;
  }
  zeichne();
}

const steuerung = erstelleSteuerung();
const imNachspiel = () => nachspiel && $('ebene').hidden;
['hoch', 'runter', 'links', 'rechts'].forEach((r) => steuerung.bei(r, () => {
  if (imNachspiel()) {
    stoppeAbspielen();
    geheZu({ links: nachspiel.index - 1, rechts: nachspiel.index + 1, hoch: 0, runter: nachspiel.zuege.length }[r], r === 'rechts');
  } else bewege(r);
}));
steuerung.bei('ok', () => {
  if (!$('ebene').hidden) document.activeElement?.closest('.ebene button')?.click();
  else if (imNachspiel()) abspielen();
  else if (cursor) tippe(cursor);
});
steuerung.bei('zurueck', () => {
  if (!$('ebene').hidden) { if (nachspiel || (laeuft && !istVorbei())) { schliesseEbene(); zeichne(); } return; }
  if (nachspiel) { beendeNachspiel(); return; }
  if (auswahl) { auswahl = null; zeichne(); } else zeigeEinstellungen();
});

// ---------- Los ----------
const zurSammlung = richteHausknopfEin($('haus'), { speichern: merkeZwischenstand });
richteVollbildEin($('vollbild'));
klangAn(einst.klang);
setzeOptik(optik);
const offen = ladeZwischenstand(GAME_ID);
if (offen) zeigeWeiterFrage(offen); else zeigeEinstellungen();
