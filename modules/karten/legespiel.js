// ============================================================
//  LEGESPIEL – gemeinsamer Unterbau für Solitär, FreeCell (später Spider, Pyramide …)
//
//  Kümmert sich um Antippen, Ziehen, Zurücknehmen, Tipps, Punkte und Speichern.
//  Ein Spiel beschreibt nur seine Regeln:
//    austeilen(einst)            → Stand { s: { stapelname: [karten] }, punkte, zuege, … }
//    greifbar(st, name, i)       darf man ab Karte i nehmen?
//    passt(st, karten, von, nach) darf das dorthin?
//    ziele(st)                   Stapelnamen in der Reihenfolge fürs Antippen
//    wende(st, aktion)           Zug ausführen (Punkte inklusive)
//    stapelAktion(st, name)      optional: was passiert beim Tippen auf den Nachziehstapel
//    layout(st, b, h)            → { w, plaetze: [...], ort(name, i) → { x, y } }
//    gewonnen(st), aufraeumen(st) → nächster Zug fürs automatische Ablegen oder null
//    loese(st, grenze)           → Ergebnis von suche()
//    stellung(st)                → Text, gleiche Lage = gleicher Text
//    zielText(name, karte)       → „auf Pik 8“ für den Tipp
//
//  Aktionen: { art: 'zug', von, nach, n } oder { art: 'stapel' }
//  Verdeckte Karten stehen im Stand als Nummer + 1000.
// ============================================================

import { HOEHE } from './tisch.js';
import { kartenName } from './deck.js';

export const ZU = 1000;
export const zu = (k) => k >= ZU;
export const nr = (k) => k % ZU;
export const oben = (stapel) => stapel[stapel.length - 1];
const kopie = (x) => JSON.parse(JSON.stringify(x));

