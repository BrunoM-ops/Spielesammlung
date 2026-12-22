// Bereich „Eten en drinken“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'essen', nl: 'Eten en drinken', de: 'Essen und Trinken', bild: '🍽️',
  themen: [
    {
      id: 'eten', nl: 'Eten', de: 'Essen', bild: '🍞', klasse: 3,
      woerter: [
        ['het brood', 'Brot', '🍞', 'stoff'], ['de kaas', 'Käse', '🧀', 'stoff'], ['het ei', 'Ei', '🥚'], ['de melk', 'Milch', '🥛', 'stoff'],
        ['de taart', 'Torte / Kuchen', '🍰'], ['de pizza', 'Pizza', '🍕'], ['het ijsje', 'Eis', '🍦'], ['de pannenkoek', 'Pfannkuchen', '🥞'],
        ['de friet', 'Pommes', '🍟', 'stoff'], ['de honing', 'Honig', '🍯', 'stoff'], ['de chocola', 'Schokolade', '🍫', 'stoff'], ['de boter', 'Butter', '🧈', 'stoff'],
      ],
      saetze: [
        ['Ik vind pizza lekker.', 'Ich mag Pizza.', '🍕', 'pizza'],
        ['Ik lust geen kaas.', 'Ich mag keinen Käse.', '🧀', 'kaas'],
        ['Ik eet brood met honing.', 'Ich esse Brot mit Honig.', '🍯', 'honing'],
        ['Mag ik friet, alsjeblieft?', 'Kann ich bitte Pommes haben?', '🍟', 'friet'],
        ['De taart is lekker!', 'Die Torte ist lecker!', '🍰', 'lekker'],
        ['Wij bakken pannenkoeken.', 'Wir backen Pfannkuchen.', '🥞', 'pannenkoeken'],
      ],
      dialog: [
        ['Lust je chocola?', 'Magst du Schokolade?', 'Ja, heel graag!', ['Het is maandag.', 'Ik kom uit Duitsland.']],
        ['Wat is je lievelingseten?', 'Was ist dein Lieblingsessen?', 'Ik hou van pannenkoeken.', ['Goedemorgen!', 'Het is blauw.']],
        ['Heb je honger?', 'Hast du Hunger?', 'Ja! Mag ik een boterham?', ['Ik ben negen.', 'Op de bank.']],
      ],
    },
    {
      id: 'fruit', nl: 'Fruit', de: 'Obst', bild: '🍎', klasse: 3,
      woerter: [
        ['de appel', 'Apfel', '🍎'], ['de banaan', 'Banane', '🍌'], ['de peer', 'Birne', '🍐'], ['de druiven', 'Weintrauben', '🍇', 'mehr'],
        ['de aardbei', 'Erdbeere', '🍓'], ['de kers', 'Kirsche', '🍒'], ['de citroen', 'Zitrone', '🍋'], ['de watermeloen', 'Wassermelone', '🍉'],
        ['de ananas', 'Ananas', '🍍'], ['de perzik', 'Pfirsich', '🍑'], ['de sinaasappel', 'Orange', '🍊'],
      ],
      saetze: [
        ['Ik eet elke dag een appel.', 'Ich esse jeden Tag einen Apfel.', '🍎', 'appel'],
        ['Apen houden van bananen.', 'Affen mögen Bananen.', '🍌', 'bananen'],
        ['Aardbeien zijn rood.', 'Erdbeeren sind rot.', '🍓', 'Aardbeien'],
        ['De citroen is zuur.', 'Die Zitrone ist sauer.', '🍋', 'zuur'],
        ['In de zomer eet ik watermeloen.', 'Im Sommer esse ich Wassermelone.', '🍉', 'watermeloen'],
        ['Hoeveel kersen zie je?', 'Wie viele Kirschen siehst du?', '🍒', 'kersen'],
      ],
      dialog: [
        ['Wil je een appel of een peer?', 'Möchtest du einen Apfel oder eine Birne?', 'Een peer, alsjeblieft.', ['Op dinsdag.', 'Dat is mijn zus.']],
        ['Is de citroen zoet?', 'Ist die Zitrone süß?', 'Nee, heel zuur!', ['Ja, ik heb een broer.', 'Ga linksaf.']],
      ],
    },
    {
      id: 'groente', nl: 'Groente', de: 'Gemüse', bild: '🥕', klasse: 3,
      woerter: [
        ['de wortel', 'Karotte', '🥕'], ['de tomaat', 'Tomate', '🍅'], ['de aardappel', 'Kartoffel', '🥔'], ['de komkommer', 'Gurke', '🥒'],
        ['de ui', 'Zwiebel', '🧅'], ['de paprika', 'Paprika', '🫑'], ['de mais', 'Mais', '🌽', 'stoff'], ['de broccoli', 'Brokkoli', '🥦', 'stoff'],
        ['de paddenstoel', 'Pilz', '🍄'], ['de erwten', 'Erbsen', '🫛', 'mehr'], ['de sla', 'Salat', '🥬', 'stoff'],
      ],
      saetze: [
        ['Konijnen eten wortels.', 'Kaninchen fressen Karotten.', '🥕', 'wortels'],
        ['De tomaat is rood en rond.', 'Die Tomate ist rot und rund.', '🍅', 'tomaat'],
        ['Van uien moet ik huilen.', 'Von Zwiebeln muss ich weinen.', '🧅', 'huilen'],
        ['Friet is gemaakt van aardappels.', 'Pommes sind aus Kartoffeln gemacht.', '🥔', 'aardappels'],
        ['Broccoli lijkt op een kleine boom.', 'Brokkoli sieht aus wie ein kleiner Baum.', '🥦', 'boom'],
        ['De paddenstoel staat in het bos.', 'Der Pilz steht im Wald.', '🍄', 'bos'],
      ],
      dialog: [
        ['Welke groente vind je lekker?', 'Welches Gemüse magst du?', 'Ik vind wortels lekker.', ['Ik ben moe.', 'Om drie uur.']],
        ['Wil je nog aardappels?', 'Möchtest du noch Kartoffeln?', 'Nee, dank je. Ik heb genoeg.', ['Hij is grijs.', 'In het zwembad.']],
      ],
    },
    {
      id: 'restaurant', nl: 'In het restaurant', de: 'Im Restaurant', bild: '🍝', klasse: 4,
      woerter: [
        ['de menukaart', 'Speisekarte', '📋'], ['de ober', 'Kellner', '🤵'], ['de rekening', 'Rechnung', '🧾'], ['de soep', 'Suppe', '🍲', 'stoff'],
        ['de salade', 'Salat (Gericht)', '🥗'], ['de hamburger', 'Hamburger', '🍔'], ['de spaghetti', 'Spaghetti', '🍝', 'stoff'], ['het sap', 'Saft', '🧃', 'stoff'],
        ['het water', 'Wasser', '🚰', 'stoff'], ['de thee', 'Tee', '🍵', 'stoff'], ['het toetje', 'Nachtisch', '🍨'],
      ],
      saetze: [
        ['Mag ik de menukaart, alstublieft?', 'Kann ich bitte die Speisekarte haben?', '📋', 'menukaart'],
        ['Ik wil graag een hamburger.', 'Ich möchte gern einen Hamburger.', '🍔', 'graag'],
        ['Ik wil graag appelsap.', 'Ich möchte gern Apfelsaft.', '🧃', 'appelsap'],
        ['De soep is heet.', 'Die Suppe ist heiß.', '🍲', 'soep'],
        ['Mogen we de rekening, alstublieft?', 'Können wir bitte die Rechnung haben?', '🧾', 'rekening'],
        ['Als toetje wil ik ijs.', 'Zum Nachtisch möchte ich Eis.', '🍨', 'toetje'],
      ],
      dialog: [
        ['Hallo! Wat wil je eten?', 'Hallo! Was möchtest du essen?', 'Een pizza, alstublieft.', ['Ik ben negen jaar oud.', 'Het is maandag.']],
        ['Wil je iets drinken?', 'Möchtest du etwas trinken?', 'Een glas water, alstublieft.', ['Ja, ik heb een hond.', 'Welterusten!']],
        ['Alsjeblieft. Eet smakelijk!', 'Bitte schön. Guten Appetit!', 'Dank u wel!', ['Hoe oud bent u?', 'Het is blauw.']],
        ['Wil je een toetje?', 'Möchtest du einen Nachtisch?', 'Ja, graag. Een ijsje!', ['Op vrijdag.', 'Ik kom uit Duitsland.']],
        ['Smaakt het?', 'Schmeckt es?', 'Ja, het is heel lekker.', ['Ik heet Tom.', 'De kat ligt op de bank.']],
        ['Dat is twaalf euro, alsjeblieft.', 'Das macht zwölf Euro, bitte.', 'Alstublieft, hier is het geld.', ['Ik ben moe.', 'Klap in je handen!']],
      ],
    },
  ],
};
