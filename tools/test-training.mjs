// Run with node tools/test-training.mjs. Load the game's classic scripts in a fresh browser-like scope per test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createContext, Script } from "node:vm";

const scripts = ["data", "exchange", "game"].map(name => {
  const file = new URL(`../js/${name}.js`, import.meta.url);
  return new Script(readFileSync(file, "utf8"), { filename: file.pathname });
});
function scenario(name, check) {
  test(name, () => {
    const store = new Map();
    const localStorage = { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) };
    const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} should equal ${b}`);
    const context = createContext({ assert, close, localStorage });
    for (const script of scripts) script.runInContext(context);
    new Script("feedRookieCard()").runInContext(context);
    new Script(`(${check})()`, { filename: name }).runInContext(context);
  });
}

scenario("One bonus per placement, with recipes ahead of shared kinds", () => {
  const quote = (art, ...others) => {
    const get = key => FEEDS.find(p => p.feed.art === key);
    return blendQuote(get(art), others.map(get));
  };
  const plain = quote("painting", "tape");
  close(plain.gain, 1);
  close(plain.bonus, 0);
  assert.equal(plain.product.name, "Color Mix");
  const ordinary = quote("starter", "card", "painting");
  assert.equal(ordinary.product.name, "Rye Ball");
  assert.equal(ordinary.partner.feed.art, "card");
  close(ordinary.bonus, 0);
  close(ordinary.gain, .5);
  const shared = quote("painting", "card");
  close(shared.bonus, 2.5 * 0.3);
  close(shared.gain, 1 + shared.bonus);
  const named = quote("painting", "card", "album");
  assert.equal(named.recipe.name, "Family Portrait");
  assert.equal(named.partner.feed.art, "album");
  close(named.gain, 1 / 2 + 2.5 * 0.6);
  close(quote("album", "card", "diary").bonus, 1.25 * 0.6);
});

scenario("Ordinary copies on a multi-source PC cannot reveal a losing bonus", () => {
  const items = ["card", "album", "painting", "tape"].map(key => FEEDS.find(p => p.feed.art === key));
  const q = { items, blends: [blendQuote(items[1], items.slice(0, 1)), blendQuote(items[2], items.slice(0, 2))] };
  assert.equal(q.blends.at(-1).product.name, "Family Portrait");
  assert.equal(printMix(q, "painting").join(), "album,painting,tape");
  assert.equal(printMix(q, "card").join(), "card,album,tape");
});

scenario("A find waits for a free, one-time collection and stays in the shredder after reload", () => {
  G.money = 500;
  const p = nextFeed();
  assert.equal(collectSource(p.feed.art), false);
  assert.ok(buySlot());
  const cash = G.money;
  assert.equal(collectSource("diary"), false);
  assert.equal(buyFeed(p), false);
  assert.equal(buyProject(p.id, "cookbook"), false);
  assert.equal(G.money, cash);
  G.money = 0;
  assert.ok(collectSource(p.feed.art));
  assert.equal(collectSource(p.feed.art), false);
  assert.equal(G.clicks, 0);
  assert.equal(G.money, 0);
  assert.equal(canBuyProject(p), false);
  save();
  G = newState(); feedRookieCard();
  load();
  assert.ok(atScanner(nextFeed()));
  G.money = cash;
  assert.ok(buyFeed(p));
  assert.ok(buyProject(p.id, "cookbook"));
  assert.equal(G.scanned, null);
  assert.equal(collectSource("diary"), false);
  G.stage = 1;
  assert.equal(atScanner(nextFeed()), false);
  assert.ok(collectSource("diary"));
});

scenario("Previewing a PC is free and the drop quote includes any new hardware", () => {
  G.money = 800;
  assert.ok(buySlot());
  const source = nextFeed();
  assert.equal(trainingPlan(source, "cookbook"), null);
  assert.ok(collectSource(source.feed.art));
  const balance = G.money, price = projectCost(source), hardware = slotCost();
  assert.equal(trainingPlan(source, "missing"), null);
  assert.equal(trainingPlan(source, "new"), null);
  const box = trainingPlan(source, "box");
  assert.equal(box.total, price + hardware);
  assert.equal(box.allowed, true);
  const owned = trainingPlan(source, "cookbook");
  assert.equal(owned.total, price);
  assert.equal(owned.to.id, "cookbook");
  assert.equal(trainingPlan(source, "best").to.id, "cookbook");
  assert.equal(G.money, balance);
  assert.equal(G.slots, 1);
  assert.equal(G.bought.length, 0);
  G.money = price + hardware - 1;
  assert.equal(trainingPlan(source, "box").allowed, false);
  assert.equal(trainingPlan(source, "cookbook").allowed, true);
  G.money = price + hardware;
  assert.ok(buySlot());
  assert.equal(trainingPlan(source, "box"), null);
  const spare = trainingPlan(source, "new");
  assert.equal(spare.total, price);
  assert.ok(spare.allowed && buyProject(source.id, spare.to?.id));
  assert.equal(G.money, 0);
  assert.equal(G.printers[1][0], source.id);
  assert.equal(trainingPlan(source, "cookbook"), null);
});

scenario("Paid sources, placement choices, preview income and save replay", () => {
  G.money = 2e6;
  assert.equal(moneyRate(), 0);
  assert.equal(buyProject("talk", "best"), false);
  assert.ok(buySlot() && buySlot() && buyGpu(2));
  const place = (into, expected) => {
    const p = nextFeed(), before = moneyRate();
    if (!atScanner(p)) assert.ok(collectSource(p.feed.art));
    const q = M.printers.find(printer => printer.id === expected);
    const preview = (q ? gainInto(p, q) : gainNew(p)) * perWorth();
    assert.ok(buyProject(p.id, into));
    assert.equal(G.printers.find(ids => ids.includes(p.id))[0], expected);
    close(moneyRate() - before, preview);
  };
  const homework = nextFeed(), balance = G.money - projectCost(homework);
  assert.ok(collectSource("homework"));
  assert.ok(buyFeed(homework));
  assert.equal(buyProject(homework.id, "unknown"), false);
  delete G.auto.train; // Existing v3 saves predate the opt-in.
  delete G.scanned; // Paid sources in older saves stay in the hopper.
  save();
  G = newState(); feedRookieCard();
  load();
  assert.equal(G.auto.train, false);
  assert.ok(isBought(homework));
  assert.equal(trainingPlan(homework, "cookbook").total, 0);
  assert.equal(trainingPlan(homework, "new").total, 0);
  assert.equal(bestTarget(homework).id, "cookbook");
  place("best", "cookbook");
  close(G.money, balance);
  assert.equal(spareSlots(), 1);
  assert.equal(buyProject("internet", "best"), false); // Still on the laptop.
  G.stage = 1;
  const diary = nextFeed();
  close(gainInto(diary, M.printers[0]), gainNew(diary));
  assert.equal(bestTarget(diary).id, "cookbook"); // Tie keeps the empty PC free.
  place(undefined, "internet"); // Explicit new model overrides the recommendation.
  assert.equal(bestTarget(nextFeed()).id, "internet");
  place("cookbook", "cookbook"); // Explicit weaker mix, third source.
  G.stage = 2;
  place("best", "internet"); // Diary + album beats card + album.
  assert.equal(bestTarget(nextFeed()).id, "cookbook");
  assert.equal(bestTarget(nextFeed(), true), null); // Starter would do better alone.
  assert.ok(buySlot());
  place("best", "starter");
  const snapshot = () => JSON.stringify([G.printers, M.printers.map(q => [q.worth, q.blends]), moneyRate()]);
  const before = snapshot();
  G.auto.train = true;
  save();
  G = newState(); feedRookieCard();
  load();
  recalc();
  assert.equal(G.auto.train, true);
  assert.equal(snapshot(), before);
});

scenario("Clicks respect their printer and ticks pay the fleet exactly once", () => {
  G.money = 50000;
  G.stage = 1;
  assert.ok(buySlot() && collectSource("homework") && buyProject("talk", "cookbook"));
  assert.ok(buySlot() && collectSource("diary") && buyProject("internet"));
  const [mixed, plain] = M.printers;
  close(handCopy(mixed), 3.2);
  close(handCopy(plain), 1);
  close(handCopy(), (3.2 + 1.25) / (1 + 1.25));
  close(clickCopies(), 1);
  BOOST = 100;
  close(handCopy(mixed), 320);
  close(clickCopies(), 1);
  const before = G.money, earnings = (3.2 + 1.25) * 2.5;
  close(tick(2.5), earnings);
  close(G.money - before, earnings);
  close(G.earned, earnings);
});

scenario("All 23 sources can share a PC across the 13 stages", () => {
  G.money = 1e40;
  assert.ok(buySlot());
  const first = FEEDS[0].id;
  const recipes = new Set();
  for (let stage = 0; stage <= LAST; stage++) {
    G.stage = stage;
    while (nextFeed()?.stage <= stage) {
      const p = nextFeed(), q = M.printers[0];
      for (const other of q.items) {
        const a = blendQuote(p, [other]), b = blendQuote(other, [p]);
        assert.equal(a.recipe, b.recipe);
        if (a.recipe) recipes.add(a.recipe);
      }
      const expected = moneyRate() + gainInto(p, q) * perWorth();
      assert.ok(collectSource(p.feed.art) && buyFeed(p) && buyProject(p.id, first));
      close(moneyRate(), expected);
      const ids = JSON.stringify(G.printers);
      save();
      G = newState(); feedRookieCard();
      load();
      recalc();
      close(moneyRate(), expected);
      assert.equal(JSON.stringify(G.printers), ids);
    }
  }
  assert.equal(recipes.size, RECIPES.size);
  assert.equal(M.fed, FEEDS.length);
  assert.equal(M.printers.length, 1);
  assert.equal(nextFeed(), null);
});
