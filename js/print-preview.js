// The production line can advance several prints while someone reads the
// tooltip. Its turntable has a private slot and ink, sharing only mesh data.
import * as THREE from "../vendor/three.module.min.js";
import { preparePrint, printMaterial } from "./miniatures.js";
import { makePrintSurface } from "./print-surface.js";
import { makeParticles } from "./finish-particles.js";
import { makeRollEffects } from "./roll-effects.js";

const bounds = new THREE.Box3();
const vertex = new THREE.Vector3();

// Camera coordinates on the line are CSS pixels, measured from bottom left.
// Test the transforms from the frame on screen, before the next belt step.
export function beltPrintAt(copies, x, y) {
  let best = null, distance = Infinity;
  for (const it of copies) {
    if (!it.live || it.st !== 2 || !it.m.visible) continue;
    const world = it.m.matrixWorld;
    const dx = x - world.elements[12], dy = y - world.elements[13];
    const diameter = world.getMaxScaleOnAxis();
    if (Math.max(Math.abs(dx), Math.abs(dy)) > diameter + 5) continue;
    const score = dx * dx + dy * dy;
    if (score >= distance) continue;
    bounds.makeEmpty();
    for (const mesh of it.m.children) if (mesh.visible) bounds.expandByObject(mesh);
    const pad = Math.max(3, 10 - diameter * .2);
    if (x < bounds.min.x - pad || x > bounds.max.x + pad ||
        y < bounds.min.y - pad || y > bounds.max.y + pad) continue;
    best = it;
    distance = score;
  }
  return best;
}

// Centre the whole print including its raised details. Fit the cylinder
// swept by a full turn once so thin books don't swell when seen edge-on.
const pitch = .22;
export function fitTurntable(model) {
  model.position.set(0, 0, 0);
  model.updateMatrixWorld(true);
  bounds.makeEmpty();
  function visit(fn) {
    for (const mesh of model.children) {
      if (!mesh.visible) continue;
      const p = mesh.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        fn(vertex.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld));
      }
    }
  }
  visit(p => bounds.expandByPoint(p));
  const center = bounds.getCenter(new THREE.Vector3());
  let extent = 0;
  visit(p => {
    p.sub(center);
    const radius = Math.hypot(p.x, p.z);
    extent = Math.max(extent, radius / 1.5, Math.abs(p.y) * Math.cos(pitch) + radius * Math.sin(pitch));
  });
  model.position.copy(center).negate();
  return .94 / Math.max(.01, extent);
}

const maxZoom = 5;
const { clamp } = THREE.MathUtils;

// Points are in the unzoomed camera plane. Keep the detail beneath a wheel
// or pinch stationary, allowing the pinch midpoint to pan across the print.
export function zoomPrint(camera, factor, from = {x: 0, y: 0}, to = from) {
  const before = camera.zoom, zoom = clamp(before * factor, 1, maxZoom);
  const limit = 1 - 1 / zoom;
  const p = camera.position;
  p.x = clamp(p.x + from.x / before - to.x / zoom, -1.5 * limit, 1.5 * limit);
  p.y = clamp(p.y + from.y / before - to.y / zoom, -limit, limit);
  camera.zoom = zoom;
  camera.updateProjectionMatrix();
}

