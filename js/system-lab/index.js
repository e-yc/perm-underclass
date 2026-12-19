import { createControls } from "./controls.js";
import { arrange, kinds } from "./layout.js";
import { createWired } from "./wired.js";

export function createSystems(deps, comparison) {
  const { camera, scene, calm, sourcePoint } = deps;
  const controls = createControls(!!comparison);
  const views = { ...comparison?.views, wired: createWired(deps) };
  for (const { group } of Object.values(views)) {
    group.visible = false;
    scene.add(group);
  }
  const infra = $("infra");
  let positions = {},
    sites,
    rect,
    lastMode,
    lastStage,
    wiredField;
  function step(cur, env, time, dt, lineH, art, transitioning) {
    const { mode, stagePicker } = controls;
    if (stagePicker && stagePicker.selectedIndex !== cur.stage) stagePicker.selectedIndex = cur.stage;
    const visible = mode !== "rooms" && !transitioning && !infra.classList.contains("hidden");
    const field = visible && mode === "wired" ? cur.f : null;
    if (field !== wiredField) {
      wiredField?.wired(false);
      field?.wired(true);
      wiredField = field;
    }
    for (const k in views) views[k].group.visible = visible && mode === k;
    controls.layer.hidden = !visible;
    if (!visible) {
      sites = null;
      controls.close();
      return;
    }
    if (lastMode !== mode || lastStage !== cur.stage) {
      controls.close();
      positions = {};
      lastMode = mode;
      lastStage = cur.stage;
    }
    rect = env.rect;
    const { cw, ch, inset } = env,
      small = cw <= 700;
    const left = inset.l + 6,
      right = cw - inset.r - 8,
      top = inset.t + 5,
      bottom = ch - lineH - inset.b - 8;
    const reserved = [];
    if (mode === "wired") {
      const find = deps.sourceBounds();
      if (find) reserved.push(find);
    } else if (art) {
      const size = small ? 33 : 54,
        p = sourcePoint(art, size);
      if (p) reserved.push({ x: p.x - rect.left, y: p.y - rect.top, w: 2 * size + 10, h: 2 * size + 10 });
    }
    if (document.documentElement.dataset.layout === "stage") {
      const score = document.querySelector(".score").getBoundingClientRect();
      reserved.push({
        x: (score.right - rect.left) * 0.5,
        y: (score.bottom - rect.top) * 0.5,
        w: score.right - rect.left + 15,
        h: score.bottom - rect.top + 12,
      });
    }
    const area = { left, right, top, bottom, small, cx: (left + right) / 2, cy: (top + bottom) / 2, reserved };
    if (mode === "wired") {
      ({ sites, positions } = views.wired.pose(cur, env, area, controls.interacting));
      if (!sites) {
        controls.layer.hidden = true;
        controls.close();
        views.wired.group.visible = false;
        return;
      }
    } else {
      sites = comparison.locate(cur, env, area);
      positions = arrange(mode, sites, area, positions);
    }
    const charges = { power: crewLevel("power"), chips: crewLevel("chips"), water: crewLevel("water") };
    const levels = {
      power:
        G.gpus > G.power
          ? powerEff()
          : G.clockLeft > 0
            ? G.clockLeft / CLOCK_SECONDS
            : G.gpus
              ? Math.min(1, G.water / clockCost())
              : 0,
      chips: G.gpus / cap(),
      water: G.water / tankCap(),
    };
    if (mode === "wired") levels.power = G.power ? powerEff() : 0;
    controls.draw(area, positions, sites, charges, levels);
    const px = (2 * camera.position.distanceTo(sites.chips.p)) / (ch * camera.projectionMatrix.elements[5]);
    const state = {
      power: sites.power.p,
      chips: sites.chips.p,
      water: sites.water.p,
      stage: cur.stage,
      globe: cur.globe,
      radius: cur.ball || 10,
      scale: cur.g.scale,
      time,
      dt,
      levels,
      chipCount: G.gpus,
      charges,
      calm,
      px,
      focused: controls.focused,
    };
    if (mode === "sites") views.sites.update(sites, cur.globe, px, charges, time, calm);
    if (mode === "wired") views.wired.update(state, sites, controls.highlighted);
    if (mode === "flow") views.flow.update(state);
    if (mode === "drones") views.drones.update(state, positions, sites, camera, env, small);
  }
  function tapAt(x, y) {
    if (!sites || controls.mode === "drones") return false;
    let hit,
      best = 18;
    for (const k of kinds) {
      const d = Math.hypot(x - rect.left - sites[k].x, y - rect.top - sites[k].y);
      if (d < best) {
        hit = k;
        best = d;
      }
    }
    if (hit) controls.activate(hit);
    return !!hit;
  }
  return {
    step,
    tapAt,
    site: (kind) => sites?.[kind]?.p,
    mounted: (i) => controls.mode === "wired" && kinds.some((k) => sites?.[k].id === i),
  };
}
