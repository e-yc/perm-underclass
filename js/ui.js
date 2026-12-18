// ---------- the page ----------
// Everything that is not the 3D view: the money and what it comes in at, the sign for what to feed it next, the keys
// that buy machines, the tag for the next territory, the upgrades, the news, and the hand that points a new player
// at one thing at a time. How it looks is all in style.css. The scene (scene.js, line.js) draws the world and the
// floor under it, and asks this file what the words on them should say.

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

// ---------- sound ----------
// A few short notes, made on the spot: a blip for a click (higher the faster you go), two notes for something bought,
// a gulp when it is fed, a chime when something can be afforded. The menu switches it off.
const Sfx = (() => {
  const AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  let ac = null, on = true;
  try { on = localStorage.getItem(SAVE_KEY + "-sound") !== "0"; } catch (e) {}
  function note(type, f0, f1, dur, vol, at = 0) { // one note, sliding from f0 to f1 Hz, `at` seconds from now
    if (!on || !AC) return;
    try {
      if (!ac) ac = new AC();
      if (ac.state === "suspended") ac.resume();
      const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) {}
  }
  let rang = 0;
  return {
    get on() { return on; },
    set(v) { on = !!v; try { localStorage.setItem(SAVE_KEY + "-sound", on ? "1" : "0"); } catch (e) {} },
    click(hot) { const f = 430 + 250 * hot + Math.random() * 24; note("triangle", f * 1.6, f, 0.075, 0.075); },
    buy() { note("square", 523, 523, 0.07, 0.03); note("square", 784, 784, 0.12, 0.03, 0.07); },
    feed(match) {
      note("sine", 360, 110, 0.24, 0.1);
      if (match) {
        note("triangle", 523, 523, 0.14, 0.055, 0.35);
        note("triangle", 784, 784, 0.17, 0.055, 0.45);
        note("triangle", 1046, 1046, 0.26, 0.05, 0.55);
      }
    },
    no() { note("sawtooth", 160, 115, 0.13, 0.028); },
    ready() { const now = Date.now(); if (now - rang < 1500) return; rang = now; note("sine", 880, 880, 0.1, 0.035); note("sine", 1318, 1318, 0.16, 0.035, 0.09); },
    big() { note("sine", 120, 52, 0.7, 0.14); [392, 523, 659, 784].forEach((f, k) => note("triangle", f, f, 0.2, 0.05, 0.12 + k * 0.09)); },
  };
})();

// ---------- what is on the page yet ----------
// A new player is shown one thing at a time. It opens with the laptop and nothing else; each part of the page comes
// on when there is a use for it, and from then on it stays (G.seen remembers). Anyone who was already playing before
// the game opened this way has seen it all (G.seen.all).
const seen = (k) => !!(G.seen.all || G.seen[k]);
const mark = (k) => { if (!G.seen[k]) G.seen[k] = true; };
function shows() {
  const got = (k, on) => { if (on) mark(k); return seen(k); };
  return {
    ups: got("ups", G.earned >= 4 || G.slots > 0),                                    // the upgrades, down the side: the first is a second hand
    floor: got("floor", G.slots > 0 || !!G.projects.hands || G.earned >= 22),         // the machine's floor, with the first PC on it, still in its box
    bay: G.slots > 0,                                                                 // the pedestal, with the next thing to feed it
    gpu: got("gpu", G.gpus > 0 || G.stage > 0 || (G.slots > 0 && (M.fed >= 2 || G.money >= 40))), // the key that buys GPUs
    map: got("map", G.gpus >= 2 || G.stage > 0),                                      // the next place, and how much of the planet is done
    news: got("news", G.slots > 0 || G.gpus > 0 || G.stage > 0),
    power: got("rowPower", G.stage > 0 || G.power < G.gpus),                          // (the laptop's charger is enough: power starts to matter in the bedroom)
    water: got("rowWater", G.stage > 0 || (G.gpus > 0 && G.water < tankCap() * 0.5)),
  };
}
// the hands that click: the pointer, and one more for every upgrade to clicking (what each looks like)
const handLooks = () => PROJECTS.filter((p) => p.look && G.projects[p.id]).map((p) => p.look);
{ // the hand, as a picture the page's styles can use (the one that points things out, and the mark on an upgrade to clicking)
  const P = POINTERS.hand, c = document.createElement("canvas"), x = c.getContext("2d");
  c.width = 12; c.height = 16;
  P.rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === ".") return; x.fillStyle = P.ink[ch]; x.fillRect(i, j, 1, 1); }));
  document.documentElement.style.setProperty("--hand", "url(" + c.toDataURL() + ")");
}

// ---------- news ticker ----------
let tickStage = -1, tickQuotes;
function updateQuotes() {
  const m = Exchange.init(), companies = Exchange.companies.filter(Exchange.listed);
  tickQuotes = m.next;
  for (const b of $("tickTrack").querySelectorAll(".mkt")) {
    const id = companies[Number(b.dataset.i) % companies.length].id, s = m.stocks[id], change = Exchange.change(s);
    b.textContent = id + " $" + Exchange.current(s).toFixed(2) + (change < 0 ? " ▼ " : " ▲ ") + Math.abs(change).toFixed(1) + "%";
    b.classList.toggle("loss", change < 0);
  }
}
function renderTicker() {
  if (tickStage === G.stage) {
    if (G.market && tickQuotes !== G.market.next) updateQuotes();
    return;
  }
  tickStage = G.stage;
  const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const lines = [STAGES[G.stage].news].concat(shuffle(NEWS[G.stage]), G.stage > 0 ? shuffle(NEWS[G.stage - 1]).slice(0, 2) : []).filter(Boolean);

  const track = $("tickTrack");
  track.innerHTML = "";
  for (let rep = 0; rep < 2; rep++) { // two copies, so the loop is seamless
    lines.forEach((line, i) => {
      if (i === 0) { const b = document.createElement("span"); b.className = "brk"; b.textContent = "Breaking"; track.appendChild(b); }
      const s = document.createElement("span"); s.textContent = line; track.appendChild(s);
      const m = document.createElement("span"); m.className = "mkt"; m.dataset.i = i; track.appendChild(m);
    });
  }
  updateQuotes();
  track.style.animation = "none"; void track.offsetWidth; track.style.animation = "";
  track.style.animationDuration = Math.max(20, (track.scrollWidth || 4000) / 2 / 75) + "s";
}

