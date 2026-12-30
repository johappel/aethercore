/* Three.js-Modelle: Luftschiffe, Inseln, Stadt, Stege. Die Kamera deckt sich mit der Projektion in view3d.js.
   Ohne Three.js (offline) liefert create() null, dann zeichnet view3d.js die einfachen Prismen. */
(function () {
'use strict';

function create(canvas, A, HEIGHT, LEVEL_COLOR, world) {
const T = window.THREE;
if (!T) return null;
let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
const V = (x, y, z) => new T.Vector3(x, y, z);
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(30, 1, 0.5, 120);

/* Umgebung für Metallglanz */
const env = new T.Scene();
env.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: 0x3a3048, side: T.BackSide })));
[[0, 9, 0, 10, 0.2, 10, 0xfff2dc], [-9, 2, 3, 0.2, 7, 6, 0xffd9a0], [9, 1, -3, 0.2, 6, 5, 0x9fc4ff], [0, 1, 9, 8, 4, 0.2, 0xbfb0d8]]
  .forEach(([x, y, z, a, b, c, col]) => {
    const m = new T.Mesh(new T.BoxGeometry(a, b, c), new T.MeshBasicMaterial({ color: col }));
    m.position.set(x, y, z); env.add(m);
  });
scene.environment = new T.PMREMGenerator(renderer).fromScene(env, 0.04).texture;
scene.add(new T.HemisphereLight(0xcfd8ff, 0x3a2418, 0.45));
const sun = new T.DirectionalLight(0xffedd0, 1.7);
sun.position.set(-8, 14, 9); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, far: 40 });
scene.add(sun);
const rim = new T.DirectionalLight(0xa070ff, 0.8); rim.position.set(5, 2, -8); scene.add(rim);

/* ---------- Materialien ---------- */
const lin = (hex) => new T.Color(hex).convertSRGBToLinear();
const cache = new Map();
function mat(hex, o) {
  const key = hex + JSON.stringify(o || {});
  if (!cache.has(key)) {
    const m = new T.MeshStandardMaterial({ roughness: 0.7, ...o, color: lin(hex) });
    if (o && o.emissive) m.emissive = lin(o.emissive);
    cache.set(key, m);
  }
  return cache.get(key);
}
function canvasTex(base, paint, rx, ry) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  paint(g);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
  return t;
}
const speckle = (g, n) => { for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < 0.6 ? 'rgba(40,10,0,0.10)' : 'rgba(255,230,190,0.08)'; g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 7, 0, 7); g.fill(); } };
const planks = (g) => {
  for (let y = 0; y < 512; y += 32) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,210,150'},${Math.random() * 0.12})`; g.fillRect(0, y, 512, 30);
    g.fillStyle = '#2b180c'; g.fillRect(0, y, 512, 3); g.fillRect((y * 7) % 512, y, 3, 32);
  }
  speckle(g, 500);
};
const tex = (base, paint, rx, ry, o) => new T.MeshStandardMaterial({ map: canvasTex(base, paint, rx, ry), roughness: 0.55, ...o });
const brass = mat('#c99a4e', { metalness: 0.9, roughness: 0.34 });
const darkBrass = mat('#7a5a32', { metalness: 0.85, roughness: 0.5 });
const iron = mat('#33302e', { metalness: 0.8, roughness: 0.45 });
const rope = mat('#b59a6c', { roughness: 0.95 });
const gem = mat('#2fe08a', { emissive: '#128c50', roughness: 0.15, metalness: 0.3 });
const glow = mat('#ffd98a', { emissive: '#b97a1c' });
const hole = mat('#120c08', { roughness: 1 });
const tan = tex('#a97f55', (g) => speckle(g, 900), 3, 2, { metalness: 0.2 });
const deckWood = tex('#9a6b3f', planks, 0.45, 0.45, { roughness: 0.7, side: T.DoubleSide });
const LIVERY = ['#a8262a', '#6d2f9e', '#1f5fc0'].map((c) => ({
  cloth: tex(c, (g) => speckle(g, 900), 3, 2, { metalness: 0.15 }),
  wood: tex(c, planks, 0.5, 1, { side: T.DoubleSide }),
}));

/* ---------- Bausteine ---------- */
let into = null;                                   // Gruppe, in die gerade gebaut wird
function add(geo, m, x = 0, y = 0, z = 0, parent = into) {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z); parent.add(o); return o;
}
const box = (a, b, c, m, x, y, z, p) => add(new T.BoxGeometry(a, b, c), m, x, y, z, p);
const ball = (r, m, x, y, z, p) => add(new T.SphereGeometry(r, 10, 8), m, x, y, z, p);
const cyl = (r0, r1, h, m, x, y, z, p, n = 14) => add(new T.CylinderGeometry(r0, r1, h, n), m, x, y, z, p);
const torus = (r, t, m, x, y, z, p, n = 32) => add(new T.TorusGeometry(r, t, 6, n), m, x, y, z, p);
const tube = (pts, r, m, seg = 40) => add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, r, 6), m);
function strut(a, b, r, m, p) {
  const d = b.clone().sub(a);
  const o = cyl(r, r, d.length(), m, 0, 0, 0, p, 6);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return o;
}

/* Alle Teile mit gleichem Material zu einem Mesh verschmelzen: wenige Zeichenaufrufe */
function bake(src) {
  src.updateMatrixWorld(true);
  const parts = new Map();
  src.traverse((o) => {
    if (!o.isMesh) return;
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
    if (!parts.has(o.material)) parts.set(o.material, []);
    parts.get(o.material).push(g);
    o.geometry.dispose();
  });
  const out = new T.Group();
  parts.forEach((list, m) => {
    const geo = new T.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const data = new Float32Array(list.reduce((s, g) => s + g.attributes.position.count * size, 0));
      let at = 0;
      list.forEach((g) => { if (g.attributes[name]) data.set(g.attributes[name].array, at); at += g.attributes.position.count * size; });
      geo.setAttribute(name, new T.BufferAttribute(data, size));
    }
    list.forEach((g) => g.dispose());
    const mesh = new T.Mesh(geo, m);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.solid = m;
    out.add(mesh);
  });
  return out;
}
const build = (fn) => { into = new T.Group(); fn(); const g = into; into = null; return bake(g); };

