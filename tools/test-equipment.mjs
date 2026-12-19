import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { equipmentGroups } from "../js/upgrade-visuals.js";
import { equipmentDetails } from "../js/equipment.js";

const data = readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
const projects = runInNewContext(data + "\nPROJECTS");
const lookup = id => projects.find(p => p.id === id);
const describe = (key, ids = equipmentGroups[key], auto = {}) => equipmentDetails(key, ids.map(lookup), auto);

test("Every separate piece of equipment points to unique, non-training projects", () => {
  const ids = Object.values(equipmentGroups).flat();
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) {
    const project = lookup(id);
    assert.ok(project && !project.feed, id);
    assert.ok(!project.fx.hand && !["keyboard", "rgb"].includes(id), id);
  }
});

test("The rack, fan and chip discounts report only their own stacked effects", () => {
  assert.deepEqual(describe("tabs").effects, ["Chip output ×2"]);
  assert.deepEqual(describe("processors", ["overclock", "photonic"]).effects, ["Chip output ×6"]);
  assert.deepEqual(describe("processors").effects, ["Chip output ×15,552"]);
  assert.deepEqual(describe("crates").effects, ["New chips cost 43.75% less."]);
  assert.deepEqual(describe("crates").info, []);
  assert.match(equipmentDetails("crates", [lookup("factory")], {}, true).info[0], /power costs the usual price/);
});

test("The hose doubles passive refill independently of overclock water savings", () => {
  const tank = water => describe("cooling", equipmentGroups.cooling, {water});
  assert.deepEqual(tank(true).effects, ["Overclocks use 93.75% less water.", "Double refill speed · on"]);
  assert.equal(tank(false).effects[1], "Double refill speed · off");
  assert.match(tank(true).info[0], /free water .* over time/);
  assert.deepEqual(describe("cooling", ["poolloop"]).effects, ["Overclocks use 50% less water."]);
});

test("The bot spends water and the intern has a printer income budget", () => {
  const bot = describe("gridbot", undefined, {power: true, gpu: false});
  assert.deepEqual(bot.effects, ["Auto overclock · on"]);
  assert.match(bot.info[0], /Doubles chip output for 15 seconds.*water.*Never spends cash/);
  const intern = describe("intern", undefined, {power: false, gpu: true});
  assert.deepEqual(intern.effects, ["Auto chip installs · on"]);
  assert.match(intern.info[0], /up to 10% of new printer income.*chips.*menu/);
  assert.deepEqual(describe("gridbot").effects, ["Auto overclock · off"]);
  assert.deepEqual(describe("intern").effects, ["Auto chip installs · off"]);
});

test("The startup raises prices, the town paper unlocks news, and the IPO opens trading", () => {
  assert.equal(describe("business", ["essays"]).info.length, 0);
  const early = describe("business", ["essays", "startup"]);
  assert.deepEqual(early.effects, ["Copy prices ×2.56"]);
  assert.deepEqual(early.info, []);
  const paper = describe("business", ["newsroom"]);
  assert.deepEqual(paper.effects, []);
  assert.match(paper.info.join(" "), /news.*sales surges/);
  assert.doesNotMatch(describe("business", equipmentGroups.business.filter(id => id !== "ipo")).info.join(" "), /trading|FEED/);
  assert.match(describe("business").info.join(" "), /trading.*FEED/);
});
