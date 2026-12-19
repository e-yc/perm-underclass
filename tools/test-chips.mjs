// Run with node --test tools/test-chips.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createContext, Script } from "node:vm";

const scripts = ["data", "exchange", "game"].map(name => {
  const file = new URL(`../js/${name}.js`, import.meta.url);
  return new Script(readFileSync(file, "utf8"), { filename: file.pathname });
});

function scenario(name, check, search = "") {
  test(name, () => {
    const store = new Map();
    const localStorage = { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) };
    const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} should equal ${b}`);
    const context = createContext({ assert, close, localStorage, URLSearchParams, location: { search } });
    for (const script of scripts) script.runInContext(context);
    new Script("feedRookieCard()").runInContext(context);
    new Script(`(${check})()`, { filename: name }).runInContext(context);
  });
}

const labScenario = (name, check) => scenario("Systems lab: " + name, check, "?stage=1&systems=shop");

scenario("Chip installation includes basic power independently of utility upgrades", () => {
  assert.equal(SYSTEMS_LAB, false);
  G.money = 5000;
  assert.ok(buySlot());
  close(installCost(1), 10);
  assert.ok(buyGpu(2));
  G.stage = 1;
  const quote = installCost(8), before = moneyRate(), gain = gpuCopies(8) * copyPrice();
  close(quote, bulkCost(GPU_BASE, 2, 8) + bulkCost(POWER_BASE, 5, 5));
  G.power = 0;
  G.water = 0;
  close(installCost(8), quote);
  close(moneyRate(), before);
  G.money = quote - .01;
  assert.equal(maxInstall(), 7);
  assert.equal(buyGpu(8), false);
  G.money = quote;
  assert.ok(buyGpu(8));
  close(G.money, 0);
  close(moneyRate(), before + gain);
  close(tick(10), (before + gain) * 10);
  click();
  assert.equal(G.water, 0);
  assert.equal(refillWater(), false);
  G.water = tankCap();
  assert.equal(overclock(), false);
  for (const k of ["chips", "water", "power"]) assert.equal(tapCrew(k), false);
  assert.equal(buyPower(1), false);
}, "?stage=1");

scenario("Four direct chip purchases scale with each territory, followed by Max", () => {
  for (const [stage, amounts] of [
    [0, [1, 2, 3, 4]],
    [1, [1, 2, 5, 10]],
    [2, [1, 3, 15, 75]],
    [LAST, [1, 5e11, 2.5e12, 1.25e13]],
  ]) {
    G.stage = stage;
    G.money = installCost(cap());
    assert.deepEqual(chipOrders(), [...amounts, cap()].map(n => ({ n, cost: installCost(n), canBuy: true })));
  }
});

scenario("A fixed chip order keeps its price during a shortfall while Max follows the budget", () => {
  G.stage = 1;
  G.gpus = 2;
  const price = installCost(10);
  G.money = price - .01;
  const [, , , fixed, max] = chipOrders();
  assert.deepEqual(fixed, { n: 10, cost: price, canBuy: false });
  assert.deepEqual(max, { n: 9, cost: installCost(9), canBuy: true });
  assert.equal(buyChipOrder(fixed), false);
  assert.equal(G.gpus, 2);
  close(G.money, price - .01);
  G.money = price;
  assert.ok(buyChipOrder(chipOrders()[3]));
  assert.equal(G.gpus, 12);
  close(G.money, 0);
  const orders = chipOrders();
  assert.deepEqual(orders[0], { n: 1, cost: installCost(1), canBuy: false });
  assert.deepEqual(orders[4], { n: 0, cost: 0, canBuy: false });
  assert.equal(buyChipOrder(orders[4]), false);
});

scenario("An oversized chip button never falls back to a smaller purchase", () => {
  G.stage = 1;
  G.gpus = cap() - 3;
  G.money = installCost(10);
  const [, , , fixed, max] = chipOrders();
  assert.deepEqual(fixed, { n: 10, cost: 0, canBuy: false });
  assert.equal(buyChipOrder(fixed), false);
  assert.equal(buyChipOrder({ n: 10, cost: installCost(10) }), false);
  assert.deepEqual(max, { n: 3, cost: installCost(3), canBuy: true });
  assert.ok(buyChipOrder(max));
  assert.equal(G.gpus, cap());
  assert.deepEqual(chipOrders(), [1, 2, 5, 10, 0].map(n => ({ n, cost: 0, canBuy: false })));
});

scenario("Max buys the displayed count after income arrives, and stale prices cannot be charged", () => {
  G.stage = 1;
  G.money = installCost(3);
  const [one, , , , max] = chipOrders();
  G.money = installCost(20);
  const remaining = G.money - max.cost;
  assert.ok(buyChipOrder(max));
  assert.equal(G.gpus, 3);
  assert.equal(buyChipOrder(one), false);
  assert.equal(G.gpus, 3);
  close(G.money, remaining);
});

scenario("Utilities need a working chip even in a territory with both upgrades", () => {
  G.stage = 4;
  G.money = expandCost();
  for (const kind of ["electricity", "water"]) assert.equal(utilityQuote(kind), null);
  assert.ok(buySlot());
  for (const kind of ["electricity", "water"]) {
    assert.equal(utilityQuote(kind), null);
    assert.equal(buyUtility(kind), false);
  }
  assert.ok(buyGpu(1));
  for (const kind of ["electricity", "water"]) assert.equal(utilityQuote(kind).level, 0);
  assert.equal(buyUtility("power"), false);
});

scenario("Electricity and water unlock in separate territories and only charge the displayed price", () => {
  G.money = 1e9;
  assert.ok(buySlot());
  tick(10);
  assert.ok(buyGpu(1));
  for (let stage = 0; stage <= 4; stage++) {
    assert.equal(G.stage, stage);
    for (const [kind, threshold] of [["electricity", 2], ["water", 4]]) {
      if (stage < threshold) {
        const cash = G.money;
        assert.equal(utilityQuote(kind), null);
        assert.equal(buyUtility(kind), false);
        close(G.money, cash);
      } else assert.equal(utilityQuote(kind).level, 0);
    }
    if (stage < 4) assert.ok(expand());
  }
  const { cost } = utilityQuote("electricity");
  assert.ok(Number.isInteger(cost));
  G.money = cost - .01;
  assert.equal(buyUtility("electricity", cost), false);
  close(G.money, cost - .01);
  G.money = cost;
  assert.ok(buyUtility("electricity", cost));
  close(G.money, 0);
  const nextCost = utilityQuote("electricity").cost;
  G.money = nextCost;
  assert.ok(nextCost > cost);
  assert.equal(buyUtility("electricity", cost), false);
  close(G.money, nextCost);
  assert.equal(G.utilities.electricity, 1);
});

scenario("Electricity speeds up chip work, water raises sale prices, and the next quotes include both", () => {
  G.stage = 4;
  G.money = expandCost();
  assert.ok(buySlot());
  const base = copyRate();
  assert.ok(buyGpu(2));
  const chipWork = copyRate() - base, price = copyPrice(), hand = clickValue();
  for (const kind of ["electricity", "water", "water", "electricity"]) {
    const { cost, gain, perPrint, perClick, extraCopies } = utilityQuote(kind);
    const prints = copyRate() * SPEED, chipPrints = gpuCopies() * SPEED;
    close(extraCopies, kind === "electricity" ? .1 * chipWork * SPEED : 0);
    const before = moneyRate(), priceBefore = copyPrice(), clickBefore = clickValue(), cash = G.money;
    assert.ok(buyUtility(kind, cost));
    close(G.money, cash - cost);
    close(copyRate() * SPEED, prints + extraCopies);
    close(gpuCopies() * SPEED, chipPrints + extraCopies);
    close(moneyRate(), before + gain / SPEED);
    close(copyPrice(), priceBefore + perPrint);
    close(clickValue(), clickBefore + perClick);
    close(copyRate(), base + chipWork * (1 + .1 * G.utilities.electricity));
    close(clickValue(), hand * (1 + .05 * G.utilities.water));
    close(copyPrice(), price * (1 + .05 * G.utilities.water));
  }
  const quote = gpuCopies(3) * copyPrice(), sales = moneyRate();
  assert.ok(buyGpu(3));
  close(moneyRate(), sales + quote);
  close(moneyRate(), (base + gpuCopies()) * copyPrice());
  close(tick(7.5), moneyRate() * 7.5);
  close(lastTickCopies, copyRate() * 7.5);
  assert.equal(G.clicks, 0);
}, "?speed=2");

scenario("At capacity both upgrades still work and persist across expansion and reload", () => {
  G.stage = 4;
  G.money = 2 * expandCost();
  assert.ok(buySlot());
  assert.ok(buyGpu(cap()));
  for (const kind of ["electricity", "water", "electricity"]) assert.ok(buyUtility(kind));
  const sales = moneyRate(), hand = clickValue();
  assert.ok(expand());
  save();
  G = newState(); feedRookieCard();
  load();
  assert.equal(G.stage, 5);
  assert.equal(G.utilities.electricity, 2);
  assert.equal(G.utilities.water, 1);
  close(clickValue(), hand);
  close(moneyRate(), sales);
});

labScenario("Comparison purchases stay separate from permanent utility levels", () => {
  G.money = 1000;
  assert.ok(buySlot());
  assert.ok(buyGpu(1));
  for (const kind of ["water", "electricity"]) {
    assert.equal(utilityQuote(kind), null);
    assert.equal(buyUtility(kind), false);
  }
});

scenario("An ordinary save keeps its chips and owned upgrades without residual utility effects", () => {
  assert.equal(SYSTEMS_LAB, false);
  localStorage.setItem(SAVE_KEY, JSON.stringify({
    v: 3, stage: 1, slots: 1, gpus: 40, power: 0, money: 900, water: 0, clockLeft: 12,
    projects: { gridbot: true, hose: true, poolloop: true, tabs: true },
  }));
  load();
  const normal = 1 + 40 * GPU_PCT * 2;
  close(G.money, 900);
  assert.equal(utilityQuote("water"), null);
  assert.equal(utilityQuote("electricity"), null);
  assert.deepEqual(G.utilities, { electricity: 0, water: 0 });
  assert.equal(demand(), "space");
  assert.equal(poweredChips(), 40);
  assert.equal(M.autoPower || M.autoWater, false);
  assert.equal(M.waterUse, 1);
  close(moneyRate(), normal);
  close(tick(30), 30 * normal);
  assert.equal(G.clockLeft, 0);
  save();
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
  assert.ok(saved.projects.gridbot && saved.projects.hose && saved.projects.poolloop);
  assert.equal(saved.gpus, 40);
}, "?systems=shop");

scenario("Previously purchased utilities stay active in early territories after migration", () => {
  localStorage.setItem(SAVE_KEY, JSON.stringify({
    v: 3, stage: 1, slots: 1, gpus: 2, utilities: { electricity: 1, water: 2 },
  }));
  load();
  assert.equal(utilityQuote("electricity").level, 1);
  assert.equal(utilityQuote("water").level, 2);
  close(copyRate(), 1 + 2 * GPU_PCT * 1.1);
  close(copyPrice(), 1.1);
});

scenario("One-time upgrades skip legacy utilities but retain chip automation and discounts", () => {
  G.stage = LAST;
  G.money = 1e35;
  for (const id of ["hose", "gridbot", "poolloop", "drought", "towers", "refreeze"]) {
    assert.equal(visibleProjects().some(p => p.id === id), false);
    assert.equal(buyProject(id), false);
  }
  for (const p of visibleProjects()) if (!p.feed && !p.final) assert.ok(buyProject(p.id), p.id);
  assert.ok(G.projects.intern && G.projects.costco && G.projects.factory && G.projects.overclock);
  assert.equal(M.autoGpu, true);
  close(M.gpuCost, .75 ** 2);
});

labScenario("Chip installs reuse spare power and charge for the exact shortfall", () => {
  const spare = G.power;
  G.money = installCost(2);
  close(G.money, bulkCost(gpuBase(), 0, 2));
  assert.ok(buyGpu(2));
  assert.equal(G.power, spare);
  G.stage = 2;
  G.projects.costco = true;
  recalc();
  const cost = bulkCost(GPU_BASE * .75, 2, 8) + bulkCost(POWER_BASE, spare, 10 - spare);
  close(installCost(8), cost);
  G.money = cost - .01;
  assert.equal(maxInstall(), 7);
  assert.equal(buyGpu(8), false);
  assert.deepEqual([G.gpus, G.power, G.money], [2, spare, cost - .01]);
  G.money = cost;
  assert.equal(maxInstall(), 8);
  assert.ok(buyGpu(Infinity, true));
  assert.deepEqual([G.gpus, G.power], [10, 10]);
  close(G.money, 0);
});

scenario("Max installs reach the final territory cap without rounding past the budget", () => {
  G.stage = LAST;
  const n = cap() - 1;
  G.money = installCost(n);
  assert.equal(maxInstall(), n);
  assert.ok(buyGpu(Infinity, true));
  assert.deepEqual([G.gpus, G.power, G.money], [n, n, 0]);
  G.money = installCost(1) * 10;
  assert.equal(maxInstall(), 1);
  assert.ok(buyGpu(Infinity, true));
  assert.equal(G.gpus, cap());
  assert.equal(G.power, cap());
  assert.equal(maxInstall(), 0);
  assert.equal(buyGpu(1), false);
});

labScenario("A legacy save at the chip cap can restore power without buying a chip", () => {
  localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 3, stage: 1, gpus: 40, power: 15, slots: 1, money: 5000 }));
  load();
  assert.equal(maxInstall(), 0);
  const before = moneyRate();
  assert.ok(buyPower(25));
  assert.equal(G.power, G.gpus);
  close(G.money, 5000 - bulkCost(POWER_BASE, 15, 25));
  assert.ok(moneyRate() > before);
});

labScenario("Overclock charges once, doubles only chip output and expires inside a tick", () => {
  G.money = 1000;
  assert.ok(buySlot());
  const base = moneyRate(), full = tankCap();
  assert.equal(overclock(), false);
  assert.equal(G.water, full);
  assert.ok(buyGpu(3));
  const normal = moneyRate(), boosted = base + 2 * (normal - base);
  G.water = full * .24;
  assert.equal(overclock(), false);
  close(G.water, full * .24);
  G.water = full;
  assert.equal(overclock(), true);
  close(G.water, full * .75);
  close(moneyRate(), boosted);
  close(copyRate() * copyPrice(), boosted);
  const cash = G.money;
  close(tick(12.5), boosted * 12.5);
  const remaining = G.water;
  assert.equal(overclock(), false);
  close(G.water, remaining);
  close(tick(4), boosted * 2.5 + normal * 1.5);
  close(G.money - cash, boosted * 15 + normal * 1.5);
  close(moneyRate(), normal);
  assert.ok(overclock());
});

labScenario("Empty water never throttles printing, and clicks and time recharge only up to capacity", () => {
  G.money = 1000;
  assert.ok(buySlot() && buyGpu(3));
  const normal = moneyRate(), full = tankCap();
  G.water = 0;
  close(moneyRate(), normal);
  close(tick(10), normal * 10);
  close(G.water / full, .05);
  click();
  close(G.water / full, .06);
  G.water = .995 * full;
  click();
  assert.equal(G.water, full);
  tick(10);
  assert.equal(G.water, full);
});

labScenario("Hose doubles passive recharge when enabled and water savings reduce activation cost", () => {
  G.stage = 3;
  G.gpus = 1;
  G.projects.hose = G.projects.poolloop = true;
  recalc();
  G.water = 0;
  tick(10);
  close(G.water / tankCap(), .10);
  G.auto.water = false;
  tick(10);
  close(G.water / tankCap(), .15);
  assert.ok(overclock());
  close(G.water / tankCap(), .025);
});

labScenario("Expanding keeps the same fraction of cooling reserve across all territories", () => {
  G.water = tankCap() * .37;
  for (let stage = 1; stage <= LAST; stage++) {
    G.money = expandCost();
    assert.ok(expand());
    assert.equal(G.stage, stage);
    close(G.water / tankCap(), .37);
  }
});

scenario("The intern saves ten percent of print income across ticks without raiding existing cash", () => {
  G.money = 5000;
  G.stage = 3;
  G.projects.intern = true;
  assert.ok(buySlot() && buyGpu(1));
  const balance = G.money, cost = installCost(1), rate = moneyRate();
  const first = tick(cost * 7 / rate);
  assert.equal(G.gpus, 1);
  const second = tick(cost * 4 / rate);
  assert.equal(G.gpus, 2);
  close(G.money, balance + first + second - cost);
  G.auto.gpu = false;
  tick(1000);
  assert.equal(G.gpus, 2);
});

labScenario("Grid Bot automatically overclocks only when its switch is on", () => {
  G.money = 5000;
  G.stage = 4;
  G.projects.gridbot = true;
  G.auto.power = false;
  assert.ok(buySlot() && buyGpu(2));
  G.water = tankCap();
  const normal = moneyRate();
  tick(1);
  close(moneyRate(), normal);
  assert.equal(G.water, tankCap());
  G.auto.power = true;
  tick(1);
  assert.ok(moneyRate() > normal);
  assert.ok(G.water < tankCap());
});

labScenario("An overclock survives a reload without charging twice or adding an extra tick", () => {
  G.money = 5000;
  assert.ok(buySlot() && buyGpu(1));
  const normal = clickValue();
  assert.ok(overclock());
  const active = clickValue();
  assert.ok(active > normal);
  for (let i = 0; i < 70; i++) tick(.1);
  const water = G.water;
  save();
  G = newState(); feedRookieCard();
  load();
  close(clickValue(), active);
  assert.equal(overclock(), false);
  close(G.water, water);
  for (let i = 0; i < 80; i++) tick(.1);
  close(clickValue(), normal);
  assert.ok(overclock());
});

labScenario("Boosted install previews match sales and paid refills only spend the quoted cost", () => {
  G.money = 5000;
  assert.ok(buySlot() && buyGpu(1) && overclock());
  const before = moneyRate(), gain = gpuCopies(2) * copyPrice();
  assert.ok(buyGpu(2));
  close(moneyRate(), before + gain);
  const price = refillCost(), water = G.water;
  G.money = price - .01;
  assert.equal(refillWater(), false);
  close(G.money, price - .01);
  close(G.water, water);
  G.money = price + 10;
  assert.ok(refillWater());
  assert.equal(G.water, tankCap());
  assert.equal(refillWater(), false);
  close(G.money, 10);
});
