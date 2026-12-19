import assert from "node:assert/strict";
import test from "node:test";
import * as T from "../vendor/three.module.min.js";
import { currentPeriod, makePrinterCable } from "../js/printer-cable.js";

test("One plain cord seats in the first PC’s left panel as the floor resizes", () => {
  const root = new T.Group(), machine = new T.Group();
  machine.position.set(50, 0, 6);
  const cable = makePrinterCable(root, new T.BoxGeometry(), machine, 46);
  cable.layout(undefined);
  assert.equal(cable.group.visible, false);

  const [cord, plug] = cable.group.children;
  assert.ok(cord.material.isMeshLambertMaterial);
  for (const [x, fit] of [[216, 66 / 54], [172, .32], [216, 57 / 54]]) {
    const g = new T.Group();
    g.position.set(x, 0, -20 - 14 * fit);
    cable.layout({ fit, g });
    const geometry = cord.geometry, path = geometry.parameters.path;
    assert.equal(path.getPoint(0).x, machine.position.x + 38);
    assert.ok(path.getPoint(1).distanceTo(plug.position) < 1e-9);
    assert.equal(plug.position.x, x - 23 * fit);
    assert.ok(plug.position.y > 0 && plug.position.y < 37 * fit);
    assert.equal(plug.position.z, g.position.z);
    geometry.computeBoundingBox();
    assert.ok(geometry.boundingBox.min.y > 0);
    assert.ok(geometry.boundingBox.max.x < x);
    cable.layout({ fit, g });
    assert.equal(cord.geometry, geometry);
  }
});


function workbench(count) {
  const waves = [];
  const charge = (duration, ambient) => waves.push({ duration, ambient });
  const machine = new T.Group();
  machine.position.set(50, 0, 6);
  const cable = makePrinterCable(new T.Group(), new T.BoxGeometry(), machine, 46, charge);
  const pcs = Array.from({length: count}, () => ({
    g: new T.Group(), k: 1, charge: 0, squash: 0, queue: [], training: false,
  }));
  function resize(fit) {
    pcs.forEach((p, i) => {
      p.x = 216 + 62 * fit * i;
      p.fit = fit;
      p.g.position.set(p.x, 0, -20 - 14 * fit);
    });
    cable.layout(pcs[0], pcs);
  }
  resize(1);
  cable.group.visible = true;
  const pixels = cable.group.children.find(m => m.isInstancedMesh);
  const step = (dt, period) => cable.step(dt, pcs, p => p.training, period);
  return { pcs, pixels, step, cable, resize, waves };
}

test("Phone shelves keep leads on their own row and carry the charge to every PC", () => {
  const { pcs, step, cable, resize } = workbench(4);
  pcs.forEach((p, i) => {
    p.x = 180 + 62 * (i % 2);
    p.g.position.set(p.x, i < 2 ? 20 : 118, -34);
  });
  cable.layout(pcs[0], pcs);
  cable.fire();
  for (let i = 0; i < 45; i++) step(1 / 60);
  const [, plug, , first, hidden, upper] = cable.group.children;
  assert.equal(plug.position.y, 42);
  assert.equal(first.position.y, 42);
  assert.equal(hidden.visible, false);
  assert.equal(upper.position.y, 140);
  assert.ok(pcs.every(p => p.charge > 0));
  resize(1);
  step(1 / 60);
  assert.ok(hidden.visible);
  assert.equal(upper.position.y, 22);
});

test("One install travels from the shredder down the cord and lights each working PC in order", () => {
  const { pcs, pixels, step, cable } = workbench(3);
  step(.4);
  assert.equal(pixels.visible, false);
  assert.ok(cable.fire());
  step(.17);
  const tip = new T.Matrix4();
  const path = cable.group.children[0].geometry.parameters.path;
  const pos = new T.Vector3(), mid = path.getPointAt(.5);
  // Find the core without depending on how many trailing sparks it draws.
  let nearest = Infinity;
  for (let i = 0; i < pixels.count; i++) {
    pixels.getMatrixAt(i, tip);
    nearest = Math.min(nearest, mid.distanceTo(pos.setFromMatrixPosition(tip)));
  }
  assert.ok(nearest < .001);
  assert.deepEqual(pcs.map(p => p.charge), [0,0,0]);
  for (let i = 0; i < 3; i++) {
    step(i ? .13 : .19);
    assert.deepEqual(pcs.map(p => p.charge), pcs.map((p,j) => j <= i ? 1 : 0));
    assert.ok(pcs[i].squash > 0);
    assert.deepEqual(pcs[i].queue, []);
  }
  step(.4);
  assert.equal(pixels.visible, false);
});

