// ============================================================
//  JUMP & RUN – die Welt: Karte lesen, Zusammenstöße, Kacheln
//  und Hintergrund zeichnen.
// ============================================================

import { UMRISS, fuelle, kreis, ellipse, rundesRechteck, glied } from './zeichnen.js';

export const T = 48;                 // Größe eines Feldes

export const DISTEL_INFO = {
  name: 'Dornendistel',
  faehigkeit: 'Steht still am Boden und hat spitze rote Dornen.',
  angriff: 'Wer hineinläuft oder darauf springt, wird gestochen.',
  schwachstelle: 'Nicht zu besiegen – drüberspringen!',
};
const FEST = new Set(['#', 'X', '=', '%', '?', '!', 'U', '&', '$', 's', 'W', '~', 'J', ':']);
// ; = Schlüssel, : = verschlossene Tür (öffnet mit einem Schlüssel), { } = Feuerstatue (spuckt nach links/rechts)
// ~ = Bröckelplatte (bricht kurz nach dem Betreten weg, kommt wieder), J = Buckelstein (Rollfelsen springen daran hoch)
// @ = Wolke (von unten durchspringbar), * = Hauchwolke (löst sich auf, kommt wieder), | = Luftstrom (trägt nach oben)
// I = Wirbelwind, V = Felsquelle, 0 = Windmühle (Flügel tragen Plattformen im Kreis), < = Pendel-Wolke (fährt hin und her) (oben am Hang: lässt immer wieder Rollfelsen los)
// & und $ = versteckte Kiste in der Decke (sieht aus wie Fels)
// s = Sandblock (Schwert, Pfeil oder Kopfstoß zerbröseln ihn), W = Sandburg-Mauer
// L = eingerolltes Seil (Pfeil drauf: es fällt herunter, mit Hoch klettern), B = Zielscheibe (lässt das nächste Seil fallen)
const GEGNER_ZEICHEN = {
  k: 'kaefer', r: 'frosch', i: 'biene', e: 'eichhorn', y: 'igel', R: 'ritter',
  S: 'schnecke', p: 'pilzling', c: 'kraehe', v: 'fledermaus', M: 'maulwurf', O: 'eule', j: 'sandhuepfer', K: 'kokoskrabbe', Q: 'krabbe', F: 'fisch', z: 'kugelfisch', a: 'flitzfisch', N: 'krake', E: 'golem', I: 'wirbel', 8: 'grolli', 9: 'zauberer',
};
const DEKO_ZEICHEN = { f: 'blumen', b: 'busch', g: 'gras', t: 'baum', T: 'tanne', h: 'pilze', w: 'farn', D: 'pilzhaus',
  l: 'palme', C: 'burgturm', m: 'muscheln', A: 'hoehleneingang', G: 'lichtausgang', Y: 'taucherglocke' };
const FEDER_ZEICHEN = { u: 'pusteblume', n: 'sprungpilz' };

export const HELFER_INFO = {
  pusteblume: {
    name: 'Riesen-Pusteblume',
    faehigkeit: 'Spring drauf: Sie schießt dich hoch in die Luft.',
    angriff: 'Keiner – sie hilft dir!',
    schwachstelle: 'Sprungtaste gedrückt halten: Du fliegst besonders hoch und gleitest ganz langsam und weit – die Schirmchen tragen dich, bis du landest. Sie wächst nach 10 Sekunden nach.',
  },
  seil: {
    name: 'Kletterseil',
    faehigkeit: 'Hängt aufgerollt oben am Haken, festgebunden mit einer roten Schnur. Schlag mit dem Schwert nach oben dagegen (Hoch halten), schieß einen Pfeil hinein oder triff die Zielscheibe – dann reißt die Schnur und das Seil rollt sich ab.',
    angriff: 'Keiner – es hilft dir!',
    schwachstelle: 'Stell dich davor und halte Hoch: Du kletterst hinauf. Runter = wieder hinab, Springen oder zur Seite = loslassen.',
  },
  station: {
    name: 'Ausrüstungs-Ständer',
    faehigkeit: 'Hier liegt immer ein Schwert oder ein einfacher Bogen bereit – genau das, was du an dieser Stelle brauchst.',
    angriff: 'Keiner – er hilft dir!',
    schwachstelle: 'Hast du es schon, ist er nur blass zu sehen. Verlierst du es, kannst du es hier wieder abholen.',
  },
  sandblock: {
    name: 'Sandblock',
    faehigkeit: 'Lockerer Sand versperrt den Weg.',
    angriff: 'Keiner.',
    schwachstelle: 'Mit dem Schwert draufhauen, einen Pfeil hineinschießen oder von unten dagegen springen – schon zerbröselt er.',
  },
  broeckel: {
    name: 'Bröckelplatte',
    faehigkeit: 'Rissige Steinplatte. Kurz nachdem du draufstehst, wackelt sie – und fällt weg! Nach ein paar Sekunden ist sie wieder da.',
    angriff: 'Du fällst in die Tiefe, wenn du trödelst.',
    schwachstelle: 'Schnell weiterlaufen oder gleich weiterspringen!',
  },
  hauchwolke: {
    name: 'Hauchwolke',
    faehigkeit: 'Ganz dünne, gestrichelte Wolke. Stehst du drauf, löst sie sich nach einem Moment in Luft auf – und kommt später wieder.',
    angriff: 'Wer stehen bleibt, fällt hindurch.',
    schwachstelle: 'Nicht trödeln: schnell weiterhüpfen!',
  },
  strom: {
    name: 'Luftstrom',
    faehigkeit: 'Warmer Wind, der nach oben weht – wie ein Fahrstuhl aus Luft.',
    angriff: 'Keiner – er hilft dir!',
    schwachstelle: 'Spring hinein und lass dich hochtragen. Oben links oder rechts hinaus auf die nächste Wolke!',
  },
  schluessel: {
    name: 'Schlüssel',
    faehigkeit: 'Goldener Schlüssel. Du siehst oben links, wie viele du dabei hast.',
    angriff: 'Keiner – er hilft dir!',
    schwachstelle: 'Lauf gegen eine verschlossene Tür (mit Schloss): Sie geht auf. Jeder Schlüssel passt einmal.',
  },
  feuerstatue: {
    name: 'Feuerstatue',
    faehigkeit: 'Steinerner Drachenkopf. Glühen die Augen, spuckt er gleich einen Feuerball.',
    angriff: 'Feuerbälle fliegen geradeaus, bis sie an eine Wand stoßen.',
    schwachstelle: 'Drüberspringen, ducken mit dem Schild – oder mit dem Schwert zurückschlagen!',
  },
  sprungpilz: {
    name: 'Sprungpilz',
    faehigkeit: 'Weicher, federnder Hut – wie ein Trampolin.',
    angriff: 'Keiner – er hilft dir!',
    schwachstelle: 'Sprungtaste beim Aufkommen gedrückt halten: Dann geht es noch höher!',
  },
};

/** Macht aus der Text-Karte eine Spielwelt. */
/** Bretter und Wolken: Man steht darauf, springt aber von unten hindurch. */
export const istEinweg = (c) => c === '-' || c === '@' || c === '*';

export function ladeLevel(def) {
  const zeilen = def.karte;
  const hoehe = zeilen.length;
  const breite = Math.max(...zeilen.map((z) => z.length));
  const karte = zeilen.map((z) => z.padEnd(breite, ' ').split(''));
  const w = {
    def, karte, breite, hoehe,
    pxBreite: breite * T, pxHoehe: hoehe * T,
    start: { x: 2 * T, y: (hoehe - 3) * T },
    gegner: [], muenzen: [], herzen: [], deko: [], federn: [], kisten: new Map(), seile: [], scheiben: [],
    ziel: null, arena: null, boss: null, muenzenGesamt: 0, quellen: [], broeckel: new Map(), stroeme: [], muehlen: [], schluessel: [], statuen: [], stationen: [],
    stoss: new Map(),             // Kisten, die gerade angestoßen wurden
  };
  let arenaVon = null;
  for (let y = 0; y < hoehe; y++) {
    for (let x = 0; x < breite; x++) {
      const c = karte[y][x];
      const leer = () => { karte[y][x] = ' '; };
      if (c === 'P') { w.start = { x: x * T + T / 2, y: (y + 1) * T }; leer(); }
      else if (c === '|') {
        let fy = y - 1;
        while (fy > 0 && !istFest(karte[fy - 1][x]) && !istEinweg(karte[fy - 1][x])) fy--;
        // Endet er unter einer Wolke, reicht er ein Stück darüber hinaus – so landet man oben auf der Wolke.
        const oben = fy > 0 && istEinweg(karte[fy - 1][x]) ? (fy - 1) * T - 14 : fy * T;
        w.stroeme.push({ x: x * T + T / 2, oben, unten: (y + 1) * T }); leer();
      }
      else if (c === '1' || c === '2') {
        // Ausrüstungs-Ständer: gibt nur Schwert (Rüstung) bzw. einfachen Bogen, wenn man ihn gerade nicht hat – kommt immer wieder
        w.stationen.push({ art: c === '1' ? 'ruestung' : 'bogen', x: x * T + T / 2, y: (y + 1) * T, neu: 0 }); leer();
      }
      else if (c === ';') { w.schluessel.push({ x: x * T + T / 2, y: y * T + T / 2, weg: false }); leer(); }
      else if (c === '{' || c === '}') { w.statuen.push({ x: x * T + T / 2, y: (y + 1) * T, blick: c === '{' ? -1 : 1, uhr: 1 + (x % 4) * 0.5 }); leer(); }
      else if (c === '0') {
        // Drehrichtung wechselt von Mühle zu Mühle, Tempo etwas unterschiedlich
        const nr = w.muehlen.length;
        w.muehlen.push({ art: 'muehle', x: x * T + T / 2, y: y * T + T / 2, r: 3.3 * T, tempo: (nr % 2 ? -1 : 1) * (0.55 + (nr % 3) * 0.12), boden: 0 });
        leer();
      }
      else if (c === '<') { w.muehlen.push({ art: 'pendel', x: x * T + T / 2, y: y * T + T / 2, weite: 3.5 * T, tempo: 0.9 + (x % 3) * 0.15 }); leer(); }
      else if (c === 'V') { w.quellen.push({ x: x * T + T / 2, y: (y + 1) * T, uhr: 0.6 + (x % 5) * 0.4 }); leer(); }
      else if (c === 'L') { w.seile.push({ x: x * T + T / 2, oben: (y + 1) * T, unten: 0, offen: false, laenge: 0 }); leer(); }
      else if (c === 'B') { w.scheiben.push({ x: x * T + T / 2, y: y * T + T / 2, getroffen: false }); leer(); }
      else if (c === 'H') { w.herzen.push({ x: x * T + T / 2, y: y * T + T / 2, weg: false }); leer(); }
      else if (c === 'o') { w.muenzen.push({ x: x * T + T / 2, y: y * T + T / 2, weg: false }); leer(); }
      else if (c === 'Z') { w.ziel = { x: x * T + T / 2, y: (y + 1) * T }; leer(); }
      else if (c === '[') { arenaVon = x; leer(); }
      else if (c === ']') { w.arena = { von: (arenaVon ?? x - 20) * T, bis: (x + 1) * T, fx: x, fy: y }; leer(); }
      else if (GEGNER_ZEICHEN[c]) {
        const g = { art: GEGNER_ZEICHEN[c], x: x * T + T / 2, y: (y + 1) * T };
        if (c === 'M' || c === 'O' || c === 'Q' || c === 'N' || c === 'E' || c === '8' || c === '9') w.boss = g; else w.gegner.push(g);
        leer();
      } else if (FEDER_ZEICHEN[c]) { w.federn.push({ art: FEDER_ZEICHEN[c], x: x * T + T / 2, y: (y + 1) * T, druck: 0, weg: 0 }); leer(); }
      else if (DEKO_ZEICHEN[c]) { w.deko.push({ art: DEKO_ZEICHEN[c], x: x * T + T / 2, y: (y + 1) * T, saat: x * 7.3 }); leer(); }
      else if (c === '&' || c === '$') { w.kisten.set(`${x},${y}`, c === '&' ? 'herz' : 'muenzregen'); if (c === '$') w.muenzenGesamt += 5; }
      else if (c === '?' || c === '!') {
        w.kisten.set(`${x},${y}`, c === '!' ? 'ausruestung' : 'muenze');
        if (c === '?') w.muenzenGesamt++;
      }
    }
  }
  w.muenzenGesamt += w.muenzen.length;
  // Burg von innen: Hinter Dingen, die in der Halle stehen (Gegner, Bretter, Münzen …), geht die Innenwand weiter
  const innen = (c) => c === 'd' || c === 'q';
  w.innen = new Set();
  for (let y = 0; y < hoehe; y++) {
    for (let x = 1; x < breite - 1; x++) {
      const c = karte[y][x];
      if (innen(c) || istFest(c)) continue;
      let l = x - 1; while (l >= 0 && !innen(karte[y][l]) && !istFest(karte[y][l]) && x - l < 6) l--;
      let r = x + 1; while (r < breite && !innen(karte[y][r]) && !istFest(karte[y][r]) && r - x < 6) r++;
      if (l >= 0 && r < breite && innen(karte[y][l]) && innen(karte[y][r])) w.innen.add(`${x},${y}`);
    }
  }
  // Seile hängen bis zum Boden; jede Zielscheibe gehört zum nächsten Seil
  for (const s of w.seile) {
    let fy = Math.floor(s.oben / T);
    while (fy < hoehe && !istFest(feld(w, Math.floor(s.x / T), fy))) fy++;
    s.unten = fy * T;
  }
  for (const z of w.scheiben) {
    let best = null, d = Infinity;
    for (const s of w.seile) { const e = Math.hypot(s.x - z.x, s.oben - z.y); if (e < d) { d = e; best = s; } }
    z.seil = best;
  }
  return w;
}

