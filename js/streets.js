import * as THREE from "../vendor/three.module.min.js";
import { diorama } from "./diorama.js";
import { barrelWater, poolWater } from "./yard-water.js";

// Two frontages fit on a block. The same block and pavement spacing continues
// through the pullback to Town, whose blocks measure 9.4 on an 11-unit pitch.
const blockWidth = 52,
  pitch = (blockWidth * 11) / 9.4,
  half = pitch + blockWidth / 2;
export const blockSpan = 2 * half;
const lawn = ["#a7c77b", "#b1cb82", "#9ec078", "#a6c77e"];
const walls = ["#f4e5ca", "#c3d5e6", "#ecd1b0", "#e4c1af", "#e1dfbf", "#d5dacc"];
const roofs = ["#ce6044", "#576472", "#875f51", "#a44d38", "#707a7e"];
const signs = [-1, 1];
const poolX = 16.95,
  poolZ = 5.2,
  garyX = 10.95;

const ladderX = 2.38, floatX = 0.42;

// The neighborhood pond and fountain are distant enough to share simple discs.
const surfaces = new Map();
function waterGeometry(kind) {
  if (surfaces.has(kind)) return surfaces.get(kind);
  const natural = kind === "pond";
  const canvas = document.createElement("canvas");
  canvas.width = natural ? 512 : 128;
  canvas.height = natural ? 320 : 128;
  const q = canvas.getContext("2d");
  q.scale(canvas.width / 100, canvas.height / 100);
  let seed = 1937;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const grad = q.createRadialGradient(51, 42, 0, 50, 50, 52);
  const colors = natural
    ? ["#155c93", "#1d7db8", "#2ca2c6", "#60c6cc", "#9fd6b2"]
    : ["#65d5ee", "#37b8e0", "#1094cf", "#0079b6", "#045b8c"];
  colors.forEach((col, j) => grad.addColorStop(j / 4, col));
  q.fillStyle = grad;
  q.fillRect(0, 0, 100, 100);
  for (let j = 0; j < (natural ? 73 : 49); j++) {
    const a = rand() * 100,
      b = rand() * 100,
      k = rand() * 14 + 2;
    q.fillStyle = rand() < 0.5 ? "#1762982a" : "#b5ffff3d";
    q.beginPath();
    q.moveTo(a - k * 0.5, b);
    q.lineTo(a + k * 0.5, b - 3);
    q.lineTo(a + k, b - 1.3);
    q.lineTo(a, b + 2);
    q.fill();
  }
  if (natural) {
    q.lineWidth = 1.1;
    q.strokeStyle = "#d4ffff9f";
    for (let i = 0; i < 11; i++) {
      q.beginPath();
      q.arc(50, 50, 42 + rand() * 8, i * 0.57, i * 0.57 + rand() * 0.5);
      q.stroke();
    }
  } else {
    for (let j = 1; j < 4; j++) {
      q.lineWidth = 3;
      q.strokeStyle = "#e5ffffbf";
      q.beginPath();
      q.arc(50, 50, j * 11, j, j + 4.9);
      q.stroke();
    }
  }
  for (let j = 0; j < 20; j++) {
    const a = rand() * 96,
      b = rand() * 98;
    q.strokeStyle = "#dfffffb5";
    q.lineWidth = 1.35;
    q.beginPath();
    q.moveTo(a, b);
    q.lineTo(a + 2 + rand() * 7, b - 1.4);
    q.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const geometry = new THREE.CircleGeometry(0.5, 32);
  geometry.rotateX(-Math.PI / 2);
  geometry.userData.texture = tex;
  surfaces.set(kind, geometry);
  return geometry;
}

export function streets(g, ctx, kit) {
  const { stage } = kit;
  const {
    field,
    near,
    pumpAt,
    V3,
    spare,
    here,
    spray,
    SPLASH,
    any,
    person,
    visit,
    asShell,
    part,
    blink,
    inRect,
    rackGrid,
    jump,
    tapRing,
    Y,
  } = kit;
  const block = stage === 4,
    pair = stage === 3;
  // The origin follows the clickable footprint, keeping the mesh, ray tests,
  // upgrades and utility positions in the same local coordinate system.
  const ox = stage === 2 ? 13 : 0,
    oz = block ? 0 : -13;
  const hx = block ? half : pair ? 26 : 13,
    hz = block ? half : 13;
  const band = block ? 48 : pair ? 25 : 27;
  const az = block ? 0.38 : pair ? 0.42 : 0.52;
  const {
    box,
    item,
    model,
    tree: pine,
    pyramid,
    oval,
    cone,
    ball,
    finish,
    plot,
  } = diorama(g, ctx, stage, { cx: 0, cz: 0, hx, hz, band }, kit);
  const units = [],
    cars = [];
  let shell;
  const tree = (x, z, k) => pine(x, z, k * 1.45, 0, true);
  const windows = [];
  const onMap = (x, z) => Math.abs(x) < hx + band + 3 && Math.abs(z) < hz + band + 3;

  function surface(x, y, z, w, d, kind) {
    item(waterGeometry(kind), x, y, z, w, 0.001, d, "#ffffff");
  }
  function pipe(points, radius, color) {
    // Anchor the geometry on the fixture so it follows its plot when clicked.
    const [x, y, z] = points[0];
    const curve = new THREE.CatmullRomCurve3(points.map(([a, b, c]) => V3(a - x, b - y, c - z)));
    const tube = new THREE.TubeGeometry(curve, Math.max(10, points.length * 2), radius, 7, false);
    item(tube, x, y - 0.5, z, 1, 1, 1, color);
  }
  function ring(x, y, z, width, thick, color) {
    const torus = new THREE.TorusGeometry(width, thick, 7, 26).rotateX(Math.PI / 2);
    item(torus, x, y - 0.5, z, 1, 1, 1, color);
  }
  function glint(x, y, z, k) {
    item(ball, x, y, z, k, 0.1 * k, 0.17 * k, "#fcfff9", -az);
    item(ball, x, y - 0.34 * k, z, 0.13 * k, 0.78 * k, 0.14 * k, "#ffffff");
  }
  function bucket(x, z) {
    // Garden hose curling around the drain to the tank.
    const p = [];
    p.push([x - 1.24, 1.37, z + 1.26], [x - 1.1, 0.44, z + 1.24], [x - 0.58, 0.09, z + 1.32]);
    for (let j = 0; j < 42; j++) {
      const a = -2.14 + j * 0.31,
        rad = 0.89 - j * 0.008;
      p.push([x + 0.35 + Math.cos(a) * rad, 0.09 + j * 0.003, z + 2.12 + Math.sin(a) * rad]);
    }
    // Curve over the rim before dipping below the surface.
    p.push(
      [x + 1.14, 0.13, z + 0.88], [x + 1.12, 0.67, z + 0.2], [x + 1.11, 1.31, z],
      [x + 0.93, 1.51, z], [x + 0.59, 1.48, z], [x + 0.49, 1.27, z]
    );
    pipe(p, 0.079, "#188448");
    item(oval, x, 0.02, z, 2.25, 0.06, 2.18, "#84925b");
    item(oval, x, 0.08, z, 1.92, 1.17, 1.92, "#899a9f");
    for (let yy of [0.16, 0.97]) item(oval, x, yy, z, 1.99, 0.085, 1.99, "#617382");
    const collar = new THREE.CylinderGeometry(0.99, 0.96, 1, 26, 1, true);
    item(collar, x, 1.24, z, 1, 0.1, 1, "#dce3db");
    ring(x, 1.34, z, 0.965, 0.055, "#cad0ce");
    item(oval, x, 1.25, z, 1.86, 0.01, 1.86, "#8fd7e3");
    barrelWater(model, box, x, z);
    pipe(
      [
        [x - 1.28, 1.45, z],
        [x - 1.15, 1.98, z],
        [x - 0.25, 1.98, z],
        [x - 0.22, 1.78, z],
      ],
      0.1,
      "#717d81"
    );
    pipe(
      [
        [x - 0.22, 1.78, z],
        [x - 0.19, 1.57, z],
        [x - 0.1, 1.3, z],
      ],
      0.074,
      "#84e6fc"
    );
    box(x - 0.8, 2.06, z, 0.11, 0.15, 0.11, "#775e42");
    box(x - 0.8, 2.2, z, 0.39, 0.09, 0.19, "#d14624");
  }
  function swimming(x, z) {
    box(x, 0.01, z, 8.76, 0.11, 6.54, "#91a361");
    poolWater(model, box, x, z);
    for (let s of [-1, 1]) {
      box(x, 0.12, z + s * 2.935, 8.5, 0.15, 0.43, "#9ab5bc");
      box(x + s * 4.03, 0.12, z, 0.425, 0.15, 5.45, "#9ab5bc");
      for (let i = 0; i < 13; i++) box(x + ((i - 6) * 8.5) / 13, 0.27, z + s * 2.935, 8.5 / 13 - 0.031, 0.15, 0.43, "#f4eddc");
      for (let i = 0; i < 8; i++) box(x + s * 4.03, 0.27, z + (i - 3.5) * 0.677, 0.425, 0.15, 0.65, "#f4eddc");
    }
    for (let s of [-1, 1]) {
      let a = x + ladderX + 0.47 * s;
      pipe(
        [
          [a, 0.36, z - 2.96],
          [a, 1.04, z - 2.9],
          [a, 1.06, z - 2.54],
          [a, 0.82, z - 2.22],
          [a, 0.16, z - 2.22],
        ],
        0.07,
        "#e5e5dc"
      );
      item(oval, a, 0.41, z - 2.94, 0.24, 0.1, 0.24, "#536c79");
    }
    box(x + ladderX, 0.21, z - 2.22, 1.01, 0.06, 0.12, "#d8eced");
    box(x + ladderX, 0.46, z - 2.22, 1.01, 0.069, 0.12, "#adbcc7");
    ring(x + floatX, 0.444, z, 0.65, 0.16, "#f96132");
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.3;
      box(x + floatX + 0.65 * Math.sin(a), 0.36, z + 0.65 * Math.cos(a), 0.24, 0.23, 0.31, "#fff4d9", a);
    }
  }
  function pondDetail(x, z) {
    item(oval, x, 0.01, z, 36, 0.1, 20, "#c8ad7a");
    item(oval, x, 0.11, z, 34.6, 0.055, 18.75, "#eee1ac");
    surface(x, 0.42, z, 33.2, 17.5, "pond");
    for (const a of [0, 0.32, 1.8, 2.08, 2.53, 2.92, 3.97, 4.23, 5.5]) {
      const ax = x + 16.95 * Math.cos(a),
        az = z + 9 * Math.sin(a);
      for (let j = 0; j < 3; j++) {
        const v = ax + Math.cos(a + j * 2) * 0.68,
          u = az + Math.sin(a + j * 2) * 0.55;
        item(ball, v, 0.13, u, 1.9 - j * 0.31, 1.13 - j * 0.17, 1.48 - j * 0.2, ["#9b9781", "#d3c5a0", "#aca38e"][j], j);
        item(cone, v + 0.52, 0.15, u + 0.3, 0.49, 2.2 - j * 0.37, 0.56, "#528246");
      }
    }
    for (let i = 0; i < 8; i++) box(x + 7, 0.73, z + 8.45 - i * 0.96, 4.2, 0.29, 0.84, "#ba834c");
    for (let dx of [-1.91, 1.91]) for (let dz of [1.9, 7.7]) item(oval, x + 7 + dx, 0.16, z + dz, 0.55, 1.36, 0.55, "#674b31");
    ring(x + 3.22, 0.5, z + 3.3, 0.88, 0.29, "#ff803b");
    for (let [a, b, k] of [
      [-7, -2.4, 2.8],
      [2.2, -4, 2.1],
      [10, -1.03, 1.5],
      [-2.7, 4, 1.26],
    ])
      glint(x + a, 0.49, z + b, k);
  }

  function park(x, z) {
    box(x, -0.65, z, 52, 0.65, 52, "#9cc476");
    box(x, 0.01, z, 52, 0.07, 2.1, "#dccba4");
    box(x, 0.01, z, 2.1, 0.08, 52, "#dccba4");
    for (const q of [-20, -13, -7, 7, 14, 20]) for (const v of [-16, 15]) tree(x + q, z + v + q * 0.22, 1.24 + 0.16 * Math.sin(q));
    item(oval, x, 0.06, z, 10, 1, 10, "#e1d9c7");
    surface(x, 1.22, z, 8.4, 8.4, "fountain");
    item(oval, x, 1.09, z, 1.45, 2.3, 1.45, "#d4cbac");
    item(oval, x, 3.32, z, 3.86, 0.4, 3.86, "#ebdfc8");
    item(oval, x, 3.72, z, 3.55, 0.16, 3.55, "#53bbeb");
    for (const dx of signs)
      for (const dz of signs)
        pipe(
          [
            [x, 3.89, z],
            [x + dx * 0.9, 4.46, z + dz * 0.9],
            [x + dx * 2, 1.13, z + dz * 2],
          ],
          0.19,
          "#99dcf6"
        );
    glint(x, 4.8, z, 1.3);
  }

  // Mom's façade is a shell around the previous room. Its windows have separate
  // materials for the light reactions, while the whole house hops as one.
  function house(x, z, dir, style, focus) {
    const mom = focus === 1,
      gary = focus === 2;
    const w = focus ? 8.6 : 8 + (style % 4),
      h = focus ? 5.7 : 4.7 + (style % 3),
      d = focus ? 7.4 : 7;
    const tint = mom ? walls[0] : gary ? walls[1] : walls[style % walls.length];
    const roof = mom ? roofs[0] : gary ? roofs[1] : roofs[(style * 3 + 1) % roofs.length];
    const face = z + dir * (d / 2 + 0.045);
    const parts = [];
    const build = mom ? (a, b, c, W, H, D, col) => parts.push(part(g, kit.mat(col), W, H, D, a, b, c, x, z)) : box;
    let u;
    if (block && !focus) {
      // Connect at a shared fence or street crossing. The roof is much
      // smaller than the lot and cannot describe the distance to a neighbor.
      const eastLot = x > pitch * Math.round(x / pitch);
      // Keep outer poles inside the block when Town's roads appear.
      const corner = [Math.min(eastLot ? pitch / 2 - 13 : 13, half - x - 1), Math.min(dir > 0 ? pitch / 2 - 10.5 : 10.5, half - z - 1)];
      u = { p: [x, 0, z], s: [w, h, d], dh: h + 2.5, corner };
      units.push(u);
      plot(u);
    }
    build(x, 0, z, w, h, d, tint);
    build(x, 0.02, z, w + 0.12, 0.29, d + 0.12, "#c3b8ab");
    build(x, 0.02, face, 1.54, 2.66, 0.15, "#784f36");
    build(x, 0.03, z + dir * 4.1, 2.7, 0.29, 1, "#b6aa93");
    for (const side of signs) {
      const xx = x + side * w * 0.299;
      build(xx, h * 0.48, face, 1.56, 1.5, 0.14, "#faf5e3");
      if (mom) {
        const win = part(
          g,
          new THREE.MeshBasicMaterial({ color: side === 1 ? "#ffad37" : "#92bcd5" }),
          1.35,
          1.24,
          0.15,
          xx,
          h * 0.48 + 0.13,
          face + 0.06,
          x,
          z
        );
        windows.push(win);
        parts.push(win);
      } else build(xx, h * 0.48 + 0.13, face + dir * 0.06, 1.35, 1.24, 0.15, "#92bcd5");
      if (focus) build(x + side * w * 0.504, h * 0.48, z, 0.15, 1.52, 1.84, "#9bbcd2");
    }
    if (u) plot(u, "roof");
    build(x, h - 0.04, z, w + 0.78, 0.27, d + 0.8, roof);
    if (mom) parts.push(kit.mesh(g, pyramid, kit.mat(roof), w + 1.32, 3.1, d + 1.28, x, h + 0.2, z));
    else item(pyramid, x, h + 0.2, z, w + 1.32, 3.1, d + 1.28, roof);
    if (focus) {
      build(x - 2.39, h + 0.24, z - 1.76, 0.9, 2.18, 0.98, "#b77958");
      build(x - 2.39, h + 2.42, z - 1.76, 1.09, 0.28, 1.16, "#e0c3a3");
    }
    if (mom) shell = asShell(parts);
    if (u) plot(null);
  }

  function frontage(x, z, dir, style, focus) {
    // The actual completed lots occupy these slots. Do not draw a second house
    // on top of the nested field or replace any of its purchased hardware.
    if (focus && (block || (focus === 1 && pair))) return;
    if (Math.abs(x) > hx + band + 13 || Math.abs(z) > hz + band + 13) return;
    box(x, -0.65, z, 26, 0.65, 26, focus ? lawn[focus - 1] : lawn[style % 4]);
    const homeX = focus === 2 ? x - 13 + garyX : x;
    const homeZ = z - dir * (focus === 2 ? 3.5 : 2.5);
    house(homeX, homeZ, dir, style, focus);
    const len = 13 - ((homeZ - z) * dir + 3.72);
    box(homeX, 0.008, z + dir * (13 - len / 2), focus ? 2.65 : 2.15, 0.07, len, "#d5cbb2");
    if (focus === 1) bucket(x + 5.49, z - 3.65);
    if (focus === 2) swimming(x - 13 + poolX, z + poolZ);
    tree(x - 10.4, z - dir * 10.45, 0.94 + (style % 2) * 0.14);
    tree(x + 10.2, z - dir * 9.95, 1.03);
    if (focus !== 2) {
      tree(x + 10.2, z + dir * 10.32, 0.75);
      tree(x - 10.46, z + dir * 7, 0.91);
    }
    if (!focus && style % 3 === 1) tree(x - 7, z - dir * 10.32, 0.72);
    box(homeX - 2.1, 0.03, z + dir * 11.75, 0.16, 1.14, 0.17, "#b89772");
    box(homeX - 2.1, 1.17, z + dir * 11.75, 0.49, 0.45, 0.72, "#545962");
  }

  // The nearest buildings of the town give a faint outline of the next expansion.
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      const x = i * pitch + ox,
        z = j * pitch + oz;
      if (Math.abs(x) > hx + band + 26 || Math.abs(z) > hz + band + 26) continue;
      if (Math.abs(i) === 2 || Math.abs(j) === 2) {
        box(x, -0.62, z, 52, 0.61, 52, "#cec6b4");
        for (const u of signs)
          for (const v of signs) {
            const h = ((i * 7 + j + u * 2 + v * 3 + 80) % 5) * 3 + 6;
            box(x + u * 12, 0, z + v * 12, 18, h, 18, "#c2b8a8");
            box(x + u * 12, h, z + v * 12, 14, 0.41, 14, "#b6aea3");
          }
        continue;
      }
      if (i === 1 && j === -1) {
        park(x, z);
        continue;
      }
      const pond = i === -1 && j === 1;
      if (pond) {
        box(x, -0.6, z + 13, 52, 0.6, 26, "#a1c679");
        pondDetail(x, z + 13);
        for (const a of [-20, 20]) for (const b of [7, 14, 19]) tree(x + a, z + b, 1.07);
      }
      for (const a of signs)
        for (const b of signs) {
          if (pond && b === 1) continue;
          const focus = i === 0 && j === 0 && b === 1 ? (a < 0 ? 1 : 2) : 0;
          const style = (i + 3) * 13 + (j + 4) * 19 + a * 7 + b * 6 + ((i + j) % 3);
          frontage(x + 13 * a, z + 13 * b, b, style, focus);
        }
      // Split the fencing along lot boundaries so nested stages share one fence.
      const central = !i && !j;
      if (!central || block) box(x, 0.02, z, 51.9, 1.04, 0.24, "#e2d9c8");
      else box(x, 0.02, z - 0.13, 51.9, 1.04, 0.24, "#e2d9c8");
      if (!central || block) box(x, 0, z - (pond || central ? 13 : 0), 0.21, 1.25, pond || central ? 26 : 52, "#ede4ce");
      else box(x + (pair ? 0 : 0.12), 0, z, 0.21, 1.25, 52, "#ede4ce");
    }

  // Model intersections separately so only the roads inside the neighborhood
  // survive the pullback into Town.
  const road = pitch - blockWidth;
  for (let i = -2; i <= 1; i++) {
    const p = (i + 0.5) * pitch;
    for (let j = -2; j <= 2; j++) {
      const c = j * pitch;
      box(c + ox, -0.8, p + oz, blockWidth, 0.6, road, "#878684");
      box(p + ox, -0.8, c + oz, road, 0.6, blockWidth, "#878684");
      if (j < 2) box(p + ox, -0.8, c + pitch / 2 + oz, road, 0.6, road, "#878684");
    }
    for (const s of signs) {
      const curb = p + s * ((pitch - 52) / 2 - 0.7);
      for (let j = -2; j <= 2; j++) {
        const c = j * pitch;
        box(c + ox, -0.24, curb + oz, 52, 0.24, 1.4, "#d2cdbd");
        box(curb + ox, -0.24, c + oz, 1.4, 0.24, 52, "#d2cdbd");
        if (s > 0)
          for (const q of [-19, -12, -5, 2, 9, 16, 23]) {
            if (onMap(c + q + ox, p + oz)) box(c + q + ox, -0.197, p + oz, 3.1, 0.03, 0.13, "#efe9d8");
            if (onMap(p + ox, c + q + oz)) box(p + ox, -0.197, c + q + oz, 0.13, 0.03, 3.1, "#efe9d8");
          }
      }
    }
  }

  // Cars in the distance are part of the fading scenery. The six nearer
  // ones become individually animated only when their alarms can be set off.
  for (const [px, pz, color, rotation = 0] of [
    [-5, 28.9, 0xc35a3c],
    [-28.85, -12, 0xf7f4e6, Math.PI / 2],
    [53, -32, 0xc88541],
    [-55, -29, 0x476fa6],
    [32, 66, 0xe0bd50, Math.PI / 2],
    [66, 32, 0xc45743],
  ]) {
    const x = px + ox,
      z = pz + oz;
    if (!onMap(x, z)) continue;
    const parts = [];
    for (const [y, w, h, d, c] of [
      [0.12, 3.65, 0.75, 1.68, color],
      [0.87, 2.1, 0.69, 1.52, "#58626a"],
      [1.56, 2.12, 0.14, 1.56, color],
    ]) {
      if (!block) {
        box(x, y, z, w, h, d, c, rotation);
        continue;
      }
      const m = kit.mesh(g, kit.BOX, kit.wavy(new THREE.MeshLambertMaterial({ color: c })), w, h, d, x, y, z);
      m.rotation.y = rotation;
      parts.push(m);
    }
    if (block) cars.push({ x, z, parts });
  }
  finish();

  if (!block) {
    const x = pair ? garyX : 0,
      z = pair ? -3.5 : -2.5;
    const door = V3(x, 0, z + 3.745);
    // Reserve the front walk, tree trunks, hose, cooling loop and pump. A
    // purchase cannot put a rack inside the pool or hide a reacting visitor.
    const trees = pair
      ? [
          [2.6, -10.45],
          [23.2, -9.95],
        ]
      : [
          [-10.4, -10.45],
          [10.2, -9.95],
          [10.2, 10.32],
          [-10.46, 7],
        ];
    const blocked = (a, b) =>
      inRect(a, b, x, z, 10.6, 9.7) ||
      inRect(a, b, x, 6.5, 4.42, 13) ||
      trees.some(([tx, tz]) => Math.hypot(tx - a, tz - b) < 1.66) ||
      (pair ? inRect(a, b, poolX, poolZ, 10.5, 8.4) || inRect(a, b, 13.4, 1.27, 2.5, 2.8) : inRect(a, b, 5.6, -1.75, 4, 6.9));
    const sites = near(
      rackGrid(pair ? 1.6 : -11.6, pair ? 24.6 : 11.6, -11.6, 11.6, 1.66, [0.85, 1.9, 0.85], blocked),
      pair ? 0 : x,
      0,
      z
    );
    const water = pair ? [pumpAt([13.4, 0, 1.27], [14.36, 0.37, 3.57], 1.45)] : [pumpAt([5.45, 0, 0.51], [5.45, 1.38, -3.65], 0.95)];
    const f = field(g, sites, { water });
    if (!pair) {
      const mom = person(g, "#c9644a", "#a79a8c");
      return {
        f,
        r: 25.8,
        T: V3(3.45, 1.6, 0),
        el: 0.71,
        az,
        swing: .24,
        shell,
        foot: [26, 9, 26],
        slot: { p: [1.4, 3.05, -1.3], k: 0.2 },
        fx: {
          mom() {
            blink(windows, "#ffe08a", 1, 2.4);
            return visit(mom, door);
          },
          lights() {
            blink(windows, "#3a3934", 6, 1);
            return V3(0, 9.15, z);
          },
        },
      };
    }
    const gary = person(g, "#4f7a55", "#5b4636");
    return {
      f,
      r: 37,
      T: V3(0, 1.6, 0),
      el: 0.68,
      az,
      swing: .22,
      foot: [52, 9, 26],
      slot: { p: [-13, 0, 0], k: 1 },
      fx: {
        gary() {
          return visit(gary, door);
        },
        steam() {
          spray(V3(poolX, 0.5, poolZ), 9, "#ffffff", { up: 0.1, out: 0.06, g: -0.22, life: 1.3, grow: 2.2, size: 1.6 });
          return visit(gary, door);
        },
        splash() {
          spray(V3(poolX, 0.5, poolZ), 12, "#d8efff", SPLASH);
          return V3(poolX, 2.6, poolZ);
        },
      },
    };
  }
  near(units, 0, 0, 13);
  const pondX = -pitch,
    pondZ = pitch + 13;
  const water = [-8, -1].map((x) => pumpAt([pondX + x, 0, pondZ + 10.25], [pondX + x, 0.42, pondZ + 5.15], 4.2));
  const f = field(g, units, { water });
  function alarm(c) {
    blink([c.parts[0], c.parts[2]], "#ff7a1a", 7, 1.5);
    jump(c.parts, 0.8, 1.5, 9);
    tapRing(V3(c.x, 0.1, c.z), Y, 0.07, 0xff7a1a);
  }
  return {
    f,
    r: 153,
    el: 0.79,
    az,
    swing: .20,
    foot: [2 * half, 10, 2 * half],
    slot: { p: [0, 0, 13], k: 1 },
    fx: {
      alarm() {
        const c = any(cars);
        alarm(c);
        return V3(c.x, 4, c.z);
      },
      alarms() {
        cars.forEach(alarm);
        return V3(cars[1].x, 4, cars[1].z);
      },
      house() {
        const u = spare(units, f);
        return here(u.p[0], u.p[2], u.s[1] + 5);
      },
      sprinklers() {
        let p;
        for (let i = 0; i < 6; i++) {
          const u = spare(units, f);
          p = V3(u.p[0] + 7, 0.1, u.p[2] + 6);
          spray(p, 5, "#d8efff", { up: 0.3, out: 0.12, g: 1.5, life: 0.8 });
        }
        return p.setY(7);
      },
    },
  };
}
