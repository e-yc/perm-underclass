// All the hardware follows the actual purchases. A prop is one batch of coloured
// blocks. Rotating parts have their own batch so the rest can sit still.
import * as THREE from "../vendor/three.module.min.js";
import { drawModelIcon } from "./model-icon.js";

const cube = new THREE.BoxGeometry();
const enamel = new THREE.MeshLambertMaterial();
const light = new THREE.MeshBasicMaterial();
const ink = "#242837", iron = "#46516a", cream = "#fff3d6", gold = "#ffb445", red = "#ef624a";
const blue = "#378dcc", ice = "#94f1ff", green = "#3acc92", board = "#228466";
export const spectrum = ["#ff6368", "#ffae42", "#ffe86b", "#69f796", "#5cdeff", "#9a95ff", "#ff81cc"];
export const projects = () => typeof G === "undefined" ? {} : G.projects;

function blocks(boxes, material, view) {
  const mesh = new THREE.InstancedMesh(cube, material, boxes.length);
  const matrix = new THREE.Matrix4(), color = new THREE.Color();
  boxes.forEach(([c, x, y, z, w, h, d], i) => {
    matrix.makeScale(w, h, d).setPosition(x, y, z);
    if (view) matrix.premultiply(view);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.set(c));
  });
  return mesh;
}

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
        const m = p.mesh = blocks(boxes, p.lit ? light : enamel);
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

// A new sales upgrade changes the name and awning on the same booth.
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

export const equipmentGroups = {
  tabs: ["tabs"],
  ram: ["ram"],
  processors: ["overclock", "liquid", "silicon", "library", "corn", "supercluster", "reserve", "sands", "photonic", "whales", "computronium", "asi"],
  cooling: ["hose", "poolloop", "drought", "towers", "refreeze"],
  business: [...trades.map(([id]) => id), "basket5", "basket8", "newsroom"],
  gridbot: ["gridbot"],
  intern: ["intern"],
  crates: ["costco", "factory"],
};

