// Street and regional scenery. The penumbra is measured in the plot's own
// coordinates so the same edge follows the ground as the player orbits.
import * as T from "../vendor/three.module.min.js";

const cube = new T.BoxGeometry();
const cone = new T.CylinderGeometry(0.035, 0.5, 1, 8);
const pyramid = new T.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI * 0.25);
const ball = new T.IcosahedronGeometry(0.5, 0);
const oval = new T.CylinderGeometry(0.5, 0.5, 1, 20);
const hidden = new T.Matrix4().makeScale(0, 0, 0);

// The current territory and its eventual neighbours share one soft edge.
// A rectangle's signed distance keeps straight roads intact and rounds the
// corners of the fading band outside them.
const spotlightGLSL = `
  float lotDistance(vec2 p, vec4 bounds) {
    vec2 q = abs(p - bounds.xy) - bounds.zw;
    return length(max(q, 0.)) + min(max(q.x, q.y), 0.);
  }
  float litFraction(float d, float band, float softness) {
    float fringe = .55 * (1. - smoothstep(0., band, d));
    return mix(1., fringe, smoothstep(0., softness, d));
  }
  vec3 lightLot(vec3 c, vec3 backdrop, float amount) {
    float gray = dot(c, vec3(.25,.63,.12));
    vec3 muted = mix(c, gray * vec3(.94,.99,1.02), .49 * smoothstep(0., .45, 1. - amount));
    vec3 sky = linearToOutputTexel(vec4(backdrop, 1.)).rgb;
    return mix(sky, muted, amount);
  }
`;

function spotlight(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = "varying vec2 ground;\n" + shader.vertexShader.replace(
      "#include <project_vertex>", `
      ground = (instanceMatrix * vec4(transformed, 1.)).xz;
      #include <project_vertex>`);
    shader.fragmentShader = `
      varying vec2 ground;
      uniform vec4 lot;
      uniform float falloff;
      uniform bool nested;
      uniform vec3 backdrop;
      ${spotlightGLSL}
    ` + shader.fragmentShader.replace("#include <dithering_fragment>", `
      float d = lotDistance(ground, lot);
      if (nested && d > .001) discard;
      float amount = litFraction(d, falloff, .13);
      #ifdef EXPANDING
        if (openingBand > 0.) {
          float gap = lotDistance(openingXZ, openingLot);
          amount = min(amount, litFraction(gap, openingBand, edgeWidth));
        }
      #endif
      gl_FragColor.rgb = lightLot(gl_FragColor.rgb, backdrop, amount);
      #include <dithering_fragment>`);
  };
  return material;
}

// The pullback begins at the actual slot, often well off centre. Interpolate
// each edge independently so the old streets stay lit as the boundary grows.
export function openingBounds(slot, foot, destination, progress, out = new T.Vector4()) {
  return out.set(slot.p[0], slot.p[2], foot[0] * slot.k / 2, foot[2] * slot.k / 2)
    .lerp(destination, progress);
}

