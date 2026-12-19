// Each slot is one piece of equipment. Several upgrades can improve the
// same piece. Keep their effects separate from the game's global multipliers.
import { drawEquipment, equipmentGroups } from "./upgrade-visuals.js";

const names = { processors: "Processor rack", cooling: "Cooling system", business: "Shipping station", crates: "Chip supply" };
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function equipmentDetails(key, items, auto, lab = false) {
  const total = stat => items.reduce((value, p) => value * (p.fx[stat] ?? 1), 1);
  const less = stat => number.format((1 - total(stat)) * 100) + "%";
  const title = items.length > 1 ? names[key] : items[0].name;
  const effects = [], info = [];
  if (total("compute") > 1) effects.push("Chip output ×" + number.format(total("compute")));
  if (total("prompt") > 1) effects.push("Printer output and click earnings ×" + number.format(total("prompt")));
  if (total("rev") > 1) effects.push("Copy prices ×" + number.format(total("rev")));
  const capacity = Math.max(...items.map(p => p.fx.basketSize || 0));
  if (capacity) effects.push("Boxes hold up to " + capacity + " prints.");
  if (total("waterUse") < 1) effects.push("Overclocks use " + less("waterUse") + " less water.");
  if (total("gpuCost") < 1) {
    effects.push("New chips cost " + less("gpuCost") + " less.");
    if (lab) info.push("Any extra power costs the usual price.");
  }
  for (const p of items) {
    if (p.id === "newsroom") info.push("Unlocks news and halves the wait between sales surges.");
    if (p.id === "ipo") info.push("Unlocks trading and lists FEED shares.");
    if (p.final) info.push("Completes the game.");
    const mode = p.fx.auto;
    if (mode) {
      const state = auto[mode] ? "on" : "off";
      effects.push({ water: "Double refill speed", power: "Auto overclock", gpu: "Auto chip installs" }[mode] + " · " + state);
      info.push({
        water: "Doubles the free water you get over time. World clicks also add water.",
        power: "Doubles chip output for 15 seconds whenever there's enough water. Never spends cash.",
        gpu: lab ? "Spends up to 10% of new printer income to install chips and any power they need." :
          "Spends up to 10% of new printer income on chips. Toggle Auto-buy chips in the menu.",
      }[mode]);
    }
  }
  return { title, effects, info };
}

export function makeEquipment(renderer) {
  const panel = document.getElementById("installed"), grid = document.getElementById("equipment");
  const tip = document.getElementById("equipmentTip");
  let current = null;
  function hide() {
    if (!current) return;
    current.button.classList.remove("inspecting");
    current.button.removeAttribute("aria-describedby");
    current = null;
    tip.hidden = true;
  }
  function inspect(slot) {
    hide();
    hideNote(); // clear any lingering purchase receipt
    current = slot;
    const { button, items, text } = slot;
    button.classList.add("inspecting");
    button.setAttribute("aria-describedby", tip.id);
    tip.replaceChildren();
    const add = (tag, words, parent = tip) => {
      const el = document.createElement(tag);
      el.textContent = words;
      parent.append(el);
      return el;
    };
    add("b", text.title);
    for (const effect of text.effects) add("strong", effect);
    for (const line of text.info) add("span", line);
    if (items.length > 1) {
      const list = add("ul", "");
      for (const { name, fx } of items) {
        const value = fx.compute || fx.rev;
        const amount = value ? "×" + value : fx.auto ? (slot.enabled ? "On" : "Off") : fx.gpuCost || fx.waterUse ? "−" + Math.round(100 * (1 - (fx.gpuCost || fx.waterUse))) + "%" : "";
        add("em", amount, add("li", name, list));
      }
    }
    tip.hidden = false;
    tip.scrollTop = 0;
    placeTip(button);
  }
  function placeTip(button) {
    const box = button.getBoundingClientRect(), edge = grid.getBoundingClientRect().right;
    const beside = innerWidth - edge >= tip.offsetWidth + 20;
    const top = document.querySelector(".ticker").getBoundingClientRect().bottom + 8;
    const above = box.top - top - 10, below = innerHeight - box.bottom - 18;
    tip.style.maxHeight = (beside ? innerHeight - top - 8 : Math.max(above, below)) + "px";
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const x = beside ? edge + 12 : box.left + (box.width - w) / 2;
    const placeAbove = above >= h || above >= below;
    const y = beside ? box.top - 4 : placeAbove ? box.top - h - 10 : box.bottom + 10;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + "px";
    tip.style.top = Math.max(top, Math.min(innerHeight - h - 8, y)) + "px";
  }
  const slots = Object.entries(equipmentGroups).map(([key, ids]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.hidden = true;
    button.dataset.key = key;
    const slot = { key, ids, button, signature: "" };
    button.onpointerenter = e => { if (e.pointerType !== "touch") inspect(slot); };
    button.onpointerleave = e => { if (e.pointerType !== "touch" && current === slot) hide(); };
    button.onfocus = () => { if (button.matches(":focus-visible")) inspect(slot); };
    button.onblur = () => { if (current === slot) hide(); };
    button.onclick = e => {
      if (current === slot && e.pointerType === "touch") hide();
      else inspect(slot);
    };
    grid.append(button);
    return slot;
  });
  document.addEventListener("pointerdown", e => {
    if (!current) return;
    if (tip.contains(e.target)) e.preventDefault(); // retain focus while scrolling the list
    else if (!grid.contains(e.target)) hide();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") hide(); });
  window.addEventListener("scroll", e => {
    if (!current || e.target === tip) return;
    // Tab can scroll the rail just after focus opens the tooltip.
    if (e.target === grid && current.button.matches(":focus-visible")) {
      const box = current.button.getBoundingClientRect(), rail = grid.getBoundingClientRect();
      if (box.bottom > rail.top && box.top < rail.bottom) return placeTip(current.button);
    }
    hide();
  }, true);
  window.addEventListener("resize", hide);
  window.addEventListener("blur", hide);

  // Called by the normal UI refresh. Render a new thumbnail only on purchase
  // or restore, and leave the focused button in place across updates.
  return (owned, auto) => {
    let visible = false;
    for (const slot of slots) {
      const { key, ids, button } = slot;
      const signature = ids.filter(id => owned[id] && activeProject(projectById(id))).join(" ");
      if (signature) visible = true;
      const changed = signature !== slot.signature;
      if (changed) {
        slot.signature = button.dataset.projects = signature;
        button.hidden = !signature;
        if (!signature) { if (current === slot) hide(); continue; }
        slot.items = signature.split(" ").map(projectById);
        slot.mode = slot.items.find(p => p.fx.auto)?.fx.auto;
        const picture = document.createElement("canvas");
        drawEquipment(renderer, picture, key, owned);
        button.replaceChildren(picture);
        if (slot.items.length > 1) {
          const count = document.createElement("sup");
          count.textContent = slot.items.length;
          button.append(count);
        }
      }
      if (!signature || (!changed && slot.enabled === auto[slot.mode])) continue;
      slot.enabled = auto[slot.mode];
      if (slot.mode) button.dataset.auto = slot.enabled ? "on" : "off";
      else delete button.dataset.auto;
      slot.text = equipmentDetails(key, slot.items, auto, SYSTEMS_LAB);
      button.setAttribute("aria-label", [slot.text.title, ...slot.text.effects].join(". "));
      if (current === slot) inspect(slot);
    }
    panel.hidden = !visible;
  };
}
