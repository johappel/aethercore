// KI gegen KI: prüft Regeln und Balance. Aufruf: node test/sim.js
const assert = require('assert');
const A = require('../engine.js');
const AI = require('../ai.js');

const ids = Object.keys(A.HEROES);
const stats = { games: 0, rounds: 0, monument: 0, boss: 0, wins: {}, score: 0, actions: {} };

for (let seed = 1; seed <= 300; seed++) {
  const heroes = [ids[seed % 3], ids[(seed + 1) % 3]];
  const G = A.newGame({ seed, heroes });
  let n = 0;
  while (!G.over) {
    assert(n++ < 1500, `Endlosschleife bei Seed ${seed}`);
    if (G.pending) { A.resolve(G, ...AI.chooseEvent(G)); continue; }
    const a = AI.choose(G);
    const kind = a.type === 'city' ? a.id.split(':')[0] : a.type;
    stats.actions[kind] = (stats.actions[kind] || 0) + 1;
    assert(A.act(G, a), `Ungültige KI-Aktion bei Seed ${seed}: ${JSON.stringify(a)}`);

    const taken = new Set();
    for (const o of [...G.islands, ...G.players, ...G.beasts]) {
      const k = o.q + ',' + o.r;
      assert(A.inBoard(o) && !A.isCity(o), `Objekt außerhalb, Seed ${seed}`);
      assert(!taken.has(k), `Zwei Objekte auf ${k}, Seed ${seed}`);
      taken.add(k);
    }
    for (const P of G.players) {
      for (const v of [P.gold, P.lore, P.stock.wood, P.stock.stone, P.cargo.wood, P.cargo.stone, P.plots])
        assert(v >= 0, `Negativer Wert, Seed ${seed}`);
      assert(A.cargoUsed(P) <= A.HULL - P.damage, `Überladen, Seed ${seed}`);
    }
    assert(G.warehouse.wood >= 0 && G.warehouse.stone >= 0);
  }
  const s = G.players.map((P) => A.score(P).total);
  stats.games++; stats.rounds += G.round; stats.score += s[0] + s[1];
  if (G.built.denkmal) stats.monument++;
  if (G.round >= 7 && !G.beasts.some((b) => b.boss)) stats.boss++;
  if (s[0] !== s[1]) { const w = heroes[s[0] > s[1] ? 0 : 1]; stats.wins[w] = (stats.wins[w] || 0) + 1; }
}
// Stadtaufgaben: jede ist annehmbar, erfüllbar und genau einmal abrechenbar
const St = require('../story.js');
const G = A.newGame({ seed: 7 }), P = G.players[0], S = St.log();
let solved = 0;
for (const place of St.PLACES) {
  while (St.current(S, place)) {
    const q = St.current(S, place);
    assert(St.accept(S, P, place), 'Annehmen ' + q.title);
    for (const [k, v] of Object.entries(q.need.give || {})) { if (k === 'lore') P.lore = v; else P.stock[k] = v; }
    if (q.need.deed) { assert.strictEqual(St.status(S, P, place), 'active'); P.deeds[q.need.deed] += q.need.n; }
    if (q.need.have) P[q.need.have] = q.need.n;
    assert.strictEqual(St.complete(S, P, place, false), null, 'Abgeben nur im Hafen');
    assert(St.complete(S, P, place, true), 'Abschließen ' + q.title);
    solved++;
  }
}
console.log('Stadtaufgaben erfüllt:', solved);
console.log({ ...stats, rounds: stats.rounds / stats.games, score: stats.score / stats.games / 2 });
