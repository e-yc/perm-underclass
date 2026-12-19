// Run with node --test tools/test-stage-events.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import * as THREE from "../vendor/three.module.min.js";
import { makeEventProps } from "../js/event-props.js";

const script = name => readFileSync(new URL(`../js/${name}.js`, import.meta.url), "utf8");
const { STAGES, SURGES } = runInNewContext(script("data") + "\n({ STAGES, SURGES })");

test("Every territory has its own visitor, action and reaction", () => {
  assert.equal(SURGES.length, STAGES.length);
  for (const key of ["name", "prompt", "fx"]) {
    assert.equal(new Set(SURGES.map(e => e[key])).size, STAGES.length);
  }
  for (const event of SURGES) assert.match(event.prompt, /^Click /);
});

function setup() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .1, 300);
  camera.position.set(0, 30, 100);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const values = {};
  const button = {
    hidden: false, dataset: {}, matches: () => false,
    style: { setProperty: (key, val) => { values[key] = parseFloat(val); } },
  };
  const props = makeEventProps(scene, button);
  const env = { cw: 390, ch: 420, inset: { l: 0, t: 62, r: 0, b: 0 }, stage: 0, zt: 1 };
  const frame = (still = false) => props.step(.1, env, 105, camera, still);
  return { button, props, scene, env, values, frame };
}

test("Visitors stay on their tap targets and release their batches at expiry", () => {
  const { button, props, scene, env, values, frame } = setup();
  for (let i = 0; i < STAGES.length; i++) {
    button.hidden = false;
    env.stage = i;
    button.dataset.stage = String(i);
    frame(true);
    assert.equal(scene.children.length, 1);
    const model = scene.children[0];
    assert.equal(model.position.x, values["--event-x"]);
    assert.equal(env.ch - model.position.y, values["--event-y"]);
    const radius = values["--size"] / 2;
    assert.ok(radius >= 30);
    assert.ok(model.position.x >= 85 && model.position.x <= env.cw - 85);
    assert.ok(model.position.y - radius > 105);
    assert.ok(env.ch - model.position.y - radius >= env.inset.t + 70);
    const meshes = [];
    model.traverse(node => { if (node.isMesh) meshes.push(node); });
    assert.ok(meshes.length > 1 && meshes.length <= 8, STAGES[i].name);
    assert.ok(meshes.every(mesh => mesh.isInstancedMesh));
    const before = new THREE.Box3().setFromObject(model);
    props.hit();
    frame();
    const after = new THREE.Box3().setFromObject(model);
    assert.ok(!after.isEmpty() && Number.isFinite(after.getSize(new THREE.Vector3()).length()));
    assert.ok(!after.equals(before));
    let released = 0;
    for (const mesh of meshes) mesh.addEventListener("dispose", () => released++);
    button.hidden = true;
    frame();
    assert.equal(released, meshes.length);
    assert.equal(scene.children.length, 0);
  }
});

test("A visitor never carries over into the next stage's zoom", () => {
  const { button, scene, env, frame } = setup();
  button.dataset.stage = "0";
  frame();
  env.stage = 1;
  frame();
  assert.equal(scene.children.length, 0);
  button.dataset.stage = "1";
  env.zt = .4;
  frame();
  assert.equal(scene.children.length, 0);
  env.zt = 1;
  frame();
  assert.equal(scene.children.length, 1);
});

test("A surge multiplies manual payout once and leaves automatic sales alone", () => {
  const game = ["data", "exchange", "recipes", "game", "alchemy"].map(script).join("\n");
  runInNewContext(game + `
    G = newState();
    feedRookieCard();
    G.gpus = 5;
    G.slots = 1;
    recalc();
    const income = moneyRate(), manual = clickValue(), copies = clickCopies();
    assert.ok(income > 0 && manual > 0);
    BOOST = SURGE_MULT;
    assert.equal(click(), manual * 10);
    assert.equal(G.money, manual * 10);
    assert.equal(G.clicks, 1);
    assert.equal(moneyRate(), income);
    assert.ok(Math.abs(clickCopies() - copies) < 1e-9);
  `, { assert });
});
