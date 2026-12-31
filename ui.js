/* Darstellung und Bedienung */
(function () {
  'use strict';
  const A = window.Aether, AI = window.AetherAI;
  const C = window.AetherCompanion, V = window.AetherView, St = window.AetherStory;
  const Card = window.AetherCard, Snd = window.AetherSound, Net = window.AetherNet;
  const $ = (id) => document.getElementById(id);
  const cv = $('board'), dlg = $('dlg');
  const view = V.create(cv);
  const COLORS = V.PLAYER_COLOR;
  let me = 0, online = null, heard = 0;                      // eigener Platz, Spielraum, gezeigte Meldungen
  let G = null, sel = null, mode = 'fly', forced = null, lastMove = null, hover = null, citySlot = null, busy = false;
  let quests = St.log(), goal = null, focus = null, tipShown = null, seenLog = 0, news = [];
  let staged = null, calmWind = false, told = 0, acting = false, blowing = false;           // Stand, der gerade vorgeführt wird

  const sit = (n) => { me = n; C.seat(n); Card.seat(n); };
  const nameOf = (i) => A.heroOf(G.players[i]).name;
  const foes = () => A.rivals(G, me);
  const isAI = (i) => (online ? online.room?.seats[i]?.kind === 'ai' : i !== me);
  /* Wer gerade zieht, während man selbst wartet: vorgeführt wird mitunter noch der Zug des Vorigen */
  let mover = null;
  const actorName = () => nameOf(G.current !== me ? G.current : mover ?? foes()[0]);
  /* online darf nur schreiben, wen der Raum nennt, und nur mit Verbindung */
  const blocked = () => !!online && (!online.link.ready() || !online.turn.includes(me));
  const placing = () => !!G.placing && !G.over && G.current === me && (G.placing === true || G.placing.includes(me));
  const human = () => !G.over && !G.pending && !placing() && G.current === me && !busy && !blocked();
  /* Wer als Nächstes schreiben darf: wer noch Fracht über Bord wählt, sonst wer dran ist, bei der KI jeder Mensch */
  function turnOf() {
    const people = G.players.map((_, i) => i).filter((i) => !isAI(i));
    const spill = people.filter((i) => A.spillRange(G.players[i]));
    if (spill.length) return spill;
    if (G.over) return [];
    return isAI(G.current) ? people : [G.current];
  }
  /* Nach jeder Änderung am Spielstand: speichern, online auch in den Raum schicken */
  function send() {
    if (online) {
      const spiller = G.players.findIndex((P, i) => !isAI(i) && A.spillRange(P));
      const msg = { t: 'state', n: online.n + 1, G, turn: turnOf(), actor: spiller < 0 ? G.current : spiller };
      online.unsent = JSON.parse(JSON.stringify(msg));
      turnNews(online, msg);
      online.link.send(msg);
      online.n = msg.n; online.turn = msg.turn;
    }
    save();
  }
  /* Stände vor den eigenen Einsätzen dieses Zuges, für „Rückgängig“ */
  let past = [];
  /* Ersetzen: erst den neuen Matrosen aus der Auslage wählen, dann den eigenen, der geht */
  let replacing = null;

  /* Alle Paarungen „A ersetzt B“ zu einem Knopf je Matrose der Auslage zusammenfassen */
  function byFace(list) {
    const out = [];
    for (const o of list) {
      const [kind, i, j] = o.id.split(':');
      if (kind !== 'hire' || j === undefined) { out.push(o); continue; }
      if (!out.some((x) => x.id === 'replace:' + i)) out.push({ ...o, id: 'replace:' + i, label: `Ersetzen: ${o.label.split(' ersetzt ')[0]}` });
    }
    return out;
  }
  const replaceOptions = () => (!replacing ? [] : (replacing.voucher ? A.voucherOptions(G, me) : A.cityOptions(G, me, G.players[me].workers[replacing.worker].city))
    .filter((o) => o.id.startsWith(`hire:${replacing.i}:`) && o.ok));
  function replacePanel() {
    const P = G.players[me], list = replaceOptions(), s = G.tavern[replacing.i];
    const tokens = P.sailors.map((old, j) => {
      const id = `hire:${replacing.i}:${j}`, skill = A.SKILLS[old.skill];
      return `<button class="token" data-out="${id}" ${list.some((o) => o.id === id) ? '' : 'disabled'} title="${skill ? `${skill.name}, ${A.skillText(old)}` : ''}"><span>⚓${skill ? skill.icon : ''}</span><small>${old.name}</small><b>${old.v}</b></button>`;
    }).join('');
    return `<div class="note">Wen soll <b>${s.name}</b> ersetzen? Tippe den Matrosen an.</div><div class="bar">${tokens}<button data-cancel="1" class="quiet">Abbrechen</button></div>`;
  }

  /* Die laufende Partie überlebt das Neuladen; erst die Wahl in einer neuen Partie überschreibt sie */
  const SAVE = 'aether.save';
  function save() {
    if (!G) return;
    try {
      const mine = { quests, past, sel, news, seenLog, told, reported, story, heard, seen: [...seenMoments] };
      if (online) localStorage.setItem('aether.room.' + online.code, JSON.stringify({ ...mine, n: online.n }));
      else { localStorage.setItem(SAVE, JSON.stringify({ v: 2, G, ...mine })); localStorage.removeItem('aether.last'); }
    } catch { /* Speicher voll oder gesperrt: dann eben ohne */ }
  }

  /* Zielfelder der gewählten Aktion */
  function marks() {
    if (G && placing()) return A.startSpots(G, me).filter((p) => p.q !== G.players[me].q || p.r !== G.players[me].r).map((p) => ({ q: p.q, r: p.r, level: G.players[me].level }));
    if (!G || !human() || sel === null || !A.workersFor(G, me, 'ether').includes(sel)) return [];
    if (mode === 'fly') return landings();
    if (mode === 'harvest') return A.cargoFree(G.players[me]) ? A.harvestable(G, me) : [];
    if (mode === 'board') return A.boardable(G, me, sel);
    if (mode === 'intercept') return A.interceptable(G, me, sel);
    return A.foes(G, me, sel).map((t) => ({ ...t, level: t.type === 'ship' ? G.players[t.index].level : G.beasts.find((b) => b.q === t.q && b.r === t.r).level }));
  }

  /* Beim Fliegen wählt das Spiel die Ebene selbst: erst Pixels Ziel, dann wo es etwas zu tun gibt */
  function worth(n) {
    const P = G.players[me];
    const aimed = goal && goal.q === n.q && goal.r === n.r && goal.level === n.level;
    const crop = A.cargoFree(P) && G.islands.some((i) => !i.barren && i.level === n.level && A.dist(i, n) === 1);
    const prey = G.beasts.filter((b) => A.dist(b, n) === 1);
    return (aimed ? 100 : 0) + (crop ? 4 : 0) + (prey.some((b) => n.level > b.level) ? 2 : 0) + (n.level === P.level ? 1 : 0) - n.cost / 10;
  }
  const best = (list) => list.reduce((a, b) => (!a || worth(b) > worth(a) ? b : a), null);
  function landings() {
    const byHex = new Map();
    for (const n of A.reachable(G, me, sel)) {
      if (forced !== null && n.level !== forced) continue;
      const k = n.q + ',' + n.r;
      byHex.set(k, best([byHex.get(k), n].filter(Boolean)));
    }
    return [...byHex.values()];
  }
  /* Klick auf Insel oder Bestie: Liegeplatz daneben, bei bewachsenen Inseln auf ihrer Ebene */
  function approach(o) {
    const crop = o.barren === false;
    if (forced === null && crop && A.harvestable(G, me).includes(o)) return null;   // liegt schon daneben
    const fits = (n) => (forced !== null ? n.level === forced : !crop || n.level === o.level);
    return best(A.reachable(G, me, sel).filter((n) => A.dist(o, n) === 1 && fits(n)));
  }

  let reach = false;
  const flying = () => human() && mode === 'fly' && sel !== null && A.workersFor(G, me, 'ether').includes(sel);
  let ground = localStorage.getItem('aether.ground') !== '0';
  $('ground').classList.toggle('on', ground);
  $('ground').setAttribute('aria-pressed', ground);

  function draw() {
    if (!G) return;
    view.set({ G: staged || G, me, blowing, quick: fast, folk: St.PLACES.map((p) => ({ id: p.id, slot: slotOf(p),
        mark: A.inPort(G.players[me]) ? { active: '#ffcc33', ready: '#4dff7a' }[St.status(quests, G.players[me], p)] : undefined })), marks: view.town() ? [] : marks(), mode, hover, citySlot, ground, reach, focus, goal, next: G.over || calmWind || view.town() ? null : A.forecast(staged || G),
      signs: !A.inPort(G.players[me]) ? [] : St.PLACES.map((p) => ({ slot: slotOf(p), mark: { active: '⏳', ready: '✔' }[St.status(quests, G.players[me], p)] })).filter((s) => s.mark) });
  }

  /* Wo eine Person steht: Nele im eigenen Viertel, der Hafenjunge beim nächsten Gegner, die anderen bei ihrem Gebäude */
  const slotOf = (p) => {
    const { homes, pubs } = A.tableOf(G);
    return p.id === 'viertel' ? homes[me] : p.id === 'kai' ? homes[(me + 1) % homes.length] : pubs[p.id] ?? p.slot;
  };

  /* Pixel wohnt am unteren Fensterrand: eingeklappt schaut nur der Kopf heraus.
     Warnungen öffnen ihn nicht, sondern stellen ein Alarmzeichen neben ihn. */
  let pixelOpen = (localStorage.getItem('aether.pixel') ?? (matchMedia('(pointer: coarse)').matches ? '0' : '1')) !== '0';
  let pixelSeen = '';                                      // zuletzt gelesene Warnung
  const PIXEL_HEAD = `<svg viewBox="0 0 80 62" aria-hidden="true">
    <path class="flame" d="M40 2c7 6 8 11 3 16h-7c-5-5-2-8 1-9 0 3 1 4 3 4 2-3 2-7 0-11z" fill="#7ff3ff"/>
    <path d="M14 34L2 26l4 18zM66 34l12-8-4 18z" fill="#c99a4e"/>
    <circle cx="40" cy="45" r="28" fill="#1f8f95"/><circle cx="40" cy="47" r="23" fill="#8ff5ee"/>
    <path d="M17 29c11-15 35-15 46 0l-3 4c-12-8-28-8-40 0z" fill="#c99a4e" stroke="#6b4a26" stroke-width="1.5"/>
    <g class="eyes" fill="#123047"><ellipse cx="31" cy="44" rx="5" ry="7"/><ellipse cx="50" cy="44" rx="5" ry="7"/></g>
    <g fill="#fff"><circle cx="33" cy="41" r="2"/><circle cx="52" cy="41" r="2"/></g>
    <path d="M35 57q5 4 11 0" stroke="#123047" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`;

  /* Pixel erinnert an die Leute in der Stadt */
  function errands() {
    const P = G.players[me];
    const ready = St.PLACES.find((p) => St.status(quests, P, p) === 'ready');
    if (ready) return `<p class="note tip">${ready.who} wartet: „${St.current(quests, ready).title}“ ist erfüllt.${A.inPort(P) ? ' Besuch die Person!' : ' Flieg in den Hafen.'}</p>`;
    if (!Object.keys(quests.active).length && St.PLACES.some((p) => St.status(quests, P, p) === 'offer'))
      return `<p class="dim">In der Stadt hat jemand ein Anliegen. ${A.inPort(P) ? 'Klick im Turmviertel auf eine Person oder öffne die Aufträge.' : 'Flieg in den Hafen, um mit den Leuten zu sprechen.'}</p>`;
    return '';
  }

  function companion() {
    const box = $('pixel');
    if (G.over) { box.innerHTML = ''; return; }
    const warn = C.warning(G);
    let body;
    if (placing()) body = '<p>Wo soll unser Schiff starten? Tippe ein markiertes Hafenfeld an.</p>';
    else if (!human() && (acting || G.current !== me)) body = `<p>${actorName()} überlegt … ich behalte das im Auge.</p>`;
    else {
      const first = G.round === 1 && G.players[me].workers.every((w) => !w.used);
      body = `<p>${first ? C.INTRO : C.place(G, G.players[me])}</p>` +
        (news.length ? `<p class="dim">Neulich: ${news.join('<br>')}</p>` : '') +
        (warn ? `<p class="note warn">${warn}</p>` : '') +
        errands() +
        (tipShown ? `<p class="note tip">${tipShown}</p>` : '<button data-tip="1">Was soll ich tun?</button>');
    }
    if (pixelOpen) pixelSeen = warn;
    else if (!warn) pixelSeen = '';
    const alarm = !pixelOpen && warn;
    const label = pixelOpen ? 'Pixel ausblenden' : alarm ? `Pixel hat eine Warnung: ${warn}` : 'Pixel einblenden';
    box.classList.toggle('open', pixelOpen);
    box.innerHTML = (pixelOpen ? `<div class="card pixel"><h3>Pixel</h3>${body}</div>` : '') +
      `<button class="sprite${alarm && warn !== pixelSeen ? ' fresh' : ''}" data-peek="1" aria-expanded="${pixelOpen}" aria-label="${label}" title="${label}">${PIXEL_HEAD}${alarm ? '<b class="alarm">!</b>' : ''}</button>`;
  }

  /* Große Charakterkarte; jeder Platz erklärt sich in einer Sprechblase: beim Überfahren kurz, beim Antippen fest */
  function openCard(i) {
    const card = Card.sheet(G, i);
    modal(card.html, () => {}, 'wide', shut);
    const sheet = dlg.querySelector('.sheet'), pop = sheet.querySelector('.explain');
    let pinned = null;
    const show = (slot) => {
      pop.hidden = !slot;
      sheet.querySelectorAll('[data-info]').forEach((x) => x.classList.toggle('on', x === slot));
      if (!slot) return;
      pop.innerHTML = card.explain(+slot.dataset.info);
      /* unter den Platz, sonst darüber, sonst daneben; nie über die Karte hinaus, damit nichts scrollt */
      /* gemessen wird am Bildschirm, gesetzt in den Maßen der Karte: ein verkleinerter Dialog weicht davon ab */
      const box = sheet.getBoundingClientRect(), z = box.width / sheet.offsetWidth;
      const local = (b) => ({ left: (b.left - box.left) / z, right: (b.right - box.left) / z, top: (b.top - box.top) / z, bottom: (b.bottom - box.top) / z, width: b.width / z, height: b.height / z });
      const s = local(box), r = local(slot.getBoundingClientRect()), w = pop.offsetWidth, h = pop.offsetHeight;
      const clamp = (v, max) => Math.max(0, Math.min(max, v));
      const below = r.bottom + 10, above = r.top - h - 10;
      let x = clamp(r.left + r.width / 2 - w / 2, s.width - w), y = below;
      if (below + h > s.height) y = above;
      if (y < 0) {
        const right = r.right + 12;
        x = right + w <= s.width ? right : clamp(r.left - w - 12, s.width - w);
        y = clamp(r.top + r.height / 2 - h / 2, s.height - h);
      }
      pop.style.left = `${x}px`;
      pop.style.top = `${y}px`;
    };
    const slotOf = (e) => e.target.closest('[data-info]');
    sheet.onmouseover = (e) => { if (!pinned) show(slotOf(e)); };
    sheet.onmouseleave = () => { if (!pinned) show(null); };
    sheet.onclick = (e) => { const x = slotOf(e); pinned = x === pinned ? null : x; show(pinned); };
  }

  /* Nr. 39: erfüllte Aufträge am Knopf zählen; er leuchtet, wenn man sie jetzt abgeben kann */
  function errandMark() {
    const button = $('errands'), P = G.players[me];
    const n = G.over ? 0 : St.PLACES.filter((p) => St.status(quests, P, p) === 'ready').length;
    const now = n > 0 && human() && A.inPort(P);
    if (n) button.dataset.ready = n; else delete button.dataset.ready;
    button.classList.toggle('now', now);
    button.title = n ? `${n === 1 ? 'Ein Auftrag ist' : `${n} Aufträge sind`} erfüllt${now ? ', jetzt abgeben' : ''}` : 'Menschen der Stadt und ihre Anliegen';
    button.setAttribute('aria-label', n ? `Aufträge: ${button.title}` : 'Menschen der Stadt und ihre Anliegen');
  }

  /* Orte der Stadt mit Stand der Aufgaben */
  function questCard() {
    const P = G.players[me];
    const rows = St.PLACES.map((p) => {
      const st = St.status(quests, P, p);
      const mark = { offer: '❗', active: '⏳', ready: '✔', none: '💬' }[st];
      const info = st === 'active' || st === 'ready' ? `<small>${St.current(quests, p).title}: ${St.progress(quests, P, p).text}</small>` : '';
      return `<button class="opt" data-place="${p.id}"><b>${mark} ${p.icon} ${p.who}</b>${info}</button>`;
    }).join('');
    return `<div class="card"><h3>Aufträge <span class="dim">${Object.keys(quests.active).length}/${St.MAX_OPEN} offen</span></h3>${rows}</div>`;
  }

  /* Gespräch: Porträt links, Worte rechts, Antworten darunter; die Stadt bleibt sichtbar */
  function talk(p, words, replies, onClick) {
    const close = () => { dlg.close(); render(); };
    modal(`<div class="stage">${Card.portrait(p.id, true)}<div class="words"><h2>${p.who}</h2><div class="dim">${p.place}</div>${words}${replies && `<div class="replies">${replies}</div>`}</div></div>`, onClick, 'talk', close);
    dlg.style.setProperty('--who', Card.ring(p.id));
    dlg.querySelector('.replies button')?.focus();
  }

  function visit(id, said) {
    const p = St.byId(id), P = G.players[me];
    const st = St.status(quests, P, p), q = St.current(quests, p);
    const home = A.inPort(P), mine = !G.over && !G.pending && G.current === me && !busy && !blocked();
    if (!home) {                                          // ansprechen nur im Hafen; von unterwegs bloß der Überblick
      const task = st === 'active' || st === 'ready' ? `<div class="quest"><h3>${q.title}</h3><p class="dim">Stand: ${St.progress(quests, P, p).text}</p></div>` : '';
      return talk(p, `${task}<p class="note warn">Zum Sprechen muss dein Schiff im Hafen liegen.</p>`, '', () => {});
    }
    let drop = '', words = `<blockquote>„${said || p.greet}“</blockquote>`, replies = '';
    if (p.id === 'kai') words += `<blockquote>„${St.gossip(G, foes())}“</blockquote>`;
    else if (!q) words += '<p class="dim">Hier gibt es gerade nichts mehr zu tun.</p>';
    else {
      words += `<div class="quest"><h3>${q.title}</h3><p>${q.story}</p><div class="dim">Belohnung: ${St.rewardText(q.reward)}</div>`;
      if (q.need.give?.wood || q.need.give?.stone) words += '<div class="dim">Das Material bleibt hier, es geht nicht ins Stadtlager.</div>';
      if (st === 'offer' && St.full(quests)) {
        words += `<p class="note warn">Du hast schon ${St.MAX_OPEN} offene Aufträge. Lege einen ab, sein Fortschritt verfällt dabei.</p>`;
        replies += St.PLACES.filter((x) => x.id in quests.active)
          .map((x) => `<button data-q="drop" data-drop="${x.id}" class="danger">Ablegen: „${St.current(quests, x).title}“ (${x.who})</button>`).join('');
      } else if (st === 'offer') replies += '<button data-q="accept" class="primary">Ich helfe.</button>';
      else {
        drop = `<button data-q="drop" data-drop="${p.id}" class="danger">Auftrag ablegen</button>`;
        words += `<p>Stand: ${St.progress(quests, P, p).text}</p>`;
        if (st === 'ready') {
          if (mine) replies += '<button data-q="done" class="primary">Hier, ich habe es erledigt. (Abgeben)</button>';
          else words += '<p class="note warn">Bereit! Zum Abgeben musst du am Zug sein.</p>';
        }
      }
      words += '</div>';
    }
    talk(p, words, replies + '<button data-q="close">Weiterziehen</button>' + drop, (b) => {
      if (b.dataset.q === 'accept') { St.accept(quests, P, p); visit(id); render(); }
      else if (b.dataset.q === 'drop') { St.drop(quests, St.byId(b.dataset.drop)); visit(id); render(); }
      else if (b.dataset.q === 'done') {
        const done = St.complete(quests, P, p, A.inPort(P));
        if (done) { A.log(G, `${p.icon} ${p.who}: „${done.title}“ erfüllt (${St.rewardText(done.reward)}).`); send(); }
        visit(id, done && done.done); render(); tally().then(render);
      } else { dlg.close(); render(); }
    });
  }

  /* Welches Stadtfeld liegt unter der Maus? slot -1 = Turm, sonst Richtung wie in A.DIRS */
  const BUILT_ACTIONS = { handel: ['request', 'cannon', 'hold', 'harpoon', 'swap', 'market', 'steal', 'pickup'], taverne: ['request', 'hire', 'replace', 'staff', 'bribe'], rat: ['request', 'track'], denkmal: ['request'] };
  const REFRESH_LABEL = { free: 'kostenlos (Forschung)', gold: '1 Gold', lore: '1 Wissen' };
  const refreshButtons = () => (A.refreshOptions(G, me).length ? '<button class="opt" data-new="1"><b>🔁 Auslage der Taverne erneuern</b><small>Lauter neue Gesichter, kostet keinen Arbeiter. Die Zahlart wählst du danach.</small></button>' : '');
  /* Alle Zahlarten einer Einflussleiste zu einem Knopf zusammenfassen: erst die Sache wählen, dann womit man zahlt */
  function byTrack(list) {
    return list.flatMap((o) => {
      const [kind, id, pay] = o.id.split(':');
      if (kind !== 'track' || !pay) return [o];
      const all = list.filter((x) => x.id.startsWith(`track:${id}:`));
      if (all[0] !== o) return [];
      const ok = all.some((x) => x.ok), shared = o.missing.filter((m) => all.every((x) => x.missing.includes(m)));
      const own = all.map((x) => x.missing.filter((m) => !shared.includes(m)).join(', ')).filter(Boolean).join(' oder ');
      const cost = all.map((x) => x.cost).join(' oder ');
      return [{ id: 'track:' + id, label: `Einfluss: ${A.TRACKS[id]}`, cost, detail: cost + o.detail.slice(o.cost.length), swing: o.swing, scores: o.scores,
        missing: ok ? [] : [...shared, own].filter(Boolean), ok, off: all.every((x) => x.off) }];
    });
  }
  /* Stadtaktionen samt denen ohne Arbeiter. Ein Gutschein gilt für alles seiner Art und braucht keinen Arbeiter;
     ohne freien Stadtarbeiter (worker leer) bleibt nur, was ohne ihn geht. */
  function cityList(worker) {
    const P = G.players[me], w = P.workers[worker];
    const covered = Object.entries(A.VOUCHERS).filter(([id]) => P.vouchers[id]).flatMap(([, v]) => v.kinds);
    const base = w?.city === undefined ? [] : A.cityOptions(G, me, w.city, w.kind).filter((o) => !covered.includes(o.id.split(':')[0]));
    const free = A.voucherOptions(G, me).map((o) => ({ ...o, detail: `${o.detail} · 🎟️ mit Gutschein, ohne Arbeiter` }));
    const extra = A.extraOptions(G, me).filter((o) => base.length || o.ok);
    return byTrack(byFace([...base, ...free, ...extra]));
  }
  /* Nr. 52: was eine Einfluss-Stufe in der Endwertung ändert, als eigene Zeile */
  const swingLine = (o) => (o.swing ? `<small class="swing${o.scores ? ' on' : ''}">🏁 Endwertung: ${o.swing}</small>` : '');
  const optionButton = (o) => `<button class="opt" data-c="${o.id}" ${o.voucher && o.id !== 'pickup' ? 'data-voucher="1"' : ''} ${o.ok ? '' : 'disabled'}><b>${o.label}</b>${swingLine(o)}<small>${o.detail}</small>${lacking(o)}</button>`;
  /* Ein Klick auf eine Stadtaktion: gleich ausführen oder erst nachfragen */
  function choose(id, worker, voucher) {
    const [kind, arg] = id.split(':');
    if (kind === 'replace') { replacing = { i: +arg, worker, voucher }; return render(); }
    if (kind === 'track' && id.split(':').length === 2) return askTrack(arg, worker);
    if (kind === 'pickup') return askPickup();
    if (kind === 'bribe') return doAct({ type: 'bribe', id });
    if (kind === 'reload') return doAct({ type: 'reload', id });
    return doAct(voucher ? { type: 'voucher', id } : { type: 'city', worker, id });
  }
  /* Womit zahlen? Gefragt wird auch bei nur einer Möglichkeit, damit nichts aus Versehen ausgegeben wird */
  function askChoice(title, text, list, pick) {
    const P = G.players[me];
    modal(`<h2>${title}</h2><p class="dim">${text}<br>Du hast 🪙${P.gold} · 📘${P.lore}</p><div class="replies">${list.map((o, n) =>
      `<button class="opt" data-n="${n}" ${o.ok ? '' : 'disabled'}><b>${o.label}</b>${o.note ? `<small>${o.note}</small>` : ''}</button>`).join('')}</div>`,
      (b) => { if (b.dataset.n === undefined) return; dlg.close(); pick(list[+b.dataset.n]); }, 'talk', shut);
  }
  function askTrack(id, worker) {
    const list = A.cityOptions(G, me, G.players[me].workers[worker].city).filter((o) => o.id.startsWith(`track:${id}:`));
    askChoice(`Einfluss: ${A.TRACKS[id]}`, `${swingLine(list[0])}${list[0].detail.slice(list[0].cost.length + 3)}`,
      list.map((o) => ({ id: o.id, ok: o.ok, label: `Mit ${o.label.split(' mit ')[1]}`, note: o.ok ? '' : lack(o) })),
      (o) => doAct({ type: 'city', worker, id: o.id }));
  }
  function askRefresh() {
    const able = A.refreshOptions(G, me), P = G.players[me];
    const ways = P.tracks.forschung >= 2 ? ['free', 'gold', 'lore'] : ['gold', 'lore'];
    askChoice('Auslage erneuern', 'Womit zahlst du?',
      ways.map((how) => ({ how, ok: able.includes(how), label: REFRESH_LABEL[how], note: able.includes(how) ? '' : how === 'free' ? 'Diese Runde schon genutzt' : 'Reicht nicht' })),
      (o) => doAct({ type: 'refresh', pay: o.how }));
  }
  /* Nr. 25: selbst wählen, was das Flugschiff mitnimmt */
  function askPickup() {
    const P = G.players[me], got = { wood: 0, stone: 0, towed: 0 };
    const max = { wood: P.cargo.wood, stone: P.cargo.stone, towed: P.towed.length };
    const rows = [['wood', '🌲 Holz'], ['stone', '⛰️ Stein'], ['towed', '⬡ Bruchstück']].filter(([k]) => max[k]);
    const page = (focus) => {
      modal(`<h2>Was soll abgeholt werden?</h2><p class="dim">${A.PICKUP_FEE} Gold je Lieferung, einmal je Runde.</p>
        ${rows.map(([k, name]) => `<div class="pickrow"><span>${name}: <b>${got[k]}</b> von ${max[k]}</span>
          <button class="pill" data-k="${k}" data-d="-1" ${got[k] ? '' : 'disabled'} aria-label="${name} weniger">−</button>
          <button class="pill" data-k="${k}" data-d="1" ${got[k] < max[k] ? '' : 'disabled'} aria-label="${name} mehr">+</button></div>`).join('')}
        ${foot({ main: `<button class="primary" data-ok="1" ${got.wood + got.stone + got.towed ? '' : 'disabled'}>Abholen lassen (${A.PICKUP_FEE} Gold)</button>` })}`, (b) => {
        if (b.dataset.ok) { dlg.close(); return doAct({ type: 'pickup', ...got }); }
        if (!b.dataset.k) return;
        got[b.dataset.k] += +b.dataset.d;
        page(`[data-k="${b.dataset.k}"][data-d="${b.dataset.d}"]`);
      }, 'talk', shut);
      dlg.querySelector(focus || '.none')?.focus();
    };
    page();
  }
  function cityAt(e) {
    if (!G) return null;
    const m = mouse(e);
    for (const x of St.PLACES) {                                    // die Figur selbst: direkt ansprechen
      if (near(m, view.folk(slotOf(x))) < 0.3) return { slot: slotOf(x), pub: A.pubAt(G, slotOf(x)), place: x, person: true };
    }
    let found = null, bd = 0.8;
    for (const p of A.ALL.filter(A.isCity)) {
      const slot = A.DIRS.findIndex((d) => d[0] === p.q && d[1] === p.r);
      for (const y of slot < 0 ? [1, 2.5, 3.6] : [0.36, 1.1]) {
        const d = near(m, view.point(p, y));
        /* im Turm wohnt die Archivarin, bis der Regierungssitz steht; der Platz ohne Haus und Bewohner reagiert nicht */
        const place = slot === -1 && G.built.rat ? St.byId('rat') : St.PLACES.find((x) => slotOf(x) === slot);
        if (d < bd && (A.pubAt(G, slot) || place)) { bd = d; found = { slot, pub: A.pubAt(G, slot), place }; }
      }
    }
    return found;
  }
  /* Die Stadt geht vor; ein Flugziel nur, wenn man seine Mitte genau trifft (es liegt im Äther davor) */
  function cityOver(e) {
    const spot = cityAt(e);
    if (!spot || spot.person) return spot;              // eine angeklickte Figur geht immer vor
    if (!view.town() && human() && sel !== null) { const { p, bd } = markAt(e); if (p && bd < 0.35) return null; }
    return spot;
  }
  function cityText(spot) {
    const who = spot.place ? `${spot.place.icon} ${spot.place.who}` : '';
    const talk = A.inPort(G.players[me]) ? 'Klicken zum Besuchen' : 'nur vom Hafen aus ansprechbar';
    if (spot.person || !spot.pub) return `${who}\n${spot.place.place}\n${talk}`;
    const b = A.PUBLIC[spot.pub];
    if (G.built[spot.pub]) return `${b.name}\n${b.text}\nKlicken zum Betreten`;
    const c = A.publicCost(G, spot.pub), needs = A.publicNeeds(G, spot.pub);
    return `${b.name} (noch nicht errichtet)${needs.length ? `\nVorher nötig: ${needs.join(', ')}` : ''}\nKosten aus dem Stadtlager: ${c.wood} Holz, ${c.stone} Stein\n${who}: ${talk}`;
  }
  /* Errichtetes Gebäude: seine Stadtaktionen, dazu die Person davor */
  function enter(spot) {
    const b = A.PUBLIC[spot.pub], P = G.players[me];
    const able = human() ? A.workersFor(G, me, 'city') : [];
    const worker = able.includes(sel) ? sel : able[0];
    const list = !human() ? [] : cityList(worker)
      .filter((o) => { const [kind, arg] = o.id.split(':'); return BUILT_ACTIONS[spot.pub].includes(kind) && (kind !== 'request' || arg === spot.pub); });
    const body = list.map(optionButton).join('') ||
      `<p class="dim">${worker === undefined ? 'Dafür brauchst du gerade einen freien Arbeiter für die Stadt.' : 'Hier gibt es gerade nichts zu tun. Ein neuer Auftrag hängt in der nächsten Runde aus.'}</p>`;
    const person = spot.place ? `<button data-visit="${spot.place.id}">${spot.place.who} ansprechen</button>` : '';
    const act = (btn) => {
      dlg.close();
      if (btn.dataset.c) choose(btn.dataset.c, worker, !!btn.dataset.voucher);
      else if (btn.dataset.new) askRefresh();
      else if (btn.dataset.visit) visit(btn.dataset.visit);
    };
    const fresh = spot.pub === 'taverne' && human() ? refreshButtons() : '';
    const replies = `${body}${fresh}${person}`;
    if (spot.place) talk({ ...spot.place, who: b.name, place: b.text }, '', replies, act);
    else modal(`<h2>${b.name}</h2><p class="dim">${b.text}</p><div class="replies">${replies}</div>`, act, 'talk', shut);
  }
  function openCity(spot) {
    if (!spot.person && spot.pub && G.built[spot.pub]) enter(spot);
    else if (spot.place) visit(spot.place.id);
  }

  /* Ernten, Entern und Kämpfen auch als Knopf, nicht nur per Klick auf die Karte */
  function targetButtons(P) {
    const list = marks();
    if (!list.length) return `<div class="note">${{
      harvest: A.cargoFree(P) ? 'Keine bewachsene Insel direkt neben dir auf deiner Ebene. Erst hinfliegen.' : 'Der Frachtraum ist voll. Flieg in den Hafen.',
      board: 'Hier gibt es nichts zu entern: kahle Insel nebenan, freie Harpune und genug Stärke nötig.',
      fight: 'Kein Gegner direkt neben dir.',
      intercept: 'Nichts abzufangen: Die Insel muss beim nächsten Wind die Stadt treffen, neben dir liegen, und Arbeiterwert (ohne Werkstätten) + Kanonen müssen Wucht + 1 erreichen.' }[mode]}</div>`;
    return list.map((t) => {
      const d = [t.q - P.q, t.r - P.r];
      const where = t.land ? `Anflug, ${t.land.cost} ${t.land.cost > 1 ? 'Schritte' : 'Schritt'}` : A.DIR_NAMES[A.DIRS.findIndex((x) => x[0] === d[0] && x[1] === d[1])];
      const isl = G.islands.find((i) => i.q === t.q && i.r === t.r);
      const what = mode === 'harvest' ? `${isl.type === 'wood' ? 'Waldinsel' : 'Felsinsel'} abernten`
        : mode === 'board' ? `Bruchstück ⬡${isl.resist} entern`
        : mode === 'intercept' ? `Insel abfangen (Wucht ${t.force}, ${t.owner === null ? 'zielt auf die Stadtgebäude' : t.owner === me ? 'zielt auf dein Viertel' : 'zielt auf das Viertel von ' + G.players[t.owner].name})`
        : `${t.type === 'ship' ? G.players[t.index].name : G.beasts.find((b) => b.q === t.q && b.r === t.r).name} ${t.land ? 'anfliegen und ' : ''}angreifen`;
      let odds = '';
      if (mode === 'fight') {
        const p = C.preview(G, t, A.fightValue(P.workers[sel]));
        odds = `<div class="note odds ${p.chance >= 66 ? 'ok' : p.chance >= 40 ? 'warn' : 'bad'}"><b>${p.chance} %</b> <span>${p.strength}</span>
          <span>Sieg: ${p.win}</span><span>Niederlage: ${p.lose}</span></div>`;
      }
      return `<button class="opt${list.length === 1 ? ' primary' : ''}" data-t="${t.q},${t.r}"><b>▶ ${what} (${where})</b></button>${odds}`;
    }).join('');
  }

  const SWAP_HINT = 'Mit Tausch im Handelshaus bezahlbar';
  /* Überall derselbe Wortlaut: „Fehlt: …“, oder warum es gar nicht geht */
  const lack = (o) => (o.missing[0].startsWith('nicht möglich') ? '' : 'Fehlt: ') + o.missing.join(', ').replace(/nicht möglich: /g, (m, at) => (at ? '' : 'Nicht möglich: '));
  const lacking = (o) => (o.ok ? '' : `<small class="bad">${lack(o)}</small>${o.swap ? `<small>⚖️ ${SWAP_HINT}</small>` : ''}`);

  /* Bester freier Stadtwert, sonst der beste überhaupt */
  function cityValue(i) {
    const all = G.players[i].workers.filter((w) => w.city !== undefined);
    const free = all.filter((w) => !w.used);
    return Math.max(...(free.length ? free : all).map((w) => w.city));
  }

  const price = (c) => [['wood', '🌲'], ['stone', '⛰️'], ['lore', '📘']].filter(([k]) => c[k]).map(([k, icon]) => `${icon}${c[k]}`).join(' ') || 'gratis';

  /* Stadtausbau wie am Spieltisch: Stadtlager, die Plättchen mit ihrem Preis und wer sich was leisten kann */
  function townBoard() {
    const options = G.players.map((_, i) => A.cityOptions(G, i, cityValue(i)));
    const need = (i, id) => options[i].find((o) => o.id === id);
    const plates = Object.entries(A.PUBLIC).map(([id, b]) => {
      const built = G.built[id], broken = G.broken[id], o = !built && need(me, 'public:' + id);
      const c = A.publicCost(G, id), short = { wood: Math.max(0, c.wood - G.warehouse.wood), stone: Math.max(0, c.stone - G.warehouse.stone) };
      const needs = built ? [] : A.publicNeeds(G, id), locked = needs.length;
      const state = broken ? '⚠️ beschädigt' : built ? '✅ steht' : locked ? (id === 'denkmal' ? '🔒 als Letztes' : '🔒 nicht als Erstes') : o.ok ? '<span class="ok-text">🔨 jetzt baubar!</span>' : `Fehlt: ${price(short)}`;
      return `<div class="plate ${broken ? 'broken' : built ? 'built' : o.ok ? 'ready' : ''}" title="${b.text}${locked ? `. Vorher nötig: ${needs.join(', ')}` : ''}"><b>${b.name}</b><span class="price">${price(c)}</span>${state}</div>`;
    }).join('');
    const can = (i, id) => {
      const o = need(i, 'build:' + id);
      return o.ok ? '<span class="ok-text">✓ kann bauen</span>' : lack(o);
    };
    const rows = Object.entries(A.BUILDINGS).map(([id, b]) => `<tr title="${b.text}"><th scope="row">${b.name}<br><span class="price">${price(A.buildCost(G.players[me], id, cityValue(me)))}</span><div class="dim effect">${b.text}</div></th>
      <td>Du: ${can(me, id)}${foes().map((i) => `<br><span class="dim">${nameOf(i)}: ${can(i, id)}</span>`).join('')}</td></tr>`).join('');
    const orders = G.orders.map((o, n) => `<tr><th scope="row"><span class="price">${price(o)}</span><br>${o.name}</th>
      <td>+${o.fame} ⭐ +${o.gold} 🪙 +1 🚩<br>Du: ${need(me, 'order:' + n).ok ? '<span class="ok-text">✓ kann liefern</span>' : lack(need(me, 'order:' + n))}</td></tr>`).join('');
    const store = `<div class="plates-city">${plates}</div>${Card.depot(G.warehouse, 'Im Stadtlager', 'im Stadtlager')}`;
    return {
      small: `<div class="card town" data-town="1" role="button" tabindex="0" title="Anklicken: große Ansicht"><h3>Stadtausbau</h3>${store}</div>`,
      sheet: `<div class="sheet townsheet"><h2>Stadtausbau</h2>${store}<div class="cols">
        <div><h4>Ins Stadtlager liefern</h4><div class="dim">Stadtaktion, Reiter „Arbeit“. Nur diese Lieferungen füllen das Stadtlager. Tagwerk geht in dein eigenes Lager, was du für Aufträge von Personen und Gebäuden abgibst, ist verbraucht. Fähnchen: du ${G.flags[me]}, ${foes().map((i) => `${nameOf(i)} ${G.flags[i]}`).join(', ')}. Jedes bringt beim nächsten öffentlichen Bau den Lohn noch einmal.</div>
        <table class="table"><tbody>${orders}</tbody></table></div>
        <div><h4>Dein Viertel (dein Preis)</h4><table class="table"><tbody>${rows}</tbody></table></div></div></div>` };
  }

  /* Wie die Charakterkarte: klein am Rand, ein Klick öffnet die große Ansicht */
  function renderTown() { if (G) $('town').innerHTML = townBoard().small; }
  function openTown() { if (G) modal(townBoard().sheet, () => {}, 'wide', shut); }
  $('town').addEventListener('click', (e) => { if (e.target.closest('[data-town]')) openTown(); });
  $('town').addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-town]')) { e.preventDefault(); openTown(); }
  });
  $('townbtn').onclick = openTown;

  /* Ausführliche Windbeschreibung, am Handy steht oben nur die Kurzform */
  function openWind() {
    if (!G) return;
    const [low, mid, high] = G.wind.moves;
    modal(`<h2>Nächster Wind</h2><p><b>${G.wind.name}</b> nach <b>${A.DIR_NAMES[G.wind.dir]}</b></p><p>So viele Felder treiben die Inseln:<br>Oben ${high} · Mitte ${mid} · Unten ${low}</p>`, shut, 'report', shut);
  }
  $('wind').onclick = openWind;
  $('wind').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openWind(); } });

  /* Feste Tabelle aller Stadtaktionen, gerechnet mit dem besten freien Stadtarbeiter */
  function showCosts(want = tab) {
    const P = G.players[me];
    const value = cityValue(me);
    const groups = groupsOf(byTrack(byFace([...A.cityOptions(G, me, value), ...A.extraOptions(G, me)])), true), open = openGroup(groups, want);
    const rows = open.list.map((o) => `<tr class="${o.ok ? 'ok' : ''}"><th scope="row">${o.label}</th><td>${o.cost}</td><td>${o.ok ? '✅ bezahlbar' : `${lack(o)}${o.swap ? `<br>⚖️ ${SWAP_HINT}` : ''}`}</td></tr>`).join('');
    modal(`<h2>Kostenübersicht</h2><p class="dim">Lager: 🌲${P.stock.wood} ⛰️${P.stock.stone} · 🪙${P.gold} · 📘${P.lore} · Stadtlager: 🌲${G.warehouse.wood} ⛰️${G.warehouse.stone}<br>Gerechnet mit Stadtwert ${value} (ab 3 spart er beim Bauen 1 Material).</p>
      ${tabBar(groups, open)}
      <table class="table"><thead><tr><th>Aktion</th><th>Kosten</th><th>Stand</th></tr></thead><tbody>${rows}</tbody></table>`,
      (b) => { if (b.dataset.tab) { showCosts(b.dataset.tab); dlg.querySelector('[aria-selected="true"]').focus(); } }, 'report costs', shut);
  }

  /* Spielstand samt Verlauf als Text, zum Weitergeben an eine KI (auch am Tablet ohne Entwicklertools) */
  function exportText() {
    const state = A.copy(G);
    delete state.log;
    return [
      `Aethercore, Export vom ${new Date().toLocaleString('de-DE')}. Runde ${G.round} von ${A.lastRound(G)}${G.over ? ', Partie beendet' : ''}.`,
      `Spieler: ${G.players.map((p, i) => `${p.name} (${isAI(i) ? 'KI' : 'Mensch'}), ${A.score(G, i).total} Punkte`).join('; ')}.`,
      '', '## Verlauf (Zeilen mit · sind einzelne Einsätze: Feld q,r auf dem Sechseckplan)', ...(G.history || G.log),
      '', '## Spielstand (JSON)', JSON.stringify({ spiel: state, auftraege: quests }),
    ].join('\n');
  }
  function showExport(back = shut) {
    const text = exportText(), name = `aethercore-runde-${G.round}.txt`;
    const file = new File([text], name, { type: 'text/plain' });
    const share = navigator.canShare?.({ files: [file] });
    modal(`<h2>Export</h2><p class="dim">Spielstand und ganzer Verlauf. Kopiere den Text oder speichere die Datei und gib sie einer KI.</p>
      <label class="field">Spielstand<textarea readonly rows="10">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</textarea></label>
      ${foot({ more: `<button data-x="save">💾 Datei speichern</button>${share ? '<button data-x="share">📤 Teilen</button>' : ''}`, main: '<button data-x="copy" class="primary">📋 Kopieren</button>' })}`, async (b) => {
      const how = b.dataset.x;
      if (how === 'share') return navigator.share({ files: [file] }).catch(() => {});
      if (how === 'save') {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(file);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        return;
      }
      /* die Zwischenablage gibt es nur über https oder localhost, sonst der alte Weg */
      const box = dlg.querySelector('textarea');
      try { await navigator.clipboard.writeText(text); } catch { box.select(); if (!document.execCommand('copy')) return; }
      b.textContent = '✅ Kopiert';
    }, 'report', back);
  }

  /* Einfluss aller Spieler: drei Leisten, je Spieler ein Stein. Reine Ansicht, gekauft wird über die Stadtaktion */
  function showInfluence() {
    const seats = [me, ...foes()], who = (i) => (i === me ? 'Du' : nameOf(i));
    const points = Object.fromEntries(seats.map((i) => [i, A.score(G, i).parts]));
    const stone = (i) => `<i class="stone${i === me ? ' own' : ''}" style="--who:${A.heroOf(G.players[i]).color}" aria-hidden="true">${nameOf(i)[0]}</i>`;
    const tracks = Object.entries(A.TRACKS).map(([id, name]) => {
      const steps = Array.from({ length: A.MAX_LEVEL + 1 }, (_, n) => {
        const here = seats.filter((i) => G.players[i].tracks[id] === n);
        const inner = `<small>${n}</small><span>${here.map(stone).join('')}</span>`;
        return n ? `<button data-track="${id}" data-level="${n}" aria-pressed="false" aria-label="${name}, Stufe ${n}${here.length ? ': ' + here.map(who).join(', ') : ''}">${inner}</button>` : `<div>${inner}</div>`;
      }).join('');
      return `<section><h4>${INFLUENCE[id]} ${name}</h4><div class="track">${steps}</div>
        <p class="standing">${seats.map((i) => `<span>${stone(i)} ${who(i)}: Stufe ${G.players[i].tracks[id]} · <b>${points[i][name]} P.</b></span>`).join('')}</p></section>`;
    }).join('');
    const rule = seats.length > 2 ? A.TRIO_TEXT : `höhere Stufe ${A.CONTEST}, Gleichstand je ${A.CONTEST / 2}`;
    modal(`<div class="influence"><h2>Einfluss</h2>
      <p>Punkte (P.), wenn jetzt Schluss wäre: ${rule}. Stufe 0 bringt nie Punkte.</p>
      ${G.built.rat ? '' : '<p class="dim">🏛️ Der Regierungssitz steht noch nicht. Erst mit ihm lässt sich Einfluss als Stadtaktion kaufen.</p>'}
      ${tracks}<p class="effect" role="status">Tippe auf eine Stufe, um zu sehen, was sie bringt.</p></div>`, (b) => {
      const { track, level } = b.dataset;
      if (!track) return;
      dlg.querySelectorAll('[data-track]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      dlg.querySelector('.effect').innerHTML = `<b>${A.TRACKS[track]}, Stufe ${level}:</b> ${A.LEVEL_TEXT[track][level - 1]}`;
    }, 'report', shut);
  }

  /* Endwertung, wie sie jetzt ausfiele, für alle mit Rechenweg */
  function showScore() {
    const s = [me, ...foes()].map((i) => A.score(G, i));
    const rows = Object.keys(s[0].parts).map((k) => `<tr><th scope="row">${k}</th>${s.map((x) => `<td><b>${x.parts[k]}</b><br><span class="dim">${x.how[k]}</span></td>`).join('')}</tr>`).join('');
    modal(`<h2>Punktestand</h2><p>Gewonnen hat, wer am Ende die meisten Punkte hat.</p>
      <table class="table"><thead><tr><th></th><th>Du</th>${foes().map((i) => `<th>${nameOf(i)}</th>`).join('')}</tr></thead><tbody>${rows}<tr><th scope="row">Gesamt</th>${s.map((x) => `<td><b>${x.total}</b></td>`).join('')}</tr></tbody></table>`, shut, 'report', shut);
  }

  const TABS = [['bauen', 'Bauen', ['build', 'repair', 'reload', 'public']], ['liefern', 'Arbeit', ['work', 'order', 'request']],
    ['handel', 'Handel', ['cannon', 'hold', 'harpoon', 'swap', 'market', 'steal', 'pickup']], ['leute', 'Leute', ['hire', 'replace', 'staff', 'bribe']], ['einfluss', 'Einfluss', ['track']]];
  let tab = null, folded = false;                          // Nr. 40: Liste eingeklappt, die Reiter bleiben stehen
  /* Stadtaktionen je Reiter, in der Aktionsleiste und in der Kostenübersicht gleich. Die Zahl sagt, wie viel dort gerade geht.
     Nr. 30: In der Aktionsleiste fehlt ein Reiter, in dem gar nichts möglich ist (zu teuer zählt nicht).
     Die Kostenübersicht behält alle (all), damit man sieht, was ein Gebäude freischaltet. */
  const groupsOf = (opts, all) => TABS.map(([id, name, kinds]) => ({ id, name, list: opts.filter((o) => kinds.includes(o.id.split(':')[0])) }))
    .filter((g) => g.list.length && (all || g.list.some((o) => !o.off || o.voucher)));
  const openGroup = (groups, want) => groups.find((g) => g.id === want) || groups.find((g) => g.list.some((o) => o.ok)) || groups[0];
  const tabBar = (groups, open) => `<div class="tabs" role="tablist">${groups.map((g) => {
    const n = g.list.filter((o) => o.ok).length;
    const ticket = g.list.some((o) => o.voucher && o.ok) ? '🎟️ ' : '';
    return `<button role="tab" data-tab="${g.id}" aria-selected="${g === open}" class="pill ${g === open ? 'on' : ''}">${ticket}${g.name}${n ? ` <b>${n}</b>` : ''}</button>`;
  }).join('')}</div>`;

  /* Startebene als Umschalter. Beim Fliegen steckt die Ebene im Fliegen-Knopf (Maus) oder im Knopf am Ziel (Finger) */
  const levelBar = (label, on) => `<div class="bar modes levels"><span class="dim">${label}</span>${[2, 1, 0]
    .map((l) => `<button data-lv="${l}" class="pill ${on === l ? 'on' : ''}" aria-pressed="${on === l}">${A.LEVELS[l]}</button>`).join('')}</div>`;
  const coarse = () => matchMedia('(pointer: coarse)').matches;
  const levelSelect = () => `<select data-level class="on" aria-label="Zielebene" title="Zielebene: Tasten O, M und U, nochmal drücken für Auto">${[null, 2, 1, 0]
    .map((l) => `<option value="${l ?? ''}" ${forced === l ? 'selected' : ''}>${l === null ? 'Auto' : A.LEVELS[l]}</option>`).join('')}</select>`;
  function setLevel(level) {
    if (placing()) { const P = G.players[me]; A.place(G, me, P.q, P.r, level); return render(); }
    forced = level; arm(null); hideTip(); render();
  }

  function renderActions() {
    const box = $('actions'), P = G.players[me];
    if (G.over) { box.innerHTML = '<div class="card"><b>Partie beendet.</b></div>'; return; }
    if (online && !online.link.ready()) { box.innerHTML = '<div class="card">Keine Verbindung zum Spielraum, sie wird neu aufgebaut …</div>'; return; }
    if (placing()) { folded = false; box.innerHTML = `<div class="card start"><h3>Wähle deinen Startpunkt</h3><p class="dim">Tippe ein markiertes Hafenfeld an oder bleib, wo du bist.</p>${levelBar('Startebene', P.level)}<div class="bar"><button data-go="1" class="pill primary">Hier starten</button></div></div>`; return; }
    /* Nr. 35: die KI hat den eigenen Platz: sagen und den Rückweg anbieten */
    if (online && online.room.seats[me].kind === 'ai') { box.innerHTML = '<div class="card">🤖 Die KI spielt gerade für dich.<div class="bar"><button data-back="1" class="pill primary">Ich spiele wieder selbst</button></div></div>'; return; }
    const waitFor = online && !online.turn.includes(me) ? online.turn.filter((i) => !isAI(i)) : [];
    if (waitFor.length && !busy) {
      const [i] = waitFor;
      box.innerHTML = `<div class="card">${A.listText(waitFor.map(nameOf))} ${waitFor.length > 1 ? 'sind' : 'ist'} am Zug …<div class="bar"><button data-nudge="1" class="pill">📤 Bescheid geben</button>${online.room.seats[me].host && online.yieldAt[i] <= Date.now() ? `<button data-yield="${i}" class="pill">🤖 KI übernimmt</button>` : ''}${bell()}</div></div>`;
      return;
    }
    if (!human() && !acting && !G.pending && G.current === me) { box.innerHTML = '<div class="card">…</div>'; return; }
    if (!human()) {
      box.innerHTML = `<div class="card">${actorName()} ist am Zug …${busy && !G.pending ? `<div class="bar"><button data-fast="1" class="pill" ${fast ? 'disabled' : ''}>${online ? '⏩ Schneller zeigen' : 'Überspringen'}</button></div>` : ''}</div>`;
      return;
    }
    const usable = new Set([...A.workersFor(G, me, 'ether'), ...A.workersFor(G, me, 'city')]);
    if (!usable.has(sel)) sel = [...usable].sort((a, b) => (P.workers[b].kind === 'sailor') - (P.workers[a].kind === 'sailor'))[0] ?? null;
    const names = { hero: ['★', 'Anführer'], sailor: ['⚓', 'Matrose'], clerk: ['🏛', 'Angestellter'] };
    const ether = sel !== null && A.workersFor(G, me, 'ether').includes(sel);
    const city = sel !== null && A.workersFor(G, me, 'city').includes(sel);
    if (replacing && replaceOptions().length) { box.innerHTML = replacePanel(); return; }
    replacing = null;
    let html = '', aimed = false;               // aimed: ein einzelnes Ziel ist schon die Hauptaktion
    if (ether && A.canRide(G, me)) html += '<button class="opt" data-ride="1">🐉 <b>Letzte Fahrt</b><small>Einmal je Partie: alles auf einen Wurf</small></button>';
    if (ether) {
      const counts = { harvest: A.cargoFree(P) ? A.harvestable(G, me).length : 0, board: A.boardable(G, me, sel).length, fight: A.foes(G, me, sel).length, intercept: A.interceptable(G, me, sel).length };
      if (mode !== 'fly') { html += targetButtons(P); aimed = marks().length === 1; }
      /* nur zeigen, was gerade geht (und was gewählt ist) */
      html += '<div class="bar modes">' + [['fly', '✈ Fliegen'], ['harvest', '🌿 Ernten'], ['board', '🪝 Entern'], ['fight', '⚔ Kämpfen'], ['intercept', '🛡 Abfangen']]
        .filter(([m]) => m === 'fly' || m === mode || counts[m])
        .map(([m, t]) => {
          const b = `<button data-m="${m}" class="pill ${mode === m ? 'on' : ''}" aria-pressed="${mode === m}">${t}${counts[m] > 1 ? ` (${counts[m]})` : ''}</button>`;
          return m === 'fly' && mode === m && !coarse() ? `<span class="combo">${b}${levelSelect()}</span>` : b;
        }).join('') + '</div>';
    }
    const opts = cityList(city ? sel : undefined);          // ohne Stadtarbeiter nur Gutscheine und Aktionen ohne Arbeiter
    const groups = groupsOf(opts), open = openGroup(groups, tab);
    if (open) {
      const button = optionButton;
      const yes = open.list.filter((o) => o.ok), no = open.list.filter((o) => !o.ok);
      html += tabBar(groups, folded ? null : open);
      if (!folded) html += `<div class="choices">${yes.map(button).join('') || '<p class="note none">Hier geht gerade nichts.</p>'}${open.id === 'leute' ? refreshButtons() : ''}</div>` +
        (no.length ? `<details><summary>Noch nicht möglich (${no.length})</summary><div class="choices">${no.map(button).join('')}</div></details>` : '');
    }
    if (G.done.ether && G.done.city) html += '<div class="note">Beide Einsätze sind gemacht. Beende den Zug.</div>';
    else if (G.done.ether) html += '<div class="note">Im Äther warst du in diesem Zug. Jetzt noch ein Einsatz in der Stadt, oder beende den Zug.</div>';
    else if (G.done.city) html += '<div class="note">In der Stadt warst du in diesem Zug. Jetzt noch ein Einsatz im Äther, oder beende den Zug.</div>';
    else if (!A.workersFor(G, me, 'ether').length && usable.size)
      html += '<div class="note">Kein Arbeiter mehr für den Äther frei: Fliegen, Ernten, Entern und Kämpfen wieder nächste Runde.</div>';
    const lost = G.done.ether || G.done.city ? P.workers[A.idle(G, me)] : null;
    if (lost) html += `<div class="note">Beendest du jetzt den Zug, verfällt ${lost.name || (lost.kind === 'hero' ? 'dein Anführer' : 'ein Angestellter')} für diese Runde.</div>`;
    html += '<div class="bar">';
    P.workers.forEach((w, i) => {
      const val = w.kind === 'hero' ? `Äther ${w.ether}<br>Stadt ${w.city}` : (w.ether ?? w.city);
      const [icon, name] = names[w.kind];
      const skill = A.SKILLS[w.skill];
      html += `<button data-w="${i}" aria-pressed="${i === sel}" class="token ${i === sel ? 'on' : ''}${w.used && !usable.has(i) ? ' used' : ''}" title="${w.name || name}${skill ? `: ${skill.name}, ${A.skillText(w)}` : ''}" ${usable.has(i) ? '' : 'disabled'}><span>${icon}${skill ? skill.icon : ''}</span><small>${w.name || name}</small><b>${val}</b>${w.used ? `<em class="did">${A.again(P, w) ? '↻ noch 1×' : '✓ ' + w.did}</em>` : ''}</button>`;
    });
    html += '<i class="cut"></i>';                          // Handy: die Knöpfe zum Zug beginnen eine neue Reihe
    if (G.done.ether || G.done.city) html += `<button data-end="1" class="pill${aimed ? '' : ' primary'}">Zug beenden</button>`;
    if (past.length) html += '<button data-undo="1" class="pill" title="Rückgängig">↶ <span class="lbl">Rückgängig</span></button>';
    html += '<button data-pass="1" class="pill">Runde passen</button></div>';
    box.innerHTML = html;
  }

  function hint() {
    if (placing()) return '';                              // steht schon in der Tafel
    if (!human() || sel === null) return '';
    if (!A.workersFor(G, me, 'ether').includes(sel)) return 'Wähle unten eine Stadtaktion.';
    const both = A.workersFor(G, me, 'city').includes(sel) ? 'Im Hafen hat dein Anführer die Wahl: Äther oder Stadtaktion. ' : '';
    return both + { fly: coarse() ? 'Tippe auf Feld, Insel oder Bestie. Die Ebene wählst du am Ziel.' : `Zielebene: ${forced === null ? 'automatisch' : A.LEVELS[forced]} (Tasten O, M, U). Klick auf Feld, Insel oder Bestie.`,
      harvest: 'Ernten: bewachsene Insel direkt neben dir auf derselben Ebene.',
      board: 'Entern: kahle Insel neben dir, Arbeiterwert mindestens so hoch wie ihr Widerstand ⬡ (Enterspezialist +2).',
      fight: A.raids(G, me, sel).length ? 'Kämpfen: Du liegst weit zurück und darfst den Führenden in einem Einsatz anfliegen und angreifen.' : 'Kämpfen: Bestie oder Rivalenschiff auf einem Nachbarfeld.',
      intercept: 'Abfangen: eine Insel neben dir zerschießen, die sonst beim nächsten Wind die Stadt trifft. Bringt ' + A.RESCUE_FAME + ' Ruf und 1 Fähnchen.' }[mode];
  }

  /* Einblendungen über dem Spielfeld: immer nur eine, nacheinander. Klick darauf überspringt die Wartezeit. */
  let skip = () => {};
  let fast = false;                                        // Überspringen: bis zum eigenen Zug ohne Pausen
  const wait = (ms) => new Promise((done) => { const t = setTimeout(done, fast ? 30 : ms); skip = () => { clearTimeout(t); done(); }; });
  $('news').addEventListener('click', () => skip());
  /* Text zeigen und lesen lassen, dann ggf. act ausführen und hold lang zusehen, dann ausblenden */
  async function say(text, act, hold) {
    const game = G, el = document.createElement('div');
    el.textContent = text;
    $('news').replaceChildren(el);
    await wait(Math.min(5000, 1800 + text.length * 30));
    if (game !== G) return false;
    el.classList.add('out');
    await new Promise((done) => setTimeout(done, fast ? 0 : 700));
    el.remove();
    if (act && game === G) { act(); await wait(hold); }      // freie Sicht, während sich etwas bewegt
    return game === G;
  }
  /* Wertung: was sich bei dir geändert hat, wird eingeblendet und hoch- oder heruntergezählt */
  let shown = null;
  const SCORES = [['fame', '⭐', 'Ruf'], ['gold', '🪙', 'Gold'], ['lore', '📘', 'Wissen']];
  const INFLUENCE = { militaer: '⚔️', wirtschaft: '💰', forschung: '🔬' };
  const GOODS = [['cargoWood', '🌲', 'Holz an Bord'], ['cargoStone', '⛰️', 'Stein an Bord'], ['stockWood', '🌲', 'Holz im Lager'], ['stockStone', '⛰️', 'Stein im Lager']];
  const scores = (P) => ({ fame: P.fame, gold: P.gold, lore: P.lore, ...P.tracks,
    cargoWood: P.cargo.wood, cargoStone: P.cargo.stone, stockWood: P.stock.wood, stockStone: P.stock.stone });
  async function tally() {
    const game = G, now = scores((staged || G).players[me]), was = shown;
    shown = now;
    if (!was) return true;
    const changed = [...GOODS, ...SCORES, ...Object.entries(A.TRACKS).map(([id, name]) => [id, INFLUENCE[id], 'Einfluss ' + name])]
      .filter(([k]) => now[k] !== was[k]);
    if (!changed.length) return true;
    const rows = changed.map(([k, icon, label]) => {
      const el = document.createElement('div'), d = now[k] - was[k];
      el.className = 'score ' + (d > 0 ? 'up' : 'down');
      el.innerHTML = `<span>${icon}</span><small>${label}</small><b>${was[k]}</b><em>${d > 0 ? '+' : '−'}${Math.abs(d)}</em>`;
      return { k, el, d };
    });
    const box = document.createElement('div');
    box.className = 'tally';
    box.append(...rows.map((x) => x.el));
    if (dlg.open) dlg.append(box); else $('news').replaceChildren(box);
    /* die Karte links behält den alten Stand, bis gezählt wird */
    const card = (pulse) => {
      const old = document.querySelector('#me [data-card]');
      if (!old) return;
      old.outerHTML = Card.small(G, me, !acting, shown);
      if (pulse) document.querySelector(`#me [data-card] [data-stat="${pulse}"]`)?.classList.add('counting');
    };
    shown = { ...now }; changed.forEach(([k]) => { shown[k] = was[k]; });
    card();
    const pause = (ms) => new Promise((done) => setTimeout(done, fast ? 10 : ms));
    const set = (row, v) => { shown[row.k] = v; row.el.querySelector('b').textContent = v; };
    /* Fracht wandert gleichzeitig (entladen: an Bord runter, Lager rauf), ein Plopp je Stück */
    const goods = rows.filter((x) => GOODS.some(([k]) => k === x.k));
    if (goods.length) {
      goods.forEach((x) => x.el.classList.add('on'));
      const most = Math.max(...goods.map((x) => Math.abs(x.d))), ms = Math.max(110, Math.min(300, 1200 / most));
      for (let n = 1; n <= most; n++) {
        await pause(ms);
        if (game !== G) return false;
        const moving = goods.filter((x) => n <= Math.abs(x.d));
        moving.forEach((x) => set(x, was[x.k] + n * Math.sign(x.d)));
        Snd.play(moving.some((x) => x.d > 0) ? 'pop' : 'popDown');
        card();
      }
      await pause(500);
    }
    for (const row of rows.filter((x) => !goods.includes(x))) {
      const { k, el, d } = row;
      if (game !== G) return false;
      el.classList.add('on');
      const kind = k in INFLUENCE ? 'influence' : k;
      Snd.play(d > 0 || kind === 'influence' ? kind : kind + 'Down');
      const step = Math.sign(d), ms = Math.max(60, Math.min(260, 900 / Math.abs(d)));
      for (let v = was[k] + step; ; v += step) {
        await pause(ms);
        if (game !== G) return false;
        set(row, v); card(k);
        if (v === now[k]) break;
      }
      await pause(700);
    }
    await wait(1400);
    box.classList.add('out');
    await pause(600);
    box.remove();
    return game === G;
  }
  /* Neue Protokollzeilen seit der letzten Vorführung */
  function unseen() {
    const n = Math.min((G.logged || 0) - told, G.log.length);
    told = G.logged || 0;
    return n > 0 ? G.log.slice(-n) : [];
  }
  /* Was eine Aktion bewirkt hat: erst sie selbst, dann (am Rundenende) Wind, Zusammenstöße, nächster Wind */
  async function play({ quiet, fallback, hit, raised, built } = {}) {
    const game = G, lines = unseen(), at = lines.findIndex((l) => l.startsWith('💨'));
    const own = (at < 0 ? lines : lines.slice(0, at)).filter((l) => !l.startsWith('—'));
    if (at >= 0) { staged = G.preWind; calmWind = true; }
    render();
    const text = quiet ? '' : own.join('\n') || fallback;
    if (text && !(await say(text))) return false;
    if (hit) { await cheer(hit); if (game !== G) return false; }   // erst jubeln, dann verteilen
    if (raised) { await announce(raised); if (game !== G) return false; }
    if (built) { await showBuilt(built); if (game !== G) return false; }
    if (!(await tally())) return false;
    if (at < 0) return true;
    if (!(await say(lines[at], () => { staged = null; blowing = true; render(); blowing = false; }, 6200))) return false;
    const hits = lines.slice(at + 1).filter((l) => !l.startsWith('—'));
    if (hits.length && !(await say(hits.join('\n')))) return false;
    if (!(await tally())) return false;
    render();
    return say(`🧭 Nächster Wind: ${G.wind.name} nach ${A.DIR_NAMES[G.wind.dir]}`, () => { calmWind = false; draw(); }, 2000);
  }

  /* Die Anliegen der Bewohner hängen an der Partie. Stände mit schon begonnenen Aufträgen behalten die alten */
  function seedQuests() {
    if (quests.seed === undefined && !Object.keys(quests.step).length && !Object.keys(quests.active).length) quests.seed = G.game;
  }
  function render() {
    if (!G) return;
    seedQuests();
    save();
    arm(null);
    $('round').innerHTML = `<span class="long">Runde </span><b>${G.round}</b>/${A.lastRound(G)}<span class="goal"> · ${A.inFinale(G) ? '🔔 Finale' : G.finale ? `Finale ab Runde ${G.finale}` : 'Ende: 3 Runden nach dem Denkmal'}</span>`;
    $('score').innerHTML = `🏆 <span class="lbl">Punkte</span> <b>${A.score(G, me).total}</b><span class="others">${foes().map((i) => ` : ${A.score(G, i).total}`).join('')}</span>`;
    const [low, mid, high] = G.wind.moves;
    const drift = [['O', high], ['M', mid], ['U', low]].filter(([, n]) => n).map(([l, n]) => l + n).join(' ');   // Handy: Ebenen ohne Drift fehlen
    $('wind').innerHTML = `💨 <span class="full">Nächster Wind: <b>${G.wind.name}</b> nach <b>${A.DIR_NAMES[G.wind.dir]}</b> <span class="dim">(Oben ${high} · Mitte ${mid} · Unten ${low})</span></span><span class="brief"><b>${['O', 'NO', 'NW', 'W', 'SW', 'SO'][G.wind.dir]}</b> ${drift}</span>`;
    $('wind').setAttribute('aria-label', `Nächster Wind: ${G.wind.name} nach ${A.DIR_NAMES[G.wind.dir]}. Anklicken für die Beschreibung`);
    $('me').innerHTML = Card.small(G, me, !acting, shown);
    $('rival').innerHTML = foes().map((i) => Card.small(G, i, acting && i === (G.current !== me ? G.current : mover))).join('');
    $('hud').classList.toggle('trio', G.players.length > 2);
    $('people').innerHTML = questCard();
    renderTown();
    renderActions();
    errandMark();
    companion();
    $('log').innerHTML = [...G.log].reverse().map((l) => `<div>${l}</div>`).join('');
    $('hint').textContent = hint();
    draw();
  }

  /* Der Fuß aller Dialoge: links zurück, rechts Nebenaktionen, ganz rechts die eine Hauptaktion */
  const foot = ({ back = '', more = '', main = '' }) => `<div class="foot">${back}<span></span>${more}${main}</div>`;
  /* Ergebnis und Meldung: Bild, Geschichte, Folge */
  const result = (title, body, buttons, kind = '') => `<div class="result ${kind}"><h2>${title}</h2>${body}${foot(buttons)}</div>`;
  const next = (text = 'Weiter') => ({ main: `<button class="primary">${text}</button>` });

  /* close: nur bei Dialogen, die man wegklicken darf. Sie haben alle dasselbe ✕ oben rechts und hören auf Esc.
     Wo eine Entscheidung ansteht (Ereignis, Heldenwahl, Meldungen), fehlt close. */
  let dismiss = null;
  const shut = () => dlg.close();
  function modal(html, onClick, kind = '', close = null) {
    dismiss = close;
    freeMap(false);
    dlg.innerHTML = html;
    if (close && !dlg.querySelector('.x')) dlg.insertAdjacentHTML('beforeend', '<button class="x" data-close="1" aria-label="Schließen" title="Schließen (Esc)">✕</button>');
    dlg.className = kind;
    dlg.style.removeProperty('--who');
    dlg.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (close && b.dataset.close) close(); else onClick(b); };
    if (!dlg.open) dlg.showModal();
    fit();
    dlg.scrollTop = 0;                                     // lange Seiten beginnen oben
  }

  /* Niedrige Bildschirme (Tablet quer): ein zu hoher Dialog wird verkleinert, bis er passt.
     Unter 65 % wird die Schrift unlesbar, dann wird doch gescrollt. */
  function fit() {
    dlg.style.zoom = dlg.style.maxHeight = '';
    if (dlg.scrollHeight <= dlg.clientHeight + 1) return;
    const room = window.innerHeight * 0.96, need = dlg.scrollHeight + dlg.offsetHeight - dlg.clientHeight;
    const zoom = Math.max(0.65, Math.min(1, room / need));
    dlg.style.zoom = zoom;
    dlg.style.maxHeight = `${room / zoom + 2}px`;          // Längen im Dialog werden mitskaliert
  }
  window.addEventListener('resize', () => { if (dlg.open) fit(); });

  /* Was eine Wahl bringt: Ernte samt Zu- oder Abschlag (begrenzt durch den Frachtraum), dann die Extras */
  function outcome(pd, fx) {
    const sequel = !pd.base;
    const P = G.players[pd.player], want = Math.max(0, pd.base + (fx.res || 0)), got = Math.min(A.cargoFree(P), want);
    const goods = pd.type === 'wood' ? '🌲 Holz' : '⛰️ Stein';
    const parts = sequel ? (fx.res ? [`${fx.res > 0 ? '+' : '−'}${Math.abs(fx.res)} ${goods}`] : []) : [`${got} ${goods}${got < want ? ' (Frachtraum voll)' : ''}`];
    if (fx.gold) parts.push(`+${fx.gold} 🪙 Gold`);
    if (fx.lore) parts.push(`+${fx.lore} 📘 Wissen`);
    if (fx.fame) parts.push(`+${fx.fame} ⭐ Ruf`);
    if (fx.dmg) parts.push(`<b class="bad">💥 ${fx.dmg} Schaden</b>`);
    if (fx.errand) parts.push(`📌 ${A.ERRANDS[fx.errand].name} (Lohn im Hafen)`);
    if (fx.find) parts.push(`${A.FINDS[fx.find].icon} ${A.FINDS[fx.find].name}`);
    if (fx.voucher) parts.push(`🎟️ Gutschein: ${A.VOUCHERS[fx.voucher].name}`);
    if (fx.next) parts.push('✨ die Geschichte geht weiter');
    return parts.join(', ') || 'nichts gewonnen, nichts verloren';
  }
  const REROLL = { back: '<button data-r="keep" class="quiet">Wurf annehmen</button>', main: '<button data-r="reroll" class="primary">🎲 Neu werfen</button>' };
  /* Forschung 3: ein misslungenes Wagnis darf einmal je Runde neu gewürfelt werden */
  function askReroll() {
    const pd = G.pending, i = pd.choice, drawn = pd.events[i], ev = A.EVENTS[drawn], Art = window.AetherArt;
    modal(result(ev.name, `${Art.scene(ev.art ?? drawn)}${Art.die(pd.roll)}<p class="sum">Fehlschlag: Du brauchst ${pd.need}–6. Deine Forschung erlaubt einen neuen Wurf.</p>`, REROLL), (b) => settle(i, b.dataset.r), 'event');
  }

  function settle(i, choice) {
    const drawn = G.pending.events[i], ev = A.EVENTS[drawn], Art = window.AetherArt, tale = window.AetherTales[ev.name];
    const text = A.resolve(G, i, choice);
    if (text === null) return;
    send();
    if (G.pending?.roll) return askReroll();
    const scene = G.scene;
    const beast = scene && scene.beast ? `<p class="story bad">🐙 Ein Schrei über euch! Der Lärm hat etwas geweckt: <b>${scene.beast.name}</b> (Stärke ${scene.beast.power}) schiebt sich aus den Wolken.</p>` : '';
    const crash = scene && scene.crashed ? '<p class="story">Das Schiff sackt ab. Ein Schlepper bringt euch mit letzter Kraft in den Hafen.</p>' : '';
    const shield = scene && scene.shielded ? '<p class="story">🔮 Der Ätherschild flammt auf und fängt den Schlag ab.</p>' : '';
    modal(result(ev.name, `${Art.scene(ev.art ?? drawn)}${scene && scene.roll ? Art.die(scene.roll) : ''}${scene ? `<p class="story">${tale[scene.ending]}</p>` : ''}${shield}${beast}${crash}<p class="sum">${text}</p>`, next(G.pending ? 'Wie geht es weiter?' : 'Weiter')),
      async () => {
        if (!(await askSpill())) return;                   // erst wählen, was über Bord geht, dann geht die Geschichte weiter
        if (G.pending) return showEvent();
        dlg.close(); run(() => advance(true));
      }, 'event');
  }

  /* Letzte Fahrt: vorher nachfragen, danach den Würfel zeigen */
  function askRide() {
    const P = G.players[me], bonus = A.dieBonus(P), need = A.RIDE_NEED - bonus;
    modal(result('🐉 Letzte Fahrt', `<p class="story">Mitten ins Nest des Schlundwyrms. Wer heil zurückkommt, von dem spricht die ganze Stadt.</p>
      <p class="sum">Würfel ${need}–6${bonus ? ' (mit +1 aus der Forschung)' : ''}: <b>+${A.RIDE_FAME} Ruf</b><br>Sonst: die Fracht ist weg und ${A.RIDE_DMG} Schaden. Nur einmal je Partie.</p>`,
    { back: '<button data-r="no" class="quiet">Doch nicht</button>', main: '<button data-r="go" class="primary">🎲 Wagen</button>' }), (b) => {
      dlg.close();
      if (b.dataset.r === 'go') doAct({ type: 'ride', worker: sel });
    }, 'event', shut);
  }
  function showRide() {
    const { roll, won, summary } = G.scene;
    modal(result(won ? '🎉 Die Fahrt ist geglückt!' : '💥 Die Fahrt ist gescheitert', `${window.AetherArt.die(roll)}<p class="sum">${summary}</p>`, next()),
      () => { dlg.close(); run(() => advance(true)); }, 'event');
  }
  function rerollRide() {
    const pd = G.pending;
    modal(result('🐉 Letzte Fahrt', `${window.AetherArt.die(pd.roll)}<p class="sum">Fehlschlag: Du brauchst ${pd.need}–6. Deine Forschung erlaubt einen neuen Wurf.</p>`, REROLL), (b) => {
      if (A.resolve(G, 0, b.dataset.r) === null) return;
      send();
      showRide();
    }, 'event');
  }

  function showEvent() {
    if (G.pending.ride) return rerollRide();
    if (G.pending.roll) return askReroll();
    const Art = window.AetherArt, pd = G.pending, two = pd.events.length > 1;
    const cards = pd.events.map((e, i) => {
      const ev = A.EVENTS[e];
      const tale = window.AetherTales[ev.name];
      return `<article class="playcard">${Art.scene(ev.art ?? e)}<h3>${ev.name}</h3><p>${tale ? tale.intro : ev.text}</p>
        <button class="opt" data-e="${i}" data-r="0"><b>Sicher: ${ev.safe[0]}</b><small>${outcome(pd, ev.safe[1])}</small></button>
        <button class="opt" data-e="${i}" data-r="1"><b>🎲 Riskant: ${ev.risk[0]}</b><small>Würfel ${Math.max(1, pd.need)}–6: ${outcome(pd, ev.risk[1])}</small>${pd.need > 1 ? `<small>Würfel 1–${pd.need - 1}: ${outcome(pd, ev.risk[2])}${ev.sequel ? '' : ', Lärm lockt oft Bestien an'}</small>` : ''}</button></article>`;
    }).join('');
    const lead = A.EVENTS[pd.events[0]].sequel ? '<b>Die Geschichte geht weiter …</b>' : two ? '<b>Wähle eine einzige Möglichkeit.</b> Kaelen sieht zwei Ereignisse, das andere verfällt.' : '<b>Wähle eine Möglichkeit.</b>';
    const P = G.players[pd.player];
    const f = A.FINDS[pd.find];
    const find = f ? `<button class="opt find" data-e="0" data-r="find"><b>${f.icon} Fund bergen statt ernten: ${f.name}</b><small>${f.text}. Keine Ressourcen, kein Risiko.</small></button>` : '';
    const state = `<div class="hold-strip">${Card.portrait(A.faceOf(P))}<span>Frachtraum: <b>${A.cargoFree(P)}</b> Plätze frei</span><span>Schaden: <b class="${P.damage ? 'bad' : ''}">${P.damage}</b> (Absturz ab ${A.HULL - 1})</span>${pd.base ? `<span>Dein Arbeiter (Wert ${pd.value}) bringt <b>${pd.base}</b>, Wagnis gelingt ab <b>${Math.max(1, pd.need)}</b>${pd.bonus ? ' (mit +1 aus der Forschung)' : ''}</span>` : ''}</div>`;
    modal(`<h2>Ereignis</h2><div>${lead}</div><div class="draw">${cards}</div>${find}${state}`, (b) => {
      settle(+b.dataset.e, b.dataset.r === 'find' ? 'find' : b.dataset.r === '1');
    }, 'event');
  }

  function showEnd() {
    const s = G.players.map((_, i) => A.score(G, i)), top = Math.max(...s.map((x) => x.total));
    const order = [me, ...foes()], first = order.filter((i) => s[i].total === top);
    const rows = Object.keys(s[me].parts).map((k) => `<tr><th scope="row">${k}</th>${order.map((i) => `<td>${s[i].parts[k]}</td>`).join('')}</tr>`).join('');
    const title = G.lost ? 'Die Stadt ist verloren' : first.length > 1 ? (first.length === order.length ? 'Unentschieden' : `Geteilter Vorsitz: ${A.listText(first.map((i) => (i === me ? 'du' : nameOf(i))))}`)
      : first[0] === me ? 'Du führst den Stadtrat!' : `${nameOf(first[0])} übernimmt den Vorsitz`;
    const duel = order.map((i) => `<div class="${G.lost || s[i].total < top ? 'lost' : ''}">${Card.portrait(A.faceOf(G.players[i]), true)}<span>${i === me ? 'Du' : nameOf(i)}</span><b>${s[i].total}</b></div>`).join('');
    modal(`<h2>${title}</h2>${G.lost ? '<p class="story">Der Schlundwyrm hat kein Gebäude stehen lassen. Niemand wird den Rat führen.</p>' : ''}<div class="duel">${duel}</div><table class="table"><thead><tr><th></th>${order.map((i) => `<th>${i === me ? 'Du' : nameOf(i)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>${foot({ more: '<button data-x="export">💾 Export</button>', main: '<button class="primary">Neue Partie</button>' })}`,
      (b) => (b.dataset.x === 'export' ? showExport(showEnd) : start()), 'end');
  }

  /* Lagebericht: einmal je Runde vor dem ersten eigenen Zug, dazu auf Knopfdruck */
  let reported = 0, seenMoments = new Set();
  let autoReport = localStorage.getItem('aether.report') !== '0';
  let story = [];
  function showReport() {
    const r = C.report(G), list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    story.push(...C.moments(G, seenMoments));
    const close = () => { story = []; dlg.close(); };
    modal(`<h2>Lagebericht · Runde ${G.round}</h2>${story.map((t) => `<p class="moment">${t}</p>`).join('')}
      <h4>Worum es geht</h4>${list(r.goal)}<h4>Zeit</h4><p>${r.time}</p>
      <h4>Deine Optionen jetzt</h4>${r.options.length ? list(r.options) : '<p>Diese Runde ist nichts mehr zu tun.</p>'}
      <h4>Worauf du achten solltest</h4>${list(r.watch)}
      ${foot({ back: `<button data-r="auto" class="quiet">${autoReport ? 'Nicht mehr jede Runde zeigen' : 'Jede Runde zeigen'}</button>`, main: '<button data-r="go" class="primary">Weiterspielen</button>' })}`, (b) => {
      if (b.dataset.r === 'auto') {
        autoReport = !autoReport;
        localStorage.setItem('aether.report', autoReport ? '1' : '0');
        b.textContent = autoReport ? 'Nicht mehr jede Runde zeigen' : 'Jede Runde zeigen';
      } else close();
    }, 'report', close);
  }
  function roundReport() {
    if (G.round === reported || !human()) return;
    reported = G.round;
    save();
    if (autoReport) showReport();
  }

  /* Bei allem, was man abgibt: was liegt gerade wo? */
  const stores = (list) => `<p><span class="hold-strip">${list.map(([name, g]) => `<span>${name}: <b>🌲 ${g.wood}</b> · <b>⛰️ ${g.stone}</b></span>`).join('')}</span></p>`;

  /* Nach Schaden entscheidet man selbst, was über Bord gegangen ist; false = Partie wurde neu begonnen */
  async function askSpill() {
    const game = G;
    let range;
    while ((range = A.spillRange(G.players[me]))) {          // Frachtverlust und Reparatur können beide anstehen
      const [min, max, n] = range, P = G.players[me];
      const mend = !(P.spill && P.mend === undefined) && !P.spill;
      const choices = Array.from({ length: max - min + 1 }, (_, k) => min + k)
        .map((w) => `<button class="opt" data-wood="${w}"><b>${mend ? 'Zahlen' : 'Über Bord'}:</b> ${[w && `−${w} 🌲 Holz`, n - w && `−${n - w} ⛰️ Stein`].filter(Boolean).join(' und ')}</button>`).join('');
      /* die Maschine hat vorläufig schon abgezogen: für die Anzeige zählt das wieder mit */
      const s = mend ? P.mend : P.spill, fromStock = mend || s.unloaded, src = fromStock ? P.stock : P.cargo;
      const full = { wood: src.wood + s.lost.wood, stone: src.stone + s.lost.stone };
      const have = stores([['Frachtraum', fromStock ? P.cargo : full], ['Lager', fromStock ? full : P.stock]]);
      const title = mend ? '🔧 Reparatur bezahlen' : '🌊 Fracht geht verloren';
      const story = mend ? `Die Werft will ${n} Material. Womit zahlst du?` : `Der beschädigte Frachtraum fasst nicht mehr alles. ${n} ${n > 1 ? 'Plätze sind' : 'Platz ist'} zu viel. Was fliegt raus?`;
      await new Promise((done) => modal(`<div class="result"><h2>${title}</h2><p class="story">${story}</p>${have}<div class="replies">${choices}</div></div>`,
        (b) => { if (A.jettison(game, me, +b.dataset.wood)) { dlg.close(); done(); } }, 'event'));
      if (game !== G) return false;
      send(); render();
    }
    return true;
  }

  /* Alles, was nacheinander vorgeführt wird, läuft durch eine Kette: auch Züge, die aus dem Raum kommen */
  let chain = Promise.resolve();
  const run = (fn) => (chain = chain.then(fn).catch((e) => console.error(e)));

  /* KI-Züge nacheinander abspielen. drive: dieses Gerät rechnet sie (sonst das, das gezogen hat) */
  async function advance(quiet, hit, { drive = true, raised, built } = {}) {
    const game = G;
    busy = true;
    if (!(await play({ quiet, hit, raised, built }))) return;
    const chose = !!A.spillRange(G.players[me]);
    if (!(await askSpill())) return;
    drive = drive || chose;                                 // meine Wahl hat eine KI-Folge angehalten: hier geht sie weiter
    let waited = false, last = null;
    while (drive && !G.over && isAI(G.current) && !blocked()) {
      const rival = nameOf(G.current);
      if (last !== G.current) {                             // nur vor der ersten Aktion eines jeden
        last = mover = G.current;
        waited = acting = true; render();
        if (!(await say(`⏳ ${rival} ist am Zug …`))) return;
      }
      if (blocked() || !isAI(G.current)) break;             // inzwischen ist der Mensch zurück
      const actor = G.current;
      const had = Object.keys(G.built), shares = Math.min(G.flags[me], 3);
      let a = { type: 'none' };
      if (!G.pending) {
        AI.errands(G, actor);
        a = AI.choose(G);
        if (!A.act(G, a)) A.act(G, { type: 'pass' });
      }
      while (G.pending) A.resolve(G, ...AI.chooseEvent(G));
      AI.errands(G, actor);                                  // gerade angekommen oder gerade erfüllt
      send();
      const id = Object.keys(G.built).find((x) => !had.includes(x));
      if (!(await play({ fallback: a.type === 'fly' ? `${rival} fliegt.` : '', raised: id && { id, shares } }))) return;
      if (!(await askSpill())) return;
    }
    if (game !== G) return;
    if (await showTales()) return;
    if (G.current === me) news = C.news(G.log.slice(G.log.lastIndexOf(seenLog) + 1));
    acting = !!online && !G.over && G.current !== me;
    busy = fast = false; mover = null; render();
    watchAI();
    if ((waited || !drive) && !G.over && !G.pending && G.current === me) Snd.play('turn');
    if (G.over) return showEnd();
    if (G.pending && G.pending.player === me && !blocked()) {
      if (G.pending.ride) return rerollRide();
      busy = true;
      const names = G.pending.events.map((e) => A.EVENTS[e].name).join(' oder ');
      if (!(await say(`📜 Ein neues Ereignis: ${names}`))) return;
      busy = false;
      Snd.play('event');
      return showEvent();
    }
    roundReport();
  }

  /* Ein anderes Gerät rechnet die KI. Kommt lange nichts mehr, übernimmt dieses; der Raum nimmt je Nummer nur einen Stand an */
  const TAKE_OVER = 45000;
  let watchdog = null;
  function watchAI() {
    clearTimeout(watchdog);
    if (!online || G.over || !isAI(G.current)) return;
    const room = online, n = online.n;
    watchdog = setTimeout(() => { if (online === room && online.n === n && !busy && isAI(G.current)) run(() => advance(true)); }, TAKE_OVER);
  }

  /* Das Ende einer Nebengeschichte im Hafen, eines nach dem anderen; true = Partie wurde inzwischen neu begonnen */
  async function showTales() {
    const game = G;
    const mine = G.tales.filter((x) => x.player === me && !(x.n <= heard));
    G.tales = G.tales.filter((x) => x.player !== me && !isAI(x.player));
    for (const t of mine) {
      heard = Math.max(heard, t.n || 0);
      if (t.sound) Snd.play(t.sound);
      await new Promise((done) => modal(result(`${t.icon} ${t.title}`, `<p class="story">${t.text}</p><p class="sum">${t.summary}</p>`, next()),
        () => { dlg.close(); done(); }, 'event'));
      if (game !== G) return true;
    }
    return false;
  }

  /* Holz oder Stein nach Wahl: ein Knopf je Ressource, bis die Summe stimmt */
  function askPay(a) {
    const [, , n] = A.payRange(G, me, a.id), take = a.id === 'steal';
    const from = take ? G.warehouse : G.players[me].stock, got = { wood: 0, stone: 0 };
    const page = () => {
      const left = n - got.wood - got.stone;
      const rest = () => ({ wood: from.wood - got.wood, stone: from.stone - got.stone });
      const button = (k, icon, name) => `<button class="opt" data-k="${k}" ${got[k] >= from[k] ? 'disabled' : ''}><b>${take ? '+1' : '−1'} ${icon} ${name}</b><small>${take ? 'im Stadtlager' : 'im Lager'}: ${from[k] - got[k]}</small></button>`;
      modal(`<h2>${take ? 'Was nimmst du?' : 'Was gibst du ab?'}</h2><p class="dim">Noch ${left} von ${n}.</p>${stores([['Frachtraum', G.players[me].cargo], ['Lager', take ? G.players[me].stock : rest()], ...(take ? [['Stadtlager', rest()]] : [])])}<div class="replies">${button('wood', '🌲', 'Holz')}${button('stone', '⛰️', 'Stein')}</div>`, (b) => {
        got[b.dataset.k]++;
        if (got.wood + got.stone < n) return page();
        dlg.close(); doAct({ ...a, give: got.wood });
      }, 'talk', shut);
    };
    page();
  }

  function doAct(a) {
    if (!human()) return;
    if (['city', 'voucher', 'reload'].includes(a.type) && a.give === undefined && A.payRange(G, me, a.id)) return askPay(a);
    const last = G.log[G.log.length - 1];
    const beast = a.type === 'fight' && G.beasts.find((b) => b.q === a.q && b.r === a.r), hp = beast && beast.hp;
    const loot = beast && A.rewardText(A.reward(beast));
    const before = { G: JSON.stringify(G), quests: JSON.stringify(quests), news, seenLog, sel, heard };
    const seed = G.seed;
    const house = a.id?.startsWith('build:') && a.id.split(':')[1], had = house && perks();
    if (!A.act(G, a)) return;
    const built = house && buildNews(house, had);
    freeMap(false);
    /* Endgültig wird es mit dem Zugende und mit allem, was den Zufall befragt hat (Kampf, Ernte, neue Karten) */
    if (a.type === 'pass' || a.type === 'end' || G.seed !== seed) past = [];
    else past.push(before);
    tipShown = null; goal = null; news = []; seenLog = last; forced = null;
    send();                                              // sofort, sonst ließe sich ein Würfelwurf durch Neuladen zurückholen
    if (a.type === 'ride') return G.pending ? rerollRide() : showRide();
    busy = true;
    run(() => advance(false, beast && beast.hp < hp ? { beast, loot } : null, { built }));
  }

  /* Nr. 29: Was ein eigener Bau gebracht hat, aus dem Vergleich vorher und nachher */
  function perks() {
    const P = G.players[me];
    return { dull: P.broken.haus + (P.ruined?.haus || 0), clerks: P.clerks.length, room: A.sailorRoom(P), full: A.crewFull(P), shield: A.shieldLeft(P), gun: A.gunLeft(G, P), fame: P.fame };
  }
  function buildNews(kind, had) {
    const now = perks(), fame = now.fame - had.fame, soon = [], at = [];
    if (fame) at.push(`+${fame} ⭐ Ruf`);
    if (kind === 'haus') {
      if (now.clerks > had.clerks) soon.push('hast du einen Angestellten mehr');
      if (now.dull < had.dull) at.push('wer ohne Dach ausgefallen war, arbeitet wieder');
      if (now.room > had.room) at.push('du hast einen Matrosenplatz mehr');
      if (had.full) at.push(`mehr als ${A.MAX_CREW} Leute hast du nicht, es kommt niemand dazu`);
    }
    if (kind === 'werk') {
      soon.push('haben deine Leute eine stärkere Grundstufe (+1), außer beim Kämpfen und Abfangen');
      at.push('Gratis-Reparatur im Hafen für 1 Schaden mehr', 'bei der Stadtreparatur 1 Gebäude mehr');
    }
    if (kind === 'labor') soon.push('bekommst du je Runde 1 🪙 Gold mehr');
    if (now.shield > had.shield) at.push('der Ätherschild steht bereit');
    if (now.gun > had.gun) at.push('das Stadtgeschütz ist einsatzbereit');
    return { kind, soon, at };
  }
  async function showBuilt({ kind, soon, at }) {
    await new Promise((done) => modal(result(`🔨 Gebaut: ${A.BUILDINGS[kind].name}`,
      `${soon.map((t) => `<p class="story">Ab der nächsten Runde ${t}.</p>`).join('')}${at.length ? `<p class="sum">Sofort: ${at.join(', ')}.</p>` : ''}`,
      next('Verstanden')), () => { dlg.close(); done(); }, 'event'));
  }

  function undo() {
    if (!human() || !past.length) return;
    const was = past.pop();
    G = JSON.parse(was.G); quests = JSON.parse(was.quests);
    ({ news, seenLog, sel, heard } = was);
    mode = 'fly'; forced = null; goal = null; tipShown = null; armed = null;
    told = G.logged || 0; shown = scores(G.players[me]);
    hideTip(); send(); render();
  }

  /* Treffer oder Sieg gegen eine Bestie wird gefeiert, nach der Kampfmeldung und bevor die Beute gezählt wird */
  async function cheer({ beast: b, loot }) {
    const won = !G.beasts.includes(b);
    Snd.play('victory');
    await new Promise((done) => modal(result(won ? '🎉 Yeah, du hast gewonnen!' : '💥 Yeah, Volltreffer!', `<div class="stage">${Card.portrait(A.faceOf(G.players[me]), true)}</div>
      <p class="story">${won ? `${b.name} ist besiegt. Die ganze Mannschaft jubelt!` : `${b.name} taumelt. Noch ${b.hp} Treffer, dann ist es geschafft!`}</p>
      <p class="sum">Beute: ${loot}</p>`, next(won ? 'Juhu! Weiter' : 'Weiter so!'), 'cheer'), () => { dlg.close(); done(); }, 'event'));
  }

  /* Baut ein Gegner ein öffentliches Gebäude, bleibt die Meldung stehen, bis man sie bestätigt */
  async function announce({ id, shares }) {
    const b = A.PUBLIC[id];
    const mine = shares ? `Deine Fähnchen bringen dir +${b.fame * shares} ⭐ Ruf${b.gold ? ` und +${b.gold * shares} 🪙 Gold` : ''}.` : 'Du hattest kein Fähnchen und gehst leer aus.';
    await new Promise((done) => modal(result(`🏛️ ${nameOf(G.built[id] - 1)} hat gebaut: ${b.name}`, `<p class="story">${b.text}. Das Gebäude steht jetzt auch dir offen.${id === 'denkmal' && G.finale > G.round ? ' Nach dieser Runde folgen noch genau 3 Runden.' : ''}</p>
      <p class="sum">Aus dem Stadtlager: ${price(A.publicCost(G, id))}<br>${mine}</p>`, next('Verstanden')), () => { dlg.close(); done(); }, 'event'));
  }

  /* Nr. 35: die KI übernimmt erst nach einer Rückfrage */
  function askYield(seat) {
    const name = nameOf(seat);
    modal(`<h2>KI für ${name} spielen lassen?</h2><p>Die KI macht dann die Züge von ${name}.</p><p class="dim">Zurück geht es mit „Ich spiele wieder selbst“ oder durch Neuladen der Seite, auf demselben Gerät und im selben Browser.</p>${foot({ back: '<button data-x="no" class="quiet">Abbrechen</button>', main: '<button data-x="yes" class="primary">🤖 KI übernimmt</button>' })}`, (b) => {
      dlg.close();
      if (b.dataset.x === 'yes') online.link.send({ t: 'ai', seat, on: true });
    }, 'ask', shut);
  }

  $('actions').addEventListener('change', (e) => {
    if (!e.target.matches('[data-level]')) return;
    setLevel(e.target.value === '' ? null : +e.target.value);
    $('actions').querySelector('[data-level]')?.focus();    // die Leiste ist neu gezeichnet
  });
  $('actions').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.go) return begin();
    if (d.lv) return setLevel(+d.lv);
    if (d.nudge) return share('Du bist dran bei Aethercore:', linkOf(online.code), b);
    if (d.yield) return askYield(+d.yield);
    if (d.bell) return toggleBell();
    if (d.back) return online.link.send({ t: 'ai', seat: me, on: false });
    if (d.fast) { fast = true; b.disabled = true; return skip(); }
    if (d.cancel) { replacing = null; return render(); }
    if (d.out) {
      const { voucher, worker } = replacing;
      replacing = null;
      return choose(d.out, worker, voucher);
    }
    if (d.ride) return askRide();
    if (d.new) return askRefresh();
    /* Nr. 40: der gewählte Arbeiter und der offene Reiter klappen beim zweiten Klick die Liste ein */
    if (d.w !== undefined) { folded = +d.w === sel && !folded; sel = +d.w; }
    else if (d.m) mode = d.m;
    else if (d.tab) { folded = b.getAttribute('aria-selected') === 'true'; tab = d.tab; }
    else if (d.t) { const [q, r] = d.t.split(',').map(Number); return doAct({ type: mode, worker: sel, q, r }); }
    else if (d.c) return choose(d.c, sel, !!d.voucher);
    else if (d.pass) return doAct({ type: 'pass' });
    else if (d.end) return doAct({ type: 'end' });
    else if (d.undo) return undo();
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
    if (i) return `${i.barren ? 'Bauplatz, Widerstand ' + i.resist : i.type === 'wood' ? 'Waldinsel' : 'Felsinsel'}\nEbene: ${A.LEVELS[i.level]}${G.over ? '' : '\n' + C.islandHelp(G, i, sel)}`;
    const b = G.beasts.find(same);
    if (b) return `${b.name}, Stärke ${b.power}${b.hp > 1 ? `, ${b.hp} Treffer` : ''}\nEbene: ${A.LEVELS[b.level]}${A.BEASTS[b.kind] ? '\n' + A.BEASTS[b.kind].trait : ''}${G.over ? '' : `\n⏳ ${C.threat(G, b)}\nNächster Treffer: ${A.rewardText(A.reward(b))}`}`;
    const s = G.players.find(same);
    if (s) return `Schiff: ${s.name}\nEbene: ${A.LEVELS[s.level]}`;
    return A.inPort(p) ? 'Hafen: entladen und reparieren (1 Material je Schaden)' : '';
  }

  function oddsTip(p) {
    if (!human() || sel === null || !A.workersFor(G, me, 'ether').includes(sel)) return '';
    const b = G.beasts.find((x) => x.q === p.q && x.r === p.r);
    const i = G.players.findIndex((x, n) => n !== me && x.q === p.q && x.r === p.r && (A.inFinale(G) || !A.inPort(x)));
    if (!b && i < 0) return '';
    const next = A.dist(p, G.players[me]) === 1, raid = !b && A.raids(G, me, sel).find((x) => x.index === i);
    const t = b ? { type: 'beast', q: p.q, r: p.r } : raid || { type: 'ship', q: p.q, r: p.r, index: i };
    return `\n\n${next ? 'Angriff' : raid ? 'Anflug und Angriff in einem Einsatz („Kämpfen“)' : 'Von hier aus gerechnet'}: ${C.preview(G, t, A.fightValue(G.players[me].workers[sel])).text}`;
  }

  // Nur Zielfelder zählen: getroffen wird der angehobene Punkt oder, bei sichtbarem Gitter, das Bodenfeld
  function markAt(e) {
    const m = mouse(e);
    /* der Finger trifft ungenauer: am Touchscreen zählt das nächste Ziel im Umkreis von 40 Pixeln */
    let p = null, bd = touch ? Math.max(0.9, 40 / view.screen(G.players[me], G.players[me].level).s) : 0.9;
    for (const t of marks()) {
      // Beim Fliegen zielt man auf die eigene Flughöhe, egal auf welcher Ebene man dann landet
      const d = Math.min(near(m, view.screen(t, mode === 'fly' ? G.players[me].level : t.level)), ground ? near(m, view.screen(t)) + 0.05 : Infinity);
      if (d < bd) { bd = d; p = t; }
    }
    // Beim Fliegen geht eine genauer getroffene Insel oder Bestie vor: dann ist sie das Ziel
    let object = null;
    if (mode === 'fly' && flying()) for (const o of [...G.islands, ...G.beasts]) {
      const d = near(m, view.screen(o, o.level));
      if (d < bd) { bd = d; object = o; p = approach(o); }
    }
    return { p, bd, object };
  }

  const landing = (p) => `fliegen: ${p.cost} von ${A.range(G, me, sel)} Schritten\nDu landest: ${A.LEVELS[p.level]}`;
  /* Was liegt beim Fliegen unter der Maus: ein Ziel, das eigene Schiff oder nichts Erreichbares? */
  function flyHint(e) {
    const m = mouse(e), P = G.players[me];
    if (near(m, view.screen(P, P.level)) < 0.9) return { reach: true, text: 'Deine Reichweite' };
    const { p, object } = markAt(e);
    const about = object ? describe(object) + '\n' : '';
    if (object && forced === null && A.harvestable(G, me).includes(object))
      return { text: about + 'Du liegst schon daneben: Wähle „Ernten“.' };
    if (p) return { p, text: `${about}${object ? 'Daneben' : 'Hierher'} ${landing(p)}` };
    if (object) return { text: about + 'Zu weit weg' };
    const empty = A.ALL.some((c) => !A.isCity(c) && near(m, view.screen(c, P.level)) < 0.9);
    return empty ? { text: 'Nicht erreichbar' } : {};
  }

  /* Freies Hafenfeld unter der Maus: getroffen am Boden oder auf Flughöhe */
  function spotAt(e) {
    const m = mouse(e), level = G.players[me].level;
    let best = null, bd = 0.9;
    for (const p of A.startSpots(G, me)) {
      const d = Math.min(near(m, view.screen(p)), near(m, view.screen(p, level)));
      if (d < bd) { bd = d; best = { q: p.q, r: p.r }; }
    }
    return best;
  }
  function begin() {
    if (!G.placing) return;                                 // Doppelklick: schon gestartet
    if (G.placing !== true) G.placing = G.placing.filter((i) => i !== me);
    if (G.placing === true || !G.placing.length) delete G.placing;
    hideTip();
    send();
    run(() => advance());
  }

  const hideTip = () => { hover = null; citySlot = null; reach = false; $('tip').style.display = 'none'; };
  cv.addEventListener('mousemove', (e) => {
    lastMove = e;
    if (!G || view.dragging()) return hideTip();
    if (placing()) { hover = spotAt(e); cv.style.cursor = hover ? 'pointer' : ''; return draw(); }
    const spot = cityOver(e);
    if (!spot && view.town()) { hideTip(); cv.style.cursor = ''; return draw(); }
    const fly = !spot && flying() ? flyHint(e) : {};
    reach = !!fly.reach;
    hover = spot ? null : fly.p || (human() && sel !== null && markAt(e).p) || pickHex(e);
    citySlot = spot ? spot.slot : null;
    let text = spot ? cityText(spot) : fly.text || (hover ? describe(hover) : '');
    const at = !spot && (fly.text ? pickHex(e) : hover);
    if (text && at) text += oddsTip(at);
    cv.style.cursor = spot || fly.p ? 'pointer' : '';
    const tip = $('tip');
    tip.style.display = text ? 'block' : 'none';
    tip.textContent = text;
    /* am rechten und unteren Rand auf die andere Seite der Maus */
    const flip = (at, size, max) => Math.max(0, at + 14 + size > max ? at - 14 - size : at + 14) + 'px';
    tip.style.left = flip(e.offsetX, tip.offsetWidth, cv.clientWidth); tip.style.top = flip(e.offsetY, tip.offsetHeight, cv.clientHeight);
    draw();
  });
  cv.addEventListener('mouseleave', () => { lastMove = null; hideTip(); draw(); });
  /* O, M und U legen die Zielebene fest, dieselbe Taste nochmal gibt sie wieder frei. T schaltet reihum: automatisch → Oben → Mitte → Unten */
  /* Nr. 40: Liste einklappen, wenn gerade eine offen ist */
  const fold = () => { if (!folded && human() && $('actions').querySelector('.tabs')) { folded = true; renderActions(); } };
  window.addEventListener('keydown', (e) => {
    /* Esc schließt zuerst, was darüber liegt */
    if (e.key === 'Escape' && !dlg.open && G && !G.over && $('menu').hidden && $('book').hidden && !$('camera').classList.contains('open')) fold();
    if (e.key === 'Escape' && !dlg.open && !$('menu').hidden) { openMenu(false); $('menubtn').focus(); return; }
    if (e.key === 'Escape' && !dlg.open && !$('book').hidden) openBook(false);
    if (e.key === 'Escape' && !dlg.open) openViews(false);
    const key = e.key.toLowerCase(), level = { o: 2, m: 1, u: 0 }[key];
    if ((key !== 't' && level === undefined) || e.target.matches?.('input, textarea, select') || e.repeat || e.ctrlKey || e.metaKey || e.altKey || dlg.open || !G || !(flying() || placing())) return;
    if (placing()) return setLevel(level ?? (G.players[me].level + 2) % 3);
    setLevel(level === undefined ? (forced === null ? 2 : forced === 0 ? null : forced - 1) : forced === level ? null : level);
    if (lastMove) cv.dispatchEvent(new MouseEvent('mousemove', lastMove));
    else draw();
  });
  /* Freie Karte: Auf dem Handy macht die Bedienung Platz, sobald ein Finger die Welt berührt.
     Unten bleiben Hinweis, Aktionsart und Bestätigung. Eine Aktion, ein Dialog oder der Knopf holt den Rest zurück. */
  function freeMap(on) { $('hud').classList.toggle('free', on); }
  /* Vorgemerktes Ziel am Touchscreen: Der Knopf dafür hängt am Ziel und wandert mit der Kamera; nochmal antippen geht auch */
  let touch = false, armed = null, aim = null;
  const DO = { fly: 'Hierher fliegen', harvest: 'Hier ernten', board: 'Hier entern', fight: 'Angreifen', intercept: 'Abfangen' };
  function arm(key, act) {
    armed = key; aim = act || null;
    $('aim').hidden = !aim;
    if (!aim) return;
    const tip = $('tip');
    const prize = aim.type === 'board' && G.islands.find((i) => i.q === aim.q && i.r === aim.r);
    $('confirm').textContent = prize ? `⬡${prize.resist} entern` : DO[aim.type];
    $('aim').firstElementChild.textContent = tip.style.display === 'block' ? tip.textContent : '';
    tip.style.display = 'none';
    /* Ebenen, auf denen das Schiff an diesem Feld landen kann */
    const lands = aim.type === 'fly' ? A.reachable(G, me, aim.worker).filter((n) => n.q === aim.q && n.r === aim.r).sort((a, b) => b.level - a.level) : [];
    $('aimlevel').hidden = lands.length < 2;
    $('aimlevel').innerHTML = lands.map((n) => `<option value="${n.level}" ${n.level === aim.level ? 'selected' : ''}>${A.LEVELS[n.level]}</option>`).join('');
    placeAim();
  }
  $('aimlevel').onchange = () => {
    const list = aim ? A.reachable(G, me, aim.worker).filter((n) => n.q === aim.q && n.r === aim.r) : [];
    const old = list.find((n) => n.level === aim.level), now = list.find((n) => n.level === +$('aimlevel').value);
    if (!old || !now) return;
    aim.level = now.level; hover = now;
    const text = $('aim').firstElementChild;
    text.textContent = text.textContent.replace(landing(old), landing(now));
    draw(); placeAim();
  };
  /* über dem Ziel, bei Platzmangel darunter, nie unter der Leiste am unteren Rand */
  function placeAim() {
    if (!aim || !G) return;
    const el = $('aim'), at = view.screen(aim, mode === 'fly' ? G.players[me].level : aim.level), gap = Math.max(34, at.s * 1.1);
    const floor = Math.max(120, $('turn').getBoundingClientRect().top - cv.getBoundingClientRect().top - 8);
    const above = at.y - gap - el.offsetHeight, y = above >= 8 ? above : at.y + gap;
    el.style.left = Math.max(8, Math.min(at.x - el.offsetWidth / 2, cv.clientWidth - el.offsetWidth - 8)) + 'px';
    el.style.top = Math.max(8, Math.min(y, floor - el.offsetHeight)) + 'px';
  }
  /* Minikompass fürs Handy: Die Schrift auf der Karte liegt dort meist außerhalb. Die Buchstaben bleiben aufrecht. */
  function compass() {
    const turn = view.cam.yaw * 180 / Math.PI;
    $('rose').setAttribute('transform', `rotate(${turn})`);
    for (const t of $('rose').querySelectorAll('text')) t.setAttribute('transform', `rotate(${-turn} ${t.getAttribute('x') || 0} ${t.getAttribute('y') || 0})`);
    if (G) $('gust').setAttribute('transform', `rotate(${90 - 60 * G.wind.dir})`);   // liegt in der Rose, dreht also mit
  }
  view.onFrame = () => { placeAim(); compass(); };
  /* Kleiner Bildschirm: Die Felder sind schmaler als ein Finger. Nach dem ersten Tipp fährt die Kamera ans Ziel,
     damit sich ein Fehlgriff leicht korrigieren lässt; nach der Aktion geht es zurück. */
  const small = () => matchMedia('(max-width: 900px), (max-height: 600px)').matches;
  let before = null;
  function closer(p) {
    if (!small() || view.cam.dist < 14) return;
    before = { ...view.cam };
    const at = view.world(p);
    view.glide({ x: at.x, z: at.z, y: 1.6, dist: 12 });
  }
  function back() { if (before) view.glide(before); before = null; }
  $('confirm').onclick = () => { const act = aim; if (!act) return; arm(null); hideTip(); back(); doAct(act); };
  $('unfree').onclick = () => { arm(null); hideTip(); back(); draw(); freeMap(false); };
  cv.addEventListener('pointerdown', (e) => {
    touch = e.pointerType === 'touch';
    if (touch && G && !G.over && small()) freeMap(true);
  });
  cv.addEventListener('click', (e) => {
    if (view.wasDrag() || !G) return;
    if (placing()) {
      const p = spotAt(e);
      if (p && A.place(G, me, p.q, p.r)) render();
      return;
    }
    const spot = cityOver(e);
    if (spot) { hideTip(); return openCity(spot); }
    if (!human() || sel === null) return;
    const p = view.town() ? null : markAt(e).p;
    /* Nr. 40: ein Klick ins Leere klappt ein. Am Handy räumt die freie Karte die Liste schon selbst weg */
    if (!p && !(touch && small())) fold();
    if (view.town()) return;
    /* Am Touchscreen erst wählen, dann bestätigen: ein Fehlgriff kostet sonst den Zug */
    const key = p && `${mode},${sel},${p.q},${p.r}`, confirmed = !touch || key === armed;
    const act = p && (touch && confirmed && aim ? aim : { type: mode, worker: sel, q: p.q, r: p.r, level: p.level });   // am Ziel gewählte Ebene gilt
    if (p && !confirmed) {
      hover = p; draw();
      arm(key, act);
      closer(p);
      return;
    }
    arm(null);
    if (p) { hideTip(); back(); doAct(act); }
  });

  const panels = ['me', 'rival', 'book'].map($);
  /* Aufträge und Logbuch teilen sich den Platz rechts: höchstens eines ist offen */
  const openBook = (page) => {
    $('book').hidden = !page; $('book').dataset.page = page || '';
    $('errands').setAttribute('aria-expanded', page === 'quests'); $('logbook').setAttribute('aria-expanded', page === 'log');
  };
  const toggleBook = (page) => openBook($('book').dataset.page === page ? null : page);
  $('bookclose').onclick = () => openBook(false);
  $('errands').onclick = () => toggleBook('quests');
  $('logbook').onclick = () => toggleBook('log');
  panels.forEach((el) => el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-place]');
    if (b) visit(b.dataset.place);
    const c = e.target.closest('[data-card]');
    if (c) openCard(+c.dataset.card);
  }));
  panels.forEach((el) => el.addEventListener('keydown', (e) => {
    const c = (e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-card]');
    if (c) { e.preventDefault(); openCard(+c.dataset.card); }
  }));

  /* Auf dem Handy ist das Ansichtsmenü eingeklappt: Knopf öffnet, eine Wahl, ✕, Esc oder ein Tipp daneben schließt */
  const openViews = (on) => { $('camera').classList.toggle('open', on); $('viewbtn').setAttribute('aria-expanded', on); };
  $('viewbtn').onclick = () => openViews(!$('camera').classList.contains('open'));
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#camera, #viewbtn')) openViews(false); });
  $('camera').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    openViews(false);
    if (b.id === 'freebtn') return freeMap(true);
    if (b.id === 'ground') {
      b.setAttribute('aria-pressed', !ground);
      ground = !ground;
      localStorage.setItem('aether.ground', ground ? '1' : '0');
      b.classList.toggle('on', ground);
      draw();
    } else if (b.dataset.view) { view.preset(b.dataset.view); draw(); }
    else if (b.dataset.ship) { view.focusOn(G.players[me]); draw(); }
    else if (b.dataset.f !== undefined) {
      focus = b.dataset.f === '' ? null : +b.dataset.f;
      $('camera').querySelectorAll('[data-f]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      draw();
    }
  });

  /* Menü für alles, was nicht zum Zug gehört. Eine Wahl schließt es, nur der Ton lässt es offen */
  const openMenu = (on) => { $('menu').hidden = !on; $('menubtn').setAttribute('aria-expanded', on); };
  $('menubtn').onclick = () => { openMenu($('menu').hidden); if (!$('menu').hidden) $('menu').querySelector('button').focus(); };
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#menu, #menubtn')) openMenu(false); });
  $('menu').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.id !== 'mute') openMenu(false); });

  $('pixel').addEventListener('click', (e) => {
    if (e.target.closest('[data-peek]')) {
      pixelOpen = !pixelOpen;
      localStorage.setItem('aether.pixel', pixelOpen ? '1' : '0');
      companion();
      $('pixel').querySelector('.sprite').focus();
      return;
    }
    if (!e.target.closest('[data-tip]') || !human()) return;
    const t = C.advice(G), a = t.action;
    tipShown = t.text;
    goal = a.q === undefined ? null : { q: a.q, r: a.r, level: a.level ?? [...G.islands, ...G.beasts, ...G.players].find((o) => o.q === a.q && o.r === a.r).level };
    if (!['pass', 'end', 'voucher', 'pickup', 'bribe', 'reload'].includes(a.type)) {
      sel = a.worker;
      if (a.type !== 'city' && a.type !== 'ride') mode = a.type;
    }
    render();
  });

  const RULES = (trio) => `<h2>So spielst du</h2>
    <details name="rules" open><summary>Am Zug</summary>
    <p>Ihr seid ${trio ? 'reihum' : 'abwechselnd'} am Zug. Ein Zug sind bis zu zwei Einsätze: <b>einer im Äther</b> (Matrose) und <b>einer in der Stadt</b> (Angestellter), in beliebiger Reihenfolge. Der Anführer zählt als der, wo er gerade arbeitet. Du beendest den Zug selbst mit <b>Zug beenden</b>, auch schon nach einem Einsatz. Lässt du dabei Äther oder Stadt aus, <b>verfällt</b> dort dein schwächster freier Arbeiter für diese Runde, der Anführer zuletzt. Bis dahin nimmt <b>↶ Rückgängig</b> Schritt für Schritt zurück, etwa ein falsches Flugziel. Endgültig ist alles, bei dem der Zufall mitspielt, samt den Schritten davor: Kämpfen, Ernten samt Ereignis, Entern auf offener See, Anheuern, Liefern und das Errichten öffentlicher Gebäude. Jeder Arbeiter handelt <b>einmal je Runde</b>, auch Fliegen verbraucht ihn. <b>Matrosen</b> handeln im Äther, <b>Angestellte</b> in der Stadt. Dein <b>Anführer</b> arbeitet im Äther; liegt dein Schiff im Hafen, wählst du: Äther oder Stadtaktion.</p></details>
    <details name="rules"><summary>Fliegen und Ernten</summary>
    <p><b>Fliegen:</b> Wert + 1 Bewegungspunkte, auch ein Ebenenwechsel kostet einen. Die Ebene wählt sich selbst, mit den <b>Tasten O, M und U</b> oder der Auswahl am Knopf „Fliegen“ legst du sie fest (nochmal drücken: wieder automatisch), am Touchscreen neben „Hierher fliegen“; klick auf eine Insel, um auf ihrer Höhe daneben zu landen. <b>Ernten</b> füllt den Frachtraum, die Insel wird kahl: 2 + halber Arbeiterwert. Ein riskantes Wagnis gelingt ab Würfel 4, ab Arbeiterwert 4 schon ab 3. Nimmt Schaden dir Frachtplätze, wählst du selbst, was über Bord geht. Im Handelshaus lässt sich der Frachtraum zweimal um 2 Plätze ausbauen (je 3 Gold). Kahle Inseln kannst du <b>entern</b> und in den Hafen schleppen: Das sind deine Bauplätze. Sie docken als Plattformen am Stadtrand an (Fähnchen: noch frei), dort stehen auch deine Bauten.</p></details>
    <details name="rules"><summary>Bauen</summary>
    <p><b>Tagwerk</b> (nur Angestellte, Reiter „Arbeit“): Trümmer räumen bringt Holz oder Stein, am Hafen aushelfen bringt Gold, jeweils den halben Wert (aufgerundet). Jedes der beiden geht einmal je Runde.</p>
    <p>Mit Holz und Stein baust du privat oder erfüllst <b>Stadtlieferungen</b> (Reiter „Arbeit“). Nur sie füllen das Stadtlager und bringen ein Fähnchen. Fünf Aufträge hängen aus, jede Runde wird der älteste durch einen neuen ersetzt. Was du für Aufträge von Personen oder Gebäuden abgibst, ist verbraucht. Wird ein öffentliches Gebäude errichtet, kassieren Bauherr und alle Fähnchen. Was am Ende noch steht, zählt je Fähnchen ${A.FLAG_FAME} Punkte. Wo Holz oder Stein gezahlt wird, wählst du selbst.${trio ? ' Zu dritt kosten Handelshaus, Taverne und Regierungssitz anderthalbmal so viel wie im Duell, das Denkmal doppelt so viel.' : ''}</p></details>
    <details name="rules"><summary>Mannschaft und Tausch</summary>
    <p><b>Matrosen:</b> In der Taverne liegen fünf zur Auswahl, für alle dieselben, jede Runde wechselt ein Gesicht. 🗡️ Raufbold: Kampf +1. 🧺 Sammler: Ernte +1. 🍀 Glückspilz: Wagnisse gelingen eine Augenzahl früher. 🪝 Enterspezialist: überwindet beim Entern mehr Widerstand. 🧭 Steuermann: fliegt weiter. 🔧 Zimmermann: repariert beim Ernten Schaden. 🎯 Kanonier: fängt stärkere Inseln ab und bekommt 1 Gold. Sein Wert ist Grundwert plus Verstärkung: normal zusammen 3 (häufig), stark 4 (selten, +2 Gold), Veteran 5 (sehr selten, +4 Gold). Die Auslage lässt sich ohne Arbeiter für 1 Gold oder 1 Wissen erneuern. Die Fähigkeit wirkt nur, wenn dieser Matrose handelt. Jedes zweite Wohnhaus (2., 4., 6.) schafft einen Platz mehr; ist alles besetzt, ersetzt der neue einen alten: erst in der Auslage <b>Ersetzen</b> wählen, dann den Matrosen antippen, der gehen soll. Der neue geht im Hafen an Bord und kann sofort handeln; liegt dein Schiff draußen, wartet er, bis du einläufst. <b>Bestechen:</b> In der Taverne holst du wartende Matrosen und Angestellte aus neuen Wohnhäusern für ${A.BRIBE_FEE.gold} Gold und ${A.BRIBE_FEE.fame} Ruf je Person sofort, ohne Arbeiter, so oft du willst. Ersetzt er jemanden, der in dieser Runde schon dran war, ist er erst nächste Runde wieder frei.</p>
    <p><b>Fachleute</b> (in der Taverne, je einmal, einmalig bezahlt, ohne eigenen Zug): 🪚 Schreiner und 🧱 Maurer sparen beim Bauen 1 Holz bzw. 1 Stein, 🔭 Wissenschaftler bringt in geraden Runden 1 Wissen, 🎩 Politiker (braucht den Regierungssitz) halbiert die Goldkosten für Einfluss.</p>
    <p><b>Tausch:</b> Im Handelshaus 2 Holz gegen 1 Stein oder umgekehrt, als Stadtaktion.</p>
    <p><b>Abholen lassen:</b> Im Handelshaus bringt ein Flugschiff Fracht und geschleppte Bruchstücke für ${A.PICKUP_FEE} Gold heim, während du draußen bist. Du wählst, was mitkommt; einmal je Runde, ohne Arbeiter, auch im Finale.</p>
    <p><b>Gutscheine:</b> Manche Ereignisse schenken einmal „Anheuern“ (Matrose oder Fachleute) oder „Handeln“, auch ohne Taverne oder Handelshaus. Solange du einen hast, ist der Reiter „Leute“ bzw. „Handel“ offen und mit 🎟️ markiert. Die nächste Aktion dort braucht keinen Arbeiter und verbraucht den Gutschein; die Kosten fallen an.</p>
    <p><b>Wohnhäuser:</b> Das 1., 3. und 5. bringt einen Angestellten, das 2., 4. und 6. einen Matrosenplatz. <b>Höchstens ${A.MAX_CREW} Leute</b> samt Anführer: Wer voll ist, bekommt niemanden mehr dazu, kann aber noch Matrosen gegen bessere tauschen.</p>
    <p>Wer was kann, zeigt die große Charakterkarte: Person unter „Personal“ antippen.</p></details>
    <details name="rules"><summary>Funde und Gebäudeaufträge</summary>
    <p><b>Inselfunde:</b> Manchmal liegt beim Ernten etwas zwischen den Wurzeln. Du nimmst es <b>statt</b> der Ressourcen mit. ${Object.values(A.FINDS).map((f) => `${f.icon} ${f.name}: ${f.text}.`).join(' ')}</p>
    <p><b>Gebäudeaufträge:</b> Jedes öffentliche Gebäude, das steht, hängt einen Auftrag aus. Erfüllen ist eine Stadtaktion, offen für alle, und bringt Ruf, meist auch eine Stufe Einfluss. Ein neuer folgt in der nächsten Runde. Das abgegebene Material geht <b>nicht</b> ins Stadtlager.</p></details>
    <details name="rules"><summary>Kamera und Stadt</summary>
    <p><b>Kamera mit Maus:</b> rechte Taste ziehen dreht, Umschalt + Ziehen verschiebt, das Mausrad zoomt. <b>Am Touchscreen:</b> ein Finger dreht und neigt, zwei Finger spreizen oder zusammenziehen zoomt, zwei Finger gemeinsam ziehen verschiebt. <b>Auf dem Handy</b> verschwindet die Bedienung, sobald du die Karte berührst; der Knopf „Bedienung zeigen“ holt sie zurück. Die Ebenen haben Farben: <b style="color:var(--level-0)">Unten</b>, <b style="color:var(--level-1)">Mitte</b>, <b style="color:var(--level-2)">Oben</b>.</p>
    <p><b>Stadt:</b> Klick auf den Turm oder die Felder darum. Die Bewohner stehen vor ihren Gebäuden und haben Geschichten und Aufgaben (angenommene Aufgaben – goldener Ring: läuft, grüner Ring: bereit zum Abgeben). Ansprechen kannst du sie, wenn dein Schiff im Hafen liegt; höchstens 3 Aufträge sind gleichzeitig offen. Deine Gegner erledigen dieselben Aufträge für sich, nach denselben Regeln. Die Ansicht „Stadt“ blendet den Ätherraum aus, „Übersicht“ zeigt wieder alles. Annehmen und Zuhören kostet keinen Arbeiter. Was du den Leuten bringst, geht <b>nicht</b> ins Stadtlager.</p></details>
    <details name="rules"><summary>Wind und Einschläge</summary>
    <p>Die Pfeile zeigen, wohin der Wind die Inseln am Rundenende treibt. Rammen sie dein Schiff, gibt es Schaden. In Runde 7 erwacht der Schlundwyrm.</p>
    <p><b>Abfangen:</b> Wer eine Insel zerschießt, die sonst die Stadt träfe, erhält ${A.RESCUE_FAME} Ruf und 1 Fähnchen, auch für ein fremdes Viertel.</p>
    <p><b>Einschläge:</b> Eine Insel, die in die Stadt treibt, zerbricht dort und beschädigt so viele Gebäude, wie ihre Wucht angibt (Widerstand 1–2: 1, 3: 2, 4: 3; bis Runde 3 immer 1). ${trio ? 'Getroffen wird, was auf dieser Seite des Turms steht: eines der drei Viertel oder die öffentlichen Gebäude.' : 'Je nach Turmseite trifft es dein Viertel, das des Rivalen oder die öffentlichen Gebäude.'} Beschädigte Gebäude wirken und zählen nicht; ein Treffer auf ein Viertel, in dem schon alles beschädigt ist, zerstört eines. <b>Abfangen</b> mit dem Schiff verhindert den Einschlag (Arbeiterwert + Kanonen mindestens Wucht + 1). <b>Reparieren</b> ist eine Stadtaktion: je Gebäude 1 Holz oder Stein, mit jeder heilen Werkstatt eines mehr. Abfangen und öffentliche Reparatur bringen Fähnchen.</p>
    <p><b>Schaden im eigenen Viertel</b> wirkt sofort und kostet je Gebäude ${A.BROKEN_FAME} Ruf. <b>Wohnhaus:</b> Ein Angestellter zählt nur noch ${A.DULL_VALUE}, gibt es keinen mehr, ein Matrose. <b>Werkstatt:</b> Der Bonus von +1 fällt weg. <b>Labor:</b> kein Gold je Runde, kein Ätherschild. Die Reparatur stellt alles sofort wieder her, den Ruf eingeschlossen. Ist ein Gebäude zerstört, bringt das erst der Neubau zurück.</p></details>
    <details name="rules"><summary>Bestien</summary>
    <p>Jede Bestie zeigt, <b>in wie vielen Runden</b> sie angreift. Dann fällt sie über das nächste Schiff außerhalb des Hafens her, egal wie weit es ist. ${Object.values(A.BEASTS).map((k) => `<b>${k.name}:</b> ${k.trait}.`).join(' ')} Der Schatzwal (Stärke 6, 2 Treffer) bringt je Treffer Gold, mit dem letzten auch einen Inselfund. <b>Verlierst du einen Angriff</b> auf eine Bestie, kostet das 3 Schaden (Schlundwyrm 4) und deine Fracht, und dein Schiff flieht in den Hafen. Besiege sie vorher oder liege im Hafen: Dort wartet sie, bis jemand ausläuft. Neue Bestien tauchen regelmäßig auf, und <b>Lärm lockt sie an</b>: beim Ernten (besonders wenn ein Wagnis misslingt), beim Entern und beim Kämpfen.</p>
    <p>Jeder Treffer schwächt den <b>Schlundwyrm</b>: Seine Stärke sinkt von 10 auf 9, dann auf 8. Jeder Treffer bringt Beute: 3 Ruf, 3 Ruf, dann 4 Ruf, 2 Wissen und 1 Gold. Ab seinem Erwachen trifft der <b>Schlundwyrm</b> jede Runde bei jedem Spieler ein Gebäude im eigenen Viertel: erst die heilen, dann die beschädigten, die dabei zerstört werden. Steht im Viertel keines mehr, trifft es ein öffentliches Gebäude. <b>Sind alle Gebäude zerstört, haben alle verloren</b> (der Regierungssitz im Turm zählt nicht). Ätherschild und Stadtgeschütz fangen den Treffer ab, müssen danach aber neu geladen werden.</p></details>
    <details name="rules"><summary>Schutz</summary>
    <p><b>Kampf und Abfangen:</b> Werkstätten zählen hier nicht mit. Mehr Stärke bringen Kanonen.</p>
    <p><b>Luftkampf:</b> Der Sieger erbeutet Fracht (sonst 1 Gold) und eine Kanone und bekommt 1 Ruf. Ranghöher ist, wer mindestens 3 Ruf mehr hat. Wer einen Ranghöheren besiegt, bekommt 3 Ruf, der Verlierer verliert 2. Wer als Ranghöherer angreift, wird geächtet: 2 Ruf weg, auch bei einem Sieg. Schicksalsmarken verbessert die Militärleiste.</p>
    <p><b>Schiff reparieren</b> geschieht im Hafen von selbst und kostet 1 Material je Schaden; jede heile Werkstatt macht einen kostenlos. Ohne Material bleiben höchstens 2 Schäden.</p>
    <p><b>Ätherschild:</b> Mit einem heilen Labor fängt er 1 Schaden am Schiff oder 1 Wucht gegen dein Viertel ab. <b>Stadtgeschütz:</b> Steht der Regierungssitz und hast du eine heile Werkstatt, senkt es die Wucht gegen dein Viertel oder die öffentlichen Gebäude (1 ab Militär 1, 2 ab Militär 3). Beide laden sich mit jedem Wind neu, außer nach einem Treffer des Schlundwyrms: Dann bleibt die Ladung leer, bis du sie ohne Arbeiter für 1 Holz oder Stein neu lädst (Reiter „Bauen“). Solange der Schild leer ist, ist auch das Schiff ungeschützt. Beschädigte Gebäude geben keinen Bonus, bis sie repariert sind. Der <b>Regierungssitz</b> wird im Turm wieder aufgebaut, ihn erreicht kein Einschlag.</p></details>
    <details name="rules"><summary>Einfluss</summary>
    <p>Drei Leisten mit je ${A.MAX_LEVEL} Stufen. Jede Stufe wirkt sofort und dauerhaft. <b>Kosten:</b> Stufe 1 und 2 je 1 Wissen oder 2 Gold, Stufe 3 und 4 das Doppelte, Stufe 5 und 6 das Dreifache. Der Politiker halbiert das Gold. Altes Siegel und Gebäudeaufträge bringen eine Stufe ohne diese Kosten.</p>
    ${Object.entries(A.TRACKS).map(([id, name]) => `<p><b>${name}:</b> ${A.LEVEL_TEXT[id].map((t, i) => `${i + 1}. ${t}`).join(' · ')}</p>`).join('')}</details>
    <details name="rules"><summary>Ende und Finale</summary>
    <p><b>Reihenfolge:</b> Den Regierungssitz kann man erst errichten, wenn Handelshaus oder Taverne steht.</p>
    <p><b>Ende:</b> Das Kriegsdenkmal lässt sich erst errichten, wenn Handelshaus, Taverne und Regierungssitz stehen. Steht es, folgen noch genau 3 Runden. Steht es bis Runde 10 nicht, sind die Runden 10 bis ${A.MAX_ROUND} das Finale.</p>
    <p><b>Im Finale</b> schützt der Hafen nicht vor Angriffen. Ein Sieg über Ranghöhere bringt 6 Ruf, der Verlierer verliert 4. Wer Ranghöhere angreift, kämpft mit +1, ab 8 Ruf Rückstand mit +2. Kanonen gibt es auch ohne Handelshaus (Schwarzmarkt, 3 Gold).</p>
    <p><b>Anflug mit Angriff:</b> Liegst du im Finale (frühestens ab Runde 7) mindestens ${A.RAID_GAP} Punkte hinter dem Führenden, darfst du sein Schiff in einem Einsatz anfliegen und angreifen, so weit dein Arbeiter fliegen kann. Er steht dann unter „Kämpfen“ zur Wahl.</p>
    <p><b>Letzte Fahrt</b> (experimentell): Liegst du im Finale mindestens 8 Ruf zurück, ${trio ? ' (gemessen am Führenden)' : ''} darfst du einmal je Partie mit einem Äther-Einsatz alles wagen. Würfel 4–6: +${A.RIDE_FAME} Ruf. Sonst ist die Fracht weg und das Schiff nimmt ${A.RIDE_DMG} Schaden. Die Forschungsboni (Neuwurf und +1) zählen mit.</p>
    <p><b>Sieg:</b> Die meisten Punkte: Ruf + 2 je heilem Wohnhaus + Einfluss. <b>Einfluss ist ein Wettstreit:</b> Wer in Militär, Wirtschaft oder Forschung die höhere Stufe hat, ${trio ? 'bekommt 6 Punkte, der Zweite 3, der Dritte nichts. Teilen sich zwei die Spitze, bekommen sie je 4. Liegen zwei gleichauf hinter einem, je 1. Stehen alle gleich, je 3. Stufe 0 bringt nie Punkte.' : `bekommt ${A.CONTEST} Punkte, bei Gleichstand beide ${A.CONTEST / 2}.`} Der Punktestand oben zeigt die Rechnung.</p></details>`;

  /* ---------- Menü, Plätze und Spielraum ---------- */
  const store = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const keep = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* gesperrt oder voll */ } };
  const rooms = () => store('aether.rooms', {});
  const remember = (code, data) => keep('aether.rooms', { ...rooms(), [code]: data });
  function forget(code) {
    const all = rooms();
    delete all[code];
    keep('aether.rooms', all);
    localStorage.removeItem('aether.room.' + code);
    if (localStorage.getItem('aether.last') === code) localStorage.removeItem('aether.last');
  }
  const linkOf = (code) => `${location.origin}${location.pathname}?raum=${code}`;
  const heroName = (s) => A.heroOf(s).name;

  /* Alles, was zu einer Partie gehört, aber nicht im Spielstand steht */
  function reset() {
    quests = St.log(); past = []; sel = null; mode = 'fly'; forced = null; tipShown = null; goal = null; news = []; seenLog = 0; told = 0;
    busy = acting = fast = false; mover = null; staged = null; calmWind = false; shown = null; replacing = null; armed = null; heard = 0;
    reported = 0; seenMoments = new Set(); story = [];
  }
  /* Die laufende Partie verlassen, gespeichert ist sie schon */
  function leave() {
    const link = online?.link;
    online = null; G = null; chain = Promise.resolve();
    quiet();
    busy = acting = false; staged = null; calmWind = false;
    $('news').replaceChildren();
    /* Aufräumen darf den Weg zurück nie versperren */
    for (const f of [() => link?.close(), Snd.stop, () => skip()]) try { f(); } catch (e) { console.error(e); }
  }

  /* Das ✕ einer Online-Partie: Gäste nehmen sie nur aus ihrer Liste, der Einlader (immer Platz 0) kann sie auch für alle löschen */
  function dropRoom(code) {
    const mine = rooms()[code];
    if (mine?.seat !== 0) { forget(code); return start(); }
    modal(`<h2>Online-Partie ${code}</h2><p><b>Endgültig löschen</b> entfernt die Partie sofort für alle Mitspieler. Das lässt sich nicht rückgängig machen.</p>
      <p>Nimmst du sie nur aus deiner Liste, können die anderen sie noch öffnen. Du kommst dann aber nicht mehr hinein und kannst sie auch nicht mehr löschen.</p><p class="note warn" hidden></p>
      ${foot({ back: '<button data-x="back" class="quiet">Abbrechen</button>', more: '<button data-x="list">Nur aus meiner Liste</button>', main: '<button data-x="delete" class="danger">Endgültig löschen</button>' })}`, async (b) => {
      if (b.dataset.x === 'delete') {
        const buttons = dlg.querySelectorAll('button');
        buttons.forEach((x) => { x.disabled = true; });
        try { await Net.remove(code, mine.token); } catch (e) {
          buttons.forEach((x) => { x.disabled = false; });
          const note = dlg.querySelector('.note');
          note.textContent = `Nicht gelöscht: ${e.message}`; note.hidden = false;
          return fit();
        }
      }
      if (b.dataset.x !== 'back') forget(code);
      start();
    }, 'ask');
  }

  /* Die Champion-Auswahl; taken sind schon vergeben */
  function picker(head, onPick, { taken = [], extra = '', onExtra = () => {} } = {}) {
    const heroes = Object.entries(A.HEROES).map(([id, h]) => {
      const faces = ['f', 'm'].map((look) => {
        const v = A.heroOf({ hero: id, look });
        return `<button data-h="${id}" data-look="${look}" ${taken.includes(id) ? 'disabled' : ''} aria-label="${v.name}, ${v.title}, ${look === 'f' ? 'weiblich' : 'männlich'}">${Card.portrait(`${id}-${look}`, true)}<b>${v.name}</b><span class="dim">${taken.includes(id) ? 'vergeben' : v.title}</span></button>`;
      }).join('');
      return `<section style="--who:${h.color}"><div class="looks">${faces}</div><p>Äther ${h.ether} · Stadt ${h.city}<br>${h.text}</p></section>`;
    }).join('');
    const again = () => picker(head, onPick, { taken, extra, onExtra });
    modal(`${head}<p class="dim"><b>Äther:</b> Flugweite, Entern und Kampf draußen · <b>Stadt:</b> Geschick beim Anheuern und Bauen</p><div class="heroes">${heroes}</div>${extra}`, (b) => {
      if (!b.dataset.h) return onExtra(b);
      const hero = b.dataset.h, look = b.dataset.look;
      if (hero === 'brida') return pickTracks((picks) => onPick({ hero, look, picks }), again);
      onPick({ hero, look, picks: [] });
    }, 'pick');
  }

  function pickTracks(done, back) {
    const buttons = Object.entries(A.TRACKS).map(([id, name]) => `<button class="opt" data-p="${id}"><b>${name}</b><small>${A.LEVEL_TEXT[id][0]}</small></button>`).join('');
    modal(`<h2>Baupläne</h2><p>Auf welcher Einflussleiste beginnst du mit Stufe 1?</p>${buttons}${foot({ back: '<button data-back="1" class="quiet">Zurück</button>' })}`, (b) => (b.dataset.back ? back() : done([b.dataset.p])), 'ask');
  }

  /* Startbildschirm: neue Partie, laufende Partien, Einladung per Code */
  function start() {
    leave();
    localStorage.removeItem('aether.last');                // Neuladen führt nicht zurück in den verlassenen Raum
    const solo = store(SAVE, null), list = Object.entries(rooms()).sort((a, b) => b[1].at - a[1].at);
    const games = (solo?.v === 2 && solo.G && !solo.G.over ? `<button class="opt" data-solo="1"><b>▶ Weiter gegen die KI</b><small>Runde ${solo.G.round}${solo.G.players.length > 2 ? ' · zu dritt' : ''}</small></button>` : '') +
      list.map(([code, mine]) => `<div class="gamerow"><button class="opt" data-room="${code}"><b>▶ Online-Partie ${code}</b><small data-status="${code}">…</small></button><button class="x" data-forget="${code}" aria-label="${mine.seat === 0 ? 'Entfernen oder löschen' : 'Aus der Liste nehmen'}" title="${mine.seat === 0 ? 'Entfernen oder löschen' : 'Aus der Liste nehmen'}">✕</button></div>`).join('');
    picker('<h2>Aethercore</h2><p>Die Welt ist zerbrochen. Wer führt künftig den Rat der Turmstadt? Wähle deinen Champion.</p>', seats, {
      extra: `${games && `<div class="or">oder weiterspielen</div>${games}`}<div class="or">oder einer Einladung folgen</div>
        <div class="inline"><label class="field">Einladungscode<input id="code" maxlength="6" placeholder="6 Zeichen" autocomplete="off"></label><button data-code="1">Mit Code beitreten</button></div>
        ${foot({ back: '<button data-story="1" class="quiet">Vorgeschichte ansehen</button>' })}<p class="dim"><a href="datenschutz.html" target="_blank" style="color:inherit">Datenschutz</a></p>`,
      onExtra: (b) => {
        const d = b.dataset;
        if (d.story) return intro();
        if (d.solo) { dlg.close(); return resume(); }
        if (d.room) return enterRoom(d.room);
        if (d.forget) return dropRoom(d.forget);
        if (d.code) { const code = dlg.querySelector('#code').value.trim().toUpperCase(); if (/^[A-Z2-9]{6}$/.test(code)) openLink(code); }
      },
    });
    for (const [code, mine] of list) {
      Net.info(code).then((r) => {
        const el = dlg.querySelector(`[data-status="${code}"]`), others = r.seats.filter((s, i) => s && i !== mine.seat).map(heroName);
        if (!el) return;
        const free = r.seats.filter((s) => !s).length;
        el.textContent = !r.started ? `wartet auf ${free > 1 ? `${free} Mitspieler` : 'Mitspieler'}${others.length ? ` · mit ${others.join(', ')}` : ''}` : r.over ? 'beendet'
          : !r.n || r.turn.includes(mine.seat) ? `Du bist dran · gegen ${A.listText(others)}` : `${A.listText(r.turn.map((i) => heroName(r.seats[i])))} ist dran`;
      }).catch((e) => { const el = dlg.querySelector(`[data-status="${code}"]`); if (el) el.textContent = e.message; });
    }
  }

  /* Zu zweit oder zu dritt, und wer sitzt auf den anderen Plätzen: nur die KI (dann läuft alles auf diesem Gerät)
     oder auch Menschen per Link. Freie Plätze kann der Einlader später im Raum an die KI geben. */
  let table = store('aether.table', 2) === 3 ? 3 : 2;
  function seats(mine, note = '') {
    const others = Object.keys(A.HEROES).filter((h) => h !== mine.hero), foe = table - 1;
    const choose = others.map((h) => `<option value="${h}">${heroName({ hero: h })}</option>`).join('');
    const fields = Array.from({ length: foe }, (_, n) => `<label class="field">${foe > 1 ? `${n + 1}. Champion der KI` : 'Champion der KI'}<select data-foe="${n}"><option value="">zufällig</option>${choose}</select></label>`).join('');
    const size = (n, text) => `<button data-size="${n}" class="pill ${table === n ? 'on' : ''}" aria-pressed="${table === n}">${text}</button>`;
    modal(`<h2>Mitspieler</h2><p>Du spielst <b>${heroName(mine)}</b>. Wie viele spielen mit?</p>
      <div class="bar sizes" role="group" aria-label="Zahl der Spieler">${size(2, 'Zu zweit')}${size(3, 'Zu dritt')}</div>
      <div class="or">nur gegen die KI</div>
      <div class="inline">${fields}</div>
      <div class="bar"><button data-x="ai">🤖 ${foe > 1 ? 'Gegen zwei KI-Gegner' : 'Gegen die KI'} spielen</button></div>
      <div class="or">oder mit Menschen</div><button data-x="invite" class="opt"><b>🔗 Mitspieler einladen</b><small>Du bekommst einen Link. Wer ihn öffnet, spielt mit, auf dem eigenen Gerät.${foe > 1 ? ' Er gilt für beide Plätze; einen freien Platz kannst du auch der KI geben.' : ''}</small></button>
      ${note ? `<p class="note warn">${note}</p>` : ''}${foot({ back: '<button data-x="back" class="quiet">Zurück</button>' })}`, (b) => {
      if (b.dataset.size) {
        table = +b.dataset.size; keep('aether.table', table);
        seats(mine);
        return dlg.querySelector('.sizes .on').focus();
      }
      if (b.dataset.x === 'back') return start();
      if (b.dataset.x === 'ai') return launch(mine, [...dlg.querySelectorAll('[data-foe]')].map((x) => x.value));
      b.disabled = true;
      Net.create(mine, table).then((r) => {
        remember(r.code, { token: r.token, seat: r.seat, at: Date.now() });
        enterRoom(r.code);
      }).catch((e) => seats(mine, e.message));
    }, 'ask');
    /* Kein Champion doppelt: Was der eine nimmt, ist beim anderen gesperrt */
    const selects = [...dlg.querySelectorAll('[data-foe]')];
    const block = () => selects.forEach((x) => [...x.options].forEach((o) => { o.disabled = !!o.value && selects.some((y) => y !== x && y.value === o.value); }));
    selects.forEach((x) => { x.onchange = block; });
  }

  const chance = (list) => list[Math.floor(Math.random() * list.length)];
  const onePick = (picks) => (picks?.length ? picks : [chance(Object.keys(A.TRACKS))]);

  /* picks: gewählte Champions der KI, leer = zufällig */
  function launch(mine, picks) {
    const heroes = [mine.hero, ...picks];
    for (let i = 1; i < heroes.length; i++) if (!heroes[i]) heroes[i] = chance(Object.keys(A.HEROES).filter((h) => !heroes.includes(h)));
    leave(); reset(); sit(0);
    G = A.newGame({ heroes, looks: heroes.map((_, i) => (i ? chance(['f', 'm']) : mine.look)), tracks: heroes.map((_, i) => (i ? onePick() : mine.picks)), humans: [0] });
    G.placing = true;
    seenLog = G.log[0]; told = G.logged || 0;
    view.preset('over');
    dlg.close();
    shown = scores(G.players[me]);
    render();
  }

  /* Gespeicherte Partie gegen die KI fortsetzen; false, wenn es keine gibt oder sie nicht lesbar ist */
  function resume() {
    try {
      const s = store(SAVE, null);
      if (s?.v !== 2) return false;
      leave(); reset(); sit(0);
      ({ G, quests, past, sel, news, seenLog, told, reported, story, heard = 0 } = s);
      seenMoments = new Set(s.seen);
      shown = scores(G.players[me]);
      view.preset('over');
      if (G.placing) render();
      else run(() => advance(true));                     // lässt auch einen unterbrochenen Gegnerzug weiterlaufen
      return true;
    } catch { return false; }
  }

  /* Ein Einladungslink oder Code: eigenen Platz wieder einnehmen oder einen freien wählen */
  function openLink(code, note = '') {
    if (rooms()[code]) return enterRoom(code, true);
    leave();
    const lost = (text) => modal(`<h2>Einladung ${code}</h2><p class="note warn">${text}</p>${foot({ main: '<button class="primary">Zum Startbildschirm</button>' })}`, start, 'ask');
    Net.info(code).then((r) => {
      if (r.started) return lost('Alle Plätze sind schon besetzt.');
      const taken = r.seats.filter(Boolean).map((s) => s.hero);
      picker(`<h2>Einladung von ${heroName(r.seats[0])}</h2><p>${r.size > 2 ? `Ihr spielt zu dritt${r.seats.filter(Boolean).length > 1 ? `, ${A.listText(r.seats.filter(Boolean).map(heroName))} sitzen schon am Tisch` : ''}. ` : ''}Wähle deinen Champion.</p>${note ? `<p class="note warn">${note}</p>` : ''}`, (mine) => {
        Net.join(code, mine, r.size).then((j) => {
          remember(code, { token: j.token, seat: j.seat, at: Date.now() });
          enterRoom(code);
        }).catch((e) => openLink(code, e.message));
      }, { taken, extra: foot({ back: '<button data-x="1" class="quiet">Ablehnen</button>' }), onExtra: start });
    }).catch((e) => lost(e.message));
  }

  /* own: über den eigenen Einladungslink gekommen */
  function enterRoom(code, own = false) {
    const mine = rooms()[code];
    if (!mine) return start();
    leave(); reset(); sit(mine.seat);
    const s = store('aether.room.' + code, null);
    if (s) {
      ({ quests, past, sel, news, seenLog, told, reported, story, heard } = s);
      seenMoments = new Set(s.seen);
    }
    remember(code, { ...mine, at: Date.now() });
    localStorage.setItem('aether.last', code);
    const room = { code, n: 0, turn: [], room: null, saved: s, unsent: null, own, yieldAt: {}, timers: [] };
    online = room;
    modal(`<h2>Spielraum</h2><p>Verbinde …</p>${foot({ back: '<button class="quiet">Zum Startbildschirm</button>' })}`, start, 'lobby');
    room.link = Net.connect(code, mine.token,
      (msg) => {
        if (online !== room) return;
        if (msg.t === 'wait') return waits(room, msg.wait);
        if (msg.turn && msg.actor !== undefined) turnNews(room, msg);
        /* Wer wo sitzt, gilt sofort: auch eine gerade laufende KI-Folge muss dann anhalten */
        if (msg.t === 'room' && room.n) { room.room = msg.room; if (msg.turn) room.turn = msg.turn; }
        run(() => (online === room ? receive(msg) : null));
      },
      (status) => {
        if (online !== room) return;
        if (status === 'denied') { forget(code); return start(); }
        if (status === 'deleted') {
          forget(code); leave();
          return modal(`<h2>Partie gelöscht</h2><p>Wer dich eingeladen hat, hat die Online-Partie ${code} für alle gelöscht.</p>${foot({ main: '<button class="primary">Zum Startbildschirm</button>' })}`, start, 'ask');
        }
        render();
      });
  }

  /* Nr. 38: melden, wenn man online wieder dran ist und das Spiel gerade nicht zu sehen ist */
  const BELL = 'aether.notify', TITLE = document.title;
  const canNotify = () => 'Notification' in window;
  const bellOn = () => canNotify() && Notification.permission === 'granted' && localStorage.getItem(BELL) === '1';
  function bell() {
    if (!canNotify()) return '';
    if (Notification.permission === 'denied') return '<button class="pill" disabled>🔕 Meldungen im Browser blockiert</button>';
    return `<button data-bell="1" class="pill" aria-pressed="${bellOn()}">${bellOn() ? '🔕 Nicht mehr melden' : '🔔 Melden, wenn ich dran bin'}</button>`;
  }
  const worker = () => navigator.serviceWorker?.register('sw.js').catch((e) => console.error(e));
  async function toggleBell() {
    if (bellOn()) localStorage.removeItem(BELL);
    else if (await Notification.requestPermission() === 'granted') { localStorage.setItem(BELL, '1'); await worker(); }
    if (G) renderActions();
  }
  function quiet() {
    document.title = TITLE;
    navigator.serviceWorker?.getRegistration().then((r) => r?.getNotifications({ tag: 'aether-turn' })).then((list) => list?.forEach((n) => n.close())).catch(() => {});
  }
  /* state kommt vom Raum oder geht an ihn: nur der Wechsel zu „ich entscheide“ zählt, nicht der Stand beim ersten Verbinden */
  function turnNews(room, { turn, actor, over, G: sent }) {
    const before = room.mine;
    room.mine = !(over || sent?.over) && actor === me && turn.includes(me);
    if (!room.mine) return quiet();
    if (before !== false || !document.hidden) return;
    document.title = `● Du bist dran – ${TITLE}`;
    if (bellOn()) ping(room.code);
  }
  async function ping(code) {
    const text = { body: `Online-Partie ${code}: Du bist am Zug.`, tag: 'aether-turn', data: linkOf(code) };
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg?.active) return await reg.showNotification('Aethercore', text);
      const n = new Notification('Aethercore', text);
      n.onclick = () => { window.focus(); n.close(); };
    } catch (e) { console.error(e); }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) quiet(); });

  /* Nr. 36: ab wann der Einlader an die KI übergeben darf; zum Zeitpunkt selbst neu zeichnen */
  function waits(room, wait) {
    const redraw = () => { if (online === room && G && !busy) renderActions(); };
    room.timers.forEach(clearTimeout);
    room.yieldAt = Object.fromEntries(Object.entries(wait).map(([i, ms]) => [i, Date.now() + ms]));
    room.timers = Object.values(wait).filter(Boolean).map((ms) => setTimeout(redraw, ms + 100));
    redraw();
  }

  const humans = () => online.room.seats.flatMap((s, i) => (s?.kind === 'human' ? [i] : []));

  async function receive(msg) {
    if (msg.t === 'welcome') {
      online.room = msg.room;
      if (online.room.seats[me].kind === 'ai') online.link.send({ t: 'ai', seat: me, on: false });   // zurück am Platz
      /* Der letzte eigene Einsatz kam nicht an und niemand war seither dran: nachreichen */
      if (online.unsent && msg.n === online.unsent.n - 1) { online.link.send(online.unsent); return render(); }
      online.unsent = null; online.n = msg.n; online.turn = msg.turn;
      if (!msg.n) return opening();
      return adopt(msg.G, 'welcome');
    }
    if (msg.t === 'room') {
      online.room = msg.room;
      if (msg.turn) online.turn = msg.turn;
      if (!online.n) return opening();
      if (!G) return;
      seatsChanged();
      if (blocked()) return render();
      return advance(true, null, { drive: !!online.room.seats[me].host });
    }
    if (msg.t === 'state') { online.n = msg.n; online.turn = msg.turn; return adopt(msg.G, 'live'); }
    if (msg.t === 'ok') { online.unsent = null; return; }
    if (msg.t === 'stale') {                              // jemand war schneller: es gilt der Stand im Raum
      online.unsent = null; online.n = msg.n; online.turn = msg.turn;
      if (msg.G) { dlg.close(); return adopt(msg.G, 'welcome'); }
      return opening();
    }
  }

  /* Noch kein Spielstand: warten, oder ihn erzeugen, sobald alle Plätze besetzt sind */
  function opening() {
    const room = online.room;
    if (!room.started) return waiting();
    const s = room.seats;
    G = A.newGame({ heroes: s.map((x) => x.hero), looks: s.map((x) => x.look), tracks: s.map((x) => onePick(x.picks)), humans: humans(), online: true });
    G.placing = humans();
    const fresh = G;
    send();
    G = null;
    return adopt(fresh, 'welcome');
  }

  function waiting() {
    const code = online.code, url = linkOf(code), list = online.room.seats, mine = list[me], free = list.flatMap((s, i) => (s ? [] : [i]));
    const others = Object.keys(A.HEROES).filter((h) => !list.some((s) => s?.hero === h)), many = free.length > 1;
    const copy = '<button data-x="copy"XX>📋 Link kopieren</button>';
    const rows = list.map((s, i) => `<tr class="${s ? 'ok' : ''}"><th scope="row">${s ? `${i === me ? 'Du · ' : ''}${heroName(s)}` : list.length > 2 ? `Platz ${i + 1}` : 'Mitspieler'}</th><td>${!s ? '⏳ noch nicht da' : s.kind === 'ai' ? '🤖 KI' : '✓ bereit'}</td></tr>`).join('');
    modal(`<h2>Mitspieler einladen</h2>
      ${online.own ? '<p class="note">Das ist deine eigene Einladung, du sitzt schon am Tisch. Zum Ausprobieren öffne den Link in einem privaten Fenster oder auf einem anderen Gerät.</p>' : ''}
      <ol class="steps"><li>${many ? 'Schick denselben Link an beide Mitspieler.' : 'Schick den Link an deinen Mitspieler.'}</li><li>${many ? 'Sie öffnen ihn und wählen ihre Champions.' : 'Er öffnet ihn und wählt seinen Champion.'}</li><li>${many ? 'Sind alle Plätze besetzt, geht es hier von selbst los.' : 'Dann geht es hier von selbst los.'}</li></ol>
      <label class="field">Einladungslink<input readonly value="${url}"></label>
      <p class="dim">Oder den Code <b class="code">${code}</b> auf dem Startbildschirm eingeben.</p>
      <table class="table"><tbody>${rows}</tbody></table>
      <p class="dim">Du musst nicht warten: Die Partie bleibt gespeichert und steht auf dem Startbildschirm unter „oder weiterspielen“.</p>
      ${mine.host ? `<details><summary>${list.length > 2 ? 'Einen freien Platz der KI geben' : 'Doch gegen die KI spielen'}</summary><div class="inline"><label class="field">Champion der KI<select id="foe">${others.map((h) => `<option value="${h}">${heroName({ hero: h })}</option>`).join('')}</select></label><button data-x="ai">🤖 KI übernimmt</button></div></details>` : ''}
      ${foot({ back: '<button data-x="menu" class="quiet">Zum Startbildschirm</button>',
        more: navigator.share ? copy.replace('XX', '') : '',
        main: navigator.share ? '<button data-x="share" class="primary">🔗 Link teilen</button>' : copy.replace('XX', ' class="primary"') })}`, (b) => {
      const x = b.dataset.x;
      if (x === 'menu') return start();
      if (x === 'share') return share('Spielst du Aethercore mit mir?', url, b);
      if (x === 'copy') return copyText(url, b, dlg.querySelector('input'));
      if (x === 'ai') online.link.send({ t: 'ai', seat: free[0], on: true, hero: dlg.querySelector('#foe').value, look: chance(['f', 'm']), picks: [] });
    }, 'lobby');
    dlg.querySelector('details')?.addEventListener('toggle', fit);
  }

  /* Teilen-Menü des Geräts, sonst in die Zwischenablage */
  async function share(text, url, button) {
    if (!navigator.share) return copyText(`${text} ${url}`, button);
    try { await navigator.share({ text, url }); }
    catch (e) { if (e.name !== 'AbortError') copyText(`${text} ${url}`, button); }   // abgebrochen heißt: nicht gewollt
  }

  /* Der Knopf meldet kurz den Erfolg. Klappt es nicht, steht der Link markiert im Feld. */
  async function copyText(text, button, field) {
    const label = button.innerHTML;
    let ok = true;
    try { await navigator.clipboard.writeText(text); }
    catch { ok = false; }
    if (!ok && field) { field.select(); ok = document.execCommand('copy'); }
    button.textContent = ok ? '✅ Link kopiert' : field ? '⚠️ Bitte selbst kopieren' : '⚠️ Kopieren nicht erlaubt';
    setTimeout(() => { button.innerHTML = label; }, 2500);
  }

  function seatsChanged() {
    G.humans = humans();
    if (Array.isArray(G.placing)) G.placing = G.placing.filter((i) => !isAI(i));
    G.players.forEach((P, i) => { if (isAI(i)) { delete P.spill; delete P.mend; } });
  }

  /* Ein Stand aus dem Raum gilt. 'live': gerade gezogen, wird vorgeführt. 'welcome': beim Verbinden. */
  async function adopt(next, how) {
    const had = G ? Object.keys(G.built) : null, shares = G ? Math.min(G.flags[me], 3) : 0;
    const first = !G, saved = online.saved;
    G = next;
    past = how === 'welcome' && saved?.n === online.n ? saved.past : [];
    online.saved = null;
    replacing = null; armed = null; mode = 'fly'; forced = null; goal = null; tipShown = null; staged = null; calmWind = false;
    seatsChanged();
    if (dlg.open && dlg.className === 'lobby') dlg.close();
    if (first) view.preset('over');
    if (how === 'welcome') {                              // nichts nachspielen, nur berichten, was geschah
      const missed = unseen();
      if (missed.length) news = C.news(missed);
      if (!seenLog) seenLog = G.log[0];
      shown = scores(G.players[me]);
      return advance(true);
    }
    const id = had && Object.keys(G.built).find((x) => !had.includes(x));
    if (!shown) shown = scores(G.players[me]);
    return advance(false, null, { drive: false, raised: id && { id, shares } });
  }

  /* Vorspann vor der ersten Wahl; danach nur noch auf Wunsch */
  function intro() {
    window.AetherIntro.play(modal, Card.portrait('denkmal'), () => { localStorage.setItem('aether.intro', '1'); start(); });
  }

  $('help').onclick = () => { if (!dlg.open) modal(RULES(G?.players.length > 2), () => {}, 'rules', shut); };
  const speaker = () => { $('mute').innerHTML = Snd.muted() ? '🔇 Ton ist aus' : '🔊 Ton ist an'; };
  $('mute').onclick = () => { Snd.setMuted(!Snd.muted()); speaker(); Snd.play('turn'); };
  speaker();
  $('costs').onclick = () => { if (!dlg.open && G && !G.over) showCosts(); };
  $('score').onclick = () => { if (!dlg.open && G) showScore(); };
  $('influence').onclick = () => { if (!dlg.open && G) showInfluence(); };
  $('export').onclick = () => { if (!dlg.open && G) showExport(); };
  $('report').onclick = () => { if (!dlg.open && G && !G.over) showReport(); };
  $('restart').onclick = () => { if (!dlg.open) start(); };
  // Escape darf keine Entscheidung überspringen
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (dismiss) dismiss(); });
  // Ohne vorherigen Klick (etwa nach dem Neuladen) schließt der Browser trotzdem: die Taste selbst abfangen
  dlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); if (dismiss) dismiss(); } });
  window.addEventListener('resize', draw);
  window.AetherUI_view = view;
  window.AetherUI = { state: () => G };
  const invited = new URLSearchParams(location.search).get('raum')?.toUpperCase(), last = localStorage.getItem('aether.last');
  if (invited) history.replaceState(null, '', location.pathname);
  if (invited && /^[A-Z2-9]{6}$/.test(invited)) openLink(invited);
  else if (last && rooms()[last]) enterRoom(last);
  else if (!resume()) {
    start();
    if (!localStorage.getItem('aether.intro')) intro();
  }
})();
