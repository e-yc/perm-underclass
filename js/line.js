// ---------- the line: where the copies go ----------
// The machine's floor: a dark strip along the bottom of the view with the machinery standing on it. It is
// drawn over the world and stays put on screen, so it looks the same at every scale while the territory
// behind it zooms out from a desk to a planet. Left to right:
//
//   the bay        a ring painted on the floor, with the next thing it wants standing in it and its price
//                  hanging off it. If it is somewhere you do not own yet, only its shadow stands there.
//                  Picking it up is buying it: the money leaves there and then, the ring turns green, and it
//                  is yours. Where you put it is the choice: into the laptop's mouth, and it gets a printer
//                  of its own; or onto a printer you already have of the same kind, which adds it to
//                  everything else it has been given. While it is in your hand, each place it could go is
//                  marked with an arrow and with what it would earn there. (The page puts a sign beside the bay.)
//   the laptop     it starts on its desk, out in the world. At the first expansion it jumps down here, and
//                  it is fed here from then on. While you carry food about, its face is a pair of eyes
//                  that follow it.
//   the printers   each is an old desktop computer. Its monitor shows what it has been given: one thing, or,
//                  if it has been given several, each of them in turn, one turning over into the next in
//                  blocks. Bad copies come out of a mouth in the case and down a slide onto the belt: of
//                  the one thing, or of all of them mixed together.
//   the belt       it carries the copies: the printers', and the ones you make by clicking, which pop
//                  out wherever you clicked and are thrown onto it.
//   THE INTERNET   the biggest computer on the line, at the end of the belt. Its screen is a shop that buys
//                  anything: each copy hops up into the page, a hand clicks BUY, and it is sold.
//
// GPUs do not have a line of their own. They make the printers print more: bright chips of work fly
// down from the racks out in the territory into the printers, and each one comes out as another copy.
//
// It is laid out in "line units" (a pixel or so each) in a frame that is tipped toward you and
// leans sideways a little, like a drawing of a workbench: x runs along the belt, y is up, z is
// toward you. scene.js draws it after the world and tells it where things in the world are on screen.

import * as THREE from "../vendor/three.module.min.js";
import { makeLaptop } from "./hero.js";

