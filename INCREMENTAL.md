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
- **Neu (Dezember 2026):** Rohstoffe werden in **weiteren Gebäuden verarbeitet**, Einwohner **tragen** die Waren auf festen Routen, und **besseres Essen und Werkzeug** machen sie schneller. Das ist **gebaut**, alles dazu steht in Abschnitt 4b.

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
| **8 bis 18 Uhr, Arbeitszeit** | Die Einwohner arbeiten. Über jeder Landschaft füllt sich langsam ein kleiner Kreis, ist er voll, tragen sie den Korb zur Siedlung oder zum Lager (oder direkt in eine Werkstatt). Träger laufen ihre Routen, Werkstätten verarbeiten. Man plant nebenher: umsetzen, bauen, handeln. |
| **ab 18 Uhr, Feierabend** | Die Einwohner gehen nach Hause. Der **Marktkarren** fährt los: Was man tagsüber auf den Karren gelegt hat, wird über Nacht verkauft (wie die Versandkiste in Stardew Valley). Ab jetzt geht „Schlafen gehen“. |
| **bis 2 Uhr, Nacht** | Man kann noch bauen und planen, gearbeitet wird nicht mehr. Um 2 Uhr fallen dem Fürsten die Augen zu, der Tag endet von selbst. |
| **Nacht-Bericht** | Wolken ziehen kurz zu, dann eine Seite vom Herold: Ernte des Tages, Verkauf vom Marktkarren, Essen, neue Einwohner, verdorbene Vorräte, Ereignisse. Dann beginnt der neue Morgen. |

**Schlafen gehen** (ab 18 Uhr): Wer fertig ist, überspringt den Abend. Das ist auch für Spieler gedacht, die nur kurz spielen wollen. Mehr als den Rest des Abends kann man nicht überspringen, **jeder Tag wird erlebt** (Wunsch des Nutzers).

**Mithelfen** (Wunsch des Nutzers): Der Fürst hat jeden Morgen **3 Taten**. Tippt man auf eine Landschaft und dann „Mithelfen“, startet ein kleines Minispiel, das zum Rohstoff passt (Holz hacken, Ähren schneiden, Ziegel stapeln, Schafe scheren, Erz schlagen, Gold waschen). Je nach Sternen bringt es 1 bis 3 Körbe. Taten gibt es nur während der Arbeitszeit, sie verfallen über Nacht. Später kann es mehr Taten geben (Forschung, Erfolge).

**Wo wird gespeichert?** Nach jedem Nacht-Bericht und beim Schließen der App (mit der Uhrzeit). Beim nächsten Öffnen geht es genau dort weiter, wo man aufgehört hat. Im Hintergrund passiert nichts.

### Abends ausgewertet
- **Essen:** Jeder Einwohner isst 1 Getreide (oder Brot) pro Tag. Was es gab, bestimmt das Tempo am nächsten Tag (Hunger 50 %, Getreide 70 %, Brot 100 %, Festessen 110 %, siehe Essensliste in Abschnitt 4b).
- **Zuzug:** Gibt es Essen übrig und freie Wohnplätze, ziehen neue Einwohner zu. Wie viele von selbst kommen, hängt vom Rang ab (am Anfang nur jede zweite Nacht einer, siehe Abschnitt 4h), höchstens 1 je Siedlung.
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

**Stand mit Werkstätten und Trägern (Simulation, ein Computer spielt 3 Jahre, Schlafen um 18 Uhr):** Ende des ersten Jahres rund 5.600 verdiente Taler, nach 3 Jahren rund 84.000. Die Königsstatue steht an Tag 36. Ein Korb hat 1 Rohstoff, ein Gebäude daneben legt je Stufe 1 dazu (nur das beste zählt), Ausbaustufen kosten jeweils das Doppelte.
**Gelöst (Dezember 2026):** Ab dem zweiten Jahr sammelten sich sehr viele Taler an (in der Simulation über 70.000). Ränge, Aufträge, neue Gebäude und vor allem die Kathedrale (30.000 Taler und viele Waren) geben ihnen jetzt einen Zweck, siehe Abschnitt 6b. Nach der Kathedrale sammeln sie sich wieder, dafür ist später das zweite Tal gedacht.

---

## 4. Laden und Gebäude

Der Laden bleibt wie gebaut (Reiter Land, Orte, Gebäude, gesperrte Dinge stehen nicht darin, siehe 4j). Neu: ein Reiter **Leute** (Verwalter, Ritter).

**Stufen:** Jedes Gebäude hat **5 Stufen**, jede sieht in der Welt anders aus (Holzhütte → Fachwerk → Steinbau → mit Turm → prachtvoll). Jede Stufe bringt eine **neue Fähigkeit**, nicht nur mehr Prozent.

Beispiel **Sägewerk** (die Werkstatt gibt es ab Stufe 1, Stufe 4 und 5 sind noch Ideen):
| Stufe | Wirkung |
|---|---|
| 1 | Wälder daneben +1 Holz je Korb |
| 2 | Wälder daneben +2 Holz je Korb |
| 3 | Wälder daneben +3 Holz je Korb, dreifache Menge Bretter |
| 4 | wirkt auch auf Wälder 2 Felder entfernt |
| 5 | Bretter für Großbauten zählen doppelt |

**Gebäude aus dem Kartenspiel und ihre Rolle:**
| Gebäude | Rolle im Fürstenhof |
|---|---|
| Sägewerk, Ziegel-Brennerei, Woll-Manufaktur, Getreidemühle, Eisengießerei | mehr Ertrag daneben, mit Arbeitern auch Werkstatt |
| Lager | hier geben alle ihre Körbe ab, Lagerplatz, Schutz vor Räubern |
| Handelsflotte (je Rohstoff) | dieser Rohstoff wird zu einem festen guten Preis verkauft, Preis fällt nicht |
| Kloster, Bibliothek | Wissen für Forschung |
| Schmiede | Eisenwerkzeug (Arbeiter schneller, Abschnitt 4b), Ritter stärker |
| Ritter (Till bis Brandolf) | Schutz vor Räubern und Drache, Turniere |
| Markt, Handelskontor, Händlerzunft | bessere Preise, Händler-Aufträge, Marktfrau Berta |
| Rathaus | Verwalter, Regeln |
| Badhaus, Wasserversorgung, Kirche | Schutz vor Seuche, Zufriedenheit (mehr Zuzug) |
| Hafen | Handelsrouten |
| Münzgießerei | Gold → Taler (Abschnitt 4b) |
| Königsstatue | alle sind stolz: 5 % mehr Tempo und mehr Zuzug, später auch Ansehen beim König |
| Burg und violette Gebäude | ab Rang Herzog |

**Nachbarschaft bleibt wichtig:** Vor dem Platzieren zeigt eine Vorschau, was das Gebäude an diesem Platz bringt.

**Orte:** Siedlung (5 Wohnplätze), Stadt (aus Siedlung, 10 Wohnplätze, rote Gebäude), Burg (aus Stadt, ab Herzog). Straßen verbinden, und **Werkstätten und Märkte arbeiten nur, wenn eine Straße sie verbindet** (kleines Logistik-Rätsel).

---

## 4b. Warenketten, Träger, Essen und Werkzeug

*Idee des Nutzers, gebaut im Dezember 2026.* Rohstoffe werden in weiteren Gebäuden verarbeitet, und jemand muss die Waren von Ort zu Ort tragen. Gutes Essen und gutes Werkzeug machen die Einwohner schneller, dadurch lohnen sich lange Ketten.

**Vom Nutzer entschieden:**
- **Alles wird getragen, auch die Ernte.** Nichts landet mehr von selbst im Vorrat.
- Ein Träger bekommt eine **Route von A nach B** (Start antippen, Ziel antippen).
- Träger sind **deine Einwohner**, sie fehlen also an anderer Stelle.
- Es gibt ein **Arbeiter-Menü** mit den Aufgaben „Arbeiten und Tragen“, „Nur Arbeiten“ und „Nur Tragen“.
- Waren dienen vier Zwecken: teurer verkaufen, besseres Essen, größere Bauten, schneller arbeiten.
- **Essensliste:** normales Essen 70 % Tempo, besseres Essen 100 %. Beim **Werkzeug** ähnlich.
- Auch **Gold** bekommt einen Zweck.

Alle Zahlen stehen in `src/data/hof.js` und sind mit der Simulation geprüft (`npm run hofsim`).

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

Die fünf Erntegebäude behalten ihren Bonus für die Felder daneben. Zusätzlich machen sie den ersten Schritt der Verarbeitung (Mehl, Tuch, Eisen, Bretter, Ziegel), sobald jemand darin arbeitet.

