// ============================================================
//  AUSBRECHER – die Level als Text-Karten
//
//  Jede Karte hat 12 Spalten. Zeichen:
//    .        leer
//    a – g    normaler Stein (a rot, b orange, c gelb, d grün, e türkis, f blau, g lila)
//    H        harter Stein (2 Treffer)
//    S        sehr harter Stein (3 Treffer)
//    M        Metall (unzerstörbar, zählt nicht zum Level-Ende)
//    X        Sprengstein (sprengt die Nachbarn mit weg)
//    *        Schatzstein (lässt immer ein Extra fallen)
//
//  tipp (freiwillig): kurzer Hinweis, der vor dem Level erscheint,
//    { titel, text, bild }  – bild: 'winkel' (kleine Zeichnung) oder weglassen
//
//  Neues Level? Einfach einen Eintrag kopieren und die Karte malen.
// ============================================================

export const LEVELS = [
  {
    name: 'Aufwärmen',
    karte: [
      '............',
      'aaaaaaaaaaaa',
      'bbbbbbbbbbbb',
      'cccccccccccc',
      'dddddddddddd',
    ],
  },
  {
    name: 'Pyramide',
    tipp: {
      titel: 'Ketten bringen mehr',
      text: 'Je mehr Steine du hintereinander triffst, ohne dass der Ball den Balken berührt, desto mehr Punkte gibt es – bis zum Fünffachen!',
    },
    karte: [
      '.....**.....',
      '....aaaa....',
      '...bbbbbb...',
      '..cccccccc..',
      '.dddddddddd.',
      'eeeeeeeeeeee',
      'ffffffffffff',
    ],
  },
  {
    name: 'Herz',
    karte: [
      '............',
      '..aaa..aaa..',
      '.aaaaaaaaaa.',
      '.aaa*aa*aaa.',
      '.bbbbbbbbbb.',
      '..bbbbbbbb..',
      '...cccccc...',
      '....cccc....',
      '.....HH.....',
    ],
  },
  {
    name: 'Harte Mauer',
    tipp: {
      titel: 'Schon gemerkt?',
      text: 'Wo der Ball den Balken trifft, bestimmt die Richtung: rechts getroffen – er fliegt nach rechts, links getroffen – nach links. Je weiter außen, desto schräger.',
      bild: 'winkel',
    },
    karte: [
      'HHHHHHHHHHHH',
      'aaaaaaaaaaaa',
      'b.b.b.b.b.b.',
      '.c.c.c.c.c.c',
      'dddd*dd*dddd',
      'HHHHHHHHHHHH',
    ],
  },
  {
    name: 'Feuerwerk',
    tipp: {
      titel: 'Vorsicht, Sprengstein!',
      text: 'Triff den Stein mit dem Zünder! Er sprengt alle Steine drumherum mit weg.',
    },
    karte: [
      '............',
      '.eXe....eXe.',
      '.eee....eee.',
      '....fXXf....',
      '....ffff....',
      '.gXg....gXg.',
      '.ggg.**.ggg.',
      'cccccccccccc',
    ],
  },
  {
    name: 'Festung',
    tipp: {
      titel: 'Metall hält alles aus',
      text: 'Metall geht nie kaputt. Spiel um die Metallsteine herum!',
    },
    karte: [
      '............',
      'M..aaaaaa..M',
      'M..aHHHHa..M',
      'M..aH**Ha..M',
      'M..aHHHHa..M',
      'M..aaaaaa..M',
      'MMMbbbbbbMMM',
      '............',
      'dd..dddd..dd',
    ],
  },
  {
    name: 'Invasion',
    karte: [
      '............',
      '..g......g..',
      '...g....g...',
      '..gggggggg..',
      '.ggXggggXgg.',
      'gggggggggggg',
      'g.gg*gg*gg.g',
      'g.g......g.g',
      '...gg..gg...',
    ],
  },
  {
    name: 'Großes Finale',
    karte: [
      'SaSaSaSaSaSa',
      'aSaSaSaSaSaS',
      'XbXbXbXbXbXb',
      'cccccccccccc',
      'M...M..M...M',
      'dd*dddddd*dd',
      'eeeeeeeeeeee',
    ],
  },
];
