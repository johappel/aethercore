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
  const heroes = [ids[seed % 3], ids[(seed + 1) % 3]];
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
  assert(o.detail.includes(`+${A.CONTEST} Punkte`), 'Vorschau ' + o.detail);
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
  assert.deepStrictEqual(A.trackSwing(F, 0, 'wirtschaft'), { own: 3, rival: -3 });
  me.tracks.wirtschaft = 2; me.houses = 1;
  const gold = [me.gold, other.gold], round = F.round;
  while (F.round === round && !F.over) assert(A.act(F, { type: 'pass' }));
  assert.strictEqual((me.gold - gold[0]) - (other.gold - gold[1]), 1, 'Wirtschaft ab Stufe 2 mit Wohnhaus bringt Gold');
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
// Schlundwyrm: trifft die Stadt, danach ist ein anderes Ziel dran
{
  const F = A.newGame({ seed: 10 });
  F.islands = [];
  F.round = 7;
  F.beasts = [{ id: 999, q: -5, r: 0, level: 1, boss: true, name: 'Schlundwyrm', power: 9, hp: 3, fuse: 1, aim: 0 }];
  F.players[0].houses = 2;
  while (F.round === 7) A.act(F, { type: 'pass' });
  assert.strictEqual(F.players[0].broken.haus, 2, 'Wyrm trifft das Viertel');
  assert.strictEqual(F.beasts.find((b) => b.boss).aim, 1);
}
assert.strictEqual(A.newGame({ seed: 1 }).beasts.length, 0, 'erste Runde friedlich');
// Anführer: im Hafen Äther oder Stadt, draußen nur Äther
{
  const F = A.newGame({ seed: 3 });
  assert(A.workersFor(F, 0, 'ether').includes(0) && A.workersFor(F, 0, 'city').includes(0), 'Anführer im Hafen');
  Object.assign(F.players[0], { q: -4, r: 0 });
  assert(A.workersFor(F, 0, 'ether').includes(0) && !A.workersFor(F, 0, 'city').includes(0), 'Anführer draußen');
}
// Forschung 3 mit heilem Labor: ein zweiter Einsatz für den Anführer, Äther oder Stadt
{
  const F = A.newGame({ seed: 3 }), me = F.players[0], hero = me.workers[0];
  const free = (zone) => { F.current = 0; F.done = {}; return A.workersFor(F, 0, zone).includes(0); };
  Object.assign(hero, { used: true, did: 'Stadt' });
  me.tracks.forschung = 3;
  assert(!free('ether'), 'ohne Labor kein zweiter Einsatz');
  me.labs = 1;
  assert(free('ether') && free('city'), 'zweiter Einsatz im Äther oder in der Stadt');
  me.broken.labor = 1;
  assert(!free('ether'), 'beschädigtes Labor');
  me.broken.labor = 0;
  const t = A.reachable(F, 0, 0)[0];
  F.current = 0; F.done = {};
  assert(A.act(F, { type: 'fly', worker: 0, q: t.q, r: t.r, level: t.level }));
  assert(!free('ether'), 'nur einmal je Wind');
}
// Stadtgeschütz braucht eine heile Werkstatt, Wirtschaftsgold ein heiles Wohnhaus
{
  const F = A.newGame({ seed: 3 }), me = F.players[0];
  F.built.rat = 1;
  me.tracks.militaer = 2;
  assert.strictEqual(A.gunLeft(F, me), 0, 'ohne Werkstatt kein Geschütz');
  me.works = 1;
  assert.strictEqual(A.gunLeft(F, me), 2);
  me.broken.werk = 1;
  assert.strictEqual(A.gunLeft(F, me), 0, 'beschädigte Werkstatt');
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
  assert(city('hire:1') && me.sailors.length === 3, 'anheuern');
  assert.strictEqual(F.tavern.length, 3);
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
  F.built.taverne = 1; me.gold = 40; me.houses = 2;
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
  assert.deepStrictEqual([can(me.workers.length - 2), can(me.workers.length - 1)], [false, true], 'Enterspezialist +2');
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
  assert(F.tavern.every((s) => s.v === 2), 'Tavernen-Matrosen haben Wert 2');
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