| Gebäude | Rezept je Korb (Stufe 1) | Verkauf je Stück | Wofür |
|---|---|---|---|
| Getreidemühle | 4 Getreide → 4 Mehl | 1 | für die Bäckerei |
| Bäckerei | 4 Mehl → 4 Brot | 2 | besseres Essen, gut für den Winter |
| Brauhaus | 3 Getreide → 3 Bier | 3 | für das Wirtshaus und das Festessen |
| Woll-Manufaktur | 4 Wolle → 2 Tuch | 6 | für die Schneiderei |
| Schneiderei | 2 Tuch → 1 Kleider | 20 | teuer verkaufen |
| Töpferei | 3 Lehm → 3 Geschirr | 4 | leichter Einstieg mit nur einem Schritt |
| Sägewerk | 4 Holz → 2 Bretter | 3 | für Tischlerei, Bauhof und viele Bauten |
| Tischlerei | 2 Bretter → 1 Holzwerkzeug **oder** 1 Möbel (wählbar) | 8 / 14 | schneller arbeiten oder teuer verkaufen |
| Ziegel-Brennerei | 4 Lehm → 2 Ziegel | 5 | für Bauhof und viele Bauten |
| Bauhof | 2 Bretter + 2 Ziegel → 2 Baustoffe | 12 | Städte und die Ausbaustufen 4 und 5 |
| Köhlerei | 4 Holz → 2 Holzkohle | 3 | für Schmiede und Goldschmiede |
| Eisengießerei | 4 Erz → 2 Eisen | 7 | für die Schmiede |
| Schmiede | 1 Eisen + 1 Holzkohle → 1 Eisenwerkzeug | 18 | schneller arbeiten |
| Münzgießerei | 3 Gold → 15 Taler | direkt | Geld ohne Marktkarren |
| Goldschmiede | 2 Gold + 1 Holzkohle → 1 Schmuck | 24 | teuer verkaufen |
| Käserei, Glashütte, Uhrmacher | siehe Abschnitt 4c | | |

- Jede Ausbaustufe verarbeitet noch einmal so viel je Korb.
- **Wirtshaus:** braucht keinen Arbeiter, nur jemanden, der Bier bringt. Je Stufe 2 Wohnplätze, und je 3 Bier am Abend zieht 1 Einwohner mehr zu (höchstens 1 je Stufe), auch im Winter.
- **Stadt:** Eine Siedlung wird mit 200 Talern, 12 Baustoffen und 20 Getreide zur Stadt (10 statt 5 Wohnplätze).
- **Abreißen:** Landschaften, Gebäude und Straßen kann man abreißen und bekommt die Hälfte von allem zurück (Taler, Material, Ausbaustufen, Anbau), am Tag des Bauens alles. Alte Orte und die letzte Landschaft bleiben stehen. Versetzen steht in Abschnitt 4h.

### Arbeiter-Menü und Träger

| Aufgabe | Was der Einwohner macht | Wann gut |
|---|---|---|
| **Arbeiten und Tragen** | füllt einen Korb, bringt ihn selbst zum Ziel, geht zurück und arbeitet weiter (in Werkstätten auch Zutaten aus dem Vorrat holen) | am Anfang mit wenigen Leuten |
| **Nur Arbeiten** | bleibt am Platz und füllt ohne Pause Körbe | wenn ein Träger die Körbe abholt |
| **Nur Tragen** | läuft seine Route hin und her und nimmt mehrere Körbe auf einmal mit | bei mehreren Arbeitern an einem Ort oder weiten Wegen |

- „Arbeiten und Tragen“ gibt es von Anfang an. „Nur Arbeiten“ und „Nur Tragen“ kommen mit der **ersten Werkstatt** (auch Sägewerk, Mühle, Ziegel-Brennerei, Manufaktur oder Eisengießerei).
- Auch bei „Arbeiten und Tragen“ ist das Ziel wählbar (Acker direkt zur Mühle statt in den Vorrat).
- **Vorrat** sind alle Lager zusammen. Abgegeben wird beim nächsten davon, in Siedlungen und Städten wird nur gewohnt (Abschnitt 4k).
- **Bedienung:** Knopf „Leute“, Einwohner antippen, Aufgabe wählen, dann im Tal den Ort antippen (beim Tragen Start und Ziel, passende Orte leuchten). Schneller geht es am Feld selbst mit „+“ und „+ Träger“.
- **Kleiner Stapel:** Vor jedem Feld und jeder Werkstatt ist Platz für **6 Körbe**. Holt niemand etwas ab, steht dort die Arbeit still. Ein Warnzeichen im Tal und ein Satz im Fenster „Leute“ zeigen, wo es hakt.
- **Träger** nehmen **4 Körbe** auf einmal mit. In eine Werkstatt passen Zutaten für **8 Körbe**.
- **Wege zählen:** Ein Feld Weg dauert 17 Minuten, über Straßen und Orte nur halb so lange. So wird wichtig, was neben was steht.

### Essensliste

| Essen | Tempo | Woher |
|---|---|---|
| Nichts (Hunger) | 50 % | |
| Getreide | **70 %** | Acker |
| Brot | **100 %** | Getreidemühle und Bäckerei |
| Festessen (Brot und Bier) | 110 % | dazu das Brauhaus |
| Königsmahl (Brot, Käse und Bier) | 125 % | dazu die Käserei |

- In der Liste legt man fest, **was zuerst gegessen wird**. Brot und Festessen kann man auch abschalten, um sie aufzuheben. Ist das Brot alle, gibt es automatisch Getreide.
- Eine zweite Liste bestimmt, **wer zuerst drankommt**: Träger, Handwerker oder Feldarbeiter.
- Jeder isst 1 Getreide (im Winter 2) oder 1 Brot am Tag. Brot spart im Winter also Vorrat.
- Ein Korb dauert bei 100 % Tempo 50 Minuten. Mit Getreide (70 %) und kurzem Heimweg sind das etwa 2 Stunden je Korb, also so viel wie vor dem Umbau.

### Werkzeugliste

| Werkzeug | Tempo | Woher |
|---|---|---|
| Keins | +0 % | |
| Holzwerkzeug | +10 % | Tischlerei |
| Eisenwerkzeug | +25 % | Schmiede |

- Werkzeug wird nachts verteilt (gleiche Reihenfolge wie beim Essen), nutzt sich ab und hält 7 Arbeitstage (gutes Werkzeug bis zu 10, Abschnitt 4c), so hat die Schmiede immer zu tun.
- Essen und Werkzeug werden **zusammengezählt**, nicht malgenommen. Getreide ohne Werkzeug sind 70 %, Brot mit Eisenwerkzeug 125 %.

### Gold

Den Goldfluss gibt es im Laden ab 700 verdienten Talern. Man wählt, wofür man das Gold nimmt:
- **Münzgießerei:** sofort Taler.
- **Goldschmiede:** Schmuck, dauert länger und bringt mehr.
- **Königsstatue:** großer Bau aus Gold und Ziegeln, nur einmal. Alle arbeiten 5 % schneller, und jede Nacht zieht 1 Einwohner mehr zu.

---

## 4c. Weiterverarbeitung: Rezepte, Güte, Anbauten, Warenbuch

*Wunsch des Nutzers („deutlich besser und komplexer“), gebaut im Dezember 2026. Spielstand Fassung 6.*

**Grundsatz:** Am Anfang bleibt alles so einfach wie vorher. Die Tiefe kommt Stück für Stück mit den Ausbaustufen und dem Forschungsbaum. Eine Werkstatt, an der man nichts einstellt, macht einfach ihr erstes Rezept weiter.

### Neue Rezepte und drei neue Werkstätten

| Werkstatt | ab Stufe | Rezept je Korb (Stufe 1 gerechnet) | Verkauf je Stück |
|---|---|---|---|
| Bäckerei | 2 | 2 Mehl + 2 Milch → 2 Kuchen | 9 |
| Töpferei | 2 | 2 Geschirr + 1 Holzkohle → 2 Feines Geschirr | 11 |
| Tischlerei | 2 | 2 Bretter + 1 Eisen → 2 Fässer | 11 |
| Tischlerei | 3 | 3 Bretter + 1 Eisen → 1 Truhe | 36 |
| Brauhaus | 3 | 3 Getreide + 1 Fass → 3 Fassbier | 10 |
| Woll-Manufaktur | 3 | 2 Tuch + 2 Wolle → 1 Teppich | 30 |
| Schneiderei | 3 | 3 Tuch + 2 Gold → 1 Prachtkleid | 52 |
| Schmiede | 2 | 2 Eisen + 1 Holzkohle → 2 Zahnräder | 14 |
| Schmiede | 3 | 3 Eisen + 2 Holzkohle + 1 Tuch → 1 Rüstung | 66 |
| Goldschmiede | 3 | 2 Gold + 2 Edelsteine + 1 Holzkohle → 1 Diadem | 54 |
| **Käserei** (neu) | 1 | 4 Milch → 2 Käse | 7 |
| **Glashütte** (neu) | 1 | 3 Sand + 1 Holzkohle → 2 Glas | 9 |
| Glashütte | 2 | 2 Glas + 1 Brett → 1 Fenster | 34 |
| **Uhrmacher** (neu) | 1 | 2 Zahnräder + 1 Glas + 1 Gold + 1 Brett → 1 Standuhr | 96 |

