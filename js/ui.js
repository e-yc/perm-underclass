// ---------- the page ----------
// Everything that is not the 3D view: the money, the sign for what to feed it next, the keys that buy machines,
// the tag for the next territory, research, the news. How it looks is all in style.css. The scene (scene.js,
// line.js) draws the world and the floor under it, and asks this file what the words on them should say.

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
      if (i === 0) { const b = document.createElement("span"); b.className = "brk"; b.textContent = "Breaking"; track.appendChild(b); }
      const s = document.createElement("span"); s.textContent = line; track.appendChild(s);
      const m = document.createElement("span"); m.className = "mkt"; m.textContent = mk[i % mk.length]; track.appendChild(m);
    });
  }
  track.style.animation = "none"; void track.offsetWidth; track.style.animation = "";
  track.style.animationDuration = Math.max(20, (track.scrollWidth || 4000) / 2 / 75) + "s";
}

// ---------- surges: the active bit ----------
// Every so often the world pays attention for a few seconds and each copy you make by hand sells for 100x.
const SURGE_MS = 9000;
const surgeGap = () => (SPEED > 1 ? 16000 + Math.random() * 14000 : 50000 + Math.random() * 50000);
let surge = null, nextSurge = Date.now() + surgeGap() * 0.6, introOpen = false;
function startSurge() {
  const def = SURGES[Math.floor(Math.random() * SURGES.length)];
  surge = { end: Date.now() + SURGE_MS, def };
  BOOST = SURGE_MULT;
  set("surgeName", def.name);
  set("surgeLore", def.lore);
  set("feedTitle", "Copies ×" + SURGE_MULT);
  show("surge", true);
  $("feed").classList.add("surging");
  $("viewport").classList.add("surging");
}
function endSurge() {
  surge = null;
  BOOST = 1;
  nextSurge = Date.now() + surgeGap();
  set("feedTitle", "Make a copy");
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

// ---------- buying buttons ----------
// One sensible lot (about 5% of the territory) and MAX.
const lot = () => Math.max(1, Math.ceil(cap() / 20));
const keyText = {};
function key(id, does, cost) { // a key says what it does, then what it costs
  const k = does + "|" + (cost || "");
  if (keyText[id] === k) return;
  keyText[id] = k;
  const b = $(id);
  b.textContent = "";
  for (const [cls, text] of [["k-do", does], ["k-cost", cost]]) {
    if (!text) continue;
    const sp = document.createElement("span");
    sp.className = cls; sp.textContent = text;
    b.appendChild(sp);
  }
}
function lotButton(id, noun, have, base, limit) {
  const b = $(id);
  const n = Math.min(lot(), limit - have);
  if (n <= 0) { key(id, "Full"); b.disabled = true; return; }
  const c = bulkCost(base, have, n);
  key(id, "+" + fmt(n) + (noun ? " " + noun : ""), "$" + fmt(Math.ceil(c)));
  b.disabled = c > G.money;
}
function maxButton(id, have, base, limit, short) {
  const n = maxAfford(base, have, G.money, limit - have);
  key(id, n > 0 && !short ? "Max +" + fmt(n) : "Max");
  $(id).disabled = n <= 0;
}

// ---------- research ----------
function fxText(p) {
  const f = p.fx, out = [];
  if (f.compute) out.push("GPUs earn ×" + f.compute);
  if (f.rev) out.push("All income ×" + f.rev);
  if (f.self) out.push("Adds a printer: " + (f.self >= 1 ? f.self + (f.self > 1 ? " copies" : " copy") + " a second" : "a copy every " + Math.round(1 / f.self) + " seconds"));
  if (f.prompt) out.push("Copies sell for ×" + f.prompt);
  if (f.waterUse) out.push("Water use −" + Math.round((1 - f.waterUse) * 100) + "%");
  if (f.gpuCost) out.push("GPUs " + Math.round((1 - f.gpuCost) * 100) + "% cheaper");
  if (f.auto) out.push({ water: "Refills water for you", gpu: "Buys GPUs for you", power: "Builds power for you" }[f.auto]);
  if (p.final) out.push(G.gpus < cap() ? "Fill the planet first" : "The point of all this");
  return out.join(". ");
}
let projKey = null, projBtns = {};
function renderProjects() {
  const vis = visibleProjects().filter((p) => !p.feed).sort((a, b) => projectCost(a) - projectCost(b));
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

// ---------- research tree ----------
// Tiers are territories, running left to right; lanes are kinds of research, top to bottom.
const TG = { ts: 150, ls: 43, nw: 136, nh: 36, px: 12, py: 26 }; // tier and lane spacing, node size, padding
const NS = "http://www.w3.org/2000/svg";
const laneIndex = (id) => LANES.findIndex((l) => l.id === id);
function nodeXY(n) {
  return [TG.px + (n.tier + 1) * TG.ts, TG.py + laneIndex(n.lane) * TG.ls];
}
// own: bought · can: affordable now · open: unlocked, saving up · lock: needs something first · far: next territory
function nodeState(p) {
  if (G.projects[p.id]) return "own";
  if (p.stage > G.stage) return "far";
  if (!reqsMet(p) || (p.final && G.gpus < cap())) return "lock";
  return G.money >= projectCost(p) ? "can" : "open";
}

let tipId = null, tipEl = null;
function fillTip() {
  const tip = $("tip");
  if (tipId === "root") { tip.innerHTML = `<div class="tip-head"><b>${ROOT.name}</b></div><em>${ROOT.desc}</em>`; return; }
  const p = projectById(tipId), st = nodeState(p), cost = projectCost(p);
  const missing = p.req.filter((id) => !G.projects[id]).map((id) => projectById(id).name + (projectById(id).feed ? " (feed it that)" : ""));
  const status = st === "own" ? "Researched"
    : st === "far" ? "Unlocks in " + STAGES[p.stage].name
    : st === "lock" ? (missing.length ? "Needs: " + missing.join(", ") : "Fill the planet with GPUs first")
    : st === "can" ? "Click to research"
    : "$" + fmt(G.money) + " of $" + fmt(cost);
  const html = `<div class="tip-head"><b>${p.name}</b><span>${st === "own" ? "" : "$" + fmt(cost)}</span></div>` +
    `<div class="tip-fx">${fxText(p)}</div>` + (st === "far" ? "" : `<em>${p.desc}</em>`) +
    `<div class="tip-st ${st}">${status}</div>`;
  if (tip.innerHTML !== html) tip.innerHTML = html;
}
function showTip(id, el) {
  tipId = id; tipEl = el;
  fillTip();
  const tip = $("tip");
  tip.classList.remove("hidden");
  const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = r.left + r.width / 2 - tw / 2, y = r.bottom + 10; // under the node, and always fully on screen
  if (y + th > innerHeight - 8) y = r.top - th - 10;
  tip.style.left = Math.max(8, Math.min(innerWidth - tw - 8, x)) + "px";
  tip.style.top = Math.max(8, Math.min(innerHeight - th - 8, y)) + "px";
}
function hideTip() { tipId = tipEl = null; $("tip").classList.add("hidden"); }

let treeKey = null, treeNodes = {}, treeEdges = [], treeFocus = true;
function renderTree() {
  if (L === "classic") return;
  const g = TG, maxTier = Math.min(G.stage + 1, LAST + 1), last = maxTier + 1;
  const key = "t" + maxTier, tree = $("tree");
  const div = (cls, text) => { const e = document.createElement("div"); e.className = cls; if (text) e.textContent = text; return e; };
  const at = (e, x, y, w, h) => { e.style.left = x + "px"; e.style.top = y + "px"; if (w) e.style.width = w + "px"; if (h) e.style.height = h + "px"; return e; };

  if (key !== treeKey) {
    treeKey = key; treeNodes = {}; treeEdges = []; hideTip();
    tree.innerHTML = "";
    const rows = LANES.length - 1;
    const W = g.px * 2 + last * g.ts + g.nw, H = g.py + rows * g.ls + g.nh + 10;
    tree.style.width = W + "px"; tree.style.height = H + "px";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", W); svg.setAttribute("height", H);
    tree.appendChild(svg);
    const nodes = [ROOT].concat(PROJECTS.filter((p) => !p.feed && p.tier <= maxTier));

    for (const n of nodes) { // wiring first, so nodes sit on top of it
      if (n === ROOT) continue;
      const needs = n.req.map(projectById).filter((r) => !r.feed);
      for (const s of needs.length ? needs : [ROOT]) {
        const [x1, y1] = nodeXY(s), [x2, y2] = nodeXY(n);
        const a = y1 + g.nh / 2, b = y2 + g.nh / 2, m = x2 - (g.ts - g.nw) / 2;
        const d = a === b ? `M${x1 + g.nw} ${a}H${x2}` : `M${x1 + g.nw} ${a}H${m}V${b}H${x2}`;
        const path = document.createElementNS(NS, "path");
        path.setAttribute("d", d);
        svg.appendChild(path);
        treeEdges.push({ path, to: n });
      }
    }
    for (let t = 0; t <= Math.min(maxTier, LAST); t++) { // territory names along the tiers
      const h = div("th" + (t === G.stage ? " here" : ""), STAGES[t].name);
      h.style.maxWidth = g.ts - 12 + "px";
      tree.appendChild(at(h, g.px + (t + 1) * g.ts, 6));
    }
    LANES.forEach((ln) => { // lane names beside the root
      if (ln.id === ROOT.lane) return;
      const [x, y] = nodeXY({ tier: -1, lane: ln.id });
      tree.appendChild(at(div("ll", ln.name), x, y, g.nw, g.nh));
    });
    for (const n of nodes) {
      const b = document.createElement("button");
      b.type = "button";
      const [x, y] = nodeXY(n);
      at(b, x, y, g.nw, g.nh);
      const gl = document.createElement("span"), lb = document.createElement("span");
      gl.className = "tg"; lb.className = "tl";
      gl.textContent = n === ROOT ? "AI" : n.final ? "★" : LANES[laneIndex(n.lane)].glyph;
      lb.textContent = n.name;
      b.appendChild(gl); b.appendChild(lb);
      b.onmouseenter = b.onfocus = () => showTip(n.id, b);
      b.onmouseleave = b.onblur = hideTip;
      b.onclick = () => {
        if (n === ROOT || !buyProject(n.id)) return;
        b.classList.add("just");
        setTimeout(() => b.classList.remove("just"), 700);
        if (n.final) ending();
        update();
      };
      tree.appendChild(b);
      treeNodes[n.id] = b;
    }
    treeFocus = true;
  }

  let ready = 0;
  for (const id in treeNodes) {
    const b = treeNodes[id];
    let cls = "tn root own";
    if (id !== "root") {
      const p = projectById(id), st = nodeState(p);
      if (st === "can") ready++;
      cls = "tn " + st + (p.final ? " final" : "");
      b.style.setProperty("--p", st === "open" ? Math.min(1, G.money / projectCost(p)).toFixed(3) : "0");
    }
    if (b.classList.contains("just")) cls += " just";
    if (b.className !== cls) b.className = cls;
  }
  for (const e of treeEdges) {
    const c = G.projects[e.to.id] ? "on" : e.to.stage <= G.stage && reqsMet(e.to) ? "live" : "";
    if (e.path.getAttribute("class") !== c) e.path.setAttribute("class", c);
  }
  set("researchCount", ready ? ready + " ready" : "");
  set("researchBadge", ready ? ready + " ready" : "");
  $("researchBtn").classList.toggle("has", ready > 0);

  const sc = $("treeScroll"); // keep the frontier in view when it moves
  if (treeFocus && sc.clientWidth) {
    treeFocus = false;
    sc.scrollLeft = Math.max(0, g.px + last * g.ts + g.nw + 12 - sc.clientWidth);
  }
  if (tipId) fillTip();
}
$("treeScroll").addEventListener("wheel", (e) => { // a mouse wheel scrolls the tree sideways
  if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  $("treeScroll").scrollLeft += e.deltaY;
  e.preventDefault();
}, { passive: false });
$("treeScroll").addEventListener("scroll", hideTip);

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
  set("money", "$" + fmt(G.money));
  set("classLine", classLabel());
  set("rateNum", mr ? "+$" + fmt(mr) : "");
  set("moneyRate", mr ? "a second" : M.fed ? "Click " + CLICK_NAMES[G.stage] + " to make a copy." : "It has nothing to copy yet.");
  const eff = efficiency();
  set("effNote", g > 0 && eff < 0.999
    ? (G.water <= 0 ? "Overheating: " : "Not enough power: ") + "the GPUs are running at " + Math.round(eff * 100) + "%" : "");
  set("feedSub", "+$" + fmt(clickValue()) + " a copy");
  // where the money comes from: the three streams that end at the internet
  show("streams", !!M.fed);
  show("printWrap", M.self > 0);
  show("crateWrap", g > 0);
  set("printRate", "$" + fmt(selfIncome() * SPEED) + "/s");
  set("gpuRate", "$" + fmt(gpuIncome() * SPEED) + "/s");
  set("handRate", "$" + fmt(clickValue()));
  set("promptRate", window.Scene3D || M.fed ? "" : "Feed it something first.");
  if (window.Scene3D) {
    const fed = fedList();
    Scene3D.line(fed.map((p) => p.feed.art), fed.map((p) => p.fx.self || 0)); // one printer for each thing it has eaten
    Scene3D.flow(g > 0 ? (0.3 + 0.2 * Math.log10(1 + g)) * efficiency() : 0, g > 0);
  }
  renderFeed();

  // progressive reveal
  const started = g > 0 || G.stage > 0, infraOn = started || G.money >= 5 || G.clicks >= 3;
  show("infra", infraOn);
  // an empty lane on the floor says what it is for
  if (window.Scene3D) Scene3D.hints(M.fed ? "" : "Copies of whatever it eats will roll along here to be sold.",
    infraOn && g === 0 ? "A GPU is a machine that ships copies by the crate, all day, without you." : "");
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
  lotButton("powerA", "", G.power, POWER_BASE, c); // power and water are side systems: short labels, one line each
  maxButton("powerMax", G.power, POWER_BASE, c, true);

  // water
  const tc = tankCap(), wr = waterRate();
  bar("waterBar", G.water / tc);
  $("waterBar").parentNode.classList.toggle("bad", G.water < tc * 0.15);
  set("waterSrc", STAGES[G.stage].water);
  set("waterNote", G.water <= 0 && g > 0 ? "Empty" : wr > 0 ? Math.round(100 * G.water / tc) + "%, dry in " + fmt(G.water / wr / SPEED) + "s" : Math.round(100 * G.water / tc) + "%");
  const rc = refillCost();
  $("waterRefill").disabled = rc <= 0.5 * waterPrice() || G.money <= 0;
  if (rc > G.money && G.money > 0) key("waterRefill", "Top up", "$" + fmt(G.money)); else key("waterRefill", "Refill", "$" + fmt(Math.ceil(rc)));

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
    set("exKicker", canExpand() ? "Expand to " + nx.name : "Next: " + nx.name);
    set("exTitle", nx.scheme);
    set("exDesc", nx.schemeDesc + " Room for " + fmt(nx.cap) + " GPUs.");
    set("exMoney", canExpand() ? "$" + fmt(ec) : "$" + fmt(Math.min(G.money, ec)) + " of $" + fmt(ec));
    bar("exMoneyBar", G.money / ec);
    $("exMoneyBar").parentNode.classList.toggle("ok", G.money >= ec);
    ex.disabled = !canExpand();
  } else {
    set("exKicker", "The last territory");
    set("exTitle", "There is nowhere left to expand.");
    set("exDesc", "On this planet, anyway. Fill it, then finish the research.");
    show("reqMoney", false);
    ex.disabled = true;
  }

  renderProjects();
  renderTree();
  applyInsets();
  document.documentElement.classList.toggle("hinting", !M.fed || G.clicks < 6 || Date.now() < missHint);
  set("worldHint", M.fed ? "Click " + CLICK_NAMES[G.stage] + " to make more copies. Drag to look around." // the thing you click is the place itself
    : window.Scene3D ? "Drag the cookbook into your laptop" : "Feed it something first");
  // the laptop's face shows the AI's biggest problem
  if (window.Scene3D) Scene3D.heroMood(surge ? "surge" : { feed: "hungry", water: "hot", waterlow: "thirsty", power: "dim", gpu: "want", space: "cramped", final: "final" }[d] || "idle");
  document.documentElement.classList.toggle("novice", G.stage < 2); // the hardware explanations fade out once learned

  // the mouth
  surgeTick();
  renderTicker();
  document.title = (d === "idle" ? "" : BANNERS[d] + " · ") + "Intelligence Clicker · Escape the Permanent Underclass";
}

