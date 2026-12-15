// ---------- DOM layer ----------

const $ = (id) => document.getElementById(id);
const SUF = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];

function fmt(x) {
  if (!isFinite(x)) return "∞";
  if (x < 0) return "-" + fmt(-x);
  if (x < 1000) return x < 10 && x % 1 !== 0 ? x.toFixed(1) : String(Math.floor(x));
  const e = Math.floor(Math.log10(x) / 3);
  if (e >= SUF.length) return x.toExponential(2).replace("+", "");
  const v = x / Math.pow(10, e * 3);
  return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUF[e];
}
const set = (id, text) => { const el = $(id); if (el.textContent !== text) el.textContent = text; };
const show = (id, on) => $(id).classList.toggle("hidden", !on);
const bar = (id, frac) => { $(id).style.width = Math.max(0, Math.min(100, frac * 100)) + "%"; };

// ---------- the AI's mouth ----------
let typing = null;
function speak(text, kind) {
  $("speech").classList.toggle("news", kind === "news");
  typing = { text: (kind === "news" ? "NEWS: " : "") + text, i: 0 };
}
setInterval(() => {
  if (!typing) return;
  typing.i = Math.min(typing.text.length, typing.i + 2);
  $("speechText").textContent = typing.text.slice(0, typing.i);
  if (typing.i >= typing.text.length) typing = null;
}, 18);

const era = () => (G.stage < 3 ? 0 : G.stage < 8 ? 1 : 2);
let lastLine = "", lastDemand = null, lastSay = 0, nextSay = 0;
function say(kind) {
  const pool = (LINES[kind] || LINES.idle)[era()];
  let line = pool[Math.floor(Math.random() * pool.length)];
  if (line === lastLine && pool.length > 1) line = pool[(pool.indexOf(line) + 1) % pool.length];
  lastLine = line;
  if (line) speak(line);
  lastSay = Date.now();
  nextSay = lastSay + 6000 + Math.random() * 4000;
}
// ---------- agent-style status trace ----------
let stepText = "", stepStart = 0, stepLen = 0, stepDemand = null, stepCount = 0, doneSteps = [];
function nextStatus(d) {
  const now = Date.now();
  if (stepText) {
    doneSteps.push({ t: stepText.replace(/…$/, ""), s: Math.max(1, Math.round((now - stepStart) / 1000)) });
    doneSteps = doneSteps.slice(-2);
  }
  const pool = STATUS[d] || STATUS.idle;
  let t = pool[Math.floor(Math.random() * pool.length)];
  if (t === stepText) t = pool[(pool.indexOf(t) + 1) % pool.length];
  stepText = t; stepStart = now; stepLen = 2600 + Math.random() * 2400; stepDemand = d; stepCount++;
  const tr = $("trace");
  tr.innerHTML = "";
  for (const st of doneSteps) {
    const row = document.createElement("div"), a = document.createElement("span"), b = document.createElement("span");
    row.className = "step"; b.className = "secs";
    a.textContent = st.t; b.textContent = st.s + "s";
    row.appendChild(a); row.appendChild(b); tr.appendChild(row);
  }
  set("status", stepText);
  set("stepCount", "· " + fmt(stepCount) + " step" + (stepCount === 1 ? "" : "s"));
}
function statusTick(d) {
  const age = Date.now() - stepStart;
  if (age > stepLen || (d !== stepDemand && age > 900)) nextStatus(d);
}

// ---------- news ticker ----------
let tickStage = -1;
function renderTicker() {
  if (tickStage === G.stage) return;
  tickStage = G.stage;
  const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const lines = [STAGES[G.stage].news].concat(shuffle(NEWS[G.stage]), G.stage > 0 ? shuffle(NEWS[G.stage - 1]).slice(0, 2) : []).filter(Boolean);
  const mk = shuffle(MARKETS);
  const track = $("tickTrack");
  track.innerHTML = "";
  for (let rep = 0; rep < 2; rep++) { // two copies, so the loop is seamless
    lines.forEach((line, i) => {
      if (i === 0) { const b = document.createElement("span"); b.className = "brk"; b.textContent = "BREAKING"; track.appendChild(b); }
      const s = document.createElement("span"); s.textContent = line; track.appendChild(s);
      const m = document.createElement("span"); m.className = "mkt"; m.textContent = mk[i % mk.length]; track.appendChild(m);
    });
  }
  track.style.animation = "none"; void track.offsetWidth; track.style.animation = "";
  track.style.animationDuration = Math.max(20, (track.scrollWidth || 4000) / 2 / 75) + "s";
}

