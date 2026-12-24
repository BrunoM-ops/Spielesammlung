// ============================================================
//  BLACKJACK (17 und 4) gegen den Geber – nur mit Spielpunkten
//
//  Der Schuh besteht aus 6 ehrlich gemischten Decks. Der Geber hat feste Regeln
//  und keinerlei Vorteil: Er zieht die nächste Karte, genau wie der Spieler.
//  Der Punktestand gehört zum Spielerprofil: k.meins.punkte (Start: 1000).
//
//  Aktionen (auch fürs Tutorial): { art: 'setzen', wert } | { art: 'loeschen' } | 'austeilen' |
//    'karte' | 'stehen' | 'doppeln' | 'teilen' | 'weiter'
// ============================================================

import { neuesDeck, mische, wert, karte } from '../deck.js';
import { HOEHE } from '../tisch.js';

const START = 1000;
const JETONS = [10, 50, 100, 500];
const DECKS = 6, NEU_MISCHEN = 78;      // unter so vielen Karten wird neu gemischt
const punkteWert = (k) => Math.min(10, wert(k));

/** Summe eines Blatts. weich = ein Ass zählt gerade 11. */
export function summe(karten) {
  let s = 0, asse = 0;
  for (const k of karten) { s += punkteWert(k); if (wert(k) === 1) asse++; }
  const weich = asse > 0 && s + 10 <= 21;
  return { s: weich ? s + 10 : s, weich };
}
const istBlackjack = (karten) => karten.length === 2 && summe(karten).s === 21;

/** Der rechnerisch beste Zug (Grundstrategie). Liefert Aktion und Begründung. */
export function rat(karten, geber, { doppeln = false, teilen = false } = {}) {
  const g = punkteWert(geber) === 1 ? 11 : punkteWert(geber), { s, weich } = summe(karten);
  const schwach = g >= 2 && g <= 6;
  if (teilen) {
    const p = punkteWert(karten[0]);
    if (p === 1) return ['teilen', 'Zwei Asse immer teilen: Aus jedem kann eine 21 werden.'];
    if (p === 8) return ['teilen', '16 ist ein schlechtes Blatt. Zwei Achten einzeln sind viel besser.'];
    if (p === 9 && (g <= 9 && g !== 7)) return ['teilen', 'Zwei Neunen sind einzeln stärker als zusammen.'];
    if (p === 7 && g <= 7) return ['teilen', '14 ist schwach. Geteilt hast du bessere Aussichten.'];
    if (p === 6 && g <= 6) return ['teilen', 'Der Geber hat eine schwache Karte. Teilen lohnt sich.'];
    if (p === 4 && (g === 5 || g === 6)) return ['teilen', 'Der Geber hat eine schwache Karte. Teilen lohnt sich.'];
    if ((p === 2 || p === 3) && g <= 7) return ['teilen', 'Kleine Paare teilen, wenn der Geber schwach steht.'];
  }
  if (weich) {
    if (s >= 19) return ['stehen', `${s} ist richtig gut. Da brauchst du nichts mehr.`];
    const ab = { 13: 5, 14: 5, 15: 4, 16: 4, 17: 3, 18: 3 }[s];
    if (doppeln && g >= ab && g <= 6) return ['doppeln', 'Der Geber steht schwach, und mit dem Ass kannst du dich nicht überkaufen.'];
    if (s === 18 && g <= 8) return ['stehen', '18 reicht gegen diese Karte meistens.'];
    return ['karte', 'Mit dem Ass kannst du dich nicht überkaufen. Nimm noch eine.'];
  }
  if (s >= 17) return ['stehen', `Bei ${s} ist die Gefahr zu groß, über 21 zu kommen.`];
  if (s >= 13) return schwach ? ['stehen', 'Der Geber hat eine schwache Karte. Lass ihn das Risiko tragen.'] : ['karte', 'Der Geber steht stark. Mit deinem Blatt gewinnst du so selten.'];
  if (s === 12) return g >= 4 && g <= 6 ? ['stehen', 'Der Geber hat eine schwache Karte. Warte ab.'] : ['karte', '12 ist wenig, und nur eine Zehn wäre zu viel.'];
  if (doppeln && ((s === 11 && g <= 10) || (s === 10 && g <= 9) || (s === 9 && g >= 3 && g <= 6))) return ['doppeln', `Mit ${s} ist eine Zehn perfekt. Verdopple deinen Einsatz!`];
  return ['karte', `Bei ${s} kann dir keine Karte schaden.`];
}