const TILT = 0.56, CE = Math.cos(TILT), SE = Math.sin(TILT), KX = 0.3;
const PAD_X = 42, SEAT_X = 132, X0 = 192;            // along it: the bay, the laptop's seat, where the belt starts
const SEAT_Z = -6;                                   // ...and how far back the laptop sits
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
//                worth (what this copy's quality and extras do to its price), art (what it is a copy of) }; the page fills in d.price, the words for
//                what it fetched, to go on the shop's screen
//        item(art) what a copy of that thing has come out as: { name, stars, mods, x } (see rollItem in game.js)
//        buy(at) you have picked the food up for the first time: the page pays for it and answers whether it could. at: where, on the page
//        eat() the food was dropped in the mouth and swallowed;  hint(why) it was poked instead of dragged, or is not ready
//        say(why) the laptop has something to say: "ready" | "locked" about the food in the bay, "landed" as it comes down off its desk
//        give(id) the food was dropped on that printer (the id of what opened it), and has gone into it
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
  let netS = 1.55; // how much bigger than built the internet is drawn: the biggest thing on the line, but less so where the line is short
  let rect = { left: 0, bottom: 0 }, insetB = 0, horizon = 80;
  const v = new THREE.Vector3(), v2 = new THREE.Vector3(), v0 = new THREE.Vector3();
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
  const HAND = ["....XX......", "...XWWX.....", "...XWWX.....", "...XWWX.....", "...XWWXXX...", "...XWWXWWXX.", ".XXXWWXWWXWX", "XWWXWWWWWWWX",
    "XWWWWWWWWWWX", ".XWWWWWWWWWX", ".XWWWWWWWWWX", "..XWWWWWWWX.", "..XWWWWWWWX.", "...XWWWWWX..", "...XWWWWWX..", "...XXXXXXX.."];
  const handTex = painted((x) => {
    HAND.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === ".") return; x.fillStyle = ch === "X" ? "#15171a" : "#ffffff"; x.fillRect(i, j, 1, 1); }));
  }, 12, 16);
  handTex.magFilter = handTex.minFilter = THREE.NearestFilter; handTex.generateMipmaps = false;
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
    Promise.all([document.fonts.load('800 60px "Big Shoulders"'), document.fonts.load('900 96px "Big Shoulders"')]).then(() => { drawPage(); drawStamp(); }, () => {});
  }
  let netKick = 0, click = 0, stamped = 0;

  // Your laptop, once it has come down off its desk.
  const pet = makeLaptop(THREE);
  root.add(pet.group);
  pet.group.position.set(SEAT_X, 0, SEAT_Z);
  pet.group.visible = false;
  let petK = 0, petFrom = null, stageSeen = -1, begT = 2.5; // petK: 0 still on its desk .. 1 down here. petFrom: where on screen it jumped from, and how big it was there
  line.pet = pet;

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
  const pools = {}; // art -> { real, ghost }: the thing itself, cut out, for the bay
  const texOf = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const poolOf = (art) => pools[art] || (pools[art] = { real: null, ghost: null });
  const real = (art) => { const p = poolOf(art); return p.real || (p.real = texOf(sticker(Art.make(art, 0, 64), blank()))); };      // cut out: in the bay
  const ghost = (art) => { const p = poolOf(art); return p.ghost || (p.ghost = texOf(sticker(Art.make(art, 0, 64), blank(), true))); }; // only its shape
  // One of a handful of bad copies of it. mix: everything its printer has been given, this among it: then the copy comes
  // out mixed up with the others. Now and then one that is not on the belt gets redrawn, so they keep coming out different.
  const mixes = {}; // "art|everything in the mixture" -> [{ tex, raw, c, used, dead }]
  function wrong(art, mix) {
    const many = mix && mix.length > 1 ? mix : null, key = art + "|" + (many ? many.join() : ""), list = mixes[key] || (mixes[key] = []);
    const seed = () => 1 + Math.floor(Math.random() * 1e9);
    if (list.length < (many ? 5 : 7)) { const raw = Art.make(art, seed(), 64, many), c = sticker(raw, blank()), w = { tex: texOf(c), raw, c, used: 0, dead: false }; list.push(w); return w; }
    const w = list[Math.floor(Math.random() * list.length)];
    if (!w.used && Math.random() < 0.4) { Art.draw(w.raw, art, seed(), many); sticker(w.raw, w.c); w.tex.needsUpdate = true; }
    return w;
  }
  // a printer has been given something more: the copies it used to make are finished with, as soon as the last of them is sold
  function retire(sig) {
    for (const key in mixes) {
      if (!key.endsWith("|" + sig)) continue;
      for (const w of mixes[key]) { if (w.used) w.dead = true; else w.tex.dispose(); }
      delete mixes[key];
    }
  }
  // What is on a printer's monitor: everything it has been given, one thing after another. Each holds for a moment, then
  // breaks up into blocks that turn over, a few at a time, into the next.
  const SHOW = 64, HOLD = 1.5, TURN = 0.45;
  const ORDER = [...Array(64).keys()].sort((a, b) => ((a * 37 + 11) % 64) - ((b * 37 + 11) % 64)); // the order the blocks go in: scattered, and the same every time
  const stills = {}; // art -> the thing itself, a screen pixel to each of its own
  const still = (art) => stills[art] || (stills[art] = (() => {
    const c = blank(), x = c.getContext("2d");
    c.width = c.height = SHOW;
    x.imageSmoothingEnabled = false;
    x.drawImage(Art.make(art, 0, 64), 0, 0, SHOW, SHOW);
    return c;
  })());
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
  // It stands in the bay: a ring painted on the floor beside the laptop.
  // state: "locked" too dear · "ready" you can afford it · "owned" bought, and yours to feed · "mystery" it is somewhere
  // you do not own yet.   st: "" at rest · "drag" in your hand · "eat" going down · "back" on its way back
  const FOOD = 66;
  const food = (() => {
    const paint = new THREE.MeshBasicMaterial({ color: PAINT, transparent: true, depthWrite: false });
    const dark = new THREE.MeshBasicMaterial({ color: "#20242a", transparent: true, depthWrite: false });
    face(root, DISC, dark, 56, 1, 56, PAD_X, 0.3, 6);
    face(root, RING, paint, 68, 1, 68, PAD_X, 0.5, 6);
    const ring = face(root, RING, new THREE.MeshBasicMaterial({ color: CASH, transparent: true, opacity: 0, depthWrite: false }), 68, 1, 68, PAD_X, 0.8, 6);
    const mat = new THREE.MeshBasicMaterial({ map: BLANK, transparent: true, alphaTest: 0.03 });
    const m = face(root, QUAD, mat, 1, 1, 1, 0, 0, 0);
    m.visible = false;
    return { x: PAD_X, m, mat, paint, dark, ring, tag: null, tagOff: false, box: { x: 0, y: 0, hw: 0, hh: 0 }, show: 1,
      art: null, state: "", st: "", t: 0, pop: 1, shake: 0, hop: 0, fx: 0, fy: 0, teach: false };
  })();
  const foods = [food];
  let carried = null, looked = false; // it is in your hand (or on its way down); the pointer is over it
  const drag = { X: 0, Y: 0, vx: 0, x0: 0, y0: 0 };
  const mouth = { x: 0, y: 0, reach: 100 };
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
  // What it could do, while it is in your hand: drops.fresh, a printer of its own (words for what that would earn, or null
  // if there is no room for one); drops.into, the printers it could be given to and what it would earn in each.
  let drops = null, notesDim = false;
  // The printer the thing in your hand is over, of those it could be given to. It need not be right on it: the nearest
  // one within reach counts (they are small, on a phone), unless the laptop's mouth is nearer still.
  function aimed() {
    if (!drops) return null;
    let best = null, least = 1;
    for (const p of printers) {
      if (drops.into[p.id] == null || p.k < 1) continue;
      const d = Math.hypot(drag.X - p.box.x, drag.Y - p.box.y) / Math.max(46, p.box.hw + 26);
      if (d < least) { least = d; best = p; }
    }
    return best && Math.hypot(drag.X - mouth.x, drag.Y - mouth.y) / mouth.reach >= least ? best : null;
  }
  const marks = [arrow]; // one over each place it could go
  for (let i = 1; i < 7; i++) { const m = new THREE.Mesh(QUAD, arrow.material); m.renderOrder = 6; m.visible = false; root.add(m); marks.push(m); }

  // ----- printers -----
  const printers = [];
  let synced = false;
  // Each printer is an old desktop computer. What it prints is up on its monitor. The copies come out of a mouth
  // in the front of the case and go down a slide, in the printer's own colour, onto the belt.
  const CASE_W = 46, CASE_H = 24, CASE_D = 28, FZ = CASE_D / 2;      // the case, and where its front face is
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
  // q: { id (of the thing that opened it), items (everything it has been given: their pictures' names, that first), rate }
  function addPrinter(q, instant) {
    const { id, rate } = q, items = q.items.slice(), tier = items.length;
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
    const pic = face(sign, QUAD, new THREE.MeshBasicMaterial({ map: shown, transparent: true }), 22.4, 22.4, 1, 0, 20.5, 7.45);
    put(sign, glow(CASH), 2, 1.2, 0.5, 15.5, 6.5, 7);
    const made = { id, items, rate, tier, g, body, sign, pic, shown, back, at: 0, turn: Math.random() * HOLD, turned: 0, led, slide, screen, buzz: 0, lit: 0, near: 0, k: instant ? 1 : 0, squash: 0,
      next: 0.3 + Math.random() * 1.2, queue: [], qt: 0, x: 0, fit: 1, box: { x: 0, y: 0, hw: 0, hh: 0 } };
    printers.push(made);
    showOn(made, items[0]);
    dirty = true;
  }

  // ----- what rides the belt, and the work the GPUs send -----
  const copies = [], jobs = [];
  for (let i = 0; i < 64; i++) {
    const m = face(root, QUAD, new THREE.MeshBasicMaterial({ map: BLANK, transparent: true, alphaTest: 0.3 }), 1, 1, 1, 0, 0, 0);
    m.visible = false;
    copies.push({ m, live: false, w: null, st: 0, t: 0, x: 0, lx: 0, X: 0, Y: 0, fx: 0, fy: 0, tok: 0, gold: false, tilt: 0, spin: 0, ph: 0, fit: 1 });
  }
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
  const AMBER = new THREE.Color("#ffb347"), GREEN = new THREE.Color(CASH);
  const after = []; // what to tell the page once this frame's moving is done
  // it: the copy itself, if there is one to show on the page
  const SOLD_PIC = document.createElement("canvas"); // the page's own picture of the last thing sold (the copy's drawing gets reused)
  SOLD_PIC.width = SOLD_PIC.height = STK;
  function sell(kind, tok, gold, it) {
    netKick = click = 1;
    toScreen(x1 + NX * netS, (NET_TALL * netS) + 12, NET_Z - 20, v); // over the top of it
    const d = { tok, kind, gold, x: rect.left + v.x + (kind === "hand" ? 26 : -26) * s, y: rect.bottom - v.y, worth: it && it.item ? it.item.x : 1, art: it ? it.art : null, price: "" };
    const item = it && it.pic ? it.item : null;
    if (item) { const x = SOLD_PIC.getContext("2d"); x.clearRect(0, 0, STK, STK); x.drawImage(it.pic, 0, 0); }
    after.push(() => {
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
    const w = wrong(art, mix);
    w.used++;
    it.item = item || (hooks.item && hooks.item(art)) || { name: "", stars: 1, mods: [], x: 1 };
    Object.assign(it, { live: true, w, art, tok, gold: !!gold, t: 0, tilt: (Math.random() - 0.5) * 0.5, spin: (Math.random() - 0.5) * 5, ph: Math.random() * 6 });
    if (it.item.mods.length && Art.modify) { // something extra about this one: it gets a drawing of its own
      if (!it.own) { it.own = blank(); it.ownTex = texOf(it.own); }
      const x = WORK.getContext("2d");
      x.clearRect(0, 0, ART, ART);
      x.drawImage(w.raw, 0, 0);
      Art.modify(WORK, it.item.mods, 1 + Math.floor(Math.random() * 1e9));
      sticker(WORK, it.own);
      it.ownTex.needsUpdate = true;
      it.m.material.map = it.ownTex; it.pic = it.own;
    } else { it.m.material.map = w.tex; it.pic = w.c; }
    it.m.material.color.set(gold ? 0xffe9a0 : 0xffffff);
    it.m.visible = true;
    return it;
  }
  function stop(it) {
    it.live = false;
    it.m.visible = false;
    if (it.w && --it.w.used <= 0 && it.w.dead) it.w.tex.dispose(); // (its printer makes something else now, and this was the last of these)
    it.w = null;
  }

  // ----- layout -----
  const boxAt = (b, x, y, z, hw, hh) => { toScreen(x, y, z, v); b.x = v.x; b.y = v.y; b.hw = hw * s; b.hh = hh * s; };
  const petBox = { x: 0, y: 0, hw: 0, hh: 0 }, netBox = { x: 0, y: 0, hw: 0, hh: 0 };
  const hit = (b, X, Y) => Math.abs(X - b.x) <= b.hw && Math.abs(Y - b.y) <= b.hh;
  const host = canvas.parentNode;
  const mk = (cls) => { const el = document.createElement("div"); el.className = cls; host.appendChild(el); return el; };
  // words the page supplies and the line puts in place: the price hanging off the thing in each bay, and what the empty floor is for
  const hintA = mk("lanehint");
  food.tag = mk("linetag");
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
    const ax1 = env.lead + 8 + 6 * s1, ay1 = insetB + 6 + s1 * SE * ZFRONT, W1 = (cw - 16 - ax1) / s1;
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
    horizon = line.horizon = ay + s * SE * ZBACK;                                   // where the floor ends and the world begins
    line.h = 6 + s * (SE * (ZFRONT + 46) + CE * 78);                                // up to the tops of the printers (the internet, at the far end, stands taller)
    floor.scale.set(cw + 4, horizon, 1); floor.position.set(cw / 2, horizon / 2, -3500);
    lip.scale.set(cw + 4, 2, 1); lip.position.set(cw / 2, horizon - 1, -3450);
    net.position.set(x1, 0, NET_Z);
    shapeBelt(beltA);
    // printers stand along the back of the belt. A few of them are big; a lot of them squeeze up.
    const n = printers.length, first = X0 + 40, room = x1 - 50 - first, pitch = n > 1 ? Math.min(66, room / (n - 1)) : 66;
    printers.forEach((p, i) => {
      p.x = first + i * pitch;
      p.fit = clamp(pitch / 54, 0.6, 1.3);
      p.g.position.set(p.x, 0, FACE_Z - FZ * p.fit);
      boxAt(p.box, p.x, 30 * p.fit, FACE_Z - FZ * p.fit, 26 * p.fit, 33 * p.fit);
    });
    boxAt(petBox, SEAT_X, 26, SEAT_Z - 6, 42, 36);
    boxAt(netBox, x1 + NX * netS, 48 * netS, NET_Z, NX * netS, 50 * netS);
    boxAt(food.box, PAD_X, 40, 6, 40, 44);
    const key = [ax, ay, s, insetB, x1].map((n2) => n2.toFixed(1)).join();
    if (key !== cssKey) {
      cssKey = key;
      const px = (n2) => n2.toFixed(0) + "px";
      toScreen(PAD_X - 44, 76, 6, v); // hanging off its top corner, clear of the laptop
      food.tag.style.left = px(v.x); food.tag.style.bottom = px(v.y);
      toScreen(X0 + 6, 0, ZA, v);
      hintA.style.left = px(v.x); hintA.style.bottom = px(v.y); hintA.style.maxWidth = px(Math.max(60, s * (x1 - X0 - 24)));
      host.style.setProperty("--line-top", px(insetB + line.h));
      host.style.setProperty("--horizon", px(horizon));
    }
  }

  // ----- every frame -----
  // env: { cw, ch, rect, inset, stage, zt (how far through a zoom-out, 1 when still), pointer (page),
  //        mouth {x,y} the laptop on the desk, heroPx how many pixels one unit of it is there, rack(out) a working rack }
  //        (positions are on the canvas, y up from its bottom edge)
  line.step = (dt, env) => {
    clock += dt;
    frame(env);

    // the belt unrolls when there is something to put on it, and then never stops
    if (beltA.k !== beltA.want) { beltA.k = clamp(beltA.k + (beltA.want > beltA.k ? 1 : -1) * dt / 0.7, 0, 1); shapeBelt(beltA); }
    if (!calm) beltA.tex.offset.x = -((clock * RUN) / PERIOD) % 1;

    // the internet swallows, blinks and hums
    shopT += dt;
    if (shopT > 7) { shopT = 0; shop = (shop + 1) % SHOPS.length; drawPage(); } // a different shop every few seconds
    netKick = Math.max(0, netKick - dt * 5);
    click = Math.max(0, click - dt * 9);
    stamped = Math.max(0, stamped - dt * 2.2);
    net.scale.set(netS * (1 + 0.02 * netKick), netS * (1 + 0.035 * netKick), netS * (1 + 0.02 * netKick));
    press.material.opacity = 0.55 * click;
    stamp.material.opacity = Math.min(1, stamped * 3);
    stamp.scale.set(36 * (1 + 0.5 * Math.max(0, stamped - 0.8) * 5), 16 * (1 + 0.5 * Math.max(0, stamped - 0.8) * 5), 1);
    // the hand hovers over BUY, and jabs it every time something arrives
    const jab = Math.sin(Math.min(1, click * 1.3) * Math.PI * 0.5), idle = calm ? 0 : Math.sin(clock * 2.6) * 0.9 * (1 - jab);
    hand.position.set(HAND_AT.x + 5 * (1 - jab) + idle * 0.4, HAND_AT.y - 4 * (1 - jab) + idle, HAND_AT.z);
    hand.scale.set(HAND_W * (1 - 0.1 * jab), HAND_H * (1 - 0.1 * jab), 1);
    leds.forEach((m, i) => { m.material.color.set(Math.sin(clock * (2.2 + i * 0.9) + i * 1.9) > 0.2 ? (i === 4 ? "#ff6b47" : i === 2 ? "#ffb347" : CASH) : "#1a3d2b"); });

    // Your laptop. It is on its desk, out in the world, until the first expansion. Then it jumps down here.
    const down = env.stage >= 1;
    if (!down) petK = 0;
    else if (petK === 0) {
      if (stageSeen === 0) petFrom = { x: env.mouth.x, y: env.mouth.y, k: Math.max(5, (env.heroPx || 22) / s) }; // it was up on the desk a moment ago
      else petK = 1;                                                                                             // (a saved game: it came down long ago)
    }
    stageSeen = env.stage;
    if (down && petK < 1) {
      petK = Math.min(1, petK + dt / 0.9);
      if (petK >= 1) { pet.poke(); after.push(() => hooks.say && hooks.say("landed")); }
    }
    pet.group.visible = petK > 0;
    if (petK > 0 && petK < 1 && petFrom) { // in the air: off the desk, one turn, and down onto the floor
      const e = petK * petK * (3 - 2 * petK);
      toScreen(SEAT_X, 0, SEAT_Z, v2);
      toLocal(mix(petFrom.x, v2.x, e), mix(petFrom.y, v2.y, e) + Math.sin(petK * Math.PI) * 80, mix(130, SEAT_Z, e), v);
      pet.group.position.copy(v);
      pet.group.scale.setScalar(mix(petFrom.k, 22, e));
      pet.group.rotation.set(0, (1 - e) * -6.283, 0);
    } else {
      pet.group.position.set(SEAT_X, 0, SEAT_Z);
      pet.group.scale.setScalar(22);
      pet.group.rotation.set(0, 0, 0);
    }
    // Its eyes follow the cursor, which is also where the food is while you are carrying it.
    const held = !!carried;
    const crave = held || !food.art || food.state === "mystery" ? 0 : food.state === "locked" ? 1 : 2; // food beside it: 1 that it cannot have yet, 2 that it could
    const lookX = held ? rect.left + drag.X : env.pointer.x, lookY = held ? rect.bottom - drag.Y : env.pointer.y, seen = held || env.pointer.x > -9000;
    toScreen(SEAT_X, 22, SEAT_Z - 24, v2); // the middle of its face
    const px = rect.left + v2.x, py = rect.bottom - v2.y, here = petK >= 1;
    pet.tick(dt, seen ? clamp((lookX - px) / (held ? 170 : 320), -1, 1) : 0, seen ? clamp((lookY - py) / (held ? 170 : 320), -1, 1) : 0);
    if (petK > 0.5) { mouth.x = v2.x; mouth.y = v2.y - 5 * s; mouth.reach = 62 * s + 18; }
    else { mouth.x = env.mouth.x; mouth.y = env.mouth.y; mouth.reach = 105; }
    // and now and then it says so
    if (crave && (here || !down)) {
      begT -= dt;
      if (begT <= 0) { begT = 7 + Math.random() * 6; const why = crave > 1 ? "ready" : "locked"; after.push(() => hooks.say && hooks.say(why)); }
    } else begT = Math.min(begT, 3);

    // the next new thing, standing in its ring
    line.gape = 0;
    const far = Math.hypot(drag.X - mouth.x, drag.Y - mouth.y), depth = 6, beat = (clock * 0.9) % 1;
    for (const f of foods) {
      const owned = f.state === "owned", ready = f.state === "ready";
      f.show += ((f.art ? 1 : 0) - f.show) * Math.min(1, dt * 5); // a ring with nothing to stand in it is not painted
      f.paint.opacity = f.dark.opacity = f.show;
      f.paint.color.set(owned ? CASH : PAINT);
      f.ring.material.opacity = owned && !f.st ? 0.6 * (1 - beat) : 0;
      f.ring.scale.setScalar(68 + 46 * beat);
      const off = !!f.st || owned || !f.art; // its price is not showing: it is yours, or it is in your hand
      if (off !== f.tagOff) { f.tagOff = off; f.tag.classList.toggle("held", off); }
      f.m.visible = !!f.art;
      if (!f.art) continue;
      f.t += dt;
      f.pop = Math.min(1, f.pop + dt / 0.35);
      f.shake = Math.max(0, f.shake - dt * 2.4);
      f.hop = Math.max(0, f.hop - dt * 2);
      let size = FOOD * backOut(f.pop), rot = 0;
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
        if (k >= 1) { f.art = null; f.st = ""; f.m.visible = false; carried = null; after.push(() => hooks.eat()); }
      } else if (f.st === "give") { // into the printer you dropped it on
        const k = Math.min(1, f.t / 0.2), p = f.to;
        toScreen(p.x, (CASE_H + 20) * p.fit, FACE_Z - FZ * p.fit, v2);
        toLocal(mix(f.fx, v2.x, k), mix(f.fy, v2.y, k), 96, v);
        size = mix(78 / s, 12, k);
        rot = k * -4;
        if (k >= 1) { const id = p.id; f.art = null; f.st = ""; f.to = null; f.m.visible = false; carried = null; p.squash = 1; p.buzz = 1; after.push(() => hooks.give(id)); }
      } else {
        v.set(f.x + Math.sin(f.shake * 26) * 5 * f.shake, 0, depth);
        let lift = 0;
        if (owned) { // yours: it bobs, waiting to be fed
          lift = Math.abs(Math.sin(clock * 3.1)) * 6;
          if (f.teach && !calm) { // until you have got the idea, it keeps starting off toward the laptop on its own
            const u = (clock % 2.8) / 0.95, d = u < 1 ? Math.sin(u * Math.PI) ** 2 * 46 : 0;
            v.x += d * (env.stage ? 1 : 0.75);
            lift += d * (env.stage ? 0.12 : 0.7);
            rot = -d * 0.004;
          }
        } else if (ready && !calm) size *= 1 + 0.04 * Math.sin(clock * 5); // for sale, and you can afford it: it nods at you
        lift += Math.sin(Math.min(1, 1 - f.hop) * Math.PI) * 22 * (f.hop > 0 ? 1 : 0);
        v.y = 6 + size / CE / 2 + lift;
        if (f.st === "back") { // let go of short of the laptop: it goes back to where it waits
          const k = Math.min(1, f.t / 0.28), e = 1 - (1 - k) * (1 - k);
          toScreen(v.x, v.y, v.z, v2);
          toLocal(mix(f.fx, v2.x, e), mix(f.fy, v2.y, e), mix(96, depth, e), v);
          size = mix(78 / s, size, e);
          if (k >= 1) f.st = "";
        }
      }
      f.m.position.copy(v);
      f.m.scale.set(size, size / CE, 1);
      f.m.rotation.z = rot;
      // what you cannot have yet is only a shape; what you cannot afford yet is dimmed
      const ghosted = f.state === "mystery" && !f.st, map = ghosted ? ghost(f.art) : real(f.art);
      if (f.mat.map !== map) f.mat.map = map;
      f.mat.color.set(ghosted ? "#333940" : f.state === "locked" && !f.st ? "#a4a8ac" : "#ffffff");
    }
    // Where it could go, marked while it is in your hand (and, fainter, while your pointer is on it): a ring on the floor
    // where a printer of its own would stand, and an arrow over that and over every printer it could be given to
    // instead, each with what it would earn there.
    const mark = drops && food.art && food.state !== "mystery" ? (carried ? 1 : looked && !food.st ? 0.5 : 0) : 0;
    spotK += (mark - spotK) * Math.min(1, dt * 8);
    let used = 0, over = null;
    const point = (x, y, z, k, words) => { // an arrow over that spot, and its words over the arrow
      const m = marks[used], note = notes[used++], bob = calm ? 0 : 5 * Math.abs(Math.sin(clock * 5 + x * 0.05));
      m.position.set(x, y + bob, z);
      m.scale.set(20 * k, (20 * k) / CE, 1);
      m.visible = true;
      toScreen(x, y + 14 * k, z, v);
      const key = words + "|" + Math.round(v.x) + "|" + Math.round(v.y);
      if (note.key !== key) { note.key = key; note.el.textContent = words; note.el.style.left = Math.round(v.x) + "px"; note.el.style.bottom = Math.round(v.y) + "px"; }
      note.el.hidden = !words;
    };
    if (mark) {
      if (carried && carried.st === "drag") over = aimed();
      if (drops.fresh != null) {
        const n = printers.length, first = X0 + 40, pitch = n ? Math.min(66, (x1 - 50 - first) / n) : 66, sf = clamp(pitch / 54, 0.6, 1.3);
        spot.position.set(first + n * pitch, 0.9, FACE_Z - FZ * sf + 2);
        spot.scale.setScalar(62 * sf * (1 + 0.07 * Math.sin(clock * 6)));
        point(first + n * pitch, 26 * sf, FACE_Z, sf, drops.fresh);
      }
      for (const p of printers) if (drops.into[p.id] != null && used < marks.length) point(p.x, (CASE_H + 62) * p.fit, FACE_Z, p.fit, drops.into[p.id]);
    }
    spot.material.opacity = mark && drops.fresh != null ? 0.9 * spotK : 0;
    arrow.material.opacity = spotK;
    for (let i = used; i < marks.length; i++) { marks[i].visible = false; if (!notes[i].el.hidden) notes[i].el.hidden = true; }
    const dim = !carried && mark > 0;
    if (dim !== notesDim) { notesDim = dim; for (const n of notes) n.el.classList.toggle("dim", dim); }
    pet.gape(petK > 0.5 ? line.gape : 0);

    // printers: each drops a copy every so often, and whatever it has been asked for on top
    let total = 0;
    for (const p of printers) total += clamp(0.3 + 0.16 * p.rate, 0.3, 1.1);
    const ease = Math.min(1, 4 / Math.max(total, 1e-6)), running = beltA.k >= 1; // (what the GPUs send comes on top of this)
    for (const p of printers) {
      p.k = Math.min(1, p.k + dt / 0.45);
      p.squash = Math.max(0, p.squash - dt * 5);
      p.g.scale.setScalar(Math.max(0.001, backOut(p.k)) * p.fit * (1 + 0.09 * p.near));
      p.body.scale.set(1 + 0.13 * p.squash, 1 - 0.22 * p.squash, 1 + 0.13 * p.squash);
      p.sign.position.y = CASE_H * (1 - 0.22 * p.squash) + 6 * Math.sin(p.squash * Math.PI);          // the monitor hops
      if (p.items.length > 1) { // its screen goes round everything it has been given
        p.turn += dt;
        if (p.turn >= HOLD) {
          const next = (p.at + 1) % p.items.length, n = calm ? 64 : Math.min(64, Math.ceil(((p.turn - HOLD) / TURN) * 8) * 8); // eight blocks at a time
          if (n >= 64) { p.at = next; p.turn = 0; p.turned = 0; showOn(p, p.items[next]); }
          else if (n !== p.turned) { p.turned = n; showOn(p, p.items[p.at], p.items[next], n); }
        }
      }
      p.slide.rotation.x = SLIDE_A + 0.16 * Math.sin(p.squash * Math.PI);                              // and the slide kicks
      p.led.visible = p.squash > 0.2 || Math.sin(clock * 4 + p.x) > -0.5;
      p.lit += ((mark && drops.into[p.id] != null ? 1 : 0) - p.lit) * Math.min(1, dt * 8);              // what is in your hand could be given to this one
      p.near += ((p === over ? 1 : 0) - p.near) * Math.min(1, dt * 12);                                 // ...and is right over it
      if (p.buzz > 0 || p.lit > 0.01) { // work has just arrived from a GPU, or it could be given what is in your hand
        p.buzz = Math.max(0, p.buzz - dt * 3.2);
        p.screen.material.color.copy(p.back).lerp(AMBER, p.buzz * 0.85).lerp(GREEN, p.lit * (0.45 + 0.25 * Math.sin(clock * 7)));
      }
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
        if (k >= 1) { sell(it.tok ? "hand" : "self", it.tok, it.gold, it); stop(it); continue; }
      }
      it.m.position.copy(v);
      it.m.scale.set(size, (size / CE) * flat, 1);
      it.m.rotation.z = rot;
    }

    // Work from the GPUs: a chip flies down from one of the racks out in the territory into a printer, and that
    // printer prints one more copy for it. The harder the GPUs are working, the more of them come.
    if (level > 0 && printers.length && running) {
      jobT -= dt * level;
      if (jobT <= 0) {
        jobT = 0.26 + Math.random() * 0.22;
        const j = jobs.find((q) => !q.live), p = printers[Math.floor(Math.random() * printers.length)];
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
        if (printers.includes(p)) { p.buzz = 1; if (p.queue.length < 6) p.queue.push({ tok: 0, gold: false }); }
      }
    }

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
  // The printers it has, in order: [{ id, items, rate }] (see addPrinter). One that has been given something more since
  // last time shows it on its monitor straight away, and from then on mixes it into its copies.
  line.set = (list) => {
    const first = !synced;
    synced = true;
    if (printers.some((p, i) => !list[i] || list[i].id !== p.id)) { // (not the same printers: start again)
      while (printers.length) { const p = printers.pop(); retire(p.items.join()); p.shown.dispose(); root.remove(p.g); }
      dirty = true;
    }
    list.forEach((q, i) => {
      const p = printers[i];
      if (!p) { addPrinter(q, first); return; }
      p.rate = q.rate;
      if (p.items.join() === q.items.join()) return;
      retire(p.items.join());
      p.items = q.items.slice(); p.tier = p.items.length;
      p.at = p.items.length - 1; p.turn = 0; p.turned = 0; // the new thing comes up on its screen straight away
      showOn(p, p.items[p.at]);
      p.squash = 1; p.buzz = 1;
    });
    beltA.want = list.length ? 1 : 0;
    if (first) { beltA.k = beltA.want; dirty = true; }
  };
  // how hard the GPUs are working (0: there are none, or they are switched off): that much work comes down to the printers
  line.flow = (lv) => { level = Math.min(1.7, lv); };
  // What is in the bay: art (or null), "ready" | "locked" | "owned" | "mystery", the words on its tag, whether to show how it is
  // done, and where it could go: { fresh: words for what a printer of its own would earn (null: no room for one),
  // into: { the id of a printer it could be given to: words for what it would earn there } }
  line.offer = (art, state, label, teach, where) => {
    const f = food;
    f.teach = !!teach;
    drops = where ? { fresh: where.fresh == null ? null : where.fresh, into: where.into || {} } : null;
    if (f.tag.textContent !== label) f.tag.textContent = label;
    const cls = "linetag " + (art ? state : "none") + (f.tagOff ? " held" : "");
    if (f.tag.className !== cls) f.tag.className = cls;
    f.state = art ? state : "";
    if (art === f.art || f.st === "drag" || f.st === "eat" || f.st === "give") return;
    f.art = art; f.st = ""; f.pop = 0;
  };
  // what the floor says while there is no belt on it yet
  line.hints = (text) => {
    if (hintA.textContent !== text) hintA.textContent = text;
    const cls = "lanehint" + (beltA.want > 0 ? " off" : "");
    if (hintA.className !== cls) hintA.className = cls;
  };
  // A copy made by hand appears at this spot on the page, and is thrown onto the belt. False if there is nowhere to put it.
  line.copy = (pageX, pageY, art, tok, gold, item) => {
    if (beltA.k < 1) return false;
    const it = freeCopy();
    if (!it) return false;
    const from = printers.find((q) => q.items.includes(art));
    start(it, art, tok, gold, item, from ? from.items : null);
    it.st = 0; it.X = pageX - rect.left; it.Y = rect.bottom - pageY;
    toLocal(it.X, it.Y, ZA, v);
    it.lx = Math.max(clamp(v.x, X0 + 16, x1 - 44), x1 - 340); // never so far up the belt that the money takes long to arrive
    return true;
  };
  // the printer that has been given this thing prints one, mostly of it (now, or as soon as it is built)
  line.print = (art, tok, gold, item) => {
    const p = printers.find((q) => q.items.includes(art));
    if (!p || p.queue.length > 12) return false;
    p.queue.push({ tok, gold, item, art });
    return true;
  };
  // what is under this point on the page, if any part of the line is
  line.pick = (pageX, pageY) => {
    const X = pageX - rect.left, Y = rect.bottom - pageY;
    if (food.art && !food.st && hit(food.box, X, Y)) return { what: "food" };
    if (petK > 0.6 && hit(petBox, X, Y)) return { what: "pet" };
    for (const p of printers) if (p.k >= 1 && hit(p.box, X, Y)) return { what: "printer", art: p.items[Math.floor(Math.random() * p.items.length)] };
    if (hit(netBox, X, Y)) return { what: "net" };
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
    f.st = "drag"; f.t = 0; carried = f;
    drag.X = drag.x0 = pageX - rect.left; drag.Y = drag.y0 = rect.bottom - pageY; drag.vx = 0;
    return true;
  };
  line.dragTo = (pageX, pageY) => {
    const X = pageX - rect.left;
    drag.vx += X - drag.X;
    drag.X = X; drag.Y = rect.bottom - pageY;
  };
  // Let go of it. On a printer it could be given to: it goes into that. Close enough to the mouth: it goes in there, and
  // gets a printer of its own (unless there is no room for one). Anywhere else: back to the bay.
  line.drop = (pageX, pageY) => {
    const f = carried;
    if (!f || f.st !== "drag") return;
    line.dragTo(pageX, pageY);
    f.fx = drag.X; f.fy = drag.Y; f.t = 0;
    const to = aimed();
    if (to) { f.st = "give"; f.to = to; return; }
    if (Math.hypot(drag.X - mouth.x, drag.Y - mouth.y) <= mouth.reach) {
      if (drops && drops.fresh == null) { f.st = "back"; carried = null; after.push(() => hooks.hint("full")); return; } // no room for another printer
      f.st = "eat"; return;
    }
    f.st = "back"; carried = null;
    if (Math.hypot(drag.X - drag.x0, drag.Y - drag.y0) < 8) after.push(() => hooks.hint("drag")); // a click, not a drag
  };
  line.holding = () => !!carried && carried.st === "drag";
  line.look = (on) => { looked = !!on; }; // the pointer is over the food in the bay
  line.nudge = () => { if (food.art && !food.st) food.hop = 1; };
  // where on the page its mouth is right now (the close-up's, once that is there), and the top of its head
  line.mouth = () => ({ x: rect.left + mouth.x, y: rect.bottom - mouth.y });
  line.pad = () => ({ x: rect.left + food.box.x, y: rect.bottom - food.box.y }); // where the food is waiting
  line.where = (id) => { // where on the page that printer's monitor is (id: of what opened it), if there is such a printer
    const p = printers.find((q) => q.id === id);
    if (!p) return null;
    toScreen(p.x, (CASE_H + 44) * p.fit, FACE_Z, v);
    return { x: rect.left + v.x, y: rect.bottom - v.y };
  };
  line.seated = () => petK > 0.5;
  line.away = () => petK > 0; // it has left its desk (it is in the air, or down here)
  line.petTop = () => { toScreen(SEAT_X, 62, -10, v); return { x: v.x, y: ch - v.y }; };
  return line;
}
