// ---------- Core simulation (no DOM in here) ----------
//
// The loop, in one breath:
//   Feed the laptop Grandpa's rookie card, print a copy and sell it. Subsequent clicks fill repeat orders.
//   The first money buys a PC, which PRINTS copies by itself: they roll down a conveyor
//   belt and are sold to the internet.
//   FEED it more things (your homework, a rare painting): each is put into a PC, once, and that is permanent.
//   The CASH buys the next thing to feed it, and chips, which make the printers print more copies.
//   Run out of room for chips and you take over somewhere bigger.
// Things turn up one at a time, and every thing has a KIND (pictures, writing, sound...). So there is a choice, each
// time: feed it to the laptop, and it gets a NEW printer of its own; or GIVE it to a printer you already have of
// any kind, which keeps its sources and prints more valuable mixtures. Related sources earn a bonus.
// MONEY is the only currency, and all of it is copies sold: copies a second, times what a copy sells for.
//     - Printers, one for each kind of thing it has eaten, make copies on their own.
//     - Chips speed up every printer. Their contribution scales with the value of the copies sold.
//     - A click makes copies by hand (the territory on screen is the button), and chips make that more too. So do
//       more hands (M.hand): a line of upgrades of its own, so that clicking is worth doing all the way through.
//   So what it has been fed decides everything: a new printer is more copies, a better thing is dearer copies.
//   No two copies are worth quite the same: each comes out with a quality and sometimes an extra (see rollItem).
//   Electricity speeds up automatic chip work. Water cooling raises the value of every copy.
//   All three upgrades are permanent. Only the comparison has temporary boosts and a tank.
// SMARTNESS is not spent: it is how many things it has eaten.
// In the code a copy is still called a "prompt": promptValue, M.prompt. M.rate is how many copies a second the
// printers make; M.self is the same counted in what they are worth (a copy from a printer whose mixture sells
// for three times as much counts three times).

const SAVE_KEY = "intelligence-clicker-v3";

// The original tank, overclock and crew controls live only in the comparison.
// Keep the original catalog and saved ownership so no old purchases are lost.
const gameParams = typeof location === "undefined" ? null : new URLSearchParams(location.search);
const SYSTEMS_LAB = !!gameParams?.has("stage") && gameParams.has("systems");
const activeProject = p => SYSTEMS_LAB || (!p.fx.waterUse && p.fx.auto !== "power" && p.fx.auto !== "water");
const ACTIVE_PROJECTS = PROJECTS.filter(activeProject);

// Game time runs at the pace it was tuned for. ?speed=20 runs it twenty times as fast, to test the loop quickly
// (the menu has a link for that).
const DEFAULT_SPEED = 1;
const SPEED = (() => {
  const n = parseFloat(gameParams?.get("speed"));
  return n > 0 ? n : DEFAULT_SPEED;
})();

const EXP = 1.5;            // marginal cost of the n-th unit grows like sqrt(n)
const GPU_BASE = 15;
const POWER_BASE = 4.5;
const TANK_PER_CHIP = 60; // litres per chip slot, unchanged for existing saves
const CLOCK_SECONDS = 15;
const WATER_PER_CLICK = 0.01; // fraction of the tank
const INTERN_SHARE = 0.1;
// Pacing knobs. Costs scale with (territory capacity)^1.5, times a per-stage factor
// because the upgrades' multipliers compound faster than raw capacity.
const COST_SCALE = 4;
const COST_GROWTH = 1.75;
const EXPAND_MONEY = 30;    // x scale: price of the next territory
const GPU_PCT = 0.22;       // each chip's worth of work makes every printer (and every click) turn out this much more
const LAST = STAGES.length - 1;

let G = newState();
let M = {};

function newState() {
  return {
    v: 3, pacing: 1, listing: null, money: 0, earned: 0, gpus: 0, power: STAGES[0].cap, // (the laptop's charger is enough for everything that fits in it)
    water: STAGES[0].cap * TANK_PER_CHIP, clockLeft: 0, internBudget: 0,
    utilities: { electricity: 0, water: 0 }, // upgrades, separate from the lab's kW and litres
    stage: 0, projects: {}, auto: { water: true, gpu: true, power: true, train: false },
    clicks: 0, t: 0, ended: false,
    market: null, // prices, positions and trading results (populated as the market starts)
    alchemy: [], featured: {}, // first discoveries and one active creation per printer
    trainedWith: {}, // source id -> { partner, result }. A null result stays a miss as recipes are added.
    bought: [], // things to feed it that have been paid for but not yet fed to it (their ids)
    scanned: null, // id of the source collected from the world, before purchase
    slots: 0, // how many PCs have been bought: the printers are the first of them, and the rest stand empty
    printers: [], // the printers, in the order they were opened: each a list of the things it has been given (their ids), the first being what opened it. Until a PC is bought the first of them is the laptop itself, which only makes copies when it is clicked
    seen: {}, // what the page has already pointed out or brought on, so that it is not done twice (see "pointing things out" in ui.js)
  };
}

