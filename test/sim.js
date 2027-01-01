// KI gegen KI und einzelne Regeln. Aufruf: node test/sim.js [partien | regeln | kampf], ohne Angabe alles nacheinander
const assert = require('assert');
const A = require('../engine.js');
const AI = require('../ai.js');
const C = require('../companion.js');

const part = process.argv[2], on = (name) => !part || part === name;
const ids = Object.keys(A.HEROES);
// Die erste Runde ist friedlich: Tests, die eine Bestie brauchen, setzen sie selbst
const addBeast = (G) => { const b = { id: 998, q: -5, r: 0, level: 1, boss: false, kind: 'rochen', name: 'Sturmrochen', power: 4, hp: 1, fuse: 2 }; G.beasts.push(b); return b; };
/* Entwicklungsphase überspringen, wo es nicht um sie geht */
const ready = (F) => { F.players.forEach((P) => { P.planned = true; }); return F; };
const game = (opts) => ready(A.newGame(opts));
const turn = (F, pi = 0) => { const P = F.players[pi]; P.workers.forEach((w) => { w.used = false; }); P.passed = false; P.planned = true; F.current = pi; F.done = {}; return P; };
/* Eine Stadtaktion mit dem letzten Stadtarbeiter */
const cityAct = (F, id, pi = 0) => { turn(F, pi); return A.act(F, { type: 'city', worker: A.workersFor(F, pi, 'city').pop(), id }); };
const passRound = (F) => { const r = F.round; while (F.round === r && !F.over) A.act(F, { type: 'pass' }); ready(F); };
const opt = (F, id, pi = 0) => A.cityOptions(F, pi, 2, 'clerk').find((o) => o.id === id);
const stats = { errands: 0, finds: 0, requests: 0, raids: 0, wyrm: 0, lured: 0, games: 0, rounds: 0, monument: 0, boss: 0, wins: {}, score: 0, actions: {} };

