// KI gegen KI: prüft Regeln und Balance. Aufruf: node test/sim.js
const assert = require('assert');
const A = require('../engine.js');
const AI = require('../ai.js');
const C = require('../companion.js');

const ids = Object.keys(A.HEROES);
// Die erste Runde ist friedlich: Tests, die eine Bestie brauchen, setzen sie selbst
const addBeast = (G) => { const b = { id: 998, q: -5, r: 0, level: 1, boss: false, name: 'Sturmrochen', power: 4, hp: 1, fuse: 3 }; G.beasts.push(b); return b; };
const stats = { errands: 0, finds: 0, requests: 0, raids: 0, wyrm: 0, lured: 0, games: 0, rounds: 0, monument: 0, boss: 0, wins: {}, score: 0, actions: {} };

for (let seed = 1; seed <= 300; seed++) {
  const heroes = [ids[seed % ids.length], ids[(seed + 1) % ids.length]];
  const G = A.newGame({ seed, heroes });
  let n = 0, seen = 0;
  while (!G.over) {
    assert(n++ < 1500, `Endlosschleife bei Seed ${seed}`);
    for (const line of G.log.slice(G.log.length - Math.min(G.log.length, (G.logged || 0) - seen))) {
      if (line.includes('fällt über')) stats.raids++;
      if (line.includes('Schlundwyrm peitscht')) stats.wyrm++;
      if (line.includes('Lärm lockt')) stats.lured++;
      if (line.includes('birgt einen Fund')) stats.finds++;
      if (line.includes('erfüllt für')) stats.requests++;
    }
    seen = G.logged;
    if (G.pending) { A.resolve(G, ...AI.chooseEvent(G)); continue; }
    if (G.finale) assert(G.round <= G.finale + 2 && G.finale <= 10, `Finale, Seed ${seed}`);
    // Vorschau und Lagebericht dürfen den Spielstand nicht verändern
    const before = JSON.stringify(G);
    const me = G.players[G.current];
    for (const t of A.targets(G, G.current)) {
      const o = A.odds(G, G.current, t, me.sailors[0].v);
      assert(o.chance >= 0 && o.chance <= 1, `Chance außerhalb, Seed ${seed}`);
    }
    const rep = C.report(G);
    assert(rep.goal.length && rep.watch.length && rep.options.length <= 3, `Lagebericht, Seed ${seed}`);
    assert.strictEqual(JSON.stringify(G), before, `Zustand verändert, Seed ${seed}`);
    const actor = G.current;
    AI.errands(G, actor);
    const a = AI.choose(G);
    const kind = a.type === 'city' ? a.id.split(':')[0] : a.type;
    stats.actions[kind] = (stats.actions[kind] || 0) + 1;
    assert(A.act(G, a), `Ungültige KI-Aktion bei Seed ${seed}: ${JSON.stringify(a)}`);

    AI.errands(G, actor);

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
      assert(A.cargoUsed(P) <= A.hull(P) - P.damage, `Überladen, Seed ${seed}`);
    }
    assert(G.warehouse.wood >= 0 && G.warehouse.stone >= 0);
  }
  assert(G.round <= A.MAX_ROUND && (G.lost || G.round === A.lastRound(G)), `Ende in Runde ${G.round}, Seed ${seed}`);
  const s = G.players.map((_, i) => A.score(G, i).total);
  for (const P of G.players) stats.errands += Object.values(P.quests?.step || {}).reduce((a, b) => a + b, 0);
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
// Höchstens drei offene Aufträge; nach dem Ablegen ist wieder Platz
{
  const S = St.log(), open = St.PLACES.filter((p) => p.quests.length);
  open.slice(0, St.MAX_OPEN).forEach((p) => assert(St.accept(S, P, p) || St.status(S, P, p) !== 'offer'));
  const P2 = A.newGame({ seed: 8 }).players[0], S2 = St.log();
  open.slice(0, St.MAX_OPEN).forEach((p) => assert(St.accept(S2, P2, p)));
  assert.strictEqual(St.accept(S2, P2, open[St.MAX_OPEN]), false, 'Vierter Auftrag');
  St.drop(S2, open[0]);
  assert(St.accept(S2, P2, open[St.MAX_OPEN]), 'Nach dem Ablegen');
}
// Einfluss: die gewählte Bezahlung zählt, und die Punktevorschau stimmt
for (const [pay, gold, lore] of [['gold', 3, 2], ['lore', 5, 1]]) {
  const F = A.newGame({ seed: 4 }), me = F.players[0];
  Object.assign(me, { gold: 5, lore: 2 });
  F.built.rat = 1;
  const worker = A.workersFor(F, 0, 'city').pop(), id = 'track:forschung:' + pay;
  const o = A.cityOptions(F, 0, 2).find((x) => x.id === id), before = A.score(F, 0).total;
  assert(A.act(F, { type: 'city', worker, id }), 'Einfluss mit ' + pay);
  assert.deepStrictEqual([me.gold, me.lore], [gold, lore]);
  assert.strictEqual(A.score(F, 0).total - before, A.CONTEST);
  assert(o.swing.includes(`+${A.CONTEST} Punkte`) && o.scores, 'Vorschau ' + o.swing);
  assert(!o.detail.includes('Punkte'), 'nicht doppelt');
}
// Nr. 52: Wirkung auf die Endwertung, auch bei Bitten, samt Abstand zum Gleichstand
{
  const F = A.newGame({ seed: 4 }), [me, other] = F.players;
  F.built.rat = 1; F.requests.rat = 0; me.finds.push('siegel');
  Object.assign(me.stock, { wood: 5, stone: 5 }); Object.assign(me, { gold: 5, lore: 5 });
  const opt = (id) => A.cityOptions(F, 0, 2).find((x) => x.id === id), name = A.HEROES[other.hero].name;
  const ids = ['request:rat', 'track:forschung:siegel', 'track:forschung:lore'];
  for (const [mine, theirs, want, scores] of [[0, 0, '+6 Punkte für dich', true], [0, 1, `+3 Punkte für dich, −3 für ${name}`, true],
    [0, 2, `Punkte unverändert, danach fehlt noch 1 Stufe zum Gleichstand mit ${name}`, false], [1, 4, `Punkte unverändert, danach fehlen noch 2 Stufen zum Gleichstand mit ${name}`, false],
    [2, 1, 'Punkte unverändert, du liegst hier schon vorn', false], [6, 6, undefined, undefined]]) {
    me.tracks.forschung = mine; other.tracks.forschung = theirs;
    for (const id of ids) assert.deepStrictEqual([opt(id).swing, opt(id).scores], [want, scores], `${id} ${mine}:${theirs}`);
  }
  me.tracks.forschung = 0; other.tracks.forschung = 1;
  const before = [0, 1].map((i) => A.score(F, i).total), fame = me.fame;
  assert(A.act(F, { type: 'city', worker: A.workersFor(F, 0, 'city').pop(), id: 'request:rat' }));
  assert.deepStrictEqual([0, 1].map((i) => A.score(F, i).total - before[i]), [3 + me.fame - fame, -3], 'die Bitte hält, was sie anzeigt');
  assert.strictEqual(opt('build:haus').swing, undefined);
}
// Paket 3: Einfluss als Wettstreit
{
  const F = A.newGame({ seed: 4 }), [me, other] = F.players;
  const points = () => [0, 1].map((i) => A.score(F, i).parts['Wirtschaft']);
  assert.deepStrictEqual(points(), [0, 0], 'beide Stufe 0');
  me.tracks.wirtschaft = 1;
  assert.deepStrictEqual(points(), [6, 0]);
  other.tracks.wirtschaft = 1;
  assert.deepStrictEqual(points(), [3, 3]);
  assert.deepStrictEqual(A.trackSwing(F, 0, 'wirtschaft'), { own: 3, others: [[1, -3]], gap: 0, ahead: [] });
  me.tracks.wirtschaft = 2; me.houses = 1;
  const gold = [me.gold, other.gold], round = F.round;
  while (F.round === round && !F.over) assert(A.act(F, { type: 'pass' }));
  assert.deepStrictEqual([me.gold - gold[0], other.gold - gold[1], me.stock.wood, me.stock.stone, other.stock.stone], [0, 0, 2, 2, 1], 'Wirtschaft 1 und 2 bringen Holz und Stein');
  console.log('Paket 3 ok');
}
// Verbrauchte Arbeiter merken sich ihre Tat, bis die nächste Runde beginnt
{
  const F = A.newGame({ seed: 5 });
  const t = A.reachable(F, 0, 1)[0];
  assert(A.act(F, { type: 'fly', worker: 1, q: t.q, r: t.r, level: t.level }));
  assert.strictEqual(F.players[0].workers[1].did, 'geflogen');
}
// Inselhinweis nennt den Grund
{
  const F = A.newGame({ seed: 6 }), me = F.players[0], isl = F.islands[0];
  Object.assign(me, { q: -4, r: 0 });
  Object.assign(isl, { q: -3, r: 0, barren: true, resist: 4 });
  assert(C.islandHelp(F, isl, 1).includes('braucht Wert 4, du hast 2'), C.islandHelp(F, isl, 1));
  isl.resist = 2;
  assert(C.islandHelp(F, isl, 1).includes('Entern: möglich'));
  me.workers.forEach((w) => { w.used = true; });
  assert(C.islandHelp(F, isl, null).includes('kein Äther-Arbeiter'));
}
// Bestien: die Uhr läuft, dann trifft es das nächste Schiff; im Hafen ist man sicher
{
  const F = A.newGame({ seed: 9 }), [me, foe] = F.players;
  const b = addBeast(F);
  const endRound = () => { F.players.forEach((P) => { P.passed = false; }); while (F.round === r) A.act(F, { type: 'pass' }); };
  let r = F.round;
  F.islands = [];
  Object.assign(me, { q: -4, r: 0 });
  Object.assign(b, { q: -5, r: 2, fuse: 2 });
  assert.strictEqual(A.prey(F, b), 0);
  endRound();
  assert.strictEqual(b.fuse, 1);
  assert.strictEqual(me.damage, 0, 'noch kein Angriff');
  r = F.round;
  endRound();
  assert.strictEqual(me.damage, 1, 'Angriff');
  assert.strictEqual(foe.damage, 0, 'Hafen ist sicher');
  assert.strictEqual(A.dist(b, me), 1);
  assert.strictEqual(b.fuse, 3);
}
// Schlundwyrm (Nr. 31–33): jede Runde ein Gebäude je Spieler, Schaden wirkt sofort, Abwehr muss neu geladen werden
{
  const wyrm = () => ({ id: 999, q: -5, r: 0, level: 1, boss: true, name: 'Schlundwyrm', power: 9, hp: 3, fuse: 1 });
  const game = () => { const F = A.newGame({ seed: 10, humans: [0, 1] }); F.islands = []; F.round = 7; F.beasts = [wyrm()]; return F; };
  const next = (F) => { const r = F.round; F.players.forEach((P) => { P.passed = false; }); while (F.round === r && !F.over) A.act(F, { type: 'pass' }); };
  const values = (P, kind) => P.workers.filter((w) => w.kind === kind).map((w) => w.city ?? w.ether);

  let F = game(), me = F.players[0], foe = F.players[1];
  me.houses = 3; me.clerks = [2, 1]; foe.works = 1; me.fame = foe.fame = 10;
  next(F);
  assert.deepStrictEqual([me.broken.haus, foe.broken.werk, me.fame, foe.fame], [1, 1, 8, 8], 'je Spieler ein Gebäude, −2 Ruf');
  assert.deepStrictEqual(values(me, 'clerk'), [1, 1], 'ein Angestellter zählt nur noch 1');
  assert.deepStrictEqual(values(foe, 'clerk'), [2], 'ohne Werkstatt kein Bonus mehr');
  next(F);
  assert.deepStrictEqual([me.broken.haus, foe.works, foe.ruined.werk, foe.fame], [2, 0, 1, 8], 'erst die heilen, dann zerstört');
  assert.deepStrictEqual(values(me, 'clerk'), [1, 1]);
  next(F);
  assert.deepStrictEqual(values(me, 'sailor'), [1, 3], 'ohne Angestellten trifft es einen Matrosen');

  // Reparatur gibt Ruf und Wert sofort zurück, der Neubau nach der Zerstörung ebenso
  Object.assign(me, { stock: { wood: 5, stone: 5 }, fame: 4 }); F.current = 0; F.done = {};
  const hero = me.workers.findIndex((w) => w.kind === 'hero');
  assert(A.act(F, { type: 'city', worker: hero, id: 'repair:own' }));
  assert.deepStrictEqual([me.broken.haus, me.fame, values(me, 'clerk'), values(me, 'sailor')], [2, 6, [1, 1], [2, 3]]);
  foe.stock = { wood: 5, stone: 5 }; F.current = 1; F.done = {};
  const fame = foe.fame;
  assert(A.act(F, { type: 'city', worker: foe.workers.findIndex((w) => w.kind === 'clerk'), id: 'build:werk' }));
  assert.deepStrictEqual([foe.fame, foe.ruined.werk, values(foe, 'clerk')], [fame + 2, 0, [2]], 'Bonus der neuen Werkstatt erst nächste Runde');

  // Abwehr: ein Treffer leert die Ladung, auch für das Schiff, bis man nachlädt
  F = game(); me = F.players[0]; foe = F.players[1];
  F.built.rat = 1; me.works = me.labs = 1; me.tracks.militaer = 1; me.stock = { wood: 2, stone: 0 };
  next(F);
  assert.deepStrictEqual([me.broken, A.gunLeft(F, me), A.shieldLeft(me)], [{ haus: 0, werk: 0, labor: 0 }, 0, 1], 'erst das Geschütz');
  next(F);
  assert.deepStrictEqual([me.broken, A.shieldLeft(me)], [{ haus: 0, werk: 0, labor: 0 }, 0], 'dann der Schild');
  next(F);
  assert.deepStrictEqual(me.broken, { haus: 0, werk: 0, labor: 1 }, 'leer schützt nicht mehr');
  me.stock = { wood: 1, stone: 0 }; F.current = 0; F.done = {};
  const workers = JSON.stringify(me.workers);
  assert(A.act(F, { type: 'reload', id: 'reload:gun' }));
  assert.deepStrictEqual([A.gunLeft(F, me), me.stock.wood, JSON.stringify(me.workers)], [1, 0, workers], 'ohne Arbeiter, 1 Material');
  assert(!A.act(F, { type: 'reload', id: 'reload:gun' }));

  // Leeres Viertel: ein öffentliches Gebäude. Ist alles zerstört, verlieren alle
  F = game(); F.built = { handel: 1, rat: 1 };
  next(F);
  assert(F.over && F.lost && !F.built.handel && F.built.rat, 'zwei Treffer, der Regierungssitz zählt nicht');

  // Nr. 30: gar nicht möglich (off) gegen nur zu teuer
  F = game(); me = F.players[0]; me.gold = 0;
  const off = (id) => A.cityOptions(F, 0, 2).find((o) => o.id === id).off;
  assert(off('cannon') && off('track:militaer:gold'), 'Gebäude fehlt');
  F.built.handel = F.built.rat = 1;
  assert(!off('cannon') && !off('track:militaer:gold'), 'nur zu teuer');
  me.tracks.militaer = 6;
  assert(off('track:militaer:gold'), 'höchste Stufe');
}
assert.strictEqual(A.newGame({ seed: 1 }).beasts.length, 0, 'erste Runde friedlich');
// Anführer: im Hafen Äther oder Stadt, draußen nur Äther
{
  const F = A.newGame({ seed: 3 });
  assert(A.workersFor(F, 0, 'ether').includes(0) && A.workersFor(F, 0, 'city').includes(0), 'Anführer im Hafen');
  Object.assign(F.players[0], { q: -4, r: 0 });
  assert(A.workersFor(F, 0, 'ether').includes(0) && !A.workersFor(F, 0, 'city').includes(0), 'Anführer draußen');
}
// Forschung 6: ein zweiter Einsatz für den Anführer, Äther oder Stadt
{
  const F = A.newGame({ seed: 3 }), me = F.players[0], hero = me.workers[0];
  const free = (zone) => { F.current = 0; F.done = {}; return A.workersFor(F, 0, zone).includes(0); };
  Object.assign(hero, { used: true, did: 'Stadt' });
  me.tracks.forschung = 5;
  assert(!free('ether'), 'erst ab Stufe 6');
  me.tracks.forschung = 6;
  assert(free('ether') && free('city'), 'zweiter Einsatz im Äther oder in der Stadt');
  const t = A.reachable(F, 0, 0)[0];
  F.current = 0; F.done = {};
  assert(A.act(F, { type: 'fly', worker: 0, q: t.q, r: t.r, level: t.level }));
  assert(!free('ether'), 'nur einmal je Wind');
}
// Stadtgeschütz braucht eine heile Werkstatt, Wirtschaftsgold ein heiles Wohnhaus
{
  const F = A.newGame({ seed: 3 }), me = F.players[0];
  F.built.rat = 1;
  me.tracks.militaer = 3;
  assert.strictEqual(A.gunLeft(F, me), 0, 'ohne Werkstatt kein Geschütz');
  me.works = 1;
  assert.strictEqual(A.gunLeft(F, me), 2);
  me.broken.werk = 1;
  assert.strictEqual(A.gunLeft(F, me), 0, 'beschädigte Werkstatt');
  // Nr. 34: der Grund steht dabei
  assert.strictEqual(A.gunStatus(F, me), 'Stadtgeschütz: Es fehlt eine heile Werkstatt im Viertel.');
  F.built = {};
  assert(A.gunStatus(F, me).includes('Regierungssitz. Es fehlt eine heile Werkstatt'), 'beides nennen');
  F.built.rat = 1; me.broken.werk = 0; me.used.gun = 1; me.spent.gun = 1;
  assert.strictEqual(A.gunStatus(F, me), 'Stadtgeschütz: 0 von 2 Ladung bereit. 1 verschossen, beim nächsten Wind wieder bereit. 1 vom Schlundwyrm leergeschossen: für 1 Holz oder Stein neu laden.');
}
// Mannschaft: anheuern, ersetzen, Fähigkeiten, Fachleute und Tausch
{
  const F = A.newGame({ seed: 11 }), me = F.players[0];
  const city = (id) => {
    me.workers.forEach((w) => { w.used = false; }); me.passed = false; F.current = 0; F.done = {};
    return A.act(F, { type: 'city', worker: A.workersFor(F, 0, 'city').pop(), id });
  };
  Object.assign(F.built, { taverne: 1, handel: 1 });
  me.gold = 40;
  assert(!city('hire:0'), 'ohne Platz nur ersetzen');
  const next = F.tavern[0];
  assert(city('hire:0:0'), 'ersetzen');
  assert.deepStrictEqual(me.sailors[0], next);
  assert.strictEqual(me.sailors.length, 2);
  me.houses = 1;
  assert(!city('hire:1'), 'ein Wohnhaus bringt noch keinen Matrosenplatz');
  me.houses = 2;
  assert(city('hire:1') && me.sailors.length === 3, 'anheuern');
  assert.strictEqual(F.tavern.length, 5);
  assert.strictEqual(A.fightValue({ ether: 3, skill: 'kampf' }), 4);
  const before = A.buildCost(me, 'haus', 2);
  assert(city('staff:schreiner') && !city('staff:schreiner'), 'Schreiner nur einmal');
  assert.strictEqual(A.buildCost(me, 'haus', 2).wood, before.wood - 1);
  assert(!city('staff:politiker'), 'Politiker braucht den Regierungssitz');
  F.built.rat = 1;
  assert(city('staff:politiker') && A.trackGold(me) === 1);
  me.stock = { wood: 4, stone: 0 };
  assert(A.cityOptions(F, 0, 2).find((o) => o.id === 'build:werk').swap, 'Tauschhinweis');
  assert(city('swap:wood'));
  assert.deepStrictEqual(me.stock, { wood: 2, stone: 1 });
}
// Anheuern: im Hafen sofort an Bord, draußen erst beim Einlaufen; Enterspezialist
{
  const F = A.newGame({ seed: 13 }), me = F.players[0];
  F.built.taverne = 1; me.gold = 40; me.houses = 4;
  const hire = () => {
    me.workers.forEach((w) => { w.used = false; }); F.current = 0; F.done = {};
    assert(A.act(F, { type: 'city', worker: A.workersFor(F, 0, 'city').pop(), id: 'hire:0' }));
    return me.workers.filter((w) => w.kind === 'sailor').length;
  };
  assert.strictEqual(hire(), 3, 'im Hafen sofort an Bord');
  assert(A.workersFor(F, 0, 'ether').includes(me.workers.length - 1), 'kann sofort handeln');
  Object.assign(me, { q: -3, r: 0 });
  assert.strictEqual(hire(), 3, 'draußen wartet er');
  Object.assign(me, { q: -2, r: 0 });
  const round = F.round;
  while (F.round === round) A.act(F, { type: 'pass' });
  assert.strictEqual(me.workers.filter((w) => w.kind === 'sailor').length, 4, 'eingestiegen');

  Object.assign(F.islands[0], { q: -3, r: 0, barren: true, resist: 4 });
  Object.assign(me, { q: -2, r: 0, towed: [] });
  me.workers.push({ kind: 'sailor', ether: 2, used: false }, { kind: 'sailor', ether: 2, skill: 'entern', used: false });
  const can = (w) => A.boardable(F, 0, w).some((i) => i.id === F.islands[0].id);
  assert.deepStrictEqual([can(me.workers.length - 2), can(me.workers.length - 1)], [false, false], 'Stufe 1 reicht nicht');
  me.workers.at(-1).plus = 2;
  assert(can(me.workers.length - 1), 'Enterspezialist mit +2');
  console.log('Anheuern ok');
}
// Inselfunde: statt Ernte mitnehmen, wirken lassen, verbrauchen
{
  const F = A.newGame({ seed: 12 }), me = F.players[0];
  const city = (id) => {
    me.workers.forEach((w) => { w.used = false; }); me.passed = false; F.current = 0; F.done = {};
    return A.act(F, { type: 'city', worker: A.workersFor(F, 0, 'city').pop(), id });
  };
  F.pending = { player: 0, islandId: F.islands[0].id, find: 'plan', base: 3, type: 'wood', need: 4, events: [0] };
  A.resolve(F, 0, 'find');
  assert.deepStrictEqual([me.finds, me.cargo.wood, F.islands[0].barren, F.pending], [['plan'], 0, true, null]);
  me.plots = 2; me.stock = { wood: 5, stone: 5 };
  assert.deepStrictEqual(A.buildCost(me, 'haus', 2), { wood: 1, stone: 1, lore: 0 });
  assert(city('build:haus'));
  assert.deepStrictEqual([me.finds, A.buildCost(me, 'haus', 2).wood], [[], 2]);
  me.finds = ['siegel'];
  assert(city('track:militaer:siegel'), 'Siegel ohne Regierungssitz');
  assert.deepStrictEqual([me.tracks.militaer, me.finds], [1, []]);
  const b = addBeast(F);
  Object.assign(b, { boss: true, power: 9 });
  const t = { type: 'beast', q: b.q, r: b.r }, plain = A.odds(F, 0, t, 3).base;
  me.finds = ['stachel'];
  assert.strictEqual(A.odds(F, 0, t, 3).base, plain + A.SPIKE);
}
// Gebäudeaufträge: nur an stehenden Gebäuden, einmal je Aushang, nächste Runde ein neuer
{
  const F = A.newGame({ seed: 13 }), me = F.players[0];
  const option = () => A.cityOptions(F, 0, 2).find((o) => o.id === 'request:handel');
  assert(!option(), 'ohne Gebäude kein Auftrag');
  F.warehouse = { wood: 9, stone: 9 };
  assert(A.act(F, { type: 'city', worker: A.workersFor(F, 0, 'city').pop(), id: 'public:handel' }));
  const r = A.REQUESTS.handel[F.requests.handel];
  Object.assign(me, { stock: { wood: 5, stone: 5 }, gold: 9, fame: 0 });
  assert(option().ok);
  F.current = 0; F.done = {}; me.passed = false; me.workers.forEach((w) => { w.used = false; });
  assert(A.act(F, { type: 'city', worker: A.workersFor(F, 0, 'city').pop(), id: 'request:handel' }));
  assert.deepStrictEqual([me.fame, me.tracks.wirtschaft, me.stock.wood], [r.fame, 1, 5 - (r.cost.wood || 0)]);
  assert(!option(), 'erledigt');
  const round = F.round;
  while (F.round === round) A.act(F, { type: 'pass' });
  assert(option(), 'neuer Aushang');
}
// Denkmal: erst wenn die drei anderen öffentlichen Gebäude stehen
{
  const F = A.newGame({ seed: 13 });
  F.warehouse = { wood: 9, stone: 9 };
  F.built = { handel: 1, taverne: 1 };
  const option = () => A.cityOptions(F, 0, 2).find((o) => o.id === 'public:denkmal');
  const build = () => A.act(F, { type: 'city', worker: A.workersFor(F, 0, 'city').pop(), id: 'public:denkmal' });
  assert.deepStrictEqual([option().ok, option().missing], [false, ['Regierungssitz']]);
  assert(!build(), 'gesperrt');
  F.built.rat = 2;
  assert(option().ok && build(), 'alle drei stehen');
  console.log('Denkmal-Voraussetzung ok');
}
// Geschichten: jede hat Auftakt und drei Enden; Fortsetzung und Versprechen wirken
{
  const T = require('../tales.js');
  for (const e of A.EVENTS) assert(['intro', 'safe', 'win', 'lose'].every((k) => T[e.name]?.[k]), 'Geschichte fehlt: ' + e.name);
  const F = A.newGame({ seed: 14 }), me = F.players[0];
  assert(me.name.endsWith(' (Du)'), me.name);
  Object.assign(me, { q: -4, r: 0 });
  const at = (name) => A.EVENTS.findIndex((e) => e.name === name);
  F.pending = { player: 0, islandId: 0, find: null, base: 2, type: 'wood', need: 1, events: [at('Schwebende Bibliothek')] };
  A.resolve(F, 0, true);
  assert.deepStrictEqual(F.pending.events, [at('Der letzte Bibliothekar')]);
  A.resolve(F, 0, true);
  assert.deepStrictEqual([me.finds, me.cargo.wood, F.pending], [['siegel'], 2, null]);
  F.pending = { player: 0, islandId: 0, find: null, base: 2, type: 'wood', need: 1, events: [at('Gestrandete Siedler')] };
  A.resolve(F, 0, true);
  assert.deepStrictEqual(me.errands, ['familie']);
  const fame = me.fame;
  Object.assign(me, { q: -3, r: 0, level: 1 });
  F.islands = []; F.current = 0; F.done = {}; me.passed = false;
  assert(A.act(F, { type: 'fly', worker: 1, q: -2, r: 0, level: 1 }));
  assert.deepStrictEqual([me.errands, me.fame - fame, F.tales.length], [[], 1, 1]);
}
for (const hero of ids) {
  let wins = 0, chance = 0;
  const N = 20000;
  for (let seed = 1; seed <= N; seed++) {
    const F = A.newGame({ seed, heroes: [hero, ids.find((h) => h !== hero)] });
    const b = addBeast(F), me = F.players[0];
    Object.assign(me, { q: b.q, r: b.r + (b.r > 0 ? -1 : 1), level: b.level, cannons: 0 });
    const t = { type: 'beast', q: b.q, r: b.r };
    chance += A.odds(F, 0, t, 3).chance;
    const hp = b.hp;
    assert(A.act(F, { type: 'fight', worker: me.workers.findIndex((w) => w.ether === 3), q: b.q, r: b.r }) || me.hero === 'kaelen', 'Kampf ' + seed);
    if (b.hp < hp) wins++;
  }
  console.log(hero, 'Vorschau', (chance / N).toFixed(3), 'gespielt', (wins / N).toFixed(3));
}
console.log({ ...stats, rounds: stats.rounds / stats.games, score: stats.score / stats.games / 2 });

