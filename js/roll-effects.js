import * as THREE from "../vendor/three.module.min.js";

const { sin, cos, PI } = Math;
const phase = t => t - Math.floor(t);
const pulse = t => sin(PI * phase(t));

// Attach after preparePrint. An ornament may be upside down in model space,
// so motion and particles are both measured in its own hundredths of a unit.
export function makeRollEffects(slot) {
  const group = new THREE.Group(), mounts = [];
  for (const mesh of slot.ornaments || []) {
    const id = mesh.geometry.name.slice(4);
    if (mesh.parent !== slot.m || !slot.item.mods.includes(id)) continue;
    mounts.push({ id, mesh, position: mesh.position.clone(), rotation: mesh.rotation.clone(),
      scale: mesh.scale.clone(), basis: mesh.quaternion.clone() });
  }
  if (!mounts.length) return { group, update() {}, dispose() { group.removeFromParent(); } };

  // One batch for all the moving pieces, with a lit top and darker cut edges.
  const cube = new THREE.BoxGeometry(), normal = cube.attributes.normal, shades = [];
  for (let i = 0; i < normal.count; i++) {
    const k = 1 + .28 * normal.getY(i) - .29 * Math.abs(normal.getX(i));
    shades.push(k, k, k);
  }
  cube.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const fx = new THREE.InstancedMesh(cube, paint, 48);
  fx.frustumCulled = false;
  fx.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const ink = new THREE.Color(), delta = new THREE.Vector3();
  fx.setColorAt(0, ink);
  fx.instanceColor.setUsage(THREE.DynamicDrawUsage);
  group.add(fx);
  const frame = new THREE.Matrix4(), piece = new THREE.Matrix4(), coin = new THREE.Object3D();
  const cm = new THREE.Vector3(.01, .01, .01);
  function box(color, x, y, z, w, h = w, d = w, roll = 0, parent = frame) {
    const c = cos(roll), s = sin(roll);
    piece.set(c*w,-s*h,0,x, s*w,c*h,0,y, 0,0,d,z, 0,0,0,1);
    fx.setMatrixAt(fx.count, piece.premultiply(parent));
    fx.setColorAt(fx.count++, ink.setHex(color));
  }
  function glint(x, y, z, r, color, spin = 0) {
    if (r < .45) return;
    box(color, x, y, z, r*.34, 2*r, r*.32, spin);
    box(color, x, y, z, 1.65*r, r*.34, r*.32, spin);
    box(0xfffee6, x, y, z, r*.57, r*.57, r*.57, PI/4 + spin);
  }

  function toss(u, side) {
    // Stagger a pair of short, ballistic flips over the stack. Keep the
    // raised diamond on both faces so the coin can turn all the way over.
    if (u > .76) return;
    u /= .76;
    const arc = 4*u*(1-u);
    coin.position.set(-7 + 10*side*arc, 16 + (side > 0 ? 28 : 21)*arc, 2 + 5*arc);
    coin.rotation.set(2*PI*u, side*(.3 + 3*PI*u), -.22*side, "ZXY");
    coin.scale.setScalar(Math.min(1, arc*2.5));
    coin.updateMatrix();
    coin.matrix.premultiply(frame);
    const face = (color, w, h, d, roll) => box(color, 0, 0, 0, w, h, d, roll, coin.matrix);
    face(0xffb11a, 14, 8, 3);
    face(0xffb11a, 8, 14, 3);
    face(0xffdf39, 11, 11, 3.5);
    face(0xe58809, 8, 8, 4);
    face(0xfffea4, 6, 6, 4.5, PI/4);
  }

  function fire(t) {
    for (const side of [-1, 1]) {
      const flick = 4*sin(13*t+side) + 2*sin(23*t);
      box(0xff5012, side*9, 14, 6, 6, 18+flick, 6, -.33*side);
      box(0xffb313, side*6, 15, 10, 4, 12+flick, 4, -.23*side);
    }
    for (let i = 0; i < 6; i++) {
      const u = phase(t*(.9+i*.073) + i*.381);
      const x = 9*sin(i*4) + 7*sin(5*u+i) + 5*u;
      const r = (2.5 + i%3)*pulse(u);
      box(u < .42 ? 0xffed69 : 0xff7821, x, 16+(29+i%3*5)*u, 3+6*cos(i), r, 1.2*r, r, i+3*u);
    }
    if (slot.item.finish !== "frosted") return;
    for (let i = 0; i < 3; i++) {
      const u = phase(.72*t + i/3), r = (5+6*u)*pulse(u);
      const x = -15 - 13*u + 3*sin(7*u), y = 8 + 37*u;
      box(0xc0e3f2, x, y, -3, r, .85*r, r);
      box(0xf1faff, x-.38*r, y+.34*r, -1, .66*r);
    }
  }

  function update(t) {
    fx.count = 0;
    for (const { id, mesh, position, rotation, scale, basis } of mounts) {
      mesh.position.copy(position);
      mesh.rotation.copy(rotation);
      mesh.scale.copy(scale);
      const wave = sin(3.6*t);
      if (id === "haunted") {
        delta.set(.043*sin(2.6*t), .103+.056*wave, .02*cos(2.6*t));
        mesh.position.add(delta.applyQuaternion(basis));
        mesh.rotation.z += .12*cos(2.6*t);
      } else if (id === "burnt") {
        mesh.scale.y *= 1 + .08*sin(12*t) + .045*cos(19*t);
        mesh.rotation.z += .05*sin(8*t);
      } else if (id === "soggy") {
        mesh.scale.y *= 1 + .065*sin(6*t);
      } else if (id === "signed" || id === "stolen" || id === "flipped") {
        mesh.rotation.z += .16*wave + .05*sin(7.2*t);
      }
      mesh.updateMatrix();
      frame.copy(mesh.matrix).scale(cm);
      switch (id) {
        case "haunted":
          for (let i = 0; i < 4; i++) {
            const x = (3+1.5*i)*sin(4*t-.65*i);
            box(i < 2 ? 0x66eac3 : 0xa6ffde, x, -5-3*i, 2, 7-i*1.5, 6-i, 6-i, .38*sin(t+i));
          }
          break;
        case "gold":
          toss(phase(.74*t), 1);
          toss(phase(.74*t+.5), -1);
          glint(15, 16, 20, 6*pulse(t)**7, 0xfffd9f);
          break;
        case "burnt": fire(t); break;
        case "soggy":
          for (const side of [-1, 1]) {
            const u = phase(.76*t + side*.25), fall = Math.max(0, (u-.43)/.57);
            const r = 6*Math.min(1, u*4, (1-u)*5);
            const x = 6*side, y = -8 - 7*u - 29*fall*fall;
            box(0x1fa2ff, x, y, 8, r, r*(1+fall), r);
            box(0xa2faff, x-r*.2, y+r*.18, 8+r*.5, r*.39);
          }
          break;
        case "glitter":
        case "shiny":
        case "rare":
          for (let i = 0; i < (id === "rare" ? 1 : 3); i++) {
            const a = .95 + 1.45*i + .32*wave;
            glint(20*cos(a), 8+20*sin(a), 16, 8*pulse(t*.86+i/3)**5, i === 1 ? 0x91ffff : 0xfff9ac, .2*wave);
          }
          break;
        case "moldy":
        case "chewed":
          for (let i = 0; i < 3; i++) {
            const u = phase(.83*t+i/3);
            if (id === "moldy") box(0xbeff65, 12*sin(5*u+i), 20+24*u, 2, 4*pulse(u), 5*pulse(u), 3*pulse(u), u);
            else box(0xffba5a, 16+15*u, 6+17*u-(28+5*i)*u*u, 10, 4*pulse(u), 4*pulse(u), 4*pulse(u), 5*u);
          }
          break;
      }
    }
    fx.instanceMatrix.needsUpdate = fx.instanceColor.needsUpdate = true;
  }

  function dispose() {
    for (const { mesh, position, rotation, scale } of mounts) {
      mesh.position.copy(position);
      mesh.rotation.copy(rotation);
      mesh.scale.copy(scale);
      mesh.updateMatrix();
    }
    group.removeFromParent();
    fx.dispose();
    cube.dispose();
    paint.dispose();
  }
  update(0);
  return { group, update, dispose };
}
