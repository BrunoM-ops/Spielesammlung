// Bereich „En casa“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'zuhause', es: 'En casa', de: 'Zu Hause', bild: '🏠',
  themen: [
    {
      id: 'casa', es: 'Mi casa', de: 'Mein Zuhause', bild: '🏠',
      woerter: [
        ['la casa', 'Haus', '🏠'], ['la puerta', 'Tür', '🚪'], ['la ventana', 'Fenster', '🪟'], ['la cama', 'Bett', '🛏️'], ['el sofá', 'Sofa', '🛋️'],
        ['la silla', 'Stuhl', '🪑'], ['la bañera', 'Badewanne', '🛁'], ['la ducha', 'Dusche', '🚿'], ['el espejo', 'Spiegel', '🪞'],
        ['el reloj', 'Uhr', '🕰️'], ['la tele', 'Fernseher', '📺'], ['el jardín', 'Garten', '🏡'],
      ],
      saetze: [
        ['El gato está en el sofá.', 'Die Katze ist auf dem Sofa.', '🛋️', 'sofá'],
        ['El osito está en la cama.', 'Der Teddy ist im Bett.', '🛏️', 'cama'],
        ['Cierra la puerta, por favor.', 'Schließ bitte die Tür.', '🚪', 'puerta'],
        ['Abre la ventana, por favor.', 'Öffne bitte das Fenster.', '🪟', 'ventana'],
        ['Veo la tele en el salón.', 'Ich schaue im Wohnzimmer fern.', '📺', 'tele'],
        ['La pelota está debajo de la silla.', 'Der Ball ist unter dem Stuhl.', '🪑', 'debajo'],
      ],
      dialog: [
        ['¿Dónde está el gato?', 'Wo ist die Katze?', 'Está en el sofá.', ['Es lunes.', 'Tengo hambre.']],
        ['¿Tienes un jardín?', 'Hast du einen Garten?', 'Sí, es muy grande.', ['Tengo diez años.', '¡Buenas noches!']],
        ['¿Puedo ver la tele?', 'Darf ich fernsehen?', 'Sí, claro.', ['Me llamo Ana.', 'Es verde.']],
      ],
    },
    {
      id: 'cocina', es: 'En la cocina', de: 'In der Küche', bild: '🍳',
      woerter: [
        ['el plato', 'Teller', '🍽️'], ['la taza', 'Tasse', '☕'], ['el vaso', 'Trinkglas', '🥛'], ['el bol', 'Schüssel', '🥣'], ['la cuchara', 'Löffel', '🥄'],
        ['el cuchillo', 'Messer', '🔪'], ['la sartén', 'Pfanne', '🍳'], ['la tetera', 'Teekanne', '🫖'], ['la sal', 'Salz', '🧂', 'ohne'], ['la botella', 'Flasche', '🍾'],
      ],
      saetze: [
        ['Pon el plato en la mesa.', 'Stell den Teller auf den Tisch.', '🍽️', 'plato'],
        ['Como la sopa con una cuchara.', 'Ich esse die Suppe mit einem Löffel.', '🥄', 'cuchara'],
        ['Quiero un vaso de leche.', 'Ich möchte ein Glas Milch.', '🥛', 'vaso'],
        ['Los huevos están en la sartén.', 'Die Eier sind in der Pfanne.', '🍳', 'huevos'],
        ['¡Cuidado con el cuchillo!', 'Vorsicht mit dem Messer!', '🔪', 'cuchillo'],
        ['La abuela hace té en la tetera.', 'Oma macht Tee in der Teekanne.', '🫖', 'tetera'],
      ],
      dialog: [
        ['¿Me ayudas en la cocina?', 'Hilfst du mir in der Küche?', 'Sí, claro.', ['Es viernes.', 'Soy de Alemania.']],
        ['¿Dónde está la sal?', 'Wo ist das Salz?', 'Está en la mesa.', ['Me gusta el fútbol.', 'Estoy cansado.']],
      ],
    },
    {
      id: 'cosas', es: 'Cosas de casa', de: 'Dinge im Haushalt', bild: '🧸',
      woerter: [
        ['la llave', 'Schlüssel', '🔑'], ['el cepillo de dientes', 'Zahnbürste', '🪥'], ['el jabón', 'Seife', '🧼', 'ohne'], ['el osito', 'Teddy', '🧸'],
        ['la escoba', 'Besen', '🧹'], ['el cubo', 'Eimer', '🪣'], ['el móvil', 'Handy', '📱'], ['el paraguas', 'Regenschirm', '☂️'],
        ['la cesta', 'Korb', '🧺'], ['la caja', 'Kiste', '📦'], ['la esponja', 'Schwamm', '🧽'],
      ],
      saetze: [
        ['¿Dónde está mi llave?', 'Wo ist mein Schlüssel?', '🔑', 'llave'],
        ['Me lavo las manos con jabón.', 'Ich wasche mir die Hände mit Seife.', '🧼', 'jabón'],
        ['Mi osito es muy viejo.', 'Mein Teddy ist sehr alt.', '🧸', 'osito'],
        ['Llueve. Toma el paraguas.', 'Es regnet. Nimm den Regenschirm.', '☂️', 'paraguas'],
        ['Los juguetes están en la caja.', 'Die Spielsachen sind in der Kiste.', '📦', 'caja'],
        ['El cubo está lleno de agua.', 'Der Eimer ist voll Wasser.', '🪣', 'cubo'],
      ],
    },
  ],
};
