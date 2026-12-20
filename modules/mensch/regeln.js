// ============================================================
//  MENSCH ÄRGERE DICH NICHT – Regeln und Computergegner
//  (ohne Anzeige, nur Logik)
//
//  Plätze (Farben) im Uhrzeigersinn, so liegen sie auf dem Brett:
//    0 = oben links, 1 = oben rechts, 2 = unten rechts, 3 = unten links
//
//  Position einer Figur ("Schritte" ab dem eigenen Startfeld):
//    -1       im Haus (Startkreis in der Ecke)
//    0 … 39   auf der Laufbahn (0 = eigenes Startfeld)
//    40 … 43  im Ziel (40 = erstes Zielfeld, 43 = letztes)
// ============================================================

export const BAHN = 40;
export const ZIEL_ENDE = 43;
export const START = [0, 10, 20, 30]; // Startfeld jedes Platzes auf der Laufbahn

export const STANDARD_REGELN = { schlagzwang: true, dreiVersuche: true };

/** Neue Partie. plaetze: [true/false ×4] wer mitspielt, figuren: 4 oder 2 */
export function neuesSpiel(plaetze, figuren = 4, beginner = null) {
  const aktiv = plaetze.map(Boolean);
  const mitspieler = aktiv.flatMap((a, i) => (a ? [i] : []));
  const erster = beginner ?? mitspieler[Math.floor(Math.random() * mitspieler.length)];
  return {
    n: figuren,
    aktiv,
    fig: [0, 1, 2, 3].map(() => Array(figuren).fill(-1)),
    amZug: erster,
    versuche: 0,      // wie oft in diesem Zug schon gewürfelt (für „3× würfeln“)
    plaetze: [],      // Reihenfolge, in der die Spieler fertig wurden
    ende: false,
  };
}

/** Feld auf der Laufbahn (0–39) für Platz s und Position p. */
export const bahnFeld = (s, p) => (START[s] + p) % BAHN;

/** Wer steht auf Laufbahnfeld f? → { s, k } oder null */
export function aufFeld(st, f) {
  for (let s = 0; s < 4; s++) {
    if (!st.aktiv[s]) continue;
    const k = st.fig[s].findIndex((p) => p >= 0 && p < BAHN && bahnFeld(s, p) === f);
    if (k >= 0) return { s, k };
  }
  return null;
}

export const imHaus = (st, s) => st.fig[s].filter((p) => p < 0).length;
export const imZiel = (st, s) => st.fig[s].filter((p) => p >= BAHN).length;
export const fertig = (st, s) => imZiel(st, s) === st.n;

/** Alle erlaubten Züge mit Augenzahl d. → [{ k, von, nach, schlag }] */
export function zuege(st, d, regeln = STANDARD_REGELN) {
  const s = st.amZug;
  const eigene = st.fig[s];
  const alle = [];
  let hausZug = false;

  eigene.forEach((p, k) => {
    if (p === -1) {
      if (d !== 6 || hausZug) return; // Figuren im Haus sind gleichwertig: nur ein Zug
      if (eigene.includes(0)) return;  // eigenes Startfeld besetzt
      const wer = aufFeld(st, bahnFeld(s, 0));
      alle.push({ k, von: -1, nach: 0, schlag: wer && wer.s !== s ? wer : null });
      hausZug = true;
      return;
    }
    if (p >= ZIEL_ENDE) return;
    const nach = p + d;
    if (nach > ZIEL_ENDE) return;
    if (nach >= BAHN) {
      // im Ziel darf man eigene Figuren nicht überspringen
      if (eigene.some((q) => q > p && q <= nach && q >= BAHN)) return;
      alle.push({ k, von: p, nach, schlag: null });
      return;
    }
    if (eigene.includes(nach)) return; // eigene Figur steht dort
    const wer = aufFeld(st, bahnFeld(s, nach));
    alle.push({ k, von: p, nach, schlag: wer && wer.s !== s ? wer : null });
  });

  // Pflichten in der Reihenfolge der klassischen Regeln
  const raus = alle.filter((z) => z.von === -1);
  if (raus.length) return raus; // 6 gewürfelt: Figur muss raus
  if (eigene.some((p) => p === -1)) {
    const raeumen = alle.filter((z) => z.von === 0);
    if (raeumen.length) return raeumen; // Startfeld muss frei gemacht werden
  }
  if (regeln.schlagzwang) {
    const schlaege = alle.filter((z) => z.schlag);
    if (schlaege.length) return schlaege;
  }
  return alle;
}

