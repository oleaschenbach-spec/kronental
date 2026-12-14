# Kronental – Konzept „Der Fürstenhof“ (Incremental-Modus)

Stand: Dezember 2026. **Gebaut sind Teile der Schritte 1 bis 4** (siehe Abschnitt 0). Alle Zahlen sind erste Vorschläge. Sie werden mit einer eigenen Simulation eingestellt (`npm run hofsim`), so wie die Regeln im Kartenspiel.

**Gewählt hat der Nutzer:**
- Ein **ganz eigener Modus**, unabhängig vom Kartenspiel (eigener Knopf im Startbild, eigener Spielstand).
- Die **Gebäude aus dem Kartenspiel bleiben**, aber man bekommt sie nicht über Handkarten, sondern **kauft sie im Shop**.
- Man soll **automatisieren** können: Am Anfang macht man alles selbst, am Ende läuft das Tal fast allein und man plant nur noch.

**Entscheidungen des Nutzers zu den offenen Fragen (Dezember 2026):**
- Der Name bleibt **„Der Fürstenhof“**.
- Im Laden bezahlt man mit **Talern** (manche Dinge kosten zusätzlich Rohstoffe).
- Die Einwohner **müssen essen** (Getreide).
- Der **Drache** kommt im Fürstenhof vor.
- Die **erste Krönung** soll nach etwa **5 Stunden** Spielzeit möglich sein.

---

## 0. Was schon gebaut ist (erste spielbare Version)

- **Startbild:** „Spielen“ → „Der Fürstenhof“ → „Fortsetzen“ oder „Neu beginnen“. Eigener Spielstand (`kronental.hof`), wird alle 10 Sekunden und beim Schließen gespeichert.
- **Start:** Lichtung mit Siedlung (3 Einwohner), Wald, Acker, Straße und 30 Getreide. Der Herold erklärt das Wichtigste.
- **Antippen** einer Landschaft erntet (mit Verdopplern daneben mehr) und öffnet ein kleines Fenster mit Ertrag und Arbeitern (+ und −, bis zu 3 je Landschaft). Die goldenen Punkte an der Landschaft zeigen die Arbeiter.
- **Einwohner** ernten alle 4 Sekunden 1 Rohstoff und essen 1 Getreide pro Minute. Ohne Getreide arbeiten alle halb so schnell.
- **Markt:** Rohstoffe einzeln (Hälfte oder alles) oder alle auf einmal verkaufen („Alles verkaufen“ lässt Getreide für 5 Minuten übrig). Preise: Holz und Getreide 1, Lehm und Wolle 2, Erz 4 Taler.
- **Laden** mit drei Reitern: *Land* (Wald, Acker, Hügelland, Weide, Gebirge), *Orte* (Straße, Siedlung), *Gebäude* (Sägewerk, Getreidemühle, Ziegel-Brennerei, Woll-Manufaktur, Eisengießerei, Befestigtes Lager). Jedes weitere Stück kostet mehr. Was noch gesperrt ist, steht dunkel da, mit dem Hinweis, ab wie vielen verdienten Talern es kommt.
- **Ausbauen:** Gebäude antippen, bis Stufe 10. Verdoppler: Stufe 1 ×2, jede weitere Stufe +50 %. Lager: +100 Platz je Stufe (am Anfang passen 100 von jedem Rohstoff hinein).
- **Bauregeln:** Landschaften und Gebäude neben einer Siedlung (auch schräg), Straßen an Straßen oder Siedlungen, Siedlungen an einer Straße mit einem Feld Abstand zu anderen Siedlungen.
- **Ohne dich:** Beim Öffnen wird die verpasste Zeit nachgeholt (halb so schnell, höchstens 8 Stunden), der Herold sagt, was geerntet wurde und ob das Lager voll war.
- **10 Ziele** für den Anfang (unten links), jedes mit einer kleinen Belohnung in Talern.
- **Simulation** `tools/hofsim.mjs` (in `npm run check`): ein Computer spielt 3 Stunden, prüft, dass nichts kaputtgeht, die ersten 8 Ziele in der ersten Stunde und 5.000 Taler in 3 Stunden schaffbar sind, und dass 8 Stunden Abwesenheit richtig nachgerechnet werden.

