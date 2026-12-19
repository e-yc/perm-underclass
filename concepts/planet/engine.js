// Local stand-in for the unspecified environment input to Buffer A. Evaluate
// the same sky function on six faces so waves reflect a continuous horizon.
function createSkyCube(gl) {
  const texture = gl.createTexture();
  const target = gl.TEXTURE_CUBE_MAP;
  gl.bindTexture(target, texture);
  const n = 64;
  const rgba = new Uint8ClampedArray(n * n * 4);
  const directions = [
    (s, t) => [1, -t, -s],
    (s, t) => [-1, -t, s],
    (s, t) => [s, 1, t],
    (s, t) => [s, -1, -t],
    (s, t) => [s, -t, 1],
    (s, t) => [-s, -t, -1],
  ];
  directions.forEach((direction, face) => {
    for (let y = 0; y < n; ++y)
      for (let x = 0; x < n; ++x) {
        const [a, b, c] = direction((2 * x + 1) / n - 1, (2 * y + 1) / n - 1);
        const length = Math.hypot(a, b, c);
        const h = b / length;
        const horizon = Math.exp(-15 * h * h);
        const sun = Math.max(0, (a + 1.3 * b + 0.6 * c) / (length * 1.7464)) ** 60;
        const lum = 1 + 0.55 * h;
        rgba.set(
          [
            9 * lum + 60 * horizon + 225 * sun,
            23 * lum + 79 * horizon + 195 * sun,
            53 * lum + 79 * horizon + 160 * sun,
            255,
          ],
          (y * n + x) * 4,
        );
      }
    gl.texImage2D(
      gl.TEXTURE_CUBE_MAP_POSITIVE_X + face,
      0,
      gl.RGBA,
      n,
      n,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      rgba,
    );
  });
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return texture;
}

// Decoding data URLs avoids a file:// texture upload restriction when the
// study is opened directly from disk. Reuse the bitmaps after a context loss.
async function decodeEarthMaps(extra = {}) {
  const entries = await Promise.all(
    Object.entries({ ...earthMaps, ...extra }).map(async ([name, url]) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return [name, image];
    }),
  );
  return Object.fromEntries(entries);
}