/* Durchscheinend (Nahansicht, Ebenenfilter, Geisterschiff) */
const faded = new Map();
function fade(group, alpha) {
  if (group.userData.alpha === alpha) return;
  group.userData.alpha = alpha;
  group.traverse((o) => {
    if (!o.isMesh) return;
    const solid = o.userData.solid;
    o.castShadow = alpha === 1;
    if (alpha === 1) { o.material = solid; return; }
    const key = solid.uuid + alpha;
    if (!faded.has(key)) { const m = solid.clone(); m.transparent = true; m.opacity = alpha; m.depthWrite = false; faded.set(key, m); }
    o.material = faded.get(key);
  });
}

/* ---------- Luftschiff ---------- */
function ship(livery) {
  const { cloth, wood } = LIVERY[livery];
  return build(() => {
    const medallion = (x, y, z, r, rotY) => {
      const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = rotY; into.add(g);
      cyl(r, r, 0.08, darkBrass, 0, 0, 0, g).rotation.x = Math.PI / 2;
      torus(r, r * 0.2, brass, 0, 0, 0.05, g);
      ball(r * 0.6, gem, 0, 0, 0.03, g).scale.z = 0.55;
    };
    const L = 3.5, R = 1.45, BY = 3.55, DECK = 0.85;
    const radius = (x) => R * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x / L), 2.4)), 0.56);
    const onSkin = (x, a, lift = 0) => V(x, BY + (radius(x) + lift) * Math.sin(a), (radius(x) + lift) * Math.cos(a));
    [[-3.5, -2.55, cloth], [-2.55, -1.75, tan], [-1.75, -0.45, cloth], [-0.45, 0.45, tan], [0.45, 1.75, cloth], [1.75, 2.55, tan], [2.55, 3.5, cloth]]
      .forEach(([a, b, m]) => {
        const pts = Array.from({ length: 13 }, (_, i) => { const x = a + (b - a) * i / 12; return new T.Vector2(radius(x), x); });
        add(new T.LatheGeometry(pts, 36), m, 0, BY, 0).rotation.z = -Math.PI / 2;
        if (b < L) torus(radius(b), 0.055, brass, b, BY, 0, into, 40).rotation.y = Math.PI / 2;
      });
    const span = Array.from({ length: 21 }, (_, i) => -L + 0.12 + (2 * L - 0.24) * i / 20);
    for (let k = 0; k < 10; k++) tube(span.map((x) => onSkin(x, Math.PI * 2 * (k + 0.5) / 10, 0.015)), 0.038, brass);
    [[-2.55, -1.75], [1.75, 2.55]].forEach(([a, b]) => {
      for (let k = 0; k < 14; k++) {
        const w = Math.PI * 2 * k / 14, d = Math.PI * 2 / 14;
        [[w, w + d], [w + d, w]].forEach(([s, e]) => tube([0, 0.5, 1].map((t) => onSkin(a + (b - a) * t, s + (e - s) * t, 0.02)), 0.028, darkBrass, 4));
      }
    });
    [-1, 1].forEach((s) => {
      medallion(0, BY, s * (R + 0.02), 0.3, s > 0 ? 0 : Math.PI);
      add(new T.ConeGeometry(0.3, 0.42, 16), brass, s * (L + 0.06), BY, 0).rotation.z = -s * Math.PI / 2;
      ball(0.11, brass, s * (L + 0.3), BY, 0);
    });

    /* Rumpf, Bug links */
    const beam = (x) => { const t = (x + 3) / 5.6; return 1.02 * Math.pow(Math.max(0, Math.sin(Math.min(t, 0.62) / 0.62 * Math.PI / 2)), 0.75) * (t > 0.62 ? 1 - 0.25 * Math.pow((t - 0.62) / 0.38, 2) : 1); };
    const depth = (x) => 0.95 * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x + 3.1) / 6.1))));
    const sheer = (x) => DECK + 0.45 * Math.pow(Math.max(0, -x - 1) / 2, 2);
    const section = (x, u) => { const a = u * Math.PI; return V(x, sheer(x) - depth(x) * Math.pow(Math.sin(a), 0.8), beam(x) * Math.cos(a)); };
    const NX = 30, NU = 14, xs = Array.from({ length: NX + 1 }, (_, i) => -3 + 5.6 * i / NX);
    const grid = (rows, cols, point, uv, m) => {
      const pos = [], st = [], idx = [];
      for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const p = point(i, j); pos.push(p.x, p.y, p.z); st.push(...uv(p, i, j)); }
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(st, 2));
      g.setIndex(idx); g.computeVertexNormals();
      add(g, m);
    };
    grid(NX, NU, (i, j) => section(xs[i], j / NU), (p, i, j) => [p.x * 0.5, j / NU * 2], wood);
    grid(NX, 1, (i, j) => V(xs[i], sheer(xs[i]) - 0.02, beam(xs[i]) * (j ? -1 : 1)), (p) => [p.x * 0.5, p.z * 0.5], deckWood);
    const stern = new T.Shape(Array.from({ length: NU + 1 }, (_, j) => { const p = section(2.6, j / NU); return new T.Vector2(p.z, p.y); }));
    add(new T.ShapeGeometry(stern), wood, 2.6, 0, 0).rotation.y = -Math.PI / 2;
    [0, 0.16, 0.32].forEach((u, n) => [u, 1 - u].forEach((w) => tube(xs.map((x) => section(x, w)), n ? 0.035 : 0.07, brass, 30)));
    tube(xs.map((x) => section(x, 0.5)), 0.08, darkBrass, 30);
    [-1, 1].forEach((s) => {
      for (let x = -2.6; x <= 2.5; x += 0.42) {
        const y = sheer(x), z = s * beam(x) * 0.98;
        strut(V(x, y, z), V(x, y + 0.26, z), 0.026, brass);
        ball(0.045, brass, x, y + 0.28, z);
      }
      tube(xs.filter((x) => x > -2.8).map((x) => V(x, sheer(x) + 0.26, s * beam(x) * 0.98)), 0.032, darkBrass, 30);
    });
    strut(V(-2.7, sheer(-2.7) - 0.1, 0), V(-3.9, sheer(-3) + 0.3, 0), 0.07, darkBrass);
    ball(0.11, brass, -3.9, sheer(-3) + 0.3, 0);

    [[-1.7, 0], [-0.95, 0.4], [-0.95, -0.4], [0.55, 0.45], [0.55, -0.45]].forEach(([x, z]) => {
      cyl(0.17, 0.17, 0.02, hole, x, DECK, z, into, 6);
      torus(0.19, 0.035, brass, x, DECK + 0.02, z, into, 6).rotation.x = Math.PI / 2;
    });
    cyl(0.33, 0.33, 0.02, hole, -0.15, DECK, 0, into, 24);
    torus(0.35, 0.05, brass, -0.15, DECK + 0.03, 0).rotation.x = Math.PI / 2;
    [-1, 1].forEach((s) => [-0.55, 0.15].forEach((x) => {
      box(0.3, 0.1, 0.22, deckWood, x, DECK + 0.07, s * 0.62);
      cyl(0.07, 0.1, 0.55, iron, x, DECK + 0.21, s * 0.74).rotation.x = s * Math.PI / 2;
      torus(0.075, 0.025, brass, x, DECK + 0.21, s * 1.01);
    }));

    /* Heckkajüte */
    box(1.15, 0.75, 1.15, wood, 1.85, DECK + 0.375, 0);
    [0.02, 0.75].forEach((h) => box(1.24, 0.08, 1.24, brass, 1.85, DECK + h, 0));
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => strut(V(1.85 + a * 0.58, DECK, b * 0.58), V(1.85 + a * 0.58, DECK + 0.75, b * 0.58), 0.055, brass)));
    const windowAt = (x, y, z, rotY) => {
      const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = rotY; into.add(g);
      box(0.17, 0.24, 0.03, gem, 0, 0, 0, g);
      cyl(0.085, 0.085, 0.03, gem, 0, 0.12, 0, g).rotation.x = Math.PI / 2;
      torus(0.098, 0.025, brass, 0, 0.12, 0.012, g, 16);
      [-0.095, 0.095, 0].forEach((dx) => box(0.025, 0.26, 0.04, brass, dx, 0, 0.008, g));
    };
    [-0.3, 0, 0.3].forEach((d) => { windowAt(1.85 + d, DECK + 0.33, 0.59, 0); windowAt(1.85 + d, DECK + 0.33, -0.59, Math.PI); windowAt(2.44, DECK + 0.33, d, Math.PI / 2); });
    box(0.75, 0.42, 0.75, wood, 1.9, DECK + 1.0, 0);
    box(0.84, 0.06, 0.84, brass, 1.9, DECK + 1.2, 0);
    [-0.18, 0.18].forEach((d) => { windowAt(1.9 + d, DECK + 0.95, 0.39, 0); windowAt(1.9 + d, DECK + 0.95, -0.39, Math.PI); windowAt(1.51, DECK + 0.95, d, -Math.PI / 2); });
    add(new T.SphereGeometry(0.45, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cloth, 1.9, DECK + 1.22, 0).scale.y = 0.85;
    for (let k = 0; k < 4; k++) { const r = torus(0.455, 0.025, brass, 1.9, DECK + 1.22, 0); r.rotation.y = k * Math.PI / 4; r.scale.y = 0.85; }
    ball(0.08, brass, 1.9, DECK + 1.7, 0);

    /* Aufhängung */
    [-1, 1].forEach((s) => {
      [-2.3, -1.1, 0.1, 1.3, 2.4].forEach((x) => strut(V(x, sheer(x) + 0.26, s * beam(x) * 0.96), onSkin(x * 0.95, -Math.PI / 2 + s * 0.62, 0.02), 0.024, rope));
      [-1.55, 0.95].forEach((x) => {
        const a = [-0.14, 0.14].map((d) => V(x + d, DECK + 0.05, s * beam(x) * 1.02));
        const b = [-0.11, 0.11].map((d) => onSkin(x + d, -Math.PI / 2 + s * 0.55, 0.02));
        a.forEach((p, i) => strut(p, b[i], 0.026, rope));
        for (let t = 0.1; t < 1; t += 0.14) strut(a[0].clone().lerp(b[0], t), a[1].clone().lerp(b[1], t), 0.022, rope);
      });
    });

    /* Gondeln mit Propellern */
    [-1, 1].forEach((s) => [0.45, 1.75].forEach((x, n) => {
      const z = s * (beam(x) + 0.34), y = 0.38;
      const drum = (r, len, m, dx) => { cyl(r, r, len, m, x + dx, y, z).rotation.z = Math.PI / 2; };
      drum(0.26, 0.7, brass, 0);
      [-0.26, 0, 0.26].forEach((dx) => { torus(0.27, 0.04, darkBrass, x + dx, y, z).rotation.y = Math.PI / 2; });
      drum(0.19, 0.12, iron, 0.4);
      strut(V(x, y, z), V(x, y + 0.1, s * beam(x) * 0.6), 0.08, darkBrass);
      medallion(x, y, z + s * 0.27, 0.11, s > 0 ? 0 : Math.PI);
      if (n) return;
      ball(0.1, brass, x - 0.53, y, z);
      for (let k = 0; k < 3; k++) {
        const arm = new T.Group(); arm.position.set(x - 0.5, y, z); arm.rotation.x = k * Math.PI * 2 / 3 + 0.3; into.add(arm);
        const blade = ball(1, tan, 0, 0.3, 0, arm); blade.scale.set(0.025, 0.27, 0.09); blade.rotation.y = 0.5;
      }
    }));
    [-1, 1].forEach((s) => medallion(-1.0, 0.45, s * beam(-1.0) * 0.93, 0.17, s > 0 ? 0 : Math.PI));
  });
}

