# Patch 52: umgesetzt am 30.12.2026

**Entschieden (nach den Vorschlägen unten):**

- Die Wirkung steht als eigene Zeile „🏁 Endwertung: …“ direkt unter dem Namen der Aktion, grün, wenn sie Punkte verschiebt. Sie gilt für Einflusskauf, Siegel und Bitten, auch in der Frage nach der Bezahlung und im Lagebericht.
- Ohne Punkte steht dort der Abstand nach dieser Stufe („Punkte unverändert, danach fehlt noch 1 Stufe zum Gleichstand mit Vesper“) oder „du liegst hier schon vorn“.
- Keine Warnung im Finale.
- Reine Anzeige: Regeln und KI sind unverändert, die Regelversion in `net.js` bleibt.

---

## Ursprünglicher Plan

### 52. Wirkung auf die Endwertung besser zeigen

Vorgemerkt am 30.12.2026.

**Anlass:** Partie Kaelen gegen Vesper vom 30.12.2026 (41 : 59). In Runde 12 ging das Alte Siegel auf Militär (Stufe 1 gegen 2, keine Punkte). Auf Forschung hätte es 3 Punkte gebracht und Vesper 3 genommen. Außerdem erfüllte Vesper alle vier Bitten und bekam so 4 seiner 7 Einfluss-Stufen.

**Heute:** Beim Einflusskauf und beim Siegel steht die Wirkung schon da („Punkte unverändert“ oder „+3 Punkte für dich, −3 für Vesper“), aber als letzter Teil einer langen Zeile. Bei den Bitten steht nur „Einfluss Forschung +1“, ohne die Punkte.

**Neu:**

- Bitten mit Einfluss-Stufe nennen die Wirkung auf die Endwertung genauso wie der Einflusskauf.
- Beim Einflusskauf, beim Siegel und bei den Bitten steht die Wirkung gut sichtbar statt am Zeilenende.

**Offene Fragen:**

1. Wo steht die Wirkung (Vorschlag: eigene Zeile unter dem Namen der Aktion)?
2. Bringt eine Stufe keine Punkte: zusätzlich zeigen, wie viele Stufen bis zum Gleichstand fehlen (Vorschlag: ja, zum Beispiel „Punkte unverändert, noch 1 Stufe bis zum Gleichstand“)?
3. Soll die Übersicht im Finale warnen, wenn der Gegner in allen drei Bereichen vorn liegt (Vorschlag: erst einmal nein)?
