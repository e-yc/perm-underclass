// Run with node --test tools/test-crew-surges.mjs.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createContext, Script } from "node:vm";

const scripts = ["data", "exchange", "game"].map(name => {
  const file = new URL(`../js/${name}.js`, import.meta.url);
  return new Script(readFileSync(file, "utf8"), { filename: file.pathname });
});

function scenario(name, check, speed = 1) {
  test(name, () => {
    const store = new Map();
    const localStorage = {
      getItem: key => store.get(key),
      setItem: (key, value) => store.set(key, value),
      removeItem: key => store.delete(key),
    };
    const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} should equal ${b}`);
    const location = { search: "?stage=0&systems=shop&speed=" + speed };
    const context = createContext({ assert, close, localStorage, location, URLSearchParams });
    for (const script of scripts) script.runInContext(context);
    new Script("feedRookieCard()").runInContext(context);
    new Script(`
      const kinds = ["power", "chips", "water"];
      function charge(kind, taps = 4) {
        for (let i = 0; i < taps; i++) assert.equal(tapCrew(kind), true);
      }
      G.money = 1000;
      (${check})()
    `, { filename: name }).runInContext(context);
  });
}

scenario("Only unlocked crews can be tapped, and taps do not issue a paid click or refill", () => {
  for (const kind of kinds) assert.equal(tapCrew(kind), false);
  assert.ok(buySlot());
  G.water = 0;
  const balance = G.money;
  for (const kind of ["", "gpu", "constructor", "__proto__", null]) assert.equal(tapCrew(kind), false);
  for (const kind of kinds) close(crewLevel(kind), 0);
  charge("chips");
  close(crewLevel("power"), 0);
  close(crewLevel("water"), 0);
  charge("water");
  charge("power");
  assert.deepEqual([G.money, G.earned, G.clicks, G.water], [balance, 0, 0, 0]);
});

scenario("Taps add 1.8 seconds independently and a full meter holds exactly six seconds", () => {
  assert.ok(buySlot());
  charge("power", 1);
  close(crewLevel("power"), .3);
  tick(.6);
  close(crewLevel("power"), .2);
  charge("power", 1);
  charge("water", 2);
  charge("chips", 8);
  close(crewLevel("power"), .5);
  close(crewLevel("water"), .6);
  close(crewLevel("chips"), 1);
  tick(3);
  close(crewLevel("power"), 0);
  close(crewLevel("water"), .1);
  close(crewLevel("chips"), .5);
  tick(3);
  for (const kind of kinds) close(crewLevel(kind), 0);
});

scenario("At 20× speed the tap still lasts six real seconds while production advances faster", () => {
  assert.ok(buySlot());
  const rate = moneyRate();
  charge("power");
  const first = tick(60);
  close(crewLevel("power"), .5);
  close(first + tick(60), 120 * rate * 1.25);
  close(crewLevel("power"), 0);
}, 20);

scenario("Power speeds printers, chips add copies, and water raises the sale price", () => {
  assert.ok(buySlot() && buyGpu(3));
  const rate = copyRate(), price = copyPrice(), manual = clickValue(), count = clickCopies();
  charge("power");
  close(copyRate(), 1.5 * rate);
  close(copyPrice(), price);
  close(clickValue(), manual);
  charge("chips");
  close(copyRate(), 3 * rate);
  close(clickCopies(), 2 * count);
  close(clickValue(), 2 * manual);
  charge("water");
  close(copyRate(), 3 * rate);
  close(copyPrice(), 1.5 * price);
  close(moneyRate(), 4.5 * rate * price);
  close(clickCopies(), 2 * count);
  close(handCopy(M.printers[0]), 3 * manual);
  BOOST = 100;
  close(clickCopies(), 2 * count);
  close(clickValue(), 300 * manual);
  close(moneyRate(), 4.5 * rate * price);
  BOOST = 1;
  tick(6);
  close(moneyRate(), rate * price);
  close(clickValue(), manual);
  close(clickCopies(), count);
});

scenario("Each live dollar rate falls to zero with its own machine, with no double counting", () => {
  assert.ok(buySlot() && buyGpu(3));
  const base = moneyRate() * SPEED;
  const check = () => {
    const gains = boostIncome();
    close(gains.power + gains.chips + gains.water, moneyRate() * SPEED - base);
    return gains;
  };
  for (const kind of kinds) {
    charge(kind, 1);
    const peak = check()[kind];
    close(peak, base * (kind === "chips" ? .30 : .15));
    tick(.9);
    close(check()[kind], peak / 2);
    tick(.9);
    close(check()[kind], 0);
  }
  for (const kind of kinds) charge(kind);
  const full = check();
  close(full.chips, base * 19 / 12);
  close(full.power, base * 11.5 / 12);
  close(full.water, full.power);
  tick(6);
  for (const kind of kinds) close(check()[kind], 0);
});

scenario("Tap gains exclude an overclock, even at test speed", () => {
  assert.ok(buySlot() && buyGpu(1) && overclock());
  const base = moneyRate() * SPEED;
  charge("chips", 2);
  charge("power", 1);
  BOOST = 100;
  let gains = boostIncome();
  close(gains.chips + gains.power, moneyRate() * SPEED - base);
  close(gains.water, 0);
  tick(2 * SPEED);
  gains = boostIncome();
  close(gains.power, 0);
  close(gains.chips, moneyRate() * SPEED * 1.6 / 7.6);
}, 20);

scenario("A long tick pays the full decaying stack once and recharges only for its duration", () => {
  assert.ok(buySlot());
  const rate = moneyRate(), copies = copyRate(), balance = G.money, refill = chargeRate();
  G.water = 0;
  for (const kind of kinds) charge(kind);
  // Over six seconds the mean of (1 + x/2)^2 (1 + x), x from 1 to 0, is 119/48.
  const expected = rate * (6 * 119 / 48 + 2);
  close(tick(8), expected);
  // Conveyor volume excludes the sale price perk. The mean of (1 + x/2) (1 + x) is 23/12.
  close(lastTickCopies, copies * (6 * 23 / 12 + 2));
  close(G.money - balance, expected);
  close(G.earned, expected);
  // Water falls from 4x to 1x, followed by two seconds of base recharge.
  close(G.water / tankCap(), refill * (6 * 2.5 + 2));
  close(tick(1), rate);
  close(G.water / tankCap(), refill * 18);
});

scenario("Distinct crew expiries and overclock expiry give the same payout across frame sizes", () => {
  assert.ok(buySlot() && buyGpu(3) && overclock());
  tick(12.75);
  save();
  const simulate = (frames, dt) => {
    load();
    charge("power", 2);
    charge("chips", 4);
    charge("water", 1);
    let income = 0;
    for (let i = 0; i < frames; i++) income += tick(dt);
    return [income, G.money, G.earned, G.water, moneyRate(), clickValue()];
  };
  const coarse = simulate(1, 7), fine = simulate(100, .07);
  fine.forEach((value, i) => close(coarse[i], value));
});

scenario("Saving keeps the live meters running but load and wipe clear them", () => {
  assert.ok(buySlot());
  const normal = moneyRate();
  save();
  const before = localStorage.getItem(SAVE_KEY);
  for (const kind of kinds) charge(kind);
  save();
  assert.equal(localStorage.getItem(SAVE_KEY), before);
  for (const kind of kinds) close(crewLevel(kind), 1);
  load();
  for (const kind of kinds) close(crewLevel(kind), 0);
  close(moneyRate(), normal);
  for (const kind of kinds) charge(kind);
  wipe();
  for (const kind of kinds) close(crewLevel(kind), 0);
});

scenario("Overclock readiness accounts for fading refill speed before and after the surge expires", () => {
  assert.ok(buySlot());
  G.water = 0;
  close(refillWait(clockCost()), 50);
  charge("water");
  close(refillWait(0), 0);
  close(refillWait(clockCost()), 41);
  const early = tankCap() * .035;
  const seconds = refillWait(early);
  assert.ok(seconds < CREW_SECONDS);
  tick(seconds);
  close(G.water, early);
  tick(refillWait(clockCost()));
  close(G.water, clockCost());
});

const teams = ["power", "chips", "water"];
const stageCount = new Script(readFileSync(new URL("../js/data.js", import.meta.url), "utf8")
  + "\nSTAGES.length;").runInNewContext();

test("Each territory has a distinct transparent atlas of 3 × 12 poses at 576 × 240 per crew", () => {
  const seen = new Map();
  for (let stage = 0; stage < stageCount; stage++) {
    const file = String(stage).padStart(2, "0") + ".webp";
    const bytes = readFileSync(new URL(`../assets/crews/${file}`, import.meta.url));
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF", file);
    assert.equal(bytes.toString("ascii", 8, 16), "WEBPVP8X", file);
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, file);
    assert.ok(bytes[20] & 0x10, file + " needs transparency");
    assert.equal(bytes.readUIntLE(24, 3) + 1, teams.length * 576, file + " width");
    assert.equal(bytes.readUIntLE(27, 3) + 1, 12 * 240, file + " height");
    const digest = createHash("sha256").update(bytes).digest("hex");
    assert.ok(!seen.has(digest), `${file} duplicates ${seen.get(digest)}`);
    seen.set(digest, file);
  }
});

test("Every crew has a unique machine per territory and a screen inside its own tile", () => {
  const file = new URL("../js/crew-screens.js", import.meta.url);
  const screens = new Script(readFileSync(file, "utf8") + "\nCREW_SCREENS;", { filename: file.pathname })
    .runInNewContext();
  assert.ok(Array.isArray(screens));
  assert.equal(screens.length, stageCount);
  // Two teams can share a theme (e.g. the planetary core) in the same territory.
  const designs = teams.map(() => new Set());
  for (const [stage, row] of screens.entries()) {
    assert.ok(Array.isArray(row), `Missing screens for stage ${stage}`);
    assert.equal(row.length, teams.length, `Stage ${stage} needs one screen per crew`);
    for (const [column, face] of row.entries()) {
      const label = `Stage ${stage} ${teams[column]}`;
      assert.ok(Array.isArray(face) && face.length === 5, label);
      const [style, left, top, width, height] = face;
      assert.ok(typeof style === "string" && style.trim().length > 0, label + " needs a design");
      assert.ok(!designs[column].has(style), `${label} repeats the ${style} design`);
      designs[column].add(style);
      assert.ok([left, top, width, height].every(Number.isFinite), label + " needs numeric percentages");
      assert.ok(left >= 0 && width > 0 && left + width <= 100, label + " crosses a column boundary");
      assert.ok(top >= 0 && height > 0 && top + height <= 100, label + " crosses a pose boundary");
    }
  }
});
