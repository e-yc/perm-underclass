import { BASE_ORDER, MAX_ORDER } from "./buyer-queue.js?v=single-pad";

// Real seconds. A flight starts as soon as the print leaves the last roller.
// The gap between cartons covers the seal, dispatch and the next opening.
export const FLIGHT = .31, SHIP_AT = .255;
const DROP_GAP = .11, CHANGEOVER = .39, MAX_FLIGHT = .58;
const priority = sale => sale.item?.showcase ? 2 : sale.manual ? 1 : 0;

export function makeDispatch({ sites, snapshot, release = () => {}, priceCart = () => {}, paid }) {
  const orders = [];
  let clock = 0, capacity = BASE_ORDER, sequence = 0, latest = null, cleared = -1;

  function address(id) {
    const site = sites[id % sites.length];
    return { site, shop: site.name, orderNumber: id + 1 };
  }

  // A second order can already be in the air when the first one closes.
  // Very rapid clicks share a batch rather than queuing up on the belt.
  function accepting() {
    const last = orders.at(-1);
    if (!last || last.receipt) return null;
    if (last.items.length < last.capacity) return last;
    return last.landAt + CHANGEOVER > clock + MAX_FLIGHT ? last : null;
  }

  function receive(sale) {
    let order = accepting();
    if (!order) {
      const previous = orders.at(-1);
      order = { ...address(sequence++), capacity, items: [],
        landAt: previous ? previous.landAt + CHANGEOVER : clock };
      orders.push(order);
    }
    // Leave at normal size immediately. Only the length of the arc changes,
    // so the last item lands before the box closes, even on a busy belt.
    if (order.items.length < order.capacity) {
      const earliest = order.landAt + (order.items.length ? DROP_GAP : 0);
      order.landAt = Math.min(clock + MAX_FLIGHT, Math.max(clock + FLIGHT, earliest));
    }
    const entry = { ...sale, site: order.site, shop: order.shop, orderNumber: order.orderNumber,
      arrival: clock, landAt: order.landAt };
    order.items.push(entry);
    return entry;
  }

  function seal(order) {
    // Keep real meshes until every item is inside. Limit only the receipt's
    // thumbnails, prioritizing discoveries and clicks during a burst.
    const items = order.items.slice().sort((a,b) => priority(b)-priority(a));
    // Never fold a click into an automatic row. The latter is repriced by
    // production, while each click already has its exact paid amount.
    const other = items.findIndex(item => !!item.manual !== !!items[0].manual);
    if (other >= order.capacity) items.splice(order.capacity-1, 0, items.splice(other, 1)[0]);
    const offset = ((order.orderNumber - 1) % 2) * MAX_ORDER;
    const rows = items.slice(0, order.capacity).map((item,i) => snapshot(item, offset + i));
    for (const item of items.slice(order.capacity)) {
      const row = rows.find(r => !!r.manual === !!item.manual);
      row.value += item.value;
    }
    const [first, ...extras] = rows;
    for (const row of rows) row.print = null;
    order.receipt = Object.assign(first, { extras, capacity: order.capacity });
    priceCart(order.receipt);
    for (const item of order.items) release(item);
  }

  function step(dt) {
    clock += dt;
    while (orders.length) {
      const order = orders[0];
      if (clock < order.landAt) break;
      if (!order.receipt) seal(order);
      if (clock < order.landAt + SHIP_AT) break;
      cleared = order.landAt + SHIP_AT;
      orders.shift();
      latest = order.receipt;
      paid(latest);
    }
  }
  return {
    receive, step,
    get shop() { return accepting()?.shop ?? sites[sequence % sites.length].name; },
    setCapacity(n) { capacity = Math.max(BASE_ORDER, Math.min(MAX_ORDER, Math.trunc(n) || BASE_ORDER)); },
    // Spread automatic prints at their source, leaving a little extra room
    // per carton for the outgoing parcel to clear the rollers.
    get pitch() { return DROP_GAP + (CHANGEOVER-DROP_GAP)/capacity; },
    get clock() { return clock; },
    get cleared() { return cleared; },
    get current() { return orders[0]; },
    get orders() { return orders; },
    get latest() { return latest; },
    get nextSite() { return sites[sequence % sites.length]; },
  };
}
