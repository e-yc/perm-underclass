// Channel 8 reports the same simulation that sets share prices and PC earnings.
// All three views are reachable from the ticker, including on a touch screen.
const Studio = (() => {
  const el = id => document.getElementById(id), panel = el("studio");
  const cash = n => "$" + (n < 1000 ? n.toFixed(2) : fmt(n));
  const signed = n => (n < 0 ? "−" : "+") + cash(Math.abs(n));
  const delta = n => (n >= 0 ? "+" : "−") + Math.abs(n).toFixed(1) + "%";
  const active = () => panel.open;
  let page, selected = "CHIP", size = .1, receiptUntil = 0;
  function open(view) {
    if (holding() || introOpen || endingOpen) return;
    page = view;
    for (const b of panel.querySelectorAll("[data-page]")) {
      const on = b.dataset.page === view;
      b.setAttribute("aria-pressed", on);
      el("studio-" + b.dataset.page).hidden = !on;
    }
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    trainingKey = ""; destination = null;
    receiptUntil = 0;
    refresh();
  }
  panel.querySelectorAll("[data-page]").forEach(b => b.onclick = () => open(b.dataset.page));
  el("studioClose").onclick = () => panel.close();
  panel.onclick = e => {
    const r = panel.getBoundingClientRect();
    if (e.target === panel && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) panel.close();
  };
  el("openMarkets").onclick = () => open("market");
  el("openModels").onclick = () => open("models");
  el("tvOpen").onclick = el("openNews").onclick = () => open("news");
  el("tvMin").onclick = () => {
    const small = el("broadcast").classList.toggle("minimized");
    const label = small ? "Expand TV" : "Minimize TV";
    set("tvMin", small ? "+" : "−");
    el("tvMin").setAttribute("aria-label", label);
    el("tvMin").title = label;
  };

  const topics = { local: "Local news", tech: "Tech desk", markets: "Markets", alert: "Breaking", world: "World news" };
  const archive = [];
  let report, expires = 0, lastFrame = -1, stage = -1, shortage = "", segment = 0;
  function air(item) {
    report = item;
    lastFrame = -1;
    expires = Date.now() + 8500;
    set("tvTopic", topics[item.topic]);
    set("tvHeadline", item.headline);
    set("airHeadline", item.headline);
    set("airScript", item.script);
    set("anchorName", Reporters.names[item.anchor] + "  /  " + topics[item.topic]);
  }
  function announce(topic, headline, script) {
    const item = { topic, headline, script, anchor: topic === "markets" ? 1 : topic === "tech" ? 2 : topic === "alert" ? 0 : archive.length ? (report.anchor + 1) % 3 : 0 };
    archive.unshift(item);
    archive.length = Math.min(5, archive.length);
    air(item);
    el("newsArchive").replaceChildren(...archive.map(v => {
      const b = document.createElement("button"), tag = document.createElement("b");
      tag.textContent = topics[v.topic];
      b.append(tag, v.headline);
      b.onclick = () => air(v);
      return b;
    }));
  }
  function bulletin() {
    const i = segment++, here = STAGES[G.stage], lines = NEWS[G.stage];
    const local = G.stage < 7 ? "local" : "world";
    if (i % 4 === 1) {
      const list = Exchange.companies.filter(Exchange.listed);
      const c = list[Math.floor(i / 4) % list.length], s = Exchange.init().stocks[c.id];
      announce("markets", c.id + " at " + cash(Exchange.current(s)) + " · " + delta(Exchange.change(s)), c.name + " shares are changing hands. " + c.story);
    } else if (i % 4 === 3 && M.printers.length) {
      const lead = M.printers.reduce((a,b) => a.rate * a.worth >= b.rate * b.worth ? a : b);
      const value = "$" + fmt(lead.rate * lead.worth * perWorth() * SPEED) + "/s";
      announce("tech", lead.name + " leads sales at " + value, "Our top seller runs on " + lead.items.length + (lead.items.length === 1 ? " source." : " sources.") + " The factory now has " + fmt(G.gpus) + " GPUs. Workers say the fans are getting louder.");
    } else {
      const headline = lines[Math.floor(i / 2) % lines.length];
      announce(local, headline, "Reporting from " + here.name + ". " + fmt(G.gpus) + " of " + fmt(cap()) + " GPU spaces are in use. " + (G.gpus >= cap() ? "Sources say management is already looking for more room." : "Construction crews remain on standby."));
    }
  }
  el("nextReport").onclick = bulletin;
  function broadcast() {
    const now = Date.now();
    const risk = G.gpus && !G.water ? "dry" : G.power < G.gpus ? "power" : "";
    if (stage !== G.stage) {
      segment = 0; stage = G.stage;
      const place = STAGES[stage];
      announce(stage >= 7 ? "world" : "local", place.news || NEWS[0][0],
        "We’re live in " + place.name + ". The new floor plan allows " + fmt(cap()) + " GPUs. Power comes from " + place.power + ".");
    } else if (shortage !== risk) {
      shortage = risk;
      if (!risk) announce("local", "Back at full power", "Cooling and power are back online. The printers are running at full speed.");
      else if (risk === "power") announce("alert", "Power short by " + fmt(G.gpus - G.power) + " kW", "New racks are drawing too much power. Buy power on the floor to bring the GPUs back to full speed.");
      else announce("alert", "Cooling tanks run dry", "The GPUs are overheating. Refill the tank on the factory floor to get them working again.");
    } else if (now >= expires) bulletin();
    const frame = CALM ? 0 : Math.floor(now / 100);
    if (frame === lastFrame || document.hidden) return;
    lastFrame = frame;
    const small = el("tvSmall");
    Reporters.draw(small, report.anchor, CALM ? 0 : now / 1000, !CALM && expires - now > 850, report.topic);
    if (active() && page === "news") el("tvLarge").getContext("2d").drawImage(small, 0, 0);
  }

  // Trading is in whole shares. Percentage buttons spend a fraction of
  // available cash when buying or sell a fraction of the existing position.
  const company = () => Exchange.companies.find(c => c.id === selected);
  const shares = () => Exchange.init().stocks[selected];
  const buttons = new Map();
  for (const c of Exchange.companies) {
    const b = document.createElement("button");
    b.style.setProperty("--sector", c.color);
    b.innerHTML = '<b>' + c.id + '</b><span></span><em></em><small></small>';
    b.onclick = () => {
      selected = c.id; receiptUntil = 0;
      tradeView();
    };
    buttons.set(c.id, b);
    el("listings").append(b);
  }
  let chartKey, topKey;
  function chart(c, s) {
    const history = s.prices, key = c.id + history.join(",");
    if (key === chartKey) return;
    chartKey = key;
    const high = Math.max(...history), low = Math.min(...history);
    const points = history.map((v,i) => [history.length > 1 ? 4 + 452 * i / (history.length - 1) : 4,
      low === high ? 60 : 108 - 96 * (v - low) / (high - low)]);
    const d = "M" + points.map(([x,y]) => x.toFixed(1) + " " + y.toFixed(1)).join("L");
    const [x,y] = points.at(-1);
    el("chart").style.color = c.color;
    el("chart").innerHTML = '<path d="' + d + 'V120H4Z" fill="currentColor" opacity=".12"/>' +
      '<path d="' + d + '" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" fill="none"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="3.5" fill="currentColor"/>';
    set("timeWindow", history.length === 1 ? "Opening quote" : "Last " + (history.length - 1) * 4 + "s · " + cash(low / 100) + " – " + cash(high / 100));
  }
  function quantity(side) {
    const s = shares();
    if (!size) return 1;
    const max = side === "buy" ? Math.floor(G.money / Exchange.current(s)) : s.shares;
    if (!max) return 0;
    let n = Math.max(1, Math.floor(max * size));
    if (side === "sell" && size === 1) return s.shares;
    // Size percentage trades in representable lots, even past a quadrillion shares.
    const lot = Math.max(1, 2 ** (Math.ceil(Math.log2(s.shares + n)) - 52));
    n = Math.floor(n / lot) * lot;
    if (side === "buy" && n * Exchange.current(s) > G.money) n -= lot;
    return n;
  }
  function tradeView() {
    const m = Exchange.init(), enabled = Exchange.open(), t = Exchange.totals(), c = company(), s = shares();
    const fields = [["Holdings", cash(t.value)], ["Open gain", signed(t.profit)], ["Realized", signed(m.realized)], ["Dividends", cash(m.dividends)]];
    const top = fields.map(([key,v]) => '<div>' + key + '<b>' + v + '</b></div>').join("");
    if (topKey !== top) { el("marketTop").innerHTML = top; topKey = top; }
    for (const [id,b] of buttons) {
      const stock = m.stocks[id];
      b.disabled = !stock;
      b.setAttribute("aria-pressed", id === selected);
      const move = stock ? Exchange.change(stock) : 0;
      b.children[1].textContent = stock ? cash(Exchange.current(stock)) : "IPO";
      b.children[2].textContent = stock ? delta(move) : "";
      b.children[2].classList.toggle("loss", move < 0);
      b.children[3].textContent = !stock ? "Lists in Ohio" : stock.shares ? fmt(stock.shares) + " held" : "";
    }
    set("company", c.name);
    set("price", cash(Exchange.current(s)));
    set("change", delta(Exchange.change(s)));
    el("change").classList.toggle("loss", Exchange.change(s) < 0);
    chart(c, s);
    set("nextQuote", "Next update " + Math.max(1, Math.ceil((m.next - G.t) / SPEED)) + "s");
    const w = Exchange.world();
    const signal = { CHIP: fmt(G.gpus) + " GPUs installed", GRID: fmt(G.power) + " kW for " + fmt(G.gpus) + " GPUs",
      DRIP: Math.round(100 - w.dry * 100) + "% water left", GARY: w.sources + " originals copied", FEED: w.blends + " matches trained" };
    set("catalyst", signal[c.id] + " · " + c.story);
    set("position", s.shares ? fmt(s.shares) + " held · Avg " + cash(s.cost / s.shares) + " · " + signed(Exchange.worth(s) - s.cost) + " · " + cash(Exchange.worth(s) * c.yield * SPEED) + "/s" :
      "Pays " + (c.yield * 6000).toFixed(1) + "% of position value per game minute.");
    show("marketLock", !enabled);
    el("security").classList.toggle("locked", !enabled);
    if (!enabled) {
      const p = projectById("startup"), blocked = !reqsMet(p);
      set("lockNote", G.stage < 1 ? "Expand to Your Bedroom and launch a startup to trade." : blocked ? "First unlock “Sell Essays to Classmates” in Upgrades." : "Launch a Chatbot Startup to unlock trading and dividends.");
      set("unlock", "Launch · $" + fmt(projectCost(p)));
      el("unlock").disabled = !canBuyProject(p);
    }
    for (const b of el("fractions").children) b.setAttribute("aria-pressed", Number(b.dataset.size) === size);
    for (const side of ["buy","sell"]) {
      const qty = quantity(side), value = qty * Exchange.current(s);
      set(side + "Stock", (side === "buy" ? "Buy " : "Sell ") + fmt(qty) + " · " + cash(value));
      el(side + "Stock").disabled = !Exchange.order(selected, side, qty);
    }
    if (Date.now() > receiptUntil) set("tradeInfo", !size && G.money + Exchange.current(s) === G.money ?
      "This balance needs a larger trade. Choose a percentage." : t.value ? "Portfolio pays " + cash(t.income * SPEED) + "/s into your cash." : "Percentages use available cash to buy and shares held to sell.");
  }
  el("unlock").onclick = () => {
    const p = projectById("startup");
    if (!canBuyProject(p)) return;
    buyUpgrade(p, el("unlock"));
    hideNote();
    tradeView();
  };
  for (const b of el("fractions").children) b.onclick = () => { size = Number(b.dataset.size); tradeView(); };
  for (const side of ["buy", "sell"]) el(side + "Stock").onclick = () => {
    const qty = quantity(side), value = qty * Exchange.current(shares());
    const realized = G.market.realized;
    if (!Exchange.trade(selected, side, qty)) { Sfx.no(); return; }
    receiptUntil = Date.now() + 3500;
    set("tradeInfo", (side === "buy" ? "Bought " : "Sold ") + fmt(qty) + " " + selected + " for " + cash(value) + (side === "sell" ? " · " + signed(G.market.realized - realized) + " realized" : ""));
    Sfx.buy(); bump(); save(); update();
  };

  // Compare every placement without picking up or paying for the source.
  let trainingKey = "", destination = null, pending = null;
  function training() {
    const p = nextFeed(), ready = p && p.stage <= G.stage;
    const price = ready && !isBought(p) ? projectCost(p) : 0;
    const box = !spareSlots(), extra = box ? slotCost() : 0;
    const canOpen = !box || G.slots < MAX_PRINTERS;
    const best = ready && bestTarget(p, canOpen && G.money >= price + extra);
    const key = [G.stage, p?.id, G.slots, perWorth(), best?.id, price, G.auto.train, G.money >= price].join("|");
    if (key !== trainingKey) {
      trainingKey = key;
      if (pending !== p || !destination) { pending = p; destination = best?.id || "new"; }
      const header = el("trainSource"), rows = el("trainRows");
      header.replaceChildren();
      if (ready) header.append(Art.make(p.feed.art, 0, 61));
      const h = document.createElement("div"), title = document.createElement("h2");
      title.textContent = ready ? p.name : p ? "Next source in " + STAGES[p.stage].name : "All sources trained";
      h.append(title, ready ? "Choose a model. A gold star means a permanent match bonus." : "Each model keeps the sources you give it.");
      header.append(h);
      const auto = document.createElement("button");
      auto.textContent = "Auto-train " + (G.auto.train ? "on" : "off");
      auto.setAttribute("aria-pressed", !!G.auto.train);
      auto.disabled = M.fed < 2;
      auto.onclick = () => { el("autoTrain").click(); training(); };
      header.append(auto);
      rows.replaceChildren();
      const row = (id, title, output, label, note, amount, bonus) => {
        const b = document.createElement("button");
        b.dataset.target = id;
        b.classList.toggle("matched", !!bonus);
        const info = document.createElement("span"), name = document.createElement("b"), desc = document.createElement("small");
        name.textContent = title + (label ? "  ·  " + label : "");
        desc.textContent = note;
        info.append(name, desc);
        const gain = document.createElement("strong");
        gain.textContent = amount;
        if (ready && G.money >= price && (best?.id || "new") === id) {
          const tag = document.createElement("small"); tag.textContent = "Best available"; gain.append(tag);
        }
        b.append(Art.make(output, 0, 45), info, gain);
        b.onclick = () => { destination = id; training(); };
        b.disabled = !ready;
        rows.append(b);
      };
      for (const q of M.printers) {
        const name = q.name + " " + q.ver, arts = q.items.map(i => i.feed.art);
        if (ready) {
          const blend = blendQuote(p, q.items);
          const why = blend.bonus ? blend.partner.name + " adds " + perSec(blend.bonus) + " bonus" : "No match bonus";
          row(q.id, nextVersion(q), blendArt(blend), (blend.bonus ? "★ " : "") + blendName(blend),
            (arts.length + 1) + " sources · " + why, perSec(blend.gain), blend.bonus);
        } else row(q.id, name, Art.amalgam(arts), "", q.items.map(i => i.name).join(" · "), "$" + fmt(q.rate * q.worth * perWorth() * SPEED) + "/s");
      }
      if (canOpen && ready) row("new", nextModel(), p.feed.art, "New model",
        box ? "Buy a PC for $" + fmt(extra) + " extra" : "Use your empty PC", perSec(gainNew(p)), false);
    }
    for (const row of el("trainRows").children) row.setAttribute("aria-pressed", ready && row.dataset.target === destination ? "true" : "false");
    const amount = price + (destination === "new" ? extra : 0);
    show("trainBuy", !!ready);
    el("trainBuy").disabled = !ready || amount > G.money || !canBuyProject(p);
    set("trainBuy", "Train" + (amount ? " · $" + fmt(amount) : " now"));
    set("trainNote", !ready ? "Printing continues while you explore." : amount > G.money ? "$" + fmt(amount - G.money) + " more needed" :
      isBought(p) ? "Source paid. Pick a destination to finish training." :
      G.auto.train ? "On close, auto-train buys sources and saves for a new PC if it pays more." : "The green gain includes any bonus. Training is permanent.");
  }
  el("trainBuy").onclick = () => {
    if (!pending || pending !== nextFeed() || holding()) return;
    const to = destination === "new" ? spareSlots() ? undefined : "box" : destination;
    if (feedNow(to)) {
      panel.close();
      save();
      if (L === "classic") el("viewport").scrollIntoView({ block: "start" });
    }
  };

  function refresh() {
    if (!panel.open) return;
    set("deskCash", "$" + fmt(G.money));
    if (page === "market") tradeView();
    if (page === "models") training();
    if (page === "news") el("tvLarge").getContext("2d").drawImage(el("tvSmall"), 0, 0);
  }
  function updateDesk(on) {
    const visible = on.news || G.slots > 0;
    show("broadcast", visible);
    show("openModels", !!G.slots);
    show("openMarkets", visible);
    el("studio").querySelector('[data-page="models"]').disabled = !G.slots;
    if (!visible) return;
    const busy = holding();
    el("openModels").disabled = !!busy;
    const p = nextFeed();
    const waiting = G.auto.train && p && canBuyProject(p) && !roomFor(p) && G.slots < MAX_PRINTERS &&
      !bestTarget(p, true) && G.money < projectCost(p) + slotCost();
    set("openModels", busy ? "Drop on a PC" : G.bought.length ? "Place source" : waiting ? "Saving for PC" : "Models · " + M.printers.length);
    el("openModels").classList.toggle("waiting", !!G.bought.length && !holding());
    el("openMarkets").classList.toggle("unlocked", Exchange.open());
    el("openMarkets").title = Exchange.open() ? "Trade shares" : "View the market and how to unlock trading";
    broadcast();
    refresh();
  }
  return { update: updateDesk, open, active, announce };
})();
