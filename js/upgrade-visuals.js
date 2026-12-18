// All the hardware follows the actual purchases. A prop is one batch of coloured
// blocks. Rotating parts have their own batch so the rest can sit still.
import * as THREE from "../vendor/three.module.min.js";

const cube = new THREE.BoxGeometry();
const enamel = new THREE.MeshLambertMaterial();
const light = new THREE.MeshBasicMaterial();
const ink = "#242837", iron = "#46516a", cream = "#fff3d6", gold = "#ffb445", red = "#ef624a";
const blue = "#378dcc", ice = "#94f1ff", green = "#3acc92", board = "#228466";
export const spectrum = ["#ff6368", "#ffae42", "#ffe86b", "#69f796", "#5cdeff", "#9a95ff", "#ff81cc"];
export const projects = () => typeof G === "undefined" ? {} : G.projects;

function kit(parent, calm, shadows = false) {
  const parts = [];
  function add(key, x, y, z, build, lit = false, spin = 0) {
    parts.push({ key, x, y, z, build, lit, spin });
  }
  function step(dt, time) {
    const owned = projects();
    for (const p of parts) {
      const value = typeof p.key === "string" ? !!owned[p.key] : p.key(owned);
      if (value !== p.value) {
        if (p.mesh) { parent.remove(p.mesh); p.mesh.dispose(); p.mesh = null; }
        p.progress = p.value === undefined || calm ? 1 : 0;
        p.value = value;
        if (!value) continue;
        const boxes = [];
        p.build((...b) => boxes.push(b), value, owned);
        const m = p.mesh = new THREE.InstancedMesh(cube, p.lit ? light : enamel, boxes.length);
        const matrix = new THREE.Matrix4(), color = new THREE.Color();
        boxes.forEach(([c, x, y, z, w, h, d], i) => {
          m.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z));
          m.setColorAt(i, color.set(c));
        });
        m.position.set(p.x, p.y, p.z);
        m.castShadow = m.receiveShadow = shadows && !p.lit;
        parent.add(m);
      }
      if (!p.mesh) continue;
      if (p.progress < 1) {
        p.progress = Math.min(1, p.progress + dt * 2.6);
        const u = p.progress - 1;
        p.mesh.scale.y = Math.max(.001, 1 + 2.45*u*u*u + 1.45*u*u);
      }
      if (p.spin) p.mesh.rotation.z = calm ? .34 : time * p.spin;
    }
  }
  return { add, step };
}

function fan(add, key, x, y, z, r) {
  add(key, x, y, z, b => {
    b(iron, 0, 0, 0, 2*r, 2*r, .65*r);
    b(ink, 0, 0, .33*r, 1.78*r, 1.78*r, .08*r);
    for (const i of [-1, 1]) for (const j of [-1, 1])
      b(cream, i*.83*r, j*.83*r, .4*r, .13*r, .13*r, .12*r);
  });
  add(key, x, y, z + .45*r, b => {
    for (const i of [-1, 1]) {
      b(blue, .33*r*i, 0, 0, .35*r, .24*r, .1*r);
      b(blue, 0, .33*r*i, 0, .24*r, .35*r, .1*r);
      b(ice, .6*r*i, -.16*r*i, .025*r, .34*r, .46*r, .12*r);
      b(ice, .16*r*i, .6*r*i, .025*r, .46*r, .34*r, .12*r);
    }
    b(gold, 0, 0, .07*r, .45*r, .45*r, .2*r);
  }, false, -3.6);
}

function ram(b, s) {
  b(board, 0, 4*s, 0, 24*s, 8*s, 2*s);
  for (let i = -2; i <= 2; i++) b(ink, i*4.4*s, 4.8*s, s, 3.2*s, 4*s, s);
  for (let i = -5; i <= 5; i++) b(gold, i*2*s, s, s, s, 1.6*s, .5*s);
}

