// The town block and the valley are live fields. A building's trim or the
// trees on a farm share the same conversion switch as the underlying lot.
import * as T from "../vendor/three.module.min.js";
import { blockSpan } from "./streets.js";
import { diorama } from "./diorama.js";

const lawn = ["#b0c980", "#a8c979", "#9bc47a", "#94b768"],
  PI = Math.PI;
const tankBase = new T.CylinderGeometry(0.5, 0.2, 1, 20);
const tankRoof = new T.CylinderGeometry(0.08, 0.5, 1, 20);
const gable = new T.CylinderGeometry(0.5, 0.5, 1, 3).rotateX(-PI / 2);

function region(g, ctx, stage, kit) {
  const town = stage === 5;
  const d = diorama(g, ctx, stage, { hx: town ? 44 : 58.5, band: town ? 25 : 34 }, kit);
  const { box, round } = d;
  let seed = 77912;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    pick = (a) => a[Math.floor(rand() * a.length)];
  function car(x, z, k = 1, r = 0, y = 0) {
    const c = pick(["#bd462e", "#f6eecc", "#d8a839", "#6189a4", "#f8f3e6"]);
    box(x, y, z, 1.7 * k, 0.47 * k, 0.75 * k, c, r);
    box(x, y + 0.47 * k, z, 1 * k, 0.33 * k, 0.72 * k, "#637680", r);
    box(x, y + 0.8 * k, z, 1.05 * k, 0.1 * k, 0.74 * k, c, r);
  }
  function shed(x, z, k = 1) {
    box(x, 0.24, z, 3.6 * k, 2.1 * k, 2.8 * k, "#f5e8ca");
    box(x, 0.24, z + 1.4 * k, 1.3 * k, 1.56 * k, 0.1 * k, "#56777b");
    box(x, 0.24 + 2.1 * k, z, 3.9 * k, 0.34 * k, 3.11 * k, "#c16241");
    box(x + 0.9 * k, 0.24 + 2.43 * k, z - 0.4 * k, 0.54 * k, 0.75 * k, 0.5 * k, "#6e797e");
  }

  return { ...d, rand, pick, car, shed };
}

// Keep the animated tank separate from the fixed pipes and scenery.
function tower(g, kit, x, z) {
  const tank = new T.Group();
  g.add(tank);
  const { box, round, rod, item, finish } = diorama(tank, new T.Group(), 5, { hx: 44, band: 25 }, kit);
  const white = "#f8f3df",
    blue = "#4c94bd",
    steel = "#586871";
  round(x, 0.1, z, 7.2, 0.3, 7.2, "#cabfa9");
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const u = x + a * 1.88,
        v = z + b * 1.88;
      box(u, 0.35, v, 0.36, 9.3, 0.36, steel);
      rod(u, 0.43, v, u, 5.1, z - b * 1.88, 0.14, steel);
      rod(u, 5.1, v, u, 9.46, z - b * 1.88, 0.14, steel);
      rod(u, 0.43, v, x - a * 1.88, 5.1, v, 0.14, steel);
      rod(u, 5.1, v, x - a * 1.88, 9.46, v, 0.14, steel);
    }
  round(x, 0.35, z, 1.08, 8, 1.08, blue);
  item(tankBase, x, 8, z, 6.4, 2.25, 6.4, white);
  round(x, 10.14, z, 6.55, 3.68, 6.55, white);
  round(x, 10.01, z, 6.89, 0.3, 6.89, steel);
  round(x, 11.92, z, 6.62, 0.98, 6.62, blue);
  round(x, 13.8, z, 6.86, 0.22, 6.86, steel);
  item(tankRoof, x, 14, z, 6.9, 1.47, 6.9, "#c66043");
  // Local frame of the blue band on the moving water tower.
  tank.userData.band = new T.Matrix4().makeScale(6.62, .98, 6.62).setPosition(x, 12.41, z);
  round(x, 15.45, z, 0.65, 0.49, 0.65, white);
  finish();
  return tank;
}

