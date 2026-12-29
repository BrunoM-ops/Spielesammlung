// ============================================================
//  SPIELRAHMEN – Spiele öffnen sich IN der Startseite
//
//  Warum? Wechselt der Browser die Seite, beendet er das Vollbild.
//  Deshalb lädt der Mantel jedes Modul in einen Rahmen (iframe), der
//  die ganze Fläche bedeckt. Die Startseite bleibt darunter offen –
//  und mit ihr das Vollbild.
//
//  - Der Mantel ruft oeffneSpiel(link) auf.
//  - Das Modul kommt über zurueckZumMantel() (launch.js) zurück;
//    dort wird window.parent.spielesammlungMantel.schliesseSpiel() benutzt.
//  - Die Zurück-Geste des Browsers schließt das Spiel ebenfalls.
//  - Jedes Modul lässt sich weiterhin auch direkt (ohne Rahmen) öffnen.
// ============================================================

let rahmen = null;
let hinterlegung = null;
let nachSchliessen = () => {};

/** Wird nach dem Schließen aufgerufen (z. B. Startseite neu zeichnen). */
export function beimSchliessen(fn) {
  nachSchliessen = fn;
}

export const spielOffen = () => !!rahmen;

/** Farbe ganz oben in der Mitte des Spiels: das zuletzt gezeichnete Element dort
 *  mit Hintergrundfarbe oder Farbverlauf (vom Verlauf zählt die erste deckende Farbe). */
function farbeOben(fenster) {
  try {
    const d = fenster.document;
    const x = fenster.innerWidth / 2;
    // nur deckende Farben (halbdurchsichtige würden falsch wirken)
    const sichtbar = (f) => !!f && f !== 'transparent' && !/rgba\([^)]*,\s*0?\.\d+\)|rgba\([^)]*,\s*0\)/.test(f);
    let farbe = null;
    for (const el of [d.documentElement, d.body, ...d.body.querySelectorAll('*')]) {
      const r = el.getBoundingClientRect();
      if (r.top > 1 || r.bottom < 2 || r.left > x || r.right < x) continue;
      const st = fenster.getComputedStyle(el);
      if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) === 0) continue;
      const verlauf = [...st.backgroundImage.matchAll(/rgba?\([^)]*\)/g)].map((m) => m[0]).find(sichtbar);
      if (sichtbar(verlauf)) farbe = verlauf;
      else if (sichtbar(st.backgroundColor)) farbe = st.backgroundColor;
    }
    return farbe;
  } catch { return null; }
}

export function oeffneSpiel(link) {
  if (rahmen) schliesseSpiel({ ohneVerlauf: true });
  hinterlegung = document.createElement('div');
  hinterlegung.className = 'spiel-hinterlegung';
  rahmen = document.createElement('iframe');
  rahmen.className = 'spielrahmen';
  rahmen.title = 'Spiel';
  rahmen.setAttribute('allow', 'fullscreen; autoplay; gamepad');
  rahmen.src = link;
  rahmen.addEventListener('load', () => {
    const fenster = rahmen?.contentWindow;
    if (!fenster || fenster.location.href === 'about:blank') return;
    fenster.focus();
    // Ränder (z. B. Home-Balken) und Statusleiste in der Farbe des Spiels
    const faerbe = () => {
      if (!hinterlegung) return;
      const farbe = farbeOben(fenster);
      if (!farbe) return;
      hinterlegung.style.background = farbe;
      document.documentElement.style.setProperty('--band-farbe', farbe);
    };
    faerbe();
    setTimeout(faerbe, 600); // manche Spiele färben sich erst nach dem Start
  });
  document.documentElement.classList.add('spiel-offen');
  document.body.append(hinterlegung, rahmen);
  history.pushState({ spiel: link }, '', '#spiel');
}

export function schliesseSpiel({ ohneVerlauf = false } = {}) {
  if (!rahmen) return;
  const alt = rahmen, altHinterlegung = hinterlegung;
  rahmen = null;
  hinterlegung = null;
  // Erst auf eine leere Seite wechseln: Dabei bekommt das Spiel ganz normal
  // „pagehide“ und speichert seinen Stand, die Zeiterfassung bucht.
  const weg = () => { alt.remove(); altHinterlegung.remove(); };
  alt.addEventListener('load', weg, { once: true });
  setTimeout(weg, 400);
  try { alt.contentWindow.location.replace('about:blank'); } catch { weg(); }
  document.documentElement.classList.remove('spiel-offen');
  document.documentElement.style.removeProperty('--band-farbe');
  if (!ohneVerlauf && history.state?.spiel) history.back();
  window.focus();
  nachSchliessen();
}

// Zurück-Geste / Zurück-Taste des Browsers
addEventListener('popstate', () => {
  if (rahmen && !history.state?.spiel) schliesseSpiel({ ohneVerlauf: true });
});

// Beim Neuladen mit „#spiel“ in der Adresse: Adresse aufräumen
if (location.hash === '#spiel') history.replaceState(null, '', location.pathname + location.search);

// Schnittstelle für die Module im Rahmen
window.spielesammlungMantel = { schliesseSpiel: () => schliesseSpiel() };
