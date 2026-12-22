// Prüft die Wort- und Satzlisten des Spanisch-Moduls (nur beim Entwickeln):
//   node werkzeuge/pruefe-spanisch.mjs
import { THEMEN, BEREICHE, artikelWoerter, ohneArtikel, satzZu } from '../modules/spanisch/woerter.js';

const fehler = [];
const ids = new Set();
const kennt = new Map(); // gleiches Wort in zwei Themen → muss gleich aussehen
for (const t of THEMEN) {
  const melde = (text) => fehler.push(`${t.id}: ${text}`);
  if (ids.has(t.id)) melde('id doppelt');
  ids.add(t.id);
  if (t.nurUebungen) continue;
  const bilder = t.woerter.map((w) => w.bild ?? w.farbe ?? w.text ?? w.zahl);
  if (new Set(bilder).size !== bilder.length) melde('zwei Wörter mit gleichem Bild');
  if (t.woerter.length < 8) melde('weniger als 8 Wörter');
  if (t.woerter.filter((w) => ohneArtikel(w.es).replace(/[^\p{L}]/gu, '').length <= 10).length < 6) melde('zu wenige kurze Wörter zum Buchstabenlegen');
  for (const w of t.woerter) {
    if (!w.es || !w.de) melde(`Wort unvollständig: ${JSON.stringify(w)}`);
    if (!/[.!?]$/.test(satzZu(w))) melde(`Satz zum Bild: ${satzZu(w)}`);
    const alt = kennt.get(w.es);
    if (alt && (alt.de !== w.de || alt.bild !== w.bild)) melde(`„${w.es}“ steht mit anderem Bild/Deutsch schon in einem anderen Thema`);
    kennt.set(w.es, w);
  }
  if (new Set(t.saetze.map((s) => s.bild)).size !== t.saetze.length) melde('zwei Sätze mit gleichem Bild');
  for (const s of t.saetze) {
    const treffer = s.es.split(' ').filter((x) => x.replace(/[.,!?¡¿]/g, '') === s.luecke).length;
    if (treffer !== 1) melde(`Lückenwort „${s.luecke}“ kommt ${treffer}× vor: ${s.es}`);
  }
  for (const d of t.dialog) if (d.falsch?.length !== 2 || d.falsch.includes(d.antwort)) melde(`Dialog: ${d.frage}`);
}
if (process.argv.includes('--saetze')) THEMEN.forEach((t) => console.log(`${t.id}: ${t.woerter.map(satzZu).join(' ')} | el/la: ${artikelWoerter(t.woerter).length}`));
const summe = (f) => THEMEN.reduce((s, t) => s + (t[f]?.length ?? 0), 0);
console.log(`${BEREICHE.length} Bereiche, ${THEMEN.length} Themen, ${summe('woerter')} Wörter, ${summe('saetze')} Sätze, ${summe('dialog')} Gespräche`);
console.log(fehler.length ? fehler.join('\n') : 'Alles in Ordnung.');
process.exit(fehler.length ? 1 : 0);
