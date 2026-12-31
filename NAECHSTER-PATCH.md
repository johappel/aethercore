# Nächster Patch: gemeinsam gegen die Monster

Neu geordnet am 31.12.2026. Noch kein Code.

**Ziel:** ein ausgewogenes Spiel. Baumeister, Jäger und Erfinder sollen alle gewinnen können, aber niemand soll alles zugleich sein: alle Einflussbereiche, die meisten Häuser und die stärkste Abwehr (Nr. 63).

**Leitlinie:** Neue Kampfregeln richten sich gegen Monster, nicht gegen Mitspieler. Wer zurückliegt, holt durch Jagd, Forschung und Zusammenarbeit auf, nicht indem er andere zerstört. Der heutige Luftkampf bleibt im Spiel, wird aber nicht ausgebaut. Einzige Änderung: Der Raufbold hilft nur noch gegen Monster (Nr. 58). Alle Überlegungen dazu stehen in `RESERVE-PATCH.md` (Nr. 53, 55, 62).

## Woran wir das Balancing messen

| | heute zu zweit | heute zu dritt | Ziel (Vorschlag) |
|---|---|---|---|
| Siegquote Brida/Bram | 59 % | 38 % | höchstens 55 % / 36 % |
| Siegquote Kaelen | 47 % | 27 % | mindestens 47 % / 30 % |
| Ein Spieler führt auf allen drei Leisten allein (Nr. 63) | 37 % | 21 % | 0 % |
| Anteil der Bestien am gesamten Ruf | 7 % | 7 % | etwa 15 % |
| Überfälle des Wyrms, die abgewehrt werden (Nr. 61) | gibt es noch nicht | gibt es noch nicht | etwa 60 % |

Dazu bei jeder Messung: Siegquoten aller Champions, Abstand am Ende und, nur zur Kontrolle, die Zahl der Kämpfe gegen Mitspieler. Sie soll nicht steigen.

## Reihenfolge

Nach jedem Schritt wird gemessen, damit klar bleibt, was gewirkt hat.

| Schritt | Nr. | Inhalt | Beitrag zum Balancing |
|---|---|---|---|
| 1 | 63 | Schwerpunkt wählen | niemand kann alles, Grundlage für die übrigen Wege |
| 2 | 58 | Monsterjagd | zweite Strategie neben dem Einfluss |
| 3 | 61 | Der Wyrm kommt wieder | gemeinsame Abwehr, viel Bauen macht ihn stärker |
| 4 | 54 | Sturmsignal | nur falls die Jagd noch zu langsam ist |
| 5 | 59 | Erfinder | dritte Strategie, stärkt Kaelen |
| 6 | 56 | Wissen eintauschen | Zugang zur Forschung, erst nach Nr. 59 |
| 7 | 57 | Viertel reparieren | mildert Monsterschäden, zuletzt, weil es die Bedrohung senkt |

---

## 63. Schwerpunkt wählen: nicht alles zugleich

Vorgemerkt am 31.12.2026. Noch kein Code im Spiel, Regel 1 ist an einer Kopie gemessen.

**Anlass (Joachim):** Deshalb gibt es überhaupt mehrere Strategien: Niemand soll alle Wege zugleich ausbauen, alle Einflussbereiche dominieren, die meisten Häuser haben und die stärkste Abwehr. Neue Wege allein (Nr. 58, 59) lösen das nicht. Ohne Grenze baut der Führende sie einfach mit aus.

**Heute** (je 1.200 KI-Partien, 31.12.2026):

| Ein Spieler liegt am Ende allein vorn bei … | zu zweit | zu dritt |
|---|---|---|
| allen drei Einflussleisten | 37 % der Partien, er gewinnt dann zu 97 % | 21 %, gewinnt zu 82 % |
| dazu den meisten Gebäuden im Viertel | 21 % | 6 % |
| dazu der stärksten Abwehr (Kanonen, Geschütze, Schild) | 14 %, gewinnt zu 99 % | 2 %, gewinnt zu 96 % |

**Neu:**

