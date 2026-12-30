# Spielkonzept – „Kronental“

> Status: spielbarer Prototyp (v0.3, Hotseat an einem Gerät). Regeln werden während der Entwicklung angepasst.
> Vorlage: Mechanik von „Die Siedler von Catan – Das Kartenspiel“ (eigener Name, eigene Grafik, eigene Karten).

---

## 1. Kurzbeschreibung

Ein gemütliches 2,5D-Pixel-Art-Aufbauspiel für **2 Spieler online**. Jeder baut sein eigenes kleines Fürstentum auf einem **isometrischen Raster**. Gebaut wird über **Handkarten**, Rohstoffe kommen nicht über Würfel, sondern über **„Tage“**: Nach jedem Zug bricht ein neuer Tag an, und ein zufälliger Rohstoff wird produziert.

**Welt:** Das **Kronental**, ein gemütliches Tal im Mittelalter-Stil mit Fachwerk, Windmühlen und Bächen. Zwei Fürstenhäuser wetteifern freundschaftlich um die Gunst des Königs. Wer zuerst genug Ansehen (Siegpunkte) hat, wird zum Herzog des Tals ernannt. Jedes Fürstentum liegt auf seiner eigenen Lichtung im Tal.

**Logo-Idee:** „Kronental“ in Pixel-Schrift, mit einer kleinen Krone über dem „T“.

**Stimmung:** freundlich, warm, gemütlich. Weiche Farben, Laternenlicht, Rauch aus Schornsteinen, Tiere auf Weiden. Perspektive wie im Beispielbild, aber heller und einladender.

---

## 2. Spielablauf (eine Runde)

```
Zug Spieler A  →  neuer Tag (Ertrag + evtl. Ereignis)  →  Zug Spieler B  →  neuer Tag  → ...
```

1. **Neuer Tag bricht an** (Animation: Sonne geht auf, Hahn kräht)
   - Ein **zufälliger Rohstoff** wird bestimmt (ersetzt den Ertragswürfel).
   - Alle Landschaften dieses Rohstoffs geben Ertrag (bei beiden Spielern).
   - Mit einer gewissen Chance tritt ein **Sonderereignis** ein (ersetzt den Ereigniswürfel), animiert in der Welt.
2. **Aktionsphase** des aktiven Spielers:
   - Handkarten ausspielen bzw. bauen (Straße, Siedlung, Stadt, Ausbauten)
   - Handeln (mit der Bank, später evtl. mit dem Mitspieler)
3. **Karten nachziehen** bis zum Handkartenlimit.
4. **Zug beenden** → nächster Tag.

### Ertrag: versteckte Zahlen (entschieden)
- Intern funktioniert alles wie im Original: Jede Landschaft hat eine **Zahl (1–6)**, und am neuen Tag wird **im Hintergrund gewürfelt**.
- Der Spieler sieht **weder Würfel noch Zahlen**. Er sieht nur: Der neue Tag bricht an, und bestimmte Landschaften produzieren (Animation, z. B. ein Holzstapel wächst).
- Gilt für beide Spieler gleichzeitig, genau wie der Ertragswurf im Original.
- Ereignisse werden ebenfalls intern ausgewürfelt (versteckter Ereigniswürfel).

- **Kein Hinweis nötig:** Bei einem Würfel (1–6) ist jede Zahl gleich wahrscheinlich, also liefert jedes Feld im Schnitt gleich oft. Es gibt keine „besseren“ Felder, die Zahlen bestimmen nur, *welche* Felder gemeinsam liefern.

---

## 3. Übersetzung der Originalregeln

| Original (Kartenspiel)        | Unser Spiel                                             |
|-------------------------------|---------------------------------------------------------|
| Ertragswürfel                 | Neuer Tag → versteckter Wurf, passende Landschaften liefern |
| Ereigniswürfel                | Versteckter Wurf → Sonderereignis am Tagesanfang (animiert) |
| Fürstentum als Kartenreihe    | Isometrisches Raster, jedes Feld = Gebäude/Landschaft   |
| Landschaftskarten (gedreht = Rohstoffmenge) | Landschaftsfeld mit sichtbarem Lager (z. B. 0–3 Holzstapel) |
| Straßen / Siedlungen / Städte | Gebäude auf Rasterfeldern, Straßen verbinden sie        |
| Ausbaukarten (Gebäude, Einheiten) | Handkarten, die man auf passende Felder zieht       |
| Ereigniskarten                | Sonderereignisse mit Animation                          |
| Handelsvorteil / Stärkevorteil | Bleibt erhalten (Anzeige als Banner/Fahne)             |
| Siegpunkte                    | Bleibt erhalten, Ziel z. B. 12 Punkte (anpassbar)       |

### Rohstoffe (Platzhalternamen)
Holz (Wald), Lehm (Hügel), Wolle (Weide), Getreide (Acker), Erz (Gebirge), Gold (Goldfluss)

---

## 4. Das Fürstentum (Raster)

- **Seit 12g zwei Spielarten:** *Klassisch* wie im Original, eine Reihe, gebaut wird nur nach links und rechts (siehe 12g). *Experimentell* ist die freie Fläche, die hier beschrieben ist: Man kann in alle Richtungen bauen.
- **Raster von oben gesehen** (seit v0.2, vorher isometrisch), Start: 2 Siedlungen + 1 Straße + 6 Landschaften in der Mitte.
- Das Gebiet **wächst**, wenn man Straßen und Siedlungen baut: Um neue Gebäude herum lichtet sich der Nebel, und neue Bauplätze werden frei.

### Platzierregeln (Vorschlag, wird im Bau angepasst)
Damit die Original-Regeln auf einer freien Fläche funktionieren:
- **Straßen** müssen an eine bestehende Straße oder Siedlung angrenzen.
- **Siedlungen** müssen an eine Straße angrenzen. Zwischen zwei Siedlungen liegt mindestens eine Straße (wie im Original).
- **Landschaften** müssen an eine Siedlung oder Stadt angrenzen. Jede Siedlung hat eine begrenzte Zahl Landschaftsplätze um sich herum (im Original 2, eine Stadt hat mehr Platz).
- **Ausbauten** (z. B. Mühle, Schmiede) kommen auf freie Plätze direkt an einer Siedlung oder Stadt. Städte haben mehr Ausbauplätze.
- **Ausbauten verstärken angrenzende Landschaften** (z. B. Mühle verdoppelt den Getreideertrag benachbarter Äcker). Auf der freien Fläche wird das Platzieren dadurch zur Taktik.
- Gültige Felder **leuchten auf**, sobald man eine Karte zieht. Ungültige bleiben dunkel.

### Optik
- Wie im Beispielbild: Das Raster ist nur beim Bauen sichtbar (dezente Linien), sonst wirkt alles natürlich.
- Unbebaute Felder sind Wiese, Bäume und Deko. Der Rand der Karte liegt im Nebel.

### Größe (entschieden: begrenzt)
- Jedes Fürstentum liegt auf einer **Lichtung mit fester Größe**, umgeben von Wald, Bergen oder Wasser (Startwert z. B. **12 × 12 Felder**, wird beim Testen angepasst).
- Platz ist **knapp**: Wo man Straßen, Siedlungen und Landschaften hinsetzt, ist eine echte Entscheidung.
- Beide Spieler haben die gleiche Größe und die gleiche Startform, das ist fair.
- **Später denkbar:** Felder mit Hindernissen (Felsen, Teich), die man mit einer Karte freiräumen kann, oder verschiedene Karten-Layouts.

---

## 5. Zwei Fürstentümer, ein Spiel

- Jeder Spieler sieht **sein Fürstentum** im Hauptbild.
- Ein **Pfeil am Bildschirmrand** wechselt zum Fürstentum des Mitspielers: Die Kamera fliegt durch eine **Wolkenschicht** hinüber (ähnlich wie man in Aufbauspielen andere Dörfer besucht).
- Beim Mitspieler kann man **nur schauen**, nicht bauen.
- Eine kleine Anzeige zeigt immer: wer am Zug ist, Siegpunkte beider Spieler, Vorteile (Handel/Stärke).

---

## 6. Mehrspieler

- **2 Spieler online**, ein Spieler **hostet** und bekommt einen **Raumcode**, der andere tritt mit dem Code bei.
- Rundenbasiert, also wenig Netzwerk-Last und gut machbar.

- **Entschieden: gegeneinander.** Wie im Original gewinnt, wer zuerst die nötigen Siegpunkte hat.
- Damit bleiben die Konkurrenz-Mechaniken erhalten: Räuber, Fehde, Handels- und Stärkevorteil, Aktionskarten gegen den Gegner.
- Was der Gegner einem antut (z. B. Rohstoff klauen), wird auch im eigenen Fürstentum animiert gezeigt, damit man es mitbekommt.

---

## 7. Handkarten und Bedienung

- **Handkarten unten am Bildschirm**, aufgefächert.
- **Wie im Original (entschieden):**
  - Startwert **3 Handkarten** (im Original kann das Limit durch bestimmte Karten steigen).
  - Am Zugende zieht man bis zum Limit nach und **wählt dabei selbst, von welchem Stapel**.
  - Mehrere **verdeckte Nachziehstapel** liegen bereit. Sie werden als Stapel am Bildschirmrand dargestellt, gezogen wird per Tippen.
  - Sonderregeln aus dem Original (z. B. gegen Rohstoffe einen Stapel durchsuchen, eine Handkarte austauschen) übernehmen wir. Die genauen Werte gleichen wir mit der Anleitung ab, wenn wir die Karten festlegen.
- Karte anklicken/ziehen → passende Rasterfelder leuchten auf → ablegen → Gebäude „wächst“ mit kleiner Bauanimation.
- Kosten stehen auf der Karte; fehlen Rohstoffe, ist die Karte ausgegraut.
- Rohstoffleiste oben (wie die Anzeige oben links im Beispielbild), Tageszähler oben in der Mitte („Tag 23“).

---

## 8. Sonderereignisse (animiert)

Erste Ideen, angelehnt an die Original-Ereignisse, aber gemütlicher:

| Ereignis       | Wirkung (vorläufig)                                   | Animation                         |
|----------------|-------------------------------------------------------|-----------------------------------|
| Räuber/Banditen | Wer zu viele Rohstoffe hat, verliert Gold/Wolle      | Banditen schleichen durchs Dorf   |
| Gute Ernte     | Jeder bekommt einen Rohstoff nach Wahl                | Felder leuchten golden            |
| Handelsschiff  | Spieler mit Handelsvorteil bekommt Bonus             | Schiff legt im Hafen an           |
| Fest / Jahrmarkt | Spieler mit Stärke/Ruhm bekommt Bonus              | Feuerwerk, Lampions               |
| Unwetter/Seuche | Bestimmte Felder geben einen Tag nichts             | Regenwolke über den Feldern       |
| Jahreswechsel  | Ereignisstapel wird neu gemischt                      | Schnee, dann Frühling             |

