# Kronental – Konzept „Der Fürstenhof“, Fassung 3 (Tage mit echter Uhrzeit)

Stand: Dezember 2026. **Bauschritt 1 ist gebaut** (Tage mit Uhr und Licht, Mithelfen, Marktkarren, Nacht-Bericht, Jahreszeiten, Essen und Zuzug). Die weiteren Schritte stehen in Abschnitt 13. Alle Zahlen sind erste Vorschläge und werden mit der Simulation (`npm run hofsim`) eingestellt.

**Entscheidungen des Nutzers:**
- Ein **ganz eigener Modus** neben dem Kartenspiel. Name: **„Der Fürstenhof“**.
- Die **Gebäude aus dem Kartenspiel** bleiben, man **kauft sie im Laden** mit **Talern**.
- Man soll **automatisieren** können.
- Die Einwohner **müssen essen**. Der **Drache** kommt vor.
- **Neu (Fassung 3):** Es soll **kein Clicker- und kein Idle-Spiel** sein. Also:
  - **kein Ertrag, während die App zu ist**
  - **keine riesigen Zahlen** (keine Millionen, keine explodierenden Multiplikatoren)
  - die Zeit vergeht in **Tagen mit fester Länge** (*Wunsch des Nutzers, wie in Stardew Valley*): Ein Tag dauert etwa **5 Minuten** echte Zeit, man sieht die Tageszeit **am Licht** (Morgen, Mittag, Abend, Nacht). Die Zeit läuft nur, solange man spielt. Mehrere Tage ergeben eine Jahreszeit.
- Bleiben sollen: **immer weiter wachsen**, **automatisieren**, **Laden mit Gebäuden**.

- **Antworten auf die offenen Fragen (Dezember 2026):** 5 Minuten pro Tag und 7 Tage pro Jahreszeit passen. Kein Neustart. Der Fürst darf **mithelfen** (ein paar Taten pro Tag). Marktpreise dürfen schwanken. **Jeden Tag selbst erleben**, also kein „Bis Sonntag schlafen“. Hunger (am nächsten Tag halbe Arbeit) ist gut so.
- **Neu (Dezember 2026):** Rohstoffe werden in **weiteren Gebäuden verarbeitet**, Einwohner **tragen** die Waren auf festen Routen, und **besseres Essen und Werkzeug** machen sie schneller. Alles dazu steht in Abschnitt 4b.

---

## 0. Was im Spiel steckt und was sich ändert

Die erste Version (Dezember 2026) läuft in Echtzeit: Antippen erntet, Einwohner ernten alle 4 Sekunden, offline läuft das Tal weiter. **Das wird umgebaut:**

| Bisher | Neu |
|---|---|
| Echtzeit ohne Tageszeit, offline läuft es weiter | Tage mit 5 Minuten, Licht von Morgen bis Nacht, die Zeit steht, wenn die App zu ist oder ein Fenster offen ist |
| Antippen erntet | Antippen öffnet Info und Arbeiter, dazu **3 Taten pro Tag** („Mithelfen“: ein kurzes Minispiel bringt 1 bis 3 Körbe) |
| Offline-Ertrag | gibt es nicht mehr |
| Preise wachsen 15 % je Stück, Stufen bis 10 | wenige, klare Stufen (1 bis 5) mit sichtbarem Unterschied |
| 10 Ziele mit Talern | Kapitel mit Aufträgen des Königs |

Was bleibt: Lichtung und Raster, Laden mit Reitern, Gebäude aus dem Kartenspiel, Nachbarschaft (Verdoppler wirken auf Felder daneben), Einwohner und Essen, Markt, Lager, Herold, eigener Spielstand. Der jetzige Spielstand wird beim Umbau umgewandelt (Gebautes bleibt stehen).

---

## 1. Die Idee in drei Sätzen

Du bist Fürst über ein kleines Tal und führst es **Tag für Tag**: Am Morgen geht die Sonne auf, deine Einwohner ziehen auf die Felder, am Abend leuchten die Laternen, und in der Nacht berichtet der Herold, was der Tag gebracht hat. Du entscheidest, wer wo arbeitet, was gebaut, was verkauft und was für den Winter eingelagert wird. So wächst dein Tal von einer Lichtung zu einem Herzogtum, und **Verwalter** nehmen dir die immer gleichen Handgriffe ab, damit du dich um die großen Entscheidungen kümmern kannst.

**Was es von einem Clicker unterscheidet:** Man tippt nicht, um zu ernten. Jeder Tag ist eine kleine Planungsaufgabe, und die Zeit läuft nur, solange man spielt (keine Ernte im Hintergrund). Die Zahlen bleiben überschaubar (Dutzende bis wenige Tausend), Wachstum heißt **mehr Land, mehr Leute, bessere Gebäude und neue Möglichkeiten**, nicht ×1000.

---

