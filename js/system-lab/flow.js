// Two live supply routes. Distances along the hoses are measured in display
// pixels so that couplings and work packets stay legible through a zoom.
import * as THREE from "../../vendor/three.module.min.js";

const V = () => new THREE.Vector3();
const Y = V().set(0, 1, 0);
const clamp = THREE.MathUtils.clamp;
const colors = { power: 0xffb928, water: 0x25baff, chips: 0x32f4a4 };
const spans = 48,
  sides = 10;
const cos = [],
  sin = [];
for (let i = 0; i <= sides; i++) {
  cos.push(Math.cos((2 * Math.PI * i) / sides));
  sin.push(Math.sin((2 * Math.PI * i) / sides));
}

function cable(kind) {
  const electric = kind === "power";
  const points = Array.from({ length: spans + 1 }, V);
  const tangent = V(),
    axis = V(),
    normal = V(),
    binormal = V(),
    up = V(),
    radial = V();
  // Allocate a single indexed tube and bend the rings in place when the
  // anchor points move. One material draws the rim, sleeves and live current.
  const geometry = new THREE.TubeGeometry(new THREE.LineCurve3(V(), Y), spans, 1, sides);
  const { position, normal: normals, uv } = geometry.attributes;
  for (const a of [position, normals, uv]) a.setUsage(THREE.DynamicDrawUsage);
  const uniforms = {
    tint: { value: new THREE.Color(colors[kind]) },
    edge: { value: new THREE.Color(electric ? 0x743408 : 0x063669) },
    shine: { value: new THREE.Color(electric ? 0xfff37c : 0x93ffff) },
    offset: { value: 0 },
    amount: { value: 1 },
    pulse: { value: -999 },
    hot: { value: 0 },
  };
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      defines: electric ? { ELECTRIC: 1 } : {},
      vertexShader: `
      varying float distancePx, facing;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        facing = dot(normalMatrix * normal, normalize(-p.xyz));
        distancePx = uv.x;
        gl_Position = projectionMatrix * p;
      }`,
      fragmentShader: `
      varying float distancePx, facing;
      uniform vec3 edge, tint, shine;
      uniform float offset, amount, pulse, hot;
      void main() {
        #ifdef ELECTRIC
          float joint = 1. - smoothstep(.7, 1.7, abs(mod(distancePx, 15.) - 7.5));
          float flow = 1. - smoothstep(0., 10., mod(offset - distancePx, 47.));
        #else
          float joint = 1. - smoothstep(1., 2.4, abs(mod(distancePx, 38.) - 19.));
          float flow = .5 + .5 * sin((distancePx - offset) * .17);
        #endif
        float wave = 1. - smoothstep(0., 24., abs(pulse - distancePx));
        vec3 body = mix(tint, shine, smoothstep(.74, 1., facing) * (.34 + .66 * flow));
        body = mix(vec3(.12, .16, .19), body, .17 + .83 * amount);
        body = mix(body, edge, joint * .72);
        body = mix(edge * .55, body, smoothstep(.37, .76, facing));
        gl_FragColor = vec4(mix(body * (.89 + hot * .34), vec3(1.), wave * .95), 1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.frustumCulled = false;
  let distance = 0,
    phase = 0,
    carrier = 0,
    side = electric ? 1 : -1;
  let wave = -1,
    direction = 1;

  function update(a, b, other, globe, radius, px, dt, level, charge, focus, trigger, calm, ports) {
    if (globe) up.copy(a).normalize();
    else up.copy(Y);
    // Fan the two lines away from one another where the three sites bunch up.
    axis.subVectors(b, a).cross(up);
    if (axis.lengthSq() < 1e-10) {
      if (Math.abs(up.x) < 0.9) axis.set(1, 0, 0);
      else axis.set(0, 0, 1);
      axis.cross(up);
    }
    axis.normalize();
    const toward = tangent.subVectors(other, a).dot(axis) / px;
    if (Math.abs(toward) > 3) side = -Math.sign(toward);
    const length = a.distanceTo(b) / px;
    const lift = clamp(length * 0.15 + 28, 30, 84) * px * (electric ? 1 : 0.65);
    const bow = side * clamp(13 + length * (globe ? 0.11 : 0.045), 14, 48) * px;
    const angle = globe ? a.angleTo(b) : 0,
      start = a.length(),
      end = b.length();
    if (globe) tangent.crossVectors(up, axis).normalize();
    for (let i = 0; i <= spans; i++) {
      const p = points[i],
        t = i / spans,
        arch = 4 * t * (1 - t);
      if (ports) {
        // Bend out along each metal fitting. On Earth add clearance at
        // mid-span only, so both ends stay seated even below the skyline.
        const s = 1 - t,
          lead = Math.min(length * 0.48, 45) * px;
        p.lerpVectors(a, b, t * t * (3 - 2 * t))
          .addScaledVector(ports.from.dir, lead * 3 * s * s * t)
          .addScaledVector(ports.to.dir, lead * 3 * s * t * t);
        if (globe) {
          const r = start * s + end * t;
          const high = Math.max(0, radius - Math.min(start, end)) + clamp(length * 0.055, 2, 12) * px;
          if (i && i < spans) p.setLength(Math.max(p.length(), r + arch * arch * high));
        } else if (i && i < spans) {
          if (ports.via) {
            // The mid-point of the Hermite segment is its ports' mean
            // plus 3/8 of both leads. Offset smoothly through the bend.
            radial
              .copy(ports.via)
              .addScaledVector(a, -0.5)
              .addScaledVector(b, -0.5)
              .addScaledVector(ports.from.dir, -0.375 * lead)
              .addScaledVector(ports.to.dir, -0.375 * lead);
            p.addScaledVector(radial, arch * arch);
          } else p.y += arch * arch * ports.rise;
          p.y = Math.max(p.y, Math.min(px * 4, a.y, b.y));
        }
      } else if (globe) {
        // Trace a great-circle arc rather than cutting a chord through Earth.
        p.copy(up)
          .multiplyScalar(Math.cos(t * angle))
          .addScaledVector(tangent, Math.sin(t * angle));
        p.multiplyScalar(Math.max(radius, start + (end - start) * t) + arch * lift);
      } else p.lerpVectors(a, b, t).addScaledVector(Y, arch * lift);
      if (!ports) p.addScaledVector(axis, arch * bow);
    }

    const hot = Math.max(0.75 * charge, focus ? 1 : 0);
    const width = px * ((electric ? 2.9 : 3.35) + hot * 0.85);
    distance = 0;
    for (let i = 0; i <= spans; i++) {
      const p = points[i];
      if (i) distance += p.distanceTo(points[i - 1]) / px;
      tangent.subVectors(points[Math.min(spans, i + 1)], points[Math.max(0, i - 1)]).normalize();
      if (ports && i) binormal.crossVectors(tangent, normal).normalize();
      else {
        binormal.crossVectors(tangent, axis);
        if (binormal.lengthSq() < 1e-8) binormal.crossVectors(tangent, up);
        binormal.normalize();
      }
      normal.crossVectors(binormal, tangent);
      for (let j = 0; j <= sides; j++) {
        const k = i * (sides + 1) + j;
        radial.copy(normal).multiplyScalar(-cos[j]).addScaledVector(binormal, sin[j]);
        normals.setXYZ(k, radial.x, radial.y, radial.z);
        position.setXYZ(k, p.x + radial.x * width, p.y + radial.y * width, p.z + radial.z * width);
        uv.setX(k, distance);
      }
    }
    position.needsUpdate = normals.needsUpdate = uv.needsUpdate = true;
    if (!calm && level > 0) {
      const drift = dt * (45 + 50 * level + 85 * charge);
      phase += drift;
      carrier = (carrier + drift / Math.max(47, distance / 10)) % 1;
    }
    if (trigger) {
      wave = trigger > 0 ? 0 : 1;
      direction = trigger;
    } else if (wave >= 0) {
      wave += direction * dt * 2.3;
      if (wave > 1) wave = -1;
    }
    uniforms.offset.value = calm ? 0 : phase;
    uniforms.amount.value = level > 0 ? 0.68 + 0.32 * level : 0;
    uniforms.hot.value = hot;
    uniforms.pulse.value = wave < 0 || calm ? -999 : wave * distance;
  }

  // Put faceted carriers at equal arc-length intervals, including on short,
  // steep routes. Their velocity follows the available resource and surge.
  function carriers(put, level, calm, px) {
    if (level <= 0 || distance < 18) return;
    const spacing = Math.max(47, distance / 10);
    let i = 1;
    for (let d = (calm ? 0.5 : carrier) * spacing; d < distance; d += spacing) {
      if (d < 9 || d > distance - 9) continue;
      while (i < spans && uv.getX(i * (sides + 1)) < d) i++;
      const left = uv.getX((i - 1) * (sides + 1)),
        right = uv.getX(i * (sides + 1));
      radial.lerpVectors(points[i - 1], points[i], (d - left) / Math.max(0.001, right - left));
      tangent.subVectors(points[i], points[i - 1]).normalize();
      put(radial, tangent, electric, px);
    }
  }
  return { mesh, update, carriers };
}

function socket(kind) {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color: colors[kind] });
  const rim = new THREE.MeshBasicMaterial({ color: 0x192738 });
  const n = kind === "power" ? 6 : kind === "chips" ? 4 : 24;
  const ring = new THREE.TorusGeometry(10, 1.85, 6, n);
  const base = new THREE.Mesh(new THREE.TorusGeometry(10, 2.95, 6, n), rim);
  const lit = new THREE.Mesh(ring, material);
  const heart = new THREE.Mesh(new THREE.OctahedronGeometry(4.8), material);
  const halo = new THREE.Mesh(
    ring,
    new THREE.MeshBasicMaterial({
      color: colors[kind],
      transparent: true,
      depthWrite: false,
    }),
  );
  for (const o of [base, lit, halo]) {
    o.rotation.x = -Math.PI / 2;
    if (n === 4) o.rotation.z = Math.PI / 4;
  }
  lit.position.y = 1.9;
  heart.position.y = 2;
  group.add(base, lit, heart, halo);
  function update(p, globe, px, time, charge, focus, calm) {
    if (globe) group.quaternion.setFromUnitVectors(Y, group.position.copy(p).normalize());
    else group.quaternion.identity();
    group.position.copy(p);
    group.scale.setScalar(px * (1 + 0.14 * charge + (focus ? 0.14 : 0)));
    const part = calm ? 0.35 : (time * 1.05) % 1;
    halo.scale.setScalar(1.18 + part * 0.85);
    halo.material.opacity = (1 - part) * (focus ? 0.9 : 0.48 + charge * 0.4);
  }
  return { group, update };
}

export function createFlow(wired = false) {
  const group = new THREE.Group();
  const lines = { power: cable("power"), water: cable("water") };
  const terminals = wired ? {} : { power: socket("power"), chips: socket("chips"), water: socket("water") };
  const packets = new THREE.InstancedMesh(
    wired ? new THREE.BoxGeometry(1.6, 1.65, 1.6) : new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial(),
    20,
  );
  const gold = new THREE.Color(0xfff9b9),
    cyan = new THREE.Color(0xc5ffff);
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    scale = V();
  packets.frustumCulled = false;
  packets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(lines.power.mesh, lines.water.mesh, packets, ...Object.values(terminals).map((t) => t.group));
  function put(point, direction, electric, px) {
    q.setFromUnitVectors(Y, direction);
    scale.set(5, electric ? 8 : 6.2, 5).multiplyScalar(px);
    packets.setMatrixAt(packets.count, m.compose(point, q, scale));
    packets.setColorAt(packets.count++, electric ? gold : cyan);
  }

  const last = { power: 0, chips: 0, water: 0 };
  function update(state) {
    const { power, chips, water, globe, radius, time, dt, charges, levels, focused, calm, px } = state;
    if (!power || !water || !chips || !(px > 0)) return;
    packets.count = 0;
    for (const kind of ["power", "water"]) {
      const source = state[kind],
        other = kind === "power" ? water : power;
      // A chip surge draws from both utilities. Its signal travels out
      // from the rack, opposite the incoming packets.
      const trigger = charges.chips > last.chips ? -1 : charges[kind] > last[kind] ? 1 : 0;
      const line = lines[kind];
      const ports = state.routes?.[kind];
      line.update(
        ports?.from.p || source,
        ports?.to.p || chips,
        other,
        globe,
        radius,
        px,
        dt,
        levels[kind],
        Math.max(charges[kind], charges.chips),
        focused === kind || focused === "chips",
        trigger,
        calm,
        ports,
      );
      line.carriers(put, levels[kind], calm, px);
    }
    packets.instanceMatrix.needsUpdate = true;
    if (packets.instanceColor) packets.instanceColor.needsUpdate = true;
    for (const kind of ["power", "chips", "water"]) {
      if (!wired) terminals[kind].update(state[kind], globe, px, time, charges[kind], focused === kind, calm);
      last[kind] = charges[kind];
    }
  }
  return { group, update };
}
