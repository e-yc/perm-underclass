import { createBoostTags } from "./boost-tags.js";
import { kinds, panelAt } from "./layout.js";

const names = { power: "Power", chips: "Chips", water: "Water" };
const bonus = { power: "speed", chips: "copies", water: "value" };
export const icons = {
  power: "M14 1 3 14h7l-1 9 12-14h-8z",
  chips: "M8 1h2v3h4V1h2v3h4v4h3v2h-3v4h3v2h-3v4h-4v3h-2v-3h-4v3H8v-3H4v-4H1v-2h3v-4H1V8h3V4h4z M8 8v8h8V8z",
  water: "M12 1C10 5 4 10 4 15a8 8 0 0 0 16 0C20 10 14 5 12 1M7 14h2q0 3 3 3v2q-5 0-5-5",
};
const modes = {
  sites: ["Sites", "Tap a machine or its tag to boost it and see upgrades."],
  flow: ["Flow", "Tap a valve or swipe across several to boost them together."],
  drones: ["Drones", "Hold a helper to build its boost. Release to let it fade."],
  wired: ["Wired", "Tap an icon for upgrades. Swipe across icons to boost."],
  shop: ["Shop", "Buy chips below your income. Tap machines to boost."],
  dock: ["Dock", "Buy chips below the belt. Tap machines to boost."],
  rooms: ["Rooms", "Original controls. Tap a crew to boost it."],
};
const text = (el, s) => {
  if (el.textContent !== s) el.textContent = s;
};
const place = (el, p) => {
  el.style.transform = "translate(" + Math.round(p.x) + "px," + Math.round(p.y) + "px) translate(-50%,-50%)";
};

// The comparison bar only exists on a stage preview. Switching views
// moves the same purchase keys, so quotes, costs and automation stay live.
function comparisonBar(choose, query) {
  const toolbar = document.createElement("nav");
  toolbar.id = "system-tests";
  toolbar.setAttribute("aria-label", "Compare 3D controls");
  const tests = Object.entries(modes).map(
    ([mode, [name, hint]], i) =>
      '<button type="button" data-mode="' +
      mode +
      '" title="' +
      hint +
      '">' +
      (i < 4 ? "<span>" + "ABCD"[i] + "</span>" : "") +
      name +
      "</button>",
  );
  toolbar.innerHTML =
    "<strong>Playtest</strong>" +
    tests.join("") +
    '<label class="other-tests"><select aria-label="Other control layouts"><option value="" disabled>More</option></select></label>' +
    '<label><select aria-label="Test territory"></select></label><button type="button" title="Reset this test" aria-label="Reset this test">↺</button><small></small>';
  document.querySelector(".ticker").prepend(toolbar);
  const stagePicker = toolbar.querySelector('[aria-label="Test territory"]');
  const more = toolbar.querySelector(".other-tests select");
  for (const key of ["sites", "flow", "drones", "rooms"]) more.add(new Option(modes[key][0], key));
  more.onchange = () => choose(more.value);
  STAGES.forEach((s, i) => stagePicker.add(new Option(s.name, String(i))));
  stagePicker.onchange = () => {
    query.searchParams.set("stage", stagePicker.value);
    query.searchParams.delete("expand");
    location.assign(query.href);
  };
  toolbar.querySelector("[aria-label='Reset this test']").onclick = () => location.reload();
  for (const b of toolbar.querySelectorAll("[data-mode]")) b.onclick = () => choose(b.dataset.mode);
  return { toolbar, stagePicker, more };
}

