// ============================================================
//  UNTERBRECHUNG – „Das Spiel soll stehen bleiben“
//
//  Benutzung im Spiel:
//    beiUnterbrechung(() => zeigePause());
//
//  Ruft die Funktion auf, sobald das Spiel nicht mehr die volle
//  Aufmerksamkeit hat:
//   - die Seite geht in den Hintergrund (App gewechselt, Bildschirm aus),
//   - das Fenster verliert den Fokus – das passiert z. B., wenn Safari
//     auf dem iPad seine Warnung „Deine Eingabe erfolgt anscheinend im
//     Vollbildmodus“ über das Spiel legt,
//   - das Vollbild geht weg (Wischgeste, Esc, „Vollbild beenden“ in der Warnung).
// ============================================================

// Im Spielrahmen der Startseite zählt deren Vollbild.
const oben = (() => {
  try { if (window.parent !== window && window.parent.spielesammlungMantel) return window.parent; } catch { /* fremd */ }
  return window;
})();
const imVollbild = () => !!(oben.document.fullscreenElement ?? oben.document.webkitFullscreenElement);

export function beiUnterbrechung(fn) {
  const los = () => { try { fn(); } catch (e) { console.warn(e); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) los(); });
  window.addEventListener('blur', (e) => { if (e.target === window) los(); });
  const vollbildWechsel = () => { if (!imVollbild()) los(); };
  oben.document.addEventListener('fullscreenchange', vollbildWechsel);
  oben.document.addEventListener('webkitfullscreenchange', vollbildWechsel);
  if (oben !== window) {
    addEventListener('pagehide', () => {
      oben.document.removeEventListener('fullscreenchange', vollbildWechsel);
      oben.document.removeEventListener('webkitfullscreenchange', vollbildWechsel);
    });
  }
}
