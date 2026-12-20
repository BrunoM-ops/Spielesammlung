// ============================================================
//  SCHACH – drei Optiken (Comic, Holz, DOS)
//  Jede Optik liefert nur SVG-Bausteine (Brett + Figuren).
//  Regeln und Ablauf bleiben gleich, deshalb kann man mitten im
//  Spiel wechseln.
//
//  Koordinaten: SVG 0–1000. Rand 60, Feld 110 groß.
//  Figuren werden in einem 100×100-Kästchen gezeichnet.
// ============================================================

export const RAND = 60;
export const FELD = 110;

/** Linke obere Ecke eines Feldes, z. B. 'e4'. gedreht = Schwarz unten. */
export function feldXY(feld, gedreht = false) {
  const linie = feld.charCodeAt(0) - 97;
  const reihe = Number(feld[1]) - 1;
  const spalte = gedreht ? 7 - linie : linie;
  const zeile = gedreht ? reihe : 7 - reihe;
  return [RAND + spalte * FELD, RAND + zeile * FELD];
}

export const ALLE_FELDER = [];
for (let r = 8; r >= 1; r--) for (const l of 'abcdefgh') ALLE_FELDER.push(l + r);

const istHell = (feld) => (feld.charCodeAt(0) - 97 + Number(feld[1])) % 2 === 0;

// ============================================================
//  FIGUREN-UMRISSE (für Comic und Holz)
//  k = Körper, r = Ring/Sockel (etwas dunkler), a = Auge/Linie
// ============================================================

const SOCKEL = ['r', 'path', 'M18 94 Q18 85 27 84 L73 84 Q82 85 82 94 Z'];

const TEILE = {
  p: [
    SOCKEL,
    ['k', 'path', 'M31 84 Q37 70 41 60 L59 60 Q63 70 69 84 Z'],
    ['r', 'ellipse', { cx: 50, cy: 59, rx: 16, ry: 5 }],
    ['k', 'circle', { cx: 50, cy: 40, r: 15 }],
  ],
  r: [
    SOCKEL,
    ['k', 'path', 'M30 84 L34 49 L66 49 L70 84 Z'],
    ['r', 'rect', { x: 28, y: 42, width: 44, height: 9, rx: 3 }],
    ['k', 'path', 'M27 42 L27 21 L37 21 L37 29 L45 29 L45 21 L55 21 L55 29 L63 29 L63 21 L73 21 L73 42 Z'],
  ],
  n: [
    SOCKEL,
    ['k', 'path', 'M28 84 L73 84 C77 66 75 46 67 32 C63 24 57 18 51 16 L49 7 L42 17 C34 20 28 28 24 38 L15 52 Q13 59 20 61 L28 61 Q34 57 40 57 Q45 57 48 54 C42 64 31 72 28 84 Z'],
    ['a', 'circle', { cx: 37, cy: 32, r: 3.8 }],
    ['a', 'circle', { cx: 19.5, cy: 54, r: 1.8 }],
    ['l', 'path', 'M58 22 C68 34 72 52 70 76'],
  ],
  b: [
    SOCKEL,
    ['k', 'path', 'M32 84 Q40 72 42 62 L58 62 Q60 72 68 84 Z'],
    ['r', 'ellipse', { cx: 50, cy: 61, rx: 15, ry: 5 }],
    ['k', 'path', 'M50 21 C64 32 66 46 60 57 L40 57 C34 46 36 32 50 21 Z'],
    ['l', 'path', 'M55 33 L47 44'],
    ['k', 'circle', { cx: 50, cy: 16, r: 5.5 }],
  ],
  q: [
    SOCKEL,
    ['k', 'path', 'M30 84 Q42 68 40 52 L60 52 Q58 68 70 84 Z'],
    ['k', 'path', 'M34 50 L25 27 L40 37 L38 19 L46 35 L50 15 L54 35 L62 19 L60 37 L75 27 L66 50 Z'],
    ['r', 'ellipse', { cx: 50, cy: 51, rx: 16, ry: 5 }],
    ['k', 'circle', { cx: 25, cy: 26, r: 4.5 }],
    ['k', 'circle', { cx: 38, cy: 18, r: 4.5 }],
    ['k', 'circle', { cx: 50, cy: 13, r: 4.5 }],
    ['k', 'circle', { cx: 62, cy: 18, r: 4.5 }],
    ['k', 'circle', { cx: 75, cy: 26, r: 4.5 }],
  ],
  k: [
    SOCKEL,
    ['k', 'path', 'M30 84 Q42 66 40 50 L60 50 Q58 66 70 84 Z'],
    ['k', 'path', 'M46 7 H54 V14 H61 V21 H54 V31 H46 V21 H39 V14 H46 Z'],
    ['k', 'path', 'M35 49 C27 38 33 27 50 29 C67 27 73 38 65 49 Z'],
    ['r', 'ellipse', { cx: 50, cy: 50, rx: 16, ry: 5 }],
  ],
};

