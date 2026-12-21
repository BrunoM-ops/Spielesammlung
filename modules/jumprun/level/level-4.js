// ============================================================
//  LEVEL 4 – Welt 2: Pilzdorf
//
//  Neu in diesem Level:
//    O  Endgegner Sir Uhu Eisenfeder (Pfeile und Schwert prallen ab,
//       nur Draufspringen hilft – wenn er nach dem Sturzflug feststeckt)
//    D  Deko: Pilzhaus
//  Alle anderen Zeichen wie in Level 1–3 (siehe dort).
// ============================================================

export default {
  nummer: 4,
  welt: 'wald',
  name: 'Pilzdorf',
  untertitel: 'Welt 2 – Level 4',
  musik: 'wald',
  tipps: [
    { x: 344, text: 'Hier wohnt Sir Uhu Eisenfeder. Pfeile und Schwert prallen an ihm ab! Weich seinem Sturzflug aus und spring ihm auf den Kopf, wenn er feststeckt.' },
  ],
  karte: [
    '                                                                                                                                                                                                                                                                                                                                                           [                               ]',
    '                                                                                                                                                                                                     c            H                                                             H',
    '                                                   c                             ooooo                      c                                                                                             ooo                                                      c      oooooo                   c',
    '                                                                                                                                                                                            ooo                         ooo                                              --------',
    '                                                                                             ooo',
    '                                           ooo                                      S w                                                                  e',
    '                                          -----                                 #########                                                               -----    oooo                                                                                                                                                                    ooo',
    '           ?=!=?           ooo                                         p  n     #########                      =?==              =%=?        -----               ----          =!=         n      n      n      n      n      n                         ==?==                              =!=                            ?==?                                  ---                 ---',
    '                                                                      #######   #########   ######                         ooo                                                            ###    ###    ###    ###    ###    ###                                                                             ooo                          X',
    '                                                                      #######   #########   ######                                                                                        ###    ###    ###    ###    ###    ###                                                                                                         XX',
    ' h P    D     w    p   D       S   h   D       p       T  k       n   #######   #########   ######   r  D           p   h              y  T          r        p         S   D      k      ###    ###    ###    ###    ###    ###       h         R   D      ^^  y      n            p  R        S      T  p        r   D       ^   p    XXX    h   k  T                    O                   Z  D  h',
    '###########################################################################################################################   ###############     ###############    ##################   ###    ###    ###    ###    ###    ###    #########################################################################   ########################################################################################',
    '###########################################################################################################################   ###############     ###############    ##################   ###    ###    ###    ###    ###    ###    #########################################################################   ########################################################################################',
  ],
};
