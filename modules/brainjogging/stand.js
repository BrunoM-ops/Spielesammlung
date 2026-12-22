// ============================================================
//  BRAINJOGGING – Speicherstand pro Kind
//
//  Liegt im gemeinsamen Format (Schlüssel spielesammlung.v1.brainjogging)
//  unter fortschritt.spieler[<profil-id>]:
//  {
//    "spiele":  { "memory": { "stufe": 3, "n": 7, "sterne": { "1": 3, "2": 2 } } },
//    "tage":    { "2026-12-21": { "plan": ["memory", …], "fertig": ["memory"], "stempel": false } },
//    "stempel": 12,                                    // gesammelte Tagesstempel
//    "checks":  [ { "datum": "2026-12-21", "wert": 54 } ],  // Kopf-Check, 1× pro Tag
//    "sterne":  31
//  }
// ============================================================

import { ladeSpielstand, speichereSpielstand, neuerHighscore } from '../../js/storage.js';

export const GAME = 'brainjogging';
export const MAX_STUFE = 10;
const TAGE_BEHALTEN = 120;

/** Heutiges Datum in Ortszeit, z. B. "2026-12-21". */
export function heute(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const sterneFuerQuote = (q) => (q >= 0.9 ? 3 : q >= 0.7 ? 2 : q >= 0.4 ? 1 : 0);

export function erstelleStand(playerId, name = '') {
  const stand = ladeSpielstand(GAME);
  stand.fortschritt.spieler ??= {};
  const ich = (stand.fortschritt.spieler[playerId] ??= {});
  ich.spiele ??= {};
  ich.tage ??= {};
  ich.stempel ??= 0;
  ich.checks ??= [];
  ich.sterne ??= 0;

  const speichern = () => speichereSpielstand(GAME, stand);
  const spiel = (id) => (ich.spiele[id] ??= { stufe: 1, n: 0, sterne: {} });

  return {
    stand, ich, speichern, spiel,

    setzeStufe(id, stufe) {
      spiel(id).stufe = Math.min(MAX_STUFE, Math.max(1, stufe));
      speichern();
    },

    /**
     * Runde eintragen. Die Stufe passt sich an: 3 Sterne → eine höher,
     * kein Stern → eine leichter. Sterne gibt es nur für Verbesserungen.
     */
    runde(id, stufe, quote) {
      const s = spiel(id);
      const sterne = sterneFuerQuote(quote);
      const neu = Math.max(0, sterne - (s.sterne[stufe] ?? 0));
      s.n++;
      if (neu) { s.sterne[stufe] = sterne; ich.sterne += neu; stand.sterne += neu; }
      let wechsel = 0;
      if (sterne === 3 && stufe < MAX_STUFE) wechsel = 1;
      else if (sterne === 0 && stufe > 1) wechsel = -1;
      s.stufe = stufe + wechsel;
      speichern();
      return { sterne, neu, wechsel };
    },

    /** Trainingsplan für heute (wird beim ersten Öffnen festgelegt). */
    tag(planer) {
      const h = heute();
      if (!ich.tage[h]) {
        ich.tage[h] = { plan: planer(), fertig: [], stempel: false };
        for (const alt of Object.keys(ich.tage).sort().slice(0, -TAGE_BEHALTEN)) delete ich.tage[alt];
        speichern();
      }
      return ich.tage[h];
    },

    /** Spiel des Tages geschafft. Gibt true zurück, wenn es dafür den Stempel gibt. */
    tagFertig(id) {
      const t = ich.tage[heute()];
      if (!t || !t.plan.includes(id)) return false;
      if (!t.fertig.includes(id)) t.fertig.push(id);
      const stempel = !t.stempel && t.plan.every((x) => t.fertig.includes(x));
      if (stempel) { t.stempel = true; ich.stempel++; }
      speichern();
      return stempel;
    },

    checkHeute: () => ich.checks.find((c) => c.datum === heute()) ?? null,

    /** Kopf-Check eintragen: Nur der erste am Tag zählt. */
    check(wert) {
      if (ich.checks.some((c) => c.datum === heute())) return false;
      ich.checks.push({ datum: heute(), wert });
      ich.checks = ich.checks.slice(-60);
      speichern();
      // neuerHighscore liest und schreibt selbst – danach unseren Stand angleichen
      stand.highscores = neuerHighscore(GAME, { punkte: wert, name, modus: 'kopf-check' }).highscores;
      return true;
    },
  };
}
