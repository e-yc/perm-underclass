// Give a printed copy its own solid shape, including misprints, extras and multi-source artwork.
// One column per *art* pixel. Only exposed faces survive, merged into rectangles of the same ink.
import * as THREE from "../vendor/three.module.min.js";

const SIZE = 64, N = SIZE + 4; // one cell for the cream border, one empty guard cell
const SHEET = new Set(["card", "homework", "painting", "wave"]);
const linear = Uint16Array.from({ length: 256 }, (_, i) =>
  Math.round(65535 * new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r));
const RIM = 0x07fff4d6; // 7 layers high, warm ivory on top
let brush;

function relief(canvas, thin) {
  if (!brush) {
    const c = document.createElement("canvas");
    c.width = c.height = SIZE;
    brush = c.getContext("2d", { willReadFrequently: true });
    brush.imageSmoothingEnabled = false;
  }
  brush.clearRect(0, 0, SIZE, SIZE);
  brush.drawImage(canvas, 0, 0, SIZE, SIZE);
  const rgba = brush.getImageData(0, 0, SIZE, SIZE).data;
  const depth = new Uint8Array(N * N), ink = new Uint32Array(N * N);

  // Distance from the silhouette, in whole voxels. Thin appendages stay slim and
  // each lobe of an amalgam gets its own stepped crown. Flip to y-up on the way in.
  for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
    const i = y * N + x, p = 4 * ((N - 3 - y) * SIZE + x - 2);
    if (rgba[p + 3] < 128) continue;
    ink[i] = (rgba[p] << 16) | (rgba[p + 1] << 8) | rgba[p + 2];
    depth[i] = 1 + Math.min(depth[i - 1], depth[i - N - 1], depth[i - N], depth[i - N + 1]);
  }
  for (let i = N * N - N - 1; i >= N; i--) {
    if (depth[i]) depth[i] = Math.min(depth[i], 1 + Math.min(depth[i + 1], depth[i + N - 1], depth[i + N], depth[i + N + 1]));
  }

  for (let i = N; i < N * N - N; i++) {
    const d = depth[i];
    if (!d) {
      if (depth[i - 1] || depth[i + 1] || depth[i - N] || depth[i + N] ||
          depth[i - N - 1] || depth[i - N + 1] || depth[i + N - 1] || depth[i + N + 1]) ink[i] = RIM;
      continue;
    }
    const rgb = ink[i];
    const bright = (rgb >> 16) + ((rgb >> 8) & 255) + (rgb & 255) > 590;
    const rise = thin ? (d > 3 ? 3 : 1) : Math.min(7, Math.floor(Math.sqrt((d - 1) * 4)));
    const height = 7 + rise + bright;
    ink[i] |= height << 24; // one key for matching both elevation and colour
  }
  return ink;
}

// Reuse scratch space for up to one front, back, x and y face per grid cell.
// Each mesh keeps only the attributes it actually uses.
const capacity = N * N * 4 * 4 * 3;
const positions = new Float32Array(capacity), normals = new Int8Array(capacity), colors = new Uint16Array(capacity);

export function copyGeometry(canvas, art) {
  const thin = SHEET.has(art), grid = relief(canvas, thin);
  const mid = thin ? 5 : 7;
  const indices = [];
  let cursor = 0;
  // The two axes of each face run in cyclic xyz order. A negative axis reverses the winding.
  function face(x, y, z, axis, w, h, key) {
    const a = Math.abs(axis) - 1, start = cursor / 3;
    const r = linear[(key >> 16) & 255], g = linear[(key >> 8) & 255], b = linear[key & 255];
    for (let i = 0; i < 4; i++) {
      const u = (i & 1) ? w : 0, v = (i & 2) ? h : 0;
      positions[cursor] = (x - N / 2 + (a === 2 ? u : a === 1 ? v : 0)) / (N - 2);
      positions[cursor + 1] = (y - N / 2 + (a === 0 ? u : a === 2 ? v : 0)) / (N - 2);
      positions[cursor + 2] = (z - mid + (a === 1 ? u : a === 0 ? v : 0)) / (N - 2);
      normals[cursor] = normals[cursor + 1] = normals[cursor + 2] = 0;
      normals[cursor + a] = Math.sign(axis) * 127;
      colors[cursor++] = r; colors[cursor++] = g; colors[cursor++] = b;
    }
    const u = start + (axis > 0 ? 1 : 2), v = start + (axis > 0 ? 2 : 1);
    indices.push(start, u, v, v, u, start + 3);
  }

  // Greedily join runs along each exposed cliff, including the outside walls.
  for (const axis of [1, -1, 2, -2]) {
    const vertical = Math.abs(axis) === 1, along = vertical ? N : 1;
    const across = vertical ? 1 : N, offset = Math.sign(axis) * across;
    for (let k = 1; k < N - 1; k++) for (let j = 1; j < N - 1; j++) {
      const i = k * across + j * along, key = grid[i], top = key >>> 24, base = grid[i + offset] >>> 24;
      if (top <= base) continue;
      let len = 1;
      while (grid[i + len * along] === key && (grid[i + len * along + offset] >>> 24) === base) len++;
      const plane = k + (axis > 0 ? 1 : 0);
      const side = key === RIM ? 0x9f8c80 : key;
      if (vertical) face(plane, j, base, axis, len, top - base, side);
      else face(j, plane, base, axis, top - base, len, side);
      j += len - 1;
    }
  }

  // Matching rectangles on the front and the plain back.
  const back = grid.map(key => key ? 0xceb994 : 0);
  for (const side of [grid, back]) {
    for (let i = N; i < N * N - N; i++) {
      const key = side[i];
      if (!key) continue;
      let w = 1, h = 1;
      while (side[i + w] === key) w++;
      rows: while (true) {
        for (let j = 0; j < w; j++) if (side[i + h * N + j] !== key) break rows;
        h++;
      }
      for (let j = 0; j < h; j++) side.fill(0, i + j * N, i + j * N + w);
      face(i % N, Math.floor(i / N), key >>> 24, side === grid ? 3 : -3, w, h, key);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions.slice(0, cursor), 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals.slice(0, cursor), 3, true));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors.slice(0, cursor), 3, true));
  geometry.setIndex(indices);
  return geometry;
}
