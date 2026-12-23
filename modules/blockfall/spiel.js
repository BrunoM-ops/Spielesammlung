// ============================================================
//  BLOCKFALL – Ablauf, Bedienung und Anzeige
//
//  Gemeinsames Format (wie alle Module):
//   Start:  ?game=blockfall&mode=solo&difficulty=1-5&lang=de&player=<profil>&ansicht=kacheln|liste|dos
//           difficulty → Start-Level (1→1, 2→3, 3→5, 4→7, 5→9)
//           ansicht → Start-Optik: Kacheln → Comic, Liste → Edel, DOS → DOS
//   Speicher: spielesammlung.v1.blockfall
//     highscores                  Punkte (modus 'klassisch' oder 'ruhig')
//     sterne                      alle gesammelten Sterne
//     fortschritt.sprint          beste Sprint-Zeiten [{ ms, name, datum }]
//     fortschritt.spieler[<id>]   { spiele, reihen, bestePunkte, besteZeit, sterne } pro Profil
//     fortschritt.einstellungen   zuletzt gewählte Einstellungen
//   Zwischenstand: spielesammlung.v1._laufend.blockfall (laufende Partie, siehe storage.js)
//
//  Steuerung (gemeinsame Aktionen aus js/input.js):
//   links/rechts schieben · runter schneller · hoch drehen (rechts herum)
//   extra drehen (links herum) · ok ganz runter · wechseln halten · zurueck Pause
// ============================================================

import { leseStartParameter } from '../../js/launch.js';
import { ladeSpielstand, speichereSpielstand, neuerHighscore, ladeZwischenstand, speichereZwischenstand, loescheZwischenstand, wannGespeichert } from '../../js/storage.js';
import { richteHausknopfEin } from '../../js/hausknopf.js';
import { richteVollbildEin } from '../../js/vollbild.js';
import { beiUnterbrechung } from '../../js/unterbrechung.js';
import { erstelleSteuerung } from '../../js/input.js';
import { profil } from '../../js/profile.js';
import * as R from './regeln.js';
import { OPTIKEN, optikFuerAnsicht } from './optiken.js';
import { spiele, klangAn } from './klang.js';

const start = leseStartParameter();
const GAME_ID = 'blockfall';
const SPIELER = profil(start.player);

const $ = (id) => document.getElementById(id);
const html = (t) => String(t).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const zahl = (n) => n.toLocaleString('de-DE');
const uhr = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const uhrGenau = (ms) => `${uhr(ms)},${Math.floor((ms % 1000) / 100)}`;

// Wie sich die Steuerung anfühlt (für Kinder etwas gemütlicher als bei Profi-Spielen)
const DAS = 180;          // so lange gedrückt halten, bis der Stein von selbst weiterrutscht
const ARR = 55;           // danach: alle 55 ms ein Kästchen
const WEICH = 40;         // „runter“ gedrückt: alle 40 ms eine Reihe
const RAST_ZEIT = 500;    // so lange darf ein Stein am Boden noch geschoben werden
const RAST_MAX = 15;      // … aber höchstens 15-mal neu schieben/drehen
const LOESCH_ZEIT = 320;  // Animation volle Reihen

// ---------- Einstellungen ----------
const stand = ladeSpielstand(GAME_ID);
stand.fortschritt.spieler ??= {};
stand.fortschritt.sprint ??= [];
const einst = {
  modus: 'klassisch',
  startLevel: [1, 1, 3, 5, 7, 9][start.difficulty] ?? 1,
  schatten: true,
  klang: true,
  ...(stand.fortschritt.einstellungen ?? {}),
};
function speichereEinst() {
  stand.fortschritt.einstellungen = { ...einst };
  speichereSpielstand(GAME_ID, stand);
}

// ---------- Zustand ----------
let optik = optikFuerAnsicht(start.ansicht);
let s = R.neuesSpiel({ modus: einst.modus, startLevel: einst.startLevel });
let laeuft = false;       // Partie läuft (auch wenn pausiert)
let pausiert = true;
let countdown = 0;        // ms bis es nach „Weiter“ losgeht
let rast = 0, rastZuege = 0, tiefsteY = 0;
let fallSumme = 0;
let schiebeRichtung = 0, schiebeZeit = 0, schiebeSumme = 0;
let weichSumme = 0;
let loeschZeit = 0;
let zuletzt = 0;
let partikel = [];
let spuren = [];
let wackeln = 0;
let hgLevel = -1;         // für welches Level der Hintergrund gemalt ist

// ============================================================
//  ZEICHNEN
// ============================================================
const schacht = $('schacht');
const sctx = schacht.getContext('2d');
const hg = $('hintergrund');
const hctx = hg.getContext('2d');
const haltenC = $('halten');
const naechsteC = $('naechste');
let g = 30;               // Kästchengröße in Geräte-Pixeln
let dpr = 1;

