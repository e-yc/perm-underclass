// Geometry checks use the bundled Three.js without a canvas or a GPU.
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../vendor/three.module.min.js";
import { diorama, makeOpening, openingBounds, showParts } from "../js/diorama.js";

function lot() {
  const g = new T.Group(), ctx = new T.Group();
  const kit = { wavy: material => material, skyNow: new T.Color("#e3ecee") };
  const shapes = diorama(g, ctx, 2, { hx: 13, band: 27 }, kit);
  return { g, ctx, ...shapes };
}

test("The County spotlight expands from Town's off-centre slot without dimming its four corners", () => {
  const town = [88, 21, 88], slot = { p: [-36, .47, 27], k: 24.9 / 88 };
  const county = new T.Vector4(0, 0, 58.5, 58.5);
  const edges = t => {
    const {x, y, z, w} = openingBounds(slot, town, county, t);
    return [x - z, x + z, y - w, y + w];
  };
  assert.deepEqual(edges(0), [-48.45, -23.55, 14.55, 39.45]);
  assert.deepEqual(edges(1), [-58.5, 58.5, -58.5, 58.5]);
  let last = edges(0);
  for (let i = 1; i <= 40; i++) {
    const next = edges(i / 40);
    assert.ok(next[0] < last[0] && next[1] > last[1] && next[2] < last[2] && next[3] > last[3]);
    last = next;
  }
});

test("Ground and houses share the opening mask and release it before the conveyor pass", () => {
  const {g, ctx, box, finish} = lot();
  box(0, 0, 0, 52, .1, 26, "#88aa55");
  finish();
  const house = new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial());
  g.add(house);
  const opening = makeOpening(new T.Color("#e3ecee"));
  const child = { g: new T.Group(), ctx: new T.Group(), foot: [26, 9, 26] };
  child.ctx.userData.band = 27;
  const step = opening.start({g, ctx, child, slot: {p: [-13, 0, 0], k: 1}, foot: [52, 9, 26]});
  const shaders = g.children.map(m => {
    const sh = { ...T.ShaderLib.lambert, uniforms: {} };
    m.material.onBeforeCompile(sh);
    return sh.uniforms;
  });
  const [ground, walls] = shaders;
  assert.equal(ground.openingLot, walls.openingLot);
  step(0, 1);
  assert.deepEqual(ground.openingLot.value.toArray(), [-13, 0, 13, 13]);
  assert.equal(walls.openingBand.value, 27);
  step(.5, 1);
  assert.deepEqual(walls.openingLot.value.toArray(), [-6.5, 0, 19.5, 13]);
  step(1, 1);
  assert.deepEqual(ground.openingLot.value.toArray(), [0, 0, 26, 13]);
  opening.stop();
  assert.equal(walls.openingBand.value, 0);
  assert.equal(ground.openingBand.value, 0);
});

test("Solar panels replace the roof only and conversions stay local to one lot", () => {
  const { plot, box, finish } = lot();
  const a = {}, b = {};
  for (const [unit, x] of [[a, -5], [b, 5]]) {
    plot(unit);
    box(x, 0, 0, 6, 4, 6, "#eeeeee");
    plot(unit, "roof");
    box(x, 4, 0, 7, 1, 7, "#cc5544");
  }
  finish();
  const visible = unit => unit.parts.map(({m, i}) => {
    const matrix = new T.Matrix4();
    m.getMatrixAt(i, matrix);
    return matrix.determinant() > 0;
  });
  showParts(a, false, true);
  assert.deepEqual(visible(a), [true, false]);
  assert.deepEqual(visible(b), [true, true]);
  showParts(a, true, true);
  assert.deepEqual(visible(a), [true, true]);
  showParts(a, false);
  assert.deepEqual(visible(a), [false, false]);
  assert.deepEqual(visible(b), [true, true]);
});

test("A nested lot crops the ground and its shadow independently of its parent", () => {
  const child = lot(), parent = lot();
  for (const scene of [child, parent]) {
    scene.box(0, -1, 0, 100, 1, 100, "#889977"); // straddles the boundary
    scene.box(20, 0, 0, 5, 4, 5, "#aaccee");   // next door
    scene.box(60, 0, 0, 5, 4, 5, "#aaccee");   // beyond the fade
    scene.finish();
    assert.equal(scene.g.children[0].count, 1);
    assert.equal(scene.ctx.children[0].count, 1);
  }
  child.ctx.userData.crop();
  const nested = scene => {
    const shader = { ...T.ShaderLib.lambert, uniforms: {} };
    scene.g.children[0].material.onBeforeCompile(shader);
    return shader.uniforms.nested.value;
  };
  assert.ok(nested(child));
  assert.ok(!nested(parent));
  assert.ok(child.g.children[0].customDepthMaterial.isMeshDepthMaterial);
  assert.equal(parent.g.children[0].customDepthMaterial, undefined);
});