**Zweite Ernte:** Weiden geben wahlweise Wolle oder **Milch** (mit der Käserei), Hügelland Lehm oder **Sand** (mit der Glashütte), Gebirge Erz oder **Edelsteine** (mit der Goldschmiede, halb so viel im Korb). Umgeschaltet wird am Feld. Das Bild des Feldes und das Minispiel beim Mithelfen ändern sich mit.

**Wozu das alles?** Käse für das Königsmahl, Zahnräder für die Anbauten, Fenster für die Ausbaustufe 5 und die Kathedrale, der Rest für Markt, Wünsche und die neuen Aufträge des Königs.

### Werkstatt einstellen

Werkstatt antippen, dann „Einstellen“:
- **Produktionsliste:** Jedes Rezept lässt sich an- und ausschalten und nach oben schieben. Gemacht wird das erste, das an ist, gebraucht wird und für das die Zutaten da sind. Fehlt etwas, kommt so lange das nächste dran.
- **Grenze:** „höchstens 10, 25, 50, 100 oder 200“ oder ohne Grenze. Liegt genug im Vorrat, macht die Werkstatt Pause, ganz ohne Warnzeichen, und geht später von selbst weiter.
- **Anbau** ab Stufe 3, immer nur einer je Werkstatt, für 400 Taler und 5 Zahnräder (Wechseln kostet noch einmal so viel): **Schwungrad** (jeder Korb ein Viertel schneller), **Sparkammer** (ein Viertel weniger Zutaten), **Meisterstube** (+25 Güte). Man sieht ihn auch am Gebäude im Tal.

### Güte

Jede hergestellte Ware hat 0 bis 100 Punkte: Einfach, Gut (ab 25), Fein (ab 50), Meisterhaft (ab 80).
- Punkte kommen aus dem **Können** der Leute (6 je Stufe, dazu Fähigkeiten und Eigenschaften, siehe Abschnitt 4e), der Güte der **Zutaten** (40 % davon gehen über), der **Meisterstube** (25) und ganz am Ende aus dem Geschenk zum Rang Reichsfürst (10).
- Im Vorrat steht je Ware der Durchschnitt, es gibt also keine getrennten Stapel.
- Wirkung: Der Markt zahlt bis zu 50 % mehr, der König auch, und Werkzeug hält bis zu 3 Tage länger.

### Warenbuch

Der Knopf „Waren“ (oder ein Tipp auf die Leiste oben) zeigt alle Waren in sechs Gruppen, mit Vorrat, gestern dazugekommen und verbraucht, Güte und einem Punkt: läuft, es fehlt etwas, machst du nicht. Ganz oben stehen die Graphen (Abschnitt 4h), darunter bis zu drei Stellen, an denen es gerade hakt.
Tippt man eine Ware an, sieht man ihre **ganze Kette** vom Rohstoff bis zum fertigen Stück, was 1 Stück insgesamt braucht, was das roh wert wäre, und den **Engpass** in einem Satz mit einem Knopf, der direkt dorthin führt. „Oben anzeigen“ heftet eine Ware an die Leiste. Dort stehen sonst nur noch die Rohstoffe und die wichtigsten Waren.

**Ziele und Ränge dazu:** fünf neue Ziele (Zahnräder, Anbau, Glas, meisterhafte Ware, Standuhr), drei Aufträge als Erzherzog und der Rang Reichsfürst (Abschnitt 6b). Wie es danach weitergeht, steht in Abschnitt 4d.

**Geprüft mit der Simulation** (acht verschiedene Zufälle, je 3 Jahre): Alle bestanden. Die ersten beiden Jahre laufen etwa so schnell wie vorher, im dritten Jahr bringen die langen Ketten deutlich mehr (zusammen 100.000 bis 197.000 Taler bis zum Ende). Alle Prüfungen zu den neuen Regeln stehen in `werkRules()` in `tools/hofsim.mjs`.

---

## 4d. Hofwaren und Meisterwerke

*Wunsch des Nutzers („eine Stufe weiter entwickeln, die Stufe-drei-Sachen noch 1-2 Mal weiter verarbeiten“), gebaut im Dezember 2026. Spielstand Fassung 7.*

**Grundsatz:** Zwei weitere Schritte nach den Waren aus 4c. Sie sind für das späte Spiel gedacht, wenn viel Geld und viele Waren da sind. Fast alles davon **benutzt man selbst**, es ist also mehr als nur teurer zu verkaufen.

### Dritter Schritt: Hofwaren (ab dem Rang Herzog)

| Ware | Werkstatt | Rezept (Stufe 1 gerechnet) | Verkauf | Wozu |
|---|---|---|---|---|
| Kutsche | **Wagnerei** (neu, 1.500 Taler) | 1 Möbel + 2 Zahnräder + 1 Fenster | 160 | wird nachts an Träger verteilt, sie tragen doppelt so viel |
| Festtafel | **Hofausstatter** (neu, 1.800 Taler) | 2 Möbel + 2 Feines Geschirr + 1 Tuch | 115 | Zutat für den Thronsaal |
| Ritterausrüstung | **Waffenkammer** (neu, 2.000 Taler) | 1 Rüstung + 1 Eisenwerkzeug + 1 Kleid | 210 | macht aus einem Einwohner einen Ritter |
| Festbankett | **Hofküche** (neu, 1.500 Taler) | 2 Kuchen + 2 Fassbier + 2 Käse → 4 | 26 | bestes Essen, 140 % Tempo |
| Schatztruhe | Goldschmiede ab Stufe 4 | 1 Truhe + 2 Schmuck | 175 | aufstellen: für immer 20 mehr Platz für jede Ware, höchstens 10 Truhen |
| Krone | Goldschmiede ab Stufe 4 | 1 Diadem + 1 Schmuck + 2 Edelsteine | 185 | Zutat für den Thronsaal, Krönung |

- **Kutschen:** Wer „Nur Tragen“ hat, bekommt nachts eine, solange welche da sind. Bekommt er eine andere Aufgabe, geht sie zurück in den Vorrat. Im Tal sieht man die Kutsche mit Pferd fahren.
- **Ritter:** Eine Räuberbande hat 1 Räuber je 12 Einwohner, mindestens 2. Jeder Ritter vertreibt einen davon, und entsprechend weniger wird gestohlen. Sind es genug Ritter, nimmt die Bande gar nichts mit und lässt 40 Taler je Räuber liegen. Ritter arbeiten tagsüber normal weiter und tragen im Tal Helm und Wappenrock.
- **Platz:** Hofwerkstätten und Meisterwerke dürfen auch am **Rand** stehen, also neben irgendetwas Gebautem. Neben den Siedlungen ist so spät im Spiel meistens nichts mehr frei.
- **Berta** behält von den Luxuswaren, die als Zutat gebraucht werden, immer 30 Stück zurück.

### Vierter Schritt: Meisterwerke (ab dem Rang Erzherzog)

Jedes gibt es nur einmal, sie sind unverkäuflich und brauchen etwa einen ganzen Arbeitstag. Ist eins fertig, meldet es der Herold, und man stellt es über den Laden im Tal auf. Abbauen legt es zurück in den Vorrat.

| Meisterwerk | Werkstatt | Rezept | Wirkung |
|---|---|---|---|
| Turmuhr | Uhrmacher ab Stufe 3 | 1 Standuhr + 2 Zahnräder + 2 Baustoffe | Arbeitsbeginn schon um 7 Uhr |
| Königskutsche | Wagnerei ab Stufe 3 | 1 Kutsche + 1 Prachtkleid + 1 Schmuck | der König zahlt für Wünsche das Dreifache statt das Doppelte |
| Thronsaal | Hofausstatter ab Stufe 3 | 1 Festtafel + 1 Teppich + 1 Krone | jede Nacht 1 Zuzug mehr, nötig für den Rang König |

**Neuer höchster Rang: König.** Aufträge als Reichsfürst: Thronsaal aufstellen, eine Garde aus 8 Rittern, und die Krönung mit 6 Kutschen, 4 Kronen, 120 Festbankett und 50.000 Talern. Als König arbeiten alle 10 % schneller.

**Fenster:** Das Warenbuch hat zwei neue Gruppen (Hofwaren, Meisterwerke). Sehr lange Ketten zeigen nur die letzten Schritte, bei „…“ geht es nach dem Antippen der Zutat weiter. „Aufstellen“ und „Zum Ritter schlagen“ stehen bei der Ware, das zweite auch beim Einwohner und unter „Leute“, „Essen und Ausrüstung“.

**Technik:** Ein Rezept kann in `RECIPES` jetzt auch `rank` (ab welchem Rang), `time` (dauert so viel Mal länger), `bin` (wie viele Körbe Zutaten an die Werkstatt passen) und `one` (gibt es nur einmal) haben. Die Bilder stehen in `src/pixel/hofwerk.js`. Die Prüfungen stehen in `hofRules()` in `tools/hofsim.mjs`.

