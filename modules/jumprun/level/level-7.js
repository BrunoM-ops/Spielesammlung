// ============================================================
//  LEVEL 7 – Welt 4: Die Kokos-Küste
//
//  Neu in diesem Level:
//    K  Kokos-Krabbe: zwei Kokosnuss-Panzer, braucht 3 Treffer (die erste Schale nur durch Draufspringen)
//    Q  Endgegner Kapitän Knackschere (Kokosnüsse von oben/vorn,
//       Schere steckt im Sand: Panzer abschlagen, dann draufspringen)
//    Y  Deko: Taucherglocke am Steg – Ausblick aufs Blubbermeer
//  Alle anderen Zeichen wie in Level 6 (siehe dort).
// ============================================================

export default {
  nummer: 7,
  welt: 'strand',
  name: 'Die Kokos-Küste',
  untertitel: 'Welt 4 – Level 7',
  musik: 'strand2',
  tipps: [
    { x: 266, text: 'Hier wohnt Kapitän Knackschere! Schau genau hin, wie er ausholt – dann weißt du, woher die Kokosnuss kommt.' },
  ],
  karte: [
    '                                                                                                                                                                                                                                                                            [                               ]',
    '',
    '                                                                                         c                                     ooo                                 c                                                       c',
    '                                                                                                                             L   W   W K W  W                                                      H',
    '                                                                                                                              WWWWWWWWWWWWWWW',
    '                                                                                                                              WWWWWWWWWWWWWWW',
    '                                                s?s                                                 oo                        WWWWWWWWWWWWWWW                                                     o',
    '            ?=!=?    ooo                                    ooo             =!=               oo   ---         s=s            WWxWWWWWxWWWWxW           ss                 ?=?                   #####            =!=                   ooooo            s?s                    ---                     ---',
    '                                                           -----        s                    ---                              WWWWWWWWWWWWWWW           ss                                       #####',
    '                                                                        s                                                     WWWWWWWWWWWWWWW           ss                                  ##########',
    ' l P     m        l           K     m   j    l      k             j     s        K    l                    j       k     2    WWWWWWWWWWWWWWW   j   m   ss    K         l              j    ##########   K    l        K        j   l          K     m         k        l                     Q                  Z     Y      l   m',
    '###########################################################     #############################           ##############################################################################################################################################################################################################################',
    '###########################################################     #############################           ##############################################################################################################################################################################################################################',
  ],
};
