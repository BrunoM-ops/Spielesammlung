// ============================================================
//  BRAINJOGGING – alle Bereiche und Spiele
//  Neues Spiel? In der passenden Bereichs-Datei bauen und dort unten
//  in die Liste eintragen – Menü, Stufen und Sterne kommen von selbst.
// ============================================================

import { MERKEN } from './merken.js';
import { KONZENTRATION } from './konzentration.js';
import { TEMPO } from './tempo.js';
import { KNOBELN } from './knobeln.js';
import { RATEN } from './raten.js';

export const BEREICHE = [
  { id: 'merken', name: 'Merken', symbol: '🧠', text: 'Gedächtnis', spiele: MERKEN },
  { id: 'konzentration', name: 'Konzentration', symbol: '🎯', text: 'Genau hinsehen', spiele: KONZENTRATION },
  { id: 'tempo', name: 'Tempo', symbol: '⚡', text: 'Schnell reagieren', spiele: TEMPO },
  { id: 'knobeln', name: 'Knobeln', symbol: '🧩', text: 'In Ruhe nachdenken', spiele: KNOBELN },
  { id: 'raten', name: 'Raten & Wörter', symbol: '💬', text: 'Kombinieren', spiele: RATEN },
];

export const SPIELE = Object.fromEntries(BEREICHE.flatMap((b) => b.spiele.map((s) => [s.id, { ...s, bereich: b.id }])));