---

## 9. Grafikstil

- **Entschieden (Dezember 2026): helles Fantasy-Königreich von oben** im 16-Bit-Pixel-Stil, nah an den Referenzbildern des Nutzers: runde Bäume mit dunklem Umriss, Sandwege, Fluss mit Brücke, Berge, Meer mit Strand, Wolken am Kartenrand.
- Alle Grafiken sind **eigene Pixel-Art, im Code gezeichnet** (`src/pixel/`). **Keine Emojis** in der Oberfläche.
- **Oberfläche aus Holz:** Leisten mit Symbol-Feldern, goldene runde Tages-Uhr, helles Herold-Fenster mit Porträt (beim Räuber ein Räuber-Porträt).
- **Tag/Nacht-Gefühl** beim Tageswechsel (Mond, dann aufgehende Sonne, Uhrzeiger dreht sich).
- Lebendige Details: Leute auf den Wegen, Schafe, Vogelscheuche, Marktstände, Ritterzelte.
- Die Landschaft wächst mit der Bildschirmgröße mit (mehr Wald oder Meer), das Fürstentum bleibt gleich groß.
- **Seit 12q gibt es das ganze Spiel in drei Looks** (Sonnental, Bilderbuch, Abendgold), umschaltbar unter „Grafik“.

---

## 10. Technik (entschieden: Browser, Hauptziel iPad)

**Rahmen:** Du programmierst nicht selbst. Claude schreibt den Code und erklärt jeden Schritt, den du machen musst (z. B. etwas starten, ein Konto anlegen).

- **Läuft im Browser:** auf dem iPad (Safari), aber auch auf PC und Handy. Keine Installation, kein App Store.
- **Als „App“ auf dem iPad:** über „Zum Home-Bildschirm hinzufügen“ startet das Spiel im Vollbild mit eigenem Symbol (PWA).
- **Technik:** JavaScript mit **Vite**. Die Welt wird auf ein Canvas gezeichnet (512 × 384 Pixel, scharf hochskaliert), die Oberfläche ist HTML darüber. Seit v0.2 ohne Phaser, weil die ganze Lichtung auf einen Bildschirm passt und kein Verschieben oder Zoomen nötig ist.
- **Raumcode-Mehrspieler:** seit 12l eingebaut, über kostenlose öffentliche Vermittlungsdienste (MQTT) statt WebRTC. Der Gastgeber erzeugt einen kurzen Raumcode, der andere gibt ihn ein. Ein eigener Server ist nicht nötig.
- **Veröffentlichen:** kostenlos als Webseite (z. B. GitHub Pages oder Netlify). Dafür brauchst du später einmalig ein kostenloses Konto, ich erkläre die Schritte.
- **Grafiken:** zuerst Platzhalter oder freie Asset-Packs, später eigene Pixel-Art.

### Was das iPad für die Bedienung bedeutet
- **Alles per Touch:** Karten mit dem Finger aufs Raster ziehen, Tippen statt Mausklick.
- **Kein Hover:** Infos zu Feldern kommen durch Antippen (außerhalb des Baumodus).
- **Querformat** als Standard (Hochformat geht auch), große Schaltflächen. Die ganze Lichtung passt auf den Bildschirm, Verschieben und Zoomen ist nicht nötig.
- Pixel-Art bleibt auf dem Retina-Display scharf (kein Verwischen beim Skalieren).

---

## 11. Erste Version (Prototyp)

Ziel: Das Spiel ist spielbar, Schönheit kommt danach.

1. Ein Fürstentum auf dem Raster mit Startaufbau
2. Tageswechsel mit zufälligem Rohstoff
3. Handkarten: Straße, Siedlung, Stadt + 3–4 Ausbauten
4. Siegpunkte und Spielende
5. Zwei Spieler lokal (Hotseat) → danach Online mit Raumcode
6. 2–3 Sonderereignisse mit einfacher Animation
7. Wolken-Wechsel zum Fürstentum des Mitspielers

**Später:** mehr Karten, Erweiterungen aus der Anleitung, Handel zwischen Spielern, schönere Grafik, Sound.

---

## 12. Stand Prototyp v0.1 (Dezember 2026)

**Fertig:**
- Lichtung 12 × 12 mit Startaufbau (2 Siedlungen, 1 Straße, 6 Landschaften mit je 1 Rohstoff)
- Rohstoffe liegen wie im Original **auf den Landschaften** (0–3, kleine goldene Punkte)
- Neuer Tag mit verstecktem Ertrags- und Ereigniswurf, Tag/Nacht-Einblendung
- Ereignisse: Räuber (Schonzeit 4 Tage), Handelsvorteil, Erfolgreiches Jahr, Ritterturnier, Ereigniskarten (Frühlingsregen, Festtag, Herbststurm)
- Bauen: Straße, Siedlung (danach 2 neue Landschaften schräg daneben), Stadt
- 15 Ausbaukarten (Verdoppler, Kloster, Lager, Ritter, Markt, Handelshaus, Rathaus, Kapelle)
- Handkarten (Limit 3, Kloster +1), Nachziehen aus 3 Stapeln, gezielt suchen für 2 Rohstoffe
- Bankhandel 3:1, Rittermacht und Handelsmacht, Sieg bei 12 Punkten
- Wolkenwechsel zum anderen Fürstentum, Spielerwechsel an einem Gerät (Hotseat)

**Platzierregeln im Raster (so umgesetzt):**
- Straße: grenzt gerade an Straße, Siedlung oder Stadt
- Siedlung: grenzt gerade an eine Straße, keine andere Siedlung direkt daneben
- Landschaft: schräg an der Siedlung
- Ausbau: rund um eine Siedlung (2 Plätze) oder Stadt (4 Plätze), rote Karten nur an Städte. Eine Stadt darf zusätzlich je ein Feld **über und unter ihren Ausbauten** nutzen (seit v0.2, sonst passten nur 2 Karten an eine Stadt)
- „Angrenzend“ für Verdoppler und Lager: alle 8 Nachbarfelder

**Noch nicht drin (Stand v0.1):** Online mit Raumcode, Aktionskarten (gelb), Handel zwischen Spielern, Karte austauschen, eigene Rohstoffwahl bei Ereignissen, Sound. Kartenkosten waren Platzhalter. Der größte Teil davon ist seit v0.3 drin (siehe 12c).

---

## 12b. Stand v0.2 (Dezember 2026): neues Design eingebaut

- Das Spiel (`index.html`) nutzt jetzt den gewählten Stil: Welt von oben, Holz-Oberfläche, eigene Pixel-Symbole.
- **Aufbau des Codes:**
  - `src/logic/game.js`: Spielregeln (unverändert getrennt von der Grafik, für den späteren Online-Modus)
  - `src/render/world.js`: zeichnet die Welt (Gelände, Wald, Fürstentum, leuchtende Bauplätze, Effekte)
  - `src/ui/hud.js` und `src/ui/uiart.js`: Holz-Oberfläche, Herold, Fenster, Pixel-Bilder für die Oberfläche
  - `src/app.js`: Zugablauf (Weitergeben, Nacht/Tag, Herold, Bauen, Nachziehen, Wolkenwechsel)
  - `src/pixel/`: alle Pixel-Grafiken (Bäume, Gebäude, Symbole, Porträts); die Landschaften stehen in `src/pixel/lands.js`
- **Bedienung:** Bauleiste links (Kosten erscheinen darunter, fehlende Rohstoffe rot), Handkarten unten (rutschen beim Bauen nach unten), Tipp unten links schlägt den nächsten Schritt vor, Tippen auf ein Feld zeigt, was dort ist, Tippen auf die Uhr zeigt die Meldung des Tages noch einmal, Buch-Knopf öffnet die Kurzregeln.
- Jeder Ausbau hat ein eigenes Bild (auch Ziegelei, Gießerei, Handelshaus, Rathaus, Kapelle und die vier Ritter in ihren Farben).
- Der alte isometrische Prototyp liegt in `archiv/prototyp-iso/`. Die Stilentwürfe (`stile.html`, `stile2.html`, `stile3.html`) bleiben als Vorlage.
- **Landschaften (Dezember 2026):** Aus drei Entwürfen (`landschaften.html`) wurde **Entwurf 1 „Üppig“** gewählt und eingebaut: Mischwald mit Axt im Stumpf, Weizenfeld mit Vogelscheuche und Garben, Weide mit Tränke und Lamm, verschneite Gipfel mit Stollen und Lore, Lehmhügel mit Pfütze und Ziegeln, Goldbach mit Schilf und Waschpfanne. Unten rechts bleibt Platz für die Vorratspunkte.

---

## 12c. Stand v0.3 (Dezember 2026): Regeln fertig

**Warum es Änderungen gab:** Eine automatische Simulation (zwei Bots spielen Hunderte Partien) zeigte, dass etwa die Hälfte der Partien **nie endete**: Der gemeinsame Vorrat an Siedlungen und Städten war leer, bevor jemand 12 Punkte hatte. Außerdem bauten sich Spieler mit gerade gelegten Landschaften selbst zu.

**Neue und geänderte Regeln:**
- **Eigener Vorrat pro Spieler:** je 10 Straßen, 5 Siedlungen, 4 Städte (vorher gemeinsam). Ist der eigene Vorrat leer, ist der Knopf gesperrt.
- **Landschaftsstapel:** 22 Landschaften (je 4 Holz, Lehm, Wolle, Getreide, Erz und 2 Gold).
- **Landschaften nur schräg** an Siedlungen und Städten, damit man sich die Bauplätze für Straßen nicht zubaut.
- **Der letzte Straßenplatz bleibt frei:** Ausbauten und Landschaften dürfen das letzte freie Feld für eine Straße nicht belegen (solange man noch Straßen und Siedlungen im Vorrat hat). Sonst konnte man zwei Städte rundherum mit Ausbauten zubauen und nie mehr wachsen. Das Spiel sagt dann: „Ein Feld bleibt frei für deine nächste Straße.“
- **Rohstoffwahl bei Ereignissen:** Erfolgreiches Jahr (beide), Ritterturnier (Sieger, bei Gleichstand beide), Festtag (wer weniger Punkte hat, bei Gleichstand beide) suchen sich einen Rohstoff aus. Beim Handelsvorteil sucht sich der Besitzer aus, welchen Rohstoff er dem Gegner wegnimmt. Trifft es den Spieler, der gerade nicht am Zug ist, wählt er zu Beginn seines Zugs (wichtig für den späteren Online-Modus).
- **Karte austauschen:** Einmal pro Zug eine Handkarte unter einen Stapel legen und dafür die oberste Karte nehmen (runder Knopf oben rechts).
- **Gelbe Aktionskarten** (je 2 im Stapel): einmal ausspielen, danach kommen sie unter den kleinsten Stapel.

