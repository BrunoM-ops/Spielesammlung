// ============================================================
//  STATISTIK-ANSICHT im Mantel: Wer hat wie lange gespielt/gelernt?
//  Die Zahlen kommen fertig ausgewertet aus statistik.js.
// ============================================================

import { MODULE } from './modules.js';
import { iconSvg } from './icons.js';
import { alleProfile, GAST } from './profile.js';
import { avatarHtml } from './profilwahl.js';
import { auswertung, ladeStatistik, dauerText, tagesSchluessel, tagZurueck } from './statistik.js';

function html(text) {
  return String(text).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
}

const ZEITRAEUME = [
  { id: 'heute', titel: 'Heute', tage: 1 },
  { id: 'woche', titel: '7 Tage', tage: 7 },
  { id: 'monat', titel: '30 Tage', tage: 30 },
  { id: 'gesamt', titel: 'Gesamt', tage: 0 },
];
const KATEGORIEN = [
  { id: 'spiel', titel: 'Gespielt' },
  { id: 'lernen', titel: 'Gelernt' },
];

let ebene = null;
let wahl = { spieler: null, zeitraum: 'woche' };   // spieler null = alle
let saeulen = [];
let vorherFokus = null;

export const statistikOffen = () => ebene !== null;
export const statistikEbene = () => ebene;

/** Öffnet die Statistik, vorausgewählt ist der aktuelle Spieler. */
export function oeffneStatistik(spielerId = null) {
  if (ebene) return;
  wahl = { spieler: personen().some((p) => p.id === spielerId) ? spielerId : null, zeitraum: 'woche' };
  vorherFokus = document.activeElement;
  ebene = document.createElement('div');
  ebene.className = 'statistik';
  ebene.setAttribute('role', 'dialog');
  ebene.setAttribute('aria-modal', 'true');
  ebene.setAttribute('aria-label', 'Statistik');
  ebene.addEventListener('click', klick);
  ebene.addEventListener('pointerover', (e) => {
    const s = e.target.closest('.st-saeule');
    if (s && e.pointerType === 'mouse') zeigeSaeule(Number(s.dataset.nr));
  });
  ebene.addEventListener('focusin', (e) => {
    const s = e.target.closest('.st-saeule');
    if (s) zeigeSaeule(Number(s.dataset.nr));
  });
  document.body.append(ebene);
  document.body.classList.add('statistik-offen');
  zeichne();
  ebene.querySelector('.st-zu').focus();
}

export function schliesseStatistik() {
  ebene?.remove();
  ebene = null;
  document.body.classList.remove('statistik-offen');
  vorherFokus?.focus();
}

/** Alle Profile, dazu Gast und gelöschte Spieler, sofern sie Zeiten haben. */
function personen() {
  const profile = alleProfile();
  const uebrige = Object.entries(ladeStatistik().spieler)
    .filter(([id]) => !profile.some((p) => p.id === id))
    .map(([id, p]) => (id === GAST.id ? GAST : { id, name: `${p.name} (gelöscht)`, symbol: '👤', farbe: '#9a94a6' }));
  return [...profile, ...uebrige];
}

