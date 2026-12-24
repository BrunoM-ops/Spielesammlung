// ============================================================
//  SPIELELISTE – hier wird jedes Kartenspiel eingetragen
//  Neues Spiel: Datei in diesem Ordner anlegen, unten importieren und
//  in SPIELE aufnehmen. Danach die Datei in sw.js eintragen.
//  Was ein Spiel mitbringen muss, steht oben in ../app.js.
// ============================================================

import solitaer from './solitaer.js';
import freecell from './freecell.js';
import spider from './spider.js';
import pyramide from './pyramide.js';
import schwimmen from './schwimmen.js';
import maumau from './maumau.js';
import blackjack from './blackjack.js';

export const SPIELE = [solitaer, freecell, spider, pyramide, blackjack, schwimmen, maumau];

export const KOMMT_BALD = ['Rommé', 'Poker', 'Skat', 'Doppelkopf', 'Canasta'];
