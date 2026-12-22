// ============================================================
//  MATHE – Aufgaben erzeugen
//
//  Jede Aufgabe hat das gemeinsame Lernspiele-Format
//  (siehe js/lernspiele/formate.js):
//    { id, frage: '7 · 8 = ?', antwort: '56', optionen: [...], hilfe, bild }
//
//  Didaktik (nach PIKAS „1×1 richtig üben“ und gängigen Schulbüchern):
//  Zuerst die Kernaufgaben (1·, 2·, 5·, 10·), daraus werden alle
//  anderen abgeleitet: 4· = 2· verdoppelt, 6· = 5· + 1·, 9· = 10· − 1· …
//  Deshalb zeigt der Tipp bei einem Fehler immer den Rechenweg über
//  eine Kernaufgabe und ein Punktefeld, in dem man das sieht.
// ============================================================

import { mischen } from '../../js/lernspiele/werkzeuge.js';

// ---------- Themen ----------
//  art: mal | geteilt | malgeteilt | plusminus
//  reihen: welche Einmaleins-Reihen (n · reihe)
//  faktoren: welche Malnehmer (Standard 1–10)
export const REIHEN_FOLGE = [2, 10, 5, 'kern', 4, 8, 3, 6, 9, 7, 'alle', 'geteilt'];
// Großes 1×1: erst 11, 12, 15, 20 (leicht über 10 + …), dann der Rest
export const REIHEN_GROSS = [11, 12, 15, 20, 13, 14, 16, 17, 18, 19, 'gross', 'quadrat', 'gross20'];
export const PLUSMINUS = ['plus20', 'plus100', 'plus1000', 'doppelhalb'];

const ALLE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const ELF_BIS_20 = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

export function thema(id) {
  if (typeof id === 'number' || /^\d+$/.test(id)) {
    const r = Number(id);
    return { id: String(r), titel: `${r}er-Reihe`, art: 'mal', reihen: [r], faktoren: ALLE, symbol: String(r), gross: r > 10 };
  }
  return THEMEN[id] ?? THEMEN.alle;
}

export const THEMEN = {
  kern: { id: 'kern', titel: 'Kernaufgaben', untertitel: '1·, 2·, 5·, 10· aller Reihen', art: 'mal', reihen: ALLE, faktoren: [1, 2, 5, 10], symbol: '★' },
  alle: { id: 'alle', titel: 'Ganzes 1×1', untertitel: 'alle Reihen gemischt', art: 'mal', reihen: ALLE, faktoren: ALLE, symbol: '×' },
  geteilt: { id: 'geteilt', titel: 'Geteilt', untertitel: 'Umkehraufgaben, z. B. 56 : 8', art: 'geteilt', reihen: ALLE, faktoren: ALLE, symbol: ':' },
  malgeteilt: { id: 'malgeteilt', titel: 'Mal & Geteilt', untertitel: 'alles gemischt', art: 'malgeteilt', reihen: ALLE, faktoren: ALLE, symbol: '×:' },
  gross: { id: 'gross', titel: 'Großes 1×1 gemischt', untertitel: '11er- bis 20er-Reihe, mal 1 bis 10', art: 'mal', reihen: ELF_BIS_20, faktoren: ALLE, symbol: '×', gross: true },
  quadrat: { id: 'quadrat', titel: 'Quadratzahlen', untertitel: '11 · 11 bis 20 · 20', art: 'mal', reihen: ELF_BIS_20, faktoren: ELF_BIS_20, quadrat: true, symbol: 'n²', gross: true },
  gross20: { id: 'gross20', titel: 'Profi: bis 20 · 20', untertitel: 'z. B. 17 · 13 – für Rechen-Profis', art: 'mal', reihen: ELF_BIS_20, faktoren: ELF_BIS_20, symbol: '20²', gross: true },
  plus20: { id: 'plus20', titel: 'Plus & Minus bis 20', untertitel: 'mit Zehnerübergang', art: 'plusminus', bis: 20, symbol: '±' },
  plus100: { id: 'plus100', titel: 'Plus & Minus bis 100', untertitel: 'Zehner und Einer', art: 'plusminus', bis: 100, symbol: '±' },
  plus1000: { id: 'plus1000', titel: 'Plus & Minus bis 1000', untertitel: 'Hunderter, Zehner, Einer', art: 'plusminus', bis: 1000, symbol: '±' },
  doppelhalb: { id: 'doppelhalb', titel: 'Verdoppeln & Halbieren', untertitel: 'z. B. das Doppelte von 36', art: 'doppelhalb', symbol: '½' },
};