// Keep the desk, production line and optional systems on separate milestones.
function systemReady(kind) {
  switch (kind) {
    case "chips": return G.slots > 0 && (SYSTEMS_LAB || G.stage > 0 || G.gpus > 0 || !!G.seen.firstShipment ||
      G.seen.pcAt == null || G.t - G.seen.pcAt >= 10);
    case "sources": return G.slots > 0 && (SYSTEMS_LAB || G.stage >= 1 || M.fed > 1 || !!G.scanned || G.bought.length > 0);
    case "electricity": return G.stage >= 2 || G.utilities.electricity > 0;
    case "combos": return (G.stage >= 3 && M.fed > 1) || !!G.seen.legacyCombos;
    case "water": return G.stage >= 4 || G.utilities.water > 0;
    case "news": return !!G.projects.newsroom;
    case "autoTrain": return !!(G.projects.intern || G.seen.legacyTraining);
    case "market": return !!(G.projects.ipo || G.seen.legacyTrade);
    default: return false;
  }
}

function feedRookieCard() {
  if (G.projects.cookbook || G.slots || G.stage) return false;
  G.projects.cookbook = true;
  G.printers = [["cookbook"]];
  recalc();
  return true;
}
function printRookie() {
  if (!M.fed || G.slots || G.clicks || G.listing) return false;
  // The first order stays open through a reload. Only accepting it pays.
  G.listing = { price: clickValue() };
  return true;
}
function sellRookie() {
  if (!G.listing) return 0;
  const { price } = G.listing;
  G.listing = null;
  G.clicks++;
  earn(price);
  return price;
}

// The version of the n-th printer once it has been given that many things: 1, and then up by its own steps.
function versionOf(n, things) {
  const steps = VERSION_STEPS[n % VERSION_STEPS.length];
  let v = 1;
  for (let k = 0; k < things - 1; k++) v += steps[k % steps.length];
  return String(Math.round(v * 10) / 10);
}
// A feature improves the value of each print on this PC. Always calculate
// from the underlying model so an exchange can never compound the bonus.
const qualityBonus = art => art ? Recipes.profile(art)?.bonus || 0 : 0;
const MATCH_CHANCE = .48;
// The belt illustrates a fraction of the simulation's sales. Price its
// rotating mix by the same odds used to choose a physical copy. All named
// prints carry the finish. Loading a creation adds its quality bonus too.
function rotationBonus(q, trainedWith) {
  if (q.items.length < 2 || typeof Recipes === "undefined") return 0;
  const points = art => Recipes.profile(art)?.finish.points || 0;
  const matches = q.blends.length ? MATCH_CHANCE : 0;
  let total = 0;
  if (matches) {
    total += matches * q.blends.reduce((sum, b) => sum + points(b.product.art), 0) / q.blends.length;
  }
  for (const {feed: {art}} of q.items) {
    const options = printMix(q, art, trainedWith).filter(other => other !== art);
    if (!options.length) continue;
    const sum = options.reduce((v, other) => v + points(Recipes.get(art, other).art), 0);
    total += (1 - matches) * sum / options.length / q.items.length;
  }
  return total / 100;
}
function recalc() {
  M = { compute: 1, rev: 1, prompt: 1, hand: 1, self: 0, rate: 0, waterUse: 1, gpuCost: 1, fed: 0, printers: [],
        basketSize: 3, autoWater: false, autoGpu: false, autoPower: false };
  for (const p of ACTIVE_PROJECTS) {
    if (!G.projects[p.id] || p.feed) continue;
    for (const k in p.fx) {
      if (k === "auto") M["auto" + p.fx.auto[0].toUpperCase() + p.fx.auto.slice(1)] = true;
      else if (k === "basketSize") M.basketSize = Math.max(M.basketSize, p.fx.basketSize);
      else M[k] *= p.fx[k];
    }
  }
  // The printers: how many copies a second each makes (what the thing that opened it is good for), and what a copy
  // of its is worth, which goes up with everything else it has been given.
  const live = G.slots > 0; // with no PC yet, nothing prints by itself: the laptop makes its copies by hand
  for (const ids of G.printers) {
    const items = ids.map((id) => PROJECTS.find((p) => p.id === id)).filter(Boolean);
    if (!items.length) continue;
    M.fed += items.length; // Smartness: how many things it has eaten
    if (!live) continue;
    // Replay each placement against its original predecessors. A later source
    // cannot take away (or retroactively improve) an earlier match.
    const rate = items[0].fx.self, blends = [];
    let worth = 1, last;
    for (let i = 1; i < items.length; i++) {
      const drop = G.trainedWith[items[i].id];
      last = blendQuote(items[i], items.slice(0, i), drop?.partner, drop?.result === null);
      worth += last.gain / rate;
      if (last.bonus) blends.push(last);
    }
    const n = M.printers.length;
    const featured = G.featured[items[0].id];
    // Older PCs displayed their last paid match, or the first + last
    // source. New drops keep the creation on screen when no recipe exists.
    const visible = last?.partnerArt ? last : blends.at(-1) || last;
    const monitor = featured || visible?.product?.art || (visible?.creation ? visible.partnerArt : items.at(-1).feed.art);
    const baseWorth = worth;
    const bonus = featured ? qualityBonus(featured) : rotationBonus({ items, blends });
    worth *= 1 + bonus;
    M.printers.push({ id: items[0].id, kind: items[0].kind, items, rate, worth, baseWorth, bonus, blends, featured, monitor, name: MODELS[n % MODELS.length], ver: versionOf(n, items.length) });
    M.rate += items[0].fx.self;
    M.self += items[0].fx.self * worth;
  }
}