/* Absturzmeldung: nur beim echten Absturz, nicht bei Schaden im Hafen */
{
  const nest = A.EVENTS.findIndex((e) => e.name === 'Verlassenes Schmugglerversteck');
  const open = (damage, pos, seed) => {
    const F = A.newGame({ seed }), P = F.players[0];
    Object.assign(P, pos, { damage });
    F.pending = { player: 0, islandId: F.islands[0].id, find: null, base: 0, type: 'wood', need: 7, events: [nest] };
    A.resolve(F, 0, true);
    return { F, P };
  };
  const port = open(0, { q: 2, r: 0 }, 3);
  assert.strictEqual(port.P.damage, 1);
  assert.strictEqual(port.F.scene.crashed, false, 'Schaden im Hafen ist kein Absturz');
  const fall = open(A.HULL - 2, { q: 4, r: 0 }, 3);
  assert(A.inPort(fall.P), 'in den Hafen geschleppt');
  assert.strictEqual(fall.F.scene.crashed, true, 'Absturz wird gemeldet');
  console.log('Absturzmeldung ok');
}

/* Schild und Versprechen im Hafen */
{
  const ev = (name) => A.EVENTS.findIndex((e) => e.name === name);
  const play = (name, need, setup) => {
    const F = A.newGame({ seed: 3 }), P = F.players[0];
    Object.assign(P, { q: 2, r: 0 }, setup);
    F.pending = { player: 0, islandId: F.islands[0].id, find: null, base: 0, type: 'wood', need, events: [ev(name)] };
    return { F, P, text: A.resolve(F, 0, true) };
  };
  const home = play('Gestrandete Siedler', 1, {});
  assert.strictEqual(home.P.errands.length, 0, 'im Hafen sofort eingelöst');
  assert.strictEqual(home.F.tales.length, 1);
  const away = play('Gestrandete Siedler', 1, { q: 4 });
  assert.deepStrictEqual(away.P.errands, ['familie']);
  const lab = play('Magnetader', 7, { labs: 1 });
  assert.strictEqual(lab.F.scene.shielded, 1);
  assert.strictEqual(lab.P.damage, 0, 'Schild fängt den Treffer');
  assert(lab.text.includes('Ätherschild') && !lab.text.includes(', 1 Schaden'), lab.text);
  const hit = play('Magnetader', 7, {});
  assert.strictEqual(hit.F.scene.shielded, 0);
  assert(hit.text.includes('1 Schaden'));
  console.log('Hafen-Versprechen ok');
}

