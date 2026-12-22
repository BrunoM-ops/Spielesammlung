// ============================================================
//  DARTS – Bilder: Wand, Scheibe, Pfeile in drei Optiken
//    comic  buntes Jahrmarkt-Zelt        edel  Holzwand im Lampenlicht
//    dos    EGA-Farben auf Schwarz
//  Alles wird gezeichnet, keine Bilddateien nötig.
// ============================================================

import { merkBild, holz } from '../../js/minispiele/rahmen.js';
import { ZAHLEN, BULL, BULL_RING, DREI, DOPPEL } from './regeln.js';

export const RAND = 222;           // Außenrand der Scheibe (mit Zahlen) in mm
const FARBEN = {
  comic: { felder: ['#fff3d1', '#5a3f9e'], ringe: ['#3ec98a', '#ff5d7d'], rand: '#2b1d4a', zahl: '#ffffff', draht: '#2b1d4a', linie: 2.2, bull: '#ffd23f', bullRing: '#ff5d7d' },
  edel: { felder: ['#e9d9b2', '#1b1714'], ringe: ['#1f6b46', '#a5272b'], rand: '#120f0d', zahl: '#ecdcb8', draht: '#b9b2a2', linie: 1, bull: '#a5272b', bullRing: '#1f6b46' },
  dos: { felder: ['#aaaaaa', '#000000'], ringe: ['#00aa00', '#aa0000'], rand: '#0000aa', zahl: '#ffff55', draht: '#ffffff', linie: 1.3, bull: '#ff5555', bullRing: '#55ff55' },
};
const PFEIL = { comic: ['#ff6fa5', '#4cc3ff'], edel: ['#b3262a', '#2c5c9e'], dos: ['#ff55ff', '#55ffff'] };

const wand = merkBild(), scheibe = merkBild();

export function zeichneWand(g, optik, bw, bh, mitte) {
  const bild = wand(`${optik}|${bw}|${bh}|${mitte.x}|${mitte.y}`, bw, bh, optik === 'dos' ? 0.5 : 1, (c) => {
    if (optik === 'comic') {
      const r = Math.hypot(bw, bh);
      for (let i = 0; i < 24; i++) {
        c.fillStyle = i % 2 ? '#ffe3a3' : '#ffcf70';
        c.beginPath();
        c.moveTo(mitte.x, mitte.y);
        c.arc(mitte.x, mitte.y, r, (i / 24) * 2 * Math.PI, ((i + 1.02) / 24) * 2 * Math.PI);
        c.fill();
      }
    } else if (optik === 'edel') {
      const b = 128;
      for (let x = 0, i = 0; x < bw; x += b, i++) {
        holz(c, x, 0, b, bh, ['#5b3a21', '#533419', '#613f25'][i % 3], 11 + i * 7);
        c.fillStyle = 'rgba(0,0,0,.45)';
        c.fillRect(x, 0, 2, bh);
      }
      const l = c.createRadialGradient(mitte.x, mitte.y * 0.7, 60, mitte.x, mitte.y, Math.max(bw, bh) * 0.68);
      l.addColorStop(0, 'rgba(255,205,130,.28)');
      l.addColorStop(0.4, 'rgba(60,30,10,.1)');
      l.addColorStop(1, 'rgba(8,3,0,.88)');
      c.fillStyle = l;
      c.fillRect(0, 0, bw, bh);
    } else {
      c.fillStyle = '#000';
      c.fillRect(0, 0, bw, bh);
      c.fillStyle = '#0000aa';
      for (let y = 0; y < bh; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < bw; x += 8) c.fillRect(x, y, 2, 2);
    }
  });
  g.drawImage(bild, 0, 0, bw, bh);
}

function ringStueck(c, innen, aussen, i) {
  const a = ((i * 18 - 9 - 90) * Math.PI) / 180, b = ((i * 18 + 9 - 90) * Math.PI) / 180;
  c.beginPath();
  c.arc(0, 0, aussen, a, b);
  c.arc(0, 0, innen, b, a, true);
  c.closePath();
}