function passeGroesseAn() {
  dpr = Math.min(3, window.devicePixelRatio || 1);
  const rahmen = $('schacht-rahmen');
  const rand = parseFloat(getComputedStyle(schacht).borderLeftWidth) || 0;
  const b = rahmen.clientWidth - 2 * rand, h = rahmen.clientHeight - 2 * rand;
  // genau 10 × 20 Kästchen, ganzzahlige Pixel → scharfe Kanten
  g = Math.max(8, Math.floor(Math.min(b / R.BREITE, h / (R.HOEHE - R.VERSTECKT)) * dpr));
  schacht.width = g * R.BREITE;
  schacht.height = g * (R.HOEHE - R.VERSTECKT);
  schacht.style.width = `${schacht.width / dpr}px`;
  schacht.style.height = `${schacht.height / dpr}px`;
  for (const c of [haltenC, naechsteC]) {
    c.width = Math.round(c.clientWidth * dpr);
    c.height = Math.round(c.clientHeight * dpr);
  }
  hg.width = Math.round(innerWidth * dpr);
  hg.height = Math.round(innerHeight * dpr);
  hgLevel = -1;
  zeichne();
}

function maleHintergrund() {
  if (hgLevel === s.level) return;
  hgLevel = s.level;
  hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  OPTIKEN[optik].hintergrund(hctx, hg.width / dpr, hg.height / dpr, s.level);
}

/** Einen Stein klein in eine Vorschau malen (mittig in einem Kasten). */
function maleStein(ctx, typ, cx, cy, gg, art = 'fest') {
  const zellen = R.STELLUNGEN[typ][0];
  const xs = zellen.map(([x]) => x), ys = zellen.map(([, y]) => y);
  const bx = Math.max(...xs) - Math.min(...xs) + 1, by = Math.max(...ys) - Math.min(...ys) + 1;
  const ox = cx - (bx * gg) / 2 - Math.min(...xs) * gg, oy = cy - (by * gg) / 2 - Math.min(...ys) * gg;
  for (const [x, y] of zellen) OPTIKEN[optik].zelle(ctx, ox + x * gg, oy + y * gg, gg, typ, art);
}

function zeichneVorschau() {
  const o = OPTIKEN[optik];
  // Halten
  const hc = haltenC.getContext('2d');
  hc.clearRect(0, 0, haltenC.width, haltenC.height);
  if (s.halten) {
    const gg = Math.min(haltenC.width / 5, haltenC.height / 3);
    hc.globalAlpha = s.gehalten ? 0.35 : 1;
    maleStein(hc, s.halten, haltenC.width / 2, haltenC.height / 2, gg);
    hc.globalAlpha = 1;
  }
  // Nächste 3
  const nc = naechsteC.getContext('2d');
  nc.clearRect(0, 0, naechsteC.width, naechsteC.height);
  const fach = naechsteC.height / 3;
  const gg = Math.min(naechsteC.width / 5, fach / 3);
  s.schlange.slice(0, 3).forEach((typ, i) => {
    nc.globalAlpha = i === 0 ? 1 : 0.7;
    maleStein(nc, typ, naechsteC.width / 2, fach * i + fach / 2, i === 0 ? gg : gg * 0.8);
  });
  nc.globalAlpha = 1;
  void o;
}

function zeichne() {
  const o = OPTIKEN[optik];
  maleHintergrund();
  const b = schacht.width, h = schacht.height;
  sctx.save();
  if (wackeln > 0) sctx.translate(Math.round((Math.random() - 0.5) * wackeln * dpr), Math.round((Math.random() - 0.5) * wackeln * dpr));
  sctx.clearRect(-20, -20, b + 40, h + 40);
  o.schacht(sctx, b, h, g);
  const py = (y) => (y - R.VERSTECKT) * g;

  // Spuren vom Fallenlassen
  for (const sp of spuren) {
    const a = 1 - sp.t / 180;
    const v = sctx.createLinearGradient(0, py(sp.von), 0, py(sp.bis + 1));
    v.addColorStop(0, 'rgba(255,255,255,0)');
    v.addColorStop(1, `rgba(255,255,255,${0.28 * a})`);
    sctx.fillStyle = v;
    sctx.fillRect(sp.x * g + g * 0.1, py(sp.von), g * 0.8, (sp.bis - sp.von + 1) * g);
  }

  // liegende Kästchen
  const blinken = s.loeschen && Math.floor(loeschZeit / 70) % 2 === 0;
  for (let y = R.VERSTECKT; y < R.HOEHE; y++) {
    const loesch = s.loeschen?.includes(y);
    if (loesch && loeschZeit > LOESCH_ZEIT * 0.55) {
      sctx.globalAlpha = Math.max(0, 1 - (loeschZeit - LOESCH_ZEIT * 0.55) / (LOESCH_ZEIT * 0.45));
    }
    for (let x = 0; x < R.BREITE; x++) {
      const v = s.feld[y * R.BREITE + x];
      if (v) o.zelle(sctx, x * g, py(y), g, R.TYPEN[v - 1], loesch && blinken ? 'blitz' : 'fest');
    }
    sctx.globalAlpha = 1;
  }

  // Schatten-Stein und fallender Stein
  if (s.stein && !s.ende) {
    if (einst.schatten) {
      const gy = R.geistY(s);
      if (gy !== s.stein.y) {
        for (const [x, y] of R.zellen({ ...s.stein, y: gy })) if (y >= R.VERSTECKT) o.zelle(sctx, x * g, py(y), g, s.stein.typ, 'geist');
      }
    }
    for (const [x, y] of R.zellen(s.stein)) if (y >= R.VERSTECKT) o.zelle(sctx, x * g, py(y), g, s.stein.typ, 'aktiv');
  }

  // Funken
  for (const p of partikel) {
    sctx.globalAlpha = Math.max(0, p.leben);
    sctx.fillStyle = p.farbe;
    const r = p.r * dpr;
    if (optik === 'dos') sctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(r * 1.6), Math.round(r * 1.6));
    else { sctx.beginPath(); sctx.arc(p.x, p.y, r, 0, Math.PI * 2); sctx.fill(); }
  }
  sctx.globalAlpha = 1;
  sctx.restore();

  zeichneVorschau();
  zeigeWerte();
}

