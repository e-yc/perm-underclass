// ---------- the line: where the copies go ----------
// The machine's floor: a dark strip along the bottom of the view with the machinery standing on it. It is
// drawn over the world and stays put on screen, so it looks the same at every scale while the territory
// behind it zooms out from a desk to a planet. Left to right:
//
//   the shredder   holds the next free find. Drag it onto a PC, or tap
//                  the source and then the PC. A valid drop pays once and
//                  starts the motor. Missing a PC returns the find for free.
//   the PCs        each is an old desktop computer, and each one is bought: after the last of them stands the
//                  next one, still in its box, with its price on it, and a click on that buys it. The first one
//                  starts out printing what the laptop was copying by hand. Any other new one stands
//                  empty, its screen asking for something, until something is put into it. From then on
//                  it is a printer, and a model: it has a name and a version, lettered on a strip of label
//                  tape stuck across its case, and the version goes up each time it is given something more. Its monitor
//                  shows what it has been given: one thing, or, if it has been given several, what they are
//                  together. Bad copies come out of a mouth in the case and down a slide onto the belt: of
//                  the one thing, or of two of its things as one.
//   the belt       carries automatic copies on cyan lights. Manual copies arc straight from the pointer.
//   the dock       packs and labels online orders. Cash comes out after dispatch.
//
// None of it is there to begin with. The counter rises with the floor (line.raise), the belt unrolls with
// the first PC, and the shredder rises with it (line.bay).
//
// It is laid out in "line units" (a pixel or so each) in a frame that is tipped toward you and
// leans sideways a little, like a drawing of a workbench: x runs along the belt, y is up, z is
// toward you. scene.js draws it after the world and tells it where things in the world are on screen.

import * as THREE from "../vendor/three.module.min.js";
import { makeShipping, DOCK as COUNTER } from "./shipping.js?v=direct-drop";
import { cartValue } from "./buyer-queue.js?v=single-pad";
import { makeProduction, printerMotion } from "./production.js?v=clear-belt";
import { makeReceipt } from "./receipt.js?v=single-pad";
import { makePrintPreview } from "./print-preview.js";
import { makePrintSurface } from "./print-surface.js";
import { makePrintIcons } from "./print-icons.js";
import { printerHardware } from "./upgrade-visuals.js";
import { loadMiniatures, lightPrints, printMaterial, preparePrint } from "./miniatures.js";
import { makeBlend } from "./blend.js";
import { currentPeriod, makePrinterCable } from "./printer-cable.js?v=live-power";
import { makeShredder } from "./shredder.js";
import { makeShredStream } from "./shred-stream.js";
import { loadVoxel, loadMeshes } from "./scanner.js";
import { makeSourceFlight } from "./source-flight.js";
import { makeSourceOutline } from "./source-outline.js";

const TILT = 0.56, CE = Math.cos(TILT), SE = Math.sin(TILT), KX = 0.3;
const PAD_X = 50;                                    // along it: the bay
const ZA = 4;                                        // across it: the belt (the printers stand behind it)
const ZBACK = 58, ZFRONT = 44;                       // how far the floor runs behind the middle of the line, and in front of it
const BELT_D = 28, BELT_H = 8;
const COUNTER_Z = -14, COUNTER_BELT = 8;                      // counter depth and how far the belt runs under it
const PERIOD = 26;                                   // one chevron
const COPY = 34, POP = 58;                           // a copy on the belt; and the moment it pops out, in pixels
const FLOOR = "#15171a", LIP = "#2a2e34", PAPER = "#fbfaf4", CASH = "#36d483"; // (the page's colours: see style.css)
const COLORS = ["#d2694c", "#6f97c4", "#e6c648", "#7fb564", "#b392d0", "#e8a659", "#5faaa0", "#dd8fa6"];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const backOut = (k) => { const c = 1.9, u = k - 1; return 1 + (c + 1) * u * u * u + c * u * u; }; // overshoots, then settles

