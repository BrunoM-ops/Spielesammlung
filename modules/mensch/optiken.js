// ============================================================
//  MENSCH ÄRGERE DICH NICHT – Brett-Geometrie und die drei Optiken
//  Klassisch (roter Rand, beiges Feld), Comic (je Farbe eine Figur), DOS
//
//  Das Brett ist 11 × 11 Kästchen groß, jedes Kästchen 100 Einheiten.
// ============================================================

import { BAHN } from './regeln.js';

// Laufbahn im Uhrzeigersinn, beginnend am Startfeld oben links (Spalte, Zeile)
const BAHN_FELDER = [
  [0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [5, 0],
  [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [10, 5],
  [10, 6], [9, 6], [8, 6], [7, 6], [6, 6], [6, 7], [6, 8], [6, 9], [6, 10], [5, 10],
  [4, 10], [4, 9], [4, 8], [4, 7], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 5],
];
const ZIEL_FELDER = [
  [[1, 5], [2, 5], [3, 5], [4, 5]],
  [[5, 1], [5, 2], [5, 3], [5, 4]],
  [[9, 5], [8, 5], [7, 5], [6, 5]],
  [[5, 9], [5, 8], [5, 7], [5, 6]],
];
const HAUS_FELDER = [
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[9, 0], [10, 0], [9, 1], [10, 1]],
  [[9, 9], [10, 9], [9, 10], [10, 10]],
  [[0, 9], [1, 9], [0, 10], [1, 10]],
];
const mitte = ([c, r]) => [50 + c * 100, 50 + r * 100];

/** Bildschirm-Punkt (im Brett) für Platz s, Figur k mit Position p. */
export function figurPos(s, k, p) {
  if (p < 0) return mitte(HAUS_FELDER[s][k]);
  if (p >= BAHN) return mitte(ZIEL_FELDER[s][p - BAHN]);
  return mitte(BAHN_FELDER[(s * 10 + p) % BAHN]);
}

/** Alle Felder als Liste { x, y, art, s } – zum Zeichnen des Bretts. */
function alleFelder() {
  const liste = [];
  BAHN_FELDER.forEach((f, i) => liste.push({ xy: mitte(f), art: i % 10 === 0 ? 'start' : 'bahn', s: i / 10 }));
  ZIEL_FELDER.forEach((fs, s) => fs.forEach((f) => liste.push({ xy: mitte(f), art: 'ziel', s })));
  HAUS_FELDER.forEach((fs, s) => fs.forEach((f) => liste.push({ xy: mitte(f), art: 'haus', s })));
  return liste;
}

// ---------- Farben je Optik (Platz 0–3: Gelb, Grün, Rot, Schwarz – wie auf dem alten Brett) ----------
export const FARBNAMEN = ['Gelb', 'Grün', 'Rot', 'Schwarz'];
const FARBEN = {
  klassisch: ['#ecc435', '#2f8a3c', '#c8302c', '#26262a'],
  comic: ['#ffd23f', '#4cc26a', '#ff5a4e', '#4a4860'],
  dos: ['#ffff55', '#55ff55', '#ff5555', '#555555'],
};
export const farbe = (optik, s) => FARBEN[optik][s];

// ============================================================
//  BRETT
// ============================================================

function bahnLinie() {
  const punkte = BAHN_FELDER.map(mitte);
  return `M${punkte.map((p) => p.join(' ')).join(' L')} Z`;
}