| Karte          | Kosten         | Wirkung                                                    |
|----------------|----------------|------------------------------------------------------------|
| Sterndeuterin  | 1 Gold         | Du tippst eine eigene Landschaft, deren Zahl erntet am nächsten Tag |
| Wanderhändler  | 1 Getreide     | Zweimal 1 Rohstoff gegen 1 anderen tauschen                |
| Goldschmied    | 2 Gold         | 3 Rohstoffe nach Wahl                                      |
| Späher         | 1 Wolle        | Bei der nächsten Siedlung suchst du die 2 Landschaften selbst aus |
| Spion          | 1 Wolle, 1 Gold | Eine Handkarte des Gegners nehmen                          |

- **Kartenkosten abgestimmt** (`src/data/cards.js`): Verdoppler und Ritter kosten 2–3 Rohstoffe, Siegpunkt-Ausbauten (Rathaus, Kapelle) 4. Gold braucht man vor allem für rote und gelbe Karten. Der Stapel hat 36 Karten (26 Ausbauten, 10 Aktionskarten).

**Ergebnis der Simulation** (`npm run sim`): 1000 von 1000 Partien enden, im Mittel nach etwa 60 Tagen (also rund 30 Züge pro Spieler). Für echte Spieler ist auch ein Patt bei den Vorteilen praktisch ausgeschlossen, weil Rittermacht (Stärke gesamt 7) und Handelsmacht (gesamt 5) ungerade sind und so nie unentschieden ausgehen, wenn alles gebaut ist.

**Noch nicht drin:** Handel zwischen den Spielern (passt am besten zum Online-Modus), Sound. (Online mit Raumcode: seit 12l. Handel zwischen den Spielern und Klänge: seit 12m.)

---

## 12d. iPad-App und Arbeiten vom iPad (Dezember 2026)

- **iPad-App (PWA):** Kronental hat ein eigenes App-Symbol (die Burg aus dem Spiel, erzeugt mit `npm run icons`), startet vom Home-Bildschirm im Vollbild und läuft nach dem ersten Öffnen **auch ohne Internet** (Offline-Speicher `public/sw.js`). Neue Versionen kommen beim nächsten Öffnen automatisch.
- **Veröffentlichen:** Der Code liegt auf GitHub. Alles auf `main` wird automatisch geprüft (Simulation + Build) und auf GitHub Pages veröffentlicht. Ist eine Regel kaputt, bleibt die alte Version online.
- **Arbeiten vom iPad:** Mit Claude Code im Browser (claude.ai/code) auf dem iPad kann Claude direkt am GitHub-Projekt arbeiten. Die Anleitung für Claude steht in `CLAUDE.md`. Änderungen landen als Pull Request; wer ihn auf GitHub übernimmt („Merge“), bringt die Änderung ins Spiel.

---

## 12e. Startbild, Menü und Einstellungen (Dezember 2026)

- **Startbild:** Goldener Pixel-Schriftzug „KRONENTAL“ (eigene Buchstaben in `src/pixel/title.js`, mit Krone, rotem Stoffband, Glanz und Funkeln). Im Hintergrund jedes Mal ein **zufälliges Fürstentum**: Zwei Computer-Spieler (`src/logic/bot.js`) spielen dafür 34 bis 52 Tage. Die Landschaft wird so verschoben, dass das Fürstentum frei liegt. Wolkenschatten, Schmetterlinge, Herbstblätter und ab und zu ein Vogelschwarm ziehen über das Tal. Knöpfe als Holzbretter: im Querformat links, im Hochformat unten (Fortsetzen mit Tag und Namen, Spielen, Einstellungen, Regeln).
- **Spielen:** Auswahl der Spielart.
  - **Klassisch:** das Spiel wie in diesem Konzept beschrieben. Danach „Fortsetzen“ (nur wenn ein Spiel gespeichert ist) oder „Neues Spiel“ (ersetzt nach Rückfrage das gespeicherte).
  - **Experimentell:** Platz für eine neu gedachte Spielart mit anderen Regeln. Noch leer, zeigt nur einen Hinweis „noch in Arbeit“.
- **Fenster:** Holzmaserung, goldene Eckbeschläge, Überschrift als rotes Stoffband.
- **Automatisch speichern:** Das Spiel wird nach jedem Schritt im iPad gespeichert und auch beim Wegwischen der App. „Weiterspielen“ macht genau dort weiter (mit Weitergeben an den Spieler am Zug). Vor einem neuen Spiel fragt das Spiel nach, wenn noch ein gespeichertes da ist.
- **Menü im Spiel:** runder Knopf mit drei Leisten (oben rechts, ersetzt den Regel-Knopf): Weiterspielen, Regeln, Einstellungen, Hauptmenü.
- **Einstellungen:** Namen der beiden Spieler, Siegpunkte zum Gewinnen (10 kurz, 12 normal, 15 lang; gilt ab dem nächsten Spiel), Schalter für schnelle Übergänge (Nacht und Wolken), Tipps unten links und Wackeln bei Räubern.

---

## 12f. Basis-Karten, offene Auslage, Info-Fenster (Dezember 2026)

**Karten:** Alle Karten der Basis-Version aus der Kartenliste des Nutzers (Kosten und Werte wie dort, 61 Karten im Stapel). Erweiterungen (Handel & Wandel, Wissenschaft & Fortschritt, Zauberer & Drachen, auch die Zitadelle) kommen später. Personen und besondere Bauwerke haben eigene Namen (z. B. Knappe Till, Ritterin Rosamund, Recke Brandolf, Königsstatue). Jede Karte hat ein eigenes Pixel-Bild.

| Art | Karten | Besonderheiten |
|-----|--------|----------------|
| Grün (Siedlung oder Stadt) | Befestigtes Lager (3), 5 Verdoppler, 6 Handelsflotten, Kloster (2), Schmiede, 8 Ritter | Lager schützt Landschaften daneben vor Räubern und Feuer. Flotte: ihr Rohstoff 2:1 (Gold 1:1). Schmiede: Ritter 1 Erz billiger. |
| Rot (nur Stadt) | Badhaus, Bibliothek, Kirche, Rathaus, Wasserversorgung (je 2), Königsstatue, Hafen, Handelskontor, Händlerzunft, Markt, Münzgießerei | Badhaus schützt vor Seuche, Kirche vor Bürgerkrieg, Wasserversorgung vor dem Feuerteufel. Hafen: einmal pro Zug 1:1. Rathaus: 2× pro Zug tauschen. Münzgießerei verdoppelt Gold. |
| Gelb (Aktion, kostenlos) | Alchimist, Bischof, Feuerteufel, Händler, Kräuterhexe, Kundschafter (je 2), Schwarzer Ritter, Spion (je 3), Karawane, Raubzug | Danach kommt die Karte unter den Stapel. |

- **Ereigniskarten (10):** Baumeister, Bürgerkrieg, Ertragreiches Jahr (2), Fortschritt (2), Jahreswechsel, Konflikt, Seuche (2).
- **Bank:** 3:1, Gold 2:1, mit Flotte 2:1, mit Hafen einmal pro Zug 1:1.
- **Rittermacht und Handelsmacht:** mehr als der Gegner und mindestens 3 (keine Stadt mehr nötig).

**Offene Auslage statt Nachziehstapel:** 5 Karten liegen immer offen. Am Zugende sucht man sich daraus Karten bis zum Handkartenlimit aus, die Lücke füllt sich sofort vom verdeckten Stapel. Für 1 Gold gibt es einmal pro Zug 5 neue Karten. Karte tauschen: eine Handkarte gegen eine Karte der Auslage (runder Knopf oben rechts, dort sieht man die Auslage auch während des Zugs). Das Durchsuchen der Stapel gegen 2 Rohstoffe entfällt.

**Info-Fenster:** Antippen eines gebauten Felds (mit der Maus: darüberfahren) zeigt die Karte mit allen Werten und einer Erklärung. Dazu passende Felder leuchten (z. B. die Wälder, die ein Sägewerk verdoppelt). Landschaften zeigen Vorrat, Verdoppler und Schutz, Orte die freien Ausbauplätze.

**Zoomen:** Das Spielfeld lässt sich bis zu 3-fach vergrößern: auf dem iPad mit zwei Fingern auseinanderziehen oder doppelt auf die freie Wiese tippen, am Computer mit dem Mausrad. Vergrößert verschiebt man es mit einem Finger (oder der Maus), mit Schwung gleitet es kurz nach (siehe 12r). Der runde Lupen-Knopf oben rechts (nur sichtbar, wenn vergrößert) zeigt wieder das ganze Spielfeld. Antippen von Feldern funktioniert auch vergrößert.

**Testmodus** (Einstellungen → Spielgefühl → „Testmodus: unendlich Rohstoffe“): Alle Landschaften beider Spieler sind immer voll (3), auch direkt nach dem Bezahlen. So lässt sich alles schnell ausprobieren. Im Spiel steht dann oben ein rotes Schild „Testmodus“. Nur zum Testen, nicht für echte Partien.

**Kartendesign „Wappen“ (entschieden):** Karte in der Kartenfarbe mit Goldrahmen, Werte als Wimpel, Bild im Medaillon, Name auf goldenem Schild. Auslage auf grünem Spieltisch-Filz, Info-Fenster königsblau mit Goldrand. (Holztafel und Pergament wurden verglichen und sind wieder entfernt.)

**Drei Bildversionen pro Objekt** (Einstellungen → Kartenbilder → „Alle Karten ansehen“): Jedes Gebäude und jede Figur der 43 Basis-Karten gibt es in drei Versionen, gezeichnet in `src/pixel/variants.js`:
- **Version 1:** wie bisher
- **Version 2:** andere Bauweise oder andere Szene (z. B. Wachturm, Wassermühle, Kogge, Doppelturm-Kirche, Ritter zu Pferd)
- **Version 3:** lebendige Szene mit Leuten und Tieren (z. B. Holzfäller, Schafschur, Mönche im Garten, Hochzeit vor der Kirche)
In der Übersicht stehen die drei Versionen jeder Karte nebeneinander; Antippen wählt die Version für diese Karte (gilt für Karte und Spielfeld, wird auf dem Gerät gespeichert); „Standard-Auswahl“ stellt alles zurück.

**Standard-Auswahl (entschieden):** `DEFAULT_ART` in `src/pixel/sprites.js`.
- Version 2: Eisengießerei, Badhaus, Bibliothek, Hafen, Handelskontor, Händlerzunft, Kirche, Münzgießerei, Feuerteufel, Kundschafter, Knappe Till, Ritterin Hilde, Ritter Bertold, Ritter Eckhard, Recke Brandolf
- Version 3: Kloster, Wasserversorgung, Alchimist, Karawane, Kräuterhexe, Raubzug, Ritterin Walburga, Ritter Gunter, Ritterin Rosamund
- alle anderen: Version 1