function nice(x) {
  const p = Math.pow(10, Math.floor(Math.log10(x)) - 1);
  return Math.max(1, Math.round(x / p) * p);
}

const cap = () => STAGES[G.stage].cap;
const tankCap = () => cap() * TANK_PER_CHIP;
const waterPrice = () => 0.05 * Math.sqrt(Math.max(G.gpus, 1));
const gpuBase = () => GPU_BASE * M.gpuCost;
const powerEff = () => (G.gpus > 0 ? Math.min(1, G.power / G.gpus) : 1);
const poweredChips = () => SYSTEMS_LAB ? Math.min(G.gpus, G.power) : G.gpus;
// Crew taps are a short-lived input, like holding a key. Never serialize them
// into the save or mix them with the random, manual-click-only BOOST.
const CREW_SECONDS = 6, CREW_TAP = 1.8;
const crewTime = { power: 0, chips: 0, water: 0 };
function clearCrews() { crewTime.power = crewTime.chips = crewTime.water = 0; }
function decayCrews(seconds) {
  for (const k in crewTime) {
    crewTime[k] -= seconds;
    if (crewTime[k] < 1e-9) crewTime[k] = 0;
  }
}
function tapCrew(kind) {
  if (!SYSTEMS_LAB || !G.slots || !Object.hasOwn(crewTime, kind)) return false;
  crewTime[kind] = Math.min(CREW_SECONDS, crewTime[kind] + CREW_TAP);
  return true;
}
// Offsets are game seconds. Tap timing stays the same at test speed.
const crewLevel = (kind, at = 0) => Math.max(0, crewTime[kind] - at / SPEED) / CREW_SECONDS;
const gridSpeed = (at = 0) => 1 + .5 * crewLevel("power", at);
const clickerYield = (at = 0) => 1 + crewLevel("chips", at);
const waterValue = (at = 0) => 1 + .5 * crewLevel("water", at);
// Levels add to the base bonus. Electric power only drives the printers,
// whereas better cooling raises the price of both hand and automatic copies.
const UTILITIES = {
  electricity: { step: .10, price: 8 },
  water: { step: .05, price: 12 },
};
const utilityFactor = kind => SYSTEMS_LAB ? 1 : 1 + G.utilities[kind] * UTILITIES[kind].step;
const unitRevenue = (at = 0) => M.rev * utilityFactor("water") * waterValue(at);
const chargeRate = (at = 0) => (M.autoWater && G.auto.water ? .01 : .005) * (1 + 3 * crewLevel("water", at));
// Seconds until overclock is ready if the player stops tapping now. The
// refill rate falls linearly to normal, then stays there.
function refillWait(target) {
  const missing = Math.max(0, target - G.water) / tankCap();
  const left = crewTime.water, now = chargeRate() * SPEED, normal = chargeRate(left * SPEED) * SPEED;
  const during = left * (now + normal) / 2;
  if (missing >= during) return left + (missing - during) / normal;
  const endRate = Math.sqrt(now * now - 2 * missing * (now - normal) / left);
  return 2 * missing / (now + endRate);
}
const computeRate = (count = poweredChips(), at = 0) => count * M.compute * (SYSTEMS_LAB && at < G.clockLeft ? 2 : 1);
const gpuBoost = (at = 0, speed = 1) => (1 + GPU_PCT * computeRate(poweredChips(), at) * speed) * clickerYield(at);
const printerBoost = (at = 0) => gpuBoost(at, utilityFactor("electricity"));
const avgWorth = () => M.rate > 0 ? M.self / M.rate : 1;
const moneyRate = () => M.self * perWorth();

// Split each two-way and three-way product equally between its sources.
// All three readings together are the extra automatic sales per real second.
// An overclock and permanent chips stay in the base. Dividends and clicks
// are separate from printer sales.
function splitBoostIncome(base, p, c, w) {
  const share = (x, y, z) => base * x * (1 + (y + z) / 2 + y * z / 3);
  return { power: share(p, c, w), chips: share(c, p, w), water: share(w, p, c) };
}
function boostIncome() {
  const p = gridSpeed(), c = clickerYield(), w = waterValue();
  return splitBoostIncome(moneyRate() * SPEED / (p * c * w), p - 1, c - 1, w - 1);
}

const promptValue = () => gpuBoost() * M.prompt * unitRevenue() * avgWorth();
const copyRate = () => M.rate * printerBoost() * M.prompt * gridSpeed();
const copyPrice = () => unitRevenue() * avgWorth();
// Explicit count quotes just the new chips. Without it include the extra
// clicker copies, even while saving up for the first chip.
const gpuCopies = count => M.rate * M.prompt * gridSpeed() * (count === undefined
  ? printerBoost() - 1 : GPU_PCT * computeRate(count) * utilityFactor("electricity") * clickerYield());
const clockCost = () => tankCap() * 0.25 * M.waterUse;
function overclock() {
  if (!SYSTEMS_LAB || !G.gpus || G.power < G.gpus || G.clockLeft > 0 || G.water < clockCost()) return false;
  G.water -= clockCost();
  G.clockLeft = CLOCK_SECONDS;
  return true;
}