if (on('partien')) for (let seed = 1; seed <= 300; seed++) {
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
    for (const P of G.players) assert(P.plans.length === new Set(P.plans).size && Object.values(P.tracks).reduce((a, b) => a + b, 0) === P.plans.length, `Blaupausen, Seed ${seed}`);
    assert(G.beasts.filter((b) => b.nest).length <= 1 && !G.broken.rat, `Hort, Seed ${seed}`);
  }
  assert(G.round <= A.MAX_ROUND && (G.lost || G.round === A.lastRound(G)), `Ende in Runde ${G.round}, Seed ${seed}`);
  const s = G.players.map((_, i) => A.score(G, i).total);
  for (const P of G.players) stats.errands += Object.values(P.quests?.step || {}).reduce((a, b) => a + b, 0);
  stats.games++; stats.rounds += G.round; stats.score += s[0] + s[1];
  if (G.built.rat) stats.monument++;
  if (G.round >= 7 && !G.beasts.some((b) => b.boss)) stats.boss++;
  if (s[0] !== s[1]) { const w = heroes[s[0] > s[1] ? 0 : 1]; stats.wins[w] = (stats.wins[w] || 0) + 1; }
}
const St = require('../story.js');
if (on('regeln')) {
// Stadtaufgaben: jede ist annehmbar, erfüllbar und genau einmal abrechenbar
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
// Verbrauchte Arbeiter merken sich ihre Tat, bis die nächste Runde beginnt
{
  const F = game({ seed: 5 });
  const t = A.reachable(F, 0, 1)[0];
  assert(A.act(F, { type: 'fly', worker: 1, q: t.q, r: t.r, level: t.level }));
  assert.strictEqual(F.players[0].workers[1].did, 'geflogen');
}
// Inselhinweis nennt den Grund
{
  const F = game({ seed: 6 }), me = F.players[0], isl = F.islands[0];
  Object.assign(me, { q: -4, r: 0 });
  Object.assign(isl, { q: -3, r: 0, barren: true, resist: 4 });
  assert(C.islandHelp(F, isl, 1).includes('braucht Wert 4, du hast 2'), C.islandHelp(F, isl, 1));
  isl.resist = 2;
  assert(C.islandHelp(F, isl, 1).includes('Entern: möglich'));
  me.workers.forEach((w) => { w.used = true; });
  assert(C.islandHelp(F, isl, null).includes('kein Äther-Arbeiter'));
}
assert.strictEqual(game({ seed: 1 }).beasts.length, 0, 'erste Runde friedlich');
// Anführer: im Hafen Äther oder Stadt, draußen nur Äther
{
  const F = game({ seed: 3 });
  assert(A.workersFor(F, 0, 'ether').includes(0) && A.workersFor(F, 0, 'city').includes(0), 'Anführer im Hafen');
  Object.assign(F.players[0], { q: -4, r: 0 });
  assert(A.workersFor(F, 0, 'ether').includes(0) && !A.workersFor(F, 0, 'city').includes(0), 'Anführer draußen');
}
// Inselfunde: statt Ernte mitnehmen, wirken lassen, verbrauchen
{
  const F = game({ seed: 12 }), me = F.players[0];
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
  const b = addBeast(F);
  Object.assign(b, { boss: true, power: 9 });
  const t = { type: 'beast', q: b.q, r: b.r }, plain = A.odds(F, 0, t, 3).base;
  me.finds = ['stachel'];
  assert.strictEqual(A.odds(F, 0, t, 3).base, plain + A.SPIKE);
}
// Gebäudeaufträge: nur an stehenden Gebäuden, einmal je Aushang, nächste Runde ein neuer
{
  const F = game({ seed: 13 }), me = F.players[0];
  const option = () => A.cityOptions(F, 0, 2).find((o) => o.id === 'request:handel');
  assert(!option(), 'ohne Gebäude kein Auftrag');
  F.warehouse = { wood: 9, stone: 9 };
  assert(A.act(F, { type: 'city', worker: A.workersFor(F, 0, 'city').pop(), id: 'public:handel' }));
  const r = A.REQUESTS.handel[F.requests.handel];
  Object.assign(me, { stock: { wood: 5, stone: 5 }, gold: 9, fame: 0 });
  assert(option().ok);
  F.current = 0; F.done = {}; me.passed = false; me.workers.forEach((w) => { w.used = false; });
  assert(A.act(F, { type: 'city', worker: A.workersFor(F, 0, 'city').pop(), id: 'request:handel' }));
  assert.deepStrictEqual([me.fame, F.flags[0], me.stock.wood], [r.fame, 1, 5 - (r.cost.wood || 0)], 'Ruf und Fähnchen');
  assert(!option(), 'erledigt');
  const round = F.round;
  while (F.round === round) A.act(F, { type: 'pass' });
  assert(option(), 'neuer Aushang');
}
// Geschichten: jede hat Auftakt und drei Enden; Fortsetzung und Versprechen wirken
{
  const T = require('../tales.js');
  for (const e of A.EVENTS) assert(['intro', 'safe', 'win', 'lose'].every((k) => T[e.name]?.[k]), 'Geschichte fehlt: ' + e.name);
  const F = game({ seed: 14 }), me = F.players[0];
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
}
if (on('kampf')) for (const hero of ids) {
  let wins = 0, chance = 0;
  const N = 10000;
  for (let seed = 1; seed <= N; seed++) {
    const F = game({ seed, heroes: [hero, ids.find((h) => h !== hero)] });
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
if (on('partien')) {
  console.log({ ...stats, rounds: stats.rounds / stats.games, score: stats.score / stats.games / 2 });
  assert(stats.errands > 0, 'die KI erledigt in ganzen Partien Aufträge');
  console.log('KI-Aufträge je Spieler und Partie:', (stats.errands / stats.games / 2).toFixed(1));
}
if (on('regeln')) {

/* Absturzmeldung: nur beim echten Absturz, nicht bei Schaden im Hafen */
{
  const nest = A.EVENTS.findIndex((e) => e.name === 'Verlassenes Schmugglerversteck');
  const open = (damage, pos, seed) => {
    const F = game({ seed }), P = F.players[0];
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
    const F = game({ seed: 3 }), P = F.players[0];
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
    const F = game({ seed }), P = F.players[0];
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
      if (F.current === 0 && A.mustPlan(P)) P.planned = true;
      if (!A.act(F, AI.choose(F))) A.act(F, { type: 'pass' });
    }
  }
  assert(done, 'kein Abfangen gefunden');
  console.log('Rettung ok');
}

/* Würfelschwelle; Kampf gegen Monster mit Fähigkeit, gegen Schiffe nur der Grundwert */
{
  assert.deepStrictEqual([A.riskNeed(3), A.riskNeed(4), A.riskNeed(2, 'glueck', 2), A.riskNeed(5, 'glueck', 2)], [4, 3, 2, 2]);
  const w = { ether: 5, fight: 3, hunt: 5, skill: 'kampf', plus: 2 };
  assert.deepStrictEqual([A.fightValue(w), A.fightValue(w, true), A.guardValue(w)], [7, 3, 3]);
}

/* Ein Zug: je ein Einsatz in Äther und Stadt; Tagwerk einmal je Art und Runde */
{
  const F = game({ seed: 16 }), me = F.players[0];
  assert(!A.act(F, { type: 'end' }), 'ohne Einsatz kein Zugende');
  const clerk = me.workers.findIndex((w) => w.kind === 'clerk');
  assert(!A.act(F, { type: 'city', worker: 0, id: 'work:gold' }), 'Anführer macht kein Tagwerk');
  assert(A.act(F, { type: 'city', worker: clerk, id: 'work:wood' }));
  assert.deepStrictEqual([me.stock.wood, F.current, F.done.city], [3, 0, true], 'der ganze Grundwert');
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
  const F = game({ seed: 16 }), me = F.players[0];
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
  const F = game({ seed: 17 }), [me, rival] = F.players;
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
  const G2 = game({ seed: 18 }), poor = G2.players[1];
  Object.assign(poor, { q: 2, r: 0, stock: { wood: 0, stone: 7 } });
  AI.errands(G2, 1);
  assert.deepStrictEqual([poor.stock.stone, poor.fame], [7, 0], 'ohne Überschuss kein Material');
  console.log('KI-Aufträge ok');
}

/* Rang im Luftkampf und Niederlage gegen eine Bestie */
{
  const duel = (mine, theirs) => A.stakes({ players: [{ fame: mine }, { fame: theirs }] }, 0, 1);
  assert.deepStrictEqual([duel(5, 6).win, duel(5, 6).lose], [{ me: 1, foe: 0 }, { me: 0, foe: 1 }], 'ebenbürtig');
  assert.deepStrictEqual([duel(2, 8).win, duel(2, 8).lose], [{ me: 3, foe: -2 }, { me: 0, foe: 1 }], 'von unten');
  assert.deepStrictEqual([duel(8, 2).win, duel(8, 2).lose], [{ me: -2, foe: 0 }, { me: -4, foe: 3 }], 'Ächtung');
  let lost = 0;
  for (let seed = 1; seed <= 200 && !lost; seed++) {
    const F = game({ seed }), me = F.players[0];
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

/* ---------- Drittes Konzept ---------- */
const nextRound = passRound;
/* Entwickeln: zuerst, einmal je Runde, jede nur einmal; das Siegel bringt eine zusätzliche */
{
  const F = A.newGame({ seed: 51, heroes: ['gideon', 'rox'], humans: [0, 1] }), me = F.players[0], clerk = me.workers.findIndex((w) => w.kind === 'clerk');
  assert.strictEqual(Object.keys(A.PLANS).length, 18);
  for (const area of Object.keys(A.AREAS)) assert.strictEqual(Object.values(A.PLANS).filter((p) => p.area === area).length, 6);
  assert(!A.act(F, { type: 'city', worker: clerk, id: 'work:wood' }), 'erst entwickeln');
  assert(opt(F, 'cannon').off && !A.act(F, { type: 'plan', id: 'quatsch' }));
  assert(A.act(F, { type: 'plan', id: 'kanone' }) && me.tracks.militaer === 1 && F.current === 0);
  assert(!A.act(F, { type: 'plan', id: 'turm' }), 'eine je Runde');
  assert(A.act(F, { type: 'city', worker: clerk, id: 'cannon' }) && me.cannons === 1 && me.gold === 1, 'sofort nutzbar');
  me.finds = ['siegel'];
  assert(!A.act(F, { type: 'plan', id: 'kanone' }), 'jede nur einmal');
  assert(A.act(F, { type: 'plan', id: 'turm' }) && !me.finds.length && me.tracks.militaer === 2);
  const B = A.newGame({ seed: 51, heroes: ['brida', 'rox'], plans: ['labor'] });
  assert.deepStrictEqual([B.players[0].plans, B.players[0].planned, B.players[1].plans], [['labor'], false, []]);
  assert.deepStrictEqual(A.buildCost(B.players[0], 'haus', 2), { wood: 1, stone: 1, lore: 0 }, 'Brida baut günstiger');
}
/* Leute: jedes Haus eine Person, abwechselnd; höchstens 8; verbessern; verdoppeln; noch eine Aktion */
{
  let F = game({ seed: 52, humans: [0, 1] }), me = F.players[0];
  const seen = [];
  for (let n = 0; n < 5; n++) { me.plots = 1; me.stock = { wood: 9, stone: 9 }; assert(cityAct(F, 'build:haus')); seen.push([me.clerks.length, me.sailors.length, 18 - me.stock.wood - me.stock.stone]); }
  assert.deepStrictEqual(seen, [[2, 2, 3], [2, 3, 3], [3, 3, 5], [3, 4, 5], [3, 4, 7]], 'das fünfte bringt niemanden mehr: 8 Leute');
  assert(A.crewFull(me) && me.sailors[2].v === 2 && me.workers.some((w) => w.name === me.sailors[2].name));
  me.plans = ['raufbold', 'bankier', 'handwerker', 'gelehrter', 'zwei', 'extra']; me.gold = 50;
  assert(!cityAct(F, 'train:glueck:0') && cityAct(F, 'train:kampf:0') && !opt(F, 'train:kampf:0') && !opt(F, 'train:entern:0'), 'nur eine Fähigkeit');
  assert.deepStrictEqual([me.gold, A.fightValue(me.workers.find((w) => w.name === 'Piet'))], [46, 4]);
  me.q = -4; me.r = 0;
  assert(!cityAct(F, 'train:kampf:1'), 'Matrosen nur im Hafen');
  for (const id of ['bankier', 'handwerker', 'gelehrter']) assert(cityAct(F, 'train:' + id) && !cityAct(F, 'train:' + id), id);
  assert(A.act(F, { type: 'free', id: 'craft' }) && me.craft === 'stone');
  const was = [me.gold, me.lore, me.stock.stone];
  F.islands = []; nextRound(F);
  assert.deepStrictEqual([me.gold - was[0], me.lore - was[1], me.stock.stone - was[2]], [1, 1, 1], 'Einkommen');
  turn(F);
  assert(A.act(F, { type: 'free', id: 'boost' }) && !A.act(F, { type: 'free', id: 'boost' }));
  const big = me.workers.findIndex((w) => w.clerk === 0);
  assert.strictEqual(me.workers[big].city, 4);
  assert(A.act(F, { type: 'city', worker: big, id: 'work:wood' }) && me.workers[big].used);
  assert(A.act(F, { type: 'free', id: 'again' }) && !me.workers[big].used && !A.workersFor(F, 0, 'city').length, 'erst im nächsten Zug');
  assert(!A.act(F, { type: 'free', id: 'again' }));
  F = game({ seed: 52 }); me = F.players[0]; me.plans = []; me.finds = ['gilde']; me.gold = 0;
  assert(A.act(F, { type: 'gift', id: 'cannon' }) && me.cannons === 1 && !me.finds.length && !me.workers.some((w) => w.used), 'Geschenk der Gilde');
}
/* Türme: +1 im Äther und gegen Monster, nicht gegen Schiffe; fangen Treffer ab, gegen den Wyrm bis zum Nachladen leer */
{
  const wyrm = () => ({ id: 999, q: -5, r: 0, level: 1, boss: true, name: 'Schlundwyrm', power: 10, hp: 3, fuse: 1 });
  const F = game({ seed: 53, humans: [0, 1] }), [me, foe] = F.players;
  F.islands = []; F.round = 7; F.beasts = [wyrm()];
  me.towers = 1; me.labs = 1; me.houses = 3; foe.works = 1; me.fame = foe.fame = 10; me.stock = { wood: 1, stone: 2 }; me.gold = 2; me.lore = 4;
  nextRound(F);
  assert.deepStrictEqual([me.broken, A.gunLeft(F, me), A.shieldLeft(me), foe.broken.werk, foe.fame], [{ haus: 0, turm: 0, labor: 0, werk: 0 }, 0, 1, 1, 8], 'erst der Turm');
  const w = me.workers.find((x) => x.name === 'Ysa');
  assert.deepStrictEqual([w.ether, A.fightValue(w), A.fightValue(w, true)], [4, 4, 3]);
  nextRound(F);
  assert.deepStrictEqual([me.broken.haus, A.shieldLeft(me), foe.works, foe.ruined.werk], [0, 0, 0, 1], 'dann der Schild');
  me.plans = ['heil']; me.ward = true;
  nextRound(F);
  assert.deepStrictEqual([me.broken.haus, me.lore], [0, 2], 'Gebäude heil halten');
  turn(F);
  assert(A.act(F, { type: 'free', id: 'reload:gun:gold' }) && !A.act(F, { type: 'free', id: 'reload:gun:goods' }) && me.gold === 0);
  assert(A.act(F, { type: 'free', id: 'reload:shield:lore' }) && me.lore === 0 && A.shieldLeft(me) === 1);
  me.spent.gun = 1; assert(A.act(F, { type: 'free', id: 'reload:gun:goods' }) && me.stock.wood + me.stock.stone === 0);
  me.spent = { gun: 1, shield: 1 }; me.labs = 0;
  nextRound(F);
  assert.deepStrictEqual([me.broken.haus, me.fame], [1, 8]);
  assert.strictEqual(me.workers.find((x) => x.kind === 'clerk').city, 1, 'ein Angestellter zählt nur noch 1');
  me.broken = { haus: 2, turm: 1, labor: 0, werk: 0 }; me.stock = { wood: 2, stone: 2 }; me.fame = 4;
  assert(cityAct(F, 'repair:own'));
  assert.deepStrictEqual([me.broken.haus, me.broken.turm, me.fame, me.stock.wood + me.stock.stone], [0, 0, 10, 1], 'alles auf einmal');
  const E = game({ seed: 53 }); E.islands = []; E.round = 7; E.beasts = [wyrm()]; E.built = { handel: 1, rat: 1 };
  nextRound(E);
  assert(E.over && E.lost && E.built.rat, 'zwei leere Viertel, das letzte Zentrum zerstört');
}
/* Vierter Balken: nur mit heilem Zentrum; Steuermann und Frachtraum bleiben */
{
  const F = game({ seed: 54, humans: [0, 1] }), me = F.players[0];
  F.warehouse = { wood: 30, stone: 30 };
  me.tracks = { militaer: 4, forschung: 4, wirtschaft: 4 };
  const mate = () => A.freeOptions(F, 0).some((o) => o.id === 'mate:0');
  assert(!mate() && A.hull(me) === 6 && !A.eventGuard(F, me));
  assert(!cityAct(F, 'public:rat') && opt(F, 'public:rat').missing.length === 3, 'erst die drei Zentren');
  for (const id of A.CENTERS) assert(cityAct(F, 'public:' + id), id);
  assert.strictEqual(A.hull(me), 10, 'Frachtraum');
  assert(mate() && A.eventGuard(F, me));
  const old = me.workers.find((w) => w.name === 'Piet'); old.used = true;
  assert(A.act(F, { type: 'free', id: 'mate:0' }) && !mate());
  const sorn = me.workers.find((w) => w.skill === 'maat');
  assert.deepStrictEqual([sorn.ether, A.fightValue(sorn), A.fightValue(sorn, true), sorn.used, me.sailors.length], [4, 6, 4, true, 2]);
  F.broken = { handel: true, taverne: true };
  assert(A.hull(me) === 10 && !A.eventGuard(F, me));
  F.broken = {};
  const nest = A.EVENTS.findIndex((e) => e.name === 'Verlassenes Schmugglerversteck');
  const gamble = (n = 7) => { F.pending = { player: 0, islandId: 0, find: null, base: 0, type: 'wood', need: n, events: [nest] }; return A.resolve(F, 0, true); };
  assert(gamble().includes('Ereignisschutz') && me.damage === 0);
  gamble(); assert.strictEqual(me.damage, 1, 'nur einmal je Runde');
  me.plans = ['neuwurf', 'doppel']; me.lore = 2; gamble();
  assert(F.pending.roll && me.damage === 1, 'erst fragen');
  A.resolve(F, 0, 'reroll'); assert(!F.pending && me.lore === 0);
  gamble(); assert(!F.pending, 'ohne Wissen keine Frage');
  gamble(1); me.lore = 2; const gain = { ...me.echo.gain }, was = { ...me };
  assert(A.act(F, { type: 'free', id: 'double' }));
  for (const k of ['gold', 'fame']) assert.strictEqual(me[k] - was[k], gain[k] || 0);
  assert(!A.act(F, { type: 'free', id: 'double' }));
  assert(cityAct(F, 'public:rat') && F.finale === 2, 'der Regierungssitz leitet das Ende ein');
  F.players.forEach((P) => { P.passed = false; });
  while (!F.over) nextRound(F);
  assert.strictEqual(F.round, 4);
  /* Endwertung */
  const E = game({ seed: 55 }), P = E.players[0];
  P.tracks = { militaer: 6, forschung: 5, wirtschaft: 3 }; P.deeds.kills = 2; P.deeds.harvest = 8; P.houses = 2; P.works = 1; P.broken.haus = 1; P.fame = 5; E.flags = [2, 0];
  assert.strictEqual(A.score(E, 0).total, 5 + 2 + 6, 'ohne Zentren');
  E.built = { denkmal: 1, taverne: 1, handel: 1 };
  assert.deepStrictEqual(A.score(E, 0).parts, { Ruf: 5, Wohnhäuser: 2, Militär: 6, Forschung: 4, Wirtschaft: 2, Fähnchen: 6 });
  E.broken.denkmal = true; assert.strictEqual(A.score(E, 0).parts.Militär, 0);
}
/* Handel */
{
  const F = game({ seed: 56, humans: [0, 1] }), me = F.players[0];
  me.stock = { wood: 4, stone: 4 }; me.gold = 9; me.lore = 1;
  assert(opt(F, 'lore:gold').off && opt(F, 'market:lore').off && opt(F, 'harpoon').off);
  me.plans = ['wissen', 'gold', 'entern'];
  assert(cityAct(F, 'lore:gold') && !cityAct(F, 'lore:goods') && cityAct(F, 'market:goods') && cityAct(F, 'market:lore') && cityAct(F, 'harpoon'));
  assert.deepStrictEqual([me.gold, me.lore, me.stock.wood + me.stock.stone, me.harpoons], [9 - 3 + 2 + 2 - 4, 1, 6, 2]);
  Object.assign(me, { q: -4, r: 0, cargo: { wood: 2, stone: 1 }, towed: [999] });
  assert(A.act(F, { type: 'pickup', wood: 2, towed: 1 }) && !A.act(F, { type: 'pickup', stone: 1 }), 'abholen ohne Gebäude, einmal je Runde');
}
/* Monster: erst das Schiff, eine Runde später die Stadt, dann von vorn */
{
  const beast = (kind, extra) => ({ id: 997, q: -5, r: 0, level: 1, boss: false, kind, ...A.BEASTS[kind], power: A.BEASTS[kind].power || 4, hp: A.BEASTS[kind].hp || 1, ...extra });
  const start = (kind, extra) => { const F = game({ seed: 57, humans: [0, 1] }); F.islands = []; F.beasts = [beast(kind, extra)]; Object.assign(F.players[0], { q: -4, r: 0 }); return F; };
  let F = start('qualle'), me = F.players[0], b = F.beasts[0];
  nextRound(F); assert.deepStrictEqual([b.fuse, me.damage], [1, 0]);
  nextRound(F); assert.deepStrictEqual([me.damage, me.stuck, b.city, A.dist(b, { q: 0, r: 0 })], [1, true, true, 3], 'Schiff, dann an den Stadtrand');
  F.built = { handel: 1 }; F.players[1].towers = 1;
  nextRound(F); assert.deepStrictEqual([F.broken, F.flags, b.city, b.fuse], [{}, [0, 1], undefined, 2], 'der Turm fängt ab');
  Object.assign(b, { city: true, fuse: 1 }); F.players[1].towers = 0; F.beasts.length = 1;
  nextRound(F); assert.deepStrictEqual(F.broken, { handel: true });
  Object.assign(b, { city: true, fuse: 1 }); F.beasts.length = 1; me.houses = 1;
  nextRound(F); assert.strictEqual(me.broken.haus, 1, 'ohne heiles Zentrum ein Viertel');
  F = start('harpyie', { fuse: 1 }); const gold = F.players[0].gold; nextRound(F);
  assert.deepStrictEqual([F.players[0].damage, F.players[0].gold], [0, gold - 1]);
  F = start('wal', { fuse: 1 }); nextRound(F); assert.strictEqual(F.beasts.length, 0, 'Schatzwal taucht ab');
  /* Hort: in jeder Runde eines, zuletzt die Mutter */
  let waken = 0, second = 0;
  for (let seed = 1; seed < 900 && (!waken || !second); seed++) {
    const H = game({ seed, humans: [0, 1] }), P = H.players[0];
    H.round = 2; H.islands = [{ id: 900, q: -3, r: 0, level: 1, type: 'wood', resist: 1, barren: false }]; Object.assign(P, { q: -4, r: 0, level: 1 });
    const old = seed % 2; if (old) H.beasts = [beast('hort', { id: 5, q: 5, r: 0, nest: true, brood: ['mutter'] })];
    assert(A.act(H, { type: 'harvest', worker: 0, q: -3, r: 0 }));
    if (H.pending) continue;
    assert.deepStrictEqual([P.damage, P.cargo.wood, P.deeds.harvest, H.beasts.filter((x) => x.nest).length], [old ? 1 : 2, 3, 1, 1]);
    if (old) { second++; continue; }
    waken++;
    const nest = H.beasts[0], n = nest.brood.length;
    assert(n >= 1 && n <= 3 && nest.brood.at(-1) === 'mutter' && !H.islands.length && !A.harvestable(H, 0).length);
    H.islands = []; nextRound(H); assert.strictEqual(nest.brood.length, n, 'eine Runde Zeit');
    for (let k = 0; k < n; k++) { H.islands = []; nextRound(H); }
    assert(!H.beasts.includes(nest) && H.beasts.some((x) => x.kind === 'mutter' && x.hp === 2));
  }
  assert(waken && second, 'beide Horte gesehen');
  /* Beute je Treffer; Gideon trifft mit drei Kanonen doppelt */
  const hunt = (b, hero = 'kaelen') => {
    const G = game({ seed: 58, heroes: [hero, 'rox'], humans: [0, 1] }), P = G.players[0], gains = [];
    G.islands = []; G.beasts = [b]; Object.assign(P, { q: -4, r: 0, level: 1, cannons: 3 });
    while (G.beasts.includes(b)) {
      const was = [P.fame, P.lore, P.gold];
      turn(G); assert(A.act(G, { type: 'fight', worker: 0, q: b.q, r: b.r }));
      gains.push([P.fame - was[0], P.lore - was[1], P.gold - was[2]]);
    }
    assert.strictEqual(P.deeds.kills, 1);
    return gains;
  };
  const boss = () => ({ id: 996, q: -5, r: 0, level: 1, boss: true, name: 'Schlundwyrm', power: 1, hp: 3, fuse: 2 });
  assert.deepStrictEqual(hunt(beast('wal', { power: 1 })), [[0, 0, 2], [0, 0, 3]]);
  assert.deepStrictEqual(hunt(boss()), [[3, 0, 0], [3, 0, 0], [4, 2, 1]]);
  assert.deepStrictEqual(hunt(boss(), 'gideon'), [[6, 0, 0], [4, 2, 1]]);
  assert.deepStrictEqual(hunt(beast('hort', { power: 1, nest: true, brood: ['mutter'] })), [[0, 0, 3]]);
  const mother = hunt(beast('mutter', { power: 1 })); assert(mother[1][0] === 3 && mother[1][1] === 1);
}
/* Bessere Marken; Letzte Fahrt; Startpunkt; Fracht über Bord; Anflug im Finale */
{
  let F = game({ seed: 59 }), me = F.players[0], b = addBeast(F);
  const t = { type: 'beast', q: b.q, r: b.r }, weak = A.odds(F, 0, t, 2).chance;
  me.plans = ['marken']; assert(A.odds(F, 0, t, 2).chance > weak);
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const G = game({ seed }), P = G.players[0];
    G.finale = 1; G.players[1].fame = 8; P.cargo = { wood: 2, stone: 0 }; Object.assign(P, { q: -4, r: 0 });
    assert(A.canRide(G, 0) && A.act(G, { type: 'ride', worker: 0 }));
    seen.add(G.scene.won);
    assert.deepStrictEqual([P.fame, P.cargo.wood], G.scene.won ? [8, 2] : [0, 0]);
    assert(!A.canRide(G, 0));
  }
  assert.strictEqual(seen.size, 2);
  F = game({ seed: 24 });
  assert(!A.place(F, 0, 2, 0) && !A.place(F, 0, -4, 0) && A.place(F, 0, 0, -2) && F.players[0].r === -2);
  F = game({ seed: 26, humans: [0, 1] }); me = F.players[0];
  Object.assign(me, { q: -4, r: 0, level: 1, cargo: { wood: 3, stone: 3 } });
  F.pending = { player: 0, islandId: 0, find: null, base: 0, type: 'wood', need: 7, events: [A.EVENTS.findIndex((e) => e.name === 'Alter Wächter')] };
  A.resolve(F, 0, true);
  assert.deepStrictEqual(A.spillRange(me), [0, 2, 2]);
  assert(A.jettison(F, 0, 2) && me.cargo.wood === 1 && me.cargo.stone === 3);
  F = game({ seed: 27 }); while (!F.over) nextRound(F);
  assert.deepStrictEqual([F.round, F.finale], [12, 10], 'ohne Regierungssitz');
  const G = game({ seed: 64, humans: [0, 1, 2], heroes: ['kaelen', 'gideon', 'rox'] });
  G.islands = []; G.round = 10; G.finale = 5; G.players[1].fame = 40;
  Object.assign(G.players[0], { q: -4, r: 0 }); Object.assign(G.players[1], { q: -1, r: -1 }); Object.assign(G.players[2], { q: -4, r: 2 });
  const w = A.workersFor(G, 0, 'ether').at(-1);
  assert(A.raids(G, 0, w).length === 1 && A.act(G, { type: 'fight', worker: w, q: -1, r: -1 }));
}
console.log('Drittes Konzept ok');
}