**Simulation:** 200 Partien, etwa 99 % enden, im Mittel nach rund 51 Tagen.

---

## 12g. Zwei Spielarten: Klassisch und Experimentell (Dezember 2026)

Im Startbild: **„Spielen“ → Klassisch oder Experimentell**, danach jeweils „Fortsetzen“ (wenn ein Spiel dieser Art gespeichert ist) und „Neues Spiel“. „Fortsetzen“ im Startbild setzt das zuletzt gespielte Spiel fort (mit Angabe der Spielart). Jede Spielart hat ihren **eigenen Spielstand** (`kronental.save.classic`, `kronental.save.exp`); der alte einzelne Spielstand wurde zu „Experimentell“.

**Klassisch (wie in den Regeln):**
- Siedlungen, Städte und Straßen liegen in **einer Reihe** (Zeile 6 des Rasters) und wechseln sich ab: Siedlung – Straße – Siedlung. Gebaut wird **nur nach links und rechts**: Eine Straße kommt neben eine Siedlung oder Stadt, eine Siedlung neben eine Straße.
- **Landschaften** liegen schräg über und unter den Orten, also in der Zeile darüber und darunter, über und unter den Straßen. Jede neue Siedlung bringt 2 neue Landschaften.
- **Ausbauten** liegen direkt über und unter ihrem Ort: Siedlung 2 Plätze (1 oben, 1 unten), Stadt 4 Plätze (je 2 übereinander, erst der innere, dann der äußere).
- Start wie bisher: Siedlung – Straße – Siedlung mit 6 Landschaften. Auf dem 12 Felder breiten Raster passen so alle 5 Siedlungen.

**Wolken beim Spielerwechsel** (Einstellungen, `src/pixel/clouds.js`, `settings.cwall`): drei Designs für die Wolkendecke, die sich beim Wechsel zuzieht. Wer eins antippt, sieht die Wolken gleich einmal zu- und aufgehen.
- **Watte:** weiße Haufenwolken am hellen Tag
- **Abendrot:** pfirsichfarben, die Oberkanten leuchten golden, violette Schatten
- **Märchen:** blasse Wolken mit Kringeln und goldenen Sternen

**Landschaft im klassischen Spiel** (`src/render/classicmaps.js`): Im Fenster „Klassisch: Neues Spiel“ wählt man unter dem Gegner auch die Landschaft (drei Vorschaubilder), dann „Los geht's“. Die zuletzt gewählte ist beim nächsten Mal vorausgewählt (`settings.cmap`). Die Wahl steht im Spielstand (`g.cmap`, 1–3), „Fortsetzen“ spielt also in derselben Landschaft weiter. Alte Spielstände ohne Wahl bekommen das Flusstal. Das Dorf liegt in einem breiten Band, der Weg läuft links und rechts aus dem Bild, und das Dorf ist eine Reihe höher gerückt, damit darunter etwas zu sehen ist.
- **Flusstal:** Fluss unter dem Dorf, dahinter Herbstwald, oben Wald und Berge, ein Seitenweg mit Brücke
- **Küste:** Sandstrand und Meer unter dem Dorf, Steg mit Ruderboot, Segelschiffe, oben Kiefernwald und Felsen
- **Waldlichtung:** dichter Wald rundherum, ein Bach mit Brücke, ein Teich mit Rehen, Pilze und Baumstümpfe am Waldrand
Experimentell behält die bisherige Karte (Fluss links, Meer rechts).

**Experimentell:** die bisherige freie Fläche (Abschnitt 4), man baut in alle Richtungen. Dazu kommen die Bausteine aus Abschnitt 12h (Plan und Abweichungen in [EXPERIMENTELL.md](EXPERIMENTELL.md)).

**Technik:** `g.mode` im Spielstand (`'classic'` oder `'exp'`), Regeln in `targetsRaw` in `src/logic/game.js`. Das Startbild zeigt zufällig eine der beiden Spielarten. `npm run sim` spielt 200 Partien **je Spielart** (beide enden zuverlässig, im Mittel nach etwa 50 Tagen).

## 12h. Baukasten für Experimentell (Dezember 2026)

„Spielen“ → „Experimentell“ → „Neues Spiel“ öffnet den **Baukasten**. Fertige Zusammenstellungen: **Ein Abend** (2 Spieler, Jahreszeiten, Burgen), **Allein im Tal** (gegen den Computer, mittel), **Großes Tal** (Roden, Ruhm 30), **Ewiges Tal** (ohne Ende). Oder einzeln wählen:

- **Gegner:** Mensch oder Computer: *Müllerin Grete* (leicht), *Kaufherr Anselm* (mittel), *Herzog Raban* (schwer). Gegen den Computer gibt es kein Weitergeben. Sein Zug läuft nach einer Nacht von selbst; mit „Computer-Züge zeigen“ (Einstellungen, Standard an) sieht man in seinem Fürstentum, wie seine Bauten erscheinen. Am Ende sagt er im Herold-Fenster, was er getan hat. Die Simulation prüft: mittel schlägt leicht in mindestens 60 %, schwer schlägt mittel in mindestens 55 % der Partien (200 Partien). Mit 1000 Partien gemessen (Dezember 2026): schwer gegen mittel etwa 65 %, mittel gegen leicht etwa 78 %, im klassischen Spiel etwa 67 %. Die Simulation spielt mit festem Zufall immer dieselben Partien, damit die Prüfung beim Hochladen nicht zufällig scheitert.
- **Ziel:** Siegpunkte (wie in den Einstellungen), **Ruhm 30** oder **endlos** (beide nur mit wachsendem Tal).
- **Jahreszeiten:** Ein Jahr hat 32 Tage, jede Jahreszeit 8. Frühling: Weiden doppelt. Sommer: Goldflüsse doppelt, Turniersieger 2 Rohstoffe. Herbst: Äcker doppelt, am letzten Tag Erntefest (pro vollem Acker 1 Rohstoff, höchstens 2). Winter: Wälder doppelt, Äcker und Weiden ruhen (Burgküche hält Äcker daneben warm), Räuber schon ab 6 Rohstoffen, Ertrag bringt 1 Holz mehr, Seuche kostet 1 Getreide mehr. Schonzeit am Anfang 8 statt 4 Tage. Die ganze Welt färbt sich mit (Blüten, Laub, Schnee), unter der Uhr steht die Jahreszeit mit 8 Tagespunkten.
- **Burgen:** Aus einer Stadt wird für 3 Erz, 2 Lehm, 1 Gold eine **Burg** (3 Siegpunkte, 6 Ausbauplätze, zählt 1 Ritterstärke; die Stadt kommt zurück in den Vorrat, 2 Burgen pro Spieler). Dazu 5 **violette Karten** (je 2×, nur an Burgen): Bergfried (1 Punkt), Thronsaal (1 Punkt, 1 Handkarte mehr), Burggraben (Schutz vor Konflikt und Schwarzem Ritter), Turnierplatz (2 Turnierpunkte), Burgküche (Äcker daneben ernten auch im Winter). Rote Karten passen an Stadt und Burg.
- **Wachsendes Tal:** Um die Lichtung liegen 3 Ringe aus Wald-Gebieten (4 × 4 Felder, mit Nebel). **Roden** (Knopf in der Bauleiste) geht für Gebiete, die an die Lichtung oder ein gerodetes Gebiet grenzen; Ring 1 kostet 2 Holz, 1 Getreide, Ring 2 zusätzlich 1 Holz und 1 Erz, Ring 3 noch 1 Getreide mehr. Jedes Gebiet bringt +2 Straßen, +1 Siedlung (jedes dritte +1 Stadt, jedes sechste +1 Burg) und einen **Fund**: Stille Lichtung, Alte Ruine (Karte aus der Auslage), Quelle (eine Landschaft wird voll), Schatz (2 Rohstoffe), Räuberlager (frei ab Ritterstärke 3: +1 Ruhm, 2 Rohstoffe), Heiliger Hain (Goldfluss), Riesenbaum (+1 Ruhm). Führt kein Weg hinein, legen die Holzfäller einen an. **Ruhm** = Siegpunkte + Titel + Funde. 11 **Titel** für den, der etwas zuerst schafft (Antippen der Punkteleiste zeigt sie). Landschaften und Karten gehen nie aus. Die Welt ist größer als der Bildschirm: verschieben mit einem Finger, herauszoomen bis zum ganzen Tal.
- **Drache „Glutwurm“:** Leiste links oben, jeden Tag ein Feld; nach 10 Tagen greift er an. Stärke gemütlich 2, +1 jedes zweite Mal; gefährlich 3, +1 jedes Mal. Wer mindestens so stark ist (Ritterstärke), wehrt ihn ab und sucht sich 1 Rohstoff aus; der Stärkere bekommt eine Drachenschuppe (3 = 1 Siegpunkt). Wer schwächer ist, verliert die vollste ungeschützte Landschaft (Wasserversorgung schützt), im gefährlichen Modus auch ein Gebäude.
- **Gemeinsam:** Zwei Menschen gegen das Tal, der Drache ist immer dabei. Ziel: zusammen doppelt so viele Siegpunkte wie eingestellt (im Tal 50 Ruhm), bevor die **Unruhe** 10 erreicht. Unruhe +1 bei Seuche und Bürgerkrieg (wenn einer ungeschützt ist), bei reicher Räuberbeute (3+) und für jeden, den der Drache besiegt; −1 durch Raubzug, Schwarzen Ritter, Feuerteufel und wenn beide den Drachen abwehren. Einmal pro Zug 1 Rohstoff verschenken (runder Knopf), der Spion wird zum Boten, Ritter- und Handelsmacht zählen zusammen (ab je 6: 1 Teampunkt).

**Technik:** Bausteine in `g.opts` (`normRules` in `src/logic/game.js`), Computer in `src/logic/bot.js` (`playTurn` mit Stufe und Protokoll), neue Bilder in `src/pixel/extra.js` (Burg, violette Karten, Riesenbaum, Räuberlager, Drache, Porträts der Computer, Symbole, Umfärben nach Jahreszeit). Die Simulation spielt zusätzlich alle Bausteine und vergleicht die Computer-Stufen. Gespeichert wird wie bisher ein Spiel pro Spielart; die letzte Auswahl im Baukasten merkt sich das Spiel (`settings.rules`).

## 12i. Allein im Tal, Klassisch gegen den Computer, Regeln nachgeschärft (Dezember 2026)

