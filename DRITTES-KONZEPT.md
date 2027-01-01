# Aethercore, drittes Konzept: Entwickeln, Ziehen, Wind

Entwurf vom 31.12.2026, ergänzt am 01.01.2027 um Monster und Hort (Abschnitt 8) und **Frithjofs Antworten** (Abschnitt 12). **Gebaut am 01.01.2027** im Zweig `drittes-konzept`, zum Testen unter https://test.aethercore.win. Was offen war, hat auf Frithjofs Wunsch die KI entschieden, siehe Abschnitt 14. Die Skizze von vorher: `test/konzept3.html`.

**Schlanke Fassung:** Joachim hat am 01.01.2027 entschieden, zuerst nur Frithjofs Kern zu bauen. Die großen Teile aus Ausgabe 2, vor allem die Anflugleiste des Wyrms und die Stadtereignisse, liegen in der Reserve (Abschnitt 13). So gibt es weniger Regeln, und beim Messen sieht man klarer, ob der Kern trägt.

**Grundlage:** Frithjofs Skizze „Äthercore“ (PDF, 2 Seiten) bestimmt die neue Entwicklungsphase und die Stadtaktionen. Was sie offen lässt, bleibt wie im heutigen Spiel. Nur wo das nicht geht, hilft eine Regel aus `ZWEITE-AUSGABE-KONZEPT.md` (hier „Ausgabe 2“). Frithjofs Skizze hat immer Vorrang.

So sind die Punkte gekennzeichnet:

- **[Frithjof]** steht so in der Skizze
- **[Antwort]** Frithjofs Antworten vom 01.01.2027. Sie gehen allem anderen vor
- **[Ausgabe 2]** aus dem zweiten Konzept übernommen
- **[heute]** ist im jetzigen Spiel schon so
- **[Idee]** neue Ideen zu Monstern und Hort vom 01.01.2027
- **[Vorschlag]** von Claude ergänzt, damit die Regeln zusammenpassen. Hier darf am meisten widersprochen werden.

## 1. Das Konzept in fünf Sätzen

1. Jede Runde beginnt damit, dass jeder **eine Blaupause** aus Militär, Forschung oder Wirtschaft wählt.
2. Jede Blaupause bringt zweierlei: eine neue Möglichkeit für die Züge und **einen Balken** in ihrem Bereich.
3. In der Stadt baut, verbessert und handelt man mit dem, was die eigenen Blaupausen erlauben.
4. Der vierte Balken bringt einen Bonus, und je zwei Balken bringen Ruf am Ende der Partie.
5. Beides gilt nur, wenn das passende öffentliche Gebäude steht. Das bauen alle gemeinsam.

## 2. Eine Runde hat drei Phasen

| Phase | Was geschieht | Quelle |
|---|---|---|
| **1. Entwickeln** | Alle wählen genau eine Möglichkeit aus den drei Bereichen | [Frithjof], neu |
| **2. Ziehen** | Reihum Einsätze im Äther und in der Stadt | [heute] |
| **3. Wind** | Der Wind treibt die Inseln | [heute] |

- **Offen und reihum wählen:** [entschieden] Jeder wählt zu Beginn seines ersten Zuges in der Runde. Die verdeckte, gleichzeitige Wahl bleibt vorerst weg: Online müssten alle vor jeder Runde aufeinander warten, und weil jeder dieselbe Blaupause nehmen darf, gibt es kaum etwas zu verbergen.
- **Nichts wird weggeschnappt:** [Vorschlag] Mehrere Spieler dürfen dieselbe Blaupause wählen. Jeder kann jede nur einmal nehmen.
- **Sofort nutzbar:** [Frithjof] Was man in Phase 1 wählt, darf man in Phase 2 derselben Runde schon benutzen.

## 3. Die Entwicklungsphase

[Frithjof] Drei Spalten werden eingeblendet: **Militär** rot umrandet, **Forschung** blau, **Wirtschaft** gelb. Am Rand jeder Spalte ist eine schmale senkrechte Leiste mit Platz für 6 Balken in der Farbe der Spalte. Das ist der Einflusszähler. In der Spalte stehen die Möglichkeiten als Knöpfe.

In jeder Spalte stehen genau 6 Möglichkeiten, und sie sind gleich aufgebaut. Das hilft beim Lernen: Wer eine Spalte kennt, findet sich in allen zurecht.

| | ⚔️ Militär (rot) | 🔭 Forschung (blau) | ⚖️ Wirtschaft (gelb) |
|---|---|---|---|
| **Handel** | Kanone kaufen | Rohstoffe oder Gold gegen Wissen | Rohstoffe oder Wissen gegen Gold |
| **Gebäude** | Wachturm | Labor | Werkstatt |
| **Matrose wird** | Raufbold: +2 Kampf | Glückspilz: Wagnisse gelingen 2 Augen früher | Enterspezialist: +2 Entern |
| **Angestellter wird** | Handwerker: je Runde 1 Holz oder 1 Stein, jedes Mal neu wählbar | Wissenschaftler: je Runde 1 Wissen | Bankier: je Runde 1 Gold |
| **Kniff 1** | bessere Schicksalsmarken, dauerhaft | Würfel neu werfen, 2 Wissen | ein Angestellter verdoppelt seinen Grundwert, 4 Gold |
| **Kniff 2** | ein getroffenes eigenes Gebäude bleibt heil, 2 Wissen | Ruf aus einem Ereignis verdoppeln, 2 Wissen | ein Angestellter bekommt eine weitere Aktion, 8 Gold |
| **4. Balken** | Erster Steuermann: ersetzt einen Matrosen, Grundwert 4, +2 Kampf | 1× je Runde Schutz vor Schaden aus Ereignissen | größerer Frachtraum |
| **Je 2 Balken am Ende** | 1 Ruf je Trophäe | 1 Ruf je 3 erlebte Ereignisse | 1 Ruf je Gebäude im eigenen Viertel |
| **Dafür muss stehen** | Militärakademie | Forschungszentrum | Wirtschaftszentrum |