export function feld(w, fx, fy) {
  if (fy < 0 || fy >= w.hoehe || fx < 0 || fx >= w.breite) return ' ';
  return w.karte[fy][fx];
}

export const istFest = (c) => FEST.has(c);

/**
 * Bewegt ein Objekt (x, y, w, h = Kasten) und stoppt an festen Feldern.
 * Gibt zurück, ob es auf dem Boden steht, gegen eine Wand oder Decke stieß.
 */
export function bewege(o, welt, dx, dy, { einweg = true } = {}) {
  const r = { boden: false, wand: 0, decke: null };
  // --- waagerecht ---
  o.x += dx;
  if (o.x < 0) { o.x = 0; r.wand = -1; }
  const oben = Math.floor(o.y / T);
  const unten = Math.floor((o.y + o.h - 0.01) / T);
  if (dx > 0) {
    const fx = Math.floor((o.x + o.w - 0.01) / T);
    for (let fy = oben; fy <= unten; fy++) if (istFest(feld(welt, fx, fy))) { o.x = fx * T - o.w; r.wand = 1; break; }
  } else if (dx < 0) {
    const fx = Math.floor(o.x / T);
    for (let fy = oben; fy <= unten; fy++) if (istFest(feld(welt, fx, fy))) { o.x = (fx + 1) * T; r.wand = -1; break; }
  }
  // --- senkrecht ---
  const untenVorher = o.y + o.h;
  o.y += dy;
  const links = Math.floor((o.x + 1) / T);
  const rechts = Math.floor((o.x + o.w - 1) / T);
  if (dy > 0) {
    const fy = Math.floor((o.y + o.h) / T);
    for (let fx = links; fx <= rechts; fx++) {
      const c = feld(welt, fx, fy);
      if (istFest(c) || (einweg && istEinweg(c) && untenVorher <= fy * T + 0.5)) {
        o.y = fy * T - o.h; r.boden = true; break;
      }
    }
  } else if (dy < 0) {
    const fy = Math.floor(o.y / T);
    let besteDist = Infinity;
    const mitte = o.x + o.w / 2;
    for (let fx = links; fx <= rechts; fx++) {
      if (istFest(feld(welt, fx, fy))) {
        const d = Math.abs((fx + 0.5) * T - mitte);
        if (d < besteDist) { besteDist = d; r.decke = { fx, fy }; }
      }
    }
    if (r.decke) o.y = (fy + 1) * T;
  }
  return r;
}

/** Steht ein Gegner an einer Kante? (für Gegner, die nicht herunterfallen) */
export function kanteVoraus(o, welt, richtung) {
  const fx = Math.floor((richtung > 0 ? o.x + o.w + 2 : o.x - 2) / T);
  const fy = Math.floor((o.y + o.h + 2) / T);
  const c = feld(welt, fx, fy);
  return !(istFest(c) || istEinweg(c));
}

export function stichtDistel(o, welt) {
  const links = Math.floor((o.x + 6) / T), rechts = Math.floor((o.x + o.w - 6) / T);
  const fy = Math.floor((o.y + o.h - 4) / T);
  for (let fx = links; fx <= rechts; fx++) {
    if (feld(welt, fx, fy) === '^' && o.y + o.h > fy * T + T * 0.45) return true;
  }
  return false;
}

// ============================================================
//  KACHELN – werden einmal pro Bildschirmgröße vorgezeichnet
// ============================================================

const RAND = 10;                 // Platz für Grasbüschel über dem Feld
let cache = new Map();
let cacheSkala = 0;

function kachelBild(schluessel, skala, maler) {
  if (cacheSkala !== skala) { cache = new Map(); cacheSkala = skala; }
  let bild = cache.get(schluessel);
  if (!bild) {
    bild = document.createElement('canvas');
    bild.width = Math.ceil((T + RAND * 2) * skala);
    bild.height = Math.ceil((T + RAND * 2) * skala);
    const c = bild.getContext('2d');
    c.scale(skala, skala);
    c.translate(RAND, RAND);
    maler(c);
    cache.set(schluessel, bild);
  }
  return bild;
}

const BODEN_FARBEN = {
  wiese: { erde: '#b4733f', dunkel: '#9c5f31', hell: '#c98a52', gras: '#5cc64a', grasHell: '#8be06a' },
  wald: { erde: '#7d5536', dunkel: '#5f3f27', hell: '#94694a', gras: '#3e9a52', grasHell: '#6cc46e' },
  hoehle: { erde: '#6b5848', dunkel: '#54443a', hell: '#86705e', gras: '#8e8a9c', grasHell: '#b4b0c2' },
  strand: { erde: '#e3b66a', dunkel: '#cf9d52', hell: '#f1cf8d', gras: '#f6dc9b', grasHell: '#fff0c4' },
  schloss: { erde: '#9a8fb0', dunkel: '#7f7596', hell: '#b6acc9', gras: '#c9c0db', grasHell: '#e2dcef' },
  luft: { erde: '#b98a5a', dunkel: '#9e7347', hell: '#d0a273', gras: '#6cd35a', grasHell: '#9ef08a' },
  berg: { erde: '#8c8f9c', dunkel: '#717484', hell: '#a9acb8', gras: '#7cb860', grasHell: '#a8d98a' },
  meer: { erde: '#4f7f8f', dunkel: '#3e6876', hell: '#6a98a6', gras: '#d9c48a', grasHell: '#efe0b0' },
};

function malBoden(c, oben, links, rechts, sorte, thema = 'wiese', unten = false) {
  const F = BODEN_FARBEN[thema] ?? BODEN_FARBEN.wiese;
  // Erde
  const r = 10;
  c.beginPath();
  c.moveTo(links ? r : -1, 0);
  c.lineTo(rechts ? T - r : T + 1, 0);
  if (rechts) c.quadraticCurveTo(T, 0, T, r);
  c.lineTo(rechts ? T : T + 1, T + 1);
  c.lineTo(links ? 0 : -1, T + 1);
  c.lineTo(links ? 0 : -1, links ? r : 0);
  if (links) c.quadraticCurveTo(0, 0, r, 0);
  c.closePath();
  c.fillStyle = F.erde;
  c.fill();
  // Steinchen und dunklere Schichten
  c.fillStyle = F.dunkel;
  const s = sorte * 13;
  c.beginPath(); c.ellipse(12 + (s % 11), 30, 6, 3.5, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(34 - (s % 7), 16 + (s % 5), 4, 2.6, 0, 0, 7); c.fill();
  c.fillStyle = F.hell;
  c.beginPath(); c.ellipse(30 + (s % 5), 38, 5, 2.8, 0, 0, 7); c.fill();
  // Umriss an offenen Seiten
  c.strokeStyle = UMRISS; c.lineWidth = 3; c.lineCap = 'round';
  if (links) { c.beginPath(); c.moveTo(0, oben ? 8 : 0); c.lineTo(0, T + 1); c.stroke(); }
  if (rechts) { c.beginPath(); c.moveTo(T, oben ? 8 : 0); c.lineTo(T, T + 1); c.stroke(); }
  if (unten) {
    // offene Unterseite (Höhlendecke): Kante und kleine Tropfsteine
    c.strokeStyle = UMRISS; c.lineWidth = 3;
    c.beginPath(); c.moveTo(links ? 0 : -1, T); c.lineTo(rechts ? T : T + 1, T); c.stroke();
    if (thema === 'hoehle') {
      c.beginPath(); c.moveTo(10 + sorte * 14, T - 1); c.lineTo(15 + sorte * 14, T + 9); c.lineTo(20 + sorte * 14, T - 1); c.closePath();
      c.fillStyle = F.erde; c.fill(); c.lineWidth = 2.5; c.stroke();
    }
  }
  if (oben) {
    // Grasdecke mit Wellenkante
    c.beginPath();
    c.moveTo(links ? -3 : -1, -2);
    c.lineTo(rechts ? T + 3 : T + 1, -2);
    c.lineTo(rechts ? T + 3 : T + 1, 12);
    const zacken = 4;
    for (let i = zacken; i >= 0; i--) {
      const x = (i / zacken) * T;
      c.quadraticCurveTo(x + T / zacken / 2, 19 + ((i + sorte) % 2) * 3, x, 12);
    }
    if (links) c.lineTo(-3, 12);
    c.closePath();
    c.fillStyle = F.gras;
    c.fill();
    c.lineWidth = 3; c.strokeStyle = UMRISS; c.stroke();
    // heller Streifen oben
    c.fillStyle = F.grasHell;
    c.fillRect(links ? 2 : 0, 1, T - (links ? 2 : 0) - (rechts ? 2 : 0), 4);
    // Grashalme (am Strand: kleine Muscheln statt Gras)
    if (thema === 'schloss') return;            // Schloss: glatte Steinkante, kein Gras
    if (thema === 'strand' || thema === 'meer') {
      c.fillStyle = sorte ? '#ff9e8a' : '#fff';
      c.beginPath(); c.ellipse(14 + sorte * 18, 8, 4, 3, 0.3, 0, 7); c.fill();
      c.lineWidth = 1.5; c.strokeStyle = UMRISS; c.stroke();
      return;
    }
    c.strokeStyle = UMRISS; c.lineWidth = 2.5;
    c.fillStyle = F.gras;
    for (const hx of [10 + sorte * 4, 30 - sorte * 3]) {
      c.beginPath(); c.moveTo(hx - 4, -1); c.lineTo(hx - 1, -9); c.lineTo(hx + 1, -2); c.lineTo(hx + 4, -7); c.lineTo(hx + 6, -1);
      c.fill(); c.stroke();
    }
  }
}

function malKiste(c, art) {
  rundesRechteck(c, 1.5, 1.5, T - 3, T - 3, 7);
  if (art === 'U') {
    fuelle(c, '#b07a4a');
    c.fillStyle = '#8f5d34';
    for (const [x, y] of [[8, 8], [T - 8, 8], [8, T - 8], [T - 8, T - 8]]) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); }
    return;
  }
  fuelle(c, '#ffb627');
  c.fillStyle = '#ffd766';
  rundesRechteck(c, 5, 5, T - 10, 8, 4); c.fill();
  c.fillStyle = '#e08a14';
  rundesRechteck(c, 5, T - 11, T - 10, 6, 3); c.fill();
  c.fillStyle = UMRISS;
  for (const [x, y] of [[7, 7], [T - 7, 7], [7, T - 7], [T - 7, T - 7]]) { c.beginPath(); c.arc(x, y, 2.3, 0, 7); c.fill(); }
  c.font = '700 30px Fredoka, ui-rounded, system-ui, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 5; c.strokeStyle = UMRISS; c.strokeText('?', T / 2, T / 2 + 2);
  c.fillStyle = '#fff'; c.fillText('?', T / 2, T / 2 + 2);
}

function malZiegel(c) {
  rundesRechteck(c, 1.5, 1.5, T - 3, T - 3, 5);
  fuelle(c, '#d9623b');
  c.strokeStyle = '#9e3b22'; c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(4, T / 2); c.lineTo(T - 4, T / 2);
  c.moveTo(T / 2, 4); c.lineTo(T / 2, T / 2);
  c.moveTo(T / 4, T / 2); c.lineTo(T / 4, T - 4);
  c.moveTo(T * 3 / 4, T / 2); c.lineTo(T * 3 / 4, T - 4);
  c.stroke();
  c.fillStyle = '#f08a5e';
  c.fillRect(5, 5, T / 2 - 8, 4); c.fillRect(T / 2 + 3, 5, T / 2 - 8, 4);
}

/** Plattformen einer Mühle/Pendelwolke zur Zeit t (bestimmt nur durch die Zeit → kein Speichern nötig). */
export function muehlenPlatten(m, t) {
  if (m.art === 'pendel') {
    const x = m.x + Math.sin(t * m.tempo) * m.weite;
    return [{ x: x - 60, y: m.y - 8, w: 120, h: 18 }];
  }
  const liste = [];
  for (let i = 0; i < 4; i++) {
    const a = t * m.tempo + (i * Math.PI) / 2;
    liste.push({ x: m.x + Math.cos(a) * m.r - 44, y: m.y + Math.sin(a) * m.r - 8, w: 88, h: 18, a });
  }
  return liste;
}

