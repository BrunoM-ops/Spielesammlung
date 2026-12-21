// ============================================================
//  BEREICH „KONZENTRATION“ – genau hinsehen, nicht ablenken lassen
// ============================================================

import { mischen, zufall } from '../../../js/lernspiele/werkzeuge.js';
import { beiTipp, runden, zahl } from '../kontext.js';
import { FARBEN, FAST_GLEICH } from '../daten.js';

// ---------- Farbwörter (Stroop) ----------
function farbwoerter(k) {
  const farben = FARBEN.slice(0, k.stufe >= 6 ? 6 : 4);
  const wechsel = k.stufe >= 4;          // mal Farbe, mal Wort gefragt
  const bunteKnoepfe = k.stufe >= 7;     // auch die Knöpfe lenken ab
  const sek = k.check ? 30 : 45;
  let richtig = 0, falsch = 0, ziel = null, zu = false, letzte = '';

  function neu() {
    let wort, farbe;
    do {
      wort = zufall(farben);
      farbe = Math.random() < (k.stufe <= 2 ? 0.4 : 0.15) ? wort : zufall(farben);
    } while (wort.name + farbe.name === letzte);
    letzte = wort.name + farbe.name;
    const fragtWort = wechsel && Math.random() < 0.4;
    ziel = (fragtWort ? wort : farbe).name;
    k.wurzel.innerHTML = `<p class="hilfe-text gross">${fragtWort ? 'Welches Wort <b>steht</b> da?' : 'Welche <b>Farbe</b> hat die Schrift?'}</p>
      <div class="aufgabe farbwort" style="color:${farbe.wert}">${wort.name.toUpperCase()}</div>
      <div class="wahl ${farben.length > 4 ? 'drei' : ''} farbwahl">${farben.map((f) => `<button type="button" data-f="${f.name}">${
    bunteKnoepfe ? `<span style="color:${zufall(farben).wert}" class="bunt">${f.name}</span>` : `<i style="background:${f.wert}"></i>${f.name}`}</button>`).join('')}</div>`;
    zu = false;
    k.oben(`✓ ${richtig}`, '', falsch ? `✗ ${falsch}` : '');
  }
  beiTipp(k.wurzel, '[data-f]', async (b) => {
    if (zu) return;
    zu = true;
    if (b.dataset.f === ziel) { richtig++; b.classList.add('richtig'); k.gut(); await k.warte(130); } else {
      falsch++; b.classList.add('falsch'); k.schlecht();
      k.wurzel.querySelector(`[data-f="${ziel}"]`).classList.add('richtig');
      await k.warte(800);
    }
    neu();
  });
  neu();
  k.zeit(sek, () => {
    const netto = Math.max(0, richtig - falsch);
    k.fertig({ quote: netto / (12 + k.stufe * 1.5), mass: Math.min(100, Math.round(netto * 3.8)), werte: [[richtig, 'richtig'], [falsch, 'falsch']] });
  });
}

