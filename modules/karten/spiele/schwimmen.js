// ============================================================
//  SCHWIMMEN (31, Schnauz) gegen drei Computergegner
//
//  Stand: { spieler: [{ h: [3 Karten], leben }], mitte, stapel, weg, dran, start, klopfer,
//           schieber, zugNr, phase: 'spiel' | 'runde', gezeigt: [[Karten, die jeder offen genommen hat]] }
//    leben 3…1 = Leben, 0 = schwimmt, -1 = ausgeschieden. Platz 0 ist der Mensch.
//  Aktionen: { art: 'tausch', i, j } (Handkarte i gegen Tischkarte j) | 'alle' | 'schieben' | 'klopfen' | 'weiter'
// ============================================================

import { mische, farbe, wert, karte, kartenName } from '../deck.js';
import { GEGNER } from '../gegner.js';
import { HOEHE } from '../tisch.js';

const KARTEN = Array.from({ length: 52 }, (_, i) => i).filter((k) => wert(k) >= 7 || wert(k) === 1);
const zaehlt = (k) => (wert(k) === 1 ? 11 : Math.min(10, wert(k)));

/** Punkte von drei Karten: beste Farbe zusammengezählt, drei Gleiche = 30,5. */
export function punkte(h) {
  if (wert(h[0]) === wert(h[1]) && wert(h[1]) === wert(h[2])) return 30.5;
  const s = [0, 0, 0, 0];
  for (const k of h) s[farbe(k)] += zaehlt(k);
  return Math.max(...s);
}
const feuer = (h) => h.every((k) => wert(k) === 1);
const zeig = (p) => String(p).replace('.', ',');
const ersetzt = (liste, i, k) => liste.map((x, n) => (n === i ? k : x));

// ============================================================
//  DENKEN
//  sicht = { hand, mitte, gezeigt (offen genommene Karten der anderen), klopfer (ja/nein),
//            zugNr, naechster (Platz in gezeigt) } – mehr weiß kein Computer.
// ============================================================
const zufall = () => Math.random();

function moeglich(hand, mitte) {
  const z = [{ a: null, hand, mitte }];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) z.push({ a: { art: 'tausch', i, j }, hand: ersetzt(hand, i, mitte[j]), mitte: ersetzt(mitte, j, hand[i]) });
  z.push({ a: { art: 'alle' }, hand: mitte, mitte: hand });
  return z;
}
/** Wie gut wird das Blatt im Schnitt, wenn noch eine unbekannte Karte zur Wahl kommt? */
function aussicht(hand, unbekannt) {
  const jetzt = punkte(hand);
  let summe = 0;
  for (const k of unbekannt) summe += Math.max(jetzt, punkte([k, hand[1], hand[2]]), punkte([hand[0], k, hand[2]]), punkte([hand[0], hand[1], k]));
  return unbekannt.length ? summe / unbekannt.length : jetzt;
}
/** Wie oft habe ich nicht das schlechteste Blatt, wenn jeder andere noch einmal dran ist? */
function sicherheit(hand, mitte, gezeigt, unbekannt) {
  const ich = punkte(hand);
  let gut = 0;
  const runden = 80;
  for (let n = 0; n < runden; n++) {
    const rest = [...unbekannt];
    const zieh = () => rest.splice(Math.floor(zufall() * rest.length), 1)[0];
    let tisch = mitte, kleinste = 99;
    for (const g of gezeigt) {
      const h = [...g];
      while (h.length < 3 && rest.length) h.push(zieh());
      if (h.length < 3) continue;
      const bester = moeglich(h, tisch).reduce((a, b) => (punkte(b.hand) > punkte(a.hand) ? b : a));
      tisch = bester.mitte;
      kleinste = Math.min(kleinste, punkte(bester.hand));
    }
    if (ich > kleinste) gut++;
  }
  return gut / runden;
}

