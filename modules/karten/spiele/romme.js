// ============================================================
//  ROMMÉ gegen Computer – Tisch, Ablauf und Tutorial
//  Regeln und Denken stehen in romme-regeln.js, dort sind auch die Aktionen erklärt.
//  Bedienung: Karten antippen (auswählen), dann „Auslegen“ oder „Ablegen“. Zum Anlegen eine Karte
//  auswählen und auf die Auslage tippen. Ziehen mit dem Finger geht auch.
// ============================================================

import { karte, kartenName, farbe, wert } from '../deck.js';
import { GEGNER } from '../gegner.js';
import { HOEHE } from '../tisch.js';
import { HAUSREGELN, UEBLICH, neuePartie, teileAus, machAktion, darfAblage, sichtVon, denke, vorbei, deute, anlegen, teileAuf, zaehlt, istJoker, gesicht } from './romme-regeln.js';

const name = (k) => kartenName(gesicht(k));
const FARBPLATZ = [0, 2, 1, 3];              // Kreuz, Herz, Pik, Karo: Schwarz und Rot im Wechsel
const NACH = {
  farbe: (k) => (istJoker(k) ? 999 : FARBPLATZ[farbe(k)] * 20 + wert(k)),
  zahl: (k) => (istJoker(k) ? 999 : (wert(k) === 1 ? 14 : wert(k)) * 10 + FARBPLATZ[farbe(k)]),
};
const sortiert = (h, art = 'farbe') => [...h].sort((a, b) => NACH[art](a) - NACH[art](b) || a - b);

// ============================================================
//  TUTORIAL (feste Karten, feste Züge der anderen)
// ============================================================
const K = (f, w) => karte(['kreuz', 'pik', 'herz', 'karo'].indexOf(f), w);
const NEUNEN = [K('pik', 9), K('herz', 9), K('karo', 9)], FUENFEN = [K('kreuz', 5), K('herz', 5), K('karo', 5)];
const uebung = (() => {
  const ich = [K('herz', 11), K('herz', 12), K('herz', 13), K('pik', 4), K('pik', 5), K('kreuz', 7), K('karo', 7), 104, K('kreuz', 9), K('karo', 2), K('kreuz', 3), K('pik', 10), K('pik', 1)];
  const haende = [ich, [...NEUNEN, ...FUENFEN, K('kreuz', 12)], [K('karo', 13)], [K('pik', 7)]];
  // Oben auf dem Stapel (hinten) liegen: ich, Leo, Tara, Gina und dann noch einmal Leo, Tara, Gina
  const oben = [K('kreuz', 2), K('karo', 6), K('herz', 3), K('kreuz', 10), K('karo', 11), K('kreuz', 6), K('pik', 6)], ablage = [K('herz', 8)];
  const weg = new Set([...haende.flat(), ...oben, ...ablage]);
  const rest = Array.from({ length: 110 }, (_, i) => i).filter((k) => !weg.has(k));
  for (const h of haende) while (h.length < 13) h.push(rest.splice((h.length * 17) % rest.length, 1)[0]);
  const zieh = [{ art: 'stapel' }], ab = (karte) => [{ art: 'ab', karte }];
  return {
    regeln: UEBLICH, anzahl: 4, start: 1, runde: 1, dran: 0, phase: 'ziehen', schluss: null, genommen: null, summe: 0, handOffen: false, gezogen: [], gesehen: [[], [], [], []], zug: 0,
    spieler: haende.map((h) => ({ h, punkte: 0, raus: false, tat: '' })), tisch: [], ablage, stapel: [...rest, ...oben],
    drehbuch: [
      zieh, [{ art: 'lege', karten: NEUNEN }, { art: 'lege', karten: FUENFEN }, ...ab(K('kreuz', 12))], zieh, ab(K('karo', 13)), zieh, ab(K('pik', 7)),
      zieh, ab(K('herz', 3)), zieh, ab(K('karo', 6)), zieh, ab(K('kreuz', 2)),
    ],
  };
})();
const gleich = (a = [], b) => a.length === b.length && a.every((k) => b.includes(k));

