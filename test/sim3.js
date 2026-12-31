// Zu dritt, KI gegen KI: prüft Regeln und misst die Balance. Aufruf: node test/sim3.js [Partien, sonst 960] [Spieler, sonst 3] [erster Startwert, sonst 1]
// Die Partien laufen auf mehrere Threads verteilt, das Ergebnis hängt nur von den Startwerten ab.
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const assert = require('assert');
const os = require('os');
const A = require('../engine.js');
const AI = require('../ai.js');
const C = require('../companion.js');

const ids = Object.keys(A.HEROES);
// alle 24 Besetzungen (Reihenfolge zählt): so spielt jeder Champion gleich oft auf jedem Platz
const CASTS = ids.flatMap((a) => ids.flatMap((b) => ids.filter((c) => a !== b && a !== c && b !== c).map((c) => [a, b, c])));

function playAll({ from, to, seats }) {
  const t = { games: 0, rounds: 0, monument: 0, boss: 0, score: 0, hero: {}, played: {}, seat: Array(seats).fill(0), draws: 0, hitsHome: 0, hitsCity: 0, shield: 0, repairOwn: 0, repairCity: 0, broken: 0, wyrm: 0, spread: 0, orders: 0, ms: 0 };
  for (let seed = from; seed < to; seed++) {
    const heroes = CASTS[seed % CASTS.length].slice(0, seats), G = A.newGame({ seed, heroes });
    let n = 0;
    while (!G.over) {
      assert(n++ < 2500, `Endlosschleife bei Seed ${seed}`);
      if (G.pending) { A.resolve(G, ...AI.chooseEvent(G)); continue; }
      const actor = G.current;
      if (seed % 8 === 0) {                                 // Lagebericht für jeden Platz, ohne den Stand zu verändern
        const before = JSON.stringify(G);
        C.seat(actor);
        const rep = C.report(G);
        assert(rep.goal.length && rep.watch.length && !/undefined|NaN/.test(JSON.stringify(rep)), `Lagebericht, Seed ${seed}`);
        assert.strictEqual(JSON.stringify(G), before, `Zustand verändert, Seed ${seed}`);
      }
      AI.errands(G, actor);
      const a = AI.choose(G);
      assert(A.act(G, a), `Ungültige KI-Aktion bei Seed ${seed}: ${JSON.stringify(a)}`);
      AI.errands(G, actor);
      const taken = new Set();
      for (const o of [...G.islands, ...G.players, ...G.beasts]) {
        const k = o.q + ',' + o.r;
        assert(A.inBoard(o) && !A.isCity(o) && !taken.has(k), `Feld ${k}, Seed ${seed}`);
        taken.add(k);
      }
      for (const P of G.players) for (const v of [P.gold, P.lore, P.stock.wood, P.stock.stone, P.cargo.wood, P.cargo.stone, P.plots]) assert(v >= 0, `Negativer Wert, Seed ${seed}`);
      assert(!G.broken.rat, `Regierungssitz beschädigt, Seed ${seed}`);
    }
    const s = heroes.map((_, i) => A.score(G, i).total), top = Math.max(...s);
    for (const l of G.history) {
      if (l.includes('kracht in ein Wohnviertel')) t.hitsHome++;
      if (l.includes('kracht in die öffentlichen')) t.hitsCity++;
      if (l.includes('Ätherschild')) t.shield++;
      if (l.includes('im eigenen Viertel repariert')) t.repairOwn++;
      if (l.includes('öffentliche Gebäude repariert')) t.repairCity++;
      if (l.includes('Schlundwyrm peitscht')) t.wyrm++;
      if (l.includes(' liefert: ')) t.orders++;
    }
    t.broken += Object.keys(G.broken).length;
    t.games++; t.rounds += G.round; t.score += s.reduce((a, b) => a + b, 0); t.spread += top - Math.min(...s);
    if (G.built.denkmal) t.monument++;
    if (G.round >= 7 && !G.beasts.some((b) => b.boss)) t.boss++;
    const best = s.flatMap((x, i) => (x === top ? [i] : []));
    if (best.length > 1) t.draws++;
    for (const i of best) { t.seat[i] += 1 / best.length; t.hero[heroes[i]] = (t.hero[heroes[i]] || 0) + 1 / best.length; }
    for (const h of heroes) t.played[h] = (t.played[h] || 0) + 1;
  }
  return t;
}
const add = (a, b) => {
  for (const [k, v] of Object.entries(b)) {
    if (typeof v === 'number') a[k] = (a[k] || 0) + v;
    else a[k] = add(a[k] || (Array.isArray(v) ? [] : {}), v);
  }
  return a;
};