function createPlanetExperiment(canvas, images, study = null) {
  const gl = canvas.getContext('webgl2', { alpha: false, depth: false, antialias: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) {
    throw Error('The planet renderer needs WebGL 2 with floating-point render targets.');
  }
  const drawHardware = createHardware(gl, study?.buildRegions);
  const environment = createSkyCube(gl);
  const maps = {};
  for (const [name, image] of Object.entries(images)) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_WRAP_S,
      name.startsWith('usa') ? gl.CLAMP_TO_EDGE : gl.REPEAT,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    maps[name] = { texture };
  }
  const programs = {};
  function programFor(name) {
    if (programs[name]) return programs[name];
    const program = gl.createProgram();
    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, '#version 300 es' + String.fromCharCode(10) + source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw Error(name + ' shader failed. ' + gl.getShaderInfoLog(shader));
      }
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    compile(
      gl.VERTEX_SHADER,
      `
      void main(){
        vec2 vertex = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
        gl_Position = vec4(vertex*2.-1.,0.,1.);
      }`,
    );
    compile(
      gl.FRAGMENT_SHADER,
      planetShaders.common +
        (study?.glsl ?? '') +
        planetShaders[name] +
        `
      out vec4 color;
      void main(){ mainImage(color,gl_FragCoord.xy); }`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    const u = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; ++i) {
      const key = gl.getActiveUniform(program, i).name;
      u[key] = gl.getUniformLocation(program, key);
    }
    return (programs[name] = { program, u });
  }

  // One depth-tested geometry buffer, A, B, and a pair of history buffers for C.
  function target(width, height, depth = false) {
    const fbo = gl.createFramebuffer();
    const texture = gl.createTexture();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    let z;
    if (depth) {
      z = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, z);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw Error('Could not create the planet render targets.');
    }
    return {
      width,
      height,
      fbo,
      texture,
      dispose() {
        gl.deleteFramebuffer(fbo);
        gl.deleteTexture(texture);
        if (z) gl.deleteRenderbuffer(z);
      },
    };
  }
  let racks, surface, clouds, history, next;
  const shadowMap = target(512, 512, true);
  let fence = null;
  function ready() {
    if (!fence) return true;
    if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
    gl.deleteSync(fence);
    fence = null;
    return true;
  }

  function draw({
    mode,
    yaw,
    pitch,
    fill,
    time,
    showClouds,
    bloom,
    moving,
    resetHistory,
    earth,
    stage = 13,
    distance = 5,
    angle,
    surroundings = 1,
    cloudStyle = 1,
  }) {
    const { width, height } = canvas;
    const machine = mode === 'asymmetric';
    const useHardware = mode !== 'shader';
    const fov = ((angle ?? (useHardware ? 28 : 25)) * Math.PI) / 180;
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const rotation = new Float32Array([cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp]);
    if (!surface || width !== surface.width || height !== surface.height) {
      for (const buf of [racks, surface, history, next]) buf?.dispose();
      racks = target(width, height, true);
      surface = target(width, height);
      history = target(width, height);
      next = target(width, height);
      resetHistory = true;
    }
    // The Earth cloud layer is thin enough to afford a denser sample grid.
    const cloudScale = earth ? 1.5 : 3;
    if (
      !clouds ||
      clouds.width !== Math.ceil(width / cloudScale) ||
      clouds.height !== Math.ceil(height / cloudScale)
    ) {
      clouds?.dispose();
      clouds = target(Math.ceil(width / cloudScale), Math.ceil(height / cloudScale));
    }
    function bind(buf) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, buf?.fbo ?? null);
      gl.viewport(0, 0, buf?.width ?? width, buf?.height ?? height);
    }
    function pass(name, output, inputs) {
      const { program, u } = programFor(name);
      bind(output);
      gl.useProgram(program);
      gl.uniform3f(u.iResolution, width, height, 1);
      gl.uniform4f(u.iMouse, (width * (1.25 - yaw)) / 2.5, (height * (pitch + 1.25)) / 2.5, 0, 0);
      gl.uniform1f(u.iTime, time);
      gl.uniform1f(u.eyeZ, distance);
      gl.uniform1i(u.stage, stage);
      gl.uniform1i(u.cloudStyle, cloudStyle);
      gl.uniform1f(u.surroundings, surroundings);
      gl.uniform1f(u.verticalFieldOfView, fov);
      gl.uniform1f(u.cloudScale, cloudScale);
      gl.uniform1i(u.showClouds, !machine && showClouds);
      gl.uniform1i(u.earth, !machine && earth);
      gl.uniform1i(u.showBackground, true);
      gl.uniform1i(u.useHardware, useHardware);
      gl.uniform1i(u.resetHistory, resetHistory);
      gl.uniform1i(u.moving, moving);
      gl.uniform1i(u.bloom, bloom);
      if (u.rotation) gl.uniformMatrix3fv(u.rotation, false, rotation);
      Object.entries(inputs).forEach(([key, input], unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        if (input === environment) gl.bindTexture(gl.TEXTURE_CUBE_MAP, environment);
        else gl.bindTexture(gl.TEXTURE_2D, input.texture);
        gl.uniform1i(u[key], unit);
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const view = { rotation, resolution: [width, height], fill, time, fov, distance, stage };
    if (useHardware) {
      if (!machine) {
        bind(shadowMap);
        gl.clearColor(1, 1, 1, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        drawHardware({ ...view, shadow: true });
      }
      bind(racks);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      drawHardware(view);
    }
    if (machine) pass('machine', surface, { hardware: racks });
    else
      pass('surface', surface, {
        iChannel0: environment,
        hardware: racks,
        rackDepth: shadowMap,
        ...maps,
      });
    if (!machine && showClouds)
      pass(
        'clouds',
        clouds,
        study
          ? { iChannel0: surface, worldMask: maps.worldMask, usaMask: maps.usaMask }
          : { iChannel0: surface },
      );
    pass('temporal', next, { iChannel0: surface, iChannel1: clouds, iChannel2: history });
    pass('image', null, { iChannel0: next });
    [history, next] = [next, history];
    if (fence) gl.deleteSync(fence);
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }
  return { draw, ready };
}
