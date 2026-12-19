import * as THREE from "../vendor/three.module.min.js";

const {sin, cos, PI} = Math;
const tau = 2 * PI;
const phase = t => t - Math.floor(t);
const rainbow = [0xff449e,0xff8755,0xffef6a,0x64ffb4,0x44e9ff,0x9185ff,0xe58aff];

// A single batch of little solid shapes per print. Project the crown,
// crystals, gems and electrodes into the same local space as the particles.
export function makeParticles(body, finish, wet = false) {
  if (!finish || !body?.geometry?.userData.coreCount) return null;
  const geo = body.geometry, p = geo.attributes.position;
  const points = [], start = geo.userData.coreCount;
  if (start >= p.count) return null;
  for (let i = start; i < p.count; i++) points.push(new THREE.Vector3().fromBufferAttribute(p, i));
  // Find the tips of both permanent ornaments on arbitrary combinations.
  const tips = [1,-1].map(sign => points.reduce((best,v) => sign*v.y > sign*best.y ? v : best));
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 128);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const pose = new THREE.Object3D(), color = new THREE.Color();
  const from = new THREE.Vector3(), to = new THREE.Vector3(), local = new THREE.Matrix4();
  function fleck(c,x,y,z,w,h=w,roll=0,depth=Math.min(w,h)) {
    pose.position.set(x,y,z);
    pose.rotation.z = roll;
    pose.scale.set(w,h,depth);
    pose.updateMatrix();
    mesh.setMatrixAt(mesh.count, pose.matrix);
    mesh.setColorAt(mesh.count++, color.setHex(c));
  }
  function star(c,x,y,z,r,angle=0) {
    if (r < .009) return;
    fleck(c,x,y,z,.39*r,2*r,angle);
    fleck(c,x,y,z,1.65*r,.39*r,angle);
    fleck(0xfffff4,x,y,z,.77*r,.77*r,angle + PI/4);
  }

  function snow(t) {
    for (let i = 0; i < 23; i++) {
      const a = 2.4*i + .43*t;
      const f = phase(.32*t + i*.457);
      const x = .57*cos(a) + .08*sin(6*f+i), y = .68 - 1.33*f, z = .48*sin(a);
      const r = sin(f*PI) * (.012 + .006*(i%3));
      if (i%5 !== 0) fleck(i%2 ? 0x88e3ff : 0xe2fbff,x,y,z,r,r,t+i);
      else {
        const spin = t*.83+i;
        for (let k = 0; k < 3; k++) fleck(0xa2ecff,x,y,z,r*.65,5*r,spin + k*PI/3);
        fleck(0xffffff,x,y,z,r*1.4,r*1.4,spin);
      }
    }
    star(0xbcfaff,from.x,from.y,from.z+.025,.082*(.5+.5*cos(t*4))**4);
  }
  function glints(t) {
    for (let i = 0; i < 9; i++) {
      const u = phase(t*.67 + i*.619);
      const a = i*2.4 + .11*t;
      const x = .54*cos(a), z = .54*sin(a);
      const y = -.46+.94*u;
      const r = sin(PI*u)**3;
      if (i%3) fleck(0xffc746,x,y,z,.032*r,.032*r,PI/4);
      else star(0xffdd3f,x,y,z,.079*r,.12*sin(5*t));
    }
    for (const tip of [from,to]) {
      const r = .115*(.5+.5*sin(4.4*t+10*tip.x))**6;
      star(0xffea5a,tip.x,tip.y,tip.z+.045,r,-.12);
    }
  }
  // Bend an angular arc out from the electrodes. Two nested square-cut
  // strips keep a brilliant white core even on the darker side of a model.
  function spark(ax,ay,az,bx,by,bz,t,side,swell,weight) {
    let x = ax, y = ay, z = az;
    for (let i = 1; i <= 10; i++) {
      const f = i/10, bow = sin(PI*f);
      const jitter = Math.floor(t*9)*1.8+i*7.96;
      const nx = ax+(bx-ax)*f + bow*side*(swell + .084*sin(jitter));
      const ny = ay+(by-ay)*f + bow*(.095*cos(jitter*1.47));
      const nz = az+(bz-az)*f + bow*.22;
      const angle = Math.atan2(ny-y,nx-x);
      const len = Math.hypot(nx-x,ny-y);
      const cx = (nx+x)/2, cy = (ny+y)/2, cz = (nz+z)/2;
      fleck(wet ? 0x3287ff : 0x00d9c4,cx,cy,cz,len+.013,weight*2.3,angle,weight);
      fleck(0xdaffff,cx,cy,cz+.012,len+.005,weight,angle,weight);
      x = nx; y = ny; z = nz;
    }
  }
  function lightning(t) {
    const beat = phase(t*(wet ? .87 : .61));
    const side = from.x > to.x ? 1 : -1;
    for (const tip of [from,to]) {
      const s = tip === from ? side : -side;
      const x = s*(.61+.04*sin(5*t)), y = .08*s+.15*sin(4*t+s);
      const pulse = .5+.5*cos(t*7+3*s);
      spark(tip.x,tip.y,tip.z,x,y,.07,t,s,.11,.006+.009*pulse);
      star(wet ? 0x73bcff : 0x62fff5,x,y,.11,.022+.038*pulse);
      if (beat < .24) spark(x,y,.07,0,-.63*s,-.1,t,s,.14,.012*sin(PI*beat/.24));
    }
    if (wet) spark(from.x,from.y,from.z,.43,-.18,.29,t,1,.18,.009);
  }
  function spectrum(t) {
    for (let head = 0; head < 2; head++) {
      for (let i = 0; i < 16; i++) {
        const a = head*PI + t*1.7 - i*.077;
        const x = .59*cos(a), y = .33*x+.19*sin(a), z = .61*sin(a);
        const c = rainbow[(i + head*3) % 7];
        if (i === 0) star(c,x,y,z,.075,.2*cos(t));
        else {
          const r = .039*(1-i/16);
          fleck(c,x,y,z,r,r,PI/4);
        }
      }
    }
    star(0xf7bcff,from.x,from.y,from.z+.05,.09*(.5+.5*cos(t*4))**4);
  }
  const animate = {frosted:snow, gilded:glints, charged:lightning, prismatic:spectrum}[finish];
  mesh.count = 0;
  return {
    mesh,
    update(time) {
      mesh.count = 0;
      if (!mesh.scale.x || !mesh.scale.y || !mesh.scale.z) return;
      // The workshop uses unit prints, the belt viewer and reveal use
      // their own translated and scaled, camera-facing particle frames.
      body.updateWorldMatrix(true,false);
      mesh.updateWorldMatrix(true,false);
      local.copy(mesh.matrixWorld).invert().multiply(body.matrixWorld);
      from.copy(tips[0]).applyMatrix4(local);
      to.copy(tips[1]).applyMatrix4(local);
      animate(time);
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    }
  };
}
