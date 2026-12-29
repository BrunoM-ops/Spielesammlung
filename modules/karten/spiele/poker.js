// ============================================================
//  POKER (Texas Hold’em) gegen drei Computer – Tisch, Ablauf, Übersicht und Tutorial
//  Regeln und Denken stehen in poker-regeln.js. Es geht nur um Spielpunkte.
//  Aktionen: 'passen' | 'mit' | { art: 'erhoehen', auf } | 'weiter'
// ============================================================

import { karte, mische, neuesDeck } from '../deck.js';
import { GEGNER } from '../gegner.js';
import { HOEHE } from '../tisch.js';
import {
  HAUSREGELN, UEBLICH, BLAETTER, neuePartie, teileAus, deckeAuf, handle, moeglich, topf, blinds, vorbei, rang,
  sichtVon, denke, chance, staerke, art, besteFuenf, blattName,
} from './poker-regeln.js';

const K = (f, w) => karte(['kreuz', 'pik', 'herz', 'karo'].indexOf(f), w);
const zahl = (n) => n.toLocaleString('de-DE');

// ---------- Tutorial: eine Runde mit festen Karten ----------
const uebung = (() => {
  const st = neuePartie(UEBLICH);
  st.geber = 1;                          // Tara gibt, Gina und du setzen die Grundeinsätze
  // Ausgeteilt wird ab Gina reihum, danach kommen die Tischkarten
  const folge = [
    K('karo', 12), K('herz', 13), K('kreuz', 7), K('kreuz', 9), K('kreuz', 11), K('pik', 13), K('herz', 2), K('karo', 9),
    K('karo', 13), K('kreuz', 12), K('pik', 4), K('herz', 4), K('pik', 8),
  ];
  const rest = neuesDeck().filter((k) => !folge.includes(k));
  teileAus(st, [...rest, ...[...folge].reverse()]);
  st.drehbuch = ['passen', 'mit', 'mit', 'mit', 'passen', 'mit', 'mit', 'mit'];
  return st;
})();
const nur = (a) => (x) => x.art === a;