**Geprüft mit der Simulation** (vier verschiedene Zufälle, je 5 Jahre): Alle bestanden. Die Hofwerkstätten stehen meist um Tag 55 bis 70. Zwei der vier Computer-Fürsten wurden König (Tag 93 und Tag 123), die beiden anderen waren nach 5 Jahren noch Erzherzog. Der Computer spielt dabei nicht besonders geschickt. Am Ende bleiben ihm 276.000 bis 412.000 Taler übrig, für das ganz späte Spiel fehlt also weiterhin etwas, wofür man Geld ausgeben kann. Nach nur 3 Jahren schaffen es nicht alle Zufälle bis zu den Meisterwerken, der feste Prüf-Lauf (Zufall 4711) schon.

---

## 4e. Berufe, Stufen, Fähigkeiten, Eigenschaften

*Wunsch des Nutzers („das Arbeiter-System nochmal mit den Skills überarbeiten“), gebaut im Dezember 2026. Spielstand Fassung 8. Ersetzt die Talente mit drei Sternen.*

**Berufe:** Jede Arbeit gehört zu einem von zwölf Berufen. Holzfäller, Bauer, Lehmstecher, Schäfer, Bergmann, Goldwäscher und Läufer gab es sinngemäß schon. Aus dem einen „Handwerker“ sind fünf geworden: **Koch, Schneider, Schreiner, Schmied und Baumeister** (Ziegel, Töpfe, Glas). Welche Werkstatt zu welchem Beruf gehört, steht in `TRADE`.

**Stufen 1 bis 10:** Wer arbeitet, lernt (Arbeitsminuten je Beruf, `f.xp`, Grenzen in `XP_LEVELS`). Warten zählt nicht.
- Jede Stufe macht 4 % schneller, ganz oben also 40 %. In Werkstätten bringt jede Stufe auch 6 Punkte Güte.
- Jeder hat ein **Talent**: In diesem Beruf beginnt er auf Stufe 2 und lernt anderthalbmal so schnell.
- **Stufe 10 heißt Meister.** Meister tragen im Tal eine goldene Schärpe. Wer im selben Beruf am selben Ort arbeitet, lernt doppelt so schnell.

**Fähigkeiten:** Auf Stufe 5 und 10 sucht man eine von zweien aus (`SKILLS`). Sie gilt nur in diesem Beruf. Umlernen kostet 100 Taler.

| | Stufe 5 (eine von zwei) | Stufe 10 (eine von zwei) |
|---|---|---|
| Felder | jeder achte Korb doppelt, oder ein Fund (Holz: Getreide, Lehm: Erz und Gold: Edelsteine bei jedem zweiten Korb, Berg: Edelsteine bei jedem vierten), oder Arbeit im Winter (Acker und Weide, halbe Körbe) | 20 % schneller, oder alle am Ort 10 % schneller |
| Werkstätten | jeder sechste Korb ohne Zutaten, oder 15 Punkte Güte | jeder sechste Korb doppelt, oder alle am Ort 10 % schneller |
| Läufer | 2 Körbe mehr, oder ein Viertel schneller laufen | 3 Körbe mehr, oder ein Drittel schneller laufen |

**Eigenschaften** (`TRAITS`, jeder hat genau eine): Frühaufsteher, Langschläfer, Vielfraß, Genügsam, Schlaukopf, Gesellig, Flinke Beine, Glückspilz, Sehr genau, Ordentlich.

**Weniger Tipperei:** Im Fenster „Leute“ gibt es den Reiter „Können“. Dort steht, welche Fähigkeiten auf eine Wahl warten. „Alle passend aussuchen lassen“ erledigt alle auf einmal, und mit einem Schalter suchen sich die Leute ihre Fähigkeiten immer selbst aus. **„Alle nach Können verteilen“** lässt alle Aufgaben, wie sie sind, und gibt jede dem, der sie am besten kann. Freie Leute bekommen dabei auch Arbeit. Die Liste lässt sich nach Beruf, Stufe und Name sortieren.

**Alte Spielstände:** Aus 1, 2 und 3 Sternen werden die Stufen 3, 6 und 9. Wer als Handwerker Sterne hatte, bekommt sie im Beruf seiner Werkstatt. Jeder bekommt eine Eigenschaft (`toV8`).

**Technik:** Daten in `src/data/hof.js` (`KINDS`, `TRADE`, `SKILLS`, `TRAITS`), Regeln in `src/logic/hof.js` (`fxOf`, `tempo`, `learnRate`, `sortFolk`, `pickSkill`), Fenster in `src/ui/hofleute.js`, Bilder in `src/pixel/leute.js` (Berufszeichen, Porträts, Hüte). Die Wirkungen stehen als Felder in `fx`: `tempo`, `team`, `more`, `free`, `guete`, `find`, `winter`, `load`, `walk`, `learn`, `eat`, `start`, `wear`. Die festen Prüfungen stehen in `folkRules()` in `tools/hofsim.mjs`.

**Geprüft mit der Simulation** (vier verschiedene Zufälle, je 4 Jahre): Alle bestanden. Das erste Jahr läuft gleich schnell wie vorher. Im zweiten Jahr sind die Einnahmen 30 bis 70 % höher, im vierten etwa anderthalb- bis knapp dreimal so hoch. Die ersten Meister gibt es im dritten Jahr, nach vier Jahren sind es 19 bis 33. Drei der vier Computer-Fürsten wurden König (Tag 77 bis 97).

---

## 4f. Aufgeräumtes Tal

*Wunsch des Nutzers („an der Übersichtlichkeit arbeiten, dass nicht so viele Leute überall stehen“), gebaut im Dezember 2026.*

Ab **21 Einwohnern** (`QUIET_FROM`) zeigt das Spiel nur noch das Wichtigste. An den Regeln ändert sich nichts, es arbeiten weiter alle.

| | Vorher | Aufgeräumt |
|---|---|---|
| Felder | bis zu 3 Leute und wartende Träger | eine Person |
| Werkstätten | Leute vor der Tür | alle arbeiten drinnen, kleine Rauchwolken zeigen, dass gearbeitet wird |
| Wege | alle Träger und Kutschen | höchstens 10, von jeder Art Ort eine Person |
| Schilder an den Häusern | immer | nur, wo noch Platz frei ist |
| Kreis mit dem Fortschritt | an jedem Ort | nur am angetippten Ort |
| Warnzeichen | an jedem Feld | jedes Problem nur einmal, „Vorrat voll“ steht nur noch oben in der Leiste |
| Aufsteigende Zahlen | jeder Korb einzeln | je Ware gesammelt, höchstens eine pro Sekunde |
| Leiste oben | bis zu drei Reihen | die sechs Grundstoffe, Brot, Bier und was man selbst angeheftet hat |

- **Einen Ort antippen** zeigt dort wieder alle Leute, den Fortschritt und ihre Wege.
- Im Menü des Fürstenhofs schaltet „Tal zeigen“ zwischen **Aufgeräumt** und **Alles** um (`h.showAll`).
- **Fenster „Leute“:** Ab 9 Orten werden gleiche zusammengefasst („13-mal Acker“, mit Arbeitern, Trägern und Meistern). Ein Tipp klappt sie auf. „+“ setzt jemanden auf das Feld mit den wenigsten Leuten. Unter „Können“ stehen je Beruf zuerst nur die drei Besten.

**Technik:** `quiet`, `shownFolk` und `mainProblems` in `src/logic/hof.js`, benutzt in `updateDay()`, `updateBar()` und `basketSum()` in `src/ui/hof.js`. Geprüft wird die Auswahl am Ende von `tools/hofsim.mjs`.

---

## 4g. Mehr Platz, neue Leute, Wege und Flussbau

*Wunsch des Nutzers („zwischen den Gebäuden muss mehr Platz sein“, „man soll durch Flussbau auch automatisch transportieren können“, „die Leute sollen auf den Wegen laufen, wenn einer vorhanden ist“). Ausgesucht aus fünf Vorschaubildern: die kleinen knuffigen Leute. Gebaut im Dezember 2026.*

**Platz:** Ein Feld im Fürstenhof ist jetzt 40 Pixel breit statt 24, die Häuser sind gleich groß geblieben. Dazwischen ist Wiese für Wege, Stege und Büsche. Das Tal ist dadurch größer als der Bildschirm, man verschiebt es mit einem Finger. Klassisch und Startbild behalten ihr Maß (`NORMAL` und `HOF` in `src/render/world.js`, umgeschaltet mit `setHof`).

**Leute** (`src/pixel/figuren.js`): großer runder Kopf, kleiner Körper, Hut und Werkzeug je Beruf. Waren trägt man auf dem Kopf, Bretter und Stämme über der Schulter.

**Wege** (`src/logic/hofwege.js`): Alle suchen sich den besten Weg. Straßen sind am günstigsten, danach kommen die Trampelpfade, dann die Wiese. Niemand läuft durch Häuser. Über einen Bach führt von selbst ein kleiner Steg, über den großen Fluss eine Brücke (ohne Brücke watet man langsam hindurch). Los geht es an der Haustür. Die Trampelpfade entstehen von selbst zwischen jedem Ort und der nächsten Abgabestelle.

### Zwei Arten Wasser (Januar 2027)

