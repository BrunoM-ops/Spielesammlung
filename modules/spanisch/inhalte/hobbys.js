// Bereich „Aficiones y deportes“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'hobbys', es: 'Aficiones y deportes', de: 'Hobbys und Sport', bild: '⚽',
  themen: [
    {
      id: 'aficiones', es: 'Mis aficiones', de: 'Hobbys', bild: '🎨',
      woerter: [
        ['leer', 'lesen', '📖', 'gusta'], ['pintar', 'malen', '🎨', 'gusta'], ['bailar', 'tanzen', '💃', 'gusta'],
        ['cantar', 'singen', '🎤', 'gusta'], ['nadar', 'schwimmen', '🏊', 'gusta'], ['cocinar', 'kochen', '🧑‍🍳', 'gusta'],
        ['pescar', 'angeln', '🎣', 'gusta'], ['jugar', 'spielen', '🎮', 'gusta'], ['acampar', 'zelten', '🏕️', 'gusta'], ['dormir', 'schlafen', '😴', 'gusta'],
      ],
      saetze: [
        ['Me gusta leer libros.', 'Ich lese gern Bücher.', '📖', 'leer'],
        ['A mi hermana le gusta bailar.', 'Meine Schwester tanzt gern.', '💃', 'bailar'],
        ['No sé nadar.', 'Ich kann nicht schwimmen.', '🏊', 'nadar'],
        ['Voy a pescar con mi abuelo.', 'Ich gehe mit meinem Opa angeln.', '🎣', 'pescar'],
        ['El sábado juego con el ordenador.', 'Am Samstag spiele ich am Computer.', '🎮', 'ordenador'],
        ['Me encanta pintar.', 'Ich male sehr gern.', '🎨', 'pintar'],
      ],
      dialog: [
        ['¿Qué te gusta hacer?', 'Was machst du gern?', 'Me gusta bailar.', ['Es una pera.', 'En la cocina.']],
        ['¿Te gusta nadar?', 'Schwimmst du gern?', '¡Sí, me encanta!', ['Tengo ocho años.', 'Es lunes.']],
        ['¿Qué haces el domingo?', 'Was machst du am Sonntag?', 'Juego con mi hermano.', ['Un vaso de leche, por favor.', 'Es verde.']],
      ],
    },
    {
      id: 'futbol', es: 'El fútbol', de: 'Fußball', bild: '⚽',
      woerter: [
        ['el balón', 'Ball', '⚽'], ['la portería', 'Tor (Kasten)', '🥅'], ['el portero', 'Torwart', '🧤'], ['el equipo', 'Mannschaft', '👥'],
        ['la copa', 'Pokal', '🏆'], ['el estadio', 'Stadion', '🏟️'], ['la tarjeta roja', 'rote Karte', '🟥'], ['la tarjeta amarilla', 'gelbe Karte', '🟨'],
        ['la medalla', 'Medaille', '🥇'],
      ],
      saetze: [
        ['Juego al fútbol con mis amigos.', 'Ich spiele Fußball mit meinen Freunden.', '⚽', 'fútbol'],
        ['¡Gol! ¡Hemos ganado!', 'Tor! Wir haben gewonnen!', '🥅', 'Gol'],
        ['El portero para el balón.', 'Der Torwart hält den Ball.', '🧤', 'portero'],
        ['Nuestro equipo es el mejor.', 'Unsere Mannschaft ist die beste.', '👥', 'equipo'],
        ['El estadio es muy grande.', 'Das Stadion ist sehr groß.', '🏟️', 'estadio'],
        ['¡Ganamos la copa!', 'Wir gewinnen den Pokal!', '🏆', 'copa'],
      ],
      dialog: [
        ['¿Juegas al fútbol?', 'Spielst du Fußball?', 'Sí, juego en un equipo.', ['En diciembre.', 'Hay niebla.']],
        ['¿Cómo va el partido?', 'Wie steht das Spiel?', 'Dos a uno.', ['Es mi hermana.', 'Me gusta la sopa.']],
        ['¿Quién es tu jugador favorito?', 'Wer ist dein Lieblingsspieler?', 'Me gusta el portero.', ['En el sofá.', 'Estoy cansado.']],
      ],
    },
    {
      id: 'deportes', es: 'Más deportes', de: 'Reiten, Turnen und mehr', bild: '🤸',
      woerter: [
        ['correr', 'rennen', '🏃', 'puedo'], ['escalar', 'klettern', '🧗', 'puedo'], ['esquiar', 'Ski fahren', '⛷️', 'se'],
        ['patinar', 'Schlittschuh laufen', '⛸️', 'se'], ['montar a caballo', 'reiten', '🏇', 'se'], ['montar en bici', 'Rad fahren', '🚴', 'se'],
        ['el baloncesto', 'Basketball', '🏀', 'ohne'], ['el tenis', 'Tennis', '🎾', 'ohne'], ['el balonmano', 'Handball', '🤾', 'ohne'], ['la gimnasia', 'Turnen', '🤸', 'ohne'],
      ],
      saetze: [
        ['El martes monto a caballo.', 'Am Dienstag reite ich.', '🏇', 'caballo'],
        ['Corro muy rápido.', 'Ich renne sehr schnell.', '🏃', 'Corro'],
        ['Jugamos al tenis en verano.', 'Im Sommer spielen wir Tennis.', '🎾', 'tenis'],
        ['En invierno me gusta esquiar.', 'Im Winter fahre ich gern Ski.', '⛷️', 'esquiar'],
        ['Mi hermana hace gimnasia.', 'Meine Schwester turnt.', '🤸', 'gimnasia'],
        ['Voy al parque en bici.', 'Ich fahre mit dem Rad zum Park.', '🚴', 'bici'],
      ],
      dialog: [
        ['¿Sabes montar a caballo?', 'Kannst du reiten?', 'Sí, mi caballo se llama Luna.', ['Hace sol.', 'La cuenta, por favor.']],
        ['¿Cuándo tienes entrenamiento?', 'Wann hast du Training?', 'El jueves.', ['Es un bol.', 'Estoy contento.']],
      ],
    },
    {
      id: 'musica', es: 'La música', de: 'Musik', bild: '🎸',
      woerter: [
        ['la guitarra', 'Gitarre', '🎸'], ['el piano', 'Klavier', '🎹'], ['la batería', 'Schlagzeug', '🥁'], ['el violín', 'Geige', '🎻'],
        ['la trompeta', 'Trompete', '🎺'], ['la flauta', 'Flöte', '🪈'], ['el saxofón', 'Saxofon', '🎷'], ['el micrófono', 'Mikrofon', '🎤'],
        ['la canción', 'Lied', '🎵'],
      ],
      saetze: [
        ['Toco la guitarra.', 'Ich spiele Gitarre.', '🎸', 'guitarra'],
        ['Mi hermano toca la batería.', 'Mein Bruder spielt Schlagzeug.', '🥁', 'batería'],
        ['¡Vamos a cantar una canción!', 'Lasst uns ein Lied singen!', '🎵', 'canción'],
        ['El piano es blanco y negro.', 'Das Klavier ist weiß und schwarz.', '🎹', 'piano'],
        ['El violín es muy pequeño.', 'Die Geige ist sehr klein.', '🎻', 'violín'],
        ['Aprendo a tocar la flauta.', 'Ich lerne Flöte spielen.', '🪈', 'flauta'],
      ],
      dialog: [
        ['¿Tocas un instrumento?', 'Spielst du ein Instrument?', 'Sí, toco el piano.', ['Hay niebla.', 'La cuenta, por favor.']],
      ],
    },
  ],
};
