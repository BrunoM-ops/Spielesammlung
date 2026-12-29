// ============================================================
//  SKAT gegen zwei Computer – Tisch, Ablauf, Spickzettel und Tutorial
//  Regeln und Denken stehen in skat-regeln.js.
//  Aktionen: 'ja' | 'passen' | 'nimm' | 'hand' | { art: 'druecken', karten } | 'farbe0' … 'farbe3', 'grand', 'null', 'ouvert' | { art: 'leg', karte } | 'weiter'
// ============================================================

import { karte, kartenName, wert } from '../deck.js';
import { GEGNER } from '../gegner.js';
import { HOEHE } from '../tisch.js';
import {
  HAUSREGELN, UEBLICH, TRUMPF, GRUND, artName, tafel, erlaubt, fuehrt, spitzen, spielwert, neuePartie, teileAus, reizDran, reizZahl, reize,
  nimmSkat, spieleHand, druecke, sageAn, lege, raeume, sichtVon, denke, planeSpiel, reizGrenze, augen, summeAugen,
} from './skat-regeln.js';

const FARBE = ['kreuz', 'pik', 'herz', 'karo'];
const K = (f, ...w) => (w.length > 1 ? w.map((x) => karte(FARBE.indexOf(f), x)) : karte(FARBE.indexOf(f), w[0]));
const BUBEN = FARBE.map((f) => K(f, 11));
const minus = (n) => String(n).replace('-', '−');
const AKTION = { farbe0: 0, farbe1: 1, farbe2: 2, farbe3: 3, grand: 'grand', null: 'null', ouvert: 'null' };

// ============================================================
//  TUTORIAL: erst drei Schautafeln, dann ein ganzes Spiel mit festen Karten
// ============================================================
const schau = (...reihen) => ({ phase: 'tafel', reihen, regeln: UEBLICH, spieler: [], runde: 1 });
const uebung = (() => {
  const st = neuePartie(UEBLICH);
  st.geber = 1;                          // Tara gibt, du sitzt vorn
  teileAus(st, [
    K('kreuz', 11), K('pik', 11), K('karo', 11), ...K('kreuz', 1, 13, 9, 7), K('herz', 1), K('pik', 10), K('karo', 8),
    K('herz', 11), K('kreuz', 8), ...K('herz', 10, 8), ...K('pik', 1, 12, 8), ...K('karo', 1, 13, 9),
    ...K('kreuz', 10, 12), ...K('herz', 12, 9), ...K('pik', 13, 9, 7), ...K('karo', 10, 12, 7),
    ...K('herz', 13, 7),
  ]);
  st.gebote = [false, true, true, false];           // Leo passt, Tara sagt 18, dann 20, dann passt sie
  st.drehbuch = [
    K('kreuz', 8), K('kreuz', 12), K('herz', 11), K('kreuz', 10), K('herz', 8), K('herz', 9), K('herz', 10), K('herz', 12), K('pik', 1), K('pik', 13),
    K('pik', 8), K('pik', 7), K('karo', 9), K('karo', 7), K('pik', 12), K('pik', 9), K('karo', 13), K('karo', 12), K('karo', 1), K('karo', 10),
  ];
  return st;
})();
const nur = (a) => (x) => x.art === a;
const legt = (k) => (a) => a.art === 'leg' && a.karte === k;

