// ============================================================
//  DEUTSCH – STADTPLAN für Wegbeschreibungen
//  Ein kleiner Stadtplan aus Straßen (Gitter) und 12 Gebäuden.
//  Wege werden zufällig erzeugt, die Beschreibung dazu auch.
//
//  Kreuzungen: x = 0…4, y = 0…3.  Häuserblöcke: bx = 0…3, by = 0…2.
// ============================================================

export const GEBAEUDE = [
  ['🏫', 'die Schule', 'zur Schule'], ['🥐', 'die Bäckerei', 'zur Bäckerei'], ['🌳', 'der Park', 'zum Park'], ['🚉', 'der Bahnhof', 'zum Bahnhof'],
  ['🏊', 'das Schwimmbad', 'zum Schwimmbad'], ['🛒', 'der Supermarkt', 'zum Supermarkt'], ['📚', 'die Bücherei', 'zur Bücherei'], ['🏛️', 'das Rathaus', 'zum Rathaus'],
  ['📮', 'die Post', 'zur Post'], ['🛝', 'der Spielplatz', 'zum Spielplatz'], ['🍦', 'die Eisdiele', 'zur Eisdiele'], ['🚒', 'die Feuerwehr', 'zur Feuerwehr'],
].map(([symbol, name, zu], i) => ({ symbol, name, zu, bx: i % 4, by: Math.floor(i / 4) }));

const BREITE = 5;
const HOEHE = 4;
const RICHTUNGEN = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // Norden, Osten, Süden, Westen
const links = ([dx, dy]) => [dy, -dx];
const rechts = ([dx, dy]) => [-dy, dx];
const drin = (x, y) => x >= 0 && x < BREITE && y >= 0 && y < HOEHE;
const ORDNUNG = ['', 'nächsten', 'zweiten', 'dritten', 'vierten'];

function zufall(n) { return Math.floor(Math.random() * n); }

/** Gebäude neben einem Straßenstück (von p in Richtung d), auf Seite s. */
function gebaeudeNeben(p, d, s) {
  const mx = p[0] + d[0] / 2;
  const my = p[1] + d[1] / 2;
  const bx = Math.round(mx + s[0] / 2 - 0.5);
  const by = Math.round(my + s[1] / 2 - 0.5);
  return GEBAEUDE.find((g) => g.bx === bx && g.by === by) ?? null;
}

/**
 * Erzeugt einen zufälligen Weg:
 * { start: [x,y], richtung: [dx,dy], teile: [{ schritte, abbiegen: 'links'|'rechts'|null }], punkte, ziel, seite }
 */
export function neuerWeg() {
  for (let versuch = 0; versuch < 500; versuch++) {
    let p = [zufall(BREITE), zufall(HOEHE)];
    let d = RICHTUNGEN[zufall(4)];
    const start = p;
    const richtung = d;
    const punkte = [p];
    const teile = [];
    const anzahl = Math.random() < 0.2 ? 1 : 2 + zufall(2);
    let ok = true;
    for (let t = 0; t < anzahl && ok; t++) {
      // wie weit geht es geradeaus?
      let max = 0;
      while (drin(p[0] + d[0] * (max + 1), p[1] + d[1] * (max + 1))) max++;
      if (!max) { ok = false; break; }
      const schritte = 1 + zufall(Math.min(3, max));
      p = [p[0] + d[0] * schritte, p[1] + d[1] * schritte];
      punkte.push(p);
      const teil = { schritte, abbiegen: null };
      teile.push(teil);
      if (t < anzahl - 1) {
        teil.abbiegen = Math.random() < 0.5 ? 'links' : 'rechts';
        d = teil.abbiegen === 'links' ? links(d) : rechts(d);
      }
    }
    if (!ok) continue;
    // Ziel: Gebäude neben dem letzten Straßenstück
    const letzter = punkte[punkte.length - 1];
    const vorher = [letzter[0] - d[0], letzter[1] - d[1]];
    const seite = Math.random() < 0.5 ? 'links' : 'rechts';
    const ziel = gebaeudeNeben(vorher, d, seite === 'links' ? links(d) : rechts(d));
    if (!ziel) continue;
    return { start, richtung, teile, punkte, ziel, seite };
  }
  return null;
}

