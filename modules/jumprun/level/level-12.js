// ============================================================
//  LEVEL 12 – Welt 8: Das Wolkenschloss   (letztes Level + Epilog)
//
//  ; = Schlüssel, : = verschlossene Tür, { } = Feuerstatue, ^ = Distel.
//  Zwei Ebenen: Galerie vor Tor 1, oberer Gang in der Burg (über den Schacht zurück nach unten).
//  9 = Zauberer Zappelbart: 3 Gestalten (Zauberer → Feuerdrache → Elementargeist).
//  Nach dem Kampf geht es weiter in den Epilog: alte Bekannte erzählen,
//  wie alles zusammenhängt. Erst ganz am Ende steht die Fahne.
// ============================================================

export default {
  nummer: 12,
  welt: 'schloss',
  name: 'Das Wolkenschloss',
  untertitel: 'Welt 8 – Level 12',
  musik: 'schloss',
  epilog: [
    { x: 201, art: 'maulwurf', name: 'Baron von Buddel', hoehe: 110, text: 'Theo! Du hast es geschafft! Ich weiß gar nicht mehr, warum ich dich mit Erdklumpen beworfen habe. Tut mir leid!' },
    { x: 209, art: 'eule', name: 'Sir Uhu Eisenfeder', hoehe: 110, text: 'Huhu! Mir ging es genauso. Plötzlich war da so ein lila Glitzern in meinem Kopf … und schon wollte ich nur noch kämpfen.' },
    { x: 218, art: 'krabbe', name: 'Kapitän Knackschere', hoehe: 130, text: 'Arr! Lila Glitzern, genau! Das war Zauberei! Meine Kokosnüsse sind jetzt wieder nur zum Trinken da.' },
    { x: 226, art: 'krake', name: 'Oktavia', hoehe: 130, text: 'Blubb! Ich habe extra meine Tinte gespart – für ein großes Bild von dir. Danke, dass du uns befreit hast!' },
    { x: 234, art: 'golem', name: 'Grummel', hoehe: 150, text: 'Grummel … grummel … das heißt: DANKE. Mein Kristall leuchtet jetzt nur noch, wenn ich mich freue.' },
    { x: 242, art: 'grolli', name: 'Grolli', hoehe: 170, text: 'Sieh mal, ich bin gar keine Donnerwolke mehr! Nur noch eine kleine Kuschelwolke. Regen gibt es nur noch für die Blumen.' },
    { x: 252, art: 'zauberer', name: 'Zauberer Zappelbart', hoehe: 150, text: 'Ich war so allein hier oben in meinem Wolkenschloss. Da habe ich alle verzaubert, damit niemand weggeht. Das war falsch.\nDu hast mir gezeigt: Freunde muss man nicht verzaubern – man muss nur nett sein. Kommst du zu unserem Fest?' },
  ],
  tipps: [
    { x: 12, text: 'Das Wolkenschloss! Die Türen sind verschlossen – such die goldenen Schlüssel. Manchmal liegen sie weit oben, und du musst danach wieder zurück zur Tür. Vorsicht vor den Feuerstatuen: Glühen die Augen, kommt gleich ein Feuerball!' },
  ],
  karte: [
    '                                  ##                                            ##################################################',
    '                                  ##                                            ##################################################',
    '                                  ##                                            ##################################################',
    '                                  ##                                            ##################################################',
    '                                  ##                                            ##################################################',
    '                                  ##                                            ##################################################',
    '                                  ##                                            ####################     #########################',
    '                                  ##                                            #################### ooo #########################',
    '                                  ##                                            ###                              #################',
    '                                  ##                                            ###                    --        #################',
    '                                  ##                                            ###        o   o                 #################             ooooo',
    '                     o   o        ##                                            ###  ;   ^   ^   ^        o o H  #################',
    '               ;   ^   ^   ^      ##                                            ####################--   #########################',
    '              #################   ##                                            ####################     #########################',
    '                                  ##                                     ooo    ####################     #########################',
    '                               @@ ##              oooo                      ~~                         --                       ##',
    '                                  ##                                                                                            ##               0',
    '        ?=?                       ##    ooo                       =!=   ~~~                                         ?=?         ##',
    '                                @@##                <                                               --                          ##                       H',
    '                                  :                                                                                             :        @@             @@',
    '   P            {   R             :   }                       S                       R   {                     R            {  :                               {   [                       9       ]  f   t  f        f       f    t  f       f       f  t     f      f Z',
    '#############################################              #############################################################################                    ################################################################################################################',
    '#############################################              #############################################################################                    ################################################################################################################',
    '#############################################              #############################################################################                    ################################################################################################################',
  ],
};
