import * as THREE from "../../vendor/three.module.min.js";

export const box = new THREE.BoxGeometry();
const metal = new THREE.MeshLambertMaterial({ vertexColors: true });

// Bake rigid parts of a moving assembly into one vertex-coloured mesh.
export function assembly(parent, make, material = metal) {
  const positions = [],
    normals = [],
    colors = [];
  make((x, y, z, w, h, d, color, shape = box, tilt = 0) => {
    const part = shape.clone().scale(w, h, d).rotateZ(tilt).translate(x, y, z);
    const { position, normal } = part.attributes;
    const tint = new THREE.Color(color);
    const n = part.index?.count ?? position.count;
    for (let i = 0; i < n; ++i) {
      const j = part.index ? part.index.getX(i) : i;
      positions.push(position.getX(j), position.getY(j), position.getZ(j));
      normals.push(normal.getX(j), normal.getY(j), normal.getZ(j));
      colors.push(tint.r, tint.g, tint.b);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const m = new THREE.Mesh(g, material);
  parent.add(m);
  return m;
}
