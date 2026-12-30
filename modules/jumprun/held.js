// ============================================================
//  JUMP & RUN – der Held: Bewegung, Ausrüstung und Zeichnung
//
//  Ausrüstung (getrennt):
//    ruestung  true/false  – Helm, Panzer, Schild und Schwert
//    bogen     0 / 1 / 2   – kein Bogen / Bogen / Dreifachpfeil
//    waffe     'schwert' | 'bogen'  – was die Extra-Taste gerade benutzt
//  Ein Treffer kostet zuerst ein Herz – die Ausrüstung bleibt. Erst wenn
//  alle Herzen weg sind, kostet ein Treffer das Teil, das gerade aktiv ist
//  (danach automatischer Wechsel aufs andere). Ohne Herzen und ohne
//  Ausrüstung ist das Level verloren.
// ============================================================

import { T, bewege, stichtDistel, feld, istFest, istEinweg } from './welt.js';
import { UMRISS, fuelle, kreis, ellipse, rundesRechteck, glied, auge, bodenSchatten, pfeilForm } from './zeichnen.js';

export const STUFEN = [
  { name: 'Junge', kurz: 'Ohne Ausrüstung' },
  { name: 'Ritter', kurz: 'Rüstung, Schild & Schwert' },
  { name: 'Bogenschütze', kurz: 'Rüstung & Bogen' },
  { name: 'Meisterschütze', kurz: 'Rüstung & Dreifachpfeil' },
];

const LAUF = 330;
const BESCHL_BODEN = 2400;
const BESCHL_LUFT = 1500;
const REIBUNG = 2800;
export const SCHWERKRAFT = 2500;
const SPRUNG = 930;
const MAX_FALL = 1000;
const KOYOTE = 0.1;               // kurz nach der Kante darf man noch springen
const PUFFER = 0.13;              // Sprung kurz vor der Landung wird gemerkt
const DREH = 0.36;                // Dauer der Drehung beim Doppelsprung

/** Ist knapp unter den Füßen Boden? Dann lieber normal springen statt Doppelsprung. */
function bodenNah(h, welt) {
  if (h.vy < 150) return false;
  const fy = Math.floor((h.y + h.h + 26) / T);
  for (const fx of [Math.floor((h.x + 2) / T), Math.floor((h.x + h.w - 2) / T)]) {
    const c = feld(welt, fx, fy);
    if (istFest(c) || istEinweg(c)) return true;
  }
  return false;
}

/** Stufe 0–3 (für Vorschaubilder) in Ausrüstung umrechnen. */
export function ausStufe(stufe) {
  return { ruestung: stufe >= 1, bogen: Math.max(0, stufe - 1), waffe: stufe >= 2 ? 'bogen' : 'schwert' };
}

/** Gesamtstufe 0–3 aus der Ausrüstung (für Anzeige). */
export const stufeVon = (h) => (h.ruestung ? 1 : 0) + h.bogen;

/** So lange dauert ein Waffenwechsel (Sekunden). Hier an einer Stelle änderbar. */
export const WECHSEL_DAUER = 0.35;

export function neuerHeld(start, ausruestung = {}) {
  return {
    x: start.x - 15, y: start.y - 60, w: 30, h: 60,
    vx: 0, vy: 0, blick: 1, amBoden: false,
    ruestung: false, bogen: 0, waffe: 'schwert', ...ausruestung,
    schlaege: [], schwertPause: 0, schuesse: [], bogenPause: 0,
    unverwundbar: 0, koyote: 0, sprungPuffer: 0,
    phase: 0, angriff: 0, schuss: 0, schussPause: 0, schild: null,
    tot: false, todZeit: 0, lande: 0, blinzeln: 2, getroffen: 0, doppel: false, dreh: 0, schweben: 0,
  };
}

