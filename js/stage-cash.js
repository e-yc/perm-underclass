// Visual progression only. Reuse each takeover's mix for sales and purchases.
const kinds = ["bill", "stack", "bag", "gold"];
const cash = [
  [ 1,  0,  0,   0], // Laptop (no takeover)
  [28,  2,  0,   0], // Bedroom
  [30, 12,  0,   0], // Mom's House
  [26, 24,  4,   0], // Gary's House
  [22, 32, 12,   0], // Neighborhood
  [16, 38, 22,   2], // Town
  [12, 38, 32,   8], // County
  [ 8, 34, 40,  24], // Ohio
  [ 4, 26, 44,  52], // United States
  [ 0, 20, 34,  96], // North America
  [ 0, 10, 26, 144], // Every Continent
  [ 0,  0, 18, 198], // Oceans
  [ 0,  0,  0, 360], // Entire Planet
].map(counts => counts.flatMap((n, i) => Array(n).fill(kinds[i])));

// Save the most valuable pieces for the end of the pullback. Divide the
// stream 4:5:6 so the last wave is also the busiest.
export function takeoverWaves(stage, small) {
  const props = small ? cash[stage].filter((_, i) => i % 2 === 0) : cash[stage];
  const a = Math.round(props.length * 4/15), b = Math.round(props.length * 9/15);
  return [props.slice(0, a), props.slice(a, b), props.slice(b)];
}

// Evenly sample the stage's denominations, with the heaviest piece last.
// Share is the fraction of the balance spent on this purchase.
export function purchaseBundle(stage, share, small) {
  const count = 6 + Math.floor(stage * 2/3) + (share >= .5 ? 4 : share >= .1 ? 2 : 0);
  const n = small ? Math.ceil(count * .7) : count;
  const props = cash[stage];
  return Array.from({ length: n }, (_, i) => props[Math.floor((i + .5)*props.length/n)]);
}

// The first piece is also the physical prop in the buyer's hand. Small
// carts draw from the bottom of the mix. Exceptional sales keep their gold
// even on the laptop and stand out by quantity once every piece is gold.
// Precompute the four possible handoffs so posing the buyer allocates nothing.
const handoffs = cash.map((props, stage) => {
  const count = 1 + Math.floor(stage/4);
  function payment(rank, n, premium = false) {
    const bundle = Array.from({ length: n }, (_, i) => props[Math.floor(rank * (1-i/n) * props.length)]);
    if (premium) bundle[0] = "gold";
    return bundle;
  }
  return {
    bill: payment(.12, Math.max(1, count-1)),
    stack: payment(.42, count),
    bag: payment(.75, count + 1),
    gold: payment(.98, count + 2, true),
  };
});

export function buyerBundle(stage, tier) {
  return handoffs[stage][tier];
}