function form(tag, attr, extra) {
  const a = typeof attr === 'string' ? `d="${attr}"` : Object.entries(attr).map(([k, v]) => `${k}="${v}"`).join(' ');
  return `<${tag} ${a} ${extra}/>`;
}

/** Zeichnet die Teile einer Figur mit Farben je Art. */
function umriss(typ, farben, staerke) {
  return TEILE[typ].map(([art, tag, attr]) => {
    if (art === 'a') return form(tag, attr, `fill="${farben.linie}"`);
    if (art === 'l') return form(tag, attr, `fill="none" stroke="${farben.linie}" stroke-width="${staerke * 0.7}" stroke-linecap="round" opacity=".6"`);
    const fuell = art === 'r' ? farben.ring : farben.koerper;
    return form(tag, attr, `fill="${fuell}" stroke="${farben.linie}" stroke-width="${staerke}" stroke-linejoin="round"`);
  }).join('');
}

/** Nur die Silhouette (für Schatten). */
function silhouette(typ, fuell, extra = '') {
  return TEILE[typ].filter(([art]) => art === 'k' || art === 'r').map(([, tag, attr]) => form(tag, attr, `fill="${fuell}" ${extra}`)).join('');
}

// ============================================================
//  COMIC – bunt, dicke Umrisse, harte Schatten
// ============================================================

const comic = {
  id: 'comic',
  farbnamen: { w: 'Weiß', b: 'Schwarz' },
  brett(gedreht) {
    let felder = '';
    for (const f of ALLE_FELDER) {
      const [x, y] = feldXY(f, gedreht);
      if (!istHell(f)) felder += `<rect x="${x}" y="${y}" width="${FELD}" height="${FELD}" fill="#ff9f6b"/>`;
    }
    return `
      <defs>
        <pattern id="c-punkte" patternUnits="userSpaceOnUse" width="26" height="26">
          <circle cx="13" cy="13" r="3.2" fill="#ffb347" opacity=".45"/>
        </pattern>
      </defs>
      <rect x="12" y="20" width="984" height="984" rx="56" fill="#23213a"/>
      <rect x="4" y="4" width="984" height="984" rx="56" fill="#ffe08a" stroke="#23213a" stroke-width="9"/>
      <rect x="4" y="4" width="984" height="984" rx="56" fill="url(#c-punkte)"/>
      <rect x="${RAND}" y="${RAND}" width="880" height="880" fill="#fff4cc"/>
      ${felder}
      <rect x="${RAND}" y="${RAND}" width="880" height="880" fill="none" stroke="#23213a" stroke-width="9" rx="4"/>
      ${koordinaten(gedreht, '#8a5a1c', 'font-weight="900" font-size="30" font-family="ui-rounded, system-ui, sans-serif"')}`;
  },
  figur(typ, farbe) {
    const w = farbe === 'w';
    const farben = w
      ? { koerper: '#fffaf0', ring: '#ffd98a', linie: '#23213a' }
      : { koerper: '#4b47a3', ring: '#312d78', linie: '#23213a' };
    const [gx, gy] = { p: [44, 34], r: [35, 32], b: [45, 38], q: [43, 62], k: [42, 40], n: [0, 0] }[typ];
    const glanz = typ === 'n' ? '' : `<ellipse cx="${gx}" cy="${gy}" rx="5" ry="3.2" fill="#fff" opacity="${w ? 0.95 : 0.6}" transform="rotate(-30 ${gx} ${gy})"/>`;
    return `<g transform="translate(5 3)" opacity=".3">${silhouette(typ, '#23213a')}</g>
      ${umriss(typ, farben, 5)}${glanz}`;
  },
};

// ============================================================
//  HOLZ – edles Intarsien-Brett, gedrechselte Figuren
// ============================================================

