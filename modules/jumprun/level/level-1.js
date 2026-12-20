// ============================================================
//  LEVEL 1 – Welt 1: Die Blumenwiese
//
//  So liest man die Karte (jedes Zeichen = ein Feld, 48 x 48):
//    #  Boden          X  Steinblock      =  Ziegel (mit Rüstung zerschlagbar)
//    ?  Münz-Kiste     !  Ausrüstungs-Kiste (nächste Stufe)
//    -  Holzbrett (von unten durchspringbar)   ^  Distel (sticht)
//    o  Münze          P  Start           Z  Ziel-Fahne
//    [  ]  Anfang/Ende der Endgegner-Arena     M  Endgegner
//  Gegner:  k Krabbelkäfer  r Hüpffrosch  i Brummbiene
//           e Eichel-Eddi   y Stachel-Igel R Ritterkäfer
//  Deko:    f Blumen  b Busch  g Grasbüschel  t Baum
//
//  Tipp: Einfach Zeichen ändern, speichern, neu laden – fertig.
// ============================================================

export default {
  nummer: 1,
  welt: 'wiese',
  name: 'Die Blumenwiese',
  untertitel: 'Welt 1 – Level 1',
  musik: 'wiese',
  karte: [
    '                                                                                                                                                                                                       [                             ]',
    '',
    '',
    '',
    '                                                                i                            i                          e                             i                                  i',
    '                                                                                   ooo                                ------                                                                   ooo',
    '                                         ooo   o o o      =?==                                             e     ooo                ooo                                         =?==!=      i',
    '          ?=!=?                               -----                                   ==?==               ----            ooooo    -----        =!=         ?     e                              X         ---                ---',
    '                      ooo                            --                ooo        X                  ooo               ?                oo                       -----     oo                   XX',
    '                                     X                                           XX                                                                                                            XXX',
    ' f P  b      g  k   f     kb  k  t  XX       g    r           k   r f      y b  XXX     y  t    k k           r             ^^  k     f      R      y   ^^    R       k  b        r   R       XXXX  g                 M               Z',
    '#########################################   #########   ###############  ############################   #########   ####################  #################################   ##########################################################',
    '#########################################   #########   ###############  ############################   #########   ####################  #################################   ##########################################################',
  ],
};
