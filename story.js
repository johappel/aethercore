/* Orte der Turmstadt: Bewohner, Geschichten und persönliche Aufgaben.
   slot = Richtung vom Turm aus (A.DIRS), -1 = der Turm selbst, -2 = Ratssaal an seinem Fuß. */
(function (root) {
  'use strict';

  const PLACES = [
    { id: 'turm', slot: -1, place: 'Der Turm', who: 'Archivarin Olla', icon: '📚',
      greet: 'Staub auf allem, und doch vergisst dieser Turm nichts.',
      quests: [
        { title: 'Stimmen von oben', story: 'Vor dem Krieg sangen die höchsten Inseln. Ernte einmal auf der oberen Ebene und sag mir, ob du sie hörst.',
          need: { deed: 'high', n: 1 }, reward: { lore: 1, fame: 1 },
          done: 'Ein Summen im Holz? Dann lebt das Magnetherz noch. Ich schreibe es auf.' },
        { title: 'Was unten liegt', story: 'Die tiefsten Inseln tragen Trümmer der alten Welt. Ernte zweimal auf der unteren Ebene.',
          need: { deed: 'low', n: 2 }, reward: { lore: 1, fame: 2 },
          done: 'Diese Platte ist eine Karte. Der Wyrm ist darauf, lange bevor wir geboren wurden.' },
      ] },
    { id: 'denkmal', slot: 5, place: 'Kriegsdenkmal', who: 'Der alte Hemm', icon: '🕯️',
      greet: 'Ich sitze hier, damit jemand die Namen noch weiß.',
      quests: [
        { title: 'Steine für die Namen', story: 'Bevor hier ein Denkmal steht, sollen die Namen wenigstens in Stein geschlagen sein. Bring mir 3 Stein.',
          need: { give: { stone: 3 } }, reward: { fame: 2 },
          done: 'Meine Schwester steht ganz oben. Danke.' },
        { title: 'Keine Angst mehr', story: 'Die Bestien jagen unsere Flieger wie damals die Kanonen. Bezwinge eine.',
          need: { deed: 'kills', n: 1 }, reward: { fame: 2, gold: 2 },
          done: 'Du hast getan, was wir nicht konnten: heimkommen und davon erzählen.' },
      ] },
    { id: 'taverne', slot: 2, place: 'Taverne', who: 'Mutter Gräte', icon: '🍲',
      greet: 'Setz dich. Wer fliegt, muss essen.',
      quests: [
        { title: 'Feuerholz', story: 'Der Ofen ist kalt und die Mannschaften murren. 3 Holz, und es gibt Suppe für alle.',
          need: { give: { wood: 3 } }, reward: { gold: 3, fame: 1 },
          done: 'Riechst du das? So klingt eine Stadt, die bleibt.' },
        { title: 'Seemannsgarn', story: 'Die Gäste wollen neue Geschichten. Ernte dreimal und komm mit etwas Erzählbarem zurück.',
          need: { deed: 'harvest', n: 3 }, reward: { gold: 2, fame: 1 },
          done: 'Eine singende Kiste und ein beißender Salat! Das glaubt dir keiner. Herrlich.' },
      ] },
    { id: 'handel', slot: 0, place: 'Handelshaus', who: 'Tibbo, der Krämer', icon: '⚖️',
      greet: 'Alles hat einen Preis. Manches sogar einen guten.',
      quests: [
        { title: 'Ladung für Tibbo', story: 'Ein Kunde wartet, frag nicht wer. 2 Holz und 2 Stein, ich zahle ordentlich.',
          need: { give: { wood: 2, stone: 2 } }, reward: { gold: 5 },
          done: 'Sauber. Und falls jemand fragt: Wir kennen uns kaum.' },
        { title: 'Schlepperdienst', story: 'Bauland ist das neue Gold. Entere zwei Bruchstücke und zeig mir, dass deine Seile halten.',
          need: { deed: 'boards', n: 2 }, reward: { gold: 4, fame: 1 },
          done: 'Du hast ein Talent dafür, Dinge mitzunehmen, die niemandem gehören.' },
      ] },
    { id: 'rat', slot: -2, place: 'Regierungssitz', who: 'Schreiber Quill', icon: '🪶',
      greet: 'Der Rat tagt nicht. Der Rat hat kein Dach. Ich führe trotzdem Protokoll.',
      quests: [
        { title: 'Beweisstück', story: 'Für einen Antrag an den künftigen Rat brauche ich Altes Wissen. Eines genügt.',
          need: { give: { lore: 1 } }, reward: { fame: 2, gold: 1 },
          done: 'Antrag eins: Die Stadt möge nicht untergehen. Angenommen, mit meiner Stimme.' },
      ] },
    { id: 'viertel', slot: 1, place: 'Dein Viertel', who: 'Nachbarin Nele', icon: '🌱',
      greet: 'Noch ist es nur Fels. Aber ich habe schon Bohnen gesetzt.',
      quests: [
        { title: 'Ein Dach für Nele', story: 'Ich schlafe unter einer Plane. Baust du ein Wohnhaus, gieße ich dir den Garten.',
          need: { have: 'houses', n: 1 }, reward: { fame: 1, gold: 1 },
          done: 'Vier Wände! Heute Nacht höre ich den Wind nur noch von draußen.' },
      ] },
    { id: 'kai', slot: 4, place: 'Der Kai des Rivalen', who: 'Hafenjunge Fips', icon: '🪢',
      greet: 'Psst. Für nichts verrate ich dir, was drüben läuft.', quests: [] },
  ];

  const NAMES = { wood: 'Holz', stone: 'Stein', gold: 'Gold', lore: 'Wissen', fame: 'Ruf' };
  const DEEDS = { harvest: 'Ernten', high: 'Ernten oben', low: 'Ernten unten', boards: 'Geenterte Stücke', kills: 'Besiegte Bestien', houses: 'Wohnhäuser' };

  const MAX_OPEN = 3;                                      // so viele Aufträge gleichzeitig
  const byId = (id) => PLACES.find((p) => p.id === id);
  const log = () => ({ step: {}, active: {} });             // Stand je Ort
  const current = (S, place) => place.quests[S.step[place.id] || 0];
  const stockOf = (P, k) => (k === 'lore' ? P.lore : P.stock[k]);

  function progress(S, P, place) {
    const q = current(S, place);
    if (!q) return null;
    const n = q.need;
    if (n.give) {
      const parts = Object.entries(n.give);
      return { ready: parts.every(([k, v]) => stockOf(P, k) >= v),
        text: parts.map(([k, v]) => `${NAMES[k]} ${Math.min(stockOf(P, k), v)}/${v}`).join(', ') };
    }
    const have = n.have ? P[n.have] : P.deeds[n.deed] - (S.active[place.id] ?? P.deeds[n.deed]);
    return { ready: have >= n.n, text: `${DEEDS[n.have || n.deed]} ${Math.min(have, n.n)}/${n.n}` };
  }

  const rewardText = (r) => Object.entries(r).map(([k, v]) => `+${v} ${NAMES[k]}`).join(', ');

  /* 'none' | 'offer' | 'active' | 'ready' */
  function status(S, P, place) {
    if (!current(S, place)) return 'none';
    if (!(place.id in S.active)) return 'offer';
    return progress(S, P, place).ready ? 'ready' : 'active';
  }

  const full = (S) => Object.keys(S.active).length >= MAX_OPEN;
  /* Ablegen: der Fortschritt verfällt, die Person bietet den Auftrag später wieder an */
  const drop = (S, place) => delete S.active[place.id];

  function accept(S, P, place) {
    if (status(S, P, place) !== 'offer' || full(S)) return false;
    const n = current(S, place).need;
    S.active[place.id] = n.deed ? P.deeds[n.deed] : 0;
    return true;
  }

  /* Abgeben geht nur, wenn das Schiff im Hafen liegt */
  function complete(S, P, place, inPort) {
    if (!inPort || status(S, P, place) !== 'ready') return null;
    const q = current(S, place);
    for (const [k, v] of Object.entries(q.need.give || {})) {
      if (k === 'lore') P.lore -= v; else P.stock[k] -= v;
    }
    for (const [k, v] of Object.entries(q.reward)) P[k] += v;
    delete S.active[place.id];
    S.step[place.id] = (S.step[place.id] || 0) + 1;
    return q;
  }

  /* rivals: Plätze der Gegner */
  const gossip = (G, rivals) => rivals.map((i) => about(G.players[i])).join(' ');
  function about(R) {
    return `${R.name} hat ${R.fame} Ruf, ${R.gold} Gold und im Lager ${R.stock.wood} Holz und ${R.stock.stone} Stein. ` +
      (R.cannons ? `An Bord: ${R.cannons} Kanone(n). Pass auf.` : 'Noch keine Kanonen an Bord.');
  }

  const api = { PLACES, MAX_OPEN, byId, log, current, progress, status, full, drop, accept, complete, rewardText, gossip };
  root.AetherStory = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
