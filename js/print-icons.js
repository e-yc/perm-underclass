// Catalog portraits are shared by type. Checkout photographs the actual
// roll of each sold copy, including its ink, shape and attached ornaments.
import * as THREE from "../vendor/three.module.min.js";
import { lightPrints, printMaterial, preparePrint, PRINT_BRIGHTNESS } from "./miniatures.js";
import { finishGeometry } from "./finishes.js";
import { drawModelIcon, ICON_SIZE } from "./model-icon.js";
import { makePrintSurface } from "./print-surface.js";
import { PRINT_TILT, PRINT_YAW, TURN_ARC, idleTurn, turnOffset } from "./print-motion.js";

// Measure after rotating and adding the finish. The center of the visible
// silhouette can shift substantially on prints with a crown or a bolt.
const bounds = new THREE.Box3(), size = new THREE.Vector3();
export function framePrintIcon(mesh, camera, raw, finish, seconds) {
  mesh.geometry = finishGeometry(raw, finish);
  mesh.rotation.set(PRINT_TILT, PRINT_YAW, 0);
  frameObject(mesh, camera, seconds);
}

function frameObject(model, camera, seconds) {
  bounds.makeEmpty();
  // Fit the middle and both ends together. A thin print keeps its physical
  // scale throughout the turn and the trim stays inside its own sheet cell.
  const turning = seconds != null;
  for (const offset of turning ? [-TURN_ARC, 0, TURN_ARC] : [0]) {
    model.rotation.y = PRINT_YAW + offset;
    model.updateMatrixWorld(true);
    model.traverseVisible(child => {
      if (child.isMesh) bounds.expandByObject(child, true);
    });
  }
  if (turning) model.rotation.y = PRINT_YAW + idleTurn(seconds);
  bounds.getCenter(camera.position);
  camera.position.z += 5;
  bounds.getSize(size);
  camera.zoom = 1.9 / Math.max(size.x, size.y);
  camera.updateProjectionMatrix();
}

// The belt recycles slots and ink textures. Keep only the values needed
// to reproduce a copy, even if its mesh arrives after checkout.
export function saleRoll(it) {
  const { subject, copy, raw } = it.w;
  return { w: { subject, copy, raw: { width: raw.width } },
    item: { finish: it.item.finish, mods: it.item.mods.slice() }, seed: it.seed, gold: it.gold };
}

function dressPortrait(slot, models, roll) {
  Object.assign(slot, roll);
  preparePrint(slot, models, null, roll.seed);
  slot.m.scale.set(slot.stretch, 1, 1);
  slot.m.rotation.set(PRINT_TILT, PRINT_YAW, slot.flipped ? Math.PI : 0);
}

export function frameSaleIcon(slot, camera, models, roll, seconds) {
  dressPortrait(slot, models, roll);
  frameObject(slot.m, camera, seconds);
}

export function makePrintIcons(renderer, printGeometry, models) {
  const scene = new THREE.Scene();
  lightPrints(scene);
  const paint = printMaterial();
  paint.color.multiplyScalar(PRINT_BRIGHTNESS);
  const mesh = new THREE.Mesh(undefined, paint);
  const sample = { m: new THREE.Group(), paint: printMaterial() };
  const surface = makePrintSurface(paint);
  sample.surface = makePrintSurface(sample.paint);
  const live = makeIconAnimation(() => makePortraitSheet(models));
  scene.add(mesh, sample.m);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 10);

  // A whole pack may finish loading together. Spread GPU readbacks over
  // several frames so scrolling and the large turntable stay responsive.
  const queue = [];
  function draw() {
    for (const resume of queue.splice(0, 3)) resume();
    if (queue.length) requestAnimationFrame(draw);
  }
  async function render(art, roll, offset) {
    const raw = await printGeometry(art);
    if (!raw) return null;
    await new Promise(resolve => {
      if (!queue.length) requestAnimationFrame(draw);
      queue.push(resolve);
    });
    mesh.visible = !roll;
    sample.m.visible = !!roll;
    const finish = roll ? roll.item.finish : Recipes.profile(art)?.finish.id;
    const turn = live.time + offset;
    if (roll) frameSaleIcon(sample, camera, models, roll, turn);
    else {
      framePrintIcon(mesh, camera, raw, finish, turn);
      surface.set(finish);
    }
    const effect = roll ? sample.surface : surface;
    effect.update(live.time);
    const picture = document.createElement("canvas");
    drawModelIcon(renderer, picture, scene, camera);
    live.register(picture, {
      roll: roll || { w: { subject: art, copy: 0 }, item: { finish, mods: [] } },
      center: camera.position.clone(), scale: camera.zoom / 2, offset
    });
    return picture;
  }

  // A PC, its hover card and the collection can ask for the same picture
  // in one frame. Share the request as well as the finished portrait.
  const cache = new Map();
  function printIcon(art) {
    if (!cache.has(art)) {
      cache.set(art, render(art, null, turnOffset(cache.size)).catch(error => {
        console.warn("Using illustrated icon for " + art, error);
        return null;
      }));
    }
    return cache.get(art);
  }
  printIcon.has = art => cache.has(art);
  printIcon.paint = live.paint;
  printIcon.step = live.step;
  let sold = 0;
  printIcon.sale = it => {
    const art = it.w.subject;
    // Allocate before any model load. Two otherwise identical copies in
    // one order turn separately, but each row shares its cart portrait.
    const offset = turnOffset(++sold);
    if (!it.gold && !it.w.copy && !it.item.mods.length && it.item.finish === Recipes.profile(art)?.finish.id) {
      return printIcon(art).then(picture => live.copy(picture, offset));
    }
    return render(art, saleRoll(it), offset).catch(error => {
      console.warn("Using illustrated receipt for " + art, error);
      return null;
    });
  };
  return printIcon;
}