// ---------- Zahlen-Jagd (Schulte-Tafel) ----------
function zahlenjagd(k) {
  const n = k.stufe === 1 ? 3 : k.stufe <= 4 ? 4 : k.stufe <= 8 ? 5 : 6;
  const rueckwaerts = [4, 7, 8, 10].includes(k.stufe);
  const alle = Array.from({ length: n * n }, (_, i) => i + 1);
  const ziel = rueckwaerts ? [...alle].reverse() : alle;
  k.wurzel.innerHTML = `<p class="hilfe-text gross"></p><div class="raster jagd" style="--s:${n};--z:${n}">
    ${mischen(alle).map((z) => `<button type="button" class="feld" data-z="${z}">${z}</button>`).join('')}</div>`;
  const hilfe = k.wurzel.querySelector('.hilfe-text');
  let i = 0, fehler = 0;
  const beginn = performance.now();
  const zeige = () => {
    hilfe.innerHTML = `Finde die <b>${ziel[i]}</b>${i === 0 ? (rueckwaerts ? ' und zähle rückwärts!' : ' und zähle weiter!') : ''}`;
    k.oben(`${i}/${ziel.length}`, '', fehler ? `✗ ${fehler}` : '');
  };
  zeige();
  beiTipp(k.wurzel, '.feld', async (b) => {
    if (i >= ziel.length || b.classList.contains('erledigt')) return;
    if (Number(b.dataset.z) !== ziel[i]) {
      fehler++; k.schlecht(); b.classList.add('schlecht'); zeige();
      await k.warte(300); b.classList.remove('schlecht');
      return;
    }
    i++; k.tick(); b.classList.add('erledigt');
    if (i < ziel.length) { zeige(); return; }
    const sek = (performance.now() - beginn) / 1000;
    k.gut(); k.oben(`${i}/${i}`);
    await k.warte(500);
    const proZahl = (sek + fehler) / ziel.length;
    const soll = n === 6 ? 2.3 : 2;
    k.fertig({
      quote: Math.max(0.2, 1 - (proZahl / soll - 1) * 0.5),
      mass: Math.min(100, Math.round(100 / proZahl)),
      werte: [[`${sek.toFixed(1).replace('.', ',')} s`, 'Zeit'], [fehler, 'Fehler']],
    });
  });
}

// ---------- Finde den Anderen ----------
function finde(k) {
  const [s, z] = [[3, 3], [4, 3], [4, 4], [5, 4], [5, 5], [6, 5], [6, 5], [7, 5], [7, 6], [8, 6]][k.stufe - 1];
  const paare = FAST_GLEICH[k.stufe <= 3 ? 0 : k.stufe <= 6 ? 1 : 2];
  let richtig = 0, falsch = 0, zu = false, letztes = null;
  function neu() {
    let paar;
    do paar = zufall(paare); while (paar === letztes);
    letztes = paar;
    const [viele, einer] = mischen(paar);
    const ort = zahl(0, s * z - 1);
    k.wurzel.innerHTML = `<p class="hilfe-text">Eins ist <b>anders</b>. Finde es!</p><div class="raster bildfeld" style="--s:${s};--z:${z}">
      ${Array.from({ length: s * z }, (_, i) => `<button type="button" class="feld" data-ok="${i === ort ? 1 : ''}">${i === ort ? einer : viele}</button>`).join('')}</div>`;
    zu = false;
    k.oben(`✓ ${richtig}`, '', falsch ? `✗ ${falsch}` : '');
  }
  beiTipp(k.wurzel, '.feld', async (b) => {
    if (zu) return;
    if (b.dataset.ok) { zu = true; richtig++; b.classList.add('gut'); k.gut(); await k.warte(220); neu(); } else {
      falsch++; b.classList.add('schlecht'); k.schlecht();
      k.oben(`✓ ${richtig}`, '', `✗ ${falsch}`);
      await k.warte(300); b.classList.remove('schlecht');
    }
  });
  neu();
  k.zeit(45, () => k.fertig({ quote: (richtig - falsch * 0.5) / (k.stufe <= 6 ? 14 : 10), werte: [[richtig, 'gefunden'], [falsch, 'daneben']] }));
}

