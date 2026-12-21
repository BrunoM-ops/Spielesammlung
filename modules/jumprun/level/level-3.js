// ============================================================
//  LEVEL 3 – Welt 2: Der Flüsterwald
//
//  Neu in diesem Level:
//    n  Sprungpilz: federt dich hoch (Sprungtaste halten = noch höher)
//    p  Pilzling: draufspringen teilt ihn in zwei kleine Pilzchen
//    c  Kra-Krähe: kreist oben und lässt Tannenzapfen fallen
//  Deko:  T Tanne   h Pilze   w Farn
//  Alle anderen Zeichen wie in Level 1 (siehe level-1.js).
// ============================================================

export default {
  nummer: 3,
  welt: 'wald',
  name: 'Der Flüsterwald',
  untertitel: 'Welt 2 – Level 3',
  musik: 'wald',
  karte: [
    '',
    '                                       H',
    '                                     ooooo                            c                            c                        ooo                 c                                                                                         c                      H          c                                     c                       c',
    '                                     XXXXX                                                                                                                                                       ooo                                                           oooo',
    '                                                                                                                             XX                                             ooo                                                                                    e',
    '                                                                                                                             XX                                                                                   e                                               -----                                                                        ooo',
    '                                                                           ooo                                               XX                                                                         =!=      -----                                                                                      X',
    '            ?=!=?                              =?=         ooo            -----         =?=%=                                XX         ?==?                                                                                                  ==?==                             =!=                         X         ?==?                       X',
    '                                                                                                                             XX                                  ooo                                                           oo                                                            ooo            X                                   XX',
    '                                                                                                                             XX                                                   p                                                                                                                         X                                  XXX',
    ' w P  T  h         k  w   p   T    n    k   h       p   T         w              p  T          r       k  h   w     p    n   XX   y  T       p      ^^^  S   h           n      ######         n             e         p   T          r            R  w   ^^  n          p           y    h         p   S n X k             R   p   ^^        XXXX    p   T   w       Z   h   T',
    '###########################################################   ###################################################################################################   #######     ######    #######    ##########################   ###########################################################   ####################################################################################',
    '###########################################################   ###################################################################################################   #######     ######    #######    ##########################   ###########################################################   ####################################################################################',
  ],
};
