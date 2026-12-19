import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import * as THREE from "../vendor/three.module.min.js";
import { loadMiniatures, preparePrint, printMaterial } from "../js/miniatures.js";
import { finishGeometry } from "../js/finishes.js";
import { frameSaleIcon, saleRoll } from "../js/print-icons.js";
import { PRINT_YAW, TURN_ARC, idleTurn } from "../js/print-motion.js";

const data = readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
const ids = Array.from(vm.runInNewContext(data + "\nMODS.map(m => m.id)"));
const finishes = [undefined, "gilded", "frosted", "charged", "prismatic"];

async function setup(t) {
  t.mock.method(globalThis, "fetch", async url => new Response(readFileSync(url)));
  const models = await loadMiniatures();
  const quad = new THREE.PlaneGeometry(), ink = [], snapshots = [];
  const ctx = { clearRect() {}, fillRect() {}, drawImage(pic) { snapshots.push(pic); } };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  globalThis.Art = { modify(...args) { ink.push(args); } };
  t.after(() => { delete globalThis.Art; delete globalThis.document; });
  const slot = { paint: printMaterial(), m: new THREE.Group(), w: { raw: { width: 256 }, copy: 0 }, pic: {} };
  function print(mods, finish, subject = "diary", pack = models) {
    slot.item = Object.freeze({ mods: Object.freeze(mods), finish });
    slot.w.subject = subject;
    preparePrint(slot, pack, quad, 4921);
    return slot.m.children.filter(m => m.visible);
  }
  return { print, slot, models, quad, ink, snapshots };
}

test("Every roll uses one shared solid and follows the copy's material and rotation", async t => {
  const { print, slot } = await setup(t);
  const shapes = new Set();
  for (const id of ids) {
    const meshes = print([id]);
    assert.equal(meshes.length, 2, id);
    const ornament = meshes[1], geo = ornament.geometry;
    assert.equal(geo.name, "mod_" + id);
    assert.equal(ornament.material, slot.paint);
    assert.equal(slot.flipped, id === "flipped");
    const { position, normal, color, uv } = geo.attributes;
    for (const attr of [position, normal, color, uv]) {
      assert.equal(position.count, attr.count);
      assert.ok(attr.array.every(Number.isFinite));
    }
    assert.ok(geo.index.count > 0 && geo.index.count % 3 === 0);
    assert.ok(geo.index.array.every(i => i < position.count));
    assert.ok(uv.array.every(v => v < 0), "exclude the ornament from projected ink");
    geo.computeBoundingBox();
    const span = geo.boundingBox.getSize(new THREE.Vector3());
    assert.ok(span.x > .12 && span.y > .12 && span.z > .04, id);
    assert.equal(print([id], "prismatic", "vase")[1].geometry, geo);
    shapes.add(geo);
  }
  assert.equal(shapes.size, ids.length);
});

test("Checkout preserves each rolled copy after its belt slot is reused", async t => {
  const { print, slot, models, ink } = await setup(t);
  const photo = { m: new THREE.Group(), paint: printMaterial() };
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 10);
  const v = new THREE.Vector3();
  for (const [i, id] of ids.entries()) {
    const mods = [id, ids[(i + 1) % ids.length]];
    slot.w.copy = 4 * (i + 1);
    slot.gold = i % 2 === 0;
    slot.seed = 4921;
    ink.length = 0;
    const parts = print(mods, finishes[i % finishes.length]).map(m => ({
      geometry: m.geometry, position: m.position.clone(), rotation: m.rotation.clone(),
    }));
    const tint = slot.paint.color.clone(), width = slot.stretch;
    const decal = ink.at(-1)?.slice(1);
    const roll = saleRoll(slot);
    slot.w.copy = slot.seed = 0;
    slot.gold = false;
    print([], undefined, "vase");
    ink.length = 0;
    frameSaleIcon(photo, camera, models, roll);
    assert.equal(photo.m.scale.x, width);
    assert.equal(photo.m.rotation.z, mods.includes("flipped") ? Math.PI : 0);
    assert.deepEqual(photo.paint.color, tint);
    assert.deepEqual(ink.at(-1)?.slice(1), decal);
    assert.equal(slot.m.children[0].geometry, models.get("vase"));
    const visible = photo.m.children.filter(m => m.visible);
    assert.equal(visible.length, parts.length);
    camera.updateMatrixWorld();
    const projected = new THREE.Box3();
    for (const [j, mesh] of visible.entries()) {
      assert.equal(mesh.geometry, parts[j].geometry);
      assert.deepEqual(mesh.position, parts[j].position);
      assert.ok(mesh.rotation.equals(parts[j].rotation));
      const pos = mesh.geometry.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        projected.expandByPoint(v.fromBufferAttribute(pos, k).applyMatrix4(mesh.matrixWorld).project(camera));
      }
    }
    const center = projected.getCenter(v);
    assert.ok(Math.hypot(center.x, center.y) < 1e-5);
    assert.ok(Math.abs(Math.max(projected.max.x, projected.max.y) - .95) < 1e-5);
  }
});