1. **Zwei von drei:** Jeder kann nur auf zwei der drei Einflussleisten aufsteigen. Mit der ersten Stufe auf der zweiten Leiste ist die dritte für ihn geschlossen.
2. **Haus oder Wache:** Jede Wache (Nr. 61) belegt einen freien Bauplatz. Wer viel baut, hat weniger Platz für die Abwehr.

**Regel 1 gemessen** (je 1.200 KI-Partien, sonst heutige Regeln):

| | heute | 6 / 4 / 2 | 6 / 3 / 1 | **zwei von drei** |
|---|---|---|---|---|
| Alle drei Leisten allein vorn, zu zweit | 37 % | 31 % | 25 % | **0 %** |
| Alle drei Leisten allein vorn, zu dritt | 21 % | 7 % | 1 % | **0 %** |
| Siegquote Brida/Bram, zu zweit | 59 % | 55 % | 50 % | **50 %** |
| Siegquote Kaelen, zu zweit | 46 % | 48 % | 50 % | **51 %** |
| Siegquote Brida/Bram, zu dritt | 38 % | 32 % | 28 % | **29 %** |
| Siegquote Kaelen, zu dritt | 26 % | 27 % | 29 % | **29 %** |
| Abstand am Ende, zu zweit | 17,2 | 16,8 | 16,3 | **14,6** |

„6 / 4 / 2“ heißt: höchstens Stufe 6 auf der besten, 4 auf der zweiten und 2 auf der dritten Leiste. Mit „zwei von drei“ liegen zu zweit alle Champions zwischen 47 % und 51 %, zu dritt zwischen 29 % und 37 % (Rox vorn). Die Regel ist zugleich die einfachste.

**Grenzen der Messung:** Die KI wurde nicht angepasst und wählt ihre zwei Leisten nicht vorausschauend. Unterschiede von 2 bis 3 Prozentpunkten können Zufall sein. Regel 2 ist nicht gemessen, weil es Wachen noch nicht gibt.

**Noch nicht gelöst:** Wer die meisten Gebäude hat, gewinnt zu zweit auch mit Regel 1 rund 71 % der Partien (heute 68 %). Dagegen sollen Regel 2 und der stärkere Wyrm (Nr. 61) wirken.

**Offene Fragen:**

1. Was geschieht mit Bitten auf der geschlossenen Leiste? Bitten sind die Aufgaben der öffentlichen Gebäude, zum Beispiel „Marktstände zimmern“ im Handelshaus: 2 Holz und 1 Stein gegen 2 Ruf und 1 Stufe Wirtschaft. Ist die Leiste geschlossen, fiele die Stufe weg (Vorschlag: stattdessen 2 Ruf extra).

**Entschieden (Joachim, 31.12.2026):**

- **Erfindungen neben zwei Leisten:** erst messen, wenn Nr. 59 gebaut ist.
- **KI:** Sie wählt ihre Leisten gezielt, darf dabei aber nicht vorhersehbar werden. Umsetzung (Vorschlag): Die erste Leiste passt in etwa 60 % der Partien zum Champion, sonst ist sie zufällig. Die zweite richtet sich danach, wo die Mitspieler schwach sind.
- **Gideon:** Bonus gegen Monster, siehe Nr. 58.

**Alle vier Champions** (Siegquote, je 1.200 KI-Partien):

| | zu zweit heute | zu zweit mit Regel 1 | zu dritt heute | zu dritt mit Regel 1 |
|---|---|---|---|---|
| Kaelen | 46 % | 51 % | 26 % | 29 % |
| Gideon/Vesper | 46 % | 50 % | 32 % | 34 % |
| Rox | 46 % | 47 % | 34 % | 37 % |
| Brida/Bram | 59 % | 50 % | 38 % | 29 % |

**Messen:** dieselben Werte wie oben nach jedem weiteren Schritt.

## 58. Monsterjagd als eigene Strategie

Vorgemerkt am 31.12.2026. Noch kein Code.

**Anlass:** Fritjof befürchtet, dass Kämpfe gegen Mitspieler dem Spiel eine negative Stimmung geben. Der Kampf richtet sich deshalb gegen Monster und muss als Strategie mehr bringen: Wer jagt, soll Brida/Bram überholen können.

