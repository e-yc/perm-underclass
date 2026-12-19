// Stage visitors share the print line's camera and lights. Project their
// landmarks from the main camera, so an orbit moves the model and its hit
// target together without letting a roof, rack or cloud hide the visitor.
import * as THREE from "../vendor/three.module.min.js";
import { homeEvent } from "./event-home.js";
import { regionEvent } from "./event-region.js";
import { globalEvent } from "./event-global.js";

const landmarks = [
  [4.7, 2, .35], [-5.6, 2.5, .45], [-5, 8.3, .9], [16.95, 3.2, 5.2],
  [-35, 40, 7], [28, 25, -8], [-33, 39, 4], [-20, 20, 0],
];
const cube = new THREE.BoxGeometry();
const paint = new THREE.MeshLambertMaterial();
const shine = new THREE.MeshBasicMaterial({ color: 0xffea78 });
const clamp = THREE.MathUtils.clamp;

// Batch by pivot. Even the drone's four spinning rotors cost only one
// draw each. Reuse the cube and paints across visits.
function build(stage) {
  const body = new THREE.Group(), root = new THREE.Group();
  const batches = new Map(), part = new THREE.Object3D(), tint = new THREE.Color();
  const joint = (x, y, z) => {
    const node = new THREE.Group();
    node.position.set(x, y, z);
    body.add(node);
    return node;
  };
  function box(x, y, z, w, h, d, color, parent = body, rz = 0, rx = 0, ry = 0) {
    if (!batches.has(parent)) batches.set(parent, []);
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.set(rx, ry, rz);
    part.updateMatrix();
    batches.get(parent).push({ matrix: part.matrix.clone(), color });
  }
  const model = stage < 4 ? homeEvent : stage < 8 ? regionEvent : globalEvent;
  const animate = model(stage, { box, joint });
  for (const [parent, blocks] of batches) {
    const mesh = new THREE.InstancedMesh(cube, paint, blocks.length);
    for (const [i, block] of blocks.entries()) {
      mesh.setMatrixAt(i, block.matrix);
      mesh.setColorAt(i, tint.set(block.color));
    }
    parent.add(mesh);
  }
  animate(0, 0);
  const bounds = new THREE.Box3().setFromObject(body);
  const size = bounds.getSize(new THREE.Vector3());
  body.position.sub(bounds.getCenter(new THREE.Vector3()));
  const span = Math.max(size.x, size.y, size.z * .85);
  const pivot = new THREE.Group();
  pivot.add(body);
  pivot.scale.setScalar(.94 / span);
  const stars = new THREE.InstancedMesh(cube, shine, 8);
  stars.frustumCulled = false;
  root.add(pivot, stars);
  return { stage, root, pivot, stars, animate };
}

export function makeEventProps(scene, button) {
  const point = new THREE.Vector3(), star = new THREE.Object3D();
  let prop, x, y, size, t, hit;
  function remove() {
    scene.remove(prop.root);
    prop.root.traverse(node => { if (node.isInstancedMesh) node.dispose(); });
    prop = null;
  }
  function step(dt, env, lineHeight, camera, still) {
    const { cw, ch, inset, stage } = env;
    const show = !button.hidden && Number(button.dataset.stage) === stage && env.zt >= 1;
    if (prop && (!show || prop.stage !== stage)) remove();
    if (!show) return;
    if (!prop) {
      prop = build(stage);
      scene.add(prop.root);
      x = y = size = null;
      t = hit = 0;
    }
    const { root, pivot, stars, animate } = prop;
    const fw = cw - inset.l - inset.r, fh = ch - inset.t - inset.b - lineHeight - 14;
    const s = Math.round(clamp(Math.min(fw * .19, fh * .22), 64, 114));
    const margin = Math.min(90, fw / 2);
    let px, py;
    if (stage < landmarks.length) {
      point.set(...landmarks[stage]).project(camera);
      px = cw * (.5 + point.x * .5);
      py = ch * (.5 - point.y * .5);
    } else {
      // Stay over the visible hemisphere, even on a freely spinning planet.
      const side = (stage % 2 ? -1 : 1) * Math.min(fw, fh);
      px = inset.l + fw / 2 + side * .28;
      py = inset.t + fh * (stage === 11 ? .62 : .39);
    }
    // Never dodge a second tap as the world recoils or the player hovers.
    const hover = button.matches(":hover, :active");
    if ((hover || hit > 0) && size === s) { px = x; py = y; }
    px = Math.round(clamp(px, inset.l + margin, cw - inset.r - margin));
    const bottom = inset.t + fh - s / 2;
    py = Math.round(clamp(py, Math.min(bottom, inset.t + 90 + s / 2), bottom));
    if (px !== x) button.style.setProperty("--event-x", px + "px");
    if (py !== y) button.style.setProperty("--event-y", py + "px");
    if (s !== size) button.style.setProperty("--size", s + "px");
    x = px; y = py; size = s;

    if (!still) t += dt;
    hit = still ? 0 : Math.max(0, hit - dt * 3.5);
    const pop = still ? 1 : Math.min(1, t * 4);
    const bounce = Math.sin(hit * Math.PI);
    const scale = s * (1 - (1 - pop) ** 3) * (1 + bounce * .09 + (hover && !still ? .04 : 0));
    root.position.set(x, ch - y + Math.sin(t * 2.8) * s * .036, 200);
    root.scale.setScalar(Math.max(.01, scale));
    pivot.rotation.set(.30, .23 + Math.sin(t * 1.72) * .2, -.08 * bounce);
    animate(t, bounce);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + .48;
      const r = .54 + bounce * .13;
      const k = .014 + .009 * Math.cos(t * 5 + i * 2);
      star.position.set(Math.cos(a) * r, Math.sin(a) * r * .86, .25);
      star.scale.set(k, 6 * k, k);
      star.updateMatrix();
      stars.setMatrixAt(i * 2, star.matrix);
      star.scale.set(4 * k, k, k);
      star.updateMatrix();
      stars.setMatrixAt(i * 2 + 1, star.matrix);
    }
    stars.instanceMatrix.needsUpdate = true;
  }
  return { step, hit() { hit = 1; } };
}
