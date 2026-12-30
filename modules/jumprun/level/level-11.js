// ============================================================
//  LEVEL 11 – Welt 7: Die Windmühlen-Inseln
//
//  0 = Windmühle: vier Flügel mit Plattformen drehen sich im Kreis.
//  < = Pendelwolke: fährt hin und her.   * = Hauchwolke.
//  Alles eine Frage des Timings! Windböen schieben zur Seite.
//  8 = Endgegner Grolli (Donnerwolke) auf der letzten Insel.
// ============================================================

export default {
  nummer: 11,
  welt: 'luft',
  kamera: 'boden',
  name: 'Die Windmühlen-Inseln',
  untertitel: 'Welt 7 – Level 11',
  musik: 'muehle',
  boeen: [
    { von: 86, bis: 104, kraft: -200, takt: 4 },
    { von: 168, bis: 186, kraft: 170, takt: 3.6, versatz: 1 },
  ],
  tipps: [
    { x: 5, text: 'Die Windmühlen drehen sich! Spring auf eine Flügel-Plattform und fahr mit. Abspringen, wenn sie oben ist – gutes Timing ist alles.' },
  ],
  karte: [
    '                                                                                                                    ooooo',
    '                       ooo                                         ooo                                                                            H',
    '                                                                                                                                                ooo',
    '',
    '',
    '                                                                                              oooo                    0                                                           ooo',
    '                        0           c         ooo                   0                                                                        0                     c                          =?=         0',
    '            ?=?                                                               =!=               c                                 ?                   0                                                                    @@@@               @@@@',
    '                                                                                                   <',
    '                                               <          g                               <                 I                                                                 *      <          H',
    '   P            f                 y                    ########                  k                       ########              y                                k         *                ##########                 [                     8         ]     Z',
    '####################          ###########              ########           ###########                    ########           ###########                      ##########                    ##########           ####################################################',
    '####################          ###########              ########           ###########                    ########           ###########                      ##########                    ##########           ####################################################',
    '####################          ###########              ########           ###########                    ########           ###########                      ##########                    ##########           ####################################################',
    '####################          ###########              ########           ###########                    ########           ###########                      ##########                    ##########           ####################################################',
    '####################          ###########              ########           ###########                    ########           ###########                      ##########                    ##########           ####################################################',
  ],
};