**Noch nicht gebaut:** Städte und rote Gebäude, Verwalter mit Regeln, Forschung, Werkstätten und Waren, Ereignisse (Räuber, Drache, Jahreszeiten ...), Hafen und Handelsrouten, Roden, Krönung. Die Zahlen für das Tempo bis zur Krönung (5 Stunden) werden eingestellt, wenn die Krönung gebaut wird.

---

## 1. Die Idee in drei Sätzen

Du bekommst eine kleine Lichtung im Kronental mit einem Wald, einem Acker und einer Hütte. Am Anfang tippst du selbst, um zu ernten und auf dem Markt zu verkaufen. Mit dem Geld kaufst du im **Baumeister-Laden** Landschaften, Gebäude und Leute, bis dein Tal von selbst wächst, und lässt dich am Ende zum Herzog **krönen**, um mit Kronjuwelen noch größer neu anzufangen.

**Was das Spiel besonders macht** (im Vergleich zu anderen Klickspielen):
- **Wo** du ein Gebäude hinstellst, ist wichtig. Ein Sägewerk wirkt nur auf die Wälder direkt daneben, so wie im Kartenspiel. Gutes Planen schlägt bloßes Kaufen.
- Die Automatik baust du **selbst zusammen**, mit einfachen Regeln für deine Verwalter („Wenn mehr als 200 Holz, verkaufe die Hälfte“).
- Man **sieht** das Wachsen: Leute laufen, Wagen fahren, Rauch steigt auf, die Welt bleibt das bekannte Kronental von oben.

---

## 2. Die Währungen

| Name | Woher | Wofür |
|---|---|---|
| **Holz, Lehm, Wolle, Getreide, Erz, Gold** | Landschaften | Bauen, verarbeiten, verkaufen |
| **Taler** (Silbermünzen) | Verkauf auf dem Markt | Hauptwährung im Shop |
| **Waren** (Bretter, Ziegel, Tuch, Brot, Eisen) | Werkstätten verarbeiten Rohstoffe | Große Gebäude, Verkauf für viel mehr Taler |
| **Einwohner** | Siedlungen und Städte, brauchen Brot oder Getreide | Arbeiten auf Landschaften und in Werkstätten |
| **Wissen** | Kloster und Bibliothek | Forschung (neue Dinge freischalten) |
| **Ruhm** | Meilensteine, Statue, Drache, Aufträge | Zeigt den Fortschritt, bestimmt die Kronjuwelen |
| **Kronjuwelen** | Krönung (Neustart) | Dauerhafte Verbesserungen in der Schatzkammer |

Gold ist wie im Kartenspiel etwas Besonderes: Es wird nicht verkauft, sondern in der **Münzgießerei** zu vielen Talern geprägt oder für seltene Dinge gebraucht.

---

## 3. Der Kreislauf

```
Landschaften  →  Rohstoffe  →  (Werkstatt)  →  Waren
                     ↓                           ↓
                   Markt  ←──────────────────────┘
                     ↓
                   Taler  →  Baumeister-Laden  →  mehr Landschaften, Gebäude, Leute
                                                        ↓
                                              alles läuft schneller
```

Darüber liegen drei Zeitebenen:
- **Sekunden:** Ernten, verkaufen, Räuber antippen.
- **Minuten:** Im Shop einkaufen, Gebäude stellen, ausbauen, Verwalter einstellen.
- **Stunden:** Forschung, neue Gebiete roden, auf die Krönung hinarbeiten.

---

## 4. Die vier Stufen der Automatik

Das Herz des Modus. Jede Stufe nimmt dir eine Arbeit ab und gibt dir dafür eine neue, größere Entscheidung.

### Stufe 1: Von Hand
- Antippen einer Landschaft erntet 1 Rohstoff (kleines Holzscheit fliegt in die Leiste).
- Antippen des **Marktstands** verkauft deinen Vorrat (du wählst, was).
- Dauert nur die ersten paar Minuten, damit man das Spiel kennenlernt.

### Stufe 2: Arbeiter
- Jede Siedlung bringt **Einwohner**. Du ziehst sie mit dem Finger auf eine Landschaft, dann erntet sie von selbst.
- Pro Landschaft passen 3 Arbeiter (mit Ausbau mehr). Ein Arbeiter erntet alle 4 Sekunden.
- Einwohner brauchen Essen: pro 10 Einwohner 1 Getreide pro Minute (später Brot, das zählt doppelt). Ohne Essen arbeiten sie nur halb so schnell, sie gehen aber nie weg. Hunger ist ärgerlich, nie eine Strafe, die alles kaputtmacht.