/** s = Pixel pro Millimeter; der Nullpunkt der Leinwand liegt auf der Scheibenmitte. */
export function zeichneScheibe(g, optik, s, mass) {
  const px = RAND * 2.14;
  const bild = scheibe(`${optik}|${s}|${mass}`, px, px, s * mass, (c) => {
    const f = FARBEN[optik];
    c.translate(px / 2, px / 2);
    if (optik !== 'dos') {
      c.fillStyle = optik === 'edel' ? 'rgba(0,0,0,.4)' : 'rgba(43,29,74,.28)';
      c.beginPath();
      c.arc(4, 9, RAND, 0, 7);
      c.fill();
    }
    c.fillStyle = f.rand;
    c.beginPath();
    c.arc(0, 0, RAND, 0, 7);
    c.fill();
    if (optik === 'edel') {
      c.lineWidth = 5; c.strokeStyle = '#8a6a35'; c.stroke();
      c.lineWidth = 1.5; c.strokeStyle = '#e0bb72'; c.stroke();
    } else if (optik === 'comic') {
      c.lineWidth = 5; c.strokeStyle = '#ffd23f'; c.beginPath(); c.arc(0, 0, RAND - 6, 0, 7); c.stroke();
    } else { c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); }

    c.strokeStyle = f.draht;
    c.lineWidth = f.linie;
    for (let i = 0; i < 20; i++) {
      for (const [innen, aussen, farbe] of [
        [BULL_RING, DREI[0], f.felder[(i + 1) % 2]], [DREI[0], DREI[1], f.ringe[(i + 1) % 2]],
        [DREI[1], DOPPEL[0], f.felder[(i + 1) % 2]], [DOPPEL[0], DOPPEL[1], f.ringe[(i + 1) % 2]]]) {
        ringStueck(c, innen, aussen, i);
        c.fillStyle = farbe;
        c.fill();
        c.stroke();
      }
    }
    for (const [r, farbe] of [[BULL_RING, f.bullRing], [BULL, f.bull]]) {
      c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = farbe; c.fill(); c.stroke();
    }
    c.fillStyle = f.zahl;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${optik === 'dos' ? 27 : 25}px ${{ comic: '"Avenir Next Rounded","Arial Rounded MT Bold",system-ui,sans-serif', edel: 'Georgia,serif', dos: '"Courier New",monospace' }[optik]}`;
    ZAHLEN.forEach((z, i) => {
      const w = (i * 18 * Math.PI) / 180;
      c.fillText(z, Math.sin(w) * 191, -Math.cos(w) * 191 + 1);
    });
    if (optik === 'edel') {
      const l = c.createRadialGradient(-50, -90, 10, 0, 0, RAND);
      l.addColorStop(0, 'rgba(255,235,190,.14)');
      l.addColorStop(1, 'rgba(0,0,0,.24)');
      c.fillStyle = l;
      c.beginPath(); c.arc(0, 0, RAND - 3, 0, 7); c.fill();
    }
  });
  const b = px * s;
  g.drawImage(bild, -b / 2, -b / 2, b, b);
}

/** Gesuchtes Feld leuchten lassen. zahl 0 = der ganze Ring, faktor 1 = ganzes Feld. */
export function zeichneZiel(g, optik, zahl, faktor, uhr) {
  g.save();
  g.globalAlpha = optik === 'dos' ? (uhr % 0.8 < 0.5 ? 0.85 : 0.25) : 0.38 + 0.22 * Math.sin(uhr * 4);
  g.fillStyle = g.strokeStyle = { comic: '#ffe95c', edel: '#ffd27a', dos: '#ffff55' }[optik];
  g.lineWidth = 5;
  if (zahl === 25) {
    g.beginPath(); g.arc(0, 0, faktor === 2 ? BULL : BULL_RING, 0, 7);
    g.lineWidth = 4; g.stroke(); g.globalAlpha *= 0.6; g.fill();
  } else {
    const [a, b] = faktor === 3 ? DREI : faktor === 2 ? DOPPEL : [BULL_RING, DOPPEL[1]];
    if (zahl === 0) {
      g.beginPath();
      g.arc(0, 0, b, 0, 2 * Math.PI);
      g.moveTo(a, 0);
      g.arc(0, 0, a, 0, 2 * Math.PI, true);
      g.lineWidth = 2;
    } else ringStueck(g, a, b, ZAHLEN.indexOf(zahl));
    g.fill();
    g.globalAlpha = Math.min(1, g.globalAlpha * 1.7);
    g.stroke();
  }
  g.restore();
}

/** Ein Pfeil, Spitze bei (0, 0). neigung: kleine Schräglage, gross: Vergrößerung im Flug. */
export function zeichnePfeil(g, optik, spieler, neigung = 0, gross = 1) {
  const farbe = PFEIL[optik][spieler % 2];
  const linie = optik === 'comic' ? '#2b1d4a' : optik === 'edel' ? 'rgba(0,0,0,.55)' : '#000';
  g.save();
  g.scale(gross, gross);
  if (optik !== 'dos') {
    g.save();
    g.rotate(neigung + 0.45);
    g.strokeStyle = 'rgba(0,0,0,.25)';
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(1, 5); g.lineTo(1, 50); g.stroke();
    g.restore();
  }
  g.rotate(neigung);
  g.lineJoin = 'round';
  const teil = (punkte, fuell, breit = optik === 'comic' ? 2 : 1) => {
    g.beginPath();
    punkte.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = fuell; g.fill();
    g.strokeStyle = linie; g.lineWidth = breit; g.stroke();
  };
  teil([[-0.9, 12], [0.9, 12], [0.5, 0], [-0.5, 0]], '#d8d8d8', 0.6);
  teil([[-3, 11], [3, 11], [3.4, 31], [-3.4, 31]], optik === 'edel' ? '#c79b45' : optik === 'comic' ? '#ffd23f' : '#ffffff');
  if (optik !== 'dos') {
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1;
    for (let y = 15; y < 30; y += 4) { g.beginPath(); g.moveTo(-3, y); g.lineTo(3, y); g.stroke(); }
  }
  teil([[-1.5, 31], [1.5, 31], [1.5, 42], [-1.5, 42]], '#333');
  teil([[0, 39], [-11, 49], [-11, 64], [0, 58]], farbe);
  teil([[0, 39], [11, 49], [11, 64], [0, 58]], farbe);
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.fillRect(-1, 41, 2, 17);
  g.restore();
}

/** Fadenkreuz mit Streukreis: Der Pfeil landet irgendwo im Kreis.
 *  genau: Kreis ist ganz klein · ruhig: es wird noch nicht gehalten */
export function zeichneFadenkreuz(g, optik, radius, { genau = false, ruhig = false } = {}) {
  const f = genau ? { comic: '#12b76a', edel: '#7be08f', dos: '#55ff55' }[optik] : { comic: '#ff2f6d', edel: '#ffd98a', dos: '#ffff55' }[optik];
  const unter = optik === 'comic' ? '#fff' : 'rgba(0,0,0,.75)';
  g.save();
  g.beginPath();
  g.arc(0, 0, radius, 0, 7);
  const alpha = g.globalAlpha;
  g.globalAlpha = alpha * (ruhig ? 0.1 : 0.2);
  g.fillStyle = f;
  g.fill();
  g.globalAlpha = alpha * (ruhig ? 0.6 : 1);
  if (ruhig) g.setLineDash([9, 7]);
  for (const [farbe, breit] of [[unter, 5], [f, 2.4]]) { g.strokeStyle = farbe; g.lineWidth = breit; g.stroke(); }
  g.setLineDash([]);
  g.globalAlpha = alpha;
  // Kreuz in der Mitte, die Striche bleiben auch beim kleinsten Kreis sichtbar
  const innen = Math.min(radius, 9) + 2;
  for (const [farbe, breit] of [[unter, 5], [f, 2.4]]) {
    g.strokeStyle = farbe;
    g.lineWidth = breit;
    g.beginPath();
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x * innen, y * innen); g.lineTo(x * (innen + 10), y * (innen + 10)); }
    g.stroke();
  }
  g.fillStyle = f;
  g.beginPath(); g.arc(0, 0, 1.8, 0, 7); g.fill();
  g.restore();
}
