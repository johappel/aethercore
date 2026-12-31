# Änderungen 43–47, 50 und 51 (umgesetzt)

Umgesetzt am 30.12.2026. Nr. 42, 48 und 49 bleiben in RESERVE-PATCH.md.

Beim Einbau so entschieden (bitte bestätigen oder ändern):

**43 Monster und Kampf**
- Modelle und Animation zusammen: Schlundwyrm, Ätherqualle, Sturmrochen, Rostharpyie und Schatzwal.
- Ein Kampf dauert 1,7 Sekunden: drei Schüsse, Treffer oder Abwehr mit Gegenschlag, erst danach Rückzug. Gilt auch zwischen Schiffen.
- „Schneller zeigen“ und reduzierte Bewegung lassen die Szene weg.
- Stärke, Lebenspunkte und Sanduhr stehen weiter darunter. Den Schatzwal zeigt jetzt auch ♥ an.
- Am Touchscreen schweben die Bestien nicht, und Rauch steht still (Akku und Leistung).

**44 Baustellen**
- Grundmauern im eigenen Umriss, Pfähle mit Schnur, Holz und Stein, eine Tafel in der Farbe des späteren Dachs. Den Namen zeigt wie bisher das Mouseover, am Touchscreen das Schild.
- Die Mauern wachsen nicht mit: Das Stadtlager gehört keinem bestimmten Gebäude.
- Die Turmruine bleibt. Nur der durchscheinende Ratssaal davor ist jetzt eine Baustelle.

**45 Schäden**
- Schiff in zwei Stufen: 1–2 Schaden Flicken, ab 3 Löcher, Schlagseite und Rauch.
- Auch Handelshaus, Taverne und Denkmal. Höchstens drei Rauchsäulen je Viertel.

**46 Einfluss**
- Der Politiker zahlt 1 / 2 / 3 Gold. Altes Siegel und Gesuche bleiben gratis. Gilt sofort, auch in laufenden Partien.

**47 Anflug mit Angriff**
- Nur im Finale und frühestens ab Runde 7, ab 30 Punkten Rückstand, mit voller Flugweite, nur gegen das Schiff des Führenden.
- Kein eigener Knopf: Der Führende steht unter „Kämpfen“ zur Wahl. Das Spiel landet neben ihm, möglichst eine Ebene höher.

**50 Bremsen**
- Wer noch nicht eingestiegen ist, zählt beim Deckel mit. Wer durch Haus, Wirtschaft 6 oder Militär 6 dazukäme, verfällt; vor dem Hausbau steht das dabei.
- Neue Angestellte haben immer Wert 1, ein Austausch lohnt also nie und fehlt deshalb. Matrosen lassen sich weiter tauschen.
- Wer schon mehr als 8 Leute hat, behält sie.
- Ein Arbeiter ohne heiles Dach zählt genau 1, ohne Werkstattbonus.

**51 Regierungssitz**
- Es genügt, dass Handelshaus oder Taverne gebaut ist, auch beschädigt. Der Ruf bleibt bei 3 je Anteil. Ein schon gebauter Sitz bleibt.

**Online:** Die Regelnummer steigt. Laufende Partien gehen weiter, offene Einladungen aus der alten Version müssen neu verschickt werden.

## Gemessen (KI gegen KI, vorher → nachher)

| | zu zweit (je 3000) | zu dritt (je 1500) |
|---|---|---|
| Abstand nach Runde 5 | 9,4 → 9,0 | 13,4 → 12,8 |
| Abstand nach Runde 9 | 17,0 → 16,4 | 21,7 → 21,8 |
| Abstand am Ende | 22,8 → 17,2 | 30,7 → 22,1 |
| Partien mit mindestens 30 Punkten Abstand | 30 % → 14 % | 47 % → 21 % |
| Leute je Spieler am Ende | 5,7 → 5,5 | 6,6 → 6,1 |
| Führender nach Runde 5 gewinnt | 65 % → 63 % | 47 % → 46 % |