## 2. Ein Tag im Tal (etwa 5 Minuten)

*Wunsch des Nutzers:* Die Zeit läuft wie in Stardew Valley. Jeder Tag hat eine feste echte Länge, und man sieht die Tageszeit am Licht.

### Die Uhr
- Ein Tag geht von **6 Uhr morgens bis 2 Uhr nachts** (20 Stunden im Spiel) und dauert etwa **5 Minuten** echte Zeit. Eine Stunde im Spiel sind also etwa 15 Sekunden.
- In den Einstellungen wählbar: *gemütlich* (8 Minuten), *normal* (5 Minuten), *flott* (3 Minuten).
- Oben rechts steht die Uhr (die runde Uhr gibt es schon im Kartenspiel): „Frühling, Tag 3 · 14:20“.
- **Die Zeit steht still**, wenn die App zu ist, wenn ein Fenster offen ist (Laden, Markt, Verwalter, Forschung) und während der Herold spricht. Man kann also in Ruhe planen, nichts läuft davon.
- Ein **Kalender** zeigt die Tage der Jahreszeit mit besonderen Tagen (Markttag, Turnier, Erntefest, Drache).

### Das Licht (in der Welt zu sehen)
| Uhrzeit | Licht |
|---|---|
| 6 bis 8 Uhr | Morgendämmerung: rosa-goldenes Licht, lange Schatten, Nebel über den Wiesen, ein Hahn kräht |
| 8 bis 16 Uhr | heller Tag, wie das Spiel heute aussieht |
| 16 bis 19 Uhr | Abend: warmes orange-goldenes Licht |
| 19 bis 22 Uhr | Dämmerung: blauer, die **Fenster und Laternen** gehen an, Rauch aus den Schornsteinen |
| 22 bis 2 Uhr | Nacht: dunkelblau, Fenster leuchten gelb, Glühwürmchen im Sommer, Sterne im Winter |

Das Licht passt zur Jahreszeit (Winterabende sind früher dunkel, Sommerabende länger hell) und färbt Landschaft und Gebäude ein, die Holz-Oberfläche bleibt gut lesbar.

### Was über den Tag passiert
| Zeit | Was passiert |
|---|---|
| **6 Uhr, Morgen** | Die Sonne geht auf. Kurze Meldung vom Herold: Wetter, Ereignis des Tages, Wanderhändler, Auftrag. Die Einwohner gehen aus den Häusern zu ihren Feldern (man sieht sie laufen). |
| **8 bis 18 Uhr, Arbeitszeit** | Die Einwohner arbeiten. Über jeder Landschaft füllt sich langsam ein kleiner Kreis, ist er voll, tragen sie einen Korb ins Lager (ein Rohstoff fliegt in die Leiste). Werkstätten verarbeiten. Man plant nebenher: umsetzen, bauen, handeln. |
| **ab 18 Uhr, Feierabend** | Die Einwohner gehen nach Hause. Der **Marktkarren** fährt los: Was man tagsüber auf den Karren gelegt hat, wird über Nacht verkauft (wie die Versandkiste in Stardew Valley). Ab jetzt geht „Schlafen gehen“. |
| **bis 2 Uhr, Nacht** | Man kann noch bauen und planen, gearbeitet wird nicht mehr. Um 2 Uhr fallen dem Fürsten die Augen zu, der Tag endet von selbst. |
| **Nacht-Bericht** | Wolken ziehen kurz zu, dann eine Seite vom Herold: Ernte des Tages, Verkauf vom Marktkarren, Essen, neue Einwohner, verdorbene Vorräte, Ereignisse. Dann beginnt der neue Morgen. |

**Schlafen gehen** (ab 18 Uhr): Wer fertig ist, überspringt den Abend. Das ist auch für Spieler gedacht, die nur kurz spielen wollen. Mehr als den Rest des Abends kann man nicht überspringen, **jeder Tag wird erlebt** (Wunsch des Nutzers).

**Mithelfen** (Wunsch des Nutzers): Der Fürst hat jeden Morgen **3 Taten**. Tippt man auf eine Landschaft und dann „Mithelfen“, startet ein kleines Minispiel, das zum Rohstoff passt (Holz hacken, Ähren schneiden, Ziegel stapeln, Schafe scheren, Erz schlagen, Gold waschen). Je nach Sternen bringt es 1 bis 3 Körbe. Taten gibt es nur während der Arbeitszeit, sie verfallen über Nacht. Später kann es mehr Taten geben (Forschung, Erfolge).

**Wo wird gespeichert?** Nach jedem Nacht-Bericht und beim Schließen der App (mit der Uhrzeit). Beim nächsten Öffnen geht es genau dort weiter, wo man aufgehört hat. Im Hintergrund passiert nichts.

