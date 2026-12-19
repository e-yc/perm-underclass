// The camera looks down the same local axis as the ray-traced terrain and
// the instanced racks. Longitude and latitude are in degrees.
const globeStages = [
  { name: 'The United States', lon: -97, lat: 39, distance: 1.35, angle: 64 },
  { name: 'North America', lon: -99, lat: 48, distance: 2.2, angle: 49 },
  { name: 'Every Continent', lon: -20, lat: 24, distance: 4.5, angle: 25.2 },
  { name: 'The Oceans', lon: -143, lat: 14, distance: 4.75, angle: 24.1 },
  { name: 'The Entire Planet', lon: -75, lat: 17, distance: 5, angle: 28 },
];

// Read the very same masks that drive the shader. Each plot belongs to
// exactly one stage. Higher density near Ohio keeps the handoff visible.
function regionalHardware(images) {
  function read(image) {
    const c = document.createElement('canvas');
    c.width = image.width;
    c.height = image.height;
    const ctx = c.getContext('2d');
    if (!ctx) throw Error('The territory masks require a 2D canvas.');
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    return (u, v, channel = 0) => {
      if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
      return data[4 * (Math.floor(v * c.height) * c.width + Math.floor(u * c.width)) + channel] > 127;
    };
  }
  const world = read(images.worldMask),
    states = read(images.usaMask);
  const rad = Math.PI / 180;
  const zone = (lon, lat) => {
    const u = (lon + 130) / 70,
      v = (55 - lat) / 35;
    if (states(u, v)) return states(u, v, 2) ? -1 : 0;
    const x = lon / 360 + 0.5,
      y = 0.5 - lat / 180;
    return world(x, y, 1) ? 1 : world(x, y) ? 2 : 3;
  };
  return (helpers) => {
    const { store, dir, add, mul, cross, rnd } = helpers;
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const intakes = INTAKES.map(([lon, lat]) => dir(lon * rad, lat * rad));
    const seeds = [
      [-83, 40],
      [-83, 40],
      [-97, 38],
      [-100, 48],
      [-140, 10],
    ];
    const areas = [
      // Step, minimum and maximum latitude, minimum and maximum longitude.
      [0.98, 38.35, 42, -84.85, -80.35],
      [1.8, 24.55, 49.75, -125, -66],
      [3.35, 6.8, 83.8, -180, 0],
      [4.45, -88, 88, -180, 180],
      [5.7, -87.15, 87.15, -180, 180],
    ];
    for (let i = 0; i < areas.length; i++) {
      const [dy, south, north, west, east] = areas[i];
      const origin = dir(seeds[i][0] * rad, seeds[i][1] * rad);
      const plots = [];
      for (let lat = south; lat < north; lat += dy) {
        const dx = 360 / Math.max(4, Math.round((360 * Math.cos(lat * rad)) / dy));
        for (let lon = west + dx * 0.5; lon < east; lon += dx) {
          if (zone(lon, lat) !== i - 1) continue;
          const up = dir(lon * rad, lat * rad);
          if (i === 4 && intakes.some((p) => dot(up, p) > 0.993)) continue;
          const score = Math.acos(Math.min(1, dot(origin, up))) + dy * rad * (rnd() - 0.5) * 2.2;
          const x = dir(lon * rad + Math.PI / 2, 0);
          plots.push({ up, x, z: cross(x, up), score });
        }
      }
      plots.sort((a, b) => a.score - b.score);
      const span = 0.85 * dy * rad;
      plots.forEach(({ up, x, z }, k) => {
        const start = i === 0 ? -0.1 : i - 1 + (0.949 * k) / plots.length;
        const plate = i === 4 ? [0.014, 0.06, 0.104] : [0.042, 0.05, 0.062];
        const body = mul([0.047, 0.044, 0.043], 0.74 + 0.54 * rnd());
        const box = (h, w, d, b, c, t) =>
          store(mul(up, 0.85 + h), mul(x, span * w), mul(up, d), mul(z, span * b), c, start, t);
        box(0.0001, 0.99, 0.008, 0.99, plate, 1);
        const h = span * (0.19 + 0.28 * rnd() + 0.38 * rnd() ** 4);
        box(0.003 + h * 0.5, 0.74, h, 0.79, body, 0);
        if (i === 4 && rnd() < 0.29) {
          store(
            add(mul(up, 0.858 + h), mul(z, span * 0.27)),
            mul(x, 0.46 * span),
            mul(up, 0.002),
            mul(z, 0.055 * span),
            [0.014, 0.45, 0.65],
            start,
            2,
          );
        }
      });
    }
    buildIntakes(helpers);
  };
}
