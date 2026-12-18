// ---------- Core simulation (no DOM in here) ----------
//
// The loop, in one breath:
//   It starts with one thing already in it (Grandpa's rookie card), and every CLICK makes a bad copy of that by hand
//   and is paid for on the spot. The first money buys a PC, which PRINTS copies by itself: they roll down a conveyor
//   belt and are sold to the internet.
//   FEED it more things (your homework, a rare painting): each is put into a PC, once, and that is permanent.
//   The CASH buys the next thing to feed it, and GPUs, which make the printers print more copies.
//   Run out of room for GPUs and you take over somewhere bigger.
// Things turn up one at a time, and every thing has a KIND (pictures, writing, sound...). So there is a choice, each
// time: feed it to the laptop, and it gets a NEW printer of its own; or GIVE it to a printer you already have of
// any kind, which keeps its sources and prints more valuable mixtures. Related sources earn a bonus.
// MONEY is the only currency, and all of it is copies sold: copies a second, times what a copy sells for.
//     - Printers, one for each kind of thing it has eaten, make copies on their own.
//     - GPUs make them print more: every GPU's worth of work speeds every printer up. GPUs earn nothing by themselves.
//     - A click makes copies by hand (the territory on screen is the button), and GPUs make that more too. So do
//       more hands (M.hand): a line of upgrades of its own, so that clicking is worth doing all the way through.
//   So what it has been fed decides everything: a new printer is more copies, a better thing is dearer copies.
//   No two copies are worth quite the same: each comes out with a quality and sometimes an extra (see rollItem).
//   GPUs need POWER to run and WATER to stay cool.
// SMARTNESS is not spent: it is how many things it has eaten.
// In the code a copy is still called a "prompt": promptValue, M.prompt. M.rate is how many copies a second the
// printers make; M.self is the same counted in what they are worth (a copy from a printer whose mixture sells
// for three times as much counts three times).

const SAVE_KEY = "intelligence-clicker-v3";

// Game time runs at the pace it was tuned for. ?speed=20 runs it twenty times as fast, to test the loop quickly
// (the menu has a link for that).
const DEFAULT_SPEED = 1;
const SPEED = (() => {
  if (typeof location === "undefined") return 1;
  const n = parseFloat(new URLSearchParams(location.search).get("speed"));
  return n > 0 ? n : DEFAULT_SPEED;
})();

const EXP = 1.5;            // marginal cost of the n-th unit grows like sqrt(n)
const GPU_BASE = 15;
const POWER_BASE = 4.5;
const WATER_PER_GPU = 0.2;  // litres / GPU / second
const TANK_SECONDS = 300;   // a full tank lasts this long at full territory capacity
const DRY_PENALTY = 0.1;    // output multiplier when overheating
// Pacing knobs. Costs scale with (territory capacity)^1.5, times a per-stage factor
// because the upgrades' multipliers compound faster than raw capacity.
const COST_SCALE = 4;
const COST_GROWTH = 1.75;
const EXPAND_MONEY = 30;    // x scale: price of the next territory
const GPU_PCT = 0.22;       // each GPU's worth of work makes every printer (and every click) turn out this much more
const LAST = STAGES.length - 1;

let G = newState();
let M = {};

function newState() {
  return {
    v: 3, money: 0, earned: 0, gpus: 0, power: STAGES[0].cap, // (the laptop's charger is enough for everything that fits in it)
    water: STAGES[0].cap * WATER_PER_GPU * TANK_SECONDS,
    stage: 0, projects: { cookbook: true }, auto: { water: true, gpu: true, power: true, train: false }, // (it starts with the first thing already in it)
    clicks: 0, t: 0, ended: false,
    market: null, // prices, positions and trading results (populated as the market starts)
    bought: [], // things to feed it that have been paid for but not yet fed to it (their ids)
    slots: 0, // how many PCs have been bought: the printers are the first of them, and the rest stand empty
    printers: [["cookbook"]], // the printers, in the order they were opened: each a list of the things it has been given (their ids), the first being what opened it. Until a PC is bought the first of them is the laptop itself, which only makes copies when it is clicked
    seen: {}, // what the page has already pointed out or brought on, so that it is not done twice (see "pointing things out" in ui.js)
  };
}