// ---------- surges: the active bit ----------
// Every so often the world pays attention for a few seconds and every click pays ten times as much (SURGE_MULT).
const SURGE_MS = 9000;
const surgeGap = () => (SPEED > 1 ? 16000 + Math.random() * 14000 : 50000 + Math.random() * 50000);
let surge = null, nextSurge = Date.now() + surgeGap() * 0.6, introOpen = false;
function startSurge() {
  const def = SURGES[Math.floor(Math.random() * SURGES.length)];
  surge = { end: Date.now() + SURGE_MS, def };
  Studio.announce("alert", def.name, def.lore + " Clicks pay ×" + SURGE_MULT + " for nine seconds.");
  BOOST = SURGE_MULT;
  set("surgeName", def.name);
  set("surgeLore", def.lore);
  set("surgeBy", "Clicks pay ×" + SURGE_MULT);
  set("feedTitle", "Clicks ×" + SURGE_MULT);
  Sfx.ready();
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

// ---------- upgrades ----------
// A list down the side of the page, always in view: only what can be bought here and now (the next of each lane),
// cheapest first. Each card says what the thing is called, what it does and what it costs, and its price is green
// when that can be paid. A card that cannot be afforded says so when it is clicked. The joke about it comes up
// beside it while the pointer is on it, and for a moment when it is bought.
function fxText(p) {
  const f = p.fx, out = [];
  if (f.hand) out.push("Every click pays ×" + f.hand);
  if (f.compute) out.push("GPUs work ×" + f.compute + " as hard");
  if (f.rev) out.push("Every copy sells for ×" + f.rev);
  if (f.prompt) out.push("PCs and clicks make ×" + f.prompt + " as much");
  if (f.waterUse) out.push("GPUs drink " + Math.round((1 - f.waterUse) * 100) + "% less water");
  if (f.gpuCost) out.push("GPUs cost " + Math.round((1 - f.gpuCost) * 100) + "% less");
  if (f.auto) out.push({ water: "Refills the water for you", gpu: "Buys GPUs for you", power: "Buys power for you" }[f.auto]);
  if (p.id === "startup") return "Trade stocks · Price ×1.6";
  if (p.id === "ipo") return "List FEED shares · Copy price ×1.6";
  if (p.final) out.push("The point of all this");
  return out.join(". ");
}
// What is on offer: what belongs to a part of the game that has started (an upgrade to GPUs means nothing before there is one).
const upShown = (p) => p.lane === "hand" || (p.lane === "compute" ? G.gpus > 0 || G.stage > 0 : G.slots > 0);
const upgrades = () => visibleProjects().filter((p) => !p.feed && reqsMet(p) && upShown(p)).sort((a, b) => projectCost(a) - projectCost(b));

// Do something that may change what comes in (buy something), and let whichever figure went up say so.
function flash(id) { const el = $(id); el.classList.remove("up"); void el.offsetWidth; el.classList.add("up"); }
function gains(fn) {
  const sec = moneyRate(), per = clickValue() / BOOST, ok = fn();
  update();
  if (moneyRate() > sec * 1.001) flash("statSec");
  if (clickValue() / BOOST > per * 1.001) flash("statClick");
  return ok;
}

// The note looks after itself. A card can vanish from under the pointer without the pointer ever leaving it (it was
// bought, or the list was laid out again), so the note does not wait to be told: every refresh it checks that its
// card is still there and still pointed at, or that its few seconds are not up, and goes if not (tendNote).
let noteFor = null, noteCard = null, noteUntil = 0; // what it is about; the card it stands beside; and when it may go at the earliest
function fillNote() {
  const p = noteFor, cost = projectCost(p);
  const left = G.projects[p.id] || canBuyProject(p) ? "" : p.final && G.gpus < cap() ? "Fill the planet with GPUs first" : "$" + fmt(Math.max(0, cost - G.money)) + " more to go";
  const html = "<b>" + p.name + "</b>" + p.desc + "<i>" + left + "</i>";
  if ($("note").innerHTML !== html) $("note").innerHTML = html;
}
function placeNote(r) { // beside the card (or over it, where the page is one column), and all of it on the screen
  const n = $("note");
  n.classList.remove("hidden");
  const w = n.offsetWidth || 236, h = n.offsetHeight || 80;
  const x = L === "stage" ? r.left - w - 14 : r.left, y = L === "stage" ? r.top : r.top - h - 10;
  n.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + "px";
  n.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + "px";
}
function showNote(p, el, stay = 0) { // stay: for at least this long, even if the pointer goes
  noteFor = p; noteCard = el; noteUntil = stay ? Date.now() + stay : 0;
  $("note").classList.remove("got");
  fillNote();
  placeNote(el.getBoundingClientRect());
}
function hideNote() {
  noteFor = noteCard = null; noteUntil = 0;
  $("note").classList.remove("got");
  $("note").classList.add("hidden");
}
const leaveNote = () => { if (Date.now() >= noteUntil) hideNote(); }; // the pointer has left the card
function boughtNote(p, r) { // it has just been bought, and its card is gone: this stays where the card was for a few seconds
  noteFor = p; noteCard = null; noteUntil = Date.now() + 3800;
  fillNote();
  $("note").classList.add("got");
  placeNote(r);
}
function tendNote() {
  if (!noteFor) return;
  const el = noteCard, held = Date.now() < noteUntil, pointed = !!el && el.isConnected && (el.matches(":hover") || el.matches(":focus-visible"));
  if (held || pointed) fillNote(); else hideNote();
}
// When a card is bought the ones below it move up, and another is under the pointer without the pointer having moved.
// That one says nothing until the pointer does move: what was just bought has the floor for its few seconds.
let stillAt = null; // where the pointer was when something was last bought from the list
function pointAt(p, b, e) { // the pointer has come onto a card, or moved on it
  if (stillAt && e && Math.hypot(e.clientX - stillAt.x, e.clientY - stillAt.y) < 5) return;
  stillAt = null;
  if (noteCard !== b || noteFor !== p) showNote(p, b);
}
function buyUpgrade(p, b, e) {
  const r = b.getBoundingClientRect();
  if (!canBuyProject(p)) { // not yet: it shakes its head, and says how far off it is
    b.classList.remove("no"); void b.offsetWidth; b.classList.add("no");
    Sfx.no();
    showNote(p, b, 2200);
    return;
  }
  if (!gains(() => buyProject(p.id))) return;
  Sfx.buy();
  spend(r.left + 22, r.top + r.height / 2, 3);
  stillAt = e && e.clientX != null ? { x: e.clientX, y: e.clientY } : null;
  boughtNote(p, r);
  if (p.id === "ipo") Exchange.init();
  if (!p.final) {
    const news = p.id === "startup" ? "Stock market opens" : p.id === "ipo" ? "FEED shares go public" : p.name;
    Studio.announce(["startup","ipo"].includes(p.id) ? "markets" : "tech", news, fxText(p) + ". " + p.desc);
    if (!CALM && !Studio.active()) {
      const chip = document.createElement("div");
      chip.className = "upgrade-chip";
      chip.textContent = p.lane === "hand" ? "☝" : (LANES.find(l => l.id === p.lane)?.glyph || "↑");
      document.body.append(chip);
      const point = centreAt(), end = p.fx.rev ? { x: innerWidth - 140, y: innerHeight - 235 } : point;
      const x = r.left + 22, y = r.top + r.height / 2;
      if (end && chip.animate) {
        const anim = chip.animate([{transform: "translate("+x+"px,"+y+"px)"}, {transform: "translate("+((x + end.x) / 2)+"px,"+(Math.min(y,end.y) - 50)+"px) scale(1.35)"}, {transform: "translate("+end.x+"px,"+end.y+"px) scale(.55)", opacity: 0}], {duration: 610, easing: "ease-in-out"});
        anim.onfinish = () => chip.remove();
      } else chip.remove();
    }
  }
  if (p.final) ending();
}
let projKey = null, projBtns = {}, projCan = {};
function renderProjects(on) {
  const vis = upgrades(), key = vis.map((p) => p.id).join(","), box = $("projects");
  if (key !== projKey) {
    projKey = key;
    box.innerHTML = "";
    projBtns = {}; projCan = {};
    for (const p of vis) {
      const b = document.createElement("button"), lane = LANES.find((l) => l.id === p.lane);
      b.type = "button";
      b.className = "proj" + (p.final ? " final" : "");
      b.innerHTML = '<i class="pj-g' + (p.lane === "hand" ? " hand" : "") + '">' + (p.final ? "★" : lane ? lane.glyph : "") + "</i><b>" + p.name + "</b>" +
        '<span class="cost">$' + fmt(projectCost(p)) + '</span><span class="fx">' + fxText(p) + "</span>";
      b.onclick = (e) => buyUpgrade(p, b, e);
      b.onmouseenter = b.onmousemove = (e) => pointAt(p, b, e);
      b.onfocus = () => { if (b.matches(":focus-visible")) showNote(p, b); }; // (the keyboard is on it)
      b.onmouseleave = b.onblur = leaveNote;
      box.appendChild(b);
      projBtns[p.id] = b;
    }
    if (!vis.length) {
      const e = document.createElement("div");
      e.className = "empty";
      e.textContent = G.ended ? "There is nothing left to buy." : "Nothing more to buy here. Move somewhere bigger.";
      box.appendChild(e);
    }
  }
  for (const p of vis) {
    const b = projBtns[p.id], can = canBuyProject(p);
    b.classList.toggle("poor", !can);
    b.setAttribute("aria-disabled", can ? "false" : "true");
    b.style.setProperty("--p", Math.min(1, G.money / projectCost(p)).toFixed(3));
    if (can && projCan[p.id] === false) { // it can just be afforded: it says so
      b.classList.remove("ping"); void b.offsetWidth; b.classList.add("ping");
      Sfx.ready();
    }
    projCan[p.id] = can;
  }
  show("colUp", on.ups && (vis.length > 0 || G.slots > 0));
  tendNote();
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
  const d = demand(), on = shows(), S = window.Scene3D, root = document.documentElement;
  const g = G.gpus, c = cap();

  // the money, and what it comes in at: by itself, and for each click
  set("money", "$" + fmt(G.money));
  set("perSec", "$" + fmt((moneyRate() + Exchange.totals().income) * SPEED));
  set("perClick", "$" + fmt(clickValue()));
  show("statSec", G.slots > 0); // (nothing comes in by itself until there is a PC)
  const eff = efficiency();
  set("effNote", g > 0 && eff < 0.999
    ? (G.water <= 0 ? "Overheating: " : "Not enough power: ") + "the GPUs are running at " + Math.round(eff * 100) + "%" : "");
  set("feedSub", "+$" + fmt(clickValue()) + " a click");
  if (S) {
    S.floor(on.floor); S.bay(on.bay);
    // the printers and everything each has been given; the PCs standing empty; and the next PC, if there is one to buy
    // (none is on offer while there is nothing here to put in one)
    const pc = slotCost(), next = nextFeed(), shop = on.floor && G.slots < MAX_PRINTERS && spareSlots() < 1 && next && next.stage <= G.stage ? { label: G.money >= pc ? "Buy $" + fmt(pc) : "$" + fmt(pc), state: G.money >= pc ? "ready" : "locked" } : null;
    S.line(M.printers.map((q) => ({ id: q.id, items: q.items.map((it) => it.feed.art), rate: q.rate, name: q.name, ver: q.ver })), spareSlots(), shop);
    S.flow(g > 0 ? (0.3 + 0.2 * Math.log10(1 + g)) * efficiency() : 0); // how much work the GPUs send down to the printers
    S.hands(handLooks());
  }
  renderFeed(on);

  // what is on the page yet (see shows)
  show("infra", on.gpu);
  root.classList.toggle("nogpu", g === 0); // until you own a GPU, the key for one says what they do
  show("rowPower", on.power);
  show("rowWater", on.water);
  show("expand", on.map);
  root.classList.toggle("early", !on.map);
  root.classList.toggle("quiet", !on.news);

  // GPUs
  const one = (n) => fmt(n) === "1";
  set("gpuCount", fmt(g)); set("gpuCap", fmt(c));
  set("gpuName", g > 0 ? "GPUs, adding $" + fmt(gpuCopies() * copyPrice() * SPEED) + " a second" : "GPUs");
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
  // The scene shows how much of the NEW ground is converted; the old territory is already inside it, full. The towers of
  // the last place replace all of that, so there the fill is the fraction of the Earth that the page gives above.
  const base = G.stage > 0 && G.stage < LAST ? STAGES[G.stage - 1].cap : 0;
  if (S) S.update(G.stage, (g - base) / (c - base), g > 0 && G.water <= 0 ? "hot" : powerEff() < 1 ? "dim" : "", !!surge);
  if (S) S.utilities(g > 0 ? Math.min(1, G.power / g) : 0, G.water / tankCap()); // what is built for power, and how full the water stands

  // next territory
  // The one card that is not paper: where next, the joke about how, how much more room there is there, and on its key
  // what it costs and how far off that is. It says so when this place is full. It is never switched off: clicked too
  // early it shakes its head, so that it is plainly something to click. When there is the money it goes green, stands
  // up off the page, and calls: rings go out from it and arrows run along its key (see .expand.can in style.css).
  const ex = $("expand"), could = ex.classList.contains("can");
  if (G.stage < LAST) {
    const nx = STAGES[G.stage + 1], ec = expandCost(), can = canExpand(), full = G.gpus >= cap();
    const more = nx.cap / cap(), times = more >= 10 || Number.isInteger(more) ? Math.round(more) : more.toFixed(1);
    set("exKicker", can ? (full ? "This place is full. Time to move." : "Time to move") : full ? "This place is full. Save up to move." : "Next place");
    set("exPct", can ? "" : Math.floor(Math.min(1, G.money / ec) * 100) + "%");
    set("exTitle", nx.name);
    set("exDesc", nx.scheme + ". " + nx.schemeDesc);
    const room = "<b>" + times + "\u00d7</b> the room. Fits " + fmt(nx.cap) + " GPUs.";
    if (ex.dataset.room !== room) { ex.dataset.room = room; $("exRoom").innerHTML = room; }
    const got = can ? "$" + fmt(ec) : "$" + fmt(Math.min(G.money, ec)) + " of $" + fmt(ec), pct = (Math.max(0, Math.min(1, G.money / ec)) * 100).toFixed(1) + "%";
    set("exMoney", got);
    set("exMoney2", got); // (the same words again, in the green that fills the key from the left: see .ex-fill)
    if (ex.dataset.pct !== pct) { ex.dataset.pct = pct; $("exGo").style.setProperty("--p", pct); }
    ex.classList.toggle("can", can);
    ex.classList.toggle("full", full);
    ex.setAttribute("aria-disabled", can ? "false" : "true");
    if (can && !could && on.map) Sfx.ready(); // it can just be afforded
  } else {
    set("exKicker", "The last place");
    set("exPct", "");
    set("exTitle", "There is nowhere left to go.");
    set("exDesc", "On this planet, anyway. Fill it, then buy the last upgrade.");
    if (ex.dataset.room) { ex.dataset.room = ""; $("exRoom").textContent = ""; }
    show("exGo", false);
    ex.classList.remove("can", "full");
    ex.setAttribute("aria-disabled", "true");
  }

  if (L !== "classic" && $("viewport").classList.contains("no3d")) applyLayout();
  renderProjects(on);
  applyInsets(on);
  renderCue();
  // the laptop's face shows the AI's biggest problem
  if (S) S.heroMood(surge ? "surge" : { feed: "hungry", water: "hot", waterlow: "thirsty", power: "dim", gpu: "want", space: "cramped", final: "final" }[d] || "idle");
  root.classList.toggle("novice", G.stage < 2); // the hardware explanations fade out once learned

  surgeTick();
  if (on.news) renderTicker();
  Studio.update(on);
  document.title = (d === "idle" || !on.gpu ? "" : BANNERS[d] + " · ") + "Intelligence Clicker";
}

// ---------- pointing things out ----------
// One thing at a time: a hand, and a few words, at the next thing worth doing. Click the laptop; buy a second hand;
// buy a PC; pick up the next thing and put it in one; buy a GPU; move somewhere bigger. Each goes away for good once
// it has been done. Only the first of these that applies is shown.
const holding = () => document.documentElement.classList.contains("carrying"); // the next thing to feed it is in your hand
const peeking = () => document.documentElement.classList.contains("peeking");  // ...or the pointer is on it, and its sign is up
const rectOf = (el) => { const r = el && el.getBoundingClientRect(); return r && r.width ? r : null; };
// Where the hand's fingertip goes for something on the page: just above the middle of it, pointing down...
const above = (el) => { const r = rectOf(el); return r ? { x: r.left + r.width / 2, y: r.top - 5, el } : null; };
// ...or just to the left of it, pointing right, level with the middle of it (or of `row`, the part of it that matters).
// (In one column there is no room beside anything: from above.)
const beside = (el, row) => {
  const r = rectOf(el), m = rectOf(row) || r, list = r && el.closest("#projects"), box = list && list.getBoundingClientRect();
  if (box && (m.top + m.height / 2 < box.top || m.top + m.height / 2 > box.bottom)) return null; // (scrolled out of its list: there is nothing there to point at)
  return !r ? null : L === "stage" ? { x: r.left - 7, y: m.top + m.height / 2, side: "left", el } : { x: r.left + r.width / 2, y: r.top - 5, el };
};
// ...and for a key along the bottom, the words go beside the hand, not above it: up there is the floor, and whatever is
// standing on it would look like what the words were about.
const onKey = (el) => { const at = above(el); if (at) at.low = true; return at; };
const clickSpot = (S) => { // what there is to click: the laptop, while that is the whole place; after that the middle of wherever this is
  const at = G.stage ? null : S.laptop(), c = S.centre();
  if (at || !(c.w > 0)) return at;
  const wide = L === "stage", top = wide ? 0 : $("viewport").getBoundingClientRect().top, sign = rectOf($("surge"));
  // (its words stay under the place's name and how much of the Earth it is, and under the sign for a surge while one is on)
  return { x: c.x, y: Math.max(sign ? sign.bottom + 118 : top + INS[1] + (wide ? 112 : 124), c.y - Math.min(110, c.h * 0.25)) };
};
let missHint = 0, misses = 0;
// say: what it says, with the hand on the thing. far: what it says instead when the thing is off the page, where "this"
// and "here" would mean nothing. edge: on the one-column page it is only said from the edge, while the thing is off the
// page (the next place calls loudly enough itself when it is in sight, and there the hand's words would cover the money).
const CUES = [
  { id: "place", when: () => holding() && !seen("placed"), at: (S) => {
      const p = nextFeed(), q = p && bestTarget(p, roomFor(p) || canBuySlot());
      if (!q) return S.target();
      const pos = S.where(q.id);
      return pos && { x: pos.x, y: pos.y - 103 };
    }, say: () => {
      const p = nextFeed(), q = p && bestTarget(p, roomFor(p) || canBuySlot());
      return q && blendQuote(p, q.items).bonus ? "Drop on " + q.name + " for a match bonus" : "Drop on a PC to train it";
    } },
  { id: "miss", always: true, when: () => Date.now() < missHint, at: clickSpot, say: () => "Click " + CLICK_NAMES[G.stage] },
  { id: "expand", always: true, edge: true, when: () => G.stage < LAST && shows().map && canExpand(), at: () => beside($("expand"), $("exGo")),
    say: () => "You can move to " + STAGES[G.stage + 1].name + ". Click here.", far: () => "You can move to " + STAGES[G.stage + 1].name },
  { id: "click", when: () => !G.slots && G.clicks < 4, at: clickSpot, say: () => "Click the laptop" },
  { id: "hands", when: () => !G.slots && !G.projects.hands && canBuyProject(projectById("hands")), at: () => beside(projBtns.hands),
    say: () => "Buy this. Every click pays double.", far: () => "An upgrade: every click pays double" },
  { id: "pc", when: () => !G.slots && shows().floor && G.money >= slotCost(), at: (S) => { const at = S.shop(); return { x: at.x, y: at.top }; }, say: () => "Buy a PC. It makes copies by itself." },
  { id: "auto", info: 6000, when: () => G.slots > 0 && !seen("auto") && M.printers.length > 0, at: (S) => S.where(M.printers[0].id), say: () => "It makes copies by itself now" },
  { id: "item", when: () => { const f = nextFeed(); return G.slots > 0 && !seen("placed") && !peeking() && !!f && f.stage <= G.stage && canBuyProject(f); },
    at: (S) => { const at = S.pad(); return at.top > 0 ? { x: at.x, y: at.tip + 4 } : null; }, say: () => nextFeed()?.id === "talk" ? "Drag Homework to Magna for a bonus" : "Drag the source to a PC" },
  { id: "gpu", when: () => seen("placed") && !G.gpus && !G.stage && G.money >= bulkCost(gpuBase(), 0, 1), at: () => onKey($("gpuA")), say: () => "Buy a GPU. Every PC prints faster." },
  { id: "next", info: 8000, when: () => !seen("next") && G.stage < LAST && shows().map && !canExpand(), at: () => beside($("expand")),
    say: () => "Save up for this to move somewhere bigger", far: () => "Save up to move somewhere bigger" },
  { id: "power", when: () => !seen("power") && G.power < G.gpus && G.money >= bulkCost(POWER_BASE, G.power, 1), at: () => onKey($("powerA")), say: () => "Your GPUs need more power" },
  { id: "water", when: () => !seen("water") && G.gpus > 0 && G.water < tankCap() * 0.15 && G.money > 0, at: () => onKey($("waterRefill")), say: () => "Your GPUs are thirsty. Refill the water." },
];
let cueId = "", cueEl = null; // which one is up; and, while what it is about is off the page, what to scroll to
const cueSince = {}; // when each of the ones that are only said for a while (`info`: how long) was first said
// How big the words come out, laid out one way (wide: with more room across; far: as the sign at the edge of the page).
// Their box is made as wide as their longest line: left to itself it would stay as wide as it is allowed to be. Measured
// once for each thing said, at rest, not part of the way through arriving.
const cueSize = new Map();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => cueSize.clear()); // (and again in the lettering they are really in)
function cueFit(el, words, text, wide, far) {
  const key = (wide ? "w" : "n") + (far ? "f" : "") + "|" + text;
  let z = cueSize.get(key);
  if (!z) {
    el.classList.remove("fresh"); cueId = "";
    el.classList.toggle("wide", wide); el.classList.toggle("far", far);
    words.textContent = text; words.dataset.cut = ""; words.style.width = "";
    let w = 0;
    if (document.createRange) {
      const all = document.createRange(), cs = getComputedStyle(words);
      all.selectNodeContents(words);
      const across = all.getBoundingClientRect().width;
      if (across > 0) w = Math.ceil(across) + Math.ceil(parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) + 2;
    }
    if (w) words.style.width = w + "px";
    z = { key, text, wide, far, set: w, w: words.offsetWidth || 200, h: words.offsetHeight || 40 };
    if (w) cueSize.set(key, z);
  }
  return z;
}
function renderCue() {
  const S = window.Scene3D, el = $("coach");
  let cue = null, at = null;
  if (S && !Studio.active() && !introOpen && !endingOpen && !$("modelSlip").classList.contains("active") && (!holding() || !seen("placed"))) {
    for (const q of CUES) {
      if ((G.seen.all && !q.always) || !q.when()) continue;
      at = q.at(S);
      if (at) { cue = q; break; }
    }
  }
  if (cue && cue.info) { // (nothing to do about this one: it is said for a few seconds)
    if (!cueSince[cue.id]) cueSince[cue.id] = Date.now();
    if (Date.now() - cueSince[cue.id] > cue.info) mark(cue.id);
  }
  if (cue && at.side === "left" && noteFor) cue = null; // (what that upgrade is has come up beside it, where this would be)
  el.classList.toggle("hidden", !cue);
  if (!cue) { cueId = ""; cueEl = null; return; }
  const words = $("coachText"), left = at.side === "left", scrolls = L !== "stage";
  // Off the page, further down (or back up): the hand has nothing to point at, so the words wait at that edge with an
  // arrow that way, and pressing them goes there. (A page that does not scroll has no such place.)
  let far = !scrolls ? "" : at.y > innerHeight - 8 ? "down" : at.y < 4 ? "up" : "", low = false, flip = false, z = null, y = at.y;
  if (cue.edge && scrolls) { // (in sight: a fair part of it, not a sliver at the edge of the page; then it says nothing)
    const r = at.el ? at.el.getBoundingClientRect() : null, inSight = r ? r.top < innerHeight - 96 && r.bottom > 96 : !far;
    if (inSight) { el.classList.add("hidden"); cueId = ""; cueEl = null; return; }
    if (!far) far = r && r.bottom <= 96 ? "up" : "down";
  }
  if (!far && left) {
    z = cueFit(el, words, cue.say(), false, false);
    y = Math.max(z.h / 2 + 8, y);
  } else if (!far) {
    if (at.low) { // beside the hand: to its right if there is room there, or else to its left
      z = cueFit(el, words, cue.say(), true, false);
      const right = innerWidth - 10 - (at.x + 22) >= z.w;
      low = right || at.x - 30 - 10 >= z.w;
      flip = low && !right;
    }
    if (!low) {
      z = cueFit(el, words, cue.say(), false, false);
      const need = 68 + z.h + 6; // (the hand, and the words over it)
      if (y < need && scrolls) far = "up"; // (too near the top for them: as good as off it)
      else y = Math.max(need, Math.min(innerHeight - 8, y));
    }
  }
  if (far) z = cueFit(el, words, (cue.far || cue.say)(), true, true);
  el.classList.toggle("wide", z.wide);
  el.classList.toggle("far", z.far);
  if (words.dataset.cut !== z.key) { // (said differently, or something else: it arrives again)
    el.classList.remove("fresh"); cueId = "";
    words.textContent = z.text; words.dataset.cut = z.key; words.style.width = z.set ? z.set + "px" : "";
  }
  cueEl = far ? at.el || $("viewport") : null;
  el.classList.toggle("left", !far && left);
  el.classList.toggle("low", low);
  el.classList.toggle("flip", flip);
  el.classList.toggle("up", far === "up");
  const x = far ? innerWidth / 2 : at.x;
  if (far) y = far === "up" ? 12 : innerHeight - 12;
  el.style.transform = "translate(" + Math.round(x) + "px, " + Math.round(y) + "px)";
  // the words stay on the screen, whatever the hand is pointing at
  el.style.setProperty("--shift", (left && !far) || low ? "0px" : Math.round(Math.max(10 + z.w / 2 - x, Math.min(innerWidth - 10 - z.w / 2 - x, 0))) + "px");
  if (cue.id !== cueId) { cueId = cue.id; el.classList.remove("fresh"); void el.offsetWidth; el.classList.add("fresh"); }
}
$("coachText").onclick = () => { if (cueEl) cueEl.scrollIntoView({ behavior: CALM ? "auto" : "smooth", block: "center" }); };
window.addEventListener("scroll", () => { if (L !== "stage") renderCue(); }, { passive: true }); // (it keeps up with the page as it moves)