/** Ein Schritt der Spielphysik für den Helden. */
export function bewegeHeld(h, steuer, welt, dt, spiel) {
  h.unverwundbar = Math.max(0, h.unverwundbar - dt);
  h.angriff = Math.max(0, h.angriff - dt);
  h.schuss = Math.max(0, h.schuss - dt);
  h.schussPause = Math.max(0, h.schussPause - dt);
  h.schwertPause = Math.max(0, h.schwertPause - dt);
  h.bogenPause = Math.max(0, (h.bogenPause ?? 0) - dt);
  h.sprungPuffer = Math.max(0, h.sprungPuffer - dt);
  h.lande = Math.max(0, h.lande - dt);
  h.blinzeln -= dt;
  if (h.blinzeln < -0.12) h.blinzeln = 2 + Math.random() * 2.5;
  if (h.wechsel > 0) {
    h.wechsel = Math.max(0, h.wechsel - dt);
    if (h.wechsel === 0) wechselFertig(h, spiel);
  }

  if (h.tot) {
    h.todZeit += dt;
    if (h.todZeit > 0.45) { h.vy = Math.min(MAX_FALL, h.vy + SCHWERKRAFT * 0.8 * dt); h.y += h.vy * dt; }
    return;
  }

  // Klettern am Seil: davor stehen und Hoch halten
  const seil = seilBeimHelden(h, welt);
  if (h.klettert && !seil) h.klettert = false;
  h.seilPause = Math.max(0, (h.seilPause ?? 0) - dt);
  if (!h.klettert && seil && steuer.gedrueckt('hoch') && h.angriff <= 0 && h.seilPause <= 0) {
    h.klettert = true; h.vx = 0; h.vy = 0; h.schweben = 0;
  }
  if (h.klettert) { klettern(h, steuer, welt, dt, spiel, seil); return; }
  if (imWasser(h, welt)) { h.taucher = true; schwimmen(h, steuer, welt, dt, spiel); h.warImWasser = true; return; }
  if (h.warImWasser) {
    // Aus dem Wasser auftauchen: kräftiger Schwung über die Wasserkante
    h.warImWasser = false;
    if (h.vy < 0) h.vy = Math.min(h.vy, -760);
    spiel.staub(h.x + h.w / 2, welt.def.wasserlinie * T, 8, 'rgba(255,255,255,.9)');
  }
  if (welt.def.wasser) h.taucher = false;

  // Schild-Taste (nur mit Rüstung): Mit dem Bogen in der Hand wird erst aufs Schwert gewechselt.
  // Richtung: hoch = über den Kopf, hoch + Seite = schräg nach oben, sonst nach vorn.
  // Am Boden bleibt Theo dabei stehen (dreht sich nur um), in der Luft fliegt er weiter, ohne zu lenken.
  const schildTaste = steuer.gedrueckt('schild') && h.ruestung;
  if (schildTaste && !h.schildVorher && h.waffe === 'bogen' && !(h.wechsel > 0)) starteWechsel(h, 'schwert', false);
  h.schildVorher = schildTaste;
  h.schild = null;
  h.zieltHoch = false;
  h.ziel = null;
  const seite = steuer.gedrueckt('rechts') || steuer.gedrueckt('links');
  const blickRichtung = steuer.gedrueckt('hoch') ? (seite ? 'schraeg' : 'oben') : steuer.gedrueckt('runter') ? 'unten' : 'vorn';
  h.richtung = blickRichtung;
  const schildAn = schildTaste && h.waffe === 'schwert' && !(h.wechsel > 0) && h.angriff <= 0;
  if (schildAn) h.schild = blickRichtung === 'unten' ? 'vorn' : blickRichtung;
  else if (h.waffe === 'bogen' && h.bogen > 0 && (blickRichtung === 'oben' || blickRichtung === 'schraeg')) {
    h.ziel = blickRichtung;
    h.zieltHoch = true;
  }

  // Laufen
  let richtung = (steuer.gedrueckt('rechts') ? 1 : 0) - (steuer.gedrueckt('links') ? 1 : 0);
  const ziel = richtung * LAUF;
  if (schildTaste && h.ruestung) {
    // Schild-Taste gehalten: am Boden abbremsen und stehen (nur umdrehen), in der Luft weiterfliegen
    if (h.amBoden) {
      if (richtung) h.blick = richtung;
      const r = REIBUNG * 1.3 * dt;
      h.vx = Math.abs(h.vx) <= r ? 0 : h.vx - Math.sign(h.vx) * r;
    }
  } else if (richtung) {
    h.blick = richtung;
    const b = h.amBoden ? BESCHL_BODEN : BESCHL_LUFT;
    h.vx += Math.sign(ziel - h.vx) * Math.min(Math.abs(ziel - h.vx), b * dt * (Math.sign(ziel) !== Math.sign(h.vx) ? 1.6 : 1));
  } else {
    const r = (h.amBoden ? REIBUNG : REIBUNG * 0.35) * dt;
    h.vx = Math.abs(h.vx) <= r ? 0 : h.vx - Math.sign(h.vx) * r;
  }

  // Springen
  h.koyote = h.amBoden ? KOYOTE : Math.max(0, h.koyote - dt);
  if (h.amBoden) h.doppel = false;
  h.dreh = Math.max(0, h.dreh - dt);
  if (h.sprungPuffer > 0 && h.koyote > 0) {
    h.vy = -SPRUNG - Math.abs(h.vx) * 0.12;
    h.koyote = 0; h.sprungPuffer = 0; h.amBoden = false;
    spiel.klang('sprung');
    spiel.staub(h.x + h.w / 2, h.y + h.h, 4);
  } else if (h.sprungPuffer > 0 && !h.doppel && !bodenNah(h, welt)) {
    // Doppelsprung: einmal in der Luft nochmal abstoßen
    h.vy = -SPRUNG * 0.88;
    h.doppel = true; h.sprungPuffer = 0; h.dreh = DREH;
    spiel.klang('doppel');
    spiel.staub(h.x + h.w / 2, h.y + h.h, 6, '#e9f6ff');
  }
  // Wer den Knopf früher loslässt, springt weniger hoch
  const halten = steuer.gedrueckt('ok') && h.vy < 0;
  h.vy = Math.min(MAX_FALL, h.vy + SCHWERKRAFT * (halten ? 1 : 2.4) * dt);
  // Pusteblumen-Schirm: langsam hinabschweben
  if (h.schweben > 0) {
    h.schweben = h.amBoden && h.vy >= 0 ? 0 : h.schweben - dt;
    // Sprungtaste gedrückt halten = ganz langsam sinken und weit treiben
    const grenze = steuer.gedrueckt('ok') ? 70 : 220;
    if (h.vy > grenze) h.vy = grenze;
  }

  const warAmBoden = h.amBoden;
  const fallVorher = h.vy;
  const r = bewege(h, welt, h.vx * dt, h.vy * dt);
  if (r.wand) h.vx = 0;
  h.amBoden = r.boden;
  if (r.boden) {
    if (!warAmBoden && fallVorher > 500) { h.lande = 0.14; spiel.staub(h.x + h.w / 2, h.y + h.h, 6); }
    h.vy = 0;
  }
  if (r.decke) { h.vy = Math.max(60, -h.vy * 0.1); spiel.kisteGestossen(r.decke.fx, r.decke.fy); }

  // Laufanimation
  h.phase += Math.abs(h.vx) * dt * 0.042;

  // Ins Loch gefallen? Auf Distel getreten?
  if (h.y > welt.pxHoehe + 40) spiel.heldStirbt(true);
  else if (stichtDistel(h, welt)) spiel.heldGetroffen();
}

/** Offenes Seil, vor dem der Held gerade hängt oder steht (oder null). */
function seilBeimHelden(h, welt) {
  const mitte = h.x + h.w / 2;
  for (const s of welt.seile ?? []) {
    if (!s.offen || s.laenge < s.unten - s.oben - 2) continue;
    if (Math.abs(mitte - s.x) < 20 && h.y + h.h > s.oben - 2 && h.y < s.unten) return s;
  }
  return null;
}

/** Unterwasser: Springen = Schwimmzug (beliebig oft), Hoch/Runter = auf- und abtauchen, langsames Sinken. */
/** Ist der Held im Wasser? (Ganzes Level unter Wasser, oder unterhalb der Wasserlinie.) */
export function imWasser(h, welt) {
  if (!welt.def.wasser) return false;
  return welt.def.wasserlinie == null || h.y + h.h * 0.5 > welt.def.wasserlinie * T;
}

