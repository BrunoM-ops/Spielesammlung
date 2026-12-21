// ============================================================
//  BEREICH „TEMPO“ – schnell reagieren und umschalten
// ============================================================

import { mischen, zufall } from '../../../js/lernspiele/werkzeuge.js';
import { beiTipp, zahl } from '../kontext.js';
import { BILDER } from '../daten.js';

// ---------- Maulwurf-Alarm (tippen oder bewusst nicht tippen) ----------
function maulwurf(k) {
  const [gut, ...boese] = zufall([['🐹', '🦔', '🐸'], ['🍎', '🍅', '🌶️'], ['🐥', '🦆', '🐧'], ['🍪', '🥯', '🪨']]);
  const falle = k.stufe >= 5 ? boese : boese.slice(0, 1);
  const sichtbar = 1500 - k.stufe * 95;
  k.wurzel.innerHTML = `<p class="hilfe-text gross">Tippe nur auf <b class="bild">${gut}</b> – nicht auf ${falle.map((b) => `<b class="bild">${b}</b>`).join(' oder ')}!</p>
    <div class="raster loecher" style="--s:3;--z:3">${Array.from({ length: 9 }, () => '<button type="button" class="feld loch" aria-label="Loch"></button>').join('')}</div>`;
  const loecher = [...k.wurzel.querySelectorAll('.loch')];
  let treffer = 0, ziele = 0, daneben = 0;
  const zeige = () => k.oben(`✓ ${treffer}`, '', daneben ? `✗ ${daneben}` : '');
  zeige();

  async function auftauchen() {
    const frei = loecher.filter((l) => !l.dataset.wer);
    if (!frei.length) return;
    const l = zufall(frei);
    const istZiel = Math.random() < 0.7;
    const kennung = String(Math.random());
    l.textContent = istZiel ? gut : zufall(falle);
    l.dataset.wer = istZiel ? 'gut' : 'falle';
    l.dataset.id = kennung;
    await k.warte(sichtbar);
    if (l.dataset.id !== kennung) return;   // wurde schon angetippt
    if (istZiel) ziele++;
    leere(l);
  }
  const leere = (l) => { l.textContent = ''; delete l.dataset.wer; delete l.dataset.id; };

  beiTipp(k.wurzel, '.loch', async (l) => {
    const wer = l.dataset.wer;
    if (!wer) return;
    if (wer === 'gut') { treffer++; ziele++; k.gut(); l.classList.add('gut'); } else { daneben++; k.schlecht(); l.classList.add('schlecht'); }
    leere(l); zeige();
    await k.warte(160);
    l.classList.remove('gut', 'schlecht');
  });
  (async () => {
    await k.warte(1600);
    k.zeit(40, () => k.fertig({ quote: (treffer - daneben) / Math.max(1, ziele) + 0.05, werte: [[`${treffer} von ${ziele}`, 'erwischt'], [daneben, 'verwechselt']] }));
    for (;;) { auftauchen(); await k.warte(sichtbar * (k.stufe >= 6 ? 0.55 : 0.75)); }
  })();
}

// ---------- Pfeil-Chaos ----------
const PFEIL = { links: '←', rechts: '→', hoch: '↑', runter: '↓' };
const GEGENTEIL = { links: 'rechts', rechts: 'links', hoch: 'runter', runter: 'hoch' };

