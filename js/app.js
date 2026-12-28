// ============================================================
//  MANTEL – Startseite
//  Zeigt alle Module aus modules.js in drei Ansichten:
//  Kacheln, Liste und DOS (Retro).
// ============================================================

import { MODULE, KATEGORIEN } from './modules.js';
import { iconSvg } from './icons.js';
import { startLink } from './launch.js';
import { ladeEinstellungen, speichereEinstellungen } from './storage.js';
import { erstelleSteuerung } from './input.js';
import { richteVollbildEin } from './vollbild.js';
import { oeffneSpiel, beimSchliessen, spielOffen } from './spielrahmen.js';
import { aktivesProfil } from './profile.js';
import { oeffneProfilwahl, profilwahlOffen, profilwahlEbene, avatarHtml } from './profilwahl.js';
import { oeffneStatistik, schliesseStatistik, statistikOffen, statistikEbene } from './statistikansicht.js';

const inhalt = document.getElementById('inhalt');
const hinweis = document.getElementById('hinweis');
const ansichtKnoepfe = [...document.querySelectorAll('[data-ansicht]')];
const werSpieltKnopf = document.getElementById('wer-spielt');
const ANSICHTEN = ['kacheln', 'liste', 'dos'];

const einstellungen = ladeEinstellungen();
let ansicht = ANSICHTEN.includes(einstellungen.ansicht) ? einstellungen.ansicht : 'kacheln';
let dosAuswahl = 0;
let waehltFavoriten = false;      // gerade werden Favoriten ausgesucht
let zeigtWeitere = false;         // die Spiele hinter den Favoriten sind ausgeklappt

// ---------- Hilfen ----------
function html(text) {
  return String(text).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
}

let hinweisTimer = 0;
function zeigeHinweis(text) {
  hinweis.textContent = text;
  hinweis.classList.add('sichtbar');
  clearTimeout(hinweisTimer);
  hinweisTimer = setTimeout(() => hinweis.classList.remove('sichtbar'), 1800);
}

function starte(modul) {
  if (!modul.bereit) {
    zeigeHinweis(`${modul.name} kommt bald!`);
    return false;
  }
  oeffneSpiel(startLink(modul, { player: spieler.id, ansicht }));
  return true;
}

// ---------- Wer spielt? ----------
let spieler = aktivesProfil();

function zeigeSpieler() {
  werSpieltKnopf.innerHTML = `${avatarHtml(spieler)}<span>${html(spieler.name)}</span>`;
}

function waehleSpieler() {
  oeffneProfilwahl((p) => {
    spieler = p;
    sessionStorage.setItem('spielesammlung.spielerGewaehlt', '1');
    zeigeSpieler();
    waehltFavoriten = zeigtWeitere = false;
    zeichne();
  });
}

werSpieltKnopf.addEventListener('click', waehleSpieler);
document.getElementById('statistik').addEventListener('click', () => oeffneStatistik(spieler.id));

// ---------- Favoriten (jedes Profil hat eigene) ----------
//  Gespeichert in den Einstellungen des Mantels: favoriten: { "<profil-id>": ["schach", "karten"] }
//  Mit Favoriten stehen nur sie vorn, alles andere klappt man bei Bedarf auf.
const favoriten = () => (ladeEinstellungen().favoriten?.[spieler.id] ?? []).filter((id) => MODULE.some((m) => m.id === id));

function schalteFavorit(id) {
  const alle = ladeEinstellungen(), meine = favoriten();
  const neu = meine.includes(id) ? meine.filter((x) => x !== id) : [...meine, id];
  speichereEinstellungen({ ...alle, favoriten: { ...alle.favoriten, [spieler.id]: neu } });
}

