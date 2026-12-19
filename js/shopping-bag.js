import * as THREE from "../vendor/three.module.min.js";
import { BASE_ORDER, MAX_ORDER } from "./buyer-queue.js";

// [x, y, z, diameter, yaw] for the lead print, then the remaining goods.
// The handles, palms and contents use the same growing shell dimensions.
// Increasing the count changes the arrangement, never the order of sales.
const layouts = [
  null, null,
  { width: 1, depth: 1, slots: [[-6.9,2.6,0,15.5,-.18], [7.1,1.6,.1,14,.21]] },
  { width: 1, depth: 1, slots: [[0,4,-4,15,0], [-8.3,1,2.1,13,-.28], [8.3,1,2.1,13,.28]] },
];
const offsets = [null, null, [-.5,.5], [0,-1,1], [-.5,.5,-1.5,1.5]];
for (let count = BASE_ORDER + 1; count <= MAX_ORDER; count++) {
  const extra = count - BASE_ORDER, width = 1 + .07 * extra, depth = 1 + .06 * extra;
  const slots = [];
  // The taller back row peeks above the front. Pack from the centre
  // out so the buyer's favourite print stays in view.
  for (const front of [true, false]) {
    const n = front ? Math.floor(count / 2) : Math.ceil(count / 2);
    const step = 28 / n;
    for (const offset of offsets[n]) {
      const x = step * offset;
      const y = (front ? 2.6 : 7.6) - Math.abs(x) * .07;
      const size = Math.min(13, step * width * (front ? 1 : .95));
      slots.push([x, y, front ? 3.1 : -4.2, size, x * .025]);
    }
  }
  layouts.push({ width, depth, slots });
}

export function bagLayout(count) {
  return layouts[count];
}

// One double-sided paper shell per order, open at the top. The rear
// handle stands behind the goods, the front one folds down over the lip.
export function makeShoppingBags(root) {
  const verts = [], colors = [], ink = new THREE.Color();
  function face(color, a, b, c, d) {
    ink.set(color);
    for (const p of d ? [a, b, c, a, c, d] : [a, b, c]) {
      verts.push(...p);
      colors.push(ink.r, ink.g, ink.b);
    }
  }
  const bottom = -16, lip = 3, paper = "#d79651", edge = "#ffd492";
  for (const side of [-1, 1]) {
    const z = side * 8;
    const a = [-12, bottom, z], b = [12, bottom, z];
    const c = [15, lip, z], d = [-15, lip, z];
    face(side > 0 ? paper : "#a56130", a, b, c, d);
    face(side > 0 ? "#edb26a" : "#bc773b", [-9,bottom,z+.04], [9,bottom,z+.04],
      [12,lip,z+.04], [-12,lip,z+.04]);
    // The side gusset tucks in at the mouth and unfolds near the bottom.
    const fold = [11.3*side,lip,0], seam = [12.4*side,-11,0];
    for (const dir of [-1, 1]) {
      const p = [12*side,bottom,8*dir], q = [15*side,lip,8*dir];
      face(dir > 0 ? "#b77136" : "#8b4b27", p, q, fold, seam);
      face("#cd8540", p, seam, [12*side,bottom,0]);
      face(edge, q, fold, [fold[0],lip-1,0], [q[0],lip-1,q[2]]);
    }
    // Serrated cut and a split fold along the bottom.
    for (let x = -15; x < 15; x += 2) {
      face(edge, [x,lip,z], [x+1,lip+.9,z], [x+2,lip,z]);
    }
  }
  face("#804421", [-12,bottom,-8], [12,bottom,-8], [12,bottom,8], [-12,bottom,8]);
  function patch(color, x, y, z, w, h) {
    face(color, [x-w/2,y-h/2,z], [x+w/2,y-h/2,z], [x+w/2,y+h/2,z], [x-w/2,y+h/2,z]);
  }
  patch(edge, 0, lip-.45, 8.12, 30, 1);
  patch("#c68944", 0, bottom+.65, 8.13, 24, 1.3);
  // Doubled paper handles with dark eyelets where the strap is glued.
  for (const s of [-1, 1]) {
    patch("#804421", s*7, 1, 8.17, 2.8, 2.8);
    patch("#9b5527", s*7, 6, -8.2, 1.9, 9);
    patch("#e4a362", s*6, 10, -8.2, 3.8, 2);
    patch("#8d4828", s*7, -.65, 8.3, 1.55, 4.5);
    patch("#8d4828", s*5.9, -3.1, 8.32, 3.6, 1.7);
  }
  patch("#f6bc79", 0, 11, -8.2, 10, 1.9);
  patch("#8d4828", 0, -4.2, 8.35, 9, 1.6);
  // Tiny two-colour shop stamp.
  const green = "#194a40";
  for (const s of [-1, 1]) {
    patch(green, s*2.8, -8.1, 8.2, 1.9, 3);
    patch(green, s*4.1, -10.9, 8.2, 2, 1.8);
    patch("#dc693a", s*6.1, -9.5, 8.2, 2.3, 1.5);
  }
  patch(green, 0, -12, 8.2, 6.5, 1.8);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  return Array.from({ length: 2 }, () => {
    const bag = new THREE.Mesh(geometry, material);
    bag.visible = false;
    root.add(bag);
    return bag;
  });
}
