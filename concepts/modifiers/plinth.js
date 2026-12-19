import * as THREE from "../../vendor/three.module.min.js";

// A low, chamfered base with a stepped metal rim and an inset lamp bank.
// Fixed in the viewer so the model can turn independently of its shadow.
export function makePlinth(tint) {
  const base = new THREE.Group();
  base.position.y = -.70;
  base.rotation.x = .20;
  const box = new THREE.BoxGeometry(), paint = new THREE.MeshLambertMaterial();
  const rack = new THREE.InstancedMesh(box, paint, 64);
  rack.count = 0;
  base.add(rack);
  const frame = new THREE.Matrix4(), c = new THREE.Color();
  function part(color,x,y,z,w,h,d) {
    rack.setMatrixAt(rack.count,frame.makeScale(w,h,d).setPosition(x,y,z));
    rack.setColorAt(rack.count++,c.set(color));
  }
  function shelf(paint, y, w, h, d) {
    part(paint,0,y,0,w,h,d-.18);
    for (const side of [-1,1]) {
      part(paint,0,y,side*(d/2-.066),w-.09,h,.048);
      part(paint,0,y,side*(d/2-.021),w-.19,h,.042);
    }
  }
  shelf(0x181921,-.094,1.14,.052,.74);
  shelf(0x393f48,-.043,1.26,.08,.81);
  shelf(0x656d77,.002,1.26,.022,.81);
  shelf(0x2c3038,.021,1.21,.023,.76);
  shelf(0x1e2228,.039,1.01,.018,.63);
  part(0x0a1016,0,-.044,.41,.62,.064,.02);
  for (let i=-2;i<=2;i++) part(tint,i*.111,-.042,.424,.097,.03,.014);
  for (const side of [-1,1]) {
    for (let i=0; i<3; i++) part(0x14181b,side*(.379+.049*i),-.044,.41,.023,.042,.013);
    part(tint,side*.55,.036,0,.028,.009,.23);
  }
  // Soft contact patch and a reflection of the light on the top plate.
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1,.61), new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{light:{value:new THREE.Color(tint)}},
    vertexShader:`
      varying vec2 st;
      void main() {
        st = uv * 2. - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform vec3 light;
      void main() {
        float f = length(st);
        gl_FragColor = vec4(mix(vec3(0.),light*.45,smoothstep(.34,.85,f)),
                            .81*(1.-smoothstep(.49,1.,f)));
        #include <colorspace_fragment>
      }`
  }));
  glow.rotation.x = -Math.PI/2;
  glow.position.y = .052;
  base.add(glow);
  return base;
}
