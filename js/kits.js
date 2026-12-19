// ---------- what each territory's power plant and water works look like ----------
// Every territory after the laptop makes its power and gets its water its own way (data.js names them: power strips
// and the bathroom sink, Mom's breaker box and her garden hose, ... the planet's core and the last aquifer), and
// each of those is a small model here, made of a few plain shapes. scene.js stands them in the world, grows them, and
// moves the parts that move.
//
// A model is a list of parts, in its own measure: 1 is the width of the plot it stands on (for a power plant) or the
// size its site asks for (for water works); x is across, y is up, z is toward the front. A part is
//   { g: its shape (box, cyl, cone, pyr, ball, dome, ring, donut, tower, wedge),
//     c: its colour ("led" lights up as the server lights do, "glass" is see-through, "*#rrggbb" glows),
//     s: [wide, tall, deep], p: [x, y, z] of its middle, r: [rx, ry, rz] to turn it,
//     ...or a, b, t: a pipe from a to b, t thick }
// and it may also
//   spin: [axis, speed, start]   turn about p (o: [x, y, z] puts it off to one side of p, so it goes round)
//   puff: [rise, speed, start, dx, dz]  rise that far (drifting dx, dz), swelling and fading, again and again: smoke, steam
//   pulse: [amount, speed, axes] swell and shrink a little: flames, plasma
//   lvl: "y" | "all"             stand as tall (or be as big) as the water is full: what is left in a tank
//   wet: 1                       only be there while there is water;  dry: "#rrggbb"  its colour when there is none
// A power plant says where the lines leave it (tap); a house that keeps its walls says roofOnly.

const WHITE = "#f3f1e8", PALE = "#dfe3e0", STEEL = "#b4bcc3", GREY = "#8c949b", IRON = "#6f7a84", DARK = "#39424c", BLACK = "#2b2a26";
const YELLOW = "#e9b320", RED = "#c9442e", SIGNAL = "#e2401c", BRICK = "#b5533c", WOOD = "#7a5a3c", PINE = "#c79d6e", GRAVEL = "#b9b3a4";
const GREEN = "#4f9a55", BLUE = "#2f72d8", MAIN = "#3b86e8", WATER = "#5aa7e8", STREAM = "#8ecbf0", HOSE = "#9fb0bf", DRY = "#a9afb5";
const LED = "led", GLASS = "glass", TURN = Math.PI / 2;

// y is where a part stands (its underside), unless it is turned: then p is its middle
const part = (g, c, sx, sy, sz, x, y, z, o) => Object.assign({ g, c, s: [sx, sy, sz], p: [x, y + sy / 2, z] }, o);
const box = (c, sx, sy, sz, x, y, z, o) => part("box", c, sx, sy, sz, x, y, z, o);
const cyl = (c, d, h, x, y, z, o) => part("cyl", c, d, h, d, x, y, z, o);
const cone = (c, d, h, x, y, z, o) => part("cone", c, d, h, d, x, y, z, o);
const pyr = (c, w, h, d, x, y, z, o) => part("pyr", c, w, h, d, x, y, z, o);
const ball = (c, d, x, y, z, o) => part("ball", c, d, d, d, x, y, z, o);
const turned = (g, c, sx, sy, sz, x, y, z, r, o) => Object.assign({ g, c, s: [sx, sy, sz], p: [x, y, z], r }, o);
const hoop = (g, c, d, x, y, z, r, o) => turned(g, c, d, d, d, x, y, z, r || [0, 0, 0], o); // a ring or a donut, d across, lying flat
const spinner = (g, c, sx, sy, sz, x, y, z, spin, o) => Object.assign({ g, c, s: [sx, sy, sz], p: [x, y, z], spin }, o);
const pipe = (c, a, b, t, o) => Object.assign({ g: "cyl", c, a, b, t }, o);
// Most intakes are drawn from the pump out to the water, against the flow.
// A tap or a drilling rig delivers water in the order its parts are drawn.
const hose = (c, pts, t, intake = -1) => {
  const out = [];
  pts.forEach((p, k) => {
    if (!k) return;
    out.push(pipe(c, pts[k - 1], p, t, { intake }));
    if (k < pts.length - 1) out.push({ g: "ball", c, s: [t, t, t], p });
  });
  return out;
};
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// n puffs of it, one after another, from (x, y, z): each rises that far and drifts off downwind as it goes
const smoke = (c, d, x, y, z, rise, speed, n = 2, start = 0, drift = 0.25) =>
  Array.from({ length: n }, (q, k) => ball(c, d * (k % 2 ? 0.8 : 1), x, y, z, { puff: [rise, speed, start + k / n, rise * drift, rise * drift * 0.4] }));

