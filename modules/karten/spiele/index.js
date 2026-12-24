// ============================================================
//  SPIELELISTE – hier wird jedes Kartenspiel eingetragen
//  Neues Spiel: Datei in diesem Ordner anlegen, unten importieren und
//  in SPIELE aufnehmen. Danach die Datei in sw.js eintragen.
//  Was ein Spiel mitbringen muss, steht oben in ../app.js.
// ============================================================

import solitaer from './solitaer.js';
import freecell from './freecell.js';
import blackjack from './blackjack.js';

export const SPIELE = [solitaer, freecell, blackjack];

export const KOMMT_BALD = ['Spider', 'Pyramide', 'Schwimmen', 'Mau-Mau', 'Rommé', 'Poker', 'Skat', 'Doppelkopf', 'Canasta'];