### Stufe 3: Verwalter mit Regeln
- Ab dem **Rathaus** kann man Verwalter einstellen. Jeder Verwalter hat Platz für Regeln.
- Eine Regel ist ein Satz zum Antippen, kein Programmieren:

  > **Wenn** [Holz] **über** [200] **dann** [verkaufe] [die Hälfte]

  Bausteine: Rohstoff oder Ware, über/unter, eine Zahl, und eine Tat: *verkaufen, verarbeiten, ins Lager, Arbeiter umsetzen, nachkaufen*.
- Die Verwalter (jeder mit Porträt):

| Verwalter | Kommt mit | Kann |
|---|---|---|
| **Marktfrau Berta** | Markt | Verkauft nach deinen Regeln |
| **Vogt Konrad** | Rathaus | Setzt Arbeiter um (z. B. „Wenn Getreide unter 50, 2 Arbeiter auf die Äcker“) |
| **Werkmeister Jost** | erste Werkstatt | Steuert die Werkstätten (was verarbeitet wird) |
| **Kämmerin Ida** | Handelskontor | Kauft im Shop nach (z. B. „Kaufe Holzfäller, solange sie weniger als 10 % der Taler kosten“) |
| **Hauptmann Ulf** | Schmiede | Stellt Ritter gegen Räuber und Drachen auf, tippt Räuber von selbst an |

- Jeder Verwalter hat am Anfang **2 Regelplätze**. Mehr gibt es durch Ausbau des Rathauses und durch Forschung (bis 6).

### Stufe 4: Handelswege und Fernhandel
- Mit dem **Hafen** und den **Handelsflotten** schickt man Schiffe und Karawanen los. Eine Handelsroute verkauft dauerhaft eine Ware zu einem besseren Preis, ganz ohne Markt.
- Jetzt plant man nur noch große Dinge: welches Gebiet gerodet wird, wohin die Burg kommt, wann man sich krönen lässt.

---

## 5. Der Baumeister-Laden (Shop)

Ein Holzfenster wie die anderen Fenster im Spiel, mit Reitern oben. Jeder Eintrag zeigt das bekannte Kartenbild, den Preis und was es bringt. Was noch nicht freigeschaltet ist, steht als dunkle Silhouette mit Schloss und dem Hinweis, was man dafür braucht. So sieht man immer, worauf man hinarbeitet.

**Kaufen und Stellen:** Nach dem Kauf hängt das Gebäude am Finger, passende Plätze leuchten auf (wie heute beim Bauen), Antippen stellt es hin. Man kann Gebäude später für 50 Taler umsetzen.

**Preise:** Jedes weitere Exemplar derselben Sache kostet **15 % mehr** als das vorige. Das ist in solchen Spielen üblich: Es wird immer teurer, aber nie unmöglich.

**Ausbaustufen:** Jedes gestellte Gebäude kann man durch Antippen ausbauen (Stufe 1 bis 10). Jede Stufe kostet etwa 1,6-mal so viel wie die vorige und verstärkt die Wirkung. Bei Stufe 5 und 10 ändert sich das Bild (z. B. bekommt das Sägewerk ein Wasserrad).

### Reiter „Land“
| Eintrag | Startpreis | Wirkung |
|---|---|---|
| Wald, Hügel, Weide, Acker, Gebirge | 10 bis 40 Taler | Neue Landschaft, braucht einen freien Platz an einer Siedlung |
| Goldfluss | 500 Taler | Gold, selten |
| Gebiet roden | wie im wachsenden Tal, aber in Talern und Holz | Neues 4 × 4 Gebiet mit Fund |

### Reiter „Orte“
| Eintrag | Wirkung |
|---|---|
| Straße | Verbindet, nötig für neue Siedlungen. Wagen fahren darauf (Waren kommen schneller zum Markt) |
| Siedlung | +5 Einwohner, 2 Landschaftsplätze, 2 Ausbauplätze |
| Stadt | aus einer Siedlung: +10 Einwohner, 4 Ausbauplätze, rote Gebäude erlaubt |
| Burg | aus einer Stadt (nach Forschung): +20 Einwohner, 6 Plätze, violette Gebäude erlaubt |

