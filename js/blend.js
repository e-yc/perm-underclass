// A matched pair leaves the floor for a moment, then loads into the winning CRT.
// The line's orthographic scene is in CSS pixels, y up. Work in that space so the
// miniatures stay legible even with seven computers on a narrow phone.
import * as THREE from "../vendor/three.module.min.js";
import { dressPrint } from "./miniatures.js";
import { makePrintSurface } from "./print-surface.js";
import { makeParticles } from "./finish-particles.js";
import { orbit, fusionMotion } from "./fusion-motion.js";
import { makeFusionFX } from "./fusion-fx.js";

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const CREAM = 0xfff6bc, WHITE = 0xffffff, INK = 0x242030;
const PICKUP = .4;

// A soft pool of light behind the objects keeps the silhouettes readable over
// both a bright diorama and the dark globe. Paint it just once.
function lightPool() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(.38, "#ffffffc0");
  gradient.addColorStop(.7, "#ffffff45");
  gradient.addColorStop(1, "#ffffff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
}

// One reusable plaque in the same coordinate system as the monitor. The
// headline and details have independent width budgets for long print names.
const WIDTH = 230, HEIGHT = 64;
function plaque() {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * 2;
  canvas.height = HEIGHT * 2;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  mesh.renderOrder = 10;
  function write({ name, rarity, color = "#ffcb64", modifier, finishColor = "#ffe1a2", value }) {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.beginPath();
    ctx.roundRect(0, 0, WIDTH, HEIGHT, 8);
    ctx.fillStyle = "#15171a";
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(2, 2, WIDTH - 4, 34, [6, 6, 0, 0]);
    ctx.fillStyle = "#fbfaf4";
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = "#15171a";
    ctx.font = '800 26px "Big Shoulders", sans-serif';
    ctx.fillText(name, WIDTH / 2, 29, WIDTH - 22);
    ctx.font = '700 13px "Instrument Sans", sans-serif';
    const row = [[rarity?.toUpperCase(), color], [modifier, finishColor], [value, "#36d483"]].filter(([text]) => text);
    if (row.length) {
      const widths = row.map(([text]) => ctx.measureText(text).width);
      const total = widths.reduce((a, b) => a + b) + 16 * (row.length - 1);
      ctx.save();
      ctx.translate(WIDTH / 2, 0);
      ctx.scale(Math.min(1, (WIDTH - 18) / total), 1);
      let x = -total / 2;
      row.forEach(([text, ink], i) => {
        ctx.fillStyle = ink;
        ctx.fillText(text, x + widths[i] / 2, 55);
        x += widths[i] + 16;
        if (i < row.length - 1) {
          ctx.fillStyle = "#616776";
          ctx.fillRect(x - 9, 45, 1.5, 11);
        }
      });
      ctx.restore();
    }
    map.needsUpdate = true;
  }
  return { mesh, write };
}

