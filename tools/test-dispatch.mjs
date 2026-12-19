import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "../vendor/three.module.min.js";
import { cartValue } from "../js/buyer-queue.js";
import { makeDispatch, SHIP_AT, FLIGHT } from "../js/dispatch.js";
import { makeProduction } from "../js/production.js";
import { makeShipping, DOCK } from "../js/shipping.js";

const sites = [{ name: "eBuy" }, { name: "Greg's List" }];
const snapshot = sale => ({ ...sale });

test("The open carton accepts consecutive arrivals and pays once after the last landing", () => {
  const bills = [];
  const q = makeDispatch({ sites, snapshot, paid: order => bills.push(cartValue(order)) });
  assert.equal(q.shop, "eBuy");
  q.receive({ manual: true, value: 2 });
  q.step(.08);
  q.receive({ manual: true, value: 4 });
  q.step(.15);
  assert.equal(q.shop, "eBuy");
  const third = q.receive({ value: 8 });
  assert.equal(third.orderNumber, 1);
  q.step(.20);
  assert.equal(q.shop, sites[1].name);
  const next = q.receive({ value: 1 });
  assert.equal(next.orderNumber, 2);
  assert.equal(next.arrival, q.clock);
  assert.ok(next.landAt > third.landAt + SHIP_AT);
  q.step(third.landAt - q.clock + SHIP_AT - .001);
  assert.deepEqual(bills, []);
  q.setCapacity(5);
  q.step(.002);
  assert.deepEqual(bills, [14]);
  assert.equal(q.latest.capacity, 3);
  q.step(3);
  assert.deepEqual(bills, [14, 1]);
  assert.equal(q.latest.shop, sites[1].name);
  assert.equal(q.orders.length, 0);
  assert.equal(q.shop, "eBuy");
});

test("A mixed burst retains both click and batch prices and releases all meshes after landing", () => {
  const production = makeProduction(), released = [], bills = [];
  const q = makeDispatch({ sites, snapshot, priceCart: production.priceCart,
    release: entry => { assert.ok(q.clock >= entry.landAt); released.push(entry.id); },
    paid: order => bills.push([order.shop, order.orderNumber, order.batchCopies, cartValue(order)]) });
  production.add(100, .1, 19.5);
  for (const id of [1, 2, 3]) q.receive({ id, value: 1 });
  for (const id of [4, 5, 6, 7]) q.receive({ id, manual: true, value: 3 });
  assert.equal(q.current.items.length, 7);
  q.step(FLIGHT-.01);
  assert.deepEqual(released, []);
  q.step(2);
  q.step(2);
  assert.deepEqual(released, [1,2,3,4,5,6,7]);
  assert.deepEqual(bills, [["eBuy",1,100,31.5]]);
  assert.equal(q.latest.extras.length, 2);
  assert.equal(q.latest.manual, true);
});

test("Each jumbo-box print starts on arrival and the next box opens before touchdown", () => {
  const q = makeDispatch({ sites, snapshot, paid() {} });
  q.setCapacity(8);
  let last;
  for (let i=0;i<32;i++) {
    const entry = q.receive({ value: 1 });
    assert.equal(entry.orderNumber, Math.floor(i/8)+1);
    assert.equal(entry.arrival, q.clock);
    assert.ok(entry.landAt - entry.arrival >= FLIGHT - 1e-8);
    if (last) assert.ok(entry.landAt - last.landAt >= (i%8 ? .10 : SHIP_AT + .08));
    last = entry;
    q.step(q.pitch);
  }
});

test("A sustained belt clears every sample, with no backlog in any box size", () => {
  for (const capacity of [3, 5, 8]) {
    let total = 0, released = 0;
    const q = makeDispatch({ sites, snapshot, release: () => released++,
      paid: order => total += cartValue(order) });
    q.setCapacity(capacity);
    for (let i=0; i<250; ++i) {
      const entry = q.receive({ value: 1 });
      assert.ok(entry.landAt - q.clock < .6);
      assert.ok(q.orders.length <= 3);
      q.step(q.pitch);
    }
    q.step(2);
    assert.equal(q.orders.length, 0);
    assert.equal(released, 250);
    assert.equal(total, 250);
  }
});

test("Real belt meshes stay full size and visible on one uninterrupted arc into the carton", t => {
  const canvas = () => ({ width: 8, height: 8, getContext: () => ({
    clearRect() {}, drawImage() {}, fillRect() {}, fillText() {},
  }) });
  globalThis.document = { createElement: canvas };
  t.after(() => { delete globalThis.document; });
  const active = new Set(), shipped = [];
  const pad = makeShipping({
    box: new THREE.BoxGeometry(), quad: new THREE.PlaneGeometry(), painted: () => ({image:canvas()}),
    ce: Math.cos(.56), se: Math.sin(.56), skew: .3, sites, flaws: new Set(),
    portrait: () => null, dollars: String, priceCart: order => {order.cashScale=1;order.cashStage=1;},
    paid: order => shipped.push(order.orderNumber), release: it => active.delete(it),
  });
  for (let frame=0;frame<360;frame++) {
    if (frame<240 && frame%25===0) {
      const print = {m:new THREE.Group(), stretch:1, w:{subject:"test"}};
      active.add(print);
      pad.receive({ print, inlet:{x:-30,y:15,size:34}, value:1, c:canvas(), item:{mods:[],stars:2} });
    }
    pad.step(1/120);
    for (const it of active) {
      assert.deepEqual(it.m.scale.toArray(), [34,34,34]);
      if (it.m.visible) {
        assert.ok(!it.landed, "a print reappeared");
        if (it.x != null) assert.ok(it.m.position.x > it.x, "a print waited on the last roller");
        it.x = it.m.position.x;
      } else {
        assert.ok(it.x > DOCK.x-2 && it.m.position.y < 30, "a print vanished outside the carton");
        it.landed = true;
      }
    }
  }
  assert.equal(active.size, 0);
  assert.deepEqual(shipped, [1,2,3,4]);
});
