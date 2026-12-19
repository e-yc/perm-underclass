import * as THREE from "../vendor/three.module.min.js";
import { INTAKES } from "./intakes.js";

// One turn west every three minutes, against the camera's idle orbit.
// Use the globe clock, so changing stage or dragging never resets the wind.
export const cloudDrift = elapsed => -(elapsed / 180 % 1);

// A finer grid than the terrain preserves the curl of the fronts. Each
// latitude has its own cell count so the blocks stay square at the poles.
const rows = 120;
const shape = /* glsl */ `
attribute vec3 radial;
attribute vec2 forecastUV;
uniform sampler2D weatherA, weatherB, worldMask;
uniform float weatherMix, drift, coverage, globeRadius, clearIntakes;
uniform vec3 intakes[${INTAKES.length}];
const float pitch = ${Math.PI / rows};

vec3 cloudBlock(out mat3 basis, out float depth) {
    vec3 east = normalize(vec3(radial.z, 0., -radial.x));
    basis = mat3(east, radial, cross(east, radial));
    // Filter out sub-cell wisps before sampling the two weather maps.
    float a = textureLod(weatherA, forecastUV, 2.15).r;
    float b = textureLod(weatherB, forecastUV, 2.15).r;
    float amount = mix(a, b, weatherMix);
    if (amount * coverage < .155) {
        depth = 0.;
        return vec3(0.);
    }
    // The grid drifts west. Sample the ground underneath its current
    // position so the active land and its racks stay clear.
    vec2 ground = forecastUV + vec2(drift, 0.);
    float land = smoothstep(.15, .74, textureLod(worldMask, ground, 3.6).r);
    depth = amount * coverage * (1. - .91 * land);
    if (clearIntakes > 0.) {
        vec3 up = normalize(mat3(modelMatrix) * radial);
        float nearest = -1.;
        for (int i = 0; i < ${INTAKES.length}; ++i) nearest = max(nearest, dot(up, intakes[i]));
        depth *= 1. - clearIntakes * smoothstep(.993, .998, nearest);
    }
    float width = smoothstep(.155, .40, depth);
    float high = smoothstep(.37, .45, depth) + smoothstep(.62, .76, depth);
    float height = .44 + .48 * high;
    vec3 block = vec3(position.x * .97, (position.y + .5) * height, position.z * .97);
    return (radial * 1.033 + basis * block * (pitch * 1.045 * width)) * globeRadius;
}
`;

const vertexShader = /* glsl */ `
${shape}
varying vec3 light;
void main() {
    mat3 basis;
    float depth;
    vec3 p = cloudBlock(basis, depth);
    if (depth <= .155) {
        gl_Position = vec4(2., 2., 2., 1.);
        return;
    }
    vec3 sun = normalize(vec3(1., 1.3, .6) * mat3(viewMatrix));
    vec3 up = normalize(mat3(modelMatrix) * radial);
    vec3 face = normalize(mat3(modelMatrix) * basis * normal);
    float day = smoothstep(-.65, .58, dot(up, sun));
    float direct = max(0., dot(face, sun));
    vec3 side = vec3(.40, .57, .76) + direct * vec3(.34, .27, .16);
    vec3 top = mix(vec3(.64, .79, .91), vec3(1., .99, .97), smoothstep(.24, .82, depth));
    light = mix(side, top, max(0., normal.y)) * (.68 + .32 * day);
    vec3 eye = normalize(cameraPosition - (modelMatrix * vec4(p, 1.)).xyz);
    float haze = 1. - smoothstep(-.28, .42, dot(up, eye));
    light = mix(light, vec3(.22, .43, .70), haze * .89);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}
`;

export function makeClouds(radius, uniforms) {
  const uv = [], up = [];
  for (let j = 0; j < rows; j++) {
    const v = (j + .5) / rows;
    const y = Math.cos(v * Math.PI), r = Math.sin(v * Math.PI);
    const count = Math.round(2 * rows * r);
    for (let i = 0; i < count; i++) {
      const u = (i + .5) / count;
      const angle = (u - .5) * 2 * Math.PI;
      uv.push(u, v);
      up.push(r * Math.sin(angle), y, r * Math.cos(angle));
    }
  }
  const boxes = new THREE.InstancedBufferGeometry().copy(new THREE.BoxGeometry());
  boxes.instanceCount = uv.length / 2;
  boxes.setAttribute("forecastUV", new THREE.InstancedBufferAttribute(new Float32Array(uv), 2));
  boxes.setAttribute("radial", new THREE.InstancedBufferAttribute(new Float32Array(up), 3));
  const rad = Math.PI / 180;
  const weather = {
    weatherA: uniforms.weatherA, weatherB: uniforms.weatherB,
    weatherMix: uniforms.weatherMix, worldMask: uniforms.worldMask,
    globeRadius: { value: radius }, drift: { value: 0 }, coverage: { value: 0 },
    clearIntakes: { value: 0 },
    intakes: { value: INTAKES.map(([lon, lat]) =>
      new THREE.Vector3().setFromSphericalCoords(1, (90 - lat) * rad, lon * rad)) },
  };
  const clouds = new THREE.Mesh(boxes, new THREE.ShaderMaterial({
    uniforms: weather, vertexShader,
    fragmentShader: /* glsl */ `
      varying vec3 light;
      void main() { gl_FragColor = vec4(light, 1.); }
    `,
  }));
  clouds.name = "Cloud fronts";
  clouds.frustumCulled = false;
  clouds.raycast = () => {}; // clicks and sparks belong to the ground
  clouds.castShadow = true;
  // The same animated geometry must cast the shadow, including the
  // smaller blocks growing and evaporating along the edges.
  clouds.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking, side: THREE.BackSide,
  });
  clouds.customDepthMaterial.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, weather);
    shader.vertexShader = shape + shader.vertexShader.replace("#include <begin_vertex>",
      "mat3 basis; float amount; vec3 transformed = cloudBlock(basis, amount);");
  };
  function update(elapsed, stage, arrival, fill, viewDistance) {
    const { smoothstep } = THREE.MathUtils;
    // Clear the camera on the pullback from Ohio and in utility close-ups.
    const room = smoothstep(viewDistance, 1.14, 1.48);
    let cover = stage === 8 ? smoothstep(arrival, .24, .7) : 1;
    if (stage === 11) cover *= 1 - smoothstep(fill, .12, .97);
    if (stage === 12) cover *= smoothstep(arrival, .15, .7) * (1 - smoothstep(fill, .25, .83));
    weather.clearIntakes.value = stage === 11 ? smoothstep(arrival, .08, .55) : 0;
    weather.coverage.value = cover * room;
    clouds.visible = weather.coverage.value > .155;
    weather.drift.value = cloudDrift(elapsed);
    clouds.rotation.y = weather.drift.value * 2 * Math.PI;
  }
  return { mesh: clouds, update };
}
