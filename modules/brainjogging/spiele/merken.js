// ============================================================
//  BEREICH „MERKEN“ – Kurzzeit- und Arbeitsgedächtnis
// ============================================================

import { mischen, zufall, zahlenfeldHtml, verbindeZahlenfeld } from '../../../js/lernspiele/werkzeuge.js';
import { beiTipp, runden, zahl } from '../kontext.js';
import { feldTon } from '../klang.js';
import { BILDER, GESICHTER } from '../daten.js';

const reihe = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

// ---------- Memory ----------
function memory(k) {
  const paare = [4, 6, 6, 8, 8, 10, 10, 12, 12, 15][k.stufe - 1];
  const vorrat = k.stufe >= 7 && k.stufe % 2 ? GESICHTER : zufall(Object.values(BILDER)); // ähnliche Gesichter = schwerer
  const karten = mischen(mischen(vorrat).slice(0, paare).flatMap((b) => [b, b]));
  const spalten = { 8: 4, 12: 4, 16: 4, 20: 5, 24: 6, 30: 6 }[karten.length];
  k.wurzel.innerHTML = `<div class="raster memory" style="--s:${spalten};--z:${karten.length / spalten}">
    ${reihe(karten.length, (i) => `<button type="button" class="feld karte-zu" data-i="${i}" aria-label="Karte ${i + 1}"></button>`)}</div>`;
  const felder = [...k.wurzel.querySelectorAll('.feld')];
  let offen = [], zuege = 0, gefunden = 0, gesperrt = false;
  const zeigeStand = () => k.oben(`Paare ${gefunden}/${paare}`, '', `Züge ${zuege}`);
  zeigeStand();
  beiTipp(k.wurzel, '.feld', async (b) => {
    if (gesperrt || !b.classList.contains('karte-zu')) return;
    b.classList.remove('karte-zu');
    b.textContent = karten[b.dataset.i];
    k.tick();
    offen.push(b);
    if (offen.length < 2) return;
    zuege++;
    const [x, y] = offen;
    offen = [];
    if (karten[x.dataset.i] === karten[y.dataset.i]) {
      gefunden++;
      x.classList.add('gut'); y.classList.add('gut');
      k.gut(); zeigeStand();
      if (gefunden === paare) {
        await k.warte(700);
        // Bis zum 1,8-Fachen der Paare ist sehr gut
        k.fertig({ quote: Math.max(0.4, 1 - (zuege / paare - 1.8) * 0.35), werte: [[zuege, 'Züge'], [paare, 'Paare']] });
      }
      return;
    }
    zeigeStand();
    gesperrt = true;
    await k.warte(900);
    for (const f of [x, y]) { f.classList.add('karte-zu'); f.textContent = ''; }
    gesperrt = false;
  });
  k.fokus = felder[0];
}

