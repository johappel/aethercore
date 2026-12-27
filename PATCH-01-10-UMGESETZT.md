# Nächste Änderungen

Sammelstelle für Vorschläge. Nr. 1 bis 10 sind eingebaut (Stand 26.12.2026), außer der „Letzten Fahrt“ (Nr. 8, Punkt 3). Zahlen sind geschätzt und nur mit KI gegen KI durchgespielt, nicht von Menschen.

Beim Einbau so entschieden (bitte bestätigen oder ändern):
- **Vorläufige Vorschläge übernommen:** Brida/Bram, die neuen Schicksalsmarken, der Name Schatzwal.
- **Nr. 2:** Normal ist Grundwert + Verstärkung = 3, stark 4 (+2 Gold), Veteran 5 (+4 Gold). Erneuern kostet 1 Gold oder 1 Wissen und keinen Arbeiter.
- **Nr. 4:** Die neuen Stufen brauchen kein Wohnhaus oder Labor mehr. Nur das Abwehrgeschütz braucht weiter Regierungssitz und heile Werkstatt. Der Ätherschild wird nicht mehr doppelt.
- **Nr. 5:** Wählbar sind die freien Hafenfelder.
- **Nr. 9:** Die Rostharpyie nimmt zuerst Fracht, sonst 1 Gold.
- **Nr. 10:** Zwei neue Ereignisse („Das Floß der Gestrandeten“, „Signalfeuer der Karawane“). „Anheuern“ gilt für Matrosen, nicht für Fachleute.

## Übersicht

| Nr. | Vorschlag | Von | Offene Fragen |
|---|---|---|---|
| 1 | Matrosen und Angestellte über Wohnhäuser | Fritjof | geklärt |
| 2 | Matrosen in Stufen, Auslage erneuern | Fritjof | geklärt |
| 3 | Export von Spielstand und Verlauf | Fritjof | nein |
| 4 | Einfluss mit 6 Stufen | Fritjof | geklärt |
| 5 | Startpunkt wählen | Fritjof | geklärt |
| 6 | Neuer Anführer (Äther 1, Stadt 3) | gesammelt | Name noch bestätigen |
| 7 | Frachtverlust selbst wählen | gesammelt | geklärt |
| 8 | Kürzeres Endspiel mit Finale | gemeinsam | Idee für gut befunden |
| 9 | Unterschiedliche Bestien und eine vierte Art | Fritjof (vierte Art) | ja |
| 10 | Ereignisse, die Anheuern oder Handeln erlauben | Fritjof | geklärt |

## 1. Matrosen und Angestellte über Wohnhäuser

Heute: Ein Wohnhaus gibt 2 Ruf und einen Matrosenplatz, jedes zweite einen Angestellten. Matrosen muss man in der Taverne anheuern.

Vorschlag:
- 1., 3., 5. Wohnhaus: ein Angestellter
- 2., 4., 6. Wohnhaus: ein Matrosenplatz (kein geschenkter Matrose, angeheuert wird weiter in der Taverne)

Geklärt: Die ungeraden Häuser bringen nur den Angestellten. Damit gibt es weniger Matrosenplätze als heute, wo jedes Wohnhaus einen bringt.

## 2. Matrosen in Stufen

| Art | Wert bis | Häufigkeit |
|---|---|---|
| normal | 3 | häufig |
| stark | 4 | selten |
| Veteran | 5 | sehr selten |

- Je Art gibt es Varianten zwischen Grundwert und Verstärkungen.
- Die Kosten steigen mit der Stärke.
- Die Auslage lässt sich für Gold oder Altes Wissen erneuern.

Geklärt: Der Wert ist Grundwert plus Verstärkung, beim Raufbold also Grundwert plus Kampfkraft.

## 3. Export von Spielstand und Verlauf

Auf dem Tablet kommt man nicht an die Entwicklertools. Ein Knopf soll den gesamten Spielstand samt Ablauf ausgeben, damit man beides einer KI geben kann.

