// The belt, reveal and viewer borrow the same immutable variants. A finish
// changes the edge paint and adds cut facets to the actual mesh, in one draw.
import * as THREE from "../vendor/three.module.min.js";

const variants = new WeakMap();
const { clamp, smoothstep } = THREE.MathUtils;
const tau = 2 * Math.PI;
const palette = (...colors) => colors.map(c => new THREE.Color(c));
const gold = palette(0x381303, 0xa54804, 0xf99800, 0xffcc2c, 0xfff5ac);
const frost = palette(0x152959, 0x3275be, 0x77ccfa, 0xc1f2ff, 0xf6ffff);
const charge = palette(0x07082b, 0x20166e, 0x2635a1, 0x007f97, 0x24fff4);
const rainbow = palette(0xff0069, 0xff5600, 0xffdb00, 0x00ff73, 0x00dcff, 0x4433ff, 0xbd00ff);

// Keep the contrast in tiny labels and silhouettes while replacing the
// object's palette. The endpoints are its deepest shadow and finest highlight.
function ramp(color, tones, value) {
  const t = clamp(value, 0, 1) * (tones.length - 1);
  const j = Math.min(tones.length - 2, Math.floor(t));
  return color.copy(tones[j]).lerp(tones[j + 1], t - j);
}

// The support vertex in each direction gives us a physical attachment point,
// even on irregular silhouettes like the bonsai or the vault's swinging door.
function mount(position, dx, dy, angle, tilt = 0) {
  const front = dx > 0 ? .14 : .38; // The camera sees more of the right side.
  let best = -Infinity, at = 0;
  for (let i = 0; i < position.count; i++) {
    const score = dx * position.getX(i) + dy * position.getY(i) + front * position.getZ(i);
    if (score > best) { best = score; at = i; }
  }
  const origin = new THREE.Vector3().fromBufferAttribute(position, at);
  const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, .15, angle));
  return (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(rotation).add(origin);
}

function star(face, at, r) {
  // Four long points, each cut into a bright ridge and a shaded facet.
  const top = at(0, 0, r * .58), back = at(0, 0, -r * .43);
  const rim = Array.from({ length: 8 }, (_, i) => {
    const a = i * tau / 8, l = r * (i % 2 ? .34 : 1);
    return at(.82 * l * Math.cos(a), l * Math.sin(a), .006);
  });
  const foil = [0xffb423, 0xffffcb, 0xffdf58, 0xfff9a1, 0xff9814, 0xffc934, 0xff8711, 0xffdf58];
  rim.forEach((v, i) => {
    const next = rim[(i + 1) % 8];
    face(foil[i], v, next, top);
    face(i % 2 ? 0xffac1b : 0xca6212, next, v, back);
  });
}

function crown(face, at) {
  // A raised gold band and three solid, separately cut points.
  const rim = (y, w, d) => [at(w,y,d), at(w,y,-d), at(-w,y,-d), at(-w,y,d)];
  const foot = rim(-.04, .12, .064), lip = rim(-.01, .133, .075), head = rim(.047, .124, .06);
  face(0xb75403, ...foot.slice().reverse());
  face(0xffdf39, ...head);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face(0xffac0c, foot[i], foot[j], lip[j], lip[i]);
    face(i % 2 ? 0xffe13c : 0xe78a00, lip[i], lip[j], head[j], head[i]);
  }
  for (let i = -1; i <= 1; i++) {
    const crest = at(i * .174, i ? .165 : .227, 0);
    const a = i * .083 - .059, b = i * .083 + .059;
    const base = [at(b,.021,.056), at(b,.021,-.056), at(a,.021,-.056), at(a,.021,.056)];
    const ridge = at(i * .083, .026, .076);
    face(0x944607, ...base.slice().reverse());
    face(0xc86a04, base[0], base[1], crest);
    face(0xffad14, base[1], base[2], crest);
    face(0xffce33, base[2], base[3], crest);
    face(0xfff599, base[3], ridge, crest);
    face(0xffba08, ridge, base[0], crest);
    face(0xf18b00, base[0], ridge, base[3]);
  }
  // Ruby clasp on the band.
  const ruby = [at(.041,.025,.065), at(0,.08,.059), at(-.041,.025,.065), at(0,-.024,.068)];
  const tip = at(0,.025,.104);
  for (let i = 0; i < 4; i++) face([0xff4853,0xffa580,0xd40832,0x970326][i], ruby[i], ruby[(i + 1) % 4], tip);
}

