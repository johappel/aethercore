/* Pixel, der Lotsenfunke: erzählt, wo du bist, was geschah und was du jetzt tun kannst. */
(function (root) {
  'use strict';
  const A = typeof module !== 'undefined' ? require('./engine.js') : root.Aether;
  const AI = typeof module !== 'undefined' ? require('./ai.js') : root.AetherAI;

  function place(G, P) {
    const height = ['tief über dem Abgrund', 'auf mittlerer Höhe', 'hoch oben im Äther'][P.level];
    if (A.inPort(P)) return `Wir liegen im Hafen der Turmstadt, ${height}. Es riecht nach Teer und frischem Brot.`;
    const near = [];
    for (const i of G.islands.filter((i) => A.dist(i, P) === 1)) {
      const what = i.barren ? 'ein kahler Felsbrocken' : i.type === 'wood' ? 'eine Waldinsel' : 'eine Felsinsel';
      const where = i.level === P.level ? 'auf unserer Höhe' : i.level > P.level ? 'über uns' : 'unter uns';
      near.push(`${what} ${where}`);
    }
    for (const b of G.beasts.filter((b) => A.dist(b, P) === 1)) near.push(`${b.boss ? 'der' : 'eine'} ${b.name} (!)`);
    if (A.dist(P, G.players[1]) === 1) near.push(`das Schiff von ${G.players[1].name}`);
    return `Wir schweben ${height}. ` + (near.length ? `Neben uns: ${near.join(', ')}.` : 'Ringsum nur Wind und violettes Leuchten.');
  }

  function warning(G) {
    const next = A.forecast(G), P = G.players[0];
    if (next.players[0].damage > P.damage) return '⚠️ Achtung: Bleiben wir hier, rammt uns beim nächsten Wind eine Insel!';
    if (next.players[0].plots < P.plots) return '⚠️ Eine Insel wird gegen den Turm krachen und uns einen Bauplatz kosten.';
    if (P.damage >= 3) return '⚠️ Der Rumpf ächzt. Ab in den Hafen, dort wird repariert.';
    if (!A.cargoFree(P)) return 'Der Frachtraum ist voll. Entladen können wir nur im Hafen.';
    if (P.towed.length) return 'Wir haben ein Bruchstück im Schlepp. Erst im Hafen gehört es uns.';
    return '';
  }

  /* Vorschlag für den nächsten Zug samt Begründung */
  function advice(G) {
    const a = AI.choose(G), P = G.players[0];
    if (a.type === 'pass') return { action: a, text: 'Viel bleibt diese Runde nicht zu tun. Du kannst passen.' };
    const w = P.workers[a.worker];
    const who = { hero: 'deinen Anführer', sailor: `den Matrosen ${w.ether}`, clerk: 'deinen Angestellten' }[w.kind];
    let what;
    if (a.type === 'harvest') what = 'die Insel neben uns abernten. Holz und Stein sind die Grundlage für alles.';
    else if (a.type === 'board') what = 'das kahle Stück entern. Im Hafen wird daraus ein Bauplatz.';
    else if (a.type === 'fight') what = 'angreifen. Die Chancen stehen ordentlich.';
    else if (a.type === 'fly') {
      const home = A.inPort(a);
      const why = home && (A.cargoUsed(P) || P.towed.length || P.damage) ? 'in den Hafen fliegen und entladen' :
        `zum gelb markierten Ziel fliegen (Ebene ${A.LEVELS[a.level]}), dort wartet Beute`;
      what = why + '.';
    } else {
      const o = A.cityOptions(G, 0, w.city).find((x) => x.id === a.id);
      what = `in der Stadt „${o.label}“ wählen.`;
    }
    return { action: a, text: `Ich würde ${who} nehmen und ${what}` };
  }

  /* Was seit dem letzten eigenen Zug passiert ist (nur das Wichtige) */
  function news(lines) {
    return lines.filter((l) => /💨|🪨|🌪️|🏰|🐉|🏛️|💥|⚔️|🏆/.test(l)).slice(-3);
  }

  const INTRO = 'Ich bin Pixel, dein Lotsenfunke! Unser Ziel: Ruf sammeln, die Stadt wieder aufbauen und am Ende den Rat führen. Fang so an: Flieg zu einer grünen oder blaugrauen Insel auf gleicher Höhe und ernte sie.';

  const api = { place, warning, advice, news, INTRO };
  root.AetherCompanion = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
