// ---------- 3D diorama of the current territory ----------
// Every territory is a small low-poly scene made of "units" (racks, houses, map tiles,
// chunks of planet) that flip into server hardware as the territory fills up.
//
// Territories are NESTED: the laptop scene really sits on the bedroom desk, the bedroom
// is inside Mom's house, the house is on the block, and so on. Expanding is therefore a
// single continuous camera pull-back, never a scene switch. From the USA upward
// everything lives on one globe and only the camera moves.

import * as THREE from "../vendor/three.module.min.js";

const canvas = document.getElementById("scene");
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (e) {
  canvas.parentNode.classList.add("no3d");
}

if (renderer) {
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1.6, 0.05, 3000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8b09a, 1.7));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun, sun.target);

  // ---------- shared bits ----------
  let seed = 1;
  const rnd = () => { // deterministic, so a territory looks the same every time it is built
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const CONE = new THREE.ConeGeometry(0.7071, 1, 4);
  CONE.rotateY(Math.PI / 4); // square 1x1 footprint
  const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  const SPHERE = new THREE.SphereGeometry(1, 48, 28);
  const LED = new THREE.MeshBasicMaterial({ color: 0xffb347 }); // every server light in the scene
  const mats = {};
  const mat = (c) => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c }));
  const GRASS = "#a3c47c", WATER = "#5aa7e8", ROAD = "#8f8b82", WALL = "#efe6d3", WOOD = "#c79d6e";
  const HOUSES = ["#f2d9a8", "#ecbfa8", "#bcd6e8", "#dbe5b8", "#f1e8d6", "#e3c9e0"];
  const ROOFS = ["#b5533c", "#7d5b49", "#59636e", "#a2473a"];
  const TOWN = ["#d4cdbd", "#bdb7aa", "#dcc5ab", "#aab6c2", "#c9b8a0", "#e2dccd"];
  const FIELDS = ["#a8c66c", "#c9d47a", "#e3d27a", "#8fb86a", "#d8c06a", "#7fae5e"];

  function mesh(g, geo, material, w, h, d, x, y, z, shadow = true) {
    const m = new THREE.Mesh(geo, material);
    m.scale.set(w, h, d);
    m.position.set(x, y + h / 2, z); // y is the base, not the centre
    m.castShadow = m.receiveShadow = shadow;
    g.add(m);
    return m;
  }
  const box = (g, w, h, d, c, x, y, z) => mesh(g, BOX, mat(c), w, h, d, x, y, z);
  const cone = (g, w, h, d, c, x, y, z) => mesh(g, CONE, mat(c), w, h, d, x, y, z);
  const cyl = (g, w, h, c, x, y, z) => mesh(g, CYL, mat(c), w, h, w, x, y, z);
  const lit = (g, w, h, d, c, x, y, z) => mesh(g, BOX, new THREE.MeshBasicMaterial({ color: c }), w, h, d, x, y, z, false);
  const ball = (g, radius, material) => {
    const m = new THREE.Mesh(SPHERE, material);
    m.scale.setScalar(radius);
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  function tree(g, x, z, s = 1) {
    box(g, 0.3 * s, 1 * s, 0.3 * s, "#7a5a3c", x, 0, z);
    cone(g, 1.7 * s, 2.4 * s, 1.7 * s, "#5f9a55", x, 0.9 * s, z);
  }
  function house(g, x, z, o = {}) {
    const w = 8, h = 5, d = 7;
    const parts = [
      box(g, w, h, d, o.c || WALL, x, 0, z),
      cone(g, w * 1.1, h * 0.55, d * 1.1, o.rc || ROOFS[0], x, h, z),
      box(g, w * 0.16, h * 0.42, 0.1, "#7a5a3c", x, 0, z + d / 2 + 0.03),
    ];
    for (const sx of [-1, 1]) parts.push(lit(g, w * 0.16, h * 0.2, 0.08, "#cfeaff", x + sx * w * 0.3, h * 0.5, z + d / 2 + 0.03));
    return parts;
  }
  // A shell is something that encloses the previous territory (the house around the bedroom).
  // It fades in during the zoom-out so you watch it close around the place you just left.
  function asShell(parts) {
    for (const m of parts) m.material = m.material.clone();
    return parts;
  }
  function setShell(S, op) {
    if (!S.shell) return;
    for (const m of S.shell) {
      m.material.transparent = op < 1;
      m.material.opacity = op;
      m.visible = op > 0.01;
      m.castShadow = op >= 1;
    }
  }

  // ---------- a field of convertible units ----------
  const _m = new THREE.Matrix4(), _t = new THREE.Matrix4(), _s = new THREE.Matrix4(), _c = new THREE.Color();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  // A box of the given size sitting yOff above the unit's base, in the unit's own frame
  // (u.b is an optional rotation so units can stand on a sphere).
  function umat(u, sx, sy, sz, yOff, out) {
    out.makeTranslation(u.p[0], u.p[1], u.p[2]);
    if (u.b) out.multiply(u.b);
    return out.multiply(_t.makeTranslation(0, yOff + sy / 2, 0)).multiply(_s.makeScale(sx, sy, sz));
  }
  function inst(g, geo, material, n, shadow = true) {
    const m = new THREE.InstancedMesh(geo, material, n);
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = shadow;
    g.add(m);
    return m;
  }
  // units: [{ p:[x,y,z], s:[w,h,d], c:color, roof?, rc?, dh? (height once converted), b? }]
  // convert:false means units simply appear (racks); otherwise the original thing is replaced.
  function field(g, units, o = {}) {
    const n = units.length, convert = o.convert !== false;
    let A = null, R = null, last = 0;
    const orig = [], origR = [];
    if (convert) {
      A = inst(g, BOX, new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
      units.forEach((u, i) => {
        orig.push(umat(u, u.s[0], u.s[1], u.s[2], 0, new THREE.Matrix4()));
        A.setMatrixAt(i, orig[i]);
        A.setColorAt(i, _c.set(u.c));
      });
      if (units.some((u) => u.roof)) {
        R = inst(g, CONE, new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
        units.forEach((u, i) => {
          origR.push(u.roof ? umat(u, u.s[0] * 1.12, u.s[1] * 0.6, u.s[2] * 1.12, u.s[1], new THREE.Matrix4()) : ZERO);
          R.setMatrixAt(i, origR[i]);
          R.setColorAt(i, _c.set(u.rc || ROOFS[0]));
        });
      }
    }
    const B = inst(g, BOX, new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
    const L = inst(g, BOX, LED, n, false);
    units.forEach((u, i) => {
      const h = u.dh || u.s[1], k = 0.1 + rnd() * 0.06;
      B.setMatrixAt(i, umat(u, u.s[0], h, u.s[2], 0, _m));
      B.setColorAt(i, _c.setRGB(k, k * 0.97, k * 0.88, THREE.SRGBColorSpace));
      const t = Math.max(0.02, Math.min(u.s[0], u.s[2]) * 0.14);
      L.setMatrixAt(i, umat(u, u.s[0] * 0.72, t, Math.max(t, u.s[2] * 0.22), h, _m));
    });
    B.count = L.count = 0;
    const f = {
      n,
      set(k) {
        k = Math.max(0, Math.min(n, Math.round(k)));
        if (k === last) return;
        if (A) {
          for (let i = Math.min(k, last); i < Math.max(k, last); i++) {
            A.setMatrixAt(i, i < k ? ZERO : orig[i]);
            if (R) R.setMatrixAt(i, i < k ? ZERO : origR[i]);
          }
          A.instanceMatrix.needsUpdate = true;
          if (R) R.instanceMatrix.needsUpdate = true;
        }
        B.count = L.count = last = k;
      },
      full() { f.set(n); return f; },
    };
    return f;
  }
  const near = (units, x, y, z) => units.sort((a, b) =>
    Math.hypot(a.p[0] - x, a.p[1] - y, a.p[2] - z) - Math.hypot(b.p[0] - x, b.p[1] - y, b.p[2] - z));
  // racks on a grid, skipping anything that returns true from `blocked`
  function rackGrid(x0, x1, z0, z1, step, size, blocked) {
    const out = [];
    for (let x = x0; x <= x1 + 1e-6; x += step) for (let z = z0; z <= z1 + 1e-6; z += step) {
      if (!blocked || !blocked(x, z)) out.push({ p: [x, 0, z], s: size });
    }
    return out;
  }
  const inRect = (x, z, cx, cz, w, d) => Math.abs(x - cx) < w / 2 && Math.abs(z - cz) < d / 2;

  // ---------- map data ----------
  // Rows of [firstCol, lastCol] land ranges.
  const OHIO = [[[1, 3], [7, 9]], [[1, 9]], [[1, 9]], [[1, 9]], [[1, 9]], [[1, 8]], [[1, 7]], [[2, 6]], [[3, 4]]];
  // contiguous USA: 26 x 12 cells, 2.25 degrees of longitude by 2 of latitude, from 125W 49N
  const USA = [
    [[0, 15], [24, 25]], [[0, 16], [23, 25]], [[0, 16], [18, 18], [20, 24]], [[0, 24]], [[0, 22]], [[1, 21]],
    [[1, 21]], [[2, 20]], [[4, 19]], [[9, 13], [15, 19]], [[11, 12], [19, 20]], [[12, 12], [20, 20]],
  ];
  // 48 x 22 equirectangular world, 7.5 degrees per cell, from 82.5N down
  const WORLD = [
    [[11, 14], [16, 21], [26, 26], [36, 37]], [[2, 15], [17, 20], [26, 27], [32, 47]],
    [[2, 15], [17, 18], [21, 21], [24, 47]], [[3, 3], [6, 11], [14, 15], [23, 23], [25, 42], [45, 45]],
    [[7, 16], [23, 42]], [[7, 14], [22, 23], [25, 26], [28, 42]], [[8, 13], [22, 25], [28, 39], [42, 42]],
    [[9, 10], [13, 13], [22, 39]], [[10, 12], [14, 14], [21, 31], [33, 38], [40, 40]],
    [[12, 12], [14, 15], [22, 30], [34, 34], [37, 38], [40, 40]], [[13, 17], [23, 23], [25, 29], [37, 39]],
    [[13, 19], [25, 29], [37, 42]], [[13, 18], [25, 29], [43, 43]], [[14, 18], [25, 30], [40, 43]],
    [[14, 17], [26, 28], [39, 44]], [[14, 16], [26, 27], [39, 43]], [[14, 15], [43, 43], [46, 47]],
    [[14, 14]], [], [[15, 15]], [[0, 47]], [[0, 47]],
  ];
  const cellsOf = (rows) => {
    const out = [];
    rows.forEach((r, j) => r.forEach(([a, b]) => { for (let i = a; i <= b; i++) out.push([i, j]); }));
    return out;
  };
  const isLand = (i, j) => WORLD[j].some(([a, b]) => i >= a && i <= b);
  const landColor = (lat) => {
    const a = Math.abs(lat);
    if (a > 66) return pick(["#e8ecea", "#dfe6e2"]);
    if (a > 50) return pick(["#8fae7c", "#84a673"]);
    if (a > 34) return pick(["#a3c47c", "#b4cc80"]);
    if (a > 14) return pick(["#d6c78a", "#c4c680", "#b9c77c"]);
    return pick(["#6fae62", "#7cb86a"]);
  };
  // flat tile map: cells -> units centred on the origin
  function tiles(cells, cols, rows, pitch, colorFn) {
    return cells.map(([i, j]) => ({
      p: [(i - (cols - 1) / 2) * pitch, 0, (j - (rows - 1) / 2) * pitch],
      s: [pitch * 0.93, pitch * (0.09 + rnd() * 0.05), pitch * 0.93],
      c: colorFn(i, j),
    }));
  }

  // ---------- the globe (USA and everything bigger) ----------
  const R = 10, RAD = Math.PI / 180;
  const dirOf = (lat, lon) => new THREE.Vector3(Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD));
  // local frame on the sphere: x = east, y = out, z = south
  function frame(up) {
    const east = new THREE.Vector3(0, 1, 0).cross(up).normalize();
    return new THREE.Matrix4().makeBasis(east, up, new THREE.Vector3().crossVectors(east, up));
  }
  // a unit covering dLat x dLon degrees, standing on a sphere of the given radius
  function gUnit(lat, lon, dLat, dLon, radius, thick, cover) {
    const up = dirOf(lat, lon);
    return {
      p: [up.x * radius, up.y * radius, up.z * radius], b: frame(up), up, lat,
      s: [radius * dLon * RAD * Math.cos(lat * RAD) * cover, thick, radius * dLat * RAD * cover],
    };
  }
  const worldUnit = (i, j, radius = R - 0.05, thick = 0.4, cover = 0.94) =>
    gUnit(78.75 - j * 7.5, -176.25 + i * 7.5, 7.5, 7.5, radius, thick, cover);
  const inUsaHole = (i, j) => (j === 5 && i >= 7 && i <= 14) || (j === 6 && i >= 8 && i <= 13) || (j === 7 && i === 13);
  const inNA = (i, j) => i <= 20 && j <= 9 && (j < 8 || i <= 14) && (j < 9 || i <= 12);
  const OHIO_DIR = dirOf(40, -82.75), USA_DIR = dirOf(38, -97), NA_DIR = dirOf(48, -100);
  const byDir = (units, dir) => units.sort((a, b) => b.up.dot(dir) - a.up.dot(dir));
  const colorLand = (units) => { units.forEach((u) => { u.c = landColor(u.lat); }); return units; };
  function usaUnits(withOhio) {
    return cellsOf(USA).filter(([i, j]) => withOhio || !(j === 4 && (i === 18 || i === 19))).map(([i, j]) => {
      const u = gUnit(48 - j * 2, -123.875 + i * 2.25, 2, 2.25, R - 0.05, 0.45, 0.9);
      u.c = i < 8 ? pick(["#d9c58a", "#cdb67c", "#b9c77c"]) : i < 15 ? pick(["#c9d47a", "#d8cf7e", "#b4cc80"]) : pick(["#8fb86a", "#a3c47c", "#7fae5e"]);
      return u;
    });
  }
  // coarse land, split into North America (minus the finely drawn USA) and everywhere else
  function worldLand() {
    const na = [], rest = [], sea = [];
    for (let j = 0; j < 22; j++) for (let i = 0; i < 48; i++) {
      if (!isLand(i, j)) sea.push(worldUnit(i, j));
      else if (!inUsaHole(i, j)) (inNA(i, j) ? na : rest).push(worldUnit(i, j));
    }
    return { na: colorLand(na), rest: colorLand(rest), sea };
  }
  const NA_AZ = -100 * RAD;

  // ---------- the thirteen territories ----------
  // Each builder draws into g (and puts surroundings that should vanish once this scene is
  // nested inside a bigger one into ctx), and returns:
  //   f      the field of units that fill up
  //   r      radius to frame;  el: camera elevation;  T: camera target (default origin)
  //   swing  [centre, amplitude] for a gentle sway, or null for a slow full orbit
  //   slot   where the previous territory physically sits: { p, k (scale), b (rotation) }
  const BUILD = [
    function laptop(g) {
      box(g, 15, 0.5, 9, WOOD, 0, -0.5, 0); // this slab becomes the bedroom desk
      box(g, 3.4, 0.16, 2.3, "#b9bbbf", 0, 0, 0.4);
      const scr = box(g, 3.4, 2.2, 0.12, "#8f9196", 0, 0.1, -0.85);
      scr.rotation.x = -0.22;
      const glow = lit(g, 3.0, 1.8, 0.02, "#a8ecff", 0, 0.3, -0.76);
      glow.rotation.x = -0.22;
      cyl(g, 1, 1.1, "#e2401c", -5.2, 0, 1.6);
      box(g, 2.4, 0.3, 3.2, "#f4f1e6", 5.3, 0, -1.6); // a book you will never open again
      const units = [[2.9, -0.6], [2.9, 0.9], [-2.9, -0.4], [-2.9, 1.1], [4.7, 1.6]]
        .map(([x, z]) => ({ p: [x, 0, z], s: [1.7, 0.45, 0.9] }));
      return { f: field(g, units, { convert: false }), r: 9, el: 0.5, swing: [0.25, 0.5] };
    },
    function bedroom(g) {
      box(g, 15, 0.4, 15, "#d9c8a6", 0, -0.4, 0);
      box(g, 15, 7, 0.4, WALL, 0, 0, -7.5);
      box(g, 0.4, 7, 15, "#e8dfcb", -7.5, 0, 0);
      lit(g, 3.6, 2.6, 0.1, "#cfeaff", -1.5, 3, -7.25);
      box(g, 4.2, 1.1, 6.6, "#6f8fb8", -5.1, 0, -3.8);
      box(g, 3.2, 0.5, 1.5, "#f6f3ea", -5.1, 1.1, -6.1);
      for (const sx of [-1, 1]) box(g, 0.25, 1.8, 2.4, WOOD, 4.6 + sx * 2, 0, -5.9); // desk legs; the top is the laptop scene
      box(g, 4, 0.06, 5, "#c9644a", 0.5, 0, 2); // rug
      const blocked = (x, z) => inRect(x, z, -5.1, -3.8, 5.4, 7.8) || inRect(x, z, 4.6, -5.9, 5.8, 3.8);
      const units = near(rackGrid(-6.4, 6.6, -6.2, 6.6, 1.45, [0.95, 2.3, 0.95], blocked), 4.6, 0, -6.1).slice(0, 40);
      return { f: field(g, units, { convert: false }), r: 11, el: 0.62, swing: [0.78, 0.42], slot: { p: [4.6, 1.95, -5.9], k: 0.3 } };
    },
    function momsHouse(g) {
      box(g, 26, 0.5, 26, GRASS, 0, -0.5, 0);
      const shell = asShell(house(g, 0, -2.5, { c: "#f1e8d6" }).concat(
        lit(g, 1.5, 1.2, 0.1, "#ffb347", 2.4, 3.2, 1.06))); // your bedroom window
      box(g, 3, 0.06, 9, "#c9c4b6", 0, 0, 6);
      const trees = [[-10.5, -10.5], [10.5, -10], [-10.5, 4], [10.8, 9.5]];
      for (const [x, z] of trees) tree(g, x, z, 1.5);
      const blocked = (x, z) => inRect(x, z, 0, -2.5, 10.5, 9.5) || inRect(x, z, 0, 6, 4.4, 10) ||
        trees.some(([a, b]) => Math.hypot(x - a, z - b) < 1.6);
      const units = near(rackGrid(-11.6, 11.6, -11.6, 11.6, 1.66, [0.85, 1.9, 0.85], blocked), 0, 0, -2.5);
      // the bedroom is upstairs, behind the lit window
      return { f: field(g, units, { convert: false }), r: 18, el: 0.6, swing: null, shell, slot: { p: [2.3, 3.05, -1.3], k: 0.2 } };
    },
    function garys(g, ctx) {
      box(g, 50, 0.5, 26, GRASS, 0, -0.5, 0);
      box(ctx, 50, 0.06, 4, ROAD, 0, 0, 11);
      box(g, 0.2, 1.2, 21, "#e9e2d0", 0, 0, -2.5); // the fence Gary thought would help
      house(g, 12.5, -3.5, { c: "#bcd6e8", rc: "#59636e" });
      box(g, 7.6, 0.25, 5, "#eee8da", 16, 0, 5.2);
      mesh(g, BOX, mat(WATER), 6.6, 0.12, 4, 16, 0.2, 5.2, false);
      tree(g, 22.5, -10.5, 1.5); tree(g, 3, -10.8, 1.3);
      const blocked = (x, z) => inRect(x, z, 12.5, -3.5, 10.5, 9.5) || inRect(x, z, 16, 5.2, 9, 6.4) ||
        Math.hypot(x - 22.5, z + 10.5) < 1.6 || Math.hypot(x - 3, z + 10.8) < 1.6;
      const units = near(rackGrid(1.6, 23.6, -11.6, 7.6, 1.66, [0.85, 1.9, 0.85], blocked), 0, 0, -2.5);
      return { f: field(g, units, { convert: false }), r: 27, el: 0.6, swing: null, slot: { p: [-12.5, 0.02, 0], k: 0.96 } };
    },
    function neighborhood(g) {
      box(g, 66, 0.5, 66, GRASS, 0, -0.5, 0);
      for (const z of [-16, 0, 16]) box(g, 66, 0.06, 3.4, ROAD, 0, 0, z);
      box(g, 3.4, 0.06, 66, ROAD, 0, 0.01, 0);
      const units = [];
      for (const z of [-24.5, -8, 8, 24.5]) for (let i = 0; i < 8; i++) {
        if (z === -24.5 && i < 3) continue; // Mom's and Gary's lots: the previous territory sits here
        const x = -28.5 + i * 7 + (i > 3 ? 8 : 0) - 4;
        units.push({ p: [x, 0, z], s: [3.6, 2.6, 3.2], c: pick(HOUSES), roof: true, rc: pick(ROOFS), dh: 3.4 });
        if (rnd() < 0.7) tree(g, x + 3.2, z + (rnd() - 0.5) * 3, 0.9 + rnd() * 0.5);
      }
      near(units, -24, 0, -24.5);
      return { f: field(g, units), r: 46, el: 0.62, swing: null, slot: { p: [-24, 0.02, -24.5], k: 0.36 } };
    },
    function town(g) {
      box(g, 96, 0.5, 96, "#9d998f", 0, -0.5, 0);
      const units = [];
      for (let bx = 0; bx < 8; bx++) for (let bz = 0; bz < 8; bz++) {
        const x = -38.5 + bx * 11, z = -38.5 + bz * 11;
        if (bx < 3 && bz < 3) continue; // the residential corner: the neighbourhood sits here
        box(g, 9.4, 0.12, 9.4, "#cbc5b6", x, 0, z);
        if ((bx === 3 && bz === 4) || (bx === 6 && bz === 1)) { // parks
          box(g, 9, 0.1, 9, GRASS, x, 0.1, z);
          for (let k = 0; k < 4; k++) tree(g, x + (rnd() - 0.5) * 6, z + (rnd() - 0.5) * 6, 1.4);
          continue;
        }
        if (bx === 7 && bz === 3) { // the water tower. the AI has plans for it.
          for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.3, 7, 0.3, "#8c8f93", x + dx * 1.3, 0, z + dz * 1.3);
          cyl(g, 4.2, 2.6, "#d7dde2", x, 7, z);
          continue;
        }
        const central = Math.hypot(bx - 3.5, bz - 3.5) < 2.2;
        for (const sx of [-1, 1]) {
          const h = central ? 6 + rnd() * 9 : 2.2 + rnd() * 3.5;
          units.push({ p: [x + sx * 2.35, 0.12, z], s: [3.9, h, 7.4 + rnd()], c: pick(TOWN), dh: h + 0.6 });
        }
      }
      near(units, -27.5, 0, -27.5);
      return { f: field(g, units), r: 66, el: 0.62, swing: null, slot: { p: [-27.5, 0.02, -27.5], k: 31.4 / 66 } };
    },
    function county(g) {
      const N = 13, P = 9;
      box(g, N * P + 4, 0.6, N * P + 4, "#8a9a6a", 0, -0.6, 0);
      const units = [];
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = (i - 6) * P, z = (j - 6) * P;
        if (i <= 2 && j >= 8 && j <= 10) continue; // the town covers this 3x3 patch
        if (Math.abs(i - (4.2 + j * 0.42 + Math.sin(j * 0.9))) < 0.62) { // the river
          mesh(g, BOX, mat(WATER), P * 0.96, 0.25, P * 0.96, x, 0, z, false);
          continue;
        }
        const forest = rnd() < 0.14;
        units.push({ p: [x, 0, z], s: [P * 0.94, forest ? 1.1 : 0.4 + rnd() * 0.3, P * 0.94],
          c: forest ? "#5f9a55" : pick(FIELDS), dh: 1.3 });
      }
      box(g, P * 2.94, 0.5, P * 2.94, "#9d998f", -5 * P, 0, 3 * P);
      near(units, -5 * P, 0, 3 * P);
      return { f: field(g, units), r: 82, el: 0.66, swing: null, slot: { p: [-5 * P, 0.5, 3 * P], k: P * 2.94 / 96 } };
    },
    function ohio(g, ctx) {
      const P = 8;
      box(ctx, 104, 0.6, 96, "#ddd7c6", 0, -0.6, 4);             // the neighbouring states, for now
      mesh(ctx, BOX, mat(WATER), 56, 0.3, 26, 8, 0, -41, false);  // Lake Erie
      const sx = (7.5 - 4.5) * P, sz = (2.5 - 4) * P;
      box(g, P * 1.93, 1.1, P * 1.93, "#8a9a6a", sx, 0, sz);      // the county: a 2x2 patch
      const units = tiles(cellsOf(OHIO).filter(([i, j]) => !((i === 7 || i === 8) && (j === 2 || j === 3))), 10, 9, P, () => pick(FIELDS));
      near(units, sx, 0, sz);
      return { f: field(g, units), r: 58, el: 0.85, swing: [0, 0.4], slot: { p: [sx, 1.1, sz], k: P * 1.93 / 121 } };
    },
    function usa(g) {
      ball(g, R - 0.05, mat(WATER));
      const w = worldLand();
      field(g, w.na.concat(w.rest));                      // the rest of the world, minding its own business
      const units = byDir(usaUnits(false), OHIO_DIR);
      const top = OHIO_DIR.clone().multiplyScalar(R + 0.4); // Ohio sits on the globe as a tiny plate
      return { f: field(g, units), r: 4.6, el: 0.42, swing: [-97 * RAD, 0.14], T: USA_DIR.clone().multiplyScalar(R),
        globe: true, slot: { p: [top.x, top.y, top.z], k: 0.0092, b: frame(OHIO_DIR) } };
    },
    function northAmerica(g) {
      ball(g, R - 0.05, mat(WATER));
      const w = worldLand();
      field(g, usaUnits(true), {}).full();
      field(g, w.rest);
      return { f: field(g, byDir(w.na, USA_DIR)), r: 8.5, el: 0.5, swing: [NA_AZ, 0.2], T: NA_DIR.clone().multiplyScalar(R * 0.72), globe: true };
    },
    function continents(g) {
      ball(g, R - 0.05, mat(WATER));
      const w = worldLand();
      field(g, usaUnits(true).concat(w.na)).full();
      return { f: field(g, byDir(w.rest, NA_DIR)), r: 15, el: 0.35, swing: null, globe: true };
    },
    function oceans(g) {
      ball(g, R - 0.1, mat("#17406e"));
      const w = worldLand();
      field(g, usaUnits(true).concat(w.na, w.rest)).full();
      byDir(w.sea, dirOf(10, -140)).forEach((u) => { u.c = pick([WATER, "#4f9be0", "#66b1ee"]); u.s[1] = 0.22; u.dh = 0.4; });
      return { f: field(g, w.sea), r: 15, el: 0.3, swing: null, globe: true };
    },
    function planet(g) {
      ball(g, R - 0.6, new THREE.MeshBasicMaterial({ color: 0xff7a1a })); // the core, glowing through the gaps
      const crust = [], towers = [];
      for (let j = 0; j < 22; j++) for (let i = 0; i < 48; i++) {
        crust.push(worldUnit(i, j, R - 0.45, 0.45, 0.86));
        const t = worldUnit(i, j, R, 1, 0.5);
        t.s[1] = 0.6 + rnd() * 1.8; t.k = rnd();
        towers.push(t);
      }
      field(g, crust, { convert: false }).full();
      towers.sort((a, b) => a.k - b.k);
      return { f: field(g, towers, { convert: false }), r: 17, el: 0.3, swing: null, globe: true };
    },
  ];

  function make(stage) {
    seed = 1000 + stage * 77;
    const g = new THREE.Group(), ctx = new THREE.Group();
    g.add(ctx);
    const S = BUILD[stage](g, ctx);
    S.g = g; S.ctx = ctx; S.stage = stage; S.child = null;
    S.T = S.T || new THREE.Vector3();
    return S;
  }
  // put the previous territory inside the new one; returns the old->new transform
  function nest(S, prev) {
    const mx = new THREE.Matrix4();
    if (!S.slot || !prev) return mx; // same globe: nothing to embed, coordinates are shared
    const o = prev.g;
    o.position.set(S.slot.p[0], S.slot.p[1], S.slot.p[2]);
    if (S.slot.b) o.quaternion.setFromRotationMatrix(S.slot.b);
    o.scale.setScalar(S.slot.k);
    prev.ctx.visible = false;
    prev.f.full();
    S.g.add(o);
    S.child = prev;
    if (prev.child && prev.child.child) { // three levels down is sub-pixel: drop it
      prev.child.g.remove(prev.child.child.g);
      prev.child.child = null;
    }
    o.updateMatrix();
    return mx.copy(o.matrix);
  }

  // ---------- surge: golden shockwaves rolling out across the territory ----------
  const RING = new THREE.RingGeometry(0.94, 1, 72);
  RING.rotateX(-Math.PI / 2);
  const rings = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    m.visible = false; m.frustumCulled = false;
    scene.add(m);
    rings.push({ m, t: 1 });
  }
  const fireRing = () => { const r = rings.find((x) => x.t >= 1); if (r) r.t = 0; };
  let surging = false, surgeK = 0, ringClock = 0;
  const skyBase = new THREE.Color(), skyHot = new THREE.Color("#ffe9a6"), skyNow = new THREE.Color(), axis = new THREE.Vector3();

  // ---------- staging, camera, moods ----------
  let cur = null, angle = 0.6, phase = 0, kick = 0, mood = "", wantFill = 0, shownFill = 0, tr = null;
  let posed = false; // has the current territory been drawn at least once? (otherwise there is no view to zoom out from)
  // last camera pose (before the little vertical lift), in the current scene's coordinates
  const cam = { T: new THREE.Vector3(), dir: new THREE.Vector3(0, 0.5, 1).normalize(), d: 30, up: new THREE.Vector3(0, 1, 0) };
  const Y = new THREE.Vector3(0, 1, 0);

  function lightFor(S) {
    const r = S.r;
    Object.assign(sun.shadow.camera, { left: -r * 1.3, right: r * 1.3, top: r * 1.3, bottom: -r * 1.3, near: 0.1, far: r * 6 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = r * 0.004;
    if (!S.globe) { sun.position.set(r * 1.1, r * 1.25, r * 0.6); sun.target.position.set(0, 0, 0); }
  }

  function show(stage, zoom) {
    const prev = cur;
    if (prev) setShell(prev, 1);
    const S = make(stage);
    if (zoom && prev && posed) {
      scene.remove(prev.g);
      const mx = nest(S, prev);
      // carry the camera over exactly, expressed in the new territory's coordinates
      tr = {
        t: 0, T: cam.T.clone().applyMatrix4(mx), dir: cam.dir.clone().transformDirection(mx),
        d: cam.d * (S.slot ? S.slot.k : 1), up: cam.up.clone().transformDirection(mx),
      };
      if (!S.swing) angle = Math.atan2(tr.dir.x, tr.dir.z);
    } else {
      if (prev) scene.remove(prev.g);
      // fresh load: rebuild the two territories below this one so the nesting is there
      let below = null;
      for (let s = Math.max(0, stage - 2); s < stage; s++) {
        const P = make(s);
        P.f.full();
        nest(P, below);
        below = P;
      }
      nest(S, below);
      if (S.globe && !S.swing) angle = NA_AZ;
      tr = null;
    }
    shownFill = 0;
    scene.add(S.g);
    cur = S;
    posed = false;
    lightFor(S);
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const q = new URLSearchParams(location.search);
  const still = q.has("still");                                // frozen orbit, for screenshots
  const freezeAt = q.has("zt") ? parseFloat(q.get("zt")) : -1; // hold the zoom-out at this fraction
  const ZOOM_SECONDS = 4.5;
  const T1 = new THREE.Vector3(), D1 = new THREE.Vector3(), lifted = new THREE.Vector3();
  let prevT = performance.now(), clock = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (!cur) return;
    const dt = Math.min(0.1, (now - prevT) / 1000);
    prevT = now;
    clock += dt;
    resize();

    // racks arrive quickly but not instantly, so a big purchase visibly sweeps across the territory
    shownFill += (wantFill - shownFill) * Math.min(1, dt * 5);
    cur.f.set(wantFill > 0 ? Math.max(1, shownFill * cur.f.n) : 0);

    // server lights: amber when happy, flickering red when cooking, dead when unpowered
    surgeK += ((surging ? 1 : 0) - surgeK) * Math.min(1, dt * 6);
    if (surging) LED.color.setRGB(1, 0.86 + 0.14 * Math.sin(clock * 14), 0.35 + 0.6 * Math.abs(Math.sin(clock * 11)));
    else if (mood === "hot") LED.color.setRGB(1, 0.08 + 0.12 * Math.random(), 0.02).multiplyScalar(0.55 + 0.45 * Math.abs(Math.sin(clock * 9)));
    else if (mood === "dim") LED.color.set(0x55514a);
    else LED.color.set(0xffb347).multiplyScalar(0.92 + 0.08 * Math.sin(clock * 3) + kick * 0.6);
    kick = Math.max(0, kick - dt * 4);

    // where this territory wants the camera
    if (!still) { angle += dt * 0.1 * (1 + 5 * surgeK); phase += dt * 0.35; }
    const a = cur.swing ? cur.swing[0] + Math.sin(phase) * cur.swing[1] : angle;
    const d1 = cur.r * 2.75 * Math.max(1, 1.45 / camera.aspect);
    T1.copy(cur.T);
    D1.set(Math.sin(a) * Math.cos(cur.el), Math.sin(cur.el), Math.cos(a) * Math.cos(cur.el));

    if (tr) { // pulling back out of the previous territory
      tr.t = freezeAt >= 0 ? freezeAt : Math.min(1, tr.t + dt / ZOOM_SECONDS);
      const e = ease(tr.t);
      cam.d = tr.d * Math.pow(d1 / tr.d, e); // exponential: a steady, continuous zoom
      // drift toward the new centre in proportion to how far we have actually pulled back,
      // so the old territory stays in frame instead of sliding away early
      const w = Math.abs(d1 - tr.d) > 1e-6 ? (cam.d - tr.d) / (d1 - tr.d) : e;
      cam.T.lerpVectors(tr.T, T1, w);
      cam.dir.lerpVectors(tr.dir, D1, e).normalize();
      cam.up.lerpVectors(tr.up, Y, e).normalize();
      setShell(cur, Math.min(1, Math.max(0, (e - 0.25) / 0.4)));
      if (tr.t >= 1 && freezeAt < 0) { tr = null; setShell(cur, 1); }
    } else {
      cam.T.copy(T1); cam.dir.copy(D1); cam.up.copy(Y); cam.d = d1;
    }
    const d = cam.d * (1 - kick * 0.012 - surgeK * 0.06);
    lifted.copy(cam.T).addScaledVector(cam.up, -d * 0.045); // keep the scene clear of the speech bubble
    camera.position.copy(lifted).addScaledVector(cam.dir, d);
    camera.up.copy(cam.up);
    camera.lookAt(lifted);
    posed = true;
    camera.near = Math.max(0.02, d * 0.01);
    camera.far = d * 30 + 400;
    camera.updateProjectionMatrix();
    if (cur.globe) { // on the globe the sun rides along with the camera so the bit you own is always lit
      sun.target.position.copy(cam.T);
      sun.position.copy(cam.T).addScaledVector(cam.dir, cur.r * 2).addScaledVector(cam.up, cur.r * 1.2);
      sun.position.x += cur.r * 0.9;
    }
    // surge visuals: warm sky and shockwave rings spreading from the middle of the territory
    renderer.setClearColor(skyNow.copy(skyBase).lerp(skyHot, surgeK * (0.75 + 0.25 * Math.sin(clock * 10))));
    if (surging) { ringClock += dt; if (ringClock > 0.5) { ringClock = 0; fireRing(); } }
    axis.copy(cur.globe && cam.T.lengthSq() > 1 ? cam.T : Y).normalize();
    for (const r of rings) {
      if (r.t >= 1) { r.m.visible = false; continue; }
      r.t += dt / 1.2;
      r.m.visible = true;
      r.m.position.copy(cam.T).addScaledVector(axis, cur.r * 0.03);
      r.m.quaternion.setFromUnitVectors(Y, axis);
      r.m.scale.setScalar(Math.max(0.001, cur.r * 1.6 * r.t));
      r.m.material.opacity = (1 - r.t) * 0.95;
    }
    renderer.render(scene, camera);
  }

  function theme() {
    skyBase.set(getComputedStyle(document.documentElement).getPropertyValue("--sky").trim() || "#e6eef0");
  }

  window.Scene3D = {
    // fill: how much of the NEW ground in this territory has been converted (0..1)
    update(stage, fill, m, surge) {
      wantFill = Math.max(0, Math.min(1, fill));
      mood = m;
      if (!!surge !== surging) { surging = !!surge; ringClock = 1; }
      if (!cur || stage !== cur.stage) show(stage, !!cur && stage === cur.stage + 1);
    },
    pulse(amount) { kick = Math.min(1, kick + (amount || 0.5)); if (surging) fireRing(); },
    theme,
  };
  theme();
  requestAnimationFrame(loop);
}
