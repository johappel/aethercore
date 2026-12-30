# Änderungen 36 (umgesetzt)

Umgesetzt am 30.12.2026.

| Nr. | Vorschlag | Von | Offene Fragen |
|---|---|---|---|
| 36 | „KI übernimmt“ erst, wenn jemand länger weg oder untätig ist | Spielerfrage | nein |

## 36. „KI übernimmt“ erst nach einer Frist

Der Einlader sieht den Knopf nur, wenn auf die Person gewartet wird und sie

- seit 2 Minuten nicht mehr verbunden ist oder
- seit 5 Minuten nichts getan hat.

Jeder Zug und jedes Wiederverbinden setzt die Frist zurück. Der Spielraum lehnt eine zu frühe Übernahme ab.

Technik: Fristen `AWAY_MS` und `IDLE_MS` in `server/room.mjs`; die Nachricht `wait` nennt je Platz die restlichen Millisekunden.
