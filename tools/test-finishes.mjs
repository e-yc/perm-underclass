import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "../vendor/three.module.min.js";
import { finishGeometry } from "../js/finishes.js";
import { framePrintIcon, makePrintIcons } from "../js/print-icons.js";
import { preparePrint, printMaterial } from "../js/miniatures.js";
import { loadVoxel } from "../js/scanner.js";

async function edition(t, name) {
  t.mock.method(globalThis, "fetch", async url => new Response(readFileSync(url)));
  return loadVoxel(new URL("../assets/editions/" + name + ".glb", import.meta.url));
}

test("The monitor and Studio share in-flight portraits and the missing-model fallback", async () => {
  const requested = [];
  const portrait = makePrintIcons(null, async art => {
    requested.push(art);
    return null;
  });
  assert.equal(portrait.has("vault"), false);
  const monitor = portrait("vault");
  assert.equal(portrait.has("vault"), true);
  assert.equal(portrait("vault"), monitor);
  assert.equal(await monitor, null);
  assert.equal(portrait("vault"), monitor);
  assert.deepEqual(requested, ["vault"]);
});

test("Studio icons center the belt mesh and fit every tip of its permanent finish", async t => {
  const raw = await edition(t, "vault");
  const mesh = new THREE.Mesh(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 10);
  for (const finish of ["gilded", "frosted", "charged", "prismatic", undefined]) {
    framePrintIcon(mesh, camera, raw, finish);
    assert.equal(mesh.geometry, finishGeometry(raw, finish));
    camera.updateMatrixWorld();
    const points = mesh.geometry.attributes.position;
    const box = new THREE.Box3(), v = new THREE.Vector3();
    for (let i = 0; i < points.count; i++) {
      box.expandByPoint(v.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld).project(camera));
    }
    const center = box.getCenter(v);
    assert.ok(Math.hypot(center.x, center.y) < 1e-5);
    assert.ok(box.min.z > -1 && box.max.z < 1);
    const extent = Math.max(box.max.x, box.max.y);
    assert.ok(extent > .9 && extent < .99);
  }
});

test("Each finish adds a distinct centered solid without altering the shared GLB", async t => {
  const original = await edition(t, "vault");
  const pristine = original.clone();
  assert.equal(finishGeometry(original), original);
  assert.equal(finishGeometry(original, "unknown"), original);
  const prints = new Set();
  for (const id of ["gilded", "frosted", "charged", "prismatic"]) {
    const geo = finishGeometry(original, id);
    assert.equal(finishGeometry(original, id), geo);
    prints.add(geo);
    assert.equal(geo.name, original.name);
    assert.ok(geo.index.count > original.index.count);
    assert.equal(geo.index.count % 3, 0);
    const { position, color, normal, uv } = geo.attributes;
    for (const attr of [position, color, normal, uv]) {
      assert.equal(attr.count, position.count);
      assert.ok(attr.array.every(Number.isFinite));
    }
    assert.ok(geo.index.array.every(i => i < position.count));
    geo.computeBoundingBox();
    const size = geo.boundingBox.getSize(new THREE.Vector3());
    assert.ok(geo.boundingBox.getCenter(new THREE.Vector3()).length() < 1e-5);
    assert.ok(Math.abs(Math.max(...size.toArray()) - 1) < 1e-5);
    assert.ok(position.count > original.attributes.position.count);
    assert.equal(geo.userData.coreCount, original.attributes.position.count);
    // Rolled modifiers attach to the original surface. Its vertices and
    // triangles must stay first even if a permanent finish adds ornaments.
    assert.deepEqual(Array.from(geo.index.array.subarray(0, original.index.count)), Array.from(original.index.array));
    for (let i = geo.userData.coreCount; i < position.count; i++) {
      assert.ok(uv.getX(i) < 0, "projected ink must leave finish accents intact");
      const n = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
      assert.ok(Math.abs(n - 1) < 1e-5, "degenerate facet in " + id);
    }
  }
  assert.equal(prints.size, 4);
  assert.deepEqual(Object.keys(original.attributes), Object.keys(pristine.attributes));
  for (const [name, attr] of Object.entries(original.attributes)) {
    assert.deepEqual(attr.array, pristine.attributes[name].array);
  }
  assert.deepEqual(original.index.array, pristine.index.array);
});

test("All four palettes remain distinct on the body even without the ornaments", async t => {
  const original = await edition(t, "secret");
  const colors = [null, "gilded", "frosted", "charged", "prismatic"]
    .map(id => finishGeometry(original, id).attributes.color);
  const n = original.attributes.position.count;
  for (const [j, b] of colors.entries()) for (const a of colors.slice(0, j)) {
    let difference = 0;
    for (let i = 0; i < n; i++) {
      difference += Math.abs(a.getX(i) - b.getX(i)) + Math.abs(a.getY(i) - b.getY(i)) + Math.abs(a.getZ(i) - b.getZ(i));
    }
    assert.ok(difference / n > .12);
  }
});

test("Belt slot reuses the finished mesh, preserves ink UVs and resets to plain", async t => {
  const original = await edition(t, "secret");
  const coords = new Float32Array(original.attributes.position.count * 2).fill(.42);
  original.setAttribute("uv", new THREE.BufferAttribute(coords, 2));
  const models = new Map([["secret", original]]);
  const item = { finish: "prismatic", mods: ["flipped"] };
  const slot = { item, m: new THREE.Group(), paint: printMaterial(), w: { subject: "secret", copy: 0 } };
  preparePrint(slot, models, null, 0);
  const mesh = slot.m.children[0];
  assert.equal(mesh.geometry, finishGeometry(original, "prismatic"));
  assert.deepEqual(mesh.geometry.attributes.uv.array.subarray(0, coords.length), coords);
  assert.equal(slot.flipped, true);
  slot.item = { mods: [] };
  preparePrint(slot, models, null, 0);
  assert.equal(mesh.geometry, original);
  assert.equal(slot.flipped, false);
});
