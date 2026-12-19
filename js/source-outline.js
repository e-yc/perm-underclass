import * as THREE from "../vendor/three.module.min.js";

// A miniature is made of many separate pieces. Draw its combined silhouette
// into one small texture so only the outside edges light up, even as it turns.
export function makeSourceOutline(scene) {
  const target = new THREE.WebGLRenderTarget(256, 256, {
    depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
  });
  const mask = new THREE.Scene();
  mask.background = new THREE.Color(0xffffff);
  const camera = new THREE.OrthographicCamera(-.5, .5, .5, -.5, 1, 500);
  camera.position.z = 250;
  const ink = new THREE.MeshBasicMaterial({ color: 0, alphaTest: .03, depthTest: false });
  const shape = new THREE.Mesh(undefined, ink);
  shape.matrixAutoUpdate = false;
  mask.add(shape);

  const uniforms = {
    mask: { value: target.texture }, width: { value: 0 },
    shine: { value: 0 }, strength: { value: 1 },
  };
  const border = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms,
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D mask;
      uniform float width, shine, strength;
      void main() {
        // Two narrow strokes and a softer pool of light around them.
        float inner = 1., outer = 1., haze = 0.;
        for (int i = 0; i < 12; i++) {
          float a = float(i) * .523599;
          vec2 d = width * vec2(cos(a), sin(a));
          inner = min(inner, texture2D(mask, coord + d * .53).r);
          outer = min(outer, texture2D(mask, coord + d).r);
          haze += 1. - texture2D(mask, coord + d * 1.6, 2.55).r;
        }
        float rim = 1. - min(inner, outer);
        float spark = smoothstep(.87, 1., dot(normalize(coord - .5), vec2(cos(shine), sin(shine))));
        vec3 gold = mix(vec3(1., .35, .035), vec3(1., .78, .23), spark);
        vec3 light = mix(gold, vec3(1., .97, .72), 1. - inner);
        float alpha = max(rim, min(.55, haze * .115)) * texture2D(mask, coord).r;
        gl_FragColor = vec4(light, strength * alpha);
        #include <colorspace_fragment>
      }`,
  }));
  border.name = "Source outline";
  border.renderOrder = -1;
  border.visible = false;
  scene.add(border);

  return function draw(renderer, subject, scale, flying, clock) {
    border.visible = !!subject;
    if (!subject) return;
    // The scanner is tilted and sheared. Copy the full transform, keeping
    // only the translation separate so the mask stays tightly cropped.
    subject.updateWorldMatrix(true, false);
    const span = Math.max(80, 156 * scale);
    camera.zoom = 1 / span;
    camera.updateProjectionMatrix();
    shape.matrix.copy(subject.matrixWorld).setPosition(0, 0, 0);
    shape.matrixWorldNeedsUpdate = true;
    shape.geometry = subject.geometry;
    const map = subject.material.map;
    if (!!ink.map !== !!map) ink.needsUpdate = true;
    ink.map = map;
    border.position.setFromMatrixPosition(subject.matrixWorld);
    border.position.z -= 110;
    border.scale.set(span, span, 1);
    uniforms.width.value = (flying ? 3.9 : 2.5) * THREE.MathUtils.clamp(scale, .73, 1.1) / span;
    uniforms.shine.value = clock * -4;
    uniforms.strength.value = flying ? 1 : .78;
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(mask, camera);
    renderer.setRenderTarget(previous);
  };
}
