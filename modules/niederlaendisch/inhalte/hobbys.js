// Bereich „Hobby's en sport“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'hobbys', nl: "Hobby's en sport", de: 'Hobbys und Sport', bild: '⚽',
  themen: [
    {
      id: 'hobbies', nl: "Hobby's", de: 'Hobbys', bild: '🎨', klasse: 3,
      woerter: [
        ['lezen', 'lesen', '📖', 'hou'], ['schilderen', 'malen', '🎨', 'hou'], ['dansen', 'tanzen', '💃', 'hou'],
        ['zingen', 'singen', '🎤', 'hou'], ['zwemmen', 'schwimmen', '🏊', 'hou'], ['koken', 'kochen', '🧑‍🍳', 'hou'],
        ['fietsen', 'Rad fahren', '🚴', 'hou'], ['vissen', 'angeln', '🎣', 'hou'], ['schaatsen', 'Schlittschuh laufen', '⛸️', 'hou'],
        ['gamen', 'Computer spielen', '🎮', 'hou'], ['kamperen', 'zelten', '🏕️', 'hou'],
      ],
      saetze: [
        ['Ik lees graag boeken.', 'Ich lese gern Bücher.', '📖', 'boeken'],
        ['Mijn zus danst graag.', 'Meine Schwester tanzt gern.', '💃', 'danst'],
        ['Ik kan niet zwemmen.', 'Ich kann nicht schwimmen.', '🏊', 'zwemmen'],
        ['We gaan met opa vissen.', 'Wir gehen mit Opa angeln.', '🎣', 'vissen'],
        ['Op zaterdag speel ik computerspelletjes.', 'Am Samstag spiele ich Computerspiele.', '🎮', 'speel'],
        ['In de winter gaan we schaatsen.', 'Im Winter gehen wir Schlittschuh laufen.', '⛸️', 'schaatsen'],
      ],
      dialog: [
        ['Wat is je hobby?', 'Was ist dein Hobby?', 'Mijn hobby is dansen.', ['Dat is een peer.', 'In de keuken.']],
        ['Hou je van zwemmen?', 'Schwimmst du gern?', 'Ja, dat is heel leuk!', ['Ik ben acht.', 'Het is maandag.']],
        ['Wat doe je op zondag?', 'Was machst du am Sonntag?', 'Ik ga fietsen met papa.', ['Een glas melk, alsjeblieft.', 'Het is groen.']],
      ],
    },
    {
      id: 'voetbal', nl: 'Voetbal', de: 'Fußball', bild: '⚽', klasse: 3,
      woerter: [
        ['voetbal', 'Fußball', '⚽', 'stoff'], ['het doel', 'Tor', '🥅'], ['de keeper', 'Torwart', '🧤'], ['het team', 'Mannschaft', '👥'],
        ['de beker', 'Pokal', '🏆'], ['het stadion', 'Stadion', '🏟️'], ['de rode kaart', 'rote Karte', '🟥'], ['de gele kaart', 'gelbe Karte', '🟨'],
        ['de medaille', 'Medaille', '🥇'], ['schieten', 'schießen', '🦵', 'kan'],
      ],
      saetze: [
        ['Ik voetbal met mijn vrienden.', 'Ich spiele Fußball mit meinen Freunden.', '⚽', 'voetbal'],
        ['Doelpunt! We hebben gewonnen!', 'Tor! Wir haben gewonnen!', '🥅', 'gewonnen'],
        ['De keeper vangt de bal.', 'Der Torwart fängt den Ball.', '🧤', 'keeper'],
        ['Ons team is het beste.', 'Unsere Mannschaft ist die beste.', '👥', 'team'],
        ['De speler krijgt een gele kaart.', 'Der Spieler bekommt eine gelbe Karte.', '🟨', 'gele'],
        ['Wij winnen de beker!', 'Wir gewinnen den Pokal!', '🏆', 'beker'],
      ],
      dialog: [
        ['Speel jij voetbal?', 'Spielst du Fußball?', 'Ja, ik speel in een team.', ['In december.', 'Het is bewolkt.']],
        ['Hoeveel staat het?', 'Wie steht es?', 'Twee tegen één.', ['Dat is mijn zus.', 'Ik vind soep lekker.']],
        ['Wie is je favoriete speler?', 'Wer ist dein Lieblingsspieler?', 'De keeper!', ['Op de bank.', 'Ik ben moe.']],
      ],
    },
    {
      id: 'paardrijden', nl: 'Paardrijden', de: 'Reiten', bild: '🏇', klasse: 3,
      woerter: [
        ['het paard', 'Pferd', '🐴'], ['de pony', 'Pony', '🐎'], ['de ruiter', 'Reiter', '🏇'], ['de helm', 'Helm', '⛑️'],
        ['de wortel', 'Karotte', '🥕'], ['het hooi', 'Heu', '🌾', 'stoff'], ['de laarzen', 'Stiefel', '👢', 'mehr'], ['de rozet', 'Schleife (Turnier)', '🏵️'], ['de stal', 'Stall', '🛖'],
      ],
      saetze: [
        ['Op dinsdag ga ik paardrijden.', 'Dienstags gehe ich reiten.', '🏇', 'paardrijden'],
        ['Mijn pony is bruin en wit.', 'Mein Pony ist braun und weiß.', '🐎', 'pony'],
        ['Zet je helm op!', 'Setz deinen Helm auf!', '⛑️', 'helm'],
        ['Het paard eet hooi.', 'Das Pferd frisst Heu.', '🌾', 'hooi'],
        ['Ik geef mijn paard een wortel.', 'Ich gebe meinem Pferd eine Karotte.', '🥕', 'wortel'],
        ['We winnen een rozet!', 'Wir gewinnen eine Schleife!', '🏵️', 'rozet'],
      ],
      dialog: [
        ['Kun je paardrijden?', 'Kannst du reiten?', 'Ja, dat kan ik.', ['Het is zonnig.', 'De rekening, alstublieft.']],
        ['Hoe heet je pony?', 'Wie heißt dein Pony?', 'Hij heet Blacky.', ['Ik kom uit Duitsland.', 'In de doos.']],
      ],
    },
    {
      id: 'handbal', nl: 'Handbal', de: 'Handball', bild: '🤾', klasse: 3,
      woerter: [
        ['handbal', 'Handball', '🤾', 'stoff'], ['het doel', 'Tor', '🥅'], ['de keeper', 'Torwart', '🧤'], ['het team', 'Mannschaft', '👥'],
        ['de sportschoenen', 'Turnschuhe', '👟', 'mehr'], ['de medaille', 'Medaille', '🥇'], ['de trainer', 'Trainer', '🧑‍🏫'], ['het fluitje', 'Trillerpfeife', '📣'],
      ],
      saetze: [
        ['Ik kan de bal gooien.', 'Ich kann den Ball werfen.', '🤾', 'gooien'],
        ['Vang de bal!', 'Fang den Ball!', '🙌', 'Vang'],
        ['Onze trainer is heel aardig.', 'Unser Trainer ist sehr nett.', '🧑‍🏫', 'trainer'],
        ['Trek je sportschoenen aan.', 'Zieh deine Turnschuhe an.', '👟', 'sportschoenen'],
        ['We spelen handbal in de sporthal.', 'Wir spielen Handball in der Sporthalle.', '🏟️', 'sporthal'],
        ['De keeper springt hoog.', 'Der Torwart springt hoch.', '🧤', 'springt'],
      ],
      dialog: [
        ['Wanneer heb je training?', 'Wann hast du Training?', 'Op donderdag.', ['Dat is een kom.', 'Ik ben blij.']],
        ['Hebben jullie gewonnen?', 'Habt ihr gewonnen?', 'Ja, met drie doelpunten!', ['Ik heet Max.', 'Het is paars.']],
      ],
    },
    {
      id: 'turnen', nl: 'Turnen en bewegen', de: 'Turnen und Bewegen', bild: '🤸', klasse: 3,
      woerter: [
        ['turnen', 'turnen', '🤸', 'kan'], ['rennen', 'rennen', '🏃‍♀️', 'kan'], ['klimmen', 'klettern', '🧗', 'kan'], ['springen', 'springen', '🦘', 'kan'],
        ['jongleren', 'jonglieren', '🤹', 'kan'], ['gooien', 'werfen', '🤾', 'kan'], ['tillen', 'heben', '🏋️', 'kan'], ['het lint', 'Band', '🎀'],
      ],
      saetze: [
        ['Ik kan een radslag maken.', 'Ich kann ein Rad schlagen.', '🤸', 'radslag'],
        ['Ren naar de muur!', 'Lauf zur Wand!', '🏃', 'Ren'],
        ['We klimmen in het touw.', 'Wir klettern am Seil hoch.', '🧗', 'klimmen'],
        ['Strek je armen uit!', 'Streck deine Arme aus!', '🧘', 'armen'],
        ['Zij danst met een lint.', 'Sie tanzt mit einem Band.', '🎀', 'lint'],
        ['Kun je met drie ballen jongleren?', 'Kannst du mit drei Bällen jonglieren?', '🤹', 'jongleren'],
      ],
      dialog: [
        ['Kun je een handstand maken?', 'Kannst du einen Handstand?', 'Nee, maar ik kan een radslag.', ['In de koelkast.', 'Het is winderig.']],
        ['Wie rent het snelst?', 'Wer rennt am schnellsten?', 'Mijn broer rent het snelst.', ['Een kopje thee.', 'De paddenstoel.']],
      ],
    },
    {
      id: 'muziek', nl: 'Muziek maken', de: 'Musik', bild: '🎸', klasse: 3,
      woerter: [
        ['de gitaar', 'Gitarre', '🎸'], ['de piano', 'Klavier', '🎹'], ['het drumstel', 'Schlagzeug', '🥁'], ['de viool', 'Geige', '🎻'],
        ['de trompet', 'Trompete', '🎺'], ['de fluit', 'Flöte', '🪈'], ['de saxofoon', 'Saxofon', '🎷'], ['de microfoon', 'Mikrofon', '🎙️'],
        ['het liedje', 'Lied', '🎶'],
      ],
      saetze: [
        ['Ik speel gitaar.', 'Ich spiele Gitarre.', '🎸', 'gitaar'],
        ['Mijn broer speelt op het drumstel.', 'Mein Bruder spielt Schlagzeug.', '🥁', 'drumstel'],
        ['We zingen een liedje!', 'Wir singen ein Lied!', '🎵', 'liedje'],
        ['De piano is zwart en wit.', 'Das Klavier ist schwarz und weiß.', '🎹', 'piano'],
        ['De trompet is heel hard.', 'Die Trompete ist sehr laut.', '🎺', 'trompet'],
        ['Ik leer fluit spelen op school.', 'Ich lerne in der Schule Flöte spielen.', '🪈', 'fluit'],
      ],
      dialog: [
        ['Speel je een instrument?', 'Spielst du ein Instrument?', 'Ja, ik speel piano.', ['Het is mistig.', 'De rekening, alstublieft.']],
        ['Zullen we samen zingen?', 'Wollen wir zusammen singen?', 'Ja, leuk! Welk liedje?', ['Hij heeft een lange nek.', 'Dertien.']],
      ],
    },
  ],
};
