// The belt and scanner share Blender meshes. Every new print has one mesh.
// The original assemblies below power the archive's comparison view.
import * as THREE from "../vendor/three.module.min.js";
import { loadMeshes } from "./scanner.js";
import { finishGeometry } from "./finishes.js";
import { addPrintMods } from "./print-mods.js";

export async function loadMiniatures() {
  return loadMeshes(new URL("../assets/miniatures.glb", import.meta.url));
}

export function lightPrints(scene) {
  const lamp = new THREE.DirectionalLight(0xfff4e0, 1.9);
  lamp.position.set(-.6, .62, 1);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8f96a3, 1.7), lamp);
}

export const PRINT_BRIGHTNESS = 1.35;

// Position in fractions of a print, scale, and optional z roll and y turn in degrees.
const part = (name, x = 0, y = 0, z = 0, size = 1, roll = 0, turn = 0) =>
  ({ name, x, y, z, size, roll, turn });
const badge = (body, pin, x, y, z, size, roll = 0) =>
  [part(body), part(pin, x, y, z, size, roll)];
const beside = (a, b) => [part(a, -.19, .06, -.11, .83, 5, 11), part(b, .21, -.09, .12, .71, -6, -9)];
const grow = (pot, base, shoot, size, lip) =>
  [part(pot, 0, -.5 + base/2, 0, base), part(shoot, 0, lip, 0, size)];

// Specific pairings from the illustrated collection. Some carry just a detail
// from the second object, e.g. the diary clasp or the baseball from the card.
const pairs = new Map();
function pose(a, b, parts) {
  pairs.set([a, b].sort().join("+"), parts);
}
pose("card", "album", badge("album", "card", -.21, .04, .18, .45, 8));
pose("card", "statue", badge("statue", "baseball", -.22, -.29, .22, .38));
pose("card", "painting", badge("painting", "card", 0, 0, .14, .76));
pose("card", "tape", badge("tape", "card", -.26, .13, .13, .43, 7));
pose("diary", "album", beside("diary", "album"));
pose("diary", "itself", badge("itself", "lock", 0, -.23, .36, .37));
pose("homework", "starter", beside("starter", "homework"));
pose("homework", "laws", badge("laws", "pencil", .24, .01, .18, .85));
pose("album", "painting", beside("album", "painting"));
pose("album", "movies", badge("movies", "album", 0, -.15, .12, .76));
pose("painting", "novel", beside("painting", "novel"));
pose("painting", "vase", beside("painting", "vase"));
pose("painting", "wave", badge("painting", "breaker", 0, -.19, .11, .73));
pose("novel", "diary", badge("novel", "lock", 0, -.09, .26, .44));
pose("novel", "voice", beside("novel", "voice"));
pose("novel", "movies", badge("movies", "ribbon", 0, -.18, .09, .58));
pose("tape", "voice", [part("tape", 0, -.22, 0, .88), part("capsule", 0, .255, 0, .55)]);
pose("tape", "songs", badge("songs", "tape", .15, -.13, .12, .68, -12));
pose("tape", "movies", badge("movies", "tape", 0, -.17, .12, .72));
pose("vase", "bonsai", grow("vase", .56, "canopy", .64, .28));
pose("statue", "dinosaur", beside("statue", "dinosaur"));
pose("dinosaur", "game", badge("game", "skull", .14, .11, .20, .54, 7));
pose("dinosaur", "mammoth", [part("mammoth", .17, .09, -.15, .72), part("dinosaur", -.15, -.19, .21, .77)]);
pose("game", "movies", badge("movies", "controller", 0, -.18, .11, .69));
pose("game", "itself", badge("itself", "controller", 0, -.24, .42, .68, -8));
pose("movies", "songs", [part("songs", 0, -.14, 0, .76), part("clapper", 0, .31, .04, .88)]);
pose("voice", "languages", badge("voice", "languages", -.17, .27, .24, .54, 4));
pose("laws", "languages", badge("laws", "languages", .22, .18, .17, .61, -7));
pose("bonsai", "seeds", badge("bonsai", "sprout", .16, -.16, .25, .39, -12));
pose("starter", "seeds", grow("starter", .69, "sprout", .38, .34));
pose("wave", "seagod", badge("seagod", "breaker", -.12, -.21, .22, .77));
pose("statue", "seagod", beside("statue", "seagod"));
pose("seagod", "itself", [part("itself", 0, -.08, 0, .86), part("trident", 0, .32, -.27, .41)]);
pose("itself", "seeds", badge("itself", "sprout", .26, .31, -.14, .41, -12));

