// Run with node --test tools/test-opening.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createContext, Script } from "node:vm";

const scripts = ["data", "exchange", "recipes", "game", "alchemy"].map(name => {
  const file = new URL(`../js/${name}.js`, import.meta.url);
  return new Script(readFileSync(file, "utf8"), { filename: file.pathname });
});

function scenario(name, check) {
  test(name, () => {
    const store = new Map();
    const localStorage = {
      getItem: key => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
      removeItem: key => store.delete(key),
    };
    const context = createContext({ assert, localStorage });
    for (const script of scripts) script.runInContext(context);
    // Enter through the real save loader, including when storage is empty.
    new Script(`load();\n${firstPC}\n(${check})()`, { filename: name }).runInContext(context);
  });
}

function firstPC() {
  assert.ok(feedRookieCard());
  assert.ok(printRookie());
  assert.equal(sellRookie(), 1);
  for (let i = 0; i < 9; i++) assert.equal(click(), 1);
  assert.equal(G.money, 10);
  assert.ok(buyProject("hands"));
  for (let i = 0; i < 15; i++) assert.equal(click(), 2);
  assert.equal(G.money, 30);
  assert.equal(moneyRate(), 0);
  assert.ok(buySlot());
}

scenario("An empty laptop produces nothing until the rookie card is fed and a copy is sold", () => {
  assert.equal(M.fed, 0);
  assert.deepEqual(G.printers, []);
  assert.equal(nextFeed().feed.art, "card");
  assert.equal(printRookie(), false);
  assert.equal(sellRookie(), 0);
  assert.equal(click(), 0);
  assert.equal(tick(60), 0);
  assert.equal(G.clicks, 0);
  for (const kind of ["chips", "sources", "electricity", "combos", "water", "news", "autoTrain", "market"]) {
    assert.equal(systemReady(kind), false, kind);
  }
  assert.ok(feedRookieCard());
  assert.equal(feedRookieCard(), false);
  assert.equal(click(), 0);
  save();
  load();
  assert.equal(M.fed, 1);
  assert.equal(G.slots, 0);
  assert.equal(collectSource("homework"), false);
  assert.ok(printRookie());
  assert.equal(printRookie(), false);
  assert.equal(G.listing.price, 1);
  assert.equal(click(), 0);
  assert.equal(tick(60), 0);
  assert.equal(G.earned, 0);
  save();
  load();
  assert.equal(printRookie(), false);
  assert.equal(G.money, 0);
  assert.equal(sellRookie(), 1);
  save();
  load();
  assert.equal(G.listing, null);
  assert.equal(sellRookie(), 0);
  assert.equal(printRookie(), false);
  assert.equal(G.clicks, 1);
  assert.equal(G.money, 1);
  assert.equal(G.earned, 1);
  assert.equal(click(), 1);
  assert.equal(G.money, 2);
  assert.equal(tick(60), 0);
});

scenario("Wiping an unsold copy restarts at the card on the desk", () => {
  assert.ok(feedRookieCard());
  assert.ok(printRookie());
  save();
  wipe();
  assert.equal(M.fed, 0);
  assert.equal(G.listing, null);
  load();
  assert.equal(sellRookie(), 0);
  assert.equal(printRookie(), false);
  assert.ok(feedRookieCard());
});

scenario("Manual sales pay for the first PC and its first shipment reveals chips", () => {
  firstPC();
  assert.equal(G.money, 0);
  assert.equal(G.earned, 40);
  assert.equal(G.clicks, 25);
  assert.equal(G.slots, 1);
  assert.equal(tick(1), 1);
  assert.equal(systemReady("chips"), false);
  G.seen.firstShipment = true;
  assert.equal(systemReady("chips"), true);
  assert.equal(systemReady("sources"), false);
  assert.equal(systemReady("electricity"), false);
  assert.equal(systemReady("water"), false);
});

scenario("Without a shipment callback, ten seconds of PC sales reveal and pay for a chip", () => {
  tick(60);
  firstPC();
  tick(9);
  save();
  load();
  assert.equal(systemReady("chips"), false);
  tick(1);
  assert.equal(systemReady("chips"), true);
  assert.ok(buyGpu(1));
  assert.equal(G.money, 0);
  assert.ok(moneyRate() > 1);
  assert.equal(systemReady("sources"), false);
});

