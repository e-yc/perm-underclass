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
  set("feedTitle", "COPIES ×" + SURGE_MULT + "!");
  show("surge", true);
  $("feed").classList.add("surging");
  $("viewport").classList.add("surging");
}
function endSurge() {
  surge = null;
  BOOST = 1;
  nextSurge = Date.now() + surgeGap();
  set("feedTitle", "MAKE A COPY");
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
function lotButton(id, noun, have, base, limit) {
  const b = $(id);
  const n = Math.min(lot(), limit - have);
  if (n <= 0) { set(id, "Full"); b.disabled = true; return; }
  const c = bulkCost(base, have, n);
  set(id, "+" + fmt(n) + (noun ? " " + noun : "") + " · $" + fmt(Math.ceil(c)));
  b.disabled = c > G.money;
}
function maxButton(id, have, base, limit, short) {
  const n = maxAfford(base, have, G.money, limit - have);
  set(id, n > 0 && !short ? "Max +" + fmt(n) : "Max");
  $(id).disabled = n <= 0;
}

// ---------- research ----------
function fxText(p) {
  const f = p.fx, out = [];
  if (f.compute) out.push("GPUs earn ×" + f.compute);
  if (f.rev) out.push("All income ×" + f.rev);
  if (f.self) out.push("+1 mini-AI, " + f.self + (f.self > 1 ? " copies" : " copy") + "/sec");
  if (f.prompt) out.push("Copies sell for ×" + f.prompt);
  if (f.waterUse) out.push("Water use −" + Math.round((1 - f.waterUse) * 100) + "%");
  if (f.gpuCost) out.push("GPUs " + Math.round((1 - f.gpuCost) * 100) + "% cheaper");
  if (f.auto) out.push({ water: "Refills water for you", gpu: "Buys GPUs for you", power: "Builds power for you" }[f.auto]);
  if (p.final) out.push(G.gpus < cap() ? "Fill the planet first" : "The point of all this");
  return out.join(" · ");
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
// Tiers are territories, lanes are kinds of research. Horizontal in a drawer, vertical in a rail.
const TG = {
  h: { ts: 150, ls: 43, nw: 136, nh: 36, px: 12, py: 24 },
  v: { ts: 86, ls: 88, nw: 82, nh: 62, px: 4, py: 22 },
};
const NS = "http://www.w3.org/2000/svg";
const treeDir = () => (L === "split" ? "v" : "h");
const laneIndex = (id) => LANES.findIndex((l) => l.id === id);
function nodeXY(n, dir) {
  const g = TG[dir], t = n.tier + 1, l = laneIndex(n.lane);
  return dir === "h" ? [g.px + t * g.ts, g.py + l * g.ls] : [g.px + l * g.ls, g.py + t * g.ts];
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
  let x, y; // beside the node, and always fully on screen
  if (treeDir() === "v") { x = r.left - tw - 12; if (x < 8) x = r.right + 12; y = r.top + r.height / 2 - th / 2; }
  else { x = r.left + r.width / 2 - tw / 2; y = r.top - th - 10; if (y < 8) y = r.bottom + 10; }
  tip.style.left = Math.max(8, Math.min(innerWidth - tw - 8, x)) + "px";
  tip.style.top = Math.max(8, Math.min(innerHeight - th - 8, y)) + "px";
}
function hideTip() { tipId = tipEl = null; $("tip").classList.add("hidden"); }

let treeKey = null, treeNodes = {}, treeEdges = [], treeFocus = true;
function renderTree() {
  if (L === "classic") return;
  const dir = treeDir(), g = TG[dir], maxTier = Math.min(G.stage + 1, LAST + 1), last = maxTier + 1;
  const key = dir + ":" + maxTier, tree = $("tree");
  const div = (cls, text) => { const e = document.createElement("div"); e.className = cls; if (text) e.textContent = text; return e; };
  const at = (e, x, y, w, h) => { e.style.left = x + "px"; e.style.top = y + "px"; if (w) e.style.width = w + "px"; if (h) e.style.height = h + "px"; return e; };

  if (key !== treeKey) {
    treeKey = key; treeNodes = {}; treeEdges = []; hideTip();
    tree.innerHTML = "";
    tree.className = "tree " + dir;
    const rows = LANES.length - 1;
    const W = dir === "h" ? g.px * 2 + last * g.ts + g.nw : g.px * 2 + rows * g.ls + g.nw;
    const H = dir === "h" ? g.py + rows * g.ls + g.nh + 8 : g.py + last * g.ts + g.nh + 8;
    tree.style.width = W + "px"; tree.style.height = H + "px";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", W); svg.setAttribute("height", H);
    tree.appendChild(svg);
    const nodes = [ROOT].concat(PROJECTS.filter((p) => !p.feed && p.tier <= maxTier));

    for (const n of nodes) { // wiring first, so nodes sit on top of it
      if (n === ROOT) continue;
      const needs = n.req.map(projectById).filter((r) => !r.feed);
      for (const s of needs.length ? needs : [ROOT]) {
        const [x1, y1] = nodeXY(s, dir), [x2, y2] = nodeXY(n, dir);
        let d;
        if (dir === "h") {
          const a = y1 + g.nh / 2, b = y2 + g.nh / 2, m = x2 - (g.ts - g.nw) / 2;
          d = a === b ? `M${x1 + g.nw} ${a}H${x2}` : `M${x1 + g.nw} ${a}H${m}V${b}H${x2}`;
        } else {
          const a = x1 + g.nw / 2, b = x2 + g.nw / 2, m = y2 - (g.ts - g.nh) / 2;
          d = a === b ? `M${a} ${y1 + g.nh}V${y2}` : `M${a} ${y1 + g.nh}V${m}H${b}V${y2}`;
        }
        const path = document.createElementNS(NS, "path");
        path.setAttribute("d", d);
        svg.appendChild(path);
        treeEdges.push({ path, to: n });
      }
    }
    for (let t = 0; t <= Math.min(maxTier, LAST); t++) { // territory names along the tiers
      const h = div("th" + (t === G.stage ? " here" : ""), STAGES[t].name);
      if (dir === "h") h.style.maxWidth = g.ts - 12 + "px";
      tree.appendChild(dir === "h" ? at(h, g.px + (t + 1) * g.ts, 6) : at(h, g.px, g.py + (t + 1) * g.ts - 17));
    }
    LANES.forEach((ln) => { // lane names beside the root
      if (ln.id === ROOT.lane) return;
      const [x, y] = nodeXY({ tier: -1, lane: ln.id }, dir);
      tree.appendChild(at(div("ll", ln.name), x, y, g.nw, g.nh));
    });
    for (const n of nodes) {
      const b = document.createElement("button");
      b.type = "button";
      const [x, y] = nodeXY(n, dir);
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
  set("researchCount", ready ? "· " + ready + " ready" : "");
  set("researchBadge", ready ? ready + " ready" : "");
  set("researchArrow", treeOpen ? "▾" : "▴");
  $("researchBtn").classList.toggle("has", ready > 0);

  const sc = $("treeScroll"); // keep the frontier in view when it moves
  if (treeFocus && sc.clientWidth) {
    treeFocus = false;
    if (dir === "h") sc.scrollLeft = Math.max(0, g.px + last * g.ts + g.nw + 12 - sc.clientWidth);
    else sc.scrollTop = Math.max(0, g.py + last * g.ts + g.nh + 12 - sc.clientHeight);
  }
  if (tipId) fillTip();
}
$("treeScroll").addEventListener("wheel", (e) => { // a mouse wheel scrolls the horizontal tree sideways
  if (treeDir() !== "h" || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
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
  set("moneyRate", mr ? "+$" + fmt(mr) + " per second" : M.fed ? "Click " + CLICK_NAMES[G.stage] + " to make a copy." : "It has nothing to copy yet.");
  const eff = efficiency();
  set("effNote", g > 0 && eff < 0.999
    ? (G.water <= 0 ? "OVERHEATING: " : "NOT ENOUGH POWER: ") + "running at " + Math.round(eff * 100) + "%" : "");
  set("feedSub", "+$" + fmt(clickValue()) + " a copy");
  set("promptRate", M.fed ? "+$" + fmt(clickValue()) + " a copy" : "Feed it something first.");
  show("selfLine", M.self > 0);
  // everything it eats after the first thing makes it smart enough to run one more mini-AI: a little copy of itself making copies
  const minis = M.self > 0 ? PROJECTS.reduce((n, p) => n + (p.fx.self && G.projects[p.id] ? 1 : 0), 0) : 0;
  if (M.self > 0) set("selfText", minis + (minis === 1 ? " mini-AI" : " mini-AIs") + " copying for you · +$" + fmt(selfIncome() * SPEED) + "/s");
  if (window.Scene3D) { Scene3D.helpers(minis); Scene3D.fed(M.fed > 0); }
  renderFeed();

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
  lotButton("powerA", "", G.power, POWER_BASE, c); // power and water are side systems: short labels, one line each
  maxButton("powerMax", G.power, POWER_BASE, c, true);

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
    set("exDesc", nx.schemeDesc + " Room for " + fmt(nx.cap) + " GPUs.");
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
  renderTree();
  applyInsets();
  document.documentElement.classList.toggle("hinting", !M.fed || G.clicks < 6 || Date.now() < missHint);
  set("worldHint", M.fed ? "click " + CLICK_NAMES[G.stage] + " to make copies · drag to look around" // the thing you click is the place itself
    : G.stage === 0 && window.Scene3D ? "click the cookbook to feed it to your laptop" : "feed it something first: use the FEED IT card");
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
  pop(click());
  if (window.Scene3D) { Scene3D.thump(); Scene3D.pulse(0.3); }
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
// A copy pops out at page position (x, y): a fresh, wrong drawing of the thing, different every time.
// It hangs in the air for a moment, then flies off to be sold. Small ones (made by a mini-AI) just float away.
const copies = [];
function copyPop(x, y, art, small) {
  if (CALM || copies.length >= 22) return;
  const c = Art.make(art, 1 + Math.floor(Math.random() * 1e9), small ? 32 : 54);
  c.className = "copy";
  c.style.left = x + "px"; c.style.top = y + "px";
  document.body.appendChild(c);
  copies.push(c);
  let over = false;
  const done = () => { if (over) return; over = true; c.remove(); const k = copies.indexOf(c); if (k >= 0) copies.splice(k, 1); if (!small) bump(); };
  setTimeout(done, 1400); // whatever happens to the animation
  if (!c.animate) { done(); return; }
  const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, d = small ? 22 + Math.random() * 18 : 50 + Math.random() * 55;
  const bx = (Math.cos(a) * d).toFixed(0), by = (Math.sin(a) * d - 14).toFixed(0), rot = ((Math.random() - 0.5) * 60).toFixed(0);
  const m = $("money").getBoundingClientRect(), tx = (m.left + 34 - x).toFixed(0), ty = (m.top + m.height / 2 - y).toFixed(0);
  const out = `translate(calc(-50% + ${bx}px), calc(-50% + ${by}px)) scale(1) rotate(${rot}deg)`;
  c.animate(small ? [
    { transform: "translate(-50%, -50%) scale(0.2)", opacity: 1, easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" },
    { transform: out, opacity: 1, offset: 0.45 },
    { transform: `translate(calc(-50% + ${bx}px), calc(-50% + ${by - 18}px)) scale(0.9) rotate(${rot}deg)`, opacity: 0 },
  ] : [
    { transform: "translate(-50%, -50%) scale(0.2)", easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" },
    { transform: out.replace("scale(1)", "scale(1.15)"), offset: 0.22 },
    { transform: out, offset: 0.3 },
    { transform: out, offset: 0.62, easing: "cubic-bezier(0.6, 0, 0.9, 0.5)" }, // held up for a moment, so you can see how wrong it is
    { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0.3) rotate(${rot}deg)` },
  ], { duration: small ? 850 : 1000, fill: "forwards" }).onfinish = done;
}
let heat = 0, heatAt = 0; // 0..1: how fast you have been clicking. Everything gets a little bigger with it.
let wordsAt = 0;          // when words last appeared, so fast clicking does not bury the place in captions
// A click on the territory at page position (cx, cy): it makes one copy of something it has eaten, and sells it.
// pressed: the scene already squashed under the cursor.
function promptAt(cx, cy, pressed) {
  if (endingOpen || introOpen) return;
  const now = Date.now();
  if (!M.fed) { // it has eaten nothing: there is nothing to copy
    numberAt(cx, cy, "", "nothing to copy yet", "none");
    if (window.Scene3D) Scene3D.thump(cx, cy, 0, !!pressed);
    nudgeFeed();
    return;
  }
  heat = Math.min(1, heat * Math.exp(-(now - heatAt) / 800) + 0.13);
  heatAt = now;
  const v = click(), thing = someFed();
  // every fourth click comes with words: the place reacting, or what this particular copy is called
  let said = "";
  if (promptN % 4 === 3 && now - wordsAt > 900) {
    wordsAt = now;
    said = promptN % 8 === 3 ? react() : "“" + thing.feed.titles[Math.floor(Math.random() * thing.feed.titles.length)] + "”";
  }
  promptN++;
  numberAt(cx, cy, "+$" + fmt(v), said, surge ? "gold" : "");
  copyPop(cx, cy, thing.feed.art);
  coins(cx, cy, 1 + Math.round(2 * heat) + (surge ? 3 : 0));
  if (window.Scene3D) { Scene3D.thump(cx, cy, heat, !!pressed); Scene3D.pulse(0.3 + 0.4 * heat); }
  update();
}

// ---------- feeding it ----------
// The other half of the loop. The FEED IT card always shows the next thing it wants. Feeding is permanent:
// the thing flies into the laptop, it swallows, and the first few copies come straight back out.
let feedKey = null, feeding = false;
function renderFeed() {
  const p = nextFeed(), here = !!p && p.stage <= G.stage, card = $("feedCard");
  set("smartLine", "Smartness " + M.fed);
  set("smartIs", M.fed ? "≈ " + smartLabel() : ""); // roughly how smart that makes it
  const key = (p ? p.id : "none") + ":" + M.fed + ":" + here;
  if (key !== feedKey) { // something else is on offer now, or it has just eaten
    feedKey = key;
    const art = $("feedArt"), fed = $("feedFed");
    art.innerHTML = ""; fed.innerHTML = "";
    if (p) art.appendChild(Art.make(p.feed.art, 0, 56));
    art.classList.toggle("mystery", !!p && !here); // the next thing is somewhere you do not own yet: just its shadow
    for (const q of fedList()) { const c = Art.make(q.feed.art, 0, 16); c.title = q.name; fed.appendChild(c); }
    set("feedName", !p ? "It has eaten everything." : here ? p.name : "???");
    set("feedFx", !p ? "" : here ? fxText(p) || "Gives it something to copy" : "Somewhere in " + STAGES[p.stage].name);
    set("feedDesc", !p ? "There is nothing left on Earth to feed it." : here ? p.desc : "Nothing left to feed it here. Expand.");
  }
  show("feedMeter", here);
  const can = here && canBuyProject(p) && !feeding;
  if (here) {
    const cost = projectCost(p);
    set("feedPrice", !cost ? "FEED IT · free" : can ? "FEED IT · $" + fmt(cost) : "$" + fmt(Math.min(G.money, cost)) + " / $" + fmt(cost));
    bar("feedBar", cost ? G.money / cost : 1);
  }
  card.disabled = !can;
  card.classList.toggle("ready", can);
}
function nudgeFeed() { // "feed me first"
  const card = $("feedCard");
  card.classList.remove("nudge"); void card.offsetWidth; card.classList.add("nudge");
  missHint = Date.now() + 5000;
  update();
}
const mouthAt = () => { // where food goes on the page: the laptop, or the pin that marks it
  if (window.Scene3D) return Scene3D.mouth();
  const r = $("viewport").getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
// one copy of p made and sold at page position (x, y), without a click
function sold(x, y, p) {
  const v = clickValue();
  earn(v);
  numberAt(x, y, "+$" + fmt(v), "");
  copyPop(x, y, p.feed.art);
}
// the thing leaves its card and tumbles into the machine
function fly(p, done) {
  const from = $("feedArt").getBoundingClientRect(), to = mouthAt(), c = Art.make(p.feed.art, 0, 64);
  const x0 = from.left + from.width / 2, y0 = from.top + from.height / 2, dx = to.x - x0, dy = to.y - y0;
  c.className = "copy food";
  c.style.left = x0 + "px"; c.style.top = y0 + "px";
  document.body.appendChild(c);
  let over = false;
  const end = () => { if (over) return; over = true; c.remove(); done(); };
  setTimeout(end, 1100); // whatever happens to the animation
  if (CALM || !c.animate) { end(); return; }
  c.animate([
    { transform: "translate(-50%, -50%) scale(1) rotate(0deg)", easing: "cubic-bezier(0.3, 0, 0.5, 1)" },
    { transform: `translate(calc(-50% + ${(dx * 0.45).toFixed(0)}px), calc(-50% + ${(dy * 0.45 - 150).toFixed(0)}px)) scale(1.5) rotate(200deg)`, offset: 0.5, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
    { transform: `translate(calc(-50% + ${dx.toFixed(0)}px), calc(-50% + ${dy.toFixed(0)}px)) scale(0.25) rotate(540deg)` },
  ], { duration: 800, fill: "forwards" }).onfinish = end;
}
function feedNow() {
  const p = nextFeed();
  if (!p || feeding || endingOpen || introOpen || !canBuyProject(p)) return;
  buyProject(p.id);
  feeding = true;
  const swallowed = () => {
    feeding = false;
    const m = mouthAt();
    if (window.Scene3D) {
      Scene3D.gulp();
      const el = document.createElement("div"), sp = document.createElement("span");
      el.className = "say";
      sp.textContent = FED_SAYS[Math.floor(Math.random() * FED_SAYS.length)];
      el.appendChild(sp);
      for (const old of $("viewport").querySelectorAll(".say")) old.remove();
      Scene3D.say(el);
      $("viewport").appendChild(el);
      setTimeout(() => el.remove(), 2100);
    }
    for (let i = 0; i < 6; i++) setTimeout(() => sold(m.x + (Math.random() - 0.5) * 50, m.y - 10 + (Math.random() - 0.5) * 30, p), 200 + i * 120); // the first batch
    update();
  };
  // the cookbook is really there on the desk: it hops in by itself. Everything else flies in from the card.
  if (!(p.id === "cookbook" && window.Scene3D && Scene3D.eatBook(swallowed))) fly(p, swallowed);
  update();
}
$("feedCard").onclick = feedNow;
window.addEventListener("feedbook", feedNow); // you clicked the cookbook on the desk

// coins burst out of the click, hang for a moment, then fly to your money
const flying = [];
function bump() {
  const m = $("money");
  m.classList.remove("bump"); void m.offsetWidth; m.classList.add("bump");
}
function coins(x, y, n) {
  const m = $("money").getBoundingClientRect(), tx = m.left + 24 - x, ty = m.top + m.height / 2 - y;
  if (CALM) { bump(); return; }
  for (let i = 0; i < n && flying.length < 40; i++) {
    const c = document.createElement("i");
    c.className = "coin" + (surge ? " gold" : "");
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
window.addEventListener("aiprompt", (e) => { misses = 0; promptAt(e.detail.x, e.detail.y, e.detail.pressed); });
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

// The mini-AIs make copies for you. Each time one pecks the territory, a small copy pops out and the money
// it has made since the last peck floats up from the spot.
let selfDue = 0;
window.addEventListener("aiself", (e) => {
  if (M.self <= 0 || endingOpen || !e.detail.seen || selfDue <= 0) return;
  const thing = someFed();
  if (thing) copyPop(e.detail.x, e.detail.y, thing.feed.art, true);
  const vp = $("viewport"), r = vp.getBoundingClientRect(), el = document.createElement("div"), b = document.createElement("b");
  el.className = "vpop auto";
  b.textContent = "+$" + fmt(selfDue);
  selfDue = 0;
  el.appendChild(b);
  el.style.left = e.detail.x - r.left + "px";
  el.style.top = e.detail.y - r.top + "px";
  vp.appendChild(el);
  setTimeout(() => el.remove(), 950);
});
setInterval(() => { // without the 3D view there is nobody to watch: the number just ticks up on the button
  if (window.Scene3D || M.self <= 0 || endingOpen) return;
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

// ---------- layout directions ----------
// stage: the world fills the window and everything floats over it.
// split: the world on the left, one control rail on the right.
// classic: the original three columns.
const LAYOUTS = ["stage", "split", "classic"];
let layout = LAYOUTS[0], L = layout, treeOpen = true, INS = [0, 0, 0, 0];
function applyLayout() {
  const next = innerWidth < 1000 ? "classic" : layout; // the new layouts need room; small windows get the stacked one
  $("layout").textContent = "layout: " + layout;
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
  try { localStorage.setItem(SAVE_KEY + "-tree", on ? "1" : "0"); } catch (e) {}
  treeFocus = true;
  hideTip();
}
// Tell the 3D view which part of its canvas the UI leaves free, so the territory is framed there.
function applyInsets() {
  const research = !$("colResearch").classList.contains("hidden");
  INS = L === "stage" ? [304, 40, 0, 36 + (research ? (treeOpen ? 252 : 40) : 0)] : L === "split" ? [0, 40, 0, 8] : [0, 0, 0, 0];
  if (window.Scene3D) Scene3D.insets(INS[0], INS[1], INS[2], INS[3]);
}
$("layout").onclick = () => setLayout(LAYOUTS[(LAYOUTS.indexOf(layout) + 1) % LAYOUTS.length]);
$("researchBtn").onclick = () => setTreeOpen(!treeOpen);
window.addEventListener("resize", applyLayout);
{
  const q = new URLSearchParams(location.search);
  let saved = null, open = null;
  try { saved = localStorage.getItem(SAVE_KEY + "-layout"); open = localStorage.getItem(SAVE_KEY + "-tree"); } catch (e) {}
  layout = LAYOUTS.includes(q.get("layout")) ? q.get("layout") : LAYOUTS.includes(saved) ? saved : LAYOUTS[0];
  treeOpen = q.has("tree") ? q.get("tree") !== "0" : open === "1"; // closed until asked for: the world comes first
  document.documentElement.classList.toggle("tree-open", treeOpen);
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
  ? 'Normal speed · <a href="?speed=20">switch to 20× test speed</a>'
  : "PROTOTYPE: running at " + SPEED + '× speed · <a href="?speed=1">switch to normal speed</a>';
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
  selfDue = M.self > 0 ? selfDue + selfIncome() * dt * SPEED : 0;
  update();
  if (now - lastSave > 5000) { save(); lastSave = now; set("saveNote", NOSAVE ? "dev view: not saving" : "saved"); }
}, 100);
update();
