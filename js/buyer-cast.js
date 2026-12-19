import * as THREE from "../vendor/three.module.min.js";
import { loadMeshes } from "./scanner.js";
import { shirt, skin, sleeve, trim } from "./buyer-palette.js";

// Include the arrival who steps in while the last shopper walks out.
export const CAST_SIZE = 2;

const jeans = ["#334363", "#29304a", "#583553", "#365061", "#5a413b", "#343144"];

// Cosmetic choices must never consume a gameplay roll.
function buyerRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// A shuffled bag of silhouettes with independent wardrobe choices.
export function makeCast(seed) {
  const random = buyerRandom(seed);
  const pick = count => Math.floor(random()*count);
  const bag = [], line = [];
  let next = 0;
  function arrive(id) {
    if (!bag.length) for (let i = 0; i < 8; i++) bag.push(i);
    // Avoid consecutive repeats across wardrobe refills.
    const choices = bag.filter(i => !line.some(p => p.head % 8 === i));
    const style = choices[pick(choices.length)];
    bag.splice(bag.indexOf(style), 1);
    const head = style + 8*pick(2);
    const coat = pick(3) ? pick(16) : style;
    return {
      id, head, coat, skin: skin[head], sleeve: sleeve[coat], shirt: shirt[coat], trim: trim[coat],
      pants: jeans[pick(jeans.length)], shoes: pick(2) ? shirt[coat] : "#292539",
      energy: .86 + pick(6) * .05, tilt: pick(2) ? 1 : -1,
    };
  }
  return id => {
    // A new arrival can be drawn before the customer at the counter.
    while (next <= id) {
      line[next % CAST_SIZE] = arrive(next);
      next++;
    }
    return line[id % CAST_SIZE];
  };
}

// Reuse the head and coat slots, sharing all vertex paint and geometry.
export function makeWardrobe(root) {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true });
  const pieces = new Map();
  const slots = Array.from({ length: CAST_SIZE * 2 }, () => {
    const m = new THREE.Mesh(undefined, material);
    m.visible = m.matrixAutoUpdate = m.frustumCulled = false;
    root.add(m);
    return m;
  });
  loadMeshes(new URL("../assets/buyers.glb.gz", import.meta.url)).then(pack => {
    for (const [key, geometry] of pack) {
      const { color, normal } = geometry.attributes;
      // Match the instanced limbs' brighter tops and darker sides.
      for (let i = 0; i < color.count; i++) {
        const shade = .54 + .51*Math.max(0, normal.getZ(i)) + .83*Math.max(0, normal.getY(i));
        color.setXYZ(i, Math.min(1, color.getX(i)*shade), Math.min(1, color.getY(i)*shade), Math.min(1, color.getZ(i)*shade));
      }
      pieces.set(key, geometry);
    }
  }).catch(error => console.warn("Using simple buyer outfits", error));

  return {
    hideFrom(slot) {
      for (let i = slot*2; i < slots.length; i++) slots[i].visible = false;
    },
    wear(slot, head, index, matrix) {
      const geometry = pieces.get((head ? "head" : "coat") + index);
      const m = slots[slot*2 + Number(head)];
      if (!geometry) { m.visible = false; return false; }
      m.geometry = geometry;
      m.matrix.copy(matrix);
      m.matrixWorldNeedsUpdate = true;
      m.visible = true;
      return true;
    },
  };
}
