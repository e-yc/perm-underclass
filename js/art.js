// ---------- the things it eats, and the copies it makes of them ----------
// Everything you can feed the machine is drawn here on a small canvas: once properly (the real
// thing, for the FEED IT card) and then wrongly, every time it makes a copy. A copy is the same
// drawing with its features miscounted and misplaced, then skewed, sliced, tinted and melted.
// No two copies are alike: each is drawn from its own random seed.

const Art = (() => {
  const INK = "#16150f", PAPER = "#f7f5ee", SKIN = "#e8c39c", RED = "#e2401c", AMBER = "#ffb347";
  const ODD = ["#e8a0b8", "#9a8fd0", "#6fd0b0", "#f0d060", "#ff7a45", "#58b4ff", "#b7e06a"]; // colours things come out in by mistake
  const U = 96, PX = 2; // drawn in a 96-unit square, at 2 device pixels a unit
  let x = null, bork = 0, seed = 1;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const R = (a, b) => a + (b - a) * rnd();
  const RI = (a, b) => Math.floor(R(a, b + 1));
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const maybe = (p) => bork > 0 && rnd() < p;                  // only copies go wrong
  const J = (amt) => (bork ? (rnd() - 0.5) * 2 * amt : 0);     // a wobble, in copies only
  const wrong = (right, list) => (bork ? pick(list) : right);  // the right answer, or a guess

  // ----- pen strokes -----
  const pen = (w, color = INK) => { x.strokeStyle = color; x.lineWidth = w; x.lineJoin = x.lineCap = "round"; };
  function shape(pts, fill, w = 3) {
    x.beginPath();
    pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
    x.closePath();
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (w) { pen(w); x.stroke(); }
  }
  // a rectangle; in a copy each corner has wandered off by up to j
  const quad = (a, b, w, h, fill, j = 0, lw = 3) =>
    shape([[a + J(j), b + J(j)], [a + w + J(j), b + J(j)], [a + w + J(j), b + h + J(j)], [a + J(j), b + h + J(j)]], fill, lw);
  function oval(cx, cy, rx, ry, fill, w = 3, rot = 0) {
    x.beginPath();
    x.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, 6.2832);
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (w) { pen(w); x.stroke(); }
  }
  function line(pts, w = 3, color = INK) {
    x.beginPath();
    pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
    pen(w, color);
    x.stroke();
  }
  // a line of writing: straight in the real thing, seasick in a copy
  function scribble(x0, y, x1, w = 2, color = INK) {
    const pts = [], amp = bork ? R(0.8, 3.4) : 0, ph = R(0, 6);
    for (let i = 0; i <= 8; i++) pts.push([x0 + ((x1 - x0) * i) / 8, y + Math.sin(ph + i * 1.9) * amp]);
    line(pts, w, color);
  }
  function text(s, size, color = INK) {
    x.font = `bold ${size}px ui-monospace, Menlo, Consolas, monospace`;
    x.textAlign = "center"; x.textBaseline = "middle";
    x.fillStyle = color;
    x.fillText(s, 0, 0);
  }
  function at(cx, cy, rot, fn, sx = 1, sy = 1) { x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(sx, sy); fn(); x.restore(); }
  function clipTo(path, fn) { x.save(); x.beginPath(); path(); x.clip(); fn(); x.restore(); }
  function bite(cx, cy, r) { // something took a chunk out of it
    x.save(); x.globalCompositeOperation = "destination-out";
    x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill();
    x.restore();
  }
  // A face. Two eyes and a smile in the real thing; in a copy, however many it felt like.
  function face(cx, cy, r, o = {}) {
    const eyes = bork && rnd() < 0.8 ? pick([1, 3, 3, 4, 5]) : 2, dot = Math.max(1.2, r * 0.11);
    for (let i = 0; i < eyes; i++) {
      const ex = eyes === 2 ? cx + (i ? 1 : -1) * r * 0.4 + J(r * 0.15) : cx + R(-0.75, 0.75) * r;
      const ey = eyes === 2 ? cy - r * 0.14 + J(r * 0.2) : cy + R(-0.7, 0.3) * r;
      oval(ex, ey, dot * (bork ? R(0.8, 2.2) : 1), dot * (bork ? R(0.8, 2.4) : 1), o.eye || INK, 0);
    }
    at(cx + J(r * 0.3), cy + r * 0.42 + J(r * 0.2), maybe(0.5) ? pick([1.57, -1.57, 3.14, 0.8]) : 0, () => {
      x.beginPath();
      x.arc(0, -r * 0.28, r * (0.42 + (bork ? R(-0.12, 0.45) : 0)), 0.2 * Math.PI, 0.8 * Math.PI);
      pen(Math.max(1.5, r * 0.12), o.eye || INK);
      x.stroke();
    });
  }

  // ----- the things -----
  function cutlery() { // a fork and a spoon
    const tines = wrong(3, [2, 5, 6, 7]);
    line([[-5, -4], [-5, 11]], 2.5);
    for (let i = 0; i < tines; i++) { const tx = -5 + (i - (tines - 1) / 2) * 3; line([[tx, -11], [tx, -5]], 2); }
    line([[-5 - (tines - 1) * 1.5, -5], [-5 + (tines - 1) * 1.5, -5]], 2);
    line([[6, -2], [6, 11]], 2.5);
    oval(6, -7, 3.6, 5, INK, 0);
    if (maybe(0.4)) oval(6, 11, 3.6, 5, INK, 0); // a spoon at both ends
  }
  function padlock() {
    x.beginPath(); x.arc(0, -3, 6, Math.PI, 0); pen(3); x.stroke();
    quad(-8.5, -3, 17, 13, INK, 0, 0);
    oval(0, 3, 2.2, 2.2, PAPER, 0);
    if (maybe(0.4)) { x.beginPath(); x.arc(0, 10, 6, 0, Math.PI); pen(3); x.stroke(); } // a shackle underneath too
  }
  function book(cover, spine, emblem) {
    const flip = maybe(0.3); // spine on the wrong side
    quad(25, 15, 53, 72, PAPER, 5);                 // the pages, peeking out
    quad(19, 11, 53, 72, maybe(0.25) ? pick(ODD) : cover, 6);
    quad(flip ? 62 : 19, 11, 10, 72, spine, 5, 2.5);
    if (maybe(0.25)) quad(flip ? 19 : 62, 11, 10, 72, spine, 5, 2.5); // two spines. it opens nowhere.
    const lx = flip ? 25 : 34, n = wrong(1, [1, 2, 2, 3]);
    quad(lx, 21, 32, 31, PAPER, 4, 2.5);            // the label
    for (let i = 0; i < n; i++) {
      at(lx + 16 + (n > 1 ? R(-9, 9) : 0), 36.5 + (n > 1 ? R(-7, 7) : 0), bork ? pick([0, 0.5, 1.57, 3.14, -0.8]) : 0, emblem, n > 2 ? 0.7 : 1, n > 2 ? 0.7 : 1);
    }
    const lines = wrong(2, [1, 3, 4, 5]);
    for (let i = 0; i < lines; i++) scribble(lx + J(6), 62 + i * 6.5 + J(2), lx + 32 + (bork ? R(-14, 16) : 0), 2.5, PAPER);
    if (maybe(0.35)) { const [bx, by] = pick([[73, 18], [73, 80], [21, 82], [48, 85]]); bite(bx, by, R(9, 14)); }
  }
  function sheet(fill = PAPER) {
    shape([[22 + J(4), 10 + J(4)], [62 + J(4), 10 + J(3)], [75 + J(4), 23 + J(4)], [75 + J(5), 86 + J(5)], [22 + J(5), 86 + J(5)]], fill);
    line([[62, 10], [62, 23], [75, 23]], 2.5);
  }
  function homework() {
    sheet();
    const n = wrong(6, [3, 4, 8, 9]);
    for (let i = 0; i < n; i++) scribble(29 + J(3), 36 + i * (48 / n) + J(2), bork ? R(40, 84) : i === n - 1 ? 50 : 68, 2, "#8a8676");
    const mark = wrong("A+", ["A+++", "Z", "F?", "B-ish", "7/5", "√A", "OK!", "A-?", "??"]);
    at(41 + J(12), 23 + J(5), -0.18 + J(0.7), () => {
      text(mark, mark.length > 2 ? 11.5 : 17, RED);
      if (!bork || rnd() < 0.6) { x.beginPath(); x.ellipse(0, 0, 16, 10.5, 0, 0, 6.2832); pen(2, RED); x.stroke(); }
    });
    if (maybe(0.5)) line([[30 + J(8), 40 + J(10)], [70 + J(8), 78 + J(10)]], 2.5, RED); // crossed out, by itself
  }
  function laws() {
    quad(24, 14, 48, 66, "#ecdcb0", 4);
    for (const y of [9, 76]) { // the rolled ends
      at(48 + J(5), y + 4 + J(3), J(0.25), () => { quad(-29, -5, 58, 10, "#d9c48c", 0); oval(-29, 0, 3, 5, "#b9a268", 2.5); oval(29, 0, 3, 5, "#b9a268", 2.5); });
    }
    line([[32, 26], [64, 26]], 4);
    const n = wrong(4, [2, 6, 7]);
    for (let i = 0; i < n; i++) scribble(31 + J(3), 35 + i * (28 / n) + J(2), bork ? R(44, 78) : 65, 2, "#7b6a45");
    const seals = wrong(1, [2, 3, 4]);
    for (let i = 0; i < seals; i++) {
      at(seals === 1 ? 60 : R(28, 68), seals === 1 ? 66 : R(30, 74), J(1), () => {
        const s = bork ? R(0.7, 1.7) : 1;
        shape([[-5 * s, 4 * s], [-8 * s, 17 * s], [-1 * s, 11 * s]], RED, 2);
        shape([[5 * s, 4 * s], [8 * s, 17 * s], [1 * s, 11 * s]], RED, 2);
        oval(0, 0, 8 * s, 8 * s, RED, 2.5);
        oval(0, 0, 3 * s, 3 * s, "#f6c7b8", 0);
      });
    }
  }
  function mail() {
    const up = maybe(0.4); // the flap opens the wrong way
    at(48 + J(8), 34 + J(4), J(0.5), () => { // the letter, peeking out
      quad(-22, -20, 44, 34, "#ffffff", 3, 2.5);
      scribble(-15, -12, 15, 2, "#8a8676"); scribble(-15, -6, 8, 2, "#8a8676");
      at(0, 4, bork ? pick([0, 3.14, 0.6]) : 0, () => text(wrong("@", ["@@", "&", "#", "@?", "©", "a@a"]), 13, INK));
    });
    quad(14, 36, 68, 44, PAPER, 5);
    line(up ? [[14, 36], [48, 14 + J(4)], [82, 36]] : [[14, 36], [48, 60 + J(4)], [82, 36]], 3);
    line([[14, 80], [39, 56]], 2.5); line([[82, 80], [57, 56]], 2.5);
    const stamps = wrong(1, [2, 3, 5]);
    for (let i = 0; i < stamps; i++) at(stamps === 1 ? 73 : R(20, 76), stamps === 1 ? 44 : R(40, 74), J(0.9), () => { quad(-4.5, -5.5, 9, 11, RED, 0, 2); oval(0, 0, 2, 2, "#f6c7b8", 0); });
    if (maybe(0.4)) at(R(24, 40), R(62, 74), J(0.6), () => text("♥", 14, RED));
  }
  function person(px, py, shirt) {
    const heads = bork ? pick([0, 1, 2, 2, 3]) : 1, lying = maybe(0.2);
    at(px, py, lying ? 1.57 : J(0.25), () => {
      if (maybe(0.5)) for (let i = RI(1, 3); i > 0; i--) line([[R(-6, 6), R(-6, 2)], [R(-16, 16), R(-14, 8)]], 2.5, SKIN); // spare arms
      quad(-6.5, -4, 13, 22, shirt, 2, 2.5);
      for (let i = 0; i < heads; i++) {
        const hx = heads === 1 ? 0 : (i - (heads - 1) / 2) * 9 + J(3), hy = -11 - (heads > 2 ? i * 4 : 0);
        oval(hx, hy, 6.5, 6.5, SKIN, 2.5);
        face(hx, hy, 6.5);
      }
    });
  }
  function family() {
    x.fillStyle = bork && rnd() < 0.5 ? pick(ODD) : "#bfe0ee"; x.fillRect(19, 15, 58, 52);
    x.fillStyle = bork && rnd() < 0.4 ? pick(ODD) : "#8fc27a"; x.fillRect(19, 55, 58, 12);
    oval(68 + J(8), 24 + J(4), 5, 5, "#ffd54a", 2);
    const n = wrong(3, [2, 3, 4, 5]), shirts = [RED, "#3b6fb0", AMBER, "#6fae62", "#9a8fd0"];
    for (let i = 0; i < n; i++) person(48 + (i - (n - 1) / 2) * (44 / Math.max(n, 3)) * 1.25 + J(4), 50 + J(5), shirts[i % 5]);
  }
  function porch() {
    x.fillStyle = bork && rnd() < 0.4 ? pick(ODD) : "#46525c"; x.fillRect(19, 15, 58, 52);
    x.fillStyle = "#6d7a84"; x.fillRect(19, 56, 58, 11);
    at(30 + J(6), 40 + J(4), J(0.6), () => { quad(-8, -19, 16, 36, "#7a5a3c", 0, 2.5); oval(4, 0, 1.6, 1.6, AMBER, 0); }); // the front door
    const heads = wrong(1, [1, 2, 3]), boxes = wrong(1, [2, 3, 4, 5]);
    at(54 + J(5), 48 + J(4), maybe(0.2) ? 3.14 : J(0.3), () => { // somebody in a hoodie
      quad(-8, -6, 16, 24, "#2b2a26", 2, 2.5);
      for (let i = 0; i < heads; i++) { const hx = (i - (heads - 1) / 2) * 10; oval(hx, -13, 7.5, 7.5, "#2b2a26", 2.5); oval(hx, -12, 4.2, 4.6, SKIN, 0); face(hx, -12, 4.6); }
    });
    for (let i = 0; i < boxes; i++) at(boxes === 1 ? 62 : R(26, 70), boxes === 1 ? 52 : R(24, 60), J(0.8), () => { quad(-6, -5, 12, 10, "#c79d6e", 0, 2.5); line([[-6, 0], [6, 0]], 1.5); }); // somebody's parcels
    oval(24, 20, 2, 2, RED, 0); line([[29, 20], [44, 20]], 2, PAPER); // REC
  }
  function photo(scene) {
    quad(13, 9, 70, 80, "#ffffff", 5);
    clipTo(() => x.rect(19, 15, 58, 52), scene);
    quad(19, 15, 58, 52, null, 0, 2.5);
    scribble(26, 78, bork ? R(40, 76) : 58, 2, "#8a8676");
  }
  function painting() {
    quad(10, 5, 76, 86, "#d9a441", 5);
    quad(14, 9, 68, 78, "#b98528", 3, 2);
    clipTo(() => x.rect(19, 14, 58, 68), () => {
      x.fillStyle = bork && rnd() < 0.55 ? pick(ODD) : "#8fb0a8"; x.fillRect(19, 14, 58, 68);
      shape([[19, 60], [33, 48 + J(8)], [48, 57], [63, 46 + J(8)], [77, 58], [77, 82], [19, 82]], bork && rnd() < 0.4 ? pick(ODD) : "#6f8f5a", 0);
      line([[19, 62], [36, 55], [77, 64]], 1.5, "#557247"); // a winding road
      oval(48 + J(5), 37 + J(4), 16 + J(4), 20 + J(4), "#3a2a22", 2.5);                              // hair
      shape([[23 + J(5), 84], [31 + J(4), 58 + J(4)], [65 + J(4), 58 + J(4)], [73 + J(5), 84]], "#3d3530", 2.5); // shoulders
      line([[41, 60], [48, 68], [55, 60]], 2, "#5a4a40");
      const fx = 48 + J(4), fy = 38 + J(4);
      oval(fx, fy, bork ? R(8, 14) : 10.5, bork ? R(9.5, 16.5) : 13.5, SKIN, 2.5, J(0.5));           // the famous face
      face(fx, fy, 11);
      if (!bork || rnd() < 0.6) line([[fx, fy - 1], [fx - 1.5 + J(5), fy + 4 + (bork ? R(0, 9) : 0)]], 1.5, "#b98f6a"); // nose
      const hands = wrong(1, [1, 2, 3, 3]);
      for (let i = 0; i < hands; i++) {
        at(hands === 1 ? 48 : R(28, 68), hands === 1 ? 73 : R(60, 77), J(0.9), () => { // folded hands, give or take
          oval(0, 0, 9, 5, SKIN, 2.5);
          const fingers = wrong(0, [5, 6, 7, 8, 9]);
          for (let f = 0; f < fingers; f++) { const a = -Math.PI * (0.1 + (0.8 * f) / Math.max(1, fingers - 1)); line([[Math.cos(a) * 7, Math.sin(a) * 4], [Math.cos(a) * 14, Math.sin(a) * 10]], 2.5, SKIN); }
        });
      }
    });
    quad(19, 14, 58, 68, null, 0, 2.5);
  }
  function stack() { // the town library, more or less
    const books = [[18, 69, 60, RED], [23, 55, 53, "#3b6fb0"], [16, 41, 58, "#6fae62"], [26, 27, 44, AMBER]];
    books.forEach(([bx, by, w, c], i) => {
      const ww = bork ? w * R(0.5, 1.25) : w;
      at(bx + w / 2 + J(10), by + 6.5 + J(5), bork ? (rnd() < 0.25 ? 1.57 : J(0.5)) : i === 3 ? -0.1 : 0, () => {
        quad(-ww / 2, -6.5, ww, 13, bork && rnd() < 0.35 ? pick(ODD) : c, 0);
        quad(ww / 2 - 6, -4.5, 6, 9, PAPER, 0, 2);
        line([[-ww / 2 + 7, -6.5], [-ww / 2 + 7, 6.5]], 2); line([[-ww / 2 + 11, -6.5], [-ww / 2 + 11, 6.5]], 2);
        if (maybe(0.3)) scribble(-ww / 2 + 16, 0, ww / 2 - 10, 2, PAPER);
      });
    });
    if (maybe(0.35)) shape([[R(50, 70), R(8, 20)], [R(72, 86), R(22, 34)], [R(52, 64), R(24, 36)]], pick(ODD)); // one of them is not a book
  }
  function pie() {
    const square = maybe(0.2);
    for (let i = wrong(3, [1, 4, 6]); i > 0; i--) { // steam
      const sx = 30 + i * 9 + J(12), w = bork ? R(-9, 9) : 0;
      line([[sx, 34], [sx + 3 + w, 28], [sx - 3 + w, 22], [sx + w * 2, 15]], 2.5, "#a39f93");
    }
    shape([[15, 58], [81, 58], [72, 79 + J(3)], [24, 79 + J(3)]], "#b9bcc0");
    const crust = () => (square ? x.rect(18, 42, 60, 21) : x.ellipse(48, 53, 32, 12.5, 0, 0, 6.2832));
    x.beginPath(); crust(); x.fillStyle = bork && rnd() < 0.4 ? pick(ODD) : "#c9442e"; x.fill(); pen(3); x.stroke();
    clipTo(crust, () => {
      x.fillStyle = "#e3ad64"; x.fillRect(10, 36, 76, 30);
      const n = wrong(5, [2, 3, 8]);
      for (let i = 0; i < n; i++) {
        const lx = 20 + (i * 56) / (n - 1 || 1);
        line([[lx - 16 + J(12), 40], [lx + 12 + J(12), 66]], 3, "#b9803f");
        line([[lx + 16 + J(12), 40], [lx - 12 + J(12), 66]], 3, "#b9803f");
      }
    });
    x.beginPath(); crust(); pen(3); x.stroke();
    if (maybe(0.4)) { x.save(); x.globalCompositeOperation = "destination-out"; x.beginPath(); x.moveTo(48, 53); x.arc(48, 53, 40, R(0, 3), R(3.4, 4.6)); x.fill(); x.restore(); } // a slice is elsewhere
    const ribbons = wrong(1, [1, 2, 3]);
    for (let i = 0; i < ribbons; i++) {
      at(ribbons === 1 ? 72 : R(22, 76), ribbons === 1 ? 72 : R(30, 78), J(0.8), () => { // first prize
        const s = bork ? R(0.7, 1.7) : 1;
        shape([[-4 * s, 5 * s], [-7 * s, 19 * s], [-1 * s, 13 * s]], "#3b7be0", 2);
        shape([[4 * s, 5 * s], [7 * s, 19 * s], [1 * s, 13 * s]], "#3b7be0", 2);
        oval(0, 0, 9 * s, 9 * s, "#3b7be0", 2.5);
        x.save(); x.scale(s, s); text(wrong("1", ["2", "0", "?", "11", "½"]), 11, "#ffffff"); x.restore();
      });
    }
  }
  function clapper() {
    quad(15, 37, 66, 46, "#2b2a26", 5);
    const n = wrong(3, [1, 5, 6]);
    for (let i = 0; i < n; i++) scribble(22 + J(3), 49 + i * (30 / n), bork ? R(40, 76) : i === 2 ? 52 : 72, 2.5, PAPER);
    const bars = wrong(1, [1, 2, 2, 3]);
    for (let i = 0; i < bars; i++) {
      at(19 + (i ? R(0, 50) : 0), 36 + (i ? R(-16, 30) : 0), bork ? R(-1.7, 0.6) : -0.24, () => { // the bit that goes clack
        quad(0, -13, 64, 13, PAPER, 0);
        clipTo(() => x.rect(0, -13, 64, 13), () => {
          for (let s = 0; s < 5; s++) shape([[s * 14 - 2, 0], [s * 14 + 5, 0], [s * 14 + 12, -13], [s * 14 + 5, -13]], bork && rnd() < 0.3 ? pick(ODD) : "#2b2a26", 0);
        });
        quad(0, -13, 64, 13, null, 0, 3);
        oval(4, -6.5, 2, 2, AMBER, 1.5);
      });
    }
    if (maybe(0.4)) at(R(54, 70), R(60, 74), J(0.5), () => text("★", 16, AMBER));
  }
  function note() {
    line([[4, -12], [4, 6]], 2.5);
    line([[4, -12], [11, -8], [11, -3]], 2.5);
    oval(0, 7, 5, 3.6, INK, 0, -0.4);
  }
  function record() {
    const rx = bork ? R(22, 38) : 34, ry = bork ? R(22, 38) : 34, rot = J(0.8), cx = 45, cy = 53;
    oval(cx, cy, rx, ry, "#1d1c18", 3, rot);
    for (const f of [0.8, 0.62]) { x.beginPath(); x.ellipse(cx, cy, rx * f, ry * f, rot, 0, 6.2832); pen(1.5, "#5c5850"); x.stroke(); }
    const labels = wrong(1, [1, 2, 3]);
    for (let i = 0; i < labels; i++) {
      const lx = cx + (labels === 1 ? J(9) : R(-18, 18)), ly = cy + (labels === 1 ? J(9) : R(-18, 18));
      oval(lx, ly, 11, 11, bork && rnd() < 0.5 ? pick(ODD) : RED, 2);
      oval(lx, ly, 2.4, 2.4, PAPER, 0);
    }
    if (maybe(0.45)) line([[cx, cy], [cx + 9, cy - 12], [cx + 5, cy - 20], [cx + 16, cy - 30]], 2.5, PAPER); // cracked
    const notes = wrong(1, [2, 3, 4]);
    for (let i = 0; i < notes; i++) at(notes === 1 ? 79 : R(14, 82), notes === 1 ? 20 : R(12, 84), bork ? pick([0, 3.14, 1.57, -1.57, 0.7]) : 0, note, 1, maybe(0.3) ? -1 : 1);
  }
  function speech() {
    const flip = maybe(0.35), two = maybe(0.3);
    x.beginPath(); x.roundRect ? x.roundRect(11, 16, 74, 46, 12) : x.rect(11, 16, 74, 46);
    x.fillStyle = PAPER; x.fill(); pen(3); x.stroke();
    const tail = (tx, up) => shape([[tx - 7, up ? 17 : 61], [tx - 11 + J(8), up ? 2 : 80], [tx + 8, up ? 17 : 61]], PAPER);
    tail(30, flip); if (two) tail(64, !flip);
    line(flip ? [[24, 16.5], [37, 16.5]] : [[24, 61.5], [37, 61.5]], 3.5, PAPER); // join the tail to the bubble
    if (two) line(!flip ? [[58, 16.5], [71, 16.5]] : [[58, 61.5], [71, 61.5]], 3.5, PAPER);
    const real = ["A", "文", "Ω"], pool = ["Æ", "∀", "?", "ʞ", "Я", "ß", "文", "ñ", "Ω", "¿", "&", "Ж"], n = wrong(3, [2, 3, 4, 5]);
    for (let i = 0; i < n; i++) {
      at(48 + (i - (n - 1) / 2) * (56 / Math.max(3, n)) + J(3), 39 + J(6), bork ? pick([0, 0, 3.14, 1.57, -1.57, 0.5]) : 0,
        () => text(bork ? pick(pool) : real[i], n > 3 ? 15 : 20, bork && rnd() < 0.3 ? RED : INK), maybe(0.3) ? -1 : 1);
    }
  }
  function whale() {
    const tails = wrong(1, [1, 2, 2, 3]), blue = bork && rnd() < 0.3 ? pick(ODD) : "#4f93d8", ry = bork ? R(13, 27) : 19;
    if (maybe(0.45)) for (const lx of [36, 46, 58, 68]) { quad(lx + J(3), 60, 6, 18 + J(4), blue, 0, 2.5); line([[lx - 1, 79], [lx + 9, 79]], 3); } // legs
    for (let i = 0; i < tails; i++) at(i ? R(30, 84) : 22, i ? R(30, 72) : 52, i ? R(0, 6.28) : J(0.3), () => shape([[2, 0], [-15, -15], [-10, 1], [-15, 15]], blue));
    for (let i = wrong(2, [1, 3, 4]); i > 0; i--) { x.beginPath(); x.arc(84, 44, 3 + i * 4, -0.9, 0.9); pen(2, "#7fb6ea"); x.stroke(); } // the song
    oval(52, 52, 32, ry, blue, 3, J(0.25));
    clipTo(() => x.ellipse(52, 52, 31, ry - 1, 0, 0, 6.2832), () => { x.fillStyle = "#d3e8f8"; x.fillRect(16, 58, 72, 30); });
    const eyes = wrong(1, [2, 3, 4]);
    for (let i = 0; i < eyes; i++) oval(eyes === 1 ? 69 : R(34, 76), eyes === 1 ? 46 : R(40, 56), 2.4, 2.4, INK, 0);
    at(68 + J(4), 55 + J(3), maybe(0.4) ? 3.14 : 0, () => { x.beginPath(); x.arc(0, -4, 7, 0.25 * Math.PI, 0.8 * Math.PI); pen(2.5); x.stroke(); });
    at(44 + J(10), maybe(0.35) ? 70 : 33, maybe(0.35) ? 3.14 : J(0.4), () => { // the spout
      line([[0, 0], [0, -8]], 2.5, "#58b4ff");
      x.beginPath(); x.arc(-5, -9, 5, -0.1, Math.PI * 0.9, true); pen(2.5, "#58b4ff"); x.stroke();
      x.beginPath(); x.arc(5, -9, 5, Math.PI + 0.1, Math.PI * 0.1); x.stroke();
    });
  }
  function screen(sx, sy, s, rot) { // a lid with the AI's face on it
    at(sx, sy, rot, () => {
      quad(-30, -27, 60, 54, "#8f9196", 3);
      quad(-25, -22, 50, 44, "#15140f", 2, 2);
      const eyes = wrong(2, [1, 3, 4, 5, 6]);
      for (let i = 0; i < eyes; i++) {
        const ex = eyes === 2 ? (i ? 11 : -11) : R(-19, 19), ey = eyes === 2 ? -5 : R(-15, 6);
        x.fillStyle = AMBER; x.beginPath(); x.roundRect ? x.roundRect(ex - 4, ey - 7, 8, bork ? R(6, 16) : 13, 2.5) : x.rect(ex - 4, ey - 7, 8, 13); x.fill();
      }
      if (maybe(0.5)) line([[-12, 12], [-6, 8], [0, 13], [6, 8], [12, 12]], 2.5, AMBER);
      else { x.beginPath(); x.arc(J(6), 3, 9, 0.2 * Math.PI, 0.8 * Math.PI); pen(2.5, AMBER); x.stroke(); }
    }, s, s);
  }
  function laptop() {
    shape([[14 + J(4), 74], [82 + J(4), 74], [91 + J(4), 87], [5 + J(4), 87]], "#c2c4c8");
    if (!maybe(0.3)) quad(26, 78, 44, 4, "#3a3934", 2, 0);
    screen(48, 46, 1, J(0.12));
    if (maybe(0.55)) screen(R(62, 78), R(16, 30), 0.42, R(-0.7, 0.7)); // it grew another one
    if (maybe(0.3)) quad(26, 14, 44, 4, "#3a3934", 2, 0);              // keyboard on the wrong end
  }

  const THINGS = {
    cookbook: () => book("#c9442e", "#8f2f20", cutlery), diary: () => book("#3b6fb0", "#274c80", padlock),
    homework, laws, emails: mail, album: () => photo(family), doorbell: () => photo(porch), painting,
    library: stack, pie, movies: clapper, songs: record, languages: speech, whale, itself: laptop,
  };

  // ----- what the machine does to the finished drawing -----
  let scratch = null, snap = null;
  function mangle(o, W) {
    // Kept light on purpose: the joke is the three eyes and the seven fingers, so those have to stay readable.
    for (let i = pick([0, 1, 1, 2]); i > 0; i--) { // a slice or two slides sideways
      const y = RI(8, W - 40), h = RI(8, 24), dx = RI(6, 18) * (rnd() < 0.5 ? -1 : 1);
      o.clearRect(0, y, W, h);
      o.drawImage(scratch, 0, y, W, h, dx, y, W, h);
    }
    snap.getContext("2d").clearRect(0, 0, W, W);
    snap.getContext("2d").drawImage(o.canvas, 0, 0);
    if (rnd() < 0.4 && "filter" in o) { // part of it comes out the wrong colour
      const a = RI(0, W / 2);
      o.save();
      o.beginPath(); if (rnd() < 0.5) o.rect(a, 0, W / 2, W); else o.rect(0, a, W, W / 2);
      o.clip();
      o.filter = `hue-rotate(${RI(50, 310)}deg) saturate(1.5)`;
      o.globalCompositeOperation = "source-atop";
      o.drawImage(snap, 0, 0);
      o.restore();
    }
    if (rnd() < 0.2) { // the bottom drips
      const y0 = RI(W * 0.55, W * 0.75), amp = RI(8, 24), ph = R(0, 6), f = R(0.03, 0.09);
      snap.getContext("2d").clearRect(0, 0, W, W);
      snap.getContext("2d").drawImage(o.canvas, 0, 0);
      o.clearRect(0, y0, W, W - y0);
      for (let c = 0; c < W; c += 4) {
        const off = (Math.sin(ph + c * f) * 0.5 + 0.5) * amp;
        o.drawImage(snap, c, y0, 4, W - y0 - amp, c, y0, 4, W - y0 - amp + off);
      }
    }
    if (rnd() < 0.15) { o.globalAlpha = 0.35; o.drawImage(scratch, RI(-14, 14), RI(-14, 14)); o.globalAlpha = 1; } // and it stutters
  }

  // Draw `art` on a canvas. copy = 0 is the real thing; any other number is a copy, a different one for every number.
  function draw(canvas, art, copy = 0) {
    const W = U * PX;
    canvas.width = canvas.height = W;
    const out = canvas.getContext && canvas.getContext("2d");
    if (!out || !out.drawImage) return canvas; // nowhere to draw
    if (!scratch) {
      scratch = document.createElement("canvas"); snap = document.createElement("canvas");
      scratch.width = scratch.height = snap.width = snap.height = W;
    }
    bork = copy ? 1 : 0;
    seed = copy ? (Math.imul(copy | 0, 2654435761) >>> 0) || 1 : 7;
    rnd(); rnd();
    x = scratch.getContext("2d");
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, W, W);
    x.setTransform(PX, 0, 0, PX, 0, 0);
    if (bork) { // the whole thing comes out a little skewed
      x.translate(48, 48); x.rotate(J(0.22)); x.transform(1 + J(0.1), J(0.1), J(0.14), 1 + J(0.1), 0, 0); x.translate(-48, -48);
    }
    (THINGS[art] || THINGS.cookbook)();
    out.drawImage(scratch, 0, 0);
    if (bork) mangle(out, W);
    return canvas;
  }
  // a new canvas element showing it, px wide on the page
  function make(art, copy, px) {
    const c = document.createElement("canvas");
    draw(c, art, copy);
    if (c.style) { c.style.width = c.style.height = px + "px"; }
    return c;
  }
  return { draw, make, kinds: Object.keys(THINGS) };
})();
