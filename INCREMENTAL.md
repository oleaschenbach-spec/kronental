# Kronental – Konzept „Der Fürstenhof“ (Incremental-Modus), Fassung 2

Stand: Dezember 2026. Diese Fassung richtet das Konzept an der Liste des Nutzers aus, was einen richtig guten Incremental-Modus ausmacht (Kernschleife, Langzeitmotivation, Balancing, Spielgefühl, Bedienung). Was schon gebaut ist, steht in Abschnitt 0. Alle Zahlen sind erste Vorschläge und werden mit der Simulation (`npm run hofsim`) eingestellt.

**Entscheidungen des Nutzers (bisher):**
- Ein **ganz eigener Modus**, unabhängig vom Kartenspiel. Name: **„Der Fürstenhof“**.
- Die **Gebäude aus dem Kartenspiel** bleiben, man **kauft sie im Laden**.
- Man soll **automatisieren** können.
- Bezahlt wird mit **Talern** (manches kostet zusätzlich Rohstoffe).
- Die Einwohner **müssen essen** (Getreide).
- Der **Drache** kommt vor.
- Die **erste Krönung** (erster Neustart mit Belohnung) nach etwa **5 Stunden** Spielzeit.

Offene Fragen an den Nutzer stehen in Abschnitt 18.

---

## Übersicht: die Liste des Nutzers und wo sie im Konzept steht

| Was ein guter Incremental-Modus braucht | Im Fürstenhof | Abschnitt |
|---|---|---|
| Einstieg in 10 Sekunden verständlich | Ein leuchtender Wald mit Tipp-Hand, sonst fast nichts auf dem Bildschirm | 2 |
| Schrittweise Automatik (Arbeiter → Manager → Stratege) | Hand, Einwohner, Verwalter mit Regeln, Autokäufer, Handelsrouten | 4 |
| Synergien zwischen Verbesserungen | Nachbarschaft auf dem Raster, Gebäude-Synergien, Zunftsiegel (Sätze) | 6 |
| Aktiv und passiv lohnt sich | Glocken-Fähigkeiten, Antipp-Ereignisse, Minispiele, aber stetige Produktion | 7 |
| Meilenstein-Sprünge | Stufen 10, 25, 50, 100, 200 bei Landschaften und Gebäuden | 5 |
| Mehrstufiger Neustart mit Belohnung | Krönung (Kronjuwelen), danach Neues Geschlecht (Wappen) | 9 |
| Regeländernde neue Ebenen | Forschung, Werkstätten, Verwalter-Regeln, Hofkarten, zweites Tal | 10 |
| Herausforderungen | 10 Prüfungen des Königs mit dauerhaften Belohnungen | 11 |
| Erfolge mit echtem Nutzen | 60 Erfolge, je +2 % auf alles, dazu ein Sammelbuch | 12 |
| Sauberes Verhältnis Kosten und Ertrag | Feste Formeln, Kosten wachsen schneller als der Ertrag, Sprünge durch Meilensteine | 13 |
| Keine Warte-Wände | Regel: immer eine sinnvolle Entscheidung in Reichweite, wird von der Simulation geprüft | 13 |
| Fairer Offline-Fortschritt | Schon gebaut, wird ausgebaut (Nachtwache, Verwalter arbeiten weiter) | 14 |
| Sanfte Bremsen im späten Spiel | Abnehmende Wirkung ab bestimmten Werten (Softcaps) | 13 |
| Spürbares Feedback | Fliegende Rohstoffe, wachsende Gebäude, Fanfaren bei Meilensteinen | 15 |
| Passender Klang | Leise Klicks, Münzen, Glocken, große Fanfare nur bei großen Momenten | 15 |
| Tempo nach dem Neustart | Die ersten 30 Minuten rasen nach einer Krönung in etwa 2 Minuten durch | 9 |
| Oberfläche erscheint nach und nach | Knöpfe, Reiter und Fenster tauchen erst auf, wenn man sie braucht | 16 |
| Komfort als Belohnung | ×10 kaufen, Max kaufen, Alles ausbauen, Autokäufer werden freigeschaltet | 16 |
| Lesbare Zahlen mit Auswahl | Kurz (1,5 Mio), wissenschaftlich (1,5e6), Buchstaben (1,5 aa) | 16 |
| Statistik und Erklärungen | Hofbuch mit Aufschlüsselung jedes Ertrags, Vorschau vor jedem Kauf | 16 |
| Spielstand sichern und übertragen | Code zum Kopieren oder als Datei, mit Prüfsumme | 16 |

---

## 0. Was schon gebaut ist (erste spielbare Version)

