// Combos and the stock market share a card below the ticker.
const Studio = (() => {
  const el = id => document.getElementById(id), panel = el("studio");
  const cash = n => "$" + (n < 1000 ? n.toFixed(2) : fmt(n));
  const signed = n => (n <= -.005 ? "−" : n >= .005 ? "+" : "") + cash(Math.abs(n));
  const delta = n => (n >= 0 ? "+" : "−") + Math.abs(n).toFixed(1) + "%";
  const triggers = { alchemy: el("openAlchemy"), market: el("openMarkets") };
  const available = view => view === "alchemy" ? systemReady("combos") : view === "market" && Exchange.open();
  const active = () => !panel.hidden;
  let page, selected = "CHIP", size = .1, receiptUntil = 0;

  // Lists wait for visibility. A printer's hover card is already in view.
  function icon(art, px, immediate = false) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    canvas.style.width = canvas.style.height = px + "px";
    canvas.dataset.printIcon = art;
    canvas.setAttribute("aria-hidden", "true");
    if (!window.Scene3D?.printIcon) Art.draw(canvas, art, 0, null, 64);
    else if (immediate) paintIcon(canvas);
    return canvas;
  }
  async function paintIcon(canvas) {
    const art = canvas.dataset.printIcon;
    const picture = await window.Scene3D.printIcon(art);
    if (canvas.classList.contains("voxel-icon")) return;
    if (!picture) return Art.draw(canvas, art, 0, null, 64);
    const size = Math.min(picture.width, Math.ceil(parseFloat(canvas.style.width) * devicePixelRatio));
    canvas.width = canvas.height = size;
    window.Scene3D.printIcon.paint(canvas, picture);
    canvas.classList.add("voxel-icon");
  }
  // Observe only the current lists. Opening a complete collection shouldn't
  // fetch every model pack, or keep old results alive when switching cards.
  const iconObserver = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      iconObserver.unobserve(target);
      paintIcon(target);
    }
  });
  function watchIcons() {
    iconObserver.disconnect();
    if (!active() || !window.Scene3D?.printIcon) return;
    const section = el("studio-" + page);
    for (const canvas of section.querySelectorAll("canvas[data-print-icon]:not(.voxel-icon)")) {
      if (!window.Scene3D.printIcon.has(canvas.dataset.printIcon)) iconObserver.observe(canvas);
      else paintIcon(canvas);
    }
  }
  // The gap below the ticker and a quick pass over the adjacent key should
  // neither dismiss the card nor swap out its contents under the pointer.
  let timer;
  const cancel = () => clearTimeout(timer);
  const menuOpen = () => el("menuBtn").getAttribute("aria-expanded") === "true";
  function close() {
    cancel();
    if (!active()) return;
    iconObserver.disconnect();
    if (page === "alchemy") Lab.close();
    panel.hidden = true;
    triggers[page].setAttribute("aria-expanded", "false");
    page = null;
  }
  function open(view, art, partner) {
    cancel();
    if (!available(view) || holding() || endingOpen || menuOpen()) return;
    if (page === view && !art) return;
    close();
    page = view;
    const combos = page === "alchemy";
    set("studioTitle", combos ? "Combos" : "Stock market");
    triggers[page].setAttribute("aria-expanded", "true");
    el("labCount").hidden = !combos;
    el("deskCash").hidden = combos;
    el("studio-alchemy").hidden = !combos;
    el("studio-market").hidden = combos;
    panel.hidden = false;
    panel.scrollTop = 0;
    receiptUntil = 0;
    if (combos) Lab.open(art, partner);
    refresh();
  }
  function leave(e) {
    if (e.pointerType === "touch") return;
    cancel();
    if (active()) timer = setTimeout(() => {
      if (!panel.querySelector(":focus-visible")) close();
    }, 240);
  }
  for (const [view, button] of Object.entries(triggers)) {
    button.addEventListener("pointerenter", e => {
      if (e.pointerType === "touch" || e.buttons || button.disabled || menuOpen()) return;
      cancel();
      if (page !== view) timer = setTimeout(() => open(view), 130);
    });
    button.addEventListener("pointerleave", leave);
    button.onclick = e => {
      if (page === view && e.pointerType === "touch") return close();
      if (menuOpen()) el("menuBtn").click();
      open(view);
      // The card follows the playfield in DOM order. Enter or Space should
      // go straight into it, while hovering must never move keyboard focus.
      if (!e.detail && active()) el("studioClose").focus({ preventScroll: true });
    };
  }
  panel.addEventListener("pointerenter", cancel);
  panel.addEventListener("pointerleave", leave);
  function dismiss() {
    if (active() && panel.contains(document.activeElement)) triggers[page].focus({ preventScroll: true });
    close();
  }
  el("studioClose").onclick = dismiss;
  function outside(e) {
    if (!panel.contains(e.target) && !triggers.alchemy.contains(e.target) && !triggers.market.contains(e.target)) close();
  }
  document.addEventListener("pointerdown", outside);
  document.addEventListener("focusin", outside);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") dismiss();
  });

  // Trading is in whole shares. Percentage buttons spend a fraction of
  // available cash when buying or sell a fraction of the existing position.
  const company = () => Exchange.companies.find(c => c.id === selected);
  const shares = () => Exchange.init()?.stocks[selected];
  const listings = new Map();
  for (const c of Exchange.companies) {
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = '<b>' + c.id + '</b><small></small>' +
      '<svg aria-hidden="true" viewBox="0 0 400 100" preserveAspectRatio="none">' +
      '<path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>' +
      '<strong></strong><em></em>';
    button.onclick = () => {
      selected = c.id; receiptUntil = 0;
      clearPrice();
      tradeView();
    };
    listings.set(c.id, { button, path: button.querySelector("path"), name: button.querySelector("small"),
      price: button.querySelector("strong"), move: button.querySelector("em") });
    el("listings").append(button);
  }

  // Use the same history and scale for the watchlist and the detailed chart.
  function series(prices) {
    const high = Math.max(...prices), low = Math.min(...prices);
    const points = prices.map((v,i) => [
      prices.length === 1 ? 400 : 400 * i / (prices.length - 1),
      low === high ? 50 : 100 * (high - v) / (high - low)
    ]);
    const d = "M" + points.map(([x,y]) => x.toFixed(1) + " " + y.toFixed(1)).join("L");
    return { high, low, d, last: points.at(-1)[1] };
  }
  function direction(node, value) {
    node.classList.toggle("loss", value <= -.005);
    node.classList.toggle("gain", value >= .005);
  }
  function updateListing(c, stock) {
    const row = listings.get(c.id);
    row.button.disabled = !stock;
    row.button.setAttribute("aria-pressed", selected === c.id);
    const key = stock ? stock.prices.join(",") + "/" + stock.shares : "ipo";
    if (row.key === key) return;
    row.key = key;
    const move = stock ? Exchange.change(stock) : 0;
    direction(row.button, move);
    row.price.textContent = stock ? cash(Exchange.current(stock)) : "IPO";
    row.move.textContent = stock ? delta(move) : "Ohio";
    row.name.textContent = stock?.shares ? fmt(stock.shares) + " held" : c.name;
    if (stock) row.path.setAttribute("d", series(stock.prices).d);
  }
  let chartKey, cursor, touchTimer;
  const plot = el("marketPlot"), marker = el("quoteCursor");
  function inspectPrice() {
    const prices = shares()?.prices;
    if (!prices) return;
    const length = prices.length - 1;
    marker.hidden = cursor == null || !length;
    const index = cursor == null ? length : Math.round(cursor * length);
    const detail = cash(prices[index] / 100) + (index === length ? " now" : " · " + (length - index) * 4 + "s ago");
    plot.setAttribute("aria-valuenow", index);
    plot.setAttribute("aria-valuetext", detail);
    if (marker.hidden) return;
    marker.style.left = (100 * index / length) + "%";
    marker.classList.toggle("flip", index > length * .5);
    marker.firstElementChild.textContent = detail;
  }
  function clearPrice() {
    clearTimeout(touchTimer);
    cursor = null;
    inspectPrice();
  }
  plot.onpointerdown = plot.onpointermove = e => {
    clearTimeout(touchTimer);
    const box = plot.getBoundingClientRect();
    cursor = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
    inspectPrice();
  };
  plot.onpointerleave = e => {
    if (e.pointerType === "touch") touchTimer = setTimeout(clearPrice, 2000);
    else clearPrice();
  };
  plot.onblur = clearPrice;
  plot.onkeydown = e => {
    clearTimeout(touchTimer);
    if (!Exchange.open()) return;
    const last = shares().prices.length - 1;
    const index = Math.round((cursor ?? 1) * last);
    const next = { ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: last }[e.key];
    if (next == null || !last) return;
    e.preventDefault();
    cursor = Math.min(1, Math.max(0, next / last));
    inspectPrice();
  };

  function chart(c, s) {
    const history = s.prices, key = c.id + history.join(",");
    if (key === chartKey) return;
    chartKey = key;
    const { high, low, d, last } = series(history);
    direction(plot, Exchange.change(s));
    el("quoteFill").setAttribute("d", history.length === 1 ? "" : d + "V100H0Z");
    el("quoteLine").setAttribute("d", d);
    el("lastQuote").style.top = last + "%";
    set("highPrice", low === high ? "" : cash(high / 100));
    set("lowPrice", low === high ? "" : cash(low / 100));
    set("midPrice", low === high || high - low > 1 ? cash((high + low) / 200) : "");
    const period = history.length === 1 ? "Just listed" : "Last " + (history.length - 1) * 4 + "s";
    set("timeWindow", period);
    el("openingQuote").hidden = history.length !== 1;
    plot.setAttribute("aria-valuemax", history.length - 1);
    plot.setAttribute("aria-label", c.name + ", " + period + ", low " + cash(low / 100) + ", high " + cash(high / 100));
    inspectPrice();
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
    const m = Exchange.init();
    if (!m) return;
    const t = Exchange.totals(), c = company(), s = m.stocks[selected];
    set("marketValue", cash(t.value));
    set("marketGain", signed(t.profit));
    set("marketRealized", signed(m.realized));
    set("marketPaid", cash(m.dividends));
    direction(el("marketGain"), t.profit);
    direction(el("marketRealized"), m.realized);
    for (const item of Exchange.companies) updateListing(item, m.stocks[item.id]);
    set("company", c.name);
    set("price", cash(Exchange.current(s)));
    set("change", delta(Exchange.change(s)));
    direction(el("change"), Exchange.change(s));
    chart(c, s);
    set("nextQuote", "Next quote in " + Math.max(1, Math.ceil((m.next - G.t) / SPEED)) + "s");
    const w = Exchange.world();
    const signal = { CHIP: fmt(G.gpus) + " chips installed", GRID: fmt(G.power) + " kW for " + fmt(G.gpus) + " chips",
      DRIP: Math.round(100 - w.dry * 100) + "% water left", GARY: w.sources + " originals copied", FEED: w.blends + " matches trained" };
    let story = c.story;
    if (!SYSTEMS_LAB && c.id === "GRID") {
      signal.GRID = signal.CHIP;
      story = "More chips and larger territories drive electricity demand.";
    } else if (!SYSTEMS_LAB && c.id === "DRIP") {
      signal.DRIP = Math.round(w.fill * 100) + "% of chip capacity used";
      story = "Larger data centers need more cooling.";
    }
    set("marketSignal", signal[c.id]);
    set("marketStory", story);
    const gain = Exchange.worth(s) - s.cost;
    set("held", fmt(s.shares));
    set("costBasis", s.shares ? cash(s.cost / s.shares) : "—");
    set("stockGain", s.shares ? signed(gain) : "—");
    direction(el("stockGain"), gain);
    set("rateLabel", s.shares ? "Income" : "Div. yield");
    set("stockRate", s.shares ? cash(Exchange.worth(s) * c.yield * SPEED) + "/s" :
      (c.yield * 6000).toFixed(1) + "%/min");
    el("stockRate").title = (c.yield * 6000).toFixed(1) + "% of position value per game minute";
    for (const b of el("fractions").children) b.setAttribute("aria-pressed", Number(b.dataset.size) === size);
    for (const side of ["buy","sell"]) {
      const qty = quantity(side), value = qty * Exchange.current(s);
      const button = el(side + "Stock");
      const amount = side === "buy" ? qty : Math.min(s.shares, qty);
      const label = side === "buy" ? "Buy" : "Sell";
      const action = label + (amount ? " " + fmt(amount) : "");
      if (button.firstElementChild.textContent !== action) button.firstElementChild.textContent = action;
      set(side + "Cost", amount ? cash(value) : side === "buy" ? "Need cash" : "No shares");
      button.disabled = !Exchange.order(selected, side, qty);
      button.setAttribute("aria-label", label + " " + fmt(amount) + " shares for " + cash(amount ? value : 0));
    }
    if (Date.now() > receiptUntil) set("tradeInfo", !size && G.money + Exchange.current(s) === G.money ?
      "Choose a percentage for a trade this large." : t.value ? "Your portfolio pays " + cash(t.income * SPEED) + "/s." :
      "Buy with available cash. Sell from shares you own.");
  }
  for (const b of el("fractions").children) b.onclick = () => { size = Number(b.dataset.size); tradeView(); };
  for (const side of ["buy", "sell"]) el(side + "Stock").onclick = () => {
    if (!Exchange.open()) return;
    const qty = quantity(side), value = qty * Exchange.current(shares());
    const realized = G.market.realized;
    if (!Exchange.trade(selected, side, qty)) { Sfx.no(); return; }
    receiptUntil = Date.now() + 3500;
    set("tradeInfo", (side === "buy" ? "Bought " : "Sold ") + fmt(qty) + " " + selected + " for " + cash(value) + (side === "sell" ? " · " + signed(G.market.realized - realized) + " realized" : ""));
    Sfx.buy(); bump(); save(); update();
  };

  function refresh() {
    if (!active()) return;
    if (page === "alchemy") Lab.refresh();
    else {
      set("deskCash", "$" + fmt(G.money));
      tradeView();
    }
  }
  function updateDesk() {
    const busy = holding();
    for (const [view, trigger] of Object.entries(triggers)) {
      const unlocked = available(view);
      show(trigger.id, unlocked);
      trigger.disabled = !unlocked || busy;
    }
    triggers.market.classList.toggle("unlocked", Exchange.open());
    if (active() && (busy || endingOpen || !available(page))) return close();
    refresh();
  }
  return { update: updateDesk, open, close, active, icon, watchIcons };
})();
