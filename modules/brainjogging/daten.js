// ============================================================
//  BRAINJOGGING – Bilder, Farben, Wörter und Rätsel
//  Hier kann man einfach Neues ergänzen.
// ============================================================

export const BILDER = {
  tiere: ['🐶', '🐱', '🐭', '🐰', '🦊', '🐻', '🐼', '🐸', '🐵', '🐔', '🐧', '🦉', '🐢', '🐙', '🦋', '🐳', '🦁', '🐮'],
  essen: ['🍎', '🍌', '🍇', '🍓', '🍒', '🍍', '🥕', '🌽', '🍕', '🍔', '🍩', '🍪', '🍦', '🥨', '🧀', '🍉', '🥦', '🥚'],
  dinge: ['⚽', '🎸', '🚲', '✂️', '🔑', '🎈', '📚', '☂️', '🔨', '🎁', '⏰', '💡', '🧦', '👑', '🕶️', '🪁', '🔔', '🎩'],
  unterwegs: ['🚗', '🚌', '🚒', '🚜', '✈️', '🚀', '⛵', '🚁', '🚂', '🛴', '🚦', '⛺', '🏰', '🌈', '🌵', '🌻', '🌙', '⛄'],
};

export const GESICHTER = ['😀', '😂', '😍', '😎', '😴', '😡', '😱', '🥳', '🤔', '😜', '😇', '🤠', '🥶', '😭', '🤓', '😬', '🤢', '😏'];

export const FARBEN = [
  { name: 'Rot', wert: '#d92b2b' },
  { name: 'Blau', wert: '#1c62d9' },
  { name: 'Grün', wert: '#1f9440' },
  { name: 'Gelb', wert: '#e3a800' },
  { name: 'Lila', wert: '#8a3fc4' },
  { name: 'Schwarz', wert: '#1b1b1b' },
];

/** Paare für „Finde den Anderen“: leicht – mittel – schwer. */
export const FAST_GLEICH = [
  [['🐶', '🐱'], ['🍎', '🍋'], ['⚽', '🏀'], ['🚗', '🚌'], ['🌻', '🌵'], ['🐸', '🐵'], ['🍕', '🍩'], ['☀️', '🌙'], ['🐔', '🐧'], ['🍓', '🍌']],
  [['🍎', '🍅'], ['🐶', '🐻'], ['🦁', '🐯'], ['🐭', '🐹'], ['🍋', '🍐'], ['🚗', '🚕'], ['📗', '📘'], ['🌲', '🌳'], ['😀', '😎'], ['🍊', '🍑'], ['🐴', '🦄'], ['🐥', '🐤']],
  [['😀', '😃'], ['🙂', '🙃'], ['🕐', '🕑'], ['🕒', '🕓'], ['🌓', '🌔'], ['😺', '😸'], ['🌒', '🌘'], ['😐', '😑'], ['😮', '😯'], ['🕗', '🕘'], ['😄', '😁'], ['🔓', '🔒']],
];

/** Wörter ohne ß (alles in Großbuchstaben). */
const W = (art, text) => text.split(' ').map((x) => { const [wort, bild] = x.split(':'); return { wort, bild, art }; });
export const WOERTER = [
  ...W('ein Tier', 'KUH:🐮 HUND:🐶 KATZE:🐱 MAUS:🐭 FUCHS:🦊 LÖWE:🦁 TIGER:🐯 AFFE:🐵 EULE:🦉 WAL:🐳 IGEL:🦔 BIENE:🐝 PFERD:🐴 FROSCH:🐸 HASE:🐰 ENTE:🦆 SCHAF:🐑 ZIEGE:🐐 ELEFANT:🐘 GIRAFFE:🦒 PINGUIN:🐧 SCHNECKE:🐌 KROKODIL:🐊 KÄNGURU:🦘 SCHMETTERLING:🦋 EICHHÖRNCHEN:🐿️ SCHILDKRÖTE:🐢 PAPAGEI:🦜 FLAMINGO:🦩 DELFIN:🐬 SPINNE:🕷️ TINTENFISCH:🦑 MARIENKÄFER:🐞'),
  ...W('etwas zu essen', 'EI:🥚 EIS:🍦 BROT:🍞 KÄSE:🧀 APFEL:🍎 BIRNE:🍐 PIZZA:🍕 KUCHEN:🍰 KAROTTE:🥕 BANANE:🍌 TOMATE:🍅 ZITRONE:🍋 KIRSCHE:🍒 BREZEL:🥨 ERDBEERE:🍓 KARTOFFEL:🥔 ANANAS:🍍 MELONE:🍉 PILZ:🍄 HONIG:🍯 KEKS:🍪 BROKKOLI:🥦 WEINTRAUBE:🍇 SCHOKOLADE:🍫 PFANNKUCHEN:🥞'),
  ...W('ein Ding im Haus', 'BETT:🛏️ TÜR:🚪 BUCH:📖 UHR:⏰ LAMPE:💡 SCHERE:✂️ KERZE:🕯️ HAMMER:🔨 TASSE:☕ SOCKEN:🧦 BESEN:🧹 SCHLÜSSEL:🔑 TELEFON:☎️ FERNSEHER:📺 REGENSCHIRM:☂️ BADEWANNE:🛁 BLEISTIFT:✏️ GESCHENK:🎁 LÖFFEL:🥄 BRILLE:👓 TEDDYBÄR:🧸'),
  ...W('etwas zum Fahren oder Fliegen', 'BUS:🚌 AUTO:🚗 ZUG:🚆 TAXI:🚕 BOOT:⛵ RAKETE:🚀 TRAKTOR:🚜 FAHRRAD:🚲 FLUGZEUG:✈️ FEUERWEHR:🚒 ROLLER:🛴 KRANKENWAGEN:🚑 LOKOMOTIVE:🚂 HUBSCHRAUBER:🚁'),
  ...W('etwas aus der Natur', 'BAUM:🌳 MOND:🌙 SONNE:☀️ WOLKE:☁️ STERN:⭐ BLUME:🌷 FEUER:🔥 KAKTUS:🌵 VULKAN:🌋 REGENBOGEN:🌈 SCHNEEFLOCKE:❄️ KLEEBLATT:🍀 INSEL:🏝️'),
];

