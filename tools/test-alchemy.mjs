// Run with node --test tools/test-alchemy.mjs. Use the same classic script order as the game.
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
      getItem: key => store.get(key),
      setItem: (key, value) => store.set(key, value),
      removeItem: key => store.delete(key),
    };
    const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} should equal ${b}`);
    const context = createContext({ assert, close, localStorage });
    for (const script of scripts) script.runInContext(context);
    new Script("feedRookieCard()").runInContext(context);
    new Script(`${train}\n${legacyPC}\n${reload}\n(${check})()`, { filename: name }).runInContext(context);
  });
}

// Use the real scanner and placement flow. Leave the first two PCs available
// for assignment tests. Keep the Secret Notes and Portrait inputs separate.
function train(through, split = true) {
  G.stage = LAST;
  G.money = 1e40;
  assert.ok(buySlot());
  if (split) assert.ok(buySlot());
  while (nextFeed()) {
    const { id, feed: { art } } = nextFeed();
    let target = "cookbook";
    if (split) {
      if (art === "tape") assert.ok(buySlot());
      if (art === "homework" || art === "tape") target = undefined;
      else if (art === "starter") target = "talk";
      else if (art !== "diary" && art !== "painting") target = "tape";
    }
    assert.ok(collectSource(art) && buyProject(id, target), art);
    if (art === through) return;
  }
  assert.fail("Missing source " + through);
}
function reload() {
  save();
  G = newState(); feedRookieCard();
  load();
}
// Prior saves only held an ordered list of sources per PC. Re-create that
// format directly so these tests exercise migration, not today's drop rules.
function legacyPC(through) {
  G.stage = LAST;
  G.money = 1e40;
  G.slots = 1;
  G.printers = [FEEDS.slice(0, FEEDS.findIndex(p => p.feed.art === through) + 1).map(p => p.id)];
  for (const id of G.printers[0]) G.projects[id] = true;
  delete G.trainedWith;
  delete G.alchemy;
  delete G.featured;
  reload();
}

scenario("Paid and scanned sources are unavailable until successfully trained", () => {
  assert.equal(Alchemy.count(), 0);
  assert.equal(Alchemy.known("card"), true);
  G.money = 500;
  assert.ok(buySlot() && collectSource("homework") && buyFeed(nextFeed()));
  assert.equal(buyProject("talk", "nonexistent"), false);
  for (const art of ["homework", "card", "scorecard", "card+homework", "__proto__", null, ["homework"]]) {
    assert.equal(Alchemy.combine("card", art), null);
    assert.equal(Alchemy.collect(art), false);
  }
  assert.equal(Alchemy.known("homework"), false);
  assert.ok(buyProject("talk", "cookbook"));
  assert.equal(Alchemy.known("homework"), true);
  assert.equal(Alchemy.known("scorecard"), true);
  const before = JSON.stringify(G);
  const repeat = Alchemy.combine("homework", "card");
  assert.equal(repeat.fresh, false);
  assert.equal(repeat.product, PRINT_BY_ART.get("scorecard"));
  assert.equal(Alchemy.collect("scorecard"), false);
  assert.equal(JSON.stringify(G), before);
});

scenario("Only placement winners are backfilled after loading an older save or jumping stages", () => {
  legacyPC("painting");
  const order = () => Alchemy.entries().map(e => e.product.art);
  const placed = order();
  assert.equal(placed.length, 6);
  assert.equal(placed[0], "mix_album_painting");
  assert.ok(placed.includes("mix_album_card"));
  assert.ok(!placed.includes("mix_card_painting")); // same kind loses to Family Portrait
  assert.ok(!placed.includes("mix_album_diary")); // first recipe wins
  const income = moneyRate();
  delete G.alchemy;
  delete G.featured;
  reload();
  assert.deepEqual(order(), placed);
  close(moneyRate(), income);
  assert.deepEqual(G.featured, {});
  G = newState(); feedRookieCard();
  G.stage = 3;
  for (const p of PROJECTS) if (p.stage < G.stage) G.projects[p.id] = true;
  mendPrinters();
  recalc();
  assert.deepEqual(order(), ["mix_album_card", "secret"]);
});

scenario("Album combines with Private League on the monitor, never the Diary hidden inside it", () => {
  train("tape"); // Card + Diary, Homework and Tape on three separate PCs.
  const pc = M.printers[0], p = nextFeed(), before = moneyRate(), count = Alchemy.count();
  assert.equal(pc.monitor, "mix_card_diary");
  assert.equal(Recipes.get("diary", p.feed.art).art, "mix_album_diary");
  const quote = placementQuote(p, pc);
  assert.equal(quote.partnerArt, pc.monitor);
  assert.equal(quote.product.art, "envelope");
  assert.ok(quote.bonus > 0);
  assert.ok(collectSource("album") && buyProject(p.id, pc.id));
  const check = () => {
    const q = M.printers[0];
    assert.equal(q.monitor, "envelope");
    assert.equal(q.featured, q.monitor);
    assert.equal(Alchemy.count(), count + 1);
    assert.deepEqual(G.alchemy.at(-1), { a: "album", b: "mix_card_diary", art: "envelope" });
    assert.ok(Alchemy.known("album") && !Alchemy.known("mix_album_diary"));
    assert.deepEqual(printMix(q, "album"), ["album"]);
    assert.deepEqual(printMix(q, "card"), ["card", "diary"]);
    close(moneyRate() - before, quote.gain * perWorth());
  };
  check();
  reload();
  check();
});

scenario("An explicitly saved miss stays a miss when the same inputs can now make Fan Mail", () => {
  train("tape");
  const p = nextFeed();
  G.projects[p.id] = true;
  G.printers[0].push(p.id);
  G.trainedWith[p.id] = { partner: "mix_card_diary", result: null };
  reload();
  assert.equal(Alchemy.known("envelope"), false);
  assert.equal(M.printers[0].monitor, "mix_card_diary");
  const before = moneyRate();
  assert.equal(Alchemy.combine("album", "mix_card_diary").product.art, "envelope");
  reload();
  assert.equal(Alchemy.known("envelope"), true);
  assert.equal(M.printers[0].monitor, "mix_card_diary");
  close(moneyRate(), before);
});

scenario("Previously missed drops stay missed, including after discovering their new recipe in the lab", () => {
  train("homework", false);
  const p = nextFeed();
  // Old monitor saves stored only the partner string. Box Score + Diary
  // had no recipe and therefore never paid a bonus for the third source.
  G.projects[p.id] = true;
  G.printers[0].push(p.id);
  G.trainedWith = { talk: "card", internet: "scorecard" };
  reload();
  assert.deepEqual(G.trainedWith.internet, { partner: "scorecard", result: null });
  assert.equal(M.printers[0].monitor, "scorecard");
  assert.equal(Alchemy.known("scout"), false);
  const before = moneyRate();
  assert.equal(Alchemy.combine("scorecard", "diary").product.art, "scout");
  reload();
  assert.equal(Alchemy.known("scout"), true);
  assert.equal(M.printers[0].monitor, "scorecard");
  close(moneyRate(), before);
});

scenario("Consecutive drops on Box Score reach Showtime Snacks with matching previews after every reload", () => {
  train("homework", false);
  for (const [source, result] of [["diary", "scout"], ["tape", "replay"], ["album", "highlights"], ["starter", "popcorn"]]) {
    const p = nextFeed(), q = M.printers[0], before = moneyRate(), quote = placementQuote(p, q);
    assert.equal(p.feed.art, source);
    assert.equal(quote.partnerArt, q.monitor);
    assert.equal(quote.product.art, result);
    assert.ok(collectSource(source) && buyProject(p.id, "best"));
    reload();
    assert.equal(M.printers[0].featured, result);
    assert.equal(Alchemy.known(result), true);
    assert.deepEqual(G.trainedWith[p.id], { partner: q.monitor, result });
    close(moneyRate() - before, quote.gain * perWorth());
  }
  assert.equal(Recipes.get("popcorn", "game").art, "arcade");
});

scenario("An unassigned Secret Notes chains into Audio Diary with the visible parents and one quality bonus", () => {
  train("homework");
  assert.ok(collectSource("diary") && buyProject(nextFeed().id, "talk"));
  const pc = M.printers[1], p = nextFeed(), before = moneyRate();
  assert.equal(pc.featured, undefined);
  assert.equal(pc.monitor, "secret");
  const quote = placementQuote(p, pc);
  assert.equal(quote.partnerArt, "secret");
  assert.equal(quote.product.art, "audio");
  assert.ok(collectSource("tape") && buyProject(p.id, pc.id));
  const check = () => {
    const q = M.printers[1];
    assert.equal(q.monitor, "audio");
    assert.equal(q.featured, "audio");
    assert.deepEqual(G.alchemy.at(-1), { a: "secret", b: "tape", art: "audio" });
    close(q.worth, q.baseWorth * (1 + qualityBonus("audio")));
    close(moneyRate() - before, quote.gain * perWorth());
  };
  check();
  reload();
  check();
});

scenario("A zero-match milestone uses the loaded creation even when built on other PCs", () => {
  train("seeds");
  Alchemy.combine("diary", "homework");
  Alchemy.combine("album", "painting");
  Alchemy.combine("secret", "mix_album_painting");
  assert.ok(Alchemy.assign("vault", "cookbook"));
  const pc = M.printers[0], p = nextFeed(), before = moneyRate(), count = Alchemy.count();
  const quote = placementQuote(p, pc);
  assert.equal(quote.partnerArt, "vault");
  assert.equal(quote.product.art, "mix_diary_mammoth");
  assert.equal(quote.bonus, 0);
  assert.ok(collectSource("mammoth") && buyProject(p.id, pc.id));
  const check = () => {
    assert.equal(Alchemy.count(), count + 1);
    assert.equal(Alchemy.known("mix_card_mammoth"), false);
    assert.deepEqual(G.alchemy.at(-1), { a: "mammoth", b: "vault", art: "mix_diary_mammoth" });
    assert.equal(M.printers[0].featured, "mix_diary_mammoth");
    close(moneyRate() - before, quote.gain * perWorth());
  };
  check();
  reload();
  check();
});

scenario("A sale can prove a direct print, never a reserved shortcut or a deep result", () => {
  train("itself");
  const before = JSON.stringify([G.money, G.earned, G.printers, M, moneyRate()]);
  assert.equal(Alchemy.collect("card"), false);
  assert.equal(Alchemy.collect("vault"), false);
  assert.equal(Alchemy.collect("mix_homework_tape"), true);
  assert.equal(Alchemy.collect("mix_homework_tape"), false);
  assert.equal(Alchemy.combine("homework", "tape").fresh, false);
  for (const [a, b] of [["album", "laws"], ["album", "statue"], ["bonsai", "itself"], ["bonsai", "game"]]) {
    const art = "mix_" + a + "_" + b;
    const direct = Alchemy.combine(a, b).product;
    assert.equal(Recipes.quality(direct.art), 1);
    assert.notEqual(direct.art, art);
    assert.equal(Alchemy.collect(art), false);
    assert.equal(Alchemy.known(art), false);
  }
  assert.equal(JSON.stringify([G.money, G.earned, G.printers, M, moneyRate()]), before);
});

scenario("Putting Laws on a PC opened by Album cannot bypass the Vault", () => {
  train("tape", false);
  const album = nextFeed();
  assert.ok(buySlot() && collectSource("album") && buyProject(album.id));
  while (nextFeed().feed.art !== "laws") {
    const p = nextFeed();
    assert.ok(collectSource(p.feed.art) && buyProject(p.id, "cookbook"));
  }
  const count = Alchemy.count();
  const quote = placementQuote(nextFeed(), M.printers[1]), before = moneyRate();
  assert.equal(quote.product.art, "passport");
  assert.ok(collectSource("laws") && buyProject(nextFeed().id, album.id));
  for (let i = 0; i < 2; i++) {
    if (i) reload();
    assert.equal(Alchemy.count(), count + 1);
    assert.equal(Alchemy.known("passport"), true);
    assert.equal(Alchemy.known("mix_album_laws"), false);
    assert.equal(M.printers[1].monitor, "passport");
    assert.deepEqual(printMix(M.printers[1], "album"), ["album", "laws"]);
    close(moneyRate() - before, quote.gain * perWorth());
  }
});

scenario("A finish survives discovery, alternate recipes, reload and assignment on different PCs", () => {
  const art = "mix_album_diary";
  const { quality, rarity, finish: { id, points } } = Recipes.profile(art);
  train("painting");
  assert.ok(Alchemy.combine("diary", "homework").fresh);
  assert.ok(Alchemy.combine("secret", "album").fresh);
  const first = Alchemy.entries();
  assert.equal(first[0].product.art, art);
  assert.equal(Alchemy.combine("diary", "album").fresh, false);
  assert.equal(Alchemy.collect(art), false);
  for (const q of M.printers) assert.ok(Alchemy.assign(art, q.id));
  reload();
  assert.deepEqual(Alchemy.entries(), first);
  for (const q of M.printers) {
    const copy = comboPrint(q, q.featured, true, true);
    assert.deepEqual([copy.quality, copy.rarity, copy.finish], [quality, rarity, id]);
    close(q.worth / q.baseWorth, 1 + (quality * 5 + points) / 100);
  }
});

scenario("Cross-PC ancestry survives a round trip through the Vault to tier six", () => {
  train("itself");
  const path = [
    ["homework", "diary", "secret"],
    ["album", "painting", "mix_album_painting"],
    ["secret", "mix_album_painting", "vault"],
    ["vault", "album", "mix_album_laws"],
    ["mix_album_laws", "bonsai", "mix_album_statue"],
    ["mix_album_statue", "itself", "mix_bonsai_itself"],
    ["mix_bonsai_itself", "game", "mix_bonsai_game"],
  ];
  const before = Alchemy.count(), rate = moneyRate();
  for (const [a, b, art] of path) {
    assert.equal(Alchemy.known(art), false);
    const { product, fresh } = Alchemy.combine(a, b);
    assert.equal(fresh, true);
    assert.equal(product, PRINT_BY_ART.get(art));
    assert.equal(Alchemy.combine(b, a).fresh, false);
    assert.equal(Alchemy.known(art), true);
    const newest = Alchemy.entries()[0];
    assert.equal(newest.product, product);
    assert.deepEqual([newest.a, newest.b], [a, b].sort());
  }
  assert.equal(Alchemy.count(), before + path.length);
  assert.equal(moneyRate(), rate);
  const history = Alchemy.entries();
  reload();
  assert.deepEqual(Alchemy.entries(), history);
  assert.equal(moneyRate(), rate);
  wipe();
  load();
  assert.equal(Alchemy.count(), 0);
  assert.equal(Alchemy.known("vault"), false);
});

scenario("One feature per PC allows equal bonuses and rejects downgrades or stacked payouts", () => {
  train("starter");
  // A separate PC leaves Private League available for same-tier assignment.
  assert.ok(buySlot() && collectSource("painting") && buyProject(nextFeed().id));
  G.money = 100; // Keep a stray payout visible at this balance.
  assert.equal(Alchemy.assign("card", "cookbook"), false);
  assert.equal(Alchemy.assign("secret", "cookbook"), false);
  assert.ok(Alchemy.combine("homework", "diary").fresh);
  assert.ok(Alchemy.combine("album", "painting").fresh);
  assert.ok(Alchemy.combine("secret", "mix_album_painting").fresh);
  assert.equal(Alchemy.assign("secret", "internet"), false); // trained on a PC, not a PC itself
  const original = moneyRate(), balance = G.money;
  assert.ok(Alchemy.assign("secret", "cookbook"));
  const tierOne = moneyRate();
  assert.ok(tierOne > original);
  assert.equal(Alchemy.assign("secret", "cookbook"), false);
  assert.ok(Alchemy.assign("mix_card_diary", "cookbook")); // same tier and finish
  assert.equal(moneyRate(), tierOne);
  assert.ok(Alchemy.assign("mix_album_painting", "cookbook"));
  const pc = M.printers[0];
  const improvement = Recipes.profile(pc.featured).finish.points - Recipes.profile("secret").finish.points;
  close(moneyRate() - tierOne, pc.baseWorth * pc.rate * perWorth() * improvement / 100);
  assert.equal(Alchemy.assign("secret", "cookbook"), false); // weaker finish at the same tier
  assert.ok(Alchemy.assign("vault", "cookbook"));
  const tierTwo = moneyRate();
  assert.ok(tierTwo > tierOne);
  assert.equal(Alchemy.assign("secret", "cookbook"), false);
  assert.equal(moneyRate(), tierTwo);
  assert.ok(Alchemy.assign("vault", "talk"));
  const fleet = moneyRate();
  assert.ok(fleet > tierTwo);
  assert.equal(G.money, balance);
  close(tick(2), 2 * fleet);
  reload();
  assert.deepEqual(G.featured, { cookbook: "vault", talk: "vault" });
  assert.equal(moneyRate(), fleet);
  assert.equal(Alchemy.assign("vault", "talk"), false);
  assert.equal(moneyRate(), fleet);
  close(G.money, balance + 2 * fleet);
  close(G.earned, 2 * fleet);
  wipe();
  assert.deepEqual(G.featured, {});
});

scenario("Restore discards cycles, missing ancestors, changed results and corrupt features", () => {
  train("painting");
  const placed = Alchemy.count();
  G.alchemy = [
    null, "vault", [], { a: [], b: "card", art: "secret" },
    { a: "vault", b: "album", art: "mix_album_laws" },
    { a: "secret", b: "mix_album_painting", art: "vault" }, // only earned later
    { a: "album", b: "painting", art: "secret" },
    { a: "album", b: "painting", art: "mix_album_painting" },
    { a: "diary", b: "homework", art: "secret" },
    { a: "homework", b: "diary", art: "secret" },
    { a: "bonsai", b: "game", art: "mix_bonsai_game" },
    { a: "card", b: "wave", art: "mix_card_wave" },
  ];
  G.featured = { cookbook: "vault", talk: "secret", internet: "secret", bogus: "card" };
  reload();
  assert.equal(Alchemy.count(), placed + 2);
  for (const art of ["vault", "mix_album_laws", "mix_bonsai_game", "mix_card_wave"]) {
    assert.equal(Alchemy.known(art), false);
  }
  assert.deepEqual(G.featured, { talk: "secret" });
  const history = Alchemy.entries();
  reload();
  assert.deepEqual(Alchemy.entries(), history);
  G.alchemy = { secret: true };
  G.featured = "secret";
  reload();
  assert.equal(Alchemy.count(), placed);
  assert.deepEqual(G.featured, {});
});

scenario("Two independent celestial paths converge once, carry their real lineage and pay a single cosmic bonus", () => {
  legacyPC("itself");
  function make(id) {
    if (Alchemy.known(id)) return;
    const pair = Recipes.parents(id);
    pair.forEach(make);
    assert.equal(Alchemy.combine(...pair).product.art, id);
  }
  make("world");
  assert.equal(Alchemy.combine("radio", "world"), null);
  assert.equal(Alchemy.collect("engine"), false);
  make("radio");
  assert.ok(Alchemy.assign("world", "cookbook"));
  assert.equal(Alchemy.combine("radio", "world").fresh, true);
  assert.equal(Alchemy.combine("world", "radio").fresh, false);
  assert.ok(Alchemy.assign("engine", "cookbook"));
  assert.equal(Alchemy.assign("radio", "cookbook"), false);
  const history = Alchemy.entries();
  reload();
  assert.deepEqual(Alchemy.entries(), history);
  const pc = M.printers[0], copy = comboPrint(pc, pc.featured, true, true);
  assert.deepEqual([copy.print, copy.quality, copy.rarity, copy.finish], ["engine", 8, "Cosmic", "prismatic"]);
  close(pc.worth, pc.baseWorth * 1.44);
});

scenario("The 300 workshop recipes each introduce a distinct item one tier above their inputs", () => {
  const pairs = new Set(), names = new Set();
  for (const print of [...COLLECTION_PRINTS, ...RARE_PRINTS, ...MIDDLE_PRINTS]) {
    const [a, b] = print.parents;
    assert.equal(Recipes.get(a, b), print);
    assert.equal(Recipes.quality(print.art), Math.max(Recipes.quality(a), Recipes.quality(b)) + 1);
    assert.equal(!!Recipes.base(print.art), print.quality === 1);
    names.add(print.name);
    pairs.add(pairKey(a, b));
  }
  assert.equal(pairs.size, 300);
  assert.equal(names.size, 300);
  assert.equal(MIDDLE_PRINTS.length, 100);
  assert.deepEqual([1, 2, 3, 4, 5].map(n => MIDDLE_PRINTS.filter(p => p.quality === n).length), [17, 23, 30, 19, 11]);
  assert.equal(RARE_PRINTS.length, 100);
  assert.ok(RARE_PRINTS.every(p => p.quality >= 6 && p.parents.every(a => Recipes.quality(a) > 0)));
  assert.equal(RARE_PRINTS.filter(p => p.quality >= 8).length, 60);
});

scenario("Clockwork Cosmos requires both cosmic prints and stays loaded after a save", () => {
  legacyPC("itself");
  function make(id) {
    if (Alchemy.known(id)) return;
    const pair = Recipes.parents(id);
    pair.forEach(make);
    assert.equal(Alchemy.combine(...pair).product.art, id);
  }
  make("engine");
  assert.equal(Alchemy.combine("engine", "portal"), null);
  make("portal");
  assert.ok(Alchemy.assign("engine", "cookbook"));
  assert.equal(Alchemy.combine("portal", "engine").product.art, "orrery");
  assert.ok(Alchemy.assign("orrery", "cookbook"));
  reload();
  const pc = M.printers[0], copy = comboPrint(pc, pc.featured, true, true);
  assert.deepEqual([copy.print, copy.quality, copy.rarity, copy.finish], ["orrery", 9, "Eternal", "prismatic"]);
  close(pc.worth, pc.baseWorth * 1.49);
});

scenario("The Infinity Engine needs both Transcendent branches and keeps its premium across reloads", () => {
  legacyPC("itself");
  function make(id) {
    if (Alchemy.known(id)) return;
    const pair = Recipes.parents(id);
    pair.forEach(make);
    assert.equal(Alchemy.combine(...pair).product.art, id);
  }
  make("cosmicegg");
  assert.equal(Alchemy.known("orrery"), true);
  assert.equal(Alchemy.combine("cosmicegg", "lotusgem"), null);
  assert.ok(Alchemy.assign("cosmicegg", "cookbook"));
  reload();
  make("lotusgem");
  assert.equal(Alchemy.combine("lotusgem", "cosmicegg").product.art, "infinity");
  assert.ok(Alchemy.assign("infinity", "cookbook"));
  assert.equal(Alchemy.assign("lotusgem", "cookbook"), false);
  reload();
  const pc = M.printers[0], copy = comboPrint(pc, pc.featured, true, true);
  assert.deepEqual([copy.print, copy.quality, copy.rarity, copy.finish], ["infinity", 12, "Infinite", "prismatic"]);
  close(pc.worth, pc.baseWorth * 1.64);
});

scenario("Every reachable monitor accepts drops through Voice, and every tier below ten through Movies", () => {
  // Discover every possible result before moving to the next source.
  // A player can load any of them from another PC before making a drop.
  const known = new Set(), sources = [];
  let early = 0, middle = 0, gated = 0;
  for (const source of FEEDS) {
    const input = source.feed.art;
    G.stage = source.stage;
    G.money = 1e40;
    const start = G;
    for (const monitor of known) {
      // Isolate the target PC. Keep other sources on a second machine so
      // they cannot accidentally supply a hidden ingredient or its payout.
      const host = Recipes.quality(monitor) ? sources[0] : sources.find(p => p.feed.art === monitor);
      const rest = sources.filter(p => p !== host).map(p => p.id);
      const printers = rest.length ? [[host.id], rest] : [[host.id]];
      G = { ...start, printers, slots: printers.length, projects: { ...start.projects },
        alchemy: start.alchemy.slice(), trainedWith: {}, featured: {} };
      recalc();
      if (Recipes.quality(monitor)) assert.ok(Alchemy.assign(monitor, host.id));
      const pc = M.printers[0], quote = placementQuote(source, pc);
      const expected = Recipes.get(monitor, input), key = pairKey(monitor, input);
      assert.equal(pc.monitor, monitor);
      assert.equal(quote.partnerArt, monitor);
      assert.equal(quote.product, expected, key);
      if (sources.length < 10) early++;
      else middle++;
      if (!expected) {
        assert.ok(sources.length >= 10 && Recipes.quality(monitor) >= 10, key);
        gated++;
      }
      assert.ok(collectSource(input) && buyProject(source.id, pc.id), key);
      assert.equal(M.printers[0].monitor, expected?.art ?? monitor, key);
      assert.deepEqual(G.trainedWith[source.id], { partner: monitor, result: expected?.art ?? null });
      const actual = pc.rate * (M.printers[0].worth - pc.worth);
      close(actual / quote.gain, 1);
    }
    G = start;
    G.projects[source.id] = true;
    sources.push(source);
    known.add(input);
    // Iterating a Set visits new results too. Each branch appears under
    // both parents, so the last parent visited can always open the recipe.
    for (const a of known) for (const { partner, product } of Recipes.branches(a)) {
      if (!known.has(partner) || known.has(product.art)) continue;
      assert.ok(Alchemy.combine(a, partner).fresh);
      known.add(product.art);
    }
    assert.ok(!known.has("infinity"));
    if (input === "movies") break;
  }
  assert.deepEqual([early, middle, gated], [594, 1898, 34]);
});

scenario("All 578 creations are reachable and 253 distinct source pairs preserve the 17 deeper unlocks", () => {
  train("itself");
  let reserved = 0;
  const direct = new Set();
  for (const [key, product] of DISCOVERIES) {
    const [a, b] = key.split("+");
    const first = Alchemy.combine(a, b).product;
    direct.add(first.art);
    if (Recipes.base(product.art)) {
      assert.equal(first, product);
    } else {
      reserved++;
      assert.equal(Recipes.quality(first.art), 1);
      assert.notEqual(first.art, product.art);
      assert.equal(Alchemy.collect(product.art), false);
    }
  }
  assert.equal(direct.size, 253);
  assert.equal(reserved, 17);
  const byTier = [...PRINT_BY_ART.keys()].sort((a, b) => Recipes.quality(a) - Recipes.quality(b));
  for (const art of byTier) {
    const [a, b] = Recipes.parents(art);
    assert.ok(Recipes.quality(art) > Math.max(Recipes.quality(a), Recipes.quality(b)));
    assert.equal(Alchemy.combine(b, a)?.product, PRINT_BY_ART.get(art), art);
    assert.equal(Alchemy.combine(a, b).fresh, false);
  }
  assert.equal(Alchemy.count(), 578);
  const all = Alchemy.entries();
  reload();
  assert.deepEqual(Alchemy.entries(), all);
});

scenario("All 8,193 recipes increase quality and total bonus in either direction", () => {
  // Check the entire playable graph, including alternative routes that are
  // never needed for the first discovery of an item.
  const originals = FEEDS.map(p => p.feed.art);
  const all = new Set([...originals, ...PRINT_BY_ART.keys()]);
  assert.equal(all.size, 601);
  for (const art of originals) assert.equal(Recipes.quality(art), 0);
  const pairs = new Set();
  const bonus = art => Recipes.profile(art)?.bonus ?? 0;
  for (const art of all) {
    const branches = Recipes.branches(art);
    const partners = new Set();
    assert.ok(Recipes.quality(art) <= Recipes.maxQuality);
    assert.equal(branches.length === 0, art === "infinity", art);
    if (PRINT_BY_ART.has(art)) {
      const { finish, quality } = Recipes.profile(art);
      assert.ok([1, 2, 3, 4].includes(finish.points), art);
      close(bonus(art), (5 * quality + finish.points) / 100);
    }
    assert.equal(Recipes.get(art, art), undefined);
    for (const {partner, product} of branches) {
      const key = pairKey(art, partner);
      assert.ok(all.has(partner) && !partners.has(partner), key);
      partners.add(partner);
      assert.equal(Recipes.get(art, partner), product, key);
      assert.equal(Recipes.get(partner, art), product, key);
      assert.equal(PRINT_BY_ART.get(product.art), product, key);
      assert.ok(Recipes.quality(product.art) > Math.max(Recipes.quality(art), Recipes.quality(partner)), key);
      if (RARE_PRINTS.includes(product)) {
        assert.equal(Recipes.quality(product.art), 1 + Math.max(Recipes.quality(art), Recipes.quality(partner)), key);
      }
      assert.ok(bonus(product.art) > Math.max(bonus(art), bonus(partner)), key);
      assert.ok(Recipes.branches(partner).some(b => b.partner === art && b.product === product), key);
      pairs.add(key);
    }
  }
  assert.equal(pairs.size, Recipes.size);
  assert.equal(pairs.size, 8193);
  assert.equal(Recipes.maxQuality, 12);
  const tier = n => [...all].filter(art => Recipes.quality(art) === n);
  assert.deepEqual([7, 8, 9, 10].map(n => tier(n).length), [28, 26, 21, 13]);
  assert.deepEqual(tier(11), ["lotusgem", "cosmicegg"]);
  assert.deepEqual(tier(12), ["infinity"]);
});

scenario("Loading Bass Processor pays one finish and six tiers, with exact training quotes", () => {
  legacyPC("painting");
  const pc = M.printers[0], before = moneyRate();
  const factor = art => 1 + (5 * Recipes.quality(art) + Recipes.profile(art).finish.points) / 100;
  assert.ok(Alchemy.combine("diary", "homework"));
  assert.ok(Alchemy.assign("secret", pc.id));
  close(moneyRate() / before, factor("secret") / (1 + pc.bonus));
  const p = nextFeed(), gain = placementQuote(p, M.printers[0]).gain * perWorth(), oldRate = moneyRate();
  assert.ok(collectSource(p.feed.art) && buyProject(p.id, pc.id));
  close(moneyRate() - oldRate, gain);
  // Send later sources to another PC so the first one stays below tier six.
  assert.ok(buySlot() && collectSource("vase") && buyProject(nextFeed().id));
  while (nextFeed()) {
    const p = nextFeed();
    assert.ok(collectSource(p.feed.art) && buyProject(p.id, M.printers[1].id));
  }
  const cutscene = Alchemy.combine("game", "movies").product.art;
  const track = Alchemy.combine("songs", "movies").product.art;
  const pad = Alchemy.combine(cutscene, track).product.art;
  const bass = Alchemy.combine(pad, "itself").product.art;
  assert.equal(bass, "mix_itself_songs");
  const beforeBass = moneyRate();
  // Loading Bass replaces Tell-All's bonus exactly once on the first PC.
  const oldPC = M.printers[0];
  assert.equal(oldPC.featured, "mix_diary_novel");
  const delta = oldPC.rate * oldPC.baseWorth * perWorth() * (factor(bass) - factor(oldPC.featured));
  assert.ok(Alchemy.assign(bass, pc.id));
  assert.equal(Alchemy.combine("itself", pad).fresh, false);
  assert.equal(Alchemy.assign(bass, pc.id), false);
  recalc();
  reload();
  close(moneyRate() / beforeBass, 1 + delta / beforeBass);
  close(M.printers[0].worth / oldPC.worth, factor(bass) / factor(oldPC.featured));
});

scenario("Legacy rotation prices matches and eligible source pairs using the actual selection odds", () => {
  legacyPC("album");
  const q = M.printers[0];
  // Pick a match, or a source and then its partner. Diary + Album lost,
  // so those two sources have fewer eligible partners.
  const mean = values => values.reduce((sum, n) => sum + n, 0) / values.length;
  const points = art => Recipes.profile(art).finish.points;
  const match = mean(["scorecard", "secret", "audio", "mix_album_card"].map(points));
  const sources = ["card", "homework", "diary", "tape", "album"];
  const ordinary = mean(sources.map(a => mean(sources
    .filter(b => a !== b && pairKey(a, b) !== "album+diary")
    .map(b => points(Recipes.get(a, b).art)))));
  const expected = (.48 * match + .52 * ordinary) / 100;
  close(q.bonus, expected);
  close(q.worth, q.baseWorth * (1 + expected));
  const copy = comboPrint(q, "scorecard", false, true);
  close(copy.unitPrice, comboValue(q, "scorecard", false));
  close(copy.unitPrice * MOD_MEAN, M.rev * q.baseWorth * 1.02);
  close(handCopy(q, copy.x), copy.unitPrice);
  close(tick(2.5), 2.5 * q.rate * q.baseWorth * (1 + expected));
});

scenario("Clean previews match loaded copies while individual extras change the price once", () => {
  train("diary");
  assert.ok(buyGpu(2) && buyProject("hands") && buyProject("essays"));
  assert.ok(Alchemy.combine("homework", "diary").fresh && Alchemy.assign("secret", "talk"));
  const q = M.printers.find(pc => pc.id === "talk"), art = q.featured;
  const value = comboValue(q, art), preview = comboPrint(q, art, true, true);
  assert.deepEqual(preview.mods, []);
  close(preview.unitPrice, value);
  const mean = MODS.reduce((sum, m) => sum + m.x, 0) / MODS.length;
  const pairMean = MODS.reduce((sum, m) => sum + m.x * (mean * MODS.length - m.x), 0) / (MODS.length * (MODS.length - 1));
  close(MOD_MEAN, MOD_ODDS[0] + MOD_ODDS[1] * mean + MOD_ODDS[2] * pairMean);
  close(value * MOD_MEAN, M.rev * q.baseWorth * 1.08); // Common + Charged
  const rolls = [0, .75, 0, .99, 0, 0];
  Math.random = () => rolls.shift(); // no extras, Signed, then Signed + Glitter
  const clean = comboPrint(q, art, true), one = comboPrint(q, art, true), two = comboPrint(q, art, true);
  assert.deepEqual([clean.mods, one.mods, two.mods], [[], ["signed"], ["signed", "glitter"]]);
  for (const [item, factor] of [[clean, 1], [one, 2], [two, 3]]) {
    assert.equal(item.finish, preview.finish);
    assert.equal(item.quality, preview.quality);
    close(item.unitPrice, value * factor);
    close(handCopy(q, item.x), item.unitPrice * M.hand * gpuBoost() * M.prompt);
  }
  close(comboValue(q, art), value);
  close(moneyRate(), copyRate() * copyPrice());
});