// Share the moving spotlight across ground, buildings and utility meshes.
// Only the world pass uses it. The printer floor has its own camera.
export function makeOpening(sky) {
  const bound = new WeakSet();
  const uniforms = {
    openingLot: { value: new T.Vector4() },
    openingBand: { value: 0 },
    edgeWidth: { value: 0 },
    openingSky: { value: sky },
  };
  function bind(m) {
    if (!m.isMesh || bound.has(m.material)) return;
    const mat = m.material;
    if (!mat.isMeshLambertMaterial && !mat.isMeshBasicMaterial) return;
    bound.add(mat);
    const prepare = mat.onBeforeCompile, cacheKey = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => "opening:" + cacheKey;
    mat.onBeforeCompile = function(shader, renderer) {
      prepare.call(this, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = "varying vec2 openingXZ;\n" + shader.vertexShader.replace(
        "#include <worldpos_vertex>", `
        vec4 pos = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          pos = instanceMatrix * pos;
        #endif
        openingXZ = (modelMatrix * pos).xz;
        #include <worldpos_vertex>`);
      // The stationary ground already has its own mask. Take the minimum
      // there so roads crossing both boundaries only fade once.
      const terrain = shader.uniforms.lot !== undefined;
      const declarations = `
        #define EXPANDING
        varying vec2 openingXZ;
        uniform vec4 openingLot;
        uniform float openingBand, edgeWidth;
      `;
      if (terrain) {
        shader.fragmentShader = declarations + shader.fragmentShader;
      } else {
        shader.fragmentShader = declarations + `
          uniform vec3 openingSky;
          ${spotlightGLSL}
        ` + shader.fragmentShader.replace("#include <dithering_fragment>", `
          if (openingBand > 0.) {
            float gap = lotDistance(openingXZ, openingLot);
            gl_FragColor.rgb = lightLot(gl_FragColor.rgb, openingSky, litFraction(gap, openingBand, edgeWidth));
          }
          #include <dithering_fragment>`);
      }
    };
    mat.needsUpdate = true;
  }
  return {
    start(stage) {
      const { slot, child, ctx, foot } = stage;
      const from = (child.ctx.userData.band || 12) * slot.k;
      const to = ctx.userData.band || 24;
      const target = new T.Vector4(0, 0, foot[0] / 2, foot[2] / 2);
      // Ohio has a rotated coastline and a separate, already feathered map.
      if (!ctx.userData.band) target.multiplyScalar(1.19);
      for (const part of stage.g.children) if (part !== child.g) part.traverse(bind);
      return (t, scale) => {
        openingBounds(slot, child.foot, target, t, uniforms.openingLot.value).multiplyScalar(scale);
        const band = T.MathUtils.lerp(from, to, t) * scale;
        uniforms.openingBand.value = band;
        uniforms.edgeWidth.value = .13 * T.MathUtils.lerp(slot.k, 1, t) + band * .58 * Math.sin(t * Math.PI);
      };
    },
    stop() { uniforms.openingBand.value = 0; },
  };
}

// Long roads, rivers and the ground itself cross the edge. Crop the sun's
// view too, otherwise the invisible part shadows the next territory.
function croppedDepth(lot) {
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  depth.onBeforeCompile = (shader) => {
    shader.uniforms.lot = lot;
    shader.vertexShader =
      "varying vec2 ground;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
      ground = (instanceMatrix * vec4(transformed, 1.)).xz;
      #include <project_vertex>`
      );
    shader.fragmentShader =
      "varying vec2 ground; uniform vec4 lot;\n" +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `
      if (any(greaterThan(abs(ground - lot.xy), lot.zw))) discard;
      #include <clipping_planes_fragment>`
      );
  };
  return depth;
}