**Allein im Tal** (Startbild → „Spielen“ → „Allein im Tal“): Endlos bauen ohne Gegner, im wachsenden Tal. Vor dem Start wählt man Jahreszeiten, Burgen und den Drachen (aus, gemütlich, gefährlich). Eigener Spielstand (`kronental.save.solo`).
- Es gibt nur ein Fürstentum: kein Weitergeben, kein Pfeil zum Gegner, in der Ernte steht nur „Du“.
- Ritter- und Handelsmacht hat man ab 3 Punkten.
- Was sonst den Gegner trifft, bringt allein etwas: Spion = Karte aus der Auslage, Raubzug = 2 Rohstoffe, Schwarzer Ritter = 2 Rohstoffe (ohne Ritter 1), Feuerteufel = eine leere Landschaft trägt wieder und 1 Rohstoff, Bischof = 1 Rohstoff.
- Ereignisse: Handelsvorteil bringt mit Handelsmacht 1 Rohstoff, das Ritterturnier gewinnt man ab 1 Turnierpunkt, beim Konflikt gibt man 1 Rohstoff ab, wenn man weniger als 2 Ritterstärke hat (Burggraben schützt). Den Drachen wehrt man ab und bekommt dafür eine Drachenschuppe.
- **Chronik:** Antippen der Punkteleiste zeigt neben Ruhm und Titeln, was man geschafft hat (neue Orte, Städte, Burgen, Siegpunkt-Gebäude, Funde, Titel, Drache), die neuesten 40 Einträge.
- Technik: Bausteine `opp: 'solo'` (`isSolo` in `src/logic/game.js`). Spieler 2 ist ein leerer Platzhalter ohne Land und Karten, der nie am Zug ist; so bleiben alle anderen Regeln unverändert.

**Klassisch gegen den Computer:** „Klassisch“ → „Neues Spiel“ fragt nach dem Gegner: Mensch oder Müllerin Grete, Kaufherr Anselm, Herzog Raban (`settings.classicOpp`). Die Simulation prüft, dass der mittlere den leichten auch im klassischen Spiel schlägt (gemessen etwa 66 %).

**Tageszähler nur allein:** Im Spiel gegeneinander (Mensch oder Computer, klassisch und experimentell) zeigt die Uhr keinen Tag mehr, auch nicht beim Sonnenaufgang („Ein neuer Morgen“) und nicht bei „Fortsetzen“. Im Hintergrund zählt das Spiel weiter (für Schonzeit, Jahreszeiten und Drache). Allein im Tal bleibt „Tag 23“.

**Regeln im klassischen Spiel näher am Original:**
- **„Daneben“ heißt links und rechts:** Verdoppler, Befestigtes Lager und Münzgießerei wirken nur auf die Landschaften links und rechts in derselben Zeile. Der äußere Ausbauplatz einer Stadt grenzt an keine Landschaft (vorher wirkte er schräg auf die Landschaften darunter). Experimentell bleibt es bei allen 8 Nachbarfeldern.
- **Ritter- und Handelsmacht bei Gleichstand:** Die Macht bleibt beim bisherigen Besitzer, bis der andere mehr hat (vorher verlor der Besitzer sie bei Gleichstand).
- ~~Noch offen zu prüfen: die Reihenfolge von Ereignis und Ertrag am neuen Tag.~~ Entschieden in 12m: Der Räuber kommt vor der Ernte, alle anderen Ereignisse danach.

## 12j. Kartentest im klassischen Spiel (Dezember 2026)

Neuer fester Test `tools/cardtest.mjs` (`npm run cards`, läuft auch in `npm run check`): Er baut ein bekanntes Fürstentum auf, legt die Würfel fest und prüft jede Karte, jedes Ereignis und die Bauregeln einzeln (über 220 Prüfungen). Dazu wurde jede Karte einmal im Browser gebaut bzw. ausgespielt.

**Gefundener Fehler, behoben:**
- **Links fehlte eine Spalte.** Baute man zweimal nach links, bekam die äußerste Siedlung (Spalte 0) keine Landschaften („Kein Platz mehr für diese Landschaft“), rechts aber schon. Die Lichtung reicht im klassischen Spiel jetzt bis Spalte -1 (`CLASSIC_X0` in `src/logic/game.js`, Grafik in `src/render/world.js` und `classicmaps.js`). Auf jeder Seite passen zwei neue Siedlungen, jede mit ihren 2 Landschaften.
- **Keine Straße ins Nichts:** Eine Straße darf nur noch dort hin, wo dahinter eine Siedlung Platz hat. Vorher konnte man am rechten Rand eine nutzlose Straße bezahlen.

**Texte klarer:** Beim Räuber und beim Raubzug zählen Rohstoffe neben einem Befestigten Lager nicht mit (so rechnet das Spiel schon immer). Das steht jetzt auch beim Räuber, beim Raubzug, beim Lager und in der Spielhilfe.

**Geprüft und in Ordnung:** alle Verdoppler und die Münzgießerei (nur links und rechts, höchstens 3 pro Landschaft), Befestigtes Lager (Räuber, Raubzug, Feuerteufel), alle 6 Handelsflotten, Hafen (einmal pro Zug 1:1), Kloster und Bibliothek (Handkarten), Rathaus (zweimal tauschen), neue Auslage für 1 Gold, Schmiede, alle 8 Ritter (Stärke, Turnier, Kosten), Ritter- und Handelsmacht mit Gleichstand, alle Siegpunkt-Karten und der Sieg, Badhaus, Kirche, Wasserversorgung, alle 10 Aktionskarten, alle 4 Würfel-Ereignisse und alle 7 Ereigniskarten, die Ernte, und dass nie eine Karte verloren geht oder doppelt entsteht.

**Zum Nachdenken:** Knappe Till kostet nur 1 Erz. Mit der Schmiede ist er darum ganz umsonst. Das folgt genau aus dem Kartentext, ist aber vielleicht nicht gewollt.
(Erledigt mit 12k: Die Schmiede macht Ritter jetzt stärker statt billiger.)

## 12k. Kartenfunktionen nach der Kartenliste des Grundspiels (Dezember 2026)

Der Nutzer hat eine Liste mit allen Karten, Kosten und Funktionen geschickt. Kosten, Anzahl und Werte stimmten schon. Die Funktionen sind jetzt so wie in der Liste (unsere Namen und Bilder bleiben). Das gilt für alle Spielarten. Allein im Tal und Gemeinsam gibt es keinen Gegner, darum haben dort einige Karten eine eigene Wirkung (siehe unten).

**Aktionskarten**
- **Alchimist:** bestimmt die Ernte zu Beginn des eigenen nächsten Zugs (vorher: am nächsten Morgen, also im Zug des Gegners).
- **Raubzug:** würfeln. 1 bis 5: dem Gegner 2 Rohstoffe nach Wahl wegnehmen. 6: Er nimmt dir 2 weg (in seinem Zug).
- **Feuerteufel:** würfeln. 1 bis 5: Der Gegner nimmt ein Gebäude deiner Wahl zurück auf die Hand. 6: Du nimmst ein Gebäude seiner Wahl zurück. Gebäude sind alle Ausbauten außer Rittern und Handelsflotten.
- **Schwarzer Ritter:** würfeln. 1 bis 5: Der Gegner nimmt einen Ritter deiner Wahl zurück. 6: Du nimmst einen Ritter seiner Wahl zurück. (Burggraben schützt weiter.)
- **Bischof** (gegen Raubzug und Feuerteufel) und **Kräuterhexe** (gegen den Schwarzen Ritter) sind Abwehrkarten: Hält man sie auf der Hand, wirken sie **von selbst**, wenn der Gegner die Karte spielt. Dann gewinnt er nur noch bei 1 und 2. Die Abwehrkarte kommt danach unter den Stapel. Ausspielen kann man sie gegeneinander nicht. *Entscheidung:* von selbst statt Nachfrage, weil beim Spiel an einem Gerät sonst der Gegner die Hand sehen würde.
- **Händler:** dem Gegner 2 Rohstoffe nach Wahl wegnehmen, ihm dafür 1 eigenen geben.
- **Karawane:** 2 eigene Rohstoffe gegen 2 beliebige andere tauschen.
- **Spion:** aus der Hand des Gegners einen Ritter, eine Handelsflotte oder eine Aktionskarte nehmen.
- Kundschafter unverändert.
- Ein gewürfeltes Ergebnis verkündet der Herold.

**Ausbauten**
- **Befestigtes Lager:** Die Rohstoffe der Landschaften daneben zählen beim Räuber nicht mit (genau wie in der Liste: Wird es trotzdem mehr als 7, sind alle Wolle und alles Gold weg, auch neben dem Lager).
- **Schmiede:** Jeder Ritter zählt 1 Stärke mehr (vorher: Ritter 1 Erz billiger).
- **Handelsflotten:** alle 2:1, auch Gold (vorher Gold 1:1). Die Bank tauscht alles 3:1, auch Gold (vorher Gold 2:1).
- **Münzgießerei:** Gold 1:1 tauschen (vorher: doppelt Gold daneben).
- **Hafen:** Jede Handelsflotte zählt 1 Handelspunkt mehr (vorher: einmal pro Zug 1:1 tauschen).
- **Badhaus:** schützt die 4 Landschaften an seiner Stadt vor der Seuche.
- **Kirche:** schützt Ritter und Handelsflotten an ihrer Stadt vor dem Bürgerkrieg.
- **Wasserversorgung:** schützt alle Landschaften vor der Seuche (vorher: vor dem Feuerteufel). Gegen das Feuer des Drachen hilft sie weiter.
- **Rathaus:** Stapel durchsuchen kostet 1 Rohstoff weniger (vorher: zweimal tauschen). Mit 2 Rathäusern ist es frei.
- Neu dafür: **Stapel durchsuchen.** Beim Nachziehen kann man statt einer Karte aus der Auslage eine beliebige Karte aus dem Stapel nehmen und zahlt dafür 2 Rohstoffe nach Wahl. *Entscheidung:* Die Liste nennt den Grundpreis nicht, 2 Rohstoffe ist eine Einschätzung. Der Computer durchsucht den Stapel nicht.
- Einmal pro Zug eine Handkarte gegen die Auslage tauschen bleibt (eigene Regel), aber nur noch einmal.

