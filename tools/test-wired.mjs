import test from "node:test";
import assert from "node:assert/strict";
import { Matrix4, Vector3, PerspectiveCamera } from "../vendor/three.module.min.js";
import { createFlow } from "../js/system-lab/flow.js";
import { createWired } from "../js/system-lab/wired.js";
import { mounts } from "../js/system-lab/mounts.js";

// Average around a tube ring, excluding the vertex repeated at the UV seam.
function center(geo, t) {
  const { tubularSegments, radialSegments } = geo.parameters;
  const start = t * tubularSegments * (radialSegments + 1);
  const point = new Vector3();
  for (let j = 0; j < radialSegments; j++)
    point.add(new Vector3().fromBufferAttribute(geo.attributes.position, start + j));
  return point.divideScalar(radialSegments);
}

for (const globe of [true, false]) {
  test(
    globe
      ? "The cable seats below the skyline and clears Earth"
      : "A hose runs through the doorway with both ends seated",
    () => {
      const flow = createFlow(true);
      const a = new Vector3(-3, 0.4, 10),
        b = new Vector3(4, 0.7, 10);
      const via = new Vector3(1.2, 0.45, 8.4);
      const route = { from: { p: a, dir: new Vector3(1, 0, 0) }, to: { p: b, dir: new Vector3(-1, 0, 0) }, via };
      const options = {
        power: a,
        water: a,
        chips: b,
        globe,
        radius: 11.6,
        dt: 1 / 60,
        time: 0,
        px: 0.035,
        levels: { power: 1, water: 0.5, chips: 0.2 },
        charges: { power: 0, water: 0.6, chips: 0 },
        routes: { power: route, water: route },
      };
      for (let i = 0; i < 3; i++) {
        b.x += 0.1;
        flow.update(options);
        const hoses = flow.group.children.filter(
          (m) => m.visible && m.geometry?.isBufferGeometry && m.geometry.type === "TubeGeometry",
        );
        assert.equal(hoses.length, 2);
        for (const { geometry } of hoses) {
          assert.ok(center(geometry, 0).distanceTo(a) < 1e-5);
          assert.ok(center(geometry, 1).distanceTo(b) < 1e-5);
          const mid = center(geometry, 0.5);
          assert.ok(globe ? mid.length() > options.radius : mid.distanceTo(via) < 1e-5);
          assert.ok(geometry.attributes.normal.array.every(Number.isFinite));
        }
      }
    },
  );
}

test("A new generator cannot displace the one being used mid-purchase", () => {
  const camera = new PerspectiveCamera(35, 1.6, 0.1, 200);
  camera.position.set(0, 0, 34);
  camera.updateMatrixWorld();
  const locate = mounts({ camera, moon: { visible: false }, liftAt: () => 0 });
  const area = { left: 0, right: 960, top: 0, bottom: 600, cx: 480, cy: 300, small: false, reserved: [] };
  const env = { cw: 960, ch: 600 };
  const taps = [{ p: new Vector3(0, 2, 10), active: true }];
  const cur = {
    globe: true,
    stage: 10,
    g: { scale: new Vector3(1, 1, 1) },
    f: { n: 0, k: 0, outlets: (k) => (k === "power" ? taps : [{ p: new Vector3(5, 0, 9), active: true }]) },
  };
  const original = locate(cur, env, area, false);
  assert.equal(original.power.id, "tap0");
  taps.push({ p: new Vector3(-4, 1, 9.5), active: true });
  const locked = locate(cur, env, area, true);
  assert.deepEqual(locked.power.p, original.power.p);
  const released = locate(cur, env, area, false);
  assert.equal(released.power.id, "tap1");
});

