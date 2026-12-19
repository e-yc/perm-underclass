// Canvas-local coordinates. Keep a clear path to discoveries and avoid
// the printers, installed projects and the other two tap targets.
export const kinds = ["power", "chips", "water"];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const overlaps = (a, b) =>
  Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x)) * Math.max(0, (a.h + b.h) / 2 - Math.abs(a.y - b.y));

function fit(area, obstacles, choices, w, h, ideal, last) {
  let best,
    score = Infinity;
  for (const point of choices) {
    const box = {
      w,
      h,
      x: clamp(point.x, area.left + w / 2, area.right - w / 2),
      y: clamp(point.y, area.top + h / 2, area.bottom - h / 2),
    };
    const cost =
      dist(box, ideal) +
      (last ? 0.65 * dist(box, last) : 0) +
      obstacles.reduce((s, b) => s + (b.weight ?? 50) * overlaps(box, b), 0);
    if (cost < score) {
      best = box;
      score = cost;
    }
  }
  return best;
}

function* choices(center, first, area, step) {
  yield first;
  // Ring of nearby alternatives, then a few safe places at the edges.
  for (const r of [step, step * 1.65, step * 2.35]) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      yield { x: center.x + Math.cos(a) * r, y: center.y + Math.sin(a) * r };
    }
  }
  for (const x of [area.left, area.cx, area.right]) {
    for (const y of [area.top, area.cy, area.bottom]) yield { x, y };
  }
}

export function arrange(mode, sites, area, previous) {
  const { cx, cy, small, top, bottom } = area,
    room = bottom - top;
  const pad = small ? 4 : 9;
  const w = mode === "flow" ? (small ? 58 : 72) : small ? 82 : 108;
  const h = mode === "drones" ? (small ? 83 : 110) : mode === "flow" ? w : 46;
  const obstacles = [...area.reserved],
    result = {};
  const points = Object.values(sites);
  const mx = points.reduce((sum, p) => sum + p.x, 0) / points.length;
  const my = points.reduce((sum, p) => sum + p.y, 0) / points.length;
  if (mode !== "drones") {
    // Expose the machine itself and leave enough room for the tubes.
    const r = mode === "flow" ? 32 : 20;
    for (const p of points) obstacles.push({ x: p.x, y: p.y, w: r, h: r });
  }
  for (const kind of kinds) {
    const pt = sites[kind],
      away = Math.atan2(pt.y - my, pt.x - mx);
    let ideal;
    if (mode === "drones") {
      // The helpers stay on the near side. Leave the world centre open.
      const [dx, dy] = { power: [-0.39, 0.03], chips: [-0.09, 0.385], water: [0.39, -0.06] }[kind];
      const span = Math.min(area.right - area.left, room * 1.63);
      ideal = { x: cx + dx * span + 0.1 * (pt.x - cx), y: cy + dy * room + 0.07 * (pt.y - cy) };
    } else if (mode === "sites") {
      // Face away from the nearest unit so a lead does not run through it.
      const near = points.filter((other) => other !== pt).sort((a, b) => dist(a, pt) - dist(b, pt))[0];
      const side = Math.sign(pt.x - near.x) || 1;
      ideal = { x: pt.x + side * (small ? 58 : 87), y: pt.y + (pt.y > near.y ? 1 : -1) * (small ? 44 : 58) };
    } else {
      const length = small ? 71 : 98;
      ideal = { x: pt.x + Math.cos(away) * length, y: pt.y + Math.sin(away) * length };
    }
    const point = mode === "drones" ? ideal : pt;
    const pos = fit(area, obstacles, choices(point, ideal, area, small ? 51 : 67), w, h, ideal, previous[kind]);
    result[kind] = pos;
    obstacles.push({ ...pos, w: w + 2 * pad, h: h + 2 * pad });
  }
  return result;
}

// Wired keeps the meter in the scene. Put a single key beside it on
// the side that leaves its cable, the other keys and the find clear.
const sides = {
  left: [-1, 0, -90],
  right: [1, 0, 90],
  above: [0, -1, 0],
  below: [0, 1, 180],
};

