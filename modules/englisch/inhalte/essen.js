// Bereich „Food and drinks“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'essen', en: 'Food and drinks', de: 'Essen und Trinken', bild: '🍽️',
  themen: [
    {
      id: 'food', en: 'Food', de: 'Essen', bild: '🍞', klasse: 3,
      woerter: [
        ['bread', 'Brot', '🍞', 'ohne'], ['cheese', 'Käse', '🧀', 'ohne'], ['egg', 'Ei', '🥚'], ['milk', 'Milch', '🥛', 'ohne'],
        ['cake', 'Kuchen', '🍰'], ['pizza', 'Pizza', '🍕'], ['ice cream', 'Eis', '🍦', 'ohne'], ['sandwich', 'Sandwich', '🥪'],
        ['chips', 'Pommes', '🍟', 'mehr'], ['honey', 'Honig', '🍯', 'ohne'], ['chocolate', 'Schokolade', '🍫', 'ohne'], ['butter', 'Butter', '🧈', 'ohne'],
      ],
      saetze: [
        ['I like pizza.', 'Ich mag Pizza.', '🍕', 'pizza'],
        ["I don't like cheese.", 'Ich mag keinen Käse.', '🧀', 'cheese'],
        ['For breakfast I eat bread and honey.', 'Zum Frühstück esse ich Brot mit Honig.', '🍯', 'honey'],
        ['Can I have some chips, please?', 'Kann ich bitte Pommes haben?', '🍟', 'chips'],
        ['The cake is yummy!', 'Der Kuchen ist lecker!', '🍰', 'cake'],
        ['Ice cream is my favourite food.', 'Eis ist mein Lieblingsessen.', '🍦', 'food'],
      ],
      dialog: [
        ['Do you like chocolate?', 'Magst du Schokolade?', 'Yes, I love it!', ["It's Monday.", "I'm from Germany."]],
        ["What's your favourite food?", 'Was ist dein Lieblingsessen?', 'I like spaghetti.', ['Good morning!', "It's blue."]],
        ['Are you hungry?', 'Hast du Hunger?', 'Yes, I am. Can I have a sandwich?', ["I'm nine.", 'On the sofa.']],
      ],
    },
    {
      id: 'fruit', en: 'Fruit', de: 'Obst', bild: '🍎', klasse: 3,
      woerter: [
        ['apple', 'Apfel', '🍎'], ['banana', 'Banane', '🍌'], ['pear', 'Birne', '🍐'], ['grapes', 'Weintrauben', '🍇', 'mehr'],
        ['strawberry', 'Erdbeere', '🍓'], ['cherry', 'Kirsche', '🍒'], ['lemon', 'Zitrone', '🍋'], ['watermelon', 'Wassermelone', '🍉'],
        ['pineapple', 'Ananas', '🍍'], ['peach', 'Pfirsich', '🍑'], ['coconut', 'Kokosnuss', '🥥'],
      ],
      saetze: [
        ['An apple a day is good for you.', 'Ein Apfel am Tag ist gut für dich.', '🍎', 'apple'],
        ['Monkeys like bananas.', 'Affen mögen Bananen.', '🍌', 'bananas'],
        ['Strawberries are red.', 'Erdbeeren sind rot.', '🍓', 'Strawberries'],
        ['The lemon is sour.', 'Die Zitrone ist sauer.', '🍋', 'lemon'],
        ['I eat watermelon in summer.', 'Im Sommer esse ich Wassermelone.', '🍉', 'watermelon'],
        ['How many cherries can you see?', 'Wie viele Kirschen siehst du?', '🍒', 'cherries'],
      ],
    },
    {
      id: 'vegetables', en: 'Vegetables', de: 'Gemüse', bild: '🥕', klasse: 3,
      woerter: [
        ['carrot', 'Karotte', '🥕'], ['tomato', 'Tomate', '🍅'], ['potato', 'Kartoffel', '🥔'], ['cucumber', 'Gurke', '🥒'],
        ['onion', 'Zwiebel', '🧅'], ['pepper', 'Paprika', '🫑'], ['corn', 'Mais', '🌽', 'ohne'], ['broccoli', 'Brokkoli', '🥦', 'ohne'],
        ['mushroom', 'Pilz', '🍄'], ['peas', 'Erbsen', '🫛', 'mehr'],
      ],
      saetze: [
        ['Rabbits eat carrots.', 'Kaninchen fressen Karotten.', '🥕', 'carrots'],
        ['The tomato is red and round.', 'Die Tomate ist rot und rund.', '🍅', 'tomato'],
        ['Onions make me cry.', 'Zwiebeln bringen mich zum Weinen.', '🧅', 'Onions'],
        ['I like chips. Chips are made from potatoes.', 'Ich mag Pommes. Pommes sind aus Kartoffeln.', '🥔', 'potatoes'],
        ['Broccoli looks like a little tree.', 'Brokkoli sieht aus wie ein kleiner Baum.', '🥦', 'tree'],
        ['The mushroom is in the forest.', 'Der Pilz ist im Wald.', '🍄', 'mushroom'],
      ],
    },
    {
      id: 'restaurant', en: 'At the restaurant', de: 'Im Restaurant', bild: '🍝', klasse: 4,
      woerter: [
        ['menu', 'Speisekarte', '📋'], ['waiter', 'Kellner', '🤵'], ['bill', 'Rechnung', '🧾'], ['soup', 'Suppe', '🍲', 'ohne'],
        ['salad', 'Salat', '🥗'], ['burger', 'Burger', '🍔'], ['spaghetti', 'Spaghetti', '🍝', 'ohne'], ['juice', 'Saft', '🧃', 'ohne'],
        ['water', 'Wasser', '🚰', 'ohne'], ['tea', 'Tee', '🍵', 'ohne'], ['dessert', 'Nachtisch', '🍨'],
      ],
      saetze: [
        ['Can I see the menu, please?', 'Kann ich bitte die Speisekarte sehen?', '📋', 'menu'],
        ["I'd like a burger, please.", 'Ich hätte gern einen Burger, bitte.', '🍔', 'burger'],
        ["I'd like an apple juice, please.", 'Ich hätte gern einen Apfelsaft, bitte.', '🧃', 'juice'],
        ['The soup is hot.', 'Die Suppe ist heiß.', '🍲', 'soup'],
        ['Can we have the bill, please?', 'Können wir bitte die Rechnung haben?', '🧾', 'bill'],
        ['For dessert I want ice cream.', 'Zum Nachtisch möchte ich Eis.', '🍨', 'dessert'],
      ],
      dialog: [
        ['Hello! What would you like?', 'Hallo! Was möchtest du?', "I'd like a pizza, please.", ["I'm nine years old.", "It's Monday."]],
        ['Anything to drink?', 'Etwas zu trinken?', 'A glass of water, please.', ['Yes, I have got a dog.', 'Good night!']],
        ['Here you are. Enjoy your meal!', 'Bitte schön. Guten Appetit!', 'Thank you!', ['How old are you?', "It's blue."]],
        ['Do you want a dessert?', 'Möchtest du einen Nachtisch?', 'Yes, please. Ice cream!', ['On Friday.', "I'm from Germany."]],
        ['Is everything okay?', 'Ist alles in Ordnung?', "Yes, it's very good.", ['My name is Tom.', 'The cat is on the sofa.']],
        ['That is twelve pounds, please.', 'Das macht zwölf Pfund, bitte.', 'Here you are.', ["I'm tired.", 'Clap your hands!']],
      ],
    },
  ],
};
