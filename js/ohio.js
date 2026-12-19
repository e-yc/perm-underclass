import * as THREE from "../vendor/three.module.min.js";
import regions from "./ohio-geo.js";

const geo = regions[7];
const W = 1400, H = 1000, DX = 0.08, DZ = DX / 0.82, WATER = -1.8;
// Undo the perspective of the original map plates. X and Z then line up
// with the fields, so the game can lay its mains down the aisles as usual.
const AZ = 0.12, C = Math.cos(AZ), S = Math.sin(AZ);
function point(u, v, h) {
  const x = (u - W / 2) * DX, z = (v - H / 2) * DZ;
  return [C * x + S * z, h, C * z - S * x];
}
function seeded(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Only the surroundings fade on the way out to the US. The raised Ohio
// coastline and every plot inside it stay with the previous stage.
function surroundings() {
  const random = seeded(13264);
  const sheet = document.createElement("canvas");
  sheet.width = W;
  sheet.height = H;
  const c = sheet.getContext("2d");
  const fill = (path, color) => { c.fillStyle = color; c.fill(path, "evenodd"); };
  const line = (path, color, width) => { c.strokeStyle = color; c.lineWidth = width; c.stroke(path); };
  const land = new Path2D(geo.land);
  const colors = {
    Michigan: "#adc2a7", Indiana: "#d8c89f", Kentucky: "#a6bfa8", "West Virginia": "#d7c3aa",
    Pennsylvania: "#acbda8", Virginia: "#abbfc1", Maryland: "#bec9ad", Ontario: "#d6caaa",
  };
  const states = Object.entries(geo.states).map(([name, path]) => [name, new Path2D(path)]);
  c.lineJoin = c.lineCap = "round";
  c.fillStyle = "#65a8da";
  c.fillRect(0, 0, W, H);
  fill(land, "#cbd1c1");
  c.save();
  c.clip(land, "evenodd");
  for (const [name, path] of states) fill(path, colors[name] || "#cbd1c1");
  for (const [, path] of states) line(path, "#f4f3de", 10);
  for (const [, path] of states) line(path, "#6d7e76", 5.2);
  c.restore();
  line(land, "#bde4f5", 11);
  line(land, "#f6f3d9", 6);
  line(land, "#628d93", 2);

  // Lake Erie and Pelee Island are two rings of the same coast.
  const rings = geo.land.split("M");
  const erie = new Path2D("M" + rings[3] + "M" + rings[18]);
  c.save();
  c.clip(erie, "evenodd");
  const deep = c.createLinearGradient(850, 78, 913, 226);
  for (const [t, color] of [[0, "#398ace"], [0.35, "#146daf"], [0.68, "#168ac0"], [0.86, "#2aaccc"], [1, "#66cecf"]]) deep.addColorStop(t, color);
  fill(erie, deep);
  for (const [w, color] of [[80, "#26b7cb3a"], [53, "#55d7d539"], [34, "#7ee2da69"], [16, "#c7f2e5c0"], [6, "#feffef"]]) line(erie, color, w);
  for (let i = 0; i < 285; i++) {
    const x = 620 + random() * 740, y = 17 + random() * 230, size = 5 + random() * 33;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + size * 0.45, y + 1);
    c.lineTo(x + size, y - 2.5);
    c.strokeStyle = ["#124e9736", "#aeeafa51", "#dafdfa97"][i % 3];
    c.lineWidth = 1.5 + random() * 2;
    c.stroke();
  }
  c.strokeStyle = "#deffffaf";
  c.lineWidth = 2.5;
  for (const r of [25, 34, 42]) {
    c.beginPath();
    c.ellipse(911, 179, r, r * 0.68, 0, 0.35, Math.PI * 1.75);
    c.stroke();
  }
  c.restore();
  c.globalCompositeOperation = "destination-in";
  for (const [w, h, margin] of [[W, 0, 0.20], [0, H, 0.14]]) {
    const fade = c.createLinearGradient(0, 0, w, h);
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, color = "rgba(0,0,0," + t * t * (3 - 2 * t) + ")";
      fade.addColorStop(t * margin, color);
      fade.addColorStop(1 - t * margin, color);
    }
    c.fillStyle = fade;
    c.fillRect(0, 0, W, H);
  }
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false });
}

