// Bereich „Ik en mijn wereld“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'ich', nl: 'Ik en mijn wereld', de: 'Ich und meine Welt', bild: '🙋',
  themen: [
    {
      id: 'hallo', nl: 'Hallo!', de: 'Begrüßen', bild: '👋', klasse: 3,
      woerter: [
        ['hallo', 'Hallo', '👋', 'ruf'], ['goedemorgen', 'Guten Morgen', '🌅', 'ruf'], ['welterusten', 'Gute Nacht', '🌙', 'ruf'],
        ['alsjeblieft', 'bitte', '🙏', 'ruf'], ['dank je wel', 'danke schön', '💝', 'ruf'], ['sorry', 'Entschuldigung', '😔', 'ruf'],
        ['ja', 'ja', '👍', 'ruf'], ['nee', 'nein', '👎', 'ruf'], ['tot ziens', 'auf Wiedersehen', '🚶', 'ruf'],
      ],
      saetze: [
        ['Hallo, ik heet Tom.', 'Hallo, ich heiße Tom.', '👋', 'heet'],
        ['Ik ben negen jaar oud.', 'Ich bin neun Jahre alt.', '9️⃣', 'negen'],
        ['Ik kom uit Duitsland.', 'Ich komme aus Deutschland.', '🇩🇪', 'Duitsland'],
        ['Het gaat goed, dank je.', 'Mir geht es gut, danke.', '😀', 'goed'],
        ['Welterusten, mama!', 'Gute Nacht, Mama!', '🌙', 'Welterusten'],
        ['Ik spreek een beetje Nederlands.', 'Ich spreche ein bisschen Niederländisch.', '🇳🇱', 'beetje'],
      ],
      dialog: [
        ['Hoe heet je?', 'Wie heißt du?', 'Ik heet Lea.', ['Het gaat goed.', 'Het is rood.']],
        ['Hoe gaat het met je?', 'Wie geht es dir?', 'Goed, dank je wel.', ['Ik ben negen.', 'Ik heet Ben.']],
        ['Hoe oud ben je?', 'Wie alt bist du?', 'Ik ben acht.', ['Ik kom uit Duitsland.', 'Goedemorgen!']],
        ['Waar kom je vandaan?', 'Woher kommst du?', 'Ik kom uit Duitsland.', ['Ik ben acht.', 'Dank je wel.']],
        ['Tot ziens!', 'Auf Wiedersehen!', 'Doei! Tot morgen!', ['Goedemorgen!', 'Ja, graag.']],
      ],
    },
    {
      id: 'familie', nl: 'Familie', de: 'Familie', bild: '👪', klasse: 3,
      woerter: [
        ['de mama', 'Mama', '👩', 'mijn'], ['de papa', 'Papa', '👨', 'mijn'], ['de zus', 'Schwester', '👧', 'mijn'], ['de broer', 'Bruder', '👦', 'mijn'],
        ['de baby', 'Baby', '👶'], ['de oma', 'Oma', '👵', 'mijn'], ['de opa', 'Opa', '👴', 'mijn'], ['het kind', 'Kind', '🧒'],
        ['het gezin', 'Familie (Eltern und Kinder)', '👨‍👩‍👧‍👦', 'mijn'], ['de vriend', 'Freund', '🧑‍🤝‍🧑', 'mijn'],
      ],
      saetze: [
        ['Dit is mijn mama.', 'Das ist meine Mama.', '👩', 'mama'],
        ['Ik heb een broer.', 'Ich habe einen Bruder.', '👦', 'broer'],
        ['Mijn zus is zes.', 'Meine Schwester ist sechs.', '👧', 'zus'],
        ['Mijn opa is grappig.', 'Mein Opa ist lustig.', '👴', 'opa'],
        ['De baby slaapt.', 'Das Baby schläft.', '👶', 'slaapt'],
        ['Dit is mijn beste vriend.', 'Das ist mein bester Freund.', '🧑‍🤝‍🧑', 'vriend'],
      ],
      dialog: [
        ['Wie is dat?', 'Wer ist das?', 'Dat is mijn papa.', ['Dat is een hond.', 'Het gaat goed.']],
        ['Heb je een zus?', 'Hast du eine Schwester?', 'Ja, ik heb een zus.', ['Het is blauw.', 'Welterusten!']],
        ['Hoeveel broers heb je?', 'Wie viele Brüder hast du?', 'Ik heb twee broers.', ['Ik ben acht.', 'Dat is mijn kat.']],
      ],
    },
    {
      id: 'lichaam', nl: 'Mijn lichaam', de: 'Mein Körper', bild: '🖐️', klasse: 3,
      woerter: [
        ['het oog', 'Auge', '👁️'], ['het oor', 'Ohr', '👂'], ['de neus', 'Nase', '👃'], ['de mond', 'Mund', '👄'], ['de tand', 'Zahn', '🦷'],
        ['de hand', 'Hand', '✋'], ['de arm', 'Arm', '💪'], ['het been', 'Bein', '🦵'], ['de voet', 'Fuß', '🦶'], ['het haar', 'Haare', '💇', 'mijn'],
      ],
      saetze: [
        ['Ik heb twee ogen.', 'Ich habe zwei Augen.', '👀', 'ogen'],
        ['Raak je neus aan!', 'Fass deine Nase an!', '👃', 'neus'],
        ['Klap in je handen!', 'Klatsch in die Hände!', '👏', 'handen'],
        ['Mijn voet doet pijn.', 'Mein Fuß tut weh.', '🦶', 'voet'],
        ['Poets je tanden!', 'Putz deine Zähne!', '🪥', 'tanden'],
        ['Ik heb lang haar.', 'Ich habe lange Haare.', '💇', 'haar'],
      ],
      dialog: [
        ['Wat doet pijn?', 'Was tut dir weh?', 'Mijn been doet pijn.', ['Ik heet Sofie.', 'Het is maandag.']],
        ['Heb je je tanden gepoetst?', 'Hast du dir die Zähne geputzt?', 'Ja, mama!', ['Ik kom uit Duitsland.', 'Dat is een neus.']],
      ],
    },
    {
      id: 'kleding', nl: 'Kleding', de: 'Kleidung', bild: '👕', klasse: 3,
      woerter: [
        ['het T-shirt', 'T-Shirt', '👕'], ['de broek', 'Hose', '👖'], ['de jurk', 'Kleid', '👗'], ['de schoenen', 'Schuhe', '👟', 'mehr'],
        ['de sokken', 'Socken', '🧦', 'mehr'], ['de pet', 'Kappe', '🧢'], ['de sjaal', 'Schal', '🧣'], ['de handschoenen', 'Handschuhe', '🧤', 'mehr'],
        ['de jas', 'Jacke / Mantel', '🧥'], ['de korte broek', 'kurze Hose', '🩳'], ['de laarzen', 'Stiefel', '👢', 'mehr'], ['het overhemd', 'Hemd', '👔'],
      ],
      saetze: [
        ['Ik draag een rood T-shirt.', 'Ich trage ein rotes T-Shirt.', '👕', 'T-shirt'],
        ['Trek je jas aan!', 'Zieh deine Jacke an!', '🧥', 'jas'],
        ['Mijn sokken zijn groen.', 'Meine Socken sind grün.', '🧦', 'sokken'],
        ['Ik vind je jurk mooi.', 'Ich finde dein Kleid schön.', '👗', 'jurk'],
        ['Het is koud. Ik heb een sjaal nodig.', 'Es ist kalt. Ich brauche einen Schal.', '🧣', 'sjaal'],
        ['Waar zijn mijn schoenen?', 'Wo sind meine Schuhe?', '👟', 'schoenen'],
      ],
      dialog: [
        ['Welke kleur heeft je broek?', 'Welche Farbe hat deine Hose?', 'Mijn broek is blauw.', ['Ik heb een hond.', 'Op vrijdag.']],
        ['Heb je het koud?', 'Ist dir kalt?', 'Ja, waar is mijn jas?', ['Ik ben negen.', 'Dat is mijn oma.']],
      ],
    },
    {
      id: 'gevoelens', nl: 'Gevoelens', de: 'Gefühle', bild: '😀', klasse: 3,
      woerter: [
        ['blij', 'fröhlich', '😀', 'ben'], ['verdrietig', 'traurig', '😢', 'ben'], ['boos', 'wütend', '😠', 'ben'], ['moe', 'müde', '😴', 'ben'],
        ['bang', 'ängstlich', '😱', 'ben'], ['ziek', 'krank', '🤒', 'ben'], ['verkouden', 'erkältet', '🤧', 'ben'], ['verrast', 'überrascht', '😮', 'ben'],
        ['verliefd', 'verliebt', '😍', 'ben'], ['stoer', 'cool', '😎', 'ben'],
      ],
      saetze: [
        ['Ik ben vandaag blij.', 'Ich bin heute fröhlich.', '😀', 'blij'],
        ['Tom is verdrietig.', 'Tom ist traurig.', '😢', 'verdrietig'],
        ['Ik ben moe. Ik wil slapen.', 'Ich bin müde. Ich will schlafen.', '😴', 'moe'],
        ['Heb je honger?', 'Hast du Hunger?', '🤤', 'honger'],
        ['Ik ben bang voor spinnen.', 'Ich habe Angst vor Spinnen.', '😱', 'bang'],
        ['Wees niet boos!', 'Sei nicht wütend!', '😠', 'boos'],
      ],
      dialog: [
        ['Hoe voel je je vandaag?', 'Wie fühlst du dich heute?', 'Ik ben blij!', ['Dat is een kat.', 'Ik kom uit Duitsland.']],
        ['Ben je moe?', 'Bist du müde?', 'Ja, ik wil naar bed.', ['Alsjeblieft.', 'Het is maandag.']],
        ['Waarom ben je verdrietig?', 'Warum bist du traurig?', 'Mijn kat is ziek.', ['Ik ben negen.', 'Ja, graag.']],
      ],
    },
    {
      id: 'dagen', nl: 'Dagen en maanden', de: 'Tage und Monate', bild: '📅', klasse: 3,
      woerter: [
        { nl: 'maandag', de: 'Montag', text: 'Mo', satz: 'het' }, { nl: 'dinsdag', de: 'Dienstag', text: 'Di', satz: 'het' },
        { nl: 'woensdag', de: 'Mittwoch', text: 'Mi', satz: 'het' }, { nl: 'donderdag', de: 'Donnerstag', text: 'Do', satz: 'het' },
        { nl: 'vrijdag', de: 'Freitag', text: 'Fr', satz: 'het' }, { nl: 'zaterdag', de: 'Samstag', text: 'Sa', satz: 'het' },
        { nl: 'zondag', de: 'Sonntag', text: 'So', satz: 'het' },
        { nl: 'januari', de: 'Januar', text: 'Jan', satz: 'het' }, { nl: 'maart', de: 'März', text: 'Mär', satz: 'het' },
        { nl: 'mei', de: 'Mai', text: 'Mai', satz: 'het' }, { nl: 'juli', de: 'Juli', text: 'Jul', satz: 'het' },
        { nl: 'oktober', de: 'Oktober', text: 'Okt', satz: 'het' }, { nl: 'december', de: 'Dezember', text: 'Dez', satz: 'het' },
      ],
      saetze: [
        ['Vandaag is het maandag.', 'Heute ist Montag.', '📅', 'maandag'],
        ['Op vrijdag ga ik zwemmen.', 'Am Freitag gehe ich schwimmen.', '🏊', 'vrijdag'],
        ['Ik ben in mei jarig.', 'Ich habe im Mai Geburtstag.', '🎂', 'mei'],
        ['Kerstmis is in december.', 'Weihnachten ist im Dezember.', '🎄', 'december'],
        ['Op zondag slapen we lang uit.', 'Am Sonntag schlafen wir lange aus.', '😴', 'zondag'],
        ['In januari is het koud.', 'Im Januar ist es kalt.', '❄️', 'januari'],
      ],
      dialog: [
        ['Welke dag is het vandaag?', 'Welcher Tag ist heute?', 'Het is dinsdag.', ['Het is rood.', 'Het gaat goed.']],
        ['Wanneer ben je jarig?', 'Wann hast du Geburtstag?', 'In juli.', ['Op de tafel.', 'Ik ben negen.']],
      ],
    },
  ],
};