export function denke(sicht, stufe) {
  const { hand, mitte, gezeigt, klopfer, zugNr, naechster } = sicht;
  const bekannt = new Set([...hand, ...mitte, ...(stufe === 3 ? gezeigt.flat() : [])]);
  const unbekannt = KARTEN.filter((k) => !bekannt.has(k));
  const gewicht = klopfer ? 0 : { 1: 0, 2: 0.35, 3: 0.5 }[stufe];
  const gut = (z) => {
    let w = (1 - gewicht) * punkte(z.hand) + (gewicht ? gewicht * aussicht(z.hand, unbekannt) : 0);
    // Profis lassen dem Nächsten nichts liegen, was zu seinen offen genommenen Karten passt
    if (stufe === 3) for (const k of z.mitte) { const n = (gezeigt[naechster] ?? []).filter((x) => farbe(x) === farbe(k)).length; if (n >= 2) w -= zaehlt(k) * 0.09; }
    return w;
  };
  const alle = moeglich(hand, mitte).map((z) => ({ ...z, w: gut(z) })).sort((a, b) => b.w - a.w);
  let bester = alle[0];
  // Anfänger übersehen oft den besten Zug, Fortgeschrittene ab und zu
  if (zufall() < { 1: 0.45, 2: 0.2, 3: 0 }[stufe]) bester = alle[1 + Math.floor(zufall() * 3)];
  const bleibt = alle.find((z) => !z.a);
  if (!klopfer) {
    const p = punkte(hand), runde = Math.floor(zugNr / 4);
    // Wer klopft, tauscht nicht mehr. Es zählt also das Blatt, wie es jetzt ist.
    // Dauert die Runde lange, werden alle mutiger, damit sie nicht ewig weitergeht.
    const klopfen = stufe === 3 ? p >= 17 - runde && (runde > 6 || bester.w - bleibt.w < 4) && sicherheit(hand, mitte, gezeigt, unbekannt) >= Math.max(0.7, 0.88 - runde * 0.03) - Math.max(0, runde - 6) * 0.1
      : p >= Math.max(20 - Math.max(0, runde - 6), (stufe === 2 ? 26 : 29) - runde * (stufe === 2 ? 1 : 1.5));
    if (klopfen) return { art: 'klopfen' };
  }
  return bester.a && bester.w > bleibt.w + 0.01 ? bester.a : { art: 'schieben' };
}

// ============================================================
//  ABLAUF (ohne Anzeige, damit man ihn auch so prüfen kann)
// ============================================================
const lebt = (s) => s.leben >= 0;
const naechsterPlatz = (st, i) => { let n = i; do n = (n + 1) % st.spieler.length; while (!lebt(st.spieler[n])); return n; };