/* Abfangen: Ruf und Rettungsszene */
{
  let done = false;
  for (let seed = 1; seed < 400 && !done; seed++) {
    const F = A.newGame({ seed }), P = F.players[0];
    for (let n = 0; n < 60 && !done && !F.over; n++) {
      if (F.pending) { A.resolve(F, ...AI.chooseEvent(F)); continue; }
      if (F.current === 0) {
        const w = A.workersFor(F, 0, 'ether').find((i) => A.interceptable(F, 0, i).length);
        if (w !== undefined) {
          const t = A.interceptable(F, 0, w)[0], before = P.fame;
          assert(A.act(F, { type: 'intercept', worker: w, q: t.q, r: t.r }));
          assert.strictEqual(P.fame, before + A.RESCUE_FAME);
          assert(F.tales.some((x) => x.player === 0 && x.sound === 'crash' && x.text && x.summary.includes('Ruf')));
          done = true;
          continue;
        }
      }
      if (!A.act(F, AI.choose(F))) A.act(F, { type: 'pass' });
    }
  }
  assert(done, 'kein Abfangen gefunden');
  console.log('Rettung ok');
}

/* Werkstätten zählen nicht im Kampf; Würfelschwelle und Frachtraum-Ausbau */
{
  assert.deepStrictEqual([A.riskNeed(3), A.riskNeed(4), A.riskNeed(3, 'glueck'), A.riskNeed(5, 'glueck')], [4, 3, 3, 2]);
  assert.strictEqual(A.fightValue({ ether: 5, fight: 3, skill: 'kampf' }), 4);
  const F = A.newGame({ seed: 15 }), me = F.players[0];
  assert(F.tavern.every((s) => A.sailorTotal(s) === 3 + s.tier && s.plus >= 1), 'Grundwert + Verstärkung');
  F.built.handel = 1; me.gold = 9;
  for (const want of [8, 10]) {
    F.current = 0; F.done = {}; me.passed = false; me.workers.forEach((w) => { w.used = false; });
    assert(A.act(F, { type: 'city', worker: A.workersFor(F, 0, 'city').pop(), id: 'hold' }));
    assert.strictEqual(A.cargoFree(me), want);
  }
  assert(!A.cityOptions(F, 0, 2).some((o) => o.id === 'hold'), 'höchstens zweimal');
  me.works = 2;
  F.current = 0; me.passed = false; const round = F.round;
  while (F.round === round) A.act(F, { type: 'pass' });
  assert.deepStrictEqual([me.workers[0].ether - me.workers[0].fight, A.fightValue(me.workers[1])], [2, 2]);
  console.log('Paket 1 ok');
}

