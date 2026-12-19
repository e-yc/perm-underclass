import * as THREE from "../vendor/three.module.min.js";

// Longitude, latitude. The last intake connects across the date line.
export const INTAKES = [
  [-135, 30], [-153, 3], [-121, -17], [-111, 9], [170, 20],
];

export function makeIntakes(radius) {
  const group = new THREE.Group();
  const box = new THREE.BoxGeometry(), drum = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  const metal = new THREE.MeshLambertMaterial({ flatShading: true });
  const beacons = new THREE.MeshBasicMaterial({ color: 0xffab43 });
  const water = new THREE.MeshBasicMaterial();
  const batches = [];
  const rad = Math.PI / 180, unit = radius / 0.85;
  const normal = ([lon, lat]) => new THREE.Vector3().setFromSphericalCoords(1, (90 - lat) * rad, lon * rad);
  const vertical = new THREE.Vector3(0, 1, 0);

  function batch(geometry, material) {
    const pieces = [];
    batches.push({ geometry, material, pieces });
    return (center, up, w, h, color = 0xffffff) => {
      const turn = new THREE.Quaternion().setFromUnitVectors(vertical, up);
      const size = new THREE.Vector3(w, h, w).multiplyScalar(unit);
      pieces.push({ matrix: new THREE.Matrix4().compose(center, turn, size), color });
    };
  }
  const hull = batch(drum, metal), band = batch(drum, beacons), lens = batch(drum, water);
  const jacket = batch(box, metal), lamp = batch(box, beacons), cable = batch(box, water);
  function beam(add, a, b, width, color) {
    const length = a.distanceTo(b);
    add(a.clone().lerp(b, 0.5), b.clone().sub(a).normalize(), width, length / unit, color);
  }

  // Short chords follow the water, with a dark jacket below the luminous
  // cable and an amber splice every sixth segment.
  function connect(from, to) {
    const a = normal(from), b = normal(to);
    const steps = Math.ceil(a.distanceTo(b) * 26);
    const point = (i, h) => a.clone().lerp(b, i / steps).setLength(radius + h * unit);
    for (let i = 0; i < steps; i++) {
      const splice = i % 6 === 3;
      beam(jacket, point(i, 0.003), point(i + 1, 0.003), 0.009, 0x152c3c);
      beam(splice ? lamp : cable, point(i, 0.008), point(i + 1, 0.008),
        splice ? 0.007 : 0.0045, splice ? 0xffffff : 0x2ee3ff);
    }
  }
  const coast = [[-123, 40], ...INTAKES.slice(0, 4), [-92, 16]];
  for (let i = 1; i < coast.length; i++) connect(coast[i - 1], coast[i]);
  connect(INTAKES[4], INTAKES[1]);

  const ports = group.userData.ports = [];
  INTAKES.forEach((site, i) => {
    const k = [0.94, 1, 0.82, 0.96, 0.88][i];
    const up = normal(site), east = normal([site[0] + 90, 0]);
    const north = new THREE.Vector3().crossVectors(up, east);
    const point = (h, r = 0, a = 0) => up.clone().multiplyScalar(radius + h * unit * k)
      .addScaledVector(east, r * Math.cos(a) * unit * k)
      .addScaledVector(north, r * Math.sin(a) * unit * k);

    // Local frame of the pressure gauge on the intake's existing bezel.
    ports.push(new THREE.Matrix4().makeBasis(east, up, north.clone().negate())
      .setPosition(point(0.041)).scale(new THREE.Vector3().setScalar(0.084 * unit * k)));
    hull(point(0.006), up, 0.084 * k, 0.025 * k, 0x162c40);
    band(point(0.02), up, 0.082 * k, 0.006 * k);
    hull(point(0.026), up, 0.08 * k, 0.007 * k, 0xa4bac4);
    hull(point(0.032), up, 0.066 * k, 0.006 * k, 0x162c40);
    hull(point(0.037), up, 0.052 * k, 0.006 * k, 0x08677e);
    lens(point(0.041), up, 0.042 * k, 0.004 * k, 0x19d5f8);
    lens(point(0.044), up, 0.024 * k, 0.003 * k, 0x9dffff);

    // Opposed navigation lights keep working even when the water runs dry.
    const axis = i * 1.36 + 0.31;
    for (const angle of [axis, axis + Math.PI]) {
      const post = (h) => point(h, 0.034, angle);
      jacket(post(0.033), up, 0.01 * k, 0.018 * k, 0x162c40);
      jacket(post(0.0485), up, 0.012 * k, 0.013 * k, 0xa4bac4);
      lamp(post(0.06), up, 0.013 * k, 0.01 * k);
    }
    const rim = (j) => point(0.0016, 0.053, j * Math.PI / 10);
    for (let j = 0; j < 20; j++) beam(cable, rim(j), rim(j + 1), 0.0026 * k, 0x29adc5);
  });

  for (const { geometry, material, pieces } of batches) {
    const mesh = new THREE.InstancedMesh(geometry, material, pieces.length);
    pieces.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      if (material !== beacons) mesh.setColorAt(i, new THREE.Color(color));
    });
    group.add(mesh);
  }
  group.userData.setWater = (level) => {
    water.color.setScalar(0.055 + 0.945 * THREE.MathUtils.smoothstep(level, 0.01, 0.18));
  };
  return group;
}