export function territoryHardware(g, stage, calm) {
  const { add, step } = kit(g, calm, true);
  if (stage === 0) {
    // Keep the five GPU plots clear, including the fifth one at the right edge.
    fan(add, "tabs", 5.35, 1.05, -1.5, .99);
    add("tabs", 5.35, 0, -1.5, b => {
      b(ink, 0, .08, 0, 2.1, .16, 1.1);
      b(ink, -1.85, .055, 0, 2.65, .11, .11);
      b(ink, -3.1, .055, .53, .11, .11, 1.1);
      b(ink, -3.5, .055, 1.05, .8, .11, .11);
    });
    add("ram", -2.55, 0, 2.82, b => {
      b(ink, 0, .07, 0, 2.8, .14, .52);
      ram(b, .11);
    });
    add("essays", 3.75, 0, 3.05, b => {
      for (let i = 0; i < 4; i++) b(i % 2 ? cream : "#c3d1d9", i%2*.1, .06+i*.11, 0, 2.2, .11, 2.36);
      for (let i = 0; i < 4; i++) b("#6d9ab7", -.2, .458, -.46+i*.36, 1.25, .027, .06);
      for (const x of [.04, .4]) b(red, x, .47, -.65, .1, .06, .53);
      for (const z of [-.96, -.65]) b(red, .22, .47, z, .44, .06, .1);
      b(red, .82, .47, -.64, .1, .06, .4);
      b(red, .82, .47, -.64, .4, .07, .1);
      b(gold, 1.46, .09, .1, .15, .17, 1.88);
      b(red, 1.46, .09, 1.1, .15, .17, .26);
    });
  } else if (stage === 1) {
    add("rgb", 0, 6.72, -7.21, b => {
      for (let j = 0; j < 21; j++) {
        b(spectrum[j%7], (j-10)*.69, 0, 0, .685, .2, .19);
        b(spectrum[6-j%7], -7.21, 0, .36+j*.69, .19, .2, .685);
      }
    }, true);
    add("hose", -1.6, 3.7, -7.01, b => {
      b(iron, 0, 0, 0, .55, .55, .45);
      b(blue, 0, -.31, .18, .26, .8, .28);
      b(blue, 2.2, -.63, .18, 4.6, .26, .28);
      b(gold, 1.24, -.63, .18, .35, .38, .38);
      b(blue, 4.49, -.63, .51, .24, .26, .91);
      b(blue, 4.49, -.83, .84, .24, .55, .24);
      b(ice, 4.49, -1.19, .84, .15, .37, .15);
    });
  } else if (stage === 2) {
    fan(add, "overclock", -2.65, 3, 1.31, 1.08);
    add("costco", -1.15, 0, 5.3, b => {
      b("#98643d", 0, .15, 0, 1.9, .3, 1.6);
      for (let i = 0; i < 3; i++) {
        b("#cd8d4d", 0, .67+i*.77, 0, 1.68, .73, 1.32);
        b(cream, 0, .67+i*.77, 0, .28, .75, 1.34);
      }
    });
  } else if (stage === 3) {
    add("poolloop", 16, .43, 5.2, b => {
      for (const i of [-1,1]) {
        b(ice, 0, 0, i*1.24, 5, .27, .27);
        b(blue, 2.5*i, 0, 0, .27, .27, 2.74);
        b(gold, i*1.86, 0, i*1.24, .53, .39, .39);
      }
    });
  }
  return step;
}

// The top of each case stays clear of its monitor and the model's label tape.
export function printerHardware(body, calm) {
  const { add, step } = kit(body, calm);
  add("rgb", 0, 37, 13.4, b => {
    for (let i = 0; i < 7; i++) b(spectrum[i], (i-3)*6.4, .54, 0, 6.2, 1.42, 1.8);
  }, true);
  add("keyboard", 0, 37, 9, b => {
    b(ink, 0, 1, 0, 31, 2, 6.8);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 10; i++)
      b(i === 9 ? red : cream, (i-4.5)*2.9, 2, row*3-1.5, 2.4, 1.5, 2.4);
  });
  return step;
}