function bulkCost(base, have, n) {
  return base * (Math.pow(have + n, EXP) - Math.pow(have, EXP)) / EXP;
}
function maxAfford(base, have, money, limit) {
  if (limit <= 0 || money <= 0) return 0;
  let n = Math.floor(Math.pow(money * EXP / base + Math.pow(have, EXP), 1 / EXP) - have);
  n = Math.min(n, limit);
  while (n > 0 && bulkCost(base, have, n) > money) n = n > 1e6 ? Math.floor(n * (1 - 1e-9)) - 1 : n - 1;
  return Math.max(0, n);
}

function earn(x) {
  G.money += x;
  G.earned += x;
}

// One click by hand: a copy made, or as many as there are hands to make them (M.hand). Scaled by SPEED so clicking
// stays worthwhile at test speed.
let BOOST = 1; // Stage event bonus for manual clicks only.
const clickValue = () => promptValue() * M.hand * SPEED * BOOST;
const clickCopies = () => clickValue() / (copyPrice() * BOOST);
// One copy, as it comes out: its quality out of five, and whatever extra it has (see QUALITY and MODS). `x` is what
// all that does to its price, scaled so that the average copy is worth exactly what it was before any of this.
const MOD_MEAN = (() => {
  const one = MODS.reduce((a, m) => a + m.x, 0) / MODS.length;
  let two = 0, pairs = 0;
  for (let i = 0; i < MODS.length; i++) for (let j = i + 1; j < MODS.length; j++) { two += MODS[i].x * MODS[j].x; pairs++; }
  return MOD_ODDS[0] + MOD_ODDS[1] * one + MOD_ODDS[2] * (two / pairs);
})();
const ITEM_MEAN = MOD_MEAN * QUALITY.reduce((a, s) => a + s.w * s.x, 0) / QUALITY.reduce((a, s) => a + s.w, 0);
function rollModifiers(sample) {
  if (sample) return [];
  const r = Math.random(), n = r < MOD_ODDS[0] ? 0 : r < MOD_ODDS[0] + MOD_ODDS[1] ? 1 : 2;
  const left = MODS.slice(), mods = [];
  for (let i = 0; i < n; i++) mods.push(left.splice(Math.floor(Math.random() * left.length), 1)[0]);
  return mods;
}
function rollItem(name, sample = false) {
  let r = Math.random() * QUALITY.reduce((a, s) => a + s.w, 0), stars = 0;
  while (stars < QUALITY.length - 1 && (r -= QUALITY[stars].w) >= 0) stars++;
  const mods = rollModifiers(sample);
  return { name, stars: stars + 1, mods: mods.map((m) => m.id), x: mods.reduce((a, m) => a * m.x, QUALITY[stars].x) / ITEM_MEAN };
}

// The reveal quotes a clean copy on the selected PC, before a print rolls
// its own extras. Their mean is already part of the continuous income rate.
function comboValue(q, art, featured = true) {
  const bonus = featured ? qualityBonus(art) : Recipes.profile(art).finish.points / 100;
  return unitRevenue() * q.baseWorth * (1 + bonus) / MOD_MEAN;
}
function comboPrint(q, art, featured, sample = false) {
  const {quality, rarity, finish} = Recipes.profile(art);
  const mods = rollModifiers(sample);
  const unitPrice = mods.reduce((value, m) => value * m.x, comboValue(q, art, featured));
  return {
    name: PRINT_BY_ART.get(art).name, print: art, featured, quality, rarity, finish: finish.id,
    mods: mods.map(m => m.id), unitPrice, x: unitPrice / (unitRevenue() * q.worth), by: q.name + " " + q.ver,
  };
}

// Makes the copy and says what it fetches. (The page pays it, there and then: see promptAt.)
function handCopy(printer, variation = 1) {
  if (!M.fed || (!G.slots && !G.clicks)) return 0; // Accept the first offer before taking repeat orders.
  G.clicks++;
  if (SYSTEMS_LAB) G.water = Math.min(tankCap(), G.water + WATER_PER_CLICK * tankCap());
  return clickValue() * (printer ? printer.worth / avgWorth() : 1) * variation;
}
function click() { // made and sold on the spot
  const v = handCopy();
  earn(v);
  return v;
}

