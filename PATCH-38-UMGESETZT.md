# Änderungen 38 (umgesetzt)

Umgesetzt am 30.12.2026.

## 38. Melden, wenn man online wieder dran ist

- In der Wartekarte gibt es den Schalter „🔔 Melden, wenn ich dran bin“ (je Gerät gemerkt).
- Ist das Spiel nicht sichtbar, wenn man wieder dran ist, kommt eine Systemmeldung und der Tab heißt „● Du bist dran“.
- Geht nur, solange die Seite offen ist und der Browser sie nicht schlafen legt. Auf dem iPhone fehlt der Schalter meist.
- Nicht enthalten: Push bei geschlossener Seite.

Technik: `turnNews` in `ui.js`; `sw.js` zeigt die Meldung (nötig für Android) und speichert nichts zwischen.
