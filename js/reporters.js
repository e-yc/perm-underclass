// The studio picture. All positions are in 160 × 90 broadcast pixels.
const Reporters = (() => {
  const names = ["Penny Post", "Walt Watts", "Kit Vega"];
  const ink = "#171228", white = "#fff6e7", mint = "#71f6ed";
  const { floor, round, sin, cos, sqrt } = Math;
  let c;
  function r(color, x, y, w = 1, h = 1) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function panel(color, x, y, w, h, cut = 1) {
    r(color, x + cut, y, w - cut * 2, h);
    r(color, x, y + cut, w, h - cut * 2);
  }
  function oval(color, x, y, w, h) {
    for (let i = -h; i <= h; i++) {
      const d = round(w * sqrt(1 - i * i / ((h + .3) ** 2)));
      r(color, x - d, y + i, 2 * d + 1);
    }
  }
  function line(color, x, y, u, v, size = 1) {
    const steps = Math.max(Math.abs(u - x), Math.abs(v - y), 1);
    for (let i = 0; i <= steps; i++)
      r(color, round(x + i * (u - x) / steps), round(y + i * (v - y) / steps), size, size);
  }
  // Fill one row at a time to keep diagonal edges on the pixel grid.
  function shape(color, ...p) {
    let top = p[1], bottom = top;
    for (let i = 3; i < p.length; i += 2) {
      top = Math.min(top, p[i]);
      bottom = Math.max(bottom, p[i]);
    }
    const cuts = [];
    for (let y = top; y < bottom; y++) {
      cuts.length = 0;
      for (let j = p.length - 2, i = 0; i < p.length; j = i, i += 2) {
        if ((p[i + 1] > y) !== (p[j + 1] > y)) {
          const t = (y + .5 - p[i + 1]) / (p[j + 1] - p[i + 1]);
          cuts.push(round(p[i] + t * (p[j] - p[i])));
        }
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i < cuts.length; i += 2) r(color, cuts[i], y, cuts[i + 1] - cuts[i], 1);
    }
  }

  // City through the glass, brass rails and the bank of preview monitors.
  function studio() {
    r("#191b41", 0, 0, 160, 90);
    ["#272c65", "#374481", "#5e5998", "#976ba3", "#df8297", "#ffb079"].forEach((color, i) =>
      r(color, 0, 8 + 7 * i, 160, 7));
    r("#f59a90", 0, 40, 160, 2);
    for (let i = 0; i < 25; i++) {
      const x = i * 7, y = 47 - ((i * 11) % 15);
      r("#5f4179", x, y, 7, 10 + 47 - y);
      if (i % 3 === 0) r("#5f4179", x + 3, y - 3, 1, 4);
    }
    for (let i = 0; i < 15; i++) {
      const x = i * 11 - 2, y = 49 - ((i * 17) % 22);
      r("#28285c", x, y, 10, 62 - y);
      r("#413773", x + 7, y, 3, 62 - y);
      r("#28285c", x + 2, y - 2, 6, 2);
      for (let j = y + 2; j < 57; j += 4)
        for (let k = 0; k < 3; k++)
          if ((j + k + i) % 3) r(k === 2 ? "#a87b95" : "#f6ac89", x + 1 + k * 3, j, 1, 2);
    }
    for (const x of [4, 27, 78, 91, 154]) {
      r("#141833", x, 0, 4, 63);
      r("#5562a0", x + 3, 14, 1, 43);
    }
    r("#0f1331", 0, 0, 160, 8);
    r("#505897", 0, 4, 160, 2);
    for (let x = 0; x < 160; x += 24) {
      r("#303862", x, 1, 19, 2);
      r("#7989cf", x + 3, 8, 12, 2);
      r("#c5edff", x + 4, 8, 10);
    }
    r("#0d1734", 0, 57, 160, 23);
    r("#6378b2", 0, 57, 160, 2);
    r("#f59e94", 0, 59, 160);
    for (let x = 0; x < 160; x += 17) {
      panel("#363a70", x, 63, 15, 11);
      r("#205084", x + 1, 64, 13, 8);
      r("#458bc0", x + 2, 65, 8, 2);
      for (let i = 0; i < 5; i++) r("#366cb0", x + 2 + 2 * i, 71, 1, -((i + x) % 4 + 1));
      r("#e26272", x + 2, 75, 2);
    }
    r("#24234b", 0, 77, 160, 3);
    r("#4dc2df", 0, 78, 160);
  }

  function screen(topic, t) {
    c.save();
    c.translate(100, 18);
    panel("#111329", -5, -5, 58, 46, 2);
    panel("#646da1", -4, -4, 56, 43, 2);
    panel("#29254d", -4, -2, 56, 42, 2);
    r("#8b91bf", -2, -4, 51);
    r("#100f28", -2, -2, 52, 39);
    r("#ff6575", 43, 38, 4);
    r("#939dc1", 35, 38, 6);
    const alert = topic === "alert";
    r(alert ? "#5c1739" : "#142250", 0, 0, 48, 35);
    for (let i = 0; i < 48; i += 6) {
      const grid = alert ? "#85213d" : "#23356b";
      r(grid, i, 0, 1, 35);
      if (i < 35) r(grid, 0, i, 48);
    }
    if (topic === "markets") {
      for (let i = 0; i < 7; i++) {
        const h = [4, 9, 7, 11, 16, 12, 20][i] + round(1.5 * sin(t * 2 + i));
        r("#1d709d", 4 + i * 6, 31 - h, 5, h);
        r("#33d8cc", 4 + i * 6, 31 - h, 4, h);
        r(mint, 4 + i * 6, 31 - h, 4, 2);
      }
      r("#9eb6ed", 2, 31, 44);
      const x = [3, 13, 19, 30, 35, 42], y = [20, 11, 15, 6, 10, 3];
      for (const k of [2, 0]) {
        const color = k ? ink : "#ffdb53";
        for (let i = 0; i < 5; i++) line(color, x[i], y[i] + k, x[i + 1], y[i + 1] + k, 2);
        shape(color, 36, 2 + k, 45, 2 + k, 45, 11 + k);
      }
    } else if (alert) {
      for (const y of [0, 31]) for (let x = 0; x < 45; x += 8)
        shape("#ff953c", x, y + 4, x + 3, y, x + 7, y, x + 4, y + 4);
      shape(ink, 24, 3, 43, 30, 5, 30);
      shape("#ffcd46", 24, 4, 41, 29, 7, 29);
      shape("#d73541", 24, 8, 37, 27, 11, 27);
      shape(white, 24, 11, 28, 11, 25, 17, 29, 17, 21, 26, 23, 20, 19, 20);
      for (const x of [2, 42]) r(sin(t * 5) > 0 ? "#fff798" : "#e2533b", x, 14, 4, 4);
    } else if (topic === "tech") {
      for (let i = 0; i < 5; i++) {
        const x = 16 + 4 * i;
        r("#3d98bd", 0, x - 7, 48);
        r("#3d98bd", x, 0, 1, 35);
        r("#caecff", 10, x - 7, 28, 2);
        r("#caecff", x, 4, 2, 27);
        r(mint, (floor(t * 10) + i * 19) % 46, x - 7, 2);
      }
      panel(ink, 12, 5, 24, 25, 2);
      panel("#45d9bf", 13, 6, 22, 22, 2);
      panel("#0b717c", 15, 8, 18, 18);
      panel("#162947", 17, 10, 14, 14);
      r(mint, 19, 14, 3, 4); r(mint, 26, 14, 3, 4);
      r(mint, 22, 20, 4);
      r(white, 14, 7, 5);
    } else if (topic === "world") {
      oval("#72dbec", 24, 17, 15, 15);
      oval("#305ccf", 24, 17, 14, 14);
      oval("#4097f3", 22, 15, 12, 12);
      shape("#79de8f", 14, 8, 19, 5, 26, 5, 24, 9, 20, 9, 24, 12, 19, 17, 19, 21, 13, 17, 11, 12);
      shape("#8be4a1", 18, 18, 25, 19, 28, 22, 22, 29, 21, 24);
      shape("#49bf83", 30, 8, 35, 10, 37, 16, 33, 18, 31, 25, 28, 17, 33, 13, 27, 12);
      for (let i = -21; i <= 21; i++) {
        const y = round(17 - i * .35), h = round(6 * sqrt(1 - (i / 21) ** 2));
        if (Math.abs(i) >= 15) r("#f2ad4f", 24 + i, y - h);
        r("#fff3a0", 24 + i, y + h);
      }
      const a = t * 1.1;
      if (sin(a) > 0 || Math.abs(cos(a)) > .73)
        panel(white, 22 + round(cos(a) * 21), 15 + round(6 * sin(a) - cos(a) * 7), 5, 5);
    } else {
      r("#508bd0", 0, 0, 48, 35);
      r("#77b9e4", 0, 11, 48, 19);
      oval("#ffda67", 38, 8, 5, 5);
      r("#248c77", 0, 26, 48, 9);
      for (const x of [6, 41]) {
        r("#582d3e", x - 1, 21, 3, 9);
        oval("#075e67", x, 19, 5, 7);
        oval("#42bd76", x - 1, 17, 4, 5);
      }
      r("#712844", 10, 17, 26, 13);
      r("#ffd087", 11, 17, 24, 12);
      r("#b3474d", 29, 6, 4, 9);
      shape("#992741", 6, 19, 23, 4, 40, 19);
      shape("#ff6754", 7, 17, 23, 4, 39, 17);
      shape("#ffdfa0", 12, 18, 23, 9, 34, 18);
      for (const x of [13, 28]) {
        r("#71405b", x, 20, 5, 6); r("#fffdaf", x + 1, 21, 3, 4);
      }
      r("#5a3254", 20, 20, 6, 9);
      r("#ffda72", 24, 24);
      r("#ffeecb", 22, 13, 3, 3);
      shape("#e2a57b", 20, 30, 26, 30, 31, 35, 16, 35);
      const drift = floor(t * 3) % 5;
      r("#d7efff", 30 + drift, 5 - drift, 3, 2);
    }
    c.restore();
  }

  // Each palette goes from key light to shadow.
  const skins = [
    ["#ffe1ae", "#ffbc8c", "#e78867", "#ae524a"],
    ["#e99b64", "#bc6546", "#974038", "#622739"],
    ["#ffce90", "#ef9c65", "#d4704f", "#984149"]
  ];
  const jackets = [
    ["#79f6dd", "#2bbaba", "#177796", "#284d79"],
    ["#8298e4", "#4763af", "#343e80", "#26214d"],
    ["#fff198", "#ffb933", "#ec7130", "#98274f"]
  ];

  function torso(id) {
    const [light, main, mid, dark] = jackets[id], [,, neck, shade] = skins[id];
    // The two lapels catch different studio lights.
    shape(ink, -43, 86, -38, 68, -34, 63, -13, 54, -9, 50, 10, 50, 15, 54, 36, 63, 41, 69, 45, 86);
    shape(dark, -41, 85, -36, 68, -32, 64, -12, 55, 12, 55, 35, 65, 39, 70, 43, 85);
    shape(main, -40, 85, -36, 68, -32, 64, -11, 54, 10, 55, 33, 65, 36, 70, 38, 85);
    shape(light, -40, 84, -36, 68, -32, 64, -12, 55, -19, 61, -32, 67, -36, 78);
    shape(mid, 27, 85, 31, 68, 37, 79, 38, 85);
    shape(mid, -30, 85, -27, 70, -25, 82, -12, 85);
    shape(dark, -14, 54, 14, 54, 3, 85, -2, 85);
    r(shade, -8, 47, 17, 17);
    shape(neck, -7, 51, -2, 55, 6, 56, 6, 66, -7, 66);
    if (id === 1) {
      shape("#b2d9f7", -11, 54, 0, 61, 10, 54, 4, 83, -4, 83);
      shape("#eb3f59", -1, 64, 2, 64, 6, 82, -5, 82);
      shape("#972242", -5, 61, 6, 61, 2, 67, -1, 67);
      shape(white, -9, 52, 0, 60, -7, 68, -13, 55);
      shape(white, 9, 52, 0, 60, 7, 68, 13, 55);
      shape("#ff7684", 17, 73, 23, 70, 26, 73);
      r(dark, 16, 73, 12, 2);
    } else if (id === 0) {
      shape(white, -10, 60, 0, 69, 10, 60, 2, 84, -2, 84);
      for (let i = -3; i <= 3; i++) panel(white, i * 3 - 1, 64 - floor(i * i / 2), 3, 3);
    } else {
      panel(ink, -10, 55, 21, 13, 2);
      r("#453052", -9, 58, 13, 2);
      shape(ink, -10, 64, 10, 64, 3, 82, -3, 82);
      line("#ffcf5f", -8, 63, 0, 71);
      line("#ffcf5f", 8, 63, 0, 71);
      panel(white, -2, 69, 5, 5);
    }
    for (const side of [1, -1]) {
      c.save(); c.scale(side, 1);
      shape(dark, 10, 53, 22, 61, 17, 63, 22, 66, 5, 84, 0, 84);
      shape(side === 1 ? mid : main, 10, 52, 21, 60, 15, 63, 20, 65, 2, 84);
      line(side === 1 ? main : light, 10, 53, 17, 58);
      line(side === 1 ? main : light, 18, 66, 8, 76);
      c.restore();
    }
    panel(ink, -17, 65, 5, 5); r("#8e9ab9", -16, 66, 3);
    line(ink, -15, 69, -12, 73);
  }

  function hairBack(id) {
    if (id === 0) {
      oval(ink, -1, 27, 26, 24);
      panel(ink, -27, 25, 52, 32, 6);
      oval("#732139", -1, 27, 24, 22);
      panel("#87263d", -25, 26, 48, 29, 5);
      for (const k of [-1, 1]) {
        c.save(); c.scale(k, 1);
        shape(ink, 17, 26, 26, 26, 27, 42, 32, 48, 28, 54, 19, 59, 8, 55);
        shape("#6d203d", 19, 27, 24, 27, 26, 44, 30, 48, 27, 52, 21, 56, 14, 55);
        shape("#be383d", 23, 29, 25, 42, 29, 48, 25, 50, 20, 48);
        line("#f47a45", 24, 43, 27, 47);
        c.restore();
      }
    } else if (id === 1) {
      panel(ink, -23, 8, 45, 33, 7);
    } else {
      oval(ink, 10, 12, 13, 10);
      oval("#422450", 10, 12, 11, 8);
      shape("#8f4f96", 3, 9, 8, 4, 15, 4, 17, 6, 11, 6, 6, 10);
      line("#ff6077", 19, 8, 6, 15, 3);
      oval(ink, -1, 29, 25, 22);
      oval("#3d2557", -1, 29, 23, 20);
    }
  }

  function hairFront(id) {
    if (id === 0) {
      shape(ink, -24, 33, -26, 19, -19, 9, -11, 4, 4, 3, 15, 7, 21, 12, 25, 22, 21, 34, 16, 29, 11, 17, 2, 23, -12, 26, -18, 33);
      shape("#aa3036", -24, 29, -24, 19, -18, 10, -10, 6, 5, 5, 17, 10, 22, 17, 22, 29, 17, 25, 12, 14, 3, 20, -11, 24, -18, 30);
      shape("#e95036", -23, 23, -18, 12, -10, 7, 5, 5, 12, 8, 4, 16, -11, 21, -17, 26);
      shape("#ff9150", -20, 18, -12, 10, -4, 8, 7, 8, 2, 11, -9, 13);
      r("#ffe188", -10, 10, 5, 2); r("#ffb45c", -4, 9, 4);
      shape("#f06637", 13, 10, 18, 12, 21, 19, 21, 24, 17, 18);
      line("#87253a", -20, 23, -11, 16);
      line("#ffac61", -14, 20, -4, 16);
    } else if (id === 1) {
      shape(ink, -22, 34, -23, 17, -26, 13, -21, 13, -18, 7, 2, 3, 15, 6, 21, 13, 22, 32, 17, 32, 15, 20, 4, 18, -13, 21, -18, 33);
      shape("#827993", -20, 32, -21, 16, -14, 11, 13, 9, 20, 15, 20, 31, 18, 31, 16, 19, 5, 16, -14, 19, -18, 31);
      shape("#d9d7de", -19, 25, -20, 16, -23, 14, -18, 13, -16, 8, 3, 5, 14, 7, 18, 13, 14, 15, 3, 13, -12, 17);
      shape(white, -19, 14, -15, 10, -6, 7, 7, 6, 13, 9, 2, 8, -10, 11);
      line("#9895b1", -13, 15, -3, 11);
      line("#f8e5d1", 17, 15, 19, 22, 2);
    } else {
      shape(ink, -24, 34, -24, 21, -14, 12, 0, 8, 15, 12, 21, 18, 23, 34, 18, 38, 14, 22, 9, 18, 4, 24, -8, 27, -4, 22, -15, 28, -17, 39);
      shape("#372451", -22, 29, -22, 21, -13, 13, 1, 10, 15, 14, 20, 19, 21, 33, 18, 30, 15, 21, 9, 16, 4, 22, -4, 24, 1, 18, -14, 25, -18, 31);
      shape("#62448b", -21, 23, -15, 15, -5, 12, 6, 12, 1, 15, -10, 17);
      r("#a77bbe", -12, 15, 6, 2); r("#8757ac", -16, 17, 4, 2);
      line("#ff5277", 17, 17, 12, 22, 2); line("#ffca60", 20, 19, 15, 24, 2);
    }
  }

  // Mouth poses. Width and opening vary independently, with brief rests.
  const vowels = [1, 2, 1, 3, 3, 0, 2, 1, 1, 0, 2, 3, 1, 0, 0, 1, 2, 3, 2, 0, 4, 4, 1, 0];
  function face(id, t, speaking, urgent) {
    const [key, skin, low, shade] = skins[id], walt = id === 1, kit = id === 2;
    hairBack(id);
    const beat = t + id * .73;
    const sound = speaking ? vowels[floor(beat * 9 + .55 * sin(beat * 2)) % vowels.length] : 0;
    const jaw = walt ? 15 : kit ? 12 : 11, bottom = (walt ? 57 : 55) + (sound === 3 ? 1 : 0);
    for (const side of [-1, 1]) {
      const x = side * 19;
      panel(ink, x - 4, 31, 9, 12, 2);
      panel(low, x - 3, 33, 7, 8, 2);
      r(shade, x - 1, 35, 3, 4);
      if (!walt) {
        panel(ink, x - 3, 40, 7, 7, 2);
        panel(kit ? "#ffc443" : mint, x - 2, 41, 5, 5);
        r(white, x - 1, 42, 2, 2);
      }
    }
    shape(ink, -21, 25, -13, 11, 11, 11, 21, 24, 19, 43, jaw, 50, 6, bottom + 1, -6, bottom + 1, -jaw, 50, -19, 43);
    shape(low, -19, 25, -12, 12, 10, 12, 19, 24, 17, 43, jaw - 1, 49, 5, bottom - 1, -5, bottom - 1, 1 - jaw, 49, -17, 42);
    shape(skin, -18, 26, -12, 13, 9, 13, 15, 24, 14, 42, jaw - 4, 48, 3, bottom - 3, -6, bottom - 3, 1 - jaw, 48, -17, 41);
    shape(key, -18, 29, -15, 21, -10, 20, -15, 29, -15, 39, -12, 45, -16, 41);
    r(key, -2, 21, 9, 2);
    hairFront(id);

    // Usually looking down the lens, with short glances at the autocue.
    const blink = Math.min((beat + .92) % 3.87, (beat + 1.23) % 7.74);
    const look = beat % 6.1 > 5.55 ? 2 : beat % 9 > 8.5 ? -1 : 0;
    const lift = speaking && sin(beat * 3.4) > .65 ? 1 : 0;
    const brow = walt ? "#4a2636" : kit ? "#352040" : "#86273b";
    for (const side of [-1, 1]) {
      const x = side * (walt ? 9 : 8);
      const y = 28 - lift - (side === 1 && !walt ? 1 : 0);
      line(brow, x - 4 * side, urgent ? y : y - 1, x + 2 * side, y - 2, 2);
      line(brow, x + 2 * side, y - 2, x + 5 * side, y);
      if (walt) r("#f3caad", x - 3, y - 2, 6);
      if (blink < .12) {
        r(ink, x - 4, 34, 9, 2);
        r(shade, x - 3, 36, 6);
      } else {
        const lid = blink < .19 ? 2 : 0;
        panel(white, x - 5, 30 + lid, 11, 7 - lid, 2);
        const iris = x + look;
        r(walt ? "#724133" : kit ? "#744059" : "#1d6b70", iris - 2, 30 + lid, 5, 7 - lid);
        r(ink, iris - 2, 30 + lid, 5, 5 - lid);
        r(white, iris - 1, 31 + lid, 2, 2);
        r(ink, x - 4, 29 + lid, 9, 2);
        r(ink, x + (side < 0 ? -5 : 5), 31 + lid, 1, 2);
        if (!walt) r(ink, x + (side < 0 ? -6 : 4), 29 + lid, 3);
        r(shade, x - 3, 37, 6);
      }
      if (walt) {
        r(ink, x - 8, 28, 17, 2);
        r(ink, x - 7, 38, 15, 2);
        r(ink, x - 8, 29, 2, 9); r(ink, x + 7, 29, 2, 9);
        r("#ffe6a8", x - 7, 28, 5);
        r("#becdf1", x - 6, 30, 2, 3);
        r(ink, -2, 31, 5, 2);
        r(ink, x + side * 9 - 1, 29, 3, 2);
      } else {
        r(kit ? "#d95e54" : "#fa846f", x - 3 + side * 2, 39, 7, 2);
        if (kit) {
          r(shade, x, 39); r(shade, x + side * 4, 40); r(shade, x + side * 2, 42);
        }
      }
    }
    shape(low, 0, 33, 3, 39, 2, 41, -2, 41, -3, 39);
    r(key, -2, 38, 3, 2);
    r(shade, -2, 41, 5);
    r(low, -3, bottom - 5, 6);
    const y = walt ? 47 : 45, lip = walt ? "#632336" : "#b02e49";
    if (!sound) {
      r(lip, -5, y, 10, 2);
      r(ink, -5, y, 10);
      const corners = urgent ? y + 1 : y - 1;
      r(ink, -6, corners, 2); r(ink, 5, corners, 2);
    } else {
      const w = [0, 6, 5, 4, 3][sound], h = [0, 3, 5, 6, 5][sound];
      panel(lip, -w - 1, y - 2, 2 * w + 2, h + 2, 2);
      panel("#381529", -w, y - 1, w * 2, h);
      if (sound !== 4) r(white, 1 - w, y - 1, 2 * w - 2, sound === 1 ? 1 : 2);
      if (h > 3) r("#f06568", 2 - w, y + h - 3, w * 2 - 4, 2);
    }
    if (walt) {
      shape("#43273b", -10, 48, -8, 44, -4, 42, 4, 42, 8, 44, 10, 48, 5, 46, 0, 45, -6, 46);
      r("#a98b94", -6, 43, 5); r("#74607a", 1, 43, 4);
    }
  }

  function newsdesk(id) {
    r("#21182f", 0, 82, 160, 8);
    r("#8c5272", 0, 82, 160, 5);
    r("#e0908d", 0, 82, 160);
    r("#513254", 0, 86, 160);
    r("#ffb476", 0, 87, 160);
    oval("#542f51", 49, 84, 28, 1);
    shape("#aaa8c9", 35, 80, 67, 79, 71, 85, 31, 86);
    shape(white, 38, 79, 64, 79, 69, 84, 34, 84);
    r("#bcb6d2", 41, 80, 18); r("#bcb6d2", 41, 82, 22);
    line("#4b3461", 55, 80, 68, 83, 2);
    r("#f6bc55", 64, 82, 3);
    // Enamel mug in the anchor's jacket color.
    const [shine, body, dark] = jackets[id];
    oval("#4d2b50", 105, 84, 12, 1);
    panel(ink, 109, 72, 9, 9, 2);
    panel(body, 109, 73, 8, 7, 2);
    r(ink, 111, 75, 4, 3);
    panel(ink, 97, 70, 16, 15, 2);
    panel(dark, 98, 71, 14, 13);
    r(body, 98, 72, 11, 11);
    r(shine, 99, 73, 2, 8);
    r(white, 98, 71, 14);
    r(white, 104, 75, 4, 3); r(white, 105, 74, 2, 5);
  }

  function draw(canvas, anchor, seconds, speaking, topic) {
    c = canvas.getContext("2d");
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    studio();
    screen(topic, seconds);
    c.save();
    const breath = round(.6 * sin(seconds * 1.9));
    c.translate(52, breath);
    torso(anchor);
    const nod = speaking ? round(.82 * sin(seconds * 4.8) + .38 * sin(seconds * 8)) : 0;
    c.translate(round(sin(seconds * 1.4 + anchor)), nod);
    face(anchor, seconds, speaking, topic === "alert");
    c.restore();
    newsdesk(anchor);
    c.restore();
    c = null;
  }
  return { names, draw };
})();
