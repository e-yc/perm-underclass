import * as THREE from "../vendor/three.module.min.js";

// Bake a shallow-to-deep tint into the two shared solids once.
function water(geometry) {
  const pos = geometry.getAttribute("position");
  const shallow = new THREE.Color("#4adaea"), deep = new THREE.Color("#0d7bce");
  const color = new THREE.Color(), colors = [];
  geometry.computeBoundingBox();
  const { max } = geometry.boundingBox;
  for (let i = 0; i < pos.count; i++) {
    const depth = 0.5 + 0.34 * pos.getX(i) / max.x - 0.16 * pos.getZ(i) / max.z;
    color.copy(shallow).lerp(deep, depth);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

const pool = water(new THREE.BoxGeometry(7.65, 0.21, 5.45));
const barrel = water(new THREE.CylinderGeometry(0.93, 0.93, 0.1, 24));

function place(model, geometry, x, y, z) {
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true, transparent: true, opacity: 0.38, depthWrite: false,
  });
  model(geometry, material, x, y, z).receiveShadow = true;
}

export function poolWater(model, box, x, z) {
  // A single blue liner and three submerged steps share the yard box batch.
  box(x, 0.12, z, 7.65, 0.03, 5.45, "#83d9ea");
  const steps = ["#fcfffe", "#d8f8fc", "#b2ebf6"];
  for (let i = 0; i < steps.length; i++) {
    box(x - 3.62 + i * 0.41, 0.15, z, 0.41, 0.145 - i * 0.055, 2.1 + i * 0.2, steps[i]);
  }
  place(model, pool, x, 0.246, z);
  box(x - 1.48, 0.351, z - 0.82, 1.03, 0.008, 0.13, "#b5f3fa", 0.28);
  box(x - 1.19, 0.351, z - 0.57, 0.48, 0.008, 0.1, "#8ee4f2", 0.28);
  box(x + 2.3, 0.351, z + 1.4, 0.78, 0.008, 0.12, "#9ae9f4", 0.28);
}

export function barrelWater(model, box, x, z) {
  place(model, barrel, x, 1.3, z);
  box(x - 0.08, 1.35, z + 0.4, 0.32, 0.008, 0.06, "#9fe3ef", 0.35);
}
