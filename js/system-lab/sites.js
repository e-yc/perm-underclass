import * as THREE from "../../vendor/three.module.min.js";
import { kinds } from "./layout.js";

export const colors = { power: 0xffb43e, chips: 0x38e492, water: 0x48baff };

// Prefer live utilities. When a pump is behind Earth, mark a visible
// rack served by the same network. Remember the rack until it rotates out.
export function locate({ camera, clearView, pointOn, plug }) {
  const v = new THREE.Vector3(),
    ndc = new THREE.Vector3();
  const right = new THREE.Vector3(),
    up = new THREE.Vector3();
  let previous = {},
    territory;
  return function positions(cur, env, area) {
    const { cw, ch } = env,
      { cx, cy } = area,
      f = cur.f;
    const radius = cur.ball || 10;
    if (territory !== cur) {
      previous = {};
      territory = cur;
    }
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    const picked = {};
    const targets = { power: [-0.21, -0.12], water: [0.23, 0.07], chips: [-0.065, 0.22] };
    for (const kind of ["power", "water", "chips"]) {
      const [dx, dy] = targets[kind];
      let best,
        score = Infinity;
      function consider(p, id, priority, relay = false) {
        if (!clearView(p)) return;
        ndc.copy(p).project(camera);
        const x = (0.5 + ndc.x * 0.5) * cw,
          y = (0.5 - ndc.y * 0.5) * ch;
        if (Math.abs(ndc.z) > 1 || x < area.left - 8 || y < area.top - 20 || x > area.right + 8 || y > area.bottom + 20) return;
        let cost = Math.hypot(x - cx - dx * (area.right - area.left), y - cy - dy * (area.bottom - area.top)) + priority;
        for (const other of Object.values(picked)) {
          cost += Math.max(0, (area.small ? 76 : 125) - Math.hypot(x - other.x, y - other.y)) * 4;
        }
        if (id === previous[kind]) cost -= 120;
        if (cost < score) {
          score = cost;
          best = { x, y, p: p.clone(), id, relay };
        }
      }
      if (kind !== "chips") {
        if (!cur.stage) {
          if (kind === "power") consider(plug, "charger", 0);
          else consider(v.copy(cur.glass.position).setY(1.5), "glass", 0);
        } else {
          f.spots(kind).forEach(({ p, r, active }, i) => {
            v.copy(p).addScaledVector(cur.globe ? ndc.copy(p).normalize() : THREE.Object3D.DEFAULT_UP, r * 0.72);
            consider(v.multiply(cur.g.scale), kind + i, active ? 0 : 480, !active);
          });
        }
      }
      if (!best || best.relay || kind === "chips") {
        const stride = Math.max(1, Math.ceil(f.k / 88));
        const rack = (i) => {
          if (i < 0 || i >= f.k || !f.rack(i)) return;
          const u = f.units[i];
          pointOn(u, 0, u.dh || u.s[1], 0, v);
          consider(v.multiply(cur.g.scale), i, kind === "chips" ? 0 : 300, kind !== "chips");
        };
        if (typeof previous[kind] === "number") rack(previous[kind]);
        for (let i = 0; i < f.k; i += stride) rack(i);
      }
      if (!best) {
        // No built plot in view yet. A temporary relay on the visible
        // surface keeps installation possible even at zero chips.
        if (cur.globe) {
          v.copy(camera.position)
            .normalize()
            .addScaledVector(right, dx * 1.6)
            .addScaledVector(up, -dy * 1.6)
            .setLength(radius + 0.24);
        } else {
          v.copy(cur.T).addScaledVector(right, dx * cur.r * 1.85);
          v.y += cur.r * 0.12;
        }
        ndc.copy(v).project(camera);
        best = { x: (0.5 + ndc.x * 0.5) * cw, y: (0.5 - ndc.y * 0.5) * ch, p: v.clone(), relay: true };
      }
      picked[kind] = best;
      previous[kind] = best.id;
    }
    return picked;
  };
}

// A physical marker on the selected equipment. The two rings lie on
// the local surface, so the horizon foreshortens them on the globe.
export function makeMarkers() {
  const group = new THREE.Group();
  const nodes = {};
  for (const kind of kinds) {
    const anchor = new THREE.Group();
    group.add(anchor);
    const circle = (inner, outer, color, opacity) => {
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(inner, outer, 32),
        new THREE.MeshBasicMaterial({
          color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity,
          depthWrite: false,
          depthTest: false,
        }),
      );
      mesh.renderOrder = 34;
      anchor.add(mesh);
      return mesh;
    };
    circle(0.65, 1.09, 0x15242b, 0.8);
    circle(0.77, 1, colors[kind], 1).renderOrder = 35;
    nodes[kind] = { anchor, wave: circle(0.88, 1, colors[kind], 0.48) };
  }
  const normal = new THREE.Vector3(),
    z = new THREE.Vector3(0, 0, 1);
  return {
    group,
    update(points, globe, px, charges, time, calm) {
      for (const kind of kinds) {
        const { anchor, wave } = nodes[kind],
          p = points[kind].p;
        const cycle = calm ? 0 : (time * 0.68 + charges[kind]) % 1;
        anchor.position.copy(p);
        anchor.quaternion.setFromUnitVectors(z, globe ? normal.copy(p).normalize() : THREE.Object3D.DEFAULT_UP);
        anchor.scale.setScalar(px * (13 + charges[kind] * 5));
        wave.scale.setScalar(1 + cycle * (1 + charges[kind]));
        wave.material.opacity = (1 - cycle) * 0.8;
      }
    },
  };
}
