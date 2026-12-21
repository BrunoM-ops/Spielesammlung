// ============================================================
//  LEVEL 3 – Welt 2: Der Flüsterwald
//
//  Neu in diesem Level:
//    n  Sprungpilz: federt dich hoch (Sprungtaste halten = noch höher)
//    p  Pilzling: draufspringen teilt ihn in zwei kleine Pilzchen
//    c  Kra-Krähe: kreist oben und lässt Tannenzapfen fallen
//    H  Herzchen
//  Deko:  T Tanne   h Pilze   w Farn
//  Alle anderen Zeichen wie in Level 1 (siehe level-1.js).
// ============================================================

export default {
  nummer: 3,
  welt: 'wald',
  name: 'Der Flüsterwald',
  untertitel: 'Welt 2 – Level 3',
  musik: 'wald',
  tipps: [
    { x: 226, text: 'Spring auf den Sprungpilz und halte die Sprungtaste gedrückt, wenn du landest – dann fliegst du extra hoch. Unten sind Dornen: Nimm den Weg über die Äste!' },
  ],
  karte: [
    '',
    '                                       H                                                                                                                                                                                                    ooo  c  H     ooo',
    '                                     ooooo                            c                            c                        ooo                 c                                                                                         --------------------------                        c                                 c                                     c                       c',
    '                                     XXXXX                                                                                                                                                       ooo                                                                                                             oooo',
    '                                                                                                                             XX                                             ooo                                                                                     XX                                               e',
    '                                                                                                                             XX                                                                                   e                     n                           XX                                              -----                                                                        ooo',
    '                                                                           ooo                                               XX                                                                         =!=      -----                 XXX                          XX ooo                                                                                    X',
    '            ?=!=?                              =?=         ooo            -----         =?=%=                                XX         ?==?                                                                                           XXX                          XX                          ==?==                             =!=                         X         ?==?                       X',
    '                                                                                                                             XX                                  ooo                                                                   XXX                          XX           oo                                                            ooo            X                                   XX',
    '                                                                                                                             XX                                                   p                                                    XXX                          XX                                                                                        X                                  XXX',
    ' w P  T  h         k  w   p   T    n    k   h       p   T         w              p  T          r       k  h   w     p    n   XX   y  T       p      ^^^  S   h           n      ######         n             e         p   T     w   n XXX^^^^^^^^^^^^^^^^^^^^^^^^^^XX     T  h         r            R  w   ^^  n          p           y    h         p   S n X k             R   p   ^^        XXXX    p   T   w       Z   h   T',
    '###########################################################   ###################################################################################################   #######     ######    #######    ############################################################################   ###########################################################   ####################################################################################',
    '###########################################################   ###################################################################################################   #######     ######    #######    ############################################################################   ###########################################################   ####################################################################################',
  ],
};
