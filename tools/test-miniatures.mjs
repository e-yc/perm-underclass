// Read the shipped GLBs through the same loader used by the Three.js line.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import * as T from "../vendor/three.module.min.js";
import { loadMiniatures, dressPrint } from "../js/miniatures.js";
import { finishGeometry } from "../js/finishes.js";
import { loadMeshes, loadVoxel } from "../js/scanner.js";

const art = vm.createContext({});
for (const name of ["data", "recipes", "sprites", "art", "hybrids", "game", "alchemy"]) {
  vm.runInContext(readFileSync(new URL("../js/" + name + ".js", import.meta.url), "utf8"), art);
}
const { Art, HYBRIDS, RECIPES, Recipes } = vm.runInContext("({Art, HYBRIDS, RECIPES, Recipes})", art);
const { FEEDS, DISCOVERIES, blendQuote } = vm.runInContext("({FEEDS, DISCOVERIES, blendQuote})", art);

async function pack(t) {
  t.mock.method(globalThis, "fetch", async url => new Response(readFileSync(url)));
  return loadMiniatures();
}

function checkGeometry(models) {
  for (const [key, geo] of models) {
    const { position, color, normal } = geo.attributes;
    assert.equal(position.count, color.count, key);
    assert.equal(position.count, normal.count, key);
    assert.ok(geo.index.count > 0 && geo.index.count % 3 === 0, key);
    assert.ok(geo.index.array.every(i => i < position.count), key);
    assert.ok(normal.array.every(Number.isFinite), key);
    geo.computeBoundingBox();
    const size = geo.boundingBox.getSize(new T.Vector3());
    assert.ok(Math.abs(Math.max(size.x, size.y) - 1) < .0001 && size.z > .02, key);
    assert.ok(geo.boundingBox.getCenter(new T.Vector3()).length() < .0001, key);
  }
}

test("All source meshes have centered, unit-sized geometry, paint and finite normals", async t => {
  const models = await pack(t);
  for (const key of Art.kinds) assert.ok(models.has(key), key);
  checkGeometry(models);
});

test("All 253 original assemblies remain available in the comparison viewer", async t => {
  const models = await pack(t), paint = new T.MeshLambertMaterial(), group = new T.Group();
  const keys = Object.keys(HYBRIDS);
  assert.equal(keys.length, Art.kinds.length * (Art.kinds.length - 1) / 2);
  for (const pair of keys) {
    for (const key of [pair, pair.replace("+", "&")]) {
      assert.ok(dressPrint(group, paint, models, key, true), key);
      assert.equal(group.children.filter(m => m.visible).length, 2);
      for (const mesh of group.children) {
        const geo = mesh.geometry;
        assert.equal(geo, models.get(geo.name));
        assert.equal(geo.attributes.uv.count, geo.attributes.position.count);
      }
    }
  }
  for (const { edition } of RECIPES.values()) {
    if (!edition) continue;
    const geo = await loadVoxel(new URL("../assets/editions/" + edition + ".glb", import.meta.url));
    models.set(edition, geo);
    assert.ok(dressPrint(group, paint, models, edition, true));
    assert.deepEqual(group.children.filter(m => m.visible).map(m => m.geometry), [geo]);
  }
  assert.equal(dressPrint(group, paint, new Map(), "card", false), false);
});

test("Family Vault has a dedicated mesh and illustration and requires two creations", async t => {
  const models = await pack(t);
  const product = Recipes.get("secret", "mix_album_painting");
  assert.equal(product.art, "vault");
  const png = readFileSync(new URL("../assets/editions/vault.png", import.meta.url));
  assert.equal(png.readUInt32BE(16), 64);
  assert.equal(png.readUInt32BE(20), 64);
  const geo = await loadVoxel(new URL("../assets/editions/vault.glb", import.meta.url));
  // The open door extends farther forward than the width of the safe.
  // Unlike a sheet print, this standalone model is normalized on depth.
  geo.computeBoundingBox();
  const size = geo.boundingBox.getSize(new T.Vector3());
  assert.ok(size.x > .7 && size.y > .7 && Math.abs(size.z - 1) < .0001);
  assert.ok(geo.boundingBox.getCenter(new T.Vector3()).length() < .0001);
  assert.equal(geo.attributes.position.count, geo.attributes.color.count);
  assert.ok(geo.attributes.normal.array.every(Number.isFinite));
  models.set("vault", geo);
  const group = new T.Group();
  assert.ok(dressPrint(group, new T.MeshLambertMaterial(), models, "vault", true));
  assert.deepEqual(group.children.filter(m => m.visible).map(m => m.geometry), [geo]);
});