/** Holzmaserung als Bild (einmal erzeugt, kein Download nötig). */
const texturen = {};
function holzTextur(name, [r0, g0, b0], [r1, g1, b1], streifen) {
  if (texturen[name]) return texturen[name];
  const g = 256;
  const c = document.createElement('canvas');
  c.width = c.height = g;
  const ctx = c.getContext('2d');
  const bild = ctx.createImageData(g, g);
  const raster = 32;
  const zufall = new Float32Array((raster + 1) * (raster + 1)).map(() => Math.random());
  const glatt = (t) => t * t * (3 - 2 * t);
  const rauschen = (x, y) => {
    const xi = ((Math.floor(x) % raster) + raster) % raster, yi = ((Math.floor(y) % raster) + raster) % raster;
    const xf = glatt(x - Math.floor(x)), yf = glatt(y - Math.floor(y));
    const w = (i, j) => zufall[((yi + j) % raster) * (raster + 1) + ((xi + i) % raster)];
    return (w(0, 0) * (1 - xf) + w(1, 0) * xf) * (1 - yf) + (w(0, 1) * (1 - xf) + w(1, 1) * xf) * yf;
  };
  for (let y = 0; y < g; y++) {
    for (let x = 0; x < g; x++) {
      const welle = rauschen(x / 70, y / 14) * 8 + rauschen(x / 18, y / 5) * 2;
      const ring = Math.pow(Math.sin((y + welle) / streifen) * 0.5 + 0.5, 3);
      const fein = rauschen(x / 9, y / 0.6);
      const t = Math.min(1, Math.max(0, 0.5 * ring + 0.25 * fein + 0.25 * rauschen(x / 50, y / 20)));
      const i = (y * g + x) * 4;
      bild.data[i] = r0 + (r1 - r0) * t;
      bild.data[i + 1] = g0 + (g1 - g0) * t;
      bild.data[i + 2] = b0 + (b1 - b0) * t;
      bild.data[i + 3] = 255;
    }
  }
  ctx.putImageData(bild, 0, 0);
  texturen[name] = c.toDataURL('image/jpeg', 0.86);
  return texturen[name];
}

const HOLZ_DEFS = `
  <linearGradient id="hz-w" x1="0" x2="1">
    <stop offset="0" stop-color="#b89462"/><stop offset=".3" stop-color="#fbeed2"/><stop offset=".55" stop-color="#ecd5a8"/><stop offset="1" stop-color="#9c7746"/>
  </linearGradient>
  <linearGradient id="hz-wr" x1="0" x2="1">
    <stop offset="0" stop-color="#9c7746"/><stop offset=".35" stop-color="#e4c995"/><stop offset="1" stop-color="#86623a"/>
  </linearGradient>
  <linearGradient id="hz-b" x1="0" x2="1">
    <stop offset="0" stop-color="#120d0a"/><stop offset=".3" stop-color="#5a4a3e"/><stop offset=".55" stop-color="#2e241d"/><stop offset="1" stop-color="#0b0806"/>
  </linearGradient>
  <linearGradient id="hz-br" x1="0" x2="1">
    <stop offset="0" stop-color="#0b0806"/><stop offset=".35" stop-color="#3e3229"/><stop offset="1" stop-color="#0b0806"/>
  </linearGradient>
  <radialGradient id="hz-schatten"><stop offset=".4" stop-color="#1a0b00" stop-opacity=".55"/><stop offset="1" stop-color="#1a0b00" stop-opacity="0"/></radialGradient>`;