let werteVorher = '';
function zeigeWerte() {
  const reihen = s.modus === 'sprint' ? `${s.reihen} / ${R.SPRINT_ZIEL}` : zahl(s.reihen);
  const text = `${s.punkte}|${s.level}|${reihen}|${uhr(s.zeit)}`;
  if (text === werteVorher) return;
  werteVorher = text;
  $('w-punkte').textContent = zahl(s.punkte);
  $('w-level').textContent = s.level;
  $('w-reihen').textContent = reihen;
  $('w-zeit').textContent = uhr(s.zeit);
  $('schacht-rahmen').classList.toggle('gefahr', laeuft && R.stapelHoehe(s) >= 16);
}

function zeigeSpieler() {
  $('spieler').innerHTML = `<span class="avatar" style="--farbe:${html(SPIELER.farbe)}">${html(SPIELER.symbol)}</span><span>${html(SPIELER.name)}</span>`;
}

function zeigeRekord() {
  const m = einst.modus;
  let zeilen = '';
  if (m === 'sprint') {
    zeilen = stand.fortschritt.sprint.slice(0, 3).map((r) => `<li><span>${html(r.name || 'Gast')}</span><b>${uhrGenau(r.ms)}</b></li>`).join('');
  } else {
    zeilen = stand.highscores.filter((r) => r.modus === m).slice(0, 3).map((r) => `<li><span>${html(r.name || 'Gast')}</span><b>${zahl(r.punkte)}</b></li>`).join('');
  }
  $('rekord').innerHTML = `<h2>Rekorde · ${R.MODI[m].name}</h2>${zeilen ? `<ol>${zeilen}</ol>` : '<p class="leise">Noch keine</p>'}`;
}

function jubel(text, klasse = '') {
  const el = $('jubel');
  const zeile = document.createElement('div');
  zeile.className = `jubel-text ${klasse}`;
  zeile.textContent = text;
  el.append(zeile);
  setTimeout(() => zeile.remove(), 1400);
}

function funken(reihen) {
  const farben = OPTIKEN[optik].partikel;
  for (const y of reihen) {
    for (let i = 0; i < 18; i++) {
      partikel.push({
        x: Math.random() * schacht.width,
        y: (y - R.VERSTECKT + 0.5) * g,
        vx: (Math.random() - 0.5) * 0.9 * dpr,
        vy: (-Math.random() * 0.7 - 0.1) * dpr,
        r: 1.5 + Math.random() * 2.5,
        leben: 1,
        farbe: farben[i % farben.length],
      });
    }
  }
}

// ============================================================
//  SPIELABLAUF
// ============================================================
function neuerStein() {
  rast = 0; rastZuege = 0; fallSumme = 0; weichSumme = 0;
  tiefsteY = s.stein?.y ?? 0;
}

/** Nach erfolgreichem Schieben/Drehen: Am Boden gibt es etwas mehr Zeit. */
function bewegt() {
  if (R.amBoden(s) && rastZuege < RAST_MAX) { rast = 0; rastZuege++; }
}

const spielbar = () => laeuft && !pausiert && countdown <= 0 && !s.loeschen && !!s.stein && !s.ende;

function schiebe(dx) {
  if (!spielbar()) return false;
  if (R.schiebe(s, dx)) { bewegt(); spiele('schieben', optik); return true; }
  return false;
}

function drehe(r) {
  if (!spielbar()) return;
  if (R.drehe(s, r)) { bewegt(); spiele('drehen', optik); }
}