Die Einträge sind von [Frithjof], nur die Ordnung in Zeilen kommt dazu. **Eine Ausnahme:** Der zweite Kniff im Militär hieß bei ihm „Bonus oder Schutz bei Korruption und Sabotage“. Ohne Stadtereignisse gäbe es dafür nichts zu tun, deshalb steht hier ein Ersatz. [Vorschlag]

### Was genauer festgelegt werden muss

[Vorschlag], soweit nicht anders angegeben:

- **Schicksalsmarken:** Aus −2 wird 0, und eine −1 wird zu +2. Das sind die heutigen Militärstufen 2 und 4 in einer Blaupause.
- **Neu werfen und Ruf verdoppeln:** Beides entscheidet man, nachdem man das Ergebnis gesehen hat, je Ereignis höchstens einmal.
- **Angestellte verdoppeln:** gilt nur für **einen** Angestellten. [Antwort] Wie lange, ist noch offen, siehe Abschnitt 14.
- **Weitere Aktion:** höchstens einmal je Runde.
- **Gebäude heil halten:** Man stellt vorher ein, ob der Schutz gelten soll. Trifft dann etwas ein eigenes Gebäude und sind 2 Wissen da, werden sie bezahlt und das Gebäude bleibt heil. Das geht einmal je Runde und erst, wenn Wachturm und Ätherschild leer sind. So muss beim Wind niemand auf eine Abfrage warten.
- **Größerer Frachtraum:** +4 Plätze, so viel wie heute beide Ausbauten zusammen. Dafür kann man den Frachtraum nicht mehr kaufen.
- **Raufbold und Erster Steuermann:** Ihr +2 zählt nur gegen Monster, nicht gegen Mitspieler. [Ausgabe 2]
- **Nur die Entwicklungsphase bringt Balken.** Zwei Ausnahmen: Brida/Bram beginnt mit einer Blaupause nach Wahl, und das Alte Siegel bringt eine zusätzliche.

## 4. Die Stadtaktionen

Das ist der neue Grundbaustein. Aus fünf Reitern werden vier:

| Reiter | Heute | Neu |
|---|---|---|
| **Bauen** | alles sofort möglich | Wohnhaus, Reparieren und öffentliche Gebäude immer. Wachturm, Labor und Werkstatt nur mit Blaupause [Frithjof] |
| **Arbeit** | Tagwerk, Stadtlieferungen, Bitten | bleibt. Dazu kommt „Ressourcen abholen“ |
| **Verbessern** | „Leute“: anheuern in der Taverne | ersetzt das Anheuern: Mit der passenden Blaupause verbessert man eine eigene Person [Frithjof] |
| **Handel** | braucht das Handelshaus | öffnet sich mit der ersten Blaupause für Kanonen oder Tausch [Frithjof] |
| ~~Einfluss~~ | mit Gold oder Wissen kaufen | entfällt, Einfluss kommt aus Phase 1 [Frithjof] |

**Ressourcen abholen** geht jetzt immer, zu denselben Kosten (3 Gold) und wie bisher einmal je Runde. [Frithjof] Es steht bei „Arbeit“, weil dieser Reiter immer offen ist. [Vorschlag]

### Was wie viel kostet

Die Skizze nennt nur die Preise der Kniffe. Der Rest ist übernommen oder vorgeschlagen:

| Aktion | Kosten | Quelle |
|---|---|---|
| Kanone, höchstens 3 | 3 Gold | [heute] |
| Wissen eintauschen, 1× je Runde | 3 Rohstoffe oder 3 Gold → 1 Wissen | [Ausgabe 2] |
| Gold eintauschen | 2 Rohstoffe → 2 Gold | [heute], Schwarzmarkt |
| | 1 Wissen → 2 Gold | [Vorschlag] |
| Wohnhaus | 1. und 2.: 2 Holz, 1 Stein · 3. und 4.: 3 Holz, 2 Stein · 5. und 6.: 4 Holz, 3 Stein | [Ausgabe 2] |
| Wachturm, Werkstatt | 1 Holz, 2 Stein | [Ausgabe 2], [heute] |
| Labor | 1 Holz, 2 Stein, 1 Wissen | [heute] |
| Matrosen verbessern | 4 Gold | [Antwort] |
| Angestellten verbessern | 4 Gold | [Antwort] |
| Wachturm nachladen | 2 Gold oder 3 Rohstoffe | [Antwort] |
| Ätherschild nachladen | 2 Wissen | [Antwort] |

„Rohstoffe“ heißt Holz oder Stein, beliebig gemischt. Im Kreis tauschen lohnt sich nicht: Aus 3 Gold wird 1 Wissen, und daraus werden nur 2 Gold.