// ---------- Aufbau ----------
function zeichne() {
  const zeitraum = ZEITRAEUME.find((z) => z.id === wahl.zeitraum);
  const von = zeitraum.tage ? tagZurueck(zeitraum.tage - 1) : '';
  const daten = auswertung({ spieler: wahl.spieler, von });
  const leer = !daten.module.length;

  ebene.innerHTML = `
    <div class="st-karte">
      <div class="st-kopf">
        <h2>Statistik</h2>
        <button type="button" class="st-zu" data-aktion="zu">Fertig</button>
      </div>
      <div class="st-filter" role="group" aria-label="Spieler">
        ${knopf('spieler', '', 'Alle', wahl.spieler === null)}
        ${personen().map((p) => knopf('spieler', p.id, p.name, wahl.spieler === p.id, avatarHtml(p))).join('')}
      </div>
      <div class="st-filter" role="group" aria-label="Zeitraum">
        ${ZEITRAEUME.map((z) => knopf('zeitraum', z.id, z.titel, z.id === wahl.zeitraum)).join('')}
      </div>
      <div class="st-summen">
        ${KATEGORIEN.map((k) => `
          <div class="st-summe"><span>${punkt(k.id)}${k.titel}</span><b>${dauerText(daten[k.id])}</b></div>`).join('')}
      </div>
      ${leer ? '<p class="st-leer">Hier ist noch nichts. Sobald jemand spielt oder lernt, steht die Zeit hier.</p>' : `
        ${zeitraum.id === 'heute' ? '' : diagramm(daten, zeitraum)}
        ${wahl.spieler === null ? spielerListe(daten) : ''}
        ${KATEGORIEN.map((k) => modulListe(daten, k)).join('')}`}
    </div>`;
  if (saeulen.length && ebene.querySelector('.st-saeule')) zeigeSaeule(saeulen.length - 1);
}

function knopf(aktion, wert, text, aktiv, vorne = '') {
  return `<button type="button" class="st-wahl" data-aktion="${aktion}" data-wert="${html(wert)}" aria-pressed="${aktiv}">${vorne}<span>${html(text)}</span></button>`;
}

const punkt = (kategorie) => `<i class="st-punkt ${kategorie}" aria-hidden="true"></i>`;

// ---------- Listen ----------
function balken(teile, groesster) {
  return `<span class="st-balken" aria-hidden="true">${teile
    .filter((t) => t.sekunden > 0)
    .map((t) => `<i class="${t.kategorie}" style="width:${(t.sekunden / groesster) * 100}%"></i>`).join('')}</span>`;
}

function modulListe(daten, kategorie) {
  const eintraege = daten.module.filter((m) => m.kategorie === kategorie.id);
  if (!eintraege.length) return '';
  const groesster = daten.module[0].sekunden;   // gleicher Maßstab für beide Listen
  return `
    <h3>${kategorie.titel}</h3>
    <ul class="st-liste">
      ${eintraege.map((e) => {
        const m = MODULE.find((x) => x.id === e.id) ?? { id: e.id, name: e.id, farbe: '#9a94a6' };
        return `
        <li>
          <span class="icon" style="--farbe:${html(m.farbe)}">${iconSvg(m)}</span>
          <span class="st-name">${html(m.name)}<small>${e.starts ? `${e.starts}-mal geöffnet, ` : ''}zuletzt ${datumText(e.zuletzt)}</small></span>
          <span class="st-zeit">${dauerText(e.sekunden)}</span>
          ${balken([e], groesster)}
        </li>`;
      }).join('')}
    </ul>`;
}

function spielerListe(daten) {
  const liste = personen()
    .filter((p) => daten.spieler[p.id])
    .map((p) => ({ ...p, ...daten.spieler[p.id], name: p.name }))
    .sort((a, b) => b.spiel + b.lernen - a.spiel - a.lernen);
  if (liste.length < 2) return '';
  const groesster = liste[0].spiel + liste[0].lernen;
  return `
    <h3>Spieler</h3>
    <ul class="st-liste">
      ${liste.map((p) => `
        <li>
          ${avatarHtml(p)}
          <span class="st-name">${html(p.name)}<small>gespielt ${dauerText(p.spiel)}, gelernt ${dauerText(p.lernen)}</small></span>
          <span class="st-zeit">${dauerText(p.spiel + p.lernen)}</span>
          ${balken([{ kategorie: 'spiel', sekunden: p.spiel }, { kategorie: 'lernen', sekunden: p.lernen }], groesster)}
        </li>`).join('')}
    </ul>`;
}

// ---------- Säulen-Diagramm (pro Tag, bei „Gesamt“ pro Monat) ----------
const alsDatum = (schluessel) => new Date(`${schluessel}T12:00:00`);

function datumText(schluessel) {
  if (schluessel === tagesSchluessel()) return 'heute';
  if (schluessel === tagZurueck(1)) return 'gestern';
  return `am ${alsDatum(schluessel).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' })}`;
}

