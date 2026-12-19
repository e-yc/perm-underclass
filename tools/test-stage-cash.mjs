import assert from "node:assert/strict";
import test from "node:test";
import { buyerBundle, purchaseBundle, takeoverWaves } from "../js/stage-cash.js";
import { cashKind, cartValue } from "../js/buyer-queue.js";

test("Manual purchases use the territory mix, price share and screen size", () => {
  for (let stage = 0; stage <= 12; stage++) {
    const available = new Set(takeoverWaves(stage, false).flat());
    let last = 0;
    for (const share of [.01, .1, .5]) {
      const desktop = purchaseBundle(stage, share, false);
      const phone = purchaseBundle(stage, share, true);
      assert.ok(desktop.length > last && desktop.length <= 18);
      assert.ok(phone.length < desktop.length);
      assert.ok([...desktop, ...phone].every(kind => available.has(kind)));
      last = desktop.length;
    }
  }
  assert.deepEqual(purchaseBundle(0, .01, false), Array(6).fill("bill"));
  assert.deepEqual(purchaseBundle(1, .1, false), [...Array(7).fill("bill"), "stack"]);
  assert.deepEqual(new Set(purchaseBundle(6, .5, false)), new Set(["bill", "stack", "bag", "gold"]));
  assert.deepEqual(purchaseBundle(12, .5, false), Array(18).fill("gold"));
});

test("The same cart goes from a bill to a stack, a bag and then bars without changing the sale", () => {
  const order = { item: { x: 1 }, cashScale: 100, value: 45, extras: [{ item: { x: 1 }, value: 20 }] };
  const tier = cashKind(order);
  assert.deepEqual([1, 4, 7, 12].map(stage => buyerBundle(stage, tier)[0]), ["bill", "stack", "bag", "gold"]);
  assert.deepEqual(buyerBundle(12, tier), Array(4).fill("gold"));
  assert.equal(cartValue(order), 65);
});

test("A standout combo keeps a gold lead and a bigger flight even on the all-gold planet", () => {
  const order = { item: { x: 1 }, cashScale: 100, value: 30, extras: [], reaction: "wow" };
  for (let stage = 0; stage <= 12; stage++) {
    const payment = buyerBundle(stage, cashKind(order));
    assert.equal(payment[0], "gold");
    assert.ok(payment.length > buyerBundle(stage, "bag").length);
    assert.ok(payment.length <= 6);
  }
  assert.deepEqual(buyerBundle(12, cashKind(order)), Array(6).fill("gold"));
});
