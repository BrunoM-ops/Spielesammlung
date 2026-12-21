// ============================================================
//  DEUTSCH – THEMEN UND WÖRTER (hier dürfen Inhalte geändert werden)
//
//  Jedes Thema ist eine typische Fehlerquelle aus der Grundschule.
//  Neue Wörter einfach in die Liste schreiben. Schreibweise:
//
//    'B{ie}ne|🐝'          {…} = die schwierige Stelle (richtige Lösung)
//                           Die falschen Möglichkeiten kommen aus "optionen".
//    'So{nn/n}e|☀️'        Eigene falsche Möglichkeit(en) nach dem Schrägstrich
//    'Schu{}le|🏫'         {} = an dieser Stelle steht NICHTS (z. B. kein h)
//    'Hun{d/t}|🐕|Hunde'   dritter Teil = Hilfswort (verlängern, ableiten …)
//    '!T{i}ger|🐯'         ! am Anfang = Merkwort (Ausnahme von der Regel)
//
//  Groß/klein nutzt ganze Sätze: das gefragte Wort steht in [ ].
//    'Wir [essen] heute Nudeln.'
//
//  klasse  = ab welcher Klassenstufe das Thema passt (1–4)
//  strategie = Rechtschreib-Strategie aus der Grundschule:
//    Mitsprechen (genau hinhören), Verlängern, Ableiten, Nachdenken, Merken
// ============================================================