test("The 24 extended recipes use their own deep Blender meshes, tiles and finishes", async t => {
  await pack(t);
  const items = vm.runInContext("BRANCH_PRINTS", art);
  const models = await loadMeshes(new URL("../assets/editions/branches.glb.gz", import.meta.url));
  const atlas = readFileSync(new URL("../assets/editions/branches.png", import.meta.url));
  assert.equal(atlas.readUInt32BE(16), 512);
  assert.equal(atlas.readUInt32BE(20), 192);
  assert.equal(models.size, 24);
  assert.equal(items.length, models.size);
  checkGeometry(models);
  const paint = new T.MeshLambertMaterial(), group = new T.Group();
  for (const [i, item] of items.entries()) {
    assert.equal(item.tile, i);
    assert.equal(item.pack, "branches");
    assert.equal(Recipes.get(...item.parents), item);
    const geo = models.get(item.art);
    assert.ok(geo, item.name);
    assert.ok(geo.boundingBox.max.z - geo.boundingBox.min.z > .1, item.name);
    assert.ok(geo.attributes.normal.array.some(n => Math.abs(n) > .05 && Math.abs(n) < .95), item.name);
    assert.ok(dressPrint(group, paint, models, item.art, true, Recipes.profile(item.art).finish.id));
    assert.equal(group.children.filter(m => m.visible).length, 1);
  }
});

test("All 300 workshop discoveries have unique 3D geometry and draw as single finished prints", async t => {
  await pack(t);
  const items = vm.runInContext("[...COLLECTION_PRINTS, ...RARE_PRINTS, ...MIDDLE_PRINTS]", art);
  const shapes = new Set(), paint = new T.MeshLambertMaterial(), group = new T.Group();
  for (const name of new Set(items.map(p => p.pack))) {
    const url = new URL("../assets/editions/" + name, import.meta.url);
    const models = await loadMeshes(new URL(url + ".glb.gz"));
    const atlas = readFileSync(new URL(url + ".png"));
    assert.equal(atlas.readUInt32BE(16), 512);
    assert.equal(atlas.readUInt32BE(20), 256);
    assert.equal(models.size, 25);
    checkGeometry(models);
    const rows = items.filter(item => item.pack === name);
    assert.equal(rows.length, models.size);
    for (const [i, item] of rows.entries()) {
      assert.equal(item.tile, i);
      const geo = models.get(item.art);
      assert.ok(geo, item.name);
      assert.ok(geo.boundingBox.max.z - geo.boundingBox.min.z > .1, item.name);
      const hash = createHash("sha256").update(geo.attributes.position.array).digest("hex");
      assert.ok(!shapes.has(hash), item.name);
      shapes.add(hash);
      const finish = Recipes.profile(item.art).finish.id;
      assert.ok(dressPrint(group, paint, models, item.art, true, finish));
      const visible = group.children.filter(m => m.visible);
      assert.equal(visible.length, 1, item.name);
      assert.ok(visible[0].geometry === finishGeometry(geo, finish), item.name);
      assert.ok(visible[0].geometry.hasAttribute("uv"), item.name);
    }
  }
  assert.equal(shapes.size, 300);
});