// ---------- input ----------
$("feed").onclick = () => {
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
let lastFed = null;
function someFed() {
  const all = fedList();
  if (!all.length) return null;
  return lastFed && Math.random() < 0.45 ? lastFed : all[Math.floor(Math.random() * all.length)];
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
// A click is money there and then. The copy it made is still carried off to the internet, which shows what that one
// went for: what it fetched is kept here until it gets there (or for a few seconds, in case nobody is watching it go).
let owedN = 0;
const owed = new Map(); // token -> { v, t }
function ship(v) {
  owed.set(++owedN, { v, t: Date.now() });
  return owedN;
}
// What a copy of this thing has come out as: one of its wrong names, a quality out of five, and now and then
// something extra (see rollItem). The scene asks for one of these each time a printer makes a copy on its own.
const trainedOn = (art) => M.printers.find((q) => q.items.some((it) => it.feed.art === art));
const blendName = (b) => b.recipe ? b.recipe.name : b.bonus ? KINDS.find((k) => k.id === b.source.kind).name + " match" : "Mixed model";
const blendArt = (b) => b.recipe?.edition || Art.amalgam([b.partner.feed.art, b.source.feed.art]);
function itemFor(art, blend, sample = false) {
  if (blend) return { ...rollItem(blendName(blend), sample), print: blendArt(blend) };
  const p = FEEDS.find((q) => q.feed.art === art) || someFed();
  const names = p ? p.feed.titles : [""];
  return rollItem(names[Math.floor(Math.random() * names.length)]);
}
// A matched print always names and depicts the same pair. Keep regular
// misprints in rotation, even for models with a special edition.
function printerItem(art) {
  const q = trainedOn(art), blends = q?.blends;
  const blend = blends?.length && Math.random() < 0.48 ? blends[Math.floor(Math.random() * blends.length)] : null;
  const item = itemFor(art, blend);
  item.unitPrice = M.rev * (q?.worth || 1) * item.x;
  return item;
}
let heat = 0, heatAt = 0; // 0..1: how fast you have been clicking. Everything gets a little bigger with it.
let wordsAt = 0;          // when words last appeared, so fast clicking does not bury the place in captions
// A click at page position (cx, cy): on the territory, or on part of the line. It makes a copy of something it has
// eaten, and that is paid for on the spot: the number goes up, and says by how much right where you clicked. The copy
// pops out there too (or out of the printer you clicked, if `art` says which), with one more under every extra hand,
// and they are carried off to be sold.
// pressed: the scene already squashed under the cursor.
function promptAt(cx, cy, pressed, art) {
  if (endingOpen || introOpen) return;
  const now = Date.now(), S = window.Scene3D;
  if (!M.fed) return; // (it has eaten nothing: there is nothing to copy. It starts with something in it, so this is never so.)
  heat = Math.min(1, heat * Math.exp(-(now - heatAt) / 800) + 0.13);
  heatAt = now;
  // this copy: which thing it is a copy of, and what it came out as
  const thing = (art && FEEDS.find((p) => p.feed.art === art && G.projects[p.id])) || someFed();
  const printer = art && trainedOn(art), item = printer ? printerItem(art) : itemFor(thing.feed.art);
  const v = handCopy(printer);
  earn(v);
  // every fourth click comes with words: the place reacting, or what this particular copy is called
  let said = "";
  if (promptN % 4 === 3 && now - wordsAt > 900) {
    wordsAt = now;
    said = promptN % 8 === 3 ? react() : "“" + item.name + "”";
  }
  promptN++;
  numberAt(cx, cy, "+$" + fmt(v), said, surge ? "gold" : "");
  coins(cx, cy, surge ? 3 : 1, !!surge);
  if (S) {
    const tok = ship(v);
    if (!(art ? S.print(art, tok, !!surge, item) : S.copy(cx, cy, thing.feed.art, tok, !!surge, item, 1 + handLooks().length))) owed.delete(tok);
    S.thump(cx, cy, heat, !!pressed);
    S.pulse(0.3 + 0.4 * heat);
  }
  Sfx.click(heat);
  update();
}

// ---------- feeding it ----------
// The other half of the loop, and where the choice is. Once there is a PC, the next thing it wants stands on the
// pedestal at the start of the line, with its price on it. BUYING it is picking it up: the money leaves there and
// then. It can be dragged, or picked up with one click and put down with the next. Everything it is fed goes into a
// PC, and PCs are bought too: the next one stands at the end of the row, still in its box, with its price on it, and
// a click on that buys it. So there are three things to do with the thing in your hand:
//   - PUT it in an empty PC: that PC becomes a printer of it. That is training a new model, and it gets a name.
//   - MIX it into any printer you already have: drop it on that. The printer keeps everything it has been given
//     and prints a mixture of all of it, which sells for more, and its version goes up. (No new PC needed.)
//   - DROP it on the box: that buys the PC in it, and it goes into that.
// While it is in your hand, each place it could go says what it would earn there, and the one it is held over
// says what that model would then be called.
// Either is permanent, and the first few copies are on the house.
// The same slip previews the result while aiming and stamps the first
// sample when training finishes. Positions here are page CSS pixels.
let slipKey = "", slipUntil = 0, trainedId;
function modelSlip(key, x, y, title, price, label, detail, arts, result, mode, match) {
  const el = $("modelSlip");
  if (key !== slipKey) {
    slipKey = key;
    const part = (tag, text) => {
      const node = document.createElement(tag);
      node.textContent = text;
      return node;
    };
    const head = part("header", title), icons = part("div", "");
    head.append(part("b", price));
    const shown = arts.length > 5 ? arts.slice(-4) : arts;
    if (shown.length < arts.length) icons.append(part("i", "+" + (arts.length - shown.length)));
    shown.forEach((a, i) => {
      if (i && result) icons.append(part("i", "+"));
      icons.append(Art.make(a, 0, result ? 35 : 39));
    });
    if (result) icons.append(part("i", "→"), Art.make(result, 0, 48));
    el.className = "model-slip active " + mode + (match ? " match" : "");
    el.replaceChildren(head, icons, part("strong", label), part("small", detail));
  }
  positionSlip(x, y);
}
function positionSlip(x, y) {
  const el = $("modelSlip");
  const center = Math.round(Math.max(124, Math.min(innerWidth - 124, x)));
  el.style.left = center + "px";
  el.style.top = Math.round(Math.max(157, y)) + "px";
  el.style.setProperty("--tip", Math.round(x - center) + "px");
}
function focusPrinter(id, mode, x, y) {
  if (Date.now() < slipUntil && !endingOpen) {
    const at = Scene3D.where(trainedId);
    if (at) positionSlip(at.x, at.y - 26);
    return;
  }
  if (mode === "box" || mode === "empty") {
    const p = nextFeed();
    if (!p) return;
    const value = perSec(gainNew(p)), buy = mode === "box";
    modelSlip(mode + p.id + value, x, y, nextModel(), value, buy ? "Buy PC · $" + fmt(slotCost()) : "Train empty PC",
      p.name, [p.feed.art], null, "aim", false);
    return;
  }
  const q = id && M.printers.find((it) => it.id === id);
  if (!q || introOpen || endingOpen || y < 0 || y > innerHeight) {
    if (slipKey) { $("modelSlip").className = "model-slip"; slipKey = ""; }
    return;
  }
  const name = q.name + " " + q.ver;
  if (mode === "aim") {
    const p = nextFeed();
    if (!p) return;
    const b = blendQuote(p, q.items), value = perSec(b.gain);
    const note = b.bonus ? b.partner.name + " · " + perSec(b.bonus) + " bonus" : "Adds a source · No match bonus";
    modelSlip("aim" + id + p.id + value, x, y, nextVersion(q), value, blendName(b), note,
      [b.partner.feed.art, p.feed.art], blendArt(b), "aim", b.bonus);
  } else {
    const n = q.items.length, dollars = "$" + fmt(q.rate * q.worth * perWorth() * SPEED) + "/s";
    const latest = q.blends.at(-1);
    modelSlip("read" + name + dollars, x, y, name, dollars, n + (n === 1 ? " source" : " sources") + " · $" + fmt(q.worth * M.rev) + "/copy",
      latest ? blendName(latest) + (q.blends.length > 1 ? " + " + (q.blends.length - 1) + " more" : "") : n === 1 ? q.items[0].name : "No match bonus",
      q.items.map((it) => it.feed.art), null, "read", !!latest);
  }
}
// The match is a permanent increase, so send its gold ticket to the rate
// counter. This animation never pays a second time.
function matchTicket(at, bonus) {
  const target = $("perSec").getBoundingClientRect();
  if (!target.width || target.bottom > innerHeight || CALM) return;
  const tag = document.createElement("b");
  tag.className = "match-ticket";
  tag.textContent = "★ " + perSec(bonus) + " bonus";
  document.body.append(tag);
  const x = Math.max(70, at.x), y = at.y - 201;
  const tx = Math.max(72, target.left + target.width / 2), ty = target.top + target.height / 2;
  const pos = (u, v, k) => "translate(" + u + "px," + v + "px) translate(-50%,-50%) scale(" + k + ")";
  const fly = tag.animate([
    {transform: pos(x, y + 28, .4), opacity: 0},
    {transform: pos(x, y, 1.1), opacity: 1, offset: .18},
    {transform: pos(x, y - 6, 1), opacity: 1, offset: .48},
    {transform: pos((x + tx) / 2, ty + 25, .96), opacity: 1, offset: .8},
    {transform: pos(tx, ty, .35), opacity: 0}
  ], {duration: 1360, delay: 480, fill: "both", easing: "ease-in-out"});
  fly.onfinish = () => { tag.remove(); flash("statSec"); };
}
function showTraining(q, b, p) {
  const at = Scene3D.where(q.id);
  if (!at) return;
  if (b?.bonus) matchTicket(at, b.bonus);
  trainedId = q.id;
  slipUntil = Date.now() + 2700;
  modelSlip("train" + q.id + p.id, at.x, at.y - 26, q.name + " " + q.ver, perSec(b ? b.gain : gainNew(p)),
    b ? blendName(b) : "New model", b?.bonus ? perSec(b.gain - b.bonus) + " base  " + perSec(b.bonus) + " match" : p.name,
    b ? [b.partner.feed.art, p.feed.art] : [p.feed.art], b && blendArt(b), "trained", b?.bonus);
}
let feedKey = null, couldFeed = false;
const perSec = (v) => "+$" + fmt(v * perWorth() * SPEED) + "/s";                                    // Project the change in dollars per real second.
function renderFeed(on) {
  const p = on.bay ? nextFeed() : null, here = !!p && p.stage <= G.stage, card = $("feedCard"), S = window.Scene3D;
  const mine = here ? printersFor(p) : [], room = here && roomFor(p), more = G.slots < MAX_PRINTERS;
  if (!S && !G.slots) { // No 3D on this machine, so no floor with a box on it to click: the sign sells the first PC instead.
    const pc = slotCost();
    feedKey = "pc";
    show("feedCard", on.floor);
    $("feedArt").innerHTML = "";
    set("feedName", "A PC"); set("feedDesc", "It makes copies by itself."); set("feedFx", "");
    set("feedPrice", G.money >= pc ? "Click to buy it: $" + fmt(pc) : "$" + fmt(G.money) + " of $" + fmt(pc));
    bar("feedBar", G.money / pc);
    show("feedMeter", true);
    card.disabled = false;
    card.classList.toggle("ready", G.money >= pc);
    return;
  }
  show("feedCard", on.bay && (here || L === "stage")); // (stacked in one column, the sign is always out: it is put away when there is nothing here to feed it)
  set("smartLine", "Smartness " + M.fed + ":");
  set("smartIs", smartLabel()); // roughly how smart that makes it
  const key = (p ? p.id : "none") + ":" + M.fed + ":" + here + ":" + mine.length + ":" + room + ":" + G.slots;
  if (key !== feedKey) { // something else is on offer now, or it has just eaten
    feedKey = key;
    const art = $("feedArt"), fed = $("feedFed");
    art.innerHTML = ""; fed.innerHTML = "";
    if (p) art.appendChild(Art.make(p.feed.art, 0, 56));
    art.classList.toggle("mystery", !!p && !here); // the next thing is somewhere you do not own yet: just its shadow
    for (const q of fedList()) { const c = Art.make(q.feed.art, 0, 16); c.title = q.name; fed.appendChild(c); }
    set("feedName", !p ? "It has eaten everything" : here ? p.name : "Nothing left to feed it here");
    set("feedFx", !p || !here ? ""
      : room ? "Put it in the empty PC for a new model, or drop it on another PC to mix it in."
      : "Drop it on a PC to mix it in" + (more ? ", or on the box to buy it a PC of its own." : "."));
    set("feedDesc", !p ? "There is nothing left on Earth to feed it." : here ? p.desc : "The next thing it wants is somewhere in " + STAGES[p.stage].name + ".");
  }
  show("feedMeter", here);
  const can = here && canBuyProject(p), cost = here ? projectCost(p) : 0, owned = here && isBought(p);
  if (here) {
    const compare = !S || L === "classic";
    set("feedPrice", owned ? (compare ? "Paid · Choose a model" : "Paid · Drop on a PC")
      : can ? (compare ? "Compare models · $" + fmt(cost) : cost ? "Pick up for $" + fmt(cost) : "Free · Pick up")
      : "$" + fmt(Math.min(G.money, cost)) + " of $" + fmt(cost));
    bar("feedBar", cost ? G.money / cost : 1);
  }
  card.disabled = !here;
  card.classList.toggle("ready", can);
  // The thing itself is on the pedestal, with its price on it until it is bought. Where it could go, and what it would earn
  // there, goes with it: the line shows that while it is in your hand. The PC still in its box counts, if there is the
  // money for that as well.
  const boxed = here && more && !room && G.money - (owned ? 0 : cost) >= slotCost();
  // Its ticket: what it is called over what it costs, and how much of that there is the money for. One that is
  // somewhere you do not own yet is only a shadow behind the rope, and its ticket says where it is.
  const best = here && mine.length ? bestTarget(p, room || boxed) : null;
  if (here && mine.length) {
    const b = best && blendQuote(p, best.items);
    const target = best ? best.name : room ? "Empty PC" : "New PC";
    set("feedFx", target + " " + perSec(b ? b.gain : gainNew(p)) + (b?.bonus ? " · " + blendName(b) : "") +
      (best ? ". Drop on a PC to blend." : ". Drop on the " + (room ? "empty PC." : "box to buy it.")));
  }
  if (can && !couldFeed && on.bay) Sfx.ready(); // it can just be afforded: the rope drops
  couldFeed = can;
  if (S) S.offer(p ? p.feed.art : null, !here ? "mystery" : owned ? "owned" : can ? "ready" : "locked",
    !p ? "" : !here ? "In " + STAGES[p.stage].name : owned ? "" : can ? (cost ? "Buy $" + fmt(cost) : "Free") : "$" + fmt(cost), !seen("placed"),
    here ? { fresh: room ? { short: perSec(gainNew(p)), best: !best } : null,
      box: boxed ? { short: perSec(gainNew(p)), best: !best } : null,
      into: Object.fromEntries(mine.map((q) => {
        const b = blendQuote(p, q.items);
        return [q.id, { short: (b.bonus ? "★ " : "") + perSec(b.gain), match: !!b.bonus, best: q === best }];
      })) } : null,
    { name: here ? p.name : "", part: here && cost ? G.money / cost : 0 });
}
let cardTimer = 0;
function nudgeFeed() { // "not like that": the sign comes up for a few seconds, and shakes
  const card = $("feedCard");
  card.classList.remove("nudge"); void card.offsetWidth; card.classList.add("nudge", "show");
  clearTimeout(cardTimer);
  cardTimer = setTimeout(() => card.classList.remove("show"), 3500);
  if (window.Scene3D) Scene3D.nudge();
  update();
}
const mouthAt = () => { // where the food is on the page
  if (window.Scene3D) return Scene3D.pad();
  const r = $("viewport").getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
// The next thing has gone somewhere. into: the printer it was dropped on (the id of what opened that printer), and it
// is mixed in with what that printer already had; or nothing, and it has gone into an empty PC, which is now a printer
// of it. "best" is used by keyboard placement and opt-in auto-training.
function feedNow(into) {
  const p = nextFeed(), S = window.Scene3D;
  if (!p || !G.slots || !canBuyProject(p) || endingOpen || introOpen) { update(); return false; }
  let to = M.printers.find((q) => q.id === into);
  if (into === "box") {
    if (roomFor(p) || G.money < slotCost() + (isBought(p) ? 0 : projectCost(p)) || !buySlot()) return false;
  } else if (into === "best") {
    const cost = isBought(p) ? 0 : projectCost(p);
    const boxed = canBuySlot() && G.money >= cost + slotCost();
    to = bestTarget(p, roomFor(p) || boxed);
    if (!to && !roomFor(p) && !buySlot()) return false;
  } else if (!to && (into || !roomFor(p))) {
    return false;
  }
  const blend = to && blendQuote(p, to.items);
  if (!gains(() => buyProject(p.id, to ? to.id : undefined))) return false; // (the PC is a printer now, or shows what it has been given)
  lastFed = p;
  nextTraining = Date.now() + 4500;
  mark("placed");
  Sfx.feed(blend?.bonus);
  const trained = trainedOn(p.feed.art);
  Studio.announce("tech", blend?.bonus ? blendName(blend) + " boosts " + trained.name : trained.name + " learns " + p.name,
    (blend ? blend.partner.name + " and " + p.name + " now share a model. " : "A new PC joins the line. ") +
    "Production gains " + perSec(blend ? blend.gain : gainNew(p)) + (blend?.bonus ? " including " + perSec(blend.bonus) + " for the match." : "."));
  if (S) {
    if (!to) S.gulp();
    const printer = trained;
    showTraining(printer, blend, p);
    // The first sample always shows the actual match, including on models
    // with many inputs. Subsequent prints can draw from the whole model.
    const sample = itemFor(p.feed.art, blend, true);
    sample.unitPrice = M.rev * printer.worth * sample.x;
    sample.showcase = !!blend?.bonus;
    S.print(p.feed.art, 0, false, sample);
    S.print(p.feed.art, 0, false, printerItem(p.feed.art));
  }
  update();
  return true;
}
// You have picked the next thing up for the first time (e.detail: where, on the page). That is buying it: the money
// leaves the counter and flies there, and from now on it is yours. Answers in e.detail.ok.
window.addEventListener("feedbuy", (e) => {
  const p = nextFeed(), cost = p ? projectCost(p) : 0;
  if (endingOpen || introOpen || !buyFeed(p)) return;
  e.detail.ok = true;
  slipUntil = 0;
  update();
  if (cost <= 0) return;
  Sfx.buy();
  numberAt(e.detail.x, e.detail.y - 30, "\u2212$" + fmt(cost), "bought", "spend");
  spend(e.detail.x, e.detail.y, 4);
});
// a speech bubble pinned to the laptop, wherever it is
function laptopSays(text) {
  const S = window.Scene3D;
  if (!S || !text) return;
  const el = document.createElement("div"), sp = document.createElement("span");
  el.className = "say";
  sp.textContent = text;
  el.appendChild(sp);
  for (const old of $("viewport").querySelectorAll(".say")) old.remove(); // one voice at a time
  S.say(el);
  $("viewport").appendChild(el);
  setTimeout(() => el.remove(), 2100);
}
// It has something to say about the food on the pedestal ("feed me."). Not while a new player is still being shown round.
window.addEventListener("laptopsays", (e) => {
  const lines = BEGS[e.detail.why];
  if (lines && !endingOpen && !introOpen && seen("placed")) laptopSays(lines[Math.floor(Math.random() * lines.length)]);
});
function completeDrop(e) {
  const next = nextFeed();
  if (!next || !isBought(next) || e.detail.art !== next.feed.art) return;
  feedNow(e.detail.id);
}
window.addEventListener("feedeat", completeDrop);
window.addEventListener("feedgive", completeDrop);
window.addEventListener("feedhint", (e) => {                          // it cannot be afforded yet, or there is no PC for it, or an empty PC was clicked with nothing to put in it
  const why = e.detail && e.detail.why;
  if (why === "nopc") { laptopSays("it needs a PC."); if (window.Scene3D) Scene3D.noSlot(); }
  if (why !== "slot") Sfx.no();
  nudgeFeed();
});
// The box the next PC is in was clicked (or the thing in your hand was dropped on it): that buys it, if it can be
// afforded. (e.detail: where, on the page.) Answers in e.detail.ok. The first PC of all takes over what the laptop has
// been copying by hand, and starts printing it.
window.addEventListener("slotbuy", (e) => {
  const cost = slotCost(), first = !G.slots, S = window.Scene3D;
  if (endingOpen || introOpen) return;
  if (!gains(buySlot)) { if (S) S.noSlot(); Sfx.no(); return; }
  e.detail.ok = true;
  Sfx.buy();
  if (cost > 0) { numberAt(e.detail.x, e.detail.y - 30, "\u2212$" + fmt(cost), "a PC", "spend"); spend(e.detail.x, e.detail.y, 4); }
  if (first && S) {
    S.gulp();
    for (let i = 0; i < 4; i++) S.print(M.printers[0].items[0].feed.art, 0, false, itemFor(M.printers[0].items[0].feed.art));
  }
});
$("feedCard").onclick = (e) => {
  if (holding()) return;
  if (!window.Scene3D && !G.slots) { if (gains(buySlot)) Sfx.buy(); else Sfx.no(); } // (no scene: the sign is selling the first PC)
  else Studio.open("models");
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
// ...and the other way: coins leave your money and fly to where something was bought
function spend(x, y, n) {
  const m = $("money").getBoundingClientRect(), x0 = m.left + 30, y0 = m.top + m.height / 2;
  bump();
  if (CALM) return;
  for (let i = 0; i < n && flying.length < 40; i++) {
    const c = document.createElement("i");
    c.className = "coin";
    c.textContent = "$";
    c.style.left = x0 + "px"; c.style.top = y0 + "px";
    document.body.appendChild(c);
    flying.push(c);
    const done = () => { c.remove(); const k = flying.indexOf(c); if (k >= 0) flying.splice(k, 1); };
    if (!c.animate) { done(); continue; }
    c.animate([
      { transform: "translate(0, 0) scale(0.6)", easing: "cubic-bezier(0.3, 0, 0.6, 1)" },
      { transform: `translate(${(x - x0 + (Math.random() - 0.5) * 40).toFixed(0)}px, ${(y - y0 + (Math.random() - 0.5) * 30).toFixed(0)}px) scale(1)` },
    ], { duration: 380 + i * 70, fill: "forwards" }).onfinish = done;
  }
}
const centreAt = () => (window.Scene3D ? Scene3D.centre() : null); // the middle of the territory on screen
window.addEventListener("aiprompt", (e) => { misses = 0; promptAt(e.detail.x, e.detail.y, e.detail.pressed, e.detail.art); });
window.addEventListener("worldmiss", () => { if (++misses >= 2) { misses = 0; missHint = Date.now() + 4000; update(); } }); // clicked the sky twice: the hand says what to click
document.addEventListener("keydown", (e) => {
  if (Studio.active() || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; // holding a key down is not clicking
  const t = e.target, onControl = t && /^(BUTTON|INPUT|A|TEXTAREA|SELECT)$/.test(t.tagName || "");
  if (e.code === "Space" && !onControl) {
    e.preventDefault();
    const c = centreAt(), r = $("viewport").getBoundingClientRect();
    if (c && c.w > 0) promptAt(c.x, c.y);
    else promptAt(r.left + r.width / 2, r.top + r.height / 2);
  }
});

// Something reached the internet, and the shop there shows what it went for (d.price).
// A copy made by hand was paid for when it was made (see promptAt): the shop shows what that one fetched.
// A shop receipt shows the price of one example. The floating total covers
// all automated sales actually paid by tick, including off-screen copies.
const due = { shown: 0, at: 0 };
// The most valuable copy it has ever sold is kept, picture and all, for the end (see ending).
function record(d, value) {
  if (!d.item || !d.item.name || !(value > (G.best ? G.best.value * 1.02 : 0))) return;
  G.best = { value, name: d.item.name, stars: d.item.stars, mods: d.item.mods.slice(), by: d.by || "", shop: d.shop || "", pic: d.snap ? d.snap() : "" };
}
window.addEventListener("linesold", (e) => {
  const d = e.detail, now = Date.now();
  if (d.tok) { const o = owed.get(d.tok), got = o ? o.v : 0; owed.delete(d.tok); d.price = "$" + fmt(got); record(d, got); return; }
  const went = d.item?.unitPrice ?? M.rev * (trainedOn(d.art)?.worth || 1) * (d.worth || 1);
  d.price = "$" + fmt(went);
  record(d, went);
  if (due.shown <= 0 || now - due.at < 450 || endingOpen) return;
  due.at = now;
  const vp = $("viewport"), r = vp.getBoundingClientRect(), el = document.createElement("div"), b = document.createElement("b");
  el.className = "vpop auto";
  b.textContent = "+$" + fmt(due.shown);
  due.shown = 0;
  el.appendChild(b);
  el.style.left = d.x - r.left + "px";
  el.style.top = d.y - r.top + "px";
  el.style.setProperty("--dx", Math.round((Math.random() - 0.5) * 50) + "px");
  vp.appendChild(el);
  setTimeout(() => el.remove(), 950);
});
// the keys: each buys something, and says so
const wire = (id, fn, then) => { $(id).onclick = () => { if (gains(fn)) { Sfx.buy(); if (then) then(); } }; };
wire("gpuA", () => buyGpu(lot()));
wire("gpuMax", () => buyGpu(Infinity, true));
wire("powerA", () => buyPower(lot()), () => mark("power"));
wire("powerMax", () => buyPower(Infinity, true), () => mark("power"));
wire("waterRefill", () => refillWater(), () => mark("water"));
$("expand").onclick = () => {
  const before = cap(), ex = $("expand");
  if (G.stage >= LAST) return;
  if (!canExpand()) { // not yet: it shakes its head (the key on it says how far off it is)
    ex.classList.remove("no"); void ex.offsetWidth; ex.classList.add("no");
    Sfx.no();
    return;
  }
  if (!gains(expand)) return;
  Sfx.big();
  takeover(STAGES[G.stage], before);
};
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
let layout = LAYOUTS[0], L = layout, INS = [0, 0, 0, 0];
function applyLayout() {
  const next = innerWidth < 1000 || $("viewport").classList.contains("no3d") ? "classic" : layout; // the stage needs room; small windows get the stacked one
  if (next === L && document.documentElement.dataset.layout === L) return; // a plain resize changes nothing
  L = next;
  document.documentElement.dataset.layout = L;
  hideNote();
}
function setLayout(name) {
  layout = LAYOUTS.includes(name) ? name : LAYOUTS[0];
  try { localStorage.setItem(SAVE_KEY + "-layout", layout); } catch (e) {}
  applyLayout();
}
// Tell the 3D view which part of its canvas the page leaves free, so the territory is framed there: clear of the
// column down the right (the next place and the upgrades), and of the keys and the news along the bottom once the
// floor is up. The page's own words that go with the world (its name, a surge, a takeover) are centred on the same spot.
const STRIP = 88; // the keys and the news along the bottom
function applyInsets(on) {
  const stage = L === "stage", root = document.documentElement;
  const side = stage && (on.ups || on.map); // (once the column down the right has come on, the world stays clear of it, whether or not there is anything in it just now)
  INS = stage ? [0, 84, side ? 316 : 0, on.floor ? STRIP : 0] : [0, 62, 0, 0];
  root.style.setProperty("--world-l", INS[0] + "px");
  root.style.setProperty("--world-r", INS[2] + "px");
  root.style.setProperty("--world-cx", stage ? Math.round((INS[0] + innerWidth - INS[2]) / 2) + "px" : "50%");
  root.style.setProperty("--title-cx", stage ? Math.round((INS[0] + innerWidth - INS[2]) / 2) + "px" : "50%");
  if (window.Scene3D) { Scene3D.insets(INS[0], INS[1], INS[2], INS[3]); Scene3D.lead(0); }
  // the sign for what to feed it comes up over the thing itself, on its pedestal, while the pointer is on it
  const card = $("feedCard"), pad = stage && window.Scene3D ? Scene3D.pad() : null, box = card.offsetParent;
  card.style.bottom = pad && box && pad.top > 0 ? Math.round(box.getBoundingClientRect().bottom - pad.top + 12) + "px" : "";
}
{ // the menu: the name of the game, the test-speed switch, sound, auto play (below), and the save
  const menu = $("menu"), btn = $("menuBtn"), snd = $("sound");
  const setMenu = (open) => { menu.classList.toggle("hidden", !open); btn.setAttribute("aria-expanded", open ? "true" : "false"); };
  btn.onclick = () => setMenu(menu.classList.contains("hidden"));
  document.addEventListener("pointerdown", (e) => { if (e.target.closest && !e.target.closest("#menu, #menuBtn")) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  snd.checked = Sfx.on;
  snd.onchange = () => { Sfx.set(snd.checked); if (snd.checked) Sfx.buy(); };
}
window.addEventListener("resize", applyLayout);
{
  const q = new URLSearchParams(location.search);
  let saved = null;
  try { saved = localStorage.getItem(SAVE_KEY + "-layout"); } catch (e) {}
  layout = LAYOUTS.includes(q.get("layout")) ? q.get("layout") : LAYOUTS.includes(saved) ? saved : LAYOUTS[0];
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
    const b = G.best; // the most valuable copy it ever sold
    if (b && b.pic) {
      $("bestPic").src = b.pic;
      set("bestName", b.name);
      set("bestStars", "\u2605".repeat(b.stars) + "\u2606".repeat(Math.max(0, 5 - b.stars)));
      set("bestMods", b.mods.map((id) => (MODS.find((m) => m.id === id) || {}).name).filter(Boolean).join(", "));
      set("bestSold", "Sold" + (b.shop ? " on " + b.shop : "") + " for $" + fmt(b.value) + "." + (b.by ? " Printed by " + b.by + "." : ""));
      show("endingBest", true);
    }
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
    mendPrinters();
    const fresh = q.has("unfed") && !G.stage; // (&unfed, at the laptop: as a new player finds it, with nothing bought and everything still to be shown)
    if (!fresh) { G.slots = Math.max(1, G.printers.length); G.seen = { all: true }; }
    recalc();
    if (!fresh) {
      G.gpus = Math.round(cap() * (parseFloat(q.get("fill")) || 0));
      G.power = q.has("nopower") ? 0 : q.has("short") ? Math.round(G.gpus * 0.6) : G.gpus; // (&short: not enough power)
      G.water = q.has("dry") ? 0 : tankCap();
      if (q.has("dry")) G.auto.water = false; // (and it stays dry)
      G.auto.gpu = G.auto.power = false; // hold the requested fill
      G.money = expandCost() * 0.4;
    }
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
{ // dev: ?tip=<upgrade id> shows what is said beside its card, ?demo clicks the world a few times
  const q = new URLSearchParams(location.search);
  if (q.has("tip")) setTimeout(() => { const b = projBtns[q.get("tip")]; if (b) showNote(projectById(q.get("tip")), b); }, 1200);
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

// ---------- auto play (a switch in the menu, for testing) ----------
// While it is on there is always more money than anything costs, and every upgrade is bought the moment
// it turns up (all but the last, which ends the game: that one is still yours to press). Feeding it, filling the
// place and moving on are left to you. It is off whenever the page loads, whatever it was set to last time;
// ?autoplay switches it on for that visit and suspends saves.
let autoPlay = false;
function autoStep() {
  if (!autoPlay || introOpen || endingOpen) return;
  G.money = 1e30; // (the dearest thing in the game is about 1e25)
  for (const p of visibleProjects()) if (!p.feed && !p.final) buyProject(p.id);
  update();
}
{
  const box = $("autoPlay"), q = new URLSearchParams(location.search);
  try { localStorage.removeItem(SAVE_KEY + "-autoplay"); } catch (e) {} // (it used to be remembered between visits)
  autoPlay = q.has("autoplay") && q.get("autoplay") !== "0";
  if (autoPlay) NOSAVE = true; // unlimited test funds must never reach an ordinary save
  box.parentElement.classList.toggle("hidden", !NOSAVE);
  box.checked = autoPlay;
  box.onchange = () => { autoPlay = box.checked; };
  setInterval(autoStep, 300);
}

let lastFrame = Date.now(), lastSave = Date.now(), nextTraining = Date.now() + 4500;
$("autoTrain").checked = !!G.auto.train;
$("menuBtn").classList.toggle("training", !!G.auto.train);
$("autoTrain").onchange = (e) => {
  G.auto.train = e.target.checked;
  $("menuBtn").classList.toggle("training", G.auto.train);
  nextTraining = Date.now() + 1500;
};
function trainNext(now) {
  if (!G.auto.train || !G.slots || M.fed < 2 || now < nextTraining || introOpen || endingOpen || G.ended ||
      document.hidden || Studio.active() || holding() || peeking() || G.bought.length || !$("menu").classList.contains("hidden")) return;
  const p = nextFeed();
  if (!p || !canBuyProject(p)) return;
  // Save for the box when a fresh model would outperform every blend.
  if (!roomFor(p) && G.slots < MAX_PRINTERS && !bestTarget(p, true) && G.money < projectCost(p) + slotCost()) return;
  feedNow("best");
}
setInterval(() => {
  const now = Date.now();
  const dt = Math.min(5, (now - lastFrame) / 1000);
  lastFrame = now;
  due.shown += tick(dt * SPEED);
  trainNext(now);
  for (const [tok, o] of owed) if (now - o.t > 9000) owed.delete(tok); // (a copy that never arrived: the tab was hidden)
  update();
  if (now - lastSave > 5000) { save(); lastSave = now; set("saveNote", NOSAVE ? "Dev view: not saving." : "Saved."); }
}, 100);
update();
