import assert from "node:assert/strict";
import test from "node:test";
import * as T from "../vendor/three.module.min.js";
import { makeSourceFlight } from "../js/source-flight.js";
import { makeShredStream } from "../js/shred-stream.js";
import { makeSourceOutline } from "../js/source-outline.js";

function setup(project = () => ({ x: 620, y: 300 }), calm = false) {
  const scene = new T.Scene(), lit = new T.MeshLambertMaterial({ vertexColors: true });
  const m = new T.Mesh(new T.BoxGeometry(), lit);
  m.position.set(90, 130, 0);
  m.scale.setScalar(65);
  scene.add(m);
  const food = { art: "diary", state: "world", m, lit };
  const env = { cw: 1000, ch: 750, rect: { left: 20, bottom: 800 },
    inset: { l: 0, r: 240, t: 60, b: 60 }, zt: 1 };
  const flight = makeSourceFlight(scene, project, calm);
  const stage = scene.getObjectByName("From the room");
  function step(dt, material = lit) {
    // The production line sets the pose and paint before drawing the flight.
    m.material = material;
    m.visible = true;
    return flight.step(dt, env, food, 1);
  }
  flight.start(food.art);
  return { food, m, flight, env, step, stage, item: stage.children[0] };
}

test("A find follows its moving landmark until pickup, then lands after a resize", () => {
  const loc = { x: 620, y: 300 };
  const { food, m, env, step, stage, item, flight } = setup(() => loc);
  step(0);
  assert.deepEqual(item.position.toArray(), [600, 500, 0]);
  assert.equal(item.geometry, m.geometry);
  assert.equal(item.material, food.lit);
  assert.equal(food.lit.opacity, 1);
  assert.equal(m.visible, false);
  assert.equal(step(120), item);
  assert.ok(flight.hit(600, 500));
  loc.x = 570;
  step(.1);
  assert.equal(flight.hit(600, 500), false);
  assert.ok(flight.hit(550, 500));
  assert.equal(flight.active(), false);
  food.state = "ready";
  flight.launch();
  loc.x = 250;
  step(0);
  assert.equal(flight.hit(550, 500), false);
  assert.equal(m.visible, true);
  assert.ok(m.material.opacity > 0 && m.material.opacity < 1);
  assert.deepEqual(item.position.toArray(), [550, 500, 0]);
  step(.41);
  assert.ok(item.position.x > m.position.x && item.position.x < 600);
  assert.ok(item.position.y > (500 + 130) / 2);
  assert.deepEqual(m.position.toArray(), [90, 130, 0]);
  assert.equal(food.state, "ready");
  env.cw = 700;
  m.position.set(64, 101, 0);
  step(.4);
  assert.ok(item.position.distanceTo(m.position) < 9);
  step(.03);
  assert.equal(stage.visible, false);
  assert.equal(m.material, food.lit);
});

test("Reduced motion allows immediate free pickup without the flight", () => {
  const { step, stage, m, food, flight } = setup(undefined, true);
  step(0);
  assert.ok(flight.ready());
  step(3600);
  assert.equal(m.visible, false);
  assert.ok(flight.hit(600, 500));
  food.state = "ready";
  flight.launch();
  step(0);
  assert.equal(stage.visible, false);
  assert.equal(m.visible, true);
  assert.equal(flight.active(), false);
});

test("Picking up, purchasing or replacing a source cancels its flight without replay on return", () => {
  for (const change of ["pickup", { state: "owned" }, { state: "mystery" }, { art: "tape" }]) {
    const { step, stage, food, flight } = setup();
    step(0);
    food.state = "ready";
    flight.launch();
    assert.equal(flight.active(), true);
    step(0);
    assert.ok(stage.visible);
    if (change === "pickup") flight.stop();
    else Object.assign(food, change);
    step(.1);
    assert.equal(flight.active(), false);
    assert.equal(stage.visible, false);
    Object.assign(food, { state: "ready", art: "diary" });
    step(.1);
    assert.equal(stage.visible, false);
    food.art = "tape";
    flight.start(food.art);
    step(.1);
    assert.ok(stage.visible);
  }
});

