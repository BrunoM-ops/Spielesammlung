// Bereich „Mi mundo“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'ich', es: 'Mi mundo', de: 'Ich und meine Welt', bild: '🙋',
  themen: [
    {
      id: 'hola', es: '¡Hola!', de: 'Begrüßen', bild: '👋',
      woerter: [
        ['hola', 'Hallo', '👋', 'ruf'], ['buenos días', 'Guten Morgen / Guten Tag', '🌅', 'ruf'], ['buenas noches', 'Gute Nacht', '🌙', 'ruf'],
        ['adiós', 'Tschüss', '🚶', 'ruf'], ['por favor', 'bitte', '🙏', 'ruf'], ['gracias', 'danke', '💝', 'ruf'],
        ['perdón', 'Entschuldigung', '😔', 'ruf'], ['sí', 'ja', '👍', 'ruf'], ['no', 'nein', '👎', 'ruf'],
      ],
      saetze: [
        ['Hola, me llamo Pablo.', 'Hallo, ich heiße Pablo.', '👋', 'llamo'],
        ['Tengo nueve años.', 'Ich bin neun Jahre alt.', '9️⃣', 'nueve'],
        ['Soy de Alemania.', 'Ich komme aus Deutschland.', '🇩🇪', 'Alemania'],
        ['Estoy bien, gracias.', 'Mir geht es gut, danke.', '😀', 'bien'],
        ['¡Buenas noches, mamá!', 'Gute Nacht, Mama!', '🌙', 'noches'],
        ['¡Muchas gracias!', 'Vielen Dank!', '💝', 'gracias'],
      ],
      dialog: [
        ['¿Cómo te llamas?', 'Wie heißt du?', 'Me llamo Lea.', ['Estoy bien.', 'Es rojo.']],
        ['¿Qué tal?', 'Wie geht es dir?', 'Muy bien, gracias.', ['Tengo nueve años.', 'Me llamo Ben.']],
        ['¿Cuántos años tienes?', 'Wie alt bist du?', 'Tengo ocho años.', ['Soy de Alemania.', '¡Buenos días!']],
        ['¿De dónde eres?', 'Woher kommst du?', 'Soy de Alemania.', ['Tengo diez años.', 'Gracias.']],
        ['¡Adiós!', 'Tschüss!', '¡Hasta luego!', ['¡Buenos días!', 'Sí, por favor.']],
      ],
    },
    {
      id: 'familia', es: 'La familia', de: 'Familie', bild: '👪',
      woerter: [
        ['la madre', 'Mutter', '👩', 'mi'], ['el padre', 'Vater', '👨', 'mi'], ['la hermana', 'Schwester', '👧', 'mi'], ['el hermano', 'Bruder', '👦', 'mi'],
        ['el bebé', 'Baby', '👶'], ['la abuela', 'Oma', '👵', 'mi'], ['el abuelo', 'Opa', '👴', 'mi'],
        ['la familia', 'Familie', '👨‍👩‍👧‍👦', 'mi'], ['los amigos', 'Freunde', '🧑‍🤝‍🧑', 'mi'],
      ],
      saetze: [
        ['Esta es mi madre.', 'Das ist meine Mutter.', '👩', 'madre'],
        ['Tengo un hermano.', 'Ich habe einen Bruder.', '👦', 'hermano'],
        ['Mi hermana tiene seis años.', 'Meine Schwester ist sechs Jahre alt.', '👧', 'hermana'],
        ['Mi abuelo es divertido.', 'Mein Opa ist lustig.', '👴', 'abuelo'],
        ['El bebé duerme.', 'Das Baby schläft.', '👶', 'bebé'],
        ['Ellos son mis amigos.', 'Das sind meine Freunde.', '🧑‍🤝‍🧑', 'amigos'],
      ],
      dialog: [
        ['¿Quién es?', 'Wer ist das?', 'Es mi padre.', ['Es un perro azul.', 'Estoy bien.']],
        ['¿Tienes hermanos?', 'Hast du Geschwister?', 'Sí, tengo una hermana.', ['Es azul.', '¡Buenas noches!']],
        ['¿Cómo se llama tu abuela?', 'Wie heißt deine Oma?', 'Se llama Carmen.', ['Tengo ocho años.', 'En la mesa.']],
      ],
    },
    {
      id: 'cuerpo', es: 'El cuerpo', de: 'Mein Körper', bild: '🖐️',
      woerter: [
        ['el ojo', 'Auge', '👁️'], ['la oreja', 'Ohr', '👂'], ['la nariz', 'Nase', '👃'], ['la boca', 'Mund', '👄'], ['el diente', 'Zahn', '🦷'],
        ['la mano', 'Hand', '✋'], ['el brazo', 'Arm', '💪'], ['la pierna', 'Bein', '🦵'], ['el pie', 'Fuß', '🦶'], ['el pelo', 'Haare', '💇', 'ohne'],
      ],
      saetze: [
        ['Tengo dos ojos.', 'Ich habe zwei Augen.', '👀', 'ojos'],
        ['¡Tócate la nariz!', 'Fass deine Nase an!', '👃', 'nariz'],
        ['¡Levanta la mano!', 'Heb die Hand!', '✋', 'mano'],
        ['Me duele el pie.', 'Mein Fuß tut weh.', '🦶', 'pie'],
        ['Me lavo los dientes.', 'Ich putze mir die Zähne.', '🪥', 'dientes'],
        ['Tengo el pelo largo.', 'Ich habe lange Haare.', '💇', 'pelo'],
      ],
      dialog: [
        ['¿Qué te duele?', 'Was tut dir weh?', 'Me duele la pierna.', ['Me llamo Ana.', 'Hace sol.']],
        ['¿De qué color son tus ojos?', 'Welche Farbe haben deine Augen?', 'Son verdes.', ['Son las tres.', 'Son mis amigos.']],
      ],
    },
    {
      id: 'ropa', es: 'La ropa', de: 'Kleidung', bild: '👕',
      woerter: [
        ['la camiseta', 'T-Shirt', '👕'], ['los vaqueros', 'Jeans', '👖'], ['el vestido', 'Kleid', '👗'], ['los zapatos', 'Schuhe', '👞'],
        ['los calcetines', 'Socken', '🧦'], ['la gorra', 'Kappe', '🧢'], ['la bufanda', 'Schal', '🧣'], ['los guantes', 'Handschuhe', '🧤'],
        ['el abrigo', 'Mantel', '🧥'], ['las botas', 'Stiefel', '👢'], ['las gafas', 'Brille', '👓'],
      ],
      saetze: [
        ['Llevo una camiseta roja.', 'Ich trage ein rotes T-Shirt.', '👕', 'camiseta'],
        ['¡Ponte el abrigo!', 'Zieh deinen Mantel an!', '🧥', 'abrigo'],
        ['Mis calcetines son verdes.', 'Meine Socken sind grün.', '🧦', 'calcetines'],
        ['Me gusta tu vestido.', 'Mir gefällt dein Kleid.', '👗', 'vestido'],
        ['Hace frío. Necesito una bufanda.', 'Es ist kalt. Ich brauche einen Schal.', '🧣', 'bufanda'],
        ['¿Dónde están mis zapatos?', 'Wo sind meine Schuhe?', '👞', 'zapatos'],
      ],
      dialog: [
        ['¿Qué llevas hoy?', 'Was trägst du heute?', 'Llevo una camiseta azul.', ['Tengo dos perros.', 'Es lunes.']],
        ['¿De quién es esta gorra?', 'Wem gehört diese Kappe?', 'Es mi gorra.', ['Son las cinco.', 'Tengo sed.']],
      ],
    },
    {
      id: 'sentimientos', es: 'Los sentimientos', de: 'Gefühle', bild: '😀',
      woerter: [
        ['contento', 'fröhlich', '😀', 'estoy'], ['triste', 'traurig', '😢', 'estoy'], ['enfadado', 'wütend', '😠', 'estoy'],
        ['cansado', 'müde', '😴', 'estoy'], ['enfermo', 'krank', '🤒', 'estoy'], ['sorprendido', 'überrascht', '😮', 'estoy'],
        ['miedo', 'Angst', '😱', 'tengo'], ['hambre', 'Hunger', '🤤', 'tengo'], ['frío', 'kalt (mir ist kalt)', '🥶', 'tengo'], ['calor', 'heiß (mir ist heiß)', '🥵', 'tengo'],
      ],
      saetze: [
        ['Hoy estoy contento.', 'Heute bin ich fröhlich.', '😀', 'contento'],
        ['Pablo está triste.', 'Pablo ist traurig.', '😢', 'triste'],
        ['Estoy cansado. Quiero dormir.', 'Ich bin müde. Ich will schlafen.', '😴', 'cansado'],
        ['¿Tienes hambre?', 'Hast du Hunger?', '🤤', 'hambre'],
        ['Tengo miedo de las arañas.', 'Ich habe Angst vor Spinnen.', '😱', 'miedo'],
        ['Tengo mucho calor.', 'Mir ist sehr heiß.', '🥵', 'calor'],
      ],
      dialog: [
        ['¿Cómo estás hoy?', 'Wie geht es dir heute?', '¡Estoy muy contento!', ['Es un gato.', 'Soy de Alemania.']],
        ['¿Tienes frío?', 'Ist dir kalt?', 'Sí, necesito un abrigo.', ['Gracias, adiós.', 'Es martes.']],
        ['¿Por qué estás triste?', 'Warum bist du traurig?', 'Mi gato está enfermo.', ['Tengo nueve años.', 'Sí, por favor.']],
      ],
    },
    {
      id: 'dias', es: 'Días y meses', de: 'Tage und Monate', bild: '📅',
      woerter: [
        ['lunes', 'Montag', 'Mo'], ['martes', 'Dienstag', 'Di'], ['miércoles', 'Mittwoch', 'Mi'], ['jueves', 'Donnerstag', 'Do'],
        ['viernes', 'Freitag', 'Fr'], ['sábado', 'Samstag', 'Sa'], ['domingo', 'Sonntag', 'So'],
        ['enero', 'Januar', 'Jan'], ['marzo', 'März', 'Mär'], ['mayo', 'Mai', 'Mai'], ['julio', 'Juli', 'Jul'],
        ['octubre', 'Oktober', 'Okt'], ['diciembre', 'Dezember', 'Dez'],
      ].map(([es, de, text]) => ({ es, de, text, satz: 'ohne' })),
      saetze: [
        ['Hoy es lunes.', 'Heute ist Montag.', '📅', 'lunes'],
        ['El viernes voy a nadar.', 'Am Freitag gehe ich schwimmen.', '🏊', 'viernes'],
        ['Mi cumpleaños es en mayo.', 'Mein Geburtstag ist im Mai.', '🎂', 'mayo'],
        ['La Navidad es en diciembre.', 'Weihnachten ist im Dezember.', '🎄', 'diciembre'],
        ['El domingo dormimos mucho.', 'Am Sonntag schlafen wir lange.', '😴', 'domingo'],
        ['En enero hace frío.', 'Im Januar ist es kalt.', '❄️', 'enero'],
      ],
      dialog: [
        ['¿Qué día es hoy?', 'Welcher Tag ist heute?', 'Hoy es martes.', ['Es rojo.', 'Estoy bien.']],
        ['¿Cuándo es tu cumpleaños?', 'Wann hast du Geburtstag?', 'En julio.', ['En la mesa.', 'Tengo hambre.']],
      ],
    },
  ],
};
