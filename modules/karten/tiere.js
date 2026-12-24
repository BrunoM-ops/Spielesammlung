// ============================================================
//  ZOOTIERE für die Comic-Karten (alles eigene Zeichnungen als SVG)
//    Könige = Löwenfamilie:  Kreuz Baby, Pik Mama, Herz Papa, Karo Opa
//    Damen  = vier Giraffen: Kreuz Baskenmütze, Pik Perlen, Herz Sonnenhut, Karo Sonnenbrille
//    Buben  = Tigerfamilie:  Kreuz Baby, Pik Mama, Herz Papa, Karo großer Bruder
//  Zeichenfläche: 100 breit, 104 hoch. Der Kopf sitzt etwa bei (50, 48).
// ============================================================

const L = '#2b1d4a';           // Umrisslinie wie in den anderen Comic-Spielen
const strich = (b = 2.6) => `stroke="${L}" stroke-width="${b}" stroke-linecap="round" stroke-linejoin="round"`;
const kreis = (x, y, r, f, b = 2.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${b ? strich(b) : ''}/>`;
const oval = (x, y, rx, ry, f, b = 2.6, dreh = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${b ? strich(b) : ''}${dreh ? ` transform="rotate(${dreh} ${x} ${y})"` : ''}/>`;
const form = (d, f, b = 2.6) => `<path d="${d}" fill="${f}" ${b ? strich(b) : ''}/>`;
const linie = (d, b = 2.4) => form(d, 'none', b);
const spiegel = (s) => `${s}<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;

// ---------- Gesichter ----------
const augen = (y, ab, r = 3.6) => spiegel(`${kreis(50 - ab, y, r, L, 0)}${kreis(50 - ab + 1.2, y - 1.4, r * 0.38, '#fff', 0)}`);
const zuAugen = (y, ab) => spiegel(linie(`M${50 - ab - 4} ${y} q4 -5 8 0`));
const wimpern = (y, ab) => spiegel(linie(`M${50 - ab - 3.4} ${y - 1.6} l-3.6 -2 M${50 - ab - 1.8} ${y - 3.4} l-2.4 -3`, 1.8));
const backen = (y, ab, f = '#ff8fa3') => spiegel(`<ellipse cx="${50 - ab}" cy="${y}" rx="4.4" ry="2.9" fill="${f}" opacity=".7"/>`);
const schnute = (y, f = '#fff6e3', zunge = false) => `
  ${zunge ? form(`M46.5 ${y + 6} q3.5 9 7 0z`, '#ff7d92', 2) : ''}
  <ellipse cx="44.8" cy="${y + 2}" rx="7" ry="5.6" fill="${f}"/><ellipse cx="55.2" cy="${y + 2}" rx="7" ry="5.6" fill="${f}"/>
  ${linie(`M50 ${y} v3.4 M50 ${y + 3.4} q-3.6 5 -8 1.6 M50 ${y + 3.4} q3.6 5 8 1.6`, 2.2)}
  ${form(`M45.6 ${y - 3.6} q4.4 -2.4 8.8 0 q-.8 4.4 -4.4 5 q-3.6 -.6 -4.4 -5z`, '#7a3b3b', 1.8)}`;
const schnuller = (y, f) => `${oval(50, y, 8, 5.4, f, 2.2)}${kreis(50, y + 1, 3.4, '#fff', 2)}`;
const krone = (x, y, m = 1, dreh = 0) => `<g transform="translate(${x} ${y}) rotate(${dreh}) scale(${m})">
  ${form('M-15 0 L-18 -15 L-8.5 -7.5 L0 -19 L8.5 -7.5 L18 -15 L15 0 q-15 4 -30 0z', '#ffd23f', 2.6 / m)}
  ${kreis(-18, -15.5, 2.2, '#ff6fa5', 1.8)}${kreis(0, -19.5, 2.5, '#4cc3ff', 1.8)}${kreis(18, -15.5, 2.2, '#ff6fa5', 1.8)}
  ${oval(0, -3.6, 2.4, 2, '#e5304f', 1.4)}</g>`;
const mantel = (f, kragen = '#fff') => `
  ${form('M9 106 q2 -28 24 -32 h34 q22 4 24 32z', f)}
  ${form('M28 77 q22 16 44 0 l3 8 q-25 18 -50 0z', kragen, 2.4)}`;
const tupfen = (pkt) => pkt.map(([x, y]) => `<path d="M${x} ${y} l1.4 3 h-2.8z" fill="${L}"/>`).join('');
const HERMELIN = tupfen([[33, 83.5], [41.5, 87.5], [50, 89], [58.5, 87.5], [67, 83.5]]);

// ---------- Löwen ----------
function maehne(f, dunkel, r = 30, zacken = 13) {
  let d = '';
  for (let i = 0; i <= zacken; i++) {
    const w = (i / zacken) * Math.PI * 2 - Math.PI / 2, x = 50 + Math.cos(w) * r, y = 49 + Math.sin(w) * r * 0.94;
    const b = r * 0.245 * (13 / zacken);
    d += i ? `A${b.toFixed(1)} ${b.toFixed(1)} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return form(`${d}z`, f) + `<circle cx="50" cy="50" r="${r * 0.84}" fill="${dunkel}" opacity=".45"/>`;
}
const loewenKopf = (fell = '#ffc65c', ohr = '#ffe1a6', r = 21) => `
  ${spiegel(kreis(50 - r * 0.84, 50 - r * 0.78, 6.4, fell) + kreis(50 - r * 0.84, 50 - r * 0.78, 2.8, ohr, 0))}
  ${oval(50, 51, r, r * 0.92, fell)}`;