**Was dafür verschwindet:** [Vorschlag] der Tausch von Holz gegen Stein, denn dafür gibt es den Handwerker. Ebenso die heutige Handelsaktion „Korruption“ (für 1 Gold und 1 Ruf 2 Rohstoffe aus dem Stadtlager nehmen), denn das Handelshaus gibt es nicht mehr. Die zweite Harpune kauft man für 4 Gold, sobald man die Blaupause für den Enterspezialisten hat.

## 5. Leute

- **Woher sie kommen:** [Ausgabe 2] Jedes Wohnhaus bringt eine Person, abwechselnd einen Angestellten und einen Matrosen. Höchstens 8 Leute samt Anführer.
- **Alle fangen einfach an:** [Ausgabe 2] Ein neuer Matrose hat Grundwert 2 und keine Fähigkeit.
- **Verbessern gelingt immer und ist immer gleich stark.** [Frithjof] Die Prüfung mit Würfel, Zertifikat und verborgenem Wissen aus Ausgabe 2 entfällt.
- **Eine Blaupause gilt für die ganze Partie.** [Vorschlag] Mit ihr kann man mehrere Matrosen verbessern. Handwerker, Wissenschaftler und Bankier gibt es je Spieler nur einmal, sonst wächst das Einkommen zu schnell.
- **Verbesserte bleiben volle Arbeitskräfte.** [Ausgabe 2]
- **Jeder lernt nur einmal:** [Vorschlag] Ein Matrose hat höchstens eine Fähigkeit, ein Angestellter höchstens einen Beruf. Umlernen kann man nicht.

Weg fallen Sammler, Zimmermann, Kanonier, der Steuermann mit größerer Flugweite, Schreiner, Maurer und Politiker.

## 6. Gebäude

### Im eigenen Viertel

| Gebäude | Wirkung | Quelle |
|---|---|---|
| 🏠 Wohnhaus | bringt eine Person, 2 Ruf beim Bau, 2 Punkte am Ende | [Ausgabe 2] |
| 🗼 Wachturm | übernimmt die Aufgabe des Stadtgeschützes, erhöht den Grundwert der eigenen Matrosen | [Frithjof] |
| ⚗️ Labor | Ätherschild. Kein Gold je Runde mehr | [Frithjof] |
| 🔧 Werkstatt | erhöht den Grundwert der eigenen Angestellten, repariert 1× je Runde kostenlos 1 Schaden am Schiff | [Frithjof] |

- **Wie viel mehr Grundwert?** +1 je Gebäude [Vorschlag], höchstens 2 Wachtürme [Antwort] und 2 Werkstätten [heute].
- **Der Wachturm zählt auch im Kampf,** zunächst zum Testen. [Antwort] [Vorschlag] Das gilt wie beim Raufbold nur gegen Monster, nicht gegen Mitspieler und nicht beim Abfangen. Was das ausmacht, steht in den Abschnitten 8 und 14.
- **Wachturm als Stadtgeschütz:** Jeder heile Turm hat 1 Ladung. Sie fängt 1 Treffer auf das eigene Viertel oder ein öffentliches Gebäude ab. Schützt er ein öffentliches, bringt das 1 Fähnchen. [heute] Regierungssitz und Werkstatt braucht man dafür nicht mehr. [Vorschlag]
- **Nachladen:** Ein leerer Wachturm kostet 2 Gold oder 3 Rohstoffe nach Wahl, ähnlich wie früher das Geschütz. Ein leerer Ätherschild kostet 2 Wissen. [Antwort] [Vorschlag] Wie heute braucht man dafür keinen Arbeiter. Beide laden sich mit jedem Wind von selbst auf, nur was der Wyrm geleert hat, muss man bezahlen.
- **Kein Gold und kein Wissen aus Gebäuden.** [Antwort] Dafür gibt es Bankier und Wissenschaftler.
- **Der Anführer** zählt dort, wo er gerade arbeitet: im Äther als Matrose, in der Stadt als Angestellter. [heute]
- **Ruf beim Bau:** 3 für das Labor, 2 für den Wachturm. [heute], [Ausgabe 2]
- **Nur die Blaupause zählt:** [Frithjof] Auf ein öffentliches Gebäude muss man nicht warten.

### Für alle

| Gebäude | Kosten zu zweit | Aufgabe |
|---|---|---|
| ⚔️ Militärakademie | 2 Holz, 4 Stein | schaltet Bonus und Endwertung im Militär frei |
| 🔭 Forschungszentrum | 4 Holz, 2 Stein | schaltet Bonus und Endwertung in der Forschung frei |
| ⚖️ Wirtschaftszentrum | 3 Holz, 3 Stein | schaltet Bonus und Endwertung in der Wirtschaft frei |
| 🏛️ Regierungssitz | 5 Holz, 5 Stein | leitet das Ende ein, sobald alle drei Zentren stehen |

- **Aufgabe der Zentren:** [Frithjof] Ohne das Zentrum bringen Balken weder den Bonus des vierten Balkens noch Ruf am Ende.
- **Sie gelten für alle:** [Antwort] Egal wer ein Zentrum errichtet, alle mit genug Balken profitieren. Einen besonderen Vorteil für den Erbauer gibt es nicht. [Antwort]
- **Beschädigt heißt geschlossen:** [Vorschlag] Bonus und Endwertung ruhen, bis jemand das Zentrum repariert. Dafür gibt es wie heute 1 Fähnchen.
- **Kosten und Regierungssitz:** [Ausgabe 2] Das Material kommt aus dem Stadtlager. Nach dem Regierungssitz folgen noch 3 Runden.