/** Was steht auf der Startseite? [{ titel, eintraege }] und wie viele Spiele noch dahinter liegen */
function abschnitte() {
  const nach = (liste) => KATEGORIEN.map((kat) => ({ titel: kat.titel, eintraege: liste.filter((m) => m.kategorie === kat.id) })).filter((a) => a.eintraege.length);
  const meine = favoriten();
  if (waehltFavoriten || !meine.length) return { teile: nach(MODULE), dahinter: 0 };
  const andere = MODULE.filter((m) => !meine.includes(m.id));
  const vorn = { titel: 'Favoriten', eintraege: meine.map((id) => MODULE.find((m) => m.id === id)) };
  return { teile: [vorn, ...(zeigtWeitere ? nach(andere) : [])], dahinter: andere.length };
}

const schalter = {
  waehlen: () => { waehltFavoriten = !waehltFavoriten; zeigtWeitere = false; zeichne(); scrollTo(0, 0); },
  weitere: () => { zeigtWeitere = !zeigtWeitere; zeichne(); },
};

// ---------- Kacheln & Liste ----------
const PFEIL = '<svg class="pfeil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5 l7 7 l-7 7"/></svg>';

function zeichneKarten() {
  const { teile, dahinter } = abschnitte(), meine = favoriten();
  const stern = (m) => (waehltFavoriten ? `<span class="stern" aria-hidden="true">${meine.includes(m.id) ? '★' : '☆'}</span>` : '');
  inhalt.innerHTML = (waehltFavoriten ? '<p class="favoriten-hilfe">Tippe an, was vorn stehen soll. Alles andere bleibt da und liegt dahinter.</p>' : '')
    + teile.map((teil, i) => `
      <section class="abschnitt">
        <div class="abschnitt-kopf"><h2>${html(teil.titel)}</h2>${i ? '' : `<button type="button" class="mehr-knopf${waehltFavoriten ? ' fertig' : ''}" data-schalter="waehlen">${waehltFavoriten ? 'Fertig' : '☆ Favoriten wählen'}</button>`}</div>
        <div class="gitter">
          ${teil.eintraege.map((m) => `
            <button type="button" class="eintrag" data-id="${html(m.id)}" ${waehltFavoriten ? `aria-pressed="${meine.includes(m.id)}"` : ''}>${stern(m)}
              <span class="icon" style="--farbe:${html(m.farbe)}">${iconSvg(m)}</span>
              <span class="name">${html(m.name)}</span>
              <span class="info">${html(m.beschreibung)}</span>
              ${ansicht === 'liste' && !waehltFavoriten ? PFEIL : ''}
            </button>`).join('')}
        </div>
      </section>`).join('')
    + (dahinter ? `<button type="button" class="mehr-knopf weitere" data-schalter="weitere">${zeigtWeitere ? 'Weniger zeigen' : `Alle anderen zeigen (${dahinter})`}</button>` : '');
}

// ---------- DOS ----------
function dosName(modul) {
  const basis = modul.id.toUpperCase()
    .replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/ß/g, 'SS')
    .replace(/[^A-Z0-9]/g, '').slice(0, 8);
  return basis.padEnd(9) + 'EXE';
}