*Wunsch des Nutzers: „Der Fluss soll kein ganzes Feld einnehmen, mach noch einen kleinen, der zwischen den Gebäuden durch kann und nur maximal 2 Dinge pro Floß transportiert. Der große kann dann mehr für später, an dem großen kann man auch noch ein Wasserrad anschließen, damit kann man dann fortgeschrittene Gebäude antreiben.“*

| | Bach | Großer Fluss |
|---|---|---|
| Ab wann | ab 100 verdienten Talern | Forschungsbaum „Dorf und Hof“, Rang Graf, 20 Wissen |
| Platz | läuft in der Lücke zwischen den Feldern, braucht kein Feld | braucht ganze Felder |
| Preis | erstes Stück 5 Taler, jedes weitere einen halben mehr | erstes Feld 10 Taler, jedes weitere 1 mehr |
| Boote | Kähne mit 2 Körben, frühestens alle 40 Minuten einer | Flöße mit 8 Körben (mit „Große Flöße“ 12), alle 28 Minuten |
| Drüber gehen | Stege entstehen von selbst und kosten nichts | Brücke für 15 Taler und 5 Holz, an Straßen von selbst |
| Bauen am Ufer | nur neben einer Siedlung | auch ohne Siedlung |
| Wasserrad | nein | ja |

**Graben** (Laden, Reiter „Orte“): Mit dem Finger vom Strom links (oder von einem gegrabenen Stück) aus ziehen, das Wasser kommt am nächsten Morgen. Zurückziehen kürzt den Plan. Im Baumodus steht die Zeit. Jedes Haus und jedes Feld direkt am Wasser bekommt von selbst einen Steg. Zugeschüttet wird vom Ende her: Die Hälfte der Taler kommt zurück, bei einem frischen Graben alles. Bach und großer Fluss können sich nicht kreuzen.

**Kähne und Flöße** fahren von selbst, ohne Träger und immer mit der Strömung (weg vom Strom). Sie bringen Waren zur Werkstatt, die sie braucht, sonst zum nächsten Lager. Aus dem Vorrat bringen sie Zutaten zu Werkstätten weiter unten. Ein Teil bleibt dabei immer im Vorrat liegen, damit sie ihn nicht leer fahren. Der beste Aufbau ist also: Felder oben am Wasser, Werkstätten dahinter, Siedlung oder Lager unten. Liegen zwei Orte an beidem, nimmt die Ware den großen Fluss. Einen Korb am Steg zu verladen dauert 15 Minuten.

**Im Spielstand:** Der Bach steht in `h.bach`, nicht im Raster. Der Schlüssel `b3,4` meint die Ecke rechts unten am Feld `3,4`. Großer Fluss sind weiter Felder vom Typ `water` in `h.grid`, ein Wasserrad ist dort `rad: true`.

### Wasserrad, Stahl und Seife

Das **Wasserrad** (Forschung ab Markgraf, 30 Wissen, dann 300 Taler, 20 Bretter und 5 Eisen) steht auf einem Feld vom großen Fluss und treibt alle passenden Werkstätten in den acht Feldern rundherum an. Man sieht ein Seil zu jeder davon und ein Zahnrad an der Wand.

- **25 % schneller:** Getreidemühle, Sägewerk, Papiermühle, Eisengießerei, Schmiede, Weberei (`MILLS`).
- **Laufen nur mit Rad** (`DRIVEN`), im Winter von Hand und halb so schnell:
  - **Hammerwerk** (Herzog, 50 Wissen): 2 Eisen und 1 Holzkohle ergeben 2 Stahl. Ab Stufe 2 wird aus 1 Stahl und 1 Bretter ein Stahlwerkzeug, das beste Werkzeug (40 % Tempo).
  - **Ölmühle** (Herzog, 45 Wissen): 3 Flachs ergeben 2 Leinöl. Ab Stufe 2 werden aus 2 Leinöl und 1 Holzkohle 3 Seifen. Das Badhaus braucht jede Nacht 1 Seife für je 5 Einwohner, dann bringt jede Stufe am nächsten Tag 2 % mehr Tempo für alle.

**Alte Täler** (Fassung 13 des Spielstands): Gegrabene Flüsse bleiben und zählen als großer Fluss, er ist dann schon erforscht. Mühlen, die schon ein Rad hatten, bekommen eins geschenkt.

**Geprüft mit der Simulation** (drei Zufälle, je 4 Jahre): Alle bestanden. Der Anfang ist gleich schnell wie vorher, das erste Wasserrad steht an Tag 56 bis 69, der erste Stahl kommt an Tag 87 bis 94.

**Im Winter ist jedes Wasser zugefroren** (`H.frozen(h)`): keine Boote, Wasserräder stehen still, dafür gehen alle einfach übers Eis. Was beim Zufrieren noch unterwegs ist, kommt in den Vorrat.

Dateien: Regeln fürs Graben `src/logic/hoffluss.js`, Boote und Räder in `src/logic/hof.js`, Bild `src/render/flusslauf.js` und `src/pixel/fluss.js`, Baumodus `src/ui/hofdig.js`.

**Noch offen** (Vorschaubild 5): Weiche (der Fluss teilt sich und man bestimmt, welche Ware wohin fährt) und ein Hafen mit Schiff für den Verkauf. Die Entwürfe dafür liegen im Git-Commit `9d8240d` unter `tools/vorschau/`.

---

## 4h. Ruhigerer Anfang, Umbauen, Ziele und Graphen

*Wunsch des Nutzers („am Anfang nicht zu schnell“, „schöne Graphen mit Statistiken“), gebaut im Januar 2027 als Paket 1 aus [plan/PLAN.md](plan/PLAN.md). Spielstand Fassung 10.*

**Zuzug** (`MOVE_MAX` in `src/data/hof.js`): So viele ziehen höchstens von selbst in einer Nacht zu, nie mehr als Siedlungen da sind. Wirtshaus, Königsstatue, Rathaus, Kathedrale und Thronsaal kommen dazu.

| Rang | Freiherr | Graf | Markgraf | Herzog | Großherzog | Erzherzog | Reichsfürst | König |
|---|---|---|---|---|---|---|---|---|
| je Nacht | 0,5 | 0,75 | 1 | 2 | 2 | 3 | 3 | 4 |

Die Simulation (drei Spiele): an Tag 35 leben 19 bis 24 statt 33 bis 42 Leute im Tal, an Tag 42 dann 36 bis 39 statt 47 bis 52. Die Ränge kommen etwa an denselben Tagen wie vorher, weil die Aufträge dafür weniger Einwohner verlangen.

**Umbauen:** „Versetzen“ gibt es für Landschaften, Gebäude, Orte und Meisterwerke. Es kostet ein Viertel vom Kaufpreis (mindestens 10 Taler), Stufe, Anbau, Vorräte und Leute ziehen mit, gearbeitet wird dort erst am nächsten Morgen (`c.umzug`). Was heute erst gebaut wurde (`c.heute` = so viel bezahlt), gibt es bis zum Abend ganz zurück und zieht umsonst um.

**Ziele:** Die nächsten drei offenen stehen gleichzeitig da (`h.doneGoals`), die Reihenfolge ist egal. Die ganzen Texte stehen im Fenster „König“.

**Schneller:** Unter der Uhr läuft der Tag auf Knopfdruck dreimal so schnell. Das hört von selbst auf: am Feierabend, beim Aufstieg und im kleinen Tal, wenn irgendwo etwas Neues hakt.

**Graphen** (`src/ui/hofgraph.js`, Zahlen aus `H.history` und `H.dayGoods`): Jede Nacht schreibt `note()` den Tag in `h.hist`, höchstens 28 Tage. Balken nach oben ist hergestellt, nach unten verbraucht und verkauft. „Verbraucht“ zählt Werkstätten, Essen, Werkzeug, Bauen und Lieferungen an den König. Man wählt 7, 14 oder 28 Tage, eine Warengruppe oder Taler und Einwohner. Ein Tipp auf einen Tag zeigt die Zahlen und die sechs Waren, bei denen am meisten los war. Jede Ware hat in ihrem Fenster denselben Graphen. Die Farben (`g1` bis `g4` in `look.js`) sind auf Rot-Grün-Schwäche geprüft.

---

## 4i. Roden, Kalender und Feste, Schwung (Januar 2027)

Paket 2 aus dem [Ausbauplan](plan/PLAN.md): etwas, worauf man spart, und jede Woche ein kleines Ziel.

### Roden

Das Tal hat jetzt 20 × 20 Felder. Am Anfang ist davon die Lichtung offen (14 × 14). Drumherum liegen fünf Waldstücke: Hasenwald, Eichenwald, Tannenwald, Mooswald (je 42 Felder) und der Finsterwald in der Ecke (36 Felder, erst wenn daneben gerodet ist). Ab dem Rang Markgraf kann man sie roden, die Reihenfolge ist frei. Der Preis hängt nur davon ab, das wievielte Stück es ist:

