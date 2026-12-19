import assert from "node:assert/strict";
import test from "node:test";
import * as T from "../vendor/three.module.min.js";
import { finishGeometry } from "../js/finishes.js";
import { preparePrint, printMaterial } from "../js/miniatures.js";
import { makePrintSurface } from "../js/print-surface.js";
import { makeIconAnimation } from "../js/print-icons.js";
import { idleTurn, turnOffset } from "../js/print-motion.js";
import { makeParticles } from "../js/finish-particles.js";
import { makeRollEffects } from "../js/roll-effects.js";

function shape() {
  const geo = new T.BoxGeometry(.8, .85, .35);
  const rgb = new Float32Array(geo.attributes.position.count * 3).fill(.5);
  geo.setAttribute("color",new T.BufferAttribute(rgb,3));
  return geo;
}

test("A reused material retains projected ink and resets both the finish and any extra roll", () => {
  const paint = printMaterial(), surface = makePrintSurface(paint);
  const program = paint.customProgramCacheKey();
  const shader = { ...T.ShaderLib.lambert, uniforms: {} };
  paint.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/vec4 ink = texture2D/);
  assert.match(shader.fragmentShader,/finishInk\(coat/);
  assert.notEqual(program,makePlainKey());
  function makePlainKey() {
    const plain = new T.MeshLambertMaterial();
    makePrintSurface(plain);
    return plain.customProgramCacheKey();
  }
  const u = shader.uniforms;
  surface.set("charged",["soggy","haunted"]);
  assert.equal(surface.active, true);
  surface.update(3);
  assert.equal(u.clockFX.value,3);
  assert.equal(u.paired.value,true);
  assert.deepEqual(u.inkFX.value,[0,1,1,0]);
  surface.set(undefined, ["burnt"]);
  assert.equal(surface.active, true);
  assert.equal(u.finishFX.value,-1);
  assert.deepEqual(u.inkFX.value,[1,0,0,0]);
  assert.equal(u.animateFX.value,true);
  assert.equal(u.paired.value,false);
  surface.set();
  assert.equal(surface.active, false);
  assert.equal(u.animateFX.value,false);
  assert.deepEqual(u.inkFX.value,[0,0,0,0]);
  assert.equal(paint.customProgramCacheKey(),program);
});

test("Plain and finished prints share a render pass while checkout retains each copy's ink", () => {
  const monitor = {}, sale = {}, plain = {}, fallback = {};
  const frames = [], displays = [];
  const live = makeIconAnimation(() => (pictures, rolls, time) => {
    frames.push(pictures.map(picture => rolls.get(picture)));
    for (const picture of pictures) picture.frame = time;
  });
  const original = { finish: "charged" }, burnt = { ...original, mods: ["burnt"] };
  live.register(monitor, original);
  live.register(sale, burnt);
  live.register(plain, {});
  const crt = p => displays.push(["pc", p.frame]);
  function collect(add) {
    add(monitor, crt);
    add(monitor, crt);
    add(sale, p => displays.push(["cart", p.frame]));
    add(sale, p => displays.push(["receipt", p.frame]));
    add(plain, p => displays.push(["source", p.frame]));
    add(fallback, () => assert.fail("illustrated fallback should stay still"));
  }
  live.step(1, collect);
  live.step(1.01, collect);
  live.step(2, () => {});
  assert.deepEqual(frames, [[original, burnt, {}]]);
  assert.deepEqual(displays, [["pc", 1], ["cart", 1], ["receipt", 1], ["source", 1]]);
});

test("Duplicate clean prints keep separate turns shared by their cart and receipt rows", () => {
  const ctx = { clearRect() {}, drawImage() {} };
  const source = { cloneNode: () => ({ getContext: () => ctx }) };
  const live = makeIconAnimation(() => (pictures, portraits, time) => {
    for (const picture of pictures) {
      picture.yaw = idleTurn(time + portraits.get(picture).offset);
    }
  });
  live.register(source, { offset: turnOffset(0) });
  const copies = Array.from({ length: 8 }, (_, i) => live.copy(source, turnOffset(i + 1)));
  const cart = [], receipt = [];
  for (const time of [1, 2, 3]) {
    live.step(time, add => {
      // The same prints can move between sheet cells as other views open.
      if (time === 2) add(source, () => {});
      copies.forEach((copy, i) => {
        add(copy, picture => { cart[i] = picture.yaw; });
        add(copy, picture => { receipt[i] = picture.yaw; });
      });
    });
    assert.deepEqual(cart, receipt);
    assert.equal(new Set(cart).size, copies.length);
    assert.deepEqual(cart, copies.map((_, i) => idleTurn(time + turnOffset(i + 1))));
  }
  assert.equal(live.copy(null, 0), null);
});

