// ============================================================
//  DEUTSCH – Bildschirm-Tastatur
//  Eigene Tastatur statt der iPad-Tastatur: keine Autokorrektur,
//  keine Wortvorschläge (sonst schreibt das iPad die Lösung vor),
//  große Tasten mit ä, ö, ü und ß. Eine echte Tastatur geht auch.
// ============================================================

// Zusatzreihe zum Schreiben ganzer Texte
const TEXT_REIHE = ['„', '“', ',', ' ', '.', '!', '?', ':'];

const REIHEN = [
  ['q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p', 'ü'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ö', 'ä'],
  ['⇧', 'y', 'x', 'c', 'v', 'b', 'n', 'm', 'ß', '⌫'],
];

/**
 * erstelleTastatur(element, { taste(z), loeschen(), fertig() })
 * Gibt { setzeGross(bool), beenden() } zurück.
 */
export function erstelleTastatur(el, { taste, loeschen, fertig, text = false }) {
  let gross = false;
  const reihen = text ? [...REIHEN, TEXT_REIHE] : REIHEN;

  el.classList.add('tastatur');
  el.innerHTML = reihen.map((reihe) => `<div class="t-reihe">${reihe.map((z) => {
    const art = z === '⇧' ? 'umschalt' : z === '⌫' ? 'loeschen' : z === ' ' ? 'leer' : /[a-zäöüß]/.test(z) ? 'buchstabe' : 'satzzeichen';
    const label = z === '⇧' ? 'Großbuchstabe' : z === '⌫' ? 'Löschen' : z === ' ' ? 'Leertaste' : z;
    return `<button type="button" class="t-taste ${art}" data-z="${z}" aria-label="${label}">${z === ' ' ? 'Leertaste' : z}</button>`;
  }).join('')}</div>`).join('')
    + (text ? '' : '<div class="t-reihe"><button type="button" class="t-taste fertig" data-z="ok">Fertig ✓</button></div>');

  function zeichneGross() {
    el.classList.toggle('gross', gross);
    el.querySelector('.umschalt')?.setAttribute('aria-pressed', String(gross));
    el.querySelectorAll('.buchstabe').forEach((b) => {
      const z = b.dataset.z;
      b.textContent = gross && z !== 'ß' ? z.toUpperCase() : z;
    });
  }

  function druecke(z) {
    if (z === '⇧') { gross = !gross; zeichneGross(); return; }
    if (z === '⌫') { loeschen(); return; }
    if (z === 'ok') { fertig(); return; }
    taste(gross && /[a-zäöü]/.test(z) ? z.toUpperCase() : z);
    if (gross) { gross = false; zeichneGross(); } // wie beim iPad: nur ein Großbuchstabe
  }

  // pointerdown statt click: schneller beim Tippen
  function zeiger(e) {
    const b = e.target.closest('.t-taste');
    if (!b) return;
    e.preventDefault();
    b.classList.add('gedrueckt');
    setTimeout(() => b.classList.remove('gedrueckt'), 120);
    druecke(b.dataset.z);
  }

  // Echte Tastatur (Computer oder iPad-Tastatur). Enter läuft über die
  // gemeinsame Steuerung („ok“), damit es nicht doppelt zählt.
  function tasteRunter(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Backspace') { e.preventDefault(); loeschen(); return; }
    if (e.key.length === 1 && (/[a-zäöüß]/i.test(e.key) || (text && /[ .,!?:;„“"'()\-]/.test(e.key)))) { e.preventDefault(); taste(e.key); }
  }

  // Gamepad/Pfeiltasten: der Spielteil löst .click() aus (detail = 0)
  function klick(e) {
    const b = e.target.closest('.t-taste');
    if (b && e.detail === 0) druecke(b.dataset.z);
  }

  el.addEventListener('pointerdown', zeiger);
  el.addEventListener('click', klick);
  window.addEventListener('keydown', tasteRunter);
  zeichneGross();

  return {
    setzeGross(wert) { gross = wert; zeichneGross(); },
    beenden() {
      el.removeEventListener('pointerdown', zeiger);
      el.removeEventListener('click', klick);
      window.removeEventListener('keydown', tasteRunter);
      el.innerHTML = '';
    },
  };
}