/** Rätsel „Wer bin ich?“: erst schwer, dann immer leichter. */
const R = (art, name, bild, ...hinweise) => ({ art, name, bild, hinweise });
export const RAETSEL = [
  R('tier', 'Igel', '🦔', 'Im Winter schlafe ich viele Wochen lang.', 'Abends suche ich im Garten nach Käfern und Schnecken.', 'Bei Gefahr rolle ich mich zu einer stacheligen Kugel.'),
  R('tier', 'Eichhörnchen', '🐿️', 'Ich vergesse oft, wo ich meine Vorräte versteckt habe.', 'Mein Nest heißt Kobel.', 'Ich habe einen buschigen Schwanz und mag Nüsse.'),
  R('tier', 'Pinguin', '🐧', 'Ich bin ein Vogel, kann aber nicht fliegen.', 'Unter Wasser bin ich richtig schnell.', 'Ich watschle und sehe aus, als hätte ich einen Frack an.'),
  R('tier', 'Fledermaus', '🦇', 'Ich schlafe mit dem Kopf nach unten.', 'Ich finde meinen Weg mit den Ohren.', 'Ich bin kein Vogel, fliege aber nachts umher.'),
  R('tier', 'Biene', '🐝', 'Meinen Freundinnen zeige ich den Weg mit einem Tanz.', 'Ich besuche jeden Tag sehr viele Blüten.', 'Ich mache Honig.'),
  R('tier', 'Krake', '🐙', 'Ich habe drei Herzen.', 'Ich kann meine Farbe ändern und Tinte verspritzen.', 'Ich habe acht Arme.'),
  R('tier', 'Giraffe', '🦒', 'Ich schlafe nur sehr wenig.', 'Mein Fell hat braune Flecken.', 'Ich habe den längsten Hals von allen Tieren.'),
  R('tier', 'Schnecke', '🐌', 'Meine Augen sitzen auf Stielen.', 'Wo ich war, sieht man an einer glänzenden Spur.', 'Ich trage mein Haus auf dem Rücken.'),
  R('tier', 'Kamel', '🐫', 'Ich komme lange ohne Trinken aus.', 'Ich kann meine Nasenlöcher schließen, wenn Sand weht.', 'Auf meinem Rücken sind zwei Höcker.'),
  R('tier', 'Eule', '🦉', 'Ich kann meinen Kopf sehr weit nach hinten drehen.', 'Ich fliege fast lautlos durch die Nacht.', 'Ich habe große Augen und rufe „Huhu“.'),
  R('tier', 'Schmetterling', '🦋', 'Ich schmecke mit den Füßen.', 'Früher war ich eine Raupe.', 'Ich habe bunte Flügel.'),
  R('tier', 'Känguru', '🦘', 'Rückwärts laufen fällt mir schwer.', 'Ich lebe in Australien.', 'Mein Kind wächst in meinem Beutel auf.'),
  R('ding', 'Regenschirm', '☂️', 'Ich werde oft im Bus vergessen.', 'Zugeklappt bin ich schmal, offen bin ich breit.', 'Ich halte dich trocken, wenn es vom Himmel tropft.'),
  R('ding', 'Uhr', '⏰', 'Ich habe Zeiger, kann aber auf nichts deuten.', 'Ich laufe den ganzen Tag und bleibe doch am Platz.', 'Ich sage dir, wie spät es ist.'),
  R('ding', 'Buch', '📖', 'Ich habe einen Rücken, aber keinen Bauch.', 'Ich habe viele Blätter und bin doch kein Baum.', 'Du kannst in mir lesen.'),
  R('ding', 'Kerze', '🕯️', 'Je länger ich arbeite, desto kleiner werde ich.', 'Ein Windstoß genügt, und ich höre auf.', 'Ich stehe auf Geburtstagskuchen und leuchte.'),
  R('ding', 'Schlüssel', '🔑', 'Ich habe einen Bart, muss mich aber nie rasieren.', 'Verlierst du mich, stehst du draußen.', 'Ich öffne Türen und Schlösser.'),
  R('ding', 'Bleistift', '✏️', 'Man macht mich spitz, damit ich besser arbeite.', 'Mein Kern ist gar nicht aus Blei.', 'Ich schreibe, und ein Radiergummi macht es wieder weg.'),
  R('ding', 'Schere', '✂️', 'Ich habe zwei Augen für deine Finger.', 'Papier fürchtet sich vor mir.', 'Ich schneide.'),
  R('ding', 'Kühlschrank', '🧊', 'Mein Licht geht an, wenn du nachschaust.', 'Ich summe in der Küche leise vor mich hin.', 'In mir bleiben Milch und Butter kalt.'),
  R('ding', 'Spiegel', '🪞', 'Ich mache alles nach, was du vor mir tust.', 'Links und rechts scheinen bei mir vertauscht.', 'Du siehst in mir dein Gesicht.'),
  R('ding', 'Luftballon', '🎈', 'Ohne Luft bin ich schlapp.', 'Spitze Nadeln mag ich gar nicht.', 'Ich schwebe auf Geburtstagsfesten.'),
  R('natur', 'Mond', '🌙', 'Ich leuchte nicht selbst, ich werde angestrahlt.', 'Mal bin ich rund, mal eine Sichel.', 'Du siehst mich vor allem nachts am Himmel.'),
  R('natur', 'Regenbogen', '🌈', 'Du kannst auf mich zulaufen, kommst aber nie an.', 'Ich brauche Sonne und Regen gleichzeitig.', 'Ich habe viele Farben.'),
  R('natur', 'Vulkan', '🌋', 'Ich kann viele hundert Jahre schlafen.', 'In mir ist es heißer als in jedem Backofen.', 'Wenn ich ausbreche, fließt Lava.'),
  R('natur', 'Schneemann', '⛄', 'Ich lebe nur im Winter.', 'Sonne ist gar nicht gut für mich.', 'Meine Nase ist oft eine Karotte.'),
  R('natur', 'Kaktus', '🌵', 'Ich speichere Wasser in meinem Körper.', 'In der Wüste fühle ich mich wohl.', 'Fass mich nicht an, ich bin stachelig!'),
  R('natur', 'Wolke', '☁️', 'Ich bestehe aus winzigen Wassertropfen.', 'Manchmal sehe ich aus wie ein Schaf oder ein Drache.', 'Aus mir kommt der Regen.'),
  R('natur', 'Sonne', '☀️', 'Ich bin ein Stern, aber kein kleiner Punkt am Himmel.', 'Die Erde braucht ein Jahr, um mich zu umrunden.', 'Schau nie direkt in mich hinein, ich bin zu hell!'),
  R('natur', 'Baum', '🌳', 'Mein Alter erkennt man an Ringen.', 'Ich habe Wurzeln, einen Stamm und eine Krone.', 'Im Herbst verliere ich oft meine Blätter.'),
  R('fahrzeug', 'Fahrrad', '🚲', 'Ich brauche kein Benzin, nur deine Beine.', 'Ohne Schwung falle ich um.', 'Ich habe zwei Räder, einen Lenker und eine Klingel.'),
  R('fahrzeug', 'Feuerwehrauto', '🚒', 'Ich habe einen Schlauch und eine Leiter dabei.', 'Wenn ich komme, müssen alle Platz machen.', 'Ich bin rot und helfe beim Löschen.'),
  R('fahrzeug', 'Hubschrauber', '🚁', 'Ich kann in der Luft stehen bleiben.', 'Ich brauche keine lange Startbahn.', 'Auf meinem Dach dreht sich ein großer Rotor.'),
  R('fahrzeug', 'Traktor', '🚜', 'Ich bin stark, aber nicht schnell.', 'Meine Hinterräder sind oft größer als die vorderen.', 'Ich arbeite auf dem Feld.'),
  R('fahrzeug', 'Segelboot', '⛵', 'Ohne Wind komme ich kaum voran.', 'An mir gibt es viele Seile und ein großes Tuch.', 'Ich fahre auf dem Wasser.'),
  R('fahrzeug', 'Rakete', '🚀', 'Vor meinem Start wird rückwärts gezählt.', 'Ich bin schneller als jedes Flugzeug.', 'Ich fliege ins Weltall.'),
  R('fahrzeug', 'Zug', '🚆', 'Ich kann nicht einfach links abbiegen, wo ich will.', 'In mir gibt es Fahrkarten und Abteile.', 'Ich fahre auf Schienen von Bahnhof zu Bahnhof.'),
  R('fahrzeug', 'Kran', '🏗️', 'Ich habe einen langen Arm, aber keine Hand.', 'Auf der Baustelle bin ich meistens der Größte.', 'An meinem Haken hebe ich schwere Sachen in die Höhe.'),
];
