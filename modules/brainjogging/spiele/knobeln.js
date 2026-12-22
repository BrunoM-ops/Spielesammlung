// ============================================================
//  BEREICH „KNOBELN“ – in Ruhe nachdenken, ohne Zeitdruck
//  Angefangene Rätsel werden gemerkt (k.zustand / k.fortsetzen).
// ============================================================

import { zufall } from '../../../js/lernspiele/werkzeuge.js';
import { beiTipp } from '../kontext.js';
import { erzeuge, kaestchen } from './sudoku.js';

/** Quote nach Zügen: bis „soll“ volle Punkte, danach langsam weniger (nie unter 0,4 – geschafft ist geschafft). */
const zugQuote = (zuege, soll) => Math.max(0.4, 1 - Math.max(0, zuege / soll - 1) * 0.4);

// ---------- Sudoku ----------
const SUDOKU_STUFEN = [[4, 9], [4, 7], [4, 5], [6, 20], [6, 14], [9, 46], [9, 40], [9, 35], [9, 31], [9, 27]];
const SUDOKU_BILDER = ['', '🐶', '🐱', '🐸', '🦊'];

function sudoku(k) {
  const [n, vorgaben] = SUDOKU_STUFEN[k.stufe - 1];
  const mitBildern = k.stufe === 1;
  const d = k.fortsetzen ?? { ...erzeuge(n, vorgaben), hilfen: 0, fehler: 0 };
  d.stand ??= [...d.raetsel];
  d.notizen ??= {};
  k.zustand = () => d;
  const [kz, ks] = kaestchen(n);
  const zeichen = (z) => (z ? (mitBildern ? SUDOKU_BILDER[z] : z) : '');
  let wahl = d.stand.findIndex((z) => !z), stift = false, zu = false;

  k.wurzel.innerHTML = `<div class="sudoku-platz">
      <div class="sudoku n${n}" style="--s:${n}">${d.stand.map((_, i) => {
    const z = Math.floor(i / n), s = i % n;
    const rand = `${s % ks === ks - 1 && s < n - 1 ? 'r-rechts ' : ''}${z % kz === kz - 1 && z < n - 1 ? 'r-unten' : ''}`;
    return `<button type="button" class="${rand}" data-i="${i}"></button>`;
  }).join('')}</div>
      <div class="sudoku-seite">
        <div class="sudoku-ziffern n${n}">${Array.from({ length: n }, (_, z) => `<button type="button" class="knopf" data-ziffer="${z + 1}">${zeichen(z + 1)}</button>`).join('')}</div>
        <div class="knopf-reihe">
          <button type="button" class="knopf" data-tun="weg">⌫ Löschen</button>
          ${n > 4 ? '<button type="button" class="knopf" data-tun="stift" aria-pressed="false">✏️ Notiz</button>' : ''}
          <button type="button" class="knopf" data-tun="tipp">💡 Tipp</button>
        </div>
      </div></div>`;
  const felder = [...k.wurzel.querySelectorAll('.sudoku button')];

  function zeige() {
    const wert = d.stand[wahl];
    felder.forEach((f, i) => {
      const z = d.stand[i];
      const notiz = d.notizen[i];
      f.innerHTML = z ? zeichen(z) : notiz?.length ? `<small>${notiz.map(zeichen).join(' ')}</small>` : '';
      f.classList.toggle('fest', !!d.raetsel[i]);
      f.classList.toggle('gewaehlt', i === wahl);
      f.classList.toggle('gleich', !!wert && z === wert && i !== wahl);
      f.classList.toggle('falsch', !!z && z !== d.loesung[i]);
    });
    k.wurzel.querySelectorAll('[data-ziffer]').forEach((b) => {
      const z = Number(b.dataset.ziffer);
      b.disabled = d.stand.filter((x, i) => x === z && x === d.loesung[i]).length === n;
    });
    k.oben(`Noch ${d.stand.filter((z, i) => z !== d.loesung[i]).length}`, '', `${d.fehler ? `✗ ${d.fehler}` : ''} ${d.hilfen ? `💡 ${d.hilfen}` : ''}`);
  }
  async function pruefeEnde() {
    if (d.stand.some((z, i) => z !== d.loesung[i])) return;
    zu = true; k.zustand = null; k.gut();
    k.wurzel.querySelector('.sudoku').classList.add('geloest');
    await k.warte(1000);
    k.fertig({ quote: Math.max(0.4, 1 - d.hilfen * 0.12 - d.fehler * 0.05), werte: [[d.fehler, 'Fehler'], [d.hilfen, 'Tipps']] });
  }
  function setze(z) {
    if (zu || wahl < 0 || d.raetsel[wahl] || z > n) return;
    if (stift) {
      if (d.stand[wahl]) return;
      const liste = d.notizen[wahl] ?? [];
      d.notizen[wahl] = liste.includes(z) ? liste.filter((x) => x !== z) : [...liste, z].sort();
      zeige();
      return;
    }
    if (d.stand[wahl] === d.loesung[wahl]) return;
    d.stand[wahl] = z;
    delete d.notizen[wahl];
    if (z === d.loesung[wahl]) k.tick(); else { d.fehler++; k.schlecht(); }
    zeige();
    pruefeEnde();
  }
  function loesche() {
    if (zu || wahl < 0 || d.stand[wahl] === d.loesung[wahl]) return;
    d.stand[wahl] = 0; delete d.notizen[wahl]; zeige();
  }
  beiTipp(k.wurzel, 'button', (b) => {
    if (zu) return;
    if (b.dataset.i) { wahl = Number(b.dataset.i); zeige(); } else if (b.dataset.ziffer) setze(Number(b.dataset.ziffer));
    else if (b.dataset.tun === 'weg') loesche();
    else if (b.dataset.tun === 'stift') { stift = !stift; b.setAttribute('aria-pressed', String(stift)); } else if (b.dataset.tun === 'tipp') {
      if (wahl < 0 || d.stand[wahl] === d.loesung[wahl]) wahl = d.stand.findIndex((z, i) => z !== d.loesung[i]);
      if (wahl < 0) return;
      d.stand[wahl] = d.loesung[wahl]; delete d.notizen[wahl]; d.hilfen++;
      k.tick(); zeige(); pruefeEnde();
    }
  });
  k.tasten({ ziffer: (z) => { if (z !== '0') setze(Number(z)); }, loeschen: loesche });
  zeige();
}

