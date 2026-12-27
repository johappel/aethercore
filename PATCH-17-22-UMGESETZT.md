# Änderungen 17 bis 22 (umgesetzt)

Umgesetzt am 28.12.2026. Zahlen sind geschätzt und nur mit KI gegen KI durchgespielt.

Beim Einbau so entschieden (bitte bestätigen oder ändern):
- **Nr. 17:** Je Person 5 Anliegen, je Partie 2 davon. Laufende Spielstände mit begonnenen Aufträgen behalten die alten.
- **Nr. 18:** Steuermann, Zimmermann und Kanonier. Der Unterhändler entfällt, weil Matrosen nur im Äther arbeiten.
- **Nr. 19:** Fünf Plätze; Wechsel je Runde und Erneuern bleiben.
- **Nr. 20:** Gilt für Schwarzmarkt, Reparieren, Korruption und die Schiffsreparatur im Hafen (dort nachträglich gewählt). Die Rostharpyie wählt selbst.
- **Nr. 21:** Alle übrigen Fähnchen zählen 3 Punkte, ohne Obergrenze, schon im laufenden Punktestand. Die Wimpelkette zeigt höchstens 10. Das Aufleuchten am Spielende ist nicht gebaut.
- **Nr. 22:** Knöpfe für Zielebene und Startebene.

| Nr. | Vorschlag | Von | Offene Fragen |
|---|---|---|---|
| 17 | Mehr und wechselnde Aufträge der Bewohner | Frithjof | ja |
| 18 | Experten unter den Matrosen | Frithjof, Ideen von der KI | Auswahl |
| 19 | Auslage mit fünf Matrosen | Frithjof | ja |
| 20 | Selbst wählen, womit man zahlt | Frithjof | ja |
| 21 | Fähnchen zählen am Ende und werden sichtbar | Frithjof | ja |
| 22 | Zielebene und Startebene am Tablet wählen | Frithjof | nein |

## 17. Aufträge der Bewohner

Heute: 11 Aufträge in `story.js`, in jeder Partie dieselben in derselben Reihenfolge.

Vorschlag: Jede Person bekommt einen Vorrat von 5 bis 6 Aufträgen. Pro Partie werden 2 davon zufällig gezogen. Die Ziehung hängt an der Partie, damit Laden und Online-Spiel denselben Stand zeigen. Neue Arten von Zielen: Bruchstück von der oberen Ebene entern, Insel abfangen, eine Stadtlieferung machen, mit Schaden heil in den Hafen kommen.

Offen: Gemeint ist „deutlich mehr Aufträge, als heute festgelegt sind“?

## 18. Experten unter den Matrosen

Heute gibt es Raufbold, Sammler, Glückspilz und Enterspezialist.

| Name | Wirkt nur bei seinem eigenen Einsatz |
|---|---|
| Steuermann | Flug 1 Schritt weiter |
| Höhenlotse | darf beim Flug 1 Ebene mehr wechseln |
| Zimmermann | repariert beim Ernten 1 Schaden |
| Packmeister | Ernte darf den Frachtraum um 1 überfüllen |
| Unterhändler | Stadtaktion: Gold-Kosten 1 niedriger |
| Ausguck | zieht beim Ernten 2 Ereignisse, eines wählen |
| Kanonier | Abfangen: Wucht +1 und 1 Gold |

Empfehlung für den Anfang: Steuermann, Zimmermann, Unterhändler. Sie bringen je eine neue Art zu spielen. Ausguck ist Kaelens Fähigkeit und sollte höchstens als Veteran vorkommen.

## 19. Auslage mit fünf Matrosen

Heute: Die Auslage ist schon für alle gleich, ein angeheuerter Platz wird sofort nachgefüllt. Sie hat aber 3 Plätze zu zweit und 4 zu dritt.

Vorschlag: immer 5 Plätze.

Offen: Bleiben der Wechsel eines Gesichts je Runde und das Erneuern gegen Gebühr?

## 20. Selbst wählen, womit man zahlt

Heute nimmt das Spiel bei „1 Holz oder Stein“ selbst vom größeren Stapel. Das betrifft den Schwarzmarkt (2 Ressourcen gegen 2 Gold), das Reparieren und die Korruption (Nehmen aus dem Stadtlager).

Vorschlag: Nach dem Klick erscheinen Knöpfe, je Ressource einer: „−1 🌲 Holz“ und „−1 ⛰️ Stein“. Gibt es nur eine Möglichkeit, wird nicht gefragt. Die KI entscheidet wie bisher.

Offen: Bei der Korruption ebenso („+1 Holz“, „+1 Stein“)? Auch wählen, was die Rostharpyie stiehlt? (Empfehlung: nein, sie ist eine Diebin.)

## 21. Fähnchen am Ende und als Bild

Heute: Fähnchen bringen nur beim nächsten öffentlichen Bau Lohn (höchstens 3 Anteile) und verfallen sonst.

Vorschlag: Bei Spielende gibt jedes noch nicht eingelöste Fähnchen 3 Ruf, als eigene Zeile „Fähnchen“ in der Schlusswertung.

Darstellung:
- **Heldenkarte:** eine Reihe kleiner Wimpel in der Spielerfarbe, ab 6 als „×7“.
- **Eigenes Viertel:** eine Wimpelkette zwischen zwei Masten, je Fähnchen ein Wimpel. Bei einem öffentlichen Bau werden die Wimpel eingeholt, bei Spielende leuchtet jeder kurz auf und zeigt „+3“. Die Kette ist besser als ein einzelner Mast, weil man die Anzahl auf einen Blick zählt.

Offen:
- Zählen alle übrigen Fähnchen oder nur die, die im Finale erworben wurden?
- Gilt eine Obergrenze? Ohne Grenze lohnt es sich vielleicht, zum Schluss nur noch zu liefern.

## 22. Ebene am Tablet wählen

Heute: Die Zielebene beim Fliegen lässt sich nur mit der Taste T festlegen. Am Start liegt das Schiff immer auf der mittleren Ebene, auch am Desktop.

Vorschlag: Ein Knopf „Zielebene: automatisch / Oben / Mitte / Unten“ neben den Aktionen, für Finger und Maus. Beim Startplatz derselbe Knopf für Oben, Mitte oder Unten; T wirkt dort auch.