function pfeile(k) {
  const vier = k.stufe >= 7;
  const umkehr = k.stufe >= 4;       // rote Pfeile: Gegenteil tippen
  const wege = vier ? ['links', 'rechts', 'hoch', 'runter'] : ['links', 'rechts'];
  let richtig = 0, falsch = 0, ziel = '', zu = false;
  k.wurzel.innerHTML = `<p class="hilfe-text gross">${umkehr ? '<b class="blau">Blau</b>: gleiche Richtung · <b class="rot">Rot</b>: Gegenteil' : 'Wohin zeigt der <b>mittlere</b> Pfeil?'}</p>
    <div class="aufgabe pfeile"></div>
    <div class="pfeil-knoepfe ${vier ? 'vier' : ''}">${wege.map((w) => `<button type="button" class="knopf" data-w="${w}" aria-label="${w}">${PFEIL[w]}</button>`).join('')}</div>`;
  const feld = k.wurzel.querySelector('.pfeile');
  function neu() {
    const mitte = zufall(wege), rot = umkehr && Math.random() < 0.45;
    ziel = rot ? GEGENTEIL[mitte] : mitte;
    const rand = Math.random() < 0.3 ? mitte : zufall(wege);
    feld.className = `aufgabe pfeile ${rot ? 'rot' : 'blau'}`;
    feld.innerHTML = [rand, rand, mitte, rand, rand].map((w, i) => `<span class="${i === 2 ? 'mitte-pfeil' : ''}">${PFEIL[w]}</span>`).join('');
    zu = false;
    k.oben(`✓ ${richtig}`, '', falsch ? `✗ ${falsch}` : '');
  }
  async function tippe(w) {
    if (zu) return;
    zu = true;
    const ok = w === ziel;
    if (ok) { richtig++; k.gut(); feld.classList.add('richtig'); } else { falsch++; k.schlecht(); feld.classList.add('falsch'); }
    await k.warte(ok ? 120 : 600);
    neu();
  }
  beiTipp(k.wurzel, '[data-w]', (b) => tippe(b.dataset.w));
  k.tasten(Object.fromEntries(Object.keys(PFEIL).map((w) => [w, () => { if (wege.includes(w)) tippe(w); }])));
  neu();
  k.zeit(40, () => k.fertig({ quote: (richtig - falsch) / (16 + k.stufe * 1.4), werte: [[richtig, 'richtig'], [falsch, 'falsch']] }));
}

// ---------- Wie eben? (n-back) ----------
function wieeben(k) {
  const weit = k.stufe >= 6 ? 2 : 1;
  const bilder = mischen(zufall(Object.values(BILDER))).slice(0, k.stufe >= 6 ? 4 : 3 + Math.floor(k.stufe / 2));
  const folge = [];
  let richtig = 0, falsch = 0, zu = true;
  k.wurzel.innerHTML = `<p class="hilfe-text gross"></p><div class="aufgabe wie-karte"></div>
    <div class="stimmt-knoepfe" hidden><button type="button" class="ja" data-a="1">✓<small>Gleich</small></button><button type="button" class="nein" data-a="0">✗<small>Anders</small></button></div>`;
  const karte = k.wurzel.querySelector('.wie-karte'), hilfe = k.wurzel.querySelector('.hilfe-text'), knoepfe = k.wurzel.querySelector('.stimmt-knoepfe');
  function neu() {
    const alt = folge.at(-weit);
    folge.push(alt && Math.random() < 0.42 ? alt : zufall(bilder.filter((b) => b !== alt)));
    karte.classList.remove('richtig', 'falsch', 'rein');
    void karte.offsetWidth; // Einblenden neu starten
    karte.classList.add('rein');
    karte.textContent = folge.at(-1);
    k.oben(`✓ ${richtig}`, '', falsch ? `✗ ${falsch}` : '');
  }
  async function antwort(gleich) {
    if (zu) return;
    zu = true;
    const ok = gleich === (folge.at(-1) === folge.at(-1 - weit));
    if (ok) { richtig++; k.gut(); } else { falsch++; k.schlecht(); }
    karte.classList.add(ok ? 'richtig' : 'falsch');
    await k.warte(ok ? 170 : 600);
    neu(); zu = false;
  }
  beiTipp(k.wurzel, '[data-a]', (b) => antwort(b.dataset.a === '1'));
  (async () => {
    hilfe.textContent = weit === 1 ? 'Merke dir das Bild …' : 'Merke dir die Bilder …';
    for (let i = 0; i < weit; i++) { neu(); await k.warte(1400); }
    neu();
    hilfe.innerHTML = weit === 1 ? 'Ist es das gleiche Bild wie <b>eben</b>?' : 'Ist es das gleiche Bild wie das <b>vorletzte</b>?';
    knoepfe.hidden = false; zu = false;
    k.tasten({ links: () => antwort(true), rechts: () => antwort(false) });
    k.zeit(45, () => k.fertig({ quote: (richtig - falsch) / (weit === 1 ? 18 + k.stufe * 1.5 : 12 + k.stufe), werte: [[richtig, 'richtig'], [falsch, 'falsch']] }));
  })();
}

