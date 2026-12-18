// ---------- the line: where the copies go ----------
// The machine's floor: a dark strip along the bottom of the view with the machinery standing on it. It is
// drawn over the world and stays put on screen, so it looks the same at every scale while the territory
// behind it zooms out from a desk to a planet. Left to right:
//
//   the bay        a scanning pedestal, with the next thing it wants standing
//                  on it, the way a museum shows something precious. A ticket is tied to the thing: its name
//                  over its price, which fills up as the money for it comes in. A velvet rope on two brass posts
//                  keeps hands off it until it is bought: then the rope is cut, and it and its posts go. Arrows
//                  painted on the floor run from the pedestal to the PCs, to say where it goes. If it is somewhere
//                  you do not own yet, only its shadow stands there, behind the rope, and the ticket says where.
//                  Picking it up is buying it: the money leaves there and then, its price comes off, and it
//                  is yours (it bobs on its pedestal until it is put somewhere). It can be dragged, or picked up with
//                  one click and put down with the next. Where you put it is the choice: into an empty PC, and that
//                  PC becomes a printer of it; onto a printer you already have, which adds it to everything else
//                  that one has been given; or onto the box the next PC is in, which buys that PC for it. While it
//                  is in your hand, each place it could go is marked with an arrow and with what it would earn
//                  there. (The page hangs a sign over the bay.)
//   the PCs        each is an old desktop computer, and each one is bought: after the last of them stands the
//                  next one, still in its box, with its price on it, and a click on that buys it. The first one
//                  starts out printing what the laptop was copying by hand. Any other new one stands
//                  empty, its screen asking for something, until something is put into it. From then on
//                  it is a printer, and a model: it has a name and a version, lettered on a strip of label
//                  tape stuck across its case, and the version goes up each time it is given something more. Its monitor
//                  shows what it has been given: one thing, or, if it has been given several, what they are
//                  together. Bad copies come out of a mouth in the case and down a slide onto the belt: of
//                  the one thing, or of two of its things as one.
//   the belt       it carries the copies: the printers', and the ones you make by clicking, which pop
//                  out wherever you clicked (one under every hand you have) and are thrown onto it.
//   THE INTERNET   the biggest computer on the line, at the end of the belt. Its screen is a shop that buys
//                  anything: each copy hops up into the page, a hand clicks BUY, and it is sold.
//
// GPUs do not have a line of their own. They make the printers print more: bright chips of work fly
// down from the racks out in the territory into the printers, and each one comes out as another copy.
//
// None of it is there to begin with. The floor comes up from under the view when the page says so (line.raise), the
// belt and the internet arrive with the first PC, and the pedestal when there is something to put on it (line.bay).
//
// It is laid out in "line units" (a pixel or so each) in a frame that is tipped toward you and
// leans sideways a little, like a drawing of a workbench: x runs along the belt, y is up, z is
// toward you. scene.js draws it after the world and tells it where things in the world are on screen.

import * as THREE from "../vendor/three.module.min.js";
import { printerHardware, serviceBay } from "./upgrade-visuals.js";
import { copyGeometry } from "./belt-voxels.js";
import { makeScanner, loadVoxel } from "./scanner.js";

const TILT = 0.56, CE = Math.cos(TILT), SE = Math.sin(TILT), KX = 0.3;
const PAD_X = 50, X0 = 176;                          // along it: the bay, and where the belt starts
const ZA = 4;                                        // across it: the belt (the printers stand behind it)
const ZBACK = 58, ZFRONT = 44;                       // how far the floor runs behind the middle of the line, and in front of it
const BELT_D = 28, BELT_H = 8;
const NET_Z = -14;                                   // the internet: where its screen stands
const NET_WIDE = 136, NET_TALL = 92, NET_BELT = 50;  // ...as built: how wide and tall it is, and how far the belt runs on under it. It is drawn bigger than that (netS).
const RUN = 230;                                     // belt speed, units a second
const PERIOD = 26;                                   // one chevron
const COPY = 34, POP = 58;                           // a copy on the belt; and the moment it pops out, in pixels
const FLOOR = "#15171a", LIP = "#2a2e34", PAPER = "#fbfaf4", PAINT = "#d79a2c", CASH = "#36d483"; // (the page's colours: see style.css)
const COLORS = ["#d2694c", "#6f97c4", "#e6c648", "#7fb564", "#b392d0", "#e8a659", "#5faaa0", "#dd8fa6"];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const backOut = (k) => { const c = 1.9, u = k - 1; return 1 + (c + 1) * u * u * u + c * u * u; }; // overshoots, then settles