function bildeSaeulen(daten, zeitraum) {
  if (zeitraum.tage) {
    return Array.from({ length: zeitraum.tage }, (_, i) => {
      const nr = zeitraum.tage - 1 - i;
      const tag = tagZurueck(nr);
      const d = alsDatum(tag);
      return {
        kurz: zeitraum.tage <= 7 ? d.toLocaleDateString('de-DE', { weekday: 'short' }) : (nr % 7 === 0 ? `${d.getDate()}.${d.getMonth() + 1}.` : ''),
        lang: d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }),
        spiel: 0, lernen: 0, ...daten.tage[tag],
      };
    });
  }
  const heute = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(heute.getFullYear(), heute.getMonth() - 11 + i, 1);
    const monat = tagesSchluessel(d).slice(0, 7);
    const s = {
      kurz: d.toLocaleDateString('de-DE', { month: 'short' }).replace('.', ''),
      lang: d.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }),
      spiel: 0, lernen: 0,
    };
    for (const [tag, t] of Object.entries(daten.tage)) {
      if (tag.startsWith(monat)) { s.spiel += t.spiel; s.lernen += t.lernen; }
    }
    return s;
  });
}

/** Runde Obergrenze für die Achse, damit die Hilfslinien glatte Werte haben. */
function achse(sekunden) {
  const min = sekunden / 60;
  const oben = [10, 20, 30, 60, 120, 180, 240, 360, 480, 600].find((x) => x >= min) ?? Math.ceil(min / 600) * 600;
  return { oben: oben * 60, texte: [oben, oben / 2, 0].map((x) => (oben >= 120 ? `${(x / 60).toLocaleString('de-DE')} Std.` : `${x} Min.`)) };
}

function diagramm(daten, zeitraum) {
  saeulen = bildeSaeulen(daten, zeitraum);
  const { oben, texte } = achse(Math.max(...saeulen.map((s) => s.spiel + s.lernen)));
  return `
    <h3>${zeitraum.tage ? 'Zeit pro Tag' : 'Zeit pro Monat'}</h3>
    <div class="st-diagramm">
      <div class="st-legende">${KATEGORIEN.map((k) => `<span>${punkt(k.id)}${k.titel}</span>`).join('')}</div>
      <div class="st-flaeche">
        <div class="st-achse" aria-hidden="true">${texte.map((t) => `<span>${t}</span>`).join('')}</div>
        <div class="st-saeulen">
          ${saeulen.map((s, i) => `
            <button type="button" class="st-saeule" data-nr="${i}" data-aktion="saeule" aria-label="${html(saeulenText(s))}">
              <span class="st-stapel">${['lernen', 'spiel'].filter((k) => s[k] > 0).map((k) => `<i class="${k}" style="height:${(s[k] / oben) * 100}%"></i>`).join('')}</span>
              <span class="st-kurz">${s.kurz}</span>
            </button>`).join('')}
        </div>
      </div>
      <p class="st-detail"></p>
    </div>`;
}

const saeulenText = (s) => `${s.lang}: gespielt ${dauerText(s.spiel)}, gelernt ${dauerText(s.lernen)}`;

function zeigeSaeule(nr) {
  ebene.querySelectorAll('.st-saeule').forEach((el, i) => el.classList.toggle('aktiv', i === nr));
  ebene.querySelector('.st-detail').textContent = saeulenText(saeulen[nr]);
}

// ---------- Bedienung ----------
function klick(e) {
  const b = e.target.closest('[data-aktion]');
  if (!b) return;
  const { aktion, wert } = b.dataset;
  if (aktion === 'zu') return schliesseStatistik();
  if (aktion === 'saeule') return zeigeSaeule(Number(b.dataset.nr));
  if (aktion === 'spieler') wahl.spieler = wert || null;
  if (aktion === 'zeitraum') wahl.zeitraum = wert;
  zeichne();
  [...ebene.querySelectorAll(`[data-aktion="${aktion}"]`)].find((x) => x.dataset.wert === wert)?.focus();
}
