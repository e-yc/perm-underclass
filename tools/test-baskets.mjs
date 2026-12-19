import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createContext, runInContext } from "node:vm";
import { equipmentDetails } from "../js/equipment.js";
import { equipmentGroups } from "../js/upgrade-visuals.js";

function game() {
  const store = new Map();
  const localStorage = { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) };
  const context = createContext({ localStorage });
  for (const name of ["data", "recipes", "exchange", "game"]) {
    runInContext(readFileSync(new URL(`../js/${name}.js`, import.meta.url), "utf8"), context);
  }
  return runInContext(`feedRookieCard(); ({
    get state() { return G; }, get size() { return M.basketSize; },
    buyProject, buySlot, projectById, projectCost, canBuyProject, visibleProjects,
    moneyRate, copyRate, copyPrice, recalc, save, load,
  })`, context);
}

test("Box upgrades charge once at Mom's House and The Town, raising prices without changing throughput", () => {
  const g = game();
  g.state.money = 1e9;
  assert.ok(g.buySlot());
  assert.equal(g.size, 3);
  const rate = g.copyRate(), income = g.moneyRate(), price = g.copyPrice();
  for (const [id, name, stage, cost, size, factor] of [
    ["basket5", "Large Boxes", 2, 10000, 5, 1.1],
    ["basket8", "Jumbo Boxes", 5, 610000000, 8, 1.21],
  ]) {
    const p = g.projectById(id);
    assert.equal(p.name, name);
    assert.equal(p.lane, "biz");
    assert.equal(g.projectCost(p), cost);
    g.state.stage = stage - 1;
    assert.equal(g.buyProject(id), false);
    g.state.stage = stage;
    assert.ok(g.visibleProjects().includes(p));
    g.state.money = cost - 1;
    assert.equal(g.buyProject(id), false);
    g.state.money = cost;
    assert.ok(g.buyProject(id));
    assert.equal(g.state.money, 0);
    assert.equal(g.size, size);
    g.state.money = 1e9;
    assert.equal(g.buyProject(id), false);
    g.recalc();
    assert.equal(g.copyRate(), rate);
    assert.ok(Math.abs(g.copyPrice() / price - factor) < 1e-9);
    assert.ok(Math.abs(g.moneyRate() / income - factor) < 1e-9);
    g.save();
    g.state.projects = { cookbook: true };
    g.recalc();
    assert.equal(g.size, 3);
    g.load();
    assert.equal(g.size, size);
    assert.equal(g.buyProject(id), false);
  }
});

test("Existing businesses can add both box sizes in order without changing other sales prerequisites", () => {
  const g = game();
  g.state.stage = 7;
  g.state.slots = 1;
  g.state.money = 1e14;
  for (const id of ["essays", "startup", "enterprise", "b2b", "seriesa", "tickets", "weather", "ipo"]) {
    assert.ok(g.buyProject(id), id);
  }
  g.save();
  g.load();
  assert.equal(g.size, 3);
  assert.equal(g.buyProject("basket8"), false);
  assert.ok(g.canBuyProject(g.projectById("basket5")));
  // Same project order and eligibility checks used by Auto play.
  for (const p of g.visibleProjects()) if (!p.feed && !p.final) g.buyProject(p.id);
  assert.equal(g.size, 8);
  assert.equal(g.state.projects.basket5, true);
  assert.equal(g.state.projects.basket8, true);
  const ids = equipmentGroups.business.filter(id => g.projectById(id).fx.basketSize);
  assert.deepEqual(ids, ["basket5", "basket8"]);
  const booth = equipmentDetails("business", ids.map(g.projectById), {});
  assert.equal(booth.title, "Shipping station");
  assert.deepEqual(booth.effects, ["Copy prices ×1.21", "Boxes hold up to 8 prints."]);
});
