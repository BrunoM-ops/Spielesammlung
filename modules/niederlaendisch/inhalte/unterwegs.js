// Bereich „Onderweg“ – Format der Einträge: siehe ../woerter.js
//   Das Thema „weg“ hat zusätzlich das Weg-Spiel (Übung „weg“).
export default {
  id: 'unterwegs', nl: 'Onderweg', de: 'Unterwegs', bild: '🗺️',
  themen: [
    {
      id: 'stad', nl: 'In de stad', de: 'In der Stadt', bild: '🏙️', klasse: 3,
      woerter: [
        ['het ziekenhuis', 'Krankenhaus', '🏥'], ['de kerk', 'Kirche', '⛪'], ['de supermarkt', 'Supermarkt', '🏪'], ['het station', 'Bahnhof', '🚉'],
        ['het park', 'Park', '🏞️'], ['het postkantoor', 'Post', '🏣'], ['het hotel', 'Hotel', '🏨'], ['het kasteel', 'Burg / Schloss', '🏰'],
        ['de bioscoop', 'Kino', '🎦'], ['de speeltuin', 'Spielplatz', '🛝'], ['het museum', 'Museum', '🏛️'], ['de bakker', 'Bäcker', '🥐'],
      ],
      saetze: [
        ['Het ziekenhuis is naast het park.', 'Das Krankenhaus ist neben dem Park.', '🏥', 'ziekenhuis'],
        ['Zullen we naar de bioscoop gaan?', 'Wollen wir ins Kino gehen?', '🎦', 'bioscoop'],
        ['We kopen eten in de supermarkt.', 'Wir kaufen Essen im Supermarkt.', '🏪', 'supermarkt'],
        ['De trein staat op het station.', 'Der Zug steht am Bahnhof.', '🚉', 'station'],
        ['Ik speel in de speeltuin.', 'Ich spiele auf dem Spielplatz.', '🛝', 'speeltuin'],
        ['De koning woont in een kasteel.', 'Der König wohnt in einem Schloss.', '🏰', 'kasteel'],
      ],
      dialog: [
        ['Is er een bioscoop in jouw stad?', 'Gibt es ein Kino in deiner Stadt?', 'Ja, er is er één.', ['Ik vind appels lekker.', 'Welterusten!']],
        ['Waar woon je?', 'Wo wohnst du?', 'Ik woon in een kleine stad.', ['Ik ben tien.', 'Dat is een pen.']],
      ],
    },
    {
      id: 'vervoer', nl: 'Vervoer', de: 'Verkehrsmittel', bild: '🚌', klasse: 3,
      woerter: [
        ['de auto', 'Auto', '🚗'], ['de bus', 'Bus', '🚌'], ['de trein', 'Zug', '🚆'], ['de fiets', 'Fahrrad', '🚲'], ['het vliegtuig', 'Flugzeug', '✈️'],
        ['het schip', 'Schiff', '🚢'], ['de boot', 'Boot', '⛵'], ['de taxi', 'Taxi', '🚕'], ['de helikopter', 'Hubschrauber', '🚁'], ['de vrachtwagen', 'Lastwagen', '🚚'],
        ['de step', 'Roller', '🛴'], ['de motor', 'Motorrad', '🏍️'],
      ],
      saetze: [
        ['Ik ga met de bus naar school.', 'Ich fahre mit dem Bus zur Schule.', '🚌', 'bus'],
        ['We gaan met het vliegtuig op vakantie.', 'Wir fliegen mit dem Flugzeug in den Urlaub.', '✈️', 'vliegtuig'],
        ['Ik ga op de fiets naar het park.', 'Ich fahre mit dem Rad zum Park.', '🚲', 'fiets'],
        ['De trein is snel.', 'Der Zug ist schnell.', '🚆', 'trein'],
        ['Het schip vaart op zee.', 'Das Schiff fährt auf dem Meer.', '🚢', 'schip'],
        ['Papa rijdt in een rode auto.', 'Papa fährt ein rotes Auto.', '🚗', 'auto'],
      ],
      dialog: [
        ['Hoe ga je naar school?', 'Wie kommst du zur Schule?', 'Ik ga op de fiets.', ['Het is zonnig.', 'Ja, graag.']],
        ['Mag ik met de fiets?', 'Darf ich mit dem Rad fahren?', 'Ja, maar zet je helm op.', ['Het gaat goed.', 'Twaalf euro.']],
      ],
    },
    {
      id: 'weg', nl: 'De weg vragen', de: 'Wegbeschreibung', bild: '🧭', klasse: 4, weg: true,
      woerter: [
        ['links', 'links', '⬅️', 'het'], ['rechts', 'rechts', '➡️', 'het'], ['rechtdoor', 'geradeaus', '⬆️', 'het'],
        ['omdraaien', 'umdrehen', '🔄', 'ruf'], ['het stoplicht', 'Ampel', '🚦'], ['het zebrapad', 'Zebrastreifen', '🚸'],
        ['de brug', 'Brücke', '🌉'], ['de straat', 'Straße', '🛣️'], ['de plattegrond', 'Stadtplan', '🗺️'], ['de hoek', 'Ecke', '📐'],
      ],
      saetze: [
        ['Ga rechtdoor.', 'Geh geradeaus.', '⬆️', 'rechtdoor'],
        ['Ga bij het stoplicht linksaf.', 'Bieg an der Ampel links ab.', '🚦', 'linksaf'],
        ['Ga op de hoek rechtsaf.', 'Bieg an der Ecke rechts ab.', '➡️', 'rechtsaf'],
        ['Steek over bij het zebrapad.', 'Geh am Zebrastreifen über die Straße.', '🚸', 'zebrapad'],
        ['Ga over de brug.', 'Geh über die Brücke.', '🌉', 'brug'],
        ['Het museum is aan de linkerkant.', 'Das Museum ist auf der linken Seite.', '🏛️', 'linkerkant'],
      ],
      dialog: [
        ['Pardon, waar is het station?', 'Entschuldigung, wo ist der Bahnhof?', 'Ga rechtdoor. Het is aan de rechterkant.', ['Ik hou van treinen.', 'Het is twaalf uur.']],
        ['Is het ver?', 'Ist es weit?', 'Nee, maar vijf minuten.', ['Ja, ik heb honger.', 'Dat is mijn broer.']],
        ['Hoe kom ik bij het park?', 'Wie komme ich zum Park?', 'Ga bij het stoplicht linksaf.', ['Ik speel voetbal.', 'Een kopje thee, alstublieft.']],
        ['Bedankt voor je hulp!', 'Danke für deine Hilfe!', 'Graag gedaan!', ['Ga rechtdoor.', 'Het is bewolkt.']],
      ],
    },
    {
      id: 'winkelen', nl: 'Winkelen', de: 'Einkaufen', bild: '🛒', klasse: 4,
      woerter: [
        ['het geld', 'Geld', '💶', 'stoff'], ['de munt', 'Münze', '🪙'], ['de tas', 'Tasche', '🛍️'], ['de winkelwagen', 'Einkaufswagen', '🛒'],
        ['de prijs', 'Preis', '🏷️', 'die'], ['de bon', 'Kassenbon', '🧾'], ['de portemonnee', 'Geldbeutel', '👛'], ['de winkel', 'Laden', '🏬'],
      ],
      saetze: [
        ['Hoeveel kost het T-shirt?', 'Wie viel kostet das T-Shirt?', '👕', 'kost'],
        ['Het kost vijf euro.', 'Es kostet fünf Euro.', '💶', 'euro'],
        ['Ik leg de appels in de winkelwagen.', 'Ich lege die Äpfel in den Einkaufswagen.', '🛒', 'winkelwagen'],
        ['Mijn geld zit in mijn portemonnee.', 'Mein Geld ist in meinem Geldbeutel.', '👛', 'geld'],
        ['Ik wil graag deze pet.', 'Ich hätte gern diese Kappe.', '🧢', 'pet'],
        ['De winkel is open.', 'Der Laden ist geöffnet.', '🏬', 'winkel'],
      ],
      dialog: [
        ['Kan ik je helpen?', 'Kann ich dir helfen?', 'Ja, graag. Ik zoek een pet.', ['Ik ben negen.', 'Ga rechtdoor.']],
        ['Hoeveel kost dat?', 'Wie viel kostet das?', 'Dat kost drie euro.', ['Het is blauw.', 'Op maandag.']],
        ['Alsjeblieft, je bon.', 'Bitte schön, dein Kassenbon.', 'Dank u wel. Tot ziens!', ['Ga linksaf.', 'Ik heb honger.']],
        ['Wil je een tasje?', 'Möchtest du eine Tüte?', 'Nee, dank u.', ['In juli.', 'Dat is mijn hond.']],
      ],
    },
  ],
};