| Stück | Taler | Dazu | Leute und Dauer |
|---|---|---|---|
| 1. | 3.000 | 10 Eisenwerkzeug, 40 Bretter | 4 Leute, 3 Tage |
| 2. | 8.000 | 15 Eisenwerkzeug, 80 Bretter | 5 Leute, 4 Tage |
| 3. | 20.000 | 20 Eisenwerkzeug, 40 Baustoffe | 6 Leute, 5 Tage |
| 4. | 45.000 | 30 Eisenwerkzeug, 80 Baustoffe | 8 Leute, 6 Tage |
| 5. | 90.000 | 40 Eisenwerkzeug, 120 Baustoffe | 10 Leute, 7 Tage |

- **Bedienung:** auf den Wald tippen oder im Laden unter „Orte“ auf „Wald roden“. Das Fenster zeigt eine kleine Karte, den Preis und wer mitgeht.
- **Beiseite legen:** Waren kann man vorher schon in Teilen zurücklegen. Sonst würde jede Nacht das Eisenwerkzeug verteilt.
- **Wer geht mit:** erst Leute ohne Arbeit, dann Leute von ruhenden Feldern, dann die mit der kleinsten Stufe. Danach geht jeder von selbst zurück. Nebenbei lernen sie Holzfällen.
- Im Bild fallen die Bäume Stück für Stück, es bleiben Stümpfe und Stämme liegen. Jedes Feld bringt 1 Holz.

**Funde:** In jedem Stück steckt einer, welcher wo liegt, ist in jedem Tal anders. Sie lassen sich nicht versetzen.

| Fund | Wirkung |
|---|---|
| Heiße Quelle | Jede Nacht zieht 1 Einwohner mehr zu, auch im Winter |
| Alte Mine | Ein Gebirge direkt daneben (auch schräg): 2 Erz mehr je Korb |
| Uralte Eiche | Ein Wald direkt daneben: 2 Holz mehr je Korb |
| Verlassenes Kloster | 50 Wissen sofort, jede Nacht 2 dazu |
| Alter Wachturm | Mit 40 Ziegeln repariert stehlen Räuber nur halb so viel |

### Kalender und vier Feste

Am Abend des 7. Tags jeder Jahreszeit feiert das Dorf, das erste Mal im ersten Sommer (Tag 14). Die drei Aufgaben stehen am ersten Morgen der Jahreszeit fest (der Herold sagt sie an), die Mengen richten sich nach den Einwohnern von diesem Morgen. Ein Tipp auf den Kalender unter der Uhr zeigt alles. Abgeben kann man die ganze Woche, auch in Teilen.

| Fest | Aufgaben (je Einwohner) |
|---|---|
| Frühlingsmarkt | Waren für 10 Taler auf dem Marktkarren, drei Waren in der Güte „Gut“, ein halber Kuchen |
| Sommerturnier | ein halbes Bier, ein Zehntel Eisenwerkzeug, drei Sterne beim Ringstechen (3 Versuche) |
| Erntefest | 3 Getreide im Vorrat, ein halbes Brot, ein Viertel Kuchen |
| Wintermarkt | ein Viertel Glas, ein Zehntel Kleid, ein halber Kuchen |

Kann das Tal eine Ware noch nicht herstellen, wird etwas Einfacheres verlangt (Brot, Wolle, Holz oder Getreide).

- **1 Stern:** 3 Tage lang arbeiten alle 10 % schneller. **2 Sterne:** dazu 10 Wissen. **3 Sterne:** dazu ein Geschenk nach Wahl, nämlich neue Einwohner (1 bis 3 je nach Rang, nur mit freien Wohnplätzen), 15 Wissen oder Festschmuck.
- **Ohne Stern** fällt das Fest aus, sonst passiert nichts. Geht man ohne zu feiern schlafen, feiert das Dorf allein.
- **Festschmuck:** Maibaum, Fahnenmast, Dorfbrunnen und Laternenbaum gibt es nur so. Aufstellen und Versetzen kosten nichts. Wer direkt daneben arbeitet, ist 5 % schneller (mehrere Stücke zählen nicht doppelt).
- **Am Abend:** Das Festfenster geht um 18 Uhr von selbst auf. Beim Feiern springt die Uhr auf 20 Uhr, im Dorf hängen Lichterketten, die Leute tanzen, und bei drei Sternen gibt es ein Feuerwerk.
- Marktkarren und Marktfrau Berta lassen liegen, was fürs Fest noch fehlt.

### Schwung beim Mithelfen

Drei Sterne im Minispiel bringen Schwung: Auf diesem Feld arbeiten alle bis zum Abend 25 % schneller. So lohnt sich das Mithelfen auch im großen Tal.

**Geprüft mit der Simulation** (drei verschiedene Zufälle, je 4 Jahre): Alle bestanden. Der Anfang ist gleich ruhig geblieben (10 Einwohner am Tag 28). Das erste Stück ist um Tag 48 bis 53 gerodet, vier bis fünf Stücke bis zum Ende des vierten Jahres. Die meisten Feste im ersten Jahr klappen mit drei Sternen, später sind es eher zwei.

**Im Code:** Regeln `src/logic/hofland.js` und `src/logic/hoffest.js`, Fenster `src/ui/hofland.js` und `src/ui/hoffest.js`, Bilder `src/pixel/funde.js`, der Wald in `src/render/world.js` (`setLand`, `woodItems`), Lichterketten in `drawFest`, Ringstechen in `src/ui/minigame.js`.

## 4j. Forschungsbaum, 15 neue Waren, Entscheidungen und Gunst (Januar 2027)

Paket 3 aus dem [Ausbauplan](plan/PLAN.md): echte Wahl statt drei gerader Ketten. Alle Tabellen mit Preisen stehen dort in den Abschnitten 3.1 bis 3.7.

### Der Laden zeigt nur Freigeschaltetes

Im Laden steht nur, was man schon kaufen darf: Dinge aus dem Forschungsbaum erst, wenn sie erforscht sind, alles andere ab seinem Rang oder ab genug verdienten Talern, Festschmuck erst, wenn man welchen geschenkt bekommen hat. Nichts steht mehr dunkel darin. Am Ende jeder Seite sagt eine Karte (`shopMore` in `src/ui/hof.js`), woher mehr kommt, und führt zum Baum oder zum König. So ist auch am Anfang keine Seite leer.

### Der Baum

- **53 Forschungen in sechs Ästen** (Feld und Küche, Wald und Holz, Wolle und Papier, Lehm und Glas, Berg und Gold, Dorf und Hof) und fünf Reihen. Die Reihen gehen mit dem Rang auf: Anfang, Freiherr, Graf, Markgraf, Herzog.
- **Was es schon gab, kostet Taler**, alles Neue kostet Wissen (zusammen 905).
- **Zehn Weggabelungen:** Man bekommt eins von beiden. Umentscheiden geht, kostet noch einmal gleich viel Wissen und braucht einen zweiten Tipp zur Sicherheit.
- **Chronik:** ab dem Rang Herzog, wenn die Weggabelung „Winter“ entschieden ist. Kapitel kosten 100, 120, 140 Wissen und so weiter. Jedes bringt für immer 10 Platz im Vorrat, 2 % bessere Preise oder 1 Wohnplatz in jeder Stadt.
- **Wissen:** jedes Ziel 2, jeder Rang 15, Schreibstube 2 je Stufe und Nacht, mit Papier 4, je Brille 1 dazu (hält für immer), ein Buch in der Nacht 10, dazu Feste und das Kloster.
- **Bedienung:** Knopf im Laden oder oben auf das Wissen tippen. Links der Baum zum Wischen, rechts (im Hochformat darunter) die Erklärung mit allem, was noch fehlt. Am Laden zeigt eine Zahl, wie viel man gerade erforschen kann.

### Neue Waren

Honig, Flachs und Fisch sind die zweite Ernte von Wald, Acker und Goldfluss. Damit hat jede Landschaft eine. Daraus werden Kerzen, Laternen, Lebkuchen, Met, Räucherfisch, Pasteten, Leinen, Filzstiefel, Papier, Bücher, Brillen und Lauten. Neue Werkstätten: Kerzenzieherei, Räucherei, Papiermühle.

Vieles benutzt das Dorf selbst, der Computer verteilt es jede Nacht:

| Ware | Wirkung |
|---|---|
| Kerzen | 1 je Arbeiter und Abend: Die Werkstatt arbeitet bis 20 Uhr, die teuersten Waren zuerst. Abschalten geht unter „Leute“ oder im Warenbuch |
| Laternen | Ein Träger läuft bis 20 Uhr, hält für immer |
| Filzstiefel | 20 % schneller zu Fuß, nie krank, halten 14 Arbeitstage |
| Räucherfisch | 90 % Tempo, im Winter reicht 1 je Einwohner |
| Met | zählt im Wirtshaus wie 2 Bier |
| Lauten | 3 Stück beim Fest: 2 Tage länger gute Laune |

- **Wasserrad:** steht jetzt als eigenes Bauwerk am großen Fluss, siehe Abschnitt 4g.
- **Feste:** Kerzen, Lebkuchen und Filzstiefel gehören zum Wintermarkt, Pasteten zum Frühlingsmarkt und Met zum Erntefest. Wer sie noch nicht erforscht hat, bekommt die alten Aufgaben.
- **Mithelfen:** eigene Minispiele für Honig, Flachs und Fisch.