// ---------- power ----------
// Each is handed: j (which plot of the plant this is), w and d (how wide and deep the plot is), g0 (how tall what stood
// there was) and H (how tall the racks beside it stand).
export const POWER = [
  null,

  // The bedroom: power strips plugged into power strips, in a tower that has no business standing up.
  () => {
    const out = [box(WHITE, 0.92, 0.16, 0.3, 0, 0, 0.12), box(WHITE, 0.3, 0.16, 0.92, -0.2, 0.16, 0)];
    [[-0.1, 0.32, 0.09], [0.1, 1.24, -0.11], [-0.05, 2.16, 0.08]].forEach(([x, y, lean]) => {
      const r = { r: [0, 0, lean] };
      out.push(box(WHITE, 0.32, 0.98, 0.16, x, y, 0, r),
        box(LED, 0.15, 0.13, 0.05, x, y + 0.1, 0.09, r),                                                 // its switch, on
        box(BLACK, 0.18, 0.17, 0.12, x, y + 0.42, 0.12, r), box(BLACK, 0.18, 0.17, 0.12, x, y + 0.7, 0.12, r), // what is plugged into it
        box(BLACK, 0.12, 0.17, 0.18, x + 0.2, y + 0.56, 0, r),
        box(YELLOW, 0.37, 0.1, 0.2, x * 0.4, y + 0.92, 0));                                              // tape
    });
    out.push(box(BLACK, 0.3, 0.2, 0.24, -0.05, 3.14, 0), box(LED, 0.14, 0.07, 0.12, -0.05, 3.34, 0));
    out.tap = [-0.05, 3.4, 0];
    return out;
  },

  // Mom's house: her breaker box, out on a post in the yard with its door open and the meter over it.
  // Every third one is the transformer on its pole.
  ({ j }) => {
    if (j % 3 === 1) {
      const out = [box(WOOD, 0.16, 3.4, 0.16, 0, 0, 0), box(WOOD, 1, 0.1, 0.1, 0, 3.05, 0),
        cyl(WHITE, 0.11, 0.17, -0.4, 3.15, 0), cyl(WHITE, 0.11, 0.17, 0.4, 3.15, 0), cyl(WHITE, 0.11, 0.17, 0, 3.4, 0),
        cyl(GREY, 0.52, 0.78, 0.3, 1.92, 0), cyl(IRON, 0.56, 0.06, 0.3, 2.7, 0), cyl(YELLOW, 0.54, 0.15, 0.3, 2.08, 0),
        cyl(WHITE, 0.09, 0.2, 0.3, 2.76, 0.12), cyl(WHITE, 0.09, 0.2, 0.3, 2.76, -0.12), box(LED, 0.1, 0.26, 0.05, 0.3, 2.3, 0.26)];
      out.tap = [0, 3.57, 0];
      return out;
    }
    const out = [box(WOOD, 0.16, 3.1, 0.16, 0, 0, -0.14), box(PINE, 0.84, 1.75, 0.08, 0, 1.3, -0.02),
      box("#9aa3ab", 0.66, 1.05, 0.22, -0.04, 1.4, 0.12), box(DARK, 0.52, 0.9, 0.03, -0.04, 1.475, 0.24),
      box(STEEL, 0.04, 1.05, 0.6, 0.31, 1.4, 0.52),                                                      // its door, left open
      turned("cyl", GREY, 0.44, 0.16, 0.44, 0, 2.78, 0.1, [TURN, 0, 0]), turned("cyl", LED, 0.22, 0.05, 0.22, 0, 2.78, 0.18, [TURN, 0, 0]),
      turned("cyl", GLASS, 0.36, 0.1, 0.36, 0, 2.78, 0.22, [TURN, 0, 0]),                                // the meter, going round
      box(YELLOW, 0.3, 0.14, 0.3, 0, 3.1, -0.14)];
    for (let r = 0; r < 3; r++) for (const c of [-1, 1]) out.push(box(LED, 0.17, 0.14, 0.03, -0.04 + c * 0.13, 1.58 + r * 0.26, 0.265));
    out.tap = [0, 3.24, -0.14];
    return out;
  },

  // Gary's: his backup generator, run flat out. Every third plot is the fuel for it.
  ({ j }) => {
    if (j % 3 === 2) {
      const out = [cyl(RED, 0.72, 1, -0.05, 0, 0.02), cyl(BLACK, 0.74, 0.06, -0.05, 0.3, 0.02), cyl(BLACK, 0.74, 0.06, -0.05, 0.68, 0.02),
        cyl(YELLOW, 0.66, 0.95, 0.03, 1, -0.02), cyl(BLACK, 0.68, 0.06, 0.03, 1.3, -0.02), cyl(BLACK, 0.68, 0.06, 0.03, 1.66, -0.02),
        box(RED, 0.32, 0.44, 0.2, 0, 1.95, 0), box(BLACK, 0.09, 0.1, 0.09, 0.09, 2.39, 0), box(LED, 0.16, 0.08, 0.16, -0.14, 1.95, 0.22)];
      out.tap = [0, 2.45, 0];
      return out;
    }
    const out = [box(YELLOW, 0.86, 1.45, 0.8, 0, 0, 0), box(DARK, 0.5, 0.5, 0.03, 0, 0.7, 0.41), box(DARK, 0.03, 0.5, 0.46, 0.44, 0.7, 0),
      box(LED, 0.26, 0.13, 0.03, -0.2, 1.24, 0.41),
      box(RED, 0.62, 0.5, 0.5, -0.06, 1.45, 0), box(BLACK, 0.5, 0.22, 0.44, -0.06, 1.95, 0), cyl(YELLOW, 0.13, 0.08, -0.2, 2.17, 0), // engine, tank, cap
      box(BLACK, 0.96, 0.06, 0.06, 0, 2.2, 0.37), box(BLACK, 0.96, 0.06, 0.06, 0, 2.2, -0.37),
      cyl(IRON, 0.15, 1.25, 0.3, 1.45, -0.2),                                                            // the exhaust
      ...smoke("#d9d6cc", 0.34, 0.3, 2.62, -0.2, 0.95, 0.45, 2, j * 0.3)];
    for (const x of [-0.45, 0.45]) for (const z of [-0.37, 0.37]) out.push(box(BLACK, 0.06, 0.78, 0.06, x, 1.45, z));
    out.tap = [-0.06, 2.3, 0];
    return out;
  },

  // The neighborhood: the house stays a house, with every inch of its roof given over to panels.
  ({ w, d, g0 }) => {
    const run = d * 0.56, rise = 0.44, a = Math.atan2(rise, run), len = Math.hypot(run, rise), out = [];
    for (const f of [1, -1]) {
      out.push(turned("wedge", "#c9cdd0", w * 1.08, rise, run, 0, g0 + rise / 2, f * run / 2, [0, f > 0 ? 0 : Math.PI, 0]));
      for (const c of [-1, 0, 1]) for (const k of [0.27, 0.73]) {
        out.push(turned("box", "#27477a", w * 0.31, 0.035, len * 0.4, c * w * 0.34, g0 + rise * k + 0.03 * Math.cos(a),
          f * (run * (1 - k) + 0.03 * Math.sin(a)), [f * a, 0, 0]));
      }
    }
    out.push(box(WHITE, 0.07, 0.42, 0.3, w / 2 + 0.035, 0.12, 0.12), box(LED, 0.03, 0.28, 0.08, w / 2 + 0.08, 0.19, 0.12), // the battery on the wall
      box(YELLOW, 0.07, 0.24, 0.17, w / 2 + 0.035, 0.2, -0.22), box(WOOD, 0.06, 0.5, 0.06, 0, g0 + rise - 0.05, 0));
    out.tap = [0, g0 + rise + 0.45, 0];
    out.roofOnly = true;
    return out;
  },

  // The town: the municipal substation. Transformers in a fenced yard, and the frame the lines leave from.
  ({ d }) => {
    const L = Math.min(d, 2.1) * 0.96, zg = L * 0.36, out = [box(GRAVEL, 0.96, 0.06, L, 0, 0, 0)];
    for (const f of [1, -1]) out.push(box(IRON, 0.96, 0.2, 0.03, 0, 0.06, f * L / 2), box(IRON, 0.03, 0.2, L, f * 0.48, 0.06, 0));
    for (const z of [-L * 0.3, L * 0.03]) {
      out.push(box("#7d8a94", 0.46, 0.5, 0.36, 0, 0.06, z), box("#5d6871", 0.07, 0.4, 0.3, 0.27, 0.1, z), box("#5d6871", 0.07, 0.4, 0.3, -0.27, 0.1, z),
        turned("cyl", YELLOW, 0.14, 0.42, 0.14, 0, 0.65, z - 0.1, [0, 0, TURN]));
      for (const x of [-0.16, 0, 0.16]) out.push(cyl("#e9e4d6", 0.075, 0.3, x, 0.56, z + 0.06));
    }
    for (const x of [-0.16, 0, 0.16]) {
      out.push(box(LED, 0.03, 0.03, L * 0.66, x, 0.86, L * 0.03 + 0.06), box(LED, 0.03, 0.56, 0.03, x, 0.86, zg), cyl("#e9e4d6", 0.075, 0.3, x, 1.42, zg));
    }
    out.push(box("#9fa9b2", 0.07, 1.7, 0.07, 0.4, 0.06, zg), box("#9fa9b2", 0.07, 1.7, 0.07, -0.4, 0.06, zg), box("#9fa9b2", 0.94, 0.08, 0.1, 0, 1.72, zg),
      box("#e2dccd", 0.5, 0.3, 0.2, 0.16, 0.06, -L / 2 + 0.14), box(YELLOW, 0.13, 0.2, 0.02, 0.16, 0.06, -L / 2 + 0.25),
      box(YELLOW, 0.24, 0.17, 0.02, 0, 0.1, L / 2 + 0.02));
    out.tap = [0, 1.82, zg];
    return out;
  },

  // The county: a natural gas plant, a plot at a time. The turbine hall and its stacks; where the gas is kept; the flare.
  ({ j }) => {
    const y0 = 0.07, out = [box(GRAVEL, 0.94, y0, 0.94, 0, 0, 0)];
    if (j % 3 === 0) {
      out.push(box(PALE, 0.6, 0.3, 0.42, -0.12, y0, 0.14), box("#aab6c2", 0.64, 0.04, 0.46, -0.12, y0 + 0.3, 0.14), box(LED, 0.5, 0.05, 0.02, -0.12, y0 + 0.14, 0.36),
        pipe(YELLOW, [-0.44, y0 + 0.08, -0.3], [0.3, y0 + 0.08, -0.3], 0.06), pipe(YELLOW, [-0.3, y0 + 0.08, -0.3], [-0.3, y0 + 0.08, -0.06], 0.06));
      for (const [x, z, ph] of [[0.3, -0.26, 0], [0.3, 0.08, 0.4]]) {
        out.push(cyl("#e9e4d6", 0.11, 1, x, y0, z), cyl(RED, 0.116, 0.1, x, y0 + 0.7, z), cyl(RED, 0.116, 0.08, x, y0 + 0.9, z),
          ...smoke(WHITE, 0.24, x, y0 + 0.96, z, 0.55, 0.35, 2, ph));
      }
      out.tap = [-0.12, y0 + 0.36, 0.14];
    } else if (j % 3 === 1) {
      for (const [x, z, s] of [[-0.2, -0.16, 0.44], [0.22, 0.2, 0.34]]) {
        out.push(cyl(IRON, s * 0.6, 0.1, x, y0, z), ball(WHITE, s, x, y0 + 0.06, z), cyl(YELLOW, s * 1.01, 0.035, x, y0 + 0.045 + s * 0.5, z));
      }
      out.push(pipe(YELLOW, [-0.2, y0 + 0.05, -0.16], [-0.2, y0 + 0.05, 0.38], 0.05), pipe(YELLOW, [-0.44, y0 + 0.05, 0.38], [0.44, y0 + 0.05, 0.38], 0.05),
        cyl(PALE, 0.24, 0.2, 0.26, y0, -0.26), box(LED, 0.12, 0.05, 0.12, 0.26, y0 + 0.2, -0.26));
      out.tap = [-0.2, y0 + 0.52, -0.16];
    } else {
      out.push(cyl(IRON, 0.05, 1.15, 0.26, y0, -0.22), cone("*#ff8a2a", 0.17, 0.32, 0.26, y0 + 1.13, -0.22, { pulse: [0.2, 9, "y"] }),
        cone("*#ffd75e", 0.09, 0.18, 0.26, y0 + 1.14, -0.22, { pulse: [0.2, 11, "y"] }),
        box("#aab6c2", 0.54, 0.2, 0.38, -0.14, y0 + 0.12, 0.14), box(LED, 0.44, 0.05, 0.02, -0.14, y0 + 0.2, 0.335));
      for (const x of [-0.38, 0.1]) for (const z of [-0.02, 0.3]) out.push(box(IRON, 0.04, 0.12, 0.04, x, y0, z));
      for (const x of [-0.27, -0.01]) {
        out.push(cyl(DARK, 0.21, 0.02, x, y0 + 0.32, 0.14), spinner("box", WHITE, 0.2, 0.014, 0.045, x, y0 + 0.35, 0.14, [1, 6, 0]),
          spinner("box", WHITE, 0.2, 0.014, 0.045, x, y0 + 0.35, 0.14, [1, 6, TURN]));
      }
      out.tap = [-0.14, y0 + 0.4, 0.14];
    }
    return out;
  },

  // Ohio: three nuclear reactors. On each plot a cooling tower, steaming, and the dome the reactor is under.
  ({ j }) => {
    const y0 = 0.08, tx = -0.16, tz = -0.12, out = [box(GRAVEL, 0.94, y0, 0.94, 0, 0, 0),
      part("tower", "#e9e6dc", 0.6, 0.86, 0.6, tx, y0, tz), cyl("#8b9198", 0.4, 0.02, tx, y0 + 0.82, tz),
      cyl("#d5d9d6", 0.3, 0.26, 0.26, y0, 0.2), part("dome", "#d5d9d6", 0.3, 0.15, 0.3, 0.26, y0 + 0.26, 0.2), cyl(YELLOW, 0.306, 0.05, 0.26, y0 + 0.17, 0.2),
      box("#aab6c2", 0.46, 0.13, 0.18, -0.2, y0, 0.36), box(LED, 0.4, 0.035, 0.02, -0.2, y0 + 0.06, 0.455),
      ...smoke(WHITE, 0.36, tx, y0 + 0.74, tz, 0.7, 0.22, 3, j * 0.21)];
    out.tap = [0.26, y0 + 0.43, 0.2];
    return out;
  },

  // The United States: the national grid. Pylons as tall as the weather, and the transformers between them.
  ({ H, d, j }) => {
    const y0 = H * 0.8, out = [box("#c9c3b4", 0.94, y0, d * 0.94, 0, 0, 0), box(YELLOW, 0.975, 0.08, d * 0.975, 0, y0 - 0.11, 0)];
    if (j % 2 === 0) {
      out.push(pyr(GREY, 0.38, 2.5, 0.38, 0, y0, 0), ball(SIGNAL, 0.15, 0, y0 + 2.44, 0));
      for (const [y, w] of [[1.25, 0.95], [1.7, 0.75], [2.1, 0.5]]) {
        out.push(box(GREY, w, 0.06, 0.08, 0, y0 + y, 0), box(LED, 0.08, 0.15, 0.08, w / 2 - 0.04, y0 + y - 0.15, 0), box(LED, 0.08, 0.15, 0.08, 0.04 - w / 2, y0 + y - 0.15, 0));
      }
      out.tap = [0, y0 + 2.6, 0];
    } else {
      for (const x of [-0.28, 0, 0.28]) out.push(box("#7d8a94", 0.22, 0.6, 0.5 * d, x, y0, 0.08 * d), cyl("#e9e4d6", 0.09, 0.3, x, y0 + 0.6, 0.08 * d), box(LED, 0.11, 0.07, 0.11, x, y0 + 0.9, 0.08 * d));
      out.push(box(GREY, 0.06, 1.4, 0.06, 0.42, y0, -0.34 * d), box(GREY, 0.06, 1.4, 0.06, -0.42, y0, -0.34 * d), box(GREY, 0.9, 0.07, 0.07, 0, y0 + 1.4, -0.34 * d));
      out.tap = [0, y0 + 1.5, -0.34 * d];
    }
    return out;
  },

  // North America: every dam in Canada. High ground with the lake backed up on it, the wall, and the water coming down its face.
  ({ d }) => {
    const back = 0.47 * d, a = Math.atan2(0.72, 0.3), out = [box("#a3a595", 0.94, 0.4, 0.94 * d, 0, 0, 0),
      box("#a3a595", 0.94, 0.7, back - 0.02, 0, 0.4, -(back + 0.02) / 2), box(WATER, 0.74, 0.04, back - 0.14, 0, 1.1, -(back + 0.06) / 2), // the lake
      box("#e3ded0", 0.94, 1.2, 0.1, 0, 0, 0.03), turned("wedge", "#b3ae9f", 0.7, 0.72, 0.3, 0, 0.76, 0.23, [0, 0, 0]),                // the wall and its face
      box("#a3a595", 0.12, 0.8, 0.3, -0.41, 0.4, 0.23), box("#a3a595", 0.12, 0.8, 0.3, 0.41, 0.4, 0.23),
      box(WATER, 0.7, 0.06, back - 0.3, 0, 0.4, 0.3 + (back - 0.3) / 2),                                                                // the river below
      box(LED, 0.9, 0.04, 0.04, 0, 1.2, 0.03), box(YELLOW, 0.16, 0.16, 0.14, 0.24, 1.2, 0.03),
      box(WHITE, 0.2, 0.18, 0.12, 0.22, 0.46, 0.4), box(LED, 0.16, 0.04, 0.02, 0.22, 0.52, 0.465)];
    for (const x of [-0.2, 0, 0.2]) out.push(turned("box", "#f6fbff", 0.1, 0.02, 0.7, x, 0.795, 0.2285, [a, 0, 0])); // lying on the face, as far down as the river
    out.tap = [0, 1.26, 0.03];
    return out;
  },

  // Every continent: fusion reactors. A ring of magnets round a ring of something far too hot.
  ({ H, d }) => {
    const y0 = Math.max(0.3, H * 0.8), y1 = y0 + 0.13, out = [box("#c9cdd0", 0.94, y0, 0.94 * d, 0, 0, 0), box(YELLOW, 0.975, 0.07, 0.975 * d, 0, y0 - 0.1, 0),
      hoop("donut", WHITE, 0.62, 0, y1, 0), hoop("ring", "*#ff5fd2", 0.62, 0, y1 + 0.125, 0, null, { pulse: [0.03, 5] }), // the vessel, and what shows of the plasma
      cyl("*#c9a6ff", 0.15, 0.8, 0, y0, 0, { pulse: [0.1, 7, "xz"] }), cyl(IRON, 0.22, 0.1, 0, y0 + 0.8, 0)];
    for (let k = 0; k < 6; k++) {
      const t = k * Math.PI / 3;
      out.push(turned("box", "#c98a4a", 0.37, 0.36, 0.065, 0.31 * Math.cos(t), y1, -0.31 * Math.sin(t), [0, t, 0]));
    }
    for (const [x, z] of [[0, 0.471 * d], [0, -0.471 * d]]) out.push(box(LED, 0.3, 0.07, 0.02, x, y0 * 0.45, z));
    out.tap = [0, y0 + 0.92, 0];
    return out;
  },

  // The oceans: vents in the sea floor, standing up out of the water, smoking, with a collar and a pipe on the tallest.
  ({ d, j }) => {
    const out = [box("#123257", 0.94, 0.12, 0.94 * d, 0, 0, 0)];
    for (const [x, z, w, h, ph] of [[-0.16, -0.12, 0.42, 1.2, 0], [0.2, 0.14, 0.32, 0.82, 0.3], [-0.08, 0.3, 0.24, 0.56, 0.6]]) {
      out.push(cone("#3b3f45", w, h, x, 0.1, z), cyl("*#ff7a1a", w * 1.22, 0.03, x, 0.1, z),
        ball("*#ff8a2a", w * 0.3, x, 0.1 + h - w * 0.36, z, { pulse: [0.15, 6] }), ...smoke("#5d6269", w * 0.75, x, 0.1 + h - w * 0.2, z, 0.6, 0.3, 2, ph + j * 0.17));
    }
    out.push(hoop("ring", STEEL, 0.4, -0.16, 0.72, -0.12), pipe(YELLOW, [0.03, 0.72, -0.12], [0.4, 0.72, -0.38], 0.07), pipe(YELLOW, [0.4, 0.72, -0.38], [0.4, 0.1, -0.38], 0.07),
      box(LED, 0.13, 0.09, 0.13, 0.4, 0.74, -0.38));
    out.tap = [0.4, 0.86, -0.38];
    return out;
  },

  // The entire planet: taps sunk through the crust into the core, and what comes up them.
  ({ H, j }) => {
    const T = Math.max(3, H * 1.15), out = [cyl(DARK, 0.92, 0.5, 0, 0, 0), cyl("*#ff7a1a", 0.62, 1.04, 0, -0.5, 0),
      cyl("*#ffb45a", 0.2, T, 0, 0.5, 0, { pulse: [0.14, 7, "xz"] }),
      box(YELLOW, 0.52, 0.2, 0.52, 0, T + 0.5, 0), box(LED, 0.3, 0.08, 0.3, 0, T + 0.7, 0),
      ...smoke("*#fff0b0", 0.34, 0, 0.5, 0, T - 0.2, 0.4, 2, j * 0.23)];
    for (const f of [0.3, 0.62, 0.94]) out.push(hoop("ring", IRON, 0.46, 0, 0.5 + T * f, 0));
    for (const x of [-0.23, 0.23]) for (const z of [-0.23, 0.23]) out.push(box(DARK, 0.05, T, 0.05, x, 0.5, z));
    out.tap = [0, T + 0.8, 0];
    return out;
  },
];

