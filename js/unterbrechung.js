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

const imVollbild = () => !!(document.fullscreenElement ?? document.webkitFullscreenElement);

export function beiUnterbrechung(fn) {
  const los = () => { try { fn(); } catch (e) { console.warn(e); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) los(); });
  window.addEventListener('blur', (e) => { if (e.target === window) los(); });
  const vollbildWechsel = () => { if (!imVollbild()) los(); };
  document.addEventListener('fullscreenchange', vollbildWechsel);
  document.addEventListener('webkitfullscreenchange', vollbildWechsel);
}