const brettKlassisch = () => {
  // Wie das alte Spielbrett: blassgelbes Feld, dünne schwarze Linien, weiße Laufbahn,
  // farbige Start- (A), Ziel- (a–d) und Hausfelder (B), Schriftzug in Schreibschrift
  const F = FARBEN.klassisch;
  const L = 'stroke="#1d1a16" stroke-width="3"';
  const schrift = (s) => (s === 0 ? '#1d1a16' : '#fff');
  const felder = alleFelder().map(({ xy: [x, y], art, s }) => {
    const r = art === 'bahn' || art === 'start' ? 37 : 33;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${art === 'bahn' ? '#ffffff' : F[s]}" ${L}/>`;
  }).join('');
  const buchstaben = [
    ...[0, 10, 20, 30].map((i, s) => [mitte(BAHN_FELDER[i]), 'A', s, 34]),
    ...ZIEL_FELDER.flatMap((fs, s) => fs.map((f, n) => [mitte(f), 'abcd'[n], s, 30])),
    ...[[100, 100], [1000, 100], [1000, 1000], [100, 1000]].map((xy, s) => [xy, 'B', 3, 30]),
  ].map(([[x, y], z, s, g]) => `<text x="${x}" y="${y + g * 0.36}" text-anchor="middle" font-size="${g}" class="buchstabe aufrecht" fill="${z === 'B' ? '#1d1a16' : schrift(s)}">${z}</text>`).join('');
  // kleine Doppelpfeile zeigen die Laufrichtung hinter jedem Startfeld
  const pfeile = [[150, 392], [708, 150], [950, 708], [392, 950]].map(([x, y], s) =>
    `<path d="M-14 -9 l9 9 l-9 9 M2 -9 l9 9 l-9 9" transform="translate(${x} ${y}) rotate(${s * 90})" fill="none" stroke="#6b6250" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  return `
    <rect x="-40" y="-40" width="1180" height="1180" rx="30" fill="#b3201f"/>
    <rect x="-40" y="-40" width="1180" height="1180" rx="30" fill="none" stroke="#7d1212" stroke-width="5"/>
    <rect x="-18" y="-18" width="1136" height="1136" rx="12" fill="#f6edc6" stroke="#1d1a16" stroke-width="3"/>
    <path d="${bahnLinie()}" fill="none" stroke="#1d1a16" stroke-width="3"/>
    ${felder}
    ${buchstaben}
    ${pfeile}`;
};

/** Schriftzug fürs klassische Brett. Liegt auf einer eigenen Ebene, die sich nicht mitdreht,
 *  damit man „Mensch ärgere Dich nicht“ immer in der richtigen Reihenfolge liest. */
const schriftKlassisch = () => [['Mensch', 245, 300], ['ärgere', 860, 300], ['Dich', 245, 840], ['nicht', 860, 840]]
  .map(([w, x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" class="schreibschrift" transform="rotate(-8 ${x} ${y})">${w}</text>`).join('');

const brettComic = () => {
  const F = FARBEN.comic;
  const felder = alleFelder().map(({ xy: [x, y], art, s }) => {
    const voll = art !== 'bahn';
    return `<circle cx="${x}" cy="${y}" r="38" fill="${voll ? F[s] : '#fff'}" stroke="#23213a" stroke-width="7"/>
      ${art === 'start' ? `<circle cx="${x}" cy="${y}" r="22" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="8 7"/>` : ''}`;
  }).join('');
  const ecken = [[0, 0], [900, 0], [900, 900], [0, 900]]
    .map(([x, y], s) => `<rect x="${x - 10}" y="${y - 10}" width="220" height="220" rx="44" fill="${F[s]}" stroke="#23213a" stroke-width="7" opacity=".55"/>`).join('');
  return `
    <rect x="-24" y="-16" width="1160" height="1160" rx="70" fill="#23213a"/>
    <rect x="-36" y="-36" width="1160" height="1160" rx="70" fill="#fff6dc" stroke="#23213a" stroke-width="9"/>
    ${ecken}
    <path d="${bahnLinie()}" fill="none" stroke="#23213a" stroke-width="12" stroke-linejoin="round"/>
    ${felder}
    <circle cx="550" cy="550" r="34" fill="#fff" stroke="#23213a" stroke-width="7"/>
    <path d="M550 528 l6 14 l15 1 l-12 9 l4 15 l-13 -8 l-13 8 l4 -15 l-12 -9 l15 -1 z" fill="#ffb400" stroke="#23213a" stroke-width="3"/>`;
};

const brettDos = () => {
  const F = FARBEN.dos;
  const felder = alleFelder().map(({ xy: [x, y], art, s }) => {
    const voll = art !== 'bahn';
    const rand = art === 'start' ? '#ffffff' : voll ? F[s] : '#aaaaaa';
    return `<rect x="${x - 36}" y="${y - 36}" width="72" height="72" fill="${voll && art !== 'start' ? '#000000' : '#0000aa'}" stroke="${rand}" stroke-width="8"/>
      ${art === 'ziel' ? `<rect x="${x - 12}" y="${y - 12}" width="24" height="24" fill="${F[s]}"/>` : ''}
      ${art === 'start' ? `<rect x="${x - 26}" y="${y - 26}" width="52" height="52" fill="none" stroke="${F[s]}" stroke-width="8"/>` : ''}`;
  }).join('');
  return `
    <rect x="-30" y="-30" width="1160" height="1160" fill="#000000"/>
    <rect x="-18" y="-18" width="1136" height="1136" fill="none" stroke="#55ffff" stroke-width="6"/>
    <rect x="-6" y="-6" width="1112" height="1112" fill="none" stroke="#55ffff" stroke-width="6"/>
    ${felder}`;
};

// ============================================================
//  FIGUREN
// ============================================================

/** Klassische Holzfigur (Kegel mit Kopf), von leicht oben gesehen. */
function figurKlassisch(s) {
  const f = FARBEN.klassisch[s];
  return `
    <ellipse cx="0" cy="30" rx="30" ry="10" fill="#000" opacity=".25"/>
    <path d="M-27 28 C-24 6 -12 -6 -9 -14 L9 -14 C12 -6 24 6 27 28 C14 36 -14 36 -27 28 Z" fill="${f}" stroke="#111" stroke-width="3"/>
    <circle cx="0" cy="-24" r="16" fill="${f}" stroke="#111" stroke-width="3"/>
    <path d="M-18 24 C-16 8 -9 -2 -6 -10" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".28" fill="none"/>
    <circle cx="-5" cy="-29" r="5" fill="#fff" opacity=".35"/>`;
}

/** Comic: jede Farbe hat ihr eigenes Wesen (Biene, Frosch, Pirat, Marienkäfer). */
function figurComic(s) {
  const f = FARBEN.comic[s];
  const L = 'stroke="#23213a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const augen = (y = -8, dx = 10) => `
    <circle cx="${-dx}" cy="${y}" r="7" fill="#fff" ${L}/><circle cx="${dx}" cy="${y}" r="7" fill="#fff" ${L}/>
    <circle cx="${-dx + 2}" cy="${y + 1}" r="3.2" fill="#23213a"/><circle cx="${dx + 2}" cy="${y + 1}" r="3.2" fill="#23213a"/>`;
  const koerper = `<circle cx="0" cy="0" r="30" fill="${f}" ${L}/>`;
  const schatten = '<ellipse cx="3" cy="32" rx="28" ry="7" fill="#23213a" opacity=".25"/>';
  if (s === 0) {
    // Biene: Streifen, Fühler, Flügel
    return `${schatten}
      <ellipse cx="-26" cy="-22" rx="14" ry="10" fill="#e8f7ff" ${L} transform="rotate(-30 -26 -22)"/>
      <ellipse cx="26" cy="-22" rx="14" ry="10" fill="#e8f7ff" ${L} transform="rotate(30 26 -22)"/>
      <path d="M-8 -28 q-6 -14 -14 -16 M8 -28 q6 -14 14 -16" fill="none" ${L}/>
      <circle cx="-22" cy="-44" r="4" fill="#23213a"/><circle cx="22" cy="-44" r="4" fill="#23213a"/>
      ${koerper}
      <path d="M-28 6 h56 M-23 18 h46" ${L} stroke-width="7"/>
      ${augen(-10)}
      <path d="M-6 -1 q6 5 12 0" fill="none" ${L} stroke-width="3"/>`;
  }
  if (s === 1) {
    // Frosch: Glubschaugen oben, breites Grinsen
    return `${schatten}
      ${koerper}
      <circle cx="-15" cy="-26" r="12" fill="${f}" ${L}/><circle cx="15" cy="-26" r="12" fill="${f}" ${L}/>
      <circle cx="-15" cy="-27" r="7" fill="#fff" ${L} stroke-width="3"/><circle cx="15" cy="-27" r="7" fill="#fff" ${L} stroke-width="3"/>
      <circle cx="-13" cy="-26" r="3.5" fill="#23213a"/><circle cx="17" cy="-26" r="3.5" fill="#23213a"/>
      <path d="M-20 2 q20 18 40 0" fill="#ff8fa3" ${L}/>
      <circle cx="-20" cy="-6" r="4" fill="#ff8fa3" opacity=".7"/><circle cx="20" cy="-6" r="4" fill="#ff8fa3" opacity=".7"/>`;
  }
  if (s === 3) {
    // Pirat: Kopftuch, Augenklappe, Totenkopf-Punkt
    return `${schatten}
      ${koerper}
      <path d="M-30 -6 C-28 -30 28 -30 30 -6 Z" fill="#e23b3b" ${L}/>
      <circle cx="-7" cy="-17" r="3" fill="#fff"/><circle cx="3" cy="-20" r="2.5" fill="#fff"/><circle cx="9" cy="-14" r="2.5" fill="#fff"/>
      <path d="M28 -10 l12 -4 l-4 12 z" fill="#e23b3b" ${L}/>
      <circle cx="-10" cy="4" r="7" fill="#fff" ${L}/><circle cx="-8" cy="5" r="3.2" fill="#23213a"/>
      <circle cx="10" cy="4" r="8" fill="#23213a"/><path d="M-30 -4 L18 2" ${L} stroke-width="3"/>
      <path d="M-8 18 q8 5 16 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
  }
  // Marienkäfer: schwarzer Kopf, Punkte, Mittelstrich
  return `${schatten}
    <path d="M-8 -30 q-6 -12 -14 -12 M8 -30 q6 -12 14 -12" fill="none" ${L}/>
    <circle cx="-22" cy="-42" r="4" fill="#23213a"/><circle cx="22" cy="-42" r="4" fill="#23213a"/>
    ${koerper}
    <path d="M-24 -18 C-16 -32 16 -32 24 -18 C14 -12 -14 -12 -24 -18 Z" fill="#23213a"/>
    <path d="M0 -14 V29" ${L} stroke-width="3"/>
    <circle cx="-15" cy="4" r="6" fill="#23213a"/><circle cx="15" cy="4" r="6" fill="#23213a"/>
    <circle cx="-9" cy="19" r="4.5" fill="#23213a"/><circle cx="9" cy="19" r="4.5" fill="#23213a"/>
    <circle cx="-8" cy="-22" r="4" fill="#fff"/><circle cx="8" cy="-22" r="4" fill="#fff"/>
    <circle cx="-7" cy="-21" r="2" fill="#23213a"/><circle cx="9" cy="-21" r="2" fill="#23213a"/>
    <path d="M-4 -16 q4 3 8 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
}

// Pixel-Figur für DOS (7 × 9 Pixel)
const PIXEL = [
  '..###..',
  '.#####.',
  '.#####.',
  '..###..',
  '...#...',
  '..###..',
  '.#####.',
  '#######',
  '#######',
];
function figurDos(s) {
  const f = FARBEN.dos[s];
  const g = 8;
  let r = '';
  PIXEL.forEach((zeile, y) => [...zeile].forEach((z, x) => {
    if (z === '#') r += `<rect x="${(x - 3.5) * g}" y="${(y - 4.5) * g}" width="${g}" height="${g}"/>`;
  }));
  const rand = s === 3 ? '#ffffff' : '#000000';
  return `<g fill="${rand}" transform="translate(3 3)">${r}</g><g fill="${f}">${r}</g>`;
}

// ============================================================
//  WÜRFEL
// ============================================================

const AUGEN = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

/** Würfel als SVG. zahl 0 = noch nicht gewürfelt (Fragezeichen). */
export function wuerfelSvg(optik, zahl, s) {
  const punkte = (r, abstand, form) => (AUGEN[zahl] ?? []).map(([x, y]) => (form === 'eckig'
    ? `<rect x="${x * abstand - r}" y="${y * abstand - r}" width="${2 * r}" height="${2 * r}"/>`
    : `<circle cx="${x * abstand}" cy="${y * abstand}" r="${r}"/>`)).join('');
  const frage = (farbeText, schrift) => (zahl ? '' : `<text x="0" y="17" text-anchor="middle" font-size="50" font-weight="900" fill="${farbeText}" font-family="${schrift}">?</text>`);
  if (optik === 'dos') {
    return `<svg class="wuerfel-svg" viewBox="-50 -50 100 100" aria-hidden="true">
      <rect x="-42" y="-42" width="84" height="84" fill="#ffffff" stroke="${FARBEN.dos[s]}" stroke-width="8"/>
      <g fill="#000">${punkte(8, 24, 'eckig')}</g>${frage('#000', 'Courier New, monospace')}</svg>`;
  }
  if (optik === 'comic') {
    return `<svg class="wuerfel-svg" viewBox="-50 -50 100 100" aria-hidden="true">
      <rect x="-38" y="-34" width="80" height="80" rx="18" fill="#23213a"/>
      <rect x="-42" y="-42" width="80" height="80" rx="18" fill="#fff" stroke="#23213a" stroke-width="6"/>
      <g transform="translate(-2 -2)" fill="${FARBEN.comic[s]}" stroke="#23213a" stroke-width="3">${punkte(8, 22)}</g>${frage('#23213a', 'ui-rounded, system-ui, sans-serif')}</svg>`;
  }
  return `<svg class="wuerfel-svg" viewBox="-50 -50 100 100" aria-hidden="true">
    <defs><linearGradient id="elfenbein" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#e6dcc4"/></linearGradient></defs>
    <rect x="-40" y="-40" width="80" height="80" rx="14" fill="url(#elfenbein)" stroke="#5a4a32" stroke-width="2.5"/>
    <g fill="#1d1a16">${punkte(7.5, 21)}</g>${frage('#1d1a16', 'Georgia, serif')}</svg>`;
}

// ============================================================

export const OPTIKEN = {
  klassisch: { name: 'Klassisch', brett: brettKlassisch, figur: figurKlassisch, schrift: schriftKlassisch },
  comic: { name: 'Comic', brett: brettComic, figur: figurComic },
  dos: { name: 'DOS', brett: brettDos, figur: figurDos },
};

/** Mantel-Ansicht → Start-Optik */
export function optikFuerAnsicht(ansicht) {
  return { kacheln: 'comic', liste: 'klassisch', dos: 'dos' }[ansicht] ?? 'comic';
}

/** Kleine Figur als eigenes SVG (für Anzeigen neben dem Brett). */
export function figurSvg(optik, s, klasse = '') {
  return `<svg class="mini-figur ${klasse}" viewBox="-50 -55 100 100" aria-hidden="true">${OPTIKEN[optik].figur(s)}</svg>`;
}
