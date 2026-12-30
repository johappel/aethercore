/* Spielansicht: drehbare Kamera. Drei Schichten: Boden (2D), Modelle (Three.js, models3d.js), Markierungen und Schrift (2D).
   Ohne Three.js werden die Modelle als einfache Prismen auf 2D gezeichnet. */
(function () {
  'use strict';
  const A = window.Aether;
  const sound = (name, delay) => window.AetherSound && window.AetherSound.play(name, delay);
  const HEIGHT = [0.35, 2.0, 3.65];                       // Flughöhe je Ebene
  const LEVEL_COLOR = ['#ff9f43', '#3fe0ff', '#ff7ad9'];  // Unten, Mitte, Oben
  const PLAYER_COLOR = ['#e9b95b', '#c96bff', '#6fb1ff'];

  const PRESETS = {
    over: { yaw: 0, pitch: 0.72, dist: 27, x: 0, y: 0.8, z: 0 },
    top: { yaw: 0, pitch: 1.5, dist: 28, x: 0, y: 0, z: 0 },
    city: { yaw: 0.5, pitch: 0.55, dist: 9.5, x: 0, y: 1.0, z: 0 },
  };

  const world = (p, y) => ({ x: Math.sqrt(3) * (p.q + p.r / 2), y: y || 0, z: 1.5 * p.r });

  /* Standplatz der Bewohner: vor ihrem Gebäude am äußeren Rand des Feldes */
  function folkAt(slot) {
    if (slot === -2) return { x: -0.8, y: 0.37, z: 0.42, turn: -0.8 };     // Schreiber vor dem Ratssaal
    if (slot < 0) return { x: 0.42, y: 0.37, z: 0.72, turn: 0.4 };
    const c = world({ q: A.DIRS[slot][0], r: A.DIRS[slot][1] }), len = Math.hypot(c.x, c.z);
    const ux = c.x / len, uz = c.z / len;
    return { x: c.x + ux * 0.62 - uz * 0.3, y: 0.37, z: c.z + uz * 0.62 + ux * 0.3, turn: Math.atan2(ux, uz) };
  }

  /* Am Touchscreen näher heran, damit die Felder unter den Finger passen; herauszoomen geht mit zwei Fingern */
  if (window.matchMedia('(pointer: coarse)').matches) for (const p of [PRESETS.over, PRESETS.top]) p.dist *= 0.82;

  function create(cv) {
    const top = cv.getContext('2d');
    let ctx = top;                                          // Zeichenziel der Hilfsfunktionen
    const layer = () => { const c = document.createElement('canvas'); cv.parentNode.insertBefore(c, cv); return c; };
    const floor = layer(), solid = layer();
    const models = window.AetherModels && window.AetherModels.create(solid, A, HEIGHT, LEVEL_COLOR, world);
    const under = models ? floor.getContext('2d') : top;
    if (!models) { floor.remove(); solid.remove(); }
    const cam = { ...PRESETS.over };
    /* Der Äther liegt als eigene Fläche ganz unten und bewegt sich von selbst */
    const backdrop = document.createElement('canvas');
    cv.parentNode.insertBefore(backdrop, cv.parentNode.firstChild);
    const sky = window.AetherSky && window.AetherSky.create(backdrop, cam);
    let goal = null, w = 0, h = 0, raf = 0, scene = null, onFrame = null;
    let inTown = false;                                    // Stadtansicht: der Ätherraum ist ausgeblendet
    const town = () => inTown && (goal || cam).dist < 13;  // herausgezoomt ist wieder alles da

    /* ---------- Animation ----------
       set() vergleicht den neuen Stand mit dem letzten: Was sich bewegt hat, gleitet; Ereignisse bekommen Ring und Schrift. */
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tweens = new Map();                             // Kennung -> { from, to, start, ms, arc }
    let before = null, game = null, effects = [], blowing = false;
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
    /* Nr. 43, 45: Bestien schweben und Rauch steigt auf. Am Touchscreen steht beides still, das spart Akku und Rechenzeit */
    const lively = !calm && !window.matchMedia('(pointer: coarse)').matches;
    const stateOf = (t, now) => {
      if (t.lead && now < t.start) return stateOf(t.lead, now);   // erst die vorige Bewegung zu Ende
      const k = calm ? 1 : Math.max(0, Math.min(1, (now - t.start) / t.ms)), e = ease(k);
      if (k >= 1) return t.to;
      const mix = (a, b) => a + (b - a) * e;
      return { q: mix(t.from.q, t.to.q), r: mix(t.from.r, t.to.r), h: mix(t.from.h, t.to.h) + Math.sin(Math.PI * e) * t.arc };
    };
    function move(id, to, ms, arc, from, delay = 0, lead = null) {
      const now = performance.now(), t = tweens.get(id);
      const at = from || (t ? stateOf(t, now) : to);
      if (t && !from && t.to.q === to.q && t.to.r === to.r && t.to.h === to.h) return;
      tweens.set(id, { from: at, to, start: now + delay, ms, arc: arc || 0, trail: blowing, lead });
    }
    const spot = (o) => ({ q: o.q, r: o.r, h: HEIGHT[o.level] });
    const effect = (at, label, color, delay, tone) => {
      effects.push({ at, label, color, start: performance.now() + (delay || 0), ms: 2800 });
      sound(tone, delay);
    };

    /* Zusammenstoß: Blitz, Trümmer, die Beteiligten ruckeln. Hier hängt später auch der Ton. */
    const CRASH_AT = 3600;                                 // ms nach Windbeginn: dann treffen sie aufeinander
    function crash(hit) {
      sound('crash', CRASH_AT);
      effects.push({ crash: true, ids: hit.ids, at: { q: hit.q, r: hit.r, h: HEIGHT[hit.level] }, start: performance.now() + CRASH_AT, ms: 1600 });
    }
    function jolt(id, o, now) {
      const e = !calm && effects.find((x) => x.crash && x.ids.includes(id) && now >= x.start && now < x.start + 800);
      if (!e) return o;
      const t = now - e.start, k = Math.sin(t / 28) * 0.2 * (1 - t / 800);
      return { ...o, q: o.q + k, h: (o.h ?? HEIGHT[o.level]) + Math.abs(k) };
    }
    function burst(e, k) {
      const p = project(world(e.at, e.at.h)), s = p.s;
      if (k < 0.3) {                                        // Blitz
        const r = s * (0.5 + k * 4), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, '#fffbe0'); g.addColorStop(0.4, '#ffb347cc'); g.addColorStop(1, '#ff5a2000');
        ctx.globalAlpha = 1 - k / 0.3; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1 - k * k;
      for (let n = 0; n < 14; n++) {                        // Trümmer fliegen und fallen
        const a = n * 2.4, far = s * (0.5 + (n % 5) * 0.22) * Math.sqrt(k) * 1.5;
        const x = p.x + Math.cos(a) * far, y = p.y + Math.sin(a) * far * 0.6 + s * 2.2 * k * k, d = s * (0.07 + (n % 3) * 0.035);
        ctx.fillStyle = ['#6b4f3a', '#948d7e', '#43a35c', '#ffd98a'][n % 4];
        ctx.save(); ctx.translate(x, y); ctx.rotate(a + k * 8); ctx.fillRect(-d / 2, -d / 2, d, d); ctx.restore();
      }
      poly(flat(world(e.at), e.at.h, 0.3 + k * 1.6), null, '#ffd98a', 4 * (1 - k) + 1);
      if (k < 0.75) text('KRACH!', world(e.at, e.at.h + 0.9 + k * 0.6), '#ffd15c', 0.55, 17);
      ctx.globalAlpha = 1;
    }

    /* ---------- Kampf (Nr. 43) ----------
       Die Engine legt in G.clash ab, wer gegen wen gekämpft hat. Die Szene: ggf. Anflug, drei Schüsse, Treffer oder
       Abwehr mit Gegenschlag. Erst danach bewegen sich die Schiffe weiter (Rückzug, Absturz). */
    const CLASH = 1700, RUSH = 700;                        // ms: Schusswechsel, davor der Anflug
    let fought = 0, duel = null;
    function brawl(G, quick) {
      const c = G.clash, fresh = c && c.n !== fought;
      fought = c ? c.n : 0;
      if (!fresh || !before || calm || quick || blowing) return 0;
      const id = 's' + c.by, was = tweens.get(id), at = spot(c.at);
      const rush = was && (was.to.q !== at.q || was.to.r !== at.r || was.to.h !== at.h) ? RUSH : 0;
      if (rush) { move(id, at, RUSH, 0.4); sound('fly'); }
      const start = performance.now() + rush, isShip = c.foe.ship !== undefined;
      duel = { ...c, start, end: start + CLASH, isShip, damage: before.map((o) => o.damage),
        fallen: !isShip && !G.beasts.some((b) => b.id === c.foe.id) };
      [0, 1, 2].forEach((n) => sound('cannon', rush + 60 + n * 150));
      if (c.won) sound('crash', rush + 700);
      else if (isShip) [0, 1].forEach((n) => sound('cannon', rush + 850 + n * 150));
      else sound('damage', rush + 1300);
      return rush + CLASH;
    }
    const duelAt = (now) => (duel && now < duel.end ? (now - duel.start) / CLASH : null);
    /* Treffer: Blitz und Funken, bei Abwehr nur ein grauer Puff */
    function spark(v, k, hit) {
      if (k < 0 || k > 1) return;
      const p = project(v), r = p.s * (hit ? 0.2 + k * 0.5 : 0.12 + k * 0.25), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, hit ? '#fffbe0' : '#e8e4f0cc'); g.addColorStop(0.45, hit ? '#ffb347cc' : '#a49cb088'); g.addColorStop(1, hit ? '#ff5a2000' : '#a49cb000');
      ctx.globalAlpha = 1 - k; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
      if (hit) for (let n = 0; n < 7; n++) {
        const a = n * 2.4, far = p.s * (0.2 + (n % 3) * 0.12) * (0.4 + k * 1.5), d = p.s * 0.06;
        ctx.fillStyle = n % 2 ? '#ffd98a' : '#8d5a3a'; ctx.fillRect(p.x + Math.cos(a) * far, p.y + Math.sin(a) * far * 0.7 + p.s * 0.6 * k * k, d, d);
      }
      ctx.globalAlpha = 1;
    }
    function shots(from, to, k, count, hit) {
      const FLIGHT = 0.24;
      for (let n = 0; n < count; n++) {
        const t = (k - 0.03 - n * 0.09) / FLIGHT, side = (n - 1) * 0.12;
        const at = (e) => ({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e + Math.sin(Math.PI * e) * 0.3, z: from.z + (to.z - from.z) * e + side });
        spark(at(0.12), t / 0.6, false);                     // Pulverdampf an der Mündung
        if (t >= 0 && t <= 1) { const p = project(at(t)); ctx.fillStyle = '#1b1613'; ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2.5, p.s * 0.07), 0, 7); ctx.fill(); ctx.stroke(); }
        spark({ ...at(1), y: to.y + side }, (t - 1) / 1.3, hit);
      }
    }
    function battle(now) {
      const k = duelAt(now);
      if (k === null || k < 0) return;
      const me = world(duel.at, HEIGHT[duel.at.level]), foe = world(duel.foe, HEIGHT[duel.foe.level] + 0.15);
      shots(me, foe, k, 3, duel.won);
      if (!duel.won && duel.isShip) shots(foe, me, k - 0.47, 2, true);
      if (!duel.won && !duel.isShip) spark(me, (k - 0.72) / 0.28, true);
      if (k > 0.36) {
        ctx.globalAlpha = Math.min(1, (1 - k) * 4);
        text(duel.won ? '💥 Treffer!' : '🛡️ Abgewehrt!', { ...foe, y: foe.y + 0.9 + k * 0.4 }, duel.won ? '#ffd15c' : '#cfe6ff', 0.45, 15);
        ctx.globalAlpha = 1;
      }
    }
    /* Haltung der Bestie im Kampf: sie sieht den Angreifer an, zuckt beim Treffer, stößt nach der Abwehr zu, besiegt sinkt sie */
    function pose(b, now) {
      const k = duelAt(now);
      if (k === null || duel.isShip || b.id !== duel.foe.id) return b;
      const o = { ...b, face: duel.at }, h = high(b);
      if (duel.won && k > 0.3 && k < 0.7) return { ...o, q: b.q + Math.sin(now / 28) * 0.06, h };
      if (!duel.won && k > 0.5) { const e = Math.sin(Math.PI * Math.min(1, (k - 0.5) / 0.45)) * 0.55; return { ...o, q: b.q + (duel.at.q - b.q) * e, r: b.r + (duel.at.r - b.r) * e, h: h + (HEIGHT[duel.at.level] - h) * e }; }
      return o;
    }

    function track(G, quick) {
      if (game !== G.game) { game = G.game; tweens.clear(); effects = []; before = null; duel = null; }
      const hold = brawl(G, quick), old = before;            // hold: so lange kämpfen sie, bevor sich etwas bewegt
      G.islands.forEach((i) => {
        const id = 'i' + i.id, to = spot(i), t = tweens.get(id);
        const far = t && A.dist(t.to, i) > 3;               // über den Rand gefallen: neu auftauchen
        move(id, to, blowing ? 5200 : 2600, blowing ? 0.5 : 0, old && (!t || far) ? { q: to.q, r: to.r, h: to.h - 2.5 } : null);
      });
      G.beasts.forEach((b) => move('b' + b.id, spot(b), blowing ? 5200 : 2600));
      G.players.forEach((P, k) => {
        const to = spot(P), t = tweens.get('s' + k);
        const flew = t && (t.to.q !== to.q || t.to.r !== to.r || t.to.h !== to.h);
        const lead = tweens.get('s' + k);
        move('s' + k, to, blowing ? 5200 : 2000, flew ? 0.6 : 0, hold && lead && flew ? lead.to : null, hold, hold && lead ? { ...lead, lead: null } : null);
        const o = old && old[k], low = { q: P.q, r: P.r, h: to.h };
        const newest = P.towed[P.towed.length - 1];
        if (o && P.towed.length > o.towed) {                // Bruchstück wandert unter den Rumpf
          const src = tweens.get('i' + newest);
          move('t' + k, low, 2000, 0.5, src ? src.to : low);
          effect(low, '🪝 Im Schlepp', PLAYER_COLOR[k], 0, 'tow');
        } else move('t' + k, low, 2000, flew ? 0.6 : 0, null, hold);
        if (!o) return;
        if (flew && !blowing) sound('fly', hold);
        const arrive = hold + (flew ? (blowing ? CRASH_AT : 1900) : 0);
        if (flew) effect(low, A.inPort(P) && !o.port ? '⚓ Im Hafen' : '', A.inPort(P) ? '#ffe08a' : PLAYER_COLOR[k], arrive, A.inPort(P) && !o.port ? 'dock' : '');
        if (P.plots > o.plots && P.towed.length < o.towed) {
          move('d' + k, { q: 0, r: 0, h: 0 }, 2400, 0, { q: 0, r: 0, h: 1.6 });
          effect({ q: 0, r: 0, h: 1.2 }, '⚓ Neuer Bauplatz', '#ffe08a', arrive, 'dock');
        }
        if (P.damage > o.damage) effect(low, '💥 Schaden', '#ff7a5c', arrive, blowing ? '' : 'damage');
        if (P.wood > o.wood) effect(low, `+${P.wood - o.wood} 🌲`, '#7dff9a', hold, 'harvest');
        if (P.stone > o.stone) effect(low, `+${P.stone - o.stone} ⛰️`, '#cfe6ff', hold + 200, 'harvest');
        if (P.houses + P.works + P.labs > o.built) effect({ q: 0, r: 0, h: 1.2 }, '🔨 Gebaut', PLAYER_COLOR[k], 0, 'build');
      });
      if (blowing) { sound('wind'); (G.hits || []).forEach(crash); }
      before = G.players.map((P) => ({ towed: P.towed.length, plots: P.plots, damage: P.damage, port: A.inPort(P),
        wood: P.cargo.wood, stone: P.cargo.stone, built: P.houses + P.works + P.labs }));
    }

    /* Spielstand mit den Zwischenpositionen dieses Bilds */
    function shown(G, now) {
      const at = (id, o) => { const t = tweens.get(id); return jolt(id, t ? { ...o, ...stateOf(t, now) } : o, now); };
      return { ...G,
        islands: G.islands.map((i) => at('i' + i.id, i)),
        beasts: [...G.beasts.map((b) => pose(at('b' + b.id, b), now)), ...(duel?.fallen && now < duel.end ? [{ ...pose(duel.foe, now), fallen: true, fall: Math.max(0, duelAt(now) - 0.6) / 0.4 }] : [])],
        players: G.players.map((P, k) => ({ ...at('s' + k, P), ...(duel && now < duel.end ? { damage: duel.damage[k] } : {}), towAt: at('t' + k, P), rise: tweens.get('d' + k) ? stateOf(tweens.get('d' + k), now).h : 0 })) };
    }
    const moving = (now) => !calm && (duelAt(now) !== null || [...tweens.values()].some((t) => now < t.start + t.ms) || effects.some((e) => now < e.start + e.ms));
    const high = (o) => o.h ?? HEIGHT[o.level];

    function project(v) {
      const dx = v.x - cam.x, dy = v.y - cam.y, dz = v.z - cam.z;
      const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      const rx = dx * cy - dz * sy, rz = dx * sy + dz * cy;       // rz > 0 = näher zur Kamera
      const up = dy * cp - rz * sp;
      const depth = Math.max(1, cam.dist - (rz * cp + dy * sp));
      const f = Math.min(w, h * 1.45) * 1.18 / depth;
      return { x: w / 2 + rx * f, y: h / 2 - up * f, s: f, depth };
    }

    const path = (pts) => {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
    };
    function poly(pts, fill, stroke, width) {
      path(pts);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 1; ctx.stroke(); }
    }
    const ring = (c, y, rad, n, turn) => Array.from({ length: n }, (_, i) => {
      const a = (Math.PI * 2 / n) * i + (turn || 0);
      return { x: c.x + rad * Math.cos(a), y, z: c.z + rad * Math.sin(a) };
    });
    const flat = (c, y, rad) => ring(c, y, rad, 6, -Math.PI / 6).map(project);

    function shade(hex, k) {
      const n = parseInt(hex.slice(1), 16);
      const ch = (s) => Math.min(255, Math.round(((n >> s) & 255) * k));
      return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
    }

    /* Säule/Kegel zwischen zwei Höhen: nur die zugewandten Seiten, dann der Deckel */
    function prism(c, y0, y1, r0, r1, color, o = {}) {
      const n = o.n || 6, turn = o.turn ?? -Math.PI / 6;
      const lo = ring(c, y0, r0, n, turn), hi = ring(c, y1, r1, n, turn);
      const sides = lo.map((_, i) => {
        const j = (i + 1) % n;
        const q = [lo[i], lo[j], hi[j], hi[i]].map(project);
        const a = turn + (Math.PI * 2 / n) * (i + 0.5);
        return { q, depth: q.reduce((s, p) => s + p.depth, 0), light: 0.55 + 0.25 * Math.cos(a - 2.3) };
      }).sort((a, b) => b.depth - a.depth);
      sides.slice(Math.floor(n / 3)).forEach((s) => poly(s.q, shade(color, s.light), shade(color, s.light), 1));
      if (r1 > 0) poly(hi.map(project), shade(color, 1), o.stroke, o.width);
    }

    /* Gebäudenamen der Stadt: Von vorn nach hinten gesetzt, weicht ein Schild nach oben aus, bis es frei steht */
    let signsUp = [];
    function nameSigns() {
      const set = [];
      signsUp.map((n) => ({ ...n, p: project(n.v) })).sort((a, b) => b.p.y - a.p.y).forEach((n) => {
        const px = Math.min(16, Math.max(11, n.p.s * 0.26)), row = px * 1.15;
        ctx.font = `700 ${px}px Alegreya, "Palatino Linotype", Georgia, serif`;
        const half = ctx.measureText(n.str).width / 2 + 3;
        let y = n.p.y, hit;
        while ((hit = set.find((o) => Math.abs(o.x - n.p.x) < o.half + half && Math.abs(o.y - y) < row - 0.01))) y = hit.y - row;
        set.push({ x: n.p.x, y, half });
        text(n.str, n.v, '#fff', 0.26, 11, 16, y - n.p.y);
      });
      signsUp = [];
    }

    function text(str, v, color, scale, min, max, lift) {
      const p = project(v);
      p.y += lift || 0;
      const px = Math.min(max || Infinity, Math.max(min || 9, p.s * scale));
      ctx.font = `700 ${px}px Alegreya, "Palatino Linotype", Georgia, serif`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = '#000c'; ctx.fillStyle = color || '#fff';
      /* Emojis werden zu den eigenen Zeichen; das Ganze steht mittig über dem Punkt */
      const parts = window.AetherIcons ? window.AetherIcons.parts(str) : [{ text: str }], size = px * 1.35;
      const widths = parts.map((q) => (q.img ? size : ctx.measureText(q.text).width));
      let x = p.x - widths.reduce((a, b) => a + b, 0) / 2;
      parts.forEach((q, n) => {
        if (!q.img) { ctx.strokeText(q.text, x, p.y); ctx.fillText(q.text, x, p.y); }
        else if (q.img.complete) ctx.drawImage(q.img, x, p.y - size / 2, size, size);
        x += widths[n];
      });
    }

    function dashed(a, b, color, width) {
      ctx.setLineDash([5, 4]); ctx.strokeStyle = color; ctx.lineWidth = width || 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
    }

    function island(i, c, y) {
      const color = i.barren ? '#948d7e' : i.type === 'wood' ? '#43a35c' : '#6a9dad';
      if (!models) {
        prism(c, y - 0.95, y - 0.28, 0.05, 0.82, '#6b4f3a');
        prism(c, y - 0.28, y, 0.82, 0.9, color, { stroke: LEVEL_COLOR[i.level], width: 2.5 });
      }
      if (i.barren) return text('⬡' + i.resist, { ...c, y: y + 0.15 }, '#fff', 0.45);
      if (models) return;
      const spots = [[-0.35, -0.1], [0.3, -0.3], [0.15, 0.35]];
      spots.map(([dx, dz]) => ({ x: c.x + dx, z: c.z + dz }))
        .sort((a, b) => project({ ...b, y }).depth - project({ ...a, y }).depth)
        .forEach((t, n) => {
          if (i.type === 'wood') prism(t, y, y + 0.75 - n * 0.08, 0.24, 0, '#1f6b3c', { n: 7 });
          else prism(t, y, y + 0.42, 0.3, 0.12, '#c3c9d1', { n: 5, turn: n });
        });
    }

    function ship(s, i, c, y, ghost) {
      const color = PLAYER_COLOR[i];
      if (!models) {
      prism(c, y - 0.3, y + 0.02, 0.3, 0.62, '#6b4630', { stroke: color, width: 2 });
      const balloon = [[0.62, 0.3], [0.82, 0.55], [1.02, 0.62], [1.22, 0.5], [1.38, 0.22]];
      for (let k = 1; k < balloon.length; k++)
        prism(c, y + balloon[k - 1][0] - 0.2, y + balloon[k][0] - 0.2, balloon[k - 1][1], balloon[k][1], color, { n: 10, turn: 0 });
      }
      if (!ghost) text(i === (scene.me || 0) ? '▼ DU' : A.heroOf(s).name, { ...c, y: y + 1.6 }, color, 0.38, 12);
    }

    function city(G, c, p) {
      const slot = A.DIRS.findIndex((d) => d[0] === p.q && d[1] === p.r);
      const box = models ? () => {} : prism;              // die Gebäude kommen aus models3d.js
      box(c, -0.9, 0.35, 0.55, 0.98, '#8a7052', { stroke: '#e9b95b88' });
      const top = 0.35;
      if (slot < 0) {                                              // der Turm: Ruine, bis der Regierungssitz steht
        const whole = !!G.built.rat;
        box(c, top, top + 1.5, 0.75, 0.55, whole ? '#cbb893' : '#9c9078', { n: 8 });
        if (whole) {
          box(c, top + 1.5, top + 2.7, 0.55, 0.35, '#d9c9a0', { n: 8 });
          box(c, top + 2.7, top + 3.6, 0.5, 0, '#b5542f', { n: 8 });
          [-0.55, 0.55].forEach((dx) => box({ x: c.x + dx, z: c.z + 0.5 }, top + 0.5, top + 1.3, 0.09, 0.09, '#3d55a5', { n: 4 }));
          box({ x: c.x - 0.45, z: c.z + 0.55 }, top, top + 0.4, 0.26, 0.26, '#d6d2e4', { n: 4 });   // Ratssaal
          box({ x: c.x - 0.45, z: c.z + 0.55 }, top + 0.4, top + 0.65, 0.3, 0, '#3d55a5', { n: 4 });
        } else {
          [[-0.25, -0.1, 0.9], [0.2, -0.2, 0.55], [0.1, 0.22, 0.3]].forEach(([dx, dz, hh]) =>
            box({ x: c.x + dx, z: c.z + dz }, top + 1.5, top + 1.5 + hh, 0.17, 0.08, '#8d826c', { n: 4 }));
          if (window.matchMedia('(hover: none)').matches) signsUp.push({ str: A.PUBLIC.rat.name, v: { ...c, y: 1.2 } });
        }
        return;
      }
      const pub = A.pubAt(G, slot), owner = A.tableOf(G).homes.indexOf(slot);
      if (!pub && owner < 0) return;                               // im Duell bleibt der alte Ratsplatz frei
      if (pub) {
        const built = !!G.built[pub];
        if (!built) {                                              // Name nur ohne Maus, sonst zeigt ihn das Mouseover
          if (window.matchMedia('(hover: none)').matches) signsUp.push({ str: A.PUBLIC[pub].name, v: { ...c, y: 1.7 } });
          [[-0.35, -0.2, 0.5], [0.3, -0.15, 0.25], [0.05, 0.35, 0.36]].forEach(([dx, dz, hh]) =>
            box({ x: c.x + dx, z: c.z + dz }, top, top + hh, 0.17, 0.13, '#77706a', { n: 4 }));
        } else if (pub === 'denkmal') {
          box(c, top, top + 0.3, 0.6, 0.5, '#aaa6b8', { n: 4 });
          box(c, top + 0.3, top + 1.7, 0.22, 0.12, '#e9e4f5', { n: 4 });
          box(c, top + 1.7, top + 2.0, 0.18, 0, '#ffd15c', { n: 4 });
        } else {
          const wall = { handel: '#d8a657', taverne: '#b9744a' }[pub];
          const roof = { handel: '#2f7d6d', taverne: '#8c2f2f' }[pub];
          box(c, top, top + 0.75, 0.62, 0.62, wall, { n: 4 });
          box(c, top + 0.75, top + 1.35, 0.75, 0, roof, { n: 4 });
        }
      } else {                                                     // die Spielerviertel
        const i = owner, P = G.players[i];
        const list = [...Array(P.houses).fill('#f0e0c0'), ...Array(P.works).fill('#c77d3a'), ...Array(P.labs).fill('#7fd6c2')];
        const spots = [[-0.4, -0.3], [0.35, -0.3], [-0.45, 0.2], [0.4, 0.2], [0, 0.45], [0, -0.55], [0, 0]];
        list.slice(0, 7).forEach((col, k) => {
          const t = { x: c.x + spots[k][0], z: c.z + spots[k][1] };
          box(t, top, top + 0.32, 0.22, 0.22, col, { n: 4 });
          box(t, top + 0.32, top + 0.6, 0.27, 0, PLAYER_COLOR[i], { n: 4 });
        });
      }
    }

    function render() {
      const dpr = window.devicePixelRatio || 1;
      w = cv.clientWidth; h = cv.clientHeight;
      for (const c of models ? [top, under] : [top]) {
        c.canvas.width = w * dpr; c.canvas.height = h * dpr;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      ctx = under;
      if (!scene) return;
      const { marks, mode, hover, next: forecast, focus, goal: aim, signs, folk } = scene;
      const now = performance.now(), G = shown(scene.G, now);
      const next = moving(now) ? null : forecast;          // Windpfeile erst, wenn alles ruht

      for (const p of A.ALL) {
        if (A.isCity(p) || !scene.ground) continue;
        poly(flat(world(p), 0, 0.97), A.inPort(p) ? '#e9b95b1c' : '#ffffff05', A.inPort(p) ? '#e9b95b88' : '#8d7fd04d');
      }
      // Hafen: eine Linie auf Stadthöhe um alle Hafenfelder; er gilt auf jeder Ebene
      const lit = hover && A.inPort(hover);
      const inner = A.ALL.filter((p) => A.isCity(p) || A.inPort(p)).map((p) => world(p));
      for (const p of A.ALL.filter(A.inPort)) {
        const c = world(p), k = ring(c, HEIGHT[0], 1, 6, -Math.PI / 6);
        for (let i = 0; i < 6; i++) {
          const a = k[i], b = k[(i + 1) % 6];
          if (inner.some((o) => Math.hypot(o.x - (a.x + b.x - c.x), o.z - (a.z + b.z - c.z)) < 0.4)) continue;
          const pa = project(a), pb = project(b);
          ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
          ctx.strokeStyle = lit ? '#ffe08a' : '#e9b95b99'; ctx.lineWidth = lit ? 4 : 2; ctx.lineCap = 'round'; ctx.stroke();
        }
      }
      // Schatten in Ebenenfarbe und Lot zum Boden
      const flying = [...G.islands, ...G.players, ...G.beasts];
      for (const o of town() ? [] : flying) {
        // ohne Bodengitter nur für das eigene Schiff und das Objekt unter der Maus
        if (!(scene.ground || o === G.players[scene.me || 0] || (hover && o.q === hover.q && o.r === hover.r))) continue;
        const c = world(o);
        poly(flat(c, 0, 0.6), LEVEL_COLOR[o.level] + '40', LEVEL_COLOR[o.level], 1.5);
        dashed(project(c), project({ ...c, y: high(o) - 0.5 }), LEVEL_COLOR[o.level] + 'aa', 1.5);
      }
      if (scene.ground) for (const m of marks) poly(flat(world(m), 0, 0.9), mode === 'fly' ? '#6fe3ff2e' : '#ff7a5c55', '#9ff0ff99');

      ctx = top;
      const close = cam.dist < 13 && Math.hypot(cam.x, cam.z) < 2;     // in der Nahansicht der Stadt durchsichtig
      const hidden = town();
      const alphaOf = (o) => (o.level === undefined ? 1 : hidden ? 0 : close || (focus !== null && o.level !== focus) ? 0.16 : 1);
      const over = hover && marks.find((m) => m.q === hover.q && m.r === hover.r);
      if (models) models.render(G, cam, w, h, alphaOf, over && mode === 'fly' ? over : null,
        (folk || []).map((f) => ({ ...f, ...folkAt(f.slot) })), scene.me || 0, lively ? now : 0);

      const things = [];                                     // mit Modellen bleibt hier nur die Schrift
      A.ALL.filter(A.isCity).forEach((p) => things.push({ p, y: 0.5, draw: (c) => city(G, c, p) }));
      G.islands.forEach((i) => things.push({ p: i, y: high(i), draw: (c, y) => island(i, c, y) }));
      G.players.forEach((s, i) => things.push({ p: s, y: high(s), draw: (c, y) => ship(s, i, c, y) }));
      G.beasts.forEach((b) => things.push({ p: b, y: high(b), draw: (c, y) => {
        if (!models) text(b.boss ? '🐉' : b.kind === 'wal' ? '🐋' : '🦑', { ...c, y: y + 0.25 }, '#fff', b.boss ? 1.6 : 1.0);
        if (b.fallen) return;
        text(`Stärke ${b.power}${b.hp > 1 || b.boss ? ' ♥' + b.hp : ''}`, { ...c, y: y - 0.6 }, '#ff9b8a', 0.32, 11);
        text(`⏳ ${b.fuse}`, { ...c, y: y - 1.0 }, b.kind === 'wal' ? '#9be8ff' : b.fuse > 1 ? '#ffe08a' : '#ff5c4d', 0.32, 11);
      } }));
      if (!models) A.DIRS.forEach((d) => {                   // Holzstege von der Stadt in den Hafen
        const from = world({ q: d[0], r: d[1] }), to = world({ q: d[0] * 2, r: d[1] * 2 });
        const ux = to.x - from.x, uz = to.z - from.z, len = Math.hypot(ux, uz);
        const at = (s, side, y) => ({ x: from.x + ux / len * s - uz / len * side, y, z: from.z + uz / len * s + ux / len * side });
        things.push({ p: { q: d[0] * 1.6, r: d[1] * 1.6 }, y: HEIGHT[0], draw: () => {
          poly([at(0.8, -0.16, HEIGHT[0]), at(1.75, -0.16, HEIGHT[0]), at(1.75, 0.16, HEIGHT[0]), at(0.8, 0.16, HEIGHT[0])].map(project), '#a87b4f', '#5a3f2a', 1);
          for (const side of [-0.16, 0.16]) {
            const top = project(at(1.75, side, HEIGHT[0] + 0.2)), low = project(at(1.75, side, HEIGHT[0] - 0.45));
            ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(low.x, low.y); ctx.strokeStyle = '#6b4b31'; ctx.lineWidth = 3; ctx.stroke();
          }
        } });
      });
      things.forEach((t) => { t.depth = project(world(t.p, t.y)).depth; });
      things.sort((a, b) => b.depth - a.depth);
      for (const t of things) {
        ctx.globalAlpha = alphaOf(t.p);
        t.draw(world(t.p), t.y);
      }
      ctx.globalAlpha = 1;
      nameSigns();

      for (const m of marks) {
        // Flugziele bleiben unsichtbar; die Reichweite leuchtet nur, solange die Maus auf dem eigenen Schiff liegt
        if (mode !== 'fly') poly(flat(world(m), HEIGHT[m.level], 0.9), null, '#9ff0ff', 2);
        else if (scene.reach) poly(flat(world(m), HEIGHT[m.level], 0.9), '#9ff0ff26', '#9ff0ff66', 1);
      }
      for (const t of hidden ? [] : tweens.values()) {     // Windspur: woher etwas gerade geweht wird
        if (!t.trail || now >= t.start + t.ms) continue;
        const a = project(world(t.from, t.from.h)), c = stateOf(t, now), b = project(world(c, c.h));
        if (Math.hypot(b.x - a.x, b.y - a.y) > 4) dashed(a, b, '#eaffff', 5);
      }
      for (const i of G.islands) {                         // Windpfeile
        const n = next && next.islands.find((x) => x.id === i.id);
        if (!next || (n && n.q === i.q && n.r === i.r)) continue;
        const d = A.DIRS[G.wind.dir];
        const a = project(world(i, HEIGHT[i.level]));
        const b = project(world(n || { q: i.q + d[0] * 0.8, r: i.r + d[1] * 0.8 }, HEIGHT[i.level]));
        const col = n ? '#bff4ff' : '#ff8a70';
        dashed(a, b, col, 2);
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        poly([b, { x: b.x - 10 * Math.cos(ang - 0.45), y: b.y - 10 * Math.sin(ang - 0.45) },
          { x: b.x - 10 * Math.cos(ang + 0.45), y: b.y - 10 * Math.sin(ang + 0.45) }], col);
      }
      for (const s of models ? [] : signs || []) {          // ohne Modelle: Zeichen statt Figuren
        const at = s.slot < 0 ? { q: 0, r: 0 } : { q: A.DIRS[s.slot][0], r: A.DIRS[s.slot][1] };
        text(s.mark, s.slot === -2 ? { ...folkAt(-2), y: 1.3 } : world(at, s.slot < 0 ? 4.5 : 1.9), s.mark === '✔' ? '#7dff9a' : '#ffe95c', 0.55, 15);
      }
      if (scene.citySlot !== null && scene.citySlot >= 0) {  // Stadtfeld unter der Maus
        const d = A.DIRS[scene.citySlot];
        poly(flat(world({ q: d[0], r: d[1] }), 0.37, 0.97), '#ffe2a022', '#ffe2a0', 2);
      }
      if (aim) {                                           // Pixels Vorschlag
        poly(flat(world(aim), HEIGHT[aim.level], 1.05), null, '#ffe95c', 4);
        text('✨ hier', world(aim, HEIGHT[aim.level] + 0.9), '#ffe95c', 0.4, 13);
      }
      if (over && mode === 'fly') {                         // Geisterschiff mit Kurs
        const P = G.players[scene.me || 0], to = world(over);
        dashed(project(world(P, HEIGHT[P.level])), project({ ...to, y: HEIGHT[over.level] }), '#ffffffcc', 2);
        poly(flat(to, HEIGHT[over.level] - 0.3, 0.95), '#9ff0ff22', '#ffffffaa', 1.5);
        ctx.globalAlpha = 0.5;
        ship(P, scene.me || 0, to, HEIGHT[over.level], true);
        ctx.globalAlpha = 1;
      } else if (over) poly(flat(world(over), HEIGHT[over.level], 0.95), '#9ff0ff33', '#fff', 2.5);
      if (hover) {
        const o = flying.find((x) => x.q === hover.q && x.r === hover.r);
        // Bodenfeld unter Schwebendem ist abschaltbar; ohne Objekt darüber bleibt es die einzige Markierung
        if (scene.ground || (!o && !over && !A.inPort(hover))) poly(flat(world(hover), 0, 0.97), null, '#fff', 2);
        if (o) poly(flat(world(o), HEIGHT[o.level], 0.95), null, '#fff', 2);
      }
      if (!hidden) battle(now);
      effects = effects.filter((e) => now < e.start + e.ms);
      for (const e of effects) {                           // Ring am Ort, Schrift steigt auf
        const k = (now - e.start) / e.ms;
        if (k < 0 || (hidden && e.at.h !== 1.2)) continue;
        if (e.crash) { burst(e, k); continue; }
        ctx.globalAlpha = 1 - k * k;
        poly(flat(world(e.at), e.at.h - 0.2, 0.3 + k * 1.3), null, e.color, 3);
        if (e.label) text(e.label, world(e.at, e.at.h + 0.9 + k * 0.9), e.color, 0.4, 14);
        ctx.globalAlpha = 1;
      }
      // Kompass: die Himmelsrichtungen drehen mit
      [['O', 0], ['W', 3]].concat([['N', null], ['S', -1]]).forEach(([name, d]) => {
        const v = d === null ? { x: 0, y: 0, z: -10 } : d === -1 ? { x: 0, y: 0, z: 10 } : { x: d === 0 ? 11 : -11, y: 0, z: 0 };
        if (cam.dist > 17) text(name, v, '#8d7fd0', 0.5);
      });
    }

    function tick() {
      raf = 0;
      if (goal) {
        let rest = 0;
        for (const k of Object.keys(goal)) { const d = goal[k] - cam[k]; cam[k] += d * 0.18; rest += Math.abs(d); }
        if (rest < 0.02) { Object.assign(cam, goal); goal = null; }
      }
      render();
      if (onFrame) onFrame();
      if (goal || moving(performance.now())) queue();
      else idle();
    }
    /* Ruht alles andere, genügen für Schweben und Rauch rund 25 Bilder je Sekunde */
    let resting = 0;
    function idle() {
      const G = scene && scene.G;
      if (!lively || resting || !G || G.over) return;
      if (!G.beasts.length && !Object.keys(G.broken).length && !G.players.some((P) => P.damage > 2 || Object.values(P.broken).some(Boolean))) return;
      resting = setTimeout(() => { resting = 0; queue(); }, 40);
    }
    const queue = () => { if (!raf) raf = requestAnimationFrame(tick); };

    function fly(target) {
      const turns = Math.round((cam.yaw - (target.yaw || 0)) / (Math.PI * 2));
      goal = { ...target };
      if (target.yaw !== undefined) goal.yaw += turns * Math.PI * 2;
      queue();
    }

    /* Maus: nur rechts bewegt die Kamera (mit Umschalt schieben), Rad zoomt.
       Touch: ein Finger dreht, zwei Finger zoomen (spreizen) und schieben. */
    let drag = null, moved = false;
    const fingers = new Map();
    const pan = (dx, dy) => {
      const k = cam.dist / Math.min(w, h * 1.45);
      cam.x = Math.max(-9, Math.min(9, cam.x - (dx * Math.cos(cam.yaw) + dy * Math.sin(cam.yaw)) * k));
      cam.z = Math.max(-9, Math.min(9, cam.z - (dy * Math.cos(cam.yaw) - dx * Math.sin(cam.yaw)) * k));
    };
    const zoom = (factor) => { cam.dist = Math.max(7, Math.min(40, cam.dist * factor)); };
    const pinch = () => {
      const [a, b] = [...fingers.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) };
    };
    const release = (e) => {
      fingers.delete(e.pointerId);
      if (!fingers.size) drag = null;    // nach zwei Fingern dreht der verbliebene nicht weiter
    };
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      if (e.pointerType === 'touch') {
        if (e.isPrimary) fingers.clear();
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (fingers.size > 1) { drag = null; moved = true; return; }   // Geste, kein Tippen
      }
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, pan: e.shiftKey, turn: e.button === 2 || e.pointerType === 'touch' };
      moved = false;
    });
    cv.addEventListener('pointermove', (e) => {
      if (fingers.has(e.pointerId)) {
        const before = fingers.size === 2 && pinch();
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (before) {
          const now = pinch();
          goal = null;
          if (before.gap > 0 && now.gap > 0) zoom(before.gap / now.gap);
          pan(now.x - before.x, now.y - before.y);
          queue();
          return;
        }
      }
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      if (!moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < (e.pointerType === 'touch' ? 16 : 9)) return;   // ein Finger wackelt mehr als eine Maus
      moved = true;                      // verzogener Linksklick: kein Flug
      if (!drag.turn) return;
      goal = null;
      if (drag.pan) pan(dx, dy);
      else {
        cam.yaw += dx * 0.008;
        cam.pitch = Math.max(0.12, Math.min(1.5, cam.pitch + dy * 0.006));
      }
      queue();
    });
    cv.addEventListener('pointerup', release);
    cv.addEventListener('pointercancel', release);
    cv.addEventListener('wheel', (e) => {
      e.preventDefault(); goal = null;
      zoom(Math.exp(e.deltaY * 0.001));
      queue();
    }, { passive: false });

    /* Bildschirmposition eines Feldes (auf Flughöhe oder am Boden) */
    const screen = (p, level) => project(world(p, level === undefined ? 0 : HEIGHT[level]));

    return {
      set(s) {
        scene = s; blowing = !!s.blowing; track(s.G, s.quick); render();
        if (sky) {
          const d = A.DIRS[s.G.wind.dir], v = world({ q: d[0], r: d[1] });
          sky.set(v.x, v.z, s.G.wind.moves.reduce((a, b) => a + b, 0) / 6, s.G.beasts.some((b) => b.boss));
        }
        if (moving(performance.now())) queue(); else idle(); },
      redraw: render,
      preset: (name) => { inTown = name === 'city'; fly(PRESETS[name]); },
      town,
      focusOn: (p) => (inTown = false) || fly({ x: world(p).x, z: world(p).z, y: (HEIGHT[p.level] || 0) + 0.3, dist: 8 }),
      glide: (to) => fly(to), world,
      screen, cam,
      point: (p, y) => project(world(p, y)),
      folk: (slot) => { const f = folkAt(slot); return project({ x: f.x, y: f.y + 0.24, z: f.z }); },
      wasDrag: () => moved,
      dragging: () => !!drag && moved,
      set onFrame(f) { onFrame = f; },
    };
  }

  window.AetherView = { create, LEVEL_COLOR, PLAYER_COLOR };
})();
