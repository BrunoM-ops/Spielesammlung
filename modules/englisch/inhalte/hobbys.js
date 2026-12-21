// Bereich „Hobbies and sports“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'hobbys', en: 'Hobbies and sports', de: 'Hobbys und Sport', bild: '⚽',
  themen: [
    {
      id: 'hobbies', en: 'Hobbies', de: 'Hobbys', bild: '🎨', klasse: 3,
      woerter: [
        ['reading', 'lesen', '📖', 'like'], ['painting', 'malen', '🎨', 'like'], ['dancing', 'tanzen', '💃', 'like'],
        ['singing', 'singen', '🎤', 'like'], ['swimming', 'schwimmen', '🏊', 'like'], ['cooking', 'kochen', '🧑‍🍳', 'like'],
        ['cycling', 'Rad fahren', '🚴', 'like'], ['fishing', 'angeln', '🎣', 'like'], ['skateboarding', 'Skateboard fahren', '🛹', 'like'],
        ['gaming', 'Computer spielen', '🎮', 'like'], ['camping', 'zelten', '🏕️', 'like'],
      ],
      saetze: [
        ['I like reading books.', 'Ich lese gern Bücher.', '📖', 'reading'],
        ['My sister likes dancing.', 'Meine Schwester tanzt gern.', '💃', 'dancing'],
        ["I can't swim.", 'Ich kann nicht schwimmen.', '🏊', 'swim'],
        ['We go fishing with Grandpa.', 'Wir gehen mit Opa angeln.', '🎣', 'fishing'],
        ['On Saturday I play computer games.', 'Am Samstag spiele ich Computerspiele.', '🎮', 'games'],
        ['I love painting pictures.', 'Ich male sehr gern Bilder.', '🎨', 'painting'],
      ],
      dialog: [
        ["What's your hobby?", 'Was ist dein Hobby?', 'My hobby is dancing.', ["It's a pear.", 'In the kitchen.']],
        ['Do you like swimming?', 'Schwimmst du gern?', "Yes, I do. It's great!", ["I'm eight.", "It's Monday."]],
        ['What do you do on Sunday?', 'Was machst du am Sonntag?', 'I go cycling with my dad.', ['A glass of milk, please.', "It's green."]],
      ],
    },
    {
      id: 'football', en: 'Football', de: 'Fußball', bild: '⚽', klasse: 3,
      woerter: [
        ['football', 'Fußball', '⚽', 'ohne'], ['goal', 'Tor', '🥅'], ['goalkeeper', 'Torwart', '🧤'], ['team', 'Mannschaft', '👥'],
        ['trophy', 'Pokal', '🏆'], ['stadium', 'Stadion', '🏟️'], ['red card', 'rote Karte', '🟥'], ['yellow card', 'gelbe Karte', '🟨'],
        ['medal', 'Medaille', '🥇'], ['kick', 'schießen', '🦵', 'can'],
      ],
      saetze: [
        ['I play football with my friends.', 'Ich spiele Fußball mit meinen Freunden.', '⚽', 'football'],
        ['Goal! We have won!', 'Tor! Wir haben gewonnen!', '🥅', 'Goal'],
        ['The goalkeeper catches the ball.', 'Der Torwart fängt den Ball.', '🧤', 'goalkeeper'],
        ['Our team is the best.', 'Unsere Mannschaft ist die beste.', '👥', 'team'],
        ['The player gets a yellow card.', 'Der Spieler bekommt eine gelbe Karte.', '🟨', 'yellow'],
        ['We win the trophy!', 'Wir gewinnen den Pokal!', '🏆', 'trophy'],
      ],
      dialog: [
        ['Do you play football?', 'Spielst du Fußball?', 'Yes, I play in a team.', ['In December.', 'It is cloudy.']],
        ["What's the score?", 'Wie steht es?', "It's two to one.", ["It's my sister.", 'I like soup.']],
        ['Who is your favourite player?', 'Wer ist dein Lieblingsspieler?', 'I like the goalkeeper.', ['On the sofa.', "I'm tired."]],
      ],
    },
    {
      id: 'riding', en: 'Riding', de: 'Reiten', bild: '🏇', klasse: 3,
      woerter: [
        ['horse', 'Pferd', '🐴'], ['pony', 'Pony', '🐎'], ['rider', 'Reiterin / Reiter', '🏇'], ['riding helmet', 'Reithelm', '⛑️'],
        ['carrot', 'Karotte', '🥕'], ['hay', 'Heu', '🌾', 'ohne'], ['boots', 'Stiefel', '👢', 'mehr'], ['rosette', 'Schleife (Turnier)', '🏵️'], ['stable', 'Stall', '🛖'],
      ],
      saetze: [
        ['I go riding on Tuesday.', 'Ich gehe dienstags reiten.', '🏇', 'riding'],
        ['My pony is brown and white.', 'Mein Pony ist braun und weiß.', '🐎', 'pony'],
        ['Put on your riding helmet!', 'Setz deinen Reithelm auf!', '⛑️', 'helmet'],
        ['The horse eats hay.', 'Das Pferd frisst Heu.', '🌾', 'hay'],
        ['I give my horse a carrot.', 'Ich gebe meinem Pferd eine Karotte.', '🥕', 'carrot'],
        ['We win a rosette!', 'Wir gewinnen eine Schleife!', '🏵️', 'rosette'],
      ],
      dialog: [
        ['Can you ride a horse?', 'Kannst du reiten?', 'Yes, I can.', ["It's sunny.", 'Thank you for the bill.']],
        ["What's your pony's name?", 'Wie heißt dein Pony?', 'His name is Blacky.', ["I'm from Germany.", 'In the box.']],
      ],
    },
    {
      id: 'handball', en: 'Handball', de: 'Handball', bild: '🤾', klasse: 3,
      woerter: [
        ['handball', 'Handball', '🤾', 'ohne'], ['goal', 'Tor', '🥅'], ['goalkeeper', 'Torwart', '🧤'], ['team', 'Mannschaft', '👥'],
        ['trainers', 'Turnschuhe', '👟', 'mehr'], ['medal', 'Medaille', '🥇'], ['coach', 'Trainerin / Trainer', '🧑‍🏫'],
      ],
      saetze: [
        ['I can throw the ball.', 'Ich kann den Ball werfen.', '🤾', 'throw'],
        ['Catch the ball!', 'Fang den Ball!', '🙌', 'Catch'],
        ['Our coach is very nice.', 'Unsere Trainerin ist sehr nett.', '🧑‍🏫', 'coach'],
        ['Put on your trainers.', 'Zieh deine Turnschuhe an.', '👟', 'trainers'],
        ['We play handball in the sports hall.', 'Wir spielen Handball in der Sporthalle.', '🏟️', 'hall'],
        ['The goalkeeper jumps high.', 'Der Torwart springt hoch.', '🧤', 'jumps'],
      ],
      dialog: [
        ['When is your training?', 'Wann ist dein Training?', 'On Thursday.', ["It's a bowl.", "I'm happy."]],
        ['Did you win?', 'Habt ihr gewonnen?', 'Yes, we did!', ['My name is Max.', "It's purple."]],
      ],
    },
    {
      id: 'gymnastics', en: 'Gymnastics', de: 'Turnen', bild: '🤸', klasse: 3,
      woerter: [
        ['cartwheel', 'Rad (schlagen)', '🤸'], ['run', 'rennen', '🏃', 'can'], ['climb', 'klettern', '🧗', 'can'], ['stretch', 'dehnen', '🧘', 'can'],
        ['swim', 'schwimmen', '🏊', 'can'], ['ribbon', 'Band', '🎀'], ['juggle', 'jonglieren', '🤹', 'can'], ['lift', 'heben', '🏋️', 'can'],
      ],
      saetze: [
        ['I can do a cartwheel.', 'Ich kann ein Rad schlagen.', '🤸', 'cartwheel'],
        ['Run to the wall!', 'Lauf zur Wand!', '🏃', 'Run'],
        ['We climb up the ropes.', 'Wir klettern die Seile hoch.', '🧗', 'climb'],
        ['Stretch your arms!', 'Streck deine Arme!', '🧘', 'Stretch'],
        ['She dances with a ribbon.', 'Sie tanzt mit einem Band.', '🎀', 'ribbon'],
        ['Can you juggle three balls?', 'Kannst du mit drei Bällen jonglieren?', '🤹', 'juggle'],
      ],
      dialog: [
        ['Can you do a handstand?', 'Kannst du einen Handstand?', 'No, but I can do a cartwheel.', ['In the fridge.', "It's windy."]],
      ],
    },
    {
      id: 'music', en: 'Music', de: 'Musik', bild: '🎸', klasse: 3,
      woerter: [
        ['guitar', 'Gitarre', '🎸'], ['piano', 'Klavier', '🎹'], ['drums', 'Schlagzeug', '🥁', 'mehr'], ['violin', 'Geige', '🎻'],
        ['trumpet', 'Trompete', '🎺'], ['flute', 'Flöte', '🪈'], ['saxophone', 'Saxofon', '🎷'], ['microphone', 'Mikrofon', '🎤'],
        ['song', 'Lied', '🎵'],
      ],
      saetze: [
        ['I play the guitar.', 'Ich spiele Gitarre.', '🎸', 'guitar'],
        ['My brother plays the drums.', 'Mein Bruder spielt Schlagzeug.', '🥁', 'drums'],
        ["Let's sing a song!", 'Lasst uns ein Lied singen!', '🎵', 'song'],
        ['The piano is black and white.', 'Das Klavier ist schwarz und weiß.', '🎹', 'piano'],
        ['The trumpet is very loud.', 'Die Trompete ist sehr laut.', '🎺', 'loud'],
        ['I learn the flute at school.', 'Ich lerne Flöte in der Schule.', '🪈', 'flute'],
      ],
      dialog: [
        ['Can you play an instrument?', 'Kannst du ein Instrument spielen?', 'Yes, I can play the piano.', ["It's foggy.", 'The bill, please.']],
      ],
    },
  ],
};