export default {
  id: 'romme', name: 'Rommé', kurz: 'Lege Reihen und Drillinge aus', symbol: [K('herz', 11), K('herz', 12), K('herz', 13)],
  stufen: [[1, 'Leicht', 'spielen einfach'], [2, 'Mittel', 'spielen überlegt'], [3, 'Schwer', 'übersehen nichts']],
  stufenText: {
    1: 'Die anderen übersehen oft etwas und werfen auch mal gute Karten weg. Die Lampe hilft dir.',
    2: 'Die anderen spielen ordentlich, machen aber ab und zu Fehler. Die Lampe hilft dir.',
    3: 'Die anderen übersehen nichts und merken sich, was offen lag. Ohne Lampe.',
  },
  hausregeln: HAUSREGELN,
  regeln: (r) => [
    `<b>Ziel:</b> Werde als Erster alle Karten los. ${r.anzahl === 2 ? 'Du spielst gegen Leo.' : 'Du spielst gegen Leo, Tara und Gina.'} Jeder bekommt 13 Karten. Im Spiel sind zwei Kartendecks und ${r.joker} Joker.`,
    `<b>Dein Zug:</b> Zieh eine Karte vom Stapel oder nimm die oberste von der Ablage. Dann darfst du auslegen. Zum Schluss legst du eine Karte ab.${r.ablage === 'raus' ? ' Von der Ablage nehmen darfst du erst, wenn du schon ausgelegt hast.' : ''} Eine Karte von der Ablage darfst du nicht im selben Zug wieder ablegen.`,
    '<b>Auslegen:</b> Entweder drei oder vier gleiche in verschiedenen Farben, zum Beispiel drei Siebenen. Oder eine Reihe aus mindestens drei Karten derselben Farbe, zum Beispiel Herz 4, 5, 6.',
    '<b>Das Ass</b> steht in einer Reihe ganz unten (Ass, 2, 3) oder ganz oben (Dame, König, Ass), aber nie in der Mitte.',
    '<b>Joker</b> ersetzen jede Karte. Es müssen aber immer mehr echte Karten als Joker dabei sein.',
    r.erst ? `<b>Erstes Auslegen:</b> Deine Karten müssen zusammen mindestens ${r.erst} Punkte zählen. Du darfst dafür mehrere Sachen auf einmal auslegen. Ein Joker zählt so viel wie die Karte, die er ersetzt.` : '<b>Erstes Auslegen:</b> Du darfst sofort auslegen, egal wie viel deine Karten zählen.',
    '<b>Anlegen:</b> Hast du schon ausgelegt, darfst du passende Karten an alles legen, was auf dem Tisch liegt. Auch an die Karten der anderen.',
    r.tausch ? '<b>Joker tauschen:</b> Hast du die echte Karte, die ein Joker ersetzt, darfst du sie dort hinlegen und den Joker behalten. Bei drei gleichen geht das erst, wenn vier Karten liegen.' : '<b>Joker</b> bleiben liegen. Tauschen ist nicht erlaubt.',
    '<b>Kartenwerte:</b> Zahlen zählen, was draufsteht. Bube, Dame und König zählen 10, ein Ass 11, als Eins vor der Zwei nur 1.',
    `<b>Ende der Runde:</b> Wer keine Karten mehr hat, bekommt 0 Punkte. Bei den anderen zählen die Karten auf der Hand als Minuspunkte, ein Joker 20. ${r.hand ? 'Wer alles in einem einzigen Zug loswird, hat „Rommé auf der Hand“: Dann zählen die Punkte der anderen doppelt.' : ''}`,
    `<b>Gewonnen</b> hat, wer nach ${r.runden === 1 ? 'einer Runde' : `${r.runden} Runden`} die wenigsten Punkte hat.`,
    '<b>Faire Gegner:</b> Die Computer sehen nur ihre eigenen Karten und was offen liegt. Bessere Karten bekommen sie nie.',
  ],
  tutorial: [
    { lade: uebung, text: 'Willkommen bei Rommé! Du willst als Erster alle Karten loswerden. Dafür legst du Karten aus, die zusammenpassen.', zeige: [] },
    { text: 'Jeder Zug beginnt mit Ziehen. Tippe auf den Stapel oder auf „Karte ziehen“.', zeige: [K('pik', 6)], erlaubt: (a) => a.art === 'stapel' },
    { text: 'Herz Bube, Dame und König sind eine Reihe in derselben Farbe. Tippe die drei Karten an und dann auf „Auslegen“.', zeige: [K('herz', 11), K('herz', 12), K('herz', 13)], erlaubt: (a) => a.art === 'auslegen' && gleich(a.karten, [K('herz', 11), K('herz', 12), K('herz', 13)]) },
    { text: 'Das sind 30 Punkte. Beim ersten Auslegen brauchst du 40. Zum Glück hast du auch Pik 4, 5 und 6. Lege sie genauso aus.', zeige: [K('pik', 4), K('pik', 5), K('pik', 6)], erlaubt: (a) => a.art === 'auslegen' && gleich(a.karten, [K('pik', 4), K('pik', 5), K('pik', 6)]) },
    { text: 'Super, 45 Punkte! Am Ende deines Zuges legst du immer eine Karte ab. Nimm die Kreuz 3 und tippe auf „Ablegen“.', zeige: [K('kreuz', 3)], erlaubt: (a) => a.art === 'ab' && a.karte === K('kreuz', 3) },
    { text: 'Gina hat eine 7 abgelegt, und du hast schon zwei Siebenen! Tippe auf „Von der Ablage“.', zeige: [K('pik', 7)], erlaubt: (a) => a.art === 'ablage' },
    { text: 'Drei gleiche in verschiedenen Farben darfst du auch auslegen. Wähle die drei Siebenen und tippe auf „Auslegen“.', zeige: [K('kreuz', 7), K('karo', 7), K('pik', 7)], erlaubt: (a) => a.art === 'auslegen' && gleich(a.karten, [K('kreuz', 7), K('karo', 7), K('pik', 7)]) },
    { text: 'Du darfst auch bei anderen anlegen. Leo hat drei Neunen auf dem Tisch. Tippe deine Kreuz 9 an und dann auf Leos Neunen.', zeige: [K('kreuz', 9), ...NEUNEN], erlaubt: (a) => a.art === 'auslegen' && gleich(a.karten, [K('kreuz', 9)]) },
    { text: 'Jetzt noch ablegen. Das Pik Ass wäre am Ende teuer, es zählt 11 Minuspunkte. Leg es ab. Den Joker behältst du, er ersetzt jede Karte.', zeige: [K('pik', 1)], erlaubt: (a) => a.art === 'ab' && a.karte === K('pik', 1) },
    { text: 'So geht es weiter, bis jemand keine Karten mehr hat. Wer am Ende die wenigsten Punkte hat, gewinnt. Alles Weitere findest du unter Regeln. Viel Spaß!' },
  ],

  erstelle(k) {
    let st = null, uhr = 0, hinweis = '', lage = null, wahl = [], davor = [], warte = null;
    const dran = () => st.phase !== 'runde' && st.dran === 0;
    const wer = (i) => (i === 0 ? 'Du' : GEGNER[i - 1].name);

    // ---------- Anzeige ----------
    /** Auslagen in Zeilen verteilen, so groß wie möglich */
    function verteile(platzB, platzH, gross) {
      const FOLGE = 0.4, LUECKE = 16;
      for (let g = Math.floor(gross); ; g -= 2) {
        const orte = [];
        let x = 0, y = 0;
        for (const m of st.tisch) {
          const breite = g * (1 + (m.karten.length - 1) * FOLGE);
          if (x && x + breite > platzB) { x = 0; y += g * HOEHE + 10; }
          orte.push({ x, y, breite });
          x += breite + LUECKE;
        }
        if (y + g * HOEHE <= platzH || g < 26) return { g, folge: g * FOLGE, orte };
      }
    }

    function zeichne(mehr = {}) {
      const { clientWidth: b, clientHeight: hoehe } = k.tisch.el, h = hoehe - 78, liste = [], eng = b < 1000, auf = st.phase === 'runde';
      const w = Math.floor(Math.min(b / 8.4, h / 5.2, 118)), rand = Math.min(b * 0.02, 18);
      const yHand = h - w * HOEHE - 4, yOben = 60, yInfo = yHand - 42;
      // Quer: Stapel rechts neben den Auslagen. Hoch: Stapel unter den Auslagen.
      const breitStapel = w * 2 + 16, xStapel = eng ? b / 2 - w - 8 : b - rand - breitStapel;
      const yStapel = eng ? yInfo - 56 - w * HOEHE : yOben + (yInfo - 50 - yOben) / 2 - w * HOEHE / 2;
      const { g, folge, orte } = verteile(eng ? b - 2 * rand : xStapel - rand - 24, (eng ? yStapel - 34 : yInfo - 50) - yOben, w * 0.8);
      lage = { w, yHand, xStapel, yStapel, g, orte: orte.map((o) => ({ ...o, x: o.x + rand, y: o.y + yOben })) };
      const hin = (id, offen, x, y, breite, z, griff, extra = {}) => liste.push({ id, karte: gesicht(id), offen, x, y, w: breite, z, griff, vonX: xStapel, vonY: yStapel, ...extra });

      st.stapel.slice(-4).forEach((id, i, a) => hin(id, false, xStapel - (a.length - 1 - i) * 2, yStapel + (a.length - 1 - i) * 2, w, i, i === a.length - 1 && dran() && st.phase === 'ziehen'));
      st.ablage.slice(-5).forEach((id, i, a) => hin(id, true, xStapel + w + 16 + (i % 3) * 2, yStapel + (i % 2) * 3, w, 10 + i, i === a.length - 1 && dran()));
      st.tisch.forEach((m, nr) => m.karten.forEach((id, i) => hin(id, true, lage.orte[nr].x + i * folge, lage.orte[nr].y, g, 30 + i, dran() && st.phase === 'legen' && wahl.length > 0)));

      const meine = sortiert(st.spieler[0].h, st.sortiert), neu = dran() && st.phase === 'legen' ? st.gezogen : [];
      const abstand = Math.min(w * 1.04, (b - 2 * rand - w) / Math.max(1, meine.length - 1)), x0 = b / 2 - (w + abstand * (meine.length - 1)) / 2;
      meine.forEach((id, i) => hin(id, true, x0 + i * abstand, yHand - (wahl.includes(id) ? 16 : 0), w, 100 + i, dran() && st.phase === 'legen', { ruhig: true, verzug: mehr.austeilen ? i * 0.07 : 0 }));

      k.tisch.zeige(liste, [{ id: 'ablage', x: xStapel + w + 16, y: yStapel, w, tipp: dran() && !st.ablage.length }], mehr);
      if (!k.lernt) k.tisch.leuchte(neu);

      let extra = '', x = rand;
      st.spieler.forEach((s, p) => {
        if (!p) return;
        const G = GEGNER[p - 1], dortDran = !auf && st.dran === p, text = dortDran && s.denkt ? 'überlegt …' : s.tat || (s.raus ? 'hat ausgelegt' : 'noch nichts ausgelegt');
        extra += `<div class="mitspieler${dortDran ? ' dran' : ''}" style="left:${x}px;top:2px"><span class="avatar" style="--farbe:${G.farbe}">${G.symbol}</span><span><b>${G.name}</b> <span class="stand">${s.h.length} ${s.h.length === 1 ? 'Karte' : 'Karten'}</span><small>${text}</small></span></div>`;
        x += Math.min(250, (b - 2 * rand) / 3);
      });
      extra += `<div class="summe" style="left:${xStapel + w / 2}px;top:${yStapel - 14}px;font-size:13px">${st.stapel.length}</div>`;
      const ich = st.spieler[0], m = wahl.length > 2 ? deute(wahl) : null;
      const info = st.phase === 'ziehen' && dran() ? 'zieh eine Karte' : !ich.raus && st.summe ? `${st.summe} von ${st.regeln.erst} Punkten` : m ? `${wahl.length} gewählt, zählt ${zaehlt(m)}` : wahl.length ? `${wahl.length} gewählt` : !ich.raus && st.regeln.erst ? `Erstes Auslegen: ${st.regeln.erst} Punkte` : `${meine.length} ${meine.length === 1 ? 'Karte' : 'Karten'}`;
      extra += `<div class="blatt-info${dran() ? ' dran' : ''}" style="left:${b / 2}px;top:${yInfo + 8}px;padding-left:12px"><b>${dran() ? 'Du bist dran' : 'Du'}</b><span>${info}</span></div>`;
      if (auf) extra += abrechnung(b, h); else if (hinweis) extra += `<div class="einsatz rat" style="left:${b / 2}px;top:${yInfo - 44}px">${hinweis}</div>`;
      k.auflage(extra);
      k.werte([['Punkte', ich.punkte], ['Runde', `${st.runde}/${st.regeln.runden}`]]);
      k.tippMoeglich(dran() && !k.lernt && k.einst.stufe < 3);
      k.zurueckMoeglich(dran() && davor.length > 0);
      const ordnen = { id: 'ordnen', text: st.sortiert === 'zahl' ? 'Nach Farbe ordnen' : 'Nach Zahl ordnen' };
      if (auf) k.knoepfe(k.lernt ? [] : [{ id: 'weiter', text: vorbei(st) ? 'Zum Ergebnis' : 'Nächste Runde', haupt: true }]);
      else if (st.phase === 'ziehen') k.knoepfe([ordnen, { id: 'ablage', text: 'Von der Ablage', aus: !dran() || !darfAblage(st, 0) }, { id: 'stapel', text: 'Karte ziehen', haupt: true, aus: !dran() }]);
      else k.knoepfe([ordnen, { id: 'auslegen', text: wahl.length && wahl.length < 3 ? 'Anlegen' : 'Auslegen', aus: !dran() || !wahl.length }, { id: 'ab', text: 'Ablegen', haupt: wahl.length === 1, aus: !dran() || wahl.length !== 1 }]);
    }

    function abrechnung(b, h) {
      const { wer: w, dazu, doppelt } = st.schluss;
      const zeilen = st.spieler.map((s, i) => `<span>${wer(i)}</span><span>${dazu[i] ? `+${dazu[i]}` : 0}</span><span><b>${s.punkte}</b></span>`).join('');
      return `<div class="einsatz rat breit" style="left:${b / 2}px;top:${h * 0.44}px"><b>${w < 0 ? 'Niemand ist fertig geworden' : `${wer(w)} ${w ? 'ist' : 'bist'} alle Karten los`}</b>${doppelt ? '<br>Rommé auf der Hand, alles zählt doppelt!' : ''}<div class="abrechnung dreispaltig"><span></span><span>Runde</span><span>Insgesamt</span>${zeilen}</div></div>`;
    }

    // ---------- Ablauf ----------
    /** Eine Aktion ausführen. Gibt den Grund zurück, wenn es nicht geht. */
    function tu(a) {
      const p = st.dran, joker = st.spieler[p].h.filter(istJoker).length;
      const grund = machAktion(st, a);
      if (grund) return grund;
      hinweis = '';
      wahl = [];
      k.klinge({ stapel: 'karte', ablage: 'karte', lege: 'ablage', an: 'ablage', ab: 'legen' }[a.art]);
      if (a.art === 'an' && st.spieler[p].h.filter(istJoker).length > joker) k.melde('Joker getauscht!', p ? `${wer(p)} hat ihn jetzt.` : 'Er gehört jetzt dir.', 1.6);
      if (a.art === 'ab') { davor = []; if (p) st.spieler[p].tat = `legt ${name(a.karte)} ab`; }
      if (st.phase === 'runde') { davor = []; k.klinge(st.schluss.wer === 0 ? 'gewinn' : 'nein'); }
      return null;
    }

    function weiterMachen() {
      clearTimeout(uhr);
      uhr = 0;
      if (!st || st.phase === 'runde') { if (st && k.lernt) k.weiterLernen(); return; }
      if (st.dran === 0) { zeichne(); if (k.lernt) k.weiterLernen(); return; }
      const p = st.dran;
      st.spieler[p].denkt = true;
      if (st.phase === 'ziehen') st.spieler[p].tat = '';
      zeichne();
      uhr = setTimeout(() => {
        uhr = 0;
        if (!k.laeuft()) return;                     // Pause: geht in groesse() weiter
        if (!warte?.length) warte = k.lernt ? st.drehbuch.shift() : denke(sichtVon(st, p), k.einst.stufe);
        const grund = tu(warte.shift());
        // Kann nicht vorkommen, aber dann soll das Spiel weitergehen statt zu hängen
        if (grund) { console.warn('Rommé:', grund); warte = null; tu(st.phase === 'ziehen' ? { art: 'stapel' } : { art: 'ab', karte: st.spieler[p].h[0] }); }
        delete st.spieler[p].denkt;
        if (st.dran !== p || st.phase === 'runde') warte = null;
        zeichne();
        // Nur fertige Schritte sichern, damit nach einer Pause neu überlegt werden kann
        if (!warte?.length) k.merke();
        weiterMachen();
      }, k.lernt ? 1000 : st.phase === 'ziehen' ? 850 : 800);
    }

    function nein(grund) {
      k.klinge('nein');
      if (wahl.length) k.tisch.wackle(wahl);
      hinweis = grund;
      zeichne();
    }
    const kopie = () => JSON.stringify(st);

    function mach(a) {
      if (!st || !k.darf(a)) return;
      if (a.art === 'weiter') { if (st.phase === 'runde') { if (vorbei(st)) schluss(); else runde(); } return; }
      if (!dran()) return;
      const lernt = k.lernt, vorher = kopie();
      let teile = [a];
      if (a.art === 'auslegen') {
        teile = zuAktionen(a.karten, a.ziel);
        if (typeof teile === 'string') { nein(teile); return; }
      }
      for (const t of teile) {
        const grund = tu(t);
        if (grund) { st = JSON.parse(vorher); wahl = a.karten ?? wahl; nein(grund); return; }
        if (st.phase === 'runde') break;
      }
      // Vom Stapel gezogen bleibt gezogen, alles andere darf man bis zum Ablegen zurücknehmen
      if (st.phase !== 'runde' && ['auslegen', 'ablage'].includes(a.art)) davor.push(vorher);
      zeichne();
      k.merke();
      if (lernt) k.getan(a, st.dran !== 0);
      if (st.phase !== 'runde' && st.dran !== 0) weiterMachen();
    }

    /** Ausgewählte Karten in Aktionen übersetzen. ziel: Nummer der angetippten Auslage. Gibt sonst einen Satz zurück. */
    function zuAktionen(karten, ziel) {
      if (ziel === undefined) {
        if (deute(karten)) return [{ art: 'lege', karten }];
        const { gruppen, rest } = teileAuf(karten, 0);
        if (gruppen.length && !rest.length) return gruppen.map((g) => ({ art: 'lege', karten: g }));
      }
      // Anlegen: so lange probieren, bis alle Karten einen Platz haben
      const tisch = [...st.tisch], offen = [...karten], taten = [];
      for (let i = 0; i < offen.length;) {
        const nr = ziel === undefined ? tisch.findIndex((m) => anlegen(m, offen[i], st.regeln.tausch)) : anlegen(tisch[ziel], offen[i], st.regeln.tausch) ? ziel : -1;
        if (nr < 0) { i++; continue; }
        const [karte] = offen.splice(i, 1);
        tisch[nr] = anlegen(tisch[nr], karte, st.regeln.tausch).m;
        taten.push({ art: 'an', nr, karte });
        i = 0;
      }
      if (!offen.length) return taten;
      if (ziel !== undefined || karten.length < 3) {
        if (!st.spieler[0].raus && karten.length < 3) return st.regeln.erst ? `Anlegen darfst du erst, wenn du selbst ${st.regeln.erst} Punkte ausgelegt hast.` : 'Anlegen darfst du erst, wenn du selbst etwas ausgelegt hast.';
        return `${offen.map(name).join(', ')} passt ${ziel === undefined ? 'nirgends' : 'hier nicht'} an.`;
      }
      return 'Das passt nicht zusammen. Du brauchst drei oder vier gleiche in verschiedenen Farben oder mindestens drei in einer Reihe, alle in derselben Farbe.';
    }

    function runde() {
      teileAus(st);
      hinweis = '';
      wahl = [];
      davor = [];
      warte = null;
      k.tisch.leer();
      k.klinge('mischen');
      zeichne({ austeilen: true });
      k.merke();
      uhr = setTimeout(weiterMachen, 1500);
    }

    function schluss() {
      const punkte = st.spieler.map((s) => s.punkte), ich = punkte[0], beste = Math.min(...punkte), sieg = ich === beste, runden = st.runde;
      const text = punkte.map((n, i) => [n, i]).sort((a, c) => a[0] - c[0]).map(([n, i]) => `${wer(i)}: ${n}`).join(' · '), platz = 1 + punkte.filter((n) => n < ich).length;
      k.vergiss();
      st = null;
      k.klinge(sieg ? 'sieg' : 'verloren');
      k.ende({ sieg, titel: sieg ? 'Gewonnen!' : `Platz ${platz}`, text, sterne: sieg ? k.einst.stufe : 0, zahlen: [[ich, 'Punkte'], [runden, runden === 1 ? 'Runde' : 'Runden']] });
    }

    const eigen = (id) => st.spieler[0].h.includes(id);
    const auslageVon = (id) => st.tisch.findIndex((m) => m.karten.includes(id));
    return {
      neu() { clearTimeout(uhr); st = { ...neuePartie(k.einst.regeln), sortiert: 'farbe' }; runde(); },
      lade(daten) {
        clearTimeout(uhr);
        uhr = 0;
        k.tisch.leer();
        st = JSON.parse(JSON.stringify(daten.st));
        hinweis = '';
        wahl = [];
        davor = [...(daten.davor ?? [])];
        warte = null;
        zeichne({ sofort: true });
        if (!k.lernt) weiterMachen();
      },
      merke: () => (st ? { st, davor } : null),
      kurz: ({ st: s }) => `Runde ${s.runde} von ${s.regeln.runden}, ${s.spieler[0].punkte} Punkte`,
      groesse() {
        if (!st) return;
        zeichne({ sofort: true });
        if (!uhr && !k.lernt) weiterMachen();
      },
      beende() { clearTimeout(uhr); uhr = 0; },
      zurueck() {
        if (!dran() || !davor.length) return;
        st = { ...JSON.parse(davor.pop()), sortiert: st.sortiert };
        hinweis = '';
        wahl = [];
        k.klinge('karte');
        zeichne();
        k.merke();
      },
      tipp() {
        if (!dran()) return;
        const a = denke(sichtVon(st, 0), 3)[0], oben = st.ablage.at(-1);
        let zeige = [];
        if (a.art === 'stapel') hinweis = !darfAblage(st, 0) ? '<b>Vom Stapel ziehen:</b> Von der Ablage darfst du noch nicht nehmen.' : `<b>Vom Stapel ziehen:</b> ${name(oben)} hilft dir gerade nicht.`;
        else if (a.art === 'ablage') hinweis = `<b>Von der Ablage nehmen:</b> ${name(oben)} passt gut zu deinen Karten.`;
        else if (a.art === 'lege') { zeige = a.karten; hinweis = `<b>${sortiert(a.karten).map(name).join(', ')}</b> zusammen auslegen`; }
        else if (a.art === 'an') { zeige = [a.karte]; hinweis = `<b>${name(a.karte)}</b> an die leuchtenden Karten anlegen`; }
        else if (!st.spieler[0].raus && st.summe) hinweis = `Für ${st.regeln.erst} Punkte reicht es noch nicht. Nimm die Karten mit dem Pfeil oben wieder zurück.`;
        else { zeige = [a.karte]; hinweis = `<b>${name(a.karte)}</b> ablegen, die hilft dir am wenigsten`; }
        wahl = zeige;
        zeichne();
        k.tisch.leuchte(a.art === 'an' ? [...zeige, ...st.tisch[a.nr].karten] : zeige);
      },
      knopf(id) {
        if (!st) return;
        if (id === 'ordnen') { st.sortiert = st.sortiert === 'zahl' ? 'farbe' : 'zahl'; k.klinge('karte'); zeichne(); if (dran()) k.merke(); }
        else if (id === 'auslegen') mach({ art: 'auslegen', karten: [...wahl] });
        else if (id === 'ab') { if (wahl.length === 1) mach({ art: 'ab', karte: wahl[0] }); } else mach({ art: id });
      },
      tippe(id, feld) {
        if (!st || !dran()) return;
        if (id === null) { if (feld === 'ablage' && wahl.length === 1) mach({ art: 'ab', karte: wahl[0] }); return; }
        if (st.phase === 'ziehen') {
          if (st.stapel.at(-1) === id) mach({ art: 'stapel' }); else if (st.ablage.includes(id)) mach({ art: 'ablage' }); else if (eigen(id)) nein('Zieh zuerst eine Karte.');
          return;
        }
        if (eigen(id)) {
          wahl = wahl.includes(id) ? wahl.filter((x) => x !== id) : [...wahl, id];
          hinweis = '';
          k.klinge('legen');
          zeichne();
        } else if (st.ablage.includes(id)) { if (wahl.length === 1) mach({ art: 'ab', karte: wahl[0] }); } else if (wahl.length && auslageVon(id) >= 0) mach({ art: 'auslegen', karten: [...wahl], ziel: auslageVon(id) });
      },
      greife(id) {
        if (!dran() || st.phase !== 'legen' || !eigen(id)) return null;
        return wahl.includes(id) ? [id, ...wahl.filter((x) => x !== id)] : [id];
      },
      lege(ids, p) {
        if (!dran() || st.phase !== 'legen' || !eigen(ids[0])) return;
        const { w, g, xStapel, yStapel, yHand, orte } = lage;
        if (p.y > yHand - w * 0.1) return;
        if (Math.abs(p.x - (xStapel + w * 1.5 + 16)) < w * 0.8 && Math.abs(p.y - (yStapel + w * 0.7)) < w) {
          if (ids.length === 1) mach({ art: 'ab', karte: ids[0] }); else nein('Ablegen darfst du nur eine Karte.');
          return;
        }
        const ziel = orte.findIndex((o) => p.x > o.x - 10 && p.x < o.x + o.breite + 10 && p.y > o.y - 10 && p.y < o.y + g * HOEHE + 10);
        mach({ art: 'auslegen', karten: ids, ...(ziel >= 0 && !deute(ids) ? { ziel } : {}) });
      },
    };
  },
};
