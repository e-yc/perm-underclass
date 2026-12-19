import * as THREE from "../vendor/three.module.min.js";

// Time between pulses. The first few chips make a clear difference, and
// even a planetary-scale printer still has room to accelerate.
export function currentPeriod(boost) {
  if (!(boost > 1)) return 0;
  const doublings = Math.log2(boost);
  return .265 + 1.05 / (1 + 1.3 * doublings) + .40 / (1 + doublings / 22);
}

// The first cord comes from the shredder. Short jumpers use the same side
// sockets on adjacent cases, so they shrink and move with the actual PCs.
export function makePrinterCable(root, box, machine, caseWidth, chargeWires) {
  const rubber = new THREE.MeshLambertMaterial({ color: 0x454950 });
  const cord = new THREE.Mesh(new THREE.BufferGeometry(), rubber);
  const plug = new THREE.Mesh(box, rubber);
  const group = new THREE.Group();
  group.add(cord, plug);
  group.visible = false;
  root.add(group);

  const start = machine.position.clone().add(new THREE.Vector3(38, 23, -6));
  const end = new THREE.Vector3();
  const links = [];
  const bridge = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(), new THREE.Vector3(8, -10, 0), new THREE.Vector3(16, 0, 0)
  );
  const jumper = new THREE.TubeGeometry(bridge, 10, 1.35, 6);
  function layout(first, printers = []) {
    if (!first) return;
    const { fit, g } = first;
    const left = g.position.x - caseWidth * fit / 2;
    const socket = new THREE.Vector3(left, g.position.y + 22 * fit, g.position.z);
    if (!end.equals(socket)) {
      end.copy(socket);
      plug.position.copy(end);
      plug.scale.set(7 * fit, 6 * fit, 6 * fit);

      const mid = start.clone().lerp(end, .5);
      mid.y = 5;
      const path = new THREE.CatmullRomCurve3([
        start, start.clone().setX(start.x + 10), mid,
        end.clone().setX(left - 10), end,
      ]);
      cord.geometry.dispose();
      cord.geometry = new THREE.TubeGeometry(path, 24, 1.4, 8);
    }

    // The printer pitch is uniform. Reuse a single length of curved cable.
    while (links.length < printers.length - 1) {
      const link = new THREE.Mesh(jumper, rubber);
      links.push(link);
      group.add(link);
    }
    for (let i = 0; i < links.length; i++) {
      const link = links[i], p = printers[i], next = printers[i + 1];
      if (!next) { link.visible = false; continue; }
      const from = p.x + caseWidth * fit / 2;
      link.position.set(from, p.g.position.y + 22 * fit, p.g.position.z);
      link.scale.set((next.x - caseWidth * fit / 2 - from) / 16, fit, fit);
    }
  }

  // One draw call for all the hot cores, pixel trails and sparks. Positions
  // are in the same local frame as the physical leads, including on resize.
  const pixels = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial(), 192);
  const mat = new THREE.Matrix4(), at = new THREE.Vector3();
  const ivory = new THREE.Color(0xfffdeb), yellow = new THREE.Color(0xffe032), gold = new THREE.Color(0xff8c13);
  pixels.visible = pixels.frustumCulled = false;
  group.add(pixels);
  function dot(x, y, z, size, color) {
    const i = pixels.count++;
    pixels.setMatrixAt(i, mat.makeScale(size, size, size).setPosition(x, y, z));
    pixels.setColorAt(i, color);
  }
  // Two small, angular arcs crackle around the white end of the charge.
  const a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3();
  const q = new THREE.Quaternion(), axis = new THREE.Vector3(1, 0, 0), widths = new THREE.Vector3();
  function arc(u, side) {
    pathPoint(u, a);
    for (let j = 1; j <= 4; j++) {
      const v = u - j * .05;
      if (v < 0) return;
      pathPoint(v, b);
      const peak = j % 2 ? 8 + 3*Math.sin(81*u + j + side) : 2;
      b.y += side * (j === 4 ? 0 : peak);
      const length = dir.subVectors(b, a).length();
      q.setFromUnitVectors(axis, dir.normalize());
      mat.compose(at.lerpVectors(a,b,.5), q, widths.set(length + 1, 1.8, 1.8));
      const i = pixels.count++;
      pixels.setMatrixAt(i, mat);
      pixels.setColorAt(i, side < 0 ? yellow : ivory);
      a.copy(b);
    }
  }
  function pathPoint(u, v) {
    cord.geometry.parameters.path.getPointAt(u, v);
    v.z += 2;
  }
  const pulses = [];
  let untilNext = 0;
  function reset() {
    pulses.length = 0;
    untilNext = 0;
    pixels.visible = false;
  }
  function fire() {
    // Purchases take priority. Finish the previous big sparks at the PCs
    // while the newest charge enters the lead.
    while (pulses.at(-1)?.period) pulses.pop();
    if (pulses.length && pulses.at(-1).age < .32) return false;
    pulses.push({ age: 0, next: 0, period: 0 });
    untilNext = .46;
    chargeWires?.(.4, false);
    return true;
  }
  function step(dt, printers, receiving, period = 0) {
    // The lead between two shelves runs behind the casework. Never
    // stretch a horizontal jumper back across the front of the line.
    for (let i = 0; i < links.length; i++) {
      const p = printers[i], next = printers[i + 1];
      links[i].visible = next?.k >= 1 && p.g.position.y === next.g.position.y;
    }
    pixels.visible = false;
    if (!printers.length) return reset();
    if (!group.visible) return;
    if (period && printers.some(p => p.k >= 1 && !p.empty && !receiving(p))) {
      // Keep sub-frame time so the rhythm stays steady at low frame rates.
      untilNext -= dt;
      if (untilNext <= 0) {
        const elapsed = -untilNext % period;
        pulses.push({ age: elapsed - dt, next: 0, period });
        chargeWires?.(.95 * period, true);
        untilNext = period - elapsed;
      }
    } else {
      while (pulses.at(-1)?.period) pulses.pop();
      untilNext = Math.max(0, untilNext - dt);
    }
    if (!pulses.length) return;
    const path = cord.geometry.parameters.path;
    const spans = Math.max(1, printers.length - 1);
    pixels.count = 0;
    for (const pulse of pulses) {
      const t = pulse.age += dt;
      const cycle = pulse.period;
      const lead = cycle ? cycle * .79 : .34;
      const gap = cycle ? cycle * Math.min(.2, 1 / spans) : Math.min(.13, .55 / spans);
      // The ongoing current is a moving white tip and amber tail seated
      // on the cable. Only a purchase throws arcs outside the insulation.
      if (cycle && t < 1.03 * cycle) {
        for (let j = 11; j >= 0; j--) {
          const u = t / lead - j * .027;
          if (u < 0 || u > 1) continue;
          path.getPointAt(u, at);
          dot(at.x, at.y, at.z + .65, 4.1 - .13*j, j > 7 ? gold : j > 2 ? yellow : ivory);
        }
      } else if (!cycle && t < lead + .14) {
        for (let j = 16; j >= 0; j--) {
          const u = (t - j * .008) / lead;
          if (u < 0 || u > 1) continue;
          path.getPointAt(u, at);
          dot(at.x, at.y, at.z, 4.8 - .12*j, j > 10 ? gold : j > 3 ? yellow : ivory);
          if (j % 3 === 1) {
            const jitter = Math.sin(u * 28) * 5.5;
            dot(at.x, at.y + jitter, at.z, 2.6, yellow);
            dot(at.x, at.y - jitter, at.z, 1.8, ivory);
          }
        }
        if (t < lead) {
          arc(t/lead, 1);
          arc(t/lead, -1);
        }
      }
      for (let i = 0; i < printers.length; i++) {
        const p = printers[i], age = t - lead - i*gap;
        if (age < -gap) break;
        if (i && age < gap * .6) {
          const link = links[i-1];
          if (link.visible) {
            const head = Math.min(1.5, 1 + age / gap);
            for (let j = 0; j < 5; j++) {
              const u = head - j * .17;
              if (u < 0 || u > 1) continue;
              bridge.getPoint(u, at).multiply(link.scale).add(link.position);
              dot(at.x, at.y, at.z, ((cycle ? 4 : 5) - .35*j)*p.fit, j < 2 ? ivory : yellow);
            }
          }
        }
        if (age < 0) continue;
        const arrived = i >= pulse.next;
        if (arrived) pulse.next = i + 1;
        if (p.k < 1 || p.empty || receiving(p)) continue;
        if (cycle) {
          // Light the rim and LED without moving the press or queuing a sale.
          if (age < .26) p.charge = Math.max(p.charge, .24 * Math.sin(Math.PI * age / .26));
          continue;
        }
        if (arrived) {
          p.charge = 1;
          p.squash = Math.max(p.squash, .84);
        }
        if (age > .31 || !p.charge) continue;
        const u = age / .31, r = 1 - (1 - u)**2;
        for (const side of [-1, 1]) {
          for (let j = 0; j < 3; j++) {
            const x = side * (12 + r * (4 + 6*j));
            const y = 69 + r * (23 - j*8) - 6*u*u;
            dot(p.x + p.fit*x, p.g.position.y + y * p.fit, p.g.position.z + 6*p.fit,
              (4.4 - j*.4) * p.fit * (1-u), j === 1 ? ivory : yellow);
          }
        }
      }
      pulse.done = t >= lead + gap * (printers.length - 1) + (cycle ? Math.max(.26, cycle * .24) : .32);
    }
    while (pulses[0]?.done) pulses.shift();
    if (!pixels.count) return;
    pixels.visible = true;
    pixels.instanceMatrix.needsUpdate = pixels.instanceColor.needsUpdate = true;
  }
  return { group, layout, fire, step, reset };
}