/** Windmühle: Turm, vier Flügel, an jedem Flügel eine Holzplattform (bleibt waagerecht). */
export function zeichneMuehle(ctx, m, t, welt) {
  if (m.art === 'pendel') {
    const [p] = muehlenPlatten(m, t);
    ctx.save(); ctx.translate(p.x + 60, p.y + 6);
    // Bauschige Wolke ohne Rand: unten leicht bläulich, oben weiße Bäusche
    ctx.fillStyle = '#dfeaf7';
    ctx.beginPath(); ctx.ellipse(0, 3, 60, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -1, 58, 11, 0, 0, 7); ctx.fill();
    for (const [dx, r] of [[-34, 14], [-10, 19], [16, 17], [38, 12]]) { ctx.beginPath(); ctx.arc(dx, -5, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    return;
  }
  if (!m.boden) { let fy = Math.floor(m.y / T); while (fy < welt.hoehe && !istFest(feld(welt, Math.floor(m.x / T), fy))) fy++; m.boden = fy * T; }
  // Turm
  ctx.beginPath(); ctx.moveTo(m.x - 30, m.y - 10); ctx.lineTo(m.x + 30, m.y - 10); ctx.lineTo(m.x + 52, m.boden + 4); ctx.lineTo(m.x - 52, m.boden + 4); ctx.closePath();
  fuelle(ctx, '#f2e3c6');
  ctx.fillStyle = '#c9b48c'; for (let y = m.y + 30; y < m.boden; y += 34) ctx.fillRect(m.x - 30 - (y - m.y) * 0.2, y, 60 + (y - m.y) * 0.4, 4);
  rundesRechteck(ctx, m.x - 14, m.boden - 46, 28, 46, 12); fuelle(ctx, '#8a5a35');
  ctx.beginPath(); ctx.moveTo(m.x - 40, m.y - 8); ctx.lineTo(m.x, m.y - 50); ctx.lineTo(m.x + 40, m.y - 8); ctx.closePath(); fuelle(ctx, '#c4553f');
  // Flügel
  for (const p of muehlenPlatten(m, t)) {
    const ex = m.x + Math.cos(p.a) * m.r, ey = m.y + Math.sin(p.a) * m.r;
    ctx.strokeStyle = UMRISS; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = '#8a5a35'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(ex, ey); ctx.stroke();
    // Segeltuch
    const nx = -Math.sin(p.a) * 22, ny = Math.cos(p.a) * 22;
    ctx.beginPath(); ctx.moveTo(m.x + Math.cos(p.a) * 30, m.y + Math.sin(p.a) * 30);
    ctx.lineTo(m.x + Math.cos(p.a) * (m.r - 30), m.y + Math.sin(p.a) * (m.r - 30));
    ctx.lineTo(m.x + Math.cos(p.a) * (m.r - 30) + nx, m.y + Math.sin(p.a) * (m.r - 30) + ny);
    ctx.lineTo(m.x + Math.cos(p.a) * 30 + nx, m.y + Math.sin(p.a) * 30 + ny); ctx.closePath();
    ctx.fillStyle = 'rgba(255,250,235,.9)'; ctx.fill(); ctx.strokeStyle = UMRISS; ctx.lineWidth = 2; ctx.stroke();
    // Plattform (hängt an der Flügelspitze)
    rundesRechteck(ctx, p.x, p.y, p.w, 14, 5); fuelle(ctx, '#c98a4b');
    ctx.fillStyle = '#e0a868'; ctx.fillRect(p.x + 4, p.y + 3, p.w - 8, 3);
  }
  kreis(ctx, m.x, m.y, 10, '#6b4220');
}

/** Felsquelle: Geröllhaufen mit dunklem Spalt, aus dem Felsen rollen. */
export function zeichneQuelle(ctx, q, zeit) {
  ctx.save(); ctx.translate(q.x, q.y);
  ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-34, -70, 0, -78); ctx.quadraticCurveTo(34, -70, 40, 0); ctx.closePath();
  fuelle(ctx, '#717484');
  ctx.beginPath(); ctx.ellipse(-4, -30, 20, 26, 0, 0, 7); ctx.fillStyle = '#2f3140'; ctx.fill();
  const wackel = q.uhr < 0.5 ? Math.sin(zeit * 50) * 3 : 0;
  ctx.fillStyle = '#8c8f9c'; for (const [x, y, r] of [[-28, -8, 10], [26, -10, 12], [10, -64, 8]]) { ctx.beginPath(); ctx.arc(x + wackel, y, r, 0, 7); ctx.fill(); }
  ctx.restore();
}

/** Verschlossene Holztür mit Eisenbeschlägen; das obere Feld bekommt den Rundbogen, das Schloss sitzt unten. */
function malTuer(c, oben) {
  c.beginPath();
  if (oben) { c.moveTo(4, T + 1); c.lineTo(4, 22); c.quadraticCurveTo(4, 2, T / 2, 2); c.quadraticCurveTo(T - 4, 2, T - 4, 22); c.lineTo(T - 4, T + 1); }
  else { c.moveTo(4, -1); c.lineTo(T - 4, -1); c.lineTo(T - 4, T); c.lineTo(4, T); }
  c.closePath(); fuelle(c, '#8a5a35');
  c.strokeStyle = '#6b4220'; c.lineWidth = 2;
  for (const x of [16, 32]) { c.beginPath(); c.moveTo(x, oben ? 8 : 0); c.lineTo(x, T); c.stroke(); }
  c.fillStyle = '#5b5e6e'; c.fillRect(4, oben ? 26 : 14, T - 8, 5);
  if (!oben) {
    rundesRechteck(c, T / 2 - 9, 24, 18, 18, 4); fuelle(c, '#ffd23f');
    c.fillStyle = UMRISS; c.beginPath(); c.arc(T / 2, 31, 3, 0, 7); c.fill(); c.fillRect(T / 2 - 1.5, 31, 3, 7);
  }
}

/** Schlüssel (goldig, schwebt und glitzert). */
export function zeichneSchluessel(ctx, x, y, zeit) {
  ctx.save(); ctx.translate(x, y + Math.sin(zeit * 3) * 4); ctx.rotate(-0.5);
  ctx.fillStyle = 'rgba(255,230,120,.35)'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = UMRISS; ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(-10, 0, 9, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = UMRISS; ctx.beginPath(); ctx.arc(-10, 0, 3.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.rect(-2, -3, 22, 6); ctx.rect(12, 3, 4, 7); ctx.rect(17, 3, 3, 5); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** Feuerstatue: steinerner Drachenkopf auf einem Sockel. */
export function zeichneStatue(ctx, s, zeit) {
  ctx.save(); ctx.translate(s.x, s.y); ctx.scale(s.blick, 1);
  rundesRechteck(ctx, -20, -40, 40, 40, 6); fuelle(ctx, '#8d84a6');
  ctx.beginPath(); ctx.moveTo(-18, -40); ctx.lineTo(-14, -80); ctx.quadraticCurveTo(10, -88, 26, -66); ctx.lineTo(30, -52); ctx.lineTo(8, -46); ctx.lineTo(-18, -40); ctx.closePath();
  fuelle(ctx, '#a39abb');
  ctx.beginPath(); ctx.moveTo(-10, -80); ctx.lineTo(-18, -96); ctx.lineTo(-2, -84); ctx.closePath(); fuelle(ctx, '#a39abb');
  const gluehen = s.uhr < 0.6 ? 1 - s.uhr / 0.6 : 0;
  kreis(ctx, 8, -68, 5, gluehen > 0 ? `rgba(255,${160 - gluehen * 100},40,1)` : '#5b5470');
  ctx.fillStyle = gluehen > 0 ? `rgba(255,120,40,${0.4 + gluehen * 0.6})` : '#3a3450';
  ctx.beginPath(); ctx.ellipse(26, -54, 5, 6, 0, 0, 7); ctx.fill();
  ctx.restore();
}

/** Bröckelplatte: helle Steinplatte mit Rissen, unten zerklüftet. */
export function malBroeckelAussen(c) { malBroeckel(c); }
function malBroeckel(c) {
  c.beginPath(); c.moveTo(2, 4); c.lineTo(T - 2, 4); c.lineTo(T - 4, 26); c.lineTo(T - 12, 34); c.lineTo(T - 20, 28); c.lineTo(T - 30, 36); c.lineTo(10, 28); c.lineTo(3, 24); c.closePath();
  fuelle(c, '#b9b3a6');
  c.fillStyle = '#d6d0c3'; c.fillRect(6, 8, T - 12, 5);
  c.strokeStyle = '#7d7668'; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(16, 6); c.lineTo(20, 16); c.lineTo(15, 24); c.moveTo(32, 6); c.lineTo(29, 14); c.lineTo(35, 22); c.stroke();
}

/** Buckelstein: runder, fester Felsbuckel. */
function malBuckel(c) {
  c.beginPath(); c.moveTo(1, T + 1); c.quadraticCurveTo(2, 6, T / 2, 5); c.quadraticCurveTo(T - 2, 6, T - 1, T + 1); c.closePath();
  fuelle(c, '#8c8f9c');
  c.fillStyle = '#a9acb8'; c.beginPath(); c.ellipse(17, 18, 8, 5, -0.4, 0, 7); c.fill();
  c.fillStyle = '#717484'; c.beginPath(); c.ellipse(31, 34, 6, 3.5, 0, 0, 7); c.fill();
}

/** Sandblock: krümeliger Sand mit Rissen – zerbröselt bei einem Treffer. */
export function malSandblockAussen(c) { malSandblock(c); }
function malSandblock(c) {
  rundesRechteck(c, 2, 2, T - 4, T - 4, 10);
  fuelle(c, '#e8c27c');
  c.fillStyle = '#f6dca3';
  rundesRechteck(c, 7, 6, T - 20, 8, 4); c.fill();
  c.fillStyle = '#c99a55';
  for (const [x, y, r] of [[12, 30, 2.5], [30, 22, 2], [36, 36, 3], [20, 40, 2], [28, 12, 1.6]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  c.strokeStyle = '#a8793d'; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(T - 10, 8); c.lineTo(T - 18, 18); c.lineTo(T - 14, 26); c.moveTo(8, T - 14); c.lineTo(16, T - 20); c.stroke();
}

/** Sandburg-Mauer: Sandziegel, oben mit Zinnen-Rand. */
function malSandmauer(c, oben, links, rechts) {
  c.fillStyle = '#d9a95c'; c.fillRect(0, 0, T, T);
  c.strokeStyle = '#b5833f'; c.lineWidth = 2.5;
  c.beginPath();
  for (const y of [T / 3, (2 * T) / 3]) { c.moveTo(0, y); c.lineTo(T, y); }
  c.moveTo(T / 2, 0); c.lineTo(T / 2, T / 3); c.moveTo(T / 4, T / 3); c.lineTo(T / 4, (2 * T) / 3); c.moveTo((3 * T) / 4, T / 3); c.lineTo((3 * T) / 4, (2 * T) / 3);
  c.moveTo(T / 2, (2 * T) / 3); c.lineTo(T / 2, T);
  c.stroke();
  c.fillStyle = 'rgba(255,240,200,.45)'; c.fillRect(2, 2, T - 4, 4);
  c.strokeStyle = UMRISS; c.lineWidth = 3;
  if (links) { c.beginPath(); c.moveTo(1.5, 0); c.lineTo(1.5, T); c.stroke(); }
  if (rechts) { c.beginPath(); c.moveTo(T - 1.5, 0); c.lineTo(T - 1.5, T); c.stroke(); }
  if (oben) {
    c.fillStyle = '#e8bd72';
    c.fillRect(0, 0, T, 6);
    c.strokeStyle = UMRISS; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, 1.5); c.lineTo(T, 1.5); c.stroke();
  }
}

/** Burg von innen (Hintergrund, nicht fest): dunklere Sandziegel. */
function malInnenwand(c) {
  c.fillStyle = '#b98a4c'; c.fillRect(0, 0, T, T);
  c.strokeStyle = '#9c7238'; c.lineWidth = 2;
  c.beginPath();
  for (const y of [T / 3, (2 * T) / 3]) { c.moveTo(0, y); c.lineTo(T, y); }
  c.moveTo(T / 2, 0); c.lineTo(T / 2, T / 3); c.moveTo(T / 4, T / 3); c.lineTo(T / 4, (2 * T) / 3); c.moveTo((3 * T) / 4, T / 3); c.lineTo((3 * T) / 4, (2 * T) / 3);
  c.moveTo(T / 2, (2 * T) / 3); c.lineTo(T / 2, T);
  c.stroke();
}

/** Fenster von innen: Blick nach draußen aufs Meer. */
function malInnenfenster(c) {
  malInnenwand(c);
  c.beginPath(); c.moveTo(10, T - 6); c.lineTo(10, 20); c.arc(T / 2, 20, T / 2 - 10, Math.PI, 0); c.lineTo(T - 10, T - 6); c.closePath();
  const g = c.createLinearGradient(0, 8, 0, T - 6); g.addColorStop(0, '#8fd3ff'); g.addColorStop(0.62, '#cdeeff'); g.addColorStop(0.63, '#3aa7e6'); g.addColorStop(1, '#2f8fd0');
  c.fillStyle = g; c.fill(); c.strokeStyle = UMRISS; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#e8bd72'; c.fillRect(8, T - 8, T - 16, 5);
}

/** Fenster in der Außenmauer: Blick hinein, drinnen flackert eine Fackel. */
function malMauerfenster(c) {
  c.beginPath(); c.moveTo(13, T - 8); c.lineTo(13, 22); c.arc(T / 2, 22, T / 2 - 13, Math.PI, 0); c.lineTo(T - 13, T - 8); c.closePath();
  c.fillStyle = '#4a2f1f'; c.fill(); c.strokeStyle = UMRISS; c.lineWidth = 3; c.stroke();
  c.fillStyle = 'rgba(255,190,90,.55)'; c.beginPath(); c.arc(T / 2, 28, 7, 0, 7); c.fill();
  c.fillStyle = '#ffd24a'; c.beginPath(); c.ellipse(T / 2, 27, 2.5, 4, 0, 0, 7); c.fill();
  c.fillStyle = '#e8bd72'; c.fillRect(10, T - 9, T - 20, 4);
}

function malStein(c) {
  rundesRechteck(c, 1.5, 1.5, T - 3, T - 3, 9);
  fuelle(c, '#a5aec0');
  c.fillStyle = '#c4ccd9';
  rundesRechteck(c, 6, 6, T - 18, 9, 4); c.fill();
  c.fillStyle = '#8590a5';
  c.beginPath(); c.ellipse(T - 14, T - 13, 7, 5, 0.3, 0, 7); c.fill();
  c.strokeStyle = '#7d879b'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(10, T - 10); c.lineTo(18, T - 18); c.lineTo(16, T - 26); c.stroke();
}

/** Wolkenplattform: dicke weiße Wolke. Hauchwolke (*) ist dünner und gestrichelt. */
function malWolke(c, links, rechts, hauch) {
  c.save();
  if (hauch) c.globalAlpha = 0.72;
  c.fillStyle = hauch ? '#eef6ff' : '#ffffff';
  c.strokeStyle = hauch ? '#8aa6cc' : '#7f9cc4'; c.lineWidth = 3.5;
  if (hauch) c.setLineDash([6, 5]);
  c.beginPath();
  const x0 = links ? 4 : -2, x1 = rechts ? T - 4 : T + 2;
  c.moveTo(x0, 22);
  if (links) c.arc(14, 18, 12, Math.PI, Math.PI * 1.5);
  c.quadraticCurveTo(T / 2, -6, rechts ? T - 14 : T + 2, 6);
  if (rechts) c.arc(T - 14, 18, 12, Math.PI * 1.5, 0);
  c.lineTo(x1, 22); c.quadraticCurveTo(T / 2, 34, x0, 22); c.closePath();
  c.fill(); c.stroke();
  c.restore();
  c.fillStyle = 'rgba(180,205,235,.55)'; c.beginPath(); c.ellipse(T / 2, 24, 18, 4, 0, 0, 7); c.fill();
}

/** Luftstrom: aufsteigende, flimmernde Streifen. */
export function zeichneStrom(ctx, s, zeit) {
  ctx.save();
  const g = ctx.createLinearGradient(0, s.unten, 0, s.oben);
  g.addColorStop(0, 'rgba(120,200,255,.55)'); g.addColorStop(1, 'rgba(120,200,255,.08)');
  ctx.fillStyle = g; ctx.fillRect(s.x - 34, s.oben, 68, s.unten - s.oben);
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const hoehe = s.unten - s.oben;
  for (let i = 0; i < 7; i++) {
    const t = (zeit * 0.9 + i / 7) % 1;
    const y = s.unten - t * hoehe, x = s.x + Math.sin(zeit * 3 + i * 2) * 20;
    ctx.globalAlpha = Math.sin(t * Math.PI);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(i) * 4, y - 30); ctx.stroke();
  }
  ctx.restore();
}

/** Windböe: waagerechte Windstriche über die ganze Bildhöhe. */
export function zeichneBoe(ctx, b, kamX, kamY, sichtB, sichtH, zeit, staerke) {
  if (!staerke) return;
  const r = Math.sign(b.kraft * staerke);
  // Der Wind kommt von weiter her: auf der Windseite sieht man die Striche schon vor dem Bereich
  const vonW = b.von * T - (r > 0 ? 8 * T : 0), bisW = b.bis * T + (r < 0 ? 8 * T : 0);
  const von = Math.max(vonW, kamX), bis = Math.min(bisW, kamX + sichtB);
  if (bis <= von) return;
  staerke = Math.abs(staerke);
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineCap = 'round'; ctx.lineWidth = 2 + staerke * 2;
  const anzahl = Math.round(8 + 14 * Math.abs(b.kraft) / 250);
  for (let i = 0; i < anzahl; i++) {
    const breite = bis - von;
    const x = von + (((i * 137 + zeit * 700 * r) % breite) + breite) % breite;
    const y = kamY + 60 + ((i * 83) % (sichtH - 120));
    ctx.globalAlpha = Math.min(1, staerke * 1.6) * (0.4 + 0.6 * ((i % 3) / 2));
    const lang = 30 + 60 * staerke;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - r * lang * 0.45, y - 6, x - r * lang, y); ctx.stroke();
  }
  ctx.restore();
}

function malBrett(c) {
  c.fillStyle = '#7d4b2a';
  c.fillRect(8, 10, 5, T - 14); c.fillRect(T - 13, 10, 5, T - 14);
  rundesRechteck(c, -1, 0, T + 2, 13, 4);
  fuelle(c, '#c98a4b');
  c.fillStyle = '#e0a868'; c.fillRect(2, 3, T - 4, 3);
  c.fillStyle = UMRISS; c.beginPath(); c.arc(8, 7, 1.8, 0, 7); c.arc(T - 8, 7, 1.8, 0, 7); c.fill();
}

/** Dornendistel: dunkelgrüner Busch mit roten, spitzen Dornen – gut als Gefahr zu erkennen. */
export function malDistel(c) {
  const mx = T / 2, by = T;
  // große rote Dornen rund um den Busch
  const dornen = [-2.9, -2.45, -2.0, -1.57, -1.14, -0.69, -0.24];
  for (const w of dornen) {
    const bx = mx + Math.cos(w) * 15, byy = by - 14 + Math.sin(w) * 13;
    const sx = mx + Math.cos(w) * 30, sy = by - 14 + Math.sin(w) * 27;
    const nx = -Math.sin(w) * 5.5, ny = Math.cos(w) * 5.5;
    c.beginPath(); c.moveTo(bx + nx, byy + ny); c.lineTo(sx, sy); c.lineTo(bx - nx, byy - ny); c.closePath();
    fuelle(c, '#e8282b', true, 2.5);
    c.fillStyle = '#ff8a7a';
    c.beginPath(); c.moveTo(bx + nx * 0.4, byy + ny * 0.4); c.lineTo(sx - Math.cos(w) * 4, sy - Math.sin(w) * 4); c.lineTo(bx, byy); c.closePath(); c.fill();
  }
  // dunkelgrüner Busch
  c.beginPath();
  c.ellipse(mx, by - 12, 19, 16, 0, Math.PI, 0);
  c.lineTo(mx + 19, by); c.lineTo(mx - 19, by); c.closePath();
  fuelle(c, '#2f6b33');
  c.fillStyle = '#4a8f45';
  c.beginPath(); c.ellipse(mx - 6, by - 20, 6, 4, -0.4, 0, 7); c.fill();
  // böse gelbe Augen
  c.fillStyle = '#ffd23f'; c.strokeStyle = '#2b2338'; c.lineWidth = 1.5;
  for (const sgn of [-1, 1]) {
    c.beginPath(); c.moveTo(mx + sgn * 11, by - 15); c.lineTo(mx + sgn * 3, by - 11); c.lineTo(mx + sgn * 11, by - 9); c.closePath(); c.fill(); c.stroke();
  }
}

/** Zeichnet die sichtbaren Kacheln. */
export function zeichneKacheln(ctx, welt, kamX, kamY, sichtB, sichtH, skala, zeit) {
  const x0 = Math.max(0, Math.floor(kamX / T) - 1), x1 = Math.min(welt.breite - 1, Math.ceil((kamX + sichtB) / T));
  const y0 = Math.max(0, Math.floor(kamY / T) - 1), y1 = Math.min(welt.hoehe - 1, Math.ceil((kamY + sichtH) / T));
  const k = welt.karte;
  const fels = (c) => c === '#' || c === '&' || c === '$';
  const boden = (fx, fy) => fels(feld(welt, fx, fy));
  const thema = welt.def.welt ?? 'wiese';
  for (let fy = y0; fy <= y1; fy++) {
    for (let fx = x0; fx <= x1; fx++) {
      const c = k[fy][fx];
      if (welt.innen?.has(`${fx},${fy}`)) ctx.drawImage(kachelBild('d', skala, malInnenwand), fx * T - RAND, fy * T - RAND, T + RAND * 2, T + RAND * 2);
      if (c === ' ') continue;
      let bild = null;
      if (fels(c)) {
        const oben = !boden(fx, fy - 1), links = !boden(fx - 1, fy), rechts = !boden(fx + 1, fy);
        const unten = fy + 1 < welt.hoehe && !boden(fx, fy + 1);
        const sorte = (fx * 7 + fy * 3) % 2;
        bild = kachelBild(`#${thema}${+oben}${+links}${+rechts}${+unten}${sorte}`, skala, (cc) => malBoden(cc, oben, links, rechts, sorte, thema, unten));
      } else if (c === '?' || c === '!' || c === 'U') bild = kachelBild(c === 'U' ? 'U' : '?', skala, (cc) => malKiste(cc, c));
      else if (c === '=' || c === '%') bild = kachelBild('=', skala, malZiegel);
      else if (c === 'X') bild = kachelBild('X', skala, malStein);
      else if (c === 's') bild = kachelBild('s', skala, malSandblock);
      else if (c === '~') bild = kachelBild('~', skala, malBroeckel);
      else if (c === ':') { const ob = feld(welt, fx, fy - 1) !== ':'; bild = kachelBild(`:${+ob}`, skala, (cc) => malTuer(cc, ob)); }
      else if (c === 'J') bild = kachelBild('J', skala, malBuckel);
      else if (c === 'W') {
        const ob = feld(welt, fx, fy - 1) !== 'W', li = feld(welt, fx - 1, fy) !== 'W', re = feld(welt, fx + 1, fy) !== 'W';
        bild = kachelBild(`W${+ob}${+li}${+re}`, skala, (cc) => malSandmauer(cc, ob, li, re));
      }
      else if (c === '-') bild = kachelBild('-', skala, malBrett);
      else if (c === 'd') bild = kachelBild('d', skala, malInnenwand);
      else if (c === 'q') bild = kachelBild('q', skala, malInnenfenster);
      else if (c === 'x') {
        const ob = feld(welt, fx, fy - 1) !== 'W' && feld(welt, fx, fy - 1) !== 'x';
        bild = kachelBild(`x${+ob}`, skala, (cc) => { malSandmauer(cc, ob, false, false); malMauerfenster(cc); });
      }
      else if (c === '@' || c === '*') {
        const li = !istEinweg(feld(welt, fx - 1, fy)), re = !istEinweg(feld(welt, fx + 1, fy));
        bild = kachelBild(`${c}${+li}${+re}`, skala, (cc) => malWolke(cc, li, re, c === '*'));
      }
      else if (c === '^') bild = thema === 'hoehle' ? kachelBild('^k', skala, malKristall) : kachelBild('^', skala, malDistel);
      if (!bild) continue;
      const stoss = welt.stoss.get(`${fx},${fy}`);
      const hoch = stoss ? Math.sin(Math.min(1, stoss / 0.18) * Math.PI) * 10 : 0;
      const wackel = (c === '~' || c === '*') && welt.broeckel.get(`${fx},${fy}`)?.wackelt ? Math.sin(zeit * 60) * 3 : 0;
      ctx.drawImage(bild, fx * T - RAND + wackel, fy * T - RAND - hoch, T + RAND * 2, T + RAND * 2);
      // Glitzern auf Kisten
      if ((c === '?' || c === '!') && Math.sin(zeit * 2 + fx) > 0.94) {
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        const gx = fx * T + 12 + ((zeit * 60) % 24), gy = fy * T + 10 - hoch;
        ctx.beginPath(); ctx.moveTo(gx, gy - 6); ctx.lineTo(gx + 2, gy - 1); ctx.lineTo(gx + 7, gy); ctx.lineTo(gx + 2, gy + 1);
        ctx.lineTo(gx, gy + 6); ctx.lineTo(gx - 2, gy + 1); ctx.lineTo(gx - 7, gy); ctx.lineTo(gx - 2, gy - 1); ctx.fill();
      }
    }
  }
}

// ============================================================
//  DEKO und HINTERGRUND der Wiese
// ============================================================

export function zeichneDeko(ctx, d, zeit, vorne) {
  const { x, y, saat } = d;
  const wiegen = Math.sin(zeit * 1.6 + saat) * 0.06;
  if (d.art === 'baum' && !vorne) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-8, -60, -10, -110); ctx.lineTo(10, -110); ctx.quadraticCurveTo(8, -60, 14, 0); ctx.closePath();
    fuelle(ctx, '#8a5530');
    ctx.rotate(wiegen * 0.4);
    for (const [bx, by, r, f] of [[-34, -120, 34, '#3f9e48'], [32, -124, 36, '#3f9e48'], [0, -158, 44, '#4fb552'], [-20, -138, 30, '#5cc65c'], [22, -150, 26, '#68d266']]) {
      kreis(ctx, bx, by, r, f);
    }
    for (const [ax, ay] of [[-18, -150], [20, -128], [6, -178]]) kreis(ctx, ax, ay, 5, '#e8463b');
    ctx.restore();
  } else if (d.art === 'busch' && vorne) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(wiegen * 0.3);
    for (const [bx, by, r] of [[-22, -14, 18], [22, -14, 18], [0, -24, 24]]) kreis(ctx, bx, by, r, '#3fa14a');
    ctx.fillStyle = '#3fa14a'; ctx.fillRect(-30, -14, 60, 13);
    ctx.fillStyle = '#6ad06a';
    ctx.beginPath(); ctx.ellipse(-6, -32, 9, 5, -0.3, 0, 7); ctx.fill();
    ctx.restore();
  } else if (d.art === 'blumen' && vorne) {
    for (const [i, f] of [[-14, '#ff6f91'], [0, '#ffd23f'], [14, '#7bc4ff']]) {
      const h = 18 + ((saat + i) % 9);
      ctx.save(); ctx.translate(x + i, y); ctx.rotate(wiegen * 2);
      glied(ctx, 0, 0, 0, -h, 2.5, '#3f9e48');
      for (let b = 0; b < 5; b++) {
        const a = (b / 5) * Math.PI * 2;
        ellipse(ctx, Math.cos(a) * 6, -h + Math.sin(a) * 6, 5, 5, f, true);
      }
      kreis(ctx, 0, -h, 4, '#ffb627');
      ctx.restore();
    }
  } else if (d.art === 'tanne' && !vorne) {
    ctx.save(); ctx.translate(x, y);
    rundesRechteck(ctx, -9, -40, 18, 40, 4); fuelle(ctx, '#6b4428');
    ctx.rotate(wiegen * 0.25);
    for (const [ty, b, f] of [[-40, 62, '#2f7d4a'], [-90, 50, '#378f54'], [-135, 38, '#40a05e'], [-172, 24, '#4cb069']]) {
      ctx.beginPath(); ctx.moveTo(-b, ty); ctx.quadraticCurveTo(0, ty - 8, b, ty); ctx.lineTo(0, ty - b * 1.15); ctx.closePath();
      fuelle(ctx, f);
    }
    ctx.restore();
  } else if (d.art === 'pilzhaus' && !vorne) {
    // Pilzhaus: dicker Stiel mit Tür und Fenster, großer gepunkteter Hut
    ctx.save(); ctx.translate(x, y);
    rundesRechteck(ctx, -30, -78, 60, 78, 14); fuelle(ctx, '#f6ecd6');
    rundesRechteck(ctx, -11, -40, 22, 40, 10); fuelle(ctx, '#8a5530');
    kreis(ctx, 6, -20, 2.5, '#ffc928', false);
    kreis(ctx, 17, -58, 8, '#ffe58a');
    ctx.strokeStyle = UMRISS; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(9, -58); ctx.lineTo(25, -58); ctx.moveTo(17, -66); ctx.lineTo(17, -50); ctx.stroke();
    const f = (saat | 0) % 2 ? '#e8463b' : '#8a4fc8';
    ctx.beginPath(); ctx.moveTo(-66, -70); ctx.quadraticCurveTo(-60, -150, 0, -150); ctx.quadraticCurveTo(60, -150, 66, -70);
    ctx.quadraticCurveTo(0, -58, -66, -70); ctx.closePath();
    fuelle(ctx, f);
    ctx.fillStyle = '#fff';
    for (const [px, py, r] of [[-36, -102, 10], [0, -128, 12], [34, -100, 9], [-8, -88, 6], [44, -80, 5]]) { ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); }
    // kleiner Schornstein mit Rauch
    rundesRechteck(ctx, 22, -160, 12, 22, 3); fuelle(ctx, '#a5aec0');
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 3; i++) {
      const t = (zeit * 0.6 + i / 3) % 1;
      ctx.beginPath(); ctx.arc(28 + Math.sin(t * 6 + saat) * 6, -166 - t * 50, 5 + t * 8, 0, 7); ctx.fill();
    }
    ctx.restore();
  } else if (d.art === 'pilze' && vorne) {
    for (const [i, gr, f] of [[-12, 1, '#e8463b'], [8, 0.7, '#f08a2e'], [20, 0.5, '#e8463b']]) {
      ctx.save(); ctx.translate(x + i, y); ctx.scale(gr, gr);
      rundesRechteck(ctx, -5, -18, 10, 18, 4); fuelle(ctx, '#f6ecd6');
      ctx.beginPath(); ctx.ellipse(0, -18, 16, 12, 0, Math.PI, 0); ctx.closePath(); fuelle(ctx, f);
      ctx.fillStyle = '#fff';
      for (const [px, py] of [[-7, -23], [5, -25], [0, -20]]) { ctx.beginPath(); ctx.arc(px, py, 2.4, 0, 7); ctx.fill(); }
      ctx.restore();
    }
  } else if (d.art === 'farn' && vorne) {
    ctx.save(); ctx.translate(x, y);
    for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) {
      ctx.save(); ctx.rotate(a + wiegen * 1.5);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -22, 0, -40 + Math.abs(a) * 8); ctx.quadraticCurveTo(8, -22, 0, 0);
      fuelle(ctx, Math.abs(a) > 0.6 ? '#2f8a45' : '#45a85a', true, 2);
      ctx.restore();
    }
    ctx.restore();
  } else if (d.art === 'palme' && !vorne) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(-2, -80, 18, -150); ctx.lineTo(28, -148); ctx.quadraticCurveTo(10, -80, 9, 0); ctx.closePath();
    fuelle(ctx, '#b07a45');
    ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 2;
    for (let i = 1; i < 8; i++) { const t = i / 8; ctx.beginPath(); ctx.moveTo(-8 + t * 26, -t * 150); ctx.lineTo(8 + t * 18, -t * 150 + 3); ctx.stroke(); }
    ctx.translate(23, -150); ctx.rotate(wiegen * 0.6);
    for (const a of [-2.7, -2.1, -1.2, -0.4, 0.3]) {
      ctx.save(); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(40, -22, 78, 10); ctx.quadraticCurveTo(40, -2, 0, 0);
      fuelle(ctx, '#3fae55', true, 2.5);
      ctx.restore();
    }
    for (const [kx, ky] of [[-6, 8], [6, 10], [0, 16]]) kreis(ctx, kx, ky, 7, '#7a4a28');
    ctx.restore();
  } else if (d.art === 'burgturm' && !vorne) {
    // Sandburg-Turm im Hintergrund mit Fähnchen
    ctx.save(); ctx.translate(x, y);
    rundesRechteck(ctx, -34, -190, 68, 190, 6); fuelle(ctx, '#e8c27c');
    for (let i = 0; i < 4; i++) { rundesRechteck(ctx, -34 + i * 19, -206, 12, 18, 3); fuelle(ctx, '#e8c27c'); }
    ctx.fillStyle = '#c99a55';
    for (const [px, py] of [[-14, -150], [12, -110], [-8, -70], [16, -40]]) { ctx.beginPath(); ctx.arc(px, py, 3, 0, 7); ctx.fill(); }
    rundesRechteck(ctx, -10, -140, 20, 28, 10); fuelle(ctx, '#5a4030');
    glied(ctx, 0, -206, 0, -250, 3, '#8a5a30');
    ctx.beginPath(); ctx.moveTo(0, -250); ctx.lineTo(28 + Math.sin(zeit * 5) * 3, -242); ctx.lineTo(0, -232); ctx.closePath(); fuelle(ctx, '#e8463b');
    ctx.restore();
  } else if (d.art === 'muscheln' && vorne) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.quadraticCurveTo(-16, -16, -6, -16); ctx.quadraticCurveTo(4, -16, 4, 0); ctx.closePath(); fuelle(ctx, '#ffb3a6', true, 2);
    ctx.strokeStyle = '#e07f70'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(-6, -1); ctx.moveTo(-11, -12); ctx.lineTo(-12, -1); ctx.moveTo(-1, -12); ctx.lineTo(0, -1); ctx.stroke();
    // Seestern
    ctx.translate(16, -6); ctx.rotate(wiegen);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 10, a = (i / 10) * Math.PI * 2 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); fuelle(ctx, '#ff8a3d', true, 2);
    ctx.restore();
  } else if (d.art === 'hoehleneingang' && !vorne) {
    // dunkler Höhleneingang im Felsen: Hier geht es in den Untergrund
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.moveTo(-120, 0); ctx.quadraticCurveTo(-130, -200, 0, -220); ctx.quadraticCurveTo(130, -200, 120, 0); ctx.closePath();
    fuelle(ctx, '#7a6a5c');
    ctx.beginPath(); ctx.moveTo(-70, 0); ctx.quadraticCurveTo(-72, -130, 0, -140); ctx.quadraticCurveTo(72, -130, 70, 0); ctx.closePath();
    fuelle(ctx, '#1d1826');
    for (let i = 0; i < 3; i++) {
      const hell = 0.5 + 0.5 * Math.sin(zeit * 1.5 + i * 2);
      ctx.fillStyle = `rgba(120, 220, 255, ${0.4 + 0.4 * hell})`;
      ctx.beginPath(); ctx.arc(-30 + i * 30, -40 - (i % 2) * 30, 3.5, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = '#5a4234'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-40, -130); ctx.bezierCurveTo(-30, -100, -50, -80, -38, -60); ctx.stroke();
    ctx.restore();
  } else if (d.art === 'lichtausgang' && !vorne) {
    // helles Loch im Fels: Dahinter warten Sonne, Sand und Meer
    ctx.save(); ctx.translate(x, y);
    const g = ctx.createLinearGradient(0, -200, 0, 0);
    g.addColorStop(0, '#7cc8ff'); g.addColorStop(0.6, '#bfe6ff'); g.addColorStop(0.75, '#3aa0e8'); g.addColorStop(0.8, '#f1cf8d'); g.addColorStop(1, '#e3b66a');
    ctx.beginPath(); ctx.moveTo(-80, 0); ctx.quadraticCurveTo(-84, -190, 0, -200); ctx.quadraticCurveTo(84, -190, 80, 0); ctx.closePath();
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = UMRISS; ctx.stroke();
    ctx.fillStyle = 'rgba(255, 250, 210, .25)';
    ctx.beginPath(); ctx.moveTo(-80, 0); ctx.lineTo(-200, 0); ctx.lineTo(-60, -180); ctx.closePath(); ctx.fill();
    kreis(ctx, 34, -150, 16, '#ffd84a');
    ctx.restore();
  } else if (d.art === 'taucherglocke' && !vorne) {
    // Ausblick aufs Blubbermeer: Steg, Taucherglocke am Kran und Luftblasen
    ctx.save(); ctx.translate(x, y);
    for (const px of [-60, 60]) { ctx.fillStyle = '#8a5a30'; ctx.fillRect(px - 5, -40, 10, 40); }
    rundesRechteck(ctx, -80, -48, 160, 12, 4); fuelle(ctx, '#b07a45');
    glied(ctx, 50, -48, 50, -170, 6, '#8a5a30'); glied(ctx, 50, -170, -10, -170, 5, '#8a5a30');
    const sw = Math.sin(zeit * 1.5) * 4;
    ctx.strokeStyle = UMRISS; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -170); ctx.lineTo(-10 + sw, -128); ctx.stroke();
    ctx.translate(-10 + sw, -100);
    ctx.beginPath(); ctx.arc(0, 0, 26, Math.PI, 0); ctx.lineTo(28, 18); ctx.lineTo(-28, 18); ctx.closePath(); fuelle(ctx, '#d9a441');
    kreis(ctx, 0, 0, 11, '#9fd8f5'); ctx.strokeStyle = '#a8792a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-4, -4, 4, 2.5, -0.6, 0, 7); ctx.fill();
    rundesRechteck(ctx, -30, 14, 60, 8, 3); fuelle(ctx, '#a8792a');
    for (let i = 0; i < 4; i++) {
      const t = (zeit * 0.5 + i / 4) % 1;
      ctx.strokeStyle = `rgba(255,255,255,${1 - t})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(30 + Math.sin(t * 8 + i) * 6, 30 - t * 120, 4 + t * 4, 0, 7); ctx.stroke();
    }
    ctx.restore();
  } else if (d.art === 'gras' && vorne) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(wiegen * 2);
    ctx.beginPath();
    ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-14, -14, -20, -22); ctx.quadraticCurveTo(-6, -14, -4, -4);
    ctx.quadraticCurveTo(-2, -22, 2, -30); ctx.quadraticCurveTo(6, -18, 4, -4);
    ctx.quadraticCurveTo(10, -16, 20, -20); ctx.quadraticCurveTo(14, -10, 14, 0); ctx.closePath();
    fuelle(ctx, '#56bd4a');
    ctx.restore();
  }
}

/** Wie hoch über dem Boden man auf Pusteblume/Sprungpilz landet. */
export const FEDER_HOEHE = { pusteblume: 92, sprungpilz: 42 };

/** Pusteblume und Sprungpilz. druck (0..1) = wird gerade zusammengedrückt. */
export function zeichneFeder(ctx, f, zeit) {
  const { x, y } = f;
  const quetsch = Math.sin(Math.min(1, f.druck / 0.25) * Math.PI) * 0.3;
  ctx.save(); ctx.translate(x, y);
  if (f.art === 'pusteblume') {
    const wiegen = Math.sin(zeit * 1.4 + x) * 0.05;
    ctx.rotate(wiegen);
    // Blätter
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 26, -6, s * 30, -24); ctx.quadraticCurveTo(s * 12, -16, 0, 0);
      fuelle(ctx, '#4fb552', true, 2.5);
    }
    const kopf = -70 * (1 - quetsch * 0.4);
    glied(ctx, 0, 0, 0, kopf, 5, '#5cc64a');
    if (f.weg > 0) {
      // abgepustet: kleine Knospe wächst nach
      const wachs = 1 - Math.min(1, f.weg / 4);
      kreis(ctx, 0, kopf, 6 + wachs * 8, '#9fd86a');
      ctx.restore();
      return;
    }
    // Pusteball aus vielen Schirmchen
    ctx.translate(0, kopf);
    ctx.scale(1 + quetsch, 1 - quetsch);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(160,170,190,.9)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + zeit * 0.2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(Math.cos(a) * 21, Math.sin(a) * 21, 3.4, 0, 7); ctx.fill();
    }
    ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(43,35,56,.55)';
    ctx.beginPath(); ctx.arc(0, 0, 24.5, 0, 7); ctx.stroke();
    kreis(ctx, 0, 0, 5, '#c7b48a');
  } else {
    // Sprungpilz: dicker roter Hut mit weißen Punkten
    ctx.scale(1 + quetsch, 1 - quetsch);
    rundesRechteck(ctx, -11, -26, 22, 26, 7); fuelle(ctx, '#f6ecd6');
    ctx.fillStyle = UMRISS;
    ctx.beginPath(); ctx.arc(-4, -14, 2, 0, 7); ctx.arc(4, -14, 2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-34, -22); ctx.quadraticCurveTo(-34, -50, 0, -50); ctx.quadraticCurveTo(34, -50, 34, -22);
    ctx.quadraticCurveTo(0, -16, -34, -22); ctx.closePath();
    fuelle(ctx, '#e8463b');
    ctx.fillStyle = '#fff';
    for (const [px, py, r] of [[-18, -32, 5], [2, -41, 6], [19, -30, 4.5], [-4, -27, 3]]) { ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-12, -44, 9, 3, -0.3, 0, 7); ctx.fill();
  }
  ctx.restore();
}

/** Kristallspitzen (Höhle): rote, spitze Kristalle – stechen wie Disteln. */
export function malKristall(c) {
  const by = T;
  for (const [x, h, w, f] of [[10, 30, 9, '#e8463b'], [24, 42, 11, '#ff6f7d'], [38, 28, 9, '#e8463b']]) {
    c.beginPath(); c.moveTo(x - w, by); c.lineTo(x - 2, by - h); c.lineTo(x + 2, by - h); c.lineTo(x + w, by); c.closePath();
    fuelle(c, f, true, 2.5);
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.beginPath(); c.moveTo(x - 3, by - 4); c.lineTo(x - 1, by - h + 6); c.lineTo(x + 1, by - 4); c.closePath(); c.fill();
  }
}

export const KRISTALL_INFO = {
  name: 'Kristallspitzen',
  faehigkeit: 'Wachsen in der Höhle aus dem Boden und sind messerscharf.',
  angriff: 'Wer hineinläuft oder darauf springt, wird gestochen.',
  schwachstelle: 'Nicht zu besiegen – drüberspringen!',
};

/** Über der Wasserlinie (Blubbermeer-Ausgang): Himmel, Sonne, Wolken und die glitzernde Wasseroberfläche. */
export function zeichneUeberWasser(ctx, kamX, kamY, sichtB, linie, zeit) {
  if (linie <= 0) return;
  const h = Math.min(linie, 2000);
  const g = ctx.createLinearGradient(0, linie - 500, 0, linie);
  g.addColorStop(0, '#4fb0ff'); g.addColorStop(1, '#cdefff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, sichtB, h);
  kreis(ctx, sichtB - 160, linie - 320, 44, '#ffd84a');
  const wv = kamX * 0.12 + zeit * 6;
  for (let i = Math.floor(wv / 520) - 1; i <= Math.floor((wv + sichtB) / 520) + 1; i++) wolke(ctx, i * 520 - wv + ((i * 137) % 200), linie - 260 + ((i * 89) % 90), 0.7);
  // Wasseroberfläche: helle, wellige Kante
  ctx.fillStyle = 'rgba(160,225,255,.55)';
  ctx.beginPath(); ctx.moveTo(0, linie + 8);
  for (let x = 0; x <= sichtB + 20; x += 20) ctx.lineTo(x, linie + Math.sin((x + kamX) * 0.03 + zeit * 2) * 4);
  ctx.lineTo(sichtB + 20, linie + 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= sichtB + 20; x += 20) { const y = linie + Math.sin((x + kamX) * 0.03 + zeit * 2) * 4; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.stroke();
}

/** Hintergrund je nach Welt. */
export function zeichneHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit, thema = 'wiese') {
  if (thema === 'wald') return waldHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit);
  if (thema === 'hoehle') return hoehlenHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit);
  if (thema === 'strand') return strandHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit);
  if (thema === 'meer') return meerHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit);
  if (thema === 'berg') return bergHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit);
  if (thema === 'luft') return luftHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit);
  if (thema === 'schloss') return schlossHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit);
  wiesenHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit);
}

/** Wald: grünes Dämmerlicht, Lichtstrahlen, Tannen in zwei Ebenen, Glühwürmchen. */
function waldHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit) {
  const himmel = ctx.createLinearGradient(0, 0, 0, sichtH);
  himmel.addColorStop(0, '#1f5a44');
  himmel.addColorStop(0.55, '#5fa77a');
  himmel.addColorStop(1, '#cfe8b8');
  ctx.fillStyle = himmel;
  ctx.fillRect(0, 0, sichtB, sichtH);
  // Lichtstrahlen durch die Baumkronen
  ctx.fillStyle = 'rgba(255, 246, 190, .13)';
  for (let i = 0; i < 5; i++) {
    const x = ((i * 380 - kamX * 0.1) % (sichtB + 400) + sichtB + 400) % (sichtB + 400) - 200;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 260, sichtH); ctx.lineTo(x + 140, sichtH); ctx.closePath(); ctx.fill();
  }
  tannenReihe(ctx, kamX * 0.2, sichtB, sichtH - 120 - kamY * 0.1, 210, 150, '#2c6b4c', 3);
  tannenReihe(ctx, kamX * 0.45, sichtB, sichtH - 60 - kamY * 0.2, 260, 210, '#24573d', 7);
  // Glühwürmchen
  for (let i = 0; i < 14; i++) {
    const gx = ((i * 211 + zeit * 14 - kamX * 0.6) % (sichtB + 100) + sichtB + 100) % (sichtB + 100) - 50;
    const gy = 140 + ((i * 97) % (sichtH - 260)) + Math.sin(zeit * 1.3 + i) * 18;
    const hell = 0.4 + 0.6 * Math.max(0, Math.sin(zeit * 2.2 + i * 1.7));
    ctx.fillStyle = `rgba(255, 245, 150, ${0.25 * hell})`; ctx.beginPath(); ctx.arc(gx, gy, 9, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(255, 250, 200, ${hell})`; ctx.beginPath(); ctx.arc(gx, gy, 2.6, 0, 7); ctx.fill();
  }
}

