// ============================================================
//  BEREICH „RATEN & WÖRTER“
// ============================================================

import { html, mischen, zufall } from '../../../js/lernspiele/werkzeuge.js';
import { beiTipp, runden, zahl } from '../kontext.js';
import { WOERTER, RAETSEL } from '../daten.js';

/** Wörter passend zur Stufe (nach Länge). */
function woerterFuer(stufe, anzahl) {
  const min = 3 + Math.floor((stufe - 1) / 2), max = min + 1 + (stufe >= 9 ? 3 : 0);
  return mischen(WOERTER.filter((w) => w.wort.length >= min && w.wort.length <= max)).slice(0, anzahl);
}

// ---------- Wort raten (Galgenmännchen, aber freundlich) ----------
const LEBEN = 7;
function wortraten(k) {
  const woerter = woerterFuer(Math.min(10, k.stufe + 1), 3);
  runden(k, woerter.length, async (r) => {
    const { wort, art } = woerter[r];
    const geraten = new Set();
    let leben = LEBEN;
    k.wurzel.innerHTML = `<div class="ballons" aria-hidden="true"></div><div class="aufgabe wort"></div>
      <p class="hilfe-text">Gesucht: <b>${html(art)}</b></p>
      <div class="tasten">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ'].map((b) => `<button type="button" data-b="${b}">${b}</button>`).join('')}</div>`;
    const ballons = k.wurzel.querySelector('.ballons'), feld = k.wurzel.querySelector('.wort');
    const zeige = (alles = false) => {
      ballons.textContent = '🎈'.repeat(leben) + '💥'.repeat(LEBEN - leben);
      feld.innerHTML = [...wort].map((b) => `<span class="${alles && !geraten.has(b) ? 'verpasst' : ''}">${geraten.has(b) || alles ? b : '&nbsp;'}</span>`).join('');
    };
    zeige();
    return new Promise((fertig) => {
      let zu = false;
      const rate = async (b) => {
        const taste = k.wurzel.querySelector(`[data-b="${b}"]`);
        if (zu || !taste || geraten.has(b)) return;
        geraten.add(b);
        taste.disabled = true;
        if (wort.includes(b)) { taste.classList.add('richtig'); k.tick(); } else { taste.classList.add('falsch'); leben--; k.schlecht(); }
        zeige();
        const geschafft = [...wort].every((x) => geraten.has(x));
        if (!geschafft && leben > 0) return;
        zu = true;
        if (geschafft) { k.gut(); feld.classList.add('richtig'); } else zeige(true);
        await k.warte(geschafft ? 1100 : 2200);
        fertig(geschafft);
      };
      beiTipp(k.wurzel.querySelector('.tasten'), 'button', (b) => rate(b.dataset.b));
      k.tasten({ buchstabe: (b) => rate(b.toUpperCase()) });
    });
  }, 'Wörter erraten');
}

// ---------- Buchstabensalat ----------
function salat(k) {
  const woerter = woerterFuer(k.stufe, 5);
  runden(k, woerter.length, async (r) => {
    const { wort, bild, art } = woerter[r];
    let misch;
    do misch = mischen([...wort]); while (misch.join('') === wort);
    k.wurzel.innerHTML = `<p class="hilfe-text gross">${k.stufe <= 4 ? `<span class="bild-gross">${bild}</span>` : `Gesucht: <b>${html(art)}</b>`}</p>
      <div class="aufgabe wort"></div>
      <div class="steine">${misch.map((b, i) => `<button type="button" data-i="${i}">${b}</button>`).join('')}</div>
      <div class="knopf-reihe"><button type="button" class="knopf" data-tun="weg">⌫ Zurück</button><button type="button" class="knopf" data-tun="tipp">💡 Tipp</button></div>`;
    const feld = k.wurzel.querySelector('.wort'), steine = [...k.wurzel.querySelectorAll('.steine button')];
    let gelegt = [], tipps = 0, versuche = 0;
    const zeige = () => {
      feld.innerHTML = [...wort].map((_, i) => `<span>${gelegt[i] != null ? misch[gelegt[i]] : '&nbsp;'}</span>`).join('');
      steine.forEach((s, i) => { s.disabled = gelegt.includes(i); });
    };
    zeige();
    return new Promise((fertig) => {
      let zu = false;
      const pruefe = async () => {
        if (gelegt.length < wort.length) return;
        zu = true;
        const ok = gelegt.map((i) => misch[i]).join('') === wort;
        if (ok) { feld.classList.add('richtig'); k.gut(); await k.warte(900); fertig(tipps > 1 ? 0.5 : tipps || versuche ? 0.8 : 1); return; }
        versuche++; k.schlecht(); feld.classList.add('falsch');
        await k.warte(700);
        feld.classList.remove('falsch');
        gelegt = []; zeige(); zu = false;
      };
      const zurueck = () => { if (!zu) { gelegt.pop(); zeige(); } };
      const lege = (i) => { if (zu || i < 0 || gelegt.includes(i)) return; gelegt.push(i); k.tick(); zeige(); pruefe(); };
      beiTipp(k.wurzel.querySelector('.steine'), 'button', (b) => lege(Number(b.dataset.i)));
      beiTipp(k.wurzel.querySelector('.knopf-reihe'), 'button', (b) => {
        if (zu) return;
        if (b.dataset.tun === 'weg') { zurueck(); return; }
        // Tipp: richtigen Anfang behalten und einen Buchstaben ergänzen
        tipps++;
        let gut = 0;
        while (gut < gelegt.length && misch[gelegt[gut]] === wort[gut]) gut++;
        gelegt = gelegt.slice(0, gut);
        lege(misch.findIndex((x, i) => x === wort[gut] && !gelegt.includes(i)));
      });
      k.tasten({ buchstabe: (b) => lege(misch.findIndex((x, i) => x === b.toUpperCase() && !gelegt.includes(i))), loeschen: zurueck });
    });
  }, 'ohne Tipp und Fehler');
}

