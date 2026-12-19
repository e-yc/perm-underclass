// Both scenes draw the same effects in CSS pixels, behind the miniatures.
// One instanced box batch covers the trails, impact, and the rarity motif.
import * as THREE from "../vendor/three.module.min.js";
import { orbit } from "./fusion-motion.js";

const { smoothstep } = THREE.MathUtils;
const { sin, cos, PI } = Math;
const tau = 2 * PI;

// One wing in the four colours of the Mythic palette. Each run of pixels
// is one box, hinged about the shoulder along with its mirror image.
const feathers = [
  "                   2",
  "                 221",
  "              22211",
  "          222211110",
  "        2211110003",
  "      22111000333  2",
  "     211100033   221",
  "    21100033  22211",
  "   211003322221110",
  "   21003221111003",
  "  11003211100033  2",
  "  100321100033  221",
  "  1032100033222111",
  "  003100332211100",
  "  03300321110033",
  "  330032100033 2",
  "   3033100332211",
  "    03303321110",
  "     333321003",
  "      333003",
  "       333",
].flatMap((row, y) => [...row.matchAll(/([0-3])\1*/g)].map(({ index, 0: run }) => ({
  x: index + run.length / 2, y, length: run.length, ink: Number(run[0]),
})));

export function makeFusionFX() {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 384);
  const bit = new THREE.Object3D(), color = new THREE.Color();
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, color);
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);

  let palette;
  function block(x, y, w, h, ink, angle = 0, z = 0) {
    if (w < .38 || h < .38) return;
    bit.position.set(x, y, z);
    bit.rotation.z = angle;
    bit.scale.set(w, h, .6);
    bit.updateMatrix();
    mesh.setMatrixAt(mesh.count, bit.matrix);
    mesh.setColorAt(mesh.count++, color.set(palette[ink]));
  }
  function glint(x, y, r) {
    block(x, y, r * 1.55, r * .32, 1, 0, 6);
    block(x, y, r * .32, r * 2, 1, 0, 6);
    block(x, y, r * .73, r * .73, 2, PI / 4, 7);
  }
  function jewel(x, y, r, tilt) {
    block(x, y, r, r, 3, tilt, 3);
    block(x, y, r * .81, r * .81, 1, tilt, 4);
    block(x - .1 * r, y + .12 * r, r * .38, r * .38, 2, tilt, 5);
  }

  // Elliptical rails with a moving highlight. A tilted rail becomes a
  // satellite orbit. Leave a gap behind its head to indicate direction.
  function rail(rx, ry, tilt, t, stroke, comet) {
    const count = 48, c = cos(tilt), s = sin(tilt);
    for (let i = 0; i < count; i++) {
      const a = t - tau * i / count, x = rx * cos(a), y = ry * sin(a);
      const dx = -rx * sin(a), dy = ry * cos(a);
      const lead = (i % (comet ? 48 : 12)) / (comet ? 48 : 12);
      const width = stroke * (1 - lead);
      const length = Math.hypot(dx, dy) * tau / count;
      block(x * c - y * s, x * s + y * c, length * .93, width,
        lead < .1 ? 2 : lead < .45 ? 1 : 0, Math.atan2(dy, dx) + tilt);
      if (comet && !i) jewel(x * c - y * s, x * s + y * c, stroke * 3.5, a + tilt);
    }
  }

  function wings(rx, ry, age, fade) {
    const open = smoothstep(age, .02, .41);
    const angle = -.77 * (1 - open) + .09 * sin(age * 9);
    const dx = rx * .034 * open, dy = ry * .065 * open;
    for (const f of feathers) {
      const x = f.x * dx, y = (12 - f.y) * dy;
      const u = rx * .30 + x * cos(angle) - y * sin(angle);
      const v = y * cos(angle) + x * sin(angle) + ry * .3 * (1 - fade);
      for (const side of [-1, 1]) {
        block(side * u, v, (dx * f.length + .25) * fade, (dy + .25) * fade, f.ink, side * angle, 2);
      }
    }
  }

  function motif(tier, age, rx, ry, t) {
    const r = Math.min(rx, ry);
    const lift = smoothstep(age, 0, .43), fade = 1 - smoothstep(age, .58, 1);
    const pulse = lift * fade;

    if (tier === 2) {
      // Pairs of green gems rise from the impact on alternating arcs.
      for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
        const p = smoothstep(age, i * .077, .77 + i * .077);
        jewel(side * rx * (.57 + .29 * sin(PI * p) - i * .04),
          ry * (1.38 * p - .67), r * (.11 + .046 * (i % 2)) * sin(PI * p), PI * (.25 + p));
      }
    } else if (tier === 3) {
      // Two quick, concentric shock waves.
      for (const delay of [0, .2]) {
        const wave = smoothstep(age, delay, .80 + delay);
        if (wave > 0 && wave < 1)
          rail(rx * wave, ry * wave, 0, t, r * .095 * (1 - wave * .52) * fade, false);
      }
    } else if (tier === 4) {
      const twist = .39 + .16 * sin(4 * t);
      for (const side of [-1, 1])
        rail(rx * lift, ry * .49 * lift, side * twist, side * t * 5, r * .064 * pulse, true);
    } else if (tier === 5) {
      // A clockwise sunburst. Alternate the bright and amber spokes.
      for (let i = 0; i < 32; i++) {
        const a = tau * i / 32 + age * .51;
        const ray = (.8 + .17 * (i % 2) + .03 * sin(i * 8 + t * 4)) * lift;
        const dx = rx * cos(a) * ray, dy = ry * sin(a) * ray;
        const reach = Math.hypot(dx, dy), width = r * (i % 2 ? .04 : .077) * pulse;
        const angle = Math.atan2(dy, dx);
        block(.68 * dx, .68 * dy, reach * .57 * fade, width, i % 2 ? 1 : 0, angle);
        block(.97 * dx, .97 * dy, width, width, 2, angle + PI / 4, 1);
      }
      rail(rx * .72 * lift, ry * .72 * lift, 0, -t, r * .035 * pulse, false);
    } else if (tier === 6) {
      rail(rx * .66 * lift, ry * .89 * lift, 0, t, r * .043 * pulse, false);
      wings(rx, ry, age, fade);
      glint(0, ry * .90 * lift, r * .17 * pulse);
    } else if (tier === 7) {
      // Three inclined orbits carry a constellation of small moons.
      for (let i = 0; i < 3; i++) {
        const tilt = i * PI / 3 + .24 * age, a = 3.8 * t + i * tau / 3;
        const u = .97 * r * lift, v = .53 * r * lift;
        rail(u, v, tilt, a, r * .079 * pulse, true);
        const x = u * cos(a), y = v * sin(a);
        jewel(x * cos(tilt) - y * sin(tilt), x * sin(tilt) + y * cos(tilt), r * .19 * pulse, a);
      }
    } else if (tier === 8) {
      // Expanding spiral arms flare out of the core, then peel away.
      for (let arm = 0; arm < 6; arm++) {
        const heading = arm * tau / 6 + 3.1 * lift + 1.4 * age;
        for (let i = 0; i < 24; i++) {
          const u = i / 23, a = heading - 1.85 * u;
          const radius = lift * (.98 - .67 * u) + .35 * (1 - fade);
          const side = r * (.093 - .062 * u) * pulse;
          const ink = i < 3 ? 2 : (arm + Math.floor(i / 6)) % 2 ? 3 : 0;
          block(rx * radius * cos(a), ry * radius * sin(a), side * 1.52, side, ink, a + 1.2);
        }
        glint(rx * .98 * lift * cos(heading), ry * .98 * lift * sin(heading), r * .19 * pulse);
      }
      rail(rx * .78 * lift, ry * .78 * lift, 0, -t, r * .042 * pulse, false);
    } else if (tier === 9) {
      // Clock face with two counter-rotating planets around the new print.
      rail(rx * lift, ry * lift, 0, -t, r * .036 * pulse, true);
      for (let i = 0; i < 60; i++) {
        const a = i * tau / 60, major = i % 5 === 0;
        block(rx * .91 * lift * cos(a), ry * .91 * lift * sin(a),
          r * (major ? .108 : .044) * pulse, r * .03 * pulse, major ? 2 : 0, a);
      }
      for (const side of [-1, 1]) {
        const a = side * t * 3, radius = (.8 + side * .08) * lift;
        rail(rx * radius, ry * radius, 0, a, r * .027 * pulse, true);
        jewel(rx * radius * cos(a), ry * radius * sin(a), r * .14 * pulse, a);
      }
    } else if (tier === 10) {
      // A solar crown opens in three steps, lifting the gems off its rays.
      rail(rx * .65 * lift, ry * .65 * lift, 0, -t * 2, r * .06 * pulse, true);
      for (let i = 0; i < 24; i++) {
        const a = i * tau / 24 + age * .57;
        const dx = rx * cos(a), dy = ry * sin(a);
        const radial = Math.atan2(dy, dx);
        const rise = smoothstep(age, (i % 3) * .055, .49) * fade;
        for (let k = 0; k < 3; k++) {
          const d = .62 * lift + (.05 + k * .084) * rise;
          block(d * dx, d * dy, r * .12 * rise, r * (.13 - .034 * k) * rise, [3, 0, 1][k], radial);
        }
        if (i % 3 === 0) jewel(.97 * dx * lift, .97 * dy * lift, r * .14 * pulse, a + PI / 4);
      }
    } else if (tier === 11) {
      // Petals trace the outline of a turning lotus, unfolding from its centre.
      for (let i = 0; i < 8; i++) {
        const a = tau * i / 8 + .85 * age;
        for (let k = 0; k < 24; k++) {
          const p = tau * k / 24;
          const u = (.59 - .40 * cos(p)) * lift, v = .22 * sin(p) * pulse;
          const x = rx * (u * cos(a) - v * sin(a)), y = ry * (u * sin(a) + v * cos(a));
          const size = r * (.088 - .032 * cos(p)) * pulse;
          block(x, y, size, size, k === 12 ? 2 : i % 2 ? 3 : 0, a + p);
        }
        glint(rx * .98 * lift * cos(a), ry * .98 * lift * sin(a), r * .14 * pulse);
      }
    } else if (tier === 12) {
      // Two shooting stars chase each other around the Infinity Engine.
      const phase = t * 3;
      for (let i = 0; i < 144; i++) {
        const a = tau * i / 144, u = sin(a), v = sin(2 * a);
        const x = .99 * rx * u * lift, y = .78 * ry * v * lift;
        const tilt = Math.atan2(1.56 * ry * cos(2 * a), .99 * rx * cos(a));
        const wave = .5 + .5 * cos(2 * (a - phase));
        block(x, y, r * .16 * pulse, r * (.067 + .07 * wave) * pulse, u > 0 ? 0 : 3, tilt);
        if (wave > .45) block(x, y, r * .15 * pulse, r * .049 * pulse * wave, 1, tilt, 2);
      }
      for (const sign of [-1, 1]) {
        glint(sign * rx * .99 * sin(phase) * lift, ry * .78 * sin(2 * phase) * lift, r * .22 * pulse);
        jewel(rx * .48 * sign * lift, 0, r * .15 * pulse, phase);
      }
    }
  }

  // rx and ry describe how much free space surrounds the models. The
  // caller passes the orbit radius before impact and the stage radius after.
  function draw(motion, t, rx, ry) {
    mesh.count = 0;
    palette = motion.colors;
    const { tier, linger } = motion, phase = t / motion.orbit;
    const age = (t - motion.orbit) / linger, r = Math.min(rx, ry);
    if (phase > 0 && phase < 1) {
      // Sample the same path as the prints. Faster turns lengthen the
      // trails even when the browser misses a frame.
      const count = 12 + tier * 4, fade = 1 - smoothstep(phase, .94, 1);
      for (let i = 0; i < count; i++) {
        const then = t - .026 - i * .01;
        if (then < 0) break;
        const p = orbit(then, motion), tail = 1 - i / count;
        const side = r * (.026 + .062 * tail) * fade;
        const drift = (1 - tail) * .12 * sin(i * 37);
        for (const sign of [1, -1]) {
          block(sign * rx * (p.x + drift), sign * ry * (p.y - drift),
            side * 1.45, side, i % 5 ? (sign > 0 ? 0 : 1) : 2, -p.angle + PI / 2, 4);
        }
      }
      // Build tension around the centre, inside the paths of both prints.
      const power = smoothstep(phase, .26, .91) * fade;
      if (tier === 2 || tier === 3) {
        for (let i = 0; i < tier * 2; i++) {
          const a = i * PI / tier - t * 2;
          jewel(rx * .46 * cos(a) * power, ry * .46 * sin(a) * power, r * .08 * power, a);
        }
      } else if (tier >= 4) {
        const ring = 1.4 - .96 * power;
        for (const sign of [-1, 1]) {
          rail(rx * ring, ry * ring * (tier === 4 ? .53 : .84),
            sign * (tier === 4 ? .45 : .19), sign * t * 4, r * .044 * power, true);
        }
        if (tier >= 6) glint(0, 0, r * .26 * power);
      }
    }
    if (age >= 0 && age < 1) {
      motif(tier, age, rx, ry, t);
      const blast = 1 - (1 - smoothstep(age, 0, .65)) ** 3;
      for (let i = 0; i < 10 + tier * 3; i++) {
        const a = i * 2.39996 + t * .25;
        const reach = (.73 + .053 * (i % 5)) * blast;
        const side = r * (.026 + .012 * (i % 4)) * (1 - blast * blast);
        block(rx * reach * cos(a), ry * reach * sin(a), side * (6 - 5 * blast), side, i % 3, a, 5);
      }
      for (let i = 0; i < 4 + tier; i++) {
        const a = i * tau / (4 + tier) + t * .43;
        const size = (.064 + .045 * cos(t * 9 + i * 7)) * sin(PI * age);
        glint(rx * .83 * cos(a), ry * .83 * sin(a), r * size);
      }
    }
    if (Math.abs(age) < .1) glint(0, 0, r * .84 * (1 - Math.abs(age) * 10));
    mesh.visible = mesh.count > 0;
    if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  return { mesh, draw };
}