- **Startbild:** „Spielen“ → „Der Fürstenhof“ → „Fortsetzen“ oder „Neu beginnen“. Eigener Spielstand (`kronental.hof`), alle 10 Sekunden und beim Schließen gespeichert.
- **Start:** Lichtung mit Siedlung (3 Einwohner), Wald, Acker, Straße und 30 Getreide. Der Herold erklärt das Wichtigste.
- **Antippen** einer Landschaft erntet und öffnet ein kleines Fenster mit Ertrag und Arbeitern (bis 3 je Landschaft).
- **Einwohner** ernten alle 4 Sekunden 1 Rohstoff und essen 1 Getreide pro Minute. Ohne Getreide arbeiten alle halb so schnell.
- **Markt** (verkaufen gegen Taler), **Laden** mit den Reitern Land, Orte, Gebäude (5 Verdoppler und Befestigtes Lager), steigende Preise, Freischalten nach verdienten Talern.
- **Ausbauen** bis Stufe 10, **10 Ziele** für den Anfang, **Offline-Ertrag** (halb so schnell, höchstens 8 Stunden) mit Zusammenfassung.
- **Simulation** `tools/hofsim.mjs` in `npm run check`.

**Was sich mit Fassung 2 am Gebauten ändert:** Der Anfang wird noch leerer und klarer (Abschnitt 2), Gebäude haben keine Höchststufe 10 mehr, sondern Meilensteine (Abschnitt 5), Landschaften bekommen auch Stufen, Markt und Laden erscheinen erst, wenn man sie braucht (Abschnitt 16).

---

## 1. Die Leitidee: vom Arbeiter zum Strategen

Der Spieler wechselt im Laufe des Spiels dreimal seine Rolle. Jede Rolle hat ihre eigenen Entscheidungen.

| Rolle | Zeit (erster Durchgang) | Was man tut | Was man entscheidet |
|---|---|---|---|
| **Arbeiter** | 0 bis 15 Minuten | Selbst tippen, selbst verkaufen | Was kaufe ich als Nächstes? |
| **Verwalter** | 15 Minuten bis 2 Stunden | Einwohner verteilen, Gebäude klug stellen, Verwalter-Regeln einrichten | Wo stelle ich was hin? Welche Regel spart mir Arbeit? |
| **Stratege** | ab 2 Stunden | Forschung wählen, Warenketten planen, Handelsrouten, Krönung abpassen | Welcher Weg bringt am meisten Kronjuwelen? Wann lohnt die Krönung? |

Grober Zeitplan im ersten Durchgang (wird mit der Simulation eingestellt):

| Spielzeit | Was neu dazukommt |
|---|---|
| 0:00 | Wald antippen |
| 0:30 | Markt erscheint, erster Verkauf |
| 1:00 | Laden erscheint, erster Kauf (ein zweiter Wald) |
| 3:00 | Einwohner auf Felder setzen |
| 10:00 | Erstes Gebäude (Sägewerk), Nachbarschaft entdecken |
| 20:00 | Straße und zweite Siedlung |
| 45:00 | Stadt, Markt-Gebäude, Marktfrau Berta (erster Verwalter) |
| 1:00 h | Kloster, Forschung |
| 1:30 h | Rathaus, Regeln für Verwalter, erste Ereignisse (Räuber, Hirsch) |
| 2:00 h | Werkstätten und Waren |
| 2:30 h | Roden (neue Gebiete), Drache |
| 3:30 h | Hafen und Handelsrouten |
| 4:00 h | Königsstatue, Ruhm wächst schneller |
| 5:00 h | **Erste Krönung möglich** |

---

## 2. Die ersten 10 Sekunden und die ersten 10 Minuten

**Die ersten 10 Sekunden** (ohne Text-Erklärung verständlich):
- Auf dem Bildschirm ist nur das kleine Dorf, ein **Wald, der sanft golden pulsiert**, und eine kleine **Pixel-Hand**, die darauf tippt.
- Oben steht nur ein einziges Feld: **Holz 0**.
- Jeder Tipp lässt ein Holzscheit aus dem Wald in die Leiste fliegen, die Zahl springt hoch.
- Bei 10 Holz schiebt sich unten der **Markt-Knopf** herein (mit kleinem Glanz). Ein Tipp darauf verkauft alles, die **Taler** erscheinen oben.
- Bei 20 Talern erscheint der **Laden** mit genau einem Angebot: „Zweiter Wald, 20 Taler“.

So versteht man ohne Lesen: tippen → Holz → verkaufen → Taler → kaufen → mehr Holz.

**Die ersten 10 Minuten:** Der Herold meldet sich erst, wenn etwas Neues kommt, und dann mit **höchstens zwei Sätzen** (zum Beispiel beim ersten Einwohner: „Deine Leute wollen arbeiten. Zieh sie auf ein Feld.“). Die 10 Ziele unten links bleiben, sind aber kürzer formuliert.