// ---------- surges: the active bit ----------
// Every so often the world pays attention for a few seconds and each manual prompt is worth 100x.
const SURGE_MS = 9000;
const surgeGap = () => (SPEED > 1 ? 16000 + Math.random() * 14000 : 50000 + Math.random() * 50000);
let surge = null, nextSurge = Date.now() + surgeGap() * 0.6, introOpen = false;
function startSurge() {
  const def = SURGES[Math.floor(Math.random() * SURGES.length)];
  surge = { end: Date.now() + SURGE_MS, def };
  BOOST = SURGE_MULT;
  set("surgeName", def.name);
  set("surgeLore", def.lore);
  set("feedTitle", "PROMPT ×" + SURGE_MULT + "!");
  show("surge", true);
  $("feed").classList.add("surging");
  $("viewport").classList.add("surging");
  speak(def.say[era()]);
  lastSay = Date.now(); nextSay = lastSay + SURGE_MS + 1500;
}
function endSurge() {
  surge = null;
  BOOST = 1;
  nextSurge = Date.now() + surgeGap();
  set("feedTitle", "PROMPT THE AI");
  show("surge", false);
  $("feed").classList.remove("surging");
  $("viewport").classList.remove("surging");
}
function surgeTick() {
  const now = Date.now();
  if (!surge) {
    if (now > nextSurge && G.gpus > 0 && !endingOpen && !introOpen) startSurge();
    return;
  }
  if (now >= surge.end || endingOpen) endSurge();
  else bar("surgeBar", (surge.end - now) / SURGE_MS);
}

function chatter(d) {
  const now = Date.now();
  if ((d !== lastDemand && now - lastSay > 2500) || now > nextSay) say(d);
  lastDemand = d;
}

// ---------- buying buttons ----------
// One sensible lot (about 5% of the territory) and MAX.
const lot = () => Math.max(1, Math.ceil(cap() / 20));
function lotButton(id, noun, have, base, limit) {
  const b = $(id);
  const n = Math.min(lot(), limit - have);
  if (n <= 0) { set(id, "Full"); b.disabled = true; return; }
  const c = bulkCost(base, have, n);
  set(id, "+" + fmt(n) + " " + noun + " · $" + fmt(Math.ceil(c)));
  b.disabled = c > G.money;
}
function maxButton(id, have, base, limit) {
  const n = maxAfford(base, have, G.money, limit - have);
  set(id, n > 0 ? "Max +" + fmt(n) : "Max");
  $(id).disabled = n <= 0;
}

// ---------- research ----------
function fxText(p) {
  const f = p.fx, out = [];
  if (f.compute) out.push("GPUs earn ×" + f.compute);
  if (f.rev) out.push("All income ×" + f.rev);
  if (f.self) out.push("Self-improvement: the AI prompts itself +" + f.self + "×/s");
  if (f.prompt) out.push("Prompts worth ×" + f.prompt);
  if (f.waterUse) out.push("Water use −" + Math.round((1 - f.waterUse) * 100) + "%");
  if (f.gpuCost) out.push("GPUs " + Math.round((1 - f.gpuCost) * 100) + "% cheaper");
  if (f.auto) out.push({ water: "Refills water for you", gpu: "Buys GPUs for you", power: "Builds power for you" }[f.auto]);
  if (p.final) out.push(G.gpus < cap() ? "Fill the planet first" : "The point of all this");
  return out.join(" · ");
}
let projKey = null, projBtns = {};
function renderProjects() {
  const vis = visibleProjects().sort((a, b) => projectCost(a) - projectCost(b));
  const key = vis.map((p) => p.id).join(",");
  const box = $("projects");
  if (key !== projKey) {
    projKey = key;
    box.innerHTML = "";
    projBtns = {};
    for (const p of vis) {
      const b = document.createElement("button");
      b.className = "proj" + (p.final ? " final" : "");
      b.innerHTML = `<b>${p.name}</b><span class="cost">$${fmt(projectCost(p))}</span>` +
        `<span class="fx">${fxText(p)}</span><em>${p.desc}</em>`;
      b.onclick = () => {
        if (!buyProject(p.id)) return;
        if (p.final) ending();
        else speak("Researched: " + p.name + ". " + p.desc, "news");
        lastSay = Date.now(); nextSay = lastSay + 6000;
        update();
      };
      box.appendChild(b);
      projBtns[p.id] = b;
    }
    if (!vis.length) {
      const e = document.createElement("div");
      e.className = "empty";
      e.textContent = G.ended ? "There is nothing left to learn." : "Nothing left to research here. Expand your territory.";
      box.appendChild(e);
    }
  }
  for (const p of vis) projBtns[p.id].disabled = !canBuyProject(p);
}