/* ---------- Inseln ---------- */
function island(i) {
  return build(() => {
    const top = i.barren ? '#8d877a' : i.type === 'wood' ? '#4c8f45' : '#7d93a0';
    const rock = mat('#6b4f3a', { flatShading: true }), rock2 = mat('#54402f', { flatShading: true });
    cyl(0.82, 0.3, 0.45, rock, 0, -0.5, 0, into, 6);
    add(new T.ConeGeometry(0.34, 0.45, 5), rock2, 0.05, -0.93, 0).rotation.x = Math.PI;
    [[0.5, -0.55, 0.2], [-0.45, -0.6, -0.3], [-0.1, -0.7, 0.45]].forEach(([x, y, z]) => add(new T.DodecahedronGeometry(0.2), rock2, x, y, z));
    cyl(0.9, 0.82, 0.26, mat(top, { flatShading: true }), 0, -0.14, 0, into, 6);
    torus(0.91, 0.028, mat(LEVEL_COLOR[i.level], { emissive: LEVEL_COLOR[i.level] }), 0, -0.01, 0, into, 6).rotation.set(Math.PI / 2, 0, Math.PI / 6);
    if (i.barren) {
      [[-0.45, 0.2, 0.13], [0.4, -0.3, 0.1], [0.2, 0.45, 0.08]].forEach(([x, z, r]) => add(new T.DodecahedronGeometry(r), mat('#77706a', { flatShading: true }), x, r * 0.5, z));
      return;
    }
    if (i.type === 'wood') {
      [[-0.42, -0.1, 1], [0.34, -0.36, 0.9], [0.18, 0.4, 0.75], [-0.2, -0.52, 0.65], [0.55, 0.12, 0.55], [-0.3, 0.42, 0.5]].forEach(([x, z, s]) => {
        cyl(0.04 * s, 0.06 * s, 0.25 * s, mat('#5a3b22'), x, 0.12 * s, z, into, 6);
        [[0.27, 0.34, 0.3], [0.2, 0.3, 0.5], [0.13, 0.25, 0.68]].forEach(([r, h, y]) =>
          add(new T.ConeGeometry(r * s, h * s, 8), mat(y > 0.6 ? '#3f8f4c' : '#22663a', { flatShading: true }), x, y * s, z));
      });
      [[0.02, -0.12], [-0.55, 0.22]].forEach(([x, z]) => ball(0.09, mat('#76b04c', { flatShading: true }), x, 0.05, z));
    } else {
      [[-0.35, -0.12, 0.34], [0.3, -0.28, 0.26], [0.14, 0.36, 0.22]].forEach(([x, z, r], n) => {
        const o = add(new T.DodecahedronGeometry(r), mat('#b9bfc8', { flatShading: true }), x, r * 0.55, z);
        o.rotation.set(n, n * 2, 0); o.scale.y = 0.8;
      });
      [[-0.45, 0.35, 0.3], [-0.3, 0.45, 0.18], [0.52, 0.18, 0.22]].forEach(([x, z, h], n) => {
        add(new T.ConeGeometry(0.08, h, 6), mat('#8fe8ff', { emissive: '#1f7f99', roughness: 0.2, flatShading: true }), x, h / 2, z).rotation.z = (n - 1) * 0.3;
      });
    }
  });
}