// ---------- Lichter aus ----------
function lichter(k) {
  const n = k.stufe <= 4 ? 3 : k.stufe <= 7 ? 4 : 5;
  const druecke = 1 + (k.stufe <= 4 ? k.stufe : k.stufe <= 7 ? k.stufe - 2 : k.stufe - 3);
  const nachbarn = (i) => [i, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n].filter((x) => x >= 0 && x < n * n);
  const schalte = (feld, i) => nachbarn(i).forEach((x) => { feld[x] = !feld[x]; });
  let d = k.fortsetzen;
  if (!d) {
    let anfang;
    do {
      anfang = Array(n * n).fill(false);
      const orte = new Set();
      while (orte.size < druecke) orte.add(Math.floor(Math.random() * n * n));
      orte.forEach((i) => schalte(anfang, i));
    } while (anfang.filter(Boolean).length < 3);
    d = { anfang, feld: [...anfang], zuege: 0 };
  }
  k.zustand = () => d;
  k.wurzel.innerHTML = `<p class="hilfe-text">Schalte alle Lichter <b>aus</b>! Ein Tipp schaltet auch die Nachbarn um.</p>
    <div class="raster" style="--s:${n};--z:${n}">${d.feld.map((_, i) => `<button type="button" class="feld lampe" data-i="${i}" aria-label="Licht ${i + 1}"></button>`).join('')}</div>
    <div class="knopf-reihe"><button type="button" class="knopf" data-neu>↺ Von vorn</button></div>`;
  const felder = [...k.wurzel.querySelectorAll('.lampe')];
  let zu = false;
  const zeige = () => {
    felder.forEach((f, i) => { f.classList.toggle('an', d.feld[i]); f.textContent = d.feld[i] ? '💡' : ''; });
    k.oben(`An: ${d.feld.filter(Boolean).length}`, '', `Züge ${d.zuege}`);
  };
  beiTipp(k.wurzel, 'button', async (b) => {
    if (zu) return;
    if ('neu' in b.dataset) d.feld = [...d.anfang];
    else { schalte(d.feld, Number(b.dataset.i)); d.zuege++; }
    k.tick(); zeige();
    if (d.feld.some(Boolean)) return;
    zu = true; k.zustand = null; k.gut();
    await k.warte(800);
    k.fertig({ quote: zugQuote(d.zuege, druecke * 2 + 1), werte: [[d.zuege, 'Züge'], [druecke, 'reichen aus']] });
  });
  zeige();
}

