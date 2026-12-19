// Rolled upgrades and flaws travel with a particular copy, independently of
// the permanent finish on the base print. Build one shared mesh per design.
// Dimensions here are hundredths of a unit print, about 3 per belt pixel.
import * as THREE from "../vendor/three.module.min.js";

const designs = new Map();
const sockets = new WeakMap();
const INK = 0x221933, WHITE = 0xfffbe9, SUN = 0xffdc27;
const PI = Math.PI;

function build(id) {
  const xyz = [], normals = [], rgb = [], indices = [];
  function add(shape, color, x, y, z, roll = 0) {
    shape.rotateZ(roll);
    const { position: p, normal: n } = shape.attributes;
    const c = new THREE.Color(color), base = xyz.length / 3;
    for (let i = 0; i < p.count; i++) {
      xyz.push((x + p.getX(i)) / 100, (y + p.getY(i)) / 100, (z + p.getZ(i)) / 100);
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      rgb.push(c.r, c.g, c.b);
    }
    const ix = shape.index;
    for (let i = 0; i < (ix ? ix.count : p.count); i++) indices.push(base + (ix ? ix.getX(i) : i));
  }
  function box(c, x, y, z, w, h, d, roll) {
    add(new THREE.BoxGeometry(w, h, d), c, x, y, z, roll);
  }
  function pebble(c, x, y, z, w, h, d) {
    add(new THREE.IcosahedronGeometry().scale(w, h, d), c, x, y, z);
  }
  function cone(c, x, y, z, top, base, h, roll) {
    add(new THREE.CylinderGeometry(top, base, h, 8), c, x, y, z, roll);
  }
  function coin(c, x, y, z, radius, depth) {
    add(new THREE.CylinderGeometry(radius, radius, depth, 12).rotateX(PI / 2), c, x, y, z);
  }
  function arch(c, x, y, z, radius, thickness, arc = PI, roll) {
    add(new THREE.TorusGeometry(radius, thickness, 5, 12, arc), c, x, y, z, roll);
  }
  function cut(c, points, z, depth) {
    const outline = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ExtrudeGeometry(outline, { bevelEnabled: false, depth });
    add(geo, c, 0, 0, z - depth / 2);
  }

  switch (id) {
    case "signed": { // A split quill, a gold ferrule and a wet ink nib.
      cut(0x571075, [[-12,0],[-10,20],[-2,30],[15,39],[15,23],[11,15],[1,12],[7,11],[-6,3]], 0, 8);
      cut(0xff4c9a, [[-10,8],[-7,21],[2,30],[14,37],[2,18]], 4, 4);
      cut(0xbc4cff, [[-5,6],[9,18],[14,32],[3,20]], 4, 4);
      box(WHITE, 0, 18, 7, 2.6, 36, 3, -.57);
      box(SUN, -10, 3, 6, 10, 8, 9, -.57);
      cone(INK, -14, -4, 6, 4, .5, 10, -.57);
      break;
    }
    case "glitter": {
      function sparkle(x, y, z, r, color) {
        box(0x712ad2, x, y, z, r, r, 7, PI / 4);
        box(color, x, y, z + 3, 6, 2.25 * r, 6);
        box(color, x, y, z + 3, 1.9 * r, 6, 6);
        box(WHITE, x, y, z + 7, 7, 7, 4, PI / 4);
      }
      sparkle(-4, 11, 1, 15, 0xff41ed);
      sparkle(12, 28, 4, 8, 0x36f3ff);
      sparkle(16, 2, 0, 7, SUN);
      box(0xfa79ff, -17, 28, 4, 5, 5, 5, .7);
      break;
    }
    case "gold": { // Stacked bullion, distinct from the gilded crown.
      for (let i = 0; i < 3; i++) {
        cone(0xa04a08, -7, 7 * i - 3, 0, 13, 13, 4);
        cone(SUN, -7, 7 * i, 0, 13.5, 13.5, 5);
      }
      coin(0xbc5b0a, 7, 6, 12, 15, 7);
      coin(0xffda22, 7, 6, 16, 15, 4);
      coin(0xe58100, 7, 6, 19, 11, 3);
      box(0xfff8a5, 7, 6, 21, 10, 10, 4, PI / 4);
      break;
    }
    case "shiny":
      [0xff2289, SUN, 0x18ffa5, 0x6542ff].forEach((c, i) => arch(c, 0, 1, 0, 20 - i * 4, 2.6));
      for (const x of [-15, 15]) pebble(WHITE, x, 2, 2, 9, 6, 8);
      break;
    case "rare": // Wax seal with two ribbon tails and a raised numeral.
      for (const s of [-1, 1]) box(0xcf0e41, s * 7, -5, 0, 10, 24, 5, s * .29);
      coin(0x8a102e, 0, 8, 4, 17, 10);
      coin(SUN, 0, 8, 10, 16, 5);
      coin(0xf81742, 0, 8, 13, 13, 4);
      cut(WHITE, [[-6,12],[0,17],[3,17],[3,3],[7,3],[7,-1],[-6,-1],[-6,3],[-2,3],[-2,10],[-6,9]], 16, 3);
      break;
    case "haunted":
      pebble(0x68f8c7, 0, 4, 0, 19, 14, 12);
      cone(0xe0ffef, 0, 11, 0, 14, 16, 14);
      add(new THREE.SphereGeometry(14, 10, 6), 0xafffe3, 0, 17, 0);
      for (const s of [-1, 1]) {
        box(INK, s * 5.8, 17, 13, 5, 9, 5);
        pebble(WHITE, s * 15, 9, 3, 6, 7, 7);
        cone(0x71ffdc, s * 10, 0, 4, 6, 0, 13, s * .35);
      }
      box(0x235579, 0, 9, 15, 4, 5, 3);
      break;
    case "soggy":
      for (const [x, y, z, r] of [[0, 0, 1, 13], [14, 15, 4, 7], [-12, 19, 1, 5]]) {
        cone(0x1fbaff, x, y + r * .96, z, .1, r, r * 1.92);
        add(new THREE.SphereGeometry(r, 9, 6), 0x1760fb, x, y, z);
        pebble(0x96feff, x - .33 * r, y + .18 * r, z + .88 * r, r * .34, r * .52, r * .28);
      }
      break;
    case "burnt":
      pebble(0x351726, 0, 1, 0, 20, 10, 12);
      for (const s of [-1, 1]) cone(0xf22c11, s * 10, 11, 0, 0, 8, 21, -s * .47);
      cut(0xff6412, [[-12,2],[-7,21],[-10,34],[5,25],[11,12],[10,1]], 4, 13);
      pebble(0xffd51a, 0, 9, 11, 9, 11, 6);
      cone(0xffeb45, 2, 17, 11, 0, 6, 13, -.31);
      box(0xffae00, 14, 29, 1, 5, 5, 5, .4);
      break;
    case "flipped":
      // The whole group inverts on the belt. This curled arrow still
      // identifies an upside-down roll on rotationally symmetric prints.
      arch(0x326bff, 0, 10, 0, 13, 5, PI * 1.35, -.42);
      cut(0x42ecff, [[-21,11],[-2,5],[-16,-5]], 1, 12);
      break;
    case "stolen": // The broken lock still hangs from the sample.
      arch(0xbcdcff, -2, 14, 0, 11, 4, PI, .5);
      box(0x798dab, -12, 6, 0, 7, 15, 7);
      box(0x780e32, 0, 1, 1, 34, 22, 12);
      box(0xff2548, 0, 2, 5, 32, 22, 10);
      coin(INK, 0, 4, 11, 5, 3);
      box(INK, 0, 0, 11, 5, 10, 3);
      break;
    case "chewed":
      for (const s of [-1, 1]) {
        box(0xa90e39, 0, 6 + s * 12, 0, 32, 8, 18, s * .12);
        box(0xff6590, 0, 6 + s * 11, 7, 32, 7, 8, s * .12);
        for (let i = -1; i <= 1; i++) {
          box(WHITE, i * 10, 6 + s * (5 + i * 1.4), 8, 8.5, 7, 7, s * .12);
        }
      }
      box(0x581020, 0, 6, -4, 30, 24, 9);
      for (const s of [-1, 1]) box(0xffb445, 20, 5 + s * 7, 8, 5, 5, 5, .5);
      break;
    case "moldy":
      for (const [x, y, r] of [[-6, 17, 14], [11, 9, 9]]) {
        cone(0xdffe74, x, y * .5, 0, 4, 6, y + 7);
        cone(0x256443, x, y, 0, r, r, 5);
        cone(0x9aff25, x, y + 6, 0, r * .5, r, 9);
        pebble(0xeeff92, x - 3, y + 8, .78 * r, 4, 4, 4);
      }
      pebble(0x47ae30, 0, 0, 3, 19, 6, 10);
      break;
  }
  const geo = new THREE.BufferGeometry();
  geo.name = "mod_" + id;
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(rgb, 3));
  // Share the copy's material (including its fade) but keep projected ink
  // off the ornaments. This UV is outside the print even after a half turn.
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(xyz.length / 3 * 2).fill(-1), 2));
  return geo;
}