---

## 3. Rohstoffe und Währungen

Alles erscheint erst, wenn man es zum ersten Mal hat.

| Name | Woher | Wofür | Erscheint |
|---|---|---|---|
| Holz, Getreide | Wald, Acker | Bauen, Essen, Verkaufen | sofort |
| Lehm, Wolle, Erz | Hügel, Weide, Gebirge | Bauen, Verkaufen | mit der ersten Landschaft |
| Gold | Goldfluss, Funde | Münzgießerei, besondere Käufe | ab etwa 2 Stunden |
| **Taler** | Markt, Handelsrouten | Hauptwährung im Laden | ab dem ersten Verkauf |
| **Einwohner** | Siedlungen, Städte, Burgen | Arbeiten auf Feldern und in Werkstätten | ab dem ersten Kauf |
| **Waren** (Bretter, Ziegel, Tuch, Mehl, Brot, Eisen, Werkzeug) | Werkstätten | Große Gebäude, teurer Verkauf | ab 2 Stunden |
| **Wissen** | Kloster, Bibliothek | Forschung | ab 1 Stunde |
| **Ruhm** | verdiente Taler, Meilensteine, Statue, Drache, Aufträge | bestimmt die Kronjuwelen | ab 1 Stunde |
| **Kronjuwelen** | Krönung | Schatzkammer, dauerhafte Boni | nach der ersten Krönung |
| **Wappen** | Neues Geschlecht | Stammbaum, neue Systeme | nach etwa 10 Krönungen |

---

## 4. Automatik in fünf Stufen

Jede Stufe nimmt eine Arbeit ab und gibt eine größere Entscheidung dafür.

1. **Von Hand:** tippen, verkaufen, kaufen.
2. **Einwohner:** Leute auf Landschaften setzen, sie ernten von selbst. (gebaut)
3. **Verwalter mit Regeln** (ab dem Rathaus): Regeln zum Antippen, ohne Programmieren:
   > **Wenn** [Holz] **über** [200] **dann** [verkaufe] [die Hälfte]

   | Verwalter | Kommt mit | Kann |
   |---|---|---|
   | Marktfrau Berta | Markt-Gebäude | verkauft nach Regeln (erste Automatik, sehr früh) |
   | Vogt Konrad | Rathaus | setzt Arbeiter um, verteilt neue Einwohner von selbst |
   | Werkmeister Jost | erste Werkstatt | steuert, was die Werkstätten herstellen |
   | Kämmerin Ida | Handelskontor | **Autokäufer**: kauft Landschaften und Ausbaustufen nach Regeln |
   | Hauptmann Ulf | Schmiede | stellt Ritter auf, fängt Räuber, wehrt den Drachen ab |

4. **Autokäufer:** Kämmerin Ida kauft, was man ihr erlaubt („Baue jede Ausbaustufe, die weniger als 10 % meiner Taler kostet“). Das ist die große Komfort-Belohnung im ersten Durchgang.
5. **Handelsrouten und Strategie:** Schiffe und Karawanen verkaufen dauerhaft. Man plant nur noch Forschung, Warenketten, Roden und den Zeitpunkt der Krönung.

Verwalter **behalten ihre Regeln über die Krönung hinaus** (Schatzkammer, Abschnitt 9). Der zweite Durchgang fühlt sich dadurch sofort schneller an.

---

## 5. Stufen und Meilenstein-Sprünge

**Neu:** Landschaften und Gebäude haben **Stufen ohne festes Ende**. Jede Stufe bringt etwas, die **Meilensteine** bringen große Sprünge und neue Eigenschaften. An Meilensteinen ändert sich auch das Bild in der Welt.

**Kosten je Stufe:** Startpreis × 1,12 hoch Stufe (jede Stufe 12 % teurer).

**Landschaften** (zum Beispiel Wald):

| Stufe | Wirkung |
|---|---|
| jede Stufe | +10 % Ertrag |
| 10 | **+1 Arbeiterplatz** (4 statt 3), Bild: dichterer Wald |
| 25 | **Ertrag ×2** |
| 50 | **Ertrag ×2**, Bild: Wald mit Holzfällerhütte und Holzstapeln |
| 100 | **Ertrag ×3** und eine **Besonderheit**: Wald findet ab und zu Gold, Acker spart Essen, Gebirge findet Edelsteine (seltene Ware) |
| 200 | **Ertrag ×5**, Bild: uralter Riesenwald, Acker mit Windmühle |

**Gebäude** (zum Beispiel Sägewerk):