function schwimmen(h, steuer, welt, dt, spiel) {
  h.zieltHoch = false; h.ziel = null; h.richtung = 'vorn'; h.doppel = false; h.schweben = 0;
  // Schild geht auch unter Wasser (z. B. gegen Kugelfische); man schwimmt damit nur langsam
  const schildTaste = steuer.gedrueckt('schild') && h.ruestung;
  if (schildTaste && !h.schildVorher && h.waffe === 'bogen' && !(h.wechsel > 0)) starteWechsel(h, 'schwert', false);
  h.schildVorher = schildTaste;
  const seite = steuer.gedrueckt('rechts') || steuer.gedrueckt('links');
  h.schild = schildTaste && h.waffe === 'schwert' && !(h.wechsel > 0) && h.angriff <= 0
    ? (steuer.gedrueckt('hoch') ? (seite ? 'schraeg' : 'oben') : 'vorn') : null;
  if (!h.schild) h.richtung = steuer.gedrueckt('hoch') ? (seite ? 'schraeg' : 'oben') : steuer.gedrueckt('runter') ? 'unten' : 'vorn';
  if (h.waffe === 'bogen' && h.bogen > 0 && steuer.gedrueckt('hoch')) { h.ziel = seite ? 'schraeg' : 'oben'; h.zieltHoch = true; }
  const richtung = (steuer.gedrueckt('rechts') ? 1 : 0) - (steuer.gedrueckt('links') ? 1 : 0);
  const tempo = h.schild ? 110 : 240;
  if (richtung) {
    h.blick = richtung;
    h.vx += Math.sign(richtung * tempo - h.vx) * Math.min(Math.abs(richtung * tempo - h.vx), 900 * dt);
  } else h.vx -= Math.sign(h.vx) * Math.min(Math.abs(h.vx), 500 * dt);
  if (h.sprungPuffer > 0) {
    h.vy = Math.min(h.vy, -360); h.sprungPuffer = 0; h.dreh = 0;
    spiel.klang('sprung');
    spiel.staub(h.x + h.w / 2, h.y + h.h, 3, 'rgba(255,255,255,.8)');
  }
  if (steuer.gedrueckt('hoch')) h.vy = Math.max(-230, h.vy - 1100 * dt);
  else if (steuer.gedrueckt('runter')) h.vy = Math.min(280, h.vy + 1100 * dt);
  else h.vy = Math.min(200, h.vy + (h.vy < 0 ? 700 : 240) * dt);   // sinken, nach und nach etwas schneller
  const r = bewege(h, welt, h.vx * dt, h.vy * dt);
  if (r.wand) h.vx = 0;
  h.amBoden = r.boden;
  if (r.boden) h.vy = 0;
  if (r.decke) { h.vy = 60; spiel.kisteGestossen(r.decke.fx, r.decke.fy); }
  h.phase += (Math.abs(h.vx) + Math.abs(h.vy) * 0.5) * dt * 0.03;
  if (stichtDistel(h, welt)) spiel.heldGetroffen();
}

const KLETTER = 230;
function klettern(h, steuer, welt, dt, spiel, seil) {
  h.schild = null; h.zieltHoch = false; h.ziel = null; h.richtung = 'vorn'; h.doppel = false; h.amBoden = false;
  const richtung = (steuer.gedrueckt('rechts') ? 1 : 0) - (steuer.gedrueckt('links') ? 1 : 0);
  // Springen oder zur Seite: loslassen
  if (h.sprungPuffer > 0) {
    h.klettert = false; h.sprungPuffer = 0; h.seilPause = 0.35;   // nicht sofort wieder ans Seil
    h.vy = -SPRUNG * 0.9; h.vx = richtung * LAUF; if (richtung) h.blick = richtung;
    spiel.klang('sprung');
    return;
  }
  if (richtung) {
    h.klettert = false; h.blick = richtung;
    h.vx = richtung * 180; h.vy = h.y + h.h <= seil.oben + 6 ? -260 : 0;   // oben: kleiner Hopser auf den Absatz
    return;
  }
  const dy = (steuer.gedrueckt('runter') ? 1 : 0) - (steuer.gedrueckt('hoch') ? 1 : 0);
  h.x += (seil.x - h.w / 2 - h.x) * Math.min(1, dt * 18);
  h.vx = 0; h.vy = dy * KLETTER;
  const r = bewege(h, welt, 0, h.vy * dt);
  if (h.y + h.h < seil.oben) h.y = seil.oben - h.h;          // oben am Haken ist Schluss
  if (r.boden && dy > 0) { h.klettert = false; h.amBoden = true; }
  h.phase += Math.abs(h.vy) * dt * 0.05;
}

/** Abkühlung (Normal/Hardcore): höchstens 3 Schläge bzw. Schüsse in 2 Sekunden,
 *  sonst 1,5 Sekunden Pause. Im leichten Modus aus. Gilt für Schwert UND Bogen. */
export const SCHWERT = { schlaege: 3, fenster: 2, pause: 1.5, an: true };
export function abkuehlungAn(an) { SCHWERT.an = an; }

/** Wie viele Schläge/Schüsse sind mit der aktiven Waffe gerade noch frei? */
function energie(h, jetzt) {
  const bogen = h.waffe === 'bogen';
  if ((bogen ? h.bogenPause : h.schwertPause) > 0) return 0;
  const liste = (bogen ? h.schuesse : h.schlaege) ?? [];
  return SCHWERT.schlaege - liste.filter((t) => jetzt - t < SCHWERT.fenster).length;
}

/** Merkt einen Schlag/Schuss; nach dem dritten in kurzer Zeit gibt es Pause. */
function verbrauche(h, art, jetzt) {
  if (!SCHWERT.an) return;
  const feld = art === 'bogen' ? 'schuesse' : 'schlaege';
  h[feld] = (h[feld] ?? []).filter((t) => jetzt - t < SCHWERT.fenster);
  h[feld].push(jetzt);
  if (h[feld].length >= SCHWERT.schlaege) {
    h[art === 'bogen' ? 'bogenPause' : 'schwertPause'] = SCHWERT.pause;
    h[feld] = [];
  }
}

/** Schwert schwingen oder Pfeile schießen (Taste "extra"). */
export function angreifen(h, spiel) {
  if (h.tot || h.wechsel > 0) return;
  if (h.waffe === 'schwert' && h.ruestung) {
    if (h.angriff > 0.08 || h.schwertPause > 0) return;
    h.angriff = 0.28;
    h.angriffRichtung = h.richtung ?? 'vorn';
    h.schwungNr = (h.schwungNr ?? 0) + 1;
    spiel.klang('schwert');
    verbrauche(h, 'schwert', spiel.uhr());
    return;
  }
  if (h.waffe !== 'bogen' || h.bogen === 0 || h.schussPause > 0 || h.bogenPause > 0) return;
  // Ohne Abkühlung (Leicht) begrenzt die Zahl der fliegenden Pfeile das Dauerfeuer.
  const max = SCHWERT.an ? 99 : h.bogen === 1 ? 2 : 6;
  if (spiel.pfeile.length >= max) return;
  h.schussPause = 0.28;
  h.schuss = 0.2;
  const winkel = h.bogen === 2 ? [0, -0.26, 0.26] : [0];
  // Richtung: geradeaus, schräg nach oben (45°) oder senkrecht nach oben; Dreifachpfeil fächert darum herum
  const ziel = h.ziel ?? 'vorn';
  const basis = ziel === 'oben' ? -Math.PI / 2 : ziel === 'schraeg' ? -Math.PI / 4 : 0;
  const x = h.x + h.w / 2 + h.blick * (ziel === 'oben' ? 4 : ziel === 'schraeg' ? 16 : 20);
  const y = h.y + (ziel === 'oben' ? -6 : ziel === 'schraeg' ? 4 : 26);
  for (const w of winkel) {
    const a = basis + w;
    spiel.pfeile.push({ x, y, vx: Math.cos(a) * 720 * h.blick, vy: Math.sin(a) * 720, leben: 1.25, gold: h.bogen === 2 });
  }
  spiel.klang('pfeil');
  verbrauche(h, 'bogen', spiel.uhr());
}

