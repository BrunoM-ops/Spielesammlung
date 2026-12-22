// Bereich „Comer y beber“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'essen', es: 'Comer y beber', de: 'Essen und Trinken', bild: '🍽️',
  themen: [
    {
      id: 'comida', es: 'La comida', de: 'Essen', bild: '🍞',
      woerter: [
        ['el pan', 'Brot', '🍞', 'ohne'], ['el queso', 'Käse', '🧀', 'ohne'], ['el huevo', 'Ei', '🥚'], ['la leche', 'Milch', '🥛', 'ohne'],
        ['la tarta', 'Torte / Kuchen', '🍰'], ['la pizza', 'Pizza', '🍕'], ['el helado', 'Eis', '🍦'], ['el bocadillo', 'belegtes Brötchen', '🥪'],
        ['las patatas fritas', 'Pommes', '🍟', 'ohne'], ['la miel', 'Honig', '🍯', 'ohne'], ['el chocolate', 'Schokolade', '🍫', 'ohne'], ['el arroz', 'Reis', '🍚', 'ohne'],
      ],
      saetze: [
        ['Me gusta la pizza.', 'Ich mag Pizza.', '🍕', 'pizza'],
        ['No me gusta el queso.', 'Ich mag keinen Käse.', '🧀', 'queso'],
        ['Desayuno pan con miel.', 'Zum Frühstück esse ich Brot mit Honig.', '🍯', 'miel'],
        ['Quiero un bocadillo, por favor.', 'Ich möchte ein belegtes Brötchen, bitte.', '🥪', 'bocadillo'],
        ['¡La tarta está muy rica!', 'Der Kuchen ist sehr lecker!', '🍰', 'tarta'],
        ['El helado está frío.', 'Das Eis ist kalt.', '🍦', 'helado'],
      ],
      dialog: [
        ['¿Te gusta el chocolate?', 'Magst du Schokolade?', '¡Sí, me encanta!', ['Es lunes.', 'Soy de Alemania.']],
        ['¿Cuál es tu comida favorita?', 'Was ist dein Lieblingsessen?', 'Me gusta la paella.', ['¡Buenos días!', 'Es azul.']],
        ['¿Tienes hambre?', 'Hast du Hunger?', 'Sí, quiero un bocadillo.', ['Tengo nueve años.', 'En el sofá.']],
      ],
    },
    {
      id: 'fruta', es: 'La fruta', de: 'Obst', bild: '🍎',
      woerter: [
        ['la manzana', 'Apfel', '🍎'], ['el plátano', 'Banane', '🍌'], ['la pera', 'Birne', '🍐'], ['las uvas', 'Weintrauben', '🍇'],
        ['la fresa', 'Erdbeere', '🍓'], ['la cereza', 'Kirsche', '🍒'], ['el limón', 'Zitrone', '🍋'], ['la sandía', 'Wassermelone', '🍉'],
        ['la piña', 'Ananas', '🍍'], ['el melocotón', 'Pfirsich', '🍑'], ['el coco', 'Kokosnuss', '🥥'], ['el kiwi', 'Kiwi', '🥝'],
      ],
      saetze: [
        ['Como una manzana.', 'Ich esse einen Apfel.', '🍎', 'manzana'],
        ['A los monos les gustan los plátanos.', 'Affen mögen Bananen.', '🍌', 'plátanos'],
        ['Las fresas son rojas.', 'Erdbeeren sind rot.', '🍓', 'fresas'],
        ['El limón es ácido.', 'Die Zitrone ist sauer.', '🍋', 'limón'],
        ['En verano como sandía.', 'Im Sommer esse ich Wassermelone.', '🍉', 'sandía'],
        ['¿Cuántas cerezas ves?', 'Wie viele Kirschen siehst du?', '🍒', 'cerezas'],
      ],
    },
    {
      id: 'verdura', es: 'La verdura', de: 'Gemüse', bild: '🥕',
      woerter: [
        ['la zanahoria', 'Karotte', '🥕'], ['el tomate', 'Tomate', '🍅'], ['la patata', 'Kartoffel', '🥔'], ['el pepino', 'Gurke', '🥒'],
        ['la cebolla', 'Zwiebel', '🧅'], ['el pimiento', 'Paprika', '🫑'], ['el maíz', 'Mais', '🌽', 'ohne'], ['el brócoli', 'Brokkoli', '🥦', 'ohne'],
        ['la lechuga', 'Salat (Kopfsalat)', '🥬'], ['la calabaza', 'Kürbis', '🎃'],
      ],
      saetze: [
        ['El conejo come zanahorias.', 'Das Kaninchen frisst Karotten.', '🥕', 'zanahorias'],
        ['El tomate es rojo y redondo.', 'Die Tomate ist rot und rund.', '🍅', 'tomate'],
        ['Lloro cuando corto cebolla.', 'Ich weine, wenn ich Zwiebeln schneide.', '🧅', 'cebolla'],
        ['La tortilla lleva huevos y patatas.', 'In die Tortilla kommen Eier und Kartoffeln.', '🥔', 'patatas'],
        ['El brócoli parece un árbol pequeño.', 'Brokkoli sieht aus wie ein kleiner Baum.', '🥦', 'árbol'],
        ['El pepino es verde y largo.', 'Die Gurke ist grün und lang.', '🥒', 'pepino'],
      ],
    },
    {
      id: 'restaurante', es: 'En el restaurante', de: 'Im Restaurant', bild: '🥘', schwer: true,
      woerter: [
        ['la carta', 'Speisekarte', '📋'], ['el camarero', 'Kellner', '🤵'], ['la cuenta', 'Rechnung', '🧾'], ['la sopa', 'Suppe', '🍲'],
        ['la ensalada', 'Salat', '🥗'], ['la hamburguesa', 'Hamburger', '🍔'], ['la paella', 'Paella (Reispfanne)', '🥘'], ['el zumo', 'Saft', '🧃'],
        ['el agua', 'Wasser', '🚰', 'ohne'], ['el té', 'Tee', '🍵', 'ohne'], ['el postre', 'Nachtisch', '🍨'],
      ],
      saetze: [
        ['La carta, por favor.', 'Die Speisekarte, bitte.', '📋', 'carta'],
        ['Quiero una hamburguesa, por favor.', 'Ich möchte einen Hamburger, bitte.', '🍔', 'hamburguesa'],
        ['Para mí un zumo de naranja.', 'Für mich einen Orangensaft.', '🧃', 'zumo'],
        ['La sopa está caliente.', 'Die Suppe ist heiß.', '🍲', 'sopa'],
        ['La cuenta, por favor.', 'Die Rechnung, bitte.', '🧾', 'cuenta'],
        ['De postre quiero helado.', 'Zum Nachtisch möchte ich Eis.', '🍨', 'postre'],
      ],
      dialog: [
        ['¡Hola! ¿Qué quieres comer?', 'Hallo! Was möchtest du essen?', 'Una pizza, por favor.', ['Tengo nueve años.', 'Es lunes.']],
        ['¿Y para beber?', 'Und zu trinken?', 'Un vaso de agua, por favor.', ['Sí, tengo un perro.', '¡Buenas noches!']],
        ['¡Que aproveche!', 'Guten Appetit!', '¡Gracias!', ['¿Cuántos años tienes?', 'Es azul.']],
        ['¿Quieres postre?', 'Möchtest du einen Nachtisch?', 'Sí, un helado, por favor.', ['El viernes.', 'Soy de Alemania.']],
        ['¿Está todo bien?', 'Ist alles in Ordnung?', 'Sí, está muy rico.', ['Me llamo Pablo.', 'El gato está en el sofá.']],
        ['Son doce euros, por favor.', 'Das macht zwölf Euro, bitte.', 'Aquí tiene.', ['Estoy cansado.', '¡Levanta la mano!']],
      ],
    },
  ],
};
