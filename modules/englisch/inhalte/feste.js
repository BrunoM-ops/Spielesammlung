// Bereich „Holidays and festivals“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'feste', en: 'Holidays and festivals', de: 'Urlaub und Feste', bild: '🏖️',
  themen: [
    {
      id: 'holidays', en: 'Holidays', de: 'Urlaub', bild: '🏖️', klasse: 4,
      woerter: [
        ['beach', 'Strand', '🏖️'], ['sea', 'Meer', '🌊'], ['suitcase', 'Koffer', '🧳'], ['tent', 'Zelt', '⛺'],
        ['sunglasses', 'Sonnenbrille', '🕶️', 'mehr'], ['sun cream', 'Sonnencreme', '🧴', 'ohne'], ['swimsuit', 'Badeanzug', '🩱'],
        ['shell', 'Muschel', '🐚'], ['camera', 'Kamera', '📷'], ['island', 'Insel', '🏝️'], ['hotel', 'Hotel', '🏨'], ['plane', 'Flugzeug', '✈️'],
      ],
      saetze: [
        ['We go on holiday in summer.', 'Im Sommer fahren wir in den Urlaub.', '🏖️', 'holiday'],
        ['I pack my suitcase.', 'Ich packe meinen Koffer.', '🧳', 'suitcase'],
        ['We swim in the sea.', 'Wir schwimmen im Meer.', '🌊', 'sea'],
        ['I find a shell on the beach.', 'Ich finde eine Muschel am Strand.', '🐚', 'shell'],
        ["Don't forget your sun cream!", 'Vergiss deine Sonnencreme nicht!', '🧴', 'cream'],
        ['We sleep in a tent.', 'Wir schlafen in einem Zelt.', '⛺', 'tent'],
      ],
      dialog: [
        ['Where do you go on holiday?', 'Wohin fährst du in den Urlaub?', 'We go to Spain.', ["It's a pen.", 'Good morning!']],
        ['How do you get there?', 'Wie kommt ihr dahin?', 'We go by plane.', ["I'm happy.", 'It is in the box.']],
        ['What do you do on holiday?', 'Was machst du im Urlaub?', 'I swim and play on the beach.', ['Twelve pounds.', "It's grey."]],
        ['Have you got your passport?', 'Hast du deinen Reisepass?', "Yes, it's in my bag.", ['I like cheese.', 'Turn right.']],
      ],
    },
    {
      id: 'christmas', en: 'Christmas', de: 'Weihnachten', bild: '🎄', klasse: 3,
      woerter: [
        ['Christmas tree', 'Weihnachtsbaum', '🎄'], ['present', 'Geschenk', '🎁'], ['star', 'Stern', '⭐'], ['snowman', 'Schneemann', '⛄'],
        ['candle', 'Kerze', '🕯️'], ['bell', 'Glocke', '🔔'], ['reindeer', 'Rentier', '🦌'], ['Father Christmas', 'Weihnachtsmann', '🎅', 'ohne'],
        ['angel', 'Engel', '👼'], ['cookie', 'Plätzchen', '🍪'],
      ],
      saetze: [
        ['Merry Christmas!', 'Frohe Weihnachten!', '🎄', 'Merry'],
        ['There is a star on the tree.', 'Auf dem Baum ist ein Stern.', '⭐', 'star'],
        ['I have got a present for you.', 'Ich habe ein Geschenk für dich.', '🎁', 'present'],
        ['Father Christmas has got a red coat.', 'Der Weihnachtsmann hat einen roten Mantel.', '🎅', 'red'],
        ['We bake cookies with Grandma.', 'Wir backen Plätzchen mit Oma.', '🍪', 'cookies'],
        ['The reindeer can fly.', 'Die Rentiere können fliegen.', '🦌', 'reindeer'],
      ],
      dialog: [
        ['Merry Christmas!', 'Frohe Weihnachten!', 'Merry Christmas to you too!', ['Go straight on.', "I'm nine."]],
        ['What do you want for Christmas?', 'Was wünschst du dir zu Weihnachten?', 'I want a new bike.', ['On the beach.', "It's cloudy."]],
      ],
    },
    {
      id: 'halloween', en: 'Halloween', de: 'Halloween', bild: '🎃', klasse: 3,
      woerter: [
        ['pumpkin', 'Kürbis', '🎃'], ['ghost', 'Gespenst', '👻'], ['witch', 'Hexe', '🧙'], ['bat', 'Fledermaus', '🦇'], ['spider', 'Spinne', '🕷️'],
        ['skull', 'Totenkopf', '💀'], ['sweets', 'Süßigkeiten', '🍬', 'mehr'], ['mask', 'Maske', '🎭'], ['owl', 'Eule', '🦉'],
        ['vampire', 'Vampir', '🧛'], ['zombie', 'Zombie', '🧟'],
      ],
      saetze: [
        ['Trick or treat!', 'Süßes oder Saures!', '🍬', 'treat'],
        ['The witch has got a black cat.', 'Die Hexe hat eine schwarze Katze.', '🧙', 'witch'],
        ['The ghost says boo!', 'Das Gespenst macht buh!', '👻', 'ghost'],
        ['We carve a pumpkin.', 'Wir schnitzen einen Kürbis.', '🎃', 'pumpkin'],
        ['Bats fly at night.', 'Fledermäuse fliegen nachts.', '🦇', 'night'],
        ['I am a vampire today.', 'Ich bin heute ein Vampir.', '🧛', 'vampire'],
      ],
    },
    {
      id: 'easter', en: 'Easter', de: 'Ostern', bild: '🐣', klasse: 3,
      woerter: [
        ['Easter bunny', 'Osterhase', '🐇'], ['Easter egg', 'Osterei', '🥚'], ['chick', 'Küken', '🐣'], ['nest', 'Nest', '🪺'],
        ['lamb', 'Lamm', '🐑'], ['basket', 'Korb', '🧺'], ['tulip', 'Tulpe', '🌷'], ['chocolate', 'Schokolade', '🍫', 'ohne'],
      ],
      saetze: [
        ['Happy Easter!', 'Frohe Ostern!', '💐', 'Easter'],
        ['The Easter bunny hides the eggs.', 'Der Osterhase versteckt die Eier.', '🐇', 'bunny'],
        ['I find an egg in the garden.', 'Ich finde ein Ei im Garten.', '🥚', 'garden'],
        ['The chick is small and yellow.', 'Das Küken ist klein und gelb.', '🐣', 'chick'],
        ['We paint eggs.', 'Wir bemalen Eier.', '🎨', 'paint'],
        ['My basket is full of chocolate.', 'Mein Korb ist voller Schokolade.', '🧺', 'basket'],
      ],
    },
    {
      id: 'birthday', en: 'Birthday', de: 'Geburtstag', bild: '🎂', klasse: 3,
      woerter: [
        ['birthday cake', 'Geburtstagskuchen', '🎂'], ['candle', 'Kerze', '🕯️'], ['present', 'Geschenk', '🎁'], ['balloon', 'Luftballon', '🎈'],
        ['party', 'Party', '🎉'], ['card', 'Karte', '💌'], ['crown', 'Krone', '👑'], ['party hat', 'Partyhut', '🥳'], ['dice', 'Würfel', '🎲', 'mehr'],
      ],
      saetze: [
        ['Happy birthday!', 'Alles Gute zum Geburtstag!', '🎂', 'birthday'],
        ["I'm nine today.", 'Ich werde heute neun.', '9️⃣', 'nine'],
        ['Blow out the candles!', 'Puste die Kerzen aus!', '🕯️', 'candles'],
        ['This present is for you.', 'Dieses Geschenk ist für dich.', '🎁', 'present'],
        ['Come to my party on Saturday.', 'Komm am Samstag zu meiner Party.', '🎉', 'party'],
        ['We play games with balloons.', 'Wir spielen Spiele mit Luftballons.', '🎈', 'balloons'],
      ],
      dialog: [
        ['Happy birthday! How old are you?', 'Alles Gute! Wie alt wirst du?', "Thank you! I'm ten.", ['Turn left.', "It's in the kitchen."]],
        ['Can you come to my party?', 'Kannst du zu meiner Party kommen?', 'Yes, I can. Thank you!', ['It is rainy.', 'A burger, please.']],
        ['This is for you.', 'Das ist für dich.', 'Wow, thank you!', ['How much is it?', "I'm scared."]],
      ],
    },
  ],
};
