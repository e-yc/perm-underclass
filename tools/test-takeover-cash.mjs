import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../vendor/three.module.min.js";
import { makeTakeoverCash } from "../js/takeover-cash.js";
import { takeoverWaves } from "../js/stage-cash.js";

const rows = { bill: 0, stack: 1, bag: 2, gold: 3 };
const rect = { left: 0, top: 38, width: 1280, height: 760 };
const centre = { x: 640, y: 360, w: 648, h: 480 };
const from = { x0: 116, y0: 76 };
const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 20);
camera.position.z = 5;
camera.updateMatrixWorld();

test("Each takeover gets bigger and richer, from bedroom bills to solid gold", () => {
  const bedroom = takeoverWaves(1, false).flat();
  assert.equal(bedroom.filter(k => k === "bill").length, 28);
  assert.deepEqual(bedroom.slice(-2), ["stack", "stack"]);
  assert.deepEqual(takeoverWaves(12, false).flat(), Array(360).fill("gold"));

  let previousCount = 0, richness = 0;
  for (let stage = 1; stage <= 12; stage++) {
    const waves = takeoverWaves(stage, false);
    const desktop = waves.flat(), mobile = takeoverWaves(stage, true).flat();
    const average = desktop.reduce((sum, k) => sum + rows[k], 0) / desktop.length;
    assert.ok(desktop.length > previousCount && average > richness);
    assert.ok(waves[0].length < waves[1].length && waves[1].length < waves[2].length);
    assert.deepEqual(mobile, desktop.filter((_, i) => i % 2 === 0));
    previousCount = desktop.length;
    richness = average;
  }
});

test("Every zoom uses one bounded batch and clears before arrival, including on phones", () => {
  const cash = makeTakeoverCash({}, rows, camera, () => false, assert.fail);
  const geo = cash.mesh.geometry, world = { f: { units: [] } };
  function play(stage, small) {
    cash.start(stage, small);
    const kinds = new Set();
    let peak = 0;
    for (let frame = 0; frame <= 270; frame++) {
      cash.step(frame/270, from, centre, rect, world);
      const n = geo.drawRange.count;
      assert.equal(cash.mesh.visible, n > 0);
      assert.ok(n <= geo.index.count);
      peak = Math.max(peak, n/6);
      for (let i = 0; i < n/6; i++) {
        const uv = geo.attributes.uv;
        kinds.add(Math.round(3 - 4 * uv.getY(i*4)));
        assert.ok(uv.getX(i*4) >= 0 && uv.getX(i*4+1) <= 1);
      }
      if (frame >= 260) assert.equal(n, 0);
    }
    assert.deepEqual(kinds, new Set(takeoverWaves(stage, small).flat().map(k => rows[k])));
    return peak;
  }
  for (let stage = 1; stage <= 12; stage++) {
    const desktop = play(stage, false), mobile = play(stage, true);
    assert.ok(desktop <= 144 && mobile <= 72 && mobile < desktop);
  }
});

test("Only visible plots sparkle, once per landing, even on a frozen or interrupted zoom", () => {
  const world = { globe: true, f: { units: [{ p: [0,.15,-1] }, { p: [0,.15,1] }] } };
  let visible = true, hits = 0;
  const cash = makeTakeoverCash({}, rows, camera, p => visible && p.z > 0, p => {
    assert.equal(p.z, 1);
    hits++;
  });
  const draw = t => cash.step(t, from, centre, rect, world);
  cash.start(12, false);
  for (let i = 0; i <= 80; i++) {
    const previous = hits;
    draw(i/100);
    assert.ok(hits - previous <= 1, "Simultaneous bars share a spark burst");
    const landed = hits;
    draw(i/100);
    assert.equal(hits, landed);
  }
  assert.ok(hits > 0);
  visible = false;
  const before = hits;
  cash.start(12, false);
  assert.equal(cash.mesh.visible, false);
  for (let i = 0; i <= 100; i++) draw(i/100);
  assert.equal(hits, before);
});
