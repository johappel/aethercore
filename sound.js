/* Klänge, im Browser erzeugt (Web Audio), ohne Dateien. play(name, verzögerungMs) */
(function (root) {
  'use strict';
  let ctx = null, out = null, noise = null;
  let muted = localStorage.getItem('aether.mute') === '1';
  const last = {};

  /* Ton mit Hüllkurve: Frequenz gleitet von f0 nach f1 */
  function tone(c, to, t, f0, f1, dur, vol, type, attack) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.02);
  }
  /* Gefiltertes Rauschen; die Filterfrequenz läuft f0 -> f1 -> f2 */
  function hiss(c, to, t, dur, vol, kind, f0, f1, f2, attack) {
    if (!noise || noise.sampleRate !== c.sampleRate) {
      noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noise; s.loop = true;
    f.type = kind; f.Q.value = kind === 'bandpass' ? 1.4 : 0.7;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.55);
    f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(to); s.start(t); s.stop(t + dur + 0.02);
  }
  const bell = (c, to, t, f, vol, dur) => [[1, 1], [2.76, 0.4], [5.4, 0.18]].forEach(([m, v]) => tone(c, to, t, f * m, f * m, dur / Math.sqrt(m), vol * v));

  const SOUNDS = {
    wind: (c, to, t) => { hiss(c, to, t, 5.4, 0.5, 'bandpass', 220, 900, 260, 1.8); hiss(c, to, t + 0.3, 4.8, 0.18, 'bandpass', 700, 1900, 600, 2.2); },
    crash: (c, to, t) => {
      hiss(c, to, t, 0.9, 0.9, 'lowpass', 3500, 600, 90);
      tone(c, to, t, 120, 35, 0.6, 0.9, 'sine');
      [0.12, 0.23, 0.31, 0.45].forEach((d, i) => hiss(c, to, t + d, 0.09, 0.3 - i * 0.05, 'bandpass', 1400 - i * 200, 900, 700));
    },
    cannon: (c, to, t) => { hiss(c, to, t, 0.22, 0.6, 'lowpass', 2600, 500, 120, 0.003); tone(c, to, t, 150, 45, 0.25, 0.6, 'sine', 0.003); },
    damage: (c, to, t) => { tone(c, to, t, 220, 60, 0.45, 0.4, 'sawtooth'); hiss(c, to, t, 0.3, 0.35, 'lowpass', 1800, 700, 200); },
    fly: (c, to, t) => hiss(c, to, t, 1.6, 0.3, 'bandpass', 300, 1500, 350, 0.6),
    dock: (c, to, t) => { bell(c, to, t, 620, 0.3, 1.8); bell(c, to, t + 0.45, 620, 0.2, 1.8); },
    tow: (c, to, t) => { [0, 0.09, 0.2].forEach((d) => tone(c, to, t + d, 900, 500, 0.07, 0.18, 'square')); tone(c, to, t + 0.3, 90, 140, 0.7, 0.25, 'triangle', 0.1); },
    harvest: (c, to, t) => [523, 659, 784].forEach((f, i) => tone(c, to, t + i * 0.09, f, f, 0.35, 0.22, 'triangle')),
    build: (c, to, t) => [0, 0.22, 0.44].forEach((d) => { hiss(c, to, t + d, 0.08, 0.5, 'bandpass', 2200, 1500, 900, 0.002); tone(c, to, t + d, 260, 150, 0.1, 0.3, 'triangle'); }),
    /* Siegesfanfare: aufsteigender Dreiklang, dann ein gehaltener Schlusston */
    victory: (c, to, t) => [[0, 523, 0.14], [0.13, 659, 0.14], [0.26, 784, 0.14], [0.42, 1047, 0.9]].forEach(([d, f, len]) => { tone(c, to, t + d, f, f, len, 0.2, 'triangle', 0.01); tone(c, to, t + d, f / 2, f / 2, len, 0.12, 'square', 0.01); }),
    turn: (c, to, t) => { bell(c, to, t, 660, 0.18, 0.9); bell(c, to, t + 0.16, 880, 0.18, 1.1); },
    event: (c, to, t) => [392, 466, 587].forEach((f, i) => tone(c, to, t + i * 0.16, f, f, 0.9, 0.2, 'sine', 0.05)),
    /* Wertungen: Münze, Applaus, Phaser (Wissen), Fanfare (Einfluss); ...Down beim Verlieren */
    gold: (c, to, t) => [0, 0.12].forEach((d, i) => bell(c, to, t + d, i ? 1760 : 1320, 0.22, 0.8)),
    goldDown: (c, to, t) => [0, 0.12].forEach((d, i) => bell(c, to, t + d, i ? 880 : 1175, 0.18, 0.4)),
    fame: (c, to, t) => { for (let i = 0; i < 46; i++) { const d = i * 0.028 + Math.random() * 0.03; hiss(c, to, t + d, 0.045, 0.5 * Math.sin(Math.PI * (i + 3) / 52), 'bandpass', 900 + Math.random() * 1400, 1100, 800, 0.002); } },
    /* Fracht: Plopp je Stück, beim Weggeben tiefer */
    pop: (c, to, t) => { tone(c, to, t, 260, 820, 0.09, 0.4, 'sine', 0.004); hiss(c, to, t, 0.02, 0.2, 'bandpass', 1800, 1500, 1200, 0.001); },
    popDown: (c, to, t) => tone(c, to, t, 620, 190, 0.11, 0.35, 'sine', 0.004),
    fameDown: (c, to, t) => [220, 185].forEach((f, i) => tone(c, to, t + i * 0.25, f, f * 0.8, 0.4, 0.22, 'sawtooth', 0.05)),
    lore: (c, to, t) => [0, 0.14, 0.28].forEach((d) => { tone(c, to, t + d, 1900, 240, 0.3, 0.16, 'sawtooth'); tone(c, to, t + d, 1930, 250, 0.3, 0.14, 'square'); }),
    loreDown: (c, to, t) => { tone(c, to, t, 900, 150, 0.5, 0.14, 'sawtooth'); tone(c, to, t, 915, 155, 0.5, 0.12, 'square'); },
    influence: (c, to, t) => [[0, 392], [0.16, 392], [0.32, 587]].forEach(([d, f]) => { tone(c, to, t + d, f, f, d > 0.2 ? 0.8 : 0.15, 0.14, 'sawtooth', 0.03); tone(c, to, t + d, f / 2, f / 2, d > 0.2 ? 0.8 : 0.15, 0.2, 'triangle', 0.03); }),
  };

  /* Ausgang mit Begrenzer, damit mehrere Zusammenstöße gleichzeitig nicht übersteuern */
  function chain(c) {
    const limit = c.createDynamicsCompressor(), g = c.createGain();
    g.gain.value = 0.55; g.connect(limit).connect(c.destination);
    return g;
  }
  /* Browser erlauben Ton erst nach einer Eingabe */
  function wake() {
    const AC = root.AudioContext || root.webkitAudioContext;
    if (muted || !AC) return;
    if (!ctx) { ctx = new AC(); out = chain(ctx); }
    if (ctx.state === 'suspended') ctx.resume();
  }
  ['pointerdown', 'keydown'].forEach((e) => root.addEventListener(e, wake, true));

  function play(name, delay) {
    if (muted || !ctx || ctx.state !== 'running' || !SOUNDS[name]) return;
    const t = ctx.currentTime + 0.02 + (delay || 0) / 1000;
    if (Math.abs(t - (last[name] ?? -9)) < 0.08) return;   // gleichzeitig nur einmal
    last[name] = t;
    SOUNDS[name](ctx, out, t);
  }
  /* Angefangenes und Geplantes verstummt */
  function stop() {
    if (!ctx) return;
    out.disconnect(); out = chain(ctx);
    Object.keys(last).forEach((k) => delete last[k]);
  }
  function setMuted(m) {
    muted = m;
    localStorage.setItem('aether.mute', m ? '1' : '0');
    if (m) stop(); else wake();
  }

  root.AetherSound = { play, stop, setMuted, muted: () => muted, SOUNDS, chain };
})(window);