### Ereignisse mit zwei Möglichkeiten

| Ereignis | Möglichkeit 1 | Möglichkeit 2 |
|---|---|---|
| Gute Ernte | doppelte Körbe | alle dort lernen dreimal so schnell |
| Sturm | weiterarbeiten | alle Feldleute sammeln heute Sturmholz (etwa so viel, wie sie sonst geerntet hätten) |
| Erkältung | Tee für 5 Taler je Krankem | abwarten, morgen sind 2 andere krank |
| Räuber | Wachen bezahlen | alles über der Grenze zum halben Preis verkaufen |
| Neue Familien | 1 bis 3 Einwohner | 1 Handwerker auf Stufe 4 |
| Wandergeselle (neu) | 100 Taler, bleibt auf Stufe 6 | 10 Wissen |
| Streit unter Nachbarn (neu) | die eine Werkstatt ist 7 Tage 10 % schneller | die andere |
| Prüfer des Königs (neu) | eine feine Ware zeigen: 7 Tage doppelter Preis | nichts zeigen, 1 Herz weniger |

**Gunst des Königs:** 5 Herzen, am Anfang 3. Erfüllter Wunsch plus 1, verpasster minus 1. Ab 4 Herzen zahlt er ein Viertel mehr, bei 0 kommt 14 Tage lang kein Wunsch.

### Alte Täler und ein reparierter Fehler

Alles Gebaute und Freigeschaltete bleibt. Für geschaffte Ziele und Ränge gibt es das Wissen nachträglich (Fassung 12 des Spielstands). Dabei ist ein alter Fehler aufgefallen: Die gebaute Schreibstube hieß im Spielstand noch `bibliothek`, brachte deshalb nachts kein Wissen und ließ sich nicht ausbauen. Das ist repariert, und wer eine hatte, bekommt 30 Wissen dafür.

**Geprüft mit der Simulation** (drei verschiedene Zufälle, je 4 Jahre): Alle bestanden. Der Anfang ist gleich ruhig geblieben (7 bis 8 Einwohner am Tag 14, 10 am Tag 28). Erste Weggabelung an Tag 12 bis 16, alles erforscht an Tag 84 bis 92. Jede Seite jeder Weggabelung wurde mit 6 Zufällen über 3 Jahre verglichen: Keine ist mehr als etwa 6 % besser als die andere.

**Im Code:** Daten `NODES`, `BRANCHES`, `FORKS`, `CHRONIK` in `src/data/hof.js`, Regeln `src/logic/hofbaum.js` (Rezepte immer mit `H.recipesOf(h, id)` holen, weil Weggabelungen sie ändern), Fenster `src/ui/hofbaum.js`, Ereignisse `eventModal` in `src/ui/hof.js`, Wasserrad `wasserrad` in `src/pixel/fluss.js` und `drawWheels` in `src/render/flusslauf.js`, Laternen `lantern` in `src/pixel/figuren.js`.

## 4k. Siedlungen zum Wohnen, Lager für die Waren (Januar 2027)

Vom Nutzer so gewünscht: In Siedlungen und Städten wird nur noch gewohnt und geschlafen. Alle Waren liegen im Lager, und dorthin bringen Leute und Boote alles.

- **Am Anfang** steht schon ein Lager zwischen Wald und Acker. Es fasst 50 von jeder Ware, also genauso viel wie vorher ohne Lager. Jedes weitere Lager und jede Ausbaustufe fasst 50 mehr.
- **Abgeben:** immer im nächsten Lager (`isStore` in `src/logic/hof.js`). Alle Lager sind weiter ein gemeinsamer Vorrat.
- **Platz:** neben einer Siedlung, am großen Fluss oder einfach an einer Straße, dann nimmt es den Feldern keinen Platz weg.
- **Das letzte Lager** kann man nicht abreißen, nur versetzen.
- **Weit weg:** Ist das nächste Lager 4 Felder oder weiter entfernt, steht das im Fenster des Felds.
- **Abends** laufen alle sichtbar nach Hause in ihre Siedlung, morgens von dort zur Arbeit. Das ist nur fürs Auge, an den Arbeitszeiten ändert sich nichts.
- **Alte Täler (Fassung 14)** bekommen ein Lager geschenkt. Wären die Wege sonst deutlich länger als vorher, kommen noch weitere dazu, aber nur wo es sich lohnt (`toV14`, `storeSpot`).
- **Bild:** Stufe 1 und 2 sind jetzt eine Holzscheune mit blauem Dach, ab Stufe 3 bleibt das Lagerhaus aus Stein.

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

## 6b. So ist es gebaut: Ränge, Wünsche, Preise, Ereignisse, Stufenbilder (Dezember 2026)

Die Tabellen in den Abschnitten 5, 6 und 7 sind die große Idee. Das hier ist der **Stand im Spiel** (Zahlen in `src/data/hof.js`: `RANKS`, `WISH_…`, `SAT_…`, `EVENTS`).

**Ränge** (Knopf „König“): Jeder Rang hat drei Aufträge. „Liefern“ gibt ab, was da ist, auch in Teilen.

| Rang | Aufträge | Dafür gibt es (beim Erreichen des Rangs) |
|---|---|---|
| Freiherr | 8 Einwohner, 4 Gebäude, 15 Bretter | Anfang |
| Graf | 18 Einwohner, 2 Wünsche, 40 Brot und 20 Geschirr | 150 Taler, **Marktfrau Berta** (belädt abends den Karren), Marktplatz und Badhaus |
| Markgraf | 1 Stadt, 35 Einwohner, 20 Kleider und 20 Möbel | 500 Taler, **Vogt Konrad** (verteilt jeden Morgen die Freien, im Winter weg von ruhenden Feldern), 4. Tat am Tag, Rathaus |
| Herzog | Königsstatue, 7 Wünsche, 30 Eisenwerkzeug und 20 Schmuck | 1500 Taler, **Handkarren** (Träger nehmen 6 statt 4 Körbe) |
| Großherzog | drei Bauabschnitte der **Kathedrale** (200 Ziegel, 200 Baustoffe, 60 Schmuck, 20 Fenster, 30.000 Taler) | 4000 Taler |
| Erzherzog | 20 Standuhren, 12 Diademe und 25 Prachtkleider, Festmahl (80 Feines Geschirr, 80 Kuchen, 60 Fassbier) | die Kathedrale zum Aufstellen |
| Reichsfürst | Thronsaal, Garde aus 8 Rittern, Krönung (6 Kutschen, 4 Kronen, 120 Festbankett, 50.000 Taler) | 20.000 Taler, **Meister aller Zünfte** (alles Hergestellte ist 10 Punkte besser) |
| König | höchster Rang | alle arbeiten 10 % schneller |

In der Simulation: Graf um Tag 16 bis 20, Markgraf um Tag 35, Herzog um Tag 40, Großherzog um Tag 60 bis 85, Erzherzog ab Tag 70, Reichsfürst Ende des dritten Jahres oder später.

**Wünsche:** Ab Tag 9 schickt der König immer wieder einen Wunsch: eine Ware, die im Tal wirklich hergestellt wird, 8 Tage Zeit, doppelter Preis. Verpasst man ihn, passiert nichts Schlimmes, und schon Geliefertes wird normal bezahlt.

**Neue Gebäude:** Marktplatz (+5 % Preise je Stufe, Preise fallen langsamer), Badhaus (+3 % Tempo je Stufe, niemand wird krank), Rathaus (je Stufe 1 Zuzug mehr und 20 % mehr Lohn für Wünsche), Kathedrale (+10 % Tempo, 2 Zuzug mehr).

**Marktpreise:** Jede Jahreszeit sind ein Rohstoff und zwei Waren gefragt (anderthalbfacher Preis). Dazu jedes Jahr gleich: Wolle im Sommer, Getreide und Brot im Winter. Verkauft man Waren für 60 Taler Grundpreis, fällt ihr Preis um 5 % (nie unter die Hälfte) und erholt sich jede Nacht um 10 %.

**Ereignisse** (ab Tag 4, an etwa jedem dritten Tag, unten links bleibt ein Schild): Gute Ernte (eine Landschaft doppelt), Baumeister (etwas zum halben Preis), Wanderhändler (drei Tauschangebote), neue Familien, Dorffest (Essen spendieren, 3 Tage 10 % schneller), Sturm (Wege dauern anderthalbmal so lange), Erkältung (Badhaus schützt), Räuber (ab Graf: stehlen die Hälfte von allem über der Grenze, Wachen kosten Taler). Der Zufall steckt im Spielstand (`seed`), neu laden ändert also nichts.

**Stufenbilder** (`src/pixel/stufen.js`): Stufe 2 Pflaster, Sockel und Blumen, Stufe 3 ein Stockwerk mehr, Stufe 4 ein Türmchen, Stufe 5 Goldschmuck und Fahne. Lager, Mühle, Marktplatz, Badhaus, Rathaus, Köhlerei und Bauhof haben eigene Bilder je Stufe.

