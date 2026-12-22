// ============================================================
//  MINENSUCHER – die drei Optiken (alles auf der Leinwand gezeichnet)
//   comic  Blumenwiese: Gras aufgraben, darunter Erde und freche Bomben
//   edel   Seekarte: unter den Wellen liegt altes Kartenpapier, Messing-Minen
//   dos    graues Fenster auf blauem Bildschirm, Pixel-Minen
//
//  Jede Optik kennt dieselben Teile, gezeichnet in ein Feld mit Ecke x, y und
//  Kantenlänge z:  hintergrund, rahmen, offen, zu, zahl, fahne, mine, blume
// ============================================================

export function optikFuerAnsicht(ansicht) {
  return { kacheln: 'comic', liste: 'edel', dos: 'dos' }[ansicht] ?? 'comic';
}

const TAU = Math.PI * 2;
const LINIE = '#23301c';

// Fester „Zufall“, damit Blumen und Wellen immer an derselben Stelle sitzen
function streu(n) {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
}

function kreis(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
function kasten(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

function schreibe(g, text, x, y, z, farbe, schrift, dicke) {
  g.font = `${dicke} ${Math.round(z * 0.62)}px ${schrift}`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = farbe;
  const m = g.measureText(text);
  g.fillText(text, x + z / 2, y + z / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
}

function bluete(g, x, y, r, farbe) {
  g.fillStyle = farbe;
  for (let k = 0; k < 5; k++) {
    kreis(g, x + Math.cos(k / 5 * TAU - 1.57) * r, y + Math.sin(k / 5 * TAU - 1.57) * r, r * 0.72);
    g.fill();
  }
  g.fillStyle = '#ffd23f';
  kreis(g, x, y, r * 0.62);
  g.fill();
}

// ============================================================
//  COMIC – Blumenwiese
// ============================================================
const BLUMEN = ['#ff6fa5', '#ffffff', '#b98cff', '#ff9f43'];
const comic = {
  konfetti: ['#ff6fa5', '#ffd23f', '#4cc3ff', '#b98cff', '#ffffff'],
  knall: '#ff9f43',

  hintergrund(g, w, h) {
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, '#bfe9ff');
    v.addColorStop(0.45, '#e4f7e0');
    v.addColorStop(1, '#a9dd86');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (const [x, y, r] of [[0.12, 0.16, 26], [0.52, 0.1, 20], [0.86, 0.2, 28]]) {
      for (const [dx, dy, f] of [[-1.2, 0.2, 0.7], [0, 0, 1], [1.2, 0.25, 0.75]]) {
        kreis(g, x * w + dx * r, y * h + dy * r, r * f);
        g.fill();
      }
    }
    for (const [mitte, hoehe, farbe] of [[0.2, 0.62, '#9fd97c'], [0.85, 0.7, '#8ccf69']]) {
      g.fillStyle = farbe;
      g.beginPath();
      g.ellipse(w * mitte, h * hoehe + h * 0.6, w * 0.8, h * 0.6, 0, 0, TAU);
      g.fill();
    }
    for (let n = 0; n < 40; n++) {
      bluete(g, streu(n) * w, h * (0.75 + streu(n + 90) * 0.25), 3 + streu(n + 40) * 2.5, BLUMEN[n % 4]);
    }
  },

  rahmen(g, x, y, w, h, z) {
    const r = Math.max(8, z * 0.2);
    kasten(g, x - r, y - r, w + 2 * r, h + 2 * r, r * 1.6);
    g.fillStyle = '#c98a4b';
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = LINIE;
    g.stroke();
  },

  offen(g, x, y, z, sp, ze) {
    g.fillStyle = (sp + ze) % 2 ? '#f3dfb8' : '#f9ead0';
    g.fillRect(x, y, z, z);
    g.fillStyle = 'rgba(150,100,50,.16)';
    const n = sp * 31 + ze * 7;
    kreis(g, x + z * (0.12 + streu(n) * 0.12), y + z * (0.8 + streu(n + 1) * 0.1), z * 0.035);
    g.fill();
  },

  zu(g, x, y, z, sp, ze) {
    const n = sp * 13 + ze * 57;
    const hell = (sp + ze) % 2;
    const a = z * 0.03;
    kasten(g, x + a, y + a, z - 2 * a, z - 2 * a, z * 0.16);
    g.fillStyle = '#3f8f37';
    g.fill();
    kasten(g, x + a, y + a, z - 2 * a, z * 0.84, z * 0.16);
    g.fillStyle = hell ? '#7ed05c' : '#6cc44d';
    g.fill();
    g.strokeStyle = hell ? '#5fb543' : '#4fa638';
    g.lineWidth = Math.max(1.5, z * 0.045);
    g.lineCap = 'round';
    const hx = x + z * (0.24 + streu(n) * 0.4), hy = y + z * (0.5 + streu(n + 2) * 0.18);
    g.beginPath();
    g.moveTo(hx, hy); g.lineTo(hx - z * 0.06, hy - z * 0.12);
    g.moveTo(hx + z * 0.05, hy); g.lineTo(hx + z * 0.06, hy - z * 0.16);
    g.moveTo(hx + z * 0.1, hy); g.lineTo(hx + z * 0.17, hy - z * 0.1);
    g.stroke();
    if (streu(n + 5) > 0.82) bluete(g, x + z * 0.72, y + z * 0.26, z * 0.07, BLUMEN[Math.floor(streu(n + 6) * 4)]);
  },

  zahl(g, n, x, y, z) {
    const farbe = ['#1f6fd1', '#2b8a3e', '#d6304a', '#6b3fb8', '#b35400', '#0f8b8d', '#23301c', '#6d5f5f'][n - 1];
    schreibe(g, n, x, y, z, farbe, '"Avenir Next Rounded", "Avenir Next", "Arial Rounded MT Bold", system-ui, sans-serif', 900);
  },

  fahne(g, x, y, z) {
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = LINIE;
    g.lineWidth = z * 0.07;
    g.beginPath(); g.moveTo(x + z * 0.36, y + z * 0.8); g.lineTo(x + z * 0.36, y + z * 0.18); g.stroke();
    g.beginPath();
    g.moveTo(x + z * 0.36, y + z * 0.18);
    g.quadraticCurveTo(x + z * 0.6, y + z * 0.12, x + z * 0.8, y + z * 0.34);
    g.quadraticCurveTo(x + z * 0.58, y + z * 0.38, x + z * 0.36, y + z * 0.54);
    g.closePath();
    g.fillStyle = '#ff4d5e';
    g.fill();
    g.lineWidth = z * 0.05;
    g.stroke();
  },

  mine(g, x, y, z) {
    const mx = x + z * 0.5, my = y + z * 0.57, r = z * 0.28;
    g.lineCap = 'round';
    g.strokeStyle = '#8a5a2b';
    g.lineWidth = z * 0.06;
    g.beginPath(); g.moveTo(mx + r * 0.6, my - r * 0.75); g.quadraticCurveTo(mx + r * 0.8, my - r * 1.5, mx + r * 1.3, my - r * 1.35); g.stroke();
    g.fillStyle = '#ffd23f';
    kreis(g, mx + r * 1.35, my - r * 1.35, z * 0.065); g.fill();
    g.fillStyle = '#ff6a3d';
    kreis(g, mx + r * 1.35, my - r * 1.35, z * 0.033); g.fill();
    g.fillStyle = '#39364a';
    kreis(g, mx, my, r); g.fill();
    g.strokeStyle = '#1c1a28'; g.lineWidth = z * 0.045; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath(); g.ellipse(mx - r * 0.45, my - r * 0.55, r * 0.24, r * 0.14, -0.7, 0, TAU); g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = '#fff'; kreis(g, mx + s * r * 0.36, my - r * 0.02, r * 0.25); g.fill();
      g.fillStyle = '#1c1a28'; kreis(g, mx + s * r * 0.31, my + r * 0.04, r * 0.12); g.fill();
    }
    g.strokeStyle = '#fff'; g.lineWidth = z * 0.035;
    g.beginPath(); g.arc(mx, my + r * 0.32, r * 0.3, 0.25, Math.PI - 0.25); g.stroke();
  },

  // Gewonnen: Aus jeder Mine wird eine große Blume
  blume(g, x, y, z, n) {
    g.strokeStyle = '#3f8f37'; g.lineWidth = z * 0.07; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + z * 0.5, y + z * 0.88); g.lineTo(x + z * 0.5, y + z * 0.5); g.stroke();
    bluete(g, x + z * 0.5, y + z * 0.42, z * 0.17, BLUMEN[n % 4]);
  },
};