/* Ein Zug: je ein Einsatz in Äther und Stadt; Tagwerk einmal je Art und Runde */
{
  const F = A.newGame({ seed: 16 }), me = F.players[0];
  assert(!A.act(F, { type: 'end' }), 'ohne Einsatz kein Zugende');
  const clerk = me.workers.findIndex((w) => w.kind === 'clerk');
  assert(!A.act(F, { type: 'city', worker: 0, id: 'work:gold' }), 'Anführer macht kein Tagwerk');
  assert(A.act(F, { type: 'city', worker: clerk, id: 'work:wood' }));
  assert.deepStrictEqual([me.stock.wood, F.current, F.done.city], [2, 0, true]);
  assert.deepStrictEqual(A.workersFor(F, 0, 'city'), [], 'nur ein Stadteinsatz je Zug');
  assert(A.cityOptions(F, 0, 2, 'clerk').find((o) => o.id === 'work:stone').ok === false, 'Trümmer nur einmal');
  const t = A.reachable(F, 0, 1)[0];
  assert(A.act(F, { type: 'fly', worker: 1, q: t.q, r: t.r, level: t.level }));
  assert.deepStrictEqual([F.current, F.done], [1, {}], 'nach beiden Einsätzen ist der andere dran');
  assert(A.act(F, { type: 'city', worker: A.workersFor(F, 1, 'city').pop(), id: 'work:gold' }) && A.act(F, { type: 'end' }));
  assert.strictEqual(F.current, 0);
  assert.strictEqual(F.players[1].workers.filter((w) => w.did === 'verfallen' && w.kind === 'sailor').length, 1, 'ausgelassener Äther kostet einen Matrosen');
  console.log('Paket 2 ok');
}