**Warum das gut zusammenpasst:** Wer viele rote Balken hat, braucht die Militärakademie, schafft sie aber selten allein. Zusammenarbeit entsteht so aus dem eigenen Interesse. Und wer ein Zentrum nicht braucht, muss überlegen, ob er trotzdem hilft: Es bringt Fähnchen, nützt aber auch den anderen.

## 7. Was vom heutigen Spiel bleibt

| Regel | So gilt sie hier |
|---|---|
| **Fähnchen** | wie heute: 1 für alles, was allen dient, und 3 Punkte für jedes am Ende. Wird ein öffentliches Gebäude errichtet, bekommen alle Ruf und meist Gold für ihre Fähnchen, höchstens dreifach. Danach beginnen alle bei 0. [heute] Eine erfüllte Bitte bringt jetzt 1 Fähnchen statt einer Einflussstufe [Ausgabe 2] |
| **Schlundwyrm** | wie heute: Er kommt in Runde 7 mit Stärke 10 und fällt nach 3 Treffern. Jeder Treffer schwächt ihn um 1. Bis dahin beschädigt er jede Runde bei jedem ein Gebäude im Viertel. Steht dort keines mehr, trifft er ein Zentrum [heute] |
| **Schatzwal** | wie heute: Er greift nie an, taucht nach 3 Runden ab und braucht 2 Treffer [heute] |
| **Neue Monster** | wie heute alle 3 Runden eines, höchstens 2 zu zweit und 3 zu dritt. Dazu kommt, was Lärm anlockt [heute] |
| **Trophäen** | 1 je **besiegtem** Monster, auch für Wyrm und Schatzwal. Das Spiel zählt das heute schon. Ein einzelner Treffer bringt keine [Vorschlag] |
| **Eigenes Viertel reparieren** | so viel man will, auf einmal [Ausgabe 2] |
| **6 Punkte für die höchste Stufe je Bereich** | entfällt. Die neue Endwertung reicht [Antwort] |

## 8. Monster und Monsterhort

[Idee] Neu vom 01.01.2027. Der Wyrm hat eigene Regeln, sie stehen in Abschnitt 7.

### Monster greifen erst das Schiff an, dann die Stadt

| Wann | Was geschieht | Quelle |
|---|---|---|
| **nach 2 Runden** | Das Monster greift das nächste Schiff außerhalb des Hafens an | [Idee], Ziel wie [heute] |
| **1 Runde später** | Es greift die Stadt an, auch wenn vorher alle Schiffe im Hafen lagen | [Idee], Abstand [Vorschlag] |
| **danach** | Es beginnt von vorn, bis es jemand besiegt | [Idee], entschieden am 01.01.2027 |

- **Ziel in der Stadt:** [Idee] Es trifft zuerst die öffentlichen Gebäude. [Vorschlag] Das Los bestimmt ein heiles Zentrum. Steht keines, trifft es ein Gebäude im Viertel des Spielers, dessen Schiff am nächsten ist.
- **Schaden:** [Vorschlag] 1 Gebäude wird beschädigt. Monster zerstören keine Zentren.
- **Abwehr:** [Vorschlag] Ein bereiter Wachturm fängt den Angriff ab, siehe Abschnitt 6.
- **Jagdzeit:** [Vorschlag] Vor dem Angriff auf die Stadt fliegt das Monster an ihren Rand. So kann man es noch aufhalten.
- **Letzte Runde:** Nach ihr greift nichts mehr an. [heute] Was der Wind davor beschädigt, kann man in der letzten Runde noch reparieren. So nimmt kein Zufallstreffer allen die Endwertung eines Bereichs, ohne dass sie etwas tun können.
- **Schatzwal:** Er greift weiter nie an. [heute]
- **Sturmrochen:** Er greift heute als Einziger schon nach 2 Runden an. Weil das jetzt für alle gilt, greift er schon nach **1 Runde** an. [Antwort]

**Was das bringt:** Im Hafen zu warten schützt nur noch das Schiff, nicht die Stadt. Und weil ein beschädigtes Zentrum Bonus und Endwertung schließt, geht jedes Monster alle etwas an.

### Neues Ereignis: Der Monsterhort

Beim Ernten kann man einen Hort wecken. [Idee]

1. **Überfall:** Das Schiff nimmt 2 Schaden. Die Ernte bekommt man trotzdem. [Idee] Ein Ätherschild fängt davon 1 ab. [heute]
2. **Die Insel wird zum Hort.** [Idee] Man kann sie nicht mehr abernten, und sie treibt nicht mehr mit dem Wind. [Vorschlag]
3. **Ein Würfel bestimmt, wie viele Monster darin stecken.** [Idee] Alle sehen das Ergebnis. [Vorschlag]
4. **Jede Runde kommt eines heraus.** [Idee] Das erste am Ende der **nächsten** Runde. [Vorschlag] Sonst könnte man einen Hort mit nur einem Monster kaum rechtzeitig besiegen.
5. **Zuletzt kommt immer die Hortmutter.** Danach verschwindet der Hort. [Idee]