function rules() {
  // Einfluss: die Tabelle zu dritt, Stufe 0 bringt nie Punkte
  const pts = (...l) => l.map((_, i) => A.contestIn(l, i));
  for (const [levels, want] of [[[3, 2, 1], [6, 3, 0]], [[2, 2, 1], [4, 4, 0]], [[3, 1, 1], [6, 1, 1]], [[2, 2, 2], [3, 3, 3]],
    [[0, 0, 0], [0, 0, 0]], [[1, 0, 0], [6, 0, 0]], [[1, 1, 0], [4, 4, 0]], [[2, 1, 0], [6, 3, 0]], [[1, 2, 3], [0, 3, 6]]]) assert.deepStrictEqual(pts(...levels), want, levels.join());
  const fresh = (seed) => A.newGame({ seed, heroes: ['kaelen', 'gideon', 'rox'] });

  // Vorschau nennt jeden, der Punkte verliert
  let G = fresh(1);
  G.players[1].tracks.militaer = 1; G.players[2].tracks.militaer = 1;
  assert.deepStrictEqual(A.trackSwing(G, 0, 'militaer'), { own: 3, others: [[1, -1], [2, -1]], gap: 0, ahead: [] });
  assert(A.swingText(G, A.trackSwing(G, 0, 'militaer')).includes('für Rox'));
  G.players[1].tracks.militaer = 3; G.players[2].tracks.militaer = 3;
  assert(A.swingText(G, A.trackSwing(G, 0, 'militaer')).endsWith('danach fehlen noch 2 Stufen zum Gleichstand mit Gideon und Rox'), 'zwei gleichauf davor');

  // Getroffen wird, was man sieht: jede Turmseite trifft, was dort steht
  const { sides, pubs, homes, ports } = A.tableOf(G);
  homes.forEach((slot, i) => assert.strictEqual(sides[slot], i));
  Object.values(pubs).forEach((slot) => assert.strictEqual(sides[slot], null));
  ports.forEach((p, i) => { const d = A.DIRS[homes[i]]; assert.deepStrictEqual([p[0] / 2, p[1] / 2].map((x) => x + 0), d, 'Start vor dem eigenen Viertel'); });
  for (let slot = 0; slot < 6; slot++) {
    G = fresh(2); G.beasts = []; G.round = 5; G.built = { handel: 1, taverne: 1, rat: 1, denkmal: 1 };
    G.players.forEach((P) => { P.houses = 1; P.plots = 0; P.q = 5; P.r = -5; });
    const d = A.DIRS[slot];
    G.islands = [{ id: 900, q: d[0] * 2, r: d[1] * 2, level: 1, barren: true, type: 'wood', resist: 1 }];
    G.players.forEach((P, i) => { const e = A.DIRS[(slot + 2 + i) % 6]; P.q = e[0] * 4; P.r = e[1] * 4; });
    G.wind = { name: 'Test', moves: [1, 1, 1], dir: (slot + 3) % 6 };
    const F = A.forecast(G);
    assert.deepStrictEqual(F.players.map((P) => P.broken.haus), [0, 1, 2].map((i) => +(sides[slot] === i)), 'Seite ' + slot);
    assert.strictEqual(Object.keys(F.broken).length, sides[slot] === null ? 1 : 0, 'Seite ' + slot);
    assert(!F.broken.rat);
  }

  // Der Wyrm trifft jede Runde alle drei Viertel
  G = fresh(3); G.islands = [];
  G.players.forEach((P) => { P.houses = 2; });
  G.beasts = [{ id: 999, q: -5, r: 0, level: 1, boss: true, name: 'Schlundwyrm', power: 99, hp: 3, fuse: 1 }];
  const round = G.round;
  while (G.round === round) A.act(G, { type: 'pass' });
  assert.deepStrictEqual(G.players.map((P) => P.broken.haus), [1, 1, 1]);

  // Startspieler und Zug wechseln reihum
  G = fresh(4);
  const starts = [];
  while (!G.over) { const r = G.round; starts.push(G.start); while (G.round === r && !G.over) A.act(G, { type: 'pass' }); }
  assert.deepStrictEqual(starts, [0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2]);

  // Letzte Fahrt: es zählt der Rückstand auf den Führenden
  G = fresh(5); G.finale = 1; G.players[2].fame = 8;
  assert(A.canRide(G, 0) && A.canRide(G, 1) && !A.canRide(G, 2));

  // Drei Bauherren: jeder kassiert seine Fähnchen, höchstens drei Anteile
  G = fresh(6); G.warehouse = { wood: 30, stone: 30 }; G.flags = [0, 2, 5];
  const w = A.workersFor(G, 0, 'city')[0], was = G.players.map((P) => P.fame);
  assert(A.act(G, { type: 'city', worker: w, id: 'public:handel' }));
  const f = A.PUBLIC.handel.fame;
  assert.deepStrictEqual([G.warehouse.wood, G.warehouse.stone], [30 - A.publicCost(G, 'handel').wood, 30 - A.publicCost(G, 'handel').stone]);
  assert.deepStrictEqual(G.players.map((P, i) => P.fame - was[i]), [f, 2 * f, 3 * f]);
  assert.deepStrictEqual(G.flags, [0, 0, 0]);
  console.log('Regeln zu dritt ok');
}

