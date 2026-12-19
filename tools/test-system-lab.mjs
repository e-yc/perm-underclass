import test from "node:test";
import assert from "node:assert/strict";
import { arrange, boostTags, kinds, panelAt, wiredPins } from "../js/system-lab/layout.js";

const hit = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.5 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 - 0.5;
const phone = {
  small: true,
  top: 67,
  left: 6,
  right: 312,
  bottom: 470,
  cx: 159,
  cy: 268,
  reserved: [{ x: 172, y: 168, w: 76, h: 76 }],
};
const desktop = {
  small: false,
  top: 89,
  left: 6,
  right: 1020,
  bottom: 610,
  cx: 513,
  cy: 349,
  reserved: [
    { x: 115, y: 140, w: 230, h: 280 },
    { x: 483, y: 195, w: 118, h: 118 },
  ],
};

function check(area, points) {
  for (const a of points) {
    assert.ok(a.x - a.w / 2 >= area.left && a.x + a.w / 2 <= area.right);
    assert.ok(a.y - a.h / 2 >= area.top && a.y + a.h / 2 <= area.bottom);
    for (const b of [...points, ...area.reserved]) {
      if (a !== b) assert.ok(!hit(a, b), JSON.stringify({ a, b }));
    }
  }
}

test("A power upgrade leaves the frozen mammoth accessible on a narrow phone", () => {
  const controls = {
    power: { x: 49, y: 279, w: 82, h: 83 },
    chips: { x: 141, y: 422, w: 82, h: 83 },
    water: { x: 269, y: 247, w: 82, h: 83 },
  };
  const before = { ...controls.power };
  const panel = panelAt(controls.power, controls, phone);
  assert.deepEqual(controls.power, before);
  check(phone, [...Object.values(controls), panel]);
});

for (const mode of ["sites", "flow", "drones"]) {
  test(mode + " keeps tightly grouped systems and purchases clear of discoveries", () => {
    for (const area of [desktop, phone]) {
      const sites = {
        power: { x: area.cx, y: area.cy - 28 },
        water: { x: area.cx + 20, y: area.cy + 34 },
        chips: { x: area.cx + 4, y: area.cy },
      };
      for (const kind of kinds) {
        const controls = arrange(mode, sites, area, {});
        check(area, Object.values(controls));
        const panel = panelAt(controls[kind], controls, area);
        check(area, [...Object.values(controls), panel]);
      }
    }
  });
}

test("Wired purchases place the panel around stationary machines", () => {
  const controls = {
    power: { x: 52, y: 265, w: 55, h: 52 },
    water: { x: 261, y: 272, w: 55, h: 52 },
    chips: { x: 154, y: 318, w: 55, h: 52 },
  };
  const before = structuredClone(controls);
  for (const key of kinds) {
    const panel = panelAt(controls[key], controls, phone, null, true);
    assert.deepEqual(controls, before);
    check(phone, [...Object.values(controls), panel]);
  }
});

test("Wired pins leave the desk count, the find and neighbouring machines clear", () => {
  const controls = {
    power: { x: 424, y: 260, w: 40, h: 40 },
    water: { x: 313, y: 267, w: 40, h: 54 },
    chips: { x: 621, y: 349, w: 40, h: 40 },
  };
  const pins = wiredPins(controls, desktop, 0);
  assert.ok(pins.chips.y - pins.chips.h / 2 >= controls.chips.y + 27);
  assert.equal(pins.water.side, "left");
  for (const k of kinds) {
    assert.ok(pins[k].w >= 24);
    assert.ok(kinds.every((other) => other === k || !hit(pins[k], controls[other])));
  }
  check(desktop, Object.values(pins));
  const find = { x: pins.water.x - 20, y: pins.water.y, w: 40, h: 60 };
  const obstructed = { ...desktop, reserved: [find] };
  const adjusted = wiredPins(controls, obstructed, 0, pins);
  assert.notEqual(adjusted.water.side, pins.water.side);
  check(obstructed, Object.values(adjusted));
});

test("An ocean upgrade on a narrow phone leaves all three pins clickable", () => {
  const area = { ...phone, bottom: 382, cy: 224, reserved: [{ x: 149, y: 130, w: 48, h: 48 }] };
  const controls = {
    power: { x: 120, y: 266, w: 40, h: 40 },
    water: { x: 222, y: 225, w: 40, h: 40 },
    chips: { x: 176, y: 284, w: 40, h: 40 },
  };
  const pins = wiredPins(controls, area, 11);
  for (const k of kinds) controls[k].pin = pins[k];
  for (const k of kinds) {
    const panel = panelAt(controls[k], controls, area, null, true);
    check(area, [panel, ...Object.values(pins)]);
  }
});

test("Live rate labels avoid the find, other labels and all the tap targets", () => {
  for (const area of [phone, desktop]) {
    const middle = { x: area.cx, y: area.cy + 10 };
    const controls = {};
    for (const [i, k] of kinds.entries()) {
      controls[k] = { x: middle.x + 53 * (i - 1), y: middle.y + i * 14, w: 42, h: 44 };
    }
    const pins = wiredPins(controls, area, 1);
    for (const k of kinds) controls[k].pin = pins[k];
    const tags = boostTags(controls, area, kinds);
    check(area, Object.values(tags));
    for (const tag of Object.values(tags)) {
      for (const control of Object.values(controls)) {
        assert.ok(!hit(tag, control.pin) && !hit(tag, control));
      }
    }
  }
});
