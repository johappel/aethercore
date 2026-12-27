# Aethercore: Plan für 2 oder 3 Spieler, online

Stand 27.12.2026. Schritt 1 und 2 (Duell online) sind gebaut und bei Cloudflare veröffentlicht. Vorgezogen ist der Regierungssitz im Turm (auch im Duell, Platz 3 bleibt dort frei, die Taverne zieht erst zu dritt um). Alles Übrige zu dritt ist weiter nur Planung. Alle Zahlen für drei Spieler sind **Startwerte**, die die Simulation bestätigen oder widerlegen muss.

## Grundsatz
Beim Start wählt man **2 oder 3 Plätze**, und jeder Platz ist **Mensch oder KI** (mindestens ein Mensch). Mehrere Menschen spielen **online von verschiedenen Orten** über einen Spielraum mit WebSocket, **gleichzeitig oder zeitversetzt**. Spielen am selben Gerät kommt später. Das Duell bleibt regelgleich wie heute, die KI-Spieler verbünden sich nicht. Ein vierter Champion ist ein eigenes, späteres Vorhaben.

| Besetzung | Modus |
|---|---|
| 1 Mensch + 1 KI | wie heute, ohne Server |
| 2 Menschen | Duell online |
| 1 Mensch + 2 KI | zu dritt allein, ohne Server |
| 2 Menschen + 1 KI | zu dritt online mit KI |
| 3 Menschen | online, ganz ohne KI |

## 1. Stadtaufteilung
Rund um den Turm liegen sechs Plätze (im Uhrzeigersinn ab Osten: 0, 5, 4, 3, 2, 1).

| Platz | 2 Spieler (wie heute) | 3 Spieler |
|---|---|---|
| 0 | Handelshaus | Viertel Spieler A |
| 1 | Viertel A | Handelshaus |
| 2 | Taverne | Viertel Spieler B |
| 3 | Regierungssitz | Taverne |
| 4 | Viertel B | Viertel Spieler C |
| 5 | Kriegsdenkmal | Kriegsdenkmal |
| Turm | | Regierungssitz (Ratssaal am Fuß) |

**Einschläge:** Heute gehört nicht jede Seite zu dem, was dort steht: Ein Treffer auf Platz 0 (Handelshaus) beschädigt das Viertel von A. A, B und die öffentlichen Gebäude werden je mit 1/3 getroffen.

Zu dritt soll gelten: **getroffen wird, was man sieht.** Plätze 0, 2, 4 treffen das jeweilige Viertel, 1, 3, 5 die öffentlichen Gebäude. Damit wird jedes Viertel nur noch halb so oft getroffen (1/6), die öffentlichen Gebäude öfter (1/2). Weil alle drei sie reparieren und verteidigen können, ist das vertretbar, muss aber gemessen werden.

**Regierungssitz im Turm:** Er ist das Einzige, was den Krieg überstanden hat, dort tagt der Rat. Kein Seitentreffer erreicht den Regierungssitz, er ist zu dritt also unbeschädigbar, was die Simulation mitprüfen muss. Sein Baufortschritt muss am Turm sichtbar sein (erst Ruine, dann wiederhergestellt, mit Bannern). Sein Bewohner in `story.js` zieht mit in den Turm.

**Startplätze:** Jedes Schiff startet im Hafenring vor dem eigenen Viertel.

## 2. Wertung
Ruf und Wohnhäuser bleiben unverändert. Nur der Einfluss (Militär, Wirtschaft, Forschung) braucht eine neue Regel. Stufe 0 bringt nie Punkte.

| Lage (je Bereich) | Punkte |
|---|---|
| Alle verschieden hoch | 6 / 3 / 0 |
| Zwei teilen Platz 1 | 4 / 4 / 0 |
| Einer vorn, zwei dahinter gleich | 6 / 1 / 1 |
| Alle drei gleich | 3 / 3 / 3 |

Halbe Punkte werden abgerundet.

**Weitere Regeln zu dritt**
- **Öffentliche Gebäude:** Fähnchen-Belohnung wie heute, für alle drei, höchstens 3 Anteile.
- **Stadtverteidigung:** Alle drei dürfen mit dem Stadtgeschütz helfen, reihum ab dem Startspieler.
- **Schlundwyrm:** greift reihum öffentlich, A, B, C an.
- **Spielende:** unverändert (Denkmal und 40 Ruf, spätestens nach Runde 14). Der Startspieler wechselt reihum (5 / 5 / 4 Mal).
- **Zug:** unverändert, je ein Einsatz im Äther und in der Stadt.

## 3. Balance

