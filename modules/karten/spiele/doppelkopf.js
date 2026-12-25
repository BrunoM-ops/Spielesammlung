// ============================================================
//  DOPPELKOPF gegen drei Computer – Tisch, Ablauf und Tutorial
//  Regeln und Denken stehen in doppelkopf-regeln.js.
//  Aktionen: { art: 'leg', karte } | 'normal' | 'hochzeit' | 'solo' | '<Solo-Art>' | 'ansage' | 'weiter'
// ============================================================

import { karte, kartenName as name52, FARBEN } from '../deck.js';
import { GEGNER } from '../gegner.js';
import { HOEHE } from '../tisch.js';
import {
  HAUSREGELN, UEBLICH, TRUMPF, erlaubteSoli, soloName, istSolo, tafel, erlaubt, fuehrt, neuePartie, teileAus, beginne, lege, raeume, hatHochzeit, schluessel,
  naechsteAnsage, sageAn, ansageName, sichtVon, denke, willAnsagen, wuensche, augen,
} from './doppelkopf-regeln.js';

const kartenName = (k) => name52(k % 52);

// ============================================================
//  TUTORIAL: die letzten vier Stiche eines Spiels
// ============================================================
const K = (f, w, zweite = false) => karte(['kreuz', 'pik', 'herz', 'karo'].indexOf(f), w) + (zweite ? 52 : 0);
const hand = (...h) => ({ h, punkte: 0, tat: '' });
const uebung = {
  regeln: UEBLICH, start: 0, runde: 1, phase: 'spiel', art: 'normal', alleine: -1, hochzeit: null, schweine: -1, super: -1, stich: [], letzter: null, nr: 8,
  spieler: [
    hand(K('kreuz', 1), K('karo', 9), K('karo', 1), K('kreuz', 12)), hand(K('kreuz', 9), K('karo', 11), K('pik', 13), K('herz', 12)),
    hand(K('kreuz', 13), K('kreuz', 12, true), K('pik', 1), K('karo', 13)), hand(K('kreuz', 10), K('karo', 10), K('pik', 9), K('kreuz', 11)),
  ],
  re: [true, false, true, false], offen: [null, null, null, null], fehlt: [[], [], [], []], angespielt: [0, 0, 0, 0], gespielt: [], versprochen: [false, false, false, false],
  augen: [40, 30, 45, 47], stiche: [2, 2, 2, 2], ereignisse: [], ansage: { re: 0, kontra: 0 }, dran: 0, schluss: null,
  drehbuch: [K('kreuz', 9), K('kreuz', 13), K('kreuz', 10), K('karo', 11), K('kreuz', 12, true), K('karo', 10), K('pik', 1), K('pik', 9), K('pik', 13), K('herz', 12), K('karo', 13), K('kreuz', 11)],
};
const legt = (k) => (a) => a.art === 'leg' && a.karte === k;

