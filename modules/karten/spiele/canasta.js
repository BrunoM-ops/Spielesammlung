// ============================================================
//  CANASTA gegen Computer – Tisch, Ablauf und Tutorial
//  Regeln und Denken stehen in canasta-regeln.js, dort sind auch die Aktionen erklärt.
//  Bedienung: Karten antippen (auswählen), dann „Auslegen“ oder „Ablegen“. Ziehen mit dem Finger geht auch.
// ============================================================

import { karte, kartenName } from '../deck.js';
import { GEGNER } from '../gegner.js';
import { HOEHE } from '../tisch.js';
import {
  HAUSREGELN, UEBLICH, neuePartie, teileAus, machAktion, paketPlan, sichtVon, denke, vorbei,
  teamVon, zieht, braucht, canastas, erstmeldung, summe, rang, gesicht, wild, rein, schwarze3,
} from './canasta-regeln.js';

const name = (k) => kartenName(gesicht(k));
const MEHRZAHL = { 1: 'Asse', 3: 'schwarze Dreien', 4: 'Vieren', 5: 'Fünfen', 6: 'Sechsen', 7: 'Siebenen', 8: 'Achten', 9: 'Neunen', 10: 'Zehnen', 11: 'Buben', 12: 'Damen', 13: 'Könige' };
const punkte = (n) => n.toLocaleString('de-DE').replace('-', '−');
// Reihenfolge auf der Hand: Joker, 2, dann Ass, König … 4, 3
const platz = (k) => { const r = rang(k); return r === 0 ? 0 : r === 2 ? 1 : r === 1 ? 2 : 16 - r; };
const sortiert = (h) => [...h].sort((a, b) => platz(a) - platz(b) || a % 52 - b % 52 || a - b);

// ============================================================
//  TUTORIAL (feste Karten, feste Züge der anderen)
// ============================================================
const K = (f, w, zweite = false) => karte(['kreuz', 'pik', 'herz', 'karo'].indexOf(f), w) + (zweite ? 52 : 0);
const uebung = (() => {
  const hand = (...h) => ({ h, tat: '', gemeldet: false });
  const st = {
    regeln: UEBLICH, anzahl: 4, start: 1, runde: 1, dran: 0, phase: 'ziehen', schluss: null, gefroren: false, weg: [[], [], [], []], gesehen: [[], [], [], []],
    spieler: [
      hand(K('kreuz', 13), K('herz', 13), K('karo', 13), 104, K('pik', 9), K('herz', 9), K('kreuz', 5), K('pik', 3)),
      hand(K('kreuz', 8), K('pik', 6), K('karo', 4), K('herz', 12), K('kreuz', 11), K('pik', 7)),
      hand(K('pik', 13), K('karo', 13, true), K('kreuz', 10), K('karo', 7), K('herz', 6), K('herz', 4)),
      hand(K('karo', 9), K('karo', 8), K('pik', 12), K('kreuz', 6), K('herz', 5), K('karo', 11)),
    ],
    teams: [{ punkte: 0, reihen: {}, rote: [K('herz', 3)], raus: false, summe: 0 }, { punkte: 0, reihen: {}, rote: [], raus: false, summe: 0 }],
    ablage: [K('kreuz', 4)], stapel: [],
    drehbuch: [
      [{ art: 'stapel' }], [{ art: 'ab', karte: K('kreuz', 8) }],
      [{ art: 'stapel' }], [{ art: 'lege', rang: 13, karten: [K('pik', 13), K('karo', 13, true)] }, { art: 'ab', karte: K('kreuz', 10) }],
      [{ art: 'stapel' }], [{ art: 'ab', karte: K('karo', 9) }],
      [{ art: 'stapel' }], [{ art: 'ab', karte: K('pik', 7) }], [{ art: 'stapel' }], [{ art: 'ab', karte: K('herz', 6) }], [{ art: 'stapel' }], [{ art: 'ab', karte: K('karo', 8) }],
    ],
  };
  // Oben auf dem Stapel (hinten) liegen: ich, Leo, Tara, Gina
  const oben = [K('pik', 10), K('kreuz', 12), K('pik', 8), K('herz', 13, true)], weg = new Set([...st.spieler.flatMap((s) => s.h), ...oben, ...st.ablage, K('herz', 3)]);
  st.stapel = [...Array.from({ length: 108 }, (_, i) => i).filter((k) => !weg.has(k)), ...oben];
  return st;
})();
const gleich = (a = [], b) => a.length === b.length && a.every((k) => b.includes(k));

