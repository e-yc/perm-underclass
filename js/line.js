// ---------- the line: where the copies go ----------
// The machine's floor: a dark strip along the bottom of the view with the machinery standing on it. It is
// drawn over the world and stays put on screen, so it looks the same at every scale while the territory
// behind it zooms out from a desk to a planet. Left to right:
//
//   the bay        a ring painted on the floor, with the next thing it wants standing in it and its price
//                  hanging off it. You drag it into the laptop's mouth. (The page puts a sign beside it.)
//   the laptop     it is on the desk while the desk is big enough to see. After that a close-up of
//                  it sits here, with an extension cord trailing back to where it really is.
//   the printers   one for each thing it has eaten: an old desktop computer with that thing up on its
//                  monitor. Bad copies of it come out of a mouth in the case and down a slide onto the belt.
//   the belts      the back one carries copies: the printers', and the ones you make by clicking,
//                  which pop out wherever you clicked and are thrown onto it. The front one carries
//                  boxes from the GPUs, which fly in from the racks out in the territory.
//   THE INTERNET   a blue box at the end. Everything rolls into it and is sold.
//
// It is laid out in "line units" (a pixel or so each) in a frame that is tipped toward you and
// leans sideways a little, like a drawing of a workbench: x runs along the belts, y is up, z is
// toward you. scene.js draws it after the world and tells it where things in the world are on screen.

import * as THREE from "../vendor/three.module.min.js";
import { makeLaptop } from "./hero.js";

const TILT = 0.56, CE = Math.cos(TILT), SE = Math.sin(TILT), KX = 0.3;
const PAD_X = 42, SEAT_X = 132, X0 = 192;            // along it: the bay, the laptop's seat, where the belts start
const ZA = 4, ZB = 40, NETZ = 4;                     // across it: the two belts (the printers stand behind the back one)
const ZBACK = 58, ZFRONT = 58;                       // how far the floor runs behind the middle of the line, and in front of it
const BELT_D = 28, BELT_H = 8, NET_W = 104, NET_H = 62, NET_D = 106;
const RUN = 230;                                     // belt speed, units a second
const PERIOD = 26;                                   // one chevron
const COPY = 34, POP = 58;                           // a copy on the belt; and the moment it pops out, in pixels
const FLOOR = "#15171a", LIP = "#2a2e34", PAPER = "#fbfaf4", PAINT = "#d79a2c", CASH = "#36d483"; // (the page's colours: see style.css)
const COLORS = ["#d2694c", "#6f97c4", "#e6c648", "#7fb564", "#b392d0", "#e8a659", "#5faaa0", "#dd8fa6"];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const backOut = (k) => { const c = 1.9, u = k - 1; return 1 + (c + 1) * u * u * u + c * u * u; }; // overshoots, then settles