export function createControls(compare) {
  const root = document.documentElement,
    viewport = $("viewport"),
    infra = $("infra");
  const query = compare ? new URL(location.href) : null;
  const { toolbar, stagePicker, more } = compare ? comparisonBar(choose, query) : {};
  const layer = document.createElement("div");
  layer.id = "world-systems";
  viewport.append(layer);
  const items = {};
  let layout = compare ? null : "shop",
    mode = "wired",
    buying = true,
    focused,
    menuBox,
    menuSize;
  let panel, title, detail, surge;
  if (compare) {
    panel = document.createElement("div");
    panel.id = "system-panel";
    panel.innerHTML =
      '<header><b></b><span></span><button type="button" aria-label="Close upgrades">×</button></header><div class="readings"></div>';
    panel.querySelector("button").onclick = () => focus(null);
    title = panel.querySelector("b");
    detail = panel.querySelector(".readings");
    surge = panel.querySelector("header span");
  }

  const tapHint = {
    power: "Speed up automatic printing",
    chips: "Make more copies per click and print",
    water: "Raise sale prices and refill faster",
  };
  for (const k of kinds) {
    const trigger = document.createElement("button");
    trigger.type = "button";
    const hint = tapHint[k] + ". Tap again to keep the boost going.";
    trigger.dataset.system = k;
    trigger.onkeydown = (e) => {
      if (e.repeat && e.key === "Enter") e.preventDefault();
    };
    trigger.innerHTML =
      '<span class="tag-face"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="' +
      icons[k] +
      '"/></svg><b></b></span><em></em>';
    const incomeRow = $("boostIncome").querySelector('[data-boost-source="' + k + '"]');
    incomeRow.prepend(trigger.querySelector("svg").cloneNode(true));
    incomeRow.title = tapHint[k] + ". Tap to boost for free.";
    incomeRow.onclick = () => activate(k);
    incomeRow.onkeydown = trigger.onkeydown;
    trigger.onclick = (e) => {
      if (!e.detail || (!repeated && !swipe?.visited.size)) activate(k);
      repeated = false;
      swipe = null;
    };
    trigger.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      swipe = null;
      repeated = false;
      if (mode === "sites") return;
      if (mode === "drones") {
        trigger.setPointerCapture(e.pointerId);
        endHold();
        hold = setInterval(() => {
          repeated = true;
          activate(k);
        }, 465);
        return;
      }
      trigger.setPointerCapture(e.pointerId);
      swipe = { id: e.pointerId, start: k, x: e.clientX, y: e.clientY, visited: new Set() };
    };
    trigger.onpointermove = trace;
    trigger.onpointerup = () => {
      if (swipe) swipe.ended = true;
      trail.hidden = true;
      endHold();
    };
    trigger.onlostpointercapture = () => {
      if (swipe) swipe.ended = true;
      trail.hidden = true;
      endHold();
    };
    trigger.onpointercancel = () => {
      swipe = null;
      trail.hidden = true;
      endHold();
    };
    const wire = document.createElement("i");
    wire.className = "site-lead";
    wire.dataset.lead = k;
    layer.append(wire, trigger);
    const crew = infra.querySelector('[data-crew="' + k + '"]');
    if (compare && k !== "chips") {
      crew.parentElement.querySelector(".buy-heading").prepend(trigger.querySelector("svg").cloneNode(true));
    }
    items[k] = {
      trigger,
      incomeRow,
      hint,
      wire,
      row: crew.closest(".machine"),
      face: trigger.querySelector(".tag-face"),
      value: trigger.querySelector("b"),
      effect: trigger.querySelector("em"),
    };
  }
  const drawTags = compare ? createBoostTags(layer, items) : null;
  // A single pass charges each valve at most once. Releasing a
  // captured drag cannot fire a purchase or a second synthetic tap.
  let swipe,
    hold,
    repeated = false;
  function endHold() {
    clearInterval(hold);
  }
  window.addEventListener("blur", endHold);
  document.addEventListener("visibilitychange", endHold);
  const trail = document.createElement("i");
  trail.className = "swipe-trail";
  trail.hidden = true;
  layer.append(trail);
  function near(e, el) {
    const r = el.getBoundingClientRect();
    return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) <= r.width * 0.6;
  }
  function trace(e) {
    if (swipe?.id !== e.pointerId || swipe.ended || !e.buttons) return;
    const start = items[swipe.start].trigger.getBoundingClientRect();
    const x = start.left + start.width / 2,
      y = start.top + start.height / 2;
    if (!swipe.visited.size && Math.hypot(e.clientX - swipe.x, e.clientY - swipe.y) < 10) return;
    // A swipe is a pure boost. Keep the pipes visible under the finger.
    if (focused) focus(null);
    trail.hidden = mode === "wired";
    trail.style.left = x + "px";
    trail.style.top = y + "px";
    trail.style.width = Math.hypot(e.clientX - x, e.clientY - y) + "px";
    trail.style.transform = "rotate(" + Math.atan2(e.clientY - y, e.clientX - x) + "rad)";
    for (const kind of [swipe.start, ...kinds]) {
      if (swipe.visited.has(kind)) continue;
      const { trigger, face } = items[kind];
      if (kind !== swipe.start && !near(e, trigger) && !(mode === "wired" && near(e, face))) continue;
      swipe.visited.add(kind);
      boostMachine(kind);
    }
  }

  function focus(k) {
    if (!panel || k === focused) return;
    if (focused) {
      const row = items[focused].row;
      row.classList.remove("engaged");
      row.style.removeProperty("transform");
      row.style.removeProperty("width");
      items[focused].trigger.setAttribute("aria-expanded", "false");
    }
    focused = k;
    menuBox = null;
    if (!k) {
      panel.remove();
      return;
    }
    const { row, trigger } = items[k];
    trigger.setAttribute("aria-expanded", "true");
    row.classList.add("engaged");
    row.prepend(panel);
    text(title, names[k]);
  }
  function activate(k) {
    if (mode === "rooms" || infra.classList.contains("hidden")) return;
    if (!buying) focus(k);
    boostMachine(k);
  }
  function choose(next) {
    if (!Object.hasOwn(modes, next)) next = "sites";
    if (next === layout) return;
    layout = next;
    focus(null);
    buying = next === "shop" || next === "dock";
    mode = buying ? "wired" : next;
    endHold();
    trail.hidden = true;
    swipe = null;
    if (buying) root.dataset.buy = next;
    else delete root.dataset.buy;
    if (mode === "rooms") delete root.dataset.inWorld;
    else root.dataset.inWorld = mode;
    if (next === "shop") $("effNote").before(infra);
    else if (next === "dock" || mode === "rooms") $("colMain").append(infra);
    else viewport.append(infra);
    placeAutomation(next);
    for (const [kind, { trigger, row }] of Object.entries(items)) {
      for (const button of row.querySelectorAll(".machine-keys button")) {
        if (buying)
          button.setAttribute(
            "aria-describedby",
            kind === "chips" ? "buyCount" : next === "shop" ? "shopWaterLabel" : "buy-" + kind,
          );
        else button.removeAttribute("aria-describedby");
      }
      if (buying) {
        trigger.removeAttribute("aria-expanded");
        trigger.removeAttribute("aria-controls");
      } else {
        trigger.setAttribute("aria-controls", "system-panel");
        trigger.setAttribute("aria-expanded", "false");
      }
    }
    layer.hidden = mode === "rooms";
    toolbar.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === next));
    more.value = mode === "wired" ? "" : next;
    text(toolbar.querySelector("small"), modes[next][1]);
    query.searchParams.set("systems", next);
    history.replaceState(null, "", query.href);
    update();
  }
  if (compare) {
    document.addEventListener("pointerdown", (e) => {
      if (!layer.contains(e.target) && !infra.contains(e.target)) focus(null);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && focused) {
        items[focused].trigger.focus({ preventScroll: true });
        focus(null);
      }
    });
    choose(query.searchParams.get("systems"));
  }

  const highlighted = () => kinds.find(k =>
    items[k].trigger.matches(":hover,:focus-visible") ||
    (layout === "shop" && items[k].incomeRow.matches(":hover,:focus-visible"))
  );
  function draw(area, positions, sites, charges, levels) {
    drawTags?.(area, positions, charges, layout === "dock");
    if (focused) {
      // Keep the key under a held pointer even as the globe turns.
      const key = items[focused].row,
        size = area.right + ":" + area.bottom;
      if (!key.matches(":active") || !menuBox || menuSize !== size) {
        menuBox = panelAt(positions[focused], positions, area, menuBox, mode === "wired");
        menuSize = size;
        key.style.width = menuBox.w + "px";
        place(key, menuBox);
      }
    }
    const readings = {
      power: $("powerHave").textContent,
      chips: $("gpuCount").textContent,
      water: $("waterNote").textContent,
    };
    if (toolbar && mode === "wired") {
      const k = focused || highlighted();
      text(toolbar.querySelector("small"), k ? names[k] + "  " + readings[k] : modes[layout][1]);
    }
    for (const k of kinds) {
      const { trigger, incomeRow, wire, value, effect } = items[k],
        p = positions[k],
        target = sites[k];
      if (layout === "shop") {
        incomeRow.classList.toggle("linked", trigger.matches(":hover,:focus-visible"));
        trigger.classList.toggle("linked", incomeRow.matches(":hover,:focus-visible"));
      }
      const amount = Math.max(1, Math.round(charges[k] * (k === "chips" ? 100 : 50)));
      const extra = charges[k] ? "+" + amount + "% " + bonus[k] : "";
      const short = mode === "flow" || area.small;
      const label =
        short && k === "chips"
          ? $("gpuNow").textContent
          : mode === "flow" && k === "power"
            ? readings[k].replace(" kW", "")
            : readings[k];
      text(value, label);
      text(effect, extra);
      const hint =
        names[k] + ", " + readings[k] + ". " + (buying ? items[k].hint : "Tap for " + bonus[k] + " and upgrades.");
      if (trigger.getAttribute("aria-label") !== hint) trigger.setAttribute("aria-label", hint);
      trigger.style.setProperty("--level", 100 * levels[k] + "%");
      trigger.style.setProperty("--charge", charges[k]);
      trigger.style.width = p.w + "px";
      trigger.style.height = p.h + "px";
      place(trigger, p);
      if (p.pin) {
        const pin = p.pin;
        trigger.style.setProperty("--pin-size", pin.w + "px");
        trigger.style.setProperty("--pin-x", pin.x - Math.round(p.x) + "px");
        trigger.style.setProperty("--pin-y", pin.y - Math.round(p.y) + "px");
        trigger.style.setProperty("--pin-turn", (pin.angle || 0) + "deg");
        trigger.classList.toggle("pin-centered", pin.side === "center");
      }
      const x = p.x - target.x,
        y = p.y - target.y,
        len = Math.hypot(x, y);
      wire.style.width = len + "px";
      wire.style.transform = "translate(" + target.x + "px," + target.y + "px) rotate(" + Math.atan2(y, x) + "rad)";
      wire.hidden = mode === "wired" || mode === "drones" || len < 12;
      if (focused === k) {
        const note = k === "chips" ? $("gpuNote") : k === "water" ? $("waterGain") : $("powerNote");
        text(detail, readings[k] + "  ·  " + note.textContent);
        text(surge, extra || "Tap for " + bonus[k]);
      }
    }
  }
  return {
    stagePicker,
    get mode() {
      return mode;
    },
    get interacting() {
      return !!focused || (!!swipe && !swipe.ended);
    },
    get highlighted() {
      return highlighted();
    },
    get focused() {
      return focused;
    },
    layer,
    activate,
    draw,
    close: () => {
      endHold();
      focus(null);
    },
  };
}
