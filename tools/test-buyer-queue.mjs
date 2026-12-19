import assert from "node:assert/strict";
import test from "node:test";
import { HANDOFF, BASE_ORDER, MAX_ORDER, makeBuyerQueue, buyerReaction, pickupSpeed, cartValue, cartPayout, printPayout, cashKind } from "../js/buyer-queue.js";
import { makeProduction } from "../js/production.js";
import { bagLayout } from "../js/shopping-bag.js";
import { makeCashArt } from "../js/cash-art.js";
import { makeCast } from "../js/buyer-cast.js";
import { TILL, walkUp } from "../js/buyer-line.js";

test("Reactions use actual stars, matches, and print damage, including mixed modifiers", () => {
  const flaws = new Set(["soggy", "chewed", "flipped"]);
  function reaction(stars, match = 0, mods = []) {
    return buyerReaction({ stars, mods }, match, flaws);
  }
  assert.deepEqual([1, 2, 3, 4, 5].map(n => reaction(n)), ["meh", "nod", "nod", "love", "wow"]);
  assert.equal(reaction(3, 30), "love");
  assert.equal(reaction(3, 60), "wow");
  assert.equal(reaction(5, 60, ["haunted"]), "wow");
  assert.equal(reaction(5, 60, ["gold", "flipped"]), "misprint");
  assert.equal(reaction(1, 0, ["soggy"]), "misprint");
  assert.equal(buyerReaction({ stars: 1, showcase: true, mods: [] }, 30, flaws), "wow");
});

test("A featured creation has a fixed tier instead of rolled stars", () => {
  const reactions = [1, 2, 3, 4, 5, 6].map(quality =>
    buyerReaction({ quality, featured: true, mods: [] }, 0, new Set()));
  assert.deepEqual(reactions, ["nod", "nod", "love", "love", "wow", "wow"]);
});

test("Bills follow standout prints and damaged copies across quality tiers", () => {
  const flaws = new Set(["chewed"]);
  function kind(fields, match = 0) {
    const item = { x: 1, mods: [], ...fields };
    return printPayout({ item, reaction: buyerReaction(item, match, flaws) });
  }
  assert.equal(kind({ quality: 4 }), "standard");
  assert.equal(kind({ quality: 5 }), "gold");
  assert.equal(kind({ stars: 3 }, 60), "gold");
  assert.equal(kind({ showcase: true, quality: 1 }), "gold");
  assert.equal(kind({ stars: 2, x: 2 }), "gold");
  assert.equal(kind({ quality: 6, x: 3, mods: ["gold", "chewed"] }), "misprint");
});

test("A gold extra stands out unless the buyer is inspecting a misprint", () => {
  const regular = { item: { x: 1 }, reaction: "nod", value: 7 };
  const damaged = { ...regular, reaction: "misprint", surge: true };
  const special = { ...regular, reaction: "wow" };
  assert.equal(cartPayout(null), "standard");
  assert.equal(cartPayout({ ...regular, extras: [damaged] }), "standard");
  assert.equal(cartPayout({ ...regular, extras: [damaged, special] }), "gold");
  assert.equal(cartPayout({ ...damaged, extras: [special] }), "misprint");
  assert.equal(cartPayout({ ...regular, surge: true, extras: [] }), "gold");
});

test("Cash pictures scale with sales and use the whole cart", () => {
  assert.equal(cashKind(null), "bill");
  for (const scale of [1, 1e6, 1e20]) {
    const sale = value => ({ item: { x: 1 }, value: value * scale, cashScale: 100 * scale, extras: [] });
    assert.deepEqual([40, 60, 110, 210].map(n => cashKind(sale(n))), ["bill", "stack", "bag", "gold"]);
    const mixed = sale(50);
    mixed.extras.push(sale(60));
    assert.equal(cashKind(mixed), "bag");
    mixed.extras[0].reaction = "wow";
    assert.equal(cashKind(mixed), "gold");
    assert.equal(cartValue(mixed), 110 * scale);
  }
});

test("Every cash sprite has a distinct silhouette and a complete pixel palette", () => {
  const art = makeCashArt((rows, colors) => {
    for (const pixel of rows.join("")) if (pixel !== " ") assert.ok(colors[pixel]);
    return Math.max(...rows.map(row => row.length)) + "x" + rows.length;
  });
  assert.deepEqual(Object.keys(art), ["bill", "stack", "bag", "gold"]);
  assert.equal(new Set(Object.values(art)).size, 4);
});

