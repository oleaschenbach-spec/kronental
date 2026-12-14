# Kronental – Konzepte für einen Incremental-Modus

Stand: Dezember 2026. **Noch nichts davon ist gebaut.** Hier stehen drei Ideen zur Auswahl, jede so weit ausgearbeitet, dass man danach direkt anfangen kann. Alle Zahlen sind erste Vorschläge und werden mit der Simulation (`npm run sim`) eingestellt, so wie bei allen anderen Regeln auch.

**Was „Incremental“ heißt:** Spiele, in denen man immer weiter wächst und Zahlen hochtreibt. Typisch sind drei Dinge:
1. **Etwas wächst von selbst** (auch wenn man nicht spielt).
2. **Man schaltet Neues frei**, das das Wachsen schneller macht.
3. **Neustart mit Belohnung** (man nennt das „Prestige“): Man gibt seinen Fortschritt auf und bekommt dafür etwas Dauerhaftes, mit dem der nächste Durchgang schneller geht.

Die drei Konzepte unten setzen diese drei Dinge unterschiedlich stark um.

---

## Überblick

| | 1. Das lebendige Tal | 2. Die Ahnenreihe | 3. Der Fürstenhof |
|---|---|---|---|
| **Kurz gesagt** | Allein im Tal, aber die Zeit läuft echt weiter | Viele kurze Partien, jede macht dein Haus stärker | Echtes Aufbau-Klickspiel mit riesigen Zahlen |
| **Handkarten** | bleiben wie heute | bleiben wie heute | werden zu „Erlassen“ (Verbesserungen) |
| **Wächst von selbst** | ja, auch offline | nein | ja, auch offline |
| **Freischalten** | Verwalter, Kornkammer, Königsaufträge | Stammbaum mit 4 Ästen, Erbstücke | Arbeiter, Stufen, Erlasse, Meilensteine |
| **Neustart mit Belohnung** | „Neues Zeitalter“ (freiwillig) | jede Partie ist eine Generation | „Krönung“ mit Kronjuwelen |
| **Spielzeit am Stück** | 2 bis 10 Minuten, oft am Tag | 20 bis 40 Minuten pro Generation | 1 bis 5 Minuten, sehr oft am Tag |
| **Nähe zum Kartenspiel** | hoch | sehr hoch | gering |
| **Neue Grafik** | wenig (Kornkammer, Verwalter, Bote) | mittel (Ahnengalerie, Porträts, Erbstücke) | viel (Arbeiter, Stufen, Zahlenanzeigen) |
| **Aufwand** | mittel | klein bis mittel | groß |

---

## Konzept 1: „Das lebendige Tal“

### Die Idee in einem Satz
Dein Tal aus „Allein im Tal“ lebt weiter, auch wenn das iPad weggelegt ist: Die Tage vergehen in echter Zeit, die Landschaften ernten, und wenn du zurückkommst, erzählt dir der Herold, was passiert ist.

### Wie sich eine Sitzung anfühlt
1. Du öffnest die App morgens. Der Herold rollt ein Pergament aus: **„Während du fort warst, vergingen 96 Tage.“** Darunter: geerntete Rohstoffe, was in der Kornkammer liegt, ob Räuber oder der Drache da waren, welche Verwalter was gebaut haben.
2. Du spielst ein paar Karten aus, baust eine Stadt, rodest ein neues Gebiet.
3. Ein **Bote des Königs** bringt einen neuen Auftrag: „Liefere 12 Getreide bis zum Winter.“
4. Du legst das iPad weg. Abends geht es weiter.

### Was neu ist

**Echte Zeit**
- Ein Tag dauert im Spiel **1 Minute**, solange die App offen ist. Man kann in den Einstellungen auch „gemütlich“ (2 Minuten) oder „schnell“ (30 Sekunden) wählen.
- Solange die App zu ist, laufen die Tage auch weiter, aber **höchstens 12 Stunden** werden nachgeholt (sonst wird man nach einem Urlaub erschlagen). Die Grenze kann man ausbauen (siehe Kornkammer).
- Man kann jederzeit auch selbst „Tag beenden“ tippen, wenn man nicht warten will. Dann geht es sofort weiter, wie heute.

**Kornkammer (neues Gebäude, steht am Anfang schon)**
- Heute geht Ertrag verloren, wenn eine Landschaft voll ist (3 Rohstoffe). Im lebendigen Tal wandert der Überschuss in die **Kornkammer**.
- Stufe 1 fasst 10 Rohstoffe. Jede Stufe mehr fasst mehr (10, 20, 35, 55, 80) und erlaubt 2 Stunden mehr Offline-Zeit.
- Aus der Kornkammer holt man Rohstoffe mit einem Tipp in den Vorrat.

