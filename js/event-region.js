// Small visitors seen above the neighborhood, town, county and Ohio.
const ink = 0x222b40, steel = 0x465577, ivory = 0xfff4d6, gold = 0xffb31b;

function courier(box, joint) {
  // A compact quadrotor with its rear motors raised above the front pair.
  const rotors = [];
  for (const side of [-1, 1]) {
    box(side * 2.7, 2.8, 0, 1.4, 1, 8.3, steel);
    for (const end of [-1, 1]) {
      const x = side * (end > 0 ? 8.7 : 6.7), z = end * 4;
      const y = end > 0 ? 2.8 : 4.1;
      box(side * 2.7, (y + 2.8) / 2, z, 1.4, y - 1.8, 1.4, steel);
      box((side * 2.7 + x) / 2, y, z, Math.abs(x) - 2.7, .96, 1.2, gold);
      box(x, y, z, 2, 1.8, 2, ink);
      box(x, y + .34, z, 2.14, .5, 2.14, end > 0 ? 0x56effc : 0xff4b2a);
      const rotor = joint(x, y + 1.2, z);
      box(0, 0, 0, 6.7, .46, 1.25, steel, rotor);
      box(0, .22, 0, 1.1, .85, 1.1, gold, rotor);
      for (const tip of [-1, 1]) box(tip * 3.15, 0, 0, .62, .52, 1.28, ivory, rotor);
      rotors.push(rotor);
    }
  }
  box(0, 2.8, 0, 8, 3.8, 5.8, gold);
  box(0, 5, 0, 6, .6, 4, 0xffdd54);
  box(0, 1, 0, 6.8, 1, 5, 0xc45418);
  box(0, 2.82, 3, 6, 2.45, 1.2, ink);
  for (const side of [-1, 1]) box(side * 1.5, 2.84, 3.65, .92, 1.45, .35, 0x7dffff);

  // The parcel and its sling swing from the same hook.
  const parcel = joint(0, .6, 0);
  for (const side of [-1, 1]) {
    box(side * 3.24, -1.52, 0, .58, 3.8, 1.1, ink, parcel, side * .39);
    box(side * 4.13, -4.55, 0, .72, 3.2, 1.18, steel, parcel);
    box(side * 4.13, -6, 0, 1, 1, 1.25, gold, parcel);
  }
  box(0, -5.95, 0, 8, 5.7, 6.4, 0xc4773d, parcel);
  box(0, -3.68, 0, 8.34, 1.14, 6.7, 0xecaa63, parcel);
  box(-.3, -3.1, 0, 1.7, .18, 6.95, 0xffdc93, parcel);
  box(-.3, -4.18, 3.38, 1.7, 2.15, .26, 0xffdc93, parcel);
  box(1.7, -6.7, 3.24, 3.14, 1.94, .2, ivory, parcel);
  for (const x of [.75, 1.4, 2.25]) box(x, -6.6, 3.37, .32, 1.1, .14, ink, parcel);
  return (t, tap) => {
    rotors.forEach((rotor, i) => {
      rotor.rotation.y = (i < 2 ? 1 : -1) * (i % 2 ? -.36 - 13 * t : .28 + 13 * t);
    });
    parcel.rotation.z = .095 * Math.sin(2.8 * t) + .38 * tap;
  };
}

function paradeBlimp(box, joint) {
  // A two-tone envelope built in stepped ribs, with a brass mayoral star.
  const red = 0xe03635, scarlet = 0xff5c3c, burgundy = 0x962439;
  const ribs = [
    [-11.5, 1, 1.4], [-10.5, 1, 2.55], [-9.5, 1, 3.6], [-8, 2, 4.45],
    [-5.5, 3, 5], [-1, 6, 5.4], [3.5, 3, 4.85], [6, 2, 4], [8, 2, 2.95], [10, 2, 1.9],
  ];
  for (const [x, w, r] of ribs) {
    const mid = Math.min(1.75, r * .62);
    box(x, 1, 0, w, mid * 2, r * 2, ivory);
    for (const side of [-1, 1]) {
      const band = (r - mid) * .61;
      box(x, 1 + side * (mid + band / 2), 0, w, band, r * 1.7, side > 0 ? red : burgundy);
      box(x, 1 + side * (mid + band + r) / 2, 0, w, r - mid - band, r, side > 0 ? scarlet : red);
    }
  }
  // Tail planes, rudders and a striped nose.
  for (const side of [-1, 1]) {
    box(8.5, 1 + 3.3 * side, 0, 4, 3.4, .94, red);
    box(9.5, 1 + 5.45 * side, 0, 3, 1, .94, ivory);
    box(10, 1 + 6.3 * side, 0, 2.5, .74, .94, red);
    box(9, 1, 4 * side, 4.5, .74, 4, red);
    box(9.75, 1, 6.4 * side, 3.18, .74, .8, ivory);
  }
  box(-12.3, 1, 0, .74, 1.85, 1.85, gold);
  box(-1, 1, 5.48, 5.8, 4.55, .44, 0x263d6a);
  box(-1, 1, 5.8, 3, 2.27, .48, gold);
  box(-1, 2.26, 5.81, 1.1, 1.5, .46, 0xffdc42);
  box(-1, 1.39, 5.82, 4.65, .96, .5, 0xffdc42);
  for (const s of [-1, 1]) box(-1 + s * 1.19, -.27, 5.8, 1, 1.16, .48, gold);
  box(-2.5, -5.06, 0, 7, 2.25, 3.45, ink);
  box(-2.5, -6.35, 0, 6.6, .95, 3.55, gold);
  box(-2.4, -7, 0, 5, .45, 2.72, burgundy);
  for (const x of [-4.6, -2.5, -.4]) box(x, -5.15, 1.8, 1.55, 1.15, .32, 0x81e9fd);
  box(1.65, -5.3, 0, 1.7, 1, 1, steel);
  const prop = joint(2.55, -5.3, 0);
  box(0, 0, 0, .58, 4, .75, ink, prop);
  box(.3, 0, 0, .8, 1.05, 1.05, gold, prop);
  return (t, tap) => { prop.rotation.x = t * 11 + 3 * tap; };
}