// ---------- Wo ist mehr? ----------
function mehr(k) {
  let richtig = 0, falsch = 0, ziel = 0, zu = false;
  const punkte = (n) => {
    const felder = mischen(Array.from({ length: 36 }, (_, i) => i)).slice(0, n);
    return `<svg viewBox="0 0 120 120" aria-hidden="true">${felder.map((f) => `<circle cx="${10 + (f % 6) * 20 + zahl(-3, 3)}" cy="${10 + Math.floor(f / 6) * 20 + zahl(-3, 3)}" r="${zahl(4, 7)}"/>`).join('')}</svg>`;
  };
  k.wurzel.innerHTML = '<p class="hilfe-text gross">Wo sind <b>mehr</b> Punkte? Nicht zählen, schätzen!</p><div class="wahl mehr"></div>';
  const wahl = k.wurzel.querySelector('.wahl');
  function neu() {
    const abstand = Math.max(1, Math.round(6 - k.stufe * 0.5) + zahl(0, 1));
    const klein = zahl(3 + k.stufe, 8 + k.stufe * 1.5 | 0);
    const paar = mischen([klein, klein + abstand]);
    ziel = paar[0] > paar[1] ? 0 : 1;
    wahl.innerHTML = paar.map((n, i) => `<button type="button" data-i="${i}" aria-label="${i ? 'rechts' : 'links'}">${punkte(n)}</button>`).join('');
    zu = false;
    k.oben(`✓ ${richtig}`, '', falsch ? `✗ ${falsch}` : '');
  }
  async function tippe(i) {
    if (zu) return;
    zu = true;
    const ok = i === ziel;
    wahl.children[i].classList.add(ok ? 'richtig' : 'falsch');
    if (ok) { richtig++; k.gut(); } else { falsch++; k.schlecht(); }
    await k.warte(ok ? 200 : 700);
    neu();
  }
  beiTipp(wahl, 'button', (b) => tippe(Number(b.dataset.i)));
  k.tasten({ links: () => tippe(0), rechts: () => tippe(1) });
  neu();
  k.zeit(40, () => k.fertig({ quote: (richtig - falsch) / 20, werte: [[richtig, 'richtig'], [falsch, 'falsch']] }));
}

export const TEMPO = [
  { id: 'maulwurf', name: 'Maulwurf-Alarm', symbol: '🐹', kurz: true, text: 'Tippen – oder eben nicht', trainiert: 'Schnell reagieren, rechtzeitig stoppen', anleitung: 'Tippe schnell auf das gesuchte Bild. Aber Vorsicht: Taucht ein falsches auf, darfst du <b>nicht</b> tippen!', starte: maulwurf },
  { id: 'pfeile', name: 'Pfeil-Chaos', symbol: '↔️', kurz: true, text: 'Nur der mittlere zählt', trainiert: 'Umschalten zwischen Regeln', anleitung: 'Achte nur auf den Pfeil in der Mitte. Ab Stufe 4 gilt: Bei roten Pfeilen tippst du das Gegenteil!', starte: pfeile },
  { id: 'wieeben', name: 'Wie eben?', symbol: '🔁', kurz: true, text: 'War das Bild gerade schon da?', trainiert: 'Arbeitsgedächtnis', anleitung: 'Vergleiche jedes Bild mit dem davor: gleich oder anders? Ab Stufe 6 zählt das <b>vorletzte</b> Bild.', starte: wieeben },
  { id: 'mehr', name: 'Wo ist mehr?', symbol: '⚖️', kurz: true, text: 'Punkte blitzschnell schätzen', trainiert: 'Mengen erfassen', anleitung: 'Links und rechts siehst du Punkte. Wo sind mehr? Zählen dauert zu lange, also gut schätzen!', starte: mehr },
];
