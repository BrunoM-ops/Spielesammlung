// Bereich „De camino“ – Format der Einträge: siehe ../woerter.js
//   Das Thema „camino“ hat zusätzlich das Weg-Spiel (Übung „weg“).
export default {
  id: 'unterwegs', es: 'De camino', de: 'Unterwegs', bild: '🗺️',
  themen: [
    {
      id: 'ciudad', es: 'En la ciudad', de: 'In der Stadt', bild: '🏙️',
      woerter: [
        ['el hospital', 'Krankenhaus', '🏥'], ['la iglesia', 'Kirche', '⛪'], ['el supermercado', 'Supermarkt', '🏪'], ['la estación', 'Bahnhof', '🚉'],
        ['el parque', 'Park', '🏞️'], ['el banco', 'Bank', '🏦'], ['el hotel', 'Hotel', '🏨'], ['el castillo', 'Burg', '🏰'],
        ['el cine', 'Kino', '🎦'], ['el tobogán', 'Rutsche', '🛝'], ['el museo', 'Museum', '🏛️'], ['la fuente', 'Brunnen', '⛲'],
      ],
      saetze: [
        ['El hospital está al lado del parque.', 'Das Krankenhaus ist neben dem Park.', '🏥', 'hospital'],
        ['¡Vamos al cine!', 'Lass uns ins Kino gehen!', '🎦', 'cine'],
        ['Compramos en el supermercado.', 'Wir kaufen im Supermarkt ein.', '🏪', 'supermercado'],
        ['El tren está en la estación.', 'Der Zug ist am Bahnhof.', '🚉', 'estación'],
        ['Los niños juegan en el tobogán.', 'Die Kinder spielen auf der Rutsche.', '🛝', 'tobogán'],
        ['El rey vive en un castillo.', 'Der König wohnt in einer Burg.', '🏰', 'castillo'],
      ],
      dialog: [
        ['¿Hay un cine en tu ciudad?', 'Gibt es ein Kino in deiner Stadt?', 'Sí, hay uno.', ['Me gustan las manzanas.', '¡Buenas noches!']],
        ['¿Dónde vives?', 'Wo wohnst du?', 'Vivo en una ciudad pequeña.', ['Tengo diez años.', 'Es un lápiz.']],
      ],
    },
    {
      id: 'transporte', es: 'El transporte', de: 'Verkehrsmittel', bild: '🚌',
      woerter: [
        ['el coche', 'Auto', '🚗'], ['el autobús', 'Bus', '🚌'], ['el tren', 'Zug', '🚆'], ['la bicicleta', 'Fahrrad', '🚲'], ['el avión', 'Flugzeug', '✈️'],
        ['el barco', 'Schiff', '🚢'], ['el taxi', 'Taxi', '🚕'], ['el helicóptero', 'Hubschrauber', '🚁'], ['el camión', 'Lastwagen', '🚚'],
        ['la moto', 'Motorrad', '🏍️'], ['la ambulancia', 'Krankenwagen', '🚑'],
      ],
      saetze: [
        ['Voy a la escuela en autobús.', 'Ich fahre mit dem Bus zur Schule.', '🚌', 'autobús'],
        ['Vamos a España en avión.', 'Wir fliegen mit dem Flugzeug nach Spanien.', '✈️', 'avión'],
        ['Mi bicicleta es roja.', 'Mein Fahrrad ist rot.', '🚲', 'bicicleta'],
        ['El tren es muy rápido.', 'Der Zug ist sehr schnell.', '🚆', 'tren'],
        ['El barco está en el mar.', 'Das Schiff ist auf dem Meer.', '🚢', 'barco'],
        ['Papá tiene un coche azul.', 'Papa hat ein blaues Auto.', '🚗', 'coche'],
      ],
      dialog: [
        ['¿Cómo vas a la escuela?', 'Wie kommst du zur Schule?', 'Voy a pie.', ['Hace sol.', 'Sí, por favor.']],
        ['¿Puedo ir en bicicleta?', 'Darf ich mit dem Rad fahren?', 'Sí, pero ponte el casco.', ['Estoy bien.', 'Son doce euros.']],
      ],
    },
    {
      id: 'camino', es: 'El camino', de: 'Wegbeschreibung', bild: '🧭', schwer: true, weg: true,
      woerter: [
        ['a la izquierda', 'nach links', '⬅️', 'Está a la izquierda.'], ['a la derecha', 'nach rechts', '➡️', 'Está a la derecha.'], ['todo recto', 'geradeaus', '⬆️', 'Sigue todo recto.'],
        ['el semáforo', 'Ampel', '🚦'], ['el paso de cebra', 'Zebrastreifen', '🚸'], ['el puente', 'Brücke', '🌉'],
        ['la calle', 'Straße', '🛣️'], ['el mapa', 'Karte / Stadtplan', '🗺️'], ['la esquina', 'Ecke', '📐'], ['la brújula', 'Kompass', '🧭'],
      ],
      saetze: [
        ['Sigue todo recto.', 'Geh geradeaus.', '⬆️', 'recto'],
        ['Gira a la izquierda en el semáforo.', 'Bieg an der Ampel links ab.', '🚦', 'izquierda'],
        ['Gira a la derecha en la esquina.', 'Bieg an der Ecke rechts ab.', '➡️', 'derecha'],
        ['Cruza la calle por el paso de cebra.', 'Geh am Zebrastreifen über die Straße.', '🚸', 'Cruza'],
        ['Pasa por el puente.', 'Geh über die Brücke.', '🌉', 'puente'],
        ['El banco está a la izquierda.', 'Die Bank ist auf der linken Seite.', '🏦', 'banco'],
      ],
      dialog: [
        ['Perdón, ¿dónde está la estación?', 'Entschuldigung, wo ist der Bahnhof?', 'Sigue todo recto. Está a la derecha.', ['Me gustan los trenes.', 'Son las doce.']],
        ['¿Está lejos?', 'Ist es weit?', 'No, son solo cinco minutos.', ['Sí, tengo hambre.', 'Es mi hermano.']],
        ['¿Cómo llego al parque?', 'Wie komme ich zum Park?', 'Gira a la izquierda en el semáforo.', ['Juego al fútbol.', 'Un té, por favor.']],
        ['¡Gracias por tu ayuda!', 'Danke für deine Hilfe!', '¡De nada!', ['Todo recto.', 'Hay niebla.']],
      ],
    },
    {
      id: 'compras', es: 'De compras', de: 'Einkaufen', bild: '🛒', schwer: true,
      woerter: [
        ['el dinero', 'Geld', '💶', 'ohne'], ['la moneda', 'Münze', '🪙'], ['la bolsa', 'Einkaufstasche', '🛍️'], ['el carrito', 'Einkaufswagen', '🛒'],
        ['la etiqueta', 'Preisschild', '🏷️'], ['el tique', 'Kassenbon', '🧾'], ['el monedero', 'Geldbeutel', '👛'], ['la tienda', 'Laden', '🏬'],
      ],
      saetze: [
        ['¿Cuánto cuesta la camiseta?', 'Wie viel kostet das T-Shirt?', '👕', 'cuesta'],
        ['Cuesta cinco euros.', 'Es kostet fünf Euro.', '💶', 'euros'],
        ['Pongo las manzanas en el carrito.', 'Ich lege die Äpfel in den Einkaufswagen.', '🛒', 'carrito'],
        ['Mi dinero está en el monedero.', 'Mein Geld ist im Geldbeutel.', '👛', 'monedero'],
        ['Quiero esta gorra, por favor.', 'Ich möchte diese Kappe, bitte.', '🧢', 'gorra'],
        ['La tienda está abierta.', 'Der Laden ist geöffnet.', '🏬', 'abierta'],
      ],
      dialog: [
        ['¿Te puedo ayudar?', 'Kann ich dir helfen?', 'Sí, busco una gorra.', ['Tengo nueve años.', 'Todo recto.']],
        ['¿Cuánto cuesta?', 'Wie viel kostet das?', 'Cuesta tres euros.', ['Es azul.', 'El lunes.']],
        ['Aquí tienes.', 'Bitte schön.', 'Gracias. ¡Adiós!', ['Gira a la izquierda.', 'Tengo hambre.']],
        ['¿Quieres una bolsa?', 'Möchtest du eine Tüte?', 'No, gracias.', ['En julio.', 'Es mi perro.']],
      ],
    },
  ],
};