function weicherSchritt() {
  if (!spielbar()) return;
  if (R.weicherFall(s)) { fallSumme = 0; neueTiefe(); }
}

function hartRunter() {
  if (!spielbar()) return;
  const vorher = R.zellen(s.stein);
  const weg = R.hartFallen(s);
  if (weg > 0) {
    const xs = new Set(vorher.map(([x]) => x));
    for (const x of xs) {
      const ys = vorher.filter(([xx]) => xx === x).map(([, y]) => y);
      spuren.push({ x, von: Math.max(R.VERSTECKT, Math.min(...ys)), bis: Math.max(...ys) + weg, t: 0 });
    }
  }
  spiele('fallen', optik);
  if (optik === 'comic') wackeln = 4;
  rasteEin();
}

function halte() {
  if (!spielbar()) return;
  if (R.halte(s)) { spiele('halten', optik); neuerStein(); if (s.ende) spielEnde(); }
}

function neueTiefe() {
  if (s.stein && s.stein.y > tiefsteY) { tiefsteY = s.stein.y; rastZuege = 0; }
}

function rasteEin() {
  const e = R.rasteEin(s);
  if (!e) return;
  spiele('landen', optik);
  const n = e.reihen.length;
  if (n) {
    loeschZeit = 0;
    spiele(`reihen${n}`, optik);
    funken(e.reihen);
    const o = OPTIKEN[optik];
    jubel(o.jubel[n], `n${n}`);
    if (e.serie) jubel(optik === 'dos' ? 'SERIE x1.5' : 'Serie! ×1,5', 'klein');
    if (e.kombo > 0) jubel(optik === 'dos' ? `KOMBO ${e.kombo + 1}` : `Kombo ${e.kombo + 1}`, 'klein');
    if (n === 4 && optik !== 'edel') wackeln = 10;
  }
  if (e.ueberLevel) {
    setTimeout(() => { spiele('level', optik); jubel(optik === 'dos' ? `LEVEL ${s.level}` : `Level ${s.level}`, 'level'); }, n ? 350 : 0);
  }
  neuerStein();
  if (s.ende && !s.loeschen) spielEnde();
}

function schritt(dt) {
  // Funken, Spuren, Wackeln laufen immer weiter
  for (const p of partikel) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.0012 * dt * dpr; p.leben -= dt / 900; }
  partikel = partikel.filter((p) => p.leben > 0);
  for (const sp of spuren) sp.t += dt;
  spuren = spuren.filter((sp) => sp.t < 180);
  wackeln = Math.max(0, wackeln - dt * 0.04);

  if (!laeuft || pausiert) return;
  if (countdown > 0) {
    const vorher = Math.ceil(countdown / 1000);
    countdown -= dt;
    const jetzt = Math.ceil(countdown / 1000);
    if (jetzt !== vorher && jetzt > 0) jubel(String(jetzt), 'zahl');
    if (countdown <= 0) jubel(optik === 'dos' ? 'LOS!' : 'Los!', 'zahl');
    return;
  }
  if (s.loeschen) {
    loeschZeit += dt;
    if (loeschZeit >= LOESCH_ZEIT) {
      R.raeumeAuf(s);
      neuerStein();
      if (s.ende) spielEnde();
    }
    return;
  }
  if (!s.stein || s.ende) return;
  s.zeit += dt;

  // seitlich: gedrückt halten → nach kurzer Pause rutscht der Stein weiter
  const richtung = (steuerung.gedrueckt('rechts') ? 1 : 0) - (steuerung.gedrueckt('links') ? 1 : 0);
  if (richtung !== schiebeRichtung) { schiebeRichtung = richtung; schiebeZeit = 0; schiebeSumme = 0; }
  if (richtung) {
    schiebeZeit += dt;
    if (schiebeZeit > DAS) {
      schiebeSumme += dt;
      while (schiebeSumme >= ARR) { schiebeSumme -= ARR; if (!schiebe(richtung)) { schiebeSumme = 0; break; } }
    }
  }

  // schneller fallen, solange „runter“ gedrückt ist
  if (steuerung.gedrueckt('runter')) {
    weichSumme += dt;
    while (weichSumme >= WEICH) { weichSumme -= WEICH; if (!R.weicherFall(s)) { weichSumme = 0; break; } fallSumme = 0; neueTiefe(); }
  } else weichSumme = 0;

  // Schwerkraft
  fallSumme += dt;
  const takt = R.fallZeit(s.level);
  while (fallSumme >= takt) {
    fallSumme -= takt;
    if (!R.fallEins(s)) { fallSumme = 0; break; }
    neueTiefe();
  }

  // Am Boden: kurz warten, dann einrasten
  if (R.amBoden(s)) {
    rast += dt;
    if (rast >= RAST_ZEIT || rastZuege >= RAST_MAX) rasteEin();
  } else rast = 0;
}

