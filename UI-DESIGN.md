# Design-Regeln für die Bedienoberfläche

Verbindlich für HUD, Dialoge und alles, was neu dazukommt. Werte stehen in `tokens.css`, Bausteine in `material.css`, Dialoge in `dialogs.css`, Aufbau und Umbrüche in `style.css`. Alle Bausteine zum Ansehen: `test/stilprobe.html`.

## 1. Grundsätze
1. **Ein Baustein je Aufgabe.** Erst einen vorhandenen nehmen, dann einen neuen erfinden.
2. **Farbe hat eine Bedeutung**, nie nur Schmuck. Zustand steht zusätzlich in Text, Zeichen oder Form.
3. **Höchstens eine Hauptaktion** je Dialog oder Aktionsleiste. Stehen mehrere gleichwertige Möglichkeiten da (Ziele, Matrosen, Ereigniskarten), ist keine davon golden.
4. **Nur Tokens.** Farben, Größen, Abstände und Radien stehen einmal in `tokens.css`. Ausnahmen: Illustrationen (Schiff, Porträts, Szenen, 3D).
5. **Die Welt bleibt sichtbar.** Tafeln liegen am Rand, die Mitte bleibt frei.

## 2. Farben

| Token | Wert | Bedeutung |
|---|---|---|
| `--text` / `--dim` | `#e8eef6` / `#a3adc2` | Text / Nebentext |
| `--gold` | `#e6bd72` | Überschriften, Werte |
| `--brass` | `#9c7d46` | Rand von Tafeln und Knöpfen |
| `--line` | `#454e62` | innere Trennlinien, Ränder eingelassener Felder |
| `--inset` | `#0a0e18b3` | eingelassene Flächen: Werte, Felder, Plätze |
| `--primary` | `linear-gradient(#f3d590, #c99a4e)`, Schrift `#2a1a06` | Hauptaktion |
| `--glow` | wie heute, Schrift `#04222a` | ausgewählt |
| `--ether` | `#8ff0f5` | Hover, Fokus, Tipp von Pixel |
| `--ok` | `#7dff9a` | möglich, erfüllt |
| `--warn` | `#ffb08a` | Achtung, noch abwendbar |
| `--bad` | `#ff8576` | fehlt, Schaden, löschend |
| `--who` | Heldenfarbe | gehört zu einer Person |
| `--level-0/1/2` | `#ff9f43` / `#3fe0ff` / `#ff7ad9` | Ebene Unten / Mitte / Oben, sonst nirgends |

Textkontrast mindestens 4,5:1, auch bei Nebentext. Gesperrte Knöpfe bleiben lesbar (mindestens 3:1) und nennen den Grund.

## 3. Schrift
Nur Alegreya (Text) und Alegreya SC (Überschriften, Schilder).

| Token | Größe | Einsatz |
|---|---|---|
| `--fs-xs` | 12 px | Beschriftung unter Werten; **kleinste erlaubte Größe** |
| `--fs-s` | 13 px | Nebentext |
| `--fs-m` | 15 px | Text, Knöpfe |
| `--fs-l` | 18 px | Tafeltitel, Erzähltext |
| `--fs-xl` | 24 px | Dialogtitel, wichtige Werte |
| `--fs-xxl` | 34 px | Spieltitel, Endstand |

Zahlen, die sich ändern, laufen mit `tabular-nums`.

## 4. Maße
- **Abstände:** 4 · 8 · 12 · 16 · 24 px (`--s1` bis `--s5`). Rand des HUD 12 px, zwischen Tafeln 8 px, innen in Tafeln 12 px, in Dialogen 24 px.
- **Radien:** `--r-s` 6 px (Felder, Knöpfe, Werte), `--r-m` 10 px (Tafeln, Dialoge), `--r-pill` (Kopfzeile, Reiter), 50 % (Arbeiter, Schließen).
- **Rand:** 1 px. 3 px nur bei runden Marken, 6 px nur als Heldenkante oben.
- **Höhe von Bedienelementen:** 36 px, bei Touch (`pointer: coarse`) 44 px.
- **Schatten:** zwei Stufen, `--sh-panel` und `--sh-dialog`.
- **Umbrüche:** Breite 900, 1500 und 1700 px, Höhe 800 und 600 px. Keine weiteren. Die Kopfzeile bleibt immer einzeilig (außer auf dem Handy); wer dort etwas ergänzt, prüft 1501 und 1701 px.
- **Ebenen (`z-index`):** Welt 0, HUD 1, Meldungen 2, Aufklappmenü 3. Dialoge liegen als `<dialog>` immer darüber.

## 5. Bausteine

| Baustein | Klasse | Regel |
|---|---|---|
| Knopf | `button` | Blech mit Messingrand, Normalfall |
| Hauptaktion | `.primary` | Gold gefüllt. Der nächste sinnvolle Schritt |
| Leiser Knopf | `.quiet` | ohne Fläche: Zurück, Abbrechen, Ablehnen |
| Löschend | `.danger` | Rand und Schrift `--bad`, nie neben der Hauptaktion |
| Ausgewählt | `.on` | Türkis. Nur für Zustände, dazu `aria-pressed` oder `aria-selected` |
| Schließen | `.x` | rund, 32 px (Touch 44 px), oben rechts, überall gleich |
| Kombiknopf | `.combo` | Knopf mit angesetzter Auswahl für eine Nebenentscheidung, etwa Fliegen mit Zielebene |
| Pille | `.pill` | Kopfzeile, Aktionsarten, Reiter. Reine Anzeigen (Runde, Wind) ohne Hover und ohne Knopfschatten |
| Auswahlzeile | `.opt` | Titel fett, Folge darunter, Fehlendes in `--bad`. Ersetzt auch `.choice` |
| Arbeitermarke | `.token` | rund, 72 px: Zeichen, Name, Wert. In sehr niedrigen Fenstern 56 px ohne Namen |
| Tafel | `.card` | Blech, Nieten, Messingrand, Titel in `--gold` |
| Heldentafel | `.card.hero` | Tafel mit Heldenkante. Du und Gegner im selben Aufbau |
| Wert | `.stat` | Zeichen und Zahl, Beschriftung darunter. Auch für Holz und Stein |
| Feld | `.field` | Beschriftung über Eingabe, Auswahl oder Textfeld. Eingelassen, 36 px, volle Breite |
| Hinweis | `.note` | neutral; mit `.ok`, `.warn` oder `.bad` als Kante links |
| Tabelle | `.table` | ersetzt `.sums` und `.private` |

