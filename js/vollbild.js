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
//  - iPad/iPhone-Safari: Im Vollbild warnt Safari bei vielen schnellen
//    Tippern „Deine Eingabe erfolgt anscheinend im Vollbildmodus“
//    (Schutz vor gefälschten Tastaturen, lässt sich nicht abschalten).
//    Deshalb zeigt der Knopf dort zuerst einen Hinweis: Als App auf dem
//    Home-Bildschirm läuft die Sammlung im Vollbild – ganz ohne Warnung.
//    „Trotzdem Vollbild“ bleibt möglich, wird dort aber nicht „fixiert“
//    (sonst käme das Vollbild – und die Warnung – immer wieder).
// ============================================================

const SCHLUESSEL = 'spielesammlung.v1._vollbild';

const alsApp = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
const element = () => document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
const istIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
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
    if (element()) { merken(false); aus(); }
    else if (istIOS()) zeigeAppHinweis(() => { merken(true); an(); });
    else { merken(true); an(); }
  });
  // „Fixiert“: Fällt das Vollbild versehentlich weg (Wischgeste, Esc),
  // kommt es bei der nächsten Berührung zurück. Nur der Knopf beendet es.
  const wieder = (e) => {
    if (element() || !gemerkt() || istIOS() || e.target === knopf || knopf.contains(e.target)) return;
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

/** iPad-Hinweis: Home-Bildschirm-App statt Safari-Vollbild (ohne Tastatur-Warnung). */
function zeigeAppHinweis(trotzdem) {
  const ebene = document.createElement('div');
  ebene.setAttribute('role', 'dialog');
  ebene.setAttribute('aria-label', 'Vollbild auf dem iPad');
  ebene.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(0,0,0,.45);padding:16px;font-family:system-ui,-apple-system,sans-serif;';
  ebene.innerHTML = `
    <div style="max-width:440px;background:#fff;color:#222;border-radius:18px;padding:20px 22px;box-shadow:0 10px 40px rgba(0,0,0,.35);font-size:17px;line-height:1.4">
      <h2 style="margin:0 0 8px;font-size:21px">Vollbild auf dem iPad</h2>
      <p style="margin:0 0 10px">Im Safari-Vollbild zeigt das iPad bei schnellem Tippen eine Warnung („Deine Eingabe erfolgt anscheinend im Vollbildmodus“).</p>
      <p style="margin:0 0 14px"><b>Besser:</b> In Safari auf <b>Teilen</b> <span aria-hidden="true">⬆︎</span> tippen → <b>„Zum Home-Bildschirm“</b>. Dann startet die Spielesammlung als App im Vollbild – ohne Warnung und auch offline.</p>
      <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap">
        <button type="button" data-w="trotzdem" style="font:inherit;padding:10px 14px;border-radius:12px;border:1px solid #bbb;background:#f3f3f3;color:#222">Trotzdem Vollbild</button>
        <button type="button" data-w="ok" style="font:inherit;font-weight:700;padding:10px 18px;border-radius:12px;border:0;background:#2f6fd8;color:#fff">Verstanden</button>
      </div>
    </div>`;
  const zu = () => ebene.remove();
  ebene.addEventListener('click', (e) => {
    const w = e.target.closest('[data-w]')?.dataset.w;
    if (w === 'trotzdem') { zu(); trotzdem(); }
    else if (w === 'ok' || e.target === ebene) zu();
  });
  document.body.append(ebene);
  ebene.querySelector('[data-w="ok"]').focus();
}
