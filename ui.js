/* Darstellung und Bedienung */
(function () {
  'use strict';
  const A = window.Aether, AI = window.AetherAI;
  const C = window.AetherCompanion, V = window.AetherView, St = window.AetherStory;
  const $ = (id) => document.getElementById(id);
  const cv = $('board'), dlg = $('dlg');
  const view = V.create(cv);
  const COLORS = V.PLAYER_COLOR;
  let G = null, sel = null, mode = 'fly', level = 1, hover = null, busy = false;
  let quests = St.log(), goal = null, focus = null, tipShown = null, seenLog = 0, news = [];

  const human = () => !G.over && !G.pending && G.current === 0 && !busy;

  /* Zielfelder der gewählten Aktion */
  function marks() {
    if (!G || !human() || sel === null || !A.workersFor(G, 0, 'ether').includes(sel)) return [];
    if (mode === 'fly') return A.reachable(G, 0, sel).filter((n) => n.level === level);
    if (mode === 'harvest') return A.cargoFree(G.players[0]) ? A.harvestable(G, 0) : [];
    if (mode === 'board') return A.boardable(G, 0, sel);
    return A.targets(G, 0).map((t) => ({ ...t, level: t.type === 'ship' ? G.players[t.index].level : G.beasts.find((b) => b.q === t.q && b.r === t.r).level }));
  }

  let reach = false;
  const flying = () => human() && mode === 'fly' && sel !== null && A.workersFor(G, 0, 'ether').includes(sel);
  let ground = localStorage.getItem('aether.ground') === '1';
  $('ground').classList.toggle('on', ground);

  function draw() {
    if (!G) return;
    view.set({ G, marks: marks(), mode, hover, ground, reach, focus, goal, next: G.over ? null : A.forecast(G),
      signs: St.PLACES.map((p) => ({ slot: p.slot, mark: { offer: '❗', ready: '✔' }[St.status(quests, G.players[0], p)] })).filter((s) => s.mark) });
  }

  /* Pixel erinnert an die Leute in der Stadt */
  function errands() {
    const P = G.players[0];
    const ready = St.PLACES.find((p) => St.status(quests, P, p) === 'ready');
    if (ready) return `<p class="tipline">${ready.who} wartet: „${St.current(quests, ready).title}“ ist erfüllt.${A.inPort(P) ? ' Besuch die Person!' : ' Flieg in den Hafen.'}</p>`;
    if (!Object.keys(quests.active).length && St.PLACES.some((p) => St.status(quests, P, p) === 'offer'))
      return '<p class="dim">In der Stadt hat jemand ein Anliegen. Klick im Turmviertel auf ein ❗ oder links auf einen Namen.</p>';
    return '';
  }

  function companion() {
    const box = $('pixel');
    if (G.over) { box.innerHTML = ''; return; }
    let body;
    if (!human()) body = `<p>${A.HEROES[G.players[1].hero].name} überlegt … ich behalte das im Auge.</p>`;
    else {
      const first = G.round === 1 && G.players[0].workers.every((w) => !w.used);
      const warn = C.warning(G);
      body = `<p>${first ? C.INTRO : C.place(G, G.players[0])}</p>` +
        (news.length ? `<p class="dim">Neulich: ${news.join('<br>')}</p>` : '') +
        (warn ? `<p class="warn">${warn}</p>` : '') +
        errands() +
        (tipShown ? `<p class="tipline">${tipShown}</p>` : '<button data-tip="1">Was soll ich tun?</button>');
    }
    box.innerHTML = `<div class="card pixel"><h3>✨ Pixel</h3>${body}</div>`;
  }

  function playerCard(P, i) {
    const h = A.HEROES[P.hero];
    const left = P.workers.filter((w) => !w.used).length;
    return `<div class="card" style="border-color:${COLORS[i]}">
      <h3 style="color:${COLORS[i]}">${i === 0 ? 'Du · ' : ''}${h.name}</h3>
      <div class="dim">${h.title} – ${h.text}</div>
      <div class="row"><b>⭐ ${P.fame} Ruf</b><span>🪙 ${P.gold} · 📘 ${P.lore}</span></div>
      <div>Schiff: 🌲${P.cargo.wood} ⛰️${P.cargo.stone} · frei ${A.cargoFree(P)} · 💥${P.damage}/${A.HULL - 1}</div>
      <div>Lager: 🌲${P.stock.wood} ⛰️${P.stock.stone}</div>
      <div class="dim">Ebene ${A.LEVELS[P.level]} · ${A.inPort(P) ? 'im Hafen' : 'im Äther'} · 💣${P.cannons} · 🪝${P.towed.length}/${P.harpoons}</div>
      <div class="dim">Bauplätze ${P.plots} · 🏠${P.houses} 🔧${P.works} ⚗️${P.labs} · Fähnchen ${G.flags[i]} · Arbeiter ${left}</div>
    </div>`;
  }

  /* Orte der Stadt mit Stand der Aufgaben */
  function questCard() {
    const P = G.players[0];
    const rows = St.PLACES.map((p) => {
      const st = St.status(quests, P, p);
      const mark = { offer: '❗', active: '⏳', ready: '✔', none: '💬' }[st];
      const info = st === 'active' || st === 'ready' ? `<br><span class="dim">${St.current(quests, p).title}: ${St.progress(quests, P, p).text}</span>` : '';
      return `<button class="opt" data-place="${p.id}">${mark} ${p.icon} ${p.who}${info}</button>`;
    }).join('');
    return `<div class="card"><h3>Menschen der Stadt</h3>${rows}</div>`;
  }

  function visit(id, said) {
    const p = St.byId(id), P = G.players[0];
    const st = St.status(quests, P, p), q = St.current(quests, p);
    const home = A.inPort(P), mine = !G.over && !G.pending && G.current === 0 && !busy;
    let body = `<p class="dim">${p.place}</p><p><i>„${said || p.greet}“</i></p>`;
    if (p.id === 'kai') body += `<p>„${St.gossip(G)}“</p>`;
    else if (!q) body += '<p class="dim">Hier gibt es gerade nichts mehr zu tun.</p>';
    else {
      body += `<div class="card"><h3>${q.title}</h3><p>${q.story}</p><div class="dim">Belohnung: ${St.rewardText(q.reward)}</div>`;
      if (st === 'offer') body += '<button data-q="accept">Ich helfe</button>';
      else {
        body += `<p>Stand: ${St.progress(quests, P, p).text}</p>`;
        if (st === 'ready') body += home && mine ? '<button data-q="done">Abgeben</button>' : '<p class="warn">Bereit! Zum Abgeben muss dein Schiff im Hafen liegen und du am Zug sein.</p>';
      }
      body += '</div>';
    }
    modal(`<h2>${p.icon} ${p.who}</h2>${body}<button data-q="close">Weiterziehen</button>`, (b) => {
      if (b.dataset.q === 'accept') { St.accept(quests, P, p); visit(id); render(); }
      else if (b.dataset.q === 'done') {
        const done = St.complete(quests, P, p, A.inPort(P));
        if (done) G.log.push(`${p.icon} ${p.who}: „${done.title}“ erfüllt (${St.rewardText(done.reward)}).`);
        visit(id, done && done.done); render();
      } else { dlg.close(); render(); }
    });
  }

  function placeAt(e) {
    const m = mouse(e);
    let best = null, bd = 0.8;
    for (const p of St.PLACES) {
      const at = p.slot < 0 ? { q: 0, r: 0 } : { q: A.DIRS[p.slot][0], r: A.DIRS[p.slot][1] };
      for (const y of p.slot < 0 ? [1, 2.5, 3.6] : [0.7, 1.6]) {
        const d = near(m, view.point(at, y));
        if (d < bd) { bd = d; best = p; }
      }
    }
    return best && { ...best, d: bd };
  }

  /* Ernten, Entern und Kämpfen auch als Knopf, nicht nur per Klick auf die Karte */
  function targetButtons(P) {
    const list = marks();
    if (!list.length) return `<div class="warn">${{
      harvest: A.cargoFree(P) ? 'Keine bewachsene Insel direkt neben dir auf deiner Ebene. Erst hinfliegen.' : 'Der Frachtraum ist voll. Flieg in den Hafen.',
      board: 'Hier gibt es nichts zu entern: kahle Insel nebenan, freie Harpune und genug Stärke nötig.',
      fight: 'Kein Gegner direkt neben dir.' }[mode]}</div>`;
    return list.map((t) => {
      const d = [t.q - P.q, t.r - P.r];
      const where = A.DIR_NAMES[A.DIRS.findIndex((x) => x[0] === d[0] && x[1] === d[1])];
      const isl = G.islands.find((i) => i.q === t.q && i.r === t.r);
      const what = mode === 'harvest' ? `${isl.type === 'wood' ? 'Waldinsel' : 'Felsinsel'} abernten`
        : mode === 'board' ? 'Bruchstück entern'
        : `${t.type === 'ship' ? G.players[t.index].name : G.beasts.find((b) => b.q === t.q && b.r === t.r).name} angreifen`;
      return `<button class="opt on" data-t="${t.q},${t.r}">▶ ${what} (${where})</button>`;
    }).join('');
  }

  function renderActions() {
    const box = $('actions'), P = G.players[0];
    if (G.over) { box.innerHTML = '<b>Partie beendet.</b>'; return; }
    if (!human()) { box.innerHTML = `<div class="card">${A.HEROES[G.players[1].hero].name} ist am Zug …</div>`; return; }
    const usable = new Set([...A.workersFor(G, 0, 'ether'), ...A.workersFor(G, 0, 'city')]);
    if (!usable.has(sel)) sel = [...usable].sort((a, b) => (P.workers[b].kind === 'sailor') - (P.workers[a].kind === 'sailor'))[0] ?? null;
    const names = { hero: '★ Anführer', sailor: '⚓ Matrose', clerk: '🏛 Angestellter' };
    let html = '<b>Dein Zug</b> <span class="dim">– wähle einen Arbeiter</span><div class="workers">';
    P.workers.forEach((w, i) => {
      const val = w.kind === 'hero' ? `${w.ether}/${w.city}` : (w.ether ?? w.city);
      html += `<button data-w="${i}" class="${i === sel ? 'on' : ''}" ${usable.has(i) ? '' : 'disabled'}>${names[w.kind]} ${val}</button>`;
    });
    html += '</div>';
    const ether = sel !== null && A.workersFor(G, 0, 'ether').includes(sel);
    const city = sel !== null && A.workersFor(G, 0, 'city').includes(sel);
    if (ether) {
      const counts = { harvest: A.cargoFree(P) ? A.harvestable(G, 0).length : 0, board: A.boardable(G, 0, sel).length, fight: A.targets(G, 0).length };
      html += '<div class="workers">' + [['fly', '✈ Fliegen'], ['harvest', '🌿 Ernten'], ['board', '🪝 Entern'], ['fight', '⚔ Kämpfen']]
        .map(([m, t]) => `<button data-m="${m}" class="${mode === m ? 'on' : ''}">${t}${m === 'fly' ? '' : ` (${counts[m]})`}</button>`).join('') + '</div>';
      if (mode === 'fly') html += '<div class="workers"><span class="dim">Zielebene:</span>' +
        [2, 1, 0].map((l) => `<button data-l="${l}" class="${level === l ? 'on' : ''}">${A.LEVELS[l]}</button>`).join('') + '</div>';
      else html += targetButtons(P);
    }
    if (city) {
      const opts = A.cityOptions(G, 0, P.workers[sel].city).sort((a, b) => b.ok - a.ok);
      html += '<div class="dim">Stadtaktionen</div>' + opts.map((o) =>
        `<button class="opt" data-c="${o.id}" ${o.ok ? '' : 'disabled'}><b>${o.label}</b><br><span class="dim">${o.detail}</span></button>`).join('');
    }
    html += '<button data-pass="1">Runde passen</button>';
    box.innerHTML = html;
  }

  function hint() {
    if (!human() || sel === null) return '';
    if (!A.workersFor(G, 0, 'ether').includes(sel)) return 'Wähle rechts eine Stadtaktion.';
    return { fly: 'Zeig auf ein Feld: Das Geisterschiff zeigt, wo du landest. Über deinem Schiff siehst du die Reichweite. Der goldene Ring um den Turm ist der Hafen: dort wird entladen und repariert.',
      harvest: 'Ernten: bewachsene Insel direkt neben dir auf derselben Ebene.',
      board: 'Entern: kahle Insel neben dir, Arbeiterwert mindestens so hoch wie ihr Widerstand ⬡.',
      fight: 'Kämpfen: Bestie oder Rivalenschiff auf einem Nachbarfeld.' }[mode];
  }

  function render() {
    $('round').innerHTML = `Runde <b>${G.round}</b>/${A.MAX_ROUND} · Ziel: Denkmal und ${A.FAME_GOAL} Ruf`;
    $('wind').innerHTML = `💨 Nächster Wind: <b>${G.wind.name}</b> nach <b>${A.DIR_NAMES[G.wind.dir]}</b> <span class="dim">(Oben ${G.wind.moves[2]} · Mitte ${G.wind.moves[1]} · Unten ${G.wind.moves[0]})</span>`;
    const built = Object.entries(A.PUBLIC).map(([id, b]) => `<div class="${G.built[id] ? '' : 'dim'}">${G.built[id] ? '✅' : '🏚️'} ${b.name}${G.built[id] ? '' : ` (${b.wood}/${b.stone})`}</div>`).join('');
    $('left').innerHTML = playerCard(G.players[0], 0) + playerCard(G.players[1], 1) +
      questCard() +
      `<div class="card"><h3>Stadt</h3><div>Lagerhaus: 🌲${G.warehouse.wood} ⛰️${G.warehouse.stone}</div>${built}</div>`;
    renderActions();
    companion();
    $('log').innerHTML = [...G.log].reverse().map((l) => `<div>${l}</div>`).join('');
    $('hint').textContent = hint();
    draw();
  }

  function modal(html, onClick) {
    dlg.innerHTML = html;
    dlg.onclick = (e) => { const b = e.target.closest('button'); if (b) onClick(b); };
    if (!dlg.open) dlg.showModal();
  }

  function showEvent() {
    const pd = G.pending;
    const cards = pd.events.map((e, i) => {
      const ev = A.EVENTS[e];
      return `<div class="card"><h3>${ev.name}</h3><p>${ev.text}</p>
        <button data-e="${i}" data-r="0">Sicher: ${ev.safe[0]}</button>
        <button data-e="${i}" data-r="1">Riskant (Würfel 4+): ${ev.risk[0]}</button></div>`;
    }).join('');
    modal(`<h2>Ereignis</h2>${cards}`, (b) => {
      const text = A.resolve(G, +b.dataset.e, b.dataset.r === '1');
      modal(`<h2>Ergebnis</h2><p>${text}</p><button>Weiter</button>`, () => { dlg.close(); advance(); });
    });
  }

  function showEnd() {
    const s = G.players.map(A.score);
    const rows = Object.keys(s[0].parts).map((k) => `<div class="row"><span>${k}</span><span>${s[0].parts[k]} : ${s[1].parts[k]}</span></div>`).join('');
    const title = s[0].total > s[1].total ? 'Du führst den Stadtrat!' : s[0].total < s[1].total ? `${A.HEROES[G.players[1].hero].name} übernimmt den Vorsitz` : 'Unentschieden';
    modal(`<h2>${title}</h2>${rows}<hr><div class="row"><b>Gesamt</b><b>${s[0].total} : ${s[1].total}</b></div><p><button>Neue Partie</button></p>`, start);
  }

  /* KI-Züge nacheinander abspielen */
  function advance() {
    if (G.current === 0) news = C.news(G.log.slice(G.log.lastIndexOf(seenLog) + 1));
    render();
    if (G.over) return showEnd();
    if (G.pending && G.pending.player === 0) return showEvent();
    if (G.current !== 0 && !busy) {
      busy = true; render();
      const game = G;
      setTimeout(() => {
        if (game !== G) return;
        if (!A.act(G, AI.choose(G))) A.act(G, { type: 'pass' });
        if (G.pending) A.resolve(G, ...AI.chooseEvent(G));
        busy = false; advance();
      }, 650);
    }
  }

  function doAct(a) {
    if (!human()) return;
    const last = G.log[G.log.length - 1];
    if (!A.act(G, a)) return;
    tipShown = null; goal = null; news = []; seenLog = last;
    advance();
  }

  $('actions').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.w !== undefined) { sel = +d.w; level = G.players[0].level; }
    else if (d.m) mode = d.m;
    else if (d.l !== undefined) level = +d.l;
    else if (d.t) { const [q, r] = d.t.split(',').map(Number); return doAct({ type: mode, worker: sel, q, r }); }
    else if (d.c) return doAct({ type: 'city', worker: sel, id: d.c });
    else if (d.pass) return doAct({ type: 'pass' });
    render();
  });

  const mouse = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const near = (m, c) => Math.hypot(c.x - m.x, c.y - m.y) / c.s;

  function pickHex(e) {
    const m = mouse(e);
    let best = null, bd = 0.9;
    for (const o of [...G.islands, ...G.beasts, ...G.players]) {      // zuerst die schwebenden Objekte
      const d = near(m, view.screen(o, o.level));
      if (d < bd) { bd = d; best = o; }
    }
    if (!best) for (const p of A.ALL) {
      const d = near(m, view.screen(p));
      if (d < bd) { bd = d; best = p; }
    }
    return best ? { q: best.q, r: best.r } : null;
  }

  function describe(p) {
    if (A.isCity(p)) return 'Die Turmstadt';
    const same = (o) => o.q === p.q && o.r === p.r;
    const i = G.islands.find(same);
    if (i) return `${i.barren ? 'Bauplatz, Widerstand ' + i.resist : i.type === 'wood' ? 'Waldinsel' : 'Felsinsel'}\nEbene: ${A.LEVELS[i.level]}`;
    const b = G.beasts.find(same);
    if (b) return `${b.name}, Stärke ${b.power}\nEbene: ${A.LEVELS[b.level]}`;
    const s = G.players.find(same);
    if (s) return `Schiff: ${s.name}\nEbene: ${A.LEVELS[s.level]}`;
    return A.inPort(p) ? 'Hafen: entladen und reparieren' : '';
  }

  // Nur Zielfelder zählen: getroffen wird der angehobene Punkt oder, bei sichtbarem Gitter, das Bodenfeld
  function markAt(e) {
    const m = mouse(e);
    let p = null, bd = 0.9;
    for (const t of marks()) {
      const d = Math.min(near(m, view.screen(t, t.level)), ground ? near(m, view.screen(t)) + 0.05 : Infinity);
      if (d < bd) { bd = d; p = t; }
    }
    // Beim Fliegen geht eine genauer getroffene Insel oder Bestie vor, sonst verdeckt das Ziel ihre Beschreibung
    if (p && mode === 'fly' && [...G.islands, ...G.beasts, ...G.players].some((o) => near(m, view.screen(o, o.level)) < bd)) p = null;
    return { p, bd };
  }

  /* Was liegt beim Fliegen unter der Maus: ein Ziel, das eigene Schiff oder nichts Erreichbares? */
  function flyHint(e) {
    const m = mouse(e), P = G.players[0];
    if (near(m, view.screen(P, P.level)) < 0.9) return { reach: true, text: 'Deine Reichweite' };
    const { p } = markAt(e);
    if (p) return { p, text: `Hierher fliegen: ${p.cost} von ${P.workers[sel].ether + 1} Schritten\nEbene: ${A.LEVELS[p.level]}` };
    const taken = [...G.islands, ...G.beasts, ...G.players].some((o) => near(m, view.screen(o, o.level)) < 0.9);
    const empty = !taken && A.ALL.some((c) => !A.isCity(c) && near(m, view.screen(c, level)) < 0.9);
    return empty ? { text: 'Nicht erreichbar' } : {};
  }

  const hideTip = () => { hover = null; reach = false; $('tip').style.display = 'none'; };
  cv.addEventListener('mousemove', (e) => {
    if (!G || view.dragging()) return hideTip();
    const fly = flying() ? flyHint(e) : {};
    reach = !!fly.reach;
    hover = (human() && sel !== null && markAt(e).p) || pickHex(e);
    const spot = placeAt(e);
    const text = spot ? `${spot.icon} ${spot.who} · ${spot.place}\nKlicken zum Besuchen` : fly.text || (hover ? describe(hover) : '');
    cv.style.cursor = spot || fly.p ? 'pointer' : '';
    const tip = $('tip');
    tip.style.display = text ? 'block' : 'none';
    tip.textContent = text;
    tip.style.left = e.offsetX + 14 + 'px'; tip.style.top = e.offsetY + 14 + 'px';
    draw();
  });
  cv.addEventListener('mouseleave', () => { hideTip(); draw(); });
  cv.addEventListener('click', (e) => {
    if (view.wasDrag() || !G) return;
    const spot = placeAt(e);
    if (!human() || sel === null) { if (spot) visit(spot.id); return; }
    const { p, bd } = markAt(e);
    // Ein Ort der Stadt hat Vorrang, außer ein Zielfeld liegt näher am Klick
    if (spot && !(p && bd < spot.d)) return visit(spot.id);
    if (p) { hideTip(); doAct({ type: mode, worker: sel, q: p.q, r: p.r, level }); }
  });

  $('left').addEventListener('click', (e) => {
    const b = e.target.closest('[data-place]');
    if (b) visit(b.dataset.place);
  });

  $('camera').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'ground') {
      ground = !ground;
      localStorage.setItem('aether.ground', ground ? '1' : '0');
      b.classList.toggle('on', ground);
      draw();
    } else if (b.dataset.view) view.preset(b.dataset.view);
    else if (b.dataset.ship) view.focusOn(G.players[0]);
    else if (b.dataset.f !== undefined) {
      focus = b.dataset.f === '' ? null : +b.dataset.f;
      $('camera').querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('on', x === b));
      draw();
    }
  });

  $('pixel').addEventListener('click', (e) => {
    if (!e.target.closest('[data-tip]') || !human()) return;
    const t = C.advice(G), a = t.action;
    tipShown = t.text;
    goal = a.q === undefined ? null : { q: a.q, r: a.r, level: a.level ?? [...G.islands, ...G.beasts, ...G.players].find((o) => o.q === a.q && o.r === a.r).level };
    if (a.type !== 'pass') {
      sel = a.worker;
      if (a.type !== 'city') mode = a.type;
      if (a.type === 'fly') level = a.level;
    }
    render();
  });

  const RULES = `<h2>So spielst du</h2>
    <p>Ihr setzt abwechselnd je einen Arbeiter ein. <b>Matrosen</b> handeln im Äther, <b>Angestellte</b> in der Stadt. Dein <b>Anführer</b> arbeitet dort, wo dein Schiff ist.</p>
    <p><b>Fliegen:</b> Wert + 1 Bewegungspunkte, auch ein Ebenenwechsel kostet einen. <b>Ernten</b> füllt den Frachtraum, die Insel wird kahl. Kahle Inseln kannst du <b>entern</b> und in den Hafen schleppen: Das sind deine Bauplätze.</p>
    <p>Mit Holz und Stein baust du privat oder <b>lieferst Aufträge</b>. Lieferungen füllen das Lagerhaus und bringen ein Fähnchen. Wird ein öffentliches Gebäude errichtet, kassieren Bauherr und alle Fähnchen.</p>
    <p><b>Kamera:</b> rechte Maustaste ziehen dreht, Mausrad zoomt, Umschalt + Ziehen verschiebt. Die Ebenen haben Farben: <b style="color:#ff9f43">Unten</b>, <b style="color:#3fe0ff">Mitte</b>, <b style="color:#ff7ad9">Oben</b>.</p>
    <p><b>Stadt:</b> Klick auf den Turm oder die Felder darum. Die Bewohner haben Geschichten und Aufgaben (❗ neu, ✔ bereit). Annehmen und Zuhören kostet keinen Arbeiter.</p>
    <p>Die Pfeile zeigen, wohin der Wind die Inseln am Rundenende treibt. Rammen sie dein Schiff, gibt es Schaden. In Runde 7 erwacht der Schlundwyrm.</p>
    <p>Ende: Kriegsdenkmal steht und jemand hat ${A.FAME_GOAL} Ruf, spätestens nach Runde ${A.MAX_ROUND}.</p>`;

  function start() {
    busy = false;
    const heroes = Object.entries(A.HEROES).map(([id, h]) =>
      `<button data-h="${id}"><b style="color:${h.color}">${h.name}</b><br><span class="dim">${h.title}<br>Äther ${h.ether} · Stadt ${h.city}<br>${h.text}</span></button>`).join('');
    modal(`<h2>Aethercore</h2><p>Die Welt ist zerbrochen. Wer führt künftig den Rat der Turmstadt? Wähle deinen Anführer.</p><div class="heroes">${heroes}</div>`, (b) => {
      const mine = b.dataset.h;
      const others = Object.keys(A.HEROES).filter((h) => h !== mine);
      G = A.newGame({ heroes: [mine, others[Math.floor(Math.random() * others.length)]] });
      quests = St.log(); sel = null; mode = 'fly'; level = 1; tipShown = null; goal = null; news = []; seenLog = G.log[0];
      view.preset('over');
      dlg.close();
      advance();
    });
  }

  $('help').onclick = () => { if (!dlg.open) modal(RULES + '<button>Zurück</button>', () => dlg.close()); };
  $('restart').onclick = () => { if (!dlg.open) start(); };
  // Escape darf keine Entscheidung überspringen
  dlg.addEventListener('cancel', (e) => e.preventDefault());
  window.addEventListener('resize', draw);
  window.AetherUI_view = view;
  window.AetherUI = { state: () => G };
  start();
})();