test("The workshop turn keeps raised details in the frame at one fixed size", async t => {
  const { print, slot, models } = await setup(t);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 10);
  const photo = { m: new THREE.Group(), paint: printMaterial() };
  const box = new THREE.Box3(), position = new THREE.Vector3();
  for (const [art, finish, mods] of [
    ["card", undefined, []], ["diary", "charged", ["soggy", "flipped"]],
    ["vase", "gilded", ["haunted", "signed"]]
  ]) {
    print(mods, finish, art);
    const roll = saleRoll(slot);
    let zoom;
    for (let i = 0; i <= 16; i++) {
      const seconds = i * Math.PI / (8 * .92);
      frameSaleIcon(photo, camera, models, roll, seconds);
      zoom ??= camera.zoom;
      assert.equal(camera.zoom, zoom);
      assert.equal(photo.m.rotation.y, PRINT_YAW + idleTurn(seconds));
      if (i === 4 || i === 12) assert.equal(idleTurn(seconds), i === 4 ? TURN_ARC : -TURN_ARC);
      camera.updateMatrixWorld();
      photo.m.updateMatrixWorld();
      box.makeEmpty();
      for (const mesh of photo.m.children) {
        if (mesh.visible) box.expandByObject(mesh, true);
      }
      for (const point of [box.min, box.max]) {
        position.copy(point).project(camera);
        assert.ok(Math.abs(position.x) < .99 && Math.abs(position.y) < .99, art);
      }
    }
  }
});

test("All 66 pairs fit every finish in either order, including inverted prints", async t => {
  const { print, models, slot } = await setup(t);
  for (const finish of finishes) {
    const base = finishGeometry(models.get("diary"), finish);
    for (let i = 0; i < ids.length; i++) for (const other of ids.slice(i + 1)) {
      const pair = [ids[i], other];
      const [body, a, b] = print(pair, finish);
      assert.equal(body.geometry, base);
      assert.deepEqual([a, b].map(m => m.geometry.name).sort(), pair.map(k => "mod_" + k).sort());
      assert.ok(a.position.distanceTo(b.position) > .25, pair.join());
      if (slot.flipped) {
        // The line rotates the whole group by pi. The arrow should end
        // up above the inverted object, never underneath the conveyor.
        assert.equal(a.geometry.name, "mod_flipped");
        assert.ok(a.position.y < -.2);
      }
      const positions = [a.position.clone(), b.position.clone()];
      const reversed = print([other, ids[i]], finish);
      assert.equal(reversed.length, 3);
      assert.deepEqual(reversed.slice(1).map(m => m.position), positions);
    }
    const clean = print([], finish);
    assert.equal(clean.length, 1);
    assert.equal(clean[0].geometry, base);
    assert.equal(slot.paint.map, null);
    assert.equal(slot.flipped, false);
  }
  assert.equal(slot.ornaments.length, 2);
});

test("Slot reuse clears old rolls and a buyer can receive the mesh after an illustration fallback", async t => {
  const { print, slot, quad, ink, snapshots } = await setup(t);
  const paired = print(["signed", "flipped"], "prismatic", "album+painting");
  assert.equal(paired.length, 4);
  assert.deepEqual(ink.at(-1), [slot.ink.image, ["signed", "flipped"], 4921, true]);
  assert.equal(slot.ink.rotation, Math.PI);
  const fallback = print(["soggy", "rare"], "frosted", "card", new Map());
  assert.equal(fallback.length, 1);
  assert.equal(fallback[0].geometry, quad);
  assert.equal(slot.ink.rotation, 0);
  assert.equal(snapshots.at(-1), slot.pic);
  assert.ok(slot.ornaments.every(m => !m.parent));
  const buyer = new THREE.Group();
  buyer.add(slot.m);
  const live = print(["soggy", "rare"], "frosted", "card");
  assert.equal(slot.m.parent, buyer);
  assert.deepEqual(live.map(m => m.geometry.name), ["card", "mod_rare", "mod_soggy"]);
  assert.deepEqual(ink.at(-1)[1], ["soggy"]);
  assert.equal(print(["stolen"]).length, 2);
  assert.equal(slot.paint.map, null);
  assert.equal(print([]).length, 1);
  assert.ok(slot.ornaments.every(m => !m.parent));
});