// Preserve the original price curve: installation starts after the five
// laptop slots, and only the hardware portion gets the chip discount.
// In normal play the quote depends solely on chip count and upgrades.
function installCost(n) {
  const included = SYSTEMS_LAB ? G.power : Math.max(G.gpus, STAGES[0].cap);
  const extra = Math.max(0, G.gpus + n - included);
  return bulkCost(gpuBase(), G.gpus, n) + bulkCost(POWER_BASE, included, extra);
}
function maxInstall(budget = G.money, limit = cap() - G.gpus) {
  let lo = 0, hi = Math.min(limit, cap() - G.gpus);
  if (hi <= 0 || installCost(1) > budget) return 0;
  if (installCost(hi) <= budget) return hi;
  while (lo + 1 < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (installCost(mid) <= budget) lo = mid;
    else hi = mid;
  }
  return lo;
}
// Keep a single chip within reach even when a territory holds trillions.
// Fixed quantities quote the whole order. Only Max follows the balance.
function chipOrders() {
  const slots = cap() - G.gpus, max = maxInstall();
  const amounts = G.stage === 0 ? [1, 2, 3, 4] : G.stage === 1 ? [1, 2, 5, 10]
    : [1, Math.ceil(cap() / 100), Math.ceil(cap() / 20), Math.ceil(cap() / 4)];
  amounts.push(max);
  return amounts.map(n => ({
    n, cost: n > 0 && n <= slots ? installCost(n) : 0, canBuy: n > 0 && n <= max,
  }));
}
// Buy exactly what was displayed, even if more chips are now affordable.
function buyChipOrder({ n, cost }) {
  if (!Number.isInteger(n) || n <= 0 || n > cap() - G.gpus || cost !== installCost(n)) return false;
  return buyGpu(n);
}
function buyGpu(n, partial) {
  n = Math.min(n, cap() - G.gpus);
  if (partial) n = maxInstall(G.money, n);
  if (!Number.isInteger(n) || n <= 0) return false;
  const c = installCost(n);
  if (c > G.money) return false;
  G.money -= c; G.gpus += n;
  G.power = Math.max(G.power, G.gpus);
  return true;
}
function buyPower(n, partial) {
  if (!SYSTEMS_LAB) return false;
  n = Math.min(n, cap() - G.power);
  if (partial) n = maxAfford(POWER_BASE, G.power, G.money, n);
  if (n <= 0) return false;
  const c = bulkCost(POWER_BASE, G.power, n);
  if (c > G.money) return false;
  G.money -= c; G.power += n;
  return true;
}
function refillWater() {
  if (!SYSTEMS_LAB) return false;
  const cost = refillCost();
  if (cost <= 0 || G.money < cost) return false;
  G.money -= cost;
  G.water = tankCap();
  return true;
}
const refillCost = () => Math.max(0, tankCap() - G.water) * waterPrice();

const stageScale = (s) => COST_SCALE * Math.pow(COST_GROWTH, s);
// Give each new system time to run before the following territory.
const expansionPace = [.7, 2, 2.5, 3, 4, 4, 3, 2, 1.5];
const expandCost = () => nice(EXPAND_MONEY * stageScale(G.stage) * Math.pow(cap(), EXP) * (expansionPace[G.stage] || 1));
// Repeat purchases grow in price. The territory component keeps the first
// upgrade payable at late-game precision, even on a pre-utilities save.
const utilitiesUnlocked = () => !SYSTEMS_LAB && G.slots > 0 && G.gpus > 0;
function utilityQuote(kind) {
  if (!utilitiesUnlocked() || !systemReady(kind) || !Object.hasOwn(UTILITIES, kind)) return null;
  const level = G.utilities[kind], { step, price } = UTILITIES[kind];
  const cost = Math.ceil(nice(price * 8 ** level + .001 * expandCost() * (level + 1)));
  const fraction = step / utilityFactor(kind);
  const electric = kind === "electricity";
  const extraCopies = electric ? gpuCopies() * fraction * SPEED : 0;
  return {
    level, cost, extraCopies,
    gain: electric ? extraCopies * copyPrice() : moneyRate() * fraction * SPEED,
    perPrint: electric ? 0 : copyPrice() * fraction,
    perClick: electric ? 0 : clickValue() * fraction,
  };
}
function buyUtility(kind, expectedCost) {
  const quote = utilityQuote(kind);
  if (!quote || (expectedCost !== undefined && quote.cost !== expectedCost) || G.money < quote.cost) return false;
  G.money -= quote.cost;
  G.utilities[kind]++;
  return true;
}

const canExpand = () => G.stage < LAST && G.money >= expandCost();
function expand() {
  if (!canExpand()) return false;
  G.money -= expandCost();
  const charge = SYSTEMS_LAB ? G.water / tankCap() : 1;
  G.stage++;
  G.water = charge * tankCap();
  return true;
}