export function town(g, ctx, kit) {
  const { field, pumpAt, near, V3, spray, SPLASH, cycle, here, spare, any, jump } = kit;
  const { box, round, tree, rand, pick, car, shed, plot, finish } = region(g, ctx, 5, kit);
  const units = [];
  const stone = "#cbc6b8",
    road = "#807e7b";
  box(0, -0.9, 0, 171, 0.82, 171, road);
  box(-27.5, -0.08, -27.5, 31.4, 0.12, 31.4, "#a4bf73");
  for (let i = -7; i <= 7; i++) {
    const p = i * 11;
    for (let j = -7; j <= 7; j++) {
      const c = j * 11 + 5.5;
      if (p < -11 && c < -11) continue;
      for (let h = -3; h <= 3; h += 2) {
        box(p, -0.08, c + h, 0.068, 0.025, 1.05, "#fff7d9");
        box(c + h, -0.08, p, 1.05, 0.025, 0.068, "#fff7d9");
      }
      if (rand() < 0.3) car(p + 0.39, c + rand() * 5 - 2, 0.68, PI / 2, -0.08);
      if (rand() < 0.3) car(c + rand() * 6 - 3, p - 0.37, 0.68, 0, -0.08);
    }
  }
  for (let i = -7; i <= 6; i++)
    for (let j = -7; j <= 6; j++) {
      const x = i * 11 + 5.5,
        z = j * 11 + 5.5;
      if ((i === 2 || i === 3) && j >= 0 && j < 3) continue;
      if (Math.max(Math.abs(x), Math.abs(z)) > 44) {
        box(x, -0.3, z, 9.42, 0.36, 9.42, pick(lawn));
        for (let q = 0; q < 5; q++) tree(x + rand() * 7 - 3.5, z + rand() * 7 - 3.5, 0.91 * rand() + 0.48);
        continue;
      }
      if (i < -1 && j < -1) continue; // the completed Block fits the nine residential lots
      box(x, -0.42, z, 9.4, 0.58, 9.4, stone);
      if ((i === -1 && j === 1) || (i === -3 && j === 0) || (i === 2 && j === -3) || (i === -3 && j === 3)) {
        box(x, 0.16, z, 8.81, 0.14, 8.8, "#a6c673");
        box(x, 0.31, z, 0.85, 0.03, 8.8, "#e9d3ab");
        box(x, 0.31, z, 8.8, 0.032, 0.85, "#e9d3ab");
        round(x, 0.35, z, 2.96, 0.46, 2.96, "#eeebd9");
        round(x, 0.82, z, 2.5, 0.06, 2.5, "#58b0d4");
        for (let p of [-1, 1])
          for (let u of [-1, 1]) for (let c of [1.61, 3.32]) tree(x + p * c, z + u * (2.25 + rand()), 0.57 + rand() * 0.48, 0.22);
        continue;
      }
      const downtown = Math.hypot(i + 0.25, j + 0.8) < 1.85;
      for (let a of [-1, 1]) {
        const xx = x + a * 2.21,
          zz = z + rand() - 0.5,
          w = 3.65 + rand() * 0.36,
          d = 5.28 + rand() * 1.81;
        const floors = downtown ? 6 + Math.floor(rand() * 6) : 2 + Math.floor(rand() * 3),
          h = floors * 1.52;
        const wall = pick(
          downtown ? ["#b3c4c8", "#7198a5", "#e4d4b9", "#c9cfcb"] : ["#eee4cc", "#e6c49a", "#cab7a9", "#dbd6bb", "#d6a388", "#adbdc1"]
        );
        const unit = { p: [xx, 0.16, zz], s: [w, h, d], dh: h + 0.6 };
        units.push(unit);
        plot(unit);
        box(xx, 0.16, zz, w, h, d, wall);
        const gl = pick(["#789197", "#688491", "#7a8890", "#89a9b1"]);
        for (let k = 0; k < floors; k++) {
          const y = 0.71 + k * 1.52;
          for (let side of [-1, 1]) {
            box(xx, y, zz + side * d * 0.5, w * 0.74, 0.6, 0.07, gl);
            box(xx + a * w * 0.5, y, zz + side * d * 0.225, 0.085, 0.63, d * 0.33, gl);
          }
        }
        box(xx, h + 0.16, zz, w + 0.23, 0.29, d + 0.19, "#f0e8d6");
        box(xx, h + 0.456, zz, w - 0.51, 0.1, d - 0.51, pick(["#c0bba9", "#adafaa", "#bac0ba"]));
        box(xx + 0.4, h + 0.56, zz - 1.21, 1.1, 0.66, 1.35, "#e0dfd1");
        if (downtown) {
          box(xx - 0.7, h + 0.56, zz + 0.74, 1.02, 1.56, 1.68, "#dedccf");
          if (a === 1) round(xx - 0.7, h + 2.12, zz + 0.74, 0.1, 1.89, 0.1, "#8e8a7f");
        }
        plot(null);
        if (!downtown && rand() < 0.7) tree(xx - a * 0.73, z + 3.91, 0.44 + rand() * 0.24, 0.16, false);
      }
    }
  box(33, -0.36, 16.5, 20.4, 0.49, 31.4, stone);
  box(33, 0.13, 16.5, 19.33, 0.1, 30.25, "#a1c679");
  for (const [w, h, c] of [
    [17.1, 19.75, "#e8daaf"],
    [16.19, 19.08, "#76ccd8"],
    [14.45, 17.12, "#5ab2dc"],
    [11.07, 13, "#4a98ce"],
  ])
    round(33, 0.24 + (17.1 - w) * 0.011, 20, w, 0.046, h, c);
  for (let i = 0; i < 19; i++) {
    let a = rand() * 6.28,
      r = Math.sqrt(rand()) * 6.53;
    box(33 + Math.cos(a) * r, 0.36, 20 + Math.sin(a) * r, 0.45 + rand(), 0.02, 0.14, "#b0e6ef");
  }
  const tank = tower(g, kit, 30, 6.2);
  shed(37, 7.3, 1);
  box(36, 0.47, 11.74, 0.47, 0.5, 6.1, "#477ca3");
  round(36, 0.2, 14.72, 1.42, 1, 1.42, "#839398");
  round(36, 1.18, 14.72, 1.5, 0.22, 1.5, "#f6deac");
  box(33, 0.47, 7, 6, 0.5, 0.51, "#5089a8");
  for (let i = 0; i < 24; i++) {
    const a = (PI * 2 * i) / 24;
    const x = 33 + Math.sin(a) * 8.97,
      z = 20 + Math.cos(a) * 10.9;
    if (z > 11.8 || x < 30) tree(x, z, 0.72 + rand() * 0.42, 0.24);
  }
  finish();
  // The traffic lights respond to the original synchronized honk and light events.
  const lights = kit.wavy(new T.MeshBasicMaterial({ color: "#49c46b" })),
    crossings = [];
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      if ((i < -1 && j < -1) || (i === 3 && (j === 1 || j === 2))) continue;
      crossings.push([i * 11 + 0.72, j * 11 + 0.72]);
    }
  const poles = kit.inst(g, kit.BOX, kit.mat("#666860"), crossings.length);
  const bulbs = kit.inst(g, kit.BOX, lights, crossings.length, false);
  const m = new T.Matrix4();
  crossings.forEach(([x, z], i) => {
    poles.setMatrixAt(i, m.makeScale(0.14, 1.9, 0.14).setPosition(x, 0.9, z));
    bulbs.setMatrixAt(i, m.makeScale(0.58, 0.65, 0.58).setPosition(x, 2.05, z));
  });
  near(units, -27.5, 0, -27.5);
  const water = [pumpAt([24.95, 0.24, 6.2], [28, 10.8, 5.1], 2.45), pumpAt([40.18, 0.24, 9.1], [38, 0.37, 15], 2.45)];
  const f = field(g, units, { water });
  return {
    f, waterTower: tank,
    r: 80,
    el: 0.752,
    az: 0.43,
    swing: .19,
    foot: [88, 21, 88],
    slot: { p: [-27.5, 0.23, -27.5], k: 31.4 / blockSpan },
    fx: {
      tower() {
        jump(tank, 1.8, 0.6, 2);
        spray(V3(30, 15.9, 6.2), 10, "#d8efff", SPLASH);
        return V3(30, 17, 6.2);
      },
      building() {
        const u = spare(units, f);
        return here(u.p[0], u.p[2], u.s[1] + 2);
      },
      lights() {
        cycle(lights, ["#e2401c", "#ffb347", "#49c46b", "#e2401c", "#ffb347"], 1.6);
        return V3(0, 5, 0);
      },
      honk() {
        cycle(lights, ["#e2401c"], 1.3);
        const c = any(crossings);
        return here(c[0], c[1], 4.5);
      },
    },
  };
}