### Abends ausgewertet
- **Essen:** Jeder Einwohner isst 1 Getreide (oder Brot) pro Tag. Wer hungert, arbeitet am nächsten Tag nur halb. Geplant: Wie gut das Essen ist, bestimmt das Tempo (Essensliste, Abschnitt 4b).
- **Zuzug:** Gibt es Essen übrig und freie Wohnplätze, ziehen neue Einwohner zu (höchstens 1 je Siedlung pro Tag).
- **Lager:** Was nicht ins Lager passt, verdirbt über Nacht (Getreide zuerst, Holz und Erz halten).

### Jahreszeiten
- Eine Jahreszeit hat **7 Tage** (eine Woche, etwa 35 Minuten), ein Jahr also 28 Tage (etwa 2 Stunden 20 Minuten).
- Am letzten Tag jeder Jahreszeit gibt es ein Fest (Frühlingsmarkt, Ritterturnier, Erntefest, Wintermarkt).

| Jahreszeit | Besonderheit |
|---|---|
| Frühling | Weiden doppelt (Lämmer), neue Einwohner ziehen leichter zu |
| Sommer | Goldflüsse doppelt, Ritterturnier, Wolle teuer, lange helle Abende |
| Herbst | Äcker doppelt, Erntefest (Bonus für volle Kornkammern) |
| Winter | Wälder doppelt, **Äcker und Weiden ruhen**, Einwohner essen 1 mehr, Getreide teuer, früh dunkel, der Drache wird unruhig |

Der Winter ist die große Planungsaufgabe: Wer im Herbst nicht vorsorgt, hungert.

---

## 3. Zahlen: klein und lesbar

- **Rohstoffe:** am Anfang 5 bis 20 pro Tag, später einige Hundert.
- **Taler:** am Anfang ein paar Dutzend, später einige Tausend.
- **Einwohner:** von 3 bis etwa 200 im großen Herzogtum.
- **Preise im Laden** steigen nur leicht und nachvollziehbar (zum Beispiel jede weitere Siedlung +20 Taler), nicht exponentiell.
- **Boni** sind feste kleine Zahlen („+1 Holz je Arbeiter“, „+2 Lagerplatz“) statt Prozenten auf Prozente.
- Höchstens zwei Verdoppler-Stufen auf einer Landschaft. Wachstum kommt vor allem aus **mehr Fläche und besseren Ketten**.

**Stand nach Bauschritt 1 (Simulation, ein Computer spielt 3 Jahre, Schlafen um 18 Uhr):** Ende des ersten Frühlings 7 Einwohner, 10 Einwohner an Tag 11, Ende des ersten Jahres (gut 1 Stunde 20 Minuten) 15 Einwohner und gut 2.000 verdiente Taler, nach 3 Jahren 45 Einwohner. Ein Korb hat 1 Rohstoff, ein Gebäude daneben legt je Stufe 1 dazu (nur das beste zählt), Ausbaustufen kosten jeweils das Doppelte.
**Noch offen:** Ab dem zweiten Jahr sammeln sich Taler an, weil es noch nicht genug zu kaufen gibt. Das lösen die nächsten Bauschritte (Städte, Ränge mit Aufträgen, Werkstätten, Großbauten).

---

## 4. Laden und Gebäude

Der Laden bleibt wie gebaut (Reiter Land, Orte, Gebäude, gesperrte Dinge dunkel mit Hinweis). Neu: ein Reiter **Leute** (Verwalter, Ritter).

**Stufen:** Jedes Gebäude hat **5 Stufen**, jede sieht in der Welt anders aus (Holzhütte → Fachwerk → Steinbau → mit Turm → prachtvoll). Jede Stufe bringt eine **neue Fähigkeit**, nicht nur mehr Prozent.

Beispiel **Sägewerk:**
| Stufe | Wirkung |
|---|---|
| 1 | Wälder daneben +1 Holz je Korb |
| 2 | Wälder daneben +2 Holz je Korb |
| 3 | wird Werkstatt: 2 Holz → 1 Brett (1 Arbeiter) |
| 4 | wirkt auch auf Wälder 2 Felder entfernt |
| 5 | Bretter für Großbauten zählen doppelt |

**Gebäude aus dem Kartenspiel und ihre Rolle:**
| Gebäude | Rolle im Fürstenhof |
|---|---|
| Sägewerk, Ziegel-Brennerei, Woll-Manufaktur, Getreidemühle, Eisengießerei | mehr Ertrag daneben, ab Stufe 3 Werkstatt |
| Befestigtes Lager | Lagerplatz, Schutz vor Räubern |
| Handelsflotte (je Rohstoff) | dieser Rohstoff wird zu einem festen guten Preis verkauft, Preis fällt nicht |
| Kloster, Bibliothek | Wissen für Forschung |
| Schmiede | Eisenwerkzeug (Arbeiter schneller, Abschnitt 4b), Ritter stärker |
| Ritter (Till bis Brandolf) | Schutz vor Räubern und Drache, Turniere |
| Markt, Handelskontor, Händlerzunft | bessere Preise, Händler-Aufträge, Marktfrau Berta |
| Rathaus | Verwalter, Regeln |
| Badhaus, Wasserversorgung, Kirche | Schutz vor Seuche, Zufriedenheit (mehr Zuzug) |
| Hafen | Handelsrouten |
| Münzgießerei | Gold → Taler (Abschnitt 4b) |
| Königsstatue | Ansehen beim König (schneller zum nächsten Rang) |
| Burg und violette Gebäude | ab Rang Herzog |

