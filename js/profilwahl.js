// ============================================================
//  PROFILWAHL – Bildschirm „Wer spielt heute?“ im Mantel
//  Große runde Symbole wie bei Streaming-Apps. Neue Spieler
//  anlegen, bearbeiten, löschen oder als Gast spielen.
// ============================================================

import { alleProfile, speichereProfil, loescheProfil, setzeAktiv, SYMBOLE, FARBEN, GAST } from './profile.js';

function html(text) {
  return String(text).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
}

export function avatarHtml(p, klasse = '') {
  return `<span class="avatar ${klasse}" style="--farbe:${html(p.farbe)}" aria-hidden="true">${html(p.symbol)}</span>`;
}

let ebene = null;      // das Overlay-Element (oder null = geschlossen)
let fertig = () => {};

export const profilwahlOffen = () => ebene !== null;
export const profilwahlEbene = () => ebene;

/** Öffnet die Auswahl. beiWahl(profil) wird nach der Wahl aufgerufen. */
export function oeffneProfilwahl(beiWahl) {
  fertig = beiWahl;
  if (!ebene) {
    ebene = document.createElement('div');
    ebene.className = 'profilwahl';
    ebene.setAttribute('role', 'dialog');
    ebene.setAttribute('aria-modal', 'true');
    document.body.append(ebene);
    ebene.addEventListener('click', klick);
  }
  zeigeListe(false);
}

function schliessen(p) {
  setzeAktiv(p.id);
  ebene.remove();
  ebene = null;
  fertig(p);
}

// ---------- Ansicht 1: Liste der Spieler ----------
function zeigeListe(bearbeiten) {
  const profile = alleProfile();
  ebene.dataset.modus = bearbeiten ? 'bearbeiten' : 'liste';
  ebene.innerHTML = `
    <div class="pw-karte">
      <h2>${bearbeiten ? 'Spieler bearbeiten' : 'Wer spielt heute?'}</h2>
      <div class="pw-gitter">
        ${profile.map((p) => `
          <button type="button" class="pw-person" data-aktion="${bearbeiten ? 'aendern' : 'waehle'}" data-id="${html(p.id)}">
            ${avatarHtml(p, 'gross')}${bearbeiten ? '<span class="pw-stift" aria-hidden="true">✎</span>' : ''}
            <span class="pw-name">${html(p.name)}</span>
          </button>`).join('')}
        ${bearbeiten ? '' : `
          <button type="button" class="pw-person" data-aktion="neu">
            <span class="avatar gross neu" aria-hidden="true">+</span><span class="pw-name">Neu</span>
          </button>
          <button type="button" class="pw-person" data-aktion="waehle" data-id="gast">
            ${avatarHtml(GAST, 'gross')}<span class="pw-name">Gast</span>
          </button>`}
      </div>
      ${profile.length ? `<button type="button" class="pw-knopf leise" data-aktion="${bearbeiten ? 'fertig' : 'bearbeiten'}">${bearbeiten ? 'Fertig' : 'Spieler bearbeiten'}</button>` : ''}
    </div>`;
  ebene.querySelector('.pw-person')?.focus();
}

// ---------- Ansicht 2: Spieler anlegen / ändern ----------
let entwurf = null;

function zeigeFormular(p) {
  const profile = alleProfile();
  entwurf = p ? { ...p } : {
    name: '',
    symbol: SYMBOLE.find((s) => !profile.some((x) => x.symbol === s)) ?? SYMBOLE[0],
    farbe: FARBEN[profile.length % FARBEN.length],
  };
  ebene.dataset.modus = 'formular';
  ebene.innerHTML = `
    <div class="pw-karte">
      <h2>${p ? 'Spieler ändern' : 'Neuer Spieler'}</h2>
      <div class="pw-vorschau">${avatarHtml(entwurf, 'gross')}</div>
      <input class="pw-eingabe" type="text" maxlength="16" placeholder="Name" value="${html(entwurf.name)}" autocomplete="off">
      <p class="pw-titel">Symbol</p>
      <div class="pw-auswahl">${SYMBOLE.map((s) => `<button type="button" class="pw-symbol" data-aktion="symbol" data-wert="${s}" aria-pressed="${s === entwurf.symbol}">${s}</button>`).join('')}</div>
      <p class="pw-titel">Farbe</p>
      <div class="pw-auswahl">${FARBEN.map((f) => `<button type="button" class="pw-farbe" data-aktion="farbe" data-wert="${f}" style="--farbe:${f}" aria-pressed="${f === entwurf.farbe}" aria-label="Farbe"></button>`).join('')}</div>
      <div class="pw-zeile">
        ${p ? '<button type="button" class="pw-knopf gefahr" data-aktion="loeschen">Löschen</button>' : ''}
        <button type="button" class="pw-knopf leise" data-aktion="abbrechen">Abbrechen</button>
        <button type="button" class="pw-knopf" data-aktion="speichern">Speichern</button>
      </div>
    </div>`;
  const eingabe = ebene.querySelector('.pw-eingabe');
  eingabe.addEventListener('input', () => { entwurf.name = eingabe.value; });
  eingabe.addEventListener('keydown', (e) => { if (e.key === 'Enter') speichern(); });
  if (!p) eingabe.focus();
}

function aktualisiereVorschau() {
  ebene.querySelector('.pw-vorschau').innerHTML = avatarHtml(entwurf, 'gross');
  ebene.querySelectorAll('[data-aktion="symbol"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wert === entwurf.symbol)));
  ebene.querySelectorAll('[data-aktion="farbe"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wert === entwurf.farbe)));
}

function speichern() {
  if (!entwurf.name.trim()) {
    ebene.querySelector('.pw-eingabe').focus();
    return;
  }
  speichereProfil(entwurf);
  zeigeListe(false);
}

function klick(e) {
  const b = e.target.closest('[data-aktion]');
  if (!b) return;
  const aktion = b.dataset.aktion;
  if (aktion === 'waehle') {
    schliessen(b.dataset.id === 'gast' ? GAST : alleProfile().find((p) => p.id === b.dataset.id) ?? GAST);
  } else if (aktion === 'neu') zeigeFormular(null);
  else if (aktion === 'bearbeiten') zeigeListe(true);
  else if (aktion === 'fertig' || aktion === 'abbrechen') zeigeListe(false);
  else if (aktion === 'aendern') zeigeFormular(alleProfile().find((p) => p.id === b.dataset.id));
  else if (aktion === 'symbol') { entwurf.symbol = b.dataset.wert; aktualisiereVorschau(); }
  else if (aktion === 'farbe') { entwurf.farbe = b.dataset.wert; aktualisiereVorschau(); }
  else if (aktion === 'speichern') speichern();
  else if (aktion === 'loeschen') {
    // zweimal tippen zum Löschen, damit nichts aus Versehen verschwindet
    if (b.dataset.sicher) { loescheProfil(entwurf.id); zeigeListe(false); }
    else { b.dataset.sicher = '1'; b.textContent = 'Wirklich löschen?'; }
  }
}