- Vor dem Finale ändert sich der Abstand kaum, am Ende deutlich. Alle Änderungen wurden zusammen gemessen; welche wie viel beiträgt, ist nicht getrennt.
- **Regierungssitz:** Sein Erbauer gewinnt zu zweit weiter 60 % (vorher 59 %), auch als zweites Gebäude 60 %. Die neue Reihenfolge allein nimmt den Vorteil also nicht.
- **2 statt 3 Ruf je Anteil (nachgemessen am 30.12.2026, nur KI gegen KI):** bleibt bei 3. Der Erbauer gewinnt mit 3 / 2 / 0 Ruf zu zweit 60,3 / 59,6 / 58,0 % (je 6000 Partien), zu dritt 41,4 / 40,6 / 38,7 % (je 3000). Er hat nur rund 1,2 Anteile mehr als die anderen und liegt zu zweit schon vor dem Bau im Schnitt 2,2 Punkte vorn. Lag er nicht vorn, gewinnt er zu zweit 41 % (Taverne: 35 %); woher dieser Rest kommt, ist nicht geklärt.
- **Brida** gewinnt zu zweit 60 % (vorher 58 %), zu dritt 39 % (vorher 36 %).

---

Der ursprüngliche Plan mit den offenen Fragen:

## 43. Monster als 3D-Modelle, Kampf animieren

**Heute:** Monster sind flache Zeichen (🐉, 🐋, 🦑) über der 3D-Welt mit Stärke und Sanduhr.

**Idee:** Eigene 3D-Modelle für Schlundwyrm und die Bestien, dazu eine kurze Kampfszene.

**Offene Fragen:**

1. Zuerst nur die Modelle (mit leichtem Schweben) und die Animation später?
2. Wie viel Animation: Kanonenschuss, Treffer oder Abwehr, Rückzug? Höchstens etwa 2 Sekunden, mit „Schneller zeigen“ und reduzierter Bewegung abkürzbar.
3. Gilt die Animation auch für Kämpfe zwischen Schiffen?
4. Stärke, Lebenspunkte und Sanduhr müssen lesbar bleiben.

## 44. Ungebaute Stadtgebäude als Grundmauern

**Heute:** Ein ungebautes Gebäude steht als durchscheinendes Abbild („Ghost“) auf seinem Platz.

**Idee:** Stattdessen eine Baustelle: Grundmauern im Umriss des Gebäudes, eventuell Pfähle, Schnur und ein Stapel Holz oder Stein.

**Offene Fragen:**

1. Soll man erkennen, welches Gebäude dort entsteht (Schild mit Name, eigener Grundriss)?
2. Sollen die Mauern mit den gelieferten Rohstoffen wachsen?
3. Gilt das auch für die Turmruine in der Mitte (vermutlich nein)?

## 45. Schäden an Gebäuden und Schiffen im 3D-Modell

**Heute:** Die Modelle der Häuser, Werkstätten, Labore und Schiffe sehen auch beschädigt heil aus.

**Idee:** Beschädigte Gebäude mit eingestürztem Dach, Trümmern und Rauch; beschädigte Schiffe mit Rissen oder Flicken in der Hülle, Schlagseite und Rauch, je nach Schadenshöhe.

**Offene Fragen:**

1. Wie viele Stufen beim Schiff (Vorschlag: angeschlagen und schwer beschädigt)?
2. Auch die öffentlichen Gebäude in der Stadt?
3. Rauch auf dem Handy: reicht die Leistung?

## 46. Einfluss: höhere Stufen kosten mehr

**Anlass:** In einer Partie zu zweit stand es in Runde 9 bei 91 : 22. Einfluss brachte dem Führenden 30 der 69 Punkte Abstand (12 Ruf für Stufe 5 und 6, 18 in der Endwertung), er hatte 12 Einsätze darauf verwendet, die andere Seite einen.

**Heute:** Jede Stufe kostet gleich viel: 1 Wissen oder 2 Gold (mit Politiker 1 Gold).

**Neu:**

| Stufe | Kosten |
|---|---|
| 1–2 | wie heute |
| 3–4 | doppelt: 2 Wissen oder 4 Gold |
| 5–6 | dreifach: 3 Wissen oder 6 Gold |

Vorgehen: nur diese Änderung, danach mit KI-Partien nachmessen.

**Offene Fragen:**

1. **Politiker:** Zahlt er bei Gold die Hälfte, also 1 / 2 / 3 Gold (Vorschlag)?
2. **Altes Siegel:** Bleibt es eine Gratisstufe, auch bei Stufe 5 und 6?
3. **Gratisstufen aus Gesuchen:** Bleiben sie unverändert (Vorschlag: ja)?
4. **Laufende Partien:** Gelten die neuen Kosten sofort?
5. **KI:** Muss ihre Bewertung der Einfluss-Aktionen angepasst werden?

---