test("All 253 catalog prints have dedicated meshes and tiles, with 17 reserved for Training Combos", async t => {
  const models = await pack(t), group = new T.Group(), paint = new T.MeshLambertMaterial();
  const packs = new Map(), products = new Set(), titles = new Set(), counts = { 0: 0, 30: 0, 60: 0 };
  for (const [i, a] of FEEDS.entries()) for (const b of FEEDS.slice(i + 1)) {
    const key = [a.feed.art, b.feed.art].sort().join("+");
    const result = DISCOVERIES.get(key);
    const percent = RECIPES.has(key) ? 60 : a.kind === b.kind ? 30 : 0;
    counts[percent]++;
    assert.equal(result.percent, percent, key);
    assert.equal(!!result.pack, percent === 0, key);
    products.add(result.art);
    titles.add(result.name);
    if (result.edition) {
      const file = new URL("../assets/editions/" + result.edition + ".glb", import.meta.url);
      models.set(result.art, await loadVoxel(file));
    } else {
      const sheet = result.pack || "discoveries";
      if (!packs.has(sheet)) {
        const file = new URL("../assets/editions/" + sheet + ".glb.gz", import.meta.url);
        const prints = await loadMeshes(file);
        const png = readFileSync(new URL("../assets/editions/" + sheet + ".png", import.meta.url));
        assert.equal(png.readUInt32BE(16), 512);
        assert.equal(png.readUInt32BE(20), 64 * Math.ceil(prints.size / 8));
        checkGeometry(prints);
        for (const [name, geo] of prints) {
          // A pixel extrusion has only axis-aligned faces. Even the thin
          // records and cards in these packs have curved or chamfered edges.
          assert.ok(geo.attributes.normal.array.some(v => Math.abs(v) > .05 && Math.abs(v) < .95), name);
          models.set(name, geo);
        }
        packs.set(sheet, { prints, tiles: new Set() });
      }
      const { prints, tiles } = packs.get(sheet);
      assert.ok(prints.has(result.art), key);
      tiles.add(result.tile);
    }
    const direct = Recipes.base(result.art);
    if (!direct) {
      assert.equal(percent, 0, key);
      assert.equal(Recipes.get(...Recipes.parents(result.art)), result, key);
      assert.ok(dressPrint(group, paint, models, result.art, true), key);
      assert.deepEqual(group.children.filter(m => m.visible).map(m => m.geometry), [models.get(result.art)], key);
    }
    for (const [incoming, resident] of [[a, b], [b, a]]) {
      const quote = blendQuote(incoming, [resident]);
      assert.equal(quote.product, direct ? result : undefined, key);
      assert.equal(quote.bonus, incoming.fx.self * (percent / 100), key);
      const mix = [incoming.feed.art, resident.feed.art];
      const subject = Art.amalgam(mix);
      assert.equal(Art.copySubject(mix[0], 12345, mix), subject, key);
      assert.ok(dressPrint(group, paint, models, subject, true), key);
      const visible = group.children.filter(m => m.visible);
      assert.equal(visible.length, 1, key);
      assert.equal(subject, direct ? result.art : mix[1], key);
      assert.equal(visible[0].geometry, models.get(subject), key);
      assert.equal(visible[0].geometry.attributes.uv.count, visible[0].geometry.attributes.position.count, key);
    }
  }
  assert.deepEqual(counts, { 0: 204, 30: 18, 60: 31 });
  assert.equal(products.size, 253);
  assert.equal([...products].filter(art => !Recipes.base(art)).length, 17);
  assert.equal(titles.size, 253);
  assert.equal(packs.size, 14);
  assert.equal(packs.get("discoveries").prints.size, 46);
  // Check depth on pieces that are visibly round or open into the Z axis.
  for (const name of ["painting_vase", "bonsai_tape", "album_starter", "statue_voice", "itself_wave"]) {
    const { boundingBox } = models.get("mix_" + name);
    assert.ok(boundingBox.max.z - boundingBox.min.z > .35, name);
  }
  for (const [name, { prints, tiles }] of packs) {
    assert.deepEqual([...tiles].sort((a, b) => a - b), [...Array(prints.size).keys()], name);
  }
});

test("The Blender builders start and end on the intended PixelLab tiles", () => {
  for (const [first, last, start, end, tile] of [
    ["album+card", "game+itself", "discoveries", "discoveries", 45],
    ["card+diary", "itself+tape", "prints1", "prints4", 15],
    ["album+starter", "itself+vase", "prints5", "prints8", 15],
    ["statue+voice", "languages+wave", "prints9", "prints12", 15],
    ["seeds+wave", "itself+seagod", "prints13", "prints13", 11],
  ]) {
    for (const [key, sheet, slot] of [[first, start, 0], [last, end, tile]]) {
      const entry = DISCOVERIES.get(key);
      assert.equal(entry.pack || "discoveries", sheet, key);
      assert.equal(entry.tile, slot, key);
    }
  }
});

test("A printer with more than two sources picks a reproducible pair for each misprint", () => {
  const mix = ["card", "tape", "vase", "diary"];
  const subjects = new Set();
  // Sample across the game’s seed range. The low seeds all share a partner for three choices.
  for (const i of [1, 110000, 220000, 75281049, 999999999]) {
    const pair = Art.copySubject("card", i, mix);
    assert.equal(pair, Art.copySubject("card", i, mix));
    subjects.add(pair);
  }
  assert.deepEqual(subjects, new Set(["mix_card_tape", "mix_card_vase", "mix_card_diary"]));
  assert.equal(Art.amalgam(["card", "tape", "vase"]), "mix_card_vase");
});