| Stufe | Wirkung |
|---|---|
| jede Stufe | Verdoppler-Wirkung +25 % |
| 10 | Wirkt auf Wälder **bis 2 Felder** entfernt |
| 25 | Wird zur **Werkstatt** (Holz → Bretter) |
| 50 | Werkstatt ×2, Bild mit Wasserrad |
| 100 | Alle Wälder im ganzen Tal +10 % |

**Befestigtes Lager:** jede Stufe +100 Platz, Stufe 10 Räuber stehlen nichts mehr, Stufe 25 Lager ×2, Stufe 50 Waren verderben nie.

---

## 6. Synergien (Dinge, die sich gegenseitig verstärken)

**1. Nachbarschaft auf dem Raster** (gebaut, wird erweitert): Verdoppler wirken auf die Landschaften daneben. Bevor man etwas hinstellt, zeigt eine Vorschau, was es an diesem Platz bringt.

**2. Gebäude-Synergien** (stehen auf dem Gebäude, damit man sie entdeckt):
- **Getreidemühle:** Einwohner essen 2 % weniger je Mühle (höchstens 40 %).
- **Woll-Manufaktur:** +1 % Wolle für jede Weide im ganzen Tal.
- **Schmiede:** jedes Gebirge +5 % je Ritter.
- **Markt:** Verkaufspreise +1 % je Handelsflotte, jede Handelsflotte verkauft ihren Rohstoff +10 % teurer je Markt-Stufe.
- **Kloster:** +1 Wissen pro 10 Einwohner. **Bibliothek:** Forschung +5 % je Kloster.
- **Kirche:** +1 Einwohner je 2 Siedlungen im Umkreis.
- **Rathaus:** jeder Verwalter arbeitet 5 % schneller je Rathaus-Stufe.
- **Königsstatue:** +1 % Ruhm für jedes Gebäude ab Stufe 25.
- **Ritter:** jeder Ritter +2 % Taler aus Turnieren und +1 Stärke gegen den Drachen.

**3. Zunftsiegel (Sätze):** Wer eine Gruppe vollständig hat, bekommt einen großen Bonus. Das lädt zum Sammeln ein.
- *Alle fünf Verdoppler gebaut:* alle Verdoppler ×1,5.
- *Alle sechs Handelsflotten:* Fernhandel freigeschaltet, alle Preise +25 %.
- *Alle acht Ritter:* jedes Turnier bringt doppelt.
- *Jede Landschaft mindestens Stufe 25:* alle Landschaften ×2.

---

## 7. Aktiv und passiv spielen

Beides lohnt sich. Aktives Spielen soll **höchstens etwa doppelt** so schnell sein, damit Spieler, die nur ab und zu reinschauen, nicht abgehängt werden.

**Passiv:** Einwohner, Verwalter, Handelsrouten, Offline-Ertrag.

**Aktiv:**
- **Tippen** bleibt nützlich: Forschung „Kräftige Hände“ lässt jeden Tipp 1 % des Ertrags pro Sekunde bringen.
- **Drei Glocken** (Fähigkeiten mit Wartezeit, oben am Rand als kleine Glocken):
  - *Erntefest:* 60 Sekunden alle Ernten ×3, dann 15 Minuten warten.
  - *Markttag:* 5 Minuten Verkaufspreise ×2, dann 30 Minuten warten.
  - *Fleißige Hände:* 30 Sekunden trifft jeder Tipp alle Landschaften, dann 10 Minuten warten.
- **Ereignisse zum Antippen:** Räuber (Beute fallen lassen), goldener Hirsch (60 Sekunden alles doppelt), Wanderhändler (Angebote für 60 Sekunden).
- **Minispiele:**
  - *Ritterturnier:* einmal pro Stunde. Man tippt im richtigen Moment (wenn die Lanze im goldenen Bereich ist). Belohnung nach Treffern und Ritterstärke.
  - *Drachenabwehr:* der Drache greift an, man tippt auf seine Feuerbälle, bevor sie landen. Je stärker die Ritter, desto langsamer die Feuerbälle.
- **Königsaufträge:** alle 30 Minuten ein Auftrag mit Frist („300 Ziegel in 20 Minuten“), Belohnung Ruhm oder Kronjuwelen-Splitter.

---

## 8. Ereignisse und der Drache