if (!isMainThread) parentPort.postMessage(playAll(workerData));
else {
  rules();
  const total = +process.argv[2] || 960, seats = +process.argv[3] || 3, parts = Math.max(1, Math.min(6, Math.floor(os.cpus().length / 2)));
  const first = +process.argv[4] || 1, cut = (k) => first + Math.round(total * k / parts);
  Promise.all(Array.from({ length: parts }, (_, k) => new Promise((done, fail) => {
    new Worker(__filename, { workerData: { from: cut(k), to: cut(k + 1), seats } }).on('message', done).on('error', fail);
  }))).then((all) => {
    const t = all.reduce(add, {}), pct = (x) => (100 * x).toFixed(1) + ' %', per = (x) => (x / t.games).toFixed(2);
    console.log(`${t.games} Partien, ${seats} Spieler`);
    console.log('Punkte je Spieler', (t.score / t.games / seats).toFixed(1), '· Abstand Erster/Letzter', per(t.spread), '· Runden', per(t.rounds));
    console.log('Denkmal', pct(t.monument / t.games), '· Wyrm besiegt', pct(t.boss / t.games), '· geteilter Sieg', pct(t.draws / t.games));
    console.log('Siege je Champion', Object.entries(t.hero).map(([h, n]) => `${h} ${pct(n / t.played[h])}`).join(', '));
    console.log('Siege je Platz', t.seat.map((n) => pct(n / t.games)).join(', '));
    console.log('Je Partie: Einschläge Viertel', per(t.hitsHome), 'Stadt', per(t.hitsCity), '· Wyrmangriffe', per(t.wyrm), '· Schild', per(t.shield), '· Reparatur eigen', per(t.repairOwn), 'Stadt', per(t.repairCity), '· am Ende kaputt', per(t.broken), '· Lieferungen', per(t.orders));
  }).catch((e) => { console.error(e); process.exit(1); });
}