// ---------- input ----------
$("feed").onclick = () => {
  if (!M.fed) { nudgeFeed(); return; }
  const c = centreAt();
  if (c && c.w > 0) { promptAt(c.x, c.y); return; } // as if you had clicked the middle of the place
  pop(click());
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
// ---------- clicking: the territory on screen is the button ----------
const CALM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
let reactDeck = [], reactStage = -1;
function nextReaction() { // [words, effect]: how the place reacts, without repeating until it has done them all
  if (reactStage !== G.stage || !reactDeck.length) {
    reactStage = G.stage;
    reactDeck = REACTIONS[G.stage].map((p) => [Math.random(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  }
  return reactDeck.pop();
}
// The place reacts where you can see it: Mom comes to the door, a car alarm goes off, a cow jumps.
// The words hang on whatever did it. Returns words to show at the cursor instead if the scene could not show it.
function react() {
  let words = "";
  for (let i = 0; i < 3; i++) {
    const [text, fx] = nextReaction();
    words = text;
    if (!window.Scene3D) break;
    const el = document.createElement("div"), sp = document.createElement("span");
    el.className = "say";
    sp.textContent = text;
    el.appendChild(sp);
    if (!Scene3D.react(fx, el)) continue; // out of sight right now (the far side of the planet): try another
    for (const old of $("viewport").querySelectorAll(".say")) old.remove(); // one voice at a time
    $("viewport").appendChild(el);
    setTimeout(() => el.remove(), 2100);
    return "";
  }
  return words;
}
let promptN = 0;
// one of the things it has eaten, to make a copy of: usually whatever it ate most recently
function someFed() {
  const f = fedList();
  return f.length ? f[Math.random() < 0.45 ? f.length - 1 : Math.floor(Math.random() * f.length)] : null;
}
const vpops = [];
// a number (and maybe some words) floats up from page position (cx, cy)
function numberAt(cx, cy, text, said, cls) {
  const vp = $("viewport"), r = vp.getBoundingClientRect(), el = document.createElement("div");
  el.className = "vpop" + (cls ? " " + cls : "");
  if (text) { const b = document.createElement("b"); b.textContent = text; el.appendChild(b); }
  if (said) { const sp = document.createElement("span"); sp.textContent = said; el.appendChild(sp); }
  // no two leave the same way: each tilts and drifts a little differently, and grows as you speed up
  el.style.left = cx - r.left + "px";
  el.style.top = cy - r.top + "px";
  el.style.setProperty("--dx", Math.round((Math.random() - 0.5) * 90) + "px");
  el.style.setProperty("--rot", ((Math.random() - 0.5) * (said ? 6 : 18)).toFixed(1) + "deg");
  el.style.setProperty("--s", (1 + 0.45 * heat).toFixed(2));
  vp.appendChild(el);
  vpops.push(el);
  while (vpops.length > 18) vpops.shift().remove();
  setTimeout(() => { el.remove(); const i = vpops.indexOf(el); if (i >= 0) vpops.splice(i, 1); }, 950);
}
// A copy is not money until it is sold. One made by hand rides the line to the internet first, so what it
// will fetch is owed until it gets there (or for a few seconds at most, in case nobody is watching it go).
let owedN = 0;
const owed = new Map(); // token -> { v, t, gold }
function ship(v, gold) {
  owed.set(++owedN, { v, t: Date.now(), gold: !!gold });
  return owedN;
}
// it has been sold, at page position (x, y). quiet: just the money, nothing to see.
function settle(tok, x, y, quiet) {
  const o = owed.get(tok);
  if (!o) return;
  owed.delete(tok);
  earn(o.v);
  if (quiet || endingOpen) return;
  numberAt(x, y, "+$" + fmt(o.v), "", o.gold ? "gold" : "");
  coins(x, y, o.gold ? 3 : 1, o.gold);
}
let heat = 0, heatAt = 0; // 0..1: how fast you have been clicking. Everything gets a little bigger with it.
let wordsAt = 0;          // when words last appeared, so fast clicking does not bury the place in captions
// A click at page position (cx, cy): on the territory, or on part of the line. It makes one copy of something it
// has eaten. The copy pops out right there (or out of the printer you clicked, if `art` says which) and is carried off to be sold.
// pressed: the scene already squashed under the cursor.
function promptAt(cx, cy, pressed, art) {
  if (endingOpen || introOpen) return;
  const now = Date.now(), S = window.Scene3D;
  if (!M.fed) { // it has eaten nothing: there is nothing to copy
    numberAt(cx, cy, "", "nothing to copy yet", "none");
    if (S) S.thump(cx, cy, 0, !!pressed);
    nudgeFeed();
    return;
  }
  heat = Math.min(1, heat * Math.exp(-(now - heatAt) / 800) + 0.13);
  heatAt = now;
  const thing = (art && fedList().find((p) => p.feed.art === art)) || someFed(), tok = ship(handCopy(), surge);
  // every fourth click comes with words: the place reacting, or what this particular copy is called
  if (promptN % 4 === 3 && now - wordsAt > 900) {
    wordsAt = now;
    const said = promptN % 8 === 3 ? react() : "“" + thing.feed.titles[Math.floor(Math.random() * thing.feed.titles.length)] + "”";
    if (said) numberAt(cx, cy, "", said, "none");
  }
  promptN++;
  if (!S || !(art ? S.print(art, tok, !!surge) : S.copy(cx, cy, thing.feed.art, tok, !!surge))) settle(tok, cx, cy); // nowhere to watch it go: sold on the spot
  if (S) { S.thump(cx, cy, heat, !!pressed); S.pulse(0.3 + 0.4 * heat); }
  update();
}

// ---------- feeding it ----------
// The other half of the loop. The next thing it wants sits in the bay at the start of the line, with its price
// on it, next to a sign saying what it is. You drag it into the laptop's mouth; the price is paid as it is swallowed.
// Feeding is permanent: a printer for that thing joins the line, and its first few copies are on the house.
let feedKey = null;
function renderFeed() {
  const p = nextFeed(), here = !!p && p.stage <= G.stage, card = $("feedCard"), S = window.Scene3D;
  set("smartLine", "Smartness " + M.fed + ":");
  set("smartIs", smartLabel()); // roughly how smart that makes it
  const key = (p ? p.id : "none") + ":" + M.fed + ":" + here;
  if (key !== feedKey) { // something else is on offer now, or it has just eaten
    feedKey = key;
    const art = $("feedArt"), fed = $("feedFed");
    art.innerHTML = ""; fed.innerHTML = "";
    if (p) art.appendChild(Art.make(p.feed.art, 0, 56));
    art.classList.toggle("mystery", !!p && !here); // the next thing is somewhere you do not own yet: just its shadow
    for (const q of fedList()) { const c = Art.make(q.feed.art, 0, 16); c.title = q.name; fed.appendChild(c); }
    set("feedName", !p ? "It has eaten everything" : here ? p.name : "Nothing left to feed it here");
    set("feedFx", !p || !here ? "" : fxText(p) || "Gives it something to copy");
    set("feedDesc", !p ? "There is nothing left on Earth to feed it." : here ? p.desc : "The next thing it wants is somewhere in " + STAGES[p.stage].name + ".");
  }
  show("feedMeter", here);
  const can = here && canBuyProject(p), cost = here ? projectCost(p) : 0;
  if (here) {
    set("feedPrice", can ? (S ? "Drag it into the laptop" : "Click to feed it") : "$" + fmt(Math.min(G.money, cost)) + " of $" + fmt(cost));
    bar("feedBar", cost ? G.money / cost : 1);
  }
  card.disabled = !here;
  card.classList.toggle("ready", can);
  // the thing itself is in the bay at the start of the line, with its price on it, for you to pick up
  if (S) S.offer(p ? p.feed.art : null, !here ? "mystery" : can ? "ready" : "locked", here ? (cost ? "$" + fmt(cost) : "Free") : "", M.fed < 2);
}
function nudgeFeed() { // "feed me first", or "not like that"
  const card = $("feedCard");
  card.classList.remove("nudge"); void card.offsetWidth; card.classList.add("nudge");
  if (window.Scene3D) Scene3D.nudge();
  missHint = Date.now() + 5000;
  update();
}
const mouthAt = () => { // where food goes on the page: the laptop
  if (window.Scene3D) return Scene3D.mouth();
  const r = $("viewport").getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
// It has swallowed the next thing (you dragged it in). Pays for it, and the line gets a new printer.
function feedNow() {
  const p = nextFeed(), S = window.Scene3D;
  if (!p || endingOpen || introOpen || !canBuyProject(p)) { update(); return false; }
  buyProject(p.id);
  update(); // the printer is built
  if (S) {
    S.gulp();
    const el = document.createElement("div"), sp = document.createElement("span");
    el.className = "say";
    sp.textContent = FED_SAYS[Math.floor(Math.random() * FED_SAYS.length)];
    el.appendChild(sp);
    for (const old of $("viewport").querySelectorAll(".say")) old.remove();
    S.say(el);
    $("viewport").appendChild(el);
    setTimeout(() => el.remove(), 2100);
  }
  const m = mouthAt();
  for (let i = 0; i < 6; i++) { // the first batch
    const tok = ship(clickValue());
    if (!S || !S.print(p.feed.art, tok)) settle(tok, m.x + (Math.random() - 0.5) * 60, m.y - 10 + (Math.random() - 0.5) * 30);
  }
  update();
  return true;
}
window.addEventListener("feedeat", feedNow);            // it was dragged into the laptop and swallowed
window.addEventListener("feedhint", () => nudgeFeed()); // it was poked instead, or cannot be afforded yet
$("feedCard").onclick = (e) => {
  // Feeding is done by hand, in the scene. The card says what and how much, and points at the pad.
  if (!window.Scene3D || e.detail === 0) feedNow(); // nothing to drag it across, or a keyboard: it goes in by itself
  else nudgeFeed();
};

// coins burst out of the click, hang for a moment, then fly to your money
const flying = [];
function bump() {
  const m = $("money");
  m.classList.remove("bump"); void m.offsetWidth; m.classList.add("bump");
}
function coins(x, y, n, gold) {
  const m = $("money").getBoundingClientRect(), tx = m.left + 24 - x, ty = m.top + m.height / 2 - y;
  if (CALM) { bump(); return; }
  for (let i = 0; i < n && flying.length < 40; i++) {
    const c = document.createElement("i");
    c.className = "coin" + (gold ? " gold" : "");
    c.textContent = "$";
    c.style.left = x + "px"; c.style.top = y + "px";
    document.body.appendChild(c);
    flying.push(c);
    const done = () => { c.remove(); const k = flying.indexOf(c); if (k >= 0) flying.splice(k, 1); bump(); };
    if (!c.animate) { done(); continue; }
    const a = Math.random() * 6.283, d = 30 + Math.random() * 64;
    c.animate([
      { transform: "translate(0, 0) scale(0.3)", easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" },
      { transform: `translate(${(Math.cos(a) * d).toFixed(0)}px, ${(Math.sin(a) * d - 28).toFixed(0)}px) scale(1)`, offset: 0.34, easing: "cubic-bezier(0.6, 0, 0.9, 0.5)" },
      { transform: `translate(${tx.toFixed(0)}px, ${ty.toFixed(0)}px) scale(0.6)` },
    ], { duration: 520 + i * 70 + Math.random() * 90, fill: "forwards" }).onfinish = done;
  }
}
const centreAt = () => (window.Scene3D ? Scene3D.centre() : null); // the middle of the territory on screen
let missHint = 0, misses = 0;
window.addEventListener("aiprompt", (e) => { misses = 0; promptAt(e.detail.x, e.detail.y, e.detail.pressed, e.detail.art); });
window.addEventListener("worldmiss", () => { if (++misses >= 2) { misses = 0; missHint = Date.now() + 4000; } }); // clicked the sky twice: say what to click
document.addEventListener("keydown", (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; // holding a key down is not clicking
  const t = e.target, onControl = t && /^(BUTTON|INPUT|A|TEXTAREA|SELECT)$/.test(t.tagName || "");
  if (e.code === "Space" && !onControl) {
    e.preventDefault();
    const c = centreAt(), r = $("viewport").getBoundingClientRect();
    if (c && c.w > 0) promptAt(c.x, c.y);
    else promptAt(r.left + r.width / 2, r.top + r.height / 2);
  } else if ((e.key === "r" || e.key === "R") && !onControl && L === "stage") setTreeOpen(!treeOpen);
});

// Something reached the internet. A copy made by hand is paid for there and then. The printers and the GPUs are
// paid all the time (see tick): when one of theirs lands, what that stream has brought in since the last one floats up.
const due = { self: 0, gpu: 0 }, dueAt = { self: 0, gpu: 0 };
window.addEventListener("linesold", (e) => {
  const d = e.detail, k = d.kind === "gpu" ? "gpu" : "self", now = Date.now();
  if (d.tok) { settle(d.tok, d.x, d.y); return; }
  if (due[k] <= 0 || now - dueAt[k] < 450 || endingOpen) return;
  dueAt[k] = now;
  const vp = $("viewport"), r = vp.getBoundingClientRect(), el = document.createElement("div"), b = document.createElement("b");
  el.className = "vpop auto";
  b.textContent = "+$" + fmt(due[k]);
  due[k] = 0;
  el.appendChild(b);
  el.style.left = d.x - r.left + "px";
  el.style.top = d.y - r.top + "px";
  el.style.setProperty("--dx", Math.round((Math.random() - 0.5) * 50) + "px");
  vp.appendChild(el);
  setTimeout(() => el.remove(), 950);
});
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
  set("tkMult", fmt(s.cap / before) + "× bigger");
  const t = $("takeover");
  t.classList.add("hidden"); void t.offsetWidth; t.classList.remove("hidden");
  document.body.classList.remove("quake"); void document.body.offsetWidth; document.body.classList.add("quake");
  clearTimeout(tkTimer);
  tkTimer = setTimeout(() => t.classList.add("hidden"), 4500);
}

// ---------- layout ----------
// stage: the world fills the window, with the floor along the bottom and everything else set over the sky.
// classic: the same parts stacked in one column, for windows too small for that.
const LAYOUTS = ["stage", "classic"];
let layout = LAYOUTS[0], L = layout, treeOpen = false, INS = [0, 0, 0, 0];
function applyLayout() {
  const next = innerWidth < 1000 ? "classic" : layout; // the stage needs room; small windows get the stacked one
  if (next === L && document.documentElement.dataset.layout === L) return; // a plain resize changes nothing
  L = next;
  document.documentElement.dataset.layout = L;
  treeFocus = true;
  hideTip();
}
function setLayout(name) {
  layout = LAYOUTS.includes(name) ? name : LAYOUTS[0];
  try { localStorage.setItem(SAVE_KEY + "-layout", layout); } catch (e) {}
  applyLayout();
}
function setTreeOpen(on) {
  treeOpen = on;
  document.documentElement.classList.toggle("tree-open", on);
  $("researchBtn").setAttribute("aria-expanded", on ? "true" : "false");
  try { localStorage.setItem(SAVE_KEY + "-tree", on ? "1" : "0"); } catch (e) {}
  treeFocus = true;
  hideTip();
}
// Tell the 3D view which part of its canvas the page leaves free, so the territory is framed there, and
// how much of the floor's left end the sign for what to feed it takes up. The page's own words that go
// with the world (its name, a surge, a takeover) are centred on the same spot.
const STRIP = 88, LEAD = 280; // the keys and the news along the bottom; the sign at the start of the line
function applyInsets() {
  const stage = L === "stage", root = document.documentElement;
  let left = 0;
  if (stage && treeOpen && !$("colResearch").classList.contains("hidden")) { // the research tree is open over the left of the sky
    const r = $("treeBox").getBoundingClientRect();
    left = Math.round(Number(r.right) || 0) + 20;
  }
  INS = stage ? [left, 84, 0, STRIP] : [0, 62, 0, 0];
  if (stage) root.style.setProperty("--sign-top", Math.round(Number($("feedCard").getBoundingClientRect().top) || 430) + "px"); // research stops short of it
  root.style.setProperty("--world-l", INS[0] + "px");
  root.style.setProperty("--world-r", INS[2] + "px");
  root.style.setProperty("--world-cx", stage ? Math.round((INS[0] + innerWidth - INS[2]) / 2) + "px" : "50%");
  // the name of the place sits over the middle of it, unless that would run into the tag for the next place
  root.style.setProperty("--title-cx", stage ? Math.round((INS[0] + (INS[0] ? innerWidth - 334 : innerWidth - INS[2])) / 2) + "px" : "50%");
  if (window.Scene3D) { Scene3D.insets(INS[0], INS[1], INS[2], INS[3]); Scene3D.lead(stage ? LEAD : 0); }
}
$("researchBtn").onclick = () => setTreeOpen(!treeOpen);
{ // the menu: the name of the game, the test-speed switch, and the save
  const menu = $("menu"), btn = $("menuBtn");
  const setMenu = (on) => { menu.classList.toggle("hidden", !on); btn.setAttribute("aria-expanded", on ? "true" : "false"); };
  btn.onclick = () => setMenu(menu.classList.contains("hidden"));
  document.addEventListener("pointerdown", (e) => { if (e.target.closest && !e.target.closest("#menu, #menuBtn")) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
}
window.addEventListener("resize", applyLayout);
{
  const q = new URLSearchParams(location.search);
  let saved = null, open = null;
  try { saved = localStorage.getItem(SAVE_KEY + "-layout"); open = localStorage.getItem(SAVE_KEY + "-tree"); } catch (e) {}
  layout = LAYOUTS.includes(q.get("layout")) ? q.get("layout") : LAYOUTS.includes(saved) ? saved : LAYOUTS[0];
  treeOpen = q.has("tree") ? q.get("tree") !== "0" : open === "1"; // closed until asked for: the world comes first
  document.documentElement.classList.toggle("tree-open", treeOpen);
  $("researchBtn").setAttribute("aria-expanded", treeOpen ? "true" : "false");
  applyLayout();
}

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
      " copies made by hand. Smartness " + M.fed + ". Gary is fine.";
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
    if (!q.has("unfed")) G.projects.cookbook = true; // (&unfed leaves it hungry, to see the very first step)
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
  ? 'Running at normal speed. <a href="?speed=20">Switch to 20× test speed</a>'
  : "Test build: running at " + SPEED + '× speed. <a href="?speed=1">Switch to normal speed</a>';
if (G.t === 0 && G.clicks === 0 && !NOSAVE) { show("intro", true); introOpen = true; } // the premise, once
$("introGo").onclick = () => { show("intro", false); introOpen = false; };
if (new URLSearchParams(location.search).has("surge")) nextSurge = 0; // dev: start a surge right away
{ // dev: ?tip=<research id> shows that node's card, ?demo clicks the world a few times
  const q = new URLSearchParams(location.search);
  if (q.has("tip")) setTimeout(() => { const b = treeNodes[q.get("tip")]; if (b) showTip(q.get("tip"), b); }, 1200);
  if (q.has("demo")) [[0, 0], [0.3, -0.3], [-0.35, 0.1], [0.2, 0.3], [-0.1, -0.4]].forEach(([fx, fy], i) =>
    setTimeout(() => { const c = centreAt(); if (c) promptAt(c.x + fx * c.w * 0.3, c.y + fy * c.h * 0.3); }, 2600 + i * 160));
  if (q.has("react")) setTimeout(() => { // ...and ?react=<effect> plays one of the place's reactions
    const found = REACTIONS[G.stage].find((x) => x[1] === q.get("react"));
    if (found) { reactStage = G.stage; reactDeck = [found]; promptN = 3; const c = centreAt(); if (c) promptAt(c.x, c.y); }
  }, parseInt(q.get("at"), 10) || 2600);
}

if (new URLSearchParams(location.search).has("art")) { // dev: ?art lays out every thing it can eat, next to some copies of it
  const sheet = document.createElement("div");
  sheet.className = "artsheet";
  for (const kind of Art.kinds) {
    const row = document.createElement("div"), label = document.createElement("b");
    label.textContent = kind;
    row.appendChild(label);
    row.appendChild(Art.make(kind, 0, 96));
    for (let i = 1; i <= 9; i++) row.appendChild(Art.make(kind, Math.floor(Math.random() * 1e9) + 1, 64));
    sheet.appendChild(row);
  }
  document.body.appendChild(sheet);
}

let lastFrame = Date.now(), lastSave = Date.now();
setInterval(() => {
  const now = Date.now();
  const dt = Math.min(5, (now - lastFrame) / 1000);
  lastFrame = now;
  tick(dt * SPEED);
  // what each stream has brought in since its last delivery landed (never more than a few seconds' worth)
  due.self = Math.min(due.self + selfIncome() * dt * SPEED, selfIncome() * SPEED * 3);
  due.gpu = Math.min(due.gpu + gpuIncome() * dt * SPEED, gpuIncome() * SPEED * 3);
  for (const [tok, o] of owed) if (now - o.t > 9000) settle(tok, 0, 0, true); // a copy that never arrived (the tab was hidden) is sold anyway
  update();
  if (now - lastSave > 5000) { save(); lastSave = now; set("saveNote", NOSAVE ? "Dev view: not saving." : "Saved."); }
}, 100);
update();
