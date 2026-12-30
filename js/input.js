// ============================================================
//  GEMEINSAME STEUERUNG
//  Tastatur, Gamepad und Touch-Knöpfe landen alle bei denselben
//  "Aktionen". Spiele fragen nur Aktionen ab, nie einzelne Tasten.
//
//  Aktionen: hoch, runter, links, rechts, ok, zurueck, extra, wechseln
//  ("extra" ist eine zweite Aktionstaste, z. B. Schießen im Jump & Run,
//   "wechseln" z. B. Waffe wechseln)
//
//  Benutzung:
//    const steuerung = erstelleSteuerung();
//    steuerung.bei('ok', () => springen());      // einmal pro Drücken
//    if (steuerung.gedrueckt('links')) { ... }    // gehalten? (für Spiele-Schleifen)
//    const { x, y } = steuerung.achse();          // Richtung -1…1, mit dem Stick auch halbe Kraft
//    knopf.addEventListener('pointerdown', () => steuerung.druecke('links'));
//    knopf.addEventListener('pointerup',   () => steuerung.loslassen('links'));
//    steuerung.beenden();                         // beim Verlassen aufräumen
//
//  Ein Modul darf einzelne Gamepad-Knöpfe oder Tasten anders belegen:
//    erstelleSteuerung({ padBelegung: { 1: 'extra' }, tastenBelegung: { KeyX: 'extra' } })
//  Eigene Belegung zur Laufzeit (z. B. aus einem Menü "Tasten belegen"),
//  mehrere Tasten pro Aktion, Tastatur und Controller getrennt:
//    steuerung.belegen({ tasten: { links: ['ArrowLeft', 'KeyA'] }, pad: { ok: [0] } })
//    steuerung.belegung()                       // aktuelle Belegung (Aktion → Liste)
//    steuerung.lauschen((e) => ...)             // nächste Taste/Knopf abfangen:
//                                               // e = { art: 'taste', code } oder { art: 'pad', nr }
//  Spielen zwei Kinder gleichzeitig mit zwei Gamepads, bekommt jedes seine
//  eigene Steuerung: erstelleSteuerung({ padNr: 0 }) und erstelleSteuerung({ padNr: 1 })
// ============================================================

export const AKTIONEN = ['hoch', 'runter', 'links', 'rechts', 'ok', 'zurueck', 'extra', 'wechseln', 'schwert', 'bogen', 'schild'];

const TASTEN = {
  ArrowUp: 'hoch', KeyW: 'hoch',
  ArrowDown: 'runter', KeyS: 'runter',
  ArrowLeft: 'links', KeyA: 'links',
  ArrowRight: 'rechts', KeyD: 'rechts',
  Enter: 'ok', Space: 'ok',
  Escape: 'zurueck', Backspace: 'zurueck',
  KeyX: 'extra', KeyJ: 'extra', KeyF: 'extra',
  KeyC: 'wechseln', KeyQ: 'wechseln', Tab: 'wechseln',
};

// Standard-Gamepad-Belegung (Xbox/PlayStation/MFi)
// 0 = A/Kreuz, 1 = B/Kreis, 2 = X/Quadrat, 3 = Y/Dreieck, 9 = Start/Menü
const PAD_KNOEPFE = { 0: 'ok', 1: 'zurueck', 2: 'extra', 3: 'wechseln', 4: 'wechseln', 5: 'wechseln', 9: 'zurueck', 12: 'hoch', 13: 'runter', 14: 'links', 15: 'rechts' };

/** Namen der Controller-Knöpfe (Standard-Belegung, Xbox-Beschriftung). */
export const PAD_NAMEN = {
  0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'Back', 9: 'Start',
  10: 'Stick L drücken', 11: 'Stick R drücken', 12: 'Kreuz ⬆', 13: 'Kreuz ⬇', 14: 'Kreuz ⬅', 15: 'Kreuz ➡', 16: 'Home',
};
export const padName = (nr) => PAD_NAMEN[nr] ?? `Knopf ${nr}`;