// ---------- Schiebepuzzle ----------
function schiebe(k) {
  const n = k.stufe <= 5 ? 3 : 4;
  const mischZuege = k.stufe <= 5 ? 4 + k.stufe * 4 : 10 + (k.stufe - 5) * 12;
  const nachbarn = (l) => [l % n ? l - 1 : -1, l % n < n - 1 ? l + 1 : -1, l - n, l + n].filter((x) => x >= 0 && x < n * n);
  const fertig = (f) => f.every((z, i) => z === (i + 1) % (n * n));
  let d = k.fortsetzen;
  if (!d) {
    const feld = Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n));
    do {
      let leer = feld.indexOf(0), vorher = -1;
      for (let i = 0; i < mischZuege; i++) {
        const nach = zufall(nachbarn(leer).filter((x) => x !== vorher));
        [feld[leer], feld[nach]] = [feld[nach], 0];
        vorher = leer; leer = nach;
      }
    } while (fertig(feld));
    d = { feld, zuege: 0 };
  }
  k.zustand = () => d;
  k.wurzel.innerHTML = `<p class="hilfe-text">Schiebe die Zahlen in die richtige Reihenfolge. Das leere Feld gehört nach unten rechts.</p>
    <div class="raster schiebe" style="--s:${n};--z:${n}">${d.feld.map((_, i) => `<button type="button" class="feld" data-i="${i}"></button>`).join('')}</div>`;
  const felder = [...k.wurzel.querySelectorAll('.feld')];
  let zu = false;
  const zeige = () => {
    felder.forEach((f, i) => {
      const z = d.feld[i];
      f.textContent = z || '';
      f.classList.toggle('leer', !z);
      f.classList.toggle('gut', z === i + 1);
    });
    k.oben(`Richtig: ${d.feld.filter((z, i) => z && z === i + 1).length}/${n * n - 1}`, '', `Züge ${d.zuege}`);
  };
  /** Verschiebt alles zwischen dem Feld und der Lücke (gleiche Zeile oder Spalte). */
  async function ziehe(i) {
    const leer = d.feld.indexOf(0);
    if (zu || i < 0 || i >= n * n || i === leer) return;
    const gleicheZeile = Math.floor(i / n) === Math.floor(leer / n), gleicheSpalte = i % n === leer % n;
    if (!gleicheZeile && !gleicheSpalte) return;
    const schritt = (gleicheZeile ? 1 : n) * Math.sign(i - leer);
    for (let l = leer; l !== i; l += schritt) d.feld[l] = d.feld[l + schritt];
    d.feld[i] = 0;
    d.zuege++;
    k.tick(); zeige();
    if (!fertig(d.feld)) return;
    zu = true; k.zustand = null; k.gut();
    await k.warte(800);
    k.fertig({ quote: zugQuote(d.zuege, mischZuege * 1.6), werte: [[d.zuege, 'Züge']] });
  }
  beiTipp(k.wurzel, '.feld', (b) => ziehe(Number(b.dataset.i)));
  // Pfeiltasten schieben eine Zahl in die Lücke
  const leer = () => d.feld.indexOf(0);
  k.tasten({
    links: () => { if (leer() % n < n - 1) ziehe(leer() + 1); }, rechts: () => { if (leer() % n) ziehe(leer() - 1); },
    hoch: () => ziehe(leer() + n), runter: () => ziehe(leer() - n), ok: () => {},
  });
  zeige();
}