/** Welches Thema passt zur Klassenstufe (difficulty 1–5)? */
export function themaFuerKlasse(klasse) {
  return { 1: 'plus20', 2: 'kern', 3: 'alle', 4: 'malgeteilt', 5: 'malgeteilt' }[klasse] ?? 'alle';
}

// ---------- Punktefeld als Bild ----------
//  a Zeilen mit je b Punkten. „teil“ färbt die ersten Zeilen anders,
//  damit man die Kernaufgabe sieht (z. B. 7 · 8 = 5 · 8 + 2 · 8).
export function punktefeld(a, b, teil = 0) {
  const g = 22, r = 8;
  const w = b * g + (b > 5 ? 8 : 0), h = a * g + (a > 5 ? 8 : 0);
  let p = '';
  for (let z = 0; z < a; z++) {
    for (let s = 0; s < b; s++) {
      const x = s * g + g / 2 + (s >= 5 ? 8 : 0), y = z * g + g / 2 + (z >= 5 ? 8 : 0);
      p += `<circle cx="${x}" cy="${y}" r="${r}" class="${z < teil ? 'punkt-a' : 'punkt-b'}"/>`;
    }
  }
  return `<svg class="punktefeld" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${a} Reihen mit je ${b} Punkten">${p}</svg>`;
}

// ---------- Rechenweg über eine Kernaufgabe ----------
export function malTipp(a, b) {
  const m = (x) => x * b;
  const t = (x) => `<b>${x} · ${b} = ${m(x)}</b>`;
  switch (a) {
    case 1: return { text: `Einmal die ${b}: ${t(1)}`, teil: 0 };
    case 2: return { text: `Verdoppeln: ${b} + ${b} = ${m(2)}`, teil: 1 };
    case 3: return { text: `${t(2)}, dann noch einmal ${b} dazu.`, teil: 2 };
    case 4: return { text: `${t(2)} – das Doppelte davon.`, teil: 2 };
    case 5: return { text: `Die Hälfte von ${t(10)}.`, teil: 5 };
    case 6: return { text: `${t(5)}, dann noch einmal ${b} dazu.`, teil: 5 };
    case 7: return { text: `${t(5)}, dann noch ${t(2)} dazu.`, teil: 5 };
    case 8: return { text: `${t(10)}, dann ${t(2)} wegnehmen.`, teil: 8 };
    case 9: return { text: `${t(10)}, dann einmal ${b} wegnehmen.`, teil: 9 };
    case 10: return { text: `Eine Null anhängen: ${b} → ${m(10)}`, teil: 0 };
    default: return { text: '', teil: 0 };
  }
}

// ---------- Großes 1×1: Malkreuz (zerlegen in Zehner und Einer) ----------
//  13 · 7 → 10 · 7 + 3 · 7 = 70 + 21.  Das ist der Rechenweg aus der Grundschule.
export function malkreuz(a, b) {
  const teile = (x) => (x > 10 ? [10, x - 10] : [x]);
  const za = teile(a), zb = teile(b);
  let kopf = '<tr><th>·</th>' + zb.map((y) => `<th>${y}</th>`).join('') + '</tr>';
  let zeilen = za.map((x) => `<tr><th>${x}</th>${zb.map((y) => `<td>${x * y}</td>`).join('')}</tr>`).join('');
  const summanden = za.flatMap((x) => zb.map((y) => x * y));
  return {
    html: `<table class="malkreuz">${kopf}${zeilen}</table>`,
    text: `Zerlege in Zehner und Einer (Malkreuz) und zähle die Teile zusammen: <b>${summanden.join(' + ')} = ?</b>`,
  };
}

// ---------- falsche Antworten, die „typisch“ aussehen ----------
function ablenker(richtig, kandidaten, anzahl = 3) {
  const gut = [...new Set(kandidaten.filter((k) => Number.isInteger(k) && k >= 0 && k !== richtig))];
  const wahl = mischen(gut).slice(0, anzahl);
  let n = 1;
  while (wahl.length < anzahl) { // zur Not einfach daneben
    const k = richtig + (n % 2 ? n : -n);
    if (k >= 0 && k !== richtig && !wahl.includes(k)) wahl.push(k);
    n++;
  }
  return mischen([richtig, ...wahl]).map(String);
}

