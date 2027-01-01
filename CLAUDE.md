# Kronental – Hinweise für Claude

## Wer hier arbeitet
- Der Nutzer spricht **Deutsch** und **kann nicht programmieren**. Antworte auf Deutsch, in einfachen Worten, ohne Fachbegriffe (oder erkläre sie kurz). Claude schreibt den ganzen Code.
- Gespielt wird vor allem auf dem **iPad** (als App vom Home-Bildschirm, Querformat, Touch). Oft arbeitet der Nutzer auch vom iPad aus mit Claude Code im Browser.
- Wenn der Nutzer etwas selbst tun muss (z. B. auf GitHub einen Knopf drücken), erkläre jeden Schritt genau.

## Was das Spiel ist
Das Spiel heißt **Crownlet** (Logo, App-Name, Fenstertitel). Das Tal im Spiel heißt weiter Kronental („Herzog von Kronental“). Speicher-Namen (`kronental.*`), `window.kronental` und der Name des Repositorys bleiben, damit Spielstände erhalten bleiben.
Ein gemütliches Aufbau-Kartenspiel für 2 Spieler (Hotseat an einem Gerät, Online mit Raumcode ist geplant). Die Mechanik orientiert sich am Catan-Kartenspiel, aber mit **eigenem Namen, eigenen Karten und eigener Grafik**. Alle Regeln und Entscheidungen stehen in [KONZEPT.md](KONZEPT.md) (Abschnitt 12c ist der aktuelle Regelstand, die Kartenfunktionen stehen in 12k).

## Gestaltung (wichtig, vom Nutzer so gewünscht)
- **Keine Emojis** in der Oberfläche. Alle Bilder sind **eigene Pixel-Art, im Code gezeichnet** (`src/pixel/`).
- Stil: helles Fantasy-Königreich **von oben**, kleine Pixel mit dunklem Umriss, **Holz-Oberfläche** mit goldenen Akzenten. Neue Grafiken müssen dazu passen. Gib dir bei Grafik richtig Mühe.
- Das Spiel hat **drei Looks** (Sonnental, Bilderbuch, Abendgold; KONZEPT.md 12q). **Standard ist Abendgold** (vom Nutzer gewählt). Jede neue Grafik und jedes neue Fenster in allen drei Looks prüfen.
- Alle Texte im Spiel auf Deutsch.
- **Schrift muss groß und klar sein** (vom Nutzer so gewünscht). Fenster, Tafeln und Meldungen werden mit `zoom: var(--mz)` etwa ein Viertel größer gezeichnet (`fit()` in `app.js`). Neue Texte nie unter 7px, in den Fenstern nie unter 6px (nur sehr lange Namen auf den Warenkacheln sind kleiner). Fließtext in Abendgold ist Alegreya Sans, die Zierschrift (`--tfont`) steht nur auf den Titelbändern. Innere Scroll-Bereiche in Fenstern mit `var(--mh)` begrenzen.