const loewen = {
  herz: () => `${mantel('#e5304f')}${HERMELIN}${maehne('#c9641f', '#8f3f12', 32)}${loewenKopf()}
    ${augen(47, 9)}${backen(56, 14.5)}${schnute(56, undefined, true)}
    ${spiegel(linie('M36.5 39.5 q4 -3 8 -1', 2.6))}${krone(50, 25, 1)}`,
  karo: () => `${mantel('#ff9d2e')}${HERMELIN}${maehne('#e8e4ee', '#b9b2c9', 32)}${loewenKopf('#f3c77a', '#ffe9c4')}
    ${augen(48, 9, 3)}${backen(57, 15)}${schnute(56)}
    ${spiegel(form('M49 58.5 q-6 -3 -14 1 q-3 2 -6 0 q3 7 10 6 q7 -1 10 -7z', '#fff', 2.2))}
    ${spiegel(`<circle cx="41" cy="48" r="7.6" fill="#fff" fill-opacity=".35" ${strich(2.4)}/>${form('M33 38.5 q5 -5 12 -1.5 q-5 .5 -11 4z', '#fff', 2)}`)}${linie('M48.4 47 q1.6 -1.4 3.2 0', 2.2)}
    ${krone(50, 25, 0.95)}`,
  pik: () => `${mantel('#6a5bd6')}${HERMELIN}${loewenKopf('#ffd27a', '#ffb3a0', 24)}
    ${form('M35 33 q6 -9 15 -8 q9 -1 15 8 q-7 -3 -11 0 q-4 -4 -8 0 q-4 -3 -11 0z', '#e79a35', 2.2)}
    ${augen(48, 10, 3.8)}${wimpern(48, 10)}${backen(57, 16)}${schnute(57)}
    ${krone(50, 26.5, 0.85)}${spiegel(kreis(27, 60, 2.8, '#4cc3ff', 2))}
    ${kreis(50, 90, 4, '#ffd23f', 2.2)}`,
  kreuz: () => `${form('M22 106 q1 -24 18 -28 h20 q17 4 18 28z', '#4fc08a')}${form('M34 78 q16 13 32 0 l3 8 q-19 14 -38 0z', '#fff', 2.4)}${tupfen([[40, 85], [50, 88], [60, 85]])}
    ${loewenKopf('#ffd98c', '#ffb3a0', 26)}
    ${augen(53, 11, 5)}${backen(62, 18)}${schnute(61)}
    ${form('M42 31 q1 -8 6 -9 q-1 4 2 5 q2 -5 7 -4 q-3 3 1 8z', '#e79a35', 2.2)}
    ${krone(56, 30, 1.12, 11)}`,
};