| Ereignis | Wann | Was passiert | Schutz und Gegenmittel |
|---|---|---|---|
| Räuber | ab 1:30 h, ab und zu | laufen zu einem Lager, stehlen 5 % eines Rohstoffs | antippen, Befestigtes Lager, Hauptmann Ulf |
| Goldener Hirsch | selten | 60 Sekunden alles doppelt | antippen |
| Wanderhändler | alle 30 Minuten | 3 besondere Angebote | kaufen oder nicht |
| Seuche | selten, ab Städten | Landschaften an einer Stadt ernten 5 Minuten nichts | Badhaus, Wasserversorgung |
| Jahreszeiten | ein Jahr = 1 Stunde | Frühling Weiden, Sommer Gold, Herbst Äcker, Winter Wälder doppelt, im Winter ruhen Äcker | Burgküche, Vorräte |
| **Glutwurm, der Drache** | ab 2:30 h, jede Stunde | Leiste zeigt, wann er kommt. Ritterstärke gegen Drachenstärke (oder Minispiel) | gewonnen: Drachenschuppen und Ruhm. Verloren: eine Landschaft brennt 10 Minuten. Wasserversorgung löscht schneller |

Offline passieren Räuber und Drache auch, aber man verliert **höchstens die Hälfte** von dem, was in der Zeit geerntet wurde, und der Herold sagt genau, was passiert ist.

---

## 9. Neustart mit Belohnung in zwei Ebenen

### Ebene 1: Die Krönung (Kronjuwelen)
- Möglich ab **1.000 Ruhm** (etwa 5 Stunden im ersten Durchgang).
- Ruhm kommt vor allem aus den verdienten Talern (Ruhm = Wurzel aus verdienten Talern geteilt durch 1.000, plus Meilensteine, Statue, Drache und Aufträge).
- **Kronjuwelen** = Wurzel aus (Ruhm / 100), abgerundet. Erste Krönung also etwa 3, bei 10.000 Ruhm 10.
- Jedes Kronjuwel: **+10 % auf alle Erträge** (ab 100 Juwelen schwächer, siehe Softcaps).
- Ein Knopf zeigt jederzeit: „Krönung jetzt: +4 Kronjuwelen“. So entscheidet man selbst, wann es sich lohnt.
- **Schatzkammer** (Laden für Kronjuwelen, ein kleiner Baum mit drei Ästen):
  - *Erbe:* Start mit Taler, Start mit einer Stadt, Ziele bleiben geschafft, Verwalter behalten ihre Regeln, Forschung bleibt zur Hälfte.
  - *Reichtum:* Markt +25 %, Lager ×2, Offline 12 statt 8 Stunden.
  - *Macht:* Glocken warten kürzer, Drache schwächer, Ritter stärker.
- **Tempo nach der Krönung:** Durch „Erbe“ rasen die ersten 30 Minuten in etwa **2 Minuten** durch. Die zweite Krönung kommt nach etwa 3 Stunden, ab der fünften nach etwa 1 Stunde.
- **Titel** steigen mit jeder Krönung: Herzog, Großherzog, König, Kaiser. Jeder Titel schaltet etwas frei (siehe Abschnitt 10).

### Ebene 2: Neues Geschlecht (Wappen)
- Möglich ab dem Titel **Kaiser** (etwa 10 Krönungen, rund 25 bis 30 Stunden Spielzeit).
- Alles wird zurückgesetzt, auch Kronjuwelen und Schatzkammer. Dafür gibt es **Wappen**.
- Wappen öffnen **ganz neue Systeme** (Paradigmenwechsel):
  - **Zweites Tal (Küste):** ein zweites Tal mit eigenen Landschaften (Fischgründe, Salzwiesen, Weinberge), das **gleichzeitig** läuft. Beide Täler handeln über eine Straße miteinander. Man verwaltet jetzt zwei Produktionsketten.
  - **Burgen** und die violetten Gebäude.
  - **Ahnengalerie:** jede Generation bekommt ein eigenes Pixel-Porträt mit Beinamen („Agnes die Reiche“) und einen bleibenden Bonus.
- Die Wappen-Boni sind so stark, dass die Krönungen danach in Minuten kommen.

**Ausblick Ebene 3 (später):** „Das Königreich“ mit mehreren Tälern und Gesandten. Erst bauen, wenn Ebene 2 Spaß macht.

---

## 10. Neue Ebenen, die die Regeln ändern

| Ebene | Kommt mit | Was sich ändert |
|---|---|---|
| **Nachbarschaft** | erstes Gebäude | Platzierung wird zum Rätsel |
| **Forschung** | Kloster (1 h) | Baum mit 4 Ästen: Handwerk, Verwaltung, Handel, Wehr |
| **Verwalter-Regeln** | Rathaus (1:30 h) | man baut die eigene Automatik zusammen |
| **Werkstätten und Waren** | Sägewerk Stufe 25 (2 h) | Warenketten: Getreide → Mehl → Brot, Erz → Eisen → Werkzeug |
| **Roden** | 2:30 h | das Tal wird größer (Ringe wie im wachsenden Tal), mit Funden |
| **Handelsrouten** | Hafen (3:30 h) | dauerhafte Verkäufe mit eigenem Ziel und Preis |
| **Hofkarten** | Titel Großherzog (2. Krönung) | die gelben Karten aus dem Kartenspiel werden zu Fähigkeiten: 5 Plätze im Hofstaat, jede Krönung bringt eine neue Karte (Alchimist: nächste Ernte ×10, Kundschafter: nächstes Gebiet selbst wählen, Spion: Wanderhändler kommt sofort ...) |
| **Prüfungen des Königs** | Titel König (3. Krönung) | Herausforderungen, siehe Abschnitt 11 |
| **Zweites Tal, Burgen, Ahnengalerie** | Neues Geschlecht | zwei Täler gleichzeitig |

