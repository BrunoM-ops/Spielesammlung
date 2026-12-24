// ============================================================
//  ICONS – einfache Linien-Zeichnungen (SVG), weiß auf Farbe.
//  Alle im gleichen Stil: 48 x 48, runde Linien.
// ============================================================

const ICONS = {
  jumprun: `
    <circle cx="20" cy="11" r="4"/>
    <path d="M20 15 l-2 10 l7 5 l-2 8 M18 25 l-6 7 M19 18 l8 -2 l4 -5 M19 19 l-7 1"/>
    <path d="M30 32 h10 v8 h-10 z" fill="currentColor" stroke="none" opacity=".9"/>
    <path d="M6 42 h36"/>`,
  muehle: `
    <rect x="8" y="8" width="32" height="32" rx="1"/>
    <rect x="15" y="15" width="18" height="18" rx="1"/>
    <path d="M24 8 v7 M24 33 v7 M8 24 h7 M33 24 h7"/>
    <circle cx="8" cy="8" r="3.2" fill="currentColor"/>
    <circle cx="33" cy="24" r="3.2" fill="currentColor"/>
    <circle cx="24" cy="40" r="3.2" fill="currentColor"/>`,
  schach: `
    <circle cx="24" cy="12" r="5"/>
    <path d="M19 19 h10 l-2 3 c0 6 2 11 5 15 h-16 c3 -4 5 -9 5 -15 z"/>
    <path d="M13 41 h22"/>`,
  mensch: `
    <circle cx="24" cy="24" r="17"/>
    <circle cx="13" cy="13" r="3.4" fill="currentColor"/><circle cx="35" cy="35" r="3.4" fill="currentColor"/>
    <circle cx="24" cy="17" r="4.5" fill="currentColor" stroke="none"/>
    <path d="M17.5 33 c1.5 -6 4 -9 6.5 -11 c2.5 2 5 5 6.5 11 z" fill="currentColor" stroke="none"/>`,
  minensucher: `
    <circle cx="24" cy="25" r="9" fill="currentColor"/>
    <path d="M24 10 v5 M24 35 v5 M9 25 h5 M34 25 h5 M13.5 14.5 l3.5 3.5 M31 32 l3.5 3.5 M13.5 35.5 l3.5 -3.5 M31 18 l3.5 -3.5"/>
    <circle cx="21" cy="22" r="2" fill="#fff" stroke="none" opacity=".55"/>`,
  blockfall: `
    <g fill="currentColor" stroke="none">
      <rect x="10" y="8"  width="9" height="9" rx="2"/><rect x="20" y="8" width="9" height="9" rx="2"/><rect x="30" y="8" width="9" height="9" rx="2"/>
      <rect x="20" y="18" width="9" height="9" rx="2"/>
      <rect x="10" y="31" width="9" height="9" rx="2" opacity=".75"/><rect x="20" y="31" width="9" height="9" rx="2" opacity=".75"/>
      <rect x="30" y="31" width="9" height="9" rx="2" opacity=".75"/><rect x="30" y="21" width="9" height="9" rx="2" opacity=".75"/>
    </g>`,
  ausbrecher: `
    <g fill="currentColor" stroke="none">
      <rect x="6" y="7" width="10" height="5" rx="1.5"/><rect x="19" y="7" width="10" height="5" rx="1.5"/><rect x="32" y="7" width="10" height="5" rx="1.5"/>
      <rect x="12" y="15" width="10" height="5" rx="1.5" opacity=".75"/><rect x="26" y="15" width="10" height="5" rx="1.5" opacity=".75"/>
      <circle cx="29" cy="30" r="3"/>
      <rect x="15" y="38" width="18" height="4" rx="2"/>
    </g>`,
  snake: `
    <path d="M8 38 h14 a7 7 0 0 0 0 -14 h-4 a7 7 0 0 1 0 -14 h10"/>
    <circle cx="33" cy="10" r="4.5" fill="currentColor" stroke="none"/>
    <circle cx="36" cy="33" r="3.5" fill="currentColor" stroke="none"/>`,
  darts: `
    <circle cx="22" cy="26" r="15"/>
    <circle cx="22" cy="26" r="9"/>
    <circle cx="22" cy="26" r="3" fill="currentColor"/>
    <path d="M23 25 l16 -16 M35 7 l4 2 l2 4"/>`,
  billard: `
    <circle cx="18" cy="29" r="12" fill="currentColor" stroke="none"/>
    <circle cx="18" cy="29" r="5.6" fill="#1d8a63" stroke="none"/>
    <text x="18" y="32.4" text-anchor="middle" font-size="9.5" font-weight="900" fill="currentColor" stroke="none" font-family="system-ui, sans-serif">8</text>
    <path d="M29 20 L42 6"/>
    <circle cx="37" cy="37" r="4.5"/>`,
  kicker: `
    <path d="M6 13 h36"/>
    <circle cx="24" cy="8.5" r="3.8" fill="currentColor" stroke="none"/>
    <path d="M19 13 h10 v11 h-10 z" fill="currentColor"/>
    <path d="M21.5 25 v9 M26.5 25 v9 h3"/>
    <circle cx="37" cy="36" r="4.5"/>
    <path d="M6 42 h36"/>`,
  karten: `
    <rect x="7" y="11" width="19" height="27" rx="3" transform="rotate(-12 16 25)"/>
    <rect x="21" y="10" width="20" height="29" rx="3" transform="rotate(9 31 25)" fill="currentColor"/>
    <path d="M31 32 c-1.6 -3.2 -6.5 -5.6 -6.5 -9.2 c0 -4 5 -4.2 6.5 -.8 c1.5 -3.4 6.5 -3.2 6.5 .8 c0 3.6 -4.9 6 -6.5 9.2z" transform="rotate(9 31 25)" fill="#9c3a7a" stroke="none"/>`,
  mathe: `
    <path d="M15 9 v12 M9 15 h12"/>
    <path d="M27 15 h12"/>
    <path d="M10 29 l10 10 M20 29 l-10 10"/>
    <path d="M27 31 h12 M27 37 h12"/>`,
  deutsch: `
    <path d="M24 13 c-5 -3 -11 -4 -17 -3 v26 c6 -1 12 0 17 3 c5 -3 11 -4 17 -3 v-26 c-6 -1 -12 0 -17 3 z"/>
    <path d="M24 13 v26"/>
    <path d="M12 18 h7 M12 24 h7 M29 18 h7 M29 24 h7"/>`,
  brainjogging: `
    <path d="M23 11 c-3 -5 -10 -4 -11 1 c-5 1 -7 7 -4 11 c-3 4 -1 10 4 11 c1 5 8 6 11 2 z"/>
    <path d="M25 11 c3 -5 10 -4 11 1 c5 1 7 7 4 11 c3 4 1 10 -4 11 c-1 5 -8 6 -11 2 z"/>
    <path d="M12 23 c3 -1 5 0 6 3 M36 23 c-3 -1 -5 0 -6 3 M17 15 c0 2 1 3 3 3 M31 15 c0 2 -1 3 -3 3"/>`,
  sprache: `
    <path d="M9 9 h30 a3 3 0 0 1 3 3 v18 a3 3 0 0 1 -3 3 h-17 l-8 7 v-7 h-5 a3 3 0 0 1 -3 -3 v-18 a3 3 0 0 1 3 -3 z"/>
    <text x="24" y="26.5" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor" stroke="none"
      font-family="ui-rounded, system-ui, sans-serif">{K}</text>`,
};

/** Gibt das SVG für ein Modul zurück. */
export function iconSvg(modul) {
  const inhalt = (ICONS[modul.icon] ?? ICONS.blockfall).replace('{K}', modul.kuerzel ?? '');
  return `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inhalt}</svg>`;
}