// Keep the shapes readable even when the installed buttons are only 40px wide.
// The same model can be previewed before the first purchase in its group.
const equipment = {
  tabs(b) {
    b(iron, 0, 0, 0, 30, 30, 10);
    b(ink, 0, 0, 5, 27, 27, 2);
    for (const x of [-12, 12]) for (const y of [-12, 12]) b(cream, x, y, 6, 2, 2, 2);
    for (const i of [-1, 1]) {
      b(blue, i*6, 0, 7, 7, 5, 2);
      b(blue, 0, i*6, 7, 5, 7, 2);
      b(ice, i*9, -i*3, 8, 5, 8, 2);
      b(ice, i*3, i*9, 8, 8, 5, 2);
      b(ice, i*6, -i*6, 8, 3, 4, 2);
      b(ice, i*6, i*6, 8, 4, 3, 2);
    }
    b(ink, 0, 0, 8, 9, 9, 2);
    b(gold, 0, 0, 9, 6, 6, 3);
  },
  ram(b) {
    // Two DIMMs, with the exposed gold fingers at the bottom.
    ram((c, x, y, z, w, h, d) => b(c, x + 2, y + 3, z - 4, w, h, d), 1);
    ram(b, 1);
    for (const x of [-10, 0, 10]) b(cream, x, 7.4, 1, 2, .7, .8);
  },
  processors(b, n) {
    const slots = Math.max(3, n), height = slots * 6;
    b(iron, 0, height/2, 0, 32, height + 2, 21);
    b(ink, 0, height/2, 10, 30, height, 3);
    for (let i = 0; i < slots; i++) {
      const y = 3 + i*6;
      b("#687994", 0, y - 2.5, 12, 29, 1, 1);
      if (i >= n) continue;
      b(i >= 8 ? ice : spectrum[i % 7], -5, y, 12, 14, 3.5, 2);
      b(cream, 10, y, 12, 3, 3, 2);
    }
    for (const x of [-11, 11]) b(ink, x, -1, 0, 6, 4, 16);
    b("#687994", 0, height + 1, 0, 34, 2, 23);
  },
  cooling(b, n, p) {
    const h = 15 + n*5, liquid = p.refreeze ? ice : blue;
    b(iron, 0, 4, 0, 25, 8, 20);
    b(liquid, 0, h/2 + 7, 0, 20, h, 16);
    b(p.refreeze ? cream : ice, -5, h/2 + 7, 8, 3, h - 6, 2);
    for (let i = 0; i < n; i++) b(cream, 6, 13 + i*5, 8, 5, 2, 2);
    for (const y of [8, h+6]) b(iron, 0, y, 0, 25, 4, 20);
    b(ink, 0, h+8, 0, 15, 2, 12);
    b(liquid, 15, 5, 0, 10, 5, 6);
    b(gold, 20, 5, 0, 3, 8, 9);
    if (p.poolloop) {
      b(ice, 16, 21, -2, 15, 4, 4);
      b(ice, 21, 14, -2, 5, 16, 4);
    }
    if (p.towers) for (const x of [-6, 6]) {
      b(cream, x, h + 13, 0, 8, 10, 9);
      b(red, x, h + 18, 0, 9, 3, 10);
    }
  },
  business(b, n, p) {
    const [, label, paint] = trades.filter(([id]) => p[id]).at(-1) || trades[0];
    b(iron, 0, 10, -3, 46, 20, 24);
    b(paint, 0, 10, 9, 41, 5, 2);
    b(ink, 0, 29, -8, 45, 29, 12);
    for (const x of [-21, 21]) b(cream, x, 32, 6, 4, 27, 4);
    b(cream, 0, 20, 5, 50, 4, 20);
    b(gold, -9, 25, 5, 11, 6, 9);
    b(ice, 7, 27, 5, 10, 10, 8);
    for (let i = -4; i <= 4; i++) {
      const c = i % 2 ? cream : paint;
      b(c, i*6, 44, -1, 6, 4, 25);
      b(c, i*6, 39, 11, 6, 7, 5);
    }
    b(ink, 0, 56, 0, 52, 21, 7);
    for (let i = 0; i < label.length; i++) {
      const glyph = letters[label[i]];
      for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (glyph[y] & (4 >> x))
        b(paint, (x - 1 + (i - (label.length-1)/2)*4)*3, 62-y*3, 4, 3, 3, 2);
    }
  },
  gridbot(b) {
    b(iron, 0, 6, 0, 12, 10, 9);
    b(gold, 0, 7, 4, 12, 7, 3);
    b(ink, 0, 7, 6, 6, 3, 1);
    b(green, 0, 7, 7, 4, 1, 1);
    b(gold, 0, 18, 0, 21, 14, 12);
    b(ink, 0, 18, 6, 17, 9, 3);
    for (const i of [-1, 1]) {
      b(iron, 12*i, 18, 0, 3, 7, 7);
      b(ice, 4*i, 18, 8, 3, 5, 1);
      b(gold, 9*i, 8, 0, 4, 6, 6);
      b(ink, 4*i, 1, 1, 6, 3, 11);
    }
    b(iron, 0, 28, 0, 2, 6, 2);
    b(red, 0, 32, 0, 5, 5, 5);
  },
  intern(b) {
    const skin = "#ffbf8d", hair = "#713d30";
    b(board, 0, 6, 0, 17, 12, 9);
    b(cream, 0, 7, 5, 5, 10, 1);
    b(red, 0, 8, 6, 2, 8, 1);
    b(skin, 0, 19, 0, 15, 14, 12);
    b(hair, 0, 26, 0, 17, 5, 13);
    b(hair, -5, 23, 5, 6, 5, 4);
    b(hair, 2, 28, -1, 10, 3, 10);
    for (const i of [-1, 1]) {
      b(skin, i*8, 17, 0, 3, 4, 3);
      b(ink, i*3.5, 19, 6, 2, 3, 2);
    }
    b("#ac5448", 0, 15, 6, 4, 1, 1);
    b("#b66731", 7, 7, 7, 10, 13, 2);
    b(cream, 7, 7, 8, 8, 10, 1);
    b(iron, 7, 12, 9, 5, 2, 1);
    for (const y of [5, 8]) b(blue, 7, y, 9, 6, 1, 1);
    b(skin, 11, 5, 9, 4, 5, 2);
  },
  crates(b, n, p) {
    const parcel = (x, y) => {
      b("#bb6934", x, y, 0, 20, 16, 17);
      b("#e1914d", x, y + 6, 0, 21, 4, 18);
      b(gold, x, y, 0, 5, 16.5, 18.5);
      b(cream, x + 6, y - 2, 9, 6, 5, 1);
      b(ink, x + 6, y - 2, 10, 4, 1.5, 1);
    };
    if (!p.factory) parcel(0, 0);
    else { parcel(-11, 0); parcel(11, 0); parcel(0, 17); }
  },
};

export function drawEquipment(renderer, canvas, key, owned = projects()) {
  const ids = equipmentGroups[key], boxes = [];
  const n = ids.filter(id => owned[id]).length;
  equipment[key]((...box) => boxes.push(box), Math.max(1, n), owned);

  const booth = key === "business";
  const view = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(
    booth ? .14 : .27, booth ? -.18 : -.39, key === "ram" ? .39 : key === "tabs" ? -.14 : 0));
  const mesh = blocks(boxes, enamel, view);
  mesh.computeBoundingBox();
  const center = mesh.boundingBox.getCenter(new THREE.Vector3());
  const size = mesh.boundingBox.getSize(new THREE.Vector3());
  const half = Math.max(size.x, size.y) * .55;
  const camera = new THREE.OrthographicCamera(-half, half, half, -half, 1, 300);
  camera.position.copy(center);
  camera.position.z += 150;

  const scene = new THREE.Scene();
  const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.45);
  keyLight.position.set(-3, 5, 5);
  scene.add(mesh, keyLight, new THREE.HemisphereLight(0xffffff, 0xb1c0e4, 1.75));

  try {
    drawModelIcon(renderer, canvas, scene, camera);
  } finally {
    mesh.dispose(); // The geometry and material are shared with the territory.
  }
}
