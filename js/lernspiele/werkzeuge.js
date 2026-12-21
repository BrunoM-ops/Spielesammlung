// ============================================================
//  LERNSPIELE – kleine Helfer, die alle Spielformen nutzen
//
//  - html(), mischen(), zufall(), sterneHtml()
//  - erstelleVerteiler(): verteilt Steuerung (Tastatur, Gamepad)
//    an den gerade aktiven Bildschirm. Ohne eigenen Handler wird
//    mit den Pfeilen zwischen den Knöpfen gewechselt und mit „ok“
//    gedrückt – so ist jedes Menü auch mit dem Gamepad bedienbar.
//  - zahlenfeld(): Ziffernblock zum Antippen
// ============================================================

import { erstelleSteuerung } from '../input.js';

export const $ = (id) => document.getElementById(id);

export function html(t) {
  return String(t ?? '').replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
}

export function mischen(liste) {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const zufall = (liste) => liste[Math.floor(Math.random() * liste.length)];

/** ★★☆ als HTML (anzahl von max). */
export function sterneHtml(anzahl, max = 3) {
  return Array.from({ length: max }, (_, i) => (i < anzahl ? '★' : '<span class="leer">★</span>')).join('');
}

export const warte = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------
//  Verteiler für die Steuerung
// ------------------------------------------------------------
export function erstelleVerteiler() {
  // Backspace soll im Zahlenfeld löschen, nicht „zurück“ bedeuten.
  const steuerung = erstelleSteuerung({ tastenBelegung: { Backspace: null } });
  let eigene = null;           // Handler des aktiven Spiels
  let zurueck = () => {};      // was „zurück“ ohne eigenen Handler macht

  const fokusWurzel = () => document.querySelector('.ebene:not([hidden])') ?? document.body;

  function knoepfe() {
    return [...fokusWurzel().querySelectorAll('button:not(:disabled), [data-fokus]')]
      .filter((b) => b.offsetParent !== null && !b.closest('[hidden]'));
  }

  function bewege(richtung) {
    const alle = knoepfe();
    if (!alle.length) return;
    const jetzt = document.activeElement;
    if (!alle.includes(jetzt)) {
      // Startknopf, sonst der erste Knopf im Spiel – nicht der Haus-Knopf
      (alle.find((b) => b.matches('[data-start]')) ?? alle.find((b) => b.closest('.buehne')) ?? alle[0]).focus();
      return;
    }
    const r = jetzt.getBoundingClientRect();
    const mx = r.left + r.width / 2, my = r.top + r.height / 2;
    const [dx, dy] = { links: [-1, 0], rechts: [1, 0], hoch: [0, -1], runter: [0, 1] }[richtung];
    let bester = null, bestWert = Infinity;
    for (const b of alle) {
      if (b === jetzt) continue;
      const q = b.getBoundingClientRect();
      const vx = q.left + q.width / 2 - mx, vy = q.top + q.height / 2 - my;
      const vor = vx * dx + vy * dy;            // Abstand in Pfeilrichtung
      if (vor <= 4) continue;
      const seit = Math.abs(vx * dy) + Math.abs(vy * dx); // Abweichung zur Seite
      const wert = vor + seit * 2.5;
      if (wert < bestWert) { bestWert = wert; bester = b; }
    }
    bester?.focus();
    bester?.scrollIntoView?.({ block: 'nearest' });
  }

  const standard = {
    hoch: () => bewege('hoch'), runter: () => bewege('runter'),
    links: () => bewege('links'), rechts: () => bewege('rechts'),
    ok: () => { const b = document.activeElement; if (b && knoepfe().includes(b)) b.click(); else bewege('runter'); },
    zurueck: () => zurueck(),
  };

  for (const a of ['hoch', 'runter', 'links', 'rechts', 'ok', 'zurueck', 'extra', 'wechseln']) {
    steuerung.bei(a, () => {
      const fn = eigene?.[a] ?? standard[a];
      fn?.();
    });
  }

  // Ziffern und Löschen direkt von der Tastatur
  addEventListener('keydown', (e) => {
    if (!eigene || e.repeat) return;
    const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
    if (m && eigene.ziffer) { e.preventDefault(); eigene.ziffer(m[1]); }
    else if ((e.code === 'Backspace' || e.code === 'Delete') && eigene.loeschen) { e.preventDefault(); eigene.loeschen(); }
    else if (e.key?.length === 1 && /[a-zäöüß]/i.test(e.key) && eigene.buchstabe) { e.preventDefault(); eigene.buchstabe(e.key); }
  });

  return {
    steuerung,
    /** Handler des aktiven Spiels setzen (null = Menü-Steuerung). */
    setze(handler) { eigene = handler; },
    /** Was „zurück“ (Esc, Gamepad B) im Menü macht. */
    beiZurueck(fn) { zurueck = fn; },
    fokusAufStart() { setTimeout(() => (document.querySelector('[data-start]') ?? null)?.focus({ preventScroll: true }), 30); },
  };
}

// ------------------------------------------------------------
//  Zahlenfeld 7 8 9 / 4 5 6 / 1 2 3 / ⌫ 0 OK
// ------------------------------------------------------------
export function zahlenfeldHtml() {
  const t = [7, 8, 9, 4, 5, 6, 1, 2, 3].map((z) => `<button type="button" data-ziffer="${z}">${z}</button>`).join('');
  return `<div class="zahlenfeld">${t}
    <button type="button" data-ziffer="weg" aria-label="Löschen">⌫</button>
    <button type="button" data-ziffer="0">0</button>
    <button type="button" data-ziffer="ok" class="ok" aria-label="Fertig">OK</button></div>`;
}

/** Verbindet ein Zahlenfeld mit Funktionen. Reagiert schon beim Antippen (pointerdown) – das ist schneller. */
export function verbindeZahlenfeld(feld, { ziffer, loeschen, ok }) {
  feld.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-ziffer]');
    if (!b) return;
    e.preventDefault();
    b.classList.add('gedrueckt');
    setTimeout(() => b.classList.remove('gedrueckt'), 90);
    const z = b.dataset.ziffer;
    if (z === 'weg') loeschen();
    else if (z === 'ok') ok();
    else ziffer(z);
  });
  // Gamepad/Tastatur: Knopf mit Fokus und „ok“ → click
  feld.addEventListener('click', (e) => {
    if (e.detail !== 0) return; // echte Klicks kamen schon über pointerdown
    const z = e.target.closest('[data-ziffer]')?.dataset.ziffer;
    if (!z) return;
    if (z === 'weg') loeschen(); else if (z === 'ok') ok(); else ziffer(z);
  });
}

/** 3 – 2 – 1 – Los! (gibt ein Promise zurück) */
export async function countdown(wurzel, tick) {
  const el = document.createElement('div');
  el.className = 'countdown';
  wurzel.append(el);
  for (const t of ['3', '2', '1']) {
    el.innerHTML = `<span>${t}</span>`;
    tick?.();
    await warte(550);
  }
  el.remove();
}
