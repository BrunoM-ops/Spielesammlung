// Bereich „Op school“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'schule', nl: 'Op school', de: 'In der Schule', bild: '🏫',
  themen: [
    {
      id: 'kleuren', nl: 'Kleuren', de: 'Farben', bild: '🎨', klasse: 3,
      woerter: [
        { nl: 'rood', de: 'rot', farbe: '#e53935', satz: 'het' }, { nl: 'blauw', de: 'blau', farbe: '#1e66d0', satz: 'het' },
        { nl: 'geel', de: 'gelb', farbe: '#fbc02d', satz: 'het' }, { nl: 'groen', de: 'grün', farbe: '#2e9d48', satz: 'het' },
        { nl: 'oranje', de: 'orange', farbe: '#fb8c00', satz: 'het' }, { nl: 'paars', de: 'lila', farbe: '#8e44ad', satz: 'het' },
        { nl: 'roze', de: 'rosa', farbe: '#f06292', satz: 'het' }, { nl: 'bruin', de: 'braun', farbe: '#795548', satz: 'het' },
        { nl: 'zwart', de: 'schwarz', farbe: '#222222', satz: 'het' }, { nl: 'wit', de: 'weiß', farbe: '#ffffff', satz: 'het' },
        { nl: 'grijs', de: 'grau', farbe: '#9e9e9e', satz: 'het' },
      ],
      saetze: [
        ['De appel is rood.', 'Der Apfel ist rot.', '🍎', 'rood'],
        ['De zee is blauw.', 'Das Meer ist blau.', '🌊', 'blauw'],
        ['De banaan is geel.', 'Die Banane ist gelb.', '🍌', 'geel'],
        ['De kikker is groen.', 'Der Frosch ist grün.', '🐸', 'groen'],
        ['Mijn lievelingskleur is paars.', 'Meine Lieblingsfarbe ist lila.', '🍇', 'paars'],
        ['De sneeuwpop is wit.', 'Der Schneemann ist weiß.', '⛄', 'wit'],
      ],
      dialog: [
        ['Wat is je lievelingskleur?', 'Was ist deine Lieblingsfarbe?', 'Mijn lievelingskleur is blauw.', ['Ik ben negen.', 'Dat is een hond.']],
        ['Welke kleur heeft de banaan?', 'Welche Farbe hat die Banane?', 'De banaan is geel.', ['Het is maandag.', 'Ja, graag.']],
      ],
    },
    {
      id: 'getallen', nl: 'Getallen', de: 'Zahlen', bild: '🔢', klasse: 3,
      woerter: [
        ['één', 1], ['twee', 2], ['drie', 3], ['vier', 4], ['vijf', 5], ['zes', 6], ['zeven', 7], ['acht', 8], ['negen', 9], ['tien', 10],
        ['elf', 11], ['twaalf', 12], ['dertien', 13], ['vijftien', 15], ['twintig', 20],
      ].map(([nl, z]) => ({ nl, de: String(z), zahl: z, satz: 'stoff' })),
      saetze: [
        ['Ik heb twee katten.', 'Ich habe zwei Katzen.', '🐱', 'twee'],
        ['Ik ben tien jaar oud.', 'Ich bin zehn Jahre alt.', '🔟', 'tien'],
        ['Er zijn vijf appels.', 'Da sind fünf Äpfel.', '🍎', 'vijf'],
        ['Een spin heeft acht poten.', 'Eine Spinne hat acht Beine.', '🕷️', 'acht'],
        ['Een week heeft zeven dagen.', 'Eine Woche hat sieben Tage.', '📅', 'zeven'],
        ['Ik kan tot twintig tellen.', 'Ich kann bis zwanzig zählen.', '🔢', 'twintig'],
      ],
      dialog: [
        ['Hoe oud ben je?', 'Wie alt bist du?', 'Ik ben negen.', ['Het is groen.', 'Op maandag.']],
        ['Hoeveel potloden heb je?', 'Wie viele Bleistifte hast du?', 'Ik heb drie potloden.', ['Ik ben blij.', 'Het ligt op de tafel.']],
      ],
    },
    {
      id: 'schoolspullen', nl: 'Schoolspullen', de: 'Schulsachen', bild: '🎒', klasse: 3,
      woerter: [
        ['de rugzak', 'Rucksack / Ranzen', '🎒'], ['het potlood', 'Bleistift', '✏️'], ['de pen', 'Füller / Kuli', '🖊️'], ['de liniaal', 'Lineal', '📏'],
        ['het boek', 'Buch', '📕'], ['de schaar', 'Schere', '✂️'], ['het krijtje', 'Kreidestift', '🖍️'], ['het penseel', 'Pinsel', '🖌️'],
        ['het schrift', 'Schreibheft', '📓'], ['de juf', 'Lehrerin', '👩‍🏫', 'mijn'], ['de meester', 'Lehrer', '👨‍🏫', 'mijn'],
        ['de computer', 'Computer', '💻'], ['de school', 'Schule', '🏫'],
      ],
      saetze: [
        ['Pak je boek, alsjeblieft.', 'Nimm bitte dein Buch.', '📕', 'boek'],
        ['Mag ik een potlood lenen?', 'Darf ich einen Bleistift leihen?', '✏️', 'potlood'],
        ['Mijn rugzak is zwaar.', 'Mein Ranzen ist schwer.', '🎒', 'rugzak'],
        ['Knip het papier met de schaar.', 'Schneide das Papier mit der Schere.', '✂️', 'schaar'],
        ['Onze juf is aardig.', 'Unsere Lehrerin ist nett.', '👩‍🏫', 'aardig'],
        ['Luister en zeg het na!', 'Hör zu und sprich nach!', '👂', 'Luister'],
      ],
      dialog: [
        ['Wat zit er in je rugzak?', 'Was ist in deinem Ranzen?', 'Een boek en een potlood.', ['Het gaat goed.', 'In december.']],
        ['Heb je een liniaal?', 'Hast du ein Lineal?', 'Ja, alsjeblieft.', ['Het is vrijdag.', 'Ik ben bang.']],
      ],
    },
    {
      id: 'vakken', nl: 'Schoolvakken', de: 'Schulfächer', bild: '📚', klasse: 3,
      woerter: [
        ['rekenen', 'Mathe (Rechnen)', '➗', 'stoff'], ['Nederlands', 'Niederländisch', '🇳🇱', 'stoff'], ['Duits', 'Deutsch', '🇩🇪', 'stoff'],
        ['Engels', 'Englisch', '🇬🇧', 'stoff'], ['natuur', 'Natur / Sachunterricht', '🔬', 'stoff'], ['tekenen', 'Zeichnen / Kunst', '🖼️', 'stoff'],
        ['de muziek', 'Musik', '🎵', 'stoff'], ['gym', 'Sport', '🏃', 'stoff'], ['de pauze', 'Pause', '🔔', 'het'],
      ],
      saetze: [
        ['Mijn lievelingsvak is rekenen.', 'Mein Lieblingsfach ist Mathe.', '➗', 'rekenen'],
        ['Ik teken een mooi huis.', 'Ich zeichne ein schönes Haus.', '🖼️', 'teken'],
        ['Bij muziek zingen we liedjes.', 'In Musik singen wir Lieder.', '🎵', 'zingen'],
        ['Op maandag hebben we gym.', 'Montags haben wir Sport.', '🏃', 'gym'],
        ['We kijken naar planten.', 'Wir schauen uns Pflanzen an.', '🔬', 'planten'],
        ['Ik leer Nederlands op school.', 'Ich lerne Niederländisch in der Schule.', '🇳🇱', 'Nederlands'],
      ],
      dialog: [
        ['Wat is je lievelingsvak?', 'Was ist dein Lieblingsfach?', 'Ik vind tekenen leuk.', ['Het is geel.', 'Ik ben acht.']],
        ['Vind je rekenen leuk?', 'Magst du Mathe?', 'Ja, heel leuk!', ['Welterusten!', 'In de doos.']],
        ['Wanneer heb je muziek?', 'Wann hast du Musik?', 'Op woensdag.', ['In de keuken.', 'Dank je wel.']],
      ],
    },
  ],
};