// ============================================================
//  EDEL – Seekarte bei Nacht
// ============================================================
function messing(g, x, y, r) {
  const v = g.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r);
  v.addColorStop(0, '#fff0b8');
  v.addColorStop(0.45, '#c99a3c');
  v.addColorStop(1, '#6b4a14');
  return v;
}

const edel = {
  konfetti: ['#f0d58a', '#d4af37', '#fff3cf', '#9ec3d6'],
  knall: '#e9b04a',

  hintergrund(g, w, h) {
    const v = g.createRadialGradient(w / 2, h * 0.4, 40, w / 2, h / 2, Math.max(w, h) * 0.75);
    v.addColorStop(0, '#1b3a52');
    v.addColorStop(1, '#081521');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(212,175,55,.13)';
    g.lineWidth = 1;
    // Kompassrose mit Kurslinien
    const mx = w * 0.93, my = h * 0.45, r = Math.min(w, h) * 0.17;
    for (let k = 0; k < 32; k++) {
      const a = k / 32 * TAU;
      g.beginPath(); g.moveTo(mx + Math.cos(a) * r, my + Math.sin(a) * r);
      g.lineTo(mx + Math.cos(a) * 3000, my + Math.sin(a) * 3000); g.stroke();
    }
    g.strokeStyle = 'rgba(212,175,55,.35)';
    for (const f of [1, 0.94, 0.5]) { kreis(g, mx, my, r * f); g.stroke(); }
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU, l = r * (k % 2 ? 0.55 : 0.9), b = r * 0.13;
      const sx = mx + Math.cos(a) * l, sy = my + Math.sin(a) * l;
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(mx, my); g.lineTo(sx, sy);
        g.lineTo(mx + Math.cos(a + s * 0.785) * b, my + Math.sin(a + s * 0.785) * b); g.closePath();
        g.fillStyle = s > 0 ? 'rgba(212,175,55,.32)' : 'rgba(212,175,55,.12)';
        g.fill();
      }
    }
  },

  rahmen(g, x, y, w, h, z) {
    const r = Math.max(10, z * 0.24);
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 24; g.shadowOffsetY = 8;
    kasten(g, x - r, y - r, w + 2 * r, h + 2 * r, 10);
    const v = g.createLinearGradient(x, y - r, x, y + h + r);
    v.addColorStop(0, '#6b4527'); v.addColorStop(0.5, '#4d2f19'); v.addColorStop(1, '#38200f');
    g.fillStyle = v; g.fill();
    g.restore();
    kasten(g, x - r * 0.45, y - r * 0.45, w + r * 0.9, h + r * 0.9, 5);
    g.strokeStyle = '#c8a75a'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#b89b62';
    g.fillRect(x, y, w, h);
  },

  offen(g, x, y, z, sp, ze) {
    const n = sp * 17 + ze * 41;
    g.fillStyle = `hsl(41, ${46 + streu(n) * 8}%, ${81 + streu(n + 1) * 4}%)`;
    g.fillRect(x, y, z, z);
    g.strokeStyle = 'rgba(110,78,36,.28)';
    g.lineWidth = 1;
    g.strokeRect(x + 0.5, y + 0.5, z - 1, z - 1);
  },

  zu(g, x, y, z, sp, ze) {
    const a = Math.max(1, z * 0.025);
    const v = g.createLinearGradient(x, y, x, y + z);
    v.addColorStop(0, '#33688a'); v.addColorStop(1, '#17394f');
    kasten(g, x + a, y + a, z - 2 * a, z - 2 * a, z * 0.08);
    g.fillStyle = v; g.fill();
    g.strokeStyle = 'rgba(226,196,120,.55)'; g.lineWidth = 1; g.stroke();
    // kleine Welle
    g.strokeStyle = 'rgba(190,222,236,.28)'; g.lineWidth = Math.max(1, z * 0.03); g.lineCap = 'round';
    const wx = x + z * (0.24 + streu(sp * 5 + ze * 23) * 0.16), wy = y + z * (0.42 + streu(sp * 9 + ze * 3) * 0.26);
    g.beginPath(); g.moveTo(wx, wy);
    g.quadraticCurveTo(wx + z * 0.09, wy - z * 0.1, wx + z * 0.18, wy);
    g.quadraticCurveTo(wx + z * 0.27, wy - z * 0.1, wx + z * 0.36, wy); g.stroke();
  },

  zahl(g, n, x, y, z) {
    const farbe = ['#1d4f86', '#2c6430', '#a3202c', '#4b2a7a', '#8a4300', '#0d6468', '#2a2118', '#5d5145'][n - 1];
    schreibe(g, n, x, y, z, farbe, 'Georgia, "Times New Roman", serif', 700);
  },

  // Fahne = Boje mit goldenem Wimpel
  fahne(g, x, y, z) {
    const mx = x + z * 0.44;
    g.strokeStyle = '#f0d58a'; g.lineWidth = z * 0.045; g.lineCap = 'round';
    g.beginPath(); g.moveTo(mx, y + z * 0.66); g.lineTo(mx, y + z * 0.16); g.stroke();
    g.fillStyle = '#d13b3b';
    g.beginPath(); g.moveTo(mx, y + z * 0.16); g.lineTo(x + z * 0.78, y + z * 0.3); g.lineTo(mx, y + z * 0.45); g.closePath(); g.fill();
    g.strokeStyle = '#f0d58a'; g.lineWidth = Math.max(1, z * 0.02); g.stroke();
    g.fillStyle = messing(g, mx, y + z * 0.72, z * 0.2);
    g.beginPath(); g.ellipse(mx, y + z * 0.72, z * 0.2, z * 0.11, 0, 0, TAU); g.fill();
  },

  mine(g, x, y, z) {
    const mx = x + z * 0.5, my = y + z * 0.5, r = z * 0.24;
    g.strokeStyle = '#5a3d10'; g.lineWidth = z * 0.07; g.lineCap = 'round';
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU;
      g.beginPath(); g.moveTo(mx + Math.cos(a) * r, my + Math.sin(a) * r);
      g.lineTo(mx + Math.cos(a) * r * 1.45, my + Math.sin(a) * r * 1.45); g.stroke();
    }
    g.fillStyle = messing(g, mx, my, r); kreis(g, mx, my, r); g.fill();
    g.strokeStyle = '#4a310c'; g.lineWidth = Math.max(1, z * 0.025); g.stroke();
    g.beginPath(); g.ellipse(mx, my, r, r * 0.3, 0, 0, Math.PI); g.stroke();
  },

  // Gewonnen: Die Minen sind geborgen – ein goldener Stern auf der Karte
  blume(g, x, y, z) {
    const mx = x + z * 0.5, my = y + z * 0.5;
    g.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU - Math.PI / 2, r = z * (k % 2 ? 0.12 : k % 4 ? 0.24 : 0.38);
      g.lineTo(mx + Math.cos(a) * r, my + Math.sin(a) * r);
    }
    g.closePath();
    g.fillStyle = messing(g, mx, my, z * 0.38); g.fill();
    g.strokeStyle = '#6b4a14'; g.lineWidth = 1; g.stroke();
  },
};

