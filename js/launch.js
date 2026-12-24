// ============================================================
//  START-PARAMETER (gemeinsame Schnittstelle Mantel <-> Modul)
//
//  Der Mantel startet ein Modul so:
//    modules/<id>/index.html?game=<id>&mode=solo&difficulty=1&lang=de&player=<profil-id>&ansicht=kacheln
//
//  game        Spiel-ID (wie in modules.js)
//  mode        'solo' | 'zuzweit' (später evtl. 'netzwerk')
//  difficulty  1 (leicht) bis 5 (schwer) – bei Lernmodulen = Klassenstufe
//  lang        Sprache der Oberfläche, z. B. 'de'
//  player      ID des gewählten Spielerprofils (siehe profile.js), sonst 'gast'
//  ansicht     Ansicht des Mantels beim Start: 'kacheln' | 'liste' | 'dos'
//              (Module dürfen daraus ihre Optik ableiten, z. B. Mühle)
// ============================================================

export const STANDARD = { mode: 'solo', difficulty: 1, lang: 'de', player: 'gast', ansicht: 'kacheln' };

/** Baut den Link, mit dem der Mantel ein Modul startet. */
export function startLink(modul, params = {}) {
  const p = { ...STANDARD, mode: modul.modi?.[0] ?? STANDARD.mode, ...params };
  const q = new URLSearchParams({
    game: modul.id, mode: p.mode, difficulty: String(p.difficulty), lang: p.lang, player: p.player, ansicht: p.ansicht,
  });
  return `modules/${modul.id}/index.html?${q}`;
}

/** Im Modul aufrufen: liest die Start-Parameter aus der Adresse. */
export function leseStartParameter() {
  const q = new URLSearchParams(location.search);
  const diff = parseInt(q.get('difficulty'), 10);
  return {
    game: q.get('game') ?? '',
    mode: q.get('mode') ?? STANDARD.mode,
    difficulty: Number.isFinite(diff) ? Math.min(5, Math.max(1, diff)) : STANDARD.difficulty,
    lang: q.get('lang') ?? STANDARD.lang,
    player: q.get('player') ?? STANDARD.player,
    ansicht: q.get('ansicht') ?? STANDARD.ansicht,
  };
}

/** Läuft das Modul im Spielrahmen der Startseite? Dann gibt es deren Schnittstelle zurück. */
export function mantelDarueber() {
  try {
    if (window.parent !== window) return window.parent.spielesammlungMantel ?? null;
  } catch { /* fremde Seite */ }
  return null;
}

/** Im Modul aufrufen: zurück zur Startseite. */
export function zurueckZumMantel() {
  const mantel = mantelDarueber();
  if (mantel) mantel.schliesseSpiel();
  else location.href = '../../index.html';
}
