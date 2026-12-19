// One pad at the end of the belt fills, seals and dispatches each carton.
// All dimensions use the same orthographic workbench coordinates as line.js.
import * as THREE from "../vendor/three.module.min.js";
import { makeDispatch, SHIP_AT } from "./dispatch.js?v=direct-drop";
import { MAX_ORDER, buyerReaction, cartPayout, cartValue, cashKind } from "./buyer-queue.js?v=single-pad";
import { makeCashArt } from "./cash-art.js";
import { buyerBundle } from "./stage-cash.js";

export const DOCK = { x: 42, z: 17, width: 88, height: 105, registerX: 48, registerY: -12 };
const BED = 6, HALF_PI = Math.PI / 2;
const clamp = t => Math.min(1, Math.max(0, t));
const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
const font = '"Big Shoulders", "Arial Narrow", Arial, sans-serif';
const shell = "#343b46", steel = "#9ca8b3", ink = "#171d26", yellow = "#ffb432", green = "#53f2a3";

export function makeShipping({ box, quad, painted, calm, ce, se, skew, release, flaws, paid, priceCart, portrait, sites, dollars }) {
  const root = new THREE.Group(), floor = new THREE.Group();
  root.scale.y = 1 / ce;
  // Flatten the view slightly so the company labels face the player.
  floor.matrixAutoUpdate = false;
  floor.matrix.set(1,0,.23-skew,-skew*DOCK.z, 0,1,se-.37,se*DOCK.z, 0,0,1,DOCK.z, 0,0,0,1);
  root.add(floor);
  const cube = box.clone(), normals = cube.getAttribute("normal"), shades = [];
  for (let i = 0; i < normals.count; i++) {
    const y = normals.getY(i), light = y > 0 ? 1.36 : y < 0 ? .5 : normals.getZ(i) > 0 ? 1 : .63;
    shades.push(light, light, light);
  }
  cube.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  // Draw the rollers, register, carton and folding flaps in one batch.
  const parts = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({vertexColors:true}), 80);
  parts.frustumCulled = false;
  parts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parts.setColorAt(0, new THREE.Color());
  parts.instanceColor.setUsage(THREE.DynamicDrawUsage);
  floor.add(parts);
  const piece = new THREE.Object3D(), colors = new Map();
  function block(c, x,y,z, w,h,d, rx=0, ry=0, rz=0) {
    if (!colors.has(c)) colors.set(c, new THREE.Color(c));
    piece.position.set(x,y,z);
    piece.scale.set(w,h,d);
    piece.rotation.set(rx,ry,rz);
    piece.updateMatrix();
    const i = parts.count++;
    parts.setMatrixAt(i, piece.matrix);
    parts.setColorAt(i, colors.get(c));
  }
  function panel(texture) {
    const mesh = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({map:texture}));
    floor.add(mesh);
    return mesh;
  }
  function lettering(ctx, text, x, y, width, size) {
    ctx.font = "800 " + size + "px " + font;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, x, y, width);
  }
  const labels = new Map();
  for (const site of sites) {
    const label = painted(c => {
      c.fillStyle = "#fff8e9"; c.fillRect(0,0,384,160);
      c.fillStyle = site.bar; c.fillRect(5,5,374,150);
      c.fillStyle = site.ink;
      if (site.name === "Facepage Market") {
        lettering(c,"Facepage",192,49,350,86);
        lettering(c,"MARKET",192,125,260,60);
      } else lettering(c,site.name,192,89,334,133);
    },384,160);
    labels.set(site, label);
  }
  const waybill = painted(c => {
    c.fillStyle = "#fffbed"; c.fillRect(0,0,168,108);
    c.fillStyle = ink; c.fillRect(10,9,35,34);
    c.fillRect(54,10,94,7); c.fillRect(54,23,54,5); c.fillRect(54,34,78,5);
    for (let x=10,i=0; x<156; i++) {
      const w = 2 + (i*23%5);
      c.fillRect(x,55,w,43); x += w + 2 + i%3;
    }
  },168,108);
  const dial = painted(()=>{},384,102);
  const screen = panel(dial);
  const label = panel(labels.get(sites[0])), sticker = panel(waybill);
  const cash = makeCashArt((rows, palette) => painted(c => {
    rows.forEach((row,y) => [...row].forEach((ch,x) => {
      if (ch !== " ") { c.fillStyle = palette[ch]; c.fillRect(x,y,1,1); }
    }));
  }, Math.max(...rows.map(row=>row.length)), rows.length));

  const receipts = Array.from({length: MAX_ORDER*2}, () => document.createElement("canvas"));
  let pulse = 0, unit = 1;
  function snapshot(sale, slot) {
    const canvas = receipts[slot];
    if (canvas.width !== sale.c.width || canvas.height !== sale.c.height) {
      canvas.width = sale.c.width;
      canvas.height = sale.c.height;
    }
    const copy = canvas.getContext("2d");
    copy.clearRect(0,0,canvas.width,canvas.height);
    copy.drawImage(sale.c,0,0);
    const print = sale.print;
    return { ...sale, art:print.w.subject, c:canvas, portrait:portrait(print),
      reaction:buyerReaction(sale.item,sale.match,flaws) };
  }
  function showTotal(text) {
    const c = dial.image.getContext("2d");
    c.fillStyle = "#102722"; c.fillRect(0,0,384,102);
    c.fillStyle = green;
    lettering(c,text,192,56,350,90);
    dial.needsUpdate = true;
  }
  showTotal("$0");
  const queue = makeDispatch({
    sites, snapshot, priceCart,
    release(entry) { release(entry.print); entry.print = null; },
    paid(order) {
      const payout = cartPayout(order), bundle = buyerBundle(order.cashStage, cashKind(order,payout));
      pulse = 1;
      showTotal("+" + dollars(cartValue(order)));
      paid(order, cash[bundle[0]].image, payout, bundle);
    }
  });

  // One short roller bed. The two guides pinch in as the tape goes on.
  function bench(seal, width) {
    const x = DOCK.x;
    block(ink,x,-4,0,88,16,39);
    block("#646d79",x,2,0,88,6,40);
    for (let j=-5;j<=5;j++) {
      block(steel,x+j*8,5,0,6,2,36);
      block("#d9dfe1",x+j*8-1,6.1,0,2,.4,34);
    }
    block(shell,x,-4,21,88,16,4);
    block(steel,x,3,21,88,2,5);
    for (const side of [-1,1]) {
      const guide = x + side * (40 - seal*(37-width/2));
      block(ink,guide,BED+1,0,6,4,36);
      block(yellow,guide,BED+3,0,5,2,35);
      block(yellow,x+side*40,-4,23,4,12,2);
    }
    block(ink,x,-3,24,69,21,5);
    block("#59626d",x,-3,26,66,18,2);
    screen.position.set(x,-3,27.1);
    screen.scale.set(62,15,1);
    if (!calm && pulse > 0) {
      for (const side of [-1,1]) {
        const t = 1-pulse;
        block(green,x+side*(31+9*t),3+8*t,31,2*pulse,9*pulse,1,0,0,-side*.62);
      }
    }
  }

  const dims = [[46,39,35],[54,42,36],[60,45,38],[65,48,40]];
  function dimensions(count) { return dims[count <= 1 ? 0 : count <= 3 ? 1 : count <= 5 ? 2 : 3]; }
  // Rotate the short flaps about the sides first, then fold the long
  // front/back flaps over them. The tape and shipping slip go on last.
  function carton(site, dims, x, close, seal, growth=1) {
    const [w, height, d] = dims, y = BED, h = height*growth, top = y+h;
    const kraft = "#cf8746", edge = "#a56336", light = "#e9ad64";
    block("#94562e",x,y+1,0,w,2,d);
    block("#9c6239",x,y+h/2,-d/2,w,h,1.6);
    for (const side of [-1,1]) {
      block(kraft,x+side*(w/2-.7),y+h/2,0,1.5,h,d);
      const a = -.55+ease(close*1.55)*(HALF_PI+.55);
      const length = d*.42*growth;
      block(light,x+side*(w/2-.75-length/2*Math.sin(a)),top+length/2*Math.cos(a),0,
        1.3,length,d-1,0,0,side*a);
    }
    block(kraft,x,y+h/2,d/2,w,h,1.7);
    block(edge,x,y+1,d/2+1,w,1.7,.5);
    block(light,x,top-1,d/2+1,w,1.6,.5);
    for (const side of [-1,1]) {
      const a = -.91+ease((close-.22)/.78)*(HALF_PI+.91);
      const length = d*.49*growth;
      block("#e3a563",x,top+.9+length/2*Math.cos(a),side*(d/2-length/2*Math.sin(a)),
        w,length,1.2,-side*a);
    }
    // Small printed corner marks and a reinforced seam.
    block("#f7d393",x,top-3*growth,d/2+1.1,8,6*growth,.45);
    for (const side of [-1,1]) {
      block(edge,x+side*(w/2-1.3),y+h/2,d/2+1,1.3,h-1,.45);
      block(light,x+side*(w/2-3),y+h*.27,d/2+1,1,h*.34,.4);
    }
    label.visible = true;
    label.material.map = labels.get(site);
    label.position.set(x,y+h*.47,d/2+1.5);
    label.scale.set(w-9,Math.min(h*.65,(w-8)*.44),1);
    if (seal > 0) {
      const strip = ease(seal*1.6);
      block("#ffe0a0",x,top+1.8,0,9,.6,d+1);
      block("#f6ca83",x-(w-1)*(1-strip)/2,top+1.85,0,(w-1)*strip,.5,2.1);
      const press = ease((seal-.22)/.78);
      sticker.visible = press > 0;
      sticker.position.set(x+4,top+2.3+8*(1-press),0);
      sticker.scale.set(w*.48*press,d*.77*press,1);
      sticker.rotation.set(-HALF_PI,0,.08);
    }
  }
  // Keep the belt mesh and its dimensions for the entire arc. The front
  // wall naturally covers it as it descends through the opening.
  function receive(sale) {
    const it = sale.print;
    const entry = queue.receive(sale);
    floor.add(it.m);
    it.m.scale.set(sale.inlet.size*it.stretch, sale.inlet.size, sale.inlet.size);
    entry.turn = calm ? 0 : it.m.rotation.y;
    entry.tilt = it.m.rotation.z;
  }
  function contents(order) {
    if (order.receipt) return;
    for (const entry of order.items) {
      const it = entry.print, start = entry.inlet;
      const t = clamp((queue.clock-entry.arrival)/(entry.landAt-entry.arrival));
      it.m.visible = t < 1;
      if (!it.m.visible) continue;
      // Travel quickest above the opening. Keep the ascending and falling
      // parts of adjacent arcs on opposite sides of the rim.
      const drop = ease(t), across = entry.manual ? 1-(1-t)**2 : .12*t + .88*ease((t-.18)/.58);
      const height = 4*t*(1-t)*(entry.manual ? 8 : 87-(start.y+BED+9)/2);
      it.m.position.set(start.x+(DOCK.x-start.x)*across,
        start.y+(BED+9-start.y)*t+height, 1-6*drop);
      it.m.rotation.set(-.29, entry.turn*(1-drop), entry.tilt*(1-drop)+(it.flipped?Math.PI:0)*drop);
      if (entry.manual) it.paint.emissiveIntensity = 1-drop;
    }
  }
  const boxSize = dimensions(1).slice();
  let company;
  function step(dt) {
    pulse = Math.max(0,pulse-dt*3.2);
    queue.step(dt);
    const order = queue.current;
    const age = order ? Math.max(0,queue.clock-order.landAt) : 0;
    const count = order ? Math.min(order.capacity, order.items.length) : 1;
    const size = dimensions(count), site = order?.site || queue.nextSite;
    const grow = calm || site !== company ? 1 : Math.min(1, dt*22);
    for (let i=0; i<3; i++) boxSize[i] += (size[i]-boxSize[i])*grow;
    company = site;
    const close = calm ? +(age>0) : ease(age/.11);
    const seal = calm ? close : clamp((age-.11)/.045);
    const out = calm ? 0 : clamp((age-.155)/(SHIP_AT-.155));
    const x = DOCK.x + out*out*(DOCK.width+40+24/unit-DOCK.x);
    parts.count = 0;
    sticker.visible = label.visible = false;
    bench(calm ? 0 : ease(age/.10)*(1-ease((age-.115)/.04)), boxSize[0]);
    const rise = calm ? 1 : ease((queue.clock-queue.cleared)/.055);
    if (rise > .05) carton(site, boxSize, x, close, seal, rise);
    if (out > 0) {
      for (let i=0;i<3;i++) {
        const size = Math.sin(Math.PI*out)*(14+6*i);
        block("#fff0ad",x-boxSize[0]/2-size/2-5,14+9*i,15,size,1.8,1);
      }
    }
    for (const parcel of queue.orders) contents(parcel);
    parts.instanceMatrix.needsUpdate = true;
    parts.instanceColor.needsUpdate = true;
  }
  return {
    root, step, receive,
    resize(scale) { unit = scale; },
    setCapacity: queue.setCapacity,
    hit(x,y) { return x>=-4 && x<=DOCK.width+6 && y>=-18 && y<=79; },
    get pitch() { return queue.pitch; },
    get shop() { return queue.shop; },
    latest: () => queue.latest
  };
}