| Wurf | Monster | Reihenfolge |
|---|---|---|
| 1 oder 2 | 1 | Hortmutter |
| 3 oder 4 | 2 | Stärke 4, Hortmutter |
| 5 oder 6 | 3 | Stärke 4, Stärke 5, Hortmutter |

| | Stärke | Treffer | Belohnung [Vorschlag] |
|---|---|---|---|
| **Hort** | 6 [Idee] | **1** [Antwort] | 3 Gold, 1 Fund, 1 Trophäe |
| **Monster aus dem Hort** | 4 oder 5 [Idee] | 1 | wie jedes Monster: 3 Ruf, 1 Wissen, 1 Gold, 1 Trophäe |
| **Hortmutter** | 5 [Idee] | 2 [Idee] | 1. Treffer: 3 Ruf. 2. Treffer: 3 Ruf, 1 Wissen, 1 Gold, 1 Trophäe |

- **Wyrmstachel:** [Idee] Wer die Hortmutter besiegt, würfelt. Bei 5 oder 6 bekommt man zusätzlich einen Wyrmstachel (+2 Kampf gegen den Wyrm). Wer schon einen hat, bekommt 2 Gold. [heute]
- **Hort besiegt:** [Vorschlag] Was noch darin steckt, kommt nicht mehr. Monster, die schon draußen sind, bleiben.
- **Angriff:** [Vorschlag] Monster aus dem Hort und die Hortmutter greifen an wie alle anderen: erst das Schiff, dann die Stadt.
- **Ab Runde 2** kann ein Hort erscheinen. [Antwort]
- **Immer nur ein aktiver Hort.** [Antwort] Zieht man das Ereignis noch einmal, erscheint stattdessen ein normales Monster, und das Schiff nimmt nur **1 Schaden**.
- **Normale Monster erscheinen weiter,** aber nicht zu viele auf einmal. [Antwort] [Vorschlag] Die Monster aus dem Hort kommen immer. Sie zählen aber zur Höchstzahl (2 zu zweit, 3 zu dritt): Ist sie erreicht, kommen keine weiteren normalen dazu. Das Monster aus dem zweiten Hort-Ereignis kommt auf jeden Fall.

**Die spannende Entscheidung:** Zerstört man den Hort früh, ist die Stadt sicher. Wartet man ab, gibt es mehr Trophäen, aber auch mehr Angriffe. Für den Militärweg ist das genau die Beute, die ihm bisher fehlt.

### Schatzwale in Ereignissen

[Idee] Auch beim Ernten kann ein Schatzwal auftauchen. [Vorschlag] Er erscheint auf einem freien Feld neben dem Schiff. Dann gelten die bekannten Regeln: Man kann ihn jagen, nach 3 Runden taucht er ab.

### Neuer Gutschein: Geschenk der Gilde

[Idee] Man kann ihn finden und einmal einlösen: **eine Verbesserung oder eine Kanone kostenlos.** [Vorschlag] im Einzelnen:

- **Ohne Blaupause:** Er gilt auch, wenn einem die Blaupause fehlt [Antwort], so wie heutige Gutscheine auch ohne das Gebäude gelten. Einen Arbeiter braucht man nicht.
- **Grenzen bleiben:** höchstens 3 Kanonen, und Handwerker, Wissenschaftler und Bankier nur je einmal.
- **Fundort:** Er kommt zu den Inselfunden und ersetzt die heutigen Gutscheine „Anheuern“ und „Handeln“. Anheuern gibt es ja nicht mehr.

### Erste Zahlen

**Wie oft kommt der Hort?** Alle zusammen ernten zu zweit rund 17-mal, zu dritt rund 26-mal je Partie. Heute zieht man dabei eines von 14 Ereignissen, jedes gleich oft. Daraus gerechnet, ab Runde 2 und mit gleichmäßig verteilten Ernten:

| Chance je Ernte | Partien mit mindestens einem Hort, zu zweit | zu dritt |
|---|---|---|
| 3 % | 38 % | 52 % |
| 4 % | 47 % | 62 % |
| 7 %, als normales 15. Ereignis | 66 % | 81 % |

[Vorschlag] Mit 4 % anfangen. Dann ist der Hort etwas Besonderes, aber keine Seltenheit.

**Wie schwer sind die Kämpfe?** Siegchance **je Treffer** auf gleicher Höhe, mit den heutigen Schicksalsmarken, ohne Militärboni. Gideon/Vesper haben bessere Chancen.

| Matrose | Kanonen | Wachtürme | Stärke 4 | Stärke 5 | Hort, Stärke 6 | Hortmutter ganz besiegen | Wyrm, 1. Treffer (Stärke 10) |
|---|---|---|---|---|---|---|---|
| einfach, Grundwert 2 | 0 | 0 | 50 % | 34 % | 20 % | 12 % | 0 % |
| einfach, Grundwert 2 | 2 | 0 | 80 % | 66 % | 50 % | 43 % | 4 % |
| Raufbold, 2 + 2 | 2 | 0 | 96 % | 90 % | 80 % | 81 % | 20 % |
| Raufbold, 2 + 2 | 2 | 2 | 100 % | 99 % | 96 % | 98 % | 50 % |

