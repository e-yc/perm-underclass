import * as THREE from "../vendor/three.module.min.js";

// Dimensions in line units. The source lands at the top of the two drums.
export function makeShredder(parent, height) {
  const body = new THREE.Group();
  body.scale.y = height / 64;
  parent.add(body);

  // One batch per moving assembly. The blocks never move relative to
  // their axle, so running the motor doesn't upload any instance matrices.
  const cube = new THREE.BoxGeometry(), steel = new THREE.MeshLambertMaterial();
  const matrix = new THREE.Matrix4(), tint = new THREE.Color();
  const parts = [];
  function block(color, x, y, z, w, h, d, slope = 0) {
    // Slope shifts the top relative to the bottom for the hazard stripes.
    matrix.makeScale(w, h, d).setPosition(x, y, z);
    matrix.elements[4] = slope * h;
    parts.push([matrix.clone(), color]);
  }
  function assembly(material = steel) {
    const mesh = new THREE.InstancedMesh(cube, material, parts.length);
    parts.forEach(([transform, color], i) => {
      mesh.setMatrixAt(i, transform);
      mesh.setColorAt(i, tint.set(color));
    });
    parts.length = 0;
    body.add(mesh);
    return mesh;
  }

  const black = 0x232535, dark = 0x444956, iron = 0x737989;
  // Bright enamel keeps its saturation on the front, away from the lamp.
  const paint = hex => new THREE.Color(hex).multiplyScalar(1.75);
  const yellow = paint(0xffbb26), orange = paint(0xff981c);
  for (const side of [-1, 1]) {
    block(black, side * 29, 2, 0, 19, 4, 39);
    block(iron, side * 29, 7, 0, 13, 8, 32);
  }
  block(dark, 0, 11, 0, 78, 4, 37);
  block(orange, 0, 30, 0, 78, 36, 38);
  for (let i = 0; i < 3; i++) block(dark, -39, 17 + 4 * i, 0, 1, 2, 26);
  // Progress window, air intake and the output chute on the right.
  block(iron, -7, 21, 20, 43, 15, 3);
  block(0x131926, -7, 21, 22, 40, 12, 2);
  for (let i = 0; i < 3; i++) block(dark, 26, 17 + 4 * i, 19, 14, 2, 1);
  block(dark, 41, 21, 12, 9, 14, 15);
  block(iron, 46, 21, 12, 4, 17, 19);
  block(black, 48, 21, 12, 1, 12, 14);
  block(black, 0, 39, 19, 78, 18, 2);
  for (let i = -2; i <= 2; i++) block(yellow, i * 14, 39, 20, 7, 18, 1, .48);

  // The dark well behind the teeth keeps a clear opening at small scales.
  block(black, 0, 48, 0, 84, 4, 43);
  for (const side of [-1, 1]) {
    block(yellow, 0, 53, side * 19, 86, 7, 5);
    block(iron, side * 40, 54, 0, 6, 9, 33);
  }
  block(0xffda70, 0, 56, 22, 86, 2, 2);
  block(dark, 42, 35, 8, 12, 11, 14);
  block(iron, 46, 35, 8, 7, 7, 16);
  assembly();

  // Interleave the front and back cutters. Each cross has four teeth.
  const drums = [-1, 1].map(side => {
    block(dark, 0, 0, 0, 76, 9, 9);
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 9 + side * 2.25;
      block(0xc6d4e4, x, 0, 0, 4.25, 19, 6);
      block(0x8496a8, x, 0, 0, 4.25, 6, 19);
    }
    const drum = assembly();
    drum.position.set(0, 54.5, side * 8);
    return drum;
  });

  // Pull around the X axis, toward the player. The red grip starts at
  // (54, 69, 8), clear of both the source and the PC to its right.
  block(black, 4.5, 17, 0, 6, 34, 5, 9 / 34);
  block(0xcdd2da, 4.5, 17, 2.5, 2.5, 34, 1, 9 / 34);
  block(0xb22320, 9, 28, 0, 12, 4, 12);
  block(paint(0xff3a21), 9, 34, 0, 15, 13, 14);
  block(paint(0xffb692), 6, 38, 7, 6, 2, 1);
  const lever = assembly();
  lever.position.set(45, 35, 8);

  const dim = 0x404865;
  for (let i = 0; i < 5; i++) block(dim, -21 + 7 * i, 21, 23, 4.8, 6.5, 1);
  const lights = assembly(new THREE.MeshBasicMaterial());
  let lastTime = 0, level = 0, color = dim;
  function update(time, pull, grind, ready, part) {
    const dt = Math.max(0, Math.min(.05, time - lastTime));
    lastTime = time;
    lever.rotation.x = 1.3 * pull;
    if (grind) {
      drums[0].rotation.x += dt * grind * 17;
      drums[1].rotation.x = -drums[0].rotation.x;
    }
    const next = ready || grind ? 5 : Math.floor(5 * part);
    const light = grind ? 0x99faff : ready ? 0x52ffa5 : 0xffc052;
    if (next === level && color === light) return;
    level = next;
    color = light;
    for (let i = 0; i < 5; i++) lights.setColorAt(i, tint.setHex(i < level ? color : dim));
    lights.instanceColor.needsUpdate = true;
  }
  return { update };
}