// hooks: sold(d) a print reached the counter. d = { tok, kind, gold, x, y (top of the counter),
//                worth (what this copy's quality and extras do to its price), art (what it is a copy of), item (what it came out as),
//                by (the model that printed it), shop (where it sold), snap() (a picture of it) }; the page fills in d.value
//                and the formatted d.price for the receipt
//        paid(d) the parcel has cleared the dock; animate the payment
//        item(art) what a copy of that thing has come out as: { name, stars, mods, x } (see rollItem in game.js)
//        place(art, id, pose) rechecks the quote and trains on a valid drop.
export function makeLine(renderer, hooks) {
  const canvas = renderer.domElement;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, 1, 9000); // one unit is one pixel; y runs up from the bottom edge
  camera.position.z = 4500;
  lightPrints(scene);
  const root = new THREE.Group();
  root.matrixAutoUpdate = false;
  scene.add(root);
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const calm = !!reducedMotion?.matches;

  // ----- where it sits -----
  let s = 1, ax = 0, ay = 0, W = 900, x1 = 780, cw = 0, ch = 0, clock = 0, dirty = true;
  const SINK = 470; // how far down the whole floor is (pixels) while it is out of sight
  let up = 1, upWant = 1, upSet = false; // 0: the floor is under the view, 1: it is up
  const counterScale = 1;
  let rect = { left: 0, bottom: 0 }, insetB = 0, horizon = 80;
  const v = new THREE.Vector3(), v2 = new THREE.Vector3();
  const toScreen = (x, y, z, out) => out.set(ax + s * (x + KX * z), ay + s * (y * CE - z * SE), 0);
  // the point on the upright sheet at depth z that is drawn at (X, Y): anything on screen can be reached this way
  const toLocal = (X, Y, z, out) => out.set((X - ax) / s - KX * z, ((Y - ay) / s + z * SE) / CE, z);
  const line = { scene, camera, h: 130, horizon: 80 };

  // ----- parts -----
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 28), QUAD = new THREE.PlaneGeometry(1, 1);
  const FLAT = new THREE.PlaneGeometry(1, 1); FLAT.rotateX(-Math.PI / 2); // lying down, facing up
  const SIDE = new THREE.PlaneGeometry(1, 1); SIDE.rotateY(-Math.PI / 2); // standing, facing left
  const RING = new THREE.RingGeometry(0.43, 0.5, 48); RING.rotateX(-Math.PI / 2);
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
  const shade = (hex, k) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();
  const SHELL = "#d6cdb4", SHELL_MID = shade(SHELL, 0.8), SHELL_DARK = shade(SHELL, 0.55); // beige, like every computer used to be

  // the floor everything stands on: a flat dark band right across the view, the same black as the page's own floor
  const floor = new THREE.Mesh(QUAD, new THREE.MeshBasicMaterial({ color: FLOOR, depthTest: false, depthWrite: false }));
  const lip = new THREE.Mesh(QUAD, new THREE.MeshBasicMaterial({ color: LIP, depthTest: false, depthWrite: false }));
  floor.renderOrder = -10; lip.renderOrder = -9;
  floor.frustumCulled = lip.frustumCulled = false;
  scene.add(floor, lip);

  // the belt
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
    const drum = new THREE.Mesh(CYL, lam("#3b3f46")); // the roller it turns round at the far end
    drum.scale.set(BELT_H + 1, BELT_D - 3, BELT_H + 1); drum.rotation.x = Math.PI / 2;
    g.add(drum);
    g.visible = false;
    return { g, tex, parts: [slab, top, ...rails], drum, k: 0, want: 0 };
  }
  const beltA = makeBelt(ZA);
  let beltStart = 176;
  function shapeBelt(b) { // lay it out at the length it has grown to
    const len = Math.max(1, (x1 + (COUNTER_BELT * counterScale) - beltStart) * b.k);
    b.g.visible = b.k > 0.004;
    for (const m of b.parts) { m.scale.x = len; m.position.x = beltStart + len / 2; }
    b.drum.position.set(beltStart + len, (BELT_H + 1) / 2, ZA);
    b.tex.repeat.x = len / PERIOD;
  }

  const flaws = new Set(MODS.filter(mod => mod.x < 1).map(mod => mod.id));
  const production = makeProduction();
  const shipping = makeShipping({ sites: SITES, dollars: copyDollars, box: BOX, quad: QUAD, painted, calm, ce: CE, se: SE, skew: KX, release: stop, flaws,
    portrait: it => line.printIcon.sale(it),
    priceCart(order) {
      production.priceCart(order);
      // A pullback can begin between packing and dispatch.
      order.cashStage = sales.stage;
      order.cashScale = sales.cashScale;
    },
    paid(order, bill, payout, cashBundle) {
      if (up < .95) return;
      const unit = s * counterScale;
      hooks.paid({
        x: rect.left + counterOrigin.x + COUNTER.registerX*unit,
        y: rect.bottom - counterOrigin.y - COUNTER.registerY*unit,
        automatic: !order.manual || order.extras.some(entry => !entry.manual),
        shop: order.shop, orderNumber: order.orderNumber, count: 1 + order.extras.length, value: cartValue(order), bill, payout, cashKind: cashBundle[0], cashBundle,
      });
    },
  });
  const counter = new THREE.Group();
  counter.add(shipping.root);
  root.add(counter);
  let sales = { total: "" };
  let motor = printerMotion(0, 1), beltSpeed = motor.belt, travel = 0;
  line.receipt = makeReceipt(canvas.parentNode, MODS, copyDollars);
  const FONT = '"Big Shoulders", "Arial Narrow", Arial, sans-serif';
  // Extra hands use the same pixel pointers as the page.
  const dotted = {}; // look -> the drawing of that hand (POINTERS in data.js), a texel to each dot
  const dots = (look) => dotted[look] || (dotted[look] = (() => {
    const P = POINTERS[look], t = painted((x) => {
      P.rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === ".") return; x.fillStyle = P.ink[ch]; x.fillRect(i, j, 1, 1); }));
    }, 12, 16);
    t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    return t;
  })());
  document.fonts?.ready.then(() => {
    for (const p of printers) letter(p);
    food.tag.key = crateTag.key = "";
    dirty = true;
  });

  // ----- drawings of the things it eats -----
  // On the floor they are cut out like stickers, with a white edge, so they read against the dark and against each other.
  // The pictures are pixel art (art.js draws each of their pixels 3 wide), so the edge is cut in whole pixels too.
  const ART = 192, EDGE = 12, STK = ART + EDGE * 2; // a picture, the room left around it for its edge, and so a sticker
  const AROUND = []; // the edge is 2 of the picture's pixels wide, with the corners taken off
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) < 4) AROUND.push([dx * 3, dy * 3]);
  const SIL = document.createElement("canvas"), silX = SIL.getContext("2d");
  SIL.width = SIL.height = STK;
  function sticker(src, out, bare) { // bare: just the white shape of it
    out.width = out.height = STK;
    silX.globalCompositeOperation = "source-over";
    silX.clearRect(0, 0, STK, STK);
    for (const [dx, dy] of AROUND) silX.drawImage(src, EDGE + dx, EDGE + dy);
    silX.globalCompositeOperation = "source-in";
    silX.fillStyle = "#ffffff"; silX.fillRect(0, 0, STK, STK);
    const x = out.getContext("2d");
    x.clearRect(0, 0, STK, STK);
    x.drawImage(SIL, 0, 0);
    if (!bare) x.drawImage(src, EDGE, EDGE);
    return out;
  }
  const blank = () => document.createElement("canvas");
  const pools = {}; // solid sources and the locked silhouettes in the bay
  const models = new Map(), copies = [];
  line.preview = makePrintPreview(copies, models);
  function addModels(pack) {
    for (const [name, geo] of pack) models.set(name, geo);
    // Upgrade loading illustrations in place, even during a handoff.
    // Look at the slot's current owner since the last print may have left.
    for (const it of copies) {
      if (it.live && !it.paint.vertexColors && (models.has(it.w.subject) || /[+&]/.test(it.w.subject))) {
        preparePrint(it, models, QUAD, it.seed);
      }
    }
  }
  const sourcesReady = loadMiniatures().then(addModels).catch(error => console.warn("Using the printed illustrations on the line", error));
  const discoveriesReady = loadMeshes(new URL("../assets/editions/discoveries.glb.gz", import.meta.url))
    .then(addModels).catch(error => console.warn("Using the illustrated discoveries", error));
  // Fetch regular sheets on demand. The belt and Alchemy share requests.
  const printPacks = new Map();
  function loadPrint(art) {
    const file = PRINT_BY_ART.get(art)?.pack;
    if (!file || models.has(art)) return;
    if (!printPacks.has(file)) {
      const url = new URL("../assets/editions/" + file + ".glb.gz", import.meta.url);
      printPacks.set(file, loadMeshes(url).then(addModels)
        .catch(error => console.warn("Using illustrated prints for " + file, error)));
    }
    return printPacks.get(file);
  }
  const editionsReady = new Map();
  for (const { art, edition } of PRINT_BY_ART.values()) {
    if (!edition) continue;
    editionsReady.set(art, loadVoxel(new URL("../assets/editions/" + edition + ".glb", import.meta.url))
      .then(geo => addModels([[art, geo]]))
      .catch((error) => console.warn("Using the illustration for " + edition, error)));
  }
  // Borrow the line's geometry without taking ownership of it.
  line.printGeometry = async art => {
    if (!models.has(art)) {
      const print = PRINT_BY_ART.get(art);
      if (print?.pack) await loadPrint(art);
      else if (print?.edition) await editionsReady.get(art);
      else await (print ? discoveriesReady : sourcesReady);
    }
    return models.get(art) || null;
  };
  line.printIcon = makePrintIcons(renderer, line.printGeometry, models);
  const texOf = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const poolOf = (art) => pools[art] || (pools[art] = { real: null, ghost: null });
  const picture = (art) => poolOf(art).real ||= texOf(sticker(Art.make(art, 0, 64), blank()));
  const ghost = (art) => { const p = poolOf(art); return p.ghost || (p.ghost = texOf(sticker(Art.make(art, 0, 64), blank(), true))); }; // only its shape
  // One of a handful of bad copies of it. mix: everything its printer has been given, this among it: then the copy comes
  // out mixed up with the others. Now and then one that is not on the belt gets redrawn, so they keep coming out different.
  const mixes = {};
  function wrong(art, mix, print, allowed = mix) {
    const many = allowed && allowed.length > 1 ? allowed : null;
    // Retire the whole printer's cache together even when some pairs lost.
    // A PC with one source can also feature a creation from the collection.
    const key = (print || many?.join("+") || art) + "|" + (mix?.join() || "");
    const list = mixes[key] ||= [];
    const seed = () => 1 + Math.floor(Math.random() * 1e9);
    if (list.length < (print ? 1 : many ? 4 : 6)) {
      const copy = print ? 0 : seed();
      const raw = Art.make(print || art, copy, 64, print ? null : many);
      const w = { raw, c: sticker(raw, blank()), copy, subject: print || Art.copySubject(art, copy, many), used: 0 };
      list.push(w);
      return w;
    }
    const w = list[Math.floor(Math.random() * list.length)];
    if (!print && !w.used && Math.random() < 0.4) {
      w.copy = seed();
      w.subject = Art.copySubject(art, w.copy, many);
      Art.draw(w.raw, art, w.copy, many);
      sticker(w.raw, w.c);
    }
    return w;
  }
  // a printer has been given something more: the copies it used to make are finished with, as soon as the last of them is sold
  function retire(sig) {
    for (const key in mixes) {
      if (!key.endsWith("|" + sig)) continue;
      delete mixes[key];
    }
  }
  // The simulation supplies the same partner used for the next drop.
  const SHOW = 64, TURN = 0.45;
  function monitorArt(q) {
    const art = q.discovery || Art.amalgam(q.items);
    still(art); // Start loading before the first block turns over.
    return art;
  }
  const ORDER = [...Array(64).keys()].sort((a, b) => ((a * 37 + 11) % 64) - ((b * 37 + 11) % 64)); // the order the blocks go in: scattered, and the same every time
  // Keep each frame on the CRT's 64px grid so the block wipe can copy
  // either image directly. Use the illustration while its mesh loads.
  const stills = new Map();
  function still(art) {
    if (stills.has(art)) return stills.get(art).canvas;
    const frame = { canvas: Art.make(art, 0, SHOW, null, SHOW), ready: false };
    stills.set(art, frame);
    frame.paint = picture => {
      const x = frame.canvas.getContext("2d");
      x.clearRect(0, 0, SHOW, SHOW);
      x.imageSmoothingEnabled = true;
      x.imageSmoothingQuality = "high";
      x.drawImage(picture, 0, 0, SHOW, SHOW);
      frame.ready = true;
      // Look up current owners. A PC can be reassigned, removed or
      // showing the training progress bar while a pack is in flight.
      for (const p of printers) {
        if (p.face === art || p.was === art) refreshMonitor(p);
      }
    };
    line.printIcon(art).then(picture => {
      if (!picture) return;
      frame.picture = picture;
      frame.paint(picture);
    });
    return frame.canvas;
  }
  function collectIcons(add) {
    if (up <= 0) return;
    for (const p of printers) {
      if (p.empty || receiving(p)) continue;
      const frame = stills.get(p.face);
      if (frame?.picture) add(frame.picture, frame.paint);
    }
    line.receipt.collectIcons(add);
  }
  function refreshMonitor(p) {
    if (p.empty || receiving(p)) return;
    if (p.was) showOn(p, p.was, p.face, p.turned);
    else showOn(p, p.face);
  }
  // Nothing in it yet: on its screen, the corners of an empty frame and a question mark, in the amber of every light here.
  const QUERY = [".XXXX.", "XX..XX", "....XX", "...XX.", "..XX..", "......", "..XX.."];
  function showEmpty(p) {
    const x = p.shown.image.getContext("2d");
    x.clearRect(0, 0, SHOW, SHOW);
    x.fillStyle = "#7a5f2c";
    for (const [fx, fy] of [[6, 6], [48, 6], [6, 56], [48, 56]]) x.fillRect(fx, fy, 10, 2);
    for (const [fx, fy] of [[6, 6], [56, 6], [6, 48], [56, 48]]) x.fillRect(fx, fy, 2, 10);
    x.fillStyle = "#ffb347";
    QUERY.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === "X") x.fillRect(20 + i * 4, 18 + j * 4, 4, 4); }));
    p.shown.needsUpdate = true;
  }
  function showOn(p, a, b, n) { // a on its screen; with b and n, the first n of the 64 blocks turned over to b
    const x = p.shown.image.getContext("2d");
    x.clearRect(0, 0, SHOW, SHOW);
    x.drawImage(still(a), 0, 0);
    for (let i = 0; i < (n || 0); i++) {
      const bx = (ORDER[i] % 8) * 8, by = (ORDER[i] >> 3) * 8;
      x.clearRect(bx, by, 8, 8);
      x.drawImage(still(b), bx, by, 8, 8, bx, by, 8, 8);
    }
    p.shown.needsUpdate = true;
  }

  // Only the receiving printer waits for the animation. The purchase and
  // income have already been applied. Rapid placements can finish a reveal
  // early without replaying its receipt over the next choice.
  let blendFX, loading = null, shredding = null;
  const receiving = p => loading?.p === p || shredding?.p === p;
  line.blending = () => !!(loading || shredding);
  line.blend = (id, match) => {
    const p = printers.find(q => q.id === id);
    if (reducedMotion?.matches || !p || shredding) return false;
    for (const art of [match.source, match.partner, match.product]) loadPrint(art);
    finishBlend();
    blendFX ||= makeBlend(scene, models, picture);
    loading = { p, match, progress: 0 };
    p.squash = p.buzz = 0;
    p.screen.material.color.copy(p.back);
    // The combo reveal starts on the receiving monitor.
    blendFX.start(match, p.pic.getWorldPosition(new THREE.Vector3()), 24 * p.fit * s);
    return true;
  };
  function finishBlend() {
    if (!loading) return;
    const { p } = loading;
    loading = null;
    blendFX.stop();
    showOn(p, p.face);
    p.was = "";
    p.squash = p.buzz = 1;
  }

  // ----- the next source and the price tag on boxed hardware -----
  const FOOD = 58, HOPPER = 64;
  const TAG_H = 17.5, TAG_TILT = -0.07, TICKET_H = 31;
  function makeTag(parent, x, y, z) { // (x, y, z): where its string is tied on
    const c = blank(), tex = texOf(c), g = new THREE.Group();
    tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    g.position.set(x, y, z);
    g.rotation.z = TAG_TILT;
    parent.add(g);
    put(g, glow("#4b4f56"), 0.7, 4.6, 0.3, 0, -4.6, 0);                                                              // the string
    const m = face(g, QUAD, new THREE.MeshBasicMaterial({ map: tex, transparent: true }), 40, TAG_H, 1, 0, -3.6 - TAG_H / 2, 0.25); // the label: the string goes through its corner
    g.visible = false;
    return { g, m, c, tex, key: "" };
  }
  // Letter it, at the size it is drawn on screen (k: how many pixels to one of its units): what it says, and whether that
  // can be afforded ("ready"), cannot ("locked"), or is neither. Nothing to say: it is taken off.
  // title: the name to go over the words (a ticket). part: 0..1, how much of the price there is the money for.
  function priceTag(t, words, state, k, title = "", part = 0) {
    t.g.visible = !!words;
    const tall = title ? Math.max(TICKET_H, 24 / k) : Math.max(TAG_H, 13 / k), fill = state === "locked" ? Math.round(clamp(part, 0, 1) * 30) : 0; // (in thirtieths: it is only lettered again when it has moved that much)
    const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), h = Math.max(6, Math.round(tall * k * CE * dpr)), key = [words, state, h, title, fill, k.toFixed(3)].join("|");
    if (!words || key === t.key) return;
    t.key = key;
    const c = t.c, x = c.getContext("2d");
    const px = title ? h * 0.47 : h * 0.8, small = h * 0.33, font = `700 ${px.toFixed(1)}px ${FONT}`, lesser = `600 ${small.toFixed(1)}px ${FONT}`;
    x.font = font;
    const tw = x.measureText(words).width;
    x.font = lesser;
    const nw = title ? x.measureText(title).width : 0;
    const w = Math.max(h * (title ? 1.6 : 2), Math.round(title ? Math.max(nw + h * 0.66, tw + h * 0.48) : tw + h * 1.25)), wide = w / (k * dpr); // as long as its words, with room for the hole
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; t.tex.dispose(); }
    const hole = title ? [h * 0.2, h * 0.2, h * 0.075] : [h * 0.42, h * 0.4, h * 0.13]; // where its string goes through
    const limit = title ? Math.max(110, 81 / k) : Infinity;
    const scale = Math.min(1, limit / wide);
    t.m.scale.set(wide * scale, tall * scale, 1);
    t.m.position.set((wide / 2 - hole[0] / (k * dpr)) * scale, -3.6 - tall * scale / 2, 0.25);
    x.clearRect(0, 0, w, h);
    x.save();
    x.beginPath(); if (x.roundRect) x.roundRect(0, 0, w, h, h * (title ? 0.13 : 0.2)); else x.rect(0, 0, w, h);
    x.clip();
    x.fillStyle = state === "ready" ? CASH : state === "locked" ? "#c9c7bd" : PAPER;
    x.fillRect(0, 0, w, h);
    if (fill) { x.fillStyle = "#9fdcbc"; x.fillRect(0, 0, (w * fill) / 30, h); } // how far there
    x.restore();
    x.fillStyle = FLOOR;
    x.beginPath(); x.arc(hole[0], hole[1], hole[2], 0, 6.2832); x.fill();
    x.textBaseline = "middle"; x.textAlign = "left";
    if (title) {
      x.font = lesser; x.fillText(title, h * 0.4, h * 0.25);
      x.font = font; x.fillText(words, h * 0.22, h * 0.69);
    } else { x.font = font; x.fillText(words, h * 0.8, h * 0.56); }
    t.tex.needsUpdate = true;
  }
  const food = (() => {
    const machine = new THREE.Group();
    machine.position.set(PAD_X, 0, 6);
    root.add(machine);
    const shredder = makeShredder(machine, HOPPER);
    const lit = new THREE.MeshLambertMaterial({ vertexColors: true });
    const tag = makeTag(root, 0, 0, 0);
    const mat = new THREE.MeshBasicMaterial({ map: BLANK, transparent: true, alphaTest: 0.03 });
    const m = face(root, QUAD, mat, 1, 1, 1, 0, 0, 0);
    m.visible = false;
    return { m, mat, lit, tag, machine, shredder, label: "", part: 0, box: {}, lever: {},
      art: null, state: "", pop: 1, shake: 0, hop: 0 };
  })();
  let stream, carry = null, returning = null;
  line.shred = (id, art, landed, drop) => {
    const p = printers.find(p => p.id === id);
    if (reducedMotion?.matches || !p || shredding) return false;
    if (arrival?.active()) arrival.stop();
    finishBlend();
    stream ||= makeShredStream(root, PAD_X, HOPPER, CE, QUAD);
    const model = models.get(art);
    stream.start(model, model ? null : picture(art), drop);
    shredding = { p, landed, time: 0, duration: drop ? .60 : .94, progress: -1, load: 0 };
    p.squash = p.buzz = 0;
    p.screen.material.color.copy(p.back);
    return true;
  };
  let arrival, flying;
  line.arriving = () => !!arrival?.active();
  // Manual pickup can fly to the shredder while a combo finishes.
  line.pickupReady = () => !line.blending() && arrival?.ready();
  line.sourceBounds = () => arrival?.bounds(ch);
  const outline = makeSourceOutline(scene);
  line.drawSourceOutline = renderer => {
    const waiting = food.art && !shredding && (food.state === "ready" || food.state === "locked")
      && (food.m.material === food.lit || food.m.material === food.mat);
    outline(renderer, flying || (waiting && food.m), s, !!flying, calm ? 0 : clock);
  };
  const ticket = () => priceTag(food.tag, food.label, "locked", s);

  let bayOn = true, bayK = 1, baySet = false;
  let begT = 2.5;
  // Draw the selected destination on the floor as well as over the PC.
  const spot = face(root, RING, new THREE.MeshBasicMaterial({ color: CASH, transparent: true, opacity: 0, depthWrite: false }), 60, 1, 60, 0, 0.9, 0);
  let spotK = 0;
  let drops = null;
  const takes = p => !!drops && (p.empty ? drops.fresh : drops.into[p.id]);
  const boxOpen = () => drops?.box && shopSlot;
  const active = () => !!drops && !shredding && !loading;
  const canGrab = () => active() && (food.state === "ready" || food.state === "owned");
  const CRATE = { crate: true };
  const DESTINATIONS = MAX_PRINTERS; // The box takes a slot until bought.
  const ruler = document.createElement("canvas").getContext("2d"), wides = {};
  const noteWide = (text) => { // how wide a note with these words on it is, in pixels (see .droptag in the page's styles)
    if (wides[text] == null) { if (!ruler) return text.length * 8 + 14; ruler.font = '700 14px "Big Shoulders", "Arial Narrow", Arial, sans-serif'; wides[text] = ruler.measureText(text).width + text.length * 0.3 + 13; }
    return wides[text];
  };

  // ----- the PCs -----
  const printers = []; // every PC that has been bought: the printers, and after them any that stand empty
  // Phones keep every PC in reach. When the next monitor would squeeze
  // its neighbours, add a shelf above them, still feeding the same belt.
  const rack = new THREE.Group();
  root.add(rack);
  const shelves = [0, 1].map(() => put(rack, lam("#4a525b"), 1, 1, 1, 0, 0, 0));
  const legs = [-1, 1].map(() => put(rack, lam("#333942"), 1, 1, 1, 0, 0, 0));
  let narrow = false, stacked = false, rackTop = 0;
  let synced = false;
  // Each is an old desktop computer. What it prints is up on its monitor. The copies come out of a mouth in the
  // front of the case and go down a slide, in the printer's own colour, onto the belt. One with nothing in it yet
  // has an empty frame on its screen instead, and a question mark.
  const CASE_W = 46, CASE_H = 37, CASE_D = 28, FZ = CASE_D / 2;      // the case, and where its front face is
  const TAPE_W = 42, TAPE_H = 11, TAPE_Y = 30.4;                     // the strip of label tape with its name on: across the front of the case, over the chute and under the monitor
  const DARK = "#15140f";                                            // a screen with nothing on it
  const FACE_Z = -20;                                                // ...which stands this far back, clear of the belt, whatever size it is
  const cable = makePrinterCable(root, BOX, food.machine, CASE_W, hooks.chargeWires);
  let pulsePeriod = 0;
  const showCurrent = () => !calm && !reducedMotion?.matches && !document.hidden;
  document.addEventListener("visibilitychange", cable.reset);
  reducedMotion?.addEventListener?.("change", cable.reset);
  const OUT_X = -5, OUT_Y = 18.6;                                    // the middle of the mouth, on that face
  const SLIDE_Y = 15.6, SLIDE_L = 15.5, SLIDE_A = 0.36;              // the slide: where it leaves the case, how long, how steep
  const arrows = (hex) => { // the bed of a slide: chevrons pointing the way out
    const t = painted((x) => {
      x.fillStyle = hex; x.fillRect(0, 0, 64, 64);
      x.strokeStyle = shade(hex, 0.6); x.lineWidth = 7;
      for (const y of [6, 34]) { x.beginPath(); x.moveTo(12, y); x.lineTo(32, y + 16); x.lineTo(52, y); x.stroke(); }
    }, 64, 64);
    t.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshLambertMaterial({ map: t });
  };
  // q: { id (of the thing that opened it), items (everything it has been given: their pictures' names, that first), rate },
  // or nothing: an empty PC
  function addPrinter(q, instant) {
    const empty = !q, id = q ? q.id : null, rate = q ? q.rate : 0, items = q ? q.items.slice() : [], tier = items.length;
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
    const tread = face(slide, FLAT, arrows(paint), 24.4, 1, SLIDE_L, 0, 0.05, SLIDE_L / 2);
    for (const sd of [-1, 1]) put(slide, lam(paint), 1.6, 4.4, SLIDE_L, sd * 13, -1.4, SLIDE_L / 2);
    // the monitor, standing on the case: a fat old tube with what it has been given on the screen
    sign.position.set(0, CASE_H, -3);
    put(sign, lam(SHELL_DARK), 16, 2, 12, 0, 0, 0);
    put(sign, lam(SHELL_DARK), 7, 3.2, 7, 0, 2, 0);
    put(sign, lam(SHELL), 38, 30, 9, 0, 5, 2.5);
    put(sign, lam(SHELL_MID), 28, 22, 11, 0, 9, -7);
    const bezel = face(sign, QUAD, glow("#1b1e22"), 33, 25, 1, 0, 20.5, 7.15);
    const back = new THREE.Color(DARK); // its screen is dark, like the laptop's, so what is on it glows
    const screen = face(sign, QUAD, glow("#" + back.getHexString()), 31, 23, 1, 0, 20.5, 7.3);
    const view = blank();
    view.width = view.height = SHOW;
    const shown = texOf(view);
    shown.magFilter = THREE.NearestFilter;
    const pic = face(sign, QUAD, new THREE.MeshBasicMaterial({ map: shown, transparent: true }), 22, 22, 1, 0, 20.5, 7.45);
    put(sign, glow(CASH), 2, 1.2, 0.5, 15.5, 6.5, 7);
    // What the model is called and its version, on a strip of label tape stuck across the front of the case, over the
    // chute and under the monitor, not quite straight. It is part of the machine: it squashes when the machine does.
    const tapeC = blank(), tapeTex = texOf(tapeC);
    tapeTex.generateMipmaps = false; tapeTex.minFilter = THREE.LinearFilter;
    const tape = face(body, QUAD, new THREE.MeshBasicMaterial({ map: tapeTex, transparent: true }), TAPE_W, TAPE_H, 1, 0, TAPE_Y, FZ + 0.3);
    tape.rotation.z = ((printers.length * 7) % 5 - 2) * 0.012;
    tape.visible = false;
    const made = { id, items, rate, tier, empty, tape, tapeC, tapeTex, old: "", retitle: 1, name: "", ver: "", face: empty ? "" : monitorArt(q), was: "", g, body, sign, pic, shown, back, at: 0, turn: 0, turned: 0, led, slide, tread, screen, bezel, charge: 0, buzz: 0, lit: 0, near: 0, k: instant ? 1 : 0, squash: 0,
      queue: [], x: 0, y: 0, fit: 1, box: { x: 0, y: 0, hw: 0, hh: 0 } };
    made.discovery = q?.discovery;
    made.hardware = printerHardware(body, calm);
    printers.push(made);
    if (empty) showEmpty(made); else showOn(made, made.face);
    dirty = true;
  }
  // Letter a printer's tape: its name and version, white on black, at the size it is drawn on screen so the letters
  // stay sharp. While its version is going up (p.retitle 0..1): the old number, a red line struck through it; then the
  // old number squeezed out to nothing as the new one, green for a moment, opens up in its place.
  function letter(p) {
    p.tape.visible = !!p.name;
    if (!p.name) return;
    const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), w = Math.max(16, Math.round(TAPE_W * s * p.fit * dpr)), h = Math.max(6, Math.round(TAPE_H * s * p.fit * CE * dpr)); // (never less than twice over: it is stuck on a little crooked, and that needs the room)
    const c = p.tapeC, x = c.getContext("2d"), k = p.retitle;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; p.tapeTex.dispose(); } // (a texture cannot change size: it is made again)
    x.clearRect(0, 0, w, h);
    x.fillStyle = "#1b1e22";
    x.beginPath(); if (x.roundRect) x.roundRect(0, 0, w, h, h * 0.16); else x.rect(0, 0, w, h); x.fill();
    x.fillStyle = "rgba(255, 255, 255, 0.16)"; x.fillRect(h * 0.2, Math.max(1, h * 0.09), w - h * 0.4, Math.max(1, Math.round(h * 0.08))); // the shine along the top of it
    let px = h * 0.86;
    x.textBaseline = "middle"; x.textAlign = "left";
    const font = () => { x.font = `700 ${px.toFixed(1)}px ${FONT}`; };
    font();
    const gap = () => px * 0.3, wide = (t) => x.measureText(t).width;
    for (let n = 0; n < 6 && wide(p.name) + gap() + Math.max(wide(p.ver), wide(p.old || "")) > w - h * 0.5; n++) { px *= 0.93; font(); } // (a long name is lettered smaller)
    const out = k < 1 && p.old ? (k < 0.48 ? 1 : Math.max(0, 1 - (k - 0.48) / 0.24)) : 0, into = k < 1 && p.old ? Math.min(1, Math.max(0, (k - 0.48) / 0.2)) : 1; // how much of the old number is left, and of the new one is there
    const wn = wide(p.name), wo = wide(p.old || "") * out, wv = wide(p.ver) * into, y = h * 0.55;
    let at = (w - (wn + gap() + wo + wv)) / 2;
    x.fillStyle = "#f3f0e6"; x.fillText(p.name, at, y);
    at += wn + gap();
    if (wo > 0.5) { // the old number, struck out
      x.save(); x.beginPath(); x.rect(at, 0, wo, h); x.clip();
      x.globalAlpha = 0.45 + 0.55 * out; x.fillStyle = "#a0a5a8"; x.fillText(p.old, at, y);
      x.globalAlpha = 1; x.fillStyle = "#ff6b47"; x.fillRect(at - 1, y - Math.max(1, h * 0.07), (wide(p.old) + 2) * Math.min(1, k / 0.2), Math.max(2, h * 0.14));
      x.restore();
      at += wo;
    }
    if (wv > 0.5) { // the new one
      const flash = k < 1 && p.old ? Math.max(0, 1 - (k - 0.68) / 0.32) : 0;
      x.save(); x.beginPath(); x.rect(at, 0, wv + 1, h); x.clip();
      x.fillStyle = flash > 0 ? "#36d483" : "#f3f0e6"; x.fillText(p.ver, at, y);
      if (flash > 0 && flash < 1) { x.globalAlpha = 1 - flash; x.fillStyle = "#f3f0e6"; x.fillText(p.ver, at, y); }
      x.restore();
    }
    p.tapeTex.needsUpdate = true;
  }
  // The PC after the last one, which has not been bought yet: it is still in its box, standing where it will stand,
  // taped shut, with a computer printed on the front and its price hanging off the corner. (The page says what it
  // costs, and whether that can be afforded: see line.set.) A click on it buys it, and it is unpacked on the spot.
  const BOX_W = 40, BOX_H = 32, BOX_D = 28;
  const crate = new THREE.Group();
  root.add(crate);
  const cardboard = ["#b98a57", "#a67845", "#efe7d2"].map((c) => ({ m: new THREE.MeshLambertMaterial({ color: c }), c: new THREE.Color(c) })); // the card, its flaps, the tape
  const [cardM, flapM, tapeM] = cardboard.map((q) => q.m);
  put(crate, cardM, BOX_W, BOX_H, BOX_D, 0, 0, 0);
  for (const sd of [-1, 1]) { // the flaps on top, not quite shut
    const f = put(crate, flapM, BOX_W / 2 - 0.5, 1.3, BOX_D + 0.4, sd * (BOX_W / 4), BOX_H + 0.9, 0);
    f.rotation.z = -sd * 0.12;
  }
  put(crate, tapeM, 5.5, 0.6, BOX_D + 1, 0, BOX_H + 2.5, 0);          // tape along the top...
  put(crate, tapeM, 5.5, 8, 0.5, 0, BOX_H - 8, BOX_D / 2 + 0.15);     // ...and down the front
  const inkM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: painted((x) => { // what is in it, printed on the front
    x.strokeStyle = x.fillStyle = "#4f3416"; x.lineWidth = 7; x.lineJoin = "round";
    x.beginPath(); if (x.roundRect) x.roundRect(52, 8, 76, 52, 8); else x.rect(52, 8, 76, 52); x.stroke();   // a monitor
    x.fillRect(82, 60, 16, 10);                                                                              // on its stand
    x.beginPath(); if (x.roundRect) x.roundRect(28, 70, 124, 40, 6); else x.rect(28, 70, 124, 40); x.stroke(); // on a case
    x.fillRect(94, 86, 42, 7);
    x.beginPath(); x.arc(48, 90, 5, 0, 6.2832); x.fill();
  }, 180, 120) });
  face(crate, QUAD, inkM, 27, 18, 1, 0, 11.5, BOX_D / 2 + 0.25);
  const crateTag = makeTag(crate, -BOX_W / 2 + 2, BOX_H + 2.4, BOX_D / 2 + 0.6); // its price, tied to a flap
  crateTag.g.scale.setScalar(0.8);
  // A passing item must not cover what the next PC costs.
  crateTag.m.material.depthTest = false;
  crateTag.m.material.depthWrite = false;
  crateTag.m.renderOrder = 4;
  function onPriceTag(x, y) {
    // The tag swings and can extend beyond the box. Invert the screen
    // projection of its unit quad using the last frame's two axis vectors.
    const m = crateTag.m.matrixWorld.elements;
    const dx = x - m[12], dy = y - m[13];
    const halfArea = Math.abs(m[0]*m[5] - m[1]*m[4]) / 2;
    return Math.abs(dx*m[5] - dy*m[4]) < halfArea && Math.abs(dy*m[0] - dx*m[1]) < halfArea;
  }
  crate.visible = false;
  const ghostBox = { x: 0, y: 0, hw: 0, hh: 0 }, crateAt = { x: 0, y: 0, fit: 1 };
  let shopSlot = null, ghostK = 0, ghostHop = 0; // what the page says about it: { label, state: "ready" | "locked" }, or nothing (there is no more to buy just now)

  // ----- what rides the belt -----
  for (let i = 0; i < 64; i++) {
    const m = new THREE.Group(), paint = printMaterial();
    root.add(m);
    m.visible = false;
    copies.push({ m, paint, surface: makePrintSurface(paint), live: false, w: null, st: 0, t: 0, x: 0, X: 0, Y: 0, fx: 0, fy: 0, tok: 0, gold: false, tilt: 0, spin: 0, ph: 0, fit: 1,
      zo: i * 0.03 }); // (each a hair nearer than the last: two that overlap never have to fight over which is in front)
  }
  // Square glints orbit the first matched copy. One shared instanced mesh
  // suffices as there is a single training bay.
  const glints = new THREE.InstancedMesh(BOX, glow("#ffffff"), 9);
  const sparkle = new THREE.Object3D();
  for (let i = 0; i < glints.count; i++) glints.setColorAt(i, new THREE.Color(i % 3 ? "#ffb526" : "#fff1a0"));
  glints.visible = glints.frustumCulled = false;
  root.add(glints);
  // The extra hands (see line.hands). SPOTS: where each one's fingertip is, from the pointer's, in pixels (y down).
  const HAND_PX = 2, TIP = 4.5; // screen pixels to a dot of the drawing; and how many dots from its left edge the fingertip is
  const SPOTS = [[-36, 14], [40, 20], [-68, 40], [78, 50], [-30, 62], [30, 74]];
  const helpers = [];
  let handsSet = false;
  const AMBER = new THREE.Color("#ffad24"), GREEN = new THREE.Color(CASH);
  const CYAN = new THREE.Color("#52edff"), LEMON = new THREE.Color("#fff19a");
  const trails = new THREE.InstancedMesh(BOX, glow("#ffffff"), copies.length * 3);
  const trace = new THREE.Matrix4(), counterAt = new THREE.Vector3();
  trails.frustumCulled = false;
  root.add(trails);
  function trail(x, y, z, w, h, color) {
    const i = trails.count++;
    trails.setMatrixAt(i, trace.makeScale(w,h,2).setPosition(x,y,z));
    trails.setColorAt(i,color);
  }
  // End of the belt in the packing pad's projected coordinates.
  const launchX = -36;
  const inlet = { x: launchX + KX*(ZA-COUNTER_Z),
    y: (BELT_H+1)*CE + COPY/2 - SE*(ZA-COUNTER_Z), size: COPY };
  // Clicks approach from above, clear of the arc leaving the belt.
  const handInlet = { x: COUNTER.x - 27, y: 135, size: COPY };
  const after = []; // what to tell the page once this frame's moving is done
  // Record every sale. Each box holds a sample of a busy belt.
  function sell(it) {
    // The exact belt model stays reserved until it lands in the carton.
    // It may still finish loading its mesh while waiting at the counter.
    it.st = 6;
    const { item, pic, tok, gold } = it, manual = !!tok;
    toScreen(x1 + COUNTER.x * counterScale, COUNTER.height * counterScale / CE, COUNTER_Z, v);
    const x = rect.left + v.x, y = rect.bottom - v.y;
    after.push(() => {
      const shop = shipping.shop;
      function record(copy) {
        const d = { tok: copy.tok, kind: manual ? "hand" : "self", gold: copy.gold, x, y,
          worth: copy.item.x, art: copy.art, item: copy.item, price: "", by: copy.by,
          shop, snap: () => copy.pic.toDataURL() };
        hooks.sold(d);
        return d.value;
      }
      let value = record(it);
      if (it.burst) {
        for (const extra of it.burst) { value += record(extra); stop(extra); }
        it.burst = null;
      }
      const match = PRINT_BY_ART.get(item.print)?.percent || 0;
      shipping.receive({ print: it, inlet: manual ? handInlet : inlet, c: pic, item, value, by: it.by, manual, match, surge: manual && gold });
    });
  }
  function freeCopy() {
    const it = copies.find((c) => !c.live);
    return it || null;
  }
  // item: what it has come out as ({ name, stars, mods, x }); rolled here if the page did not say
  const WORK = blank();
  WORK.width = WORK.height = ART;
  function start(it, art, tok, gold, item, mix) {
    it.item = item || hooks.item(art);
    // An ordinary misprint still uses its source's distortions, with its
    // partner and permanent finish already locked at the time of the roll.
    const print = it.item.mix?.length > 1 ? null : it.item.print;
    const w = wrong(art, mix, print, it.item.mix);
    // For a random misprint the seed chooses the actual pair. Give the
    // receipt that exact title, including on a PC with many sources.
    const product = PRINT_BY_ART.get(w.subject);
    if (product && !print) it.item = { ...it.item, name: product.name, print: product.art };
    w.used++;
    Object.assign(it, { live: true, w, art, tok, gold: !!gold, t: 0, tilt: (Math.random() - 0.5) * 0.5, spin: (Math.random() - 0.5) * 5, ph: Math.random() * 6, extra: false, puff: false });
    const { mods } = it.item;
    const seed = mods.length ? 1 + Math.floor(Math.random() * 1e9) : 0;
    it.pic = w.c;
    if (mods.length) {
      it.own ||= blank();
      const x = WORK.getContext("2d");
      x.clearRect(0, 0, ART, ART);
      x.drawImage(w.raw, 0, 0);
      Art.modify(WORK, mods, seed);
      it.pic = sticker(WORK, it.own);
    }

    const from = printers.find(p => p.items.includes(art));
    it.by = it.item.by || (from?.name ? from.name + " " + from.ver : "");
    it.seed = seed;
    preparePrint(it, models, QUAD, seed);
    loadPrint(w.subject);
    it.paint.emissiveIntensity = 1;
    it.paint.emissive.set(tok ? "#8c550d" : "#000000");
    it.m.visible = true;
    return it;
  }
  function stop(it) {
    if (it.m.parent !== root) root.add(it.m);
    it.live = false;
    it.m.visible = false;
    it.w.used--;
    it.w = null;
  }

  // ----- layout -----
  const boxAt = (b, x, y, z, hw, hh) => { toScreen(x, y, z, v); b.x = v.x; b.y = v.y; b.hw = hw * s; b.hh = hh * s; };
  const counterOrigin = new THREE.Vector3();
  const hit = (b, X, Y) => Math.abs(X - b.x) <= b.hw && Math.abs(Y - b.y) <= b.hh;
  const host = canvas.parentNode, deskCard = document.getElementById("deskCard");
  // Keep the targets next in the tab order after picking up the source.
  const noteAnchor = document.getElementById("shred").nextSibling;
  const notes = Array.from({ length: DESTINATIONS }, () => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "droptag";
    el.hidden = true;
    host.insertBefore(el, noteAnchor);
    const preview = () => {
      if (carry?.art === el.dataset.art) carry.target = targetById(el.dataset.target);
    };
    el.onpointerenter = preview;
    el.onfocus = preview;
    el.onclick = () => {
      if (carry?.art === el.dataset.art) dropOn(targetById(el.dataset.target));
    };
    return { el, key: "" };
  });
  let cssKey = "", lead = 0;
  function frame(env) {
    rect = env.rect; insetB = env.inset.b;
    if (env.cw !== cw || env.ch !== ch) {
      cw = env.cw; ch = env.ch;
      camera.right = cw; camera.top = ch;
      camera.updateProjectionMatrix();
      dirty = true;
    }
    // env.lead: how much of the floor's left end the page has taken for its sign
    const width = cw - env.lead;
    narrow = width <= 700;
    const s1 = narrow ? clamp((width - 16) / 550, .5, .86)
      : clamp(width / 930, clamp((width - 24) / 570, .46, .62), 1.3);
    const rise = up * up * (3 - 2 * up);
    // Leave a slim rail below the belt for the cart and sales rate.
    const rail = 43 - s1 * SE * (ZFRONT - ZA - BELT_D/2);
    const ax1 = env.lead + (narrow ? 6 : 8 + 6 * s1), ay1 = insetB + rail + s1 * SE * ZFRONT - (1 - rise) * SINK;
    const W1 = (cw - (narrow ? 8 : 16) - ax1) / s1;
    if (Math.abs(s1 - s) + Math.abs(ax1 - ax) + Math.abs(ay1 - ay) + Math.abs(W1 - W) > 0.01) { s = s1; ax = ax1; ay = ay1; W = W1; lead = env.lead; dirty = true; }
    if (!dirty) return;
    dirty = false;
    x1 = W - COUNTER.width * counterScale;
    beltStart = narrow ? 125 : clamp(W - 510, 132, 176);
    const n = printers.length + (shopSlot ? 1 : 0);
    root.matrix.set(
      s, 0, s * KX, ax,
      0, s * CE, -s * SE, ay,
      0, s * SE, s * CE, 0,
      0, 0, 0, 1);
    root.matrixWorldNeedsUpdate = true;
    horizon = line.horizon = Math.max(0, ay + s * SE * ZBACK);                      // where the floor ends and the world begins
    line.h = Math.max(0, rail + s * (SE * (ZFRONT + 46) + CE * 91) - (1 - rise) * SINK); // up to the tops of the printers
    floor.scale.set(cw + 4, Math.max(0.001, horizon), 1); floor.position.set(cw / 2, horizon / 2, -3500);
    lip.scale.set(cw + 4, 2, 1); lip.position.set(cw / 2, horizon - 1, -3450);
    counter.position.set(x1, 0, COUNTER_Z);
    shipping.resize(s * counterScale);
    shapeBelt(beltA);
    // The PCs stand along the back of the belt, and after them the box with the next one to buy in it. A few of them are
    // big; a lot of them squeeze up.
    // The price tag has a minimum pixel size. Leave its tip clear of the
    // carton even when the printers are squeezed together on a phone.
    let first = beltStart + 40, cols = Math.max(n, 1), floorY = 0, stepY = 0;
    const room = x1 - (shopSlot ? Math.max(50, 57 / s) : 50) - first;
    let pitch = n > 1 ? Math.min(76, room / (n - 1)) : 76;
    rack.visible = narrow && n > 0;
    if (rack.visible) {
      // Keep the side lever and the dock free. Cap the rack height on
      // short screens so there is always room above it for the territory.
      const left = PAD_X + 54 + 18 / s + 5, space = x1 - left;
      if (space * s < n * 44 && ch >= 360) cols = Math.ceil(n / 2);
      const maxPitch = cols < n ? clamp(ch * .103, 34, 53) : clamp(ch * .145, 43, 66);
      pitch = Math.min(space / cols, maxPitch / s);
      first = left + pitch / 2 - KX * (FACE_Z - FZ);
      floorY = 20;
      stepY = 98 * pitch / 62;
    }
    stacked = cols < n;
    const fit = clamp(pitch / 62, .32, narrow ? 1.55 : 1.3);
    rackTop = floorY + (stacked ? stepY : 0);
    if (rack.visible) {
      const w = pitch * cols, x = first + (cols - 1) * pitch / 2, z = FACE_Z - FZ * fit;
      shelves.forEach((shelf, i) => {
        shelf.visible = !i || stacked;
        shelf.position.set(x, floorY + i * stepY - 3, z);
        shelf.scale.set(w, 6, 32 * fit);
      });
      legs.forEach((leg, i) => {
        leg.position.set(x + (i - .5) * (w - 7), rackTop / 2, z - FZ * fit);
        leg.scale.set(6, rackTop, 10 * fit);
      });
      line.h = Math.max(0, ay - insetB + s * (CE * rackTop - SE * FACE_Z + 80 * fit));
    }
    const column = i => first + i % cols * pitch;
    const row = i => floorY + (i >= cols ? stepY : 0);
    printers.forEach((p, i) => {
      p.x = column(i);
      p.y = row(i);
      p.fit = fit;
      p.g.position.set(p.x, p.y, FACE_Z - FZ * p.fit);
      boxAt(p.box, p.x, p.y + 36 * p.fit, FACE_Z - FZ * p.fit, 26 * p.fit, 39 * p.fit);
      if (narrow) {
        p.box.hw = pitch * s / 2;
        p.box.hh = Math.max(22, p.box.hh);
      }
      letter(p); // (its name is lettered at the size it is now drawn)
    });
    cable.layout(printers[0], printers);
    const gx = column(printers.length);
    if (shopSlot) { crateAt.x = gx; crateAt.y = row(printers.length); crateAt.fit = fit; } // (once it is bought it stays where it was, to be flattened by the PC that comes out of it)
    boxAt(ghostBox, gx, crateAt.y + 18 * fit, FACE_Z - (BOX_D / 2) * fit, 25 * fit, 25 * fit);
    if (narrow) {
      ghostBox.hw = pitch * s / 2;
      ghostBox.hh = Math.max(22, ghostBox.hh);
    }
    priceTag(crateTag, shopSlot ? shopSlot.label : "", shopSlot ? shopSlot.state : "", s * fit * 0.8);
    toScreen(x1, 0, COUNTER_Z, counterOrigin);
    boxAt(food.box, PAD_X, 67, 6, 44, 69);
    boxAt(food.lever, PAD_X + 54, 69, 14, 16, 20);
    food.lever.hw = Math.max(food.lever.hw, 18);
    food.lever.hh = Math.max(food.lever.hh, 21);
    ticket();
    const key = [ax, ay, s, insetB, x1, counterScale].map((n2) => n2.toFixed(2)).join();
    if (key !== cssKey) {
      cssKey = key;
      const px = (n2) => n2.toFixed(0) + "px";
      toScreen(x1, (COUNTER.height * counterScale + 2 / Math.min(1,s)) / CE, COUNTER_Z, v);
      document.documentElement.style.setProperty("--buyers-top", px(Math.max(0, v.y))); // keep upgrades clear of the packing station
      host.style.setProperty("--cart-bottom", px(insetB + 4));
      host.style.setProperty("--line-top", px(insetB + line.h));
      host.style.setProperty("--horizon", px(horizon));
    }
  }

  // ----- every frame -----
  // env: { cw, ch, rect, inset, stage, zt (how far through a zoom-out, 1 when still), pointer (page) }
  //        (positions are on the canvas, y up from its bottom edge)
  line.step = (dt, env) => {
    clock += dt;
    if (up !== upWant) up = clamp(up + (upWant > up ? 1 : -1) * dt / 0.9, 0, 1); // the floor comes up (frame lays everything out again as it does)
    frame(env);

    // the belt unrolls when there is something to put on it, and then never stops
    if (beltA.k !== beltA.want) { beltA.k = clamp(beltA.k + (beltA.want > beltA.k ? 1 : -1) * dt / 0.7, 0, 1); shapeBelt(beltA); }
    travel += dt * beltSpeed;
    if (!calm) beltA.tex.offset.x = -(travel / PERIOD) % 1;
    counter.visible = up > 0;
    counter.scale.setScalar(counterScale);

    // Now and then the machine says what it thinks of the thing in the bay.
    const held = !!carry || !!shredding;
    const crave = held || !drops ? 0 : food.state === "locked" ? 1 : 2;
    if (crave) {
      begT -= dt;
      if (begT <= 0) { begT = 7 + Math.random() * 6; const why = crave > 1 ? "ready" : "locked"; after.push(() => hooks.say && hooks.say(why)); }
    } else begT = Math.min(begT, 3);
    bayK = clamp(bayK + (bayOn ? 1 : -1) * dt / .5, 0, 1);
    const bayUp = bayK * bayK * (3 - 2 * bayK);
    food.machine.visible = bayK > .01;
    food.machine.scale.y = Math.max(.001, bayUp);
    let pull = 0, grind = 0;
    if (shredding) {
      const batch = shredding, p = batch.p;
      const t = batch.time = Math.min(1, batch.time + dt / batch.duration);
      // A half throw keeps the grip clear of the data lead on phones.
      pull = .5 * THREE.MathUtils.smoothstep(t, 0, .17) * (1 - THREE.MathUtils.smoothstep(t, .43, .75));
      grind = Math.min(1, t * 8, (1 - t) * 3);
      // Aim in line space, so a resize or newly unboxed PC moves the endpoint too.
      v.set(p.x, p.y + (CASE_H + 20.5) * p.fit, FACE_Z - (FZ - 5) * p.fit);
      batch.load = stream.step(t, v, FOOD);
    }
    food.shredder.update(calm ? 0 : clock, pull, grind, canGrab(), food.part);
    cable.group.visible = bayUp > .9 && printers[0]?.k >= 1;
    cable.step(dt, printers, receiving, showCurrent() ? pulsePeriod : 0);

    // Reuse the find itself for the drag. The pointer stays below it on touch.
    const f = food;
    f.tag.g.visible = !!f.label && !shredding;
    f.m.visible = !!f.art && !shredding;
    if (f.m.visible) {
      f.pop = Math.min(1, f.pop + dt / .35);
      f.shake = Math.max(0, f.shake - dt * 2.4);
      f.hop = Math.max(0, f.hop - dt * 2);
      const ghosted = f.state === "mystery", size = FOOD * backOut(f.pop);
      const lift = calm ? 0 : 2 + 1.8 * Math.sin(clock * 3) + 14 * Math.sin(f.hop * Math.PI);
      f.m.position.set(PAD_X + Math.sin(f.shake * 26) * 5 * f.shake, HOPPER * bayUp + size / CE / 2 + lift, 6);
      if (ghosted) f.tag.g.position.set(PAD_X - 24, HOPPER + 28, 35);
      const model = !ghosted && models.get(f.art);
      f.m.material = model ? f.lit : f.mat;
      f.m.geometry = model || QUAD;
      f.m.scale.set(size, size / CE, size);
      f.m.rotation.set(model ? -.29 : 0, model ? .12 + (calm ? 0 : .34 * Math.sin(clock * 1.7)) : 0, -.07);
      if (carry) {
        poseCarried();
      } else if (returning) {
        const u = Math.min(1, returning.time += dt / .2);
        const ease = 1 - (1 - u) ** 3;
        f.m.position.lerpVectors(returning.position, f.m.position, ease);
        f.m.scale.lerpVectors(returning.scale, f.m.scale, ease);
        if (u >= 1) returning = null;
      }
      if (!model) {
        f.mat.map = ghosted ? ghost(f.art) : picture(f.art);
        f.mat.color.set(ghosted ? "#333940" : "#ffffff");
      } else f.lit.color.setScalar(f.state === "locked" ? .85 : 1.35);
    }
    flying = shredding ? null : arrival?.step(dt, env, food, s);
    const mark = active() && carry ? 1 : 0;
    spotK += (mark - spotK) * Math.min(1, dt * 8);
    let used = 0, over = null, labelTop = 0;
    if (mark) {
      // Stagger the gain labels over their PCs. If that takes too many
      // rows, use named targets so crowded phone layouts remain legible.
      const where = [], edges = [];
      function option(p, quote) {
        const { x, fit } = p === CRATE ? crateAt : p;
        const half = noteWide(quote.short) / 2 + 6;
        let row = 0;
        while (edges[row] > x * s - half) row++;
        edges[row] = x * s + half;
        where.push({ p, quote, x, fit, row });
      }
      for (const p of printers) if (takes(p)) option(p, takes(p));
      if (boxOpen()) option(CRATE, drops.box);
      // Name each mobile destination, even with only a few machines.
      // On a short landscape phone, fit six per row below the heading.
      const grid = narrow || edges.length > 2;
      const cols = narrow ? Math.min(Math.max(1, where.length), clamp(Math.floor((cw - 12) / (ch < 360 ? 83 : 93)), 3, 6)) : 4;
      const cell = Math.min(108, (cw - 12) / cols), rows = Math.ceil(where.length / cols);
      const left = clamp((printers[0].box.x + (shopSlot ? ghostBox : printers.at(-1).box).x - cell * cols) / 2, 6, cw - 6 - cell * cols);
      where.forEach(({ p, quote, x, fit, row }, i) => {
        const note = notes[i], el = note.el, { id, name, short } = quote;
        const selected = carry.target === p;
        const normal = (CASE_H + 62) * fit;
        toScreen(x, rackTop + normal + 14 * fit, FACE_Z, v);
        // Right-align a short last row, leaving the source unobstructed.
        const col = i % cols + (i >= (rows - 1) * cols ? rows * cols - where.length : 0);
        const px = Math.round(grid ? left + (col + .5) * cell : v.x);
        const lift = grid ? (rows - 1 - Math.floor(i / cols)) * 43 : row * 30;
        const clear = grid && where.length % cols === 0 ? food.box.y + food.box.hh + 6 : 0;
        const py = Math.round(Math.max(clear, v.y + Math.max(0, 12 - fit * s * 9)) + lift);
        // Measure from the actual top row, including clearance above the hopper.
        labelTop = Math.max(labelTop, py + (grid ? 33 : 21));
        const badgeWidth = narrow ? Math.round(cell - 8) + "px" : "";
        const key = [food.art, id, short, px, py, grid, badgeWidth, selected].join("|");
        if (note.key !== key) {
          note.key = key;
          el.textContent = short;
          el.style.left = px + "px";
          el.style.bottom = py + "px";
          el.style.width = badgeWidth;
          el.classList.toggle("over", selected);
          el.classList.toggle("match", !!quote.match);
          el.dataset.target = id;
          el.dataset.art = food.art;
          if (grid) el.dataset.name = name; else delete el.dataset.name;
          el.setAttribute("aria-label", "Drop on " + name + " · " + short);
          el.setAttribute("aria-pressed", selected);
        }
        el.hidden = false;
        used++;
        if (!selected) return;
        over = p;
        spot.position.set(x, (p === CRATE ? crateAt : p).y + .9, FACE_Z - FZ * fit + 2);
        spot.scale.setScalar(62 * fit);
      });
    }
    const cursor = env.pointer;
    const target = carry ? over : !line.preview.active && !line.blending() && cursor &&
      printers.find(p => p.k >= 1 && hit(p.box, cursor.x - rect.left, rect.bottom - cursor.y));
    if (target && (carry || !target.empty)) {
      const at = target === CRATE ? crateAt : target;
      const mode = !carry ? "read" : target === CRATE ? "box" : target.empty ? "empty" : "aim";
      toScreen(at.x, rackTop + (CASE_H + 56) * at.fit, FACE_Z, v);
      hooks.focus(target.id, mode, rect.left + v.x, rect.bottom - (carry ? labelTop + 18 : v.y));
    } else hooks.focus(null);
    spot.material.opacity = over ? .9 * spotK : 0;
    for (let i = used; i < notes.length; i++) if (!notes[i].el.hidden) notes[i].el.hidden = true;


    // The next PC, in its box: it pops up when there is one to buy, and is squashed flat as the PC comes out of it. Full
    // colour when it can be afforded, dull when it cannot; it shakes its head if it is asked for and cannot be had.
    ghostK += ((shopSlot ? 1 : 0) - ghostK) * Math.min(1, dt * (shopSlot ? 7 : 14));
    ghostHop = Math.max(0, ghostHop - dt * 2.4);
    const can = !!shopSlot && shopSlot.state === "ready", gf = crateAt.fit, out = shopSlot ? Math.max(0.001, backOut(Math.min(1, ghostK))) : 1;
    crate.visible = ghostK > 0.02;
    crate.position.set(crateAt.x + Math.sin(ghostHop * 26) * 4 * ghostHop, crateAt.y, FACE_Z - (BOX_D / 2) * gf);
    if (shopSlot) crate.scale.setScalar(gf * out * (over === CRATE ? 1.09 : 1));
    else crate.scale.set(gf * (1 + 0.3 * (1 - ghostK)), gf * Math.max(0.001, ghostK * ghostK), gf * (1 + 0.3 * (1 - ghostK)));
    if (can !== crate.userData.can) { // (only when it changes)
      crate.userData.can = can;
      for (const q of cardboard) q.m.color.copy(q.c).multiplyScalar(can ? 1 : 0.58);
      inkM.opacity = can ? 0.85 : 0.5;
    }
    if (narrow) {
      // A short row can give the price less than one label's width.
      // Let it overhang the dock side, never the next PC's monitor.
      const shift = Math.max(0, .4 * crateTag.m.scale.x - 29);
      crateTag.g.position.set(shift - .8 * crateTag.m.position.x, BOX_H + 36, BOX_D / 2 + .6);
      crateTag.g.rotation.z = 0;
    } else {
      crateTag.g.position.set(-BOX_W / 2 + 2, BOX_H + 2.4, BOX_D / 2 + .6);
      crateTag.g.rotation.z = TAG_TILT + (can && !calm ? 0.07 * Math.sin(clock * 5 + 1) : 0);
    }

    // Choose between ready printers in proportion to their base rates.
    const running = beltA.k >= 1;
    const working = printers.filter(p => !p.empty && !receiving(p) && p.k >= 1);
    // Let production keep the next sample in reserve if several printers
    // already have future belt slots. Never build up a queue of hidden meshes.
    if (running && !copies.some(it => it.live && it.st === 3 && it.t < -.5)) {
      // The first example after training takes the next paid print slot.
      const samples = working.filter(p => p.queue.length);
      const p = production.next(samples.length ? samples : working);
      if (p) print(p);
    }
    for (const p of printers) {
      p.hardware(dt, clock);
      p.k = Math.min(1, p.k + dt / 0.45);
      p.squash = Math.max(0, p.squash - dt * motor.recovery);
      const heat = p.charge;
      if (heat > 0) {
        p.charge = Math.max(0, heat - dt / .46);
        p.bezel.material.color.set("#1b1e22").lerp(AMBER, p.charge);
        p.tread.material.emissive.copy(AMBER).multiplyScalar(.72 * p.charge ** 2);
      }
      p.g.scale.setScalar(Math.max(0.001, backOut(p.k)) * p.fit * (1 + 0.09 * p.near));
      p.body.scale.set(1 + 0.13 * p.squash, 1 - 0.22 * p.squash, 1 + 0.13 * p.squash);
      p.sign.position.y = CASE_H * (1 - 0.22 * p.squash) + 6 * Math.sin(p.squash * Math.PI);          // the monitor hops
      if (receiving(p)) {
        const job = shredding || loading;
        const load = shredding ? job.time : blendFX.step(dt, p.pic.getWorldPosition(v), s * p.g.scale.x, ch);
        const blocks = Math.ceil((shredding ? job.load : load) * 6);
        if (blocks !== job.progress) {
          const ctx = p.shown.image.getContext("2d");
          ctx.clearRect(0, 0, SHOW, SHOW);
          for (let i = 0; i < 6; i++) {
            ctx.fillStyle = i >= blocks ? "#514635" : blocks === 6 ? CASH : shredding ? "#66f6ff" : "#ffbe40";
            ctx.fillRect(3 + 10 * i, 24, 8, 16);
          }
          p.shown.needsUpdate = true;
          job.progress = blocks;
        }
        if (load === 1) {
          if (shredding) {
            shredding = null;
            p.was = "";
            showOn(p, p.face);
            p.squash = p.buzz = 1;
            after.push(job.landed);
          } else {
            finishBlend();
            after.push(job.match.landed);
          }
        }
        continue;
      }
      if (p.retitle < 1) { p.retitle = Math.min(1, p.retitle + dt / 1.1); letter(p); }                // its version is going up: the old number is struck out, and the new one pushes it off the tape
      if (p.was && (p.turn += dt) >= 0) { // turn the old picture into the new one in blocks
        const n = calm ? 64 : Math.min(64, Math.ceil((p.turn / TURN) * 8) * 8); // eight blocks at a time
        if (n >= 64) { p.was = ""; showOn(p, p.face); }
        else if (n !== p.turned) { p.turned = n; showOn(p, p.was, p.face, n); }
      }
      p.slide.rotation.x = SLIDE_A + 0.16 * Math.sin(p.squash * Math.PI);                              // and the slide kicks
      const feed = p.tread.material.map.offset;
      if (!calm && !p.empty && p.k >= 1) feed.y = (feed.y + dt * motor.rollers) % 1;
      p.led.visible = calm || heat > 0 || p.squash > .2 || Math.sin(feed.y * 2 * Math.PI + p.x) > -.5;
      p.lit += ((mark && takes(p) ? 1 : 0) - p.lit) * Math.min(1, dt * 8);                              // valid destination
      p.near += ((p === over ? 1 : 0) - p.near) * Math.min(1, dt * 12);                                 // selected destination
      if (p.buzz > 0 || p.lit > .01 || heat > 0) {
        p.buzz = Math.max(0, p.buzz - dt * 3.2);
        p.screen.material.color.copy(p.back).lerp(CYAN, p.buzz * 0.85).lerp(LEMON, p.charge ** 2).lerp(GREEN, p.lit * (0.45 + 0.25 * Math.sin(clock * 7)));
      }
      if (p.empty) p.pic.material.opacity = calm ? 0.85 : 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(clock * 2.2)); // its question glows and fades, slowly
    }

    // copies
    glints.visible = false;
    trails.count = 0;
    const endX = x1 + handInlet.x * counterScale, endY = handInlet.y * counterScale / CE;
    toScreen(endX, endY, COUNTER_Z, counterAt);
    const shelfZ = COUNTER_Z + COUNTER.z * counterScale;
    const shelfSize = handInlet.size * counterScale;
    const baseY = BELT_H + 1 + COPY / CE / 2;
    for (const it of copies) {
      if (!it.live || it.st === 6) continue;
      it.t += dt;
      it.m.visible = it.t >= 0; // (one of several made by the same click: they come out one after another)
      if (it.t < 0) continue;
      // One surface shader per reusable slot, with no extra belt geometry.
      // The hover view picks up this copy's phase when it is selected.
      it.effectTime = calm ? .7 : clock + it.ph;
      it.surface.update(it.effectTime, !it.tok);
      let size = COPY, rot = it.tilt, flat = 1;
      if (it.st === 0) { // it pops out where it was made, and hangs there just long enough to see how wrong it is
        const k = Math.min(1, it.t / 0.2);
        size = (POP / s) * (k < 0.55 ? mix(0.3, 1.25, k / 0.55) : mix(1.25, 1, (k - 0.55) / 0.45));
        toLocal(it.X, it.Y + 24 * k, 96, v);
        if (k >= 1) { it.st = it.puff ? 5 : 1; it.t = 0; it.fx = it.X; it.fy = it.Y + 24; }
      } else if (it.st === 5 && it.order) { // desk sale, before there is a shipping station
        const k = Math.min(1, it.t / (calm ? .14 : .37)), t = k * k * (3 - 2 * k);
        const order = it.order;
        size = mix(POP, order.width, t) / s;
        rot *= 1 - t;
        toLocal(mix(it.fx, order.left + order.width/2 - rect.left, t) - 32 * Math.sin(k * Math.PI),
          mix(it.fy, rect.bottom - (order.top + order.height/2), t), 96, v);
        if (k >= 1) { stop(it); continue; }
      } else if (it.st === 5) { // a click while the floor rises
        const k = Math.min(1, it.t / 0.34);
        size = (POP / s) * (1 - 0.5 * k);
        rot = it.tilt + k * it.spin * 0.35;
        toLocal(it.fx + it.tilt * 70 * k, it.fy + 52 * k * (2 - k), 96, v);
        if (!it.paint.transparent) it.paint.needsUpdate = true;
        it.paint.transparent = true;
        it.paint.opacity = 1 - 0.75 * k * k;
        if (k >= 1) { stop(it); continue; }
      } else if (it.st === 1) { // A click skips the queue, even on a full belt.
        const k = Math.min(1, it.t / (calm ? .22 : .53));
        const arc = calm ? 0 : Math.min(100, 25 + Math.abs(counterAt.x - it.fx) * .085, Math.max(0, ch - it.fy - 30));
        const fly = u => toLocal(mix(it.fx, counterAt.x, u), mix(it.fy, counterAt.y, u*u) + arc * 4*u*(1-u), mix(96, shelfZ, u**5), v);
        if (!calm && !it.extra) {
          for (let j = 3; j >= 1; j--) {
            fly(Math.max(0,k-j*.031));
            const w = (7-j*1.45)/s;
            trail(v.x, v.y, v.z, w, w, j%2 ? AMBER : LEMON);
          }
        }
        fly(k);
        // Helper hands fan out at the pointer and fold into the main
        // copy early so even a full set leaves one clear trail.
        if (it.extra && k >= .39) { stop(it); continue; }
        size = mix(POP / s, shelfSize, k**3) * (it.extra ? 1-k/.39 : 1);
        rot = it.tilt + Math.sin(Math.PI*k) * it.spin * .11;
        if (k >= 1) { sell(it); continue; }
      } else if (it.st === 3) { // out of its printer: it feeds out of the mouth lying flat, goes down the slide, and stands up on the belt
        const k = Math.min(1, it.t / it.feed), f = it.fit, sheet = COPY * 0.62;
        const sn = Math.sin(SLIDE_A), cs = Math.cos(SLIDE_A), len = SLIDE_L * f;      // the slide, at this printer's size
        const y0 = it.shelf + SLIDE_Y * f, z0 = FACE_Z + 0.6 * f, x0 = it.x + OUT_X * f;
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
        if (k >= 1) { it.x += (it.t - it.feed) * beltSpeed; it.st = 2; it.t = 0; }
      } else if (it.st === 2) { // riding the belt
        it.x += beltSpeed * dt;
        const land = it.t < 0.18 ? Math.sin((it.t / 0.18) * Math.PI) * 4 : 0;
        v.set(it.x, baseY + land + Math.abs(Math.sin(clock * 9 + it.ph)) * 1.2, ZA);
        rot = it.tilt + Math.sin(clock * 7 + it.ph) * 0.05;
        trail(it.x, BELT_H+2, ZA+BELT_D/2, COPY*.84, 2.4, CYAN);
        if (it.x >= x1 + launchX) { sell(it); continue; }
      }
      // The first matched print pops up and tilts so its raised
      // details are visible, then settles back into the flow of copies.
      let turn = 0;
      if (it.item.showcase && !calm && it.st === 2 && it.t < 1.1) {
        const t = it.t / 1.1;
        const lift = Math.sin(Math.PI * t) ** 2 * clamp((x1 - it.x) / 80, 0, 1);
        size += lift * 32;
        v.y += lift * 92;
        turn = lift * (1.6 - 1.8 * t);
        if (lift > 0.08) {
          glints.visible = true;
          for (let j = 0; j < glints.count; j++) {
            const a = j * Math.PI * 2 / glints.count + t * 0.9, r = size * (0.68 + 0.14 * Math.sin(27 * j));
            sparkle.position.set(v.x + Math.cos(a) * r, v.y + Math.sin(a) * r / CE, v.z + 4);
            sparkle.scale.setScalar(lift * (3.7 + 1.9 * Math.sin(17 * t + 7 * j)));
            sparkle.rotation.z = a * 2;
            sparkle.updateMatrix();
            glints.setMatrixAt(j, sparkle.matrix);
          }
          glints.instanceMatrix.needsUpdate = true;
        }
      }
      it.m.position.set(v.x, v.y, v.z + it.zo);
      it.m.scale.set(size * it.stretch, (size / CE) * flat, size * flat);
      const sway = calm ? 0 : Math.sin(3.2 * clock + it.ph);
      it.m.rotation.set(-.29, (.04 + .32 * sway + turn) * flat, rot * .65 + (it.flipped ? Math.PI : 0));
    }

    trails.visible = trails.count > 0;
    if (trails.visible) {
      trails.instanceMatrix.needsUpdate = true;
      trails.instanceColor.needsUpdate = true;
    }

    // The extra hands follow the pointer, each a little behind the last, and press when it does.
    const handy = !!env.hand && !!env.pointer, hx = handy ? env.pointer.x - rect.left : 0, hy = handy ? rect.bottom - env.pointer.y : 0;
    helpers.forEach((h, i) => {
      const tx = hx + h.dx, ty = hy - h.dy;
      if (handy) { // (it starts from where the pointer is, not from wherever it was last seen)
        if (h.k < 0.02) { h.x = hx; h.y = hy; }
        const f = Math.min(1, dt * (22 - i * 2.2));
        h.x += (tx - h.x) * f; h.y += (ty - h.y) * f;
        h.born = Math.max(0, h.born - dt * 1.5);
      }
      h.k += ((handy ? 1 : 0) - h.k) * Math.min(1, dt * 14);
      h.press += ((env.press ? 1 : 0) - h.press) * Math.min(1, dt * (env.press ? Math.max(12, 34 - i * 5) : 14));
      h.m.visible = h.k > 0.02;
      if (!h.m.visible) return;
      const dot = HAND_PX * h.big * (0.4 + 0.6 * h.k) * (1 - 0.13 * h.press) * (1 + 0.7 * Math.sin(h.born * Math.PI)); // (a new one swells for a moment, to be seen)
      const bob = calm ? 0 : Math.sin(clock * 3.2 + i * 1.9) * 2;
      toLocal(h.x + h.flip * (6 - TIP) * dot, h.y - 8 * dot + bob + 4 * h.press, 150, v);
      h.m.position.copy(v);
      h.m.scale.set((h.flip * 12 * dot) / s, (16 * dot) / s / CE, 1);
      h.m.rotation.z = h.flip * (0.1 + 0.05 * i) * (1 - h.press);
    });

    while (after.length) after.shift()();
    if (counter.visible) shipping.step(dt);
    line.receipt.update(up > .95, shipping.latest(), sales);
    line.printIcon.step(clock, collectIcons);
    line.preview.tick(dt);
  };
  // art: which of the things it has been given this copy is mostly of (any of them, if not said)
  function print(p) {
    const it = freeCopy();
    if (!it) return;
    p.squash = 1;
    const sample = p.queue.shift();
    const art = sample?.art || p.items[Math.floor(Math.random() * p.items.length)];
    start(it, art, 0, false, sample?.item, p.items);
    // Lock the feed time of each print. An upgrade mid-slide must never
    // jerk the copy forward or put the next one on the same patch of belt.
    it.feed = motor.feed;
    // Reserve space where the slide meets the belt. A downstream PC
    // sometimes needs a fraction of a second to let a passing print clear.
    const spaces = [];
    for (const other of copies) {
      if (!other.live || it === other) continue;
      if (other.st === 3) spaces.push(other.x + (other.t + it.feed - other.feed) * beltSpeed);
      if (other.st === 2) spaces.push(other.x + it.feed * beltSpeed);
    }
    const spacing = Math.max(COPY + 4, beltSpeed * shipping.pitch);
    let delay = 0;
    for (const x of spaces.sort((a,b) => b-a)) {
      const gap = x + delay * beltSpeed - p.x;
      if (Math.abs(gap) < spacing) delay += (spacing - gap) / beltSpeed;
    }
    it.st = 3; it.x = p.x; it.shelf = p.y; it.fit = p.fit; it.t = -delay;
  }

  // ----- what the page and the scene can ask of it -----
  // The printers it has, in order: [{ id, items, rate, name, ver, discovery }] (see addPrinter; name and ver: what the model is called
  // and its version, for the label over it); how many more PCs stand empty after them; and
  // the next one to buy, { label: its price, state: "ready" | "locked" }, or nothing if there is none to buy just now.
  // A printer that has been given something more since last time shows it on its monitor straight away, and from then
  // on mixes it into its copies. An empty PC that has had something put in it becomes that printer where it stands.
  line.set = (list, spare = 0, shop = null) => {
    const first = !synced, want = list.concat(Array.from({ length: spare }, () => null));
    synced = true;
    if (printers.length > want.length || printers.some((p, i) => (p.empty ? false : !want[i] || want[i].id !== p.id))) { // (not the same PCs: start again)
      finishBlend();
      if (shredding) { stream.stop(); shredding = null; }
      while (printers.length) { const p = printers.pop(); retire(p.items.join()); p.shown.dispose(); p.tapeTex.dispose(); root.remove(p.g); }
      dirty = true;
    }
    want.forEach((q, i) => {
      const p = printers[i];
      if (!p) { addPrinter(q, first); return; }
      if (!q) return; // (still empty)
      p.rate = q.rate;
      if (q.name !== p.name || q.ver !== p.ver) { // it has been trained, or trained again: the old version is struck out and the new one takes its place
        const old = p.name === q.name ? p.ver : "";
        p.name = q.name; p.ver = q.ver;
        p.old = old; p.retitle = old && !first && !calm ? 0 : 1;
        letter(p);
      }
      if (p.empty) { // something has been put in it
        Object.assign(p, { empty: false, id: q.id, items: q.items.slice(), tier: q.items.length, at: 0, turn: 0, turned: 0, squash: 1, buzz: 1 });
        p.pic.material.opacity = 1;
        p.discovery = q.discovery;
        p.face = monitorArt(q); p.was = "";
        showOn(p, p.face);
        return;
      }
      // Assigning a print changes the screen without changing the sources.
      // A training reveal already in flight will land on the latest face.
      const sameItems = p.items.join() === q.items.join();
      if (sameItems && p.discovery === q.discovery) return;
      if (!sameItems && loading?.p === p) finishBlend();
      retire(p.items.join());
      p.items = q.items.slice(); p.tier = p.items.length;
      p.discovery = q.discovery;
      const next = monitorArt(q);
      p.was = first || sameItems || p.face === next ? "" : p.face;
      p.face = next; p.turn = 0; p.turned = 0;
      if (!p.was && !receiving(p)) showOn(p, p.face);
      p.squash = 1; p.buzz = 1;
    });
    if (!!shop !== !!shopSlot) dirty = true; // (the box takes a place on the line)
    shopSlot = shop;
    priceTag(crateTag, shop ? shop.label : "", shop ? shop.state : "", s * crateAt.fit * 0.8);
    beltA.want = want.length ? 1 : 0;
    if (first) { beltA.k = beltA.want; dirty = true; }
  };
  // The floor and shredder rise after unlocking the first PC.
  line.raise = (on) => { upWant = on ? 1 : 0; if (!upSet) { up = upWant; upSet = true; dirty = true; } };
  line.bay = (on) => { bayOn = !!on; if (!baySet) { bayK = bayOn ? 1 : 0; baySet = true; } };
  // The ongoing rhythm follows chip output. Only a new purchase, including
  // an install by the intern, gets the full spark effect.
  line.produced = production.add;
  document.addEventListener("visibilitychange", production.reset);
  line.flow = (copies, income) => {
    pulsePeriod = income.chips ? currentPeriod(income.boost) : 0;
    if (showCurrent() && sales.chips !== undefined) {
      if (pulsePeriod && (income.chips > sales.chips || income.electricity > sales.electricity)) cable.fire();
    }
    sales = income;
    shipping.setCapacity(income.basketSize);
    motor = printerMotion(copies, income.boost);
    beltSpeed = motor.belt;
  };
  // The UI supplies the loaded source and current per-PC quotes.
  line.offer = (art, state, label, where, more) => {
    const f = food;
    if (state === "world" && (f.state !== state || art !== f.art)) {
      arrival ||= makeSourceFlight(scene, hooks.sourcePoint, calm);
      arrival.start(art);
      f.pop = 1;
    } else if (f.state === "world" && state !== "world" && art === f.art) {
      arrival.launch();
    }
    drops = where;
    f.label = art && state === "mystery" ? label : "";
    f.state = art ? state : "";
    f.part = more.part;
    ticket();
    if (art === f.art) return;
    carry = returning = null;
    f.art = art;
    f.pop = state === "world" || calm ? 1 : 0;
  };
  // Saved printers can appear before their illustrations. Invalidate any
  // stand-ins without interrupting a load already playing on the CRT.
  function refreshPictures() {
    for (const [art, frame] of stills) {
      if (!frame.ready && !SPRITES[art]) Art.draw(frame.canvas, art, 0, null, SHOW);
    }
    for (const key in pools) {
      if (SPRITES[key] || !pools[key].real) continue;
      const texture = pools[key].real;
      sticker(Art.make(key, 0, 64), texture.image);
      texture.needsUpdate = true;
    }
    for (const p of printers) {
      if (p.empty || (p.items.length < 2 && !p.discovery)) continue;
      retire(p.items.join());
      if (receiving(p)) continue;
      if (p.face.includes("&")) p.face = Art.amalgam(p.items);
      refreshMonitor(p);
    }
  }
  window.addEventListener("hybrids", refreshPictures);
  window.addEventListener("editions", refreshPictures);
  // The main click has a paid token. Each helper's copy follows it
  // without generating another sale or changing the passive queue.
  line.copy = (pageX, pageY, art, tok, gold, item, n = 1) => {
    const counterOpen = up > .95, from = printers.find(q => q.items.includes(art));
    const order = !counterOpen && deskCard?.getBoundingClientRect();
    const X = pageX - rect.left, Y = rect.bottom - pageY;
    if (from && hit(from.box,X,Y)) from.squash = 1;
    // Rapid taps while the first print is still popping up share its flight.
    // Each gets its own paid token, rolled item and collection event.
    const lead = counterOpen && copies.find(it => it.live && it.tok && it.st === 0 && !it.puff && it.t < .17);
    let sent = false;
    for (let i = 0; i < n; i++) {
      const h = i ? helpers[i - 1] : null, busy = copies.reduce((a, c) => a + (c.live ? 1 : 0), 0);
      if (i && (!h || busy > 24)) break; // (when the belt is crowded, one a click is plenty)
      const it = freeCopy();
      if (!it) break;
      start(it, art, i ? 0 : tok, gold, i ? null : item, from ? from.items : null);
      if (lead) {
        it.st = 6;
        it.m.visible = false;
        (lead.burst ||= []).push(it);
        return true;
      }
      it.order = order?.width ? order : null;
      it.st = 0; it.t = -.018 * i; it.extra = i > 0; it.puff = !counterOpen;
      it.X = X + (h ? h.dx : 0); it.Y = Y - (h ? h.dy : 0);
      if (!i) sent = counterOpen;
    }
    return sent;
  };
  line.sample = (art, item) => {
    const p = printers.find(q => q.items.includes(art));
    if (p) {
      loadPrint(item.print);
      // A quick reassignment supersedes the previous preview, but never a
      // training sample or a print that has already left the machine.
      if (item.featured) p.queue = p.queue.filter(sample => !sample.item.featured);
      p.queue.push({ item, art });
    }
  };
  // what is under this point on the page, if any part of the line is
  line.pick = (pageX, pageY) => {
    const X = pageX - rect.left, Y = rect.bottom - pageY;
    if (food.state === "world" && arrival?.hit(X, Y)) return { what: "source", art: food.art };
    if (active() && hit(food.lever, X, Y)) return { what: "food" };
    if (bayOn && !shredding && food.state !== "world" && food.art && hit(food.box, X, Y)) return { what: "food" };
    if (shopSlot && crate.visible && crateTag.g.visible && onPriceTag(X, Y)) return { what: "buy", onTag: true };
    for (const p of printers) if (p.k >= 1 && hit(p.box, X, Y)) {
      return p.empty ? { what: "slot" } : { what: "printer", art: p.items[Math.floor(Math.random() * p.items.length)], onTag: narrow && Y >= p.box.y };
    }
    // Keep the lid and price tag usable even as a tall print rolls past.
    if (shopSlot && hit(ghostBox, X, Y)) return { what: "buy", onTag: Y >= ghostBox.y - 2 };
    const px = s * counterScale;
    if (up > .95 && shipping.hit((X - counterOrigin.x)/px, (Y - counterOrigin.y)/px)) return { what: "shipping" };
    if (Y <= horizon && Y >= insetB) return { what: "floor" };
    return null;
  };
  // A drop always resolves to a specific PC. Empty space never falls
  // through to the recommended model, the checkout or an ordinary click.
  function targetById(id) {
    if (id === "box") return boxOpen() ? CRATE : null;
    return printers.find(p => p.k >= 1 && takes(p)?.id === id);
  }
  function aim(x, y) {
    const X = x - rect.left, Y = rect.bottom - y;
    if (!active() || X < 0 || X > cw || Y < insetB || Y > ch) return null;
    // Captured pointer events still belong to the canvas over a gain label.
    // Prefer the exact badge, then the closest PC inside its padded bounds.
    const surface = document.elementFromPoint(x, y);
    const note = surface?.closest(".droptag");
    if (note && note.dataset.art === carry.art) return targetById(note.dataset.target);
    if (surface !== canvas) return null;
    if (boxOpen() && crate.visible && (hit(ghostBox, X, Y) || onPriceTag(X, Y))) return CRATE;
    let nearest = null, distance = Infinity;
    for (const p of printers) {
      if (!takes(p) || p.k < 1) continue;
      const b = p.box, dx = Math.abs(X - b.x), dy = Y - b.y;
      if (dx > Math.max(21, b.hw + 7) || dy < -b.hh - 4 || dy > b.hh + 16) continue;
      const score = stacked ? dx * dx + dy * dy : dx;
      if (score < distance) { nearest = p; distance = score; }
    }
    return nearest;
  }
  function poseCarried() {
    const m = food.m, p = carry.target === CRATE ? crateAt : carry.target;
    const size = p ? clamp(29 * p.fit * s, 19, 41) : clamp(54 * s, 32, 62);
    let X = carry.x - rect.left, Y = rect.bottom - carry.y + size * .77;
    if (p) {
      const top = carry.target === CRATE ? BOX_H + 29 : CASE_H + 46;
      toScreen(p.x, p.y + top * p.fit, FACE_Z, v2);
      X = v2.x;
      Y = v2.y + size * .36;
    }
    toLocal(clamp(X, size / 2, cw - size / 2), Math.min(Y, ch - size / 2), 112, m.position);
    m.scale.set(size / s, size / (CE * s), size / s);
    m.rotation.z = p ? 0 : -.09;
  }
  function dropOn(target) {
    if (!carry) return;
    carry.target = target;
    const quote = target === CRATE ? drops?.box : target && takes(target);
    if (quote && carry.art === food.art && active()) {
      poseCarried();
      const m = food.m;
      const pose = { position: m.position.clone(), size: m.scale.x, rotation: m.rotation.clone() };
      if (hooks.place(carry.art, quote.id, pose)) {
        carry = null;
        return;
      }
      if (target === CRATE) ghostHop = 1;
      hooks.hint("locked");
    }
    line.cancel();
  }
  line.canGrab = canGrab;
  line.grab = (x, y) => {
    if (!canGrab()) { food.shake = 1; hooks.hint(food.state); return false; }
    if (arrival?.active()) arrival.stop();
    returning = null;
    carry = { art: food.art, x, y, target: null };
    return true;
  };
  line.dragTo = (x, y) => {
    if (!carry) return;
    carry.x = x; carry.y = y;
    carry.target = aim(x, y);
  };
  line.release = (x, y, keep) => {
    if (!carry) return;
    if (keep) {
      // A single tap picks up the source. Park it clear of the hopper
      // until a second tap, a key press or the next pointer movement.
      carry.x = rect.left + food.box.x;
      carry.y = rect.bottom - food.box.y;
      carry.target = null;
      return;
    }
    line.dragTo(x, y);
    dropOn(carry.target);
  };
  line.cancel = () => {
    if (!carry) return;
    if (!calm) returning = { position: food.m.position.clone(), scale: food.m.scale.clone(), time: 0 };
    carry = null;
    hooks.cancel();
  };
  line.holding = () => !!carry;
  line.aimed = () => carry?.target === CRATE ? "box" : carry?.target && takes(carry.target)?.id;
  // The extra hands: one for each upgrade to clicking, in the order they were bought (their looks: see POINTERS).
  // They keep close to the pointer while it is over something to click, and each presses when it does.
  line.hands = (looks) => {
    if (looks.join() === helpers.map((h) => h.look).join()) return;
    while (helpers.length) root.remove(helpers.pop().m);
    looks.forEach((look, i) => {
      const P = POINTERS[look] || POINTERS.hand, at = SPOTS[i % SPOTS.length];
      const m = face(root, QUAD, new THREE.MeshBasicMaterial({ map: dots(POINTERS[look] ? look : "hand"), transparent: true, alphaTest: 0.5, depthTest: false, depthWrite: false }), 1, 1, 1, 0, 0, 0);
      m.renderOrder = 8; m.visible = false;
      helpers.push({ m, look, flip: P.flip ? -1 : 1, big: P.big || 1, dx: at[0], dy: at[1], x: 0, y: 0, k: 0, press: 0, born: handsSet ? 1 : 0 });
    });
    handsSet = true;
  };
  line.nudge = () => { if (food.art) food.hop = 1; };
  line.pad = () => ({
    x: rect.left + food.box.x, y: rect.bottom - food.box.y,
    top: rect.bottom - food.box.y - food.box.hh,
  });
  line.shop = () => {
    toScreen(crateAt.x, crateAt.y + BOX_H * crateAt.fit, FACE_Z - (BOX_D / 2) * crateAt.fit, v);
    return { x: rect.left + ghostBox.x, y: rect.bottom - ghostBox.y, top: rect.bottom - v.y };
  };
  line.no = () => { ghostHop = 1; };
  line.printerScreen = (index) => {
    const p = printers[index];
    if (!p?.box.hw) return null;
    toScreen(p.x, p.y + (CASE_H + 20.5) * p.fit, FACE_Z - (FZ - 7.3) * p.fit, v);
    return { x: rect.left + v.x, y: rect.bottom - v.y };
  };
  line.where = (id) => { // where on the page that printer's monitor is (id: of what opened it), if there is such a printer
    const p = printers.find((q) => q.id === id);
    if (!p) return null;
    toScreen(p.x, rackTop + (CASE_H + 44) * p.fit, FACE_Z, v);
    return { x: rect.left + v.x, y: rect.bottom - v.y };
  };
  return line;
}