// ---------- Turm umbauen (Türme von Hanoi) ----------
function hanoi(k) {
  const scheiben = [2, 3, 3, 4, 4, 5, 5, 6, 6, 7][k.stufe - 1];
  const minimum = 2 ** scheiben - 1;
  const d = k.fortsetzen ?? { tuerme: [Array.from({ length: scheiben }, (_, i) => scheiben - i), [], []], zuege: 0 };
  k.zustand = () => d;
  k.wurzel.innerHTML = `<p class="hilfe-text">Baue den ganzen Turm <b>rechts</b> auf. Nie eine große auf eine kleine Scheibe!</p>
    <div class="hanoi">${[0, 1, 2].map((t) => `<button type="button" data-t="${t}" aria-label="Turm ${t + 1}"></button>`).join('')}</div>`;
  const staebe = [...k.wurzel.querySelectorAll('.hanoi button')];
  let von = -1, zu = false;
  const zeige = () => {
    staebe.forEach((s, t) => {
      s.innerHTML = d.tuerme[t].map((g, i) => `<i class="${von === t && i === d.tuerme[t].length - 1 ? 'gehoben' : ''}" style="width:${28 + (g / scheiben) * 68}%;--licht:var(--licht${g - 1})"></i>`).join('');
      s.classList.toggle('gewaehlt', von === t);
    });
    k.oben(`Züge ${d.zuege}`, '', `Es geht mit ${minimum}`);
  };
  beiTipp(k.wurzel, '[data-t]', async (b) => {
    if (zu) return;
    const t = Number(b.dataset.t), turm = d.tuerme[t];
    if (von < 0) { if (turm.length) { von = t; k.tick(); zeige(); } return; }
    if (von === t) { von = -1; zeige(); return; }
    const s = d.tuerme[von].at(-1);
    if (turm.length && turm.at(-1) < s) {
      k.schlecht(); b.classList.add('nein'); von = -1; zeige();
      await k.warte(350); b.classList.remove('nein');
      return;
    }
    turm.push(d.tuerme[von].pop());
    d.zuege++; von = -1; k.tick(); zeige();
    if (d.tuerme[2].length < scheiben) return;
    zu = true; k.zustand = null; k.gut();
    await k.warte(800);
    // Die zweite Stufe mit gleicher Höhe verlangt weniger Umwege
    const luft = k.stufe % 2 ? 1.3 : 1.7;
    k.fertig({ quote: zugQuote(d.zuege, minimum * luft), werte: [[d.zuege, 'Züge'], [minimum, 'reichen aus']] });
  });
  zeige();
}

export const KNOBELN = [
  { id: 'sudoku', name: 'Sudoku', symbol: '🧩', kurz: false, text: '4×4, 6×6 und 9×9', trainiert: 'Logisch schließen', anleitung: 'In jeder Zeile, jeder Spalte und jedem Kästchen kommt jedes Zeichen genau einmal vor. Stufe 1 bis 3 ist 4×4, Stufe 4 und 5 ist 6×6, ab Stufe 6 kommt das große 9×9.', starte: sudoku },
  { id: 'lichter', name: 'Lichter aus', symbol: '💡', kurz: true, text: 'Alle Lampen ausschalten', trainiert: 'Vorausdenken', anleitung: 'Tippst du auf ein Feld, ändert sich dieses Feld und jeder direkte Nachbar. Schaffst du es, dass alles dunkel ist?', starte: lichter },
  { id: 'schiebe', name: 'Schiebepuzzle', symbol: '🔀', kurz: false, text: 'Zahlen in die Reihe schieben', trainiert: 'Planen in Schritten', anleitung: 'Tippe eine Zahl neben der Lücke an, dann rutscht sie hinein. Bringe alle Zahlen in die richtige Reihenfolge.', starte: schiebe },
  { id: 'hanoi', name: 'Turm umbauen', symbol: '🗼', kurz: false, text: 'Türme von Hanoi', trainiert: 'Vorausplanen', anleitung: 'Tippe einen Turm an, um die oberste Scheibe zu heben, und dann den Zielplatz. Baue den Turm ganz rechts wieder auf.', starte: hanoi },
];
