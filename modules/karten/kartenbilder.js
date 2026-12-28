// ============================================================
//  KARTENBILDER – die drei Kartendecks
//    comic: Zootiere (tiere.js)     edel: klassisch (Bildkarten in bilder/)     dos: Pixel
//
//  await ladeDeck('edel')   → lädt, was das Deck braucht
//  bildVon('comic', karte)  → Adresse für ein <img> (karte -1 = Rückseite)
// ============================================================

import { FARBEN, farbe, wert, wertZeichen, JOKER } from './deck.js';
import { tierbild, tierfeld, jokerbild } from './tiere.js';

export const RUECKSEITE = -1;
const B = 300, H = 420;               // Bildgröße, Verhältnis 5 : 7

/** Farbzeichen, gezeichnet um den Nullpunkt, etwa 22 hoch. */
const ZEICHEN = {
  kreuz: 'M0 -11.5 a5.6 5.6 0 0 1 4.7 8.7 a5.6 5.6 0 1 1 -3.3 9.6 q.6 3.2 3.4 4.7 h-9.6 q2.8 -1.5 3.4 -4.7 a5.6 5.6 0 1 1 -3.3 -9.6 a5.6 5.6 0 0 1 4.7 -8.7z',
  pik: 'M0 -11.5 C3.5 -6 10.5 -2 10.5 3.6 C10.5 9 4.2 9.7 1.4 6 q.4 3.8 3.4 5.5 h-9.6 q3 -1.7 3.4 -5.5 C-4.2 9.7 -10.5 9 -10.5 3.6 C-10.5 -2 -3.5 -6 0 -11.5z',
  herz: 'M0 11 C-3 5 -11 0 -11 -5.4 C-11 -12 -2.6 -12.5 0 -6.3 C2.6 -12.5 11 -12 11 -5.4 C11 0 3 5 0 11z',
  karo: 'M0 -12 C2.4 -7.5 5.2 -3.6 8.8 0 C5.2 3.6 2.4 7.5 0 12 C-2.4 7.5 -5.2 3.6 -8.8 0 C-5.2 -3.6 -2.4 -7.5 0 -12z',
};
export const zeichenSvg = (farbId, x, y, m, f, mehr = '', kopf = false) => `<path transform="translate(${x} ${y}) scale(${m}${kopf ? ` ${-m}` : ''})" d="${ZEICHEN[farbId]}" fill="${f}" ${mehr}/>`;

// Wo die Zeichen auf den Zahlenkarten sitzen: Spalte -1/0/1, Zeile 0…1
const PLAETZE = {
  2: [[0, 0], [0, 1]],
  3: [[0, 0], [0, .5], [0, 1]],
  4: [[-1, 0], [1, 0], [-1, 1], [1, 1]],
  5: [[-1, 0], [1, 0], [0, .5], [-1, 1], [1, 1]],
  6: [[-1, 0], [1, 0], [-1, .5], [1, .5], [-1, 1], [1, 1]],
  7: [[-1, 0], [1, 0], [0, .25], [-1, .5], [1, .5], [-1, 1], [1, 1]],
  8: [[-1, 0], [1, 0], [0, .25], [-1, .5], [1, .5], [0, .75], [-1, 1], [1, 1]],
  9: [[-1, 0], [1, 0], [-1, 1 / 3], [1, 1 / 3], [0, .5], [-1, 2 / 3], [1, 2 / 3], [-1, 1], [1, 1]],
  10: [[-1, 0], [1, 0], [0, 1 / 6], [-1, 1 / 3], [1, 1 / 3], [-1, 2 / 3], [1, 2 / 3], [0, 5 / 6], [-1, 1], [1, 1]],
};

const svg = (inhalt) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" width="${B}" height="${H}">${inhalt}</svg>`;

// ============================================================
//  COMIC
// ============================================================
const LINIE = '#2b1d4a';
const COMIC_FARBE = { kreuz: '#2b1d4a', pik: '#2b1d4a', herz: '#e5304f', karo: '#e5304f' };
const COMIC_SCHRIFT = "'Avenir Next Rounded','Arial Rounded MT Bold','Avenir Next',system-ui,sans-serif";