function turntable(canvas, models) {
  const scene = new THREE.Scene(), stage = new THREE.Group();
  const camera = new THREE.OrthographicCamera(-1.5, 1.5, 1, -1, .1, 20);
  camera.position.z = 6;
  const key = new THREE.DirectionalLight(0xfff5df, 1.85);
  key.position.set(-3, 5, 4);
  const rim = new THREE.DirectionalLight(0xd4eaff, 1.1);
  rim.position.set(2, 3, -3);
  scene.add(stage, key, rim, new THREE.HemisphereLight(0xffffff, 0xa5aec2, 1.55));
  const print = { m: new THREE.Group(), paint: printMaterial() };
  print.surface = makePrintSurface(print.paint);
  stage.add(print.m);
  const quad = new THREE.PlaneGeometry();
  let renderer, fit, particles, rolls, seconds;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    // A browser which has exhausted its contexts can still show the sticker.
    const ctx = canvas.getContext("2d");
    return {
      show(it) {
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
        ctx?.drawImage(it.pic, 80, 0, 320, 320);
      },
      get solid() { return false; },
      pin() {}, tick() {}, hide() {},
    };
  }
  function clearEffects() {
    particles?.dispose();
    rolls?.dispose();
    particles = rolls = null;
  }
  function render() {
    print.surface.update(seconds);
    rolls?.update(seconds);
    if (particles) {
      particles.mesh.scale.copy(stage.scale);
      particles.update(seconds);
    }
    renderer.render(scene, camera);
  }
  function dress() {
    clearEffects();
    preparePrint(print, models, quad, print.seed);
    const solid = print.paint.vertexColors;
    print.m.scale.set(print.stretch, 1, 1);
    print.m.rotation.z = print.flipped ? Math.PI : 0;
    // Measure in turntable space with the previous tilt and scale removed.
    stage.rotation.set(0, 0, 0);
    stage.scale.setScalar(1);
    stage.updateMatrixWorld();
    fit = fitTurntable(print.m);
    if (solid) {
      const {finish, mods} = print.item;
      particles = makeParticles(print.m.children[0], finish, mods.includes("soggy"));
      if (particles) {
        scene.add(particles.mesh);
        fit = Math.min(fit, 1.38);
      }
      if (mods.length) {
        // Fit from the actual mounted ornaments before adding transitory
        // particles. Leave headroom for bobbing ghosts and flying coins.
        rolls = makeRollEffects(print);
        print.m.add(rolls.group);
        fit *= .89;
      }
    }
    stage.scale.setScalar(fit);
    stage.rotation.set(solid ? pitch : 0, solid ? -.36 : 0, 0);
    zoomPrint(camera, 1 / camera.zoom);
    render();
  }
  return {
    get solid() { return print.paint.vertexColors; },
    get zoom() { return camera.zoom; },
    hide: clearEffects,
    pin(on) {
      renderer.setSize(on ? 1080 : 480, on ? 720 : 320, false);
      if (on) render();
    },
    rotate(yaw, tilt) {
      stage.rotation.y += yaw;
      stage.rotation.x = clamp(stage.rotation.x + tilt, -Math.PI / 2, Math.PI / 2);
      // A wide print can become much taller when tilted all the way over.
      // Keep the unzoomed silhouette in frame, then apply the user's zoom.
      if (stage.rotation.x !== pitch || tilt) {
        stage.scale.setScalar(fit);
        stage.updateMatrixWorld(true);
        bounds.makeEmpty();
        for (const mesh of print.m.children) {
          if (mesh.isMesh && mesh.visible) bounds.expandByObject(mesh, true);
        }
        const height = Math.max(bounds.max.y, -bounds.min.y);
        if (height > .96) stage.scale.setScalar(fit * .96 / height);
      }
      render();
    },
    magnify(factor, from, to) {
      zoomPrint(camera, factor, from, to);
      render();
    },
    reset() {
      stage.rotation.set(pitch, -.36, 0);
      stage.scale.setScalar(fit);
      this.magnify(1 / camera.zoom);
    },
    show(it) {
      // preparePrint replays the original roll and decal seed, never the RNG.
      print.item = it.item;
      print.w = { subject: it.w.subject, copy: it.w.copy, raw: it.w.raw };
      print.seed = it.seed;
      print.gold = it.gold;
      print.pic = it.pic;
      seconds = it.effectTime ?? 0;
      dress();
      print.pic = null;
    },
    tick(dt, calm, manual) {
      if (!print.paint.vertexColors) {
        if (models.has(print.w.subject)) dress();
        return;
      }
      if (calm) return;
      seconds += dt;
      // A pin hands the camera to the player. The finish keeps moving.
      if (!manual) this.rotate(dt * 1.12, 0);
      else if (particles || rolls) render();
    },
  };
}