**Ereigniskarten**
- **Baumeister:** Jeder darf sich eine Karte aus dem Stapel aussuchen und gibt dafür eine Handkarte zurück (unter den Stapel).
- **Bürgerkrieg:** Jeder nimmt einen Ritter oder eine Handelsflotte zurück auf die Hand, der Gegner bestimmt welche. Kirche schützt die Karten an ihrer Stadt.
- **Ertragreiches Jahr:** Jede Landschaft bekommt für jedes Lager daneben 1 Rohstoff (im Winter nicht Weiden und Äcker).
- **Fortschritt:** je Kloster und Bibliothek 1 Rohstoff nach Wahl.
- **Jahreswechsel:** Alle Ereigniskarten werden neu gemischt (die Auslage bleibt).
- **Konflikt:** Wer die Rittermacht hat, sucht 2 Handkarten des Gegners aus, sie kommen unter den Stapel.
- **Seuche:** Jede Landschaft an einer Stadt verliert 1 Rohstoff. Badhaus und Wasserversorgung schützen.
- Die Würfel-Ereignisse (Räuber, Handelsvorteil, Erfolgreiches Jahr, Ritterturnier) stehen nicht in der Liste und bleiben.

**Ein Ausbau geht zurück auf die Hand:** Liegt an einer Stadt darüber noch ein Ausbau auf dem äußeren Platz, rutscht er auf den inneren nach.

**Allein im Tal und Gemeinsam:** Bischof (1 bzw. 2 Rohstoffe), Kräuterhexe (bis zu 3 leere Landschaften +1) und Händler (1 Rohstoff) spielt man normal aus. Bürgerkrieg und Konflikt bleiben dort wie vorher (1 Rohstoff abgeben, wer nicht sicher ist). Bei Bürgerkrieg schützen 3 Ritterstärke oder eine Kirche.

Geprüft mit `npm run cards` (237 Prüfungen) und im Browser.

## 12l. Online mit Raumcode (Dezember 2026)

Zwei Spieler spielen auf zwei Geräten gegeneinander, auch in verschiedenen WLANs oder im Mobilfunknetz.

**Bedienung**
- Online ist ein **Gegner im klassischen Spiel**: „Spielen“ → „Klassisch“ → „Neues Spiel“, unter „Gegner“ neben Mensch und den Computer-Gegnern **„Online“** wählen, Landschaft aussuchen, „Los geht's“. Alternativ direkt „Spielen“ → **„Online“**. Dort steht der eigene Name (für den Mitspieler), dazu „Raum erstellen“, „Raum beitreten“ und „Fortsetzen“, wenn es eine gespeicherte Online-Partie gibt.
- **Raum erstellen:** Das Spiel zeigt einen **Raumcode aus 4 Buchstaben** (ohne I und O, damit man sie gut vorlesen kann). Der Gastgeber sucht hier auch die Landschaft aus. Gespielt wird **Klassisch**, mit den Siegpunkten aus den Einstellungen des Gastgebers.
- **Raum beitreten:** Code eingeben, „Beitreten“. Sobald sich die Geräte gefunden haben, beginnt die Partie. Der Gastgeber fängt an.
- Kein Weitergeben des Geräts: Jeder sieht nur seine eigenen Handkarten. Ist der andere am Zug, steht unten rechts „Anna ist am Zug“. Man kann sich dann in Ruhe sein Fürstentum ansehen oder über den Pfeil rechts zuschauen, was der andere baut. Was er baut oder ausspielt, erscheint als kurze Meldung.
- Bricht der andere seinen Tag an, zeigt der Herold auf beiden Geräten Ereignis und Ernte (die Ernte trifft ja beide). Zu Beginn des eigenen Zugs erzählt der Herold zuerst, was der andere getan hat (wie beim Computer-Gegner).
- Links oben zeigt eine kleine Leiste mit Brieftaube, mit wem man spielt, den Raumcode und die Verbindung: grüner Punkt = verbunden, gelb = warten, rot = unterbrochen.
- Am Ende kann der Gastgeber „Noch eine Partie“ im selben Raum beginnen.

**Verbindung abgebrochen**
- Der Spieler am Zug kann ohne Verbindung einfach weiterspielen. Sobald die Verbindung wieder da ist (die App verbindet sich von selbst neu, auch wenn sie auf dem iPad kurz im Hintergrund war), gleichen die Geräte den Stand ab.
- Beide Geräte speichern die Partie. Wird die App geschlossen: „Fortsetzen“ (im Startbild oder unter „Online“) öffnet denselben Raum wieder. Gespielt wird erst, wenn sich das andere Gerät gemeldet hat und die Stände abgeglichen sind; bis dahin steht in der Mitte „Warte auf Anna“.
- Ist das Gast-Gerät länger als 20 Sekunden weg, darf ein anderes Gerät mit dem Code seinen Platz übernehmen (z. B. wenn der Gast das Gerät wechselt). Sonst ist der Raum voll.

**Technik (für später)**
- Die Seite liegt ohne eigenen Server auf GitHub Pages. Für die Verbindung nutzen wir **kostenlose öffentliche MQTT-Vermittlungsdienste** (EMQX und HiveMQ, gleichzeitig, falls einer ausfällt), ohne Konto und ohne Schlüssel. Beide Geräte abonnieren das Thema `kronental/v1/<Raumcode>`. *Entscheidung:* MQTT statt WebRTC/PeerJS, weil eine direkte Verbindung zwischen zwei Geräten in verschiedenen Netzen (besonders im Mobilfunk) oft ohne Umleitungs-Server scheitert. Die Nachrichten laufen über den Dienst; sie enthalten nur den Spielstand und die Spielernamen. Der kleine MQTT-Teil ist selbst geschrieben (`src/net/mqtt.js`), keine neue Abhängigkeit.
- Es rechnet immer nur das Gerät des Spielers, der am Zug ist (mit den unveränderten Regeln aus `src/logic/game.js`). Nach jeder Änderung schickt es den ganzen Spielstand (wenige KB) mit einer laufenden Nummer. Beide Geräte melden sich alle 3 Sekunden mit ihrer Nummer; wer einen älteren Stand hat, bekommt den neueren. *Entscheidung:* Statt dass der Gastgeber alles rechnet und der Gast nur Aktionen schickt, rechnet der Spieler am Zug selbst. So läuft der Zug flüssig mit allen Animationen, und man kann auch bei kurzer Unterbrechung weiterspielen. Da immer nur einer am Zug ist und Auswahlen des anderen (`picks`) bis zu seinem Zug warten, gibt es keine Überschneidungen.
- Spielstand: neuer Platz `online` mit `g.online` (Raumcode, Geräte-Kennungen, laufende Nummer, Protokoll des Zugs für den Herold, letzter Tag). Der Aufbau der anderen Spielstände bleibt gleich.
- Zum Testen auf einem Rechner: zwei Tabs mit `?platz=a` und `?platz=b` in der Adresse (eigener Speicher je Tab).

## 12m. Klänge, Rückgängig, Siegesbild, Erfolge, Lernpartie, Handel zwischen Spielern (Dezember 2026)

**Regeln**
- **Reihenfolge am neuen Tag** (*Entscheidung des Nutzers, wie im Original*): Beide Würfel fallen zugleich. Zeigt der Ereigniswürfel den **Räuber**, kommt er **vor** der Ernte. Alle anderen Ereignisse (auch Ereigniskarten) kommen **nach** der Ernte. Der Herold zeigt die Seiten in dieser Reihenfolge. Gilt in allen Spielarten.
- **Computer durchsucht den Stapel:** Kaufherr Anselm und Herzog Raban durchsuchen beim Nachziehen den Stapel (2 Rohstoffe, mit Rathaus weniger), wenn dort eine deutlich bessere Karte liegt als in der Auslage und sie genug übrig haben. Bezahlt wird mit dem, was sie am wenigsten brauchen. Müllerin Grete tut es nicht. Der Preis von 2 Rohstoffen bleibt (so ist es auch im Original, das Rathaus macht es 1 billiger).
- **Handel zwischen den Spielern** (*Entscheidung des Nutzers: Angebot mit Ja/Nein*): Im Handelsfenster gibt es zwei Reiter, „Mit der Bank“ und „Mit <Name>“. Man tippt an, was man gibt und was man dafür möchte (je Seite höchstens 4 Rohstoffe, nicht derselbe Rohstoff auf beiden Seiten, beide brauchen Platz auf ihren Landschaften), dann „Anbieten“. Kein Limit pro Zug.
  - **Am selben iPad:** „Ein Angebot für Anna: Gerät weitergeben und tippen“. Die Handkarten des Anbieters sind dabei verdeckt. Anna sieht das Angebot und ihre Rohstoffe und sagt „Einverstanden“ oder „Nein danke“, dann geht das Gerät zurück und der Anbieter sieht das Ergebnis.
  - **Online:** Das Angebot erscheint auf dem anderen Gerät, der Anbieter wartet (und kann es zurückziehen). Die Antwort geht als eigene Nachricht an das Gerät des Spielers am Zug, dort wird getauscht.
  - **Gegen den Computer:** Er entscheidet sofort und sagt einen Satz dazu. Grete nimmt an, wenn sie mindestens so viele Rohstoffe bekommt, wie sie gibt. Anselm und Raban rechnen, ob ihnen der Tausch für ihr Sparziel hilft; Raban handelt nicht mit jemandem, der 2 Punkte vor dem Sieg steht. Der Computer macht selbst keine Angebote.
  - Allein im Tal gibt es keinen Handel mit Mitspielern. Ein offenes Angebot verfällt am Zugende (und am selben Gerät auch beim Schließen der App).

**Klänge und Musik** (`src/audio/sound.js`): Alles wird im Code erzeugt (Web Audio), keine Tondateien, passend zur eigenen Pixel-Art. Holzklopfen beim Bauen, Glocken bei Städten, Fanfare bei Burgen und Ritterturnier, Münzen beim Handel, Papierrascheln bei Karten, Laute bei der Ernte, Glockenspiel am Morgen, Trommeln beim Räuber, Grollen beim Drachen, Feuer, Schwertklirren, Siegesfanfare. Dazu eine leise **mittelalterliche Weise** (D-dorisch, Dreiertakt, Laute mit Begleitung, jeder zweite Durchgang als Flöte, etwa 45 Sekunden in Schleife). Einstellungen → Kartenbilder/Ton: **Musik** und **Klänge** getrennt an/aus (beides standardmäßig an). Auf dem iPad startet der Ton erst nach dem ersten Antippen (so verlangt es Safari); im Hintergrund schweigt die App.

**Rückgängig** (runder Pfeil-Knopf unter dem Menü-Knopf, nur sichtbar, wenn es etwas zurückzunehmen gibt): nimmt den letzten eigenen Schritt zurück: Straße, Stadt, Burg, Ausbau, Landschaft legen, Bankhandel, Kartentausch und auch „Zug beenden“ (solange noch keine neue Karte genommen ist). *Entscheidung:* Was etwas Neues aufdeckt oder den anderen betrifft, ist endgültig und löscht die Liste: neue Siedlung (die neuen Landschaften sind aufgedeckt), Roden, Aktionskarten, Würfel, Auswahlen, Karten aus dem Stapel, Handel mit dem Mitspieler. Online geht es auch (der andere sieht den zurückgenommenen Bau verschwinden).

