// ============================================================
//  WÖRTER FÜR ENGLISCH (Klasse 3, Niedersachsen)
//
//  Themen nach den Arbeitsplänen niedersächsischer Grundschulen
//  (Colours, Numbers, School, Home, Animals, Family, Body,
//   Clothes, Food, Weather, Christmas). Britisches Englisch
//  (colour, rubber, mum), wie in der Schule.
//
//  Ein Wort: { en: 'cat', de: 'Katze', bild: '🐱' }
//    bild      Emoji (läuft offline, ist auf dem iPad eingebaut)
//    farbe     statt Bild ein Farbklecks (nur bei Farben)
//    zahl      statt Bild eine große Zahl
//    satz      wie der Satz zum Bild klingt:
//              'a' (Standard: „It's a cat.“ / „It's an apple.“),
//              'mehr' („They're jeans.“), 'ohne' („It's red.“)
//
//  Neues Thema? Einfach einen Block kopieren. klasse = Klassenstufe.
// ============================================================

export const THEMEN = [
  {
    id: 'colours', en: 'Colours', de: 'Farben', bild: '🎨', klasse: 3,
    woerter: [
      { en: 'red', de: 'rot', farbe: '#e53935', satz: 'ohne' },
      { en: 'blue', de: 'blau', farbe: '#1e66d0', satz: 'ohne' },
      { en: 'yellow', de: 'gelb', farbe: '#fbc02d', satz: 'ohne' },
      { en: 'green', de: 'grün', farbe: '#2e9d48', satz: 'ohne' },
      { en: 'orange', de: 'orange', farbe: '#fb8c00', satz: 'ohne' },
      { en: 'purple', de: 'lila', farbe: '#8e44ad', satz: 'ohne' },
      { en: 'pink', de: 'rosa', farbe: '#f06292', satz: 'ohne' },
      { en: 'brown', de: 'braun', farbe: '#795548', satz: 'ohne' },
      { en: 'black', de: 'schwarz', farbe: '#222222', satz: 'ohne' },
      { en: 'white', de: 'weiß', farbe: '#ffffff', satz: 'ohne' },
      { en: 'grey', de: 'grau', farbe: '#9e9e9e', satz: 'ohne' },
    ],
  },
  {
    id: 'numbers', en: 'Numbers', de: 'Zahlen', bild: '🔢', klasse: 3,
    woerter: [
      ['one', 1], ['two', 2], ['three', 3], ['four', 4], ['five', 5], ['six', 6],
      ['seven', 7], ['eight', 8], ['nine', 9], ['ten', 10], ['eleven', 11], ['twelve', 12],
    ].map(([en, z]) => ({ en, de: String(z), zahl: z, satz: 'ohne' })),
  },
  {
    id: 'school', en: 'At school', de: 'In der Schule', bild: '🎒', klasse: 3,
    woerter: [
      { en: 'school bag', de: 'Schulranzen', bild: '🎒' },
      { en: 'pencil', de: 'Bleistift', bild: '✏️' },
      { en: 'pen', de: 'Füller / Kuli', bild: '🖊️' },
      { en: 'ruler', de: 'Lineal', bild: '📏' },
      { en: 'book', de: 'Buch', bild: '📕' },
      { en: 'scissors', de: 'Schere', bild: '✂️', satz: 'mehr' },
      { en: 'crayon', de: 'Wachsmalstift', bild: '🖍️' },
      { en: 'paintbrush', de: 'Pinsel', bild: '🖌️' },
      { en: 'teacher', de: 'Lehrerin / Lehrer', bild: '🧑‍🏫' },
      { en: 'computer', de: 'Computer', bild: '💻' },
      { en: 'school', de: 'Schule', bild: '🏫' },
    ],
  },
  {
    id: 'home', en: 'My home', de: 'Mein Zuhause', bild: '🏠', klasse: 3,
    woerter: [
      { en: 'house', de: 'Haus', bild: '🏠' },
      { en: 'door', de: 'Tür', bild: '🚪' },
      { en: 'window', de: 'Fenster', bild: '🪟' },
      { en: 'bed', de: 'Bett', bild: '🛏️' },
      { en: 'sofa', de: 'Sofa', bild: '🛋️' },
      { en: 'chair', de: 'Stuhl', bild: '🪑' },
      { en: 'bath', de: 'Badewanne', bild: '🛁' },
      { en: 'shower', de: 'Dusche', bild: '🚿' },
      { en: 'toilet', de: 'Toilette', bild: '🚽' },
      { en: 'mirror', de: 'Spiegel', bild: '🪞' },
      { en: 'clock', de: 'Uhr', bild: '🕰️' },
      { en: 'TV', de: 'Fernseher', bild: '📺' },
      { en: 'lamp', de: 'Lampe', bild: '💡' },
    ],
  },
  {
    id: 'things', en: 'Things at home', de: 'Dinge im Haushalt', bild: '🧸', klasse: 3,
    woerter: [
      { en: 'key', de: 'Schlüssel', bild: '🔑' },
      { en: 'cup', de: 'Tasse', bild: '☕' },
      { en: 'plate', de: 'Teller', bild: '🍽️' },
      { en: 'spoon', de: 'Löffel', bild: '🥄' },
      { en: 'knife', de: 'Messer', bild: '🔪' },
      { en: 'toothbrush', de: 'Zahnbürste', bild: '🪥' },
      { en: 'soap', de: 'Seife', bild: '🧼' },
      { en: 'teddy', de: 'Teddy', bild: '🧸' },
      { en: 'broom', de: 'Besen', bild: '🧹' },
      { en: 'bucket', de: 'Eimer', bild: '🪣' },
      { en: 'phone', de: 'Telefon / Handy', bild: '📱' },
      { en: 'umbrella', de: 'Regenschirm', bild: '☂️' },
      { en: 'basket', de: 'Korb', bild: '🧺' },
    ],
  },
  {
    id: 'animals', en: 'Animals', de: 'Tiere', bild: '🐶', klasse: 3,
    woerter: [
      { en: 'dog', de: 'Hund', bild: '🐶' },
      { en: 'cat', de: 'Katze', bild: '🐱' },
      { en: 'mouse', de: 'Maus', bild: '🐭' },
      { en: 'rabbit', de: 'Kaninchen', bild: '🐰' },
      { en: 'hamster', de: 'Hamster', bild: '🐹' },
      { en: 'bird', de: 'Vogel', bild: '🐦' },
      { en: 'fish', de: 'Fisch', bild: '🐟' },
      { en: 'horse', de: 'Pferd', bild: '🐴' },
      { en: 'cow', de: 'Kuh', bild: '🐮' },
      { en: 'pig', de: 'Schwein', bild: '🐷' },
      { en: 'sheep', de: 'Schaf', bild: '🐑' },
      { en: 'duck', de: 'Ente', bild: '🦆' },
      { en: 'frog', de: 'Frosch', bild: '🐸' },
      { en: 'lion', de: 'Löwe', bild: '🦁' },
      { en: 'elephant', de: 'Elefant', bild: '🐘' },
      { en: 'monkey', de: 'Affe', bild: '🐵' },
    ],
  },
  {
    id: 'family', en: 'Family', de: 'Familie', bild: '👪', klasse: 3,
    woerter: [
      { en: 'mum', de: 'Mama', bild: '👩', satz: 'my' },
      { en: 'dad', de: 'Papa', bild: '👨', satz: 'my' },
      { en: 'sister', de: 'Schwester', bild: '👧', satz: 'my' },
      { en: 'brother', de: 'Bruder', bild: '👦', satz: 'my' },
      { en: 'baby', de: 'Baby', bild: '👶' },
      { en: 'grandma', de: 'Oma', bild: '👵', satz: 'my' },
      { en: 'grandpa', de: 'Opa', bild: '👴', satz: 'my' },
      { en: 'family', de: 'Familie', bild: '👨‍👩‍👧‍👦', satz: 'my' },
      { en: 'friend', de: 'Freundin / Freund', bild: '🧑‍🤝‍🧑', satz: 'my' },
    ],
  },
  {
    id: 'body', en: 'My body', de: 'Mein Körper', bild: '🖐️', klasse: 3,
    woerter: [
      { en: 'eye', de: 'Auge', bild: '👁️' },
      { en: 'ear', de: 'Ohr', bild: '👂' },
      { en: 'nose', de: 'Nase', bild: '👃' },
      { en: 'mouth', de: 'Mund', bild: '👄' },
      { en: 'tooth', de: 'Zahn', bild: '🦷' },
      { en: 'hand', de: 'Hand', bild: '✋' },
      { en: 'arm', de: 'Arm', bild: '💪' },
      { en: 'leg', de: 'Bein', bild: '🦵' },
      { en: 'foot', de: 'Fuß', bild: '🦶' },
      { en: 'hair', de: 'Haare', bild: '💇', satz: 'ohne' },
    ],
  },
  {
    id: 'clothes', en: 'Clothes', de: 'Kleidung', bild: '👕', klasse: 3,
    woerter: [
      { en: 'T-shirt', de: 'T-Shirt', bild: '👕' },
      { en: 'jeans', de: 'Jeans', bild: '👖', satz: 'mehr' },
      { en: 'dress', de: 'Kleid', bild: '👗' },
      { en: 'shoes', de: 'Schuhe', bild: '👟', satz: 'mehr' },
      { en: 'socks', de: 'Socken', bild: '🧦', satz: 'mehr' },
      { en: 'cap', de: 'Kappe', bild: '🧢' },
      { en: 'scarf', de: 'Schal', bild: '🧣' },
      { en: 'gloves', de: 'Handschuhe', bild: '🧤', satz: 'mehr' },
      { en: 'coat', de: 'Mantel', bild: '🧥' },
      { en: 'shorts', de: 'kurze Hose', bild: '🩳', satz: 'mehr' },
      { en: 'boots', de: 'Stiefel', bild: '👢', satz: 'mehr' },
    ],
  },
  {
    id: 'food', en: 'Food', de: 'Essen', bild: '🍎', klasse: 3,
    woerter: [
      { en: 'apple', de: 'Apfel', bild: '🍎' },
      { en: 'banana', de: 'Banane', bild: '🍌' },
      { en: 'bread', de: 'Brot', bild: '🍞', satz: 'ohne' },
      { en: 'cheese', de: 'Käse', bild: '🧀', satz: 'ohne' },
      { en: 'egg', de: 'Ei', bild: '🥚' },
      { en: 'milk', de: 'Milch', bild: '🥛', satz: 'ohne' },
      { en: 'cake', de: 'Kuchen', bild: '🍰' },
      { en: 'pizza', de: 'Pizza', bild: '🍕' },
      { en: 'carrot', de: 'Karotte', bild: '🥕' },
      { en: 'ice cream', de: 'Eis', bild: '🍦', satz: 'ohne' },
      { en: 'sandwich', de: 'Sandwich', bild: '🥪' },
      { en: 'strawberry', de: 'Erdbeere', bild: '🍓' },
    ],
  },
  {
    id: 'weather', en: 'Weather', de: 'Wetter', bild: '🌦️', klasse: 3,
    woerter: [
      { en: 'sunny', de: 'sonnig', bild: '☀️', satz: 'ohne' },
      { en: 'rainy', de: 'regnerisch', bild: '🌧️', satz: 'ohne' },
      { en: 'snowy', de: 'verschneit', bild: '🌨️', satz: 'ohne' },
      { en: 'windy', de: 'windig', bild: '🌬️', satz: 'ohne' },
      { en: 'cloudy', de: 'bewölkt', bild: '☁️', satz: 'ohne' },
      { en: 'foggy', de: 'neblig', bild: '🌫️', satz: 'ohne' },
      { en: 'stormy', de: 'stürmisch', bild: '⛈️', satz: 'ohne' },
      { en: 'rainbow', de: 'Regenbogen', bild: '🌈' },
    ],
  },
  {
    id: 'christmas', en: 'Christmas', de: 'Weihnachten', bild: '🎄', klasse: 3,
    woerter: [
      { en: 'Christmas tree', de: 'Weihnachtsbaum', bild: '🎄' },
      { en: 'present', de: 'Geschenk', bild: '🎁' },
      { en: 'star', de: 'Stern', bild: '⭐' },
      { en: 'snowman', de: 'Schneemann', bild: '⛄' },
      { en: 'candle', de: 'Kerze', bild: '🕯️' },
      { en: 'bell', de: 'Glocke', bild: '🔔' },
      { en: 'reindeer', de: 'Rentier', bild: '🦌' },
      { en: 'Father Christmas', de: 'Weihnachtsmann', bild: '🎅', satz: 'ohne' },
      { en: 'angel', de: 'Engel', bild: '👼' },
      { en: 'cookie', de: 'Plätzchen', bild: '🍪' },
    ],
  },
];

/** Der Satz zum Bild: „It's a cat.“, „It's an apple.“, „They're jeans.“, „It's red.“ */
export function satzZu(w) {
  if (w.satz === 'mehr') return `They're ${w.en}.`;
  if (w.satz === 'ohne') return `It's ${w.en}.`;
  if (w.satz === 'my') return `It's my ${w.en}.`;
  return `It's ${/^[aeiou]/i.test(w.en) ? 'an' : 'a'} ${w.en}.`;
}

// ---- Für „Farben & Formen“ (Beschreiben) ----
export const FORMEN = [
  { en: 'circle', de: 'Kreis', mehr: 'circles' },
  { en: 'square', de: 'Quadrat', mehr: 'squares' },
  { en: 'triangle', de: 'Dreieck', mehr: 'triangles' },
  { en: 'star', de: 'Stern', mehr: 'stars' },
  { en: 'heart', de: 'Herz', mehr: 'hearts' },
];
export const FORM_FARBEN = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink'];
export const ZAHLWOERTER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