export function neuePartie(anzahl = 4) {
  return { spieler: Array.from({ length: anzahl }, () => ({ h: [], leben: 3 })), start: Math.floor(zufall() * anzahl), runde: 0 };
}
export function teileAus(st) {
  const deck = mische(KARTEN);
  for (const s of st.spieler) { s.h = lebt(s) ? deck.splice(-3) : []; s.tat = ''; }
  Object.assign(st, { mitte: deck.splice(-3), stapel: deck, weg: [], dran: st.start, klopfer: -1, schieber: 0, zugNr: 0, phase: 'spiel', gezeigt: st.spieler.map(() => []), schluss: null });
  st.runde++;
  const sofort = st.spieler.findIndex((s) => lebt(s) && punkte(s.h) === 31);
  if (sofort >= 0) beendeRunde(st, sofort);
}
export function sichtVon(st, i) {
  const andere = [];
  for (let n = naechsterPlatz(st, i); n !== i; n = naechsterPlatz(st, n)) andere.push(n);
  return { hand: [...st.spieler[i].h], mitte: [...st.mitte], gezeigt: andere.map((n) => [...st.gezeigt[n]]), klopfer: st.klopfer >= 0, zugNr: st.zugNr, naechster: 0 };
}
export function ziehe(st, a) {
  const p = st.dran, s = st.spieler[p];
  if (a.art === 'tausch') {
    const gibt = s.h[a.i], nimmt = st.mitte[a.j];
    s.h = ersetzt(s.h, a.i, nimmt);
    st.mitte = ersetzt(st.mitte, a.j, gibt);
    st.gezeigt[p] = [...st.gezeigt[p].filter((k) => k !== gibt), nimmt];
    s.tat = `nimmt ${kartenName(nimmt)}`;
  } else if (a.art === 'alle') {
    [s.h, st.mitte] = [st.mitte, s.h];
    st.gezeigt[p] = [...s.h];
    s.tat = 'tauscht alle drei';
  } else if (a.art === 'klopfen') { st.klopfer = p; s.tat = 'klopft!'; } else s.tat = 'schiebt';
  st.schieber = a.art === 'schieben' ? st.schieber + 1 : 0;
  st.zugNr++;
  if (punkte(s.h) === 31 || feuer(s.h)) { beendeRunde(st, p); return; }
  st.dran = naechsterPlatz(st, p);
  if (st.dran === st.klopfer) { beendeRunde(st, -1); return; }
  if (st.klopfer < 0 && st.schieber >= st.spieler.filter(lebt).length) {
    // Alle haben geschoben: drei neue Karten in die Mitte
    if (st.stapel.length < 3) { st.stapel = mische([...st.weg, ...st.stapel]); st.weg = []; }
    st.weg.push(...st.mitte);
    st.mitte = st.stapel.splice(-3);
    st.schieber = 0;
    st.neu = true;
  }
}
/** wer: Platz, der mit 31 oder drei Assen sofort beendet hat, sonst -1 */
function beendeRunde(st, wer) {
  const da = st.spieler.map((s, i) => i).filter((i) => lebt(st.spieler[i]));
  const p = Object.fromEntries(da.map((i) => [i, punkte(st.spieler[i].h)]));
  const brennt = wer >= 0 && feuer(st.spieler[wer].h);
  const kleinste = Math.min(...da.map((i) => p[i]));
  let verlierer = brennt ? da.filter((i) => i !== wer) : da.filter((i) => p[i] === kleinste);
  // Haben alle gleich viel, verliert niemand
  if (verlierer.length === da.length) verlierer = [];
  for (const i of verlierer) st.spieler[i].leben--;
  st.phase = 'runde';
  st.schluss = { punkte: p, verlierer, wer, feuer: brennt };
  st.start = naechsterPlatz(st, st.start);
}
export const uebrig = (st) => st.spieler.map((s, i) => i).filter((i) => lebt(st.spieler[i]));

// ============================================================
//  TUTORIAL
// ============================================================
const K = (f, w) => karte(['kreuz', 'pik', 'herz', 'karo'].indexOf(f), w);
const uebung = {
  spieler: [
    { h: [K('herz', 13), K('herz', 8), K('kreuz', 9)], leben: 3, tat: '' },
    { h: [K('kreuz', 7), K('karo', 9), K('pik', 8)], leben: 3, tat: '' },
    { h: [K('karo', 13), K('karo', 7), K('pik', 10)], leben: 3, tat: '' },
    { h: [K('pik', 12), K('pik', 9), K('karo', 8)], leben: 3, tat: '' },
  ],
  mitte: [K('herz', 1), K('kreuz', 11), K('karo', 10)], stapel: [K('pik', 7), K('kreuz', 8), K('kreuz', 10), K('herz', 7)], weg: [],
  dran: 0, start: 0, klopfer: -1, schieber: 0, zugNr: 0, runde: 1, phase: 'spiel', gezeigt: [[], [], [], []], schluss: null,
};