function comicKarte(k) {
  const f = FARBEN[farbe(k)].id, w = wert(k), c = COMIC_FARBE[f];
  const rahmen = `<rect x="1.5" y="1.5" width="97" height="137" rx="10" fill="#fffdf7" stroke="${LINIE}" stroke-width="3"/>`;
  const ecke = `<text x="${w === 10 ? 7 : 8}" y="27.5" font-family="${COMIC_SCHRIFT}" font-size="28" font-weight="900" fill="${c}" ${w === 10 ? 'textLength="30" lengthAdjust="spacingAndGlyphs"' : ''}>${wertZeichen(w)}</text>
    ${zeichenSvg(f, 82, 17.5, 0.92, c)}`;
  let mitte;
  if (w === 1) {
    const hell = FARBEN[farbe(k)].rot ? LINIE : '#fff';
    const y = f === 'karo' ? 80 : f === 'herz' ? 74 : 83;
    mitte = `${zeichenSvg(f, 50, 84, f === 'karo' ? 3.5 : 3.3, c, `stroke="${LINIE}" stroke-width=".9"`)}
      <g fill="${hell}"><circle cx="41" cy="${y}" r="3.6"/><circle cx="59" cy="${y}" r="3.6"/></g>
      <path d="M43 ${y + 7} q7 7 14 0" fill="none" stroke="${hell}" stroke-width="2.8" stroke-linecap="round"/>
      <g fill="#ff8fa3" opacity=".9"><ellipse cx="34.5" cy="${y + 6}" rx="3.6" ry="2.4"/><ellipse cx="65.5" cy="${y + 6}" rx="3.6" ry="2.4"/></g>`;
  } else if (w <= 10) {
    const m = w <= 3 ? 1.15 : w <= 6 ? 1.08 : w <= 8 ? 0.95 : 0.86;
    mitte = PLAETZE[w].map(([x, y]) => zeichenSvg(f, 50 + x * 23, 46.5 + y * 73, m, c)).join('');
  } else {
    mitte = `<clipPath id="r"><rect x="6" y="33" width="88" height="101" rx="7"/></clipPath>
      <g clip-path="url(#r)"><rect x="6" y="33" width="88" height="101" fill="${tierfeld(f)}"/>
      <g fill="#fff" opacity=".55">${zeichenSvg(f, 16, 122, 0.7, '#fff')}${zeichenSvg(f, 85, 46, 0.7, '#fff')}${zeichenSvg(f, 15, 46, 0.7, '#fff')}${zeichenSvg(f, 86, 122, 0.7, '#fff')}</g>
      <g transform="translate(3 35) scale(.94)">${tierbild(f, w)}</g></g>
      <rect x="6" y="33" width="88" height="101" rx="7" fill="none" stroke="${LINIE}" stroke-width="2.2"/>`;
  }
  return svg(rahmen + mitte + ecke);
}

function comicJoker() {
  return svg(`<rect x="1.5" y="1.5" width="97" height="137" rx="10" fill="#fffdf7" stroke="${LINIE}" stroke-width="3"/>
    <text x="8" y="25" font-family="${COMIC_SCHRIFT}" font-size="21" font-weight="900" fill="#7c3aed" textLength="66" lengthAdjust="spacingAndGlyphs">JOKER</text>
    <path d="M85 8.5 l2.8 5.8 l6.3 .8 l-4.6 4.4 l1.2 6.3 l-5.7 -3 l-5.7 3 l1.2 -6.3 l-4.6 -4.4 l6.3 -.8z" fill="#ffd23f" stroke="${LINIE}" stroke-width="1.6" stroke-linejoin="round"/>
    <clipPath id="r"><rect x="6" y="33" width="88" height="101" rx="7"/></clipPath>
    <g clip-path="url(#r)"><rect x="6" y="33" width="88" height="101" fill="#e4f6ff"/><g transform="translate(3 35) scale(.94)">${jokerbild()}</g></g>
    <rect x="6" y="33" width="88" height="101" rx="7" fill="none" stroke="${LINIE}" stroke-width="2.2"/>`);
}