scenario("Homework comes after the first expansion and an early recipe does not open combos", () => {
  firstPC();
  tick(10);
  assert.ok(buyGpu(1));
  const cost = expandCost();
  tick(Math.ceil(cost / moneyRate()));
  assert.equal(systemReady("sources"), false);
  assert.ok(expand());
  assert.equal(systemReady("sources"), true);
  assert.ok(collectSource("homework"));
  tick(10);
  assert.ok(buyProject("talk", "best"));
  assert.equal(M.fed, 2);
  save();
  load();
  assert.equal(systemReady("combos"), false);
  for (let stage = 2; stage <= 6; stage++) {
    G.money = expandCost();
    assert.ok(expand());
    assert.equal(systemReady("combos"), stage >= 3);
    assert.equal(systemReady("autoTrain"), false);
    assert.equal(visibleProjects().some(p => p.id === "intern"), stage >= 6);
  }
  G.money = projectCost(projectById("intern"));
  assert.ok(buyProject("intern"));
  assert.equal(M.autoGpu, true);
  assert.equal(systemReady("autoTrain"), true);
});

scenario("The town paper can open news without any sales upgrades", () => {
  firstPC();
  G.stage = 5;
  G.money = projectCost(projectById("newsroom"));
  assert.equal(systemReady("news"), false);
  assert.ok(buyProject("newsroom"));
  assert.equal(G.money, 0);
  save();
  load();
  assert.equal(systemReady("news"), true);
  assert.equal(systemReady("market"), false);
});

scenario("The sales chain opens trading only at IPO and never requires the town paper", () => {
  firstPC();
  G.money = 1e20;
  const sales = ["essays", "startup", "enterprise", "b2b", "seriesa", "tickets", "weather", "ipo"];
  for (let stage = 0; stage <= 7; stage++) {
    if (stage) assert.ok(expand());
    assert.equal(systemReady("market"), false);
    assert.equal(systemReady("news"), false);
    assert.equal(visibleProjects().some(p => p.id === "newsroom"), stage >= 5);
    if (stage < 5) assert.equal(buyProject("newsroom"), false);
    if (stage < 7) assert.equal(buyProject("ipo"), false);
    assert.ok(buyProject(sales[stage]), sales[stage]);
    if (stage === 1) {
      save();
      load();
      assert.equal(systemReady("market"), false);
    }
  }
  assert.equal(systemReady("market"), true);
  assert.equal(systemReady("news"), false);
  save();
  load();
  assert.equal(systemReady("news"), false);
  assert.equal(systemReady("market"), true);
});

scenario("Old untouched saves start at the desk while active players keep their progress", () => {
  const old = { v: 3, stage: 0, slots: 0, projects: { cookbook: true }, printers: [["cookbook"]] };
  localStorage.setItem(SAVE_KEY, JSON.stringify(old));
  load();
  assert.equal(M.fed, 0);
  assert.ok(feedRookieCard());
  localStorage.setItem(SAVE_KEY, JSON.stringify({ ...old, clicks: 3, earned: 3, money: 3 }));
  load();
  assert.equal(M.fed, 1);
  assert.equal(printRookie(), false);
  assert.equal(click(), 1);
  assert.equal(G.money, 4);
  localStorage.setItem(SAVE_KEY, JSON.stringify({ ...old, slots: 1, scanned: "talk" }));
  load();
  assert.equal(systemReady("chips"), true);
  assert.equal(systemReady("sources"), true);
  assert.equal(G.scanned, "talk");
});

scenario("Existing players keep their discovered combos before stage three", () => {
  localStorage.setItem(SAVE_KEY, JSON.stringify({
    v: 3, stage: 1, slots: 1, projects: { cookbook: true, talk: true },
    printers: [["cookbook", "talk"]], alchemy: [{ a: "card", b: "homework", art: "scorecard" }],
  }));
  load();
  assert.equal(systemReady("combos"), true);
  save();
  load();
  assert.equal(systemReady("combos"), true);
  assert.equal(G.alchemy[0].art, "scorecard");
});
