import assert from "node:assert/strict";
import test from "node:test";
import { makeProduction, printerMotion } from "../js/production.js";
import { HANDOFF, cartValue, makeBuyerQueue } from "../js/buyer-queue.js";

const pc = { rate: 1 };
function run(rate, ticks) {
  const belt = makeProduction();
  let prints = 0;
  for (let i = 0; i < ticks; i++) {
    belt.add(rate / 10, 0.1);
    if (belt.next([pc])) prints++;
    assert.equal(belt.next([pc]), null);
  }
  return prints;
}

test("Fractional production carries across ticks and rate changes", () => {
  assert.equal(run(0.01, 1000), 1);
  assert.equal(run(1, 10), 1);
  assert.equal(run(1.22, 500), 61);
  assert.equal(run(4, 100), 40);
  const belt = makeProduction();
  belt.add(0.3, 0.1);
  belt.add(0.2, 0.05);
  belt.add(0.49, 0.14);
  assert.equal(belt.next([pc]), null);
  belt.add(0.01, 0.1);
  assert.equal(belt.next([pc]), pc);
});

test("GPU boosts increase the visible rate logarithmically until the belt is full", () => {
  assert.equal(run(40, 100), 50);
  assert.equal(run(400, 100), 60);
  assert.equal(run(1e25, 100), 70);
});

test("GPU batches use earnings between checkouts and keep manual payouts intact", () => {
  const belt = makeProduction(), bills = [];
  const queue = makeBuyerQueue(sale => sale, undefined, order => bills.push(cartValue(order)), belt.priceCart);
  belt.add(6000, .1, 24000);
  queue.receive({ value: 4 });
  assert.equal(cartValue(queue.current), 24000);
  assert.equal(queue.current.batchCopies, 6000);

  // The next buyer waits through a boost expiring. A click displaces
  // the last sample, so allocate the full batch only at the till.
  queue.receive({ value: 2 });
  queue.receive({ value: 6 });
  queue.receive({ value: 50 });
  belt.add(4000, .1, 16000);
  queue.receive({ value: 123, manual: true });
  belt.add(2000, .1, 8000);
  queue.step(HANDOFF.done);
  assert.deepEqual(bills, [24000]);
  assert.equal(queue.current.value, 123);
  assert.equal(queue.current.batchCopies, 6000);
  assert.deepEqual(queue.current.extras.map(s => s.value), [6000, 18000]);
  assert.equal(cartValue(queue.current), 24123);
  belt.add(2000, .1, 8000);
  queue.step(HANDOFF.done);
  assert.deepEqual(bills, [24000, 24123]);
});

test("A cart of clicks leaves all the automatic income for the next batch", () => {
  const belt = makeProduction();
  const clicks = { value: 17, manual: true, extras: [{ value: 15, manual: true }] };
  belt.add(500, .1, 750);
  belt.priceCart(clicks);
  assert.equal(cartValue(clicks), 32);
  assert.equal(clicks.batchCopies, undefined);
  belt.add(500, .1, 750);
  const order = { value: 3, extras: [] };
  belt.priceCart(order);
  assert.equal(cartValue(order), 1500);
  assert.equal(order.batchCopies, 1000);
});

test("Single prints keep their rolled value and suspended production never replays", () => {
  const belt = makeProduction();
  function single() {
    const order = { value: 1.75, extras: [] };
    belt.add(1, .25, 1);
    belt.priceCart(order);
    assert.equal(cartValue(order), 1.75);
    assert.equal(order.batchCopies, undefined);
  }
  single();
  belt.add(1e18, .1, 1e22);
  belt.reset();
  single();
  belt.add(1e18, .1, 1e22);
  belt.add(1e20, 5, 1e24);
  single();
});

test("A busy belt keeps just one print ready, without losing partial progress", () => {
  const belt = makeProduction();
  for (let i = 0; i < 59; i++) {
    belt.add(0.1, 0.1);
    assert.equal(belt.next([]), null);
  }
  assert.equal(belt.next([{rate: 0}]), null);
  assert.equal(belt.next([pc]), pc);
  assert.equal(belt.next([pc]), null);
  belt.add(0.1, 0.1);
  assert.equal(belt.next([pc]), pc);
  belt.add(1, 0.25);
  belt.add(1e10, 5);
  assert.equal(belt.next([pc]), null);
});

test("Slower models get a fair share even next to the fastest model", () => {
  const belt = makeProduction();
  const pcs = [1, 2, 1.25, 28].map(rate => ({ rate }));
  const counts = pcs.map(() => 0);
  for (let i = 0; i < 129; i++) {
    belt.add(1, 0.25);
    const printer = belt.next(pcs);
    counts[pcs.indexOf(printer)]++;
  }
  assert.deepEqual(counts, [4, 8, 5, 112]);
});

test("Reset clears queued prints, partial progress and model rotation", () => {
  const belt = makeProduction(), pcs = [pc, { rate: 1 }];
  belt.add(1, 0.25);
  assert.equal(belt.next(pcs), pc);
  belt.add(1.5, 0.4);
  belt.reset();
  belt.add(0.5, 0.2);
  assert.equal(belt.next(pcs), null);
  belt.add(0.5, 0.2);
  assert.equal(belt.next(pcs), pc);
});

test("The first chip changes the motor, which still accelerates at planetary output", () => {
  const stages = [1, 1.22, 2.1, 9.8, 1e5, 1e11, 1e21];
  let previous = printerMotion(1, 1);
  for (const boost of stages.slice(1)) {
    const next = printerMotion(boost, boost);
    assert.ok(next.belt > previous.belt && next.belt < 430);
    assert.ok(next.rollers > previous.rollers);
    assert.ok(next.feed < previous.feed && next.feed > .2);
    assert.ok(next.recovery > previous.recovery);
    previous = next;
  }
});
