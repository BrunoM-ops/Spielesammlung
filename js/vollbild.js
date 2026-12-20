// ============================================================
//  VOLLBILD-KNOPF (für alle Module nutzbar)
//
//  Benutzung:  richteVollbildEin(document.getElementById('vollbild'));
//
//  - Antippen schaltet Vollbild an, nochmal antippen wieder aus.
//  - Ist die Sammlung als App auf dem Home-Bildschirm gestartet,
//    läuft sie schon im Vollbild: dann wird der Knopf versteckt.
//  - Kann der Browser kein Vollbild (z. B. iPhone-Safari), wird
//    der Knopf ebenfalls versteckt.
//  - „Fixiert“: Die Wahl wird gemerkt. Geht das Vollbild aus Versehen
//    weg (oder nach einem Spielwechsel), kommt es beim nächsten Antippen
//    wieder (Browser erlauben Vollbild nur nach einer Berührung).
//    Nur der Knopf selbst schaltet es dauerhaft aus.
// ============================================================

const SCHLUESSEL = 'spielesammlung.v1._vollbild';

const alsApp = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
const element = () => document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
const kann = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);

function an() {
  const el = document.documentElement;
  const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.();
  return Promise.resolve(p).catch(() => {});
}

function aus() {
  const p = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen?.();
  return Promise.resolve(p).catch(() => {});
}

function merken(wert) {
  try { localStorage.setItem(SCHLUESSEL, wert ? '1' : '0'); } catch { /* egal */ }
}
const gemerkt = () => { try { return localStorage.getItem(SCHLUESSEL) === '1'; } catch { return false; } };

export function richteVollbildEin(knopf) {
  if (!knopf) return;
  if (alsApp() || !kann()) { knopf.hidden = true; return; }

  const zeige = () => {
    const ist = !!element();
    knopf.setAttribute('aria-pressed', String(ist));
    knopf.title = ist ? 'Vollbild beenden' : 'Vollbild';
  };

  knopf.addEventListener('click', () => {
    if (element()) { merken(false); aus(); } else { merken(true); an(); }
  });
  // „Fixiert“: Fällt das Vollbild versehentlich weg (Wischgeste, Esc),
  // kommt es bei der nächsten Berührung zurück. Nur der Knopf beendet es.
  const wieder = (e) => {
    if (element() || !gemerkt() || e.target === knopf || knopf.contains(e.target)) return;
    an();
  };
  const geaendert = () => {
    zeige();
    if (!element() && gemerkt()) window.addEventListener('pointerdown', wieder, { capture: true, once: true });
  };
  document.addEventListener('fullscreenchange', geaendert);
  document.addEventListener('webkitfullscreenchange', geaendert);
  if (gemerkt()) window.addEventListener('pointerdown', wieder, { capture: true, once: true });
  zeige();
}