/** Wegbeschreibung als Liste von Sätzen. */
export function beschreibe(weg) {
  const saetze = ['Geh von 🧒 aus in Pfeilrichtung los.'];
  weg.teile.forEach((t, i) => {
    const bis = t.schritte === 1 ? 'bis zur nächsten Kreuzung' : `bis zur ${ORDNUNG[t.schritte]} Kreuzung`;
    if (i === 0) saetze.push(`Geh geradeaus ${bis}.`);
    else saetze.push(`Geh dann geradeaus ${bis}.`);
    if (t.abbiegen) saetze.push(`Bieg dort ${t.abbiegen} ab.`);
  });
  saetze.push(`Auf diesem letzten Stück liegt dein Ziel auf der ${weg.seite === 'links' ? 'linken' : 'rechten'} Seite.`);
  return saetze;
}

/** Eine falsche Variante (für „Welche Beschreibung stimmt?“). */
export function verfaelsche(weg) {
  const kopie = { ...weg, teile: weg.teile.map((t) => ({ ...t })) };
  const art = zufall(3);
  if (art === 0 && kopie.teile.some((t) => t.abbiegen)) {
    const t = kopie.teile.find((x) => x.abbiegen);
    t.abbiegen = t.abbiegen === 'links' ? 'rechts' : 'links';
  } else if (art === 1) {
    kopie.seite = kopie.seite === 'links' ? 'rechts' : 'links';
  } else {
    const t = kopie.teile[zufall(kopie.teile.length)];
    t.schritte = t.schritte === 1 ? 2 : t.schritte - 1;
  }
  return kopie;
}

// ---------- Zeichnen ----------
const RASTER = 110;
const RAND = 40;
const px = (x) => RAND + x * RASTER;

/** SVG des Stadtplans. weg = optional (wird eingezeichnet), klickbar = Gebäude antippbar */
export function stadtplanSvg({ weg = null, zeigeWeg = false, start = null, richtung = null, klickbar = false, markiert = [] } = {}) {
  const b = RAND * 2 + (BREITE - 1) * RASTER;
  const h = RAND * 2 + (HOEHE - 1) * RASTER;
  let s = `<svg class="stadtplan" viewBox="0 0 ${b} ${h}" role="img" aria-label="Stadtplan">`;
  s += `<rect class="sp-grund" x="0" y="0" width="${b}" height="${h}" rx="18"/>`;
  for (let y = 0; y < HOEHE; y++) s += `<line class="sp-strasse" x1="${px(0) - 20}" y1="${px(y)}" x2="${px(BREITE - 1) + 20}" y2="${px(y)}"/>`;
  for (let x = 0; x < BREITE; x++) s += `<line class="sp-strasse" x1="${px(x)}" y1="${px(0) - 20}" x2="${px(x)}" y2="${px(HOEHE - 1) + 20}"/>`;
  GEBAEUDE.forEach((g, i) => {
    const cx = px(g.bx) + RASTER / 2;
    const cy = px(g.by) + RASTER / 2;
    const mark = markiert.find((m) => m.i === i);
    s += `<g class="sp-haus ${klickbar ? 'klickbar' : ''} ${mark ? mark.klasse : ''}" data-haus="${i}" ${klickbar ? 'role="button" tabindex="0"' : ''} aria-label="${g.name}">
      <rect x="${cx - 38}" y="${cy - 38}" width="76" height="76" rx="12"/>
      <text x="${cx}" y="${cy + 4}" class="sp-symbol">${g.symbol}</text>
      <text x="${cx}" y="${cy + 30}" class="sp-name">${g.name.split(' ')[1]}</text></g>`;
  });
  if (weg && zeigeWeg) {
    const pts = weg.punkte.map(([x, y]) => `${px(x)},${px(y)}`).join(' ');
    s += `<polyline class="sp-weg" points="${pts}"/>`;
    const [ex, ey] = weg.punkte[weg.punkte.length - 1];
    s += `<circle class="sp-ende" cx="${px(ex)}" cy="${px(ey)}" r="10"/>`;
  }
  const st = start ?? weg?.start;
  const ri = richtung ?? weg?.richtung;
  if (st) {
    const [x, y] = st;
    const winkel = { '0,-1': 0, '1,0': 90, '0,1': 180, '-1,0': 270 }[ri.join(',')];
    s += `<g transform="translate(${px(x)} ${px(y)})"><g transform="rotate(${winkel})"><path class="sp-pfeil" d="M0 -46 L14 -24 L5 -24 L5 -12 L-5 -12 L-5 -24 L-14 -24 Z"/></g>
      <circle class="sp-start" r="20"/><text class="sp-symbol" y="8">🧒</text></g>`;
  }
  return s + '</svg>';
}