// Each ring is a closed list of projected points. Batch the clipped plots
// and the three cutaway strata into one solid mesh with per-face colours.
function landscape() {
  const random = seeded(13264), color = new THREE.Color();
  const positions = [], normals = [], colors = [], plots = [];
  function layer(path, from, to, top, side) {
    const shape = new THREE.Shape(path.slice(1, -1).split(" ").map((pair) => {
      const [x, , z] = point(...pair.split(",").map(Number), 0);
      return new THREE.Vector2(x, -z);
    }));
    const solid = new THREE.ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false });
    solid.rotateX(-Math.PI / 2).translate(0, from, 0);
    const { position, normal } = solid.attributes;
    positions.push(...position.array);
    normals.push(...normal.array);
    for (let i = 0; i < position.count; i++) {
      color.set(normal.getY(i) > 0.5 ? top : side);
      colors.push(color.r, color.g, color.b);
    }
  }
  layer(geo.a, WATER, -1.25, "#816648", "#816648");
  layer(geo.a, -1.25, -0.63, "#b78f61", "#c8a778");
  layer(geo.a, -0.63, 0, "#7d9956", "#769452");
  for (const [path, u, v, d] of geo.tiles) {
    const west = u < 670, ridge = u > 820 && v > 450;
    const palette = ridge ? ["#bcba75", "#d7c183", "#bdba6f", "#beb474"]
      : west ? ["#ced678", "#b2c96f", "#cad881", "#a9c46c", "#dcd27a", "#c4d576"]
        : ["#8eb768", "#9bc679", "#9cbd66", "#97c175", "#b6ce73", "#84ae65"];
    const h = 0.16 + random() * 0.28 + (ridge ? 0.4 : 0);
    layer(path, 0, h, palette[Math.floor(random() * palette.length)], "#79934e");
    // d measures the clearance of the centre from a clipped field edge.
    // Thin slivers along the border and county remain farmland.
    if (d < 12) continue;
    const w = 1.59 * DX * d;
    plots.push({ p: point(u, v, h), s: [w, Math.min(2.7, w * 0.65), w], ridge, west });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return { geometry, plots };
}

const pine = new THREE.ConeGeometry(0.5, 1, 5);
const crop = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const ridge = new THREE.ConeGeometry(0.5, 1, 4);
function planting(g, f, { inst, wavy, CYL }) {
  const random = seeded(1375), batches = new Map(), color = new THREE.Color();
  function place(i, geometry, tint, x, y, z, w, h, d) {
    if (!batches.has(geometry)) batches.set(geometry, []);
    const m = new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y + h / 2, z);
    batches.get(geometry).push({ i, m, tint });
  }
  // Last plots first. Each converted field retires its trees in one
  // contiguous range, without updating any instance matrices per frame.
  for (let i = f.n - 1; i >= 0; i--) {
    if (!f.rack(i)) continue;
    const { p: [x, y, z], s: [w], ridge: hills, west } = f.units[i];
    if (hills && random() < 0.8) {
      const h = w * (0.48 + random() * 0.42);
      place(i, ridge, "#ceab75", x, y, z, w, h, w * 0.82);
      place(i, ridge, "#a89762", x + w * 0.27, y, z + 0.42, w * 0.53, h * 0.45, w * 0.54);
    } else if (random() > (west ? 0.69 : 0.45)) {
      for (let j = 0; j < 4; j++) {
        const a = x + (random() - 0.5) * w, b = z + (random() - 0.5) * w;
        const k = Math.min(1, w / 3) * (0.65 + random() * 0.56);
        place(i, CYL, "#7f6846", a, y, b, 0.31 * k, 0.85 * k, 0.31 * k);
        place(i, pine, ["#376f48", "#518b54", "#2b6441", "#467f51"][j], a, y + 0.62 * k, b, 1.42 * k, k * 2.5, k * 1.42);
      }
    } else if (west && w > 4.2 && i % 3) {
      for (let j = -4; j <= 4; j++) {
        place(i, crop, "#d9dd87", x + j * 0.69, y, z, 0.31, 0.05, 6.52);
      }
    }
  }
  const layers = [];
  for (const [geometry, parts] of batches) {
    const material = new THREE.MeshLambertMaterial({ flatShading: true });
    const mesh = inst(g, geometry, geometry === crop ? material : wavy(material), parts.length, geometry !== crop);
    mesh.receiveShadow = true;
    const counts = new Uint16Array(f.n + 1);
    parts.forEach(({ i, m, tint }, j) => {
      mesh.setMatrixAt(j, m);
      mesh.setColorAt(j, color.set(tint));
      counts[i]++;
    });
    for (let i = f.n - 1; i >= 0; i--) counts[i] += counts[i + 1];
    layers.push({ mesh, counts });
  }
  const set = f.set;
  f.set = (n) => {
    set(n);
    for (const { mesh, counts } of layers) mesh.count = counts[f.k];
  };
}

