// ============================================================
//  LEVEL 6 – Welt 4: Sandburg-Strand
//
//  Karte ist 16 Zeilen hoch (Kamera läuft hoch und runter mit).
//  Neu in diesem Level:
//    s  Sandblock: Schwert, Pfeil oder Kopfstoß zerbröseln ihn
//    W  Sandburg-Mauer (fest)
//    L  eingerolltes Kletterseil (Haken unten an der Zelle). Pfeil nach oben,
//       Schwert oder Kopfstoß lässt es fallen; dann mit Hoch hinaufklettern.
//    B  Zielscheibe: Pfeil hinein lässt das nächste Seil fallen
//    j  Sandhüpfer (sandgelber Hüpffrosch)
//    l  Palme, m Muscheln/Seestern (Deko)
// ============================================================

export default {
  nummer: 6,
  welt: 'strand',
  name: 'Sandburg-Strand',
  untertitel: 'Welt 4 – Level 6',
  musik: 'wiese',
  tipps: [
    { x: 19, y: 13, text: 'Sandblöcke versperren den Weg! Hau mit dem Schwert drauf, schieß einen Pfeil hinein oder stoß sie von unten weg.' },
    { x: 56, y: 13, text: 'Die Mauer ist zu hoch! Oben hängt ein Seil: Halte Hoch und schieß mit dem Bogen nach oben – oder hau mit Doppelsprung und Schwert dagegen. Dann Hoch halten zum Klettern.' },
    { x: 98, y: 13, text: 'Siehst du die Zielscheibe? Ein Pfeil nach oben hinein – und das Seil am Turm fällt herunter.' },
  ],
  karte: [
    '',
    '                                                                                                                                                                                                                         ooo  H',
    '                                                                                                                o                                                                                                     L   W  W  W',
    '                                                                                                             L H W                                                                                                     WWWWWWWWWW',
    '                                                                    s                                         WWWW                                                                                                     WWWWWWWWWW',
    '                                                                ooo         oo                                WWWW                                                                                                     WWWWWWWWWW',
    '                                                             L   W   W j W   W  W                             WWWW                                                                                                     WWWWWWWWWW    ss      ooo',
    '                                                              WWWWWWWWWWWWWWWWWWW                    WWWWW    WWWW                          j                                 oo                   L   W ooW  jW   W   WWWWWWWWWW    ss  R',
    '                                             o                WWWWWWWWWWWWWWWWWWW                      B      WWWW                        WWWWWWWWW                         ss                      WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    '                                            s?s               WWWWWWWWWWWWWWWWWWW                             WWWW                        WWWWWWWWW               c        #####                    WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    '          ?=!=?          ooo                                  WWWWWWWWWWWWWWWWWWW                             WWWW   =?=          =!=     WWWWWWWWW                        #####         ?=?        WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW      s=s                    ooo         X####',
    '                                ss                            WWWWWWWWWWWWWWWWWWW                             WWWW                        sssssssss    -----          ##########                    WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW                                        XX####',
    '                                ss                        oo  WWWWWWWWWWWWWWWWWWW                             WWWW                        sssssssss                   ##########                    WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW                                       XXX####',
    ' l P   m        l    j          ss    m  k        l j         WWWWWWWWWWWWWWWWWWW k   m   l         j         WWWW       k                s  ooo  s           j       ##########  k   l             WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW  j        k   m         j        l   XXXX####     Z    l   l  m  l',
    '#######################################################################################################################################################     ############################################################################################################################################################',
    '#######################################################################################################################################################     ############################################################################################################################################################',
  ],
};