// ---------- Wer ist im Haus? ----------
function haus(k) {
  runden(k, 4, async (r) => {
    const tier = zufall(['🐑', '🐓', '🐇', '🐈', '🐕', '🐖']);
    const dauer = 1500 - k.stufe * 85;
    let drin = zahl(1, 2 + Math.min(4, Math.floor(k.stufe / 2)));
    k.wurzel.innerHTML = `<p class="hilfe-text gross">Im Haus ${drin === 1 ? 'ist' : 'sind'} <b>${drin}</b> ${tier}. Zähle mit!</p>
      <div class="hof"><div class="haus-bild">🏠</div></div><div class="wahl vier"></div>`;
    const hof = k.wurzel.querySelector('.hof'), hilfe = k.wurzel.querySelector('.hilfe-text');
    await k.warte(2000);
    hilfe.textContent = 'Wer geht rein, wer geht raus?';
    const laufe = (rein, n) => {
      for (let i = 0; i < n; i++) {
        const el = document.createElement('span');
        el.className = 'laeufer';
        el.textContent = tier;
        el.style.top = `${46 + (i % 3) * 15}%`;
        hof.append(el);
        const versatz = i * 5;
        // rein: von links bis hinter das Haus · raus: vom Haus nach rechts
        const [von, bis] = rein ? [-12 - versatz, 46] : [46, 108 + versatz];
        const a = el.animate([{ left: `${von}%` }, { left: `${bis}%` }], { duration: dauer, easing: 'linear', fill: 'forwards' });
        a.onfinish = () => el.remove();
      }
    };
    const schritte = 3 + Math.floor(k.stufe / 2) + (r > 1 ? 1 : 0);
    const viel = k.stufe >= 7 ? 3 : k.stufe >= 3 ? 2 : 1;
    for (let i = 0; i < schritte; i++) {
      const beide = k.stufe >= 5 && Math.random() < 0.4;
      const reinZuerst = drin === 0 || (drin < 9 && Math.random() < 0.55);
      let rein = reinZuerst || beide ? zahl(1, viel) : 0;
      const raus = !reinZuerst || (beide && drin > 0) ? zahl(1, Math.min(viel, drin)) : 0;
      if (drin + rein - raus > 12) rein = 0;
      if (rein) laufe(true, rein);
      if (raus) laufe(false, raus);
      drin += rein - raus;
      await k.warte(dauer + 180);
    }
    hilfe.innerHTML = `Wie viele ${tier} sind jetzt <b>im Haus</b>?`;
    const ab = Math.max(0, drin - zahl(0, 3));
    k.wurzel.querySelector('.wahl').innerHTML = [0, 1, 2, 3].map((x) => `<button type="button" data-n="${ab + x}">${ab + x}</button>`).join('');
    return new Promise((fertig) => {
      let zu = false;
      beiTipp(k.wurzel.querySelector('.wahl'), 'button', async (b) => {
        if (zu) return;
        zu = true;
        const ok = Number(b.dataset.n) === drin;
        b.classList.add(ok ? 'richtig' : 'falsch');
        k.wurzel.querySelector(`[data-n="${drin}"]`).classList.add('richtig');
        k.wurzel.querySelector('.haus-bild').innerHTML = `<small>${tier.repeat(drin) || '–'}</small>`;
        if (ok) k.gut(); else k.schlecht();
        await k.warte(1500);
        fertig(ok);
      });
    });
  });
}

