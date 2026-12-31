/* Aethercore – Spiellogik ohne DOM. Der gesamte Zustand ist JSON-fähig,
   damit die Windvorschau auf einer Kopie exakt gerechnet werden kann. */
(function (root) {
  'use strict';
  const R = 5;                    // Radius 5 = 91 Felder
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const DIR_NAMES = ['Ost', 'Nordost', 'Nordwest', 'West', 'Südwest', 'Südost'];
  const LEVELS = ['Unten', 'Mitte', 'Oben'];
  const MAX_ROUND = 12, HULL = 6;
  /* Finale: die letzten drei Runden. Es beginnt nach dem Bau des Denkmals, spätestens in Runde 10 */
  const FINALE_LATEST = 10, FINALE_ROUNDS = 3, MAX_LEVEL = 6;
  /* Im Finale zählt der Sieg über Ranghöhere doppelt, ab so viel Rückstand gibt es Kampfkraft +2 */
  const FINAL_FAME = 6, FINAL_LOSS = 4, OUTCAST_GAP = 8;
  /* Gegen Bestien verlorener Kampf: so viel Schaden, dazu Rückzug in den Hafen */
  const BEAST_DMG = 3, WYRM_DMG = 4;
  /* Luftkampf: ab so viel Ruf Unterschied gilt ein Kapitän als ranghöher */
  const RANK_GAP = 3, UPSET_FAME = 3, UPSET_LOSS = 2, OUTCAST_LOSS = 2;
  const HOLD_STEP = 2, MAX_HOLDS = 2, HOLD_FEE = 3;       // Frachtraum-Ausbau
  /* Letzte Fahrt (Nr. 15), EXPERIMENTELL: Die Forschungsboni (+1 und Neuwurf) zählen hier mit.
     Das hebt die 50 % auf bis zu 89 %; eventuell sollte die Fahrt ohne Boni bleiben. */
  const RIDE_FAME = 8, RIDE_NEED = 4, RIDE_DMG = 3, RIDE_GAP = 8;
  const REFRESH_FEE = { gold: 1, lore: 1 };               // Auslage der Taverne erneuern
  /* Nr. 25 und 26, Preise noch zu testen: Abholung je Lieferung, Bestechung je Person */
  const PICKUP_FEE = 3;
  const BRIBE_FEE = { gold: 2, fame: 1 };
  /* Rundenenden bis zum Angriff: Bestien jagen Schiffe, der Schlundwyrm jede Runde die Stadt */
  const FUSE = 3, WYRM_FUSE = 1;
  /* Ruf, den ein beschädigtes Gebäude im eigenen Viertel kostet, bis es repariert oder neu gebaut ist */
  const BROKEN_FAME = 2;
  /* Nr. 50: höchstens so viele Leute samt Anführer; wer ohne heiles Dach ist, zählt so viel */
  const MAX_CREW = 8, DULL_VALUE = 1;
  /* Nr. 47: ab so viel Punkten Rückstand darf man im Finale in einem Einsatz anfliegen und angreifen */
  const RAID_GAP = 30, RAID_ROUND = 7;

  /* Was von der Zahl der Spieler abhängt. islands/least/green: Inseln beim Start, Mindestzahl, davon grün.
     dear, dearest: Aufschlag auf öffentliche Gebäude und auf das Denkmal, denn mehr Leute füllen dasselbe Stadtlager.
     sides: welche Turmseite wem gehört (null: öffentliche Gebäude), pubs: wo die öffentlichen Gebäude stehen
     (der Regierungssitz sitzt im Turm), homes: die Viertel, ports: Startfelder. Richtungen wie in DIRS. */
  const TABLES = {
    2: { islands: 16, least: 14, green: 7, orders: 5, tavern: 5, beasts: 2, dear: 1, dearest: 1,
      sides: [0, 0, null, 1, 1, null], pubs: { handel: 0, taverne: 2, denkmal: 5 }, homes: [1, 4], ports: [[-2, 0], [2, 0]] },
    3: { islands: 20, least: 18, green: 10, orders: 5, tavern: 5, beasts: 3, dear: 1.5, dearest: 2,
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
      text: 'Baupläne: beginnt mit 1 Stufe auf einer Einflussleiste nach Wahl.' },
  };
  /* Jeden Champion gibt es weiblich und männlich; die Fähigkeit bleibt dieselbe */
  const LOOKS = {
    kaelen: { f: {}, m: { title: 'der Windreiter' } },
    gideon: { m: {}, f: { name: 'Vesper', title: 'die Eiserne Admiralin' } },
    rox: { m: {}, f: { title: 'die Maschinistin' } },
    brida: { f: {}, m: { name: 'Bram', title: 'der Baumeister' } },
  };
  const USUAL = { kaelen: 'f', gideon: 'm', rox: 'm', brida: 'f' };
  const DEFAULT_PICKS = ['wirtschaft'];
  const heroOf = (P) => ({ ...HEROES[P.hero], ...LOOKS[P.hero][P.look || USUAL[P.hero]] });
  const faceOf = (P) => `${P.hero}-${P.look || USUAL[P.hero]}`;

  /* Die Arten der Bestien. fuse: Runden bis zum Angriff; calm: greift nie an und verschwindet nach Ablauf */
  const BEASTS = {
    qualle: { name: 'Ätherqualle', fuse: 3, trait: 'klebt: das Schiff fliegt danach eine Runde 1 Schritt weniger' },
    rochen: { name: 'Sturmrochen', fuse: 2, trait: 'schnell: greift schon nach 2 Runden an' },
    harpyie: { name: 'Rostharpyie', fuse: 3, trait: 'Diebin: nimmt Fracht oder 1 Gold, ohne Schaden' },
    wal: { name: 'Schatzwal', fuse: 3, power: 6, hp: 2, calm: true, trait: 'greift nicht an und taucht nach 3 Runden ab' },
  };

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
    { name: 'Das Floß der Gestrandeten', text: 'Drei Seeleute auf ein paar Planken. Sie kennen jeden Werber in der Stadt.', art: 4,
      safe: ['Wasser dalassen', { gold: 1 }], risk: ['An Bord nehmen', { voucher: 'hire' }, { res: -1 }] },
    { name: 'Signalfeuer der Karawane', text: 'Weit draußen ankern die Händlerschiffe im Verbund.', art: 2,
      safe: ['Winken und weiter', { res: 1 }], risk: ['Längsseits gehen', { voucher: 'trade' }, { dmg: 1 }] },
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
    kampf: { icon: '🗡️', name: 'Raufbold', text: (n) => `Kampf +${n}` },
    ernte: { icon: '🧺', name: 'Sammler', text: (n) => `Ernte +${n}` },
    glueck: { icon: '🍀', name: 'Glückspilz', text: (n) => `Wagnisse beim Ernten gelingen ${n > 1 ? n + ' Augenzahlen' : 'eine Augenzahl'} früher` },
    entern: { icon: '🪝', name: 'Enterspezialist', text: (n) => `Entern: +${n} gegen Widerstand` },
    steuer: { icon: '🧭', name: 'Steuermann', text: (n) => `Flug ${n} ${n > 1 ? 'Schritte' : 'Schritt'} weiter` },
    zimmer: { icon: '🔧', name: 'Zimmermann', text: (n) => `repariert beim Ernten ${n} Schaden` },
    kanonier: { icon: '🎯', name: 'Kanonier', text: (n) => `Abfangen +${n}, dazu 1 Gold` },
  };
  const boost = (s) => s.plus ?? 1;
  const skillText = (s) => SKILLS[s.skill].text(boost(s));
  /* Arten: Grundwert + Verstärkung ergibt 3, 4 oder 5 */
  const TIERS = [{ name: 'normal', odds: 0.7, fee: 0 }, { name: 'stark', odds: 0.23, fee: 2 }, { name: 'Veteran', odds: 0.07, fee: 4 }];
  const sailorTotal = (s) => s.v + (s.skill ? boost(s) : 0);
  const SAILOR_NAMES = ['Brakka', 'Juno', 'Milo', 'Sefa', 'Orrin', 'Tilda', 'Kuno', 'Riva', 'Fenn', 'Alba', 'Dorn', 'Nika'];
  /* Fachleute wirken dauerhaft, brauchen keinen Zug und sind je einmal anstellbar */
  const STAFF = {
    schreiner: { icon: '🪚', name: 'Schreiner', gold: 4, text: 'Bauen im Viertel kostet 1 Holz weniger' },
    maurer: { icon: '🧱', name: 'Maurer', gold: 4, text: 'Bauen im Viertel kostet 1 Stein weniger' },
    gelehrte: { icon: '🔭', name: 'Wissenschaftler', gold: 5, text: '+1 Wissen in jeder geraden Runde' },
    politiker: { icon: '🎩', name: 'Politiker', gold: 4, needs: 'rat', text: 'Einfluss mit Gold kostet nur die Hälfte' },
  };
  /* Kampf und Abfangen zählen ohne Werkstätten, sonst lohnen sich Kanonen nicht */
  const baseValue = (w) => w.fight ?? w.ether;
  const guardValue = (w) => baseValue(w) + (w.skill === 'kanonier' ? boost(w) : 0);
  const fightValue = (w) => baseValue(w) + (w.skill === 'kampf' ? boost(w) : 0);
  /* Ab diesem Würfelwurf gelingt ein Wagnis: gute Ernter und Glückspilze brauchen weniger */
  const riskNeed = (value, skill, plus = 1) => Math.max(2, 4 - (value >= 4 ? 1 : 0) - (skill === 'glueck' ? plus : 0));
  const hull = (P) => HULL + HOLD_STEP * (P.holds || 0);

  const BUILDINGS = {
    haus: { name: 'Wohnhaus', wood: 2, stone: 1, lore: 0, text: '+2 Ruf. 1., 3. und 5. Haus: +1 Angestellter. 2., 4. und 6. Haus: +1 Matrosenplatz' },
    werk: { name: 'Werkstatt', wood: 1, stone: 2, lore: 0, text: 'Arbeiter +1 ab nächster Runde (nicht bei Kampf und Abfangen). Gratis-Reparatur im Hafen: 1 Schaden, Stadtreparatur: 1 Gebäude mehr. Je Werkstatt, höchstens 2' },
    labor: { name: 'Labor', wood: 1, stone: 2, lore: 1, text: '+1 Gold je Runde, +3 Ruf' },
  };
  const PUBLIC = {
    handel: { name: 'Handelshaus', wood: 3, stone: 3, fame: 2, gold: 2, text: 'Ermöglicht Handel, Kanonen und eine zweite Harpune' },
    taverne: { name: 'Taverne', wood: 4, stone: 2, fame: 2, gold: 2, text: 'Ermöglicht das Anheuern' },
    rat: { name: 'Regierungssitz', wood: 2, stone: 4, fame: 3, gold: 1, text: 'Im Turm, kein Einschlag erreicht ihn. Ermöglicht Einfluss für die Endwertung' },
    denkmal: { name: 'Kriegsdenkmal', wood: 5, stone: 5, fame: 5, gold: 0, text: 'Leitet das Spielende ein' },
  };
  /* Erst die Stadt, dann das Gedenken: ohne diese drei Gebäude kein Denkmal */
  const BEFORE_MONUMENT = ['handel', 'taverne', 'rat'];
  /* Preis eines öffentlichen Gebäudes aus dem Stadtlager */
  function publicCost(G, id) {
    const b = PUBLIC[id], f = id === 'denkmal' ? tableOf(G).dearest : tableOf(G).dear;
    return { wood: Math.round(b.wood * f), stone: Math.round(b.stone * f) };
  }
  /* Nr. 51: Der Regierungssitz ist nie das erste Gebäude */
  const COUNCIL_NEEDS = `${PUBLIC.handel.name} oder ${PUBLIC.taverne.name}`;
  const councilNeeds = (G) => (G.built.handel || G.built.taverne ? [] : [COUNCIL_NEEDS]);
  const publicNeeds = (G, id) => (id === 'denkmal' ? monumentNeeds(G) : id === 'rat' ? councilNeeds(G) : []);
  const monumentNeeds = (G) => BEFORE_MONUMENT.filter((id) => !G.built[id]).map((id) => PUBLIC[id].name);
  const TRACKS = { militaer: 'Militär', wirtschaft: 'Wirtschaft', forschung: 'Forschung' };
  /* Endwertung je Bereich: Die höhere Stufe bekommt CONTEST Punkte, bei Gleichstand beide die Hälfte */
  const CONTEST = 6;
  const FLAG_FAME = 3;                                      // je Fähnchen, das am Ende noch steht
  /* Was jede der sechs Stufen bringt */
  const LEVEL_TEXT = {
    militaer: ['Stadtgeschütz +1 (braucht Regierungssitz und heile Werkstatt)', 'Schicksalsmarken: aus −2 wird 0', 'Stadtgeschütz +1 (braucht Regierungssitz und heile Werkstatt)', 'Schicksalsmarken: aus einer −1 wird +2', '+3 Ruf', '+1 Matrose (höchstens 8 Leute), +3 Ruf'],
    wirtschaft: ['+1 Holz je Runde', '+1 Stein je Runde', '+1 Gold je Runde', 'sofort +3 Holz, Stein und Gold', '+3 Ruf', '+1 Angestellter (höchstens 8 Leute), +3 Ruf'],
    forschung: ['+1 Wissen je Runde', 'Auslage 1× je Runde kostenlos erneuern', '1× je Runde den Würfel neu werfen', '+1 auf den Würfel bei Wagnissen', '+3 Ruf', 'Anführer +1 Einsatz, +3 Ruf'],
  };
  function contest(mine, others) {
    if (!mine) return 0;                                    // Stufe 0 bringt nie Punkte
    const above = others.filter((x) => x > mine).length, same = others.filter((x) => x === mine).length;
    if (others.length < 2) return above ? 0 : same ? CONTEST / 2 : CONTEST;
    if (!above) return [CONTEST, 4, CONTEST / 2][same];      // allein vorn, zu zweit, alle drei gleich
    return above > 1 ? 0 : same ? 1 : CONTEST / 2;           // Letzter, geteilter zweiter Platz, Zweiter
  }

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
      damage: 0, cargo: { wood: 0, stone: 0 }, stock: { wood: 1, stone: 1 }, gold: 2, lore: 0, fame: 0,
      broken: { haus: 0, werk: 0, labor: 0 }, ruined: { haus: 0, werk: 0, labor: 0 }, tools: 0,
      used: { shield: 0, gun: 0 }, spent: { shield: 0, gun: 0 }, cannons: 0, holds: 0, harpoons: h === 'rox' ? 2 : 1, towed: [], plots: 1, houses: 0, works: 0, labs: 0,
      sailors: [{ name: 'Piet', v: 2 }, { name: 'Ysa', v: 3 }], clerks: [2], staff: [], finds: [], errands: [], tracks: { militaer: 0, wirtschaft: 0, forschung: 0 },
      workers: [], passed: false, worked: {}, vouchers: { hire: 0, trade: 0 }, peak: 0,
      deeds: { harvest: 0, high: 0, low: 0, boards: 0, kills: 0, intercepts: 0, orders: 0 },
    }));
    for (let n = 0; n < table.islands; n++) {
      const spots = ALL.filter((p) => free(G, p) && dist(p, CENTER) >= 3);
      G.islands.push(freshIsland(G, pick(G, spots), n % 3));
    }
    for (let n = 0; n < table.orders; n++) G.orders.push(newOrder(G));
    G.tavern = [];
    for (let n = 0; n < table.tavern; n++) G.tavern.push(newSailor(G));
    G.wind = drawWind(G);
    log(G, 'Die Splitterwelt erwacht. Runde 1 beginnt.');
    G.players.forEach((P, i) => {
      if (P.hero !== 'brida') return;
      for (const id of (opts.tracks?.[i] || DEFAULT_PICKS).slice(0, 1)) gainLevel(G, i, id);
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

  function newSailor(G) {
    const taken = (G.tavern || []).map((s) => s.name);
    let roll = rnd(G), tier = 0;
    while (tier < TIERS.length - 1 && roll >= TIERS[tier].odds) roll -= TIERS[tier++].odds;
    const plus = 1 + int(G, tier === 2 ? 3 : 2);
    return { name: pick(G, SAILOR_NAMES.filter((n) => !taken.includes(n))), v: 3 + tier - plus, plus, tier, skill: pick(G, Object.keys(SKILLS)) };
  }

  const newBeast = (G, kind) => {
    const k = BEASTS[kind];
    return { kind, name: k.name, power: k.power ?? 4 + int(G, 2), hp: k.hp ?? 1, fuse: k.fuse };
  };

  /* Beute für den nächsten Treffer: beim Wyrm und beim Schatzwal gibt jeder Treffer etwas */
  function reward(b) {
    const list = b.boss ? [{ fame: 3 }, { fame: 3 }, { fame: 4, lore: 2, gold: 1 }]
      : b.kind === 'wal' ? [{ gold: 2 }, { gold: 3, find: 1 }] : [{ fame: 3, lore: 1, gold: 1 }];
    return list[Math.max(0, list.length - b.hp)];
  }
  const rewardText = (w) => [w.fame && `+${w.fame} Ruf`, w.lore && `+${w.lore} Wissen`, w.gold && `+${w.gold} Gold`, w.find && '1 Inselfund'].filter(Boolean).join(', ');
  function pay(G, P, w) {
    P.fame += w.fame || 0; P.lore += w.lore || 0; P.gold += w.gold || 0;
    if (!w.find) return;
    const loose = Object.keys(FINDS).filter((id) => !holds(P, id));
    if (loose.length) { const id = pick(G, loose); P.finds.push(id); log(G, `${FINDS[id].icon} ${P.name} findet: ${FINDS[id].name}.`); }
    else P.gold += 2;
  }

  /* near: das Schiff, dessen Lärm die Bestie anlockt; sie taucht zwei bis drei Felder daneben auf */
  function spawnBeast(G, boss, near) {
    const spots = ALL.filter((p) => free(G, p) && (near
      ? dist(p, near) >= 2 && dist(p, near) <= 3 && G.players.every((s) => dist(s, p) > 1)
      : dist(p, CENTER) >= 4 && G.players.every((s) => dist(s, p) > 2)));
    if (!spots.length) return null;
    const p = pick(G, spots), at = { id: G.nextId++, q: p.q, r: p.r };
    const b = boss
      ? { ...at, level: 1, boss: true, name: 'Schlundwyrm', power: 10, hp: 3, fuse: WYRM_FUSE }
      : { ...at, level: near ? near.level : int(G, 3), boss: false, ...newBeast(G, pick(G, Object.keys(BEASTS))) };
    G.beasts.push(b);
    return b;
  }

  /* Ernten, Entern und Luftkämpfe machen Lärm: mit der Wahrscheinlichkeit p lockt das eine Bestie an */
  function lure(G, pi, p) {
    if (G.beasts.filter((b) => !b.boss).length >= tableOf(G).beasts || rnd(G) >= p) return;
    const b = spawnBeast(G, false, G.players[pi]);
    if (b) log(G, `🐙 Der Lärm lockt eine Bestie an: ${b.name}, Stärke ${b.power}. ${BEASTS[b.kind].calm ? `Sie verschwindet in ${b.fuse} Runden.` : `Sie greift in ${b.fuse} Runden an.`}`);
    return b;
  }

  /* Wen eine Bestie jagt: das nächste Schiff außerhalb des Hafens (bei Gleichstand, wer die Runde beginnt) */
  function prey(G, b) {
    const out = G.players.map((P, i) => i).filter((i) => !inPort(G.players[i]));
    const far = (i) => dist(G.players[i], b) * 2 + (i === G.start ? 0 : 1);
    return out.length ? out.reduce((a, i) => (far(i) < far(a) ? i : a)) : null;
  }

  /* Der Wyrm trifft jede Runde bei jedem ein Gebäude im eigenen Viertel. Steht dort keines mehr,
     nimmt er ein öffentliches. Sind alle Gebäude zerstört, haben alle verloren. */
  const homeStands = (P) => P.houses + P.works + P.labs > 0;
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

  /* Am Rundenende: Uhren laufen ab, wer bei null ist, schlägt zu */
  function beastsAct(G) {
    for (const b of [...G.beasts]) {
      if (b.fuse > 1) { b.fuse--; continue; }
      const kind = BEASTS[b.kind];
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
      const i = prey(G, b);
      if (i === null) continue;                            // alle im Hafen: sie lauert weiter
      const P = G.players[i];
      const spot = DIRS.map((_, d) => step(P, d)).filter((n) => free(G, n)).sort((x, y) => dist(x, b) - dist(y, b))[0];
      if (spot) { b.q = spot.q; b.r = spot.r; }
      b.level = P.level; b.fuse = kind?.fuse ?? FUSE;
      log(G, `🐙 ${b.name} fällt über das Schiff von ${P.name} her!`);
      if (b.kind === 'harpyie') { steal(G, P); continue; }
      if (b.kind === 'qualle') { P.stuck = true; log(G, `🪼 Das Schiff von ${P.name} klebt fest und fliegt in dieser Runde 1 Schritt weniger.`); }
      damage(G, i, 1);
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
  const KINDS = ['haus', 'labor', 'werk'];                  // in dieser Reihenfolge trifft es
  const COUNT = { haus: 'houses', labor: 'labs', werk: 'works' };
  const CIVIC = ['handel', 'taverne', 'rat', 'denkmal'];
  const EXPOSED = CIVIC.filter((id) => id !== 'rat');       // der Regierungssitz sitzt im Turm, Einschläge erreichen ihn nicht
  const intact = (P, kind) => P[COUNT[kind]] - P.broken[kind];
  const works = (G, id) => !!G.built[id] && !G.broken[id];
  const forceOf = (G, isl) => (G.round < 4 || isl.resist <= 2 ? 1 : isl.resist === 3 ? 2 : 3);

  /* Ätherschild (heiles Labor) und Stadtgeschütz (Militär 1 und 3, braucht Regierungssitz und heile Werkstatt):
     Ladungen, die sich mit jedem Wind erneuern. Nur was gegen den Wyrm verbraucht wurde (spent), bleibt leer,
     bis man es nachlädt. */
  const guns = (P) => (P.tracks.militaer >= 3 ? 2 : P.tracks.militaer >= 1 ? 1 : 0);
  const shieldCap = (P) => (intact(P, 'labor') > 0 ? 1 : 0);
  const gunCap = (G, P) => (works(G, 'rat') && intact(P, 'werk') > 0 ? guns(P) : 0);
  const spent = (P, id) => P.spent?.[id] || 0;
  const shieldLeft = (P) => Math.max(0, shieldCap(P) - P.used.shield - spent(P, 'shield'));
  const gunLeft = (G, P) => Math.max(0, gunCap(G, P) - P.used.gun - spent(P, 'gun'));
  /* Nr. 34: wie viele Ladungen bereit sind, und sonst warum nicht */
  function gunStatus(G, P) {
    if (!guns(P)) return '';
    const missing = [!works(G, 'rat') && 'Es fehlt der Regierungssitz.', !intact(P, 'werk') && 'Es fehlt eine heile Werkstatt im Viertel.'].filter(Boolean);
    if (missing.length) return `Stadtgeschütz: ${missing.join(' ')}`;
    const used = P.used.gun, empty = spent(P, 'gun');
    return [`Stadtgeschütz: ${gunLeft(G, P)} von ${guns(P)} Ladung bereit.`,
      used && `${used} verschossen, beim nächsten Wind wieder bereit.`,
      empty && `${empty} vom Schlundwyrm leergeschossen: für 1 Holz oder Stein neu laden.`].filter(Boolean).join(' ');
  }
  const RELOADS = { gun: 'Stadtgeschütz', shield: 'Ätherschild' };
  function reloadOptions(G, pi) {
    const P = G.players[pi], cap = { gun: gunCap(G, P), shield: shieldCap(P) };
    const missing = P.stock.wood + P.stock.stone > 0 ? [] : ['1 Holz oder Stein'];
    return Object.entries(RELOADS).filter(([id]) => cap[id] > 0 && spent(P, id) > 0).map(([id, name]) => ({
      id: 'reload:' + id, label: `${name} neu laden`, cost: '1 Holz oder Stein',
      detail: `1 Holz oder Stein · vom Schlundwyrm leergeschossen, kostet keinen Arbeiter`, missing, ok: !missing.length }));
  }
  function reload(G, pi, id, give) {
    const P = G.players[pi];
    if (!reloadOptions(G, pi).some((o) => o.id === id && o.ok)) return false;
    const kind = id.split(':')[1];
    takeGoods(P.stock, 1, give);
    P.spent[kind]--;
    log(G, `${kind === 'gun' ? '💥' : '🔮'} ${P.name} lädt neu: ${RELOADS[kind]}.`);
    return true;
  }

  /* Wie viel Wucht nach Geschütz und Schild übrig bleibt. Gegen den Wyrm (wyrm) bleibt die Ladung leer. */
  function defend(G, owner, force, wyrm) {
    const crew = owner === null ? inOrder(G).map((i) => G.players[i]) : [G.players[owner]];
    for (const P of crew) {
      const n = Math.min(force, gunLeft(G, P));
      if (!n) continue;
      if (wyrm) (P.spent ||= {}).gun = spent(P, 'gun') + n; else P.used.gun += n;
      force -= n;
      if (owner === null) G.flags[G.players.indexOf(P)]++;
      log(G, `💥 Stadtgeschütz (${P.name}) nimmt dem Einschlag ${n} Wucht.`);
    }
    if (owner !== null) {
      const n = Math.min(force, shieldLeft(G.players[owner]));
      if (n) {
        const P = G.players[owner];
        if (wyrm) (P.spent ||= {}).shield = spent(P, 'shield') + n; else P.used.shield += n;
        force -= n;
        log(G, `🔮 Ätherschild (${P.name}) fängt ${n} Wucht ab${wyrm ? ' und muss neu geladen werden' : ''}.`);
      }
    }
    return force;
  }

  /* Ein Einschlag beschädigt bis zu "force" Gebäude. Zerstört wird nur, wenn schon alles beschädigt war. */
  function strike(G, owner, force) {
    if (owner === null) {
      const whole = EXPOSED.filter((id) => works(G, id));
      if (whole.length) {
        for (const id of whole.slice(0, force)) { G.broken[id] = true; log(G, `🏚️ ${PUBLIC[id].name} ist beschädigt und fällt aus.`); }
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
      P.tools = Math.min(P.tools || 0, intact(P, 'werk'));    // der Werkstattbonus fällt sofort weg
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

  /* Wie viele Gebäude eine Reparatur jetzt schaffen würde */
  function repairable(G, pi, own) {
    const P = G.players[pi];
    const broken = own ? KINDS.reduce((s, k) => s + P.broken[k], 0) : CIVIC.filter((id) => G.broken[id]).length;
    return { broken, n: Math.min(broken, 1 + intact(P, 'werk'), P.stock.wood + P.stock.stone) };
  }

  /* Wo Holz oder Stein nach Wahl gezahlt (oder genommen) wird: [wenigstens, höchstens, gesamt] an Holz, null = keine Wahl */
  function payRange(G, pi, id) {
    const P = G.players[pi], [kind, arg] = id.split(':');
    const from = kind === 'steal' ? G.warehouse : P.stock;
    const n = kind === 'reload' ? 1 : kind === 'market' ? 2 : kind === 'steal' ? Math.min(2, from.wood + from.stone) : kind === 'repair' ? repairable(G, pi, arg === 'own').n : 0;
    const min = Math.max(0, n - from.stone), max = Math.min(n, from.wood);
    return max > min ? [min, max, n] : null;
  }
  /* n Material nehmen: give davon Holz, ohne gültige Angabe vom größeren Stapel */
  function takeGoods(from, n, give, to) {
    let wood = Number.isInteger(give) && give >= Math.max(0, n - from.stone) && give <= Math.min(n, from.wood) ? give : null;
    for (let k = 0; k < n; k++) {
      const res = wood === null ? (from.wood >= from.stone ? 'wood' : 'stone') : k < wood ? 'wood' : 'stone';
      from[res]--; if (to) to[res]++;
    }
  }

  /* Werte aus Grundwert (base) und Werkstattbonus (tools). Je beschädigtem oder zerstörtem Wohnhaus
     zählt ein Angestellter nur noch 1, gibt es keinen mehr, ein Matrose. */
  function rate(P) {
    const dull = P.broken.haus + (P.ruined?.haus || 0);
    const idle = new Set([...P.workers.filter((w) => w.kind === 'clerk'), ...P.workers.filter((w) => w.kind === 'sailor')].slice(0, dull));
    for (const w of P.workers) {
      if (!w.base) continue;                                // ältere Spielstände: gilt ab der nächsten Runde
      for (const [k, v] of Object.entries(w.base)) w[k] = idle.has(w) ? DULL_VALUE : v + (k === 'fight' ? 0 : P.tools);
    }
  }
  const worker = (kind, base, more) => ({ kind, ...more, base, ...base, used: false });
  const sailorWorker = (P, s) => ({ ...worker('sailor', { ether: s.v, fight: s.v }, { name: s.name, skill: s.skill, plus: s.plus }), used: !!s.tired });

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
    P.tools = intact(P, 'werk');
    P.workers = [worker('hero', { city: h.city, ether: h.ether, fight: h.ether })];
    P.sailors.forEach((s) => { delete s.tired; if (!s.waiting) P.workers.push(sailorWorker(P, s)); });
    P.clerks.forEach((v) => P.workers.push(worker('clerk', { city: v })));
    rate(P);
    P.passed = false;
    P.worked = {};                       // Tagwerk geht je Runde wieder
    delete P.stuck; delete P.rerolled; delete P.refreshed; delete P.picked;
  }

  /* Forschung 6: der Anführer hat je Wind zwei Einsätze, Äther oder Stadt */
  const secondWind = (P) => P.tracks.forschung >= MAX_LEVEL;

  /* Nr. 50: alle Leute samt Anführer, auch wer noch nicht eingestiegen oder erst nächste Runde da ist */
  const crewSize = (P) => 1 + P.sailors.length + P.clerks.length;
  const crewFull = (P) => crewSize(P) >= MAX_CREW;
  const turnedAway = (G, P, who) => log(G, `👥 ${P.name} hat schon ${MAX_CREW} Leute: Der neue ${who} zieht weiter.`);

  /* Eine Stufe Einfluss gewinnen, samt allem, was sie sofort bringt */
  function gainLevel(G, pi, id) {
    const P = G.players[pi];
    if (P.tracks[id] >= MAX_LEVEL) return;
    const n = ++P.tracks[id];
    if (n >= 5) P.fame += 3;
    if (id === 'wirtschaft' && n === 4) { P.stock.wood += 3; P.stock.stone += 3; P.gold += 3; }
    const full = crewFull(P);
    if (n === MAX_LEVEL && full && id !== 'forschung') turnedAway(G, P, id === 'wirtschaft' ? 'Angestellte' : 'Matrose');
    if (id === 'wirtschaft' && n === MAX_LEVEL && !full) {
      P.clerks.push(1);
      P.workers.push(worker('clerk', { city: 1 }));
      rate(P);
    }
    if (id === 'militaer' && n === MAX_LEVEL && !full) {
      const taken = P.sailors.map((s) => s.name);
      P.sailors.push({ name: pick(G, SAILOR_NAMES.filter((x) => !taken.includes(x))), v: 2, waiting: true });
      embark(G, P);
    }
    log(G, `📜 ${P.name} gewinnt Einfluss: ${TRACKS[id]} Stufe ${n} (${LEVEL_TEXT[id][n - 1]}).`);
  }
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
    const C = copy(G);
    C.round++;                                          // der Wind weht zu Beginn der nächsten Runde
    applyWind(C);
    C.round--;
    return C;
  }

  /* ---------- Aktionen im Äther ---------- */
  /* Flugreichweite in Schritten; Rox hat das schnellere Schiff */
  const range = (G, pi, wi) => { const P = G.players[pi]; return Math.max(1, P.workers[wi].ether + 1 + (P.hero === 'rox' ? 1 : 0) - (P.stuck ? 1 : 0) + (P.workers[wi].skill === 'steuer' ? boost(P.workers[wi]) : 0)); };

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

  /* Militär 2 und 4 verbessern den eigenen Beutel */
  function bagOf(level) {
    const bag = BAG.slice();
    if (level >= 2) bag[bag.indexOf(-2)] = 0;
    if (level >= 4) bag[bag.indexOf(-1)] = 2;
    return bag;
  }

  function fate(G, P) {
    const hero = P.hero, bag = bagOf(P.tracks.militaer);
    const drawn = [];
    for (let n = 0; n < (hero === 'gideon' ? 4 : 3); n++) drawn.push(bag.splice(int(G, bag.length), 1)[0]);
    if (hero === 'gideon') drawn.splice(drawn.indexOf(Math.min(...drawn)), 1);
    return { drawn, sum: drawn.reduce((a, b) => a + b, 0) };
  }

  /* Alle gleich wahrscheinlichen Züge aus dem Beutel, als Liste ihrer Summen */
  const sumCache = {};
  function fateSums(P) {
    const n = P.hero === 'gideon' ? 4 : 3, bag = bagOf(P.tracks.militaer), id = n + ':' + bag;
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
    return { chance: wins / (mine.length * theirs.length), base, foe, sum: sumText(value, P.cannons, level > O.level, 0, edge), foeSum: `2 Grundwert + ${O.cannons} Kanonen + ${O.level > level ? 1 : 0} Höhe`, name: O.name, stakes: stakes(G, pi, t.index), cannon: O.cannons > 0 && P.cannons < 3, dmg: Math.max(0, 1 - shieldLeft(P)) };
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
        const won = reward(b);
        b.hp--;
        if (b.boss) b.power--;                             // jeder Treffer schwächt den Wyrm
        log(G, `⚔️ ${P.name} trifft ${b.name}: ${atk} gegen ${b.power} (${text}, Marken ${marks}).`);
        pay(G, P, won);
        if (b.hp <= 0) {
          P.deeds.kills++;
          G.beasts.splice(G.beasts.indexOf(b), 1);
          log(G, `🏆 ${b.name} ist besiegt! ${rewardText(won)} für ${P.name}.`);
        } else log(G, `💰 ${P.name} holt für den Treffer: ${rewardText(won)}.`);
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
  function startHarvest(G, pi, island, value, skill, plus = 1) {
    const P = G.players[pi];
    const events = [pick(G, WILD)];
    if (P.hero === 'kaelen') events.push(pick(G, WILD.filter((e) => e !== events[0])));
    const loose = Object.keys(FINDS).filter((id) => !holds(P, id));
    const find = loose.length && rnd(G) < FIND_CHANCE ? pick(G, loose) : null;
    const bonus = dieBonus(P);
    G.pending = { player: pi, islandId: island.id, find, bonus, base: 2 + Math.floor(value / 2) + (skill === 'ernte' ? plus : 0), type: island.type, value,
      need: riskNeed(value, skill, plus) - bonus,
      events: events.map((e) => EVENTS.indexOf(e)) };
  }

  const barren = (G, id) => { const isl = G.islands.find((i) => i.id === id); if (isl) isl.barren = true; };

  /* Forschung 4: +1 auf den Würfel, als um 1 gesenkte Schwelle gerechnet */
  const dieBonus = (P) => (P.tracks.forschung >= 4 ? 1 : 0);
  const canReroll = (P) => P.tracks.forschung >= 3 && !P.rerolled;

  /* Letzte Fahrt: einmal je Partie, nur im Finale und nur mit deutlichem Rückstand */
  const canRide = (G, pi) => inFinale(G) && !G.players[pi].rode && Math.max(...rivals(G, pi).map((i) => G.players[i].fame)) - G.players[pi].fame >= RIDE_GAP;
  function finishRide(G, pi, roll, need) {
    const P = G.players[pi], won = roll >= need;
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
     Nach einem Fehlschlag mit Forschung 3: 'reroll' wirft neu, 'keep' nimmt den Wurf an. */
  function resolveEvent(G, eventNo, risk) {
    const pd = G.pending, P = G.players[pd.player];
    if (pd.ride) {
      if (risk !== 'reroll' && risk !== 'keep') return null;
      let roll = pd.roll;
      if (risk === 'reroll') { P.rerolled = true; roll = 1 + int(G, 6); log(G, `🎲 ${P.name} wirft neu: ${pd.roll} wird zu ${roll}.`); }
      return finishRide(G, pd.player, roll, pd.need);
    }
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
      if (risk === 'reroll') { P.rerolled = true; log(G, `🎲 ${P.name} wirft neu: ${pd.roll} wird zu ${roll}.`); }
      else if (risk === true && roll < pd.need && canReroll(P)) {
        pd.roll = roll; pd.choice = eventNo;            // erst fragen, dann abrechnen
        return `Würfel ${roll}: Fehlschlag.`;
      }
      fx = ev.risk[roll >= pd.need ? 1 : 2];
    } else fx = ev.safe[1];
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
    if (fx.voucher) { P.vouchers[fx.voucher]++; parts.push(`Gutschein: ${VOUCHERS[fx.voucher].name}`); }
    if (!parts.length) parts.push('nichts gewonnen, nichts verloren');
    const summary = (risk ? `Würfel ${roll}: ${roll >= pd.need ? 'Erfolg' : 'Fehlschlag'}. ` : '') + parts.join(', ');
    log(G, `🌿 ${P.name} – ${ev.name}: ${summary}`);
    // vor dem Schaden: beim Absturz wäre das Schiff schon fort
    const beast = ev.sequel ? null : lure(G, pd.player, risk && roll < pd.need ? 0.5 : 0.08);
    const crashed = !!fx.dmg && damage(G, pd.player, fx.dmg);
    if (fx.errand && inPort(P)) keepPromises(G, pd.player);   // schon im Hafen: gleich einlösen
    G.scene = { event: pd.events[eventNo], ending: !risk ? 'safe' : roll >= pd.need ? 'win' : 'lose', roll, summary, crashed, shielded,
      beast: beast ? { name: beast.name, power: beast.power, fuse: beast.fuse } : null };
    if (fx.next && !crashed) G.pending = { player: pd.player, base: 0, type: pd.type, need: pd.need, bonus: pd.bonus, find: null,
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

  /* Nr. 46: Stufe 1–2 einfach, 3–4 doppelt, 5–6 dreifach. Ohne Leiste gilt der einfache Preis. */
  const trackTimes = (P, id) => 1 + Math.floor(Math.min(P.tracks[id] || 0, MAX_LEVEL - 1) / 2);
  const trackGold = (P, id) => (P.staff.includes('politiker') ? 1 : 2) * trackTimes(P, id);
  const trackLore = (P, id) => trackTimes(P, id);

  const TRIO_TEXT = 'Rang 6, 3, 0; zwei vorn je 4; zwei hinter einem je 1; alle gleich je 3';
  /* Endwertung eines Bereichs, wenn die Stufen so stünden */
  const contestIn = (levels, i) => contest(levels[i], levels.filter((_, k) => k !== i));
  /* Wie sich die Endwertung durch eine weitere Stufe ändert: für mich (own) und je Gegner (others: [Platz, Punkte]) */
  function trackSwing(G, pi, id) {
    const now = G.players.map((P) => P.tracks[id]), then = now.map((n, i) => (i === pi ? n + 1 : n));
    const change = (i) => contestIn(then, i) - contestIn(now, i);
    const above = rivals(G, pi).filter((i) => then[i] > then[pi]), next = Math.min(...above.map((i) => then[i]));
    return { own: change(pi), others: rivals(G, pi).map((i) => [i, change(i)]),
      gap: above.length ? next - then[pi] : 0, ahead: above.filter((i) => then[i] === next) };
  }
  const swingText = (G, { own, others, gap, ahead }) => [own ? `+${own} ${own === 1 ? 'Punkt' : 'Punkte'} für dich` : '', ...others.filter(([, n]) => n).map(([i, n]) => `${n > 0 ? '+' : '−'}${Math.abs(n)} für ${heroOf(G.players[i]).name}`)]
    .filter(Boolean).join(', ') || (gap ? `Punkte unverändert, danach ${gap === 1 ? 'fehlt noch 1 Stufe' : `fehlen noch ${gap} Stufen`} zum Gleichstand mit ${listText(ahead.map((i) => heroOf(G.players[i]).name))}`
      : 'Punkte unverändert, du liegst hier schon vorn');

  const swingOf = (G, pi, id) => { const s = trackSwing(G, pi, id); return { swing: swingText(G, s), scores: !!s.own || s.others.some(([, n]) => n) }; };

  const hireFee = (value, P, s) => Math.max(2, 6 - value) + TIERS[s?.tier || 0].fee;
  /* Matrosenplätze, höchstens so viele, wie der Arbeiterdeckel neben den Angestellten zulässt */
  const sailorRoom = (P) => Math.min(MAX_CREW - 1 - P.clerks.length, 2 + Math.floor(intact(P, 'haus') / 2) + (P.tracks.militaer >= MAX_LEVEL ? 1 : 0));
  const hasRoom = (P) => P.sailors.length < sailorRoom(P);
  const sailorText = (s) => `${s.name} (Äther ${s.v}${s.skill ? ` +${boost(s)} ${SKILLS[s.skill].name}` : ''}${s.tier ? `, ${TIERS[s.tier].name}` : ''})`;

  /* Gutscheine aus Ereignissen: eine Aktion, als stünde das Gebäude, ohne Arbeiter; die Kosten bleiben */
  const VOUCHERS = {
    hire: { name: 'Anheuern', building: 'taverne', kinds: ['hire', 'staff'] },
    trade: { name: 'Handeln', building: 'handel', kinds: ['cannon', 'hold', 'harpoon', 'swap', 'market', 'steal'] },
  };
  const voucherValue = (P) => Math.max(...P.workers.filter((w) => w.city !== undefined).map((w) => w.city));
  function voucherOptions(G, pi) {
    const P = G.players[pi];
    return Object.entries(VOUCHERS).filter(([id]) => P.vouchers[id] > 0).flatMap(([voucher, v]) =>
      cityOptions(G, pi, voucherValue(P), undefined, voucher)
        .filter((o) => v.kinds.includes(o.id.split(':')[0])).map((o) => ({ ...o, voucher })));
  }

  /* Fehlt zum Bauen oder Liefern nur Material, das sich im Handelshaus ertauschen ließe? */
  function swappable(G, P, c) {
    const short = { wood: Math.max(0, c.wood - P.stock.wood), stone: Math.max(0, c.stone - P.stock.stone) };
    return works(G, 'handel') && ['wood', 'stone'].some((k) => {
      const other = k === 'wood' ? 'stone' : 'wood';
      return short[k] > 0 && !short[other] && P.stock[other] - c[other] >= 2 * short[k];
    });
  }

  /* Nr. 30: nicht bloß zu teuer, sondern gar nicht möglich (Gebäude fehlt oder ist beschädigt, ausgereizt, schon getan) */
  const isOff = (missing) => missing.some((m) => m.startsWith('nicht möglich') || m === COUNCIL_NEEDS || Object.values(PUBLIC).some((b) => m === b.name || m === `${b.name} (beschädigt)`));

  /* Liste aller Stadtaktionen samt Kosten und dem, was fehlt, für UI und KI */
  function cityOptions(G, pi, value, kind, voucher) {
    const P = G.players[pi], out = [];
    /* track: Einflussleiste, die mitsteigt. Ihre Wirkung auf die Endwertung (swing) zeigt die Oberfläche als eigene Zeile (Nr. 52) */
    const add = (id, label, cost, effect, missing, swap, track) => {
      const miss = missing.filter(Boolean);
      out.push({ id, label, cost, detail: `${cost} · ${effect}`, missing: miss, ok: !miss.length, off: isOff(miss), swap: !!(miss.length && swap),
        ...(track && P.tracks[track] < MAX_LEVEL ? swingOf(G, pi, track) : {}) });
    };
    const waived = voucher ? VOUCHERS[voucher].building : null;
    const house = (id) => (id === waived || works(G, id) ? '' : `${PUBLIC[id].name}${G.broken[id] ? ' (beschädigt)' : ''}`);
    for (const [id, b] of Object.entries(BUILDINGS)) {
      const c = buildCost(P, id, value);
      add('build:' + id, `${b.name} bauen`, `${c.wood} Holz, ${c.stone} Stein${c.lore ? `, ${c.lore} Wissen` : ''}`, `${b.text}${id === 'haus' && crewFull(P) ? ` · Du hast schon ${MAX_CREW} Leute: Es kommt niemand dazu` : ''}${holds(P, 'plan') ? ' · mit Baumeisterplan' : ''}`,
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
      const gain = r.track && P.tracks[r.track] < MAX_LEVEL ? ` · Einfluss ${TRACKS[r.track]} +1` : '';
      add('request:' + id, `${PUBLIC[id].name}: ${r.name}`, costText(r.cost), `offen für alle · ${r.fame} Ruf${gain}${r.cost.wood || r.cost.stone ? ' · nicht ins Stadtlager' : ''}`,
        lack({ ...P.stock, gold: P.gold, lore: P.lore }, r.cost),
        swappable(G, P, { wood: 0, stone: 0, ...r.cost }) && P.gold >= (r.cost.gold || 0) && P.lore >= (r.cost.lore || 0), r.track);
    }
    for (const [id, b] of Object.entries(PUBLIC)) {
      if (G.built[id]) continue;
      const c = publicCost(G, id);
      add('public:' + id, `${b.name} errichten`, `Stadtlager: ${c.wood} Holz, ${c.stone} Stein`,
        `${b.fame} Ruf je Bauherr und Fähnchen · ${b.text}`, [...publicNeeds(G, id), ...lack(G.warehouse, c, ' im Stadtlager')]);
    }
    const blackMarket = inFinale(G) && !works(G, 'handel');
    add('cannon', 'Kanone kaufen', '3 Gold', `Kampfkraft +1${blackMarket ? ' · vom Schwarzmarkt' : ''}`,
      [blackMarket ? '' : house('handel'), ...lack(P, { gold: 3 }), P.cannons < 3 ? '' : 'nicht möglich: höchstens 3 Kanonen']);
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
    const hire = (id, label, effect, s) => {
      const fee = hireFee(value, P, s);
      add(id, label, `${fee} Gold`, effect, [house('taverne'), ...lack(P, { gold: fee })]);
    };
    if (house('taverne')) {
      hire('hire', 'Matrosen anheuern', 'mit Fähigkeit, geht im Hafen sofort an Bord');
      add('staff', 'Fachleute anstellen', '4–5 Gold', 'Schreiner, Maurer, Wissenschaftler, Politiker', [house('taverne')]);
    } else {
      G.tavern.forEach((s, i) => {
        const what = `${SKILLS[s.skill].icon} ${skillText(s)}`;
        if (hasRoom(P)) return hire('hire:' + i, `Anheuern: ${sailorText(s)}`, what, s);
        const same = (x) => [x.v, x.skill, x.skill && boost(x)].join();
        P.sailors.forEach((old, j) => {
          if (same(old) === same(s)) return;                   // Gleiches gegen Gleiches bringt nichts
          hire(`hire:${i}:${j}`, `${sailorText(s)} ersetzt ${sailorText(old)}`, what, s);
        });
      });
      for (const [id, s] of Object.entries(STAFF))
        if (!P.staff.includes(id)) add('staff:' + id, `${s.name} anstellen`, `${s.gold} Gold`, s.text,
          [s.needs ? house(s.needs) : '', ...lack(P, { gold: s.gold })]);
    }
    for (const [id, name] of Object.entries(TRACKS)) {
      const lore = trackLore(P, id), gold = trackGold(P, id);
      const pays = [['lore', { lore }, `${lore} Wissen`], ['gold', { gold }, `${gold} Gold`],
        ...(holds(P, 'siegel') ? [['siegel', {}, 'dem Alten Siegel']] : [])];
      for (const [pay, price, label] of pays) {
        const missing = [pay === 'siegel' ? '' : house('rat'), ...lack(P, price), P.tracks[id] < MAX_LEVEL ? '' : 'nicht möglich: höchste Stufe erreicht'];
        const gain = P.tracks[id] < MAX_LEVEL ? ` · ${LEVEL_TEXT[id][P.tracks[id]]}` : '';
        add(`track:${id}:${pay}`, `Einfluss: ${name} mit ${label}`, label,
          `Stufe ${P.tracks[id]} → ${Math.min(MAX_LEVEL, P.tracks[id] + 1)}${gain}`,
          missing, false, id);
      }
    }
    return out;
  }

  function doCity(G, pi, id, value, give) {
    const P = G.players[pi];
    const [kind, arg, pay] = id.split(':');
    if (kind === 'work') {
      const n = Math.ceil(value / 2);
      if (arg === 'gold') { P.gold += n; P.worked.port = true; } else { P.stock[arg] += n; P.worked.rubble = true; }
      log(G, `🧹 ${P.name}, Tagwerk: ${arg === 'gold' ? 'am Hafen ausgeholfen' : 'Trümmer geräumt'}, +${n} ${NEED[arg]}${arg === 'gold' ? '' : ' ins eigene Lager'}.`);
    } else if (kind === 'repair') {
      const own = arg === 'own';
      let { n } = repairable(G, pi, own);
      takeGoods(P.stock, n, give);
      if (!own) G.flags[pi] += n;
      log(G, `🛠️ ${P.name}: ${n} ${own ? 'Gebäude im eigenen Viertel' : 'öffentliche Gebäude'} repariert.`);
      if (own) {
        for (const k of ['werk', 'labor', 'haus']) {
          const m = Math.min(n, P.broken[k]);
          P.broken[k] -= m; n -= m; P.fame += m * BROKEN_FAME;
          if (k === 'werk') P.tools = (P.tools || 0) + m;       // der Bonus ist sofort wieder da
        }
        rate(P);
      }
      else for (const id of CIVIC) if (n > 0 && G.broken[id]) { delete G.broken[id]; n--; }
    } else if (kind === 'build') {
      const c = buildCost(P, arg, value);
      P.stock.wood -= c.wood; P.stock.stone -= c.stone; P.lore -= c.lore; P.plots--;
      if (holds(P, 'plan')) spend(P, 'plan');
      if (arg === 'haus') {
        P.houses++; P.fame += 2;
        // jedes ungerade Haus bringt einen Angestellten; ein neu gebautes nach Zerstörung nicht noch einmal
        if (P.houses > P.peak) {
          P.peak = P.houses;
          if (P.houses % 2) { if (crewFull(P)) turnedAway(G, P, 'Angestellte'); else P.clerks.push(1); }
        }
      }
      if (arg === 'werk') P.works++;
      if (arg === 'labor') { P.labs++; P.fame += 3; }
      log(G, `🔨 ${P.name} baut: ${BUILDINGS[arg].name}.`);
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
      if (arg === 'denkmal' && !G.finale) {
        G.finale = G.round + 1;
        log(G, `⏳ Das Finale steht bevor: Nach dieser Runde folgen noch genau ${FINALE_ROUNDS} Runden.`);
      }
    } else if (kind === 'request') {
      const r = requestOf(G, arg);
      for (const [k, v] of Object.entries(r.cost)) { if (k === 'wood' || k === 'stone') P.stock[k] -= v; else P[k] -= v; }
      P.fame += r.fame;
      delete G.requests[arg];
      log(G, `📌 ${P.name} erfüllt für ${PUBLIC[arg].name}: ${r.name} (+${r.fame} Ruf).`);
      if (r.track) gainLevel(G, pi, r.track);
    } else if (kind === 'cannon') { P.gold -= 3; P.cannons++; log(G, `💣 ${P.name} rüstet eine Kanone nach.`); }
    else if (kind === 'hold') { P.gold -= HOLD_FEE; P.holds++; log(G, `📦 ${P.name} baut den Frachtraum auf ${hull(P)} Plätze aus.`); }
    else if (kind === 'harpoon') { P.gold -= 4; P.harpoons++; log(G, `🪝 ${P.name} kauft eine zweite Harpune.`); }
    else if (kind === 'market') { takeGoods(P.stock, 2, give); P.gold += 2; log(G, `🪙 ${P.name} handelt auf dem Schwarzmarkt.`); }
    else if (kind === 'steal') { P.gold--; takeGoods(G.warehouse, 2, give, P.stock); P.fame--; log(G, `🗝️ ${P.name} bedient sich am Stadtlager.`); }
    else if (kind === 'hire') {
      const s = G.tavern[+arg];
      P.gold -= hireFee(value, P, s);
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
      rate(P);
    }
    else if (kind === 'staff') { P.gold -= STAFF[arg].gold; P.staff.push(arg); log(G, `🤝 ${P.name} stellt an: ${STAFF[arg].name}.`); }
    else if (kind === 'swap') {
      const to = arg === 'wood' ? 'stone' : 'wood';
      P.stock[arg] -= 2; P.stock[to]++;
      log(G, `⚖️ ${P.name} tauscht 2 ${NEED[arg]} gegen 1 ${NEED[to]}.`);
    }
    else if (kind === 'track') {
      if (pay === 'siegel') spend(P, 'siegel'); else if (pay === 'lore') P.lore -= trackLore(P, arg); else P.gold -= trackGold(P, arg);
      gainLevel(G, pi, arg);
    }
  }

  /* ---------- Zugfolge ---------- */
  function score(G, pi) {
    const P = G.players[pi], others = rivals(G, pi).map((i) => G.players[i]);
    const parts = { Ruf: P.fame, Wohnhäuser: 2 * intact(P, 'haus') };
    const how = { Ruf: 'gesammelter Ruf', Wohnhäuser: `${intact(P, 'haus')} heile Wohnhäuser × 2` };
    for (const [id, name] of Object.entries(TRACKS)) {
      parts[name] = contest(P.tracks[id], others.map((R) => R.tracks[id]));
      how[name] = `Stufe ${P.tracks[id]} gegen ${listText(others.map((R) => R.tracks[id]))}`;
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
      const { wirtschaft, forschung } = P.tracks;
      P.gold += intact(P, 'labor') + (wirtschaft >= 3 ? 1 : 0);
      if (wirtschaft >= 1) P.stock.wood++;
      if (wirtschaft >= 2) P.stock.stone++;
      if (forschung >= 1) P.lore++;
      if (G.round % 2 === 0 && P.staff.includes('gelehrte')) P.lore++;
      arrive(G, i); refreshWorkers(P);
    });
    G.orders.shift(); G.orders.push(newOrder(G));           // der älteste Auftrag wird abgehängt
    G.tavern.shift(); G.tavern.push(newSailor(G));          // in der Taverne wechselt jede Runde ein Gesicht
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
    if (G.round % 3 === 0 && G.beasts.filter((b) => !b.boss).length < tableOf(G).beasts) spawnBeast(G, false);
    if (G.round === 7) { spawnBeast(G, true); log(G, '🐉 Aus dem Abgrund steigt der Schlundwyrm! Drei Treffer bezwingen ihn, jeder schwächt ihn, sonst trifft er jede Runde bei jedem ein Gebäude.'); }
    log(G, `— Runde ${G.round} —`);
    if (G.round === G.finale) log(G, `🔔 Das Finale beginnt: noch ${FINALE_ROUNDS} Runden. Der Hafen schützt nicht mehr, Siege über Ranghöhere zählen doppelt, Kanonen gibt es auch ohne Handelshaus.`);
    if (!hasMove(G, G.current)) nextTurn(G);
  }

  /* Wofür ein Arbeiter in dieser Runde eingesetzt wurde, für die Anzeige */
  const DID = { fly: 'geflogen', harvest: 'geerntet', board: 'geentert', fight: 'gekämpft', intercept: 'abgefangen', ride: 'Letzte Fahrt', city: 'Stadt' };

  /* Eine Aktion ausführen. a = {type, worker, ...} */
  /* Auslage der Taverne erneuern, ohne Arbeiter. Forschung 2: einmal je Runde kostenlos */
  function refreshOptions(G, pi) {
    const P = G.players[pi];
    if (!works(G, 'taverne')) return [];
    return [...(P.tracks.forschung >= 2 && !P.refreshed ? ['free'] : []), ...Object.keys(REFRESH_FEE).filter((k) => P[k] >= REFRESH_FEE[k])];
  }
  function refresh(G, pi, how) {
    const P = G.players[pi];
    if (!refreshOptions(G, pi).includes(how)) return false;
    if (how === 'free') P.refreshed = true; else P[how] -= REFRESH_FEE[how];
    const old = G.tavern.map((s) => s.name);
    G.tavern = old.map((name) => ({ name }));                // die alten Gesichter nicht gleich wieder ziehen
    for (let n = 0; n < old.length; n++) G.tavern[n] = newSailor(G);
    log(G, `🔁 ${P.name} lässt in der Taverne neue Leute antreten${how === 'free' ? '' : ` (${REFRESH_FEE[how]} ${NEED[how]})`}.`);
    return true;
  }

  /* Nr. 25: Das Flugschiff holt Fracht und Schlepp ab, ohne Arbeiter, einmal je Runde.
     Ohne Handelshaus braucht es den Gutschein „Handeln“, der damit verbraucht ist. */
  function pickupOption(G, pi) {
    const P = G.players[pi], voucher = !works(G, 'handel') && P.vouchers.trade > 0;
    const missing = [works(G, 'handel') || voucher ? '' : `${PUBLIC.handel.name}${G.broken.handel ? ' (beschädigt)' : ''}`,
      P.picked ? 'nicht möglich: diese Runde schon abgeholt' : '',
      inPort(P) ? 'nicht möglich: im Hafen wird ohnehin entladen' : '',
      !inPort(P) && !cargoUsed(P) && !P.towed.length ? 'nicht möglich: nichts an Bord und nichts im Schlepp' : '',
      ...lack(P, { gold: PICKUP_FEE })].filter(Boolean);
    return { id: 'pickup', label: 'Fracht abholen lassen', cost: `${PICKUP_FEE} Gold`,
      detail: `${PICKUP_FEE} Gold · das Flugschiff bringt Fracht und Bruchstücke heim, kostet keinen Arbeiter${voucher ? ' · 🎟️ mit Gutschein' : ''}`,
      missing, ok: !missing.length, off: isOff(missing), voucher };
  }
  /* what = { wood, stone, towed }: wie viel abgeholt wird */
  function pickup(G, pi, what) {
    const P = G.players[pi], o = pickupOption(G, pi);
    const have = { wood: P.cargo.wood, stone: P.cargo.stone, towed: P.towed.length };
    const n = Object.fromEntries(Object.keys(have).map((k) => [k, what?.[k] || 0]));
    if (!o.ok || Object.keys(have).some((k) => !Number.isInteger(n[k]) || n[k] < 0 || n[k] > have[k]) || !(n.wood + n.stone + n.towed)) return false;
    if (o.voucher) P.vouchers.trade--;
    P.gold -= PICKUP_FEE; P.picked = true;
    for (const k of ['wood', 'stone']) { P.cargo[k] -= n[k]; P.stock[k] += n[k]; }
    P.towed.splice(0, n.towed); P.plots += n.towed;
    log(G, `✈️ ${P.name} lässt abholen: ${[n.wood && `${n.wood} Holz`, n.stone && `${n.stone} Stein`, n.towed && `${n.towed} Bruchstück(e)`].filter(Boolean).join(', ')} (${PICKUP_FEE} Gold).`);
    return true;
  }

  /* Nr. 26: Wer erst im Hafen (Matrose) oder nächste Runde (Angestellter aus neuem Wohnhaus) käme.
     Ersatz für einen schon eingesetzten Matrosen zählt nicht, sonst gäbe es beliebig viele Einsätze. */
  function pending(P) {
    const clerks = P.clerks.slice(P.workers.filter((w) => w.kind === 'clerk').length);
    return [...P.sailors.filter((s) => s.waiting && !s.tired).map((s) => ({ id: 'bribe:sailor:' + s.name, sailor: s, name: `${s.name} (Matrose)` })),
      ...clerks.slice(0, 1).map((v) => ({ id: 'bribe:clerk', clerk: v, name: `Neuer Angestellter${clerks.length > 1 ? ` (${clerks.length} warten)` : ''}` }))];
  }
  function bribeOptions(G, pi) {
    const P = G.players[pi], house = works(G, 'taverne') ? '' : `${PUBLIC.taverne.name}${G.broken.taverne ? ' (beschädigt)' : ''}`;
    const missing = [house, ...lack(P, BRIBE_FEE)].filter(Boolean);
    const cost = `${BRIBE_FEE.gold} Gold, ${BRIBE_FEE.fame} Ruf`;
    return pending(P).map(({ id, name }) => ({ id, label: `Sofort holen: ${name}`, cost,
      detail: `${cost} · Bestechung in der Taverne, ist sofort da, kostet keinen Arbeiter`, missing, ok: !missing.length, off: isOff(missing) }));
  }
  function bribe(G, pi, id) {
    const P = G.players[pi];
    if (!bribeOptions(G, pi).some((o) => o.id === id && o.ok)) return false;
    const x = pending(P).find((y) => y.id === id);
    P.gold -= BRIBE_FEE.gold; P.fame -= BRIBE_FEE.fame;
    if (x.sailor) { delete x.sailor.waiting; P.workers.push(sailorWorker(P, x.sailor)); }
    else P.workers.push(worker('clerk', { city: x.clerk }));
    rate(P);
    log(G, `🤝 ${P.name} besticht in der Taverne: ${x.sailor ? x.sailor.name : 'ein Angestellter'} ist sofort da.`);
    return true;
  }
  /* Aktionen ohne Arbeiter, die neben den Stadtaktionen stehen */
  const extraOptions = (G, pi) => [pickupOption(G, pi), ...bribeOptions(G, pi), ...reloadOptions(G, pi)];

  /* Für den Export: jeder Einsatz als Zeile, auch Flüge, die nicht im Logbuch stehen */
  function record(G, P, w, a) {
    const who = { hero: 'Anführer', sailor: `Matrose ${w.name}`, clerk: 'Angestellter' }[w.kind];
    const where = a.q === undefined ? '' : ` auf Feld ${a.q},${a.r}${a.level === undefined ? '' : `, Ebene ${LEVELS[a.level]}`}`;
    note(G, `· R${G.round} ${P.name}, ${who}: ${a.type === 'city' ? a.id : DID[a.type] + where}`);
  }

  function act(G, a) {
    if (G.over || G.pending) return false;
    const pi = G.current, P = G.players[pi];
    if (a.type === 'refresh') return refresh(G, pi, a.pay);
    if (a.type === 'pickup') return pickup(G, pi, a);
    if (a.type === 'bribe') return bribe(G, pi, a.id);
    if (a.type === 'reload') return reload(G, pi, a.id, a.give);
    if (a.type === 'voucher') {
      const o = voucherOptions(G, pi).find((x) => x.id === a.id);
      if (!o || !o.ok) return false;
      P.vouchers[o.voucher]--;
      log(G, `🎟️ ${P.name} löst einen Gutschein ein: ${VOUCHERS[o.voucher].name}.`);
      doCity(G, pi, a.id, voucherValue(P), a.give);
      return true;
    }
    if (a.type === 'pass') { P.passed = true; log(G, `${P.name} passt.`); nextTurn(G); return true; }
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
      const mended = w.skill === 'zimmer' ? Math.min(P.damage, boost(w)) : 0;
      if (mended) { P.damage -= mended; log(G, `🔧 ${w.name} flickt das Schiff von ${P.name}: ${mended} Schaden weniger.`); }
      startHarvest(G, pi, isl, value, w.skill, boost(w));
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
      P.deeds.intercepts = (P.deeds.intercepts || 0) + 1;
      const bounty = w.skill === 'kanonier' ? 1 : 0;
      P.gold += bounty;
      const summary = `+${RESCUE_FAME} Ruf, +1 Fähnchen${bounty ? ', +1 Gold' : ''}`;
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
      fight(G, pi, t, fightValue(w));
    } else if (a.type === 'ride') {
      if (!canRide(G, pi)) return false;
      P.rode = true;
      use(w, DID.ride);
      record(G, P, w, a);
      G.done.ether = true;
      const need = RIDE_NEED - dieBonus(P), roll = 1 + int(G, 6);
      if (roll < need && canReroll(P)) { G.pending = { player: pi, ride: true, roll, need }; return true; }
      finishRide(G, pi, roll, need);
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

  const api = { MAX_CREW, DULL_VALUE, RAID_GAP, crewSize, crewFull, publicNeeds, raids, foes, trackLore, BROKEN_FAME, reloadOptions, PICKUP_FEE, BRIBE_FEE, pickupOption, bribeOptions, extraOptions, isHuman, payRange, guardValue, FLAG_FAME, monumentNeeds, baseValue, riskNeed, hull, stakes, outsider, RANK_GAP, MAX_HOLDS, SKILLS, skillText, boost, TIERS, sailorTotal, STAFF, ERRANDS, FINDS, REQUESTS, SPIKE, fightValue, hasRoom, sailorRoom, hireFee, trackGold, buildCost, prey, canRide, dieBonus, RIDE_FAME, RIDE_NEED, RIDE_DMG, R, HULL, MAX_ROUND, MAX_LEVEL, LEVEL_TEXT, BEASTS, VOUCHERS, voucherOptions, refreshOptions, reward, rewardText, guns, gainLevel, inFinale, lastRound, startSpots, place, spillRange, jettison, log, note, copy, DIRS, DIR_NAMES, LEVELS, HEROES, heroOf, faceOf, EVENTS, BUILDINGS, PUBLIC, TRACKS, ALL,
    dist, isCity, inPort, inBoard, newGame, act, odds, resolve, forecast, range, reachable, harvestable, boardable, boardValue, targets,
    workersFor, idle, cityOptions, cargoUsed, cargoFree, score, trackSwing, swingText, CONTEST, intact, works, threats, interceptable, RESCUE_FAME, repairable, shieldLeft, gunLeft, gunStatus, secondWind, again, tableOf, rivals, listText, contestIn, publicCost, pubAt, TRIO_TEXT };
  root.Aether = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
