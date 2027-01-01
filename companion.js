/* Pixel, der Lotsenfunke: erzählt, wo du bist, was geschah und was du jetzt tun kannst. */
(function (root) {
  'use strict';
  const A = typeof module !== 'undefined' ? require('./engine.js') : root.Aether;
  const AI = typeof module !== 'undefined' ? require('./ai.js') : root.AetherAI;

  let me = 0;                                              // der Platz, für den Pixel spricht
  const seat = (n) => { me = n; };

  /* Gegner mit Fähnchen am Stadtlager */
  const flagged = (G) => A.rivals(G, me).filter((i) => G.flags[i]);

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
    for (const i of A.rivals(G, me)) if (A.dist(P, G.players[i]) === 1) near.push(`das Schiff von ${G.players[i].name}`);
    return `Wir schweben ${height}. ` + (near.length ? `Neben uns: ${near.join(', ')}.` : 'Ringsum nur Wind und violettes Leuchten.');
  }

  /* Wann und wen eine Bestie angreift, in Worten */
  function threat(G, b) {
    if (A.BEASTS[b.kind]?.calm) return `greift nicht an und taucht ${b.fuse > 1 ? `in ${b.fuse} Runden` : 'am Ende dieser Runde'} ab`;
    const when = b.fuse > 1 ? `in ${b.fuse} Runden` : 'am Ende dieser Runde';
    if (b.boss) return `greift ${when} an und trifft bei jedem ein Gebäude`;
    const i = A.prey(G, b);
    if (b.nest) return `greift nicht an, aber ${when} kommt ein Monster heraus (noch ${b.brood.length})`;
    if (b.city) return `greift ${when} die Stadt an: ${A.CENTERS.some((id) => A.works(G, id)) ? 'eines der Zentren' : 'ein Viertel'}. Ein bereiter Wachturm fängt das ab`;
    return `greift ${when} an, eine Runde später die Stadt: ${i === null ? 'alle Schiffe liegen sicher im Hafen' : i === me ? 'dein Schiff ist am nächsten' : `${G.players[i].name} ist am nächsten`}`;
  }

  function warning(G) {
    const next = A.forecast(G), P = G.players[me];
    if (next.players[me].damage > P.damage) return '⚠️ Achtung: Bleiben wir hier, rammt uns beim nächsten Wind eine Insel!';
    const hit = next.hits.find((h) => h.city && [null, me].includes(h.city.owner));
    if (hit) return `⚠️ Beim nächsten Wind trifft eine Insel (Wucht ${hit.city.force}) ${hit.city.owner === me ? 'unser Viertel' : 'die öffentlichen Gebäude'}. Fangen wir sie ab?`;
    const raider = G.beasts.find((b) => b.city && b.fuse <= 1);
    if (raider && !A.gunLeft(G, P)) return `⚠️ ${raider.name} greift am Ende der Runde die Stadt an! Besiegen wir sie vorher?`;
    const hunter = G.beasts.find((b) => !b.boss && !b.nest && !b.city && !A.BEASTS[b.kind]?.calm && b.fuse <= 1 && A.prey(next, b) === me);
    if (hunter) return `⚠️ ${hunter.name} greift am Ende der Runde unser Schiff an! Besiegen oder in den Hafen.`;
    const wyrm = G.beasts.some((b) => b.boss && b.fuse <= 1);
    if (wyrm && !A.gunLeft(G, P) && !A.shieldLeft(P)) {
      return `⚠️ Am Ende der Runde trifft der Schlundwyrm ${A.homeCount(P) ? 'unser Viertel' : 'die öffentlichen Gebäude'}!${A.freeOptions(G, me).some((o) => o.id.startsWith('reload:')) ? ' Laden wir die Abwehr neu.' : ''}`;
    }
    if (P.damage >= 3) return '⚠️ Der Rumpf ächzt. Ab in den Hafen und reparieren, das kostet Material.';
    if (!A.cargoFree(P)) return 'Der Frachtraum ist voll. Entladen können wir nur im Hafen.';
    if (P.towed.length) return 'Wir haben ein Bruchstück im Schlepp. Erst im Hafen gehört es uns.';
    return '';
  }

  /* Vorschlag für den nächsten Zug samt Begründung */
  function advice(G) {
    const a = AI.choose(G), P = G.players[me];
    if (a.type === 'plan') return { action: a, text: planAdvice(G, a.id) };
    if (a.type === 'gift') return { action: a, text: `Löse das Geschenk der Gilde ein: „${A.giftOptions(G, me).find((x) => x.id === a.id).label}“.` };
    if (a.type === 'pickup') return { action: a, text: 'Lass die Fracht vom Flugschiff abholen, dann sparen wir den Rückflug.' };
    if (a.type === 'free') return { action: a, text: `Nutze „${A.freeOptions(G, me).find((x) => x.id === a.id).label}“. Das kostet keinen Arbeiter.` };
    if (a.type === 'end') return { action: a, text: 'Mehr lohnt sich in diesem Zug nicht. Du kannst ihn beenden.' };
    if (a.type === 'pass') return { action: a, text: 'Viel bleibt diese Runde nicht zu tun. Du kannst passen.' };
    const w = P.workers[a.worker];
    const who = { hero: 'deinen Anführer', sailor: `${w.name} (Äther ${w.ether})`, clerk: 'deinen Angestellten' }[w.kind];
    let what;
    if (a.type === 'ride') what = 'die Letzte Fahrt wagen. Wir liegen weit zurück.';
    else if (a.type === 'harvest') what = 'die Insel neben uns abernten. Holz und Stein sind die Grundlage für alles.';
    else if (a.type === 'board') what = 'das kahle Stück entern. Im Hafen wird daraus ein Bauplatz.';
    else if (a.type === 'fight') what = 'angreifen. Die Chancen stehen ordentlich.';
    else if (a.type === 'fly') {
      const home = A.inPort(a);
      const why = home && (A.cargoUsed(P) || P.towed.length || P.damage) ? 'in den Hafen fliegen und entladen' :
        `zum gelb markierten Ziel fliegen (Ebene ${A.LEVELS[a.level]}), dort wartet Beute`;
      what = why + '.';
    } else {
      const o = A.cityOptions(G, me, w.city).find((x) => x.id === a.id);
      what = `in der Stadt „${o.label}“ wählen.`;
    }
    return { action: a, text: `Ich würde ${who} nehmen und ${what}` };
  }

  /* Warum gerade diese Blaupause */
  function planAdvice(G, id) {
    const P = G.players[me], p = A.PLANS[id], area = A.AREAS[p.area], n = P.tracks[p.area] + 1;
    const why = n === 4 ? `Das ist der vierte Balken: ${area.four[0]} (braucht dazu: ${A.PUBLIC[area.center].name}).`
      : n % 2 === 0 ? `Mit ${n} Balken zählt ${area.name} am Ende mehr: ${area.rule}, mal ${n / 2}.` : `Sie bringt den ${n}. Balken in ${area.name}.`;
    return `Ich würde „${p.name}“ entwickeln (${p.text}). ${why}`;
  }

  /* Was seit dem letzten eigenen Zug passiert ist (nur das Wichtige) */
  function news(lines) {
    return lines.filter((l) => /🗯️|📣|🐙|💨|🪨|🌪️|🏰|🐉|🏛️|💥|⚔️|🏆|☄️|🏚️|🔥|🔮|📌|📐|🔱|🔖|🕳️|🛡️|📜|🎖️/.test(l)).slice(-3);
  }

  /* Was ein Kampf bringt und kostet, in Worten */
  function preview(G, t, value) {
    const P = G.players[me], o = A.odds(G, me, t, value);
    const chance = Math.round(o.chance * 100);
    const ruf = (n) => (n ? `, ${n > 0 ? '+' : ''}${n} Ruf` : '');
    const st = o.stakes;
    const win = t.type === 'ship' ? `Beute${o.cannon ? ' und 1 Kanone' : ''}${ruf(st.win.me)}${st.outcast ? ' (Ächtung)' : st.underdog ? ' (Sieg über Ranghöhere)' : ''}`
      : o.hp > 1 ? `ein Treffer (${o.reward}), noch ${o.hp} nötig` : o.reward;
    let lose = o.dmg ? `${o.dmg} Schaden` : 'der Ätherschild hält';
    if (t.type === 'beast') lose += `${P.damage + o.dmg >= A.HULL - 1 ? ' – Absturz!' : ', zurück in den Hafen'}${A.cargoUsed(P) ? ', die Fracht ist weg' : ''}`;
    else if (P.damage + o.dmg >= A.HULL - 1) lose += ' – Absturz!';
    else {
      const lost = Math.max(0, A.cargoUsed(P) - (A.hull(P) - P.damage - o.dmg));
      if (lost) lose += `, ${lost} Fracht geht verloren`;
    }
    if (t.type === 'ship') lose += `${ruf(st.lose.me)}, der Gegner plündert dich${P.cannons ? ' und nimmt 1 Kanone' : ''}`;
    const strength = t.type === 'ship' ? `Du: ${o.sum} = ${o.base}, gegen ${o.foeSum} = ${o.foe}. Beide ziehen Marken.`
      : `${o.sum} = ${o.base}, gegen ${o.foe}: ${o.foe > o.base ? `die Marken müssen +${o.foe - o.base} bringen` : `die Marken dürfen ${o.base - o.foe} kosten`}`;
    return { chance, strength, win, lose, text: `Chance ${chance} % · ${strength}\nSieg: ${win}\nNiederlage: ${lose}` };
  }

  /* Warum man eine Insel (nicht) entern oder abfangen kann. wi = gewählter Arbeiter, sonst zählt der stärkste freie */
  function islandHelp(G, isl, wi) {
    const P = G.players[me], free = A.workersFor(G, me, 'ether');
    const value = free.includes(wi) ? P.workers[wi].ether : Math.max(0, ...free.map((i) => P.workers[i].ether));
    const guard = free.includes(wi) ? A.baseValue(P.workers[wi]) : Math.max(0, ...free.map((i) => A.baseValue(P.workers[i])));
    const near = A.dist(isl, P) === 1, out = [];
    const why = (list) => (list.some(Boolean) ? list.filter(Boolean).join(', ') : 'möglich');
    const apart = near ? '' : 'Schiff muss direkt daneben liegen';
    const idle = free.length ? '' : G.done.ether ? 'in diesem Zug warst du schon im Äther' : 'kein Äther-Arbeiter mehr frei';
    const reach = Math.max(0, ...(free.includes(wi) ? [wi] : free).map((i) => A.boardValue(P.workers[i])));
    if (isl.barren) out.push(`🪝 Entern: ${why([apart, P.towed.length < P.harpoons ? '' : 'keine Harpune frei', idle,
      !idle && reach < isl.resist ? `braucht Wert ${isl.resist}, du hast ${reach}` : ''])}`);
    const t = A.threats(G).find((x) => x.id === isl.id);
    if (!t) out.push('🛡️ Abfangen: nicht nötig, trifft die Stadt nicht beim nächsten Wind');
    else out.push(`☄️ Trifft beim nächsten Wind die Stadt (Wucht ${t.force})`, `🛡️ Abfangen: ${why([apart, idle,
      !idle && guard + P.cannons < t.force + 1 ? `braucht Wert + Kanonen ${t.force + 1}, du hast ${guard + P.cannons}` : ''])}`);
    return out.join('\n');
  }

  /* Bis zu drei Wege, die in dieser Runde jetzt schon offenstehen */
  function options(G) {
    const P = G.players[me], out = [];
    const city = A.workersFor(G, me, 'city').map((i) => P.workers[i]);
    const ether = A.workersFor(G, me, 'ether').map((i) => ({ w: P.workers[i], i }));
    const list = city.length ? A.cityOptions(G, me, Math.max(...city.map((w) => w.city))).filter((o) => o.ok) : [];
    if (ether.length && A.canRide(G, me)) out.push(`🐉 Letzte Fahrt: +${A.RIDE_FAME} Ruf oder Fracht weg und ${A.RIDE_DMG} Schaden`);
    const saver = ether.map(({ i }) => A.interceptable(G, me, i)[0]).find(Boolean);
    if (saver) out.push(`🛡️ Insel abfangen (Wucht ${saver.force}): schützt ${saver.owner === me ? 'dein Viertel' : saver.owner === null ? 'die Stadtgebäude' : `das Viertel von ${G.players[saver.owner].name}`}, +${A.RESCUE_FAME} Ruf, 1 Fähnchen`);
    const fix = list.find((o) => o.id.startsWith('repair:'));
    if (fix) out.push(`🛠️ ${fix.label}: ${fix.detail}`);
    const pub = list.find((o) => o.id.startsWith('public:'));
    if (pub) {
      const b = A.PUBLIC[pub.id.split(':')[1]];
      out.push(`🏛️ ${b.name} errichten: +${b.fame * Math.min(1 + G.flags[me], 3)} Ruf für dich` +
        (flagged(G).length ? `, aber auch ${A.listText(flagged(G).map((i) => G.players[i].name))} ${flagged(G).length > 1 ? 'kassieren' : 'kassiert'}` : ''));
    }
    const raid = ether.flatMap(({ w, i }) => A.raids(G, me, i).map((t) => ({ t, p: preview(G, t, A.fightValue(w, true)) }))).sort((a, b) => b.p.chance - a.p.chance)[0];
    if (raid) out.push(`✈️ ${G.players[raid.t.index].name} in einem Einsatz anfliegen und angreifen: ${raid.p.chance} % auf ${raid.p.win}`);
    const order = list.filter((o) => o.id.startsWith('order:')).map((o) => G.orders[+o.id.split(':')[1]]).sort((a, b) => b.fame - a.fame)[0];
    if (order) out.push(`📦 „${order.name}“ liefern: +${order.fame} Ruf, ${order.gold} Gold, 1 Fähnchen. Sicher.`);
    const request = list.find((o) => o.id.startsWith('request:'));
    if (request) out.push(`📌 ${request.label}: ${request.detail}`);
    if (ether.length && !A.inPort(P) && (A.cargoUsed(P) || P.towed.length || P.damage >= 3))
      out.push('⚓ Heimfliegen: Fracht entladen, Schlepp andocken, Schäden reparieren (1 Material je Schaden)');
    if (ether.length) {
      const strong = (ship) => Math.max(...ether.map(({ w }) => A.fightValue(w, ship)));
      const fights = A.targets(G, me).map((t) => ({ t, p: preview(G, t, strong(t.type === 'ship')) })).sort((a, b) => b.p.chance - a.p.chance);
      if (fights.length) {
        const { t, p } = fights[0];
        const name = t.type === 'ship' ? G.players[t.index].name : G.beasts.find((b) => b.q === t.q && b.r === t.r).name;
        out.push(`⚔️ ${name} angreifen: ${p.chance} % auf ${p.win}, sonst ${p.lose}`);
      }
      if (A.cargoFree(P) && A.harvestable(G, me).length) out.push('🌿 Die Insel nebenan ernten: Holz oder Stein, dazu ein Ereignis mit Wahl');
      if (ether.some(({ i }) => A.boardable(G, me, i).length)) out.push('🪝 Das kahle Stück entern: Im Hafen wird daraus ein Bauplatz');
    }
    const build = list.find((o) => o.id.startsWith('build:'));
    if (build) out.push(`🔨 ${build.label}: ${A.BUILDINGS[build.id.split(':')[1]].text}`);
    if (!out.length && ether.length) out.push('✈️ Zu einer bewachsenen Insel fliegen und dort ernten');
    return out.slice(0, 3);
  }

  /* Lagebericht zum Rundenbeginn: worum es geht, wie viel Zeit bleibt, was offensteht, was droht */
  function report(G) {
    const P = G.players[me], others = A.rivals(G, me).map((i) => G.players[i]);
    const missing = Object.entries(A.PUBLIC).filter(([id]) => !G.built[id]).map(([, b]) => b.name);
    const mine = A.score(G, me).total, theirs = A.rivals(G, me).map((i) => `${G.players[i].name} ${A.score(G, i).total}`);
    const goal = [
      missing.length ? `Der Stadt fehlen noch: ${missing.join(', ')}.` : 'Der Regierungssitz steht, die Stadt ist wieder ganz.',
      G.finale ? `Die Partie endet nach Runde ${A.lastRound(G)}.` : `Steht der Regierungssitz, folgen noch genau 3 Runden. Spätestens nach Runde ${A.MAX_ROUND} ist Schluss.`,
      ...(A.seatNeeds(G).length ? [`Der Regierungssitz lässt sich erst errichten, wenn auch ${A.listText(A.seatNeeds(G))} ${A.seatNeeds(G).length > 1 ? 'stehen' : 'steht'}.`] : []),
      `Gewonnen hat, wer am Ende die meisten Punkte hat. Stand jetzt: du ${mine}, ${theirs.join(', ')}.`,
    ];
    const left = A.lastRound(G) - G.round;
    const time = `Runde ${G.round} von ${A.lastRound(G)}, ${left ? `danach noch ${left}` : 'es ist die letzte'}.` +
      (A.inFinale(G) ? ' Finale: Der Hafen schützt nicht vor Angriffen, Siege über Ranghöhere zählen doppelt.' : '') +
      (G.round < 7 ? ` Der Schlundwyrm erwacht in Runde 7.` : '');
    const watch = [];
    const w = warning(G);
    if (w) watch.push(w);
    if (G.round === 6) watch.push('Nächste Runde steigt der Schlundwyrm auf. Halte Abstand oder rüste dich.');
    if (missing.length) for (const i of flagged(G)) watch.push(`${G.players[i].name} hat ${G.flags[i]} Fähnchen am Stadtlager und kassiert beim nächsten öffentlichen Bau mit.`);
    for (const R of others) if (R.cannons > P.cannons) watch.push(`${R.name} hat mehr Kanonen als du.`);
    if (!watch.length) watch.push('Nichts Dringendes. Gute Zeit, um vorzubauen.');
    return { goal, time, options: options(G), watch: watch.slice(0, 3) };
  }

  /* Erzählmomente an Wendepunkten, jeder genau einmal (seen merkt sich, was schon erzählt ist) */
  const MOMENTS = [
    ['start', (G) => G.round === 1, 'Drei Jahre nach dem Krieg steht nur der Turm. Wer die Stadt wieder aufbaut, wird den Rat führen.'],
    ['wall', (G) => Object.keys(G.built).length > 0, 'Zum ersten Mal seit dem Krieg steht ein neues Haus für alle. In der Turmstadt brennt abends Licht.'],
    ['wyrm', (G) => G.round >= 7, 'Halbzeit. Der Schlundwyrm ist erwacht, und die Alten holen die Kinder von den Stegen.'],
    ['last', (G) => A.inFinale(G), 'Die letzten drei Runden. Der Rat wird bald gewählt: Was jetzt nicht gebaut ist, zählt nicht mehr.'],
  ];
  function moments(G, seen) {
    return MOMENTS.filter(([id, when]) => !seen.has(id) && when(G)).map(([id, , text]) => { seen.add(id); return text; });
  }

  const INTRO = 'Ich bin Pixel, dein Lotsenfunke! Unser Ziel: am Ende die meisten Punkte haben und den Rat führen. Dafür zählen Ruf, Wohnhäuser und was du aus deinen Blaupausen machst. Jede Runde wählst du zuerst eine Blaupause. Dann fang so an: Flieg zu einer grünen oder blaugrauen Insel auf gleicher Höhe und ernte sie.';

  const api = { seat, threat, place, warning, advice, news, islandHelp, preview, report, moments, INTRO };
  root.AetherCompanion = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