test("Automatic pickup waits for the reveal after the landmark enters the camera", () => {
  let point = null;
  const { env, step, m, stage, item, flight, food } = setup(() => point);
  env.zt = .3;
  step(0);
  const preview = m.material;
  assert.equal(m.visible, false);
  assert.equal(stage.visible, false);
  env.zt = .95;
  step(3);
  assert.equal(stage.visible, false);
  assert.equal(flight.ready(), false);
  point = { x: 470, y: 515 };
  step(.1);
  assert.ok(stage.visible);
  assert.deepEqual(item.position.toArray(), [450, 285, 0]);
  assert.equal(m.material, preview);
  step(.2);
  assert.equal(flight.ready(), false);
  step(.3);
  assert.ok(flight.ready());
  food.state = "locked"; // Even a source we cannot afford flies to the machine.
  flight.launch();
  assert.equal(flight.ready(), false);
  assert.ok(flight.active());
  step(1);
  assert.equal(flight.ready(), false);
  assert.equal(stage.visible, false);
});

test("Illustrations work when the landmark is hidden and the model is still loading", () => {
  const { step, m, item, stage, flight, food } = setup(() => null);
  m.geometry = new T.PlaneGeometry();
  const picture = new T.MeshBasicMaterial({ map: new T.Texture() });
  step(0, picture);
  assert.deepEqual(item.position.toArray(), [380, 375, 0]);
  assert.equal(item.material, picture);
  flight.launch();
  food.state = "locked";
  step(.2, picture);
  assert.equal(m.material.map, picture.map);
  assert.equal(picture.opacity, 1);
  step(1.3, picture);
  assert.equal(stage.visible, false);
  assert.equal(m.material, picture);
});

test("The outline follows the miniature, respects its tilt and clears on pickup", () => {
  const { m, item, step, food, flight } = setup();
  const scene = new T.Scene(), draw = makeSourceOutline(scene);
  const edge = scene.getObjectByName("Source outline");
  const original = {}, renderer = {
    target: original,
    getRenderTarget() { return this.target; },
    setRenderTarget(t) { this.target = t; },
    render(mask) {
      assert.notEqual(this.target, original);
      this.shape = mask.children[0];
    },
  };
  step(0);
  draw(renderer, step(.3), 1, true, .3);
  assert.equal(renderer.target, original);
  assert.equal(renderer.shape.geometry, item.geometry);
  assert.equal(edge.position.x, item.position.x);
  assert.equal(edge.position.y, item.position.y);
  const width = edge.material.uniforms.width.value;
  flight.launch();
  food.state = "ready";
  step(1);
  m.rotation.x = -.29;
  const parent = new T.Group();
  parent.position.x = 10;
  parent.add(m);
  draw(renderer, m, 1, false, 0);
  assert.equal(edge.position.x, m.position.x + 10);
  assert.ok(edge.material.uniforms.width.value < width);
  assert.ok(renderer.shape.matrix.equals(m.matrixWorld.clone().setPosition(0, 0, 0)));
  assert.equal(m.material, food.lit);
  draw(renderer, null, 1, false, 0);
  assert.equal(edge.visible, false);
});

test("A drop enters the monitor from the released pose, then auto-train starts back at the hopper", () => {
  const root = new T.Group(), box = new T.BoxGeometry(), quad = new T.PlaneGeometry();
  const stream = makeShredStream(root, 40, 65, .8, quad);
  const [source] = root.children;
  assert.equal(root.children.length, 1, "no airborne chips");
  const drop = { position: new T.Vector3(275, 100, 112), size: 28, rotation: new T.Euler(-.2, .3, 0) };
  const end = new T.Vector3(274, 56, -31);
  stream.start(box, null, drop);
  assert.equal(stream.step(0, end, 60), 0);
  assert.ok(source.position.equals(drop.position));
  assert.ok(source.rotation.equals(drop.rotation));
  assert.equal(source.scale.x, drop.size);
  assert.ok(stream.step(.35, end, 60) > 0);
  assert.ok(source.position.distanceTo(end) < drop.position.distanceTo(end));
  assert.ok(source.scale.x > 0 && source.scale.x < drop.size);
  assert.equal(stream.step(1, end, 60), 1);
  assert.ok(root.children.every(m => !m.visible));
  stream.start(box, null);
  assert.equal(stream.step(0, end, 60), 0);
  assert.ok(source.visible);
  assert.equal(source.position.x, 40);
  assert.equal(source.scale.x, 60);
  assert.equal(stream.step(.18, end, 60), 0, "wait for the cutters before sending");
  assert.ok(stream.step(.5, end, 60) > 0);
  assert.equal(stream.step(.95, end, 60), 1);
  assert.equal(source.visible, false);
  assert.equal(root.children.length, 1);
});
