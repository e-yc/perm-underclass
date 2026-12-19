// Walk-up shoppers collect the original conveyor models. Each has two
// rigid Blender parts plus articulated limbs and expressions in one batch.
import * as THREE from "../vendor/three.module.min.js";
import { CAST_SIZE, makeCast, makeWardrobe } from "./buyer-cast.js";
import { COUNTER, TILL, walkUp } from "./buyer-line.js";
import { makeCashArt } from "./cash-art.js";
import { buyerBundle } from "./stage-cash.js";
import { loadMeshes } from "./scanner.js";
import { bagLayout, makeShoppingBags } from "./shopping-bag.js";
import { HANDOFF, MAX_ORDER, makeBuyerQueue, buyerReaction, cartPayout, cashKind } from "./buyer-queue.js";

const INK = "#171c25", PAPER = "#fff9e9";
const lift = { wow: 2.7, love: 1.5, meh: -2.5, misprint: 1.3, nod: 0 };
const clamp = t => Math.min(1, Math.max(0, t));
const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
const mix = (a, b, t) => a + (b - a) * t;

export function makeBuyers({ box, quad, painted, calm, ce, se, skew, release, flaws, paid, priceCart, portrait }) {
  const root = new THREE.Group();
  // Retain the belt's ground plane but use a shallower, straight-on
  // projection for the figures. Turning no longer tips a whole face.
  const figures = new THREE.Group(), slope = .18;
  figures.matrixAutoUpdate = false;
  figures.matrix.set(1,0,-skew,0, 0,1,se-slope,0, 0,0,1,0, 0,0,0,1);
  root.add(figures);
  const floorPose = figures.matrix.clone().invert();
  const wardrobe = makeWardrobe(figures);
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const customer = makeCast(seed);
  root.scale.y = 1 / ce;
  // Workbench lighting is very soft. Shade the cube faces explicitly
  // so arms, hat brims and the till stay distinct even at phone size.
  const cube = box.clone(), normals = cube.getAttribute("normal"), shades = [];
  for (let i = 0; i < normals.count; i++) {
    const y = normals.getY(i), light = y > 0 ? 1.42 : y < 0 ? .36 : normals.getZ(i) > 0 ? 1 : .57;
    shades.push(light, light, light);
  }
  cube.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  const voxels = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ vertexColors: true }), 48*CAST_SIZE);
  voxels.frustumCulled = false;
  voxels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  voxels.setColorAt(0, new THREE.Color());
  voxels.instanceColor.setUsage(THREE.DynamicDrawUsage);
  figures.add(voxels);
  const pose = new THREE.Matrix4(), matrix = new THREE.Matrix4(), part = new THREE.Object3D();
  const palette = new Map(), bodyScale = new THREE.Vector3();
  function block(color, x, y, z, w, h, d, pitch = 0, tilt = 0) {
    if (!palette.has(color)) palette.set(color, new THREE.Color(color));
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.set(pitch, 0, tilt);
    part.updateMatrix();
    const n = voxels.count++;
    voxels.setMatrixAt(n, matrix.multiplyMatrices(pose, part.matrix));
    voxels.setColorAt(n, palette.get(color));
  }
  function panel(map) {
    const p = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ map, alphaTest: .45 }));
    root.add(p);
    return p;
  }
  // Compensate for the floor's projection so the bills line up
  // with the moving print even when they sit at different depths.
  function place(mesh, x, y, z, w, h, angle = 0) {
    mesh.position.set(x - skew*z, y + se*z, z);
    mesh.scale.set(w, h, 1);
    mesh.rotation.z = angle;
  }

  function sprite(rows, colors) {
    const texture = painted(c => {
      rows.forEach((row, y) => [...row].forEach((v, x) => {
        if (v === " ") return;
        c.fillStyle = colors[v];
        c.fillRect(x, y, 1, 1);
      }));
    }, Math.max(...rows.map(row => row.length)), rows.length);
    texture.magFilter = THREE.NearestFilter;
    return texture;
  }
  const cash = makeCashArt(sprite);
  const flat = panel(cash.bill);
  // Undo the belt's shear so the handoff meets the first orthographic
  // frame in cash.webp. Only one payment is ever on the counter.
  const paymentSpace = new THREE.Group();
  paymentSpace.matrixAutoUpdate = false;
  paymentSpace.matrix.set(1,0,-skew,0, 0,1,se,0, 0,0,1,0, 0,0,0,1);
  root.add(paymentSpace);
  const prop = new THREE.Mesh(undefined, new THREE.MeshLambertMaterial({ vertexColors: true }));
  paymentSpace.add(prop);
  const startAngles = { bill: [59, -12], stack: [29, -26], bag: [10, -14], gold: [30, -25] };
  let props, tender;
  if (!calm) loadMeshes(new URL("../assets/cash.glb.gz", import.meta.url))
    .then(pack => { props = pack; })
    .catch(error => console.warn("Using pixel cash", error));
  function showPayment(x, y, z, scale, angle) {
    const geometry = props?.get(tender);
    if (geometry) {
      prop.visible = true;
      prop.geometry = geometry;
      prop.position.set(x, y, z);
      prop.scale.setScalar(scale);
      const [pitch, yaw] = startAngles[tender];
      prop.rotation.set(pitch*Math.PI/180, yaw*Math.PI/180, angle, "ZXY");
    } else {
      flat.visible = true;
      flat.material.map = cash[tender];
      const { width, height } = flat.material.map.image;
      place(flat, x, y, z, width*scale, height*scale, angle);
    }
  }
  function icon(rows, colors) {
    const badge = panel(sprite(rows, colors));
    badge.visible = false;
    return badge;
  }
  const heart = icon([
    " OO   OO ", "OWWO OWWO", "OWWRRRRRO", "ORRRRRRRO",
    " ORRRRRO ", "  ORRRO  ", "   ORO   ", "    O    ",
  ], { O: "#94273b", W: "#ffddd6", R: "#ff4856" });
  const star = icon([
    "     O     ", "    OYO    ", "    OWO    ", "OOOOYWWOOOO",
    "OYWYYYYYYGO", " OYYYYYYGO ", "  OYYYYGO  ", "  OYYGYGO  ",
    " OYYO OYGO ", " OGO   OGO ", " OO     OO ",
  ], { O: "#8a4119", W: "#fffad8", Y: "#ffde24", G: "#ff8c16" });
  const question = icon([
    " OOOOO ", "OWWWWWO", "OWOOOPO", "OO  OPO", "  OOPPO",
    " OWPPO ", " OPOO  ", " OOO   ", "       ", " OOO   ", " OWO   ", " OOO   ",
  ], { O: "#442265", W: "#f4d9ff", P: "#ba79ff" });

  // Only the receipt is a snapshot. Take over the actual print group,
  // its material and its ink texture, then return the slot to the belt.
  const receipts = Array.from({ length: MAX_ORDER * 2 }, () => document.createElement("canvas"));
  const queue = makeBuyerQueue((sale, slot) => {
    const canvas = receipts[slot];
    if (canvas.width !== sale.c.width || canvas.height !== sale.c.height) {
      canvas.width = sale.c.width;
      canvas.height = sale.c.height;
    }
    const receipt = canvas.getContext("2d");
    receipt.clearRect(0, 0, canvas.width, canvas.height);
    receipt.drawImage(sale.c, 0, 0);
    const print = sale.print;
    figures.add(print.m);
    print.m.visible = false;
    const reaction = buyerReaction(sale.item, sale.match, flaws);
    return { ...sale, art: print.w.subject, c: canvas, portrait: portrait(print),
      reaction, yaw: print.m.rotation.y, tilt: print.m.rotation.z - (print.flipped ? Math.PI : 0) };
  }, sale => {
    release(sale.print);
    sale.print = null;
  }, order => {
    const payout = cartPayout(order);
    const bundle = buyerBundle(order.cashStage, cashKind(order, payout));
    paid(order, cash[bundle[0]].image, payout, bundle);
  }, priceCart);

  // The print meshes are centred and sized to one unit. Measure the
  // whole assembly, including offsets of parts on multi-source prints.
  const bounds = new THREE.Box3(), piece = new THREE.Box3(), span = new THREE.Vector3();
  const grip = new THREE.Vector3(), target = new THREE.Vector3();
  const shelf = new THREE.Vector3(COUNTER.x, COUNTER.y+slope*COUNTER.z, COUNTER.z);
  function fit(sale) {
    const it = sale.print;
    if (sale.geometry === it.m.children[0].geometry) return;
    sale.geometry = it.m.children[0].geometry;
    bounds.makeEmpty();
    for (const m of it.m.children) {
      if (!m.visible) continue;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      m.updateMatrix();
      bounds.union(piece.copy(m.geometry.boundingBox).applyMatrix4(m.matrix));
    }
    bounds.getSize(span);
    span.x *= it.stretch;
    sale.size = 24 / Math.max(span.x, span.y, span.z, .1);
    sale.height = span.y * sale.size;
    sale.spread = Math.max(4, span.x * sale.size * .40);
    sale.lower = span.y * sale.size * .36;
    sale.depth = 14 + span.z * sale.size * .35;
  }

  const bags = makeShoppingBags(figures);
  function packPrint(bag, sale, [x, y, z, width, angle], take) {
    fit(sale);
    const it = sale.print, size = sale.size * width / 24 * bag.scale.y;
    // Show the same fraction of the print above the opening even for
    // thin, wide objects. The back item sits higher than the front pair.
    it.m.position.set(x, y + sale.height * width / 96, z).applyMatrix4(bag.matrix);
    it.m.scale.set(size*it.stretch, size, size);
    it.m.rotation.set(-.16, angle, angle*.56 + (it.flipped ? Math.PI : 0));
    it.m.quaternion.premultiply(bag.quaternion);
    if (sale.manual) it.paint.emissiveIntensity = 1 - take;
    it.m.visible = true;
  }

  function carryBag(sale, layout, take, turn, doubt) {
    const bag = bags[Math.floor(sale.slot / MAX_ORDER)];
    bag.visible = true;
    bag.position.lerpVectors(shelf, target, take);
    bag.position.y += 5*Math.sin(Math.PI*take);
    bag.scale.set(layout.width, 1, layout.depth).multiplyScalar(mix(.82, .96, take));
    bag.rotation.set(0, turn*take-.17*doubt, .08*doubt);
    bag.updateMatrix();
    packPrint(bag, sale, layout.slots[0], take);
    for (let i = 0; i < sale.extras.length; i++) {
      packPrint(bag, sale.extras[i], layout.slots[i + 1], take);
    }
  }

  function positionPrint(sale, take, turn, feel = 0) {
    const it = sale.print;
    fit(sale);
    const layout = bagLayout(1 + sale.extras.length);
    if (layout) {
      sale.spread = 12.8 * layout.width;
      sale.lower = 7;
      sale.depth = 21 + 8 * (layout.depth - 1);
    }
    // Both arms and the print share a chest-relative point. Walking,
    // turning and the vertical motion of each step all move them together.
    const doubt = sale.reaction === "misprint" ? feel : 0;
    const raise = lift[sale.reaction] * feel;
    grip.set(-3-4*doubt-Math.max(0,raise), 25+slope*sale.depth+raise, sale.depth);
    target.copy(grip).applyMatrix4(pose);
    if (layout) return carryBag(sale, layout, take, turn, doubt);
    const size = mix(COUNTER.size, sale.size, take);
    // Let the click highlight fade back to the original vertex colours.
    if (sale.manual) it.paint.emissiveIntensity = 1 - take;
    it.m.visible = true;
    it.m.position.lerpVectors(shelf, target, take);
    it.m.position.y += 7 * Math.sin(Math.PI*take);
    it.m.scale.set(size*it.stretch, size, size);
    it.m.rotation.set(-.31, mix(sale.yaw, .12+turn-.53*doubt, take), mix(sale.tilt, .045+.21*doubt, take) + (it.flipped ? Math.PI : 0));
  }

  // Draw a sleeve along the segment from an elbow to a moving palm.
  function sleeve(color, x, y, z, px, py, pz) {
    const dx = px-x, dy = py-y, dz = pz-z, len = Math.hypot(dx,dy,dz);
    block(color, (x+px)/2, (y+py)/2, (z+pz)/2, 7, len+1, 7,
      Math.atan2(dz, dy), -Math.atan2(dx, Math.hypot(dy,dz)));
  }

  let unit = 1;
  const shadowShape = new THREE.CircleGeometry(1, 20);
  shadowShape.rotateX(-Math.PI/2);
  const shadowPaint = new THREE.MeshBasicMaterial({color: "#0d1015"});
  const shadows = Array.from({length: CAST_SIZE}, () => {
    const shadow = new THREE.Mesh(shadowShape, shadowPaint);
    root.add(shadow);
    return shadow;
  });
  let time = 0;
  // All face details share the same local matrix as the hair and glasses.
  function face(look, mood, blink) {
    const glasses = look.head % 8 === 2;
    for (const side of [-1, 1]) {
      const x = 6.25*side - (glasses ? 0 : .9);
      if (mood === "wow") {
        block(INK, x, .1, 10.45, 5.5, 6.3, 1);
        block("#ffca21", x, .1, 11, 2, 5.5, .5);
        block("#ffca21", x, .1, 11.1, 5, 2.3, .5);
        block(PAPER, x, .4, 11.3, 1.8, 2, .6);
      } else if (mood === "love") {
        for (const d of [-1, 1]) block(INK, x+1.4*d, 0, 10.55, 2, 4.6, 1, 0, d*.73);
        block("#ee7966", side*9, -4.4, 10.5, 3.8, 2, .7);
      } else if (mood === "meh" || blink) {
        block(INK, x, -.4, 10.55, 5.2, 1.6, 1);
      } else {
        const surprise = mood === "misprint";
        block(INK, x, 0, 10.55, surprise ? 4.8 : 3.5, surprise ? 5.8 : 5.1, 1);
        block(PAPER, x-.65, surprise ? 0 : 1.25, 11.17, surprise ? 2.7 : 1.5, surprise ? 3.6 : 1.6, .4);
        if (surprise && !glasses) block(INK, x, side < 0 ? 4.8 : 3.7, 11.3, 5, 1.4, 1, 0, .18);
      }
    }
    const mouth = look.head % 8 === 6 ? -8 : -6.7;
    if (mood === "wow" || mood === "love") {
      block("#491e2b", 0, mouth+.5, 10.7, 8, 3, 1.4);
      block("#491e2b", 0, mouth-1.3, 10.6, 5.7, 2, 1.4);
      block(PAPER, 0, mouth+1.4, 11.6, 6, 1, .8);
      block("#f76968", 0, mouth-1.2, 11.65, 4, 1.6, .8);
    } else if (mood === "misprint") {
      block(INK, -.5, mouth, 10.8, 4.2, 3.6, 1);
      block("#68c8fa", 10, 2, 12.9, 3.2, 4, 1.5);
      block("#b4efff", 10, 4.4, 13, 1.7, 2.2, 1.6);
    } else {
      const dy = mood === "meh" ? -1.3 : mood === "nod" ? 1.2 : 0;
      block(INK, -.3, mouth, 10.6, 4.4, 1.5, .9);
      if (dy) for (const side of [-1, 1]) block(INK, -.3+side*2.6, mouth+dy, 10.55, 1.7, 2, 1);
    }
  }

  function person(slot, {x, z, scale, walk, turn, moving}, take = 0, sale = null) {
    const id = queue.buyer + slot;
    const look = customer(id);
    const { skin, shirt, pants } = look;
    const age = sale ? queue.age : 0;
    const mood = sale && (calm || age >= .32) ? sale.reaction : "";
    const feel = !sale ? 0 : calm ? 1 : ease((age-.29)/.13) * (1-ease((age-.8)/.24));
    const acting = calm ? 0 : feel;
    // Squat, push off, then land before walking. Limbs, prop and face
    // follow the same jump. The shadow stays on the ground.
    const flight = clamp((age-.42)/.33);
    const jump = mood === "wow" && !calm ? flight*(1-flight)*24*look.energy : 0;
    const crouch = mood === "wow" ? Math.max(0,1-Math.abs(age-.405)/.085) + .65*Math.max(0,1-Math.abs(age-.77)/.07) : 0;
    const doubt = sale?.reaction === "misprint" ? feel : 0;
    const slump = mood === "meh" ? acting : 0;
    const stride = Math.cos(walk)*moving;
    const bounce = (1 - Math.abs(Math.cos(walk))) * moving * 1.6;
    const bob = calm ? 0 : Math.sin(time*2.9 + id) * .44;
    const shoe = shadows[slot];
    shoe.visible = true;
    shoe.position.set(x-skew*z, -.9, z);
    shoe.scale.set((21-jump*.5)*scale, 1, 10*scale);
    pose.makeRotationY(turn);
    pose.scale(bodyScale.setScalar(scale));
    pose.setPosition(x, jump*scale - (se-slope)*z, z);
    // The planted foot moves back at walking speed. The other swings
    // forward with a bent knee and clears the floor before heel strike.
    for (const side of [-1, 1]) {
      const phase = walk/(Math.PI*2) + (side < 0 ? .5 : 0);
      const u = 2*(phase-Math.floor(phase));
      const lift = u > 1 ? 4.8*moving*Math.sin((u-1)*Math.PI) : 0;
      const dx = 5.9*side, dz = moving*19*(u <= 1 ? .5-u : ease(u-1)-.5);
      const knee = dz*.5 + lift, half = (15+bounce-lift)*.5;
      block(pants, dx, 5+lift+half*1.5, knee*.5, 9, Math.hypot(half,knee)+1, 9, -Math.atan2(knee,half));
      block(pants, dx, 5+lift+half*.5, (dz+knee)*.5, 9, Math.hypot(half,knee-dz)+1, 9, Math.atan2(knee-dz,half));
      block(look.shoes, dx, 4+lift, dz+1, 11, 5, 13);
      block(PAPER, dx, 1.4+lift, dz+1, 11.15, 2, 13.15);
    }
    pose.elements[13] += (bounce+bob - 2.1*slump - (calm ? 0 : 2.7*crouch)) * scale;
    pose.elements[12] += 2.7*doubt*scale;
    block(pants, 0, 20, 0, 21, 5, 12);
    if (!wardrobe.wear(slot, false, look.coat, pose)) {
      block(shirt, 0, 31, 0, 22, 21, 14);
      block(look.trim, 0, 35.5, 7.2, 3, 9, 1);
    }
    block(skin, 0, 41, 0, 10, 6, 10);
    if (sale) positionPrint(sale, take, turn, feel);
    const reach = Math.sin(take*Math.PI), holding = take === 1;
    for (const side of [-1, 1]) {
      const left = side < 0;
      const close = sale ? ease((take-(left ? .36 : .55))/(left ? .64 : .45)) : 0;
      const extend = left ? reach : 0;
      const swing = -side*stride;
      const ex = side*14 - extend*4, ey = 28 + extend*5, ez = 3 + 5*swing;
      // Tilt the fingers along with the bottom corners as the buyer
      // turns a damaged copy toward the light.
      const corner = side*(sale?.spread || 0), lower = sale?.lower || 0;
      const px = mix(side*15 - extend*13, grip.x + corner + .2*doubt*lower, close);
      const packed = sale && bagLayout(1 + sale.extras.length);
      const restY = left ? 29+extend*6 : 21+2*Math.abs(swing);
      const restZ = left ? 12+extend*5+4*swing : 4+10*swing;
      const py = mix(restY, grip.y - lower + (packed ? .08 : .2)*doubt*corner, close);
      const pz = mix(restZ, grip.z + (packed ? 8.5*packed.depth + .17*doubt*corner : 2 + .42*doubt*corner), close);
      sleeve(look.sleeve, side*13, 38, 1, ex, ey, ez);
      sleeve(look.sleeve, ex, ey, ez, px, py, pz);
      block(look.trim, mix(ex,px,.78), mix(ey,py,.78), mix(ez,pz,.78), 7.25, 4, 7.25);
      block(skin, px, py, pz, 7, 7, 7);
      if (close > .9) block(skin, px-side*3, py+1.5, pz+2, 3, 3.5, 3.5);
      if (left && sale && !holding) {
        const hand = target.set(px, py, pz).applyMatrix4(pose);
        showPayment(hand.x-6*scale, hand.y-slope*hand.z+2*scale, hand.z+5, scale, .16);
      }
    }
    const nod = mood === "nod" ? acting * Math.sin(clamp((age-.32)/.38)*Math.PI) : 0;
    const tilt = mood === "love" ? .085*acting : .18*doubt-.09*slump;
    const glance = slot && !calm ? (1-moving) * Math.sin(time*1.7*look.energy+id*8) * .13 : 0;
    part.position.set(-.7+2*doubt, 55-1.7*slump-nod, 0);
    part.scale.setScalar(1);
    part.rotation.set(.04+.2*nod+.16*slump-.12*doubt, -.19*turn-.20*doubt+glance, tilt*look.tilt, "YXZ");
    part.updateMatrix();
    pose.multiply(part.matrix);
    if (!wardrobe.wear(slot, true, look.head, pose)) {
      block(skin, 0, 0, 0, 27, 24, 20);
      block(INK, 0, 11, 0, 30, 8, 22);
      block(shirt, 0, 15, 0, 29, 4, 20);
    }
    face(look, mood, !calm && (time+id*1.83)%4.2 < .095);
  }

  let traffic = 0;
  function step(dt) {
    time += dt;
    const speed = calm ? 1 : queue.speed(traffic);
    queue.step(dt * speed);
    const sale = queue.current;
    const active = queue.age !== null;
    const age = calm ? HANDOFF.take : (queue.age ?? 0);
    const take = active ? ease(age / HANDOFF.take) : 0;
    const go = clamp((age - HANDOFF.leave) / (HANDOFF.done - HANDOFF.leave));
    const leave = go*go*(2-go);
    const lead = TILL.x + 89*leave;
    voxels.count = 0;
    pose.copy(floorPose);
    block("#825035", 24, 6, 4, 46, 14, 21);
    block("#d29b66", 24, 14, 4, 50, 4, 24);
    block("#4b352c", 24, 11, 15, 46, 2, 1);

    for (const bag of bags) bag.visible = false;
    if (queue.waiting && !calm) positionPrint(queue.waiting, 0, 0);

    prop.visible = flat.visible = false;
    if (active && age < HANDOFF.paid) tender = buyerBundle(sale.cashStage, cashKind(sale))[0];
    const arriving = walkUp(age, unit);
    if (arriving) person(1, arriving);
    else {
      wardrobe.hideFrom(1);
      shadows[1].visible = false;
    }
    // The outgoing customer turns into the foreground, clearing the
    // approach for the next person.
    const turn = TILL.turn + .23*take + .83*ease((age-.76)/.31);
    person(0, { x: lead, z: 222*leave, scale: 1, walk: leave*7*Math.PI, turn, moving: ease(go*4) },
      take, active ? sale : null);

    // Release the bill at full reach, before both hands close on the print.
    const payAt = HANDOFF.take * .5;
    if (active && !calm && age >= payAt && age < HANDOFF.paid) {
      const pay = (age - payAt) / (HANDOFF.paid - payAt);
      const size = 1 - .55*ease((pay-.66)/.34);
      showPayment(mix(46, 24, ease(pay)), mix(37, 13, pay)+Math.sin(Math.PI*pay)*17,
        27, size, .16*(1-pay));
    }
    const pulse = !active ? 0 : calm ? 1 : ease((age-.30)/.14) * (1-ease((age-.81)/.22));
    const reaction = sale?.reaction;
    heart.visible = pulse > 0 && reaction === "love";
    star.visible = pulse > 0 && reaction === "wow";
    question.visible = pulse > 0 && reaction === "misprint";
    if (heart.visible) place(heart, lead-5, 85+3*age, 23, 14*pulse, 12*pulse);
    if (star.visible) {
      place(star, lead-30, 81+5*age, 25, 18*pulse, 18*pulse, -.14);
      // Echo the glints on the printer's first match. Keep ordinary
      // five-star prints to a single star.
      if (!calm && (sale.match || sale.item.showcase || sale.item.quality >= 5)) {
        pose.copy(floorPose);
        for (let i = 0; i < 5; i++) {
          const angle = 1.1+i*.98, radius = 16 + 15*ease((age-.32)/.56);
          const x = lead-7 + radius*Math.cos(angle), y = 43+radius*Math.sin(angle);
          const size = pulse * (.75+.22*Math.sin(19*age+2*i));
          block("#ffb017", x-skew*31, y+se*31, 31, 2*size, 8*size, 2);
          block("#ffe258", x-skew*31, y+se*31, 31.3, 7*size, 2*size, 2);
        }
      }
    }
    if (question.visible) place(question, lead-25, 79+4*age, 26, 11*pulse, 18*pulse, -.12);
    voxels.instanceMatrix.needsUpdate = true;
    voxels.instanceColor.needsUpdate = true;
  }
  function hit(x, y) {
    return x >= -3 && y >= -6 && x <= COUNTER.width && y <= (x < 52 ? 48 : 80);
  }
  return {
    root, step, hit, receive: queue.receive,
    resize(scale) { unit = scale; },
    flow(value) { traffic = clamp(value); },
    setCapacity: queue.setCapacity,
    get capacity() { return queue.capacity; },
    get bagSize() { return queue.bagSize; },
    latest: () => queue.current,
  };
}