**Nachbarschaft bleibt wichtig:** Vor dem Platzieren zeigt eine Vorschau, was das Gebäude an diesem Platz bringt.

**Orte:** Siedlung (5 Wohnplätze), Stadt (aus Siedlung, 10 Wohnplätze, rote Gebäude), Burg (aus Stadt, ab Herzog). Straßen verbinden, und **Werkstätten und Märkte arbeiten nur, wenn eine Straße sie verbindet** (kleines Logistik-Rätsel).

---

## 4b. Warenketten, Träger, Essen und Werkzeug

*Idee des Nutzers, Dezember 2026. Noch nicht gebaut.* Rohstoffe werden in weiteren Gebäuden verarbeitet, und jemand muss die Waren von Ort zu Ort tragen. Gutes Essen und gutes Werkzeug machen die Einwohner schneller, dadurch lohnen sich lange Ketten.

**Vom Nutzer entschieden:**
- **Alles wird getragen, auch die Ernte.** Nichts landet mehr von selbst im Vorrat.
- Ein Träger bekommt eine **Route von A nach B** (Start antippen, Ziel antippen).
- Träger sind **deine Einwohner**, sie fehlen also an anderer Stelle.
- Es gibt ein **Arbeiter-Menü** mit den Aufgaben „Arbeiten und Tragen“, „Nur Arbeiten“ und „Nur Tragen“.
- Waren dienen vier Zwecken: teurer verkaufen, besseres Essen, größere Bauten, schneller arbeiten.
- **Essensliste:** normales Essen 70 % Tempo, besseres Essen 100 %. Beim **Werkzeug** ähnlich.
- Auch **Gold** bekommt einen Zweck.

Alles Weitere in diesem Abschnitt (Gebäude, Rezepte, übrige Zahlen) ist ein **Vorschlag** und wird vor dem Einbauen mit der Simulation geprüft.

### Die Ketten

Jeder Pfeil zwischen zwei Orten ist eine Strecke für einen Träger.

**Essen, Kleidung und Geld**

```mermaid
flowchart LR
  Acker -->|Getreide| Muehle[Getreidemühle]
  Muehle -->|Mehl| Baeckerei[Bäckerei]
  Baeckerei -->|Brot| Essen[Vorrat: besseres Essen]
  Acker -->|Getreide| Brauhaus
  Brauhaus -->|Bier| Wirtshaus
  Wirtshaus --> Zuzug[mehr Einwohner ziehen zu]
  Weide -->|Wolle| Manufaktur[Woll-Manufaktur]
  Manufaktur -->|Tuch| Schneiderei
  Schneiderei -->|Kleider| Markt[Marktkarren]
  Huegel[Hügelland] -->|Lehm| Toepferei[Töpferei]
  Toepferei -->|Geschirr| Markt
  Goldfluss -->|Gold| Muenze[Münzgießerei]
  Muenze --> Taler
  Goldfluss -->|Gold| Goldschmiede
  Goldschmiede -->|Schmuck| Markt
```

**Handwerk und Bauen**

```mermaid
flowchart LR
  Gebirge -->|Erz| Giesserei[Eisengießerei]
  Giesserei -->|Eisen| Schmiede
  Wald -->|Holz| Koehlerei[Köhlerei]
  Koehlerei -->|Holzkohle| Schmiede
  Koehlerei -->|Holzkohle| Goldschmiede
  Schmiede -->|Eisenwerkzeug| Leute[Arbeiter sind schneller]
  Wald -->|Holz| Saegewerk[Sägewerk]
  Saegewerk -->|Bretter| Tischlerei
  Tischlerei -->|Holzwerkzeug| Leute
  Tischlerei -->|Möbel| Markt[Marktkarren]
  Saegewerk -->|Bretter| Bauhof
  Huegel[Hügelland] -->|Lehm| Ziegelei[Ziegel-Brennerei]
  Ziegelei -->|Ziegel| Bauhof
  Bauhof --> Bauten[Städte und hohe Ausbaustufen]
```

Die fünf Erntegebäude behalten ihren Bonus für die Felder daneben. Zusätzlich machen sie den ersten Schritt der Verarbeitung (Mehl, Tuch, Eisen, Bretter, Ziegel).