test("Quick clicks can turn a bill into a gold bar without altering the payment", () => {
  const bills = [];
  const queue = makeBuyerQueue(s => s, undefined, order => bills.push([cartPayout(order), cartValue(order)]));
  const click = (value, clickBase) => ({ value, item: { clickBase, x: 1 }, manual: true, reaction: "nod" });
  queue.receive(click(8, 10));
  assert.equal(cartPayout(queue.current), "standard");
  queue.receive(click(24, 20));
  assert.equal(cartPayout(queue.current), "gold");
  assert.equal(cashKind(queue.current), "gold");
  queue.step(HANDOFF.done);
  assert.deepEqual(bills, [["gold", 32]]);
  const big = click(200, 100);
  assert.equal(printPayout(big), "gold");
  const auto = { value: 115, item: { x: 1 }, reaction: "nod" };
  assert.equal(cartPayout({ ...click(100, 100), extras: [auto] }), "gold");
  assert.equal(cartPayout({ ...auto, extras: [auto] }), "standard");
  const damaged = { ...click(159, 159), reaction: "misprint" };
  const mixed = { ...click(138, 159), extras: [damaged, { ...auto, value: 111 }] };
  assert.equal(printPayout(damaged), "misprint");
  assert.equal(cartValue(mixed), 408);
  assert.equal(cartPayout(mixed), "gold");
  assert.equal(cartPayout({ ...damaged, extras: [big] }), "misprint");
});

test("The arriving customer keeps their look through checkout", () => {
  const customer = makeCast(72109), heads = new Set(), coats = new Set();
  let current = customer(0);
  for (let i = 0; i < 512; i++) {
    const next = customer(i+1);
    assert.equal(current, customer(i));
    assert.equal(current.id, i);
    assert.notEqual(next.head % 8, current.head % 8);
    heads.add(current.head);
    coats.add(current.coat);
    assert.ok(current.skin && current.shirt && current.sleeve && current.trim);
    current = next;
  }
  assert.equal(heads.size, 16);
  assert.equal(coats.size, 16);
});

test("Nobody waits behind a buyer and the replacement walks directly to the till", () => {
  for (const scale of [.39, .75, 1]) {
    for (const age of [0, HANDOFF.take, HANDOFF.leave]) assert.equal(walkUp(age, scale), null);
    const middle = walkUp(HANDOFF.done-.32, scale);
    assert.ok(middle.x > TILL.x && middle.moving > 0 && middle.turn < -1);
    const end = walkUp(HANDOFF.done, scale);
    assert.equal(end.x, TILL.x);
    assert.equal(end.turn, TILL.turn);
    assert.equal(end.scale, 1);
    assert.equal(end.moving, 0);
  }
});

test("Buyers wait for a real sale and retain the last receipt when idle", () => {
  const queue = makeBuyerQueue(sale => sale);
  queue.step(5);
  assert.equal(queue.buyer, 0);
  assert.equal(queue.current, null);
  const click = { manual: true, price: "$2.1" };
  queue.receive(click);
  assert.equal(queue.current, click);
  assert.equal(queue.age, 0);
  queue.step(HANDOFF.done);
  assert.equal(queue.age, null);
  assert.equal(queue.buyer, 1);
  queue.step(5);
  assert.equal(queue.buyer, 1);
  assert.equal(queue.current, click);
});

test("One bill covers the whole bag and uses unrounded prices", () => {
  const payments = [];
  const queue = makeBuyerQueue(s => s, undefined, order => payments.push(cartValue(order)));
  queue.receive({ manual: true, value: 1.234, price: "$1.23" });
  queue.step(.08);
  queue.receive({ manual: true, value: 2.234, price: "$2.23" });
  queue.step(HANDOFF.take - .08);
  assert.deepEqual(payments, []);
  queue.step(HANDOFF.paid - HANDOFF.take);
  assert.deepEqual(payments, [1.234 + 2.234]);
  assert.equal(payments[0].toFixed(2), "3.47");
  queue.step(.1);
  queue.step(HANDOFF.done);
  queue.step(5);
  assert.equal(payments.length, 1);
});

test("Only prints carried away contribute to payment, even when skipping frames", () => {
  const events = [];
  const queue = makeBuyerQueue(s => s, s => events.push("release " + s.value),
    order => events.push("pay " + cartValue(order)));
  for (const value of [1, 2, 4, 8, 16]) queue.receive({ value });
  queue.receive({ manual: true, value: 32 });
  queue.step(HANDOFF.done);
  queue.step(HANDOFF.done);
  assert.deepEqual(events, ["release 16", "release 8", "pay 1", "release 1",
    "pay 38", "release 32", "release 2", "release 4"]);
});