/* Geentertes Bruchstück im Schlepp: hängt an Seilen unter dem Rumpf, ein zweites darunter */
function tow(count) {
  return build(() => {
    for (let n = 0; n < count; n++) {
      const y = -0.42 - n * 0.48;
      cyl(0.36, 0.12, 0.28, mat('#6b4f3a', { flatShading: true }), 0, y - 0.18, 0, into, 6);
      cyl(0.38, 0.36, 0.09, mat('#8d877a', { flatShading: true }), 0, y, 0, into, 6);
      add(new T.DodecahedronGeometry(0.08), mat('#77706a', { flatShading: true }), 0.1, y + 0.09, 0.08);
      [-1, 1].forEach((s) => strut(V(s * (n ? 0.3 : 0.5), y + (n ? 0.48 : 0.42), 0), V(s * 0.3, y + 0.04, 0), 0.018, rope));
    }
  });
}

/* ---------- Stadt ---------- */
function roofGeo(w, h, d) {                                        // Satteldach
  const s = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]);
  const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}
function house(x, y, z, w, h, d, wall, roof, turn) {
  const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = turn; into.add(g);
  const beamWood = mat('#4a3020');
  box(w, h, d, mat(wall), 0, h / 2, 0, g);
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => box(w * 0.07, h, w * 0.07, beamWood, a * w / 2, h / 2, b * d / 2, g)));
  box(w * 1.04, h * 0.06, d * 1.04, beamWood, 0, h * 0.97, 0, g);
  add(roofGeo(w * 1.18, h * 0.7, d * 1.12), mat(roof, { flatShading: true }), 0, h, 0, g);
  box(w * 0.2, h * 0.45, 0.02, beamWood, 0, h * 0.23, d / 2, g);
  [-1, 1].forEach((a) => {
    box(w * 0.16, h * 0.2, 0.02, glow, a * w * 0.3, h * 0.62, d / 2, g);
    box(w * 0.16, h * 0.2, 0.02, glow, a * w * 0.3, h * 0.62, -d / 2, g);
    box(0.02, h * 0.2, d * 0.18, glow, a * w / 2, h * 0.6, 0, g);
  });
  box(w * 0.14, h * 0.55, w * 0.14, mat('#7d5446'), w * 0.25, h * 1.45, -d * 0.2, g);
}
/* Öffentliches Gebäude; noch nicht errichtet erscheint es durchscheinend als Geist */
function publicBuilding(pub, p, top) {
  if (pub === 'denkmal') {
    cyl(0.5, 0.62, 0.18, mat('#aaa6b8'), 0, top + 0.09, 0, into, 8);
    cyl(0.35, 0.42, 0.18, mat('#c3bfd0'), 0, top + 0.27, 0, into, 8);
    cyl(0.12, 0.2, 1.3, mat('#e9e4f5'), 0, top + 1.0, 0, into, 4);
    ball(0.17, mat('#ffd15c', { metalness: 0.9, roughness: 0.25, emissive: '#6a4a00' }), 0, top + 1.8, 0);
    return;
  }
  if (pub === 'rat') return councilHall(top);
  const wall = { handel: '#d8a657', taverne: '#b9744a' }[pub];
  const roof = { handel: '#2f7d6d', taverne: '#8c2f2f' }[pub];
  const turn = Math.atan2(world(p).x, world(p).z);                  // Tür nach außen
  house(0, top, 0, 0.8, 0.62, 0.7, wall, roof, turn);
  house(Math.cos(turn) * 0.5, top, -Math.sin(turn) * 0.5, 0.34, 0.4, 0.42, wall, roof, turn);
}
/* Ratssaal am Fuß des Turms: Säulenvorbau mit blauem Satteldach, mittig vor der Turmseite schräg vorn links.
   Die Rückwand steckt im Turm, die Stufen enden vor dem Messingrand des Feldes. */