**Verwalter (die Automatik)**
Verwalter sind Personen, die man mit Ruhm freischaltet und dann anstellt. Jeder macht eine Sache von selbst, auch offline. Man kann sie jederzeit an- und ausschalten.

| Verwalter | Freischalten ab | Was er macht |
|---|---|---|
| Vogt Konrad | 10 Ruhm | Baut eine Straße, sobald genug Holz und Lehm übrig sind und ein Platz frei ist |
| Kämmerin Ida | 15 Ruhm | Tauscht Überschuss mit der Bank, wenn ein Rohstoff über 8 liegt |
| Hauptmann Ulf | 20 Ruhm | Stellt sich dem Drachen und den Räubern, verdoppelt die Ritterstärke bei der Abwehr |
| Baumeisterin Elsbeth | 30 Ruhm | Baut aus Siedlungen Städte, wenn genug da ist |
| Förster Jost | 40 Ruhm | Rodet das nächste Gebiet, wenn genug da ist |

Wichtig: **Karten spielt nie ein Verwalter.** Die Karten bleiben deine Entscheidung, sonst gibt es nichts mehr zu tun.

**Königsaufträge**
- Alle 4 Stunden (echte Zeit) kommt ein Bote mit einem Auftrag. Es liegen höchstens 3 offen.
- Beispiele: „Liefere 10 Holz“, „Baue 2 Ausbauten“, „Wehre den Drachen ab“, „Habe 3 volle Äcker“.
- Belohnung: Ruhm, eine Karte aus dem Stapel nach Wahl oder ein **Siegel**. Siegel sind die besondere Währung für die Kornkammer und für seltene Dinge.

**Neues Zeitalter (Neustart mit Belohnung, freiwillig)**
- Ab 100 Ruhm kann man ein **neues Zeitalter** beginnen. Das Tal fängt klein an, aber man behält Verwalter, Kornkammerstufe und bekommt **Ahnensterne** (1 pro 25 Ruhm).
- Jeder Ahnenstern bringt dauerhaft +5 % Ertrag (wird in der Ernte als „ab und zu 1 mehr“ umgesetzt, weil es keine halben Rohstoffe gibt).
- Das ist die Brücke zu Konzept 2: Man kann die Ahnensterne später auch in einen Stammbaum stecken.

### Ereignisse in Abwesenheit
Alle Ereignisse (Räuber, Seuche, Drache, Jahreszeiten) passieren auch offline, damit Vorsorge zählt. Damit es nicht frustriert:
- In der Abwesenheit verliert man **höchstens die Hälfte** von dem, was man in der Zeit geerntet hat.
- Der Herold zeigt am Anfang eine Liste mit kleinen Bildern (Räuber, Drache, Seuche), nicht 100 einzelne Meldungen.

### Grafik
- Kornkammer als großes Fachwerk-Gebäude mit Säcken davor, je Stufe größer.
- Die 5 Verwalter als Porträts (wie die Computer-Gegner) und klein in der Welt, wo sie gerade arbeiten.
- Bote zu Pferd mit Schriftrolle, reitet über den Weg ins Dorf.
- Uhr oben zeigt einen kleinen Balken, wie weit der Tag ist.

### Technik
- Das iPad lässt Web-Apps im Hintergrund **nicht** rechnen. Deshalb merkt sich das Spiel beim Schließen die Uhrzeit (`g.lastSeen`). Beim Öffnen rechnet es die verpassten Tage nacheinander durch, mit den normalen Regeln aus `game.js`, nur ohne Anzeige. 12 Stunden sind 720 Tage, das geht in Bruchteilen einer Sekunde.
- Neuer Baustein in `g.opts` (`live: true`), läuft nur zusammen mit „Allein im Tal“.
- Verwalter kommen als einfache Regeln in `bot.js` dazu (der Computer kann ja schon bauen, die Verwalter sind „halbe Bots“).
- Neuer Spielstand `live`.
- Simulation: 30 Tage Abwesenheit am Stück durchrechnen und prüfen, dass nichts kaputtgeht und man nicht zu reich oder zu arm wird.

