import * as THREE from "../../vendor/three.module.min.js";
import { kinds } from "./layout.js";
import { makeMarkers, locate, colors } from "./sites.js";
import { createDrone } from "./drones.js";
import { createFlow } from "./flow.js";

function fleet() {
  const robots = kinds.map((kind) => {
    const bot = createDrone(kind);
    const parcel = new THREE.Mesh(new THREE.OctahedronGeometry(), new THREE.MeshBasicMaterial({ color: colors[kind] }));
    const beam = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineBasicMaterial({ color: colors[kind], transparent: true, depthWrite: false }),
    );
    beam.frustumCulled = false;
    return { kind, bot, parcel, beam };
  });
  const group = new THREE.Group(),
    ray = new THREE.Vector3(),
    back = new THREE.Vector3();
  for (const { bot, parcel, beam } of robots) group.add(bot.group, parcel, beam);
  function update(state, positions, sites, camera, env, small) {
    const { time, dt, calm, charges, levels } = state;
    const depth = camera.near * 3;
    const unit = (2 * depth) / (env.ch * camera.projectionMatrix.elements[5]);
    back.setFromMatrixColumn(camera.matrixWorld, 2);
    for (const { bot, parcel, beam, kind } of robots) {
      const p = positions[kind];
      // Unproject onto a plane in front of the hardware. The bots turn
      // with the camera. Each service run ends at a real world location.
      const y = p.y - (small ? 12 : 15) + (calm ? 0 : Math.sin(time * 2.5 + kinds.indexOf(kind) * 2.1) * 3);
      ray
        .set((2 * p.x) / env.cw - 1, 1 - (2 * y) / env.ch, 0)
        .unproject(camera)
        .sub(camera.position);
      const distance = -ray.dot(back);
      bot.group.position.copy(camera.position).addScaledVector(ray, depth / distance);
      bot.group.quaternion.copy(camera.quaternion);
      bot.group.scale.setScalar(unit * (small ? 52 : 76) * (1 + 0.08 * charges[kind]));
      bot.update(time, dt, levels[kind], charges[kind], env.stage, calm);
      beam.visible = parcel.visible = !calm && charges[kind] > 0;
      if (parcel.visible) {
        const t = (time * 2) % 1;
        const end = sites[kind].p;
        const start = bot.group.position;
        const line = beam.geometry.attributes.position;
        line.setXYZ(0, start.x, start.y, start.z);
        line.setXYZ(1, end.x, end.y, end.z);
        line.needsUpdate = true;
        beam.material.opacity = 0.25 + charges[kind] * 0.58;
        const far = end.distanceTo(camera.position);
        const f = (t * depth) / (far * (1 - t) + t * depth);
        parcel.position.lerpVectors(bot.group.position, end, f);
        parcel.scale.setScalar(unit * 5 * (1 + f * (far / depth - 1)));
      }
    }
  }
  return { group, update };
}

// Comparison-only scenes. Ordinary games only build the wired network.
export function createVariants(deps) {
  return { locate: locate(deps), views: { sites: makeMarkers(), flow: createFlow(), drones: fleet() } };
}
