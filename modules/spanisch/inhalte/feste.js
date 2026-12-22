// Bereich „Vacaciones y fiestas“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'feste', es: 'Vacaciones y fiestas', de: 'Urlaub und Feste', bild: '🏖️',
  themen: [
    {
      id: 'vacaciones', es: 'Las vacaciones', de: 'Urlaub', bild: '🏖️',
      woerter: [
        ['la playa', 'Strand', '🏖️'], ['el mar', 'Meer', '🌊', 'Es el mar.'], ['la maleta', 'Koffer', '🧳'], ['la tienda de campaña', 'Zelt', '⛺'],
        ['las gafas de sol', 'Sonnenbrille', '🕶️'], ['la crema solar', 'Sonnencreme', '🧴', 'ohne'], ['el bañador', 'Badehose / Badeanzug', '🩱'],
        ['la concha', 'Muschel', '🐚'], ['la cámara', 'Kamera', '📷'], ['la isla', 'Insel', '🏝️'], ['el cangrejo', 'Krebs', '🦀'],
      ],
      saetze: [
        ['En verano vamos de vacaciones.', 'Im Sommer fahren wir in den Urlaub.', '🌞', 'vacaciones'],
        ['Hago la maleta.', 'Ich packe den Koffer.', '🧳', 'maleta'],
        ['Nadamos en el mar.', 'Wir schwimmen im Meer.', '🌊', 'mar'],
        ['Busco conchas en la playa.', 'Ich suche Muscheln am Strand.', '🐚', 'conchas'],
        ['¡No olvides la crema solar!', 'Vergiss die Sonnencreme nicht!', '🧴', 'crema'],
        ['Mallorca es una isla.', 'Mallorca ist eine Insel.', '🏝️', 'isla'],
      ],
      dialog: [
        ['¿Adónde vas de vacaciones?', 'Wohin fährst du in den Urlaub?', 'Vamos a España.', ['Es un lápiz.', '¡Buenos días!']],
        ['¿Cómo vais?', 'Wie kommt ihr dahin?', 'Vamos en avión.', ['Estoy contento.', 'Está en la caja.']],
        ['¿Qué haces en la playa?', 'Was machst du am Strand?', 'Nado y juego con la arena.', ['Doce euros.', 'Es gris.']],
      ],
    },
    {
      id: 'navidad', es: 'La Navidad', de: 'Weihnachten', bild: '🎄',
      woerter: [
        ['el árbol de Navidad', 'Weihnachtsbaum', '🎄'], ['el regalo', 'Geschenk', '🎁'], ['la estrella', 'Stern', '⭐'], ['el muñeco de nieve', 'Schneemann', '⛄'],
        ['la vela', 'Kerze', '🕯️'], ['la campana', 'Glocke', '🔔'], ['el reno', 'Rentier', '🦌'], ['el ángel', 'Engel', '👼'],
        ['la galleta', 'Plätzchen / Keks', '🍪'], ['el camello', 'Kamel', '🐪'],
      ],
      saetze: [
        ['¡Feliz Navidad!', 'Frohe Weihnachten!', '🎄', 'Feliz'],
        ['Hay una estrella en el árbol.', 'Auf dem Baum ist ein Stern.', '⭐', 'estrella'],
        ['Tengo un regalo para ti.', 'Ich habe ein Geschenk für dich.', '🎁', 'regalo'],
        ['Los Reyes Magos vienen en camello.', 'Die Heiligen Drei Könige kommen auf dem Kamel.', '🐪', 'Reyes'],
        ['Hago galletas con la abuela.', 'Ich backe Plätzchen mit Oma.', '🍪', 'galletas'],
        ['Los renos pueden volar.', 'Die Rentiere können fliegen.', '🦌', 'renos'],
      ],
      dialog: [
        ['¡Feliz Navidad!', 'Frohe Weihnachten!', '¡Igualmente!', ['Todo recto.', 'Tengo nueve años.']],
        ['¿Qué quieres para Navidad?', 'Was wünschst du dir zu Weihnachten?', 'Quiero una bicicleta.', ['En la playa.', 'Hay niebla.']],
        ['¿Quién trae los regalos en España?', 'Wer bringt in Spanien die Geschenke?', 'Los Reyes Magos.', ['El camarero.', 'La gallina.']],
      ],
    },
    {
      id: 'cumple', es: 'El cumpleaños', de: 'Geburtstag', bild: '🎂',
      woerter: [
        ['la tarta de cumpleaños', 'Geburtstagstorte', '🎂'], ['la vela', 'Kerze', '🕯️'], ['el regalo', 'Geschenk', '🎁'], ['el globo', 'Luftballon', '🎈'],
        ['la fiesta', 'Party / Fest', '🎉'], ['la corona', 'Krone', '👑'], ['el dado', 'Würfel', '🎲'], ['los caramelos', 'Bonbons', '🍬'], ['la piñata', 'Piñata (Süßigkeiten-Figur)', '🪅'],
      ],
      saetze: [
        ['¡Feliz cumpleaños!', 'Alles Gute zum Geburtstag!', '🎂', 'cumpleaños'],
        ['Hoy cumplo nueve años.', 'Ich werde heute neun.', '9️⃣', 'nueve'],
        ['¡Sopla las velas!', 'Puste die Kerzen aus!', '🕯️', 'velas'],
        ['Este regalo es para ti.', 'Dieses Geschenk ist für dich.', '🎁', 'regalo'],
        ['La fiesta es el sábado.', 'Die Party ist am Samstag.', '🎉', 'fiesta'],
        ['En la piñata hay caramelos.', 'In der Piñata sind Bonbons.', '🪅', 'caramelos'],
      ],
      dialog: [
        ['¡Felicidades! ¿Cuántos años cumples?', 'Alles Gute! Wie alt wirst du?', '¡Gracias! Cumplo diez años.', ['Gira a la izquierda.', 'Está en la cocina.']],
        ['¿Vienes a mi fiesta?', 'Kommst du zu meiner Party?', '¡Sí, claro! ¡Gracias!', ['Llueve.', 'Una hamburguesa, por favor.']],
        ['Esto es para ti.', 'Das ist für dich.', '¡Muchas gracias!', ['¿Cuánto cuesta?', 'Tengo miedo.']],
      ],
    },
  ],
};