const holz = {
  id: 'holz',
  farbnamen: { w: 'Weiß', b: 'Schwarz' },
  brett(gedreht) {
    const hell = holzTextur('ahorn', [236, 208, 160], [204, 166, 112], 2.2);
    const dunkel = holzTextur('nuss', [128, 82, 46], [78, 46, 22], 1.6);
    let felder = '';
    for (const f of ALLE_FELDER) {
      const [x, y] = feldXY(f, gedreht);
      // jedes Feld mit eigenem Ausschnitt der Maserung, abwechselnd quer
      const quer = (x + y) % 220 === 0;
      felder += `<image href="${istHell(f) ? hell : dunkel}" x="${x}" y="${y}" width="${FELD}" height="${FELD}" preserveAspectRatio="none"
        ${quer ? `transform="rotate(90 ${x + 55} ${y + 55})"` : ''}/>`;
    }
    const rahmen = holzTextur('rahmen', [150, 96, 52], [92, 54, 24], 3);
    return `
      <defs>
        <pattern id="h-rahmen" patternUnits="userSpaceOnUse" width="1000" height="1000">
          <image href="${rahmen}" width="1000" height="1000" preserveAspectRatio="none"/>
        </pattern>
        <radialGradient id="h-licht" cx="35%" cy="25%" r="85%">
          <stop offset="0" stop-color="#fff6e0" stop-opacity=".22"/>
          <stop offset=".6" stop-color="#fff" stop-opacity="0"/>
          <stop offset="1" stop-color="#2a1200" stop-opacity=".35"/>
        </radialGradient>
        <linearGradient id="h-kante" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#e0a868"/><stop offset="1" stop-color="#5a3010"/>
        </linearGradient>
        ${HOLZ_DEFS}
      </defs>
      <rect x="8" y="22" width="984" height="984" rx="26" fill="#1c0e04" opacity=".6"/>
      <rect x="2" y="2" width="996" height="996" rx="24" fill="url(#h-kante)"/>
      <rect x="12" y="10" width="976" height="976" rx="18" fill="url(#h-rahmen)"/>
      <rect x="${RAND - 6}" y="${RAND - 6}" width="892" height="892" fill="#2a1508"/>
      ${felder}
      <rect x="${RAND}" y="${RAND}" width="880" height="880" fill="url(#h-licht)"/>
      <rect x="${RAND - 3}" y="${RAND - 3}" width="886" height="886" fill="none" stroke="#f3cf95" stroke-opacity=".5" stroke-width="2"/>
      ${koordinaten(gedreht, '#f6d9a8', 'font-size="28" font-family="Iowan Old Style, Palatino, Georgia, serif" opacity=".85"')}`;
  },
  figur(typ, farbe) {
    const w = farbe === 'w';
    const farben = w
      ? { koerper: 'url(#hz-w)', ring: 'url(#hz-wr)', linie: '#5c4022' }
      : { koerper: 'url(#hz-b)', ring: 'url(#hz-br)', linie: '#000' };
    return `<ellipse cx="54" cy="93" rx="38" ry="9" fill="url(#hz-schatten)"/>
      ${umriss(typ, farben, 1.6)}`;
  },
};

// ============================================================
//  DOS – Pixel-Grafik wie ein altes EGA-Spiel (16 Farben)
// ============================================================

// 16×16 Pixel: # Umriss, o Farbe, s Schatten
const PIXEL = {
  p: [
    '................',
    '................',
    '......####......',
    '.....#oooo#.....',
    '....#oooooo#....',
    '....#oooooo#....',
    '.....#ooos#.....',
    '....########....',
    '.....#ooos#.....',
    '.....#ooos#.....',
    '....#oooooo#....',
    '....#ooooos#....',
    '...#oooooooo#...',
    '..############..',
    '..#ooooooooos#..',
    '..############..',
  ],
  r: [
    '................',
    '..###.####.###..',
    '..#o###oo###o#..',
    '..#oooooooooo#..',
    '..############..',
    '...#ooooooos#...',
    '...#ooooooos#...',
    '...#ooooooos#...',
    '...#ooooooos#...',
    '...#ooooooos#...',
    '...#ooooooos#...',
    '..############..',
    '..#oooooooooo#..',
    '..############..',
    '..#ooooooooos#..',
    '..############..',
  ],
  n: [
    '................',
    '......##........',
    '.....#o##.......',
    '....#oooo###....',
    '...#oo#ooooo#...',
    '..#oooooooooo#..',
    '.#ooooooooooos#.',
    '.#oo###ooooooos#',
    '..##...#ooooos#.',
    '......#oooooos#.',
    '.....#ooooooos#.',
    '....#ooooooooo#.',
    '...############.',
    '...#ooooooooos#.',
    '...############.',
    '................',
  ],
  b: [
    '.......##.......',
    '......#oo#......',
    '.......##.......',
    '......#oo#......',
    '.....#oo#o#.....',
    '....#oo#ooo#....',
    '....#o#oooo#....',
    '....#ooooos#....',
    '.....#ooos#.....',
    '......####......',
    '.....#ooos#.....',
    '.....#ooos#.....',
    '....#ooooos#....',
    '..############..',
    '..#ooooooooos#..',
    '..############..',
  ],
  q: [
    '................',
    '.#....##....#...',
    '#o#..#oo#..#o#..',
    '.#o#.#oo#.#o#...',
    '.#oo#oooo#oo#...',
    '.#oooooooooos#..',
    '..#ooooooooos#..',
    '...##########...',
    '....#ooooos#....',
    '.....#ooos#.....',
    '.....#ooos#.....',
    '....#ooooos#....',
    '...#ooooooos#...',
    '..############..',
    '..#ooooooooos#..',
    '..############..',
  ],
  k: [
    '.......##.......',
    '......#oo#......',
    '.....#oooo#.....',
    '......#oo#......',
    '...####oo####...',
    '..#oooooooooo#..',
    '..#ooooooooos#..',
    '...#oooooooo#...',
    '....########....',
    '.....#ooos#.....',
    '.....#ooos#.....',
    '....#ooooos#....',
    '...#ooooooos#...',
    '..############..',
    '..#ooooooooos#..',
    '..############..',
  ],
};
// Dame symmetrisch machen (linke Hälfte gespiegelt)
PIXEL.q = PIXEL.q.map((z) => { const l = z.slice(0, 8); return l + [...l].reverse().join('').replace(/s/g, 'o'); });