// ---------- Zahlen merken ----------
function zahlenreihe(k) {
  runden(k, 5, async (i) => {
    const rueckwaerts = k.stufe >= 4 && i >= 3;
    const laenge = 3 + Math.floor((k.stufe - 1) / 2) + (i >= 2 && !rueckwaerts ? 1 : 0);
    const folge = [];
    while (folge.length < laenge) { const z = zahl(1, 9); if (z !== folge.at(-1)) folge.push(z); }
    k.tasten(null);
    k.wurzel.innerHTML = `<p class="hilfe-text">Merke dir die Zahlen!</p><div class="aufgabe"><span class="ziffer">&nbsp;</span></div>`;
    const anzeige = k.wurzel.querySelector('.ziffer');
    await k.warte(700);
    for (const z of folge) {
      anzeige.textContent = z; k.tick();
      await k.warte(850 - k.stufe * 25);
      anzeige.innerHTML = '&nbsp;';
      await k.warte(180);
    }
    const ziel = (rueckwaerts ? [...folge].reverse() : folge).join('');
    k.wurzel.innerHTML = `<p class="hilfe-text">${rueckwaerts ? 'Tippe sie <b>rückwärts</b> ein!' : 'Tippe sie in der gleichen Reihenfolge ein!'}</p>
      <div class="aufgabe mittel"><span class="eingabe"></span></div>${zahlenfeldHtml()}`;
    const feld = k.wurzel.querySelector('.aufgabe'), aus = k.wurzel.querySelector('.eingabe');
    return new Promise((fertig) => {
      let ein = '', zu = false;
      const zeige = () => { aus.textContent = ein.padEnd(laenge, '·').split('').join(' '); };
      const pruefe = async () => {
        if (zu || ein.length < laenge) return;
        zu = true;
        const ok = ein === ziel;
        if (ok) { feld.classList.add('richtig'); k.gut(); } else {
          feld.classList.add('falsch'); k.schlecht();
          feld.insertAdjacentHTML('beforeend', `<span class="loesung">${ziel.split('').join(' ')}</span>`);
        }
        await k.warte(ok ? 700 : 1800);
        fertig(ok);
      };
      const handler = {
        ziffer(z) { if (!zu && ein.length < laenge) { ein += z; zeige(); pruefe(); } },
        loeschen() { if (!zu) { ein = ein.slice(0, -1); zeige(); } },
        ok: pruefe,
      };
      verbindeZahlenfeld(k.wurzel.querySelector('.zahlenfeld'), handler);
      // „ok“ am Gamepad drückt den gewählten Knopf, deshalb nur Ziffern und Löschen übernehmen
      k.tasten({ ziffer: handler.ziffer, loeschen: handler.loeschen });
      zeige();
    });
  });
}