const TASTEN_NAMEN = {
  ArrowUp: '⬆', ArrowDown: '⬇', ArrowLeft: '⬅', ArrowRight: '➡', Space: 'Leertaste', Enter: 'Enter',
  Escape: 'Esc', Backspace: '⌫', Tab: 'Tab', ShiftLeft: 'Shift links', ShiftRight: 'Shift rechts',
  ControlLeft: 'Strg links', ControlRight: 'Strg rechts', AltLeft: 'Alt', AltRight: 'Alt Gr',
  MetaLeft: 'Cmd', MetaRight: 'Cmd', Semicolon: 'Ö', Quote: 'Ä', BracketLeft: 'Ü', Minus: 'ß',
  Comma: ',', Period: '.', Slash: '-', CapsLock: 'Feststell',
};
/** Lesbarer Name einer Taste (deutsche Tastatur). */
export function tastenName(code) {
  if (TASTEN_NAMEN[code]) return TASTEN_NAMEN[code];
  if (code === 'KeyY') return 'Z';
  if (code === 'KeyZ') return 'Y';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  return code;
}

/** Wandelt "Taste → Aktion" in "Aktion → [Tasten]" um (null = Taste frei). */
function nachAktion(karte, alsZahl) {
  const aus = Object.fromEntries(AKTIONEN.map((a) => [a, []]));
  for (const [k, a] of Object.entries(karte)) {
    for (const x of [a].flat()) if (x && aus[x]) aus[x].push(alsZahl ? Number(k) : k);
  }
  return aus;
}

/** "Aktion → [Tasten]" zurück in "Taste → [Aktionen]". */
function nachTaste(liste) {
  const aus = {};
  for (const [a, ks] of Object.entries(liste ?? {})) {
    if (!AKTIONEN.includes(a)) continue;
    for (const k of ks ?? []) (aus[k] ??= []).includes(a) || aus[k].push(a);
  }
  return aus;
}

/** Standard-Belegung als { tasten: {aktion: [codes]}, pad: {aktion: [nr]} },
 *  mit denselben Änderungen, die ein Modul an erstelleSteuerung gibt. */
export function standardBelegung({ padBelegung = {}, tastenBelegung = {} } = {}) {
  return {
    tasten: nachAktion({ ...TASTEN, ...tastenBelegung }, false),
    pad: nachAktion({ ...PAD_KNOEPFE, ...padBelegung }, true),
  };
}

const STICK_SCHWELLE = 0.5;
const STICK_RUHE = 0.18;      // so weit darf ein Stick von allein danebenstehen

