// The land, rack feet and Ohio inset share one radial grid. The smooth
// comparison still uses the original sea-level placements.
import * as THREE from "../vendor/three.module.min.js";
import { globePlots } from "./globe-plots.js";

export const voxel = new URLSearchParams(location.search).get("earth") !== "smooth";
const rad = Math.PI / 180;
export function relief(stage, level = 0) {
  if (!voxel || stage === 11) return 0;
  return (stage === 8 ? 0.156 : stage === 9 ? 0.18 : 0.21) + level * (stage === 8 ? 0.043 : 0.058);
}

// Forest, field, taiga, prairie, scrub, sand, rock and snow. Bright tops
// and dark edges follow the small farm plots and houses in the early game.
const palette = [0x82b561, 0x9fc371, 0x86aa79, 0xc3d071, 0xd8bf7e, 0xf0d490, 0xbdab92, 0xe7f2ef];

export function makeTerrain(radius, material, sea) {
  const tiles = [];
  for (const stage of sea ? [11] : [8, 9, 10]) {
    for (const plot of globePlots(stage, true)) tiles.push([stage, ...plot]);
  }
  const box = new THREE.BoxGeometry();
  // The four quarters of an ocean plot rise and fall independently.
  // Keep their parent center for the rack, grid lines and click ripples.
  const pieces = sea ? 4 : 1;
  const blocks = new THREE.InstancedMesh(box, material, tiles.length * pieces);
  const zone = new THREE.InstancedBufferAttribute(new Float32Array(blocks.count * 3), 3);
  box.setAttribute("zone", zone);
  const east = new THREE.Vector3(), up = new THREE.Vector3(), south = new THREE.Vector3();
  const size = new THREE.Vector3(), transform = new THREE.Matrix4(), tint = new THREE.Color();
  const center = new THREE.Vector3();
  tiles.forEach(([stage, lat, lon, dy, dx, level, biome], i) => {
    const water = stage === 11;
    const top = radius + relief(stage, level) - (water ? .025 : 0);
    const height = top - radius + 0.14;
    const cover = water ? 0.497 : 0.906;
    up.setFromSphericalCoords(1, (90 - lat) * rad, lon * rad);
    east.set(up.z, 0, -up.x).normalize();
    south.crossVectors(east, up);
    size.set(top * dx * rad * Math.cos(lat * rad) * cover, height, top * dy * rad * cover);
    transform.makeBasis(east, up, south).scale(size);
    // The shader takes display colors, just like the palette on the 2D UI.
    const variation = 0.92 + 0.12 * (0.5 + 0.5 * Math.sin(i * 171.45 + lat * 6.03));
    tint.setHex(water ? 0x58a8e6 : palette[biome], THREE.LinearSRGBColorSpace);
    tint.multiplyScalar(water ? 1 : variation);
    for (let j = 0; j < pieces; j++) {
      const index = i * pieces + j;
      const x = water ? (j % 2) - .5 : 0, z = water ? (j >> 1) - .5 : 0;
      center.copy(up).multiplyScalar(top - height / 2);
      center.addScaledVector(east, x * size.x).addScaledVector(south, z * size.z);
      blocks.setMatrixAt(index, transform.setPosition(center));
      blocks.setColorAt(index, tint);
      zone.setXYZ(index, stage + 1, x, z);
    }
  });
  blocks.receiveShadow = true;
  blocks.castShadow = !sea;
  blocks.name = sea ? "Ocean plots" : "Land plots";
  return blocks;
}