// ---------- Code knacken (Mastermind) ----------
const CODE_ZEICHEN = ['🍓', '🍌', '🥦', '🫐', '🥕', '🍇', '🥥', '🍍'];
function code(k) {
  const stellen = k.stufe <= 3 ? 3 : k.stufe <= 8 ? 4 : 5;
  const arten = [4, 5, 6, 5, 6, 6, 7, 8, 7, 8][k.stufe - 1];
  const doppelt = [6, 8, 10].includes(k.stufe);
  const versuche = stellen === 3 ? 8 : stellen === 4 ? 9 : 10;
  const zeichen = CODE_ZEICHEN.slice(0, arten);
  const geheim = doppelt ? Array.from({ length: stellen }, () => zufall(zeichen)) : mischen(zeichen).slice(0, stellen);
  let tipp = [], nr = 0, zu = false;
  k.wurzel.innerHTML = `<p class="hilfe-text"><b>●</b> richtig und am richtigen Platz · <b>○</b> kommt vor, aber woanders${doppelt ? ' · <b>Doppelte möglich!</b>' : ''}</p>
    <div class="code-liste"></div>
    <div class="code-eingabe"></div>
    <div class="steine">${zeichen.map((z) => `<button type="button" data-z="${z}">${z}</button>`).join('')}</div>
    <div class="knopf-reihe"><button type="button" class="knopf" data-tun="weg">⌫ Zurück</button><button type="button" class="knopf haupt" data-tun="ok">Prüfen</button></div>`;
  const liste = k.wurzel.querySelector('.code-liste'), eingabe = k.wurzel.querySelector('.code-eingabe'), pruefen = k.wurzel.querySelector('[data-tun="ok"]');
  const zeige = () => {
    eingabe.innerHTML = Array.from({ length: stellen }, (_, i) => `<span>${tipp[i] ?? ''}</span>`).join('');
    pruefen.disabled = tipp.length < stellen;
    k.oben(`Versuch ${Math.min(versuche, nr + 1)}/${versuche}`);
  };
  async function pruefe() {
    if (zu || tipp.length < stellen) return;
    const genau = tipp.filter((z, i) => z === geheim[i]).length;
    const gleich = zeichen.reduce((s, z) => s + Math.min(tipp.filter((x) => x === z).length, geheim.filter((x) => x === z).length), 0);
    nr++;
    liste.insertAdjacentHTML('beforeend', `<div><small>${nr}</small><span>${tipp.join('')}</span><b>${'●'.repeat(genau)}${'○'.repeat(gleich - genau)}${gleich ? '' : '–'}</b></div>`);
    liste.scrollTop = liste.scrollHeight;
    tipp = [];
    const geknackt = genau === stellen;
    if (geknackt || nr >= versuche) {
      zu = true;
      if (geknackt) k.gut(); else k.schlecht();
      eingabe.innerHTML = geheim.map((z) => `<span>${z}</span>`).join('');
      await k.warte(1100);
      const frei = versuche - nr;
      k.fertig({ quote: geknackt ? Math.min(1, 0.6 + frei * 0.1) : 0.25, werte: [[nr, 'Versuche']], text: `Der Code war: <b class="bild">${geheim.join(' ')}</b>` });
      return;
    }
    k.tick(); zeige();
  }
  const lege = (z) => { if (!zu && tipp.length < stellen && (doppelt || !tipp.includes(z))) { tipp.push(z); k.tick(); zeige(); } };
  const zurueck = () => { if (!zu) { tipp.pop(); zeige(); } };
  beiTipp(k.wurzel, 'button', (b) => { if (b.dataset.z) lege(b.dataset.z); else if (b.dataset.tun === 'weg') zurueck(); else pruefe(); });
  k.tasten({ ziffer: (z) => { if (zeichen[z - 1]) lege(zeichen[z - 1]); }, loeschen: zurueck });
  zeige();
}