/* Manueller Zug: nach beiden Einsätzen bleibt man dran, bis man ihn beendet */
{
  const F = A.newGame({ seed: 16 }), me = F.players[0];
  F.manual = 0;
  const clerk = me.workers.findIndex((w) => w.kind === 'clerk'), seed = F.seed;
  assert(A.act(F, { type: 'city', worker: clerk, id: 'work:wood' }));
  const t = A.reachable(F, 0, 1)[0];
  assert(A.act(F, { type: 'fly', worker: 1, q: t.q, r: t.r, level: t.level }));
  assert.deepStrictEqual([F.current, F.seed], [0, seed], 'Zug bleibt offen, Flug und Tagwerk ohne Zufall');
  assert(A.act(F, { type: 'end' }));
  assert.strictEqual(F.current, 1);
  console.log('Manuelles Zugende ok');
}

/* KI-Aufträge: nur im Hafen, Belohnung und Material wie beim Menschen, jeder Spieler für sich */
{
  const F = A.newGame({ seed: 17 }), [me, rival] = F.players;
  Object.assign(rival, { q: -4, r: 0, stock: { wood: 0, stone: 8 } });
  AI.errands(F, 1);
  assert.strictEqual(rival.quests, undefined, 'nicht im Hafen');
  Object.assign(rival, { q: 2, r: 0 });
  rival.quests = St.log();                                  // ohne Kennung: die festen ersten Anliegen
  AI.errands(F, 1);
  assert.deepStrictEqual([rival.stock.stone, rival.fame, F.warehouse.stone], [5, 2, 2], 'Steine für die Namen, 5 bleiben als Reserve');
  assert.strictEqual(Object.keys(rival.quests.active).length, 3, 'höchstens drei offen');
  assert(F.log.at(-1).includes('Steine für die Namen'));
  rival.deeds.high += 1;
  AI.errands(F, 1);
  assert.deepStrictEqual([rival.fame, rival.lore], [5, 0], 'Tat nach der Annahme zählt, das Wissen geht gleich an den Schreiber');
  assert.deepStrictEqual([me.fame, me.quests], [0, undefined]);
  const G2 = A.newGame({ seed: 18 }), poor = G2.players[1];
  Object.assign(poor, { q: 2, r: 0, stock: { wood: 0, stone: 7 } });
  AI.errands(G2, 1);
  assert.deepStrictEqual([poor.stock.stone, poor.fame], [7, 0], 'ohne Überschuss kein Material');
  assert(stats.errands > 0, 'die KI erledigt in ganzen Partien Aufträge');
  console.log('KI-Aufträge ok, je Spieler und Partie:', (stats.errands / stats.games / 2).toFixed(1));
}

/* Rang im Luftkampf und Niederlage gegen eine Bestie */
{
  const duel = (mine, theirs) => A.stakes({ players: [{ fame: mine }, { fame: theirs }] }, 0, 1);
  assert.deepStrictEqual([duel(5, 6).win, duel(5, 6).lose], [{ me: 1, foe: 0 }, { me: 0, foe: 1 }], 'ebenbürtig');
  assert.deepStrictEqual([duel(2, 8).win, duel(2, 8).lose], [{ me: 3, foe: -2 }, { me: 0, foe: 1 }], 'von unten');
  assert.deepStrictEqual([duel(8, 2).win, duel(8, 2).lose], [{ me: -2, foe: 0 }, { me: -4, foe: 3 }], 'Ächtung');
  let lost = 0;
  for (let seed = 1; seed <= 200 && !lost; seed++) {
    const F = A.newGame({ seed }), me = F.players[0];
    const b = { id: 999, q: 4, r: -1, level: 1, boss: false, name: 'Testbestie', power: 20, hp: 1, fuse: 3 };
    F.beasts = [b]; F.islands = []; F.current = 0; F.done = {};
    Object.assign(me, { q: 4, r: 0, level: 1, cargo: { wood: 2, stone: 1 }, stock: { wood: 0, stone: 0 } });
    if (!A.act(F, { type: 'fight', worker: 0, q: b.q, r: b.r })) continue;
    lost++;
    assert(A.inPort(me), 'zurück in den Hafen');
    assert.deepStrictEqual([me.cargo, me.stock, me.damage], [{ wood: 0, stone: 0 }, { wood: 0, stone: 0 }, 2], 'Fracht weg, ohne Material bleiben 2 Schäden');
  }
  assert(lost, 'Niederlage geprüft');
  console.log('PvP-Rang und Rückzug ok');
}

