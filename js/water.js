import * as THREE from "../vendor/three.module.min.js";

// Evaluate the swell at the middle of a block, keeping its top level.
// Sampling in 3D lets wave trains cross the date line and the poles.
export const swell = /* glsl */ `
float tide(vec3 n, float t) {
    float a = dot(n, vec3(14., 36., -9.)) + 1.23*t;
    float b = dot(n, vec3(-26., 21., 17.)) - .87*t;
    float c = dot(n, vec3(35., -11., 44.)) + .62*t;
    return .53*sin(a + .8*sin(b)) + .30*sin(b) + .17*sin(c);
}
`;

// Find exposed coastline from the actual boxes, including the US inset
// and islands. Test a little beyond each edge so we skip narrow seams.
function shorelines(land, radius) {
  const tiles = [], strips = [];
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < land.count; i++) {
    const x = new THREE.Vector3(), up = new THREE.Vector3(), z = new THREE.Vector3();
    land.getMatrixAt(i, matrix);
    matrix.extractBasis(x, up, z);
    const w = x.length(), d = z.length();
    tiles.push({ x: x.normalize(), up: up.normalize(), z: z.normalize(), w, d });
  }
  const p = new THREE.Vector3(), test = new THREE.Vector3();
  for (const tile of tiles) {
    const { x, z, up, w, d } = tile;
    const nearby = tiles.filter(other => other !== tile && up.dot(other.up) > .985);
    // x and z axes run along the shore and out to sea respectively.
    for (const [along, out, span, width] of [[x, z, w, d], [z, x, d, w]]) {
      const count = Math.max(2, Math.round(span / .145));
      const step = span / count;
      for (const sign of [-1, 1]) {
        for (let i = 0; i < count; i++) {
          p.copy(up).multiplyScalar(radius).addScaledVector(out, sign * width / 2)
            .addScaledVector(along, (i + .5) * step - span / 2);
          test.copy(p).addScaledVector(out, sign * .14);
          if (nearby.some(n => Math.abs(n.x.dot(test)) < n.w * .55 && Math.abs(n.z.dot(test)) < n.d * .55)) continue;
          const normal = p.clone().normalize();
          const tangent = new THREE.Vector3().crossVectors(normal, out).normalize().multiplyScalar(sign);
          const seaward = new THREE.Vector3().crossVectors(tangent, normal);
          strips.push(new THREE.Matrix4().makeBasis(tangent.multiplyScalar(step), normal, seaward)
            .setPosition(normal.clone().multiplyScalar(radius)));
        }
      }
    }
  }
  return strips;
}

// Each breaker is a short block that washes towards the shore, breaks
// up and retreats. The backing sea still catches all clicks and spray.
export function makeSurf(land, radius, uniforms, wave, waveHead) {
  const strips = shorelines(land, radius);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...wave, time: uniforms.time, heat: uniforms.heat, arrival: uniforms.arrival,
      stage: uniforms.stage, worldMask: uniforms.worldMask },
    vertexShader: waveHead + swell + /* glsl */ `
      uniform float time, arrival;
      uniform int stage;
      uniform sampler2D worldMask;
      varying vec3 foam;
      void main() {
          vec3 base = instanceMatrix[3].xyz;
          vec3 up = normalize(base);
          // Check just offshore. A gap in the grid between territories
          // (e.g. Texas and Mexico) does not necessarily meet the ocean.
          vec3 offshore = normalize(base + .24*instanceMatrix[2].xyz);
          vec2 uv = vec2(.5 + atan(offshore.x,offshore.z)/6.2831853, .5 - asin(offshore.y)/3.14159265);
          float water = 1. - smoothstep(.42,.84,textureLod(worldMask,uv,3.4).r);
          float sea = tide(offshore, time);
          float offset = fract(sin(float(gl_InstanceID)*73.16)*158.31);
          float phase = dot(up, vec3(26., -38., 22.)) + time*1.67 + 2.6*offset;
          float wash = smoothstep(-.52, .95, sin(phase) + .41*sea);
          float show = stage == 9 ? smoothstep(.13, .48, arrival) : 1.;
          if (water*show < .03) {
              gl_Position = vec4(2., 2., 2., 1.);
              return;
          }
          vec3 block = position;
          block.x *= (.23 + .77*wash) * show * water;
          block.y = (block.y + .5)*(.069 + .026*wash) - .087 + sea*.021;
          block.z = .162 + .105*cos(phase) + .059*offset + block.z*(.024 + .055*wash);
          vec3 p = (instanceMatrix * vec4(block, 1.)).xyz;
          vec4 world = modelMatrix * vec4(p, 1.);
          world.xyz += hopOf(base);
          float top = max(0., normal.y);
          foam = mix(vec3(.20, .60, .73), vec3(.77, .93, .98), wash*water) * (.71 + .29*top);
          gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float heat;
      varying vec3 foam;
      void main() {
          gl_FragColor = vec4(mix(foam, vec3(1.,.44,.085), heat), 1.);
      }
    `,
  });
  const surf = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, strips.length);
  strips.forEach((m, i) => surf.setMatrixAt(i, m));
  surf.name = "Shore break";
  surf.raycast = () => {};
  return surf;
}
