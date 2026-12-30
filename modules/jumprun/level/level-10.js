// ============================================================
//  LEVEL 10 – Welt 7: Wolkenwege
//
//  @ = Wolke (von unten durchspringbar), * = Hauchwolke (löst sich auf),
//  | = Luftstrom (trägt nach oben, Zeichen ganz unten in die Spalte),
//  I = Wirbelwind (schubst dich weg), boeen = Windböen (schieben zur Seite, das Schild hält dagegen).
//  Unten ist nichts – wer fällt, landet nur im Luftstrom!
// ============================================================

export default {
  nummer: 10,
  welt: 'luft',
  kamera: 'boden',
  name: 'Wolkenwege',
  untertitel: 'Welt 7 – Level 10',
  musik: 'wolken',
  boeen: [
    // Der Wind ist nicht überall gleich stark. wechsel: true = mal von links, mal von rechts
    { von: 101, bis: 117, kraft: -170, takt: 5 },
    { von: 118, bis: 137, kraft: -270, takt: 5 },
    { von: 160, bis: 180, kraft: 140, takt: 6, versatz: 2, wechsel: true },
    { von: 207, bis: 234, kraft: 210, takt: 4.5, versatz: 1.5 },
  ],
  tipps: [
    { x: 9, text: 'Hoch über den Wolken! Auf weißen Wolken kannst du stehen. Glitzernde Luftströme tragen dich nach oben, und Windböen schieben dich zur Seite – warte, bis es ruhig ist, oder halte das Schild in den Wind!' },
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
