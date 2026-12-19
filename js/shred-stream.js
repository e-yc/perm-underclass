// The hopper and printer share one orthographic scene. Keep the spent
// miniature separate from the next find, which is already in the world.
import * as THREE from "../vendor/three.module.min.js";

const { clamp, smoothstep } = THREE.MathUtils;

export function makeShredStream(root, x, height, ce, quad) {
  const lit = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xffffff });
  const flat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .03 });
  const source = new THREE.Mesh(quad, flat);
  root.add(source);
  source.visible = false;

  // A manual drop starts where the player let go. Auto-training and
  // the inline PC picker feed the original through the full shredder cycle.
  let drop;
  function start(model, picture, release) {
    drop = release;
    flat.map = picture;
    source.geometry = model || quad;
    source.material = model ? lit : flat;
    source.visible = true;
  }

  function step(t, end, size) {
    if (drop) {
      const u = smoothstep(t, 0, .45);
      source.visible = u < 1;
      source.position.lerpVectors(drop.position, end, u);
      source.rotation.copy(drop.rotation);
      const d = drop.size * (1 - u);
      source.scale.set(d, d / ce, d);
    } else {
      const feed = smoothstep(t, .09, .56);
      const bite = Math.sin(72 * t) * Math.sin(feed * Math.PI);
      source.visible = feed < .98;
      source.position.set(x + 2 * bite, height + size / (2 * ce) * (1 - feed) - feed * 14, 6);
      source.rotation.set(source.material === lit ? -.24 : 0, .1, .07 + .08 * bite);
      source.scale.set(size * (1 - .35 * feed), size / ce * (1 - .55 * feed), size * (1 - feed));
    }
    // Start the monitor progress bar as the cutter bites.
    const begin = drop ? .06 : .24;
    return clamp((t - begin) / (.92 - begin), 0, 1);
  }
  return { start, step, stop() { source.visible = false; } };
}
