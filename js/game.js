// ---------- Core simulation (no DOM in here) ----------
//
// The economy, in one breath:
//   MONEY is the only currency. You get it three ways:
//     - prompting the AI by hand (the button),
//     - GPUs, which earn every second,
//     - self-improvement research, which makes the AI prompt itself (the autoclicker).
//   A prompt is worth more the more GPUs are running.
//   GPUs need POWER to run and WATER to stay cool.

const SAVE_KEY = "intelligence-clicker-v3";

// PROTOTYPE: game time runs 20x real time so the loop can be tested quickly.
// Override with ?speed=1 for the intended pace.
const DEFAULT_SPEED = 20;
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
// because research multipliers compound faster than raw capacity.
const COST_SCALE = 4;
const COST_GROWTH = 1.75;
const EXPAND_MONEY = 30;    // x scale: price of the next territory
const PROMPT_PCT = 0.02;    // a prompt is worth $1 plus this share of one second of GPU work
const LAST = STAGES.length - 1;

let G = newState();
let M = {};

function newState() {
  return {
    v: 3, money: 0, earned: 0, gpus: 0, power: 2,
    water: STAGES[0].cap * WATER_PER_GPU * TANK_SECONDS,
    stage: 0, projects: {}, auto: { water: true, gpu: true, power: true },
    clicks: 0, t: 0, ended: false,
  };
}

function recalc() {
  M = { compute: 1, rev: 1, prompt: 1, self: 0, waterUse: 1, gpuCost: 1,
        autoWater: false, autoGpu: false, autoPower: false };
  for (const p of PROJECTS) {
    if (!G.projects[p.id]) continue;
    for (const k in p.fx) {
      if (k === "auto") M["auto" + p.fx.auto[0].toUpperCase() + p.fx.auto.slice(1)] = true;
      else if (k === "self") M.self += p.fx[k];
      else M[k] *= p.fx[k];
    }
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
const promptValue = () => (1 + PROMPT_PCT * computeRate()) * M.prompt * M.rev;   // $ per prompt
const gpuIncome = () => computeRate() * M.rev;                    // $ per game-second
const selfIncome = () => M.self * promptValue();                  // $ per game-second
const moneyRate = () => gpuIncome() + selfIncome();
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

// One manual prompt. Scaled by SPEED so clicking stays worthwhile at test speed.
let BOOST = 1; // 100x while a surge is on (manual prompts only)
const clickValue = () => promptValue() * SPEED * BOOST;
function click() {
  G.clicks++;
  const v = clickValue();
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

const projectCost = (p) => Math.max(5, nice(2 * p.w * (p.stage ? stageScale(p.stage) : 1.5) * Math.pow(STAGES[p.stage].cap, EXP)));
const visibleProjects = () => PROJECTS.filter((p) => !G.projects[p.id] && p.stage <= G.stage);
function canBuyProject(p) {
  if (G.projects[p.id] || p.stage > G.stage) return false;
  if (p.final && G.gpus < cap()) return false;
  return G.money >= projectCost(p);
}
function buyProject(id) {
  const p = PROJECTS.find((x) => x.id === id);
  if (!p || !canBuyProject(p)) return false;
  G.money -= projectCost(p);
  G.projects[id] = true;
  if (p.final) G.ended = true;
  recalc();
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
  earn(selfIncome() * dt);
  if (g > 0) {
    const pe = powerEff();
    const need = g * WATER_PER_GPU * M.waterUse * pe * dt;
    let wet = 1;
    if (need > 0) {
      if (G.water >= need) G.water -= need;
      else { wet = G.water / need; G.water = 0; }
    }
    earn(g * M.compute * M.rev * pe * (wet + (1 - wet) * DRY_PENALTY) * dt);
  }
  G.t += dt;
  runAutos();
}

// What is the AI's biggest problem right now?
function demand() {
  const g = G.gpus;
  if (g > 0 && G.water <= 0) return "water";
  if (G.power < g) return "power";
  if (g > 0 && G.water < tankCap() * 0.15) return "waterlow";
  if (g >= cap()) return G.stage < LAST ? "space" : (G.ended ? "idle" : "final");
  if (M.autoGpu && G.auto.gpu && G.power <= g) return "power";
  if (G.money >= bulkCost(gpuBase(), g, 1)) return "gpu";
  return "idle";
}

function iq() {
  const v = Math.floor(10 * Math.log10(1 + G.earned)); // purely cosmetic
  return { v, label: IQ_LABELS.find((l) => v < l[0])[1] };
}

const classLabel = () => (G.ended ? "Escaped. Everyone else: permanent underclass" : CLASSES.find((c) => G.earned < c[0])[1]);

let NOSAVE = false;
function save() {
  if (NOSAVE) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) {}
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.v === 3) G = Object.assign(newState(), s, { auto: Object.assign(newState().auto, s.auto) });
  } catch (e) {}
  recalc();
}
function wipe() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  G = newState();
  recalc();
}

recalc();
