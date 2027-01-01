/* Einfache KI: bewertet alle möglichen Aktionen und nimmt die beste. */
(function (root) {
  'use strict';
  const A = typeof module !== 'undefined' ? require('./engine.js') : root.Aether;
  const St = typeof module !== 'undefined' ? require('./story.js') : root.AetherStory;

  const left = (G) => Math.max(0, A.lastRound(G) - G.round);
  /* Fester Zufall je Partie, Spieler und Zweck, ohne den Zufall des Spiels zu verbrauchen: 0 bis 1 */
  function luckOf(G, pi, text) {
    let h = Math.imul((G.game ?? 1) ^ (pi + 1) * 7919, 0x45d9f3b);
    for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 0x45d9f3b) ^ (h >>> 13);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  }

  /* ---------- Entwickeln ---------- */
  const LIKES = { kaelen: 'forschung', gideon: 'militaer', rox: 'wirtschaft', brida: 'wirtschaft' };
  /* Reihenfolge der Bereiche: in etwa 60 % der Partien zuerst der passende, sonst entscheidet das Los */
  function areasOf(G, pi) {
    const all = Object.keys(A.AREAS).sort((a, b) => luckOf(G, pi, a) - luckOf(G, pi, b)), fits = LIKES[G.players[pi].hero];
    return luckOf(G, pi, 'figur') < 0.4 ? [fits, ...all.filter((x) => x !== fits)] : all;
  }
  /* Was eine Blaupause für den Rest der Partie nützt, grob in Ruf */
  function planValue(G, pi, id) {
    const P = G.players[pi], n = left(G), { area } = A.PLANS[id];
    const skilled = P.sailors.some((x) => !x.skill), jobless = P.clerks.some((c) => !c.job);
    const income = (x) => (n > 2 ? n * x * (jobless ? 1 : 0.6) : 0);
    const use = {
      kanone: n > 1 ? 6 : 1, turm: n > 1 ? 8 : 2, raufbold: skilled ? 5 : 1, handwerker: income(0.8), marken: 4, heil: 3,
      wissen: 2, labor: n > 1 ? 7 : 2, glueck: skilled ? 4 : 1, gelehrter: income(0.9), neuwurf: 3, doppel: 3,
      gold: 3, werk: n > 2 ? 8 : 1, entern: skilled ? (P.hero === 'rox' ? 6 : 4) : 2, bankier: income(0.8), zwei: n > 3 ? 6 : 0, extra: 2,
    }[id];
    const s = A.areaScore(G, pi, area), even = P.tracks[area] % 2 === 1;
    const end = even ? Math.floor((s.n + (area === 'forschung' ? n * 0.7 : 1)) / A.AREAS[area].per) : 0;   // der nächste Balken hebt die Stufe
    return use + [6, 4, 0][areasOf(G, pi).indexOf(area)] + end + (P.tracks[area] === 3 ? 3 : 0) + luckOf(G, pi, id) * 3;
  }
  const choosePlan = (G, pi) => A.openPlans(G.players[pi]).map((id) => [planValue(G, pi, id), id]).sort((a, b) => b[0] - a[0])[0]?.[1];

  /* Wie gern geentert wird. Zu dritt lohnt es sich für alle */
  const ZEAL = { 2: { rox: 8, rest: 0 }, 3: { rox: 8, rest: 4 } };
  /* Was ein stehendes Zentrum dem Spieler selbst am Ende bringt */
  const centerWorth = (G, pi, id) => { const area = A.PUBLIC[id].area; return area ? A.areaScore(G, pi, area).worth + (G.players[pi].tracks[area] >= 3 ? 5 : 0) : 0; };
  function cityValue(G, pi, o) {
    const P = G.players[pi];
    const [kind, arg] = o.id.split(':');
    if (kind === 'work') {
      if (arg === 'gold') return P.gold < 8 ? 9 : 1;
      const other = arg === 'wood' ? 'stone' : 'wood';
      return P.stock[arg] < 5 ? (P.stock[arg] < P.stock[other] ? 11 : 10) : 1;
    }
    if (kind === 'repair') {
      const back = arg === 'city' ? A.CENTERS.filter((id) => G.broken[id]).reduce((s, id) => s + centerWorth(G, pi, id), 0) : 0;
      return (arg === 'own' ? 30 : 24) + A.repairable(G, pi, arg === 'own').n * 4 + back;
    }
    if (kind === 'public') {
      const mine = 1 + G.flags[pi];
      const theirs = G.flags.reduce((s, f, i) => s + (i === pi ? 0 : f), 0);
      return 20 + mine * 8 - theirs * 4 + centerWorth(G, pi, arg);
    }
    if (kind === 'order') return 14 + G.orders[+arg].fame * 4 + (A.inFinale(G) ? 10 : 0);      // am Ende zählt jedes Fähnchen
    if (kind === 'build') return { haus: A.crewFull(P) ? 16 : 24, werk: left(G) > 1 ? 26 : 8, turm: left(G) > 1 ? 25 : 20, labor: 23 }[arg];
    if (kind === 'request') return 10 + A.REQUESTS[arg][G.requests[arg]].fame * 2 + (A.inFinale(G) ? 10 : 0);
    if (kind === 'cannon') return G.beasts.some((b) => b.boss) ? 22 : 15;
    if (kind === 'harpoon') return left(G) > 3 ? 8 : 0;
    if (kind === 'train') {
      if (A.JOBS[arg]) return left(G) > 3 ? 8 + left(G) * 2 : 0;
      const j = +o.id.split(':')[2], best = Math.max(...P.sailors.filter((x) => !x.skill).map((x) => x.v));
      return left(G) > 1 && P.sailors[j].v === best ? { kampf: 19, glueck: 14, entern: P.hero === 'rox' ? 18 : 12 }[arg] : 0;
    }
    if (kind === 'lore') return P.lore < 2 && (arg === 'goods' ? P.stock.wood + P.stock.stone > 8 : P.gold > 7) ? 7 : 0;
    if (kind === 'market') return P.gold < 4 && (arg === 'goods' ? P.stock.wood + P.stock.stone > 8 : P.lore > 4) ? 8 : 0;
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

  /* Was keinen Arbeiter kostet: 0 = lieber nicht */
  function freeValue(G, pi, id) {
    const P = G.players[pi], [kind, arg] = id.split(':');
    if (kind === 'reload') return G.beasts.some((b) => b.boss) && A.homeCount(P) ? 100 : 0;
    if (kind === 'mate') {                                  // der schwächste ohne Fähigkeit geht
      const rank = (x) => x.v + (x.skill ? 2 : 0), worst = Math.min(...P.sailors.map(rank));
      return rank(P.sailors[+arg]) === worst ? 95 : 0;
    }
    if (kind === 'boost') return left(G) > 3 ? 32 : 0;
    if (kind === 'again') return P.gold >= A.AGAIN_FEE + 4 ? 16 : 0;
    if (kind === 'double') return worthOf(P.echo.gain) >= 4 ? 60 : 0;
    return 0;
  }
  const worthOf = (fx) => (fx.wood || 0) + (fx.stone || 0) + (fx.gold || 0) + (fx.lore || 0) * 3 + (fx.fame || 0) * 2;

  function choose(G) {
    const pi = G.current, P = G.players[pi];
    let best = { type: G.done.ether || G.done.city ? 'end' : 'pass' }, bestV = 0;
    const offer = (v, a) => { if (v > 0) v += lot(G, a); if (v > bestV) { bestV = v; best = a; } };

    /* erst entwickeln; ein Altes Siegel bringt gleich die nächste Blaupause */
    if (A.mustPlan(P) || (P.finds.includes('siegel') && A.openPlans(P).length)) return { type: 'plan', id: choosePlan(G, pi) };
    for (const o of A.giftOptions(G, pi)) if (o.ok) { const v = cityValue(G, pi, o); offer(v && v + 20, { type: 'gift', id: o.id }); }
    for (const o of A.freeOptions(G, pi)) if (o.ok) offer(freeValue(G, pi, o.id), { type: 'free', id: o.id });
    for (const w of A.workersFor(G, pi, 'city')) {
      const value = P.workers[w].city;
      for (const o of A.cityOptions(G, pi, value, P.workers[w].kind)) if (o.ok && (value > 0 || !o.id.startsWith('work:'))) offer(cityValue(G, pi, o), { type: 'city', worker: w, id: o.id });
    }
    /* Abholen lassen, wenn sonst der Rückflug anstünde */
    if (!A.inPort(P) && (A.cargoUsed(P) >= 3 || P.towed.length) && A.pickupOption(G, pi).ok)
      offer(20 + A.cargoUsed(P) * 2 + P.towed.length * 6, { type: 'pickup', wood: P.cargo.wood, stone: P.cargo.stone, towed: P.towed.length });
    const ether = A.workersFor(G, pi, 'ether'), zeal = ZEAL[G.players.length];
    // Abfangen lohnt, wenn der Einschlag mich oder alle träfe
    for (const w of ether) for (const t of A.interceptable(G, pi, w)) {
      if (t.owner !== null && t.owner !== pi) {          // fremdes Viertel: nur für den Ruf
        offer(6 + A.RESCUE_FAME * 2 - P.workers[w].ether, { type: 'intercept', worker: w, q: t.q, r: t.r });
        continue;
      }
      const atStake = t.owner === pi ? A.homeCount(P) + P.plots : Object.keys(G.built).length;
      if (atStake) offer(22 + t.force * 5 - P.workers[w].ether, { type: 'intercept', worker: w, q: t.q, r: t.r });
    }
    // schwache Arbeiter zuerst fürs Fliegen, starke für Kampf und Entern
    for (const w of ether) {
      const value = P.workers[w].ether;
      for (const t of A.foes(G, pi, w)) {
        const target = t.type === 'beast' ? G.beasts.find((b) => b.q === t.q && b.r === t.r) : null;
        const need = target ? target.power : 3 + G.players[t.index].cannons;
        const edge = A.fightValue(P.workers[w], !target) + P.cannons + (target && target.boss && P.finds.includes('stachel') ? A.SPIKE : 0) + (target ? 0 : A.outsider(G, pi, t.index)) + 1.5 - need;
        const prize = target ? (target.boss ? 34 : 23) + (target.fuse <= 1 && !A.calm(target) ? 5 : 0) + (target.city ? 3 : 0) + Math.floor(P.tracks.militaer / 2) * 2 : 6 + A.cargoUsed(G.players[t.index]) * 4 + (G.players[t.index].cannons && P.cannons < 3 ? 5 : 0) + A.stakes(G, pi, t.index).win.me * 4;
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
    const luck = (7 - pd.need) / 6;
    const worth = (fx) => (fx.errand ? 3 : 0) + (fx.find ? 4 : 0) + (fx.next ? 1 : 0) + (fx.res || 0) + (fx.gold || 0) + (fx.lore || 0) * 3 + (fx.fame || 0) * 2 - (fx.dmg || 0) * (P.damage >= 2 ? 6 : 2);
    if (pd.roll) {                                          // neu werfen kostet Wissen: nur, wenn genug auf dem Spiel steht
      const ev = A.EVENTS[pd.events[pd.choice || 0]];
      return [pd.choice || 0, (worth(ev.risk[1]) - worth(ev.risk[2])) * luck > 3 ? 'reroll' : 'keep'];
    }
    let best = [0, false], bestV = -1e9;
    if (pd.find) {                                          // Fund gegen Ernte: wertvoll, solange noch Zeit ist, ihn zu nutzen
      bestV = { plan: P.plots ? 4 : 1, stachel: G.beasts.some((b) => b.boss) ? 5 : 1, siegel: 5, gilde: 5 }[pd.find] - (G.round > 10 && pd.find !== 'siegel' ? 4 : 0);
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

  const api = { choose, choosePlan, planValue, chooseEvent, errands };
  root.AetherAI = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
