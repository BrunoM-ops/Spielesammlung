// Bereich „At home“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'zuhause', en: 'At home', de: 'Zu Hause', bild: '🏠',
  themen: [
    {
      id: 'home', en: 'My home', de: 'Mein Zuhause', bild: '🏠', klasse: 3,
      woerter: [
        ['house', 'Haus', '🏠'], ['door', 'Tür', '🚪'], ['window', 'Fenster', '🪟'], ['bed', 'Bett', '🛏️'], ['sofa', 'Sofa', '🛋️'],
        ['chair', 'Stuhl', '🪑'], ['bath', 'Badewanne', '🛁'], ['shower', 'Dusche', '🚿'], ['toilet', 'Toilette', '🚽'],
        ['mirror', 'Spiegel', '🪞'], ['clock', 'Uhr', '🕰️'], ['TV', 'Fernseher', '📺'], ['lamp', 'Lampe', '💡'],
      ],
      saetze: [
        ['The cat is on the sofa.', 'Die Katze ist auf dem Sofa.', '🛋️', 'sofa'],
        ['The teddy is in the bed.', 'Der Teddy ist im Bett.', '🛏️', 'bed'],
        ['Please close the door.', 'Bitte schließ die Tür.', '🚪', 'door'],
        ['Open the window, please.', 'Öffne bitte das Fenster.', '🪟', 'window'],
        ['I watch TV in the living room.', 'Ich schaue im Wohnzimmer fern.', '📺', 'TV'],
        ['The ball is under the chair.', 'Der Ball ist unter dem Stuhl.', '🪑', 'under'],
      ],
      dialog: [
        ['Where is the cat?', 'Wo ist die Katze?', "It's on the sofa.", ["It's Monday.", "I'm hungry."]],
        ['Where is your bedroom?', 'Wo ist dein Schlafzimmer?', "It's upstairs.", ['Yes, please.', "It's blue and red."]],
        ['Can I watch TV?', 'Darf ich fernsehen?', 'Yes, you can.', ["I'm nine.", 'Good morning!']],
      ],
    },
    {
      id: 'kitchen', en: 'In the kitchen', de: 'In der Küche', bild: '🍳', klasse: 3,
      woerter: [
        ['plate', 'Teller', '🍽️'], ['cup', 'Tasse', '☕'], ['glass', 'Glas', '🥛'], ['bowl', 'Schüssel', '🥣'], ['spoon', 'Löffel', '🥄'],
        ['knife', 'Messer', '🔪'], ['pan', 'Pfanne', '🍳'], ['teapot', 'Teekanne', '🫖'], ['jar', 'Glas (mit Deckel)', '🫙'],
        ['salt', 'Salz', '🧂', 'ohne'], ['bottle', 'Flasche', '🍾'],
      ],
      saetze: [
        ['Put the plate on the table.', 'Stell den Teller auf den Tisch.', '🍽️', 'plate'],
        ['I eat my cereal from a bowl.', 'Ich esse mein Müsli aus einer Schüssel.', '🥣', 'bowl'],
        ['Can I have a glass of milk?', 'Kann ich ein Glas Milch haben?', '🥛', 'glass'],
        ['Mum is cooking eggs in the pan.', 'Mama brät Eier in der Pfanne.', '🍳', 'pan'],
        ['Be careful with the knife!', 'Pass auf mit dem Messer!', '🔪', 'knife'],
        ['Grandma makes tea in the teapot.', 'Oma macht Tee in der Teekanne.', '🫖', 'teapot'],
      ],
      dialog: [
        ['Can you help me in the kitchen?', 'Kannst du mir in der Küche helfen?', 'Yes, of course.', ["It's Friday.", "I'm from Germany."]],
        ['Where is the salt?', 'Wo ist das Salz?', "It's next to the cup.", ['I like football.', "I'm tired."]],
      ],
    },
    {
      id: 'things', en: 'Things at home', de: 'Dinge im Haushalt', bild: '🧸', klasse: 3,
      woerter: [
        ['key', 'Schlüssel', '🔑'], ['toothbrush', 'Zahnbürste', '🪥'], ['soap', 'Seife', '🧼', 'ohne'], ['teddy', 'Teddy', '🧸'],
        ['broom', 'Besen', '🧹'], ['bucket', 'Eimer', '🪣'], ['phone', 'Telefon / Handy', '📱'], ['umbrella', 'Regenschirm', '☂️'],
        ['basket', 'Korb', '🧺'], ['box', 'Kiste', '📦'], ['sponge', 'Schwamm', '🧽'], ['bin', 'Mülleimer', '🗑️'],
      ],
      saetze: [
        ["Where is my key?", 'Wo ist mein Schlüssel?', '🔑', 'key'],
        ['Wash your hands with soap.', 'Wasch deine Hände mit Seife.', '🧼', 'soap'],
        ['My teddy is very old.', 'Mein Teddy ist sehr alt.', '🧸', 'teddy'],
        ['Take an umbrella. It is raining.', 'Nimm einen Regenschirm. Es regnet.', '☂️', 'umbrella'],
        ['Put the paper in the bin.', 'Wirf das Papier in den Mülleimer.', '🗑️', 'bin'],
        ['The toys are in the box.', 'Die Spielsachen sind in der Kiste.', '📦', 'box'],
      ],
    },
  ],
};