### Reiter „Gebäude“ (alle aus dem Kartenspiel)
Die Farben bleiben wie bei den Karten: grün an Siedlung oder Stadt, rot nur an Städten, violett nur an Burgen.

**Grüne Gebäude**
| Gebäude | Rolle im Fürstenhof |
|---|---|
| Sägewerk, Ziegel-Brennerei, Woll-Manufaktur, Getreidemühle, Eisengießerei | **Verdoppler** für die Landschaften daneben (wie im Kartenspiel). Ab Stufe 3 auch **Werkstatt**: verarbeitet den Rohstoff zu einer Ware (Bretter, Ziegel, Tuch, Mehl, Eisen) |
| Befestigtes Lager | +200 Lagerplatz für alle Rohstoffe daneben. Räuber können daraus nichts stehlen |
| Handelsflotte (je Rohstoff) | Dieser Rohstoff wird **automatisch** verkauft, sobald das Lager voll ist, zu einem besseren Preis. Später nötig für Handelsrouten |
| Kloster | Bringt **Wissen** (Forschung) |
| Schmiede | Rüstet Ritter aus: jeder Ritter zählt doppelt. Ab Stufe 3 macht sie aus Eisen **Werkzeug** (alle Arbeiter schneller) |
| Ritter (Till bis Brandolf) | Kauft man als Personen. Sie schützen vor Räubern und dem Drachen |

**Rote Gebäude (nur an Städten)**
| Gebäude | Rolle im Fürstenhof |
|---|---|
| Markt | Eigener Marktplatz: Verkauf ohne Tippen, bringt Marktfrau Berta |
| Handelskontor | Bessere Preise (+25 %), bringt Kämmerin Ida |
| Händlerzunft | Noch bessere Preise (+50 %), schaltet **Aufträge** von Händlern frei |
| Hafen | Schaltet **Handelsrouten** frei |
| Münzgießerei | Prägt Gold zu Talern (1 Gold = 50 Taler, mit Ausbau mehr) |
| Rathaus | Bringt Vogt Konrad, mehr Regelplätze, Offline-Ertrag 75 % statt 50 % |
| Bibliothek | Viel Wissen |
| Badhaus | Schützt Landschaften an dieser Stadt vor der Seuche, Einwohner arbeiten 10 % schneller |
| Wasserversorgung | Schützt das ganze Tal vor der Seuche, löscht Drachenfeuer |
| Kirche | Einwohner sind zufrieden: +1 Einwohner pro Siedlung im Umkreis |
| Königsstatue | **Ruhm** jede Minute (wichtig für die Krönung) |

**Violette Gebäude (an Burgen, nach Forschung)**
| Gebäude | Rolle im Fürstenhof |
|---|---|
| Bergfried | Ruhm, und der Drache greift seltener an |
| Thronsaal | +1 Verwalter-Platz |
| Burggraben | Räuber kommen nie an diese Burg heran |
| Turnierplatz | Einmal pro Stunde ein **Turnier**: deine Ritter gewinnen Taler und Ruhm |
| Burgküche | Brot doppelt so nahrhaft, Äcker daneben ernten auch im Winter |

### Reiter „Leute“
Ritter, Verwalter und mehr Regelplätze. Verwalter kauft man einmal, danach sind sie da.

### Reiter „Wanderhändler“ (wechselt)
Alle 30 Minuten (echte Zeit) kommt ein Händler mit 3 besonderen Angeboten, z. B. „Ein Goldfluss zum halben Preis“ oder „500 Ziegel gegen 20 Gold“. Das ist der Grund, ab und zu reinzuschauen.

---

## 6. Wo man baut: das Raster zählt

- Die Welt ist die bekannte Lichtung (12 × 12), mit Roden kommen die Ringe dazu wie im wachsenden Tal (bis 36 × 36).
- Regeln wie in „Experimentell“: Straßen an Straßen, Siedlungen an Straßen, Landschaften und Gebäude an Siedlungen und Städten.
- **Nachbarschaft lohnt sich:**
  - Verdoppler wirken auf alle Landschaften ihres Rohstoffs direkt daneben (8 Felder).
  - Werkstätten arbeiten 25 % schneller, wenn eine Straße daneben liegt.
  - Ein Lager schützt nur, was daneben liegt.
  - Die Kirche wirkt auf Siedlungen im Umkreis von 2 Feldern.