function schleife(t) {
  const dt = Math.min(50, t - (zuletzt || t));
  zuletzt = t;
  schritt(dt);
  zeichne();
  requestAnimationFrame(schleife);
}

// ============================================================
//  START, PAUSE, ENDE, ZWISCHENSTAND
// ============================================================
function neuesSpiel() {
  s = R.neuesSpiel({ modus: einst.modus, startLevel: einst.startLevel });
  laeuft = true;
  pausiert = false;
  countdown = 0;
  partikel = []; spuren = [];
  neuerStein();
  hgLevel = -1;
  schliesseEbene();
  zeigeRekord();
  merkeZwischenstand();
}

function pause() {
  if (!laeuft || s.ende || pausiert) return;
  pausiert = true;
  merkeZwischenstand();
  zeigePause();
}

function weiter() {
  schliesseEbene();
  pausiert = false;
  countdown = 3000;
  jubel('3', 'zahl');
}

function merkeZwischenstand() {
  if (!laeuft) return;
  if (s.ende) { loescheZwischenstand(GAME_ID); return; }
  speichereZwischenstand(GAME_ID, { s }, SPIELER.id);
}

function setzeFort(z) {
  s = z.daten.s;
  if (s.loeschen) R.raeumeAuf(s);
  einst.modus = s.modus;
  laeuft = true;
  neuerStein();
  hgLevel = -1;
  zeigeRekord();
  weiter();
}

function sterneFuer() {
  if (s.modus === 'sprint') {
    if (s.ende?.grund !== 'geschafft') return 0;
    return s.zeit < 90000 ? 3 : s.zeit < 180000 ? 2 : 1;
  }
  const grenzen = s.modus === 'ruhig' ? [10, 25, 50] : [10, 30, 60];
  return grenzen.filter((x) => s.reihen >= x).length;
}

function spielEnde() {
  if (!laeuft) return;
  laeuft = false;
  pausiert = true;
  const sterne = sterneFuer();
  const name = SPIELER.gast ? '' : SPIELER.name;
  let rekord = false;

  if (s.modus === 'sprint') {
    if (s.ende.grund === 'geschafft') {
      const liste = stand.fortschritt.sprint;
      rekord = !liste.length || s.zeit < liste[0].ms;
      liste.push({ ms: Math.round(s.zeit), name, datum: new Date().toISOString().slice(0, 10) });
      liste.sort((a, b) => a.ms - b.ms);
      stand.fortschritt.sprint = liste.slice(0, 10);
    }
  } else if (s.punkte > 0) {
    const bisher = stand.highscores.filter((r) => r.modus === s.modus)[0]?.punkte ?? 0;
    rekord = s.punkte > bisher;
    const neu = neuerHighscore(GAME_ID, { punkte: s.punkte, name, modus: s.modus, schwierigkeit: s.startLevel });
    stand.highscores = neu.highscores;
  }
  stand.sterne += sterne;
  if (!SPIELER.gast) {
    const st = (stand.fortschritt.spieler[SPIELER.id] ??= { spiele: 0, reihen: 0, bestePunkte: 0, besteZeit: null, sterne: 0 });
    st.spiele++;
    st.reihen += s.reihen;
    st.sterne += sterne;
    if (s.modus !== 'sprint') st.bestePunkte = Math.max(st.bestePunkte, s.punkte);
    else if (s.ende.grund === 'geschafft') st.besteZeit = st.besteZeit ? Math.min(st.besteZeit, Math.round(s.zeit)) : Math.round(s.zeit);
  }
  speichereSpielstand(GAME_ID, stand);
  loescheZwischenstand(GAME_ID);
  zeigeRekord();
  spiele(s.ende.grund === 'geschafft' || rekord ? 'geschafft' : 'ende', optik);
  setTimeout(() => zeigeEnde(sterne, rekord), 700);
}

// ============================================================
//  BILDSCHIRME
// ============================================================
let ebeneNeu = null;
function zeigeEbene(zeichner) {
  ebeneNeu = zeichner;
  $('ebene').hidden = false;
  zeichner();
  ($('ebene').querySelector('[data-start]') ?? $('ebene').querySelector('button'))?.focus({ preventScroll: true });
}
function schliesseEbene() {
  $('ebene').hidden = true;
  $('ebene').innerHTML = '';
  ebeneNeu = null;
}

const wahl = (gruppe, wert, aktiv, text) => `<button type="button" class="wahl" data-gruppe="${gruppe}" data-wert="${html(wert)}" aria-pressed="${aktiv}">${text}</button>`;
const schalter = (name, an, text) => `<button type="button" class="schalter" data-schalter="${name}" aria-pressed="${an}"><span class="knubbel"></span>${text}</button>`;
const sternZeile = (n) => [1, 2, 3].map((i) => `<span class="${i <= n ? '' : 'leer'}">★</span>`).join('');

