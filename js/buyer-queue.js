// Buyers only illustrate payments that have already happened. A rush fills
// one more order, never a backlog the player has to wait to clear.
export const HANDOFF = { take: .36, paid: .60, leave: .82, done: 1.55 };

// Featured creations have a fixed tier, ordinary copies roll stars
// (1–5). The first print after a successful match is a one-off event.
export function buyerReaction(item, match, flaws) {
  if (item.mods.some(id => flaws.has(id))) return "misprint";
  if (item.showcase) return "wow";
  if (item.quality) return item.quality >= 5 ? "wow" : item.quality >= 3 ? "love" : "nod";
  if (item.stars === 5 || (match >= 60 && item.stars >= 3)) return "wow";
  if (item.stars === 4 || (match && item.stars >= 2)) return "love";
  return item.stars === 1 ? "meh" : "nod";
}

// A big roll is relative to its own printer, so the same cues work from
// the laptop to the last stage. A flaw takes precedence on that print.
export function printPayout(sale) {
  if (sale.reaction === "misprint") return "misprint";
  if (sale.reaction === "wow" || sale.item.x >= 2 || sale.surge) return "gold";
  if (sale.manual && sale.value >= 2 * sale.item.clickBase) return "gold";
  return "standard";
}

// The front print is the one the buyer inspects. Keep their question
// mark paired with the misprint highlight on the receipt.
export function cartPayout(order) {
  if (!order) return "standard";
  const lead = printPayout(order);
  if (lead !== "standard") return lead;
  // Clicks lead mixed orders. Compare the whole paid amount with the
  // rate at the first click, even if the boost expired on the way here.
  if (order.manual && cartValue(order) >= 2 * order.item.clickBase) return "gold";
  return order.extras.some(sale => printPayout(sale) === "gold") ? "gold" : "standard";
}

// Protect a newly trained combo from being lost in the next batch.
const priority = sale => sale.item?.showcase ? 2 : sale.manual ? 1 : 0;

export const BASE_ORDER = 3, MAX_ORDER = 8;

// Production shows at most seven automatic prints per second. Give the
// next shopper room for a full bag at that rate, without waiting for it
// to fill on a quiet belt. The original three-item cadence stays intact.
export function pickupSpeed(traffic, count, capacity = BASE_ORDER) {
  const rush = Math.min(1, (count - 1) / (BASE_ORDER - 1));
  const speed = 1.58 + 1.2 * Math.max(traffic, rush);
  // Leave one 30 Hz frame for rounding between belt and handoff ticks.
  return Math.min(speed, HANDOFF.done / (capacity / 7 + 1 / 30));
}

// A busy belt pays several customers per second. Scale the pictures with
// production so the last stage still has small and large payments.
const fullSpeedInterval = HANDOFF.done / pickupSpeed(1, BASE_ORDER);
export function cashKind(order, payout = cartPayout(order)) {
  if (!order) return "bill";
  const relative = cartValue(order) / order.cashScale;
  if (payout === "gold" || relative >= 2) return "gold";
  if (relative >= 1) return "bag";
  if (relative >= fullSpeedInterval) return "stack";
  return "bill";
}

export function makeBuyerQueue(snapshot, release = () => {}, onPayment = () => {}, priceCart = () => {}, payAt = HANDOFF.paid) {
  let age = null, buyer = 0, current = null, waiting = null;
  let capacity = BASE_ORDER;
  function setCapacity(n) {
    capacity = Math.max(BASE_ORDER, Math.min(MAX_ORDER, Math.trunc(n) || BASE_ORDER));
  }
  function speed(traffic) {
    // Prioritise a player action even in the middle of a long pickup.
    const urgent = (current && priority(current)) || (waiting && priority(waiting));
    return pickupSpeed(traffic, 1 + (current?.extras.length || 0), urgent ? BASE_ORDER : capacity);
  }

  // Two banks of receipt images. Keep the print the customer reacts to
  // first, followed by the other real sales in this purchase.
  function pack(order, sale, id) {
    const items = order ? [order, ...order.extras] : [];
    // Fixed stride: buying more space mid-order cannot overwrite an
    // image still being displayed in the other bank.
    let slot = (id % 2) * MAX_ORDER + items.length;
    if (items.length >= capacity) {
      if (priority(sale) <= priority(items.at(-1))) {
        release(sale);
        return order;
      }
      const replaced = items.pop();
      slot = replaced.slot;
      release(replaced);
    }
    const entry = snapshot(sale, slot);
    entry.slot = slot;
    items.push(entry);
    items.sort((a, b) => priority(b) - priority(a));
    const first = items.shift();
    first.extras = items;
    for (const other of items) other.extras = [];
    return first;
  }

  // The shipping label and the queue must agree on which order gets a
  // quick second click, even when the next order already has a print.
  function orderIndex(manual) {
    if (age === null || (age < .16 && current.manual && manual && !waiting && current.extras.length < capacity - 1)) return buyer;
    return buyer + 1;
  }

  function receive(sale) {
    if (age === null) {
      current = pack(null, sale, buyer);
      priceCart(current);
      age = 0;
    } else if (orderIndex(sale.manual) === buyer) {
      current = pack(current, sale, buyer);
    } else {
      waiting = pack(waiting, sale, buyer + 1);
    }
  }

  function step(dt) {
    // A long frame can cross the payment mark of both orders. Process
    // each crossing exactly once before releasing that order's meshes.
    while (age !== null) {
      const before = age;
      age += dt;
      if (before < payAt && age >= payAt) onPayment(current);
      if (age < HANDOFF.done) return;
      release(current);
      for (const extra of current.extras) release(extra);
      buyer++;
      if (!waiting) {
        age = null;
        return;
      }
      dt = age - HANDOFF.done;
      age = 0;
      current = waiting;
      waiting = null;
      priceCart(current);
    }
  }

  return {
    receive, step, speed, setCapacity, orderIndex,
    get capacity() { return capacity; },
    get age() { return age; },
    get buyer() { return buyer; },
    get waiting() { return waiting; },
    get current() { return current; },
    get bagSize() { return waiting ? 1 + waiting.extras.length : 0; },
  };
}

// The receipt and bill use the same unrounded batch and click payouts.
export function cartValue(order) {
  return order.extras.reduce((sum, extra) => sum + extra.value, order.value);
}