### Vergleichswerte Duell (`node test/sim.js`, 300 Partien, KI gegen KI)
| Messgröße | Heute |
|---|---|
| Runden je Partie | 13,4 |
| Denkmal errichtet | 138 von 300 (46 %) |
| Punkte je Spieler | 68 |
| Siege Kaelen / Gideon / Rox | 101 / 92 / 101 |
| Schlundwyrm besiegt | 0 |

Der Wyrm fällt schon im Duell in keiner Simulationspartie. Das liegt außerhalb dieses Plans, sollte aber nicht dem dritten Spieler angelastet werden.

### Startwerte zu dritt
| Stellschraube | 2 Spieler | 3 Spieler |
|---|---|---|
| Inseln beim Start / Mindestzahl | 16 / 14 | 20 / 18 |
| Grüne Inseln mindestens | 7 | 10 |
| Offene Stadtlieferungen | 3 | 4 |
| Matrosen in der Taverne | 3 | 4 |
| Bestien gleichzeitig (ohne Wyrm) | 2 | 3 |
| Brettradius | 5 | 5 |
| Kosten der öffentlichen Gebäude | | unverändert |

### Ziele für die Simulation (mindestens 900 Partien)
- Jeder Champion und jeder Sitzplatz gewinnt 28 bis 39 % (fair wären 33 %).
- Punkte je Spieler höchstens 10 % unter dem Duell.
- Denkmal in 40 bis 65 % der Partien.
- Viertel werden nicht so selten getroffen, dass Ätherschild und Reparatur unwichtig werden.

Nachgestellt wird immer nur eine Stellschraube auf einmal.

## 4. Oberfläche
- Ein Startbildschirm für alle Besetzungen: Champion wählen, 2 oder 3 Plätze, dann die freien Plätze füllen (Ablauf unten). Kein Champion doppelt.
- Zwei Gegneranzeigen, auf dem Tablet platzsparend untereinander oder umschaltbar.
- Punktestand, Endbildschirm und Einflussfelder zeigen alle drei.
- Texte mit "der Gegner" nennen den Namen.
- Fremde Züge (KI oder Mitspieler) müssen sich beschleunigen oder überspringen lassen.
- Außerdem dort: mit Code beitreten.

### Ablauf beim Start
```
Raum K7QF · [Link teilen]           Spieler: [2]  3

Platz 1   Rox (du)        bereit
Platz 2   wartet …        [KI übernimmt]
Platz 3   wartet …        [KI übernimmt]
```
1. Der Einlader wählt seinen Champion und die Platzzahl und verschickt den Link. Die Platzzahl steht vorher fest, damit klar ist, ob noch auf jemanden gewartet wird.
2. Wer den Link öffnet, sieht vergebene Champions gesperrt und wählt einen freien. Wählen zwei denselben, gilt, wer zuerst im Raum ankommt. Wer Brida nimmt, wählt selbst die Baupläne.
3. Der Einlader kann freie Plätze an die KI geben und deren Champion wählen oder auswürfeln lassen.
4. **Sobald alle Plätze besetzt sind, startet das Spiel automatisch.** Den Startzustand erzeugt das Gerät, das den letzten Platz besetzt. Der Einlader muss nicht dabei sein.

**Allein:** derselbe Bildschirm, alle anderen Plätze an die KI. Die Partie läuft lokal ohne Server. Ein Raum entsteht erst mit "Link teilen".

## 5. Online-Spiel

### Spielraum
- Ein Cloudflare Durable Object je Partie, erreichbar über einen **Einladungscode** oder Link.
- Der Raum kennt die Regeln nicht. Er vergibt Plätze, speichert den neuesten Spielstand mit fortlaufender Nummer dauerhaft und verteilt ihn an alle, die verbunden sind. Wer später kommt, bekommt ihn beim Verbinden.
- Keine Konten: Jedes Gerät merkt sich Code und Platzschlüssel und kann damit wieder einsteigen.

### Abgleich
- Das Gerät am Zug rechnet mit `engine.js` und schickt **nach jedem Einsatz den ganzen Spielstand** `G`. Der Raum nimmt ihn nur vom berechtigten Platz und nur mit der nächsten Nummer an.
- Nach Neuladen oder Verbindungsabbruch gilt der Stand im Raum. So lässt sich auch kein Wurf wiederholen, der dort schon angekommen ist.
- **Rückgängig** schickt einfach den früheren Stand, mit denselben Grenzen wie heute.
- **KI-Züge** rechnet das Gerät, dessen Einsatz den Zug an die KI gibt, noch vor dem Schließen. Bricht es vorher ab, übernimmt das nächste Gerät, das sich verbindet. Der Raum nimmt je Nummer nur den ersten Stand an.
- Alle Geräte brauchen dieselbe Spielversion. Der Raum weist andere ab.
- Schummeln ist damit technisch möglich. Für Partien unter Freunden ist das hingenommen.