function crystal(face, at, h, r, lean) {
  const point = (x, y, z) => at(x + lean * y, y, z + .16 * y);
  const tip = point(0, h, 0);
  const ring = (y, radius) => Array.from({ length: 6 }, (_, i) => {
    const a = i * tau / 6 + .24;
    return point(radius * Math.cos(a), y, -radius * Math.sin(a));
  });
  const root = ring(-.024, .72 * r), cut = ring(h * .69, r);
  const ice = [0x65caff, 0x408cc5, 0xb6ffff, 0x27b6ef, 0xe5ffff, 0x69eaff];
  face(0x4e9fcf, ...root.slice().reverse());
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    face(ice[i], root[i], root[j], cut[j], cut[i]);
    face(i % 2 ? 0xaef5ff : 0xffffff, cut[i], cut[j], tip);
  }
}

function bolt(face, at, size) {
  // The arc has a bright core with a strip of cyan and a dark outline.
  const outline = [[-.19,-.18], [.38,.58], [.06,.5], [.24,1], [-.36,.23], [-.065,.31]];
  const ring = (s, z) => outline.map(([x,y]) => at(size * (x * s + .1) * 1.33, size * ((y - .41) * s + .41), size * z));
  const rim = ring(1, 0), glow = ring(.88, .055), front = ring(.68, .125), back = ring(.8, -.12);
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    face(0x231787, rim[i], rim[j], glow[j], glow[i]);
    face(i % 2 ? 0x00ceff : 0x04ffbe, glow[i], glow[j], front[j], front[i]);
    face(0x116dff, rim[j], rim[i], back[i], back[j]);
  }
  for (const [i, j, k] of [[0,1,5], [1,2,5], [2,3,4], [2,4,5]]) {
    face(i % 2 ? 0x34ffd3 : 0xcffff9, front[i], front[j], front[k]);
    face(0x00ffc8, back[k], back[j], back[i]);
  }
}

function gem(face, at, r, phase) {
  // A brilliant cut with a broad table, eight-sided girdle and pointed base.
  const ring = (k, y, offset) => Array.from({ length: 8 }, (_, i) => {
    const a = (i + offset) * tau / 8;
    return at(k * r * Math.cos(a), y * r, -k * r * Math.sin(a));
  });
  const girdle = ring(1, .45, 0), table = ring(.66, .94, .5), point = at(0, -.68 * r, 0);
  const tint = n => rainbow[(phase + n) % rainbow.length];
  const center = at(0, r, 0);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    face(tint(i), girdle[i], girdle[j], table[i]);
    face(i === 4 ? 0xffffff : tint(i + 3), table[i], girdle[j], table[j]);
    face(tint(i + 2), girdle[j], girdle[i], point);
    face(i % 3 ? 0xffeaff : tint(i), table[i], table[j], center);
  }
}

const styles = {
  gilded(face, p) {
    crown(face, mount(p, 1, .85, -.27));
    star(face, mount(p, -1, -.64, .2), .135);
  },
  frosted(face, p) {
    const cluster = mount(p, -.9, 1, .29);
    crystal(face, cluster, .178, .057, -.65);
    crystal(face, cluster, .278, .067, .04);
    crystal(face, cluster, .172, .059, .76);
    const icicles = mount(p, -1, -.70, Math.PI - .16);
    crystal(face, icicles, .142, .047, .46);
    crystal(face, icicles, .093, .04, -.51);
  },
  charged(face, p) {
    bolt(face, mount(p, 1, .6, -.06, .14), .326);
    bolt(face, mount(p, -1, -.5, Math.PI - .17), .219);
  },
  prismatic(face, p) {
    gem(face, mount(p, 1, .87, -.2, -.08), .19, 2);
    gem(face, mount(p, -1, -.8, .28), .121, 4);
  },
};

