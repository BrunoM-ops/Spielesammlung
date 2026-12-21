// Bereich „Me and my world“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'ich', en: 'Me and my world', de: 'Ich und meine Welt', bild: '🙋',
  themen: [
    {
      id: 'hello', en: 'Hello!', de: 'Begrüßen', bild: '👋', klasse: 3,
      woerter: [
        ['hello', 'Hallo', '👋', 'ruf'], ['good morning', 'Guten Morgen', '🌅', 'ruf'], ['good night', 'Gute Nacht', '🌙', 'ruf'],
        ['please', 'bitte', '🙏', 'ruf'], ['thank you', 'danke', '💝', 'ruf'], ['sorry', 'Entschuldigung', '😔', 'ruf'],
        ['yes', 'ja', '👍', 'ruf'], ['no', 'nein', '👎', 'ruf'],
      ],
      saetze: [
        ['Hello, my name is Tom.', 'Hallo, ich heiße Tom.', '👋', 'name'],
        ["I'm nine years old.", 'Ich bin neun Jahre alt.', '9️⃣', 'nine'],
        ["I'm from Germany.", 'Ich komme aus Deutschland.', '🇩🇪', 'Germany'],
        ["I'm fine, thank you.", 'Mir geht es gut, danke.', '😀', 'fine'],
        ['Good night, Mum!', 'Gute Nacht, Mama!', '🌙', 'night'],
        ['Thank you very much!', 'Vielen Dank!', '💝', 'Thank'],
      ],
      dialog: [
        ["What's your name?", 'Wie heißt du?', 'My name is Lea.', ["I'm fine.", "It's red."]],
        ['How are you?', 'Wie geht es dir?', "I'm fine, thank you.", ["I'm nine.", 'My name is Ben.']],
        ['How old are you?', 'Wie alt bist du?', "I'm eight.", ["I'm from Germany.", 'Good morning!']],
        ['Where are you from?', 'Woher kommst du?', "I'm from Germany.", ["I'm eight.", 'Thank you.']],
        ['Goodbye!', 'Tschüss!', 'Bye! See you!', ['Good morning!', 'Yes, please.']],
      ],
    },
    {
      id: 'family', en: 'Family', de: 'Familie', bild: '👪', klasse: 3,
      woerter: [
        ['mum', 'Mama', '👩', 'my'], ['dad', 'Papa', '👨', 'my'], ['sister', 'Schwester', '👧', 'my'], ['brother', 'Bruder', '👦', 'my'],
        ['baby', 'Baby', '👶'], ['grandma', 'Oma', '👵', 'my'], ['grandpa', 'Opa', '👴', 'my'],
        ['family', 'Familie', '👨‍👩‍👧‍👦', 'my'], ['friend', 'Freundin / Freund', '🧑‍🤝‍🧑', 'my'],
      ],
      saetze: [
        ['This is my mum.', 'Das ist meine Mama.', '👩', 'mum'],
        ['I have got a brother.', 'Ich habe einen Bruder.', '👦', 'brother'],
        ['My sister is six.', 'Meine Schwester ist sechs.', '👧', 'sister'],
        ['My grandpa is funny.', 'Mein Opa ist lustig.', '👴', 'grandpa'],
        ['The baby is sleeping.', 'Das Baby schläft.', '👶', 'baby'],
        ['This is my best friend.', 'Das ist meine beste Freundin.', '🧑‍🤝‍🧑', 'friend'],
      ],
      dialog: [
        ['Who is this?', 'Wer ist das?', "This is my dad.", ["It's a dog.", "I'm fine."]],
        ['Have you got a sister?', 'Hast du eine Schwester?', "Yes, I have.", ["It's blue.", 'Good night!']],
        ['How many brothers have you got?', 'Wie viele Brüder hast du?', 'I have got two brothers.', ["I'm eight.", "It's my cat."]],
      ],
    },
    {
      id: 'body', en: 'My body', de: 'Mein Körper', bild: '🖐️', klasse: 3,
      woerter: [
        ['eye', 'Auge', '👁️'], ['ear', 'Ohr', '👂'], ['nose', 'Nase', '👃'], ['mouth', 'Mund', '👄'], ['tooth', 'Zahn', '🦷'],
        ['hand', 'Hand', '✋'], ['arm', 'Arm', '💪'], ['leg', 'Bein', '🦵'], ['foot', 'Fuß', '🦶'], ['hair', 'Haare', '💇', 'ohne'],
      ],
      saetze: [
        ['I have got two eyes.', 'Ich habe zwei Augen.', '👀', 'eyes'],
        ['Touch your nose!', 'Fass deine Nase an!', '👃', 'nose'],
        ['Clap your hands!', 'Klatsch in die Hände!', '👏', 'hands'],
        ['My foot hurts.', 'Mein Fuß tut weh.', '🦶', 'foot'],
        ['Brush your teeth!', 'Putz deine Zähne!', '🪥', 'teeth'],
        ['I have got long hair.', 'Ich habe lange Haare.', '💇', 'hair'],
      ],
    },
    {
      id: 'clothes', en: 'Clothes', de: 'Kleidung', bild: '👕', klasse: 3,
      woerter: [
        ['T-shirt', 'T-Shirt', '👕'], ['jeans', 'Jeans', '👖', 'mehr'], ['dress', 'Kleid', '👗'], ['shoes', 'Schuhe', '👟', 'mehr'],
        ['socks', 'Socken', '🧦', 'mehr'], ['cap', 'Kappe', '🧢'], ['scarf', 'Schal', '🧣'], ['gloves', 'Handschuhe', '🧤', 'mehr'],
        ['coat', 'Mantel', '🧥'], ['shorts', 'kurze Hose', '🩳', 'mehr'], ['boots', 'Stiefel', '👢', 'mehr'],
      ],
      saetze: [
        ["I'm wearing a red T-shirt.", 'Ich trage ein rotes T-Shirt.', '👕', 'T-shirt'],
        ['Put on your coat!', 'Zieh deinen Mantel an!', '🧥', 'coat'],
        ['My socks are green.', 'Meine Socken sind grün.', '🧦', 'socks'],
        ['I like your dress.', 'Ich mag dein Kleid.', '👗', 'dress'],
        ["It's cold. I need a scarf.", 'Es ist kalt. Ich brauche einen Schal.', '🧣', 'scarf'],
        ['Where are my shoes?', 'Wo sind meine Schuhe?', '👟', 'shoes'],
      ],
    },
    {
      id: 'feelings', en: 'Feelings', de: 'Gefühle', bild: '😀', klasse: 3,
      woerter: [
        ['happy', 'fröhlich', '😀', 'im'], ['sad', 'traurig', '😢', 'im'], ['angry', 'wütend', '😠', 'im'], ['tired', 'müde', '😴', 'im'],
        ['scared', 'ängstlich', '😱', 'im'], ['ill', 'krank', '🤒', 'im'], ['bored', 'gelangweilt', '🥱', 'im'], ['surprised', 'überrascht', '😮', 'im'],
        ['hungry', 'hungrig', '🤤', 'im'], ['cool', 'cool', '😎', 'im'],
      ],
      saetze: [
        ["I'm happy today.", 'Ich bin heute fröhlich.', '😀', 'happy'],
        ["Tom is sad.", 'Tom ist traurig.', '😢', 'sad'],
        ["I'm tired. I want to sleep.", 'Ich bin müde. Ich will schlafen.', '😴', 'tired'],
        ["Are you hungry?", 'Hast du Hunger?', '🤤', 'hungry'],
        ["I'm scared of spiders.", 'Ich habe Angst vor Spinnen.', '😱', 'scared'],
        ["Don't be angry!", 'Sei nicht wütend!', '😠', 'angry'],
      ],
      dialog: [
        ['How are you today?', 'Wie geht es dir heute?', "I'm happy!", ["It's a cat.", "I'm from Germany."]],
        ['Are you tired?', 'Bist du müde?', "Yes, I am.", ['Thank you.', "It's Monday."]],
        ['Why are you sad?', 'Warum bist du traurig?', 'My cat is ill.', ["I'm nine.", 'Yes, please.']],
      ],
    },
    {
      id: 'days', en: 'Days and months', de: 'Tage und Monate', bild: '📅', klasse: 3,
      woerter: [
        { en: 'Monday', de: 'Montag', text: 'Mo', satz: 'ohne' }, { en: 'Tuesday', de: 'Dienstag', text: 'Di', satz: 'ohne' },
        { en: 'Wednesday', de: 'Mittwoch', text: 'Mi', satz: 'ohne' }, { en: 'Thursday', de: 'Donnerstag', text: 'Do', satz: 'ohne' },
        { en: 'Friday', de: 'Freitag', text: 'Fr', satz: 'ohne' }, { en: 'Saturday', de: 'Samstag', text: 'Sa', satz: 'ohne' },
        { en: 'Sunday', de: 'Sonntag', text: 'So', satz: 'ohne' },
        { en: 'January', de: 'Januar', text: 'Jan', satz: 'ohne' }, { en: 'March', de: 'März', text: 'Mär', satz: 'ohne' },
        { en: 'May', de: 'Mai', text: 'Mai', satz: 'ohne' }, { en: 'July', de: 'Juli', text: 'Jul', satz: 'ohne' },
        { en: 'October', de: 'Oktober', text: 'Okt', satz: 'ohne' }, { en: 'December', de: 'Dezember', text: 'Dez', satz: 'ohne' },
      ],
      saetze: [
        ["Today is Monday.", 'Heute ist Montag.', '📅', 'Monday'],
        ['On Friday I go swimming.', 'Am Freitag gehe ich schwimmen.', '🏊', 'Friday'],
        ['My birthday is in May.', 'Mein Geburtstag ist im Mai.', '🎂', 'May'],
        ['Christmas is in December.', 'Weihnachten ist im Dezember.', '🎄', 'December'],
        ['On Sunday we sleep long.', 'Am Sonntag schlafen wir lange.', '😴', 'Sunday'],
        ['It is cold in January.', 'Im Januar ist es kalt.', '❄️', 'January'],
      ],
      dialog: [
        ['What day is it today?', 'Welcher Tag ist heute?', "It's Tuesday.", ["It's red.", "I'm fine."]],
        ['When is your birthday?', 'Wann hast du Geburtstag?', 'In July.', ['On the table.', "I'm nine."]],
      ],
    },
  ],
};