**Siegesbild:** Feuerwerk aus Pixeln (wenn ein Mensch an diesem Gerät gewinnt), Siegesfanfare, darunter ein **Rückblick** mit beiden Spielern nebeneinander: Siegpunkte, Siedlungen, Städte (und Burgen), Ausbauten, Ritterstärke, Handelspunkte, geerntete Rohstoffe, an Räuber verloren, Handel mit Bank und Mitspieler, Anzahl der Züge. Der bessere Wert ist grün markiert. Dafür zählt das Spiel mit (`g.stats`, alte Spielstände bekommen es von selbst).

**Erfolge** (`src/data/medals.js`, gespeichert in `kronental.records` auf dem Gerät): 15 Medaillen, z. B. Erste Partie, Lernpartie geschafft, 10 Partien, Grete / Anselm / Raban besiegt, 4 Städte, Ritterstärke 6, 5 Handelspunkte, 50 Rohstoffe geerntet, 3-mal mit dem Mitspieler gehandelt, Sieg in höchstens 18 Zügen, Sieg ohne Verlust an Räuber, Online-Sieg, gemeinsam gewonnen. Neue Medaillen erscheinen im Siegesbild. Alle sieht man unter „Spielen“ → „Erfolge“ oder im Menü im Spiel (mit Anzahl der Partien und Siegen gegen jeden Computer). Am selben Gerät zählen beide Spieler, gegen den Computer der Mensch, online der eigene Platz. Im Testmodus gibt es keine Medaillen.

**Lernpartie** („Spielen“ → „Lernpartie“, ganz oben; solange noch keine Partie gespielt ist, ist sie der hervorgehobene Knopf): Klassisch gegen Müllerin Grete, 10 Siegpunkte, eigener Spielstand (`kronental.save.tut`). Der Herold erklärt auf Pergament Schritt für Schritt, jeweils im passenden Moment, und der erklärte Teil der Oberfläche leuchtet golden (`src/ui/coach.js`): Willkommen, Fürstentum, Rohstoffe, Bauleiste (erste Straße), Siedlung, Handkarten, Zug beenden, Auslage, Räuber (nach dem ersten Überfall), Stadt (sobald man eine bauen kann), Gretes Zug und der neue Tag, Handel und Rückgängig, Info-Fenster und Ritter-/Handelsmacht, Abschluss. Nach der Lernpartie führt „Neues Spiel“ zu einem normalen klassischen Spiel.

## 12n. Der Fürstenhof: eigener Incremental-Modus (Dezember 2026)

Ein **ganz eigener Modus** (*Entscheidung des Nutzers*), unabhängig vom Kartenspiel: „Spielen“ → „Der Fürstenhof“. **Kein Clicker- und kein Idle-Spiel** (*Wunsch des Nutzers*): Die Zeit vergeht in **Tagen mit fester Länge** wie in Stardew Valley (6 bis 2 Uhr, etwa 5 Minuten, im Menü 3, 5 oder 8 Minuten). Man sieht die Tageszeit **am Licht** (Morgenrot mit Nebel, Tag, Abendgold, Dämmerung, Nacht mit leuchtenden Fenstern und Laternen). Die Zeit läuft nur, solange gespielt wird und kein Fenster offen ist, **kein Ertrag, während die App zu ist**.

- **Arbeit:** Von 8 bis 18 Uhr füllt jeder Arbeiter alle 2 Stunden einen **Korb** (ein kleiner Kreis auf dem Feld zeigt den Fortschritt). Ein Korb hat 1 Rohstoff, ein passendes Gebäude daneben legt +1 je Stufe dazu (nur das beste zählt).
- **Mithelfen:** Der Fürst hat jeden Tag **3 Taten**. Jede Tat ist ein kleines **Minispiel**, das zum Rohstoff passt (`src/ui/minigame.js`): Holz hacken (Zeiger im goldenen Feld), Ähren schneiden, Ziegel stapeln, Schafe scheren, Erz schlagen, Gold waschen. Je nach Ergebnis gibt es 0 bis 3 Sterne, das bringt 1, 1, 2 oder 3 Körbe (`HELP_BASKETS`, einen Korb gibt es immer). Die Tat zählt erst, wenn das Spiel vorbei ist, Abbrechen vor dem ersten Tippen kostet nichts (*Wunsch des Nutzers*).
- **Marktkarren:** Rohstoffe kommen tagsüber auf den Karren und werden **über Nacht** verkauft, die Taler gibt es am Morgen. Das Fenster zeigt oben ein Bild mit Lager links und Karren rechts (die Haufen wachsen mit der Menge), darunter für jeden Rohstoff: was im Lager bleibt, Knöpfe zum Auf- und Abladen, was verkauft wird (grün) und wie viele Taler das bringt (*Wunsch des Nutzers*: man soll gut sehen, was verkauft wird und was nicht).
- **Schlafen gehen** ab 18 Uhr, um 2 Uhr endet der Tag von selbst. Tage überspringen gibt es nicht, jeder Tag wird erlebt (*Wunsch des Nutzers*).
- **Nacht-Bericht:** Ernte, Verkauf, **Essen** (1 Getreide je Einwohner, im Winter 2; fehlt etwas, wird am nächsten Tag halb so schnell gearbeitet), **Zuzug** (satt und Getreide übrig: 1 neuer Einwohner je Siedlung mit freiem Platz, 5 Plätze je Siedlung, im Winter niemand).
- **Jahreszeiten** mit je 7 Tagen: Frühling Weiden doppelt, Sommer Goldflüsse doppelt, Herbst Äcker doppelt, Winter Wälder doppelt und Äcker und Weiden ruhen.
- **Laden:** Land, Straßen, Siedlungen, Verdoppler-Gebäude und Lager, jedes weitere Stück etwas teurer, Gebäude bis Stufe 5. 12 Ziele für die ersten Tage, das letzte ist ein Winter ohne Hunger.

Das ganze Konzept (Ränge statt Neustart, Verwalter mit Regeln, Forschung, Werkstätten, Ereignisse mit Drache, Prüfungen des Königs) und die Bauschritte stehen in [INCREMENTAL.md](INCREMENTAL.md). Gebaut ist Bauschritt 1 (Tage, Licht, Mithelfen, Marktkarren, Nacht-Bericht, Jahreszeiten). Ein Spielstand der ersten Fassung (Echtzeit) wird beim Laden umgewandelt.

Seitdem dazugekommen sind Werkstätten mit vielen Rezepten, Ränge und Aufträge des Königs, Ereignisse und zuletzt **Hofwaren und Meisterwerke** (Kutschen für Träger, Ritter gegen Räuber, Turmuhr, Königskutsche, Thronsaal und der höchste Rang König, INCREMENTAL.md, Abschnitt 4d).

**Technik:** Regeln in `src/logic/hof.js` (ohne Grafik und DOM), Laden, Preise und Ziele in `src/data/hof.js`, Bildschirm in `src/ui/hof.js`, neue Symbole in `src/pixel/hof.js`, Spielstand `kronental.hof` (`loadHof`/`saveHof` in `src/settings.js`). Die Welt zeichnet `src/render/world.js` wie im übrigen Spiel (freie Fläche), die goldenen Punkte an einer Landschaft zeigen hier die Arbeiter, das Licht zur Uhrzeit zeichnet `World.drawDay`. Simulation: `npm run hofsim` (ein Computer spielt 3 Jahre, läuft auch in `npm run check`).

**Mehr Platz, neue Leute und Flussbau** (Dezember 2026): Zwischen den Gebäuden ist mehr Wiese, die Einwohner laufen auf Straßen und Trampelpfaden, und mit dem Finger gräbt man Flüsse, auf denen Flöße die Waren von selbst mitnehmen. Alles dazu in [INCREMENTAL.md](INCREMENTAL.md), Abschnitt 4g.

---

## 12o. Online-Speicher für den Fürstenhof (Dezember 2026)

*Wunsch des Nutzers:* auf allen eigenen Geräten derselbe Fürstenhof. Die Kartenpartien bleiben pro Gerät.

- **Dienst:** Firebase (Google), kostenloser Tarif. Anmeldung mit E-Mail und Passwort (Authentication), der Spielstand liegt als ein Dokument `hof/<uid>` in Firestore (Felder `data` = Spielstand als Text, `t` = Zeitpunkt, `dev` = Gerät). Der Code nutzt nur die REST-Schnittstellen, ohne Zusatzpaket (`src/net/cloud.js`). Die Zugangsdaten stehen in `src/net/cloudconfig.js`. Sind sie leer, gibt es den Knopf nicht.
- **Regeln in Firestore** (jeder sieht nur seinen eigenen Stand):
  ```
  rules_version = '2';
  service cloud.firestore {
    match /databases/{database}/documents {
      match /hof/{uid} {
        allow read, write: if request.auth != null && request.auth.uid == uid;
      }
    }
  }
  ```
- **Abgleich:** Der Spielstand liegt weiter im Browser, online liegt eine Kopie. Der neuere Stand gewinnt. Hochgeladen wird höchstens einmal pro Minute, beim Verlassen und beim Schließen der App sofort. Beim Öffnen des Fürstenhofs wird der neueste Stand geholt. Kommt die App zurück und hat ein anderes Gerät inzwischen weitergespielt, lädt sie diesen Stand.
- **Erste Anmeldung:** Liegt auf dem Gerät und online je ein Fürstenhof, wählt man, welcher bleibt.

## 12p. Fürstenhof: Verbesserungen nach dem Spielen (Dezember 2026)