// ============================================================
//  DOS – graues Fenster, 16 Farben, Pixelbilder
// ============================================================
const PIXEL = {
  mine: [
    '......#......',
    '......#......',
    '..#.#####.#..',
    '...#######...',
    '..##WW#####..',
    '..##WW#####..',
    '#############',
    '..#########..',
    '..#########..',
    '...#######...',
    '..#.#####.#..',
    '......#......',
    '......#......',
  ],
  fahne: [
    '.............',
    '......RR.....',
    '....RRRR.....',
    '..RRRRRR.....',
    '....RRRR.....',
    '......RR.....',
    '.......#.....',
    '.......#.....',
    '.......#.....',
    '.....####....',
    '...########..',
    '...########..',
    '.............',
  ],
  blume: [
    '.............',
    '.............',
    '..........GG.',
    '.........GGG.',
    '........GGG..',
    '.GG....GGG...',
    '.GGG..GGG....',
    '..GGGGGG.....',
    '...GGGG......',
    '....GG.......',
    '.............',
    '.............',
    '.............',
  ],
};
const PIXELFARBE = { '#': '#000', W: '#fff', R: '#f00', G: '#008000' };

function pixelbild(g, name, x, y, z) {
  const bild = PIXEL[name], n = bild.length;
  const rand = z * 0.14, p = (z - 2 * rand) / n;
  bild.forEach((zeile, r) => [...zeile].forEach((c, k) => {
    if (c === '.') return;
    g.fillStyle = PIXELFARBE[c];
    const x0 = Math.round(x + rand + k * p), y0 = Math.round(y + rand + r * p);
    g.fillRect(x0, y0, Math.round(x + rand + (k + 1) * p) - x0, Math.round(y + rand + (r + 1) * p) - y0);
  }));
}

