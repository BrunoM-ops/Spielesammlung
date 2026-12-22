// Bereich „Thuis“ – Format der Einträge: siehe ../woerter.js
export default {
  id: 'zuhause', nl: 'Thuis', de: 'Zu Hause', bild: '🏠',
  themen: [
    {
      id: 'huis', nl: 'Mijn huis', de: 'Mein Zuhause', bild: '🏠', klasse: 3,
      woerter: [
        ['het huis', 'Haus', '🏠'], ['de deur', 'Tür', '🚪'], ['het raam', 'Fenster', '🪟'], ['het bed', 'Bett', '🛏️'], ['de bank', 'Sofa', '🛋️'],
        ['de stoel', 'Stuhl', '🪑'], ['het bad', 'Badewanne', '🛁'], ['de douche', 'Dusche', '🚿'], ['de wc', 'Toilette', '🚽'],
        ['de spiegel', 'Spiegel', '🪞'], ['de klok', 'Uhr', '🕰️'], ['de televisie', 'Fernseher', '📺'], ['de lamp', 'Lampe', '💡'],
      ],
      saetze: [
        ['De kat ligt op de bank.', 'Die Katze liegt auf dem Sofa.', '🛋️', 'bank'],
        ['De knuffel ligt in bed.', 'Das Kuscheltier liegt im Bett.', '🛏️', 'bed'],
        ['Doe de deur dicht, alsjeblieft.', 'Mach bitte die Tür zu.', '🚪', 'deur'],
        ['Mag het raam open?', 'Darf das Fenster auf?', '🪟', 'raam'],
        ['Ik kijk televisie in de woonkamer.', 'Ich schaue im Wohnzimmer fern.', '📺', 'televisie'],
        ['De bal ligt onder de stoel.', 'Der Ball liegt unter dem Stuhl.', '🪑', 'onder'],
      ],
      dialog: [
        ['Waar is de kat?', 'Wo ist die Katze?', 'Ze ligt op de bank.', ['Het is maandag.', 'Ik heb honger.']],
        ['Waar is je slaapkamer?', 'Wo ist dein Schlafzimmer?', 'Mijn kamer is boven.', ['Ja, graag.', 'Ik hou van zwemmen.']],
        ['Mag ik televisie kijken?', 'Darf ich fernsehen?', 'Ja, dat mag.', ['Ik ben negen.', 'Goedemorgen!']],
      ],
    },
    {
      id: 'keuken', nl: 'In de keuken', de: 'In der Küche', bild: '🍳', klasse: 3,
      woerter: [
        ['het bord', 'Teller', '🍽️'], ['het kopje', 'Tasse', '☕'], ['het glas', 'Glas', '🥛'], ['de kom', 'Schüssel', '🥣'], ['de lepel', 'Löffel', '🥄'],
        ['het mes', 'Messer', '🔪'], ['de pan', 'Pfanne / Topf', '🍳'], ['de theepot', 'Teekanne', '🫖'], ['het zout', 'Salz', '🧂', 'stoff'],
        ['de fles', 'Flasche', '🍾'], ['de pot', 'Glas mit Deckel', '🫙'],
      ],
      saetze: [
        ['Zet het bord op de tafel.', 'Stell den Teller auf den Tisch.', '🍽️', 'bord'],
        ['Ik eet mijn muesli uit een kom.', 'Ich esse mein Müsli aus einer Schüssel.', '🥣', 'kom'],
        ['Mag ik een glas melk?', 'Darf ich ein Glas Milch haben?', '🥛', 'glas'],
        ['Mama bakt eieren in de pan.', 'Mama brät Eier in der Pfanne.', '🍳', 'pan'],
        ['Pas op met het mes!', 'Pass auf mit dem Messer!', '🔪', 'mes'],
        ['Oma zet thee.', 'Oma kocht Tee.', '🫖', 'thee'],
      ],
      dialog: [
        ['Kun je me helpen in de keuken?', 'Kannst du mir in der Küche helfen?', 'Ja, natuurlijk.', ['Het is vrijdag.', 'Ik kom uit Duitsland.']],
        ['Waar is het zout?', 'Wo ist das Salz?', 'Naast het kopje.', ['Ik hou van voetbal.', 'Ik ben moe.']],
      ],
    },
    {
      id: 'spullen', nl: 'Spullen in huis', de: 'Dinge im Haushalt', bild: '🧸', klasse: 3,
      woerter: [
        ['de sleutel', 'Schlüssel', '🔑'], ['de tandenborstel', 'Zahnbürste', '🪥'], ['de zeep', 'Seife', '🧼', 'stoff'], ['de knuffel', 'Kuscheltier', '🧸'],
        ['de bezem', 'Besen', '🧹'], ['de emmer', 'Eimer', '🪣'], ['het mobieltje', 'Handy', '📱'], ['de paraplu', 'Regenschirm', '☂️'],
        ['de mand', 'Korb', '🧺'], ['de doos', 'Kiste', '📦'], ['de spons', 'Schwamm', '🧽'], ['de prullenbak', 'Mülleimer', '🗑️'],
        ['het cadeau', 'Geschenk', '🎁'],
      ],
      saetze: [
        ['Waar is mijn sleutel?', 'Wo ist mein Schlüssel?', '🔑', 'sleutel'],
        ['Was je handen met zeep.', 'Wasch deine Hände mit Seife.', '🧼', 'zeep'],
        ['Mijn knuffel is heel oud.', 'Mein Kuscheltier ist sehr alt.', '🧸', 'knuffel'],
        ['Neem een paraplu mee. Het regent.', 'Nimm einen Regenschirm mit. Es regnet.', '☂️', 'paraplu'],
        ['Gooi het papier in de prullenbak.', 'Wirf das Papier in den Mülleimer.', '🗑️', 'prullenbak'],
        ['Het speelgoed zit in de doos.', 'Die Spielsachen sind in der Kiste.', '📦', 'doos'],
      ],
      dialog: [
        ['Wat zoek je?', 'Was suchst du?', 'Ik zoek mijn sleutel.', ['Ik ben acht.', 'Het is zonnig.']],
        ['Is dit jouw knuffel?', 'Ist das dein Kuscheltier?', 'Ja, dat is mijn beer.', ['Rechtdoor.', 'In december.']],
      ],
    },
  ],
};