| Neues Gebäude | Braucht | Macht daraus | Wofür |
|---|---|---|---|
| Bäckerei | Mehl | Brot | besseres Essen, gut für den Winter |
| Brauhaus | Getreide | Bier | für das Wirtshaus und das Festessen |
| Wirtshaus | Bier | gute Laune | mehr Zuzug |
| Schneiderei | Tuch | Kleider | teuer verkaufen |
| Töpferei | Lehm | Geschirr | verkaufen, leichter Einstieg mit nur einem Schritt |
| Köhlerei | Holz | Holzkohle | für Schmiede und Goldschmiede |
| Schmiede | Eisen, Holzkohle | Eisenwerkzeug | schneller arbeiten |
| Tischlerei | Bretter | Holzwerkzeug oder Möbel | schneller arbeiten oder teuer verkaufen |
| Bauhof | Bretter, Ziegel | Baustoffe | Städte und hohe Ausbaustufen |
| Münzgießerei | Gold | Taler | Geld ohne Marktkarren |
| Goldschmiede | Gold, Holzkohle | Schmuck | teuerste Ware auf dem Marktkarren |

### Arbeiter-Menü und Träger

| Aufgabe | Was der Einwohner macht | Wann gut |
|---|---|---|
| **Arbeiten und Tragen** | füllt einen Korb, bringt ihn selbst zum Ziel, geht zurück und arbeitet weiter | am Anfang mit wenigen Leuten |
| **Nur Arbeiten** | bleibt am Platz und füllt ohne Pause Körbe | wenn ein Träger die Körbe abholt |
| **Nur Tragen** | läuft seine Route hin und her und nimmt mehrere Körbe auf einmal mit | bei mehreren Arbeitern an einem Ort oder weiten Wegen |

- „Arbeiten und Tragen“ gibt es von Anfang an. „Nur Arbeiten“ und „Nur Tragen“ werden **später freigeschaltet**, zum Beispiel mit der ersten Werkstatt.
- Auch bei „Arbeiten und Tragen“ ist das Ziel wählbar (Acker direkt zur Mühle statt in den Vorrat).
- **Bedienung:** Einwohner antippen, Aufgabe wählen, dann im Tal den Ort antippen (beim Tragen Start und Ziel).
- **Kleiner Stapel:** Vor jedem Feld und jeder Werkstatt ist nur begrenzt Platz. Holt niemand etwas ab, steht dort die Arbeit still. Das Menü warnt dann: „Am Acker stapeln sich Körbe, hier fehlt ein Träger.“
- **Wege zählen:** Kurze Strecken und Straßen machen das Tragen schneller. So wird wichtig, was neben was steht.

*Rechenbeispiel (ausgedachte Zahlen):* 3 Leute machen beides und schaffen je 3 Körbe, zusammen 9. Arbeiten 2 nur (je 5 Körbe) und 1 trägt, sind es 10, und der Träger hat noch Zeit übrig.

### Essensliste

| Essen | Tempo | Woher |
|---|---|---|
| Nichts (Hunger) | 50 % | wie bisher |
| Getreide | **70 %** | Acker |
| Brot | **100 %** | Getreidemühle und Bäckerei |
| Festessen (Brot und Bier) | 110 % | dazu das Brauhaus |

- In der Liste legt man fest, **was zuerst gegessen wird** und **wer das gute Essen bekommt** (zum Beispiel erst die Träger). Ist das Brot alle, gibt es automatisch Getreide.
- **Achtung beim Einstellen:** Im Spiel arbeitet man mit Getreide heute mit 100 %. Damit der Anfang nicht langsamer wird, füllen sich die Körbe insgesamt schneller, sodass sich Getreide wie heute anfühlt und Brot ein echter Vorteil ist.

### Werkzeugliste

| Werkzeug | Tempo | Woher |
|---|---|---|
| Keins | +0 % | |
| Holzwerkzeug | +10 % | Tischlerei |
| Eisenwerkzeug | +25 % | Schmiede |

- Werkzeug nutzt sich ab und hält etwa 7 Tage (eine Jahreszeit), so hat die Schmiede immer zu tun.
- Essen und Werkzeug werden **zusammengezählt**, nicht malgenommen. Getreide ohne Werkzeug sind 70 %, Brot mit Eisenwerkzeug 125 %.

### Gold

Der Goldfluss kommt neu in den Laden. Man wählt, wofür man das Gold nimmt:
- **Münzgießerei:** sofort Taler.
- **Goldschmiede:** Schmuck, dauert länger und bringt mehr.
- **Königsstatue:** großer Bau aus Gold und Ziegeln, bringt dauerhaft mehr Zuzug (zusätzlich zum Ansehen beim König).

### Noch offen

