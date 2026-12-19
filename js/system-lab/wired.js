import * as THREE from "../../vendor/three.module.min.js";
import { kinds, wiredPins } from "./layout.js";
import { createFlow } from "./flow.js";
import { instruments } from "./machines.js";
import { mounts } from "./mounts.js";

const v = () => new THREE.Vector3();

export function createWired(deps) {
  const group = new THREE.Group(),
    network = createFlow(true),
    meters = instruments(deps.camera),
    locate = mounts(deps);
  group.add(network.group, meters.group);
  let pins, territory;
  function pose(cur, env, area, locked) {
    const sites = locate(cur, env, area, locked);
    if (!sites) return {};
    const positions = {};
    for (const k of kinds) {
      positions[k] = sites[k].button;
    }
    pins = wiredPins(positions, area, cur.stage, territory === cur ? pins : undefined);
    territory = cur;
    for (const k of kinds) positions[k].pin = pins[k];
    return { sites, positions };
  }

  function update(state, sites, highlighted) {
    meters.update(state, sites, highlighted);
    const { stage } = state;
    const routes = {};
    const target = sites.chips;
    const px = target.px * (stage < 2 ? 0.5 : 0.44);
    // Use the nearest pair of jacks on the rack. This also handles an
    // orbit that reverses the order of the water and power plants.
    const left = v().set(-0.405, 0.49, 0.26).applyMatrix4(target.frame);
    const right = v().set(0.405, 0.49, 0.26).applyMatrix4(target.frame);
    const length = (a, b) => a.distanceTo(sites.power.jack) + b.distanceTo(sites.water.jack);
    const powerLeft = length(left, right) <= length(right, left);
    for (const k of ["power", "water"]) {
      const source = sites[k];
      const from = { p: source.jack, dir: source.up };
      const plug = (k === "power") === powerLeft ? left : right;
      const to = { p: plug, dir: target.up };
      const rise = px * (stage < 2 ? -13 : stage === 3 ? 17 : stage === 5 ? 56 : 9);
      const route = (routes[k] = { from, to, rise });
      if (stage === 1 && k === "water") {
        // Route the hose along the aisle, in front of the intervening racks.
        route.via = plug.clone().lerp(from.p, 0.5);
        route.via.z += 1.1;
        route.via.y += 0.47;
      }
      // On the desk run the leads around opposite edges of the laptop.
      if (stage === 0)
        route.via = (k === "water" ? v().set(-1.65, 0.17, 2.07) : v().set(1, 0.28, -2.93)).multiply(state.scale);
    }
    network.update({ ...state, px, routes });
  }
  return { group, pose, update };
}