export function diorama(g, ctx, stage, { cx = 0, cz = 0, hx, hz = hx, band }, kit) {
  ctx.userData.band = band;
  const uniforms = {
    lot: { value: new T.Vector4(cx, cz, hx, hz) },
    falloff: { value: band },
    nested: { value: false },
    backdrop: { value: kit.skyNow },
  };
  const surfaces = [];
  ctx.userData.crop = () => {
    uniforms.nested.value = true;
    const depth = croppedDepth(uniforms.lot);
    for (const m of surfaces) m.customDepthMaterial = depth;
  };
  const terrain = spotlight(new T.MeshLambertMaterial(), uniforms);
  const detail = kit.wavy(new T.MeshLambertMaterial());
  const scenery = new Map(),
    outside = new Map(),
    moving = new Map();
  let unit, roof;
  // Facades, roof trim and crops leave with their own plot as a rack or
  // utility appears. Solar roofs can be replaced independently of the walls.
  function plot(u, part) {
    unit = u;
    roof = part === "roof";
  }

  const bounds = new T.Box3();
  function put(geo, matrix, color) {
    let batch = moving;
    if (!unit) {
      if (!geo.boundingBox) geo.computeBoundingBox();
      bounds.copy(geo.boundingBox).applyMatrix4(matrix);
      const dx = Math.max(cx - bounds.max.x, bounds.min.x - cx) - hx;
      const dz = Math.max(cz - bounds.max.z, bounds.min.z - cz) - hz;
      if (dx > band || dz > band) return;
      batch = dx > 0 || dz > 0 ? outside : scenery;
    }
    if (!batch.has(geo)) batch.set(geo, []);
    batch.get(geo).push({ matrix, color, unit, roof });
  }
  function item(geo, x, y, z, w, h, d, color, rot = 0) {
    put(
      geo,
      new T.Matrix4()
        .makeRotationY(rot)
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y + h / 2, z),
      color
    );
  }
  const box = (...args) => item(cube, ...args);
  const round = (...args) => item(oval, ...args);
  function rod(x, y, z, a, b, c, w, color) {
    const v = new T.Vector3(a - x, b - y, c - z);
    const len = v.length();
    const rotation = new T.Quaternion().setFromUnitVectors(kit.Y, v.normalize());
    put(
      cube,
      new T.Matrix4()
        .makeRotationFromQuaternion(rotation)
        .scale(new T.Vector3(w, len, w))
        .setPosition((a + x) / 2, (y + b) / 2, (z + c) / 2),
      color
    );
  }

  let seed = 77912 + stage;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a) => a[Math.floor(random() * a.length)];
  const fir = ["#569058", "#468760", "#477950", "#55854c"];
  const leaf = ["#589b56", "#689f4c", "#7aab58", "#4b8754"];
  function tree(x, z, k, y = 0, pine = random() < 0.64) {
    const c = pick(fir),
      d = pick(leaf);
    box(x, y, z, 0.28 * k, 1.8 * k, 0.28 * k, "#795647");
    if (pine) {
      item(cone, x, y + 0.88 * k, z, 2.38 * k, 3 * k, 2.38 * k, c);
      item(cone, x, y + 1.97 * k, z, 1.75 * k, 2.52 * k, 1.75 * k, d);
    } else {
      item(ball, x, y + 0.96 * k, z, 2.47 * k, 2.75 * k, 2.46 * k, d);
      item(ball, x + 0.68 * k, y + 1.03 * k, z + 0.2 * k, 1.48 * k, 1.86 * k, 1.46 * k, c);
    }
  }

  // One-off models can supply their own material and animation while using
  // the same plot coordinates and spotlight as the batched scenery.
  function model(geometry, material, x, y, z) {
    const m = new T.InstancedMesh(geometry, spotlight(material, uniforms), 1);
    m.setMatrixAt(0, new T.Matrix4().makeTranslation(x, y, z));
    const outsideLot = Math.abs(x - cx) > hx || Math.abs(z - cz) > hz;
    (outsideLot ? ctx : g).add(m);
    return m;
  }

  const tint = new T.Color();
  function flush(parent, batches, material) {
    for (const [geo, parts] of batches) {
      const map = geo.userData.texture;
      const mat = map ? spotlight(new T.MeshLambertMaterial({ map }), uniforms) : material;
      const m = new T.InstancedMesh(geo, mat, parts.length);
      if (batches === scenery) surfaces.push(m);
      m.castShadow = m.receiveShadow = true;
      parts.forEach(({ matrix, color, unit, roof }, i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, tint.set(color));
        if (!unit) return;
        (unit.parts ??= []).push({ m, i, matrix, roof });
      });
      parent.add(m);
    }
    batches.clear();
  }
  function finish() {
    flush(g, scenery, terrain);
    flush(ctx, outside, terrain);
    flush(g, moving, detail);
  }
  return { box, item, model, put, rod, round, tree, cube, pyramid, oval, cone, ball, finish, plot };
}

export function showParts(unit, visible, roofOnly = false) {
  if (!unit.parts) return;
  for (const { m, i, matrix, roof } of unit.parts) {
    if (roofOnly && !roof) continue;
    m.setMatrixAt(i, visible ? matrix : hidden);
    m.instanceMatrix.needsUpdate = true;
  }
}