/** Zwischen Schwert und Bogen wechseln (nur wenn beides da ist). Dauert WECHSEL_DAUER. */
export function wechseln(h) {
  if (h.tot || !h.ruestung || h.bogen === 0 || h.wechsel > 0) return false;
  starteWechsel(h, h.waffe === 'schwert' ? 'bogen' : 'schwert', false);
  return true;
}

/** Eigene Taste für Schwert bzw. Bogen: Ist die Waffe in der Hand, sofort zuschlagen/schießen,
 *  sonst erst kurz wechseln (WECHSEL_DAUER) und dann zuschlagen/schießen. */
export function waffeBenutzen(h, waffe, spiel) {
  if (h.tot) return 'nichts';
  const hat = waffe === 'schwert' ? h.ruestung : h.bogen > 0;
  if (!hat) return 'nichts';
  if (h.wechsel > 0) {
    if (h.wechselNach === waffe) h.angriffNach = true;
    return 'wartet';
  }
  if (h.waffe === waffe) { angreifen(h, spiel); return 'angriff'; }
  starteWechsel(h, waffe, true);
  return 'wechsel';
}

function starteWechsel(h, waffe, danachAngreifen) {
  h.wechselNach = waffe;
  h.wechselVon = h.waffe;
  h.wechsel = WECHSEL_DAUER;
  h.angriffNach = danachAngreifen;
  h.angriff = 0;
  h.schild = null;
}

function wechselFertig(h, spiel) {
  const ziel = h.wechselNach;
  const hat = ziel === 'schwert' ? h.ruestung : h.bogen > 0;
  if (hat && !h.tot) h.waffe = ziel;
  const angriff = h.angriffNach;
  h.angriffNach = false;
  spiel?.waffeGewechselt?.(h);
  if (hat && angriff && !h.tot) angreifen(h, spiel);
}

/** Treffer: Das aktive Teil geht verloren, es wird aufs andere gewechselt. */
export function verliereAusruestung(h) {
  h.wechsel = 0; h.angriffNach = false;
  if (h.waffe === 'bogen' && h.bogen > 0) { h.bogen = 0; h.waffe = 'schwert'; return 'bogen'; }
  if (h.ruestung) { h.ruestung = false; h.waffe = h.bogen > 0 ? 'bogen' : 'schwert'; return 'ruestung'; }
  if (h.bogen > 0) { h.bogen = 0; h.waffe = 'schwert'; return 'bogen'; }
  return null;
}

/** Was eine Ausrüstungs-Kiste als Nächstes hergibt. */
export function naechsteAusruestung(h) {
  if (!h.ruestung) return 'ruestung';
  if (h.bogen < 1) return 'bogen';
  if (h.bogen < 2) return 'dreifach';
  return 'bonus';
}

/** Hat der Held das, was ein Ausrüstungs-Ständer anbietet? */
export const stationHat = (h, art) => (art === 'bogen' ? h.bogen > 0 : !!h.ruestung);

/** Ausrüstung aufnehmen. */
export function nimmAusruestung(h, art) {
  if (art === 'ruestung') { h.ruestung = true; if (h.bogen === 0) h.waffe = 'schwert'; }
  else if (art === 'bogen') { h.bogen = Math.max(h.bogen, 1); h.waffe = 'bogen'; }
  else if (art === 'dreifach') { h.bogen = 2; h.waffe = 'bogen'; }
}

/** Schwert-Schwung je Richtung: Armwinkel von → bis (0 = nach unten, π/2 = nach vorn, π = nach oben). */
const SCHWUNG = { vorn: [2.7, -0.3], oben: [1.0, 3.6], schraeg: [0.5, 2.9], unten: [2.0, -0.4] };

/** Bereich, den das Schwert gerade trifft (oder null). */
export function schwertBereich(h) {
  if (!h.ruestung || h.angriff <= 0.04) return null;
  const r = h.angriffRichtung ?? 'vorn', mitte = h.x + h.w / 2;
  if (r === 'oben') return { x: h.x - 14, y: h.y - 58, w: h.w + 28, h: 66, richtung: r };
  if (r === 'schraeg') return { x: h.blick > 0 ? h.x + h.w - 18 : h.x - 44, y: h.y - 52, w: 62, h: 64, richtung: r };
  if (r === 'unten') return { x: h.blick > 0 ? mitte : mitte - 62, y: h.y + 22, w: 62, h: 52, richtung: r };
  const vorne = h.blick > 0 ? h.x + h.w - 4 : h.x - 52;
  return { x: vorne, y: h.y - 10, w: 56, h: 60, richtung: r };
}

// ============================================================
//  ZEICHNEN
// ============================================================

const HAUT = '#ffcf9e', HAUT_D = '#eaa877';
const HAARE = '#6b3b1f';
const SHIRT = '#e8503a', SHIRT_D = '#c23a2a';
const HOSE = '#3b6fd1', HOSE_D = '#2c55a8';

function beinPunkte(hx, hy, a, k, l1 = 11, l2 = 12) {
  const kx = hx + Math.sin(a) * l1, ky = hy + Math.cos(a) * l1;
  const fx = kx + Math.sin(a - k) * l2, fy = ky + Math.cos(a - k) * l2;
  return { kx, ky, fx, fy, fussWinkel: Math.max(-0.5, Math.min(0.6, a - k)) * 0.6 };
}

function armPunkte(sx, sy, b, e, l1 = 10, l2 = 10) {
  const ex = sx + Math.sin(b) * l1, ey = sy + Math.cos(b) * l1;
  const hx = ex + Math.sin(b + e) * l2, hy = ey + Math.cos(b + e) * l2;
  return { ex, ey, hx, hy };
}