// ---------- water ----------
// Each stands where the territory says the water is, facing it (x is toward the water), and is handed: wx and wy (how
// far off the water is, and how far up), lift (how high out of the water it should stand, on its own foot) and t
// (where its pipe to the racks should end).
export const WATER_WORKS = [
  null,

  // The bedroom: the jug off a water cooler, on a milk crate, one filled from the bathroom sink and one from the toilet.
  // Their hoses lie along the floor, out through the bedroom door (`via`: how far off it is, straight ahead) and across
  // the bathroom to the water (at `to`), up over the rim and in.
  ({ wx, wy, t, via, to }) => {
    const run = [[0.04, 1.6, 0], [0.4, 1.78, 0]]; // out of the cap
    if (!to) run.push([wx * 0.62, 1.2, 0], [wx, wy + 0.3, 0]);
    else {
      const F = 0.07, dx = to[0] - via, dz = to[2], far = Math.hypot(dx, dz) || 1, ux = dx / far, uz = dz / far;
      const short = (d, y) => [to[0] - ux * d, y, to[2] - uz * d];              // that far short of the water, coming from the door
      const lay = (a, b, k) => [1, 2].map((i) => [a[0] + (b[0] - a[0]) * i / 3 - (b[2] - a[2]) * k * (3 - 2 * i), F, a[2] + (b[2] - a[2]) * i / 3 + (b[0] - a[0]) * k * (3 - 2 * i)]); // (a hose never lies straight)
      const A = [0.84, F, 0], V = [via, F, 0], B = short(1, F);
      run.push([0.7, 1, 0], A, V, ...lay(V, B, 0.05), B, short(0.66, to[1] + 0.34), short(0.3, to[1] + 0.42), short(0.1, to[1] + 0.02));
    }
    return [
      box("#d9534a", 0.74, 0.4, 0.74, -0.1, 0, 0),
      cyl(GLASS, 0.64, 0.9, -0.1, 0.4, 0), cyl(GLASS, 0.27, 0.2, -0.1, 1.3, 0), cyl(WATER, 0.56, 0.86, -0.1, 0.42, 0, { lvl: "y" }),
      box(WHITE, 0.34, 0.16, 0.34, -0.1, 1.5, 0), box(LED, 0.13, 0.06, 0.13, -0.1, 1.66, 0),
      ...hose(GREEN, run, 0.11),
      pipe(MAIN, [-0.42, 0.2, 0], t, 0.1, { dry: DRY }),
    ];
  },

  // Mom's house: her garden hose, off its reel, filling a rain barrel from the tub under the tap.
  ({ wx, wy, t }) => [
    turned("cyl", "#c9644a", 0.82, 0.06, 0.82, -0.4, 0.64, 0.25, [TURN, 0, 0]), turned("cyl", "#c9644a", 0.82, 0.06, 0.82, -0.4, 0.64, -0.25, [TURN, 0, 0]),
    turned("cyl", GREEN, 0.6, 0.44, 0.6, -0.4, 0.64, 0, [TURN, 0, 0]),                                   // the reel, with the hose wound on it
    box(IRON, 0.52, 0.1, 0.66, -0.4, 0, 0), box(IRON, 0.08, 0.62, 0.08, -0.4, 0.1, 0.31), box(IRON, 0.08, 0.62, 0.08, -0.4, 0.1, -0.31),
    spinner("box", DARK, 0.46, 0.07, 0.05, -0.4, 0.64, 0.3, [2, 1.6, 0]),                                // ...being wound
    box(WOOD, 0.72, 0.12, 0.72, 0.42, 0, 0), cyl(GLASS, 0.64, 1, 0.42, 0.12, 0), cyl(WATER, 0.56, 0.96, 0.42, 0.14, 0, { lvl: "y" }),
    cyl(WOOD, 0.67, 0.055, 0.42, 0.36, 0), cyl(WOOD, 0.67, 0.055, 0.42, 0.86, 0),                        // the barrel
    ...hose(GREEN, [[0.42, 1.02, 0], [0.62, 1.32, 0], [wx * 0.6, 0.1, 0], [wx - 0.35, 0.1, 0], [wx, wy + 0.28, 0], [wx, wy - 0.1, 0]], 0.11),
    pipe(GREEN, [-0.4, 0.3, 0], t, 0.11, { dry: DRY }),
  ],

  // Gary's: his pool pump and its sand filter, with the hose in his pool. Somebody's float is still in there.
  ({ wx, wy, t }) => [
    box("#c9cdd0", 1.5, 0.1, 1.2, -0.1, 0, 0),
    ball("#d9c9a3", 0.78, -0.4, 0.1, -0.18), cyl(IRON, 0.8, 0.06, -0.4, 0.46, -0.18), box(DARK, 0.2, 0.14, 0.2, -0.4, 0.86, -0.18),
    spinner("box", SIGNAL, 0.44, 0.05, 0.09, -0.4, 1.03, -0.18, [1, 2.2, 0]),
    turned("cyl", DARK, 0.34, 0.5, 0.34, 0.22, 0.3, -0.18, [0, 0, TURN]), turned("cyl", BLUE, 0.44, 0.2, 0.44, 0.56, 0.3, -0.18, [0, 0, TURN]),
    cyl(GLASS, 0.44, 0.95, -0.3, 0.1, 0.36), cyl(WATER, 0.36, 0.91, -0.3, 0.12, 0.36, { lvl: "y" }),
    ...hose(STREAM, [[0.66, 0.3, -0.18], [1, 0.46, -0.1], [wx - 0.2, wy + 0.42, 0], [wx, wy - 0.15, 0]], 0.17),
    hoop("donut", "#ff7ab8", 0.34, wx + 0.75, wy + 0.05, 0.6),
    pipe(MAIN, [-0.6, 0.22, 0.1], t, 0.2, { dry: DRY }),
  ],

  // The neighborhood: everybody's sprinklers, piped into one, going round and round by the pond.
  ({ wx, wy, t }) => {
    const out = [box("#4f7a55", 0.9, 0.36, 0.56, -0.25, 0, 0.3), box("#6d9a72", 0.94, 0.05, 0.6, -0.25, 0.36, 0.3),
      cyl(GLASS, 0.5, 1, -0.3, 0, -0.35), cyl(WATER, 0.42, 0.96, -0.3, 0.02, -0.35, { lvl: "y" }),
      pipe(WHITE, [-0.72, 0.5, 0.3], [0.5, 0.5, 0.3], 0.12, { intake: -1 }),
      ...hose(HOSE, [[0.5, 0.5, 0.3], [0.72, 0.3, 0.2], [wx - 0.15, wy + 0.3, 0], [wx, wy - 0.15, 0]], 0.14),
      pipe(MAIN, [-0.7, 0.2, 0.3], t, 0.16, { dry: DRY })];
    for (const [x, ph] of [[-0.55, 0], [0.2, 1.1]]) {
      out.push(cyl(WHITE, 0.09, 0.86, x, 0.5, 0.3), box(DARK, 0.16, 0.1, 0.16, x, 1.36, 0.3), spinner("box", BLUE, 0.7, 0.05, 0.08, x, 1.49, 0.3, [1, 3, ph]));
      for (const f of [1, -1]) out.push(spinner("box", "#cfeafc", 0.36, 0.045, 0.045, x, 1.49, 0.3, [1, 3, ph], { o: [f * 0.5, 0.07, 0], r: [0, 0, f * 0.4], wet: 1 }));
    }
    return out;
  },

  // The town: a brick pump house, and a main up the side of the water tower, over the rim and down into it.
  ({ wx, wy, t }) => {
    const top = wy + 0.45;
    return [box(BRICK, 0.9, 0.6, 0.8, -0.3, 0, 0), pyr("#59636e", 1.02, 0.34, 0.92, -0.3, 0.6, 0), box(WHITE, 0.2, 0.36, 0.03, -0.3, 0, 0.41), box(LED, 0.2, 0.12, 0.03, -0.3, 0.42, 0.41),
      ...hose(MAIN, [[0.1, 0.3, 0], [0.5, 0.3, 0], [0.5, top, 0], [wx, top, 0], [wx, wy - 0.15, 0]], 0.26),
      hoop("ring", SIGNAL, 0.5, 0.5, 1.1, 0.2, [TURN, 0, 0]), spinner("box", SIGNAL, 0.46, 0.05, 0.05, 0.5, 1.1, 0.2, [2, 1.2, 0]), spinner("box", SIGNAL, 0.46, 0.05, 0.05, 0.5, 1.1, 0.2, [2, 1.2, TURN]),
      cyl(GLASS, 0.36, 1.3, 0.2, 0, -0.5), cyl(WATER, 0.28, 1.26, 0.2, 0.02, -0.5, { lvl: "y" }),
      pipe(MAIN, [-0.75, 0.2, 0], t, 0.2, { dry: DRY })];
  },

  // The county: a windpump on the river, the kind every farm had, filling a stock tank.
  ({ wx, t }) => {
    const x = 0.2, out = [box("#c9cdd0", 1.6, 0.1, 1, -0.15, 0, 0),
      box(GREY, 0.4, 0.03, 0.4, x, 0.75, 0), box(GREY, 0.24, 0.03, 0.24, x, 1.4, 0), box(GREY, 0.14, 0.1, 0.34, x, 2, 0.02),
      box(RED, 0.03, 0.34, 0.5, x, 1.9, -0.42), turned("cyl", RED, 0.17, 0.1, 0.17, x, 2.05, 0.2, [TURN, 0, 0]),
      pipe(IRON, [x, 0.1, 0], [x, 2, 0], 0.04), pipe(HOSE, [x, 0.5, 0], [-0.5, 0.62, 0], 0.08),
      cyl(GLASS, 0.72, 0.5, -0.5, 0.1, 0), cyl(WATER, 0.64, 0.46, -0.5, 0.12, 0, { lvl: "y" }),
      ...hose(HOSE, [[x + 0.2, 0.25, 0], [wx, 0.25, 0], [wx, -0.3, 0]], 0.14),
      pipe(MAIN, [-0.88, 0.22, 0], t, 0.18, { dry: DRY })];
    for (const fx of [-1, 1]) for (const fz of [-1, 1]) out.push(pipe(GREY, [x + fx * 0.27, 0.1, fz * 0.27], [x + fx * 0.05, 2, fz * 0.05], 0.05));
    for (let k = 0; k < 4; k++) out.push(spinner("box", WHITE, 1.1, 0.11, 0.02, x, 2.05, 0.25, [2, 1.7, k * Math.PI / 4]));
    return out;
  },

  // Ohio: an intake crib out in Lake Erie, brick on a stone foot, with a lamp on top, and a main ashore.
  ({ wx, t, lift: y }) => [
    cyl("#a9a79c", 1.3, y + 0.5, 0, -0.5, 0),
    cyl(BRICK, 1, 0.6, 0, y, 0), cyl(WHITE, 1.02, 0.08, 0, y + 0.24, 0), cone("#59636e", 1.2, 0.42, 0, y + 0.6, 0),
    cyl(WHITE, 0.22, 0.2, 0, y + 1, 0), cyl(LED, 0.17, 0.1, 0, y + 1.2, 0), spinner("box", LED, 0.62, 0.04, 0.07, 0, y + 1.26, 0, [1, 1.5, 0]),
    box("#c9cdd0", 0.7, 0.08, 0.7, -0.78, y - 0.08, 0), cyl(GLASS, 0.46, 0.9, -0.82, y, 0), cyl(WATER, 0.38, 0.86, -0.82, y + 0.02, 0, { lvl: "y" }),
    ...hose(HOSE, [[0.5, y + 0.3, 0], [wx, y + 0.3, 0], [wx, -0.4, 0]], 0.3),
    pipe(MAIN, [-0.95, y + 0.14, 0.3], t, 0.26, { dry: DRY }),
  ],

  // The United States: a paddle steamer, off the Mississippi, pumping as it goes.
  ({ t }) => {
    const out = [box(DARK, 0.62, 0.1, 1.6, 0, -0.04, 0), box(WHITE, 0.6, 0.2, 1.56, 0, 0.06, 0),
      box(WHITE, 0.5, 0.2, 1.05, 0, 0.26, 0.1), box(RED, 0.54, 0.03, 1.09, 0, 0.46, 0.1),
      box(WHITE, 0.42, 0.18, 0.75, 0, 0.49, 0.12), box(RED, 0.46, 0.03, 0.79, 0, 0.67, 0.12),
      box(WHITE, 0.24, 0.16, 0.24, 0, 0.7, 0.3), box(RED, 0.3, 0.04, 0.3, 0, 0.86, 0.3),
      cyl(GLASS, 0.3, 0.42, 0, 0.26, 0.62), cyl(WATER, 0.24, 0.4, 0, 0.27, 0.62, { lvl: "y" }),
      ...hose(HOSE, [[0, 0.5, 0.72], [0, 0.45, 0.95], [0, -0.1, 0.95]], 0.08),
      pipe(MAIN, [-0.3, 0.2, 0], t, 0.12, { dry: DRY })];
    for (const x of [-0.13, 0.13]) out.push(cyl(BLACK, 0.1, 0.5, x, 0.67, -0.1), cyl(RED, 0.14, 0.06, x, 1.14, -0.1), ...smoke(WHITE, 0.22, x, 1.12, -0.1, 0.5, 0.4, 2, x));
    for (let k = 0; k < 3; k++) out.push(spinner("box", RED, 0.5, 0.66, 0.05, 0, 0.28, -0.92, [0, 2.5, k * Math.PI / 3])); // the wheel at the stern
    return out;
  },

  // North America: a drinking straw, in the Great Lakes.
  ({ t }) => {
    const n = 6, seg = 0.46, x = 0.15, y1 = -0.45 + n * seg, a = [x, y1, 0], b = [-0.75, y1 + 0.45, 0];
    const out = [cyl("#c9cdd0", 1, 0.12, x, -0.02, 0), cyl(GLASS, 0.36, 0.6, x - 0.36, 0.1, 0.3), cyl(WATER, 0.28, 0.57, x - 0.36, 0.11, 0.3, { lvl: "y" }),
      box(BLUE, 0.2, 0.2, 0.2, x + 0.34, 0.1, -0.2), box(LED, 0.1, 0.05, 0.1, x + 0.34, 0.3, -0.2),
      ball(WHITE, 0.32, x, y1 - 0.16, 0), pipe(STREAM, b, t, 0.14, { wet: 1 })];
    for (let k = 0; k < n; k++) out.push(cyl(k % 2 ? WHITE : SIGNAL, 0.3, seg, x, -0.45 + k * seg, 0, { intake: 1 }));
    for (let k = 0; k < 3; k++) out.push(pipe(k % 2 ? SIGNAL : WHITE, lerp(a, b, k / 3), lerp(a, b, (k + 1) / 3), 0.3, { intake: 1 }));
    return out;
  },

  // Every continent: the polar ice caps, towed in a berg at a time and melted under lamps.
  ({ t }) => [
    box(IRON, 1.6, 0.2, 0.9, 0, -0.06, 0), box(DARK, 1.64, 0.05, 0.94, 0, 0.1, 0),
    box(RED, 0.3, 0.3, 0.44, 0.6, 0.15, 0), box(WHITE, 0.24, 0.16, 0.36, 0.6, 0.45, 0), cyl(BLACK, 0.1, 0.26, 0.66, 0.61, 0.1),
    box("#f6fbff", 0.95, 0.3, 0.72, -0.2, 0.15, 0, { lvl: "all" }),
    pyr("#eef6fa", 0.7, 0.95, 0.6, -0.35, 0.2, -0.05, { lvl: "all", r: [0, 0.5, 0] }), pyr("#d6ecf7", 0.5, 0.65, 0.5, 0.05, 0.2, 0.12, { lvl: "all", r: [0, -0.3, 0] }),
    box(DARK, 0.05, 1.25, 0.05, -0.72, 0.15, 0.4), box(DARK, 0.05, 1.25, 0.05, -0.72, 0.15, -0.4), box(LED, 0.1, 0.08, 0.9, -0.72, 1.36, 0),
    pipe(MAIN, [-0.75, 0.2, 0], t, 0.14, { dry: DRY }),
  ],

  // The oceans: a tap, on the Pacific.
  ({ t, lift: y }) => [
    cyl(IRON, 0.7, y + 0.5, 0, -0.5, 0),
    cyl("#c9cdd0", 0.46, 0.4, 0, y, 0), cyl(GLASS, 0.5, 0.8, 0, y + 0.4, 0), cyl(WATER, 0.42, 0.78, 0, y + 0.41, 0, { lvl: "y" }), cyl("#c9cdd0", 0.46, 0.35, 0, y + 1.2, 0),
    box(STEEL, 0.62, 0.34, 0.62, 0, y + 1.55, 0), cyl(SIGNAL, 0.1, 0.26, 0, y + 1.89, 0),
    spinner("box", SIGNAL, 0.95, 0.1, 0.14, 0, y + 2.2, 0, [1, 1.2, 0]), spinner("box", SIGNAL, 0.95, 0.1, 0.14, 0, y + 2.2, 0, [1, 1.2, TURN]),
    ...hose("#c9cdd0", [[0, y + 1.72, 0], [-0.95, y + 1.72, 0], [-0.95, y + 1.4, 0]], 0.3, 1),
    pipe(STREAM, [-0.95, y + 1.45, 0], t, 0.16, { wet: 1 }),
  ],

  // The entire planet: there is no water left on it, so it is drilled for. A rig far bigger than the towers round it,
  // its drill turning, and what comes up kept in a tank beside it.
  ({ t }) => {
    const top = 4, x = -0.4, tx = 0.68, half = (y) => 0.56 - 0.42 * (y - 0.22) / (top - 0.22); // (how wide the derrick is, that far up)
    const out = [box(IRON, 2.3, 0.22, 1.5, 0, 0, 0), box(BLACK, 0.66, 0.05, 0.66, x, 0.22, 0),                      // the deck, and the hole in it
      cyl(GREY, 0.2, top + 0.6, x, -0.7, 0),                                                                      // the drill, going down
      spinner("box", BLUE, 0.6, 0.22, 0.6, x, 0.5, 0, [1, 3, 0]),                                                 // the table that turns it
      box(STEEL, 0.46, 0.26, 0.46, x, top, 0), box(LED, 0.18, 0.13, 0.18, x, top + 0.26, 0),                      // the crown, and a light for aircraft
      cyl(GLASS, 0.8, 1.5, tx, 0.22, 0), cyl(WATER, 0.7, 1.46, tx, 0.24, 0, { lvl: "y" }), cyl(IRON, 0.84, 0.08, tx, 1.72, 0), // the tank
      ...hose(MAIN, [[x + 0.1, 1.05, 0], [x + 0.5, 2.05, 0], [tx, 2.05, 0], [tx, 1.76, 0]], 0.13, 1),                // up out of the hole and over into it
      box(BLUE, 0.42, 0.36, 0.42, tx, 0.22, 0.5), box(LED, 0.2, 0.06, 0.2, tx, 0.58, 0.5),                        // the pump
      ...smoke("#d9d6cc", 0.4, x + 0.2, 0.3, 0.3, 0.8, 0.5, 2, 0),                                                // dust
      pipe(MAIN, [tx, 0.4, -0.45], t, 0.16, { dry: DRY })];
    for (const fx of [-1, 1]) for (const fz of [-1, 1]) out.push(pipe(GREY, [x + fx * 0.56, 0.22, fz * 0.56], [x + fx * 0.14, top, fz * 0.14], 0.09)); // its four legs
    for (const y of [1.3, 2.3, 3.2]) { // ...braced
      const w = half(y);
      for (const f of [-1, 1]) out.push(pipe(GREY, [x - w, y, f * w], [x + w, y, f * w], 0.06), pipe(GREY, [x + f * w, y, -w], [x + f * w, y, w], 0.06));
    }
    for (let k = 0; k < 7; k++) out.push(spinner("box", STEEL, 0.5, 0.05, 0.2, x, 0.85 + k * 0.42, 0, [1, 3, k * 0.9], { r: [0.5, 0, 0] })); // the screw on the drill, going round
    return out;
  },
];
