// Fictional companies. A quote is the price of one share in cents. Positions,
// average cost and quote history belong to the game save, never the open panel.
const Exchange = (() => {
  const companies = [
    { id: "CHIP", name: "Hot Silicon", color: "#ffbd52", yield: .00025,
      story: "New orders and faster chips drive demand.",
      value: w => 2150 + 1750 * w.fill + 275 * w.stage + 160 * w.compute },
    { id: "GRID", name: "Grid & Sons", color: "#b69cff", yield: .0004,
      story: "Heavy loads and power shortages lift electricity prices.",
      value: w => 1480 + 1090 * w.load + 1150 * w.short + 190 * w.stage },
    { id: "DRIP", name: "Last Drop Water", color: "#61c6ff", yield: .0005,
      story: "Scarce water raises the price. Refilling the tank cools it.",
      value: w => 1150 + 1990 * w.dry + 250 * w.stage + 430 * w.fill },
    { id: "GARY", name: "Gary’s Originals", color: "#ff8c93", yield: .0006,
      story: "Gary sells originals. More models and copies squeeze his margins.",
      value: w => 800 + 4700 / (1 + .10 * w.sources + .42 * w.fill + .05 * w.stage) },
    { id: "FEED", name: "Your company", color: "#50e69b", yield: .0003,
      story: "Training, successful blends and new PCs lift your share price.",
      value: w => 1200 + 150 * w.sources + 440 * w.blends + 175 * w.pcs + 600 * w.fill }
  ];
  const period = 4, samples = 32;
  const open = () => systemReady("market");
  const listed = c => open() && (c.id !== "FEED" || !!G.projects.ipo);
  function world() {
    return {
      stage: G.stage, fill: G.gpus / cap(), load: Math.min(G.gpus / Math.max(1, G.power), 1),
      short: 1 - powerEff(), dry: 1 - Math.min(1, G.water / tankCap()),
      compute: Math.log2(M.compute), sources: M.fed, pcs: M.printers.length,
      blends: M.printers.reduce((n, q) => n + q.blends.length, 0)
    };
  }
  // Existing businesses have been trading for a minute before the factory
  // opens. Run their premarket with the same cycle and noise as live quotes.
  // The player's IPO, in contrast, starts with a single opening print.
  function reprice(last, fundamental, i, time) {
    const cycle = .095 * Math.sin(time / (11 + i * 2) + i * 2.7);
    const target = fundamental * (1 + cycle);
    const move = .26 * (target - last) / last + (Math.random() - .5) * .035;
    return Math.max(1, Math.round(last * (1 + Math.min(.14, Math.max(-.14, move)))));
  }
  function init(startTime = G.t) {
    if (!open()) return null;
    const m = G.market ||= { stocks: {}, next: startTime + period, realized: 0, dividends: 0 };
    // An older save can contain quotes from before trading was unlocked.
    // Resume at today's prices without replaying the locked interval.
    if (m.next < startTime) m.next = startTime + period;
    for (const c of companies) {
      if (!listed(c) || m.stocks[c.id]) continue;
      const start = Math.round(c.value(world()));
      const prices = [start];
      if (c.id !== "FEED") {
        for (let t = -15 * period; t < 0; t += period) prices.push(reprice(prices.at(-1), start, companies.indexOf(c), startTime + t));
        prices.push(start); // opening auction clears at today's world valuation
      }
      m.stocks[c.id] = { prices, shares: 0, cost: 0 };
    }
    return m;
  }
  const current = s => s.prices.at(-1) / 100;
  const change = s => s.prices.length < 2 ? 0 : 100 * (s.prices.at(-1) / s.prices.at(-2) - 1);
  const worth = s => s.shares * current(s);
  function totals() {
    let value = 0, cost = 0, income = 0;
    if (G.market && open()) for (const c of companies) {
      const s = G.market.stocks[c.id];
      if (!listed(c) || !s?.shares) continue;
      value += worth(s);
      cost += s.cost;
      income += worth(s) * c.yield;
    }
    return { value, income, profit: value - cost };
  }
  function advance(dt) {
    let cursor = G.t - dt;
    const m = init(cursor);
    if (!m) return;
    // Accrue at each held price even when a long frame spans several quotes.
    const accrue = until => {
      const cash = totals().income * (until - cursor);
      if (cash > 0) { m.dividends += cash; earn(cash); }
      cursor = until;
    };
    const w = G.t >= m.next && world();
    while (G.t >= m.next) {
      accrue(m.next);
      companies.forEach((c, i) => {
        if (!listed(c)) return;
        const history = m.stocks[c.id].prices, last = history.at(-1);
        // Each sector drifts toward its current world valuation. A slower
        // business cycle and small independent orders keep quiet markets alive.
        history.push(reprice(last, c.value(w), i, m.next));
        if (history.length > samples) history.shift();
      });
      m.next += period;
    }
    accrue(G.t);
  }
  // Preview and execution reject the same orders, including amounts smaller
  // than the precision of very late-game cash or share balances.
  function order(id, side, qty) {
    const c = companies.find(v => v.id === id);
    if (!c || !listed(c) || !Number.isFinite(qty) || !Number.isInteger(qty) || qty <= 0) return false;
    const m = init(), s = m.stocks[id], cash = qty * current(s);
    if (!Number.isFinite(cash)) return false;
    if (side === "buy") {
      if (cash > G.money || G.money - cash === G.money || s.shares + qty - s.shares !== qty) return false;
    } else if (side === "sell") {
      if (qty > s.shares || s.shares - (s.shares - qty) !== qty ||
          !Number.isFinite(G.money + cash) || G.money + cash === G.money) return false;
    } else return false;
    return { m, s, cash };
  }
  function trade(id, side, qty) {
    const check = order(id, side, qty);
    if (!check) return false;
    const { m, s, cash } = check;
    if (side === "buy") {
      G.money -= cash;
      s.cost += cash;
      s.shares += qty;
    } else {
      const basis = s.cost * (qty / s.shares);
      m.realized += cash - basis;
      G.money += cash;
      G.earned += Math.max(0, cash - basis); // returning principal isn't new production
      s.cost -= basis;
      s.shares -= qty;
    }
    return true;
  }
  return { companies, open, listed, world, init, advance, current, change, worth, totals, order, trade };
})();
