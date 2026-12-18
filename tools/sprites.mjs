// Turns the pictures in assets/items/*.png into js/sprites.js, and the ones in assets/hybrids/*.png into js/hybrids.js,
// which the game reads.
//
//   node tools/sprites.mjs
//
// The game has no build step and draws everything on canvases, so the pictures are kept as text: for each
// one a short list of colours, and one character a pixel saying which colour it is ("." is see-through).
// That way they are there the moment the page runs, with nothing to wait for, and a copy can be made
// wrong by moving its pixels about. Run this again after adding or changing a picture.
// A picture must be square, 64 pixels a side, with no more than 62 colours.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { inflateSync } from "node:zlib";

const ROOT = new URL("../", import.meta.url).pathname;
const KEY = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const ORDER = ["card", "homework", "diary", "tape", "album", "starter", "painting", "novel", "vase", "voice", "statue", "bonsai", "dinosaur", "game", "laws", "movies", "songs", "wave", "languages", "seeds", "mammoth", "seagod", "itself"]; // the order they turn up in; anything else follows

function decode(buf) { // a PNG, as { w, h, rgba }
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("not a PNG");
  let p = 8, w = 0, h = 0, depth = 0, type = 0, lace = 0, plte = null, trns = null;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), tag = buf.toString("latin1", p + 4, p + 8), body = buf.subarray(p + 8, p + 8 + len);
    if (tag === "IHDR") { w = body.readUInt32BE(0); h = body.readUInt32BE(4); depth = body[8]; type = body[9]; lace = body[12]; }
    else if (tag === "PLTE") plte = body;
    else if (tag === "tRNS") trns = body;
    else if (tag === "IDAT") idat.push(body);
    p += 12 + len;
  }
  if (lace) throw new Error("interlaced PNGs are not read");
  const chans = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  if (!chans || (depth !== 8 && type !== 3)) throw new Error("PNG kind " + type + " at " + depth + " bits is not read");
  const bpp = Math.max(1, (chans * depth) >> 3), stride = Math.ceil((w * chans * depth) / 8);
  const raw = inflateSync(Buffer.concat(idat)), img = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) { // undo the filter on each row
    const f = raw[y * (stride + 1)], row = y * stride;
    for (let i = 0; i < stride; i++) {
      const v = raw[y * (stride + 1) + 1 + i];
      const a = i >= bpp ? img[row + i - bpp] : 0, b = y ? img[row - stride + i] : 0, c = y && i >= bpp ? img[row - stride + i - bpp] : 0;
      let add = 0;
      if (f === 1) add = a; else if (f === 2) add = b; else if (f === 3) add = (a + b) >> 1;
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      img[row + i] = (v + add) & 255;
    }
  }
  const rgba = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4, i = y * stride + x * chans;
    if (type === 6) rgba.set(img.subarray(i, i + 4), o);
    else if (type === 2) { rgba.set(img.subarray(i, i + 3), o); rgba[o + 3] = 255; }
    else if (type === 0) { rgba[o] = rgba[o + 1] = rgba[o + 2] = img[i]; rgba[o + 3] = 255; }
    else if (type === 4) { rgba[o] = rgba[o + 1] = rgba[o + 2] = img[i]; rgba[o + 3] = img[i + 1]; }
    else { // a palette
      const bit = x * depth, n = depth === 8 ? img[y * stride + x] : (img[y * stride + (bit >> 3)] >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
      rgba[o] = plte[n * 3]; rgba[o + 1] = plte[n * 3 + 1]; rgba[o + 2] = plte[n * 3 + 2]; rgba[o + 3] = trns && n < trns.length ? trns[n] : 255;
    }
  }
  return { w, h, rgba };
}

// one picture, as its colours and a character a pixel
function pack(file) {
  const { w, h, rgba } = decode(readFileSync(file));
  if (w !== 64 || h !== 64) throw new Error("it is " + w + "x" + h + ", not 64x64");
  const pal = [];
  let px = "";
  for (let i = 0; i < w * h; i++) {
    if (rgba[i * 4 + 3] < 128) { px += "."; continue; }
    const hex = "#" + [0, 1, 2].map((k) => rgba[i * 4 + k].toString(16).padStart(2, "0")).join("");
    let n = pal.indexOf(hex);
    if (n < 0) { n = pal.length; pal.push(hex); }
    if (n >= KEY.length) throw new Error("it has more than " + KEY.length + " colours");
    px += KEY[n];
  }
  if (px.replace(/\./g, "").length < 200) throw new Error("there is next to nothing in it");
  return { pal, px };
}

const dir = ROOT + "assets/items/";
const names = readdirSync(dir).filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4));
names.sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b));
const out = [];
for (const name of names) {
  let it;
  try { it = pack(dir + name + ".png"); } catch (e) { throw new Error(name + ".png: " + e.message); }
  out.push(`  ${name}: { pal: ${JSON.stringify(it.pal)},\n    px: "${it.px}" },`);
  console.log(name.padEnd(10), it.pal.length, "colours");
}
writeFileSync(ROOT + "js/sprites.js", `// ---------- the pictures of the things it eats ----------
// Made by tools/sprites.mjs from the pictures in assets/items/. Do not edit this by hand: change the picture and run it again.
// Each is 64 pixels square. pal is its colours; px is one character a pixel, left to right and top to bottom,
// saying which colour ("." is see-through, then 0-9, a-z, A-Z in the order of pal). art.js draws them.

const SPRITES = {
${out.join("\n")}
};
`);
console.log("wrote js/sprites.js,", names.length, "pictures");

// The hybrids: two things drawn as one. assets/hybrids/<one>+<other>.png, the two names in the order above. A pair with
// no picture (or a bad one) is simply left out: the game sticks the two things together itself instead.
const hdir = ROOT + "assets/hybrids/", both = [];
let files = [];
try { files = readdirSync(hdir).filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4)); } catch (e) {}
const at = (n) => ORDER.indexOf(n);
files.sort((a, b) => { const [a1, a2] = a.split("+"), [b1, b2] = b.split("+"); return at(a1) - at(b1) || at(a2) - at(b2); });
for (const name of files) {
  const two = name.split("+");
  if (two.length !== 2 || at(two[0]) < 0 || at(two[1]) < 0 || at(two[0]) >= at(two[1])) { console.log("skipped", name + ".png: not two things, in order"); continue; }
  try { const it = pack(hdir + name + ".png"); both.push(`  "${name}": { pal: ${JSON.stringify(it.pal)},\n    px: "${it.px}" },`); }
  catch (e) { console.log("skipped", name + ".png:", e.message); }
}
writeFileSync(ROOT + "js/hybrids.js", `// ---------- two things drawn as one ----------
// Made by tools/sprites.mjs from the pictures in assets/hybrids/, in the same form as sprites.js. Do not edit this by hand.
// For each pair of things, what the two of them are together: what a printer that has been given both prints, and has
// on its screen. This is a big file, so the page loads it last and says when it has arrived.

const HYBRIDS = {
${both.join("\n")}
};
if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event("hybrids"));
`);
console.log("wrote js/hybrids.js,", both.length, "of", (names.length * (names.length - 1)) / 2, "pairs");
