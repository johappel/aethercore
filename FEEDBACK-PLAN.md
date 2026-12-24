# Aethercore: Spieler-Feedback, sortiert und bewertet

Stand 24.12.2026. Aufwand: **klein** = Text/Anzeige, **mittel** = neue Oberfläche oder einzelne Regel, **groß** = neues System mit KI-Gegner und Balancing.

## 0. Erledigt
- Pluszeichen im Heldentableau entfernt.
- Paket 1: Anführer startet auch aus dem Hafen, höchstens 3 offene Aufträge, Punktestand mit Rechenweg, Kampfrechnung, Äther/Stadt-Beschriftung, Harpunen- und Absturztext, Stadtansicht ohne Ätherraum, Kostenübersicht.
- Paket 2: Bestien greifen nach 3 Runden das nächste Schiff außerhalb des Hafens an (1 Schaden), der Schlundwyrm alle 2 Runden die Stadt (Wucht 2), Ernten, Entern und Kämpfen können Bestien anlocken. Offen für das Testspiel: Das Denkmal steht in der Simulation seltener (140 statt 190 von 300 Partien).
- Paket 3: Taverne mit 3 Matrosen zur Auswahl (Raufbold, Sammler, Glückspilz), Ersetzen bei vollem Schiff, Fachleute (Schreiner, Maurer, Wissenschaftler, Politiker), Tausch 2:1 im Handelshaus mit Hinweis in der Kostenübersicht, Profil je Person auf der Charakterkarte. Unterhalt: keiner, nur einmalig. Offen für das Testspiel: Preise.
- Paket 4: Inselfunde (Baumeisterplan, Wyrmstachel, Altes Siegel; 25 % je Ernte, statt der Ressourcen) und je ein Auftrag an jedem stehenden öffentlichen Gebäude (Ruf, meist +1 Einfluss, neu in der nächsten Runde). Offen für das Testspiel: Häufigkeit und Belohnungen.
- Geschichten: Jedes Ereignis hat Auftakt und Ende (tales.js), einige mit Fortsetzung oder einem Versprechen, das sich im Hafen erfüllt. Spielermeldungen nennen den Champion mit „(Du)“.

## 1. Antworten auf die Spielerfragen (Stand heute im Code)

**Wie errechnet sich die Kampfstärke?**
Arbeiterwert (Äther, Werkstätten schon enthalten) + Kanonen + 1, wenn du höher fliegst + Schicksalsmarken.
- Du ziehst 3 Marken aus: -2, -1, -1, 0, 0, +1, +1, +2, +2, +3. Gideon/Vesper zieht 4 und verwirft die schlechteste.
- Bestie: Sieg bei Gesamtwert **gleich oder höher** als ihre Stärke (4 oder 5; Schlundwyrm 9, drei Treffer).
- Schiff: Der Gegner rechnet 2 + Kanonen (+1 wenn höher) + Marken. Du musst **echt höher** sein.

**Was heißt „Anführer 3/1“?**
Es gibt genau einen. Die Zahlen sind **Äther 3 / Stadt 1**. Er arbeitet im Äther, wenn das Schiff draußen ist, und in der Stadt, wenn es im Hafen liegt.

**Was bringt der zweite Enterhaken?**
Zwei kahle Inseln gleichzeitig schleppen, also zwei Bauplätze mit einer Heimreise. Der Haken kann nicht kaputtgehen. Nur beim **Absturz** (5 Schaden) geht das Geschleppte verloren, außer bei Rox.

**Was passiert auf der Insel?**
Beim Ernten gibt es schon heute eines von 10 Ereignissen mit „sicher“ oder „riskant“ (Würfel 4+ gelingt). Die Belohnungen sind Ressourcen, Gold, Wissen und Ruf, ohne Bezug zu einer eigenen Mission.

## 2. Vorschläge nach Priorität

### Regeln (neu)
- **Anführer startet das Schiff auch aus dem Hafen.** Heute darf er im Hafen nur in der Stadt arbeiten. Künftig wählt man dort: fliegen/handeln im Äther **oder** Stadtaktion. Aufwand: klein. In Paket 1.
- **Höchstens 3 offene Aufträge, sonst einen ablegen.** Gemeint sind die angenommenen Anliegen der Stadtleute. Es gibt nur 6 Auftraggeber mit je einem offenen Auftrag, eine Grenze von 5 würde also fast nie greifen. Deshalb Vorschlag 3. Aufwand: klein. In Paket 1.

### A. Verständlichkeit (zuerst)
**Spielziel ist irreführend (dringend, Paket 1):** Oben steht „Ziel: Denkmal und 30 Ruf“. Das beendet aber nur die Partie. Gewonnen hat, wer die meisten Endwertungspunkte hat (Ruf + 2 je heilem Wohnhaus + Einfluss). Kopfzeile, Regeln und Lagebericht sollen beides getrennt nennen und den aktuellen Punktestand zeigen. Unter jedem Einflussbereich stehen die Punkte. Aufwand: klein. Ein Klick auf den Punktestand öffnet einen Dialog mit der Zusammensetzung für beide Seiten (Ruf, Wohnhäuser, Militär, Wirtschaft, Forschung, jeweils mit Rechenweg).

| Vorschlag | Nutzen | Aufwand | Empfehlung |
|---|---|---|---|
| Kampfrechnung aufschlüsseln: „2 Arbeiter + 0 Kanonen + 0 Höhe, gegen 4“ | hoch | klein | sofort |
| „3/1“ als „Äther 3 · Stadt 1“ beschriften | hoch | klein | sofort |
| Harpune und Absturzrisiko im Tableau erklären | mittel | klein | sofort |
| Profilkarten für Anführer, Matrosen, Angestellte (antippen: was kann er, wo arbeitet er) | hoch | mittel | ja, Grundlage für C |
| Kostenübersicht aller Stadtaktionen mit „dir fehlen 1 Holz“ | hoch | mittel | ja |
| Stadtansicht blendet den Ätherraum aus, „Übersicht“ zeigt alles | hoch | klein bis mittel | ja |

