// node tools/test-exchange.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createContext, Script } from "node:vm";

const scripts = ["data", "exchange", "game"].map(name => {
  const path = new URL(`../js/${name}.js`, import.meta.url);
  return new Script(readFileSync(path, "utf8"), { filename: path.pathname });
});

function game(store = new Map()) {
  const localStorage = { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) };
  const context = createContext({ localStorage });
  for (const script of scripts) script.runInContext(context);
  return new Script(`
    Math.random = () => 0.5;
    load();
    if (!G.projects.cookbook) feedRookieCard();
    ({ G, market: Exchange, tick, save, buySlot, buyProject, collectSource, moneyRate })
  `).runInContext(context);
}

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} should equal ${expected}`);
}

test("The first PC and startup never run an exchange. Buying the IPO opens trading", () => {
  const { G, market, tick, buySlot, buyProject } = game();
  G.money = 1e15;
  assert.ok(buySlot());
  G.stage = 1;
  assert.ok(buyProject("essays") && buyProject("startup"));
  G.gpus = 1;
  tick(60);
  assert.equal(market.open(), false);
  assert.equal(market.init(), null);
  assert.equal(market.companies.some(market.listed), false);
  assert.equal(market.trade("CHIP", "buy", 2), false);
  assert.equal(G.market, null);
  G.stage = 7;
  for (const id of ["enterprise", "b2b", "seriesa", "tickets", "weather"]) assert.ok(buyProject(id), id);
  assert.equal(market.open(), false);
  assert.ok(buyProject("ipo"));
  assert.ok(market.open() && market.trade("CHIP", "buy", 2));
  assert.ok(market.trade("FEED", "buy", 1));
  assert.equal(G.market.stocks.CHIP.shares, 2);
  assert.equal(G.market.stocks.FEED.shares, 1);
});

test("Existing traders keep their portfolios and the IPO still adds the player's stock", () => {
  const store = new Map();
  const old = game(store);
  old.G.money = 500;
  old.G.projects.startup = old.G.projects.ipo = true;
  assert.ok(old.market.trade("CHIP", "buy", 2));
  // Recreate a pre-pacing startup save, when FEED wasn't yet listed.
  delete old.G.pacing;
  delete old.G.projects.ipo;
  delete old.G.market.stocks.FEED;
  old.save();

  const { G, market } = game(store);
  assert.ok(market.open());
  assert.equal(G.market.stocks.CHIP.shares, 2);
  assert.equal(market.trade("FEED", "buy", 1), false);
  assert.equal(G.market.stocks.FEED, undefined);
  G.projects.ipo = true;
  assert.ok(market.trade("FEED", "buy", 1));
  assert.equal(G.market.stocks.CHIP.shares, 2);
});

test("Dormant quotes neither advance nor collect dividends before trading opens", () => {
  const { G, market, tick } = game();
  G.market = { stocks: {}, next: 4, realized: 0, dividends: 0 };
  tick(120);
  assert.equal(G.market.next, 4);
  assert.equal(G.market.dividends, 0);
  assert.equal(market.totals().income, 0);
  G.projects.ipo = true;
  tick(1.5);
  assert.equal(G.market.next, 124);
  assert.equal(G.market.stocks.CHIP.prices.length, 17);
});

test("With identical market noise, shortages, chip demand and training move quotes", () => {
  function quote(changes, train = false) {
    const { G, market, buySlot, buyProject, collectSource, tick } = game();
    G.money = 500;
    G.projects.ipo = true;
    assert.ok(buySlot());
    const { stocks } = market.init();
    Object.assign(G, changes);
    if (train) assert.ok(collectSource("homework") && buyProject("talk", "cookbook"));
    tick(12); // Supply shocks may both hit the first quote's 14% cap.
    return Object.fromEntries(Object.entries(stocks).map(([id, s]) => [id, market.current(s)]));
  }
  const baseline = quote({}), load = quote({ gpus: 5 }), trained = quote({}, true);
  assert.ok(load.CHIP > baseline.CHIP);
  assert.ok(quote({ gpus: 5, power: 1 }).GRID > load.GRID);
  assert.ok(quote({ water: 0 }).DRIP > baseline.DRIP);
  assert.ok(trained.FEED > baseline.FEED && trained.GARY < baseline.GARY);
});

test("Ticks pay dividends once alongside print income and resume on the saved quote clock", () => {
  const store = new Map();
  const { G, market, buySlot, moneyRate, tick, save } = game(store);
  G.money = 5000;
  G.projects.ipo = true;
  assert.ok(buySlot() && market.trade("CHIP", "buy", 10));
  const before = G.money, income = moneyRate(), dividend = 10 * 21.5 * 0.00025;
  close(market.totals().income, dividend);
  close(tick(4), 4 * income);
  close(G.market.dividends, 4 * dividend);
  close(G.earned, 4 * (income + dividend));
  close(G.money - before, G.earned);
  save();
  const restored = game(store);
  assert.equal(JSON.stringify(restored.G.market), JSON.stringify(G.market));
  const next = market.totals().income;
  restored.tick(1.5);
  close(restored.G.market.dividends, 4 * dividend + next * 1.5);
  close(restored.G.money - G.money, (income + next) * 1.5);
  restored.tick(140);
  assert.equal(restored.G.market.stocks.CHIP.prices.length, 32);
  assert.ok(restored.G.market.next > restored.G.t);
});

test("A long frame pays the same as each intermediate quote and the fractional remainder", () => {
  function simulate(steps) {
    const { G, market, tick } = game();
    G.projects.ipo = true;
    G.money = 100000;
    assert.ok(market.trade("CHIP", "buy", 1000));
    steps.forEach(dt => tick(dt));
    return G;
  }
  const long = simulate([12.5]), short = simulate([4, 4, 4, 0.5]);
  assert.equal(long.market.stocks.CHIP.prices.length, 17 + 3);
  assert.deepEqual(Array.from(long.market.stocks.CHIP.prices), Array.from(short.market.stocks.CHIP.prices));
  close(long.market.dividends, short.market.dividends);
  close(long.money, short.money);
  close(long.earned, short.earned);
});

test("Rejected orders leave the balance, shares, basis and earnings unchanged", () => {
  const { G, market } = game();
  G.projects.ipo = true;
  G.money = 100;
  assert.ok(market.trade("CHIP", "buy", 2));
  const snapshot = JSON.stringify(G);
  const orders = [["NOPE", "buy", 1], ["CHIP", "hold", 1], ["CHIP", "sell", 3], ["CHIP", "buy", 3]];
  for (const n of [NaN, Infinity, -1, 0, 0.1, "1", Number.MAX_VALUE]) orders.push(["CHIP", "buy", n]);
  for (const order of orders) {
    assert.equal(market.trade(...order), false, order.join(" "));
    assert.equal(JSON.stringify(G), snapshot);
  }
});

test("Partial sales release proportional basis and only positive gains increase lifetime earnings", () => {
  const { G, market } = game();
  G.projects.ipo = true;
  G.money = 1000;
  const m = market.init(), s = m.stocks.CHIP;
  function order(price, side, shares) {
    s.prices.push(price * 100);
    assert.ok(market.trade("CHIP", side, shares));
  }
  order(10, "buy", 10);
  order(15, "buy", 20);
  close(s.cost, 400);
  close(market.totals().profit, 50);
  order(18, "sell", 9);
  close(s.cost, 280);
  close(m.realized, 42);
  close(G.earned, 42);
  close(market.totals().profit, 98);
  order(10, "sell", 21);
  close(s.cost, 0);
  close(s.shares, 0);
  close(m.realized, -28);
  close(G.money, 972);
  close(G.earned, 42);
  close(market.totals().income, 0);
});

test("Tiny orders cannot consume a holding or buy for free at a huge balance", () => {
  const { G, market } = game();
  G.projects.ipo = true;
  G.money = 100;
  assert.ok(market.trade("CHIP", "buy", 1));
  G.money = 1e30;
  assert.equal(market.trade("CHIP", "buy", 1), false);
  assert.equal(market.trade("CHIP", "sell", 1), false);
  assert.equal(G.market.stocks.CHIP.shares, 1);
});

test("Large orders work without rounding small follow-up orders into extra shares", () => {
  const { G, market } = game();
  G.projects.ipo = true;
  G.money = 1e21;
  const lot = 2 ** 54;
  assert.ok(market.trade("CHIP", "buy", lot));
  G.money = 100;
  assert.equal(market.trade("CHIP", "buy", 3), false);
  assert.equal(market.trade("CHIP", "sell", 3), false);
  assert.equal(G.money, 100);
  assert.equal(G.market.stocks.CHIP.shares, lot);
  assert.ok(market.trade("CHIP", "sell", lot));
  assert.equal(G.market.stocks.CHIP.shares, 0);
});