export default {
  id: 'poker', name: 'Poker', kurz: 'Texas Hold’em mit Spielchips', symbol: [K('pik', 10), K('pik', 1), K('pik', 13)],
  stufen: [[1, 'Leicht', 'gehen oft mit'], [2, 'Mittel', 'rechnen mit'], [3, 'Schwer', 'bluffen auch']],
  stufenText: {
    1: 'Die anderen gehen zu oft mit und erhöhen selten. Unten steht immer, was du hast. Die Lampe schätzt deine Chancen.',
    2: 'Die anderen rechnen aus, ob sich ein Einsatz lohnt. Unten steht, was du hast. Die Lampe schätzt deine Chancen.',
    3: 'Die anderen achten darauf, wer viel setzt, und bluffen auch mal. Dein Blatt musst du selbst erkennen. Ohne Lampe.',
  },
  hausregeln: HAUSREGELN,
  uebersicht: {
    knopf: 'Blätter', titel: 'Welches Blatt gewinnt?', text: 'Oben steht das stärkste Blatt. Zählen zwei gleich viel, gewinnen die höheren Karten.',
    zeilen: [
      ['Royal Flush', 'Zehn bis Ass in einer Farbe', [K('pik', 10), K('pik', 11), K('pik', 12), K('pik', 13), K('pik', 1)], 5],
      ['Straight Flush', 'Fünf in Folge in einer Farbe', [K('herz', 5), K('herz', 6), K('herz', 7), K('herz', 8), K('herz', 9)], 5],
      ['Vierling', 'Vier gleiche', [K('kreuz', 9), K('pik', 9), K('herz', 9), K('karo', 9), K('kreuz', 13)], 4],
      ['Full House', 'Drilling und Paar', [K('kreuz', 13), K('herz', 13), K('karo', 13), K('pik', 7), K('herz', 7)], 5],
      ['Flush', 'Fünf in einer Farbe', [K('karo', 2), K('karo', 6), K('karo', 9), K('karo', 11), K('karo', 13)], 5],
      ['Straße', 'Fünf in Folge, Farbe egal. Das Ass geht oben und unten', [K('kreuz', 4), K('herz', 5), K('pik', 6), K('karo', 7), K('kreuz', 8)], 5],
      ['Drilling', 'Drei gleiche', [K('kreuz', 12), K('herz', 12), K('karo', 12), K('pik', 5), K('herz', 9)], 3],
      ['Zwei Paare', 'Zweimal zwei gleiche', [K('pik', 11), K('herz', 11), K('kreuz', 4), K('karo', 4), K('pik', 1)], 4],
      ['Ein Paar', 'Zwei gleiche', [K('kreuz', 10), K('herz', 10), K('pik', 3), K('karo', 7), K('kreuz', 13)], 2],
      ['Höchste Karte', 'Nichts davon: Es zählt die höchste Karte', [K('herz', 1), K('pik', 11), K('karo', 8), K('kreuz', 6), K('herz', 3)], 1],
    ],
  },
  regeln: (r) => [
    '<b>Ziel:</b> Gewinn mit dem besten Blatt aus fünf Karten, oder bring alle anderen dazu, auszusteigen.',
    '<b>Karten:</b> Jeder bekommt zwei verdeckte Karten. In die Mitte kommen nach und nach fünf offene, die allen gehören. Aus diesen sieben zählen deine besten fünf.',
    `<b>Grundeinsätze:</b> Zwei Spieler müssen am Anfang etwas setzen, zuerst 10 und 20 Chips. ${r.steigt ? `Alle ${r.steigt} Runden wird es mehr.` : 'Das bleibt die ganze Partie so.'}`,
    '<b>Vier Setzrunden:</b> vor den Tischkarten, nach den ersten drei, nach der vierten und nach der fünften.',
    '<b>Du bist dran:</b> <b>Mitgehen</b> heißt, genauso viel zu setzen wie die anderen. Hat noch niemand gesetzt, kannst du <b>schieben</b>, das kostet nichts. <b>Erhöhen</b> macht es für alle teurer. Mit <b>Aussteigen</b> verlierst du nur, was du schon gesetzt hast.',
    '<b>All-in:</b> Du setzt alles. Du kannst dann von jedem nur so viel gewinnen, wie du selbst gesetzt hast.',
    '<b>Aufdecken:</b> Sind nach der letzten Setzrunde noch mehrere dabei, gewinnt das beste Blatt. Bei gleichen Blättern wird geteilt.',
    '<b>Blätter:</b> Die Reihenfolge findest du im Spiel jederzeit unter dem Knopf „Blätter“.',
    r.ende === 'alle' ? '<b>Partie:</b> Wer keine Chips mehr hat, ist raus. Gewonnen hat, wer am Ende alle Chips besitzt.' : `<b>Partie:</b> Nach ${r.ende} Runden gewinnt, wer die meisten Chips hat.`,
    '<b>Alles nur Spielpunkte.</b> Beim Poker mit echtem Geld verliert man auf Dauer oft viel. Hier geht es nur um den Spaß.',
    '<b>Faire Gegner:</b> Die Computer sehen nur ihre eigenen Karten und was offen liegt. Bessere Karten bekommen sie nie.',
  ],
  tutorial: [
    { lade: uebung, text: 'Willkommen beim Poker! Jeder hat zwei verdeckte Karten. Du hast zwei Könige, das ist ein starker Anfang.', zeige: [K('herz', 13), K('pik', 13)] },
    { text: 'Du und Gina musstet schon einen Grundeinsatz zahlen. Der Topf in der Mitte gehört am Ende dem Sieger. Tippe auf „Blätter“ und schau dir an, was wie viel wert ist.', erlaubt: nur('blaetter') },
    { text: 'Leo ist ausgestiegen, Tara und Gina sind dabei. Niemand hat erhöht, also kostet es nichts. Tippe auf „Schieben“.', erlaubt: nur('mit') },
    { text: 'Drei Karten liegen offen, sie gehören allen. Mit dem Karo-König hast du schon einen Drilling! Zeig Stärke: Tippe auf „Setzen“.', zeige: [K('herz', 13), K('pik', 13), K('karo', 13)], erlaubt: nur('erhoehen') },
    { text: 'Tara ist ausgestiegen, Gina geht mit. Jetzt liegen zwei Vieren auf dem Tisch. Drei Könige und zwei Vieren, das ist ein Full House! Schieb, um Gina nicht zu verscheuchen.', zeige: [K('herz', 13), K('pik', 13), K('karo', 13), K('pik', 4), K('herz', 4)], erlaubt: nur('mit') },
    { text: 'Das war die letzte Karte. Schieb noch einmal, dann werden die Blätter verglichen.', erlaubt: nur('mit') },
    { text: 'Gewonnen! Dein Full House schlägt Ginas zwei Paare. Im echten Spiel kannst du auch mit schlechten Karten setzen und hoffen, dass alle aussteigen. Das nennt man Bluff. Viel Spaß!' },
  ],

  erstelle(k) {
    let st = null, uhr = 0, hinweis = '', waehlt = false;
    const dran = () => st.phase === 'spiel' && st.dran === 0;
    const auf = () => st.phase === 'runde' && st.schluss.zeigen;
    const meinBlatt = () => [...st.spieler[0].h, ...st.tisch];

    // ---------- Anzeige ----------
    function zeichne(mehr = {}) {
      const { clientWidth: b, clientHeight: hoehe } = k.tisch.el, h = hoehe - 78, liste = [], eng = b < 1000;
      const w = Math.floor(Math.min(b / 6.4, (h - 150) / 3.7, 138)), g = Math.floor(w * (eng ? 0.62 : 0.66)), rand = Math.min(b * 0.02, 20);
      const yHand = h - w * HOEHE - 4, yOben = 6, luft = Math.min(12, w * 0.1);
      const yMitte = (yOben + g * HOEHE + yHand - 40) / 2, yTisch = yMitte - w * HOEHE / 2 + 12, ySeite = eng ? yOben + g * HOEHE * 0.55 + 20 : yMitte - g * HOEHE * 0.8;
      const hin = (id, offen, x, y, breite, z, extra = {}) => liste.push({ id, karte: id, offen, x, y, w: breite, z, griff: false, vonX: b / 2 - w / 2, vonY: yTisch, ...extra });
      const orte = [];
      st.spieler.forEach((s, p) => {
        const breite = p ? g : w, breit = breite * 1.62, x = p === 1 ? rand : p === 3 ? b - rand - breit : b / 2 - breit / 2, y = p === 0 ? yHand : p === 2 ? yOben : ySeite;
        orte[p] = { x, y, breit };
        if (s.passt && p) return;
        s.h.forEach((id, i) => hin(id, p === 0 || (auf() && st.schluss.drin.includes(p)), x + i * breite * 0.62, y, breite, 20 * p + i, { verzug: mehr.austeilen ? i * 0.25 + p * 0.06 : 0 }));
      });
      const x0 = b / 2 - (5 * w + 4 * luft) / 2;
      st.tisch.forEach((id, i) => hin(id, true, x0 + i * (w + luft), yTisch, w, 100 + i, { vonX: b / 2 - w / 2, vonY: yOben, verzug: mehr.neu && i < 3 && st.strasse === 1 ? i * 0.12 : 0 }));
      const leer = [];
      for (let i = st.tisch.length; i < 5; i++) leer.push({ id: `t${i}`, x: x0 + i * (w + luft), y: yTisch, w });
      k.tisch.zeige(liste, leer, mehr);
      if (!k.lernt) k.tisch.leuchte(auf() ? besteFuenf([...st.spieler[st.schluss.sieger[0]].h, ...st.tisch]) : []);

      let extra = '';
      st.spieler.forEach((s, p) => {
        if (!p) return;
        const G = GEGNER[p - 1], o = orte[p], runde = st.phase === 'runde', plus = runde ? st.schluss.gewinn[p] : 0;
        const x = p === 2 ? b / 2 + o.breit / 2 + 10 : p === 1 ? rand : b - rand, y = p === 2 ? yOben + 4 : ySeite + g * HOEHE + 8;
        const text = s.raus ? 'keine Chips mehr' : plus ? `gewinnt ${zahl(plus)}` : auf() && st.schluss.drin.includes(p) ? BLAETTER[art(staerke([...s.h, ...st.tisch]))] : st.dran === p && s.denkt ? 'überlegt …' : s.tat || '&nbsp;';
        extra += `<div class="mitspieler${st.dran === p ? ' dran' : ''}${p === 3 ? ' rechts' : ''}${s.raus || s.passt ? ' raus' : ''}" style="left:${x}px;top:${y}px">
          <span class="avatar" style="--farbe:${G.farbe}">${G.symbol}</span><span><b>${G.name}</b> <span class="stand">${zahl(s.chips)}</span> ${st.geber === p ? '<span class="partei">Geber</span>' : ''}<small>${text}</small></span></div>`;
      });
      const ich = st.spieler[0], zeigtName = ich.h.length && !ich.passt && (k.einst.stufe < 3 || k.lernt || auf());
      const gewonnen = st.phase === 'runde' && st.schluss.gewinn[0];
      extra += `<div class="summe" style="left:${b / 2}px;top:${yTisch - 22}px">Topf <b>${zahl(st.phase === 'runde' ? st.schluss.topf : topf(st))}</b></div>`;
      extra += `<div class="blatt-info${dran() ? ' dran' : ''}${gewonnen ? ' sieg' : ''}" style="left:${b / 2}px;top:${yHand - 26}px;padding-left:12px"><b>${gewonnen ? `Du gewinnst ${zahl(gewonnen)}` : zeigtName ? blattName(meinBlatt()) : dran() ? 'Du bist dran' : 'Du'}</b>${st.geber === 0 ? '<span class="partei">Geber</span>' : ''}${!gewonnen && (ich.passt || ich.setzt) ? `<span>${ich.passt ? 'ausgestiegen' : `${zahl(ich.setzt)} gesetzt`}</span>` : ''}</div>`;
      if (hinweis) extra += `<div class="einsatz rat" style="left:${b / 2}px;top:${yHand - 88}px">${hinweis}</div>`;
      k.auflage(extra);
      const [a, c] = blinds(st);
      k.werte([['Chips', zahl(ich.chips)], ['Runde', k.lernt ? 'Übung' : st.regeln.ende === 'alle' ? st.runde : `${st.runde}/${st.regeln.ende}`], ...(b < 600 ? [] : [['Einsatz', `${a}/${c}`]])]);
      k.tippMoeglich(dran() && !k.lernt && k.einst.stufe < 3);
      knoepfe();
    }

    const stufenHoehe = () => {
      const m = moeglich(st, 0), p = topf(st) + m.zuZahlen;
      const rund = (n) => Math.min(m.bis, Math.max(m.ab, Math.round(n / 10) * 10));
      const wahl = [['Klein', m.ab], ['Halber Topf', rund(st.hoch + p / 2)], ['Ganzer Topf', rund(st.hoch + p)], ['Alles', m.bis]];
      return wahl.filter(([, n], i) => i === 3 || (n < m.bis && wahl.findIndex(([, x]) => x === n) === i));
    };
    function knoepfe() {
      const blaetter = { id: 'blaetter', text: 'Blätter' };
      if (st.phase === 'runde') { k.knoepfe(k.lernt ? [] : [blaetter, { id: 'weiter', text: vorbei(st) ? 'Zum Ergebnis' : 'Nächste Runde', haupt: true }]); return; }
      if (!dran()) { k.knoepfe([blaetter]); return; }
      if (waehlt) { k.knoepfe([{ id: 'zurueck', text: '←', name: 'Zurück' }, ...stufenHoehe().map(([t, n]) => ({ id: `auf${n}`, html: `${t}<small class="unter">auf ${zahl(n)}</small>`, haupt: true }))]); return; }
      const m = moeglich(st, 0), alles = m.zuZahlen >= st.spieler[0].chips;
      k.knoepfe([
        blaetter, { id: 'passen', text: 'Aussteigen', aus: !m.zuZahlen },
        { id: 'mit', text: m.zuZahlen ? `${alles ? 'All-in' : 'Mitgehen'} (${zahl(m.zuZahlen)})` : 'Schieben', haupt: true },
        { id: 'erhoehen', text: st.hoch ? 'Erhöhen' : 'Setzen', haupt: true, aus: !m.bis },
      ]);
    }

    // ---------- Ablauf ----------
    function spaeter(tun, zeit) { clearTimeout(uhr); uhr = setTimeout(() => { uhr = 0; if (k.laeuft()) tun(); }, zeit); }     // Pause: geht in groesse() weiter
    const schnell = () => (st.spieler[0].passt ? 0.55 : 1);                 // Ausgestiegen? Dann geht es flotter

    function weiterMachen() {
      if (!st || st.phase === 'runde') return;
      if (st.phase === 'karten') {
        spaeter(() => {
          deckeAuf(st);
          k.klinge('karte');
          nachZug({ neu: true });
        }, 900 * schnell());
        return;
      }
      if (st.dran === 0) { zeichne(); k.weiterLernen(); return; }
      const p = st.dran;
      st.spieler[p].denkt = true;
      zeichne();
      spaeter(() => {
        delete st.spieler[p].denkt;
        zug(k.lernt ? { art: st.drehbuch.shift() ?? 'mit' } : denke(sichtVon(st, p), k.einst.stufe));
      }, (750 + Math.random() * 500) * schnell());
    }
    function zug(a) {
      const vorher = topf(st);
      handle(st, a);
      hinweis = '';
      waehlt = false;
      k.klinge(a.art === 'passen' ? 'legen' : topf(st) !== vorher || st.phase === 'runde' ? 'jeton' : 'klopfen');
      nachZug();
    }
    function nachZug(mehr = {}) {
      if (st.phase === 'runde') {
        const g = st.schluss.gewinn[0];
        hinweis = '';
        if (g) k.klinge('gewinn');
        zeichne(mehr);
        k.merke();
        k.weiterLernen();
        return;
      }
      zeichne(mehr);
      k.merke();
      weiterMachen();
    }

    function runde() {
      teileAus(st, mische(neuesDeck()));
      hinweis = '';
      waehlt = false;
      k.tisch.leer();
      k.klinge('mischen');
      zeichne({ austeilen: true });
      const steigt = st.regeln.steigt && st.runde > 1 && (st.runde - 1) % st.regeln.steigt === 0;
      if (steigt) k.melde('Einsätze steigen', `Jetzt ${blinds(st).map(zahl).join(' und ')} Chips.`, 1.8);
      k.merke();
      weiterMachen();
    }
    function schluss() {
      const platz = rang(st, 0), sieg = platz === 1, chips = st.spieler[0].chips, runden = st.runde;
      k.vergiss();
      st = null;
      k.klinge(sieg ? 'sieg' : 'verloren');
      k.ende({
        sieg, titel: sieg ? 'Du hast gewonnen!' : `Platz ${platz} von 4`, sterne: sieg ? k.einst.stufe : 0,
        text: sieg ? '' : chips ? 'Beim nächsten Mal klappt es!' : 'Deine Chips sind weg. Kopf hoch, es sind nur Spielpunkte!',
        zahlen: [[zahl(chips), 'Chips'], [runden, 'Runden']],
      });
    }

    function mach(a) {
      if (!st) return;
      if (a.art === 'weiter') { if (st.phase === 'runde' && !k.lernt) { if (vorbei(st)) schluss(); else runde(); } return; }
      if (!dran() || !k.darf(a)) return;
      const m = moeglich(st, 0);
      if ((a.art === 'passen' && !m.zuZahlen) || (a.art === 'erhoehen' && !m.bis)) return;
      k.getan(a, true);
      zug(a);
    }

    return {
      neu() { clearTimeout(uhr); uhr = 0; st = neuePartie(k.einst.regeln); runde(); },
      lade(daten) {
        clearTimeout(uhr);
        uhr = 0;
        k.tisch.leer();
        st = JSON.parse(JSON.stringify(daten.st));
        for (const s of st.spieler) delete s.denkt;
        hinweis = '';
        waehlt = false;
        zeichne({ sofort: true });
        if (!k.lernt) weiterMachen();
      },
      merke: () => (st ? { st } : null),
      kurz: ({ st: s }) => `Runde ${s.runde}, ${zahl(s.spieler[0].chips + s.spieler[0].topf)} Chips`,
      groesse() {
        if (!st) return;
        zeichne({ sofort: true });
        if (!uhr && !(k.lernt && dran())) weiterMachen();
      },
      beende() { clearTimeout(uhr); uhr = 0; },
      tipp() {
        if (!dran()) return;
        const s = sichtVon(st, 0), m = moeglich(st, 0), c = chance(s, 600), von10 = Math.round(c * 10), preis = m.zuZahlen / (topf(st) + m.zuZahlen), a = denke(s, 2);
        const was = a.art === 'erhoehen' ? (st.hoch ? 'Erhöhen' : 'Setzen') : a.art === 'mit' ? (m.zuZahlen ? 'Mitgehen' : 'Schieben') : 'Aussteigen';
        const warum = a.art === 'erhoehen' ? 'Dein Blatt ist stark, die anderen sollen zahlen.' : !m.zuZahlen ? 'Das kostet nichts.' : a.art === 'mit' ? 'Dafür ist der Preis in Ordnung.' : `Für ${Math.round(preis * 100)} % vom Topf ist das zu wenig.`;
        hinweis = `<b>${was}</b><br>Du gewinnst ${von10 < 1 ? 'fast nie' : von10 > 9 ? 'fast immer' : `ungefähr ${von10} von 10 Mal`}. ${warum}`;
        k.klinge('klick');
        zeichne();
      },
      knopf(id) {
        if (!st) return;
        if (id === 'blaetter') {
          const lernt = k.lernt && k.darf({ art: 'blaetter' }, true);
          k.uebersicht(k.einst.stufe < 3 && !st.spieler[0].passt && st.spieler[0].h.length ? 9 - art(staerke(meinBlatt())) : -1);
          if (lernt) k.getan({ art: 'blaetter' });
        } else if (id === 'erhoehen' && !k.lernt) { waehlt = dran() && moeglich(st, 0).bis > 0; hinweis = ''; k.klinge('klick'); zeichne(); } else if (id === 'erhoehen') mach({ art: 'erhoehen', auf: 60 });
        else if (id === 'zurueck') { waehlt = false; k.klinge('klick'); zeichne(); } else if (id.startsWith('auf')) mach({ art: 'erhoehen', auf: Number(id.slice(3)) });
        else mach({ art: id });
      },
    };
  },
};