const HALL_TURN = -Math.PI / 8;
function councilHall(top) {
  const wall = mat('#d6d2e4'), step = mat('#aaa6b8'), roof = mat('#3d55a5', { flatShading: true });
  const g = new T.Group(); g.position.y = top; g.rotation.y = HALL_TURN; into.add(g);
  box(0.64, 0.04, 0.3, step, 0, 0.02, 0.65, g);
  box(0.6, 0.04, 0.275, step, 0, 0.06, 0.6375, g);
  box(0.54, 0.34, 0.16, wall, 0, 0.25, 0.58, g);
  box(0.11, 0.24, 0.02, glow, 0, 0.2, 0.662, g);
  [-0.24, -0.09, 0.09, 0.24].forEach((x) => cyl(0.022, 0.027, 0.34, wall, x, 0.25, 0.74, g, 8));
  box(0.58, 0.05, 0.28, wall, 0, 0.445, 0.635, g);
  add(roofGeo(0.68, 0.2, 0.31), roof, 0, 0.47, 0.64, g);
  add(roofGeo(0.5, 0.14, 0.012), wall, 0, 0.485, 0.797, g);          // Giebelfeld
  ball(0.03, brass, 0, 0.535, 0.803, g);
}
/* Der Turm als Ruine: Stein für Stein gemauert, zur Kamera hin aufgerissen. Hinten links steht die Wand noch fast in
   alter Höhe, vorn rechts ist sie bis zum Boden weggebrochen; davor liegen Schutt und das abgestürzte Dach. */
