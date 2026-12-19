// Add a surface pass to the existing Lambert shader. The game's projected
// ink and baked vertex paint are still the input to every finish.
const shading = `
varying vec3 vObject;
varying float vTrim;
uniform float clockFX;
uniform int finishFX;
uniform bool paired;
uniform bool animateFX;
uniform vec4 inkFX;
float hashCell(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float band(float x, float w) {
  return 1.0 - smoothstep(.28*w, w, abs(x));
}
vec3 iridescence(float u) {
  return .52 + .48 * cos(6.28318 * (vec3(0., -.333, .333) + u));
}
vec3 develop(vec3 color, vec3 N) {
  float t = clockFX;
  float edge = 1. - abs(N.z);
  // Quantise in object space so the tiny reflections turn with the print.
  vec3 p = (floor(vObject * 64.) + .5) / 64.;
  vec2 xy = p.xy + vec2(.4,-.2) * p.z;
  float seed = hashCell(floor(xy * 41.));
  float value = dot(color, vec3(.25,.62,.13));
  float lit = smoothstep(.015,.5,value);
  float glint = smoothstep(.977,1.,cos(7.*t + seed*37.));
  float facet = dot(N,vec3(-.32,.82,.5));
  if (finishFX == 0) {
    // Branching, stepped ice on upward faces with a travelling thaw line.
    float level = .24*cos(1.9*t) + .08 + .12*cos(xy.x*20.) + .08*(seed-.5);
    float frost = smoothstep(level-.04,level+.06,p.y + .25*N.y);
    float trunk = abs(fract(8.*xy.x + .13*floor(4.*xy.y))-.5);
    float branch = abs(fract(20.*xy.y - trunk*2.)-.5);
    float ridge = max(band(trunk,.08),band(branch,.14)*step(trunk,.35));
    vec3 ice = vec3(.38,.82,1.);
    vec3 c = color * vec3(.61,.78,.94) + ice * (.22*edge + .06*max(0.,facet));
    c += (.025 + .14 * lit + .25 * ridge) * frost * vec3(.81,.94,1.);
    c += glint * step(.66,seed) * ice * 1.3;
    if (paired) c += vec3(1.,.22,.035) * smoothstep(.08,.44,p.y) * (.44+.21*sin(9.*t+7.*p.x));
    return c;
  }
  if (finishFX == 1) {
    // Two hard reflections from a strip light, interrupted at each bevel.
    float sweep = mod(t*(paired?.83:.59)+.77,2.) - 1.;
    float d = xy.x - .47*xy.y - sweep + .125*facet;
    float shine = band(d,.088) + .47*band(d-.13,.025);
    float bounce = .5 + .5*cos(6.*N.x-3.2*N.y+2.*t);
    vec3 gold = vec3(1.,.66,.135);
    vec3 c = color * (vec3(.90,.72,.55) + bounce * vec3(.40,.43,.52));
    c += gold * (edge*.26 + .08*lit) + vec3(1.,.88,.45) * shine * (.12+.87*lit);
    return c + step(.93,seed)*glint*lit*vec3(1.,.95,.35);
  }
  if (finishFX == 2) {
    // Energy travels along small right-angled traces in the actual surface.
    float cycle = fract(t*(paired ? .8 : .52));
    float wave = band(p.y - cycle * 1.5 + .75, .105);
    vec2 grid = floor(xy*56.);
    float rail = floor(grid.y/7.);
    float lead = floor(hashCell(vec2(rail,1.))*24.)-12.;
    float route = mod(grid.y,7.) - clamp(grid.x-lead,0.,4.) - 1.;
    float trace = 1. - step(.1,abs(route));
    float pulse = band(fract(.014*grid.x - .83*t + rail*.177)-.5, .18);
    vec3 light = paired ? vec3(.18,.58,1.) : vec3(.03,1.,.84);
    vec3 c = color * vec3(.83,.9,1.06);
    c += light * (.32*wave + .16*edge) * (.22+.78*lit);
    return c + light * trace * (.028 + 1.43*pulse + .50*wave);
  }
  // Fine spectral facets shear with the viewing angle, like holographic foil.
  float h = .72*xy.x + .5*xy.y + .35*N.x + .22*N.y - .18*t;
  vec3 rainbow = iridescence(h);
  float fleck = hashCell(floor(xy*19.));
  float fire = band(fract(h*2.+.15*fleck) - .5, .13);
  vec3 c = color * (.73+.40*rainbow) + (.04+.36*lit+.13*edge)*rainbow;
  c += (.04+.42*lit) * fire * mix(rainbow,vec3(1.),.36);
  c += glint * step(.87,seed) * vec3(.99,.81,1.);
  if (paired) c += vec3(.11,1.,.62)*band(p.y-.36*sin(2.4*t),.15)*.36;
  return c;
}
// Restrict the copy-specific effects to the print, leaving the rolled
// ornaments clear. A second roll can still show through the first.
vec3 finishInk(vec3 c, vec3 normal) {
  vec2 pixel = floor(vObject.xy * 52.);
  float chip = hashCell(pixel);
  float t = clockFX;
  if (inkFX.x > .5) {
    float heat = smoothstep(.25,.45,length(vObject.xy)) * (.6+.4*sin(3.8*t+chip*12.));
    c = c*(1.-.45*heat) + vec3(1.,.23,.016)*heat*step(.81,chip);
  }
  if (inkFX.y > .5) {
    float drip = hashCell(vec2(pixel.x,1.));
    float bead = fract(.76*t + drip*7. + pixel.y*.018);
    c += vec3(.25,.66,.97) * step(.81,drip) * band(bead-.5,.056);
  }
  if (inkFX.z > .5) {
    float mist = .5 + .5*sin(9.*vObject.y - 3.*t);
    c += vec3(.10,.88,.52) * mist * (.065+.28*(1.-abs(normal.z)));
  }
  if (inkFX.w > .5) {
    float star = smoothstep(.9,1.,cos(5.*t + chip*72.));
    c += (iridescence(chip)+.23)*star*step(.81,chip);
  }
  return c;
}
`;

