// ============================================================
//  SUCHE – findet heraus, ob (und wie) ein Legespiel aufgeht
//  „Beste zuerst“: Es wird immer die Stellung weiter untersucht, die am
//  weitesten fortgeschritten aussieht. grenze = wie viele Stellungen höchstens.
//
//    suche(start, { zuege(z) → [{ z: neueStellung, tue: [Aktionen] }],
//                   name(z) → Text (gleiche Stellung = gleicher Text),
//                   rest(z) → Zahl ≥ 0, 0 = geschafft }, grenze)
//    → { weg: [Aktionen] | null, alles: true, wenn keine Stellung mehr übrig war }
// ============================================================

export function suche(start, { zuege, name, rest }, grenze) {
  const gesehen = new Set([name(start)]);
  const faecher = [];
  const dazu = (k) => { (faecher[Math.max(0, Math.round(k.rest))] ??= []).push(k); };
  dazu({ z: start, von: null, tue: [], rest: rest(start) });
  let bestes = 0;
  for (let i = 0; i < grenze; i++) {
    while (bestes < faecher.length && !faecher[bestes]?.length) bestes++;
    if (bestes >= faecher.length) return { weg: null, alles: true };
    const k = faecher[bestes].pop();
    if (k.rest <= 0) {
      const weg = [];
      for (let n = k; n; n = n.von) weg.unshift(...n.tue);
      return { weg, alles: false };
    }
    for (const n of zuege(k.z)) {
      const id = name(n.z);
      if (gesehen.has(id)) continue;
      gesehen.add(id);
      const r = rest(n.z);
      dazu({ z: n.z, von: k, tue: n.tue, rest: r });
      if (r < bestes) bestes = Math.max(0, Math.round(r));
    }
  }
  return { weg: null, alles: false };
}