function comicRueckseite() {
  const tatze = (x, y, d, m = 1) => `<g transform="translate(${x} ${y}) rotate(${d}) scale(${m})"><ellipse cy="4" rx="6" ry="5"/><circle cx="-7" cy="-3" r="2.7"/><circle cx="-2.5" cy="-6.5" r="2.8"/><circle cx="2.5" cy="-6.5" r="2.8"/><circle cx="7" cy="-3" r="2.7"/></g>`;
  let klein = '';
  for (let r = 0; r < 6; r++) for (let s = 0; s < 4; s++) klein += tatze(18 + s * 22 + (r % 2) * 10 - 5, 20 + r * 21, (r + s) % 2 ? 18 : -18, 0.72);
  return svg(`<rect x="1.5" y="1.5" width="97" height="137" rx="10" fill="#fffdf7" stroke="${LINIE}" stroke-width="3"/>
    <clipPath id="r"><rect x="7" y="7" width="86" height="126" rx="6"/></clipPath>
    <rect x="7" y="7" width="86" height="126" rx="6" fill="#ff9a3d"/><g clip-path="url(#r)" fill="#ffc27a">${klein}</g>
    <circle cx="50" cy="70" r="21" fill="#ffd23f" stroke="${LINIE}" stroke-width="2.6"/><g fill="${LINIE}">${tatze(50, 71, 0, 1.45)}</g>
    <rect x="7" y="7" width="86" height="126" rx="6" fill="none" stroke="${LINIE}" stroke-width="2.2"/>`);
}

// ============================================================
//  EDEL – klassische Spielkarten
// ============================================================
const EDEL_SCHRIFT = "'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif";
const EDEL_NAME = { 11: 'bube', 12: 'dame', 13: 'koenig' };
let edelBilder = null;                // die 12 Bildkarten als SVG-Text

let edelLaedt = null;
const ladeEdelBilder = () => (edelLaedt ??= holeEdelBilder().catch((e) => { edelLaedt = null; throw e; }));
async function holeEdelBilder() {
  const neu = {};
  await Promise.all(FARBEN.flatMap((f) => [11, 12, 13].map(async (w) => {
    const name = `${f.id}-${EDEL_NAME[w]}`;
    neu[name] = await (await fetch(new URL(`bilder/${name}.svg`, import.meta.url))).text();
  })));
  edelBilder = neu;
}

function edelKarte(k) {
  const f = FARBEN[farbe(k)], w = wert(k), c = f.rot ? '#c1272d' : '#1b1a1e';
  const ecke = `<text x="10.5" y="19.5" text-anchor="middle" font-family="${EDEL_SCHRIFT}" font-size="21" font-weight="700" fill="${c}" ${w === 10 ? 'textLength="16" lengthAdjust="spacingAndGlyphs"' : ''}>${wertZeichen(w)}</text>
    ${zeichenSvg(f.id, 10.5, 30, 0.64, c)}`;
  let mitte;
  if (w === 1) mitte = f.id === 'pik'
    ? `${zeichenSvg('pik', 50, 70, 2.9, c)}${zeichenSvg('pik', 50, 70, 1.05, '#d9b45f')}${zeichenSvg('pik', 50, 70, .72, c)}`
    : zeichenSvg(f.id, 50, 70, 1.9, c);
  else if (w <= 10) mitte = PLAETZE[w].map(([x, y]) => zeichenSvg(f.id, 50 + x * 18.5, 23 + y * 94, 0.84, c, '', y > 0.5)).join('');
  else mitte = `${edelBilder[`${f.id}-${EDEL_NAME[w]}`].replace('<svg ', '<svg x="20" y="22.5" ').replace('width="164" height="260"', 'width="60" height="95"')}
    <rect x="20" y="22.5" width="60" height="95" fill="none" stroke="#26407c" stroke-width=".9"/>`;
  return svg(`<rect x=".5" y=".5" width="99" height="139" rx="6" fill="#fdfaf2" stroke="#8d8471" stroke-width="1"/>${mitte}${ecke}<g transform="rotate(180 50 70)">${ecke}</g>`);
}