- Beim Antippen eines leuchtenden Platzes zeigt eine kleine Vorschau, was das Gebäude dort bringen würde („+40 Holz pro Minute“). So muss niemand rechnen.

---

## 7. Forschung

Kloster und Bibliothek sammeln Wissen. Im Fenster **„Gelehrtenstube“** liegt ein kleiner Baum mit 4 Ästen. Jede Forschung dauert etwas echte Zeit (1 bis 30 Minuten) und kostet Wissen.

| Ast | Beispiele |
|---|---|
| **Handwerk** | Werkstätten freischalten, zweite Verarbeitungsstufe (Mehl → Brot, Eisen → Werkzeug), Werkstatt-Ausbau bis 10 |
| **Verwaltung** | Mehr Regelplätze, neue Regelbausteine („wenn Drache kommt“, „im Winter“), Offline-Zeit länger |
| **Handel** | Handelsrouten, bessere Preise, Wanderhändler kommt öfter |
| **Burgbau** | Burgen, violette Gebäude, stärkere Ritter |

---

## 8. Ereignisse

Ereignisse machen das Tal lebendig und geben etwas zu tun, auch wenn schon alles läuft.

| Ereignis | Was passiert | Wie man reagiert |
|---|---|---|
| **Räuber** | Kleine Gestalten schleichen zu einem Lager | Antippen: sie lassen Beute fallen. Sonst stehlen sie etwas (Lager und Ritter schützen). Hauptmann Ulf tippt automatisch |
| **Wanderhändler** | Steht am Weg mit Angeboten | Kaufen oder nicht |
| **Goldener Hirsch** | Läuft selten über das Bild | Antippen: 60 Sekunden alles doppelt |
| **Seuche** | Landschaften an einer Stadt ernten 5 Minuten nichts | Badhaus, Wasserversorgung |
| **Glutwurm, der Drache** | Kommt alle 60 Minuten, die Leiste oben zeigt, wann | Ritterstärke gegen Drachenstärke. Gewonnen: Schuppen (seltene Ware) und Ruhm. Verloren: eine Landschaft brennt 10 Minuten |
| **Jahreszeiten** | Ein Jahr = 1 Stunde echte Zeit, jede Jahreszeit 15 Minuten | Frühling Weiden, Sommer Gold, Herbst Äcker, Winter Wälder doppelt, Äcker ruhen. Das Tal färbt sich wie heute schon mit |
| **Königsbote** | Bringt einen Auftrag („Liefere 300 Ziegel“) | Belohnung: Ruhm, Kronjuwelen-Splitter oder seltene Gebäude |

---

## 9. Offline: das Tal arbeitet, während du schläfst

- Das iPad lässt Web-Apps im Hintergrund nicht rechnen. Deshalb merkt sich das Spiel beim Schließen die Uhrzeit und rechnet beim Öffnen nach.
- Offline gibt es **50 %** des normalen Ertrags (mit Rathaus 75 %, mit Forschung bis 100 %), höchstens **8 Stunden** (mit Forschung bis 24).
- **Verwalter arbeiten offline weiter.** Wer gute Regeln gebaut hat, kommt zu einem vollen Lager und verkauften Waren zurück, wer keine hat, zu vollen Lagern und verschenktem Ertrag. So lohnt sich das Automatisieren richtig.
- Der Herold zeigt beim Öffnen ein Pergament: „Du warst 6 Stunden fort. Geerntet: 12 Tsd Holz ... Verkauft: ... Räuber vertrieben: 4. Der Drache kam zweimal und wurde abgewehrt.“

---

## 10. Krönung (Neustart mit Belohnung)

- Ab **1.000 Ruhm** kann man sich zum **Herzog krönen** lassen. Das Tal versinkt in Wolken (die Wolken vom Spielerwechsel) und beginnt neu als kleine Lichtung.
- Man bekommt **Kronjuwelen** = Wurzel aus (Ruhm geteilt durch 100), abgerundet. Beim ersten Mal also 3, bei 10.000 Ruhm 10.
- Jedes Kronjuwel gibt dauerhaft **+10 % auf alle Erträge**.
- Dazu die **Schatzkammer**, ein eigener Laden nur für Kronjuwelen:
  - Start mit Markt und 3 Arbeitern
  - Verwalter behalten ihre Regeln über die Krönung hinaus (sehr wichtig für die Automatik)
  - Forschung bleibt zur Hälfte erhalten
  - Ein zusätzlicher Wanderhändler-Platz
  - Neue Landschaften für das Tal (Küste mit Fischern, Weinberg)
