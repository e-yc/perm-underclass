// Longitude and latitude in degrees, ordered along the eastern Pacific trunk.
const INTAKES = [
  [-135, 30],
  [-153, 3],
  [-121, -17],
  [-111, 9],
  [170, 20],
];

function buildIntakes({ store, beam, dir, add, mul, cross, norm }) {
  const rad = Math.PI / 180,
    start = 2.95,
    sea = 0.85;
  const normal = ([lon, lat]) => dir(lon * rad, lat * rad);
  const graphite = [0.027, 0.052, 0.073],
    steel = [0.46, 0.58, 0.64];
  const teal = [0.012, 0.19, 0.26],
    aqua = [0.025, 0.64, 0.83];
  const gold = [1.18, 0.43, 0.046],
    glow = [0.36, 0.96, 1.1];

  // Each line follows a short arc, including the branch across the date line.
  // The bright cable sits just above its jacket, with amber splice collars.
  const coast = [[-123, 40], ...INTAKES.slice(0, 4), [-92, 16]];
  function connect(from, to) {
    const u = normal(from),
      v = normal(to);
    const steps = Math.ceil(Math.hypot(...add(u, mul(v, -1))) * 26);
    const point = (i, h) => mul(norm(add(mul(u, steps - i), mul(v, i))), sea + h);
    for (let i = 0; i < steps; i++) {
      const cuff = i % 6 === 3;
      beam(point(i, 0.003), point(i + 1, 0.003), 0.009, graphite, start);
      beam(point(i, 0.008), point(i + 1, 0.008), cuff ? 0.007 : 0.0045, cuff ? gold : aqua, start, 2);
    }
  }
  for (let i = 1; i < coast.length; i++) connect(coast[i - 1], coast[i]);
  connect(INTAKES[4], INTAKES[1]);

  INTAKES.forEach((site, index) => {
    const scale = [0.94, 1, 0.82, 0.96, 0.88][index];
    const up = normal(site),
      east = dir((site[0] + 90) * rad, 0);
    const north = cross(up, east);
    const tangent = (a) => add(mul(east, Math.cos(a)), mul(north, Math.sin(a)));
    const point = (a, r, h) => add(mul(up, sea + h * scale), mul(tangent(a), r * scale));
    const axis = index * 1.36 + 0.31;

    // Six overlapping rectangular beams give a twelve-sided pressure vessel.
    function drum(h, height, radius, color, material = 1) {
      for (let j = 0; j < 6; j++) {
        const angle = axis + (j * Math.PI) / 6;
        store(
          point(0, 0, h),
          mul(tangent(angle), radius * scale * 1.932),
          mul(up, height * scale),
          mul(tangent(angle - Math.PI / 2), radius * scale * 0.518),
          color,
          start,
          material,
        );
      }
    }
    drum(0.006, 0.025, 0.042, graphite);
    drum(0.02, 0.006, 0.041, gold, 2);
    drum(0.026, 0.007, 0.04, steel);
    drum(0.032, 0.006, 0.033, graphite);
    drum(0.037, 0.006, 0.026, teal);
    drum(0.041, 0.004, 0.021, aqua, 2);
    drum(0.044, 0.003, 0.012, glow, 2);

    // A pair of opposed navigation lights rises above the rack tops.
    for (const angle of [axis, axis + Math.PI]) {
      const post = (h1, h2, width, color, t = 1) =>
        beam(point(angle, 0.034, h1), point(angle, 0.034, h2), width * scale, color, start, t);
      post(0.024, 0.055, 0.01, graphite);
      post(0.042, 0.055, 0.012, steel);
      post(0.055, 0.065, 0.013, gold, 2);
    }
    for (let i = 0; i < 20; i++) {
      const rim = (j) => point((j * Math.PI) / 10, 0.053, 0.0016);
      beam(rim(i), rim(i + 1), 0.0026, [0.045, 0.38, 0.47], start, 2);
    }
  });
}