/* Vorschläge 1–10 */
{
  const city = (F, id, pi = 0) => {
    const me = F.players[pi];
    me.workers.forEach((w) => { w.used = false; }); me.passed = false; F.current = pi; F.done = {};
    return A.act(F, { type: 'city', worker: A.workersFor(F, pi, 'city').pop(), id });
  };
  const nextRound = (F) => { const r = F.round; while (F.round === r && !F.over) A.act(F, { type: 'pass' }); };

  // 1: ungerade Häuser Angestellte, gerade Matrosenplätze; nach Zerstörung kein zweiter Angestellter
  let F = A.newGame({ seed: 21 }), me = F.players[0];
  const seen = [];
  for (let n = 0; n < 4; n++) { me.plots = 1; me.stock = { wood: 9, stone: 9 }; assert(city(F, 'build:haus')); seen.push([me.clerks.length, A.sailorRoom(me)]); }
  assert.deepStrictEqual(seen, [[2, 2], [2, 3], [3, 3], [3, 4]]);
  me.houses = 2; me.plots = 1; me.stock = { wood: 9, stone: 9 };
  assert(city(F, 'build:haus') && me.clerks.length === 3);

  // 2: Arten und Erneuern der Auslage
  const tiers = [0, 0, 0];
  F = A.newGame({ seed: 22 }); me = F.players[0]; F.built.taverne = 1; me.gold = 2000;
  for (let n = 0; n < 600; n++) { F.current = 0; assert(A.act(F, { type: 'refresh', pay: 'gold' })); F.tavern.forEach((s) => tiers[s.tier]++); }
  assert(tiers[0] > tiers[1] && tiers[1] > tiers[2] && tiers[2] > 0, 'Häufigkeit ' + tiers);
  assert.strictEqual(me.gold, 1400);
  assert(!A.act(F, { type: 'refresh', pay: 'free' }));
  me.tracks.forschung = 2;
  assert(A.act(F, { type: 'refresh', pay: 'free' }) && !A.act(F, { type: 'refresh', pay: 'free' }), 'einmal je Runde kostenlos');

  // 3: der Verlauf behält alles
  assert(F.history.length > 600 && F.log.length === 80);

  // 4: die Stufen
  F = A.newGame({ seed: 23 }); me = F.players[0];
  for (let n = 0; n < 6; n++) A.gainLevel(F, 0, 'wirtschaft');
  assert.deepStrictEqual([me.fame, me.stock.wood, me.gold, me.clerks.length], [6, 4, 5, 2]);
  for (let n = 0; n < 6; n++) A.gainLevel(F, 0, 'militaer');
  assert.deepStrictEqual([A.guns(me), me.sailors.length, A.sailorRoom(me), me.workers.filter((w) => w.kind === 'sailor').length], [2, 3, 3, 3]);
  const t = { type: 'beast', q: 0, r: 0 }, b = addBeast(F);
  Object.assign(t, { q: b.q, r: b.r });
  const strong = A.odds(F, 0, t, 1).chance;
  me.tracks.militaer = 0;
  assert(strong > A.odds(F, 0, t, 1).chance, 'bessere Marken');
  me.tracks.forschung = 4;
  assert.deepStrictEqual([A.trackGold(me), A.hireFee(2, me), A.buildCost(me, 'haus', 2), A.dieBonus(me)], [2, 4, { wood: 2, stone: 1, lore: 0 }, 1]);
  // neu würfeln: erst fragen, dann einmal je Runde
  const nest = A.EVENTS.findIndex((e) => e.name === 'Verlassenes Schmugglerversteck');
  const gamble = () => { F.pending = { player: 0, islandId: 0, find: null, base: 0, type: 'wood', need: 7, events: [nest] }; A.resolve(F, 0, true); };
  gamble();
  assert(F.pending.roll && me.damage === 0, 'noch nichts abgerechnet');
  A.resolve(F, 0, 'reroll');
  assert.strictEqual(F.pending, null);
  gamble();
  assert.strictEqual(F.pending, null, 'nur einmal je Runde');

  // 5: Startpunkt
  F = A.newGame({ seed: 24 });
  assert(!A.place(F, 0, 2, 0), 'besetzt');
  assert(!A.place(F, 0, -4, 0), 'kein Hafen');
  assert(A.place(F, 0, 0, -2) && F.players[0].r === -2);

  // 6: Brida
  F = A.newGame({ seed: 25, heroes: ['brida', 'rox'], tracks: [['militaer', 'forschung']] }); me = F.players[0];
  assert.deepStrictEqual([me.tracks, me.workers[0].ether, me.workers[0].city], [{ militaer: 1, wirtschaft: 0, forschung: 0 }, 1, 3]);

  // 7: Fracht über Bord selbst wählen, auch nach dem Entladen
  const hurt = () => {
    const G = A.newGame({ seed: 26 }), P = G.players[0];
    G.manual = 0;
    Object.assign(P, { q: -4, r: 0, level: 1, cargo: { wood: 3, stone: 3 } });
    G.pending = { player: 0, islandId: 0, find: null, base: 0, type: 'wood', need: 7, events: [A.EVENTS.findIndex((e) => e.name === 'Alter Wächter')] };
    A.resolve(G, 0, true);
    return { G, P };
  };
  let h = hurt();
  assert.deepStrictEqual(A.spillRange(h.P), [0, 2, 2]);
  assert(!A.jettison(h.G, 0, 3));
  assert(A.jettison(h.G, 0, 2));
  assert.deepStrictEqual([h.P.cargo, A.spillRange(h.P)], [{ wood: 1, stone: 3 }, null]);
  h = hurt();
  h.P.spill.unloaded = true; h.P.stock = { wood: 2, stone: 2 }; h.P.cargo = { wood: 0, stone: 0 };
  assert(A.jettison(h.G, 0, 0));
  assert.deepStrictEqual(h.P.stock, { wood: 3, stone: 1 });

  // 8: Finale
  F = A.newGame({ seed: 27 }); me = F.players[0]; const rival = F.players[1];
  F.warehouse = { wood: 9, stone: 9 }; F.built = { handel: 1, taverne: 1, rat: 1 };
  assert(city(F, 'public:denkmal') && F.finale === 2);
  while (!F.over) nextRound(F);
  assert.strictEqual(F.round, 4, 'noch genau 3 Runden');
  F = A.newGame({ seed: 27 });
  while (!F.over) nextRound(F);
  assert.deepStrictEqual([F.round, F.finale], [12, 10], 'ohne Denkmal');
  F = A.newGame({ seed: 27 }); me = F.players[0];
  me.gold = 9;
  const cannon = () => A.cityOptions(F, 0, 2).find((o) => o.id === 'cannon').ok;
  F.islands = []; F.players[1].fame = 8; Object.assign(me, { q: 1, r: -2 }); Object.assign(F.players[1], { q: 2, r: -2 });
  assert(!cannon() && !A.targets(F, 0).length && A.outsider(F, 0, 1) === 0);
  F.finale = 1;
  assert(cannon() && A.targets(F, 0).length === 1 && A.outsider(F, 0, 1) === 2, 'Schwarzmarkt, Hafen, Außenseiter');
  assert.deepStrictEqual(A.stakes(F, 0, 1).win, { me: 6, foe: -4 });

  // 9: Bestien
  const beast = (kind, extra) => ({ id: 997, q: -5, r: 0, level: 1, boss: false, kind, ...A.BEASTS[kind], power: 1, hp: A.BEASTS[kind].hp || 1, ...extra });
  const attack = (kind) => {
    const G = A.newGame({ seed: 28 }), P = G.players[0];
    G.islands = []; Object.assign(P, { q: -4, r: 0 }); G.beasts = [beast(kind, { fuse: 1 })];
    const gold = P.gold;
    nextRound(G);
    return { G, P, gold };
  };
  let x = attack('qualle');
  assert.deepStrictEqual([x.P.damage, x.P.stuck, A.range(x.G, 0, 1)], [1, true, 2]);
  nextRound(x.G);
  assert(!x.P.stuck);
  x = attack('harpyie');
  assert.deepStrictEqual([x.P.damage, x.P.gold], [0, x.gold - 1]);
  x = attack('rochen');
  assert.strictEqual(x.G.beasts[0].fuse, 2);
  x = attack('wal');
  assert.deepStrictEqual([x.P.damage, x.G.beasts.length], [0, 0], 'Wal taucht ab');
  const hunt = (b) => {
    const G = A.newGame({ seed: 29, heroes: ['gideon', 'rox'] }), P = G.players[0];
    G.islands = []; G.beasts = [b]; Object.assign(P, { q: -4, r: 0, level: 1, cannons: 3 });
    const gains = [];
    while (G.beasts.includes(b)) {
      const was = [P.fame, P.lore, P.gold, P.finds.length];
      G.current = 0; G.done = {}; P.passed = false; P.workers.forEach((w) => { w.used = false; });
      assert(A.act(G, { type: 'fight', worker: 0, q: b.q, r: b.r }));
      gains.push([P.fame - was[0], P.lore - was[1], P.gold - was[2], P.finds.length - was[3]]);
    }
    return gains;
  };
  assert.deepStrictEqual(hunt(beast('wal')), [[0, 0, 2, 0], [0, 0, 3, 1]]);
  assert.deepStrictEqual(hunt({ id: 996, q: -5, r: 0, level: 1, boss: true, name: 'Schlundwyrm', power: 1, hp: 3, fuse: 2, aim: 0 }), [[3, 0, 0, 0], [3, 0, 0, 0], [4, 2, 1, 0]]);

  // 10: Gutscheine
  F = A.newGame({ seed: 30 }); me = F.players[0]; me.gold = 20; me.houses = 2;
  assert(!A.voucherOptions(F, 0).length);
  me.vouchers = { hire: 1, trade: 1 };
  const used = () => me.workers.filter((w) => w.used).length;
  assert(A.act(F, { type: 'voucher', id: 'hire:0' }) && me.sailors.length === 3 && !me.vouchers.hire);
  assert(A.act(F, { type: 'voucher', id: 'cannon' }) && me.cannons === 1 && !me.vouchers.trade);
  assert.deepStrictEqual([used(), F.current, me.gold < 20], [0, 0, true]);
  assert(!A.act(F, { type: 'voucher', id: 'cannon' }), 'nur einmal');
  console.log('Vorschläge 1–10 ok');
}