1. Wann werden „Nur Arbeiten“ und „Nur Tragen“ genau freigeschaltet?
2. Verarbeiten die fünf Erntegebäude von Anfang an oder erst ab Stufe 3 (wie im Beispiel Sägewerk in Abschnitt 4)? Davon hängt ab, wie früh es Ketten gibt.
3. Wie viel passt auf einen Stapel, und wie viel trägt ein Träger auf einmal?
4. Welche Gebäude kommen zuerst? Vorschlag: Arbeiter-Menü und Träger, dann die Brotkette, danach Werkzeug, zuletzt Gold.

---

## 5. Automatisieren

Am Anfang macht man jeden Morgen alles selbst. Mit wachsendem Tal würde das mühsam, deshalb kommen **Verwalter**. Sie nehmen nur die immer gleichen Handgriffe ab, die großen Entscheidungen bleiben beim Spieler.

| Verwalter | Kommt mit | Übernimmt |
|---|---|---|
| **Marktfrau Berta** | Markt | belädt den Marktkarren nach deinen Regeln |
| **Vogt Konrad** | Rathaus | verteilt Arbeiter passend zur Jahreszeit (im Winter vom Acker in den Wald) und setzt neue Einwohner ein |
| **Werkmeister Jost** | erste Werkstatt | hält Warenketten am Laufen (genug Holz für die Bretter) |
| **Kämmerin Ida** | Handelskontor | kauft nach Regeln nach (Landschaften, Ausbaustufen) |
| **Hauptmann Ulf** | Schmiede | stellt Ritter auf, verteidigt gegen Räuber und Drachen |
| **Haushofmeister Gerold** | Burg | legt Wintervorräte an und plant das Essen |

**Regeln** zum Antippen, ohne Programmieren:
> **Wenn** [Holz] **über** [50] **dann** [verkaufe] [alles darüber]
> **Im** [Winter] **setze** [2 Arbeiter] **von** [Acker] **auf** [Wald]

**Größte Komfort-Belohnung:** Mit guten Verwaltern muss man morgens nichts mehr umstellen und kann den Tag nutzen, um zu bauen, zu forschen und große Pläne zu machen. Jeden Tag erlebt man aber selbst, Tage überspringen gibt es nicht.

---

## 6. Wachsen ohne Ende: Ränge und Kapitel

Es gibt **keinen Neustart**. Man spielt immer in demselben Tal weiter. Der lange Bogen kommt aus **Rängen**: Jeder Rang ist ein **Kapitel** mit drei großen Aufträgen des Königs. Wer sie schafft, steigt auf, und **etwas grundlegend Neues** kommt dazu.

| Rang | Aufträge (Beispiele) | Neu freigeschaltet |
|---|---|---|
| **Freiherr** (Lichtung) | 10 Einwohner, 3 Gebäude, 3 Tage am Stück ohne Hunger | Straßen, zweite Siedlung |
| **Graf** | erste Stadt, 30 Einwohner, 500 Taler auf einmal | Städte, rote Gebäude, Marktfrau Berta, Forschung |
| **Markgraf** | 3 Werkstätten, 50 Bretter liefern, Räuber 3-mal abgewehrt | Werkstätten, Warenketten, Roden (Ring 1), Vogt Konrad |
| **Herzog** | Drachen abwehren, 80 Einwohner, Hafen | Burgen, violette Gebäude, Handelsrouten, Roden (Ring 2) |
| **Großherzog** | Großbau „Kathedrale“, 3 Handelsrouten | Großbauten, Hofkarten, Roden (Ring 3) |
| **König** | zweites Tal besiedeln | **zweites Tal** (Küste) mit eigenen Landschaften |
| **Kaiser** | ... | weitere Täler, endlos |

**Großbauten** (ab Großherzog): Kathedrale, Königsstraße, Hafenleuchtturm, Universität. Sie brauchen **viele Tage** und Lieferungen (zum Beispiel 200 Ziegel, 100 Bretter, 50 Tuch, verteilt über zwei Jahreszeiten) und bringen dauerhaft etwas Großes. Man sieht die Baustelle in der Welt wachsen.

**Roden** wie im wachsenden Tal: Gebiete im Wald rundherum, mit Funden.

---

## 7. Ereignisse (am Morgen angekündigt)

An manchen Tagen kommt ein Ereignis, der Herold sagt es am Morgen an, damit man tagsüber reagieren kann. Viele kennt man aus dem Kartenspiel:

| Ereignis | Wirkung | Vorsorge |
|---|---|---|
| Ertragreiches Jahr | jede Landschaft mit Lager daneben +1 | Lager klug stellen |
| Fortschritt | +1 Wissen je Kloster und Bibliothek | |
| Baumeister | ein Gebäude im Laden zum halben Preis | |
| Seuche | Landschaften an Städten ernten 2 Tage nichts | Badhaus, Wasserversorgung |
| Bürgerkrieg | Einwohner unzufrieden, 3 Tage kein Zuzug | Kirche |
| Räuber | kommen in der Nacht und stehlen aus dem Lager, wenn mehr als die Grenze liegt | Lager, Ritter, Hauptmann Ulf |
| Wanderhändler | steht einen Tag am Weg mit seltenen Angeboten | |
| Gute Ernte | eine Landschaftsart doppelt | |
| Ruhiger Tag | nichts passiert (die meisten Tage) | |