// ---------- Tiger ----------
const ORANGE = '#ff9a3d';
const tigerKopf = (r = 24, fell = ORANGE) => `
  ${spiegel(kreis(50 - r * 0.76, 50 - r * 0.72, r * 0.32, fell) + kreis(50 - r * 0.76, 50 - r * 0.72, r * 0.15, '#ffd9c2', 0))}
  ${oval(50, 51, r, r * 0.9, fell)}
  ${spiegel(`<path d="M${50 - r + 1} 57 q${r * 0.22} -7 ${r * 0.5} -3 q3 9 ${r * 0.42} 15 q-${r * 0.62} 4 -${r * 0.92} -12z" fill="#fff6e3"/>
    ${form(`M${50 - r + 0.6} 48 l7 1.6 l-7 2.4z M${50 - r + 1.4} 57 l7.4 -.8 l-6 4.2z`, L, 1)}`)}
  ${form(`M50 ${51 - r * 0.9} l-2.4 0 l2.4 9 l2.4 -9z M44 ${52 - r * 0.88} l-2 .6 l3.4 6 l.8 -6.4z M56 ${52 - r * 0.88} l2 .6 l-3.4 6 l-.8 -6.4z`, L, 1)}`;
const wams = (f, g) => `${form('M11 106 q2 -26 23 -30 h32 q21 4 23 30z', f)}
  ${form('M36 76 L50 94 L64 76 q-14 7 -28 0z', g, 2.4)}`;
const feder = (x, y, f, dreh = 0) => `<g transform="translate(${x} ${y}) rotate(${dreh})">${form('M0 0 q-7 -12 3 -23 q8 10 -3 23z', f, 2.2)}${linie('M0 0 q3 -8 2.4 -17', 1.6)}</g>`;

const tiger = {
  herz: () => `${wams('#e5304f', '#ffd23f')}${tigerKopf(25)}
    ${augen(49, 10, 3.7)}${backen(59, 16)}${schnute(59)}
    ${spiegel(form('M49.5 61 q-6 -3 -11 1 q-5 3 -9 -1 q0 8 9 7 q8 -1 11 -7z', '#7a3b1c', 2))}
    ${feder(70, 28, '#4cc3ff', 28)}${form('M24 31 q3 -16 26 -16 q23 0 26 16 q-26 -8 -52 0z', '#b3203c')}${form('M22 33 q28 -9 56 0 l-1 -5.4 q-27 -8 -54 0z', '#ffd23f', 2.4)}`,
  pik: () => `${wams('#4a6fe0', '#ffc2dc')}${tigerKopf(24)}
    ${augen(49, 10, 3.8)}${wimpern(49, 10)}${backen(59, 16)}${schnute(58)}
    <g transform="translate(66 28) rotate(18)">${form('M0 0 q-14 -12 -15 0 q1 12 15 0z M0 0 q14 -12 15 0 q-1 12 -15 0z', '#ff6fa5', 2.4)}${kreis(0, 0, 3.6, '#ffd23f', 2)}</g>
    ${[[38, 80], [44, 84], [50, 85.5], [56, 84], [62, 80]].map(([x, y]) => kreis(x, y, 2.7, '#fff', 1.8)).join('')}`,
  karo: () => `${wams('#ff9d2e', '#4cc3ff')}${linie('M50 94 v12', 2.4)}${tigerKopf(24)}
    ${augen(50, 10, 3.8)}${backen(59, 16)}${schnute(58, undefined, true)}
    ${form('M27 36 q0 -20 23 -20 q23 0 23 20 q-23 -7 -46 0z', '#2fb5a8')}${form('M50 32.5 q22 -2 33 7 q-14 0 -33 -1z', '#1f8f86', 2.4)}${kreis(50, 16, 2.6, '#ffd23f', 2)}
    ${linie('M39 18.6 q-3 7 -2.6 13.6 M61 18.6 q3 7 2.6 14', 1.8)}`,
  kreuz: () => `${form('M23 106 q1 -22 17 -26 h20 q16 4 17 26z', '#4fc08a')}${form('M36 79 q14 9 28 0 l2 16 q-16 7 -32 0z', '#fff', 2.4)}
    <path d="M50 90 c-6 -3 -4 -7 -1.8 -7 c1 0 1.8 .8 1.8 1.6 c0 -.8 .8 -1.6 1.8 -1.6 c2.2 0 4.2 4 -1.8 7z" fill="#ff6fa5"/>
    ${tigerKopf(27, '#ffb05c')}
    ${augen(51, 11.5, 5)}${backen(61, 19)}${form('M46 54.5 q4 -2 8 0 q-1 3.6 -4 4 q-3 -.4 -4 -4z', '#7a3b3b', 1.8)}${schnuller(65, '#4cc3ff')}
    ${form('M44 28 q-2 -10 5 -12 q-1 5 3 5 q3 -4 7 -2 q-5 3 -3 9z', '#ffb05c', 2.2)}`,
};