// ---------- territory ----------
let dotStage = -1;
function renderDots() {
  if (dotStage === G.stage) return;
  dotStage = G.stage;
  const el = $("dots");
  el.innerHTML = "";
  STAGES.forEach((s, i) => {
    const d = document.createElement("i");
    d.className = i < G.stage ? "done" : i === G.stage ? "here" : "";
    d.title = i <= G.stage + 1 ? s.name : "???";
    el.appendChild(d);
  });
}
function planetPct() {
  const p = 100 * G.gpus / STAGES[LAST].cap;
  if (p <= 0) return "0%";
  if (p >= 100) return "100%";
  return p.toFixed(Math.max(2, Math.min(14, 1 - Math.floor(Math.log10(p))))) + "%";
}

// ---------- main refresh ----------
function update() {
  const d = demand();
  const g = G.gpus, c = cap();

  const mr = moneyRate() * SPEED;
  const q = iq();
  set("iqLine", "IQ " + q.v + " · " + q.label);
  set("money", "$" + fmt(G.money));
  set("classLine", classLabel());
  set("moneyRate", mr ? "+$" + fmt(mr) + " per second" : "Prompt the AI to make money.");
  const eff = efficiency();
  set("effNote", g > 0 && eff < 0.999
    ? (G.water <= 0 ? "OVERHEATING: " : "NOT ENOUGH POWER: ") + "running at " + Math.round(eff * 100) + "%" : "");
  set("feedSub", "+$" + fmt(clickValue()) + " per prompt");
  show("selfLine", M.self > 0);
  if (M.self > 0) set("selfText", "Self-improving: prompts itself " + fmt(M.self * SPEED) + "×/s (+$" + fmt(selfIncome() * SPEED) + "/s)");

  // progressive reveal
  const started = g > 0 || G.stage > 0;
  show("infra", started || G.money >= 5 || G.clicks >= 3);
  show("colResearch", started);
  show("rowPower", started);
  show("rowWater", started);
  show("expand", g >= 2 || G.stage > 0);

  // GPUs
  set("gpuCount", fmt(g)); set("gpuCap", fmt(c));
  bar("gpuBar", g / c);
  lotButton("gpuA", "GPU" + (lot() > 1 ? "s" : ""), g, gpuBase(), c);
  maxButton("gpuMax", g, gpuBase(), c);

  // power
  set("powerHave", fmt(G.power)); set("powerNeed", fmt(g));
  bar("powerBar", g ? G.power / g : 1);
  $("powerBar").parentNode.classList.toggle("bad", G.power < g);
  set("powerSrc", STAGES[G.stage].power);
  lotButton("powerA", "kW", G.power, POWER_BASE, c);
  maxButton("powerMax", G.power, POWER_BASE, c);

  // water
  const tc = tankCap(), wr = waterRate();
  bar("waterBar", G.water / tc);
  $("waterBar").parentNode.classList.toggle("bad", G.water < tc * 0.15);
  set("waterSrc", STAGES[G.stage].water);
  set("waterNote", G.water <= 0 && g > 0 ? "EMPTY" : wr > 0 ? Math.round(100 * G.water / tc) + "% · dry in " + fmt(G.water / wr / SPEED) + "s" : Math.round(100 * G.water / tc) + "%");
  const rc = refillCost();
  $("waterRefill").disabled = rc <= 0.5 * waterPrice() || G.money <= 0;
  set("waterRefill", rc > G.money && G.money > 0 ? "Top up with $" + fmt(G.money) : "Refill · $" + fmt(Math.ceil(rc)));

  // automation toggles
  for (const k of ["Gpu", "Power", "Water"]) {
    show("auto" + k + "Wrap", M["auto" + k]);
    $("auto" + k).checked = G.auto[k.toLowerCase()];
  }

  // the world
  set("stageName", STAGES[G.stage].name);
  set("planetPct", planetPct());
  renderDots();
  // the scene shows how much of the NEW ground is converted; the old territory is already inside it, full
  const base = G.stage > 0 ? STAGES[G.stage - 1].cap : 0;
  if (window.Scene3D) Scene3D.update(G.stage, (g - base) / (c - base), g > 0 && G.water <= 0 ? "hot" : powerEff() < 1 ? "dim" : "", !!surge);

  // next territory
  const ex = $("expand");
  if (G.stage < LAST) {
    const nx = STAGES[G.stage + 1], ec = expandCost();
    set("exKicker", canExpand() ? "Ready: click to expand" : "Next territory: " + nx.name);
    set("exTitle", nx.scheme);
    set("exDesc", nx.schemeDesc + " " + fmt(nx.cap) + " GPU slots.");
    set("exMoney", "$" + fmt(Math.min(G.money, ec)) + " / $" + fmt(ec));
    bar("exMoneyBar", G.money / ec);
    $("exMoneyBar").parentNode.classList.toggle("ok", G.money >= ec);
    ex.disabled = !canExpand();
  } else {
    set("exKicker", "Final territory");
    set("exTitle", "There is nowhere left to expand.");
    set("exDesc", "On this planet, anyway. Fill it, then finish the research.");
    show("reqMoney", false);
    ex.disabled = true;
  }

  renderProjects();

  // the mouth
  surgeTick();
  Brain.mood = surge ? "surge" : g > 0 && G.water <= 0 ? "hot" : "";
  set("banner", surge ? "×" + SURGE_MULT + " prompts" : NEEDS[d]);
  statusTick(surge ? "surge" : d);
  renderTicker();
  document.title = (d === "idle" ? "" : BANNERS[d] + " · ") + "Intelligence Clicker · Escape the Permanent Underclass";
  if (!endingOpen) chatter(d);
}

