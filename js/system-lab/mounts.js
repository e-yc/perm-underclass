import * as THREE from "../../vendor/three.module.min.js";

const vec = (...args) => new THREE.Vector3(...args);
const matrix = () => new THREE.Matrix4();
const Y = THREE.Object3D.DEFAULT_UP;
// Prefer front doors in rooms with aisles, then roofs in wider territories.
const frontWeight = [2.1, 3.2, 5.3, 5.3, 0, 0.4];
const { clamp } = THREE.MathUtils;
const overlap = (p, b, pad) =>
  Math.abs(p.x - b.x) < (p.w + b.w) / 2 + pad && Math.abs(p.y - b.y) < (p.h + b.h) / 2 + pad;
const at = (frame, x = 0, y = 0, z = 0) => vec(x, y, z).applyMatrix4(frame);

// A frame is in territory coordinates until the final selection. The dial
// and cable jack can be different parts of the same piece of equipment.
function plant(kind, stage, outlet) {
  const { site, frame, p } = outlet;
  if (!site) return { frame: matrix().setPosition(p), type: "socket", face: p, jack: p };
  const parts = site.parts;
  if (kind === "water") {
    const vessel = parts.find((v) => v.c === "glass") || parts.find((v) => v.lvl === "all");
    const tank = frame.clone().multiply(vessel.L);
    return { frame: tank, type: stage === 10 ? "ice" : "tank", face: at(tank, 0, 0.16), jack: at(tank, 0, 0.48) };
  }
  const lamps = parts.filter((v) => v.c === "led");
  const face =
    stage === 1
      ? at(frame, 0, 1.85)
      : stage === 2
        ? at(frame, 0, 2.15, 0.28)
        : stage === 3
          ? at(frame, 0, 1.25, 0.35)
          : stage === 4
            ? at(frame, 0, site.tap[1] - 0.5)
            : p;
  return { frame: frame.clone(), lamps, parts, stage, face, jack: p, type: "plant" };
}

function desktop(plug, glass) {
  const charger = matrix().makeScale(0.8, 0.4, 0.55).setPosition(plug.x, 0.2, plug.z);
  const tank = matrix().makeScale(glass.scale.x, glass.scale.y, glass.scale.z).setPosition(glass.position);
  return {
    power: { frame: charger, type: "plug", face: at(charger, 0, 0.24, 0.45), jack: at(charger, 0.48, 0.05, 0.32) },
    water: { frame: tank, type: "tank", face: at(tank), jack: at(tank, 0.45, 0.32) },
  };
}

// Preserve an actual minimum hit area even when a whole tower is a few
// pixels wide. It can shrink to avoid a discovery but never moves the art.
function hitBox(x, y, w, h, area, avoid) {
  // For very small equipment let the hit box extend farther into the
  // free aisle. The light must still be inside its own touch target.
  const fits = (b) =>
    b.x - b.w / 2 >= area.left &&
    b.y - b.h / 2 >= area.top &&
    b.x + b.w / 2 <= area.right &&
    b.y + b.h / 2 <= area.bottom &&
    !avoid.some((a) => overlap(b, a, 1.2));
  const box = { x, y, w, h };
  while (true) {
    if (fits(box)) return box;
    if (box.w === 24 && box.h === 24) break;
    box.w = Math.max(24, box.w - 4);
    box.h = Math.max(24, box.h - 5);
  }
  for (const delta of [5, 10]) {
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      box.x = x + dx * delta;
      box.y = y + dy * delta;
      if (fits(box)) return box;
    }
  }
}

