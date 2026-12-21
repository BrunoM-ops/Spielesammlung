// Bereich „Animals and nature“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'tiere', en: 'Animals and nature', de: 'Tiere und Natur', bild: '🐾',
  themen: [
    {
      id: 'animals', en: 'Pets', de: 'Haustiere', bild: '🐶', klasse: 3,
      woerter: [
        ['dog', 'Hund', '🐶'], ['cat', 'Katze', '🐱'], ['mouse', 'Maus', '🐭'], ['rabbit', 'Kaninchen', '🐰'], ['hamster', 'Hamster', '🐹'],
        ['bird', 'Vogel', '🐦'], ['fish', 'Fisch', '🐟'], ['tortoise', 'Schildkröte', '🐢'], ['parrot', 'Papagei', '🦜'], ['snake', 'Schlange', '🐍'],
      ],
      saetze: [
        ['I have got a dog.', 'Ich habe einen Hund.', '🐶', 'dog'],
        ['My cat is black.', 'Meine Katze ist schwarz.', '🐈‍⬛', 'cat'],
        ['The rabbit eats a carrot.', 'Das Kaninchen frisst eine Karotte.', '🐰', 'rabbit'],
        ['The fish can swim.', 'Der Fisch kann schwimmen.', '🐟', 'swim'],
        ['The bird can fly.', 'Der Vogel kann fliegen.', '🐦', 'fly'],
        ['My hamster is small and brown.', 'Mein Hamster ist klein und braun.', '🐹', 'hamster'],
      ],
      dialog: [
        ['Have you got a pet?', 'Hast du ein Haustier?', 'Yes, I have got a cat.', ["It's Tuesday.", "I'm fine."]],
        ["What's your cat's name?", 'Wie heißt deine Katze?', 'Her name is Mimi.', ['I like pizza.', "It's on the table."]],
        ['What can your dog do?', 'Was kann dein Hund?', 'It can run and jump.', ['In May.', 'A glass of water, please.']],
      ],
    },
    {
      id: 'farm', en: 'On the farm', de: 'Auf dem Bauernhof', bild: '🚜', klasse: 3,
      woerter: [
        ['cow', 'Kuh', '🐮'], ['pig', 'Schwein', '🐷'], ['sheep', 'Schaf', '🐑'], ['horse', 'Pferd', '🐴'], ['goat', 'Ziege', '🐐'],
        ['hen', 'Huhn', '🐔'], ['duck', 'Ente', '🦆'], ['donkey', 'Esel', '🫏'], ['tractor', 'Traktor', '🚜'], ['farmer', 'Bäuerin / Bauer', '🧑‍🌾'],
      ],
      saetze: [
        ['The cow gives milk.', 'Die Kuh gibt Milch.', '🐮', 'cow'],
        ['The hen lays eggs.', 'Das Huhn legt Eier.', '🥚', 'hen'],
        ['The pig is pink and fat.', 'Das Schwein ist rosa und dick.', '🐷', 'pig'],
        ['The farmer drives a tractor.', 'Der Bauer fährt Traktor.', '🚜', 'tractor'],
        ['A sheep says baa.', 'Ein Schaf macht mäh.', '🐑', 'sheep'],
        ['The duck is on the pond.', 'Die Ente ist auf dem Teich.', '🦆', 'duck'],
      ],
    },
    {
      id: 'zoo', en: 'At the zoo', de: 'Im Zoo', bild: '🦁', klasse: 3,
      woerter: [
        ['lion', 'Löwe', '🦁'], ['tiger', 'Tiger', '🐯'], ['elephant', 'Elefant', '🐘'], ['monkey', 'Affe', '🐵'], ['giraffe', 'Giraffe', '🦒'],
        ['zebra', 'Zebra', '🦓'], ['crocodile', 'Krokodil', '🐊'], ['penguin', 'Pinguin', '🐧'], ['bear', 'Bär', '🐻'],
        ['kangaroo', 'Känguru', '🦘'], ['hippo', 'Nilpferd', '🦛'],
      ],
      saetze: [
        ['The giraffe has got a long neck.', 'Die Giraffe hat einen langen Hals.', '🦒', 'neck'],
        ['The elephant is big and grey.', 'Der Elefant ist groß und grau.', '🐘', 'elephant'],
        ['The monkey likes bananas.', 'Der Affe mag Bananen.', '🐵', 'monkey'],
        ['A kangaroo can jump.', 'Ein Känguru kann springen.', '🦘', 'jump'],
        ['The lion is the king.', 'Der Löwe ist der König.', '🦁', 'lion'],
        ['Penguins live in the cold.', 'Pinguine leben in der Kälte.', '🐧', 'Penguins'],
      ],
      dialog: [
        ["What's your favourite animal?", 'Was ist dein Lieblingstier?', 'I like zebras.', ["I'm fine.", 'On Monday.']],
        ['Can a penguin fly?', 'Kann ein Pinguin fliegen?', "No, it can't.", ['Yes, please.', "It's my mum."]],
      ],
    },
    {
      id: 'weather', en: 'Weather', de: 'Wetter', bild: '🌦️', klasse: 3,
      woerter: [
        ['sunny', 'sonnig', '☀️', 'ohne'], ['rainy', 'regnerisch', '🌧️', 'ohne'], ['snowy', 'verschneit', '🌨️', 'ohne'],
        ['windy', 'windig', '🌬️', 'ohne'], ['cloudy', 'bewölkt', '☁️', 'ohne'], ['foggy', 'neblig', '🌫️', 'ohne'],
        ['stormy', 'stürmisch', '⛈️', 'ohne'], ['rainbow', 'Regenbogen', '🌈'],
      ],
      saetze: [
        ["It's sunny today.", 'Heute ist es sonnig.', '☀️', 'sunny'],
        ["It's raining. Take your umbrella.", 'Es regnet. Nimm deinen Schirm.', '☂️', 'umbrella'],
        ["It's snowing! Let's build a snowman.", 'Es schneit! Lass uns einen Schneemann bauen.', '⛄', 'snowman'],
        ["It's windy. My kite can fly.", 'Es ist windig. Mein Drachen kann fliegen.', '🪁', 'windy'],
        ['Look, a rainbow!', 'Schau, ein Regenbogen!', '🌈', 'rainbow'],
        ["It's cloudy and grey.", 'Es ist bewölkt und grau.', '☁️', 'cloudy'],
      ],
      dialog: [
        ["What's the weather like?", 'Wie ist das Wetter?', "It's sunny and warm.", ["I'm nine.", 'A glass of water, please.']],
        ['Is it cold outside?', 'Ist es draußen kalt?', 'Yes, it is. Put on your coat.', ["It's my brother.", 'I like maths.']],
      ],
    },
    {
      id: 'seasons', en: 'Seasons and nature', de: 'Jahreszeiten und Natur', bild: '🍂', klasse: 3,
      woerter: [
        ['spring', 'Frühling', '🌷', 'ohne'], ['summer', 'Sommer', '🌞', 'ohne'], ['autumn', 'Herbst', '🍂', 'ohne'], ['winter', 'Winter', '❄️', 'ohne'],
        ['tree', 'Baum', '🌳'], ['flower', 'Blume', '🌸'], ['leaf', 'Blatt', '🍁'], ['moon', 'Mond', '🌙'], ['mountain', 'Berg', '⛰️'],
        ['forest', 'Wald', '🌲'], ['river', 'Fluss', '🏞️'],
      ],
      saetze: [
        ['In spring the flowers grow.', 'Im Frühling wachsen die Blumen.', '🌷', 'spring'],
        ['In summer we go to the beach.', 'Im Sommer gehen wir an den Strand.', '🏖️', 'summer'],
        ['In autumn the leaves fall down.', 'Im Herbst fallen die Blätter.', '🍂', 'autumn'],
        ['In winter it is cold.', 'Im Winter ist es kalt.', '❄️', 'winter'],
        ['The moon is in the sky at night.', 'Nachts ist der Mond am Himmel.', '🌙', 'moon'],
        ['We go for a walk in the forest.', 'Wir gehen im Wald spazieren.', '🌲', 'forest'],
      ],
      dialog: [
        ["What's your favourite season?", 'Was ist deine Lieblingsjahreszeit?', 'I like summer.', ["It's a pear.", 'Good night!']],
      ],
    },
  ],
};