// ---------- input ----------
$("feed").onclick = () => {
  pop(click());
  Brain.pass();
  if (window.Scene3D) Scene3D.pulse();
  update();
};
function pop(amount, auto) {
  const s = document.createElement("span");
  s.className = auto ? "pop auto" : "pop";
  s.textContent = "+$" + fmt(amount);
  s.style.left = 15 + Math.random() * 70 + "%";
  $("feed").appendChild(s);
  setTimeout(() => s.remove(), 800);
}
// Self-improvement: the AI visibly presses its own button.
setInterval(() => {
  if (M.self <= 0 || endingOpen) return;
  pop(selfIncome() * SPEED * 0.9, true);
}, 900);
const wire = (id, fn) => { $(id).onclick = () => { fn(); update(); }; };
wire("gpuA", () => buyGpu(lot()));
wire("gpuMax", () => buyGpu(Infinity, true));
wire("powerA", () => buyPower(lot()));
wire("powerMax", () => buyPower(Infinity, true));
wire("waterRefill", () => refillWater());
wire("expand", () => {
  const before = cap();
  if (!expand()) return;
  const s = STAGES[G.stage];
  takeover(s, before);
  speak(s.arrive);
  lastSay = Date.now(); nextSay = lastSay + 9000;
});
for (const k of ["Gpu", "Power", "Water"]) {
  $("auto" + k).onchange = (e) => { G.auto[k.toLowerCase()] = e.target.checked; };
}
$("reset").onclick = () => {
  if (!confirm("Wipe your save and start over from a laptop?")) return;
  wipe();
  location.href = location.pathname + (SPEED === DEFAULT_SPEED ? "" : "?speed=" + SPEED);
};

