// ============================================================
//  LEVEL 2 – Welt 1: Pusteblumen-Hügel
//
//  Neu in diesem Level:
//    u  Riesen-Pusteblume: draufspringen → hoch hinaus und langsam
//       mit dem Schirmchen hinunterschweben (wächst nach 4 s nach)
//    S  Schnirkel-Schnecke: erst draufspringen = sie versteckt sich,
//       nochmal draufspringen = weg
//  Alle anderen Zeichen wie in Level 1 (siehe level-1.js).
//  Dieses Level endet ohne Endgegner – nur mit der Zielfahne.
// ============================================================

export default {
  nummer: 2,
  welt: 'wiese',
  name: 'Pusteblumen-Hügel',
  untertitel: 'Welt 1 – Level 2',
  musik: 'wiese',
  karte: [
    '',
    '                                                                                                                                                                                                              H',
    '                                                                                                                                                                                                      o o o ooo',
    '                          ooo                                                                                                                                                                               XXX                                                       H',
    '                         o   o                                                                                                                  i                                                                              i                                                        i                       ooooo                    i',
    '                                             =?=                                                                                                                e                                          =!=                                                      e                                ooooo',
    '                                                       ooo                                 ooo                o o o o                                          -----                                                                                      o        -----                                                                      ooo',
    '          ?=!=?                                            ooo              ?=%=          -----                                                    =?==                                                                                                ==?==                    =!=                                             ?==?',
    '                                      f   k       r   t                                                                                                                      oo                        u        S  ooo                   oo                                                                                                    X',
    '                                   ########################                                                                       S   f                                                     r       ###############                                                                                         u                                 XX',
    ' f P   g         k  b      u   k   ########################         S    b        k   S          r  g     u                 ^ ###########   ^^          y   b        S  k  t              #######   ###############        y      k   g         R   f       S   ^        R  k        y      S   bu        #####          S   r       R       XXX   k   f  t     Z   b  f',
    '###########################################################   #################################################       #######################################################   #######   #######   ###############   ###################   #######################################################       #####      #####################################################',
    '###########################################################   #################################################       #######################################################   #######   #######   ###############   ###################   #######################################################       #####      #####################################################',
  ],
};