Hinweis: Das Protokoll im Spielstand behält nur die letzten 80 Zeilen (`engine.js`, `log`). Für den ganzen Ablauf muss es vollständig gespeichert werden.

## 4. Einfluss mit 6 Stufen

Abschrift einer handgeschriebenen Skizze. Heute hat jede Leiste 3 Stufen.

| Stufe | Militär | Wirtschaft | Forschung |
|---|---|---|---|
| 1 | Abwehrgeschütz +1 | +1 Holz je Runde | +1 Wissen je Runde |
| 2 | Schicksalsmarken verbessern | +1 Stein je Runde | Auslage 1× je Runde kostenlos erneuern |
| 3 | Abwehrgeschütz +1 | +1 Gold je Runde | 1× je Runde Würfel neu werfen |
| 4 | Schicksalsmarken verbessern | sofort +3 Holz, Stein, Gold | Kosten um 1 reduziert |
| 5 | +3 Ruf | +3 Ruf | +3 Ruf |
| 6 | +1 Matrose, +3 Ruf | +1 Angestellter, +3 Ruf | Anführer +1 Aktion, +3 Ruf |

Geklärt:
- Forschung 4 senkt die Kosten für Bauen (1 Material), Anheuern (1 Gold) und Einfluss (1 Gold).
- Die Endwertung bleibt (6 Punkte für die höhere Stufe).

Vorschlag für die Schicksalsmarken (noch zu bestätigen). Heute liegen im Beutel −2, −1, −1, 0, 0, +1, +1, +2, +2, +3:
- **Stufe 2:** Aus der −2 wird eine 0 (im Schnitt etwa +0,6 je Kampf).
- **Stufe 4:** Aus einer −1 wird eine +2 (noch einmal etwa +0,9 je Kampf).

## 5. Startpunkt wählen

Man sucht sich zu Beginn den Startpunkt des eigenen Schiffs aus.

## 6. Neuer Anführer

- Äther 1, Stadt 3 (zusammen 4, wie bei den anderen)
- Bonus: Start mit je 1 Stufe auf zwei Einflussleisten

Geklärt:
- Die zwei Leisten wählt man selbst.
- Zusammen mit Nr. 4 ist der Bonus stark und wird getestet.

Vorschlag für Name und Figur (noch zu bestätigen): **Brida, die Baumeisterin** (männlich: **Bram, der Baumeister**). Lederschürze, Messwinkel und eine Rolle Baupläne unter dem Arm.

## 7. Frachtverlust selbst wählen

Heute: Passt nach einem Schaden nicht mehr alles in den Frachtraum, geht das Material vom größeren Stapel verloren, bei Gleichstand Holz (`engine.js`, `damage`).

Geklärt: Man wählt selbst, was über Bord geht, in beliebiger Mischung. Bei 2 verlorenen Plätzen also 2 Holz, 2 Stein oder je 1. Beim Absturz geht weiter alles verloren.

## 8. Kürzeres Endspiel mit Finale

Problem: Ab Runde 6 zieht sich das Spiel, und wer zurückliegt, kann kaum noch kippen. Heute endet die Partie, wenn das Denkmal steht und jemand 40 Ruf hat, spätestens nach Runde 14.

**Zuerst testen:**
1. **Festes Finale:** Steht das Denkmal, folgen noch genau 3 Runden. Die 40 Ruf als Bedingung fallen weg, spätestens nach Runde 12 ist Schluss.
2. **Doppelter Umsturz:** In diesen 3 Runden bringt ein Sieg über einen ranghöheren Kapitän +6 Ruf statt +3, der Verlierer verliert 4 statt 2.

**Falls das nicht reicht:**

3. **Letzte Fahrt:** Wer zurückliegt, darf einmal ein großes Wagnis eingehen (etwa ins Nest des Schlundwyrms). Gelingt es, gibt es 8 Ruf, sonst ist die Fracht weg und das Schiff beschädigt.

**Ergänzend:** Deutlicher anzeigen, was eine Einflussstufe kippt, z. B. „1 Stufe Militär: +6 für dich, −6 für Gideon“.