function ruin(top) {
  const rnd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };   // jedes Mal dieselbe Ruine
  const stones = ['#a3967c', '#94886f', '#b0a285', '#857a66'].map((c) => mat(c, { flatShading: true, roughness: 0.95 }));
  const soot = ['#4b443c', '#5d5548'].map((c) => mat(c, { flatShading: true, roughness: 1 }));
  const char = mat('#2a1d15', { roughness: 1 }), tile = mat('#94472b', { flatShading: true, roughness: 0.9 });
  const moss = mat('#5f7a3a', { flatShading: true, roughness: 1 });
  const GAP = 0.55, COURSE = 0.13, N = 18;                           // Richtung der Bresche, Steinhöhe, Steine je Lage
  const radius = (y) => (y < 1.5 ? 0.72 - y * 0.09 : 0.54 - (y - 1.5) * 0.09);
  const away = (a) => Math.abs(Math.atan2(Math.sin(a - GAP), Math.cos(a - GAP))) / Math.PI;   // 0 = Bresche, 1 = gegenüber
  const height = (a) => {                                            // Bruchkante: steil, zackig, mit stehen gebliebenen Zähnen
    const d = away(a), k = Math.round(((a + Math.PI * 4) % (Math.PI * 2)) / (Math.PI * 2) * N) % N;
    const base = d < 0.17 ? 0.12 : d < 0.42 ? 0.35 + (d - 0.17) * 4.4 : 1.45 + (d - 0.42) * 2.1;
    return base + (rnd(k + 3) - 0.5) * (d < 0.17 ? 0.16 : 0.62);
  };
  for (let n = 0; n * COURSE < 2.8; n++) {
    const y = (n + 0.5) * COURSE, r = radius(y), w = Math.PI * 2 * r / N;
    for (let k = 0; k < N; k++) {
      const a = (k + (n % 2) / 2) * Math.PI * 2 / N, h = height(a), id = n * 31 + k, left = h - y;
      if (left < 0) continue;
      const pane = k % 3 === 1 && ((y > 0.5 && y < 0.78) || (y > 1.05 && y < 1.33) || (y > 1.85 && y < 2.12));
      if (pane || (left > 0.3 && rnd(id) < 0.025)) continue;         // Fensterhöhlen und herausgefallene Steine
      const loose = left < 0.16 ? 1 : 0.2;                           // an der Bruchkante sitzt nichts mehr gerade
      const m = left < 0.12 + rnd(id + 7) * 0.3 ? soot[id % 2] : stones[Math.floor(rnd(id + 1) * 4)];
      const b = box(w * (1.04 - loose * rnd(id + 2) * 0.25), COURSE * 1.02, 0.15 + rnd(id + 4) * 0.04, m, Math.sin(a) * r, top + y, Math.cos(a) * r);
      b.rotation.set((rnd(id + 5) - 0.5) * 0.3 * loose, a + (rnd(id + 6) - 0.5) * 0.35 * loose, (rnd(id + 8) - 0.5) * 0.4 * loose);
    }
  }
  cyl(0.62, 0.64, 0.03, mat('#4a4238', { roughness: 1 }), 0, top + 0.01, 0, into, 12);
  /* Zwischendecken: verkohlte Balken stecken noch in der Rückwand, einer ist heruntergebrochen */
  const back = GAP + Math.PI, at = (a, r, y) => V(Math.sin(a) * r, top + y, Math.cos(a) * r);
  [[-0.75, 0.86, 0.1], [-0.3, 0.86, -0.22], [0.15, 0.84, -0.08], [0.62, 0.86, 0.2], [-0.45, 1.62, 0.12], [0.1, 1.6, -0.05], [0.5, 1.62, 0.22]]
    .forEach(([da, y, end]) => strut(at(back + da, 0.6, y), at(back + da * 0.6, end, y - 0.05), 0.032, char));
  [[-0.35, 0.89], [0.3, 0.88]].forEach(([da, y], k) => { const f = box(0.3, 0.025, 0.24, char, 0, 0, 0); f.position.copy(at(back + da, 0.36, y)); f.rotation.set(0.05, back + k * 0.2, 0.06); });
  strut(at(back + 0.9, 0.5, 0.95), at(GAP - 0.25, 0.5, 0.08), 0.036, char);
  strut(at(back - 1.0, 0.42, 0.75), at(GAP + 0.5, 0.72, 0.1), 0.03, char);
  box(0.09, 0.12, 0.09, glow, Math.sin(back) * 0.36, top + 0.97, Math.cos(back) * 0.36);   // die Lampe der Archivarin
  /* Schutthang: unter der Bresche hoch und dicht, nach außen flacher und kleiner */
  for (let k = 0; k < 64; k++) {
    const far = rnd(k + 200), a = GAP + (rnd(k + 300) - 0.5) * (1.1 + far * 0.7), r = 0.3 + far * 0.55, s = (0.17 - far * 0.09) * (0.6 + rnd(k + 400) * 0.7);
    if (Math.hypot(Math.sin(a) * r - 0.49, Math.cos(a) * r - 0.84) < 0.24) continue;   // hier steht die Archivarin (folkAt, durch den Maßstab geteilt)
    const o = box(s * 1.4, s * 0.85, s, k % 6 ? stones[k % 4] : soot[k % 2], Math.sin(a) * r, top + Math.max(0.02, (0.3 - Math.abs(r - 0.42) * 0.75) * rnd(k + 500)), Math.cos(a) * r);
    o.rotation.set(rnd(k + 600) * 3, rnd(k + 700) * 3, rnd(k + 800) * 3);
  }
  for (let k = 0; k < 16; k++) {                                     // einzelne Brocken rundum
    const a = k * 2.4, r = 0.76 + rnd(k + 900) * 0.1, s = 0.04 + rnd(k + 950) * 0.06;
    box(s * 1.3, s, s, stones[k % 4], Math.sin(a) * r, top + s * 0.4, Math.cos(a) * r).rotation.set(k, k * 2, k * 3);
  }
  /* Das Dach liegt als geborstene Haube rechts am Fuß; vorn links bleibt frei, dort erscheint der Ratssaal als Geist */
  const cap = new T.Group(); cap.position.set(0.8, top + 0.17, 0.08); cap.rotation.set(0.35, 0.2, -1.2); into.add(cap);
  add(new T.CylinderGeometry(0.05, 0.27, 0.42, 8, 1, true, 0, Math.PI * 1.45), mat('#94472b', { flatShading: true, roughness: 0.9, side: T.DoubleSide }), 0, 0, 0, cap);
  [0.4, 1.5, 2.7, 4.0].forEach((a) => strut(V(Math.sin(a) * 0.25, -0.24, Math.cos(a) * 0.25), V(0, 0.24, 0), 0.014, char, cap));
  strut(V(0, 0.15, 0), V(0, 0.36, 0), 0.014, iron, cap);
  for (let k = 0; k < 12; k++) {
    const a = 0.95 + rnd(k + 40) * 1.2, r = 0.72 + rnd(k + 60) * 0.18;
    box(0.09, 0.02, 0.07, tile, Math.sin(a) * r, top + 0.05, Math.cos(a) * r).rotation.set(rnd(k) - 0.5, k, rnd(k + 9) - 0.5);
  }
  /* verbogener Rest des Eisenrings und Moos auf der Wetterseite */
  const ring = add(new T.TorusGeometry(0.68, 0.028, 6, 14, Math.PI * 0.95), iron, 0, top + 1.45, 0);
  ring.rotation.set(Math.PI / 2, 0.06, Math.PI / 2 - back - Math.PI * 0.475);
  for (let k = 0; k < 22; k++) {
    const a = back + 0.5 + rnd(k + 70) * 1.5, y = rnd(k + 80) * rnd(k + 90) * 1.3;
    if (y < height(a)) ball(0.05 + rnd(k + 20) * 0.05, moss, Math.sin(a) * (radius(y) + 0.07), top + y, Math.cos(a) * (radius(y) + 0.07)).scale.set(1, 0.8, 0.6);
  }
}
/* Der Turm: das Einzige, was den Krieg überstanden hat; mit dem Regierungssitz wiederhergestellt */
function tower(top, whole) {
  if (!whole) {                                                      // deutlich niedriger und schmaler als der wiederhergestellte Turm
    const outer = into, g = new T.Group(); outer.add(g);
    g.position.y = top; g.scale.set(0.86, 0.68, 0.86);
    into = g; ruin(0); into = outer;
    return;
  }
  const stone = mat('#cbb893', { flatShading: true });
  cyl(0.6, 0.75, 1.5, stone, 0, top + 0.75, 0, into, 8);
  torus(0.62, 0.05, brass, 0, top + 1.5, 0, into, 8).rotation.x = Math.PI / 2;
  const windows = [[0.66, 0.55], [0.63, 1.05], [0.47, 2.05]];       // unten an Seite 7 steht der Ratssaal
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + Math.PI / 8;
    windows.forEach(([r, y], n) => { if (k !== 7 || n) box(0.1, 0.2, 0.04, glow, Math.sin(a) * r, top + y, Math.cos(a) * r).rotation.y = a; });
  }
  cyl(0.42, 0.55, 1.2, mat('#d9c9a0', { flatShading: true }), 0, top + 2.1, 0, into, 8);
  torus(0.44, 0.05, brass, 0, top + 2.7, 0, into, 8).rotation.x = Math.PI / 2;
  add(new T.ConeGeometry(0.55, 0.9, 8), mat('#b5542f', { flatShading: true }), 0, top + 3.15, 0);
  ball(0.09, brass, 0, top + 3.65, 0);
  for (let k = 0; k < 4; k++) {                                      // Turmuhr und Banner
    const g = new T.Group(); g.rotation.y = k * Math.PI / 2; into.add(g);
    cyl(0.2, 0.2, 0.05, mat('#f4ead0'), 0, top + 2.38, 0.49, g).rotation.x = Math.PI / 2;
    torus(0.21, 0.035, brass, 0, top + 2.38, 0.52, g);
    box(0.025, 0.14, 0.01, iron, 0, top + 2.44, 0.53, g);
    box(0.3, 0.03, 0.03, brass, 0, top + 1.42, 0.69, g);
    box(0.24, 0.58, 0.02, mat('#3d55a5'), 0, top + 1.11, 0.7, g);
    ball(0.055, brass, 0, top + 1.16, 0.71, g);
  }
}
/* Wo früher der Regierungssitz stand: ein kleiner Platz mit Brunnen und Bäumen */
function square(top) {
  cyl(0.19, 0.21, 0.14, mat('#aaa6b8'), 0, top + 0.07, 0, into, 10);
  cyl(0.15, 0.15, 0.02, mat('#4fe3d0', { emissive: '#157a70' }), 0, top + 0.145, 0, into, 10);
  [[-0.42, -0.2], [0.38, 0.3], [0.3, -0.42]].forEach(([x, z]) => {
    cyl(0.025, 0.035, 0.18, mat('#4a3020'), x, top + 0.09, z, into, 6);
    ball(0.13, mat('#5d8f3a', { flatShading: true }), x, top + 0.28, z);
  });
}
function cityTile(G, p) {
  const slot = A.DIRS.findIndex((d) => d[0] === p.q && d[1] === p.r);
  const pub = A.pubAt(G, slot);
  const key = `city|${G.players.length}|${slot}|${pub ? !!G.built[pub] : ''}`;
  return [key, () => build(() => {
    cyl(0.98, 0.55, 1.25, mat('#6f5a44', { flatShading: true }), 0, -0.3, 0, into, 6);
    cyl(0.95, 0.97, 0.08, mat('#8d8272', { flatShading: true }), 0, 0.33, 0, into, 6);
    torus(0.98, 0.035, brass, 0, 0.33, 0, into, 6).rotation.set(Math.PI / 2, 0, Math.PI / 6);
    const top = 0.36;
    if (slot < 0) tower(top, !!G.built.rat);
    if (slot === 3 && !pub) square(top);                 // Duell: hier stand früher der Regierungssitz
    if (pub && G.built[pub]) publicBuilding(pub, p, top);
                                             // Spielerviertel: die Bauten stehen auf den Plattformen (docks)
  })];
}