**Der Drache „Glutwurm“** (ab Rang Herzog, vorher Gerüchte vom Herold): Der Kalender zeigt, an welchem Tag er kommt (etwa zweimal im Jahr, in einer Winternacht). Er fliegt nachts über das Tal, man sieht sein Feuer am dunklen Himmel. Ritterstärke gegen Drachenstärke. Gewonnen: Drachenschuppen (für Großbauten) und Ansehen. Verloren: ein Gebäude brennt ab (Wasserversorgung löscht). Man sieht ihn kommen und kann vorsorgen, er ist nie unfair.

---

## 8. Forschung

Kloster und Bibliothek bringen **Wissen** pro Tag. In der **Gelehrtenstube** forscht man immer an einer Sache, eine Forschung dauert 2 bis 10 Tage.

| Ast | Beispiele |
|---|---|
| Landwirtschaft | Fruchtwechsel (Äcker im Winter halb), Vorratskeller (Getreide verdirbt nicht), Schafzucht |
| Handwerk | Werkstätten, zweite Kettenstufe (Mehl → Brot, Eisen → Werkzeug), Ausbau auf Stufe 4 und 5 |
| Verwaltung | mehr Regelplätze, Jahreszeit-Regeln, eine Tat mehr pro Tag |
| Handel und Wehr | Handelsrouten, Preise halten, Ritterausbildung, Burgbau |

---

## 9. Herausforderungen und Erfolge

**Prüfungen des Königs** (ab Rang Graf, im Menü): kurze **eigene Szenarien** auf einer neuen kleinen Karte, unabhängig vom eigenen Tal, mit fester Zahl an Tagen und Bewertung (1 bis 3 Kronen). Beispiele:
- *Hungerwinter:* 14 Tage, die Äcker ernten halb. Überlebe mit 20 Einwohnern.
- *Kaufmannstal:* kein Ackerland, alles Essen muss gekauft werden.
- *Drachenjahr:* der Drache kommt jeden Winter.
- *Kleine Lichtung:* kein Roden, 21 Tage, möglichst viele Taler.

Jede gewonnene Krone schaltet im eigenen Tal etwas frei (ein neues Gebäude, eine neue Bildversion, einen Regelplatz). So lohnt sich das Spielen nebenher, ohne dass man sein Tal zurücksetzen muss.

**Erfolge** (eigene Liste für den Fürstenhof, etwa 40): jeder bringt eine **kleine, konkrete Belohnung** („+5 Lagerplatz“, „Markt: Wolle +1 Taler“, eine neue Deko für das Tal). Dazu ein **Sammelbuch** mit Funden vom Roden und vom Drachen.

---

## 10. Spielgefühl

- **Ein lebendiger Tag:** Licht wandert vom Morgen in die Nacht, Einwohner laufen zu den Feldern und tragen Körbe heim, Wagen fahren, Rauch steigt aus Werkstätten, abends gehen die Fenster an. Neue Einwohner ziehen am Morgen ins Dorf, die Jahreszeit färbt die Welt um.
- **Gebäude-Stufen sieht man:** jede Stufe ein eigenes Bild.
- **Klang:** Hahn am Morgen, Vögel am Tag, Grillen am Abend, Eule in der Nacht, Glocke beim Jahreszeitenwechsel, Münzen, Bauklopfen, Fanfare beim Rangaufstieg. Die Musik wechselt mit der Tageszeit (morgens hell, abends ruhig). Leise, nicht nervig.
- **Rangaufstieg** als großer Moment: Herold, Fanfare, ein neues Banner am Dorf, Überblick über das, was neu ist.
- **Tempo:** Ein Tag dauert etwa 5 Minuten, Planen in Fenstern hält die Zeit an. Man kann jederzeit aufhören, es geht beim nächsten Öffnen genau dort weiter.

---

## 11. Bedienung

- **Oberfläche erscheint nach und nach:** Am Anfang nur Rohstoffleiste, Uhr und die Arbeiter. Markt, Laden, Verwalter, Forschung, Rangfenster kommen, wenn man sie braucht.
- **Vorschau** vor jedem Kauf und in der Tagesvorschau oben („+3 Holz pro Tag“, „Heute Abend: 4 Getreide zu wenig“).
- **Hofbuch:** Übersicht über Einwohner, Ertrag je Landschaft, Verlauf der letzten Jahre (kleine Balken), woher jeder Bonus kommt.
- **Rückgängig** für den letzten Kauf oder Ausbau am selben Tag (wie im Kartenspiel).
- **Spielstand sichern und übertragen** als Code zum Kopieren oder als Datei, mit Prüfsumme.