const projectCost = (p) => (p.free ? 0 : Math.max(5, nice(2 * p.w * (p.stage ? stageScale(p.stage) : 1.5) * Math.pow(STAGES[p.stage].cap, EXP))));
// ---------- the upgrades' lanes ----------
for (const p of PROJECTS) {
  p.lane = p.unlock ? "media" : p.feed ? "feed" : p.final || p.fx.compute ? "compute" : p.fx.hand ? "hand" : p.fx.rev ? "biz" : p.fx.auto ? "auto" : "eff";
  p.tier = p.final ? LAST + 1 : p.stage;
}
for (const lane of LANES) {
  // Baskets have their own explicit prerequisites. Buying one must never
  // gate a sales upgrade or change the business chain on an existing save.
  const list = ACTIVE_PROJECTS.filter((p) => p.lane === lane.id && !p.fx.basketSize).sort((a, b) => a.tier - b.tier);
  list.forEach((p, i) => { if (!p.req) p.req = i ? [list[i - 1].id] : []; });
}
// ---------- things to feed it ----------
// They turn up strictly in the order they are listed, one at a time.
const FEEDS = PROJECTS.filter((p) => p.feed);
FEEDS.forEach((p, i) => { p.of = KINDS.find((k) => k.id === p.kind); p.req = i ? [FEEDS[i - 1].id] : []; });
const fedList = () => FEEDS.filter((p) => G.projects[p.id]);                    // everything it has eaten, in the order it turned up
const nextFeed = () => FEEDS.find((p) => !G.projects[p.id]) || null;            // what it wants next (may belong to a later territory)
const atScanner = p => !!p && (G.scanned === p.id || isBought(p));
function collectSource(art) {
  const p = nextFeed();
  if (!p || p.feed.art !== art || !G.slots || p.stage > G.stage || atScanner(p)) return false;
  G.scanned = p.id;
  return true;
}
// Everything it is fed goes into a PC, and PCs are bought: one at a time (there is never more than one standing
// empty). The first costs FIRST_PC, which is the first thing worth saving up for, and takes over what the laptop
// has been copying by hand; each one after that costs half the price of whatever is on offer at the time.
const SLOT_SHARE = 0.5, FIRST_PC = 30;
const spareSlots = () => Math.max(0, G.slots - G.printers.length); // PCs with nothing in them yet
const slotCost = () => { const p = nextFeed(); return !G.slots ? FIRST_PC : p ? nice(SLOT_SHARE * Math.max(10, projectCost(p))) : Infinity; };
const canBuySlot = () => M.fed > 0 && !G.listing && G.slots < MAX_PRINTERS && spareSlots() < 1 && !!nextFeed() && G.money >= slotCost();
function buySlot() {
  if (!canBuySlot()) return false;
  G.money -= slotCost();
  if (!G.slots) G.seen.pcAt = G.t;
  G.slots++;
  recalc(); // (the first one starts the printing)
  return true;
}
function blendQuote(p, items, partnerArt, missed = false) {
  const art = p.feed.art;
  const base = items[0].fx.self * MIX_WORTH / items.length;
  if (partnerArt) {
    const creation = PRINT_BY_ART.get(partnerArt);
    const partner = creation || items.find(it => it.feed.art === partnerArt);
    const product = missed ? undefined : Recipes.get(partnerArt, art);
    const bonus = p.fx.self * ((product?.percent || 0) / 100);
    return { gain: base + bonus, bonus, product, source: p, partner, partnerArt, creation: !!creation };
  }
  // Old placements have no recorded input. Replay their original scoring
  // rule so loading a save never changes earned matches or income.
  let partner, recipe;
  for (const it of items) {
    const key = pairKey(art, it.feed.art);
    if (RECIPES.has(key)) { partner = it; recipe = RECIPES.get(key); break; }
    if (!partner && p.kind === it.kind) partner = it;
  }
  const bonus = p.fx.self * (recipe ? 0.6 : partner ? 0.3 : 0);
  // A regular print uses the first source on the PC. Only the winning
  // recipe or same-kind partner above can contribute to the match payout.
  partner ||= items[0];
  const product = TRAINING_PRINTS.get(pairKey(art, partner.feed.art));
  return { gain: base + bonus, bonus, recipe, product, source: p, partner };
}
// The training preview includes the existing quality multiplier. Replaying
// placements in recalc uses the unscaled quote and applies it once at the end.
const placementCache = new WeakMap();
function placementQuote(source, printer) {
  const cached = placementCache.get(printer);
  if (cached?.source === source) return cached;
  const b = blendQuote(source, printer.items, typeof Recipes !== "undefined" ? printer.monitor : undefined);
  const featured = b.creation && b.product ? b.product.art : printer.featured;
  const bonus = featured ? qualityBonus(featured) : rotationBonus({
    items: printer.items.concat(source), blends: b.bonus ? printer.blends.concat(b) : printer.blends,
  }, { ...G.trainedWith, [source.id]: { partner: b.partnerArt } });
  const gain = b.gain * (1 + bonus) + printer.rate * printer.baseWorth * (bonus - printer.bonus);
  const quote = { ...b, gain, bonus: b.bonus * (1 + bonus) };
  placementCache.set(printer, quote);
  return quote;
}
const printersFor = () => M.printers;
// Reuse only pairs the PC actually trained. Pre-monitor saves also allow
// ordinary misprints from the old pool of sources.
function printMix(q, art, trainedWith = G.trainedWith) {
  const index = q.items.findIndex(it => it.feed.art === art);
  return q.items.map(it => it.feed.art).filter((other, i) => {
    if (art === other) return true;
    // A later belt roll must not discover a hidden ingredient pairing
    // that the actual drop never made. Legacy rotations stay intact.
    const drop = trainedWith[q.items[Math.max(index, i)].id];
    if (drop && (drop.result === null || drop.partner !== (i > index ? art : other))) return false;
    // New keepsakes exist only for an actual recorded training. Preserve
    // the legacy rotation for PCs that predate individual monitor drops.
    const product = drop ? Recipes.get(art, other) : TRAINING_PRINTS.get(pairKey(art, other));
    return !!product && (!product.percent || q.blends.some(b => b.product === product));
  });
}
// ...or have a printer of its own (be a new model), for which it needs an empty PC.
const mayOpen = () => true;
const roomFor = () => spareSlots() > 0;
// What each would add: to M.self, so multiply by perWorth() for dollars a game-second. Mixed in, it is worth less the
// more that printer has already been given.
const gainNew = (p) => p.fx.self;
const gainInto = (p, q) => placementQuote(p, q).gain;
// Prefer an existing PC on a tie. Buying hardware is a separate decision
// made by the caller and only allowed when the source is affordable too.
function bestTarget(p, canOpen = roomFor(p)) {
  let best = null, gain = canOpen ? gainNew(p) : -Infinity;
  for (const q of printersFor(p)) {
    const v = gainInto(p, q);
    if (v > gain || (!best && v === gain)) { best = q; gain = v; }
  }
  return best;
}
// What the next printer to be opened will be called, and what one will be called once it has been given one more thing.
const nextModel = () => MODELS[M.printers.length % MODELS.length] + " " + versionOf(M.printers.length, 1);
const nextVersion = (q) => q.name + " " + versionOf(M.printers.indexOf(q), q.items.length + 1);
const perWorth = () => printerBoost() * M.prompt * gridSpeed() * unitRevenue();
const smartLabel = () => SMARTS[Math.min(SMARTS.length - 1, Math.round((M.fed * (SMARTS.length - 1)) / FEEDS.length))];
const projectById = (id) => PROJECTS.find((p) => p.id === id);
const reqsMet = (p) => activeProject(p) && p.req.every((id) => G.projects[id]);