(Neu berechnet am 01.01.2027. Hortmutter: zwei Siege hintereinander.) Ohne Militär ist der Hort gefährlich, mit Raufbold und Kanonen gut zu schaffen. **Mit zwei Wachtürmen dazu ist fast jeder Kampf entschieden, bevor er beginnt.** Nur der Wyrm bleibt schwer: Alle 3 Treffer ohne Fehlschlag gelingen dann in 26 % der Fälle, mit den besseren Schicksalsmarken in 70 %. Mehr dazu in Abschnitt 14.

**Wie oft trifft es die Stadt?** Gemessen in je 400 KI-Partien mit dem heutigen Spiel. Geändert waren nur der neue Angriff, ein neues Monster alle 2 Runden und jedes zweite davon ein Schatzwal. Hort, Wachturm und die anderen Regeln dieses Konzepts fehlten noch. Die schlanke Fassung bleibt bei einem neuen Monster alle 3 Runden, die Zahlen sind also nur ein Anhalt.

| je Partie | zu zweit | zu dritt |
|---|---|---|
| Angriffe auf die Stadt | 1,7 | 2,2 |
| davon öffentliches Gebäude beschädigt | 1,1 | 1,2 |

Das ist spürbar, aber nicht erdrückend. Ein voller Hort bringt bis zu 3 Angreifer dazu. Ab Runde 7 trifft außerdem der Wyrm. Das muss man als Nächstes zusammen messen.

## 9. Punkte am Ende

| Zeile | Was zählt |
|---|---|
| ⭐ Ruf | alles, was man unterwegs bekommt |
| ⚔️ Militär | Trophäen × Stufe |
| 🔭 Forschung | je 3 Ereignisse × Stufe |
| ⚖️ Wirtschaft | je heiles Gebäude im eigenen Viertel × Stufe |
| 🏠 Wohnhäuser | 2 je heiles Haus |
| 🚩 Fähnchen | 3 je Fähnchen |

**Die Stufe:** 2 Balken = 1, 4 Balken = 2, 6 Balken = 3. Ohne das Zentrum ist sie 0. Halbe Paare zählen nicht.

**Beispiel:** 6 rote Balken, 4 Trophäen, die Militärakademie steht: 4 × 3 = **12 Ruf**.

## 10. Passt das zusammen? Erste Rechnung

Diese Rechnung stammt von vor dem Bauen. Was daraus geworden ist, steht in Abschnitt 14.

### 12 Blaupausen für 18 Möglichkeiten

Eine Partie dauert heute im Schnitt 11,9 Runden, zu zweit wie zu dritt. Man wählt also rund 12 von 18 Blaupausen. Niemand bekommt alles.

| Verteilung | Stufen am Ende | Boni vom 4. Balken |
|---|---|---|
| 6 / 6 / 0 | 3, 3, 0 | 2 |
| 6 / 4 / 2 | 3, 2, 1 | 2 |
| 4 / 4 / 4 | 2, 2, 2 | 3 |

**Vorsicht beim Gleichmäßigen:** Die Stufen ergeben immer zusammen 6. Wer alles gleich ausbaut, verliert also nichts und bekommt einen Bonus mehr. Das widerspricht dem Ziel, dass niemand alles zugleich haben soll. Der Spezialist gewinnt nur, wenn er in seinem Bereich auch wirklich viel sammelt. Der Ausgleich aus Ausgabe 2, je 3 Ruf für den 5. und 6. Balken, kommt in die Reserve. [Antwort] Er wird nur gebraucht, wenn die Messung das Problem bestätigt.

### Die drei Endwertungen sind noch nicht gleich viel wert

Gemessen in je 400 KI-Partien mit den **heutigen** Regeln, Durchschnitt je Spieler:

| | zu zweit | zu dritt | Ruf bei 6 Balken, zu zweit | beste 10 % der Spieler, zu zweit |
|---|---|---|---|---|
| Besiegte Bestien | 1,2 | 1,3 | 3 | ab 3 Bestien: 9 |
| Erlebte Ereignisse | 8,5 | 8,6 | 12 | ab 11 Ereignissen: 15 |
| Heile Gebäude im Viertel | 3,1 | 4,4 | 3 | ab 7 Gebäuden: 9 |

(Gerechnet mit dem abgerundeten Durchschnitt, also 1 Bestie, 8 Ereignissen und 3 Gebäuden.)

- **Forschung ist zu stark:** Jeder erntet ohnehin etwa achtmal, die Ereignisse kommen von selbst. [Vorschlag] Zuerst so messen, wie Frithjof es geschrieben hat. Bleibt der Abstand, 1 Ruf je **3** Ereignisse.
- **Militär ist noch zu schwach,** wird aber stärker: Der Hort (Abschnitt 8) bringt bis zu 3 weitere Trophäen, und Raufbold und Wachturm machen Kämpfe leichter. Reicht das nicht, erscheint alle 2 statt alle 3 Runden ein neues Monster.
- **Wirtschaft** passt für Spieler, die wirklich viel bauen. Brida/Bram muss man im Blick behalten, denn dort gewinnt heute schon oft, wer am meisten baut.

Die Zahlen zeigen nur die Größenordnung. Mit neuen Regeln spielt auch die KI anders.

### Ein Haken beim Verdoppeln

Ein Angestellter hat heute Grundwert 1 oder 2, und beim Tagwerk zählt nur der halbe Wert, aufgerundet. Aus 1 wird verdoppelt 2, das bringt beim Tagwerk **genauso viel wie vorher**, nämlich 1. Dafür 4 Gold zu zahlen, lohnt sich nie.