---

## 12. Balancing und Simulation

- **Kein Weg in die Sackgasse:** Ist man pleite und hungert, schickt der König einmalig eine **Hilfslieferung** (mit einem Satz vom Herold). Man kann nie ganz stecken bleiben.
- **Keine leeren Tage:** An jedem Tag soll es mindestens eine sinnvolle Entscheidung geben (etwas kaufen, umverteilen, liefern, vorsorgen). Wer fertig ist, geht schlafen.
- **Simulation:** Ein Computer spielt 500 Tage und prüft: Nichts wird negativ, man verhungert nicht dauerhaft, jeder Rang ist schaffbar, und wie viele Tage jeder Rang braucht.
- **Ziel-Tempo** (Vorschlag): Freiherr → Graf in etwa 1 Jahreszeit (7 Tage, gut eine halbe Stunde), Graf → Markgraf in etwa 2 Jahreszeiten, danach jedes Kapitel etwa 1 Jahr (28 Tage, gut 2 Stunden). Bis zum König rund 4 Jahre im Tal, also viele Abende Spielzeit.

---

## 13. Bauschritte

1. *(gebaut)* **Umbau auf Tage:** Uhr mit 5-Minuten-Tagen, Mithelfen (3 Taten), **Licht von Morgen bis Nacht** (Fenster und Laternen leuchten abends), Zeit steht bei offenen Fenstern und geschlossener App, Einwohner tragen Körbe, Marktkarren, „Schlafen gehen“, Nacht-Bericht, Jahreszeiten mit 7 Tagen. Antippen nur noch für Info und Arbeiter, kein Offline-Ertrag, kleinere Zahlen. Alter Spielstand wird umgewandelt.
2. **Essen, Zuzug, Lager, Verderben, Vorschau.** Winter als erste Herausforderung.
3. **Markt mit wechselnden Preisen**, Kapitel Freiherr mit Aufträgen.
4. **Gebäude-Stufen 1 bis 5** mit eigenen Bildern, Städte, rote Gebäude, Kapitel Graf.
5. **Marktfrau Berta** und das Regel-Fenster, Rathaus, Vogt Konrad.
6. **Ereignisse** (Ereigniskarten aus dem Kartenspiel), Räuber, Wanderhändler.
7. **Forschung**, Werkstätten und Warenketten mit Arbeiter-Menü, Trägern, Essens- und Werkzeugliste (Abschnitt 4b), Werkmeister Jost, Kapitel Markgraf.
8. **Roden**, Ritter, Drache, Hauptmann Ulf, Kapitel Herzog, Burgen.
9. **Hafen und Handelsrouten**, Kämmerin Ida.
10. **Großbauten**, Hofbuch, Spielstand sichern.
11. **Prüfungen des Königs**, Erfolge, Sammelbuch.
12. **Zweites Tal** (Rang König).

---

## 14. Entschiedene Fragen

1. **Länge:** 5 Minuten pro Tag, 7 Tage pro Jahreszeit. *Passt.*
2. **Kein Neustart**, Aufstieg über Ränge. *Ja.*
3. **Antippen:** Der Fürst hat 3 Taten pro Tag zum **Mithelfen**. *Ja.*
4. **Markt mit wechselnden Preisen** (Jahreszeit, viel auf einmal verkaufen drückt den Preis). *Ja.*
5. **Tage überspringen:** gibt es nicht, **jeder Tag wird erlebt**. Nur „Schlafen gehen“ ab 18 Uhr.
6. **Hunger:** am nächsten Tag halbe Arbeit. *Gut so.*
7. **Tragen:** Alles wird getragen, auch die Ernte. Routen gehen von A nach B, Träger sind die eigenen Einwohner (Abschnitt 4b).
8. **Tempo:** Getreide 70 %, besseres Essen 100 %, Werkzeug macht zusätzlich schneller (Abschnitt 4b).

---

## Anhang: frühere Fassungen

- **Fassung 1:** drei Entwürfe (Lebendiges Tal, Ahnenreihe, Fürstenhof als Klickspiel).
- **Fassung 3, erster Entwurf:** Jahreszeiten als Runden mit Knopf „Jahreszeit beenden“. Auf Wunsch des Nutzers ersetzt durch Tage mit echter Uhrzeit und Licht wie in Stardew Valley.
- **Fassung 2:** Fürstenhof als klassisches Incremental-Spiel mit Echtzeit, Offline-Ertrag, großen Zahlen und zwei Neustart-Ebenen. Verworfen, weil es zu sehr nach Clicker und Idle-Spiel geht.
- Übernommen aus beiden: Laden mit den Gebäuden aus dem Kartenspiel, Nachbarschaft, Verwalter mit Regeln, Forschung, Werkstätten, Drache, Prüfungen des Königs, Sammelbuch, zweites Tal.