export function erstelleSteuerung({ ziel = window, padBelegung = {}, tastenBelegung = {}, padNr = null } = {}) {
  const start = standardBelegung({ padBelegung, tastenBelegung });
  let tasten = nachTaste(start.tasten);        // code → [aktionen]
  let padKnoepfe = nachTaste(start.pad);       // nr → [aktionen]
  let fang = null;                             // wartet auf die nächste Taste (Menü "Tasten belegen")
  let rohVorher = new Set();
  const gehalten = new Set();
  const zuhoerer = new Map(AKTIONEN.map((a) => [a, new Set()]));
  let padVorher = new Set();
  let schleife = 0;
  let stick = null;

  function druecke(aktion) {
    if (!zuhoerer.has(aktion) || gehalten.has(aktion)) return;
    gehalten.add(aktion);
    zuhoerer.get(aktion).forEach((fn) => fn(aktion));
  }

  function loslassen(aktion) {
    gehalten.delete(aktion);
  }

  function tasteRunter(e) {
    // Tasten in Eingabefeldern nicht abfangen
    if (e.target instanceof HTMLElement && e.target.matches('input, textarea')) return;
    if (fang) {
      if (e.repeat) { e.preventDefault(); return; }
      e.preventDefault();
      const f = fang; fang = null;
      f({ art: 'taste', code: e.code });
      return;
    }
    const aktionen = tasten[e.code];
    if (!aktionen) return;
    e.preventDefault();
    if (!e.repeat) aktionen.forEach(druecke);
  }

  function tasteHoch(e) {
    tasten[e.code]?.forEach(loslassen);
  }

  function allesLoslassen() {
    gehalten.clear();
  }

  // Gamepads müssen regelmäßig abgefragt werden
  function padAbfragen() {
    const jetzt = new Set();
    const roh = new Set();
    stick = null;
    const pads = [...(navigator.getGamepads?.() ?? [])].filter(Boolean);
    for (const pad of padNr === null ? pads : pads.slice(padNr, padNr + 1)) {
      pad.buttons.forEach((b, nr) => {
        if (!b?.pressed) return;
        roh.add(nr);
        padKnoepfe[nr]?.forEach((a) => jetzt.add(a));
      });
      const [x = 0, y = 0] = pad.axes;
      if (!stick && Math.hypot(x, y) > STICK_RUHE) stick = { x, y };
      if (x < -STICK_SCHWELLE) jetzt.add('links');
      if (x > STICK_SCHWELLE) jetzt.add('rechts');
      if (y < -STICK_SCHWELLE) jetzt.add('hoch');
      if (y > STICK_SCHWELLE) jetzt.add('runter');
    }
    const neu = [...roh].find((nr) => !rohVorher.has(nr));
    rohVorher = roh;
    if (fang && neu !== undefined) {
      // Knopf für das Menü abfangen; was er bisher tat, wird diesmal nicht ausgelöst
      const f = fang; fang = null;
      f({ art: 'pad', nr: neu });
    } else {
      jetzt.forEach((a) => { if (!padVorher.has(a)) druecke(a); });
    }
    padVorher.forEach((a) => { if (!jetzt.has(a)) loslassen(a); });
    padVorher = jetzt;
    schleife = requestAnimationFrame(padAbfragen);
  }

  ziel.addEventListener('keydown', tasteRunter);
  ziel.addEventListener('keyup', tasteHoch);
  window.addEventListener('blur', allesLoslassen);
  schleife = requestAnimationFrame(padAbfragen);

  return {
    bei(aktion, fn) {
      zuhoerer.get(aktion)?.add(fn);
      return () => zuhoerer.get(aktion)?.delete(fn);
    },
    gedrueckt: (aktion) => gehalten.has(aktion),
    /** Richtung als { x, y } von -1 bis 1: Stick stufenlos, sonst Pfeiltasten/Steuerkreuz. */
    achse() {
      if (stick) {
        const l = Math.hypot(stick.x, stick.y), k = Math.min(1, (l - STICK_RUHE) / (0.95 - STICK_RUHE)) / l;
        return { x: stick.x * k, y: stick.y * k };
      }
      const g = (a) => (gehalten.has(a) ? 1 : 0);
      return { x: g('rechts') - g('links'), y: g('runter') - g('hoch') };
    },
    druecke,
    loslassen,
    /** Neue Belegung setzen: { tasten: {aktion: [codes]}, pad: {aktion: [nr]} } (fehlende Teile bleiben). */
    belegen({ tasten: t, pad: p } = {}) {
      if (t) tasten = nachTaste(t);
      if (p) padKnoepfe = nachTaste(p);
      gehalten.clear();
      padVorher = new Set();
    },
    belegung: () => ({ tasten: nachAktion(tasten, false), pad: nachAktion(padKnoepfe, true) }),
    /** Die nächste Taste oder den nächsten Controller-Knopf abfangen (einmal). Gibt "abbrechen" zurück. */
    lauschen(fn) {
      fang = fn;
      gehalten.clear();
      return () => { if (fang === fn) fang = null; };
    },
    beenden() {
      ziel.removeEventListener('keydown', tasteRunter);
      ziel.removeEventListener('keyup', tasteHoch);
      window.removeEventListener('blur', allesLoslassen);
      cancelAnimationFrame(schleife);
    },
  };
}