test("Wired reads the live rack transform, glass and switch without moving any of them", () => {
  const camera = new PerspectiveCamera(35, 1.6, 0.1, 200);
  camera.position.set(0, 4, 22);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld();
  const wired = createWired({ camera, moon: { visible: false }, liftAt: () => 0 });
  const area = { left: 0, right: 960, top: 0, bottom: 600, cx: 480, cy: 300, small: false, reserved: [] };
  const env = { cw: 960, ch: 600 };
  const jug = new Matrix4().makeScale(0.65, 0.9, 0.65).setPosition(-0.1, 0.85, 0);
  const tap = [0, 3.4, 0];
  const power = {
    active: true,
    frame: new Matrix4().makeTranslation(-4, 0, 0),
    p: new Vector3(-4, 3.4, 0),
    site: {
      tap,
      parts: [{ p: [0, 1, 0.1], c: "led", L: new Matrix4().makeScale(0.15, 0.13, 0.05).setPosition(0, 1, 0.1) }],
    },
  };
  const water = {
    active: true,
    frame: new Matrix4().makeTranslation(4, 0, 0),
    p: new Vector3(4, 1.35, 0),
    site: { parts: [{ c: "glass", L: jug }] },
  };
  const rack = new Matrix4().makeScale(0.95, 2.3, 0.95).setPosition(0, 1.15, 0);
  const f = {
    n: 2,
    k: 1,
    stage: 1,
    units: [
      { p: [0, 0, 0], s: [0.95, 2.3, 0.95] },
      { p: [0, 0, 5], s: [0.95, 2.3, 0.95] },
    ],
    rack: () => true,
    rackFrame: (i, out) => out.copy(rack),
    outlets: (kind) => [kind === "power" ? power : water],
  };
  const scale = new Vector3(1.01, 0.98, 1.01);
  const cur = { stage: 1, f, globe: false, g: { scale } };
  const before = power.frame.clone();
  for (const hop of [0, 0.12, 0]) {
    rack.setPosition(0, 1.15 + hop, 0);
    const { sites, positions } = wired.pose(cur, env, area, false);
    assert.equal(sites.chips.id, 0);
    assert.equal(sites.chips.type, "rack");
    assert.equal(sites.water.type, "tank");
    assert.equal(sites.power.type, "plant");
    assert.ok(sites.chips.jack.distanceTo(new Vector3(0, 2.3 + hop, 0).multiply(scale)) < 1e-6);
    assert.ok(sites.water.jack.distanceTo(new Vector3(3.9, 0.85 + 0.9 * 0.48, 0).multiply(scale)) < 1e-6);
    assert.deepEqual(power.frame, before);
    for (const [k, site] of Object.entries(sites)) {
      const screen = site.p.clone().project(camera),
        b = positions[k];
      assert.ok(Math.abs(b.x - (1 + screen.x) * 480) <= b.w / 2 && Math.abs(b.y - (1 - screen.y) * 300) <= b.h / 2);
    }
    wired.update(
      {
        power: sites.power.p,
        water: sites.water.p,
        chips: sites.chips.p,
        levels: { chips: 0.35, water: 0.6, power: 1 },
        charges: { chips: 0.5, water: 0, power: 0 },
        time: 2,
        dt: 1 / 60,
        chipCount: 14,
        stage: 1,
        scale,
      },
      sites,
    );
    const hoses = [];
    wired.group.traverse((m) => {
      if (m.geometry?.type === "TubeGeometry") hoses.push(m.geometry);
      if (m.isInstancedMesh)
        assert.ok(m.count <= m.instanceMatrix.count && m.instanceMatrix.array.every(Number.isFinite));
    });
    assert.equal(hoses.length, 2);
    for (const [i, kind] of ["power", "water"].entries()) {
      assert.ok(center(hoses[i], 0).distanceTo(sites[kind].jack) < 1e-5);
      const end = center(hoses[i], 1).applyMatrix4(sites.chips.frame.clone().invert());
      assert.ok(Math.abs(end.x) <= 0.5 && Math.abs(end.y - 0.49) < 1e-5 && Math.abs(end.z) <= 0.5);
    }
  }
});