Zur Kostenübersicht: Kosten stehen heute an jeder Aktion, unbezahlbare sind aber unter „Noch nicht möglich“ eingeklappt. Eine feste Tabelle mit fehlenden Mengen löst das.

### B. Lebendiger Äther
| Vorschlag | Bewertung | Aufwand |
|---|---|---|
| Monster/Piraten erscheinen durch Ereignisse beim Ernten, Entern, Kämpfen | Gut, macht das Ernten spannend. Ein Zeit-Auslöser sollte bleiben, sonst bleibt der Äther bei vorsichtigem Spiel leer. | mittel |
| Unbesiegte Monster greifen nach einigen Runden das nächste Schiff an | Sehr gut: Heute greifen sie nie an. Mit Ankündigung („greift in 2 Runden an“). | mittel |
| Schlundwyrm beschädigt irgendwann die Stadt | Sehr gut und billig, die Schadensregel für die Stadt existiert schon. Er bekommt damit Druck. | klein |
| Enterhaken reißt, Fracht wird geplündert | Als Angriffsfolge gut, nicht alles gleichzeitig. | klein |
| Piraten als eigene Gegner | Schön, braucht aber eigene Figur und Verhalten. | mittel |

### C. Personal und Stadtgebäude (größte Erweiterung)
| Vorschlag | Bewertung | Aufwand |
|---|---|---|
| Taverne: Auslage mit 3 Matrosen mit je einer Fähigkeit (Kampf +1, Ernte +1, Würfelglück +1) | Bester Einstieg. Anheuern gibt es schon, nur ohne Auswahl. | mittel |
| Matrosen **ersetzen** können | Sinnvoll, weil die Plätze begrenzt sind. | klein, nach der Auslage |
| Spezial-Angestellte: Schreiner (weniger Holz), Maurer (weniger Stein), Wissenschaftler, Politiker | Schreiner und Maurer gut und einfach. Politiker passt zum Regierungssitz. Kartellboss erst später. | mittel |
| Zufällige Aufträge und Aktionen je Stadtgebäude mit Dialog | Reizvoll. Gebäude haben heute schon Dialoge mit ihren Aktionen, dort lässt es sich anhängen. | groß |

### D. Handelshaus: Ressourcen tauschen
Meine Meinung: **ja, aber mit Verlust**, z. B. 2 Holz → 1 Stein und umgekehrt. Heute gibt es nur 2 Ressourcen → 2 Gold und 1 Gold → 2 aus dem Lagerhaus (-1 Ruf).
- Der Tausch sollte eine eigene Aktion bleiben. Ein Gratis-Tausch direkt beim Bauen würde Planung und Ernteziele entwerten.
- Die Kostenübersicht kann aber darauf hinweisen: „Mit Tausch im Handelshaus bezahlbar“.
- Aufwand: klein.

### E. Story
Entschieden: **keine persönlichen Missionen**, das gemeinsame Ziel bleibt. Aufträge verbessern Ruf und Einfluss zusätzlich.
- Inselfunde können statt Ressourcen eine Erleichterung bringen (nächster Bau 1 Material billiger, +2 gegen den Schlundwyrm, 1 Einfluss gratis). Aufwand: mittel.

## 3. Reihenfolge
1. **Paket 1, Klarheit:** Kampfrechnung, 3/1-Beschriftung, Harpunentext, Stadtansicht, Kostenübersicht.
2. **Paket 2, Gefahr:** Wyrm trifft die Stadt, Monster greifen angekündigt an, Monster aus Ereignissen.
3. **Paket 3, Mannschaft:** Profilkarten, Tavernen-Auslage, Spezial-Angestellte, Tausch.
4. **Paket 4, Geschichte:** Inselfunde, Gebäudeaufträge.

Nach jedem Paket ein Testspiel. Eine Partie hat nur 14 Runden, zu viele neue Möglichkeiten würde man darin kaum nutzen. Bei Paket 2 bis 4 müssen auch der KI-Gegner (`ai.js`) und die Simulation (`test/sim.js`) angepasst werden.

## 4. Entscheidungen und offene Punkte
1. **Monsterangriffe treffen auch die KI:** ja.
2. **Gemeinsames Ziel bleibt:** ja. Anführer werden nicht ausgetauscht.

**Wie wirkt Einfluss auf den Ruf?** Gar nicht laufend. Er zählt erst in der Endwertung als eigene Punkte neben dem Ruf: Stufe x Faktor (Militär: Kanonen + 1; Wirtschaft: je 2 Gold 1, höchstens 5; Forschung: Labore x 3 + Wissen). Für das Spielende (30 Ruf) zählt er nicht. Während der Partie bringen nur Militär (Stadtgeschütz) und Forschung (Ätherschild) etwas.
- Vorschlag: keine rundenweise Ausschüttung, sondern die Wertung jederzeit anzeigen („Einfluss bringt dir jetzt 6 Punkte“). Aufwand: klein.

**Unterhalt für Angeheuerte** (noch zu entscheiden):
- Vorschlag: **nur einmalig**, Spezialisten teurer als einfache Matrosen. Gold ist knapp (Start: 2, laufend nur durch Labore).
- Falls das im Testspiel zu billig ist: 1 Gold je Spezialist alle drei Runden.
