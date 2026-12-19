// Phone layout keeps the game on screen. Only the controls move between
// the stacked page and the sheet, so every quote and purchase stays live.
const Phone = (() => {
  const byId = id => document.getElementById(id);
  const dock = byId("phoneDock"), layer = byId("phoneLayer"), sheet = byId("phoneSheet");
  const side = byId("side"), feed = byId("feedCard"), viewport = byId("viewport");
  const buttons = [...dock.querySelectorAll("button")];
  const media = matchMedia("(max-width: 999px), (pointer: coarse) and (max-width: 1199px), (pointer: coarse) and (max-height: 540px)");
  const enabled = () => !SYSTEMS_LAB && media.matches;
  const titles = { chips: "Buy chips", upgrades: "Upgrades", train: "Train a PC" };
  let open = null, mobile = false, mounted = false;
  const ticker = document.querySelector(".ticker");
  // Before news unlocks, the shortcuts float beside the territory offer.
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width) viewport.style.setProperty("--shortcuts", Math.ceil(entry.contentRect.width) + "px");
  }).observe(ticker);

  function select(button, focus = false) {
    const old = open;
    open = button;
    if (old) old.setAttribute("aria-expanded", "false");
    hideNote();
    layer.hidden = !button;
    viewport.inert = !!button;
    if (!button) {
      if (focus) old?.focus({ preventScroll: true });
      return;
    }
    button.setAttribute("aria-expanded", "true");
    const page = button.dataset.panel;
    sheet.dataset.page = page;
    byId("phoneTitle").textContent = titles[page];
    byId("colUp").scrollTop = 0;
    feed.scrollTop = 0;
    if (focus) byId("phoneClose").focus({ preventScroll: true });
  }
  const close = focus => { if (open) select(null, focus); };
  for (const b of buttons) b.onclick = e => select(open === b ? null : b, !e.detail);
  byId("phoneClose").onclick = () => close(true);
  byId("phoneShade").onclick = () => close();
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") close(true);
  });
  ticker.addEventListener("pointerdown", () => close());
  // Drag the handle down to close without intercepting list scrolling.
  const handle = sheet.querySelector("header");
  let start;
  handle.onpointerdown = e => {
    if (e.target.closest("button") || !e.isPrimary) return;
    start = e.clientY;
    handle.setPointerCapture(e.pointerId);
  };
  handle.onpointerup = e => {
    if (start != null && e.clientY - start > 32) close();
    start = null;
  };
  handle.onpointercancel = () => { start = null; };

  function layout() {
    const next = enabled();
    if (mobile !== next) {
      mobile = next;
      document.documentElement.classList.toggle("phone", mobile);
      byId("statClick").lastElementChild.textContent = mobile ? "per tap" : "per click";
    }
    const show = mobile && !!G.slots;
    if (show === mounted) return;
    mounted = show;
    dock.hidden = !show;
    if (show) sheet.append(side, feed);
    else {
      close();
      dock.before(side);
      byId("colMain").append(feed);
    }
  }

  function refresh(on) {
    layout();
    if (!mounted) return;
    if (open && (Studio.active() || endingOpen || holding())) close();
    const chips = byId("dockChips"), train = byId("dockTrain");
    chips.hidden = !on.gpu;
    train.hidden = !on.bay;
    const ready = byId("projects").querySelectorAll(".proj:not(.poor)").length
      + (byId("utilityBuys").classList.contains("hidden") ? 0 :
        byId("utilityBuys").querySelectorAll(".utility-buy:not([hidden]):not(.poor):not(:disabled)").length);
    set("dockReady", ready ? ready + " ready" : "View all");
    byId("dockUpgrades").classList.toggle("ready", ready > 0);
    byId("dockUpgrades").hidden = !on.gpu && byId("colUp").classList.contains("hidden") && byId("installed").hidden;
    if (on.gpu) {
      set("dockCount", compact(G.gpus) + " / " + compact(cap()));
      chips.classList.toggle("ready", !byId("chipBuy").matches(".poor, :disabled"));
    }
    if (on.bay) {
      const p = nextFeed();
      const available = p && p.stage <= G.stage;
      set("dockSource", available ? p.name.replace(/^Your /, "") : "All trained");
      train.classList.toggle("ready", available && !byId("feedMeter").disabled);
    }
    if (open?.hidden) close();
  }

  return { enabled, refresh, close, panel: () => open?.dataset.panel };
})();