export const THEMEN = [
  {
    id: 'ie',
    titel: 'i oder ie?',
    zeichen: 'ie',
    farbe: '#2f8fd8',
    klasse: 2,
    strategie: 'Mitsprechen',
    optionen: ['i', 'ie'],
    regel: 'Hör genau hin: Klingt das i <b>lang</b>, schreibst du meistens <b>ie</b> (Biene, Brief). Klingt es <b>kurz</b>, schreibst du nur <b>i</b> (Fisch, Kind).',
    merk: 'Ausnahmen merken: Tiger, Igel, Kino, Krokodil, mir, dir, wir.',
    woerter: [
      'B{ie}ne|🐝', 'Br{ie}f|✉️', 'Z{ie}ge|🐐', 'Sp{ie}gel|🪞', 'Fl{ie}ge|🪰', 'W{ie}se|🌼', 'R{ie}se|🗿',
      'T{ie}r|🐾', 'Pap{ie}r|📄', 'L{ie}d|🎵', 'sp{ie}len|🎲', 'v{ie}r|4️⃣', 's{ie}ben|7️⃣', 'Z{ie}l|🎯',
      'St{ie}fel|👢', 'fl{ie}gen|🛫', 'D{ie}b|🦹', 'Kn{ie}|🦵', 'l{ie}gen|🛌', 'v{ie}l|➕',
      'F{i}sch|🐟', 'T{i}sch|🪑', 'K{i}nd|🧒', 'W{i}nd|💨', 'K{i}ste|📦', 'R{i}ng|💍', 'P{i}lz|🍄',
      'K{i}rsche|🍒', 'M{i}lch|🥛', 'Sch{i}ff|🚢', 'Br{i}lle|👓', 'St{i}ft|✏️', 'Sp{i}nne|🕷️',
      '{I}nsel|🏝️', 'W{i}nter|❄️', 'f{i}nden|🔍', 'Z{i}mmer|🚪', 'Bl{i}tz|⚡',
      '!T{i}ger|🐯', '!{I}gel|🦔', '!K{i}no|🎬', '!Krokod{i}l|🐊', '!Mus{i}k|🎶', '!w{i}r|👫', '!m{i}r|🙋',
    ],
  },
  {
    id: 'gross',
    titel: 'Groß oder klein?',
    zeichen: 'Aa',
    farbe: '#d6455d',
    klasse: 1,
    strategie: 'Nachdenken',
    art: 'satz',
    regel: 'Groß schreibst du den <b>Satzanfang</b>, <b>Namen</b> und <b>Nomen</b>. Nomen-Probe: Passt <b>der, die</b> oder <b>das</b> davor? (der Hund, das Essen) Dann groß!',
    merk: 'Tunwörter (laufen) und Wiewörter (schnell) schreibst du klein.',
    woerter: [
      'Der [Hund] bellt laut.', 'Wir [essen] heute Nudeln.', 'Das [Essen] ist sehr lecker.',
      'Im Sommer [schwimmen] wir im See.', 'Die [Katze] schläft auf dem Sofa.', 'Meine Oma hat einen [schönen] Garten.',
      'Das [Fahrrad] ist rot.', 'Lea [läuft] schnell nach Hause.', 'Am [Morgen] trinke ich Kakao.',
      'Ich [lese] ein spannendes Buch.', '[Heute] scheint die Sonne.', 'Wir spielen im [Garten].',
      'Der Ball ist [rund].', 'Mein [Bruder] heißt Tim.', 'Das Eis ist [kalt].', 'Die [Kinder] lachen laut.',
      'Paul hat einen [Apfel] gegessen.', 'Ich [male] ein Bild.', 'Der [Lehrer] erklärt die Aufgabe.',
      'Am Abend [schauen] wir einen Film.', 'Die [Blume] duftet gut.', 'Wir fahren mit dem [Bus].',
      'Mein [Freund] wohnt in Hamburg.', 'Die Straße ist [nass].', 'Der Vogel [singt] ein Lied.',
      'Wir bauen eine [Burg] aus Sand.', 'Die Suppe ist [heiß].', 'Im [Winter] fällt Schnee.',
      'Mia [schreibt] einen Brief.', 'Das Pferd [springt] über den Zaun.',
    ],
  },
  {
    id: 'dehnung',
    titel: 'Mit h oder ohne h?',
    zeichen: 'h',
    farbe: '#3fa66b',
    klasse: 2,
    strategie: 'Merken',
    optionen: ['h', ''],
    ganzesWort: true,
    regel: 'Das <b>Dehnungs-h</b> macht den Selbstlaut davor lang (Zahl, Uhr). Es steht oft vor <b>l, m, n, r</b>. Aber: Die meisten langen Wörter haben <b>kein</b> h (Schule, Hose).',
    merk: 'Wörter mit h musst du dir merken. Tipp: In der Wortfamilie bleibt das h (fahren, Fahrrad, Fahrer).',
    woerter: [
      'Za{h}l|🔢', 'U{h}r|⌚', 'Ku{h}|🐄', 'Schu{h}|👟', 'O{h}r|👂', 'Hu{h}n|🐔', 'Bo{h}ne|🫘', 'Za{h}n|🦷',
      'Fa{h}ne|🚩', 'Me{h}l|🌾', 'Stu{h}l|🪑', 'fa{h}ren|🚗', 'wo{h}nen|🏠', 'Ja{h}r|📅', 'Ba{h}n|🚂',
      'ze{h}n|🔟', 'Mö{h}re|🥕', 'Le{h}rer|👨‍🏫', 'Ko{h}le|⚫', 'Hö{h}le|🕳️',
      'Schu{}le|🏫', 'Na{}me|🏷️', 'Ho{}se|👖', 'Ro{}se|🌹', 'Blu{}me|🌸', 'Bro{}t|🍞', 'To{}r|🥅',
      'O{}fen|🔥', 'Wa{}l|🐋', 'Toma{}te|🍅', 'Kro{}ne|👑', 'Gla{}s|🥛', 'Hu{}t|👒', 'Ta{}l|🏞️', 'Pla{}n|🗺️',
    ],
  },
  {
    id: 'doppel',
    titel: 'Doppelter Mitlaut',
    zeichen: 'nn',
    farbe: '#7a5bc4',
    klasse: 2,
    strategie: 'Mitsprechen',
    regel: 'Klingt der Selbstlaut <b>kurz</b>, kommt danach oft ein <b>doppelter Mitlaut</b>: So<b>nn</b>e, Ba<b>ll</b>, Ta<b>ss</b>e. Klingt er <b>lang</b>, steht nur einer: Ha<b>s</b>e, O<b>f</b>en.',
    merk: 'Sprich in Silben und klatsche mit: Son-ne. Hörst du den Mitlaut an beiden Silben? Dann doppelt!',
    woerter: [
      'So{nn/n}e|☀️', 'Ka{mm/m}|🪮', 'Ba{ll/l}|⚽', 'Pu{pp/p}e|🪆', 'Mu{tt/t}er|👩', 'Ta{ss/s}e|☕',
      'Te{ll/l}er|🍽️', 'Ka{nn/n}e|🫖', 'Hi{mm/m}el|☁️', 'A{ff/f}e|🐒', 'Wo{ll/l}e|🧶', 'Bu{tt/t}er|🧈',
      'Su{pp/p}e|🍲', 'Be{tt/t}|🛏️', 'Ma{nn/n}|👨', 'Ko{ff/f}er|🧳', 'So{mm/m}er|🌞', 'Ha{mm/m}er|🔨',
      'Karto{ff/f}el|🥔', 'Bri{ll/l}e|👓', 'Fe{ll/l}|🐑', 'Ro{bb/b}e|🦭', 'Pi{zz/z}a|🍕',
      'Ha{s/ss}e|🐇', 'Na{s/ss}e|👃', 'O{f/ff}en|🔥', 'Wa{l/ll}|🐋', 'Ta{l/ll}|🏞️', 'Ro{s/ss}e|🌹', 'Bla{s/ss}e|🫧',
    ],
  },
  {
    id: 'ck-tz',
    titel: 'ck oder k? tz oder z?',
    zeichen: 'ck',
    farbe: '#e0662f',
    klasse: 3,
    strategie: 'Mitsprechen',
    regel: 'Nach einem <b>kurzen</b> Selbstlaut schreibst du <b>ck</b> und <b>tz</b> (Jacke, Katze). Nach <b>l, n, r</b> und nach <b>au, ei, eu</b> nie!',
    merk: 'Merkspruch: Nach l, n, r – das merke ja – steht nie tz und nie ck.',
    woerter: [
      'Ja{ck/k}e|🧥', 'So{ck/k}e|🧦', 'Glo{ck/k}e|🔔', 'Zu{ck/k}er|🍬', 'Bä{ck/k}er|🥐', 'Schne{ck/k}e|🐌',
      'De{ck/k}e|🛋️', 'Brü{ck/k}e|🌉', 'Mü{ck/k}e|🦟', 'Ro{ck/k}|👗', 'Fle{ck/k}|🟤',
      'Ka{tz/z}e|🐈', 'Mü{tz/z}e|🧢', 'Pfü{tz/z}e|💧', 'Spa{tz/z}|🐦', 'Bli{tz/z}|⚡', 'Pla{tz/z}|📍', 'Hi{tz/z}e|🌡️', 'Ne{tz/z}|🥅',
      'Pau{k/ck}e|🥁', 'Schau{k/ck}el|🛝', 'Ha{k/ck}en|🪝', 'Hen{k/ck}el|🫖', 'dan{k/ck}e|🙏', 'Bal{k/ck}en|🪵',
      'Her{z/tz}|❤️', 'Hol{z/tz}|🪵', 'Pil{z/tz}|🍄', 'Ker{z/tz}e|🕯️', 'Wei{z/tz}en|🌾', 'Pflan{z/tz}e|🪴', 'Schmer{z/tz}|🤕',
    ],
  },
  {
    id: 'auslaut',
    titel: 'd oder t? b oder p? g oder k?',
    zeichen: 'd/t',
    farbe: '#1f9e9a',
    klasse: 2,
    strategie: 'Verlängern',
    regel: 'Am Wortende klingt <b>d</b> wie t, <b>b</b> wie p und <b>g</b> wie k. Darum: <b>Verlängere</b> das Wort! Hun<b>d</b> → Hun-<b>d</b>e, Ber<b>g</b> → Ber-<b>g</b>e.',
    merk: 'Verlängern geht so: Mehrzahl bilden (Hunde), ein Wiewort davor (der runde Ball) oder ein Tunwort (er liebt → lieben).',
    woerter: [
      'Hun{d/t}|🐕|Hunde', 'Wal{d/t}|🌲|Wälder', 'Han{d/t}|✋|Hände', 'Kin{d/t}|🧒|Kinder', 'Bil{d/t}|🖼️|Bilder',
      'Ra{d/t}|🚲|Räder', 'Mon{d/t}|🌙|Monde', 'Fel{d/t}|🌾|Felder', 'Hel{d/t}|🦸|Helden', 'run{d/t}|⚪|die runde Uhr',
      'Zel{t/d}|⛺|Zelte', 'Hu{t/d}|👒|Hüte', 'Bro{t/d}|🍞|Brote', 'Wor{t/d}|💬|Wörter', 'kal{t/d}|🥶|das kalte Eis',
      'Ber{g/k}|⛰️|Berge', 'Zu{g/k}|🚆|Züge', 'Ta{g/k}|☀️|Tage', 'We{g/k}|🛤️|Wege', 'Zwer{g/k}|🧙|Zwerge',
      'Schran{k/g}|🗄️|Schränke', 'Ban{k/g}|🪑|Bänke', 'Kor{b/p}|🧺|Körbe', 'Die{b/p}|🦹|Diebe', 'Kal{b/p}|🐄|Kälber',
      'gel{b/p}|💛|die gelbe Blume', 'lie{b/p}|🥰|der liebe Hund',
    ],
  },
  {
    id: 'ableiten',
    titel: 'ä oder e? äu oder eu?',
    zeichen: 'äu',
    farbe: '#c9a227',
    klasse: 3,
    strategie: 'Ableiten',
    regel: 'Gibt es ein verwandtes Wort mit <b>a</b> oder <b>au</b>? Dann schreibst du <b>ä</b> oder <b>äu</b>: Baum → B<b>äu</b>me, Hand → H<b>ä</b>nde. Sonst schreibst du <b>e</b> oder <b>eu</b>.',
    merk: 'Frag dich: Kenne ich ein Wort aus der Familie mit a oder au?',
    woerter: [
      'B{äu/eu}me|🌳|Baum', 'H{äu/eu}ser|🏘️|Haus', 'M{äu/eu}se|🐭|Maus', 'tr{äu/eu}men|💭|Traum', 'l{äu/eu}ft|🏃|laufen',
      'R{äu/eu}ber|🦹|rauben', 'K{äu/eu}fer|🛒|kaufen',
      'h{eu/äu}te|📅', 'F{eu/äu}er|🔥', 'L{eu/äu}te|👥', 'Fr{eu/äu}nd|🤝', 'n{eu/äu}n|9️⃣', '{Eu/Äu}le|🦉', 'Kr{eu/äu}z|❌',
      'B{ä/e}lle|⚽|Ball', 'H{ä/e}nde|✋|Hand', 'W{ä/e}lder|🌲|Wald', 'K{ä/e}lte|🥶|kalt', 'f{ä/e}hrt|🚗|fahren',
      'Z{ä/e}hne|🦷|Zahn', 'Gl{ä/e}ser|🥛|Glas', 'N{ä/e}chte|🌃|Nacht', 'St{ä/e}dte|🏙️|Stadt', 'M{ä/e}nner|👨|Mann',
      'B{e/ä}tt|🛏️', 'H{e/ä}lm|⛑️', 'F{e/ä}nster|🪟', '{E/Ä}nte|🦆', 'W{e/ä}lt|🌍', 'Sch{e/ä}re|✂️', 'B{e/ä}sen|🧹',
    ],
  },
  {
    id: 's-laute',
    titel: 's, ss oder ß?',
    zeichen: 'ß',
    farbe: '#5b6577',
    klasse: 4,
    strategie: 'Mitsprechen',
    optionen: ['s', 'ss', 'ß'],
    regel: '<b>ss</b> nach einem <b>kurzen</b> Selbstlaut (Wasser, Fluss). <b>ß</b> nach einem <b>langen</b> Selbstlaut oder nach au, ei, eu, wenn das s scharf (gezischt) klingt (Straße, heiß). Summt das s wie eine Biene, schreibst du <b>s</b> (Hase).',
    merk: 'Bei Wörtern wie Gras oder Haus verlängerst du: Gräser, Häuser – das s summt, also s.',
    woerter: [
      'Stra{ß}e|🛣️', 'Fu{ß}|🦶', 'Spa{ß}|😄', 'Gru{ß}|👋', 'gro{ß}|🦒', 'hei{ß}|🔥', 'drau{ß}en|🌳', 'sü{ß}|🍭',
      'flie{ß}en|🌊', 'wei{ß}|⚪', 'Grö{ß}e|📏', 'Klö{ß}e|🥟',
      'Wa{ss}er|💧', 'Ta{ss}e|☕', 'Schlo{ss}|🏰', 'Flu{ss}|🏞️', 'Ki{ss}en|🛌', 'Schlü{ss}el|🔑', 'Kla{ss}e|🏫',
      'na{ss}|💦', 'Me{ss}er|🔪', 'Fa{ss}|🛢️',
      'Ha{s}e|🐇', 'Na{s}e|👃', 'Ro{s}e|🌹', 'Ho{s}e|👖', 'Gra{s}|🌱|Gräser', 'Gla{s}|🥛|Gläser', 'Mau{s}|🐭|Mäuse', 'Hau{s}|🏠|Häuser',
    ],
  },
];