// The version of the n-th printer once it has been given that many things: 1, and then up by its own steps.
function versionOf(n, things) {
  const steps = VERSION_STEPS[n % VERSION_STEPS.length];
  let v = 1;
  for (let k = 0; k < things - 1; k++) v += steps[k % steps.length];
  return String(Math.round(v * 10) / 10);
}
function recalc() {
  M = { compute: 1, rev: 1, prompt: 1, hand: 1, self: 0, rate: 0, waterUse: 1, gpuCost: 1, fed: 0, printers: [],
        autoWater: false, autoGpu: false, autoPower: false };
  for (const p of PROJECTS) {
    if (!G.projects[p.id] || p.feed) continue;
    for (const k in p.fx) {
      if (k === "auto") M["auto" + p.fx.auto[0].toUpperCase() + p.fx.auto.slice(1)] = true;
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
    let worth = 1;
    for (let i = 1; i < items.length; i++) {
      const blend = blendQuote(items[i], items.slice(0, i));
      worth += blend.gain / rate;
      if (blend.bonus) blends.push(blend);
    }
    const n = M.printers.length;
    M.printers.push({ id: items[0].id, kind: items[0].kind, items, rate, worth, blends, name: MODELS[n % MODELS.length], ver: versionOf(n, items.length) });
    M.rate += items[0].fx.self;
    M.self += items[0].fx.self * worth;
  }
}

function nice(x) {
  const p = Math.pow(10, Math.floor(Math.log10(x)) - 1);
  return Math.max(1, Math.round(x / p) * p);
}

const cap = () => STAGES[G.stage].cap;
const tankCap = () => cap() * WATER_PER_GPU * TANK_SECONDS;
const waterPrice = () => 0.05 * Math.sqrt(Math.max(G.gpus, 1));
const gpuBase = () => GPU_BASE * M.gpuCost;
const powerEff = () => (G.gpus > 0 ? Math.min(1, G.power / G.gpus) : 1);
const efficiency = () => powerEff() * (G.water > 0 || G.gpus === 0 ? 1 : DRY_PENALTY);
const computeRate = () => G.gpus * M.compute * efficiency();      // per game-second
const gpuBoost = () => 1 + GPU_PCT * computeRate();                // how many times more the printers print, with the GPUs' help
const avgWorth = () => (M.rate > 0 ? M.self / M.rate : 1);          // what the average copy is worth, next to a copy of the plainest thing
const moneyRate = () => M.self * gpuBoost() * M.prompt * M.rev;     // $ per game-second
const promptValue = () => gpuBoost() * M.prompt * M.rev * avgWorth(); // $ per copy made by hand: an average one
// The same money, read as copies sold: moneyRate() = copyRate() * copyPrice().
const copyRate = () => M.rate * gpuBoost() * M.prompt;              // copies a game-second, from the printers with the GPUs' help
const copyPrice = () => M.rev * avgWorth();                         // what one sells for, on average: teaching a printer something better raises it
const gpuCopies = () => M.rate * GPU_PCT * computeRate() * M.prompt; // how many of those copies are the GPUs' doing
const waterRate = () => G.gpus * WATER_PER_GPU * M.waterUse * powerEff();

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
let BOOST = 1; // 100x while a surge is on (your own clicks only)
const clickValue = () => promptValue() * M.hand * SPEED * BOOST;
const clickCopies = () => clickValue() / (copyPrice() * BOOST);
// One copy, as it comes out: its quality out of five, and whatever extra it has (see QUALITY and MODS). `x` is what
// all that does to its price, scaled so that the average copy is worth exactly what it was before any of this.
const ITEM_MEAN = (() => {
  const q = QUALITY.reduce((a, s) => a + s.w * s.x, 0) / QUALITY.reduce((a, s) => a + s.w, 0);
  const one = MODS.reduce((a, m) => a + m.x, 0) / MODS.length;
  let two = 0, pairs = 0;
  for (let i = 0; i < MODS.length; i++) for (let j = i + 1; j < MODS.length; j++) { two += MODS[i].x * MODS[j].x; pairs++; }
  return q * (MOD_ODDS[0] + MOD_ODDS[1] * one + MOD_ODDS[2] * (two / pairs));
})();
function rollItem(name, sample = false) {
  let r = Math.random() * QUALITY.reduce((a, s) => a + s.w, 0), stars = 0;
  while (stars < QUALITY.length - 1 && (r -= QUALITY[stars].w) >= 0) stars++;
  const r2 = Math.random(), n = sample || r2 < MOD_ODDS[0] ? 0 : r2 < MOD_ODDS[0] + MOD_ODDS[1] ? 1 : 2;
  const left = MODS.slice(), mods = [];
  for (let i = 0; i < n; i++) mods.push(left.splice(Math.floor(Math.random() * left.length), 1)[0]);
  return { name, stars: stars + 1, mods: mods.map((m) => m.id), x: mods.reduce((a, m) => a * m.x, QUALITY[stars].x) / ITEM_MEAN };
}

// Makes the copy and says what it fetches. (The page pays it, there and then: see promptAt.)
function handCopy(printer) {
  if (!M.fed) return 0; // it has eaten nothing, so there is nothing to copy
  G.clicks++;
  return clickValue() * (printer ? printer.worth / avgWorth() : 1);
}
function click() { // made and sold on the spot
  const v = handCopy();
  earn(v);
  return v;
}

// partial=true buys as many as affordable (used by MAX and the autobuyers)
function buyGpu(n, partial) {
  n = Math.min(n, cap() - G.gpus);
  if (partial) n = maxAfford(gpuBase(), G.gpus, G.money, n);
  if (n <= 0) return false;
  const c = bulkCost(gpuBase(), G.gpus, n);
  if (c > G.money) return false;
  G.money -= c; G.gpus += n;
  return true;
}
function buyPower(n, partial) {
  n = Math.min(n, cap() - G.power);
  if (partial) n = maxAfford(POWER_BASE, G.power, G.money, n);
  if (n <= 0) return false;
  const c = bulkCost(POWER_BASE, G.power, n);
  if (c > G.money) return false;
  G.money -= c; G.power += n;
  return true;
}
function refillWater() {
  const litres = Math.min(tankCap() - G.water, G.money / waterPrice());
  if (litres <= 0) return false;
  G.money = Math.max(0, G.money - litres * waterPrice());
  G.water += litres;
  return true;
}
const refillCost = () => Math.max(0, tankCap() - G.water) * waterPrice();

const stageScale = (s) => COST_SCALE * Math.pow(COST_GROWTH, s);
const expandCost = () => nice(EXPAND_MONEY * stageScale(G.stage) * Math.pow(cap(), EXP));
const canExpand = () => G.stage < LAST && G.money >= expandCost();
function expand() {
  if (!canExpand()) return false;
  G.money -= expandCost();
  G.stage++;
  return true;
}

const projectCost = (p) => (p.free ? 0 : Math.max(5, nice(2 * p.w * (p.stage ? stageScale(p.stage) : 1.5) * Math.pow(STAGES[p.stage].cap, EXP))));
// ---------- the upgrades' lanes ----------
for (const p of PROJECTS) {
  p.lane = p.feed ? "feed" : p.final || p.fx.compute ? "compute" : p.fx.hand ? "hand" : p.fx.rev ? "biz" : p.fx.auto ? "auto" : "eff";
  p.tier = p.final ? LAST + 1 : p.stage;
}
for (const lane of LANES) {
  const list = PROJECTS.filter((p) => p.lane === lane.id).sort((a, b) => a.tier - b.tier);
  list.forEach((p, i) => { if (!p.req) p.req = i ? [list[i - 1].id] : []; });
}
// ---------- things to feed it ----------
// They turn up strictly in the order they are listed, one at a time.
const FEEDS = PROJECTS.filter((p) => p.feed);
FEEDS.forEach((p, i) => { p.of = KINDS.find((k) => k.id === p.kind); p.req = i ? [FEEDS[i - 1].id] : []; });
const fedList = () => FEEDS.filter((p) => G.projects[p.id]);                    // everything it has eaten, in the order it turned up
const nextFeed = () => FEEDS.find((p) => !G.projects[p.id]) || null;            // what it wants next (may belong to a later territory)
// Everything it is fed goes into a PC, and PCs are bought: one at a time (there is never more than one standing
// empty). The first costs FIRST_PC, which is the first thing worth saving up for, and takes over what the laptop
// has been copying by hand; each one after that costs half the price of whatever is on offer at the time.
const SLOT_SHARE = 0.5, FIRST_PC = 30;
const spareSlots = () => Math.max(0, G.slots - G.printers.length); // PCs with nothing in them yet
const slotCost = () => { const p = nextFeed(); return !G.slots ? FIRST_PC : p ? nice(SLOT_SHARE * Math.max(10, projectCost(p))) : Infinity; };
const canBuySlot = () => G.slots < MAX_PRINTERS && spareSlots() < 1 && !!nextFeed() && G.money >= slotCost();
function buySlot() {
  if (!canBuySlot()) return false;
  G.money -= slotCost();
  G.slots++;
  recalc(); // (the first one starts the printing)
  return true;
}
// The choice. A thing can be mixed into any printer there is, whatever that one was opened with...
// A match pays a share of the incoming source's standalone income. Only
// the best partner scores, even if an entire PC is full of related things.
function blendQuote(p, items) {
  const art = p.feed.art;
  let partner, recipe;
  for (const it of items) {
    const key = [art, it.feed.art].sort().join("+");
    if (RECIPES.has(key)) { partner = it; recipe = RECIPES.get(key); break; }
    if (!partner && p.kind === it.kind) partner = it;
  }
  const bonus = p.fx.self * (recipe ? 0.6 : partner ? 0.3 : 0);
  const base = items[0].fx.self * MIX_WORTH / items.length;
  return { gain: base + bonus, bonus, recipe, source: p, partner: partner || items[0] };
}
const printersFor = () => M.printers;
// ...or have a printer of its own (be a new model), for which it needs an empty PC.
const mayOpen = () => true;
const roomFor = () => spareSlots() > 0;
// What each would add: to M.self, so multiply by perWorth() for dollars a game-second. Mixed in, it is worth less the
// more that printer has already been given.
const gainNew = (p) => p.fx.self;
const gainInto = (p, q) => blendQuote(p, q.items).gain;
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
const perWorth = () => gpuBoost() * M.prompt * M.rev;
const smartLabel = () => SMARTS[Math.min(SMARTS.length - 1, Math.round((M.fed * (SMARTS.length - 1)) / FEEDS.length))];
const projectById = (id) => PROJECTS.find((p) => p.id === id);
const reqsMet = (p) => p.req.every((id) => G.projects[id]);

const visibleProjects = () => PROJECTS.filter((p) => !G.projects[p.id] && p.stage <= G.stage);
function canBuyProject(p) {
  if (G.projects[p.id] || p.stage > G.stage || !reqsMet(p)) return false;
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
    if (to) G.printers.find((ids) => ids[0] === to.id).push(id); else G.printers.push([id]);
  }
  if (p.final) G.ended = true;
  recalc();
  return true;
}
// Things to feed it are bought first and fed to it second. This is the buying: it pays for one and keeps hold
// of it (G.bought) until it has been fed (buyProject, which then costs nothing).
const isBought = (p) => G.bought.includes(p.id);
function buyFeed(p) {
  if (!p || isBought(p) || !canBuyProject(p)) return false;
  G.money -= projectCost(p);
  G.bought.push(p.id);
  return true;
}

