// Globe events use the same block scale as the closer territories. Each
// moving part gets a single pivot, independent of the number of voxels.
export function globalEvent(stage, { box, joint }) {
  const ink = 0x172037, white = 0xfffcf0, red = 0xf44039, gold = 0xffbc23;
  const steel = 0x718298, silver = 0xcad6e7, water = 0x17b9ec, ice = 0xb5f7ff;

  if (stage === 8) {
    // USA. Cut the four corners off each course of the rocket's body.
    const body = joint(0, 0, 0), tilt = -.43;
    body.rotation.z = tilt;
    const shell = (y, h, w, c) => {
      box(0, y, 0, w - 2, h, w, c, body);
      for (const side of [-1, 1]) box(side * (w - 1) / 2, y, 0, 1, h, w - 2, c, body);
    };
    shell(1, 7, 8, white);
    shell(5, 1, 7, silver);
    shell(6.5, 2, 7, red);
    shell(8.5, 2, 5, red);
    shell(10, 1, 3, red);
    box(0, 11, 0, 1, 1, 1, red, body);
    box(-1.9, 6.65, 3.55, .9, 1.3, .2, 0xffaaa2, body);
    box(-1, 8.25, 2.55, .9, 1.4, .2, 0xffaaa2, body);
    // Stepped rim and window reflections.
    const window = (z, w, c) => {
      box(0, 1.55, z, w, w - 1.7, .45, c, body);
      box(0, 1.55, z + .02, w - 1.7, w, .45, c, body);
    };
    window(4.15, 5.2, ink);
    window(4.46, 3.9, 0x2871c8);
    box(-.65, 2.3, 4.76, 1.05, .95, .2, ice, body);
    box(.5, .55, 4.76, 1.6, .7, .2, water, body);
    shell(-3.8, 2.6, 8, 0x204bb3);
    for (const x of [-2.25, 0, 2.25]) {
      box(x, -3.8, 4.08, .65, 1.8, .2, white, body);
      box(x, -3.8, 4.1, 1.8, .65, .2, white, body);
    }
    for (const side of [-1, 1]) {
      box(4.65 * side, -3.4, 0, 1.3, 5.6, 2.8, red, body);
      box(5.95 * side, -5.2, 0, 1.3, 5.2, 2.4, red, body);
      box(7.25 * side, -6.9, 0, 1.3, 4.5, 1.8, 0xc72034, body);
      box(6.6 * side, -6.45, .05, 2.65, .95, 2.55, white, body);
    }
    shell(-5.55, .9, 7, red);
    shell(-6.55, 1.1, 5, ink);
    shell(-7.5, .8, 6, steel);
    const jet = joint(7.9 * Math.sin(tilt), -7.9 * Math.cos(tilt), 0);
    jet.rotation.z = tilt;
    box(0, -1, 0, 4.7, 2, 3.8, 0xff6718, jet);
    box(0, -2.6, 0, 3, 1.2, 2.5, 0xff8c13, jet);
    box(0, -3.95, 0, 1.3, 1.5, 1.5, gold, jet);
    box(0, -1.3, 1.9, 2.2, 2.45, .6, 0xffda32, jet);
    box(0, -.75, 2.24, 1, 1.45, .2, 0xfff899, jet);
    const exhaust = jet.position.clone();
    return (t, tap) => {
      body.position.set(1.45 * tap, 3 * tap, 0);
      jet.position.copy(exhaust).add(body.position);
      jet.scale.y = 1 + .16 * Math.sin(16 * t) + .09 * Math.sin(29 * t) + .95 * tap;
    };
  }

  if (stage === 9) {
    // Canada goose, heading across the map. The wing pivots sit at its shoulders.
    const yaw = .76, bird = joint(0, 0, 0), black = 0x242636;
    bird.rotation.y = yaw;
    box(0, -.35, -.6, 5, 3.6, 8, 0x996949, bird);
    box(0, -1.75, -.2, 4.4, 1.25, 7.8, 0xe8d5b5, bird);
    box(0, -.2, 3.35, 4.5, 3.1, 2.35, 0xe4bf86, bird);
    box(0, -.1, -5.25, 4.4, 2.55, 1.3, white, bird);
    box(0, .5, -6.9, 3.8, 1.15, 2.15, black, bird);
    box(0, 1.35, 4.4, 2.85, 3.05, 2.8, black, bird);
    box(0, 2.5, 6.2, 2.65, 2.8, 3.5, black, bird);
    box(0, 3.3, 7.9, 2.5, 2.75, 3.5, black, bird);
    box(0, 4.9, 9.45, 4.2, 3.75, 4.35, black, bird);
    box(0, 7.1, 9.5, 3.05, .65, 3, black, bird);
    box(0, 4.72, 12.8, 2.5, 1.18, 2.45, 0x454353, bird);
    box(0, 4.1, 12.48, 2.45, .44, 2.2, ink, bird);
    box(0, 5.48, 11.72, 1.85, .4, 1.4, 0x55566a, bird);
    box(0, 3.3, 10.1, 4.28, .94, 2.9, white, bird);
    const wings = [];
    for (const side of [-1, 1]) {
      box(side * 2.06, 4.4, 9.3, .27, 2.1, 2.4, white, bird);
      box(side * 1.79, 5.67, 11.19, .95, 1.3, 1.26, 0x070e1a, bird);
      box(side * 2.08, 5.96, 11.62, .49, .49, .55, white, bird);
      box(side * 1.2, -1.33, -6.18, .8, .6, 3.8, ink, bird);
      const wing = joint(side * 1.8 * Math.cos(yaw), .75, -side * 1.8 * Math.sin(yaw));
      wing.rotation.y = yaw;
      wings.push(wing);
      box(side * 2, 0, -.4, 4.2, 1.35, 5.7, 0xb0845b, wing);
      box(side * 5.5, 0, -.95, 3, 1.2, 5.3, 0x835738, wing);
      box(side * 4.5, -.1, -3.15, 6.8, .95, 1.8, 0xf2e3cd, wing);
      for (let i = 0; i < 4; i++) {
        box(side * (7.65 + i * 1.1), .05, -1.35 - i * 1.23, 1.1, .98, 5.25 - i * .55,
          i % 2 ? 0x342e34 : 0x443a39, wing);
      }
      box(side * 5.3, .65, -.5, 2, .28, 1.25, 0xd2aa76, wing);
    }
    return (t, tap) => {
      const lift = .36 + .58 * Math.sin(4.8 * t) - .8 * tap;
      bird.rotation.x = -.2 * tap;
      wings[0].rotation.z = -lift;
      wings[1].rotation.z = lift;
    };
  }

  if (stage === 10) {
    // Orbital relay, with two hinged photovoltaic arrays and a tracking dish.
    const bus = joint(0, -1.6, 0);
    box(0, 0, 0, 7.1, 6, 6, gold, bus);
    box(0, 3.4, 0, 7.6, 1.1, 6.4, silver, bus);
    box(0, -3.4, 0, 7.6, 1.1, 6.4, steel, bus);
    box(0, -4.45, 0, 4.2, 1.1, 4.1, ink, bus);
    box(0, -5.2, 0, 3.5, .5, 3.5, water, bus);
    box(0, 0, 3.15, 5.3, 4.25, .45, 0xf48526, bus);
    box(0, 0, 3.36, 3.9, 3.45, .5, ink, bus);
    box(0, 0, 3.75, 2.55, 2.45, .4, water, bus);
    box(-.48, .48, 4, 1, 1, .2, ice, bus);
    for (const side of [-1, 1]) {
      box(side * 4.35, 0, 0, 2.3, 1.4, 1.4, steel, bus);
      box(side * 5, 0, 0, 1.05, 2.35, 2.35, ink, bus);
      box(side * 9.55, 0, 0, 8.55, 7.95, 1.15, 0x9cdfff, bus);
      for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) {
        box(side * (6.99 + 2.6 * i), j * 2.45, .58, 2.24, 2.05, .36,
          (i + j) % 3 ? 0x1552b7 : 0x388cff, bus);
      }
    }
    bus.rotation.z = -.18;
    box(0, 5, 0, 1.55, 3, 1.55, ink, bus);
    const dish = joint(1.1, 4.4, 0);
    box(0, 0, 0, 5.7, 5.7, 2, steel, dish);
    box(0, 0, 1, 6.2, 8, 1.3, white, dish);
    box(0, 0, 1.05, 8, 6.2, 1.3, white, dish);
    for (const side of [-1, 1]) {
      box(0, side * 4, 1.8, 5.4, 1.1, 1.65, silver, dish);
      box(side * 4, 0, 1.8, 1.1, 5.4, 1.65, silver, dish);
    }
    box(0, 0, 3, .82, .82, 3.8, ink, dish);
    box(0, 0, 5, 1.9, 1.9, 1.75, red, dish);
    dish.rotation.x = -.94;
    return (t, tap) => { dish.rotation.y = -.73 + .32 * Math.sin(1.95 * t) + .85 * tap; };
  }

  if (stage === 11) {
    // Research sub with a stepped bow, brass port rims and a turning screw.
    const yellow = 0xffda23, trim = 0xf68714;
    box(0, 0, 0, 13, 9, 8, yellow);
    box(0, -.35, 0, 12, 6.45, 10, 0xffbf14);
    box(0, -4.6, 0, 11.5, 1.5, 6.5, trim);
    for (const side of [-1, 1]) {
      box(side * 7.3, 0, 0, 1.6, 7.35, 7, yellow);
      box(side * 8.85, 0, 0, 1.5, 5.3, 5, gold);
    }
    box(-8.2, -.1, 0, 2.35, 10.8, 1.8, trim);
    box(-10.4, 0, 0, 2.4, 2.7, 2.7, steel);
    box(10, -.45, 0, 1.25, 2.6, 2.6, ink);
    box(10.9, -.45, 0, .75, 1.9, 1.9, white);
    const prop = joint(-11.8, 0, 0);
    box(0, 0, 0, 1.5, 2, 2, ink, prop);
    for (const side of [-1, 1]) box(0, side * 2.25, side * .45, 1, 3.6, 2, 0xef4934, prop);
    for (const x of [-4, .2, 4.4]) {
      box(x, .18, 5, 3.35, 3.9, .35, white);
      box(x, .18, 5.16, 3.95, 2.84, .28, white);
      box(x, .18, 5.31, 3, 3, .32, ink);
      box(x, .18, 5.48, 2.15, 2.15, .25, 0x146598);
      box(x - .35, .61, 5.62, .97, .88, .21, ice);
    }
    box(.75, 5.45, 0, 5.6, 2.1, 4.4, gold);
    box(.75, 6.85, 0, 6.15, .75, 4.7, trim);
    box(.6, 8.65, 0, 1.52, 3.25, 1.5, steel);
    box(1.85, 10.35, 0, 4, 1.65, 1.65, silver);
    box(4, 10.35, 0, 1.1, 2.25, 2.25, red);
    box(4.8, 10.35, 0, .6, 1.65, 1.65, ink);
    box(-4.25, 5.8, 0, .66, 3.2, .66, ink);
    box(-4.25, 7.5, 0, 1.25, 1.25, 1.25, red);
    return (t, tap) => { prop.rotation.x = t * 6.4 + 4 * tap; };
  }

  if (stage === 12) {
    // Alien pilot in an open-front cyan bubble. Staggered bands form the
    // metal saucer, with the running lights revolving along its perimeter.
    const mint = 0x96f243, lime = 0x52c657, violet = 0x775de0;
    function deck(y, h, r, c) {
      box(0, y, 0, 2 * r, h, r * .9, c);
      for (const side of [-1, 1]) {
        box(0, y, side * r * .59, r * 1.75, h, r * .28, c);
        box(0, y, side * r * .81, r * 1.39, h, r * .16, c);
        box(0, y, side * r * .945, r * .85, h, r * .11, c);
      }
    }
    deck(-5.6, 1, 4, 0x3bfff5);
    deck(-4.5, 1.2, 6.6, violet);
    deck(-3.35, 1.1, 9, 0x4935a6);
    deck(-2, 1.6, 10.45, 0x212444);
    deck(-.65, 1.1, 11, 0xb4abff);
    deck(.35, .9, 9.1, 0x7662cf);
    deck(1.2, .8, 6.5, 0x443498);
    const bulbs = joint(0, -2, 0);
    for (let i = 0; i < 20; i++) {
      const a = i * Math.PI / 10;
      box(Math.sin(a) * 10.94, 0, Math.cos(a) * 10.94, 1.35, 1.08, .85,
        [0x32ffff, 0xff709e, 0xffe348, white][i % 4], bulbs, 0, 0, a);
    }
    box(0, 4, -1.45, 11.3, 5, 6.4, water);
    box(0, 7.1, -1.32, 9.4, 1.8, 5.7, 0x5ae7ff);
    box(0, 8.45, -1.35, 6.9, .9, 4, ice);
    box(0, 4.35, 1.1, 7.7, 4.75, 4, mint);
    box(0, 4.3, 1.1, 9.05, 2.5, 3.5, lime);
    box(0, 1.95, 1.65, 5.3, 1.35, 3.1, lime);
    box(0, 2.95, 3.15, 1.45, .48, .22, ink);
    for (const side of [-1, 1]) {
      box(side * 2, 4.6, 3.22, 1.6, 2.05, .52, 0x1e183b, undefined, .28 * side);
      box(side * 2 - .13, 5, 3.54, .6, .55, .22, white);
      box(side * 2.8, 3.22, 3.2, 1.1, .61, .31, 0xff918c);
      box(side * 4.83, 6.46, 1.55, 1.05, 1.45, .8, ice);
    }
    box(0, 7, 1.45, .65, 1.85, .65, lime);
    box(0, 8.25, 1.45, 1.65, 1.65, 1.65, 0xff5887);
    const beam = joint(0, -3, 0);
    for (let i = 0; i < 5; i++) {
      box(0, -1.6 * i, 0, 4 + i * 1.55, 1.1, 4 + i * 1.55, i % 2 ? water : ice, beam);
    }
    return (t, tap) => {
      bulbs.rotation.y = .7 * t + .8 * tap;
      beam.visible = tap > 0;
      beam.scale.y = tap;
    };
  }
}