/** Höhle: dunkle Felswand, Tropfsteine in zwei Ebenen, leuchtende Kristalle und Wurzeln. */
function hoehlenHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit) {
  const g = ctx.createLinearGradient(0, 0, 0, sichtH);
  const tiefe = Math.min(1, kamY / 900);
  g.addColorStop(0, tiefe > 0.5 ? '#2a2233' : '#3a2f3a');
  g.addColorStop(1, '#1d1826');
  ctx.fillStyle = g; ctx.fillRect(0, 0, sichtB, sichtH);
  // ferne Tropfsteine (0.25) und nahe (0.5), oben hängend und unten stehend
  for (const [teil, farbe, gr, abst] of [[0.25, '#3d3245', 1, 170], [0.5, '#4a3d4d', 1.4, 230]]) {
    const vx = kamX * teil, vy = kamY * teil;
    ctx.fillStyle = farbe;
    for (let i = Math.floor(vx / abst) - 1; i < (vx + sichtB) / abst + 1; i++) {
      const x = i * abst - vx + ((i * 61) % 50);
      const lang = (50 + ((i * 37) % 70)) * gr;
      const yo = (((i * 113) % 300) - vy % 600 + 600) % 600 - 150;
      ctx.beginPath(); ctx.moveTo(x - 16 * gr, yo); ctx.lineTo(x, yo + lang); ctx.lineTo(x + 16 * gr, yo); ctx.closePath(); ctx.fill();
      const yu = yo + 420;
      ctx.beginPath(); ctx.moveTo(x + 40 - 18 * gr, yu); ctx.lineTo(x + 40, yu - lang * 0.8); ctx.lineTo(x + 40 + 18 * gr, yu); ctx.closePath(); ctx.fill();
    }
  }
  // Wurzeln von oben
  ctx.strokeStyle = '#5a4234'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const x = ((i * 290 - kamX * 0.35) % (sichtB + 300) + sichtB + 300) % (sichtB + 300) - 150;
    ctx.beginPath(); ctx.moveTo(x, -10);
    ctx.bezierCurveTo(x + 30, 60, x - 20, 120, x + 10 + Math.sin(zeit + i) * 4, 170 + (i % 3) * 30);
    ctx.stroke();
  }
  // leuchtende Kristalle und Glühpilze
  for (let i = 0; i < 16; i++) {
    const x = ((i * 157 - kamX * 0.4) % (sichtB + 80) + sichtB + 80) % (sichtB + 80) - 40;
    const y = ((i * 211 - kamY * 0.4) % (sichtH + 80) + sichtH + 80) % (sichtH + 80) - 40;
    const hell = 0.5 + 0.5 * Math.sin(zeit * 1.5 + i * 2.1);
    const f = i % 3 === 0 ? '120, 220, 255' : i % 3 === 1 ? '190, 140, 255' : '120, 255, 190';
    ctx.fillStyle = `rgba(${f}, ${0.15 * hell})`; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(${f}, ${0.5 + 0.4 * hell})`;
    ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill();
  }
}

/** Wolkenschloss: Abendhimmel in Lila und Rosa, Sterne, Schlosstürme mit hellen Fenstern. */
function schlossHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit) {
  const g = ctx.createLinearGradient(0, 0, 0, sichtH);
  g.addColorStop(0, '#3b2f6b'); g.addColorStop(0.55, '#8d6bb8'); g.addColorStop(1, '#f2b6c8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, sichtB, sichtH);
  for (let i = 0; i < 40; i++) {
    const x = ((i * 157 - kamX * 0.03) % sichtB + sichtB) % sichtB, y = (i * 61) % (sichtH * 0.5);
    ctx.fillStyle = `rgba(255,255,240,${0.4 + 0.6 * Math.abs(Math.sin(zeit * 2 + i))})`; ctx.fillRect(x, y, 2.5, 2.5);
  }
  ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(sichtB * 0.18, 110, 40, 0, 7); ctx.fill();
  ctx.fillStyle = '#3b2f6b'; ctx.beginPath(); ctx.arc(sichtB * 0.18 + 16, 100, 36, 0, 7); ctx.fill();
  const tuerme = (faktor, basis, farbe, fenster) => {
    const breite = 340, off = (kamX * faktor) % breite;
    for (let x = -off - breite; x < sichtB + breite; x += breite) {
      ctx.fillStyle = farbe;
      ctx.fillRect(x + 20, basis - 120, 300, 200);
      for (const [tx, th] of [[30, 230], [150, 290], [270, 210]]) {
        ctx.fillRect(x + tx, basis - th, 50, th);
        ctx.beginPath(); ctx.moveTo(x + tx - 8, basis - th); ctx.lineTo(x + tx + 25, basis - th - 60); ctx.lineTo(x + tx + 58, basis - th); ctx.closePath(); ctx.fill();
        if (fenster) { ctx.fillStyle = 'rgba(255,220,130,.85)'; ctx.fillRect(x + tx + 18, basis - th + 40, 14, 22); ctx.fillStyle = farbe; }
      }
      for (let k = 0; k < 10; k++) ctx.fillRect(x + 20 + k * 30, basis - 136, 18, 16);
    }
  };
  const y0 = sichtH - kamY * 0.1;
  tuerme(0.12, y0 - 40, 'rgba(70,52,120,.55)', false);
  tuerme(0.3, y0 + 40, 'rgba(58,42,100,.85)', true);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 5; i++) {
    const x = ((i * 300 + zeit * 10 - kamX * 0.4) % (sichtB + 300) + sichtB + 300) % (sichtB + 300) - 150;
    const y = sichtH - 60 - (i % 3) * 30;
    for (const [dx, r] of [[0, 34], [40, 44], [84, 30]]) { ctx.beginPath(); ctx.arc(x + dx, y, r, 0, 7); ctx.fill(); }
  }
}

/** Luft: weiter Himmel, Sonne, viele Wolkenschichten, Vögel. */
function luftHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit) {
  const g = ctx.createLinearGradient(0, 0, 0, sichtH);
  g.addColorStop(0, '#4aa3f0'); g.addColorStop(0.6, '#a9d7ff'); g.addColorStop(1, '#fdeccf');
  ctx.fillStyle = g; ctx.fillRect(0, 0, sichtB, sichtH);
  ctx.fillStyle = 'rgba(255,240,170,.35)'; ctx.beginPath(); ctx.arc(sichtB * 0.8, 120, 90, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(sichtB * 0.8, 120, 52, 0, 7); ctx.fill();
  const schicht = (faktor, y, r, abstand, farbe, tempo) => {
    ctx.fillStyle = farbe;
    for (let i = 0; i < 8; i++) {
      const x = ((i * abstand - kamX * faktor + zeit * tempo) % (sichtB + abstand) + sichtB + abstand) % (sichtB + abstand) - abstand / 2;
      const yy = y + ((i * 47) % 60) - kamY * faktor * 0.3;
      for (const [dx, dy, rr] of [[0, 0, r], [r * 1.1, -r * 0.4, r * 1.25], [r * 2.3, 0, r * 0.95], [r * 1.2, r * 0.3, r]]) { ctx.beginPath(); ctx.arc(x + dx, yy + dy, rr, 0, 7); ctx.fill(); }
    }
  };
  schicht(0.08, sichtH * 0.82, 44, 420, 'rgba(255,255,255,.28)', 4);
  schicht(0.2, sichtH * 0.6, 28, 330, 'rgba(235,245,255,.38)', 8);
  schicht(0.35, sichtH * 0.3, 20, 280, 'rgba(235,245,255,.5)', 14);
  // Vögel
  ctx.strokeStyle = 'rgba(60,70,100,.6)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const x = ((i * 290 + zeit * 40 - kamX * 0.25) % (sichtB + 200) + sichtB + 200) % (sichtB + 200) - 100;
    const y = 160 + i * 40 + Math.sin(zeit + i) * 10, f = Math.sin(zeit * 8 + i) * 6;
    ctx.beginPath(); ctx.moveTo(x - 10, y - f); ctx.quadraticCurveTo(x - 4, y - 6, x, y); ctx.quadraticCurveTo(x + 4, y - 6, x + 10, y - f); ctx.stroke();
  }
}

/** Berg: klarer Himmel, Schneegipfel weit hinten, graue Felsen davor, ziehende Wolken. */
function bergHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit) {
  const g = ctx.createLinearGradient(0, 0, 0, sichtH);
  g.addColorStop(0, '#6fb4f0'); g.addColorStop(0.7, '#cfe6fa'); g.addColorStop(1, '#eef4f8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, sichtB, sichtH);
  const gipfel = (faktor, basis, hoehe, breite, farbe, schnee) => {
    const off = (kamX * faktor) % breite;
    for (let x = -off - breite; x < sichtB + breite; x += breite) {
      const h = hoehe * (0.75 + 0.25 * Math.sin((x + kamX * faktor) * 0.003));
      ctx.fillStyle = farbe;
      ctx.beginPath(); ctx.moveTo(x, basis); ctx.lineTo(x + breite / 2, basis - h); ctx.lineTo(x + breite, basis); ctx.closePath(); ctx.fill();
      if (schnee) {
        ctx.fillStyle = '#fbfdff';
        ctx.beginPath(); ctx.moveTo(x + breite / 2, basis - h); ctx.lineTo(x + breite / 2 - breite * 0.13, basis - h * 0.74);
        ctx.lineTo(x + breite / 2 - breite * 0.04, basis - h * 0.79); ctx.lineTo(x + breite / 2 + breite * 0.05, basis - h * 0.72);
        ctx.lineTo(x + breite / 2 + breite * 0.13, basis - h * 0.75); ctx.closePath(); ctx.fill();
      }
    }
  };
  const y0 = sichtH - kamY * 0.08;
  gipfel(0.08, y0 + 40, 380, 520, '#a9b9d2', true);
  gipfel(0.22, y0 + 120, 300, 380, '#8c96ab', true);
  gipfel(0.4, y0 + 220, 220, 300, '#767c8e', false);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 5; i++) {
    const x = ((i * 330 + zeit * 12 - kamX * 0.15) % (sichtB + 300) + sichtB + 300) % (sichtB + 300) - 150;
    const y = 90 + (i * 53) % 160;
    for (const [dx, dy, r] of [[0, 0, 26], [28, -8, 32], [58, 0, 24]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill(); }
  }
}

/** Unterwasser: tiefblau, Lichtstrahlen, Seegras und aufsteigende Blasen. */
function meerHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit) {
  const tiefe = Math.min(1, kamY / 900);
  const g = ctx.createLinearGradient(0, 0, 0, sichtH);
  g.addColorStop(0, tiefe > 0.5 ? '#14507a' : '#2a86c0'); g.addColorStop(1, '#0c2f52');
  ctx.fillStyle = g; ctx.fillRect(0, 0, sichtB, sichtH);
  ctx.fillStyle = 'rgba(190, 240, 255, .08)';
  for (let i = 0; i < 6; i++) {
    const x = ((i * 300 - kamX * 0.1 + Math.sin(zeit * 0.3 + i) * 30) % (sichtB + 400) + sichtB + 400) % (sichtB + 400) - 200;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 60, 0); ctx.lineTo(x + 200, sichtH); ctx.lineTo(x + 110, sichtH); ctx.closePath(); ctx.fill();
  }
  // Seegras (0.4)
  for (let i = 0; i < 12; i++) {
    const x = ((i * 173 - kamX * 0.4) % (sichtB + 100) + sichtB + 100) % (sichtB + 100) - 50;
    const basis = sichtH + 20 - ((kamY * 0.2) % 200);
    ctx.strokeStyle = i % 2 ? '#1f6b55' : '#2a8a62'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, basis);
    for (let k = 1; k <= 5; k++) ctx.lineTo(x + Math.sin(zeit * 1.4 + i + k * 0.8) * 10, basis - k * 34);
    ctx.stroke();
  }
  // Blasen
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2;
  for (let i = 0; i < 20; i++) {
    const x = ((i * 97 - kamX * 0.5) % (sichtB + 60) + sichtB + 60) % (sichtB + 60) - 30 + Math.sin(zeit * 2 + i) * 6;
    const y = sichtH - ((zeit * (30 + (i % 5) * 12) + i * 71) % (sichtH + 40));
    ctx.beginPath(); ctx.arc(x, y, 3 + (i % 4), 0, 7); ctx.stroke();
  }
}

/** Strand: warmer Himmel, Meer mit Wellen, ferne Sandburgen und Palmen. */
function strandHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit) {
  const himmel = ctx.createLinearGradient(0, 0, 0, sichtH);
  himmel.addColorStop(0, '#4fb0ff'); himmel.addColorStop(0.55, '#bfe9ff'); himmel.addColorStop(1, '#fff1cf');
  ctx.fillStyle = himmel; ctx.fillRect(0, 0, sichtB, sichtH);
  const sx = sichtB - 150;
  kreis(ctx, sx, 100, 46, '#ffd84a');
  ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(sx - 13, 87, 18, 0, 7); ctx.fill();
  const wv = kamX * 0.12 + zeit * 6;
  for (let i = Math.floor(wv / 560) - 1; i <= Math.floor((wv + sichtB) / 560) + 1; i++) wolke(ctx, i * 560 - wv + ((i * 137) % 200), 60 + ((i * 89) % 110), 0.7);
  // Meer: schmaler Streifen bis zur Düne, Horizont mit hellem Saum, eine ferne Insel
  const basisD = sichtH - 110 - kamY * 0.2;          // Dünenkante (wie unten)
  const meerY = basisD - 118;
  const m = ctx.createLinearGradient(0, meerY, 0, basisD + 10);
  m.addColorStop(0, '#7fd0f2'); m.addColorStop(0.35, '#45ade6'); m.addColorStop(1, '#2b8fd4');
  ctx.fillStyle = m; ctx.fillRect(0, meerY, sichtB, basisD - meerY + 60);
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(0, meerY - 1, sichtB, 3);
  // ferne Insel (bewegt sich kaum)
  const ix = ((sichtB * 0.3 - kamX * 0.04) % (sichtB + 600) + sichtB + 600) % (sichtB + 600) - 300;
  ctx.fillStyle = '#5bb5a6';
  ctx.beginPath(); ctx.moveTo(ix - 120, meerY + 2); ctx.quadraticCurveTo(ix - 40, meerY - 34, ix + 30, meerY - 22); ctx.quadraticCurveTo(ix + 90, meerY - 14, ix + 140, meerY + 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a9c8f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ix + 10, meerY - 26); ctx.quadraticCurveTo(ix + 14, meerY - 46, ix + 6, meerY - 60); ctx.stroke();
  ctx.fillStyle = '#4a9c8f';
  for (const w of [-0.4, 0.5, 1.6, 2.6]) { ctx.beginPath(); ctx.ellipse(ix + 6 + Math.cos(w) * 12, meerY - 62 + Math.sin(w) * 4, 13, 4, w * 0.6, 0, 7); ctx.fill(); }
  // Glitzern und sanfte Wellenstriche (weiter vorn größer und schneller)
  ctx.lineCap = 'round';
  for (let r = 0; r < 4; r++) {
    const y = meerY + 14 + r * 24, abstand = 120 + r * 50, laenge = 10 + r * 7;
    ctx.strokeStyle = `rgba(255,255,255,${0.35 + r * 0.12})`; ctx.lineWidth = 2 + r * 0.6;
    const vers = (kamX * (0.08 + r * 0.05) + zeit * (6 + r * 4)) % abstand;
    for (let i = -1; i < sichtB / abstand + 1; i++) {
      const x = i * abstand - vers + ((i * 53 + r * 37) % 60);
      const w = Math.sin(zeit * 1.6 + i * 1.3 + r) * 3;
      ctx.beginPath(); ctx.moveTo(x - laenge, y + w); ctx.quadraticCurveTo(x, y + w - 4, x + laenge, y + w); ctx.stroke();
    }
  }
  // ferne Sandburgen auf einer Düne (0.3)
  const v = kamX * 0.3, basis = sichtH - 110 - kamY * 0.2;
  ctx.fillStyle = '#efcf8e';
  ctx.beginPath(); ctx.moveTo(0, basis + 400);
  for (let x = 0; x <= sichtB + 20; x += 20) ctx.lineTo(x, basis - 18 * Math.sin((x + v) * 0.006));
  ctx.lineTo(sichtB + 20, basis + 400); ctx.closePath(); ctx.fill();
  // Schaum, wo das Meer an den Strand läuft
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const hub = Math.sin(zeit * 1.2) * 3;
  ctx.beginPath();
  for (let x = 0; x <= sichtB + 20; x += 20) {
    const y = basis - 18 * Math.sin((x + v) * 0.006) - 5 + hub + Math.sin(x * 0.05 + zeit * 2) * 1.5;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = Math.floor(v / 700) - 1; i < (v + sichtB) / 700 + 1; i++) {
    const x = i * 700 - v + ((i * 211) % 260);
    const by = basis - 18 * Math.sin((x + v) * 0.006) + 6;
    ctx.fillStyle = '#e2b971';
    ctx.fillRect(x - 60, by - 70, 120, 70);
    for (const tx of [-60, 30]) { ctx.fillRect(x + tx, by - 120, 30, 120); for (let z = 0; z < 3; z++) ctx.fillRect(x + tx + z * 11, by - 130, 8, 12); }
    for (let z = 0; z < 6; z++) ctx.fillRect(x - 60 + z * 21, by - 80, 13, 12);
    ctx.fillStyle = '#e8463b';
    ctx.beginPath(); ctx.moveTo(x - 45, by - 130); ctx.lineTo(x - 45, by - 155); ctx.lineTo(x - 25, by - 148); ctx.closePath(); ctx.fill();
  }
}

function tannenReihe(ctx, verschiebung, sichtB, basis, abstand, hoehe, farbe, saat) {
  ctx.fillStyle = farbe;
  ctx.fillRect(0, basis, sichtB, 600);
  for (let i = Math.floor(verschiebung / abstand) - 1; i < (verschiebung + sichtB) / abstand + 1; i++) {
    const x = i * abstand + ((i * 53 * saat) % 90) - verschiebung;
    const h = hoehe * (0.75 + ((i * 37 + saat) % 10) / 30);
    const b = h * 0.32;
    ctx.beginPath();
    ctx.moveTo(x, basis - h);
    for (let s = 1; s <= 4; s++) {
      const ty = basis - h + (h * s) / 4;
      ctx.lineTo(x + b * (s / 4) + 6, ty); ctx.lineTo(x + b * (s / 4) * 0.55, ty);
    }
    ctx.lineTo(x - b * 0.55, basis);
    for (let s = 4; s >= 1; s--) {
      const ty = basis - h + (h * s) / 4;
      ctx.lineTo(x - b * (s / 4) * 0.55, ty); ctx.lineTo(x - b * (s / 4) - 6, ty);
    }
    ctx.closePath(); ctx.fill();
  }
}

function wiesenHintergrund(ctx, kamX, kamY, sichtB, sichtH, zeit) {
  const himmel = ctx.createLinearGradient(0, 0, 0, sichtH);
  himmel.addColorStop(0, '#5cb8ff');
  himmel.addColorStop(0.65, '#bfe6ff');
  himmel.addColorStop(1, '#fff4d6');
  ctx.fillStyle = himmel;
  ctx.fillRect(0, 0, sichtB, sichtH);

  // Sonne mit langsam drehenden Strahlen
  const sx = sichtB - 140, sy = 110;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(zeit * 0.1);
  ctx.fillStyle = 'rgba(255, 236, 140, .45)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(10, -90); ctx.lineTo(-10, -90); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  kreis(ctx, sx, sy, 44, '#ffd84a');
  ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(sx - 12, sy - 12, 18, 0, 7); ctx.fill();

  // Wolken (Ebene 0.15)
  const wolkenAbstand = 520;
  const wv = kamX * 0.15 + zeit * 8;
  for (let i = Math.floor(wv / wolkenAbstand) - 1; i <= Math.floor((wv + sichtB) / wolkenAbstand) + 1; i++) {
    const x = i * wolkenAbstand - wv + ((i * 137) % 200);
    const y = 70 + ((i * 89) % 140);
    wolke(ctx, x, y, 0.8 + ((i * 31) % 5) / 10);
  }

  // Ferne Hügel (0.25) und nahe Hügel (0.5)
  huegel(ctx, kamX * 0.25, sichtB, sichtH - 150 - kamY * 0.1, 90, 0.004, '#9fd8a0', '#8cc88f', 1);
  huegel(ctx, kamX * 0.5, sichtB, sichtH - 90 - kamY * 0.2, 70, 0.007, '#6cc069', '#5aae58', 2);
}

function wolke(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(-40, 8, 24, Math.PI * 0.5, Math.PI * 1.5);
  ctx.arc(-14, -12, 28, Math.PI, Math.PI * 1.9);
  ctx.arc(22, -8, 30, Math.PI * 1.2, Math.PI * 2);
  ctx.arc(48, 10, 22, Math.PI * 1.5, Math.PI * 0.5);
  ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(80, 110, 160, .35)'; ctx.stroke();
  ctx.fillStyle = '#e4f1ff';
  ctx.beginPath(); ctx.ellipse(4, 24, 50, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function huegel(ctx, verschiebung, sichtB, basis, hoehe, frequenz, farbe, punkte, saat) {
  ctx.beginPath();
  ctx.moveTo(0, basis + 400);
  for (let x = 0; x <= sichtB + 20; x += 20) {
    const wx = x + verschiebung;
    const y = basis - hoehe * (0.55 + 0.3 * Math.sin(wx * frequenz + saat) + 0.15 * Math.sin(wx * frequenz * 2.7 + saat * 3));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(sichtB + 20, basis + 400);
  ctx.closePath();
  ctx.fillStyle = farbe; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(40, 80, 50, .35)'; ctx.stroke();
  // Büsche/Punkte auf den Hügeln
  ctx.fillStyle = punkte;
  const abstand = 90;
  for (let i = Math.floor(verschiebung / abstand); i < (verschiebung + sichtB) / abstand + 1; i++) {
    const wx = i * abstand + ((i * 53) % 40);
    const x = wx - verschiebung;
    const y = basis - hoehe * (0.55 + 0.3 * Math.sin(wx * frequenz + saat) + 0.15 * Math.sin(wx * frequenz * 2.7 + saat * 3));
    ctx.beginPath(); ctx.arc(x, y + 30 + ((i * 17) % 30), 9 + (i % 3) * 3, 0, Math.PI * 2); ctx.fill();
  }
}

/** Ziel-Fahne. hoch: 0 = unten am Mast, 1 = ganz oben (wird beim Erreichen hochgezogen). */
export function zeichneZiel(ctx, ziel, zeit, hoch = 0) {
  const { x, y } = ziel;
  glied(ctx, x, y, x, y - 240, 7, '#e9edf3');
  kreis(ctx, x, y - 246, 9, '#ffc928');
  rundesRechteck(ctx, x - 22, y - 14, 44, 16, 4); fuelle(ctx, '#a5aec0');
  const fy = y - 60 - 168 * hoch;
  ctx.beginPath();
  ctx.moveTo(x + 4, fy);
  for (let i = 0; i <= 8; i++) {
    const px = x + 4 + i * 8;
    ctx.lineTo(px, fy + Math.sin(zeit * 6 - i * 0.7) * 4 * (i / 8));
  }
  for (let i = 8; i >= 0; i--) {
    const px = x + 4 + i * 8;
    ctx.lineTo(px, fy + 42 + Math.sin(zeit * 6 - i * 0.7) * 4 * (i / 8));
  }
  ctx.closePath();
  fuelle(ctx, '#3fb85a');
  ctx.font = '700 24px Fredoka, ui-rounded, system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff'; ctx.fillText('★', x + 36, fy + 22);
  if (hoch >= 1) {                                   // oben angekommen: kleine Glitzersterne
    ctx.fillStyle = '#ffc928';
    for (let i = 0; i < 5; i++) {
      const w = zeit * 2 + i * 1.26;
      ctx.fillText('✦', x + 36 + Math.cos(w) * 52, fy + 20 + Math.sin(w) * 30);
    }
  }
}

/** Kletterseil: eingerollt unter einem Haken – oder heruntergefallen bis zum Boden. */
export function zeichneSeil(ctx, s, zeit) {
  const { x, oben } = s;
  // Holzbalken mit Haken
  rundesRechteck(ctx, x - 22, oben - 12, 44, 12, 4); fuelle(ctx, '#9a6a3c');
  ctx.strokeStyle = UMRISS; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, oben + 4, 5, Math.PI, 0, true); ctx.stroke();
  if (!s.offen) {
    // Aufgerolltes Seil, mit einer roten Schnur am Haken festgebunden – Schnur durchtrennen, dann rollt es ab
    const w = Math.sin(zeit * 2) * 2;
    glied(ctx, x, oben, x + w, oben + 14, 4, '#d9b27a');
    ctx.save(); ctx.translate(x + w, oben + 30);
    ellipse(ctx, 0, 0, 16, 18, '#d9b27a');
    ctx.strokeStyle = '#a8793d'; ctx.lineWidth = 2.5;
    for (const r of [11, 6]) { ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.1, 0, 0, 7); ctx.stroke(); }
    // Schnur: einmal um die Rolle und hoch zum Haken, mit Schleife
    ctx.strokeStyle = UMRISS; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(-17, 2); ctx.quadraticCurveTo(0, 8, 17, 2); ctx.stroke();
    ctx.strokeStyle = '#e8463b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-17, 2); ctx.quadraticCurveTo(0, 8, 17, 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -10); ctx.quadraticCurveTo(14, -22, 4, -26); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-6, 6, 4, 3, 0.4, 0, 7); ctx.stroke();
    ctx.restore();
    return;
  }
  if (s.schnitt > 0) {
    // Die durchgeschnittene Schnur fällt in zwei Stücken herunter
    const t = 1 - s.schnitt / 0.6;
    ctx.save(); ctx.globalAlpha = 1 - t; ctx.strokeStyle = '#e8463b'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const r of [-1, 1]) {
      const sx = x + r * (14 + t * 30), sy = oben + 32 + t * t * 160;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + r * 8, sy + 6, sx + r * 4, sy + 16); ctx.stroke();
    }
    ctx.restore();
  }
  const ende = oben + s.laenge;
  ctx.strokeStyle = UMRISS; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, oben); ctx.lineTo(x + Math.sin(zeit * 1.5) * 2, ende); ctx.stroke();
  ctx.strokeStyle = '#d9b27a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, oben); ctx.lineTo(x + Math.sin(zeit * 1.5) * 2, ende); ctx.stroke();
  ctx.strokeStyle = '#a8793d'; ctx.lineWidth = 2;
  for (let y = oben + 10; y < ende - 4; y += 16) { ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x + 3, y + 6); ctx.stroke(); }
}

/** Ausrüstungs-Ständer: kleiner Holzständer, darüber schwebt Schwert (Rüstung) oder Bogen.
 *  hat = Held hat das schon (dann nur blass zu sehen). */
export function zeichneStation(ctx, st, zeit, hat, zeichneGegenstand) {
  const { x, y } = st;
  rundesRechteck(ctx, x - 22, y - 14, 44, 14, 4); fuelle(ctx, '#9a6a3c');
  rundesRechteck(ctx, x - 6, y - 30, 12, 18, 3); fuelle(ctx, '#b47c45');
  rundesRechteck(ctx, x - 16, y - 34, 32, 7, 3); fuelle(ctx, '#c98a4b');
  const wachsen = st.neu > 0 ? 1 - st.neu / 0.5 : 1;
  ctx.save();
  ctx.globalAlpha = hat ? 0.3 : 1;
  ctx.translate(x, y - 58 + Math.sin(zeit * 2.5 + x) * 3);
  ctx.scale(wachsen, wachsen);
  if (!hat) { ctx.fillStyle = 'rgba(255,240,150,.35)'; ctx.beginPath(); ctx.arc(0, 0, 24 + Math.sin(zeit * 4) * 2, 0, 7); ctx.fill(); }
  zeichneGegenstand(ctx, st.art, 0, 0, zeit);
  ctx.restore();
}

/** Zielscheibe an der Wand: Ein Pfeil hinein lässt das Seil fallen. */
export function zeichneScheibe(ctx, z, zeit) {
  ctx.save(); ctx.translate(z.x, z.y);
  if (z.getroffen) ctx.rotate(0.25);
  for (const [r, f] of [[19, '#fff'], [14, '#e8463b'], [9, '#fff'], [4, '#e8463b']]) kreis(ctx, 0, 0, r, f, r === 19);
  if (!z.getroffen && Math.sin(zeit * 3) > 0.6) { ctx.strokeStyle = 'rgba(255,230,120,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.stroke(); }
  if (z.getroffen) glied(ctx, -18, 4, 2, 0, 3, '#a9672e');
  ctx.restore();
}

/** Dornenhecke, die die Arena schließt. */
export function zeichneHecke(ctx, x, boden, hoehe, zeit) {
  for (let i = 0; i < hoehe; i += 34) {
    const wackeln = Math.sin(zeit * 3 + i) * 2;
    kreis(ctx, x + wackeln, boden - i - 18, 22, i % 68 ? '#2f7d3a' : '#3a8f45');
    ctx.fillStyle = '#e8463b';
    ctx.beginPath(); ctx.arc(x + wackeln + 8, boden - i - 26, 4, 0, 7); ctx.fill();
  }
}
