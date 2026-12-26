/* Aethercore – Spiellogik ohne DOM. Der gesamte Zustand ist JSON-fähig,
   damit die Windvorschau auf einer Kopie exakt gerechnet werden kann. */
(function (root) {
  'use strict';
  const R = 5;                    // Radius 5 = 91 Felder
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const DIR_NAMES = ['Ost', 'Nordost', 'Nordwest', 'West', 'Südwest', 'Südost'];
  const LEVELS = ['Unten', 'Mitte', 'Oben'];
  const ORDERS = 5, MAX_ROUND = 14, FAME_GOAL = 40, HULL = 6;
  /* Gegen Bestien verlorener Kampf: so viel Schaden, dazu Rückzug in den Hafen */
  const BEAST_DMG = 3, WYRM_DMG = 4;
  /* Luftkampf: ab so viel Ruf Unterschied gilt ein Kapitän als ranghöher */
  const RANK_GAP = 3, UPSET_FAME = 3, UPSET_LOSS = 2, OUTCAST_LOSS = 2;
  const HOLD_STEP = 2, MAX_HOLDS = 2, HOLD_FEE = 3;       // Frachtraum-Ausbau
  /* Rundenenden bis zum Angriff: Bestien jagen Schiffe, der Schlundwyrm die Stadt */
  const FUSE = 3, WYRM_FUSE = 2, WYRM_FORCE = 2, MAX_BEASTS = 2;

  const HEROES = {
    kaelen: { name: 'Kaelen', title: 'die Windreiterin', city: 2, ether: 2, color: '#5fd38a',
      text: 'Vorausahnung: zieht beim Ernten 2 Ereignisse und wählt eines.' },
    gideon: { name: 'Gideon', title: 'der Eiserne Admiral', city: 1, ether: 3, color: '#ff6b5e',
      text: 'Taktik: zieht im Kampf 4 Schicksalsmarken und verwirft die schlechteste.' },
    rox: { name: 'Rox', title: 'der Maschinist', city: 1, ether: 3, color: '#5ab4ff',
      text: 'Schlepper: 2 Harpunen, geenterte Stücke gehen nie verloren, und das schnelle Schiff fliegt 1 Schritt weiter.' },
  };
  /* Jeden Champion gibt es weiblich und männlich; die Fähigkeit bleibt dieselbe */
  const LOOKS = {
    kaelen: { f: {}, m: { title: 'der Windreiter' } },
    gideon: { m: {}, f: { name: 'Vesper', title: 'die Eiserne Admiralin' } },
    rox: { m: {}, f: { title: 'die Maschinistin' } },
  };
  const USUAL = { kaelen: 'f', gideon: 'm', rox: 'm' };
  const heroOf = (P) => ({ ...HEROES[P.hero], ...LOOKS[P.hero][P.look || USUAL[P.hero]] });
  const faceOf = (P) => `${P.hero}-${P.look || USUAL[P.hero]}`;

  const WINDS = [
    ['Totenstille', 1, 0, 0], ['Sanfte Drift', 1, 1, 0], ['Hochwind', 2, 0, 0], ['Grundströmung', 0, 1, 1],
    ['Äther-Böe', 2, 1, 0], ['Gleichmaß', 1, 1, 1], ['Abgrundsog', 0, 0, 2], ['Kreuzströmung', 1, 0, 1],
    ['Mittsturm', 0, 2, 1], ['Steigwind', 2, 1, 1], ['Magnetischer Orkan', 2, 2, 2],
  ];

  // res: Ertrag, dmg: Schaden, gold, lore, fame; next: Fortsetzung, errand: Versprechen für den Hafen, find: Inselfund
  const EVENTS = [
    { name: 'Verlassenes Schmugglerversteck', text: 'Zwischen den Wurzeln klemmt eine rostige Kiste. Sie tickt.',
      safe: ['Stehen lassen', { res: 1 }], risk: ['Aufbrechen', { gold: 3 }, { dmg: 1 }] },
    { name: 'Singende Sporen', text: 'Leuchtende Pilze summen ein Lied aus der alten Welt.',
      safe: ['Masken auf', {}], risk: ['Sporen sammeln', { lore: 1, fame: 1 }, { res: -2 }] },
    { name: 'Magnetader', text: 'Ein blauer Riss pulsiert im Fels. Alle Nägel an Bord stellen sich auf.',
      safe: ['Abstand halten', { res: 1 }], risk: ['Anzapfen', { lore: 1, gold: 1 }, { dmg: 1 }] },
    { name: 'Rankenmaul', text: 'Eine mannshohe Blüte schnappt nach dem Lastenkran.',
      safe: ['Kappen und weg', {}], risk: ['Magen ausräumen', { gold: 2, res: 1 }, { dmg: 1 }] },
    { name: 'Wrack der Morgenstern', text: 'Ein Schiff aus der Kriegszeit hängt kopfüber an der Klippe.',
      safe: ['Loses bergen', { res: 2 }], risk: ['Kapitänskajüte', { lore: 1, gold: 2 }, { dmg: 1 }] },
    { name: 'Schwebende Bibliothek', text: 'Seiten kreisen wie Vögel um einen geborstenen Turm.',
      safe: ['Eine Seite fangen', { gold: 1 }], risk: ['Hineinklettern', { lore: 1, next: 'Der letzte Bibliothekar' }, { res: -2 }] },
    { name: 'Gestrandete Siedler', text: 'Rauchzeichen! Eine Familie harrt seit Monaten aus.',
      safe: ['Vorräte dalassen', { res: -1, fame: 2 }], risk: ['Alle mitnehmen', { fame: 2, res: 1, errand: 'familie' }, { dmg: 1 }] },
    { name: 'Kristallnest', text: 'Faustgroße Kristalle. Darüber kreist etwas mit zu vielen Flügeln.',
      safe: ['Leise ernten', {}], risk: ['Kristalle greifen', { gold: 4 }, { dmg: 1, next: 'Die Brut erwacht' }] },
    { name: 'Alter Wächter', text: 'Ein bronzener Automat hebt langsam den Kopf.',
      safe: ['Verbeugen und gehen', { res: 1 }], risk: ['Kern ausbauen', { lore: 1, fame: 2 }, { dmg: 2 }] },
    { name: 'Reiche Ernte', text: 'Selten ist eine Insel so still und so voll.',
      safe: ['Zügig laden', { res: 1 }], risk: ['Alles mitnehmen', { res: 3 }, { res: -1 }] },
    { name: 'Die Einsiedlerin', text: 'Auf der Insel wohnt jemand.', art: 6,
      safe: ['Den Brief mitnehmen', { errand: 'brief' }], risk: ['Beim Windrad helfen', { next: 'Ihr Versteck' }, { res: -1 }] },
    { name: 'Der fahrende Händler', text: 'Ein zerfetztes Segel winkt.', art: 4,
      safe: ['Kurz handeln', { res: -1, gold: 2 }], risk: ['Ihn lotsen', { errand: 'haendler' }, { dmg: 1 }] },
    /* Fortsetzungen: kommen nur nach ihrer Vorgeschichte, ohne Ernte */
    { name: 'Die Brut erwacht', text: 'Das Nest war nicht leer.', art: 7, sequel: true,
      safe: ['Vorräte opfern und fliehen', { res: -1 }], risk: ['Die Mutter vertreiben', { gold: 2, fame: 1 }, { dmg: 1 }] },
    { name: 'Der letzte Bibliothekar', text: 'Die Lampe brennt für ihn.', art: 5, sequel: true,
      safe: ['Höflich ablehnen', { gold: 1 }], risk: ['Beim Sortieren helfen', { find: 'siegel' }, { res: -1 }] },
    { name: 'Ihr Versteck', text: 'Die Einsiedlerin hat noch etwas für dich.', art: 0, sequel: true,
      safe: ['Bescheiden ablehnen', { gold: 2 }], risk: ['Hinabsteigen', { find: 'plan' }, {}] },
  ];
  const WILD = EVENTS.filter((e) => !e.sequel);              // was beim Ernten gezogen werden kann
  /* Versprechen aus den Geschichten: Sie erfüllen sich, sobald das Schiff im Hafen liegt */
  const ERRANDS = {
    familie: { icon: '👨‍👩‍👧', name: 'Die Siedlerfamilie heimbringen', reward: { fame: 1, gold: 1 },
      title: 'Die Familie ist angekommen', text: 'Am Kai fällt die Mutter einer Nachbarin um den Hals, die sie für tot gehalten hat. Das kleine Kind schenkt dir den Holzvogel. „Damit du zurückfindest“, sagt es. Am Abend spricht die halbe Stadt von euch.' },
    brief: { icon: '✉️', name: 'Den Brief zustellen', reward: { fame: 1, lore: 1 },
      title: 'Der Brief kommt an', text: 'Ihr Sohn lebt. Er liest den Brief zweimal, dann setzt er sich auf die Stufen und weint. „Sie hat mir aufgeschrieben, was sie über die alte Welt weiß. Nehmt eine Abschrift.“' },
    haendler: { icon: '💰', name: 'Der Dank des Händlers', reward: { gold: 4 },
      title: 'Der Händler bedankt sich', text: 'Er wartet schon, frisch rasiert und mit neuem Hut. „Ich zahle meine Schulden“, sagt er laut genug, dass alle es hören, und zählt dir die Münzen einzeln in die Hand.' },
  };

  /* Abfangen rettet die Stadt: Ruf sofort, dazu eine kurze Szene je nachdem, wen die Insel getroffen hätte */
  const RESCUE_FAME = 2;
  const RESCUES = {
    city: { title: 'Die Stadt ist gerettet', text: 'Deine Kanonen donnern, die Insel zerbirst hoch über dem Marktplatz. Statt Fels regnet es Staub und Blätter. Unten starren die Menschen hinauf, dann läuten alle Glocken. Am Abend kennt jedes Kind deinen Namen.' },
    own: { title: 'Dein Viertel steht noch', text: 'Du feuerst, bis die Rohre glühen. Die Insel bricht auseinander, die Trümmer verfehlen die letzten Dächer um eine Schiffslänge. Deine Nachbarn laufen auf die Gassen und winken mit allem, was sie in der Hand haben.' },
    rival: { title: 'Gerettet, die anderen', text: 'Es ist nicht dein Viertel, und du schießt trotzdem. Die Insel zerspringt über fremden Dächern. Lange bleibt es still, dann hängt jemand dort unten ein Tuch in deinen Farben aus dem Fenster. Die Stadt redet darüber.' },
  };

  /* Matrosen aus der Taverne bringen je eine Fähigkeit mit, die nur bei ihrem eigenen Einsatz wirkt */
  const SKILLS = {
    kampf: { icon: '🗡️', name: 'Raufbold', text: 'Kampf +1' },
    ernte: { icon: '🧺', name: 'Sammler', text: 'Ernte +1' },
    glueck: { icon: '🍀', name: 'Glückspilz', text: 'Wagnisse beim Ernten gelingen eine Augenzahl früher' },
    entern: { icon: '🪝', name: 'Enterspezialist', text: 'Entern: +2 gegen Widerstand' },
  };
  const SAILOR_NAMES = ['Brakka', 'Juno', 'Milo', 'Sefa', 'Orrin', 'Tilda', 'Kuno', 'Riva', 'Fenn', 'Alba', 'Dorn', 'Nika'];
  /* Fachleute wirken dauerhaft, brauchen keinen Zug und sind je einmal anstellbar */
  const STAFF = {
    schreiner: { icon: '🪚', name: 'Schreiner', gold: 4, text: 'Bauen im Viertel kostet 1 Holz weniger' },
    maurer: { icon: '🧱', name: 'Maurer', gold: 4, text: 'Bauen im Viertel kostet 1 Stein weniger' },
    gelehrte: { icon: '🔭', name: 'Wissenschaftler', gold: 5, text: '+1 Wissen in jeder geraden Runde' },
    politiker: { icon: '🎩', name: 'Politiker', gold: 4, needs: 'rat', text: 'Einfluss mit Gold kostet nur 1 Gold' },
  };
  /* Kampf und Abfangen zählen ohne Werkstätten, sonst lohnen sich Kanonen nicht */
  const baseValue = (w) => w.fight ?? w.ether;
  const fightValue = (w) => baseValue(w) + (w.skill === 'kampf' ? 1 : 0);
  /* Ab diesem Würfelwurf gelingt ein Wagnis: gute Ernter und Glückspilze brauchen weniger */
  const riskNeed = (value, skill) => 4 - (value >= 4 ? 1 : 0) - (skill === 'glueck' ? 1 : 0);
  const hull = (P) => HULL + HOLD_STEP * (P.holds || 0);

  const BUILDINGS = {
    haus: { name: 'Wohnhaus', wood: 2, stone: 1, lore: 0, text: '+2 Ruf, +1 Matrosenplatz, jedes zweite Haus +1 Angestellter' },
    werk: { name: 'Werkstatt', wood: 1, stone: 2, lore: 0, text: 'Arbeiter +1 ab nächster Runde (nicht bei Kampf und Abfangen). Gratis-Reparatur im Hafen: 1 Schaden, Stadtreparatur: 1 Gebäude mehr. Je Werkstatt, höchstens 2' },
    labor: { name: 'Labor', wood: 1, stone: 2, lore: 1, text: '+1 Gold je Runde, +3 Ruf' },
  };
  const PUBLIC = {
    handel: { name: 'Handelshaus', wood: 3, stone: 3, fame: 2, gold: 2, text: 'Ermöglicht Handel, Kanonen und eine zweite Harpune' },
    taverne: { name: 'Taverne', wood: 4, stone: 2, fame: 2, gold: 2, text: 'Ermöglicht das Anheuern' },
    rat: { name: 'Regierungssitz', wood: 2, stone: 4, fame: 3, gold: 1, text: 'Ermöglicht Einfluss für die Endwertung' },
    denkmal: { name: 'Kriegsdenkmal', wood: 5, stone: 5, fame: 5, gold: 0, text: 'Leitet das Spielende ein' },
  };
  /* Erst die Stadt, dann das Gedenken: ohne diese drei Gebäude kein Denkmal */
  const BEFORE_MONUMENT = ['handel', 'taverne', 'rat'];
  const monumentNeeds = (G) => BEFORE_MONUMENT.filter((id) => !G.built[id]).map((id) => PUBLIC[id].name);
  const TRACKS = { militaer: 'Militär', wirtschaft: 'Wirtschaft', forschung: 'Forschung' };
  /* Endwertung je Bereich: Die höhere Stufe bekommt CONTEST Punkte, bei Gleichstand beide die Hälfte */
  const CONTEST = 6, ECONOMY_FROM = 2;
  const contest = (mine, theirs) => (mine > theirs ? CONTEST : mine === theirs && mine ? CONTEST / 2 : 0);

  /* Inselfunde: statt der Ernte mitnehmen. Jeder liegt höchstens einmal an Bord. */
  const FIND_CHANCE = 0.25, SPIKE = 2;
  const FINDS = {
    plan: { icon: '📐', name: 'Baumeisterplan', text: 'Dein nächster Bau im Viertel kostet 1 Material weniger' },
    stachel: { icon: '🔱', name: 'Wyrmstachel', text: `+${SPIKE} Kampf gegen den Schlundwyrm, bis die Partie endet` },
    siegel: { icon: '🔖', name: 'Altes Siegel', text: '1 Stufe Einfluss gratis, auch ohne Regierungssitz' },
  };
  /* Aufträge der Gebäude: Steht eines, hängt dort einer aus, offen für beide. Nach dem Erfüllen folgt in der nächsten Runde ein neuer. */
  const REQUESTS = {
    handel: [
      { name: 'Marktstände zimmern', cost: { wood: 2, stone: 1 }, fame: 2, track: 'wirtschaft' },
      { name: 'Waage neu eichen', cost: { stone: 1, gold: 2 }, fame: 2, track: 'wirtschaft' },
    ],
    taverne: [
      { name: 'Bürgerwehr verpflegen', cost: { wood: 2, gold: 1 }, fame: 2, track: 'militaer' },
      { name: 'Übungsplatz abstecken', cost: { wood: 1, stone: 2 }, fame: 2, track: 'militaer' },
    ],
    rat: [
      { name: 'Chronik abschreiben', cost: { lore: 1 }, fame: 2, track: 'forschung' },
      { name: 'Sternwarte flicken', cost: { wood: 1, stone: 2 }, fame: 2, track: 'forschung' },
    ],
    denkmal: [
      { name: 'Namen in Stein meißeln', cost: { stone: 3 }, fame: 5 },
      { name: 'Gedenkfeier ausrichten', cost: { wood: 2, gold: 2 }, fame: 5 },
    ],
  };
  const requestOf = (G, id) => (works(G, id) && G.requests[id] != null ? REQUESTS[id][G.requests[id]] : null);
  const newRequest = (G, id) => { G.requests[id] = int(G, REQUESTS[id].length); };
  const costText = (c) => Object.keys(c).filter((k) => c[k]).map((k) => `${c[k]} ${NEED[k]}`).join(', ');
  const holds = (P, id) => P.finds.includes(id);
  const spend = (P, id) => { P.finds.splice(P.finds.indexOf(id), 1); };
  const spike = (P, b) => (b.boss && holds(P, 'stachel') ? SPIKE : 0);

  /* ---------- Hex-Helfer ---------- */
  const key = (q, r) => q + ',' + r;
  const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
  const CENTER = { q: 0, r: 0 };
  const inBoard = (p) => dist(p, CENTER) <= R;
  const isCity = (p) => dist(p, CENTER) <= 1;
  const inPort = (p) => dist(p, CENTER) === 2;
  const step = (p, d) => ({ q: p.q + DIRS[d][0], r: p.r + DIRS[d][1] });
  const ALL = [];
  for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) if (inBoard({ q, r })) ALL.push({ q, r });

  /* ---------- Zufall (im Zustand gespeichert) ---------- */
  function rnd(G) {
    G.seed = (G.seed + 0x6D2B79F5) | 0;
    let t = Math.imul(G.seed ^ (G.seed >>> 15), 1 | G.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const int = (G, n) => Math.floor(rnd(G) * n);
  const pick = (G, a) => a[int(G, a.length)];

  const log = (G, msg) => { G.log.push(msg); G.logged = (G.logged || 0) + 1; if (G.log.length > 80) G.log.shift(); };

  const islandAt = (G, p) => G.islands.find((i) => i.q === p.q && i.r === p.r);
  const shipAt = (G, p) => G.players.findIndex((s) => s.q === p.q && s.r === p.r);
  const beastAt = (G, p) => G.beasts.find((b) => b.q === p.q && b.r === p.r);
  const free = (G, p) => inBoard(p) && !isCity(p) && !islandAt(G, p) && shipAt(G, p) < 0 && !beastAt(G, p);

  function freshIsland(G, p, level) {
    return { id: G.nextId++, q: p.q, r: p.r, level, barren: false,
      type: rnd(G) < 0.5 ? 'wood' : 'stone', resist: 1 + int(G, 4) };
  }

  function newGame(opts = {}) {
    const heroes = opts.heroes || ['kaelen', 'gideon'];
    const G = { seed: opts.seed ?? (Math.random() * 1e9) | 0, round: 1, start: 0, current: 0, nextId: 1,
      islands: [], beasts: [], log: [], pending: null, done: {}, over: false, lastRound: false, orders: [],
      warehouse: { wood: 2, stone: 2 }, flags: [0, 0], built: {}, broken: {}, requests: {}, tales: [], players: [] };
    G.game = G.seed;                  // feste Kennung der Partie; seed selbst ändert sich mit jedem Zufall
    G.players = heroes.map((h, i) => ({
      hero: h, look: opts.looks?.[i] || USUAL[h], name: heroOf({ hero: h, look: opts.looks?.[i] }).name + (i === 0 ? ' (Du)' : ''), q: i === 0 ? -2 : 2, r: 0, level: 1,
      damage: 0, cargo: { wood: 0, stone: 0 }, stock: { wood: 1, stone: 1 }, gold: 2, lore: 0, fame: 0,
      broken: { haus: 0, werk: 0, labor: 0 }, used: { shield: 0, gun: 0 }, cannons: 0, holds: 0, harpoons: h === 'rox' ? 2 : 1, towed: [], plots: 1, houses: 0, works: 0, labs: 0,
      sailors: [{ name: 'Piet', v: 2 }, { name: 'Ysa', v: 3 }], clerks: [2], staff: [], finds: [], errands: [], tracks: { militaer: 0, wirtschaft: 0, forschung: 0 },
      workers: [], passed: false, worked: {},
      deeds: { harvest: 0, high: 0, low: 0, boards: 0, kills: 0 },
    }));
    for (let n = 0; n < 16; n++) {
      const spots = ALL.filter((p) => free(G, p) && dist(p, CENTER) >= 3);
      G.islands.push(freshIsland(G, pick(G, spots), n % 3));
    }
    for (let n = 0; n < ORDERS; n++) G.orders.push(newOrder(G));
    G.tavern = [];
    for (let n = 0; n < 3; n++) G.tavern.push(newSailor(G));
    G.wind = drawWind(G);
    G.players.forEach(refreshWorkers);
    log(G, 'Die Splitterwelt erwacht. Runde 1 beginnt.');
    return G;
  }

  function drawWind(G) {
    const w = pick(G, WINDS);
    return { name: w[0], moves: [w[3], w[2], w[1]], dir: int(G, 6) }; // Index = Ebene
  }

  function newOrder(G) {
    const tier = int(G, 3);
    const size = [3, 5, 7][tier] + int(G, 2);
    const wood = 1 + int(G, size - 1);
    const names = [['Dachbalken richten', 'Brunnen flicken', 'Stege erneuern'],
      ['Verstärkung der Stadtmauer', 'Werft ausbauen', 'Speicher anlegen'],
      ['Magnetanker schmieden', 'Halle der Gefallenen', 'Himmelsbrücke']];
    return { name: pick(G, names[tier]), wood, stone: size - wood, fame: [1, 2, 4][tier], gold: [1, 2, 3][tier] };
  }

  function newSailor(G) {
    const taken = (G.tavern || []).map((s) => s.name);
    return { name: pick(G, SAILOR_NAMES.filter((n) => !taken.includes(n))), v: 2, skill: pick(G, Object.keys(SKILLS)) };
  }

  /* near: das Schiff, dessen Lärm die Bestie anlockt; sie taucht zwei bis drei Felder daneben auf */
  function spawnBeast(G, boss, near) {
    const spots = ALL.filter((p) => free(G, p) && (near
      ? dist(p, near) >= 2 && dist(p, near) <= 3 && G.players.every((s) => dist(s, p) > 1)
      : dist(p, CENTER) >= 4 && G.players.every((s) => dist(s, p) > 2)));
    if (!spots.length) return null;
    const p = pick(G, spots), at = { id: G.nextId++, q: p.q, r: p.r };
    const b = boss
      ? { ...at, level: 1, boss: true, name: 'Schlundwyrm', power: 8, hp: 3, fuse: WYRM_FUSE, aim: wyrmAim(G) }
      : { ...at, level: near ? near.level : int(G, 3), boss: false, name: pick(G, ['Ätherqualle', 'Sturmrochen', 'Rostharpyie']), power: 4 + int(G, 2), hp: 1, fuse: FUSE };
    G.beasts.push(b);
    return b;
  }

  /* Ernten, Entern und Luftkämpfe machen Lärm: mit der Wahrscheinlichkeit p lockt das eine Bestie an */
  function lure(G, pi, p) {
    if (G.beasts.filter((b) => !b.boss).length >= MAX_BEASTS || rnd(G) >= p) return;
    const b = spawnBeast(G, false, G.players[pi]);
    if (b) log(G, `🐙 Der Lärm lockt eine Bestie an: ${b.name}, Stärke ${b.power}. Sie greift in ${b.fuse} Runden an.`);
    return b;
  }

  /* Wen eine Bestie jagt: das nächste Schiff außerhalb des Hafens (bei Gleichstand, wer die Runde beginnt) */
  function prey(G, b) {
    const out = G.players.map((P, i) => i).filter((i) => !inPort(G.players[i]));
    const far = (i) => dist(G.players[i], b) * 2 + (i === G.start ? 0 : 1);
    return out.length ? out.reduce((a, i) => (far(i) < far(a) ? i : a)) : null;
  }

  /* Der Wyrm nimmt sich reihum die öffentlichen Gebäude und die Viertel vor (null = öffentlich) */
  function wyrmAim(G, last) {
    const order = [null, 0, 1];
    let n = last === undefined ? 0 : (order.indexOf(last) + 1) % order.length;
    if (order[n] === null && !CIVIC.some((id) => G.built[id])) n++;
    return order[n];
  }

  /* Am Rundenende: Uhren laufen ab, wer bei null ist, schlägt zu */
  function beastsAct(G) {
    for (const b of G.beasts) {
      if (b.fuse > 1) { b.fuse--; continue; }
      if (b.boss) {
        log(G, `🐉 Der Schlundwyrm peitscht ${b.aim === null ? 'die öffentlichen Gebäude' : 'das Viertel von ' + G.players[b.aim].name} (Wucht ${WYRM_FORCE})!`);
        const rest = defend(G, b.aim, WYRM_FORCE);
        if (rest) strike(G, b.aim, rest);
        b.fuse = WYRM_FUSE; b.aim = wyrmAim(G, b.aim);
        continue;
      }
      const i = prey(G, b);
      if (i === null) continue;                            // alle im Hafen: sie lauert weiter
      const P = G.players[i];
      const spot = DIRS.map((_, d) => step(P, d)).filter((n) => free(G, n)).sort((x, y) => dist(x, b) - dist(y, b))[0];
      if (spot) { b.q = spot.q; b.r = spot.r; }
      b.level = P.level; b.fuse = FUSE;
      log(G, `🐙 ${b.name} fällt über das Schiff von ${P.name} her!`);
      damage(G, i, 1);
    }
  }

  /* ---------- Gebäude, Schäden, Abwehr ---------- */
  const KINDS = ['haus', 'labor', 'werk'];                  // in dieser Reihenfolge trifft es
  const COUNT = { haus: 'houses', labor: 'labs', werk: 'works' };
  const CIVIC = ['handel', 'taverne', 'rat', 'denkmal'];
  const SIDES = [0, 0, null, 1, 1, null];                   // welche Turmseite wem gehört (null: öffentliche Gebäude)
  const intact = (P, kind) => P[COUNT[kind]] - P.broken[kind];
  const works = (G, id) => !!G.built[id] && !G.broken[id];
  const forceOf = (G, isl) => (G.round < 4 || isl.resist <= 2 ? 1 : isl.resist === 3 ? 2 : 3);

  /* Ätherschild (heiles Labor, ab Forschung 2 doppelt) und Stadtgeschütz (Militärstufe, braucht Regierungssitz und heile Werkstatt):
     Ladungen, die sich mit jedem Wind erneuern */
  const shieldLeft = (P) => Math.max(0, (intact(P, 'labor') > 0 ? (P.tracks.forschung >= 2 ? 2 : 1) : 0) - P.used.shield);
  const gunLeft = (G, P) => (works(G, 'rat') && intact(P, 'werk') > 0 ? Math.max(0, P.tracks.militaer - P.used.gun) : 0);

  /* Wie viel Wucht nach Geschütz und Schild übrig bleibt */
  function defend(G, owner, force) {
    const crew = owner === null ? [G.players[G.start], G.players[1 - G.start]] : [G.players[owner]];
    for (const P of crew) {
      const n = Math.min(force, gunLeft(G, P));
      if (!n) continue;
      P.used.gun += n; force -= n;
      if (owner === null) G.flags[G.players.indexOf(P)]++;
      log(G, `💥 Stadtgeschütz (${P.name}) nimmt dem Einschlag ${n} Wucht.`);
    }
    if (owner !== null) {
      const n = Math.min(force, shieldLeft(G.players[owner]));
      if (n) { G.players[owner].used.shield += n; force -= n; log(G, `🔮 Ätherschild (${G.players[owner].name}) fängt ${n} Wucht ab.`); }
    }
    return force;
  }

  /* Ein Einschlag beschädigt bis zu "force" Gebäude. Zerstört wird nur, wenn schon alles beschädigt war. */
  function strike(G, owner, force) {
    if (owner === null) {
      const whole = CIVIC.filter((id) => works(G, id));
      if (whole.length) {
        for (const id of whole.slice(0, force)) { G.broken[id] = true; log(G, `🏚️ ${PUBLIC[id].name} ist beschädigt und fällt aus.`); }
        return;
      }
      const id = CIVIC.find((x) => G.broken[x]);
      if (id) { delete G.built[id]; delete G.broken[id]; log(G, `🔥 ${PUBLIC[id].name} ist zerstört.`); }
      else log(G, '🏰 Die Stadt bebt.');
      return;
    }
    const P = G.players[owner];
    const whole = KINDS.flatMap((k) => Array(intact(P, k)).fill(k));
    if (whole.length) {
      for (const k of whole.slice(0, force)) { P.broken[k]++; log(G, `🏚️ ${P.name}: ${BUILDINGS[k].name} beschädigt.`); }
      return;
    }
    const k = KINDS.find((x) => P.broken[x]);
    if (k) { P.broken[k]--; P[COUNT[k]]--; P.plots++; log(G, `🔥 ${P.name}: ${BUILDINGS[k].name} ist zerstört, der Bauplatz bleibt.`); }
    else if (P.plots > 0) { P.plots--; log(G, `🏰 ${P.name} verliert ein freies Bruchstück.`); }
    else log(G, '🏰 Die Stadt bebt.');
  }

  /* Inseln, die beim nächsten Wind in die Stadt krachen */
  const threats = (G) => forecast(G).hits.filter((h) => h.city && h.city.force > 0).map((h) => h.city);
  const interceptable = (G, pi, wi) => {
    const P = G.players[pi], value = baseValue(P.workers[wi]);
    return threats(G).filter((t) => {
      const i = G.islands.find((x) => x.id === t.id);
      return i && dist(i, P) === 1 && value + P.cannons >= t.force + 1;
    }).map((t) => ({ ...t, ...(({ q, r, level }) => ({ q, r, level }))(G.islands.find((x) => x.id === t.id)) }));
  };

  /* Wie viele Gebäude eine Reparatur jetzt schaffen würde */
  function repairable(G, pi, own) {
    const P = G.players[pi];
    const broken = own ? KINDS.reduce((s, k) => s + P.broken[k], 0) : CIVIC.filter((id) => G.broken[id]).length;
    return { broken, n: Math.min(broken, 1 + intact(P, 'werk'), P.stock.wood + P.stock.stone) };
  }

  const sailorWorker = (P, s) => ({ kind: 'sailor', name: s.name, skill: s.skill, ether: s.v + intact(P, 'werk'), fight: s.v, used: !!s.tired });

  /* Angeheuerte steigen im Hafen ein und können sofort handeln */
  function embark(G, P) {
    if (!inPort(P)) return;
    for (const s of P.sailors.filter((x) => x.waiting)) {
      delete s.waiting;
      P.workers.push(sailorWorker(P, s));
      log(G, `⚓ ${s.name} geht bei ${P.name} an Bord.`);
    }
  }

  function refreshWorkers(P) {
    const h = HEROES[P.hero];
    P.workers = [{ kind: 'hero', city: h.city + intact(P, 'werk'), ether: h.ether + intact(P, 'werk'), fight: h.ether, used: false }];
    P.sailors.forEach((s) => { delete s.tired; if (!s.waiting) P.workers.push(sailorWorker(P, s)); });
    P.clerks.forEach((v) => P.workers.push({ kind: 'clerk', city: v + intact(P, 'werk'), used: false }));
    P.passed = false;
    P.worked = {};                       // Tagwerk geht je Runde wieder
  }

  /* Forschung 3 mit heilem Labor: der Anführer hat je Wind zwei Einsätze, Äther oder Stadt */
  const secondWind = (P) => P.tracks.forschung >= 3 && intact(P, 'labor') > 0;
  const again = (P, w) => w.kind === 'hero' && w.used && !w.twice && secondWind(P);
  function use(w, did) { if (w.used) w.twice = true; w.used = true; w.did = did; }

  /* Welche Arbeiter dürfen für 'ether' bzw. 'city' eingesetzt werden? */
  function freeWorkers(G, pi, zone) {
    const P = G.players[pi];
    return P.workers.map((w, i) => ({ w, i })).filter(({ w }) => {
      if (w[zone] === undefined || (w.used && !again(P, w))) return false;
      if (w.kind === 'hero') return zone !== 'city' || inPort(P);   // im Hafen wählt er: Stadt oder Äther
      return true;
    }).map(({ i }) => i);
  }

  /* Ein Zug: ein Einsatz im Äther und einer in der Stadt. Was schon getan ist, fällt für den Rest des Zuges weg. */
  const workersFor = (G, pi, zone) => (pi === G.current && G.done[zone] ? [] : freeWorkers(G, pi, zone));

  const cargoUsed = (P) => P.cargo.wood + P.cargo.stone;
  const cargoFree = (P) => Math.max(0, hull(P) - P.damage - cargoUsed(P));

  function damage(G, pi, n) {
    const P = G.players[pi];
    const held = Math.min(n, shieldLeft(P));
    if (held) { P.used.shield += held; n -= held; log(G, `🔮 Der Ätherschild von ${P.name} fängt ${held} Schaden ab.`); }
    for (let k = 0; k < n; k++) {
      P.damage++;
      while (cargoUsed(P) > hull(P) - P.damage && cargoUsed(P) > 0) {
        if (P.cargo.wood >= P.cargo.stone) P.cargo.wood--; else P.cargo.stone--;
      }
    }
    if (P.damage >= HULL - 1) {          // Absturz: Notschlepp in den Hafen
      if (P.hero !== 'rox') P.towed = [];
      P.cargo = { wood: 0, stone: 0 };
      const spot = ALL.find((p) => inPort(p) && free(G, p));
      if (spot) { P.q = spot.q; P.r = spot.r; }
      log(G, `💥 Das Schiff von ${P.name} stürzt ab und wird in den Hafen geschleppt.`);
      arrive(G, pi);
      return true;
    }
    return false;
  }

  /* Niederlage gegen eine Bestie: Fracht und Schlepp sind weg (Rox rettet das Geschleppte), dann heim in den Hafen */
  function retreat(G, pi, n) {
    const P = G.players[pi];
    if (P.hero !== 'rox') P.towed = [];
    P.cargo = { wood: 0, stone: 0 };
    if (damage(G, pi, n)) return;                          // Absturz: schon abgeschleppt
    const spot = inPort(P) ? null : ALL.find((p) => inPort(p) && free(G, p));
    if (spot) { P.q = spot.q; P.r = spot.r; }
    log(G, `💥 ${P.name} flieht geschlagen in den Hafen, die Fracht ist verloren.`);
    arrive(G, pi);
  }

  /* Im Hafen: entladen, andocken, reparieren. Jeder Schaden kostet 1 Material, je heile Werkstatt ist einer frei.
     Mehr als 2 Schäden bleiben nie zurück (Notflickung). */
  function arrive(G, pi) {
    const P = G.players[pi];
    if (!inPort(P)) return;
    P.stock.wood += P.cargo.wood; P.stock.stone += P.cargo.stone;
    P.cargo = { wood: 0, stone: 0 };
    dock(G, P);
    embark(G, P);
    if (P.damage) repairShip(G, P);
    keepPromises(G, pi);
  }

  function keepPromises(G, pi) {
    const P = G.players[pi];
    for (const id of P.errands.splice(0)) {
      const e = ERRANDS[id];
      for (const [k, v] of Object.entries(e.reward)) P[k] += v;
      const summary = Object.entries(e.reward).map(([k, v]) => `+${v} ${NEED[k] || 'Ruf'}`).join(', ');
      G.tales.push({ player: pi, errand: id, icon: e.icon, title: e.title, text: e.text, summary });
      log(G, `${e.icon} ${P.name} – ${e.title}: ${summary}`);
    }
  }

  function repairShip(G, P) {
    const free = Math.min(P.damage, intact(P, 'werk'));
    const paid = Math.min(P.damage - free, P.stock.wood + P.stock.stone);
    for (let k = 0; k < paid; k++) P.stock[P.stock.wood >= P.stock.stone ? 'wood' : 'stone']--;
    const before = P.damage;
    P.damage = Math.min(2, before - free - paid);
    if (P.damage < before) log(G, `🔧 ${P.name}: Schiff repariert (${before - P.damage} Schaden${paid ? `, ${paid} Material` : ', kostenlos'}).`);
  }

  /* Geschleppte Bruchstücke werden zu Bauplätzen */
  function dock(G, P) {
    if (P.towed.length) log(G, `⚓ ${P.name}: ${P.towed.length} Bruchstück(e) ans Viertel angedockt.`);
    P.plots += P.towed.length; P.towed = [];
  }

  /* ---------- Wind ---------- */
  function relocate(G, obj, dir) {
    let p = step(obj, dir);
    if (free(G, p)) { obj.q = p.q; obj.r = p.r; return; }
    const around = DIRS.map((_, d) => step(obj, d)).filter((n) => free(G, n));
    p = around.length ? around[0] : ALL.find((n) => free(G, n));
    obj.q = p.q; obj.r = p.r;
  }

  /* Zusammenstöße des letzten Windes (Ort und Beteiligte), nur für die Darstellung */
  function hit(G, isl, dest, ids) {
    const key = ids.join('+');
    if (!G.hits.some((h) => h.key === key)) G.hits.push({ key, ids, q: (isl.q + dest.q) / 2, r: (isl.r + dest.r) / 2, level: isl.level });
  }

  function pushIsland(G, isl, dir, depth) {
    const dest = step(isl, dir);
    if (!inBoard(dest)) {                               // Absturz und neue Insel gegenüber
      let p = { q: isl.q, r: isl.r };
      const back = (dir + 3) % 6;
      while (inBoard(step(p, back)) && !isCity(step(p, back))) p = step(p, back);
      if (!free(G, p)) p = pick(G, ALL.filter((n) => dist(n, CENTER) === R && free(G, n)));
      Object.assign(isl, freshIsland(G, p || isl, isl.level));
      return;
    }
    if (isCity(dest)) {                                 // Einschlag: die Insel zerbricht an der Stadt
      const owner = SIDES[DIRS.findIndex((d) => d[0] === dest.q && d[1] === dest.r)];
      const force = forceOf(G, isl);
      hit(G, isl, dest, ['i' + isl.id, 'city']);
      G.hits[G.hits.length - 1].city = { id: isl.id, force, owner };
      log(G, `☄️ Eine Insel (Wucht ${force}) kracht ${owner === null ? 'in die öffentlichen Gebäude' : 'in ein Wohnviertel (' + G.players[owner].name + ')'}!`);
      G.islands.splice(G.islands.indexOf(isl), 1);
      const rest = defend(G, owner, force);
      G.hits[G.hits.length - 1].city.force = rest;
      if (rest) strike(G, owner, rest);
      return;
    }
    const other = islandAt(G, dest);
    if (other) {
      isl.barren = other.barren = true;
      hit(G, isl, dest, ['i' + isl.id, 'i' + other.id]);
      log(G, '🪨 Zwei Inseln prallen zusammen. Die Flora ist zerstört.');
      if (depth < 6) pushIsland(G, other, dir, depth + 1);
      if (islandAt(G, dest)) return;
    }
    const s = shipAt(G, dest);
    const b = beastAt(G, dest);
    if (s >= 0) {
      hit(G, isl, dest, ['i' + isl.id, 's' + s]);
      log(G, `🌪️ Eine Insel rammt das Schiff von ${G.players[s].name}.`);
      relocate(G, G.players[s], dir);
      damage(G, s, 1);
      arrive(G, s);
    }
    if (b) relocate(G, b, dir);
    if (free(G, dest)) { isl.q = dest.q; isl.r = dest.r; }
  }

  function applyWind(G) {
    const { dir, moves, name } = G.wind;
    log(G, `💨 ${name}: Wind nach ${DIR_NAMES[dir]}.`);
    G.hits = [];
    G.players.forEach((P) => { P.used = { shield: 0, gun: 0 }; });
    const along = (p) => { const [dq, dr] = DIRS[dir]; return (p.q + p.r / 2) * (dq + dr / 2) + 0.75 * p.r * dr; };
    for (let s = 0; s < 2; s++) {
      const movers = G.islands.filter((i) => moves[i.level] > s).sort((a, b) => along(b) - along(a));
      movers.forEach((i) => { if (G.islands.includes(i)) pushIsland(G, i, dir, 0); });
    }
  }

  /* Exakte Vorschau des nächsten Windes auf einer Kopie */
  function forecast(G) {
    const C = JSON.parse(JSON.stringify(G));
    C.round++;                                          // der Wind weht zu Beginn der nächsten Runde
    applyWind(C);
    C.round--;
    return C;
  }

  /* ---------- Aktionen im Äther ---------- */
  /* Flugreichweite in Schritten; Rox hat das schnellere Schiff */
  const range = (G, pi, wi) => G.players[pi].workers[wi].ether + 1 + (G.players[pi].hero === 'rox' ? 1 : 0);

  function reachable(G, pi, workerIdx) {
    const P = G.players[pi];
    const ap = range(G, pi, workerIdx);
    const seen = new Map([[key(P.q, P.r) + ',' + P.level, 0]]);
    const queue = [{ q: P.q, r: P.r, level: P.level, cost: 0 }];
    const out = [];
    while (queue.length) {
      const c = queue.shift();
      if (c.cost >= ap) continue;
      const next = DIRS.map((_, d) => ({ ...step(c, d), level: c.level }));
      if (c.level < 2) next.push({ q: c.q, r: c.r, level: c.level + 1 });
      if (c.level > 0) next.push({ q: c.q, r: c.r, level: c.level - 1 });
      for (const n of next) {
        if (!inBoard(n) || isCity(n)) continue;
        const k = key(n.q, n.r) + ',' + n.level;
        if (seen.has(k)) continue;
        seen.set(k, c.cost + 1);
        const node = { ...n, cost: c.cost + 1 };
        queue.push(node);
        if (free(G, n) || shipAt(G, n) === pi) out.push(node);
      }
    }
    return out;
  }

  const harvestable = (G, pi) => {
    const P = G.players[pi];
    return G.islands.filter((i) => !i.barren && i.level === P.level && dist(i, P) === 1);
  };
  const boardValue = (w) => w.ether + (w.skill === 'entern' ? 2 : 0);
  const boardable = (G, pi, wi) => {
    const P = G.players[pi];
    if (P.towed.length >= P.harpoons) return [];
    return G.islands.filter((i) => i.barren && dist(i, P) === 1 && boardValue(P.workers[wi]) >= i.resist);
  };
  const targets = (G, pi) => {
    const P = G.players[pi];
    const out = G.beasts.filter((b) => dist(b, P) === 1).map((b) => ({ type: 'beast', q: b.q, r: b.r }));
    G.players.forEach((o, i) => {
      if (i !== pi && !inPort(o) && dist(o, P) === 1) out.push({ type: 'ship', q: o.q, r: o.r, index: i });
    });
    return out;
  };

  const BAG = [-2, -1, -1, 0, 0, 1, 1, 2, 2, 3];

  function fate(G, hero) {
    const bag = BAG.slice();
    const drawn = [];
    for (let n = 0; n < (hero === 'gideon' ? 4 : 3); n++) drawn.push(bag.splice(int(G, bag.length), 1)[0]);
    if (hero === 'gideon') drawn.splice(drawn.indexOf(Math.min(...drawn)), 1);
    return { drawn, sum: drawn.reduce((a, b) => a + b, 0) };
  }

  /* Alle gleich wahrscheinlichen Züge aus dem Beutel, als Liste ihrer Summen */
  const sumCache = {};
  function fateSums(hero) {
    const n = hero === 'gideon' ? 4 : 3;
    if (!sumCache[n]) {
      sumCache[n] = [];
      (function draw(from, drawn) {
        if (drawn.length < n) { for (let i = from; i < BAG.length; i++) draw(i + 1, [...drawn, BAG[i]]); return; }
        const sum = drawn.reduce((a, b) => a + b, 0);
        sumCache[n].push(n === 4 ? sum - Math.min(...drawn) : sum);
      })(0, []);
    }
    return sumCache[n];
  }

  const sumText = (value, cannons, high, extra) => `${value} Arbeiter + ${cannons} Kanonen + ${high ? 1 : 0} Höhe${extra ? ` + ${extra} Wyrmstachel` : ''}`;

  /* Ruf im Luftkampf, für Angreifer (me) und Verteidiger (foe) bei Sieg oder Niederlage des Angreifers.
     Wer von unten gewinnt, wird gefeiert; wer als Ranghöherer angreift, wird geächtet. */
  function stakes(G, pi, oi) {
    const gap = G.players[pi].fame - G.players[oi].fame;
    const outcast = gap >= RANK_GAP ? -OUTCAST_LOSS : 0, underdog = gap <= -RANK_GAP;
    return {
      outcast: !!outcast, underdog,
      win: { me: outcast || (underdog ? UPSET_FAME : 1), foe: underdog ? -UPSET_LOSS : 0 },
      lose: { me: outcast - (outcast ? UPSET_LOSS : 0), foe: outcast ? UPSET_FAME : 1 },
    };
  }
  const gainFame = (P, n) => { P.fame = Math.max(Math.min(P.fame, 0), P.fame + n); };   // Verluste drücken nicht unter 0

  /* Kampfvorschau: exakte Siegchance und Einsatz, ohne den Zustand oder den Zufall zu verändern */
  function odds(G, pi, t, value) {
    const P = G.players[pi], mine = fateSums(P.hero);
    if (t.type === 'beast') {
      const b = beastAt(G, t);
      const base = value + P.cannons + (P.level > b.level ? 1 : 0) + spike(P, b);
      const sum = sumText(value, P.cannons, P.level > b.level, spike(P, b));
      const chance = mine.filter((s) => base + s >= b.power).length / mine.length;
      return { chance, base, sum, foe: b.power, name: b.name, hp: b.hp, fame: b.boss ? 10 : 3, lore: b.boss ? 2 : 1, gold: 1, dmg: Math.max(0, (b.boss ? WYRM_DMG : BEAST_DMG) - shieldLeft(P)) };
    }
    const O = G.players[t.index], theirs = fateSums(O.hero);
    const base = value + P.cannons + (P.level > O.level ? 1 : 0);
    const foe = 2 + O.cannons + (O.level > P.level ? 1 : 0);
    let wins = 0;
    for (const a of mine) for (const d of theirs) if (base + a > foe + d) wins++;
    return { chance: wins / (mine.length * theirs.length), base, foe, sum: sumText(value, P.cannons, P.level > O.level), foeSum: `2 Grundwert + ${O.cannons} Kanonen + ${O.level > P.level ? 1 : 0} Höhe`, name: O.name, stakes: stakes(G, pi, t.index), cannon: O.cannons > 0 && P.cannons < 3, dmg: Math.max(0, 1 - shieldLeft(P)) };
  }

  function fight(G, pi, t, value) {
    const P = G.players[pi];
    const mine = fate(G, P.hero);
    if (t.type === 'beast') {
      const b = beastAt(G, t);
      const atk = value + P.cannons + (P.level > b.level ? 1 : 0) + spike(P, b) + mine.sum;
      const text = sumText(value, P.cannons, P.level > b.level, spike(P, b));
      const marks = mine.drawn.map((x) => (x > 0 ? '+' : '') + x).join(' ');
      if (atk >= b.power) {
        b.hp--;
        if (b.boss) b.power--;                             // jeder Treffer schwächt den Wyrm
        log(G, `⚔️ ${P.name} trifft ${b.name}: ${atk} gegen ${b.power} (${text}, Marken ${marks}).`);
        if (b.hp <= 0) {
          const fame = b.boss ? 10 : 3;
          P.deeds.kills++;
          P.fame += fame; P.lore += b.boss ? 2 : 1; P.gold += 1;
          G.beasts.splice(G.beasts.indexOf(b), 1);
          log(G, `🏆 ${b.name} ist besiegt! +${fame} Ruf und Altes Wissen für ${P.name}.`);
        }
      } else {
        log(G, `⚔️ ${b.name} wehrt ${P.name} ab: ${atk} gegen ${b.power} (${text}, Marken ${marks}).`);
        lure(G, pi, 0.2);                                  // der Lärm bleibt am Kampfplatz
        retreat(G, pi, b.boss ? WYRM_DMG : BEAST_DMG);
        return;
      }
      lure(G, pi, 0.2);
      return;
    }
    const oi = t.index, O = G.players[oi];
    const theirs = fate(G, O.hero);
    const atk = value + P.cannons + (P.level > O.level ? 1 : 0) + mine.sum;
    const def = 2 + O.cannons + (O.level > P.level ? 1 : 0) + theirs.sum;
    const [wi, li] = atk > def ? [pi, oi] : [oi, pi];
    const W = G.players[wi], L = G.players[li];
    let loot;
    if (cargoUsed(L) > 0) {
      let n = 0;
      for (; n < 3 && cargoUsed(L) > 0 && cargoFree(W) > 0; n++) {
        const k = L.cargo.wood >= L.cargo.stone ? 'wood' : 'stone';
        L.cargo[k]--; W.cargo[k]++;
      }
      loot = `${n} Ressourcen`;
    } else if (L.gold > 0) { L.gold--; W.gold++; loot = '1 Gold'; } else loot = 'nichts';
    if (L.cannons > 0 && W.cannons < 3) { L.cannons--; W.cannons++; loot += ' und 1 Kanone'; }
    const st = stakes(G, pi, oi), fame = atk > def ? st.win : st.lose;
    const changes = [[P, fame.me], [O, fame.foe]].filter(([, n]) => n).map(([X, n]) => { const was = X.fame; gainFame(X, n); return [X, X.fame - was]; });
    log(G, `⚔️ Luftkampf ${atk} gegen ${def}: ${W.name} siegt und erbeutet ${loot}.`);
    if (st.outcast) log(G, `🗯️ Die Stadt ächtet ${P.name}: ein Angriff auf Schwächere.`);
    if (changes.length) log(G, `📣 ${changes.map(([X, n]) => `${X.name} ${n > 0 ? '+' : ''}${n} Ruf`).join(', ')}.`);
    damage(G, li, 1);
    lure(G, pi, 0.25);
  }

  /* ---------- Ernten und Ereignisse ---------- */
  function startHarvest(G, pi, island, value, skill) {
    const P = G.players[pi];
    const events = [pick(G, WILD)];
    if (P.hero === 'kaelen') events.push(pick(G, WILD.filter((e) => e !== events[0])));
    const loose = Object.keys(FINDS).filter((id) => !holds(P, id));
    const find = loose.length && rnd(G) < FIND_CHANCE ? pick(G, loose) : null;
    G.pending = { player: pi, islandId: island.id, find, base: 2 + Math.floor(value / 2) + (skill === 'ernte' ? 1 : 0), type: island.type, value,
      need: riskNeed(value, skill),
      events: events.map((e) => EVENTS.indexOf(e)) };
  }

  const barren = (G, id) => { const isl = G.islands.find((i) => i.id === id); if (isl) isl.barren = true; };

  /* risk: true = wagen, false = sicher, 'find' = statt der Ernte den Fund bergen */
  function resolveEvent(G, eventNo, risk) {
    const pd = G.pending, P = G.players[pd.player];
    if (risk === 'find') {
      if (!pd.find) return null;
      const f = FINDS[pd.find];
      P.finds.push(pd.find);
      barren(G, pd.islandId);
      G.pending = null;
      G.scene = null;
      log(G, `${f.icon} ${P.name} birgt einen Fund: ${f.name}.`);
      lure(G, pd.player, 0.08);
      return `${f.name}: ${f.text}.`;
    }
    const ev = EVENTS[pd.events[eventNo]];
    let fx, roll = 0;
    if (risk) { roll = 1 + int(G, 6); fx = ev.risk[roll >= pd.need ? 1 : 2]; } else fx = ev.safe[1];
    const change = pd.base + (fx.res || 0);                    // in Fortsetzungen ist base 0: dann geht auch Fracht verloren
    const amount = ev.sequel && change < 0 ? -Math.min(P.cargo[pd.type], -change) : Math.min(cargoFree(P), Math.max(0, change));
    P.cargo[pd.type] += amount;
    P.gold += fx.gold || 0; P.lore += fx.lore || 0; P.fame += fx.fame || 0;
    barren(G, pd.islandId);
    G.pending = null;
    const parts = ev.sequel && !amount ? [] : [`${amount < 0 ? '−' : '+'}${Math.abs(amount)} ${pd.type === 'wood' ? 'Holz' : 'Stein'}`];
    if (fx.gold) parts.push(`+${fx.gold} Gold`);
    if (fx.lore) parts.push(`+${fx.lore} Wissen`);
    if (fx.fame) parts.push(`+${fx.fame} Ruf`);
    const shielded = Math.min(fx.dmg || 0, shieldLeft(P));
    if (shielded) parts.push(`Ätherschild fängt ${shielded} Schaden`);
    if (fx.dmg > shielded) parts.push(`${fx.dmg - shielded} Schaden`);
    if (fx.errand) { P.errands.push(fx.errand); parts.push(`Versprechen: ${ERRANDS[fx.errand].name}`); }
    if (fx.find) {
      if (holds(P, fx.find)) { P.gold += 2; parts.push('+2 Gold'); }
      else { P.finds.push(fx.find); parts.push(`Fund: ${FINDS[fx.find].name}`); }
    }
    if (!parts.length) parts.push('nichts gewonnen, nichts verloren');
    const summary = (risk ? `Würfel ${roll}: ${roll >= pd.need ? 'Erfolg' : 'Fehlschlag'}. ` : '') + parts.join(', ');
    log(G, `🌿 ${P.name} – ${ev.name}: ${summary}`);
    // vor dem Schaden: beim Absturz wäre das Schiff schon fort
    const beast = ev.sequel ? null : lure(G, pd.player, risk && roll < pd.need ? 0.5 : 0.08);
    const crashed = !!fx.dmg && damage(G, pd.player, fx.dmg);
    if (fx.errand && inPort(P)) keepPromises(G, pd.player);   // schon im Hafen: gleich einlösen
    G.scene = { event: pd.events[eventNo], ending: !risk ? 'safe' : roll >= pd.need ? 'win' : 'lose', roll, summary, crashed, shielded,
      beast: beast ? { name: beast.name, power: beast.power, fuse: beast.fuse } : null };
    if (fx.next && !crashed) G.pending = { player: pd.player, base: 0, type: pd.type, need: pd.need, find: null,
      events: [EVENTS.findIndex((e) => e.name === fx.next)] };
    return summary;
  }

  /* ---------- Stadt ---------- */
  function buildCost(P, id, value) {
    const b = BUILDINGS[id];
    const c = { wood: b.wood, stone: b.stone, lore: b.lore };
    if (value >= 3) { if (c.stone >= c.wood) c.stone--; else c.wood--; }
    if (P.staff.includes('schreiner')) c.wood = Math.max(0, c.wood - 1);
    if (P.staff.includes('maurer')) c.stone = Math.max(0, c.stone - 1);
    if (holds(P, 'plan')) { const k = c.stone >= c.wood ? 'stone' : 'wood'; c[k] = Math.max(0, c[k] - 1); }
    return c;
  }
  const canPay = (have, c) => have.wood >= c.wood && have.stone >= c.stone;

  /* Was zu einer Zahlung noch fehlt, in Worten (leer = bezahlbar) */
  const NEED = { wood: 'Holz', stone: 'Stein', gold: 'Gold', lore: 'Wissen' };
  const lack = (have, need, where = '') => Object.keys(NEED).filter((k) => (need[k] || 0) > have[k])
    .map((k) => `${need[k] - have[k]} ${NEED[k]}${where}`);

  const trackGold = (P) => (P.staff.includes('politiker') ? 1 : 2);

  /* Wie sich die Endwertung durch eine weitere Stufe ändert: für mich (own) und für die Gegenseite (rival) */
  function trackSwing(G, pi, id) {
    const mine = G.players[pi].tracks[id], theirs = G.players[1 - pi].tracks[id];
    return { own: contest(mine + 1, theirs) - contest(mine, theirs), rival: contest(theirs, mine + 1) - contest(theirs, mine) };
  }
  const swingText = ({ own, rival }) => [own ? `jetzt +${own} Punkte` : '', rival ? `Gegner −${-rival}` : ''].filter(Boolean).join(', ') || 'Punkte unverändert';

  const hireFee = (value) => Math.max(2, 6 - value);
  const hasRoom = (P) => P.sailors.length < 2 + intact(P, 'haus');
  const sailorText = (s) => `${s.name} (Äther ${s.v}${s.skill ? `, ${SKILLS[s.skill].name}` : ''})`;

  /* Fehlt zum Bauen oder Liefern nur Material, das sich im Handelshaus ertauschen ließe? */
  function swappable(G, P, c) {
    const short = { wood: Math.max(0, c.wood - P.stock.wood), stone: Math.max(0, c.stone - P.stock.stone) };
    return works(G, 'handel') && ['wood', 'stone'].some((k) => {
      const other = k === 'wood' ? 'stone' : 'wood';
      return short[k] > 0 && !short[other] && P.stock[other] - c[other] >= 2 * short[k];
    });
  }

  /* Liste aller Stadtaktionen samt Kosten und dem, was fehlt, für UI und KI */
  function cityOptions(G, pi, value, kind) {
    const P = G.players[pi], out = [];
    const add = (id, label, cost, effect, missing, swap) => {
      const miss = missing.filter(Boolean);
      out.push({ id, label, cost, detail: `${cost} · ${effect}`, missing: miss, ok: !miss.length, swap: !!(miss.length && swap) });
    };
    const house = (id) => (works(G, id) ? '' : `${PUBLIC[id].name}${G.broken[id] ? ' (beschädigt)' : ''}`);
    for (const [id, b] of Object.entries(BUILDINGS)) {
      const c = buildCost(P, id, value);
      add('build:' + id, `${b.name} bauen`, `${c.wood} Holz, ${c.stone} Stein${c.lore ? `, ${c.lore} Wissen` : ''}`, `${b.text}${holds(P, 'plan') ? ' · mit Baumeisterplan' : ''}`,
        [...lack({ ...P.stock, lore: P.lore }, c), P.plots > 0 ? '' : '1 freier Bauplatz',
          id === 'werk' && P.works >= 2 ? 'nicht möglich: höchstens 2 Werkstätten' : ''],
        swappable(G, P, c) && P.plots > 0 && P.lore >= c.lore && !(id === 'werk' && P.works >= 2));
    }
    /* Tagwerk: kostet nichts, bringt den halben Wert, je Art einmal pro Runde; nur für Angestellte */
    const wage = Math.ceil(value / 2);
    for (const [to, job, label] of [['wood', 'rubble', 'Trümmer räumen: Holz'], ['stone', 'rubble', 'Trümmer räumen: Stein'], ['gold', 'port', 'Am Hafen aushelfen']])
      add('work:' + to, label, 'Tagwerk', `+${wage} ${NEED[to]}`,
        [kind === 'hero' ? 'nicht möglich: nur für Angestellte' : '', P.worked[job] ? 'nicht möglich: diese Runde schon getan' : '']);
    for (const own of [true, false]) {
      const { broken, n } = repairable(G, pi, own);
      if (broken) add('repair:' + (own ? 'own' : 'city'), own ? 'Eigenes Viertel reparieren' : 'Öffentliche Gebäude reparieren',
        'je 1 Holz oder Stein', `${Math.max(1, n)} von ${broken} beschädigt${own ? '' : ' · je 1 Fähnchen'}`, [n > 0 ? '' : '1 Holz oder Stein']);
    }
    G.orders.forEach((o, i) => add('order:' + i, `Stadtlieferung: ${o.name}`, `${o.wood} Holz, ${o.stone} Stein`,
      `offen für alle · ${o.fame} Ruf, ${o.gold} Gold, 1 Fähnchen`, lack(P.stock, o), swappable(G, P, o)));
    for (const id of CIVIC) {
      const r = requestOf(G, id);
      if (!r) continue;
      const gain = r.track && P.tracks[r.track] < 3 ? ` · Einfluss ${TRACKS[r.track]} +1` : '';
      add('request:' + id, `${PUBLIC[id].name}: ${r.name}`, costText(r.cost), `offen für alle · ${r.fame} Ruf${gain}${r.cost.wood || r.cost.stone ? ' · nicht ins Stadtlager' : ''}`,
        lack({ ...P.stock, gold: P.gold, lore: P.lore }, r.cost),
        swappable(G, P, { wood: 0, stone: 0, ...r.cost }) && P.gold >= (r.cost.gold || 0) && P.lore >= (r.cost.lore || 0));
    }
    for (const [id, b] of Object.entries(PUBLIC)) {
      if (G.built[id]) continue;
      add('public:' + id, `${b.name} errichten`, `Stadtlager: ${b.wood} Holz, ${b.stone} Stein`,
        `${b.fame} Ruf je Bauherr und Fähnchen · ${b.text}`, [...(id === 'denkmal' ? monumentNeeds(G) : []), ...lack(G.warehouse, b, ' im Stadtlager')]);
    }
    add('cannon', 'Kanone kaufen', '3 Gold', 'Kampfkraft +1',
      [house('handel'), ...lack(P, { gold: 3 }), P.cannons < 3 ? '' : 'nicht möglich: höchstens 3 Kanonen']);
    if (P.holds < MAX_HOLDS) add('hold', 'Frachtraum ausbauen', `${HOLD_FEE} Gold`, `+${HOLD_STEP} Frachtplätze (jetzt ${hull(P)})`,
      [house('handel'), ...lack(P, { gold: HOLD_FEE })]);
    if (P.harpoons < 2) add('harpoon', 'Zweite Harpune kaufen', '4 Gold', 'zwei Bruchstücke gleichzeitig schleppen',
      [house('handel'), ...lack(P, { gold: 4 })]);
    const goods = P.stock.wood + P.stock.stone, depot = G.warehouse.wood + G.warehouse.stone;
    add('market', 'Schwarzmarkt', '2 Ressourcen', '2 Gold',
      [house('handel'), goods < 2 ? `${2 - goods} Holz oder Stein` : '']);
    add('steal', 'Korruption', '1 Gold', '2 Ressourcen aus dem Stadtlager, −1 Ruf',
      [house('handel'), ...lack(P, { gold: 1 }), depot < 2 ? `${2 - depot} Ressource(n) im Stadtlager` : '']);
    for (const [from, to] of [['wood', 'stone'], ['stone', 'wood']])
      add('swap:' + from, `Tausch: 2 ${NEED[from]} gegen 1 ${NEED[to]}`, `2 ${NEED[from]}`, `1 ${NEED[to]}`,
        [house('handel'), P.stock[from] >= 2 ? '' : `${2 - P.stock[from]} ${NEED[from]}`]);
    const fee = hireFee(value);
    const hire = (id, label, effect) => add(id, label, `${fee} Gold`, effect, [house('taverne'), ...lack(P, { gold: fee })]);
    if (!works(G, 'taverne')) {
      hire('hire', 'Matrosen anheuern', 'mit Fähigkeit, geht im Hafen sofort an Bord');
      add('staff', 'Fachleute anstellen', '4–5 Gold', 'Schreiner, Maurer, Wissenschaftler, Politiker', [house('taverne')]);
    } else {
      G.tavern.forEach((s, i) => {
        const what = `${SKILLS[s.skill].icon} ${SKILLS[s.skill].text}`;
        if (hasRoom(P)) return hire('hire:' + i, `Anheuern: ${sailorText(s)}`, what);
        const seen = new Set([s.v + s.skill]);                 // Gleiches gegen Gleiches bringt nichts
        P.sailors.forEach((old, j) => {
          if (seen.has(old.v + old.skill)) return;
          seen.add(old.v + old.skill);
          hire(`hire:${i}:${j}`, `${sailorText(s)} ersetzt ${sailorText(old)}`, what);
        });
      });
      for (const [id, s] of Object.entries(STAFF))
        if (!P.staff.includes(id)) add('staff:' + id, `${s.name} anstellen`, `${s.gold} Gold`, s.text,
          [s.needs ? house(s.needs) : '', ...lack(P, { gold: s.gold })]);
    }
    const pays = [['lore', { lore: 1 }, '1 Wissen'], ['gold', { gold: trackGold(P) }, `${trackGold(P)} Gold`],
      ...(holds(P, 'siegel') ? [['siegel', {}, 'dem Alten Siegel']] : [])];
    for (const [id, name] of Object.entries(TRACKS))
      for (const [pay, price, label] of pays) {
        const missing = [pay === 'siegel' ? '' : house('rat'), ...lack(P, price), P.tracks[id] < 3 ? '' : 'nicht möglich: höchste Stufe erreicht'];
        const gain = missing.some(Boolean) ? '' : ` · ${swingText(trackSwing(G, pi, id))}`;
        add(`track:${id}:${pay}`, `Einfluss: ${name} mit ${label}`, label,
          `Stufe ${P.tracks[id]} → ${P.tracks[id] + 1}${gain}${id === 'militaer' ? ' · Stadtgeschütz +1 (braucht eine Werkstatt)' : id === 'forschung' ? ' · ab Stufe 2 doppelter Ätherschild, ab Stufe 3 Anführer mit zwei Einsätzen je Wind' : ` · ab Stufe ${ECONOMY_FROM} +1 Gold je Runde (braucht ein Wohnhaus)`}`,
          missing);
      }
    return out;
  }

  function doCity(G, pi, id, value) {
    const P = G.players[pi];
    const [kind, arg, pay] = id.split(':');
    const take = (from, to) => { const k = from.wood >= from.stone ? 'wood' : 'stone'; from[k]--; if (to) to[k]++; };
    if (kind === 'work') {
      const n = Math.ceil(value / 2);
      if (arg === 'gold') { P.gold += n; P.worked.port = true; } else { P.stock[arg] += n; P.worked.rubble = true; }
      log(G, `🧹 ${P.name}, Tagwerk: ${arg === 'gold' ? 'am Hafen ausgeholfen' : 'Trümmer geräumt'}, +${n} ${NEED[arg]}${arg === 'gold' ? '' : ' ins eigene Lager'}.`);
    } else if (kind === 'repair') {
      const own = arg === 'own';
      let { n } = repairable(G, pi, own);
      for (let k = 0; k < n; k++) P.stock[P.stock.wood >= P.stock.stone ? 'wood' : 'stone']--;
      if (!own) G.flags[pi] += n;
      log(G, `🛠️ ${P.name}: ${n} ${own ? 'Gebäude im eigenen Viertel' : 'öffentliche Gebäude'} repariert.`);
      if (own) for (const k of ['werk', 'labor', 'haus']) { const m = Math.min(n, P.broken[k]); P.broken[k] -= m; n -= m; }
      else for (const id of CIVIC) if (n > 0 && G.broken[id]) { delete G.broken[id]; n--; }
    } else if (kind === 'build') {
      const c = buildCost(P, arg, value);
      P.stock.wood -= c.wood; P.stock.stone -= c.stone; P.lore -= c.lore; P.plots--;
      if (holds(P, 'plan')) spend(P, 'plan');
      if (arg === 'haus') { P.houses++; P.fame += 2; if (P.houses % 2 === 0) P.clerks.push(1); }   // nur jedes zweite Haus, sonst zu viele Einsätze
      if (arg === 'werk') P.works++;
      if (arg === 'labor') { P.labs++; P.fame += 3; }
      log(G, `🔨 ${P.name} baut: ${BUILDINGS[arg].name}.`);
    } else if (kind === 'order') {
      const o = G.orders[+arg];
      P.stock.wood -= o.wood; P.stock.stone -= o.stone;
      G.warehouse.wood += o.wood; G.warehouse.stone += o.stone;
      P.fame += o.fame; P.gold += o.gold; G.flags[pi]++;
      log(G, `📦 ${P.name} liefert: ${o.name}. ${o.wood} Holz, ${o.stone} Stein ins Stadtlager, +${o.fame} Ruf, +${o.gold} Gold, 1 Fähnchen.`);
      G.orders[+arg] = newOrder(G);
    } else if (kind === 'public') {
      const b = PUBLIC[arg];
      G.warehouse.wood -= b.wood; G.warehouse.stone -= b.stone; G.built[arg] = pi + 1;
      newRequest(G, arg);
      const paid = [];
      G.players.forEach((X, i) => {
        const shares = Math.min((i === pi ? 1 : 0) + G.flags[i], 3);
        X.fame += b.fame * shares; X.gold += b.gold * shares;
        if (shares) paid.push(`${X.name} +${b.fame * shares} Ruf${b.gold ? `, +${b.gold * shares} Gold` : ''}`);
      });
      G.flags = G.flags.map(() => 0);
      log(G, `🏛️ ${P.name} errichtet: ${b.name}! Aus dem Stadtlager: ${b.wood} Holz, ${b.stone} Stein. Lohn: ${paid.join('; ')}.`);
    } else if (kind === 'request') {
      const r = requestOf(G, arg);
      for (const [k, v] of Object.entries(r.cost)) { if (k === 'wood' || k === 'stone') P.stock[k] -= v; else P[k] -= v; }
      P.fame += r.fame;
      if (r.track && P.tracks[r.track] < 3) P.tracks[r.track]++;
      delete G.requests[arg];
      log(G, `📌 ${P.name} erfüllt für ${PUBLIC[arg].name}: ${r.name} (+${r.fame} Ruf).`);
    } else if (kind === 'cannon') { P.gold -= 3; P.cannons++; log(G, `💣 ${P.name} rüstet eine Kanone nach.`); }
    else if (kind === 'hold') { P.gold -= HOLD_FEE; P.holds++; log(G, `📦 ${P.name} baut den Frachtraum auf ${hull(P)} Plätze aus.`); }
    else if (kind === 'harpoon') { P.gold -= 4; P.harpoons++; log(G, `🪝 ${P.name} kauft eine zweite Harpune.`); }
    else if (kind === 'market') { take(P.stock); take(P.stock); P.gold += 2; log(G, `🪙 ${P.name} handelt auf dem Schwarzmarkt.`); }
    else if (kind === 'steal') { P.gold--; take(G.warehouse, P.stock); take(G.warehouse, P.stock); P.fame--; log(G, `🗝️ ${P.name} bedient sich am Stadtlager.`); }
    else if (kind === 'hire') {
      const s = G.tavern[+arg];
      P.gold -= hireFee(value);
      const hired = { ...s, waiting: true };
      if (pay === undefined) P.sailors.push(hired);
      else {
        const old = P.sailors[+pay];
        P.sailors[+pay] = hired;
        const k = P.workers.findIndex((w) => w.kind === 'sailor' && w.name === old.name && w.skill === old.skill);
        if (old.tired || (k >= 0 && P.workers[k].used)) hired.tired = true;   // Ersatz bringt keinen zweiten Einsatz
        if (k >= 0) P.workers.splice(k, 1);
      }
      G.tavern[+arg] = newSailor(G);
      log(G, `🍺 ${P.name} heuert ${s.name} an (${SKILLS[s.skill].name}).`);
      embark(G, P);
    }
    else if (kind === 'staff') { P.gold -= STAFF[arg].gold; P.staff.push(arg); log(G, `🤝 ${P.name} stellt an: ${STAFF[arg].name}.`); }
    else if (kind === 'swap') {
      const to = arg === 'wood' ? 'stone' : 'wood';
      P.stock[arg] -= 2; P.stock[to]++;
      log(G, `⚖️ ${P.name} tauscht 2 ${NEED[arg]} gegen 1 ${NEED[to]}.`);
    }
    else if (kind === 'track') {
      if (pay === 'siegel') spend(P, 'siegel'); else if (pay === 'lore') P.lore--; else P.gold -= trackGold(P);
      P.tracks[arg]++;
      log(G, `📜 ${P.name} gewinnt Einfluss: ${TRACKS[arg]} Stufe ${P.tracks[arg]}.`);
    }
  }

  /* ---------- Zugfolge ---------- */
  function score(G, pi) {
    const P = G.players[pi], R = G.players[1 - pi];
    const parts = { Ruf: P.fame, Wohnhäuser: 2 * intact(P, 'haus') };
    const how = { Ruf: 'gesammelter Ruf', Wohnhäuser: `${intact(P, 'haus')} heile Wohnhäuser × 2` };
    for (const [id, name] of Object.entries(TRACKS)) {
      parts[name] = contest(P.tracks[id], R.tracks[id]);
      how[name] = `Stufe ${P.tracks[id]} gegen ${R.tracks[id]}`;
    }
    return { parts, how, total: Object.values(parts).reduce((a, b) => a + b, 0) };
  }

  const hasMove = (G, pi) => freeWorkers(G, pi, 'ether').length || freeWorkers(G, pi, 'city').length;

  function nextTurn(G) {
    if (G.pending || G.over) return;
    G.done = {};
    G.players.forEach((P, i) => { if (!hasMove(G, i)) P.passed = true; });
    if (G.players.every((P) => P.passed)) return endRound(G);
    let n = (G.current + 1) % G.players.length;
    while (G.players[n].passed) n = (n + 1) % G.players.length;
    G.current = n;
  }

  /* Nach einem Einsatz bleibt man am Zug, solange die andere Seite noch geht */
  function afterAction(G) {
    if (G.pending || G.over || G.current === G.manual) return;   // wer manuell spielt, beendet den Zug selbst
    if (workersFor(G, G.current, 'ether').length || workersFor(G, G.current, 'city').length) return;
    nextTurn(G);
  }

  function endRound(G) {
    const goal = works(G, 'denkmal') && G.players.some((P) => P.fame >= FAME_GOAL);
    if (goal || G.round >= MAX_ROUND) {
      G.over = true;
      log(G, goal ? '🏁 Das Denkmal steht. Die Stadt wählt den Vorsitz.' : '🏁 Die Zeit ist um. Die Stadt wählt den Vorsitz.');
      return;
    }
    G.round++;
    G.start = (G.start + 1) % G.players.length;
    G.current = G.start;
    delete G.preWind;
    G.preWind = JSON.parse(JSON.stringify(G));             // Stand vor dem Wind, nur für die Darstellung
    applyWind(G);
    G.wind = drawWind(G);
    G.players.forEach((P, i) => {
      P.gold += intact(P, 'labor') + (P.tracks.wirtschaft >= ECONOMY_FROM && intact(P, 'haus') > 0 ? 1 : 0);
      if (G.round % 2 === 0 && P.staff.includes('gelehrte')) P.lore++;
      arrive(G, i); refreshWorkers(P);
    });
    G.orders.shift(); G.orders.push(newOrder(G));           // der älteste Auftrag wird abgehängt
    G.tavern.shift(); G.tavern.push(newSailor(G));          // in der Taverne wechselt jede Runde ein Gesicht
    for (const id of CIVIC) if (G.built[id] && G.requests[id] == null) newRequest(G, id);
    beastsAct(G);
    // Die Welt wächst nach: kahle Ränder werden neu besiedelt
    const green = G.islands.filter((x) => !x.barren).length;
    for (const isl of G.islands.filter((x) => x.barren && dist(x, CENTER) >= 4).slice(0, Math.max(0, 7 - green))) isl.barren = false;
    while (G.islands.length < 14) {
      const spots = ALL.filter((p) => free(G, p) && dist(p, CENTER) === R);
      G.islands.push(freshIsland(G, pick(G, spots), int(G, 3)));
    }
    if (G.round % 3 === 0 && G.beasts.filter((b) => !b.boss).length < MAX_BEASTS) spawnBeast(G, false);
    if (G.round === 7) { spawnBeast(G, true); log(G, `🐉 Aus dem Abgrund steigt der Schlundwyrm! Drei Treffer bezwingen ihn, jeder schwächt ihn, sonst greift er alle ${WYRM_FUSE} Runden die Stadt an.`); }
    log(G, `— Runde ${G.round} —`);
    if (!hasMove(G, G.current)) nextTurn(G);
  }

  /* Wofür ein Arbeiter in dieser Runde eingesetzt wurde, für die Anzeige */
  const DID = { fly: 'geflogen', harvest: 'geerntet', board: 'geentert', fight: 'gekämpft', intercept: 'abgefangen', city: 'Stadt' };

  /* Eine Aktion ausführen. a = {type, worker, ...} */
  function act(G, a) {
    if (G.over || G.pending) return false;
    const pi = G.current, P = G.players[pi];
    if (a.type === 'pass') { P.passed = true; log(G, `${P.name} passt.`); nextTurn(G); return true; }
    if (a.type === 'end') {                               // Zug beenden, ohne die Runde zu passen
      if (!G.done.ether && !G.done.city) return false;
      nextTurn(G); return true;
    }
    const zone = a.type === 'city' ? 'city' : 'ether';
    if (!workersFor(G, pi, zone).includes(a.worker)) return false;
    const w = P.workers[a.worker], value = w[zone];
    if (a.type === 'fly') {
      const t = reachable(G, pi, a.worker).find((n) => n.q === a.q && n.r === a.r && n.level === a.level);
      if (!t) return false;
      P.q = t.q; P.r = t.r; P.level = t.level;
      arrive(G, pi);
    } else if (a.type === 'harvest') {
      const isl = harvestable(G, pi).find((i) => i.q === a.q && i.r === a.r);
      if (!isl || !cargoFree(P)) return false;
      use(w, DID.harvest);
      P.deeds.harvest++;
      if (isl.level === 2) P.deeds.high++;
      if (isl.level === 0) P.deeds.low++;
      G.done.ether = true;
      startHarvest(G, pi, isl, value, w.skill);
      return true;                       // Zugwechsel erst nach resolve()
    } else if (a.type === 'board') {
      const isl = boardable(G, pi, a.worker).find((i) => i.q === a.q && i.r === a.r);
      if (!isl) return false;
      P.towed.push(isl.id);
      P.deeds.boards++;
      G.islands.splice(G.islands.indexOf(isl), 1);
      log(G, `🪝 ${P.name} entert ein Bruchstück und nimmt es in Schlepp.`);
      if (inPort(P)) dock(G, P);                          // schon im Hafen: sofort andocken
      else lure(G, pi, 0.25);
    } else if (a.type === 'intercept') {
      const t = interceptable(G, pi, a.worker).find((i) => i.q === a.q && i.r === a.r);
      if (!t) return false;
      G.islands.splice(G.islands.findIndex((i) => i.id === t.id), 1);
      G.flags[pi]++;
      P.fame += RESCUE_FAME;
      const summary = `+${RESCUE_FAME} Ruf, +1 Fähnchen`;
      G.tales.push({ player: pi, icon: '🛡️', ...RESCUES[t.owner === null ? 'city' : t.owner === pi ? 'own' : 'rival'], summary, sound: 'crash' });
      log(G, `🛡️ ${P.name}: Insel (Wucht ${t.force}) vor der Stadt abgefangen, ${summary}.`);
    } else if (a.type === 'fight') {
      const t = targets(G, pi).find((x) => x.q === a.q && x.r === a.r);
      if (!t) return false;
      fight(G, pi, t, fightValue(w));
    } else if (a.type === 'city') {
      const o = cityOptions(G, pi, value, w.kind).find((x) => x.id === a.id);
      if (!o || !o.ok) return false;
      doCity(G, pi, a.id, value);
    } else return false;
    use(w, DID[a.type]);
    G.done[zone] = true;
    afterAction(G);
    return true;
  }

  function resolve(G, eventNo, risk) {
    if (!G.pending) return null;
    const s = resolveEvent(G, eventNo, risk);
    if (s !== null) afterAction(G);
    return s;
  }

  const api = { monumentNeeds, baseValue, riskNeed, hull, stakes, RANK_GAP, MAX_HOLDS, SKILLS, STAFF, ERRANDS, FINDS, REQUESTS, SPIKE, fightValue, hasRoom, trackGold, buildCost, prey, R, HULL, MAX_ROUND, FAME_GOAL, DIRS, DIR_NAMES, LEVELS, HEROES, heroOf, faceOf, EVENTS, BUILDINGS, PUBLIC, TRACKS, ALL,
    dist, isCity, inPort, inBoard, newGame, act, odds, resolve, forecast, range, reachable, harvestable, boardable, boardValue, targets,
    workersFor, cityOptions, cargoUsed, cargoFree, score, trackSwing, CONTEST, ECONOMY_FROM, intact, works, threats, interceptable, RESCUE_FAME, repairable, shieldLeft, gunLeft, secondWind, again, SIDES };
  root.Aether = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
