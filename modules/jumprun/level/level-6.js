// ============================================================
//  LEVEL 6 – Welt 4: Sandburg-Strand
//
//  Karte ist 26 Zeilen hoch (Kamera läuft hoch und runter mit).
//  Neu in diesem Level:
//    s  Sandblock: Schwert, Pfeil oder Kopfstoß zerbröseln ihn
//    W  Sandburg-Mauer (fest), x  Mauer mit Fenster (fest)
//    d  Burg von innen (Hintergrund), q  Fenster innen (Hintergrund)
//    L  aufgerolltes Kletterseil, mit Schnur am Haken (Haken unten an der Zelle).
//       Schwert nach oben, Pfeil oder Kopfstoß durchtrennt die Schnur.
//    B  Zielscheibe: Pfeil hinein lässt das nächste Seil fallen
//    1  Ständer mit Schwert, 2  Ständer mit einfachem Bogen (kommt immer wieder)
//    j  Sandhüpfer, K  Kokos-Krabbe, l  Palme, m Muscheln (Deko)
//  Erzeugt von levelgen/level6.py (Projektordner).
// ============================================================

export default {
  nummer: 6,
  welt: 'strand',
  name: 'Sandburg-Strand',
  untertitel: 'Welt 4 – Level 6',
  musik: 'strand',
  tipps: [
    { x: 20, y: 23, text: 'Sandblöcke versperren den Weg! Hau mit dem Schwert drauf, schieß einen Pfeil hinein oder stoß sie von unten weg.' },
    { x: 57, y: 23, text: 'Oben am Haken hängt ein aufgerolltes Seil, festgebunden mit einer roten Schnur. Spring hoch und schlag mit dem Schwert nach oben (Hoch halten) – dann reißt die Schnur. Am Ständer liegt immer ein Schwert.' },
    { x: 123, y: 23, text: 'Ganz oben hängt eine Zielscheibe. Halte Hoch und schieß mit dem Bogen hinein – dann fällt das lange Seil vom Turm.' },
    { x: 208, y: 23, text: 'Die Zielscheibe versteckt sich hinter dem Dach. Durchs Loch triffst du sie nur schräg: Halte Hoch und eine Seite und schieß!' },
  ],
  karte: [
    '',
    '',
    '                                                                                                                                                                                                                                                ooo',
    '                                                                                                                                                                                                      H                                L           W j W',
    '                                                                                                                                                                                                    WWWWWW                              WWWWWWWWWWWWWWWWWWW',
    '                                                                                                                                           L                                                        WWWWWW                              WWWWWWWWWWWWWWWWWWW',
    '                                                                                                                                            WWWWWWW           ooo                       oo          WWWWWW                              WWWWWWWWWWWWWWWWWWWW',
    '                                                                                                                                            WWWWWWW         W         W   K       W           W     WWWWWW                              WWWWWWW            W',
    '                                                                                                                                            WWWWWWWWWWWWWWWWWWWWWddWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW                         WWWxWWW            W',
    '                                                                                                                                            WWWxWWWWWWWWWWWWWWWWWddWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW                         WWWWWWW            WW',
    '                                                                                                                                            WWWWWWWWWWWWxWWWWWWWxddWWWWWxWWWWWWWxWWWWWWWxWWWWWWWxWWWWWWWxWWWWWW                         WWWWWWW            WW',
    '                                                                                                                                            WWWWWWWWWWWWWWWWWWWWWddWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW                         WWWWWWW            WW',
    '                                                                                                                                            WWWWWWWWWWWWWWWWWWWWWddWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW                         WWWxWWW            WWW',
    '                                                                                                                                            WWWxWWWWWWWWWWWWWWWWWddWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW                         WWWWWWW            WWW',
    '                                                                                                                                   WWWWWW   WWWWWWWWWWddddddddddddddddddddddddddddddddddddddddddddddddddddddWWW                         WWWWWWW            WWW',
    '                                                                            oo                                                       B      WWWWWWWWWWddddddddddddddddddddddddddddddddddddddddddddddddddddddWWW                      B  WWWWWWW            WWWW',
    '                                                                                                                      c                     WWWWWWWWWWdddddddd----ddddddddddddddddddddddddddddddddddddddddddWWW                     o   WWWxWWW            WWWW',
    '                                                                 ooo   j          s                                                         WWWxWWWWWWddddddddddddddddddddddddddddddddddddddddddddddddddddddWWW                         WWWWWWW            WWWW',
    '                                             o                 L    W     W     W   W                         ooo                           WWWWWWWWWWdddqddddddqddddddqddddddqddddddqddddddqddddddqddddddqdWWW                         WWWWWWW            WWWWW',
    '                                            s?s                 WWWWWWWWWWWWWWWWWWWWW                                                       WWWWWWWWWWddddddddddddd----dddddddooddddddddddddddddddddddddddddWWW            WWWW  o  WWW WWWWWWW            WWWWW',
    '             ?=!=?        ooo                                   WWWWWWWWWWWWWWWWWWWWW                                                       WWWWWWWWWWdddddddddddddddddddddddd--dddddddddddddddd?=?dddddddddWWW            WWWW     WWW WWWxWWW            WWWWW              ooo         X####',
    '                                ss                              WWxWWWWWxWWWWWxWWWWWW                        ####                           WWWxWWWWWWddddddddddddddddddddddddddddddddddddddsdddddddddddddddWWW                o        WWWWWWW            WWWWWW                        XX####',
    '                                ss                              WWWWWWWWWWWWWWWWWWWWW                   #########                           WWWWWWWWWWddddddddddddddddddddddddddddddddddddddsdddddddddddddddddd                         WWWWWWW            WWWWWW                       XXX####',
    ' l P   m          l    j        ss    m  k        l  j      1   WWWWWWWWWWWWWWWWWWWWW  k   m   l        #########  j    m     2 k           WWWWWWWWWWddddddddddddddddddKdddddddddddddjdddddsdddddddddkdddddddd    2  k                 WWWWWWW            WWWWWj         j        l   XXXX####     Z    l   l  m  l',
    '####################################################################################################################################################  ######################################################   ###################################################################################################################',
    '####################################################################################################################################################  ######################################################   ###################################################################################################################',
  ],
};