// hooks: sold({ tok, kind, gold, x, y }) something reached the internet (page position of where the money appears)
//        eat() the food was dropped in the mouth and swallowed;  hint(why) it was poked instead of dragged, or is not ready
export function makeLine(canvas, hooks) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, 1, 9000); // one unit is one pixel; y runs up from the bottom edge
  camera.position.z = 4500;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8f96a3, 1.7));
  const lamp = new THREE.DirectionalLight(0xfff4e0, 1.9);
  lamp.position.set(-0.6, 0.62, 1);
  scene.add(lamp);
  const root = new THREE.Group();
  root.matrixAutoUpdate = false;
  scene.add(root);
  const calm = !!window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ----- where it sits -----
  let s = 1, ax = 0, ay = 0, W = 900, x1 = 780, cw = 0, ch = 0, clock = 0, dirty = true;
  let rect = { left: 0, bottom: 0 }, insetB = 0, horizon = 80;
  const v = new THREE.Vector3(), v2 = new THREE.Vector3();
  const toScreen = (x, y, z, out) => out.set(ax + s * (x + KX * z), ay + s * (y * CE - z * SE), 0);
  // the point on the upright sheet at depth z that is drawn at (X, Y): anything on screen can be reached this way
  const toLocal = (X, Y, z, out) => out.set((X - ax) / s - KX * z, ((Y - ay) / s + z * SE) / CE, z);
  const line = { scene, camera, h: 130, horizon: 80, gape: 0 };

  // ----- parts -----
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 28), QUAD = new THREE.PlaneGeometry(1, 1);
  const FLAT = new THREE.PlaneGeometry(1, 1); FLAT.rotateX(-Math.PI / 2); // lying down, facing up
  const SIDE = new THREE.PlaneGeometry(1, 1); SIDE.rotateY(-Math.PI / 2); // standing, facing left
  const RING = new THREE.RingGeometry(0.43, 0.5, 48); RING.rotateX(-Math.PI / 2);
  const DISC = new THREE.CircleGeometry(0.5, 48); DISC.rotateX(-Math.PI / 2);
  const mats = {};
  const lam = (c) => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c }));
  const glow = (c) => new THREE.MeshBasicMaterial({ color: c });
  function put(parent, material, w, h, d, x, y, z, geo = BOX) { // a box (or drum) whose base is at y
    const m = new THREE.Mesh(geo, material);
    m.scale.set(w, h, d);
    m.position.set(x, y + h / 2, z);
    parent.add(m);
    return m;
  }
  function face(parent, geo, material, w, h, d, x, y, z) { // a flat panel, centred where you say
    const m = new THREE.Mesh(geo, material);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const painted = (draw, w, h) => { // a texture you draw yourself
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const BLANK = painted(() => {}, 2, 2);

  // the floor everything stands on: a flat dark band right across the view, the same black as the page's own floor
  const floor = new THREE.Mesh(QUAD, new THREE.MeshBasicMaterial({ color: FLOOR, depthTest: false, depthWrite: false }));
  const lip = new THREE.Mesh(QUAD, new THREE.MeshBasicMaterial({ color: LIP, depthTest: false, depthWrite: false }));
  floor.renderOrder = -10; lip.renderOrder = -9;
  floor.frustumCulled = lip.frustumCulled = false;
  scene.add(floor, lip);

  // the bay: a ring painted on the floor. It turns green when you can afford what is standing in it.
  const bayMat = new THREE.MeshBasicMaterial({ color: PAINT });
  face(root, RING, bayMat, 68, 1, 68, PAD_X, 0.5, 6);
  face(root, DISC, new THREE.MeshBasicMaterial({ color: "#20242a" }), 56, 1, 56, PAD_X, 0.3, 6);
  const ring = face(root, RING, new THREE.MeshBasicMaterial({ color: CASH, transparent: true, opacity: 0, depthWrite: false }), 68, 1, 68, PAD_X, 0.8, 6);

  // the belts
  function makeBelt(z) {
    const g = new THREE.Group();
    root.add(g);
    const tex = painted((x) => {
      x.fillStyle = "#2c3037"; x.fillRect(0, 0, 64, 64);
      x.strokeStyle = "#474c56"; x.lineWidth = 9;
      x.beginPath(); x.moveTo(16, 8); x.lineTo(40, 32); x.lineTo(16, 56); x.stroke();
    }, 64, 64);
    tex.wrapS = THREE.RepeatWrapping;
    const slab = put(g, lam("#23262b"), 1, BELT_H, BELT_D, 0, 0, z);
    const top = face(g, FLAT, new THREE.MeshLambertMaterial({ map: tex }), 1, 1, BELT_D - 5, 0, BELT_H + 0.2, z);
    const rails = [-1, 1].map((sd) => put(g, lam("#c3c8d0"), 1, 3, 2.4, 0, BELT_H, z + sd * (BELT_D / 2 - 1.2)));
    g.visible = false;
    return { g, tex, parts: [slab, top, ...rails], k: 0, want: 0 };
  }
  const beltA = makeBelt(ZA), beltB = makeBelt(ZB);
  function shapeBelt(b) { // lay it out at the length it has grown to
    const len = Math.max(1, (x1 - X0) * b.k);
    b.g.visible = b.k > 0.004;
    for (const m of b.parts) { m.scale.x = len; m.position.x = X0 + len / 2; }
    b.tex.repeat.x = len / PERIOD;
  }

  // THE INTERNET: a box the blue of a link, with its name stencilled on the front
  const net = new THREE.Group();
  root.add(net);
  put(net, lam("#3463e6"), NET_W, NET_H, NET_D, NET_W / 2, 0, 0);
  put(net, lam("#2a4fc2"), NET_W + 4, 4, NET_D + 4, NET_W / 2, NET_H, 0);
  const signCanvas = document.createElement("canvas");
  signCanvas.width = 416; signCanvas.height = 176;
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  function drawSign() {
    const x = signCanvas.getContext("2d");
    x.clearRect(0, 0, 416, 176);
    x.textAlign = "center"; x.textBaseline = "alphabetic";
    let px = 100;
    x.font = `800 ${px}px "Big Shoulders Stencil", "Arial Narrow", Arial, sans-serif`;
    const w = x.measureText("THE INTERNET").width;
    if (w > 400) { px *= 400 / w; x.font = `800 ${px.toFixed(1)}px "Big Shoulders Stencil", "Arial Narrow", Arial, sans-serif`; }
    x.fillStyle = "#ffffff";
    x.fillText("THE INTERNET", 208, 98);
    if ("letterSpacing" in x) x.letterSpacing = "4px";
    x.font = '700 40px "Big Shoulders", "Arial Narrow", Arial, sans-serif';
    x.fillStyle = "#ffe2a6";
    x.fillText("BUYS ANYTHING", 208, 150);
    if ("letterSpacing" in x) x.letterSpacing = "0px";
    signTex.needsUpdate = true;
  }
  drawSign();
  if (document.fonts && document.fonts.load) { // the sign is lettered again once its typeface has arrived
    Promise.all([document.fonts.load('800 100px "Big Shoulders Stencil"'), document.fonts.load('700 40px "Big Shoulders"')]).then(drawSign, () => {});
  }
  face(net, QUAD, new THREE.MeshBasicMaterial({ map: signTex, transparent: true }), NET_W - 10, 40, 1, NET_W / 2, 35, NET_D / 2 + 0.3);
  const slots = [ZA, ZB].map((z) => { // where the belts go in
    face(net, SIDE, glow("#0f1e52"), 1, 31, BELT_D + 7, -0.3, BELT_H + 13, z - NETZ);
    return face(net, SIDE, glow("#bfe0ff"), 1, 25, BELT_D + 1, -0.6, BELT_H + 12, z - NETZ);
  });
  const tips = [18, NET_W - 18].map((x) => {
    put(net, lam("#23262b"), 3, 20, 3, x, NET_H + 4, -NET_D / 2 + 14);
    return put(net, glow("#ff6b47"), 5.5, 5.5, 5.5, x, NET_H + 23, -NET_D / 2 + 14);
  });
  const leds = [];
  for (let i = 0; i < 6; i++) leds.push(put(net, glow(CASH), 6, 3.5, 1, 14 + i * 15.2, 5, NET_D / 2 + 0.4));
  const flash = [0, 0], LIT = new THREE.Color("#bfe0ff"), WHITE = new THREE.Color("#ffffff"), DIM = new THREE.Color("#22408f");
  let netKick = 0;

  // the laptop, close up
  const pet = makeLaptop(THREE);
  root.add(pet.group);
  pet.group.position.set(SEAT_X, 0, 6);
  pet.group.visible = false;
  let petK = 0;
  line.pet = pet;

  // its extension cord, all the way back to where it is plugged in
  const CN = 22, cablePos = new Float32Array((CN + 1) * 6), cableGeo = new THREE.BufferGeometry();
  cableGeo.setAttribute("position", new THREE.BufferAttribute(cablePos, 3));
  {
    const idx = [];
    for (let i = 0; i < CN; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    cableGeo.setIndex(idx);
  }
  const cable = new THREE.Mesh(cableGeo, new THREE.MeshBasicMaterial({ color: 0xf07a2a, side: THREE.DoubleSide })); // an orange extension cord: it shows on the floor and on the sky
  cable.frustumCulled = false;
  cable.visible = false;
  scene.add(cable);

  // ----- drawings of the things it eats -----
  // On the floor they are cut out like stickers, with a white edge, so they read against the dark and against each other.
  const SIL = document.createElement("canvas"), silX = SIL.getContext("2d");
  SIL.width = SIL.height = 192;
  function sticker(src, out, bare) { // bare: just the white shape of it
    const N = 192, k = 0.9, o = (N - N * k) / 2, R = 7;
    out.width = out.height = N;
    silX.globalCompositeOperation = "source-over";
    silX.clearRect(0, 0, N, N);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; silX.drawImage(src, o + Math.cos(a) * R, o + Math.sin(a) * R, N * k, N * k); }
    silX.globalCompositeOperation = "source-in";
    silX.fillStyle = "#ffffff"; silX.fillRect(0, 0, N, N);
    const x = out.getContext("2d");
    x.clearRect(0, 0, N, N);
    x.drawImage(SIL, 0, 0);
    if (!bare) x.drawImage(src, o, o, N * k, N * k);
    return out;
  }
  const blank = () => document.createElement("canvas");
  const pools = {}; // art -> { card, real, ghost, wrong: [{ tex, raw, c, used }] }
  const texOf = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const poolOf = (art) => pools[art] || (pools[art] = { card: null, real: null, ghost: null, wrong: [] });
  const card = (art) => { const p = poolOf(art); return p.card || (p.card = texOf(Art.make(art, 0, 64))); };                       // as drawn: on its printer's sign
  const real = (art) => { const p = poolOf(art); return p.real || (p.real = texOf(sticker(Art.make(art, 0, 64), blank()))); };      // cut out: in the bay
  const ghost = (art) => { const p = poolOf(art); return p.ghost || (p.ghost = texOf(sticker(Art.make(art, 0, 64), blank(), true))); }; // only its shape
  // one of a handful of bad copies of it. Now and then one that is not on the belt gets redrawn, so they keep coming out different.
  function wrong(art) {
    const p = poolOf(art), seed = () => 1 + Math.floor(Math.random() * 1e9);
    if (p.wrong.length < 7) { const raw = Art.make(art, seed(), 64), c = sticker(raw, blank()), w = { tex: texOf(c), raw, c, used: 0 }; p.wrong.push(w); return w; }
    const w = p.wrong[Math.floor(Math.random() * p.wrong.length)];
    if (!w.used && Math.random() < 0.4) { Art.draw(w.raw, art, seed()); sticker(w.raw, w.c); w.tex.needsUpdate = true; }
    return w;
  }

  // ----- the thing on the pad -----
  const foodMat = new THREE.MeshBasicMaterial({ map: BLANK, transparent: true, alphaTest: 0.03 });
  const food = { m: face(root, QUAD, foodMat, 1, 1, 1, 0, 0, 0), art: null, state: "", st: "", t: 0, pop: 1, shake: 0, hop: 0, fx: 0, fy: 0, teach: false };
  food.m.visible = false;
  const drag = { X: 0, Y: 0, vx: 0, x0: 0, y0: 0 };
  const mouth = { x: 0, y: 0, reach: 100 };

  // ----- printers -----
  const printers = [];
  let synced = false;
  // Each printer is an old desktop computer. What it prints is up on its monitor. The copies come out of a mouth
  // in the front of the case and go down a slide, in the printer's own colour, onto the belt.
  const CASE_W = 46, CASE_H = 24, CASE_D = 28, FZ = CASE_D / 2;      // the case, and where its front face is
  const FACE_Z = -20;                                                // ...which stands this far back, clear of the belt, whatever size it is
  const OUT_X = -5, OUT_Y = 18.6;                                    // the middle of the mouth, on that face
  const SLIDE_Y = 15.6, SLIDE_L = 15.5, SLIDE_A = 0.36;              // the slide: where it leaves the case, how long, how steep
  const shade = (hex, k) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();
  const arrows = (hex) => { // the bed of a slide: chevrons pointing the way out
    const t = painted((x) => {
      x.fillStyle = hex; x.fillRect(0, 0, 64, 64);
      x.strokeStyle = shade(hex, 0.6); x.lineWidth = 7;
      for (const y of [6, 34]) { x.beginPath(); x.moveTo(12, y); x.lineTo(32, y + 16); x.lineTo(52, y); x.stroke(); }
    }, 64, 64);
    return new THREE.MeshLambertMaterial({ map: t });
  };
  const SHELL = "#d6cdb4", SHELL_MID = shade(SHELL, 0.8), SHELL_DARK = shade(SHELL, 0.55); // beige, like every computer used to be
  function addPrinter(art, rate, instant) {
    const g = new THREE.Group(), body = new THREE.Group(), sign = new THREE.Group();
    root.add(g); g.add(body, sign);
    const paint = COLORS[printers.length % COLORS.length];
    // the case, with a disk slot, a stripe of its own colour and a light
    put(body, lam(SHELL), CASE_W, CASE_H, CASE_D, 0, 0, 0);
    face(body, QUAD, glow("#26292d"), 8.5, 1.3, 1, 17, 20.2, FZ + 0.15);
    face(body, QUAD, glow(paint), 8.5, 1.5, 1, 17, 17.2, FZ + 0.15);
    const led = put(body, glow("#ffb347"), 2.6, 2, 0.6, 19.9, 13, FZ);
    // the mouth: a moulded rim round a dark opening, with a feed roller just inside the top of it
    put(body, lam(SHELL_MID), 31.5, 9.4, 1.2, OUT_X, OUT_Y - 4.7, FZ + 0.1);
    face(body, QUAD, glow("#0d0f11"), 28, 6.6, 1, OUT_X, OUT_Y, FZ + 0.85);
    const roller = new THREE.Mesh(CYL, lam("#b4bac2"));
    roller.scale.set(1.9, 27, 1.9); roller.rotation.z = Math.PI / 2; roller.position.set(OUT_X, OUT_Y + 2.1, FZ + 1.1);
    body.add(roller);
    // the slide down to the belt
    const slide = new THREE.Group();
    slide.position.set(OUT_X, SLIDE_Y, FZ + 0.6); slide.rotation.x = SLIDE_A;
    body.add(slide);
    put(slide, lam(shade(paint, 0.7)), 27, 1.4, SLIDE_L, 0, -1.4, SLIDE_L / 2);
    face(slide, FLAT, arrows(paint), 24.4, 1, SLIDE_L, 0, 0.05, SLIDE_L / 2);
    for (const sd of [-1, 1]) put(slide, lam(paint), 1.6, 4.4, SLIDE_L, sd * 13, -1.4, SLIDE_L / 2);
    // the monitor, standing on the case: a fat old tube with the thing it prints on the screen
    sign.position.set(0, CASE_H, -3);
    put(sign, lam(SHELL_DARK), 16, 2, 12, 0, 0, 0);
    put(sign, lam(SHELL_DARK), 7, 3.2, 7, 0, 2, 0);
    put(sign, lam(SHELL), 38, 30, 9, 0, 5, 2.5);
    put(sign, lam(SHELL_MID), 28, 22, 11, 0, 9, -7);
    face(sign, QUAD, glow("#1b1e22"), 33, 25, 1, 0, 20.5, 7.15);
    face(sign, QUAD, glow("#f5f6f0"), 31, 23, 1, 0, 20.5, 7.3);
    face(sign, QUAD, new THREE.MeshBasicMaterial({ map: card(art), transparent: true }), 22.4, 22.4, 1, 0, 20.5, 7.45);
    put(sign, glow(CASH), 2, 1.2, 0.5, 15.5, 6.5, 7);
    printers.push({ art, rate, g, body, sign, led, slide, k: instant ? 1 : 0, squash: 0, next: 0.3 + Math.random() * 1.2, queue: [], qt: 0, x: 0, fit: 1, box: { x: 0, y: 0, hw: 0, hh: 0 } });
    dirty = true;
  }

  // ----- what rides the belts -----
  const copies = [], crates = [];
  for (let i = 0; i < 64; i++) {
    const m = face(root, QUAD, new THREE.MeshBasicMaterial({ map: BLANK, transparent: true, alphaTest: 0.3 }), 1, 1, 1, 0, 0, 0);
    m.visible = false;
    copies.push({ m, live: false, w: null, st: 0, t: 0, x: 0, lx: 0, X: 0, Y: 0, fx: 0, fy: 0, tok: 0, gold: false, tilt: 0, spin: 0, ph: 0, fit: 1 });
  }
  const crateMat = lam("#c99f68"), crateTape = lam("#efe2c0"), crateMark = glow("#3a2f20"); // cardboard boxes of copies, taped shut
  for (let i = 0; i < 26; i++) {
    const g = new THREE.Group();
    put(g, crateMat, 23, 16, 18, 0, 0, 0);
    put(g, crateTape, 5, 0.6, 18.4, 0, 16, 0);
    put(g, crateTape, 5, 7, 0.5, 0, 9, 9);
    put(g, crateMark, 6, 5, 0.5, -7, 3, 9.1);
    g.visible = false;
    root.add(g);
    crates.push({ g, live: false, st: 0, t: 0, x: 0, lx: 0, fx: 0, fy: 0, spin: 0 });
  }
  let crateT = 0.5, level = 0;
  const after = []; // what to tell the page once this frame's moving is done
  function sell(kind, tok, gold, lane) {
    flash[lane] = 1; netKick = 1;
    toScreen(x1 + NET_W / 2, NET_H + 34, -NET_D / 2 + 14, v); // over its roof, clear of the aerials
    const d = { tok, kind, gold, x: rect.left + v.x + (kind === "hand" ? 0 : kind === "gpu" ? 34 : -34) * s, y: rect.bottom - v.y };
    after.push(() => hooks.sold(d));
  }
  function freeCopy() {
    const it = copies.find((c) => !c.live);
    return it || null;
  }
  function start(it, art, tok, gold) {
    const w = wrong(art);
    w.used++;
    Object.assign(it, { live: true, w, tok, gold: !!gold, t: 0, tilt: (Math.random() - 0.5) * 0.5, spin: (Math.random() - 0.5) * 5, ph: Math.random() * 6 });
    it.m.material.map = w.tex;
    it.m.material.color.set(gold ? 0xffe9a0 : 0xffffff);
    it.m.visible = true;
    return it;
  }
  function stop(it) {
    it.live = false;
    it.m.visible = false;
    if (it.w) it.w.used--;
    it.w = null;
  }

  // ----- layout -----
  const boxAt = (b, x, y, z, hw, hh) => { toScreen(x, y, z, v); b.x = v.x; b.y = v.y; b.hw = hw * s; b.hh = hh * s; };
  const foodBox = { x: 0, y: 0, hw: 0, hh: 0 }, petBox = { x: 0, y: 0, hw: 0, hh: 0 }, netBox = { x: 0, y: 0, hw: 0, hh: 0 };
  const hit = (b, X, Y) => Math.abs(X - b.x) <= b.hw && Math.abs(Y - b.y) <= b.hh;
  const host = canvas.parentNode;
  const mk = (cls) => { const el = document.createElement("div"); el.className = cls; host.appendChild(el); return el; };
  // words the page supplies and the line puts in place: the price hanging off the thing in the bay, and what each empty lane is for
  const padTag = mk("linetag"), hintA = mk("lanehint"), hintB = mk("lanehint");
  let cssKey = "", lead = 0, tagHeld = false;
  function frame(env) {
    rect = env.rect; insetB = env.inset.b;
    if (env.cw !== cw || env.ch !== ch) {
      cw = env.cw; ch = env.ch;
      camera.right = cw; camera.top = ch;
      camera.updateProjectionMatrix();
      dirty = true;
    }
    // env.lead: how much of the floor's left end the page has taken for its sign
    const s1 = clamp((cw - env.lead) / 930, 0.62, 1.3);
    const ax1 = env.lead + 8 + 6 * s1, ay1 = insetB + 6 + s1 * SE * ZFRONT, W1 = (cw - 20 - ax1) / s1 - KX * (NETZ + NET_D / 2);
    if (Math.abs(s1 - s) + Math.abs(ax1 - ax) + Math.abs(ay1 - ay) + Math.abs(W1 - W) > 0.01) { s = s1; ax = ax1; ay = ay1; W = W1; lead = env.lead; dirty = true; }
    if (!dirty) return;
    dirty = false;
    x1 = W - NET_W;
    root.matrix.set(
      s, 0, s * KX, ax,
      0, s * CE, -s * SE, ay,
      0, s * SE, s * CE, 0,
      0, 0, 0, 1);
    root.matrixWorldNeedsUpdate = true;
    horizon = line.horizon = ay + s * SE * ZBACK;                                   // where the floor ends and the world begins
    line.h = 6 + s * (SE * (ZFRONT + NET_D / 2 - 14 - NETZ) + CE * (NET_H + 29));   // up to the tips of the internet's aerials
    floor.scale.set(cw + 4, horizon, 1); floor.position.set(cw / 2, horizon / 2, -3500);
    lip.scale.set(cw + 4, 2, 1); lip.position.set(cw / 2, horizon - 1, -3450);
    net.position.set(x1, 0, NETZ);
    shapeBelt(beltA); shapeBelt(beltB);
    // printers stand along the back of the belt. A few of them are big; a lot of them squeeze up.
    const n = printers.length, first = X0 + 40, room = x1 - 50 - first, pitch = n > 1 ? Math.min(66, room / (n - 1)) : 66;
    printers.forEach((p, i) => {
      p.x = first + i * pitch;
      p.fit = clamp(pitch / 54, 0.6, 1.3);
      p.g.position.set(p.x, 0, FACE_Z - FZ * p.fit);
      boxAt(p.box, p.x, 30 * p.fit, FACE_Z - FZ * p.fit, 24 * p.fit, 33 * p.fit);
    });
    boxAt(foodBox, PAD_X, 40, 6, 40, 44);
    boxAt(petBox, SEAT_X, 26, 0, 42, 36);
    boxAt(netBox, x1 + NET_W / 2 + 6, 36, NETZ, NET_W / 2 + 18, 58);
    const key = [ax, ay, s, insetB, x1].map((n2) => n2.toFixed(1)).join();
    if (key !== cssKey) {
      cssKey = key;
      const px = (n2) => n2.toFixed(0) + "px";
      toScreen(PAD_X - 44, 76, 6, v); // hanging off its top corner, clear of the laptop
      padTag.style.left = px(v.x); padTag.style.bottom = px(v.y);
      [[hintA, ZA], [hintB, ZB]].forEach(([el, z]) => {
        toScreen(X0 + 6, 0, z, v);
        el.style.left = px(v.x); el.style.bottom = px(v.y); el.style.maxWidth = px(Math.max(60, s * (x1 - X0 - 24)));
      });
      host.style.setProperty("--line-top", px(insetB + line.h));
      host.style.setProperty("--horizon", px(horizon));
    }
  }

  // ----- every frame -----
  // env: { cw, ch, rect, inset, stage, zt (how far through a zoom-out, 1 when still), pointer (page),
  //        mouth {x,y} the laptop on the desk, home {x,y,seen} where it is plugged in, rack(out) a working rack }
  //        (positions are on the canvas, y up from its bottom edge)
  line.step = (dt, env) => {
    clock += dt;
    frame(env);

    // belts unroll when there is something to put on them, and then never stop
    for (const b of [beltA, beltB]) {
      if (b.k !== b.want) { b.k = clamp(b.k + (b.want > b.k ? 1 : -1) * dt / 0.7, 0, 1); shapeBelt(b); }
      if (!calm) b.tex.offset.x = -((clock * RUN) / PERIOD) % 1;
    }

    // the internet swallows, blinks and hums
    netKick = Math.max(0, netKick - dt * 5);
    net.scale.set(1 + 0.03 * netKick, 1 + 0.05 * netKick, 1 + 0.03 * netKick);
    slots.forEach((m, i) => {
      flash[i] = Math.max(0, flash[i] - dt * 4);
      const on = i === 0 ? beltA.k > 0 : beltB.k > 0;
      m.material.color.copy(on ? LIT : DIM).lerp(WHITE, flash[i]).multiplyScalar(on ? 0.86 + 0.14 * Math.sin(clock * 5 + i) : 1);
    });
    tips.forEach((m, i) => { m.visible = Math.sin(clock * 3.2 + i * 2.1) > -0.2; });
    leds.forEach((m, i) => { m.material.color.set(Math.sin(clock * (2 + i * 0.7) + i * 1.9) > 0.3 ? "#ffb347" : CASH); });

    // the laptop's close-up takes its seat once the real one has shrunk into the distance
    const seated = env.stage >= 1 && (env.stage > 1 || env.zt > 0.45);
    petK = clamp(petK + (seated ? dt / 0.5 : -dt / 0.25), 0, 1);
    pet.group.visible = petK > 0.01;
    pet.group.scale.setScalar(22 * Math.max(0.001, backOut(petK)));
    toScreen(SEAT_X, 22, -18, v2); // the middle of its face
    const px = rect.left + v2.x, py = rect.bottom - v2.y, seen = env.pointer.x > -9000;
    pet.tick(dt, seen ? clamp((env.pointer.x - px) / 320, -1, 1) : 0, seen ? clamp((env.pointer.y - py) / 320, -1, 1) : 0);
    if (petK > 0.5) { mouth.x = v2.x; mouth.y = v2.y - 5 * s; mouth.reach = 62 * s + 18; }
    else { mouth.x = env.mouth.x; mouth.y = env.mouth.y; mouth.reach = 105; }

    // the cable
    cable.visible = petK > 0.7 && env.home.seen;
    if (cable.visible) {
      toScreen(SEAT_X - 32, 4, -16, v);
      const x0 = v.x, y0 = v.y, x2 = env.home.x, y2 = env.home.y, len = Math.hypot(x2 - x0, y2 - y0);
      const cx = (x0 + x2) / 2 - len * 0.12, cy = (y0 + y2) / 2 + len * 0.1;
      for (let i = 0; i <= CN; i++) {
        const t = i / CN, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
        const X = a * x0 + b * cx + c * x2, Y = a * y0 + b * cy + c * y2;
        let tx = (cx - x0) * (1 - t) + (x2 - cx) * t, ty = (cy - y0) * (1 - t) + (y2 - cy) * t;
        const tl = Math.hypot(tx, ty) || 1, w = 1.3 * (1 - 0.4 * t);
        tx /= tl; ty /= tl;
        cablePos.set([X - ty * w, Y + tx * w, -3000, X + ty * w, Y - tx * w, -3000], i * 6);
      }
      cableGeo.attributes.position.needsUpdate = true;
    }

    // the pad, and the thing on it
    const f = food, ready = f.state === "ready";
    bayMat.color.set(ready ? CASH : PAINT);
    ring.material.opacity = ready && !f.st ? 0.6 * (1 - ((clock * 0.9) % 1)) : 0;
    ring.scale.setScalar(68 + 46 * ((clock * 0.9) % 1));
    const held = !!f.st;
    if (held !== tagHeld) { tagHeld = held; padTag.classList.toggle("held", held); }
    f.m.visible = !!f.art;
    line.gape = 0;
    if (f.art) {
      f.t += dt;
      f.pop = Math.min(1, f.pop + dt / 0.35);
      f.shake = Math.max(0, f.shake - dt * 2.4);
      f.hop = Math.max(0, f.hop - dt * 2);
      let size = 66 * backOut(f.pop), rot = 0;
      const far = Math.hypot(drag.X - mouth.x, drag.Y - mouth.y);
      if (f.st === "drag") { // in your hand
        toLocal(drag.X, drag.Y, 96, v);
        size = 78 / s;
        rot = clamp(-drag.vx * 0.03, -0.5, 0.5);
        drag.vx *= Math.exp(-dt * 9);
        line.gape = clamp(1.2 - far / 330, 0.22, 1);
      } else if (f.st === "eat") { // down it goes
        const k = Math.min(1, f.t / 0.22);
        toLocal(mix(f.fx, mouth.x, k), mix(f.fy, mouth.y, k), 96, v);
        size = mix(78 / s, 10, k);
        rot = k * 5;
        line.gape = 1;
        if (k >= 1) { f.art = null; f.st = ""; f.m.visible = false; after.push(() => hooks.eat()); }
      } else {
        v.set(PAD_X + Math.sin(f.shake * 26) * 5 * f.shake, 0, 6);
        let lift = 0;
        if (ready) {
          lift = Math.abs(Math.sin(clock * 3.1)) * 6;
          if (f.teach && !calm) { // until you have got the idea, it keeps starting off toward the laptop on its own
            const u = (clock % 2.8) / 0.95, d = u < 1 ? Math.sin(u * Math.PI) ** 2 * 46 : 0;
            v.x += d * (env.stage ? 1 : 0.75);
            lift += d * (env.stage ? 0.12 : 0.7);
            rot = -d * 0.004;
          }
        }
        lift += Math.sin(Math.min(1, 1 - f.hop) * Math.PI) * 22 * (f.hop > 0 ? 1 : 0);
        v.y = 6 + size / CE / 2 + lift;
        if (f.st === "back") { // dropped short: it goes back where it was
          const k = Math.min(1, f.t / 0.28), e = 1 - (1 - k) * (1 - k);
          toScreen(v.x, v.y, v.z, v2);
          toLocal(mix(f.fx, v2.x, e), mix(f.fy, v2.y, e), mix(96, 6, e), v);
          size = mix(78 / s, size, e);
          if (k >= 1) f.st = "";
        }
      }
      f.m.position.copy(v);
      f.m.scale.set(size, size / CE, 1);
      f.m.rotation.z = rot;
      // what you cannot have yet is only a shape; what you cannot afford yet is dimmed
      const ghosted = f.state === "mystery" && !f.st, map = ghosted ? ghost(f.art) : real(f.art);
      if (foodMat.map !== map) foodMat.map = map;
      foodMat.color.set(ghosted ? "#333940" : ready || f.st ? "#ffffff" : "#8e9398");
    }
    pet.gape(petK > 0.5 ? line.gape : 0);

    // printers: each drops a copy every so often, and whatever it has been asked for on top
    let total = 0;
    for (const p of printers) total += clamp(0.3 + 0.16 * p.rate, 0.3, 1.1);
    const ease = Math.min(1, 6.5 / Math.max(total, 1e-6)), running = beltA.k >= 1;
    for (const p of printers) {
      p.k = Math.min(1, p.k + dt / 0.45);
      p.squash = Math.max(0, p.squash - dt * 5);
      p.g.scale.setScalar(Math.max(0.001, backOut(p.k)) * p.fit);
      p.body.scale.set(1 + 0.13 * p.squash, 1 - 0.22 * p.squash, 1 + 0.13 * p.squash);
      p.sign.position.y = CASE_H * (1 - 0.22 * p.squash) + 6 * Math.sin(p.squash * Math.PI);          // the monitor hops
      p.slide.rotation.x = SLIDE_A + 0.16 * Math.sin(p.squash * Math.PI);                              // and the slide kicks
      p.led.visible = p.squash > 0.2 || Math.sin(clock * 4 + p.x) > -0.5;
      if (p.k < 1 || !running) continue;
      p.qt -= dt;
      if (p.queue.length) {
        if (p.qt <= 0) { const q = p.queue.shift(); print(p, q.tok, q.gold); p.qt = 0.13; }
        continue;
      }
      if (p.rate <= 0) continue;
      p.next -= dt * ease;
      if (p.next <= 0) { print(p, 0, false); p.next = (0.75 + 0.5 * Math.random()) / clamp(0.3 + 0.16 * p.rate, 0.3, 1.1); }
    }

    // copies
    const baseY = BELT_H + 1 + COPY / CE / 2;
    for (const it of copies) {
      if (!it.live) continue;
      it.t += dt;
      let size = COPY, rot = it.tilt, flat = 1;
      if (it.st === 0) { // it pops out where it was made, and hangs there just long enough to see how wrong it is
        const k = Math.min(1, it.t / 0.2);
        size = (POP / s) * (k < 0.55 ? mix(0.3, 1.25, k / 0.55) : mix(1.25, 1, (k - 0.55) / 0.45));
        toLocal(it.X, it.Y + 24 * k, 96, v);
        if (k >= 1) { it.st = 1; it.t = 0; it.fx = it.X; it.fy = it.Y + 24; }
      } else if (it.st === 1) { // thrown onto the belt
        const k = Math.min(1, it.t / 0.42);
        toScreen(it.lx, baseY, ZA, v2);
        const arc = 46 + 0.1 * Math.abs(v2.x - it.fx);
        toLocal(mix(it.fx, v2.x, k), mix(it.fy, v2.y, k) + arc * 4 * k * (1 - k), mix(96, ZA, k * k), v);
        size = mix(POP / s, COPY, k);
        rot = it.tilt + (1 - k) * it.spin;
        if (k >= 1) { it.st = 2; it.x = it.lx; it.t = 0; }
      } else if (it.st === 3) { // out of its printer: it feeds out of the mouth lying flat, goes down the slide, and stands up on the belt
        const k = Math.min(1, it.t / 0.5), f = it.fit, sheet = COPY * 0.62;
        const sn = Math.sin(SLIDE_A), cs = Math.cos(SLIDE_A), len = SLIDE_L * f;      // the slide, at this printer's size
        const y0 = SLIDE_Y * f, z0 = FACE_Z + 0.6 * f, x0 = it.x + OUT_X * f;
        if (k < 0.62) { // on the slide: first only its leading edge shows, then all of it, sliding
          const u = k / 0.62, out = Math.min(1, u / 0.4), d = Math.min(len, mix(0, len * 0.5, out) + Math.max(0, u - 0.4) / 0.6 * len * 0.5);
          flat = 0.5 * Math.max(0.08, out);
          size = sheet;
          v.set(x0, y0 - d * sn + (sheet / CE) * flat * 0.5 + 1, z0 + d * cs);
        } else { // off the end of it and onto the belt, standing up as it lands
          const u = (k - 0.62) / 0.38, e = u * u * (3 - 2 * u);
          flat = mix(0.5, 1, e);
          size = mix(sheet, COPY, e);
          v.set(mix(x0, it.x, e), mix(y0 - len * sn + (sheet / CE) * 0.25 + 1, baseY, e) + Math.sin(u * Math.PI) * 4, mix(z0 + len * cs, ZA, e));
        }
        if (k >= 1) { it.st = 2; it.t = 0; }
      } else {
        it.x += RUN * dt;
        const land = it.t < 0.18 ? Math.sin((it.t / 0.18) * Math.PI) * 4 : 0;
        v.set(it.x, baseY + land + Math.abs(Math.sin(clock * 9 + it.ph)) * 1.2, ZA);
        rot = it.tilt + Math.sin(clock * 7 + it.ph) * 0.05;
        if (it.x > x1 - 6) { size = COPY * Math.max(0, 1 - (it.x - (x1 - 6)) / 22); if (size <= 0.5) { sell(it.tok ? "hand" : "self", it.tok, it.gold, 0); stop(it); continue; } }
      }
      it.m.position.copy(v);
      it.m.scale.set(size, (size / CE) * flat, 1);
      it.m.rotation.z = rot;
    }

    // crates from the GPUs: they fly in from the racks out in the territory
    if (level > 0 && beltB.k >= 1) {
      crateT -= dt * level;
      if (crateT <= 0) {
        crateT = 0.3 + Math.random() * 0.25;
        const c = crates.find((q) => !q.live);
        if (c) {
          if (!env.rack(v2)) v2.set(ax + s * (X0 + Math.random() * (x1 - X0 - 120)), ay + s * 150, 0);
          toLocal(v2.x, v2.y, ZB, v);
          Object.assign(c, { live: true, st: 0, t: 0, fx: v2.x, fy: v2.y, lx: clamp(v.x + 30, X0 + 20, x1 - 70), spin: (Math.random() - 0.5) * 9 });
          c.g.visible = true;
        }
      }
    }
    for (const c of crates) {
      if (!c.live) continue;
      c.t += dt;
      let k = 1;
      if (c.st === 0) {
        k = Math.min(1, c.t / 0.55);
        toScreen(c.lx, BELT_H, ZB, v2);
        const arc = 30 + 0.16 * Math.hypot(v2.x - c.fx, v2.y - c.fy);
        toLocal(mix(c.fx, v2.x, k), mix(c.fy, v2.y, k * k) + arc * 4 * k * (1 - k) * (1 - k * 0.5), ZB, v);
        c.g.rotation.set((1 - k) * c.spin, (1 - k) * c.spin * 0.7, 0);
        if (k >= 1) { c.st = 1; c.x = c.lx; c.t = 0; c.g.rotation.set(0, 0, 0); }
      } else {
        c.x += RUN * dt;
        const land = c.t < 0.2 ? Math.sin((c.t / 0.2) * Math.PI) * 3 : 0;
        v.set(c.x, BELT_H + land, ZB);
        if (c.x > x1 - 12) { sell("gpu", 0, false, 1); c.live = false; c.g.visible = false; continue; }
      }
      c.g.position.copy(v);
      c.g.scale.setScalar(c.st === 0 ? mix(0.35, 1, k) : 1);
    }

    while (after.length) after.shift()();
  };
  function print(p, tok, gold) {
    const it = freeCopy();
    p.squash = 1;
    if (!it) { if (tok) sell("hand", tok, gold, 0); return; }
    start(it, p.art, tok, gold);
    it.st = 3; it.x = p.x; it.fit = p.fit;
  }

  // ----- what the page and the scene can ask of it -----
  // the things it has eaten, oldest first, and how many copies a second each printer is good for
  line.set = (arts, rates) => {
    const first = !synced;
    synced = true;
    while (printers.length > arts.length) { root.remove(printers.pop().g); dirty = true; }
    arts.forEach((a, i) => { if (printers[i]) printers[i].rate = rates[i]; else addPrinter(a, rates[i], first); });
    beltA.want = arts.length ? 1 : 0;
    if (first) { beltA.k = beltA.want; dirty = true; }
  };
  // how hard the GPUs are working (0: none, or switched off), and whether there are any at all
  let flowed = false;
  line.flow = (lv, any) => {
    level = Math.min(1.7, lv);
    beltB.want = any ? 1 : 0;
    if (!flowed) { flowed = true; beltB.k = beltB.want; dirty = true; }
  };
  // what is on the pad: art (or null), "ready" | "locked" | "mystery", the words on its tag, and whether to show how it is done
  line.offer = (art, state, label, teach) => {
    food.teach = !!teach;
    if (padTag.textContent !== label) padTag.textContent = label;
    const cls = "linetag " + (art ? state : "none") + (tagHeld ? " held" : "");
    if (padTag.className !== cls) padTag.className = cls;
    food.state = art ? state : "";
    if (art === food.art || food.st === "drag" || food.st === "eat") return;
    food.art = art; food.st = ""; food.pop = 0;
  };
  // what the two lanes say while there is no belt on them yet (the copies' lane, then the GPUs')
  line.hints = (a, b) => {
    [[hintA, a, beltA], [hintB, b, beltB]].forEach(([el, text, belt]) => {
      if (el.textContent !== text) el.textContent = text;
      const cls = "lanehint" + (belt.want > 0 ? " off" : "");
      if (el.className !== cls) el.className = cls;
    });
  };
  // A copy made by hand appears at this spot on the page, and is thrown onto the belt. False if there is nowhere to put it.
  line.copy = (pageX, pageY, art, tok, gold) => {
    if (beltA.k < 1) return false;
    const it = freeCopy();
    if (!it) return false;
    start(it, art, tok, gold);
    it.st = 0; it.X = pageX - rect.left; it.Y = rect.bottom - pageY;
    toLocal(it.X, it.Y, ZA, v);
    it.lx = Math.max(clamp(v.x, X0 + 16, x1 - 44), x1 - 340); // never so far up the belt that the money takes long to arrive
    return true;
  };
  // the printer for this thing prints one (now, or as soon as it is built)
  line.print = (art, tok, gold) => {
    const p = printers.find((q) => q.art === art);
    if (!p || p.queue.length > 12) return false;
    p.queue.push({ tok, gold });
    return true;
  };
  // what is under this point on the page, if any part of the line is
  line.pick = (pageX, pageY) => {
    const X = pageX - rect.left, Y = rect.bottom - pageY;
    if (food.art && !food.st && hit(foodBox, X, Y)) return { what: "food" };
    if (petK > 0.6 && hit(petBox, X, Y)) return { what: "pet" };
    for (const p of printers) if (p.k >= 1 && hit(p.box, X, Y)) return { what: "printer", art: p.art };
    if (hit(netBox, X, Y)) return { what: "net" };
    if (Y <= horizon && Y >= insetB) return { what: "floor" };
    return null;
  };
  line.canGrab = () => food.state === "ready";
  // pick the food up. False (and it shakes its head) if it cannot be had yet.
  line.grab = (pageX, pageY) => {
    if (food.state !== "ready") { food.shake = 1; after.push(() => hooks.hint(food.state)); return false; }
    food.st = "drag"; food.t = 0;
    drag.X = drag.x0 = pageX - rect.left; drag.Y = drag.y0 = rect.bottom - pageY; drag.vx = 0;
    return true;
  };
  line.dragTo = (pageX, pageY) => {
    const X = pageX - rect.left;
    drag.vx += X - drag.X;
    drag.X = X; drag.Y = rect.bottom - pageY;
  };
  // let go of it: into the mouth if it is close enough, back to the pad if not
  line.drop = (pageX, pageY) => {
    if (food.st !== "drag") return;
    line.dragTo(pageX, pageY);
    food.fx = drag.X; food.fy = drag.Y; food.t = 0;
    if (Math.hypot(drag.X - mouth.x, drag.Y - mouth.y) <= mouth.reach) { food.st = "eat"; return; }
    food.st = "back";
    if (Math.hypot(drag.X - drag.x0, drag.Y - drag.y0) < 8) after.push(() => hooks.hint("drag")); // a click, not a drag
  };
  line.holding = () => food.st === "drag";
  line.nudge = () => { if (!food.st) food.hop = 1; };
  // where on the page its mouth is right now (the close-up's, once that is there), and the top of its head
  line.mouth = () => ({ x: rect.left + mouth.x, y: rect.bottom - mouth.y });
  line.pad = () => ({ x: rect.left + foodBox.x, y: rect.bottom - foodBox.y }); // where the food is waiting
  line.seated = () => petK > 0.5;
  line.petTop = () => { toScreen(SEAT_X, 62, -10, v); return { x: v.x, y: ch - v.y }; };
  return line;
}