/* Vorschläge 11–16 */
{
  // 11: jede Paarung ist wählbar, auch bei zwei gleichen Matrosen
  let F = A.newGame({ seed: 41 }), me = F.players[0];
  F.built.taverne = 1; me.gold = 40; me.sailors = [{ name: 'A', v: 2 }, { name: 'B', v: 2 }];
  assert.deepStrictEqual(A.cityOptions(F, 0, 2).filter((o) => o.id.startsWith('hire:0:')).map((o) => o.id), ['hire:0:0', 'hire:0:1']);

  // 14: der Wyrm kommt mit Stärke 10
  F = A.newGame({ seed: 42 });
  while (F.round < 7) A.act(F, { type: 'pass' });
  assert.strictEqual(F.beasts.find((b) => b.boss).power, 10);

  // 15: Letzte Fahrt
  const ride = (seed, forschung = 0) => {
    const G = A.newGame({ seed }), P = G.players[0];
    G.finale = 1; G.players[1].fame = 8; P.tracks.forschung = forschung; P.cargo = { wood: 2, stone: 0 };
    Object.assign(P, { q: -4, r: 0 });
    assert(A.canRide(G, 0) && A.act(G, { type: 'ride', worker: 0 }));
    return { G, P };
  };
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const { G, P } = ride(seed);
    seen.add(G.scene.won);
    assert.strictEqual(G.scene.won, G.scene.roll >= 4);
    if (G.scene.won) assert.deepStrictEqual([P.fame, P.cargo.wood, P.damage], [8, 2, 0]);
    else assert.deepStrictEqual([P.fame, P.cargo.wood], [0, 0]), assert(P.damage > 0 && P.damage <= 3);
    assert(!A.canRide(G, 0) && !A.act(G, { type: 'ride', worker: 1 }), 'nur einmal');
  }
  assert.strictEqual(seen.size, 2, 'Erfolg und Fehlschlag kommen vor');
  const again = Array.from({ length: 40 }, (_, n) => ride(n + 1, 3)).find((x) => x.G.pending?.ride);
  assert(again && A.resolve(again.G, 0, 'reroll') !== null && !again.G.pending && again.P.rerolled, 'Neuwurf aus Forschung 3');
  const near = A.newGame({ seed: 43 });
  near.finale = 1; near.players[1].fame = 7;
  assert(!A.canRide(near, 0), 'erst ab 8 Ruf Rückstand');

  // 16: die KI greift den starken Wyrm an, wenn die Chance stimmt, und nutzt die Letzte Fahrt
  F = A.newGame({ seed: 44 }); me = F.players[0];
  F.islands = []; F.beasts = [{ id: 995, q: -5, r: 0, level: 1, boss: true, name: 'Schlundwyrm', power: 10, hp: 3, fuse: 2, aim: 0 }];
  Object.assign(me, { q: -4, r: 0, cannons: 3 }); me.tracks.militaer = 4;
  me.workers = [{ kind: 'sailor', name: 'V', ether: 5, fight: 5, used: false }];
  assert.strictEqual(AI.choose(F).type, 'fight');
  F.beasts = []; F.finale = 1; F.players[1].fame = 20;
  assert.strictEqual(AI.choose(F).type, 'ride');
  console.log('Vorschläge 11–16 ok');
}

/* Nr. 17–22: wechselnde Anliegen, neue Fähigkeiten, selbst zahlen, Fähnchenwertung, Startebene */
{
  const draw = (seed) => St.PLACES.map((p) => St.chosen(St.log(seed), p).map((q) => q.title).join()).join('|');
  assert.strictEqual(draw(5), draw(5));
  assert(new Set(Array.from({ length: 20 }, (_, n) => draw(n + 1))).size > 15, 'jede Partie andere Anliegen');
  for (const p of St.PLACES.filter((x) => x.quests.length)) { assert(p.quests.length >= 5, p.id); const c = St.chosen(St.log(9), p); assert(c.length === 2 && c[0] !== c[1]); }
  const F = A.newGame({ seed: 3, humans: [0] }), me = F.players[0];
  assert.strictEqual(F.tavern.length, 5);
  me.stock = { wood: 3, stone: 3 }; F.built.handel = 1;
  assert.deepStrictEqual(A.payRange(F, 0, 'market'), [0, 2, 2]);
  const city = me.workers.findIndex((w) => w.city !== undefined);
  assert(A.act(F, { type: 'city', worker: city, id: 'market', give: 0 }));
  assert.deepStrictEqual(me.stock, { wood: 3, stone: 1 });
  F.flags = [2, 0]; assert.strictEqual(A.score(F, 0).parts['Fähnchen'], 6);
  const G3 = A.newGame({ seed: 4 }), P = G3.players[0];
  assert(A.place(G3, 0, P.q, P.r, 2)); assert.strictEqual(P.level, 2);
  const w = { kind: 'sailor', name: 'S', skill: 'steuer', plus: 2, ether: 2, fight: 2 };
  P.workers.push(w); const i = P.workers.length - 1, far = A.range(G3, 0, i); w.skill = 'ernte';
  assert.strictEqual(far - A.range(G3, 0, i), 2);
  console.log('Nr. 17–22 ok');
}

