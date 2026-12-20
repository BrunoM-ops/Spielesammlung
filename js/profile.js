// ============================================================
//  SPIELERPROFILE („Wer spielt heute?“)
//  Gilt für alle Module. Jedes Kind hat ein Symbol, einen Namen
//  und eine Farbe. Module bekommen die Profil-ID beim Start
//  (Parameter player=…) und speichern Siege/Sterne pro Profil.
//
//  Speicher-Schlüssel: "spielesammlung.v1._profile"
//  {
//    "version": 1,
//    "profile": [ { "id": "p1a2b3", "name": "Lea", "symbol": "🦊", "farbe": "#ff8a4c" } ],
//    "aktiv": "p1a2b3"          // zuletzt gewählt (oder "gast")
//  }
// ============================================================

const SCHLUESSEL = 'spielesammlung.v1._profile';

export const SYMBOLE = ['🦊', '🐻', '🐼', '🐸', '🦁', '🐯', '🐰', '🐨', '🐵', '🦄', '🐙', '🐢', '🐧', '🦉', '🐳', '🐞', '🦖', '🐝', '🚀', '⚽'];
export const FARBEN = ['#ff8a4c', '#3fa66b', '#2f8fd8', '#7a5bc4', '#d6455d', '#c9a227', '#1f9e9a', '#5b6577'];

export const GAST = Object.freeze({ id: 'gast', name: 'Gast', symbol: '🙂', farbe: '#9a94a6', gast: true });

function lesen() {
  try {
    const d = JSON.parse(localStorage.getItem(SCHLUESSEL));
    if (d && Array.isArray(d.profile)) return d;
  } catch { /* leer */ }
  return { version: 1, profile: [], aktiv: null };
}

function schreiben(d) {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ ...d, version: 1 })); } catch { /* Speicher voll */ }
}

/** Alle gespeicherten Profile (ohne Gast). */
export function alleProfile() {
  return lesen().profile;
}

/** Profil zu einer ID – unbekannt oder "gast" ergibt den Gast. */
export function profil(id) {
  return lesen().profile.find((p) => p.id === id) ?? GAST;
}

/** Das zuletzt gewählte Profil. */
export function aktivesProfil() {
  return profil(lesen().aktiv);
}

export function setzeAktiv(id) {
  const d = lesen();
  d.aktiv = id;
  schreiben(d);
}

/** Legt ein Profil an oder ändert es (mit id). Gibt das Profil zurück. */
export function speichereProfil({ id, name, symbol, farbe }) {
  const d = lesen();
  const sauber = { name: String(name || 'Spieler').trim().slice(0, 16), symbol, farbe };
  let p = d.profile.find((x) => x.id === id);
  if (p) Object.assign(p, sauber);
  else {
    p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ...sauber };
    d.profile.push(p);
  }
  schreiben(d);
  return p;
}

export function loescheProfil(id) {
  const d = lesen();
  d.profile = d.profile.filter((p) => p.id !== id);
  if (d.aktiv === id) d.aktiv = null;
  schreiben(d);
}