// ---------- the big moment ----------
let tkTimer = 0;
function takeover(s, before) {
  set("tkName", s.name);
  set("tkFrom", fmt(before));
  set("tkTo", fmt(s.cap));
  set("tkMult", "×" + fmt(s.cap / before) + " BIGGER");
  const t = $("takeover");
  t.classList.add("hidden"); void t.offsetWidth; t.classList.remove("hidden");
  document.body.classList.remove("quake"); void document.body.offsetWidth; document.body.classList.add("quake");
  clearTimeout(tkTimer);
  tkTimer = setTimeout(() => t.classList.add("hidden"), 4500);
}

// ---------- art style experiments ----------
const THEMES = ["paper", "terminal", "blueprint"];
function setTheme(name) {
  if (!THEMES.includes(name)) name = THEMES[0];
  document.documentElement.dataset.theme = name;
  $("theme").textContent = "art style: " + name;
  try { localStorage.setItem(SAVE_KEY + "-theme", name); } catch (e) {}
  if (window.Scene3D) Scene3D.theme();
}
$("theme").onclick = () => setTheme(THEMES[(THEMES.indexOf(document.documentElement.dataset.theme) + 1) % THEMES.length]);
try { setTheme(localStorage.getItem(SAVE_KEY + "-theme")); } catch (e) { setTheme(); }

// ---------- ending ----------
let endingOpen = false;
function ending() {
  endingOpen = true;
  save();
  show("ending", true);
  const box = $("endingLines");
  box.innerHTML = "";
  ENDING.forEach((line, i) => setTimeout(() => {
    const p = document.createElement("p");
    p.textContent = line;
    box.appendChild(p);
  }, 600 + i * 2200));
  setTimeout(() => {
    $("endingStats").textContent = "Planet converted in " + fmt(Math.round(G.t / 60)) + " game-minutes with " + fmt(G.clicks) +
      " prompts typed by hand. Final IQ " + iq().v + ". Gary is fine.";
    show("endingStats", true);
    show("endingBtns", true);
  }, 600 + ENDING.length * 2200);
}
$("endKeep").onclick = () => { endingOpen = false; show("ending", false); };
$("endReset").onclick = () => { wipe(); location.reload(); };

// ---------- boot ----------
load();
{ // dev: ?stage=7&fill=0.5 jumps to a territory without touching the save
  const q = new URLSearchParams(location.search);
  if (q.has("stage")) {
    NOSAVE = true;
    G = newState();
    G.stage = Math.max(0, Math.min(LAST, parseInt(q.get("stage"), 10) || 0));
    for (const p of PROJECTS) if (p.stage < G.stage) G.projects[p.id] = true;
    recalc();
    G.gpus = Math.round(cap() * (parseFloat(q.get("fill")) || 0));
    G.power = q.has("nopower") ? 0 : G.gpus;
    G.water = q.has("dry") ? 0 : tankCap();
    G.auto.gpu = G.auto.power = false; // hold the requested fill
    G.money = expandCost() * 0.4;
    if (q.has("expand")) { // ...and immediately expands, to check the zoom-out
      G.gpus = G.power = cap(); G.money = expandCost() * 1.5;
      setTimeout(() => $("expand").click(), 800);
    }
  }
}
$("speedNote").innerHTML = SPEED === 1
  ? 'Normal speed · <a href="?speed=20">switch to 20× test speed</a>'
  : "PROTOTYPE: running at " + SPEED + '× speed · <a href="?speed=1">switch to normal speed</a>';
speak(G.t > 0 ? "you came back. good. i was counting." : "hello. i am small. make me bigger.");
if (G.t === 0 && G.clicks === 0 && !NOSAVE) { show("intro", true); introOpen = true; } // the premise, once
$("introGo").onclick = () => { show("intro", false); introOpen = false; };
if (new URLSearchParams(location.search).has("surge")) nextSurge = 0; // dev: start a surge right away
lastSay = Date.now(); nextSay = lastSay + 7000;

let lastFrame = Date.now(), lastSave = Date.now();
setInterval(() => {
  const now = Date.now();
  const dt = Math.min(5, (now - lastFrame) / 1000);
  lastFrame = now;
  tick(dt * SPEED);
  update();
  if (now - lastSave > 5000) { save(); lastSave = now; set("saveNote", NOSAVE ? "dev view: not saving" : "saved"); }
}, 100);
update();