**Heute** (je 400 KI-Partien, 31.12.2026):

| | zu zweit | zu dritt |
|---|---|---|
| Erlegte Bestien je Partie, alle zusammen | 2,5 | 3,8 |
| Anteil der Bestien am gesamten Ruf | 7 % | 7 % |
| Partien, in denen der Wyrm fällt | 2 % | 3 % |

Eine Bestie bringt 3 Ruf, 1 Wissen und 1 Gold, der Schatzwal stattdessen Gold und einen Fund. Den Wyrm greift die KI nur bei mindestens 50 % Siegchance an.

**Neu** (Zahlen sind Startwerte):

1. **Trophäen:** Jede erlegte Bestie und jeder Treffer am Wyrm bringt eine Trophäe. Am Ende gibt es dafür eine vierte Wertung wie bei den Einflussleisten: 6 Punkte für die meisten Trophäen, bei Gleichstand zu zweit je 3, zu dritt wie bei den Leisten.
2. **Sammeln:** Wer drei verschiedene Arten erlegt hat, bekommt einmalig 5 Ruf.
3. **Mehr Beute:** Alle 2 statt 3 Runden erscheint eine neue Bestie.
4. **Matrose Raufbold:** Seine Verstärkung zählt gegen Bestien und den Wyrm doppelt, gegen Schiffe gar nicht.

Wie der Wyrm angreift und gemeinsam abgewehrt wird, steht in Nr. 61.

5. **Gideon als Monsterjäger** (Joachims Idee, so verstanden): Hat Gideon/Vesper alle 3 Kanonen, richtet jeder Treffer an Monstern 1 Schaden mehr an. Der Schatzwal fällt dann mit einem Treffer, und der Wyrm (Nr. 61) wird 3 statt 2 Felder zurückgeworfen.

**Gideons Bonus gemessen** (je 1.200 KI-Partien, mit „Zwei von drei“ aus Nr. 63, dazu testweise +1 Kampf gegen Monster): Er ändert heute nichts. Die Siegquote bleibt bei 50 % zu zweit und 34 % zu dritt. Fast alle Bestien fallen ohnehin beim ersten Treffer, und eine Bestie bringt zu wenig. Seine Wirkung zeigt sich erst mit Trophäen und dem neuen Wyrm. Alle 3 Kanonen hat Gideon in 60 % der Partien zu zweit und in 85 % zu dritt, der Bonus wäre also meist aktiv.

**Offene Fragen:**

1. Zählt der Schatzwal als Trophäe und als Art (Vorschlag: ja)?
2. Zählt der Wyrm als eigene Art für das Sammeln (Vorschlag: ja, ab dem ersten Treffer)?
3. Bleibt die Höchstzahl gleichzeitiger Bestien (2 zu zweit, 3 zu dritt)? Sie könnte Regel 3 ausbremsen (Vorschlag: erst so messen).
4. Werden mehr Bestien für friedliche Spieler zu lästig?
5. Heißt der Matrose weiter Raufbold oder besser Monsterjäger?
6. KI: gezielter jagen, auch den Wyrm.

**Messen:** Anteil der Bestien am Ruf, Siegquote der Spieler mit den meisten Trophäen und die Werte aus der Tabelle oben. Rox im Blick behalten, weil die KI mit Rox gern kämpft.

## 61. Der Wyrm kommt wieder: gemeinsam die Stadt verteidigen

Vorgemerkt am 31.12.2026, am selben Tag nach Joachims Vorbild „Catan: Städte & Ritter“ neu gefasst. Noch kein Code. Ersetzt die erste Fassung (4 Ruf für alle, die den Wyrm treffen, und Feuerschutz).

**Anlass:** Der Wyrm ist statisch und einmalig. Er taucht in Runde 7 auf, trifft dann jede Runde bei jedem ein Gebäude und fällt fast nie. Es gibt kein Näherkommen, keine Vorbereitung und keinen gemeinsamen Moment.

**Vorbild:** Die Barbaren rücken sichtbar näher und überfallen dann die Städte. Alle Ritter zählen zusammen. Danach müssen sie bezahlt werden, bevor sie wieder kämpfen, und die Barbaren beginnen von vorn.