const NAMEN = { karte: 'Karte', stehen: 'Stehen', doppeln: 'Verdoppeln', teilen: 'Teilen' };

const K = (f, w) => karte(['kreuz', 'pik', 'herz', 'karo'].indexOf(f), w);
/** Vorbereiteter Kartenstapel fürs Tutorial: die erste genannte Karte kommt zuerst. */
const schuhAus = (...karten) => [...karten].reverse().map((k, i) => k + 52 * (i % 6));
const tut = (mehr) => ({ punkte: START, einsatz: 0, phase: 'setzen', haende: [], geber: [], aktiv: 0, ...mehr });
const nur = (art, wertN) => (a) => a.art === art && (wertN === undefined || a.wert === wertN);

export default {
  id: 'blackjack', name: 'Blackjack', kurz: 'Näher an 21 als der Geber', symbol: [K('herz', 1), K('pik', 13), K('karo', 10)],
  dauerhaft: true,                       // Punktestand läuft über alle Runden weiter
  neuText: 'Neu mit 1.000 Punkten',
  neuFrage: 'Dein Punktestand beginnt dann wieder bei 1.000. Dein Rekord bleibt gespeichert.',
  stufen: [[1, 'Leicht', 'mit Tipps'], [2, 'Mittel', 'ohne Tipps'], [3, 'Schwer', 'selbst rechnen']],
  stufenText: {
    1: 'Die Lampe verrät dir jederzeit den besten Zug und erklärt ihn.',
    2: 'Ohne Tipps. Die Summe deiner Karten siehst du weiterhin.',
    3: 'Ohne Tipps, deine Karten rechnest du selbst zusammen. Und der Geber zieht auch bei 17 mit Ass noch weiter.',
  },
  regeln: [
    '<b>Ziel:</b> Komm mit deinen Karten näher an 21 als der Geber, aber nicht darüber.',
    '<b>Kartenwerte:</b> 2 bis 10 zählen, was draufsteht. Bube, Dame und König zählen 10. Das Ass zählt 11 oder 1, je nachdem, was besser passt.',
    '<b>Ablauf:</b> Du setzt Punkte und bekommst zwei Karten. Vom Geber siehst du nur eine.',
    '<b>Karte</b> gibt dir noch eine Karte, <b>Stehen</b> beendet deinen Zug. Mit mehr als 21 hast du sofort verloren.',
    '<b>Verdoppeln:</b> doppelter Einsatz, dafür genau noch eine Karte.',
    '<b>Teilen:</b> Zwei gleich hohe Karten machst du zu zwei Blättern mit je einem Einsatz. Das geht einmal pro Runde, geteilte Asse bekommen nur eine Karte.',
    '<b>Der Geber</b> hat keine Wahl: Bis 16 muss er ziehen, ab 17 aufhören. In „Schwer“ zieht er auch bei 17 mit einem Ass, das als 11 zählt.',
    '<b>Gewinn:</b> Einsatz doppelt zurück. Ein Blackjack (Ass und Zehnerkarte mit den ersten zwei Karten) bringt das Anderthalbfache dazu. Bei Gleichstand bekommst du deinen Einsatz zurück.',
    '<b>Alles nur Spielpunkte.</b> Du startest mit 1.000, dein Stand bleibt gespeichert. Sind alle weg, bekommst du neue 1.000.',
  ],
  tutorial: [
    { lade: tut({ schuh: schuhAus(K('herz', 6), K('karo', 9), K('pik', 5), K('kreuz', 7), K('karo', 8), K('herz', 2), K('herz', 10)) }), text: 'Willkommen beim Blackjack! Du spielst gegen den Geber. Wer näher an 21 kommt, gewinnt. Mehr als 21 ist zu viel.' },
    { text: 'Zuerst setzt du Punkte. Tippe unten auf die 100.', erlaubt: nur('setzen', 100) },
    { text: 'Gut. Jetzt lass dir Karten geben.', erlaubt: nur('austeilen') },
    { text: 'Du hast 6 und 5, zusammen 11. Vom Geber siehst du nur eine Karte. Bei 11 kann nichts schiefgehen: Nimm noch eine Karte.', erlaubt: nur('karte') },
    { text: '19! Das ist richtig stark. Noch eine Karte wäre gefährlich. Tippe auf Stehen.', erlaubt: nur('stehen') },
    { text: 'Der Geber muss ziehen, bis er mindestens 17 hat. Er kommt auf 18, du hast 19: gewonnen!' },
    { lade: tut({ punkte: 1100, einsatz: 100, phase: 'setzen', schuh: schuhAus(K('herz', 1), K('kreuz', 9), K('pik', 13), K('karo', 8)) }), text: 'Noch etwas: Bube, Dame und König zählen 10, das Ass zählt 11 oder 1. Teile die nächste Runde aus.', erlaubt: nur('austeilen') },
    { text: 'Ass und König, sofort 21: Das ist ein Blackjack! Dafür gibt es das Anderthalbfache deines Einsatzes. Viel Spaß beim Spielen!' },
  ],

  erstelle(k) {
    let st = null, sicht = 2, uhr = 0, fertigGezeigt = true, hinweis = '';
    const schwer = () => k.einst.stufe === 3 && !k.lernt;
    const zieh = () => st.schuh.pop();
    const frischerSchuh = () => { st.schuh = mische(neuesDeck(DECKS)); };
    const hand = () => st.haende[st.aktiv];
    const kann = () => {
      const h = hand(), zwei = h?.k.length === 2 && st.phase === 'spiel';
      return {
        doppeln: zwei && st.punkte >= h.einsatz,
        teilen: zwei && st.haende.length === 1 && punkteWert(h.k[0]) === punkteWert(h.k[1]) && st.punkte >= h.einsatz,
      };
    };

    // ---------- Anzeige ----------
    function zeichne(mehr = {}) {
      const { clientWidth: b, clientHeight: hoehe } = k.tisch.el;
      const h = hoehe - 78;                                    // unten ist Platz für die Knöpfe
      const w = Math.floor(Math.min(b / 6.2, h / 4, 150)), liste = [];
      const reihe = (karten, mx, y, platz, basis, zeig) => {
        const schritt = Math.min(w * 0.62, (platz - w) / Math.max(1, karten.length - 1));
        const links = mx - ((karten.length - 1) * schritt + w) / 2;
        karten.forEach((x, i) => liste.push({
          id: x, karte: x % 52, offen: zeig(i), x: links + i * schritt, y, w, z: basis + i, vonX: b - w * 0.8, vonY: -w * 1.6,
          verzug: mehr.austeilen ? (i * 2 + (basis ? 1 : 0)) * 0.2 : 0,
        }));
        return { x: links, y, w: (karten.length - 1) * schritt + w };
      };
      const yG = Math.max(30, h * 0.075), yS = h - w * HOEHE - 6;
      const g = reihe(st.geber.slice(0, st.phase === 'spiel' ? 2 : Math.max(2, sicht)), b / 2, yG, b * 0.5, 50, (i) => i === 0 || (st.phase === 'ergebnis' && sicht >= 2 && i < sicht));
      const n = st.haende.length, orte = st.haende.map((hd, i) => reihe(hd.k, n > 1 ? b * (0.28 + 0.44 * i) : b / 2, yS, n > 1 ? b * 0.42 : b * 0.6, 100 + i * 20, () => true));
      const leer = [];
      if (!n) leer.push({ id: 'g', x: b / 2 - w * 0.81, y: yG, w }, { id: 'g2', x: b / 2 - w * 0.19, y: yG, w }, { id: 's', x: b / 2 - w * 0.81, y: yS, w }, { id: 's2', x: b / 2 - w * 0.19, y: yS, w });
      k.tisch.zeige(liste, leer, mehr);

      // Schildchen: Summen, Einsätze, Ergebnis
      const schild = (x, y, text, klasse = '') => `<div class="summe ${klasse}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px">${text}</div>`;
      const sagt = (karten) => { const s = summe(karten); return istBlackjack(karten) ? 'Blackjack' : s.s > 21 ? `${s.s} · zu viel` : `${s.s}`; };
      let extra = '';
      if (st.geber.length) {
        const offen = st.phase === 'ergebnis' ? st.geber.slice(0, sicht) : st.geber.slice(0, 1);
        extra += schild(b / 2, yG - 15, `Geber${schwer() && !(st.phase === 'ergebnis' && fertigGezeigt) ? '' : ` ${sagt(offen)}`}`);
      }
      st.haende.forEach((hd, i) => {
        const o = orte[i], fertig = st.phase === 'ergebnis' && fertigGezeigt;
        const zahl = schwer() && !fertig ? '' : sagt(hd.k);
        const aus = fertig ? { sieg: `+${hd.plus}`, bj: `+${hd.plus}`, gleich: 'Gleichstand', verloren: `−${hd.einsatz}` }[hd.aus] : '';
        extra += `<div class="blatt-info${st.phase === 'spiel' && i === st.aktiv && n > 1 ? ' dran' : ''} ${fertig ? hd.aus : ''}" style="left:${(o.x + o.w / 2).toFixed(0)}px;top:${(o.y - 27).toFixed(0)}px">
          ${jeton(hd.einsatz)}${zahl ? `<b>${zahl}</b>` : ''}${aus ? `<em>${aus}</em>` : ''}</div>`;
      });
      if (st.phase === 'setzen') extra += `<div class="einsatz" style="left:${b / 2}px;top:${yS + w * 0.7}px">${st.einsatz ? `${jeton(st.einsatz, true)}<b>Einsatz ${st.einsatz.toLocaleString('de-DE')}</b>` : '<b>Wie viel setzt du?</b>'}</div>`;
      else if (hinweis) extra += `<div class="einsatz rat" style="left:${b / 2}px;top:${(yG + w * HOEHE + yS - 14) / 2}px">${hinweis}</div>`;
      k.auflage(extra);
      document.getElementById('tuch').classList.toggle('leise', k.lernt || (!!hinweis && st.phase !== 'setzen'));

      k.werte([['Punkte', st.punkte.toLocaleString('de-DE')], ['Rekord', Math.max(k.meins.rekord ?? START, st.punkte).toLocaleString('de-DE')]]);
      k.tippMoeglich(st.phase === 'spiel' && k.einst.stufe === 1 && !k.lernt);
      if (st.phase === 'setzen') {
        k.knoepfe([
          ...JETONS.map((j) => ({ id: `j${j}`, html: jeton(j, true), name: `${j} setzen`, klasse: 'jeton-knopf', aus: st.punkte < j })),
          { id: 'loeschen', text: 'Zurück', aus: !st.einsatz },
          { id: 'austeilen', text: 'Austeilen', haupt: true, aus: !st.einsatz },
        ]);
      } else if (st.phase === 'spiel') {
        const m = kann();
        k.knoepfe([{ id: 'karte', text: 'Karte', haupt: true }, { id: 'stehen', text: 'Stehen', haupt: true }, { id: 'doppeln', text: 'Verdoppeln', aus: !m.doppeln }, { id: 'teilen', text: 'Teilen', aus: !m.teilen }]);
      } else k.knoepfe(fertigGezeigt && !k.lernt ? [{ id: 'weiter', text: 'Nächste Runde', haupt: true }] : []);
    }

    // ---------- Ablauf ----------
    function sichern() {
      if (k.lernt) return;
      // Ein Einsatz, der noch nicht ausgespielt wird, gehört weiter dir
      k.meins.punkte = st.punkte + (st.phase === 'setzen' ? st.einsatz : 0);
      if (st.punkte > (k.meins.rekord ?? START)) {
        const tausender = Math.floor(st.punkte / 1000) - Math.floor((k.meins.rekord ?? START) / 1000);
        k.meins.rekord = st.punkte;
        if (tausender > 0) k.sterne(tausender);
        k.highscore(st.punkte);
      }
      k.speichern();
      k.merke();
    }

    function naechste() {
      const h = hand();
      if (!h.fertig && summe(h.k).s < 21) return;
      h.fertig = true;
      const i = st.haende.findIndex((x) => !x.fertig);
      if (i >= 0) { st.aktiv = i; naechste(); } else geberSpielt();
    }

    function geberSpielt() {
      // Alles wird sofort ausgerechnet und danach Karte für Karte gezeigt
      const lebt = st.haende.some((h) => summe(h.k).s <= 21), nurBj = st.haende.length === 1 && istBlackjack(st.haende[0].k);
      if (lebt && !nurBj) {
        for (;;) {
          const { s, weich } = summe(st.geber);
          if (s > 17 || (s === 17 && !(weich && schwer()))) break;
          st.geber.push(zieh());
        }
      }
      const g = summe(st.geber).s, gBj = istBlackjack(st.geber);
      for (const h of st.haende) {
        const s = summe(h.k).s, bj = istBlackjack(h.k) && st.haende.length === 1;
        h.aus = s > 21 ? 'verloren' : bj && !gBj ? 'bj' : gBj && !bj ? 'verloren' : g > 21 || s > g ? 'sieg' : s === g ? 'gleich' : 'verloren';
        h.plus = h.aus === 'bj' ? h.einsatz * 1.5 : h.aus === 'sieg' ? h.einsatz : 0;
        if (h.aus !== 'verloren') st.punkte += h.einsatz + h.plus;
      }
      st.phase = 'ergebnis';
      if (!k.lernt) k.zaehle(st.haende.reduce((n, h) => n + (h.plus ? 1 : h.aus === 'verloren' ? -1 : 0), 0));
      sichern();
      sicht = 1;
      fertigGezeigt = false;
      clearTimeout(uhr);
      uhr = setTimeout(zeigeGeber, 650);
    }

    function zeigeGeber() {
      sicht++;
      if (sicht < st.geber.length) {
        k.klinge('karte');
        zeichne();
        uhr = setTimeout(zeigeGeber, 800);
        return;
      }
      k.klinge('karte');
      zeichne();
      uhr = setTimeout(() => {
        fertigGezeigt = true;
        const plus = st.haende.reduce((n, h) => n + (h.plus || (h.aus === 'verloren' ? -h.einsatz : 0)), 0);
        const g = summe(st.geber).s;
        hinweis = `<b>${st.haende.some((h) => h.aus === 'bj') ? 'Blackjack!' : plus > 0 ? 'Gewonnen!' : plus < 0 ? 'Der Geber gewinnt.' : 'Unentschieden.'}</b>${g > 21 && plus > 0 ? ' Der Geber hat sich überkauft.' : ''}`;
        k.klinge(plus > 0 ? 'gewinn' : plus < 0 ? 'nein' : 'legen');
        zeichne();
        k.weiterLernen?.();
      }, 450);
    }

    const tue = {
      setzen({ wert: n }) { if (st.punkte < n) return false; st.punkte -= n; st.einsatz += n; k.klinge('jeton'); return true; },
      loeschen() { st.punkte += st.einsatz; st.einsatz = 0; k.klinge('jeton'); return true; },
      austeilen() {
        if (!st.einsatz) return false;
        if (!k.lernt && st.schuh.length < NEU_MISCHEN) { frischerSchuh(); k.melde('Neu gemischt', '', 1); }
        st.haende = [{ k: [], einsatz: st.einsatz }];
        st.letzter = st.einsatz;
        st.einsatz = 0;
        st.geber = [];
        for (let i = 0; i < 2; i++) { st.haende[0].k.push(zieh()); st.geber.push(zieh()); }
        st.aktiv = 0;
        st.phase = 'spiel';
        fertigGezeigt = true;
        sicht = 1;
        k.klinge('mischen');
        // Blackjack beim Geber oder bei dir beendet die Runde sofort
        if (istBlackjack(st.geber) || istBlackjack(st.haende[0].k)) { st.haende[0].fertig = true; geberSpielt(); clearTimeout(uhr); uhr = setTimeout(zeigeGeber, 1500); }
        return 'austeilen';
      },
      karte() { hand().k.push(zieh()); k.klinge('karte'); naechste(); return true; },
      stehen() { hand().fertig = true; k.klinge('legen'); naechste(); return true; },
      doppeln() {
        if (!kann().doppeln) return false;
        const h = hand();
        st.punkte -= h.einsatz;
        h.einsatz *= 2;
        h.k.push(zieh());
        h.fertig = true;
        k.klinge('jeton');
        naechste();
        return true;
      },
      teilen() {
        if (!kann().teilen) return false;
        const h = hand(), asse = wert(h.k[0]) === 1;
        st.punkte -= h.einsatz;
        st.haende = h.k.map((x) => ({ k: [x, zieh()], einsatz: h.einsatz, fertig: asse }));
        k.klinge('karte');
        naechste();
        return true;
      },
      weiter() {
        st.phase = 'setzen';
        st.haende = [];
        st.geber = [];
        if (st.punkte < JETONS[0]) {
          st.punkte = START;
          k.melde('Hier sind neue 1.000 Punkte!', 'Kopf hoch, weiter geht’s.', 2.4);
        }
        // Gleicher Einsatz wie eben, solange er drin ist
        const n = Math.min(st.letzter ?? 0, Math.floor(st.punkte / 10) * 10);
        st.punkte -= n;
        st.einsatz = n;
        return true;
      },
    };

    function mach(a) {
      if (!st || (st.phase === 'ergebnis' && !fertigGezeigt) || !k.darf(a)) return;
      const erlaubt = { setzen: ['setzen', 'loeschen', 'austeilen'], spiel: ['karte', 'stehen', 'doppeln', 'teilen'], ergebnis: ['weiter'] }[st.phase];
      if (!erlaubt.includes(a.art)) return;
      hinweis = '';
      const gut = tue[a.art](a);
      if (!gut) return;
      sichern();
      zeichne({ austeilen: gut === 'austeilen' });
      k.getan(a, st.phase === 'ergebnis');
    }

    return {
      neu({ vonVorn = false } = {}) {
        clearTimeout(uhr);
        k.tisch.leer();
        if (vonVorn || !(k.meins.punkte >= JETONS[0])) k.meins.punkte = START;
        st = { punkte: k.meins.punkte, einsatz: 0, phase: 'setzen', haende: [], geber: [], aktiv: 0 };
        hinweis = '';
        fertigGezeigt = true;
        frischerSchuh();
        sichern();
        zeichne();
      },
      lade(daten) {
        clearTimeout(uhr);
        k.tisch.leer();
        st = JSON.parse(JSON.stringify(daten.st));
        sicht = 99;
        fertigGezeigt = true;
        hinweis = '';
        zeichne({ sofort: true });
      },
      merke: () => (st ? { st } : null),
      kurz: ({ st: s }) => `${(s.punkte + s.einsatz).toLocaleString('de-DE')} Punkte`,
      groesse() { if (st) zeichne({ sofort: true }); },
      beende() {
        // Einsatz, der noch nicht im Spiel ist, zurückgeben
        clearTimeout(uhr);
        if (st && !k.lernt && st.phase === 'setzen' && st.einsatz) { tue.loeschen(); sichern(); }
        if (st) { sicht = 99; fertigGezeigt = true; }
      },
      tipp() {
        if (st.phase !== 'spiel') return;
        const [art, warum] = rat(hand().k, st.geber[0], kann());
        hinweis = `<b>${NAMEN[art]}:</b> ${warum}`;
        k.klinge('klick');
        zeichne();
      },
      knopf(id) { mach(id[0] === 'j' ? { art: 'setzen', wert: Number(id.slice(1)) } : { art: id }); },
    };
  },
};

/** Ein Jeton als Bild. */
function jeton(n, gross = false) {
  const f = n >= 500 ? '#6a3fb5' : n >= 100 ? '#23262e' : n >= 50 ? '#c1272d' : '#2f6fd8';
  const text = n >= 10000 ? `${Math.floor(n / 1000)}k` : n;
  return `<svg class="jeton${gross ? ' riesig' : ''}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="${f}"/><circle cx="24" cy="24" r="19.5" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="10.2 10.2"/><circle cx="24" cy="24" r="22.5" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="1.6"/><circle cx="24" cy="24" r="15" fill="#fff"/><text x="24" y="29" text-anchor="middle" font-size="${String(text).length > 3 ? 11 : 14}" font-weight="800" fill="${f}" font-family="system-ui,sans-serif">${text}</text></svg>`;
}