// hooks: sold(d) something reached the internet. d = { tok, kind, gold, x, y (page position of where the money appears),
//                worth (what this copy's quality and extras do to its price), art (what it is a copy of), item (what it came out as),
//                by (the model that printed it), shop (where it sold), snap() (a picture of it) }; the page fills in d.price, the
//                words for what it fetched, to go on the shop's screen
//        item(art) what a copy of that thing has come out as: { name, stars, mods, x } (see rollItem in game.js)
//        buy(at) you have picked the food up for the first time: the page pays for it and answers whether it could. at: where, on the page
//        eat(art) the food was dropped into an empty PC, and has gone in;  give(id, art) ...or onto that printer (the id of what opened it)
//        hint(why) it was poked instead of dragged, or is not ready, or there is no PC it could go into ("nopc")
//        say(why) the machine has something to say about the food in the bay: "ready" | "locked"
//        hold(on) the food is in your hand, or no longer is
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
  const SINK = 470; // how far down the whole floor is (pixels) while it is out of sight
  let up = 1, upWant = 1, upSet = false; // 0: the floor is under the view, 1: it is up
  let netS = 1.55; // how much bigger than built the internet is drawn: the biggest thing on the line, but less so where the line is short
  let rect = { left: 0, bottom: 0 }, insetB = 0, horizon = 80;
  const v = new THREE.Vector3(), v2 = new THREE.Vector3(), v0 = new THREE.Vector3();
  const toScreen = (x, y, z, out) => out.set(ax + s * (x + KX * z), ay + s * (y * CE - z * SE), 0);
  // the point on the upright sheet at depth z that is drawn at (X, Y): anything on screen can be reached this way
  const toLocal = (X, Y, z, out) => out.set((X - ax) / s - KX * z, ((Y - ay) / s + z * SE) / CE, z);
  const line = { scene, camera, h: 130, horizon: 80 };

  // ----- parts -----
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 28), QUAD = new THREE.PlaneGeometry(1, 1), BALL = new THREE.SphereGeometry(0.5, 18, 12);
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
  const service = serviceBay(root, calm);
  function shapeBelt(b) { // lay it out at the length it has grown to
    const len = Math.max(1, (x1 + (NET_BELT * netS) - X0) * b.k);
    b.g.visible = b.k > 0.004;
    for (const m of b.parts) { m.scale.x = len; m.position.x = X0 + len / 2; }
    b.drum.position.set(X0 + len, (BELT_H + 1) / 2, ZA);
    b.tex.repeat.x = len / PERIOD;
  }

  // THE INTERNET: the biggest computer on the line, with a modem blinking on top of it. Its screen is a shop
  // window that keeps changing shops (SITES in data.js). Whatever reaches the end of the belt hops up into the
  // page and is bought: the page names it, rates it out of five, lists whatever extra it came out with, and
  // says what it went for. A hand cursor clicks the button and it is stamped SOLD.
  const net = new THREE.Group();
  root.add(net);
  const NZ = 0, NX = 68, PW = 696, PH = 384, PU = 6;                      // in its own frame: its screen is at z = 0 and its middle at x = 68. The page, in canvas pixels, and pixels to a unit
  const SCREEN_W = PW / PU, SCREEN_H = PH / PU, SCREEN_Y = 47;            // the screen, and how high its middle is
  const onPage = (px, py, out) => out.set(NX - SCREEN_W / 2 + px / PU, SCREEN_Y + SCREEN_H / 2 - py / PU, NZ + 0.3); // a spot on the page, in the internet's own frame
  put(net, lam(SHELL_DARK), 66, 5, 30, NX, 0, NZ - 15);
  put(net, lam(SHELL_DARK), 24, 6, 14, NX, 5, NZ - 15);
  put(net, lam(SHELL), SCREEN_W + 12, SCREEN_H + 12, 14, NX, SCREEN_Y - SCREEN_H / 2 - 6, NZ - 7); // the front of the tube
  put(net, lam(SHELL_MID), SCREEN_W - 14, SCREEN_H - 6, 22, NX, SCREEN_Y - SCREEN_H / 2 + 3, NZ - 25); // and the back of it
  face(net, QUAD, glow("#1b1e22"), SCREEN_W + 4, SCREEN_H + 4, 1, NX, SCREEN_Y, NZ + 0.15);
  put(net, glow(CASH), 3, 1.6, 0.5, NX + SCREEN_W / 2 + 1, SCREEN_Y - SCREEN_H / 2 - 4.6, NZ);
  const pageCanvas = document.createElement("canvas");
  pageCanvas.width = PW; pageCanvas.height = PH;
  const pageTex = new THREE.CanvasTexture(pageCanvas);
  pageTex.colorSpace = THREE.SRGBColorSpace;
  face(net, QUAD, new THREE.MeshBasicMaterial({ map: pageTex }), SCREEN_W, SCREEN_H, 1, NX, SCREEN_Y, NZ + 0.3);
  const FONT = '"Big Shoulders", "Arial Narrow", Arial, sans-serif';
  const FRAME = { x: 18, y: 90, w: 276 }, COL = { x: 314, w: PW - 314 - 18 }, BUY = { x: PW - 18 - 164, y: 290, w: 164, h: 76 };
  const SHOPS = typeof SITES !== "undefined" && SITES.length ? SITES : [{ name: "The Internet", bar: "#1b1e22", ink: "#f3f0e6", btn: "#36d483", word: "BUY" }];
  const EXTRAS = typeof MODS !== "undefined" ? MODS : [];
  let bought = null, shop = 0, shopT = 0; // the last thing it bought: { c: the drawing of it, item, price }; which shop is up, and for how long it has been
  function drawPage() {
    const x = pageCanvas.getContext("2d"), site = SHOPS[shop % SHOPS.length], it = bought && bought.item;
    const box = (bx, by, bw, bh, r) => { x.beginPath(); if (x.roundRect) x.roundRect(bx, by, bw, bh, r); else x.rect(bx, by, bw, bh); x.fill(); };
    const fit = (text, size, weight, max) => { // the font at which this fits in `max` pixels, down to about two thirds of the size asked for
      let px = size;
      x.font = `${weight} ${px}px ${FONT}`;
      const w = x.measureText(text).width;
      if (w > max) { px = Math.max(size * 0.68, (size * max) / w); x.font = `${weight} ${px.toFixed(1)}px ${FONT}`; }
      return px;
    };
    x.fillStyle = "#f5f6f0"; x.fillRect(0, 0, PW, PH);
    // the top of the window: three buttons, and whichever shop this is at the moment
    x.fillStyle = site.bar; x.fillRect(0, 0, PW, 72);
    [["#ff6b47", 28], ["#ffb347", 58], ["#36d483", 88]].forEach(([c, cx]) => { x.fillStyle = c; x.beginPath(); x.arc(cx, 36, 10, 0, 6.2832); x.fill(); });
    x.textBaseline = "middle"; x.textAlign = "left"; x.fillStyle = site.ink;
    fit(site.name, 56, 800, PW - 136);
    x.fillText(site.name, 116, 39);
    // what it has just bought
    x.fillStyle = "#e3e1d6"; box(FRAME.x, FRAME.y, FRAME.w, FRAME.w, 12);
    if (bought) x.drawImage(bought.c, FRAME.x + 6, FRAME.y + 6, FRAME.w - 12, FRAME.w - 12);
    else { x.fillStyle = "#b5b2a7"; x.textAlign = "center"; x.font = "800 180px " + FONT; x.fillText("?", FRAME.x + FRAME.w / 2, FRAME.y + FRAME.w / 2 + 8); }
    // its name, on one line or two
    x.textAlign = "left"; x.fillStyle = "#15171a";
    const name = it ? it.name : "Nothing sold yet", words = name.split(" ");
    x.font = "700 42px " + FONT;
    let first = name, rest = "";
    if (x.measureText(name).width > COL.w) { // break it where the two halves come out most even
      let best = 1e9;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(" "), b2 = words.slice(i).join(" "), wide = Math.max(x.measureText(a).width, x.measureText(b2).width);
        if (wide < best) { best = wide; first = a; rest = b2; }
      }
    }
    const size = fit(rest && x.measureText(rest).width > x.measureText(first).width ? rest : first, 42, 700, COL.w);
    x.fillText(first, COL.x, rest ? 108 : 128);
    if (rest) x.fillText(rest, COL.x, 108 + size * 1.02);
    // how good it is, out of five
    for (let i = 0; i < 5; i++) {
      x.fillStyle = it && i < it.stars ? "#f2a52c" : "#d3d0c5";
      x.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 8.5 : 19; x.lineTo(COL.x + 19 + i * 41 + Math.cos(a) * r, 190 + Math.sin(a) * r); }
      x.fill();
    }
    // whatever extra it came out with, and what each does to the price
    const tags = it ? it.mods.map((id) => EXTRAS.find((m) => m.id === id)).filter(Boolean).map((m) => ({ text: m.name + " \u00d7" + m.x, up: m.x >= 1 })) : [];
    if (!tags.length) tags.push({ text: it ? "Nothing special" : "", plain: true });
    let tagPx = 31;
    for (;;) { // they share one line: shrink until they do
      x.font = `700 ${tagPx}px ${FONT}`;
      if (tags.reduce((a, t) => a + x.measureText(t.text).width + tagPx * 0.9 + 8, -8) <= COL.w || tagPx <= 22) break;
      tagPx -= 1;
    }
    let tx = COL.x;
    for (const t of tags) {
      if (!t.text) continue;
      const w = x.measureText(t.text).width + tagPx * 0.9;
      x.fillStyle = t.plain ? "#e3e1d6" : t.up ? "#bfecd4" : "#f8cbbd"; box(tx, 220, w, tagPx * 1.5, 8);
      x.fillStyle = t.plain ? "#6b7176" : t.up ? "#075c31" : "#96230a"; x.fillText(t.text, tx + tagPx * 0.45, 220 + tagPx * 0.79);
      tx += w + 8;
    }
    // what it went for, and the button
    x.fillStyle = "#0b7740";
    const price = bought && bought.price ? bought.price : "";
    fit(price, 70, 800, BUY.x - COL.x - 10);
    x.fillText(price, COL.x, BUY.y + BUY.h / 2 + 5);
    x.fillStyle = site.btn; box(BUY.x, BUY.y, BUY.w, BUY.h, 12);
    x.fillStyle = "#15171a"; x.textAlign = "center";
    fit(site.word, 54, 800, BUY.w - 20);
    x.fillText(site.word, BUY.x + BUY.w / 2, BUY.y + BUY.h / 2 + 4);
    pageTex.needsUpdate = true;
  }
  // the button lights up when it is pressed, and a stamp lands on the thing
  onPage(BUY.x + BUY.w / 2, BUY.y + BUY.h / 2, v0);
  const press = face(net, QUAD, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false }), BUY.w / PU, BUY.h / PU, 1, v0.x, v0.y, NZ + 0.45);
  const stampCanvas = document.createElement("canvas");
  stampCanvas.width = 288; stampCanvas.height = 128;
  const stampTex = new THREE.CanvasTexture(stampCanvas);
  stampTex.colorSpace = THREE.SRGBColorSpace;
  function drawStamp() {
    const x = stampCanvas.getContext("2d");
    x.clearRect(0, 0, 288, 128);
    x.strokeStyle = x.fillStyle = "#e2401c"; x.lineWidth = 9;
    x.beginPath(); if (x.roundRect) x.roundRect(8, 8, 272, 112, 14); else x.rect(8, 8, 272, 112); x.stroke();
    x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 96px " + FONT;
    x.fillText("SOLD", 144, 69);
    stampTex.needsUpdate = true;
  }
  onPage(FRAME.x + FRAME.w / 2, FRAME.y + FRAME.w / 2, v0);
  const FRAME_AT = v0.clone(), FRAME_SIZE = (FRAME.w - 12) / PU;
  const stamp = face(net, QUAD, new THREE.MeshBasicMaterial({ map: stampTex, transparent: true, opacity: 0, depthWrite: false }), 36, 16, 1, FRAME_AT.x, FRAME_AT.y - 6, NZ + 0.7);
  stamp.rotation.z = 0.24;
  // the hand that does the buying: a pointer like the one on every screen, drawn here dot by dot
  const dotted = {}; // look -> the drawing of that hand (POINTERS in data.js), a texel to each dot
  const dots = (look) => dotted[look] || (dotted[look] = (() => {
    const P = POINTERS[look], t = painted((x) => {
      P.rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === ".") return; x.fillStyle = P.ink[ch]; x.fillRect(i, j, 1, 1); }));
    }, 12, 16);
    t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    return t;
  })());
  const handTex = dots("hand");
  const HAND_W = 19.5, HAND_H = 26;
  const hand = face(net, QUAD, new THREE.MeshBasicMaterial({ map: handTex, transparent: true, alphaTest: 0.5 }), HAND_W, HAND_H, 1, 0, 0, NZ + 4);
  onPage(BUY.x + BUY.w * 0.66, BUY.y + BUY.h * 0.55, v0);
  const HAND_AT = new THREE.Vector3(v0.x + HAND_W * 0.125, v0.y - HAND_H * 0.5, NZ + 4); // so that its fingertip is on the button
  // the modem on top: a row of lights that never stop
  put(net, lam("#2c3036"), 46, 6, 18, NX + 22, SCREEN_Y + SCREEN_H / 2 + 6, NZ - 17);
  const leds = [];
  for (let i = 0; i < 6; i++) leds.push(put(net, glow(CASH), 3.2, 1.8, 0.6, NX + 5 + i * 6.6, SCREEN_Y + SCREEN_H / 2 + 8, NZ - 8));
  drawPage(); drawStamp();
  if (document.fonts && document.fonts.load) { // it is lettered again once its typefaces have arrived
    Promise.all([document.fonts.load('800 60px "Big Shoulders"'), document.fonts.load('900 96px "Big Shoulders"'), document.fonts.load('700 12px "Big Shoulders"'), document.fonts.load('600 12px "Big Shoulders"')]).then(() => { drawPage(); drawStamp(); for (const p of printers) letter(p); food.tag.key = crateTag.key = ""; dirty = true; }, () => {});
  }
  let netKick = 0, click = 0, stamped = 0, netK = 0; // (netK: how far it has come up: it arrives with the belt)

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
  const editions = new Map();
  for (const { edition } of RECIPES.values()) {
    if (!edition) continue;
    loadVoxel(new URL("../assets/editions/" + edition + ".glb", import.meta.url))
      .then((geo) => editions.set(edition, geo))
      .catch((error) => console.warn("Using the procedural voxel print for " + edition, error));
  }
  const texOf = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const poolOf = (art) => pools[art] || (pools[art] = { real: null, ghost: null });
  const solid = (art) => poolOf(art).real ||= copyGeometry(Art.make(art, 0, 64), art);
  const ghost = (art) => { const p = poolOf(art); return p.ghost || (p.ghost = texOf(sticker(Art.make(art, 0, 64), blank(), true))); }; // only its shape
  // One of a handful of bad copies of it. mix: everything its printer has been given, this among it: then the copy comes
  // out mixed up with the others. Now and then one that is not on the belt gets redrawn, so they keep coming out different.
  const mixes = {};
  function wrong(art, mix, print) {
    const many = mix && mix.length > 1 ? mix : null;
    const key = (print || art) + "|" + (many ? many.join() : "");
    const list = mixes[key] ||= [];
    const seed = () => 1 + Math.floor(Math.random() * 1e9);
    if (list.length < (print ? 1 : many ? 4 : 6)) {
      const raw = Art.make(print || art, print ? 0 : seed(), 64, print ? null : many);
      const w = { raw, c: sticker(raw, blank()), geo: null, used: 0, dead: false };
      list.push(w);
      return w;
    }
    const w = list[Math.floor(Math.random() * list.length)];
    if (!print && !w.used && Math.random() < 0.4) {
      Art.draw(w.raw, art, seed(), many);
      sticker(w.raw, w.c);
      w.geo?.dispose();
      w.geo = null;
    }
    return w;
  }
  // a printer has been given something more: the copies it used to make are finished with, as soon as the last of them is sold
  function retire(sig) {
    for (const key in mixes) {
      if (!key.endsWith("|" + sig)) continue;
      for (const w of mixes[key]) { if (w.used) w.dead = true; else w.geo?.dispose(); }
      delete mixes[key];
    }
  }
  // What is on a printer's monitor: the thing it was given or, if it has been given several, what they are together
  // (Art.amalgam: the two of them drawn as one, or more than two stuck in a clump). When it is given something more,
  // what was there breaks up into blocks that turn over, a few at a time, into what it is now.
  const SHOW = 64, TURN = 0.45;
  const monitorArt = (items) => (items.length === 2 && RECIPES.get(items.slice().sort().join("+"))?.edition) || Art.amalgam(items);
  const ORDER = [...Array(64).keys()].sort((a, b) => ((a * 37 + 11) % 64) - ((b * 37 + 11) % 64)); // the order the blocks go in: scattered, and the same every time
  const stills = {}; // art -> the thing itself, a screen pixel to each of its own
  const still = (art) => stills[art] || (stills[art] = (() => {
    const c = blank(), x = c.getContext("2d");
    c.width = c.height = SHOW;
    x.imageSmoothingEnabled = false;
    x.drawImage(Art.make(art, 0, 64), 0, 0, SHOW, SHOW);
    return c;
  })());
  // Nothing in it yet: on its screen, the corners of an empty frame and a question mark, in the amber of every light here.
  // (The shop's screen says "nothing sold yet" the same way.)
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

  // ----- the next new thing to feed it -----
  // It stands in the bay: on a pedestal at the near end of the line, with its price tied to the pedestal.
  // state: "locked" too dear · "ready" you can afford it · "owned" bought, and yours to feed · "mystery" it is somewhere
  // you do not own yet.   st: "" at rest · "drag" in your hand · "give" going into a PC · "back" on its way back
  const FOOD = 58, PLINTH = 64; // how big it stands, and how tall the pedestal under it is: tall enough to stand well clear of the floor's far edge, against the sky
  // A price tag: a paper label on a string, tied to the thing it is the price of and hanging off it, a little crooked.
  // As long as what it says. Grey paper while that cannot be afforded; green when it can, and then it swings.
  // The thing on the pedestal has a ticket instead: its name in small letters over its price, and while it cannot be
  // afforded yet the ticket fills with green from the left, as far as the money has got.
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
    const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), h = Math.max(6, Math.round(tall * k * CE * dpr)), key = [words, state, h, title, fill].join("|");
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
    const plinth = new THREE.Group();
    plinth.position.set(PAD_X, 0, 6);
    root.add(plinth);
    const scan = makeScanner(plinth, PLINTH);
    const lit = new THREE.MeshLambertMaterial({ vertexColors: true });
    const shade = face(plinth, DISC, new THREE.MeshBasicMaterial({ color: "#5d5747", transparent: true, opacity: 0, depthWrite: false }), 30, 1, 14, 0, PLINTH + 0.15, 0); // its shadow on the slab: it floats a little
    const tag = makeTag(root, 0, 0, 0); // its price, tied to the thing itself and hanging down in front of the pedestal
    const mat = new THREE.MeshBasicMaterial({ map: BLANK, transparent: true, alphaTest: 0.03 });
    const m = face(root, QUAD, mat, 1, 1, 1, 0, 0, 0);
    m.visible = false;
    return { x: PAD_X, m, mat, lit, tag, shade, plinth, scan, label: "", title: "", part: 0, box: { x: 0, y: 0, hw: 0, hh: 0 }, show: 1,
      art: null, state: "", st: "", t: 0, pop: 1, shake: 0, hop: 0, fx: 0, fy: 0, teach: false };
  })();
  const foods = [food];
  const ticket = () => priceTag(food.tag, food.label, food.state === "mystery" ? "locked" : food.state, s, food.state === "mystery" ? "" : food.title, food.part);

  // The rope: red velvet, on two brass posts, across the front of the pedestal, the way a museum keeps hands off. It is
  // up for as long as the thing is not yours, whether or not you could afford it. Buying the thing cuts it: it parts
  // in the middle, each half swings down against its post, and then posts and rope sink out of sight. The next thing
  // comes with a rope of its own.
  const POST_H = 26, POST_X = 33, POST_Z = 24, ROPE_N = 14, HALF = ROPE_N / 2, ROPE_TOP = POST_H + 1.2, SAG = 6.5;
  const barrier = new THREE.Group();
  barrier.position.set(PAD_X, 0, 6 + POST_Z);
  root.add(barrier);
  {
    const brass = lam("#c9a44c"), shadow = lam("#84662a");
    for (const sd of [-1, 1]) {
      put(barrier, shadow, 10, 1.5, 10, sd * POST_X, 0, 0, CYL);          // its foot
      put(barrier, brass, 2.6, POST_H, 2.6, sd * POST_X, 1.5, 0, CYL);     // the post
      put(barrier, brass, 5.4, 5.4, 5.4, sd * POST_X, POST_H + 0.4, 0, BALL); // and the knob on top, which the rope hooks onto
    }
  }
  const velvet = lam("#b5202c");
  const rope = Array.from({ length: ROPE_N }, () => { const m = new THREE.Mesh(BOX, velvet); barrier.add(m); return m; });
  const halves = [0, 1].map(() => Array.from({ length: HALF + 1 }, () => [0, 0, 0])); // each half of it, from its post to the middle
  let cutK = 0, cutSet = false, gone = 0, barK = 0, shaken = false; // 0: strung across, 1: cut and hanging; how long it has hung there; and how far the posts are up
  function hangRope(k, shake) { // lay it out: part of the way (k) from strung across to cut, each half hanging from its post
    const e = k * k * (3 - 2 * k), drop = ROPE_TOP - 1.3, half = POST_X + 1.2; // how far down a post a half hangs before it reaches the floor, and how long a half is
    halves.forEach((pts, sd) => {
      const dir = sd ? -1 : 1, px = -dir * POST_X; // (the left half runs right from its post, the right half left)
      pts.forEach((pt, i) => {
        const u = i / HALF, at = u * half, w = u * 0.5;
        const sx = px + dir * u * POST_X, sy = ROPE_TOP - SAG * 4 * w * (1 - w) + (shake ? Math.sin(shake * 30 + w * 9) * 2.2 * shake * Math.sin(w * Math.PI) : 0); // strung across, sagging (and shaking, if it has just been tugged)
        const hx = px + dir * (at <= drop ? 1.8 : 1.8 + at - drop), hy = at <= drop ? ROPE_TOP - at : 1.3; // hanging down its post, the last of it on the floor
        const swing = Math.sin(e * Math.PI) * 7 * u; // (the cut end flies up and out a little before it falls)
        pt[0] = mix(sx, hx, e) - dir * swing * 0.3; pt[1] = mix(sy, hy, e) + swing * 0.6; pt[2] = mix(0, 2.6 * Math.min(1, at / drop), e);
      });
    });
    rope.forEach((m, i) => {
      const pts = halves[i < HALF ? 0 : 1], j = i < HALF ? i : i - HALF, a = pts[j], b = pts[j + 1], dx = b[0] - a[0], dy = b[1] - a[1];
      m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      m.rotation.z = Math.atan2(dy, dx);
      m.scale.set(Math.hypot(dx, dy) + 0.9, 2.5, 2.5);
    });
  }
  hangRope(0, 0);

  // Arrows painted on the floor, from the pedestal to where the PCs stand: which way the thing goes. They are only
  // paint until it can be taken; then they light, one after another.
  const PAINT_LIT = new THREE.Color("#ffc65c"), PAINT_DULL = new THREE.Color(PAINT);
  const chevTex = painted((x) => {
    x.strokeStyle = "#ffffff"; x.lineWidth = 11; x.lineCap = "square"; x.lineJoin = "miter";
    x.beginPath(); x.moveTo(18, 6); x.lineTo(44, 32); x.lineTo(18, 58); x.stroke();
  }, 64, 64);
  const chevs = [0, 1, 2, 3].map((i) => face(root, FLAT, new THREE.MeshBasicMaterial({ map: chevTex, color: PAINT, transparent: true, opacity: 0, depthWrite: false }), 13, 1, 20, 101 + i * 19, 0.35, -26));
  let goK = 0; // how much they are lit
  let carried = null, looked = false; // it is in your hand (or on its way into a PC); the pointer is over it
  let bayOn = true, bayK = 1, baySet = false; // the pedestal: whether it is up, and how far
  let begT = 2.5, wasHeld = false;
  const drag = { X: 0, Y: 0, vx: 0, x0: 0, y0: 0 };
  // the mark on the floor for what the thing in your hand would do: where its printer would stand, with an arrow bobbing over it
  const spot = face(root, RING, new THREE.MeshBasicMaterial({ color: CASH, transparent: true, opacity: 0, depthWrite: false }), 60, 1, 60, 0, 0.9, 0);
  const arrow = face(root, QUAD, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, map: painted((x) => {
    x.lineJoin = "round";
    x.beginPath(); x.moveTo(9, 12); x.lineTo(55, 12); x.lineTo(32, 54); x.closePath();
    x.lineWidth = 7; x.strokeStyle = "#15171a"; x.stroke();
    x.fillStyle = CASH; x.fill();
  }, 64, 64) }), 1, 1, 1, 0, 0, 0);
  arrow.renderOrder = 6;
  let spotK = 0;
  // What it could do, while it is in your hand: drops.fresh, become a printer of its own in the empty PC (or null if
  // there is none); drops.into, the printers it could be mixed into; drops.box, have the PC that is still in its box
  // bought for it (or null if that cannot be afforded as well). Each target has a gain and a match flag.
  let drops = null, notesDim = false;
  const takes = (p) => !!drops && (p.empty ? drops.fresh != null : drops.into[p.id] != null); // could it go into this PC?
  const CRATE = { crate: true }; // (the box, as somewhere to put it)
  const boxOpen = () => !!drops && drops.box != null && !!shopSlot && shopSlot.state === "ready";
  // The PC the thing in your hand is over, of those it could go into (or the box). It need not be right on it: the
  // nearest one within reach counts (they are small, on a phone).
  const dragSize = () => clamp(54 * s, 30, 61);
  const dragLift = () => dragSize() * 0.76;
  function aimed() {
    if (!drops) return null;
    let best = null, least = 1;
    for (const p of printers) {
      if (!takes(p) || p.k < 1) continue;
      const d = Math.hypot(drag.X - p.box.x, drag.Y - p.box.y) / Math.max(46, p.box.hw + 26);
      if (d < least) { least = d; best = p; }
    }
    if (boxOpen()) {
      const d = Math.hypot(drag.X - ghostBox.x, drag.Y - ghostBox.y) / Math.max(46, ghostBox.hw + 26);
      if (d < least) { least = d; best = CRATE; }
    }
    return best;
  }
  const marks = [arrow]; // one over each place it could go
  let pcPitch = 66; // how far apart the PCs stand, as they are laid out now
  const ruler = document.createElement("canvas").getContext("2d"), wides = {};
  const noteWide = (text) => { // how wide a note with these words on it is, in pixels (see .droptag in the page's styles)
    if (wides[text] == null) { if (!ruler) return text.length * 8 + 14; ruler.font = '700 14px "Big Shoulders", "Arial Narrow", Arial, sans-serif'; wides[text] = ruler.measureText(text).width + text.length * 0.3 + 13; }
    return wides[text];
  };
  for (let i = 1; i < 13; i++) { const m = new THREE.Mesh(QUAD, arrow.material); m.renderOrder = 6; m.visible = false; root.add(m); marks.push(m); }

  // ----- the PCs -----
  const printers = []; // every PC that has been bought: the printers, and after them any that stand empty
  let synced = false;
  // Each is an old desktop computer. What it prints is up on its monitor. The copies come out of a mouth in the
  // front of the case and go down a slide, in the printer's own colour, onto the belt. One with nothing in it yet
  // has an empty frame on its screen instead, and a question mark.
  const CASE_W = 46, CASE_H = 37, CASE_D = 28, FZ = CASE_D / 2;      // the case, and where its front face is
  const TAPE_W = 42, TAPE_H = 11, TAPE_Y = 30.4;                     // the strip of label tape with its name on: across the front of the case, over the chute and under the monitor
  const DARK = "#15140f";                                            // a screen with nothing on it
  const FACE_Z = -20;                                                // ...which stands this far back, clear of the belt, whatever size it is
  const OUT_X = -5, OUT_Y = 18.6;                                    // the middle of the mouth, on that face
  const SLIDE_Y = 15.6, SLIDE_L = 15.5, SLIDE_A = 0.36;              // the slide: where it leaves the case, how long, how steep
  const arrows = (hex) => { // the bed of a slide: chevrons pointing the way out
    const t = painted((x) => {
      x.fillStyle = hex; x.fillRect(0, 0, 64, 64);
      x.strokeStyle = shade(hex, 0.6); x.lineWidth = 7;
      for (const y of [6, 34]) { x.beginPath(); x.moveTo(12, y); x.lineTo(32, y + 16); x.lineTo(52, y); x.stroke(); }
    }, 64, 64);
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
    face(slide, FLAT, arrows(paint), 24.4, 1, SLIDE_L, 0, 0.05, SLIDE_L / 2);
    for (const sd of [-1, 1]) put(slide, lam(paint), 1.6, 4.4, SLIDE_L, sd * 13, -1.4, SLIDE_L / 2);
    // the monitor, standing on the case: a fat old tube with what it has been given on the screen
    sign.position.set(0, CASE_H, -3);
    put(sign, lam(SHELL_DARK), 16, 2, 12, 0, 0, 0);
    put(sign, lam(SHELL_DARK), 7, 3.2, 7, 0, 2, 0);
    put(sign, lam(SHELL), 38, 30, 9, 0, 5, 2.5);
    put(sign, lam(SHELL_MID), 28, 22, 11, 0, 9, -7);
    face(sign, QUAD, glow("#1b1e22"), 33, 25, 1, 0, 20.5, 7.15);
    const back = new THREE.Color(DARK); // its screen is dark, like the laptop's, so what is on it glows
    const screen = face(sign, QUAD, glow("#" + back.getHexString()), 31, 23, 1, 0, 20.5, 7.3);
    const view = blank();
    view.width = view.height = SHOW;
    const shown = texOf(view);
    shown.magFilter = THREE.NearestFilter;
    const pic = face(sign, QUAD, new THREE.MeshBasicMaterial({ map: shown, transparent: true }), 20.6, 20.6, 1, 0, 21.4, 7.45); // (a little high on the screen: its name is stuck on underneath)
    put(sign, glow(CASH), 2, 1.2, 0.5, 15.5, 6.5, 7);
    // What the model is called and its version, on a strip of label tape stuck across the front of the case, over the
    // chute and under the monitor, not quite straight. It is part of the machine: it squashes when the machine does.
    const tapeC = blank(), tapeTex = texOf(tapeC);
    tapeTex.generateMipmaps = false; tapeTex.minFilter = THREE.LinearFilter;
    const tape = face(body, QUAD, new THREE.MeshBasicMaterial({ map: tapeTex, transparent: true }), TAPE_W, TAPE_H, 1, 0, TAPE_Y, FZ + 0.3);
    tape.rotation.z = ((printers.length * 7) % 5 - 2) * 0.012;
    tape.visible = false;
    const made = { id, items, rate, tier, empty, tape, tapeC, tapeTex, old: "", retitle: 1, name: "", ver: "", face: empty ? "" : monitorArt(items), was: "", g, body, sign, pic, shown, back, at: 0, turn: 0, turned: 0, led, slide, screen, buzz: 0, lit: 0, near: 0, k: instant ? 1 : 0, squash: 0,
      next: 0.3 + Math.random() * 1.2, queue: [], qt: 0, x: 0, fit: 1, box: { x: 0, y: 0, hw: 0, hh: 0 } };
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
  crate.visible = false;
  const ghostBox = { x: 0, y: 0, hw: 0, hh: 0 }, crateAt = { x: 0, fit: 1 };
  let shopSlot = null, ghostK = 0, ghostHop = 0; // what the page says about it: { label, state: "ready" | "locked" }, or nothing (there is no more to buy just now)

  // ----- what rides the belt, and the work the GPUs send -----
  const copies = [], jobs = [];
  for (let i = 0; i < 64; i++) {
    const m = face(root, QUAD, new THREE.MeshLambertMaterial({ vertexColors: true }), 1, 1, 1, 0, 0, 0);
    m.visible = false;
    copies.push({ m, live: false, w: null, st: 0, t: 0, x: 0, lx: 0, X: 0, Y: 0, fx: 0, fy: 0, tok: 0, gold: false, tilt: 0, spin: 0, ph: 0, fit: 1,
      zo: i * 0.03 }); // (each a hair nearer than the last: two that overlap never have to fight over which is in front)
  }
  // Square glints orbit the first matched copy. One shared instanced mesh
  // suffices as there is a single training bay.
  const glints = new THREE.InstancedMesh(BOX, glow("#ffffff"), 9);
  const sparkle = new THREE.Object3D();
  for (let i = 0; i < glints.count; i++) glints.setColorAt(i, new THREE.Color(i % 3 ? "#ffb526" : "#fff1a0"));
  glints.visible = glints.frustumCulled = false;
  root.add(glints);
  const jobMat = glow("#ffb347"), jobCore = glow("#fff1d0"); // a chip of work: the colour of the lights on the racks
  for (let i = 0; i < 24; i++) {
    const g = new THREE.Group();
    put(g, jobMat, 1, 0.55, 1, 0, -0.275, 0);
    put(g, jobCore, 0.5, 0.2, 0.5, 0, 0.275, 0);
    g.visible = false;
    root.add(g);
    jobs.push({ g, live: false, t: 0, fx: 0, fy: 0, p: null, spin: 0 });
  }
  let jobT = 0.5, level = 0;
  // The extra hands (see line.hands). SPOTS: where each one's fingertip is, from the pointer's, in pixels (y down).
  const HAND_PX = 2, TIP = 4.5; // screen pixels to a dot of the drawing; and how many dots from its left edge the fingertip is
  const SPOTS = [[-36, 14], [40, 20], [-68, 40], [78, 50], [-30, 62], [30, 74]];
  const helpers = [];
  let handsSet = false;
  const AMBER = new THREE.Color("#ffb347"), GREEN = new THREE.Color(CASH);
  const after = []; // what to tell the page once this frame's moving is done
  // it: the copy itself, if there is one to show on the page
  const SOLD_PIC = document.createElement("canvas"); // the page's own picture of the last thing sold (the copy's drawing gets reused)
  SOLD_PIC.width = SOLD_PIC.height = STK;
  function sell(kind, tok, gold, it) {
    netKick = click = 1;
    toScreen(x1 + NX * netS, (NET_TALL * netS) + 12, NET_Z - 20, v); // over the top of it
    const d = { tok, kind, gold, x: rect.left + v.x + (kind === "hand" ? 26 : -26) * s, y: rect.bottom - v.y, worth: it && it.item ? it.item.x : 1, art: it ? it.art : null, price: "" };
    const item = it && it.pic ? it.item : null, pic = item ? it.pic : null, from = it ? printers.find((q) => q.items.includes(it.art)) : null;
    after.push(() => {
      if (item) { const x = SOLD_PIC.getContext("2d"); x.clearRect(0, 0, STK, STK); x.drawImage(pic, 0, 0); }
      d.item = item;                                             // what it came out as: { name, stars, mods, x }
      d.by = from && from.name ? from.name + " " + from.ver : ""; // ...the model that printed it
      d.shop = SHOPS[shop % SHOPS.length].name;                  // ...where it was sold
      d.snap = () => (item ? SOLD_PIC.toDataURL() : "");         // ...and a picture of it, if the page wants to keep one
      hooks.sold(d); // the page pays for it, and fills in what it fetched
      if (item) { bought = { c: SOLD_PIC, item, price: d.price }; stamped = 1; drawPage(); }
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
    const print = it.item.print;
    const w = wrong(art, mix, print);
    w.used++;
    Object.assign(it, { live: true, w, art, tok, gold: !!gold, t: 0, tilt: (Math.random() - 0.5) * 0.5, spin: (Math.random() - 0.5) * 5, ph: Math.random() * 6, extra: false, puff: false });
    it.m.material.opacity = 1;
    it.m.material.transparent = false;
    if (it.item.mods.length && Art.modify) { // something extra about this one: it gets a drawing of its own
      it.own ||= blank();
      const x = WORK.getContext("2d");
      x.clearRect(0, 0, ART, ART);
      x.drawImage(w.raw, 0, 0);
      Art.modify(WORK, it.item.mods, 1 + Math.floor(Math.random() * 1e9));
      sticker(WORK, it.own);
      it.pic = it.own;
      it.m.geometry = it.modified = copyGeometry(WORK, print || art);
    } else {
      it.pic = w.c;
      it.m.geometry = editions.get(print) || (w.geo ||= copyGeometry(w.raw, print || art));
    }
    it.m.material.color.set(gold ? 0xffe9a0 : 0xffffff).multiplyScalar(1.65);
    it.m.visible = true;
    return it;
  }
  function stop(it) {
    it.live = false;
    it.m.visible = false;
    it.m.geometry = QUAD;
    it.modified?.dispose();
    it.modified = null;
    if (it.w && --it.w.used === 0 && it.w.dead) it.w.geo?.dispose();
    it.w = null;
  }

  // ----- layout -----
  const boxAt = (b, x, y, z, hw, hh) => { toScreen(x, y, z, v); b.x = v.x; b.y = v.y; b.hw = hw * s; b.hh = hh * s; };
  const netBox = { x: 0, y: 0, hw: 0, hh: 0 };
  const hit = (b, X, Y) => Math.abs(X - b.x) <= b.hw && Math.abs(Y - b.y) <= b.hh;
  const host = canvas.parentNode;
  const mk = (cls) => { const el = document.createElement("div"); el.className = cls; host.appendChild(el); return el; };
  // words the page supplies and the line puts in place
  const notes = marks.map(() => { const el = mk("droptag"); el.hidden = true; return { el, key: "" }; }); // what it would earn in each place it could go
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
    const s1 = clamp((cw - env.lead) / 930, 0.62, 1.3);
    const rise = up * up * (3 - 2 * up);
    const ax1 = env.lead + 8 + 6 * s1, ay1 = insetB + 6 + s1 * SE * ZFRONT - (1 - rise) * SINK, W1 = (cw - 16 - ax1) / s1;
    if (Math.abs(s1 - s) + Math.abs(ax1 - ax) + Math.abs(ay1 - ay) + Math.abs(W1 - W) > 0.01) { s = s1; ax = ax1; ay = ay1; W = W1; lead = env.lead; netS = clamp(W / 560, 1.05, 1.55); dirty = true; }
    if (!dirty) return;
    dirty = false;
    x1 = W - (NET_WIDE * netS);
    root.matrix.set(
      s, 0, s * KX, ax,
      0, s * CE, -s * SE, ay,
      0, s * SE, s * CE, 0,
      0, 0, 0, 1);
    root.matrixWorldNeedsUpdate = true;
    horizon = line.horizon = Math.max(0, ay + s * SE * ZBACK);                      // where the floor ends and the world begins
    line.h = Math.max(0, 6 + s * (SE * (ZFRONT + 46) + CE * 91) - (1 - rise) * SINK); // up to the tops of the printers (the internet, at the far end, stands taller)
    floor.scale.set(cw + 4, Math.max(0.001, horizon), 1); floor.position.set(cw / 2, horizon / 2, -3500);
    lip.scale.set(cw + 4, 2, 1); lip.position.set(cw / 2, horizon - 1, -3450);
    net.position.set(x1, 0, NET_Z);
    shapeBelt(beltA);
    // The PCs stand along the back of the belt, and after them the box with the next one to buy in it. A few of them are
    // big; a lot of them squeeze up.
    const n = printers.length + (shopSlot ? 1 : 0), first = X0 + 40, room = x1 - 50 - first;
    const spare = clamp(room - (n - 1) * 46, 0, 154); // leave room for hardware when the PCs can still stand comfortably
    const pitch = n > 1 ? Math.min(66, (room - spare) / (n - 1)) : 66, fit = clamp(pitch / 54, 0.6, 1.3);
    pcPitch = pitch;
    printers.forEach((p, i) => {
      p.x = first + i * pitch;
      p.fit = fit;
      p.g.position.set(p.x, 0, FACE_Z - FZ * p.fit);
      boxAt(p.box, p.x, 36 * p.fit, FACE_Z - FZ * p.fit, 26 * p.fit, 39 * p.fit);
      letter(p); // (its name is lettered at the size it is now drawn)
    });
    const gx = first + printers.length * pitch;
    if (shopSlot) { crateAt.x = gx; crateAt.fit = fit; } // (once it is bought it stays where it was, to be flattened by the PC that comes out of it)
    boxAt(ghostBox, gx, 18 * fit, FACE_Z - (BOX_D / 2) * fit, 25 * fit, 25 * fit);
    priceTag(crateTag, shopSlot ? shopSlot.label : "", shopSlot ? shopSlot.state : "", s * fit * 0.8);
    boxAt(netBox, x1 + NX * netS, 48 * netS, NET_Z, NX * netS, 50 * netS);
    boxAt(food.box, PAD_X, 72, 6, 36, 74); // (the thing and its pedestal)
    ticket();
    const key = [ax, ay, s, insetB, x1].map((n2) => n2.toFixed(1)).join();
    if (key !== cssKey) {
      cssKey = key;
      const px = (n2) => n2.toFixed(0) + "px";
      toScreen(x1, NET_TALL * netS + 34, NET_Z - 20, v);
      document.documentElement.style.setProperty("--net-top", px(Math.max(0, v.y))); // how high the internet stands: the page keeps its lists clear of it
      host.style.setProperty("--line-top", px(insetB + line.h));
      host.style.setProperty("--horizon", px(horizon));
    }
  }

  // ----- every frame -----
  // env: { cw, ch, rect, inset, stage, zt (how far through a zoom-out, 1 when still), pointer (page),
  //        rack(out) a working rack }
  //        (positions are on the canvas, y up from its bottom edge)
  line.step = (dt, env) => {
    clock += dt;
    if (up !== upWant) up = clamp(up + (upWant > up ? 1 : -1) * dt / 0.9, 0, 1); // the floor comes up (frame lays everything out again as it does)
    frame(env);

    // the belt unrolls when there is something to put on it, and then never stops
    if (beltA.k !== beltA.want) { beltA.k = clamp(beltA.k + (beltA.want > beltA.k ? 1 : -1) * dt / 0.7, 0, 1); shapeBelt(beltA); }
    if (!calm) beltA.tex.offset.x = -((clock * RUN) / PERIOD) % 1;

    // Behind the outgoing belt, clear of the price tag and the shop.
    const lastPC = printers[printers.length - 1];
    const left = shopSlot ? crateAt.x + 69 * crateAt.fit : lastPC ? lastPC.x + 31 * lastPC.fit : X0;
    service(dt, clock, left, x1 - 10, beltA.k > .9, lastPC?.fit || 1);

    // the internet swallows, blinks and hums
    shopT += dt;
    if (shopT > 7) { shopT = 0; shop = (shop + 1) % SHOPS.length; drawPage(); } // a different shop every few seconds
    netKick = Math.max(0, netKick - dt * 5);
    click = Math.max(0, click - dt * 9);
    stamped = Math.max(0, stamped - dt * 2.2);
    netK = clamp(netK + (beltA.want > 0 ? 1 : -1) * dt / 0.5, 0, 1); // it comes up when there is a belt to bring it things
    net.visible = netK > 0.01;
    const netUp = netS * Math.max(0.001, backOut(netK));
    net.scale.set(netUp * (1 + 0.02 * netKick), netUp * (1 + 0.035 * netKick), netUp * (1 + 0.02 * netKick));
    press.material.opacity = 0.55 * click;
    stamp.material.opacity = Math.min(1, stamped * 3);
    stamp.scale.set(36 * (1 + 0.5 * Math.max(0, stamped - 0.8) * 5), 16 * (1 + 0.5 * Math.max(0, stamped - 0.8) * 5), 1);
    // the hand hovers over BUY, and jabs it every time something arrives
    const jab = Math.sin(Math.min(1, click * 1.3) * Math.PI * 0.5), idle = calm ? 0 : Math.sin(clock * 2.6) * 0.9 * (1 - jab);
    hand.position.set(HAND_AT.x + 5 * (1 - jab) + idle * 0.4, HAND_AT.y - 4 * (1 - jab) + idle, HAND_AT.z);
    hand.scale.set(HAND_W * (1 - 0.1 * jab), HAND_H * (1 - 0.1 * jab), 1);
    leds.forEach((m, i) => { m.material.color.set(Math.sin(clock * (2.2 + i * 0.9) + i * 1.9) > 0.2 ? (i === 4 ? "#ff6b47" : i === 2 ? "#ffb347" : CASH) : "#1a3d2b"); });

    // Now and then the machine says what it thinks of the thing in the bay.
    const held = !!carried;
    const crave = held || !food.art || food.state === "mystery" ? 0 : food.state === "locked" ? 1 : 2; // food beside it: 1 that it cannot have yet, 2 that it could
    if (crave) {
      begT -= dt;
      if (begT <= 0) { begT = 7 + Math.random() * 6; const why = crave > 1 ? "ready" : "locked"; after.push(() => hooks.say && hooks.say(why)); }
    } else begT = Math.min(begT, 3);
    if (held !== wasHeld) { wasHeld = held; after.push(() => hooks.hold && hooks.hold(held)); }

    // the pedestal comes up when there is something to stand on it
    bayK = clamp(bayK + (bayOn ? 1 : -1) * dt / 0.5, 0, 1);
    const bayUp = bayK * bayK * (3 - 2 * bayK), stand = PLINTH * bayUp;
    food.plinth.visible = bayK > 0.01;
    food.plinth.scale.y = Math.max(0.001, bayUp);
    food.scan(clock, food.state, food.part);

    // The rope is up for as long as there is something on the pedestal that is not yours. When it is bought the rope is
    // cut, and a moment later it and its posts go down into the floor; they come up again, with a new rope, when the
    // next thing does. The arrows on the floor light while there is something that could be taken along them.
    const there = !!food.art || !!carried, taken = !!carried || (!!food.art && (food.state === "owned" || !!food.st));
    const free = !!food.art && (food.state === "ready" || food.state === "owned" || !!food.st);
    if (!cutSet) { cutSet = true; if (taken) { cutK = 1; gone = 1; } barK = there && !taken ? 1 : 0; hangRope(cutK, 0); } // (as it is found when the page opens)
    const cutWas = cutK;
    if (taken) { cutK = Math.min(1, cutK + dt / 0.4); if (cutK >= 1) gone += dt; }
    const posts = !there ? 0 : taken ? (gone < 0.25 ? 1 : 0) : cutK > 0 ? 0 : 1; // (a cut rope is never seen to mend: it goes down first)
    barK = clamp(barK + (posts ? 1 : -1) * dt / 0.34, 0, 1);
    if (!taken && cutK > 0 && barK <= 0) { cutK = 0; gone = 0; }
    const tug = cutK ? 0 : food.shake;
    if (cutK !== cutWas || tug > 0 || shaken) { hangRope(cutK, tug); shaken = tug > 0; }
    barrier.visible = bayK > 0.01 && barK > 0.01;
    barrier.scale.y = Math.max(0.001, bayUp * barK * barK * (3 - 2 * barK));
    goK += ((free && bayK >= 1 ? 1 : 0) - goK) * Math.min(1, dt * 6);
    chevs.forEach((m, i) => {
      const run = calm ? 0.6 : Math.max(0, Math.sin(clock * 4.6 - i * 1.15)); // one after another, toward the PCs
      m.visible = bayK > 0.4;
      m.material.opacity = bayUp * (0.2 + goK * (0.25 + 0.55 * run));
      m.material.color.copy(PAINT_DULL).lerp(PAINT_LIT, goK * run);
    });

    // the next new thing, standing on it
    const depth = 6;
    for (const f of foods) {
      const owned = f.state === "owned", ready = f.state === "ready";
      // its price hangs off it, unless it is yours or in your hand; when it can be afforded, the tag swings
      f.tag.g.visible = !!f.label && !f.st && !owned && !!f.art;
      f.tag.g.rotation.z = TAG_TILT + (ready && !calm ? 0.07 * Math.sin(clock * 5) : 0);
      f.shade.material.opacity = 0;
      f.m.visible = !!f.art;
      if (!f.art) continue;
      f.t += dt;
      f.pop = Math.min(1, f.pop + dt / 0.35);
      f.shake = Math.max(0, f.shake - dt * 2.4);
      f.hop = Math.max(0, f.hop - dt * 2);
      let size = FOOD * backOut(f.pop), rot = 0;
      if (f.st === "drag") { // in your hand
        // Lift the item off the hit point, keeping the monitor visible under a finger.
        const snap = aimed();
        const box = snap === CRATE, fit = box ? crateAt.fit : snap?.fit;
        if (snap) {
          toScreen(box ? crateAt.x : snap.x, (box ? BOX_H + 50 : CASE_H + 62) * fit, FACE_Z, v2);
          f.fx = v2.x; f.fy = v2.y;
        } else {
          f.fx = drag.X; f.fy = drag.Y + dragLift();
        }
        toLocal(f.fx, f.fy, 96, v);
        f.heldSize = snap ? clamp(31 * fit * s, 19, 42) : dragSize();
        size = f.heldSize / s;
        rot = clamp(-drag.vx * 0.03, -0.5, 0.5);
        drag.vx *= Math.exp(-dt * 9);
      } else if (f.st === "give") { // into the PC you dropped it on
        const k = Math.min(1, f.t / 0.2), p = f.to;
        toScreen(p.x, (CASE_H + 20) * p.fit, FACE_Z - FZ * p.fit, v2);
        toLocal(mix(f.fx, v2.x, k), mix(f.fy, v2.y, k), 96, v);
        size = mix((f.heldSize || dragSize()) / s, 12, k);
        rot = k * -4;
        if (k >= 1) { // (an empty one becomes a printer of it; a printer adds it to what it has)
          const id = p.id, fresh = p.empty, art = f.art;
          f.art = null; f.st = ""; f.to = null; f.m.visible = false; carried = null; p.squash = 1; p.buzz = 1;
          after.push(() => (fresh ? hooks.eat(art) : hooks.give(id, art)));
        }
      } else {
        v.set(f.x + Math.sin(f.shake * 26) * 5 * f.shake, 0, depth);
        let lift = 0;
        if (owned) { // yours: it bobs, waiting to be fed
          lift = Math.abs(Math.sin(clock * 3.1)) * 6;
          if (f.teach && !calm && printers.some((p) => takes(p))) { // until you have got the idea, it keeps starting off toward the PC on its own
            const u = (clock % 2.8) / 0.95, d = u < 1 ? Math.sin(u * Math.PI) ** 2 * 46 : 0;
            v.x += d;
            lift += d * 0.12;
            rot = -d * 0.004;
          }
        } else if (ready && !calm) size *= 1 + 0.04 * Math.sin(clock * 5); // for sale, and you can afford it: it nods at you
        if (!calm) { // at rest it floats over its pedestal, rising and settling, and rocks a little
          const slow = f.state === "locked" || f.state === "mystery" ? 0.6 : 1; // (less, when it cannot be had)
          lift += 3.5 + 2.6 * slow * Math.sin(clock * 2 * slow + 1);
          rot += 0.05 * slow * Math.sin(clock * 1.3 * slow);
        }
        lift += Math.sin(Math.min(1, 1 - f.hop) * Math.PI) * 22 * (f.hop > 0 ? 1 : 0);
        v.y = stand + size / CE / 2 + lift;
        if (!f.st) { // its shadow on the slab, fainter and smaller the higher it is; and its price, tied to its bottom corner
          const high = Math.min(1, lift / 26);
          f.shade.material.opacity = 0.34 * (1 - 0.7 * high);
          f.shade.scale.set(30 * (1 - 0.35 * high), 1, 14 * (1 - 0.35 * high));
          f.shade.position.x = v.x - f.x;
          f.shade.position.y = PLINTH + 0.15; // (the pedestal is scaled from its foot while it comes up, and this with it)
          toScreen(v.x - size * 0.3, v.y - (size / CE) * 0.5 + 7, v.z, v2); // (the tag hangs in front of the pedestal, so it is put where that corner is seen from there)
          toLocal(v2.x, v2.y, 23, v0);
          f.tag.g.position.copy(v0);
        }
        if (f.st === "back") { // let go of short of a PC: it goes back to where it waits
          const k = Math.min(1, f.t / 0.28), e = 1 - (1 - k) * (1 - k);
          toScreen(v.x, v.y, v.z, v2);
          toLocal(mix(f.fx, v2.x, e), mix(f.fy, v2.y, e), mix(96, depth, e), v);
          size = mix((f.heldSize || dragSize()) / s, size, e);
          if (k >= 1) f.st = "";
        }
      }
      f.m.position.copy(v);
      if (!f.art) continue;
      const ghosted = f.state === "mystery" && !f.st;
      f.m.material = ghosted ? f.mat : f.lit;
      f.m.geometry = ghosted ? QUAD : solid(f.art);
      f.m.scale.set(size, size / CE, size);
      f.m.rotation.set(0, ghosted ? 0 : -0.25 + (calm ? 0 : 0.32 * Math.sin(clock * 1.7)), rot);
      if (ghosted) {
        f.mat.map = ghost(f.art);
        f.mat.color.set("#333940");
      } else f.lit.color.setScalar(f.state === "locked" && !f.st ? 0.88 : 1.65);
    }
    // Where it could go, marked while it is in your hand (and, fainter, while your pointer is on it): a ring on the floor
    // under the empty PC, if it may have that one, and an arrow over that and over every printer it could be given to
    // instead, each with what it would earn there.
    const mark = drops && food.art && food.state !== "mystery" ? (carried ? 1 : looked && !food.st ? 0.5 : 0) : 0;
    spotK += (mark - spotK) * Math.min(1, dt * 8);
    let used = 0, over = null;
    const point = (x, y, z, k, words, front, lift) => { // an arrow over that spot, and its words over the arrow, lifted that many pixels
      const m = marks[used], note = notes[used], bob = calm ? 0 : 5 * Math.abs(Math.sin(clock * 5 + x * 0.05));
      m.position.set(x, y + bob, z);
      m.scale.set(20 * k, (20 * k) / CE, 1);
      m.visible = true;
      toScreen(x, y + 14 * k, z, v);
      const key = words + "|" + Math.round(v.x) + "|" + Math.round(v.y + lift) + "|" + front;
      if (note.key !== key) { note.key = key; note.el.textContent = words; note.el.style.left = Math.round(v.x) + "px"; note.el.style.bottom = Math.round(v.y + lift) + "px"; note.el.classList.toggle("over", !!front); }
      note.el.hidden = !words;
      used++;
    };
    let fresh = null; // the empty PC it could have
    let readLift = 0;
    if (mark) {
      if (carried && carried.st === "drag") over = aimed();
      const where = [];
      for (const p of printers) {
        if (!takes(p) || where.length >= marks.length) continue;
        if (p.empty) { if (fresh) continue; fresh = p; spot.position.set(p.x, 0.9, FACE_Z - FZ * p.fit + 2); spot.scale.setScalar(62 * p.fit * (1 + 0.07 * Math.sin(clock * 6))); }
        where.push({ p, w: p.empty ? drops.fresh : drops.into[p.id] });
      }
      if (boxOpen() && where.length < marks.length) where.push({ p: CRATE, w: drops.box }); // ...and the box the next PC is in
      // The notes go in as many rows as it takes for neighbours not to run into each other: that depends on how long the
      // longest is, and how close together the PCs stand. The one it is held over is bigger, and goes above them all.
      const longest = where.reduce((m, t) => Math.max(m, noteWide(t.w.short)), 0), rows = clamp(Math.ceil((longest + 8) / Math.max(1, s * pcPitch)), 1, 4);
      where.forEach((t, i) => {
        const box = t.p === CRATE, x = box ? crateAt.x : t.p.x, fit = box ? crateAt.fit : t.p.fit;
        const selected = t.p === over;
        point(x, (box ? BOX_H + 50 : CASE_H + 62) * fit, FACE_Z, fit, t.w.short, selected, (i % rows) * 24);
        notes[i].el.classList.toggle("match", !!t.w.match);
        notes[i].el.classList.toggle("best", !!t.w.best);
        if (longest + 8 > 3 * s * pcPitch && !t.w.best) notes[i].el.hidden = true;
        if (selected) {
          marks[i].visible = false; // its place is taken by the actual voxel
          notes[i].el.hidden = true; // its price appears in the preview
          readLift = (rows - 1) * 24 + 43;
        }
      });
    }
    // One legible preview over the selected destination, even on narrow displays.
    const cursor = env.pointer;
    const target = carried ? over : !mark && cursor && printers.find((p) => p.k >= 1 && hit(p.box, cursor.x - rect.left, rect.bottom - cursor.y));
    if (carried && target && (target === CRATE || target.empty)) {
      const box = target === CRATE;
      toScreen(box ? crateAt.x : target.x, (CASE_H + 76) * (box ? crateAt.fit : target.fit), FACE_Z, v);
      hooks.focus(null, box ? "box" : "empty", rect.left + v.x, rect.bottom - v.y - readLift);
    } else if (target?.id && !target.empty) {
      toScreen(target.x, (CASE_H + (carried ? 76 : 56)) * target.fit, FACE_Z, v);
      hooks.focus(target.id, carried ? "aim" : "read", rect.left + v.x, rect.bottom - v.y - readLift);
    } else hooks.focus(null);
    spot.material.opacity = fresh ? 0.9 * spotK : 0;
    arrow.material.opacity = spotK;
    for (let i = used; i < marks.length; i++) { marks[i].visible = false; if (!notes[i].el.hidden) notes[i].el.hidden = true; }
    const dim = !carried && mark > 0;
    if (dim !== notesDim) { notesDim = dim; for (const n of notes) n.el.classList.toggle("dim", dim); }

    // The next PC, in its box: it pops up when there is one to buy, and is squashed flat as the PC comes out of it. Full
    // colour when it can be afforded, dull when it cannot; it shakes its head if it is asked for and cannot be had.
    ghostK += ((shopSlot ? 1 : 0) - ghostK) * Math.min(1, dt * (shopSlot ? 7 : 14));
    ghostHop = Math.max(0, ghostHop - dt * 2.4);
    const can = !!shopSlot && shopSlot.state === "ready", gf = crateAt.fit, out = shopSlot ? Math.max(0.001, backOut(Math.min(1, ghostK))) : 1;
    crate.visible = ghostK > 0.02;
    crate.position.set(crateAt.x + Math.sin(ghostHop * 26) * 4 * ghostHop, 0, FACE_Z - (BOX_D / 2) * gf);
    if (shopSlot) crate.scale.setScalar(gf * out * (over === CRATE ? 1.09 : 1));
    else crate.scale.set(gf * (1 + 0.3 * (1 - ghostK)), gf * Math.max(0.001, ghostK * ghostK), gf * (1 + 0.3 * (1 - ghostK)));
    if (can !== crate.userData.can) { // (only when it changes)
      crate.userData.can = can;
      for (const q of cardboard) q.m.color.copy(q.c).multiplyScalar(can ? 1 : 0.58);
      inkM.opacity = can ? 0.85 : 0.5;
    }
    crateTag.g.rotation.z = TAG_TILT + (can && !calm ? 0.07 * Math.sin(clock * 5 + 1) : 0); // its tag swings when it can be had

    // printers: each drops a copy every so often, and whatever it has been asked for on top
    let total = 0;
    for (const p of printers) if (!p.empty) total += clamp(0.3 + 0.16 * p.rate, 0.3, 1.1);
    const ease = Math.min(1, 4 / Math.max(total, 1e-6)), running = beltA.k >= 1; // (what the GPUs send comes on top of this)
    for (const p of printers) {
      p.hardware(dt, clock);
      p.k = Math.min(1, p.k + dt / 0.45);
      p.squash = Math.max(0, p.squash - dt * 5);
      p.g.scale.setScalar(Math.max(0.001, backOut(p.k)) * p.fit * (1 + 0.09 * p.near));
      p.body.scale.set(1 + 0.13 * p.squash, 1 - 0.22 * p.squash, 1 + 0.13 * p.squash);
      p.sign.position.y = CASE_H * (1 - 0.22 * p.squash) + 6 * Math.sin(p.squash * Math.PI);          // the monitor hops
      if (p.retitle < 1) { p.retitle = Math.min(1, p.retitle + dt / 1.1); letter(p); }                // its version is going up: the old number is struck out, and the new one pushes it off the tape
      if (p.was) { // it has just been given something more: what was on its screen turns over, in blocks, into what it is now
        p.turn += dt;
        const n = calm ? 64 : Math.min(64, Math.ceil((p.turn / TURN) * 8) * 8); // eight blocks at a time
        if (n >= 64) { p.was = ""; showOn(p, p.face); }
        else if (n !== p.turned) { p.turned = n; showOn(p, p.was, p.face, n); }
      }
      p.slide.rotation.x = SLIDE_A + 0.16 * Math.sin(p.squash * Math.PI);                              // and the slide kicks
      p.led.visible = p.squash > 0.2 || Math.sin(clock * 4 + p.x) > -0.5;
      p.lit += ((mark && takes(p) ? 1 : 0) - p.lit) * Math.min(1, dt * 8);                              // what is in your hand could go into this one
      p.near += ((p === over ? 1 : 0) - p.near) * Math.min(1, dt * 12);                                 // ...and is right over it
      if (p.buzz > 0 || p.lit > 0.01) { // work has just arrived from a GPU, or it could be given what is in your hand
        p.buzz = Math.max(0, p.buzz - dt * 3.2);
        p.screen.material.color.copy(p.back).lerp(AMBER, p.buzz * 0.85).lerp(GREEN, p.lit * (0.45 + 0.25 * Math.sin(clock * 7)));
      }
      if (p.empty) { p.pic.material.opacity = calm ? 0.85 : 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(clock * 2.2)); continue; } // its question glows and fades, slowly
      if (p.k < 1 || !running) continue;
      p.qt -= dt;
      if (p.queue.length) {
        if (p.qt <= 0) { const q = p.queue.shift(); print(p, q.tok, q.gold, q.item, q.art); p.qt = q.tok ? 0.13 : 0.2; }
        continue;
      }
      if (p.rate <= 0) continue;
      p.next -= dt * ease;
      if (p.next <= 0) { print(p, 0, false); p.next = (0.75 + 0.5 * Math.random()) / clamp(0.3 + 0.16 * p.rate, 0.3, 1.1); }
    }

    // copies
    glints.visible = false;
    const baseY = BELT_H + 1 + COPY / CE / 2;
    for (const it of copies) {
      if (!it.live) continue;
      it.t += dt;
      it.m.visible = it.t >= 0; // (one of several made by the same click: they come out one after another)
      if (it.t < 0) continue;
      let size = COPY, rot = it.tilt, flat = 1;
      if (it.st === 0) { // it pops out where it was made, and hangs there just long enough to see how wrong it is
        const k = Math.min(1, it.t / 0.2);
        size = (POP / s) * (k < 0.55 ? mix(0.3, 1.25, k / 0.55) : mix(1.25, 1, (k - 0.55) / 0.45));
        toLocal(it.X, it.Y + 24 * k, 96, v);
        if (k >= 1) { it.st = it.puff ? 5 : 1; it.t = 0; it.fx = it.X; it.fy = it.Y + 24; }
      } else if (it.st === 5) { // there is no belt to throw it onto yet: it is sold where it is, and is gone
        const k = Math.min(1, it.t / 0.34);
        size = (POP / s) * (1 - 0.5 * k);
        rot = it.tilt + k * it.spin * 0.35;
        toLocal(it.fx + it.tilt * 70 * k, it.fy + 52 * k * (2 - k), 96, v);
        it.m.material.transparent = true;
        it.m.material.opacity = 1 - 0.75 * k * k;
        if (k >= 1) { stop(it); continue; }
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
      } else if (it.st === 2) { // riding the belt
        it.x += RUN * dt;
        const land = it.t < 0.18 ? Math.sin((it.t / 0.18) * Math.PI) * 4 : 0;
        v.set(it.x, baseY + land + Math.abs(Math.sin(clock * 9 + it.ph)) * 1.2, ZA);
        rot = it.tilt + Math.sin(clock * 7 + it.ph) * 0.05;
        if (it.x > x1 + (NET_BELT * netS) - 22) { it.st = 4; it.t = 0; } // the end of the belt
      }
      if (it.st === 4) { // up off the belt and into the shop's page, where it is bought
        const k = Math.min(1, it.t / 0.22), e = k * k * (3 - 2 * k);
        v.set(mix(it.x, x1 + FRAME_AT.x * netS, e), mix(baseY, FRAME_AT.y * netS, e) + Math.sin(k * Math.PI) * 9, mix(ZA, NET_Z + 2.5, e));
        size = mix(COPY, FRAME_SIZE * netS, e);
        rot = it.tilt * (1 - e);
        if (k >= 1) { // (the extra ones a click makes go in with the first, which is the one that is rung up)
          if (it.extra) netKick = Math.max(netKick, 0.6); else sell(it.tok ? "hand" : "self", it.tok, it.gold, it);
          stop(it); continue;
        }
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
      it.m.scale.set(size, (size / CE) * flat, size * flat);
      const sway = calm ? 0 : Math.sin(3.2 * clock + it.ph);
      it.m.rotation.set(-0.08, (-0.38 + 0.32 * sway + turn) * flat, rot * 0.65);
    }

    // Work from the GPUs: a chip flies down from one of the racks out in the territory into a printer, and that
    // printer prints one more copy for it. The harder the GPUs are working, the more of them come.
    const working = printers.filter((p) => !p.empty);
    if (level > 0 && working.length && running) {
      jobT -= dt * level;
      if (jobT <= 0) {
        jobT = 0.26 + Math.random() * 0.22;
        const j = jobs.find((q) => !q.live), p = working[Math.floor(Math.random() * working.length)];
        if (j && p.k >= 1) {
          if (!env.rack(v2)) v2.set(ax + s * (X0 + Math.random() * (x1 - X0 - 120)), ay + s * 170, 0); // (the rack it comes from hops: see scene.js)
          Object.assign(j, { live: true, t: 0, fx: v2.x, fy: v2.y, p, spin: (Math.random() - 0.5) * 16 });
          j.g.visible = true;
        }
      }
    }
    for (const j of jobs) {
      if (!j.live) continue;
      j.t += dt;
      const p = j.p, k = Math.min(1, j.t / 0.5), zt = FACE_Z - (FZ - 5) * p.fit;
      toScreen(p.x, (CASE_H + 21) * p.fit, zt, v2); // into its monitor
      const arc = 24 + 0.14 * Math.hypot(v2.x - j.fx, v2.y - j.fy);
      toLocal(mix(j.fx, v2.x, k), mix(j.fy, v2.y, k * k) + arc * 4 * k * (1 - k) * (1 - k * 0.5), mix(80, zt + 8, k * k), v);
      j.g.position.copy(v);
      j.g.rotation.set(j.t * j.spin, j.t * j.spin * 0.7, 0);
      j.g.scale.setScalar(mix(15, 7, k * k) / s);
      if (k >= 1) {
        j.live = false; j.g.visible = false;
        if (printers.includes(p) && !p.empty) { p.buzz = 1; if (p.queue.length < 6) p.queue.push({ tok: 0, gold: false }); }
      }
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
  };
  // art: which of the things it has been given this copy is mostly of (any of them, if not said)
  function print(p, tok, gold, item, art) {
    const it = freeCopy();
    p.squash = 1;
    if (!it) { if (tok) sell("hand", tok, gold); return; }
    start(it, art && p.items.includes(art) ? art : p.items[Math.floor(Math.random() * p.items.length)], tok, gold, item, p.items);
    it.st = 3; it.x = p.x; it.fit = p.fit;
  }

  // ----- what the page and the scene can ask of it -----
  // The printers it has, in order: [{ id, items, rate, name, ver }] (see addPrinter; name and ver: what the model is called
  // and its version, for the label over it); how many more PCs stand empty after them; and
  // the next one to buy, { label: its price, state: "ready" | "locked" }, or nothing if there is none to buy just now.
  // A printer that has been given something more since last time shows it on its monitor straight away, and from then
  // on mixes it into its copies. An empty PC that has had something put in it becomes that printer where it stands.
  line.set = (list, spare = 0, shop = null) => {
    const first = !synced, want = list.concat(Array.from({ length: spare }, () => null));
    synced = true;
    if (printers.length > want.length || printers.some((p, i) => (p.empty ? false : !want[i] || want[i].id !== p.id))) { // (not the same PCs: start again)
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
        Object.assign(p, { empty: false, id: q.id, items: q.items.slice(), tier: q.items.length, at: 0, turn: 0, turned: 0, squash: 1, buzz: 1, next: 0.3 });
        p.pic.material.opacity = 1;
        p.face = monitorArt(p.items); p.was = "";
        showOn(p, p.face);
        return;
      }
      if (p.items.join() === q.items.join()) return;
      retire(p.items.join());
      p.items = q.items.slice(); p.tier = p.items.length;
      p.was = first ? "" : p.face; p.face = monitorArt(p.items); p.turn = 0; p.turned = 0; // what it is now turns up on its screen
      if (!p.was) showOn(p, p.face);
      p.squash = 1; p.buzz = 1;
    });
    if (!!shop !== !!shopSlot) dirty = true; // (the box takes a place on the line)
    shopSlot = shop;
    priceTag(crateTag, shop ? shop.label : "", shop ? shop.state : "", s * crateAt.fit * 0.8);
    beltA.want = want.length ? 1 : 0;
    if (first) { beltA.k = netK = beltA.want; dirty = true; }
  };
  // The floor: up, or down out of sight (as it is until there is something to stand on it). And the pedestal at the
  // start of it. The first time either is said, it is so at once; after that they rise and sink.
  line.raise = (on) => { upWant = on ? 1 : 0; if (!upSet) { up = upWant; upSet = true; dirty = true; } };
  line.bay = (on) => { bayOn = !!on; if (!baySet) { bayK = bayOn ? 1 : 0; baySet = true; } };
  // how hard the GPUs are working (0: there are none, or they are switched off): that much work comes down to the printers
  line.flow = (lv) => { level = Math.min(1.7, lv); };
  // What is in the bay: art (or null), "ready" | "locked" | "owned" | "mystery", the words on its tag, whether to show how it is
  // done, and where it could go: { fresh: words for what a printer of its own would earn (null: no room for one),
  // into: { the id of a printer it could be given to: words for what it would earn there },
  // box: words for what it would earn in the PC that is still in its box (null: that cannot be bought for it) };
  // and more: { name: what it is called, to go on its ticket over the price, part: how much of the price there is the money for }
  line.offer = (art, state, label, teach, where, more) => {
    const f = food;
    f.teach = !!teach;
    drops = where ? { fresh: where.fresh == null ? null : where.fresh, into: where.into || {}, box: where.box == null ? null : where.box } : null;
    f.label = art ? label : "";
    f.state = art ? state : "";
    f.title = (more && more.name) || ""; f.part = (more && more.part) || 0;
    ticket();
    if (art === f.art || f.st === "drag" || f.st === "eat" || f.st === "give") return;
    f.art = art; f.st = ""; f.pop = 0;
  };
  // The drawings of two things as one are loaded after everything else. When they arrive, any printer that has been showing
  // (and printing) its things stuck together in a clump for want of them shows the real thing.
  window.addEventListener("hybrids", () => {
    for (const key in stills) if (key.includes("&")) delete stills[key];
    for (const p of printers) {
      if (p.empty || p.items.length < 2) continue;
      retire(p.items.join());
      p.face = monitorArt(p.items); p.was = "";
      showOn(p, p.face);
    }
  });
  // A copy made by hand appears at this spot on the page, and is thrown onto the belt; with n, so does one under each of
  // the first n - 1 extra hands (only the first is rung up at the internet: that is the one `tok` goes with). While there
  // is no belt they are there for a moment and gone. True if the first is on its way to the internet.
  line.copy = (pageX, pageY, art, tok, gold, item, n = 1) => {
    const riding = beltA.k >= 1, from = printers.find((q) => q.items.includes(art)), X = pageX - rect.left, Y = rect.bottom - pageY;
    let sent = false;
    for (let i = 0; i < n; i++) {
      const h = i ? helpers[i - 1] : null, busy = copies.reduce((a, c) => a + (c.live ? 1 : 0), 0);
      if (i && (!h || busy > 40)) break; // (when the belt is crowded, one a click is plenty)
      const it = freeCopy();
      if (!it) break;
      start(it, art, i ? 0 : tok, gold, i ? null : item, from ? from.items : null);
      it.st = 0; it.t = -0.05 * i; it.extra = i > 0; it.puff = !riding;
      it.X = X + (h ? h.dx : 0); it.Y = Y - (h ? h.dy : 0);
      toLocal(it.X, it.Y, ZA, v);
      it.lx = Math.max(clamp(v.x, X0 + 16, x1 - 44), x1 - 340); // never so far up the belt that it takes long to arrive
      if (!i) sent = riding;
    }
    return sent;
  };
  // the printer that has been given this thing prints one, mostly of it (now, or as soon as it is built)
  line.print = (art, tok, gold, item) => {
    const p = printers.find((q) => q.items.includes(art));
    if (!p || p.queue.length > 12) return false;
    if (item?.showcase) p.queue.unshift({ tok, gold, item, art });
    else p.queue.push({ tok, gold, item, art });
    return true;
  };
  // what is under this point on the page, if any part of the line is
  line.pick = (pageX, pageY) => {
    const X = pageX - rect.left, Y = rect.bottom - pageY;
    if (food.art && !food.st && hit(food.box, X, Y)) return { what: "food" };
    for (const p of printers) if (p.k >= 1 && hit(p.box, X, Y)) return p.empty ? { what: "slot" } : { what: "printer", art: p.items[Math.floor(Math.random() * p.items.length)] };
    if (shopSlot && hit(ghostBox, X, Y)) return { what: "buy" };
    if (netK > 0.5 && hit(netBox, X, Y)) return { what: "net" };
    if (Y <= horizon && Y >= insetB) return { what: "floor" };
    return null;
  };
  line.canGrab = () => food.state === "ready" || food.state === "owned";
  // Pick the food up. If it has not been bought yet, picking it up is buying it: the page pays. False (and it shakes its
  // head) if it cannot be had.
  line.grab = (pageX, pageY) => {
    const f = food;
    if (carried) return false;
    if (f.state === "ready") {
      if (!hooks.buy || !hooks.buy({ x: rect.left + f.box.x, y: rect.bottom - f.box.y })) { f.shake = 1; after.push(() => hooks.hint("locked")); return false; }
      f.state = "owned"; f.hop = 1; // (it jumps as it changes hands)
    } else if (f.state !== "owned") { const why = f.state; f.shake = 1; after.push(() => hooks.hint(why)); return false; }
    f.st = "drag"; f.t = 0; f.heldSize = 0; carried = f;
    drag.X = drag.x0 = pageX - rect.left; drag.Y = drag.y0 = rect.bottom - pageY; drag.vx = 0;
    return true;
  };
  line.dragTo = (pageX, pageY) => {
    const X = pageX - rect.left;
    drag.vx += X - drag.X;
    drag.X = X; drag.Y = rect.bottom - pageY;
  };
  // Let go of it. On a PC it could go into (an empty one, or a printer): it goes into that. On the box the next PC is
  // in: that PC is bought for it. Anywhere else: back to the bay. But if it was only clicked, not dragged (and this is
  // not `final`), keep it in hand for a second click, even with a spare PC.
  // Returns "gone" (it is on its way into a PC), "held" (it is still in your hand) or "" (it went back).
  line.drop = (pageX, pageY, final) => {
    const f = carried;
    if (!f || f.st !== "drag") return "";
    line.dragTo(pageX, pageY);
    if (!f.heldSize) { f.fx = drag.X; f.fy = drag.Y + dragLift(); }
    const open = printers.filter((p) => takes(p) && p.k >= 1), anywhere = open.length > 0 || boxOpen();
    let to = aimed();
    if (!to && !final && Math.hypot(drag.X - drag.x0, drag.Y - drag.y0) < 8) { // a click, not a drag
      if (anywhere) return "held";
    }
    f.t = 0;
    if (to === CRATE) { // (the page buys the PC, which is unpacked where the box was)
      to = hooks.slot && hooks.slot({ x: rect.left + ghostBox.x, y: rect.bottom - ghostBox.y }) ? printers.find((p) => p.empty) || null : null;
      if (!to) ghostHop = 1;
    }
    if (to) { f.st = "give"; f.to = to; return "gone"; }
    f.st = "back"; carried = null;
    if (!anywhere) after.push(() => hooks.hint("nopc")); // there is nowhere for it to go yet
    return "";
  };
  // An empty PC was clicked: whatever is on the pedestal goes into it, if it can be had. False if not.
  line.fill = () => {
    const f = food, p = printers.find((q) => q.empty && q.k >= 1 && takes(q));
    if (carried || !p || !f.art || f.st) return false;
    if (f.state === "ready") {
      if (!hooks.buy || !hooks.buy({ x: rect.left + f.box.x, y: rect.bottom - f.box.y })) { f.shake = 1; return false; }
      f.state = "owned";
    } else if (f.state !== "owned") { f.shake = 1; return false; }
    toScreen(f.x, PLINTH + FOOD * 0.6, 6, v);
    f.fx = v.x; f.fy = v.y; f.t = 0; f.st = "give"; f.to = p; carried = f;
    return true;
  };
  // where on the page the first place it could go is (just over the note there), if there is anywhere
  line.target = () => {
    const p = printers.find((q) => q.empty && takes(q)) || printers.find((q) => takes(q));
    if (p) toScreen(p.x, (CASE_H + 62) * p.fit, FACE_Z, v);
    else if (boxOpen()) toScreen(crateAt.x, (BOX_H + 50) * crateAt.fit, FACE_Z, v);
    else return null;
    return { x: rect.left + v.x, y: rect.bottom - v.y - 58 };
  };
  line.holding = () => !!carried && carried.st === "drag";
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
  line.look = (on) => { looked = !!on; }; // the pointer is over the food in the bay
  line.nudge = () => { if (food.art && !food.st) food.hop = 1; };
  // where on the page the food is waiting (and its top), and the box the next PC is in, which shakes its head if asked to
  // (tip: the top of the thing itself, as it floats; top, of the box: the middle of its lid. Where a hand pointing at either should touch.)
  line.pad = () => {
    toScreen(PAD_X, PLINTH + 3.5, 6, v);
    return { x: rect.left + food.box.x, y: rect.bottom - food.box.y, top: rect.bottom - food.box.y - food.box.hh, tip: rect.bottom - v.y - FOOD * s };
  };
  line.shop = () => {
    toScreen(crateAt.x, BOX_H * crateAt.fit, FACE_Z - (BOX_D / 2) * crateAt.fit, v);
    return { x: rect.left + ghostBox.x, y: rect.bottom - ghostBox.y, top: rect.bottom - v.y };
  };
  line.no = () => { ghostHop = 1; };
  line.where = (id) => { // where on the page that printer's monitor is (id: of what opened it), if there is such a printer
    const p = printers.find((q) => q.id === id);
    if (!p) return null;
    toScreen(p.x, (CASE_H + 44) * p.fit, FACE_Z, v);
    return { x: rect.left + v.x, y: rect.bottom - v.y };
  };
  return line;
}