// ---------- Wer bin ich? ----------
function werbinich(k) {
  const auswahl = k.stufe <= 3 ? 4 : k.stufe <= 7 ? 6 : 8;
  const fragen = mischen(RAETSEL).slice(0, 5);
  const hinweisLimit = k.stufe >= 9 ? 2 : 3;
  runden(k, 5, async (r) => {
    const f = fragen[r];
    // Falsche Antworten zuerst aus der gleichen Gruppe – sonst wäre es zu leicht
    const andere = mischen(RAETSEL.filter((x) => x !== f));
    const falsche = [...andere.filter((x) => x.art === f.art), ...andere.filter((x) => x.art !== f.art)].slice(0, auswahl - 1);
    k.wurzel.innerHTML = `<div class="karte hinweise"><ol></ol></div>
      <div class="wahl antworten">${mischen([f, ...falsche]).map((x) => `<button type="button" data-n="${html(x.name)}"><span>${x.bild}</span>${html(x.name)}</button>`).join('')}</div>
      <div class="knopf-reihe"><button type="button" class="knopf" data-mehr>💬 Noch ein Hinweis</button></div>`;
    const ol = k.wurzel.querySelector('ol'), mehrKnopf = k.wurzel.querySelector('[data-mehr]');
    let gezeigt = 0, fehler = 0;
    const hinweis = () => {
      if (gezeigt >= hinweisLimit) return;
      ol.insertAdjacentHTML('beforeend', `<li>${html(f.hinweise[gezeigt++])}</li>`);
      if (gezeigt >= hinweisLimit) mehrKnopf.disabled = true;
    };
    hinweis();
    return new Promise((fertig) => {
      let zu = false;
      beiTipp(mehrKnopf.parentElement, 'button', () => { if (!zu) hinweis(); });
      beiTipp(k.wurzel.querySelector('.antworten'), 'button', async (b) => {
        if (zu) return;
        if (b.dataset.n === f.name) {
          zu = true; b.classList.add('richtig'); k.gut();
          await k.warte(1000);
          // Der erste Hinweis ist absichtlich schwer: Zwei Hinweise sind noch volle Punktzahl
          fertig(fehler ? Math.max(0.3, 0.8 - fehler * 0.25) : gezeigt <= 2 ? 1 : 0.8);
          return;
        }
        fehler++; b.classList.add('falsch'); b.disabled = true; k.schlecht(); hinweis();
        if (fehler < 3) return;
        zu = true;
        k.wurzel.querySelector(`[data-n="${CSS.escape(f.name)}"]`).classList.add('richtig');
        await k.warte(1800);
        fertig(0);
      });
    });
  }, 'schnell erraten');
}