### Bauschritte
1. Echte Zeit und „Tag beenden“ (ohne Offline)
2. Offline-Nachrechnen mit Herold-Zusammenfassung
3. Kornkammer
4. Verwalter (einer nach dem anderen)
5. Königsaufträge und Siegel
6. Neues Zeitalter mit Ahnensternen

### Risiken
- Wenn alles von selbst läuft, gibt es zu wenig zu entscheiden. Darum: Karten nie automatisch, Verwalter nur für langweilige Dinge.
- Das iPad muss die richtige Uhrzeit haben. Wer die Uhr vorstellt, kann schummeln. (Allein spielt das keine große Rolle.)

---

## Konzept 2: „Die Ahnenreihe“

### Die Idee in einem Satz
Jede Partie ist eine **Generation** deines Fürstenhauses: Du spielst allein auf ein Ziel hin, bekommst danach **Kronen** und machst damit dein Haus für alle kommenden Generationen stärker.

### Wie sich eine Generation anfühlt
1. **Vor dem Start:** Die Ahnengalerie zeigt deinen Stammbaum. Du wählst das **Erbe** der neuen Generation (z. B. „Bauherrin Mechthild, 3. Generation“) und einen von **3 Königsaufträgen**.
2. **Die Partie:** Allein im Tal mit Karten wie immer. Das Ziel steht oben: „15 Siegpunkte vor dem 3. Winter“. Je nach Stammbaum startest du mit Vorteilen.
3. **Das Ende:** Ziel erreicht oder Zeit um. Ein Siegesbild mit Rückblick und der Rechnung: wie viele Kronen du bekommst.
4. **Danach:** Kronen im Stammbaum ausgeben, ein neues Porträt hängt in der Galerie, die nächste Generation beginnt.

### Kronen (die dauerhafte Währung)
Am Ende jeder Generation:
- **1 Krone pro Siegpunkt**
- **+3 Kronen**, wenn der Königsauftrag geschafft ist
- **+1 Krone pro Jahreszeit**, die du früher fertig bist als die Frist
- **+2 Kronen** für jeden Titel, den du in der Partie zum ersten Mal überhaupt holst
- Auch wer das Ziel nicht schafft, bekommt die Kronen für seine Siegpunkte. Kein Durchgang ist umsonst.

### Der Stammbaum (4 Äste mit je 5 Stufen)
Kosten je Stufe: 3, 6, 10, 15, 25 Kronen. Eine Stufe braucht die vorige im selben Ast.

| Stufe | Ast Bauherr | Ast Händler | Ast Ritter | Ast Gelehrter |
|---|---|---|---|---|
| 1 | Start mit 1 Straße mehr | Bank 3:1 statt 4:1 für einen Rohstoff deiner Wahl | Start mit Knappe Till | 1 Kartentausch mehr pro Zug |
| 2 | Siedlung kostet 1 Wolle weniger | Start mit einer Handelsflotte nach Wahl | Räuber kommt erst ab 9 Rohstoffen | Stapel durchsuchen kostet 1 weniger |
| 3 | Start mit einer Stadt statt einer Siedlung | Markt kostet nichts außer 1 Wolle | Drache startet 1 schwächer | 1 Handkarte mehr |
| 4 | Roden kostet 1 Holz weniger | Jede Handelsflotte zählt 1 Handelspunkt mehr | Schmiede schon gebaut | Neue Karte im Stapel: „Hofgelehrter“ (sieh die nächsten 3 Ereignisse) |
| 5 | 2 Burgen mehr im Vorrat | Händlerkarawane: jeden Frühling 2 Rohstoffe nach Wahl | Neue Karte: „Königsgarde“ (Stärke 4, kann nie zurückgenommen werden) | Alle gelben Karten einmal zusätzlich im Stapel |

So hat jeder Ast ein eigenes Spielgefühl, und man probiert in verschiedenen Generationen verschiedene Wege aus.

### Erbstücke (seltene Fundsachen)
- Mit etwas Glück findet man beim Roden statt eines normalen Funds ein **Erbstück**. Es bleibt für immer und kommt in eine Vitrine in der Ahnengalerie.
- Pro Generation darf man **2 Erbstücke** mitnehmen. Das ist eine kleine Entscheidung vor jedem Start.
- Beispiele (12 Stück insgesamt):
  - *Großmutters Spinnrad:* alle Weiden starten voll
  - *Rostiges Hufeisen:* der erste Räuber jeder Generation geht leer aus
  - *Goldener Kelch:* jedes Erntefest bringt 1 Gold mehr
  - *Alte Landkarte:* das erste gerodete Gebiet hat immer einen Schatz
  - *Drachenzahn:* jede abgewehrte Drachenattacke bringt 1 Ruhm
  - *Siegelring:* Königsaufträge bringen 1 Krone mehr