const finishes = ["frosted", "gilded", "charged", "prismatic"];
const pairings = ["burnt", "gold", "soggy", "haunted"];
const inks = ["burnt", "soggy", "haunted", "glitter"];

// Install once per material. A belt slot can go from a finished print to
// a plain one many times without recompiling or retaining the last roll.
export function makePrintSurface(paint) {
  const ink = paint.onBeforeCompile;
  const program = paint.customProgramCacheKey();
  const uniforms = {
    clockFX: {value: 0}, finishFX: {value: -1},
    paired: {value: false}, animateFX: {value: false},
    inkFX: {value: [0,0,0,0]},
  };
  paint.onBeforeCompile = shader => {
    ink(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = "varying vec3 vObject; varying float vTrim;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        vObject = position;
        vTrim = float(uv.x < 0.);
      `);
    shader.fragmentShader = shading + shader.fragmentShader.replace("#include <opaque_fragment>", `
      if (animateFX) {
        vec3 coat = finishFX < 0 ? outgoingLight : develop(outgoingLight, normal);
        outgoingLight = mix(outgoingLight,finishInk(coat,normal),1. - vTrim);
      }
      #include <opaque_fragment>
    `);
  };
  // The combo viewer uses plain Lambert, the belt adds projected ink.
  paint.customProgramCacheKey = () => program + ":print-surface";
  let active = false;
  return {
    get active() { return active; },
    set(finish, mods = []) {
      const index = finishes.indexOf(finish);
      uniforms.finishFX.value = index;
      uniforms.paired.value = index >= 0 && mods.includes(pairings[index]);
      inks.forEach((id,i) => uniforms.inkFX.value[i] = Number(mods.includes(id)));
      active = index >= 0 || uniforms.inkFX.value.includes(1);
      uniforms.animateFX.value = active;
    },
    update(seconds, enabled = true) {
      uniforms.clockFX.value = seconds;
      uniforms.animateFX.value = active && enabled;
    },
  };
}