export function legespiel(def) {
  return {
    ...def,
    erstelle(k) {
      let st = null, verlauf = [], plan = [], automatik = 0, vorbei = false, lage = null;

      const finde = (id) => {
        for (const [name, stapel] of Object.entries(st.s)) {
          const i = stapel.findIndex((x) => nr(x) === id);
          if (i >= 0) return { name, i };
        }
        return null;
      };

      function zeichne(mehr = {}) {
        const { clientWidth: b, clientHeight: h } = k.tisch.el;
        lage = def.layout(st, b, h);
        const liste = [];
        for (const [name, stapel] of Object.entries(st.s)) {
          stapel.forEach((x, i) => {
            const griff = zu(x) ? !!def.stapelAktion && name === def.nachziehstapel && i === stapel.length - 1 : def.greifbar(st, name, i);
            liste.push({ id: nr(x), karte: nr(x), offen: !zu(x), ...lage.ort(name, i), w: lage.w, z: i + (lage.z?.(name) ?? 0), griff, ...(mehr.karte?.(name, i) ?? {}) });
          });
        }
        k.tisch.zeige(liste, lage.plaetze.map((p) => ({ w: lage.w, ...p })), mehr);
        k.werte([['Punkte', st.punkte], ['Züge', st.zuege]]);
        k.knoepfe(!vorbei && !k.lernt && def.aufraeumen(st) ? [{ id: 'fertig', text: 'Alles ablegen', haupt: true }] : []);
        k.zurueckMoeglich(verlauf.length > 0 && !vorbei);
      }

      function fuehreAus(a, { still = false } = {}) {
        if (vorbei) return false;
        if (!k.darf(a)) {
          if (a.art === 'zug') k.tisch.wackle(st.s[a.von].slice(-a.n).map(nr));
          return false;
        }
        if (!still) verlauf.push(JSON.stringify(st));
        if (verlauf.length > 400) verlauf.shift();
        def.wende(st, a);
        st.zuege++;
        k.tisch.leuchte([]);
        k.klinge(a.art === 'stapel' ? 'karte' : def.istAblage?.(a.nach) ? 'ablage' : 'legen');
        zeichne();
        k.getan(a);
        k.merke();
        if (def.gewonnen(st)) sieg();
        return true;
      }

      async function sieg() {
        if (k.lernt) return;
        vorbei = true;
        clearTimeout(automatik);
        zeichne();
        const meins = st;
        k.vergiss();
        k.klinge('sieg');
        await new Promise((r) => { setTimeout(r, 350); });
        await k.tisch.feier();
        if (st !== meins || !k.laeuft()) return;
        const sterne = st.tipps ? (st.tipps <= 3 ? 2 : 1) : 3;
        k.ende({
          sieg: true, titel: 'Geschafft!', sterne, punkte: st.punkte,
          text: sterne === 3 ? 'Ganz ohne Tipp – stark!' : `Mit ${st.tipps} ${st.tipps === 1 ? 'Tipp' : 'Tipps'}. Ohne Tipp gibt es drei Sterne.`,
          zahlen: [[st.punkte, 'Punkte'], [st.zuege, 'Züge']],
          bestes: [['punkte', st.punkte, 'Meiste Punkte'], ['zuege', st.zuege, 'Wenigste Züge', true]],
        });
      }

      function legeAb() {
        const a = def.aufraeumen(st);
        if (!a || vorbei || !k.laeuft()) { delete st.auto; return; }
        fuehreAus(a, { still: st.auto });
        st.auto = true;
        automatik = setTimeout(legeAb, 90);
      }

      function hilf() {
        if (vorbei || automatikLaeuft()) return;
        const jetzt = def.stellung(st);
        // Wer dem letzten Tipp gefolgt ist, bekommt den nächsten Schritt desselben Wegs
        plan = plan.slice(Math.max(0, plan.findIndex((p) => p.bei === jetzt)));
        if (plan[0]?.bei !== jetzt) {
          plan = [];
          const { weg } = def.loese(st, 12000);
          if (weg) {
            const probe = kopie(st);
            for (const a of weg) { plan.push({ bei: def.stellung(probe), a }); def.wende(probe, a); }
          }
        }
        st.tipps = (st.tipps ?? 0) + 1;
        k.merke();
        const a = plan[0]?.a;
        if (!a) {
          k.melde('Von hier finde ich keinen Weg mehr.', 'Nimm ein paar Züge zurück und versuch es anders.', 3.2);
          return;
        }
        if (a.art === 'stapel') {
          const s = st.s[def.nachziehstapel];
          k.tisch.leuchte(s.length ? [nr(oben(s))] : [`p:${def.nachziehstapel}`]);
          k.melde(s.length ? 'Decke eine neue Karte auf' : 'Dreh den Stapel um', '', 1.8);
        } else {
          const ids = st.s[a.von].slice(-a.n).map(nr), ziel = st.s[a.nach];
          k.tisch.leuchte([...ids, ziel.length ? nr(oben(ziel)) : `p:${a.nach}`]);
          k.melde(kartenName(ids[0]), def.zielText(a.nach, ziel.length ? kartenName(nr(oben(ziel))) : null), 2.4);
        }
      }
      const automatikLaeuft = () => !!st.auto;

      return {
        neu() {
          clearTimeout(automatik);
          st = { punkte: 0, zuege: 0, tipps: 0, ...def.austeilen({ ...k.einst }) };
          verlauf = [];
          plan = [];
          vorbei = false;
          // Austeilen: alle Karten kommen nacheinander vom Rand
          k.tisch.leer();
          let n = 0;
          const h = k.tisch.el.clientHeight, b = k.tisch.el.clientWidth;
          zeichne({ karte: (name) => (name === def.nachziehstapel ? {} : { vonX: b / 2 - 50, vonY: h + 20, verzug: Math.min(1.1, n++ * 0.022) }) });
          k.klinge('mischen');
        },
        lade(daten) {
          clearTimeout(automatik);
          st = kopie({ punkte: 0, zuege: 0, tipps: 0, ...daten.st });
          delete st.auto;
          verlauf = daten.verlauf ? [...daten.verlauf] : [];
          plan = [];
          vorbei = false;
          zeichne({ sofort: !!daten.sofort });
        },
        merke: () => (st && !vorbei ? { st, verlauf: verlauf.slice(-60) } : null),
        kurz: (daten) => `${daten.st.punkte} Punkte, ${daten.st.zuege} Züge`,
        groesse() { if (st) zeichne({ sofort: true }); },
        beende() { clearTimeout(automatik); if (st) delete st.auto; },
        zurueck() {
          if (!verlauf.length || vorbei || automatikLaeuft()) return;
          const { tipps } = st;
          st = { ...JSON.parse(verlauf.pop()), tipps };
          k.tisch.leuchte([]);
          k.klinge('karte');
          zeichne();
          k.merke();
        },
        tipp: hilf,
        knopf(id) { if (id === 'fertig' && !automatikLaeuft()) legeAb(); },
        greife(id) {
          const o = finde(id);
          if (!o || vorbei || automatikLaeuft() || zu(st.s[o.name][o.i]) || !def.greifbar(st, o.name, o.i)) return null;
          return st.s[o.name].slice(o.i).map(nr);
        },
        tippe(id, platz) {
          if (vorbei || automatikLaeuft()) return;
          const o = id === null ? { name: platz, i: -1 } : finde(id);
          if (!o) return;
          const extra = def.stapelAktion?.(st, o.name);
          if (extra) { fuehreAus(extra); return; }
          if (o.i < 0 || o.name === def.nachziehstapel) return;
          if (zu(st.s[o.name][o.i]) || !def.greifbar(st, o.name, o.i)) { k.tisch.wackle([id]); return; }
          const karten = st.s[o.name].slice(o.i).map(nr);
          const moeglich = def.ziele(st, karten, o.name).filter((z) => z !== o.name && def.passt(st, karten, o.name, z));
          // Im Tutorial zählt nur der gezeigte Zug
          const nach = moeglich.find((z) => k.darf({ art: 'zug', von: o.name, nach: z, n: karten.length }, true)) ?? moeglich[0];
          if (nach) fuehreAus({ art: 'zug', von: o.name, nach, n: karten.length });
          else { k.tisch.wackle(karten); k.klinge('nein'); }
        },
        lege(ids, p) {
          const o = finde(ids[0]);
          if (!o) return;
          const karten = st.s[o.name].slice(o.i).map(nr);
          let bestes = null, naehe = lage.w * 1.05;
          for (const f of lage.plaetze) {
            if (f.id === o.name || !st.s[f.id]) continue;
            const s = st.s[f.id], u = lage.ort(f.id, Math.max(0, s.length - 1));
            const dx = Math.abs(p.x - u.x - lage.w / 2);
            // senkrecht zählt der ganze Bereich vom Platz bis zur untersten Karte
            const dy = Math.max(0, f.y - p.y, p.y - (u.y + lage.w * HOEHE));
            const d = Math.hypot(dx, dy);
            if (d < naehe && def.passt(st, karten, o.name, f.id)) { naehe = d; bestes = f.id; }
          }
          if (bestes) fuehreAus({ art: 'zug', von: o.name, nach: bestes, n: karten.length });
          else k.klinge('nein');
        },
      };
    },
  };
}