export function makeBlend(scene, models, picture) {
  const stage = new THREE.Group();
  stage.position.z = 1200;
  stage.visible = false;
  scene.add(stage);

  const viewport = document.getElementById("scene");
  const halo = lightPool(), label = plaque();
  const plane = new THREE.PlaneGeometry();
  // Each participant has its own finish uniforms. Their particle fields
  // follow the model's position and size but stay upright during its spin.
  function miniature() {
    const group = new THREE.Group();
    const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
    paint.color.setScalar(1.36);
    const surface = makePrintSurface(paint);
    let particles;
    function dress(art, finish = typeof Recipes === "undefined" ? undefined : Recipes.profile(art)?.finish.id) {
      if (dressPrint(group, paint, models, art, false, finish)) {
        surface.set(finish);
        if (finish) particles = makeParticles(group.children[0], finish);
        if (particles) stage.add(particles.mesh);
      } else {
        // The model pack can still be downloading at pickup or at impact.
        group.clear();
        group.add(new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: picture(art), alphaTest: .4 })));
      }
    }
    function update(t) {
      surface.update(t);
      if (!particles) return;
      const { mesh } = particles;
      mesh.visible = group.scale.x > 0;
      if (!mesh.visible) return;
      mesh.position.copy(group.position);
      mesh.scale.copy(group.scale);
      particles.update(t);
    }
    function clear() {
      particles?.dispose();
      particles = null;
      surface.set(undefined);
      if (group.children[0]?.geometry === plane) {
        group.children[0].material.dispose();
        group.clear();
      }
    }
    return { group, dress, update, clear };
  }
  const incoming = miniature(), partner = miniature(), product = miniature();
  const result = product.group;
  stage.add(halo, incoming.group, partner.group, result, label.mesh);

  const fx = makeFusionFX();
  stage.add(fx.mesh);
  // The target brackets and stream follow the moving monitor.
  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 24);
  const transform = new THREE.Object3D(), tint = new THREE.Color();
  bits.setColorAt(0, tint);
  bits.frustumCulled = false;
  stage.add(bits);
  function block(x, y, z, w, h, color, angle = 0) {
    if (w < .25 || h < .25) return;
    transform.position.set(x, y, z);
    transform.scale.set(w, h, 1);
    transform.rotation.z = angle;
    transform.updateMatrix();
    bits.setMatrixAt(bits.count, transform.matrix);
    bits.setColorAt(bits.count++, tint.set(color));
  }
  let time, from, size, match, revealed, motion, join, leave, land;
  function stop() {
    stage.visible = false;
    incoming.clear();
    partner.clear();
    product.clear();
  }
  function start(next, pos, diameter) {
    stop();
    match = next;
    motion = fusionMotion(match.quality);
    join = PICKUP + motion.orbit;
    leave = join + Math.max(1.6, motion.linger);
    land = leave + .48;
    halo.material.color.set(motion.colors[0]);
    partner.dress(match.partner);
    incoming.dress(match.source);
    from = pos;
    size = diameter;
    time = 0;
    revealed = false;
    stage.visible = false;
  }

  function draw(x, y, u, screen) {
    const t = time, rise = smoothstep(t, 0, PICKUP), age = t - join;
    const drop = smoothstep(t, leave, land), open = rise * (1 - drop);
    const pop = smoothstep(age, 0, .24), hit = Math.sin(Math.PI * smoothstep(age, -.07, .32));
    const width = viewport?.clientWidth || Infinity;
    // Even the first PC on a phone gets a centred, full-size label. Keep
    // the stream and final approach anchored to its actual screen.
    const font = Math.min((width - 12) / WIDTH, clamp(u, 1, 1.08));
    const edge = Math.max(124 * u, WIDTH * font / 2) + 6;
    const cx = clamp(x, edge, width - edge);
    const base = y + screen + 11 * u;
    const cy = base + HEIGHT * font + 63 * u;
    const rx = 80 * u, ry = 49 * u;
    const accent = motion.colors[1];
    halo.position.set(lerp(cx, x, drop), lerp(cy, y, drop), -125);
    halo.scale.set((355 - 96 * pop + 80 * hit) * u * open, (246 + 56 * hit) * u * open, 1);
    bits.count = 0;
    fx.mesh.position.set(cx, cy, -84);
    fx.draw(motion, t - PICKUP, revealed ? 115 * u : rx, revealed ? 65 * u : ry);

    // Mark the exact destination. Reverse the stream after the collision.
    const lit = smoothstep(t, 0, .18);
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
      const bx = x + dx * (screen * .82 + 2), by = y + dy * (screen * .62 + 2);
      const len = lit * clamp(screen * .32, 5, 11);
      block(bx - dx * (len - 3) / 2, by, -10, len, 3, accent);
      block(bx, by - dy * len / 2, -10, 3, len, accent);
    }
    for (let i = 0; i < 12; i++) {
      const f = 1 - (i / 12 + Math.abs(age)) % 1;
      const r = (2 + i % 3) * open;
      block(lerp(x, cx, f) + Math.sin(i * 5 + t * 7) * 5 * u, lerp(y + screen * .65, cy, f),
        -100, r, r * 1.6, i % 3 ? accent : WHITE);
    }

    partner.group.visible = incoming.group.visible = !revealed;
    if (!revealed) {
      const p = orbit(t - PICKUP, motion);
      for (const sign of [1, -1]) {
        // The partner comes out of the CRT and the incoming print leaves
        // the release point. Both initially face the player.
        const left = sign === 1, entry = left ? partner : incoming, obj = entry.group;
        const k = left ? smoothstep(t, .05, PICKUP) : rise;
        const arc = left ? 12 : clamp(.24 * Math.abs(x - from.x), 24, 76);
        const ox = lerp(left ? x : from.x, cx + sign * p.x * rx, k);
        const oy = lerp(left ? y : from.y, cy + sign * p.y * ry, k) + arc * u * Math.sin(k * Math.PI);
        const depth = sign * p.z;
        obj.position.set(ox, oy, depth * 52 * u);
        obj.rotation.set(.15 + .12 * depth, sign * (.27 + .28 * (1 - k)) + .23 * depth,
          sign * (.1 + .3 * (1 - k) - .26 * Math.sin(p.angle)));
        obj.scale.setScalar(lerp(left ? screen * .6 : size, 69 * u * (1 + .15 * depth), k) * p.scale);
        entry.update(t);
      }
      const plus = 20 * u * smoothstep(t, .2, PICKUP) * (1 - smoothstep(t, join - .54, join - .28));
      if (plus > 0) for (const [z, edge, c] of [[55, 4, INK], [56, 0, CREAM]]) {
        block(cx, cy, z, plus + edge, plus * .3 + edge, c);
        block(cx, cy, z, plus * .3 + edge, plus + edge, c);
      }
    }

    // A single impact. Present the finished object and price together, then
    // fold the plaque away as the object dives into the highlighted monitor.
    result.visible = revealed;
    label.mesh.visible = revealed && !!match.name && drop < .25;
    if (revealed) {
      const swing = Math.sin(Math.PI * drop), settle = Math.sin(Math.PI * pop);
      const hover = 2.5 * Math.sin(age * 4);
      result.position.set(lerp(cx, x, drop) + 16 * swing * u, lerp(cy + hover * u, y, drop) + 7 * swing * u, 20);
      result.rotation.set(.15 + .32 * swing, -.94 + .52 * pop + .38 * age, .19 * (1 - pop) - .12 * swing);
      result.scale.setScalar(lerp((100 * pop + 18 * settle) * u, screen * .76, drop));
      product.update(age);
      label.mesh.position.set(Math.round(cx), Math.round(base + HEIGHT * font / 2 - 7 * (1 - pop + drop)), 120);
      label.mesh.scale.set(WIDTH * font, HEIGHT * font, 1);
      label.mesh.material.opacity = (.82 + .18 * pop) * (1 - smoothstep(t, leave - .06, leave + .13));
    }
    bits.instanceMatrix.needsUpdate = bits.instanceColor.needsUpdate = true;
  }

  function step(dt, monitor, scale, height) {
    time += dt;
    if (time >= join && !revealed) {
      // The print pack may have arrived while the two sources were in orbit.
      partner.clear();
      incoming.clear();
      product.dress(match.product, match.finish);
      if (match.name) label.write(match);
      revealed = true;
      match.chime?.();
    }
    const screen = 20.6 * scale;
    const room = height - monitor.y - screen - HEIGHT - 12;
    draw(monitor.x, monitor.y, clamp(Math.min(scale, room / 173), .76, 1.16), screen);
    stage.visible = true;
    return smoothstep(time, .32, land);
  }
  return { start, step, stop };
}