const visibleProjects = () => ACTIVE_PROJECTS.filter((p) => !G.projects[p.id] && p.stage <= G.stage);
function canBuyProject(p) {
  if (G.projects[p.id] || p.stage > G.stage || !reqsMet(p)) return false;
  if (p.feed && !atScanner(p)) return false;
  if (p.final && G.gpus < cap()) return false;
  return isBought(p) || G.money >= projectCost(p); // (something already paid for can always be fed to it)
}
// into: for a thing to feed it, the printer to give it to (the id of what opened that printer). None: it goes into
// an empty PC and becomes a printer of its own. "best" maximizes the gain among owned PCs.
function buyProject(id, into) {
  const p = PROJECTS.find((x) => x.id === id);
  if (!p || !canBuyProject(p)) return false;
  let to = null;
  if (p.feed) {
    to = into === "best" ? bestTarget(p) : printersFor(p).find((q) => q.id === into);
    if (!to && (!roomFor(p) || (into && into !== "best"))) return false;
  }
  if (isBought(p)) G.bought = G.bought.filter((x) => x !== id); else G.money -= projectCost(p);
  G.projects[id] = true;
  if (p.feed) {
    G.scanned = null;
    if (to) {
      const blend = placementQuote(p, to);
      G.printers.find((ids) => ids[0] === to.id).push(id);
      if (blend.partnerArt) {
        G.trainedWith[id] = { partner: blend.partnerArt, result: blend.product?.art ?? null };
        if (blend.product && typeof Alchemy !== "undefined") {
          const result = Alchemy.combine(blend.partnerArt, p.feed.art);
          if (result && blend.creation) G.featured[to.id] = result.product.art;
        }
      }
    } else G.printers.push([id]);
  }
  if (p.final) G.ended = true;
  recalc();
  return true;
}
// Older saves can contain a prepaid source. Its credit survives until
// buyProject consumes it. New games pay once at the shredder.
const isBought = (p) => G.bought.includes(p.id);
function buyFeed(p) {
  if (!p || isBought(p) || !canBuyProject(p)) return false;
  G.money -= projectCost(p);
  G.bought.push(p.id);
  return true;
}

// Freeze the destination and the whole price before changing hardware.
// Manual training never adds a PC unless the player chose the box.
function trainingPlan(p, into) {
  if (!p || p !== nextFeed() || !G.slots || !atScanner(p)) return null;
  const sourceCost = isBought(p) ? 0 : projectCost(p);
  const room = roomFor(p);
  const canAdd = !room && G.slots < MAX_PRINTERS;
  let to;
  if (into === "best") to = bestTarget(p, room || (canAdd && G.money >= sourceCost + slotCost()));
  else if (into === "box") {
    if (!canAdd) return null;
  } else if (into == null || into === "new") {
    if (!room) return null;
  } else {
    to = printersFor(p).find(q => q.id === into);
    if (!to) return null;
  }
  const pcCost = !to && !room ? slotCost() : 0;
  const total = sourceCost + pcCost;
  return { to, sourceCost, pcCost, total, allowed: canBuyProject(p) && G.money >= total && (!pcCost || canBuySlot()) };
}

function runAutos(income) {
  // The intern saves a share of new sales. Never sweep the player's balance
  // or build up a spending allowance while paused or at capacity.
  if (M.autoGpu && G.auto.gpu && G.gpus < cap()) {
    G.internBudget = Math.min(G.money, G.internBudget + income * INTERN_SHARE);
    const count = maxInstall(G.internBudget);
    if (count) {
      const cost = installCost(count);
      if (buyGpu(count)) G.internBudget -= cost;
    }
  } else G.internBudget = 0;
  if (SYSTEMS_LAB && M.autoPower && G.auto.power) overclock();
}