**Schon vorhanden:** Der „Sold“. Stadtgeschütz und Ätherschild sind nach einem Wyrm-Treffer leer und werden für 1 Holz oder Stein neu geladen, ohne Arbeiter.

**Neu** (Zahlen sind Startwerte):

1. **Anflug:** Eine Leiste mit 5 Feldern zeigt, wie nah der Wyrm ist. Ab Runde 2 rückt er am Rundenende 1 Feld vor, bei der Hälfte der Würfe 2. Am Ende der Leiste greift er an und beginnt wieder von vorn. Das ergibt etwa 2 bis 3 Überfälle je Partie.
2. **Wachen:** Ein Angestellter stellt als Stadtaktion für 2 Gold eine Wache auf, höchstens 3 je Spieler. Jede belegt einen freien Bauplatz (Nr. 63).
3. **Gemeinsame Abwehr:** Beim Überfall zählen alle bereiten Wachen und geladenen Stadtgeschütze aller Spieler zusammen. Der Wyrm ist halb so stark, wie Gebäude in allen Vierteln stehen (aufgerundet, mindestens 2).
4. **Abgewehrt** (Abwehr mindestens so hoch wie seine Stärke): Wer am meisten beigetragen hat, bekommt 3 Ruf und 1 Trophäe (Nr. 58). Bei Gleichstand bekommt jeder der Besten 2 Ruf.
5. **Nicht abgewehrt:** Bei dem, der am wenigsten beigetragen hat, wird 1 Gebäude beschädigt, bei Gleichstand bei jedem davon. Wer höchstens 2 Gebäude im Viertel hat, wird verschont.
6. **Sold:** Nach jedem Überfall sind Wachen und Geschütze erschöpft. Eine Wache kostet 1 Gold, ein Geschütz wie heute 1 Holz oder Stein. Beides braucht keinen Arbeiter.
7. **Jäger halten ihn auf:** Auf den letzten 2 Feldern ist der Wyrm im Äther angreifbar. Ein Treffer bringt 1 Trophäe und wirft ihn 2 Felder zurück. Endgültig erlegt wird er nicht mehr.

**Was dafür wegfällt:** das Auftauchen in Runde 7, der Schaden in jeder Runde und die drei Treffer bis zum Tod.

**Beitrag zum Balancing:**

- Wer viel baut, macht den Wyrm stärker. Das trifft vor allem den Weg von Brida/Bram.
- Jäger, Baumeister und Erfinder können alle helfen: im Äther, mit Wachen und Geschützen oder mit dem Gold der Labore.
- Zusammenarbeit und Wettstreit greifen ineinander: Alle wollen abwehren, aber keiner will am wenigsten beitragen.
- **Gefahr:** Wer reich ist, kann sich die meisten Wachen leisten und sammelt den Ruf dafür ein. Die Schonung in Regel 5 bremst das nur teilweise.

**Offene Fragen:**

1. Würfel oder Lärm: Soll er statt zufällig schneller kommen, wenn in der Runde geentert oder gegen Mitspieler gekämpft wurde (Vorschlag: erst Würfel, das ist einfacher)?
2. Schützt der Ätherschild weiter das eigene Viertel (Vorschlag: ja, er fängt den Schaden ab, zählt aber nicht zur gemeinsamen Abwehr)?
3. Wie stark ist er im Luftkampf? Mit Stärke 10 fällt er fast nie (Vorschlag: 8, dann messen).
4. Greift er am Ende der letzten Runde immer an, als gemeinsames Finale (Vorschlag: ja)?
5. Können noch alle gemeinsam verlieren, wenn die Stadt zerstört ist (Vorschlag: Regel behalten, sie wird aber sehr selten)?
6. KI: Wann stellt sie Wachen auf und zahlt Sold (Vorschlag: sobald der Wyrm auf den letzten 2 Feldern steht und die Abwehr nicht reicht)?

**Messen:** Überfälle je Partie, Anteil der abgewehrten, wer die Belohnung bekommt und wer den Schaden. Gewinnt vor allem der ohnehin Führende die Belohnung, muss sie kleiner werden.