// Kante wie bei alten Fenstern: hell oben links, dunkel unten rechts
function kante(g, x, y, w, h, d, hell, dunkel) {
  g.fillStyle = hell;
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - d, y + d); g.lineTo(x + d, y + d); g.lineTo(x + d, y + h - d); g.lineTo(x, y + h); g.fill();
  g.fillStyle = dunkel;
  g.beginPath(); g.moveTo(x + w, y + h); g.lineTo(x + w, y); g.lineTo(x + w - d, y + d); g.lineTo(x + w - d, y + h - d); g.lineTo(x + d, y + h - d); g.lineTo(x, y + h); g.fill();
}

const dos = {
  konfetti: ['#ff5555', '#55ff55', '#5555ff', '#ffff55', '#ff55ff', '#55ffff'],
  knall: '#ffff55',

  hintergrund(g, w, h) {
    g.fillStyle = '#0000aa';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1a1ac4';
    for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 4; x < w; x += 8) g.fillRect(x, y, 3, 3);
  },

  rahmen(g, x, y, w, h, z) {
    const r = Math.round(Math.max(9, z * 0.2));
    g.fillStyle = 'rgba(0,0,0,.6)';
    g.fillRect(x - r + 10, y - r + 10, w + 2 * r, h + 2 * r);
    g.fillStyle = '#c0c0c0';
    g.fillRect(x - r, y - r, w + 2 * r, h + 2 * r);
    kante(g, x - r, y - r, w + 2 * r, h + 2 * r, 3, '#fff', '#808080');
    kante(g, x - 3, y - 3, w + 6, h + 6, 3, '#808080', '#fff');
  },

  offen(g, x, y, z) {
    g.fillStyle = '#c0c0c0';
    g.fillRect(x, y, z, z);
    g.fillStyle = '#8a8a8a';
    g.fillRect(x, y, z, 1);
    g.fillRect(x, y, 1, z);
  },

  zu(g, x, y, z) {
    g.fillStyle = '#c0c0c0';
    g.fillRect(x, y, z, z);
    kante(g, x, y, z, z, Math.max(3, Math.round(z * 0.09)), '#fff', '#808080');
  },

  zahl(g, n, x, y, z) {
    const farbe = ['#0000ff', '#007000', '#e00000', '#000080', '#800000', '#006b6b', '#000', '#5a5a5a'][n - 1];
    schreibe(g, n, x, y, z * 1.12, farbe, '"Courier New", Courier, monospace', 900);
  },

  fahne: (g, x, y, z) => pixelbild(g, 'fahne', x, y, z),
  mine: (g, x, y, z) => pixelbild(g, 'mine', x, y, z),
  blume: (g, x, y, z) => pixelbild(g, 'blume', x, y, z),
};