function runAutos() {
  if (M.autoWater && G.auto.water && G.gpus > 0 && G.water < tankCap() * 0.25) refillWater();
  if (M.autoPower && G.auto.power) {
    const target = Math.min(cap(), Math.ceil(G.gpus * 1.1) + 1);
    if (G.power < target) buyPower(target - G.power, true);
  }
  if (M.autoGpu && G.auto.gpu) {
    const room = Math.min(cap(), Math.floor(G.power)) - G.gpus;
    if (room > 0) buyGpu(room, true);
  }
}

// dt in game seconds
function tick(dt) {
  const g = G.gpus;
  let work = 0; // what the GPUs got done, per second: less if they ran short of power, or ran dry part of the way through
  if (g > 0) {
    const pe = powerEff();
    const need = g * WATER_PER_GPU * M.waterUse * pe * dt;
    let wet = 1;
    if (need > 0) {
      if (G.water >= need) G.water -= need;
      else { wet = G.water / need; G.water = 0; }
    }
    work = g * M.compute * pe * (wet + (1 - wet) * DRY_PENALTY);
  }
  const income = M.self * (1 + GPU_PCT * work) * M.prompt * M.rev * dt;
  earn(income);
  G.t += dt;
  Exchange.advance(dt);
  runAutos();
  return income;
}

