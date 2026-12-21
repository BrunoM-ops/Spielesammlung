// ============================================================
//  MATHE – Lernstand pro Kind
//
//  Liegt im gemeinsamen Speicherstand (Schlüssel spielesammlung.v1.mathe)
//  unter fortschritt.spieler[<profil-id>]:
//  {
//    "aufgaben": { "7x8": { "box": 3, "n": 9, "ok": 7, "ms": 2400 } },  // Lernkartei
//    "reihen":   { "7": { "entdeckt": true, "uebung": 2, "blitz": 14 } },  // Sterne / Bestwerte
//    "rekorde":  { "blitzrunde:alle": 23 },                               // Bestwert je Spiel+Thema
//    "sterne": 12
//  }
//
//  Lernkartei (Leitner-Prinzip): Jede Aufgabe liegt in Fach 0–5.
//  Richtig und schnell (unter 4 s) → ein Fach höher. Falsch → Fach 0.
//  Ab Fach 3 gilt die Aufgabe als „sitzt“.
// ============================================================

import { ladeSpielstand, speichereSpielstand, neuerHighscore } from '../../js/storage.js';

const GAME = 'mathe';
export const SITZT = 3;

export function erstelleLernstand(playerId, name = '') {
  const stand = ladeSpielstand(GAME);
  stand.fortschritt.spieler ??= {};
  const ich = (stand.fortschritt.spieler[playerId] ??= {});
  ich.aufgaben ??= {};
  ich.reihen ??= {};
  ich.rekorde ??= {};
  ich.sterne ??= 0;

  let speicherTimer = 0;
  const speichern = () => { clearTimeout(speicherTimer); speicherTimer = setTimeout(() => speichereSpielstand(GAME, stand), 300); };
  const sofort = () => { clearTimeout(speicherTimer); speichereSpielstand(GAME, stand); };

  return {
    stand,
    ich,
    speichern: sofort,
    box: (id) => ich.aufgaben[id]?.box ?? 0,
    info: (id) => ich.aufgaben[id] ?? null,

    merke(id, richtig, ms) {
      const a = (ich.aufgaben[id] ??= { box: 0, n: 0, ok: 0, ms: 0 });
      a.n++;
      if (richtig) {
        a.ok++;
        a.ms = a.ms ? Math.round(a.ms * 0.7 + ms * 0.3) : Math.round(ms);
        if (ms < 4000) a.box = Math.min(5, a.box + 1);
        else a.box = Math.max(1, a.box);
      } else {
        a.box = 0;
      }
      speichern();
    },

    reihe: (id) => (ich.reihen[id] ??= {}),

    /** Sterne gibt es nur für Verbesserungen – so lohnt sich „besser werden“, nicht „oft spielen“. */
    sterneFuer(reiheId, schritt, sterne) {
      const r = (ich.reihen[reiheId] ??= {});
      const vorher = r[schritt] ?? 0;
      const neu = Math.max(0, sterne - vorher);
      if (neu) {
        r[schritt] = sterne;
        ich.sterne += neu;
        stand.sterne += neu;
      }
      sofort();
      return neu;
    },

    /** Bestwert eintragen. Gibt true zurück, wenn es ein neuer Rekord ist. */
    rekord(schluessel, punkte, schwierigkeit) {
      const alt = ich.rekorde[schluessel] ?? 0;
      const neu = punkte > alt;
      if (neu) ich.rekorde[schluessel] = punkte;
      sofort();
      if (punkte > 0) neuerHighscore(GAME, { punkte, name, modus: schluessel, schwierigkeit });
      // neuerHighscore speichert selbst – unseren Stand danach neu schreiben, damit nichts verloren geht
      const frisch = ladeSpielstand(GAME);
      stand.highscores = frisch.highscores;
      sofort();
      return neu && alt > 0 ? 'neu' : neu ? 'erster' : false;
    },

    /** Wie viele Malaufgaben (1·1 bis 10·10 bzw. 20·20) sitzen schon? */
    zaehleSitzt(groesse = 10) {
      let n = 0;
      for (let a = 1; a <= groesse; a++) for (let b = 1; b <= groesse; b++) if ((ich.aufgaben[`${a}x${b}`]?.box ?? 0) >= SITZT) n++;
      return n;
    },

    /** Die schwächsten Malaufgaben (für „Schwierige Aufgaben üben“). */
    schwaechste(anzahl = 10, groesse = 10) {
      const alle = [];
      for (let a = 1; a <= groesse; a++) for (let b = 1; b <= groesse; b++) {
        if (groesse > 10 && a <= 10 && b <= 10) continue; // große Tafel: nur das große 1×1
        const i = ich.aufgaben[`${a}x${b}`];
        if (!i) continue;
        alle.push({ a, b, wert: i.box * 10 + (i.ok / i.n) * 5 - Math.min(5, i.ms / 1000) });
      }
      return alle.filter((x) => x.wert < SITZT * 10).sort((x, y) => x.wert - y.wert).slice(0, anzahl);
    },
  };
}