## Aufbau des Codes
- `src/logic/game.js`: alle Spielregeln, **ohne Grafik und ohne DOM** (soll später beim Online-Modus auf dem Gerät des Gastgebers laufen). Offene Auswahlen (`picks`) liegen im Spielstand, damit jeder Spieler in seinem eigenen Zug wählt.
- `src/logic/bot.js`: einfacher Computer-Spieler (für die Simulation und die zufällige Spielszene im Startbild).
- `src/data/cards.js`: alle Karten mit Kosten und Wirkung.
- `src/app.js`: Startbild, Menüs, Zugablauf (Weitergeben, Tageswechsel, Herold, Bauen, Nachziehen), Speichern/Weiterspielen.
- `src/settings.js`: Einstellungen, Spielstand und Erfolge im Browser-Speicher (localStorage), ein Spielstand je Platz (`classic`, `online`, `tut` = Lernpartie). Ändert sich der Aufbau des Spielstands, `SAVE_VERSION` erhöhen.
- `src/update.js`: Knopf „Aktualisieren“ (Einstellungen, Spielmenü, Startbild). Jede gebaute Version hat eine Kennung (`__BUILD__`, gesetzt in `vite.config.js`) und `version.json`. Die App vergleicht beides beim Start und beim Zurückkehren und lädt auf Knopfdruck frisch (Offline-Speicher leeren, Spielstände bleiben).
- `src/audio/sound.js`: alle Klänge und die Musik, im Code erzeugt (keine Tondateien).
- `src/ui/coach.js`: die Schritte der Lernpartie. `src/data/medals.js`: die Erfolge (Medaillen).
- `src/net/`: Online mit Raumcode (MQTT, siehe KONZEPT.md 12l). `src/net/cloud.js` und `cloudconfig.js`: Online-Speicher für den Fürstenhof (Firebase, siehe KONZEPT.md 12o).
- Der Fürstenhof (eigener Incremental-Modus, Konzept in [INCREMENTAL.md](INCREMENTAL.md)): Regeln `src/logic/hof.js`, Daten `src/data/hof.js`, Bildschirm `src/ui/hof.js`, Minispiele fürs Mithelfen `src/ui/minigame.js`, Symbole `src/pixel/hof.js`, Werkstätten und Waren `src/pixel/werk.js`, eigener Spielstand `kronental.hof`. Ändert sich der Aufbau des Spielstands, `HOF_VERSION` erhöhen und alte Stände in `loadable()` umwandeln. Warenketten, Träger, Essen und Werkzeug stehen in INCREMENTAL.md, Abschnitt 4b. Rezepte je Stufe, Produktionsliste, Güte, Anbauten und das Warenbuch stehen in Abschnitt 4c (Fenster dazu in `src/ui/hofwaren.js`, Symbole der Waren in `src/pixel/waren.js`). Neue Ware: Eintrag in `PRICE`, `GOODS`, `RES_NAME`, `CHAINS` und `RECIPES`, dazu ein Symbol in `waren.js`. Hofwaren, Meisterwerke, Kutschen, Ritter und der Rang König stehen in Abschnitt 4d (Bilder in `src/pixel/hofwerk.js`, Rezeptfelder `rank`, `time`, `bin`, `one`). Berufe, Stufen, Fähigkeiten und Eigenschaften der Einwohner stehen in Abschnitt 4e (Fenster in `src/ui/hofleute.js`, Berufszeichen, Porträts und Hüte in `src/pixel/leute.js`). Neue Werkstatt: auch in `TRADE` einem Beruf zuordnen. Ab 21 Einwohnern gilt das aufgeräumte Tal (Abschnitt 4f, `H.quiet(h)`): Neue Figuren, Schilder und Zahlen im Bild dort nur zeigen, wenn sie wichtig sind oder der Ort angetippt ist. Ränge und Aufträge des Königs, Marktpreise, Ereignisse und Verwalter stehen in Abschnitt 6b, die Gebäudebilder je Ausbaustufe zeichnet `src/pixel/stufen.js`, die Träger-Lernpartie steht in `src/ui/hofcoach.js`. Wege, Flussbau und das größere Raster (40 statt 24 Pixel je Feld, nur im Fürstenhof, `world.setHof`) stehen in Abschnitt 4g: `src/logic/hofwege.js` (Wege der Leute, Trampelpfade), `src/logic/hoffluss.js` (Graben, Stege, Brücken), `src/ui/hofdig.js` (Baumodus mit dem Finger), `src/render/flusslauf.js` und `src/pixel/fluss.js` (Wasser, Flöße, Stege), `src/pixel/figuren.js` (laufende Einwohner). Zuzug, Versetzen, Zurücknehmen, Ziele und die Graphen im Warenbuch (`src/ui/hofgraph.js`, Zahlen in `h.hist`) stehen in Abschnitt 4h: Was Waren verbraucht, muss mit `count(h, 'used', ...)` mitgezählt werden, sonst fehlt es in den Graphen. Jeder Umbau im Tal muss `h.rev++` machen, sonst bleiben gemerkte Wege und Wasserläufe alt. Roden, Funde, Kalender, Feste, Festschmuck und „Schwung“ stehen in Abschnitt 4i: Regeln `src/logic/hofland.js` und `src/logic/hoffest.js`, Fenster `src/ui/hofland.js` und `src/ui/hoffest.js`, Bilder `src/pixel/funde.js`. Das Raster hat 20 × 20 Felder (`GRID`), offen ist erst nur die Lichtung (`OPEN` = 14): Was gebaut, gegraben oder begangen wird, immer mit `H.isOpen(h, x, y)` prüfen. Der Wald wird mit `world.setLand` vor `setGrid` gesetzt.
- `src/ui/hud.js`, `src/ui/uiart.js`, `src/style.css`: Holz-Oberfläche und Fenster.
- Spielgefühl und Tempo (KONZEPT.md 12r): `src/camera.js` (Zoom, Schwung, Kamerafahrten), `src/ui/feel.js` (kleine Bewegungen, `morph`, Knopfdruck), `src/ui/warm.js` (Bilder in ruhigen Momenten vormalen). Regeln dafür: Was sich oft ändert, mit `morph()` anpassen statt mit `innerHTML` neu bauen. Nur `translate`, `scale`, `rotate` und `opacity` bewegen, keine `filter: drop-shadow` an Knöpfen und Karten (auf dem iPad langsam), sondern `box-shadow`. Neue Bewegungen müssen bei `calm()` („Bewegung reduzieren“) entfallen. Die Welt malt nur geänderte Felder neu (`changedArea` in `world.js`): Neue Dinge im Bild müssen dort mitzählen.
- `src/render/world.js`: zeichnet die Welt auf das Canvas (512 × 384, scharf hochskaliert).
- `src/pixel/`: Pixel-Grafiken (`sprites.js`, Landschaften in `lands.js`, Bäume, Berge, Wiese und Wasser in `nature.js`).
- Looks: `src/pixel/look.js` (Farben und Stimmung je Look), `src/ui/theme.js` (`applyLook`, umschalten), `src/looks.css` (Schrift und Formen je Look). Regeln dafür: immer mit `px()` zeichnen (rechnet Farben in den Look um), Farben der Oberfläche in `src/style.css` nur als Variablen (`var(--paper)` usw.), gemerkte Bilder nur über `lookCache()` oder `url()` aus `uiart.js`, nie beim Laden der Datei erzeugen (der Look steht dann noch nicht fest).
- `public/`: App-Datei (`manifest.webmanifest`), Offline-Speicher (`sw.js`), App-Symbole (`icons/`).
- `plan/PLAN.md`: Ausbauplan für den Fürstenhof in vier Paketen (Roden und Feste sind gebaut, offen sind der neue Forschungsbaum mit 15 neuen Waren und der Hafen). Was gebaut ist, dort abhaken. Entwürfe der neuen Symbole in `plan/symbole.js`.
- `tools/staende/`: zwei Fürstenhof-Spielstände zum Ausprobieren (frühes und spätes Tal, im Browser mit `H.loadable(...)` und `kronental.hof.enter(h, false)` laden).
- `tools/sim.mjs`: Simulation mit zwei Bots. `tools/cardtest.mjs`: Kartentest Klassisch. `tools/icons.mjs`: erzeugt die App-Symbole aus der Pixel-Art.
- Spielarten im Menü: Lernpartie, Klassisch (gegen Mensch, Computer oder online), Der Fürstenhof, Online. Die alten Spielarten „Experimentell“ und „Allein im Tal“ wurden entfernt (ihre Regeln stecken noch ungenutzt in `game.js`).

