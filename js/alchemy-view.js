// One transparent turntable for the selected print. The reveal hands off
// to the workshop's slow turn when the new print settles.
import * as THREE from "../vendor/three.module.min.js";
import { orbit, fusionMotion } from "./fusion-motion.js";
import { makeFusionFX } from "./fusion-fx.js";
import { finishGeometry } from "./finishes.js";
import { makePrintSurface } from "./print-surface.js";
import { makeParticles } from "./finish-particles.js";
import { PRINT_TILT, PRINT_YAW, idleTurn } from "./print-motion.js";

const { clamp, smoothstep } = THREE.MathUtils;

export function createAlchemyView(canvas) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  camera.position.z = 2000;
  const key = new THREE.DirectionalLight(0xfff7e9, 2.1);
  const rim = new THREE.DirectionalLight(0xdaedff, .9);
  key.position.set(-2, 4, 4);
  rim.position.set(3, 4, -3);
  const stage = new THREE.Group();
  scene.add(stage, key, rim, new THREE.HemisphereLight(0xffffff, 0xb6c2d5, 1.85));

  // Each renderer uploads its own buffers. Give the preview a private geometry
  // handle so it can release its GPU uploads without disposing the belt's mesh.
  function borrow(raw, art) {
    const finish = Recipes.profile(art)?.finish.id;
    const source = finishGeometry(raw, finish);
    const geo = new THREE.BufferGeometry();
    geo.setIndex(source.index);
    for (const name of ["position", "normal", "color"]) geo.setAttribute(name, source.getAttribute(name));
    if (source.attributes.uv) geo.setAttribute("uv", source.attributes.uv);
    geo.userData.coreCount = source.userData.coreCount;
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    stage.add(mesh);
    const surface = makePrintSurface(mesh.material);
    surface.set(finish);
    const particles = finish && !reduced.matches ? makeParticles(mesh, finish) : null;
    if (particles) scene.add(particles.mesh);
    mesh.userData.surface = surface;
    mesh.userData.particles = particles;
    return mesh;
  }

  function release(mesh) {
    mesh.userData.particles?.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh.removeFromParent();
  }

  const fx = makeFusionFX();
  fx.mesh.position.z = -240;
  scene.add(fx.mesh);

  // A single additive glow builds between the two objects, then collapses
  // behind the finished print. It never washes out the front of the mesh.
  const light = document.createElement("canvas");
  light.width = light.height = 128;
  const ctx = light.getContext("2d"), gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#fff");
  gradient.addColorStop(.35, "#ffffff80");
  gradient.addColorStop(1, "#ffffff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(light), depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  halo.position.z = -400;
  scene.add(halo);

  let gl, result, left, right, drag, start, frame, yaw, pitch, w, h, rise, impact, motion, sequence = 0;
  let turnTime = 0, extraTime = 0, previous;
  const bounds = new THREE.Box3(), size = new THREE.Vector3(), center = new THREE.Vector3();

  function measure(mesh, x, y, z) {
    mesh.position.set(0, 0, 0);
    mesh.scale.setScalar(1);
    mesh.rotation.set(x, y, z);
    // A projected box around the actual vertices keeps the open safe and
    // asymmetrical prints centred without adding the empty corners of an AABB.
    bounds.setFromObject(mesh, true);
    bounds.getSize(size);
    bounds.getCenter(center);
  }

  function pose(mesh, x, y, z, tilt, turn, roll, scale) {
    measure(mesh, tilt, turn, roll);
    // Keep a consistent physical size when turning edge-on. Only pull back
    // when an unusually wide print would turn past the edge of the viewport.
    const s = Math.min(scale, w * .94 / size.x, h * .95 / size.y);
    mesh.scale.setScalar(s);
    mesh.position.set(x, y, z).addScaledVector(center, -s);
  }

  function resize() {
    if (!result) return;
    w = canvas.clientWidth || 340;
    h = canvas.parentElement.clientHeight || 225;
    const height = canvas.clientHeight;
    // The result sits above its label. Preserve the collision point while
    // the details open and then lift the new mesh into its resting place.
    const frame = canvas.getBoundingClientRect(), card = canvas.closest("#labRoom").getBoundingClientRect();
    rise = (card.top + card.bottom - frame.top - frame.bottom) / 2;
    gl.setSize(w, height, false);
    camera.left = -w / 2; camera.right = w / 2;
    camera.top = height / 2; camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    measure(result, PRINT_TILT, PRINT_YAW, 0);
    result.userData.scale = Math.min(w * .84 / size.x, h * .85 / size.y);
    draw();
  }
  const observer = new ResizeObserver(resize);

  function spin(t) {
    const p = orbit(t, motion);
    const rx = w * .266, ry = Math.min(h * .255, rx * .92), depth = rx * .65;
    const width = Math.min(w * .365, h * .405);
    for (const sign of [1, -1]) {
      // The model nearer the camera grows a little. Both present their
      // painted faces throughout the orbit, with a slight bank into the turn.
      const scale = width * p.scale * (1 + p.z * sign * .14);
      pose(sign === 1 ? left : right, sign * rx * p.x, sign * ry * p.y, sign * depth * p.z,
        .22 + .14 * sign * p.y, -.32 + .27 * sign * p.x, -.19 * sign * p.y, scale);
    }
    fx.draw(motion, t, rx, ry);
  }

  function draw() {
    const duration = motion.orbit + motion.linger;
    const now = performance.now();
    const t = start == null || reduced.matches ? duration : Math.min(duration, (now - start) / 1000);
    // Pause the turn at the angle the player grabbed. On release it
    // continues around their new view, with no jump back to the front.
    if (t === duration) {
      start = null;
      const dt = previous == null || reduced.matches ? 0 : Math.min(.1, (now - previous) / 1000);
      extraTime += dt;
      if (!drag) turnTime += dt;
      previous = reduced.matches ? null : now;
    }
    const age = t - motion.orbit, phase = age / motion.linger;
    // Pan the camera, keeping the measured meshes in local unit space.
    camera.position.y = rise * (1 - smoothstep(age, 0, .38));
    if (left) {
      if (age < 0) spin(t);
      else {
        release(left);
        release(right);
        left = right = null;
      }
    }
    const flash = smoothstep(age, -.26, 0) * (1 - smoothstep(age, .02, .55));
    halo.visible = t < duration;
    halo.scale.setScalar(Math.min(w, h) * (.48 + .42 * t / motion.orbit + flash * .74));
    halo.material.opacity = (.08 + .24 * smoothstep(t, 0, motion.orbit) + .68 * flash) * (1 - smoothstep(phase, .24, 1));
    result.visible = age >= 0;
    if (result.visible) {
      fx.mesh.visible = false;
      if (t < duration) fx.draw(motion, t, w * .45, h * .46);
      if (impact) {
        const done = impact;
        impact = null;
        done();
      }
      const open = smoothstep(age, .005, .31);
      const settle = smoothstep(age, .31, .58);
      const turn = 1 - smoothstep(age, 0, Math.min(.8, motion.linger * .75));
      // Give the larger effects room to unfold around wide creations.
      const space = motion.tier >= 4 ? .13 * (1 - smoothstep(phase, .48, 1)) : 0;
      const scale = open * (1 + .11 * (1 - settle) - space) * result.userData.scale;
      pose(result, 0, 0, 0, pitch + .16 * turn, yaw + idleTurn(turnTime) - 1.36 * turn, -.11 * turn, scale);
    }
    // Surface and particle effects keep running while the player drags.
    for (const mesh of stage.children) {
      const { surface, particles } = mesh.userData;
      if (mesh.visible) surface.update(t + extraTime, !reduced.matches);
      if (!particles) continue;
      const field = particles.mesh;
      field.visible = mesh.visible && mesh.scale.x > 0 && !reduced.matches;
      if (!field.visible) continue;
      field.position.copy(mesh.position);
      field.scale.copy(mesh.scale);
      particles.update(t + extraTime);
    }
    gl.render(scene, camera);
    if (!reduced.matches && !frame) frame = requestAnimationFrame(() => { frame = null; draw(); });
  }

  function hide() {
    sequence++;
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
    frame = drag = start = impact = null;
    turnTime = extraTime = 0;
    previous = null;
    while (stage.children.length) release(stage.children.at(-1));
    result = left = right = null;
    gl?.clear();
  }

  async function show(art, pair, onImpact) {
    hide();
    const request = sequence, geometry = window.Scene3D?.printGeometry;
    if (!geometry) return false;
    try {
      const inputs = pair?.length === 2 && !reduced.matches ? pair : [];
      const [product, a, b] = await Promise.all([art, ...inputs].map(id => geometry(id)));
      if (request !== sequence || !product) return false;
      if (!gl) {
        gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        gl.setPixelRatio(Math.min(2, devicePixelRatio));
      }
      if (gl.getContext().isContextLost()) return false;
      yaw = PRINT_YAW; pitch = PRINT_TILT;
      result = borrow(product, art);
      impact = onImpact;
      motion = fusionMotion(Recipes.quality(art));
      halo.material.color.set(motion.colors[0]);
      if (a && b) {
        left = borrow(a, pair[0]); right = borrow(b, pair[1]);
        start = performance.now();
      }
      resize();
      observer.observe(canvas);
      return true;
    } catch (error) {
      if (request === sequence) hide();
      console.warn("Using the illustration for " + art, error);
      return false;
    }
  }

  reduced.addEventListener("change", () => { if (result) draw(); });
  canvas.addEventListener("pointerdown", e => {
    if (!result || impact || drag || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch };
    draw();
  });
  canvas.addEventListener("pointermove", e => {
    if (drag?.id !== e.pointerId) return;
    start = null;
    yaw = drag.yaw + (e.clientX - drag.x) * 2 * Math.PI / w;
    pitch = clamp(drag.pitch + (e.clientY - drag.y) * Math.PI / h, -1.5, 1.5);
    draw();
  });
  canvas.addEventListener("lostpointercapture", () => { drag = null; });
  return { show, hide };
}