// One small WebGL canvas for the moving portraits, independent of the
// game's framebuffer. Each distinct *visible* print gets one cell, even
// if it appears on several monitors, in the cart and in the open receipt.
// The 2D destinations copy the same frame without per-icon readPixels.
const cell = ICON_SIZE, columns = 6, capacity = columns * columns;
function makePortraitSheet(models) {
  const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  gl.setSize(cell * columns, cell * columns, false);
  const scene = new THREE.Scene();
  lightPrints(scene);
  const camera = new THREE.OrthographicCamera(0, columns, columns, 0, .1, 10);
  camera.position.z = 5;
  const slots = [];
  function createSlot() {
    const paint = printMaterial(), m = new THREE.Group();
    scene.add(m);
    return { m, paint, surface: makePrintSurface(paint) };
  }
  return (pictures, portraits, seconds) => {
    if (gl.getContext().isContextLost()) return;
    for (let start = 0; start < pictures.length; start += capacity) {
      const count = Math.min(pictures.length - start, capacity);
      for (let i = 0; i < count; i++) {
        const slot = slots[i] ||= createSlot();
        const { roll, center, scale, offset } = portraits.get(pictures[start+i]);
        slot.m.visible = true;
        // Reuse the framing measured for the first still, even if another
        // order or a scroll moves this print to a different cell.
        if (slot.roll !== roll) {
          slot.roll = roll;
          dressPortrait(slot, models, roll);
          slot.m.scale.multiplyScalar(scale);
          slot.m.position.set(i % columns + .5 - center.x * scale,
            columns - Math.floor(i / columns) - .5 - center.y * scale,
            (5 - center.z) * scale);
        }
        slot.m.rotation.y = PRINT_YAW + idleTurn(seconds + offset);
        slot.surface.update(seconds);
      }
      for (let i = count; i < slots.length; i++) slots[i].m.visible = false;
      gl.render(scene, camera);
      for (let i = 0; i < count; i++) {
        const dst = pictures[start+i], ctx = dst.getContext("2d");
        ctx.clearRect(0, 0, dst.width, dst.height);
        ctx.drawImage(gl.domElement, (i % columns) * cell, Math.floor(i / columns) * cell,
          cell, cell, 0, 0, dst.width, dst.height);
      }
    }
  };
}

export function makeIconAnimation(createSheet) {
  const portraits = new WeakMap(), sources = new WeakMap(), visible = new Set();
  const motion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  let sheet, observer, time = 0, last = -1;
  const targets = new Map();
  function add(picture, draw) {
    if (!portraits.has(picture)) return;
    if (!targets.has(picture)) targets.set(picture, new Set());
    targets.get(picture).add(draw);
  }
  function blit(canvas, picture) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
  }
  return {
    get time() { return time; },
    register(picture, portrait) { portraits.set(picture, portrait); },
    // A clean reprint reuses the fitted mesh and first frame, without
    // another GPU readback. Only its animated destination is private.
    copy(picture, offset) {
      const portrait = portraits.get(picture);
      if (!portrait) return picture;
      const copy = picture.cloneNode();
      blit(copy, picture);
      portraits.set(copy, { ...portrait, offset });
      return copy;
    },
    // Studio keeps library tiles across tab switches. Track visibility
    // independently of the one-shot observer that loads the mesh packs.
    paint(canvas, picture) {
      blit(canvas, picture);
      if (!portraits.has(picture)) {
        observer?.unobserve(canvas);
        visible.delete(canvas);
        sources.delete(canvas);
        return;
      }
      sources.set(canvas, { picture, draw: () => blit(canvas, picture) });
      observer ||= new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting && sources.has(target)) visible.add(target);
          else visible.delete(target);
        }
      });
      observer.observe(canvas);
    },
    step(seconds, collect) {
      const frame = Math.floor(seconds * 15);
      if (sheet === null || motion?.matches || frame === last) return;
      time = seconds;
      last = frame;
      collect(add);
      for (const canvas of visible) {
        if (!canvas.isConnected) { visible.delete(canvas); continue; }
        const { picture, draw } = sources.get(canvas);
        add(picture, draw);
      }
      if (!targets.size) return;
      try {
        sheet ||= createSheet();
        sheet([...targets.keys()], portraits, time);
      } catch (error) {
        // Keep the rendered stills on devices that can't open another context.
        sheet = null;
        console.warn("Keeping still print portraits", error);
      }
      if (sheet) for (const [picture, draws] of targets) for (const draw of draws) draw(picture);
      targets.clear();
    },
  };
}