/** Berechnet die Haltung (Winkel aller Glieder) für den aktuellen Zustand. */
function haltung(h, zeit) {
  const p = {
    bob: 0, neigung: 0, mund: 'laecheln',
    bein: [{ a: 0.08, k: 0.06 }, { a: -0.08, k: 0.04 }],     // [vorne, hinten]
    arm: [{ b: 0.2, e: 0.35 }, { b: -0.15, e: 0.3 }],
  };
  const atmen = Math.sin(zeit * 2.4);
  if (h.tot) {
    p.bein = [{ a: 0.5, k: 0.9 }, { a: -0.4, k: 0.8 }];
    p.arm = [{ b: 2.8, e: 0.2 }, { b: -2.8, e: -0.2 }];
    p.mund = 'oh';
    return p;
  }
  if (!h.amBoden) {
    if (h.vy < 0) {
      p.bein = [{ a: 0.75, k: 1.35 }, { a: -0.35, k: 0.35 }];
      p.arm = [{ b: 2.5, e: 0.3 }, { b: -0.9, e: 0.5 }];
      p.mund = 'offen';
    } else {
      const w = Math.sin(zeit * 14) * 0.25;
      p.bein = [{ a: 0.35, k: 0.6 }, { a: -0.15, k: 0.45 }];
      p.arm = [{ b: 1.9 + w, e: 0.3 }, { b: -1.7 - w, e: -0.2 }];
      p.mund = 'oh';
    }
    p.neigung = Math.max(-0.12, Math.min(0.12, h.vx / 3000));
  } else if (Math.abs(h.vx) > 20) {
    const f = h.phase;
    const s = Math.min(1, Math.abs(h.vx) / LAUF);
    for (let i = 0; i < 2; i++) {
      const ph = f + i * Math.PI;
      p.bein[i] = { a: 0.8 * s * Math.sin(ph), k: 0.25 + 1.05 * s * Math.max(0, Math.cos(ph)) };
      p.arm[i] = { b: -0.75 * s * Math.sin(ph), e: 0.9 };
    }
    p.bob = -2.5 * s * Math.abs(Math.cos(f));
    p.neigung = 0.1 * s;
  } else {
    p.bob = atmen * 0.6;
    p.arm[0].b += atmen * 0.04;
  }
  if (h.lande > 0) { p.bob += 5 * (h.lande / 0.14); p.bein[0].k += 0.6; p.bein[1].k += 0.6; }

  if (h.klettert) {
    const k = Math.sin(h.phase * 2);
    p.arm[0] = { b: 2.9 + k * 0.25, e: 0.3 }; p.arm[1] = { b: 2.9 - k * 0.25, e: 0.3 };
    p.bein = [{ a: 0.3 + k * 0.3, k: 0.9 }, { a: -0.1 - k * 0.3, k: 0.9 }];
    p.bob = 0; p.neigung = 0;
    return p;
  }
  // Schild und Angriffe überschreiben die Arme
  if (h.schild === 'vorn') {
    if (h.amBoden) {
      p.bob = 9;
      p.bein = [{ a: 0.95, k: 1.75 }, { a: -0.25, k: 1.45 }];
      p.neigung = 0.12;
    }
    p.arm[0] = { b: 1.5, e: 0.05 };
    p.mund = 'grimmig';
  } else if (h.schild === 'schraeg') {
    p.arm[0] = { b: 2.3, e: 0.05 };
    p.mund = 'grimmig';
  } else if (h.schild === 'oben') {
    p.arm[0] = { b: 2.95, e: 0.05 };
    p.mund = 'grimmig';
  }
  if (h.angriff > 0) {
    const t = 1 - h.angriff / 0.28;          // 0 → 1
    const [von, bis] = SCHWUNG[h.angriffRichtung] ?? SCHWUNG.vorn;
    p.arm[0] = { b: von + (bis - von) * t, e: 0.1 };
    p.neigung = h.angriffRichtung === 'oben' ? -0.05 : 0.15;
    if (h.angriffRichtung === 'unten' && h.amBoden) { p.bob = 6; p.bein[0].k += 0.6; p.bein[1].k += 0.5; }
    p.mund = 'offen';
  } else if (h.ziel === 'schraeg') {
    p.arm[0] = { b: 2.36, e: 0 };
    p.arm[1] = { b: 2.0, e: 0.6 };
  } else if (h.zieltHoch) {
    p.arm[0] = { b: 3.05, e: 0 };
    p.arm[1] = { b: 2.6, e: 0.5 };
  } else if (h.schuss > 0) {
    p.arm[0] = { b: 1.57, e: 0 };
    p.arm[1] = { b: 1.3, e: 0.9 };
  }
  return p;
}

export function zeichneHeld(ctx, h, zeit) {
  if (h.unverwundbar > 0 && !h.tot && Math.floor(h.unverwundbar * 14) % 2 === 0) return;
  const fx = h.x + h.w / 2, fy = h.y + h.h;
  if (h.amBoden && !h.tot) bodenSchatten(ctx, fx, fy, 34);
  ctx.save();
  ctx.translate(fx, fy);
  if (h.tot) ctx.rotate(Math.min(1, h.todZeit * 2) * Math.PI * 0.08);
  if (h.dreh > 0 && !h.tot) {
    // Salto beim Doppelsprung (um die Körpermitte)
    ctx.translate(0, -32);
    ctx.rotate((1 - h.dreh / DREH) * Math.PI * 2 * h.blick);
    ctx.translate(0, 32);
  }
  ctx.scale(h.blick, 1);
  zeichneJunge(ctx, h, haltung(h, zeit), zeit);
  ctx.restore();
  zeichneSchwertEnergie(ctx, h, fx, fy - 86, zeit);
  if (h.wechsel > 0 && !h.tot) zeichneWechsel(ctx, h, fx, fy);
}

/** Kleine Wechsel-Animation: Wirbel an der Hand, neue Waffe ploppt über dem Kopf auf. */
function zeichneWechsel(ctx, h, fx, fy) {
  const t = 1 - h.wechsel / WECHSEL_DAUER;           // 0 → 1
  const hx = fx + h.blick * 16, hy = fy - 32;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.globalAlpha = 1 - t * 0.6;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5;
  const w0 = t * Math.PI * 3 * h.blick;
  ctx.beginPath(); ctx.arc(hx, hy, 15, w0, w0 + Math.PI * 1.2); ctx.stroke();
  ctx.strokeStyle = '#ffc928'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(hx, hy, 9, -w0, -w0 + Math.PI); ctx.stroke();
  // neue Waffe als kleines Symbol
  const g = Math.sin(t * Math.PI) * 1.1 + 0.2;
  ctx.globalAlpha = 1;
  ctx.translate(fx, fy - 84 - t * 6);
  ctx.scale(g, g);
  ctx.lineWidth = 3; ctx.strokeStyle = UMRISS;
  if (h.wechselNach === 'bogen') {
    ctx.beginPath(); ctx.arc(-4, 0, 11, -1.2, 1.2); ctx.strokeStyle = '#a9672e'; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.4, -10.3); ctx.lineTo(0.4, 10.3); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  } else {
    ctx.rotate(-0.6);
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -13); ctx.strokeStyle = '#dfe7ef'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(6, 6); ctx.strokeStyle = '#7a4a1f'; ctx.lineWidth = 3.5; ctx.stroke();
  }
  ctx.restore();
}

