// Pace the belt from copies already paid for by the simulation. Above four
// copies/s each visible print represents a batch, up to seven batches/s.
export function visibleRate(copies) {
  return copies <= 4 ? copies : 4 + Math.min(3, Math.log10(copies / 4));
}

export function makeProduction() {
  let progress = 0, pending = false, credit = new WeakMap();
  let batchCopies = 0, batchIncome = 0;

  function add(copies, seconds, income = 0) {
    if (seconds > 0.5) { // A suspended tab shouldn't replay its missed prints.
      pending = false;
      batchCopies = batchIncome = 0;
      return;
    }
    if (!(seconds > 0 && copies > 0)) return;
    const rate = copies / seconds;
    // A fast belt omits most copies. Keep the printer earnings actually
    // credited by tick(), including overclocks that ended during the tick.
    if (rate > 4 || batchCopies > 0) {
      batchCopies += copies;
      batchIncome += income;
    }
    progress += rate <= 4 ? copies : seconds * visibleRate(rate);
    // Keep one ready print while the PCs are busy, plus the fractional part.
    const whole = Math.floor(progress + 1e-9);
    if (whole) {
      pending = true;
      progress = Math.max(0, progress - whole);
    }
  }

  // Freeze the amount when the bag reaches the till. Split automatic
  // earnings in proportion to the sampled prints' rolled prices. Manual
  // clicks already have a GPU-adjusted payout and never consume a batch.
  function priceCart(order) {
    if (!(batchIncome > 0)) return;
    const samples = [order, ...order.extras].filter(sale => !sale.manual);
    const weight = samples.reduce((sum, sale) => sum + sale.value, 0);
    if (!(weight > 0)) return;
    order.batchCopies = Math.max(1, Math.round(batchCopies));
    for (const sale of samples) sale.value = batchIncome * (sale.value / weight);
    batchCopies = batchIncome = 0;
  }

  function next(available) {
    if (!pending) return null;
    // Smooth weighted round robin. A ready PC earns its share of this
    // print, the most owed PC prints, and everyone keeps their balance.
    let total = 0;
    for (const pc of available) if (pc.rate > 0) total += pc.rate;
    let winner = null, best = -Infinity;
    for (const pc of available) {
      if (!(pc.rate > 0)) continue;
      const score = (credit.get(pc) || 0) + pc.rate / total;
      credit.set(pc, score);
      if (score > best) { winner = pc; best = score; }
    }
    if (winner) {
      credit.set(winner, best - 1);
      pending = false;
    }
    return winner;
  }

  function reset() {
    progress = 0;
    pending = false;
    batchCopies = batchIncome = 0;
    credit = new WeakMap();
  }

  return { add, next, priceCart, reset };
}

// The belt samples a maximum of seven batches a second. Keep the physical
// rollers accelerating even then, with room left for the last territories.
// These are animation units only. makeProduction still owns every print.
export function printerMotion(copies, boost) {
  const stops = Math.log2(Math.max(1, boost));
  const drive = .58 * (1 - 2 ** (-.8 * stops)) + .42 * stops / (26 + stops);
  const throughput = Math.min(1, Math.log10(1 + copies) / 2.5);
  return {
    belt: 174 + 65 * throughput + 190 * drive,
    feed: .51 / (1 + 1.45 * drive),
    recovery: 4.3 + 4.2 * drive,
    rollers: .28 + 2.1 * drive,
  };
}
