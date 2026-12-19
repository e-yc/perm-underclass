// Entire Planet • radial racks and offshore extraction works. Every beam, truss
// and tower shares a single instanced cube draw. All distances are in planet units.
function createHardware(gl, buildRegions) {
  const program = gl.createProgram();
  function shader(type, s) {
    const id = gl.createShader(type);
    gl.shaderSource(
      id,
      `#version 300 es
precision highp float;
` + s,
    );
    gl.compileShader(id);
    if (!gl.getShaderParameter(id, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(id));
    gl.attachShader(program, id);
    gl.deleteShader(id);
  }
  shader(
    gl.VERTEX_SHADER,
    `
  layout(location=0) in vec3 center;
  layout(location=1) in vec3 colX;
  layout(location=2) in vec3 colY;
  layout(location=3) in vec3 colZ;
  layout(location=4) in vec3 palette;
  layout(location=5) in vec3 settings;
  uniform mat3 rot;
  uniform float progress;
  uniform vec2 dims;
  uniform bool shadowPass;
  flat out vec3 n, albedo, params;
  out vec3 p, cell;
  uniform float focus;
  uniform float eyeZ;
  const int corners[6]=int[](0,1,2,2,1,3);
  void main(){
    float k=smoothstep(settings.x,settings.x+.049,progress);
    if(k<.001){gl_Position=vec4(3,3,3,1);return;}
    mat3 basis=mat3(colX,colY,colZ);
    int face=gl_VertexID/6, axis=face/2, i=corners[gl_VertexID%6];
    float signSide=(face%2==0)?1.:-1.;
    vec3 v=vec3(0);
    v[axis]=signSide*.5;
    v[(axis+1)%3]=float(i%2)-.5;
    v[(axis+2)%3]=(float(i/2)-.5)*signSide;
    n=rot*normalize(basis[axis])*signSide;
    vec3 q=center+basis*v;
    p=rot*(q*mix(.705,1.,k));
    float d=eyeZ-p.z;
    gl_Position=vec4(p.x*focus*dims.y/dims.x,p.y*focus,d-.32,d);
    if(shadowPass){
      // Orthographic projection along the shader sun. See rackVisibility().
      vec3 sun=normalize(vec3(1.,1.3,.6));
      vec3 right=normalize(cross(vec3(0,1,0),sun));
      gl_Position=vec4(dot(p,right)*.80,dot(p,cross(sun,right))*.80,-dot(p,sun)*.80,1.);
    }
    cell=v+.5;
    albedo=palette;
    params=vec3(settings.y,settings.z,float(face));
  }`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `
  in vec3 p,cell;
  flat in vec3 n,albedo,params;
  uniform float clock;
  uniform float eyeZ;
  uniform bool shadowPass;
  out vec4 frag;
  void main(){
    if(shadowPass){frag=vec4(gl_FragCoord.z);return;}
    float r=length(p);
    vec3 eye=vec3(0.,0.,eyeZ)-p;
    vec3 view=normalize(eye), radial=p/r;
    vec3 light=normalize(vec3(-.45,.77,.65));
    float daylight=clamp(dot(radial,light)*.72+.45,0.,1.);
    float sun=max(0.,dot(n,light))*.88*daylight;
    float sky=clamp(n.y*.4+.58,0.,1.);
    vec3 c=albedo*(vec3(.22,.24,.275)+sky*vec3(.48,.53,.65)+sun*vec3(1.6,1.4,1.14));
    float ao=clamp((r-.84)*9.,0.,1.);
    c*=.52+.48*ao;
    float grazing=pow(1.-max(0.,dot(n,view)),3.);
    c+=vec3(.012,.02,.032)*grazing*sky*ao;
    float t=params.x,key=params.y;
    float hum=.93+.07*sin(43.*key+clock*3.1);
    vec3 glow=vec3(1.37,.52,.092)*hum*(.28+.72*smoothstep(.08,.4,key));
    if(t<.5){
       vec2 uv=cell.xz;
       if(params.z==2.){
         vec2 d=abs(uv-.5);
         if(max(d.x,d.y)>.448) c*=1.52;
         else if(max(d.x,d.y)>.392)c*=.39;
         else{
          float width=.22+.115*key;
          float bar=abs(uv.y-.53);
          if(bar<.092 && d.x<width) c=glow;
          else if(uv.y<.326&&d.x<.32) c*=.35+.62*step(.34,fract(uv.x*8.));
          else c+=vec3(.175,.043,.002)*max(0.,1.-bar*4.8)*max(0.,1.-d.x*2.5);
         }
       } else {
         float s=params.z<2.?cell.z:cell.x;
         float left=abs(s-.5);
         if(left>.43)c*=1.45;
         else if(cell.y>.87)c*=.32;
         else if(cell.y>.27&&cell.y<.84) {
          float row=fract(cell.y*8.);
          if(row<.24)c*=.34;
          if(key>.37&&row>.3&&row<.55&&s>.23&&s<.46&&cell.y>.47)c=glow*.84;
         }
       }
       c+=vec3(.022,.005,.0003)*(1.-ao);
    }else if(t>1.5){
       c=albedo*(1.25+.28*sin(clock*3.2+key*60.));
    }
    frag=vec4(c,length(eye));
  }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const uni = (k) => gl.getUniformLocation(program, k);
  const rot = uni('rot'),
    progress = uni('progress'),
    dims = uni('dims'),
    clock = uni('clock'),
    focus = uni('focus'),
    shadowPass = uni('shadowPass'),
    eyeZ = uni('eyeZ');
  const pi = Math.PI,
    tau = 2 * pi,
    { sin, cos } = Math;
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => add(a, mul(b, -1)),
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (v) => mul(v, 1 / Math.hypot(...v));
  const dir = (a, b) => [sin(a) * cos(b), sin(b), cos(a) * cos(b)];
  const data = [];
  let seed = 5803;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const dark = [0.041, 0.038, 0.034],
    silver = [0.38, 0.42, 0.47],
    metal = [0.091, 0.104, 0.122],
    water = [0.04, 0.24, 0.51],
    amber = [1, 0.35, 0.042],
    blue = [0.08, 0.49, 0.89];
  const store = (o, x, y, z, color, when, t = 1) =>
    data.push(...o, ...x, ...y, ...z, ...color, when, t, rnd());
  function beam(o, d, w, color, start, t = 1) {
    let v = sub(d, o),
      x = norm(cross(v, Math.abs(v[1]) < Math.hypot(...v) * 0.91 ? [0, 1, 0] : [0, 0, 1]));
    store(mul(add(o, d), 0.5), mul(x, w), v, mul(norm(cross(x, v)), w), color, start, t);
  }
  const rows = 24;
  for (let row = 0; row < rows; row++) {
    const lat = pi * ((row + 0.5) / rows - 0.5),
      count = Math.max(4, Math.round(49 * cos(lat))),
      offset = rnd() * 0.18;
    const pitch = (0.85 * pi) / rows,
      span = (0.85 * cos(lat) * tau) / count;
    let last = null;
    for (let i = 0; i < count; i++) {
      const lon = (tau * (i + offset)) / count;
      const y = dir(lon, lat),
        x = [cos(lon), 0, -sin(lon)],
        z = cross(x, y);
      const ox = 0.009 * sin(i * 63 + row * 171),
        oz = 0.01 * sin(i * 393 - row * 3);
      const pos = (X, Y, Z) => add(add(mul(x, X + ox), mul(y, 0.85 + Y)), mul(z, Z + oz));
      const field = sin(5 * y[1] + 3 * y[0]) + cos(4 * y[2] - 2 * y[0]) + sin(9 * y[0] - 2 * y[2]);
      // The front advances in broken patches from a diagonal belt. The
      // slowest district is a basin on the sunlit side of the sphere.
      const rise = Math.max(
        0.001,
        Math.min(
          0.944,
          0.46 + field * 0.079 + (0.5 * y[1] - 0.74 * y[2]) * 0.34 + (rnd() - 0.5) * 0.165,
        ),
      );
      const tint = mul(dark, 0.58 + rnd() * 0.9);
      const box = (u, h, v, w, d, b, col, type = 1) =>
        store(pos(u, h + d / 2, v), mul(x, w), mul(y, d), mul(z, b), col, rise, type);
      const rod = (a, b, w, col, t = 1) => beam(pos(...a), pos(...b), w, col, rise, t);
      // Neighboring racks share a skyline, but only a few break the horizon.
      const density = Math.max(0, Math.min(1, 0.36 - field * 0.23));
      const height = 0.006 + Math.pow(rnd(), 3.4) * 0.135 + density * (0.031 + 0.123 * rnd());
      const w = span * (0.33 + rnd() * 0.41),
        d = pitch * (0.36 + rnd() * 0.41);
      const h = height + 0.012;
      const landmark = rnd();
      box(-ox, -0.029, -oz, span * 0.933, 0.046, pitch * 0.94, mul(tint, 0.91));
      if (landmark < 0.015 && Math.abs(lat) < 1.33) {
        // Four-legged tapered derrick with triangular cross-bracing and cable.
        const peak = 0.245 + rnd() * 0.038;
        box(0, 0.016, 0, 0.096, 0.034, 0.098, metal);
        box(0, 0.05, 0, 0.085, 0.009, 0.083, silver);
        const foot = 0.042,
          top = 0.01;
        for (let j = 0; j < 4; j++) {
          const corner = (m, v) => [
            Math.sign(cos(((j + m + 0.5) * pi) / 2)) * (foot + (top - foot) * v),
            0.058 + (peak - 0.058) * v,
            Math.sign(sin(((j + m + 0.5) * pi) / 2)) * (foot + (top - foot) * v),
          ];
          rod(corner(0, 0), corner(0, 1), 0.0066, silver);
          for (let s = 0; s < 3; s++) {
            rod(corner(s % 2, s / 3), corner((s + 1) % 2, (s + 1) / 3), 0.0045, metal);
            rod(corner(0, s / 3), corner(1, s / 3), 0.0058, silver);
          }
        }
        box(0, 0.055, 0, 0.009, peak - 0.055, 0.009, water);
        box(0, peak, 0, 0.031, 0.014, 0.031, silver);
        box(0, peak + 0.014, 0, 0.014, 0.014, 0.014, amber, 2);
        box(-0.035, 0.059, 0.009, 0.044, 0.082, 0.074, water);
        box(0.039, 0.062, 0.012, 0.044, 0.061, 0.062, silver);
      } else if (landmark < 0.028) {
        box(0, 0.016, 0, 0.09, 0.062, 0.087, metal);
        for (let s of [-1, 1]) {
          box(0.024 * s, 0.078, 0, 0.038, 0.066, 0.068, silver);
          box(0.024 * s, 0.124, 0, 0.042, 0.01, 0.073, water);
          box(0.024 * s, 0.144, 0, 0.028, 0.009, 0.051, dark);
          box(0.024 * s, 0.153, 0, 0.016, 0.003, 0.029, blue, 2);
        }
        rod([-0.025, 0.089, 0.042], [0.021, 0.089, 0.042], 0.009, water);
      } else if (landmark < 0.13) {
        for (let s of [-1, 1]) {
          const hh = 0.65 * h + rnd() * 0.078;
          box(s * w * 0.289, 0.012, 0, w * 0.49, hh, d, tint, 0);
        }
      } else {
        box(0, 0.013, 0, w, h, d, tint, 0);
        if (h > 0.111 && rnd() < 0.45) {
          box(-w * 0.31, 0.018, -d * 0.34, w * 0.56, h * 0.68, d * 0.52, mul(tint, 1.21), 0);
        }
      }
      // Short service mains and isolated runs of cable, interrupted by plazas.
      if (sin(3 * lon + row * 1.21) > 0.62 && row % 3 !== 1 && Math.abs(lat) < 1.24) {
        const h = 0.078 + 0.029 * Math.cos(2 * lon + row);
        const a = pos(span * 0.469, h, -0.048);
        rod([span * 0.469, 0.017, -0.048], [span * 0.469, h, -0.048], 0.005, metal);
        if (last) {
          const k = Math.max(last.rise, rise);
          beam(last.a, a, 0.006, water, k);
          const high = add(a, mul(y, 0.04));
          beam(a, high, 0.0038, silver, k);
          const mid = mul(add(high, last.high), 0.489);
          beam(last.high, mid, 0.0024, amber, k);
          beam(mid, high, 0.0024, amber, k);
        }
        last = { a, high: add(a, mul(y, 0.04)), rise };
      } else last = null;
    }
  }
  // A few oversized pump stations interrupt the standard rack footprints.
  // Each includes a pair of horizontal pressure vessels and a stayed boom.
  function terminal(lon, lat, scale, start, angle) {
    const up = dir(lon, lat),
      tangent = [cos(lon), 0, -sin(lon)];
    const along = norm(add(mul(tangent, cos(angle)), mul(cross(tangent, up), sin(angle))));
    const across = cross(along, up);
    const fromLocal = ([x, y, z]) => mul(add(add(mul(along, x), mul(up, y)), mul(across, z)), scale);
    const point = (x, y, z) => add(mul(up, 0.85), fromLocal([x, y, z]));
    const strut = (a, b, w, color) => beam(point(...a), point(...b), scale * w, color, start);
    function block(x, y, z, w, h, d, color, t = 1) {
      store(
        point(x, y, z),
        fromLocal([w, 0, 0]),
        fromLocal([0, h, 0]),
        fromLocal([0, 0, d]),
        color,
        start,
        t,
      );
    }
    function drum(x, y, z, r, len, color) {
      for (let i = 0; i < 6; i++) {
        const c = cos((pi * i) / 6) * r * 1.92,
          s = sin((pi * i) / 6) * r * 1.92;
        store(
          point(x, y, z),
          fromLocal([len, 0, 0]),
          fromLocal([0, c, s]),
          fromLocal([0, -s * 0.268, c * 0.268]),
          color,
          start,
        );
      }
    }
    block(0, 0.058, 0, 0.17, 0.16, 0.137, metal);
    block(0, 0.14, 0, 0.176, 0.012, 0.151, silver);
    for (const side of [-1, 1]) {
      const z = side * 0.042;
      drum(0, 0.18, z, 0.033, 0.164, [0.16, 0.366, 0.56]);
      for (const end of [-1, 1]) {
        drum(end * 0.068, 0.18, z, 0.035, 0.009, silver);
        drum(end * 0.084, 0.18, z, 0.029, 0.007, metal);
        strut([end * 0.091, 0.18, z], [end * 0.091, 0.039, z], 0.014, water);
      }
    }
    for (const side of [-1, 1]) {
      const z = side * 0.018;
      strut([-0.068, 0.185, z], [-0.04, 0.293, z], 0.009, silver);
      strut([0.011, 0.184, z], [-0.04, 0.293, z], 0.008, metal);
      strut([-0.101, 0.248, z], [0.19, 0.248, z], 0.009, silver);
      strut([-0.101, 0.224, z], [0.19, 0.224, z], 0.008, metal);
      for (let j = 0; j < 10; j++) {
        const h = j % 2 === 0 ? 0.248 : 0.224;
        strut([-0.1 + j * 0.029, h, z], [-0.071 + j * 0.029, 0.472 - h, z], 0.005, silver);
      }
      strut([-0.04, 0.293, z], [0.18, 0.249, z], 0.0035, amber);
      strut([-0.04, 0.293, z], [-0.1, 0.248, z], 0.0035, amber);
    }
    block(-0.084, 0.217, 0, 0.056, 0.045, 0.06, water);
    block(-0.084, 0.233, 0, 0.055, 0.009, 0.061, blue, 2);
    block(-0.04, 0.297, 0, 0.016, 0.013, 0.039, amber, 2);
    block(0.177, 0.233, 0, 0.025, 0.028, 0.041, silver);
    strut([0.177, 0.217, 0], [0.177, 0.147, 0], 0.004, metal);
    block(0.177, 0.144, 0, 0.019, 0.015, 0.02, amber, 2);
  }
  terminal(-0.21, 0.46, 1, 0.24, 1.3);
  terminal(1.75, -0.285, 0.91, 0.34, 0.62);
  terminal(-2.64, 0.19, 0.86, 0.38, -1.23);
  terminal(-1.45, -0.83, 0.68, 0.69, 0.14);

  // A sagging overhead bus crosses the northern highlands.
  let prior;
  for (let i = 0; i <= 10; i++) {
    const lon = 0.31 + i * 0.174,
      lat = 0.755 + 0.09 * sin(i * 0.84);
    const up = dir(lon, lat),
      mid = mul(up, 1.026 + 0.051 * sin(i * 1.46));
    const arm = mul([cos(lon), 0, -sin(lon)], 0.019);
    const ends = [sub(mid, arm), add(mid, arm)];
    const when = 0.34 + i * 0.029;
    beam(mul(up, 0.84), mid, 0.009, silver, when);
    beam(...ends, 0.007, metal, when);
    if (prior)
      for (let j = 0; j < 2; j++) {
        const a = prior[j],
          b = ends[j],
          knee = mul(add(a, b), 0.489);
        beam(a, knee, 0.0039, amber, when);
        beam(knee, b, 0.0039, amber, when);
      }
    prior = ends;
  }
  function upload() {
    const vao = gl.createVertexArray(),
      count = data.length / 18;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    for (let i = 0; i < 6; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 72, i * 12);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    data.length = 0;
    return { vao, count };
  }
  const fullPlanet = upload();
  let regions;
  if (buildRegions) {
    buildRegions({ store, beam, dir, add, mul, cross, norm, rnd });
    regions = upload();
  }
  return function drawHardware({
    rotation,
    resolution,
    fill,
    time,
    fov,
    distance = 5,
    stage = 13,
    shadow = false,
  }) {
    const regional = stage < 13;
    if (!regional && fill <= 0) return;
    const { vao, count } = regional ? regions : fullPlanet;
    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.uniformMatrix3fv(
      rot,
      false,
      new Float32Array([
        rotation[0],
        rotation[3],
        rotation[6],
        rotation[1],
        rotation[4],
        rotation[7],
        rotation[2],
        rotation[5],
        rotation[8],
      ]),
    );
    gl.uniform1f(eyeZ, distance);
    gl.uniform1f(progress, regional ? stage - 9 + fill : fill);
    gl.uniform2fv(dims, resolution);
    gl.uniform1f(clock, time || 0);
    gl.uniform1f(focus, 1 / Math.tan(0.5 * fov));
    gl.uniform1i(shadowPass, shadow);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
  };
}
