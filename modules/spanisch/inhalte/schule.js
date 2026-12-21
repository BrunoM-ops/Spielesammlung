// Bereich „En la escuela“ – Format der Einträge: siehe ../woerter.js
//   „formas“ (Farben & Formen) hat keine Wortliste, sondern nur die Übung „formen“.
export default {
  id: 'schule', es: 'En la escuela', de: 'In der Schule', bild: '🏫',
  themen: [
    {
      id: 'colores', es: 'Los colores', de: 'Farben', bild: '🎨',
      woerter: [
        ['rojo', 'rot', '#e53935'], ['azul', 'blau', '#1e66d0'], ['amarillo', 'gelb', '#fbc02d'], ['verde', 'grün', '#2e9d48'],
        ['naranja', 'orange', '#fb8c00'], ['morado', 'lila', '#8e44ad'], ['rosa', 'rosa', '#f06292'], ['marrón', 'braun', '#795548'],
        ['negro', 'schwarz', '#222222'], ['blanco', 'weiß', '#ffffff'], ['gris', 'grau', '#9e9e9e'],
      ].map(([es, de, farbe]) => ({ es, de, farbe, satz: 'ohne' })),
      saetze: [
        ['El tomate es rojo.', 'Die Tomate ist rot.', '🍅', 'rojo'],
        ['El mar es azul.', 'Das Meer ist blau.', '🌊', 'azul'],
        ['El plátano es amarillo.', 'Die Banane ist gelb.', '🍌', 'amarillo'],
        ['La rana es verde.', 'Der Frosch ist grün.', '🐸', 'verde'],
        ['El elefante es gris.', 'Der Elefant ist grau.', '🐘', 'gris'],
        ['El muñeco de nieve es blanco.', 'Der Schneemann ist weiß.', '⛄', 'blanco'],
      ],
      dialog: [
        ['¿Cuál es tu color favorito?', 'Was ist deine Lieblingsfarbe?', 'Mi color favorito es el azul.', ['Tengo nueve años.', 'Es un perro.']],
        ['¿De qué color es el plátano?', 'Welche Farbe hat die Banane?', 'Es amarillo.', ['Es lunes.', 'Sí, por favor.']],
      ],
    },
    {
      id: 'numeros', es: 'Los números', de: 'Zahlen', bild: '🔢',
      woerter: [
        ['uno', 1], ['dos', 2], ['tres', 3], ['cuatro', 4], ['cinco', 5], ['seis', 6], ['siete', 7], ['ocho', 8], ['nueve', 9], ['diez', 10],
        ['once', 11], ['doce', 12], ['trece', 13], ['quince', 15], ['veinte', 20],
      ].map(([es, z]) => ({ es, de: String(z), zahl: z, satz: `Es el ${es}.` })),
      saetze: [
        ['Tengo dos gatos.', 'Ich habe zwei Katzen.', '🐱', 'dos'],
        ['Tengo diez años.', 'Ich bin zehn Jahre alt.', '🔟', 'diez'],
        ['Hay cinco manzanas.', 'Da sind fünf Äpfel.', '🍎', 'cinco'],
        ['Una araña tiene ocho patas.', 'Eine Spinne hat acht Beine.', '🕷️', 'ocho'],
        ['Una semana tiene siete días.', 'Eine Woche hat sieben Tage.', '📅', 'siete'],
        ['Sé contar hasta veinte.', 'Ich kann bis zwanzig zählen.', '🔢', 'veinte'],
      ],
      dialog: [
        ['¿Cuántos años tienes?', 'Wie alt bist du?', 'Tengo nueve años.', ['Es verde.', 'El lunes.']],
        ['¿Cuántos lápices tienes?', 'Wie viele Bleistifte hast du?', 'Tengo tres lápices.', ['Estoy contento.', 'Está en la mesa.']],
      ],
    },
    {
      id: 'material', es: 'Las cosas de clase', de: 'Schulsachen', bild: '🎒',
      woerter: [
        ['la mochila', 'Schulranzen', '🎒'], ['el lápiz', 'Bleistift', '✏️'], ['el bolígrafo', 'Kugelschreiber', '🖊️'], ['la regla', 'Lineal', '📏'],
        ['el libro', 'Buch', '📕'], ['las tijeras', 'Schere', '✂️'], ['el pincel', 'Pinsel', '🖌️'], ['el cuaderno', 'Heft', '📓'],
        ['la profesora', 'Lehrerin', '👩‍🏫'], ['el ordenador', 'Computer', '💻'], ['la escuela', 'Schule', '🏫'],
      ],
      saetze: [
        ['Abrid los libros, por favor.', 'Öffnet bitte die Bücher.', '📕', 'libros'],
        ['¿Me das un lápiz, por favor?', 'Gibst du mir bitte einen Bleistift?', '✏️', 'lápiz'],
        ['Mi mochila es muy grande.', 'Mein Schulranzen ist sehr groß.', '🎒', 'mochila'],
        ['Corto el papel con las tijeras.', 'Ich schneide das Papier mit der Schere.', '✂️', 'tijeras'],
        ['Nuestra profesora es simpática.', 'Unsere Lehrerin ist nett.', '👩‍🏫', 'profesora'],
        ['¡Escucha y repite!', 'Hör zu und sprich nach!', '👂', 'Escucha'],
      ],
      dialog: [
        ['¿Qué hay en tu mochila?', 'Was ist in deinem Ranzen?', 'Un libro y un lápiz.', ['Estoy bien.', 'En diciembre.']],
        ['¿Tienes una regla?', 'Hast du ein Lineal?', 'Sí, toma.', ['Es viernes.', 'Tengo miedo.']],
      ],
    },
    {
      id: 'asignaturas', es: 'Las asignaturas', de: 'Schulfächer', bild: '📚',
      woerter: [
        ['las matemáticas', 'Mathe', '➗'], ['el español', 'Spanisch', '🇪🇸'], ['el alemán', 'Deutsch', '🇩🇪'],
        ['el inglés', 'Englisch', '🇬🇧'], ['las ciencias', 'Sachunterricht', '🔬'], ['el arte', 'Kunst', '🖼️'],
        ['la música', 'Musik', '🎵'], ['el deporte', 'Sport', '🏃'], ['el recreo', 'Pause', '🔔'],
      ].map(([es, de, bild]) => ({ es, de, bild, satz: `Me ${/^las /.test(es) ? 'gustan' : 'gusta'} ${es}.` })),
      saetze: [
        ['Me gustan las matemáticas.', 'Ich mag Mathe.', '➗', 'matemáticas'],
        ['En arte pintamos cuadros.', 'In Kunst malen wir Bilder.', '🖼️', 'arte'],
        ['En música cantamos canciones.', 'In Musik singen wir Lieder.', '🎵', 'música'],
        ['El lunes tenemos deporte.', 'Am Montag haben wir Sport.', '🏃', 'deporte'],
        ['En el recreo juego con mis amigos.', 'In der Pause spiele ich mit meinen Freunden.', '🔔', 'recreo'],
        ['Aprendo español en la escuela.', 'Ich lerne Spanisch in der Schule.', '🇪🇸', 'español'],
      ],
      dialog: [
        ['¿Cuál es tu asignatura favorita?', 'Was ist dein Lieblingsfach?', 'Me gusta el arte.', ['Es amarillo.', 'Tengo ocho años.']],
        ['¿Te gusta el español?', 'Magst du Spanisch?', '¡Sí, mucho!', ['¡Buenas noches!', 'Está en la caja.']],
      ],
    },
    { id: 'formas', es: 'Colores y formas', de: 'Farben & Formen beschreiben', bild: '🔷', nurUebungen: ['formen'] },
  ],
};