function decorate(geo, id) {
  const { position, normal, color, uv } = geo.attributes;
  const points = [], normals = [], paints = [], triangles = [];
  // Keep a flat normal per new facet and one index buffer for the whole print.
  function face(tint, ...vertices) {
    const [a, b, c] = vertices;
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    const first = position.count + points.length;
    const paint = tint.isColor ? tint : new THREE.Color(tint);
    for (const v of vertices) {
      points.push(v); normals.push(n); paints.push(paint);
    }
    for (let i = 2; i < vertices.length; i++) triangles.push(first, first + i - 1, first + i);
  }
  styles[id](face, position);

  const length = position.count + points.length;
  const pos = new THREE.BufferAttribute(new Float32Array(length * 3), 3);
  const norm = new THREE.BufferAttribute(new Float32Array(length * 3), 3);
  const rgb = new THREE.BufferAttribute(new Uint16Array(length * 3), 3, true);
  const coords = new THREE.BufferAttribute(new Float32Array(length * 2), 2);
  const paint = new THREE.Color(), tint = new THREE.Color();

  // Emphasize bevels and exposed sides. Front labels and portrait detail stay
  // readable. Interpolate in linear light, the same space as the baked paint.
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
    pos.setXYZ(i, x, y, z);
    norm.setXYZ(i, nx, ny, nz);
    coords.setXY(i, uv ? uv.getX(i) : .5 + x, uv ? uv.getY(i) : .5 + y);
    paint.fromBufferAttribute(color, i);
    const value = Math.sqrt(.25 * paint.r + .60 * paint.g + .15 * paint.b);
    const edge = 1 - smoothstep(Math.abs(nz), .7, .98);
    const bevel = edge * smoothstep(Math.abs(nz), .06, .45) * smoothstep(value, .02, .42);
    const focus = (1 - .55 * edge) * (1 - smoothstep(Math.max(Math.abs(x), Math.abs(y)), .16, .43));
    if (id === "gilded") {
      ramp(tint, gold, .93 * value + .1 * edge + .15 * bevel + .095 * (ny - nx));
      paint.lerp(tint, .9 + .09 * edge - .35 * focus);
    } else if (id === "frosted") {
      ramp(tint, frost, .085 + .82 * value + .085 * edge + .17 * Math.max(0, ny));
      paint.lerp(tint, .84 + .14 * edge - .34 * focus);
    } else if (id === "charged") {
      ramp(tint, charge, value * .95 + .02 * edge + .56 * bevel + .35 * Math.max(0, ny));
      paint.lerp(tint, .87 + .13 * edge - .38 * focus);
    } else {
      const hue = THREE.MathUtils.euclideanModulo((.66 * x + .54 * y + .16 * z + .87) * rainbow.length, rainbow.length);
      const j = Math.floor(hue);
      tint.copy(rainbow[j]).lerp(rainbow[(j + 1) % rainbow.length], hue - j).multiplyScalar(.05 + value * 1.35 + .24 * bevel);
      paint.lerp(tint, .77 + .2 * edge - .32 * focus);
    }
    rgb.setXYZ(i, Math.min(1, paint.r), Math.min(1, paint.g), Math.min(1, paint.b));
  }
  for (let i = 0; i < points.length; i++) {
    const j = position.count + i, p = points[i], n = normals[i], c = paints[i];
    pos.setXYZ(j, p.x, p.y, p.z);
    norm.setXYZ(j, n.x, n.y, n.z);
    rgb.setXYZ(j, c.r, c.g, c.b);
    // The print's own foil and stains stop at the body. Keep the crown,
    // crystals, bolts and jewels legible even on a flipped gold print.
    coords.setXY(j, -1, -1);
  }
  const base = geo.index?.count ?? position.count;
  const indices = length <= 65535 ? new Uint16Array(base + triangles.length) : new Uint32Array(base + triangles.length);
  if (geo.index) indices.set(geo.index.array);
  else for (let i = 0; i < base; i++) indices[i] = i;
  indices.set(triangles, base);
  const print = new THREE.BufferGeometry();
  print.name = geo.name;
  print.userData.coreCount = position.count;
  print.setIndex(new THREE.BufferAttribute(indices, 1));
  print.setAttribute("position", pos);
  print.setAttribute("normal", norm);
  print.setAttribute("color", rgb);
  print.setAttribute("uv", coords);
  // Reframe once for the conveyor and buyers. Preserve the art's original UVs.
  const box = new THREE.Box3().setFromBufferAttribute(pos);
  const center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const k = 1 / Math.max(size.x, size.y, size.z);
  for (let i = 0; i < length; i++) {
    pos.setXYZ(i, (pos.getX(i) - center.x) * k, (pos.getY(i) - center.y) * k, (pos.getZ(i) - center.z) * k);
  }
  print.boundingBox = box.translate(center.negate());
  box.min.multiplyScalar(k);
  box.max.multiplyScalar(k);
  return print;
}

export function finishGeometry(geo, id) {
  if (!geo || !Object.hasOwn(styles, id)) return geo;
  if (!variants.has(geo)) variants.set(geo, new Map());
  const byStyle = variants.get(geo);
  if (!byStyle.has(id)) byStyle.set(id, decorate(geo, id));
  return byStyle.get(id);
}
