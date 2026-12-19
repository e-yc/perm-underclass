// The first four events are objects you could pick up. Each moving part
// uses its own pivot so the remaining voxels can share a single mesh.
export function homeEvent(stage, { box, joint }) {
  if (stage === 0) {
    const drive = joint(0, 0, 0);
    drive.rotation.z = -.56;
    drive.rotation.x = -.13;
    const part = (...args) => box(...args, drive);
    const gold = 0xffb416, edge = 0xc2690e, ink = 0x272435, shine = 0xffef97;

    // Stepped case, keyring slot and two ridges for gripping the drive.
    part(0, -3.5, 0, 11, 14, 4, edge);
    part(0, -4, 0, 9, 16, 4, edge);
    part(0, -3.5, 1, 10, 14, 3, gold);
    part(0, -4, 1, 8.5, 15, 3, gold);
    part(-4.5, -3, 2.55, 1, 12, .2, shine);
    part(4.5, -3, 2.55, 1, 13, .2, 0xeb8913);
    part(0, -10, 2.65, 5, 1.5, .4, ink);
    for (const x of [-3.5, 3.5]) part(x, -8, 2.65, 1, 3, .4, edge);

    // Black USB trident with square and round terminals.
    part(0, -2, 2.6, .85, 7, .4, ink);
    part(0, 1.15, 2.6, 2.5, .8, .4, ink);
    part(0, 1.95, 2.6, 1, .8, .4, ink);
    part(0, -5.55, 2.6, 2.2, 2.2, .4, ink);
    for (const s of [-1, 1]) {
      const y = s < 0 ? -2 : -3.25;
      part(s * 1.3, y, 2.6, 2.5, .85, .4, ink);
      part(s * 2.5, y + 1, 2.6, .85, 2.5, .4, ink);
      part(s * 2.5, y + 2, 2.6, 1.85, 1.75, .4, ink);
    }

    // A dark collar separates the brushed steel plug from the case.
    part(0, 3.8, 0, 10, 1, 4.5, ink);
    part(0, 8, 0, 8.5, 7.5, 3, 0x667888);
    part(0, 8.25, .2, 7.5, 7, 3, 0xd5e1e8);
    part(-3.5, 8.25, 1.8, .6, 7, .25, 0xffffff);
    part(0, 11.8, 0, 7.3, .16, 2, ink);
    part(0, 11.9, -.55, 7.3, .2, .9, 0x38b7ee);
    for (const x of [-2, 2]) {
      part(x, 8.65, 1.8, 1.85, 2.25, .25, 0x243549);
      part(x, 7.65, 1.95, 1.85, .4, .2, 0x8b9fad);
    }
    return (t, tap) => {
      drive.rotation.y = -.26 + .18 * Math.sin(t * 2);
      drive.position.set(1.6 * tap, 2.4 * tap, 0);
    };
  }

  if (stage === 1) {
    const fur = 0xf58b2a, stripe = 0xb74b16, cream = 0xffefd5;
    const pink = 0xff8277, pupil = 0x241b2a;
    const tail = joint(2, -7, -3);
    box(3, 0, 0, 7, 3, 3, fur, tail);
    box(6, 1, 0, 3, 3, 3, stripe, tail);
    box(7, 3, 0, 3, 3, 3, fur, tail);
    box(7, 5.5, 0, 3, 2, 3, stripe, tail);
    box(6.5, 7.5, 0, 3, 2, 3, cream, tail);
    box(5.5, 9, 0, 3, 1, 3, cream, tail);

    box(-1, -5, -1, 10, 8, 8, fur);
    box(-1, -5, 3, 5, 7, 1, cream);
    box(-1, -2, 0, 10, 1.5, 8, 0x109a9b);
    box(-1, -3, 4, 2, 2, 1, 0xffc41d);
    box(-1, -3.4, 4.55, .65, .65, .15, stripe);
    for (const s of [-1, 1]) {
      box(-1 + s * 4.5, -6.5, -.5, 3, 5, 7, 0xdc6720);
      box(-1 + s * 3, -6, 3, 3, 6, 3, fur);
      box(-1 + s * 3, -6.5, 4.55, 3, 1, .15, stripe);
      box(-1 + s * 3, -8.5, 4, 3.5, 2, 4, cream);
    }

    const head = joint(-1, 2, 1);
    const part = (...args) => box(...args, head);
    part(0, 1, 0, 14, 8, 9, fur);
    part(0, 1, 0, 12, 10, 8, fur);
    part(0, -2, 4.3, 8, 3, 1, cream);
    part(0, -1.7, 5, 1.6, 1.4, .6, pupil);
    part(0, -.65, 5.4, 1.5, 1, .6, 0xd45757);
    for (const x of [-2, 0, 2]) {
      part(x, 5.25, 0, 1, 1.6, 8.25, stripe);
      part(x, 4, 4.5, 1, x ? 2 : 3, .35, stripe);
    }
    for (const s of [-1, 1]) {
      part(s * 4.75, 6, 0, 4.5, 4, 4, fur);
      part(s * 5.5, 8.5, 0, 3, 1, 4, fur);
      part(s * 6, 9.5, 0, 2, 1, 4, stripe);
      part(s * 5, 6, 2.1, 2.5, 3, .5, pink);
      part(s * 5.5, 7.5, 2.1, 1.5, 1, .5, pink);
      part(s * 3.5, 1.1, 4.65, 2.2, 2.8, .6, pupil);
      part(s * 3.5 - .45, 1.8, 5, .8, .85, .2, 0xffffff);
      part(s * 5, -.5, 4.6, 1.6, .8, .4, pink);
      part(s * 1.25, -1.15, 5, 2, 1.7, .9, cream);
      for (const y of [1, 3]) part(s * 6.45, y, 4.5, 1.2, 1, .3, stripe);
      for (const y of [-1.5, -2.6]) part(s * 6, y, 5, 4, .4, .5, 0x714131);
    }
    return (t, tap) => {
      tail.rotation.z = .08 + .25 * Math.sin(3.6 * t) + .42 * tap;
      head.rotation.z = .1 * Math.sin(1.8 * t) + .28 * tap;
      head.rotation.x = -.24 * tap;
    };
  }

  if (stage === 2) {
    const pie = joint(0, -2, 0);
    pie.rotation.x = .45;
    const part = (...args) => box(...args, pie);
    const crust = 0xf9b447, baked = 0xbd561c, berry = 0xb7213c;
    // Offset the cross-shaped slabs just enough to avoid coincident faces.
    function round(r, y, h, color) {
      part(0, y, 0, r * 2, h, r, color);
      part(0, y, 0, r * 1.6, h + .02, r * 1.6, color);
      part(0, y, 0, r, h + .04, r * 2, color);
    }
    round(8, -2, 2, 0x596687);
    round(9, -1, 2, 0x8cacc5);
    round(10, 0, 1, 0xd4e2ee);
    round(9.5, .7, 1, baked);
    round(8.5, 1.35, 1, berry);

    for (let i = 0; i < 24; ++i) {
      const a = i * Math.PI / 12;
      part(9.1 * Math.cos(a), 1.4 + (i % 2) * .3, 9.1 * Math.sin(a),
        2.3, 1.8, 2.3, i % 2 ? 0xffcd6a : crust);
    }
    for (let i = -2; i <= 2; i++) {
      const length = [16.5, 15.3, 11.6][Math.abs(i)];
      part(i * 3, 2, 0, 1.4, .65, length, 0xffd47a);
      part(0, 2.3, i * 3, length, .65, 1.4, crust);
    }
    // Alternating top stitches make the pastry look woven.
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      if ((i + j) % 2) part(i * 3, 2.55, j * 3, 1.4, .45, 2, 0xffd47a);
    }
    const puffs = [-4, 0, 4].map(x => {
      const puff = joint(x, 6, 0);
      box(0, 0, 0, 1.15, 2, 1.15, 0xfff6dc, puff);
      box(.65, 1.6, 0, 1.15, 1.35, 1.15, 0xffffff, puff);
      return puff;
    });
    return (t, tap) => {
      pie.rotation.y = .68 + .08 * Math.sin(t * 1.5) + .6 * tap;
      puffs.forEach((puff, i) => {
        const u = (t * .62 + i / 3) % 1;
        puff.position.set((i - 1) * 4 + .5 * Math.sin(u * 6), 4 + u * 5, -2);
        puff.scale.setScalar(Math.sin(u * Math.PI) * (1 + tap));
      });
    };
  }

  // Gary's pool float has wraparound shades and a two-piece bill.
  const duck = joint(0, 0, 0);
  const part = (...args) => box(...args, duck);
  const yellow = 0xffd31b, butter = 0xffe85c, gold = 0xf8a012, frame = 0x201d31;
  part(0, -7, -1, 10, 3, 12, gold);
  part(0, -5, -1, 12, 5, 16, yellow);
  part(0, -5, -1, 10, 4, 18, yellow);
  part(0, -2.5, 0, 10, 3, 12, yellow);
  part(0, -2, -8, 8, 3, 4, yellow);
  part(0, -.5, -9, 6, 2, 3, butter);
  part(0, 3, 3, 11, 9, 10, yellow);
  part(0, 3, 3, 9, 11, 8, butter);
  part(0, 8, 1, 3, 3, 3, yellow);
  part(0, 9.5, 0, 2, 2, 2, gold);
  const bill = joint(0, .35, 6.75);
  duck.add(bill);
  box(0, 0, 2.25, 6.5, 1.5, 4.5, 0xf48115, bill);
  box(0, -.45, 3.25, 6, .4, 3, 0xae381b, bill);
  part(0, 1.4, 9.6, 7, 1.65, 4.5, 0xff8a1b);
  part(0, 2.1, 10.5, 5, .5, 2.5, 0xffb13b);
  part(0, 6, 8.4, 13, 1.5, 1.2, frame);
  part(0, 4.75, 8.45, 3, 1.5, 1.1, frame);
  for (const s of [-1, 1]) {
    part(s * 5.5, -4, -2, 4, 4.5, 9, gold);
    part(s * 6.5, -3.5, -1.5, 2.5, 3.5, 6, butter);
    part(s * 6, -2.5, -6, 2.5, 2.5, 3, butter);
    part(s * 3.3, 4.7, 8.45, 5, 3.5, 1, frame);
    part(s * 3.3, 3, 8.45, 3.5, 1.25, 1, frame);
    part(s * 5.8, 5.8, 4, 1, 1.4, 9, frame);
    part(s * 3.3 - .55, 5.5, 9.1, 1.35, 1.3, .4, 0x9edefe);
    part(s * 3.3 - 1.55, 4.45, 9.1, .9, 1, .4, 0x5f95cd);
    part(s * 1.6, 2.4, 9.6, .6, .2, .9, 0xb3401d);
  }
  duck.rotation.y = -.66;
  return (t, tap) => {
    duck.rotation.z = .06 * Math.sin(t * 2.8);
    duck.scale.y = 1 - .21 * tap;
    bill.rotation.x = .61 * tap;
  };
}