export default {
  id: 'skat', name: 'Skat', kurz: 'Einer allein gegen zwei', symbol: [K('pik', 11), K('kreuz', 11), K('herz', 11)],
  stufen: [[1, 'Leicht', 'mit viel Hilfe'], [2, 'Mittel', 'spielen überlegt'], [3, 'Schwer', 'denken voraus']],
  stufenText: {
    1: 'Zum Lernen: Die Lampe sagt dir, wie hoch du reizen kannst, was du drückst und welche Karte gut ist. Augen werden mitgezählt, erlaubte Karten stehen hoch.',
    2: 'Leo und Tara spielen vernünftig. Die Lampe hilft dir, aber die Augen zählst du selbst.',
    3: 'Leo und Tara merken sich alle Karten und rechnen aus, wer was haben könnte. Ohne Lampe.',
  },
  hausregeln: HAUSREGELN,
  uebersicht: {
    knopf: 'Spickzettel', titel: 'Skat auf einen Blick', text: 'Von links nach rechts: stark nach schwach.',
    zeilen: [
      ['Trumpf beim Farbspiel', 'Erst die vier Buben, dann deine Trumpffarbe. Hier ist es Kreuz. Die 10 schlägt den König!', [...BUBEN, ...K('kreuz', 1, 10, 13, 12, 9, 8, 7)]],
      ['Andere Farben', 'Ohne Buben, denn die sind immer Trumpf.', K('herz', 1, 10, 13, 12, 9, 8, 7)],
      ['Grand', 'Nur die vier Buben sind Trumpf.', BUBEN],
      ['Null', 'Kein Trumpf, und du darfst keinen Stich bekommen. Hier zählt die 10 unter dem Buben.', K('karo', 1, 13, 12, 11, 10, 9, 8, 7)],
      ['Augen: 11, 10, 4, 3, 2', 'Ass 11, Zehn 10, König 4, Dame 3, Bube 2, der Rest 0. Zusammen 120. Allein brauchst du 61.', [K('pik', 1), K('pik', 10), K('pik', 13), K('pik', 12), K('pik', 11)]],
      ['Reizen: 12, 11, 10, 9', 'Kreuz 12, Pik 11, Herz 10, Karo 9, Grand 24, Null 23. Zähl die Buben von oben, die du ohne Lücke hast (oder die dir fehlen), und 1 dazu. Das mal die Zahl der Farbe: So hoch darfst du reizen.', FARBE.map((f) => K(f, 1))],
    ],
  },
  regeln: (r) => [
    '<b>Karten:</b> 32 Karten, von der 7 bis zum Ass. Jeder bekommt zehn, zwei bleiben verdeckt liegen: der <b>Skat</b>.',
    '<b>Wer gegen wen?</b> Einer spielt allein, die anderen beiden zusammen gegen ihn. Wer allein spielt, wird beim Reizen ausgemacht.',
    '<b>Reizen:</b> Einer sagt Zahlen (18, 20, 22, 23, 24 …), der andere sagt „Ja“ oder passt. Wer übrig bleibt, spielt allein. Dein Spiel muss am Ende mindestens so viel wert sein, wie du gereizt hast. Sonst hast du dich <b>überreizt</b> und verlierst.',
    '<b>Spielwert:</b> Zähl von oben, wie viele Trümpfe du ohne Lücke hast („mit“) oder wie viele dir fehlen („ohne“). Dazu 1 fürs Spiel. Das mal den Grundwert: Kreuz 12, Pik 11, Herz 10, Karo 9, Grand 24.',
    '<b>Der Skat:</b> Der Alleinspieler nimmt ihn auf und legt zwei Karten weg („drücken“). Ihre Augen gehören ihm. Danach sagt er sein Spiel an. Wer den Skat liegen lässt, spielt <b>Hand</b>, das zählt 1 mehr.',
    '<b>Farbspiel:</b> Trumpf sind die vier Buben (Kreuz, Pik, Herz, Karo), dann die gewählte Farbe: Ass, 10, König, Dame, 9, 8, 7.',
    '<b>Grand:</b> Nur die vier Buben sind Trumpf. <b>Null:</b> Es gibt keinen Trumpf, und der Alleinspieler darf keinen einzigen Stich bekommen. Null zählt 23, Hand 35, offen („ouvert“) 46, beides 59.',
    '<b>Stich:</b> Jeder legt eine Karte, die stärkste gewinnt. Du musst dieselbe Farbe legen wie die erste Karte. Buben gehören zum Trumpf, nicht zu ihrer Farbe. Kannst du nicht bedienen, darfst du alles legen, auch Trumpf („stechen“).',
    '<b>Augen:</b> Ass 11, 10 zählt 10, König 4, Dame 3, Bube 2. Zusammen 120. Der Alleinspieler gewinnt mit 61, den anderen reichen 60.',
    '<b>Schneider:</b> Hat eine Seite nur 30 Augen oder weniger, zählt das Spiel 1 mehr. Ohne Stich („schwarz“) noch 1 mehr. Schneider ansagen gibt es hier nicht.',
    `<b>Punkte:</b> Gewonnen gibt den Spielwert, verloren kostet das Doppelte.${r.zaehlung === 'verein' ? ' Dazu 50 Punkte für jedes gewonnene Spiel, 50 weg für jedes verlorene, und dann 40 für jeden der beiden anderen.' : ''}`,
    r.passen === 'ramsch' ? '<b>Ramsch:</b> Wenn alle passen, spielt jeder für sich. Nur Buben sind Trumpf. Wer die meisten Augen hat, bekommt sie als Minuspunkte, doppelt, wenn jemand gar keinen Stich hat. Wer alle Stiche schafft, bekommt 120. Der Skat gehört zum letzten Stich.' : '<b>Alle passen?</b> Dann wird neu gegeben.',
    `<b>Partie:</b> Nach ${r.spiele} Spielen gewinnt, wer die meisten Punkte hat.`,
    '<b>Faire Gegner:</b> Die Computer sehen nur ihre eigenen Karten und was offen liegt. Bessere Karten bekommen sie nie.',
  ],
  tutorial: [
    { lade: schau({ karten: K('kreuz', 1, 13, 12, 11, 10, 9, 8, 7) }, { karten: K('herz', 1, 13, 12, 11, 10, 9, 8, 7) }), text: 'Willkommen beim Skat! Drei Leute spielen mit 32 Karten: vier Farben, je von der 7 bis zum Ass. Einer spielt allein, die anderen beiden zusammen gegen ihn.' },
    { lade: schau({ karten: K('herz', 1, 10, 13, 12, 11), unter: [11, 10, 4, 3, 2] }, { karten: K('herz', 9, 8, 7), unter: [0, 0, 0] }), text: 'Jede Karte hat Punkte, die heißen „Augen“. Alle zusammen sind es 120. Wer allein spielt, muss mindestens 61 davon sammeln.' },
    { lade: schau({ karten: BUBEN, unter: [1, 2, 3, 4].map((n) => `${n}.`) }, { karten: K('kreuz', 1, 10, 13, 12, 9, 8, 7), unter: [5, 6, 7, 8, 9, 10, 11].map((n) => `${n}.`) }), text: 'Trumpf schlägt alles andere. Am stärksten sind immer die vier Buben: Kreuz, Pik, Herz, Karo. Danach kommt die Trumpffarbe, hier Kreuz. Vorsicht: Die 10 ist stärker als der König!' },
    { lade: uebung, text: 'Jetzt spielen wir ein ganzes Spiel. Das sind deine zehn Karten. Wäre Kreuz Trumpf, hättest du sieben Trümpfe. So ein Blatt ist gut genug, um allein zu spielen!', zeige: [...K('kreuz', 11, 1, 13, 9, 7), K('pik', 11), K('karo', 11)] },
    { text: 'Wer allein spielt, wird versteigert. Das heißt „reizen“. Wie hoch darfst du? Zähl die Buben von oben: Kreuz und Pik hast du, Herz fehlt. Dann hörst du auf. Das nennt man „mit 2“.', zeige: [K('kreuz', 11), K('pik', 11)] },
    { text: 'Dazu kommt immer 1 fürs Spiel, macht 3. Kreuz zählt 12, und 3 mal 12 sind 36. Bis 36 darfst du also reizen. Pik zählt 11, Herz 10, Karo 9.' },
    { text: 'Leo passt. Tara sagt 18, das ist die kleinste Zahl. Sie fragt damit: Spielst du auch so hoch? Ja, du kannst ja bis 36.', erlaubt: nur('ja') },
    { text: 'Jetzt sagt Tara 20. Auch das ist weniger als 36, also wieder „Ja“.', erlaubt: nur('ja') },
    { text: 'Tara passt. Du spielst allein! Dafür bekommst du die zwei verdeckten Karten, den „Skat“. Nimm ihn auf.', erlaubt: nur('nimm') },
    { text: 'Du hast Herz-König und Herz 7 bekommen. Nun legst du zwei Karten weg, das heißt „drücken“. Tippe Pik 10 und Karo 8 an, dann auf „Drücken“. Danach hast du kein Pik und kein Karo mehr und kannst dort mit Trumpf zuschlagen.', zeige: [K('pik', 10), K('karo', 8)], erlaubt: (a) => a.art === 'druecken' && (!a.karten || (a.karten.includes(K('pik', 10)) && a.karten.includes(K('karo', 8)))) },
    { text: 'Gut! Die 10 Augen der Pik 10 gehören dir schon sicher. Jetzt sagst du an, was Trumpf ist: Kreuz.', erlaubt: nur('farbe0') },
    { text: 'Du fängst an. Hol dir zuerst die Trümpfe der anderen, dann können sie dir später nichts wegstechen. Leg den Kreuz-Buben, den schlägt niemand.', zeige: [K('kreuz', 11)], erlaubt: legt(K('kreuz', 11)) },
    { text: 'Beide mussten Trumpf legen. Denn was zuerst liegt, muss jeder „bedienen“, wenn er es hat. Der Stich gehört dir. Jetzt der Pik-Bube!', zeige: [K('pik', 11)], erlaubt: legt(K('pik', 11)) },
    { text: 'Es gibt elf Trümpfe. Sieben hattest du, vier sind gefallen: Die anderen haben keinen mehr! Mitzählen lohnt sich. Spiel jetzt dein Herz-Ass.', zeige: [K('herz', 1)], erlaubt: legt(K('herz', 1)) },
    { text: 'Jetzt den Herz-König. Jemand wird ihn mit der Herz 10 holen. Das macht nichts: Danach hat keiner mehr Herz, und deine kleine Herz 7 gewinnt später einen Stich.', zeige: [K('herz', 13)], erlaubt: legt(K('herz', 13)) },
    { text: 'Leo hat den Stich bekommen und darf als Nächster anfangen. Er legt Pik-Ass. Du hast kein Pik, also darfst du „stechen“: Schon die kleine Kreuz 7 schlägt das Ass, denn sie ist Trumpf.', zeige: [K('kreuz', 7)], erlaubt: legt(K('kreuz', 7)) },
    { text: '15 Augen für dich! Zusammen hast du jetzt 55. Leg das Kreuz-Ass, das bringt 11 dazu.', zeige: [K('kreuz', 1)], erlaubt: legt(K('kreuz', 1)) },
    { text: '66 Augen, das reicht schon zum Gewinnen! Die anderen haben keinen Trumpf und kein Herz mehr. Spiel deine letzten vier Karten, egal in welcher Reihenfolge.', erlaubt: (a) => a.art === 'leg' },
    { text: 'Geschafft! So wird gerechnet: mit 2, dazu 1 fürs Spiel und 1, weil die anderen höchstens 30 Augen haben („Schneider“). Das sind 4 mal 12, also 48 Punkte. Hättest du verloren, würde es dich das Doppelte kosten.' },
    { lade: schau({ titel: 'Grand: nur die Buben sind Trumpf', karten: BUBEN }, { titel: 'Null: kein Trumpf, die 10 liegt unter dem Buben', karten: K('karo', 1, 13, 12, 11, 10, 9, 8, 7) }), text: 'Zwei Spiele fehlen noch. „Grand“ passt, wenn du Buben und Asse hast, und zählt 24. Bei „Null“ darfst du keinen einzigen Stich bekommen. Das passt zu vielen kleinen Karten.' },
    { lade: schau({ karten: [K('kreuz', 11), K('herz', 11)] }), text: 'Fang mit „Leicht“ an. Die Lampe sagt dir jederzeit, wie hoch du reizen kannst, was du drückst und welche Karte gut ist. Unter „Spickzettel“ steht alles Wichtige. Viel Spaß!' },
  ],

  erstelle(k) {
    let st = null, uhr = 0, hinweis = '', lage = null, wahl = [], grenzen = [], plan = null, zeigtStich = false;
    const dran = () => st.phase === 'spiel' && st.dran === 0;
    const wer = (i) => (i === 0 ? 'Du' : GEGNER[i - 1].name);
    const meinReiz = () => st.phase === 'reizen' && reizDran(st) === 0;
    const meineWahl = () => st.allein === 0 && ['skat', 'druecken', 'ansage'].includes(st.phase);
    const zwoelf = () => [...st.spieler[0].h, ...(st.hand ? [] : st.skat)];

    /** Links die Trümpfe (stark zuerst), dann die Farben */
    function sortiert(h) {
      const { typ, rang } = tafel(st.art ?? 'grand'), wo = (x) => (typ[x] === TRUMPF ? -1 : typ[x]);
      return [...h].sort((a, b) => wo(a) - wo(b) || rang[b] - rang[a]);
    }

    // ---------- Anzeige ----------
    function zeigeTafel(mehr) {
      const { clientWidth: b, clientHeight: h } = k.tisch.el, meiste = Math.max(...st.reihen.map((r) => r.karten.length)), n = st.reihen.length;
      const w = Math.floor(Math.min((b - 30) / (meiste * 1.06), (h - 40 - n * 46) / n / HOEHE, 118)), liste = [];
      const hoch = w * HOEHE + 46, y0 = Math.max(26, (h - hoch * n) / 2);
      let extra = '';
      st.reihen.forEach((r, z) => {
        const x0 = b / 2 - (r.karten.length * w * 1.06 - w * 0.06) / 2, y = y0 + z * hoch;
        if (r.titel) extra += `<div class="summe" style="left:${b / 2}px;top:${y - 16}px">${r.titel}</div>`;
        r.karten.forEach((c, i) => {
          liste.push({ id: c + 52 * (z + 1), karte: c, offen: true, x: x0 + i * w * 1.06, y, w, z: i, griff: false });
          if (r.unter) extra += `<div class="summe" style="left:${x0 + i * w * 1.06 + w / 2}px;top:${y + w * HOEHE + 16}px">${r.unter[i]}</div>`;
        });
      });
      k.tisch.zeige(liste, [], mehr);
      k.auflage(extra);
      k.werte([['Skat', 'Übung']]);
      k.tippMoeglich(false);
      k.knoepfe([]);
    }

    function zeichne(mehr = {}) {
      if (st.phase === 'tafel') { zeigeTafel(mehr); return; }
      const { clientWidth: b, clientHeight: hoehe } = k.tisch.el, h = hoehe - 78, liste = [], eng = b < 1000;
      const w = Math.floor(Math.min(b / 7, (h - 150) / 3.4, 146)), g = Math.floor(w * 0.52), seite = Math.min(b * 0.02, 20);
      const auf = st.phase === 'runde', frei = dran() ? erlaubt(st, st.spieler[0].h) : [], hilft = dran() && (k.lernt || k.einst.stufe === 1);
      const yHand = h - w * HOEHE - 4, yOben = eng ? 6 : 14, yMitte = eng ? (yOben + g * HOEHE + 50 + yHand - 50) / 2 : (yOben + yHand - 40) / 2;
      lage = { w, yHand };
      const hin = (id, offen, x, y, breite, z, griff, daten = {}) => liste.push({ id, karte: id, offen, x, y, w: breite, z, griff, vonX: b / 2 - w / 2, vonY: yMitte - w * 0.7, ...daten });

      const meine = sortiert(st.spieler[0].h), greifbar = dran() || (st.phase === 'druecken' && st.allein === 0);
      const abstand = Math.min(w * 1.04, (b - 2 * seite - w) / Math.max(1, meine.length - 1)), x0 = b / 2 - (w + abstand * (meine.length - 1)) / 2;
      meine.forEach((id, i) => hin(id, true, x0 + i * abstand, yHand - (wahl.includes(id) ? 26 : hilft && frei.length < meine.length && frei.includes(id) ? 16 : 0), w, 100 + i, greifbar, { ruhig: st.phase === 'druecken', verzug: mehr.austeilen ? i * 0.07 : 0 }));

      const orte = [], schritt = Math.min(g * 0.24, b * 0.016);
      st.spieler.forEach((s, p) => {
        if (!p) return;
        const offen = st.ouvert && st.allein === p, dx = offen ? g * 0.5 : schritt, breit = s.h.length ? g + dx * (s.h.length - 1) : 0, x = p === 1 ? seite : b - seite - breit;
        orte[p] = { x, breit };
        (offen ? sortiert(s.h) : s.h).forEach((id, i) => hin(id, offen, x + i * dx, yOben, g, 20 * p + i, false, { verzug: mehr.austeilen ? i * 0.07 + p * 0.02 : 0 }));
      });

      // Mitte: Skat vor dem Spiel und am Ende, sonst der Stich
      if ((['reizen', 'skat'].includes(st.phase) || (auf && st.art !== null)) && st.skat.length) st.skat.forEach((id, i) => hin(id, auf, b / 2 - w * 0.98 + i * w * (auf ? 1.04 : 0.92) + (auf ? 0 : w * 0.02), auf ? yOben : yMitte - w * HOEHE / 2, auf ? w * 0.9 : w, 5 + i, false));
      const ort = [[0, w * 0.34], [-w * 0.8, -w * 0.14], [w * 0.8, -w * 0.14]];
      const gelegt = zeigtStich && st.letzter ? st.letzter.karten.map((id, i) => ({ k: id, p: st.letzter.plaetze[i] })) : st.stich;
      gelegt.forEach(({ p, k: id }, i) => hin(id, true, b / 2 - w / 2 + ort[p][0], yMitte - w * HOEHE / 2 + ort[p][1], w, 200 + i, false));
      k.tisch.zeige(liste, [], mehr);
      if (!k.lernt || st.phase === 'stich') k.tisch.leuchte(st.phase === 'stich' && st.stich.length ? [fuehrt(st).k] : st.phase === 'druecken' && st.allein === 0 ? st.neu ?? [] : []);

      // Schilder
      const zaehlt = k.lernt || k.einst.stufe === 1, spielt = ['spiel', 'stich', 'runde'].includes(st.phase);
      const stand = (p) => (zaehlt ? `${st.augen[p]} Augen` : `${st.stiche[p]} ${st.stiche[p] === 1 ? 'Stich' : 'Stiche'}`);
      const amZug = (p) => (st.phase === 'spiel' ? st.dran === p : st.phase === 'reizen' ? reizDran(st) === p : ['skat', 'druecken', 'ansage'].includes(st.phase) && st.allein === p);
      const zeichen = (p) => (st.allein === p ? '<span class="partei re">allein</span>' : '');
      let extra = '';
      st.spieler.forEach((s, p) => {
        if (!p) return;
        const G = GEGNER[p - 1], d = st.schluss?.dazu[p], text = auf ? (d ? `${d > 0 ? '+' : '−'}${Math.abs(d)} Punkte` : '&nbsp;') : s.denkt ? 'überlegt …' : s.tat || (spielt ? stand(p) : '&nbsp;');
        extra += `<div class="mitspieler${amZug(p) ? ' dran' : ''}${p === 2 ? ' rechts' : ''}" style="left:${p === 1 ? seite : b - seite}px;top:${yOben + g * HOEHE + 8}px">
          <span class="avatar" style="--farbe:${G.farbe}">${G.symbol}</span><span><b>${G.name}</b> <span class="stand">${minus(s.punkte)} P.</span> ${zeichen(p)}<small>${text}</small></span></div>`;
      });
      const ich = st.spieler[0], dazu = st.schluss?.dazu[0] ?? 0;
      extra += `<div class="blatt-info${amZug(0) ? ' dran' : ''}${auf ? (dazu > 0 ? ' sieg' : dazu < 0 ? ' verloren' : '') : ''}" style="left:${b / 2}px;top:${yHand - 36}px;padding-left:12px"><b>${dran() ? 'Du bist dran' : 'Du'}</b>${zeichen(0)}<span>${auf ? (dazu ? `${dazu > 0 ? '+' : '−'}${Math.abs(dazu)} Punkte` : '0 Punkte') : spielt ? `${stand(0)}${zaehlt && st.allein === 0 && !st.hand && summeAugen(st.skat) ? ` + ${summeAugen(st.skat)} gedrückt` : ''}` : ich.tat.replace('sagt', 'sagst')}</span></div>`;
      const rat = (t, y) => `<div class="einsatz rat" style="left:${b / 2}px;top:${y}px">${t}</div>`;
      if (auf) extra += rat(abrechnung(), eng ? yMitte + 20 : h * 0.45);
      else if (hinweis) extra += rat(hinweis, spielt ? yHand - 90 : st.phase === 'reizen' || st.phase === 'skat' ? yMitte + w * 0.7 + 30 : yMitte);
      else if (frage()) extra += rat(frage(), st.phase === 'reizen' || st.phase === 'skat' ? yMitte + w * 0.7 + 30 : yMitte);
      k.auflage(extra);
      const spiel = spielt ? `${artName(st.art)}${st.ouvert ? ' offen' : ''}${st.hand ? ' Hand' : ''}` : st.gebot || '–';
      k.werte([['Punkte', minus(ich.punkte)], ...(b < 600 ? [] : [['Runde', k.lernt ? 'Übung' : `${st.runde}/${st.regeln.spiele}`]]), [spielt ? 'Spiel' : 'Gereizt', spiel]]);
      k.tippMoeglich((dran() || meinReiz() || meineWahl()) && !k.lernt && k.einst.stufe < 3);
      knoepfe();
    }

    /** Was wird gerade gefragt? */
    function frage() {
      if (meinReiz()) {
        const r = st.reiz;
        if (r.wer === 'hoert') return `<b>${wer(r.sager)} sagt ${st.gebot}.</b><br>Spielst du auch so hoch?`;
        if (r.wer === 'allein') return '<b>Die anderen passen.</b><br>Willst du allein spielen?';
        return st.gebot ? `<b>${wer(r.hoerer)} sagt Ja zu ${st.gebot}.</b><br>Gehst du höher?` : `<b>Du darfst ${wer(r.hoerer)} reizen.</b><br>Willst du allein spielen?`;
      }
      if (st.allein !== 0) return '';
      return {
        skat: `<b>Du spielst allein, gereizt bis ${st.gebot}.</b><br>Nimmst du den Skat auf?`,
        druecken: 'Der Skat leuchtet. <b>Tippe zwei Karten an</b>, die du weglegen willst.',
        ansage: `<b>Was spielst du?</b><br>Es muss mindestens ${st.gebot} wert sein.`,
      }[st.phase] ?? '';
    }

    function knoepfe() {
      const zettel = { id: 'zettel', text: 'Spickzettel' };
      if (st.phase === 'runde') k.knoepfe(k.lernt ? [] : [{ id: 'weiter', text: st.runde >= st.regeln.spiele ? 'Zum Ergebnis' : 'Nächstes Spiel', haupt: true }]);
      else if (meinReiz()) k.knoepfe([...(k.lernt ? [] : [zettel]), { id: 'passen', text: 'Passen' }, { id: 'ja', text: st.reiz.wer === 'hoert' ? 'Ja' : `${reizZahl(st)} sagen`, haupt: true }]);
      else if (st.allein === 0 && st.phase === 'skat') k.knoepfe([...(k.lernt ? [] : [zettel]), { id: 'hand', text: 'Hand spielen' }, { id: 'nimm', text: 'Skat aufnehmen', haupt: true }]);
      else if (st.allein === 0 && st.phase === 'druecken') k.knoepfe([...(k.lernt ? [] : [zettel]), { id: 'druecken', text: `Drücken (${wahl.length} von 2)`, haupt: true, aus: wahl.length !== 2 }]);
      else if (st.allein === 0 && st.phase === 'ansage') {
        const werte = Object.entries(AKTION).map(([id, art]) => [id, art, spielwert(zwoelf(), art, st.hand, id === 'ouvert')]), geht = werte.some(([, , w]) => w >= st.gebot);
        k.knoepfe(werte.map(([id, art, w]) => ({ id, html: `${id === 'ouvert' ? 'Null offen' : artName(art)}<small class="unter">${w}</small>`, haupt: w >= st.gebot, aus: geht && w < st.gebot })));
      } else if (k.lernt) k.knoepfe([]);
      else k.knoepfe([zettel, ...(['spiel', 'stich'].includes(st.phase) ? [{ id: 'letzter', text: zeigtStich ? 'Zurück zum Spiel' : 'Letzter Stich', aus: !st.letzter || !dran() }] : [])]);
    }

    function abrechnung() {
      const s = st.schluss;
      if (s.ramsch) {
        const zeilen = s.augen.map((a, p) => `<span>${wer(p)}</span><span>${a} Augen</span>`).join('');
        return `<b>${s.durchmarsch >= 0 ? `${wer(s.durchmarsch)} ${s.durchmarsch ? 'macht' : 'machst'} alle Stiche: Durchmarsch!` : `Ramsch: ${s.verlierer.map(wer).join(' und ')} ${s.verlierer.length > 1 ? 'verlieren' : s.verlierer[0] ? 'verliert' : 'verlierst'}`}</b><div class="abrechnung">${zeilen}${s.jungfrau ? '<span>Jemand ohne Stich</span><span>zählt doppelt</span>' : ''}</div>`;
      }
      const du = s.allein === 0, kopf = `${wer(s.allein)} ${s.gewonnen ? (du ? 'gewinnst' : 'gewinnt') : (du ? 'verlierst' : 'verliert')} ${artName(st.art)}${st.hand ? ' Hand' : ''}${st.ouvert ? ' offen' : ''}`;
      if (st.art === 'null') return `<b>${kopf}</b><br>${s.gewonnen ? 'Kein einziger Stich!' : s.ueberreizt ? `Überreizt: Gereizt war ${st.gebot}, Null zählt nur ${s.wert}.` : 'Ein Stich war schon zu viel.'}
        <div class="abrechnung"><span class="summe-zeile">${s.gewonnen ? 'Spielwert' : `Spielwert ${s.wert}, verloren zählt doppelt`}</span><span class="summe-zeile">${minus(s.punkte)}</span></div>`;
      const zeilen = s.posten.map(([t, n]) => `<span>${t}</span><span>${n}</span>`).join('');
      return `<b>${kopf}</b><br>${s.augen} von 120 Augen${s.ueberreizt ? `. Überreizt: Gereizt war ${st.gebot}!` : ''}
        <div class="abrechnung">${zeilen}<span>${artName(st.art)} zählt ${GRUND[st.art]}</span><span>${s.zaehlt} × ${GRUND[st.art]} = ${s.zaehlt * GRUND[st.art]}</span>
        <span class="summe-zeile">${s.gewonnen ? 'Punkte' : `Verloren zählt doppelt${s.ueberreizt ? ` (${s.wert} × 2)` : ''}`}</span><span class="summe-zeile">${minus(s.punkte)}</span></div>`;
    }

    // ---------- Ablauf ----------
    function spaeter(tun, zeit) { clearTimeout(uhr); uhr = setTimeout(() => { uhr = 0; if (k.laeuft()) tun(); }, zeit); }     // Pause: geht in groesse() weiter
    function gezeigt() { zeichne(); k.merke(); weiterMachen(); }

    function weiterMachen() {
      if (!st || ['runde', 'tafel'].includes(st.phase)) return;
      if (st.phase === 'stich') { spaeter(stichWeg, k.lernt ? 2000 : 1500); return; }
      if (st.phase === 'eingepasst') { spaeter(() => { k.melde('Alle passen', 'Es wird neu gegeben.', 1.6); st.runde--; runde(); }, 900); return; }
      if (dran() || meinReiz() || meineWahl()) { zeichne(); k.weiterLernen(); return; }
      if (k.lernt && !k.gefragt) return;                      // im Tutorial erst weiter, wenn du auch dran kommst
      const p = st.phase === 'spiel' ? st.dran : st.phase === 'reizen' ? reizDran(st) : st.allein;
      st.spieler[p].denkt = true;
      zeichne();
      spaeter(() => {
        delete st.spieler[p].denkt;
        if (st.phase === 'reizen') {
          grenzen[p] ??= k.lernt ? null : reizGrenze(st, p, k.einst.stufe).bis;
          bieten(k.lernt ? st.gebote.shift() : reizZahl(st) <= grenzen[p]);
        } else if (st.phase === 'spiel') legeKarte(k.lernt ? st.drehbuch.shift() : denke(sichtVon(st, p), k.einst.stufe));
        else {
          nimmSkat(st);
          const vor = planeSpiel(st, p, k.einst.stufe);
          druecke(st, vor.weg);
          ansagen(vor.art);
        }
      }, st.phase === 'reizen' ? 850 : 950);
    }

    function bieten(ja) {
      const p = reizDran(st);
      reize(st, ja);
      hinweis = '';
      k.klinge(ja ? 'klopfen' : 'legen');
      if (st.phase === 'skat') k.melde(`${wer(st.allein)} ${st.allein ? 'spielt' : 'spielst'} allein`, `Gereizt bis ${st.gebot}.`, 1.7);
      else if (st.art === 'ramsch') k.melde('Ramsch!', 'Sammle möglichst wenig Augen.', 2);
      if (st.phase === 'skat' && st.allein === 0 && p === 0) { zeichne(); k.merke(); return; }
      gezeigt();
    }
    function ansagen(art, ouvert = false) {
      sageAn(st, art, ouvert);
      hinweis = '';
      wahl = [];
      k.klinge('gewinn');
      k.melde(`${st.allein ? `${wer(st.allein)} spielt ` : ''}${artName(art)}${st.ouvert ? ' offen' : ''}${st.hand ? ' Hand' : ''}${st.allein ? '' : '!'}`, art === 'null' ? `${st.allein ? wer(st.allein) : 'Du'} ${st.allein ? 'darf' : 'darfst'} keinen Stich bekommen.` : art === 'grand' ? 'Nur die Buben sind Trumpf.' : `${artName(art)} und alle Buben sind Trumpf.`, 2);
      zeichne();
      k.merke();
      spaeter(weiterMachen, 1100);
    }
    function legeKarte(id) {
      const p = st.dran;
      if (!st.stich.length) for (const s of st.spieler) s.tat = '';
      lege(st, id);
      hinweis = '';
      zeigtStich = false;
      delete st.spieler[p].denkt;
      k.klinge('legen');
      gezeigt();
    }
    function stichWeg() {
      raeume(st);
      const { wer: held, augen: a } = st.letzter;
      for (const s of st.spieler) s.tat = '';
      if (held) st.spieler[held].tat = `bekommt ${a} Augen`;
      k.klinge(st.phase === 'runde' ? (st.schluss.dazu[0] > 0 || (st.allein > 0 && !st.schluss.gewonnen) ? 'gewinn' : 'nein') : held === 0 ? 'ablage' : 'karte');
      zeichne();
      k.merke();
      if (st.phase === 'runde') k.weiterLernen(); else weiterMachen();
    }

    function warumNicht() {
      const { typ } = tafel(st.art), muss = typ[st.stich[0].k];
      return `Du musst <b>${muss === TRUMPF ? 'Trumpf' : ['Kreuz', 'Pik', 'Herz', 'Karo'][muss]}</b> legen, weil du noch ${muss === TRUMPF ? 'welchen' : 'welches'} hast.${wert(st.stich[0].k) === 11 && muss === TRUMPF ? ' Buben sind immer Trumpf.' : ''}`;
    }

    function mach(a) {
      if (!st || !k.darf(a)) return;
      if (a.art === 'weiter') { if (st.phase === 'runde') { if (st.runde >= st.regeln.spiele) schluss(); else runde(); } return; }
      if (meinReiz()) {
        if (a.art !== 'ja' && a.art !== 'passen') return;
        const fertig = st.reiz.wer !== 'hoert';
        k.getan(a, !fertig);
        bieten(a.art === 'ja');
        return;
      }
      if (st.allein === 0 && st.phase === 'skat') {
        if (a.art === 'nimm') { nimmSkat(st); k.klinge('karte'); } else if (a.art === 'hand') { spieleHand(st); k.klinge('klick'); } else return;
      } else if (st.allein === 0 && st.phase === 'druecken') {
        if (a.art !== 'druecken' || a.karten?.length !== 2) return;
        druecke(st, a.karten);
        wahl = [];
        k.klinge('ablage');
      } else if (st.allein === 0 && st.phase === 'ansage') {
        if (!(a.art in AKTION)) return;
        ansagen(AKTION[a.art], a.art === 'ouvert');
        k.getan(a);
        return;
      } else {
        if (a.art !== 'leg' || !dran()) return;
        if (!erlaubt(st, st.spieler[0].h).includes(a.karte)) {
          k.klinge('nein');
          k.tisch.wackle([a.karte]);
          hinweis = warumNicht();
          zeichne();
          return;
        }
        // Die letzten vier Karten des Übungsspiels gehören zu einem einzigen Schritt
        if (st.nr < 6 || st.spieler[0].h.length === 1) k.getan(a, true);
        legeKarte(a.karte);
        return;
      }
      hinweis = '';
      zeichne();
      k.merke();
      k.getan(a);
    }

    function runde() {
      teileAus(st);
      hinweis = '';
      wahl = [];
      grenzen = [];
      plan = null;
      zeigtStich = false;
      k.tisch.leer();
      k.klinge('mischen');
      zeichne({ austeilen: true });
      k.merke();
      weiterMachen();
    }
    function schluss() {
      const p = st.spieler.map((s) => s.punkte), platz = 1 + p.filter((x) => x > p[0]).length, sieg = platz === 1, runden = st.runde;
      k.vergiss();
      st = null;
      k.klinge(sieg ? 'sieg' : 'verloren');
      k.ende({
        sieg, titel: sieg ? 'Du hast gewonnen!' : `Platz ${platz} von 3`, sterne: sieg ? k.einst.stufe : 0,
        text: p.map((x, i) => [x, wer(i)]).sort((x, y) => y[0] - x[0]).map(([x, n]) => `${n}: ${minus(x)}`).join(' · '),
        zahlen: [[minus(p[0]), 'Punkte'], [runden, 'Spiele']],
      });
    }

    // ---------- Tipps ----------
    const rechnung = (karten, art) => {
      if (art === 'null') return 'Null zählt immer 23';
      const n = spitzen(karten, art), zahl = Math.abs(n);
      return `${n > 0 ? 'mit' : 'ohne'} ${zahl}, Spiel ${zahl + 1}, mal ${GRUND[art]} = ${(zahl + 1) * GRUND[art]}`;
    };
    function tippText() {
      const h = st.spieler[0].h;
      if (meinReiz()) {
        const g = (grenzen[0] ??= reizGrenze(st, 0, 2)), zahl = reizZahl(st);
        if (!g.bis) return '<b>Passen.</b> Dein Blatt ist zu schwach, um allein zu spielen. Dafür brauchst du viele Trümpfe oder Asse.';
        const womit = `${artName(g.art)}: ${rechnung(h, g.art)}.`;
        return zahl <= g.bis ? `<b>${st.reiz.wer === 'hoert' ? 'Sag Ja' : `Sag ${zahl}`}.</b> Du kannst bis ${g.bis} gehen. ${womit}` : `<b>Passen.</b> Mehr als ${g.bis} ist dein Blatt nicht wert. ${womit}`;
      }
      if (st.phase === 'skat') return '<b>Nimm den Skat auf.</b> Zwei Karten mehr machen dein Blatt fast immer besser. „Hand“ zählt mehr, ist aber etwas für sehr starke Blätter.';
      if (st.phase === 'druecken') {
        plan ??= planeSpiel(st, 0, 2);
        k.tisch.leuchte(plan.weg);
        const [a, c] = plan.weg.map(kartenName);
        return { text: `<b>Drück ${a} und ${c}</b> und spiel danach ${artName(plan.art)}. ${plan.art === 'null' ? 'Hohe Karten sind bei Null gefährlich.' : 'So behältst du Trümpfe und starke Karten.'}`, karten: plan.weg };
      }
      if (st.phase === 'ansage') {
        const alle = zwoelf(), wieGeplant = plan && plan.weg.every((x) => st.skat.includes(x)), best = wieGeplant ? [plan.art] : Object.values(AKTION).slice(0, 6).map((art) => [art, spielwert(alle, art, st.hand), bewerte(h, art)]).filter(([, w], _, l) => w >= st.gebot || !l.some(([, x]) => x >= st.gebot)).sort((x, y) => y[2] - x[2])[0];
        return `<b>${artName(best[0])}.</b> ${best[0] === 'null' ? 'Du hast viele kleine Karten.' : `Damit hast du die meisten Trümpfe und Asse (${rechnung(alle, best[0])}).`}`;
      }
      const s = sichtVon(st, 0), id = denke(s, 3), vorn = st.stich.length ? fuehrt(st) : null, freund = vorn && st.allein > 0 && vorn.p !== st.allein;
      const sticht = !vorn || fuehrt({ ...st, stich: [...st.stich, { p: 0, k: id }] }).k === id, liegt = summeAugen(st.stich.map((x) => x.k)), trumpf = tafel(st.art).typ[id] === TRUMPF;
      const warum = st.art === 'null' ? (st.allein === 0 ? 'damit bleibst du am ehesten ohne Stich' : 'so bekommt der Alleinspieler vielleicht einen Stich')
        : st.art === 'ramsch' ? 'damit sammelst du wahrscheinlich wenig Augen'
          : !vorn ? (trumpf && st.allein === 0 ? 'zieh den anderen die Trümpfe' : 'damit fängst du gut an') : sticht ? (liegt >= 10 ? `im Stich liegen schon ${liegt} Augen` : 'damit liegst du vorn')
            : freund ? (augen(id) >= 10 ? 'der Stich gehört wohl deinem Partner, gib ihm Augen' : 'der Stich gehört wohl deinem Partner') : 'der Stich lohnt sich nicht, gib wenig her';
      return { text: `<b>${kartenName(id)}</b>, ${warum}.`, karten: [id] };
    }
    /** Grobe Güte eines Blatts für die Ansage: Trümpfe und Asse, bei Null kleine Karten */
    function bewerte(h, art) {
      const { typ, rang } = tafel(art);
      if (art === 'null') return 9 - h.filter((x) => rang[x] >= 10).length * 3;
      return h.reduce((n, x) => n + (typ[x] === TRUMPF ? (rang[x] >= 20 ? 1.6 : 1) : 0) + (wert(x) === 1 ? 1.2 : 0), 0) + (art === 'grand' ? 0.5 + h.filter((x) => wert(x) === 1).length * 0.6 : 0);
    }

    const eigen = (id) => st.spieler[0]?.h.includes(id);
    const waehle = (id) => {
      if (k.lernt && ![K('pik', 10), K('karo', 8)].includes(id)) { k.klinge('nein'); k.tisch.wackle([id]); return; }
      wahl = wahl.includes(id) ? wahl.filter((x) => x !== id) : [...wahl.slice(-1), id];
      hinweis = '';
      k.klinge('karte');
      zeichne();
    };
    return {
      neu() { clearTimeout(uhr); uhr = 0; st = neuePartie(k.einst.regeln); runde(); },
      lade(daten) {
        clearTimeout(uhr);
        uhr = 0;
        k.tisch.leer();
        st = JSON.parse(JSON.stringify(daten.st));
        for (const s of st.spieler) delete s.denkt;
        hinweis = '';
        wahl = [];
        grenzen = [];
        plan = null;
        zeigtStich = false;
        zeichne({ sofort: true });
        if (!k.lernt) weiterMachen();
      },
      merke: () => (st ? { st } : null),
      kurz: ({ st: s }) => `Spiel ${s.runde} von ${s.regeln.spiele}, ${minus(s.spieler[0].punkte)} Punkte`,
      groesse() {
        if (!st) return;
        zeichne({ sofort: true });
        if (!uhr && !(k.lernt && (dran() || meinReiz() || meineWahl()))) weiterMachen();
      },
      beende() { clearTimeout(uhr); uhr = 0; },
      tipp() {
        if (!(dran() || meinReiz() || meineWahl())) return;
        zeigtStich = false;
        const t = tippText();
        hinweis = t.text ?? t;
        k.klinge('klick');
        zeichne();
        if (t.karten) k.tisch.leuchte(t.karten);
      },
      knopf(id) {
        if (!st) return;
        if (id === 'zettel') k.uebersicht();
        else if (id === 'letzter') { if (dran() && st.letzter) { zeigtStich = !zeigtStich; k.klinge('karte'); zeichne(); } } else mach(id === 'druecken' ? { art: id, karten: wahl } : { art: id });
      },
      tippe(id) {
        if (id === null || !st || !eigen(id)) return;
        if (st.phase === 'druecken' && st.allein === 0) waehle(id);
        else if (dran()) mach({ art: 'leg', karte: id });
      },
      greife: (id) => (st && dran() && eigen(id) ? [id] : null),
      lege(ids, p) {
        if (dran() && eigen(ids[0]) && p.y < lage.yHand - lage.w * 0.1) mach({ art: 'leg', karte: ids[0] });
      },
    };
  },
};