### Ränge und steigende Schwierigkeit
Damit es nicht zu leicht wird, wenn der Stammbaum wächst, steigt dein Haus im Rang. Jeder Rang macht die Ziele härter und die Belohnungen größer.

| Rang | ab Generation | Ziel | Frist | Drache | Kronen |
|---|---|---|---|---|---|
| Freiherr | 1 | 12 Siegpunkte | 3 Jahre | aus | ×1 |
| Graf | 4 | 15 Siegpunkte | 3 Jahre | gemütlich | ×1,5 |
| Fürst | 8 | 18 Siegpunkte | 2½ Jahre | gemütlich | ×2 |
| Herzog | 13 | 20 Siegpunkte | 2½ Jahre | gefährlich | ×2,5 |
| König | 20 | 22 Siegpunkte | 2 Jahre | gefährlich | ×3 |

Man steigt erst auf, wenn man im aktuellen Rang 2-mal das Ziel geschafft hat. Man kann jederzeit freiwillig in einem niedrigeren Rang spielen.

### Die Ahnengalerie (das Schaustück)
- Ein eigener Bildschirm: eine Halle mit Holzvertäfelung, an der Wand hängen die Porträts aller bisherigen Generationen in goldenen Rahmen.
- Die Porträts werden aus Pixel-Teilen zusammengesetzt (Gesicht, Haare, Bart, Kopfbedeckung, Kleidung in der Farbe des Hauses), so sieht jede Generation anders aus. Der Name kommt aus einer Liste mittelalterlicher Namen, mit einem Beinamen nach ihrer Partie: „Mechthild die Bauherrin“, „Ulrich der Drachentöter“, „Agnes die Reiche“.
- Unter jedem Porträt ein Täfelchen: Rang, Siegpunkte, Tage, Königsauftrag.
- Rechts die Vitrine mit den Erbstücken, in der Mitte der Stammbaum als echter Baum, an dem die gekauften Stufen golden leuchten.

### Technik
- Eine Generation ist eine ganz normale Partie „Allein im Tal“ mit anderen Startwerten. Die Vorteile kommen als Liste in `g.opts.perks`, und `game.js` liest sie an den passenden Stellen (Startaufbau, Kosten, Räubergrenze, Drache).
- Der dauerhafte Fortschritt (Kronen, Stammbaum, Erbstücke, Galerie) liegt getrennt vom Spielstand in `kronental.ahnen` (wie heute die Erfolge in `kronental.records`).
- Neuer Spielstand `ahnen` für die laufende Generation.
- Simulation: Der Computer spielt 30 Generationen hintereinander, kauft im Stammbaum und prüft, dass jeder Rang schaffbar ist, aber nicht zu schnell (Ziel: König nach etwa 20 bis 25 Generationen).

### Bauschritte
1. Generation mit Ziel und Frist, Kronen am Ende
2. Stammbaum (erst ein Ast zum Testen, dann alle 4)
3. Ränge
4. Ahnengalerie mit Porträts
5. Erbstücke
6. Neue Karten aus dem Stammbaum (Hofgelehrter, Königsgarde)

### Risiken
- Fühlt sich weniger nach „Zahlen gehen hoch“ an, eher wie ein Spiel mit Fortschritt über viele Runden.
- Eine Generation dauert 20 bis 40 Minuten. Wer nur kurz spielen will, kommt nicht weit. Lösung: Man kann jederzeit unterbrechen (Spielstand bleibt).

---

## Konzept 3: „Der Fürstenhof“

### Die Idee in einem Satz
Ein eigener Modus ganz ohne Gegner und Züge: Du tippst am Anfang selbst auf deine Felder, stellst dann Arbeiter ein, die das für dich tun, baust alles immer weiter aus und lässt dich irgendwann zum Herzog krönen, um mit Kronjuwelen noch schneller von vorne zu beginnen.

### Wie sich die ersten 10 Minuten anfühlen
1. Du hast 1 Wald. Jeder Tipp darauf gibt 1 Holz (mit einem kleinen Holzscheit, der hochfliegt).
2. Bei 10 Holz stellst du den ersten **Holzfäller** ein. Er erntet jetzt alle 2 Sekunden von selbst.
3. Bei 50 Holz kaufst du einen **Acker**. Jetzt gibt es Getreide, und damit Hirten und Bauern.
4. Nach ein paar Minuten laufen 15 kleine Pixel-Leute durchs Dorf, und auf der Holzleiste steht „1,2 Tsd“.

