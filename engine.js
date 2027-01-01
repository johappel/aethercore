/* Aethercore – Spiellogik ohne DOM. Der gesamte Zustand ist JSON-fähig,
   damit die Windvorschau auf einer Kopie exakt gerechnet werden kann. */
(function (root) {
  'use strict';
  const R = 5;                    // Radius 5 = 91 Felder
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const DIR_NAMES = ['Ost', 'Nordost', 'Nordwest', 'West', 'Südwest', 'Südost'];
  const LEVELS = ['Unten', 'Mitte', 'Oben'];
  const MAX_ROUND = 12, HULL = 6;
  /* Finale: die letzten drei Runden. Es beginnt nach dem Bau des Regierungssitzes, spätestens in Runde 10 */
  const FINALE_LATEST = 10, FINALE_ROUNDS = 3, MAX_LEVEL = 6;
  /* Im Finale zählt der Sieg über Ranghöhere doppelt, ab so viel Rückstand gibt es Kampfkraft +2 */
  const FINAL_FAME = 6, FINAL_LOSS = 4, OUTCAST_GAP = 8;
  /* Gegen Bestien verlorener Kampf: so viel Schaden, dazu Rückzug in den Hafen */
  const BEAST_DMG = 3, WYRM_DMG = 4;
  /* Luftkampf: ab so viel Ruf Unterschied gilt ein Kapitän als ranghöher */
  const RANK_GAP = 3, UPSET_FAME = 3, UPSET_LOSS = 2, OUTCAST_LOSS = 2;
  const BIG_HOLD = 4;                                     // so viele Plätze bringt der vierte Balken in der Wirtschaft
  /* Letzte Fahrt (Nr. 15) */
  const RIDE_FAME = 8, RIDE_NEED = 4, RIDE_DMG = 3, RIDE_GAP = 8;
  const PICKUP_FEE = 3, CANNON_FEE = 3, HARPOON_FEE = 4, MAX_CANNONS = 3;
  const START_GOLD = 4;
  /* Preise der Verbesserungen und Kniffe */
  const TRAIN_FEE = 4, BOOST_FEE = 4, AGAIN_FEE = 8, TRICK_LORE = 2, SKILL_PLUS = 2;
  const MATE_VALUE = 4;                                   // Grundwert des Ersten Steuermanns
  const MAX_TOWERS = 2, MAX_WORKS = 2;
  /* Rundenenden, bis der Schlundwyrm zuschlägt: jede Runde */
  const WYRM_FUSE = 1;
  /* Monsterhort: Chance je Ernte ab Runde 2, Schaden beim Wecken; WHALE: ein Schatzwal taucht neben dem Schiff auf */
  const HORT = 0.04, HORT_ROUND = 2, HORT_DMG = 2, WHALE = 0.04;
  /* Ruf, den ein beschädigtes Gebäude im eigenen Viertel kostet, bis es repariert oder neu gebaut ist */
  const BROKEN_FAME = 2;
  /* Nr. 50: höchstens so viele Leute samt Anführer; wer ohne heiles Dach ist, zählt so viel */
  const MAX_CREW = 8, DULL_VALUE = 1;
  /* Nr. 47: ab so viel Punkten Rückstand darf man im Finale in einem Einsatz anfliegen und angreifen */
  const RAID_GAP = 30, RAID_ROUND = 7;

  /* Was von der Zahl der Spieler abhängt. islands/least/green: Inseln beim Start, Mindestzahl, davon grün.
     dear, dearest: Aufschlag auf die Zentren und auf den Regierungssitz, denn mehr Leute füllen dasselbe Stadtlager.
     sides: welche Turmseite wem gehört (null: öffentliche Gebäude), pubs: wo die öffentlichen Gebäude stehen
     (der Regierungssitz sitzt im Turm), homes: die Viertel, ports: Startfelder. Richtungen wie in DIRS.
     Die Kennungen stammen aus der ersten Ausgabe: handel = Wirtschaftszentrum, taverne = Forschungszentrum,
     denkmal = Militärakademie, rat = Regierungssitz. */
  const TABLES = {
    2: { islands: 16, least: 14, green: 7, orders: 5, beasts: 2, dear: 1, dearest: 1,
      sides: [0, 0, null, 1, 1, null], pubs: { handel: 0, taverne: 2, denkmal: 5 }, homes: [1, 4], ports: [[-2, 0], [2, 0]] },
    3: { islands: 20, least: 18, green: 10, orders: 5, beasts: 3, dear: 1.5, dearest: 2,
      sides: [0, null, 1, null, 2, null], pubs: { handel: 1, taverne: 3, denkmal: 5 }, homes: [0, 2, 4], ports: [[2, 0], [0, -2], [-2, 2]] },
  };
  const tableOf = (G) => TABLES[G.players.length];
  /* öffentliches Gebäude auf einer Turmseite, -1 = der Turm selbst */
  const pubAt = (G, slot) => (slot < 0 ? 'rat' : Object.keys(tableOf(G).pubs).find((id) => tableOf(G).pubs[id] === slot));
  const rivals = (G, pi) => G.players.map((_, i) => i).filter((i) => i !== pi);
  /* reihum ab dem Startspieler */
  const inOrder = (G) => G.players.map((_, i) => (G.start + i) % G.players.length);
  const listText = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} und ${a[a.length - 1]}` : a.join(''));

  const HEROES = {
    kaelen: { name: 'Kaelen', title: 'die Windreiterin', city: 2, ether: 2, color: '#5fd38a',
      text: 'Vorausahnung: zieht beim Ernten 2 Ereignisse und wählt eines.' },
    gideon: { name: 'Gideon', title: 'der Eiserne Admiral', city: 1, ether: 3, color: '#ff6b5e',
      text: 'Taktik: zieht im Kampf 4 Schicksalsmarken und verwirft die schlechteste.' },
    rox: { name: 'Rox', title: 'der Maschinist', city: 1, ether: 3, color: '#5ab4ff',
      text: 'Schlepper: 2 Harpunen, geenterte Stücke gehen nie verloren, und das schnelle Schiff fliegt 1 Schritt weiter.' },
    brida: { name: 'Brida', title: 'die Baumeisterin', city: 3, ether: 1, color: '#ffc14d',
      text: 'Baupläne: beginnt mit einer Blaupause nach Wahl, und alles im eigenen Viertel kostet sie 1 Material weniger.' },
  };
  /* Jeden Champion gibt es weiblich und männlich; die Fähigkeit bleibt dieselbe */
  const LOOKS = {
    kaelen: { f: {}, m: { title: 'der Windreiter' } },
    gideon: { m: {}, f: { name: 'Vesper', title: 'die Eiserne Admiralin' } },
    rox: { m: {}, f: { title: 'die Maschinistin' } },
    brida: { f: {}, m: { name: 'Bram', title: 'der Baumeister' } },
  };
  const USUAL = { kaelen: 'f', gideon: 'm', rox: 'm', brida: 'f' };
  const DEFAULT_PLAN = 'werk';
  const heroOf = (P) => ({ ...HEROES[P.hero], ...LOOKS[P.hero][P.look || USUAL[P.hero]] });
  const faceOf = (P) => `${P.hero}-${P.look || USUAL[P.hero]}`;

  /* Die Arten der Bestien. fuse: Runden bis zum Angriff auf ein Schiff, eine Runde später trifft es die Stadt.
     calm: greift nie an und verschwindet nach Ablauf; nest: der Hort, aus ihm kommt jede Runde ein Monster */
  const BEASTS = {
    qualle: { name: 'Ätherqualle', fuse: 2, trait: 'klebt: das Schiff fliegt danach eine Runde 1 Schritt weniger' },
    rochen: { name: 'Sturmrochen', fuse: 1, trait: 'schnell: greift schon nach 1 Runde an' },
    harpyie: { name: 'Rostharpyie', fuse: 2, trait: 'Diebin: nimmt dem Schiff Fracht oder 1 Gold, ohne Schaden' },
    wal: { name: 'Schatzwal', fuse: 3, power: 6, hp: 2, calm: true, trait: 'greift nicht an und taucht nach 3 Runden ab' },
    mutter: { name: 'Hortmutter', fuse: 2, power: 5, hp: 2, trait: 'kommt zuletzt aus dem Hort und braucht 2 Treffer' },
    hort: { name: 'Monsterhort', fuse: 2, power: 6, hp: 1, nest: true, trait: 'bewegt sich nicht, aus ihm kommt jede Runde ein Monster' },
  };
  const HUNTERS = ['qualle', 'rochen', 'harpyie'], ROAMERS = [...HUNTERS, 'wal'];
  const calm = (b) => !!BEASTS[b.kind]?.calm;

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
    { name: 'Das Floß der Gestrandeten', text: 'Drei Seeleute auf ein paar Planken. Sie kennen jeden in der Gilde.', art: 4,
      safe: ['Wasser dalassen', { gold: 1 }], risk: ['An Bord nehmen', { find: 'gilde' }, { res: -1 }] },
    { name: 'Signalfeuer der Karawane', text: 'Weit draußen ankern die Händlerschiffe im Verbund.', art: 2,
      safe: ['Winken und weiter', { res: 1 }], risk: ['Längsseits gehen', { find: 'gilde' }, { dmg: 1 }] },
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

  /* Entwicklung: je Runde eine Blaupause. Jede bringt eine Möglichkeit und einen Balken in ihrem Bereich (P.tracks).
     center: dieses öffentliche Gebäude muss heil stehen, damit vierter Balken und Endwertung gelten */
  const TRACKS = { militaer: 'Militär', forschung: 'Forschung', wirtschaft: 'Wirtschaft' };
  const AREAS = {
    militaer: { name: 'Militär', icon: '⚔️', color: '#f0524f', center: 'denkmal', per: 1, unit: 'Trophäen', rule: '1 Ruf je Trophäe (besiegtes Monster)',
      four: ['Erster Steuermann', `ersetzt einen Matrosen: Grundwert ${MATE_VALUE}, +${SKILL_PLUS} Kampf gegen Monster`] },
    forschung: { name: 'Forschung', icon: '🔬', color: '#4aa3ff', center: 'taverne', per: 3, unit: 'Ereignisse', rule: '1 Ruf je 3 erlebte Ereignisse',
      four: ['Ereignisschutz', 'einmal je Runde kein Schaden aus einem Ereignis'] },
    wirtschaft: { name: 'Wirtschaft', icon: '💰', color: '#f5cf3d', center: 'handel', per: 1, unit: 'Gebäude', rule: '1 Ruf je heilem Gebäude im eigenen Viertel',
      four: ['Größerer Frachtraum', `+${BIG_HOLD} Plätze, für immer`] },
  };
  const PLANS = {
    kanone: { area: 'militaer', icon: '💣', name: 'Kanonen', text: `Handel: Kanonen kaufen, je ${CANNON_FEE} Gold, höchstens ${MAX_CANNONS}` },
    turm: { area: 'militaer', icon: '🏰', name: 'Wachturm', text: 'neues Gebäude: schützt die Stadt, stärkt deine Matrosen' },
    raufbold: { area: 'militaer', icon: '🗡️', name: 'Raufbold', text: `Matrosen verbessern: +${SKILL_PLUS} Kampf gegen Monster, ${TRAIN_FEE} Gold` },
    handwerker: { area: 'militaer', icon: '🪚', name: 'Handwerker', text: `Angestellten verbessern: je Runde 1 Holz oder Stein, ${TRAIN_FEE} Gold` },
    marken: { area: 'militaer', icon: '🔮', name: 'Bessere Schicksalsmarken', text: 'dauerhaft: aus −2 wird 0, aus einer −1 wird +2' },
    heil: { area: 'militaer', icon: '🛡️', name: 'Gebäude heil halten', text: `einmal je Runde bleibt ein getroffenes Gebäude von dir heil, ${TRICK_LORE} Wissen` },
    wissen: { area: 'forschung', icon: '📘', name: 'Wissen eintauschen', text: 'Handel: 3 Rohstoffe oder 3 Gold gegen 1 Wissen' },
    labor: { area: 'forschung', icon: '⚗️', name: 'Labor', text: 'neues Gebäude: Ätherschild für Schiff und Viertel' },
    glueck: { area: 'forschung', icon: '🍀', name: 'Glückspilz', text: `Matrosen verbessern: Wagnisse gelingen ${SKILL_PLUS} Augen früher, ${TRAIN_FEE} Gold` },
    gelehrter: { area: 'forschung', icon: '🔭', name: 'Wissenschaftler', text: `Angestellten verbessern: je Runde 1 Wissen, ${TRAIN_FEE} Gold` },
    neuwurf: { area: 'forschung', icon: '🎲', name: 'Neu würfeln', text: `misslungenes Wagnis neu werfen, je ${TRICK_LORE} Wissen` },
    doppel: { area: 'forschung', icon: '⭐', name: 'Belohnung verdoppeln', text: `alles, was ein Ereignis bringt, noch einmal, je ${TRICK_LORE} Wissen` },
    gold: { area: 'wirtschaft', icon: '🪙', name: 'Gold eintauschen', text: 'Handel: 2 Rohstoffe oder 1 Wissen gegen 2 Gold' },
    werk: { area: 'wirtschaft', icon: '🔧', name: 'Werkstatt', text: 'neues Gebäude: stärkt deine Angestellten, repariert das Schiff' },
    entern: { area: 'wirtschaft', icon: '🪝', name: 'Enterspezialist', text: `Matrosen verbessern: +${SKILL_PLUS} Entern, ${TRAIN_FEE} Gold. Dazu eine zweite Harpune` },
    bankier: { area: 'wirtschaft', icon: '💰', name: 'Bankier', text: `Angestellten verbessern: je Runde 1 Gold, ${TRAIN_FEE} Gold` },
    zwei: { area: 'wirtschaft', icon: '👥', name: 'Angestellten verdoppeln', text: `ein Angestellter hat bis zum Ende doppelten Grundwert, einmal ${BOOST_FEE} Gold` },
    extra: { area: 'wirtschaft', icon: '⏳', name: 'Weitere Aktion', text: `einmal je Runde arbeitet ein Angestellter noch einmal, ${AGAIN_FEE} Gold` },
  };
  const has = (P, id) => P.plans.includes(id);
  const openPlans = (P) => Object.keys(PLANS).filter((id) => !has(P, id));
  /* Muss dieser Spieler erst noch wählen? Vorher geht nichts anderes */
  const mustPlan = (P) => !P.planned && openPlans(P).length > 0;
  /* Heißt das Zentrum dieses Bereichs und steht es heil? */
  const active = (G, area) => works(G, AREAS[area].center);
  const unlocked = (G, P, area) => P.tracks[area] >= 4 && active(G, area);

  /* Matrosen lernen höchstens eine Fähigkeit. plan: die nötige Blaupause */
  const SKILLS = {
    kampf: { plan: 'raufbold', icon: '🗡️', name: 'Raufbold', text: (n) => `Kampf +${n} gegen Monster` },
    glueck: { plan: 'glueck', icon: '🍀', name: 'Glückspilz', text: (n) => `Wagnisse beim Ernten gelingen ${n} Augenzahlen früher` },
    entern: { plan: 'entern', icon: '🪝', name: 'Enterspezialist', text: (n) => `Entern: +${n} gegen Widerstand` },
    maat: { icon: '🎖️', name: 'Erster Steuermann', text: (n) => `Kampf +${n} gegen Monster` },
  };
  const boost = (s) => s.plus ?? 1;
  const skillText = (s) => SKILLS[s.skill].text(boost(s));
  const SAILOR_NAMES = ['Brakka', 'Juno', 'Milo', 'Sefa', 'Orrin', 'Tilda', 'Kuno', 'Riva', 'Fenn', 'Alba', 'Dorn', 'Nika'];
  /* Berufe der Angestellten, je Spieler nur einmal. Sie arbeiten weiter wie zuvor, das Einkommen kommt dazu */
  const JOBS = {
    handwerker: { icon: '🪚', name: 'Handwerker', text: 'je Runde 1 Holz oder 1 Stein, jederzeit umstellbar' },
    gelehrter: { icon: '🔭', name: 'Wissenschaftler', text: 'je Runde 1 Wissen' },
    bankier: { icon: '💰', name: 'Bankier', text: 'je Runde 1 Gold' },
  };
  const jobOf = (P, id) => P.clerks.find((c) => c.job === id);
  /* Kampf gegen Schiffe und Abfangen zählen ohne Gebäude. Gegen Monster zählen Wachtürme und Raufbolde mit */
  const baseValue = (w) => w.fight ?? w.ether;
  const guardValue = baseValue;
  const fightValue = (w, ship) => (ship ? baseValue(w) : (w.hunt ?? w.ether) + (w.skill === 'kampf' || w.skill === 'maat' ? boost(w) : 0));
  /* Ab diesem Würfelwurf gelingt ein Wagnis: gute Ernter und Glückspilze brauchen weniger */
  const riskNeed = (value, skill, plus = 1) => Math.max(2, 4 - (value >= 4 ? 1 : 0) - (skill === 'glueck' ? plus : 0));
  const hull = (P) => HULL + (P.holds || 0);

  const BUILDINGS = {
    haus: { name: 'Wohnhaus', wood: 2, stone: 1, lore: 0, text: '+2 Ruf. Bringt eine Person: das 1., 3. und 5. Haus einen Angestellten, das 2., 4. und 6. einen Matrosen' },
    turm: { name: 'Wachturm', plan: 'turm', wood: 1, stone: 2, lore: 0, text: `+2 Ruf. Fängt je Runde 1 Treffer auf dein Viertel oder ein Zentrum ab. Matrosen und Anführer im Äther +1 ab nächster Runde, auch im Kampf gegen Monster. Höchstens ${MAX_TOWERS}` },
    labor: { name: 'Labor', plan: 'labor', wood: 1, stone: 2, lore: 1, text: '+3 Ruf. Ätherschild: fängt je Runde 1 Schaden am Schiff oder 1 Treffer auf dein Viertel ab' },
    werk: { name: 'Werkstatt', plan: 'werk', wood: 1, stone: 2, lore: 0, text: `Angestellte und Anführer in der Stadt +1 ab nächster Runde. Repariert im Hafen je Runde 1 Schaden kostenlos. Höchstens ${MAX_WORKS}` },
  };
  /* Spätere Häuser kosten mehr: je zwei Häuser 1 Holz und 1 Stein, höchstens zweimal */
  const houseStep = (P) => Math.min(2, Math.floor(P.houses / 2));
  const centerText = (area) => `Schaltet für alle in ${TRACKS[area]} den Bonus des vierten Balkens und die Endwertung frei`;
  const PUBLIC = {
    denkmal: { name: 'Militärakademie', area: 'militaer', wood: 2, stone: 4, fame: 2, gold: 2, text: centerText('militaer') },
    taverne: { name: 'Forschungszentrum', area: 'forschung', wood: 4, stone: 2, fame: 2, gold: 2, text: centerText('forschung') },
    handel: { name: 'Wirtschaftszentrum', area: 'wirtschaft', wood: 3, stone: 3, fame: 2, gold: 2, text: centerText('wirtschaft') },
    rat: { name: 'Regierungssitz', wood: 5, stone: 5, fame: 5, gold: 0, text: 'Leitet das Spielende ein. Im Turm, kein Einschlag erreicht ihn' },
  };
  /* Ohne die drei Zentren kein Regierungssitz */
  const CENTERS = ['denkmal', 'taverne', 'handel'];
  /* Preis eines öffentlichen Gebäudes aus dem Stadtlager */
  function publicCost(G, id) {
    const b = PUBLIC[id], f = id === 'rat' ? tableOf(G).dearest : tableOf(G).dear;
    return { wood: Math.round(b.wood * f), stone: Math.round(b.stone * f) };
  }
  const seatNeeds = (G) => CENTERS.filter((id) => !G.built[id]).map((id) => PUBLIC[id].name);
  const publicNeeds = (G, id) => (id === 'rat' ? seatNeeds(G) : []);
  const FLAG_FAME = 3;                                      // je Fähnchen, das am Ende noch steht

  /* Inselfunde: statt der Ernte mitnehmen. Jeder liegt höchstens einmal an Bord. */
  const FIND_CHANCE = 0.25, SPIKE = 2;
  const FINDS = {
    plan: { icon: '📐', name: 'Baumeisterplan', text: 'Dein nächster Bau im Viertel kostet 1 Material weniger' },
    stachel: { icon: '🔱', name: 'Wyrmstachel', text: `+${SPIKE} Kampf gegen den Schlundwyrm, bis die Partie endet` },
    siegel: { icon: '🔖', name: 'Altes Siegel', text: 'Eine zusätzliche Blaupause, sobald du willst' },
    gilde: { icon: '🎟️', name: 'Geschenk der Gilde', text: 'Eine Verbesserung oder eine Kanone kostenlos, auch ohne Blaupause und ohne Arbeiter' },
  };
  /* Bitten der Gebäude: Steht eines, hängt dort eine aus, offen für alle. Erfüllen bringt ein Fähnchen. In der nächsten Runde folgt eine neue. */
  const REQUESTS = {
    handel: [
      { name: 'Marktstände zimmern', cost: { wood: 2, stone: 1 }, fame: 2 },
      { name: 'Waage neu eichen', cost: { stone: 1, gold: 2 }, fame: 2 },
    ],
    taverne: [
      { name: 'Chronik abschreiben', cost: { lore: 1 }, fame: 2 },
      { name: 'Sternwarte flicken', cost: { wood: 1, stone: 2 }, fame: 2 },
    ],
    denkmal: [
      { name: 'Rekruten verpflegen', cost: { wood: 2, gold: 1 }, fame: 2 },
      { name: 'Übungsplatz abstecken', cost: { wood: 1, stone: 2 }, fame: 2 },
    ],
    rat: [
      { name: 'Namen in Stein meißeln', cost: { stone: 3 }, fame: 4 },
      { name: 'Ratsfeier ausrichten', cost: { wood: 2, gold: 2 }, fame: 4 },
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

  /* Das Logbuch zeigt die letzten 80 Zeilen, history hält die ganze Partie für den Export fest */
  const note = (G, msg) => { G.history?.push(msg); };
  const log = (G, msg) => { note(G, msg); G.log.push(msg); G.logged = (G.logged || 0) + 1; if (G.log.length > 80) G.log.shift(); };
  const copy = (G) => JSON.parse(JSON.stringify(G, (k, v) => (k === 'history' || k === 'preWind' ? undefined : v)));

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
      islands: [], beasts: [], log: [], history: [], finale: null, pending: null, done: {}, over: false, lastRound: false, orders: [],
      warehouse: { wood: 2, stone: 2 }, flags: heroes.map(() => 0), built: {}, broken: {}, requests: {}, tales: [], players: [] };
    if (opts.humans) G.humans = [...opts.humans];       // Plätze, an denen Menschen sitzen
    const table = TABLES[heroes.length];
    G.game = G.seed;                  // feste Kennung der Partie; seed selbst ändert sich mit jedem Zufall
    G.players = heroes.map((h, i) => ({
      hero: h, look: opts.looks?.[i] || USUAL[h], name: heroOf({ hero: h, look: opts.looks?.[i] }).name + (i === 0 && !opts.online ? ' (Du)' : ''), q: table.ports[i][0], r: table.ports[i][1], level: 1,
      damage: 0, cargo: { wood: 0, stone: 0 }, stock: { wood: 1, stone: 1 }, gold: START_GOLD, lore: 0, fame: 0,
      broken: { haus: 0, turm: 0, labor: 0, werk: 0 }, ruined: { haus: 0, turm: 0, labor: 0, werk: 0 }, tools: { city: 0, ether: 0 },
      used: { shield: 0, gun: 0, ward: 0 }, spent: { shield: 0, gun: 0 }, cannons: 0, holds: 0, harpoons: h === 'rox' ? 2 : 1, towed: [], plots: 1, houses: 0, towers: 0, labs: 0, works: 0,
      sailors: [{ name: 'Piet', v: 2 }, { name: 'Ysa', v: 3 }], clerks: [{ v: 2 }], craft: 'wood', finds: [], errands: [], plans: [], planned: false, tracks: { militaer: 0, forschung: 0, wirtschaft: 0 },
      workers: [], passed: false, worked: {}, peak: 0,
      deeds: { harvest: 0, high: 0, low: 0, boards: 0, kills: 0, intercepts: 0, orders: 0 },
    }));
    for (let n = 0; n < table.islands; n++) {
      const spots = ALL.filter((p) => free(G, p) && dist(p, CENTER) >= 3);
      G.islands.push(freshIsland(G, pick(G, spots), n % 3));
    }
    for (let n = 0; n < table.orders; n++) G.orders.push(newOrder(G));
    G.wind = drawWind(G);
    log(G, 'Die Splitterwelt erwacht. Runde 1 beginnt.');
    G.players.forEach((P, i) => {
      if (P.hero === 'brida') learn(G, i, PLANS[opts.plans?.[i]] ? opts.plans[i] : DEFAULT_PLAN);
    });
    G.players.forEach(refreshWorkers);
    return G;
  }

  /* Wer selbst spielt, beendet den Zug und wählt, was über Bord geht (G.manual: ältere Spielstände) */
  const isHuman = (G, pi) => (G.humans ? G.humans.includes(pi) : G.manual === pi);

  /* Den Startpunkt wählen: ein freies Hafenfeld, nur vor dem ersten Einsatz */
  const startSpots = (G, pi) => (G.round > 1 || G.players[pi].workers.some((w) => w.used) ? []
    : ALL.filter((p) => inPort(p) && (free(G, p) || shipAt(G, p) === pi)));
  function place(G, pi, q, r, level) {
    const spot = startSpots(G, pi).find((p) => p.q === q && p.r === r);
    if (!spot) return false;
    Object.assign(G.players[pi], { q, r });
    if (LEVELS[level]) G.players[pi].level = level;
    return true;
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
    return { name: pick(G, names[tier]), wood, stone: size - wood, fame: size === 6 ? 3 : [1, 2, 4][tier], gold: [1, 2, 3][tier] };
  }

  const newBeast = (G, kind, power) => {
    const k = BEASTS[kind];
    return { kind, name: k.name, power: power ?? k.power ?? 4 + int(G, 2), hp: k.hp ?? 1, fuse: k.fuse };
  };

  /* Beute für den nächsten Treffer: bei Wyrm, Schatzwal und Hortmutter gibt jeder Treffer etwas */
  function reward(b) {
    const last = { fame: 3, lore: 1, gold: 1 };
    const list = b.boss ? [{ fame: 3 }, { fame: 3 }, { fame: 4, lore: 2, gold: 1 }]
      : { wal: [{ gold: 2 }, { gold: 3, find: 1 }], mutter: [{ fame: 3 }, last], hort: [{ gold: 3, find: 1 }] }[b.kind] || [last];
    return list[Math.max(0, list.length - b.hp)];
  }
  /* Gideon und Vesper richten mit drei Kanonen an Monstern 1 Schaden mehr an */
  const hitsOf = (P) => (P.hero === 'gideon' && P.cannons >= MAX_CANNONS ? 2 : 1);
  const rewardText = (w) => [w.fame && `+${w.fame} Ruf`, w.lore && `+${w.lore} Wissen`, w.gold && `+${w.gold} Gold`, w.find && '1 Inselfund'].filter(Boolean).join(', ');
  function pay(G, P, w) {
    P.fame += w.fame || 0; P.lore += w.lore || 0; P.gold += w.gold || 0;
    if (!w.find) return;
    const loose = Object.keys(FINDS).filter((id) => !holds(P, id));
    if (loose.length) { const id = pick(G, loose); P.finds.push(id); log(G, `${FINDS[id].icon} ${P.name} findet: ${FINDS[id].name}.`); }
    else P.gold += 2;
  }

  /* near: das Schiff, dessen Lärm die Bestie anlockt; sie taucht zwei bis drei Felder daneben auf */
  function spawnBeast(G, boss, near, kinds = ROAMERS) {
    const spots = ALL.filter((p) => free(G, p) && (near
      ? dist(p, near) >= 2 && dist(p, near) <= 3 && G.players.every((s) => dist(s, p) > 1)
      : dist(p, CENTER) >= 4 && G.players.every((s) => dist(s, p) > 2)));
    if (!spots.length) return null;
    const p = pick(G, spots), at = { id: G.nextId++, q: p.q, r: p.r };
    const b = boss
      ? { ...at, level: 1, boss: true, name: 'Schlundwyrm', power: 10, hp: 3, fuse: WYRM_FUSE }
      : { ...at, level: near ? near.level : int(G, 3), boss: false, ...newBeast(G, pick(G, kinds)) };
    G.beasts.push(b);
    return b;
  }
  /* Die Höchstzahl gilt für neue normale Monster. Was aus dem Hort kommt, zählt mit, der Hort selbst nicht */
  const crowded = (G) => G.beasts.filter((b) => !b.boss && !b.nest).length >= tableOf(G).beasts;
  const soon = (n) => (n > 1 ? `in ${n} Runden` : 'am Ende dieser Runde');

  /* Ernten, Entern und Luftkämpfe machen Lärm: mit der Wahrscheinlichkeit p lockt das eine Bestie an */
  function lure(G, pi, p) {
    if (crowded(G) || rnd(G) >= p) return;
    const b = spawnBeast(G, false, G.players[pi]);
    if (b) log(G, `🐙 Der Lärm lockt eine Bestie an: ${b.name}, Stärke ${b.power}. Sie ${calm(b) ? 'verschwindet' : 'greift'} ${soon(b.fuse)}${calm(b) ? '' : ' an'}.`);
    return b;
  }

  /* ---------- Monsterhort ---------- */
  /* Beim Ernten geweckt: Die Ernte bekommt man trotzdem, dann schlägt es zu. Gibt es schon einen Hort, kommt nur ein Monster */
  function wakeHort(G, pi, isl, base) {
    const P = G.players[pi], n = Math.min(cargoFree(P), base), old = G.beasts.some((b) => b.nest);
    P.cargo[isl.type] += n;
    const got = `+${n} ${NEED[isl.type]}`;
    let title, text, hurt;
    if (old) {
      isl.barren = true;
      const b = spawnBeast(G, false, P, HUNTERS);
      hurt = 1;
      title = 'Ein Nachzügler aus dem Hort';
      text = `Unter den Wurzeln hat sich etwas versteckt. ${b ? `${b.name} (Stärke ${b.power})` : 'Ein Schatten'} bricht hervor, streift euren Rumpf und verschwindet in den Wolken.`;
    } else {
      const brood = [['mutter'], [4, 'mutter'], [4, 5, 'mutter']][Math.floor(int(G, 6) / 2)];
      G.islands.splice(G.islands.indexOf(isl), 1);
      G.beasts.push({ id: G.nextId++, q: isl.q, r: isl.r, level: isl.level, boss: false, nest: true, brood, ...newBeast(G, 'hort') });
      hurt = HORT_DMG;
      title = 'Der Monsterhort erwacht';
      text = `Die Insel atmet. Dann platzt der Fels auf, und ihr seht, worauf ihr gestanden habt: ein Hort mit ${brood.length > 1 ? `${brood.length} Monstern` : 'einer Hortmutter'}. Ab der nächsten Runde kommt jede Runde eines heraus, zuletzt die Hortmutter. Wer den Hort vorher zerstört (Stärke 6, ein Treffer), erspart der Stadt den Rest.`;
    }
    const held = Math.min(hurt, shieldLeft(P));
    const summary = `${got}, ${held ? `der Ätherschild fängt ${held} Schaden ab, ` : ''}${hurt - held} Schaden`;
    G.tales.push({ n: (G.taleNo = (G.taleNo || 0) + 1), player: pi, icon: '🕳️', title, text, summary, sound: 'crash' });
    log(G, `🕳️ ${P.name} – ${title}: ${summary}.`);
    damage(G, pi, hurt);
  }
  /* Jede Runde eines, zuletzt die Hortmutter; danach ist der Hort leer und verschwindet */
  function hatch(G, b) {
    const next = b.brood.shift(), kind = next === 'mutter' ? 'mutter' : pick(G, HUNTERS);
    const near = ALL.filter((p) => free(G, p) && dist(p, CENTER) >= 3).sort((x, y) => dist(x, b) - dist(y, b))[0];
    if (near) {
      const m = { id: G.nextId++, q: near.q, r: near.r, level: b.level, boss: false, ...newBeast(G, kind, next === 'mutter' ? undefined : next) };
      G.beasts.push(m);
      log(G, `🕳️ Aus dem Hort kriecht: ${m.name}, Stärke ${m.power}. Sie greift ${soon(m.fuse)} an.`);
    }
    if (b.brood.length) return;
    G.beasts.splice(G.beasts.indexOf(b), 1);
    log(G, '🕳️ Der Hort ist leer und zerfällt.');
  }

  /* Wen eine Bestie jagt: das nächste Schiff außerhalb des Hafens (bei Gleichstand, wer die Runde beginnt) */
  const nearest = (G, b, list) => {
    const far = (i) => dist(G.players[i], b) * 2 + (i === G.start ? 0 : 1);
    return list.length ? list.reduce((a, i) => (far(i) < far(a) ? i : a)) : null;
  };
  const prey = (G, b) => nearest(G, b, G.players.map((P, i) => i).filter((i) => !inPort(G.players[i])));

  /* Der Wyrm trifft jede Runde bei jedem ein Gebäude im eigenen Viertel. Steht dort keines mehr,
     nimmt er ein öffentliches. Sind alle Gebäude zerstört, haben alle verloren. */
  const homeCount = (P) => KINDS.reduce((s, k) => s + P[COUNT[k]], 0);
  const homeStands = (P) => homeCount(P) > 0;
  /* heile Gebäude im eigenen Viertel, zählen in der Wirtschaft */
  const homeIntact = (P) => KINDS.reduce((s, k) => s + intact(P, k), 0);
  const allRazed = (G) => !!G.razed && !G.players.some(homeStands) && !EXPOSED.some((id) => G.built[id]);
  function wyrmStrikes(G) {
    /* erst die Viertel, dann die Treffer auf die Stadt: so deckt das Geschütz zuerst das eigene Haus */
    const bare = inOrder(G).filter((i) => !homeStands(G.players[i]));
    for (const i of inOrder(G).filter((i) => !bare.includes(i))) {
      log(G, `🐉 Der Schlundwyrm peitscht das Viertel von ${G.players[i].name}!`);
      if (defend(G, i, 1, true)) strike(G, i, 1);
    }
    for (const i of bare) {
      log(G, `🐉 Der Schlundwyrm peitscht die öffentlichen Gebäude (bei ${G.players[i].name} steht nichts mehr)!`);
      if (!EXPOSED.some((id) => G.built[id])) strike(G, null, 1);     // nichts zu treffen: keine Ladung verschwenden
      else if (defend(G, null, 1, true)) strike(G, null, 1);
    }
    if (allRazed(G)) G.lost = true;
  }

  /* Angriff auf die Stadt: zuerst ein heiles Zentrum nach Los, sonst das Viertel dessen, dessen Schiff am nächsten ist */
  function raidCity(G, b) {
    const whole = CENTERS.filter((id) => works(G, id));
    if (whole.length) {
      const id = pick(G, whole);
      log(G, `🐙 ${b.name} stürzt sich auf die Stadt: ${PUBLIC[id].name}!`);
      if (defend(G, null, 1)) breakCenter(G, id);
      return;
    }
    const i = nearest(G, b, G.players.map((_, k) => k).filter((k) => homeIntact(G.players[k])));
    if (i === null) return log(G, `🐙 ${b.name} kreist über der Stadt und findet nichts zu zerstören.`);
    log(G, `🐙 ${b.name} stürzt sich auf das Viertel von ${G.players[i].name}!`);
    if (defend(G, i, 1)) strike(G, i, 1);
  }

  /* Am Rundenende: Uhren laufen ab, wer bei null ist, schlägt zu. Erst das Schiff, eine Runde später die Stadt (b.city), dann von vorn */
  function beastsAct(G) {
    for (const b of [...G.beasts]) {
      if (b.fuse > 1) { b.fuse--; continue; }
      const kind = BEASTS[b.kind];
      if (b.nest) { hatch(G, b); continue; }
      if (kind?.calm) {                                   // der Schatzwal taucht wieder ab
        G.beasts.splice(G.beasts.indexOf(b), 1);
        log(G, `🐋 Der ${b.name} taucht wieder ab.`);
        continue;
      }
      if (b.boss) {
        wyrmStrikes(G);
        b.fuse = WYRM_FUSE;
        continue;
      }
      if (b.city) {
        raidCity(G, b);
        delete b.city; b.fuse = kind.fuse;
        continue;
      }
      const i = prey(G, b);
      b.city = true; b.fuse = 1;
      if (i === null) log(G, `🐙 ${b.name} findet kein Schiff im Äther und dreht zur Stadt ab.`);
      else {
        const P = G.players[i];
        b.level = P.level;
        log(G, `🐙 ${b.name} fällt über das Schiff von ${P.name} her!`);
        if (b.kind === 'harpyie') steal(G, P);
        else {
          if (b.kind === 'qualle') { P.stuck = true; log(G, `🪼 Das Schiff von ${P.name} klebt fest und fliegt in dieser Runde 1 Schritt weniger.`); }
          damage(G, i, 1);
        }
      }
      /* an den Stadtrand: dort kann man sie noch eine Runde lang aufhalten */
      const edge = ALL.filter((p) => free(G, p) && dist(p, CENTER) === 3).sort((x, y) => dist(x, b) - dist(y, b))[0];
      if (edge) { b.q = edge.q; b.r = edge.r; }
    }
  }

  /* Die Rostharpyie beschädigt nichts, sie klaut: Fracht, sonst 1 Gold */
  function steal(G, P) {
    if (cargoUsed(P)) {
      const k = P.cargo.wood >= P.cargo.stone ? 'wood' : 'stone';
      P.cargo[k]--; log(G, `🪶 Die Rostharpyie stiehlt ${P.name} 1 ${NEED[k]}.`);
    } else if (P.gold > 0) { P.gold--; log(G, `🪶 Die Rostharpyie stiehlt ${P.name} 1 Gold.`); }
    else log(G, `🪶 Bei ${P.name} findet die Rostharpyie nichts.`);
  }

  /* ---------- Gebäude, Schäden, Abwehr ---------- */
  const KINDS = ['haus', 'labor', 'turm', 'werk'];          // in dieser Reihenfolge trifft es
  const COUNT = { haus: 'houses', turm: 'towers', labor: 'labs', werk: 'works' };
  const CIVIC = [...CENTERS, 'rat'];
  const EXPOSED = CENTERS;                                  // der Regierungssitz sitzt im Turm, Einschläge erreichen ihn nicht
  const intact = (P, kind) => P[COUNT[kind]] - P.broken[kind];
  const works = (G, id) => !!G.built[id] && !G.broken[id];
  const forceOf = (G, isl) => (G.round < 4 || isl.resist <= 2 ? 1 : isl.resist === 3 ? 2 : 3);

  /* Ätherschild (heiles Labor) und Wachtürme: Ladungen, die sich mit jedem Wind erneuern.
     Nur was gegen den Wyrm verbraucht wurde (spent), bleibt leer, bis man es nachlädt. */
  const shieldCap = (P) => (intact(P, 'labor') > 0 ? 1 : 0);
  const gunCap = (P) => intact(P, 'turm');
  const spent = (P, id) => P.spent?.[id] || 0;
  const shieldLeft = (P) => Math.max(0, shieldCap(P) - P.used.shield - spent(P, 'shield'));
  const gunLeft = (G, P) => Math.max(0, gunCap(P) - P.used.gun - spent(P, 'gun'));
  const RELOADS = [
    ['gun:gold', 'Wachturm', { gold: 2 }, '2 Gold'], ['gun:goods', 'Wachturm', { goods: 3 }, '3 Holz oder Stein'],
    ['shield:lore', 'Ätherschild', { lore: TRICK_LORE }, `${TRICK_LORE} Wissen`],
  ];

  /* Wie viel Wucht nach Wachturm und Schild übrig bleibt. Gegen den Wyrm (wyrm) bleibt die Ladung leer. */
  function defend(G, owner, force, wyrm) {
    const crew = owner === null ? inOrder(G).map((i) => G.players[i]) : [G.players[owner]];
    for (const P of crew) {
      const n = Math.min(force, gunLeft(G, P));
      if (!n) continue;
      if (wyrm) P.spent.gun += n; else P.used.gun += n;
      force -= n;
      if (owner === null) G.flags[G.players.indexOf(P)]++;
      log(G, `💥 Der Wachturm von ${P.name} nimmt dem Angriff ${n} Wucht${owner === null ? ' und rettet die Stadt: 1 Fähnchen' : ''}.`);
    }
    if (owner !== null) {
      const P = G.players[owner], n = Math.min(force, shieldLeft(P));
      if (n) {
        if (wyrm) P.spent.shield += n; else P.used.shield += n;
        force -= n;
        log(G, `🔮 Ätherschild (${P.name}) fängt ${n} Wucht ab${wyrm ? ' und muss neu geladen werden' : ''}.`);
      }
      /* Blaupause „Gebäude heil halten“: eingeschaltet und mit genug Wissen, einmal je Runde */
      if (force && P.ward && !P.used.ward && P.lore >= TRICK_LORE && homeStands(P)) {
        P.used.ward = 1; P.lore -= TRICK_LORE; force--;
        log(G, `🛡️ ${P.name} zahlt ${TRICK_LORE} Wissen: Ein getroffenes Gebäude bleibt heil.`);
      }
    }
    return force;
  }
  function breakCenter(G, id) { G.broken[id] = true; log(G, `🏚️ ${PUBLIC[id].name} ist beschädigt und fällt aus.`); }

  /* Ein Einschlag beschädigt bis zu "force" Gebäude. Zerstört wird nur, wenn schon alles beschädigt war. */
  function strike(G, owner, force) {
    if (owner === null) {
      const whole = EXPOSED.filter((id) => works(G, id));
      if (whole.length) {
        for (const id of whole.slice(0, force)) breakCenter(G, id);
        return;
      }
      const id = CIVIC.find((x) => G.broken[x]);
      if (id) { delete G.built[id]; delete G.broken[id]; G.razed = true; log(G, `🔥 ${PUBLIC[id].name} ist zerstört.`); }
      else log(G, '🏰 Die Stadt bebt.');
      return;
    }
    const P = G.players[owner];
    const whole = KINDS.flatMap((k) => Array(intact(P, k)).fill(k));
    if (whole.length) {
      for (const k of whole.slice(0, force)) { P.broken[k]++; P.fame -= BROKEN_FAME; log(G, `🏚️ ${P.name}: ${BUILDINGS[k].name} beschädigt (−${BROKEN_FAME} Ruf).`); }
      P.tools.city = Math.min(P.tools.city, intact(P, 'werk'));    // der Gebäudebonus fällt sofort weg
      P.tools.ether = Math.min(P.tools.ether, intact(P, 'turm'));
      rate(P);
      return;
    }
    const k = KINDS.find((x) => P.broken[x]);
    if (k) {
      P.broken[k]--; P[COUNT[k]]--; P.plots++; G.razed = true;
      if (P.ruined) P.ruined[k]++;                          // Ruf und Arbeitskraft kommen erst mit dem Neubau zurück
      log(G, `🔥 ${P.name}: ${BUILDINGS[k].name} ist zerstört, der Bauplatz bleibt.`);
    }
    else if (P.plots > 0) { P.plots--; log(G, `🏰 ${P.name} verliert ein freies Bruchstück.`); }
    else log(G, '🏰 Die Stadt bebt.');
  }

  /* Inseln, die beim nächsten Wind in die Stadt krachen */
  const threats = (G) => forecast(G).hits.filter((h) => h.city && h.city.force > 0).map((h) => h.city);
  const interceptable = (G, pi, wi) => {
    const P = G.players[pi], value = guardValue(P.workers[wi]);
    return threats(G).filter((t) => {
      const i = G.islands.find((x) => x.id === t.id);
      return i && dist(i, P) === 1 && value + P.cannons >= t.force + 1;
    }).map((t) => ({ ...t, ...(({ q, r, level }) => ({ q, r, level }))(G.islands.find((x) => x.id === t.id)) }));
  };

  /* Wie viele Gebäude eine Reparatur jetzt schaffen würde: im eigenen Viertel so viele man will, in der Stadt eines, je Werkstatt eines mehr */
  function repairable(G, pi, own) {
    const P = G.players[pi], goods = P.stock.wood + P.stock.stone;
    const broken = own ? KINDS.reduce((s, k) => s + P.broken[k], 0) : CIVIC.filter((id) => G.broken[id]).length;
    return { broken, n: Math.min(broken, own ? broken : 1 + intact(P, 'werk'), goods) };
  }

  /* Wo Holz oder Stein nach Wahl gezahlt wird: [wenigstens, höchstens, gesamt] an Holz, null = keine Wahl */
  const GOODS = { 'reload:gun:goods': 3, 'lore:goods': 3, 'market:goods': 2 };
  function payRange(G, pi, id) {
    const { wood, stone } = G.players[pi].stock;
    const n = GOODS[id] || (id.startsWith('repair:') ? repairable(G, pi, id === 'repair:own').n : 0);
    const min = Math.max(0, n - stone), max = Math.min(n, wood);
    return max > min ? [min, max, n] : null;
  }
  /* n Material nehmen: give davon Holz, ohne gültige Angabe vom größeren Stapel */
  function takeGoods(from, n, give) {
    const wood = Number.isInteger(give) && give >= Math.max(0, n - from.stone) && give <= Math.min(n, from.wood) ? give : null;
    for (let k = 0; k < n; k++) from[wood === null ? (from.wood >= from.stone ? 'wood' : 'stone') : k < wood ? 'wood' : 'stone']--;
  }

  /* Werte aus Grundwert (base) und Gebäudebonus (tools): Werkstätten stärken die Stadtarbeit, Wachtürme den Äther
     und den Kampf gegen Monster (hunt). Je beschädigtem oder zerstörtem Wohnhaus zählt ein Angestellter nur noch 1,
     gibt es keinen mehr, ein Matrose. */
  function rate(P) {
    const dull = P.broken.haus + (P.ruined?.haus || 0);
    const idle = new Set([...P.workers.filter((w) => w.kind === 'clerk'), ...P.workers.filter((w) => w.kind === 'sailor')].slice(0, dull));
    const bonus = { city: P.tools.city, ether: P.tools.ether, hunt: P.tools.ether, fight: 0 };
    for (const w of P.workers) for (const [k, v] of Object.entries(w.base)) w[k] = idle.has(w) ? DULL_VALUE : v + bonus[k];
  }
  const worker = (kind, base, more) => ({ kind, ...more, base, ...base, used: false });
  const sailorWorker = (P, s) => ({ ...worker('sailor', { ether: s.v, fight: s.v, hunt: s.v }, { name: s.name, skill: s.skill, plus: s.plus }), used: !!s.tired });
  const clerkWorker = (c, i) => worker('clerk', { city: c.v * (c.twice ? 2 : 1) }, { clerk: i, job: c.job });

  /* Angeheuerte steigen im Hafen ein und können sofort handeln */
  function embark(G, P) {
    if (!inPort(P)) return;
    for (const s of P.sailors.filter((x) => x.waiting)) {
      delete s.waiting;
      P.workers.push(sailorWorker(P, s));
      rate(P);
      log(G, `⚓ ${s.name} geht bei ${P.name} an Bord.`);
    }
  }

  function refreshWorkers(P) {
    const h = HEROES[P.hero];
    P.tools = { city: intact(P, 'werk'), ether: intact(P, 'turm') };
    P.workers = [worker('hero', { city: h.city, ether: h.ether, fight: h.ether, hunt: h.ether })];
    P.sailors.forEach((s) => { delete s.tired; if (!s.waiting) P.workers.push(sailorWorker(P, s)); });
    P.clerks.forEach((c, i) => P.workers.push(clerkWorker(c, i)));
    rate(P);
    P.passed = P.planned = false;
    P.worked = {};                       // Tagwerk geht je Runde wieder
    for (const k of ['stuck', 'picked', 'guarded', 'again', 'echo']) delete P[k];
  }

  /* Nr. 50: alle Leute samt Anführer, auch wer noch nicht eingestiegen oder erst nächste Runde da ist */
  const crewSize = (P) => 1 + P.sailors.length + P.clerks.length;
  const crewFull = (P) => crewSize(P) >= MAX_CREW;
  const turnedAway = (G, P, who) => log(G, `👥 ${P.name} hat schon ${MAX_CREW} Leute: Der neue ${who} zieht weiter.`);
  const freshName = (G, P) => pick(G, SAILOR_NAMES.filter((x) => !P.sailors.some((s) => s.name === x)));

  /* ---------- Entwickeln ---------- */
  function learn(G, pi, id) {
    const P = G.players[pi], { area, name } = PLANS[id];
    P.plans.push(id);
    const n = ++P.tracks[area];
    if (id === 'heil') P.ward = true;
    log(G, `📜 ${P.name} entwickelt: ${name} (${TRACKS[area]}, ${n}. Balken).`);
    settleBonus(G);
  }
  /* Einmal je Runde frei, mit dem Alten Siegel noch einmal */
  function develop(G, pi, id) {
    const P = G.players[pi];
    if (!openPlans(P).includes(id)) return false;
    if (P.planned) {
      if (!holds(P, 'siegel')) return false;
      spend(P, 'siegel');
      log(G, `🔖 ${P.name} bricht das Alte Siegel.`);
    }
    P.planned = true;
    learn(G, pi, id);
    return true;
  }
  /* Der größere Frachtraum kommt von selbst, sobald vierter Balken und Zentrum da sind, und bleibt für immer */
  function settleBonus(G) {
    for (const P of G.players) if (!P.holds && unlocked(G, P, 'wirtschaft')) {
      P.holds = BIG_HOLD;
      log(G, `📦 ${P.name} baut den Frachtraum auf ${hull(P)} Plätze aus.`);
    }
  }
  const mateReady = (G, P) => !P.mate && unlocked(G, P, 'militaer');
  function use(w, did) { w.used = true; w.did = did; }

  /* Welche Arbeiter dürfen für 'ether' bzw. 'city' eingesetzt werden? */
  function freeWorkers(G, pi, zone) {
    const P = G.players[pi];
    return P.workers.map((w, i) => ({ w, i })).filter(({ w }) => {
      if (w[zone] === undefined || w.used) return false;
      if (w.kind === 'hero') return zone !== 'city' || inPort(P);   // im Hafen wählt er: Stadt oder Äther
      return true;
    }).map(({ i }) => i);
  }

  /* Ein Zug: ein Einsatz im Äther und einer in der Stadt. Was schon getan ist, fällt für den Rest des Zuges weg. */
  const workersFor = (G, pi, zone) => (pi === G.current && G.done[zone] ? [] : freeWorkers(G, pi, zone));

  /* Wer beim Zugende verfällt: auf der ausgelassenen Seite der schwächste freie Arbeiter, der Anführer zuletzt; sonst -1 */
  function idle(G, pi) {
    const zone = ['ether', 'city'].find((z) => !G.done[z]);
    if (!zone) return -1;
    const rank = (w) => (w.kind === 'hero' ? 100 : 0) + w[zone], ws = G.players[pi].workers;
    return freeWorkers(G, pi, zone).sort((a, b) => rank(ws[a]) - rank(ws[b]))[0] ?? -1;
  }

  const cargoUsed = (P) => P.cargo.wood + P.cargo.stone;
  const cargoFree = (P) => Math.max(0, hull(P) - P.damage - cargoUsed(P));

  function damage(G, pi, n) {
    const P = G.players[pi];
    const held = Math.min(n, shieldLeft(P));
    if (held) { P.used.shield += held; n -= held; log(G, `🔮 Der Ätherschild von ${P.name} fängt ${held} Schaden ab.`); }
    const before = { ...P.cargo };
    for (let k = 0; k < n; k++) {
      P.damage++;
      while (cargoUsed(P) > hull(P) - P.damage && cargoUsed(P) > 0) {
        if (P.cargo.wood >= P.cargo.stone) P.cargo.wood--; else P.cargo.stone--;
      }
    }
    if (isHuman(G, pi)) spill(P, before);
    if (P.damage >= HULL - 1) {          // Absturz: Notschlepp in den Hafen
      if (P.hero !== 'rox') P.towed = [];
      P.cargo = { wood: 0, stone: 0 };
      delete P.spill;                    // beim Absturz ist alles weg, da gibt es nichts zu wählen
      const spot = ALL.find((p) => inPort(p) && free(G, p));
      if (spot) { P.q = spot.q; P.r = spot.r; }
      log(G, `💥 Das Schiff von ${P.name} stürzt ab und wird in den Hafen geschleppt.`);
      arrive(G, pi);
      return true;
    }
    return false;
  }

  /* Wer Fracht verliert, sucht selbst aus, was über Bord geht. Vorläufig geht vom größeren Stapel etwas weg;
     die Wahl tauscht das nachträglich, auch wenn der Rest inzwischen im Lager liegt. */
  function spill(P, before) {
    const lost = { wood: before.wood - P.cargo.wood, stone: before.stone - P.cargo.stone };
    if (!lost.wood && !lost.stone) return;
    const s = P.spill || { pool: before, lost: { wood: 0, stone: 0 } };
    s.lost.wood += lost.wood; s.lost.stone += lost.stone;
    P.spill = s;
    if (!spillRange(P)) delete P.spill;
  }
  /* Wie viel Holz davon über Bord gehen kann: [wenigstens, höchstens, gesamt], null = keine Wahl */
  const spillRange = (P) => rangeOf(P.spill) || rangeOf(P.mend);
  function rangeOf(s) {
    if (!s) return null;
    const n = s.lost.wood + s.lost.stone, min = Math.max(0, n - s.pool.stone), max = Math.min(n, s.pool.wood);
    return max > min ? [min, max, n] : null;
  }
  function jettison(G, pi, wood) {
    const P = G.players[pi], range = spillRange(P);
    if (!range || !Number.isInteger(wood) || wood < range[0] || wood > range[1]) return false;
    const mend = !rangeOf(P.spill), s = mend ? P.mend : P.spill;
    const stone = range[2] - wood, from = mend || s.unloaded ? P.stock : P.cargo;
    from.wood += s.lost.wood - wood; from.stone += s.lost.stone - stone;
    if (from.wood < 0) { from.stone += from.wood; from.wood = 0; }     // schon verbaut: dann vom anderen
    if (from.stone < 0) { from.wood += from.stone; from.stone = 0; }
    delete P[mend ? 'mend' : 'spill'];
    log(G, `${mend ? '🔧' : '🌊'} ${P.name} ${mend ? 'zahlt die Reparatur mit' : 'wirft über Bord'}: ${[wood && `${wood} Holz`, stone && `${stone} Stein`].filter(Boolean).join(', ')}.`);
    return true;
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
    if (P.spill) P.spill.unloaded = true;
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
      G.tales.push({ n: (G.taleNo = (G.taleNo || 0) + 1), player: pi, errand: id, icon: e.icon, title: e.title, text: e.text, summary });
      log(G, `${e.icon} ${P.name} – ${e.title}: ${summary}`);
    }
  }

  function repairShip(G, P) {
    const free = Math.min(P.damage, intact(P, 'werk'));
    const paid = Math.min(P.damage - free, P.stock.wood + P.stock.stone);
    const pool = { ...P.stock };
    takeGoods(P.stock, paid);
    if (paid && isHuman(G, G.players.indexOf(P))) {       // wie beim Frachtverlust: wer zahlt, darf nachträglich wählen
      const m = P.mend || { pool, lost: { wood: 0, stone: 0 } };
      m.lost.wood += pool.wood - P.stock.wood; m.lost.stone += pool.stone - P.stock.stone;
      P.mend = m;
      if (!rangeOf(m)) delete P.mend;
    }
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
      const owner = tableOf(G).sides[DIRS.findIndex((d) => d[0] === dest.q && d[1] === dest.r)];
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
    if (b?.nest) {                                        // der Hort weicht nicht: die Insel prallt ab
      isl.barren = true;
      hit(G, isl, dest, ['i' + isl.id, 'b' + b.id]);
      return;
    }
    if (b) relocate(G, b, dir);
    if (free(G, dest)) { isl.q = dest.q; isl.r = dest.r; }
  }

  function applyWind(G) {
    const { dir, moves, name } = G.wind;
    log(G, `💨 ${name}: Wind nach ${DIR_NAMES[dir]}.`);
    G.hits = [];
    G.players.forEach((P) => { P.used = { shield: 0, gun: 0, ward: 0 }; });
    const along = (p) => { const [dq, dr] = DIRS[dir]; return (p.q + p.r / 2) * (dq + dr / 2) + 0.75 * p.r * dr; };
    for (let s = 0; s < 2; s++) {
      const movers = G.islands.filter((i) => moves[i.level] > s).sort((a, b) => along(b) - along(a));
      movers.forEach((i) => { if (G.islands.includes(i)) pushIsland(G, i, dir, 0); });
    }
  }

  /* Exakte Vorschau des nächsten Windes auf einer Kopie */
  function forecast(G) {
    const C = copy(G);
    C.round++;                                          // der Wind weht zu Beginn der nächsten Runde
    applyWind(C);
    C.round--;
    return C;
  }

  /* ---------- Aktionen im Äther ---------- */
  /* Flugreichweite in Schritten; Rox hat das schnellere Schiff */
  const range = (G, pi, wi) => { const P = G.players[pi]; return Math.max(1, P.workers[wi].ether + 1 + (P.hero === 'rox' ? 1 : 0) - (P.stuck ? 1 : 0)); };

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
  const boardValue = (w) => w.ether + (w.skill === 'entern' ? boost(w) : 0);
  const boardable = (G, pi, wi) => {
    const P = G.players[pi];
    if (P.towed.length >= P.harpoons) return [];
    return G.islands.filter((i) => i.barren && dist(i, P) === 1 && boardValue(P.workers[wi]) >= i.resist);
  };
  const targets = (G, pi) => {
    const P = G.players[pi];
    const out = G.beasts.filter((b) => dist(b, P) === 1).map((b) => ({ type: 'beast', q: b.q, r: b.r }));
    G.players.forEach((o, i) => {
      if (i !== pi && (inFinale(G) || !inPort(o)) && dist(o, P) === 1) out.push({ type: 'ship', q: o.q, r: o.r, index: i });
    });
    return out;
  };

  /* Nr. 47: Wer weit zurückliegt, darf im Finale in einem Einsatz zum Führenden fliegen und ihn angreifen.
     land: das Feld neben ihm, möglichst über ihm, sonst auf kürzestem Weg */
  function raids(G, pi, wi) {
    if (!inFinale(G) || G.round < RAID_ROUND) return [];
    const points = G.players.map((_, i) => score(G, i).total), top = Math.max(...points);
    if (top - points[pi] < RAID_GAP) return [];
    const near = targets(G, pi), spots = reachable(G, pi, wi);
    return rivals(G, pi).filter((i) => points[i] === top && !near.some((t) => t.index === i)).flatMap((i) => {
      const O = G.players[i], high = (n) => Math.sign(n.level - O.level);
      const land = spots.filter((n) => dist(n, O) === 1).sort((a, b) => high(b) - high(a) || a.cost - b.cost)[0];
      return land ? [{ type: 'ship', q: O.q, r: O.r, index: i, land }] : [];
    });
  }
  /* Alles, was dieser Arbeiter jetzt angreifen kann */
  const foes = (G, pi, wi) => [...targets(G, pi), ...raids(G, pi, wi)];

  const BAG = [-2, -1, -1, 0, 0, 1, 1, 2, 2, 3];

  /* Die Blaupause „Bessere Schicksalsmarken“ verbessert den eigenen Beutel */
  function bagOf(P) {
    const bag = BAG.slice();
    if (has(P, 'marken')) { bag[bag.indexOf(-2)] = 0; bag[bag.indexOf(-1)] = 2; }
    return bag;
  }

  function fate(G, P) {
    const hero = P.hero, bag = bagOf(P);
    const drawn = [];
    for (let n = 0; n < (hero === 'gideon' ? 4 : 3); n++) drawn.push(bag.splice(int(G, bag.length), 1)[0]);
    if (hero === 'gideon') drawn.splice(drawn.indexOf(Math.min(...drawn)), 1);
    return { drawn, sum: drawn.reduce((a, b) => a + b, 0) };
  }

  /* Alle gleich wahrscheinlichen Züge aus dem Beutel, als Liste ihrer Summen */
  const sumCache = {};
  function fateSums(P) {
    const n = P.hero === 'gideon' ? 4 : 3, bag = bagOf(P), id = n + ':' + bag;
    if (!sumCache[id]) {
      sumCache[id] = [];
      (function draw(from, drawn) {
        if (drawn.length < n) { for (let i = from; i < bag.length; i++) draw(i + 1, [...drawn, bag[i]]); return; }
        const sum = drawn.reduce((a, b) => a + b, 0);
        sumCache[id].push(n === 4 ? sum - Math.min(...drawn) : sum);
      })(0, []);
    }
    return sumCache[id];
  }

  const sumText = (value, cannons, high, extra, out) => `${value} Arbeiter + ${cannons} Kanonen + ${high ? 1 : 0} Höhe${extra ? ` + ${extra} Wyrmstachel` : ''}${out ? ` + ${out} Außenseiter` : ''}`;

  /* Ruf im Luftkampf, für Angreifer (me) und Verteidiger (foe) bei Sieg oder Niederlage des Angreifers.
     Wer von unten gewinnt, wird gefeiert; wer als Ranghöherer angreift, wird geächtet. */
  function stakes(G, pi, oi) {
    const gap = G.players[pi].fame - G.players[oi].fame;
    const outcast = gap >= RANK_GAP ? -OUTCAST_LOSS : 0, underdog = gap <= -RANK_GAP;
    const fame = inFinale(G) ? FINAL_FAME : UPSET_FAME, loss = inFinale(G) ? FINAL_LOSS : UPSET_LOSS;
    return {
      outcast: !!outcast, underdog,
      win: { me: outcast || (underdog ? fame : 1), foe: underdog ? -loss : 0 },
      lose: { me: outcast - (outcast ? loss : 0), foe: outcast ? fame : 1 },
    };
  }
  /* Im Finale: Kampfkraft für den Angriff auf Ranghöhere */
  function outsider(G, pi, oi) {
    const gap = G.players[oi].fame - G.players[pi].fame;
    return !inFinale(G) ? 0 : gap >= OUTCAST_GAP ? 2 : gap >= RANK_GAP ? 1 : 0;
  }
  const gainFame = (P, n) => { P.fame = Math.max(Math.min(P.fame, 0), P.fame + n); };   // Verluste drücken nicht unter 0

  /* Kampfvorschau: exakte Siegchance und Einsatz, ohne den Zustand oder den Zufall zu verändern */
  function odds(G, pi, t, value) {
    const P = G.players[pi], mine = fateSums(P), level = t.land?.level ?? P.level;
    if (t.type === 'beast') {
      const b = beastAt(G, t);
      const base = value + P.cannons + (level > b.level ? 1 : 0) + spike(P, b);
      const sum = sumText(value, P.cannons, level > b.level, spike(P, b));
      const chance = mine.filter((s) => base + s >= b.power).length / mine.length;
      return { chance, base, sum, foe: b.power, name: b.name, hp: b.hp, reward: rewardText(reward(b)), dmg: Math.max(0, (b.boss ? WYRM_DMG : BEAST_DMG) - shieldLeft(P)) };
    }
    const O = G.players[t.index], theirs = fateSums(O), edge = outsider(G, pi, t.index);
    const base = value + P.cannons + (level > O.level ? 1 : 0) + edge;
    const foe = 2 + O.cannons + (O.level > level ? 1 : 0);
    let wins = 0;
    for (const a of mine) for (const d of theirs) if (base + a > foe + d) wins++;
    return { chance: wins / (mine.length * theirs.length), base, foe, sum: sumText(value, P.cannons, level > O.level, 0, edge), foeSum: `2 Grundwert + ${O.cannons} Kanonen + ${O.level > level ? 1 : 0} Höhe`, name: O.name, stakes: stakes(G, pi, t.index), cannon: O.cannons > 0 && P.cannons < MAX_CANNONS, dmg: Math.max(0, 1 - shieldLeft(P)) };
  }

  /* Der letzte Kampf, nur für die Darstellung: wer von wo gegen wen, und ob der Angriff saß */
  function clash(G, pi, foe, won) {
    const { q, r, level } = G.players[pi], n = (G.clash?.n || 0) + 1;
    G.clash = { n, by: pi, at: { q, r, level }, foe: JSON.parse(JSON.stringify(foe)), won };
  }

  function fight(G, pi, t, value) {
    const P = G.players[pi];
    const mine = fate(G, P);
    if (t.type === 'beast') {
      const b = beastAt(G, t);
      const atk = value + P.cannons + (P.level > b.level ? 1 : 0) + spike(P, b) + mine.sum;
      const text = sumText(value, P.cannons, P.level > b.level, spike(P, b));
      const marks = mine.drawn.map((x) => (x > 0 ? '+' : '') + x).join(' ');
      clash(G, pi, b, atk >= b.power);
      if (atk >= b.power) {
        log(G, `⚔️ ${P.name} trifft ${b.name}: ${atk} gegen ${b.power} (${text}, Marken ${marks}).`);
        const loot = {};
        for (let k = hitsOf(P); k > 0 && b.hp > 0; k--) {
          const won = reward(b);
          pay(G, P, won);
          for (const [x, v] of Object.entries(won)) loot[x] = (loot[x] || 0) + v;
          b.hp--;
          if (b.boss) b.power--;                           // jeder Treffer schwächt den Wyrm
        }
        if (b.hp <= 0) {
          P.deeds.kills++;
          G.beasts.splice(G.beasts.indexOf(b), 1);
          log(G, `🏆 ${b.name} ist besiegt! ${rewardText(loot)} und 1 Trophäe für ${P.name}.`);
          if (b.kind === 'mutter' && int(G, 6) >= 4) {       // bei 5 oder 6
            const old = holds(P, 'stachel');
            if (old) P.gold += 2; else P.finds.push('stachel');
            log(G, `🔱 Im Nest der Hortmutter findet ${P.name} ${old ? '2 Gold' : 'einen Wyrmstachel'}.`);
          }
        } else log(G, `💰 ${P.name} holt für den Treffer: ${rewardText(loot)}.`);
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
    const theirs = fate(G, O);
    const atk = value + P.cannons + (P.level > O.level ? 1 : 0) + outsider(G, pi, oi) + mine.sum;
    const def = 2 + O.cannons + (O.level > P.level ? 1 : 0) + theirs.sum;
    clash(G, pi, { ship: oi, q: O.q, r: O.r, level: O.level }, atk > def);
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
    if (L.cannons > 0 && W.cannons < MAX_CANNONS) { L.cannons--; W.cannons++; loot += ' und 1 Kanone'; }
    const st = stakes(G, pi, oi), fame = atk > def ? st.win : st.lose;
    const changes = [[P, fame.me], [O, fame.foe]].filter(([, n]) => n).map(([X, n]) => { const was = X.fame; gainFame(X, n); return [X, X.fame - was]; });
    log(G, `⚔️ Luftkampf ${atk} gegen ${def}: ${W.name} siegt und erbeutet ${loot}.`);
    if (st.outcast) log(G, `🗯️ Die Stadt ächtet ${P.name}: ein Angriff auf Schwächere.`);
    if (changes.length) log(G, `📣 ${changes.map(([X, n]) => `${X.name} ${n > 0 ? '+' : ''}${n} Ruf`).join(', ')}.`);
    damage(G, li, 1);
    lure(G, pi, 0.25);
  }

  /* ---------- Ernten und Ereignisse ---------- */
  function startHarvest(G, pi, island, value, skill, plus = 1) {
    const P = G.players[pi], base = 2 + Math.floor(value / 2);
    if (G.round >= HORT_ROUND && rnd(G) < HORT) return wakeHort(G, pi, island, base);
    if (!crowded(G) && rnd(G) < WHALE) {
      const spot = DIRS.map((_, d) => step(P, d)).find((p) => free(G, p));
      if (spot) {
        G.beasts.push({ id: G.nextId++, ...spot, level: P.level, boss: false, ...newBeast(G, 'wal') });
        log(G, `🐋 Neben dem Schiff von ${P.name} taucht ein Schatzwal auf.`);
      }
    }
    const events = [pick(G, WILD)];
    if (P.hero === 'kaelen') events.push(pick(G, WILD.filter((e) => e !== events[0])));
    const loose = Object.keys(FINDS).filter((id) => !holds(P, id));
    const find = loose.length && rnd(G) < FIND_CHANCE ? pick(G, loose) : null;
    G.pending = { player: pi, islandId: island.id, find, base, type: island.type, value,
      need: riskNeed(value, skill, plus), events: events.map((e) => EVENTS.indexOf(e)) };
  }

  const barren = (G, id) => { const isl = G.islands.find((i) => i.id === id); if (isl) isl.barren = true; };

  /* Blaupause „Neu würfeln“: ein misslungenes Wagnis, einmal je Ereignis */
  const canReroll = (P) => has(P, 'neuwurf') && P.lore >= TRICK_LORE;
  /* Vierter Balken in der Forschung: einmal je Runde kein Schaden aus einem Ereignis */
  const eventGuard = (G, P) => !P.guarded && unlocked(G, P, 'forschung');

  /* Letzte Fahrt: einmal je Partie, nur im Finale und nur mit deutlichem Rückstand */
  const canRide = (G, pi) => inFinale(G) && !G.players[pi].rode && Math.max(...rivals(G, pi).map((i) => G.players[i].fame)) - G.players[pi].fame >= RIDE_GAP;
  function finishRide(G, pi, roll) {
    const P = G.players[pi], won = roll >= RIDE_NEED;
    G.pending = null;
    let summary;
    if (won) { P.fame += RIDE_FAME; summary = `Würfel ${roll}: Erfolg, +${RIDE_FAME} Ruf.`; }
    else {
      summary = `Würfel ${roll}: Fehlschlag, die Fracht ist weg, ${RIDE_DMG} Schaden.`;
      P.cargo = { wood: 0, stone: 0 };
    }
    log(G, `🐉 ${P.name} – Letzte Fahrt: ${summary}`);
    if (!won) damage(G, pi, RIDE_DMG);
    G.scene = { ride: true, roll, won, summary };
    return summary;
  }

  /* risk: true = wagen, false = sicher, 'find' = statt der Ernte den Fund bergen.
     Nach einem Fehlschlag mit „Neu würfeln“: 'reroll' wirft neu, 'keep' nimmt den Wurf an. */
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
    if (pd.roll) {
      if (risk !== 'reroll' && risk !== 'keep') return null;
      eventNo = pd.choice;
    } else if (risk === 'reroll' || risk === 'keep') return null;
    const ev = EVENTS[pd.events[eventNo]];
    let fx, roll = 0;
    if (risk) {
      roll = risk === 'keep' ? pd.roll : 1 + int(G, 6);
      if (risk === 'reroll') { P.lore -= TRICK_LORE; log(G, `🎲 ${P.name} zahlt ${TRICK_LORE} Wissen und wirft neu: ${pd.roll} wird zu ${roll}.`); }
      else if (risk === true && roll < pd.need && canReroll(P)) {
        pd.roll = roll; pd.choice = eventNo;            // erst fragen, dann abrechnen
        return `Würfel ${roll}: Fehlschlag.`;
      }
      fx = ev.risk[roll >= pd.need ? 1 : 2];
    } else fx = ev.safe[1];
    /* Ereignisschutz: nur, wenn wirklich Schaden käme */
    const spared = (fx.dmg || 0) > shieldLeft(P) && eventGuard(G, P);
    if (spared) { P.guarded = true; fx = { ...fx, dmg: 0 }; }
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
    if (spared) parts.push('der Ereignisschutz hält den Schaden ab');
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
    /* Was sich mit „Belohnung verdoppeln“ noch einmal holen lässt, bis der Zug zu Ende ist */
    const extra = Object.fromEntries([['fame', fx.fame], ['gold', fx.gold], ['lore', fx.lore], [pd.type, Math.max(0, fx.res || 0)]].filter(([, v]) => v > 0));
    if (Object.keys(extra).length) P.echo = { name: ev.name, gain: extra }; else delete P.echo;
    G.scene = { event: pd.events[eventNo], ending: !risk ? 'safe' : roll >= pd.need ? 'win' : 'lose', roll, summary, crashed, shielded,
      beast: beast ? { name: beast.name, power: beast.power, fuse: beast.fuse } : null };
    if (fx.next && !crashed) G.pending = { player: pd.player, base: 0, type: pd.type, need: pd.need, find: null,
      events: [EVENTS.findIndex((e) => e.name === fx.next)] };
    return summary;
  }

  /* ---------- Stadt ---------- */
  function buildCost(P, id, value) {
    const b = BUILDINGS[id], more = id === 'haus' ? houseStep(P) : 0;
    const c = { wood: b.wood + more, stone: b.stone + more, lore: b.lore };
    if (value >= 3) { if (c.stone >= c.wood) c.stone--; else c.wood--; }
    const less = () => { const k = c.stone >= c.wood ? 'stone' : 'wood'; c[k] = Math.max(0, c[k] - 1); };
    if (P.hero === 'brida') less();
    if (holds(P, 'plan')) less();
    return c;
  }

  /* Was zu einer Zahlung noch fehlt, in Worten (leer = bezahlbar) */
  const NEED = { wood: 'Holz', stone: 'Stein', gold: 'Gold', lore: 'Wissen' };
  const lack = (have, need, where = '') => Object.keys(NEED).filter((k) => (need[k] || 0) > have[k])
    .map((k) => `${need[k] - have[k]} ${NEED[k]}${where}`);

  /* Nr. 30: nicht bloß zu teuer, sondern gar nicht möglich (Blaupause fehlt, ausgereizt, schon getan) */
  const isOff = (missing) => missing.some((m) => m.startsWith('nicht möglich') || m.startsWith('Blaupause'));
  const option = (id, label, cost, effect, missing = []) => {
    const miss = missing.filter(Boolean);
    return { id, label, cost, detail: `${cost} · ${effect}`, missing: miss, ok: !miss.length, off: isOff(miss) };
  };
  const planNeed = (P, id) => (has(P, id) ? '' : `Blaupause „${PLANS[id].name}“`);

  /* Verbesserungen: Matrosen nur, solange das Schiff im Hafen liegt. gift: mit dem Geschenk der Gilde, ohne Blaupause und Gold */
  function trainOptions(G, pi, gift) {
    const P = G.players[pi], out = [], cost = gift ? 'kostenlos' : `${TRAIN_FEE} Gold`, gold = gift ? [] : lack(P, { gold: TRAIN_FEE });
    for (const [id, s] of Object.entries(SKILLS)) {
      if (!s.plan) continue;
      const base = [gift ? '' : planNeed(P, s.plan), inPort(P) ? '' : 'das Schiff im Hafen', ...gold];
      const able = P.sailors.map((x, j) => ({ x, j })).filter(({ x }) => !x.skill && !x.waiting);
      if (!able.length) out.push(option(`train:${id}`, `Matrose wird ${s.name}`, cost, s.text(SKILL_PLUS), [...base, 'ein Matrose ohne Fähigkeit an Bord']));
      for (const { x, j } of able) out.push(option(`train:${id}:${j}`, `${x.name} (Äther ${x.v}) wird ${s.name}`, cost, s.text(SKILL_PLUS), base));
    }
    for (const [id, s] of Object.entries(JOBS)) {
      if (jobOf(P, id)) { if (!gift) out.push(option(`train:${id}`, `Angestellter wird ${s.name}`, cost, s.text, ['nicht möglich: hast du schon'])); continue; }
      out.push(option(`train:${id}`, `Angestellter wird ${s.name}`, cost, s.text, [gift ? '' : planNeed(P, id), ...gold, P.clerks.some((c) => !c.job) ? '' : 'ein Angestellter ohne Beruf (neue kommen mit Wohnhäusern)']));
    }
    return out;
  }
  const cannonOption = (P, gift) => option('cannon', 'Kanone kaufen', gift ? 'kostenlos' : `${CANNON_FEE} Gold`, 'Kampfkraft +1',
    [gift ? '' : planNeed(P, 'kanone'), ...(gift ? [] : lack(P, { gold: CANNON_FEE })), P.cannons < MAX_CANNONS ? '' : `nicht möglich: höchstens ${MAX_CANNONS} Kanonen`]);
  /* Was das Geschenk der Gilde jetzt hergibt */
  const giftOptions = (G, pi) => (holds(G.players[pi], 'gilde') ? [cannonOption(G.players[pi], true), ...trainOptions(G, pi, true)] : []);

  /* Liste aller Stadtaktionen samt Kosten und dem, was fehlt, für UI und KI */
  function cityOptions(G, pi, value, kind) {
    const P = G.players[pi], out = [];
    const add = (...a) => out.push(option(...a));
    for (const [id, b] of Object.entries(BUILDINGS)) {
      const c = buildCost(P, id, value), max = { turm: MAX_TOWERS, werk: MAX_WORKS }[id];
      add('build:' + id, `${b.name} bauen`, `${c.wood} Holz, ${c.stone} Stein${c.lore ? `, ${c.lore} Wissen` : ''}`, `${b.text}${id === 'haus' && crewFull(P) ? ` · Du hast schon ${MAX_CREW} Leute: Es kommt niemand dazu` : ''}${holds(P, 'plan') ? ' · mit Baumeisterplan' : ''}`,
        [b.plan ? planNeed(P, b.plan) : '', max && P[COUNT[id]] >= max ? `nicht möglich: höchstens ${max}` : '',
          ...lack({ ...P.stock, lore: P.lore }, c), P.plots > 0 ? '' : '1 freier Bauplatz']);
    }
    /* Tagwerk: kostet nichts, bringt den Arbeiterwert, je Art einmal pro Runde; nur für Angestellte */
    for (const [to, job, label] of [['wood', 'rubble', 'Trümmer räumen: Holz'], ['stone', 'rubble', 'Trümmer räumen: Stein'], ['gold', 'port', 'Am Hafen aushelfen']])
      add('work:' + to, label, 'Tagwerk', `+${value} ${NEED[to]}`,
        [kind === 'hero' ? 'nicht möglich: nur für Angestellte' : '', P.worked[job] ? 'nicht möglich: diese Runde schon getan' : '']);
    for (const own of [true, false]) {
      const { broken, n } = repairable(G, pi, own);
      if (broken) add('repair:' + (own ? 'own' : 'city'), own ? 'Eigenes Viertel reparieren' : 'Öffentliche Gebäude reparieren',
        'je 1 Holz oder Stein', `${Math.max(1, n)} von ${broken} beschädigt${own ? '' : ' · je 1 Fähnchen'}`, [n > 0 ? '' : '1 Holz oder Stein']);
    }
    G.orders.forEach((o, i) => add('order:' + i, `Stadtlieferung: ${o.name}`, `${o.wood} Holz, ${o.stone} Stein`,
      `offen für alle · ${o.fame} Ruf, ${o.gold} Gold, 1 Fähnchen`, lack(P.stock, o)));
    for (const id of CIVIC) {
      const r = requestOf(G, id);
      if (r) add('request:' + id, `${PUBLIC[id].name}: ${r.name}`, costText(r.cost), `offen für alle · ${r.fame} Ruf, 1 Fähnchen${r.cost.wood || r.cost.stone ? ' · nicht ins Stadtlager' : ''}`,
        lack({ ...P.stock, gold: P.gold, lore: P.lore }, r.cost));
    }
    for (const [id, b] of Object.entries(PUBLIC)) {
      if (G.built[id]) continue;
      const c = publicCost(G, id);
      add('public:' + id, `${b.name} errichten`, `Stadtlager: ${c.wood} Holz, ${c.stone} Stein`,
        `${b.fame} Ruf je Bauherr und Fähnchen · ${b.text}`, [...publicNeeds(G, id), ...lack(G.warehouse, c, ' im Stadtlager')]);
    }
    out.push(...trainOptions(G, pi));
    const goods = P.stock.wood + P.stock.stone, short = (n) => (goods < n ? `${n - goods} Holz oder Stein` : '');
    const studied = P.worked.lore ? 'nicht möglich: diese Runde schon getan' : '';
    out.push(cannonOption(P));
    if (P.harpoons < 2) add('harpoon', 'Zweite Harpune kaufen', `${HARPOON_FEE} Gold`, 'zwei Bruchstücke gleichzeitig schleppen', [planNeed(P, 'entern'), ...lack(P, { gold: HARPOON_FEE })]);
    add('lore:goods', 'Rohstoffe gegen Wissen', '3 Holz oder Stein', '1 Wissen, einmal je Runde', [planNeed(P, 'wissen'), studied, short(3)]);
    add('lore:gold', 'Gold gegen Wissen', '3 Gold', '1 Wissen, einmal je Runde', [planNeed(P, 'wissen'), studied, ...lack(P, { gold: 3 })]);
    add('market:goods', 'Rohstoffe gegen Gold', '2 Holz oder Stein', '2 Gold', [planNeed(P, 'gold'), short(2)]);
    add('market:lore', 'Wissen gegen Gold', '1 Wissen', '2 Gold', [planNeed(P, 'gold'), ...lack(P, { lore: 1 })]);
    return out;
  }

  /* Jemanden verbessern; arg = Fähigkeit oder Beruf, j = welcher Matrose */
  function train(G, P, arg, j) {
    const s = SKILLS[arg] || JOBS[arg];
    if (SKILLS[arg]) {
      const x = P.sailors[+j], w = P.workers.find((y) => y.kind === 'sailor' && y.name === x.name);
      for (const y of [x, w]) if (y) Object.assign(y, { skill: arg, plus: SKILL_PLUS });
      log(G, `🎓 ${P.name}: ${x.name} ist jetzt ${s.name}.`);
      return;
    }
    const i = P.clerks.findIndex((c) => !c.job), w = P.workers.find((y) => y.clerk === i);
    P.clerks[i].job = arg;
    if (w) w.job = arg;
    log(G, `🎓 ${P.name}: Ein Angestellter ist jetzt ${s.name}.`);
  }

  function doCity(G, pi, id, value, give, gift) {
    const P = G.players[pi];
    const [kind, arg, pay] = id.split(':');
    if (kind === 'work') {
      if (arg === 'gold') { P.gold += value; P.worked.port = true; } else { P.stock[arg] += value; P.worked.rubble = true; }
      log(G, `🧹 ${P.name}, Tagwerk: ${arg === 'gold' ? 'am Hafen ausgeholfen' : 'Trümmer geräumt'}, +${value} ${NEED[arg]}${arg === 'gold' ? '' : ' ins eigene Lager'}.`);
    } else if (kind === 'repair') {
      const own = arg === 'own';
      let { n } = repairable(G, pi, own);
      takeGoods(P.stock, n, give);
      if (!own) G.flags[pi] += n;
      log(G, `🛠️ ${P.name}: ${n} ${own ? 'Gebäude im eigenen Viertel' : 'öffentliche Gebäude'} repariert.`);
      if (own) {
        for (const k of ['werk', 'turm', 'labor', 'haus']) {
          const m = Math.min(n, P.broken[k]);
          P.broken[k] -= m; n -= m; P.fame += m * BROKEN_FAME;
          if (k === 'werk') P.tools.city += m;              // der Bonus ist sofort wieder da
          if (k === 'turm') P.tools.ether += m;
        }
        rate(P);
      } else {
        for (const c of CIVIC) if (n > 0 && G.broken[c]) { delete G.broken[c]; n--; }
        settleBonus(G);
      }
    } else if (kind === 'build') {
      const c = buildCost(P, arg, value);
      P.stock.wood -= c.wood; P.stock.stone -= c.stone; P.lore -= c.lore; P.plots--;
      if (holds(P, 'plan')) spend(P, 'plan');
      P[COUNT[arg]]++;
      P.fame += { haus: 2, turm: 2, labor: 3, werk: 0 }[arg];
      log(G, `🔨 ${P.name} baut: ${BUILDINGS[arg].name}.`);
      /* jedes Haus bringt eine Person, abwechselnd; ein neu gebautes nach Zerstörung nicht noch einmal */
      if (arg === 'haus' && P.houses > P.peak) {
        P.peak = P.houses;
        const clerk = P.houses % 2;
        if (crewFull(P)) turnedAway(G, P, clerk ? 'Angestellte' : 'Matrose');
        else if (clerk) P.clerks.push({ v: 1 });
        else {
          const s = { name: freshName(G, P), v: 2, waiting: true };
          P.sailors.push(s);
          log(G, `🏠 ${s.name} zieht bei ${P.name} ein und will als Matrose anheuern.`);
          embark(G, P);
        }
      }
      if (P.ruined?.[arg]) {
        P.ruined[arg]--; P.fame += BROKEN_FAME;
        rate(P);
        log(G, `🌱 Der Neubau bringt ${P.name} ${BROKEN_FAME} Ruf zurück.`);
      }
    } else if (kind === 'order') {
      const o = G.orders[+arg];
      P.stock.wood -= o.wood; P.stock.stone -= o.stone;
      G.warehouse.wood += o.wood; G.warehouse.stone += o.stone;
      P.fame += o.fame; P.gold += o.gold; G.flags[pi]++;
      P.deeds.orders = (P.deeds.orders || 0) + 1;
      log(G, `📦 ${P.name} liefert: ${o.name}. ${o.wood} Holz, ${o.stone} Stein ins Stadtlager, +${o.fame} Ruf, +${o.gold} Gold, 1 Fähnchen.`);
      G.orders[+arg] = newOrder(G);
    } else if (kind === 'public') {
      const b = PUBLIC[arg], c = publicCost(G, arg);
      G.warehouse.wood -= c.wood; G.warehouse.stone -= c.stone; G.built[arg] = pi + 1;
      newRequest(G, arg);
      const paid = [];
      G.players.forEach((X, i) => {
        const shares = Math.min((i === pi ? 1 : 0) + G.flags[i], 3);
        X.fame += b.fame * shares; X.gold += b.gold * shares;
        if (shares) paid.push(`${X.name} +${b.fame * shares} Ruf${b.gold ? `, +${b.gold * shares} Gold` : ''}`);
      });
      G.flags = G.flags.map(() => 0);
      log(G, `🏛️ ${P.name} errichtet: ${b.name}! Aus dem Stadtlager: ${c.wood} Holz, ${c.stone} Stein. Lohn: ${paid.join('; ')}.`);
      settleBonus(G);
      if (arg === 'rat' && !G.finale) {
        G.finale = G.round + 1;
        log(G, `⏳ Das Finale steht bevor: Nach dieser Runde folgen noch genau ${FINALE_ROUNDS} Runden.`);
      }
    } else if (kind === 'request') {
      const r = requestOf(G, arg);
      for (const [k, v] of Object.entries(r.cost)) { if (k === 'wood' || k === 'stone') P.stock[k] -= v; else P[k] -= v; }
      P.fame += r.fame; G.flags[pi]++;
      delete G.requests[arg];
      log(G, `📌 ${P.name} erfüllt für ${PUBLIC[arg].name}: ${r.name} (+${r.fame} Ruf, 1 Fähnchen).`);
    } else if (kind === 'cannon') { if (!gift) P.gold -= CANNON_FEE; P.cannons++; log(G, `💣 ${P.name} rüstet eine Kanone nach.`); }
    else if (kind === 'harpoon') { P.gold -= HARPOON_FEE; P.harpoons++; log(G, `🪝 ${P.name} kauft eine zweite Harpune.`); }
    else if (kind === 'lore') {
      if (arg === 'gold') P.gold -= 3; else takeGoods(P.stock, 3, give);
      P.lore++; P.worked.lore = true;
      log(G, `📘 ${P.name} tauscht ${arg === 'gold' ? '3 Gold' : '3 Rohstoffe'} gegen 1 Wissen.`);
    } else if (kind === 'market') {
      if (arg === 'lore') P.lore--; else takeGoods(P.stock, 2, give);
      P.gold += 2;
      log(G, `🪙 ${P.name} tauscht ${arg === 'lore' ? '1 Wissen' : '2 Rohstoffe'} gegen 2 Gold.`);
    } else if (kind === 'train') {
      if (!gift) P.gold -= TRAIN_FEE;
      train(G, P, arg, pay);
    }
  }

  /* ---------- Zugfolge ---------- */
  /* Endwertung eines Bereichs: je zwei Balken eine Stufe, mal dem, was man selbst geschafft hat. Ohne heiles Zentrum nichts */
  function areaScore(G, pi, area) {
    const P = G.players[pi], A = AREAS[area], tier = Math.floor(Math.min(P.tracks[area], MAX_LEVEL) / 2);
    const n = { militaer: P.deeds.kills, forschung: P.deeds.harvest, wirtschaft: homeIntact(P) }[area];
    const worth = tier * Math.floor(n / A.per), open = active(G, area);
    return { n, tier, worth, open, points: open ? worth : 0 };
  }
  function score(G, pi) {
    const P = G.players[pi];
    const parts = { Ruf: P.fame, Wohnhäuser: 2 * intact(P, 'haus') };
    const how = { Ruf: 'gesammelter Ruf', Wohnhäuser: `${intact(P, 'haus')} heile Wohnhäuser × 2` };
    for (const [id, a] of Object.entries(AREAS)) {
      const s = areaScore(G, pi, id);
      parts[a.name] = s.points;
      how[a.name] = `${s.n} ${a.unit}${a.per > 1 ? `, je ${a.per}` : ''} × Stufe ${s.tier}${s.open ? '' : `. ${PUBLIC[a.center].name} ${G.built[a.center] ? 'ist beschädigt' : 'fehlt'}${s.worth ? `, sonst ${s.worth}` : ''}`}`;
    }
    const flags = G.flags[pi];
    parts.Fähnchen = FLAG_FAME * flags;
    how.Fähnchen = `${flags} Fähnchen × ${FLAG_FAME}, gezählt am Ende`;
    return { parts, how, total: Object.values(parts).reduce((a, b) => a + b, 0) };
  }

  const hasMove = (G, pi) => freeWorkers(G, pi, 'ether').length || freeWorkers(G, pi, 'city').length;

  function nextTurn(G) {
    if (G.pending || G.over) return;
    G.done = {};
    G.players.forEach((P) => { delete P.echo; });
    G.players.forEach((P, i) => { if (!hasMove(G, i)) P.passed = true; });
    if (G.players.every((P) => P.passed)) return endRound(G);
    let n = (G.current + 1) % G.players.length;
    while (G.players[n].passed) n = (n + 1) % G.players.length;
    G.current = n;
  }

  /* Nach einem Einsatz bleibt man am Zug, solange die andere Seite noch geht */
  function afterAction(G) {
    if (G.pending || G.over || isHuman(G, G.current)) return;   // wer manuell spielt, beendet den Zug selbst
    if (workersFor(G, G.current, 'ether').length || workersFor(G, G.current, 'city').length) return;
    nextTurn(G);
  }

  const inFinale = (G) => !!G.finale && G.round >= G.finale;
  const lastRound = (G) => (G.finale ? G.finale + FINALE_ROUNDS - 1 : MAX_ROUND);

  function endRound(G) {
    if (G.round >= lastRound(G)) {
      G.over = true;
      log(G, '🏁 Die Zeit ist um. Die Stadt wählt den Vorsitz.');
      return;
    }
    G.round++;
    if (!G.finale && G.round >= FINALE_LATEST) G.finale = G.round;
    G.start = (G.start + 1) % G.players.length;
    G.current = G.start;
    delete G.preWind;
    G.preWind = copy(G);                                   // Stand vor dem Wind, nur für die Darstellung
    applyWind(G);
    G.wind = drawWind(G);
    G.players.forEach((P, i) => {
      if (jobOf(P, 'bankier')) P.gold++;
      if (jobOf(P, 'gelehrter')) P.lore++;
      /* die KI nimmt, wovon sie weniger hat; wer selbst spielt, stellt es ein */
      if (jobOf(P, 'handwerker')) P.stock[isHuman(G, i) ? P.craft : P.stock.wood <= P.stock.stone ? 'wood' : 'stone']++;
      arrive(G, i); refreshWorkers(P);
    });
    G.orders.shift(); G.orders.push(newOrder(G));           // der älteste Auftrag wird abgehängt
    for (const id of CIVIC) if (G.built[id] && G.requests[id] == null) newRequest(G, id);
    beastsAct(G);
    if (G.lost) {
      G.over = true;
      log(G, '🏚️ Alle Gebäude sind zerstört. Die Stadt ist verloren, niemand wird den Rat führen.');
      return;
    }
    // Die Welt wächst nach: kahle Ränder werden neu besiedelt
    const green = G.islands.filter((x) => !x.barren).length;
    for (const isl of G.islands.filter((x) => x.barren && dist(x, CENTER) >= 4).slice(0, Math.max(0, tableOf(G).green - green))) isl.barren = false;
    while (G.islands.length < tableOf(G).least) {
      const spots = ALL.filter((p) => free(G, p) && dist(p, CENTER) === R);
      G.islands.push(freshIsland(G, pick(G, spots), int(G, 3)));
    }
    if (G.round % 3 === 0 && !crowded(G)) spawnBeast(G, false);
    if (G.round === 7) { spawnBeast(G, true); log(G, '🐉 Aus dem Abgrund steigt der Schlundwyrm! Drei Treffer bezwingen ihn, jeder schwächt ihn, sonst trifft er jede Runde bei jedem ein Gebäude.'); }
    log(G, `— Runde ${G.round} —`);
    if (G.round === G.finale) log(G, `🔔 Das Finale beginnt: noch ${FINALE_ROUNDS} Runden. Der Hafen schützt nicht mehr, Siege über Ranghöhere zählen doppelt.`);
    if (!hasMove(G, G.current)) nextTurn(G);
  }

  /* Wofür ein Arbeiter in dieser Runde eingesetzt wurde, für die Anzeige */
  const DID = { fly: 'geflogen', harvest: 'geerntet', board: 'geentert', fight: 'gekämpft', intercept: 'abgefangen', ride: 'Letzte Fahrt', city: 'Stadt' };

  /* Nr. 25: Das Flugschiff holt Fracht und Schlepp ab, ohne Arbeiter, einmal je Runde. */
  function pickupOption(G, pi) {
    const P = G.players[pi];
    return option('pickup', 'Ressourcen abholen', `${PICKUP_FEE} Gold`, 'das Flugschiff bringt Fracht und Bruchstücke heim, kostet keinen Arbeiter', [
      P.picked ? 'nicht möglich: diese Runde schon abgeholt' : '',
      inPort(P) ? 'nicht möglich: im Hafen wird ohnehin entladen' : '',
      !inPort(P) && !cargoUsed(P) && !P.towed.length ? 'nicht möglich: nichts an Bord und nichts im Schlepp' : '',
      ...lack(P, { gold: PICKUP_FEE })]);
  }
  /* what = { wood, stone, towed }: wie viel abgeholt wird */
  function pickup(G, pi, what) {
    const P = G.players[pi], o = pickupOption(G, pi);
    const have = { wood: P.cargo.wood, stone: P.cargo.stone, towed: P.towed.length };
    const n = Object.fromEntries(Object.keys(have).map((k) => [k, what?.[k] || 0]));
    if (!o.ok || Object.keys(have).some((k) => !Number.isInteger(n[k]) || n[k] < 0 || n[k] > have[k]) || !(n.wood + n.stone + n.towed)) return false;
    P.gold -= PICKUP_FEE; P.picked = true;
    for (const k of ['wood', 'stone']) { P.cargo[k] -= n[k]; P.stock[k] += n[k]; }
    P.towed.splice(0, n.towed); P.plots += n.towed;
    log(G, `✈️ ${P.name} lässt abholen: ${[n.wood && `${n.wood} Holz`, n.stone && `${n.stone} Stein`, n.towed && `${n.towed} Bruchstück(e)`].filter(Boolean).join(', ')} (${PICKUP_FEE} Gold).`);
    return true;
  }

  /* Kniffe und alles andere, was keinen Arbeiter braucht. Was gerade nicht passt, steht nicht da */
  function freeOptions(G, pi) {
    const P = G.players[pi], out = [], goods = P.stock.wood + P.stock.stone;
    const free = 'kostet keinen Arbeiter', add = (id, label, cost, effect, missing) => out.push(option(id, label, cost, `${effect} · ${free}`, missing));
    for (const [id, name, c, cost] of RELOADS) {
      const kind = id.split(':')[0];
      if (!spent(P, kind) || !(kind === 'gun' ? gunCap(P) : shieldCap(P))) continue;
      add('reload:' + id, `${name} neu laden`, cost, 'vom Schlundwyrm leergeschossen', c.goods ? [goods < c.goods ? `${c.goods - goods} Holz oder Stein` : ''] : lack(P, c));
    }
    if (mateReady(G, P)) P.sailors.forEach((s, j) => add('mate:' + j, `Erster Steuermann ersetzt ${s.name}`, 'kostenlos',
      `Grundwert ${MATE_VALUE}, ${SKILLS.maat.text(SKILL_PLUS)}. ${s.name} (Äther ${s.v}${s.skill ? `, ${SKILLS[s.skill].name}` : ''}) geht`));
    if (has(P, 'zwei') && !P.clerks.some((c) => c.twice)) {
      const c = P.clerks.reduce((a, b) => (b.v > a.v ? b : a));
      add('boost', 'Angestellten verdoppeln', `${BOOST_FEE} Gold`, `Grundwert ${c.v} wird ${2 * c.v}, bis zum Ende`, lack(P, { gold: BOOST_FEE }));
    }
    if (has(P, 'extra')) {
      const w = tiredClerk(P);
      if (P.again || w) add('again', 'Weitere Aktion für einen Angestellten', `${AGAIN_FEE} Gold`, 'er arbeitet in deinem nächsten Zug noch einmal, einmal je Runde',
        [P.again ? 'nicht möglich: diese Runde schon genutzt' : '', ...lack(P, { gold: AGAIN_FEE })]);
    }
    if (has(P, 'doppel') && P.echo) add('double', `Belohnung verdoppeln: ${P.echo.name}`, `${TRICK_LORE} Wissen`, gainText(P.echo.gain), lack(P, { lore: TRICK_LORE }));
    if (jobOf(P, 'handwerker')) add('craft', `Handwerker umstellen: liefert ${NEED[P.craft]}`, 'kostenlos', `liefert dann je Runde 1 ${NEED[P.craft === 'wood' ? 'stone' : 'wood']}`);
    if (has(P, 'heil')) add('ward', `Gebäude heil halten: ${P.ward ? 'eingeschaltet' : 'ausgeschaltet'}`, 'umschalten', `eingeschaltet zahlst du bei einem Treffer von selbst ${TRICK_LORE} Wissen, einmal je Runde`);
    return out;
  }
  const gainText = (g) => Object.entries(g).map(([k, v]) => `+${v} ${NEED[k] || 'Ruf'}`).join(', ');
  const tiredClerk = (P) => P.workers.filter((w) => w.kind === 'clerk' && w.used).sort((a, b) => b.city - a.city)[0];
  function doFree(G, pi, id, give) {
    const P = G.players[pi], [kind, arg, pay] = id.split(':');
    if (!freeOptions(G, pi).some((o) => o.id === id && o.ok)) return false;
    if (kind === 'reload') {
      if (pay === 'goods') takeGoods(P.stock, 3, give); else P[pay] -= 2;
      P.spent[arg]--;
      log(G, `${arg === 'gun' ? '💥' : '🔮'} ${P.name} lädt neu: ${arg === 'gun' ? 'Wachturm' : 'Ätherschild'}.`);
    } else if (kind === 'mate') {
      const old = P.sailors[+arg], k = P.workers.findIndex((w) => w.kind === 'sailor' && w.name === old.name);
      const s = { name: 'Sörn', v: MATE_VALUE, skill: 'maat', plus: SKILL_PLUS, ...(old.waiting ? { waiting: true } : {}) };
      P.sailors[+arg] = s; P.mate = true;
      if (k >= 0) { const { used, did } = P.workers[k]; P.workers[k] = { ...sailorWorker(P, s), used, did }; }   // Ersatz bringt keinen zweiten Einsatz
      rate(P);
      log(G, `🎖️ Der Erste Steuermann kommt zu ${P.name} und ersetzt ${old.name}.`);
    } else if (kind === 'boost') {
      const i = P.clerks.reduce((a, c, k) => (c.v > P.clerks[a].v ? k : a), 0), w = P.workers.find((x) => x.clerk === i);
      P.gold -= BOOST_FEE; P.clerks[i].twice = true;
      if (w) w.base.city = 2 * P.clerks[i].v;
      rate(P);
      log(G, `👥 ${P.name} verdoppelt den Grundwert eines Angestellten.`);
    } else if (kind === 'again') {
      const w = tiredClerk(P);
      P.gold -= AGAIN_FEE; P.again = true; w.used = false; delete w.did;
      log(G, `⏳ ${P.name} zahlt ${AGAIN_FEE} Gold: Ein Angestellter arbeitet noch einmal.`);
    } else if (kind === 'double') {
      const g = { ...P.echo.gain };
      P.lore -= TRICK_LORE;
      for (const k of ['wood', 'stone']) if (g[k]) { g[k] = inPort(P) ? g[k] : Math.min(g[k], cargoFree(P)); (inPort(P) ? P.stock : P.cargo)[k] += g[k]; }
      for (const k of ['fame', 'gold', 'lore']) P[k] += g[k] || 0;
      log(G, `⭐ ${P.name} verdoppelt die Belohnung aus „${P.echo.name}“: ${gainText(g)}.`);
      delete P.echo;
    } else if (kind === 'craft') P.craft = P.craft === 'wood' ? 'stone' : 'wood';
    else if (kind === 'ward') P.ward = !P.ward;
    return true;
  }
  /* Aktionen ohne Arbeiter, die neben den Stadtaktionen stehen */
  const extraOptions = (G, pi) => [pickupOption(G, pi), ...freeOptions(G, pi)];

  /* Für den Export: jeder Einsatz als Zeile, auch Flüge, die nicht im Logbuch stehen */
  function record(G, P, w, a) {
    const who = { hero: 'Anführer', sailor: `Matrose ${w.name}`, clerk: 'Angestellter' }[w.kind];
    const where = a.q === undefined ? '' : ` auf Feld ${a.q},${a.r}${a.level === undefined ? '' : `, Ebene ${LEVELS[a.level]}`}`;
    note(G, `· R${G.round} ${P.name}, ${who}: ${a.type === 'city' ? a.id : DID[a.type] + where}`);
  }

  function act(G, a) {
    if (G.over || G.pending) return false;
    const pi = G.current, P = G.players[pi];
    if (a.type === 'plan') return develop(G, pi, a.id);
    if (a.type === 'pass') { P.passed = true; log(G, `${P.name} passt.`); nextTurn(G); return true; }
    if (mustPlan(P)) return false;                        // erst entwickeln, dann ziehen
    if (a.type === 'pickup') return pickup(G, pi, a);
    if (a.type === 'free') return doFree(G, pi, a.id, a.give);
    if (a.type === 'gift') {
      if (!giftOptions(G, pi).some((x) => x.id === a.id && x.ok)) return false;
      spend(P, 'gilde');
      log(G, `🎟️ ${P.name} löst das Geschenk der Gilde ein.`);
      doCity(G, pi, a.id, 0, undefined, true);
      return true;
    }
    if (a.type === 'end') {                               // Zug beenden, ohne die Runde zu passen
      if (!G.done.ether && !G.done.city) return false;
      const lost = P.workers[idle(G, pi)];
      if (lost) { use(lost, 'verfallen'); log(G, `⌛ ${P.name}: ${lost.name || (lost.kind === 'hero' ? 'Der Anführer' : 'Ein Angestellter')} bleibt ungenutzt und verfällt für diese Runde.`); }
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
      record(G, P, w, a);
      P.deeds.harvest++;
      if (isl.level === 2) P.deeds.high++;
      if (isl.level === 0) P.deeds.low++;
      G.done.ether = true;
      startHarvest(G, pi, isl, value, w.skill, boost(w));
      if (!G.pending) afterAction(G);                     // der Hort fragt nichts
      return true;                       // sonst Zugwechsel erst nach resolve()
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
      P.deeds.intercepts = (P.deeds.intercepts || 0) + 1;
      const summary = `+${RESCUE_FAME} Ruf, +1 Fähnchen`;
      G.tales.push({ n: (G.taleNo = (G.taleNo || 0) + 1), player: pi, icon: '🛡️', ...RESCUES[t.owner === null ? 'city' : t.owner === pi ? 'own' : 'rival'], summary, sound: 'crash' });
      log(G, `🛡️ ${P.name}: Insel (Wucht ${t.force}) vor der Stadt abgefangen, ${summary}.`);
    } else if (a.type === 'fight') {
      const t = foes(G, pi, a.worker).find((x) => x.q === a.q && x.r === a.r);
      if (!t) return false;
      if (t.land) {                                       // Nr. 47: hinfliegen und angreifen in einem Einsatz
        P.q = t.land.q; P.r = t.land.r; P.level = t.land.level;
        log(G, `✈️ ${P.name} stürmt heran und greift ${G.players[t.index].name} an.`);
        arrive(G, pi);
      }
      fight(G, pi, t, fightValue(w, t.type === 'ship'));
    } else if (a.type === 'ride') {
      if (!canRide(G, pi)) return false;
      P.rode = true;
      use(w, DID.ride);
      record(G, P, w, a);
      G.done.ether = true;
      finishRide(G, pi, 1 + int(G, 6));
      afterAction(G);
      return true;
    } else if (a.type === 'city') {
      const o = cityOptions(G, pi, value, w.kind).find((x) => x.id === a.id);
      if (!o || !o.ok) return false;
      record(G, P, w, a);
      doCity(G, pi, a.id, value, a.give);
    } else return false;
    if (a.type !== 'city') record(G, P, w, a);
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

  const api = { MAX_CREW, DULL_VALUE, RAID_GAP, crewSize, crewFull, publicNeeds, seatNeeds, raids, foes, BROKEN_FAME, PICKUP_FEE, pickupOption, freeOptions, extraOptions, giftOptions, gainText, isHuman, payRange, guardValue, FLAG_FAME, baseValue, riskNeed, hull, stakes, outsider, RANK_GAP, SKILLS, JOBS, jobOf, skillText, boost, ERRANDS, FINDS, REQUESTS, SPIKE, fightValue, buildCost, prey, canRide, canReroll, eventGuard, RIDE_FAME, RIDE_NEED, RIDE_DMG, R, HULL, MAX_ROUND, MAX_LEVEL, BEASTS, calm, reward, rewardText, hitsOf, inFinale, lastRound, startSpots, place, spillRange, jettison, log, note, copy, DIRS, DIR_NAMES, LEVELS, HEROES, heroOf, faceOf, EVENTS, BUILDINGS, COUNT, KINDS, PUBLIC, CENTERS, TRACKS, AREAS, PLANS, ALL,
    TRAIN_FEE, BOOST_FEE, AGAIN_FEE, TRICK_LORE, CANNON_FEE, HARPOON_FEE, MAX_CANNONS, MAX_TOWERS, MAX_WORKS,
    has, openPlans, mustPlan, active, unlocked, mateReady, areaScore, homeCount, homeIntact,
    dist, isCity, inPort, inBoard, newGame, act, odds, resolve, forecast, range, reachable, harvestable, boardable, boardValue, targets,
    workersFor, idle, cityOptions, cargoUsed, cargoFree, score, intact, works, threats, interceptable, RESCUE_FAME, repairable, shieldLeft, gunLeft, tableOf, rivals, listText, publicCost, pubAt };
  root.Aether = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