// ---------- Hütchenspiel ----------
function huetchen(k) {
  const anzahl = k.stufe >= 8 ? 5 : k.stufe >= 5 ? 4 : 3;
  const tempo = 640 - k.stufe * 42;
  const x = (platz) => (platz + 0.5) * (100 / anzahl);
  runden(k, 5, async (r) => {
    k.wurzel.innerHTML = `<p class="hilfe-text gross">Merke dir, wo der Ball liegt!</p><div class="tisch" style="--n:${anzahl}"><span class="ball">🔴</span>
      ${Array.from({ length: anzahl }, (_, i) => `<button type="button" class="hut" data-i="${i}" disabled aria-label="Hütchen"><i></i></button>`).join('')}</div>`;
    const huete = [...k.wurzel.querySelectorAll('.hut')], ball = k.wurzel.querySelector('.ball'), hilfe = k.wurzel.querySelector('.hilfe-text');
    const platz = huete.map((_, i) => i);
    const mitBall = zahl(0, anzahl - 1);
    const lege = () => { huete.forEach((h, i) => { h.style.left = `${x(platz[i])}%`; }); ball.style.left = `${x(platz[mitBall])}%`; };
    lege();
    huete[mitBall].classList.add('hoch');
    await k.warte(1300);
    huete[mitBall].classList.remove('hoch');
    await k.warte(400);
    ball.hidden = true;
    hilfe.textContent = 'Nicht aus den Augen lassen!';
    const tausche = 3 + k.stufe + (r > 2 ? 2 : 0);
    let vorher = '';
    for (let t = 0; t < tausche; t++) {
      let a, b;
      do [a, b] = mischen(huete.map((_, i) => i)); while ([a, b].sort().join() === vorher);
      vorher = [a, b].sort().join();
      const ms = tempo * (1 + Math.abs(platz[a] - platz[b]) * 0.12);
      // Einer läuft vorn (unten), einer hinten (oben) vorbei – so kann man ihnen folgen
      [[a, b, 26], [b, a, -26]].forEach(([w, z, hoehe]) => {
        huete[w].style.zIndex = hoehe > 0 ? 3 : 1;
        huete[w].animate([
          { left: `${x(platz[w])}%`, marginTop: '0px' },
          { left: `${(x(platz[w]) + x(platz[z])) / 2}%`, marginTop: `${hoehe}px` },
          { left: `${x(platz[z])}%`, marginTop: '0px' }], { duration: ms, easing: 'linear' });
      });
      [platz[a], platz[b]] = [platz[b], platz[a]];
      lege();
      await k.warte(ms + 60);
    }
    // Reihenfolge im Dokument an die Plätze angleichen (für Pfeiltasten egal, für Vorlesen besser)
    huete.forEach((h) => { h.disabled = false; });
    hilfe.innerHTML = 'Wo ist der <b>Ball</b>?';
    return new Promise((fertig) => {
      let zu = false;
      beiTipp(k.wurzel, '.hut', async (h) => {
        if (zu) return;
        zu = true;
        const ok = Number(h.dataset.i) === mitBall;
        ball.hidden = false;
        h.classList.add('hoch'); huete[mitBall].classList.add('hoch');
        if (ok) k.gut(); else k.schlecht();
        hilfe.textContent = ok ? 'Richtig!' : 'Leider nein – hier war er.';
        await k.warte(1300);
        fertig(ok);
      });
    });
  });
}

export const KONZENTRATION = [
  { id: 'farbwoerter', name: 'Farbwörter', symbol: '🎨', kurz: true, text: 'ROT in Blau geschrieben?', trainiert: 'Ablenkung ausblenden', anleitung: 'Da steht ein Farbwort in einer anderen Farbe. Achte genau auf die Frage: Meist zählt die <b>Farbe</b> der Schrift, nicht das Wort. Ab Stufe 4 wechselt die Frage.', starte: farbwoerter },
  { id: 'zahlenjagd', name: 'Zahlen-Jagd', symbol: '🎯', kurz: true, text: 'Alle Zahlen der Reihe nach', trainiert: 'Schnell suchen, Überblick behalten', anleitung: 'Tippe die Zahlen so schnell du kannst der Reihe nach an. In manchen Stufen geht es rückwärts.', starte: zahlenjagd },
  { id: 'finde', name: 'Finde den Anderen', symbol: '🔍', kurz: true, text: 'Eins passt nicht dazu', trainiert: 'Genau hinsehen', anleitung: 'Alle Bilder sind gleich, nur eines nicht. Finde in 45 Sekunden so viele wie möglich.', starte: finde },
  { id: 'haus', name: 'Wer ist im Haus?', symbol: '🏠', kurz: true, text: 'Rein und raus mitzählen', trainiert: 'Mitzählen und im Kopf behalten', anleitung: 'Tiere laufen von links ins Haus hinein und rechts wieder hinaus. Zähle im Kopf mit: Wie viele sind am Ende drin?', starte: haus },
  { id: 'huetchen', name: 'Hütchenspiel', symbol: '🎩', kurz: true, text: 'Wo ist der Ball?', trainiert: 'Dranbleiben mit den Augen', anleitung: 'Der Ball liegt unter einem Hütchen. Die Hütchen tauschen die Plätze. Lass das richtige nicht aus den Augen!', starte: huetchen },
];