---

## 11. Prüfungen des Königs (Herausforderungen)

Ein besonderer Durchgang mit Einschränkung. Man startet ihn statt einer normalen Krönung und muss ein Ziel erreichen (meist eine bestimmte Menge Ruhm). Die Belohnung bleibt für immer.

| Prüfung | Einschränkung | Belohnung |
|---|---|---|
| Hungerwinter | Äcker ernten halb so viel | Einwohner essen für immer 20 % weniger |
| Ohne Markt | kein Markt, nur Handelsflotten und Routen verkaufen | Handelsflotten von Anfang an |
| Steinzeit | keine Verdoppler | Verdoppler wirken auf 1 Feld weiter |
| Teure Zeiten | Preise steigen doppelt so schnell | Preise steigen für immer 1 % langsamer |
| Kleine Lichtung | kein Roden | +2 Bauplätze an jeder Siedlung |
| Drachenjahr | Drache alle 10 Minuten | Ritter für immer doppelt so stark |
| Faule Hände | kein Tippen | Einwohner arbeiten 25 % schneller |
| Eiserne Ordnung | keine Verwalter | ein Verwalter-Regelplatz mehr |
| Ewiger Winter | immer Winter | Jahreszeiten-Boni doppelt |
| Bettelfürst | Start ohne Erbe und Schatzkammer | +1 Kronjuwel bei jeder Krönung |

---

## 12. Erfolge und Sammelbuch

- **60 Erfolge** nur für den Fürstenhof (eigene Liste, die Medaillen des Kartenspiels bleiben getrennt). Jeder bringt **+2 % auf alle Erträge**, das steht direkt dabei.
- Gruppen: Ernte (100 bis 1 Mrd Holz ...), Bauen (erste Stadt, 10 Gebäude auf Stufe 50 ...), Verwaltung (erste Regel, 20 Regeln ...), Abenteuer (Drache 10-mal besiegt, 50 Räuber gefangen ...), Krönung (erste Krönung, Kaiser ...), versteckte Erfolge (Wald genau auf Stufe 77, eine Stunde nur getippt ...).
- **Sammelbuch:** seltene Funde beim Roden und vom Drachen (alte Krone, Großmutters Spinnrad, Drachenzahn ...). Jedes Stück hat einen kleinen bleibenden Bonus und ein eigenes Pixel-Bild.

---

## 13. Balancing und Rechnung

**Grundregeln:**
- **Kosten wachsen exponentiell** (jedes Stück 12 bis 20 % teurer).
- **Ertrag wächst langsamer** (mehr Stück, mehr Stufen), aber **Meilensteine und Synergien** bringen Sprünge. Das gibt das typische Gefühl: kurz warten, dann plötzlich ein Durchbruch.
- **Ertrag** = Basis × Arbeiter × Stufen-Bonus × Meilensteine × Nachbarschaft × Synergien × Erfolge × Kronjuwelen × Wappen. Genau diese Aufschlüsselung zeigt das Hofbuch (Abschnitt 16).

**Keine Warte-Wände:**
- Regel: Es gibt **immer** mindestens eine sinnvolle Entscheidung innerhalb von etwa 2 Minuten (erste Stunde) bzw. 10 Minuten (später): eine Ausbaustufe, ein Auftrag, eine Glocke, eine Regel, ein Platz zum Umbauen.
- Die Simulation misst die **längste Pause zwischen zwei sinnvollen Käufen** und schlägt fehl, wenn sie zu lang ist.
- Kurz vor der Krönung wird es bewusst etwas langsamer, damit sich die Krönung lohnt. Die Krönungs-Anzeige zeigt dann deutlich „Jetzt lohnt es sich“.

**Sanfte Bremsen (Softcaps):**
- Mehrere Verdoppler an derselben Landschaft: der zweite zählt nur halb, der dritte ein Viertel.
- Kronjuwelen über 100: jedes weitere zählt weniger (Wurzel).
- Gesamt-Multiplikator über 1 Million: wächst nur noch mit der Wurzel weiter.
- Das Lager ist eine natürliche Grenze, die man mit Ausbau verschiebt.

