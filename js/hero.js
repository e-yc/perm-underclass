// ---------- your laptop ----------
// It starts on the desk where everything started. At the first expansion it jumps down onto the floor
// (the line), and from then on it is fed there. (There are two of these models, one on the desk in the
// world and one on the line; only one is ever showing, so it is one laptop.)
// Its screen is the AI's face: it chomps when you click, watches the cursor, and shows what it
// currently needs (water, power, GPUs, room). While you are carrying food about, its face is just a
// pair of eyes, watching it.
// It also has a few party tricks for when you keep clicking it: it jumps, its hinge creaks, it
// wriggles, its fan spins up, its screen dims.

export function makeLaptop(THREE) {
  const group = new THREE.Group(); // origin: centre of the base, resting on the desk; the screen faces +z
  const body = new THREE.Group();  // squash and bounce are applied here
  group.add(body);

  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const part = (parent, w, h, d, color, x, y, z) => {
    const m = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color }));
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
  };
  part(body, 3.4, 0.2, 2.3, "#c2c4c8", 0, 0.1, 0);        // deck
  part(body, 2.9, 0.03, 1.15, "#3a3934", 0, 0.21, -0.3);  // keyboard
  part(body, 1.0, 0.02, 0.55, "#9a9ca1", 0, 0.205, 0.72); // trackpad
  const lid = new THREE.Group();                           // hinged along the back edge
  lid.position.set(0, 0.2, -1.1);
  lid.rotation.x = -0.24;
  body.add(lid);
  part(lid, 3.4, 2.25, 0.12, "#8f9196", 0, 1.125, 0);

  // ----- the face -----
  const W = 320, H = 204;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.06, 1.95), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(0, 1.125, 0.065);
  lid.add(screen);

  const LOOKS = { // [screen, features]
    idle: ["#15140f", "#ffb347"], want: ["#15140f", "#ffb347"], cramped: ["#15140f", "#ffb347"], thirsty: ["#1b1510", "#ffb347"],
    hot: ["#3d0e08", "#ff6a45"], dim: ["#0d0d0b", "#6f5d3c"], surge: ["#ffd54a", "#16150f"], final: ["#15140f", "#ffffff"],
    hungry: ["#15140f", "#ffb347"], // it has eaten nothing yet
  };
  let mood = "idle", chomp = 0, blink = 0, nextBlink = 2, lookX = 0, lookY = 0, kick = 0, t = 0, sig = "";
  let trick = "", trickT = 9, dimmed = false, agape = 0;
  const blinkOn = () => Math.sin(t * 6) > -0.35;

  const rr = (x, y, w, h, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); ctx.fill(); };
  const line = (pts, width) => { ctx.lineWidth = width; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
  function eye(cx, cy, kind, side) {
    if (kind === "happy") line([[cx - 18, cy + 10], [cx, cy - 12], [cx + 18, cy + 10]], 10);
    else if (kind === "squint") line([[cx - 14 * side, cy - 17], [cx + 13 * side, cy], [cx - 14 * side, cy + 17]], 10);
    else if (kind === "shut") rr(cx - 20, cy - 4, 40, 9, 4);
    else if (kind === "sleepy") rr(cx - 18, cy + 2, 36, 22, 6);
    else if (kind === "cash") { ctx.font = "bold 66px ui-monospace, Menlo, monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("$", cx, cy + 4); }
    else if (kind === "wide") {
      rr(cx - 22, cy - 31, 44, 62, 12);
      const f = ctx.fillStyle; ctx.fillStyle = LOOKS[mood][0]; rr(cx + 3, cy - 21, 11, 11, 3); ctx.fillStyle = f;
    } else rr(cx - 17, cy - 25, 34, 50, 9);
  }
  function need(x, y) { // a small blinking icon for what it wants
    if (mood === "hot" || mood === "thirsty") { // water
      ctx.fillStyle = "#58b4ff";
      ctx.beginPath(); ctx.moveTo(x, y - 20);
      ctx.bezierCurveTo(x + 18, y, x + 13, y + 17, x, y + 17);
      ctx.bezierCurveTo(x - 13, y + 17, x - 18, y, x, y - 20);
      ctx.fill();
    } else if (mood === "dim") { // power
      ctx.fillStyle = "#ffd54a";
      ctx.beginPath();
      [[5, -20], [-11, 3], [-1, 3], [-6, 20], [11, -4], [1, -4]].forEach(([dx, dy], i) => (i ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy)));
      ctx.fill();
    } else if (mood === "want") { // a GPU
      rr(x - 12, y - 12, 24, 24, 3);
      for (let i = -1; i <= 1; i++) { ctx.fillRect(x - 18, y + i * 8 - 2, 5, 4); ctx.fillRect(x + 13, y + i * 8 - 2, 5, 4); }
    } else if (mood === "hungry") { // something to eat: a book
      rr(x - 13, y - 15, 26, 30, 3);
      const f = ctx.fillStyle;
      ctx.fillStyle = LOOKS[mood][0];
      ctx.fillRect(x - 7, y - 8, 14, 3); ctx.fillRect(x - 7, y - 1, 14, 3);
      ctx.fillStyle = f;
    } else if (mood === "cramped") { // room
      line([[x - 18, y], [x + 18, y]], 6);
      line([[x - 10, y - 9], [x - 19, y], [x - 10, y + 9]], 6);
      line([[x + 10, y - 9], [x + 19, y], [x + 10, y + 9]], 6);
    }
  }
  function draw() {
    const real = mood;
    if (dimmed) mood = "dim"; // the "low battery" joke
    const [bg, fg] = LOOKS[mood];
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = ctx.strokeStyle = fg;
    ctx.lineCap = ctx.lineJoin = "round";
    const ox = lookX * 13, oy = lookY * 8, eating = chomp > 0.05, watching = !eating && agape > 0.04;
    if (watching) { // food is being carried about: nothing but a pair of eyes, following it
      for (const side of [-1, 1]) {
        const ex = W / 2 + side * 46 + lookX * 10, ey = H / 2 + lookY * 6;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.ellipse(ex, ey, 38, 56, 0, 0, 6.283); ctx.fill();
        ctx.fillStyle = "#16150f";
        ctx.beginPath(); ctx.ellipse(ex + lookX * 17, ey + lookY * 24, 18, 26, 0, 0, 6.283); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(ex + lookX * 17 - 6, ey + lookY * 24 - 9, 5, 0, 6.283); ctx.fill();
      }
      ctx.fillStyle = "rgba(0,0,0,0.11)"; // scanlines
      for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
      mood = real;
      tex.needsUpdate = true;
      return;
    }
    const kind = eating ? "happy" : blink > 0 ? "shut" : mood === "hot" || mood === "cramped" ? "squint"
      : mood === "dim" ? "sleepy" : mood === "surge" ? "cash" : mood === "want" || mood === "thirsty" || mood === "hungry" ? "wide" : "open";
    for (const side of [-1, 1]) eye(W / 2 + side * 62 + ox, 84 + oy, kind, side);
    const mx = W / 2 + ox * 0.6, my = 152 + oy * 0.6;
    if (eating) rr(mx - 22, my - 14, 44, 14 + 28 * Math.min(1, chomp), 10);
    else if (mood === "hungry") { ctx.beginPath(); ctx.ellipse(mx, my - 4, 15, 12, 0, 0, 6.283); ctx.fill(); }
    else if (mood === "hot") line([[mx - 32, my], [mx - 16, my - 8], [mx, my + 4], [mx + 16, my - 8], [mx + 32, my]], 8);
    else if (mood === "dim") rr(mx - 18, my - 4, 36, 8, 4);
    else if (mood === "cramped") rr(mx - 12, my - 4, 24, 8, 4);
    else if (mood === "surge") { ctx.beginPath(); ctx.arc(mx, my - 14, 36, 0, Math.PI); ctx.fill(); }
    else if (mood === "want" || mood === "thirsty") { ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(mx, my - 2, 11, 0, 6.283); ctx.stroke(); }
    else { ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(mx, my - 20, 30, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
    if (blinkOn()) need(W - 42, 40);
    ctx.fillStyle = "rgba(0,0,0,0.11)"; // scanlines
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    mood = real;
    tex.needsUpdate = true;
  }

  return {
    group,
    centre: new THREE.Vector3(0, 1.15, 0),        // middle of the screen, for where its eyes are
    anchor: new THREE.Vector3(-1.45, 0.12, -1.1), // where the charger cable leaves it
    setMood(m) { mood = LOOKS[m] ? m : "idle"; },
    poke() { kick = 1; chomp = 1; },                                        // a click from you
    act(name) { trick = name; trickT = 0; },                                // jump | creak | wiggle | fan | dim
    gulp(sec = 0.5) { kick = 1; chomp = 1 + sec * 5.5; },                   // mouth wide open for that long: something is going in
    gape(k) { agape = Math.max(0, Math.min(1, k)); },                       // food is being carried about (anything above 0): it watches it
    tick(dt, lx, ly) {
      t += dt;
      lookX += (lx - lookX) * Math.min(1, dt * 8);
      lookY += (ly - lookY) * Math.min(1, dt * 8);
      chomp = Math.max(0, chomp - dt * 5.5);
      kick = Math.max(0, kick - dt * 6);
      nextBlink -= dt;
      if (nextBlink <= 0) { blink = 0.13; nextBlink = 2.2 + Math.random() * 3; }
      blink = Math.max(0, blink - dt);
      const k = kick * kick; // squash on a click, then spring back
      body.scale.set(1 + 0.14 * k, 1 - 0.22 * k, 1 + 0.14 * k);
      trickT += dt;
      const u = trickT;
      body.position.y = trick === "jump" && u < 0.5 ? Math.sin((u / 0.5) * Math.PI) * 0.9 : 0;
      body.position.x = trick === "fan" && u < 0.8 ? Math.sin(u * 80) * 0.025 : 0;
      body.rotation.y = trick === "wiggle" && u < 0.7 ? Math.sin(u * 30) * 0.16 * (1 - u / 0.7) : 0;
      lid.rotation.x = -0.24 + (trick === "creak" && u < 0.9 ? Math.sin(u * 16) * 0.3 * (1 - u / 0.9) : 0);
      dimmed = trick === "dim" && u < 1;
      const now = [mood, dimmed, Math.round(chomp * 5), blink > 0, Math.round(lookX * (agape > 0.04 ? 24 : 6)), Math.round(lookY * (agape > 0.04 ? 24 : 6)), blinkOn(), agape > 0.04].join();
      if (now !== sig) { sig = now; draw(); } // only repaint the face when something on it changed
    },
  };
}