**Anlass für 47:** Eine Partie zu zweit stand in Runde 12 bei 17 : 110. Bis Runde 10 hatte der Führende 81 Einsätze, die andere Seite 50. Angriffe auf den Führenden liefen ins Leere, weil er wegfliegen konnte, und Stadtschäden trafen vor allem den Schwächeren. „Zurückliegend“ heißt mindestens 30 Punkte Rückstand, frühestens ab Runde 7.

## 47. Anflug mit Angriff in einem Einsatz

**Heute:** Fliegen und Kämpfen sind beides Äther-Einsätze, pro Zug gibt es einen. Das Ziel kann vor dem Angriff wegfliegen.

**Neu:** Wer zurückliegt, darf im Finale in einem Einsatz fliegen und den Führenden angreifen.

**Offene Fragen:**

1. Erst im Finale, obwohl „zurückliegend“ schon ab Runde 7 zählt (Vorschlag: ja)?
2. Volle Flugweite oder weniger (zum Beispiel 2 Felder kürzer)?
3. Nur gegen Schiffe, oder auch gegen Bestien und den Wyrm?

## 50. Drei Bremsen gegen die frühe Entscheidung

**Anlass:** Frithjofs Kritik an den Aufholhilfen und die Frage, welche Regeln eine so frühe Entscheidung möglich machen: Arbeiter, Einkommen und Einfluss verstärken sich gegenseitig, und gebremst wird erst im Finale. Die Bremsen gelten für alle gleich.

1. **Einfluss teurer:** wie Nr. 46 (Stufe 3–4 doppelt, 5–6 dreifach).
2. **Arbeiterdeckel:** Höchstens 8 Arbeiter samt Anführer. Häuser darf man weiter bauen (Ruf und Endpunkte bleiben), nur kommen keine Leute mehr dazu. Wer voll ist, kann noch einen Matrosen gegen einen besseren tauschen.
3. **Schaden ohne Totalausfall:** Ein Arbeiter aus einem beschädigten oder zerstörten Wohnhaus zählt 1 statt 0.

Vorgehen: zuerst 1 und 2, dann mit KI-Partien den Abstand in Runde 5 und am Ende messen.

Überschlag an der Partie mit 17 : 110 (Runde 1–10): ohne Deckel 81 zu 50 Einsätze, mit 8 Arbeitern 71 zu 50. Den frühen Vorsprung (Runde 2: 6 zu 4) verhindert der Deckel nicht.

**Offene Fragen** (zu Punkt 1 siehe Nr. 46):

1. **Freie Plätze im Deckel:** Zählt ein angeheuerter Matrose, der noch nicht eingestiegen ist, schon mit (Vorschlag: ja)?
2. **Voll:** Verfällt ein Angestellter, der durch ein Haus, Wirtschaft 6 oder Militär 6 dazukäme, oder rückt er nach, sobald Platz ist (Vorschlag: er verfällt, angezeigt vor dem Bau)?
3. **Besserer Angestellter:** Darf er einen schwächeren ersetzen (Vorschlag: ja)?
4. **Laufende Partien:** Wer schon mehr als 8 hat, behält sie (Vorschlag: ja)?
5. **KI:** Muss sie den Deckel beim Bauen und Anheuern mitrechnen?

## 51. Regierungssitz nicht als erstes Gebäude

**Anlass:** Frithjof meint, wer den Regierungssitz als erstes baut, hat einen Vorteil gegenüber den anderen Gebäuden. In 3000 Partien KI gegen KI zu zweit gewann der Erbauer des ersten Gebäudes mit dem Handelshaus 47 % (2452 Partien, Einfluss-Stufen am Ende 6,8 : 7,6), mit dem Regierungssitz 63 % (548 Partien, 11,6 : 9,0). Das zeigt einen Zusammenhang, beweist aber nicht die Ursache.

**Neu:** Den Regierungssitz darf man erst bauen, wenn das Handelshaus oder die Taverne steht.

**Offene Fragen:**

1. **Nachmessen:** Bleibt der Vorteil, wenn er als zweites Gebäude kommt?
2. **Ruf:** Zusätzlich 2 statt 3 Ruf je Anteil, wie bei Handelshaus und Taverne?
3. **Anzeige:** Die Bauaktion nennt die fehlende Voraussetzung.
4. **Laufende Partien:** Ein schon gebauter Regierungssitz bleibt (Vorschlag: ja).
5. **KI:** Muss sie die Reihenfolge beachten?
