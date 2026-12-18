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
  const shared = quote("painting", "card");
  close(shared.bonus, 2.5 * 0.3);
  close(shared.gain, 1 + shared.bonus);
  const named = quote("painting", "card", "album");
  assert.equal(named.recipe.name, "Family Portrait");
  assert.equal(named.partner.feed.art, "album");
  close(named.gain, 1 / 2 + 2.5 * 0.6);
  close(quote("album", "card", "diary").bonus, 1.25 * 0.6);
});

scenario("Paid sources, placement choices, preview income and save replay", () => {
  G.money = 2e6;
  assert.equal(moneyRate(), 0);
  assert.equal(buyProject("talk", "best"), false);
  assert.ok(buySlot() && buySlot() && buyGpu(2));
  const place = (into, expected) => {
    const p = nextFeed(), before = moneyRate();
    const q = M.printers.find(printer => printer.id === expected);
    const preview = (q ? gainInto(p, q) : gainNew(p)) * perWorth();
    assert.ok(buyProject(p.id, into));
    assert.equal(G.printers.find(ids => ids.includes(p.id))[0], expected);
    close(moneyRate() - before, preview);
  };
  const homework = nextFeed(), balance = G.money - projectCost(homework);
  assert.ok(buyFeed(homework));
  assert.equal(buyProject(homework.id, "unknown"), false);
  delete G.auto.train; // Existing v3 saves predate the opt-in.
  save();
  G = newState();
  load();
  assert.equal(G.auto.train, false);
  assert.ok(isBought(homework));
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
  G = newState();
  load();
  recalc();
  assert.equal(G.auto.train, true);
  assert.equal(snapshot(), before);
});

scenario("Clicks respect their printer and ticks pay the fleet exactly once", () => {
  G.money = 50000;
  G.stage = 1;
  assert.ok(buySlot() && buyProject("talk", "cookbook") && buySlot() && buyProject("internet"));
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
      assert.ok(buyFeed(p) && buyProject(p.id, first));
      close(moneyRate(), expected);
      const ids = JSON.stringify(G.printers);
      save();
      G = newState();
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
