# Änderungen 34–35 (umgesetzt)

Umgesetzt am 29.12.2026.

Beim Einbau so entschieden:
- Die Stufentexte Militär 1 und 3 heißen „Stadtgeschütz +1 (braucht Regierungssitz und heile Werkstatt)“.
- Der Grund steht auf der großen Spielerkarte, auch auf der des Gegners, darum „im Viertel“.

| Nr. | Vorschlag | Von | Offene Fragen |
|---|---|---|---|
| 34 | Anzeigen, warum das Stadtgeschütz fehlt | Spielerfrage | nein |
| 35 | KI-Übernahme mit Rückfrage und Rückweg | Spielerfrage | nein |

## 34. Anzeigen, warum das Stadtgeschütz fehlt

Problem: Ein Spieler hat Militär 1, aber kein Geschütz, und weiß nicht warum. Die Stufe heißt „Abwehrgeschütz +1“ und nennt keine Voraussetzung. Die Karte schreibt nur „braucht Regierungssitz und Werkstatt: 0 Ladung“, nicht, woran es gerade liegt.

Vorschlag:

- Auf der Karte beim Einfluss Militär den konkreten Grund nennen:
  - „Es fehlt der Regierungssitz.“
  - „Es fehlt eine heile Werkstatt in deinem Viertel.“ (Fehlt beides, beides nennen.)
  - „Verschossen, beim nächsten Wind wieder bereit.“
  - „Vom Schlundwyrm leergeschossen: für 1 Holz oder Stein neu laden.“
  - Sonst die Zahl der Ladungen.
- Überall denselben Namen verwenden: „Stadtgeschütz“ statt „Abwehrgeschütz“.
- In der Stufenbeschreibung die Voraussetzungen mit nennen.

Beim Einbau beachten:

- Bedingungen: `gunCap` und `gunLeft` in `engine.js`. Kartentext: `card.js` beim Einfluss. Stufentexte: `LEVEL_TEXT` in `engine.js`.
- Bei Militär 3 kann nur eine der zwei Ladungen leer sein, dann beides angeben (bereit und warum die andere fehlt).

## 35. KI-Übernahme mit Rückfrage und Rückweg

Problem: In einer Online-Partie spielte die KI für einen Spieler weiter, und beide wussten nicht, wie man das rückgängig macht. „🤖 KI übernimmt“ wirkt sofort ohne Rückfrage. Zurück kommt man nur durch neues Verbinden (Seite neu laden), das steht nirgends.

Vorschlag:

- Vor der Übernahme nachfragen und dabei sagen, wie der andere zurückkommt.
- Beim übernommenen Spieler anzeigen: „Die KI spielt gerade für dich“, mit dem Knopf „Ich spiele wieder selbst“.

Beim Einbau beachten:

- Der Server kann das Zurückholen schon: Nachricht `ai` mit `on: false` für den eigenen Platz (`server/room.mjs`). Heute schickt `ui.js` sie nur beim Verbinden.
- Übergeben kann nur, wer eingeladen hat, und nie den eigenen Platz. Das bleibt so.
- Einen Gegner in der laufenden Partie gegen einen anderen Menschen tauschen, ist nicht Teil dieses Vorschlags.
