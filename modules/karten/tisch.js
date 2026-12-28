// ============================================================
//  TISCH – zeigt Karten, bewegt sie und meldet Tippen und Ziehen
//  Kennt keine Regeln. Ein Spiel sagt nur, welche Karte wo liegt:
//
//    tisch.zeige([{ id, karte, offen, x, y, w, z, griff, verzug }], plaetze)
//      id      eindeutige Nummer der Karte auf dem Tisch (wandert mit)
//      karte   0…51 (siehe deck.js), offen: Vorderseite sichtbar?
//      x, y, w linke obere Ecke und Breite; z Reihenfolge; griff: antippbar
//      verzug  Sekunden warten, z. B. beim Austeilen
//      ruhig   beim Verschieben nicht nach oben holen (Handkarten, die man schnell nacheinander antippt)
//    plaetze: [{ id: 'z0', x, y, w, zeichen, text, tipp }]   leere Felder
//
//  Meldet zurück (alle freiwillig):
//    tippe(id), greife(id) → [ids] oder null, lege(ids, { x, y }) nach dem Ziehen
// ============================================================

import { bildVon, RUECKSEITE, zeichenSvg } from './kartenbilder.js';
import { kartenName } from './deck.js';

export const HOEHE = 1.4;       // Kartenhöhe = 1,4 × Breite