// Find the top and right-facing surfaces once per base geometry. Exclude
// permanent finish vertices so a roll never attaches to the tip of a crown.
function mounts(geo) {
  if (sockets.has(geo)) return sockets.get(geo);
  const p = geo.attributes.position, n = geo.userData.coreCount ?? p.count;
  const top = new THREE.Vector3(), side = new THREE.Vector3(), bottom = new THREE.Vector3();
  let high = -Infinity, right = -Infinity, low = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const center = .045 * z - .16 * Math.abs(x);
    const b = x + .77 * z - .8 * Math.abs(y + .22);
    if (center + y > high) { high = center + y; top.set(x, y, z); }
    if (center - y > low) { low = center - y; bottom.set(x, y, z); }
    if (b > right) { right = b; side.set(x, y, z); }
  }
  // A deep case can have its front door well ahead of its roof.
  // Centre the two vertical mounts so they stay above it as it turns.
  for (const at of [top, bottom]) {
    at.x = 0;
    at.z = THREE.MathUtils.clamp(at.z, -.13, .055);
  }
  side.y = THREE.MathUtils.clamp(side.y, -.28, -.08);
  const points = [top, side, bottom];
  sockets.set(geo, points);
  return points;
}

// Position both effects independently of roll order. Fire and fungi rise
// from the top first, while seals, lock and drops prefer the lower right.
const order = ["flipped", "burnt", "moldy", "haunted", "signed", "shiny", "glitter", "gold", "chewed", "stolen", "rare", "soggy"];

export function addPrintMods(slot, mods) {
  const ids = order.filter(id => mods.includes(id));
  if (!ids.length) return;
  const body = slot.m.children[0], anchors = mounts(body.geometry);
  body.updateMatrix();
  slot.ornaments ||= [];
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i], side = ids.length > 1 ? i === 1 : order.indexOf(id) >= 7;
    if (!designs.has(id)) designs.set(id, build(id));
    const geo = designs.get(id);
    const mesh = slot.ornaments[i] ||= new THREE.Mesh(geo, slot.paint);
    mesh.geometry = geo;
    // Inversion turns the bottom into the highest point. Keep both
    // ornaments upright and clear of the moving belt under the print.
    mesh.position.copy(anchors[side ? 1 : slot.flipped ? 2 : 0]).applyMatrix4(body.matrix);
    mesh.position.z += side ? .075 : .035;
    const finish = slot.item.finish;
    if (side) mesh.position.x += .045;
    else if (finish && !slot.flipped) mesh.position.x += finish === "frosted" ? .10 : -.11;
    if (side && slot.flipped) mesh.position.y = 0;
    mesh.rotation.set(0, -.18, (side ? -.11 : .04) + (slot.flipped ? PI : 0));
    slot.m.add(mesh);
  }
}