function fairBalloon(box, joint) {
  // Vary the stripe widths with the balloon's silhouette. Each row wraps
  // all the way around so the colors continue across the rounded top.
  const stripes = [0x177d92, ivory, 0xe43536, 0xffb521, 0xf14237, ivory, 0x177d92];
  const rows = [3.7, 5.6, 6.8, 7.45, 7.45, 7, 6.35, 5.3, 4.15, 3, 2.35];
  rows.forEach((r, i) => {
    for (let j = -3; j <= 3; ++j) {
      const depth = [2, 1.89, 1.6, .94][Math.abs(j)];
      box(j * 2 * r / 7, 10 - i * 1.35, 0, 2 * r / 7, 1.35, depth * r, stripes[j + 3]);
    }
  });
  box(0, 10.9, 0, 3.55, .6, 3.55, 0xb6293d);
  box(0, -4.42, 0, 4.45, .75, 4.45, ink);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) box(x * 1.78, -6.5, z * 1.6, .32, 4.5, .33, ink);
  }
  const burner = joint(0, -7.73, 0);
  box(0, 1.49, 0, 1.31, 2.95, 1.31, 0xff681b, burner);
  box(0, .94, .59, .86, 1.94, .48, 0xffe43a, burner);
  box(0, -7.92, 0, 2.1, .65, 2, steel);
  box(0, -9.83, 0, 4.66, 3.1, 3.8, 0xc57125);
  box(0, -8.53, 0, 5.1, .8, 4.16, 0x754127);
  box(0, -11.38, 0, 4.35, .45, 3.6, 0x754127);
  for (const s of [-1, 1]) box(s * 1.4, -10.02, 0, .51, 2.44, 3.94, 0xffbd50);
  return (t, tap) => { burner.scale.y = .91 + .14 * Math.sin(13 * t) + .08 * Math.sin(22 * t) + .75 * tap; };
}

function ohioCorn(box, joint) {
  // Rounded shoulders, offset rows of kernels and a little curl of silk.
  const ear = joint(0, 0, 0);
  const leaf = 0x39a64b, tip = 0x91d631, shade = 0x117545;
  box(0, 1.5, 0, 7.6, 13.7, 6.55, 0xe1830d, ear);
  box(0, 8.2, 0, 5.25, 2.5, 4.9, 0xffb11a, ear);
  box(0, 9.8, 0, 3.5, 1.4, 3.2, 0xffd54e, ear);
  box(-.7, 10.95, 0, 1.2, 1.52, 1.2, 0xffab3e, ear);
  box(-1.45, 11.9, 0, 2.3, .85, 1.15, 0xf58f22, ear);
  box(.88, 10.87, 0, 1.12, 1.9, 1.1, 0xffed8e, ear, -.43);
  const kernels = [0xffcb16, 0xffdf42, 0xffb510, 0xffd723];
  for (let i = 0; i < 8; i++) {
    const y = -4.4 + 1.75 * i, radius = i === 7 ? 1 : 2;
    for (let j = -radius; j <= radius; j++) {
      const z = (i === 7 ? 3 : 3.7) - .39 * j * j;
      box(1.77 * j, y, z, 1.59, 1.58, 1.68, kernels[(j + 3 * i + 2) % 4], ear);
    }
  }
  // A grin and rosy cheeks on the front of the cob.
  for (const s of [-1, 1]) {
    box(1.87 * s, 3.9, 4.22, 1.08, 1.44, .64, ink, ear);
    box(1.87 * s - .1, 4.27, 4.56, .43, .44, .17, ivory, ear);
    box(2.55 * s, 2.37, 4.12, 1.29, .76, .56, 0xff7739, ear);
    box(.83 * s, 2.15, 4.54, .57, .67, .42, ink, ear);
  }
  box(0, 1.68, 4.53, 1.36, .55, .43, ink, ear);
  // Splayed husk with one side peeling toward the viewer.
  box(0, -10.9, 0, 2.65, 3, 2.65, shade, ear);
  box(0, -8.7, 0, 5.1, 2.4, 4.2, leaf, ear);
  box(0, -6.8, 0, 7.8, 3, 6.1, shade, ear);
  for (const s of [-1, 1]) {
    box(4 * s, -4, -.7, 3.22, 6.6, 5.6, shade, ear, -.28 * s);
    box(5.4 * s, -.8, -.8, 2.7, 4.25, 4.2, leaf, ear, -.43 * s);
    box(6.75 * s, 1.22, -.84, 1.53, 2.16, 3.09, tip, ear, -.57 * s);
    box(2.9 * s, -4.77, 3.8, 3, 7.6, 1.83, leaf, ear, -.56 * s);
    box(4.9 * s, -1.15, 3.74, 1.88, 3.47, 1.69, tip, ear, -.42 * s);
    box(1.69 * s, -5.21, 4.7, 1.37, 6.22, .56, tip, ear, -.56 * s);
  }
  box(0, -7.48, 3.17, 3.2, 2.24, 2.8, leaf, ear);
  return (t, tap) => {
    ear.rotation.z = -.16 + .075 * Math.sin(3.2 * t) + .38 * tap;
    ear.scale.set(1 + .22 * tap, 1 - .13 * tap, 1);
  };
}

export function regionEvent(stage, { box, joint }) {
  return [courier, paradeBlimp, fairBalloon, ohioCorn][stage - 4](box, joint);
}