// ---------- Giraffen ----------
const GELB = '#ffd76b', FLECK = '#c77b30';
const giraffe = (kleid, extraHals = '') => `
  ${form('M12 106 q3 -20 25 -24 h26 q22 4 25 24z', kleid)}
  ${form('M39.5 48 L36.5 86 q13.5 8 27 0 L60.5 48z', GELB)}
  <g fill="${FLECK}"><path d="M41 63 l6 -1.5 l1 6 l-7.5 1.5z M52 66 l7 -2 l1.8 6.5 l-7 1.5z M40.5 74 l7.5 -1 l.5 7 l-8.5 -.5z M52.5 77 l8 -2.5 l.8 7 l-7.5 1.5z"/></g>
  ${extraHals}
  ${spiegel(`${linie('M43 24 L41 13.5', 5)}<path d="M43 24 L41 13.5" stroke="${GELB}" stroke-width="2.2"/>${kreis(40.7, 12, 3.5, '#8a4b22', 2.2)}
    ${oval(28, 33, 9, 4.6, GELB, 2.4, 18)}${oval(28.5, 33.2, 5, 2, '#ffb3a0', 0, 18)}`)}
  ${form('M50 20 q18 0 18 17 q0 7 -4 12 q1 14 -14 14 q-15 0 -14 -14 q-4 -5 -4 -12 q0 -17 18 -17z', GELB)}
  <path d="M46 22 q4 -1.5 8 0 l-1.5 7 h-5z M35.5 28 q2 -4 5 -4.5 l1 5 l-5 3z M64.5 28 q-2 -4 -5 -4.5 l-1 5 l5 3z" fill="${FLECK}"/>
  <ellipse cx="50" cy="54" rx="13" ry="8" fill="#fff0c9"/>
  ${spiegel(oval(45.5, 51.5, 1.4, 1.9, '#7a3b3b', 0))}
  ${linie('M43 56.5 q7 5.5 14 0', 2.3)}${backen(50, 14.5)}`;
const lippen = form('M45 56.5 q2.5 -2.4 5 -.8 q2.5 -1.6 5 .8 q-5 5.5 -10 0z', '#ff5d7e', 1.8);
const blume = (x, y, m, f, mitte = '#ffd23f') => `<g transform="translate(${x} ${y}) scale(${m})">${[0, 72, 144, 216, 288].map((w) => `<g transform="rotate(${w})">${oval(0, -5, 3.6, 4.6, f, 1.8)}</g>`).join('')}${kreis(0, 0, 3.2, mitte, 1.8)}</g>`;

