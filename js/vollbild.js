// ============================================================
//  VOLLBILD (für die Startseite und alle Module)
//
//  Benutzung:  richteVollbildEin(document.getElementById('vollbild'));
//
//  - Vollbild ist von Anfang an gewünscht: Die erste Berührung schaltet
//    es ein (Browser erlauben Vollbild nur nach einer Berührung, nie
//    beim Laden der Seite).
//  - Beim Wechsel zwischen Startseite und Spiel beendet der Browser das
//    Vollbild immer (jede Seite ist neu). Die erste Berührung auf der
//    neuen Seite holt es zurück. Ganz ohne Unterbrechung geht das nur
//    als App auf dem Home-Bildschirm bzw. später mit der App-Hülle.
//  - Der Knopf schaltet um. Wer ihn zum Beenden antippt, schaltet das
//    automatische Vollbild ab (wird gemerkt); erneutes Antippen schaltet
//    es wieder an.
//  - Ist die Sammlung als App auf dem Home-Bildschirm gestartet, läuft
//    sie schon im Vollbild: dann wird der Knopf versteckt.
//  - Kann der Browser kein Vollbild (z. B. iPhone-Safari), wird der
//    Knopf ebenfalls versteckt.
//  - iPad-Safari warnt im Vollbild bei vielen schnellen Tippern
//    „Deine Eingabe erfolgt anscheinend im Vollbildmodus“ (Schutz vor
//    gefälschten Tastaturen, lässt sich nicht abschalten). Spiele bleiben
//    dann über js/unterbrechung.js stehen. Der Knopf erklärt dort einmalig
//    den Weg über „Zum Home-Bildschirm“, der die Warnung vermeidet.
// ============================================================

const SCHLUESSEL = 'spielesammlung.v1._vollbild';

// Läuft das Modul im Spielrahmen der Startseite, gilt das Vollbild der
// Startseite (dann bleibt es auch beim Spielwechsel erhalten).
const oben = (() => {
  try { if (window.parent !== window && window.parent.spielesammlungMantel) return window.parent; } catch { /* fremd */ }
  return window;
})();
const doc = oben.document;

const alsApp = () => oben.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
const element = () => doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
const istIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const kann = () => !!(doc.documentElement.requestFullscreen || doc.documentElement.webkitRequestFullscreen);

function an() {
  const el = doc.documentElement;
  const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.();
  return Promise.resolve(p).catch(() => {});
}

function aus() {
  const p = doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.();
  return Promise.resolve(p).catch(() => {});
}

function merken(wert) {
  try { localStorage.setItem(SCHLUESSEL, wert ? '1' : '0'); } catch { /* egal */ }
}
// Ohne gespeicherte Wahl gilt: Vollbild an.
const gemerkt = () => { try { return localStorage.getItem(SCHLUESSEL) !== '0'; } catch { return true; } };
const HINWEIS = 'spielesammlung.v1._vollbild_hinweis';

export function richteVollbildEin(knopf) {
  if (!knopf) return;
  if (alsApp() || !kann()) { knopf.hidden = true; return; }

  const zeige = () => {
    const ist = !!element();
    knopf.setAttribute('aria-pressed', String(ist));
    knopf.title = ist ? 'Vollbild beenden' : 'Vollbild';
  };

  knopf.addEventListener('click', () => {
    if (element()) { merken(false); aus(); return; }
    merken(true);
    an();
    if (istIOS() && !hinweisGezeigt()) zeigeAppHinweis();
  });
  // Fehlt das Vollbild (neue Seite, Wischgeste, Esc), kommt es bei der
  // nächsten Berührung zurück. Nur der Knopf schaltet es dauerhaft aus.
  // Safari zählt erst das Loslassen des Fingers als Berührung, darum
  // pointerup/click statt pointerdown.
  let wartet = false;
  const wieder = (e) => {
    if (!wartet) return;
    if (element() || !gemerkt()) { scharf(false); return; }
    if (e.target === knopf || knopf.contains(e.target)) return;
    scharf(false);
    an().then(() => { if (!element() && gemerkt()) scharf(true); });
  };
  function scharf(ja) {
    wartet = ja;
    const art = ja ? 'addEventListener' : 'removeEventListener';
    window[art]('pointerup', wieder, { capture: true });
    window[art]('click', wieder, { capture: true });
  }
  const geaendert = () => {
    zeige();
    if (!element() && gemerkt()) scharf(true);
  };
  doc.addEventListener('fullscreenchange', geaendert);
  doc.addEventListener('webkitfullscreenchange', geaendert);
  // Im Spielrahmen: beim Schließen des Spiels wieder abmelden
  if (oben !== window) {
    addEventListener('pagehide', () => {
      doc.removeEventListener('fullscreenchange', geaendert);
      doc.removeEventListener('webkitfullscreenchange', geaendert);
    });
  }
  if (gemerkt()) scharf(true);
  zeige();
}

function hinweisGezeigt() {
  try {
    if (localStorage.getItem(HINWEIS) === '1') return true;
    localStorage.setItem(HINWEIS, '1');
  } catch { /* egal */ }
  return false;
}

/** Einmaliger iPad-Hinweis: Home-Bildschirm-App vermeidet die Safari-Warnung. */
function zeigeAppHinweis() {
  const ebene = document.createElement('div');
  ebene.setAttribute('role', 'dialog');
  ebene.setAttribute('aria-label', 'Vollbild auf dem iPad');
  ebene.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(0,0,0,.45);padding:16px;font-family:system-ui,-apple-system,sans-serif;';
  ebene.innerHTML = `
    <div style="max-width:440px;background:#fff;color:#222;border-radius:18px;padding:20px 22px;box-shadow:0 10px 40px rgba(0,0,0,.35);font-size:17px;line-height:1.4">
      <h2 style="margin:0 0 8px;font-size:21px">Tipp für das iPad</h2>
      <p style="margin:0 0 10px">Im Safari-Vollbild kann bei schnellem Tippen eine Warnung erscheinen („Deine Eingabe erfolgt anscheinend im Vollbildmodus“). Das Spiel bleibt dann stehen, bis du weiterspielst.</p>
      <p style="margin:0 0 14px"><b>Ganz ohne Warnung:</b> In Safari auf <b>Teilen</b> <span aria-hidden="true">⬆︎</span> tippen → <b>„Zum Home-Bildschirm“</b>. Dann startet die Spielesammlung als App im Vollbild – auch offline.</p>
      <div style="display:flex;justify-content:flex-end">
        <button type="button" data-w="ok" style="font:inherit;font-weight:700;padding:10px 18px;border-radius:12px;border:0;background:#2f6fd8;color:#fff">Verstanden</button>
      </div>
    </div>`;
  ebene.addEventListener('click', (e) => {
    if (e.target.closest('[data-w="ok"]') || e.target === ebene) ebene.remove();
  });
  document.body.append(ebene);
  ebene.querySelector('[data-w="ok"]').focus();
}