function edelJoker() {
  const ecke = [...'JOKER'].map((z, i) => `<text x="9.5" y="${17 + i * 11.5}" text-anchor="middle" font-family="${EDEL_SCHRIFT}" font-size="12.5" font-weight="700" fill="#1b1a1e">${z}</text>`).join('');
  const zacke = (d, f) => `<path d="${d}" fill="${f}" stroke="#1b1a1e" stroke-width="1.1" stroke-linejoin="round"/>`;
  const glocke = (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#d9b45f" stroke="#1b1a1e" stroke-width="1"/>`;
  return svg(`<rect x=".5" y=".5" width="99" height="139" rx="6" fill="#fdfaf2" stroke="#8d8471" stroke-width="1"/>
    <rect x="20" y="22.5" width="60" height="95" fill="#f6efdc" stroke="#26407c" stroke-width=".9"/>
    ${zacke('M34 66 Q22 60 25 42 Q38 40 42 56 Q42 36 50 30 L50 70z', '#a3262f')}${zacke('M66 66 Q78 60 75 42 Q62 40 58 56 Q58 36 50 30 L50 70z', '#26407c')}
    ${glocke(25, 42)}${glocke(50, 30)}${glocke(75, 42)}
    ${zacke('M36 65 Q50 59 64 65 L63 83 Q50 98 37 83z', '#f3d9b8')}${zacke('M34 63 Q50 56 66 63 L66 69 Q50 62 34 69z', '#d9b45f')}
    <path d="M42 74 q2.5 -2.4 5 0 M53 74 q2.5 -2.4 5 0 M43 83 q7 6 14 0 M50 75 l-1.6 5 h2.6" fill="none" stroke="#1b1a1e" stroke-width="1.3" stroke-linecap="round"/>
    ${zacke('M28 112 L36 96 L43 106 L50 95 L57 106 L64 96 L72 112z', '#a3262f')}${glocke(36, 96)}${glocke(50, 95)}${glocke(64, 96)}
    ${ecke}<g transform="rotate(180 50 70)">${ecke}</g>`);
}

function edelRueckseite() {
  return svg(`<defs><pattern id="g" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#7c1c26"/><path d="M4 .6 L7.4 4 L4 7.4 L.6 4z" fill="none" stroke="#d9b45f" stroke-width=".7"/><circle cx="4" cy="4" r=".9" fill="#d9b45f"/></pattern></defs>
    <rect x=".5" y=".5" width="99" height="139" rx="6" fill="#fdfaf2" stroke="#8d8471"/>
    <rect x="6" y="6" width="88" height="128" rx="3" fill="url(#g)" stroke="#5c121a" stroke-width="1.2"/>
    <path d="M50 38 L74 70 L50 102 L26 70z" fill="#7c1c26" stroke="#d9b45f" stroke-width="1.6"/><path d="M50 44 L69.5 70 L50 96 L30.5 70z" fill="none" stroke="#d9b45f" stroke-width=".7"/>
    ${zeichenSvg('pik', 50, 57.5, 0.56, '#d9b45f')}${zeichenSvg('herz', 41, 70, 0.56, '#d9b45f')}${zeichenSvg('karo', 59, 70, 0.56, '#d9b45f')}${zeichenSvg('kreuz', 50, 83, 0.56, '#d9b45f')}`);
}

// ============================================================
//  DOS – Pixel für Pixel, 50 × 70 Punkte und nur Farben aus der EGA-Palette
// ============================================================
const PB = 50, PH = 70;
const PIXEL_ZAHL = {
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#', 2: '.###.|#...#|....#|..##.|.#...|#....|#####', 3: '####.|....#|....#|.###.|....#|....#|####.',
  4: '#..#.|#..#.|#..#.|#####|...#.|...#.|...#.', 5: '#####|#....|####.|....#|....#|#...#|.###.', 6: '.###.|#....|#....|####.|#...#|#...#|.###.',
  7: '#####|....#|...#.|...#.|..#..|..#..|..#..', 8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.', 9: '.###.|#...#|#...#|.####|....#|....#|.###.',
  10: '#..##.|#.#..#|#.#..#|#.#..#|#.#..#|#.#..#|#..##.', B: '####.|#...#|#...#|####.|#...#|#...#|####.', D: '####.|#...#|#...#|#...#|#...#|#...#|####.', K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#',
  J: '..###|...#.|...#.|...#.|...#.|#..#.|.##..', O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.', E: '#####|#....|#....|####.|#....|#....|#####', R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
};
const PIXEL_ZEICHEN = {
  herz: '.##.##.|#######|#######|#######|.#####.|..###..|...#...', karo: '...#...|..###..|.#####.|#######|.#####.|..###..|...#...',
  pik: '...#...|..###..|.#####.|#######|#######|.#.#.#.|..###..', kreuz: '..###..|..###..|#######|#######|##.#.##|...#...|..###..',
};
// Linke Hälfte der Köpfe, die rechte wird gespiegelt (15 breit → 30).  g Gold, s Schwarz, h Haut, r Farbe des Gewands, b Blau, w Weiß, H Haare
const PIXEL_KOPF = {
  13: ['......g....g..g', '......gg..ggg.g', '......ggggggggg', '......grggbggrg', '......ggggggggg', '......HHHHHHHHH', '.....HHhhhhhhhh', '.....HHhsshhhhh', '.....HHhhshhhhh', '.....HHhhhhhhhs', '.....HHHhhhhhhh', '.....HHHHHHHHHH', '......HHHHHHsss', '..rrrrwHHHHHHHH', '.rrrrrwwHHHHHHH', 'rrrbrrrwwwHHHHH', 'rrbbbrrrrwwwwwH', 'rrrbrrrgggrrwww', 'rrrrrrgggggrrrg', 'ggggggggggggggg'],
  12: ['...........g..g', '..........ggggg', '.......HHHgrgbg', '.....HHHHHggggg', '....HHHHHHHHHHH', '....HHHHHHhhhhh', '...HHHHHhhhhhhh', '...HHHHhssshhhh', '...HHHHhhshhhhh', '...HHHHhhhhhhhh', '...HHHHHhhhhrrr', '...HHHHHhhhhhrr', '...HHHHHHhhhhhh', '..bHHHHHwwhhhhh', '.bbbHHHwwwwwhhh', 'bbbbbHwbbwwwwww', 'bbgbbbbbbbbwwww', 'bgggbbbrrrbbbbb', 'bbgbbbrrrrrbbbg', 'ggggggggggggggg'],
  11: ['...............', '.rr............', '..rrrrrrrrrrrrr', '...rrrrrrrrrrrr', '.....gggggggggg', '.....HHHHHHHHHH', '.....HHHhhhhhhh', '.....HHhsshhhhh', '.....HHhhshhhhh', '.....HHhhhhhhhs', '.....HHhhhhhhhh', '.....HHHhhhhsss', '.....HHHhhhhhhh', '......HHwhhhhhh', '..bbbbwwwwwhhhh', '.bbbbbbbwwwwwww', 'bbbgbbbbbbgwwww', 'bbgggbbrrrrggww', 'bbbgbbrrrrrrrgg', 'ggggggggggggggg'],
};
// Narr mit Kappe, ganze Breite 24 (r rot, b blau, g Gold, h Haut, s Schwarz)
const PIXEL_JOKER = ['gg.........gg.........gg', 'gg.........gg.........gg', 'rrr.......rrbb.......bbb', 'rrrr......rrbb......bbbb', 'rrrrr....rrrbbb....bbbbb', '.rrrrr..rrrrbbbb..bbbbb.', '..rrrrrrrrrrbbbbbbbbbb..', '...rrrrrrrrrbbbbbbbbb...', '....gggggggggggggggg....', '....gggggggggggggggg....', '....hhhhhhhhhhhhhhhh....', '....hhhsshhhhhhsshhh....', '....hhhsshhhhhhsshhh....', '....hhhhhhhhhhhhhhhh....', '....hhrrhhhhhhhhrrhh....', '....hhhshhhhhhhhshhh....', '....hhhhsssssssshhhh....', '.....hhhhhhhhhhhhhh.....', '......hhhhhhhhhhhh......', '..r....rrrrbbbb....b....', '..rrr.rrrrrbbbbb.bbb....', '..rrrrrrrrrbbbbbbbbb....', '..g..g..g..gg..g..g.....'];
const EGA = { g: '#ffff55', s: '#000000', h: '#ffaa88', r: '#aa0000', b: '#0000aa', w: '#ffffff', H: '#aa5500' };

function pixelKarte(k) {
  const c = document.createElement('canvas');
  c.width = PB;
  c.height = PH;
  const g = c.getContext('2d');
  const punkt = (x, y, f, b = 1, h = 1) => { g.fillStyle = f; g.fillRect(x, y, b, h); };
  const kasten = (f) => {
    punkt(1, 0, f, PB - 2, PH);
    punkt(0, 1, f, PB, PH - 2);
  };
  const muster = (zeilen, x, y, f, m = 1, kopf = false) => {
    const z = zeilen.split('|');
    (kopf ? z.reverse() : z).forEach((zeile, r) => [...zeile].forEach((p, s) => { if (p === '#') punkt(x + s * m, y + r * m, f, m, m); }));
  };
  kasten('#000000');
  if (k === RUECKSEITE) {
    punkt(1, 1, '#ffffff', PB - 2, PH - 2);
    punkt(3, 3, '#0000aa', PB - 6, PH - 6);
    for (let y = 4; y < PH - 4; y++) for (let x = 4; x < PB - 4; x++) {
      const a = (x + y) % 8, b = (x - y + 80) % 8;
      if (a === 0 || b === 0) punkt(x, y, '#55ffff');
      else if (a === 4 && b === 4) punkt(x, y, '#ffff55');
    }
    return c;
  }
  punkt(1, 1, '#ffffff', PB - 2, PH - 2);
  if (k === JOKER) {
    PIXEL_JOKER.forEach((zeile, r) => [...zeile].forEach((p, s) => { if (p !== '.') punkt(13 + s, 23 + r, EGA[p]); }));
    const name = () => [...'JOKER'].forEach((z, i) => muster(PIXEL_ZAHL[z], 3, 3 + i * 8, i % 2 ? '#0000aa' : '#aa0000'));
    name();
    g.translate(PB, PH);
    g.rotate(Math.PI);
    name();
    return c;
  }
  const f = FARBEN[farbe(k)], w = wert(k), fb = f.rot ? '#aa0000' : '#000000';
  if (w === 1) muster(PIXEL_ZEICHEN[f.id], 11, 23, fb, 4);
  else if (w <= 10) for (const [x, y] of PLAETZE[w]) muster(PIXEL_ZEICHEN[f.id], 21 + x * 10, 14 + Math.round(y * 35), fb, 1, y > 0.5);
  else {
    const zeile = (y, r) => [...PIXEL_KOPF[w][r]].forEach((p, s) => {
      if (p === '.') return;
      punkt(10 + s, y, EGA[p]);
      punkt(39 - s, y, EGA[p]);
    });
    punkt(9, 14, '#0000aa', 32, 42);
    punkt(10, 15, '#ffffff', 30, 40);
    for (let r = 0; r < 20; r++) { zeile(15 + r, r); zeile(54 - r, r); }
  }
  const eck = () => {
    const z = wertZeichen(w);
    muster(PIXEL_ZAHL[z], z === '10' ? 2 : 3, 3, fb);
    muster(PIXEL_ZEICHEN[f.id], 2, 12, fb);
  };
  eck();
  g.save();
  g.translate(PB, PH);
  g.rotate(Math.PI);
  eck();
  g.restore();
  return c;
}

// ============================================================
//  Fertige Bilder
//  Eine Karte wird erst gezeichnet, wenn sie gebraucht wird. Zuerst kommt sie
//  sofort als SVG auf den Tisch. In Ruhe wird daraus ein fertig gemaltes Bild,
//  das sich leichter bewegt und beim nächsten Mal genommen wird.
// ============================================================
const bilder = { comic: new Map(), edel: new Map(), dos: new Map() };
const MALE = {
  comic: (k) => (k < 0 ? comicRueckseite() : k === JOKER ? comicJoker() : comicKarte(k)),
  edel: (k) => (k < 0 ? edelRueckseite() : k === JOKER ? edelJoker() : edelKarte(k)),
};

/** Eine Optik bereit machen. Nur „Edel“ muss dafür etwas laden. */
export const ladeDeck = (optik) => (optik === 'edel' ? ladeEdelBilder() : Promise.resolve());

export function bildVon(optik, nummer) {
  const k = nummer < 0 ? RUECKSEITE : nummer === JOKER ? JOKER : nummer % 52, fertig = bilder[optik];
  if (!fertig.has(k)) {
    if (optik === 'edel' && !edelBilder) return '';
    if (optik === 'dos') fertig.set(k, pixelKarte(k).toDataURL());
    else {
      fertig.set(k, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(MALE[optik](k))}`);
      spaeterMalen(optik, k);
    }
  }
  return fertig.get(k);
}

const schlange = [];                  // [optik, karte], die noch gemalt werden sollen
let maltGerade = false;
function spaeterMalen(optik, k) {
  schlange.push([optik, k]);
  if (maltGerade) return;
  maltGerade = true;
  setTimeout(maleNaechste, 2500);     // erst alles anzeigen, dann malen
}
function maleNaechste() {
  const [optik, k] = schlange.shift();
  const weiter = () => { if (schlange.length) setTimeout(maleNaechste, 60); else maltGerade = false; };
  const bild = new Image();
  bild.onload = () => {
    const c = document.createElement('canvas');
    c.width = B;
    c.height = H;
    c.getContext('2d').drawImage(bild, 0, 0, B, H);
    c.toBlob((b) => { if (b) bilder[optik].set(k, URL.createObjectURL(b)); weiter(); });
  };
  bild.onerror = weiter;              // dann bleibt es beim SVG
  bild.src = bilder[optik].get(k);
}