/* Nr. 25–28: abholen lassen, bestechen, Ruf für 6er-Lieferungen, Gutscheine */
{
  const F = A.newGame({ seed: 5, humans: [0, 1] }), me = F.players[0];
  Object.assign(me, { q: -4, r: 0, cargo: { wood: 2, stone: 1 }, towed: [999], gold: 10, fame: 3 });
  const stock = { ...me.stock }, plots = me.plots;
  assert(!A.act(F, { type: 'pickup', wood: 1 }), 'ohne Handelshaus nicht');
  F.built.handel = 1;
  assert(!A.act(F, { type: 'pickup' }) && !A.act(F, { type: 'pickup', wood: 3 }));
  assert(A.act(F, { type: 'pickup', wood: 2, towed: 1 }));
  assert.deepStrictEqual([me.cargo, me.stock.wood - stock.wood, me.plots - plots, me.towed.length, me.gold], [{ wood: 0, stone: 1 }, 2, 1, 0, 10 - A.PICKUP_FEE]);
  assert(!A.act(F, { type: 'pickup', stone: 1 }), 'einmal je Runde');

  F.built.taverne = 1; me.sailors.push({ name: 'Neu', v: 3, waiting: true }); me.clerks.push(1);
  const before = me.workers.length, gold = me.gold;
  assert(A.act(F, { type: 'bribe', id: 'bribe:sailor:Neu' }) && A.act(F, { type: 'bribe', id: 'bribe:clerk' }));
  assert.deepStrictEqual([me.workers.length - before, gold - me.gold, me.fame, A.bribeOptions(F, 0).length], [2, 2 * A.BRIBE_FEE.gold, 3 - 2 * A.BRIBE_FEE.fame, 0]);

  for (let seed = 1; seed <= 60; seed++) for (const o of A.newGame({ seed }).orders) {
    const size = o.wood + o.stone;
    assert.strictEqual(o.fame, size === 6 ? 3 : size < 5 ? 1 : size === 5 ? 2 : 4);
  }

  const V = A.newGame({ seed: 6, humans: [0, 1] }), P = V.players[0];
  P.gold = 20; P.vouchers.hire = 2; P.vouchers.trade = 1;
  assert(A.act(V, { type: 'voucher', id: 'staff:schreiner' }) && P.staff.includes('schreiner') && P.vouchers.hire === 1);
  assert(A.voucherOptions(V, 0).some((o) => o.id.startsWith('hire:')));
  Object.assign(P, { q: -4, r: 0, cargo: { wood: 1, stone: 0 } });
  assert(A.act(V, { type: 'pickup', wood: 1 }) && P.vouchers.trade === 0, 'Gutschein trägt die Abholung');
  console.log('Nr. 25–28 ok');
}

/* Nr. 46, 47, 50, 51: teurer Einfluss, Anflug mit Angriff, Arbeiterdeckel, Regierungssitz nie zuerst */
{
  const city = (F, id) => {
    const me = F.players[0];
    me.workers.forEach((w) => { w.used = false; delete w.twice; }); me.passed = false; F.current = 0; F.done = {};
    return A.act(F, { type: 'city', worker: A.workersFor(F, 0, 'city').pop(), id });
  };
  // 46: je zwei Stufen einfach, doppelt, dreifach; Politiker halbiert, Siegel bleibt gratis
  let F = A.newGame({ seed: 61, humans: [0, 1] }), me = F.players[0];
  F.built = { handel: 1, rat: 1 };
  const paid = [];
  for (let n = 0; n < 6; n++) { me.lore = 9; assert(city(F, 'track:forschung:lore')); paid.push(9 - me.lore); }
  assert.deepStrictEqual(paid, [1, 1, 2, 2, 3, 3]);
  const gold = (staff) => [0, 1, 2, 3, 4, 5].map((n) => { me.staff = staff; me.tracks.militaer = n; me.gold = 9; assert(city(F, 'track:militaer:gold')); return 9 - me.gold; });
  assert.deepStrictEqual(gold([]), [2, 2, 4, 4, 6, 6]);
  assert.deepStrictEqual(gold(['politiker']), [1, 1, 2, 2, 3, 3]);
  me.tracks.militaer = 4; me.gold = me.lore = 0; me.finds = ['siegel'];
  assert(!city(F, 'track:militaer:lore') && city(F, 'track:militaer:siegel') && me.tracks.militaer === 5);

  // 50: höchstens 8 Leute; das Haus bringt weiter Ruf, tauschen geht noch, wer mehr hat, behält sie
  F = A.newGame({ seed: 62, humans: [0, 1] }); me = F.players[0]; F.built = { taverne: 1 };
  me.houses = me.peak = 4; me.clerks = [2, 1, 1]; me.sailors = ['A', 'B', 'C', 'D'].map((name) => ({ name, v: 1 }));
  me.sailors[3].waiting = true;
  assert(A.crewSize(me) === 8 && A.crewFull(me) && !A.hasRoom(me), 'wer noch wartet, zählt mit');
  me.plots = 1; me.stock = { wood: 9, stone: 9 }; me.gold = 90; me.fame = 0;
  assert(A.cityOptions(F, 0, 2).find((o) => o.id === 'build:haus').detail.includes('niemand dazu'));
  assert(city(F, 'build:haus') && me.houses === 5 && me.clerks.length === 3 && me.fame === 2);
  me.tracks.wirtschaft = me.tracks.militaer = 5;
  A.gainLevel(F, 0, 'wirtschaft'); A.gainLevel(F, 0, 'militaer');
  assert.deepStrictEqual([A.crewSize(me), me.tracks.wirtschaft, me.tracks.militaer, me.fame], [8, 6, 6, 8]);
  const hires = A.cityOptions(F, 0, 2).filter((o) => o.id.startsWith('hire:'));
  assert(hires.length && hires.every((o) => o.id.split(':').length === 3), 'nur noch ersetzen');
  assert(city(F, hires[0].id) && A.crewSize(me) === 8);
  me.clerks.push(1, 1);
  const r = F.round; while (F.round === r) A.act(F, { type: 'pass' });
  assert.strictEqual(A.crewSize(me), 10, 'laufende Partien behalten ihre Leute');

  // 51: erst Handelshaus oder Taverne
  F = A.newGame({ seed: 63, humans: [0, 1] }); F.warehouse = { wood: 9, stone: 9 };
  const seat = () => A.cityOptions(F, 0, 2).find((o) => o.id === 'public:rat');
  assert(!seat().ok && seat().off && seat().missing.join() === 'Handelshaus oder Taverne' && !city(F, 'public:rat'));
  F.built.taverne = 1;
  assert(seat().ok && city(F, 'public:rat') && F.built.rat);

  // 47: nur im Finale, ab 30 Punkten Rückstand, nur der Führende, in einem Einsatz
  const raid = (round = 10, lead = 40) => {
    const G = A.newGame({ seed: 64, humans: [0, 1, 2], heroes: ['kaelen', 'gideon', 'rox'] });
    G.islands = []; G.beasts = []; G.round = round; G.finale = 5; G.players[1].fame = lead; G.players[2].fame = lead - 5;
    Object.assign(G.players[0], { q: -4, r: 0, level: 1 }); Object.assign(G.players[1], { q: -1, r: -1, level: 1 }); Object.assign(G.players[2], { q: -4, r: 2, level: 1 });
    return G;
  };
  const w = (G) => A.workersFor(G, 0, 'ether').at(-1);
  let G = raid();
  const [t, ...more] = A.raids(G, 0, w(G));
  assert(t && !more.length && t.index === 1 && A.dist(t.land, G.players[1]) === 1);
  assert.strictEqual(A.raids(raid(6), 0, w(G)).length, 0, 'nicht vor Runde 7');
  assert.strictEqual(A.raids(raid(10, 29), 0, w(G)).length, 0, 'erst ab 30 Punkten');
  G.finale = 11; assert.strictEqual(A.raids(G, 0, w(G)).length, 0, 'nur im Finale'); G.finale = 5;
  assert.strictEqual(A.raids(G, 1, 0).length, 0, 'nicht für den Führenden');
  const shown = A.odds(G, 0, t, 3);
  Object.assign(G.players[0], t.land);
  assert.strictEqual(A.odds(G, 0, { type: 'ship', q: t.q, r: t.r, index: 1 }, 3).chance, shown.chance, 'Vorschau rechnet mit der Zielebene');
  G = raid();
  const i = w(G), at = A.raids(G, 0, i)[0].land;
  assert(A.act(G, { type: 'fight', worker: i, q: G.players[1].q, r: G.players[1].r }));
  assert(G.players[0].workers[i].used && G.done.ether && G.clash.by === 0 && G.clash.foe.ship === 1);
  assert.deepStrictEqual(G.clash.at, { q: at.q, r: at.r, level: at.level });
  assert(!A.act(G, { type: 'fight', worker: 0, q: G.players[2].q, r: G.players[2].r }), 'ein Äther-Einsatz je Zug');
  console.log('Nr. 46, 47, 50, 51 ok');
}
