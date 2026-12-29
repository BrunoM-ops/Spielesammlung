// ============================================================
//  LEVEL 7 – Welt 4: Die Kokos-Küste
//
//  Neu in diesem Level:
//    K  Kokos-Krabbe: zwei Kokosnuss-Panzer, braucht 3 Treffer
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
  musik: 'wiese',
  tipps: [
    { x: 26, text: 'Achtung, Kokos-Krabbe! Sie trägt zwei Kokosnüsse als Panzer. Jeder Treffer haut eine ab – erst der dritte besiegt sie.' },
    { x: 266, text: 'Hier wohnt Kapitän Knackschere! ⬇ heißt: Die Kokosnuss fällt von oben (achte auf den Schatten). ➡ heißt: Sie fliegt von vorn. Mit dem Schwert schlägst du sie zurück! Steckt seine Schere im Sand: erst die Kokosnuss abschlagen, dann auf ihn springen.' },
  ],
  karte: [
    '                                                                                                                                                                                                                                                                            [                               ]',
    '',
    '                                                                                         c                                     ooo    K                            c                                                       c',
    '                                                                                                                             L   W   W   W  W                                                      H',
    '                                                                                                                              WWWWWWWWWWWWWWW',
    '                                                                                                                              WWWWWWWWWWWWWWW',
    '                                                s?s                                                 oo                        WWWWWWWWWWWWWWW                                                     o',
    '            ?=!=?    ooo                                    ooo             =!=               oo   ---         s=s            WWWWWWWWWWWWWWW           ss                 ?=?                   #####            =!=                   ooooo            s?s                    ---                     ---',
    '                                                           -----        s                    ---                              WWWWWWWWWWWWWWW           ss                                       #####',
    '                                                                        s                                                     WWWWWWWWWWWWWWW           ss                                  ##########',
    ' l P     m        l           K     m   j    l      k             j     s        K    l                    j       k          WWWWWWWWWWWWWWW   j   m   ss    K         l              j    ##########   K    l        K        j   l          K     m         k        l                     Q                  Z     Y      l   m',
    '###########################################################     #############################           ##############################################################################################################################################################################################################################',
    '###########################################################     #############################           ##############################################################################################################################################################################################################################',
  ],
};
