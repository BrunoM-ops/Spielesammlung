// Bereich „At school“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'schule', en: 'At school', de: 'In der Schule', bild: '🏫',
  themen: [
    {
      id: 'colours', en: 'Colours', de: 'Farben', bild: '🎨', klasse: 3,
      woerter: [
        { en: 'red', de: 'rot', farbe: '#e53935', satz: 'ohne' }, { en: 'blue', de: 'blau', farbe: '#1e66d0', satz: 'ohne' },
        { en: 'yellow', de: 'gelb', farbe: '#fbc02d', satz: 'ohne' }, { en: 'green', de: 'grün', farbe: '#2e9d48', satz: 'ohne' },
        { en: 'orange', de: 'orange', farbe: '#fb8c00', satz: 'ohne' }, { en: 'purple', de: 'lila', farbe: '#8e44ad', satz: 'ohne' },
        { en: 'pink', de: 'rosa', farbe: '#f06292', satz: 'ohne' }, { en: 'brown', de: 'braun', farbe: '#795548', satz: 'ohne' },
        { en: 'black', de: 'schwarz', farbe: '#222222', satz: 'ohne' }, { en: 'white', de: 'weiß', farbe: '#ffffff', satz: 'ohne' },
        { en: 'grey', de: 'grau', farbe: '#9e9e9e', satz: 'ohne' },
      ],
      saetze: [
        ['The apple is red.', 'Der Apfel ist rot.', '🍎', 'red'],
        ['The sky is blue.', 'Der Himmel ist blau.', '🌌', 'blue'],
        ['The banana is yellow.', 'Die Banane ist gelb.', '🍌', 'yellow'],
        ['The frog is green.', 'Der Frosch ist grün.', '🐸', 'green'],
        ['My favourite colour is purple.', 'Meine Lieblingsfarbe ist lila.', '🍇', 'purple'],
        ['The snowman is white.', 'Der Schneemann ist weiß.', '⛄', 'white'],
      ],
      dialog: [
        ["What's your favourite colour?", 'Was ist deine Lieblingsfarbe?', 'My favourite colour is blue.', ["I'm nine.", "It's a dog."]],
        ['What colour is the banana?', 'Welche Farbe hat die Banane?', "It's yellow.", ["It's Monday.", 'Yes, please.']],
      ],
    },
    {
      id: 'numbers', en: 'Numbers', de: 'Zahlen', bild: '🔢', klasse: 3,
      woerter: [
        ['one', 1], ['two', 2], ['three', 3], ['four', 4], ['five', 5], ['six', 6], ['seven', 7], ['eight', 8], ['nine', 9], ['ten', 10],
        ['eleven', 11], ['twelve', 12], ['thirteen', 13], ['fifteen', 15], ['twenty', 20],
      ].map(([en, z]) => ({ en, de: String(z), zahl: z, satz: 'ohne' })),
      saetze: [
        ['I have got two cats.', 'Ich habe zwei Katzen.', '🐱', 'two'],
        ["I'm ten years old.", 'Ich bin zehn Jahre alt.', '🔟', 'ten'],
        ['There are five apples.', 'Da sind fünf Äpfel.', '🍎', 'five'],
        ['A spider has got eight legs.', 'Eine Spinne hat acht Beine.', '🕷️', 'eight'],
        ['A week has got seven days.', 'Eine Woche hat sieben Tage.', '📅', 'seven'],
        ['I can count to twenty.', 'Ich kann bis zwanzig zählen.', '🔢', 'twenty'],
      ],
      dialog: [
        ['How old are you?', 'Wie alt bist du?', "I'm nine.", ["It's green.", 'On Monday.']],
        ['How many pencils have you got?', 'Wie viele Stifte hast du?', 'I have got three pencils.', ["I'm happy.", "It's on the table."]],
      ],
    },
    {
      id: 'school', en: 'School things', de: 'Schulsachen', bild: '🎒', klasse: 3,
      woerter: [
        ['school bag', 'Schulranzen', '🎒'], ['pencil', 'Bleistift', '✏️'], ['pen', 'Füller / Kuli', '🖊️'], ['ruler', 'Lineal', '📏'],
        ['book', 'Buch', '📕'], ['scissors', 'Schere', '✂️', 'mehr'], ['crayon', 'Wachsmalstift', '🖍️'], ['paintbrush', 'Pinsel', '🖌️'],
        ['teacher', 'Lehrerin / Lehrer', '🧑‍🏫'], ['computer', 'Computer', '💻'], ['school', 'Schule', '🏫'],
      ],
      saetze: [
        ['Open your books, please.', 'Öffnet bitte eure Bücher.', '📕', 'books'],
        ['Can I have a pencil, please?', 'Kann ich bitte einen Bleistift haben?', '✏️', 'pencil'],
        ['My school bag is heavy.', 'Mein Schulranzen ist schwer.', '🎒', 'bag'],
        ['Take your scissors and cut.', 'Nimm deine Schere und schneide.', '✂️', 'scissors'],
        ['Our teacher is nice.', 'Unsere Lehrerin ist nett.', '🧑‍🏫', 'teacher'],
        ['Listen and repeat!', 'Hör zu und sprich nach!', '👂', 'Listen'],
      ],
      dialog: [
        ["What's in your school bag?", 'Was ist in deinem Ranzen?', 'A book and a pencil.', ["I'm fine.", 'In December.']],
        ['Have you got a ruler?', 'Hast du ein Lineal?', 'Yes, here you are.', ["It's Friday.", "I'm scared."]],
      ],
    },
    {
      id: 'subjects', en: 'School subjects', de: 'Schulfächer', bild: '📚', klasse: 3,
      woerter: [
        ['maths', 'Mathe', '➗', 'ohne'], ['English', 'Englisch', '🇬🇧', 'ohne'], ['German', 'Deutsch', '🇩🇪', 'ohne'],
        ['science', 'Sachunterricht', '🔬', 'ohne'], ['RE', 'Religion', '⛪', 'ohne'], ['art', 'Kunst', '🖼️', 'ohne'],
        ['music', 'Musik', '🎵', 'ohne'], ['PE', 'Sport', '🏃', 'ohne'], ['break', 'Pause', '🔔'],
      ],
      saetze: [
        ['My favourite subject is maths.', 'Mein Lieblingsfach ist Mathe.', '➗', 'maths'],
        ['In art we paint pictures.', 'In Kunst malen wir Bilder.', '🖼️', 'art'],
        ['In music we sing songs.', 'In Musik singen wir Lieder.', '🎵', 'music'],
        ['We have got PE on Monday.', 'Wir haben montags Sport.', '🏃', 'PE'],
        ['In science we look at plants.', 'In Sachunterricht schauen wir Pflanzen an.', '🔬', 'science'],
        ['I learn English at school.', 'Ich lerne Englisch in der Schule.', '🇬🇧', 'English'],
      ],
      dialog: [
        ["What's your favourite subject?", 'Was ist dein Lieblingsfach?', 'I like art.', ["It's yellow.", "I'm eight."]],
        ['Do you like maths?', 'Magst du Mathe?', "Yes, I do.", ['Good night!', "It's in the box."]],
        ['When have you got music?', 'Wann hast du Musik?', 'On Wednesday.', ['In the kitchen.', 'Thank you.']],
      ],
    },
  ],
};
