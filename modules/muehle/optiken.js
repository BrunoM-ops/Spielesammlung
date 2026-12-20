// ============================================================
//  MÜHLE – drei Optiken (Comic, Holz, DOS)
//  Jede Optik liefert nur SVG-Bausteine. Spielregeln und Ablauf
//  bleiben gleich, deshalb kann man mitten im Spiel wechseln.
//
//  Koordinaten: SVG 0–1000. Rasterpunkt (0–6) -> 140 + 120 * n.
// ============================================================

import { PUNKTE } from './regeln.js';

export const pos = (p) => PUNKTE[p].map((n) => 140 + 120 * n);

// Linien des Bretts: drei Quadrate + vier Verbindungen
function linien() {
  const l = [];
  for (let r = 0; r < 3; r++) {
    const a = 140 + 120 * r, b = 860 - 120 * r;
    l.push([a, a, b, a], [b, a, b, b], [b, b, a, b], [a, b, a, a]);
  }
  l.push([500, 140, 500, 380], [500, 620, 500, 860], [140, 500, 380, 500], [620, 500, 860, 500]);
  return l;
}

const linienPfad = () => linien().map(([x1, y1, x2, y2]) => `M${x1} ${y1}L${x2} ${y2}`).join('');

// ============================================================
//  HOLZ – fotorealistisch, leicht schräg von vorne betrachtet
// ============================================================

/** Erzeugt einmalig eine Holzmaserung als Bild (kein Download nötig). */
let holzBild = null;
function holzTextur() {
  if (holzBild) return holzBild;
  const g = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = g;
  const ctx = c.getContext('2d');
  const bild = ctx.createImageData(g, g);
  // einfaches Wert-Rauschen
  const raster = 64;
  const zufall = new Float32Array((raster + 1) * (raster + 1)).map(() => Math.random());
  const glatt = (t) => t * t * (3 - 2 * t);
  const rauschen = (x, y) => {
    const xi = Math.floor(x) % raster, yi = Math.floor(y) % raster;
    const xf = glatt(x - Math.floor(x)), yf = glatt(y - Math.floor(y));
    const w = (i, j) => zufall[((yi + j) % raster) * (raster + 1) + ((xi + i) % raster)];
    return (w(0, 0) * (1 - xf) + w(1, 0) * xf) * (1 - yf) + (w(0, 1) * (1 - xf) + w(1, 1) * xf) * yf;
  };
  for (let y = 0; y < g; y++) {
    for (let x = 0; x < g; x++) {
      // Maserung läuft waagerecht: lange, feine Jahresringe, leicht gewellt
      const welle = rauschen(x / 260, y / 40) * 14 + rauschen(x / 60, y / 12) * 3;
      const ring = Math.pow(Math.sin((y + welle) / 4.5) * 0.5 + 0.5, 3);
      const fein = rauschen(x / 25, y / 0.9);
      const fleck = rauschen(x / 160, y / 60);
      const t = Math.min(1, Math.max(0, 0.45 * ring + 0.2 * fein + 0.35 * fleck));
      const i = (y * g + x) * 4;
      bild.data[i] = 226 - 56 * t;
      bild.data[i + 1] = 170 - 56 * t;
      bild.data[i + 2] = 108 - 48 * t;
      bild.data[i + 3] = 255;
    }
  }
  ctx.putImageData(bild, 0, 0);
  holzBild = c.toDataURL('image/jpeg', 0.85);
  return holzBild;
}