## Befehle
- `npm install` (einmal am Anfang)
- `npm run dev`: Spiel lokal starten (http://localhost:5173)
- `npm run sim`: je 200 Partien Klassisch (auch gegen den Computer und die Computer-Stufen gegeneinander) simulieren. **Nach jeder Regeländerung ausführen**, muss `BESTANDEN` melden. Die Simulation nutzt einen festen Zufall (gleiche Partien bei jedem Lauf), damit die Prüfung nicht zufällig scheitert; `node tools/sim.mjs 200 7` spielt andere Partien.
- `npm run build`: fertige Version in `dist/` bauen
- `npm run cards`: Kartentest für das klassische Spiel (jede Karte, jedes Ereignis, die Bauregeln mit festen Würfeln). Nach Änderungen an Karten oder Regeln ausführen, muss `BESTANDEN` melden.
- `npm run hofsim`: Simulation für den Fürstenhof (ein Computer spielt 4 Jahre im Tal, Tag für Tag). Nach Änderungen an `src/logic/hof.js` oder `src/data/hof.js` ausführen, muss `BESTANDEN` melden.
- `npm run check`: Kartentest, Simulation, Fürstenhof-Simulation und Build zusammen (das prüft GitHub auch vor jeder Veröffentlichung)
- `npm run icons`: App-Symbole neu erzeugen

## Testen im Browser
`window.kronental` ist die laufende App (`.g` ist der Spielstand, `.screen` ist `'title'`, `'game'` oder `'hof'`, `.hof.h` ist der Spielstand des Fürstenhofs, mit `kronental.hof.h.clock = 900` stellt man dort die Uhr auf 21 Uhr). Das Spiel startet im Startbild: „Spielen“ → „Klassisch“ → „Neues Spiel“ tippen (oder direkt `kronental.newGame()`), dann einmal auf den Bildschirm tippen (Spielerwechsel) und die Herold-Meldungen wegklicken. Für iPad-Größe 1024 × 768 testen (auch Hochformat 768 × 1024). Zum Testen eines frischen Starts vorher `localStorage.clear()`.

## Veröffentlichen
- Alles auf dem Zweig `main` wird automatisch geprüft (`npm run check`) und auf **GitHub Pages** veröffentlicht (`.github/workflows/deploy.yml`). Nach 1–2 Minuten ist die neue Version online. Die iPad-App holt sie beim nächsten Öffnen (eventuell App einmal ganz schließen und neu öffnen).
- Arbeitest du auf einem eigenen Zweig (z. B. in Claude Code im Browser): Erstelle am Ende einen Pull Request und erkläre dem Nutzer, dass er ihn auf GitHub mit **„Merge pull request“** und danach **„Confirm merge“** übernimmt. Erst dann ist die Änderung im Spiel. Ein Pull Request wird vorher automatisch geprüft (`.github/workflows/check.yml`).
- Nach Regeländerungen auch `KONZEPT.md` anpassen.
- Keine persönlichen Daten (Name, E-Mail) in Dateien oder Commits schreiben.