export const OPTIKEN = { comic, edel, dos };

// ============================================================
//  DAS GANZE FELD
//  sicht: { x, y, z, spalten, zeilen, index(sp, ze) }
//  anim:  { auf: Map(i → Startzeit), fahne: Map, knall: Map } – kurze Bewegungen
// ============================================================
const AUF_DAUER = 0.2;
const fertig = (map, i, jetzt, dauer) => (map.has(i) ? Math.min(1, Math.max(0, (jetzt - map.get(i)) / dauer)) : 1);

export function zeichneFeld(g, optik, s, { sicht, anim, jetzt, tipp, zeiger, gedrueckt }) {
  const o = OPTIKEN[optik];
  const { z, spalten, zeilen } = sicht;
  o.rahmen(g, sicht.x, sicht.y, spalten * z, zeilen * z, z);
  const zeigeMinen = s.ende === 'verloren';
  const geschafft = s.ende === 'gewonnen';

  for (let ze = 0; ze < zeilen; ze++) {
    for (let sp = 0; sp < spalten; sp++) {
      const i = sicht.index(sp, ze);
      const x = sicht.x + sp * z, y = sicht.y + ze * z;
      const mineDa = s.mine?.[i];
      const zuegig = s.offen[i] ? fertig(anim.auf, i, jetzt, AUF_DAUER) : 0;
      const frei = s.offen[i] || s.knall[i] || (mineDa && (geschafft || (zeigeMinen && !s.fahne[i])));

      if (frei) {
        o.offen(g, x, y, z, sp, ze);
        if (s.knall[i]) {
          g.fillStyle = optik === 'dos' ? '#f00' : 'rgba(235,70,50,.55)';
          g.fillRect(x + 1, y + 1, z - 1, z - 1);
        }
        if (mineDa) {
          if (geschafft && !s.knall[i]) o.blume(g, x, y, z, i);
          else o.mine(g, x, y, z);
        } else if (s.zahl[i] && zuegig > 0) o.zahl(g, s.zahl[i], x, y, z);
        // Deckel verschwindet: schrumpft weg
        if (s.offen[i] && zuegig < 1) {
          const f = 1 - zuegig;
          g.save();
          g.globalAlpha = Math.min(1, f * 1.6);
          g.translate(x + z / 2, y + z / 2);
          g.scale(0.6 + 0.4 * f, 0.6 + 0.4 * f);
          o.zu(g, -z / 2, -z / 2, z, sp, ze);
          g.restore();
        }
      } else {
        if (gedrueckt === i) o.offen(g, x, y, z, sp, ze);
        else o.zu(g, x, y, z, sp, ze);
        if (s.fahne[i]) {
          const f = fertig(anim.fahne, i, jetzt, 0.18);
          o.fahne(g, x, y - (1 - f) * z * 0.5, z);
          if (zeigeMinen && !mineDa) { // falsche Fahne durchstreichen
            g.strokeStyle = optik === 'dos' ? '#000' : '#fff'; g.lineWidth = z * 0.09; g.lineCap = 'round';
            g.beginPath(); g.moveTo(x + z * 0.2, y + z * 0.2); g.lineTo(x + z * 0.8, y + z * 0.8);
            g.moveTo(x + z * 0.8, y + z * 0.2); g.lineTo(x + z * 0.2, y + z * 0.8); g.stroke();
          }
        }
      }
    }
  }

  const markiere = (i, farbe, dick, fuellung) => {
    const { sp, ze } = sicht.ort(i);
    const x = sicht.x + sp * z, y = sicht.y + ze * z;
    if (fuellung) { g.fillStyle = fuellung; g.fillRect(x, y, z, z); }
    g.strokeStyle = '#fff'; g.lineWidth = dick + 3;
    g.strokeRect(x + dick, y + dick, z - 2 * dick, z - 2 * dick);
    g.strokeStyle = farbe; g.lineWidth = dick;
    g.strokeRect(x + dick, y + dick, z - 2 * dick, z - 2 * dick);
  };
  if (tipp) {
    const d = Math.max(3, z * 0.07);
    tipp.zahlen.forEach((i) => markiere(i, '#e0a100', d));
    tipp.sicher.forEach((i) => markiere(i, '#1f9e3a', d, 'rgba(60,220,90,.4)'));
    [...tipp.minen, ...tipp.falsch].forEach((i) => markiere(i, '#d4142a', d, 'rgba(255,50,70,.4)'));
  }
  if (zeiger != null) markiere(zeiger, optik === 'dos' ? '#aa00aa' : '#0a6cff', Math.max(3, z * 0.08));
}

