// ============================================================
//  LEVEL 2 – Welt 1: Pusteblumen-Hügel
//
//  Neu in diesem Level:
//    u  Riesen-Pusteblume: draufspringen → hoch hinaus und langsam
//       mit dem Schirmchen hinunterschweben (wächst nach 10 s nach).
//       Sprungtaste gedrückt halten = ganz langsam sinken, weit treiben.
//    S  Schnirkel-Schnecke: erst draufspringen = sie versteckt sich,
//       nochmal draufspringen = weg
//    H  Herzchen
//  tipps: Hinweis-Schilder (x = Spalte, Text erscheint in einer Sprechblase)
//  Alle anderen Zeichen wie in Level 1 (siehe level-1.js).
//  Dieses Level endet ohne Endgegner – nur mit der Zielfahne.
// ============================================================

export default {
  nummer: 2,
  welt: 'wiese',
  name: 'Pusteblumen-Hügel',
  untertitel: 'Welt 1 – Level 2',
  musik: 'wiese',
  tipps: [
    { x: 235, text: 'Das Tal ist zu breit zum Springen! So geht es: Lauf auf die Pusteblume zu, spring drauf und halte die Sprungtaste die ganze Zeit gedrückt. Dann fliegst du besonders hoch und gleitest ganz langsam. Halte dabei → gedrückt, um nach rechts zu treiben. Die Pusteblume trägt dich, bis du landest.' },
  ],
  karte: [
    '',
    '                                                                                                                                                                                                       H',
    '                                                                                                                                                                                                      o o oooo',
    '                          ooo                                                                                                                                                                                                                   o  o  o  o  o  o  o                                                     H',
    '                         o   o                                                                                                                  i                                                                              i                                                                                                          i                       ooooo                    i',
    '                                             =?=                                                                                                                e                                          =!=                                                                                                        e                                ooooo',
    '                                                       ooo                                 ooo                o o o o                                          -----                                                                                                                                        o        -----                                                                      ooo',
    '          ?=!=?                                            ooo              ?=%=          -----                                                    =?==                                                                                                                          =?=                     ==?==                    =!=                                             ?==?',
    '                                      f   k       r   t                                                                                                                      oo                        u        S  ooo                                                                                                                                                                           X',
    '                                   ########################                                                                       S   f                                                     r       ###############                                                                                                                                           u                                 XX',
    ' f P   g         k  b      u   k   ########################         S    b        k   S          r  g     u                 ^ ###########   ^^          y   b        S  k  t              #######   ###############        y      k   g b      u                      f   S   g        k   b      R   f       S   ^        R  k        y      S   bu        #####          S   r       R       XXX   k   f  t     Z  w T  T  T',
    '###########################################################   #################################################       #######################################################   #######   #######   ###############   ###########################                  ##################################################################################       #####      ###########################################################',
    '###########################################################   #################################################       #######################################################   #######   #######   ###############   ###########################                  ##################################################################################       #####      ###########################################################',
  ],
};