export default {
  id: 'canasta', name: 'Canasta', kurz: 'Sammle sieben gleiche Karten', symbol: [K('herz', 13), 200, K('pik', 13)],
  stufen: [[1, 'Leicht', 'spielen einfach'], [2, 'Mittel', 'spielen überlegt'], [3, 'Schwer', 'denken voraus']],
  stufenText: {
    1: 'Leo und Gina legen drauflos und werfen auch mal gute Karten weg. Die Lampe hilft dir.',
    2: 'Leo und Gina sammeln geschickt und passen auf, was sie ablegen. Die Lampe hilft dir.',
    3: 'Die anderen merken sich, was offen lag, und rechnen Möglichkeiten durch. Ohne Lampe.',
  },
  hausregeln: HAUSREGELN,
  regeln: (r) => {
    const zu2 = r.anzahl === 2, n = zieht({ regeln: r, anzahl: r.anzahl }), c = braucht({ regeln: r, anzahl: r.anzahl });
    return [
      zu2 ? '<b>Wer spielt?</b> Du gegen Leo, jeder bekommt 15 Karten. Gespielt wird mit 108 Karten, vier davon sind Joker.' : '<b>Wer spielt?</b> Du und Tara gegen Leo und Gina. Jeder bekommt 11 Karten. Gespielt wird mit 108 Karten, vier davon sind Joker.',
      `<b>Dein Zug:</b> ${n === 1 ? 'Zieh eine Karte' : 'Zieh zwei Karten'} oder nimm das Paket, also den ganzen Ablagestapel. Dann darfst du auslegen. Zum Schluss legst du eine Karte ab.`,
      `<b>Auslegen:</b> Mindestens drei gleiche Karten, zum Beispiel drei Könige. ${zu2 ? 'Später darfst du anlegen.' : 'Dein Partner und du baut an denselben Reihen.'} Straßen gibt es nicht.`,
      '<b>Joker und Zweien</b> ersetzen jede Karte. In einer Reihe müssen mindestens zwei echte Karten liegen und höchstens drei Joker oder Zweien.',
      '<b>Canasta:</b> Eine Reihe mit sieben Karten oder mehr. Ohne Joker und Zweien („echt“) 500 Punkte, sonst („gemischt“) 300.',
      `<b>Erstes Auslegen:</b> ${r.erst === 'ohne' ? 'Du darfst sofort auslegen, egal wie viel deine Karten zählen.' : r.erst === 'fuenfzig' ? 'Deine Karten müssen zusammen mindestens 50 Punkte zählen.' : 'Deine Karten müssen zusammen mindestens 50 Punkte zählen, ab 1.500 Punkten 90, ab 3.000 Punkten 120. Seid ihr im Minus, reichen 15.'}`,
      '<b>Kartenwerte:</b> Joker 50, Ass und Zwei 20, König bis Acht 10, Sieben bis Vier und schwarze Dreien 5.',
      `<b>Paket nehmen:</b> Das geht, wenn du zwei Karten auf der Hand hast, die gleich sind wie die oberste. ${r.paket === 'normal' ? 'Hat deine Seite schon ausgelegt, reicht auch eine gleiche mit einem Joker oder eine passende Reihe auf dem Tisch.' : 'Anders geht es nicht.'} Liegt ein Joker oder eine Zwei im Paket, ist es gesperrt: Dann brauchst du immer zwei gleiche.`,
      '<b>Schwarze Drei:</b> Legst du sie ab, darf der Nächste das Paket nicht nehmen.',
      '<b>Rote Drei:</b> Sie wird von allein ausgelegt und durch eine neue Karte ersetzt. Sie zählt 100 Punkte, alle vier zusammen 800. Hat deine Seite nichts ausgelegt, sind es Minuspunkte.',
      `<b>Ausmachen:</b> Die Runde endet, wenn jemand keine Karten mehr hat. Dafür braucht die Seite mindestens ${c === 1 ? 'ein Canasta' : 'zwei Canastas'}. Das gibt 100 Punkte, alles auf einmal sogar 200. Karten auf der Hand sind Minuspunkte.`,
      r.ziel ? `<b>Gewonnen</b> hat, wer zuerst ${punkte(r.ziel)} Punkte erreicht. Schaffen es beide, zählt die höhere Zahl.` : '<b>Gewonnen</b> hat, wer nach einer Runde mehr Punkte hat.',
      '<b>Faire Gegner:</b> Die Computer sehen nur ihre eigenen Karten und was offen liegt. Bessere Karten bekommen sie nie.',
    ];
  },
  tutorial: [
    { lade: uebung, text: 'Willkommen bei Canasta! Du und Tara spielt gegen Leo und Gina. Ihr sammelt gleiche Karten. Sieben gleiche sind ein Canasta, das gibt viele Punkte.', zeige: [] },
    { text: 'Jeder Zug beginnt mit Ziehen. Tippe auf den Stapel oder auf „Karte ziehen“.', zeige: [K('pik', 10)], erlaubt: (a) => a.art === 'stapel' },
    { text: 'Du hast drei Könige und einen Joker. Der Joker darf jede Karte ersetzen. Tippe die vier Karten an und dann auf „Auslegen“.', zeige: [K('kreuz', 13), K('herz', 13), K('karo', 13), 104], erlaubt: (a) => a.art === 'auslegen' && gleich(a.karten, [K('kreuz', 13), K('herz', 13), K('karo', 13), 104]) },
    { text: 'Super! Das erste Auslegen muss 50 Punkte zählen. Du hast 80: dreimal 10 und 50 für den Joker. Am Ende legst du eine Karte ab. Nimm die Kreuz 5 und tippe auf „Ablegen“.', zeige: [K('kreuz', 5)], erlaubt: (a) => a.art === 'ab' && a.karte === K('kreuz', 5) },
    { text: 'Tara hat zwei Könige dazugelegt. Und Gina hat eine 9 abgelegt! Du hast zwei Neunen, also darfst du das ganze Paket nehmen. Tippe auf „Paket nehmen“.', zeige: [K('karo', 9)], erlaubt: (a) => a.art === 'paket' },
    { text: 'Die drei Neunen liegen jetzt vor dir, und alle Karten aus dem Paket gehören dir. Leg die Pik 3 ab: Bei einer schwarzen Drei darf Leo das Paket nicht nehmen.', zeige: [K('pik', 3)], erlaubt: (a) => a.art === 'ab' && a.karte === K('pik', 3) },
    { text: 'Eine Runde endet, wenn jemand alle Karten los ist. Das geht erst mit einem Canasta. Oben links stehen eure Punkte. Alles Weitere findest du unter Regeln. Viel Spaß!' },
  ],

  erstelle(k) {
    let st = null, uhr = 0, hinweis = '', lage = null, wahl = [], davor = [], warte = null;
    const dran = () => st.phase !== 'runde' && st.dran === 0;
    const wer = (i) => (i === 0 ? 'Du' : GEGNER[i - 1].name);
    const seite = (i) => (i ? (st.anzahl === 2 ? 'Leo' : 'Leo und Gina') : st.anzahl === 2 ? 'Du' : 'Du und Tara');

    // ---------- Anzeige ----------
    function zeichne(mehr = {}) {
      const { clientWidth: b, clientHeight: hoehe } = k.tisch.el, h = hoehe - 78, liste = [], eng = b < 1000, auf = st.phase === 'runde';
      const w = Math.floor(Math.min(b / 8.4, h / 5.2, 118)), rand = Math.min(b * 0.02, 18);
      const yHand = h - w * HOEHE - 4, yOben = 52, yInfo = yHand - 42;
      // Quer: Stapel rechts neben den Reihen. Hoch: Stapel zwischen den Reihen.
      const breitStapel = w * 2 + 16, reihenBreit = eng ? b - 2 * rand : b - 3 * rand - breitStapel - 10;
      const frei = yInfo - 24 - yOben, FOLGE = 0.2;
      const g = Math.floor(Math.min(w * 0.66, (b - 60) / (eng ? 12.5 : 17), (frei / 2 - 44) / (HOEHE + FOLGE * 6))), hoch = g * (HOEHE + FOLGE * 6);
      const yGegner = yOben + 22, yWir = eng ? yInfo - 34 - hoch : yOben + frei / 2 + 22;
      const xStapel = eng ? b / 2 - w - 8 : b - rand - breitStapel, yStapel = eng ? (yGegner + hoch + yWir - 24) / 2 - w * HOEHE / 2 : yOben + frei / 2 - w * HOEHE / 2;
      lage = { w, yHand, xStapel, yStapel, yWir, rand };
      const hin = (id, offen, x, y, breite, z, griff, extra = {}) => liste.push({ id, karte: gesicht(id), offen, x, y, w: breite, z, griff, vonX: xStapel, vonY: yStapel, ...extra });

      st.stapel.slice(-4).forEach((id, i, a) => hin(id, false, xStapel - (a.length - 1 - i) * 2, yStapel + (a.length - 1 - i) * 2, w, i, i === a.length - 1 && dran() && st.phase === 'ziehen'));
      st.ablage.slice(-5).forEach((id, i, a) => hin(id, true, xStapel + w + 16 + (i % 3) * 2, yStapel + (i % 2) * 3, w, 10 + i, i === a.length - 1 && dran()));

      let extra = '';
      const zeigeTeam = (t, i, y) => {
        const raenge = Object.keys(t.reihen).map(Number).sort((a, c) => (a === 1 ? -14 : -a) - (c === 1 ? -14 : -c));
        const spalten = raenge.length + (t.rote.length ? 1 : 0), schritt = Math.min(g + 12, (reihenBreit - g) / Math.max(1, spalten - 1));
        let x = rand;
        const zahl = (text, unten, klasse = '') => { extra += `<div class="summe reihenzahl ${klasse}" style="left:${x + g / 2}px;top:${y + g * HOEHE + unten + 9}px">${text}</div>`; };
        if (t.rote.length) { t.rote.forEach((id, n) => hin(id, true, x, y + n * g * 0.3, g, 30 + n, false)); zahl(`${t.rote.length}`, (t.rote.length - 1) * g * 0.3, 'rot'); x += schritt; }
        for (const r of raenge) {
          const reihe = t.reihen[r], fertig = reihe.length >= 7, echt = reihe.filter((c) => !wild(c)), wilde = reihe.filter(wild);
          // Fertige Canastas liegen als Stapel, sonst sieht man jede Karte
          const folge = fertig ? [...wilde, ...echt] : [...echt, ...wilde];
          folge.forEach((id, n) => hin(id, true, x, y + (fertig ? Math.min(n, 3) * 2 : n * g * FOLGE), g, 40 + n, i === 0 && dran() && st.phase === 'legen' && wahl.length > 0));
          zahl(fertig ? `★ ${reihe.length}` : reihe.length, fertig ? 6 : (reihe.length - 1) * g * FOLGE, fertig ? (rein(reihe) ? 'echt' : 'gemischt') : '');
          lage.reihen.push({ r, x, y, team: i });
          x += schritt;
        }
        const gelegt = Object.values(t.reihen).reduce((s, c) => s + summe(c), 0);
        extra += `<div class="teamzeile" style="left:${rand}px;top:${y - 22}px"><b>${seite(i)}</b> ${punkte(t.punkte)} Punkte${gelegt ? ` · Auslage ${gelegt}` : ' · noch nichts ausgelegt'}</div>`;
      };
      lage.reihen = [];
      zeigeTeam(st.teams[1], 1, yGegner);
      zeigeTeam(st.teams[0], 0, yWir);

      const meine = sortiert(st.spieler[0].h), neu = new Set(dran() && st.phase === 'legen' ? st.gezogen : []);
      const abstand = Math.min(w * 1.04, (b - 2 * rand - w) / Math.max(1, meine.length - 1)), x0 = b / 2 - (w + abstand * (meine.length - 1)) / 2;
      meine.forEach((id, i) => hin(id, true, x0 + i * abstand, yHand - (wahl.includes(id) ? 16 : 0), w, 100 + i, dran() && st.phase === 'legen', { ruhig: true, verzug: mehr.austeilen ? i * 0.07 : 0 }));

      k.tisch.zeige(liste, [{ id: 'ablage', x: xStapel + w + 16, y: yStapel, w, tipp: dran() && !st.ablage.length }], mehr);
      if (!k.lernt) k.tisch.leuchte(neu.size <= 2 ? [...neu] : []);

      let x = rand;
      st.spieler.forEach((s, p) => {
        if (!p) return;
        const G = GEGNER[p - 1], text = !auf && st.dran === p && s.denkt ? 'überlegt …' : s.tat || '&nbsp;', dortDran = !auf && st.dran === p;
        extra += `<div class="mitspieler${dortDran ? ' dran' : ''}" style="left:${x}px;top:2px"><span class="avatar" style="--farbe:${G.farbe}">${G.symbol}</span><span><b>${G.name}</b> <span class="stand">${s.h.length} ${s.h.length === 1 ? 'Karte' : 'Karten'}</span><small>${text}</small></span></div>`;
        x += Math.min(250, (b - 2 * rand) / 3);
      });
      if (st.gefroren && st.ablage.length) extra += `<div class="summe gesperrt" style="left:${xStapel + w * 1.5 + 16}px;top:${yStapel + w * HOEHE + 14}px">gesperrt</div>`;
      extra += `<div class="summe" style="left:${xStapel + w / 2}px;top:${yStapel - 14}px;font-size:13px">${st.stapel.length}</div><div class="summe" style="left:${xStapel + w * 1.5 + 16}px;top:${yStapel - 14}px;font-size:13px">${st.ablage.length}</div>`;
      const t = st.teams[0], ziel = erstmeldung(st, t);
      const info = st.phase === 'ziehen' && dran() ? 'zieh eine Karte oder nimm das Paket' : !t.raus && t.summe ? `${t.summe} von ${ziel} Punkten` : wahl.length ? `${wahl.length} gewählt, zählt ${summe(wahl)}` : !t.raus && ziel ? `Erstes Auslegen: ${ziel} Punkte` : `${meine.length} ${meine.length === 1 ? 'Karte' : 'Karten'}`;
      extra += `<div class="blatt-info${dran() ? ' dran' : ''}" style="left:${b / 2}px;top:${yInfo + 8}px;padding-left:12px"><b>${dran() ? 'Du bist dran' : 'Du'}</b><span>${info}</span></div>`;
      if (auf) extra += abrechnung(b, h); else if (hinweis) extra += `<div class="einsatz rat" style="left:${b / 2}px;top:${yInfo - 44}px">${hinweis}</div>`;
      k.auflage(extra);
      k.werte([[st.anzahl === 2 ? 'Du' : 'Ihr', punkte(t.punkte)], [st.anzahl === 2 ? 'Leo' : 'Gegner', punkte(st.teams[1].punkte)], ['Runde', st.runde]]);
      k.tippMoeglich(dran() && !k.lernt && k.einst.stufe < 3);
      k.zurueckMoeglich(dran() && davor.length > 0);
      if (auf) k.knoepfe(k.lernt ? [] : [{ id: 'weiter', text: vorbei(st) ? 'Zum Ergebnis' : 'Nächste Runde', haupt: true }]);
      else if (st.phase === 'ziehen') {
        const leer = !st.stapel.length;
        k.knoepfe([{ id: leer ? 'schluss' : 'stapel', text: leer ? 'Runde beenden' : zieht(st) === 1 ? 'Karte ziehen' : 'Zwei Karten ziehen', aus: !dran() }, { id: 'paket', text: `Paket nehmen (${st.ablage.length})`, haupt: true, aus: !dran() || !paketPlan(st, 0) }]);
      } else k.knoepfe([{ id: 'auslegen', text: 'Auslegen', aus: !dran() || !wahl.length }, { id: 'ab', text: 'Ablegen', haupt: wahl.length === 1, aus: !dran() || wahl.length !== 1 }]);
    }

    function abrechnung(b, h) {
      const s = st.schluss;
      const block = (i) => `<div class="abrechnung"><b>${seite(i)}</b><span></span>${s.teile[i].map(([t, n]) => `<span>${t}</span><span>${punkte(n)}</span>`).join('')}<span class="summe-zeile">Diese Runde</span><span class="summe-zeile">${punkte(s.dazu[i])}</span><span>Insgesamt</span><span>${punkte(st.teams[i].punkte)}</span></div>`;
      return `<div class="einsatz rat breit" style="left:${b / 2}px;top:${h * 0.44}px"><b>${s.wer < 0 ? 'Der Stapel ist leer' : `${wer(s.wer)} ${s.wer ? 'hat' : 'hast'} ausgemacht`}</b><div class="zweispaltig">${block(0)}${block(1)}</div></div>`;
    }

    // ---------- Ablauf ----------
    /** Eine Aktion ausführen. Gibt den Grund zurück, wenn es nicht geht. */
    function tu(a) {
      const p = st.dran, vorher = st.teams.map(canastas);
      const grund = machAktion(st, a);
      if (grund) return grund;
      hinweis = '';
      wahl = [];
      k.klinge({ stapel: 'karte', paket: 'mischen', lege: 'ablage', ab: 'legen' }[a.art]);
      if (a.art === 'paket' && p) k.melde(`${wer(p)} nimmt das Paket`, '', 1.5);
      if (canastas(st.teams[teamVon(p)]) > vorher[teamVon(p)]) { k.klinge('gewinn'); k.melde('Canasta!', `${wer(p)} ${p ? 'macht' : 'machst'} sieben voll.`, 1.8); }
      if (a.art === 'ab' && p && schwarze3(a.karte) && (p + 1) % st.anzahl === 0) k.melde('Schwarze Drei', 'Das Paket kannst du jetzt nicht nehmen.', 1.6);
      if (a.art === 'ab') { davor = []; if (p) st.spieler[p].tat = `legt ${name(a.karte)} ab`; }
      if (st.phase === 'runde') { davor = []; k.klinge(st.schluss.dazu[0] > st.schluss.dazu[1] ? 'gewinn' : 'nein'); }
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
        if (grund) { console.warn('Canasta:', grund); warte = null; tu(st.phase === 'ziehen' ? { art: 'stapel' } : { art: 'ab', karte: st.spieler[p].h[0] }); }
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
      const lernt = k.lernt;
      const fertig = () => {
        zeichne();
        k.merke();
        if (lernt) k.getan(a, st.dran !== 0);
        if (st.phase !== 'runde' && st.dran !== 0) weiterMachen();
      };
      if (a.art === 'auslegen') {
        const teile = zuReihen(a.karten, a.ziel);
        if (typeof teile === 'string') { nein(teile); return; }
        const vorher = kopie();
        for (const t of teile) {
          const grund = tu({ art: 'lege', ...t });
          if (grund) { st = JSON.parse(vorher); wahl = a.karten; nein(grund); return; }
          if (st.phase === 'runde') break;
        }
        if (st.phase !== 'runde') davor.push(vorher);
        fertig();
        return;
      }
      const vorher = kopie(), grund = tu(a);
      if (grund) { nein(grund); return; }
      if (a.art === 'paket') davor.push(vorher);
      fertig();
    }

    /** Ausgewählte Karten auf Reihen verteilen. ziel: Rang einer angetippten Reihe. Gibt sonst einen Satz zurück. */
    function zuReihen(karten, ziel) {
      const wilde = karten.filter(wild), raenge = [...new Set(karten.filter((c) => !wild(c)).map(rang))];
      if (ziel !== undefined) {
        if (raenge.some((r) => r !== ziel)) return `Hier liegen ${MEHRZAHL[ziel]}. Dazu passen nur ${MEHRZAHL[ziel]}, Joker und Zweien.`;
        return [{ rang: ziel, karten }];
      }
      if (!raenge.length) {
        const eigene = Object.keys(st.teams[0].reihen);
        return eigene.length === 1 ? [{ rang: Number(eigene[0]), karten }] : 'Tippe auf die Reihe, zu der der Joker oder die Zwei soll.';
      }
      if (raenge.length > 1 && wilde.length) return 'Wähle nur eine Sorte aus, wenn ein Joker oder eine Zwei dabei ist.';
      return raenge.map((r) => ({ rang: r, karten: karten.filter((c) => rang(c) === r || wild(c)) }));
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
      const [a, c] = st.teams.map((t) => t.punkte), sieg = a > c, runden = st.runde;
      const text = `${seite(0)}: ${punkte(a)} · ${seite(1)}: ${punkte(c)}`;
      k.vergiss();
      st = null;
      k.klinge(sieg ? 'sieg' : 'verloren');
      k.ende({ sieg, titel: sieg ? 'Gewonnen!' : a === c ? 'Unentschieden!' : 'Diesmal nicht!', text, sterne: sieg ? k.einst.stufe : 0, zahlen: [[punkte(a), 'Punkte'], [runden, runden === 1 ? 'Runde' : 'Runden']] });
    }

    const eigen = (id) => st.spieler[0].h.includes(id);
    const reiheVon = (id) => { const e = Object.entries(st.teams[0].reihen).find(([, r]) => r.includes(id)); return e ? Number(e[0]) : null; };
    return {
      neu() { clearTimeout(uhr); st = neuePartie(k.einst.regeln); runde(); },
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
      kurz: ({ st: s }) => `Runde ${s.runde}, ${punkte(s.teams[0].punkte)} zu ${punkte(s.teams[1].punkte)}`,
      groesse() {
        if (!st) return;
        zeichne({ sofort: true });
        if (!uhr && !k.lernt) weiterMachen();
      },
      beende() { clearTimeout(uhr); uhr = 0; },
      zurueck() {
        if (!dran() || !davor.length) return;
        st = JSON.parse(davor.pop());
        hinweis = '';
        wahl = [];
        k.klinge('karte');
        zeichne();
        k.merke();
      },
      tipp() {
        if (!dran()) return;
        const a = denke(sichtVon(st, 0), 3)[0];
        let zeige = [];
        if (a.art === 'stapel') hinweis = paketPlan(st, 0) ? '<b>Ziehen:</b> Das Paket lohnt sich gerade nicht.' : '<b>Ziehen:</b> Das Paket kannst du gerade nicht nehmen.';
        else if (a.art === 'paket') hinweis = '<b>Paket nehmen:</b> Damit bekommst du viele Karten auf einmal.';
        else if (a.art === 'schluss') hinweis = '<b>Runde beenden:</b> Der Stapel ist leer.';
        else if (a.art === 'lege') {
          zeige = a.karten;
          hinweis = `<b>${a.karten.map(name).join(', ')}</b> ${st.teams[0].reihen[a.rang] ? `zu ${a.rang === 1 ? 'den Assen' : `den ${MEHRZAHL[a.rang]}${/n$/.test(MEHRZAHL[a.rang]) ? '' : 'n'}`} legen` : 'zusammen auslegen'}`;
        } else { zeige = [a.karte]; hinweis = `<b>${name(a.karte)}</b> ablegen${schwarze3(a.karte) ? ', dann ist das Paket für den Nächsten zu' : ', die hilft dir am wenigsten'}`; }
        wahl = zeige;
        zeichne();
        k.tisch.leuchte(zeige);
      },
      knopf(id) {
        if (!st) return;
        if (id === 'auslegen') mach({ art: 'auslegen', karten: [...wahl] });
        else if (id === 'ab') { if (wahl.length === 1) mach({ art: 'ab', karte: wahl[0] }); } else mach({ art: id });
      },
      tippe(id, feld) {
        if (!st || !dran()) return;
        if (id === null) { if (feld === 'ablage' && wahl.length === 1) mach({ art: 'ab', karte: wahl[0] }); return; }
        if (st.phase === 'ziehen') {
          if (st.stapel.at(-1) === id) mach({ art: 'stapel' }); else if (st.ablage.includes(id)) { if (paketPlan(st, 0)) mach({ art: 'paket' }); else nein(paketGrund()); } else if (eigen(id)) nein('Zieh zuerst eine Karte oder nimm das Paket.');
          return;
        }
        if (eigen(id)) {
          wahl = wahl.includes(id) ? wahl.filter((x) => x !== id) : [...wahl, id];
          hinweis = '';
          k.klinge('legen');
          zeichne();
        } else if (st.ablage.includes(id)) { if (wahl.length === 1) mach({ art: 'ab', karte: wahl[0] }); } else if (wahl.length && reiheVon(id) !== null) mach({ art: 'auslegen', karten: [...wahl], ziel: reiheVon(id) });
      },
      greife(id) {
        if (!dran() || st.phase !== 'legen' || !eigen(id)) return null;
        return wahl.includes(id) ? [id, ...wahl.filter((x) => x !== id)] : [id];
      },
      lege(ids, p) {
        if (!dran() || st.phase !== 'legen' || !eigen(ids[0])) return;
        const { w, xStapel, yStapel, yHand } = lage;
        if (p.y > yHand - w * 0.1) return;
        if (Math.abs(p.x - (xStapel + w * 1.5 + 16)) < w * 0.8 && Math.abs(p.y - (yStapel + w * 0.7)) < w) {
          if (ids.length === 1) mach({ art: 'ab', karte: ids[0] }); else nein('Ablegen darfst du nur eine Karte.');
          return;
        }
        const ziel = lage.reihen.filter((r) => r.team === 0 && Math.abs(p.x - r.x - w * 0.3) < w * 0.5).sort((a, c) => Math.abs(p.x - a.x) - Math.abs(p.x - c.x))[0];
        const nurWild = ids.every(wild);
        mach({ art: 'auslegen', karten: ids, ...(ziel && (nurWild || ids.every((c) => wild(c) || rang(c) === ziel.r)) ? { ziel: ziel.r } : {}) });
      },
    };

    function paketGrund() {
      const o = st.ablage.at(-1);
      if (schwarze3(o)) return 'Oben liegt eine schwarze Drei, das Paket ist zu.';
      if (wild(o)) return 'Oben liegt ein Joker oder eine Zwei, das Paket ist zu.';
      const zwei = `Dafür brauchst du zwei ${MEHRZAHL[rang(o)]} auf der Hand.`;
      const hat = st.spieler[0].h.filter((x) => rang(x) === rang(o)).length >= 2;
      return hat && !st.teams[0].raus ? `Zum ersten Auslegen brauchst du ${erstmeldung(st, st.teams[0])} Punkte, so viele kommen nicht zusammen.` : zwei;
    }
  },
};