pose("homework", "movies", [part("homework", 0, -.13, 0, .77), part("clapper", 0, .32, .04, .82)]);
pose("tape", "bonsai", [part("tape", 0, -.23, 0, .82), part("canopy", 0, .22, 0, .8)]);
pose("game", "bonsai", [part("game", 0, -.17, 0, .72), part("canopy", 0, .31, 0, .59)]);
pose("seeds", "dinosaur", badge("seeds", "skull", -.01, -.16, .23, .45));
pose("wave", "itself", badge("itself", "breaker", .12, -.12, .26, .73));
pose("songs", "wave", badge("songs", "breaker", 0, 0, .05, .49));
pose("songs", "dinosaur", badge("songs", "skull", 0, .01, .07, .44));
pose("statue", "songs", [part("statue"), part("notes", .22, .26, .04, .4, -13)]);
pose("tape", "vase", badge("vase", "tape", 0, -.14, .31, .65));
pose("diary", "vase", badge("vase", "lock", 0, -.15, .33, .4));
pose("card", "vase", badge("vase", "card", 0, -.15, .33, .45));
pose("dinosaur", "itself", badge("itself", "skull", 0, .08, -.14, .47, -5));
pose("voice", "itself", badge("itself", "capsule", .32, -.05, .31, .61, -16));

// Everyday misprints use available space on the label, cover or screen.
const tokens = {
  card: "baseball", diary: "lock", homework: "pencil", game: "controller",
  novel: "ribbon", songs: "notes", seeds: "sprout", seagod: "trident",
};
const mounts = {
  songs: [0, 0, .06, .49], tape: [.04, .03, .12, .41], album: [.21, .01, .17, .43],
  movies: [0, -.17, .1, .48], painting: [.21, -.16, .12, .48], wave: [.19, -.16, .13, .48],
  itself: [0, .12, -.14, .44], game: [.09, .04, .14, .52], vase: [0, -.14, .32, .45],
  starter: [0, -.1, .34, .48], mammoth: [.24, -.23, .33, .42], bonsai: [0, -.26, .28, .37],
  laws: [.08, .07, .1, .48], novel: [.18, -.16, .26, .47], diary: [-.03, .06, .18, .43],
  homework: [-.02, -.05, .1, .54],
};

export function assembly(subject) {
  const [a, b] = subject.split(/[+&]/);
  if (!b) return [part(a)];
  const posed = pairs.get([a, b].sort().join("+"));
  if (posed) return posed;
  const [base, detail] = tokens[a] ? [b, a] : [a, b];
  if (tokens[detail]) {
    const [x, y, z, size] = mounts[base] || [.19, -.18, .24, .5];
    return badge(base, tokens[detail], x, y, z, size, -8);
  }
  if (b === "languages") return badge(a, b, .23, .23, .21, .59, -6);
  if (a === "tape") return beside(b, a);
  return beside(a, b);
}

// Planar UVs are used only for the extra ink on modified copies. Preserve the
// full mesh and its vertex paint, including the backs, bores and cavities.
function inkCoordinates(geo) {
  if (geo.hasAttribute("uv")) return;
  const p = geo.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = .5 + p.getX(i);
    uv[i * 2 + 1] = .5 + p.getY(i);
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

export function dressPrint(group, material, meshes, subject, modified, finish) {
  const parts = assembly(subject);
  if (!parts.every(p => meshes.has(p.name))) return false;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i], geo = finishGeometry(meshes.get(p.name), finish);
    if (modified) inkCoordinates(geo);
    if (!group.children[i]) group.add(new THREE.Mesh(geo, material));
    const mesh = group.children[i];
    mesh.geometry = geo;
    mesh.visible = true;
    mesh.position.set(p.x, p.y, p.z);
    mesh.rotation.set(0, p.turn * Math.PI / 180, p.roll * Math.PI / 180);
    mesh.scale.setScalar(p.size);
  }
  if (parts.length === 1 && group.children[1]) group.children[1].visible = false;
  return true;
}