const giraffen = {
  herz: () => `${giraffe('#e5304f')}${augen(39, 10)}${wimpern(39, 10)}
    ${form('M33 24 q1 -17 17 -17 q16 0 17 17 q-17 5 -34 0z', '#fff1b8')}${oval(50, 25, 34, 6.5, '#fff1b8')}
    <path d="M33.5 19 q16.5 6 33 0 l.6 4.6 q-17 5 -34 0z" fill="#e5304f"/>${blume(66, 19, 1.05, '#ff8fb8')}
    ${blume(50, 90, 0.9, '#fff')}`,
  karo: () => `${giraffe('#ff9d2e')}
    ${form('M31 36 q-2 -22 19 -22 q21 0 19 22 q-3 -13 -19 -13 q-16 0 -19 13z', '#2fb5a8')}
    ${[[39, 21], [50, 18], [61, 21]].map(([x, y]) => kreis(x, y, 1.9, '#fff', 0)).join('')}
    ${spiegel(form('M31.5 35 q9 -3.5 17 0 q1 10 -7.5 10.5 q-9 0 -9.5 -10.5z', '#3b2a63') + linie('M36 37.5 l4 4.5', 1.8).replaceAll(L, '#fff'))}${linie('M48 36.5 h4', 2.6)}
    ${lippen}${form('M36 79 q14 9 28 0 l1 7 q-15 9 -30 0z', '#2fb5a8', 2.4)}${form('M61 84 l12 5 l-3 6 l-11 -5z', '#2fb5a8', 2.4)}`,
  pik: () => `${giraffe('#6a5bd6')}${zuAugen(40, 10)}${wimpern(39, 10)}
    ${kreis(50, 11, 8.5, '#8a4b22')}${form('M33 27 q1 -13 17 -13 q16 0 17 13 q-8 -7 -17 -7 q-9 0 -17 7z', '#8a4b22', 2.4)}
    ${form('M38 20 l3 -7 l4.5 4 l4.5 -7 l4.5 7 l4.5 -4 l3 7 q-12 -5 -24 0z', '#e9f4ff', 2)}${kreis(50, 14.5, 1.8, '#ff6fa5', 1.2)}
    ${lippen}${spiegel(kreis(25, 42, 2.6, '#fff', 1.8))}
    ${[[37, 79], [41.3, 82], [45.6, 83.7], [50, 84.3], [54.4, 83.7], [58.7, 82], [63, 79]].map(([x, y]) => kreis(x, y, 2.7, '#fff', 1.7)).join('')}`,
  kreuz: () => `${giraffe('#4fc08a')}${augen(39, 10)}${wimpern(39, 10)}
    ${form('M29 23 q-2 -14 20 -15 q26 -1 24 11 q-1 5 -9 4.5 q-16 -4 -35 -.5z', '#e5304f')}${linie('M52 8 q0 -4 3 -5', 2.8)}
    ${form('M35.5 72 q14.5 9 29 0 l1 9 q-15.5 9 -31 0z', '#fff', 2.4)}<path d="M35.5 76.5 q14.5 9 29.5 0" stroke="#e5304f" stroke-width="2.2" fill="none"/>
    ${form('M42 83 l-3 17 l9 1.5 l2 -17z', '#fff', 2.4)}<path d="M41 90 l8.5 1.5" stroke="#e5304f" stroke-width="2.2"/>`,
};

/** Der Joker: ein kleiner Affe mit Narrenkappe. Fläche 100 × 104. */
export const jokerbild = () => `
  ${form('M16 104 q4 -24 34 -24 q30 0 34 24z', '#8b5cf6')}${form('M50 80 q30 0 34 24 h-34z', '#ffd23f')}
  ${spiegel(`${kreis(21, 54, 10, '#a86b3c')}${kreis(21, 54, 5, '#ffd9b0', 0)}`)}
  ${kreis(50, 52, 27, '#a86b3c')}
  ${form('M50 45 q-5 -12 -15 -8 q-10 5 -5 17 q-5 7 1 14 q7 8 19 8 q12 0 19 -8 q6 -7 1 -14 q5 -12 -5 -17 q-10 -4 -15 8z', '#ffd9b0', 2.2)}
  ${augen(50, 9, 4)}${backen(61, 17)}${linie('M41 63 q9 10 18 0', 2.6)}${linie('M48 57 h.1 M52 57 h.1', 2.6)}
  ${form('M27 33 q-14 -2 -17 -18 q14 -6 24 6 q3 -18 16 -20 q13 2 16 20 q10 -12 24 -6 q-3 16 -17 18 q-23 -9 -46 0z', '#8b5cf6')}
  ${form('M50 1 q13 2 16 20 q10 -12 24 -6 q-3 16 -17 18 q-11 -4.5 -23 -4.5z', '#ffd23f')}
  ${kreis(10, 16, 4.4, '#ff6fa5', 2.2)}${kreis(50, 2.5, 4.4, '#4cc3ff', 2.2)}${kreis(90, 16, 4.4, '#ff6fa5', 2.2)}
  ${form('M50 90 l-13 -7 l2 11z M50 90 l13 -7 l-2 11z', '#ff6fa5', 2.2)}${kreis(50, 89, 3.4, '#4cc3ff', 2)}`;

const FELD = { kreuz: '#d3f3e0', pik: '#dcd8ff', herz: '#ffdbe3', karo: '#ffe9c9' };

/** Bild für Bube (11), Dame (12) oder König (13) in einer Farbe. Fläche 100 × 104. */
export function tierbild(farbId, w) {
  return { 11: tiger, 12: giraffen, 13: loewen }[w][farbId]();
}
export const tierfeld = (farbId) => FELD[farbId];
