// ============================================================
//  BILLARD – Erklärungen für „So geht’s“
//  Jede Seite: { id, titel, inhalt: [Absätze] }
// ============================================================

import { kugelFarbe } from './optiken.js';
import { FARBNAMEN } from './regeln.js';

const punkt = (wert) => `<span class="farbwert"><i style="background:${kugelFarbe(wert === 1 ? 31 : 20 + wert)}"></i>${FARBNAMEN[wert]} ${wert}</span>`;

export function hilfeSeiten(einst) {
  const jetzt = einst.tisch === 'snooker' ? 'snooker' : einst.gegner === 'allein' ? 'jagd' : einst.spiel;
  return [
    {
      id: 'bedienung', titel: 'Bedienung', inhalt: [
        '<b>Stoßen:</b> Halte gedrückt. Der Kraftbalken geht auf und ab, genauso der Ring um die weiße Kugel. Lass im richtigen Moment los! Tippst du nur kurz, passiert nichts.',
        '<b>iPad:</b> Zeig auf den Tisch, dorthin zielt der Queue. Mit den Dreh-Knöpfen geht es ganz fein. Zum Stoßen hältst du den Kraftbalken neben dem Tisch. Abbrechen: Finger weit vom Balken wegziehen und loslassen.',
        '<b>PC mit Maus:</b> Die Maus zielt, das Mausrad zielt ganz fein. Zum Stoßen die linke Maustaste halten. Abbrechen: dabei die rechte Maustaste drücken.',
        '<b>Tastatur und Controller:</b> Links/rechts zielt, hoch/runter zielt ganz fein. Zum Stoßen OK halten (Leertaste, Enter oder A).',
        '<b>Weiße verschieben:</b> Hat sie kleine Pfeile, darfst du sie mit Finger oder Maus verschieben. Tastatur: X drücken, Pfeiltasten, wieder X. Controller: linke Aktionstaste.',
        '<b>Hilfen:</b> „Weiße Kugel“ zeigt, wo die weiße Kugel trifft. „Abprallen“ zeigt, wohin die getroffene Kugel rollt. Beides kannst du im Menü und in der Pause an- und ausschalten.',
      ],
    },
    {
      id: 'jagd', titel: 'Kugeljagd', inhalt: [
        '<b>Ziel:</b> Jede versenkte Kugel zählt einen Punkt, egal welche.',
        '<b>Nochmal dran:</b> Solange du triffst, spielst du weiter.',
        '<b>Foul:</b> Fällt die Weiße ins Loch oder triffst du gar keine Kugel, bekommt der andere die versenkten Kugeln und legt die Weiße hin, wo er will.',
        '<b>Abräumen (allein):</b> Räum den Tisch mit möglichst wenig Stößen leer.',
      ],
    },
    {
      id: 'acht', titel: '8-Ball', inhalt: [
        '<b>Ziel:</b> Versenke alle deine Kugeln und am Schluss die schwarze 8.',
        '<b>Volle oder Halbe:</b> Die erste versenkte Kugel nach dem Anstoß entscheidet, wer die Vollen (1–7) und wer die Halben mit Streifen (9–15) hat.',
        '<b>Foul:</b> Weiße im Loch, keine Kugel getroffen oder zuerst eine falsche. Fällt die 8 zu früh oder zusammen mit einem Foul, hast du verloren.',
        '<b>Einfach:</b> Die 8 darf in jedes Loch. Nach einem Foul legt der andere die Weiße hin, wo er will.',
        '<b>Kneipe:</b> Die 8 muss in das Loch gegenüber von dem, in das deine letzte Kugel gefallen ist (es leuchtet). Nach einem Foul hat der andere zwei Stöße, außer auf die 8. Die Weiße bleibt liegen. Nur wenn sie im Loch war, kommt sie hinter die Linie. Kneipenregeln sind überall ein bisschen anders.',
        '<b>Turnier:</b> Das Loch für die 8 wird angesagt: Tipp es an, es leuchtet. Fällt nichts, muss nach dem Treffer eine Kugel an die Bande, sonst ist es ein Foul. Beim Anstoß müssen vier Kugeln an die Bande oder eine fallen. (Profis sagen sogar jede Kugel an, das lassen wir weg.)',
      ],
    },
    {
      id: 'neun', titel: '9-Ball', inhalt: [
        '<b>Ziel:</b> Wer die 9 richtig versenkt, gewinnt sofort.',
        '<b>Reihenfolge:</b> Du musst immer zuerst die Kugel mit der kleinsten Zahl treffen. Welche dann fällt, ist egal. Trifft die 1 die 9 und die fällt, hast du gewonnen!',
        '<b>Nochmal dran:</b> Fällt nach einem richtigen Treffer irgendeine Kugel, spielst du weiter.',
        '<b>Foul:</b> Weiße im Loch oder zuerst die falsche Kugel. Der andere legt die Weiße hin, wo er will. Eine dabei gefallene 9 kommt zurück.',
        '<b>Turnier:</b> Fällt nichts, muss nach dem Treffer eine Kugel an die Bande. Beim Anstoß müssen es vier sein. Wer drei Fouls hintereinander macht, verliert.',
      ],
    },
    {
      id: 'snooker', titel: 'Snooker', inhalt: [
        `<b>Punkte:</b> <span class="farbwerte">${[1, 2, 3, 4, 5, 6, 7].map(punkt).join('')}</span>`,
        '<b>Ablauf:</b> Erst eine Rote, dann eine Farbe deiner Wahl, dann wieder eine Rote und so weiter. Rote bleiben im Loch, Farben kommen auf ihren Punkt zurück. Welche Farbe du willst, zeigst du einfach, indem du sie anspielst.',
        '<b>Schluss:</b> Sind alle Roten weg, kommen die Farben der Reihe nach: Gelb, Grün, Braun, Blau, Pink, Schwarz. Wer dann mehr Punkte hat, gewinnt. Bei Gleichstand entscheidet noch einmal die Schwarze.',
        '<b>Foul:</b> Der andere bekommt mindestens 4 Punkte, bei teureren Kugeln so viel, wie sie wert sind (bis 7). War die Weiße im Loch, wird sie in das D gelegt, den Halbkreis an der Linie.',
        '<b>Gesnookert:</b> So heißt es, wenn eine andere Kugel im Weg liegt. Passiert das durch ein Foul, gibt es einen <b>Freiball</b>: Du darfst jede Kugel anspielen, sie zählt so viel wie die, die eigentlich dran wäre.',
        '<b>Turnier:</b> Nach einem Foul entscheidest du: selbst spielen oder den anderen nochmal stoßen lassen. Hat er die richtige Kugel nicht getroffen (<b>Miss</b>), darfst du alles zurücklegen und ihn neu versuchen lassen, höchstens dreimal.',
        '<b>Allein:</b> Räum den Tisch ab und schaff eine möglichst hohe Serie. Fouls kosten Punkte.',
      ],
    },
  ].map((s) => ({ ...s, aktiv: s.id === jetzt }));
}