### Die Bausteine

**Landschaften und Arbeiter**
- Jede Landschaftsart (Wald, Hügel, Weide, Acker, Gebirge, Goldfluss) hat eine eigene Reihe.
- Pro Landschaft kauft man Arbeiter: Holzfäller, Lehmstecher, Hirtin, Bauer, Bergmann, Goldwäscherin.
- Jeder Arbeiter kostet **15 % mehr** als der vorige (das ist die übliche Rechnung in solchen Spielen, damit es immer teurer, aber nie unmöglich wird).
- **Meilensteine:** Bei 10, 25, 50, 100, 200 Arbeitern einer Art verdoppelt sich ihr Ertrag. Dabei wechselt auch das Bild (z. B. aus der Holzfällerhütte wird ein Sägewerk am Fluss).

**Rohstoffketten**
Damit nicht alles gleich ist, braucht jede neue Stufe andere Rohstoffe:
- Holz und Lehm → **Straßen und Siedlungen** (mehr Platz für Landschaften)
- Getreide und Wolle → **Bevölkerung** (mehr Arbeiter möglich)
- Erz → **Werkzeug** (Arbeiter werden schneller)
- Gold → **Erlasse** (siehe unten)

**Erlasse (die Karten kommen zurück)**
- Oben liegen wie die Auslage im Kartenspiel immer **3 Erlasse** zur Wahl, die man mit Gold kauft.
- Erlasse sind dauerhafte Verbesserungen und tragen die bekannten Kartennamen:
  - *Sägewerk:* Holzfäller ×2
  - *Getreidemühle:* Bauern ×2
  - *Markt:* Bank tauscht 3:1 statt 4:1
  - *Kloster:* 1 Erlass mehr zur Wahl
  - *Schmiede:* Ritter ×2 (wichtig gegen den Drachen)
  - *Händlerzunft:* jeder Handel bringt 10 % mehr
- So fühlt es sich trotzdem nach Kronental an, und die Kartenbilder lassen sich wiederverwenden.

**Ereignisse zum Antippen**
- **Räuber** schleichen ab und zu durchs Dorf. Tippt man sie an, lassen sie ihre Beute fallen (Bonus). Tippt man sie nicht, klauen sie ein bisschen.
- **Wanderhändler** steht 60 Sekunden am Weg mit einem Angebot (z. B. „1.000 Holz gegen 50 Gold“).
- **Goldener Hirsch** läuft selten über den Bildschirm. Antippen = 30 Sekunden alles doppelt.
- **Glutwurm, der Drache** kommt jede Stunde. Gegen ihn zählt die Ritterstärke (Ritter kauft man mit Erz und Getreide). Abgewehrt: großer Bonus. Verloren: eine Landschaft brennt für 10 Minuten.

**Offline-Ertrag**
- Wie in Konzept 1: Beim Öffnen wird nachgerechnet, höchstens 8 Stunden, und offline gibt es nur die Hälfte (das ist üblich, damit sich aktives Spielen lohnt). Der Herold sagt, was zusammengekommen ist.

**Krönung (Neustart mit Belohnung)**
- Ab 1 Million gesammelten Rohstoffen kann man sich **krönen lassen**. Alles fängt von vorne an, außer den **Kronjuwelen**.
- Kronjuwelen = Wurzel aus (gesammelte Rohstoffe geteilt durch 1 Million), abgerundet. So bringt das erste Mal 1 Juwel, bei 100 Millionen 10 Juwelen.
- Jedes Juwel gibt dauerhaft **+10 % auf alles**.
- Dazu ein **Juwelenladen** mit besonderen Dingen: „Start mit 5 Holzfällern“, „Räuber kommen nie“, „Drache nur alle 2 Stunden“, „Offline 12 statt 8 Stunden“.
- Ziel: die erste Krönung nach etwa 1 bis 2 Stunden Spielzeit, danach jede schneller.

**Große Zahlen**
Angezeigt wird kurz und deutsch: 999, 1,2 Tsd, 45 Tsd, 3,4 Mio, 12 Mrd, 1,5 Bio. Darüber Buchstaben (aa, ab, ac ...), falls man es so weit schafft.