/* Angedockte Bruchstücke eines Spielers: je Bau oder freiem Bauplatz eine Plattform in den Buchten am Stadtrand.
   Im Duell je drei Buchten pro Spieler; was nicht passt, kommt in eine zweite, tiefere Reihe.
   Zu dritt hat jeder ein Drittel vor seinem Viertel: zwei Buchten, dahinter Reihen zu vier. Der Weg zum Steg bleibt frei. */
const DOCKS = [[-30, 30], [-15, 15, -45, 45], [-15, 15, -45, 45]].flatMap((list, row) => list.map((deg) => [row, deg * Math.PI / 180]));
function docks(P, k, trio, flags) {
  const items = [...Array(P.houses).fill('haus'), ...Array(P.works).fill('werk'), ...Array(P.labs).fill('labor'), ...Array(P.plots).fill('frei')];
  const q = A.DIRS[trio ? trio[k] : k ? 1 : 4], home = Math.atan2(world({ q: q[0], r: q[1] }).x, world({ q: q[0], r: q[1] }).z);
  const own = mat(['#b5862f', '#7c3aa8', '#2f6fc8'][k]), rock = mat('#6b4f3a', { flatShading: true });
  /* Wimpelkette zwischen zwei Masten vor dem Viertel: je Fähnchen ein Wimpel */
  const garland = () => {
    const at = (a, y) => V(Math.sin(a) * 1.85, y, Math.cos(a) * 1.85), wood = mat('#4a3020');
    const ends = [home - 0.5, home + 0.5];
    ends.forEach((a) => { const p = at(a, 0.8); cyl(0.028, 0.038, 1.3, wood, p.x, p.y, p.z, into, 6); });
    const rope = (t) => at(ends[0] + (ends[1] - ends[0]) * t, 1.43 - 0.16 * 4 * t * (1 - t));
    for (let n = 0; n < 8; n++) strut(rope(n / 8), rope((n + 1) / 8), 0.01, wood);
    const count = Math.min(flags, 10);
    for (let n = 0; n < count; n++) {
      const p = rope((n + 1) / (count + 1));
      const tip = add(new T.ConeGeometry(0.1, 0.28, 3), own, p.x, p.y - 0.14, p.z);
      tip.rotation.set(Math.PI, home, 0);
    }
  };
  return build(() => { garland(); items.slice(0, 9).forEach((kind, n) => {
    const row = trio ? DOCKS[n][0] : Math.floor(n / 3), a = home + (trio ? DOCKS[n][1] : [-1, 1, 3][n % 3] * Math.PI / 6), r = 2.3 + row * 0.62;
    const g = new T.Group(); g.position.set(Math.sin(a) * r, 0.12 - row * 0.28, Math.cos(a) * r); g.rotation.y = a; into.add(g);
    cyl(0.42, 0.14, 0.5, rock, 0, -0.29, 0, g, 6);
    cyl(0.45, 0.42, 0.08, mat('#8d8272', { flatShading: true }), 0, 0, 0, g, 6);
    torus(0.45, 0.028, own, 0, 0.04, 0, g, 6).rotation.set(Math.PI / 2, 0, Math.PI / 6);
    box(0.14, 0.03, 0.4, mat('#a87b4f'), 0, 0.03, -0.5, g);          // Steg zur Stadt
    if (kind === 'frei') {                                           // Fähnchen: hier ist noch Platz
      cyl(0.012, 0.012, 0.42, mat('#4a3020'), 0, 0.25, 0, g, 6);
      box(0.18, 0.11, 0.012, own, 0.09, 0.4, 0, g);
      return;
    }
    const outer = into; into = g;
    if (kind === 'haus') house(0, 0.04, 0, 0.4, 0.3, 0.36, '#f0e0c0', '#b8432f', 0);
    else if (kind === 'werk') workshop();
    else laboratory();
    into = outer;
  }); });
}
/* Werkstatt: flacher Backsteinschuppen, hoher Schlot, großes Zahnrad vorn */
function workshop() {
  const brick = mat('#a4532f', { flatShading: true }), dark = mat('#3a3230');
  box(0.5, 0.24, 0.36, brick, 0.03, 0.16, 0);
  box(0.54, 0.05, 0.4, dark, 0.03, 0.3, 0);
  cyl(0.065, 0.085, 0.62, brick, -0.17, 0.55, -0.08, into, 8);
  [0.68, 0.86].forEach((y) => cyl(0.078, 0.078, 0.05, dark, -0.17, y, -0.08, into, 8));
  [[0, 0.94, 0.07], [0.06, 1.05, 0.055]].forEach(([x, y, r]) => ball(r, mat('#cfc8d8'), -0.17 + x, y, -0.08));
  const gear = new T.Group(); gear.position.set(0.1, 0.22, 0.2); into.add(gear);
  torus(0.11, 0.032, brass, 0, 0, 0, gear, 20);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; box(0.045, 0.045, 0.04, brass, Math.cos(a) * 0.155, Math.sin(a) * 0.155, 0, gear).rotation.z = a; }
  ball(0.035, iron, 0, 0, 0.01, gear);
}
/* Labor: weißer Rundbau mit leuchtender Glaskuppel und Antenne */
function laboratory() {
  cyl(0.21, 0.24, 0.28, mat('#e9e4f5'), 0, 0.18, 0, into, 12);
  torus(0.22, 0.028, brass, 0, 0.32, 0, into, 16).rotation.x = Math.PI / 2;
  add(new T.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#4fe3d0', { emissive: '#157a70', roughness: 0.15 }), 0, 0.32, 0);
  cyl(0.012, 0.012, 0.3, iron, 0, 0.64, 0, into, 6);
  ball(0.045, glow, 0, 0.8, 0);
  [-0.11, 0, 0.11].forEach((x) => box(0.05, 0.09, 0.02, glow, x, 0.16, 0.232 - Math.abs(x) * 0.25));
}

function pier(d) {
  const from = world({ q: d[0], r: d[1] }), to = world({ q: d[0] * 2, r: d[1] * 2 });
  const g = build(() => {
    const planksMat = mat('#a87b4f'), post = mat('#6b4b31');
    for (let s = 0.82; s < 1.75; s += 0.13) box(0.34, 0.05, 0.11, planksMat, 0, 0, s);
    [-0.16, 0.16].forEach((x) => { box(0.04, 0.04, 0.96, post, x, -0.04, 1.27); [1.25, 1.75].forEach((s) => cyl(0.025, 0.025, 0.65, post, x, -0.12, s, into, 6)); });
  });
  g.position.set(from.x, HEIGHT[0], from.z);
  g.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
  return g;
}

/* ---------- Bewohner ---------- */
const LOOK = {                                                      // Mantel, Haar oder Hut, Größe
  turm: ['#5b4b9a', '#d8d4e8', 1], denkmal: ['#6b6f76', '#f2f0ea', 0.95], taverne: ['#b4552f', '#7a2f1c', 1.02],
  handel: ['#2f7d6d', '#d9a441', 1], rat: ['#31498f', '#2a2233', 1.05], viertel: ['#5d8f3a', '#8a5a2b', 0.9], kai: ['#c9862f', '#3a2a1c', 0.78],
};
function person(id, mark) {
  const [coat, hair, size] = LOOK[id] || LOOK.turm;
  return build(() => {
    const skin = mat('#e8b58c'), dark = mat('#2c2430'), cloth = mat(coat);
    [-0.04, 0.04].forEach((x) => cyl(0.028, 0.032, 0.12, dark, x, 0.06, 0, into, 8));
    cyl(0.065, 0.115, 0.22, cloth, 0, 0.22, 0, into, 10);
    [-1, 1].forEach((s) => strut(V(s * 0.065, 0.3, 0), V(s * 0.13, 0.18, 0.02), 0.022, cloth));
    ball(0.075, skin, 0, 0.4, 0);
    ball(0.08, mat(hair), 0, 0.425, -0.018);
    [-0.027, 0.027].forEach((x) => ball(0.011, dark, x, 0.405, 0.07));
    if (id === 'turm' || id === 'rat') add(new T.ConeGeometry(0.085, 0.13, 10), cloth, 0, 0.53, -0.01);
    if (id === 'handel' || id === 'kai') cyl(0.1, 0.1, 0.02, mat(hair), 0, 0.47, 0, into, 12);
    if (mark) torus(0.19, 0.018, mat(mark, { emissive: mark }), 0, 0.015, 0).rotation.x = Math.PI / 2;
    into.scale.setScalar(size * 1.15);
  });
}

/* ---------- Szene abgleichen ---------- */
const nodes = new Map();                                            // Kennung -> Gruppe (nur bei Änderung neu gebaut)
let used;
function node(id, key, make) {
  let n = nodes.get(id);
  if (!n || n.userData.key !== key) {
    if (n) { scene.remove(n); n.traverse((o) => o.isMesh && o.geometry.dispose()); }
    n = make(); n.userData.key = key; n.userData.alpha = 1;
    scene.add(n); nodes.set(id, n);
  }
  used.add(n);
  return n;
}
const SHIP = 0.28;
const high = (o) => o.h ?? HEIGHT[o.level];                        // h: Höhe während einer Animation
function place(n, p, y, alpha) {
  const c = world(p);
  n.position.set(c.x, y, c.z); fade(n, alpha);
}

let width = 0, height = 0;
/* G: Spielstand, cam: wie in view3d, alphaOf(o): Deckkraft, ghost: Feld des Geisterschiffs oder null */
function render(G, cam, w, h, alphaOf, ghost, folk, me = 0) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (w !== width || h !== height) { width = w; height = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); }
  const focal = Math.min(w, h * 1.45) * 1.18;
  camera.fov = 2 * Math.atan(h / 2 / focal) * 180 / Math.PI;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const cp = Math.cos(cam.pitch);
  camera.position.set(cam.x + cam.dist * cp * Math.sin(cam.yaw), cam.y + cam.dist * Math.sin(cam.pitch), cam.z + cam.dist * cp * Math.cos(cam.yaw));
  camera.lookAt(cam.x, cam.y, cam.z);

  used = new Set();
  A.ALL.filter(A.isCity).forEach((p) => {
    const [key, make] = cityTile(G, p);
    place(node(`c${p.q},${p.r}`, key, make), p, 0, 1);
    const pub = A.pubAt(G, A.DIRS.findIndex((d) => d[0] === p.q && d[1] === p.r));
    if (pub && !G.built[pub]) place(node('g' + pub, `ghost-${pub}-${p.q},${p.r}`, () => build(() => publicBuilding(pub, p, 0.36))), p, 0, 0.42);
  });
  G.players.forEach((s, k) => { node('d' + k, `docks|${G.players.length}|${[s.houses, s.works, s.labs, s.plots, G.flags[k]].join()}`, () => docks(s, k, G.players.length > 2 && A.tableOf(G).homes, G.flags[k])).position.y = -(s.rise || 0); });
  A.DIRS.forEach((d, k) => { const n = node('p' + k, 'pier', () => pier(d)); fade(n, 1); });
  G.islands.forEach((i) => place(node('i' + i.id, `${i.type}|${i.barren}|${i.level}`, () => island(i)), i, high(i), alphaOf(i)));
  G.players.forEach((s, k) => {
    const n = node('s' + k, 'ship', () => ship(k));
    n.scale.setScalar(SHIP); n.rotation.y = k * 2 * Math.PI / G.players.length;
    place(n, s, high(s) - 0.25, alphaOf(s));
    if (s.towed.length) { const at = s.towAt || s; place(node('t' + k, `tow|${s.towed.length}`, () => tow(s.towed.length)), at, high(at) - 0.25, alphaOf(s)); }
  });
  if (ghost) {
    const n = node('ghost', 'ship' + me, () => ship(me));
    n.scale.setScalar(SHIP);
    place(n, ghost, HEIGHT[ghost.level] - 0.25, 0.45);
  }
  (folk || []).forEach((f) => {
    const n = node('f' + f.id, `folk|${f.mark || ''}`, () => person(f.id, f.mark));
    n.position.set(f.x, f.y, f.z); n.rotation.y = f.turn;
  });
  nodes.forEach((n) => { n.visible = used.has(n); });
  renderer.render(scene, camera);
}
return { render };
}

window.AetherModels = { create };
})();