export default {
  id: 'doppelkopf', name: 'Doppelkopf', kurz: 'Zwei gegen zwei, aber wer mit wem?', symbol: [K('kreuz', 12), K('herz', 10), K('karo', 1)],
  stufen: [[1, 'Leicht', 'spielen einfach'], [2, 'Mittel', 'spielen überlegt'], [3, 'Schwer', 'denken voraus']],
  stufenText: {
    1: 'Die anderen machen öfter Fehler und sagen nichts an. Karten, die du legen darfst, stehen etwas hoch. Die Lampe hilft dir.',
    2: 'Die anderen spielen vernünftig und sagen auch mal Re, Kontra oder ein Solo an. Die Lampe hilft dir.',
    3: 'Die anderen merken sich alle Karten und rechnen aus, wer was haben könnte. Ohne Lampe.',
  },
  hausregeln: HAUSREGELN,
  regeln: (r) => {
    const paar = r.partner === 'damen' ? 'Kreuz-Dame' : 'Herz 10';
    const spitze = [r.schweinchen === 'super' ? `Superschweinchen (beide Karo ${r.neunen ? 9 : 10})` : '', r.schweinchen !== 'nein' ? 'Schweinchen (beide Karo-Asse)' : ''].filter(Boolean).map((x) => `${x}, `).join('');
    return [
      `<b>Karten:</b> Jede Karte gibt es zweimal, jeder bekommt ${r.neunen ? 12 : 10}. Gespielt wird zwei gegen zwei.`,
      `<b>Wer mit wem?</b> Wer eine ${paar} hat, gehört zu <b>Re</b>, die anderen beiden zu <b>Kontra</b>. Das ist geheim, bis jemand seine ${paar} legt oder etwas ansagt.`,
      '<b>Stich:</b> Jeder legt eine Karte, die stärkste gewinnt. Du musst dieselbe Sorte legen wie die erste Karte: Trumpf auf Trumpf, Kreuz auf Kreuz und so weiter. Hast du die Sorte nicht, darfst du alles legen.',
      `<b>Trumpf</b>, von stark nach schwach: ${spitze}Herz 10, alle Damen, alle Buben, dann Karo-Ass, 10, König${r.neunen ? ', 9' : ''}. Bei Damen und Buben gilt: Kreuz, Pik, Herz, Karo.`,
      `<b>Andere Karten:</b> Ass ist am stärksten, dann 10, König${r.neunen ? ', 9' : ''}. Bei zwei gleichen Karten gewinnt die erste${r.zweite ? ', nur bei der Herz 10 die zweite' : ''}.`,
      '<b>Augen:</b> Ass 11, 10 zählt 10, König 4, Dame 3, Bube 2, 9 zählt 0. Insgesamt sind es 240. Re gewinnt mit 121, Kontra mit 120.',
      '<b>Ansagen:</b> Mit „Re“ oder „Kontra“ sagst du, dass deine Partei gewinnt. Das gibt 2 Punkte extra, zeigt aber, wer du bist. Danach geht „Keine 90“, „Keine 60“, „Keine 30“ und „Schwarz“. Das geht nur am Anfang.',
      `<b>Punkte:</b> Gewonnen 1, dazu je 1, wenn die anderen unter 90, 60 oder 30 bleiben oder keinen Stich haben. Extrapunkte: gegen Re gewonnen („gegen die Alten“), ein Stich mit 40 Augen oder mehr („Doppelkopf“), ${r.schweinchen === 'nein' ? 'ein gefangenes Karo-Ass („Fuchs“)' : 'ein gefangenes Karo-Ass („Fuchs“), wenn es keine Schweinchen gibt'}${r.karlchen ? ', Kreuz-Bube gewinnt den letzten Stich („Karlchen“)' : ''}.`,
      `<b>Hochzeit:</b> Hast du beide ${paar === 'Herz 10' ? 'Herz 10' : 'Kreuz-Damen'}, sagst du Hochzeit. Wer von den anderen als Erster einen der ersten drei Stiche gewinnt, wird dein Partner. Du kannst auch still allein spielen.`,
      ...(erlaubteSoli(r).length ? [
        `<b>Solo:</b> Du spielst allein gegen alle drei und suchst dir die Trümpfe aus. Es zählt für dich dreifach, auch wenn du verlierst. Die erste Karte legt, wer ${r.soloVorn ? 'das Solo spielt' : 'ohnehin dran ist'}.`,
        `<b>Erlaubte Soli:</b> ${erlaubteSoli(r).map(([, n]) => n).join(', ')}. Beim Damen-, Buben- und Königs-Solo sind nur diese Bilder Trumpf, beim Damen-Buben-Solo beide. Bei Kreuz, Pik, Herz und Karo ist diese Farbe Trumpf, dazu Herz 10, Damen und Buben.`,
      ] : ['<b>Solo</b> gibt es nicht, nur die stille Hochzeit spielt man allein.']),
      ...(r.fuenf && r.neunen ? ['<b>Fünf Neunen:</b> Hat jemand fünf oder mehr, wird neu gegeben.'] : []),
      `<b>Partie:</b> Nach ${r.spiele} Spielen gewinnt, wer die meisten Punkte hat.`,
      '<b>Faire Gegner:</b> Die Computer sehen nur ihre eigenen Karten und was offen liegt. Bessere Karten bekommen sie nie.',
    ];
  },
  tutorial: [
    { lade: uebung, text: 'Willkommen beim Doppelkopf! Es spielen immer zwei gegen zwei. Wir üben mit den letzten vier Stichen eines Spiels.', zeige: [] },
    { text: 'Du hast eine Kreuz-Dame. Damit gehörst du zur Partei „Re“. Die zweite Kreuz-Dame hat dein Partner. Wer das ist, weißt du noch nicht.', zeige: [K('kreuz', 12)] },
    { text: 'Diese drei sind Trumpf: alle Damen, alle Buben, alle Karos und die Herz 10. Trumpf schlägt jede andere Karte.', zeige: [K('kreuz', 12), K('karo', 1), K('karo', 9)] },
    { text: 'Leg zuerst dein Kreuz-Ass. Wer Kreuz hat, muss jetzt auch Kreuz legen, und das Ass ist das stärkste.', zeige: [K('kreuz', 1)], erlaubt: legt(K('kreuz', 1)) },
    { text: 'Der Stich gehört dir, mit 25 Augen. Ass zählt 11, die 10 zählt 10, König 4, Dame 3, Bube 2. Leg jetzt deine kleinste Karte, die Karo 9.', zeige: [K('karo', 9)], erlaubt: legt(K('karo', 9)) },
    { text: 'Tara hat die andere Kreuz-Dame gelegt, sie ist also deine Partnerin! Jetzt spielt sie Pik-Ass. Du hast kein Pik und darfst alles legen. Leg dein Karo-Ass, den „Fuchs“.', zeige: [K('karo', 1)], erlaubt: legt(K('karo', 1)) },
    { text: 'Der Fuchs ist 11 Augen wert und sicher zu Hause. Wenn ihn die anderen fangen, bekommen sie einen Extrapunkt. Jetzt deine Kreuz-Dame!', zeige: [K('kreuz', 12)], erlaubt: legt(K('kreuz', 12)) },
    { text: 'Gewonnen! Du und Tara habt zusammen mehr als 120 von 240 Augen, und die anderen sind sogar unter 90. Das gibt zwei Punkte.' },
    { text: 'Im echten Spiel hast du zwölf Karten und kannst am Anfang „Re“ oder „Kontra“ ansagen. Alles Weitere steht unter Regeln. Viel Spaß!' },
  ],

  erstelle(k) {
    let st = null, uhr = 0, hinweis = '', lage = null, waehltSolo = false, zeigtStich = false;
    const dran = () => st.phase === 'spiel' && st.dran === 0;
    const wer = (i) => (i === 0 ? 'Du' : GEGNER[i - 1].name);
    const reTon = (re) => `<span class="partei ${re ? 're' : 'kontra'}">${re ? 'Re' : 'Kontra'}</span>`;

    /** Trümpfe links (stark zuerst), dann die Farben */
    function sortiert(h) {
      const { typ, rang } = tafel(st), wo = (x) => (typ[x] === TRUMPF ? -1 : typ[x]);
      return [...h].sort((a, b) => wo(a) - wo(b) || rang[b] - rang[a] || a % 52 - b % 52 || a - b);
    }

    // ---------- Anzeige ----------
    function zeichne(mehr = {}) {
      const { clientWidth: b, clientHeight: hoehe } = k.tisch.el, h = hoehe - 78, liste = [], eng = b < 1000;
      const w = Math.floor(Math.min(b / 7, (h - 150) / 3.55, 142)), g = Math.floor(w * 0.5), seite = Math.min(b * 0.02, 20);
      const auf = st.phase === 'runde', frei = dran() ? erlaubt(st, st.spieler[0].h) : [], hilft = dran() && (k.lernt || k.einst.stufe === 1);
      const yHand = h - w * HOEHE - 4, yOben = 6, yMitte = (yOben + g * HOEHE + 14 + yHand - 52) / 2;     // Mittelpunkt des Stichs
      const ySeite = Math.max(yOben + 34, eng ? yMitte - w * 1.75 : yMitte - g * HOEHE * 0.9);
      lage = { w, yHand };
      const hin = (id, offen, x, y, breite, z, griff, mehrDaten = {}) => liste.push({ id, karte: id % 52, offen, x, y, w: breite, z, griff, vonX: b / 2 - w / 2, vonY: yMitte - w * 0.7, ...mehrDaten });

      const eigene = st.spieler[0], meine = sortiert(eigene.h);
      const abstand = Math.min(w * 1.04, (b - 2 * seite - w) / Math.max(1, meine.length - 1)), x0 = b / 2 - (w + abstand * (meine.length - 1)) / 2;
      meine.forEach((id, i) => hin(id, true, x0 + i * abstand, yHand - (hilft && frei.length < meine.length && frei.includes(id) ? 16 : 0), w, 100 + i, dran(), { verzug: mehr.austeilen ? i * 0.07 : 0 }));

      const orte = [], schritt = Math.min(g * 0.24, b * 0.016);
      st.spieler.forEach((s, p) => {
        if (!p) return;
        const breit = s.h.length ? g + schritt * (s.h.length - 1) : 0;
        const x = p === 1 ? seite : p === 3 ? b - seite - breit : b / 2 - breit / 2, y = p === 2 ? yOben : ySeite;
        orte[p] = { x, y, breit };
        s.h.forEach((id, i) => hin(id, false, x + i * schritt, y, g, 20 * p + i, false, { verzug: mehr.austeilen ? i * 0.07 + p * 0.02 : 0 }));
      });
      // Der Stich liegt als Kreuz in der Mitte, jede Karte vor ihrem Spieler
      const dx = w * 0.8, dy = w * 0.32, ort = [[0, dy], [-dx, 0], [0, -dy], [dx, 0]];
      const gelegt = zeigtStich && st.letzter ? st.letzter.karten.map((id, i) => ({ k: id, p: st.letzter.plaetze[i] })) : st.stich;
      gelegt.forEach(({ p, k: id }, i) => hin(id, true, b / 2 - w / 2 + ort[p][0], yMitte - w * HOEHE / 2 + ort[p][1], w, 200 + i, false));
      k.tisch.zeige(liste, [], mehr);
      k.tisch.leuchte(st.phase === 'stich' && st.stich.length ? [fuehrt(st).k] : []);

      let extra = '';
      st.spieler.forEach((s, p) => {
        if (!p) return;
        const o = orte[p], G = GEGNER[p - 1], d = st.schluss?.dazu[p];
        const x = p === 2 ? (o.breit ? o.x + o.breit + 10 : b / 2 - 70) : p === 1 ? seite : b - seite, y = p === 2 ? yOben + 2 : ySeite + g * HOEHE + 8;
        const text = auf ? `${d >= 0 ? '+' : '−'}${Math.abs(d)} ${Math.abs(d) === 1 ? 'Punkt' : 'Punkte'}` : st.phase === 'spiel' && st.dran === p && s.denkt ? 'überlegt …' : s.tat || `${st.stiche[p]} ${st.stiche[p] === 1 ? 'Stich' : 'Stiche'}`;
        extra += `<div class="mitspieler${st.phase === 'spiel' && st.dran === p ? ' dran' : ''}${p === 3 ? ' rechts' : ''}" style="left:${x}px;top:${y}px">
          <span class="avatar" style="--farbe:${G.farbe}">${G.symbol}</span><span><b>${G.name}</b> <span class="stand">${s.punkte} P.</span> ${st.offen[p] === null ? '' : reTon(st.offen[p])}<small>${text}</small></span></div>`;
      });
      const partei = st.phase === 'vorbehalt' ? '' : reTon(st.re[0]);
      extra += `<div class="blatt-info${dran() ? ' dran' : ''}${auf ? (st.schluss.dazu[0] > 0 ? ' sieg' : st.schluss.dazu[0] < 0 ? ' verloren' : '') : ''}" style="left:${b / 2}px;top:${yHand - 36}px;padding-left:12px"><b>${dran() ? 'Du bist dran' : 'Du'}</b>${partei}<span>${st.stiche[0]} ${st.stiche[0] === 1 ? 'Stich' : 'Stiche'}</span></div>`;
      if (auf) extra += abrechnung(b, h);
      else if (hinweis) extra += `<div class="einsatz rat" style="left:${b / 2}px;top:${st.phase === 'vorbehalt' ? yMitte : yHand - 88}px">${hinweis}</div>`;
      k.auflage(extra);
      const art = st.art === 'normal' ? '' : st.art === 'hochzeit' ? 'Hochzeit' : soloName(st.art);
      k.werte([['Punkte', eigene.punkte], ['Spiel', k.lernt ? 'Übung' : `${st.runde}/${st.regeln.spiele}`], ...(art ? [['Art', art]] : [])]);
      k.tippMoeglich((dran() || st.phase === 'vorbehalt') && !k.lernt && k.einst.stufe < 3);
      knoepfe();
    }

    function knoepfe() {
      if (k.lernt) { k.knoepfe([]); return; }
      if (st.phase === 'runde') { k.knoepfe([{ id: 'weiter', text: st.runde >= st.regeln.spiele ? 'Zum Ergebnis' : 'Nächstes Spiel', haupt: true }]); return; }
      if (st.phase === 'vorbehalt') {
        const paar = hatHochzeit(st, 0);
        k.knoepfe(waehltSolo ? [...erlaubteSoli(st.regeln).map(([id, text]) => ({ id, text: text.replace('Königs-Solo', 'Könige').replace('-Solo', '') })), { id: 'zurueck', text: '← Zurück' }]
          : [...(paar ? [{ id: 'hochzeit', text: 'Hochzeit', haupt: true }] : []), { id: 'normal', text: paar ? 'Still allein spielen' : 'Normal spielen', haupt: !paar }, ...(erlaubteSoli(st.regeln).length ? [{ id: 'solo', text: 'Solo …' }] : [])]);
        return;
      }
      const a = dran() ? naechsteAnsage(st, 0, st.spieler[0].h.length) : 0;
      k.knoepfe([...(a ? [{ id: 'ansage', text: `${ansageName(a, st.re[0])} ansagen` }] : []), { id: 'letzter', text: zeigtStich ? 'Zurück zum Spiel' : 'Letzter Stich', aus: !st.letzter || !dran() }]);
    }

    function abrechnung(b, h) {
      const s = st.schluss, zeilen = s.posten.map(([t, n]) => `<span>${t}</span><span>${n}</span>`);
      const besser = s.wert >= 0 ? 're' : 'kontra';
      for (const [t, partei] of s.extra) zeilen.push(`<span>${t} (${partei === 're' ? 'Re' : 'Kontra'})</span><span>${partei === (s.sieger ?? besser) ? '+1' : '−1'}</span>`);
      const team = (re) => st.re.map((r, i) => (r === re ? wer(i) : '')).filter(Boolean).join(' und ');
      const wertung = (s.sieger ?? besser) === 're' ? s.wert : -s.wert;
      return `<div class="einsatz rat" style="left:${b / 2}px;top:${h * 0.4}px"><b>${s.sieger ? `${s.sieger === 're' ? 'Re' : 'Kontra'} gewinnt mit ${s.augen[s.sieger]} Augen` : 'Beide haben zu viel angesagt'}</b><br>
        Re: ${team(true)} · Kontra: ${team(false)}
        <div class="abrechnung">${zeilen.join('')}<span class="summe-zeile">Zusammen${s.solo ? ' (Solo zählt dreifach)' : ''}</span><span class="summe-zeile">${String(wertung).replace('-', '−')}</span></div></div>`;
    }

    // ---------- Ablauf ----------
    function fange(wunsch) {
      const alle = [wunsch, ...[1, 2, 3].map((p) => wuensche(st, p, k.einst.stufe))];
      beginne(st, alle);
      hinweis = '';
      waehltSolo = false;
      const meldungen = [];
      if (istSolo(st.art)) meldungen.push([`${soloName(st.art)}!`, st.alleine ? `${wer(st.alleine)} spielt allein gegen euch.` : 'Du spielst allein gegen alle drei.']);
      else if (st.hochzeit) meldungen.push(['Hochzeit!', `${wer(st.hochzeit.wer)} ${st.hochzeit.wer ? 'sucht' : 'suchst'} einen Partner: den ersten Stich eines anderen.`]);
      if (st.schweine >= 0) meldungen.push(['Schweinchen!', `${wer(st.schweine)} ${st.schweine ? 'hat' : 'hast'} beide Karo-Asse.${st.super >= 0 ? ` ${wer(st.super)} ${st.super ? 'hat' : 'hast'} Superschweinchen!` : ''}`]);
      meldungen.forEach(([t, klein], i) => setTimeout(() => { if (st && k.laeuft()) k.melde(t, klein, 2.2); }, i * 2300));
      if (meldungen.length) k.klinge('gewinn');
      zeichne();
      k.merke();
      clearTimeout(uhr);
      uhr = setTimeout(weiterMachen, 500 + meldungen.length * 2300);
    }

    function ansagen(p) {
      const text = sageAn(st, p);
      st.spieler[p].tat = `sagt ${text}!`;
      k.klinge('klopfen');
      k.melde(`${p ? `${wer(p)}: ` : ''}${text}!`, '', 1.7);
    }

    function legeKarte(id) {
      const p = st.dran;
      if (!st.stich.length) for (const s of st.spieler) s.tat = '';
      lege(st, id);
      hinweis = '';
      zeigtStich = false;
      delete st.spieler[p].denkt;
      k.klinge('legen');
      zeichne();
      k.merke();
      weiterMachen();
    }

    function stichWeg() {
      const vorher = { klaerung: st.hochzeit?.klaerung }, plaetze = st.stich.map((x) => x.p), punkte = st.ereignisse.length;
      raeume(st);
      st.letzter.plaetze = plaetze;
      const { wer: held, augen: a } = st.letzter;
      for (const s of st.spieler) s.tat = '';
      st.spieler[held].tat = `bekommt ${a} Augen`;
      k.klinge(held === 0 ? 'ablage' : 'karte');
      if (st.hochzeit && st.hochzeit.klaerung && !vorher.klaerung) k.melde(st.alleine >= 0 ? `${wer(st.alleine)} ${st.alleine ? 'spielt' : 'spielst'} allein` : `${wer(held)} ${held ? 'ist' : 'bist'} der Partner`, 'Die Hochzeit ist geklärt.', 2);
      else if (st.ereignisse.length > punkte && st.ereignisse.at(-1).art === 'doppelkopf') k.melde('Doppelkopf!', `${a} Augen in einem Stich.`, 1.8);
      if (st.phase === 'runde') k.klinge(st.schluss.dazu[0] > 0 ? 'gewinn' : 'nein');
      zeichne();
      k.merke();
      if (k.lernt) { if (st.dran === 0 || st.phase === 'runde') k.weiterLernen(); else weiterMachen(); } else weiterMachen();
    }

    /** Fertigen Stich abräumen oder den nächsten Computer spielen lassen. */
    function weiterMachen() {
      clearTimeout(uhr);
      uhr = 0;
      if (!st || st.phase === 'runde' || st.phase === 'vorbehalt') return;
      const spaeter = (tun, zeit) => { uhr = setTimeout(() => { uhr = 0; if (k.laeuft()) tun(); }, zeit); };   // Pause: geht in groesse() weiter
      if (st.phase === 'stich') { spaeter(stichWeg, k.lernt ? 2000 : 1500); return; }
      if (st.dran === 0) { zeichne(); if (k.lernt) k.weiterLernen(); return; }
      const p = st.dran;
      st.spieler[p].denkt = true;
      zeichne();
      spaeter(() => {
        if (k.lernt) { legeKarte(st.drehbuch.shift()); return; }
        const stufe = k.einst.stufe, a = naechsteAnsage(st, p, st.spieler[p].h.length);
        if (a && willAnsagen(sichtVon(st, p), stufe, a)) {
          ansagen(p);
          zeichne();
          k.merke();
          spaeter(() => legeKarte(denke(sichtVon(st, p), stufe)), 1500);
          return;
        }
        legeKarte(denke(sichtVon(st, p), stufe));
      }, 950);
    }

    function warumNicht() {
      const muss = tafel(st).typ[st.stich[0].k];
      return `Du musst ${muss === TRUMPF ? 'Trumpf' : FARBEN[muss].name} legen, weil du noch ${muss === TRUMPF ? 'welchen' : 'welches'} hast.`;
    }

    function mach(a) {
      if (!st || !k.darf(a)) return;
      if (a.art === 'weiter') { if (st.phase === 'runde') { if (st.runde >= st.regeln.spiele) schluss(); else runde(); } return; }
      if (a.art === 'ansage') {
        if (!dran() || !naechsteAnsage(st, 0, st.spieler[0].h.length)) return;
        ansagen(0);
        zeichne();
        k.merke();
        return;
      }
      if (a.art !== 'leg' || !dran()) return;
      if (!erlaubt(st, st.spieler[0].h).includes(a.karte)) {
        k.klinge('nein');
        k.tisch.wackle([a.karte]);
        hinweis = warumNicht();
        zeichne();
        return;
      }
      const lernt = k.lernt;
      if (lernt) k.getan(a, true);
      legeKarte(a.karte);
    }

    function runde() {
      teileAus(st);
      hinweis = '';
      waehltSolo = false;
      zeigtStich = false;
      k.tisch.leer();
      k.klinge('mischen');
      if (st.neuGegeben) k.melde('Neu gegeben', 'Jemand hatte fünf Neunen.', 1.8);
      frage();
      zeichne({ austeilen: true });
      k.merke();
    }
    function frage() {
      const paar = hatHochzeit(st, 0), s = schluessel(st.regeln);
      const meine = st.spieler[0].h.some((x) => x % 52 === s);
      hinweis = waehltSolo ? 'Was soll Trumpf sein? Du spielst allein gegen alle drei.'
        : paar ? `<b>Du hast beide ${s === karte(2, 10) ? 'Herz 10' : 'Kreuz-Damen'}!</b><br>Bei einer Hochzeit suchst du dir einen Partner.`
          : `Du ${meine ? `hast eine ${kartenName(s)} und gehörst zu <b>Re</b>` : `gehörst zu <b>Kontra</b>`}. ${st.start ? `${wer(st.start)} fängt an.` : 'Du fängst an.'}`;
    }

    function schluss() {
      const p = st.spieler.map((s) => s.punkte), platz = 1 + p.filter((x) => x > p[0]).length, sieg = platz === 1, runden = st.runde;
      k.vergiss();
      st = null;
      k.klinge(sieg ? 'sieg' : 'verloren');
      k.ende({
        sieg, titel: sieg ? 'Du hast gewonnen!' : `Platz ${platz} von 4`, sterne: sieg ? k.einst.stufe : 0,
        text: p.map((x, i) => [x, wer(i)]).sort((x, y) => y[0] - x[0]).map(([x, n]) => `${n}: ${String(x).replace('-', '−')}`).join(' · '),
        zahlen: [[String(p[0]).replace('-', '−'), 'Punkte'], [runden, 'Spiele']],
      });
    }

    const eigen = (id) => st.spieler[0].h.includes(id);
    return {
      neu() { clearTimeout(uhr); st = neuePartie(k.einst.regeln); runde(); },
      lade(daten) {
        clearTimeout(uhr);
        uhr = 0;
        k.tisch.leer();
        st = JSON.parse(JSON.stringify(daten.st));
        hinweis = '';
        waehltSolo = false;
        zeigtStich = false;
        if (st.phase === 'vorbehalt') frage();
        zeichne({ sofort: true });
        if (!k.lernt) weiterMachen();
      },
      merke: () => (st ? { st } : null),
      kurz: ({ st: s }) => `Spiel ${s.runde} von ${s.regeln.spiele}, ${s.spieler[0].punkte} Punkte`,
      groesse() {
        if (!st) return;
        zeichne({ sofort: true });
        if (!uhr && !k.lernt) weiterMachen();
      },
      beende() { clearTimeout(uhr); uhr = 0; },
      tipp() {
        if (st.phase === 'vorbehalt') {
          const w = wuensche(st, 0, 3);
          hinweis = istSolo(w) ? `<b>${soloName(w)}:</b> Dein Blatt sieht stark genug aus.` : w === 'hochzeit' ? '<b>Hochzeit:</b> Zu zweit ist es leichter.' : '<b>Normal spielen:</b> Für ein Solo reicht es nicht sicher.';
          zeichne();
          return;
        }
        if (!dran()) return;
        zeigtStich = false;
        const s = sichtVon(st, 0), a = naechsteAnsage(st, 0, s.h.length), id = denke(s, 3);
        const vorn = st.stich.length ? fuehrt(st) : null, freund = vorn && vorn.p && st.offen[vorn.p] === st.re[0];
        const liegt = st.stich.reduce((x, y) => x + augen(y.k), 0);
        const sticht = !vorn || (() => { const t = { ...st, stich: [...st.stich, { p: 0, k: id }] }; return fuehrt(t).k === id; })();
        const warum = !vorn ? 'damit fängst du gut an' : sticht ? (liegt >= 8 ? `im Stich liegen schon ${liegt} Augen` : 'damit liegst du vorn') : freund ? 'der Stich gehört wohl deinem Partner' : 'der Stich lohnt sich für dich nicht';
        hinweis = `<b>${kartenName(id)}</b> legen, ${warum}${a && willAnsagen(s, 3, a) ? `. Du könntest auch <b>${ansageName(a, st.re[0])}</b> ansagen!` : ''}`;
        zeichne();
        k.tisch.leuchte([id]);
      },
      knopf(id) {
        if (!st) return;
        if (st.phase === 'vorbehalt') {
          if (id === 'solo' || id === 'zurueck') { waehltSolo = id === 'solo'; k.klinge('klick'); frage(); zeichne(); } else if (id === 'normal' || (id === 'hochzeit' && hatHochzeit(st, 0)) || erlaubteSoli(st.regeln).some(([a]) => a === id)) { k.klinge('klick'); fange(id); }
        } else if (id === 'letzter') { if (dran() && st.letzter) { zeigtStich = !zeigtStich; k.klinge('karte'); zeichne(); } } else mach({ art: id });
      },
      tippe(id) {
        if (id === null || !dran()) return;
        if (eigen(id)) mach({ art: 'leg', karte: id });
      },
      greife: (id) => (dran() && eigen(id) ? [id] : null),
      lege(ids, p) {
        if (dran() && eigen(ids[0]) && p.y < lage.yHand - lage.w * 0.1) mach({ art: 'leg', karte: ids[0] });
      },
    };
  },
};