/** Klinge glüht nach 3 schnellen Schlägen rot und kühlt in der Pause wieder ab. */
function klingenFarbe(h, normal) {
  if (h.schwertPause <= 0) return `rgb(${normal})`;
  const hitze = Math.min(1, h.schwertPause / SCHWERT.pause * 1.15);   // 1 = glühend, 0 = kalt
  const rot = [235, 60, 40];
  return `rgb(${normal.map((n, i) => Math.round(n + (rot[i] - n) * hitze))})`;
}

/** Bogen glüht nach 3 schnellen Schüssen ebenfalls rot und kühlt ab. */
function bogenFarbe(h, B) {
  const normal = B === 2 ? [242, 194, 48] : [169, 103, 46];
  if (!(h.bogenPause > 0)) return `rgb(${normal})`;
  const hitze = Math.min(1, h.bogenPause / SCHWERT.pause * 1.15);
  return `rgb(${normal.map((n, i) => Math.round(n + ([235, 60, 40][i] - n) * hitze))})`;
}

/** Drei kleine Punkte über dem Kopf: so viele Schläge/Schüsse sind frei. */
function zeichneSchwertEnergie(ctx, h, x, y, zeit) {
  if (h.tot || !SCHWERT.an) return;
  const bogen = h.waffe === 'bogen';
  if (bogen ? !h.bogen : !h.ruestung) return;
  const pause = bogen ? h.bogenPause : h.schwertPause;
  const frei = energie(h, zeit);
  if (frei === SCHWERT.schlaege && pause <= 0) return;
  ctx.save();
  ctx.lineWidth = 2.5; ctx.strokeStyle = UMRISS;
  if (pause > 0) {
    // Balken lädt wieder auf
    const anteil = 1 - pause / SCHWERT.pause;
    rundesRechteck(ctx, x - 22, y - 5, 44, 10, 5); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
    rundesRechteck(ctx, x - 20, y - 3, 40 * anteil, 6, 3); ctx.fillStyle = '#e8463b'; ctx.fill();
  } else {
    for (let i = 0; i < SCHWERT.schlaege; i++) {
      ctx.beginPath(); ctx.arc(x - 14 + i * 14, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = i < frei ? '#ffc928' : '#fff'; ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}

/** Zeichnet den Jungen mit Füßen bei (0,0), Blick nach rechts. Auch fürs Menü nutzbar. */
export function zeichneJunge(ctx, h, p, zeit) {
  const R = !!h.ruestung, B = h.bogen ?? 0;
  const bob = p.bob;
  const hueftY = -23 + bob;
  const schulterY = -41 + bob;
  ctx.save();
  ctx.rotate(p.neigung);

  // ----- Umhang (ab Stufe 2) hinter allem -----
  if (B >= 1) {
    const wehen = Math.sin(zeit * 9 + h.phase) * 4 + Math.min(12, Math.abs(h.vx) / 30);
    ctx.beginPath();
    ctx.moveTo(-4, schulterY - 1);
    ctx.quadraticCurveTo(-16 - wehen, schulterY + 14, -20 - wehen * 1.3, hueftY + 10);
    ctx.lineTo(-6 - wehen * 0.6, hueftY + 6);
    ctx.quadraticCurveTo(-4, hueftY - 6, 4, schulterY + 2);
    ctx.closePath();
    fuelle(ctx, B === 2 ? '#7b4fd6' : '#2f7de0');
  }

  // ----- Bogen und Köcher auf dem Rücken -----
  if (B >= 1) {
    ctx.save(); ctx.translate(-9, schulterY + 8); ctx.rotate(-0.5);
    rundesRechteck(ctx, -5, -14, 10, 24, 3); fuelle(ctx, '#8a5530');
    const f = B === 2 ? '#3aa0e8' : '#e8463b';
    for (const dx of B === 2 ? [-3, 0, 3] : [-2, 2]) {
      ctx.beginPath(); ctx.moveTo(dx, -14); ctx.lineTo(dx - 3, -21); ctx.lineTo(dx + 3, -21); ctx.closePath(); fuelle(ctx, f, true, 1.5);
    }
    ctx.restore();
    if (h.schuss <= 0) {
      ctx.lineWidth = 6; ctx.strokeStyle = UMRISS; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-6, schulterY + 10, 16, -2.4, 0.2); ctx.stroke();
      ctx.lineWidth = 3.5; ctx.strokeStyle = bogenFarbe(h, B);
      ctx.beginPath(); ctx.arc(-6, schulterY + 10, 16, -2.4, 0.2); ctx.stroke();
    }
  }

  // ----- Hinterer Arm -----
  const ah = armPunkte(-1, schulterY + 2, p.arm[1].b, p.arm[1].e);
  glied(ctx, -1, schulterY + 2, ah.ex, ah.ey, 6.5, R ? '#9aa7b8' : SHIRT_D);
  glied(ctx, ah.ex, ah.ey, ah.hx, ah.hy, 6, HAUT_D);
  kreis(ctx, ah.hx, ah.hy, 3.8, HAUT_D);
  if (h.schuss > 0 && B >= 1) {
    // Sehne ziehen: Hand hinten am Bogen
  }

  // ----- Schild auf dem Rücken (wenn nicht benutzt) -----
  if (R && !h.schild) {
    ellipse(ctx, -12, schulterY + 12, 8, 13, '#2f7de0');
    ellipse(ctx, -12, schulterY + 12, 3, 5, '#ffc928', true);
  }

  // ----- Hinteres Bein -----
  const bh = beinPunkte(-3, hueftY, p.bein[1].a, p.bein[1].k);
  glied(ctx, -3, hueftY, bh.kx, bh.ky, 8, HOSE_D);
  glied(ctx, bh.kx, bh.ky, bh.fx, bh.fy, 6.5, R ? '#8794a8' : HAUT_D);
  schuh(ctx, bh.fx, bh.fy, bh.fussWinkel, true);

  // ----- Körper -----
  rundesRechteck(ctx, -10, schulterY - 3, 21, hueftY - schulterY + 8, 8);
  fuelle(ctx, SHIRT);
  rundesRechteck(ctx, -10, hueftY - 4, 21, 9, 4);
  fuelle(ctx, HOSE);
  if (R) {
    // Brustpanzer
    ctx.beginPath();
    ctx.moveTo(-11, schulterY - 2);
    ctx.quadraticCurveTo(0, schulterY - 6, 12, schulterY - 2);
    ctx.lineTo(11, hueftY - 2);
    ctx.quadraticCurveTo(0, hueftY + 3, -10, hueftY - 2);
    ctx.closePath();
    fuelle(ctx, '#c9d3df');
    ctx.fillStyle = '#eef2f7';
    ctx.beginPath(); ctx.ellipse(4, schulterY + 6, 3.5, 6, 0.2, 0, 7); ctx.fill();
    rundesRechteck(ctx, -11, hueftY - 5, 23, 5, 2); fuelle(ctx, B === 2 ? '#ffc928' : '#8a5530', true, 2);
    if (B === 2) { kreis(ctx, 1, schulterY + 9, 3.5, '#ffc928', true); }
    // Schwert an der Hüfte
    if (h.angriff <= 0) {
      glied(ctx, -8, hueftY - 2, -18, hueftY + 14, 3.5, klingenFarbe(h, [215, 221, 230]));
      glied(ctx, -6, hueftY - 6, -10, hueftY + 1, 4, '#8a5530');
    }
  }

  // ----- Vorderes Bein -----
  const bv = beinPunkte(3, hueftY, p.bein[0].a, p.bein[0].k);
  glied(ctx, 3, hueftY, bv.kx, bv.ky, 8, HOSE);
  glied(ctx, bv.kx, bv.ky, bv.fx, bv.fy, 6.5, R ? '#a5b1c2' : HAUT);
  schuh(ctx, bv.fx, bv.fy, bv.fussWinkel, false);

  // ----- Kopf -----
  zeichneKopf(ctx, h, p, 3, schulterY - 15, zeit);
  if (h.taucher) taucherGlocke(ctx, 3, schulterY - 15, zeit);

  // ----- Vorderer Arm (mit Schild, Schwert oder Bogen) -----
  const av = armPunkte(2, schulterY + 2, p.arm[0].b, p.arm[0].e);
  glied(ctx, 2, schulterY + 2, av.ex, av.ey, 6.5, R ? '#c9d3df' : SHIRT);
  glied(ctx, av.ex, av.ey, av.hx, av.hy, 6, HAUT);
  if (h.angriff > 0 && R) {
    const w = p.arm[0].b + p.arm[0].e;           // Schwert zeigt in Armrichtung
    const sx = av.hx + Math.sin(w) * 34, sy = av.hy + Math.cos(w) * 34;
    // Schwung-Spur
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    const [von] = SCHWUNG[h.angriffRichtung] ?? SCHWUNG.vorn;
    const a0 = Math.PI / 2 - (von + p.arm[0].e), a1 = Math.PI / 2 - w;
    ctx.beginPath(); ctx.arc(av.hx, av.hy, 32, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke();
    glied(ctx, av.hx, av.hy, sx, sy, 5, klingenFarbe(h, [232, 237, 243]));
    glied(ctx, av.hx - Math.cos(w) * 6, av.hy + Math.sin(w) * 6, av.hx + Math.cos(w) * 6, av.hy - Math.sin(w) * 6, 4, '#ffc928');
  }
  if (h.zieltHoch && B >= 1) {
    // Bogen über dem Kopf (oder schräg nach oben), Sehne zum Körper hin
    const th = h.ziel === 'schraeg' ? -Math.PI / 4 : -Math.PI / 2;
    for (const [lw, farbe] of [[6, UMRISS], [3.5, bogenFarbe(h, B)]]) {
      ctx.lineWidth = lw; ctx.strokeStyle = farbe; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(av.hx - 10 * Math.cos(th), av.hy - 10 * Math.sin(th), 17, th - 1.1, th + 1.1); ctx.stroke();
    }
  } else if (h.schuss > 0 && B >= 1) {
    ctx.lineWidth = 6; ctx.strokeStyle = UMRISS; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(av.hx - 10, av.hy, 17, -1.1, 1.1); ctx.stroke();
    ctx.lineWidth = 3.5; ctx.strokeStyle = bogenFarbe(h, B);
    ctx.beginPath(); ctx.arc(av.hx - 10, av.hy, 17, -1.1, 1.1); ctx.stroke();
  }
  kreis(ctx, av.hx, av.hy, 4, HAUT);
  if (h.schild === 'vorn') {
    ellipse(ctx, av.hx + 6, av.hy - 2, 9, 19, '#2f7de0');
    ellipse(ctx, av.hx + 7, av.hy - 2, 4, 9, '#ffc928');
    ctx.fillStyle = '#fff8'; ctx.beginPath(); ctx.ellipse(av.hx + 3, av.hy - 10, 2.5, 5, 0, 0, 7); ctx.fill();
  } else if (h.schild === 'schraeg') {
    ctx.save(); ctx.translate(av.hx + 5, av.hy - 5); ctx.rotate(0.78);
    ellipse(ctx, 0, 0, 19, 9, '#2f7de0');
    ellipse(ctx, 0, -1, 9, 4, '#ffc928');
    ctx.restore();
  } else if (h.schild === 'oben') {
    ellipse(ctx, av.hx + 2, av.hy - 7, 22, 9, '#2f7de0');
    ellipse(ctx, av.hx + 2, av.hy - 8, 10, 4, '#ffc928');
  }
  ctx.restore();
}

function schuh(ctx, x, y, w, hinten) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-w);
  ctx.beginPath();
  ctx.moveTo(-5, -5); ctx.quadraticCurveTo(8, -8, 11, 0); ctx.lineTo(11, 2); ctx.lineTo(-6, 2); ctx.closePath();
  fuelle(ctx, hinten ? '#dfe3ea' : '#fff');
  ctx.fillStyle = '#e8463b'; ctx.fillRect(-5, -1, 15, 2.5);
  ctx.restore();
}

/** Taucherglocke über dem Kopf (Unterwasser-Level): Messing-Kuppel mit Glasfenster. */
function taucherGlocke(ctx, kx, ky, zeit) {
  ctx.save(); ctx.translate(kx, ky - 4);
  ctx.globalAlpha = 0.35; ellipse(ctx, 0, 0, 25, 25, '#bfe9ff', false); ctx.globalAlpha = 1;
  ctx.lineWidth = 6; ctx.strokeStyle = UMRISS; ctx.beginPath(); ctx.arc(0, 0, 25, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = '#d9a441'; ctx.beginPath(); ctx.arc(0, 0, 25, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
  rundesRechteck(ctx, -22, 16, 44, 9, 4); fuelle(ctx, '#d9a441');
  for (const x of [-14, 0, 14]) kreis(ctx, x, 20.5, 2, '#a8792a', false);
  kreis(ctx, 0, -27, 5, '#d9a441');
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-10, -12, 5, 9, 0.5, 0, 7); ctx.fill();
  // kleine Luftblasen
  for (let i = 0; i < 2; i++) {
    const t = (zeit * 0.7 + i / 2) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${0.9 - t})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(4 + Math.sin(t * 9 + i) * 4, -32 - t * 50, 3 + t * 3, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

function zeichneKopf(ctx, h, p, kx, ky, zeit) {
  const R = !!h.ruestung, B = h.bogen ?? 0;
  ctx.save();
  ctx.translate(kx, ky);
  // Haare hinten
  if (!R) {
    ctx.beginPath();
    ctx.moveTo(-15, 2);
    ctx.quadraticCurveTo(-20, -6, -16, -12);
    ctx.lineTo(-20, -15); ctx.lineTo(-13, -16);
    ctx.quadraticCurveTo(-4, -24, 8, -19);
    ctx.quadraticCurveTo(15, -16, 15, -6);
    ctx.lineTo(-6, 4);
    ctx.closePath();
    fuelle(ctx, HAARE);
  }
  // Ohr + Gesicht
  kreis(ctx, 0, 0, 15, HAUT);
  ellipse(ctx, -8, 2, 3.4, 4.4, HAUT_D, false);
  ctx.strokeStyle = '#c98a5e'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(-8, 2, 2, -1.3, 1.5); ctx.stroke();
  // Nase
  ctx.beginPath(); ctx.ellipse(15, -1, 4, 3.4, 0, 0, Math.PI * 2); fuelle(ctx, HAUT);
  // Wangen
  ctx.fillStyle = 'rgba(255, 120, 110, .4)';
  ctx.beginPath(); ctx.ellipse(8, 6, 4, 2.5, 0, 0, 7); ctx.fill();
  // Augen
  const zu = h.blinzeln < 0 && !h.tot;
  if (h.tot) {
    ctx.strokeStyle = UMRISS; ctx.lineWidth = 2.5;
    for (const ax of [4, 11]) { ctx.beginPath(); ctx.moveTo(ax - 3, -6); ctx.lineTo(ax + 3, 0); ctx.moveTo(ax + 3, -6); ctx.lineTo(ax - 3, 0); ctx.stroke(); }
  } else {
    auge(ctx, 4, -2, 3.4, 4.6, 1, 0, zu);
    auge(ctx, 11, -2, 3, 4.2, 1, 0, zu);
  }
  // Mund
  ctx.strokeStyle = UMRISS; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  if (p.mund === 'offen') { ellipse(ctx, 9, 9, 3.3, 3.3, '#a3302b', true); }
  else if (p.mund === 'oh') { ellipse(ctx, 9, 8, 2.4, 3, '#a3302b', true); }
  else if (p.mund === 'grimmig') { ctx.beginPath(); ctx.moveTo(5, 8); ctx.lineTo(12, 7); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(9, 6, 4, 0.3, Math.PI - 0.6); ctx.stroke(); }
  // Augenbrauen
  ctx.lineWidth = 2; ctx.strokeStyle = HAARE;
  const zorn = p.mund === 'grimmig' ? 2.5 : 0;
  if (R) { ctx.beginPath(); ctx.moveTo(1, -9 + zorn * 0.2); ctx.lineTo(6, -10 + zorn); ctx.moveTo(9, -9.5 + zorn); ctx.lineTo(13, -8.5); ctx.stroke(); }

  if (!R) {
    // Pony vorne
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.quadraticCurveTo(-10, -17, 2, -16);
    ctx.lineTo(4, -12.5); ctx.lineTo(7, -15.5); ctx.lineTo(10, -12); ctx.lineTo(13, -14);
    ctx.quadraticCurveTo(10, -19, 0, -17.5);
    ctx.quadraticCurveTo(-14, -16, -13, -6);
    ctx.closePath();
    fuelle(ctx, HAARE);
    ctx.fillStyle = '#8f5532'; ctx.beginPath(); ctx.ellipse(-5, -15, 5, 2, -0.3, 0, 7); ctx.fill();
  } else {
    // Helm mit Federbusch
    const busch = Math.sin(zeit * 8 + h.phase) * 2 + Math.min(6, Math.abs(h.vx) / 60);
    ctx.beginPath();
    ctx.moveTo(-2, -16);
    ctx.quadraticCurveTo(-12 - busch, -32, -26 - busch, -20);
    ctx.quadraticCurveTo(-14, -22, -10, -12);
    ctx.closePath();
    fuelle(ctx, B === 2 ? '#ffc928' : '#e8463b');
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.quadraticCurveTo(-17, -20, 1, -19);
    ctx.quadraticCurveTo(16, -18, 16, -6);
    ctx.lineTo(-16, -4);
    ctx.closePath();
    fuelle(ctx, '#c9d3df');
    rundesRechteck(ctx, -16, -8, 33, 6, 3);
    fuelle(ctx, B === 2 ? '#ffc928' : '#9aa7b8', true, 2.5);
    ctx.fillStyle = '#fff9'; ctx.beginPath(); ctx.ellipse(-5, -14, 6, 2.6, -0.2, 0, 7); ctx.fill();
  }
  ctx.restore();
}

/** Pfeile des Helden. */
export function zeichnePfeil(ctx, pf) {
  const v = Math.hypot(pf.vx, pf.vy) || 1;
  pfeilForm(ctx, pf.x - (pf.vx / v) * 15, pf.y - (pf.vy / v) * 15, Math.atan2(pf.vy, pf.vx), pf.gold ? '#f2c230' : '#a9672e', pf.gold ? '#3aa0e8' : '#e8463b', 26);
}

export const HELD_TIPPS = {
  1: { titel: 'Rüstung', text: 'Helm, Panzer, Schild und Schwert. <b>Schwert-Taste</b>: 3 schnelle Schläge, dann 1,5 Sekunden Pause (die Punkte über Theos Kopf zeigen es). Das Schild hast du nur, solange du das Schwert benutzt: <b>Schild-Taste</b> halten = Schild nach vorn, mit <b>Hoch</b> über den Kopf, mit <b>Hoch + Seite</b> schräg nach oben. Dabei bleibst du stehen. Mit Hoch, Hoch + Seite oder Runter schlägt das Schwert in diese Richtung. Zerschlägt Ziegel von unten – manchmal ist etwas darunter versteckt.' },
  2: { titel: 'Bogen', text: 'Pfeile fliegen geradeaus. <b>Hoch</b> halten und schießen = Pfeil fliegt nach oben, <b>Hoch + Seite</b> = schräg nach oben, auch im Laufen. Mit dem <b>Wechseln-Knopf</b> (auf dem iPad über dem Springen-Knopf, sonst Taste Q) wählst du zwischen Schwert und Bogen. Solange du Herzen hast, kostet ein Treffer nur ein Herz. Sind alle Herzen weg, verlierst du das, was du gerade benutzt, und wechselst automatisch aufs andere.' },
  3: { titel: 'Dreifachpfeil', text: 'Jetzt fliegen drei Pfeile: geradeaus, schräg nach oben und schräg nach unten. So triffst du auch Gegner eine Etage höher oder tiefer. Mit <b>Hoch</b> fliegen alle drei nach oben.' },
};
