/* Der Äther hinter der Splitterwelt: Sterne in drei Tiefen, Nebel im Wind,
   ferne Trümmer der alten Welt und darunter der Abgrund. Liegt als eigene Fläche unter dem Spielfeld. */
(function (root) {
  'use strict';

  function create(cv, cam) {
    const ctx = cv.getContext('2d');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // jedes Mal derselbe Himmel
    const wrap = (v, size) => ((v % size) + size) % size;

    /* Sterne: fern = klein, blass, fast still */
    const stars = [[220, 0.7, 0.25, 0.08], [90, 1.2, 0.45, 0.18], [30, 1.9, 0.75, 0.34]]
      .flatMap(([n, size, alpha, depth]) => Array.from({ length: n }, () => ({
        x: rnd(), y: rnd(), size: size * (0.6 + rnd() * 0.8), alpha, depth,
        phase: rnd() * 7, color: ['#ffffff', '#bfeeff', '#dcc8ff', '#ffe8bd'][Math.floor(rnd() * 4)],
      })));

    /* Nebel: einmal gemalte Wolken, die nur noch verschoben werden */
    function cloud(rgb) {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d');
      for (let i = 0; i < 26; i++) {
        const x = 128 + (rnd() - 0.5) * 130, y = 128 + (rnd() - 0.5) * 70, r = 22 + rnd() * 44;
        const f = g.createRadialGradient(x, y, 0, x, y, r);
        f.addColorStop(0, `rgba(${rgb},${0.05 + rnd() * 0.07})`); f.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = f; g.fillRect(0, 0, 256, 256);
      }
      return c;
    }
    const sprites = ['64,210,215', '150,90,255', '220,80,190', '70,110,255'].map(cloud);
    const clouds = Array.from({ length: 11 }, (_, i) => ({
      img: sprites[i % sprites.length], x: rnd(), y: rnd(), size: 0.45 + rnd() * 0.55, depth: 0.12 + rnd() * 0.22, speed: 0.6 + rnd() * 0.8,
    }));

    /* Trümmer: Felsbrocken mit Resten von Türmen und Mauern */
    const wrecks = Array.from({ length: 16 }, () => ({
      x: rnd(), y: rnd(), size: 10 + rnd() * rnd() * 36, depth: 0.14 + rnd() * 0.2, phase: rnd() * 7,
      rock: Array.from({ length: 5 }, (_, k) => [1 - k * 0.5 + (rnd() - 0.5) * 0.3, 0.25 + rnd() * (k === 2 ? 1.1 : 0.6)]),
      ruins: Array.from({ length: Math.floor(rnd() * 3) }, () => [rnd() * 1.2 - 0.7, 0.14 + rnd() * 0.22, 0.3 + rnd() * 0.8]),
    }));

    let wind = { x: 1, z: 0, force: 0.3 }, deep = false;
    const drift = { x: 0, y: 0 };                          // aufgelaufene Verschiebung durch den Wind
    let w = 0, h = 0, dpr = 1, last = 0, time = 0;

    function paint() {
      const yaw = cam.yaw, down = cam.pitch / 1.5;          // 0 = waagerecht, 1 = von oben in den Abgrund
      const turn = (depth) => yaw * depth * w * 0.9 + cam.x * depth * 14;
      const tilt = (depth) => -cam.pitch * depth * h * 0.9 + cam.z * depth * 8;

      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#171140'); sky.addColorStop(0.45, '#120c33'); sky.addColorStop(1, '#030209');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'lighter';
      for (const s of stars) {
        const x = wrap(s.x * w + turn(s.depth), w), y = wrap(s.y * h + tilt(s.depth), h);
        ctx.globalAlpha = s.alpha * (0.75 + 0.25 * Math.sin(time * 1.3 + s.phase)) * (1 - 0.5 * (y / h));
        ctx.fillStyle = s.color; ctx.fillRect(x, y, s.size, s.size);
      }
      ctx.globalAlpha = 0.6;
      for (const c of clouds) {
        const size = c.size * Math.max(w, h) * 0.8, W = w + size, H = h + size;
        const x = wrap(c.x * W + turn(c.depth) + drift.x * c.speed, W) - size;
        const y = wrap(c.y * H + tilt(c.depth) + drift.y * c.speed, H) - size;
        ctx.drawImage(c.img, x, y, size, size);
      }
      ctx.globalCompositeOperation = 'source-over';

      for (const r of wrecks) {
        const W = w + 120, H = h + 120, s = r.size;
        const x = wrap(r.x * W + turn(r.depth), W) - 60;
        const y = wrap(r.y * H + tilt(r.depth), H) - 60 + Math.sin(time * 0.35 + r.phase) * 3;
        ctx.globalAlpha = 0.45 + r.depth * 1.2;
        ctx.fillStyle = '#3a3070';
        ctx.beginPath(); ctx.moveTo(x - s * 1.2, y);
        r.rock.slice().reverse().forEach(([px, py]) => ctx.lineTo(x - px * s, y + py * s));
        ctx.lineTo(x + s * 1.2, y); ctx.fill();
        for (const [px, pw, ph] of r.ruins) ctx.fillRect(x + px * s, y - ph * s, pw * s, ph * s + 1);
        ctx.fillStyle = '#6f62b0'; ctx.fillRect(x - s * 1.2, y - 1, s * 2.4, 1);   // Licht auf der Kante
      }
      ctx.globalAlpha = 1;

      /* Abgrund: außen dunkel, tief unten ein Glimmen. Mit dem Schlundwyrm wird es rot. */
      const gx = w / 2, gy = h * (1.2 - down * 0.65), R = Math.max(w, h) * 0.55;
      const beat = 0.85 + 0.15 * Math.sin(time * (deep ? 1.6 : 0.5));
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, R);
      const rgb = deep ? '235,60,110' : '60,190,200';
      glow.addColorStop(0, `rgba(${rgb},${(deep ? 0.34 : 0.2) * beat})`);
      glow.addColorStop(0.45, `rgba(90,50,170,${0.12 * beat})`); glow.addColorStop(1, 'rgba(90,50,170,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      const edge = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      edge.addColorStop(0, 'rgba(2,1,8,0)'); edge.addColorStop(1, 'rgba(2,1,8,.7)');
      ctx.fillStyle = edge; ctx.fillRect(0, 0, w, h);
    }

    /* 30 Bilder je Sekunde reichen für etwas, das so langsam zieht */
    function tick(now) {
      requestAnimationFrame(tick);
      if (now - last < 32) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const ratio = window.devicePixelRatio || 1;
      if (cv.clientWidth !== w || cv.clientHeight !== h || ratio !== dpr) {
        w = cv.clientWidth; h = cv.clientHeight; dpr = ratio;
        cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      if (!w || !h) return;
      if (!calm) {
        time += dt;
        /* Windrichtung in der Welt, so gedreht und geneigt wie die Kamera */
        const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), pace = (5 + wind.force * 22) * dt;
        drift.x += (wind.x * c - wind.z * s) * pace;
        drift.y += (wind.x * s + wind.z * c) * Math.sin(cam.pitch) * pace;
      }
      paint();
    }
    requestAnimationFrame(tick);

    return {
      /* x, z: Richtung in der Welt; force 0..1; boss: der Wyrm ist wach */
      set(x, z, force, boss) { const n = Math.hypot(x, z) || 1; wind = { x: x / n, z: z / n, force }; deep = boss; },
    };
  }

  root.AetherSky = { create };
})(window);
