// ============================================================
//  OFFLINE-MODUS (Service Worker)
//  Speichert alle Dateien auf dem iPad, damit die Sammlung ohne
//  Internet läuft.
//
//  WICHTIG bei jeder Änderung:
//   1. Neue Dateien (z. B. eines neuen Moduls) unten in DATEIEN eintragen.
//   2. VERSION um eins erhöhen – sonst behält das iPad die alte Fassung.
// ============================================================

const VERSION = 'v45';
const CACHE = `spielesammlung-${VERSION}`;

const DATEIEN = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/mantel.css',
  'css/statistik.css',
  'js/app.js',
  'js/modules.js',
  'js/icons.js',
  'js/launch.js',
  'js/storage.js',
  'js/input.js',
  'js/profile.js',
  'js/profilwahl.js',
  'js/vollbild.js',
  'js/unterbrechung.js',
  'js/spielrahmen.js',
  'js/hausknopf.js',
  'js/zeiterfassung.js',
  'js/statistik.js',
  'js/statistikansicht.js',
  'js/sprache.js',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  // ---- Gemeinsame Lernspiele (für Mathe, Deutsch, Englisch …) ----
  'js/lernspiele/lernspiele.css',
  'js/lernspiele/werkzeuge.js',
  'js/lernspiele/formate.js',
  'js/lernspiele/klang.js',
  // ---- Module: hier die Dateien jedes fertigen Moduls eintragen ----
  'modules/muehle/index.html',
  'modules/muehle/muehle.css',
  'modules/muehle/spiel.js',
  'modules/muehle/regeln.js',
  'modules/muehle/optiken.js',
  'modules/muehle/klang.js',
  'modules/schach/index.html',
  'modules/schach/schach.css',
  'modules/schach/spiel.js',
  'modules/schach/optiken.js',
  'modules/schach/ki.js',
  'modules/schach/partie.js',
  'modules/schach/klang.js',
  'modules/schach/vendor/chess.js',
  'modules/schach/vendor/ki-worker.js',
  'modules/mensch/index.html',
  'modules/mensch/mensch.css',
  'modules/mensch/spiel.js',
  'modules/mensch/regeln.js',
  'modules/mensch/optiken.js',
  'modules/mensch/klang.js',
  'modules/jumprun/index.html',
  'modules/jumprun/jumprun.css',
  'modules/jumprun/spiel.js',
  'modules/jumprun/welt.js',
  'modules/jumprun/held.js',
  'modules/jumprun/gegner.js',
  'modules/jumprun/zeichnen.js',
  'modules/jumprun/klang.js',
  'modules/jumprun/touch.js',
  'modules/jumprun/level/level-1.js',
  'modules/jumprun/level/level-2.js',
  'modules/jumprun/level/level-3.js',
  'modules/jumprun/level/level-4.js',
  'modules/jumprun/level/level-5.js',
  'modules/jumprun/schrift/fredoka-500.woff2',
  'modules/jumprun/schrift/fredoka-600.woff2',
  'modules/jumprun/schrift/fredoka-700.woff2',
  'modules/englisch/index.html',
  'modules/englisch/englisch.css',
  'modules/englisch/spiel.js',
  'modules/englisch/uebungen.js',
  'modules/englisch/woerter.js',
  'modules/englisch/klang.js',
  'modules/englisch/inhalte/ich.js',
  'modules/englisch/inhalte/zuhause.js',
  'modules/englisch/inhalte/schule.js',
  'modules/englisch/inhalte/essen.js',
  'modules/englisch/inhalte/tiere.js',
  'modules/englisch/inhalte/hobbys.js',
  'modules/englisch/inhalte/unterwegs.js',
  'modules/englisch/inhalte/feste.js',
  'modules/niederlaendisch/index.html',
  'modules/niederlaendisch/niederlaendisch.css',
  'modules/niederlaendisch/spiel.js',
  'modules/niederlaendisch/uebungen.js',
  'modules/niederlaendisch/woerter.js',
  'modules/niederlaendisch/klang.js',
  'modules/niederlaendisch/inhalte/ich.js',
  'modules/niederlaendisch/inhalte/zuhause.js',
  'modules/niederlaendisch/inhalte/schule.js',
  'modules/niederlaendisch/inhalte/essen.js',
  'modules/niederlaendisch/inhalte/tiere.js',
  'modules/niederlaendisch/inhalte/hobbys.js',
  'modules/niederlaendisch/inhalte/unterwegs.js',
  'modules/niederlaendisch/inhalte/feste.js',
  'modules/blockfall/index.html',
  'modules/blockfall/blockfall.css',
  'modules/blockfall/spiel.js',
  'modules/blockfall/regeln.js',
  'modules/blockfall/optiken.js',
  'modules/blockfall/klang.js',
  'modules/mathe/index.html',
  'modules/mathe/mathe.css',
  'modules/mathe/mathe.js',
  'modules/mathe/aufgaben.js',
  'modules/mathe/lernstand.js',
  'modules/mathe/logik.js',
  'modules/mathe/logik-ui.js',
  'modules/deutsch/index.html',
  'modules/deutsch/deutsch.css',
  'modules/deutsch/spiel.js',
  'modules/deutsch/themen.js',
  'modules/deutsch/aufgaben.js',
  'modules/deutsch/tastatur.js',
  'modules/deutsch/klang.js',
  'modules/deutsch/texte.js',
  'modules/deutsch/werkstatt.js',
  'modules/deutsch/stadtplan.js',
  'modules/ausbrecher/index.html',
  'modules/ausbrecher/ausbrecher.css',
  'modules/ausbrecher/spiel.js',
  'modules/ausbrecher/welt.js',
  'modules/ausbrecher/level.js',
  'modules/ausbrecher/optiken.js',
  'modules/ausbrecher/klang.js',
  'modules/snake/index.html',
  'modules/snake/snake.css',
  'modules/snake/spiel.js',
  'modules/snake/regeln.js',
  'modules/snake/optiken.js',
  'modules/snake/klang.js',
  'modules/minensucher/index.html',
  'modules/minensucher/minensucher.css',
  'modules/minensucher/spiel.js',
  'modules/minensucher/regeln.js',
  'modules/minensucher/optiken.js',
  'modules/minensucher/klang.js',
  // ---- Gemeinsamer Rahmen für Darts, Billard, Kicker ----
  'js/minispiele/minispiele.css',
  'js/minispiele/rahmen.js',
  'js/minispiele/klang.js',
  'modules/darts/index.html',
  'modules/darts/darts.css',
  'modules/darts/spiel.js',
  'modules/darts/regeln.js',
  'modules/darts/zielen.js',
  'modules/darts/optiken.js',
  'modules/billard/index.html',
  'modules/billard/billard.css',
  'modules/billard/spiel.js',
  'modules/billard/regeln.js',
  'modules/billard/computer.js',
  'modules/billard/erklaerung.js',
  'modules/billard/physik.js',
  'modules/billard/optiken.js',
  'modules/kicker/index.html',
  'modules/kicker/spiel.js',
  'modules/kicker/physik.js',
  'modules/kicker/optiken.js',
  'modules/brainjogging/index.html',
  'modules/brainjogging/brainjogging.css',
  'modules/brainjogging/app.js',
  'modules/brainjogging/kontext.js',
  'modules/brainjogging/stand.js',
  'modules/brainjogging/klang.js',
  'modules/brainjogging/daten.js',
  'modules/brainjogging/spiele/index.js',
  'modules/brainjogging/spiele/merken.js',
  'modules/brainjogging/spiele/konzentration.js',
  'modules/brainjogging/spiele/tempo.js',
  'modules/brainjogging/spiele/knobeln.js',
  'modules/brainjogging/spiele/sudoku.js',
  'modules/brainjogging/spiele/raten.js',
  'modules/spanisch/index.html',
  'modules/spanisch/spanisch.css',
  'modules/spanisch/spiel.js',
  'modules/spanisch/uebungen.js',
  'modules/spanisch/woerter.js',
  'modules/spanisch/klang.js',
  'modules/spanisch/inhalte/ich.js',
  'modules/spanisch/inhalte/zuhause.js',
  'modules/spanisch/inhalte/schule.js',
  'modules/spanisch/inhalte/essen.js',
  'modules/spanisch/inhalte/tiere.js',
  'modules/spanisch/inhalte/hobbys.js',
  'modules/spanisch/inhalte/unterwegs.js',
  'modules/spanisch/inhalte/feste.js',
  'modules/karten/index.html',
  'modules/karten/karten.css',
  'modules/karten/app.js',
  'modules/karten/deck.js',
  'modules/karten/kartenbilder.js',
  'modules/karten/tiere.js',
  'modules/karten/tisch.js',
  'modules/karten/suche.js',
  'modules/karten/legespiel.js',
  'modules/karten/spiele/index.js',
  'modules/karten/spiele/solitaer.js',
  'modules/karten/spiele/freecell.js',
  'modules/karten/spiele/spider.js',
  'modules/karten/spiele/pyramide.js',
  'modules/karten/spiele/blackjack.js',
  'modules/karten/spiele/schwimmen.js',
  'modules/karten/spiele/maumau.js',
  'modules/karten/spiele/doppelkopf.js',
  'modules/karten/spiele/doppelkopf-regeln.js',
  'modules/karten/gegner.js',
  'modules/karten/bilder/kreuz-bube.svg',
  'modules/karten/bilder/kreuz-dame.svg',
  'modules/karten/bilder/kreuz-koenig.svg',
  'modules/karten/bilder/pik-bube.svg',
  'modules/karten/bilder/pik-dame.svg',
  'modules/karten/bilder/pik-koenig.svg',
  'modules/karten/bilder/herz-bube.svg',
  'modules/karten/bilder/herz-dame.svg',
  'modules/karten/bilder/herz-koenig.svg',
  'modules/karten/bilder/karo-bube.svg',
  'modules/karten/bilder/karo-dame.svg',
  'modules/karten/bilder/karo-koenig.svg',
];

// Jede Datei frisch vom Server holen: Browser und GitHub Pages heben Dateien bis zu
// 10 Minuten auf. Sonst landen kurz nach einem Update alte und neue Dateien gemischt
// im Speicher, und ein Spiel startet nicht mehr. Der Anhang ?v33 umgeht beide.
async function ladeFrisch(cache, datei) {
  const antwort = await fetch(`${datei}?${VERSION}`, { cache: 'reload' });
  if (!antwort.ok) throw new Error(`${datei}: ${antwort.status}`);
  await cache.put(datei, antwort);
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(DATEIEN.map((d) => ladeFrisch(c, d)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

// Erst im Speicher schauen, sonst aus dem Netz holen und für später merken.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((gespeichert) => {
      if (gespeichert) return gespeichert;
      return fetch(e.request).then((antwort) => {
        if (antwort.ok) {
          const kopie = antwort.clone();
          caches.open(CACHE).then((c) => c.put(e.request, kopie));
        }
        return antwort;
      });
    }),
  );
});
