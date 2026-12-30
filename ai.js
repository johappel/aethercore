/* Einfache KI: bewertet alle möglichen Aktionen und nimmt die beste. */
(function (root) {
  'use strict';
  const A = typeof module !== 'undefined' ? require('./engine.js') : root.Aether;
  const St = typeof module !== 'undefined' ? require('./story.js') : root.AetherStory;

  /* Was die nächste Stufe sofort bringt, grob in denselben Punkten wie die übrigen Aktionen */
  function nextEffect(G, pi, id) {
    const P = G.players[pi], next = P.tracks[id] + 1, left = Math.max(0, A.lastRound(G) - G.round);
    const table = {
      militaer: [A.works(G, 'rat') ? 4 : 1, 4, A.works(G, 'rat') ? 4 : 1, 5, 6, 9],
      wirtschaft: [left, left, left * 1.2, 9, 6, 9],
      forschung: [left * 0.8, 2, 3, 3, 6, 10],
    };
    return table[id][next - 1] || 0;
  }

  /* Was eine weitere Stufe bringt: Vorsprung in der Endwertung und die sofortige Wirkung */
  function levelValue(G, pi, id) {
    const { own, others } = A.trackSwing(G, pi, id);
    if (G.players[pi].tracks[id] >= A.MAX_LEVEL) return 0;
    const theirs = others.reduce((s, [, n]) => s + n, 0) / others.length;
    return (own - theirs) * 2 + nextEffect(G, pi, id);
  }

  /* Jeder Anführer spielt seine Stärke aus: Brida setzt auf Einfluss, Rox entert lieber */
  const FOCUS = 12;
  /* Wie gern geentert wird. Zu dritt lohnt es sich für alle; mit den Werten aus dem Duell gewann Rox dort 43 % */
  const ZEAL = { 2: { rox: FOCUS, rest: 0 }, 3: { rox: 8, rest: 4 } };
  function cityValue(G, pi, o) {
    const v = baseValue(G, pi, o), kind = o.id.split(':')[0];
    const influence = kind === 'track' || kind === 'request' || o.id === 'public:rat';
    return v > 0 && influence && G.players[pi].hero === 'brida' ? v + FOCUS : v;
  }
  function baseValue(G, pi, o) {
    const P = G.players[pi];
    const [kind, arg] = o.id.split(':');
    if (kind === 'work') {
      if (arg === 'gold') return P.gold < 8 ? 9 : 1;
      const other = arg === 'wood' ? 'stone' : 'wood';
      return P.stock[arg] < 5 ? (P.stock[arg] < P.stock[other] ? 11 : 10) : 1;
    }
    if (kind === 'repair') return (arg === 'own' ? 30 : 24) + A.repairable(G, pi, arg === 'own').n * 4;
    if (kind === 'public') {
      const mine = 1 + G.flags[pi];
      const theirs = G.flags.reduce((s, f, i) => s + (i === pi ? 0 : f), 0);
      return 20 + mine * 8 - theirs * 4;
    }
    if (kind === 'order') return 14 + G.orders[+arg].fame * 4 + (A.inFinale(G) ? 10 : 0);      // am Ende zählt jedes Fähnchen
    if (kind === 'build') return arg === 'haus' ? (A.crewFull(P) ? 16 : 24) : arg === 'werk' ? 26 : 22;
    if (kind === 'request') {
      const r = A.REQUESTS[arg][G.requests[arg]];
      return 6 + r.fame * 2 + (r.track && P.tracks[r.track] < A.MAX_LEVEL ? levelValue(G, pi, r.track) : 0);
    }
    if (kind === 'track' && o.id.endsWith(':siegel')) return 28 + levelValue(G, pi, arg);
    if (kind === 'track') { const v = levelValue(G, pi, arg); return v ? 4 + v + (G.round > 8 ? 6 : 0) - (A.trackLore(P, arg) - 1) * 2 : 1; }
    if (kind === 'cannon') return G.beasts.some((b) => b.boss) ? 22 : 14;
    if (kind === 'hold') return G.round > 9 ? 0 : 9;
    if (kind === 'harpoon') return 10;
    if (kind === 'hire') {
      const old = P.sailors[+o.id.split(':')[2]];
      if (!old) return 18;
      const gain = A.sailorTotal(G.tavern[+arg]) - A.sailorTotal(old);
      return gain > 0 ? 8 + gain * 4 : 0;
    }
    if (kind === 'staff') {
      if (G.round > 8) return 0;
      if (arg === 'politiker') return G.round > 6 ? 0 : 12;
      return arg === 'gelehrte' ? 14 : P.plots ? 19 : 11;
    }
    if (kind === 'swap') {                                  // nur, wenn dadurch ein Bau möglich wird
      const to = arg === 'wood' ? 'stone' : 'wood';
      const fits = (s) => P.plots > 0 && Object.keys(A.BUILDINGS).some((id) => {
        const c = A.buildCost(P, id, 2);
        return s.wood >= c.wood && s.stone >= c.stone && P.lore >= c.lore && !(id === 'werk' && P.works >= 2);
      });
      return !fits(P.stock) && fits({ ...P.stock, [arg]: P.stock[arg] - 2, [to]: P.stock[to] + 1 }) ? 15 : 0;
    }
    if (kind === 'market') return P.stock.wood + P.stock.stone > 8 && P.gold < 4 ? 8 : 0;
    return 0;
  }

  /* Wie lohnend ist eine Position? */
  function spotValue(G, pi, n, value, strength, reach = value) {
    const P = G.players[pi];
    const load = A.cargoUsed(P);
    const hunted = P.damage >= 2 && G.beasts.some((b) => !b.boss && b.fuse <= 1 && A.prey(G, b) === pi);
    const wantHome = load >= 3 || P.towed.length || P.damage >= 3 || hunted;
    let v = 0;
    const dHome = A.dist(n, { q: 0, r: 0 }) - 2;
    if (wantHome) v += A.inPort(n) ? 30 + load * 2 + P.towed.length * 6 : 14 - dHome * 4;
    if (A.cargoFree(P)) {
      for (const i of G.islands) {
        const d = A.dist(i, n);
        if (!i.barren) {
          if (d === 1 && i.level === n.level) v = Math.max(v, wantHome ? v : 22);
          else v = Math.max(v, wantHome ? v : 16 - d * 2 - Math.abs(i.level - n.level));
        } else if (d === 1 && P.towed.length < P.harpoons && P.plots < 2 && reach >= i.resist) v = Math.max(v, 18);
      }
    }
    for (const b of G.beasts) if (A.dist(b, n) === 1 && strength + P.cannons + (b.boss ? 3 : 2) >= b.power) v = Math.max(v, b.boss ? 24 : 17);
    return v;
  }

  /* Zu dritt entscheidet bei gleich guten Zielen das Los statt der Feldreihenfolge, die sonst einen Startplatz bevorzugt.
     Aus dem Spielstand gerechnet, ohne den Zufall des Spiels zu verbrauchen. */
  function lot(G, a) {
    if (G.players.length < 3 || a.q === undefined) return 0;
    let h = Math.imul(G.seed ^ a.q * 7919 ^ a.r * 104729 ^ (a.level ?? 0) * 1299709, 0x45d9f3b);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296 / 100;
  }

  function choose(G) {
    const pi = G.current, P = G.players[pi];
    let best = { type: G.done.ether || G.done.city ? 'end' : 'pass' }, bestV = 0;
    const offer = (v, a) => { if (v > 0) v += lot(G, a); if (v > bestV) { bestV = v; best = a; } };

    for (const o of A.voucherOptions(G, pi)) if (o.ok) offer(cityValue(G, pi, o) && cityValue(G, pi, o) + 20, { type: 'voucher', id: o.id });
    /* Nachladen kostet keinen Arbeiter: solange der Wyrm lebt, zuerst */
    if (G.beasts.some((b) => b.boss) && P.houses + P.works + P.labs)
      for (const o of A.reloadOptions(G, pi)) if (o.ok) offer(100, { type: 'reload', id: o.id });
    for (const w of A.workersFor(G, pi, 'city')) {
      const value = P.workers[w].city;
      for (const o of A.cityOptions(G, pi, value, P.workers[w].kind)) if (o.ok && (value > 0 || !o.id.startsWith('work:'))) offer(cityValue(G, pi, o), { type: 'city', worker: w, id: o.id });
    }
    /* Abholen lassen, wenn sonst der Rückflug anstünde; bestechen, solange der Geholte noch in diesem Zug handeln kann */
    if (!A.inPort(P) && (A.cargoUsed(P) >= 3 || P.towed.length) && A.pickupOption(G, pi).ok)
      offer(20 + A.cargoUsed(P) * 2 + P.towed.length * 6, { type: 'pickup', wood: P.cargo.wood, stone: P.cargo.stone, towed: P.towed.length });
    for (const o of A.bribeOptions(G, pi))
      if (o.ok && P.fame >= 4 && P.gold >= A.BRIBE_FEE.gold + 2 && !G.done[o.id === 'bribe:clerk' ? 'city' : 'ether']) offer(19, { type: 'bribe', id: o.id });
    const ether = A.workersFor(G, pi, 'ether'), zeal = ZEAL[G.players.length];
    // Abfangen lohnt, wenn der Einschlag mich oder alle träfe
    for (const w of ether) for (const t of A.interceptable(G, pi, w)) {
      if (t.owner !== null && t.owner !== pi) {          // fremdes Viertel: nur für den Ruf
        offer(6 + A.RESCUE_FAME * 2 - P.workers[w].ether, { type: 'intercept', worker: w, q: t.q, r: t.r });
        continue;
      }
      const atStake = t.owner === pi ? P.houses + P.works + P.labs + P.plots : Object.keys(G.built).length;
      if (atStake) offer(22 + t.force * 5 - P.workers[w].ether, { type: 'intercept', worker: w, q: t.q, r: t.r });
    }
    // schwache Arbeiter zuerst fürs Fliegen, starke für Kampf und Entern
    for (const w of ether) {
      const value = P.workers[w].ether;
      for (const t of A.foes(G, pi, w)) {
        const target = t.type === 'beast' ? G.beasts.find((b) => b.q === t.q && b.r === t.r) : null;
        const need = target ? target.power : 3 + G.players[t.index].cannons;
        const edge = A.fightValue(P.workers[w]) + P.cannons + (target && target.boss && P.finds.includes('stachel') ? A.SPIKE : 0) + (target ? 0 : A.outsider(G, pi, t.index)) + 1.5 - need;
        const prize = target ? (target.boss ? 34 : 23) + (target.fuse <= 1 ? 5 : 0) : 6 + A.cargoUsed(G.players[t.index]) * 4 + (G.players[t.index].cannons && P.cannons < 3 ? 5 : 0) + A.stakes(G, pi, t.index).win.me * 4;
        if (target && target.boss) {                       // beim Wyrm zählt die echte Chance
          const chance = A.odds(G, pi, t, A.fightValue(P.workers[w])).chance;
          if (chance >= 0.5) offer(prize + chance * 6, { type: 'fight', worker: w, q: t.q, r: t.r });
        } else if (edge >= (target ? 0.5 : 0)) offer(prize + edge, { type: 'fight', worker: w, q: t.q, r: t.r });
      }
      if (A.cargoFree(P)) for (const i of A.harvestable(G, pi)) offer(25 + value + (P.workers[w].skill ? 1 : 0), { type: 'harvest', worker: w, q: i.q, r: i.r });
      if (P.plots < 3) for (const i of A.boardable(G, pi, w)) offer(21 - value * 0.5 + (P.hero === 'rox' ? zeal.rox : zeal.rest), { type: 'board', worker: w, q: i.q, r: i.r });
      if (A.canRide(G, pi)) offer(45 - value, { type: 'ride', worker: w });   // wer zurückliegt, hat wenig zu verlieren
      const strength = A.fightValue(P.workers[w]);
      const here = spotValue(G, pi, P, value, strength, A.boardValue(P.workers[w]));
      for (const n of A.reachable(G, pi, w)) {
        const gain = spotValue(G, pi, n, value, strength, A.boardValue(P.workers[w]));
        if (gain > here + 1) offer(gain * 0.75 - n.cost * 0.1 - value * 0.2, { type: 'fly', worker: w, q: n.q, r: n.r, level: n.level });
      }
    }
    return best;
  }

  /* Ereignis entscheiden: riskieren, wenn der Schaden verkraftbar ist */
  function chooseEvent(G) {
    const pd = G.pending, P = G.players[pd.player];
    if (pd.roll) return [pd.choice || 0, 'reroll'];             // neu werfen kostet nichts
    const luck = (7 - pd.need) / 6;
    const worth = (fx) => (fx.voucher ? 3 : 0) + (fx.errand ? 3 : 0) + (fx.find ? 4 : 0) + (fx.next ? 1 : 0) + (fx.res || 0) + (fx.gold || 0) + (fx.lore || 0) * 3 + (fx.fame || 0) * 2 - (fx.dmg || 0) * (P.damage >= 2 ? 6 : 2);
    let best = [0, false], bestV = -1e9;
    if (pd.find) {                                          // Fund gegen Ernte: wertvoll, solange noch Zeit ist, ihn zu nutzen
      bestV = { plan: P.plots ? 4 : 1, stachel: G.beasts.some((b) => b.boss) ? 5 : 1, siegel: 5 }[pd.find] - (G.round > 10 && pd.find !== 'siegel' ? 4 : 0);
      best = [0, 'find'];
    }
    pd.events.forEach((e, i) => {
      const ev = A.EVENTS[e];
      const s = pd.base + worth(ev.safe[1]), r = pd.base + worth(ev.risk[1]) * luck + worth(ev.risk[2]) * (1 - luck);
      if (s > bestV) { bestV = s; best = [i, false]; }
      if (r > bestV) { bestV = r; best = [i, true]; }
    });
    return best;
  }

  const RESERVE = 5;              // so viel Holz oder Stein bleibt der KI nach einer Abgabe mindestens

  /* Personen-Aufträge wie beim Menschen: annehmen und abgeben nur im Hafen, höchstens drei offen.
     Ändert den Spielstand, darum nicht Teil von choose() (das nutzt auch der Lagebericht). */
  function errands(G, pi) {
    const P = G.players[pi];
    if (G.over || !A.inPort(P)) return;
    const S = P.quests || (P.quests = St.log(G.game));
    for (let again = true; again;) {
      again = false;
      for (const place of St.PLACES) {
        const q = St.current(S, place);
        // Material nur aus dem Überschuss, sonst fehlt es beim Stadtausbau. Angenommen wird erst, wenn
        // sofort abgegeben werden kann: so blockiert kein Materialauftrag einen der drei Plätze.
        const spare = () => Object.entries(q.need.give).every(([k, v]) => k === 'lore' ? P.lore >= v : P.stock[k] >= v + RESERVE);
        if (q && !(q.need.give && !spare())) St.accept(S, P, place);
        const done = St.complete(S, P, place, true);
        if (!done) continue;
        A.log(G, `📌 ${P.name} hat den Auftrag „${done.title}“ von ${place.who} erledigt (${St.rewardText(done.reward)}).`);
        again = true;
      }
    }
  }

  const api = { choose, chooseEvent, errands };
  root.AetherAI = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
