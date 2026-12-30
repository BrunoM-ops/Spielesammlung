// ============================================================
//  JUMP & RUN – Touch-Knöpfe fürs iPad
//  Links ein Steuerkreuz (mit dem Finger darüber wischen geht),
//  rechts "Springen" und "Extra" (Schwert/Pfeil).
//  Alles landet in der gemeinsamen Steuerung (input.js).
// ============================================================

const RICHTUNGEN = ['links', 'rechts', 'hoch', 'runter'];

export function erstelleTouch(steuerung) {
  const kreuz = document.getElementById('steuerkreuz');
  const punkt = document.getElementById('steuerkreuz-punkt');
  const sprung = document.getElementById('knopf-sprung');
  const extra = document.getElementById('knopf-extra');
  const schild = document.getElementById('knopf-schild');
  let kreuzFinger = null;
  const aktiv = new Set();

  function setzeRichtungen(neu) {
    for (const r of RICHTUNGEN) {
      if (neu.has(r) && !aktiv.has(r)) { steuerung.druecke(r); aktiv.add(r); }
      if (!neu.has(r) && aktiv.has(r)) { steuerung.loslassen(r); aktiv.delete(r); }
    }
  }

  function kreuzBewegt(e) {
    const box = kreuz.getBoundingClientRect();
    const dx = e.clientX - (box.left + box.width / 2);
    const dy = e.clientY - (box.top + box.height / 2);
    const neu = new Set();
    const r = box.width / 2;
    // Waagerecht reagiert früh, senkrecht erst bei deutlichem Ausschlag,
    // damit man beim Laufen nicht aus Versehen das Schild hebt.
    if (dx < -r * 0.18) neu.add('links');
    if (dx > r * 0.18) neu.add('rechts');
    if (dy < -r * 0.45) neu.add('hoch');
    if (dy > r * 0.45) neu.add('runter');
    setzeRichtungen(neu);
    const max = r * 0.45;
    const len = Math.hypot(dx, dy) || 1;
    const f = Math.min(1, max / len);
    punkt.style.transform = `translate(${dx * f}px, ${dy * f}px)`;
  }

  function kreuzLos() {
    kreuzFinger = null;
    setzeRichtungen(new Set());
    punkt.style.transform = '';
  }

  kreuz.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    kreuzFinger = e.pointerId;
    kreuz.setPointerCapture(e.pointerId);
    kreuzBewegt(e);
  });
  kreuz.addEventListener('pointermove', (e) => { if (e.pointerId === kreuzFinger) kreuzBewegt(e); });
  for (const art of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    kreuz.addEventListener(art, (e) => { if (e.pointerId === kreuzFinger) kreuzLos(); });
  }

  function knopf(el, aktion) {
    let finger = null;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      finger = e.pointerId;
      el.setPointerCapture(e.pointerId);
      el.classList.add('gedrueckt');
      steuerung.druecke(aktion);
    });
    const los = (e) => {
      if (e.pointerId !== finger) return;
      finger = null;
      el.classList.remove('gedrueckt');
      steuerung.loslassen(aktion);
    };
    for (const art of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(art, los);
  }
  knopf(sprung, 'ok');
  knopf(extra, 'extra');
  knopf(schild, 'schild');

  // Kein Zoomen/Scrollen durch Doppeltippen oder Wischen
  document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('.ebene')) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', (e) => e.preventDefault());

  return {
    alleLos() { kreuzLos(); },
    /** Symbol auf dem Extra-Knopf passend zur aktiven Waffe. */
    symbol(held) {
      const bilder = {
        nichts: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/></svg>',
        schwert: '<svg viewBox="0 0 24 24"><path d="M5 19 L17 7 M17 7 l2 -3 l-3 2 M7 13 l4 4 M4 20 l2 -2"/></svg>',
        bogen: '<svg viewBox="0 0 24 24"><path d="M7 4 q10 8 0 16 M7 4 v16 M4 12 h16 M20 12 l-3 -3 M20 12 l-3 3"/></svg>',
        dreifach: '<svg viewBox="0 0 24 24"><path d="M3 12 h17 M20 12 l-3 -3 M20 12 l-3 3 M3 9 l16 -5 M19 4 l-4 -1 M3 15 l16 5 M19 20 l-4 1"/></svg>',
      };
      const art = held.waffe === 'bogen' && held.bogen ? (held.bogen === 2 ? 'dreifach' : 'bogen')
        : held.ruestung ? 'schwert' : 'nichts';
      extra.innerHTML = bilder[art];
      extra.classList.toggle('aus', art === 'nichts');
      schild.hidden = !held.ruestung;
    },
  };
}