**Zahlen-Ziele für die Simulation:** erste Krönung nach 4,5 bis 5,5 Stunden mit einem vernünftig spielenden Computer, keine Pause über 10 Minuten, nichts wird größer als etwa 1e100 (damit die normalen Zahlen des Computers reichen).

---

## 14. Offline-Fortschritt

- Schon gebaut: Nachrechnen beim Öffnen, halb so schnell, höchstens 8 Stunden, Zusammenfassung vom Herold.
- **Neu:**
  - **Nachtwache** (Forschung und Schatzkammer): Offline-Ertrag bis 100 %, bis 24 Stunden.
  - **Verwalter arbeiten offline weiter** (verkaufen, kaufen, verteilen). Wer gute Regeln hat, kommt zu einem gut verwalteten Tal zurück.
  - Die Zusammenfassung zeigt auch, was die Verwalter getan haben, ob Räuber oder Drache da waren und wie viel Ruhm dazukam.
  - **Glocken laden offline auf**, damit man beim Zurückkommen gleich etwas zu tun hat.

---

## 15. Spielgefühl: Bild und Klang

**Bild:**
- Rohstoffe **fliegen** beim Tippen und Ernten in die Leiste oben, die Zahl hüpft kurz.
- Jede Landschaft hat einen kleinen **Erntebalken**, der sich füllt.
- Gebäude und Landschaften **wechseln ihr Bild** an Meilensteinen (Abschnitt 5), das Dorf wächst sichtbar.
- **Einwohner laufen** zwischen Feld und Dorf (höchstens 30 Figuren, der Rest wird angedeutet), Wagen fahren über die Straßen, Rauch steigt auf.
- Meilensteine: **goldenes Funkeln** und ein kurzes Banner („Wald Stufe 25: Ertrag ×2!“).
- Krönung: Krone schwebt herab, Wolken ziehen zu, das Tal taucht frisch auf.

**Klang** (alles im Code erzeugt, wie im übrigen Spiel):
- Tippen: leises Holzklopfen, je Rohstoff etwas anders (Holz, Stein, Wolle).
- Verkaufen: Münzen. Kaufen: Bauklopfen.
- Meilenstein: kleines Glockenspiel. Krönung: große Fanfare.
- Nie nervig: schnelle Wiederholungen werden leiser, Klänge und Musik getrennt abschaltbar (gibt es schon).

---

## 16. Bedienung und Komfort

**Oberfläche erscheint nach und nach:**

| Teil | Erscheint |
|---|---|
| Holz-Anzeige, pulsierender Wald | sofort |
| Markt-Knopf | bei 10 Holz |
| Taler, Laden (nur Reiter „Land“) | beim ersten Verkauf |
| Einwohner-Anzeige | beim ersten Kauf |
| Ziele unten links | nach dem ersten Kauf |
| Reiter „Gebäude“, „Orte“ | ab 60 bzw. 300 verdienten Talern |
| Hofbuch (Statistik) | ab 1.000 verdienten Talern |
| Verwalter-Fenster | mit Marktfrau Berta |
| Gelehrtenstube | mit dem Kloster |
| Glocken | mit der ersten Forschung „Hofglocken“ |
| Krönungs-Anzeige | ab 100 Ruhm |
| Schatzkammer, Hofkarten, Prüfungen | nach der ersten, zweiten, dritten Krönung |

**Komfort als Belohnung:**
- *×10 kaufen* (Ziel 6), *Max kaufen* (Forschung), *Alles ausbauen* (Rathaus Stufe 10)
- *Automatisch verkaufen* (Marktfrau Berta), *Autokäufer* (Kämmerin Ida), *Arbeiter automatisch verteilen* (Vogt Konrad)
- *Schnellreise* zu einem Gebäude über das Hofbuch, *Lesezeichen* für Lieblingsplätze in großen Tälern

**Zahlenformat** (Einstellungen, erscheint ab 1 Million):
- *Kurz* (Standard): 999, 1,5 Tsd, 3,4 Mio, 12 Mrd, 1,5 Bio, danach Buchstaben
- *Wissenschaftlich:* 1,5e6
- *Buchstaben:* 1,5 a, 1,5 b ... 1,5 aa

**Erklärungen und Statistik (Hofbuch):**
- Jeder Rohstoff antippbar: „Holz: 0,25 pro Arbeiter × 12 Arbeiter × Stufen ×3,2 × Sägewerke ×2,5 × Erfolge ×1,3 × Kronjuwelen ×1,4 = 1.310 pro Minute.“
- Vor jedem Kauf und jeder Stufe: „+120 Holz pro Minute (+9 %)“ und wie lange es dauert, bis sich das bezahlt macht.
- Rekorde: schnellste Krönung, meiste Taler pro Minute, Spielzeit, Krönungen, Prüfungen.