// The original offshore crib is always connected to the shore. The working
// pumps, tanks, lights and the rest of the network grow through field.util.
function crib(ctx, { V3, CYL, mesh, fixed, slab }) {
  const [x, y, z] = point(911, 179, WATER);
  mesh(ctx, CYL, fixed("#314f5d"), 4.02, 0.7, 4.02, x, y, z);
  mesh(ctx, CYL, fixed("#dce2c7"), 3.73, 0.18, 3.73, x, y + 0.7, z);
  mesh(ctx, CYL, fixed("#efab4a"), 2.47, 1.45, 2.47, x, y + 0.88, z);
  mesh(ctx, CYL, fixed("#344752"), 2.6, 0.24, 2.6, x, y + 2.33, z);
  mesh(ctx, CYL, fixed("#ed6040"), 0.56, 0.81, 0.56, x, y + 2.57, z);
  const anchor = V3(...point(953, 228, 0.59));
  const direction = V3(x, y + 0.51, z).sub(anchor);
  const pipe = mesh(ctx, CYL, fixed("#73a3bb"), 0.85, direction.length(), 0.85, 0, 0, 0);
  pipe.position.copy(anchor).addScaledVector(direction, 0.5);
  pipe.quaternion.setFromUnitVectors(V3(0, 1, 0), direction.normalize());
  slab(ctx, 1.45, 0.45, 1.45, "#354b5b", anchor.x, 0.38, anchor.z);
  slab(ctx, 1.13, 0.21, 1.13, "#ffad42", anchor.x, 0.83, anchor.z);
}

let terrain, neighbors;
export function ohio(g, ctx, kit) {
  const { near, field, pumpAt, slab, V3, spare, ripple, here, spray, SPLASH } = kit;
  terrain ??= landscape();
  neighbors ??= surroundings();
  const region = new THREE.Mesh(new THREE.PlaneGeometry(W * DX, H * DZ).rotateX(-Math.PI / 2), neighbors);
  region.position.y = WATER;
  region.rotation.y = AZ;
  region.receiveShadow = true;
  ctx.add(region);
  const ohio = new THREE.Mesh(terrain.geometry, new THREE.MeshLambertMaterial({ vertexColors: true }));
  ohio.castShadow = ohio.receiveShadow = true;
  g.add(ohio);
  const [sx, sy, sz] = point(934, 355.5, 0.78);
  slab(g, 10.96, 0.59, 10.54, "#fad986", sx, 0, sz);
  slab(g, 10.48, sy - 0.59, 10.10, "#364143", sx, 0.59, sz);
  const units = near(terrain.plots.slice(), sx, sy, sz);
  crib(ctx, kit);
  // Stagger the five working sites along the coast on either side of the
  // permanent crib at (911, 179), clear of Pelee Island and the mainland.
  const water = [[845, 183], [775, 196], [995, 150], [1080, 122], [682, 161]]
    .map(([u, v]) => pumpAt(point(u, v, WATER), point(u - 15, v - 31, WATER), 2.68, 1.16));
  const f = field(g, units, { water, waterIn: ctx });
  planting(g, f, kit);
  const pin = (u, v) => { const [x, , z] = point(u, v, 0); return here(x, z, 4); };
  return {
    f, r: 57, foot: [112, 5, 98], el: 1.02, az: AZ, swing: .16,
    slot: { p: [sx, sy, sz], k: 10.08 / 117 },
    fx: {
      oh: () => pin(420, 470), io: () => pin(971, 409),
      cleveland: () => pin(926, 240), michigan: () => pin(400, 105),
      rustle() {
        const [x, y, z] = spare(units, f).p;
        ripple(V3(x, y, z), 0.9);
        return here(x, z, 4);
      },
      lake() {
        const p = V3(...point(868, 167, WATER));
        spray(p, 12, "#d8efff", SPLASH);
        return p.setY(4);
      },
    },
  };
}
