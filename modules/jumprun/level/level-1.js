// ============================================================
//  LEVEL 1 – Welt 1: Die Blumenwiese
//
//  So liest man die Karte (jedes Zeichen = ein Feld, 48 x 48):
//    #  Boden          X  Steinblock      =  Ziegel (mit Rüstung zerschlagbar)
//    %  Ziegel mit verstecktem Gegenstand (sieht aus wie =)
//    ?  Münz-Kiste     !  Ausrüstungs-Kiste (nächste Stufe)
//    -  Holzbrett (von unten durchspringbar)   ^  Distel (sticht)
//    o  Münze          P  Start           Z  Ziel-Fahne
//    H  Herzchen (+1 Herz, höchstens 8 – sparsam verteilen!)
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
    '                                                                                                                                                                                                                                                                                                                                                           [                             ]',
    '',
    '',
    '                                                                                                                                                   H',
    '                                                                                  H                                   i                     i              i                                      i                                    e                       i                                               i                             i',
    '                                                                                                                                                   ooo                                                                               ------                                                                          H                           ooo',
    '                                                                                 o o o                                                            -----                                                                  e     ooo                    e                                                                             =?%=?=',
    '          ?=!=?                  =?=          o            ooo           ooo    -----         ?==?                           oo    =?==                                       =%?==  ooo                ?               ----              ooooo      -----                             =?=              =!=        e                               X           ---                ---',
    '                      ooo                    o    ooo                                                          ooo                                               oo                   X                            ooo                !                                oo                                         -----        oo                 XX',
    '                                              X                                                                                                                                      XX                                                                                                                                                          XXX',
    ' f P  b      g    k        b  k       k  k   XX      k  t         r   f               k   r        r   k  k b            g              k      r        k     t         y  b        XXX   y   k      y     r   f            k                 ^^  y        r      k b           R   g       k   R   ^^      y           R   f         r   R     XXXX  g                   M                Z',
    '###########################################################   ###########   ###################################   ###########   #################################  ################################################   #########   #####################################   #####################################################   ##############################################################',
    '###########################################################   ###########   ###################################   ###########   #################################  ################################################   #########   #####################################   #####################################################   ##############################################################',
  ],
};
