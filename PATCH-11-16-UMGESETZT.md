# Patch Nr. 11 bis 16 (umgesetzt am 27.12.2026)

Rückmeldungen von Fritjof und Ergänzungen aus der Simulation. Die früheren Nr. 1 bis 10 stehen in [PATCH-01-10-UMGESETZT.md](PATCH-01-10-UMGESETZT.md). Neue Vorschläge kommen wieder in `NAECHSTER-PATCH.md`.

## Entschieden und eingebaut

| Nr. | Vorschlag | So eingebaut |
|---|---|---|
| 11 | Anheuern und Ersetzen über die Auslage | Ein Knopf je Matrose der Auslage, danach in der unteren Leiste antippen, wer geht; mit Abbrechen. Gilt auch für Gutscheine. |
| 12 | Brida/Bram nur 1 Stufe zu Beginn | Eine Leiste nach Wahl. |
| 13 | Forschung 4: +1 auf den Würfel | Die ganze Verbilligung entfällt. Wer ab 2 gewinnt, gelingt damit immer. |
| 14 | Schlundwyrm 70 % | Stärke 10, 9, 8: 70 % für den ganzen Sieg auf gleicher Ebene mit Veteran, 3 Kanonen, Militär 4. |
| 15 | Letzte Fahrt | Ab 8 Ruf Rückstand, nur im Finale, einmal je Partie, ein Äther-Einsatz, 4–6 bringt 8 Ruf, sonst Fracht weg und 3 Schaden. |
| 16 | KI nutzt die Stärken der Anführer | Brida setzt auf Einfluss, Rox entert lieber, die KI greift den Wyrm bei mindestens 50 % je Angriff an und nutzt die Letzte Fahrt. |

**Experimentell (Nr. 15):** Die Forschungsboni (+1 und Neuwurf) zählen bei der Letzten Fahrt mit. Damit steigt die Chance von 50 % auf bis zu 89 %. Eventuell sollte die Fahrt ohne Boni bleiben.

**Nach dem Einbau simuliert (3000 Partien KI gegen KI):** Siegquote Rox 59 %, Gideon 50 %, Brida 47 %, Kaelen 45 %. Der Wyrm wird in 3,5 % der Partien besiegt (vorher 5,5 %). Die Letzte Fahrt kommt in 87 % der Partien vor und dreht in 6 % der Fahrten den Sieg. Zu beobachten: Ist Rox zu stark, und ist die Fahrt zu häufig?

Die Abschnitte unten sind der Stand der Vorschläge vor dem Einbau.

## 11. Anheuern und Ersetzen über die Auslage

Heute: Jede mögliche Paarung steht als eigener Knopf in der Liste („A ersetzt B“).

Vorschlag:
- In der Auslage steht bei jedem Matrosen **Anheuern** (ein Platz ist frei) oder **Ersetzen** (alle Plätze sind belegt).
- Man wählt einen Matrosen aus der Auslage.
- Beim Ersetzen klickt man danach auf den eigenen Matrosen, der gehen soll.

Offen:
- Soll man beim zweiten Klick die Matrosen in der unteren Leiste antippen, oder erscheint eine eigene Auswahl?
- Vorschlag (noch zu bestätigen): Die Auswahl lässt sich abbrechen, solange kein Matrose ersetzt ist. Gutscheine zum Anheuern nutzen denselben Ablauf.

## 12. Brida/Bram nur noch 1 Stufe zu Beginn

Heute: Start mit je 1 Stufe auf zwei Einflussleisten (Nr. 6). Das ist zu stark.

Geklärt: Start mit **1 Stufe auf einer Leiste** nach Wahl.

## 13. Forschung 4: +1 auf den Würfel statt billiger

Heute: Forschung 4 macht Bauen (1 Material), Anheuern (1 Gold) und Einfluss (1 Gold) billiger.

Vorschlag: Die Verbilligung entfällt, dafür gibt es **+1 auf das Würfelergebnis** (gewürfelt wird nur bei Wagnissen beim Ernten).

Offen:
- Entfällt die ganze Verbilligung oder nur die beim Bauen?
- Hinweis: Wer schon ab 2 gewinnt (guter Ernter oder Glückspilz), gelingt mit +1 immer. Ist das gewollt?

## 14. Schlundwyrm: 70 % Siegchance

Ziel: 70 % mit 3 Kanonen, einem Veteran-Raufbold (Kampfwert 5) und Militär Stufe 4.

Heute (Stärke 8, 7, 6), mit 3 Schicksalsmarken und ohne Wyrmstachel: Der erste Treffer gelingt zu 97,5 %, der zweite und dritte sicher. Von oben (Höhe +1) gelingen alle drei sicher. Der Wyrm muss also deutlich stärker werden.

| Stärke je Treffer | gleiche Ebene: alle 3 Angriffe treffen | von oben |
|---|---|---|
| 10, 9, 8 | 70 % | 89 % |

Offen:
- Gelten die 70 % für den **ganzen Sieg** (drei Treffer ohne Fehlschlag) oder **je Angriff**? Je Angriff wären es etwa Stärke 11 (61 %) oder 10 (78 %).
- Gelten sie auf gleicher Ebene oder von oben?
- Gideon (4 Marken) käme bei 10, 9, 8 auf gleicher Ebene auf etwa 95 %. Ist das in Ordnung?
- Ein Veteran ist selten (7 % je Matrose in der Auslage). Ohne ihn wird der Wyrm entsprechend schwerer.

## 15. Letzte Fahrt

Aus Nr. 8, Punkt 3. War dort nur für den Fall vorgesehen, dass Finale und doppelter Umsturz nicht reichen, und kommt jetzt in den nächsten Patch.

Wer zurückliegt, darf einmal ein großes Wagnis eingehen (etwa ins Nest des Schlundwyrms). Gelingt es, gibt es **8 Ruf**, sonst ist die **Fracht weg und das Schiff beschädigt**.

Offen, mit Vorschlägen (noch zu bestätigen):
- **Ab wann gilt man als zurückliegend?** Vorschlag: ab 8 Ruf Rückstand, wie beim Außenseiterbonus.
- **Wann ist die Fahrt möglich?** Vorschlag: nur im Finale, einmal je Partie.
- **Wie wird entschieden?** Vorschlag: ein Würfelwurf, Erfolg bei 4–6 (50 %). Zählen dabei der Bonus aus Nr. 13 und das neue Würfeln aus Forschung 3?
- **Was kostet sie?** Vorschlag: den Einsatz eines Matrosen oder des Anführers im Äther.
- **Wie viel Schaden gibt es?** Vorschlag: 3, wie bei einer Niederlage gegen eine Bestie.

## 16. KI nutzt die Stärken der Anführer

Heute: Die KI bekommt die Fähigkeiten nur über die Regeln mit und plant für alle Anführer gleich.

- Brida/Bram setzt stärker auf Einfluss. In der Simulation: 49 auf 53 % Siegquote, mit nur 1 Startstufe (Nr. 12) 43 auf 48 %.
- Rox entert lieber. In der Simulation: 48 auf 56 %.
- Kaelen bleibt, wie bisher (kein Unterschied messbar). Gideon bleibt auch: Einfach mehr zu kämpfen hat geschadet.
- Passend zu Nr. 14 und 15 muss die KI den stärkeren Schlundwyrm noch angreifen und die Letzte Fahrt nutzen. Ohne Anpassung greift sie den Wyrm mit Stärke 10 nie an.
