// Grandpa's card is the first thing the laptop eats. Borrow the exact model
// the printers will copy later, and keep the card in world space as it slides in.
import * as THREE from "../vendor/three.module.min.js";

function halo() {
  const cv = document.createElement("canvas");
  cv.width = 320; cv.height = 384;
  const c = cv.getContext("2d");
  c.beginPath();
  c.roundRect(61, 57, 198, 270, 13);
  c.shadowColor = "#ff9a00";
  c.strokeStyle = "#ffbc16";
  for (const blur of [26, 13]) {
    c.shadowBlur = blur;
    c.lineWidth = 15;
    c.stroke();
  }
  c.shadowBlur = 0;
  c.strokeStyle = "#fffadc";
  c.lineWidth = 7;
  c.stroke();
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(cv.width / 256, cv.height / 256),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
}

export function makeRookie(scene, camera, canvas, hero, printGeometry, onFeed, calm) {
  const card = new THREE.Group();
  card.scale.setScalar(2.12);
  const home = new THREE.Vector3(3.45, 1.21, 1.2);
  const rest = new THREE.Euler(-.44, .12, -.11);
  // The lid leans back at .24 radians. Clip the leading edge at the glass,
  // so the card is swallowed without shrinking it or sticking out the back.
  const normal = new THREE.Vector3(0, Math.sin(.24), Math.cos(.24));
  const mouth = new THREE.Vector3(0, .84, -.785);
  const clip = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, mouth);
  const start = new THREE.Vector3(), turn = new THREE.Euler(), p = new THREE.Vector3();
  let state = "done", glow, held = false, feeding = false, elapsed = 0;

  function build() {
    glow = halo();
    glow.position.z = -.13;
    const map = new THREE.CanvasTexture(Art.make("card", 0, 64));
    map.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map, alphaTest: .5, clippingPlanes: [clip] }));
    face.castShadow = true;
    card.add(face, glow);
    scene.add(card);
    printGeometry("card").then(geometry => {
      if (!geometry || feeding) return;
      face.material.dispose();
      map.dispose();
      face.geometry.dispose();
      face.geometry = geometry;
      face.material = new THREE.MeshLambertMaterial({ vertexColors: true, clippingPlanes: [clip] });
    });
  }
  function cancel() {
    if (feeding) return;
    held = false;
    card.position.copy(home);
    card.rotation.copy(rest);
    hero.gape(0);
  }
  function set(next) {
    if (next === state) return;
    state = next;
    if (next === "waiting" && !glow) build();
    card.visible = next === "waiting";
    feeding = false;
    cancel();
  }
  function project(at) {
    const r = canvas.getBoundingClientRect();
    p.copy(at).project(camera);
    return { x: r.left + (p.x + 1) * .5 * r.width, y: r.top + (1 - p.y) * .5 * r.height };
  }
  function point() {
    if (!card.visible || held || feeding) return null;
    const c = project(card.position);
    c.h = canvas.clientHeight * camera.projectionMatrix.elements[5] * card.scale.y
      / (2 * camera.position.distanceTo(card.position));
    return c;
  }
  function hit(x, y) {
    const c = point();
    return !!c && Math.abs(x - c.x) <= Math.max(24, c.h * .44 + 5)
      && Math.abs(y - c.y) <= Math.max(24, c.h * .55 + 5);
  }
  function drag(x, y) {
    if (!card.visible || feeding) return;
    if (!held) hero.gape(1);
    held = true;
    const r = canvas.getBoundingClientRect();
    // Keep the card between the player and the laptop even over the screen.
    p.set(0, 1.4, 2.6).project(camera);
    p.x = 2 * (x - r.left) / r.width - 1;
    p.y = 1 - 2 * (y - r.top) / r.height;
    card.position.copy(p.unproject(camera));
    card.position.y = Math.max(1.2, card.position.y);
    card.rotation.set(-.38, .17, .08);
  }
  function feed() {
    if (!card.visible || feeding) return false;
    held = false;
    feeding = true;
    elapsed = 0;
    start.copy(card.position);
    turn.copy(card.rotation);
    hero.gape(1);
    return true;
  }
  function tick(dt, clock) {
    if (!card.visible) return;
    glow.material.opacity = calm ? 1 : .86 + .14 * Math.sin(clock * 4);
    if (!feeding) return;
    elapsed += dt;
    const t = Math.min(1, elapsed / (calm ? .12 : .75));
    glow.material.opacity *= Math.max(0, 1 - 4 * t);
    if (!calm) {
      const arc = THREE.MathUtils.smoothstep(t, 0, .6);
      const slide = THREE.MathUtils.smoothstep(t, .55, 1);
      p.copy(mouth).addScaledVector(normal, 1.1 - 2.25 * slide);
      card.position.lerpVectors(start, p, arc);
      card.position.y += .78 * Math.sin(arc * Math.PI);
      card.rotation.set(THREE.MathUtils.lerp(turn.x, -Math.PI / 2 - .24, arc),
        turn.y * (1 - arc), turn.z * (1 - arc));
      if (elapsed >= .41 && elapsed - dt < .41) hero.gulp(.2);
    }
    if (t === 1) {
      card.visible = false;
      hero.gape(0);
      onFeed();
    }
  }
  return {
    set, tick, hit, drag, cancel, feed,
    get active() { return state !== "done"; },
    get waiting() { return state === "waiting"; },
    point,
    laptopPoint: () => project(p.set(0, 1.31, -.90)),
  };
}