// What is the AI's biggest problem right now?
function demand() {
  const g = G.gpus;
  if (!M.fed) return "feed";
  if (g > 0 && G.water <= 0) return "water";
  if (G.power < g) return "power";
  if (g > 0 && G.water < tankCap() * 0.15) return "waterlow";
  if (g >= cap()) return G.stage < LAST ? "space" : (G.ended ? "idle" : "final");
  if (M.autoGpu && G.auto.gpu && G.power <= g) return "power";
  if (G.money >= bulkCost(gpuBase(), g, 1)) return "gpu";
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
}

let NOSAVE = false;
function save() {
  if (NOSAVE) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) {}
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.v === 3) {
      G = Object.assign(newState(), s, { auto: Object.assign(newState().auto, s.auto) });
      // a save from before the game opened with clicking: whoever had got going had a PC, and has been shown the ropes
      const going = s.stage > 0 || s.gpus > 0 || (Array.isArray(s.printers) && s.printers.length > 0);
      if (!s.seen) G.seen = going ? { all: true } : {};
      if (s.slots == null && going) G.slots = 1;
      if (!Array.isArray(s.printers)) G.printers = []; // (and they are sorted out below)
    }
  } catch (e) {}
  G.projects.cookbook = true; // the first thing is in it from the start (its id is from an earlier version of the game)
  if (!Array.isArray(G.bought)) G.bought = G.bought ? [G.bought] : []; // (it used to be one id)
  G.bought = G.bought.filter((id) => !G.projects[id] && FEEDS.some((p) => p.id === id));
  mendPrinters();
  G.bought = G.bought.filter((id) => !G.projects[id]);
  recalc();
}
function wipe() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  G = newState();
  recalc();
}

recalc();
