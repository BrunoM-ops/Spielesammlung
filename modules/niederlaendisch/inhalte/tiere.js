// Bereich „Dieren en natuur“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'tiere', nl: 'Dieren en natuur', de: 'Tiere und Natur', bild: '🐾',
  themen: [
    {
      id: 'huisdieren', nl: 'Huisdieren', de: 'Haustiere', bild: '🐶', klasse: 3,
      woerter: [
        ['de hond', 'Hund', '🐶'], ['de kat', 'Katze', '🐱'], ['de muis', 'Maus', '🐭'], ['het konijn', 'Kaninchen', '🐰'], ['de hamster', 'Hamster', '🐹'],
        ['de vogel', 'Vogel', '🐦'], ['de vis', 'Fisch', '🐟'], ['de schildpad', 'Schildkröte', '🐢'], ['de papegaai', 'Papagei', '🦜'], ['de slang', 'Schlange', '🐍'],
      ],
      saetze: [
        ['Ik heb een hond.', 'Ich habe einen Hund.', '🐶', 'hond'],
        ['Mijn kat is zwart.', 'Meine Katze ist schwarz.', '🐈‍⬛', 'kat'],
        ['Het konijn eet een wortel.', 'Das Kaninchen frisst eine Karotte.', '🐰', 'konijn'],
        ['De vis kan zwemmen.', 'Der Fisch kann schwimmen.', '🐟', 'zwemmen'],
        ['De vogel kan vliegen.', 'Der Vogel kann fliegen.', '🐦', 'vliegen'],
        ['Mijn hamster is klein en bruin.', 'Mein Hamster ist klein und braun.', '🐹', 'hamster'],
      ],
      dialog: [
        ['Heb je een huisdier?', 'Hast du ein Haustier?', 'Ja, ik heb een kat.', ['Het is dinsdag.', 'Het gaat goed.']],
        ['Hoe heet je kat?', 'Wie heißt deine Katze?', 'Ze heet Mimi.', ['Ik vind pizza lekker.', 'Op de tafel.']],
        ['Wat kan je hond?', 'Was kann dein Hund?', 'Hij kan rennen en springen.', ['In mei.', 'Een glas water, alsjeblieft.']],
      ],
    },
    {
      id: 'boerderij', nl: 'Op de boerderij', de: 'Auf dem Bauernhof', bild: '🚜', klasse: 3,
      woerter: [
        ['de koe', 'Kuh', '🐮'], ['het varken', 'Schwein', '🐷'], ['het schaap', 'Schaf', '🐑'], ['het paard', 'Pferd', '🐴'], ['de geit', 'Ziege', '🐐'],
        ['de kip', 'Huhn', '🐔'], ['de eend', 'Ente', '🦆'], ['de ezel', 'Esel', '🫏'], ['de tractor', 'Traktor', '🚜'], ['de boer', 'Bauer', '🧑‍🌾'],
        ['het kuiken', 'Küken', '🐣'],
      ],
      saetze: [
        ['De koe geeft melk.', 'Die Kuh gibt Milch.', '🐮', 'koe'],
        ['De kip legt eieren.', 'Das Huhn legt Eier.', '🥚', 'kip'],
        ['Het varken is roze en dik.', 'Das Schwein ist rosa und dick.', '🐷', 'varken'],
        ['De boer rijdt op de tractor.', 'Der Bauer fährt auf dem Traktor.', '🚜', 'tractor'],
        ['Het schaap zegt bèè.', 'Das Schaf macht mäh.', '🐑', 'schaap'],
        ['De eend zwemt in de vijver.', 'Die Ente schwimmt im Teich.', '🦆', 'eend'],
      ],
      dialog: [
        ['Welk dier geeft melk?', 'Welches Tier gibt Milch?', 'De koe.', ['De tractor.', 'Op zondag.']],
        ['Mag ik het paard aaien?', 'Darf ich das Pferd streicheln?', 'Ja, maar wees voorzichtig.', ['Ik lust geen soep.', 'Het is groen.']],
      ],
    },
    {
      id: 'dierentuin', nl: 'In de dierentuin', de: 'Im Zoo', bild: '🦁', klasse: 3,
      woerter: [
        ['de leeuw', 'Löwe', '🦁'], ['de tijger', 'Tiger', '🐯'], ['de olifant', 'Elefant', '🐘'], ['de aap', 'Affe', '🐵'], ['de giraf', 'Giraffe', '🦒'],
        ['de zebra', 'Zebra', '🦓'], ['de krokodil', 'Krokodil', '🐊'], ['de pinguïn', 'Pinguin', '🐧'], ['de beer', 'Bär', '🐻'],
        ['de kangoeroe', 'Känguru', '🦘'], ['het nijlpaard', 'Nilpferd', '🦛'],
      ],
      saetze: [
        ['De giraf heeft een lange nek.', 'Die Giraffe hat einen langen Hals.', '🦒', 'nek'],
        ['De olifant is groot en grijs.', 'Der Elefant ist groß und grau.', '🐘', 'olifant'],
        ['De aap houdt van bananen.', 'Der Affe mag Bananen.', '🐵', 'aap'],
        ['Een kangoeroe kan springen.', 'Ein Känguru kann springen.', '🦘', 'springen'],
        ['De leeuw is de koning.', 'Der Löwe ist der König.', '🦁', 'leeuw'],
        ['Pinguïns leven in de kou.', 'Pinguine leben in der Kälte.', '🐧', 'Pinguïns'],
      ],
      dialog: [
        ['Wat is je lievelingsdier?', 'Was ist dein Lieblingstier?', 'Ik hou van zebra\'s.', ['Het gaat goed.', 'Op maandag.']],
        ['Kan een pinguïn vliegen?', 'Kann ein Pinguin fliegen?', 'Nee, dat kan hij niet.', ['Ja, graag.', 'Dat is mijn mama.']],
      ],
    },
    {
      id: 'weer', nl: 'Het weer', de: 'Wetter', bild: '🌦️', klasse: 3,
      woerter: [
        ['zonnig', 'sonnig', '☀️', 'het'], ['regenachtig', 'regnerisch', '🌧️', 'het'], ['winderig', 'windig', '🌬️', 'het'],
        ['bewolkt', 'bewölkt', '☁️', 'het'], ['mistig', 'neblig', '🌫️', 'het'], ['koud', 'kalt', '🥶', 'het'], ['warm', 'warm', '🥵', 'het'],
        ['de sneeuw', 'Schnee', '🌨️', 'stoff'], ['het onweer', 'Gewitter', '⛈️', 'stoff'], ['de regenboog', 'Regenbogen', '🌈'],
      ],
      saetze: [
        ['Het is vandaag zonnig.', 'Heute ist es sonnig.', '☀️', 'zonnig'],
        ['Het regent. Neem je paraplu mee.', 'Es regnet. Nimm deinen Schirm mit.', '☂️', 'paraplu'],
        ['Het sneeuwt! We maken een sneeuwpop.', 'Es schneit! Wir bauen einen Schneemann.', '⛄', 'sneeuwpop'],
        ['Het waait. Mijn vlieger vliegt hoog.', 'Es ist windig. Mein Drachen fliegt hoch.', '🪁', 'vlieger'],
        ['Kijk, een regenboog!', 'Schau, ein Regenbogen!', '🌈', 'regenboog'],
        ['Het is bewolkt en grijs.', 'Es ist bewölkt und grau.', '☁️', 'bewolkt'],
      ],
      dialog: [
        ['Wat voor weer is het?', 'Wie ist das Wetter?', 'Het is zonnig en warm.', ['Ik ben negen.', 'Een glas water, alsjeblieft.']],
        ['Is het koud buiten?', 'Ist es draußen kalt?', 'Ja. Trek je jas aan.', ['Dat is mijn broer.', 'Ik vind rekenen leuk.']],
      ],
    },
    {
      id: 'seizoenen', nl: 'Seizoenen en natuur', de: 'Jahreszeiten und Natur', bild: '🍂', klasse: 3,
      woerter: [
        ['de lente', 'Frühling', '🌱', 'het'], ['de zomer', 'Sommer', '🌞', 'het'], ['de herfst', 'Herbst', '🍂', 'het'], ['de winter', 'Winter', '❄️', 'het'],
        ['de boom', 'Baum', '🌳'], ['de bloem', 'Blume', '🌸'], ['het blad', 'Blatt', '🍁'], ['de maan', 'Mond', '🌙', 'die'], ['de berg', 'Berg', '⛰️'],
        ['het bos', 'Wald', '🌲'], ['de ster', 'Stern', '⭐'],
      ],
      saetze: [
        ['In de lente groeien de bloemen.', 'Im Frühling wachsen die Blumen.', '🌷', 'lente'],
        ['In de zomer gaan we naar het strand.', 'Im Sommer gehen wir an den Strand.', '🏖️', 'zomer'],
        ['In de herfst vallen de bladeren.', 'Im Herbst fallen die Blätter.', '🍂', 'herfst'],
        ['In de winter is het koud.', 'Im Winter ist es kalt.', '❄️', 'winter'],
        ['De maan schijnt in de nacht.', 'Der Mond scheint in der Nacht.', '🌙', 'maan'],
        ['We wandelen in het bos.', 'Wir wandern im Wald.', '🌲', 'bos'],
      ],
      dialog: [
        ['Wat is je lievelingsseizoen?', 'Was ist deine Lieblingsjahreszeit?', 'Ik hou van de zomer.', ['Dat is een peer.', 'Welterusten!']],
        ['Wat doe je in de winter?', 'Was machst du im Winter?', 'Ik ga schaatsen.', ['Dat is een lepel.', 'Twaalf euro.']],
      ],
    },
  ],
};