/** Darf der Spieler am Zug bis zu dreimal würfeln?
 *  Ja, wenn keine Figur auf der Laufbahn steht und die Figuren im Ziel ganz hinten aufgerückt sind. */
export function darfDreimal(st) {
  const eigene = st.fig[st.amZug];
  if (eigene.some((p) => p >= 0 && p < BAHN)) return false;
  const ziel = eigene.filter((p) => p >= BAHN).sort((a, b) => b - a);
  return ziel.every((p, i) => p === ZIEL_ENDE - i);
}

/** Führt einen Zug aus und gibt den neuen Zustand zurück (der alte bleibt unverändert). */
export function fuehreAus(st, zug) {
  const neu = { ...st, fig: st.fig.map((f) => f.slice()), plaetze: st.plaetze.slice() };
  neu.fig[st.amZug][zug.k] = zug.nach;
  if (zug.schlag) neu.fig[zug.schlag.s][zug.schlag.k] = -1;
  if (fertig(neu, st.amZug) && !neu.plaetze.includes(st.amZug)) neu.plaetze.push(st.amZug);
  const uebrig = [0, 1, 2, 3].filter((s) => neu.aktiv[s] && !neu.plaetze.includes(s));
  if (uebrig.length <= 1) neu.ende = true;
  return neu;
}

/** Nächster Spieler im Uhrzeigersinn, der noch mitspielt. */
export function naechster(st) {
  let s = st.amZug;
  for (let i = 0; i < 4; i++) {
    s = (s + 1) % 4;
    if (st.aktiv[s] && !st.plaetze.includes(s)) return s;
  }
  return st.amZug;
}

// ============================================================
//  COMPUTER
// ============================================================

/** Kann ein Gegner von Platz s das Laufbahnfeld f im nächsten Zug erreichen? */
function gefaehrdet(st, s, f) {
  for (let o = 0; o < 4; o++) {
    if (o === s || !st.aktiv[o] || st.plaetze.includes(o)) continue;
    for (const q of st.fig[o]) {
      if (q === -1) {
        if (bahnFeld(o, 0) === f) return true; // kommt mit einer 6 genau hier raus
        continue;
      }
      if (q >= BAHN) continue;
      const abstand = (f - bahnFeld(o, q) + BAHN) % BAHN;
      if (abstand >= 1 && abstand <= 6 && q + abstand < BAHN) return true;
    }
  }
  return false;
}

/** stufe: 1 leicht, 2 mittel, 3 schwer */
export function computerZug(st, liste, stufe = 2) {
  if (liste.length <= 1) return liste[0];
  if (stufe === 1 && Math.random() < 0.5) return liste[Math.floor(Math.random() * liste.length)];
  const s = st.amZug;
  const rauschen = { 1: 30, 2: 8, 3: 0 }[stufe] ?? 8;
  let bester = liste[0];
  let besterWert = -Infinity;
  for (const z of liste) {
    let w = z.nach * 0.3;
    if (z.schlag) w += 60 + st.fig[z.schlag.s][z.schlag.k] * 0.5;
    if (z.nach >= BAHN && z.von < BAHN) w += 45;
    if (z.von === -1) w += 35;
    if (z.von === 0 && imHaus(st, s) > 0) w += 20;
    if (z.von >= 0 && z.von < BAHN && gefaehrdet(st, s, bahnFeld(s, z.von))) w += 18;
    if (z.nach < BAHN) {
      const nachFeld = bahnFeld(s, z.nach);
      if (gefaehrdet({ ...st, fig: st.fig.map((f, i) => (i === s ? f.map((p, k) => (k === z.k ? z.nach : p)) : f)) }, s, nachFeld)) w -= 25;
    }
    w += (Math.random() - 0.5) * rauschen;
    if (w > besterWert) { besterWert = w; bester = z; }
  }
  return bester;
}