### Je Gerät statt im gemeinsamen Stand
- Aufträge und Geschichten (`quests`), Lagebericht, Auswahl, Meldungen und Rückgängig-Liste bleiben lokal. Belohnungen und Abgaben stehen im Spielerstand und werden mit `G` übertragen.
- Meldungen an einen Spieler (`G.tales`) entfernt nur dessen Gerät.

### Entscheidungen außer der Reihe
Ereignisse trifft der Spieler am Zug. Die Wahl, welche Fracht über Bord geht, kann dagegen auch andere treffen, etwa nach dem Wind. Dann darf der betroffene Platz schreiben, und die Partie wartet, bis alle gewählt haben.

### Zeitversetzt spielen
- Ein Gerät kann mehrere Partien führen. Der Startbildschirm listet sie und zeigt, wo man am Zug ist. Lokal gespeichert wird je Raum statt wie heute nur eine Partie.
- Beim Öffnen sieht man, was seit dem letzten Besuch passiert ist.
- **Bescheid geben:** Nach dem eigenen Zug öffnet ein Knopf das Teilen-Menü mit "Du bist dran" und dem Link direkt in den richtigen Spielraum. Ohne Teilen-Menü wird der Link kopiert. Push-Benachrichtigungen kommen höchstens später.
- Niemand muss online bleiben. Verlassene Räume werden nach einer längeren Ruhezeit gelöscht.

### Warten und Ausfälle
- Wer nicht am Zug ist, sieht die fremden Einsätze mit, so wie heute die KI-Züge.
- Ein Ton und ein Hinweis melden "Du bist dran".
- Fehlt jemand, wartet die Partie. Der Gastgeber kann den Platz an die KI übergeben, und der Mensch kann ihn später zurückholen.

## 6. Reihenfolge
1. **Kern verallgemeinern**, weiterhin zu zweit: Jeder Platz ist "Mensch" oder "KI". In `ui.js` und `companion.js` wird aus dem festen Spieler 0 "mein Platz", und `G.manual` in `engine.js` muss mehrere Menschen kennen. Probe: Die Simulation liefert bei gleichem Zufallsstartwert exakt dieselben Ergebnisse wie vorher.
2. **Duell online:** Spielraum, Lobby mit Einladungscode, Abgleich, Wiedereinstieg, mehrere Partien je Gerät, Aufträge je Gerät. Dann Testspiel zu zweit von verschiedenen Orten, einmal gleichzeitig und einmal zeitversetzt.
3. **Regeln zu dritt** samt KI-Bewertung und Balancemessung, noch ohne Grafik.
4. **Stadtansicht** (2D und 3D-Modelle) mit drei Vierteln und dem Regierungssitz im Turm.
5. **Oberfläche und Texte zu dritt**, dann Testspiel.

Schritt 2 ist für sich nutzbar, denn er braucht weder neue Stadt noch neue Wertung oder Balance. Nach Schritt 3 lässt sich entscheiden, ob sich die Grafikarbeit lohnt.

## 7. Später: Spielen am selben Gerät
Es gibt keine verdeckten Karten oder geheimen Vorräte, deshalb muss nichts verborgen werden.

- **Übergabe:** Wechselt der Zug zu einem anderen Menschen am selben Gerät, erscheint "Jetzt ist <Name> am Zug" und wartet auf einen Klick.
- **Aktiver Spieler:** Heldentableau, Brettmarkierungen, "Mein Schiff" und Lagebericht gehören dem Menschen am Zug.
- **Anrede:** Bei mehreren Menschen steht der Name statt "Du".
- **Geschichten und Aufträge:** Ein Gerät führt sie dann für mehrere Menschen getrennt.
- **Meldungen:** Was einen Spieler während eines fremden Zuges trifft, sieht er zu Beginn seines Zuges.

## Offene Entscheidungen
- Regierungssitz im Turm: passt das zur Spielidee von Frithjof?
- Zu dritt "getroffen wird, was man sieht", im Duell aber die alte Zuordnung: so lassen oder später angleichen?
- Entschieden: Spiel und Spielraum liegen zusammen in einem Cloudflare Worker (`wrangler.jsonc`, `server/`).
- Reicht "warten oder an die KI übergeben", oder braucht es eine Zugfrist?
- Ein Raum wird nach 60 Tagen Ruhe gelöscht (Startwert, `KEEP_DAYS` in `server/room.mjs`).