## 54. Neuer Fund: Sturmsignal (nur gegen Monster)

Vorgemerkt am 30.12.2026, am 31.12.2026 auf Monster beschränkt. Noch kein Code.

**Anlass:** Anfliegen und Angreifen kosten zwei Äther-Einsätze in zwei Zügen.

**Heute:** Beim Ernten taucht mit 25 % ein Fund auf: Baumeisterplan, Wyrmstachel oder Altes Siegel.

**Neu:** 📯 **Sturmsignal** (einmalig): In diesem Zug hast du zwei Äther-Einsätze statt einem. Der zweite muss ein Angriff auf eine Bestie oder den Schlundwyrm sein, nicht auf ein Schiff.

- Möglich ist beides: anfliegen und sofort angreifen oder zweimal angreifen.
- Es braucht zwei freie Leute, der Angriff ist also nicht gratis.

Bremsen gibt es keine mehr: Wer gegen ein Monster verliert, flieht ohnehin in den Hafen.

**Offene Fragen:**

1. Wann wird es eingesetzt: vor dem ersten Einsatz ansagen oder nach dem ersten entscheiden (Vorschlag: danach, das ist einfacher)?
2. Ist der zweite Angriff nicht möglich, etwa nach einer Flucht in den Hafen: Bleibt das Signal erhalten (Vorschlag: ja, verbraucht wird es erst mit dem zweiten Einsatz)?
3. Mit vier Funden wird jeder einzelne seltener. Bleibt es bei 25 % (Vorschlag: ja)?
4. KI: Wann setzt sie es ein (Vorschlag: nur bei guter Siegchance)?

**Messen:** nach Nr. 58 und 61. Wie oft wird es gefunden und genutzt, und wie oft wird der Wyrm damit zurückgeworfen?

## 59. Erfinder: Forschung als eigene Strategie

Vorgemerkt am 31.12.2026. Noch kein Code.

**Anlass:** Neben Bauen mit Einfluss und Monsterjagd (Nr. 58) fehlt eine dritte Linie. Wissen fließt heute vor allem in Labore und Einflussstufen und stärkt damit wieder den Weg von Brida/Bram.

**Neu:**

1. **Erfindungen:** Mit einem heilen Labor kann man als Stadtaktion eine Erfindung machen, der Reihe nach. Die Wirkung bleibt bis zum Ende der Partie.

| Erfindung | Wissen | Ruf | Wirkung |
|---|---|---|---|
| 🧭 Windkompass | 2 | 3 | Treibende Inseln beschädigen das Schiff nicht mehr |
| ⚙️ Äthermotor | 3 | 4 | Das Schiff fliegt 1 Schritt weiter |
| 🏗️ Erntekran | 4 | 5 | Jede Ernte bringt 1 mehr |
| 💠 Ätherherz | 5 | 8 | keine, das Meisterstück |

2. **Neue Wissensquelle:** Mit heilem Labor bringt die erste Ernte auf der oberen Ebene jede Runde 1 Wissen.
3. **Friedlich:** Alle können alle Erfindungen machen, niemand schnappt sie weg.

Zusammen kosten sie 14 Wissen und bringen 20 Ruf. Alle Zahlen sind geschätzte Startwerte.

**Die drei Linien:**

| Strategie | Ort | Lebt von | Passt zu |
|---|---|---|---|
| Baumeister | Stadt | Einfluss, Gebäude | Brida/Bram |
| Jäger (Nr. 58) | Äther | Kanonen, Militär, Trophäen | Gideon, Rox |
| Erfinder | beides | Labor, Wissen, Ernte | Kaelen |

**Offene Fragen:**

1. Feste Reihenfolge oder freie Wahl (Vorschlag: fest, das ist einfacher und hält das Ätherherz bis zum Schluss zurück)?
2. Wird das Labor beschädigt: Wirken fertige Erfindungen weiter (Vorschlag: ja, nur neue Erfindungen und die Wissensquelle ruhen)?
3. Schützt der Windkompass nur das Schiff (Vorschlag: ja, das Viertel nicht)?
4. Gibt es zusätzlich eine Wertung für die meisten Erfindungen, wie bei den Trophäen (Vorschlag: erst ohne messen)?
5. Rox fliegt schon 1 Schritt weiter. Wird das mit dem Äthermotor zu viel?
6. KI: Wann sammelt sie Wissen für Erfindungen, statt es für Einfluss auszugeben?