export function makePrintPreview(copies, models) {
  const el = id => document.getElementById(id);
  const card = el("printPreview"), rarity = el("printRarity"), tags = el("printModifiers");
  const mods = new Map(MODS.map(m => [m.id, m]));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = card.querySelector("canvas"), pinText = card.querySelector(".print-pin span");
  let view, selected, anchorX, anchorY, gap, dismissed = false, pinned = false, pending = false;
  const fingers = new Map();

  function tag(text, color, loss = false) {
    const li = document.createElement("li");
    li.textContent = text;
    if (color) li.style.setProperty("--finish", color);
    if (loss) li.className = "loss";
    tags.append(li);
  }

  function show(it) {
    selected = it.item;
    const profile = selected.finish && Recipes.profile(selected.print);
    card.style.setProperty("--rarity", profile?.color || "#ffcd6b");
    rarity.classList.toggle("stars", !profile);
    rarity.textContent = profile ? profile.rarity : "★".repeat(selected.stars) + "☆".repeat(5 - selected.stars);
    rarity.setAttribute("aria-label", profile ? profile.rarity : selected.stars + " out of 5 stars");
    el("printMaker").textContent = it.by;
    el("printName").textContent = selected.name;
    el("printPrice").textContent = copyDollars(selected.unitPrice);
    tags.replaceChildren();
    if (profile) tag(finishLabel(profile.finish), profile.finish.color);
    for (const id of selected.mods) {
      const mod = mods.get(id);
      tag(mod.name + " ×" + mod.x, null, mod.x < 1);
    }
    if (!tags.childElementCount) tags.textContent = "No modifiers";
    view ||= turntable(canvas, models);
    view.show(it);
    card.hidden = false;
  }

  function position() {
    const x = anchorX, y = anchorY;
    const w = card.offsetWidth, h = card.offsetHeight;
    const left = THREE.MathUtils.clamp(x - w / 2, 10, innerWidth - w - 10);
    const below = y < h + gap + 10 && innerHeight - y > y;
    const top = below ? y + gap : y - gap - h;
    card.classList.toggle("below", below);
    card.style.left = Math.round(left) + "px";
    card.style.top = Math.round(THREE.MathUtils.clamp(top, 8, innerHeight - h - 8)) + "px";
    card.style.setProperty("--tip", Math.round(THREE.MathUtils.clamp(x - left, 14, w - 14)) + "px");
  }

  function controls() {
    el("printZoom").textContent = Math.round((view.zoom || 1) * 100) + "%";
    el("printOut").disabled = !view.solid || view.zoom <= 1;
    el("printIn").disabled = !view.solid || view.zoom >= maxZoom;
    el("printReset").disabled = !view.solid;
    const pan = view.zoom > 1 && matchMedia("(pointer: fine)").matches;
    el("printHelp").textContent = !view.solid ? "Illustration" : pan ? "Shift-drag to pan" : "Drag to rotate";
  }
  function pin(on) {
    pinned = on;
    card.classList.toggle("pinned", on);
    card.setAttribute("role", on ? "dialog" : "tooltip");
    pinText.textContent = on ? "Pinned" : "Click to pin";
    view.pin(on);
    if (on) {
      controls();
      position();
      card.setAttribute("aria-labelledby", "printName");
      canvas.tabIndex = 0;
      canvas.focus({ preventScroll: true });
    } else {
      fingers.clear();
      canvas.removeAttribute("tabindex");
      card.removeAttribute("aria-labelledby");
    }
  }
  function hide() {
    if (!selected) return;
    card.hidden = true;
    if (pinned) pin(false);
    view.hide();
    pending = false;
    selected = null;
  }
  function dismiss() {
    if (selected) dismissed = true;
    hide();
  }
  el("printClose").onclick = dismiss;
  window.addEventListener("keydown", e => { if (e.key === "Escape") dismiss(); });
  window.addEventListener("resize", () => pinned ? position() : dismiss());
  window.addEventListener("scroll", () => { if (!pinned) dismiss(); }, true);
  window.addEventListener("blur", () => {
    fingers.clear();
    if (!pinned) dismiss();
  });
  document.addEventListener("pointerdown", e => {
    // The scene decides whether a second belt click should switch prints.
    if (pinned && e.target !== el("scene") && !card.contains(e.target)) dismiss();
  }, true);

  function magnify(factor, from, to) {
    if (!pinned || !view.solid) return;
    view.magnify(factor, from, to);
    controls();
  }
  el("printOut").onclick = () => magnify(1 / 1.25);
  el("printIn").onclick = () => magnify(1.25);
  el("printReset").onclick = () => { view.reset(); controls(); };
  canvas.addEventListener("dblclick", () => el("printReset").click());
  canvas.addEventListener("keydown", e => {
    if (!pinned || !view.solid || e.ctrlKey || e.altKey || e.metaKey) return;
    switch (e.key) {
      case "ArrowLeft": view.rotate(-.15, 0); break;
      case "ArrowRight": view.rotate(.15, 0); break;
      case "ArrowUp": view.rotate(0, -.15); break;
      case "ArrowDown": view.rotate(0, .15); break;
      case "+": case "=": magnify(1.25); break;
      case "-": magnify(.8); break;
      case "Home": el("printReset").click(); break;
      default: return;
    }
    e.preventDefault();
  });

  function point(e) {
    const box = canvas.getBoundingClientRect();
    return { x: 3 * (e.clientX - box.left) / box.width - 1.5, y: 1 - 2 * (e.clientY - box.top) / box.height };
  }
  canvas.addEventListener("wheel", e => {
    if (!pinned || !view.solid) return;
    e.preventDefault();
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 240 : 1);
    magnify(Math.exp(-clamp(delta, -240, 240) * (e.ctrlKey ? .012 : .0025)), point(e));
  }, { passive: false });
  canvas.addEventListener("pointerdown", e => {
    if (!pinned || !view.solid || e.button !== 0 || fingers.size >= 2) return;
    fingers.set(e.pointerId, point(e));
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    const prev = fingers.get(e.pointerId);
    if (!prev) return;
    const next = point(e);
    fingers.set(e.pointerId, next);
    if (fingers.size === 2) {
      const [a, b] = fingers.values(), other = a === next ? b : a;
      const span = p => Math.max(.025, Math.hypot(p.x - other.x, p.y - other.y));
      const midpoint = p => ({ x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 });
      magnify(span(next) / span(prev), midpoint(prev), midpoint(next));
    } else if (e.shiftKey && view.zoom > 1) {
      magnify(1, prev, next);
    } else {
      view.rotate((next.x - prev.x) * 2, (prev.y - next.y) * 1.6);
    }
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(event, e => fingers.delete(e.pointerId));
  }

  function resting(x, y) {
    return Math.abs(x - anchorX) < 9 && Math.abs(y - anchorY) < 9;
  }
  function inspect(x, y, rect) {
    if (pinned || pending) return;
    // A stationary cursor must not flip between successive prints. Small
    // movements are allowed while following a print along the conveyor.
    if (resting(x, y) && (dismissed || selected)) return;
    dismissed = false;
    const it = beltPrintAt(copies, x - rect.left, rect.bottom - y);
    if (!it) return hide();
    if (selected !== it.item) show(it);
    anchorX = x;
    anchorY = y;
    const top = rect.bottom - it.m.matrixWorld.elements[13] - it.m.matrixWorld.getMaxScaleOnAxis() * .8;
    gap = Math.max(28, y - top + 14);
    position();
  }
  return {
    get active() { return !!selected; },
    dismiss,
    inspect,
    press(x, y, rect, touch) {
      const wasPinned = pinned;
      if (wasPinned || touch) hide();
      dismissed = false;
      inspect(x, y, rect);
      // Lock the pointer-down snapshot. Even a short tap can outlast the
      // copy under the cursor. An outside click just closes the inspector.
      pending = !!selected;
      return pending || wasPinned;
    },
    release(tap) {
      if (!pending) return;
      pending = false;
      if (tap) pin(true);
      else dismiss();
    },
    leave() {
      if (pinned || pending) return;
      hide();
      dismissed = false;
    },
    tick(dt) {
      if (!selected) return;
      const solid = view.solid;
      view.tick(dt, reduced.matches, pinned || pending);
      if (pinned && solid !== view.solid) controls();
    },
  };
}