**Warum 3 Runden:** In 2 Runden ist ein Angriff oft nicht zu schaffen, weil man erst rüsten und hinfliegen muss. Außerdem sind Schiffe im Hafen unangreifbar (`engine.js`, `targets`), die Führung könnte also abwarten. Im Finale schützt der Hafen deshalb nicht mehr vor Angriffen.

**Kein Denkmal bis Runde 10:** Das Finale beginnt trotzdem, die Runden 10 bis 12 sind dann die letzten. Das Denkmal darf im Finale noch gebaut werden und bringt wie immer seinen Ruf.

**Rüstung, wenn das Handelshaus spät kommt** (Kanonen gibt es nur dort):
- **Schwarzmarkt:** Ab Finalbeginn kann man Kanonen auch ohne Handelshaus kaufen, zum selben Preis.
- **Außenseiterbonus:** Wer im Finale einen ranghöheren Kapitän angreift, bekommt Kampfkraft +1, ab 8 Ruf Rückstand +2.

## 9. Unterschiedliche Bestien und eine vierte Art

Heute: Ätherqualle, Sturmrochen und Rostharpyie haben dieselben Regeln, nur der Name ist zufällig (Stärke 4 oder 5, 1 Treffer, Angriff nach 3 Runden, 1 Schaden; Sieg bringt 3 Ruf, 1 Wissen, 1 Gold). Anders ist nur der Schlundwyrm (Stärke 8, 3 Treffer, trifft die Stadt).

Vorschlag (neue Eigenheiten für die drei, dazu der **Schatzwal** als vierte Art, Name vorläufig):

| Monster | Stärke | Treffer | Angriff | Eigenheit | Belohnung |
|---|---|---|---|---|---|
| Ätherqualle | 4–5 | 1 | nach 3 Runden, 1 Schaden | klebt: das Schiff fliegt in der nächsten Runde 1 Schritt weniger | 3 Ruf, 1 Wissen, 1 Gold |
| Sturmrochen | 4–5 | 1 | nach **2** Runden, 1 Schaden | schnell | 3 Ruf, 1 Wissen, 1 Gold |
| Rostharpyie | 4–5 | 1 | nach 3 Runden, **kein** Schaden | Diebin: nimmt 1 Gold oder Fracht | 3 Ruf, 1 Wissen, 1 Gold |
| Schatzwal (neu) | 6 | 2 | greift nicht an | verschwindet nach 3 Runden; Beute für den letzten Treffer | 5 Gold, 1 Inselfund |
| Schlundwyrm | 8 | 3 | alle 2 Runden auf die Stadt, Wucht 2 | jeder Treffer schwächt ihn | 10 Ruf, 2 Wissen, 1 Gold |

**Belohnung je Treffer aufteilen.** Heute bekommt beim Schlundwyrm alles, wer den letzten Treffer landet. Weil jeder Treffer ihn schwächt, lohnt sich Abwarten. Die Tabelle oben zeigt die Gesamtbelohnung, verteilt wird sie so:

| Monster | 1. Treffer | 2. Treffer | 3. Treffer |
|---|---|---|---|
| Schlundwyrm | 3 Ruf | 3 Ruf | 4 Ruf, 2 Wissen, 1 Gold |
| Schatzwal | 2 Gold | 3 Gold, 1 Inselfund | – |

## 10. Ereignisse, die Anheuern oder Handeln erlauben

Zusätzliche Ereignisse, deren Belohnung eine Aktion ist, als stünde das passende Gebäude schon:
- **Anheuern** (sonst nur mit Taverne)
- **Handeln** (sonst nur mit Handelshaus)

Geklärt:
- Man bekommt einen Gutschein, den man einmal und zu einem beliebigen Zeitpunkt einlöst.
- Die normalen Kosten fallen weiter an. Mit Forschung Stufe 4 (Nr. 4) sind sie um 1 reduziert.
- Beim Handeln wählt man eine Aktion des Handelshauses, zum Beispiel Tauschen oder eine Kanone kaufen. Das hilft auch beim Rüsten für das Finale (Nr. 8).
