// ============================================================
//  ZEITERFASSUNG – misst, wie lange ein Modul benutzt wird
//
//  Module müssen dafür NICHTS tun: richteHausknopfEin() startet die
//  Messung, und den Haus-Knopf hat jedes Modul.
//
//  Gezählt wird nur echte Nutzung:
//   - App im Hintergrund oder Bildschirm aus → Uhr steht.
//   - 3 Minuten keine Berührung/Taste/Gamepad → Uhr steht, bis es weitergeht.
//   - Nur kurz reingeschaut (unter 5 Sekunden) → zählt nicht.
//   - Nach 10 Minuten Pause beginnt eine neue Sitzung (zählt als neuer Start).
// ============================================================

import { leseStartParameter } from './launch.js';
import { profil } from './profile.js';
import { bucheZeit } from './statistik.js';

const TAKT = 1000;
const BUCHEN_ALLE = 15 * 1000;   // so viel geht höchstens verloren, wenn die App abstürzt
const RUHE_NACH = 3 * 60 * 1000;
const NEUE_SITZUNG_NACH = 10 * 60 * 1000;
const MINDESTENS = 5 * 1000;

let gestartet = false;

export function starteZeiterfassung() {
  if (gestartet) return;
  const start = leseStartParameter();
  // Ohne Start-Parameter (Seite direkt geöffnet) hilft der Ordnername
  const modul = start.game || location.pathname.match(/modules\/([^/]+)\//)?.[1];
  if (!modul || modul === '_vorlage') return;
  gestartet = true;

  const wer = profil(start.player);
  let sitzung;
  let gebucht;          // hat diese Sitzung schon etwas gespeichert?
  let offen = 0;        // gemessene, noch nicht gespeicherte Millisekunden
  let laeuft = false;
  let letzterTakt = 0;
  let letzteEingabe = 0;

  function neueSitzung() {
    offen = 0;
    gebucht = false;
    sitzung = {
      id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      spieler: wer.id, name: wer.name, modul,
      beginn: new Date().toISOString(), modus: start.mode, schwierigkeit: start.difficulty,
    };
  }

  function buche() {
    if (!gebucht && offen < MINDESTENS) return;
    const sekunden = Math.floor(offen / 1000);
    if (sekunden < 1) return;
    if (bucheZeit(sitzung, sekunden)) gebucht = true;
    offen -= sekunden * 1000;
  }

  function takt() {
    if (!laeuft) return;
    // Date.now statt performance.now: läuft auch weiter, wenn das iPad schläft
    const jetzt = Date.now();
    const vergangen = Math.min(Math.max(0, jetzt - letzterTakt), 2 * TAKT);
    letzterTakt = jetzt;
    if (gamepadBenutzt()) eingabe();
    if (jetzt - letzteEingabe < RUHE_NACH) offen += vergangen;
    if (offen >= BUCHEN_ALLE) buche();
  }

  function eingabe() {
    const jetzt = Date.now();
    if (jetzt - letzteEingabe > NEUE_SITZUNG_NACH) { buche(); neueSitzung(); }
    letzteEingabe = jetzt;
  }

  function weiter() {
    if (laeuft || document.hidden) return;
    laeuft = true;
    letzterTakt = Date.now();
    eingabe();
  }

  function anhalten() {
    if (!laeuft) return;
    takt();
    buche();
    laeuft = false;
  }

  neueSitzung();
  letzteEingabe = Date.now();
  weiter();
  setInterval(takt, TAKT);
  for (const art of ['pointerdown', 'pointermove', 'keydown']) {
    addEventListener(art, eingabe, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? anhalten() : weiter()));
  addEventListener('pagehide', anhalten);
  addEventListener('pageshow', weiter);
}

function gamepadBenutzt() {
  for (const pad of navigator.getGamepads?.() ?? []) {
    if (pad && (pad.buttons.some((b) => b.pressed) || pad.axes.some((a) => Math.abs(a) > 0.5))) return true;
  }
  return false;
}