test("A click gets the next pickup without changing the print already in hand", () => {
  const slots = Array.from({ length: 2 * MAX_ORDER }, () => ({}));
  const queue = makeBuyerQueue((sale, slot) => Object.assign(slots[slot], sale));
  queue.receive({ pic: "diary", manual: false });
  queue.step(HANDOFF.take);
  queue.receive({ pic: "card", manual: false });
  queue.receive({ pic: "tape", manual: true });
  queue.receive({ pic: "poster", manual: false });
  assert.equal(queue.current.pic, "diary");
  assert.equal(queue.waiting.pic, "tape");
  assert.deepEqual(queue.waiting.extras.map(s => s.pic), ["card", "poster"]);
  queue.step(HANDOFF.done - HANDOFF.take + .03);
  assert.equal(queue.current.pic, "tape");
  assert.equal(queue.waiting, null);
  assert.ok(Math.abs(queue.age - .03) < 1e-9);
  queue.receive({ pic: "poster", manual: false });
  assert.equal(queue.current.pic, "tape");
  assert.equal(queue.waiting.pic, "poster");
});

test("A rush fills just one waiting order and never replays an income backlog", () => {
  const captures = [];
  const queue = makeBuyerQueue((sale, slot) => {
    captures.push(slot);
    return sale;
  });
  for (let i = 0; i < 1000; i++) queue.receive({ manual: false, id: i });
  assert.deepEqual(captures, [0, ...Array.from({ length: BASE_ORDER }, (_, i) => MAX_ORDER + i)]);
  queue.step(HANDOFF.done);
  assert.equal(queue.current.id, 1);
  assert.deepEqual(queue.current.extras.map(s => s.id), [2, 3]);
  assert.equal(queue.waiting, null);
  queue.step(HANDOFF.done);
  assert.equal(queue.age, null);
  assert.equal(queue.buyer, 2);
});

test("Each print returns once on departure, replacement or overflow", () => {
  const released = [];
  const queue = makeBuyerQueue(sale => sale, sale => released.push(sale.id));
  queue.receive({ id: 1, manual: false });
  queue.receive({ id: 2, manual: false });
  queue.receive({ id: 3, manual: false });
  queue.receive({ id: 4, manual: false });
  queue.receive({ id: 5, manual: false });
  assert.deepEqual(released, [5]);
  queue.receive({ id: 6, manual: true });
  assert.deepEqual(released, [5, 4]);
  queue.step(HANDOFF.done);
  assert.deepEqual(released, [5, 4, 1]);
  assert.equal(queue.current.id, 6);
  assert.deepEqual(queue.current.extras.map(s => s.id), [2, 3]);
  assert.equal(queue.waiting, null);
  queue.step(HANDOFF.done);
  queue.step(HANDOFF.done);
  assert.deepEqual(released, [5, 4, 1, 6, 2, 3]);
});

test("Quick clicks share a bag and the next order cannot overwrite a held receipt", () => {
  const slots = Array.from({ length: 2 * MAX_ORDER }, () => ({}));
  const queue = makeBuyerQueue((sale, i) => Object.assign(slots[i], sale));
  const click = id => queue.receive({ id, manual: true });
  click(1);
  queue.step(.08);
  click(2);
  click(3);
  queue.step(HANDOFF.take);
  for (const i of [4, 5, 6, 7]) click(i);
  const ids = order => [order, ...order.extras].map(s => s.id);
  assert.deepEqual(ids(queue.current), [1, 2, 3]);
  assert.deepEqual(ids(queue.waiting), [4, 5, 6]);
  assert.equal(queue.bagSize, BASE_ORDER);
  queue.step(HANDOFF.done);
  click(8);
  assert.deepEqual(ids(queue.current), [4, 5, 6]);
  assert.deepEqual(ids(queue.waiting), [8]);
  assert.ok(pickupSpeed(0, 1) > 1);
  assert.ok(pickupSpeed(1, 1) > pickupSpeed(0, 1));
  assert.ok(pickupSpeed(0, 3) > pickupSpeed(0, 2));
});

test("A new match gets one pickup on a busy belt, then clicks take priority again", () => {
  const queue = makeBuyerQueue(sale => sale);
  const special = { item: { showcase: true } }, click = { manual: true };
  queue.receive({ id: 1 });
  queue.receive({ id: 2 });
  queue.receive(special);
  queue.receive(click);
  assert.equal(queue.current.id, 1);
  assert.equal(queue.waiting, special);
  queue.step(HANDOFF.done);
  queue.receive({ id: 3 });
  queue.receive(click);
  assert.equal(queue.current, special);
  assert.equal(queue.waiting, click);
});

