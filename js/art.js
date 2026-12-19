// ---------- the things it eats, and the copies it makes of them ----------
// The pictures themselves are pixel art, kept in sprites.js. This draws one on a canvas: once properly
// (the real thing) and then wrongly, every time the machine makes a copy. A copy is the same picture
// with its pixels moved about: the busiest part of it (a face, a lock, a seal) stamped on again
// somewhere else, a band of it stretched, a colour swapped for the wrong one, the whole thing leaning,
// sliced or melting. All of that happens on the picture's own 64-pixel grid, so a copy is still pixel art.
// Each pair has a dedicated drawing in assets/editions. The original drawings
// in hybrids.js can stand in if an illustration is unavailable. A larger
// model keeps its latest bonus on screen and can print its earlier pairs.
// No two copies are alike: each is made from its own random seed.

const Art = (() => {
  const N = 64, PX = 3, W = N * PX; // a picture is 64 pixels square, and is drawn at 3 canvas pixels to each of them
  const KEY = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"; // how sprites.js spells a colour
  const ODD = ["#b13e53", "#ef7d57", "#ffcd75", "#a7f070", "#38b764", "#257179", "#3b5dc9", "#41a6f6", "#73eff7", "#5d275d"] // colours things come out in by mistake
    .map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  let seed = 1;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const R = (a, b) => a + (b - a) * rnd();
  const RI = (a, b) => Math.floor(R(a, b + 1));
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  // ----- a picture, unpacked -----
  // idx: one number a pixel, 0 for see-through and otherwise a colour of rgb, counting from 1. box: where it is not see-through.
  const NAMES = Object.keys(SPRITES), grids = {};
  const drawn = () => (typeof HYBRIDS !== "undefined" ? HYBRIDS : null);
  function gridFrom(idx, rgb) {
    const count = rgb.map(() => 0), box = { x0: N, y0: N, x1: 0, y1: 0 };
    for (let i = 0; i < N * N; i++) {
      const c = idx[i];
      if (!c) continue;
      count[c - 1]++;
      const px = i % N, py = (i / N) | 0;
      if (px < box.x0) box.x0 = px; if (px > box.x1) box.x1 = px; if (py < box.y0) box.y0 = py; if (py > box.y1) box.y1 = py;
    }
    let dark = 0; // its outline colour: the darkest one. That one never changes.
    rgb.forEach((c, i) => { if (c[0] + c[1] + c[2] < rgb[dark][0] + rgb[dark][1] + rgb[dark][2]) dark = i; });
    return { idx, rgb, count, box, dark, hot: null };
  }
  // art: the name of a thing, or of two things drawn as one ("card+tape"), or of several stuck together ("card&tape&vase")
  function gridOf(art) {
    if (typeof art !== "string" || !art) art = NAMES[0]; // (nothing: the first thing there is, as it always was)
    if (grids[art]) return grids[art];
    const print = editions[art];
    if (print) {
      if (!print.image.naturalWidth) {
        // Refresh only if a view actually used a stand-in during loading.
        print.image.onload ||= () => window.dispatchEvent(new Event("editions"));
        return gridOf(pair(...print.arts));
      }
      return (grids[art] = readPrint(print));
    }
    if (art.includes("&")) return (grids[art] = clump(art.split("&")));
    const s = SPRITES[art] || (drawn() && drawn()[art]) || SPRITES[NAMES[0]], idx = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) idx[i] = s.px[i] === "." ? 0 : KEY.indexOf(s.px[i]) + 1;
    return (grids[art] = gridFrom(idx, s.pal.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)])));
  }
  // The busiest parts of a picture: where the most colours meet. That is the face, the lock, the seal: what a copy gets too many of.
  const HOT = 14;
  function hotOf(g) {
    if (g.hot) return g.hot;
    const found = [];
    for (let y = 0; y + HOT <= N; y += 2) for (let x = 0; x + HOT <= N; x += 2) {
      let solid = 0, busy = 0;
      for (let j = 0; j < HOT; j++) for (let i = 0; i < HOT; i++) {
        const o = (y + j) * N + x + i, a = g.idx[o];
        if (!a) continue;
        solid++;
        if (i && g.idx[o - 1] && g.idx[o - 1] !== a) busy++;
        if (j && g.idx[o - N] && g.idx[o - N] !== a) busy++;
      }
      if (solid > HOT * HOT * 0.8) found.push({ x, y, busy });
    }
    found.sort((a, b) => b.busy - a.busy);
    const hot = [];
    for (const f of found) if (hot.length < 3 && hot.every((h) => Math.abs(h.x - f.x) >= HOT * 0.7 || Math.abs(h.y - f.y) >= HOT * 0.7)) hot.push(f);
    if (!hot.length) hot.push({ x: (N - HOT) >> 1, y: (N - HOT) >> 1 }); // a thin thing: take its middle
    return (g.hot = hot);
  }

  // ----- the ways a copy goes wrong -----
  // Each takes the pixels of the picture so far and gives back new ones.
  const at = (a, px, py) => (px < 0 || py < 0 || px >= N || py >= N ? 0 : a[py * N + px]);
  function stamp(a, g) { // too many of something: its busiest part again, once or twice more, sometimes bigger
    const b = a.slice(), h = pick(hotOf(g)), big = rnd() < 0.25 ? 1.5 : 1, size = Math.round(HOT * big), mid = (size - 1) / 2;
    for (let n = pick([1, 1, 2, 3]); n > 0; n--) {
      let dx = 0, dy = 0;
      for (let tries = 0; tries < 8; tries++) { // somewhere near, and still on the thing
        const ang = R(0, 6.2832), d = R(9, 20);
        dx = Math.round(h.x + Math.cos(ang) * d); dy = Math.round(h.y + Math.sin(ang) * d * 0.8);
        if (at(a, dx + (size >> 1), dy + (size >> 1)) && at(a, dx + (size >> 2), dy + (size >> 2)) && at(a, dx + size - (size >> 2), dy + size - (size >> 2))) break;
      }
      for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
        if (((i - mid) / (mid + 0.5)) ** 2 + ((j - mid) / (mid + 0.5)) ** 2 > 1) continue; // a round patch of it
        const c = at(a, h.x + Math.floor(i / big), h.y + Math.floor(j / big)), px = dx + i, py = dy + j;
        if (c && px >= 0 && py >= 0 && px < N && py < N) b[py * N + px] = c;
      }
    }
    return b;
  }
  function mirror(a, g) { // one half of it, twice
    const b = a.slice(), sum = g.box.x0 + g.box.x1, flip = rnd() < 0.5;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (flip ? x * 2 < sum : x * 2 > sum) b[y * N + x] = at(a, sum - x, y);
    return b;
  }
  function stretch(a, g) { // a band of it comes out twice as long
    const b = new Uint8Array(N * N), tall = rnd() < 0.6, lo = tall ? g.box.y0 : g.box.x0, hi = tall ? g.box.y1 : g.box.x1;
    const len = RI(4, 8), from = RI(lo + 3, Math.max(lo + 3, hi - len - 3)), half = len >> 1;
    const back = (t) => { t += half; return t < from ? t : t < from + len * 2 ? from + ((t - from) >> 1) : t - len; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) b[y * N + x] = tall ? at(a, x, back(y)) : at(a, back(x), y);
    return b;
  }
  function lean(a, g) { // the whole thing a little off: leaning, and too wide or too tall
    const b = new Uint8Array(N * N), k = R(-0.17, 0.17), sx = R(0.88, 1.12), sy = R(0.88, 1.12);
    const cx = (g.box.x0 + g.box.x1) / 2, cy = (g.box.y0 + g.box.y1) / 2;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) b[y * N + x] = at(a, Math.round(cx + (x - cx) / sx - k * (y - cy)), Math.round(cy + (y - cy) / sy));
    return b;
  }
  function slide(a, g) { // a slice or two slides sideways
    const b = a.slice();
    for (let n = pick([1, 1, 2]); n > 0; n--) {
      const y0 = RI(g.box.y0, Math.max(g.box.y0, g.box.y1 - 6)), h = RI(3, 8), dx = RI(2, 6) * (rnd() < 0.5 ? -1 : 1);
      for (let y = y0; y < Math.min(N, y0 + h); y++) for (let x = 0; x < N; x++) b[y * N + x] = at(a, x - dx, y);
    }
    return b;
  }
  function wave(a) { // it wobbles on the way out
    const b = new Uint8Array(N * N), f = R(0.25, 0.6), ph = R(0, 6), amp = R(1.2, 2.4);
    for (let y = 0; y < N; y++) { const dx = Math.round(Math.sin(ph + y * f) * amp); for (let x = 0; x < N; x++) b[y * N + x] = at(a, x - dx, y); }
    return b;
  }
  function melt(a, g) { // the bottom drips
    const b = a.slice(), tall = g.box.y1 - g.box.y0, y0 = g.box.y0 + Math.round(tall * R(0.5, 0.72)), left = g.box.y1 - y0 + 1;
    const amp = RI(4, 9), ph = R(0, 6), f = R(0.12, 0.3);
    for (let x = 0; x < N; x++) {
      const off = Math.round((Math.sin(ph + x * f) * 0.5 + 0.5) * amp);
      for (let y = y0; y < N; y++) b[y * N + x] = y > g.box.y1 + off ? 0 : at(a, x, y0 + Math.floor(((y - y0) * left) / (left + off)));
    }
    return b;
  }
  function smear(a, g) { // a streak where it got stuck
    const b = a.slice(), y0 = RI(g.box.y0 + 2, Math.max(g.box.y0 + 2, g.box.y1 - 5)), h = RI(2, 4), x0 = RI(g.box.x0 + 4, Math.max(g.box.x0 + 4, g.box.x1 - 12)), len = RI(10, 24);
    for (let y = y0; y < y0 + h; y++) { const c = at(a, x0, y); if (c) for (let x = x0; x < Math.min(N, x0 + len); x++) b[y * N + x] = c; }
    return b;
  }
  function recolour(a, g, rgb) { // part of it comes out the wrong colour. Changes rgb, and a where only half of it turns.
    const able = g.count.map((n, i) => (n > 30 && i !== g.dark ? i : -1)).filter((i) => i >= 0);
    for (let n = pick([1, 1, 2]); n > 0 && able.length; n--) {
      const from = able.splice(Math.floor(rnd() * able.length), 1)[0], to = pick(ODD);
      if (rnd() < 0.6 || rgb.length > 250) { rgb[from] = to; continue; } // all of that colour
      rgb.push(to); // or only on one side of a line
      const cut = RI(g.box.x0 + 8, Math.max(g.box.x0 + 8, g.box.x1 - 8)), tilt = R(-0.6, 0.6), right = rnd() < 0.5;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (a[y * N + x] === from + 1 && (x + (y - 32) * tilt > cut) === right) a[y * N + x] = rgb.length;
    }
  }
  // ----- what things are together -----
  // Another picture's colours, added to a list of colours as they are needed: the answer is where each of them went.
  function colours(rgb, o) {
    return o.rgb.map((c) => {
      let i = rgb.findIndex((d) => d[0] === c[0] && d[1] === c[1] && d[2] === c[2]);
      if (i < 0) { rgb.push(c); i = rgb.length - 1; }
      return i + 1;
    });
  }
  // Several things stuck together in one clump: each of them smaller, at its own angle, round a middle. The same every
  // time for the same things. This is what a mixture looks like when nobody has drawn it.
  function clump(names) {
    const gs = names.map(gridOf), n = gs.length, k = n > 3 ? 0.52 : n > 2 ? 0.6 : 0.72, r0 = n > 2 ? 12 : 9;
    let h = 7;
    for (const ch of names.join("&")) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
    const r = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
    const idx = new Uint8Array(N * N), rgb = [], a0 = r() * 6.2832;
    gs.forEach((g, i) => {
      const map = colours(rgb, g), ang = a0 + (i * 6.2832) / n, ox = 32 + Math.cos(ang) * r0, oy = 33 + Math.sin(ang) * r0 * 0.7, rot = (r() - 0.5) * 0.9, cs = Math.cos(rot), sn = Math.sin(rot);
      const cx = (g.box.x0 + g.box.x1) / 2, cy = (g.box.y0 + g.box.y1) / 2;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = (x - ox) / k, dy = (y - oy) / k, c = at(g.idx, Math.round(cx + dx * cs + dy * sn), Math.round(cy - dx * sn + dy * cs));
        if (c) idx[y * N + x] = map[c - 1];
      }
    });
    return gridFrom(idx, rgb);
  }
  const place = (a) => { const i = NAMES.indexOf(a); return i < 0 ? 999 : i; }; // (things go by the order they are listed in)
  // What two things are together: the drawing of the two of them as one, if there is one, and otherwise the two in a clump.
  function pair(a, b) {
    const two = place(a) <= place(b) ? [a, b] : [b, a];
    return drawn() && drawn()[two.join("+")] ? two.join("+") : two.join("&");
  }
  // Without a match, preview the same first and newest sources as blendQuote.
  function amalgam(arts) {
    const u = [...new Set(arts)].filter((a) => SPRITES[a]);
    if (u.length < 2) return u[0] || arts[0];
    const a = u[0], b = u.at(-1);
    return TRAINING_PRINTS.get(pairKey(a, b))?.art || b;
  }
  // The pixels and colours of copy number `copy` of a picture. Kept light on purpose: it has to stay readable as what it was.
  // mixed: it is already two things in one, which is joke enough, so less is done to it.
  function wrongly(g, copy, mixed) {
    seed = (Math.imul(copy | 0, 2654435761) >>> 0) || 1;
    rnd(); rnd();
    let a = g.idx.slice();
    const rgb = g.rgb.slice();
    const also = [mirror, stretch, stretch, slide, slide, wave, melt, smear, recolour, recolour, recolour];
    const todo = new Set();
    if (rnd() < (mixed ? 0.25 : 0.72)) todo.add(stamp); // the joke is the three eyes and the two locks, so most copies have one
    for (let n = mixed ? pick([0, 0, 1]) : todo.size ? pick([0, 1, 1, 2]) : pick([1, 2, 2]); n > 0; n--) todo.add(pick(also));
    for (const fn of [stamp, mirror, stretch]) if (todo.has(fn)) a = fn(a, g); // first what is on it,
    if (todo.has(recolour)) recolour(a, g, rgb);                               // then what colour it is,
    a = lean(a, g);                                                            // then how it sits,
    for (const fn of [slide, wave, melt, smear]) if (todo.has(fn)) a = fn(a, g); // then what the printer did to it
    return { a, rgb };
  }

  // Draw `art` on a canvas (the name of a thing, or anything gridOf can read). copy = 0 is the real thing; any other
  // number is a copy, a different one for every number.
  // mix: the things its printer has been given (their names, `art` among them). Then the copy is of `art` and one of
  // the others together.
  let tiny = null, tinyX = null, img = null;
  function small() { // a canvas the size of a picture, to build one on a pixel at a time
    if (tiny) return !!img;
    tiny = document.createElement("canvas");
    tiny.width = tiny.height = N;
    tinyX = tiny.getContext && tiny.getContext("2d", { willReadFrequently: true });
    img = tinyX && tinyX.createImageData ? tinyX.createImageData(N, N) : null;
    return !!img;
  }
  // Each print has the same key on the scanner, in a blend and at checkout.
  // The sprite sheets share one layout, eight pictures across.
  const editions = {};
  if (typeof Image !== "undefined") {
    const sheets = new Map();
    // All pairs now have a sheet. Only fetch the original 1 MB collection
    // if a missing sheet leaves a gap.
    let fallbackRequested = false;
    function originalDrawings() {
      if (fallbackRequested || drawn()) return;
      fallbackRequested = true;
      const script = document.createElement("script");
      script.src = "js/hybrids.js";
      document.head.append(script);
    }
    for (const result of PRINT_BY_ART.values()) {
      const file = result.edition || result.pack || "discoveries";
      if (!sheets.has(file)) {
        const image = new Image();
        image.onerror = originalDrawings;
        image.src = "assets/editions/" + file + ".png";
        sheets.set(file, image);
      }
      const arts = result.art === "vault" ? ["diary", "album"] : result.parents;
      editions[result.art] = { image: sheets.get(file), arts, tile: result.tile ?? 0 };
    }
    for (const [key, result] of DISCOVERIES) editions[result.art].arts = key.split("+");
  }
  // Decode a tile once into the same palette grid as any source. This
  // keeps the printer's stretch, colour errors and other mutations intact.
  function readPrint({ image, tile }) {
    tinyX.clearRect(0, 0, N, N);
    tinyX.drawImage(image, tile % 8 * N, Math.floor(tile / 8) * N, N, N, 0, 0, N, N);
    const pixels = tinyX.getImageData(0, 0, N, N).data;
    const idx = new Uint8Array(N * N), rgb = [], inks = new Map();
    for (let i = 0; i < idx.length; i++) {
      const k = i * 4;
      if (!pixels[k + 3]) continue;
      const key = pixels[k] << 16 | pixels[k + 1] << 8 | pixels[k + 2];
      if (!inks.has(key)) inks.set(key, rgb.push([pixels[k], pixels[k + 1], pixels[k + 2]]));
      idx[i] = inks.get(key);
    }
    return gridFrom(idx, rgb);
  }
  // The miniature and its receipt must choose the same partner in a multi-input printer.
  function copySubject(art, copy, mix) {
    const others = copy && mix ? mix.filter((m) => m !== art && SPRITES[m]) : [];
    return others.length ? amalgam([art, others[(Math.imul(copy | 0, 40503) >>> 0) % others.length]]) : art;
  }
  function draw(canvas, art, copy = 0, mix, size = W) {
    canvas.width = canvas.height = size;
    const out = canvas.getContext && canvas.getContext("2d");
    if (!out || !out.drawImage || !small()) return canvas; // nowhere to draw
    const subject = copySubject(art, copy, mix);
    const g = gridOf(subject);
    const it = copy ? wrongly(g, copy, subject !== art) : { a: g.idx, rgb: g.rgb }, d = img.data;
    for (let i = 0; i < N * N; i++) {
      const c = it.a[i], o = i * 4;
      if (!c) { d[o + 3] = 0; continue; }
      const p = it.rgb[c - 1];
      d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255;
    }
    tinyX.putImageData(img, 0, 0);
    out.imageSmoothingEnabled = false; // each pixel of it a clean square
    out.drawImage(tiny, 0, 0, size, size);
    return canvas;
  }
  // a new canvas element showing it, px wide on the page
  function make(art, copy, px, mix, size = W) {
    const c = document.createElement("canvas");
    draw(c, art, copy, mix, size);
    if (c.style) { c.style.width = c.style.height = px + "px"; }
    return c;
  }
  // A copy can come out with something extra about it (MODS in data.js): signed, soaked, a bite out of the corner.
  // This draws those onto a finished drawing of it, in place. Most stay inside its outline; a few stick out.
  // They are drawn freely and then snapped back onto the picture's pixels, so they are pixel art as well;
  // lettering is set a pixel at a time, or it would not survive that.
  const GLYPH = { 1: ["010", "110", "010", "010", "111"], "/": ["001", "001", "010", "100", "100"], S: ["111", "100", "111", "001", "111"], A: ["111", "101", "111", "101", "101"],
    M: ["10001", "11011", "10101", "10001", "10001"], P: ["111", "101", "111", "100", "100"], L: ["100", "100", "100", "100", "111"], E: ["111", "100", "111", "100", "111"] };
  const wide = (word) => [...word].reduce((n, ch) => n + GLYPH[ch][0].length + 1, -1);
  function letters(c, word, px, py, fill) { // px, py: its top left corner, in pixels of the picture
    c.fillStyle = fill;
    for (const ch of word) {
      const g = GLYPH[ch];
      g.forEach((row, j) => [...row].forEach((on, i) => { if (on === "1") c.fillRect((px + i) * PX, (py + j) * PX, PX, PX); }));
      px += g[0].length + 1;
    }
  }
  function snap(c) { // back onto the picture's pixels: each one a single colour, and either there or not
    if (!small() || !tinyX.getImageData) return;
    tinyX.clearRect(0, 0, N, N);
    tinyX.imageSmoothingEnabled = true;
    tinyX.drawImage(c.canvas, 0, 0, N, N);
    const d = tinyX.getImageData(0, 0, N, N);
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 120 ? 255 : 0;
    tinyX.putImageData(d, 0, 0);
    c.clearRect(0, 0, W, W);
    c.imageSmoothingEnabled = false;
    c.drawImage(tiny, 0, 0, W, W);
  }
  let spare = null;
  function modify(canvas, ids, seed0, decal = false) {
    const c = canvas.getContext && canvas.getContext("2d");
    if (!c || !c.drawImage) return canvas;
    const N = canvas.width;
    let sd = (seed0 >>> 0) || 1;
    const r = (a = 0, b = 1) => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return a + (b - a) * (sd / 4294967296); };
    const inside = (fn) => { c.save(); c.globalCompositeOperation = decal ? "source-over" : "source-atop"; fn(); c.restore(); }; // only where it already is
    const blob = (px, py, rad, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(px, py, rad, 0, 6.2832); c.fill(); };
    for (const id of ids) {
      if (id === "flipped") { // upside down
        if (!spare) spare = document.createElement("canvas");
        spare.width = spare.height = N;
        spare.getContext("2d").drawImage(canvas, 0, 0);
        c.clearRect(0, 0, N, N);
        c.save(); c.translate(N, N); c.rotate(Math.PI); c.drawImage(spare, 0, 0); c.restore();
      } else if (id === "gold") inside(() => { // plated, with a streak of shine
        const g = c.createLinearGradient(0, 0, N, N);
        g.addColorStop(0, "#fff2ad"); g.addColorStop(0.5, "#f0b429"); g.addColorStop(1, "#a86a12");
        c.globalAlpha = 0.72; c.fillStyle = g; c.fillRect(0, 0, N, N);
        c.globalAlpha = 0.55; c.fillStyle = "#ffffff";
        c.beginPath(); c.moveTo(N * 0.3, 0); c.lineTo(N * 0.46, 0); c.lineTo(N * 0.16, N); c.lineTo(0, N); c.fill();
      });
      else if (id === "shiny") inside(() => { // a rainbow sheen
        const g = c.createLinearGradient(0, N, N, 0);
        [330, 30, 70, 150, 200, 265, 330].forEach((h, i) => g.addColorStop(i / 6, `hsl(${h} 95% 68%)`));
        c.globalAlpha = 0.5; c.fillStyle = g; c.fillRect(0, 0, N, N);
        c.globalAlpha = 0.45; c.fillStyle = "#ffffff";
        for (const o of [0.18, 0.62]) { c.beginPath(); c.moveTo(N * (o + 0.2), 0); c.lineTo(N * (o + 0.29), 0); c.lineTo(N * (o - 0.05), N); c.lineTo(N * (o - 0.14), N); c.fill(); }
      });
      else if (id === "glitter") { // sparkles, all over and a little beyond
        for (let i = 0; i < 11; i++) { // each a little cross, a pixel or two long, with a dark edge so it shows on anything
          const px = Math.round(r(0.1, 0.9) * 64), py = Math.round(r(0.1, 0.9) * 64), k = i % 3 ? 1 : 2;
          const cross = (grow, fill) => {
            c.fillStyle = fill;
            c.fillRect((px - k - grow) * PX, (py - grow) * PX, (k * 2 + 1 + grow * 2) * PX, (1 + grow * 2) * PX);
            c.fillRect((px - grow) * PX, (py - k - grow) * PX, (1 + grow * 2) * PX, (k * 2 + 1 + grow * 2) * PX);
          };
          cross(1, "#1a1c2c"); cross(0, ["#ffffff", "#ffcd75", "#73eff7"][i % 3]);
        }
      } else if (id === "signed") inside(() => { // somebody's signature across the bottom
        const y0 = N * r(0.66, 0.76), x0 = N * 0.14;
        const pen = (w, col) => {
          c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = "round";
          c.beginPath(); c.moveTo(x0, y0);
          c.bezierCurveTo(x0 + N * 0.08, y0 - N * 0.2, x0 + N * 0.14, y0 + N * 0.16, x0 + N * 0.22, y0 - N * 0.02);
          c.bezierCurveTo(x0 + N * 0.27, y0 - N * 0.14, x0 + N * 0.32, y0 + N * 0.1, x0 + N * 0.4, y0 - N * 0.03);
          c.bezierCurveTo(x0 + N * 0.46, y0 - N * 0.1, x0 + N * 0.5, y0 + N * 0.05, x0 + N * 0.62, y0 - N * 0.06);
          c.moveTo(x0 - N * 0.02, y0 + N * 0.1); c.quadraticCurveTo(x0 + N * 0.3, y0 + N * 0.16, x0 + N * 0.7, y0 + N * 0.06);
          c.stroke();
        };
        pen(13, "rgba(244,244,244,0.9)"); pen(6, "#3b5dc9");
      });
      else if (id === "rare") { // a seal in the corner: one of one
        const px = N * 0.77, py = N * 0.23;
        c.fillStyle = "#1a1c2c";
        c.beginPath();
        for (let q = 0; q < 16; q++) { const a = (q * Math.PI) / 8, rad = q % 2 ? 30 : 37; c.lineTo(px + Math.cos(a) * rad, py + Math.sin(a) * rad); }
        c.closePath(); c.fill();
        c.fillStyle = "#b13e53";
        c.beginPath();
        for (let q = 0; q < 16; q++) { const a = (q * Math.PI) / 8, rad = q % 2 ? 26 : 33; c.lineTo(px + Math.cos(a) * rad, py + Math.sin(a) * rad); }
        c.closePath(); c.fill();
        letters(c, "1/1", Math.round(px / PX) - 5, Math.round(py / PX) - 2, "#f4f4f4");
      } else if (id === "haunted") { // gone a sickly green, with a ghost on it
        inside(() => { c.globalAlpha = 0.34; c.fillStyle = "#57f5a6"; c.fillRect(0, 0, N, N); });
        const gx = N * 0.24, gy = N * 0.3, w = 26, h = 34;
        c.fillStyle = "#f4f4f4"; c.strokeStyle = "#1a1c2c"; c.lineWidth = 4;
        c.beginPath(); c.arc(gx, gy, w, Math.PI, 0);
        c.lineTo(gx + w, gy + h);
        for (let q = 0; q < 4; q++) c.quadraticCurveTo(gx + w - (q + 0.5) * (w / 2), gy + h - (q % 2 ? -9 : 9), gx + w - (q + 1) * (w / 2), gy + h);
        c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "#1a1c2c"; c.fillRect(gx - 13, gy - 8, 6, 9); c.fillRect(gx + 6, gy - 8, 6, 9);
      } else if (id === "soggy") { // soaked through, and dripping
        inside(() => {
          c.globalAlpha = 0.3; c.fillStyle = "#3f8fe0"; c.fillRect(0, 0, N, N);
          c.globalAlpha = 0.28;
          for (let i = 0; i < 5; i++) { c.fillStyle = "#1f5fb5"; c.beginPath(); c.ellipse(r(0.15, 0.85) * N, r(0.2, 0.9) * N, r(14, 30), r(10, 22), r(0, 3), 0, 6.2832); c.fill(); }
        });
        for (let i = 0; i < 4; i++) {
          const px = N * (0.2 + i * 0.2 + r(-0.04, 0.04)), py = N * r(0.84, 0.93), k = r(6, 10);
          c.fillStyle = "#41a6f6"; c.strokeStyle = "#1a1c2c"; c.lineWidth = 3.5;
          c.beginPath(); c.moveTo(px, py - k * 2.1); c.quadraticCurveTo(px + k * 1.25, py, px, py + k); c.quadraticCurveTo(px - k * 1.25, py, px, py - k * 2.1);
          c.fill(); c.stroke();
        }
      } else if (id === "burnt") inside(() => { // charred from the edges in
        c.fillStyle = "rgba(120,66,22,0.32)"; c.fillRect(0, 0, N, N); // scorched all over
        const g = c.createRadialGradient(N / 2, N / 2, N * 0.08, N / 2, N / 2, N * 0.5);
        g.addColorStop(0, "rgba(40,18,6,0)"); g.addColorStop(0.5, "rgba(40,18,6,0.55)"); g.addColorStop(1, "rgba(12,6,3,0.97)");
        c.fillStyle = g; c.fillRect(0, 0, N, N);
        for (let i = 0; i < 7; i++) blob(r(0.15, 0.85) * N, r(0.15, 0.85) * N, r(7, 17), "rgba(12,6,3,0.82)");
        for (let i = 0; i < 9; i++) { const a = r(0, 6.2832), d = N * r(0.36, 0.5); blob(N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d, r(1.5, 3.5), "#ff8a2b"); }
      });
      else if (id === "stolen") inside(() => { // somebody else's, with the mark still on it
        const word = "SAMPLE", step = wide(word) + 5;
        for (let row = 0; row < 5; row++) for (let col = -1; col < 3; col++) {
          const tx = col * step + (row % 2 ? 9 : -6), ty = 5 + row * 12;
          letters(c, word, tx + 1, ty + 1, "rgba(26,28,44,0.6)");
          letters(c, word, tx, ty, "rgba(244,244,244,0.92)");
        }
      });
      else if (id === "chewed") { // bites out of it
        c.save(); c.globalCompositeOperation = "destination-out";
        const corners = [[0.2, 0.2], [0.8, 0.22], [0.78, 0.8], [0.22, 0.8]].sort(() => r() - 0.5).slice(0, 3);
        for (const [fx, fy] of corners) { // each bite is a row of tooth marks across a corner
          const a0 = Math.atan2(0.5 - fy, 0.5 - fx) + Math.PI / 2;
          for (let q = -1; q <= 1; q++) blob((fx + Math.cos(a0) * q * 0.11) * N, (fy + Math.sin(a0) * q * 0.11) * N, N * r(0.1, 0.125), "#000");
        }
        c.restore();
      } else if (id === "moldy") inside(() => { // growing things
        for (let i = 0; i < 9; i++) {
          const px = r(0.12, 0.88) * N, py = r(0.12, 0.88) * N, k = r(8, 18);
          blob(px, py, k, "rgba(96,140,52,0.9)"); blob(px - k * 0.2, py - k * 0.2, k * 0.6, "rgba(150,190,86,0.9)");
          for (let q = 0; q < 4; q++) blob(px + r(-k, k) * 0.7, py + r(-k, k) * 0.7, 1.6, "rgba(40,70,24,0.9)");
        }
      });
    }
    if (N === W && !decal) snap(c);
    return canvas;
  }
  return { draw, make, modify, amalgam, copySubject, kinds: Object.keys(SPRITES) };
})();