function dosText(text) {
  return html(text.replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss'));
}

function zeichneDos() {
  const z = (t = '', klasse = '') => `<span class="zeile ${klasse}">${t}</span>`;
  let nr = 0;
  let teile = [
    z('<span class="hell">SPIELESAMMLUNG-DOS  Version 1.0</span>'),
    z('Freier Speicher: 640 KB'),
    z(),
  ];
  const { teile: verzeichnisse, dahinter } = abschnitte(), meine = favoriten();
  const befehl = (id, text) => teile.push(`<button type="button" class="datei" data-schalter="${id}" data-nr="${nr++}">${text}</button>`);
  if (waehltFavoriten) teile.push(z('Antippen, was vorn stehen soll. [*] = Favorit'), z());
  befehl('waehlen', waehltFavoriten ? '[ FERTIG ]' : '[ FAVORITEN WAEHLEN ]');
  teile.push(z());
  for (const { titel, eintraege } of verzeichnisse) {
    const ordner = dosText(titel).toUpperCase();
    teile.push(z(`C:\\&gt; DIR ${ordner}`), z(), z(` Verzeichnis von C:\\${ordner}`), z());
    for (const m of eintraege) {
      teile.push(`<button type="button" class="datei" data-id="${html(m.id)}" data-nr="${nr++}">${waehltFavoriten ? (meine.includes(m.id) ? '[*] ' : '[ ] ') : '  '}${dosName(m)}   ${dosText(m.beschreibung)}</button>`);
    }
    teile.push(z(`        ${eintraege.length} Datei(en)`), z());
  }
  if (dahinter) { befehl('weitere', zeigtWeitere ? '[ WENIGER ZEIGEN ]' : `[ ALLE ANDEREN ZEIGEN: ${dahinter} ]`); teile.push(z()); }
  teile.push(`<span id="dos-ausgabe"></span>`);
  teile.push(z('C:\\&gt; <span class="cursor">&nbsp;</span>'));
  teile.push(z(), z('Pfeiltasten + ENTER oder antippen'));
  inhalt.innerHTML = `<div class="terminal">${teile.join('')}</div>`;
  markiereDos();
}

function dosDateien() {
  return [...inhalt.querySelectorAll('.datei')];
}

function markiereDos() {
  dosDateien().forEach((el, i) => el.classList.toggle('aktiv', i === dosAuswahl));
}

function dosStarte(modul) {
  const ausgabe = document.getElementById('dos-ausgabe');
  const datei = dosName(modul).replace(/\s+/, '.');
  if (modul.bereit) {
    ausgabe.innerHTML = `<span class="zeile">C:\\&gt; ${datei}</span><span class="zeile">Lade ${datei} ...</span>`;
    setTimeout(() => starte(modul), 400);
  } else {
    ausgabe.innerHTML = `<span class="zeile">C:\\&gt; ${datei}</span>`
      + `<span class="zeile">${datei} wird noch programmiert.</span>`
      + `<span class="zeile">Bitte spaeter erneut versuchen.</span><span class="zeile"></span>`;
  }
}

// ---------- Ansicht wechseln ----------
function zeichne() {
  document.body.classList.toggle('dos', ansicht === 'dos');
  inhalt.className = `ansicht-${ansicht}`;
  ansichtKnoepfe.forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.ansicht === ansicht)));
  if (ansicht === 'dos') zeichneDos(); else zeichneKarten();
}

function wechsleAnsicht(neu) {
  if (neu === ansicht) return;
  ansicht = neu;
  speichereEinstellungen({ ...ladeEinstellungen(), ansicht });
  zeichne();
}

ansichtKnoepfe.forEach((k) => k.addEventListener('click', () => wechsleAnsicht(k.dataset.ansicht)));