const holz = {
  id: 'holz',
  name: 'Holz',
  farbnamen: { 1: 'Weiß', 2: 'Schwarz' },
  brett() {
    const pfad = linienPfad();
    const punkte = PUNKTE.map((_, p) => {
      const [x, y] = pos(p);
      return `<circle cx="${x}" cy="${y}" r="15" fill="#4a2810"/><circle cx="${x}" cy="${y + 3}" r="11" fill="#2e1808"/>`;
    }).join('');
    return `
      <defs>
        <pattern id="h-maserung" patternUnits="userSpaceOnUse" width="1000" height="1000">
          <image href="${holzTextur()}" width="1000" height="1000" preserveAspectRatio="none"/>
        </pattern>
        <radialGradient id="h-licht" cx="35%" cy="25%" r="85%">
          <stop offset="0" stop-color="#fff6e0" stop-opacity=".28"/>
          <stop offset=".6" stop-color="#fff" stop-opacity="0"/>
          <stop offset="1" stop-color="#2a1200" stop-opacity=".35"/>
        </radialGradient>
        <linearGradient id="h-kante" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f3c98e"/><stop offset="1" stop-color="#7a4a22"/>
        </linearGradient>
        <radialGradient id="h-schatten"><stop offset=".55" stop-color="#1a0b00" stop-opacity=".55"/><stop offset="1" stop-color="#1a0b00" stop-opacity="0"/></radialGradient>
        <radialGradient id="h-hell" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f4ecd2"/><stop offset=".7" stop-color="#ddd0aa"/><stop offset="1" stop-color="#c4b68e"/></radialGradient>
        <radialGradient id="h-dunkel" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#4a4a50"/><stop offset=".7" stop-color="#2a2a2f"/><stop offset="1" stop-color="#1b1b1f"/></radialGradient>
      </defs>
      <rect x="8" y="20" width="984" height="984" rx="34" fill="#3b1f0a" opacity=".55"/>
      <rect x="4" y="4" width="992" height="992" rx="30" fill="url(#h-kante)"/>
      <rect x="18" y="16" width="964" height="964" rx="22" fill="url(#h-maserung)"/>
      <rect x="18" y="16" width="964" height="964" rx="22" fill="url(#h-licht)"/>
      <path d="${pfad}" stroke="#f6d29c" stroke-opacity=".55" stroke-width="16" stroke-linecap="round" transform="translate(0 3)" fill="none"/>
      <path d="${pfad}" stroke="#5a3014" stroke-width="13" stroke-linecap="round" fill="none"/>
      <path d="${pfad}" stroke="#2e1606" stroke-width="5" stroke-linecap="round" transform="translate(0 -2)" fill="none"/>
      ${punkte}`;
  },
  stein(f) {
    const hell = f === 1;
    const seite = hell ? '#a3966f' : '#0b0b0d';
    const rille = hell ? '#b3a67f' : '#101013';
    const glanz = hell ? '#fbf5e2' : '#5c5c63';
    return `
      <ellipse cx="10" cy="22" rx="58" ry="50" fill="url(#h-schatten)"/>
      <circle cx="0" cy="11" r="47" fill="${seite}"/>
      <circle cx="0" cy="0" r="47" fill="url(#h-${hell ? 'hell' : 'dunkel'})"/>
      <circle cx="0" cy="0" r="31" fill="none" stroke="${rille}" stroke-width="4"/>
      <circle cx="0" cy="2" r="31" fill="none" stroke="${glanz}" stroke-width="1.5" opacity=".7"/>
      <circle cx="0" cy="0" r="15" fill="none" stroke="${rille}" stroke-width="3.5"/>
      <circle cx="0" cy="1.5" r="15" fill="none" stroke="${glanz}" stroke-width="1.2" opacity=".7"/>
      <circle cx="0" cy="0" r="4.5" fill="${rille}"/>
      <path d="M-34 -24 A42 42 0 0 1 22 -38" stroke="#fff" stroke-opacity="${hell ? 0.55 : 0.18}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  },
};

// ============================================================
//  COMIC – bunt, dicke Umrisse, harte Schatten
// ============================================================

const comic = {
  id: 'comic',
  name: 'Comic',
  farbnamen: { 1: 'Gelb', 2: 'Blau' },
  brett() {
    const pfad = linienPfad();
    const punkte = PUNKTE.map((_, p) => {
      const [x, y] = pos(p);
      return `<circle cx="${x}" cy="${y}" r="17" fill="#fff" stroke="#23213a" stroke-width="7"/>`;
    }).join('');
    return `
      <defs>
        <pattern id="c-punkte" patternUnits="userSpaceOnUse" width="26" height="26">
          <circle cx="13" cy="13" r="3.2" fill="#ffb347" opacity=".45"/>
        </pattern>
      </defs>
      <rect x="22" y="30" width="970" height="970" rx="70" fill="#23213a"/>
      <rect x="10" y="10" width="970" height="970" rx="70" fill="#ffe08a" stroke="#23213a" stroke-width="10"/>
      <rect x="10" y="10" width="970" height="970" rx="70" fill="url(#c-punkte)"/>
      <rect x="64" y="64" width="862" height="862" rx="40" fill="#fff4cc" stroke="#23213a" stroke-width="5" stroke-dasharray="2 18" stroke-linecap="round"/>
      <path d="${pfad}" stroke="#23213a" stroke-width="20" stroke-linecap="round" fill="none"/>
      <path d="${pfad}" stroke="#ff7b54" stroke-width="8" stroke-linecap="round" fill="none"/>
      ${punkte}`;
  },
  stein(f) {
    const [fuell, schatten] = f === 1 ? ['#ffd23f', '#e6a100'] : ['#3a86ff', '#1f5fcc'];
    return `
      <circle cx="7" cy="9" r="48" fill="#23213a" opacity=".35"/>
      <circle cx="0" cy="0" r="46" fill="${fuell}" stroke="#23213a" stroke-width="7"/>
      <path d="M-40 10 A42 42 0 0 0 40 10 A46 30 0 0 1 -40 10 Z" fill="${schatten}"/>
      <circle cx="0" cy="0" r="46" fill="none" stroke="#23213a" stroke-width="7"/>
      <ellipse cx="-17" cy="-20" rx="13" ry="8" fill="#fff" opacity=".85" transform="rotate(-30 -17 -20)"/>
      <circle cx="12" cy="-30" r="4" fill="#fff" opacity=".85"/>`;
  },
};

// ============================================================
//  DOS – Retro-Grafik wie ein altes EGA-Spiel (16 Farben, Pixel)
// ============================================================

// Pixel-Stein: 12x12 Pixel, je 8 Einheiten groß, mit Rille und Glanz
function pixelStein(farbe, schatten, glanz, gerastert = false) {
  const px = 8, o = -48;
  let r = '';
  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < 12; x++) {
      const d = Math.hypot(x - 5.5, y - 5.5);
      if (d > 6.1) continue;
      if (gerastert && (x + y) % 2) continue; // "Geist": nur jedes zweite Pixel
      let f = farbe;
      if (x + y >= 15 && d > 4.2) f = schatten;
      if (d > 2.4 && d < 3.5) f = schatten;
      if ((x === 3 && y === 2) || (x === 2 && y === 3) || (x === 3 && y === 3) || (x === 4 && y === 2)) f = glanz;
      r += `<rect x="${o + x * px}" y="${o + y * px}" width="${px}" height="${px}" fill="${f}"/>`;
    }
  }
  return `<g shape-rendering="crispEdges">${r}</g>`;
}

const dos = {
  id: 'dos',
  name: 'DOS',
  farbnamen: { 1: 'Weiss', 2: 'Rot' },
  brett() {
    // Doppellinien wie Rahmenzeichen (═ ║)
    const doppel = linien().map(([x1, y1, x2, y2]) => {
      const waag = y1 === y2;
      const xa = Math.min(x1, x2), ya = Math.min(y1, y2);
      const laenge = Math.abs(waag ? x2 - x1 : y2 - y1) + 10;
      return waag
        ? `<rect x="${xa - 5}" y="${ya - 7}" width="${laenge}" height="4"/><rect x="${xa - 5}" y="${ya + 3}" width="${laenge}" height="4"/>`
        : `<rect x="${xa - 7}" y="${ya - 5}" width="4" height="${laenge}"/><rect x="${xa + 3}" y="${ya - 5}" width="4" height="${laenge}"/>`;
    }).join('');
    const punkte = PUNKTE.map((_, p) => {
      const [x, y] = pos(p);
      return `<rect x="${x - 12}" y="${y - 12}" width="24" height="24" fill="#000"/><rect x="${x - 8}" y="${y - 8}" width="16" height="16" fill="#55ffff"/>`;
    }).join('');
    return `
      <g shape-rendering="crispEdges">
        <rect x="0" y="0" width="1000" height="1000" fill="#0000aa"/>
        <rect x="40" y="40" width="920" height="920" fill="#000"/>
        <rect x="52" y="52" width="896" height="896" fill="none" stroke="#aaaaaa" stroke-width="4"/>
        <rect x="62" y="62" width="876" height="876" fill="none" stroke="#aaaaaa" stroke-width="4"/>
        <g fill="#00aaaa">${doppel}</g>
        ${punkte}
      </g>`;
  },
  stein(f, gerastert = false) {
    return f === 1 ? pixelStein('#ffffff', '#aaaaaa', '#ffffff', gerastert) : pixelStein('#ff5555', '#aa0000', '#ffff55', gerastert);
  },
};

export const OPTIKEN = { comic, holz, dos };

/** Welche Optik passt zur Ansicht, aus der das Spiel gestartet wurde? */
export function optikFuerAnsicht(ansicht) {
  return { kacheln: 'comic', liste: 'holz', dos: 'dos' }[ansicht] ?? 'comic';
}

/** Kleines eigenständiges SVG eines Steins (für Seitenleisten, Hände usw.). */
export function steinSvg(optik, f, klasse = '') {
  const o = OPTIKEN[optik];
  // Holz braucht seine Farbverläufe auch im kleinen Bild
  const defs = optik === 'holz' ? `<defs>
      <radialGradient id="hm-hell-${f}" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f4ecd2"/><stop offset="1" stop-color="#c4b68e"/></radialGradient>
      <radialGradient id="hm-dunkel-${f}" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#4a4a50"/><stop offset="1" stop-color="#1b1b1f"/></radialGradient>
      <radialGradient id="hm-schatten-${f}"><stop offset=".55" stop-color="#1a0b00" stop-opacity=".45"/><stop offset="1" stop-color="#1a0b00" stop-opacity="0"/></radialGradient>
    </defs>` : '';
  let inhalt = o.stein(f);
  if (optik === 'holz') {
    inhalt = inhalt.replace(/url\(#h-(hell|dunkel|schatten)\)/g, (_, n) => `url(#hm-${n}-${f})`);
  }
  return `<svg class="mini-stein ${klasse}" viewBox="-62 -56 124 124" aria-hidden="true">${defs}${inhalt}</svg>`;
}