*Wünsche des Nutzers:*
- **Immer scharf:** Die Welt wird nicht mehr per CSS vergrößert (das hat auf dem iPad beim Zoomen und Verschieben kurz unscharf gezeichnet). Sie malt in eine unsichtbare Fläche, `App.present()` überträgt sie jedes Bild ohne Glätten auf `#world`, das so groß ist wie der Bildschirm in Geräte-Pixeln.
- **Bewohner an den Häusern:** Ein Schild zeigt „Bewohner/Plätze“ (gold = voll). Die Häuser werden der Reihe nach gefüllt.
- **Neue Einwohner** laufen am Morgen von links ins Tal zu ihrem Haus, dazu kommt eine Meldung.
- **Schönere Einwohner:** verschiedene Haut- und Haarfarben, Frisuren, Hüte, Kopftücher, Kleider, Arme und Schuhe (`walker` in `src/pixel/werk.js`).
- **Lager-Balken** unter jeder Ware in der Leiste (grün, gelb, orange, rot = voll).
- **Info-Fenster:** Kasten „Verbraucht am Tag / Macht am Tag / Lagert“ für Felder, Werkstätten, Lager und Siedlungen.
- **Wege:** Beim angetippten Feld zeigen wandernde Punkte die Wege der Leute (Gold = Träger, Weiß = Arbeiter).
- **Marktfrau Berta einstellen:** pro Ware verkaufen ja/nein, wie viel immer im Lager bleibt, und ab welchem Preis (immer, ab normal = 100 %, nur teuer = 130 % vom Grundpreis). Gespeichert in `h.bertaRules`, ohne Regel gilt dasselbe wie „Alles aufladen“.
- **Essen und Werkzeug:** Überblick oben: wer heute Abend was bekommt (Balken), wie lange der Vorrat reicht, Werkzeug in Benutzung und im Vorrat.
- **Fähigkeitenbaum** (`TECH_TREE` in `src/data/hof.js`): Alles im Laden außer Holz, Getreide, Straße, Siedlung und den Geschenken des Königs muss erst freigeschaltet werden. Drei Äste (Land, Bauen, Handwerk), jeder eine Kette nach `need`. Sichtbar wird ein Eintrag wie bisher ab `need` verdienten Talern. Freischalten kostet 60 % des Ladenpreises in Talern oder ein Zwanzigstel davon in **Wissen**. Wissen kommt aus der neuen **Schreibstube** (2 je Stufe und Nacht). `h.tech`, `h.wissen`, `research()`, `techBlock()`.
- **Talente** (`TALENTS`): Jeder Einwohner bringt ein Talent mit (1 Stern in dieser Arbeit, aus der Nummer berechnet) und sammelt Arbeitsminuten je Arbeit (`f.xp`). Sterne bei 1800, 6000 und 15000 Minuten, höchstens 3, jeder Stern +5 % Tempo bei dieser Arbeit. Mit „+“ kommt der Einwohner mit den meisten Sternen für diese Arbeit. *Seit Fassung 8 ersetzt durch Berufe mit zehn Stufen, siehe unten.*
- Spielstand Fassung 5: Alte Stände behalten alles, was sie schon im Laden hatten, und alle Einwohner bekommen ein Talent.
- **Tiefere Weiterverarbeitung** (Spielstand Fassung 6): neue Rezepte ab Stufe 2 und 3, Käserei, Glashütte und Uhrmacher, Produktionsliste mit Grenze, Güte, Anbauten und das Warenbuch. Alles dazu steht in [INCREMENTAL.md](INCREMENTAL.md), Abschnitt 4c. Alte Spielstände laufen unverändert weiter: Jede Werkstatt macht genau das, was sie vorher gemacht hat.
- **Berufe und Können** (Spielstand Fassung 8): zwölf Berufe mit zehn Stufen, Fähigkeiten zum Aussuchen auf Stufe 5 und 10, eine Eigenschaft für jeden, Meister, bei denen andere schneller lernen, und der Knopf „Alle nach Können verteilen“. Alles dazu steht in [INCREMENTAL.md](INCREMENTAL.md), Abschnitt 4e.
- **Aufgeräumtes Tal:** Ab 21 Einwohnern zeigt das Bild nur noch das Wichtigste (eine Person je Feld, Schilder und Warnungen nur, wenn sie wichtig sind, kürzere Leiste oben). Am angetippten Ort sieht man alles, im Menü lässt es sich abschalten. Siehe [INCREMENTAL.md](INCREMENTAL.md), Abschnitt 4f.

## 12q. Grafik neu gezeichnet, in drei Looks (Dezember 2026)

Der Nutzer wollte die Grafik des ganzen Spiels sauberer und schöner, in drei Varianten. Alle drei sind im Spiel und lassen sich jederzeit umschalten: **Einstellungen → Grafik** (mit Vorschaubildern) oder auf dem Startbild mit dem Knopf „Grafik: …“. Die Regeln und die Spielstände ändern sich dabei nicht.

1. **Sonnental**: frisch, klar und warm. Helles Holz, kräftige Farben, runde Wolkenbäume, Schrift Jersey 10.
2. **Bilderbuch**: zart, hell und verspielt. Pastellfarben, Papierfenster mit runden Ecken, Kugelbäume mit Blüten, Schrift Fredoka.
3. **Abendgold** (Standard, vom Nutzer gewählt): goldene Stunde. Tiefes Licht mit langen Schatten, Herbstlaub, dunkle Fenster mit Goldrand, Titel in der Zierschrift Grenze, alle anderen Texte in der klaren Schrift Alegreya Sans (die Zierschrift war klein nicht gut lesbar).

**Was in allen Looks sauberer ist:**
- Wiesen und Wasser sind ruhige Flächen mit weichen Flecken statt Punktmuster, Bäume haben klare Formen und eine Lichtseite, die Berge sind eine Bergkette auf Felsboden.
- Schatten fallen in eine gemeinsame Richtung und verdunkeln sich nicht gegenseitig.
- Umrisse sind farbig dunkel statt schwarz, Dächer und Mauern haben weniger Einzelpixel.
- Gut lesbare Schriften ohne schwarzen Rand, mehr Luft in Fenstern und Knöpfen.
- Leuchtende Bauplätze haben goldene Ecken mit dunklem Rand, damit man sie auf jeder Wiese sieht.
- Im Winter ist das Abendlicht rosa statt orange (sonst sieht Schnee wie Sand aus).

**Technik:** `src/pixel/look.js` beschreibt die drei Looks (Farben der Welt, Farbstimmung, Schatten, Farben der Oberfläche). Alles, was mit `px()` gezeichnet wird, geht durch `tone()` und passt sich so von selbst an. `src/ui/theme.js` schaltet um und setzt die Farben als CSS-Variablen, `src/looks.css` enthält Schrift und Formen je Look. Bilder werden je Look gemerkt (`lookCache()`), und `redrawArt()` tauscht beim Umschalten alle Bilder auf dem Bildschirm aus. Das App-Symbol ist in allen Looks gleich.

## 12r. Spielgefühl und Tempo (Dezember 2026)

Der Nutzer wollte, dass sich das Spiel schöner anfühlt und flüssiger läuft. An den Regeln hat sich nichts geändert.

**Spielgefühl:**
- **Bauen:** Die bezahlten Rohstoffe fliegen von den Landschaften zur Baustelle, eine Karte fliegt aus der Hand auf ihr Feld. Dann fällt das Gebäude ein kleines Stück, staubt und federt nach. Der Klang kommt genau bei der Landung. Bringt der Bau einen Siegpunkt, fliegt eine Krone zur Anzeige.
- **Ziehen:** Karten und Bauknöpfe lassen sich direkt aufs Feld ziehen. Über einem Bauplatz sieht man schon, wie es aussehen wird. Lässt man daneben los, geht alles zurück. Antippen funktioniert wie bisher.
- **Antippen:** Knöpfe und Felder reagieren sofort beim Berühren. Bauplätze erscheinen als kleine Welle. Ein falsches Feld wackelt kurz und sagt, warum es nicht geht. Fehlt ein Rohstoff, wackelt genau dieser in der Leiste.
- **Karten:** Neue Karten fliegen aus der Auslage auf die Hand, die anderen rücken zur Seite.
- **Ernte:** Die Rohstoffe fliegen in die Leiste oben, jede Zahl zählt hoch.
- **Kamera:** Verschieben hat Schwung, die Lupe fährt weich zurück, ein Doppeltipp auf die Wiese vergrößert. Nach dem Zoomen rastet das Bild auf einer Stufe ein, bei der alle Pixel gleich groß sind.
- **Klänge:** neue Klänge für Aufnehmen, Ablegen und Einsammeln, leicht wechselnde Tonhöhen gegen Eintönigkeit.
- Wer im iPad „Bewegung reduzieren“ eingeschaltet hat, bekommt das Spiel ohne Flüge und Hüpfen.

**Tempo** (gemessen im Testbrowser mit künstlich 4-fach gebremstem Prozessor, nicht auf einem echten iPad):

| | vorher | nachher |
|---|---|---|
| Spiel starten | rund 1950 ms | rund 1250 ms |
| Straße bauen, bis das Bild fertig ist | 46 bis 53 ms | 24 bis 31 ms |
| Stadt bauen, bis das Bild fertig ist | 50 bis 74 ms | 30 bis 34 ms |
| Bauknopf antippen | 26 bis 51 ms | 16 bis 25 ms |
| Einstellungen zum ersten Mal öffnen (ungebremst) | 133 bis 202 ms | 13 bis 14 ms |

Im Fürstenhof ist der Gewinn kleiner: rund 10 % weniger Rechenzeit im laufenden Betrieb, die Fenster dort öffnen gleich schnell wie vorher.

- Nach einer Änderung wird nur noch das betroffene Stück der Welt neu gemalt.
- Die Oberfläche wird angepasst statt jedes Mal neu aufgebaut (`morph` in `src/ui/feel.js`).
- Bewegt sich nichts außer Wasser und Blättern, reichen halb so viele Bilder pro Sekunde. Das spart Akku.
- Bilder, die bald gebraucht werden (Wolken, Vorschaubilder, Karten), entstehen in ruhigen Momenten (`src/ui/warm.js`). So hakt das erste Öffnen der Fenster kaum noch. Die Kartenübersicht braucht beim allerersten Mal weiter etwas länger.

## 13. Offene Fragen (für die nächste Runde)

1. ~~Koop oder gegeneinander?~~ → **gegeneinander** (entschieden)
2. ~~Zahlen auf Landschaften?~~ → **ja, aber versteckt** (intern gewürfelt), kein Hinweis nötig.
3. ~~Engine/Plattform?~~ → **Browser, Hauptziel iPad**, Claude programmiert (seit v0.2 eigenes Canvas statt Phaser)
7. ~~Grafikstil?~~ → **Fantasy-Königreich von oben mit Holz-Oberfläche** (Stilentwurf 3)
4. ~~Rasterform?~~ → **freie Fläche, begrenzt** (Lichtung, Startwert ca. 12 × 12)
5. ~~Handkarten?~~ → **wie im Original** (3 Karten, Nachziehen aus mehreren Stapeln nach Wahl)
6. ~~Name und Welt?~~ → **Kronental** (gemütliches Mittelalter-Tal, zwei Fürstenhäuser). Vor einer Veröffentlichung prüfen, ob der Name frei ist.

## 12z. Aufgeräumt (Dezember 2026)
Im Spiel gibt es nur noch: **Lernpartie**, **Klassisch** (gegen Mensch am selben Gerät, gegen den Computer oder online mit Raumcode), **Online** und **Der Fürstenhof**. Die Spielarten *Experimentell* und *Allein im Tal* sind aus dem Menü, den Regeln und der Simulation entfernt, alte Spielstände davon werden nicht mehr angeboten. Ihre Regeln stecken noch ungenutzt in `src/logic/game.js`. Die alten Entwürfe (`stile*.html`, `landschaften.html`, `archiv/`, `EXPERIMENTELL.md`) sind gelöscht.