// ---------- einzelne Aufgaben ----------
export function malAufgabe(a, b) {
  const c = a * b;
  if (a > 10 || b > 10) {
    const k = malkreuz(a, b);
    const dreherG = Number(String(c).split('').reverse().join(''));
    return {
      id: `${a}x${b}`,
      frage: `${a} · ${b} = ?`,
      antwort: String(c),
      optionen: ablenker(c, [(a + 1) * b, (a - 1) * b, a * (b + 1), a * (b - 1), c + 10, c - 10, c + 1, c - 1, dreherG]),
      hilfe: `Tipp: ${k.text}`,
      bild: k.html,
    };
  }
  const tipp = malTipp(a, b);
  // Leichter über die Tauschaufgabe? (z. B. 7 · 2 → 2 · 7)
  const tausch = [1, 2, 5, 10].includes(b) && ![1, 2, 5, 10].includes(a)
    ? `<br>Oder tauschen: <b>${b} · ${a}</b> ist dasselbe.` : '';
  const dreher = c >= 10 ? Number(String(c).split('').reverse().join('')) : -1;
  return {
    id: `${a}x${b}`,
    frage: `${a} · ${b} = ?`,
    antwort: String(c),
    optionen: ablenker(c, [(a + 1) * b, (a - 1) * b, a * (b + 1), a * (b - 1), c + 1, c - 1, c + 10, c - 10, dreher]),
    hilfe: `Tipp: ${tipp.text}${tausch}`,
    bild: punktefeld(a, b, tipp.teil),
  };
}

export function geteiltAufgabe(a, b) {
  const c = a * b;
  return {
    id: `${c}:${b}`,
    frage: `${c} : ${b} = ?`,
    antwort: String(a),
    optionen: ablenker(a, [a + 1, a - 1, a + 2, a - 2, b === a ? a + 3 : b]),
    hilfe: `Tipp: Denk an die Malaufgabe: <b>? · ${b} = ${c}</b>. Wie oft passt die ${b} in die ${c}?`,
    bild: punktefeld(a, b, 0),
  };
}

export function plusMinusAufgabe(bis) {
  const plus = Math.random() < 0.5;
  let x, y;
  if (bis <= 20) {
    // Meist mit Zehnerübergang – das ist der schwierige Teil
    x = 2 + Math.floor(Math.random() * 9);       // 2–10
    y = 2 + Math.floor(Math.random() * 9);
    if (x + y > 20) y = 20 - x;
  } else if (bis <= 100) {
    x = 10 + Math.floor(Math.random() * 80);
    y = 2 + Math.floor(Math.random() * Math.min(48, bis - x - 1));
  } else {
    // bis 1000: mal ganze Hunderter, mal Zehner, mal Einer, mal alles
    x = 100 + Math.floor(Math.random() * 750);
    const art = Math.floor(Math.random() * 4);
    const platz = bis - x;
    y = art === 0 ? 100 * (1 + Math.floor(Math.random() * Math.max(1, Math.floor(platz / 100))))
      : art === 1 ? 10 * (1 + Math.floor(Math.random() * 9))
      : art === 2 ? 2 + Math.floor(Math.random() * 8)
      : 11 + Math.floor(Math.random() * Math.max(1, platz - 12));
    if (x + y > bis) y = Math.max(2, bis - x);
  }
  const summe = x + y;
  if (plus) {
    const bis10 = Math.ceil(x / 10) * 10 - x;
    const hilfe = bis10 > 0 && bis10 < y
      ? `Tipp: Erst bis zur ${x + bis10}: <b>${x} + ${bis10} = ${x + bis10}</b>, dann noch ${y - bis10} dazu.`
      : bis > 100 ? 'Tipp: Erst die Hunderter, dann die Zehner, dann die Einer.' : 'Tipp: Erst die Zehner, dann die Einer.';
    return { id: `${x}+${y}`, frage: `${x} + ${y} = ?`, antwort: String(summe), optionen: ablenker(summe, [summe + 1, summe - 1, summe + 10, summe - 10, summe + 2]), hilfe };
  }
  const diff = x;
  const runter = summe % 10;
  const hilfe = runter > 0 && runter < y
    ? `Tipp: Erst zur ${summe - runter}: <b>${summe} − ${runter} = ${summe - runter}</b>, dann noch ${y - runter} weg.`
    : `Tipp: Rechne von ${y} bis ${summe} hoch.`;
  return { id: `${summe}-${y}`, frage: `${summe} − ${y} = ?`, antwort: String(diff), optionen: ablenker(diff, [diff + 1, diff - 1, diff + 10, diff - 10, diff + 2]), hilfe };
}

