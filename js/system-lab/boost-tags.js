import { boostTags, kinds } from "./layout.js";

const effect = { power: "Faster prints", chips: "Extra copies", water: "Higher prices" };

// Display only. The machine and its pin stay in charge of pointer input.
export function createBoostTags(layer, items) {
  const labels = {};
  const canHover = matchMedia("(hover: hover)");
  for (const k of kinds) {
    const el = document.createElement("div");
    el.className = "boost-tag";
    el.id = "boost-" + k;
    el.dataset.lead = k;
    el.hidden = true;
    el.innerHTML = '<span></span><strong data-boost-gain="' + k + '"></strong><i></i>';
    const caption = el.querySelector("span");
    caption.append(items[k].trigger.querySelector("svg").cloneNode(true), effect[k]);
    layer.append(el);
    labels[k] = { el, number: el.querySelector("strong"), last: 0, peak: 0 };
  }

  let previous = {};
  return function drawTags(area, controls, charges, enabled) {
    const active = kinds.filter((k) => {
      const { trigger } = items[k],
        { el } = labels[k];
      const show =
        enabled && (charges[k] || trigger.matches(":focus-visible") || (canHover.matches && trigger.matches(":hover")));
      if (show && el.hidden) {
        el.hidden = false;
        trigger.setAttribute("aria-describedby", el.id);
      } else if (!show && !el.hidden) {
        el.hidden = true;
        trigger.removeAttribute("aria-describedby");
      }
      return show;
    });
    // On the shortest phones there is only one row of space around
    // the pins. Borrow the territory heading until the last tap expires.
    const compact = area.small && area.bottom - area.top < 166;
    layer.classList.toggle("boost-row", compact && !!active.length);
    if (!active.length) {
      previous = {};
      return;
    }
    let boxes;
    if (compact) {
      boxes = {};
      const step = Math.min((area.right - area.left) / 3, 106);
      for (const [i, k] of kinds.entries()) {
        boxes[k] = { x: area.cx + (i - 1) * step, y: area.top - 32, w: step - 6, h: 46 };
      }
    } else boxes = boostTags(controls, area, active, previous);
    const gains = boostIncome();
    for (const k of active) {
      const label = labels[k],
        { el, number } = label;
      const pin = controls[k].pin,
        box = boxes[k];
      const level = charges[k];
      if (!previous[k] || level > label.last) label.peak = level;
      label.last = level;
      const value = level ? "+" + copyDollars(gains[k]) + "/s" : "Tap to boost";
      if (number.textContent !== value) number.textContent = value;
      el.classList.toggle("idle", !level);
      el.style.transform = "translate(" + Math.round(box.x - box.w / 2) + "px," + Math.round(box.y - box.h / 2) + "px)";
      el.style.width = box.w + "px";
      el.style.height = box.h + "px";
      el.style.setProperty("--left", level ? level / label.peak : 0);
      if (compact) continue;
      const dx = pin.x - box.x,
        dy = pin.y - box.y;
      el.style.setProperty("--link", Math.hypot(dx, dy) + "px");
      el.style.setProperty("--angle", Math.atan2(dy, dx) + "rad");
    }
    previous = boxes;
  };
}