**Spielstand sichern und übertragen** (Menü → „Spielstand sichern“):
- *Als Code:* ein langer Text, den man kopiert (zum Beispiel in eine Notiz) und auf einem anderen Gerät bei „Spielstand laden“ einfügt.
- *Als Datei:* eine kleine Datei zum Speichern in „Dateien“ auf dem iPad.
- Eine **Prüfsumme** erkennt Tippfehler oder kaputte Codes, bevor etwas überschrieben wird. Vor dem Laden fragt das Spiel nach.
- Erinnerung (abschaltbar): einmal pro Woche „Magst du deinen Fürstenhof sichern?“.

---

## 17. Technik und Bauschritte

**Technik:**
- Regeln weiter in `src/logic/hof.js` (ohne Grafik, ohne DOM), Daten in `src/data/hof.js`, Bildschirm in `src/ui/hof.js`. Mit wachsendem Umfang aufteilen (zum Beispiel `hof/stufen.js`, `hof/verwalter.js`, `hof/krone.js`).
- Zahlen: Die normalen Zahlen des Computers reichen bis etwa 1e308. Die Softcaps halten alles unter etwa 1e100, damit braucht es keine Zusatz-Bibliothek.
- Spielstand mit Versionsnummer. Ändert sich der Aufbau, wird der alte Stand **umgewandelt statt gelöscht** (bei so langen Spielen wichtig).
- Simulation: ein Computer spielt den ersten Durchgang bis zur Krönung und mehrere Krönungen hintereinander. Prüft Tempo, Pausen und dass nichts kaputtgeht.

**Bauschritte** (jeder für sich spielbar):
1. **Neuer Anfang:** pulsierender Wald, Oberfläche erscheint nach und nach, kürzere Texte, fliegende Rohstoffe.
2. **Stufen und Meilensteine** für Landschaften und Gebäude, Vorschau vor dem Kauf, ×10 kaufen.
3. **Städte, rote Gebäude, Marktfrau Berta** mit Regel-Fenster (erste Automatik).
4. **Hofbuch** mit Aufschlüsselung, Zahlenformat, Spielstand sichern und laden.
5. **Forschung**, Glocken, Synergien auf den Gebäuden.
6. **Werkstätten und Waren**, Vogt Konrad, Werkmeister Jost.
7. **Ereignisse:** Räuber, Hirsch, Wanderhändler, Seuche, Jahreszeiten, Königsaufträge.
8. **Roden**, Drache mit Minispiel, Hauptmann Ulf, Ritterturnier.
9. **Hafen, Handelsrouten**, Kämmerin Ida (Autokäufer), Zunftsiegel.
10. **Erfolge** mit Bonus und Sammelbuch.
11. **Krönung**, Schatzkammer, Titel. Danach das Tempo auf 5 Stunden einstellen.
12. **Hofkarten** und **Prüfungen des Königs**.
13. **Neues Geschlecht:** zweites Tal, Burgen, Ahnengalerie.

---

## 18. Offene Fragen an den Nutzer

1. **Stufen ohne Ende mit Meilensteinen** (Abschnitt 5) statt Höchststufe 10. Einverstanden?
2. **Zweite Ebene „Neues Geschlecht“ mit zweitem Tal** (Abschnitt 9): Gefällt dir die Idee mit zwei Tälern gleichzeitig, oder lieber etwas anderes (zum Beispiel nur Burgen und Ahnengalerie)?
3. **Minispiele** (Ritterturnier, Drachenabwehr): rein freiwillig für Bonus, oder soll der Drache auch ohne Minispiel abgewehrt werden können (nur über Ritterstärke)? Vorschlag: beides, das Minispiel bringt mehr.
4. **Hofkarten** (gelbe Karten als Fähigkeiten): passt das, oder soll der Fürstenhof ganz ohne Karten auskommen?
5. **Wie viel schneller darf aktives Spielen sein?** Vorschlag: höchstens etwa doppelt so schnell wie nur passiv.
6. **Neuer Anfang:** Soll der jetzige Spielstand beim Umbau erhalten bleiben (wird umgewandelt), oder darf er neu beginnen? Vorschlag: erhalten.

---

## Anhang: frühere Ideen

Vorher gab es drei Entwürfe (Lebendiges Tal, Ahnenreihe, Fürstenhof). Gewählt wurde ein eigener Modus. Übernommen sind daraus Offline-Ertrag, Verwalter, Königsaufträge, die Ahnengalerie (jetzt in Ebene 2) und das Klickspiel mit Krönung als Grundlage.
