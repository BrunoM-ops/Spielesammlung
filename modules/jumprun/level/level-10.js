// ============================================================
//  LEVEL 10 – Welt 7: Wolkenwege
//
//  @ = Wolke (von unten durchspringbar), * = Hauchwolke (löst sich auf),
//  | = Luftstrom (trägt nach oben, Zeichen ganz unten in die Spalte),
//  I = Wirbelwind (wirbelt dich hoch), boeen = Windböen (schieben zur Seite).
//  Unten ist nichts – wer fällt, landet nur im Luftstrom!
// ============================================================

export default {
  nummer: 10,
  welt: 'luft',
  kamera: 'boden',
  name: 'Wolkenwege',
  untertitel: 'Welt 7 – Level 10',
  musik: 'wiese',
  boeen: [
    { von: 101, bis: 137, kraft: -230, takt: 4.5 },
    { von: 207, bis: 234, kraft: 160, takt: 3.5, versatz: 1.5 },
  ],
  tipps: [
    { x: 5, text: 'Hoch über den Wolken! Auf weißen Wolken kannst du stehen. Glitzernde Luftströme tragen dich nach oben, und Windböen schieben dich zur Seite – warte, bis es ruhig ist!' },
  ],
  karte: [
    '',
    '',
    '                                                                                                                                                  ooo H',
    '                                                   oooo                                                                                           @@@@@',
    '                                                  @@@@@@     **        H',
    '                                                         **      **   @@@@                                                                                                                c            ooooo',
    '                            ooo                                                                                                                                       ooo    @@@@@                    @@@@@@@',
    '                                                                                                              ooo         ooo                                                       **',
    '           ?=?   oo                       =!=                   c                                                     c                                              **                 **',
    '                           @@@@    i                                            *                                                                                **      @@@                @@@                       **        **',
    '                     @@@         @@@                          @@          @@@       *          I  g    @@@   @@@   @@@   @@@   @@@                           **                   i             @@      I        @@        @@        @@@        f   Z',
    '   P          f @@@                         I           @@          @@                  @@  #########                                @@@       y    |    **                                         ###########                             ################',
    '###############                         #########                                           #########                                       ###########                                             ###########                             ################',
    '###############                         #########                                           #########                                       ###########                                             ###########                             ################',
    '###############                         #########                                           #########                                       ###########                                             ###########                             ################',
    '###############                         #########   |                                       #########                                       ###########                        |                    ###########                             ################',
  ],
};