export function county(g, ctx, kit) {
  const { field, pumpAt, near, V3, ripple, spray, SPLASH, here, spare, any, jump } = kit;
  const { box, put, cube, cone, ball, item, round, rod, rand, pick, car, shed, plot, finish, tree: plant } = region(g, ctx, 6, kit);
  const units = [],
    cows = [],
    water = [];
  const pasture = [
      [-35, -37],
      [30, 4],
      [-8, 44],
    ],
    barns = [
      [-36, -8],
      [30, -36],
      [31, 40],
    ];
  const landmarks = [...pasture, ...barns, [17, 1], [2, 37]];
  function tree(x, z, k, y = 0) {
    if (Math.abs(Math.abs(x) - 58.5) < 1.62 || Math.abs(Math.abs(z) - 58.5) < 1.62) return;
    if (y !== 0.13 && landmarks.some(([a, b]) => Math.abs(x - a) < 7.18 && Math.abs(z - b) < 5.47)) return;
    plant(x, z, k, y);
  }
  const fields = ["#a8bd68", "#d5cc70", "#b5ca69", "#c3cc75", "#e4c267", "#96b959", "#99bc68", "#82ae63", "#b0c36d"];
  const rd = "#89867a",
    cream = "#efead3";
  box(0, -1, 0, 216, 1, 216, "#889e63");
  const bend = [
    [-104, -12],
    [-61, -1],
    [-42, -8],
    [-23, 2],
    [-6, -7],
    [10, 15],
    [27, 6],
    [43, 18],
    [63, 12],
    [103, 20],
  ];
  function river(z) {
    let i = 1;
    while (i < bend.length - 1 && bend[i][0] < z) i++;
    const [z0, x0] = bend[i - 1],
      [z1, x1] = bend[i];
    return x0 + (x1 - x0) * (0.5 - 0.5 * Math.cos((PI * (z - z0)) / (z1 - z0)));
  }
  const dr = (z) => (river(z + 0.25) - river(z - 0.25)) * 2;
  const width = (z) => (4.61 + Math.sin(z * 0.17) * 0.55 + Math.cos(z * 0.29) * 0.51) * Math.sqrt(1 + dr(z) ** 2 * 0.67);
  const roadZ = [-22.5, 27],
    roadX = [-49.5, -22.5, 40.5];
  const occupied = (x, z) =>
    (Math.abs(x + 36) < 14.7 && Math.abs(z - 27) < 14.7) ||
    roadZ.some((k) => Math.abs(z - k) < 2.45) ||
    roadX.some((k) => Math.abs(x - k) < 2.35);
  const tile = (x, z) => box(x, 0.001, z, 8.93, 0.074, 8.93, pick(fields));
  for (let i = -11; i <= 11; i++)
    for (let j = -11; j <= 11; j++) {
      const x = i * 9,
        z = j * 9;
      tile(x, z);
      if (Math.abs(x - river(z)) < 7.5 || (Math.abs(x + 36) < 14 && Math.abs(z - 27) < 14) || Math.abs(z - 27) < 2) continue;

      // Leave the channel, bends, fenced meadows and waterworks open.
      if (
        Math.max(Math.abs(i), Math.abs(j)) <= 6 &&
        !landmarks.some(([a, b]) => Math.abs(x - a) < 9.5 && Math.abs(z - b) < 8.6) &&
        [-3, 0, 3].every((dz) => Math.abs(x - river(z + dz)) > width(z + dz) + 3.9)
      ) {
        const unit = { p: [x, 0.09, z], s: [7.02, 0.1, 7.02], dh: 1.75 + rand() * 0.78 };
        units.push(unit);
        plot(unit);
      }
      let typ = rand();
      if (typ < 0.32) {
        const axis = rand() < 0.5;
        for (let s = -3.59; s < 3.8; s += 0.95)
          box(
            x + (axis ? s : 0),
            0.08,
            z + (axis ? 0 : s),
            axis ? 0.46 : 8.43,
            0.03,
            axis ? 8.43 : 0.46,
            rand() < 0.95 ? "#a8b35b" : "#a5b35d"
          );
      }
      if (typ > 0.65 && Math.abs(x) > 1 && Math.sin(x * 0.13 + z * 0.1) + Math.cos(z * 0.18) > 0.3) {
        for (let k = 0; k < 10; k++) {
          let a = x + rand() * 7.2 - 3.6,
            b = z + rand() * 7.2 - 3.6;
          if (!occupied(a, b) && Math.abs(a - river(b)) > width(b) + 1.9) tree(a, b, 0.61 + rand() * 0.75, 0.07);
        }
      }
      plot(null);
    }
  // Curved riverbed. A pale shallow shelf steps down to the deeper channel.
  const strips = [],
    steps = 134;
  for (let i = 0; i <= steps; i++) {
    const z = -96 + (192 * i) / steps,
      x = river(z),
      w = width(z),
      j = (rand() - 0.5) * 0.76,
      l = (rand() - 0.5) * 0.76;
    const L = x - w + j,
      R = x + w + l;
    strips.push([
      [L - 3.1 - rand(), 0.16, z],
      [L - 0.78, 0.24, z],
      [L - 0.21, 0.29, z],
      [L, 0.21, z],
      [L + 0.23, 0.19, z],
      [L + 1.14, 0.19, z],
      [L + 1.65 + rand() * 0.74, 0.19, z],
      [R - 2.1 + rand() * 0.69, 0.19, z],
      [R - 0.94, 0.19, z],
      [R - 0.28, 0.19, z],
      [R, 0.22, z],
      [R + 0.29, 0.29, z],
      [R + 0.86, 0.25, z],
      [R + 3.15 + rand(), 0.16, z],
    ]);
  }
  const colors = [
    "#89b95f",
    "#b7c77a",
    "#e1ce91",
    "#e7e8c1",
    "#72cbcc",
    "#5bb9d4",
    "#4a9bd2",
    "#56b2d6",
    "#79cece",
    "#e2e6c2",
    "#e4cc90",
    "#b2c87e",
    "#87b867",
  ];
  for (let k = 0; k < colors.length; k++) {
    const vs = [];
    for (let i = 1; i < strips.length; i++) {
      const a = strips[i - 1],
        b = strips[i];
      vs.push(...a[k], ...b[k], ...a[k + 1], ...a[k + 1], ...b[k], ...b[k + 1]);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vs, 3));
    geo.computeVertexNormals();
    item(geo, 0, -0.5, 0, 1, 1, 1, colors[k]);
  }
  for (let q = 0; q < 234; q++) {
    const z = rand() * 176 - 88,
      x = river(z) + (rand() - 0.5) * width(z) * 1.4;
    box(x, 0.205, z, 0.4 + rand() * 1.7, 0.026, 0.06 + rand() * 0.16, pick(["#b4ebed", "#8acfe7", "#7ac4e4"]));
  }
  for (let i = 0; i < 213; i++) {
    const z = rand() * 176 - 88,
      s = rand() < 0.5 ? -1 : 1;
    const x = river(z) + (width(z) + 1.5 + rand() * 2.48) * s;
    if (occupied(x, z) || (Math.abs(z - 1) < 6 && s === 1) || (Math.abs(z - 37) < 6 && s === -1)) continue;
    tree(x, z, 0.48 + rand() * 0.78, 0.15);
    if (i % 4 === 0) {
      const a = x - s * 1.6;
      item(ball, a, 0.17, z, 2.1, 0.99, 1.56, "#a0a08c");
    }
  }
  // Three long roads and two bridge crossings.
  for (const x of roadX) {
    box(x, 0.09, 0, 2.55, 0.1, 190, "#cdc192");
    box(x, 0.19, 0, 1.95, 0.04, 190, rd);
    for (let z = -93; z < 94; z += 3.1) box(x, 0.23, z, 0.09, 0.024, 1.54, cream);
  }
  for (const z of roadZ) {
    const xx = river(z);
    for (let d of [-1, 1]) {
      const a = d < 0 ? -96 : xx + 10,
        b = d < 0 ? xx - 10 : 96;
      box((a + b) / 2, 0.12, z, b - a, 0.13, 2.48, "#c5b994");
      box((a + b) / 2, 0.25, z, b - a, 0.044, 1.99, rd);
      for (let x = a + 1.5; x < b - 0.65; x += 3.36) box(x, 0.3, z, 1.66, 0.023, 0.1, cream);
      const ramp = new T.Matrix4()
        .makeRotationZ(-d * 0.57)
        .scale(new T.Vector3(2.78, 0.43, 2.27))
        .setPosition(xx + d * 9.12, 0.78, z);
      put(cube, ramp, rd);
    }
    box(xx, 0.92, z, 16.74, 0.61, 2.91, "#dad1b9");
    box(xx, 1.53, z, 16.86, 0.11, 2.36, rd);
    for (let d of [-1, 1]) {
      box(xx, 1.34, z + d * 1.34, 16.61, 0.41, 0.25, "#cdc3ac");
      box(xx, 2.57, z + d * 1.35, 16.62, 0.21, 0.24, "#a04230");
      for (let n = -8; n <= 8; n += 2) box(xx + n, 1.7, z + d * 1.35, 0.14, 0.89, 0.17, "#ad4b36");
      for (let u of [-5, 5]) box(xx + u, 0.17, z + d * 0.87, 0.93, 1.24, 0.91, "#817c70");
    }
    for (let u = -7; u < 8; u += 3) box(xx + u, 1.64, z, 1.32, 0.036, 0.1, cream);
    car(xx + 3.6, z - 0.48, 1.26, 0, 1.64);
    for (let x of [-42, -17, 26, 52]) if (z < 0 || x > -19) car(x, z + pick([-0.4, 0.4]), 1.04, 0, 0.31);
  }
  // A real, converted town fits between the west roads.
  box(-36, 0.23, 27, 25, 0.15, 25, rd);
  function farm(x, z) {
    box(x, 0.105, z, 10.9, 0.034, 9.66, "#9cbd6d");
    box(x, 0.13, z, 5.31, 3.53, 4.52, "#ba4d37");
    const white = "#fff5d6";
    for (const s of [-1, 1]) {
      box(x + s * 2.58, 0.15, z + 2.29, 0.23, 3.45, 0.13, white);
      const rot = new T.Matrix4()
        .makeRotationZ(-s * 0.553)
        .scale(new T.Vector3(3.53, 0.28, 5.35))
        .setPosition(x + s * 1.46, 4.53, z);
      put(cube, rot, "#564c48");
      box(x + s * 1.18, 0.12, z + 2.32, 0.19, 2.79, 0.16, white);
      rod(x + s * 1.04, 0.22, z + 2.4, x - s * 1.04, 2.71, z + 2.4, 0.15, white);
    }
    box(x, 2.81, z + 2.33, 2.62, 0.22, 0.18, white);
    const roof = gable;
    item(roof, x, 3.22, z, 6.26, 2.29, 4.52, "#c75139");
    round(x + 3.96, 0.11, z - 1.22, 2.41, 5.49, 2.41, "#d3cec2");
    item(cone, x + 3.96, 5.59, z - 1.22, 2.67, 1.1, 2.67, "#747d7a");
    for (const v of [2.2, 5.35]) round(x + 3.96, v, z - 1.22, 2.51, 0.15, 2.51, "#979d99");
    for (let p of [-1, 1]) tree(x - 4.62, z + p * 1.6, 1.17, 0.13);
  }
  for (const p of barns) farm(...p);
  for (let [x, z] of pasture) {
    box(x, 0.12, z, 12.8, 0.08, 9.3, "#9bc665");
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) box(x + s * 6.24, 0.2, z + 4.43 * j, 0.24, 1.38, 0.22, "#9a7444");
      box(x, 0.98, z + s * 4.43, 12.56, 0.27, 0.22, "#f4e8bc");
      box(x + s * 6.24, 0.98, z, 0.21, 0.27, 8.92, "#f4e8bc");
    }
    cows.push(kit.cow(g, x + 2.45, 0.2, z + 1.78, -1));
    if (x !== 30) cows.push(kit.cow(g, x - 2.8, 0.2, z - 1.77));
  }
  for (let [z, s] of [
    [1, 1],
    [37, -1],
  ]) {
    const x = river(z),
      u = x + s * (width(z) + 3.84);
    box(u, 0.15, z, 6.53, 0.19, 6.03, "#bfae94");
    shed(u, z, 1.34);
    const w = x + s * width(z) * 0.36;

    water.push(pumpAt([u, 0.34, z], [w, 0.21, z], 3.34));
  }
  finish();
  const tractor = { p: V3(27, 5.4, 2), pipe: V3(28.2, 3, 2), parts: [] };
  for (const [w, h, d, c, x, y, z] of [
    [3.2, 1.3, 1.7, "#c9442e", 27, 0.9, 2],
    [1.5, 1.4, 1.6, "#8f2f20", 26.3, 2.2, 2],
    [0.22, 1.1, 0.22, "#514635", 28.2, 2, 2],
    ...[-1, 1].flatMap((s) => [
      [1.7, 1.7, 0.45, "#2b2a26", 26.2, 0.2, 2 + s * 0.95],
      [1, 1, 0.4, "#2b2a26", 28.1, 0.2, 2 + s * 0.9],
    ]),
  ])
    tractor.parts.push(kit.box(g, w, h, d, c, x, y, z));
  near(units, -36, 0, 27);
  const f = field(g, units, { water });
  return {
    f,
    r: 107,
    el: 0.795,
    az: 0.39,
    swing: .18,
    foot: [117, 7, 117],
    slot: { p: [-36, 0.47, 27], k: 24.9 / 88 },
    fx: {
      moo() {
        const c = any(cows);
        jump(c.parts, 2.6, 0.55);
        return c.p.clone();
      },
      tractor() {
        jump(tractor.parts, 0.5, 1, 6);
        spray(tractor.pipe, 6, "#8a8676", { up: 0.1, out: 0.03, g: -0.2, life: 1.1, grow: 2, size: 1.5 });
        return tractor.p.clone();
      },
      rustle() {
        const u = spare(units, f),
          p = V3(u.p[0], 0, u.p[2]);
        ripple(p, 0.9);
        return here(p.x, p.z, 4);
      },
      town() {
        return here(-36, 27, 5);
      },
      fish() {
        const z = rand() * 106 - 53,
          x = river(z);
        spray(V3(x, 0.3, z), 8, "#d8efff", SPLASH);
        return V3(x, 4, z);
      },
    },
  };
}