- Mit jeder Krönung steigt der Titel: Herzog, Großherzog, König, Kaiser. Ab „König“ kommen neue Gebäude dazu, die es nur hier gibt (z. B. Königspalast, Kathedrale).
- Ziel (*Entscheidung des Nutzers*): erste Krönung nach etwa **5 Stunden** Spielzeit (über ein paar Tage verteilt), danach jede ein Stück schneller.

---

## 11. Der Weg durchs Spiel (grober Zeitplan)

| Zeit | Was passiert |
|---|---|
| 0 bis 5 Minuten | Tippen auf Wald und Acker, am Marktstand verkaufen, erste Landschaften kaufen |
| 5 bis 15 Minuten | Erste Siedlung, Einwohner als Arbeiter, erstes Sägewerk richtig platzieren |
| 15 bis 45 Minuten | Kloster, erste Forschung, Stadt, Markt mit Marktfrau Berta (erste Regel) |
| 45 Minuten bis 2 Stunden | Werkstätten und Waren, Rathaus, Vogt Konrad, erste Ritter gegen den Drachen |
| 2 bis 5 Stunden | Hafen und Handelsrouten, Roden der äußeren Ringe, Königsstatue, erste Krönung nach etwa 5 Stunden |
| danach | Burgen, violette Gebäude, höhere Titel, Schatzkammer |

---

## 12. Bedienung auf dem iPad

- **Oben:** Rohstoffleiste wie im Kartenspiel, daneben Taler und Ruhm. Antippen zeigt Ertrag pro Minute und Lagerplatz.
- **Unten:** statt der Handkarten eine Holzleiste mit vier großen Knöpfen: **Laden**, **Verwalter**, **Gelehrtenstube**, **Herold** (Aufträge und Meldungen).
- **Welt:** verschieben mit einem Finger, zoomen mit zwei (wie im wachsenden Tal).
- **Gebäude antippen:** kleines Fenster mit Stufe, Wirkung, „Ausbauen“, „Umsetzen“.
- **Langes Drücken** auf „Kaufen“ kauft gleich 10 (oder so viele, wie das Geld reicht).
- Große Zahlen kurz und deutsch: 999, 1,2 Tsd, 45 Tsd, 3,4 Mio, 12 Mrd, 1,5 Bio.

---

## 13. Grafik (eigene Pixel-Art)

Neu zu zeichnen, im bekannten Stil (von oben, dunkler Umriss, warme Farben):
- **Einwohner:** 6 Berufe (Holzfäller, Lehmstecher, Hirtin, Bauer, Bergmann, Goldwäscherin) mit kleinem Laufbild, die zwischen Feld und Ort hin und her gehen.
- **Wagen und Karren** auf den Straßen, **Schiffe** am Hafen.
- **Werkstatt-Stufen:** jedes Verdoppler-Gebäude in 3 Bildern (Stufe 1, 5, 10).
- **Waren-Symbole:** Bretter, Ziegel, Tuch, Mehl, Brot, Eisen, Werkzeug, Drachenschuppe.
- **Verwalter-Porträts:** Berta, Konrad, Jost, Ida, Ulf.
- **Marktstand** am Anfang, Laden-Fenster mit Regalen.
- **Ereignisse:** Räuber zum Antippen, goldener Hirsch, Wanderhändler mit Karren, Königsbote zu Pferd.
- **Krönung:** Krone schwebt herab, Fanfare, Wolken.
- Alles andere (Landschaften, Gebäude, Orte, Drache, Jahreszeiten, Wolken) gibt es schon.

---

## 14. Technik

