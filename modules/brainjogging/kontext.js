// ============================================================
//  BRAINJOGGING – Kontext: was jedes Spiel vom Mantel bekommt
//
//  Ein Spiel ist ein Eintrag mit diesen Feldern:
//  {
//    id, name, symbol,
//    text        eine Zeile für die Kachel
//    anleitung   2–3 kurze Sätze vor dem Start
//    trainiert   was man dabei übt
//    kurz        true = darf im Tagestraining vorkommen
//    starte(k)   baut das Spiel in k.wurzel auf
//  }
//
//  k (Kontext):
//    k.wurzel            leeres Element für das Spiel
//    k.stufe             1 (leicht) bis 10 (schwer)
//    k.check             true = läuft als Teil des Kopf-Checks
//    k.warte(ms)         wartet; geht nach dem Verlassen nie weiter
//    k.zeit(sek, fn)     Zeitbalken; ruft fn, wenn die Zeit um ist
//    k.oben(l, m, r)     Text in der Kopfzeile
//    k.gut() / k.schlecht()   Geräusch
//    k.tasten(handler)   eigene Tasten/Gamepad-Aktionen (sonst: Pfeile wählen Knöpfe)
//    k.fertig({ quote, werte, text, mass })
//        quote 0–1 (→ Sterne), werte [[zahl, text], …], text (HTML, z. B. Lösung),
//        mass 0–100 nur für den Kopf-Check
//    k.zustand = () => ({…})  optional: für „Weiterspielen?“
//    k.fortsetzen        der gemerkte Zustand (oder null)
// ============================================================

import { spiele } from '../../js/lernspiele/klang.js';

export function erstelleKontext(buehne, { stufe, optik, verteiler, beiEnde, check = false, fortsetzen = null }) {
  let aktiv = true;
  let bild = 0;
  buehne.innerHTML = `<div class="spiel bj">
      <div class="kopfzeile"><span data-o="l"></span><span class="mitte" data-o="m"></span><span data-o="r"></span></div>
      <div class="zeitbalken" hidden><i></i></div>
      <div class="bj-feld"></div>
    </div>`;
  const balken = buehne.querySelector('.zeitbalken');
  verteiler.setze(null);

  const k = {
    wurzel: buehne.querySelector('.bj-feld'),
    stufe, check, fortsetzen, zustand: null,
    aktiv: () => aktiv,
    warte: (ms) => new Promise((r) => setTimeout(() => { if (aktiv) r(); }, ms)),
    oben(l = '', m = '', r = '') {
      for (const [o, t] of [['l', l], ['m', m], ['r', r]]) buehne.querySelector(`[data-o="${o}"]`).textContent = t;
    },
    zeit(sek, fn) {
      balken.hidden = false;
      const alles = sek * 1000;
      let rest = alles, vorher = performance.now();
      const lauf = (t) => {
        if (!aktiv) return;
        rest -= Math.min(250, Math.max(0, t - vorher)); // App im Hintergrund: Zeit bleibt stehen
        vorher = t;
        balken.firstElementChild.style.transform = `scaleX(${Math.max(0, rest / alles)})`;
        balken.classList.toggle('knapp', rest < 8000);
        if (rest <= 0) fn(); else bild = requestAnimationFrame(lauf);
      };
      bild = requestAnimationFrame(lauf);
    },
    gut: () => spiele('richtig', optik()),
    schlecht: () => spiele('falsch', optik()),
    tick: () => spiele('tick', optik()),
    tasten: (h) => verteiler.setze(h),
    fertig(erg) {
      if (!aktiv) return;
      k.stopp();
      beiEnde({ ...erg, quote: Math.min(1, Math.max(0, erg.quote)) });
    },
    stopp() {
      aktiv = false;
      cancelAnimationFrame(bild);
      verteiler.setze(null);
    },
  };
  return k;
}

/** Reagiert sofort beim Berühren; Tastatur/Gamepad (click ohne Finger) geht auch. */
export function beiTipp(wurzel, wahl, fn) {
  const los = (e) => {
    const b = e.target.closest(wahl);
    if (b && wurzel.contains(b) && !b.disabled) { e.preventDefault(); fn(b); }
  };
  wurzel.addEventListener('pointerdown', los);
  wurzel.addEventListener('click', (e) => { if (e.detail === 0) los(e); });
}

/** Spielt n Runden. runde(i) gibt true/false (oder 0–1) zurück. */
export async function runden(k, n, runde, werte = 'richtig') {
  let summe = 0, voll = 0;
  for (let i = 0; i < n; i++) {
    k.oben(`Runde ${i + 1}/${n}`, '', `✓ ${voll}`);
    const e = Number(await runde(i));
    if (!k.aktiv()) return;
    summe += e;
    if (e === 1) voll++;
    k.oben(`Runde ${i + 1}/${n}`, '', `✓ ${voll}`);
  }
  k.fertig({ quote: summe / n, mass: Math.round(100 * summe / n), werte: [[`${voll} von ${n}`, werte]] });
}

/** Zufallszahl von a bis b (beide möglich). */
export const zahl = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