export function mounts({ camera, plug, liftAt, moon }) {
  let last = {},
    territory;
  const proj = vec(),
    toward = vec(),
    normal = vec(),
    z = vec(),
    point = vec(),
    base = vec();
  return function locate(cur, env, area, locked) {
    const { cw, ch } = env,
      { f, globe, stage } = cur;
    if (territory !== cur) {
      territory = cur;
      last = {};
    }
    z.setFromMatrixColumn(camera.matrixWorld, 2);
    const unit = 2 / (ch * camera.projectionMatrix.elements[5]);
    const chosen = {},
      avoid = area.reserved.slice();
    if (moon.visible && moon.position.dot(z) > 0) {
      const w = (2.25 * moon.scale.x) / (toward.subVectors(camera.position, moon.position).dot(z) * unit);
      proj.copy(moon.position).project(camera);
      avoid.push({ x: (1 + proj.x) * cw * 0.5, y: (1 - proj.y) * ch * 0.5, w, h: w });
    }
    const span = Math.min((area.right - area.left) * 0.82, (area.bottom - area.top) * 0.86);
    const desk = stage === 0 ? desktop(plug, cur.glass) : null;
    const fields = [f, ...(cur.regionFields || [])];
    const world = matrix().scale(cur.g.scale);
    for (const kind of ["power", "water", "chips"]) {
      const chips = kind === "chips";
      const tx = area.cx + span * (chips ? 0 : kind === "water" ? 0.27 : -0.27);
      const ty = area.cy + span * (chips ? (globe ? 0.17 : 0.21) : globe ? -0.08 : 0.03);
      let best,
        score = Infinity;
      function consider(face, id, priority, make, dimension = 0) {
        point.copy(face).multiply(cur.g.scale);
        toward.subVectors(camera.position, point);
        const depth = toward.dot(z);
        if (depth <= camera.near) return;
        const facing = globe ? normal.copy(point).normalize().dot(toward.normalize()) : 1;
        if (facing < (stage === 12 ? 0.12 : 0.23)) return;
        proj.copy(point).project(camera);
        if (Math.abs(proj.z) > 1) return;
        const x = (1 + proj.x) * cw * 0.5,
          y = (1 - proj.y) * ch * 0.5;
        const px = depth * unit;
        const hit = area.small && stage <= 3 ? (stage === 2 || stage === 3 ? 28 : 34) : 40;
        const h = dimension > 0 ? clamp(dimension / px, hit, 86) : hit;

        let cost = priority + Math.hypot(x - tx, y - ty) + Math.max(0, 0.72 - facing) * 310;
        if (chips) {
          cost += Math.max(0, ty - y) * (frontWeight[stage] || 0);
          if (stage === 1) cost += Math.max(0, x - area.cx) * 3.8;
        }
        if (stage === 12) cost += Math.max(0, 0.8 - facing) * 380;
        for (const prev of Object.values(chosen))
          cost += 2.5 * Math.max(0, Math.min(108, 0.23 * span) - Math.hypot(x - prev.x, y - prev.y));
        if (last[kind] === id) cost -= locked ? 3000 : stage < 4 ? 20 : 80;
        if (cost >= score) return;
        const box = hitBox(x, y, hit, h, area, avoid);
        if (!box) return;
        score = cost;
        best = { ...box, id, px, make, face: face.clone() };
      }
      function offer(part, id, priority, height = 0) {
        consider(part.face, id, priority, () => part, height);
      }
      if (!chips) {
        if (desk) {
          offer(desk[kind], "desktop", 0, kind === "water" ? 1.55 : 0);
          if (kind === "water") offer({ ...desk.water, face: at(desk.water.frame, 0, 0.48) }, "glassRim", 130);
        }
        if (kind === "water" && cur.waterTower) {
          const tower = cur.waterTower;
          tower.updateMatrix();
          const frame = tower.matrix.clone().multiply(tower.userData.band);
          offer({ frame, type: "tower", face: at(frame), jack: at(frame, -0.5, 0) }, "tower", -450);
        }
        if (kind === "water" && cur.intakes) {
          for (const [i, port] of cur.intakes.userData.ports.entries()) {
            const frame = matrix().scale(cur.intakes.scale).multiply(port);
            offer({ frame, type: "intake", face: at(frame), jack: at(frame, 0, 0, 0.36) }, "intake" + i, -450);
          }
        }
        fields.forEach((field, j) => {
          field.outlets(kind).forEach((outlet, i) => {
            if (!outlet.active) return;
            const part = plant(kind, field.stage ?? stage, outlet);
            const primary = j === 0;
            const preferJug = stage === 1 && kind === "water" && i === 1;
            const penalty = preferJug ? -450 : primary ? 0 : 480;
            // The first bedroom strip and breakers are in the aisle.
            // Other plots in these scenes are behind the building.
            const back = kind === "power" && stage <= 3 && i !== 0;
            offer(
              part,
              (primary ? "" : field.stage + "/") + "tap" + i,
              penalty + (back ? 900 : 0),
              stage === 1 && kind === "power" ? 3.5 : 0,
            );
            if (stage === 3 && kind === "water") {
              // The painting can cover the pool pump. Its pickup end
              // is still visible out in the water.
              const hose = outlet.site.parts.filter((v) => v.a);
              const end = hose.at(-2).a;
              const frame = outlet.frame
                .clone()
                .multiply(matrix().makeTranslation(...end))
                .scale(vec(0.65, 0.65, 0.65));
              offer({ frame, type: "intake", face: at(frame), jack: at(frame) }, "pool", 40);
            }
          });
        });
      }
      // A rack's two auxiliary rails also read out grid and coolant when
      // their plant is on the other side of Earth.
      if (chips || !best || score >= 900) {
        fields.forEach((field, j) => {
          const rack = (i) => {
            if (i < 0 || i >= field.k || !field.rack(i)) return;
            const u = field.units[i],
              h = u.dh || u.s[1];
            const upright = stage > 0 && stage < 4;
            base.fromArray(u.p).addScaledVector(u.up || Y, h * (upright ? 0.66 : 1));
            const id = j ? field.stage + "/rack" + i : i;
            consider(
              base,
              id,
              (chips ? 0 : 550) + (j ? 390 : 0),
              () => {
                const frame = field.rackFrame(i, matrix());
                const face = at(frame, 0, upright ? 0.16 : 0.5);
                return { type: "rack", frame, face, jack: at(frame, 0, 0.5), upright };
              },
              upright ? h : 0,
            );
          };
          if (j === 0 && typeof last[kind] === "number") rack(last[kind]);
          const stride = Math.max(1, Math.ceil(field.k / 160));
          for (let i = 0; i < field.k; i += stride) rack(i);
        });
      }
      // Before the first chip, use a status rail on an unbuilt plot.
      // Nothing extra is installed over a working machine.
      if (!best) {
        const stride = Math.max(1, Math.floor(f.n / 160));
        for (let i = 0; i < f.n; i += stride) {
          if (i < f.k || !f.rack(i)) continue;
          const u = f.units[i];
          base.fromArray(u.p);
          consider(base, "plot" + i, 860, () => {
            const frame = matrix().setPosition(vec(...u.p));
            if (u.b) frame.multiply(u.b);
            frame.scale(vec(u.s[0], Math.min(u.s[0], u.s[2]) * 0.17, u.s[2]));
            const face = at(frame, 0, 0.5);
            return { type: "socket", frame, face, jack: face };
          });
        }
      }
      // There can be no visible field at all after orbiting away from
      // the active continent. Seat the same tiny strip on the surface.
      if (!best && globe) {
        const radius = (cur.ball || 10) + 0.18;
        const center = camera.position.clone().normalize();
        const divisions = stage === 8 ? 56 : stage === 9 ? 34 : 22;
        for (let j = 1; j < divisions; j++) {
          const theta = (Math.PI * j) / divisions;
          const n = Math.round(2 * divisions * Math.sin(theta));
          for (let i = 0; i < n; i++) {
            base.setFromSphericalCoords(1, theta, (i * 2 * Math.PI) / n);
            if (base.dot(center) < 0.58) continue;
            base.multiplyScalar(radius);
            consider(base, "grid" + j + "/" + i, 1400, (center) => {
              const size = (radius * 1.6) / divisions;
              const frame = matrix()
                .makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, center.clone().normalize()))
                .setPosition(center)
                .scale(vec(size, size * 0.2, size));
              const face = at(frame, 0, 0.5);
              return { type: "socket", frame, face, jack: face };
            });
          }
        }
      }
      if (!best) return null;
      const part = best.make(best.face);
      const p = part.face.clone().applyMatrix4(world);
      const up = globe ? p.clone().normalize() : Y;
      const fixed = part.type === "tower" || part.type === "intake" || (stage === 0 && !chips);
      const displacement = up.clone().multiplyScalar(fixed ? 0 : liftAt(p));
      const frame = part.frame.premultiply(world);
      frame.setPosition(point.setFromMatrixPosition(frame).add(displacement));
      p.add(displacement);
      const jack = part.jack.clone().applyMatrix4(world).add(displacement);
      proj.copy(p).project(camera);
      const { x, y, w, h, id, px } = best;
      chosen[kind] = {
        ...part,
        id,
        px,
        p,
        jack,
        up,
        button: { x, y, w, h },
        x: (1 + proj.x) * cw * 0.5,
        y: (1 - proj.y) * ch * 0.5,
      };
      avoid.push({ x, y, w, h });
      last[kind] = id;
    }
    return chosen;
  };
}
