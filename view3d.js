/* Spielansicht: drehbare Kamera. Drei Schichten: Boden (2D), Modelle (Three.js, models3d.js), Markierungen und Schrift (2D).
   Ohne Three.js werden die Modelle als einfache Prismen auf 2D gezeichnet. */
(function () {
  'use strict';
  const A = window.Aether;
  const HEIGHT = [0.35, 2.0, 3.65];                       // Flughöhe je Ebene
  const LEVEL_COLOR = ['#ff9f43', '#3fe0ff', '#ff7ad9'];  // Unten, Mitte, Oben
  const PLAYER_COLOR = ['#e9b95b', '#c96bff'];

  const PRESETS = {
    over: { yaw: 0, pitch: 0.72, dist: 27, x: 0, y: 0.8, z: 0 },
    top: { yaw: 0, pitch: 1.5, dist: 28, x: 0, y: 0, z: 0 },
    city: { yaw: 0.5, pitch: 0.55, dist: 9.5, x: 0, y: 1.0, z: 0 },
  };

  const world = (p, y) => ({ x: Math.sqrt(3) * (p.q + p.r / 2), y: y || 0, z: 1.5 * p.r });

  /* Standplatz der Bewohner: vor ihrem Gebäude am äußeren Rand des Feldes */
  function folkAt(slot) {
    if (slot < 0) return { x: 0.42, y: 0.37, z: 0.72, turn: 0.4 };
    const c = world({ q: A.DIRS[slot][0], r: A.DIRS[slot][1] }), len = Math.hypot(c.x, c.z);
    const ux = c.x / len, uz = c.z / len;
    return { x: c.x + ux * 0.62 - uz * 0.3, y: 0.37, z: c.z + uz * 0.62 + ux * 0.3, turn: Math.atan2(ux, uz) };
  }

  function create(cv) {
    const top = cv.getContext('2d');
    let ctx = top;                                          // Zeichenziel der Hilfsfunktionen
    const layer = () => { const c = document.createElement('canvas'); cv.parentNode.insertBefore(c, cv); return c; };
    const floor = layer(), solid = layer();
    const models = window.AetherModels && window.AetherModels.create(solid, A, HEIGHT, LEVEL_COLOR, world);
    const under = models ? floor.getContext('2d') : top;
    if (!models) { floor.remove(); solid.remove(); }
    const cam = { ...PRESETS.over };
    let goal = null, w = 0, h = 0, raf = 0, scene = null, onFrame = null;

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

    function text(str, v, color, scale, min) {
      const p = project(v);
      const px = Math.max(min || 9, p.s * scale);
      ctx.font = `700 ${px}px system-ui, "Segoe UI Emoji"`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = '#000c'; ctx.strokeText(str, p.x, p.y);
      ctx.fillStyle = color || '#fff'; ctx.fillText(str, p.x, p.y);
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
      if (!ghost) text(i === 0 ? '▼ DU' : A.HEROES[s.hero].name, { ...c, y: y + 1.6 }, color, 0.38, 12);
    }

    function city(G, c, p) {
      const slot = A.DIRS.findIndex((d) => d[0] === p.q && d[1] === p.r);
      const box = models ? () => {} : prism;              // die Gebäude kommen aus models3d.js
      box(c, -0.9, 0.35, 0.55, 0.98, '#8a7052', { stroke: '#e9b95b88' });
      const top = 0.35;
      if (slot < 0) {                                              // der Turm
        box(c, top, top + 1.5, 0.75, 0.55, '#cbb893', { n: 8 });
        box(c, top + 1.5, top + 2.7, 0.55, 0.35, '#d9c9a0', { n: 8 });
        box(c, top + 2.7, top + 3.6, 0.5, 0, '#b5542f', { n: 8 });
        return;
      }
      const pub = { 0: 'handel', 2: 'taverne', 3: 'rat', 5: 'denkmal' }[slot];
      if (pub) {
        const built = !!G.built[pub];
        if (!built) {
          [[-0.35, -0.2, 0.5], [0.3, -0.15, 0.25], [0.05, 0.35, 0.36]].forEach(([dx, dz, hh]) =>
            box({ x: c.x + dx, z: c.z + dz }, top, top + hh, 0.17, 0.13, '#77706a', { n: 4 }));
        } else if (pub === 'denkmal') {
          box(c, top, top + 0.3, 0.6, 0.5, '#aaa6b8', { n: 4 });
          box(c, top + 0.3, top + 1.7, 0.22, 0.12, '#e9e4f5', { n: 4 });
          box(c, top + 1.7, top + 2.0, 0.18, 0, '#ffd15c', { n: 4 });
        } else {
          const wall = { handel: '#d8a657', taverne: '#b9744a', rat: '#d6d2e4' }[pub];
          const roof = { handel: '#2f7d6d', taverne: '#8c2f2f', rat: '#3d55a5' }[pub];
          box(c, top, top + 0.75, 0.62, 0.62, wall, { n: 4 });
          box(c, top + 0.75, top + 1.35, 0.75, 0, roof, { n: 4 });
        }
      } else {                                                     // die beiden Spielerviertel
        const i = slot === 1 ? 0 : 1, P = G.players[i];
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
      const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.65);
      bg.addColorStop(0, '#3b2175'); bg.addColorStop(0.55, '#1c1247'); bg.addColorStop(1, '#0d0a1f');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      if (!scene) return;
      const { G, marks, mode, hover, next, focus, goal: aim, signs, folk } = scene;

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
      for (const o of flying) {
        // ohne Bodengitter nur für das eigene Schiff und das Objekt unter der Maus
        if (!(scene.ground || o === G.players[0] || (hover && o.q === hover.q && o.r === hover.r))) continue;
        const c = world(o);
        poly(flat(c, 0, 0.6), LEVEL_COLOR[o.level] + '40', LEVEL_COLOR[o.level], 1.5);
        dashed(project(c), project({ ...c, y: HEIGHT[o.level] - 0.5 }), LEVEL_COLOR[o.level] + 'aa', 1.5);
      }
      if (scene.ground) for (const m of marks) poly(flat(world(m), 0, 0.9), mode === 'fly' ? '#6fe3ff2e' : '#ff7a5c55', '#9ff0ff99');

      ctx = top;
      const close = cam.dist < 13 && Math.hypot(cam.x, cam.z) < 2;     // in der Nahansicht der Stadt durchsichtig
      const alphaOf = (o) => (o.level !== undefined && (close || (focus !== null && o.level !== focus)) ? 0.16 : 1);
      const over = hover && marks.find((m) => m.q === hover.q && m.r === hover.r);
      if (models) models.render(G, cam, w, h, alphaOf, over && mode === 'fly' ? over : null,
        (folk || []).map((f) => ({ ...f, ...folkAt(f.slot) })));

      const things = [];                                     // mit Modellen bleibt hier nur die Schrift
      A.ALL.filter(A.isCity).forEach((p) => things.push({ p, y: 0.5, draw: (c) => city(G, c, p) }));
      G.islands.forEach((i) => things.push({ p: i, y: HEIGHT[i.level], draw: (c, y) => island(i, c, y) }));
      G.players.forEach((s, i) => things.push({ p: s, y: HEIGHT[s.level], draw: (c, y) => ship(s, i, c, y) }));
      G.beasts.forEach((b) => things.push({ p: b, y: HEIGHT[b.level], draw: (c, y) => {
        text(b.boss ? '🐉' : '🦑', { ...c, y: y + 0.25 }, '#fff', b.boss ? 1.6 : 1.0);
        text(`Stärke ${b.power}${b.boss ? ' ♥' + b.hp : ''}`, { ...c, y: y - 0.45 }, '#ff9b8a', 0.3);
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

      for (const m of marks) {
        // Flugziele bleiben unsichtbar; die Reichweite leuchtet nur, solange die Maus auf dem eigenen Schiff liegt
        if (mode !== 'fly') poly(flat(world(m), HEIGHT[m.level], 0.9), null, '#9ff0ff', 2);
        else if (scene.reach) poly(flat(world(m), HEIGHT[m.level], 0.9), '#9ff0ff26', '#9ff0ff66', 1);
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
        text(s.mark, world(at, s.slot < 0 ? 4.5 : 1.9), s.mark === '✔' ? '#7dff9a' : '#ffe95c', 0.55, 15);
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
        const P = G.players[0], to = world(over);
        dashed(project(world(P, HEIGHT[P.level])), project({ ...to, y: HEIGHT[over.level] }), '#ffffffcc', 2);
        poly(flat(to, HEIGHT[over.level] - 0.3, 0.95), '#9ff0ff22', '#ffffffaa', 1.5);
        ctx.globalAlpha = 0.5;
        ship(P, 0, to, HEIGHT[over.level], true);
        ctx.globalAlpha = 1;
      } else if (over) poly(flat(world(over), HEIGHT[over.level], 0.95), '#9ff0ff33', '#fff', 2.5);
      if (hover) {
        const o = flying.find((x) => x.q === hover.q && x.r === hover.r);
        // Bodenfeld unter Schwebendem ist abschaltbar; ohne Objekt darüber bleibt es die einzige Markierung
        if (scene.ground || (!o && !over && !A.inPort(hover))) poly(flat(world(hover), 0, 0.97), null, '#fff', 2);
        if (o) poly(flat(world(o), HEIGHT[o.level], 0.95), null, '#fff', 2);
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
      if (goal) queue();
    }
    const queue = () => { if (!raf) raf = requestAnimationFrame(tick); };

    function fly(target) {
      const turns = Math.round((cam.yaw - (target.yaw || 0)) / (Math.PI * 2));
      goal = { ...target };
      if (target.yaw !== undefined) goal.yaw += turns * Math.PI * 2;
      queue();
    }

    /* Maus: nur rechts bewegt die Kamera (mit Umschalt schieben), Rad zoomt. Ein Finger dreht. */
    let drag = null, moved = false;
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => {
      drag = { sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, pan: e.shiftKey, turn: e.button === 2 || e.pointerType === 'touch', total: 0 };
      moved = false;
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY; drag.total += Math.abs(dx) + Math.abs(dy);
      if (!moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 9) return;
      moved = true;                      // verzogener Linksklick: kein Flug
      if (!drag.turn) return;
      goal = null;
      if (drag.pan) {
        const k = cam.dist / Math.min(w, h * 1.45);
        cam.x = Math.max(-9, Math.min(9, cam.x - (dx * Math.cos(cam.yaw) + dy * Math.sin(cam.yaw)) * k));
        cam.z = Math.max(-9, Math.min(9, cam.z - (dy * Math.cos(cam.yaw) - dx * Math.sin(cam.yaw)) * k));
      } else {
        cam.yaw += dx * 0.008;
        cam.pitch = Math.max(0.12, Math.min(1.5, cam.pitch + dy * 0.006));
      }
      queue();
    });
    cv.addEventListener('pointerup', () => { drag = null; });
    cv.addEventListener('pointercancel', () => { drag = null; });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault(); goal = null;
      cam.dist = Math.max(7, Math.min(40, cam.dist * Math.exp(e.deltaY * 0.001)));
      queue();
    }, { passive: false });

    /* Bildschirmposition eines Feldes (auf Flughöhe oder am Boden) */
    const screen = (p, level) => project(world(p, level === undefined ? 0 : HEIGHT[level]));

    return {
      set(s) { scene = s; render(); },
      redraw: render,
      preset: (name) => fly(PRESETS[name]),
      focusOn: (p) => fly({ x: world(p).x, z: world(p).z, y: (HEIGHT[p.level] || 0) + 0.3, dist: 8 }),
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
