// ============================================================
//  SPRACHAUSGABE (für alle Module)
//
//  Liest Text mit der eingebauten Stimme des iPads vor – ohne Internet.
//
//  Benutzung:
//    import { sprich, sprachEnde, schweige } from '../../js/sprache.js';
//    await sprich('It\'s a cat.', { lang: 'en-GB' });   // wartet bis zum Ende
//    await sprachEnde();                                // wartet auf den laufenden Satz
//
//  Warum so umständlich? Safari auf dem iPad hat ein paar Eigenheiten:
//   - Der Satz bricht ab oder „vergisst“ sein Ende, wenn das Programm
//     keinen Verweis mehr darauf hält. Darum merken wir uns den Satz.
//   - Kommt ein neuer Satz direkt nach cancel(), wird er manchmal
//     verschluckt. Darum warten wir dann einen kurzen Moment.
//   - Wer nach einer Antwort gleich zur nächsten Aufgabe springt, schneidet
//     den Satz ab. Darum gibt es sprachEnde(): erst weiter, wenn fertig.
//  Kommt das Ende-Signal nie (passiert selten), endet das Warten nach
//  einer geschätzten Sprechdauer von selbst.
// ============================================================

const synth = typeof window !== 'undefined' ? window.speechSynthesis ?? null : null;

export const kannSprechen = () => !!synth;

let aktuell = null;              // laufender Satz (Verweis festhalten, siehe oben)
let ende = Promise.resolve();    // erfüllt, sobald der laufende Satz fertig ist
let nummer = 0;

/** Spricht text. Gibt ein Versprechen zurück, das am Satzende erfüllt ist. */
export function sprich(text, { lang = 'en-GB', stimme = null, rate = 0.85, pitch = 1 } = {}) {
  if (!synth || !text) return Promise.resolve();
  const meine = ++nummer;
  const warUnterwegs = synth.speaking || synth.pending;
  if (warUnterwegs) synth.cancel();

  ende = new Promise((fertig) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = stimme?.lang ?? lang;
    if (stimme) u.voice = stimme;
    u.rate = rate;
    u.pitch = pitch;
    // Sicherheitsnetz: geschätzte Dauer (ca. 13 Zeichen pro Sekunde bei rate 1)
    const schaetzung = 800 + (text.length * 1000) / (13 * rate);
    const notfall = setTimeout(fertig, schaetzung * 1.8 + 1500);
    const aus = () => { clearTimeout(notfall); if (aktuell === u) aktuell = null; fertig(); };
    u.onend = aus;
    u.onerror = aus;
    aktuell = u;
    const los = () => {
      if (meine !== nummer) { aus(); return; } // inzwischen kam ein neuer Satz
      synth.resume?.();
      synth.speak(u);
    };
    if (warUnterwegs) setTimeout(los, 80); else los();
  });
  return ende;
}

/** Wartet, bis der gerade gesprochene Satz fertig ist. */
export const sprachEnde = () => ende;

/** Bricht die Sprachausgabe ab (z. B. beim Verlassen einer Übung). */
export function schweige() {
  nummer++;
  if (synth && (synth.speaking || synth.pending)) synth.cancel();
}
