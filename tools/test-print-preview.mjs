import assert from "node:assert/strict";
import test from "node:test";
import * as T from "../vendor/three.module.min.js";
import { beltPrintAt, fitTurntable, zoomPrint } from "../js/print-preview.js";

function copy(x, width = 36) {
  const m = new T.Group();
  m.add(new T.Mesh(new T.BoxGeometry(.8, .9, .2)));
  m.scale.setScalar(width);
  m.position.set(x, 128, 0);
  m.updateMatrixWorld();
  return { m, live: true, st: 2 };
}

test("Wheel zoom preserves the detail under the cursor and resets the pan at 100%", () => {
  const camera = new T.OrthographicCamera(-1.5, 1.5, 1, -1, .1, 20);
  camera.position.z = 6;
  const p = new T.Vector3(.72, -.35, 0);
  function projected() {
    camera.updateMatrixWorld();
    return p.clone().project(camera);
  }
  const before = projected();
  zoomPrint(camera, 2, p);
  assert.equal(camera.zoom, 2);
  assert.ok(before.distanceTo(projected()) < 1e-6);
  zoomPrint(camera, 10, p);
  assert.equal(camera.zoom, 5);
  assert.ok(before.distanceTo(projected()) < 1e-6);
  zoomPrint(camera, .01);
  assert.equal(camera.zoom, 1);
  assert.deepEqual(camera.position.toArray().map(Math.abs), [0, 0, 6]);
});

test("A pinch follows its moving midpoint and keeps the print within reach", () => {
  const camera = new T.OrthographicCamera(-1.5, 1.5, 1, -1, .1, 20);
  zoomPrint(camera, 2, { x: 0, y: 0 }, { x: .4, y: -.6 });
  assert.equal(camera.position.x, -.2);
  assert.equal(camera.position.y, .3);
  zoomPrint(camera, 1, { x: 0, y: 0 }, { x: 10, y: -10 });
  assert.equal(camera.position.x, -.75);
  assert.equal(camera.position.y, .5);
});

test("The pointer selects the nearest visible belt copy, never a click, a slide or a sold slot", () => {
  const a = copy(95), b = copy(130);
  const slots = [a, b];
  assert.equal(beltPrintAt(slots, 112, 128), a);
  assert.equal(beltPrintAt(slots, 113, 128), b);
  assert.equal(beltPrintAt(slots, 130, 167), null);
  for (const state of [0, 1, 3, 4, 5, 6]) {
    b.st = state;
    assert.equal(beltPrintAt(slots, 130, 128), null);
  }
  b.st = 2;
  b.m.visible = false;
  assert.equal(beltPrintAt(slots, 130, 128), null);
  a.live = false;
  assert.equal(beltPrintAt(slots, 95, 128), null);
});

test("A visible rolled modifier extends the target even when the belt is small", () => {
  const slot = copy(120, 19);
  const extra = new T.Mesh(new T.BoxGeometry(.2, .34, .25));
  extra.position.set(0, .72, 0);
  slot.m.add(extra);
  slot.m.updateMatrixWorld();
  assert.equal(beltPrintAt([slot], 120, 145), slot);
  extra.visible = false;
  assert.equal(beltPrintAt([slot], 120, 145), null);
});

test("A wide inverted print with two raised details fits throughout a complete turn", () => {
  const model = copy(0, 1).m;
  model.scale.x = 1.12;
  model.rotation.z = Math.PI;
  for (const p of [[.44, .58, .1], [-.35, -.22, .39]]) {
    const extra = new T.Mesh(new T.BoxGeometry(.45, .37, .31));
    extra.position.set(...p);
    model.add(extra);
  }
  const holder = new T.Group();
  holder.add(model);
  const scale = fitTurntable(model);
  assert.ok(scale > .8);
  holder.scale.setScalar(scale);
  for (let i = 0; i <= 72; i++) {
    holder.rotation.set(.22, i * Math.PI / 36, 0);
    holder.updateMatrixWorld();
    const box = new T.Box3().setFromObject(holder, true);
    assert.ok(box.min.x >= -1.5 && box.max.x <= 1.5);
    assert.ok(box.min.y >= -1 && box.max.y <= 1);
  }
});
