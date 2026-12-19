import * as THREE from "../../vendor/three.module.min.js";
import { box } from "./assembly.js";
import { kinds } from "./layout.js";

const ink = 0x101e27,
  dark = 0x34404a;
const colors = { power: 0xffb323, chips: 0x44ffa1, water: 0x20d5ff };
const white = 0xfffbe3;
const numerals = ["75557", "26227", "71747", "71717", "55711", "74717", "74757", "71111", "75757", "75717"];
const v = () => new THREE.Vector3();
const mat = () => new THREE.Matrix4();

// These are little pieces of light on the kit itself. One batch covers
// switches, tank graduations and rack LEDs across all three systems.
export function instruments(camera) {
  const group = new THREE.Group();
  const pixels = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial(), 160);
  pixels.frustumCulled = false;
  pixels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(pixels);
  const m = mat(),
    local = mat(),
    size = v(),
    tint = new THREE.Color(),
    turn = mat();
  const vec = v(),
    eye = v();
  function emit(frame, x, y, z, w, h, d, color, yaw = 0) {
    local
      .makeRotationY(yaw)
      .setPosition(x, y, z)
      .scale(size.set(w, h, d));
    pixels.setMatrixAt(pixels.count, m.multiplyMatrices(frame, local));
    pixels.setColorAt(pixels.count++, tint.set(color));
  }
  // Soft falloff confined to a light's immediate surroundings. Depth test
  // remains on so walls and the globe occlude the light with the equipment.
  const glows = {};
  for (const k of kinds) {
    const lamp = new THREE.Mesh(
      new THREE.PlaneGeometry(),
      new THREE.ShaderMaterial({
        uniforms: { tint: { value: new THREE.Color(colors[k]) }, gain: { value: 0 } },
        vertexShader: `varying vec2 p;
        void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 p; uniform vec3 tint; uniform float gain;
        void main(){float f=max(0.,1.-length(p));gl_FragColor=vec4(tint,f*f*gain);
          #include <colorspace_fragment>
        }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    group.add(lamp);
    glows[k] = lamp;
  }
  function ring(frame, y, r, h, thick, n, color) {
    for (let j = 0; j < n; j++) {
      const a = (j * Math.PI * 2) / n;
      emit(frame, r * Math.sin(a), y, r * Math.cos(a), (r * 5.4) / n, h, thick, color(j), a);
    }
  }
  function bar(frame, x, y, z, width, height, depth, n, color) {
    for (let j = 0; j < n; j++)
      emit(frame, x + width * ((j + 0.5) / n - 0.5), y, z, (width * 0.82) / n, height, depth, color(j));
  }
  function digits(frame, n, x, y, z, w, h, d, color) {
    const str = String(n);
    if (str.length > 3) return;
    const dx = w / (4 * str.length - 1);
    for (let j = 0; j < str.length; j++) {
      const glyph = numerals[str[j]];
      for (let row = 0; row < 5; row++)
        for (let col = 0; col < 3; col++) {
          if (glyph[row] & (4 >> col))
            emit(
              frame,
              x - w / 2 + dx * (j * 4 + col + 0.5),
              y + (h * (2 - row)) / 5,
              z,
              dx * 1.01,
              h * 0.201,
              d,
              color,
            );
        }
    }
  }

  function rack(site, k, read, accent, phase, chipCount) {
    const { frame, px, type } = site;
    const w = vec.setFromMatrixColumn(frame, 0).length(),
      h = vec.setFromMatrixColumn(frame, 1).length();
    if (!w || !h) return;
    const s = w / h,
      symbol = k === "chips" ? chipCount : null;
    const socket = type === "socket";
    if (socket) emit(frame, 0, 0, 0, 0.91, 1, 0.8, ink);
    // The raised stock lamp is inset in a short segmented rail. Two
    // corner strips carry the same signal down tall tower doors.
    const y = 0.5 + (socket ? 0.02 : 0.14) * s;
    emit(frame, 0, y - 0.053 * s, 0, 0.86, 0.15 * s, 0.39, ink);
    bar(frame, 0, y + 0.033 * s, 0, 0.8, 0.055 * s, 0.27, 6, read(6));
    for (const side of [-1, 1]) {
      emit(frame, 0, 0.49, side * (socket ? 0.403 : 0.502), socket ? 0.9 : 1.01, 0.067 * s, 0.024, accent);
      emit(frame, side * (socket ? 0.45 : 0.502), 0.49, 0, 0.024, 0.067 * s, socket ? 0.78 : 1, accent);
    }
    if (socket) return;
    const count = symbol !== null && symbol < 1000 && w / px >= Math.max(14, String(symbol).length * 6);
    if (h > w * 1.14) {
      // Pick a real cabinet door. The lettering always lies in the plane
      // of the side, including when the player orbits the rack.
      eye.subVectors(camera.position, site.p);
      const dx = eye.dot(vec.setFromMatrixColumn(frame, 0).normalize());
      const dz = eye.dot(vec.setFromMatrixColumn(frame, 2).normalize());
      const yaw = (Math.round(Math.atan2(dx, dz) / (Math.PI / 2)) * Math.PI) / 2;
      const door = turn.multiplyMatrices(frame, local.makeRotationY(yaw));
      emit(door, 0, 0.15, 0.51, 0.88, 0.54, 0.025, ink);
      if (count)
        digits(
          door,
          symbol,
          0,
          0.256,
          0.532,
          Math.min(0.74, 0.39 * String(symbol).length),
          Math.min(0.265, 0.54 * s),
          0.02,
          accent,
        );
      else bar(door, 0, 0.27, 0.53, 0.75, 0.105, 0.03, 4, read(4));
      for (let j = 0; j < 5; j++) {
        emit(door, -0.095, 0.081 - j * 0.087, 0.525, 0.575, 0.038, 0.045, dark);
        emit(door, 0.312, 0.081 - j * 0.087, 0.53, 0.104, 0.039, 0.04, (j + phase) % 5 < 2 ? white : accent);
      }
      emit(door, -0.425, 0.06, 0.525, 0.046, 0.68, 0.032, accent);
    } else if (count && w / px > 23 && h / px > 11) {
      digits(frame, symbol, 0, -0.038, 0.511, Math.min(0.66, 0.185 * String(symbol).length), 0.66, 0.025, accent);
    } else {
      // Second row of tiny activity lights on low, top-down servers.
      for (let j = 0; j < 4; j++)
        emit(
          frame,
          (j - 1.5) * 0.19,
          0.5 + 0.032 * s,
          0.326,
          0.12,
          0.065 * s,
          0.105,
          (j + phase) % 4 === 0 ? white : accent,
        );
    }
  }

  function power(site, read, accent) {
    const { stage, frame, lamps, parts } = site;
    if (site.type === "plug") {
      emit(frame, 0, 0, 0.503, 0.87, 0.64, 0.03, ink);
      bar(frame, 0, 0, 0.53, 0.77, 0.41, 0.03, 5, read(5));
      return;
    }
    // Light the actual switches in order, including the staggered ones on
    // the strip, the breaker's two banks, and the arms of each pylon.
    const light = read(lamps.length);
    for (const [i, lamp] of lamps.entries()) {
      turn.multiplyMatrices(frame, lamp.L);
      emit(turn, 0, 0, 0, 1.22, 1.24, 1.32, light(i));
    }
    if (stage === 1) {
      lamps.slice(0, 3).forEach((led, i) => {
        const [x, y] = led.p;
        emit(frame, x, y, 0.137, 0.25, 0.17, 0.05, ink);
        emit(frame, x, y, 0.17, 0.224, 0.133, 0.04, light(i));
        emit(frame, x - 0.136, y + 0.405, 0.095, 0.091, 0.64, 0.067, ink);
        for (let j = 0; j < 3; j++)
          emit(frame, x - 0.136, y + 0.206 + j * 0.197, 0.14, 0.071, 0.16, 0.03, read(9)(i * 3 + j));
      });
    } else if (stage === 2) {
      emit(frame, 0, 2.78, 0.29, 0.32, 0.32, 0.055, ink);
      emit(frame, 0, 2.78, 0.335, 0.21, 0.21, 0.055, accent);
    } else if (stage === 3) {
      for (let j = 0; j < 4; j++) emit(frame, 0, 0.79 + j * 0.12, 0.45, 0.46, 0.072, 0.035, read(4)(j));
    } else if (stage === 4) {
      const cells = parts.filter((p) => p.g === "box" && p.r);
      cells.forEach((cell, i) => {
        turn.multiplyMatrices(frame, cell.L);
        emit(turn, 0, 0.6, 0.35, 0.86, 0.65, 0.16, read(cells.length)(i));
      });
    } else if (stage === 6) {
      const [x, y, z] = parts.tap;
      emit(frame, x, y, z, 0.53, 0.074, 0.21, ink);
      bar(frame, x, y + 0.042, z, 0.495, 0.073, 0.19, 5, read(5));
    } else if (stage === 7 || stage === 10 || stage === 11 || stage === 12) {
      const collars = parts.filter((p) => p.g === "tower" || p.g === "ring");
      collars.forEach((part, i) => {
        const [x, y, z] = part.p;
        turn.copy(frame).multiply(local.makeTranslation(x, y, z));
        const r = stage === 7 ? 0.214 : stage === 10 ? 0.4 : stage === 11 ? 0.235 : 0.255;
        ring(turn, stage === 7 ? 0.408 : 0, r, 0.087, 0.09, 10, stage === 12 ? () => read(3)(i) : read(10));
      });
    } else {
      const [x, y, z] = site.parts.tap;
      emit(frame, x, y, z, 0.84, 0.15, 0.15, ink);
      bar(frame, x, y + 0.033, z, 0.77, 0.15, 0.175, 6, read(6));
    }
  }

  function water(site, level, read, accent) {
    const { frame, type } = site;
    if (type === "tower") {
      // The stripe is visible from either side of town.
      ring(frame, 0, 0.508, 0.86, 0.036, 24, (i) => read(6)(i % 6));
    } else if (type === "intake") {
      ring(frame, 0.018, 0.405, 0.093, 0.115, 12, read(12));
    } else if (type === "ice") {
      bar(frame, 0, 0.54, 0.43, 0.93, 0.21, 0.15, 6, read(6));
    } else {
      // The kit already fills its own glass. Paint a meniscus and a
      // graduated scale directly against the glass, even when empty.
      ring(frame, 0.465, 0.48, 0.064, 0.103, 12, read(12));
      if (level > 0.01) ring(frame, 0.91 * (level - 0.5), 0.493, 0.06, 0.061, 12, () => accent);
      for (const side of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        turn.multiplyMatrices(frame, local.makeRotationY(side));
        emit(turn, 0, 0, 0.501, 0.256, 0.86, 0.034, ink);
        for (let i = 0; i < 6; i++)
          emit(turn, 0, (i - 2.5) * 0.133, 0.53, i % 2 ? 0.199 : 0.146, 0.084, 0.038, read(6)(i));
      }
    }
  }
  function update(state, sites, highlighted) {
    pixels.count = 0;
    for (const k of kinds) {
      const site = sites[k],
        charge = state.charges[k],
        level = state.levels[k];
      const focus = k === highlighted || state.focused === k;
      const t = state.calm ? 0 : state.time * (2 + 4 * level + 7 * charge);
      const accent = level > 0 ? colors[k] : 0xf25932;
      const read = (n) => (j) => {
        if (j >= Math.ceil(level * n)) return level === 0 && j === 0 ? accent : dark;
        return (charge || focus) && j === Math.floor(t) % n ? white : accent;
      };
      if (site.type === "rack" || site.type === "socket") rack(site, k, read, accent, Math.floor(t), state.chipCount);
      else if (k === "power") power(site, read, accent);
      else water(site, level, read, accent);
      const lamp = glows[k];
      lamp.position.copy(site.p).addScaledVector(eye.subVectors(camera.position, site.p).normalize(), site.px * 10);
      lamp.quaternion.copy(camera.quaternion);
      lamp.scale.setScalar(site.px * (focus ? 64 : 47 + charge * 16));
      lamp.material.uniforms.tint.value.set(accent);
      lamp.material.uniforms.gain.value = (focus ? 0.52 : 0.24) + 0.06 * Math.cos(t) + charge * 0.33;
    }
    pixels.instanceMatrix.needsUpdate = true;
    if (pixels.instanceColor) pixels.instanceColor.needsUpdate = true;
  }
  return { group, update };
}