// Project stains, signatures and plating over the vertex paint. Keep body
// details visible under the ink, even with two rolls. The unprinted film
// has 2% alpha. The physical ornaments use UVs outside the print.
export function printMaterial() {
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
  paint.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <map_fragment>", "")
      .replace("#include <color_fragment>", `
        #include <color_fragment>
        #if defined(USE_MAP) && (defined(USE_COLOR) || defined(USE_COLOR_ALPHA))
          if (vMapUv.x >= 0.0 && vMapUv.x <= 1.0) {
            vec4 ink = texture2D(map, vMapUv);
            diffuseColor.rgb = mix(diffuseColor.rgb, ink.rgb * diffuse, .62 * max(0.0, ink.a - 0.02));
          }
        #else
          #include <map_fragment>
        #endif
      `);
  };
  return paint;
}

// Each belt or preview slot keeps at most one reusable ink texture.
export function preparePrint(it, models, quad, seed) {
  const { paint, item: { mods }, w: { copy, subject } } = it;
  // The buyer takes the complete group, including the rolled ornaments.
  // Detach them before dressPrint assigns the next print's one or two parts.
  if (it.ornaments) for (const mesh of it.ornaments) mesh.removeFromParent();
  // The physical ghost, seal, lock and teeth replace the full-face stickers
  // or cutouts. Preserve the original art on the illustrated fallback.
  const decals = mods.filter(id => !["haunted", "rare", "stolen", "chewed"].includes(id));
  const ink = decals.some(id => id !== "flipped");
  const ready = dressPrint(it.m, paint, models, subject, ink, it.item.finish);
  // Apply the same roll again when a late GLB replaces its flat fallback.
  if (it.surface) {
    if (ready) it.surface.set(it.item.finish, mods);
    else it.surface.set();
  }
  it.flipped = ready && mods.includes("flipped");
  if (ready && mods.length) addPrintMods(it, mods);
  if (!ready) {
    it.m.clear();
    it.m.add(new THREE.Mesh(quad, paint));
  }
  let map = null;
  if (ink || !ready) {
    if (!it.ink) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = it.w.raw.width;
      it.ink = new THREE.CanvasTexture(canvas);
      it.ink.colorSpace = THREE.SRGBColorSpace;
      it.ink.magFilter = THREE.NearestFilter;
      it.ink.center.set(.5, .5);
    }
    map = it.ink;
    const x = map.image.getContext("2d"), size = map.image.width;
    x.clearRect(0, 0, size, size);
    if (ready) {
      x.fillStyle = "rgba(0,0,0,.02)";
      x.fillRect(0, 0, size, size);
      Art.modify(map.image, decals, seed, true);
    } else {
      x.drawImage(it.pic, 0, 0, size, size);
    }
    // The mesh itself turns upside down. Undo the artwork's matching flip.
    map.rotation = it.flipped ? Math.PI : 0;
    map.needsUpdate = true;
  }
  if (!!paint.map !== !!map || paint.vertexColors !== ready || paint.transparent) paint.needsUpdate = true;
  paint.vertexColors = ready;
  paint.map = map;
  paint.alphaTest = ready ? 0 : .1;
  paint.opacity = 1;
  paint.transparent = false;
  paint.color.set(it.gold ? 0xffe9a0 : 0xffffff).multiplyScalar(PRINT_BRIGHTNESS);
  // A mild width error and an occasional colour cast distinguish the misprints.
  it.stretch = ready && copy ? .91 + .03 * (copy % 7) : 1;
  if (ready && copy && copy % 4 === 0) paint.color.multiply(new THREE.Color([0xffcec3, 0xb9efff, 0xffcef4][copy % 3]));
}
