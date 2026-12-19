// Exercise the actual Three scene and clock. Stub only the two painted canvases.
import assert from "node:assert/strict";
import test from "node:test";
import * as T from "../vendor/three.module.min.js";
import { makeBlend } from "../js/blend.js";
import { fusionMotion, orbit, ORBIT_SECONDS } from "../js/fusion-motion.js";
import { makeFusionFX } from "../js/fusion-fx.js";

const impact = .4 + ORBIT_SECONDS;
const match = {partner: "homework", source: "diary", product: "secret", name: "Secret Notes",
  rarity: "Rare", value: "$15", modifier: "Gilded +2%", finish: "gilded", color: "#ffbb50"};

function setup(width = 800) {
  const scene = new T.Scene(), models = new Map();
  for (const name of ["homework", "diary", "secret", "album", "painting", "mix_album_painting"]) {
    const geo = new T.BoxGeometry();
    geo.name = name;
    geo.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(3 * geo.attributes.position.count).fill(1), 3));
    models.set(name, geo);
  }
  const text = [], viewport = { clientWidth: width };
  const context = {
    createRadialGradient: () => ({ addColorStop() {} }), fillRect() {},
    scale() {}, clearRect() { text.length = 0; }, beginPath() {}, roundRect() {}, fill() {}, stroke() {},
    save() {}, translate() {}, restore() {}, measureText: s => ({width: 8 * s.length}),
    fillText(s) { text.push(s); },
  };
  globalThis.document = { createElement: () => ({ getContext: () => context }), getElementById: () => viewport };
  let fx;
  try { fx = makeBlend(scene, models, () => new T.Texture()); }
  finally { delete globalThis.document; }
  function visible() {
    const items = [];
    scene.traverseVisible(m => {
      if (m.isMesh && m.geometry.name) items.push(m);
    });
    return items;
  }
  const monitor = new T.Vector3(width / 2, 186);
  const label = scene.children[0].children.find(m => m.material?.map?.image.width > 256);
  return { fx, monitor, models, visible, viewport, text, label, step: dt => fx.step(dt, monitor, .6, 460) };
}

test("Three accelerating turns hold their radius until the last fraction of a second", () => {
  const p = orbit(-1), q = orbit(ORBIT_SECONDS + 1);
  assert.ok(p.x === -1 && p.y === 0 && p.scale === 1 && p.angle === 0);
  assert.ok(q.x === 0 && q.y === 0 && q.z === 0 && q.scale === 0 && q.angle === 6 * Math.PI);
  let previous = p, speed = 0;
  for (let i = 1; i <= 100; i++) {
    const point = orbit(i * ORBIT_SECONDS / 100);
    const delta = point.angle - previous.angle;
    assert.ok(delta > speed);
    if (i <= 88) {
      assert.ok(Math.abs(Math.hypot(point.x, point.y) - 1) < 1e-6);
      assert.equal(point.scale, 1);
    } else assert.ok(point.scale < previous.scale);
    previous = point;
    speed = delta;
  }
});

test("Rarities change the geometry and timing, then leave no effects for the next print", () => {
  const { mesh, draw } = makeFusionFX();
  const palettes = new Set(), shapes = new Set();
  let previous = 0;
  for (let quality = 1; quality <= 12; quality++) {
    const m = fusionMotion(quality);
    assert.ok(m.orbit > previous);
    previous = m.orbit;
    palettes.add(m.colors.join());
    assert.equal(orbit(0, m).x, -1);
    assert.equal(orbit(m.orbit, m).scale, 0);
    const signature = [];
    for (let i = 0; i < 60; i++) {
      draw(m, m.orbit + (i - 10) * m.linger / 50, 180, 96);
      assert.ok(mesh.count <= mesh.instanceMatrix.count);
      assert.equal(mesh.visible, mesh.count > 0);
      signature.push(mesh.count);
    }
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    assert.ok(mesh.instanceColor.array.every(Number.isFinite));
    shapes.add(signature.join());
    draw(m, m.orbit + m.linger + .01, 180, 96);
    assert.equal(mesh.visible, false);
    assert.equal(mesh.count, 0);
  }
  assert.equal(palettes.size, 12);
  assert.equal(shapes.size, 12);
});

