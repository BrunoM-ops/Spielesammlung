// Bereich „Animales y naturaleza“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'tiere', es: 'Animales y naturaleza', de: 'Tiere und Natur', bild: '🐾',
  themen: [
    {
      id: 'mascotas', es: 'Las mascotas', de: 'Haustiere', bild: '🐶',
      woerter: [
        ['el perro', 'Hund', '🐶'], ['el gato', 'Katze', '🐱'], ['el ratón', 'Maus', '🐭'], ['el conejo', 'Kaninchen', '🐰'], ['el hámster', 'Hamster', '🐹'],
        ['el pájaro', 'Vogel', '🐦'], ['el pez', 'Fisch', '🐟'], ['la tortuga', 'Schildkröte', '🐢'], ['el loro', 'Papagei', '🦜'], ['la serpiente', 'Schlange', '🐍'],
      ],
      saetze: [
        ['Tengo un perro.', 'Ich habe einen Hund.', '🐶', 'perro'],
        ['Mi gato es negro.', 'Meine Katze ist schwarz.', '🐈‍⬛', 'gato'],
        ['El conejo come una zanahoria.', 'Das Kaninchen frisst eine Karotte.', '🐰', 'conejo'],
        ['El pez nada en el agua.', 'Der Fisch schwimmt im Wasser.', '🐟', 'pez'],
        ['El pájaro puede volar.', 'Der Vogel kann fliegen.', '🐦', 'volar'],
        ['La tortuga es muy lenta.', 'Die Schildkröte ist sehr langsam.', '🐢', 'tortuga'],
      ],
      dialog: [
        ['¿Tienes una mascota?', 'Hast du ein Haustier?', 'Sí, tengo un gato.', ['Es martes.', 'Estoy bien.']],
        ['¿Cómo se llama tu perro?', 'Wie heißt dein Hund?', 'Se llama Toby.', ['Me gusta la pizza.', 'Está en la mesa.']],
        ['¿De qué color es tu gato?', 'Welche Farbe hat deine Katze?', 'Es blanco y negro.', ['En mayo.', 'Un vaso de agua, por favor.']],
      ],
    },
    {
      id: 'granja', es: 'En la granja', de: 'Auf dem Bauernhof', bild: '🚜',
      woerter: [
        ['la vaca', 'Kuh', '🐮'], ['el cerdo', 'Schwein', '🐷'], ['la oveja', 'Schaf', '🐑'], ['el caballo', 'Pferd', '🐴'], ['la cabra', 'Ziege', '🐐'],
        ['la gallina', 'Huhn', '🐔'], ['el pato', 'Ente', '🦆'], ['el gallo', 'Hahn', '🐓'], ['el tractor', 'Traktor', '🚜'], ['la abeja', 'Biene', '🐝'],
      ],
      saetze: [
        ['La vaca da leche.', 'Die Kuh gibt Milch.', '🐮', 'vaca'],
        ['La gallina pone huevos.', 'Das Huhn legt Eier.', '🥚', 'gallina'],
        ['El cerdo es rosa.', 'Das Schwein ist rosa.', '🐷', 'cerdo'],
        ['El tractor es verde y grande.', 'Der Traktor ist grün und groß.', '🚜', 'tractor'],
        ['El caballo corre muy rápido.', 'Das Pferd läuft sehr schnell.', '🐴', 'caballo'],
        ['Las abejas hacen miel.', 'Bienen machen Honig.', '🐝', 'abejas'],
      ],
    },
    {
      id: 'zoo', es: 'En el zoo', de: 'Im Zoo', bild: '🦁',
      woerter: [
        ['el león', 'Löwe', '🦁'], ['el tigre', 'Tiger', '🐯'], ['el elefante', 'Elefant', '🐘'], ['el mono', 'Affe', '🐵'], ['la jirafa', 'Giraffe', '🦒'],
        ['la cebra', 'Zebra', '🦓'], ['el cocodrilo', 'Krokodil', '🐊'], ['el pingüino', 'Pinguin', '🐧'], ['el oso', 'Bär', '🐻'],
        ['el canguro', 'Känguru', '🦘'], ['el hipopótamo', 'Nilpferd', '🦛'],
      ],
      saetze: [
        ['La jirafa tiene el cuello largo.', 'Die Giraffe hat einen langen Hals.', '🦒', 'cuello'],
        ['El elefante es grande y gris.', 'Der Elefant ist groß und grau.', '🐘', 'elefante'],
        ['El mono come un plátano.', 'Der Affe isst eine Banane.', '🐵', 'mono'],
        ['El canguro puede saltar.', 'Das Känguru kann springen.', '🦘', 'saltar'],
        ['El león es el rey.', 'Der Löwe ist der König.', '🦁', 'león'],
        ['La cebra es blanca y negra.', 'Das Zebra ist weiß und schwarz.', '🦓', 'cebra'],
      ],
      dialog: [
        ['¿Cuál es tu animal favorito?', 'Was ist dein Lieblingstier?', 'Me gustan las cebras.', ['Estoy bien.', 'El lunes.']],
        ['¿Puede volar un pingüino?', 'Kann ein Pinguin fliegen?', 'No, pero nada muy bien.', ['Sí, por favor.', 'Es mi madre.']],
      ],
    },
    {
      id: 'tiempo', es: 'El tiempo', de: 'Wetter', bild: '🌦️',
      woerter: [
        ['el sol', 'Sonne', '☀️', 'Hace sol.'], ['la lluvia', 'Regen', '🌧️', 'Llueve.'], ['la nieve', 'Schnee', '🌨️', 'Nieva.'],
        ['el viento', 'Wind', '🌬️', 'Hace viento.'], ['la nube', 'Wolke', '☁️'], ['la niebla', 'Nebel', '🌫️', 'Hay niebla.'],
        ['la tormenta', 'Gewitter', '⛈️', 'Hay una tormenta.'], ['el arcoíris', 'Regenbogen', '🌈'],
      ],
      saetze: [
        ['Hoy hace sol.', 'Heute scheint die Sonne.', '☀️', 'sol'],
        ['Llueve mucho. Necesito un paraguas.', 'Es regnet stark. Ich brauche einen Schirm.', '☂️', 'paraguas'],
        ['¡Mira, nieva!', 'Schau, es schneit!', '🌨️', 'nieva'],
        ['Hace viento y la cometa vuela.', 'Es ist windig und der Drachen fliegt.', '🪁', 'viento'],
        ['¡Mira, un arcoíris!', 'Schau, ein Regenbogen!', '🌈', 'arcoíris'],
        ['Hay muchas nubes en el cielo.', 'Am Himmel sind viele Wolken.', '☁️', 'nubes'],
      ],
      dialog: [
        ['¿Qué tiempo hace?', 'Wie ist das Wetter?', 'Hace sol y calor.', ['Tengo nueve años.', 'Un vaso de agua, por favor.']],
        ['¿Hace frío?', 'Ist es kalt?', 'Sí, ponte el abrigo.', ['Es mi hermano.', 'Me gustan las matemáticas.']],
      ],
    },
    {
      id: 'naturaleza', es: 'Estaciones y naturaleza', de: 'Jahreszeiten und Natur', bild: '🍂',
      woerter: [
        ['la primavera', 'Frühling', '🌷', 'Es primavera.'], ['el verano', 'Sommer', '🌞', 'Es verano.'], ['el otoño', 'Herbst', '🍂', 'Es otoño.'], ['el invierno', 'Winter', '❄️', 'Es invierno.'],
        ['el árbol', 'Baum', '🌳'], ['la flor', 'Blume', '🌸'], ['la hoja', 'Blatt', '🍁'], ['la luna', 'Mond', '🌙', 'Es la luna.'], ['la montaña', 'Berg', '⛰️'],
        ['el bosque', 'Wald', '🌲'], ['el río', 'Fluss', '🏞️'],
      ],
      saetze: [
        ['En primavera hay muchas flores.', 'Im Frühling gibt es viele Blumen.', '🌷', 'primavera'],
        ['En verano vamos a la playa.', 'Im Sommer gehen wir an den Strand.', '🏖️', 'verano'],
        ['En otoño caen las hojas.', 'Im Herbst fallen die Blätter.', '🍂', 'otoño'],
        ['En invierno hace frío.', 'Im Winter ist es kalt.', '❄️', 'invierno'],
        ['Por la noche veo la luna.', 'Nachts sehe ich den Mond.', '🌙', 'luna'],
        ['Paseamos por el bosque.', 'Wir gehen im Wald spazieren.', '🌲', 'bosque'],
      ],
      dialog: [
        ['¿Cuál es tu estación favorita?', 'Was ist deine Lieblingsjahreszeit?', 'Me gusta el verano.', ['Es una pera.', '¡Buenas noches!']],
      ],
    },
  ],
};