export function wiredPins(positions, area, stage, previous = {}) {
  const pins = {},
    obstacles = [...area.reserved];
  const size = area.small ? 24 : 26;
  for (const k of kinds) {
    const p = positions[k];
    const neighbours = kinds.filter((other) => other !== k).map((other) => positions[other]);
    const cables = k === "chips" ? neighbours : [positions.chips];
    const door = k === "chips" && stage === 1;
    const preference = k === "power" || door ? "left" : k === "water" ? "right" : "below";
    // The first two racks have large, numbered doors. The desk rack
    // faces forward, so leave extra space below its projected top.
    let gap = area.small ? 21 : 26;
    if (door) gap = area.small ? 26 : 37;
    if (stage === 0) gap = k === "chips" ? (area.small ? 30 : 42) : area.small ? 24 : 33;
    let best,
      cost = Infinity;
    for (const [side, [dx, dy, angle]] of Object.entries(sides)) {
      const offset = dy ? Math.max(gap, Math.round(p.h / 2) + 5) : gap;
      const x = Math.round(p.x) + dx * offset,
        y = Math.round(p.y) + dy * offset;
      const edge = Math.min(x - area.left, area.right - x, y - area.top, area.bottom - y);
      if (edge < size / 2 + 2) continue;
      const padded = { x, y, w: size + 6, h: size + 6 };
      if (neighbours.some((b) => overlaps(padded, b)) || obstacles.some((b) => overlaps(padded, b))) continue;
      let score = side === preference ? 0 : 1;
      for (const other of cables) {
        const toward = ((other.x - p.x) * dx + (other.y - p.y) * dy) / Math.max(1, dist(p, other));
        score += 6 * Math.max(0, toward - 0.35);
      }
      // Keep the current side through small changes in camera angle.
      if (previous[k]?.side === side) score -= 1.5;
      if (score >= cost) continue;
      cost = score;
      best = { x, y, w: size, h: size, side, angle };
    }
    // A packed corner always has the original, unobstructed touch area.
    const d = Math.min(size, p.w, p.h);
    pins[k] = best || { x: Math.round(p.x), y: Math.round(p.y), w: d, h: d, side: "center" };
    obstacles.push(pins[k]);
  }
  return pins;
}

// Find a place for a temporary rate without moving any of the buttons.
// Prefer the same side as last frame while the planet rotates.
export function boostTags(controls, area, active, last = {}) {
  const obstacles = [...area.reserved];
  for (const k of kinds) {
    const p = controls[k];
    obstacles.push(p, { ...p.pin, w: p.pin.w + 8, h: p.pin.h + 8 });
  }
  const result = {};
  const w = area.small ? 88 : 98, h = area.small ? 46 : 50;
  for (const k of active) {
    const p = controls[k].pin;
    const dy = Math.round((p.h + h) / 2) + 6, dx = Math.round((p.w + w) / 2) + 6;
    const ideal = { x: p.x, y: p.y + (p.side === "below" ? dy : -dy) };
    const options = [ideal, { x: p.x, y: 2 * p.y - ideal.y }];
    for (const sign of [-1, 1]) {
      options.push({ x: p.x + sign * dx, y: p.y });
      for (const y of [-dy, dy]) options.push({ x: p.x + sign * w / 3, y: p.y + y });
    }
    let box = fit(area, obstacles, options, w, h, ideal, last[k]);
    if (obstacles.some(o => overlaps(o, box))) {
      box = fit(area, obstacles, choices(p, box, area, h + 6), w, h, ideal, last[k]);
    }
    result[k] = box;
    obstacles.push({ ...box, w: w + 6, h: h + 6 });
  }
  return result;
}

export function panelAt(target, controls, area, last, fixed = false) {
  const tight = fixed && area.right - area.left < 350;
  const w = tight ? 152 : area.small ? 180 : 206,
    h = tight ? 86 : 106;
  // An idle helper can move aside. Never cover the selected helper,
  // a discovery or an installed project with a purchase target.
  const obstacles = [
    ...area.reserved,
    ...Object.values(controls)
      .map((p) => p.pin)
      .filter(Boolean),
    ...Object.values(controls).map((p) => ({
      ...p,
      w: p.w + 12,
      h: p.h + 12,
      weight: fixed || p === target ? 50 : 0.4,
    })),
  ];
  const prefer = { x: target.x, y: target.y + (target.y > area.cy ? -1 : 1) * ((target.h + h) * 0.5 + 10) };
  const positions = [prefer, { x: target.x, y: 2 * target.y - prefer.y }];
  for (const dir of [1, -1]) {
    const x = target.x + dir * ((w + target.w) * 0.5 + 12);
    positions.push({ x, y: target.y }, { x, y: prefer.y });
  }
  positions.push(...choices(target, prefer, area, 99));
  if (last) positions.push(last);
  const box = fit(area, obstacles, positions, w, h, prefer, last);
  // A physical machine cannot move out of the way of an open panel.
  if (fixed) return box;
  const avoid = [...area.reserved, box, target];
  for (const item of Object.values(controls)) {
    if (item === target) continue;
    if (overlaps(item, box) > 0 || avoid.some((b) => overlaps(item, b) > 0)) {
      const ideal = { x: item.x, y: item.y };
      const options = [...choices(ideal, ideal, area, item.w)];
      // Also try each edge of a packed panel on a narrow screen.
      for (const block of avoid) {
        for (const side of [-1, 1]) {
          options.push({ x: block.x + side * ((block.w + item.w) / 2 + 3), y: item.y });
          options.push({ x: item.x, y: block.y + side * ((block.h + item.h) / 2 + 3) });
        }
      }
      Object.assign(item, fit(area, avoid, options, item.w, item.h, ideal));
    }
    avoid.push(item);
  }
  return box;
}