test("Studio only animates visible tiles and honors changes to reduced motion", t => {
  let notify;
  const motion = { matches: false };
  globalThis.matchMedia = () => motion;
  globalThis.IntersectionObserver = class {
    constructor(cb) { notify = cb; }
    observe() {}
    unobserve() {}
  };
  t.after(() => {
    delete globalThis.matchMedia;
    delete globalThis.IntersectionObserver;
  });
  let draws = 0, paints = 0;
  const ctx = { clearRect() {}, drawImage() { paints++; } };
  const target = { isConnected: true, getContext: () => ctx };
  const live = makeIconAnimation(() => () => draws++);
  const picture = {};
  live.register(picture, { finish: "frosted" });
  live.paint(target, picture);
  const step = time => live.step(time, () => {});
  step(1);
  notify([{ target, isIntersecting: true }]);
  motion.matches = true;
  step(2);
  assert.deepEqual([draws, paints], [0, 1]);
  motion.matches = false;
  step(3);
  notify([{ target, isIntersecting: false }]);
  step(4);
  assert.deepEqual([draws, paints], [1, 2]);
  notify([{ target, isIntersecting: true }]);
  step(5);
  target.isConnected = false;
  step(6);
  assert.deepEqual([draws, paints], [2, 3]);
});

test("Finish particles stay in local print space at the combo's collision and monitor scales", () => {
  const raw = shape();
  const scene = new T.Scene(), stage = new T.Group();
  stage.position.set(40,30,1200);
  scene.add(stage);
  assert.equal(makeParticles(new T.Mesh(raw),"charged"),null);
  for (const finish of ["frosted","gilded","charged","prismatic"]) {
    const body = new T.Mesh(finishGeometry(raw,finish));
    body.rotation.set(.2,-.7,.1);
    const fx = makeParticles(body,finish,true);
    stage.add(body,fx.mesh);
    let reference;
    for (const scale of [0,1,113,17]) {
      body.position.set(418*scale,235,20);
      body.scale.setScalar(scale);
      fx.mesh.position.copy(body.position);
      fx.mesh.scale.copy(body.scale);
      fx.update(.68);
      if (!scale) {
        assert.equal(fx.mesh.count,0);
        continue;
      }
      assert.ok(fx.mesh.count > 0 && fx.mesh.count <= fx.mesh.instanceMatrix.count);
      const matrices = fx.mesh.instanceMatrix.array.slice(0,16*fx.mesh.count);
      assert.ok(matrices.every(Number.isFinite));
      if (!reference) reference = matrices;
      assert.ok(reference.every((v,i)=>Math.abs(v-matrices[i]) < 1e-5),finish);
    }
    fx.dispose();
    assert.equal(fx.mesh.parent,null);
    stage.remove(body);
  }
});

test("The hover slot animates a private copy and detaches all effects before dressing the next print", () => {
  const models = new Map([["secret",shape()]]);
  function slot() {
    const p = {m:new T.Group(), paint:printMaterial(), w:{subject:"secret"},
      item:{finish:"charged",mods:["haunted","rare"]}};
    preparePrint(p,models,null,42);
    return p;
  }
  const belt = slot(), preview = slot();
  const original = belt.ornaments[0].position.clone();
  const fx = makeRollEffects(preview);
  preview.m.add(fx.group);
  fx.update(1.1);
  assert.ok(original.equals(belt.ornaments[0].position));
  assert.ok(!original.equals(preview.ornaments[0].position));
  fx.dispose();
  assert.ok(original.equals(preview.ornaments[0].position));
  preview.item = {mods:[]};
  preparePrint(preview,models,null,0);
  assert.equal(preview.m.children.length,1);
  assert.equal(preview.m.children[0].geometry,models.get("secret"));
});