[Vorschlag] Beim Tagwerk zählt künftig der **ganze** Grundwert. Dann bringt auch die Werkstatt spürbar mehr. Weil das Verdoppeln nur für einen Angestellten gilt [Antwort], reicht das allein aber nicht, siehe Abschnitt 14.

## 11. Vergleich mit Ausgabe 2

| | Ausgabe 2 | Drittes Konzept |
|---|---|---|
| Einfluss | 1 Marke je Runde, 6 Stufen mit festen Boni | 1 Blaupause je Runde, die Reihenfolge ist frei |
| Neue Möglichkeiten | Zentrum und Stufe 1 nötig | nur die eigene Blaupause |
| Zentren | Orte zum Ausbilden und Handeln | schalten Bonus und Endwertung frei |
| Leute verbessern | Prüfung mit Würfel, +1 bis +3 | immer gleich, +2 |
| Punkte für Einfluss | wer im Bereich vorn liegt | was man selbst geschafft hat |
| Wyrm | fliegt auf einer Leiste an, alle wehren gemeinsam ab | wie heute |
| Korruption und Sabotage | Stadtereignis alle 3 Runden | in Reserve |
| Erfindungen | eigener Weg | in Reserve |

**Stärken:** Es ist leichter zu erklären, jeder kommt ab Runde 1 voran, und die Stadtleiste zeigt nur, was man wirklich kann. Die Endwertung belohnt, was man getan hat, nicht nur, wer vorn liegt.

**Schwächen:** 18 Knöpfe auf einmal sind für Anfänger viel, und jede Runde dauert etwas länger. [Vorschlag] Pixel empfiehlt in den ersten Runden eine Blaupause, passend zur Figur.

## 12. Frithjofs Antworten vom 01.01.2027

| Frage | Antwort | Steht in |
|---|---|---|
| **1. Handwerker:** jede Runde neu zwischen Holz und Stein wählen? | ja | 3 |
| **2. Zentren:** für alle oder nur für den Erbauer? | für alle | 6 |
| **3. Wachturm:** zählt der höhere Grundwert auch im Kampf? | ja, zum Testen | 6, 8 |
| **4. Preis fürs Verbessern** | 4 Gold, für Matrosen und Angestellte | 4 |
| **5. Angestellte verdoppeln:** für alle oder einen? | nur für einen | 3 |
| **6. Erfindungen** | in die Reserve | 13 |
| **7. Punkte für die höchste Stufe** | nein, die neue Endwertung reicht | 7 |
| **8. Hort:** wie viele Treffer? | einer, Stärke 6 | 8 |
| **9. Sturmrochen:** Angriff nach 1 Runde? | ja | 8 |
| **10. Gutschein:** auch ohne Blaupause? | ja | 8 |
| **Hort, Beginn und Anzahl** | ab Runde 2, immer nur ein aktiver. Beim zweiten Mal kommt ein normales Monster und es gibt nur 1 Schaden. Normale Monster erscheinen weiter | 8 |
| **Wachturm nachladen** | 2 Gold oder 3 Rohstoffe nach Wahl | 4, 6 |
| **Ätherschild nachladen** | 2 Wissen | 4, 6 |

## 13. Abgleich mit Ausgabe 2

Frithjofs Skizze und seine Antworten haben Vorrang.

**Wird übernommen,** weil die Skizze sonst Lücken hätte oder weil es nur eine Zahl ist: [Vorschlag], Frithjof hat nicht widersprochen

| Thema | Regel aus Ausgabe 2 |
|---|---|
| **Wohnhäuser** | bringen Leute, denn ohne Taverne kämen sonst keine dazu. Spätere Häuser sind teurer |
| **Zentren und Ende** | Kosten der Zentren, der Regierungssitz leitet das Ende ein |
| **Verbessern im Einzelnen** | Die Person ist in dieser Runde beschäftigt. Matrosen nur, wenn das Schiff im Hafen liegt |
| **Plätze der Zentren** | Militärakademie am Platz des Denkmals, Forschungszentrum statt Taverne, Wirtschaftszentrum statt Handelshaus |
| **Gideon/Vesper** | Mit 3 Kanonen 1 Schaden mehr an Monstern. Hortmutter und Schatzwal fallen dann mit einem Treffer, der Wyrm mit zweien |
| **Computergegner** | In etwa 60 % der Partien passt ihr erster Bereich zur Figur, sonst ist er zufällig |

**Entfällt:** [Antwort]

- die Zielwerte beim Messen. Gemessen wird weiter, aber ohne feste Prozentziele
- der Vorteil des Erbauers
- Gold und Wissen aus Gebäuden
- 5 Ruf für drei verschiedene erlegte Arten
- der Sold von 1 Gold je Wachturm. Ihn ersetzt das Nachladen

**In Reserve durch die schlanke Fassung:** Jede Regel lässt sich später einzeln ergänzen. Ausgearbeitet stehen sie in `ZWEITE-AUSGABE-KONZEPT.md`.