test("Upgrading mid-purchase expands both bags without reusing a live receipt slot", () => {
  const slots = Array.from({ length: 2 * MAX_ORDER }, () => ({}));
  const queue = makeBuyerQueue((sale, i) => Object.assign(slots[i], sale));
  const click = id => queue.receive({ id, manual: true });
  const ids = order => [order, ...order.extras].map(s => s.id);
  assert.equal(queue.capacity, 3);
  for (let i = 0; i < 3; i++) click(i);
  queue.setCapacity(5);
  for (let i = 3; i < 10; i++) click(i);
  assert.deepEqual(ids(queue.current), [0, 1, 2, 3, 4]);
  assert.equal(queue.bagSize, 5);
  queue.setCapacity(8);
  for (let i = 10; i < 13; i++) click(i);
  assert.deepEqual(ids(queue.current), [0, 1, 2, 3, 4]);
  assert.equal(queue.bagSize, 8);
  queue.step(HANDOFF.done);
  queue.step(HANDOFF.take);
  for (let i = 13; i < 21; i++) click(i);
  assert.deepEqual(ids(queue.current), [5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(ids(queue.waiting), [13, 14, 15, 16, 17, 18, 19, 20]);
  assert.equal(new Set(slots.map(s => s.slot)).size, 16);
  queue.setCapacity(40);
  assert.equal(queue.capacity, MAX_ORDER);
  queue.setCapacity(0);
  assert.equal(queue.capacity, BASE_ORDER);
});

test("Seven automatic prints per second fill each upgraded basket without holding up a click", () => {
  for (const capacity of [5, 8]) {
    const production = makeProduction(), pc = { rate: 6000 };
    const sizes = [];
    const queue = makeBuyerQueue(s => s, undefined, order => sizes.push(1 + order.extras.length));
    queue.setCapacity(capacity);
    for (let frame = 0; frame < 60 * 6; frame++) {
      production.add(pc.rate / 60, 1 / 60);
      if (production.next([pc])) queue.receive({ manual: false });
      queue.step(queue.speed(1) / 60);
    }
    assert.ok(sizes.filter(n => n === capacity).length >= 3);
    assert.ok(sizes.every(n => n <= capacity));
    queue.receive({ manual: true });
    assert.equal(queue.speed(1), pickupSpeed(1, 1));
    assert.equal(queue.waiting.manual, true);
  }
});

test("A full upgraded basket pays each automatic batch and manual click once after priority swaps", () => {
  const production = makeProduction(), bills = [], released = [];
  const queue = makeBuyerQueue(s => s, s => released.push(s.id),
    order => bills.push([order.batchCopies, cartValue(order)]), production.priceCart);
  queue.setCapacity(8);
  production.add(25, .1, 12.75);
  queue.receive({ id: 0, value: 2 });
  production.add(250, .2, 345.125);
  for (let id = 1; id <= 9; id++) queue.receive({ id, value: id });
  queue.receive({ id: 10, manual: true, value: 7.25 });
  queue.receive({ id: 11, item: { showcase: true }, value: 3 });
  assert.deepEqual(released, [9, 8, 7]);
  assert.equal(queue.waiting.id, 11);
  assert.equal(queue.waiting.extras[0].id, 10);
  queue.step(HANDOFF.done);
  assert.equal(queue.current.extras[0].value, 7.25);
  queue.step(HANDOFF.done);
  assert.deepEqual(bills, [[25, 12.75], [250, 345.125 + 7.25]]);
  assert.deepEqual(released.sort((a, b) => a - b), Array.from({ length: 12 }, (_, i) => i));
});

test("Each real print gets its own spot inside a bag sized to its contents", () => {
  assert.equal(bagLayout(1), null);
  for (let count = 2; count <= MAX_ORDER; count++) {
    const { slots, width, depth } = bagLayout(count);
    assert.equal(slots.length, count);
    assert.equal(new Set(slots.map(([x, , z]) => [x,z].join())).size, count);
    for (const [x, y, z, diameter] of slots) {
      assert.ok(Math.abs(x) < 15 && Math.abs(z) < 8);
      assert.ok(y > 0 && diameter >= 8);
    }
    if (count <= BASE_ORDER) continue;
    assert.ok(width > bagLayout(count - 1).width);
    assert.ok(depth > bagLayout(count - 1).depth);
    assert.equal(slots.filter(([, , z]) => z > 0).length, Math.floor(count / 2));
  }
});