inhalt.addEventListener('click', (e) => {
  const s = e.target.closest('[data-schalter]')?.dataset.schalter;
  if (s) {
    schalter[s]();
    dosAuswahl = Math.min(dosAuswahl, Math.max(0, dosDateien().length - 1));
    inhalt.querySelector(`[data-schalter="${s}"]`)?.focus({ preventScroll: true });
    return;
  }
  const el = e.target.closest('[data-id]');
  if (!el) return;
  const modul = MODULE.find((m) => m.id === el.dataset.id);
  if (!modul) return;
  if (waehltFavoriten) {
    dosAuswahl = Number(el.dataset.nr ?? 0);
    schalteFavorit(modul.id);
    zeichne();
    inhalt.querySelector(`[data-id="${modul.id}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (ansicht === 'dos') {
    dosAuswahl = Number(el.dataset.nr);
    markiereDos();
    dosStarte(modul);
  } else {
    starte(modul);
  }
});

// ---------- Steuerung (Tastatur / Gamepad) ----------
// Sucht das nächste Element in einer Richtung, damit Pfeiltasten
// in Kacheln und Liste natürlich funktionieren.
function naechstesElement(aktuell, alle, richtung) {
  const a = aktuell.getBoundingClientRect();
  const ax = a.left + a.width / 2;
  const ay = a.top + a.height / 2;
  let bestes = null;
  let besterWert = Infinity;
  for (const el of alle) {
    if (el === aktuell) continue;
    const b = el.getBoundingClientRect();
    const dx = b.left + b.width / 2 - ax;
    const dy = b.top + b.height / 2 - ay;
    const passt = { hoch: dy < -4, runter: dy > 4, links: dx < -4, rechts: dx > 4 }[richtung];
    if (!passt) continue;
    const quer = richtung === 'hoch' || richtung === 'runter' ? Math.abs(dx) : Math.abs(dy);
    const laengs = richtung === 'hoch' || richtung === 'runter' ? Math.abs(dy) : Math.abs(dx);
    const wert = laengs + quer * 3;
    if (wert < besterWert) { besterWert = wert; bestes = el; }
  }
  return bestes;
}

function bewege(richtung) {
  const ebene = profilwahlEbene() ?? statistikEbene();
  if (ebene) {
    const alle = [...ebene.querySelectorAll('button')];
    const aktuell = alle.includes(document.activeElement) ? document.activeElement : null;
    const ziel = aktuell ? naechstesElement(aktuell, alle, richtung) : alle[0];
    if (ziel) ziel.focus();
    else if (statistikOffen()) ebene.scrollBy({ top: { hoch: -160, runter: 160 }[richtung] ?? 0 });
    return;
  }
  if (ansicht === 'dos') {
    const anzahl = dosDateien().length;
    if (richtung === 'hoch') dosAuswahl = (dosAuswahl - 1 + anzahl) % anzahl;
    if (richtung === 'runter') dosAuswahl = (dosAuswahl + 1) % anzahl;
    markiereDos();
    dosDateien()[dosAuswahl]?.scrollIntoView({ block: 'nearest' });
    return;
  }
  const alle = [...inhalt.querySelectorAll('.eintrag, .mehr-knopf')];
  const aktuell = alle.includes(document.activeElement) ? document.activeElement : null;
  const ziel = aktuell ? naechstesElement(aktuell, alle, richtung) : alle[0];
  ziel?.focus();
  ziel?.scrollIntoView({ block: 'nearest' });
}

// Läuft ein Spiel im Rahmen, gehört die Steuerung (z. B. das Gamepad) dem Spiel.
const steuerung = erstelleSteuerung();
const ohneSpiel = (fn) => () => { if (!spielOffen()) fn(); };
['hoch', 'runter', 'links', 'rechts'].forEach((r) => steuerung.bei(r, ohneSpiel(() => bewege(r))));
steuerung.bei('ok', ohneSpiel(() => {
  if (profilwahlOffen()) {
    if (document.activeElement?.matches('.profilwahl button')) document.activeElement.click();
  } else if (statistikOffen()) {
    if (document.activeElement?.matches('.statistik button')) document.activeElement.click();
  } else if (ansicht === 'dos') {
    dosDateien()[dosAuswahl]?.click();
  } else if (document.activeElement?.matches('.eintrag, .mehr-knopf, [data-ansicht], .statistik-knopf')) {
    document.activeElement.click();
  }
}));
steuerung.bei('zurueck', ohneSpiel(() => { if (statistikOffen()) schliesseStatistik(); else if (waehltFavoriten) schalter.waehlen(); }));

richteVollbildEin(document.getElementById('vollbild'));
// Zurück aus einem Spiel: Spieler und Kacheln frisch anzeigen
beimSchliessen(() => {
  spieler = aktivesProfil();
  zeigeSpieler();
  zeichne();
});
zeichne();
zeigeSpieler();
// Beim Öffnen der App einmal fragen, wer spielt (wie bei Streaming-Apps)
if (!sessionStorage.getItem('spielesammlung.spielerGewaehlt')) waehleSpieler();

// ---------- Offline-Modus ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