| Regel | Wann sie zurückkommen könnte |
|---|---|
| Wyrm auf der Anflugleiste, gemeinsame Abwehr, Bürgerwehr | wenn die Zusammenarbeit zu kurz kommt. Dann zählt der Wachturm in der gemeinsamen Abwehr mit, wie Frithjof es vorgesehen hat. Beim Jagen zählt je Anflug nur ein Treffer, sonst wird der Wyrm zur Trophäenquelle |
| Korruption und Sabotage als Stadtereignisse | wenn in der Stadt zu wenig passiert. Dann bekommt die rote Blaupause wieder Frithjofs Text „Bonus oder Schutz“. Keine Sabotage in der letzten Runde |
| Fähnchen als Zahlungsmittel | wenn sich Fähnchen zu wenig lohnen |
| Schatzwal füttern, jedes zweite Monster ein Schatzwal | wenn der Äther für friedliche Spieler zu wenig bietet |
| Umlernen, zwei Fähigkeiten je Matrose | wenn man sich zu früh festlegt |

**In Reserve nach Frithjofs Antworten:** [Antwort]

| Regel | Wann sie zurückkommen könnte |
|---|---|
| je 3 Ruf für den 5. und den 6. Balken | wenn 4 / 4 / 4 zu oft gewinnt |
| Trophäen untersuchen | wenn Jagd und Forschung zu wenig miteinander zu tun haben |
| Sturmsignal | wenn die Jagd zu langsam ist |
| Erfindungen | wenn der Forschung ein eigenes Ziel fehlt |

**Hier bewusst anders** [Frithjof]: Der Ätherschild gehört zum Labor statt zum Wachturm. Der Wissenschaftler bringt jede Runde Wissen statt jede zweite. Verbessern ist immer gleich stark statt ausgewürfelt.

## 14. Entschieden und gemessen

Frithjof hat am 01.01.2027 entschieden: Was fehlt oder unklar ist, legt die KI fest und setzt es um. Wovon sie mit gutem Grund abrät, bleibt vorerst weg.

### Entscheidungen

| | Problem | So ist es jetzt im Spiel |
|---|---|---|
| **A** | Forschung hätte fast von selbst gewonnen | 1 Ruf je **3** Ereignisse, mal Stufe |
| **C** | Einen Angestellten zu verdoppeln lohnte sich nicht | 4 Gold einmal, gilt **bis zum Ende**, nur ein Angestellter je Spieler |
| **D** | Nur Ruf zu verdoppeln lohnte sich kaum | Die **ganze** Belohnung eines Ereignisses, 2 Wissen |
| **E** | „Sofort nutzbar“ stimmte in Runde 1 kaum | Start mit **4 Gold** |
| **G** | „Korruption und Sabotage“ ohne Stadtereignisse wirkungslos | „Gebäude heil halten“: Für 2 Wissen bleibt einmal je Runde ein getroffenes eigenes Gebäude heil |
| **H** | Wirtschaft war in der Messung der schwächste Bereich | 1 Ruf je heilem Gebäude im eigenen Viertel statt je 2, mal Stufe |
| **I** | Brida/Bram war nach dem Umbau zu schwach | Alles im eigenen Viertel kostet 1 Material weniger |
| **J** | Verdeckte Wahl | **Nicht umgesetzt**, Grund in Abschnitt 2 |

### Weitere Regeln, die Lücken schließen

| Thema | Regel |
|---|---|
| **Was als Ereignis zählt** | je Ernte ein Ereignis, auch der Hort. Fortsetzungen und Funde zählen nicht |
| **Beschädigtes Zentrum** | Nur Ereignisschutz und Endwertung ruhen. Steuermann und Frachtraum behält man |
| **Erster Steuermann** | Man wählt, wen er ersetzt. Wer schon gezogen hat, zieht nicht noch einmal |
| **Handwerker** | liefert, was man zuletzt eingestellt hat. Umstellen geht jederzeit |
| **Finale** | wie heute, samt Letzter Fahrt ohne Forschungsboni. Kanonen brauchen auch im Finale die Blaupause |
| **Taverne** | Auslage, Erneuern und Bestechung entfallen |
| **Beschädigte Wohnhäuser** | schwächen wie heute je eine Person auf Wert 1 |

### Messung: je 480 Partien der KI gegen sich selbst

| | Zu zweit | Zu dritt |
|---|---|---|
| **Siege, wenn dabei** | Gideon 66 %, Kaelen 51 %, Rox 44 %, Brida 39 % | Gideon 40 %, Rox 35 %, Kaelen 31 %, Brida 27 % |
| **Punkte im Schnitt** | 82 | 92 |
| **Regierungssitz gebaut** | 87 % | 94 % |
| **Wyrm besiegt** | 66 % | 87 % |

Die Stadt ging in keiner Partie ganz verloren.

**Noch im Blick:** Gideon ist zu zweit zu stark und Brida etwas zu schwach. Das wird erst nachgestellt, wenn Menschen gespielt haben, denn die KI spielt nicht wie ein Mensch.

## 15. Umsetzung

Regeln, Computergegner, Oberfläche, 3D-Modelle, Texte und Online-Partien sind umgebaut. Alte Spielstände werden nicht mehr geladen.

- **Testadresse:** `npx wrangler deploy -c wrangler.test.jsonc` veröffentlicht nur nach test.aethercore.win, mit eigenen Spielräumen.
- **Achtung:** `npx wrangler deploy` ohne `-c` ersetzt das heutige Spiel unter play.aethercore.win. Von diesem Zweig aus nicht benutzen.