// A service bay at the far end of the belt. The same counter changes hands as
// the business grows, and new processor blades slot in above the fan.
const trades = [
  ["essays", "COPY", red], ["startup", "BOT", green], ["enterprise", "PRO", gold],
  ["b2b", "B2B", blue], ["seriesa", "FUND", green], ["tickets", "PARK", red],
  ["weather", "WX", ice], ["ipo", "IPO", green], ["economy", "BANK", gold],
  ["please", "TIP", red], ["credits", "CR", "#bc8fff"], ["atlantis", "SEA", ice],
];
const letters = {
  A:"25755", B:"65656", C:"34443", D:"65556", E:"74647", F:"74644", I:"72227",
  K:"55655", N:"57775", O:"25552", P:"65644", R:"65655", S:"34216", T:"72222",
  U:"55557", W:"55775", X:"55255", Y:"55222", 2:"61247",
};
const processors = ["overclock","liquid","silicon","library","corn","supercluster","reserve","sands","photonic","whales","computronium","asi"];
const cooling = ["hose", "poolloop", "drought", "towers", "refreeze"];
const count = ids => owned => {
  let n = 0;
  for (const id of ids) if (owned[id]) n++;
  return n;
};
export function serviceBay(root, calm) {
  const bay = new THREE.Group();
  root.add(bay);
  const { add, step } = kit(bay, calm);
  add("ram", -13, 0, 0, b => {
    b(iron, 0, 8, 0, 30, 16, 21);
    b(ink, 0, 16, 0, 33, 3, 24);
    ram((c,x,y,z,w,h,d) => b(c,x,y+3,z+11,w,h,d), 1.2);
  });
  fan(add, "tabs", -13, 30, 0, 13);
  add("tabs", -13, 0, 0, b => {
    for (const x of [-13,13]) b(ink, x, 11, -4, 4, 22, 8);
    b(iron, 0, 30, -6, 29, 26, 15);
  });
  add(count(processors), -13, 0, -2, (b, n, p) => {
    // A rack still stands if an earlier purchase was skipped.
    if (!p.tabs) b(iron, 0, 21.5, 0, 27, 43, 20);
    for (let i = 0; i < n; i++) {
      const y = 46 + i*5, color = i >= 8 ? ice : spectrum[i%7];
      b(i%2 ? iron : ink, 0, y, 0, 31, 5, 21);
      b(color, -6, y, 11, 12, 2, 1.8);
      b(cream, 10, y, 11, 3, 2, 1.8);
    }
  });
  add(count(cooling), -48, 0, 0, (b, n, p) => {
    const h = 21 + n*8, liquid = p.refreeze ? ice : blue;
    b(iron, 0, 5, 0, 25, 10, 20);
    b(liquid, 0, h/2+7, 0, 20, h, 16);
    b(ice, -5, h/2+7, 8, 3, h, 2);
    for (let i = 0; i < n; i++) b(cream, 6, 15+i*8, 8, 5, 2, 2);
    for (const y of [9, h+6]) b(iron, 0, y, 0, 25, 5, 20);
    b(liquid, 14, 5, 0, 20, 5, 6);
    if (p.poolloop) b(ice, 14, 21, -7, 20, 4, 4);
    if (p.towers) for (const x of [-6,6]) {
      b(cream, x, h+13, 0, 8, 10, 9);
      b(red, x, h+18, 0, 9, 3, 10);
    }
  });
  add("gridbot", -47, 0, 11, b => {
    b(iron, 0, 14, 0, 20, 14, 9);
    b(gold, 0, 15, 1, 17, 12, 10);
    b(ink, 0, 15, 7, 14, 7, 2);
    for (const x of [-4,4]) b(ice, x, 15, 8, 2.5, 4, 2);
    b(gold, 0, 23, 0, 2, 7, 2);
    b(red, 0, 27, 0, 4, 4, 4);
  });
  const stock = ["parts", "CPU", gold];
  function business(owned) {
    for (let i = trades.length - 1; i >= 0; i--) if (owned[trades[i][0]]) return trades[i];
    return owned.intern || owned.costco ? stock : null;
  }
  add(business, 35, 0, 0, (b, [, label, paint]) => {
    b(iron, 0, 12, -3, 46, 24, 24);
    b(paint, 0, 12, 9, 41, 4, 1.5);
    b(ink, 0, 29, -8, 45, 29, 12);
    for (const x of [-21,21]) b(cream, x, 32, 6, 3, 27, 4);
    b(cream, 0, 20, 5, 50, 4, 20);
    for (let i = -4; i <= 4; i++) {
      const c = i%2 ? cream : paint;
      b(c, i*6, 49, -1, 6, 4, 25);
      b(c, i*6, 45, 11, 6, 6, 5);
    }
    b(ink, 0, 60, 0, 44, 18, 7);
    for (let i = 0; i < label.length; i++) {
      const glyph = letters[label[i]];
      for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (glyph[y] & (4 >> x))
        b(paint, (x-1+(i-(label.length-1)/2)*4)*2.45, 65-y*2.5, 4, 2.5, 2.55, 2);
    }
  });
  add("intern", 28, 0, 6, b => {
    b(board, 0, 25, 0, 13, 10, 8);
    b("#ffbe91", 0, 32, 0, 11, 10, 9);
    b("#6e4534", 0, 37, 0, 13, 4, 10);
    for (const x of [-2.8,2.8]) b(ink, x, 32, 5, 2, 2.8, 2);
    b(cream, 0, 26, 5, 4, 6, 1);
  });
  add(p => p.factory ? 3 : p.costco ? 1 : 0, 48, 0, 11, (b, n) => {
    for (let i = 0; i < n; i++) {
      b("#c38750", 0, 26+i*7, 0, 13, 6.5, 11);
      b(cream, 0, 26+i*7, 0, 3, 7, 11.5);
    }
  });
  // At the maximum PC count, use the overhead shelf instead of taking
  // space away from the printer drop targets. Nothing here accepts input.
  const shelf = new THREE.Group();
  const finish = new THREE.MeshLambertMaterial({ color: iron });
  const plank = new THREE.Mesh(cube, finish), legs = [plank.clone(), plank.clone()];
  shelf.add(plank, ...legs);
  root.add(shelf);
  return (dt, t, left, right, visible, fit) => {
    const gap = (right - left) / 136, high = gap < .56;
    const scale = high ? .68 : Math.min(1.25, gap);
    bay.visible = visible;
    shelf.visible = false;
    if (!visible) return;
    bay.position.set(right - scale*66, high ? fit*75 + 7 : 0, high ? -51 : -36);
    bay.scale.setScalar(scale);
    step(dt, t);
    shelf.visible = high && bay.children.length > 0;
    if (shelf.visible) {
      shelf.position.copy(bay.position);
      shelf.position.y -= 2;
      plank.scale.set(134*scale, 4, 20);
      legs.forEach((leg, i) => {
        leg.position.set((i ? 1 : -1) * 59*scale, -shelf.position.y/2, -7);
        leg.scale.set(4, shelf.position.y, 4);
      });
    }
  };
}
