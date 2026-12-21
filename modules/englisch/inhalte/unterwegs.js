// Bereich „Out and about“ – Format der Einträge: siehe ../woerter.js
//   Das Thema „directions“ hat zusätzlich das Weg-Spiel (Übung „weg“).
export default {
  id: 'unterwegs', en: 'Out and about', de: 'Unterwegs', bild: '🗺️',
  themen: [
    {
      id: 'town', en: 'In town', de: 'In der Stadt', bild: '🏙️', klasse: 3,
      woerter: [
        ['hospital', 'Krankenhaus', '🏥'], ['church', 'Kirche', '⛪'], ['supermarket', 'Supermarkt', '🏪'], ['station', 'Bahnhof', '🚉'],
        ['park', 'Park', '🏞️'], ['post office', 'Post', '🏣'], ['bank', 'Bank', '🏦'], ['hotel', 'Hotel', '🏨'], ['castle', 'Burg', '🏰'],
        ['cinema', 'Kino', '🎦'], ['playground', 'Spielplatz', '🛝'], ['museum', 'Museum', '🏛️'],
      ],
      saetze: [
        ['The hospital is next to the park.', 'Das Krankenhaus ist neben dem Park.', '🏥', 'hospital'],
        ["Let's go to the cinema!", 'Lass uns ins Kino gehen!', '🎦', 'cinema'],
        ['We buy food at the supermarket.', 'Wir kaufen Essen im Supermarkt.', '🏪', 'supermarket'],
        ['The train is at the station.', 'Der Zug ist am Bahnhof.', '🚉', 'station'],
        ['I play at the playground.', 'Ich spiele auf dem Spielplatz.', '🛝', 'playground'],
        ['The king lives in a castle.', 'Der König wohnt in einer Burg.', '🏰', 'castle'],
      ],
      dialog: [
        ['Is there a cinema in your town?', 'Gibt es ein Kino in deiner Stadt?', 'Yes, there is.', ['I like apples.', 'Good night!']],
        ['Where do you live?', 'Wo wohnst du?', 'I live in a small town.', ["I'm ten.", "It's a pen."]],
      ],
    },
    {
      id: 'transport', en: 'Transport', de: 'Verkehrsmittel', bild: '🚌', klasse: 3,
      woerter: [
        ['car', 'Auto', '🚗'], ['bus', 'Bus', '🚌'], ['train', 'Zug', '🚆'], ['bike', 'Fahrrad', '🚲'], ['plane', 'Flugzeug', '✈️'],
        ['ship', 'Schiff', '🚢'], ['boat', 'Boot', '⛵'], ['taxi', 'Taxi', '🚕'], ['helicopter', 'Hubschrauber', '🚁'], ['lorry', 'Lastwagen', '🚚'],
        ['scooter', 'Roller', '🛴'], ['motorbike', 'Motorrad', '🏍️'],
      ],
      saetze: [
        ['I go to school by bus.', 'Ich fahre mit dem Bus zur Schule.', '🚌', 'bus'],
        ['We go on holiday by plane.', 'Wir fliegen mit dem Flugzeug in den Urlaub.', '✈️', 'plane'],
        ['I ride my bike to the park.', 'Ich fahre mit dem Rad zum Park.', '🚲', 'bike'],
        ['The train is fast.', 'Der Zug ist schnell.', '🚆', 'train'],
        ['The ship is on the sea.', 'Das Schiff ist auf dem Meer.', '🚢', 'ship'],
        ['Dad drives a red car.', 'Papa fährt ein rotes Auto.', '🚗', 'car'],
      ],
      dialog: [
        ['How do you get to school?', 'Wie kommst du zur Schule?', 'I walk to school.', ["It's sunny.", 'Yes, please.']],
        ['Can I go by bike?', 'Darf ich mit dem Rad fahren?', 'Yes, but wear a helmet.', ["I'm fine.", 'Twelve pounds.']],
      ],
    },
    {
      id: 'directions', en: 'Directions', de: 'Wegbeschreibung', bild: '🧭', klasse: 4, weg: true,
      woerter: [
        ['left', 'links', '⬅️', 'ohne'], ['right', 'rechts', '➡️', 'ohne'], ['straight on', 'geradeaus', '⬆️', 'ohne'],
        ['turn around', 'umdrehen', '🔄', 'ohne'], ['traffic lights', 'Ampel', '🚦', 'mehr'], ['zebra crossing', 'Zebrastreifen', '🚸'],
        ['bridge', 'Brücke', '🌉'], ['road', 'Straße', '🛣️'], ['map', 'Stadtplan / Karte', '🗺️'], ['corner', 'Ecke', '📐'],
      ],
      saetze: [
        ['Go straight on.', 'Geh geradeaus.', '⬆️', 'straight'],
        ['Turn left at the traffic lights.', 'Bieg an der Ampel links ab.', '🚦', 'left'],
        ['Turn right at the corner.', 'Bieg an der Ecke rechts ab.', '➡️', 'right'],
        ['Cross the road at the zebra crossing.', 'Geh am Zebrastreifen über die Straße.', '🚸', 'Cross'],
        ['Go over the bridge.', 'Geh über die Brücke.', '🌉', 'bridge'],
        ['The bank is on your left.', 'Die Bank ist auf deiner linken Seite.', '🏦', 'left'],
      ],
      dialog: [
        ['Excuse me, where is the station?', 'Entschuldigung, wo ist der Bahnhof?', 'Go straight on. It is on the right.', ['I like trains.', "It's twelve o'clock."]],
        ['Is it far?', 'Ist es weit?', "No, it's only five minutes.", ['Yes, I am hungry.', "It's my brother."]],
        ['How do I get to the park?', 'Wie komme ich zum Park?', 'Turn left at the traffic lights.', ['I play football.', 'A cup of tea, please.']],
        ['Thank you for your help!', 'Danke für deine Hilfe!', "You're welcome!", ['Go straight on.', "It's cloudy."]],
      ],
    },
    {
      id: 'shopping', en: 'Shopping', de: 'Einkaufen', bild: '🛒', klasse: 4,
      woerter: [
        ['money', 'Geld', '💶', 'ohne'], ['coin', 'Münze', '🪙'], ['shopping bag', 'Einkaufstasche', '🛍️'], ['trolley', 'Einkaufswagen', '🛒'],
        ['price', 'Preis', '🏷️'], ['receipt', 'Kassenbon', '🧾'], ['purse', 'Geldbeutel', '👛'], ['shop', 'Laden', '🏬'],
      ],
      saetze: [
        ['How much is the T-shirt?', 'Wie viel kostet das T-Shirt?', '👕', 'much'],
        ["It's five pounds.", 'Es kostet fünf Pfund.', '💷', 'pounds'],
        ['I put the apples in the trolley.', 'Ich lege die Äpfel in den Einkaufswagen.', '🛒', 'trolley'],
        ['My money is in my purse.', 'Mein Geld ist in meinem Geldbeutel.', '👛', 'purse'],
        ["I'd like this cap, please.", 'Ich hätte gern diese Kappe, bitte.', '🧢', 'cap'],
        ['The shop is open.', 'Der Laden ist geöffnet.', '🏬', 'open'],
      ],
      dialog: [
        ['Can I help you?', 'Kann ich dir helfen?', "Yes, please. I'm looking for a cap.", ["I'm nine.", 'Go straight on.']],
        ['How much is it?', 'Wie viel kostet das?', "It's three pounds.", ["It's blue.", 'On Monday.']],
        ['Here you are.', 'Bitte schön.', 'Thank you. Goodbye!', ['Turn left.', "I'm hungry."]],
        ['Do you want a bag?', 'Möchtest du eine Tüte?', 'No, thank you.', ['In July.', "It's my dog."]],
      ],
    },
  ],
};
