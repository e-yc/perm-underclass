import assert from "node:assert/strict";
import test from "node:test";
import { WATER_WORKS } from "../js/kits.js";
import { intakeRoute, makeWaterFlow, waterSpeed } from "../js/water-flow.js";

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} should equal ${b}`);

test("Every water level accelerates circulation with a readable limit", () => {
  assert.ok(waterSpeed(0) > 0);
  for (let level = 1; level < 100; level++) {
    assert.ok(waterSpeed(level) > waterSpeed(level - 1));
    assert.ok(waterSpeed(level) < 3);
  }
});

test("An upgrade accelerates the same stream and adds a single brighter wave", () => {
  const flow = makeWaterFlow();
  flow.set(true, 2); // opened an existing save
  const before = flow.step(.25, true);
  assert.equal(flow.burst, 1);
  flow.set(true, 3);
  assert.equal(flow.burst, 0);
  close(flow.step(.1, true), before + .1 * waterSpeed(3));
  flow.set(true, 3); // quote refresh
  assert.ok(flow.burst > 0);
  flow.step(.6, true);
  assert.equal(flow.burst, 1);
});

test("Flow is continuous at different frame rates and stops with idle printers or reduced motion", () => {
  for (const fps of [15, 30, 60]) {
    const flow = makeWaterFlow();
    assert.equal(flow.step(.1, true), null);
    flow.set(true, 0);
    for (let i = 1; i <= 7 * fps; i++) close(flow.step(1 / fps, true), i / fps * waterSpeed(0) % 1);
    flow.set(true, 1);
    assert.equal(flow.step(.05, false), null);
    assert.equal(flow.burst, 1);
    flow.set(false, 1);
    assert.equal(flow.step(.05, true), null);
  }
});

test("Intake bands follow actual hose lengths into the outlet without lighting structural pipes", () => {
  for (let stage = 1; stage <= 12; stage++) {
    const t = [2, 1, 4];
    const parts = WATER_WORKS[stage]({ wx: 5, wy: 0, lift: .5, via: 3, to: [7, 1, 2], t });
    assert.ok(parts.some(p => p.b === t));
    // Match the cylinder height assigned by kits() for each angled pipe.
    for (const p of parts) if (p.a) p.s = [p.t, Math.hypot(...p.a.map((x, i) => p.b[i] - x)), p.t];
    const route = intakeRoute(parts);
    if (stage === 10) { assert.equal(route.length, 0); continue; } // ice melts on site
    assert.ok(route.length >= 2);
    const scale = (route[0].end - route[0].start) / route[0].part.s[1];
    assert.ok(scale > 0);
    for (const [i, {part, start, end}] of route.entries()) {
      assert.equal(part.g, "cyl");
      assert.equal(part.intake, stage <= 8 ? -1 : 1);
      close(end - start, part.s[1] * scale);
      if (i) close(start, route[i - 1].end);
    }
    close(route.at(-1).end, 0);
    if (stage === 12) assert.equal(route.length, 3); // excludes the derrick
  }
});
