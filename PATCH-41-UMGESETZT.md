# Änderungen 41 (umgesetzt)

Umgesetzt am 30.12.2026.

## 41. Kampfchance auf kleinen Bildschirmen wieder sichtbar

War der Bildschirm höchstens 800 Pixel hoch oder 900 breit und gab es gerade Reiter für Stadtaktionen, verschwand der Kasten mit Siegchance und Berechnung zusammen mit den Hinweisen. Jetzt bleibt er unter dem Angriffsknopf stehen; die übrigen Hinweise bleiben dort ausgeblendet.

Technik: `.note:not(.odds)` in `style.css`.
