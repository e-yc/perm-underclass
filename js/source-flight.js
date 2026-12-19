// Keep the source on its landmark until collected. The same miniature then
// travels to the shredder, where the player can grab it even before it lands.
import * as THREE from "../vendor/three.module.min.js";

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const REVEAL = .44, DURATION = .82;

export function makeSourceFlight(scene, sourcePoint, calm = false) {
  const stage = new THREE.Group();
  stage.name = "From the room";
  stage.position.z = 850; // behind the match animation, in front of the scenery
  stage.visible = false;
  scene.add(stage);

  // Borrow the shredder's geometry and paint, including its illustration
  // fallback. Leave a faint, stationary image above its live price tag.
  const item = new THREE.Mesh();
  stage.add(item);
  const preview = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true });
  const illustration = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .03 });
  const glint = new THREE.InstancedMesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial(), 16);
  glint.frustumCulled = false;
  const transform = new THREE.Object3D(), tint = new THREE.Color();
  const end = new THREE.Vector3();
  stage.add(glint);
  function fleck(x, y, w, h, color, rotation = 0) {
    if (w < .4 || h < .4) return;
    transform.position.set(x, y, -75);
    transform.rotation.z = rotation;
    transform.scale.set(w, h, 1);
    transform.updateMatrix();
    glint.setMatrixAt(glint.count, transform.matrix);
    glint.setColorAt(glint.count++, tint.set(color));
  }

  let art, origin, age, waiting;
  function start(key) {
    art = key;
    origin = null;
    age = 0;
    waiting = true;
    stage.visible = false;
  }
  function stop() {
    art = null;
    waiting = false;
    stage.visible = false;
  }
  function launch() {
    if (calm || !origin) return stop();
    waiting = false;
    age = 0;
  }
  const hitRadius = () => Math.max(24, item.scale.x * .59);
  function bounds(height) {
    if (!waiting || !stage.visible) return null;
    const d = 2 * hitRadius();
    return { x: item.position.x, y: height - item.position.y, w: d, h: d };
  }
  function hit(x, y) {
    if (!waiting || !stage.visible) return false;
    const r = hitRadius();
    return Math.abs(x - item.position.x) <= r && Math.abs(y - item.position.y) <= r;
  }
  // Called after the normal shredder pose is restored each frame. Nothing
  // here changes the ground truth position used by the cursor or a blend.
  function step(dt, env, food, scale) {
    if (!art) return;
    if (art !== food.art || food.state === "owned" || food.state === "mystery") return stop();
    age += dt;
    if (!waiting && age >= DURATION) return stop();
    const m = food.m, solid = m.material === food.lit;
    item.geometry = m.geometry;
    item.material = m.material;
    const diameter = scale * m.scale.x;
    if (waiting) {
      // Reproject every frame, including during an orbit or a resize. Only
      // freeze the launch point when collection begins.
      m.visible = false;
      if (!origin && env.zt < .82) return;
      const p = sourcePoint?.(art, Math.ceil(.55 * diameter + 8));
      if (!origin && !p && env.zt < 1) return;
      // Keep an existing find visible through a territory change, even
      // while its landmark is between the two camera views.
      if (!origin) {
        age = 0;
        origin = { x: (env.cw - env.inset.r + env.inset.l) * .5 / env.cw,
          y: (env.ch + env.inset.b - env.inset.t) * .5 / env.ch };
      }
      if (p) {
        origin.x = (p.x - env.rect.left) / env.cw;
        origin.y = (env.rect.bottom - p.y) / env.ch;
      }
    } else {
      if (solid) preview.color.copy(m.material.color);
      else illustration.map = m.material.map;
      m.material = solid ? preview : illustration;
    }
    const t = waiting ? 0 : age / DURATION;
    const startX = origin.x * env.cw, startY = origin.y * env.ch;
    m.getWorldPosition(end);
    // Keep high-latitude finds under the territory name, and reach the
    // left edge only after descending past the installed upgrades.
    const headroom = Math.max(0, env.ch - startY - env.inset.t - diameter * .8);
    const arc = Math.min(headroom, clamp(.21 * Math.hypot(startX - end.x, startY - end.y), 45, 135));
    const xAt = u => lerp(startX, end.x, smoothstep(u, .04, 1));
    const yAt = u => lerp(startY, end.y, smoothstep(u ** 1.45, 0, 1)) + arc * Math.sin(Math.PI * u);
    const loft = Math.sin(Math.PI * t);
    stage.visible = true;
    item.position.set(xAt(t), yAt(t), 0);
    const size = waiting && !calm ? lerp(12, diameter, smoothstep(age, 0, .19)) : diameter;
    item.scale.setScalar(size + loft * 18);
    item.rotation.set(solid ? .22 + .28 * loft : 0, solid ? lerp(m.rotation.y * .55, -.48, loft) : 0,
      m.rotation.z + .27 * Math.sin(t * Math.PI * 2));
    if (!waiting) m.material.opacity = .42 + .58 * smoothstep(t, .9, 1);

    glint.count = 0;
    for (let i = 1; !waiting && i <= 7; i++) {
      const u = Math.max(0, t - .026 * i);
      const w = (8 - i) * loft * .91;
      fleck(xAt(u), yAt(u), w, w, i % 2 ? 0x38daa1 : 0xffdf8b, Math.PI / 4);
    }
    for (let i = 0; !calm && age < REVEAL && i < 4; i++) {
      const angle = (i + .5) * Math.PI / 2;
      const k = Math.min(1, age / REVEAL), radius = (18 + 46 * k) * scale;
      const w = Math.sin(k * Math.PI) * 5;
      const x = startX + radius * Math.cos(angle), y = startY + radius * Math.sin(angle);
      fleck(x, y, w * 2.5, w * .67, 0xffba38);
      fleck(x, y, w * .67, w * 3, 0xfff5bd);
    }
    glint.instanceMatrix.needsUpdate = true;
    if (glint.instanceColor) glint.instanceColor.needsUpdate = true;
    return item;
  }
  // Start the delay at the first visible frame, not at the start of a zoom.
  const ready = () => waiting && stage.visible && (calm || age >= REVEAL);
  return { start, stop, launch, step, hit, bounds, ready, active: () => !!art && !waiting };
}
