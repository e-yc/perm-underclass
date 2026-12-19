import * as THREE from "../vendor/three.module.min.js";

// For the baked Blender props only: one primitive per mesh, linear vertex paint,
// identity transforms, tightly packed accessors in a single binary chunk.
export async function loadMeshes(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url} (${response.status})`);
  // Static servers may deliver the precompressed pack as raw gzip or
  // decode it via Content-Encoding. Both paths feed the same GLB parser.
  let data = await response.arrayBuffer();
  if (new DataView(data).getUint16(0) === 0x1f8b) {
    const glb = new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"));
    data = await new Response(glb).arrayBuffer();
  }
  const view = new DataView(data);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2) throw new Error("Expected GLB 2");
  const length = view.getUint32(12, true), bin = 28 + length;
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, length)));
  const attr = (i) => {
    const a = doc.accessors[i], b = doc.bufferViews[a.bufferView];
    const ArrayType = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType];
    const size = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type];
    const start = bin + (b.byteOffset || 0) + (a.byteOffset || 0);
    return new THREE.BufferAttribute(new ArrayType(data, start, a.count * size), size, !!a.normalized);
  };
  return new Map(doc.meshes.map(({ name, primitives: [p] }) => {
    const geometry = new THREE.BufferGeometry();
    geometry.name = name;
    geometry.setIndex(attr(p.indices));
    geometry.setAttribute("position", attr(p.attributes.POSITION));
    geometry.setAttribute("normal", attr(p.attributes.NORMAL));
    geometry.setAttribute("color", attr(p.attributes.COLOR_0));
    return [name, geometry];
  }));
}

export async function loadVoxel(url) {
  return (await loadMeshes(url)).values().next().value;
}

export function makeScanner(plinth, height) {
  const body = new THREE.Group();
  body.scale.y = height / 64;
  plinth.add(body);
  const calm = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // A simple housing holds the item up while the file travels or if it fails.
  const box = new THREE.BoxGeometry(), matrix = new THREE.Matrix4(), color = new THREE.Color();
  const housing = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial(), 3);
  const partAt = (mesh, i, tint, x, y, z, w, h, d) => {
    mesh.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z));
    mesh.setColorAt(i, color.set(tint));
  };
  partAt(housing, 0, 0xeadfc5, 0, 26, 0, 42, 52, 25);
  partAt(housing, 1, 0x343651, 0, 58, 0, 50, 12, 30);
  partAt(housing, 2, 0x191c33, -5, 30, 13, 26, 9, 3);
  body.add(housing);
  loadVoxel(new URL("../assets/scanner.glb", import.meta.url)).then((geometry) => {
    body.add(new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true })));
    body.remove(housing);
    housing.dispose();
    housing.material.dispose();
  }).catch((error) => console.warn("Using the simple scanner", error));

  // Five progress lights and the optical carriage under the glass.
  const lights = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial(), 6);
  lights.frustumCulled = false;
  body.add(lights);
  return (time, state, part) => {
    if (!plinth.visible) return;
    const ready = state === "ready", owned = state === "owned", active = ready || owned;
    const level = active ? 5 : state === "locked" ? Math.floor(5 * part) : 0;
    const phase = calm ? 0 : Math.sin(time * (owned ? 5 : 2.5));
    for (let i = 0; i < 5; i++) {
      const tint = i >= level ? 0x404865 : owned ? 0x81faff : ready ? 0x54ff9c : 0xffc052;
      partAt(lights, i, tint, -14.2 + i * 4.6, 30, 14.8, 3.2, 4.8, 0.5);
    }
    partAt(lights, 5, owned ? 0xe6ffff : 0x9bffbf, 0, 64.06, phase * 8, 38, 0.1, 2);
    lights.count = active ? 6 : 5;
    lights.instanceMatrix.needsUpdate = true;
    lights.instanceColor.needsUpdate = true;
  };
}
