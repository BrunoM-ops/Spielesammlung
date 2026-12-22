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
//  Spielen zwei Kinder gleichzeitig mit zwei Gamepads, bekommt jedes seine
//  eigene Steuerung: erstelleSteuerung({ padNr: 0 }) und erstelleSteuerung({ padNr: 1 })
// ============================================================

export const AKTIONEN = ['hoch', 'runter', 'links', 'rechts', 'ok', 'zurueck', 'extra', 'wechseln'];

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
const STICK_SCHWELLE = 0.5;
const STICK_RUHE = 0.18;      // so weit darf ein Stick von allein danebenstehen

export function erstelleSteuerung({ ziel = window, padBelegung = {}, tastenBelegung = {}, padNr = null } = {}) {
  const tasten = { ...TASTEN, ...tastenBelegung };
  const padKnoepfe = { ...PAD_KNOEPFE, ...padBelegung };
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
    const aktion = tasten[e.code];
    if (!aktion) return;
    // Tasten in Eingabefeldern nicht abfangen
    if (e.target instanceof HTMLElement && e.target.matches('input, textarea')) return;
    e.preventDefault();
    if (!e.repeat) druecke(aktion);
  }

  function tasteHoch(e) {
    const aktion = tasten[e.code];
    if (aktion) loslassen(aktion);
  }

  function allesLoslassen() {
    gehalten.clear();
  }

  // Gamepads müssen regelmäßig abgefragt werden
  function padAbfragen() {
    const jetzt = new Set();
    stick = null;
    const pads = [...(navigator.getGamepads?.() ?? [])].filter(Boolean);
    for (const pad of padNr === null ? pads : pads.slice(padNr, padNr + 1)) {
      for (const [nr, aktion] of Object.entries(padKnoepfe)) {
        if (!aktion) continue;
        if (pad.buttons[nr]?.pressed) jetzt.add(aktion);
      }
      const [x = 0, y = 0] = pad.axes;
      if (!stick && Math.hypot(x, y) > STICK_RUHE) stick = { x, y };
      if (x < -STICK_SCHWELLE) jetzt.add('links');
      if (x > STICK_SCHWELLE) jetzt.add('rechts');
      if (y < -STICK_SCHWELLE) jetzt.add('hoch');
      if (y > STICK_SCHWELLE) jetzt.add('runter');
    }
    jetzt.forEach((a) => { if (!padVorher.has(a)) druecke(a); });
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
    beenden() {
      ziel.removeEventListener('keydown', tasteRunter);
      ziel.removeEventListener('keyup', tasteHoch);
      window.removeEventListener('blur', allesLoslassen);
      cancelAnimationFrame(schleife);
    },
  };
}