export default {
  id: 'schwimmen', name: 'Schwimmen', kurz: 'Sammle 31 und klopf im richtigen Moment', symbol: [K('herz', 13), K('herz', 1), K('herz', 12)],
  stufen: [[1, 'Leicht', 'spielen drauflos'], [2, 'Mittel', 'denken mit'], [3, 'Schwer', 'merken sich alles']],
  stufenText: {
    1: 'Deine Gegner übersehen öfter mal einen guten Zug. Die Lampe hilft dir.',
    2: 'Deine Gegner tauschen vernünftig, machen aber ab und zu einen Fehler. Die Lampe hilft dir.',
    3: 'Deine Gegner merken sich, welche Karten genommen wurden, und rechnen ihre Chancen aus. Ohne Lampe.',
  },
  regeln: [
    '<b>Ziel:</b> Habe am Ende einer Runde nicht die wenigsten Punkte. Wer als Letzter übrig bleibt, gewinnt.',
    '<b>Punkte:</b> Es zählen nur Karten einer Farbe zusammen. Ass 11, König, Dame, Bube und 10 je 10, sonst die Zahl. Mehr als 31 geht nicht.',
    '<b>Drei Gleiche</b>, zum Beispiel drei Neunen, zählen 30,5.',
    '<b>Du bist dran:</b> Tausche eine Karte mit der Mitte, tausche alle drei, schiebe (nichts tun) oder klopfe. Zwei Karten tauschen geht nicht.',
    '<b>Klopfen:</b> Danach sind alle anderen noch genau einmal dran, dann wird aufgedeckt.',
    '<b>Schieben alle</b> nacheinander, kommen drei neue Karten in die Mitte.',
    '<b>31:</b> Wer 31 hat, beendet die Runde sofort. <b>Feuer</b> sind drei Asse: Dann verlieren alle anderen ein Leben.',
    '<b>Leben:</b> Jeder hat drei. Wer die wenigsten Punkte hat, verliert eins, bei Gleichstand alle, die gleich wenig haben. Ohne Leben „schwimmst“ du noch, beim nächsten Mal bist du raus.',
    '<b>Faire Gegner:</b> Die Computer sehen nur ihre eigenen Karten und die Mitte. Bessere Karten bekommen sie nie.',
  ],
  tutorial: [
    { lade: uebung, text: 'Willkommen bei Schwimmen! Du sammelst Karten in einer Farbe. Je mehr Punkte, desto besser. 31 ist das Höchste.', zeige: [K('herz', 13), K('herz', 8), K('kreuz', 9)] },
    { text: 'Du hast König und 8 in Herz, das sind 10 + 8 = 18 Punkte. Die Kreuz 9 zählt nicht mit. In der Mitte liegt das Herz-Ass, das ist 11 wert!', zeige: [K('herz', 1)] },
    { text: 'Tausche: Tippe erst auf deine Kreuz 9 und dann auf das Herz-Ass. Oder zieh die 9 einfach darauf.', zeige: [K('kreuz', 9), K('herz', 1)], erlaubt: (a) => a.art === 'tausch' && a.i === 2 && a.j === 0 },
    { text: 'Stark, 29 Punkte! Die anderen haben geschoben, also nichts getauscht. Mit so vielen Punkten lohnt es sich zu klopfen.', erlaubt: (a) => a.art === 'klopfen' },
    { text: 'Alle waren noch einmal dran, dann wurde aufgedeckt. Leo hat die wenigsten Punkte und verliert ein Leben.' },
    { text: 'Jeder hat drei Leben. Sind sie weg, schwimmst du noch eine Runde lang. Bleib als Letzter übrig, dann gewinnst du. Viel Spaß!' },
  ],

  erstelle(k) {
    let st = null, uhr = 0, wahl = null, hinweis = '';
    const dran = () => st.phase === 'spiel' && st.dran === 0;
    const wer = (i) => (i === 0 ? 'Du' : GEGNER[i - 1].name);
    const herzen = (n) => (n > 0 ? '♥'.repeat(n) + `<i>${'♥'.repeat(3 - n)}</i>` : n === 0 ? 'schwimmt' : 'raus');

    // ---------- Anzeige ----------
    let lage = null;
    function zeichne(mehr = {}) {
      const { clientWidth: b, clientHeight: hoehe } = k.tisch.el, h = hoehe - 78;
      const w = Math.floor(Math.min(b / 8.2, (h - 120) / 3.7, 150)), g = Math.floor(w * 0.64), liste = [];
      const auf = st.phase === 'runde';
      const yHand = h - w * HOEHE - 4, yOben = 6, yMitte = (yOben + g * HOEHE + yHand - 34) / 2 - w * HOEHE / 2 + 10;
      const abstand = w * 1.1;
      lage = { w, hand: [], mitte: [] };
      const seite = Math.min(b * 0.02, 20), breit = g * 1.9, xStapel = b / 2 - w / 2 - 2 * abstand - w * 0.05;
      // Im Hochformat ist neben dem Stapel kein Platz für die Namensschilder: dann sitzen Leo und Gina höher
      const eng = xStapel < seite + 190;
      const ySeite = Math.max(yOben + 34, eng ? yMitte + (w - g) * 0.7 - g * HOEHE - 72 : yMitte - g * 0.2);
      const orte = [null, { x: seite, y: ySeite }, { x: b / 2 - breit / 2, y: yOben }, { x: b - seite - breit, y: ySeite }];
      const leg = (id, offen, x, y, breite, z, griff, verzug) => liste.push({ id, karte: id, offen, x, y, w: breite, z, griff, verzug: mehr.austeilen ? verzug : 0, vonX: b / 2 - w / 2, vonY: yMitte });
      st.mitte.forEach((id, i) => { const x = b / 2 - w / 2 + (i - 1) * abstand; lage.mitte.push({ id, x, y: yMitte }); leg(id, true, x, yMitte, w, 10 + i, dran(), 1.1); });
      st.spieler.forEach((s, p) => s.h.forEach((id, i) => {
        if (p === 0) { const x = b / 2 - w / 2 + (i - 1) * abstand; lage.hand.push({ id, x, y: yHand }); leg(id, true, x, yHand, w, 20 + i, dran(), i * 0.3); } else leg(id, auf, orte[p].x + i * g * 0.45, orte[p].y, g, p * 30 + i, false, i * 0.3 + p * 0.07);
      }));
      // Zugedeckter Stapel neben der Mitte
      st.stapel.slice(-4).forEach((id, i) => leg(id, false, Math.max(xStapel, seite + breit + 8) + i * 1.5, yMitte + (w - g) * 0.7 - i * 1.5, g, i, false, 0));
      k.tisch.zeige(liste, [], mehr);
      k.tisch.leuchte(wahl === null ? [] : [wahl]);

      let extra = '';
      const s = st.schluss;
      st.spieler.forEach((sp, p) => {
        if (!p) return;
        const o = orte[p], G = GEGNER[p - 1], verliert = s?.verlierer.includes(p);
        const x = p === 2 ? o.x + breit + 10 : p === 1 ? o.x : o.x + breit, y = p === 2 ? o.y + 4 : o.y + g * HOEHE + 8;
        const text = !lebt(sp) && !verliert ? '' : auf ? (s.punkte[p] === undefined ? '' : `${zeig(s.punkte[p])} Punkte`) : st.dran === p ? (sp.denkt ? 'überlegt …' : sp.tat) : sp.tat;
        extra += `<div class="mitspieler${st.phase === 'spiel' && st.dran === p ? ' dran' : ''}${verliert ? ' verliert' : ''}${lebt(sp) ? '' : ' raus'}${p === 3 ? ' rechts' : ''}" style="left:${x}px;top:${y}px">
          <span class="avatar" style="--farbe:${G.farbe}">${G.symbol}</span><span><b>${G.name}</b> <em>${herzen(sp.leben)}</em><small>${text || '&nbsp;'}</small></span></div>`;
      });
      const eigene = st.spieler[0];
      if (eigene.h.length) {
        const p = punkte(eigene.h), zeige = auf || k.lernt || k.einst.stufe < 3;
        extra += `<div class="blatt-info${dran() ? ' dran' : ''}${s?.verlierer.includes(0) ? ' verloren' : ''}" style="left:${b / 2}px;top:${yHand - 24}px;padding-left:12px"><b>${dran() ? 'Du bist dran' : 'Du'}</b>${zeige ? `<span>${zeig(p)} Punkte</span>` : ''}</div>`;
      }
      if (hinweis) extra += `<div class="einsatz rat" style="left:${b / 2}px;top:${auf ? yMitte + w * HOEHE / 2 : yMitte - 26}px">${hinweis}</div>`;
      k.auflage(extra);
      k.werte([['Leben', eigene.leben > 0 ? '♥'.repeat(eigene.leben) : eigene.leben === 0 ? 'schwimmt' : 'raus'], ['Runde', st.runde]]);
      k.tippMoeglich(dran() && !k.lernt && k.einst.stufe < 3);
      if (auf) k.knoepfe(k.lernt ? [] : [{ id: 'weiter', text: eigene.leben < 0 || uebrig(st).length === 1 ? 'Zum Ergebnis' : 'Nächste Runde', haupt: true }]);
      else k.knoepfe([{ id: 'alle', text: 'Alle drei tauschen', aus: !dran() }, { id: 'schieben', text: 'Schieben', aus: !dran() }, { id: 'klopfen', text: 'Klopfen', haupt: true, aus: !dran() || st.klopfer >= 0 }]);
    }

    // ---------- Ablauf ----------
    function fuehreAus(a) {
      const p = st.dran;
      ziehe(st, a);
      wahl = null;
      hinweis = '';
      st.spieler[p].denkt = false;
      k.klinge(a.art === 'klopfen' ? 'klopfen' : a.art === 'schieben' ? 'legen' : 'karte');
      if (a.art === 'klopfen') k.melde(p ? `${wer(p)} klopft!` : 'Du klopfst!', 'Alle anderen sind noch einmal dran.', 1.8);
      if (st.neu) { delete st.neu; k.melde('Alle haben geschoben', 'Drei neue Karten für die Mitte.', 1.8); }
      if (st.phase === 'runde') zeigeSchluss();
      zeichne();
      k.merke();
      if (st.phase === 'spiel') weiterMachen();
    }

    function zeigeSchluss() {
      const { verlierer, wer: held, feuer: brennt } = st.schluss;
      const namen = verlierer.map((i) => (i ? GEGNER[i - 1].name : 'du')).join(', ').replace(/, ([^,]*)$/, ' und $1');
      const grund = brennt ? `<b>Feuer!</b> ${held ? `${wer(held)} hat` : 'Du hast'} drei Asse. ` : held >= 0 ? `<b>31!</b> ${held ? `${wer(held)} beendet` : 'Du beendest'} die Runde. ` : '';
      const raus = verlierer.filter((i) => st.spieler[i].leben < 0);
      hinweis = grund + (verlierer.length ? `${verlierer.length === 1 && !verlierer[0] ? 'Du verlierst' : `${namen[0].toUpperCase()}${namen.slice(1)} ${verlierer.length > 1 ? 'verlieren' : 'verliert'}`} ein Leben.` : 'Gleichstand, niemand verliert ein Leben.')
        + raus.map((i) => (i ? ` ${wer(i)} ist raus.` : ' Du bist raus.')).join('');
      k.klinge(verlierer.includes(0) ? 'nein' : 'gewinn');
    }

    /** Ist ein Computer dran, denkt er kurz nach und zieht. */
    function weiterMachen() {
      clearTimeout(uhr);
      uhr = 0;
      if (!st || st.phase !== 'spiel' || st.dran === 0) { if (k.lernt) k.weiterLernen(); return; }
      st.spieler[st.dran].denkt = true;
      zeichne();
      uhr = setTimeout(() => {
        uhr = 0;
        if (!k.laeuft()) return;                     // Pause: geht in groesse() weiter
        fuehreAus(k.lernt ? { art: 'schieben' } : denke(sichtVon(st, st.dran), k.einst.stufe));
        if (st.phase === 'runde' && k.lernt) k.weiterLernen();
      }, k.lernt ? 700 : 1300);
    }

    function mach(a) {
      if (!st || !k.darf(a)) return;
      if (a.art === 'weiter') {
        if (st.phase !== 'runde') return;
        hinweis = '';
        if (st.spieler[0].leben < 0 || uebrig(st).length === 1) { schluss(); return; }
        runde();
        return;
      }
      if (!dran() || (a.art === 'klopfen' && st.klopfer >= 0)) return;
      const lernt = k.lernt;
      fuehreAus(a);
      if (lernt) k.getan(a, true);
    }

    function runde() {
      teileAus(st);
      hinweis = '';
      wahl = null;
      k.tisch.leer();
      k.klinge('mischen');
      if (st.phase === 'runde') zeigeSchluss();
      zeichne({ austeilen: true });
      k.merke();
      if (st.phase === 'spiel') uhr = setTimeout(weiterMachen, 1500);
    }

    function schluss() {
      const sieg = st.spieler[0].leben >= 0, runden = st.runde, platz = uebrig(st).length + 1;
      k.vergiss();
      st = null;
      if (sieg) k.klinge('sieg'); else k.klinge('verloren');
      k.ende({
        sieg, titel: sieg ? 'Du hast gewonnen!' : 'Du bist raus!', sterne: sieg ? k.einst.stufe : 0,
        text: sieg ? 'Alle anderen sind untergegangen.' : `Du bist auf Platz ${platz} gekommen. Beim nächsten Mal klappt’s!`,
        zahlen: [[runden, runden === 1 ? 'Runde' : 'Runden']],
      });
    }

    const wo = (id) => {
      const i = st.spieler[0].h.indexOf(id), j = st.mitte.indexOf(id);
      return i >= 0 ? { i } : j >= 0 ? { j } : null;
    };
    const tausche = (a, b) => { if (a && b && (a.i ?? b.i) !== undefined && (a.j ?? b.j) !== undefined) mach({ art: 'tausch', i: a.i ?? b.i, j: a.j ?? b.j }); };

    return {
      neu() { clearTimeout(uhr); st = neuePartie(); runde(); },
      lade(daten) {
        clearTimeout(uhr);
        k.tisch.leer();
        st = JSON.parse(JSON.stringify(daten.st));
        wahl = null;
        hinweis = '';
        if (st.phase === 'runde') zeigeSchluss();
        zeichne({ sofort: true });
        if (!k.lernt) weiterMachen();
      },
      merke: () => (st ? { st } : null),
      kurz: ({ st: s }) => `Runde ${s.runde}`,
      groesse() {
        if (!st) return;
        zeichne({ sofort: true });
        if (!uhr && !k.lernt) weiterMachen();
      },
      beende() { clearTimeout(uhr); uhr = 0; },
      tipp() {
        if (!dran()) return;
        const a = denke(sichtVon(st, 0), 3), h = st.spieler[0].h;
        if (a.art === 'tausch') {
          hinweis = `<b>${kartenName(h[a.i])}</b> gegen <b>${kartenName(st.mitte[a.j])}</b> tauschen`;
          zeichne();
          k.tisch.leuchte([h[a.i], st.mitte[a.j]]);
          return;
        }
        hinweis = { alle: '<b>Alle drei tauschen:</b> Die Mitte ist besser als dein Blatt.', klopfen: '<b>Klopfen:</b> Dein Blatt ist wahrscheinlich nicht das schlechteste.', schieben: '<b>Schieben:</b> In der Mitte liegt nichts, was dir hilft.' }[a.art];
        zeichne();
      },
      knopf: (id) => mach({ art: id }),
      tippe(id) {
        if (id === null || !dran()) return;
        const o = wo(id);
        if (!o) return;
        const erste = wahl === null ? null : wo(wahl);
        if (wahl === id) wahl = null;
        else if (erste && (erste.i === undefined) !== (o.i === undefined)) { tausche(erste, o); return; }
        else wahl = id;
        k.klinge('legen');
        k.tisch.leuchte(wahl === null ? [] : [wahl]);
      },
      greife: (id) => (dran() && wo(id) ? [id] : null),
      lege(ids, p) {
        const o = wo(ids[0]);
        if (!o || !dran()) return;
        const ziele = o.i === undefined ? lage.hand : lage.mitte;
        const [d, id] = ziele.map((z) => [Math.hypot(p.x - z.x - lage.w / 2, p.y - z.y - lage.w * 0.5), z.id]).sort((a, b) => a[0] - b[0])[0];
        if (d < lage.w * 1.1) tausche(o, wo(id)); else k.klinge('nein');
      },
    };
  },
};