export function erstelleTisch(el, melde) {
  const karten = new Map();     // id → { div, karte, offen, x, y, w, z }
  const felder = new Map();
  let optik = 'comic';

  function baueKarte(id) {
    const div = document.createElement('div');
    div.className = 'k';
    div.dataset.id = id;
    div.tabIndex = -1;
    div.innerHTML = '<div class="innen"><img class="hinten" alt="" draggable="false"><img class="vorn" alt="" draggable="false"></div>';
    el.append(div);
    return { div, vorn: div.querySelector('.vorn'), hinten: div.querySelector('.hinten') };
  }
  /** Bild nur wechseln, wenn wirklich eine andere Karte gezeigt wird (nicht, weil sie inzwischen fertig gemalt ist). */
  const setzeBild = (img, k) => {
    const was = `${optik}|${k}`;
    if (img.dataset.was === was) return;
    img.dataset.was = was;
    img.src = bildVon(optik, k);
  };
  const ort = (k, x = k.x, y = k.y) => { k.div.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`; };

  const t = {
    el,
    setzeOptik(o) {
      optik = o;
      for (const k of karten.values()) {
        setzeBild(k.hinten, RUECKSEITE);
        if (k.vorn.hasAttribute('src')) setzeBild(k.vorn, k.karte);
      }
    },
    zeige(liste, plaetze = [], { sofort = false } = {}) {
      if (sofort) el.classList.add('sofort');
      const da = new Set(liste.map((k) => k.id));
      for (const [id, k] of karten) if (!da.has(id)) { k.div.remove(); karten.delete(id); }
      for (const n of liste) {
        let k = karten.get(n.id);
        const neu = !k;
        if (neu) {
          k = baueKarte(n.id);
          karten.set(n.id, k);
          setzeBild(k.hinten, RUECKSEITE);
          if (n.vonX !== undefined) {
            k.div.style.width = `${n.w}px`;
            k.div.style.height = `${n.w * HOEHE}px`;
            ort(k, n.vonX, n.vonY);
            void k.div.offsetWidth;
          }
        }
        const bewegt = k.x !== n.x || k.y !== n.y || neu;
        Object.assign(k, { karte: n.karte, x: n.x, y: n.y, w: n.w, z: n.z, offen: n.offen });
        if (n.offen) setzeBild(k.vorn, n.karte);
        k.div.style.width = `${n.w}px`;
        k.div.style.height = `${n.w * HOEHE}px`;
        k.div.style.setProperty('--verzug', `${n.verzug ?? 0}s`);
        k.div.classList.toggle('offen', !!n.offen);
        k.div.classList.toggle('griff', !!n.griff);
        k.div.setAttribute('aria-label', n.offen ? kartenName(n.karte) : 'verdeckte Karte');
        ort(k);
        // Wer unterwegs ist, liegt oben
        clearTimeout(k.uhr);
        if (bewegt && !sofort && !(n.ruhig && !neu)) {
          k.div.style.zIndex = 1000 + n.z;
          k.uhr = setTimeout(() => { k.div.style.zIndex = k.z; }, 260 + (n.verzug ?? 0) * 1000);
        } else k.div.style.zIndex = n.z;
      }
      const soll = new Set(plaetze.map((p) => p.id));
      for (const [id, f] of felder) if (!soll.has(id)) { f.remove(); felder.delete(id); }
      for (const p of plaetze) {
        let f = felder.get(p.id);
        if (!f) {
          f = document.createElement('div');
          f.dataset.platz = p.id;
          f.tabIndex = -1;
          el.prepend(f);
          felder.set(p.id, f);
        }
        f.className = `platz${p.tipp ? ' griff' : ''}`;
        f.style.cssText = `width:${p.w}px;height:${p.w * HOEHE}px;transform:translate3d(${p.x}px,${p.y}px,0);font-size:${p.w * 0.42}px`;
        const inhalt = p.zeichen ? `<svg viewBox="-14 -14 28 28">${zeichenSvg(p.zeichen, 0, 0, 1, 'currentColor')}</svg>` : p.text ? `<span>${p.text}</span>` : '';
        if (f.dataset.inhalt !== inhalt) f.innerHTML = f.dataset.inhalt = inhalt;
      }
      if (sofort) { void el.offsetWidth; el.classList.remove('sofort'); }
    },
    leer() { t.zeige([], []); },
    /** Karten (Nummern) und Plätze ('p:z0') hervorheben. */
    leuchte(ids = []) {
      const wahl = new Set(ids.map(String));
      for (const [id, k] of karten) k.div.classList.toggle('leuchtet', wahl.has(String(id)));
      for (const [id, f] of felder) f.classList.toggle('leuchtet', wahl.has(`p:${id}`));
    },
    wackle(ids) {
      for (const id of ids) {
        const innen = karten.get(id)?.div.firstChild;
        innen?.animate([0, -5, 5, -4, 3, 0].map((x) => ({ translate: `${x}px 0` })), { duration: 260 });
      }
    },
    /** Kleines Kartenfeuerwerk nach einem Sieg. */
    feier() {
      const b = el.clientWidth, h = el.clientHeight;
      const pause = Math.min(26, 1400 / karten.size);        // auch bei 104 Karten nicht zu lang
      [...karten.values()].sort((a, c) => c.z - a.z).forEach((k, i) => {
        const zx = Math.random() * (b - k.w), hoch = -40 - Math.random() * h * 0.4;
        k.div.style.zIndex = 2000 + i;
        k.div.animate([
          { transform: `translate3d(${k.x}px,${k.y}px,0)` },
          { transform: `translate3d(${(k.x + zx) / 2}px,${Math.max(0, k.y + hoch)}px,0) rotate(${Math.random() * 200 - 100}deg)`, easing: 'ease-in' },
          { transform: `translate3d(${zx}px,${h + 60}px,0) rotate(${Math.random() * 500 - 250}deg)` },
        ], { duration: 1300, delay: i * pause, fill: 'forwards', easing: 'ease-out' });
      });
      return new Promise((fertig) => { setTimeout(fertig, 1300 + karten.size * pause); });
    },
  };

  // ---------- Finger und Maus ----------
  let zug = null;               // { ids, id, platz, startX, startY, aktiv }
  const stelle = (e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function abbrechen() {
    if (!zug) return;
    for (const id of zug.ids ?? []) {
      const k = karten.get(id);
      if (!k) continue;
      k.div.classList.remove('zieht');
      ort(k);
      clearTimeout(k.uhr);
      k.uhr = setTimeout(() => { k.div.style.zIndex = k.z; }, 240);
    }
    zug = null;
  }
  el.addEventListener('pointerdown', (e) => {
    if (zug || e.button > 0) return;
    const div = e.target.closest?.('.k, .platz');
    if (!div) return;
    const id = div.dataset.id === undefined ? null : Number(div.dataset.id);
    zug = { zeiger: e.pointerId, id, platz: div.dataset.platz, ids: id === null ? null : melde.greife?.(id), ...stelle(e), aktiv: false };
    try { el.setPointerCapture(e.pointerId); } catch { /* egal */ }
  });
  el.addEventListener('pointermove', (e) => {
    if (!zug || e.pointerId !== zug.zeiger) return;
    const p = stelle(e), dx = p.x - zug.x, dy = p.y - zug.y;
    if (!zug.aktiv) {
      if (Math.hypot(dx, dy) < 8) return;
      zug.aktiv = true;
      t.leuchte([]);
      zug.ids?.forEach((id, i) => {
        const k = karten.get(id);
        k.div.classList.add('zieht');
        clearTimeout(k.uhr);
        k.div.style.zIndex = 3000 + i;
      });
    }
    zug.ids?.forEach((id) => { const k = karten.get(id); if (k) ort(k, k.x + dx, k.y + dy); });
  });
  el.addEventListener('pointerup', (e) => {
    if (!zug || e.pointerId !== zug.zeiger) return;
    const z = zug, p = stelle(e);
    if (!z.aktiv) {
      zug = null;
      melde.tippe?.(z.id, z.platz);
      return;
    }
    const erste = z.ids?.length ? karten.get(z.ids[0]) : null;
    abbrechen();
    if (erste) melde.lege?.(z.ids, { x: erste.x + p.x - z.x + erste.w / 2, y: erste.y + p.y - z.y + erste.w * 0.5 });
  });
  el.addEventListener('pointercancel', abbrechen);
  // Tastatur und Gamepad lösen „click“ aus, der Finger nicht (pointerType ist dann gesetzt)
  t.waehle = (div) => melde.tippe?.(div.dataset.id === undefined ? null : Number(div.dataset.id), div.dataset.platz);
  return t;
}