const STEUER_HILFE = `
  <ul class="hilfe-liste">
    <li><b>Wischen</b> nach links/rechts: schieben</li>
    <li><b>Tippen</b> aufs Feld: drehen</li>
    <li><b>Schnell nach unten wischen:</b> fallen lassen</li>
    <li><b>Nach oben wischen:</b> Stein halten</li>
    <li class="tastatur">Tastatur: ← → schieben · ↑ / X drehen · ↓ schneller · Leertaste fallen · C halten · Esc Pause</li>
  </ul>`;

function zeigeEinstellungen() {
  zeigeEbene(() => {
    const m = einst.modus;
    const stufen = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((l) => wahl('level', l, einst.startLevel === l, l)).join('');
    $('ebene').innerHTML = `
      <div class="karte einstellungen">
        <h1>Blockfall</h1>
        <div class="spalten">
          <div>
            <h3>Spielart</h3>
            <div class="reihe">${Object.entries(R.MODI).map(([id, d]) => wahl('modus', id, m === id, d.name)).join('')}</div>
            <p class="erklaerung">${R.MODI[m].text}</p>
            <h3>Start-Level <span class="leise">(Tempo)</span></h3>
            <div class="reihe stufen">${stufen}</div>
            <h3>Hilfen</h3>
            <div class="reihe">${schalter('schatten', einst.schatten, 'Landeplatz zeigen')}${schalter('klang', einst.klang, 'Ton')}</div>
          </div>
          <div>
            <h3>So geht's</h3>
            ${STEUER_HILFE}
          </div>
        </div>
        <div class="reihe unten">
          <button type="button" class="knopf gross neben" data-aktion="sammlung">Zur Spielesammlung</button>
          <button type="button" class="knopf gross haupt" data-aktion="start" data-start>▶ Los geht's</button>
        </div>
      </div>`;
  });
}

function zeigePause() {
  zeigeEbene(() => {
    $('ebene').innerHTML = `
      <div class="karte pause">
        <h1>${optik === 'dos' ? '** PAUSE **' : 'Pause'}</h1>
        <p class="werte-zeile">${R.MODI[s.modus].name} · Level ${s.level} · ${zahl(s.punkte)} Punkte · ${s.reihen} Reihen</p>
        ${STEUER_HILFE}
        <div class="reihe unten">
          <button type="button" class="knopf gross neben" data-aktion="einstellungen">Neues Spiel</button>
          <button type="button" class="knopf gross haupt" data-aktion="weiter" data-start>▶ Weiterspielen</button>
        </div>
      </div>`;
  });
}

function zeigeWeiterFrage(z) {
  const d = z.daten.s;
  zeigeEbene(() => {
    $('ebene').innerHTML = `
      <div class="karte weiter-frage">
        <h1>Weiterspielen?</h1>
        <p class="werte-zeile">${R.MODI[d.modus]?.name ?? ''} · Level ${d.level} · ${zahl(d.punkte)} Punkte · ${d.reihen} Reihen</p>
        <p class="leise">Das Spiel wurde ${wannGespeichert(z.gespeichert)} gemerkt.</p>
        <div class="reihe unten">
          <button type="button" class="knopf gross neben" data-aktion="verwerfen">Neues Spiel</button>
          <button type="button" class="knopf gross haupt" data-aktion="fortsetzen" data-start>▶ Weiterspielen</button>
        </div>
      </div>`;
  });
}

function zeigeEnde(sterne, rekord) {
  const geschafft = s.ende?.grund === 'geschafft';
  const titel = s.modus === 'sprint'
    ? (geschafft ? (optik === 'dos' ? 'GESCHAFFT!' : 'Geschafft!') : (optik === 'dos' ? 'GAME OVER' : 'Oh, voll!'))
    : (optik === 'dos' ? 'GAME OVER' : 'Spiel vorbei');
  zeigeEbene(() => {
    $('ebene').innerHTML = `
      <div class="karte ende">
        <h1>${titel}</h1>
        <p class="gewonnen-sterne">${sternZeile(sterne)}</p>
        ${rekord ? `<p class="neuer-rekord">${optik === 'dos' ? '*** NEUER REKORD ***' : 'Neuer Rekord!'}</p>` : ''}
        <dl class="ergebnis">
          ${s.modus === 'sprint' && geschafft ? `<dt>Zeit</dt><dd>${uhrGenau(s.zeit)}</dd>` : `<dt>Punkte</dt><dd>${zahl(s.punkte)}</dd>`}
          <dt>Reihen</dt><dd>${s.reihen}</dd>
          <dt>Level</dt><dd>${s.level}</dd>
          <dt>4 auf einmal</dt><dd>${s.vierer}×</dd>
        </dl>
        <div class="reihe unten">
          <button type="button" class="knopf gross neben" data-aktion="einstellungen">Einstellungen</button>
          <button type="button" class="knopf gross haupt" data-aktion="start" data-start>▶ Nochmal</button>
        </div>
      </div>`;
  });
}

