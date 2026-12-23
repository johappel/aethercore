/* Charakterkarte: kleine Karte in der Seitenleiste und große Ansicht mit allen Plätzen.
   Jeder Platz sagt, was er ist und wie man ihn füllt. */
(function (root) {
  'use strict';
  const A = root.Aether;

  /* Gezeichnete Porträts: Haut, Haar, Mantel und ein Merkmal je Figur */
  const FACE = {
    kaelen: { skin: '#e8b58c', hair: '#a4432c', coat: '#2f7d5c',
      back: '<path d="M20 34C8 44 14 66 4 74c14 2 24-6 28-20z" fill="#a4432c"/>',
      front: '<path d="M24 36c0-14 8-20 17-20 10 0 16 8 15 19-6-2-10-7-12-11-4 7-11 11-20 12z" fill="#a4432c"/><g stroke="#3a2a1c" stroke-width="2" fill="#7ff3ff"><path d="M25 26h30"/><circle cx="33" cy="25" r="5"/><circle cx="47" cy="25" r="5"/></g>' },
    gideon: { skin: '#d9a27c', hair: '#c9c6d4', coat: '#8f2f34',
      back: '',
      front: '<path d="M28 44c2 16 8 21 12 21s11-5 12-21c-6 4-8 2-12 2s-6 2-12-2z" fill="#c9c6d4"/><path d="M17 27c6-14 40-14 46 0l-4 4H21z" fill="#2a2233"/><path d="M22 29h36" stroke="#e9b95b" stroke-width="3"/><circle cx="40" cy="20" r="3.5" fill="#e9b95b"/><path d="M45 34l9 8" stroke="#8a4a3a" stroke-width="1.6"/>' },
    rox: { skin: '#c98d68', hair: '#2b2350', coat: '#2b5d94',
      back: '<circle cx="58" cy="22" r="8" fill="#2b2350"/>',
      front: '<path d="M24 37c-2-16 7-22 16-22s18 6 16 22c-3-9-6-12-9-13-6 6-15 9-23 13z" fill="#2b2350"/><circle cx="48" cy="37" r="7" fill="#9fd8ff55" stroke="#e9b95b" stroke-width="2.5"/><path d="M55 36h5M24 34l17 1" stroke="#e9b95b" stroke-width="2"/><path d="M31 47l5-2" stroke="#3a2a1c" stroke-width="2.5"/>' },
  };
  function portrait(hero) {
    const f = FACE[hero], c = A.HEROES[hero].color;
    return `<svg class="face" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="#241c48"/>${f.back}
      <path d="M12 76c2-18 14-24 28-24s26 6 28 24z" fill="${f.coat}"/><path d="M33 53l7 11 7-11z" fill="#efe6d2"/>
      <rect x="35" y="45" width="10" height="10" fill="${f.skin}"/><ellipse cx="40" cy="36" rx="15" ry="17" fill="${f.skin}"/>
      <g fill="#2c2430"><circle cx="34" cy="37" r="2"/><circle cx="47" cy="37" r="2"/></g><path d="M36 47q4 3 8 0" stroke="#7a3f34" stroke-width="1.6" fill="none"/>
      ${f.front}<circle cx="40" cy="40" r="38" fill="none" stroke="${c}" stroke-width="3"/></svg>`;
  }

  /* Dieselben Bauten wie auf dem Plan: Wohnhaus, Werkstatt, Labor, freier Platz auf einer Plattform */
  const ART = {
    haus: '<path d="M15 20h22v17H15z" fill="#f0e0c0"/><path d="M11 22 26 8l15 14z" fill="#b8432f"/><path d="M32 9h4v8h-4z" fill="#7d5446"/><path d="M23 28h6v9h-6z" fill="#4a3020"/><path d="M17 25h4v5h-4zM31 25h4v5h-4z" fill="#ffd98a"/>',
    werk: '<path d="M14 23h28v14H14z" fill="#a4532f"/><path d="M13 20h30v4H13z" fill="#3a3230"/><path d="M16 5h6v16h-6z" fill="#a4532f"/><path d="M15 8h8v2h-8z" fill="#3a3230"/><circle cx="24" cy="3" r="2.5" fill="#cfc8d8"/><circle cx="33" cy="30" r="6" fill="none" stroke="#e9b95b" stroke-width="3"/><circle cx="33" cy="30" r="9" fill="none" stroke="#e9b95b" stroke-width="2.5" stroke-dasharray="3 4"/>',
    labor: '<path d="M17 24h20v13H17z" fill="#e9e4f5"/><path d="M17 24a10 11 0 0 1 20 0z" fill="#4fe3d0"/><path d="M27 13V5" stroke="#8a86a0" stroke-width="1.5"/><circle cx="27" cy="4" r="2.5" fill="#ffd98a"/><path d="M15 23h24v2H15z" fill="#c99a4e"/><path d="M21 28h3v5h-3zM30 28h3v5h-3z" fill="#e0a840"/>',
    frei: '<path d="M25 9h2v26h-2z" fill="#c9a37a"/><path d="M27 10h14l-4 5 4 5H27z" fill="currentColor"/>',
    neu: '<path d="M24 17h5v7h7v5h-7v7h-5v-7h-7v-5h7z" fill="#a49cc8"/>',
  };
  const plate = (kind) => `<svg viewBox="0 0 52 54" aria-hidden="true">${kind === 'neu' ? '' : '<path d="M4 38l8 13h28l8-13z" fill="#6b4f3a"/>'}<path class="rim" d="M2 38l10-7h28l10 7-10 7H12z"/>${ART[kind]}</svg>`;
  const balloon = `<svg class="balloon" viewBox="0 0 320 92" aria-hidden="true"><path d="M50 66 40 92M110 76l-6 16M210 76l6 16M270 66l10 26" stroke="#b59a6c" stroke-width="2"/><ellipse cx="160" cy="40" rx="140" ry="38" fill="var(--cloth)"/><path d="M76 10c-12 20-12 40 0 60M160 2v76M244 10c12 20 12 40 0 60" stroke="#c99a4e" stroke-width="4" fill="none"/><path d="M22 40h276" stroke="#c99a4e" stroke-width="2"/><circle cx="160" cy="40" r="13" fill="#2fe08a" stroke="#c99a4e" stroke-width="4"/></svg>`;

  const stat = (icon, value, label, key) => `<div class="stat" data-stat="${key}" title="${label}"><span>${icon}</span><b>${value}</b><small>${label}</small></div>`;
  const stats = (P) => `<div class="stats">${stat('⭐', P.fame, 'Ruf', 'fame')}${stat('🪙', P.gold, 'Gold', 'gold')}${stat('📘', P.lore, 'Wissen', 'lore')}</div>`;

  /* Frachtraum: beschädigte Plätze fallen von hinten weg */
  function hold(P) {
    const list = [...Array(P.cargo.wood).fill('🌲'), ...Array(P.cargo.stone).fill('⛰️')];
    return Array.from({ length: A.HULL }, (_, k) => (k >= A.HULL - P.damage ? '💥' : list[k] || ''));
  }

  /* seen: angezeigte Wertung, solange noch gezählt wird */
  function small(G, i, turn, seen) {
    const P = G.players[i], h = A.HEROES[P.hero];
    const cargo = seen ? { wood: seen.cargoWood, stone: seen.cargoStone } : P.cargo;
    const stock = seen ? { wood: seen.stockWood, stone: seen.stockStone } : P.stock;
    const left = P.workers.filter((w) => !w.used).length;
    return `<div class="card hero ${turn ? (i ? 'acting' : 'mine') : 'idle'}" data-card="${i}" role="button" tabindex="0" style="--who:${h.color}" title="Anklicken: große Ansicht">
      <div class="head">${portrait(P.hero)}<div><h3>${i === 0 ? 'Du · ' : ''}${h.name}</h3><div class="dim">${h.title}</div>${turn ? `<div class="turn">${i ? '⏳' : '▶'} am Zug</div>` : ''}</div></div>
      ${stats(seen || P)}
      <div class="line"><span>Schiff</span><span class="mini">${hold({ cargo, damage: P.damage }).map((x) => `<i class="${x ? 'full' : ''}">${x}</i>`).join('')}</span></div>
      <div class="line"><span>Lager</span><span>🌲 ${stock.wood} · ⛰️ ${stock.stone}</span></div>
      <div class="line"><span>Viertel</span><span class="plates">${[...Array(P.houses).fill('haus'), ...Array(P.works).fill('werk'), ...Array(P.labs).fill('labor'), ...Array(P.plots).fill('frei')].map(plate).join('')}${Object.values(P.broken).some(Boolean) ? ` <span title="beschädigte Gebäude">⚠️ ${Object.values(P.broken).reduce((a, b) => a + b, 0)} beschädigt</span>` : ''}${A.shieldLeft(P) ? ` <span title="Ätherschild">🔮 ${A.shieldLeft(P)}</span>` : ''}${A.gunLeft(G, P) ? ` <span title="Stadtgeschütz">💥 ${A.gunLeft(G, P)}</span>` : ''}</span></div>
      <div class="dim">${A.inPort(P) ? 'im Hafen' : 'im Äther'} · Ebene ${A.LEVELS[P.level]} · Arbeiter frei ${left} 🔍</div>
    </div>`;
  }

  /* ---------- Große Ansicht ---------- */
  function sheet(G, i) {
    const P = G.players[i], h = A.HEROES[P.hero], own = i === 0;
    const info = [];
    /* state: full = gefüllt, open = jetzt ausbaubar, locked = Voraussetzung fehlt */
    const slot = (state, icon, label, title, text, needs = []) => {
      const id = info.push({ title, text, needs }) - 1;
      return `<button class="slot ${state}" data-info="${id}" title="${title}"><span>${icon}</span><small>${label}</small></button>`;
    };
    const has = (ok, text) => ({ ok: !!ok, text });
    const group = (title, slots, note) => `<h4>${title}${note ? ` <span class="dim">${note}</span>` : ''}</h4><div class="slots">${slots.join('')}</div>`;

    /* Schiff */
    const cargo = hold(P).map((x) => {
      if (x === '💥') return slot('broken', '💥', 'Schaden', 'Beschädigter Laderaum',
        `Jeder Schaden kostet einen Frachtplatz. Ab ${A.HULL - 1} Schaden stürzt das Schiff ab.`, [has(A.inPort(P), 'In den Hafen fliegen: 1 Material je Schaden, je Werkstatt einer frei')]);
      if (x) return slot('full', x, x === '🌲' ? 'Holz' : 'Stein', x === '🌲' ? 'Holz an Bord' : 'Stein an Bord',
        'Zählt erst, wenn es entladen ist. Im Hafen wandert die Fracht ins Lager.', [has(A.inPort(P), 'Zum Entladen in den Hafen fliegen')]);
      return slot('open', '+', 'frei', 'Freier Frachtplatz', 'Hier passt ein Holz oder Stein hinein.',
        [has(false, 'Neben eine bewachsene Insel auf gleicher Ebene fliegen'), has(false, 'Mit Matrose oder Anführer „Ernten“')]);
    });
    const guns = [0, 1, 2].map((k) => (k < P.cannons
      ? slot('full', '💣', '+1 Kampf', 'Kanone', 'Erhöht deine Kampfkraft gegen Bestien und Schiffe um 1.')
      : slot(G.built.handel && P.gold >= 3 ? 'open' : 'locked', '+', 'Kanone', 'Freier Geschützplatz', 'Jede Kanone gibt +1 Kampfkraft.',
        [has(G.built.handel, 'Das Handelshaus steht'), has(P.gold >= 3, `3 Gold (du hast ${P.gold})`), has(false, 'Stadtaktion „Kanone kaufen“')])));
    const hooks = Array.from({ length: P.harpoons }, (_, k) => (k < P.towed.length
      ? slot('full', '🪨', 'im Schlepp', 'Bruchstück im Schlepp', 'Im Hafen wird daraus ein Bauplatz in deinem Viertel.', [has(A.inPort(P), 'In den Hafen fliegen')])
      : slot('open', '🪝', 'frei', 'Freie Harpune', 'Damit schleppst du kahle Inseln ab.',
        [has(false, 'Neben eine kahle Insel fliegen'), has(false, 'Arbeiterwert mindestens so hoch wie ihr Widerstand ⬡'), has(false, 'Aktion „Entern“')])));
    if (P.harpoons < 2) hooks.push(slot(G.built.handel && P.gold >= 4 ? 'open' : 'locked', '+', 'Harpune', 'Platz für eine zweite Harpune',
      'Damit schleppst du zwei Bruchstücke gleichzeitig.',
      [has(G.built.handel, 'Das Handelshaus steht'), has(P.gold >= 4, `4 Gold (du hast ${P.gold})`), has(false, 'Stadtaktion „Zweite Harpune kaufen“')]));

    /* Personal */
    const names = { hero: ['★', 'Anführer'], sailor: ['⚓', 'Matrose'], clerk: ['🏛', 'Angestellter'] };
    const crew = P.workers.map((w) => {
      const [icon, name] = names[w.kind];
      const value = w.kind === 'hero' ? `${w.ether}/${w.city}` : (w.ether ?? w.city);
      const where = w.kind === 'hero' ? `Äther ${w.ether}, Stadt ${w.city}. Arbeitet dort, wo das Schiff ist.` : w.kind === 'sailor' ? `Arbeitet im Äther mit Wert ${w.ether}.` : `Arbeitet in der Stadt mit Wert ${w.city}.`;
      return slot(w.used ? 'full used' : 'full', icon, `${name} ${value}`, name, `${where} ${w.used ? 'Diese Runde schon eingesetzt.' : 'Noch frei.'} Werkstätten geben allen Arbeitern +1.`);
    });
    const hire = Math.max(2, 6 - 3), maxSailors = 2 + P.houses;
    for (let k = P.sailors.length; k < maxSailors; k++) crew.push(slot(G.built.taverne ? 'open' : 'locked', '+', 'Matrose', 'Platz für einen Matrosen',
      'Ein weiterer Arbeiter für den Äther (Wert 3).',
      [has(G.built.taverne, 'Die Taverne steht'), has(P.gold >= hire, `${hire} bis 5 Gold, je nach Wert deines Arbeiters (du hast ${P.gold})`), has(false, 'Stadtaktion „Matrosen anheuern“')]));
    crew.push(slot(P.plots > 0 ? 'open' : 'locked', '+', 'mehr Leute', 'Noch mehr Personal',
      'Jedes Wohnhaus bringt einen Angestellten sofort und schafft Platz für einen weiteren Matrosen.', [has(P.plots > 0, 'Ein freier Bauplatz'), has(false, 'Wohnhaus bauen')]));

    /* Viertel */
    const build = (id, icon) => {
      const b = A.BUILDINGS[id];
      return [has(P.plots > 0, `Freier Bauplatz (du hast ${P.plots})`), has(P.stock.wood >= b.wood, `${b.wood} Holz im Lager (${P.stock.wood})`),
        has(P.stock.stone >= b.stone, `${b.stone} Stein im Lager (${P.stock.stone})`), ...(b.lore ? [has(P.lore >= b.lore, `${b.lore} Wissen (${P.lore})`)] : []),
        has(false, `Stadtaktion „${b.name} bauen“ ${icon}`)];
    };
    const houses = [];
    const put = (n, icon, id) => { for (let k = 0; k < n; k++) houses.push(slot('full', icon, A.BUILDINGS[id].name, A.BUILDINGS[id].name, A.BUILDINGS[id].text)); };
    put(P.houses, plate('haus'), 'haus'); put(P.works, plate('werk'), 'werk'); put(P.labs, plate('labor'), 'labor');
    for (let k = 0; k < P.plots; k++) houses.push(slot('open', plate('frei'), 'Bauplatz', 'Freier Bauplatz',
      'Hier kannst du eines bauen: Wohnhaus (2 Holz, 1 Stein), Werkstatt (1 Holz, 2 Stein, höchstens zwei) oder Labor (1 Holz, 2 Stein, 1 Wissen). Ein Stadtarbeiter ab Wert 3 spart 1 Material.',
      build('haus', '🏠')));
    houses.push(slot('locked', plate('neu'), 'neuer Platz', 'Neuen Bauplatz holen', 'Bauplätze sind geenterte, kahle Inseln, die du in den Hafen schleppst.',
      [has(P.towed.length, 'Ein kahles Bruchstück entern'), has(false, 'Mit dem Bruchstück in den Hafen fliegen')]));

    /* Einfluss */
    const factor = { militaer: ['⚔️', `Kanonen + 1 = ${P.cannons + 1}`], wirtschaft: ['💰', `je 2 Gold 1, höchstens 5 = ${A.factors(P).wirtschaft}`], forschung: ['🔬', `Labore × 3 + Wissen = ${A.factors(P).forschung}`] };
    const tracks = Object.entries(A.TRACKS).map(([id, name]) => {
      const n = P.tracks[id], [icon, how] = factor[id];
      return slot(n ? 'full' : G.built.rat ? 'open' : 'locked', icon, `${name} ${'●'.repeat(n)}${'○'.repeat(3 - n)}`, `Einfluss: ${name}`,
        `Endwertung: Stufe × (${how}).${id === 'militaer' ? ` Stadtgeschütz: ${A.gunLeft(G, P)} Ladung.` : id === 'forschung' ? ` Ätherschild (braucht ein Labor): ${A.shieldLeft(P)} Ladung.` : ''}`,
        n >= 3 ? [] : [has(G.built.rat, 'Der Regierungssitz steht'), has(P.gold >= 2 || P.lore >= 1, '2 Gold oder 1 Wissen'), has(false, `Stadtaktion „Einfluss: ${name}“`)]);
    });

    const html = `<div class="sheet" style="--who:${h.color}">
      <div class="head">${portrait(P.hero)}<div><h2>${own ? 'Du · ' : ''}${h.name}</h2><div class="dim">${h.title}</div><p>${h.text}</p></div>${stats(P)}</div>
      <div class="cols">
        <section><h4>🎈 Luftschiff <span class="dim">${A.cargoFree(P)} Frachtplätze frei</span></h4>
          <div class="ship" style="--cloth:${i ? '#6d2f9e' : '#a8262a'}">${balloon}
            <div class="hull"><div class="bow"><small>Bug</small>${hooks.join('')}</div><div class="hold"><small>Frachtraum</small><div>${cargo.join('')}</div></div></div>
            <div class="ports"><small>Geschütze</small>${guns.join('')}</div>
          </div></section>
        <section><div class="quarter">${group('🏘️ Viertel', houses, `Lager: 🌲${P.stock.wood} ⛰️${P.stock.stone}`)}</div>${group('👥 Personal', crew)}${group('📜 Einfluss', tracks)}</section>
      </div>
      <div class="explain dim">Tippe einen Platz an: Hier steht dann, was er bringt und wie du ihn füllst.</div>
      <div class="legend dim"><i class="full"></i> belegt <i class="open"></i> frei <i class="locked"></i> Voraussetzung fehlt</div>
      <button data-close="1">Schließen</button>
    </div>`;

    const explain = (n) => {
      const x = info[n];
      return `<h4>${x.title}</h4><p>${x.text}</p>` + (x.needs.length ? '<div class="dim">So geht’s:</div><ul>' +
        x.needs.map((s) => `<li class="${s.ok ? 'ok' : ''}">${s.ok ? '✅' : '▫️'} ${s.text}</li>`).join('') + '</ul>' : '');
    };
    return { html, explain };
  }

  root.AetherCard = { small, sheet, portrait };
})(window);
