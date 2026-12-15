// ---------- forward-pass visualization ----------
// A little picture of the model thinking: every prompt (yours or its own) sends a pulse
// through the network. The network grows with the AI's IQ: more layers, wider layers,
// then residual connections, then attention heads.

const Brain = (() => {
  const cv = document.getElementById("brain");
  const ctx = cv && cv.getContext ? cv.getContext("2d") : null;
  const api = { pass() {}, mood: "" };
  if (!ctx) return api;

  const H = 150;
  let W = 280, dpr = 1, key = "", layers = [], edges = [], skips = [], passes = [], acc = 0, idle = 0, passId = 0;
  const rand = (n) => { // cheap deterministic hash -> 0..1
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  function shape(v) {
    const L = Math.max(3, Math.min(14, 3 + Math.floor(v / 22)));
    const n = Math.max(2, Math.min(15, 2 + Math.floor(v / 14)));
    return { L, n, skip: v >= 100, heads: v >= 150, glow: v >= 200 };
  }

  function build(s) {
    layers = []; edges = []; skips = [];
    const padX = 14, padY = 16;
    for (let i = 0; i < s.L; i++) {
      const count = Math.max(2, Math.round(s.n * (0.55 + 0.45 * Math.sin(Math.PI * i / (s.L - 1)))));
      const x = padX + (i * (W - 2 * padX)) / (s.L - 1);
      const nodes = [];
      for (let j = 0; j < count; j++) nodes.push({ x, y: padY + (j * (H - padY - 30)) / (count - 1) }); // leaves room for the caption underneath
      layers.push(nodes);
    }
    for (let i = 0; i < s.L - 1; i++) {
      const a = layers[i], b = layers[i + 1], fan = Math.min(b.length, 3);
      a.forEach((src, j) => {
        for (let k = 0; k < fan; k++) {
          const t = Math.floor(rand(i * 97 + j * 13 + k * 7) * b.length);
          edges.push({ i, src, dst: b[t], id: edges.length });
        }
      });
    }
    if (s.skip) for (let i = 0; i < s.L - 2; i += 2) skips.push({ i, a: layers[i][0], b: layers[i + 2][0] });
  }

  function resize() {
    const w = cv.clientWidth;
    if (!w) return false;
    const d = Math.min(2, window.devicePixelRatio || 1);
    if (w !== W || d !== dpr || cv.width !== Math.floor(w * d)) {
      W = w; dpr = d; key = "";
      cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr);
    }
    return true;
  }

  api.pass = () => { if (passes.length < 7) passes.push({ p: -0.4, id: ++passId }); };

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!resize()) return;

    const v = iq().v, s = shape(v);
    const k = s.L + ":" + s.n + ":" + s.skip;
    if (k !== key) {
      key = k; build(s);
    }

    // the AI prompting itself keeps the network busy; otherwise it idles with the occasional thought
    const rate = Math.min(5, M.self * SPEED * 0.15) + (G.gpus > 0 ? 0.35 : 0);
    acc += rate * dt;
    while (acc >= 1) { acc -= 1; api.pass(); }
    idle += dt;
    if (idle > 3.5 && passes.length === 0) { idle = 0; api.pass(); }

    const surge = api.mood === "surge", hot = api.mood === "hot";
    const col = surge ? "255,236,160" : hot ? "255,70,40" : "255,179,71";
    const speed = (s.L + 0.8) / (surge ? 0.35 : 0.75);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;

    // wiring
    ctx.strokeStyle = "rgba(236,231,214,0.07)";
    ctx.beginPath();
    for (const e of edges) { ctx.moveTo(e.src.x, e.src.y); ctx.lineTo(e.dst.x, e.dst.y); }
    ctx.stroke();
    if (s.skip) {
      ctx.strokeStyle = "rgba(236,231,214,0.12)";
      ctx.beginPath();
      for (const sk of skips) { ctx.moveTo(sk.a.x, sk.a.y); ctx.quadraticCurveTo((sk.a.x + sk.b.x) / 2, -6, sk.b.x, sk.b.y); }
      ctx.stroke();
    }

    // signals in flight
    ctx.shadowColor = "rgba(" + col + ",0.9)";
    ctx.shadowBlur = s.glow || surge ? 8 : 0;
    const lit = new Map();
    for (const ps of passes) {
      ps.p += dt * speed;
      for (const e of edges) {
        const f = ps.p - e.i;
        if (f <= 0 || f >= 1 || rand(ps.id * 31 + e.id * 17) < 0.45) continue; // each pass uses a different subset of wires
        const x = e.src.x + (e.dst.x - e.src.x) * f, y = e.src.y + (e.dst.y - e.src.y) * f;
        ctx.strokeStyle = "rgba(" + col + ",0.35)";
        ctx.beginPath(); ctx.moveTo(e.src.x, e.src.y); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = "rgba(" + col + ",1)";
        ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
      }
      layers.forEach((nodes, i) => {
        const a = 1 - Math.min(1, Math.abs(ps.p - i) / 0.9);
        if (a <= 0) return;
        nodes.forEach((n, j) => {
          const act = a * (0.25 + 0.75 * rand(ps.id * 53 + i * 11 + j * 3));
          const id = i * 100 + j;
          if (act > (lit.get(id) || 0)) lit.set(id, act);
        });
      });
    }
    passes = passes.filter((ps) => ps.p < s.L + 0.4);

    // neurons
    const r = Math.max(1.6, Math.min(3.4, 26 / s.n));
    layers.forEach((nodes, i) => nodes.forEach((n, j) => {
      const a = lit.get(i * 100 + j) || 0;
      const head = s.heads && (i + j) % 5 === 0; // attention heads glow a different colour
      ctx.fillStyle = a > 0.02
        ? "rgba(" + (head && !surge && !hot ? "120,220,255" : col) + "," + (0.25 + 0.75 * a) + ")"
        : "rgba(236,231,214,0.22)";
      ctx.beginPath(); ctx.arc(n.x, n.y, r * (1 + a * 0.5), 0, 6.283); ctx.fill();
    }));
    ctx.shadowBlur = 0;
  }
  requestAnimationFrame(frame);
  return api;
})();
