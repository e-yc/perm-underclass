// ---------- the page ----------
// Everything that is not the 3D view: the money and what it comes in at, the sign for what to feed it next, the keys
// that buy machines, the route to the next territory, the upgrades, the news, and the hand that points a new player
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
// A single tap on the first PC can add just a few cents per second.
const incomeText = value => "$" + (value < 1000 ? Number(value.toFixed(2)) : fmt(value));
const cashRate = value => incomeText(value) + "/s";
const copyDollars = value => "$" + (value < 1000 ? value.toFixed(2) : fmt(value));
const finishLabel = finish => finish.name + " +" + finish.points + "%";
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
    crew(kind, level) {
      const pitch = { power: 294, chips: 370, water: 440 }[kind] * (1 + level);
      note(kind === "water" ? "sine" : "triangle", pitch, pitch * 1.5, .12, .065);
    },
    buy() { note("square", 523, 523, 0.07, 0.03); note("square", 784, 784, 0.12, 0.03, 0.07); },
    clock() { note("sawtooth", 95, 440, 0.3, 0.035); [440, 659, 880].forEach((f, i) => note("triangle", f, f, 0.21, 0.06, .11 + i * .065)); },
    fill() { [330, 490, 660].forEach((f, i) => note("sine", f, f * 1.45, 0.13, 0.055, i * .055)); },
    feed() {
      note("square", 240, 95, .08, .035);
      for (let i = 0; i < 6; i++) note("sawtooth", 142 + 12 * (i % 2), 60, .082, .032, .11 + i * .059);
      note("triangle", 365, 740, .17, .04, .55);
    },
    match(quality = 1) {
      const tones = [523, 784, 1046, 1318, 1568, 1760, 2093, 2637, 3136, 3520, 3951, 4186, 4699];
      if (quality >= 4) note("sine", 262, 262, .66, .048);
      tones.slice(0, quality + 1).forEach((f, i) => {
        note("triangle", f, f, i === quality ? .36 : .18, .055 - .004 * i, i * .085);
      });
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
    ups: G.clicks >= 5 || G.slots > 0,
    floor: G.slots > 0,
    bay: systemReady("sources"),
    gpu: systemReady("chips"),
    map: G.slots > 0 && got("map", G.stage > 0 || G.gpus >= 4 || canExpand()),
    news: systemReady("news"),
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
let tickStage = -1, tickQuotes, tickRisk = "", flashTimer;
function tickerNotice(label, message) {
  if (!systemReady("news")) return;
  const flash = $("tickFlash"), tag = document.createElement("b");
  tag.textContent = label;
  clearTimeout(flashTimer);
  flash.getAnimations().forEach(a => a.cancel());
  flash.replaceChildren(tag, " " + message);
  flash.hidden = false;
  if (CALM) flash.parentElement.scrollLeft = 0;
  const distance = Math.max(0, flash.offsetWidth - flash.parentElement.clientWidth);
  const travel = CALM ? 0 : Math.round(distance * 1000 / 58);
  if (travel) flash.animate([{transform: "translateX(0)"}, {transform: "translateX(-" + distance + "px)"}],
    {delay: 1250, duration: travel, fill: "forwards"});
  flashTimer = setTimeout(() => { flash.hidden = true; }, 3700 + travel);
}
function updateQuotes() {
  if (!systemReady("market")) return;
  const m = Exchange.init();
  if (!m) return;
  const companies = Exchange.companies.filter(Exchange.listed);
  tickQuotes = m.next;
  for (const b of $("tickTrack").querySelectorAll(".mkt")) {
    const id = companies[Number(b.dataset.i) % companies.length].id, stock = m.stocks[id];
    const change = Number(Exchange.change(stock).toFixed(1));
    const [symbol, price, delta] = b.children;
    symbol.textContent = id;
    price.textContent = "$" + Exchange.current(stock).toFixed(2);
    delta.textContent = (change < 0 ? "▼ " : change > 0 ? "▲ " : "– ") + Math.abs(change).toFixed(1) + "%";
    b.classList.toggle("loss", change < 0);
    b.classList.toggle("flat", !change);
  }
}
function renderTicker() {
  const risk = SYSTEMS_LAB && G.power < G.gpus ? "power" : "";
  if (risk !== tickRisk) {
    tickRisk = risk;
    if (!risk) tickerNotice("Online", "Power restored. All chips are working.");
    else tickerNotice("Unplugged", "Connect " + fmt(G.gpus - G.power) + " kW to run all your chips.");
  }
  const edition = G.stage + "/" + systemReady("market");
  if (tickStage === edition) {
    if (G.market && tickQuotes !== G.market.next) updateQuotes();
    return;
  }
  tickStage = edition;
  const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const lines = [STAGES[G.stage].news, ...shuffle(NEWS[G.stage])].filter(Boolean);
  const track = $("tickTrack");
  track.replaceChildren();
  lines.forEach((line, i) => {
    const headline = document.createElement("span"), quote = document.createElement("span");
    headline.textContent = line;
    if (!systemReady("market")) { track.append(headline); return; }
    quote.className = "mkt";
    quote.dataset.i = i;
    quote.append(document.createElement("b"), document.createElement("span"), document.createElement("em"));
    track.append(headline, quote);
  });
  // Keep the second half identical, but never read the headlines twice to a screen reader.
  for (const item of [...track.children]) {
    const copy = item.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    track.append(copy);
  }
  updateQuotes();
  track.style.animation = "none";
  const width = track.scrollWidth;
  track.style.animation = "";
  track.style.animationDuration = Math.max(20, width / 2 / 57) + "s";
}

// ---------- stage encounters ----------
const SURGE_MS = 9000, OFFER_MS = 20000;
const surgeGap = () => (SPEED > 1 ? 16000 + Math.random() * 14000 : 50000 + Math.random() * 50000)
  * (systemReady("news") ? 1 : 2);
const eventButton = $("stageEvent");
let surge = null, offer = null, eventStage = -1, nextSurge = 0;
let previewEvent = false, previewSurge = false;

const eventReward = ms => SURGE_MULT + "× per click · " + Math.ceil(ms / 1000) + "s";
function eventLabel(def, active) {
  const prompt = active ? def.name : def.prompt;
  const reward = eventReward(SURGE_MS);
  set("eventAction", prompt);
  set("eventReward", reward);
  eventButton.setAttribute("aria-label", def.name + ". " + (active ? "Keep clicking" : prompt) + ". " + reward);
  set("eventStatus", eventButton.getAttribute("aria-label"));
  bar("surgeBar", 1);
}

function startSurge(now) {
  const { stage, def } = offer;
  offer = null;
  surge = { stage, end: now + SURGE_MS };
  BOOST = SURGE_MULT;
  eventLabel(def, true);
  tickerNotice(def.name, def.lore);
  set("feedTitle", "Clicks ×" + SURGE_MULT);
  $("feed").classList.add("surging");
  $("viewport").classList.add("surging");
  window.Scene3D?.eventHit(def.fx);
  Sfx.match(2);
}
function endSurge(now) {
  const changed = surge && surge.stage !== G.stage;
  surge = offer = null;
  eventButton.hidden = true;
  set("eventStatus", "");
  BOOST = 1;
  nextSurge = changed ? 0 : now + surgeGap();
  set("feedTitle", "Make a copy");
  $("feed").classList.remove("surging");
  $("viewport").classList.remove("surging");
}
function surgeTick(now) {
  if (G.stage !== eventStage) {
    eventStage = G.stage;
    nextSurge = 0;
    offer = null;
    eventButton.hidden = true; // a paid bonus can finish during the pullback
    set("eventStatus", "");
  }
  if (surge) {
    if (now >= surge.end || endingOpen) {
      endSurge(now);
    } else {
      const left = surge.end - now;
      bar("surgeBar", left / SURGE_MS);
      set("eventReward", eventReward(left));
    }
    return;
  }
  if (offer) {
    if (now >= offer.end || endingOpen) endSurge(now);
    else if (Number.isFinite(offer.end)) bar("surgeBar", (offer.end - now) / OFFER_MS);
    return;
  }
  if (endingOpen || document.hidden || !G.slots) return;
  if (!nextSurge) nextSurge = now + (SPEED > 1 ? 5500 : 10000);
  // Leave the first shipment and chip purchase uninterrupted. The first
  // desk encounter can help with the final stretch toward the Bedroom.
  if (!G.stage && G.gpus < cap() && !previewEvent && !previewSurge) return;
  if (now < nextSurge && !previewEvent && !previewSurge) return;
  const S = window.Scene3D;
  if (!S && !$("viewport").classList.contains("no3d")) return;
  if (Studio.active() || Phone.panel() || holding() || S?.blending() || !$("menu").classList.contains("hidden") ||
      !$("takeover").classList.contains("hidden") || (!previewEvent && !previewSurge && S?.arriving())) return;
  const def = SURGES[G.stage];
  offer = { stage: G.stage, def, end: previewEvent ? Infinity : now + OFFER_MS };
  eventButton.dataset.stage = G.stage;
  eventButton.hidden = false;
  if (previewSurge) startSurge(now);
  else {
    eventLabel(def, false);
    tickerNotice(def.name, def.prompt + " for " + SURGE_MULT + "× click income.");
    Sfx.ready();
  }
  previewEvent = previewSurge = false;
}

// The activation itself is exactly one boosted click. Clicking the prop
// again uses the normal copy path and never restarts the countdown.
eventButton.onclick = () => {
  const now = Date.now();
  if (endingOpen || holding() || eventButton.hidden || eventStage !== G.stage) return;
  if (offer && now < offer.end) startSurge(now);
  else if (surge && now < surge.end) window.Scene3D?.eventHit();
  else return;
  const r = eventButton.getBoundingClientRect();
  promptAt(r.left + r.width / 2, r.top + r.height / 2, false, null, r.width);
};

// ---------- buying buttons ----------
// One sensible lot (about 5% of the territory) and MAX.
const lot = () => Math.max(1, Math.ceil(cap() / 20));
const keyText = {};
function key(id, does, cost, gain = "") { // a key says what it does, then what it costs
  const k = [does, cost, gain].join("|");
  if (keyText[id] === k) return;
  keyText[id] = k;
  // The refill price can change between pointerdown and pointerup.
  // Keep both labels mounted so the press stays on the same key.
  const b = $(id);
  if (!b.firstElementChild) {
    for (const cls of ["k-do", "k-cost"]) {
      const label = document.createElement("span");
      label.className = cls;
      b.appendChild(label);
    }
  }
  if (b.firstElementChild.textContent !== does) b.firstElementChild.textContent = does;
  // Show the income change beside the price before the player buys.
  let note = b.querySelector("small");
  if (gain && !note) {
    note = document.createElement("small");
    b.lastElementChild.before(note);
  }
  if (note) {
    note.textContent = gain;
    note.hidden = !gain;
  }
  b.lastElementChild.textContent = cost;
  b.lastElementChild.hidden = !cost;
}
// The first key buys a normal batch, or the affordable part of it. Both
// keys quote the same combined chip + power cost charged by buyGpu.
const batchSize = max => Math.min(lot(), cap() - G.gpus, max || 1);
// Trim trailing zeroes to keep late-game counts legible on the same keys.
const compact = x => fmt(x).replace(/(\.\d*?)0+(?=[A-Z]|$)/, "$1").replace(/\.(?=[A-Z]|$)/, "");
const priceTag = price => "$" + compact(Math.ceil(price));
const machineRate = v => "+$" + (v > 0 && v < 10 ? Number(v.toFixed(2)) : compact(v)) + "/s";
const pointerHover = matchMedia("(hover: hover)");
// Each button keeps its own displayed quote, including the live Max count.
const chipOffers = Array.from($("chipAmounts").children, button => ({ chips: true, button, n: 0, cost: 0 }));

// Other treatments are only loaded in disposable ?stage= previews.
let previewChipOffer;
const chipPanel = Number(gameParams.get("chipPanel"));
if (!SYSTEMS_LAB && gameParams.has("stage") && Number.isInteger(chipPanel) && chipPanel >= 1 && chipPanel < 10) {
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "concepts/chips/panels.css?v=printer-speed";
  document.head.append(css);
  import("../concepts/chips/chip-offers.js?v=printer-speed").then(({paintOffer}) => {
    previewChipOffer = paintOffer;
    $("chipShop").replaceChildren($("chipBuy"));
    $("chipBuy").classList.add("proj");
    update();
  });
}

function renderChipPreview() {
  const offer = chipOffers[0], button = offer.button;
  const n = batchSize(maxInstall()), cost = n ? installCost(n) : 0;
  const total = (moneyRate() + Exchange.totals().income) * SPEED;
  const gain = gpuCopies(n) * copyPrice() * SPEED;
  Object.assign(offer, { n, cost, gain });
  previewChipOffer(button, chipPanel, {
    n, qty: compact(n), owned: compact(G.gpus), limit: compact(cap()), price: n ? priceTag(cost) : "Full", gain: incomeText(gain),
    perClick: incomeText(clickValue() * GPU_PCT * computeRate(n) / gpuBoost()),
    before: incomeText(total), after: incomeText(total + gain), seconds: gain ? cost / gain : 0,
    fill: G.gpus / cap(), next: (G.gpus + n) / cap(), last: G.stage === LAST,
  });
  updateOffer(button, cost, n > 0 && cost <= G.money);
}

function renderChipBuy() {
  if (previewChipOffer) return renderChipPreview();
  const owned = compact(G.gpus), limit = compact(cap()), left = cap() - G.gpus;
  const perChip = gpuCopies(1) * copyPrice() * SPEED;
  set("chipOwned", left && owned === limit ? compact(left) + (left === 1 ? " slot left" : " slots left")
    : owned + " / " + limit + " chips");
  set("chipAction", left ? "Buy chips" : G.stage < LAST ? "Expand to install more" : "Planet at capacity");
  set("chipGain", left ? "+" + cashRate(perChip) + " each" : "Full");

  chipOrders().forEach(({ n, cost, canBuy }, i) => {
    const offer = chipOffers[i], { button } = offer, max = button.id === "chipMax";
    const gain = n * perChip;
    Object.assign(offer, { n, cost, gain });
    const amount = max ? (n ? "Max " + compact(n) : "Max") : "+" + compact(n);
    const price = cost ? priceTag(cost) : "—";
    button.classList.toggle("long", amount.length > (max ? 7 : 4));
    if (button.firstElementChild.textContent !== amount) button.firstElementChild.textContent = amount;
    if (button.lastElementChild.textContent !== price) button.lastElementChild.textContent = price;
    button.toggleAttribute("disabled", !cost);
    const label = "Buy " + (max ? "max " : "") + n + (n === 1 ? " chip" : " chips");
    button.setAttribute("aria-label", cost ? label + " for " + price + ". Earn " + incomeText(gain) + " more per second."
      : max ? "Max unavailable" : label + ". Not enough chip slots.");
    updateOffer(button, cost, canBuy, i === 0);
  });
}

const utilityOffers = [
  {
    utility: "electricity", name: "Electricity", effect: "Chip speed",
    desc: "Each level adds " + UTILITIES.electricity.step * 100 + "% of base chip speed. New chips get the bonus too.",
  },
  {
    utility: "water", name: "Water cooling", effect: "Print price",
    desc: "Cooler printers make sharper prints. Every shop pays more per copy.",
  },
];
const chipSpeedText = bonus => (1 + bonus / 100).toFixed(1) + "×";
const printsText = rate => rate < 1000 ? String(Number(rate.toFixed(2))) : compact(rate);
function utilityExamples(kind, quote, current, next) {
  if (kind === "electricity") {
    const prints = copyRate() * SPEED;
    return [
      ["Chip speed", chipSpeedText(current), chipSpeedText(next)],
      ["Prints per sec", printsText(prints), printsText(prints + quote.extraCopies)],
    ];
  }
  const print = copyPrice(), click = clickValue();
  return [
    ["Average print", copyDollars(print), copyDollars(print + quote.perPrint)],
    ["Per click", copyDollars(click), copyDollars(click + quote.perClick)],
  ];
}

function renderUtilityBuys() {
  for (const offer of utilityOffers) {
    const kind = offer.utility, button = $(kind + "Buy");
    const quote = utilityQuote(kind);
    button.hidden = !quote;
    if (!quote) continue;
    const { level, gain, cost } = quote;
    const price = priceTag(cost), step = UTILITIES[kind].step * 100;
    const current = level * step, next = current + step;
    const change = (level ? "+" + current + "% → " : "") + "+" + next + "%";
    offer.cost = cost;
    offer.rows = utilityExamples(kind, quote, current, next);
    set(kind + "Change", change);
    $(kind + "Change").classList.toggle("long", next >= 100);
    set(kind + "Level", level ? "Lv " + level : "");
    set(kind + "Rate", "+" + cashRate(gain));
    set(kind + "Price", price);
    button.setAttribute("aria-label", "Upgrade " + offer.name + " to level " + (level + 1) + " for " + price +
      ". Earn " + incomeText(gain) + " more per second. " + offer.desc + " " + offer.effect +
      " bonus rises from " + current + "% to " + next + "%. " +
      offer.rows.map(([label, from, to]) => label + " from " + from + " to " + to + ".").join(" "));
    updateOffer(button, cost, G.money >= cost);
  }
}

// The same switches stay functional when comparing layouts or falling back to Rooms.
function placeAutomation(layout) {
  for (const k of ["Gpu", "Power", "Water"]) {
    const label = $("auto" + k + "Wrap");
    if (layout === "shop") $("shopSettings").append(label);
    else $("row" + k).querySelector(".machine-keys").before(label);
  }
}

// The rows stay put as each bonus expires. Read the same timers as the
// pins, so tapping either control keeps the other one in sync.
const boostRows = Array.from($("boostIncome")?.children || [], button => ({
  button, kind: button.dataset.boostSource, amount: button.querySelector("strong"),
}));
function renderBoostIncome() {
  const gains = boostIncome();
  for (const { button, kind, amount } of boostRows) {
    const value = gains[kind] ? "+" + copyDollars(gains[kind]) + "/s" : "+$0/s";
    if (amount.textContent !== value) amount.textContent = value;
    const level = crewLevel(kind);
    button.style.setProperty("--charge", level);
    button.classList.toggle("charged", level > 0);
  }
}

function renderMachines(chipSales) {
  const g = G.gpus, spare = cap() - g, max = maxInstall(), lotSize = batchSize(max);
  const active = G.clockLeft > 0, short = Math.max(0, g - G.power);
  const duration = fmt(CLOCK_SECONDS / SPEED) + "s";
  const level = G.water / tankCap(), cost = clockCost(), pct = 100 * cost / tankCap();
  const stage = STAGES[G.stage], clock = $("powerA");
  const layout = document.documentElement.dataset.buy, shop = layout === "shop";
  $("infra").classList.toggle("no-chips", !g);
  $("infra").classList.toggle("boosted", active);
  $("rowPower").classList.toggle("short", short > 0);
  bar("gpuBar", g / cap());
  let chipNote = g || chipSales ? machineRate(chipSales) : "Boost PCs & clicks";
  let preview = 0;
  $("rowGpu").title = "Each chip speeds up every printer and click. Power is included in the price.";
  for (const [id, n] of [["gpuA", lotSize], ["gpuMax", max]]) {
    const button = $(id), amount = compact(n);
    const action = (layout ? "Buy " + amount : "Install " + fmt(n)) + (n === 1 ? " chip" : " chips");
    const price = n ? priceTag(installCost(n)) : "";
    const benefit = machineRate(gpuCopies(n + short) * copyPrice() * SPEED);
    button.disabled = !n || !max;
    button.title = n ? action + " with power for " + price + " · " + benefit : "";
    if (button.title) button.setAttribute("aria-label", (id === "gpuMax" ? "Max. " : "") + button.title);
    else button.removeAttribute("aria-label");
    if (n && max && (button.matches(":focus-visible") || (pointerHover.matches && button.matches(":hover")))) {
      preview = n;
      chipNote = benefit + " more";
    }
    if (id === "gpuMax") {
      key(id, shop ? "Buy max" : "Max", price);
      show(id, shop ? max > lotSize : spare > lotSize);
    } else if (!n) {
      key(id, "Slots full", G.stage < LAST ? "Expand for more" : "Planet full");
    } else if (layout) {
      key(id, action, price, shop ? benefit.replace("/s", " per second") : benefit);
    } else {
      key(id, (n < 10 && innerWidth > 470 ? "Install +" : "+") + amount, price);
    }
  }
  set("gpuNote", chipNote);
  const monitor = $("rowGpu");
  monitor.classList.toggle("quoting", preview > 0);
  monitor.style.setProperty("--proposed", (100 * (g + preview) / cap()) + "%");
  set("gpuNow", compact(g));
  set("gpuLimit", preview ? " → " + compact(g + preview) : " / " + compact(cap()));
  $("gpuCount").classList.toggle("long", $("gpuCount").textContent.length > 9);

  // Old saves may have unpowered chips, even at the territory limit.
  $("rowPower").title = "Connected to " + stage.power + ". Each chip needs 1 kW. Overclock doubles chip output for " + duration + ".";
  set("powerHave", compact(G.power) + " kW");
  const ready = short ? powerEff() : active ? G.clockLeft / CLOCK_SECONDS : g ? Math.min(1, G.water / cost) : 0;
  bar("powerBar", ready);
  if (short) {
    const bill = bulkCost(POWER_BASE, G.power, short);
    set("powerNote", fmt(short) + " offline");
    key("powerA", "Connect", priceTag(bill));
    clock.disabled = G.money < bill;
  } else {
    set("powerNote", active ? machineRate(gpuCopies(poweredChips()) * copyPrice() * SPEED / 2) : "2× chips · " + duration);
    const wait = Math.ceil(refillWait(cost));
    const boostLabel = shop ? "Double chip output for " + duration : layout ? "Boost 2×" : "Overclock";
    key("powerA", active ? (shop ? "2× chip output" : "2× active") : boostLabel, active ? Math.ceil(G.clockLeft / SPEED) + "s left" :
      !g ? "Install chips" : wait > 0 ? "Ready in " + wait + "s" : Number(pct.toFixed(2)) + "% water");
    clock.disabled = !g || active || G.water < cost;
  }

  $("rowWater").title = "From " + stage.water + ". Overclocking uses water. Every world click restores " + (100 * WATER_PER_CLICK) + "% of the tank. It also refills over time.";
  set("waterNote", Math.floor(level * 100) + "%");
  $("waterBar").style.height = (100 * level) + "%";
  set("waterGain", "+" + fmt(100 * chargeRate() * SPEED) + "%/s");
  const rc = refillCost();
  $("waterRefill").disabled = !rc || G.money < rc;
  key("waterRefill", rc ? (shop ? "Refill" : "Fill now") : "Tank full", rc ? priceTag(rc) : shop ? "" : Math.floor(tankCap() / cost) + " boosts");
  $("rowWater").classList.toggle("full", !rc);

  if (layout) {
    bar("shopWaterBar", level);
    set("buyCount", compact(g) + (shop ? " of " : " / ") + compact(cap()) + " chips");
    set("buy-power", short ? Math.floor(100 * powerEff()) + "%" : duration);
    set("buy-water", $("waterNote").textContent);
  }
  for (const k of ["Gpu", "Power", "Water"]) {
    show("auto" + k + "Wrap", M["auto" + k]);
    $("auto" + k).checked = G.auto[k.toLowerCase()];
  }
}

// ---------- upgrades ----------
// A list down the side of the page, always in view: only what can be bought here and now (the next of each lane),
// cheapest first. Each card says what the thing is called, what it does and what it costs, and its price is green
// when that can be paid. A card that cannot be afforded says so when it is clicked. The joke about it comes up
// beside it while the pointer is on it, and for a moment when it is bought.
function fxText(p) {
  const f = p.fx, out = [];
  if (f.basketSize) return "Up to " + f.basketSize + " prints · Copy prices +" + Math.round((f.rev - 1) * 100) + "%";
  if (f.hand) out.push("Every click pays ×" + f.hand);
  if (f.compute) out.push("Chip output ×" + f.compute);
  if (f.rev) out.push("Every copy sells for ×" + f.rev);
  if (f.prompt) out.push("PCs and clicks make ×" + f.prompt + " as much");
  if (f.waterUse) out.push("Overclock uses " + Math.round((1 - f.waterUse) * 100) + "% less water");
  if (f.gpuCost) out.push("Chips cost " + Math.round((1 - f.gpuCost) * 100) + "% less");
  if (f.auto) out.push({ water: "Water refills twice as fast", gpu: "Auto-installs with 10% of sales", power: "Overclocks automatically" }[f.auto]);
  if (p.id === "intern") return "Auto-buy chips · Unlock Auto-train";
  if (p.id === "newsroom") return "Unlock news and halve the wait between events";
  if (p.id === "ipo") return "Unlock trading · Copy price ×1.6";
  if (p.final) out.push("The point of all this");
  return out.join(". ");
}
// What is on offer: what belongs to a part of the game that has started (an upgrade to chips means nothing before there is one).
function upShown(p) {
  if (!G.slots) return p.id === "hands" && G.clicks >= 5;
  if (G.stage === 1 && M.fed < 2 && (p.stage === 1 || p.id === "essays")) return false;
  if (p.lane === "compute") return G.gpus > 0 || G.stage > 0;
  if (p.id === "ram") return G.gpus >= 3 || G.stage > 0;
  if (p.id === "essays") return M.fed > 1 || G.stage > 0;
  return true;
}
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
  const p = noteFor, repeatable = p.chips || p.utility;
  const cost = repeatable ? p.cost : projectCost(p);
  const affordable = repeatable ? cost <= G.money : G.projects[p.id] || canBuyProject(p);
  const left = affordable || p.purchased ? "" : p.final && G.gpus < cap() ? "Fill the planet with chips first" : "$" + fmt(Math.max(0, cost - G.money)) + " more to go";
  let { name, desc } = p;
  if (p.chips) {
    const slots = cap() - G.gpus;
    if (p.cost) {
      const perClick = clickValue() * GPU_PCT * computeRate(p.n) / gpuBoost();
      name = "Buy " + compact(p.n) + (p.n === 1 ? " chip" : " chips") + " for " + priceTag(p.cost);
      desc = "Faster printers earn you " + incomeText(p.gain) + " more per second and " + incomeText(perClick) + " more per click.";
    } else if (slots && p.n) {
      name = compact(slots) + (slots === 1 ? " chip slot left" : " chip slots left");
      desc = "Choose a smaller amount or use Max to buy as many as fit your budget and space.";
    } else if (slots) {
      name = "Max buys what you can afford";
      desc = "The next chip costs " + priceTag(installCost(1)) + ".";
    } else {
      name = "All chip slots filled";
      desc = G.stage < LAST ? "Take over " + STAGES[G.stage + 1].name + " to make room for more chips." : "The planet is full.";
    }
  }
  if (p.utility) {
    for (const [label, from, to] of p.rows) {
      desc += '<span class="utility-example ' + p.utility + '">' + label + '<span>' + from +
        ' → <strong>' + to + '</strong></span></span>';
    }
  }
  const html = "<b>" + name + "</b>" + desc + "<i>" + left + "</i>";
  if ($("note").innerHTML !== html) $("note").innerHTML = html;
}
function placeNote(r) { // beside the card (or over it, where the page is one column), and all of it on the screen
  const n = $("note");
  n.classList.remove("hidden");
  const w = n.offsetWidth || 236, h = n.offsetHeight || 80;
  const utility = noteFor?.utility;
  const anchor = utility ? $("utilityBuys").getBoundingClientRect()
    : noteFor?.chips ? $("chipBuy").getBoundingClientRect() : r;
  const x = L === "stage" ? anchor.left - w - 14 : r.left;
  const y = L === "stage" ? (utility ? Math.max(54, r.top - h - 60) : r.top) : r.top - h - 10;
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
function boughtNote(p, r) { // Hold the completed purchase even if the card disappears or its next price changes.
  noteFor = p; noteCard = null; noteUntil = Date.now() + (p.purchased ? 2200 : 3800);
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
function explainShortfall(p, b) {
  b.classList.remove("no"); void b.offsetWidth; b.classList.add("no");
  Sfx.no();
  showNote(p, b, 2200);
}
function buyUpgrade(p, b, e) {
  const r = b.getBoundingClientRect();
  if (!canBuyProject(p)) return explainShortfall(p, b);
  const cost = projectCost(p);
  if (!gains(() => buyProject(p.id))) return;
  if (p.id === "newsroom" && !offer && !surge) {
    const now = Date.now();
    if (nextSurge > now) nextSurge = now + (nextSurge - now) / 2;
  }
  Sfx.buy();
  stillAt = e && e.clientX != null ? { x: e.clientX, y: e.clientY } : null;
  if (!G.slots && L === "classic") hideNote(); // Keep the balance visible while saving for the PC.
  else boughtNote(p, r);
  // The next upgrade has already taken the card's place. Attach the
  // purchased chip to its receipt until the first stack arrives.
  const receipt = Studio.active() ? null : rectOf($("note"));
  const x = receipt ? (L === "stage" ? receipt.left - 16 : receipt.right + 16) : r.left + r.width/2;
  const y = receipt ? receipt.top + 22 : r.top + r.height/2;
  purchaseCash("upgrade", { x, y }, cost);
  if (!p.final) {
    if (p.id === "ipo") {
      updateQuotes();
      tickerNotice("Market", "Trading is open · FEED shares go public");
    } else tickerNotice("Upgrade", p.name + " · " + fxText(p));
    if (!CALM && !Studio.active()) {
      const chip = document.createElement("div");
      chip.className = "upgrade-chip";
      if (p.fx.basketSize) chip.classList.add("basket-glyph");
      else chip.textContent = p.lane === "hand" ? "☝" : (LANES.find(l => l.id === p.lane)?.glyph || "↑");
      document.body.append(chip);
      const slot = document.querySelector('#equipment [data-projects~="' + p.id + '"]');
      if (L === "stage") slot?.scrollIntoView({ block: "nearest" });
      const socket = slot?.getBoundingClientRect();
      const end = socket && socket.top >= 0 && socket.bottom <= innerHeight
        ? { x: socket.left + socket.width / 2, y: socket.top + socket.height / 2 } : centreAt();
      if (end && chip.animate) {
        const anim = chip.animate([
          { transform: `translate(${x}px, ${y}px)` },
          { transform: `translate(${(x + end.x)/2}px, ${Math.min(y,end.y)-50}px) scale(1.35)` },
          { transform: `translate(${end.x}px, ${end.y}px) scale(.55)`, opacity: 0 },
        ], { delay: PURCHASE_FLIGHT_MS, duration: 610, fill: "backwards", easing: "ease-in-out" });
        anim.onfinish = () => chip.remove();
      } else chip.remove();
    }
  }
  if (p.final) ending();
}
function attachUpgradeNote(b, p) {
  b.onmouseenter = b.onmousemove = e => pointAt(p, b, e);
  b.onfocus = () => { if (b.matches(":focus-visible")) showNote(p, b); };
  b.onmouseleave = b.onblur = leaveNote;
}
function updateOffer(b, cost, can, notify = true) {
  const wasLocked = b.getAttribute("aria-disabled") === "true";
  b.classList.toggle("poor", !can && cost > 0);
  b.setAttribute("aria-disabled", can ? "false" : "true");
  if (!can && cost) b.style.setProperty("--p", Math.min(1, G.money / cost).toFixed(3));
  if (can && wasLocked && notify) {
    b.classList.remove("ping"); void b.offsetWidth; b.classList.add("ping");
    Sfx.ready();
  }
}
// One scroll area includes Printer speed, utilities and one-time upgrades.
const upgradeList = $("colUp");
function syncUpgradeFade() {
  const overflow = upgradeList.scrollHeight - upgradeList.clientHeight;
  const scrollable = overflow > 1 && getComputedStyle(upgradeList).overflowY === "auto";
  upgradeList.classList.toggle("scroll-fade", scrollable);
  if (!scrollable) return;
  const above = Math.max(0, Math.min(overflow, Math.round(upgradeList.scrollTop)));
  upgradeList.style.setProperty("--fade-top", Math.min(18, above) + "px");
  upgradeList.style.setProperty("--fade-bottom", Math.min(40, upgradeList.clientHeight * .4, (overflow - above) * 2) + "px");
}
upgradeList.addEventListener("scroll", () => {
  syncUpgradeFade();
  if (noteCard && !noteCard.matches(":focus-visible")) hideNote();
}, { passive: true });
// The list can change height even when its scroll viewport stays the same.
const upgradeResize = new ResizeObserver(syncUpgradeFade);
for (const el of [upgradeList, $("chipShop"), $("utilityBuys"), $("projects")]) upgradeResize.observe(el);
let projKey = null, projBtns = {};
function renderProjects(on) {
  const pcOffer = !G.slots && G.clicks > 0 && (G.projects.hands || G.earned >= 22);
  show("firstPC", pcOffer);
  if (pcOffer) {
    $("firstPC").querySelector(".cost").textContent = priceTag(slotCost());
    updateOffer($("firstPC"), slotCost(), canBuySlot());
  }
  const chips = !SYSTEMS_LAB && on.gpu;
  show("chipShop", chips);
  if (chips) renderChipBuy();
  const utilities = chips && utilitiesUnlocked() && (systemReady("electricity") || systemReady("water"));
  show("utilityBuys", utilities);
  if (utilities) renderUtilityBuys();
  const vis = upgrades(), key = vis.map((p) => p.id).join(","), box = $("projects");
  if (key !== projKey) {
    projKey = key;
    box.innerHTML = "";
    projBtns = {};
    for (const p of vis) {
      const b = document.createElement("button"), lane = LANES.find((l) => l.id === p.lane);
      b.type = "button";
      b.className = "proj" + (p.final ? " final" : "");
      const glyph = p.fx.basketSize ? " basket-glyph" : p.lane === "hand" ? " hand" : "";
      b.innerHTML = '<i class="pj-g' + glyph + '">' + (p.final ? "★" : glyph ? "" : lane?.glyph || "") + "</i><b>" + p.name + "</b>" +
        '<span class="cost">$' + fmt(projectCost(p)) + '</span><span class="fx">' + fxText(p) + "</span>";
      b.onclick = (e) => buyUpgrade(p, b, e);
      attachUpgradeNote(b, p);
      box.appendChild(b);
      projBtns[p.id] = b;
    }
    if (!vis.length && SYSTEMS_LAB) {
      const e = document.createElement("div");
      e.className = "empty";
      e.textContent = G.ended ? "There is nothing left to buy." : "Nothing more to buy here. Move somewhere bigger.";
      box.appendChild(e);
    }
  }
  for (const p of vis) updateOffer(projBtns[p.id], projectCost(p), canBuyProject(p));
  show("projects", vis.length || SYSTEMS_LAB);
  show("colUp", chips || pcOffer || (on.ups && (vis.length > 0 || SYSTEMS_LAB)));
  tendNote();
}

// ---------- territory ----------
const territory = $("territory"), stageInfo = $("stageInfo"), stageRoute = $("stageRoute");

// Keep the title's hit area over the entire preview. Moving from the name
// to the destination shouldn't dismiss it or turn a tap into a purchase.
function previewRoute(open) {
  if (stageInfo.disabled || stageInfo.hidden) return;
  stageRoute.hidden = !open;
  if (open) renderSavings();
  stageInfo.setAttribute("aria-expanded", String(open));
  if (open) stageInfo.setAttribute("aria-describedby", "routeProgress");
  else stageInfo.removeAttribute("aria-describedby");
}
territory.addEventListener("pointerenter", e => {
  if (e.pointerType === "mouse" && !Phone.enabled()) previewRoute(true);
});
territory.addEventListener("pointerleave", e => {
  if (e.pointerType === "mouse") previewRoute(false);
});
stageInfo.onclick = e => previewRoute((e.pointerType === "mouse" && !Phone.enabled()) || stageRoute.hidden);
stageInfo.onblur = () => previewRoute(false);
document.addEventListener("pointerdown", e => {
  if (!stageRoute.hidden && !territory.contains(e.target)) previewRoute(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") previewRoute(false);
});

function renderDots() {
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

// Both the active stage marker and the route use spendable cash. Buying
// something else can take progress back down, even after reaching the goal.
function renderSavings() {
  const price = G.stage < LAST ? expandCost() : 0;
  const fraction = price ? Math.max(0, Math.min(1, G.money / price)) : 1;
  territory.style.setProperty("--funded", String(Math.floor(fraction * 1000) / 1000));
  if (stageRoute.hidden || stageInfo.hidden) return;
  set("exPct", Math.floor(100 * fraction) + "%");
  set("routeLeft", priceTag(Math.max(0, price - G.money)) + " left");
}

const stageSprite = index => "assets/stage-route.svg#stage-" + index;
let routeStage = -1;
function renderTerritory(unlocked) {
  const here = STAGES[G.stage], next = STAGES[G.stage + 1];
  const disabled = !unlocked || !next, ready = unlocked && canExpand();
  const changed = routeStage !== G.stage;
  const pct = planetPct();
  set("planetPct", Phone.enabled() && G.gpus && parseFloat(pct) < .01 ? "<0.01%" : pct);
  if (changed) {
    routeStage = G.stage;
    set("stageName", here.name.replace(" (Next Door)", ""));
    $("stageIcon").setAttribute("href", stageSprite(G.stage));
    renderDots();
    if (next) {
      const price = priceTag(expandCost());
      const from = compact(here.cap), to = compact(next.cap);
      const action = "Take over " + (next.takeoverName || CLICK_NAMES[G.stage + 1]);
      set("routeHere", here.routeName || here.name);
      set("exTitle", next.routeName || next.name);
      $("routeFrom").setAttribute("href", stageSprite(G.stage));
      $("routeTo").setAttribute("href", stageSprite(G.stage + 1));
      $("takeoverIcon").setAttribute("href", stageSprite(G.stage + 1));
      set("routeCost", price);
      set("takeoverName", action);
      set("exMoney", price);
      set("limitNow", from);
      set("limitNext", to);
      $("expand").setAttribute("aria-label", action + " for " + price + ". Chip limit increases from " + from + " to " + to + ".");
    }
  }
  if (changed || stageInfo.disabled !== disabled || stageInfo.hidden !== ready) {
    const wasReady = stageInfo.hidden;
    stageInfo.disabled = disabled;
    stageInfo.hidden = ready;
    stageInfo.setAttribute("aria-expanded", "false");
    stageInfo.removeAttribute("aria-describedby");
    if (!disabled) stageInfo.setAttribute("aria-label", here.name + ". Show progress to " + next.name);
    else stageInfo.removeAttribute("aria-label");
    stageRoute.hidden = !ready;
    $("routeProgress").hidden = ready;
    $("expand").hidden = !ready;
    territory.classList.toggle("can", ready);
    if (ready && !wasReady) Sfx.ready();
  }
  if (unlocked) renderSavings();
}

// ---------- main refresh ----------
function update() {
  surgeTick(Date.now());
  eventButton.disabled = holding();
  const d = demand(), on = shows(), S = window.Scene3D, root = document.documentElement;
  const g = G.gpus, c = cap();
  S?.rookie(G.stage || G.slots ? "done" : M.fed ? "printing" : "waiting");
  renderDesk();
  show("statClick", G.clicks || G.slots);
  show("trainOption", systemReady("autoTrain"));

  // the money, and what it comes in at: by itself, and for each click
  set("money", "$" + fmt(G.money));
  set("pocketMoney", $("money").textContent);
  // The counter shows just printer sales. Only the HUD includes dividends.
  const sales = moneyRate() * SPEED, gpu = gpuCopies() * SPEED, gpuSales = gpu * copyPrice(), boost = printerBoost();
  set("perSec", incomeText(sales + Exchange.totals().income * SPEED));
  set("perClick", incomeText(clickValue()));
  show("statSec", G.slots > 0); // (nothing comes in by itself until there is a PC)
  if (SYSTEMS_LAB) {
    const running = G.clockLeft > 0 && root.dataset.buy !== "shop";
    set("effNote", G.power < g ? (g - G.power === 1 ? "1 chip needs power" : fmt(g - G.power) + " chips need power") :
      running ? "2× chip output · " + Math.ceil(G.clockLeft / SPEED) + "s" : "");
    $("effNote").classList.toggle("running", running);
  }
  set("feedSub", !G.slots && !G.clicks ? "" : "+" + incomeText(clickValue()) + " a click");
  if (G.slots && !surge) { set("feedTitle", "Make a copy"); $("feed").disabled = false; }
  if (S) {
    S.equipment(G.projects, G.auto);
    S.floor(on.floor); S.bay(on.bay);
    // the printers and everything each has been given; the PCs standing empty; and the next PC, if there is one to buy
    // (none is on offer while there is nothing here to put in one)
    const pc = slotCost(), next = nextFeed(), shop = on.bay && G.slots < MAX_PRINTERS && spareSlots() < 1 && next && next.stage <= G.stage ? { label: G.money >= pc ? "Buy $" + fmt(pc) : "$" + fmt(pc), state: G.money >= pc ? "ready" : "locked" } : null;
    S.line(M.printers.map((q) => ({
      id: q.id, items: q.items.map((it) => it.feed.art), rate: q.rate, name: q.name, ver: q.ver,
      discovery: q.monitor,
    })), spareSlots(), shop);
    S.flow(copyRate() * SPEED, {
      stage: G.stage, chips: g, electricity: G.utilities.electricity, water: G.utilities.water,
      basketSize: M.basketSize,
      total: G.slots ? cashRate(sales) : "",
      base: cashRate(sales / boost),
      bonus: gpuSales > 0 ? cashRate(gpuSales) : "",
      cashScale: Math.max(sales, 2 * copyPrice()),
      boost,
    });
    S.hands(handLooks());
  }
  renderFeed(on);

  // what is on the page yet (see shows)
  if (SYSTEMS_LAB) {
    const showBoosts = on.gpu && root.dataset.buy === "shop";
    show("boostIncome", showBoosts);
    if (showBoosts) renderBoostIncome();
    show("infra", on.gpu);
    if (on.gpu) renderMachines(gpuSales);
    CrewFloor.refresh(on.gpu && !root.hasAttribute("data-in-world"), CALM);
  } else {
    show("internOption", M.autoGpu);
    $("autoInstall").checked = G.auto.gpu;
  }
  root.classList.toggle("early", !on.map);
  root.classList.toggle("quiet", !on.news);

  // the world
  renderTerritory(on.map);
  // The scene shows how much of the NEW ground is converted; the old territory is already inside it, full. The towers of
  // the last place replace all of that, so there the fill is the fraction of the Earth that the page gives above.
  const base = G.stage > 0 && G.stage < LAST ? STAGES[G.stage - 1].cap : 0;
  if (S) S.update(G.stage, (g - base) / (c - base), powerEff() < 1 ? "dim" : "", !!surge);
  if (S) S.utilities(g > 0 ? powerEff() : 0, G.water / tankCap(), G.clockLeft > 0); // what is built for power, and how full the water stands

  if (L !== "classic" && $("viewport").classList.contains("no3d")) applyLayout();
  renderProjects(on);
  Phone.refresh(on);
  applyInsets(on);
  renderCue();
  // the laptop's face shows the AI's biggest problem
  if (S) S.heroMood(!G.slots ? (M.fed ? "idle" : "hungry") : surge ? "surge" : { feed: "hungry", water: "hot", waterlow: "thirsty", power: "dim", gpu: "want", space: "cramped", final: "final" }[d] || "idle");
  root.classList.toggle("novice", G.stage < 2); // the hardware explanations fade out once learned

  if (on.news) renderTicker();
  Studio.update(on);
  document.title = (d === "idle" || !on.gpu ? "" : BANNERS[d] + " · ") + "Datacenter Clicker";
}

// ---------- pointing things out ----------
// One thing at a time: a hand, and a few words, at the next thing worth doing. Click the laptop; buy a second hand;
// buy a PC; drag a source to a PC; buy a chip; move somewhere bigger. Each goes away for good once
// it has been done. Only the first of these that applies is shown.
const holding = () => !!window.Scene3D?.holding();
const peeking = () => document.documentElement.classList.contains("peeking");  // ...or the pointer is on it, and its sign is up
const rectOf = (el) => { const r = el && el.getBoundingClientRect(); return r && r.width ? r : null; };
// Where the hand's fingertip goes for something on the page: just above the middle of it, pointing down...
const above = (el) => { const r = rectOf(el); return r ? { x: r.left + r.width / 2, y: r.top - 5, el } : null; };
// ...or just to the left of it, pointing right, level with the middle of it (or of `row`, the part of it that matters).
// (In one column there is no room beside anything: from above.)
const beside = (el, row) => {
  const r = rectOf(el), m = rectOf(row) || r, list = r && el.closest("#colUp"), box = list && list.getBoundingClientRect();
  if (box && (m.top + m.height / 2 < box.top || m.top + m.height / 2 > box.bottom)) return null; // (scrolled out of its list: there is nothing there to point at)
  return !r ? null : L === "stage" ? { x: r.left - 7, y: m.top + m.height / 2, side: "left", el } : { x: r.left + r.width / 2, y: r.top - 5, el };
};
// ...and for a key along the bottom, the words go beside the hand, not above it: up there is the floor, and whatever is
// standing on it would look like what the words were about.
const onKey = (el) => {
  // The chip row already shows the price and effect. Only point to it
  // when the player needs to scroll to reach it.
  const at = above(el);
  if (at && (!SYSTEMS_LAB || document.documentElement.dataset.buy === "shop") && at.y >= 4 && at.y <= innerHeight - 8) return null;
  if (at) at.low = true;
  return at;
};
const clickSpot = (S) => { // what there is to click: the laptop, while that is the whole place; after that the middle of wherever this is
  const at = G.stage ? null : S.laptop(), c = S.centre();
  if (at || !(c.w > 0)) return at;
  const wide = L === "stage", top = $("viewport").getBoundingClientRect().top;
  return { x: c.x, y: Math.max(top + INS[1] + (wide ? 112 : 124), c.y - Math.min(110, c.h * 0.25)) };
};
let missHint = 0, misses = 0;
// say: what it says, with the hand on the thing. far: what it says instead when the thing is off the page, where "this"
// and "here" would mean nothing. edge: on the one-column page it is only said from the edge, while the thing is off the
// page (the next place calls loudly enough itself when it is in sight, and there the hand's words would cover the money).
const CUES = [
  { id: "rookie", always: true, when: () => !G.slots && !M.fed, at: S => {
    const a = S.cardPoint();
    return a && { x: a.x, y: a.y - a.h * .49 };
  }, say: () => "Feed this card to the laptop" },
  { id: "print", always: true, when: () => !G.slots && M.fed && !G.clicks && !G.listing,
    at: clickSpot, say: () => Phone.enabled() ? "Tap the laptop to print a copy" : "Click the laptop to print a copy" },
  { id: "miss", always: true, when: () => M.fed && !G.listing && Date.now() < missHint, at: clickSpot, say: () => (Phone.enabled() ? "Tap " : "Click ") + CLICK_NAMES[G.stage] },
  { id: "expand", always: true, edge: true, when: () => L === "classic" && !stageRoute.hidden && canExpand(), at: () => above($("expand")),
    say: () => "You can move to " + STAGES[G.stage + 1].name },
  { id: "click", when: () => !G.slots && G.clicks > 0 && G.clicks < 4, at: clickSpot, say: () => Phone.enabled() ? "Tap again to print and sell" : "Click again to print and sell" },
  { id: "hands", when: () => !G.slots && !G.projects.hands && canBuyProject(projectById("hands")), at: () => beside(projBtns.hands),
    say: () => "Buy this. Every click pays double.", far: () => "An upgrade: every click pays double" },
  { id: "pc", when: () => !G.slots && canBuySlot(), at: () => beside($("firstPC")), say: () => "Let a PC do the clicking" },
  { id: "auto", info: 6000, when: () => $("shred").hidden && G.slots > 0 && !seen("auto") && M.printers.length > 0, at: (S) => S.where(M.printers[0].id), say: () => "Your PC prints and ships cards for you" },
  { id: "item", when: () => G.slots && !seen("placed") && !peeking() && !window.Scene3D?.arriving() && !$("shred").hidden && !$("shred").disabled,
    at: S => { const a = S.pad(); return { x: a.x, y: a.top - 6 }; },
    say: () => "Drag this onto a PC" },
  { id: "gpu", when: () => systemReady("chips") && !G.gpus && !G.stage && G.money >= installCost(1),
    at: () => Phone.enabled() ? above($("dockChips")) : SYSTEMS_LAB ? onKey($("gpuA")) : beside($("chipShop"), $("chipBuy")),
    say: () => "Buy a chip to speed up every printer." },
  { id: "next", info: 8000, edge: true, when: () => !seen("next") && seen("map") && stageRoute.hidden && G.stage < LAST, at: () => beside(stageInfo),
    say: () => "Check the cost of the next place" },
  { id: "power", when: () => SYSTEMS_LAB && !seen("power") && G.power < G.gpus && !$("powerA").disabled, at: () => onKey($("powerA")), say: () => "Plug the remaining chips back in" },
  { id: "clock", info: 6000, when: () => SYSTEMS_LAB && !seen("clock") && G.gpus && G.power >= G.gpus && !$("powerA").disabled, at: () => onKey($("powerA")), say: () => "Spend water to double chip output. Clicks refill the tank." },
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
  if (S && !S.blending() && !Studio.active() && !Phone.panel() && !endingOpen && !offer && !surge && !$("modelSlip").classList.contains("active") && !holding()) {
    for (const q of CUES) {
      if ((G.seen.all && !q.always) || !q.when()) continue;
      at = q.at(S);
      if (at) { cue = q; break; }
    }
  }
  // The first find is right under the water pin. Let the player read
  // the machine label before pointing to the find again.
  if (cue?.id === "collect" && document.documentElement.dataset.buy === "dock" && document.querySelector("#world-systems:not([hidden]) .boost-tag:not([hidden])")) cue = null;
  if (cue && cue.info) { // (nothing to do about this one: it is said for a few seconds)
    if (!cueSince[cue.id]) cueSince[cue.id] = Date.now();
    if (Date.now() - cueSince[cue.id] > cue.info) mark(cue.id);
  }
  if (cue && noteFor && (at.side === "left" || at.el?.closest("#colUp"))) cue = null; // (what that upgrade is has come up beside it, where this would be)
  el.classList.toggle("hidden", !cue);
  if (!cue) { cueId = ""; cueEl = null; return; }
  const words = $("coachText"), left = at.side === "left", scrolls = L !== "stage";
  // Off the page, further down (or back up): the hand has nothing to point at, so the words wait at that edge with an
  // arrow that way, and pressing them goes there. (A page that does not scroll has no such place.)
  let far = !scrolls ? "" : at.y > innerHeight - 8 ? "down" : at.y < 4 ? "up" : "", low = false, flip = false, z = null, y = at.y;
  if (cue.edge && scrolls && !far) { el.classList.add("hidden"); cueId = ""; cueEl = null; return; }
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
// The same card moves from the desk to the laptop, then to the first buyer.
// The sale is explicit once. Later clicks fulfill repeat orders immediately.
function renderDesk() {
  const desk = !G.stage && !G.slots;
  show("deskStory", desk);
  if ($("viewport").classList.contains("no3d")) {
    const flat = $("flatDesk");
    if (!M.fed && !flat.querySelector("canvas")) flat.appendChild(Art.make("card", 0, 96));
    if (M.fed) flat.querySelector("canvas")?.remove();
    flat.disabled = !!G.listing;
    if (flat.dataset.stage !== String(G.stage)) {
      flat.dataset.stage = G.stage;
      flat.querySelector("use").setAttribute("href", stageSprite(G.stage));
    }
  }
  if (!desk) {
    $("scene").setAttribute("aria-label", "Make a copy. Press Space.");
    return;
  }
  const pending = !!G.listing, sold = G.clicks > 0;
  show("deskOrder", pending || sold);
  show("deskSale", pending);
  if (pending || sold) {
    if (!$("deskCard").firstChild) $("deskCard").appendChild(Art.make("card", 0, 56));
    set("orderTitle", pending ? "Your first copy" : "Sold on eBuy");
    set("orderDetail", pending ? "Grandpa’s rookie card" : G.clicks === 1 ? "1 order filled" : fmt(G.clicks) + " orders filled");
    if (pending) set("deskSale", "Sell on eBuy · " + incomeText(G.listing.price));
  }
  set("deskNarration", !M.fed ? "Grandpa said this baseball card would pay for college." :
    pending ? "It’s a terrible copy. Someone wants it anyway." :
    !sold ? "Your laptop learned one thing. Baseball." :
    G.clicks < 5 ? "They want more. A lot more." : "");
  const action = !M.fed ? "Feed Grandpa’s baseball card to the laptop" :
    pending ? "Sell the first copy" : sold ? "Print and sell a card" : "Print a copy";
  $("scene").setAttribute("aria-label", action + ". Press Space.");
  set("feedTitle", action);
  $("feed").disabled = pending;
}
function rookieFed() {
  if (!feedRookieCard()) return;
  Sfx.feed();
  save();
  update();
}
window.addEventListener("rookiefed", rookieFed);
$("deskSale").onclick = () => {
  const r = $("deskSale").getBoundingClientRect();
  const v = sellRookie();
  if (!v) return;
  const x = r.left + r.width/2, y = r.top;
  save();
  update();
  coins(x, y, 3, false);
  numberAt(x, y, "+" + incomeText(v), "", "", 0);
  bump();
  Sfx.buy();
};
$("flatDesk").onclick = () => $("feed").click();
$("feed").onclick = () => {
  if (!G.slots) {
    const r = $("viewport").getBoundingClientRect();
    promptAt(r.left + r.width/2, r.top + r.height/2);
    return;
  }
  const c = centreAt();
  if (c && c.w > 0) { promptAt(c.x, c.y); return; } // as if you had clicked the middle of the place
  const item = printerItem(someFed().feed.art);
  const value = handCopy(null, item.quality ? item.x : 1);
  earn(value);
  pop(value);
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
function numberAt(cx, cy, text, said, cls, waterGain = 0) {
  const vp = $("viewport"), r = vp.getBoundingClientRect(), el = document.createElement("div");
  el.className = "vpop" + (cls ? " " + cls : "");
  if (text) { const b = document.createElement("b"); b.textContent = text; el.appendChild(b); }
  if (said) { const sp = document.createElement("span"); sp.textContent = said; el.appendChild(sp); }
  else if (waterGain > 0) {
    const drop = document.createElement("span");
    drop.className = "cooling-credit";
    drop.textContent = waterGain < WATER_PER_CLICK - 1e-6 ? "Tank full" : "+" + (100 * WATER_PER_CLICK) + "% water";
    el.appendChild(drop);
  }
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
// A click pays immediately. Keep its price for the receipt until the
// print reaches the counter or the animation times out in a hidden tab.
let owedN = 0;
const owed = new Map(); // token -> { v, t }
function ship(v) {
  owed.set(++owedN, { v, t: Date.now() });
  return owedN;
}
// What a copy of this thing has come out as: one of its wrong names, a quality out of five, and now and then
// something extra (see rollItem). The scene asks for one of these each time a printer makes a copy on its own.
const trainedOn = (art) => M.printers.find((q) => q.items.some((it) => it.feed.art === art));
// A valid print can carry its own finish without a training cash bonus.
const blendName = (b) => b.product?.name || b.source.name;
const blendArt = (b) => b.product?.art || b.source.feed.art;
function blendNote(b) {
  if (!b.product) {
    if (!b.creation) return "Adds a source only";
    const other = M.printers.find(q => Recipes.get(q.monitor, b.source.feed.art));
    const hint = other ? "Try " + other.name + " " + other.ver : "No combo";
    return hint + " · Keeps " + b.partner.name;
  }
  if (b.bonus) return b.partner.name + " · " + perSec(b.bonus) + " bonus";
  if (b.creation) return b.partner.name + " → Quality " + Recipes.quality(b.product.art);
  const { rarity, finish } = Recipes.profile(b.product.art);
  return rarity + " · " + finish.name + " +" + finish.points + "%";
}
function itemFor(art, sample = false) {
  const p = FEEDS.find((q) => q.feed.art === art) || someFed();
  const names = p ? p.feed.titles : [""];
  return rollItem(names[Math.floor(Math.random() * names.length)], sample);
}
function featuredPrint(q, sample = false) {
  return comboPrint(q, q.featured, true, sample);
}
// Resolve the actual pair before pricing a click. A belt slot and parcel
// receive the very same finished copy, even if the PC changes in transit.
function printerItem(art) {
  const q = trainedOn(art);
  if (q?.featured) return featuredPrint(q);
  if (q?.blends.length && Math.random() < MATCH_CHANCE) {
    const blend = q.blends[Math.floor(Math.random() * q.blends.length)];
    return comboPrint(q, blend.product.art, false);
  }
  if (q?.items.length >= 2) {
    const eligible = printMix(q, art).filter(other => other !== art);
    if (eligible.length) {
      const other = eligible[Math.floor(Math.random() * eligible.length)];
      const item = comboPrint(q, Recipes.get(art, other).art, false);
      item.mix = [art, other];
      return item;
    }
  }
  const item = itemFor(art);
  item.mix = [art];
  item.unitPrice = unitRevenue() * (q?.baseWorth || 1) * item.x;
  return item;
}
let heat = 0, heatAt = 0; // 0..1: how fast you have been clicking. Everything gets a little bigger with it.
let wordsAt = 0;          // when words last appeared, so fast clicking does not bury the place in captions
// A click at page position (cx, cy): on the territory, or on part of the line. It makes a copy of something it has
// eaten, and that is paid for on the spot: the number goes up, and says by how much right where you clicked. The copy
// pops out there too. Clicking a PC selects that model. A world click also shows the helper hands.
// pressed: the scene already squashed under the cursor.
function promptAt(cx, cy, pressed, art, eventWidth = 0) {
  if (endingOpen) return;
  const now = Date.now(), S = window.Scene3D;
  if (surge && now >= surge.end) endSurge(now);
  if (!M.fed) {
    if (S) S.feedRookie();
    else if ($("viewport").classList.contains("no3d")) rookieFed();
    return;
  }
  if (G.listing) { flash("deskSale"); return; }
  if (!G.slots) {
    const point = S?.laptopPoint();
    if (point) { cx = point.x; cy = point.y; }
    if (printRookie()) {
      save();
      update();
      S?.copy(cx, cy, "card", 0, false, printerItem("card"));
      S?.thump(cx, cy, .35, !!pressed);
      Sfx.click(.35);
      return;
    }
  }
  heat = Math.min(1, heat * Math.exp(-(now - heatAt) / 800) + 0.13);
  heatAt = now;
  // this copy: which thing it is a copy of, and what it came out as
  const thing = (art && FEEDS.find((p) => p.feed.art === art && G.projects[p.id])) || someFed();
  const printer = art && trainedOn(art), item = printerItem(thing.feed.art);
  const prevWater = G.water;
  const v = handCopy(printer, item.quality ? item.x : 1);
  item.paid = v;
  item.clickBase = clickValue(); // keep the comparison fixed while the print travels
  if (G.water > prevWater && !CALM) flash("waterNote");
  earn(v);
  // every fourth click comes with words: the place reacting, or what this particular copy is called
  let said = "";
  if (!eventWidth && G.slots && promptN % 4 === 3 && now - wordsAt > 900) {
    wordsAt = now;
    said = promptN % 8 === 3 ? react() : "“" + item.name + "”";
  }
  promptN++;
  // Leave the visitor and its countdown visible even during rapid taps.
  if (eventWidth) {
    const side = cx < innerWidth / 2 ? 1 : -1;
    const offset = eventWidth / 2 + (innerWidth < 500 ? 68 : 98);
    const x = Math.max(70, Math.min(innerWidth - 70, cx + side * offset));
    numberAt(x, cy + 30, "+" + incomeText(v), "", "gold event-pay");
  } else numberAt(cx, cy, "+" + incomeText(v), said, surge ? "gold" : "", (G.water - prevWater) / tankCap());
  let sent = false;
  if (S) {
    const tok = ship(v);
    // Emit one representative print under the model, clear of its face.
    const copies = art || eventWidth ? 1 : 1 + handLooks().length;
    sent = S.copy(cx, cy + eventWidth * .68, thing.feed.art, tok, !!surge, item, copies);
    if (!sent) owed.delete(tok);
    S.thump(cx, cy, heat, !!pressed);
    S.pulse(0.3 + 0.4 * heat);
  }
  if (!sent) {
    const order = !G.slots && rectOf($("deskOrder"));
    if (order) coins(order.left + order.width/2, order.top, 1, false);
    else coins(cx, cy, surge ? 3 : 1, !!surge);
  }
  Sfx.click(heat);
  update();
}

// ---------- the data shredder ----------
// Only dropping on a valid destination commits a purchase.
function dropSource(art, id, pose) {
  if (!id || nextFeed()?.feed.art !== art || Studio.active()) return false;
  return feedNow(id, pose);
}
function cancelTraining() {
  nextTraining = Date.now() + 4500;
  focusPrinter(null);
}

// The same slip previews the result while aiming and stamps the first sample.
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
      icons.append(Studio.icon(a, result ? 35 : 39, true));
    });
    if (result) icons.append(part("i", "→"), Studio.icon(result, 48, true));
    el.className = "model-slip active " + mode + (match ? " match" : "");
    el.replaceChildren(head, icons, part("strong", label), part("small", detail));
  }
  positionSlip(x, y);
}
function positionSlip(x, y) {
  const el = $("modelSlip");
  // The receipt from the last PC can cover the next find, especially on
  // phones. Keep the rate visible and unfold the details after touchdown.
  el.classList.toggle("compact", el.classList.contains("trained") && Scene3D.arriving());
  const clear = Math.min(x + 92, 210); // leave the shredder clear and the tip over its PC
  const center = Math.round(Math.max(124, Math.min(innerWidth - 124, Math.max(clear, x))));
  el.style.left = center + "px";
  const tight = Phone.enabled() && (innerHeight <= 540 || y < 201);
  el.classList.toggle("tight", tight);
  el.style.top = Math.round(Math.max(tight ? 86 : 157, y)) + "px";
  el.style.setProperty("--tip", Math.round(x - center) + "px");
}
function focusPrinter(id, mode, x, y) {
  if (Date.now() < slipUntil && !endingOpen && !holding()) {
    const at = Scene3D.where(trainedId);
    if (at) positionSlip(at.x, at.y - 26);
    return;
  }
  if (mode === "box" || mode === "empty") {
    const p = nextFeed();
    if (!p) return;
    const value = perSec(gainNew(p)), buy = mode === "box";
    const plan = trainingPlan(p, buy ? "box" : "new");
    if (!plan) return;
    const label = buy ? "PC + source · $" + fmt(plan.total) : "Train empty PC";
    const note = plan.allowed ? p.name : "Need $" + fmt(plan.total - G.money) + " more";
    modelSlip(mode + p.id + value + note, x, y, nextModel(), value, label, note, [p.feed.art], null, "aim", false);
    return;
  }
  const q = id && M.printers.find((it) => it.id === id);
  if (!q || endingOpen || y < 0 || y > innerHeight) {
    if (slipKey) { $("modelSlip").className = "model-slip"; slipKey = ""; }
    return;
  }
  const name = q.name + " " + q.ver;
  if (mode === "aim") {
    const p = nextFeed();
    if (!p) return;
    const b = placementQuote(p, q), value = perSec(b.gain);
    modelSlip("aim" + id + p.id + q.monitor + value, x, y, nextVersion(q), value, blendName(b), blendNote(b),
      b.product ? [b.partnerArt, p.feed.art] : [p.feed.art], b.product?.art, "aim", b.bonus);
  } else {
    const n = q.items.length, dollars = "$" + fmt(q.rate * q.worth * perWorth() * SPEED) + "/s";
    const latest = q.blends.at(-1), feature = PRINT_BY_ART.get(q.featured);
    const price = copyDollars(q.worth * unitRevenue()) + " avg/copy";
    const label = feature ? feature.name : n + (n === 1 ? " source" : " sources") + " · " + price;
    const profile = Recipes.profile(q.featured);
    const visible = PRINT_BY_ART.get(q.monitor)?.name || q.items.at(-1).name;
    const detail = feature ? profile.rarity + " · " + finishLabel(profile.finish) + " · " + price
      : latest?.product?.art === q.monitor && q.blends.length > 1 ? visible + " + " + (q.blends.length - 1) + " more" : visible;
    modelSlip("read" + name + dollars + q.featured, x, y, name, dollars, label, detail,
      q.items.map((it) => it.feed.art), null, "read", !!latest && !feature);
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
    b?.product ? blendName(b) : b ? "Source added" : "New model", b?.bonus ? perSec(b.gain - b.bonus) + " base  " + perSec(b.bonus) + " match"
      : b?.product ? blendNote(b) : b?.creation ? "Keeps " + b.partner.name : p.name,
    b?.product ? [b.partnerArt, p.feed.art] : [p.feed.art], b?.product?.art, b?.product ? "loaded" : "trained", b?.bonus);
}
let feedKey = null, couldFeed = false;
const perSec = (v) => "+$" + fmt(v * perWorth() * SPEED) + "/s";                                    // Project the change in dollars per real second.
// A territory unlock reveals the find. Collecting it loads the hopper for free.
function renderFeed(on) {
  const p = on.bay ? nextFeed() : null, here = !!p && p.stage <= G.stage, card = $("feedCard"), S = window.Scene3D;
  const world = here && !atScanner(p), loaded = here && !world;
  const button = $("shred"), pc = $("feedPC"), pay = $("feedMeter");
  button.hidden = !S || !loaded || S.blending();
  pc.hidden = !loaded || L !== "classic";
  const mine = here && !world ? printersFor(p) : [], room = here && roomFor(p), more = G.slots < MAX_PRINTERS;
  show("feedCard", on.bay && (here || L === "stage" || Phone.enabled()));
  set("smartLine", "Smartness " + M.fed + ":");
  set("smartIs", smartLabel()); // roughly how smart that makes it
  const key = [L, p?.id, M.fed, here, world, !!S, mine.length, room, G.slots].join(":");
  if (key !== feedKey) { // something else is on offer now, or it has just eaten
    feedKey = key;
    const art = $("feedArt"), fed = $("feedFed");
    art.innerHTML = ""; fed.innerHTML = "";
    if (p) art.appendChild(Art.make(p.feed.art, 0, 56));
    art.classList.toggle("mystery", !!p && !here); // the next thing is somewhere you do not own yet: just its shadow
    for (const q of fedList()) { const c = Art.make(q.feed.art, 0, 16); c.title = q.name; fed.appendChild(c); }
    set("feedName", !p ? "It has eaten everything" : here ? p.name : "Nothing left to feed it here");
    set("feedFx", !p || !here ? "" : world ? "Collecting automatically…"
      : "Drag the source onto a PC.");
    set("feedDesc", !p ? "There is nothing left on Earth to feed it." : world ? "Look " + p.feed.found + "." : here
      ? "Found " + p.feed.found + ". " + p.desc
      : "The next thing it wants is somewhere in " + STAGES[p.stage].name + ".");
    // Stacked layouts can train directly from the card, even without WebGL.
    // Default to an owned PC. Buying hardware always takes an explicit choice.
    if (!pc.hidden) {
      pc.dataset.source = p.id;
      pc.replaceChildren(...mine.map(q => new Option(q.name, q.id)));
      if (room || more) pc.add(new Option("", room ? "new" : "box"));
      pc.value = bestTarget(p, room)?.id || "new";
    }
  }
  show("feedMeter", here && !world);
  // A drag takes precedence over the inline selection.
  const aimed = loaded && S?.aimed();
  const plan = loaded && trainingPlan(p, aimed || (!pc.hidden && pc.value) || bestTarget(p, room)?.id || "new");
  const can = loaded && canBuyProject(p), cost = plan?.sourceCost || 0, owned = loaded && isBought(p);
  if (plan) {
    const amount = pc.hidden ? cost : plan.total;
    const action = pc.hidden ? "Training" : plan.pcCost ? "Buy PC + shred" : "Shred";
    set("feedPrice", G.money < amount ? "$" + fmt(G.money) + " of $" + fmt(amount)
      : action + " · " + (amount ? "$" + fmt(amount) : "Free"));
    bar("feedBar", amount ? G.money / amount : 1);
  }
  pay.disabled = pc.hidden || !plan?.allowed || holding() || !!S?.blending();
  card.classList.toggle("ready", pc.hidden ? can : !pay.disabled);
  if (can && !couldFeed && on.bay) Sfx.ready();
  couldFeed = can;
  let where = null;
  if (loaded) {
    const boxed = more && !room;
    if (plan) {
      const { to, total, pcCost, allowed } = plan;
      const blend = to && placementQuote(p, to);
      const name = to ? to.name : pcCost ? "Buy PC" : "Empty PC";
      const gain = perSec(blend ? blend.gain : gainNew(p));
      const action = !can ? "Cost" : aimed ? (allowed ? "Drop" : "Need") : holding() ? "Pick a PC" : "Drag";
      // Only a drop aimed at the crate includes new hardware on the shredder.
      const amount = !aimed ? cost : allowed ? total : total - G.money;
      const price = action + (holding() && !aimed ? "" : amount ? " · $" + fmt(amount) : " · Free");
      button.disabled = !can;
      set("shredSource", p.name.replace(/^Your /, ""));
      set("shredPC", aimed ? "→ " + (pcCost ? "New PC" : name) : "");
      set("shredPrice", price);
      const description = holding() ? "Cancel moving " + p.name : "Pick up " + p.name + " to train a PC for " + (cost ? "$" + fmt(cost) : "free");
      if (button.getAttribute("aria-label") !== description) button.setAttribute("aria-label", description);
      set("feedFx", pc.hidden ? name + " " + gain + (blend?.product ? (blend.bonus ? " · ★ " : " · ") + blendName(blend) : "") + ". Drag the source onto a PC."
        : blend ? blendName(blend) + " · " + blendNote(blend) : "New model · " + nextModel());
    } else button.hidden = true;
    const fresh = { id: room ? "new" : "box", name: room ? "Empty PC" : "Buy PC", short: perSec(gainNew(p)) };
    where = { fresh: room ? fresh : null, box: boxed ? fresh : null,
      into: Object.fromEntries(mine.map(q => {
        const b = placementQuote(p, q);
        return [q.id, { id: q.id, name: q.name, short: (b.bonus ? "★ " : "") + perSec(b.gain), match: !!b.bonus }];
      })) };
    if (!pc.hidden) for (const option of pc.options) {
      const dest = where.into[option.value] || fresh;
      const text = dest.name + " · " + dest.short;
      if (option.text !== text) option.text = text;
    }
  }
  if (!S) return;
  S.offer(p ? p.feed.art : null, !here ? "mystery" : world ? "world" : !can ? "locked" : owned ? "owned" : "ready",
    !here && p ? "In " + STAGES[p.stage].name : "", where,
    { name: here ? p.name : "", part: loaded && cost ? G.money / cost : 0 });
}
// Free pickup runs independently of the paid auto-train setting. Wait for
// the scene module on startup so the first find can fly from its landmark.
function collectNext() {
  if (!systemReady("sources") || G.scanned || endingOpen || G.ended || document.hidden) return;
  const S = window.Scene3D;
  if (S ? !S.pickupReady() : document.readyState !== "complete" && !$("viewport").classList.contains("no3d")) return;
  const p = nextFeed();
  if (p && collectSource(p.feed.art)) save();
}
function scanSource(art) {
  if (!systemReady("sources") || endingOpen || Studio.active() || !collectSource(art)) return;
  misses = 0;
  missHint = 0;
  const p = nextFeed();
  slipUntil = 0;
  tickerNotice("Shredder", "Drag " + p.name + " onto a PC, or tap the source and then a PC.");
  Sfx.ready();
  update();
  save();
}
window.addEventListener("sourcecollect", e => scanSource(e.detail.art));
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
// One commit path for drops, the inline picker and automatic training.
function feedNow(into, drop) {
  const p = nextFeed(), S = window.Scene3D, plan = trainingPlan(p, into);
  if (!plan?.allowed || endingOpen || S?.blending()) return false;
  const { to, sourceCost, pcCost } = plan, blend = to && placementQuote(p, to);
  const box = pcCost && S?.shop();
  if (!gains(() => (!pcCost || buySlot()) && buyProject(p.id, to?.id))) return false;
  if (sourceCost) purchaseCash("shredder", mouthAt(), sourceCost);
  if (pcCost) printerPayment(pcCost, box);
  lastFed = p;
  nextTraining = Date.now() + 4500;
  mark("placed");
  Sfx.feed();
  const trained = trainedOn(p.feed.art), next = nextFeed();
  tickerNotice(blend?.bonus ? "Match" : "Training",
    (blend?.product ? trained.name + " makes " + blendName(blend) : trained.name + " learns " + p.name) +
    " · " + perSec(blend ? blend.gain : gainNew(p)) + (blend?.bonus ? " including " + perSec(blend.bonus) + " bonus" : "") +
    (next && next.stage <= G.stage ? " · Next up, " + next.name : ""));
  if (S) {
    if (!to) S.gulp();
    const printer = trained;
    const sample = printer.featured ? featuredPrint(printer, true)
      : blend?.product ? comboPrint(printer, blend.product.art, false, true) : itemFor(p.feed.art, true);
    sample.unitPrice ??= unitRevenue() * printer.baseWorth * sample.x;
    sample.mix = [p.feed.art];
    sample.by = printer.name + " " + printer.ver;
    sample.showcase = !!blend?.bonus;
    const profile = Recipes.profile(sample.print);
    slipUntil = 0;
    focusPrinter(null);
    const receipt = () => { if (lastFed === p && !endingOpen) showTraining(printer, blend, p); };
    const reveal = () => {
      const animated = blend?.product && S.blend(printer.id, {
        partner: blend.partnerArt, source: p.feed.art, product: sample.print,
        name: sample.name, rarity: sample.rarity, color: profile.color, finish: sample.finish,
        quality: profile.quality, finishColor: profile.finish.color,
        value: copyDollars(sample.unitPrice), modifier: finishLabel(profile.finish),
        chime: () => Sfx.match(profile.quality), landed: receipt,
      });
      if (!animated) {
        if (sample.showcase) Sfx.match(profile.quality);
        receipt();
      }
    };
    if (!S.shred(printer.id, p.feed.art, reveal, drop)) reveal();
    S.sample(p.feed.art, sample);
  }
  update();
  return true;
}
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
// It has something to say about the food on the shredder ("feed me."). Not while a new player is still being shown round.
window.addEventListener("laptopsays", (e) => {
  const lines = BEGS[e.detail.why];
  if (lines && !endingOpen && seen("placed")) laptopSays(lines[Math.floor(Math.random() * lines.length)]);
});
window.addEventListener("feedhint", (e) => {                          // it cannot be afforded yet, or there is no PC for it, or an empty PC was clicked with nothing to put in it
  const why = e.detail && e.detail.why;
  if (why === "nopc") { laptopSays("it needs a PC."); if (window.Scene3D) Scene3D.noSlot(); }
  if (why !== "slot") Sfx.no();
  nudgeFeed();
});
// Clicking the box alone buys hardware without training if it can be
// afforded. (e.detail: where, on the page.) Answers in e.detail.ok. The first PC of all takes over what the laptop has
// been copying by hand, and starts printing it.
$("firstPC").onclick = () => {
  const r = $("firstPC").getBoundingClientRect();
  window.dispatchEvent(new CustomEvent("slotbuy", { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 } }));
};
window.addEventListener("slotbuy", (e) => {
  const cost = slotCost(), first = !G.slots, S = window.Scene3D;
  if (endingOpen) return;
  if (!gains(buySlot)) { if (S) S.noSlot(); Sfx.no(); return; }
  e.detail.ok = true;
  Sfx.buy();
  printerPayment(cost, e.detail);
  if (first && S) S.gulp();
  save();
});
$("feedPC").onchange = () => renderFeed(shows());
$("feedMeter").onclick = () => {
  if (holding()) return;
  if (systemReady("sources")) {
    const pc = $("feedPC");
    if (pc.hidden || pc.dataset.source !== nextFeed()?.id || !feedNow(pc.value)) return;
    Phone.close();
    save();
    if (window.Scene3D) $("viewport").scrollIntoView({ block: "start" });
  }
};

// On stacked layouts the main balance can be below the machine controls.
// Mirror it in the viewport only while it would be out of sight.
const pocket = $("pocketMoney");
new IntersectionObserver(([entry]) => {
  pocket.hidden = entry.intersectionRatio >= .6;
}, { threshold: .6 }).observe($("money"));

// Each row is a turn rendered from the payment mesh in tools/buyers/cash.py.
// Slide the shared sheet behind a one-frame window as the payment flies.
const cashSheet = new Image();
if (!CALM) cashSheet.src = "assets/cash.webp";
const stageCash = import("./stage-cash.js");
const cashRows = { bill: 0, stack: 1, bag: 2, gold: 3 };
const PURCHASE_FLIGHT_MS = 510;
const outgoing = new Set();
function flyCash(kind, x, y, path, { duration, delay = 0, bill, onArrival, purchase, host = document.body }) {
  let cash;
  if (cashSheet.complete && cashSheet.naturalWidth) {
    cash = document.createElement("span");
    const sheet = cashSheet.cloneNode();
    sheet.style.top = -100*cashRows[kind] + "%";
    cash.append(sheet);
    sheet.animate([{ transform: "translateX(0)" }, { transform: "translateX(-100%)" }],
      { duration, delay, easing: "steps(20, end)" });
  } else if (bill) {
    cash = document.createElement("canvas");
    cash.width = bill.width;
    cash.height = bill.height;
    cash.getContext("2d").drawImage(bill, 0, 0);
  } else {
    cash = document.createElement("i"); // Banded note while the sheet loads.
  }
  cash.className = "sale-cash";
  if (purchase) {
    cash.classList.add("purchase-cash", purchase + "-cash");
    cash.dataset.purchase = purchase;
  }
  cash.dataset.kind = kind;
  cash.setAttribute("aria-hidden", "true");
  cash.style.left = x + "px";
  cash.style.top = y + "px";
  host.append(cash);
  const flight = cash.animate(path, { duration, delay, fill: "both" });
  const remove = () => { outgoing.delete(cancel); cash.remove(); };
  const cancel = () => { flight.cancel(); remove(); };
  if (purchase) outgoing.add(cancel);
  flight.onfinish = () => { remove(); onArrival?.(); };
  flight.oncancel = remove;
}

// The new PC can change the spacing of the entire row. Wait for layout
// so the cash lands on its screen, even after choosing a PC in the card.
function printerPayment(cost, box) {
  const index = G.slots - 1, stage = G.stage;
  requestAnimationFrame(() => purchaseCash("printer", window.Scene3D?.printerScreen(index) || box, cost, stage));
}

// Visual feedback only. Each purchase has already been charged once.
function showDebit(purchase) {
  const desk = Studio.active() && purchase === "upgrade";
  const host = desk ? $("studio") : document.body;
  const balance = desk ? $("deskCash") : pocket.offsetWidth ? pocket : $("money");
  if (!balance.animate || document.hidden) return;
  const rect = balance.getBoundingClientRect();
  // A phone can be scrolled down to Upgrades with both balances above
  // the viewport. Bring the cash in at the edge in that case.
  const shopEdge = purchase === "hardware" && L === "stage" && document.documentElement.dataset.buy === "shop"
    ? $("infra").getBoundingClientRect().right : 0;
  const x0 = shopEdge ? rect.right - 12 : rect.width ? rect.left + Math.min(96, rect.width*.6) : innerWidth - 48;
  const y0 = rect.width ? Math.max(0, Math.min(innerHeight, rect.top + rect.height/2)) : host.getBoundingClientRect().top + 24;
  const peak = { color: desk || L === "classic" || document.documentElement.classList.contains("globe") ? "#ff9668" : "#bb451c" };
  if (!CALM) peak.transform = "scale(.94)";
  balance.animate([{}, { ...peak, offset: .22 }, {}], { duration: 340, easing: "ease-out" });
  if (!CALM) return { balance, host, shopEdge, x0, y0 };
}

async function purchaseCash(purchase, at, cost, stage = G.stage) {
  if (!at || !(cost > 0)) return;
  const from = showDebit(purchase);
  if (!from) return;
  const { balance, host, shopEdge, x0, y0 } = from;

  // Compare the price with the balance just before purchase. Even the
  // largest purchase has a fixed upper bound on simultaneous pieces.
  const share = cost / (G.money + cost);
  const bundle = (await stageCash).purchaseBundle(stage, share, L === "classic");
  // Retire the oldest purchases first without interrupting shipping payments.
  while (outgoing.size + bundle.length > 24) {
    const cancelOldest = outgoing.values().next().value;
    cancelOldest();
  }
  const dx = at.x - x0, dy = at.y - y0, distance = Math.max(1, Math.hypot(dx, dy));
  const shredder = purchase === "shredder";
  const stagger = Math.min(34, 390 / (bundle.length - 1));
  const spread = shredder ? Math.min(112, Math.abs(dy)*.31) : Math.min(116, distance*.31);
  const lanes = [1, .73, 1.26, .88, 1.13, .67, 1.31, .95];
  bundle.forEach((kind, i) => {
    const lane = lanes[i % lanes.length];
    // Fan out perpendicular to the direction of travel, keeping the
    // middle of the curve clear of the top of the window.
    const bend = spread * (lane - .36);
    const towardCenter = x0 + at.x < innerWidth ? 1 : -1;
    const bowX = towardCenter * Math.min(Math.abs(dy)/distance * bend, innerWidth/4 - 12);
    const bowY = Math.min(Math.abs(dx)/distance * bend, Math.max(0, (y0 + at.y)/4 - 43));
    const scale = (L === "classic" ? .8 : 1) * (kind === "gold" ? 1.65 : kind === "bill" ? 1.2 : 1.45);
    const path = [];
    for (let j = 0; j <= 16; j++) {
      const u = j/16, t = u*u*(3-2*u), arc = 4*u*(1-u);
      // Aim the last bills into the hopper.
      let across = dx*t + (shredder ? spread*(lane - (balance === pocket ? 1 : 0))*arc*(1.1-t*t) : bowX*4*t*(1-t));
      // Swing around the live rates on the way down to the left-hand shop.
      if (shopEdge) across += (shopEdge + (lane - .75)*42 - x0 - across) * Math.sin(Math.PI*u);
      const rise = dy*t - (shredder ? 0 : bowY*4*t*(1-t));
      const size = scale * Math.min(1, .25 + 4*u, .16 + 4*(1-u));
      const tilt = (i % 2 ? 1 : -1) * (kind === "bill" ? 23 : 12) * arc;
      path.push({ transform: `translate(${across}px,${rise}px) rotate(${tilt}deg) scale(${size})`,
        opacity: Math.min(1, u*12, (1-u)*14) });
    }
    flyCash(kind, x0, y0, path, { duration: PURCHASE_FLIGHT_MS, delay: i*stagger, purchase, host });
  });
}

// One balance pulse per handoff. Clicks and the production clock have
// already credited the cash, including any copies beyond the sample.
window.addEventListener("buyerpaid", ({ detail }) => {
  if (detail.automatic) mark("firstShipment");
  const { x, y, value, bill, cashBundle, payout } = detail;
  const premium = payout === "gold";
  if (!(value > 0) || document.hidden || endingOpen || Studio.active() ||
      y < 0 || y > innerHeight || !$("menu").classList.contains("hidden")) return;
  const target = pocket.offsetWidth ? pocket : $("money");
  const dest = target.getBoundingClientRect();
  const tx = dest.left + Math.min(dest.width/2, 48), ty = dest.top + dest.height/2;
  if (ty < 0 || ty > innerHeight || !target.animate) return;
  const glow = () => {
    const dark = target === pocket || document.documentElement.classList.contains("globe") ||
      document.documentElement.dataset.layout === "classic";
    const peak = { color: dark ? "#63ffad" : "#07854b" };
    if (premium) peak.color = dark ? "#ffdc56" : "#aa5700";
    if (!CALM) peak.transform = premium ? "scale(1.09)" : "scale(1.055)";
    target.animate([{}, { ...peak, offset: .24 }, {}], { duration: premium ? 330 : 250, easing: "ease-out" });
  };
  // Keep shipping payments visible at the balance while a training reveal
  // occupies the flight path between the counter and the player's cash.
  if (CALM || window.Scene3D?.blending()) { glow(); return; }
  const dx = tx - x, dy = ty - y;
  const bend = Math.min(86, Math.abs(dy)*.13);
  const lift = Math.min(132, Math.abs(dx)*.13, Math.abs(dy)*.23);
  // Payment follows dispatch. The notes and coins fan out from the
  // counter, then all converge on the same balance.
  const count = L === "classic" ? Math.ceil(cashBundle.length * .6) : cashBundle.length;
  const n = cashSheet.complete && cashSheet.naturalWidth ? count : 1;
  const distance = Math.max(1, Math.hypot(dx, dy));
  const spread = Math.min(36, distance * .06);
  for (let i = 0; i < n; i++) {
    const kind = cashBundle[i], path = [];
    const lane = (i % 2 ? 1 : -1) * Math.ceil(i/2) * spread;
    for (let j = 0; j <= 20; j++) {
      const u = j/20, t = u*u*(3-2*u), arc = 4*t*(1-t);
      const across = dx*t - arc*(bend + lane*dy/distance);
      const rise = dy*t + arc*(lift + lane*dx/distance) - 48*(1-t)*Math.min(1, u*6);
      const size = .5 + (i ? .83 : premium ? 1.48 : 1.3)*Math.min(1, 6*u, 4*(1-u));
      const tilt = kind === "bill" ? -12*Math.sin(u*8) : (i % 2 ? -12 : 8)*arc;
      path.push({ transform: `translate(${across}px,${rise}px) rotate(${tilt}deg) scale(${size})`,
        opacity: Math.min(i ? u*12 : 1, (1-u)*8) });
    }
    flyCash(kind, x, y, path, { duration: premium ? 655 : 570, delay: i*34, bill, onArrival: i === 0 ? glow : null });
  }
});

// Before the floor opens, clicks pay at the pointer.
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
window.addEventListener("aiprompt", (e) => { misses = 0; promptAt(e.detail.x, e.detail.y, e.detail.pressed, e.detail.art); });
window.addEventListener("worldmiss", () => { if (++misses >= 2) { misses = 0; missHint = Date.now() + 4000; update(); } }); // clicked the sky twice: the hand says what to click
document.addEventListener("keydown", (e) => {
  if (Studio.active() || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; // holding a key down is not clicking
  const t = e.target, onControl = t && /^(BUTTON|INPUT|A|TEXTAREA|SELECT)$/.test(t.tagName || "");
  if (e.code === "Space" && !onControl) {
    e.preventDefault();
    if (G.listing) { $("deskSale").click(); return; }
    const c = centreAt(), r = $("viewport").getBoundingClientRect();
    if (c && c.w > 0) promptAt(c.x, c.y);
    else promptAt(r.left + r.width / 2, r.top + r.height / 2);
  }
});

// Clicks and automatic sales were already paid in promptAt and tick.
// The most valuable copy it has ever sold is kept, picture and all, for the end (see ending).
function record(d, value) {
  if (!d.item || !d.item.name || !(value > (G.best ? G.best.value * 1.02 : 0))) return;
  G.best = { value, name: d.item.name, quality: d.item.quality, print: d.item.print, stars: d.item.stars, mods: d.item.mods.slice(), by: d.by || "", shop: d.shop || "", pic: d.snap ? d.snap() : "" };
}
window.addEventListener("linesold", (e) => {
  const d = e.detail;
  Alchemy.collect(d.item?.print);
  if (d.tok) {
    const got = owed.get(d.tok)?.v ?? d.item?.paid ?? 0;
    owed.delete(d.tok);
    d.value = got;
    d.price = copyDollars(got);
    record(d, got);
    return;
  }
  const went = d.item?.unitPrice ?? unitRevenue() * (trainedOn(d.art)?.worth || 1) * (d.worth || 1);
  d.value = went;
  d.price = copyDollars(went);
  record(d, went);
});
// Feedback lands on the control, the matching world equipment and the income readout.
function machineAction(id, kind, action) {
  $(id).onclick = () => {
    const funds = G.money, r = $(id).getBoundingClientRect();
    const before = moneyRate(), charge = G.water / tankCap(), reconnect = G.power < G.gpus;
    if (!gains(action)) return;
    if (kind !== "water" && G.money < funds) {
      purchaseCash("hardware", { x: r.left + r.width/2, y: r.top + r.height/2 }, funds - G.money);
    }
    const boost = kind === "power" && !reconnect;
    if (boost) { mark("clock"); Sfx.clock(); }
    else if (kind === "water") Sfx.fill();
    else Sfx.buy();
    window.Scene3D?.machinePulse(kind);
    const row = $(id).closest(".machine");
    if (!CALM) {
      row.classList.remove("fired"); void row.offsetWidth; row.classList.add("fired");
      const ticket = document.createElement("span");
      ticket.className = "machine-gain";
      const besideRate = kind !== "water" && L === "stage" && document.documentElement.dataset.buy === "shop";
      ticket.textContent = kind === "water" ? "+" + fmt((1 - charge) * 100) + "% water" :
        (boost && !besideRate ? "2× chips  " : "") + machineRate((moneyRate() - before) * SPEED);
      const target = besideRate ? $("statSec") : row;
      if (besideRate) target.querySelector(".machine-gain")?.remove();
      target.appendChild(ticket);
      ticket.onanimationend = ticket.onanimationcancel = () => ticket.remove();
    }
  };
}
function boostMachine(kind) {
  if (!tapCrew(kind)) return;
  Sfx.crew(kind, crewLevel(kind));
  if (!CALM) window.Scene3D?.machinePulse(kind);
  update();
}
if (SYSTEMS_LAB) {
  CrewFloor.onTap(boostMachine);
  machineAction("gpuA", "chips", () => buyGpu(batchSize(maxInstall())));
  machineAction("gpuMax", "chips", () => buyGpu(Infinity, true));
  machineAction("powerA", "power", () => G.power < G.gpus ? buyPower(G.gpus - G.power) : overclock());
  machineAction("waterRefill", "water", refillWater);
  for (const k of ["Gpu", "Power", "Water"]) {
    $("auto" + k).onchange = (e) => { G.auto[k.toLowerCase()] = e.target.checked; };
  }
} else {
  $("autoInstall").onchange = e => { G.auto.gpu = e.target.checked; };
  for (const offer of [...chipOffers, ...utilityOffers]) {
    const kind = offer.utility, button = offer.button || $(kind + "Buy");
    attachUpgradeNote(button, offer);
    button.onclick = () => {
      if (!systemReady("chips")) return;
      const { cost } = offer;
      if (G.money < cost) return explainShortfall(offer, button);
      const price = kind ? $(kind + "Price") : button.querySelector(".cp-price") || button.lastElementChild;
      const r = price.getBoundingClientRect();
      // gains() redraws the next offer immediately. Keep the comparison for the level just bought.
      const purchase = kind && { ...offer, purchased: true };
      if (!gains(() => kind ? buyUtility(kind, cost) : buyChipOrder(offer))) return;
      if (purchase) boughtNote(purchase, button.getBoundingClientRect());
      else hideNote();
      if (!CALM) {
        button.classList.remove("installed"); void button.offsetWidth; button.classList.add("installed");
      }
      purchaseCash("hardware", { x: r.left + r.width/2, y: r.top + r.height/2 }, cost);
      if (kind === "water") Sfx.fill();
      else Sfx.buy();
      window.Scene3D?.machinePulse(kind === "electricity" ? "power" : kind || "chips");
    };
  }
}
$("expand").onclick = () => {
  if (!canExpand() || window.Scene3D?.blending()) return;
  const before = cap();
  if (!gains(expand)) return;
  Sfx.big();
  takeover(STAGES[G.stage], before);
};
$("reset").onclick = () => {
  if (!confirm("Wipe your save and start over from a laptop?")) return;
  wipe();
  location.href = location.pathname + (SPEED === DEFAULT_SPEED ? "" : "?speed=" + SPEED);
};

// ---------- the big moment ----------
let tkTimer = 0;
function takeover(s, before) {
  // Show the whole zoom even if the player has scrolled down to the shop.
  if (L === "classic" && window.Scene3D && scrollY > 0) {
    $("viewport").scrollIntoView({ block: "start", behavior: "instant" });
  }
  const from = showDebit("takeover");
  if (from) window.Scene3D?.payTakeover(cashSheet, cashRows, from);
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
  const next = Phone.enabled() || innerWidth < 1000 || $("viewport").classList.contains("no3d") ? "classic" : layout;
  if (next === L && document.documentElement.dataset.layout === L) return; // a plain resize changes nothing
  L = next;
  document.documentElement.dataset.layout = L;
  // Keep one set of live equipment buttons in visual and keyboard order.
  if (L === "stage") document.querySelector(".score").append($("installed"));
  else $("side").prepend($("installed"));
  hideNote();
}
function setLayout(name) {
  layout = LAYOUTS.includes(name) ? name : LAYOUTS[0];
  try { localStorage.setItem(SAVE_KEY + "-layout", layout); } catch (e) {}
  applyLayout();
}
// The ticker is outside the canvas. Only the controls over the stage take up space inside it.
function applyInsets(on) {
  const stage = L === "stage", root = document.documentElement;
  // Keep the laptop under the pointer as the first two offers appear.
  const side = stage && G.slots > 0 && (!$("colUp").classList.contains("hidden") || on.map);
  const shop = SYSTEMS_LAB && stage && on.gpu && root.dataset.buy === "shop";
  const floor = SYSTEMS_LAB && stage && on.gpu && !shop;
  const left = SYSTEMS_LAB ? (shop ? 316 : 0) : (on.gpu ? 244 : 0);
  const deskSpace = !G.slots ? Math.min(120, Math.round(innerHeight * .15)) : 0;
  const top = Phone.enabled() && innerHeight < 540 ? 45 : 62;
  INS = stage ? [left, 84, side ? 316 : 0, floor ? $("infra").offsetHeight : deskSpace] : [0, top, 0, deskSpace * .6];
  root.style.setProperty("--world-l", INS[0] + "px");
  root.style.setProperty("--world-r", INS[2] + "px");
  root.style.setProperty("--world-cx", stage ? Math.round((INS[0] + innerWidth - INS[2]) / 2) + "px" : "50%");
  root.style.setProperty("--title-cx", stage ? Math.round((INS[0] + innerWidth - INS[2]) / 2) + "px" : "50%");
  if (window.Scene3D) { Scene3D.insets(INS[0], INS[1], INS[2], INS[3]); Scene3D.lead(0); }
  // the sign for what to feed it comes up over the thing itself, on the shredder, while the pointer is on it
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
      set("bestStars", b.quality ? "Quality " + b.quality : "\u2605".repeat(b.stars) + "\u2606".repeat(Math.max(0, 5 - b.stars)));
      const finish = Recipes.profile(b.print)?.finish;
      set("bestMods", [finish?.name, ...b.mods.map(id => MODS.find(m => m.id === id)?.name)].filter(Boolean).join(", "));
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
    const fresh = q.has("unfed") && !G.stage;
    if (!fresh) G.projects.cookbook = true;
    for (const p of ACTIVE_PROJECTS) if (p.stage < G.stage) G.projects[p.id] = true;
    // In the no-save endgame preview, ?recipe=orrery prepares the two
    // ingredients using real combinations. Leave the final click to the player.
    const pair = G.stage === LAST && Recipes.parents(q.get("recipe"));
    if ((pair || q.has("alchemy")) && G.stage === LAST) G.projects.recursive = true;
    mendPrinters();
    if (pair) {
      const prepare = art => {
        if (Alchemy.known(art)) return;
        const inputs = Recipes.parents(art);
        if (!inputs) return;
        inputs.forEach(prepare);
        Alchemy.combine(...inputs);
      };
      pair.forEach(prepare);
    }
    if (!fresh) { G.slots = Math.max(1, G.printers.length); G.seen = { all: true }; }
    recalc();
    if (!fresh) {
      G.gpus = Math.round(cap() * (parseFloat(q.get("fill")) || 0));
      G.power = SYSTEMS_LAB && q.has("nopower") ? 0 : SYSTEMS_LAB && q.has("short") ? Math.round(G.gpus * 0.6) : Math.max(G.power, G.gpus); // (&short: not enough power)
      G.water = SYSTEMS_LAB && q.has("dry") ? 0 : tankCap();
      if (SYSTEMS_LAB && q.has("dry")) G.auto.water = false; // start empty with normal passive recharge
      G.auto.gpu = G.auto.power = false; // hold the requested fill
      G.money = expandCost() * 0.4;
    }
    if (q.has("expand")) { // ...and immediately expands, to check the zoom-out
      G.gpus = G.power = cap(); G.money = expandCost() * 1.5;
      setTimeout(() => $("expand").click(), 800);
    }
    if ((pair || q.has("alchemy") || q.has("market")) && !fresh) {
      window.addEventListener("load", () => {
        if (q.has("market")) Studio.open("market");
        else Studio.open("alchemy", pair?.[0] || q.get("alchemy"), pair?.[1]);
      }, { once: true });
    }
  }
}
$("speedNote").innerHTML = SPEED === 1
  ? 'Running at normal speed. <a href="?speed=20">Switch to 20× test speed</a>'
  : "Test build: running at " + SPEED + '× speed. <a href="?speed=1">Switch to normal speed</a>';
previewSurge = new URLSearchParams(location.search).has("surge");
previewEvent = NOSAVE && new URLSearchParams(location.search).has("event");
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
  if (!autoPlay || endingOpen) return;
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
  if (!systemReady("autoTrain")) return;
  G.auto.train = e.target.checked;
  $("menuBtn").classList.toggle("training", G.auto.train);
  nextTraining = Date.now() + 1500;
};
function trainNext(now) {
  if (!systemReady("autoTrain") || !G.auto.train || !G.slots || M.fed < 2 || now < nextTraining || endingOpen || G.ended ||
      Phone.panel() === "train" || $("feedCard").contains(document.activeElement) ||
      document.hidden || Studio.active() || holding() || peeking() || window.Scene3D?.arriving() || window.Scene3D?.blending() || G.bought.length || !$("menu").classList.contains("hidden")) return;
  const p = nextFeed();
  if (!p || !canBuyProject(p)) return;
  // Save for the box when a fresh model would outperform every blend.
  if (!roomFor(p) && G.slots < MAX_PRINTERS && !bestTarget(p, true) && G.money < projectCost(p) + slotCost()) return;
  feedNow("best");
}
setInterval(() => {
  const now = Date.now();
  const elapsed = Math.max(0, (now - lastFrame) / 1000);
  const dt = Math.min(5, elapsed);
  lastFrame = now;
  const printerIncome = tick(dt * SPEED);
  // Sleeping tabs cap paid production, but a surge still expires on time.
  if (elapsed > dt) decayCrews(elapsed - dt);
  // Use the work that was actually paid, including an overclock expiring mid-tick.
  if (!document.hidden && lastTickCopies > 0) window.Scene3D?.produced(lastTickCopies, dt, printerIncome);
  // Let a new pickup launch in update() before auto-train can spend on it.
  trainNext(now);
  collectNext();
  for (const [tok, o] of owed) if (now - o.t > 9000) owed.delete(tok); // (a copy that never arrived: the tab was hidden)
  update();
  if (now - lastSave > 5000) { save(); lastSave = now; set("saveNote", NOSAVE ? "Dev view: not saving." : "Saved."); }
}, 100);
update();