$('ebene').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.gruppe) {
    if (b.dataset.gruppe === 'modus') einst.modus = b.dataset.wert;
    if (b.dataset.gruppe === 'level') einst.startLevel = Number(b.dataset.wert);
    speichereEinst();
    zeigeRekord();
    const { gruppe, wert } = b.dataset;
    ebeneNeu?.();
    $('ebene').querySelector(`[data-gruppe="${gruppe}"][data-wert="${CSS.escape(wert)}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (b.dataset.schalter) {
    const n = b.dataset.schalter;
    einst[n] = !einst[n];
    if (n === 'klang') { klangAn(einst.klang); zeigeTon(); }
    speichereEinst();
    b.setAttribute('aria-pressed', String(einst[n]));
    return;
  }
  const a = b.dataset.aktion;
  if (a === 'start') neuesSpiel();
  else if (a === 'weiter') weiter();
  else if (a === 'einstellungen') { if (laeuft && !s.ende) { laeuft = false; loescheZwischenstand(GAME_ID); } zeigeEinstellungen(); }
  else if (a === 'sammlung') zurSammlung();
  else if (a === 'fortsetzen') { const z = ladeZwischenstand(GAME_ID); if (z) setzeFort(z); else zeigeEinstellungen(); }
  else if (a === 'verwerfen') { loescheZwischenstand(GAME_ID); zeigeEinstellungen(); }
});

// ============================================================
//  BEDIENUNG
// ============================================================
const steuerung = erstelleSteuerung({
  // Gamepad: A ganz runter, X rechts drehen, B links drehen, Y/LB/RB halten, Start Pause
  padBelegung: { 0: 'ok', 1: 'extra', 2: 'hoch', 3: 'wechseln' },
  tastenBelegung: { KeyZ: 'extra', KeyY: 'extra', ShiftLeft: 'wechseln', ShiftRight: 'wechseln', KeyP: 'zurueck' },
});

const menueOffen = () => !$('ebene').hidden;

function menueBewegen(richtung) {
  const knoepfe = [...$('ebene').querySelectorAll('button:not([disabled])')];
  if (!knoepfe.length) return;
  const jetzt = document.activeElement;
  const i = knoepfe.indexOf(jetzt);
  if (i < 0) { knoepfe[0].focus(); return; }
  // nächster Knopf in der gewünschten Richtung (nach Lage auf dem Bildschirm)
  const r0 = jetzt.getBoundingClientRect();
  const mitte = (r) => [r.left + r.width / 2, r.top + r.height / 2];
  const [x0, y0] = mitte(r0);
  let bester = null, besterWert = Infinity;
  for (const k of knoepfe) {
    if (k === jetzt) continue;
    const [x, y] = mitte(k.getBoundingClientRect());
    const dx = x - x0, dy = y - y0;
    const passt = { links: dx < -4 && Math.abs(dy) < r0.height, rechts: dx > 4 && Math.abs(dy) < r0.height, hoch: dy < -4, runter: dy > 4 }[richtung];
    if (!passt) continue;
    const wert = richtung === 'links' || richtung === 'rechts' ? Math.abs(dx) + Math.abs(dy) * 3 : Math.abs(dy) * 3 + Math.abs(dx);
    if (wert < besterWert) { besterWert = wert; bester = k; }
  }
  bester?.focus({ preventScroll: true });
}

steuerung.bei('links', () => (menueOffen() ? menueBewegen('links') : schiebe(-1)));
steuerung.bei('rechts', () => (menueOffen() ? menueBewegen('rechts') : schiebe(1)));
steuerung.bei('runter', () => (menueOffen() ? menueBewegen('runter') : weicherSchritt()));
steuerung.bei('hoch', () => (menueOffen() ? menueBewegen('hoch') : drehe(1)));
steuerung.bei('extra', () => { if (!menueOffen()) drehe(-1); });
steuerung.bei('wechseln', () => { if (!menueOffen()) halte(); });
steuerung.bei('ok', () => {
  if (menueOffen()) document.activeElement?.closest('.ebene button')?.click();
  else hartRunter();
});
steuerung.bei('zurueck', () => {
  if (!menueOffen()) { pause(); return; }
  if (laeuft && pausiert && !s.ende && $('ebene').querySelector('[data-aktion="weiter"]')) weiter();
});

// Touch-Knöpfe: gedrückt halten wie eine Taste
for (const k of document.querySelectorAll('#touch [data-aktion]')) {
  const a = k.dataset.aktion;
  const los = () => steuerung.loslassen(a);
  k.addEventListener('pointerdown', (e) => { e.preventDefault(); k.setPointerCapture?.(e.pointerId); steuerung.druecke(a); });
  k.addEventListener('pointerup', los);
  k.addEventListener('pointercancel', los);
  k.addEventListener('lostpointercapture', los);
  k.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Wischen und Tippen direkt auf dem Spielfeld
let wisch = null;
const rahmen = $('schacht-rahmen');
rahmen.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  rahmen.setPointerCapture?.(e.pointerId);
  wisch = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), bewegt: false, runter: 0 };
  zeigeTouch();
});
rahmen.addEventListener('pointermove', (e) => {
  if (!wisch || e.pointerId !== wisch.id) return;
  const zelle = g / dpr;
  const dx = e.clientX - wisch.x;
  if (Math.abs(dx) >= zelle * 0.9) {
    const n = Math.trunc(dx / (zelle * 0.9));
    for (let i = 0; i < Math.abs(n); i++) schiebe(Math.sign(n));
    wisch.x += n * zelle * 0.9;
    wisch.bewegt = true;
  }
  const dy = e.clientY - wisch.y;
  if (dy >= zelle) {
    // langsam nach unten ziehen = Reihe für Reihe
    const n = Math.floor(dy / zelle);
    const schnell = (e.clientY - wisch.y0) / Math.max(1, performance.now() - wisch.t0) > 1.1;
    if (!schnell) for (let i = 0; i < n; i++) weicherSchritt();
    wisch.y += n * zelle;
    wisch.bewegt = true;
  }
  if (Math.abs(e.clientY - wisch.y0) > zelle * 0.6) wisch.bewegt = true;
});
function wischEnde(e) {
  if (!wisch || e.pointerId !== wisch.id) return;
  const dauer = performance.now() - wisch.t0;
  const dy = e.clientY - wisch.y0, dx = e.clientX - wisch.x0;
  const zelle = g / dpr;
  if (dy > zelle * 2 && dy > Math.abs(dx) * 1.5 && dy / dauer > 0.7) hartRunter();
  else if (dy < -zelle * 2 && -dy > Math.abs(dx) * 1.5) halte();
  else if (!wisch.bewegt && dauer < 350) drehe(1);
  wisch = null;
}
rahmen.addEventListener('pointerup', wischEnde);
rahmen.addEventListener('pointercancel', () => { wisch = null; });

// Touch-Knöpfe nur zeigen, wenn das Gerät einen Touchscreen hat
function zeigeTouch() {
  const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  if (touch && $('touch').hidden) { $('touch').hidden = false; document.body.classList.add('mit-touch'); passeGroesseAn(); }
}

// ---------- Kopfleiste ----------
function setzeOptik(neu) {
  optik = neu;
  document.body.className = `optik-${optik}${$('touch').hidden ? '' : ' mit-touch'}`;
  document.querySelectorAll('[data-optik]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.optik === optik)));
  $('titel').textContent = optik === 'dos' ? 'BLOCKFALL.EXE' : 'Blockfall';
  passeGroesseAn();   // Rahmenbreite ist je Optik anders
  if (menueOffen()) {
    const fokus = document.activeElement?.dataset?.aktion;
    ebeneNeu?.();
    if (fokus) $('ebene').querySelector(`[data-aktion="${fokus}"]`)?.focus({ preventScroll: true });
  }
}
document.querySelectorAll('[data-optik]').forEach((b) => b.addEventListener('click', () => { setzeOptik(b.dataset.optik); b.blur(); }));

function zeigeTon() { $('ton-knopf').setAttribute('aria-pressed', String(einst.klang)); }
$('ton-knopf').addEventListener('click', (e) => {
  einst.klang = !einst.klang;
  klangAn(einst.klang);
  zeigeTon();
  speichereEinst();
  e.currentTarget.blur();
  const sch = $('ebene').querySelector('[data-schalter="klang"]');
  sch?.setAttribute('aria-pressed', String(einst.klang));
});
$('pause-knopf').addEventListener('click', (e) => {
  e.currentTarget.blur();
  if (laeuft && !s.ende) { if (pausiert && menueOffen()) weiter(); else pause(); } else if (!menueOffen()) zeigeEinstellungen();
});

// App gewechselt / Bildschirm aus → Pause
beiUnterbrechung(() => pause());

// ---------- Los ----------
const zurSammlung = richteHausknopfEin($('haus'), { speichern: merkeZwischenstand });
richteVollbildEin($('vollbild'));
klangAn(einst.klang);
zeigeTon();
zeigeSpieler();
zeigeRekord();
zeigeTouch();
setzeOptik(optik);
new ResizeObserver(passeGroesseAn).observe($('schacht-rahmen'));
addEventListener('resize', passeGroesseAn);
passeGroesseAn();
const offen = ladeZwischenstand(GAME_ID);
if (offen?.daten?.s?.feld) zeigeWeiterFrage(offen); else zeigeEinstellungen();
requestAnimationFrame(schleife);