**Leute:** Das Fenster ist nach Orten geordnet, „Freie Leute verteilen“ gibt allen Freien eine Arbeit (erst genug Essen, dann volle Stapel, dann was der König möchte oder am meisten bringt).

**Träger-Lernpartie** (`src/ui/hofcoach.js`): beginnt, sobald sich zum ersten Mal ein Träger lohnt (meist bei 3 Leuten an einem Feld, dann etwa 13 % mehr am Tag). Der Knopf „Träger einsetzen“ erscheint am Feld nur, wenn es sich lohnt.

**Noch nicht gebaut:** die übrigen Verwalter und Regeln aus Abschnitt 5, Roden, Drache, Forschung, Hafen, zweites Tal.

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

*(Erster Entwurf. So ist es gebaut: Abschnitt 4j.)*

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
3. *(gebaut, Abschnitt 6b)* **Markt mit wechselnden Preisen**, Kapitel Freiherr mit Aufträgen.
4. *(gebaut, Abschnitt 6b)* **Gebäude-Stufen 1 bis 5** mit eigenen Bildern, Städte, rote Gebäude, Kapitel Graf.
5. *(Berta, Rathaus und Konrad gebaut, Abschnitt 6b)* **Marktfrau Berta** und das Regel-Fenster, Rathaus, Vogt Konrad.
6. *(gebaut, Abschnitt 6b)* **Ereignisse** (Ereigniskarten aus dem Kartenspiel), Räuber, Wanderhändler.
7. *(gebaut: Werkstätten und Warenketten mit Arbeiter-Menü, Trägern, Essens- und Werkzeugliste, Städte, Abschnitt 4b)* **Forschung**, Werkmeister Jost, Kapitel Markgraf.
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
6. **Hunger:** am nächsten Tag nur 50 % Tempo. *Gut so.*
7. **Tragen:** Alles wird getragen, auch die Ernte. Routen gehen von A nach B, Träger sind die eigenen Einwohner (Abschnitt 4b).
8. **Tempo:** Getreide 70 %, besseres Essen 100 %, Werkzeug macht zusätzlich schneller (Abschnitt 4b).

---

## 15. Durchgesehen: Vorschläge zur Verbesserung (Dezember 2026)

**Stand:** Danach hat sich der Nutzer eine tiefere Weiterverarbeitung gewünscht. Sie ist gebaut (Abschnitt 4c), und beide Fehler unten sind dabei behoben, Geschirr ist etwas teurer und die langen Ketten geben den Talern und der Schreibstube länger einen Sinn. Alles andere in der Liste ist noch offen.

Grundlage: vier simulierte Spiele über je 3 Jahre (gleicher Computer-Spieler, verschiedener Zufall) und ein Durchgang durch alle Fenster. Ein Mensch spielt anders als der Computer, die Richtung sollte aber stimmen.

**Was gut funktioniert:** Der Einstieg mit den Zielen, die Warenketten bis zum fertigen Produkt (Kleider, Möbel, Schmuck), Essen und Werkzeug als Tempo, gemischte Einnahmen (keine Ware bringt mehr als ein Fünftel).

| Beobachtung | Zahlen |
|---|---|
| Flaute im ersten Jahr | Von Tag 15 bis 17 an bleibt es bis Tag 29 bei 10 Einwohnern, in allen vier Spielen |
| Erster Rang dauert zu lange | Graf erst an Tag 19 bis 21, gedacht war etwa Tag 7 (Abschnitt 12) |
| Im Winter fehlt Arbeit | Ab dem zweiten Jahr hat im Winter etwa die Hälfte der Leute nichts zu tun |
| Der Platz ist voll, Taler sind übrig | Nach dem zweiten Jahr sind 0 bis 1 Felder frei. In den letzten zwei Wochen von Jahr 3 wird an 9 bis 12 von 14 Tagen nichts gekauft, 10.000 bis 46.000 Taler liegen herum |
| Der Fähigkeitenbaum endet früh | Alles freigeschaltet an Tag 27 oder 28. Es sind drei gerade Ketten ohne Wahl. Danach ist Wissen (und damit die Schreibstube) wertlos *(behoben, Abschnitt 4j)* |
| Mithelfen verliert seinen Wert | In der ersten Woche etwa die Hälfte der Einnahmen, im dritten Jahr 2 bis 5 % |
| Rohes Erz ist zu gut | Stufe 1, alles direkt nebeneinander: Erz 62 Taler je Einwohner und Tag, Kleider 51, Geschirr 37 (roher Lehm 41), Möbel 31 |

**Fehler (beide behoben):**
- Ist der Vorrat voll, steht am Feld „Es fehlt ein Träger“, auch wenn schon einer da ist (`problems()` in `src/logic/hof.js` prüft zuerst den Stapel).
- Einwohner sammeln Erfahrung für Sterne, auch wenn sie nur warten oder das Feld ruht (`tick()`).

**Vorschläge, in dieser Reihenfolge:**
1. **Kleines Paket:** ~~beide Fehler beheben~~, Winterarbeit für ruhende Felder (Acker: Körbe flechten, Weide: Wolle spinnen), der erste Rang früher, dritte Siedlung günstiger, auch im Winter etwas Zuzug, Geschirr etwas teurer und Erz etwas billiger, ein Knopf zum Vorspulen (der Tag läuft dreimal so schnell, wird aber ganz erlebt). Probiert: Nur günstigere Siedlungen und 1 Zuzug je Winternacht reichen allein nicht (Tag 28: 10 bis 15 statt 10 Einwohner).
2. **Feste und Kalender:** am 7. Tag jeder Jahreszeit ein Fest (Frühlingsmarkt, Ritterturnier, Erntefest, Wintermarkt), auf das man hinarbeitet. Dazu Mithelfen, das mitwächst: 3 Sterne spornen das Feld für den Rest des Tages an.
3. **Roden:** Waldstücke rundherum für Taler und Werkzeug freiräumen, mit Funden. Bringt Platz und gibt den Talern einen Sinn.
4. **Forschung mit echter Wahl:** Mit Wissen eine von zwei Verbesserungen wählen, zum Beispiel Vorratskeller oder Fruchtwechsel. Damit lohnt sich die Schreibstube dauerhaft.
5. **Drache und Ritter:** wie in Abschnitt 7 beschrieben, als großes Ziel nach der Kathedrale.
6. *(gebaut, siehe Abschnitt 4f)* **Leute-Fenster bei vielen Einwohnern:** gleiche Orte zusammenfassen („Acker, 6 Felder, 14 Leute“) und Probleme mit dem echten Grund oben anzeigen.

---

## 16. Zweite Durchsicht und Ausbauplan (Januar 2027)

Grundlage: alle Regeln gelesen, vier simulierte Spiele über 3 Jahre und eins über 6 Jahre, dazu beide Spielstände aus `tools/staende/` und ein Durchgang durch die Fenster.

| Beobachtung | Zahlen |
|---|---|
| Das späte Tal spielt sich selbst | 56 Tage nur schlafen, Berta und Konrad an: aus 21.600 werden 235.000 Taler |
| Taler werden wertlos | Nach 3 Jahren 41.000 bis 90.000 übrig, nach 6 Jahren über eine Million. In den letzten 3 Jahren an 12 von 84 Tagen etwas gekauft |
| Der Fluss ist zu stark | 3 Leute mit Brot am Tag: Fluss 36 Holz bei jedem Abstand, Träger mit Straße 18 bis 22 |
| Zäher Anfang | 5 Einwohner bis Tag 11 bis 17, erster Rang nach 48 bis 63 Minuten |
| Winter | Mit Konrad steht niemand herum (die Zahl aus Abschnitt 15 gilt nur ohne ihn). Ohne Wintervorrat verdient der Computer weniger als die Hälfte, der Winter zählt also |

Der genaue Plan mit allen Zahlen steht in [plan/PLAN.md](plan/PLAN.md): Rund machen, Roden und Feste, Forschungsbaum mit 15 neuen Waren und zehn Weggabelungen, Hafen und Drache. **Paket 1 ist gebaut** (Abschnitt 4h), mit einem ruhigeren statt schnelleren Anfang. **Paket 2 ist gebaut** (Abschnitt 4i), **Paket 3 auch** (Abschnitt 4j).

---

## Anhang: frühere Fassungen

- **Fassung 1:** drei Entwürfe (Lebendiges Tal, Ahnenreihe, Fürstenhof als Klickspiel).
- **Fassung 3, erster Entwurf:** Jahreszeiten als Runden mit Knopf „Jahreszeit beenden“. Auf Wunsch des Nutzers ersetzt durch Tage mit echter Uhrzeit und Licht wie in Stardew Valley.
- **Fassung 2:** Fürstenhof als klassisches Incremental-Spiel mit Echtzeit, Offline-Ertrag, großen Zahlen und zwei Neustart-Ebenen. Verworfen, weil es zu sehr nach Clicker und Idle-Spiel geht.
- Übernommen aus beiden: Laden mit den Gebäuden aus dem Kartenspiel, Nachbarschaft, Verwalter mit Regeln, Forschung, Werkstätten, Drache, Prüfungen des Königs, Sammelbuch, zweites Tal.