function pixelFigur(typ, farben, gerastert = false) {
  const px = 6, o = 2;
  let r = '';
  PIXEL[typ].forEach((zeile, y) => {
    [...zeile].forEach((z, x) => {
      if (z === '.') return;
      if (gerastert && (x + y) % 2) return;
      r += `<rect x="${o + x * px}" y="${o + y * px}" width="${px}" height="${px}" fill="${farben[z]}"/>`;
    });
  });
  return `<g shape-rendering="crispEdges">${r}</g>`;
}

const dos = {
  id: 'dos',
  farbnamen: { w: 'Weiss', b: 'Rot' },
  brett(gedreht) {
    let felder = '';
    for (const f of ALLE_FELDER) {
      const [x, y] = feldXY(f, gedreht);
      felder += `<rect x="${x}" y="${y}" width="${FELD}" height="${FELD}" fill="${istHell(f) ? '#aaaaaa' : '#00aaaa'}"/>`;
    }
    return `
      <g shape-rendering="crispEdges">
        <rect x="0" y="0" width="1000" height="1000" fill="#000"/>
        <rect x="14" y="14" width="972" height="972" fill="none" stroke="#aaaaaa" stroke-width="4"/>
        <rect x="24" y="24" width="952" height="952" fill="none" stroke="#aaaaaa" stroke-width="4"/>
        ${felder}
      </g>
      ${koordinaten(gedreht, '#ffff55', 'font-size="30" font-weight="700" font-family="Courier New, monospace"')}`;
  },
  figur(typ, farbe, gerastert = false) {
    const farben = farbe === 'w'
      ? { '#': '#000000', o: '#ffffff', s: '#aaaaaa' }
      : { '#': '#000000', o: '#ff5555', s: '#aa0000' };
    return pixelFigur(typ, farben, gerastert);
  },
};

// Buchstaben a–h und Zahlen 1–8 am Rand (hilft beim Lernen)
function koordinaten(gedreht, farbe, stil) {
  let t = '';
  for (let i = 0; i < 8; i++) {
    const l = 'abcdefgh'[gedreht ? 7 - i : i];
    const z = gedreht ? i + 1 : 8 - i;
    const m = RAND + i * FELD + FELD / 2;
    t += `<text x="${m}" y="${1000 - RAND / 2 + 10}" text-anchor="middle">${l}</text>`;
    t += `<text x="${RAND / 2}" y="${m + 10}" text-anchor="middle">${z}</text>`;
  }
  return `<g fill="${farbe}" ${stil} class="koordinaten">${t}</g>`;
}

export const OPTIKEN = { comic, holz, dos };

/** Welche Optik passt zur Ansicht, aus der das Spiel gestartet wurde? */
export function optikFuerAnsicht(ansicht) {
  return { kacheln: 'comic', liste: 'holz', dos: 'dos' }[ansicht] ?? 'comic';
}

/** Kleines eigenständiges SVG einer Figur (Seitenleisten, Hände, Umwandlung). */
export function figurSvg(optik, typ, farbe, klasse = '') {
  const defs = optik === 'holz' ? `<defs>${HOLZ_DEFS}</defs>` : '';
  return `<svg class="mini-figur ${klasse}" viewBox="0 0 100 100" aria-hidden="true">${defs}${OPTIKEN[optik].figur(typ, farbe)}</svg>`;
}

export const FIGUR_NAMEN = { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' };
export const FIGUR_WERT = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