### Wie es aussieht
- Die Welt bleibt das bekannte Kronental von oben, aber sie **füllt sich sichtbar**: Arbeiter laufen zwischen Feld und Dorf, Wagen fahren über die Straßen, aus Schornsteinen kommt Rauch, je mehr los ist.
- Jede Landschaft zeigt ihre Stufe (kleiner Wald, dichter Wald, Wald mit Sägewerk und Holzstapeln).
- Unten statt der Handkarten eine Holzleiste mit den Arbeitern (Porträt, Anzahl, Preis, Knopf „Einstellen“). Langes Drücken kauft gleich 10.
- Bei jeder Krönung eine kleine Zeremonie: Fanfare, Krone schwebt herab, das Tal versinkt in Wolken und taucht frisch wieder auf.

### Technik
- Eigene Regeldatei `src/logic/idle.js` (ohne Grafik, wie `game.js`), weil die Regeln ganz andere sind: Ertrag pro Sekunde statt pro Tag, große Zahlen, Preise mit 15 % Steigerung.
- Eigener Bildschirm in `app.js`, nutzt aber `world.js`, die Landschaften und die Holz-Oberfläche weiter.
- Viele neue Bilder in `src/pixel/`: 6 Arbeiter (je mit Laufbild), je Landschaft 4 bis 5 Stufen, Händler, Hirsch, Räuber zum Antippen.
- Neuer Spielstand `hof`.
- Simulation: ein „Spieler“, der immer das Günstigste kauft, spielt 10 Stunden durch. Geprüft wird, wann die erste Krönung kommt, und dass es nie hängen bleibt.

### Bauschritte
1. Ein Wald, Tippen, Holzfäller (der kleinste spielbare Kern)
2. Alle 6 Landschaften, Arbeiter, Meilensteine
3. Rohstoffketten, Straßen und Siedlungen
4. Erlasse
5. Offline-Ertrag
6. Krönung und Juwelenladen
7. Ereignisse zum Antippen, Drache
8. Viel Grafik: Arbeiter laufen lassen, Stufenbilder

### Risiken
- Das ist fast ein zweites Spiel. Es hat mit dem Kartenspiel wenig zu tun, außer dem Aussehen und den Namen.
- Solche Spiele leben davon, dass die Zahlen genau stimmen (nicht zu schnell, nicht zu langsam). Das braucht viel Ausprobieren.
- Viel neue Grafik, damit es nicht leer aussieht.

---

## Was man gut mischen kann

- **Konzept 2 + der Offline-Teil von Konzept 1:** Im Stammbaum kommt ein fünfter Ast „Verwalter“. Wer ihn ausbaut, dessen Tal erntet auch zwischen den Sitzungen weiter. So bekommt die Ahnenreihe ein bisschen Idle-Gefühl, ohne dass man alles umbauen muss.
- **Konzept 1 + die Ahnengalerie aus Konzept 2:** Jedes „Neue Zeitalter“ hängt ein Porträt in die Galerie.
- **Konzept 3 als Nebenspiel:** Der Fürstenhof könnte später ein kleiner Teil im Menü sein, dessen Kronjuwelen auch in den anderen Modi etwas bringen (z. B. neue Landschaftsbilder oder Wolkendesigns).

## Empfehlung

Anfangen mit **Konzept 2 (Ahnenreihe)**, danach den **Verwalter-Ast** aus Konzept 1 dazunehmen.

Warum:
- Es nutzt fast alles, was schon gebaut ist (Allein im Tal, Roden, Funde, Titel, Drache, Jahreszeiten, Siegesbild, Erfolge).
- Jede Partie hat ein Ziel und bringt etwas Bleibendes. Das ist der stärkste Grund, „noch eine Runde“ zu spielen.
- Die Ahnengalerie wird ein richtig schönes Pixel-Schaustück.
- Die Simulation kann es gut prüfen, weil es auf den bekannten Regeln aufbaut.

Konzept 3 lohnt sich nur, wenn du wirklich ein Klickspiel mit großen Zahlen willst. Dann wäre es ein eigenes großes Projekt.

## Offene Fragen an den Nutzer

1. Welches Konzept (oder welche Mischung)?
2. Soll der neue Modus im Startbild ein eigener Knopf sein (neben „Allein im Tal“) oder ein Schalter in „Allein im Tal“?
3. Bei Konzept 1 und 3: Wie lange soll ein Tag dauern, und wie viele Stunden darf das Tal offline weiterlaufen?
4. Bei Konzept 2: Gefallen dir die 4 Äste, oder soll es andere Schwerpunkte geben?