// ---------- Blitz-Zahlen (aufsteigend antippen) ----------
function blitzzahlen(k) {
  const anzahl = 3 + Math.round((k.stufe - 1) * 0.67);
  const FELDER = 20;
  runden(k, 6, async () => {
    const plaetze = mischen(Array.from({ length: FELDER }, (_, i) => i)).slice(0, anzahl);
    const werte = mischen([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, anzahl);
    k.wurzel.innerHTML = `<p class="hilfe-text">Merke dir, wo die Zahlen stehen!</p>
      <div class="raster" style="--s:5;--z:4">${reihe(FELDER, (i) => {
    const p = plaetze.indexOf(i);
    return p < 0 ? '<span class="feld leer"></span>' : `<button type="button" class="feld" data-w="${werte[p]}" disabled>${werte[p]}</button>`;
  })}</div>`;
    await k.warte(700 + anzahl * (560 - k.stufe * 22));
    const knoepfe = [...k.wurzel.querySelectorAll('button')];
    knoepfe.forEach((b) => { b.classList.add('verdeckt'); b.textContent = ''; b.disabled = false; });
    k.wurzel.querySelector('.hilfe-text').innerHTML = 'Tippe von der <b>kleinsten</b> zur <b>größten</b> Zahl!';
    const ziel = [...werte].sort((a, b) => a - b);
    return new Promise((fertig) => {
      let i = 0, zu = false;
      beiTipp(k.wurzel, '.feld.verdeckt', async (b) => {
        if (zu) return;
        b.classList.remove('verdeckt');
        b.textContent = b.dataset.w;
        if (Number(b.dataset.w) === ziel[i]) {
          b.classList.add('gut'); k.tick(); i++;
          if (i < ziel.length) return;
          zu = true; k.gut();
          await k.warte(600);
          fertig(true);
        } else {
          zu = true; b.classList.add('schlecht'); k.schlecht();
          knoepfe.forEach((x) => { x.classList.remove('verdeckt'); x.textContent = x.dataset.w; });
          await k.warte(1600);
          fertig(k.check ? i / ziel.length * 0.8 : 0); // im Kopf-Check zählt auch Teil-Wissen
        }
      });
    });
  });
}

// ---------- Leuchtfolge ----------
function leuchtfolge(k) {
  const felder = k.stufe >= 9 ? 9 : k.stufe >= 6 ? 6 : 4;
  const spalten = felder === 4 ? 2 : 3;
  const ziel = 4 + k.stufe;
  const tempo = 620 - k.stufe * 32;
  k.wurzel.innerHTML = `<p class="hilfe-text"></p><div class="raster leuchten" style="--s:${spalten};--z:${felder / spalten}">
    ${reihe(felder, (i) => `<button type="button" class="feld licht" data-i="${i}" style="--licht:var(--licht${i})" aria-label="Feld ${i + 1}"></button>`)}</div>`;
  const hilfe = k.wurzel.querySelector('.hilfe-text');
  const knoepfe = [...k.wurzel.querySelectorAll('.feld')];
  const folge = [zahl(0, felder - 1)];
  let pos = 0, dran = false, fehler = 0, beste = 0;

  async function leuchte(i, ms) {
    knoepfe[i].classList.add('an'); feldTon(i, ms);
    await k.warte(ms);
    knoepfe[i].classList.remove('an');
  }
  async function zeige() {
    dran = false;
    k.oben(`Folge ${folge.length}/${ziel}`, '', fehler ? '♡' : '♥');
    hilfe.textContent = 'Gut aufpassen …';
    await k.warte(700);
    for (const i of folge) { await leuchte(i, tempo * 0.7); await k.warte(tempo * 0.3); }
    pos = 0; dran = true;
    hilfe.innerHTML = '<b>Du bist dran!</b> Tippe die Folge nach.';
  }
  const ende = () => k.fertig({ quote: beste / ziel - (fehler === 1 && beste === ziel ? 0.15 : 0), werte: [[beste, 'längste Folge'], [ziel, 'Ziel']] });
  const verlaengern = () => folge.push(zufall([...Array(felder).keys()].filter((x) => felder > 4 || x !== folge.at(-1) || Math.random() < 0.3)));

  beiTipp(k.wurzel, '.feld', async (b) => {
    if (!dran) return;
    const i = Number(b.dataset.i);
    if (i === folge[pos]) {
      leuchte(i, 180);
      if (++pos < folge.length) return;
      dran = false; beste = folge.length;
      await k.warte(350);
      k.gut();
      if (beste >= ziel) { await k.warte(600); ende(); return; }
      verlaengern(); zeige();
      return;
    }
    dran = false; fehler++;
    k.schlecht();
    knoepfe[folge[pos]].classList.add('an');
    hilfe.textContent = fehler === 1 ? 'Knapp daneben. Das war die richtige – noch ein Versuch!' : 'Das wäre die richtige gewesen.';
    await k.warte(1300);
    knoepfe[folge[pos]].classList.remove('an');
    if (fehler > 1) ende(); else zeige();
  });
  verlaengern();
  zeige();
}

// ---------- Muster merken ----------
function muster(k) {
  const n = k.stufe <= 2 ? 3 : k.stufe <= 5 ? 4 : k.stufe <= 8 ? 5 : 6;
  const anzahl = 3 + Math.floor((k.stufe - 1) * 0.8);
  runden(k, 6, async () => {
    const an = new Set(mischen([...Array(n * n).keys()]).slice(0, anzahl));
    k.wurzel.innerHTML = `<p class="hilfe-text">Merke dir die bunten Felder!</p><div class="raster" style="--s:${n};--z:${n}">
      ${reihe(n * n, (i) => `<button type="button" class="feld ${an.has(i) ? 'gut' : ''}" data-i="${i}" disabled aria-label="Feld ${i + 1}"></button>`)}</div>`;
    const knoepfe = [...k.wurzel.querySelectorAll('button')];
    await k.warte(1300 + anzahl * 110);
    knoepfe.forEach((b) => { b.classList.remove('gut'); b.disabled = false; });
    k.wurzel.querySelector('.hilfe-text').innerHTML = `Tippe die <b>${anzahl}</b> Felder an!`;
    return new Promise((fertig) => {
      let rest = anzahl, zu = false;
      beiTipp(k.wurzel, '.feld', async (b) => {
        if (zu || b.classList.contains('gut')) return;
        if (an.has(Number(b.dataset.i))) {
          b.classList.add('gut'); k.tick();
          if (--rest) return;
          zu = true; k.gut(); await k.warte(600); fertig(true);
        } else {
          zu = true; b.classList.add('schlecht'); k.schlecht();
          knoepfe.forEach((x) => { if (an.has(Number(x.dataset.i))) x.classList.add('gut'); });
          await k.warte(1500); fertig(false);
        }
      });
    });
  });
}

// ---------- Was fehlt? ----------
function wasfehlt(k) {
  const anzahl = 3 + k.stufe;
  runden(k, 6, async () => {
    const alle = mischen(Object.values(BILDER).flat());
    const da = alle.slice(0, anzahl), neue = alle.slice(anzahl, anzahl + 3);
    k.wurzel.innerHTML = `<p class="hilfe-text">Schau dir alles genau an!</p><div class="tablett">${da.map((b) => `<span>${b}</span>`).join('')}</div>`;
    await k.warte(1800 + anzahl * (650 - k.stufe * 20));
    k.wurzel.querySelector('.tablett').innerHTML = '<span class="tuch">🫣</span>';
    await k.warte(900);
    const weg = zufall(da);
    k.wurzel.innerHTML = `<p class="hilfe-text">Was <b>fehlt</b> jetzt?</p>
      <div class="tablett">${mischen(da.filter((b) => b !== weg)).map((b) => `<span>${b}</span>`).join('')}</div>
      <div class="wahl vier">${mischen([weg, ...neue]).map((b) => `<button type="button" data-b="${b}">${b}</button>`).join('')}</div>`;
    return new Promise((fertig) => {
      let zu = false;
      beiTipp(k.wurzel, '.wahl button', async (b) => {
        if (zu) return;
        zu = true;
        const ok = b.dataset.b === weg;
        b.classList.add(ok ? 'richtig' : 'falsch');
        if (ok) k.gut(); else { k.schlecht(); k.wurzel.querySelector(`[data-b="${weg}"]`).classList.add('richtig'); }
        await k.warte(ok ? 650 : 1500);
        fertig(ok);
      });
    });
  });
}

export const MERKEN = [
  { id: 'memory', name: 'Memory', symbol: '🃏', kurz: true, text: 'Finde alle Paare', trainiert: 'Merken, wo etwas liegt', anleitung: 'Decke immer zwei Karten auf. Sind sie gleich, bleiben sie offen. Finde alle Paare mit möglichst wenigen Zügen.', starte: memory },
  { id: 'zahlenreihe', name: 'Zahlen merken', symbol: '🔢', kurz: true, text: 'Zahlen sehen und eintippen', trainiert: 'Kurzzeitgedächtnis', anleitung: 'Es erscheinen einzelne Zahlen. Tippe sie danach in der gleichen Reihenfolge ein. Ab Stufe 4 kommen am Ende auch Reihen, die du rückwärts eintippst.', starte: zahlenreihe },
  { id: 'blitzzahlen', name: 'Blitz-Zahlen', symbol: '⚡', kurz: true, text: 'Kurz sehen, dann der Reihe nach', trainiert: 'Blitzschnell einprägen', anleitung: 'Du siehst kurz ein paar Zahlen, dann werden sie verdeckt. Tippe sie von der kleinsten zur größten an.', starte: blitzzahlen },
  { id: 'leuchtfolge', name: 'Leuchtfolge', symbol: '🚦', kurz: true, text: 'Farben nachtippen', trainiert: 'Reihenfolgen behalten', anleitung: 'Die Felder leuchten nacheinander auf. Tippe die Folge nach. Jedes Mal kommt ein Licht dazu. Einen Fehler hast du frei.', starte: leuchtfolge },
  { id: 'muster', name: 'Muster merken', symbol: '🔲', kurz: true, text: 'Welche Felder waren bunt?', trainiert: 'Räumliches Gedächtnis', anleitung: 'Einige Felder werden kurz bunt. Tippe danach genau diese Felder an.', starte: muster },
  { id: 'wasfehlt', name: 'Was fehlt?', symbol: '🫣', kurz: true, text: 'Ein Ding verschwindet', trainiert: 'Genaues Hinsehen und Merken', anleitung: 'Schau dir alle Dinge auf dem Tablett an. Dann wird es kurz zugedeckt, und eines ist weg. Welches?', starte: wasfehlt },
];