export function doppelHalbAufgabe(gross = false) {
  const max = gross ? 500 : 50;
  if (Math.random() < 0.5) {
    const n = 2 + Math.floor(Math.random() * (max - 1));
    const d = 2 * n;
    return { id: `d${n}`, frage: `Das Doppelte von ${n} = ?`, antwort: String(d), optionen: ablenker(d, [d + 1, d - 1, d + 10, d - 10, n + 2]),
      hilfe: `Tipp: Verdopple Zehner und Einer einzeln: ${Math.floor(n / 10) * 10} + ${Math.floor(n / 10) * 10} und ${n % 10} + ${n % 10}.` };
  }
  const h = 1 + Math.floor(Math.random() * max);
  const n = 2 * h;
  return { id: `h${n}`, frage: `Die Hälfte von ${n} = ?`, antwort: String(h), optionen: ablenker(h, [h + 1, h - 1, h + 5, h - 5, n - 2]),
    hilfe: `Tipp: Teile die Zahl auf: ${Math.floor(n / 10) * 10} und ${n % 10}. Halbiere beide Teile und zähle zusammen.` };
}

/** Alle (a, b)-Paare eines Themas. */
function paare(t) {
  if (t.quadrat) return t.reihen.map((r) => [r, r]);
  const p = [];
  for (const b of t.reihen ?? []) for (const a of t.faktoren ?? ALLE) p.push([a, b]);
  return p;
}

/** Eine feste Übungsliste (z. B. 10 Aufgaben einer Reihe, gemischt). */
export function uebungsListe(t, anzahl = 10) {
  if (t.art === 'plusminus') return Array.from({ length: anzahl }, () => plusMinusAufgabe(t.bis));
  if (t.art === 'doppelhalb') return Array.from({ length: anzahl }, () => doppelHalbAufgabe());
  let liste = mischen(paare(t));
  // Bei einer einzelnen Reihe: alle 10 – 1· nur selten, dafür die schweren doppelt
  if (t.reihen.length === 1) liste = mischen(liste.filter(([a]) => a !== 1).concat(liste.filter(([a]) => a >= 6).slice(0, 1)));
  liste = liste.slice(0, anzahl);
  return liste.map(([a, b]) => {
    const geteilt = t.art === 'geteilt' || (t.art === 'malgeteilt' && Math.random() < 0.5);
    return geteilt ? geteiltAufgabe(a, b) : malAufgabe(a, b);
  });
}

/**
 * Aufgaben-Quelle für die Spielformen. Nimmt Aufgaben, die noch nicht
 * sitzen, öfter dran (Lernkartei-Prinzip), und wiederholt nicht sofort.
 */
export function erstelleQuelle(t, lernstand = null) {
  const letzte = [];
  const pool = paare(t);
  const gewicht = (id) => {
    const box = lernstand?.box(id) ?? 0;
    return 6 - Math.min(5, box);   // Box 0 = 6-fach, Box 5 = 1-fach
  };
  function waehle() {
    const kandidaten = pool.filter(([a, b]) => !letzte.includes(`${a}x${b}`));
    const liste = kandidaten.length ? kandidaten : pool;
    const summe = liste.reduce((s, [a, b]) => s + gewicht(`${a}x${b}`), 0);
    let z = Math.random() * summe;
    for (const p of liste) { z -= gewicht(`${p[0]}x${p[1]}`); if (z <= 0) return p; }
    return liste[liste.length - 1];
  }
  return {
    titel: t.titel,
    aufgabe() {
      if (t.art === 'plusminus') return plusMinusAufgabe(t.bis);
      if (t.art === 'doppelhalb') return doppelHalbAufgabe();
      const [a, b] = waehle();
      letzte.push(`${a}x${b}`);
      if (letzte.length > Math.min(4, pool.length - 1)) letzte.shift();
      const geteilt = t.art === 'geteilt' || (t.art === 'malgeteilt' && Math.random() < 0.5);
      return geteilt ? geteiltAufgabe(a, b) : malAufgabe(a, b);
    },
    gemerkt(aufgabe, richtig, ms) { lernstand?.merke(aufgabe.id, richtig, ms); },
  };
}