test("The wave skips empty cases and never interrupts training or unboxing", () => {
  const { pcs, step, cable } = workbench(5);
  pcs[0].training = true;
  pcs[2].empty = true;
  pcs[4].k = .5;
  cable.fire();
  for (let i = 0; i < 55; i++) step(1/60);
  pcs[4].k = 1;
  step(.05);
  assert.deepEqual(pcs.map(p => p.charge), [0,1,0,1,0]);
});

test("Rapid installs stay bounded through relayout and finish on the last printer", () => {
  const { pcs, pixels, step, cable, resize } = workbench(12);
  let waves = 0;
  for (let i = 0; i < 240; i++) {
    if (cable.fire()) waves++;
    if (i === 40) resize(.38);
    if (i === 85) resize(1.2);
    step(1/60);
    if (pixels.visible) assert.ok(pixels.count <= pixels.instanceMatrix.count);
  }
  assert.ok(waves > 1 && waves < 15);
  for (let i = 0; i < 90; i++) step(1/60);
  assert.ok(pcs.every(p => p.charge));
  assert.equal(pixels.visible, false);
});

test("The first chip starts a continuous current that quickens even after the belt batches output", () => {
  assert.equal(currentPeriod(1), 0);
  const periods = [1.22, 1.44, 2.1, 9.8, 1e5, 1e11, 1e21].map(currentPeriod);
  assert.ok(periods[0] < 1.5 && periods.at(-1) > .35);
  assert.ok(periods.slice(1).every((p, i) => p < periods[i]));

  for (const hz of [15, 60]) {
    for (const period of [periods[0], periods.at(-1)]) {
      const { pixels, step, waves } = workbench(1);
      for (let i = 0; i < hz * 5; i++) {
        step(1/hz, period);
        assert.ok(pixels.visible);
      }
      assert.equal(waves.length, Math.ceil(5 / period));
      assert.ok(waves.every(w => w.ambient && w.duration < period));
    }
  }
});

test("Ambient pulses travel the actual leads, light PCs in sequence and never start a print", () => {
  const { pcs, pixels, step } = workbench(4);
  const period = currentPeriod(1.22), m = new T.Matrix4();
  const lit = [], jumper = new Set();
  for (let i = 0; i < 120; i++) {
    step(1/60, period);
    for (let j = 0; j < pixels.count; j++) {
      pixels.getMatrixAt(j, m);
      const x = m.elements[12];
      for (let k = 1; k < pcs.length; k++) {
        if (x > pcs[k-1].x + 23 && x < pcs[k].x - 23) jumper.add(k);
      }
    }
    for (const pc of pcs) {
      if (pc.charge && !lit.includes(pc)) lit.push(pc);
      assert.ok(pc.charge <= .25);
      assert.equal(pc.squash, 0);
      assert.deepEqual(pc.queue, []);
    }
  }
  assert.deepEqual(lit, pcs);
  assert.deepEqual([...jumper], [1, 2, 3]);
});

test("Power stops when the floor is hidden, all PCs are idle or motion is disabled", () => {
  const { cable, pixels, pcs, step, waves } = workbench(3);
  const period = currentPeriod(9.8);
  cable.group.visible = false;
  step(.05, period);
  cable.group.visible = true;
  pcs[0].training = true;
  pcs[1].empty = true;
  pcs[2].k = .2;
  step(.05, period);
  assert.equal(waves.length, 0);
  pcs[2].k = 1;
  step(.05, period);
  assert.ok(pixels.visible);
  step(.05, 0);
  assert.equal(pixels.visible, false);
  cable.reset();
  assert.equal(waves.length, 1);
});

test("A new purchase preempts the ongoing current and leaves a beat for the big sparks", () => {
  const { cable, step, waves } = workbench(12);
  const period = currentPeriod(1e20);
  step(.04, period);
  assert.equal(cable.fire(), true);
  assert.equal(cable.fire(), false);
  for (let i = 0; i < 9; i++) step(.05, period);
  assert.deepEqual(waves.map(w => w.ambient), [true, false]);
  step(.05, period);
  assert.deepEqual(waves.map(w => w.ambient), [true, false, true]);
});
