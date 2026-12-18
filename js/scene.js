// ---------- 3D diorama of the current territory ----------
// Every territory is a small low-poly scene made of "units" (racks, houses, map tiles,
// chunks of planet) that flip into server hardware as the territory fills up.
//
// Territories are NESTED: the laptop scene really sits on the bedroom desk, the bedroom
// is inside Mom's house, the house is on the block, and so on. Expanding is therefore a
// single continuous camera pull-back, never a scene switch. From the USA upward
// everything lives on one globe and only the camera moves.
//
// The territory is also the thing you click. A click squashes it, sends a ripple out from
// under the cursor that makes everything hop as it passes, and throws sparks. Every so often
// the place reacts (Mom comes to the door, a car alarm goes off, a cow jumps).
//
// Along the bottom, drawn over the world and fixed on screen, is the machine's floor (line.js): the
// printers, the belt and THE INTERNET. Copies you make by clicking pop out of the place and are thrown
// onto it; work flies from the GPU racks down into the printers; food is dragged from it into the laptop.

import * as THREE from "../vendor/three.module.min.js";
import { makeLaptop } from "./hero.js";
import { makeLine } from "./line.js";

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
  renderer.localClippingEnabled = true; // ripples are trimmed to the ground they run across
  renderer.autoClear = false;           // two passes a frame: the world, then the line on top of it

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1.6, 0.05, 3000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8b09a, 1.7));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun, sun.target);
  const calm = !!window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; // no shake, gentler hops

  // ---------- shared bits ----------
  let seed = 1;
  const rnd = () => { // deterministic, so a territory looks the same every time it is built
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const any = (a) => a[Math.floor(Math.random() * a.length)]; // for things that should differ every time
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const Y = V3(0, 1, 0);
  const R = 10, RAD = Math.PI / 180; // the globe's radius

  // ---------- shockwaves ----------
  // A click sends a ripple out across the territory, and everything standing on it hops as the
  // ripple passes underneath. It happens in the vertex shader, so thousands of units cost nothing.
  // Distances are measured along the ground (or around the globe), so a tall thing and the light
  // on top of it hop together.
  const WAVES = 8;
  const wave = {
    uTap: { value: Array.from({ length: WAVES }, () => new THREE.Vector4(0, 0, 0, -1e4)) }, // xyz: where it started, w: how far it has got
    uAmp: { value: new Array(WAVES).fill(0) },                                              // how high it throws things right now
    uWide: { value: 1 },
    uGlobe: { value: 0 },
  };
  const WAVE_HEAD = `
uniform vec4 uTap[${WAVES}];
uniform float uAmp[${WAVES}];
uniform float uWide;
uniform float uGlobe;
vec3 hopOf( vec3 o ) {
  vec3 up = uGlobe > 0.5 ? normalize( o ) : vec3( 0.0, 1.0, 0.0 );
  vec3 q = uGlobe > 0.5 ? up * ${R.toFixed(1)} : vec3( o.x, 0.0, o.z );
  float lift = 0.0;
  for ( int i = 0; i < ${WAVES}; i ++ ) {
    float x = ( distance( q, uTap[ i ].xyz ) - uTap[ i ].w ) / uWide;
    lift = max( lift, uAmp[ i ] * exp( - x * x ) ); // overlapping ripples do not stack: fast clicking stays readable
  }
  return up * lift;
}
`;
  const WAVE_BODY = `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
  vec3 hopO = ( modelMatrix * vec4( instanceMatrix[ 3 ].xyz, 1.0 ) ).xyz;
#else
  vec3 hopO = modelMatrix[ 3 ].xyz;
#endif
mvPosition = modelMatrix * mvPosition;
mvPosition.xyz += hopOf( hopO );
mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`;
  // a material whose objects hop, each as one rigid piece, when a ripple passes under their middle
  function wavy(m) {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, wave);
      sh.vertexShader = WAVE_HEAD + sh.vertexShader.replace("#include <project_vertex>", WAVE_BODY);
    };
    return m;
  }
  // the same sum on the CPU, for things that are not drawn with a wavy material (the laptop)
  const _lq = V3(0, 0, 0);
  function liftAt(p) {
    const globe = wave.uGlobe.value > 0.5;
    if (globe) _lq.copy(p).setLength(R); else _lq.set(p.x, 0, p.z);
    let lift = 0;
    for (let i = 0; i < WAVES; i++) {
      const a = wave.uAmp.value[i];
      if (!a) continue;
      const u = wave.uTap.value[i], x = (Math.hypot(_lq.x - u.x, _lq.y - u.y, _lq.z - u.z) - u.w) / wave.uWide.value;
      lift = Math.max(lift, a * Math.exp(-x * x));
    }
    return lift;
  }

  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const CONE = new THREE.ConeGeometry(0.7071, 1, 4);
  CONE.rotateY(Math.PI / 4); // square 1x1 footprint
  const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  const SPHERE = new THREE.SphereGeometry(1, 48, 28);
  const LED = wavy(new THREE.MeshBasicMaterial({ color: 0xffb347 })); // every server light in the scene
  const mats = {}, fixeds = {};
  const mat = (c) => mats[c] || (mats[c] = wavy(new THREE.MeshLambertMaterial({ color: c })));   // hops when a ripple passes
  const fixed = (c) => fixeds[c] || (fixeds[c] = new THREE.MeshLambertMaterial({ color: c }));   // ground, walls, water: stays put
  const GLASS = new THREE.MeshLambertMaterial({ color: "#e4f3fb", transparent: true, opacity: 0.4, depthWrite: false });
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
  const slab = (g, w, h, d, c, x, y, z) => mesh(g, BOX, fixed(c), w, h, d, x, y, z); // a box that never hops
  const glow = (g, w, h, d, c, x, y, z) => mesh(g, BOX, new THREE.MeshBasicMaterial({ color: c }), w, h, d, x, y, z, false);
  // a box that belongs to something bigger (a door, a window): it hops in step with the point (ox, oz)
  function part(g, material, w, h, d, x, y, z, ox, oz) {
    return mesh(g, BOX.clone().translate((x - ox) / w, 0, (z - oz) / d), material, w, h, d, ox, y, oz);
  }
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
  // returns its pieces, its two front windows, and where the front door is
  function house(g, x, z, o = {}) {
    const w = 8, h = 5, d = 7, f = z + d / 2 + 0.03;
    const parts = [
      box(g, w, h, d, o.c || WALL, x, 0, z),
      cone(g, w * 1.1, h * 0.55, d * 1.1, o.rc || ROOFS[0], x, h, z),
      part(g, mat("#7a5a3c"), w * 0.16, h * 0.42, 0.1, x, 0, f, x, z),
    ];
    const wins = [-1, 1].map((sx) => {
      const m = part(g, wavy(new THREE.MeshBasicMaterial({ color: "#cfeaff" })), w * 0.16, h * 0.2, 0.08, x + sx * w * 0.3, h * 0.5, f, x, z);
      m.castShadow = m.receiveShadow = false;
      return m;
    });
    return { parts: parts.concat(wins), wins, door: V3(x, 0, f) };
  }
  // A shell is something that encloses the previous territory (the house around the bedroom).
  // It fades in during the zoom-out so you watch it close around the place you just left.
  function asShell(parts) {
    for (const m of parts) m.material = wavy(m.material.clone());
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
  // a little person, kept indoors until the noise gets too much
  function person(g, shirt, hair) {
    const p = new THREE.Group();
    mesh(p, BOX, fixed(shirt), 0.85, 1.2, 0.55, 0, 0, 0);
    mesh(p, BOX, fixed("#f0c9a4"), 0.6, 0.55, 0.55, 0, 1.2, 0);
    mesh(p, BOX, fixed(hair), 0.68, 0.22, 0.62, 0, 1.72, 0);
    p.visible = false;
    g.add(p);
    return p;
  }
  function car(g, x, z, c) {
    const body = mesh(g, BOX, wavy(new THREE.MeshLambertMaterial({ color: c })), 2.3, 0.7, 1.15, x, 0.15, z);
    return { x, z, body, parts: [body, box(g, 1.2, 0.5, 1.05, "#2b2a26", x - 0.15, 0.85, z)] };
  }
  function cow(g, x, y, z, s = 1) { // not to scale. nothing here is.
    const parts = [
      box(g, 3.6, 1.9, 1.8, "#f4f1e6", x, y + 1, z),
      box(g, 1.2, 1.2, 1.3, "#2b2a26", x + s * 2.2, y + 1.9, z),
      box(g, 1.3, 0.1, 1.84, "#2b2a26", x - s * 0.6, y + 2.9, z),
    ];
    for (const dx of [-1.3, 1.3]) for (const dz of [-0.55, 0.55]) parts.push(box(g, 0.4, 1, 0.4, "#f4f1e6", x + dx, y, z + dz));
    return { parts, p: V3(x, y + 4.8, z) };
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
  // The same, but centred at height y, off to one side (dx, dz, in the unit's frame), and turned about the axis that
  // points out of its front (for things that spin).
  const _z = new THREE.Matrix4();
  function umatAt(u, sx, sy, sz, y, dx, dz, turn, out) {
    out.makeTranslation(u.p[0], u.p[1], u.p[2]);
    if (u.b) out.multiply(u.b);
    out.multiply(_t.makeTranslation(dx, y, dz));
    if (turn) out.multiply(_z.makeRotationZ(turn));
    return out.multiply(_s.makeScale(sx, sy, sz));
  }
  function inst(g, geo, material, n, shadow = true) {
    const m = new THREE.InstancedMesh(geo, material, n);
    m.frustumCulled = false;
    m.boundingSphere = new THREE.Sphere(V3(0, 0, 0), 1e6); // clicks are ray-tested against these: never skip one
    m.castShadow = m.receiveShadow = shadow;
    g.add(m);
    return m;
  }
  // units: [{ p:[x,y,z], s:[w,h,d], c:color, roof?, rc?, dh? (height once converted), b? }]
  // convert:false means units simply appear (racks); otherwise the original thing is replaced.
  //
  // Nearly every unit becomes a rack, but a data centre also needs power and water, and both are built here too.
  // POWER is made in one place: a few plots side by side, a twentieth of the field at most (generators indoors and
  // in the yard; from the town outward, wind turbines). It goes out from there along lines that branch between the
  // racks like veins, on poles: wires that glow as the server lights do. The plant and its lines only go as far as
  // the power that has been bought.
  // WATER is pumped where the water is. A territory says where that is (o.water: see pumpAt and offshore) and a pump
  // stands at each place: its intake in the water, a glass tank that shows how much is left, a pipe to the racks.
  // None of this is worked out until util() is first called, so land that is only scenery costs nothing.
  const popUp = (k) => { const c = 1.7, v = k - 1; return 1 + (c + 1) * v * v * v + c * v * v; }; // 0 to 1, overshooting a little on the way
  let building = 0; // which territory is being built (see make): the first has none of this, only its charger and its glass
  const POWER = 1, PLANT = "#e9b320";
  const _ua = V3(0, 0, 0), _ub = V3(0, 0, 0), _ux = V3(0, 0, 0), _uy = V3(0, 0, 0), _uw = V3(0, 0, 0), _us = V3(0, 0, 0);
  // a point given in a unit's own frame (dx across, y up, dz deep), and one of that frame's three axes
  const pointOn = (u, dx, y, dz, out) => { out.set(dx, y, dz); if (u.b) out.applyMatrix4(u.b); out.x += u.p[0]; out.y += u.p[1]; out.z += u.p[2]; return out; };
  const axisOf = (u, k, out) => (u.b ? out.setFromMatrixColumn(u.b, k) : out.set(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0));
  // a box from a to b, t thick, its top facing `up` as nearly as it can; or a drum, which lies along its own height
  function span(a, b, t, up, out, drum) {
    _ux.subVectors(b, a);
    const len = _ux.length();
    if (len < 1e-6 || t <= 0) return out.copy(ZERO);
    _ux.divideScalar(len);
    _uy.copy(up).addScaledVector(_ux, -_ux.dot(up));
    if (_uy.lengthSq() < 1e-8) _uy.set(_ux.y, _ux.z, _ux.x).addScaledVector(_ux, -(_ux.x * _ux.y + _ux.y * _ux.z + _ux.z * _ux.x));
    _uy.normalize();
    _uw.crossVectors(_ux, _uy);
    if (drum) out.makeBasis(_uw, _ux, _uy).scale(_us.set(t, len, t));
    else out.makeBasis(_ux, _uy, _uw).scale(_us.set(len, t, t));
    return out.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  }
  // something on a unit, centred at (x, y, z) in its frame and turned about its upright axis (for things that spin flat)
  function umatSpin(u, sx, sy, sz, x, y, z, turn, out) {
    out.makeTranslation(u.p[0], u.p[1], u.p[2]);
    if (u.b) out.multiply(u.b);
    return out.multiply(_t.makeTranslation(x, y, z)).multiply(_z.makeRotationY(turn)).multiply(_s.makeScale(sx, sy, sz));
  }
  const mix = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); }; // 0..1, the same every time
  // where a pump can stand: on the ground at p, drawing from the water at w, s big (and `lift` up on a pier, if it stands in the water)
  const pumpAt = (p, w, s, lift = 0) => ({ p, w, s, lift });
  // ...or out at sea, on the globe: [lat, lon] of each, s big, on piers that high
  const SEA = 10 - 0.05; // (how far out the sea is on the globe: see R)
  const offshore = (list, s, lift = 0.45) => list.map(([lat, lon]) => ({ at: [lat, lon], s, lift: lift * s }));

  function field(g, units, o = {}) {
    const n = units.length, convert = o.convert !== false, stage = building; // (the rest is worked out later, when `building` may have moved on)
    // which plots make the power: the ones nearest a plot a tenth of the way in, so it is close by but never the first to go
    const kind = new Uint8Array(n), pw = [];
    if (stage >= 1 && !o.bare && n >= 8) {
      const a = units[Math.min(n - 1, Math.max(3, Math.round(n * 0.1)))];
      const far = (u) => Math.hypot(u.p[0] - a.p[0], u.p[1] - a.p[1], u.p[2] - a.p[2]);
      units.map((u, i) => i).filter((i) => i >= 2).sort((i, j) => far(units[i]) - far(units[j]))
        .slice(0, n < 16 ? 1 : Math.max(2, Math.min(7, Math.round(n * 0.05))))
        .forEach((i) => { kind[i] = POWER; pw.push(i); });
    }
    const served = pw.length > 0;
    const windy = stage >= 5; // out of doors and big enough: the power is made by wind turbines
    let A = null, R = null, last = 0;
    const orig = [], origR = [];
    if (convert) {
      A = inst(g, BOX, wavy(new THREE.MeshLambertMaterial({ color: 0xffffff })), n);
      units.forEach((u, i) => {
        orig.push(umat(u, u.s[0], u.s[1], u.s[2], 0, new THREE.Matrix4()));
        A.setMatrixAt(i, orig[i]);
        A.setColorAt(i, _c.set(u.c));
      });
      if (units.some((u) => u.roof)) {
        R = inst(g, CONE, wavy(new THREE.MeshLambertMaterial({ color: 0xffffff })), n);
        units.forEach((u, i) => {
          origR.push(u.roof ? umat(u, u.s[0] * 1.12, u.s[1] * 0.6, u.s[2] * 1.12, u.s[1], new THREE.Matrix4()) : ZERO);
          R.setMatrixAt(i, origR[i]);
          R.setColorAt(i, _c.set(u.rc || ROOFS[0]));
        });
      }
    }
    const B = inst(g, BOX, wavy(new THREE.MeshLambertMaterial({ color: 0xffffff })), n);
    const L = inst(g, BOX, LED, n, false);
    units.forEach((u, i) => {
      const h = u.dh || u.s[1], k = 0.1 + rnd() * 0.06;
      if (kind[i]) { B.setMatrixAt(i, ZERO); L.setMatrixAt(i, ZERO); return; } // (not a rack: see below)
      B.setMatrixAt(i, umat(u, u.s[0], h, u.s[2], 0, _m));
      B.setColorAt(i, _c.setRGB(k, k * 0.97, k * 0.88, THREE.SRGBColorSpace));
      const t = Math.max(0.02, Math.min(u.s[0], u.s[2]) * 0.14);
      L.setMatrixAt(i, umat(u, u.s[0] * 0.72, t, Math.max(t, u.s[2] * 0.22), h, _m));
    });
    B.count = L.count = 0;
    const white = () => wavy(new THREE.MeshLambertMaterial({ color: 0xffffff }));
    const paint = (m, i, c) => m.setColorAt(i, _c.set(c));

    // ----- the power plant: each plot a yellow base with an exhaust pipe, or a turbine -----
    const PB = inst(g, BOX, white(), pw.length), PM = inst(g, BOX, white(), pw.length), PL = inst(g, BOX, LED, pw.length, false);
    const PF = windy ? inst(g, BOX, white(), pw.length * 2) : null;
    pw.forEach((i, j) => { paint(PB, j, PLANT); paint(PM, j, windy ? "#f3f1e8" : "#4a4f57"); if (PF) { paint(PF, j * 2, "#f3f1e8"); paint(PF, j * 2 + 1, "#f3f1e8"); } });
    const size = (u) => { const m = Math.min(u.s[0], u.s[2]); return [m, Math.min(m * 2.3, Math.max(u.dh || u.s[1], m * 0.9))]; }; // how wide it is, and how tall things on it stand
    const deck = (u) => (windy ? 0.3 : 0.62) * size(u)[1]; // how high the yellow base stands
    const grownP = pw.map(() => 0); // how far up each has come, 0..1
    function power(j, k) { // the j-th power plot, k of the way up
      const u = units[pw[j]], [m, tall] = size(u), base = deck(u) * k, t = Math.max(0.02, m * 0.12);
      PB.setMatrixAt(j, umat(u, m * 0.84 * k, base, m * 0.84 * k, 0, _m));
      PL.setMatrixAt(j, umat(u, m * 0.56 * k, t, Math.max(t, m * 0.3) * k, base, _m));
      if (windy) PM.setMatrixAt(j, umat(u, m * 0.11, tall * 1.3 * k, m * 0.11, base, _m));           // the mast
      else PM.setMatrixAt(j, umatAt(u, m * 0.13, tall * 0.5 * k, m * 0.13, base + tall * 0.25 * k, m * 0.27, -m * 0.2, 0, _m)); // an exhaust pipe
    }
    function blades(j, k, turn) { // ...and its blades, turned that far round
      const u = units[pw[j]], [m, tall] = size(u), hub = (0.3 + 1.3) * tall * k, long = Math.max(m, tall * 0.75) * 1.15 * k;
      for (const q of [0, 1]) PF.setMatrixAt(j * 2 + q, umatAt(u, long, m * 0.1, m * 0.05, hub, 0, m * 0.1, turn + q * Math.PI / 2, _m));
    }
    PB.count = PM.count = PL.count = 0;
    if (PF) PF.count = 0;
    // what stood on a power plot goes when the plant is built there, not when the racks reach it
    function keep(i, on) {
      if (!A) return;
      A.setMatrixAt(i, on ? orig[i] : ZERO);
      A.instanceMatrix.needsUpdate = true;
      if (R) { R.setMatrixAt(i, on ? origR[i] : ZERO); R.instanceMatrix.needsUpdate = true; }
    }

    // ----- the lines -----
    // Every unit has a corner where a pole could stand, in the aisle where four of them meet, and from each such place a
    // line can run along the aisle to the next. Of all those, only the lines that lead from the plant to a scattering of
    // places across the field are built: each by the straightest way, so they share one trunk near the plant and branch
    // as they go, and a line is drawn thicker the more of the field hangs off it.
    function lines() {
      const globe = !!units[0].b;
      const gap = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]);
      const ds = []; // pitch: how far a unit usually is from its nearest neighbour
      for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 40))) {
        let best = Infinity;
        for (let j = 0; j < n; j++) if (j !== i) best = Math.min(best, gap(units[i], units[j]));
        ds.push(best);
      }
      ds.sort((a, b) => a - b);
      const pitch = ds[ds.length >> 1];
      const N = units.map((u) => {
        const m = Math.min(u.s[0], u.s[2]), e = Math.max(0.04 * m, Math.min(0.6 * m, (pitch - m) / 2));
        const base = pointOn(u, u.s[0] / 2 + e, 0, u.s[2] / 2 + e, V3(0, 0, 0)), up = axisOf(u, 1, V3(0, 0, 0));
        const h = u.dh || u.s[1], tall = h > 2 * pitch ? 1.6 * pitch : Math.max(1.15 * h + 0.22 * pitch, 0.6 * pitch); // clear of the racks, unless they are towers
        // (a corner with nothing else beside it sticks out of the field, into the sea or the road: no pole there)
        const edge = base.distanceTo(V3(u.p[0], u.p[1], u.p[2])) * 1.15, beside = units.reduce((c, v) => c + (Math.hypot(v.p[0] - base.x, v.p[1] - base.y, v.p[2] - base.z) < edge ? 1 : 0), 0);
        return { base, up, ex: axisOf(u, 0, V3(0, 0, 0)), ez: axisOf(u, 2, V3(0, 0, 0)), tall, top: base.clone().addScaledVector(up, tall), mid: V3(0, 0, 0),
          u: { p: [base.x, base.y, base.z], b: u.b }, ok: beside >= 2, to: [], par: -1, way: -1, far: Infinity, on: 0, end: 0, flow: 0, slot: -1, g: 0, need: 0 };
      });
      // which way b lies from a: 0 east, 1 west, 2 south, 3 north in a's own frame, or -1 if it is too far off any of them
      const wayTo = (a, b, strict) => {
        _ua.subVectors(N[b].base, N[a].base);
        const dx = _ua.dot(N[a].ex), dz = _ua.dot(N[a].ez), k = strict ? 4 : 1;
        return Math.abs(dx) >= k * Math.abs(dz) ? (dx > 0 ? 0 : 1) : Math.abs(dz) >= k * Math.abs(dx) ? (dz > 0 ? 2 : 3) : -1;
      };
      // the next corner along each aisle
      const reach = pitch * 3.2;
      for (let a = 0; a < n; a++) {
        const best = [-1, -1, -1, -1], len = [reach, reach, reach, reach];
        if (!N[a].ok) continue;
        for (let b = 0; b < n; b++) {
          if (b === a || !N[b].ok) continue;
          const d = N[a].base.distanceTo(N[b].base);
          if (d > reach) continue;
          const k = wayTo(a, b, true);
          if (k >= 0 && d < len[k]) { len[k] = d; best[k] = b; }
        }
        for (const b of best) if (b >= 0) { if (!N[a].to.includes(b)) N[a].to.push(b); if (!N[b].to.includes(a)) N[b].to.push(a); }
      }
      // the straightest way from the plant to everywhere: a turn costs most of a unit
      const hub = V3(units[pw[0]].p[0], units[pw[0]].p[1], units[pw[0]].p[2]), done = new Uint8Array(n);
      let root = -1; // the pole nearest the middle of the plant
      N.forEach((q, i) => { if (q.ok && (root < 0 || q.base.distanceTo(hub) < N[root].base.distanceTo(hub))) root = i; });
      if (root < 0) root = pw[0];
      N[root].far = 0;
      for (;;) {
        let a = -1;
        for (let i = 0; i < n; i++) if (!done[i] && N[i].far < Infinity && (a < 0 || N[i].far < N[a].far)) a = i;
        if (a < 0) break;
        done[a] = 1;
        for (const b of N[a].to) {
          if (done[b]) continue;
          const k = wayTo(a, b, false), c = N[a].far + N[a].base.distanceTo(N[b].base) + (N[a].way >= 0 && N[a].way !== k ? pitch * 0.8 : 0) + pitch * 0.05 * mix(a, b);
          if (c < N[b].far) { N[b].far = c; N[b].par = a; N[b].way = k; }
        }
      }
      // where the lines end: a place for every eleven units or so, each as far as can be from the plant and from the others
      const ends = [], away = N.map((q) => (q.far < Infinity ? q.base.distanceTo(N[root].base) : -1));
      for (let k = Math.max(3, Math.min(80, Math.round(n / 11))); k > 0; k--) {
        let e = -1;
        for (let i = 0; i < n; i++) if (away[i] > 0 && (e < 0 || away[i] > away[e])) e = i;
        if (e < 0) break;
        ends.push(e);
        for (let i = 0; i < n; i++) if (away[i] > 0) away[i] = Math.min(away[i], N[i].base.distanceTo(N[e].base));
      }
      N[root].on = 1;
      for (const e of ends) { N[e].end = 1; for (let i = e; i >= 0; i = N[i].par) { N[i].on = 1; N[i].flow++; } }
      // as thick as it takes to be seen from where the whole field is in view
      const mid = units.reduce((c, u) => c.add(_ua.set(u.p[0], u.p[1], u.p[2])), V3(0, 0, 0)).divideScalar(n);
      const wide = units.reduce((m, u) => Math.max(m, mid.distanceTo(_ua.set(u.p[0], u.p[1], u.p[2]))), 0);
      const thin = Math.max(pitch * 0.012, wide * 0.003), post = Math.max(pitch * 0.045, thin * 1.5);
      const ord = N.map((q, i) => i).filter((i) => N[i].on).sort((i, j) => N[i].far - N[j].far), P = ord.length; // (the plant first, and every pole after the one it hangs from)
      // each unit is fed from the pole nearest it
      const feed = N.map((q) => { let best = ord[0]; for (const i of ord) if (N[i].base.distanceTo(q.base) < N[best].base.distanceTo(q.base)) best = i; return best; });
      ord.forEach((i, k) => {
        const q = N[i];
        q.slot = k;
        if (q.par < 0) return;
        const a = N[q.par].top, b = q.top;
        q.mid.addVectors(a, b).multiplyScalar(0.5);
        if (globe) q.mid.setLength((a.length() + b.length()) / 2); // over the curve of the world
        else q.mid.addScaledVector(q.up, -0.07 * a.distanceTo(b));   // it sags
        q.thick = thin * (0.75 + 1.3 * Math.sqrt(q.flow / Math.max(1, ends.length)));
      });
      const NB = inst(g, BOX, white(), P * 2), W = inst(g, BOX, LED, P * 2 + pw.length, false);
      for (let i = 0; i < NB.count; i++) { NB.setMatrixAt(i, ZERO); paint(NB, i, stage <= 5 ? "#7a5a3c" : "#b4bcc3"); } // wooden poles, then steel
      for (let i = 0; i < W.count; i++) W.setMatrixAt(i, ZERO);
      function pole(i, k) { // k: 0 not there, 1 standing
        const q = N[i], s = q.slot, across = q.way === 0 || q.way === 1; // (its arm lies across the line that comes to it)
        const arm = Math.min(q.tall * 0.36, pitch * 0.42) * k;
        NB.setMatrixAt(s * 2, k > 0 ? umat(q.u, post, q.tall * k, post, 0, _m) : ZERO);
        NB.setMatrixAt(s * 2 + 1, k > 0 ? umat(q.u, across ? post * 0.8 : arm, post * 0.8, across ? arm : post * 0.8, q.tall * k * 0.88, _m) : ZERO);
      }
      function wire(i, k) { // k: how much of the way from the pole before it the wire has got
        const q = N[i], s = q.slot;
        if (q.par < 0) return;
        const a = N[q.par].top, b = q.top;
        W.setMatrixAt(s * 2, k > 0 ? span(a, _ua.lerpVectors(a, q.mid, Math.min(1, k * 2)), q.thick, q.up, _m) : ZERO);
        W.setMatrixAt(s * 2 + 1, k > 0.5 ? span(q.mid, _ua.lerpVectors(q.mid, b, k * 2 - 1), q.thick, q.up, _m) : ZERO);
      }
      let key = -1, busy = false;
      return {
        // powered: how many units have power (the first that many). on: whether the plant is up at all.
        grow(powered, on, dt, feeders) {
          if (key !== powered * 2 + (on ? 1 : 0)) {
            key = powered * 2 + (on ? 1 : 0);
            for (const i of ord) N[i].need = 0;
            if (on) for (let i = Math.min(n, powered) - 1; i >= 0; i--) N[feed[i]].need = 1;
            for (let k = P - 1; k > 0; k--) if (N[ord[k]].need) N[N[ord[k]].par].need = 1; // and every pole on the way there
            if (on) N[root].need = 1;
            busy = true;
          }
          if (!busy && !feeders) return;
          let moved = false;
          busy = false;
          for (const i of ord) {
            const q = N[i];
            if (q.g === q.need) continue;
            busy = true;
            if (q.need && q.par >= 0 && N[q.par].g < 0.6) continue; // the line has not got this far yet
            q.g = q.need ? Math.min(1, q.g + dt / 0.1) : Math.max(0, q.g - dt / 0.1);
            pole(i, popUp(Math.max(0, Math.min(1, q.g * 2 - (q.par < 0 ? 0 : 1)))));
            wire(i, q.g);
            moved = true;
          }
          if (!moved && !feeders) return;
          // a wire from each power plot that is up to the first pole
          pw.forEach((i, j) => {
            const u = units[i], k = popUp(grownP[j]);
            W.setMatrixAt(P * 2 + j, grownP[j] > 0 && N[root].g >= 1
              ? span(N[root].top, pointOn(u, 0, deck(u) * k, 0, _ub), thin * 1.6, N[root].up, _m) : ZERO);
          });
          NB.instanceMatrix.needsUpdate = W.instanceMatrix.needsUpdate = true;
        },
      };
    }

    // ----- the pumps -----
    function plumb() {
      const S = (o.water || []).map((w) => {
        const s = w.s, p = V3(0, 0, 0), up = V3(0, 1, 0), X = V3(1, 0, 0);
        if (w.at) { up.copy(dirOf(w.at[0], w.at[1])); p.copy(up).multiplyScalar(SEA); } else p.set(w.p[0], w.p[1], w.p[2]);
        let tgt = 0, best = Infinity; // the nearest rack: where its pipe goes
        units.forEach((u, i) => { const d = Math.hypot(u.p[0] - p.x, u.p[1] - p.y, u.p[2] - p.z); if (d < best && !kind[i]) { best = d; tgt = i; } });
        const u = units[tgt], T = V3(u.p[0], u.p[1], u.p[2]), flat = _ua.subVectors(p, T).addScaledVector(up, -_ua.dot(up)), d = flat.length() || 1;
        let wx = s, wy = 0;
        if (w.at) X.copy(flat).divideScalar(d); // out at sea, it faces away from the land
        else { X.set(w.w[0] - p.x, 0, w.w[2] - p.z); wx = X.length(); X.normalize(); wy = w.w[1] - p.y; }
        T.addScaledVector(flat, Math.min(1, Math.min(u.s[0], u.s[2]) * 0.5 / d)).addScaledVector(up, 0.1 * s); // (the near edge of that rack)
        return { s, lift: w.lift || 0, up, X, T, tgt, wx: Math.max(0.95 * s, wx), wy, g: 0, turn: 0,
          u: { p: [p.x, p.y, p.z], b: new THREE.Matrix4().makeBasis(X, up, V3(0, 0, 0).crossVectors(X, up)) } };
      }).sort((a, b) => a.tgt - b.tgt);
      if (!S.length) return null;
      const G = o.waterIn || g, np = S.length;
      const WX = inst(G, BOX, white(), np * 5), WD = inst(G, CYL, white(), np * 5);
      const WG = inst(G, CYL, wavy(GLASS.clone()), np, false), WW = inst(G, CYL, wavy(new THREE.MeshLambertMaterial({ color: WATER })), np, false);
      S.forEach((q, j) => {
        ["#c9cdd0", "#6f7a84", "#39424c", "#f3f1e8", "#f3f1e8"].forEach((c, k) => paint(WX, j * 5 + k, c)); // pad, pier, motor, the two arms of its fan
        ["#2f72d8", "#9fb0bf", "#9fb0bf", "#9fb0bf", "#3b86e8"].forEach((c, k) => paint(WD, j * 5 + k, c)); // pump, three lengths of intake, the pipe to the racks
        for (let k = 0; k < 5; k++) { WX.setMatrixAt(j * 5 + k, ZERO); WD.setMatrixAt(j * 5 + k, ZERO); }
        WG.setMatrixAt(j, ZERO); WW.setMatrixAt(j, ZERO);
      });
      let level = -1, wet = true;
      function draw(j, k) { // the j-th pump, k of the way up
        const q = S[j], u = q.u, s = q.s * k, y0 = q.lift * k, top = y0 + 0.12 * s, zb = 0.3 * s, yb = top + 0.3 * s, pipe = 0.26 * s;
        if (k <= 0) { for (let i = 0; i < 5; i++) { WX.setMatrixAt(j * 5 + i, ZERO); WD.setMatrixAt(j * 5 + i, ZERO); } WG.setMatrixAt(j, ZERO); WW.setMatrixAt(j, ZERO); return; }
        WX.setMatrixAt(j * 5, umat(u, 1.6 * s, 0.12 * s, 1.25 * s, y0, _m));                                    // the pad it stands on
        WX.setMatrixAt(j * 5 + 1, q.lift ? umat(u, 0.55 * s, y0 + 0.5 * s, 0.55 * s, -0.5 * s, _m) : ZERO);     // and the pier under that, out in the water
        WX.setMatrixAt(j * 5 + 2, umatAt(u, 0.44 * s, 0.5 * s, 0.5 * s, top + 0.25 * s, -0.5 * s, zb, 0, _m)); // the motor
        WD.setMatrixAt(j * 5, span(pointOn(u, -0.3 * s, yb, zb, _ua), pointOn(u, 0.52 * s, yb, zb, _ub), 0.6 * s, q.up, _m, true)); // the pump
        // the intake: up as far as it has to go, across to over the water, and down into it
        const wx = q.wx * k, wy = q.wy * k, over = Math.max(yb, wy + 0.32 * s);
        WD.setMatrixAt(j * 5 + 1, over > yb + 1e-3 ? span(pointOn(u, 0.62 * s, yb, zb, _ua), pointOn(u, 0.62 * s, over + pipe / 2, zb, _ub), pipe, q.X, _m, true) : ZERO);
        WD.setMatrixAt(j * 5 + 2, span(pointOn(u, 0.5 * s, over, zb, _ua), pointOn(u, wx, over, 0, _ub), pipe, q.up, _m, true));
        WD.setMatrixAt(j * 5 + 3, span(pointOn(u, wx, over + pipe / 2, 0, _ua), pointOn(u, wx, wy - 0.25 * s, 0, _ub), pipe, q.X, _m, true));
        // the tank, with what is left showing, and the pipe from it to the racks
        WG.setMatrixAt(j, umatAt(u, 0.6 * s, 1.1 * s, 0.6 * s, top + 0.55 * s, -0.3 * s, -0.3 * s, 0, _m));
        WW.setMatrixAt(j, wet ? umatAt(u, 0.5 * s, 1.04 * s * level, 0.5 * s, top + 0.02 * s + 0.52 * s * level, -0.3 * s, -0.3 * s, 0, _m) : ZERO);
        pointOn(u, -0.3 * s, y0 + 0.22 * s, -0.3 * s, _ua);
        WD.setMatrixAt(j * 5 + 4, span(_ua, _ub.lerpVectors(_ua, q.T, Math.min(1, k)), 0.2 * s, q.up, _m, true));
      }
      return {
        grow(full, dt) {
          const moved = Math.abs(full - level) > 0.004, was = wet;
          if (moved) { level = Math.max(0, Math.min(1, full)); wet = level > 0.01; }
          if (wet !== was) { S.forEach((q, j) => paint(WD, j * 5 + 4, wet ? "#3b86e8" : "#a9afb5")); WD.instanceColor.needsUpdate = true; } // a dry pipe
          let any = false, all = false;
          S.forEach((q, j) => {
            const to = last > 0 && (j === 0 || q.tgt < last) ? 1 : 0, was = q.g; // the first as soon as there is a rack, the rest as the racks reach them
            if (was !== to) q.g = to > was ? Math.min(1, was + dt / 0.35) : Math.max(0, was - dt / 0.35);
            if (q.g !== was || (moved && q.g > 0)) { draw(j, popUp(q.g)); all = true; }
            if (q.g > 0) { // the fan on the motor: it turns while there is water to pump
              const s = q.s * popUp(q.g), y = q.lift * popUp(q.g) + 0.12 * s + 0.56 * s;
              if (wet && !calm) q.turn += Math.min(dt, 0.1) * 5;
              for (const a of [0, 1]) WX.setMatrixAt(j * 5 + 3 + a, umatSpin(q.u, 0.62 * s, 0.05 * s, 0.1 * s, -0.5 * s, y, 0.3 * s, q.turn + a * Math.PI / 2, _m));
              any = true;
            }
          });
          if (any || all) WX.instanceMatrix.needsUpdate = true;
          if (all) WD.instanceMatrix.needsUpdate = WG.instanceMatrix.needsUpdate = WW.instanceMatrix.needsUpdate = true;
        },
      };
    }

    let net = null, pumps = null, planned = false;
    const f = {
      n, units,
      rack: (i) => !kind[i], // (a few units are where the power is made)
      // Build what the racks need. share: how much of the power the GPUs want has been bought (0..1): that much of the
      // plant stands, and its lines reach that many of the racks. full: how full the water is (0..1). turn: how far round
      // the turbines' blades are. dt: seconds since last time (a big one, and everything is simply there).
      util(share, full, turn, dt) {
        if (!served) return;
        if (!planned) { planned = true; net = lines(); pumps = plumb(); }
        share = Math.max(0, Math.min(1, share));
        const wantP = last > 0 && share > 0 ? Math.max(1, Math.round(pw.length * share * Math.min(1, 0.3 + last / n))) : 0;
        let topP = 0, dirtyP = false;
        pw.forEach((i, j) => {
          const to = j < wantP ? 1 : 0, was = grownP[j];
          if (was !== to) {
            grownP[j] = to > was ? Math.min(1, was + dt / 0.35) : Math.max(0, was - dt / 0.35);
            if ((was > 0) !== (grownP[j] > 0)) keep(i, grownP[j] <= 0);
            power(j, popUp(grownP[j]));
            dirtyP = true;
          }
          if (grownP[j] > 0) { topP = j + 1; if (PF) blades(j, popUp(grownP[j]), turn + j * 0.9); }
        });
        PB.count = PM.count = PL.count = topP;
        if (dirtyP) PB.instanceMatrix.needsUpdate = PM.instanceMatrix.needsUpdate = PL.instanceMatrix.needsUpdate = true;
        if (PF) { PF.count = topP * 2; if (topP) PF.instanceMatrix.needsUpdate = true; }
        net.grow(Math.round(last * share), wantP > 0, dt, dirtyP);
        if (pumps) pumps.grow(full, dt);
      },
      get k() { return last; }, // how many are converted (the first k of units)
      set(k) {
        k = Math.max(0, Math.min(n, Math.round(k)));
        if (k === last) return;
        if (A) {
          for (let i = Math.min(k, last); i < Math.max(k, last); i++) {
            if (kind[i]) continue; // (see keep)
            A.setMatrixAt(i, i < k ? ZERO : orig[i]);
            if (R) R.setMatrixAt(i, i < k ? ZERO : origR[i]);
          }
          A.instanceMatrix.needsUpdate = true;
          if (R) R.instanceMatrix.needsUpdate = true;
        }
        B.count = L.count = last = k;
      },
      full() { f.set(n); f.util(1, 1, 0, 1e3); return f; }, // all of it converted, with everything it needs standing
      // One converted unit, drawn lifted off the ground (lift: a share of its own height) and squashed
      // (squash: how much shorter and fatter; negative stretches it). bump(i, 0, 0) puts it back.
      bump(i, lift, squash) {
        if (kind[i]) return;
        const u = units[i], h = u.dh || u.s[1], sy = h * (1 - squash), w = 1 + squash * 0.5, y0 = h * lift;
        const t = Math.max(0.02, Math.min(u.s[0], u.s[2]) * 0.14);
        B.setMatrixAt(i, umat(u, u.s[0] * w, sy, u.s[2] * w, y0, _m));
        L.setMatrixAt(i, umat(u, u.s[0] * 0.72 * w, t, Math.max(t, u.s[2] * 0.22) * w, y0 + sy, _m));
        B.instanceMatrix.needsUpdate = L.instanceMatrix.needsUpdate = true;
      },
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
  // a unit that has not been converted yet (or any of them, once they all have)
  const spare = (units, f) => units[f.k < units.length ? f.k + Math.floor(Math.random() * (units.length - f.k)) : Math.floor(Math.random() * units.length)];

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
  // where the pumps stand at sea: in a lake and off three coasts; in the bays of the north; in the seas between the
  // continents; and, once the sea itself is being built on, wherever four plates meet
  const SEA_USA = offshore([[44, -85.6], [27.6, -91.5], [33.5, -75.6], [37, -124.5]], 0.2);
  const SEA_NA = offshore([[56.25, -82.5], [56.25, -142.5], [26.25, -90], [48.75, -48.75]], 0.5);
  const SEA_WORLD = offshore([[33.75, 18.75], [56.25, 3.75], [3.75, 3.75], [11.25, 86.25], [-11.25, -33.75], [-18.75, 116.25], [-63.75, 41.25]], 0.52);
  const SEA_DEEP = offshore([[0, -135], [22.5, -165], [-30, -112.5], [15, 165], [-22.5, -22.5], [-22.5, 75]], 0.52, 1.05);

  // ---------- small animations, for when a place reacts ----------
  const anims = [];
  const play = (dur, fn) => { anims.push({ t: 0, dur, fn }); }; // fn(k) with k running 0..1
  function jump(o, h, dur = 0.45, n = 1) { // hop on the spot n times
    const list = Array.isArray(o) ? o : [o];
    for (const m of list) if (m.userData.y0 === undefined) m.userData.y0 = m.position.y;
    play(dur, (k) => {
      const y = h * Math.abs(Math.sin(k * Math.PI * n)) * (1 - 0.4 * k);
      for (const m of list) m.position.y = m.userData.y0 + y;
    });
  }
  function blink(list, hex, n, dur) { // flash between its own colour and another, n times
    for (const m of list) if (!m.userData.c0) m.userData.c0 = m.material.color.clone();
    play(dur, (k) => {
      const on = k < 1 && Math.floor(k * n * 2) % 2 === 0;
      for (const m of list) { if (on) m.material.color.set(hex); else m.material.color.copy(m.userData.c0); }
    });
  }
  function cycle(material, colors, dur) { // step through some colours, then go back to its own
    const c0 = material.userData.c0 || (material.userData.c0 = material.color.clone());
    play(dur, (k) => { if (k < 1) material.color.set(colors[Math.min(colors.length - 1, Math.floor(k * colors.length))]); else material.color.copy(c0); });
  }
  // somebody comes out of their front door, hops about indignantly, and goes back in
  function visit(p, door) {
    if (!p.userData.out) {
      p.userData.out = true;
      p.visible = true;
      play(2.4, (k) => {
        const e = Math.max(0, Math.min(1, k / 0.12, (1 - k) / 0.12));
        p.position.set(door.x, e >= 1 ? Math.abs(Math.sin(k * 26)) * 0.35 : 0, door.z - 0.5 + 2.2 * e);
        if (k >= 1) { p.visible = false; p.userData.out = false; }
      });
    }
    return V3(door.x, 2.7, door.z + 1.7);
  }

  // ---------- the thirteen territories ----------
  // Each builder draws into g (and puts surroundings that should vanish once this scene is
  // nested inside a bigger one into ctx), and returns:
  //   f      the field of units that fill up
  //   r      radius to frame;  el: camera elevation;  T: camera target (default origin)
  //   swing  [centre, amplitude] for a gentle sway, or null for a slow full orbit
  //   slot   where the previous territory physically sits: { p, k (scale), b (rotation) }
  //   foot   [w, h, d] of the box you can click (flat scenes); globe scenes are a ball
  //   fx     how the place reacts when you keep clicking it. Each one plays something you can see
  //          and returns the spot to hang the caption on, or null if it cannot be seen right now.
  //          The names are the ones used in REACTIONS in data.js.
  const here = (x, z, h = 4) => { const p = V3(x, 0.5, z); tapRing(p, Y, 0.09, 0xffffff); return p.setY(h); }; // "over here": a small white ring
  const spot = (lat, lon, h = 0.6) => dirOf(lat, lon).multiplyScalar(R + h);
  const geo = (lat, lon, go) => () => { // the same, somewhere on the globe
    const p = spot(lat, lon);
    if (!clearView(p)) return null;
    tapRing(p, _up.copy(p).normalize(), 0.1, 0xffffff);
    if (go) go(p);
    return p;
  };
  const SPLASH = { up: 0.4, out: 0.16, g: 1.7, life: 0.75 };
  const BUILD = [
    function laptop(g) {
      slab(g, 15, 0.5, 9, WOOD, 0, -0.5, 0); // this slab becomes the bedroom desk
      slab(g, 0.8, 0.4, 0.55, "#f4f1e6", -3.3, 0, -3.2); // the charger. the laptop never unplugs from it.
      const mug = cyl(g, 1, 1.1, "#e2401c", -5.2, 0, 1.6);
      // a glass of water: all the cooling it has, to begin with. It goes down as the tank does.
      mesh(g, CYL, GLASS, 1.05, 1.55, 1.05, -5.7, 0, -0.9, false);
      const sip = mesh(g, CYL, fixed(WATER), 0.84, 1.3, 0.84, -5.7, 0.1, -0.9, false);
      const units = [[2.9, -0.6], [2.9, 0.9], [-2.9, -0.4], [-2.9, 1.1], [4.7, 1.6]]
        .map(([x, z]) => ({ p: [x, 0, z], s: [1.7, 0.45, 0.9] }));
      return { f: field(g, units, { convert: false }), r: 9, el: 0.5, swing: [0.25, 0.5], foot: [15, 3, 9], fx: {
        fan() { hero.act("fan"); spray(heroAt(0.5), 6, "#f4f1e6", { up: 0.12, out: 0.4, g: -0.3, life: 0.6, grow: 1.5, size: 1.4 }); return heroAt(3); },
        ow() { hero.act("jump"); return heroAt(3.6); },
        hinge() { hero.act("creak"); return heroAt(3); },
        tickle() { hero.act("wiggle"); return heroAt(3); },
        mug() { jump(mug, 0.9, 0.5, 2); return V3(-5.2, 1.9, 1.6); },
        battery() { hero.act("dim"); return heroAt(3); },
      }, water(k) { sip.visible = k > 0.01; sip.scale.y = Math.max(0.02, 1.3 * k); sip.position.y = 0.1 + sip.scale.y / 2; } };
    },
    function bedroom(g) {
      slab(g, 15, 0.4, 15, "#d9c8a6", 0, -0.4, 0);
      slab(g, 15, 7, 0.4, WALL, 0, 0, -7.5);
      slab(g, 0.4, 7, 15, "#e8dfcb", -7.5, 0, 0);
      const win = glow(g, 3.6, 2.6, 0.1, "#cfeaff", -1.5, 3, -7.25);
      const bed = box(g, 4.2, 1.1, 6.6, "#6f8fb8", -5.1, 0, -3.8);
      const pillow = box(g, 3.2, 0.5, 1.5, "#f6f3ea", -5.1, 1.1, -6.1);
      for (const sx of [-1, 1]) slab(g, 0.25, 1.8, 2.4, WOOD, 4.6 + sx * 2, 0, -5.9); // desk legs; the top is the laptop scene
      slab(g, 4, 0.06, 5, "#c9644a", 0.5, 0, 2); // rug
      // a poster over the desk and the cat on the bed. both have opinions about the noise.
      const poster = new THREE.Group();
      poster.position.set(4.6, 5.3, -7.26);
      mesh(poster, BOX, fixed("#2b2a26"), 2.1, 2.7, 0.06, 0, -1.35, 0, false);
      mesh(poster, BOX, new THREE.MeshBasicMaterial({ color: "#ffb347" }), 1.3, 0.5, 0.08, 0, 0.1, 0, false);
      const cat = new THREE.Group(), catHome = V3(-4.6, 1.1, -2.4);
      mesh(cat, BOX, fixed("#3a3934"), 0.95, 0.42, 0.42, 0, 0, 0);
      mesh(cat, BOX, fixed("#3a3934"), 0.4, 0.4, 0.44, 0.5, 0.25, 0);
      mesh(cat, BOX, fixed("#3a3934"), 0.1, 0.5, 0.1, -0.5, 0.3, 0); // tail, unimpressed
      cat.position.copy(catHome);
      g.add(poster, cat);
      // the bathroom sink, moved in under the window: this is where the water comes from
      for (const [w, h, d, c, x, y, z] of [[0.45, 1.5, 0.4, "#f4f1e6", -1.2, 0, -7.02], [1.5, 0.38, 0.95, "#f4f1e6", -1.2, 1.5, -6.82],
        [0.12, 0.42, 0.12, "#97a3af", -1.2, 1.88, -7.16], [0.1, 0.1, 0.36, "#97a3af", -1.2, 2.22, -7.04]]) slab(g, w, h, d, c, x, y, z);
      mesh(g, BOX, fixed(WATER), 1.24, 0.05, 0.68, -1.2, 1.86, -6.8, false);
      const blocked = (x, z) => inRect(x, z, -5.1, -3.8, 5.4, 7.8) || inRect(x, z, 4.6, -5.9, 5.8, 3.8) || inRect(x, z, -0.5, -6.4, 4.4, 1.7);
      const units = near(rackGrid(-6.4, 6.6, -6.2, 6.6, 1.45, [0.95, 2.3, 0.95], blocked), 4.6, 0, -6.1).slice(0, 40);
      return { f: field(g, units, { convert: false, water: [pumpAt([0.5, 0, -6.5], [-1.2, 1.88, -6.8], 0.95)] }), r: 11, el: 0.62, swing: [0.78, 0.42], foot: [15, 7, 15], slot: { p: [4.6, 1.95, -5.9], k: 0.3 }, fx: {
        hum() { ripple(V3(0, 0, 0), 1.6); kick = 1; return V3(0, 1.2, 3); },
        poster() {
          if (!poster.userData.down) {
            poster.userData.down = true;
            play(3.2, (k) => { // falls fast, hangs itself back up later
              const d = Math.pow(Math.min(1, k / 0.12), 2) * (1 - Math.max(0, (k - 0.85) / 0.15));
              poster.position.y = 5.3 - 1.9 * d;
              poster.rotation.z = -0.5 * d;
              if (k >= 1) poster.userData.down = false;
            });
          }
          return V3(4.6, 6.1, -7.2);
        },
        cat() {
          if (!cat.visible) return null; // it already left
          if (!cat.userData.away) {
            cat.userData.away = true;
            play(1.5, (k) => { // off the bed, across the floor and out
              if (k < 0.3) { const u = k / 0.3; cat.position.set(-4.6 + 2.8 * u, 1.1 * (1 - u) + Math.sin(u * Math.PI) * 0.9, -2.4 + 1.6 * u); }
              else { const u = (k - 0.3) / 0.7; cat.position.set(-1.8 + 0.8 * u, Math.abs(Math.sin(u * 14)) * 0.25, -0.8 + 9.6 * u); cat.rotation.y = -Math.PI / 2; }
              if (k < 1) return;
              cat.visible = false;
              play(6, (q) => { if (q >= 1) { cat.position.copy(catHome); cat.rotation.y = 0; cat.visible = true; cat.userData.away = false; } });
            });
          }
          return cat.position; // the caption follows the cat
        },
        bed() { jump(bed, 0.5); jump(pillow, 1); return V3(-5.1, 2.4, -3.8); },
        thump() { wobV += 14; shove(9); return V3(1, 0.6, 5.5); },
        window() { blink([win], "#fffbe0", 4, 0.8); return V3(-1.5, 5.8, -7.2); },
      } };
    },
    function momsHouse(g) {
      slab(g, 26, 0.5, 26, GRASS, 0, -0.5, 0);
      const H = house(g, 0, -2.5, { c: "#f1e8d6" });
      const bedWin = part(g, wavy(new THREE.MeshBasicMaterial({ color: "#ffb347" })), 1.5, 1.2, 0.1, 2.4, 3.2, 1.06, 0, -2.5); // your bedroom window
      bedWin.castShadow = bedWin.receiveShadow = false;
      const shell = asShell(H.parts.concat(bedWin));
      slab(g, 3, 0.06, 9, "#c9c4b6", 0, 0, 6);
      const mom = person(g, "#c9644a", "#a79a8c");
      const trees = [[-10.5, -10.5], [10.5, -10], [-10.5, 4], [10.8, 9.5]];
      for (const [x, z] of trees) tree(g, x, z, 1.5);
      const blocked = (x, z) => inRect(x, z, 0, -2.5, 10.5, 9.5) || inRect(x, z, 0, 6, 4.4, 10) ||
        trees.some(([a, b]) => Math.hypot(x - a, z - b) < 1.6);
      const units = near(rackGrid(-11.6, 11.6, -11.6, 11.6, 1.66, [0.85, 1.9, 0.85], blocked), 0, 0, -2.5);
      // the garden tap on the side of the house, and the tub Mom's hose fills: this is where the water comes from
      slab(g, 0.12, 1.3, 0.12, "#97a3af", 4.1, 0, -3); slab(g, 0.42, 0.1, 0.1, "#97a3af", 4.3, 1.2, -3);
      mesh(g, CYL, fixed("#aab2b9"), 1.5, 0.7, 1.5, 4.95, 0, -3); mesh(g, CYL, fixed(WATER), 1.3, 0.06, 1.3, 4.95, 0.66, -3, false);
      // the bedroom is upstairs, behind the lit window
      return { f: field(g, units, { convert: false, water: [pumpAt([5.05, 0, -0.5], [4.95, 0.7, -3], 0.95)] }), r: 18, el: 0.6, swing: null, shell, foot: [26, 8, 26], slot: { p: [2.3, 3.05, -1.3], k: 0.2 }, fx: {
        mom() { blink(H.wins, "#ffe08a", 1, 2.4); return visit(mom, H.door); },
        lights() { blink(H.wins.concat(bedWin), "#3a3934", 6, 1); return V3(0, 8.8, -2.5); },
      } };
    },
    function garys(g, ctx) {
      slab(g, 50, 0.5, 26, GRASS, 0, -0.5, 0);
      slab(ctx, 50, 0.06, 4, ROAD, 0, 0, 11);
      slab(g, 0.2, 1.2, 21, "#e9e2d0", 0, 0, -2.5); // the fence Gary thought would help
      const H = house(g, 12.5, -3.5, { c: "#bcd6e8", rc: "#59636e" });
      slab(g, 7.6, 0.25, 5, "#eee8da", 16, 0, 5.2);
      const pool = mesh(g, BOX, fixed(WATER), 6.6, 0.12, 4, 16, 0.2, 5.2, false);
      const gary = person(g, "#4f7a55", "#5b4636");
      tree(g, 22.5, -10.5, 1.5); tree(g, 3, -10.8, 1.3);
      const blocked = (x, z) => inRect(x, z, 12.5, -3.5, 10.5, 9.5) || inRect(x, z, 15.1, 5.2, 10.8, 6.4) ||
        Math.hypot(x - 22.5, z + 10.5) < 1.6 || Math.hypot(x - 3, z + 10.8) < 1.6;
      const units = near(rackGrid(1.6, 23.6, -11.6, 7.6, 1.66, [0.85, 1.9, 0.85], blocked), 0, 0, -2.5);
      const water = [pumpAt([10.55, 0, 5.2], [13.7, 0.32, 5.2], 1.45)]; // on the pool
      return { f: field(g, units, { convert: false, water }), r: 27, el: 0.6, swing: null, foot: [50, 8, 26], slot: { p: [-12.5, 0.02, 0], k: 0.96 }, fx: {
        gary() { return visit(gary, H.door); },
        steam() { spray(V3(16, 0.5, 5.2), 9, "#ffffff", { up: 0.1, out: 0.06, g: -0.22, life: 1.3, grow: 2.2, size: 1.6 }); return visit(gary, H.door); },
        splash() { spray(V3(16, 0.5, 5.2), 12, "#d8efff", SPLASH); jump(pool, 0.3, 0.5, 2); return V3(16, 2.6, 5.2); },
      } };
    },
    function neighborhood(g) {
      slab(g, 66, 0.5, 66, GRASS, 0, -0.5, 0);
      for (const z of [-16, 0, 16]) slab(g, 66, 0.06, 3.4, ROAD, 0, 0, z);
      slab(g, 3.4, 0.06, 66, ROAD, 0, 0.01, 0);
      const units = [];
      for (const z of [-24.5, -8, 8, 24.5]) for (let i = 0; i < 8; i++) {
        if (z === -24.5 && i < 3) continue; // Mom's and Gary's lots: the previous territory sits here
        if (z === 8 && i === 7) continue;   // the pond
        const x = -28.5 + i * 7 + (i > 3 ? 8 : 0) - 4;
        units.push({ p: [x, 0, z], s: [3.6, 2.6, 3.2], c: pick(HOUSES), roof: true, rc: pick(ROOFS), dh: 3.4 });
        if (rnd() < 0.7) tree(g, x + 3.2, z + (rnd() - 0.5) * 3, 0.9 + rnd() * 0.5);
      }
      near(units, -24, 0, -24.5);
      // the retention pond, on the one lot nobody built on: the sprinklers were never going to be enough
      mesh(g, CYL, fixed("#d6cfb4"), 8.6, 0.1, 7.6, 26.2, 0, 7.2, false); mesh(g, CYL, fixed(WATER), 7.8, 0.14, 6.8, 26.2, 0, 7.2, false);
      const water = [pumpAt([24.4, 0, 12.4], [25, 0.14, 9.4], 1.9), pumpAt([28.6, 0, 12.2], [27.8, 0.14, 9.2], 1.9)];
      const cars = [[-21, -15.1, "#c9644a"], [-8, 0.9, "#6f8fb8"], [10, -16.9, "#f4f1e6"], [19, 15.1, "#e3c44a"], [-27, 16.9, "#3a3934"], [26, -0.9, "#7fae5e"]]
        .map(([x, z, c]) => car(g, x, z, c));
      const f = field(g, units, { water });
      const alarm = (c) => { blink([c.body], "#ff7a1a", 7, 1.5); jump(c.parts, 0.35, 1.5, 9); tapRing(V3(c.x, 0.1, c.z), Y, 0.07, 0xff7a1a); };
      return { f, r: 46, el: 0.62, swing: null, foot: [66, 5, 66], slot: { p: [-24, 0.02, -24.5], k: 0.36 }, fx: {
        alarm() { const c = any(cars); alarm(c); return V3(c.x, 2.4, c.z); },
        alarms() { cars.forEach(alarm); return V3(cars[1].x, 2.4, cars[1].z); },
        house() { const u = spare(units, f); return here(u.p[0], u.p[2], 6); },
        sprinklers() {
          let p = null;
          for (let i = 0; i < 6; i++) {
            const u = spare(units, f);
            p = V3(u.p[0] + 2.7, 0.1, u.p[2] + 2.3);
            spray(p, 5, "#d8efff", { up: 0.3, out: 0.12, g: 1.5, life: 0.8 });
          }
          return p.setY(2.6);
        },
      } };
    },
    function town(g) {
      slab(g, 96, 0.5, 96, "#9d998f", 0, -0.5, 0);
      const units = [], tower = [];
      for (let bx = 0; bx < 8; bx++) for (let bz = 0; bz < 8; bz++) {
        const x = -38.5 + bx * 11, z = -38.5 + bz * 11;
        if (bx < 3 && bz < 3) continue; // the residential corner: the neighbourhood sits here
        slab(g, 9.4, 0.12, 9.4, "#cbc5b6", x, 0, z);
        if ((bx === 3 && bz === 4) || (bx === 6 && bz === 1)) { // parks
          slab(g, 9, 0.1, 9, GRASS, x, 0.1, z);
          for (let k = 0; k < 4; k++) tree(g, x + (rnd() - 0.5) * 6, z + (rnd() - 0.5) * 6, 1.4);
          continue;
        }
        if (bx === 7 && bz === 3) { // the water tower. the AI has plans for it.
          for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tower.push(box(g, 0.3, 7, 0.3, "#8c8f93", x + dx * 1.3, 0, z + dz * 1.3));
          tower.push(cyl(g, 4.2, 2.6, "#d7dde2", x, 7, z));
          continue;
        }
        const central = Math.hypot(bx - 3.5, bz - 3.5) < 2.2;
        for (const sx of [-1, 1]) {
          const h = central ? 6 + rnd() * 9 : 2.2 + rnd() * 3.5;
          units.push({ p: [x + sx * 2.35, 0.12, z], s: [3.9, h, 7.4 + rnd()], c: pick(TOWN), dh: h + 0.6 });
        }
      }
      near(units, -27.5, 0, -27.5);
      // a traffic light at every crossroads, all on one switch
      const lights = wavy(new THREE.MeshBasicMaterial({ color: "#49c46b" })), crossings = [];
      for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (!(i < 2 && j < 2)) crossings.push([-33 + i * 11, -33 + j * 11]);
      const tl = inst(g, BOX, lights, crossings.length, false);
      crossings.forEach(([x, z], i) => tl.setMatrixAt(i, _m.makeTranslation(x, 2.2, z).multiply(_s.makeScale(1.1, 1.1, 1.1))));
      const water = [pumpAt([35.3, 0.12, -2.9], [37.4, 9.6, -4.9], 2.5), pumpAt([41.7, 0.12, -8.1], [39.6, 9.6, -6.1], 2.5)]; // up and over into the water tower
      const f = field(g, units, { water });
      return { f, r: 66, el: 0.62, swing: null, foot: [96, 16, 96], slot: { p: [-27.5, 0.02, -27.5], k: 31.4 / 66 }, fx: {
        tower() { jump(tower, 1.8, 0.6, 2); spray(V3(38.5, 9.8, -5.5), 10, "#d8efff", SPLASH); return V3(38.5, 12, -5.5); },
        building() { const u = spare(units, f); return here(u.p[0], u.p[2], u.s[1] + 2); },
        lights() { cycle(lights, ["#e2401c", "#ffb347", "#49c46b", "#e2401c", "#ffb347"], 1.6); return V3(0, 5, 0); },
        honk() { cycle(lights, ["#e2401c"], 1.3); const c = any(crossings); return here(c[0], c[1], 4.5); },
      } };
    },
    function county(g) {
      const N = 13, P = 9;
      slab(g, N * P + 4, 0.6, N * P + 4, "#8a9a6a", 0, -0.6, 0);
      const units = [], river = [], cows = [];
      let tractor = null;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = (i - 6) * P, z = (j - 6) * P;
        if (i <= 2 && j >= 8 && j <= 10) continue; // the town covers this 3x3 patch
        if (Math.abs(i - (4.2 + j * 0.42 + Math.sin(j * 0.9))) < 0.62) { // the river
          mesh(g, BOX, fixed(WATER), P * 0.96, 0.25, P * 0.96, x, 0, z, false);
          river.push([x, z]);
          continue;
        }
        const pasture = (i === 10 && j === 2) || (i === 2 && j === 3) || (i === 10 && j === 10);
        if (pasture) { // never built on. the cows have been notified.
          slab(g, P * 0.94, 0.5, P * 0.94, "#9cc27a", x, 0, z);
          cows.push(cow(g, x + 1.6, 0.5, z - 1.9, -1));
          if (j !== 2) cows.push(cow(g, x - 1.8, 0.5, z + 1.7));
          else tractor = { p: V3(x - 1.6, 5.4, z + 1.8), pipe: V3(x - 0.4, 3, z + 1.8), parts: [
            box(g, 3.2, 1.3, 1.7, "#c9442e", x - 1.6, 1.2, z + 1.8), box(g, 1.5, 1.4, 1.6, "#8f2f20", x - 2.3, 2.5, z + 1.8),
            box(g, 1.7, 1.7, 0.45, "#2b2a26", x - 2.4, 0.5, z + 2.75), box(g, 1.7, 1.7, 0.45, "#2b2a26", x - 2.4, 0.5, z + 0.85),
            box(g, 1, 1, 0.4, "#2b2a26", x - 0.5, 0.5, z + 2.7), box(g, 1, 1, 0.4, "#2b2a26", x - 0.5, 0.5, z + 0.9),
          ] };
          continue;
        }
        const forest = rnd() < 0.14;
        units.push({ p: [x, 0, z], s: [P * 0.94, forest ? 1.1 : 0.4 + rnd() * 0.3, P * 0.94],
          c: forest ? "#5f9a55" : pick(FIELDS), dh: 1.3 });
      }
      slab(g, P * 2.94, 0.5, P * 2.94, "#9d998f", -5 * P, 0, 3 * P);
      near(units, -5 * P, 0, 3 * P);
      // pumps along the river, each on a pad at the bank
      const water = river.filter((r, k) => k % 3 === 1).map(([x, z]) => pumpAt([x - P * 0.2, 0.25, z], [x + P * 0.3, 0.25, z], P * 0.38));
      const f = field(g, units, { water });
      return { f, r: 82, el: 0.66, swing: null, foot: [121, 3, 121], slot: { p: [-5 * P, 0.5, 3 * P], k: P * 2.94 / 96 }, fx: {
        moo() { const c = any(cows); jump(c.parts, 2.6, 0.55); return c.p.clone(); },
        tractor() { jump(tractor.parts, 0.5, 1, 6); spray(tractor.pipe, 6, "#8a8676", { up: 0.1, out: 0.03, g: -0.2, life: 1.1, grow: 2, size: 1.5 }); return tractor.p.clone(); },
        rustle() { const u = spare(units, f), p = V3(u.p[0], 0, u.p[2]); ripple(p, 0.9); return here(p.x, p.z, 4); },
        town() { return here(-5 * P, 3 * P, 5); },
        fish() { const [x, z] = any(river); spray(V3(x, 0.3, z), 8, "#d8efff", SPLASH); return V3(x, 4, z); },
      } };
    },
    function ohio(g, ctx) {
      const P = 8;
      slab(ctx, 104, 0.6, 96, "#ddd7c6", 0, -0.6, 4);               // the neighbouring states, for now
      mesh(ctx, BOX, fixed(WATER), 56, 0.3, 26, 8, 0, -41, false);  // Lake Erie
      const sx = (7.5 - 4.5) * P, sz = (2.5 - 4) * P;
      slab(g, P * 1.93, 1.1, P * 1.93, "#8a9a6a", sx, 0, sz);       // the county: a 2x2 patch
      const units = tiles(cellsOf(OHIO).filter(([i, j]) => !((i === 7 || i === 8) && (j === 2 || j === 3))), 10, 9, P, () => pick(FIELDS));
      near(units, sx, 0, sz);
      // pumps standing in Lake Erie, along the shore (they belong to the lake: when Ohio is a speck on the globe, both go)
      const water = [[-4, -30.2], [4, -30.2], [12, -30.2], [24, -38], [-16, -38]].map(([x, z]) => pumpAt([x, 0.3, z - 0.6], [x, 0.3, z - 5], 3.1, 1.2));
      const f = field(g, units, { water, waterIn: ctx });
      return { f, r: 58, el: 0.85, swing: [0, 0.4], foot: [104, 3, 104], slot: { p: [sx, 1.1, sz], k: P * 1.93 / 121 }, fx: {
        oh() { return here(-24, 4, 4); },
        io() { return here(24, 6, 4); },
        cleveland() { return here(20, -30, 4); },
        michigan() { return here(-30, -41, 4); },
        rustle() { const u = spare(units, f), p = V3(u.p[0], 0, u.p[2]); ripple(p, 0.9); return here(p.x, p.z, 4); },
        lake() { spray(V3(8, 0.4, -40), 12, "#d8efff", SPLASH); return V3(8, 4, -40); },
      } };
    },
    function usa(g) {
      ball(g, R - 0.05, fixed(WATER));
      const w = worldLand();
      field(g, w.na.concat(w.rest), { bare: true });      // the rest of the world, minding its own business
      const units = byDir(usaUnits(false), OHIO_DIR);
      const top = OHIO_DIR.clone().multiplyScalar(R + 0.4); // Ohio sits on the globe as a tiny plate
      const colors = ["#e2401c", "#ffffff", "#3b7be0"];
      return { f: field(g, units, { water: SEA_USA }), r: 4.6, el: 0.42, swing: [-97 * RAD, 0.14], T: USA_DIR.clone().multiplyScalar(R),
        globe: true, slot: { p: [top.x, top.y, top.z], k: 0.0092, b: frame(OHIO_DIR) }, fx: {
          eagle: geo(44, -110), dc: geo(38.9, -77), texas: geo(31, -99),
          florida: geo(27.5, -81.5, (p) => spray(p, 7, "#ff7ab8", { up: 0.3, out: 0.18, g: 1.2, life: 0.7 })),
          usa() { // fireworks, coast to coast
            [[41, -112], [36, -97], [40, -80]].forEach(([la, lo], i) => setTimeout(() =>
              spray(spot(la, lo, 1.3), 14, colors[i], { round: true, out: 0.26, g: 0.5, life: 0.9, size: 1.1 }), i * 150));
            return spot(38, -97, 1.7);
          },
        } };
    },
    function northAmerica(g) {
      ball(g, R - 0.05, fixed(WATER));
      const w = worldLand();
      field(g, byDir(usaUnits(true), OHIO_DIR), { water: SEA_USA }).full(); // (in the order it was built in, so its power plant stays where it was)
      field(g, w.rest, { bare: true });
      return { f: field(g, byDir(w.na, USA_DIR), { water: SEA_NA }), r: 8.5, el: 0.5, swing: [NA_AZ, 0.2], T: NA_DIR.clone().multiplyScalar(R * 0.72), globe: true, fx: {
        canada: geo(58, -105), moose: geo(62, -125), mexico: geo(23, -102), greenland: geo(72, -40),
        syrup: geo(50, -75, (p) => spray(p, 7, "#c9813a", { up: 0.25, out: 0.12, g: 1.3, life: 0.8 })),
        goose: geo(52, -96, (p) => spray(p, 8, "#ffffff", { up: 0.3, out: 0.2, g: 0.9, life: 0.8 })),
      } };
    },
    function continents(g) {
      ball(g, R - 0.05, fixed(WATER));
      const w = worldLand();
      field(g, byDir(usaUnits(true), OHIO_DIR), { water: SEA_USA }).full();
      field(g, byDir(w.na, USA_DIR), { water: SEA_NA }).full();
      return { f: field(g, byDir(w.rest, NA_DIR), { water: SEA_WORLD }), r: 15, el: 0.35, swing: null, globe: true, fx: {
        france: geo(47, 2), germany: geo(51, 10), uk: geo(54, -2), penguins: geo(-78, 30), un: geo(41, -74),
        italy: geo(42.5, 12.5), australia: geo(-25, 134), brazil: geo(-10, -52),
      } };
    },
    function oceans(g) {
      ball(g, R - 0.1, fixed("#17406e"));
      const w = worldLand();
      field(g, byDir(usaUnits(true), OHIO_DIR), { water: SEA_USA }).full();
      field(g, byDir(w.na, USA_DIR), { water: SEA_NA }).full();
      field(g, byDir(w.rest, NA_DIR), { water: SEA_WORLD }).full();
      byDir(w.sea, dirOf(10, -140)).forEach((u) => { u.c = pick([WATER, "#4f9be0", "#66b1ee"]); u.s[1] = 0.22; u.dh = 0.4; });
      return { f: field(g, w.sea, { water: SEA_DEEP }), r: 15, el: 0.3, swing: null, globe: true, fx: {
        sea() { // something surfaces, somewhere you can see it
          for (let i = 0; i < 14; i++) {
            const u = any(w.sea), p = V3(u.p[0], u.p[1], u.p[2]).setLength(R + 0.5);
            if (_r.copy(p).normalize().dot(_up.copy(camera.position).normalize()) < 0.5) continue;
            spray(p, 10, "#d8efff", { up: 0.5, out: 0.08, g: 1.5, life: 0.85 });
            tapRing(p, _up.copy(p).normalize(), 0.1, 0xffffff);
            return p.setLength(R + 1.5);
          }
          return null;
        },
      } };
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
      field(g, crust, { convert: false, bare: true }).full();
      towers.sort((a, b) => a.k - b.k);
      return { f: field(g, towers, { convert: false }), r: 17, el: 0.3, swing: null, globe: true, ball: 11.6, fx: {
        hum() { const p = V3(0, 0, 0).copy(camera.position).setLength(11.6); ripple(p, 1.7); kick = 1; return p.setLength(12.6); },
        moon() { if (moonK < 0.9 || !clearView(moon.position)) return null; moonShy = 1; return moon.position; }, // the caption follows it
      } };
    },
  ];

  function make(stage) {
    seed = 1000 + stage * 77;
    building = stage;
    const g = new THREE.Group(), ctx = new THREE.Group();
    g.add(ctx);
    const S = BUILD[stage](g, ctx);
    S.g = g; S.ctx = ctx; S.stage = stage; S.child = null;
    S.T = S.T || new THREE.Vector3();
    SLOT[stage] = S.slot || null;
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

  // ---------- your laptop, and where its desk is in the world ----------
  // The laptop (hero.js) sits on the desk where everything started, until the first expansion: then it
  // jumps down to the floor (line.js) and is not drawn up here again.
  const SLOT = {}; // where each territory puts the one before it
  const slotOf = (stage) => (stage in SLOT ? SLOT[stage] : make(stage).slot || null);
  const hero = makeLaptop(THREE);
  scene.add(hero.group);
  const DOCK0 = new THREE.Vector3(0, 0, 0.4), PLUG0 = new THREE.Vector3(-3.3, 0.42, -3.2);
  // the laptop's place on the desk and the charger, in the current territory's coordinates
  const dock = { p: DOCK0.clone(), q: new THREE.Quaternion(), k: 1 }, plug = PLUG0.clone();
  const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _p3 = new THREE.Vector3(), _s3 = new THREE.Vector3();
  const _up = V3(0, 1, 0), _r = V3(0, 0, 0), _e = new THREE.Euler();
  function carry(slot) { // step them up into the next territory
    if (!slot) return;
    _q4.identity();
    if (slot.b) _q4.setFromRotationMatrix(slot.b);
    _m4.compose(_p3.set(slot.p[0], slot.p[1], slot.p[2]), _q4, _s3.setScalar(slot.k));
    dock.p.applyMatrix4(_m4); plug.applyMatrix4(_m4);
    dock.q.premultiply(_q4); dock.k *= slot.k;
  }
  const heroAt = (h) => V3(0, h, 0).applyQuaternion(dock.q).multiplyScalar(dock.k).add(dock.p); // a point h above the laptop's base
  let overCanvas = false;
  const pointer = { x: -1e4, y: -1e4 };
  window.addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; });
  canvas.addEventListener("pointerenter", () => { overCanvas = true; });
  canvas.addEventListener("pointerleave", () => { overCanvas = false; });

  // ---------- the territory is the thing you click ----------
  // Whatever is on screen is the button: the laptop, the room, the house, Ohio, the planet. A click
  // anywhere on it counts. Several small things answer each click at once:
  //   press     it squashes under the cursor the moment the button goes down, and pops on release
  //   ripple    a ring spreads over the ground and everything hops as it passes (see "shockwaves")
  //   sparks    fly from the exact thing under the cursor
  //   shove     the view takes a tiny knock, which grows if you click fast
  const caster = new THREE.Raycaster(), ndc = new THREE.Vector2(), hitBox = new THREE.Box3();
  const hitBall = new THREE.Sphere(new THREE.Vector3(), 10), hitP = new THREE.Vector3();
  function hitAt(x, y) {
    if (!cur) return false;
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    caster.setFromCamera(ndc, camera);
    if (cur.globe) { hitBall.radius = cur.ball || R; return !!caster.ray.intersectSphere(hitBall, hitP); }
    const f = cur.foot;
    hitBox.min.set(-f[0] / 2, -0.6, -f[2] / 2); hitBox.max.set(f[0] / 2, f[1], f[2] / 2);
    return !!caster.ray.intersectBox(hitBox, hitP);
  }
  let vr = 10; // the radius the view frames right now, so effects are the same size on screen at every scale
  let wob = 0, wobV = 0, pressed = false; // the jiggle: a damped spring, pushed down while the button is held
  let shX = 0, shY = 0, shVX = 0, shVY = 0; // the knock, in pixels
  function shove(px) {
    if (calm) return;
    const a = Math.random() * 6.283;
    shVX += Math.cos(a) * px * 30; shVY += Math.sin(a) * px * 30;
  }
  const TAP = new THREE.RingGeometry(0.78, 1, 56);
  TAP.rotateX(-Math.PI / 2);
  // rings stop at the edge of the ground instead of hanging in the air beyond it
  const EDGE = [new THREE.Plane(V3(-1, 0, 0), 1e9), new THREE.Plane(V3(1, 0, 0), 1e9), new THREE.Plane(V3(0, 0, -1), 1e9), new THREE.Plane(V3(0, 0, 1), 1e9)];
  const taps = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(TAP, new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0, side: THREE.DoubleSide, depthTest: false, depthWrite: false, clippingPlanes: EDGE }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 4;
    scene.add(m);
    taps.push({ m, t: 1, size: 0.3 });
  }
  function tapRing(p, n, size = 0.3, color = 0xffb347) { // a ring that spreads over the ground from p
    const tap = taps.find((r) => r.t >= 1) || taps[0];
    tap.t = 0; tap.size = size;
    tap.m.material.color.set(color);
    tap.m.position.copy(p).addScaledVector(n, vr * 0.012);
    tap.m.quaternion.setFromUnitVectors(Y, n);
  }
  const waves = Array.from({ length: WAVES }, () => ({ t: 9, s: 0 }));
  function ripple(p, s) { // start a shockwave at p, s times the usual strength
    let wi = 0;
    waves.forEach((w, i) => { if (w.t > waves[wi].t) wi = i; }); // reuse the oldest
    waves[wi].t = 0; waves[wi].s = calm ? s * 0.4 : s;
    if (cur.globe) { _r.copy(p).setLength(R); wave.uTap.value[wi].set(_r.x, _r.y, _r.z, 0); }
    else wave.uTap.value[wi].set(p.x, 0, p.z, 0);
  }
  function stepWaves(dt) {
    wave.uGlobe.value = cur.globe ? 1 : 0;
    wave.uWide.value = vr * 0.13;
    const f = cur.foot, hx = cur.globe ? 1e9 : f[0] * 0.5, hz = cur.globe ? 1e9 : f[2] * 0.5;
    EDGE[0].constant = EDGE[1].constant = hx; EDGE[2].constant = EDGE[3].constant = hz;
    waves.forEach((w, i) => {
      w.t += dt;
      const k = w.t / 0.9, u = wave.uTap.value[i], fade = k < 1 ? Math.pow(1 - k, 1.3) : 0;
      u.w = vr * 1.6 * w.t; // slow enough to watch it cross
      wave.uAmp.value[i] = vr * (cur.globe ? 0.032 : 0.05) * w.s * Math.min(1, w.t / 0.04) * fade;
      // the front itself, as a thin ring on the ground, so you can see what everything is hopping on
      const m = fronts[i];
      m.visible = fade > 0 && w.s > 0;
      if (!m.visible) return;
      m.material.opacity = 0.3 * fade * Math.min(1.3, w.s); // faint: fast clicking should not paint the ground orange
      if (cur.globe) { // a circle drawn on the sphere, that far around from where it started
        const th = 2 * Math.asin(Math.min(1, u.w / (2 * R))), rr = cur.ball || R + 0.45;
        _r.set(u.x, u.y, u.z).normalize();
        m.position.copy(_r).multiplyScalar(rr * Math.cos(th));
        m.quaternion.setFromUnitVectors(Y, _r);
        m.scale.setScalar(Math.max(0.001, rr * Math.sin(th)));
      } else {
        m.position.set(u.x, vr * 0.004, u.z);
        m.quaternion.identity();
        m.scale.setScalar(Math.max(0.001, u.w));
      }
    });
  }
  const tapN = new THREE.Vector3(), sparkP = new THREE.Vector3(), hits = [];
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }; // nobody hiding indoors counts
  // You clicked at (x, y) on the page; with no position, the middle of the territory.
  // hot: 0..1, how fast you have been clicking. popped: the press already squashed it, so this is the release.
  function thump(x, y, hot = 0, popped = false) {
    const on = x !== undefined && hitAt(x, y), ray = caster.ray;
    hits.length = 0;
    if (on) caster.intersectObjects([cur.g, hero.group], true, hits); // the exact thing under the cursor
    const hit = hits.find((h) => shown(h.object)), exact = !!hit;
    if (cur.globe) {
      if (!on) hitP.copy(camera.position).setLength(cur.ball || R); // the side facing you
      tapN.copy(hitP).normalize();
      sparkP.copy(exact ? hit.point : hitP);
    } else {
      if (exact) hitP.copy(hit.point);
      else if (on && ray.direction.y < -1e-6) hitP.copy(ray.origin).addScaledVector(ray.direction, -ray.origin.y / ray.direction.y); // down to the ground
      else if (!on) hitP.set(0, 0, 0);
      sparkP.copy(exact ? hit.point : hitP.setY(0));
      const f = cur.foot;
      hitP.set(Math.max(-f[0] / 2, Math.min(f[0] / 2, hitP.x)), 0, Math.max(-f[2] / 2, Math.min(f[2] / 2, hitP.z)));
      tapN.set(0, 1, 0);
    }
    tapRing(hitP, tapN, 0.3 * (1 + 0.5 * hot));
    ripple(hitP, 1 + 0.8 * hot);
    sparkP.addScaledVector(tapN, vr * 0.01);
    spray(sparkP, 4 + Math.round(4 * hot), surging ? 0xffd54a : 0xffb347, { up: 0.75, out: 0.3 });
    spray(sparkP, 2 + Math.round(3 * hot), surging ? 0xffffff : 0xfff1c9, { up: 1, out: 0.22, size: 0.7 });
    if (popped) wobV = Math.min(wobV, 0) - (8 + 5 * hot); // let go: it springs up past its resting height
    else wobV = Math.min(18, wobV + 8 + 4 * hot);         // no press to release (keyboard): squash, then rebound
    shove(1.2 + 7 * hot * hot);
    hero.poke(); line.pet.poke();
  }

  // ---------- feeding ----------
  // Food is dragged from the pad on the line into the laptop's mouth (line.js does the carrying).
  function gulp() { // it has swallowed something, and the whole place feels it
    if (!cur) return;
    const p = line.away() ? cam.T : heroAt(0.2); // from the laptop while it is on its desk; from the middle of the place once it is down on the floor
    hero.gulp(0.5); line.pet.gulp(0.5);
    upAt(p, tapN);
    hitP.copy(p);
    if (!cur.globe) hitP.y = 0;
    tapRing(hitP, tapN, 0.5, 0xffd54a);
    ripple(hitP, 1.8);
    spray(sparkP.copy(p).addScaledVector(tapN, vr * 0.02), 14, 0xffd54a, { up: 1.1, out: 0.45 });
    wobV = Math.min(18, wobV + 12);
    kick = 1;
    shove(6);
  }
  // Where on the canvas (x from the left, y up from the bottom) one of the working racks is: work flies
  // from them down to the printers. With nothing new built here yet, it comes from the place you already filled.
  // The rack it comes from hops as it sends it, so you can see which one did the work.
  const rackP = V3(0, 0, 0), hops = []; // hops: { f, i, t, amp } racks in mid-hop
  const utils = { power: 1, level: 1 }; // what the page says about power and water (Scene3D.utilities)
  let shownLevel = 1, spun = 0;

  function rackOnScreen(out) {
    const cw = canvas.clientWidth || 1, ch = canvas.clientHeight || 1, f = cur.f;
    for (let i = 0; i < 5; i++) {
      let unit = -1;
      if (i < 4 && f.k > 0) {
        unit = Math.floor(Math.random() * f.k);
        if (!f.rack(unit)) continue; // (a power or a water unit: work does not come from those)
        const u = f.units[unit];
        rackP.set(u.p[0], u.p[1], u.p[2]);
        if (!cur.globe) rackP.y += u.dh || u.s[1];
      } else rackP.copy(f.k > 0 || cur.stage === 0 ? cam.T : plug);
      if (!clearView(rackP)) continue;
      P.copy(rackP).project(camera);
      if (P.z > 1 || Math.abs(P.x) > 0.98 || Math.abs(P.y) > 0.98) continue;
      out.x = (P.x * 0.5 + 0.5) * cw; out.y = (P.y * 0.5 + 0.5) * ch;
      if (unit >= 0 && !hops.some((h) => h.f === f && h.i === unit) && hops.length < 24) {
        // high enough to see even when the rack is a few pixels tall: at least seven pixels, at most twice its height
        const u = f.units[unit], tall = u.dh || u.s[1], depth = Math.max(1e-6, V.copy(rackP).sub(camera.position).dot(cF));
        hops.push({ f, i: unit, t: 0, amp: Math.max(0.55, Math.min(2, (7 * perPxAt(depth)) / tall)) });
      }
      return true;
    }
    return false;
  }
  function stepHops(dt) {
    for (let n = hops.length - 1; n >= 0; n--) {
      const h = hops[n];
      h.t += dt / 0.36;
      if (h.t >= 1 || h.i >= h.f.k) { h.f.bump(h.i, 0, 0); hops.splice(n, 1); continue; }
      // crouch, spring up tall, land
      h.f.bump(h.i, h.amp * Math.sin(Math.PI * Math.max(0, (h.t - 0.14) / 0.86)), 0.3 * Math.sin(2 * Math.PI * Math.min(1, h.t * 1.15)) * (1 - h.t));
    }
  }

  // ---------- bits: sparks, droplets, steam, fireworks ----------
  const BITS = 260;
  const bitMesh = new THREE.InstancedMesh(BOX, new THREE.MeshBasicMaterial({ color: 0xffffff }), BITS);
  bitMesh.frustumCulled = false;
  for (let i = 0; i < BITS; i++) { bitMesh.setMatrixAt(i, ZERO); bitMesh.setColorAt(i, _c.set(0xffffff)); }
  scene.add(bitMesh);
  const bits = Array.from({ length: BITS }, () => ({ p: V3(0, 0, 0), v: V3(0, 0, 0), t: 1, life: 1, s: 0, g: 0, grow: 0, r: 0 }));
  let bitI = 0, bitsLive = false;
  const upAt = (p, out) => (cur && cur.globe ? out.copy(p).normalize() : out.set(0, 1, 0));
  // Throw n bits from p. Speeds and sizes are in view-radii, so a burst looks the same at every scale.
  //   up, out: launch speed away from the ground and sideways;  g: gravity (negative floats upward)
  //   grow: above 0 for puffs that swell and fade;  round: fly in every direction, like a firework
  function spray(p, n, color, o = {}) {
    const { up = 0.9, out = 0.5, g = 3.2, life = 0.6, size = 1, grow = 0, round = false } = o;
    upAt(p, _up);
    _c.set(color);
    for (let i = 0; i < n; i++) {
      const b = bits[bitI];
      bitMesh.setColorAt(bitI, _c);
      bitI = (bitI + 1) % BITS;
      _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      if (!round) _r.addScaledVector(_up, -_r.dot(_up)).normalize();
      b.p.copy(p);
      b.v.copy(_r).multiplyScalar(vr * out * (0.4 + 1.1 * Math.random()));
      if (!round) b.v.addScaledVector(_up, vr * up * (0.6 + 0.8 * Math.random()));
      b.t = 0; b.life = life * (0.7 + 0.6 * Math.random());
      b.s = vr * 0.011 * size * (0.7 + 0.6 * Math.random());
      b.g = vr * g; b.grow = grow; b.r = Math.random() * 6;
    }
    bitMesh.instanceColor.needsUpdate = true;
    bitsLive = true;
  }
  function stepBits(dt) {
    if (!bitsLive) return;
    bitsLive = false;
    for (let i = 0; i < BITS; i++) {
      const b = bits[i];
      if (b.t >= 1) continue;
      b.t += dt / b.life;
      if (b.t >= 1) { bitMesh.setMatrixAt(i, ZERO); continue; }
      bitsLive = true;
      upAt(b.p, _up);
      b.v.addScaledVector(_up, -b.g * dt);
      b.p.addScaledVector(b.v, dt);
      if (!cur.globe && !b.grow && b.p.y < 0 && b.v.y < 0) { b.p.y = 0; b.v.y *= -0.4; b.v.x *= 0.6; b.v.z *= 0.6; } // bounce off the ground
      const k = b.grow ? (1 + b.grow * b.t) * (1 - b.t) : b.t < 0.6 ? 1 : (1 - b.t) / 0.4;
      _q4.setFromEuler(_e.set(b.r + b.t * 7, b.r * 2 + b.t * 5, 0));
      bitMesh.setMatrixAt(i, _m4.compose(b.p, _q4, _s3.setScalar(Math.max(1e-5, b.s * k))));
    }
    bitMesh.instanceMatrix.needsUpdate = true;
  }
  function clearBits() {
    for (let i = 0; i < BITS; i++) { bits[i].t = 1; bitMesh.setMatrixAt(i, ZERO); }
    bitMesh.instanceMatrix.needsUpdate = true;
    for (const tap of taps) tap.t = 1;
    for (const w of waves) w.t = 9;
  }

  // ---------- the Moon ----------
  // It shows up once you own a whole planet. It would rather not be involved.
  const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: "#d9d5c8", flatShading: true }));
  moon.visible = false;
  scene.add(moon);
  let moonA = 2.4, moonK = 0, moonShy = 0;
  // can the camera see this point, or is the planet in the way?
  function clearView(p) {
    if (!cur.globe) return true;
    const rr = cur.ball || R;
    V.copy(p).sub(camera.position);
    const t = -camera.position.dot(V) / V.lengthSq();
    return t <= 0 || t >= 1 || _p3.copy(camera.position).addScaledVector(V, t).lengthSq() > rr * rr;
  }

  // ---------- captions pinned to things in the scene ----------
  const pins = [];
  function placePin(pn) {
    const cw = canvas.clientWidth || 1, ch = canvas.clientHeight || 1;
    let x, y;
    if (pn.at) ({ x, y } = pn.at()); // something on the line: it says where it is on the canvas itself
    else {
      P.copy(pn.p).project(camera);
      x = Math.max(inset.l + 90, Math.min(cw - inset.r - 90, (P.x * 0.5 + 0.5) * cw)); y = Math.max(inset.t + 44, (-P.y * 0.5 + 0.5) * ch);
    }
    pn.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }

  // ---------- the line ----------
  const line = makeLine(canvas, {
    sold: (d) => window.dispatchEvent(new CustomEvent("linesold", { detail: d })),        // something reached the internet (the page writes what it fetched into d.price)
    item: (art) => (typeof itemFor === "function" ? itemFor(art) : null),                 // what a copy of that thing has come out as
    buy: (at) => { const d = { x: at.x, y: at.y, ok: false }; window.dispatchEvent(new CustomEvent("feedbuy", { detail: d })); return d.ok; }, // food was picked up out of the bay: the page pays, and says whether it could
    eat: () => window.dispatchEvent(new CustomEvent("feedeat")),                          // food went down its throat
    hint: (why) => window.dispatchEvent(new CustomEvent("feedhint", { detail: { why } })), // food was poked, not dragged, or is not ready
    give: (id) => window.dispatchEvent(new CustomEvent("feedgive", { detail: { id } })),   // food was dropped on that printer, and has gone into it
    say: (why) => window.dispatchEvent(new CustomEvent("laptopsays", { detail: { why } })), // the laptop has something to say about its food
  });
  const env = { cw: 1, ch: 1, rect: null, inset: null, lead: 0, stage: 0, zt: 1, pointer: null, mouth: { x: 0, y: 0 }, heroPx: 22, rack: rackOnScreen };

  // the charger cable: a ribbon that always faces the camera, from the laptop to the plug
  const CABLE_N = 22;
  const cableGeo = new THREE.BufferGeometry();
  const cablePos = new Float32Array((CABLE_N + 1) * 6);
  cableGeo.setAttribute("position", new THREE.BufferAttribute(cablePos, 3));
  {
    const idx = [];
    for (let i = 0; i < CABLE_N; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    cableGeo.setIndex(idx);
  }
  const cable = new THREE.Mesh(cableGeo, new THREE.MeshBasicMaterial({ color: 0x1d1c18, side: THREE.DoubleSide }));
  cable.frustumCulled = false;
  const plugDot = new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color: 0xe2401c })); // the light on its charger
  plugDot.renderOrder = 5;
  scene.add(cable, plugDot);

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
  const fronts = waves.map(() => { // one thin ring per shockwave (see stepWaves)
    const m = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: EDGE }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 3;
    scene.add(m);
    return m;
  });
  let surging = false, surgeK = 0, ringClock = 0;
  const skyBase = new THREE.Color(), skyHot = new THREE.Color("#ffe9a6"), skyNow = new THREE.Color(), axis = new THREE.Vector3();

  // ---------- staging, camera, moods ----------
  let cur = null, angle = 0.6, phase = 0, kick = 0, mood = "", wantFill = 0, shownFill = 0, tr = null;
  let posed = false; // has the current territory been drawn at least once? (otherwise there is no view to zoom out from)
  // last camera pose (before the little vertical lift), in the current scene's coordinates
  const cam = { T: new THREE.Vector3(), dir: new THREE.Vector3(0, 0.5, 1).normalize(), d: 30, up: new THREE.Vector3(0, 1, 0) };

  // drag to look around: left/right orbits, up/down tilts. The slow auto-orbit pauses while you hold.
  // A press that barely moves is a click; a click on the territory puts it to work.
  let azOff = 0, elOff = 0, held = false, dragging = false, lastX = 0, lastY = 0, downX = 0, downY = 0;
  const clampEl = (el) => Math.max(0.06, Math.min(1.5, el));
  // A press can land on the world (click it, or drag to look around), on the food (drag it to the laptop),
  // or on some other part of the line (a click there makes a copy too).
  let mode = "", picked = null, lookedAt = false;
  canvas.addEventListener("pointerdown", (e) => {
    held = true; dragging = false; downX = e.clientX; downY = e.clientY;
    picked = line.pick(e.clientX, e.clientY);
    mode = !picked ? "world" : picked.what !== "food" ? "line" : line.grab(e.clientX, e.clientY) ? "food" : "";
    pressed = mode === "world" && hitAt(e.clientX, e.clientY); // it gives under the cursor straight away, before you let go
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!held || !cur) return;
    if (mode === "food") { line.dragTo(e.clientX, e.clientY); return; }
    if (mode !== "world") return;
    if (!dragging) {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6) return;
      dragging = true; pressed = false; lastX = e.clientX; lastY = e.clientY;
      canvas.classList.add("dragging");
      return;
    }
    azOff -= (e.clientX - lastX) * 0.008;
    elOff = clampEl(cur.el + elOff + (e.clientY - lastY) * 0.006) - cur.el;
    lastX = e.clientX; lastY = e.clientY;
  });
  const letGo = () => { held = dragging = pressed = false; mode = ""; picked = null; canvas.classList.remove("dragging"); };
  canvas.addEventListener("pointerup", (e) => {
    const tap = Math.hypot(e.clientX - downX, e.clientY - downY) < 6, detail = { x: e.clientX, y: e.clientY, pressed, art: (picked && picked.art) || "" };
    if (mode === "food") line.drop(e.clientX, e.clientY);
    else if (held && mode === "line" && tap) window.dispatchEvent(new CustomEvent("aiprompt", { detail }));
    else if (held && mode === "world" && !dragging) window.dispatchEvent(new CustomEvent(hitAt(e.clientX, e.clientY) ? "aiprompt" : "worldmiss", { detail }));
    letGo();
  });
  canvas.addEventListener("pointercancel", () => { if (mode === "food") line.drop(-1e5, -1e5); letGo(); });

  // The page's UI can cover parts of the canvas. The scene is framed inside what is left (px from each edge).
  const inset = { l: 0, t: 0, r: 0, b: 0 }, insetTo = { l: 0, t: 0, r: 0, b: 0 };
  let insetSet = false;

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
    azOff = elOff = 0; // each territory starts from its own best angle
    if (prev) setShell(prev, 1);
    const S = make(stage);
    clearBits();
    for (const h of hops) h.f.bump(h.i, 0, 0);
    hops.length = 0;
    pins.length = 0;
    if (zoom && prev && posed) {
      scene.remove(prev.g);
      const mx = nest(S, prev);
      // carry the camera over exactly, expressed in the new territory's coordinates
      tr = {
        t: 0, T: cam.T.clone().applyMatrix4(mx), dir: cam.dir.clone().transformDirection(mx),
        d: cam.d * (S.slot ? S.slot.k : 1), up: cam.up.clone().transformDirection(mx),
      };
      if (!S.swing) angle = Math.atan2(tr.dir.x, tr.dir.z);
      carry(S.slot);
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
      dock.p.copy(DOCK0); dock.q.identity(); dock.k = 1; plug.copy(PLUG0);
      for (let s = 1; s <= stage; s++) carry(slotOf(s));
    }
    shownFill = 0;
    wob = wobV = 0;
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
    for (let i = anims.length - 1; i >= 0; i--) { // whatever the place is in the middle of doing
      const a = anims[i];
      a.t = Math.min(1, a.t + dt / a.dur);
      a.fn(a.t);
      if (a.t >= 1) anims.splice(i, 1);
    }

    // racks arrive quickly but not instantly, so a big purchase visibly sweeps across the territory
    shownFill += (wantFill - shownFill) * Math.min(1, dt * 5);
    cur.f.set(wantFill > 0 ? Math.max(1, shownFill * cur.f.n) : 0);
    // power and water are built among them: generators or turbines for as much power as has been bought, and tanks with the water showing
    shownLevel += (utils.level - shownLevel) * Math.min(1, dt * 4);
    spun += dt * (0.6 + 2.4 * utils.power) * (calm ? 0 : 1);
    cur.f.util(utils.power, shownLevel, spun, dt);
    if (cur.water) cur.water(shownLevel);

    // server lights: amber when happy, flickering red when cooking, dead when unpowered
    surgeK += ((surging ? 1 : 0) - surgeK) * Math.min(1, dt * 6);
    if (surging) LED.color.setRGB(1, 0.86 + 0.14 * Math.sin(clock * 14), 0.35 + 0.6 * Math.abs(Math.sin(clock * 11)));
    else if (mood === "hot") LED.color.setRGB(1, 0.08 + 0.12 * Math.random(), 0.02).multiplyScalar(0.55 + 0.45 * Math.abs(Math.sin(clock * 9)));
    else if (mood === "dim") LED.color.set(0x55514a);
    else LED.color.set(0xffb347).multiplyScalar(0.92 + 0.08 * Math.sin(clock * 3) + kick * 0.6);
    kick = Math.max(0, kick - dt * 4);

    // where this territory wants the camera
    if (!still && !dragging) { angle += dt * 0.1 * (1 + 5 * surgeK); phase += dt * 0.35; }
    const a = (cur.swing ? cur.swing[0] + Math.sin(phase) * cur.swing[1] : angle) + azOff;
    const el = clampEl(cur.el + elOff);
    for (const k in inset) inset[k] += (insetTo[k] - inset[k]) * Math.min(1, dt * 7);
    const cw = canvas.clientWidth || 1, ch = canvas.clientHeight || 1;
    const lineH = line.h + 14; // the line stands along the bottom: the territory is framed in what is left above it
    const fw = Math.max(120, cw - inset.l - inset.r), fh = Math.max(120, ch - inset.t - inset.b - lineH);
    const fit = 2.55 * ch * Math.max(1 / fh, 1.45 / fw); // camera distance per unit of radius, to fit it in the free area
    const d1 = cur.r * fit;
    T1.copy(cur.T);
    D1.set(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el));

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
    vr = cam.d / fit;
    const d = cam.d * (1 - kick * 0.012 - surgeK * 0.06);
    lifted.copy(cam.T);
    camera.position.copy(lifted).addScaledVector(cam.dir, d);
    camera.up.copy(cam.up);
    camera.lookAt(lifted);
    posed = true;
    camera.near = Math.max(0.02, d * 0.01);
    camera.far = d * 30 + 400;
    for (let i = 0; i < 2; i++) { // the knock from a click: a stiff little spring, a few pixels at most
      shVX += (-shX * 900 - shVX * 38) * (dt / 2); shX += shVX * (dt / 2);
      shVY += (-shY * 900 - shVY * 38) * (dt / 2); shY += shVY * (dt / 2);
    }
    camera.setViewOffset(cw, ch, (inset.r - inset.l) / 2 + shX, (inset.b + lineH - inset.t) / 2 + shY, cw, ch); // centre it in the free area
    if (cur.globe) { // on the globe the sun rides along with the camera so the bit you own is always lit
      sun.target.position.copy(cam.T);
      sun.position.copy(cam.T).addScaledVector(cam.dir, cur.r * 2).addScaledVector(cam.up, cur.r * 1.2);
      sun.position.x += cur.r * 0.9;
    }
    // the territory gives while the button is down, and jiggles when you let go
    const rest = pressed ? 0.7 : 0;
    for (let i = 0; i < 2; i++) { wobV += (-(wob - rest) * 240 - wobV * 12) * (dt / 2); wob += wobV * (dt / 2); }
    const j = Math.max(-1.2, Math.min(1.2, wob)), jx = cur.globe ? 1 - 0.035 * j : 1 + 0.045 * j, jy = cur.globe ? jx : 1 - 0.12 * j;
    cur.g.scale.set(jx, jy, jx);
    stepWaves(dt);
    for (const tap of taps) {
      if (tap.t >= 1) { tap.m.visible = false; continue; }
      tap.t += dt / 0.55;
      tap.m.visible = true;
      tap.m.scale.setScalar(Math.max(0.001, vr * tap.size * (1 - Math.pow(1 - Math.min(1, tap.t), 2))));
      tap.m.material.opacity = (1 - tap.t) * 0.9;
    }
    stepBits(dt);
    stepHops(dt);
    // the Moon keeps its distance, and keeps more of it when you have just been clicking near it
    moonK += ((cur.stage >= 10 ? 1 : 0) - moonK) * Math.min(1, dt * 1.5);
    moon.visible = moonK > 0.01;
    if (moon.visible) {
      if (!still) moonA += dt * 0.12;
      moonShy = Math.max(0, moonShy - dt * 0.45);
      const mr = 15.5 + 2.6 * Math.sin(moonShy * Math.PI * 0.5);
      moon.position.set(Math.cos(moonA) * mr, 4.5 + moonShy * 1.2, Math.sin(moonA) * mr);
      moon.scale.setScalar(1.25 * moonK);
      moon.rotation.y = moonA * 2 + moonShy * 4;
    }
    placeHero(dt, cw, ch, fw, fh, jx, jy);
    env.cw = cw; env.ch = ch; env.inset = inset; env.stage = cur.stage; env.zt = tr ? tr.t : 1; env.pointer = pointer;
    line.step(dt, env);
    hero.gape(line.seated() ? 0 : line.gape); // food is coming: open wide
    for (let i = pins.length - 1; i >= 0; i--) { // captions stay on the thing that said them
      const pn = pins[i];
      if (!pn.el.isConnected && clock - pn.t0 > 0.5) pins.splice(i, 1); else placePin(pn);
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
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth(); // the line is always in front
    renderer.render(line.scene, line.camera);
  }

  // Keep the laptop on its desk, run its cable to the charger, and pin where that is in the world.
  // Returns a function giving world units per screen pixel at a depth, for things drawn at a fixed size.
  const cU = new THREE.Vector3(), cF = new THREE.Vector3();
  const A = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3(), Tn = new THREE.Vector3(), Sd = new THREE.Vector3(), V = new THREE.Vector3();
  const centrePx = { x: 0, y: 0, w: 0, h: 0 };
  let tanH = Math.tan((camera.fov * Math.PI) / 360), viewH = 1;
  const perPxAt = (depth) => (2 * depth * tanH) / viewH;
  function placeHero(dt, cw, ch, fw, fh, jx, jy) {
    camera.updateMatrixWorld();
    cU.setFromMatrixColumn(camera.matrixWorld, 1);
    cF.setFromMatrixColumn(camera.matrixWorld, 2).negate();
    tanH = Math.tan((camera.fov * Math.PI) / 360); viewH = ch;
    const perPx = perPxAt;
    const g = hero.group, rect = canvas.getBoundingClientRect();
    env.rect = rect;
    g.visible = !line.away(); // once it has jumped down to the floor it is not up here any more
    g.position.set(dock.p.x * jx, dock.p.y * jy, dock.p.z * jx); // it jiggles with the desk it sits on
    g.quaternion.copy(dock.q);
    g.scale.set(dock.k * jx, dock.k * jy, dock.k * jx);
    g.position.addScaledVector(_up.set(0, 1, 0).applyQuaternion(dock.q), liftAt(g.position)); // and hops when a ripple passes under it

    // its eyes follow the cursor (which is where the food is, while you are carrying it)
    P.copy(hero.centre).applyQuaternion(g.quaternion).multiplyScalar(dock.k).add(g.position).project(camera);
    const hx = rect.left + (P.x * 0.5 + 0.5) * cw, hy = rect.top + (-P.y * 0.5 + 0.5) * ch, seen = pointer.x > -9000, reach = line.holding() ? 170 : 320;
    hero.tick(dt, seen ? Math.max(-1, Math.min(1, (pointer.x - hx) / reach)) : 0, seen ? Math.max(-1, Math.min(1, (pointer.y - hy) / reach)) : 0);

    // where the middle of the territory is on screen, for keyboard clicks and floating numbers
    P.copy(cam.T).project(camera);
    centrePx.x = rect.left + (P.x * 0.5 + 0.5) * cw; centrePx.y = rect.top + (-P.y * 0.5 + 0.5) * ch;
    centrePx.w = fw; centrePx.h = fh;
    const over = overCanvas && !dragging ? line.pick(pointer.x, pointer.y) : null;
    const overFood = !!over && over.what === "food";
    if (overFood !== lookedAt) { lookedAt = overFood; line.look(overFood); } // (the floor shows where its printer would stand)
    canvas.style.cursor = mode === "food" ? "grabbing" : overFood ? (line.canGrab() ? "grab" : "not-allowed")
      : over || (overCanvas && !dragging && hitAt(pointer.x, pointer.y)) ? "pointer" : "";
    P.copy(heroAt(1.3)).project(camera); // its mouth, for food on the way in
    env.mouth.x = (P.x * 0.5 + 0.5) * cw; env.mouth.y = (P.y * 0.5 + 0.5) * ch;
    P.copy(heroAt(2.3)).project(camera); // ...and how big it is on screen, for when it jumps down to the floor
    env.heroPx = Math.hypot((P.x * 0.5 + 0.5) * cw - env.mouth.x, (P.y * 0.5 + 0.5) * ch - env.mouth.y);

    // the charger cable, while the laptop is on its desk
    cable.visible = dock.k > 0.25 && g.visible;
    A.copy(hero.anchor).applyQuaternion(g.quaternion).multiplyScalar(dock.k).add(g.position);
    const len = A.distanceTo(plug);
    C.addVectors(A, plug).multiplyScalar(0.5).addScaledVector(cU, -len * 0.03);
    for (let i = 0; i <= CABLE_N; i++) {
      const t = i / CABLE_N, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
      P.set(a * A.x + b * C.x + c * plug.x, a * A.y + b * C.y + c * plug.y, a * A.z + b * C.z + c * plug.z);
      Tn.set((C.x - A.x) * (1 - t) + (plug.x - C.x) * t, (C.y - A.y) * (1 - t) + (plug.y - C.y) * t, (C.z - A.z) * (1 - t) + (plug.z - C.z) * t);
      V.copy(camera.position).sub(P);
      Sd.crossVectors(Tn, V).normalize().multiplyScalar(1.5 * perPx(Math.max(1e-6, -V.dot(cF))));
      cablePos.set([P.x + Sd.x, P.y + Sd.y, P.z + Sd.z, P.x - Sd.x, P.y - Sd.y, P.z - Sd.z], i * 6);
    }
    cableGeo.attributes.position.needsUpdate = true;

    // the light on its charger, on the desk, for as long as the desk is big enough to see
    const pd = V.copy(plug).sub(camera.position).dot(cF);
    plugDot.visible = cur.stage < 2;
    plugDot.position.copy(plug);
    plugDot.scale.setScalar(4.5 * perPx(Math.max(1e-6, pd)));
    return perPx;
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
    // power: how much of the power the GPUs want has been bought (0..1). level: how full the water is (0..1).
    utilities(power, level) { utils.power = power; utils.level = level; },
    pulse(amount) { kick = Math.min(1, kick + (amount || 0.5)); if (surging) fireRing(); },
    insets(l, t, r, b) {
      Object.assign(insetTo, { l, t, r, b });
      if (!insetSet) { Object.assign(inset, insetTo); insetSet = true; }
    },
    thump,                             // you clicked the territory at (x, y) on the page: ripple, sparks, jiggle
    // The place reacts. Plays the effect called `name` and pins the caption element to where it happened.
    // False if this territory has no such effect or it would be out of sight; the caller shows the words another way.
    react(name, el) {
      const fx = cur && !tr && cur.fx && cur.fx[name];
      const p = fx ? fx() : null;
      if (!p) return false;
      const pn = { el, p, t0: clock };
      pins.push(pn);
      placePin(pn);
      return true;
    },
    gulp,                              // something has just landed in it
    // the line (see line.js for what each of these does)
    line: (list) => line.set(list),                                     // the printers it has, and everything each has been given
    flow: (level) => line.flow(level),                                  // how hard the GPUs are working: that much work goes to the printers
    offer: (art, state, label, teach, where) => line.offer(art, state, label, teach, where), // what is in the bay, and where it could go
    hints: (text) => line.hints(text),                                  // what the floor says while there is no belt on it
    lead(px) { env.lead = px; },                                        // how much of the floor's left end the page's sign takes
    copy: (x, y, art, tok, gold, item) => line.copy(x, y, art, tok, gold, item), // a copy made by hand at (x, y) on the page; item: what it came out as
    print: (art, tok, gold, item) => line.print(art, tok, gold, item),  // that thing's printer prints one
    nudge: () => line.nudge(),                                          // the food in the bay hops: "over here"
    mouth: () => line.mouth(),                                          // where on the page food goes in
    pad: () => line.pad(),                                              // ...and where it is waiting
    where: (id) => line.where(id),                                      // where that printer's monitor is on the page
    say(el) {                          // pin a caption to the laptop (or to its close-up on the line)
      if (!cur) return;
      const pn = line.seated() ? { el, at: line.petTop, t0: clock } : { el, p: heroAt(3.2), t0: clock };
      pins.push(pn);
      placePin(pn);
    },
    heroMood(m) { hero.setMood(m); line.pet.setMood(m); }, // what the laptop's face shows
    centre: () => centrePx,            // the middle of the territory on screen, and the size of the free area
    theme,
  };
  theme();
  requestAnimationFrame(loop);
}