**Messen:** wie viele Erfindungen je Partie und in welcher Runde, Siegquote der Spieler mit den meisten Erfindungen, Siegquoten der Champions. Vor allem Kaelen (heute 47 % zu zweit, 27 % zu dritt) und Brida/Bram. Der Tausch aus Nr. 56 darf nicht zur billigen Abkürzung werden, die Grenze von 1 Wissen je Runde ist deshalb wichtig. Ziel: Alle drei Linien können gewinnen.

## 56. Wissen im Handelshaus eintauschen

Vorgemerkt am 30.12.2026. Noch kein Code.

**Wunsch:** Im Handel soll man auch Wissen bekommen.

**Heute:** Das Handelshaus tauscht nur 2 Holz gegen 1 Stein oder umgekehrt. Wissen gibt es unter anderem über die Forschungsleiste, Ereignisse beim Ernten und besiegte Bestien. Wem es fehlt, der kann kein Labor bauen (1 Wissen).

**Neu:** Als Stadtaktion im Handelshaus: Material **oder Gold** gegen 1 Wissen.

**Offene Fragen:**

1. Preis in Material (Vorschlag: 3 Holz oder Stein, beliebig gemischt, also teurer als der Tausch 2 : 1)?
2. Preis in Gold (Vorschlag: 3 Gold)? Beim Einfluss ersetzt 1 Wissen heute 2 Gold, mit Politiker 1 Gold. Bei 3 Gold lohnt sich der Umweg über Wissen dort also nie. Zum Material passt es auch, weil der Schwarzmarkt 2 Ressourcen gegen 2 Gold tauscht.
3. Wie oft (Vorschlag: höchstens 1 Wissen je Runde, egal womit bezahlt)?
4. Auch umgekehrt, Wissen gegen Material (Vorschlag: nein)?
5. KI: Soll sie tauschen, wenn ihr nur Wissen für einen Bau oder eine Einflussstufe fehlt (Vorschlag: ja)?

**Messen:** Wissen bezahlt auch Einfluss. Der Tausch darf Brida/Bram nicht noch stärker machen (Ausgangswerte bei Nr. 53 in `RESERVE-PATCH.md`).

## 57. „Eigenes Viertel reparieren“ repariert alles

Vorgemerkt am 30.12.2026. Noch kein Code.

**Wunsch:** Nach „Eigenes Viertel reparieren“ sollen alle beschädigten Gebäude im Viertel wieder heil sein.

**Heute:** Ein Einsatz repariert 1 Gebäude, dazu 1 mehr je heiler Werkstatt, also höchstens 3. Jedes kostet 1 Holz oder Stein.

**Neu:** Ein Einsatz repariert alle beschädigten Gebäude im eigenen Viertel. Zerstörte Gebäude müssen weiter neu gebaut werden.

**Entschieden (30.12.2026):** Die Werkstatt repariert weiterhin nur am Schiff kostenlos. Im Viertel gibt es keine Gratis-Reparatur, sonst würde der Ätherschild überflüssig. Ihr bisheriger Bonus „1 Gebäude mehr“ entfällt im eigenen Viertel ersatzlos, weil ohnehin alles repariert wird.

**Offene Fragen:**

1. Kosten (Vorschlag: weiter 1 Holz oder Stein je Gebäude)?
2. Reicht das Material nicht für alle (Vorschlag: so viele reparieren, wie bezahlbar sind)?
3. Gilt das auch für öffentliche Gebäude (Vorschlag: nein, dort bleibt alles wie heute, auch „1 Gebäude mehr“ je Werkstatt, denn jedes Gebäude bringt ein Fähnchen, das 3 Punkte zählt)?

**Messen:** Schäden im Viertel, etwa durch den Schlundwyrm, wiegen dann weniger. Bleibt er bedrohlich genug?
