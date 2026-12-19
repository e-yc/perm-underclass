import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Vector3 } from "../vendor/three.module.min.js";
import { loadMeshes } from "../js/scanner.js";

function checkedBounds(models) {
  return function bounds(name) {
    const geo = models.get(name);
    assert.ok(geo, name);
    const { index, attributes: { position, normal, color } } = geo;
    assert.ok(index.itemSize === 1 && index.count > 0 && index.count % 3 === 0, name);
    assert.ok(index.array.every(i => Number.isInteger(i) && i >= 0 && i < position.count), name);
    assert.ok(position.itemSize === 3 && normal.itemSize === 3 && [3, 4].includes(color.itemSize), name);
    for (const attr of [position, normal, color]) {
      assert.equal(attr.count, position.count, name);
      assert.ok(attr.array.every(Number.isFinite), name);
    }
    geo.computeBoundingBox();
    const size = geo.boundingBox.getSize(new Vector3());
    assert.ok(Math.min(size.x, size.y, size.z) > 1, name + " must have depth on every axis");
    return geo.boundingBox;
  };
}

test("All 16 buyer heads and coats fit the same face and hand anchors", async t => {
  t.mock.method(globalThis, "fetch", async url => new Response(readFileSync(url)));
  const models = await loadMeshes(new URL("../assets/buyers.glb.gz", import.meta.url));
  assert.equal(models.size, 32);
  const bounds = checkedBounds(models);
  for (let i = 0; i < 16; i++) {
    const head = bounds("head" + i), coat = bounds("coat" + i);
    const size = head.getSize(new Vector3());
    assert.ok(size.x >= 22 && size.x <= 48 && size.y >= 20 && size.y <= 48, "head" + i);
    // Heads rotate around the eyes. Coats stay in the body's coordinate space.
    assert.ok(head.min.y < -6 && head.max.y > 6 && head.min.z < 0 && head.max.z >= 9, "face" + i);
    assert.ok(coat.min.y >= 15 && coat.min.y <= 25 && coat.max.y >= 37 && coat.max.y <= 46, "coat" + i);
    assert.ok(coat.min.x < 0 && coat.max.x > 0 && coat.min.z < 0 && coat.max.z > 0, "torso" + i);
    assert.ok(coat.max.z < 14, "coat" + i + " must clear the grip in front of the chest");
  }
});

test("All four cash props fit the hand and have 20 transparent flight frames each", async t => {
  t.mock.method(globalThis, "fetch", async url => new Response(readFileSync(url)));
  const models = await loadMeshes(new URL("../assets/cash.glb.gz", import.meta.url));
  const kinds = ["bill", "stack", "bag", "gold"];
  assert.equal(models.size, kinds.length);
  const bounds = checkedBounds(models);
  for (const kind of kinds) {
    const box = bounds(kind);
    assert.ok(box.getCenter(new Vector3()).length() < 1, kind + " rotates about the grip");
    const geometry = models.get(kind);
    geometry.computeBoundingSphere();
    const { center, radius } = geometry.boundingSphere;
    assert.ok(radius + center.length() < 15, kind + " fits the frame at every angle");
    assert.ok(geometry.index.count / 3 < 600, kind + " triangle budget");
  }
  assert.ok(bounds("stack").max.y > bounds("bill").max.y + 3);
  const sheet = readFileSync(new URL("../assets/cash.webp", import.meta.url));
  assert.equal(sheet.toString("ascii", 8, 16), "WEBPVP8X");
  assert.equal(sheet.readUInt32LE(4) + 8, sheet.length);
  assert.ok(sheet[20] & 0x10, "frame background must be transparent");
  assert.equal(sheet.readUIntLE(24, 3) + 1, 20 * 64);
  assert.equal(sheet.readUIntLE(27, 3) + 1, kinds.length * 64);
});
