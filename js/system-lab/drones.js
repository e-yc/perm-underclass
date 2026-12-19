// One unit across. The parent owns placement relative to the site and camera.
import * as THREE from "../../vendor/three.module.min.js";
import { assembly, box } from "./assembly.js";

const barrel = new THREE.CylinderGeometry(.5, .5, 1, 12);
const jet = new THREE.CylinderGeometry(.5, .07, 1, 8);
const bead = new THREE.IcosahedronGeometry(.5, 0);
const ink = 0x142239, trim = 0x354667, ice = 0xe4f8ff, copper = 0xc55f23, gold = 0xffbd34;

const light = new THREE.MeshBasicMaterial({ vertexColors: true });
const glass = new THREE.MeshBasicMaterial({ color: 0x93e4ff, transparent: true, opacity: .24, depthWrite: false });

function stamp(points, bevel) {
  const path = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(path, {
    depth: 1 - bevel * 2, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1,
  }).translate(0, 0, bevel - .5);
}
const shell = stamp([[-.34,.44],[.34,.44],[.44,.34],[.44,-.34],[.34,-.44],[-.34,-.44],[-.44,-.34],[-.44,.34]], .06);
const bolt = stamp([[.18,.5],[-.1,.5],[-.48,-.09],[-.07,-.09],[-.26,-.52],[.5,.09],[.08,.09]], 0);

const sides = [-1, 1];
function electrician(body) {
  const orange = 0xff8c18;
  assembly(body, part => {
    // Hard hat, insulated collar, visor and enamel lightning badge.
    part(0, -2, 0, 62, 51, 45, ink, shell);
    part(0, -4, 4, 60, 45, 44, orange, shell);
    part(0, 2, 23, 56, 27, 12, ink, shell);
    part(0, -20, 23, 21, 5, 6, copper);
    part(0, 24, 0, 65, 29, 49, orange, shell);
    part(0, 27, 0, 24, 28, 52, gold, shell);
    part(0, 15, 4, 75, 7, 58, gold, shell);
    part(0, 28, 26, 21, 20, 4, ink, shell);
    part(0, 28, 29, 15, 17, 3, gold, bolt);
    for (const s of sides) {
      part(s*40, -3, 0, 15, 40, 15, trim, barrel);
      for (const y of [-12, -2, 8]) part(s*40, y, 0, 20, 7, 20, copper, barrel);
      part(s*40, 19, 0, 15, 15, 15, gold, bead);
      part(s*17, -28, 0, 18, 10, 18, trim, barrel);
      part(s*17, -33, 0, 14, 4, 14, ink, barrel);
    }
  });
  const coils = assembly(body, part => {
    for (const s of sides) for (const y of [-17,-7,3,13]) part(s*40, y, 0, 17, 3, 17, 0xffe574, barrel);
  }, light.clone());
  const aerials = assembly(body, part => {
    for (const s of sides) {
      part(s*40, 28, 0, 4, 15, 4, ice, barrel);
      part(s*40, 39, 0, 10, 10, 10, 0xff6436, bead);
    }
  });
  return (phase, level, charge, stage) => {
    coils.material.color.setScalar(.35 + .5 * level + .15 * Math.sin(phase*4) + charge);
    aerials.visible = stage >= 8;
  };
}

function installer(body) {
  const mint = 0x36efae, board = 0x079571;
  assembly(body, part => {
    part(0, 2, 0, 71, 61, 34, ink, shell);
    part(0, 2, 4, 68, 58, 33, board, shell);
    part(0, 5, 20, 60, 39, 8, mint, shell);
    part(0, 5, 25, 51, 31, 7, ink, shell);
    part(0, -20, 21, 38, 7, 4, ink);
    part(0, -29, 0, 24, 10, 22, trim, barrel);
    for (const p of [-18, 0, 18]) {
      part(p, 36, 0, 9, 14, 9, gold);
      for (const s of sides) {
        part(40*s, p+3, 0, 14, 9, 9, gold);
        part(46*s, p+3, 0, 5, 9, 11, 0xffdf72);
        part(30*s, p+3, 19, 9, 4, 5, mint);
      }
    }
  });
  const bank = assembly(body, part => part(17, -20, 24, 34, 4, 1, 0x9bfff4), light);
  bank.position.x = -17;
  const claws = sides.map(s => {
    const grip = assembly(body, part => {
      part(3*s, -1, 0, 16, 15, 16, mint, shell);
      part(6*s, -12, 0, 7, 17, 8, trim);
      part(1*s, -19, 0, 15, 6, 10, gold);
    });
    grip.position.set(29*s, -22, 8);
    return grip;
  });
  const antenna = assembly(body, part => {
    for (const s of sides) {
      part(s*32, 29, 0, 4, 18, 4, trim, box, -s*.5);
      part(s*36, 36, 0, 10, 10, 10, mint, bead);
    }
  }, light);
  return (phase, level, charge, stage) => {
    bank.scale.x = Math.max(.03, level);
    antenna.visible = stage >= 5;
    const turn = .17 + (.16 + charge*.13) * Math.sin(phase*2.7);
    claws[0].rotation.z = turn;
    claws[1].rotation.z = -turn;
  };
}