/** Teilchen: Erde beim Knall, Konfetti beim Sieg. */
export function neueTeilchen(optik, art, x, y, z, w = 0) {
  const o = OPTIKEN[optik], liste = [];
  const anzahl = art === 'sieg' ? 90 : 22;
  for (let k = 0; k < anzahl; k++) {
    const a = Math.random() * TAU, v = z * (2 + Math.random() * 5);
    liste.push(art === 'sieg'
      ? { x: x + Math.random() * w, y: y - Math.random() * 200, vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 160, g: 60, r: 4 + Math.random() * 4, farbe: o.konfetti[k % o.konfetti.length], rest: 2.8 }
      : { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - z * 2, g: z * 14, r: z * (0.05 + Math.random() * 0.08), farbe: k % 3 ? o.knall : '#3a3a3a', rest: 0.7 });
  }
  return liste;
}

export function bewegeTeilchen(liste, dt) {
  for (const t of liste) {
    t.vy += t.g * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.rest -= dt;
  }
  return liste.filter((t) => t.rest > 0);
}

export function zeichneTeilchen(g, liste) {
  for (const t of liste) {
    g.globalAlpha = Math.min(1, t.rest * 2.5);
    g.fillStyle = t.farbe;
    g.fillRect(t.x - t.r, t.y - t.r, t.r * 2, t.r * 2);
  }
  g.globalAlpha = 1;
}
