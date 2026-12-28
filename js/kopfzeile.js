// ============================================================
//  KOPFZEILE der Module (wird von hausknopf.js mitgeladen, kein Modul muss etwas tun)
//
//  - Fehlt einem Modul der Vollbild-Knopf, kommt er hier dazu.
//  - Auf dem Handy wird aus der Optik-Wahl (Comic, Edel, DOS) ein einzelner
//    Knopf, der weiterschaltet. Sonst passt die Zeile nicht auf den Bildschirm.
//  - css/handy.css macht Kopfzeile und Menüs auf kleinen Bildschirmen schmaler.
// ============================================================

import { richteVollbildEin } from './vollbild.js';

const SCHMAL = '(max-width: 600px)';     // genauso in css/handy.css

export function richteKopfzeileEin() {
  const stil = document.createElement('link');
  stil.rel = 'stylesheet';
  stil.href = new URL('../css/handy.css', import.meta.url).href;
  stil.onload = () => dispatchEvent(new Event('resize'));      // Spielfelder rechnen ihre Größe neu aus
  document.head.append(stil);

  const wahlen = [...document.querySelectorAll('.optik-wahl')];       // dazu gehört auch die Ansicht bei Mensch ärgere dich nicht
  const optik = wahlen.find((w) => w.querySelector('[data-optik]'));
  if (!optik) return;
  for (const wahl of wahlen) wahl.addEventListener('click', (e) => {
    const knopf = e.target.closest('button');
    if (!knopf || knopf.getAttribute('aria-pressed') !== 'true' || !matchMedia(SCHMAL).matches) return;
    e.stopPropagation();
    (knopf.nextElementSibling ?? wahl.querySelector('button')).click();
  }, { capture: true });

  if (!document.getElementById('vollbild')) {
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.id = 'vollbild';
    knopf.className = 'knopf vollbild-dazu';
    knopf.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d=""/></svg>';
    optik.after(knopf);
    richteVollbildEin(knopf);
  }
}