// Use the same production curve for payment and conveyor output. Between
// expiries, pace, yield and price are linear. Two-point Gauss quadrature
// integrates their cubic product exactly, even across a delayed frame.
let lastTickCopies = 0;
function tick(dt) {
  let work = 0, sales = 0, refill = 0;
  if (!SYSTEMS_LAB) {
    work = dt * printerBoost();
    sales = work * unitRevenue();
  } else if (crewTime.power || crewTime.chips || crewTime.water) {
    const ends = [dt, G.clockLeft, ...Object.values(crewTime).map(t => t * SPEED)]
      .filter(t => t > 0 && t <= dt).sort((a, b) => a - b);
    let start = 0;
    for (const end of ends) {
      if (start === end) continue;
      const half = (end - start) / 2, mid = start + half;
      for (const at of [mid - half / Math.sqrt(3), mid + half / Math.sqrt(3)]) {
        const cycles = half * gridSpeed(at) * gpuBoost(at);
        work += cycles;
        sales += cycles * unitRevenue(at);
        refill += half * chargeRate(at);
      }
      start = end;
    }
    decayCrews(dt / SPEED);
  } else {
    const boosted = Math.min(dt, G.clockLeft);
    work = dt + GPU_PCT * poweredChips() * M.compute * (dt + boosted);
    sales = work * M.rev;
    refill = chargeRate() * dt;
  }
  if (SYSTEMS_LAB) {
    G.clockLeft = Math.max(0, G.clockLeft - dt);
    if (G.clockLeft < 1e-9) G.clockLeft = 0;
    G.water = Math.min(tankCap(), G.water + tankCap() * refill);
  }
  const income = M.self * M.prompt * sales;
  lastTickCopies = M.rate * M.prompt * work;
  earn(income);
  G.t += dt;
  Exchange.advance(dt);
  runAutos(income);
  return income;
}

// What is the AI's biggest problem right now?
function demand() {
  const g = G.gpus;
  if (!M.fed) return "feed";
  if (SYSTEMS_LAB && G.power < g) return "power";
  if (g >= cap()) return G.stage < LAST ? "space" : (G.ended ? "idle" : "final");
  if (G.money >= installCost(1)) return "gpu";
  return "idle";
}


// Every thing it has eaten is in a printer. If not (a save from before a printer was a list of what it had been
// given, or a jump ahead for testing), they are sorted out again: whatever it had eaten, it had eaten everything
// that comes before that, and it all went to one printer of each kind.
function mendPrinters() {
  if (!Array.isArray(G.printers) || FEEDS.some((p) => G.projects[p.id] && !G.printers.some((ids) => ids.includes(p.id)))) {
    let last = -1;
    FEEDS.forEach((p, i) => { if (G.projects[p.id]) last = i; });
    G.printers = [];
    for (let i = 0; i <= last; i++) {
      const p = FEEDS[i], mine = G.printers.find((ids) => FEEDS.find((q) => q.id === ids[0]).kind === p.kind);
      G.projects[p.id] = true;
      if (mine) mine.push(p.id); else G.printers.push([p.id]);
    }
  }
  G.printers = G.printers.map((ids) => ids.filter((id) => FEEDS.some((p) => p.id === id) && G.projects[id])).filter((ids) => ids.length);
  const need = !G.slots && G.printers.length === 1 ? 0 : G.printers.length; // (the first thing needs no PC: the laptop has it until one is bought)
  G.slots = Math.min(MAX_PRINTERS, Math.max(G.slots || 0, need)); // (a save from before PCs were bought: every printer it has is in one)
  if (typeof Alchemy !== "undefined") Alchemy.restore();
}

let NOSAVE = false;
function save() {
  if (NOSAVE) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) {}
}
function load() {
  clearCrews();
  G = newState();
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.v === 3) {
      G = Object.assign(G, s, { auto: Object.assign(G.auto, s.auto) });
      // a save from before the game opened with clicking: whoever had got going had a PC, and has been shown the ropes
      const going = s.stage > 0 || s.gpus > 0 || (Array.isArray(s.printers) && s.printers.length > 0);
      if (!s.seen) G.seen = going ? { all: true } : {};
      if (!s.pacing) {
        if (s.alchemy?.length) G.seen.legacyCombos = true;
        if (s.auto?.train) G.seen.legacyTraining = true;
        if (s.projects?.startup || s.market?.dividends || s.market?.realized ||
            Object.values(s.market?.stocks || {}).some(stock => stock.shares)) G.seen.legacyTrade = true;
        if (!s.stage && s.slots === 0 && !s.clicks && !s.earned && !s.gpus && !s.money) {
          delete G.projects.cookbook;
          G.printers = [];
        }
      }
      if (s.slots == null && going) G.slots = 1;
      if (!Array.isArray(s.printers)) G.printers = []; // (and they are sorted out below)
    }
  } catch (e) {}
  // Older saves only have the comparison's power and water fields.
  G.utilities = Object.fromEntries(Object.keys(UTILITIES).map(kind => {
    const n = G.utilities?.[kind];
    return [kind, !SYSTEMS_LAB && Number.isSafeInteger(n) && n >= 0 && Number.isFinite(UTILITIES[kind].price * 8 ** n) ? n : 0];
  }));
  if (!SYSTEMS_LAB) {
    // Keep v3 fields usable by the market and old saves, including chips
    // that were offline in a full territory with no room to buy another.
    G.power = Math.max(G.power, G.gpus);
    G.water = tankCap();
    G.clockLeft = 0;
  }
  if (G.slots || G.stage || G.clicks || G.gpus || G.listing) G.projects.cookbook = true;
  if (!Array.isArray(G.bought)) G.bought = G.bought ? [G.bought] : []; // (it used to be one id)
  G.bought = G.bought.filter((id) => !G.projects[id] && FEEDS.some((p) => p.id === id));
  mendPrinters();
  G.bought = G.bought.filter((id) => !G.projects[id]);
  if (nextFeed()?.id !== G.scanned) G.scanned = null;
  recalc();
}
function wipe() {
  clearCrews();
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  G = newState();
  recalc();
}

recalc();