**Zustände für alle:** Hover hellt auf und färbt den Rand `--ether`. Fokus zeigt einen 2-px-Ring in `--ether`. Gedrückt rutscht 1 px. Gesperrt ist matt und ohne Schatten.

## 6. Dialoge
Immer dieselbe Reihenfolge: **Titel → Text → Inhalt → Fuß**.

- Fuß `.foot`: links leise Knöpfe (Zurück), rechts Nebenaktionen und ganz rechts die Hauptaktion. Unter 900 px untereinander, Hauptaktion oben.
- Reine Ansichten schließen mit ✕ und Esc, ohne zusätzlichen Knopf „Schließen“. Was von selbst erscheint (Lagebericht, Meldungen), hat eine Hauptaktion zum Weiterspielen.
- Steht eine Entscheidung an, fehlt das ✕ (gilt schon heute in `modal()`).
- Drei Breiten: 480 px (Frage, Lobby), 720 px (Text, Tabelle, Heldenwahl), 1000 px (Charakterkarte, Stadtausbau).
- Passt eine Tabelle nicht in 768 px Höhe, wird sie in Reiter aufgeteilt (`.tabs`), nicht verkleinert. Beispiel: Kosten, mit denselben Reitern wie die Stadtaktionen.
- Eigene Form behalten nur **Gespräch** (unten, Stadt sichtbar) und **Ereignis** (gezogene Karten). Knöpfe, Felder und Schrift sind auch dort gleich.

## 6a. Freie Karte auf dem Handy
- Bis 900 px Breite oder 600 px Höhe (Handy quer) verschwindet die Bedienung, sobald ein Finger die Welt berührt (`#hud.free`). Unten bleiben nur Hinweis, Aktionsart und „Bedienung zeigen“.
- Ziele werden erst gewählt, dann bestätigt. Der goldene Knopf steht direkt am Ziel (`#aim`), ist 52 px hoch und wandert mit der Kamera. Nochmal antippen geht auch, darf aber nie der einzige Weg sein.
- Auch mit Bedienung hat die Karte Vorrang: oben zwei Reihen, unten die eigenen Werte als eine Zeile (Antippen öffnet die Charakterkarte), Arbeiter als flache Felder mit 50 px Höhe statt runder Marken, alle Zugknöpfe in einer Reihe.
- Pixel sitzt eingeklappt ganz sichtbar neben der Wertezeile. Schilder in der Stadt überdecken sich nicht: Das hintere weicht nach oben aus.
- Jede Aktion und jeder Dialog holt die Bedienung zurück. Neue HUD-Teile sind in der freien Karte ausgeblendet.

## 6b. Mitspieler einladen
- Der Raum sagt immer: was zu tun ist (drei Schritte), wer schon da ist und dass man nicht warten muss.
- Hauptaktion ist Teilen, wo das Gerät es kann, sonst Kopieren. Ein Knopf zeigt nie eine Adresse, nur kurz den Erfolg oder was von Hand zu tun ist.

## 6c. Zu dritt
- Aufzählungen beginnen immer mit „Du“, danach die Gegner in Zugreihenfolge. Jede Person hat eine eigene Spalte oder Tafel.
- Zwei Gegnertafeln stehen untereinander (`#hud.trio`), unter 800 px Höhe je eine Zeile. Auf dem Handy zeigt die Kopfzeile nur die eigenen Punkte, Antippen zeigt alle.
- Wer wartet, liest, auf wen. Fremde Züge haben den Knopf „Überspringen“.
- Texte nennen den Namen, nie „der andere“ oder „beide“, wenn es drei sein können.

## 7. Zeichen
- **Gemalt** (`icons.js`): Dinge der Spielwelt, also Rohstoffe, Gebäude, Arbeiter, Bestien, Funde.
- **Linie** (`.glyph`, 24er-Raster, Strich 1,7, `currentColor`): Bedienung, also Menü, Ansicht, Schließen, Teilen, Kopieren, Speichern, Ton, Rückgängig, Schloss.
- Kein Emoji darf unersetzt im Fenster erscheinen.
- Ein Zeichen, eine Bedeutung. Knöpfe nur mit Zeichen brauchen `aria-label` und `title`.

## 8. Texte
- Knöpfe nennen die Handlung: „Link teilen“, „Zug beenden“.
- Gleiche Sache, gleiches Wort: überall „Zum Startbildschirm“, „Zurück“, „Schließen“.
- Fehlendes immer als „Fehlt: 2 Holz“, nicht mal „fehlt“ und mal „Dir fehlt“.
- „Du“ steht immer vor dem Heldennamen, der Gegner heißt immer beim Namen.