// ---------- Zahl raten (höher oder tiefer) ----------
function zahlraten(k) {
  const max = [20, 30, 50, 75, 100, 150, 200, 300, 500, 1000][k.stufe - 1];
  const noetig = Math.ceil(Math.log2(max + 1)); // so viele Versuche braucht, wer immer halbiert
  const erlaubt = noetig + 3;
  const geheim = zahl(1, max);
  let von = 1, bis = max, ein = '', nr = 0, zu = false;
  k.wurzel.innerHTML = `<p class="hilfe-text gross">Ich denke mir eine Zahl von <b>1</b> bis <b>${max}</b>.</p>
    <div class="aufgabe mittel"><span class="eingabe">?</span></div><div class="strahl"><i></i><span></span><span></span></div>
    <div class="zahlenfeld">${[7, 8, 9, 4, 5, 6, 1, 2, 3].map((z) => `<button type="button" data-ziffer="${z}">${z}</button>`).join('')}
      <button type="button" data-ziffer="weg" aria-label="Löschen">⌫</button><button type="button" data-ziffer="0">0</button><button type="button" data-ziffer="ok" class="ok">OK</button></div>`;
  const hilfe = k.wurzel.querySelector('.hilfe-text'), aus = k.wurzel.querySelector('.eingabe');
  const [balken, links, rechts] = k.wurzel.querySelector('.strahl').children;
  const zeige = () => {
    aus.textContent = ein || '?';
    balken.style.left = `${((von - 1) / max) * 100}%`;
    balken.style.right = `${((max - bis) / max) * 100}%`;
    links.textContent = von; rechts.textContent = bis;
    k.oben(`Versuch ${Math.min(erlaubt, nr + 1)}/${erlaubt}`);
  };
  async function pruefe() {
    const z = Number(ein);
    if (zu || !ein) return;
    ein = '';
    if (z < von || z > bis) { hilfe.innerHTML = `Die Zahl liegt zwischen <b>${von}</b> und <b>${bis}</b>.`; k.schlecht(); zeige(); return; }
    nr++;
    if (z === geheim || nr >= erlaubt) {
      zu = true;
      const ok = z === geheim;
      aus.textContent = geheim;
      k.wurzel.querySelector('.aufgabe').classList.add(ok ? 'richtig' : 'falsch');
      if (ok) k.gut(); else k.schlecht();
      hilfe.innerHTML = ok ? 'Genau die ist es!' : `Es war die <b>${geheim}</b>.`;
      await k.warte(1300);
      k.fertig({ quote: ok ? Math.max(0.4, nr <= noetig ? 1 : 1 - (nr - noetig) * 0.2) : 0.25, werte: [[nr, 'Versuche']], text: 'Trick: Rate immer die <b>Mitte</b>. Dann bleibt jedes Mal nur die Hälfte übrig.' });
      return;
    }
    if (z < geheim) { von = z + 1; hilfe.innerHTML = `${z} ist zu klein. Meine Zahl ist <b>größer</b> ⬆️`; } else { bis = z - 1; hilfe.innerHTML = `${z} ist zu groß. Meine Zahl ist <b>kleiner</b> ⬇️`; }
    k.tick(); zeige();
  }
  const ziffer = (z) => { if (!zu && ein.length < String(max).length && (ein || z !== '0')) { ein += z; zeige(); } };
  const weg = () => { if (!zu) { ein = ein.slice(0, -1); zeige(); } };
  beiTipp(k.wurzel, '[data-ziffer]', (b) => { const z = b.dataset.ziffer; if (z === 'weg') weg(); else if (z === 'ok') pruefe(); else ziffer(z); });
  // Enter wertet die getippte Zahl; ohne Eingabe drückt „ok“ den gewählten Knopf (Gamepad)
  k.tasten({ ziffer, loeschen: weg });
  zeige();
}

export const RATEN = [
  { id: 'wortraten', name: 'Wort raten', symbol: '🎈', kurz: true, text: 'Buchstabe für Buchstabe', trainiert: 'Wortschatz und Rechtschreibung', anleitung: 'Rate Buchstaben, bis das Wort dasteht. Für jeden falschen Buchstaben platzt ein Ballon.', starte: wortraten },
  { id: 'salat', name: 'Buchstabensalat', symbol: '🥗', kurz: true, text: 'Buchstaben sortieren', trainiert: 'Wörter erkennen', anleitung: 'Die Buchstaben sind durcheinander. Tippe sie in der richtigen Reihenfolge an.', starte: salat },
  { id: 'code', name: 'Code knacken', symbol: '🔐', kurz: true, text: 'Der geheime Früchte-Code', trainiert: 'Kombinieren und Ausschließen', anleitung: 'Errate den geheimen Code. Nach jedem Versuch bekommst du Punkte: ● heißt richtiger Platz, ○ heißt richtig, aber falscher Platz.', starte: code },
  { id: 'werbinich', name: 'Wer bin ich?', symbol: '🕵️', kurz: true, text: 'Rätsel mit Hinweisen', trainiert: 'Wissen und Schlussfolgern', anleitung: 'Lies den Hinweis und rate. Mit wenigen Hinweisen und ohne Fehler gibt es die meisten Sterne.', starte: werbinich },
  { id: 'zahlraten', name: 'Zahl raten', symbol: '🔮', kurz: true, text: 'Größer oder kleiner?', trainiert: 'Schlau eingrenzen', anleitung: 'Ich denke mir eine Zahl. Nach jedem Versuch sage ich dir, ob meine größer oder kleiner ist. Finde sie mit wenigen Versuchen!', starte: zahlraten },
];
