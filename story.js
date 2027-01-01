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
        { title: 'Lichter in der Höhe', story: 'Nachts blinkt etwas zwischen den obersten Inseln. Ernte zweimal ganz oben und schreib auf, was du siehst.',
          need: { deed: 'high', n: 2 }, reward: { lore: 2, fame: 1 },
          done: 'Ein Rhythmus. Jemand hat das Blinken gebaut.' },
        { title: 'Lücken im Register', story: 'Mir fehlen Seiten. Bring mir 1 Wissen, damit ich sie ergänzen kann.',
          need: { give: { lore: 1 } }, reward: { gold: 3, fame: 1 },
          done: 'Jetzt passt Kapitel sieben. Niemand wird es lesen. Trotzdem.' },
        { title: 'Proben aus der Tiefe', story: 'Die Wurzeln unten sollen leuchten. Ernte einmal auf der unteren Ebene.',
          need: { deed: 'low', n: 1 }, reward: { lore: 1, gold: 1 },
          done: 'Sie leuchten wirklich. Ich stelle das Glas ans Fenster.' },
      ] },
    { id: 'denkmal', slot: 5, place: 'Militärakademie', who: 'Der alte Hemm', icon: '🕯️',
      greet: 'Ich sitze hier, damit jemand die Namen noch weiß.',
      quests: [
        { title: 'Steine für die Namen', story: 'Bevor hier wieder jemand das Kämpfen lernt, sollen die Namen wenigstens in Stein geschlagen sein. Bring mir 3 Stein.',
          need: { give: { stone: 3 } }, reward: { fame: 2 },
          done: 'Meine Schwester steht ganz oben. Danke.' },
        { title: 'Keine Angst mehr', story: 'Die Bestien jagen unsere Flieger wie damals die Kanonen. Bezwinge eine.',
          need: { deed: 'kills', n: 1 }, reward: { fame: 2, gold: 2 },
          done: 'Du hast getan, was wir nicht konnten: heimkommen und davon erzählen.' },
        { title: 'Nie wieder auf die Dächer', story: 'Ich habe eine Stadt brennen sehen. Fange eine Insel ab, bevor sie einschlägt.',
          need: { deed: 'intercepts', n: 1 }, reward: { fame: 2, gold: 2 },
          done: 'Ich habe hochgesehen und zum ersten Mal nicht gezittert.' },
        { title: 'Ein Sockel', story: 'Jeder Name braucht Boden unter sich. 2 Holz und 2 Stein.',
          need: { give: { wood: 2, stone: 2 } }, reward: { fame: 3 },
          done: 'Er steht gerade. Mehr haben wir damals nicht verlangt.' },
        { title: 'Zwei weniger', story: 'Zwei Bestien, und die Kinder dürfen wieder an die Kante.',
          need: { deed: 'kills', n: 2 }, reward: { fame: 4, gold: 2 },
          done: 'Die Kinder spielen Bestienjagd. Du gewinnst immer.' },
      ] },
    { id: 'taverne', slot: 2, place: 'Forschungszentrum', who: 'Mutter Gräte', icon: '🍲',
      greet: 'Setz dich. Wer forscht, muss essen.',
      quests: [
        { title: 'Feuerholz', story: 'Der Ofen ist kalt und die Mannschaften murren. 3 Holz, und es gibt Suppe für alle.',
          need: { give: { wood: 3 } }, reward: { gold: 3, fame: 1 },
          done: 'Riechst du das? So klingt eine Stadt, die bleibt.' },
        { title: 'Seemannsgarn', story: 'Die Gäste wollen neue Geschichten. Ernte dreimal und komm mit etwas Erzählbarem zurück.',
          need: { deed: 'harvest', n: 3 }, reward: { gold: 2, fame: 1 },
          done: 'Eine singende Kiste und ein beißender Salat! Das glaubt dir keiner. Herrlich.' },
        { title: 'Frischer Fang', story: 'Die Suppe braucht Grünzeug. Ernte zweimal.',
          need: { deed: 'harvest', n: 2 }, reward: { gold: 3 },
          done: 'Das riecht nach etwas. Frag nicht, wonach.' },
        { title: 'Neue Bänke', story: 'Drei Stühle sind im Streit gestorben. 2 Holz und 1 Stein.',
          need: { give: { wood: 2, stone: 1 } }, reward: { gold: 2, fame: 1 },
          done: 'Die halten bis zur nächsten Prügelei.' },
        { title: 'Feindliche Flossen', story: 'Die Mannschaften trauen sich nicht mehr raus. Bezwinge eine Bestie.',
          need: { deed: 'kills', n: 1 }, reward: { gold: 4, fame: 1 },
          done: 'Heute trinken alle auf dich. Auf deine Rechnung.' },
      ] },
    { id: 'handel', slot: 0, place: 'Wirtschaftszentrum', who: 'Tibbo, der Krämer', icon: '⚖️',
      greet: 'Alles hat einen Preis. Manches sogar einen guten.',
      quests: [
        { title: 'Ladung für Tibbo', story: 'Ein Kunde wartet, frag nicht wer. 2 Holz und 2 Stein, ich zahle ordentlich.',
          need: { give: { wood: 2, stone: 2 } }, reward: { gold: 5 },
          done: 'Sauber. Und falls jemand fragt: Wir kennen uns kaum.' },
        { title: 'Schlepperdienst', story: 'Bauland ist das neue Gold. Entere zwei Bruchstücke und zeig mir, dass deine Seile halten.',
          need: { deed: 'boards', n: 2 }, reward: { gold: 4, fame: 1 },
          done: 'Du hast ein Talent dafür, Dinge mitzunehmen, die niemandem gehören.' },
        { title: 'Große Fracht', story: 'Ich brauche einen, der liefert. Mach eine Stadtlieferung.',
          need: { deed: 'orders', n: 1 }, reward: { gold: 4 },
          done: 'Pünktlich. Das spricht sich herum.' },
        { title: 'Stein auf Bestellung', story: 'Jemand baut heimlich einen Keller. 3 Stein.',
          need: { give: { stone: 3 } }, reward: { gold: 4 },
          done: 'Welcher Keller? Eben.' },
        { title: 'Beste Lage', story: 'Grundstücke! Entere ein Bruchstück und zeig es mir.',
          need: { deed: 'boards', n: 1 }, reward: { gold: 3 },
          done: 'Seeblick. Also, fast. Man muss sich die See denken.' },
      ] },
    { id: 'rat', slot: -2, place: 'Regierungssitz', who: 'Schreiber Quill', icon: '🪶',
      greet: 'Der Rat tagt nicht. Der Rat hat kein Dach. Ich führe trotzdem Protokoll.',
      quests: [
        { title: 'Beweisstück', story: 'Für einen Antrag an den künftigen Rat brauche ich Altes Wissen. Eines genügt.',
          need: { give: { lore: 1 } }, reward: { fame: 2, gold: 1 },
          done: 'Antrag eins: Die Stadt möge nicht untergehen. Angenommen, mit meiner Stimme.' },
        { title: 'Tagesordnung', story: 'Punkt eins: Die Stadt braucht Baumaterial. Mach eine Stadtlieferung.',
          need: { deed: 'orders', n: 1 }, reward: { fame: 2, lore: 1 },
          done: 'Protokolliert. Einstimmig, da ich allein bin.' },
        { title: 'Gefahrenlage', story: 'Der Rat verlangt Schutz, auch wenn er nicht tagt. Fange eine Insel ab.',
          need: { deed: 'intercepts', n: 1 }, reward: { fame: 2, gold: 2 },
          done: 'Ich vermerke: Himmel vorerst abgewendet.' },
        { title: 'Neues Dach', story: 'Ein Anfang für das Dach: 3 Holz.',
          need: { give: { wood: 3 } }, reward: { fame: 3 },
          done: 'Es tropft nur noch auf die alten Akten. Vortrefflich.' },
        { title: 'Vermessung', story: 'Niemand weiß, wie hoch wir reichen. Ernte einmal auf der oberen Ebene.',
          need: { deed: 'high', n: 1 }, reward: { lore: 2 },
          done: 'Sehr hoch. Ich trage es so ein.' },
      ] },
    { id: 'viertel', slot: 1, place: 'Dein Viertel', who: 'Nachbarin Nele', icon: '🌱',
      greet: 'Noch ist es nur Fels. Aber ich habe schon Bohnen gesetzt.',
      quests: [
        { title: 'Ein Dach für Nele', story: 'Ich schlafe unter einer Plane. Baust du ein Wohnhaus, gieße ich dir den Garten.',
          need: { have: 'houses', n: 1 }, reward: { fame: 1, gold: 1 },
          done: 'Vier Wände! Heute Nacht höre ich den Wind nur noch von draußen.' },
        { title: 'Eine Werkstatt', story: 'Mein Spaten ist krumm. Baust du eine Werkstatt, biege ich ihn gerade.',
          need: { have: 'works', n: 1 }, reward: { fame: 1, gold: 2 },
          done: 'Gerade wie nie. Die Bohnen ahnen nichts.' },
        { title: 'Gartenzaun', story: '2 Holz für einen Zaun. Die Ziege des Nachbarn kann fliegen, fast.',
          need: { give: { wood: 2 } }, reward: { fame: 2 },
          done: 'Die Ziege ist beleidigt. Gut so.' },
        { title: 'Licht am Abend', story: 'Ein Labor nebenan, und ich kann nachts gärtnern.',
          need: { have: 'labs', n: 1 }, reward: { lore: 1, fame: 2 },
          done: 'Die Tomaten sind verwirrt, aber glücklich.' },
        { title: 'Mehr Nachbarn', story: 'Zwei Wohnhäuser, dann ist es eine Straße.',
          need: { have: 'houses', n: 2 }, reward: { fame: 3, gold: 1 },
          done: 'Jetzt streitet man sich über Mülltonnen. Ein richtiges Viertel.' },
      ] },
    { id: 'kai', slot: 4, place: 'Der Kai des Rivalen', who: 'Hafenjunge Fips', icon: '🪢',
      greet: 'Psst. Für nichts verrate ich dir, was drüben läuft.', quests: [] },
  ];

  const NAMES = { wood: 'Holz', stone: 'Stein', gold: 'Gold', lore: 'Wissen', fame: 'Ruf' };
  const DEEDS = { intercepts: 'Abgefangene Inseln', orders: 'Stadtlieferungen', works: 'Werkstätten', labs: 'Labore', harvest: 'Ernten', high: 'Ernten oben', low: 'Ernten unten', boards: 'Geenterte Stücke', kills: 'Besiegte Bestien', houses: 'Wohnhäuser' };

  const MAX_OPEN = 3;                                      // so viele Aufträge gleichzeitig
  const byId = (id) => PLACES.find((p) => p.id === id);
  const PER_GAME = 2;                                      // so viele Anliegen hat jede Person je Partie
  const log = (seed) => ({ step: {}, active: {}, seed });   // Stand je Ort
  /* Die Auswahl der Partie, allein aus ihrer Kennung gerechnet; ohne Kennung (alte Stände) die ersten beiden bzw. das eine */
  function chosen(S, place) {
    const all = place.quests;
    if (S.seed === undefined) return all.slice(0, ['rat', 'viertel'].includes(place.id) ? 1 : PER_GAME);
    let h = S.seed | 0;
    for (const c of place.id) h = Math.imul(h ^ c.charCodeAt(0), 0x45d9f3b);
    const rest = [...all];
    return Array.from({ length: Math.min(PER_GAME, all.length) }, () => {
      h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 0x6D2B79F5 | 0;
      return rest.splice(((h ^ (h >>> 13)) >>> 0) % rest.length, 1)[0];
    });
  }
  const current = (S, place) => chosen(S, place)[S.step[place.id] || 0];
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
    const done = P.deeds[n.deed] || 0;
    const have = n.have ? P[n.have] : done - (S.active[place.id] ?? done);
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
    S.active[place.id] = n.deed ? P.deeds[n.deed] || 0 : 0;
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

  const api = { PLACES, MAX_OPEN, byId, log, chosen, current, progress, status, full, drop, accept, complete, rewardText, gossip };
  root.AetherStory = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