function diver(body) {
  const blue = 0x1689ff, aqua = 0x41dfed;
  assembly(body, part => {
    // Pressure helmet over an open, graduated sight glass.
    part(0, 16, 0, 66, 39, 51, blue, shell);
    part(0, 14, 21, 58, 31, 13, ice, shell);
    part(0, 14, 25, 51, 26, 10, ink, shell);
    part(0, 36, 0, 24, 6, 25, trim, barrel);
    part(0, 40, 0, 15, 6, 15, aqua, barrel);
    part(0, -5, 0, 57, 6, 57, ink, barrel);
    part(0, -37, 0, 57, 8, 57, blue, barrel);
    part(0, -40, 0, 46, 6, 46, ink, barrel);
    part(0, -20, -13, 37, 27, 9, 0x163766);
    for (const s of sides) {
      part(s*23, -20, 0, 4, 26, 6, trim);
      part(s*38, -7, 0, 20, 31, 21, blue, shell);
      part(s*38, -6, 0, 21, 6, 22, ice);
      part(s*38, -25, 0, 16, 9, 16, ink, barrel);
    }
    for (const y of [-12,-20,-28]) part(14, y, 21, 8, 2, 4, ice);
    part(-16,-17,20, 3,15,3,ice);
  });
  const tank = new THREE.Mesh(barrel, glass);
  tank.position.y = -20;
  tank.scale.set(50, 27, 50);
  body.add(tank);
  const fluid = assembly(body, part => {
    part(0, 12, 0, 46, 24, 46, 0x1588ff, barrel);
    part(0, 24, 0, 46, 2, 46, 0x70fffa, barrel);
  }, light);
  fluid.position.y = -33;
  const pipes = assembly(body, part => {
    for (const s of sides) {
      part(s*39, 19, 0, 8, 29, 9, ice);
      part(s*39, 34, 0, 11, 8, 11, blue, barrel);
    }
  });
  return (phase, level, charge, stage) => {
    fluid.visible = level > 0;
    fluid.scale.y = Math.max(.01, level);
    pipes.visible = stage >= 6;
  };
}

export function createDrone(kind) {
  const group = new THREE.Group(), body = new THREE.Group();
  body.scale.setScalar(.01);
  group.add(body);
  const power = kind === "power", water = kind === "water";
  const work = (power ? electrician : water ? diver : installer)(body);
  const hue = power ? 0xffe578 : water ? 0x67efff : 0x68ffb7;
  const eyes = assembly(body, part => {
    for (const s of sides) part(11*s, 0, 0, 7, 12, 2, hue, shell);
  }, light);
  eyes.position.set(0, water ? 14 : power ? 1 : 5, 31);
  const thrust = assembly(body, part => {
    for (const x of power ? [-17,17] : water ? [-38,38] : [0]) {
      const w = power || water ? 12 : 18;
      part(x, -6, 0, w, 12, w, hue, jet);
    }
  }, light);
  thrust.position.y = water ? -29 : -34;
  const offset = power ? 0 : water ? 1.35 : 2.9;
  let phase = offset;
  function update(time, dt, level, charge, stage, calm) {
    if (!calm) phase += dt * (1.8 + .4 * level + stage * .03 + 4 * charge);
    const sway = calm ? 0 : Math.sin(time*1.6 + offset);
    body.rotation.set(.14, (water ? -.15 : .15) + sway*.15, sway*.04);
    eyes.scale.y = !calm && (time + offset + .6) % 4 < .11 ? .12 : 1 + .2 * charge;
    thrust.scale.y = .58 + .66 * charge + (calm ? 0 : Math.sin(phase*5)*.16);
    work(phase, level, charge, stage);
  }
  return { group, update };
}