- **Eigene Regeldatei** `src/logic/hof.js`, ohne Grafik und ohne DOM (wie `game.js`). Sie bekommt den Spielstand und die vergangene Zeit und rechnet: Ertrag, Essen, Verkauf, Verwalter-Regeln, Ereignisse.
- **Feste Schritte:** Das Spiel rechnet in Schritten von 1 Sekunde. Offline wird in größeren Schritten (10 Sekunden) nachgerechnet, damit 8 Stunden schnell gehen.
- **Daten** in `src/data/hof.js`: Shop-Einträge, Preise, Forschung, Verwalter, Ereignisse. Die Gebäude übernehmen Namen, Farben und Bilder aus `cards.js`, bekommen aber eigene Werte für diesen Modus.
- **Bildschirm:** neuer Teil in `app.js`, nutzt `world.js` (Welt zeichnen), die Holz-Oberfläche und die Fenster weiter.
- **Spielstand:** neuer Platz `hof` in `settings.js`, dazu ein eigener Speicher für Kronjuwelen und Schatzkammer (`kronental.hof.krone`), damit der bei einer Krönung bleibt. Gespeichert wird alle 10 Sekunden und beim Schließen.
- **Simulation** `tools/hofsim.mjs`: Ein Computer-Spieler kauft immer das, was sich am schnellsten lohnt, stellt einfache Regeln ein und spielt 20 Stunden durch. Geprüft wird: Nichts bleibt hängen, die erste Krönung kommt nach etwa 5 Stunden, keine Zahl explodiert. Kommt in `npm run check` dazu.
- **Erfolge:** neue Medaillen für den Fürstenhof (erste Krönung, 1 Mio Taler, 5 Verwalter, Drache 10-mal abgewehrt ...).

---

## 15. Bauschritte

Jeder Schritt ist für sich spielbar, damit du früh ausprobieren und mitreden kannst.

1. **Der Kern:** Lichtung, Wald und Acker antippen, Marktstand, Taler, Shop mit Landschaften. Speichern.
2. **Orte und Einwohner:** Straßen, Siedlungen, Arbeiter auf Landschaften ziehen, Essen.
3. **Grüne Gebäude:** Verdoppler mit Nachbarschaft, Lager, Handelsflotten, Ausbaustufen.
4. **Offline-Ertrag** mit Herold-Pergament.
5. **Städte und rote Gebäude**, Markt mit Marktfrau Berta und dem Regel-Fenster.
6. **Forschung** (Kloster, Bibliothek, Gelehrtenstube).
7. **Werkstätten und Waren**, Werkmeister Jost, Vogt Konrad.
8. **Ereignisse:** Räuber, Hirsch, Wanderhändler, Seuche, Jahreszeiten, Drache mit Rittern und Hauptmann Ulf.
9. **Hafen und Handelsrouten**, Kämmerin Ida.
10. **Krönung und Schatzkammer.**
11. **Burgen und violette Gebäude**, höhere Titel.
12. **Feinschliff:** Laufende Einwohner, Wagen, Schiffe, Klänge, Medaillen, Lernhilfe für die ersten Minuten.

---

## 16. Risiken

- **Zahlen stimmen nicht:** Solche Spiele sind nur gut, wenn es weder zu schnell noch zu langsam geht. Darum die eigene Simulation ab Schritt 1.
- **Regel-Fenster zu kompliziert:** Die Verwalter-Regeln müssen mit dem Finger in ein paar Sekunden gehen. Zuerst nur „verkaufe über X“, weitere Bausteine erst, wenn das gut klappt.
- **Zu viel auf dem Bildschirm:** Bei 200 Einwohnern laufen nicht 200 Figuren herum, sondern höchstens 30, der Rest wird angedeutet.
- **Speichern:** Wenn die App abstürzt, darf höchstens ein paar Sekunden Fortschritt fehlen (alle 10 Sekunden speichern).

---

## 17. Offene Fragen an den Nutzer

Alle beantwortet (siehe ganz oben).

---

## Anhang: frühere Ideen

Vorher gab es drei Entwürfe zur Auswahl. Der Nutzer hat sich für einen eigenen Modus entschieden. Was davon übernommen ist:
- **Das lebendige Tal** (Allein im Tal in echter Zeit): Offline-Ertrag, Verwalter, Königsaufträge sind übernommen.
- **Die Ahnenreihe** (Partien als Generationen mit Stammbaum): nicht übernommen. Die Ahnengalerie mit Porträts wäre aber später eine schöne Idee für die Titel nach jeder Krönung.
- **Der Fürstenhof** (Klickspiel mit Arbeitern und Krönung): ist die Grundlage für dieses Konzept, ergänzt um Shop, Gebäude aus dem Kartenspiel, Nachbarschaft, Verwalter-Regeln und Werkstätten.