test("Reusing the same PC for all twelve tiers chimes once per impact and lands after the reveal", () => {
  const { fx, step, visible, label } = setup(320);
  let chimes = 0;
  for (let quality = 1; quality <= 12; quality++) {
    const m = fusionMotion(quality);
    fx.start({...match, quality, chime: () => chimes++}, new T.Vector3(48, 90), 36);
    step(.4 + m.orbit - .02);
    assert.equal(visible().length, 2);
    assert.equal(label.visible, false);
    assert.equal(chimes, quality - 1);
    step(.05);
    assert.equal(label.visible, true);
    assert.equal(chimes, quality);
    assert.equal(visible()[0].geometry.name, "secret");
    assert.ok(step(m.linger) < 1);
    assert.equal(step(1.5), 1);
    assert.equal(label.visible, false);
    assert.equal(chimes, quality);
    fx.stop();
  }
});

test("The pair meets, reveals its finish and price once, then lands on the current monitor after resize", () => {
  const { fx, monitor, visible, step, viewport, models, text, label } = setup();
  let chimes = 0;
  const source = models.get("secret");
  models.delete("secret"); // Pack still downloading at pickup.
  fx.start({...match, chime: () => chimes++}, new T.Vector3(53, 80), 37);
  step(.4);
  const pair = visible().sort((a, b) => a.parent.position.x - b.parent.position.x);
  assert.deepEqual(pair.map(m => m.geometry.name), ["homework", "diary"]);
  const separation = () => pair[0].parent.position.distanceTo(pair[1].parent.position);
  const apart = separation();
  models.set("secret", source);
  step(ORBIT_SECONDS - .05);
  assert.ok(separation() < apart / 4);
  assert.equal(chimes, 0);
  assert.equal(label.visible, false);
  assert.deepEqual(text, []);
  step(.051);
  assert.equal(chimes, 1);
  assert.equal(label.visible, true);
  assert.deepEqual(text, ["Secret Notes", "RARE", "Gilded +2%", "$15"]);
  assert.deepEqual(visible().map(m => m.geometry.name), ["secret"]);
  const result = visible()[0];
  assert.notEqual(result.geometry, source);
  assert.equal(models.get("secret"), source);
  assert.ok(result.geometry.index.count > source.index.count);
  viewport.clientWidth = 320;
  monitor.set(80, 63, 0);
  step(1.35);
  assert.ok(result.getWorldPosition(new T.Vector3()).y > label.position.y);
  assert.ok(label.position.x > label.scale.x / 2 && label.position.x + label.scale.x / 2 < 320);
  assert.ok(step(.54) < 1);
  assert.equal(label.visible, false);
  assert.equal(step(.2), 1);
  const { x, y } = result.getWorldPosition(new T.Vector3());
  assert.ok(Math.hypot(x - monitor.x, y - monitor.y) < .01);
  assert.equal(chimes, 1);
  fx.stop();
  assert.equal(visible().length, 0);
});

test("Interruption and illustration fallback leave no stale chime, text or mesh on the next match", () => {
  const { fx, models, visible, step, text, label } = setup();
  const geo = models.get("secret"), pad = new T.Vector3(90, 80);
  fx.start({...match, chime: () => assert.fail("stale chime")}, pad, 35);
  step(impact - .1);
  fx.stop();
  models.delete("secret");
  fx.start(match, pad, 35);
  step(impact + .3);
  assert.equal(visible().length, 0); // The fallback plane is unnamed.
  assert.equal(label.visible, true);
  fx.stop();
  models.set("secret", geo);
  fx.start({partner: "album", source: "painting", product: "mix_album_painting", name: "Family Portrait"}, pad, 35);
  step(.2);
  assert.equal(label.visible, false);
  step(impact);
  assert.deepEqual(visible().map(m => m.geometry.name), ["mix_album_painting"]);
  assert.deepEqual(text, ["Family Portrait"]);
  fx.stop();
  fx.start(match, pad, 35);
  step(impact + .3);
  assert.deepEqual(visible().map(m => m.geometry.name), ["secret"]);
});
