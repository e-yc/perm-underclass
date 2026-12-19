// Earth in the live scene. Colour, terrain and the territory masks are all
// north-up. See assets/earth/README.md for sources and shader credits.
import * as THREE from "../vendor/three.module.min.js";

import { makeTerrain, voxel } from "./terrain.js";
import { cloudDrift, makeClouds } from "./clouds.js?v=cloud-drift";
import { makeSurf, swell } from "./water.js";

const SURROUNDINGS = 0.55;

// Bake the slowly changing Fronts density on the sphere. The voxel blocks
// and the smooth preview both interpolate between successive weather maps.
const weatherShader = /* glsl */ `
uniform float time;
varying vec2 coord;
const float pi = 3.14159265359;
float hash(float p){p=fract(p*.011);p*=p+7.5;p*=p+p;return fract(p);}
float noise(vec3 x){
    const vec3 stride=vec3(110,241,171);
    vec3 f=fract(x), u=f*f*(3.-2.*f);
    float n=dot(floor(x),stride);
    return mix(mix(mix(hash(n),hash(n+110.),u.x),mix(hash(n+241.),hash(n+351.),u.x),u.y),
               mix(mix(hash(n+171.),hash(n+281.),u.x),mix(hash(n+412.),hash(n+522.),u.x),u.y),u.z);
}
#define DEFINE_FBM(name,OCTAVES) float name(vec3 x){float v=0.,a=.5;for(int i=0;i<OCTAVES;++i){v+=a*noise(x);x=x*2.+vec3(100);a*=.5;}return v;}
DEFINE_FBM(fbm3,3)
DEFINE_FBM(fbm5,5)
// Wind fields rotate in the tangent plane, reversing with hemisphere.
void spiral(inout vec3 p,inout float front,vec3 axis,float radius,float strength){
    vec3 rel=p-axis;
    float d=dot(rel,rel)/(radius*radius);
    if(d>=1.)return;
    float swirl=(1.+.12*sin(time*.061+axis.y*12.))*strength*exp(-4.9*d)*(1.-d);
    vec3 pole=dot(axis,p)*axis;
    p=pole+cos(swirl)*(p-pole)+sin(swirl)*cross(axis,p);
    float v=(p.y-axis.y)/radius-.1;
    front=max(front,(1.-smoothstep(.03,.38,abs(v)))*(1.-smoothstep(.21,.97,d)));
}

float frontDensity(vec3 local){
    vec3 p=local;
    float t=time*.022;
    float wind=.095*sin(6.*p.y-.85*t)+.095*sin(time*.018);
    p.xz=mat2(cos(wind),sin(wind),-sin(wind),cos(wind))*p.xz;
    vec3 eddies=p;
    p+=.039*vec3(noise(13.*p+.3*t),noise(11.*p-.23*t),noise(19.*p))-.0195;
    // Basin-scale weather systems, independent of the camera. The signed
    // angle winds fronts in opposite directions in the two hemispheres.
    float front=0.;
    spiral(p,front,vec3(-0.489074,0.629320,0.603956),0.37,-4.8);
    spiral(p,front,vec3(-0.436810,0.669131,-0.601217),0.36,-2.5);
    spiral(p,front,vec3(0.695772,-0.615661,0.369949),0.25,2.9);
    spiral(p,front,vec3(-0.269469,-0.694658,0.666960),0.34,2.0);
    spiral(p,front,vec3(0.121572,-0.629320,-0.767578),0.39,4.8);
    spiral(p,front,vec3(-0.639436,-0.719340,-0.271425),0.45,2.9);

    vec3 q=p*vec3(5.,10.,5.);
    float shear=fbm3(q*.7+.5*t)-.44;
    q+=shear*vec3(.72,1.9,.61);
    q.y+=.23*(noise(q*2.9)-.5);
    float field=fbm5(q+vec3(t*.5,.1,-.3));
    // Small cumulus follows the prevailing wind, outside the large-scale
    // shear, so the wispy fronts retain flecks along their edges.
    float islands=fbm3(eddies*124.+vec3(0.,t,.14))-.44;
    float patches=fbm3(p*vec3(21.,62.,21.)+t)-.44;
    // Leave an arid corridor over the Sahara and Arabia.
    float dry=smoothstep(.89,.98,dot(local,vec3(.37,.40,.836)));
    float cover=field+.16*front+.22*patches+.33*islands-.13*dry;
    float mass = smoothstep(.497,.765,cover);
    #ifdef VOXEL_FRONTS
    // Keep an eye and a winding rainband readable at block resolution.
    // The whole North Atlantic system moves with the rest of the front.
    vec3 axis = vec3(-.489074,.629320,.603956);
    vec3 delta = eddies - axis;
    float r = length(delta);
    if (r < .29) {
        vec3 east = normalize(vec3(axis.z, 0., -axis.x));
        vec3 north = cross(axis, east);
        float angle = atan(dot(north, delta), dot(east, delta));
        float phase = angle + 33.*r - .058*(time-21.) + 1.8*patches;
        float band = smoothstep(.18, .90, cos(phase));
        float core = 1. - smoothstep(.055, .088, r);
        float storm = max(band, core) * smoothstep(.021, .055, r);
        storm *= (1. - smoothstep(.12, .26, r)) * (.71 + .58*patches);
        mass = mix(storm + mass*.29, mass, smoothstep(.145, .29, r));
    }
    #endif
    return mass;
}
void main(){
    vec2 a=(coord-.5)*vec2(2.*pi,-pi);
    vec3 p=vec3(sin(a.x)*cos(a.y),sin(a.y),cos(a.x)*cos(a.y));
    gl_FragColor=vec4(frontDensity(p),0.,0.,1.);
}
`;

const atmosphere = /* glsl */ `
uniform float time, radius, arrival, surge, weatherMix;
uniform int stage, previous;
uniform sampler2D weatherA, weatherB, worldMask, usaMask, usaColor;
const float surroundings = ${SURROUNDINGS};
const float pi = 3.14159265359;
const float degrees = pi/180.;
float square(float x){return x*x;}
float cubePower(float x){return x*square(x);}
float pow5(float x){return cubePower(x)*square(x);}
vec2 lonLat(vec3 p){
    return vec2(.5+atan(p.x,p.z)/(2.*pi),.5-asin(clamp(p.y,-1.,1.))/pi);
}
vec3 directionAt(float lon,float lat){
    vec2 a=vec2(lon,lat)*degrees;
    return vec3(sin(a.x)*cos(a.y),sin(a.y),cos(a.x)*cos(a.y));
}
// A soft front travels out from the previous territory, anchored to the
// globe as the camera turns. Chord distance stays continuous at the dateline.
float sweep(vec3 n){
    if(arrival>=1.) return 1.;
    if(stage==9){
        float d=distance(n,directionAt(${voxel ? "-82.25,40.5625" : "-82.75,40."}));
        float outer=smoothstep(.025,.16,d);
        return smoothstep(.075*outer,.22+.18*outer,arrival);
    }
    vec3 origin=stage==10?directionAt(-97.,38.):stage==11?directionAt(-100.,48.):
                stage==12?directionAt(-20.,24.):directionAt(-143.,14.);
    float d=distance(n,origin);
    float delay=.57*clamp(d/(stage==10?.96:2.),0.,1.);
    return smoothstep(delay,delay+.43,arrival);
}
vec3 finish(vec3 c){
    // Soft shoulder on bright snow, glints and clouds.
    c=max(vec3(0.),c);
    c=min(c,vec3(.64))+.36*(1.-exp(-max(c-.64,vec3(0.))/.36));
    return pow(c,vec3(.65));
}
float hash(float p){p=fract(p*.011);p*=p+7.5;p*=p+p;return fract(p);}
float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.13);
    p3+=dot(p3,p3.yzx+3.333);
    return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 x){
    vec2 i=floor(x), f=fract(x);
    float a=hash(i),b=hash(i+vec2(1,0)),c=hash(i+vec2(0,1)),d=hash(i+vec2(1,1));
    vec2 u=f*f*(3.-2.*f);
    return mix(a,b,u.x)+(c-a)*u.y*(1.-u.x)+(d-b)*u.x*u.y;
}
float noise(vec3 x){
    const vec3 stride=vec3(110,241,171);
    vec3 f=fract(x), u=f*f*(3.-2.*f);
    float n=dot(floor(x),stride);
    return mix(mix(mix(hash(n),hash(n+110.),u.x),mix(hash(n+241.),hash(n+351.),u.x),u.y),
               mix(mix(hash(n+171.),hash(n+281.),u.x),mix(hash(n+412.),hash(n+522.),u.x),u.y),u.z);
}
vec3 nationalDetail(vec2 uv,vec3 base,float lod){
    vec2 p=(uv*vec2(5400.,2700.)-vec2(750.,524.))/vec2(1050.,526.);
    vec2 margin=min(p,1.-p);
    float fade=smoothstep(.0,.064,min(margin.x,margin.y));
    return mix(base,textureLod(usaColor,p,max(0.,lod+.72)).rgb,fade);
}

vec3 states(vec2 uv,float lod){
    vec2 p=(uv*vec2(360.,180.)-vec2(50.,35.))/vec2(70.,35.);
    if(any(lessThan(p,vec2(0)))||any(greaterThan(p,vec2(1)))) return vec3(0.,1.,0.);
    return textureLod(usaMask,p,lod).rgb;
}
float territory(int stage,vec2 uv,float lod){
    if(stage==13)return 1.;
    if(stage==9)return states(uv,lod+1.).r;
    vec2 world=textureLod(worldMask,uv,lod).rg;
    return stage==10?world.g:stage==11?world.r:1.-world.r;
}
float cloudWeight(int stage,vec2 uv){
    if(stage==13)return .15+.77*surroundings;
    // With a soft edge at the coast, wisps can still cross state lines.
    float inPlay=smoothstep(.05,.82,territory(stage,uv,stage<11?3.7:2.6));
    float strength=stage<11?.095:stage==11?.34:.35+.22*surroundings;
    return mix(.97*surroundings,strength,inPlay);
}
vec3 spotlight(int stage,vec3 c,vec2 uv,vec3 local,float viewCos){
    float region=territory(stage,uv,0.);
    float mask=smoothstep(.39,.61,region);
    float feather=territory(stage,uv,stage<11?4.25:3.65);
    float vicinity=smoothstep(.01,.87,feather);
    float focus=mix(mask,vicinity,.41);
    // The outer, much wider pool of light links today's playable area
    // to the next expansion. On the last stage it covers the whole globe.
    float radial;
    if(stage==9||stage==10){
        vec2 xy=stage==9?vec2(-97.,38.):vec2(-100.,48.);
        xy*=degrees;
        vec3 east=vec3(cos(xy.x),0.,-sin(xy.x));
        vec3 up=vec3(sin(xy.x)*cos(xy.y),sin(xy.y),cos(xy.x)*cos(xy.y));
        vec2 d=vec2(dot(local,east),dot(local,cross(up,east)));
        vec2 extent=stage==9?vec2(.63,.43):vec2(.92,.97);
        radial=(1.-smoothstep(.52,1.2,length(d/extent)))*smoothstep(.08,.41,dot(local,up));
    }else{
        radial=smoothstep(.02,.91,viewCos);
    }
    float glow=max(focus,mix(.05,.53,surroundings)*radial);
    float luma=dot(c,vec3(.23,.66,.11));
    vec3 muted=mix(c,vec3(.62,.86,1.19)*luma,.71-.43*surroundings);
    vec3 result=mix(muted*(.005+.95*surroundings*surroundings),c,glow);
    if(stage<12){
        result+=mask*(c*vec3(.33,.28,.16)+vec3(.036,.034,.015))*(1.-smoothstep(.60,1.,luma));
    }else if(stage==12){
        result+=mask*(vec3(.002,.023,.045)+vec3(.035,.11,.14)*c);
    }else{
        result*=mix(.44+.55*surroundings,1.,radial);
    }
    // Borders are thin on the national view, then disappear as the scope widens.
    if(stage==9){
        vec3 us=states(uv,0.);
        float line=1.-smoothstep(.20,.82,us.g);
        result=mix(result,vec3(1.,.87,.58),.38*mask*line);
    }
    if(stage<=10) {
        float rim=1.-smoothstep(.018,stage==9?.225:.18,abs(region-.5));
        result=mix(result,vec3(1.12,.79,.31),rim*(stage==9?.86:.53)*smoothstep(.05,.38,viewCos));
    }
    return result;
}

// In the smooth preview the surface stays fixed. Look up the moving
// weather in the opposite direction for both the volume and its shadow.
uniform float drift;
float density(vec3 p){
    vec2 uv=lonLat(normalize(p)) - vec2(drift,0.);
    return mix(textureLod(weatherA,uv,0.).r,textureLod(weatherB,uv,0.).r,weatherMix);
}

// March only the thin shell in front of the surface. Lengths here are
// fractions of the globe radius, independent of click squash and zoom.
vec3 clouds(vec3 color,vec3 base,vec3 eye,vec3 sun,float distance,float weight){
    const float thickness=.022/.85;
    float stepSize=min(distance/8.,.008);
    vec4 sum=vec4(0.);
    for(int i=0;i<8;i++){
        vec3 p=base+eye*((float(i)+.5)*stepSize);
        float h=(length(p)-1.)/thickness;
        if(h>.87)break;
        float d=density(p);
        if(d<.01)continue;
        float profile=smoothstep(.08,.35,h)*(1.-smoothstep(.42,.86,h));
        profile*=1.-smoothstep(.26+.29*d,.55+.33*d,h);
        float day=smoothstep(-.40,.6,dot(normalize(p),sun));
        float wrap=clamp(.65+1.8*(d-density(p+.006*sun)),0.,1.);
        vec3 diffuse=mix(vec3(.1,.18,.31),vec3(1.,.99,.97),day);
        vec3 light=diffuse*(.34+.67*h+.54*wrap)+vec3(.028,.049,.081);
        sum=mix(sum,vec4(light,1.),1.-exp(-d*profile*stepSize*147.));
    }
    return color*(1.-weight*sum.a)+weight*sum.rgb;
}
`;

const surfaceShader = /* glsl */ `
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow;
#include <shadowmask_pars_fragment>
${atmosphere}
uniform sampler2D earthColor, earthDepth, earthHeight;
varying vec3 surface;
void main(){
    vec3 n=normalize(surface), local=n;
    vec3 v=normalize(cameraPosition/radius-n);
    vec3 sun=normalize(vec3(1.,1.3,.6)*mat3(viewMatrix));
    vec2 uv=lonLat(n);
    float viewCos=clamp(dot(n,v),0.,1.);
    float footprint=max(length(dFdx(n)),length(dFdy(n)))/(2.*pi);
    float lod=log2(max(.001,footprint*float(textureSize(earthColor,0).x)));
    vec3 map=textureLod(earthColor,uv,max(0.,lod-.45)).rgb;
    float progress=sweep(n);
    if(stage<=10)map=nationalDetail(uv,map,lod);
    else if(previous==10)map=mix(nationalDetail(uv,map,lod),map,progress);
    float hLod=max(0.,lod-.75);
    float depth=1.-textureLod(earthDepth,uv,hLod).r;
    // The depth grid alone loses the shoreline in shallow bays. Resolve
    // water from Blue Marble's blue reflectance, including the Great Lakes.
    float blue=map.b-max(map.r,map.g);
    float wet=max(smoothstep(.024,.078,blue),smoothstep(.05,.17,depth));
    vec2 texel=exp2(hLod)/vec2(textureSize(earthHeight,0));
    vec2 gradient=vec2(
       textureLod(earthHeight,uv+vec2(texel.x,0),hLod).r-textureLod(earthHeight,uv-vec2(texel.x,0),hLod).r,
       textureLod(earthHeight,uv-vec2(0,texel.y),hLod).r-textureLod(earthHeight,uv+vec2(0,texel.y),hLod).r);
    vec3 east=normalize(vec3(local.z,0.,-local.x)+vec3(.000001,0,0));
    vec3 north=cross(local,east);
    vec3 landNormal=normalize(n-(east*gradient.x+north*gradient.y)*1.42);
    float daylight=smoothstep(-.38,.52,dot(n,sun));
    float direct=max(0.,dot(landNormal,sun));
    vec3 land=pow(map,vec3(1.29))*vec3(1.21,1.34,1.18);
    land*=.16+.44*daylight+.82*direct;

    // A broad reflected sun breaks into animated glints on smaller waves.
    float shelf=1.-smoothstep(.002,.105,depth);
    float warm=1.-smoothstep(.33,.82,abs(local.y));
    vec3 sea=mix(vec3(.003,.022,.104),vec3(.006,.077,.22),1.-smoothstep(.04,.85,depth));
    sea+=shelf*vec3(.006,.026+.096*warm,.052)+map*vec3(.015,.064,.18);
    sea*=.24+.44*daylight+.77*max(dot(n,sun),0.);
    vec3 ripples=local*105.+vec3(time*.51,0.,time*.32);
    float wind=noise(ripples)-.5;
    float swell=sin(local.y*233.+4.*wind+time*1.5);
    vec3 waveNormal=normalize(n+(.099*wind*east+.025*swell*north));
    float shine=max(0.,dot(waveNormal,normalize(sun+v)));
    sea+=vec3(1.,.92,.76)*daylight*(.42*pow(shine,145.)+.83*pow(shine,850.));
    sea+=vec3(.006,.026,.064)*cubePower(1.-viewCos);
    vec3 light=mix(land,sea,wet);
    vec3 target=spotlight(stage,light,uv,local,viewCos);
    float weight=cloudWeight(stage,uv);
    if(stage!=previous){
        target=mix(spotlight(previous,light,uv,local,viewCos),target,progress);
        weight=mix(cloudWeight(previous,uv),weight,progress);
    }
    light=target*(1.-.38*weight*density(n+.0176*sun));
    light*=mix(1.,getShadowMask(),.73*smoothstep(0.,.35,dot(n,sun)));
    float limb=1.-viewCos;
    vec3 haze=mix(vec3(.038,.148,.41),vec3(.22,.57,1.),daylight);
    light=light*(1.-.40*cubePower(limb))+haze*(.025+.23*square(limb)+.86*pow5(limb));
    float path=sqrt(viewCos*viewCos+.05244)-viewCos;
    light=clouds(light,n,v,sun,path,weight);
    // Pull back from Ohio's flat sky into the satellite view.
    float reveal=stage==9?progress:1.;
    gl_FragColor=vec4(mix(vec3(.89,.925,.933),finish(light),reveal),1.);
}
`;

// Real blocks, with broad flat planes of color. The cloud layer above
// them shares the shadow map with the terrain and racks.
const tileShader = /* glsl */ `
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow;
#include <shadowmask_pars_fragment>
${atmosphere}
uniform sampler2D earthDepth;
uniform float heat;
varying vec3 surface;
#ifdef USE_TILES
varying vec3 tint, face, center, cell;
varying float area;
varying float waveHeight;
#endif

float focusAt(int s, vec3 local, float region, float front) {
    if(s == 13) return mix(.73,1.,smoothstep(0.,.72,front));
    if(s == 12) return region == 12. ? 1. : 0.;
    if(s == 11) return region == 12. ? 0. : 1.;
    vec3 axis = s == 9 ? vec3(-.782,.616,-.096) : vec3(-.659,.743,-.116);
    float near = s == 9 ? smoothstep(.66,.98,dot(local,axis)) : smoothstep(.25,.91,dot(local,axis));
    return max(.11*near,step(region,float(s)));
}
vec3 paint(int s,vec3 c,vec3 local,float region,float front){
    float focus=focusAt(s,local,region,front);
    float gray=dot(c,vec3(.23,.66,.11));
    vec3 distant=mix(c,vec3(.66,.87,1.13)*gray,.37)*surroundings;
    return mix(distant,c,focus);
}

void main(){
    vec3 n=normalize(surface);
    vec3 sun=normalize(vec3(1.,1.3,.6)*mat3(viewMatrix));
    vec3 v=normalize(cameraPosition/radius-n);
    float front=max(0.,dot(n,v));
    vec3 local=n;
    vec3 wall=n;
    float region=12.,top=1.,bevel=0.;
    vec3 color=vec3(.28,.65,.95);
    #ifdef USE_TILES
        local=normalize(center);
        wall=normalize(face);
        region=area;
        color=tint;
        top=step(.8,dot(wall,local));
        float edge=max(abs(cell.x),abs(cell.z));
        float aa=max(.018,fwidth(edge)*.6);
        bevel=smoothstep(.46-aa,.46+aa,edge)*top;
    #endif
    vec2 uv=lonLat(local);
    float noon=smoothstep(-.74,.64,dot(local,sun));
    float direct=max(0.,dot(wall,sun));
    if(region==12.){
        // Sunlit shelves give way to deeper blues. Reflections travel
        // with each swell, with a few broken glints on the highest tops.
        float shelf=smoothstep(.32,.94,textureLod(earthDepth,uv,3.).r);
        shelf=floor(shelf*4.+.5)*.25;
        float coast=smoothstep(.02,.53,textureLod(worldMask,uv,5.4).r);
        color=mix(vec3(.21,.56,.90),vec3(.20,.89,.96),shelf*.39+coast*.61);
        float spec=max(0.,dot(local,normalize(sun+v)));
        #ifdef USE_TILES
        float variation=hash(floor(uv*800.));
        color+=vec3(.047,.076,.077)*(waveHeight + .65*(variation-.5));
        float crest=smoothstep(.70,.97,waveHeight+.13*variation);
        color+=vec3(.38,.42,.37)*smoothstep(.934,.998,spec)*(.46+.25*waveHeight);
        vec2 mark=fract(cell.xz*2.)-.5;
        float dash=step(abs(mark.y+.33*variation-.12),.080)*step(abs(mark.x),.15+.19*variation);
        color+=vec3(.41,.43,.41)*top*crest*dash;
        #endif
    }
    color*=mix(.47+.27*direct,.66+.235*noon+.24*direct,top);
    color+=bevel*vec3(.048,.047,.036);
    color*=mix(1.,getShadowMask(),.37*smoothstep(0.,.4,dot(local,sun)));
    float progress=sweep(n);
    vec3 dst=paint(stage,color,local,region,front);
    if(stage!=previous){
        dst=mix(paint(previous,color,local,region,front),dst,progress);
    }
    float rim=cubePower(1.-front);
    dst=mix(dst,vec3(.38,.70,1.)*(.55+.55*noon),rim*.37);
    dst=mix(dst,vec3(1.,.44,.085)*(.8+.2*top),heat);
    float reveal=stage==9?progress:1.;
    gl_FragColor=vec4(mix(vec3(.89,.925,.933),dst,reveal),1.);
}
`;

// The far plane uses the real off-axis camera. Moving the research panel,
// dragging or pressing the planet cannot move the halo off the horizon.
const spaceShader = /* glsl */ `
${atmosphere}
varying vec3 ray;
void main(){
    vec3 d=normalize(ray);
    vec3 eye=cameraPosition/radius;
    vec3 tangent=eye-d*dot(d,eye);
    float height=max(0.,length(tangent)-1.)*.85;
    vec3 sun=normalize(vec3(1.,1.3,.6)*mat3(viewMatrix));
    float day=smoothstep(-.55,.6,dot(normalize(tangent),sun));
    vec2 px=gl_FragCoord.xy;
    float clump=.25*cubePower(noise(px*.024))+.66*pow5(noise(100.+px*.012));
    float star=pow(hash(px),1400.)*(.52+.38*noise(time*.5+px.yx*10.));
    vec3 light=clump*star*vec3(3.,3.8,5.);
    light+=mix(vec3(.032,.11,.35),vec3(.24,.63,1.2),day)
        *(.84*exp(-height*72.)+.18*exp(-height*14.)+.018*exp(-height*3.));
    light+=vec3(.001,.002,.005)+surge*vec3(.085,.032,.002);
    gl_FragColor=vec4(finish(light),1.);
}
`;

export function createEarth(renderer, radius, scene, camera, wave, waveHead) {
  const uniforms = THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
  for (const key of ["time", "heat", "radius", "arrival", "surge", "weatherMix", "drift", "stage", "previous", "weatherA", "weatherB"]) {
    uniforms[key] = { value: 0 };
  }

  // Keep the colored tiles and a simple sea even without WebGL 2 or if
  // the weather maps fail to load. The smooth version uses a base map.
  const loader = new THREE.TextureLoader();
  const fallback = new THREE.MeshLambertMaterial({ color: 0x214a76 });
  const surface = new THREE.Mesh(new THREE.SphereGeometry(voxel ? radius - 0.063 : radius, 160, 96), fallback);
  surface.receiveShadow = true;
  const root = new THREE.Group();
  root.add(surface);
  const advanced = renderer.capabilities.isWebGL2;
  let land, ocean, blockMaterial;
  if (voxel) {
    const plain = new THREE.MeshLambertMaterial({ color: 0xdadada });
    // Keep the active region legible while the detailed maps load, or
    // permanently on WebGL 1. Lambert lighting operates in linear color.
    plain.onBeforeCompile = (shader) => {
      shader.uniforms.stage = uniforms.stage;
      shader.vertexShader = "attribute vec3 zone; uniform int stage;\n" +
        shader.vertexShader.replace("#include <color_vertex>", `
          #include <color_vertex>
          bool activeZone = stage == 12 ? zone.x == 12. : zone.x <= float(stage);
          if (!activeZone) vColor.rgb *= ${SURROUNDINGS ** 2.2};
        `);
    };
    land = makeTerrain(radius, plain, false);
    ocean = makeTerrain(radius, plain, true);
    root.add(land, ocean);
  }
  function setTerritory(stage) {
    // The shader labels stages 9–13. The game indexes them from zero.
    uniforms.stage.value = stage + 1;
  }
  const maps = voxel ? [] : ["earthColor"];
  if (advanced) {
    maps.push("earthDepth", "usaMask", "worldMask");
    if (!voxel) maps.push("earthHeight", "usaColor");
  }
  let loaded = 0;
  for (const name of maps) {
    const url = new URL("../assets/earth/" + name + ".webp", import.meta.url);
    const texture = loader.load(url.href, () => {
      if (name === "earthColor") {
        // SphereGeometry uses a different longitude origin from lonLat().
        const basic = texture.clone();
        basic.flipY = true;
        basic.offset.x = .25;
        basic.colorSpace = THREE.SRGBColorSpace;
        fallback.map = basic;
        fallback.color.set(0xffffff);
        fallback.needsUpdate = true;
      }
      if (advanced) renderer.initTexture(texture);
      if (++loaded === maps.length && advanced) {
        surface.material = material;
        if (land) {
          land.material.dispose();
          land.material = ocean.material = blockMaterial;
        }
        fallback.map?.dispose();
        fallback.dispose();
      }
    });
    texture.flipY = false;
    if (!name.startsWith("usa")) texture.wrapS = THREE.RepeatWrapping;
    uniforms[name] = { value: texture };
  }
  if (!advanced) return { root, update: (_, stage) => setTerritory(stage) };

  const material = new THREE.ShaderMaterial({
    uniforms, lights: true, fragmentShader: voxel ? tileShader : surfaceShader,
    vertexShader: /* glsl */ `
      #include <common>
      #include <shadowmap_pars_vertex>
      varying vec3 surface;
      #ifdef USE_TILES
        attribute vec3 zone;
        uniform float time, arrival;
        uniform int stage;
        varying vec3 tint, face, center, cell;
        varying float area, waveHeight;
        ${swell}
      #endif
      void main(){
          vec3 objectNormal=normal;
          surface=position;
          #ifdef USE_TILES
            surface=(instanceMatrix*vec4(position,1.)).xyz;
            center=instanceMatrix[3].xyz;
            vec3 anchor=center;
            face=objectNormal=normalize(mat3(instanceMatrix)*normal);
            tint=instanceColor;
            area=zone.x;
            cell=position;
            waveHeight=0.;
            if(area==12.) {
                vec3 up=normalize(instanceMatrix[1].xyz);
                vec3 offset=mat3(instanceMatrix)*vec3(zone.y,0.,zone.z);
                anchor-=offset;
                float build=stage==12?arrival:stage==13?1.-arrival:0.;
                waveHeight=tide(normalize(center),time);
                // As the ocean becomes buildable, reveal the boundaries
                // between plots and quiet the swell under the rack feet.
                surface+=up*(.029-.016*build)*waveHeight-.04*build*(surface-anchor);
                cell.xz=(cell.xz+zone.yz)*.5;
            }
          #endif
          vec4 worldPosition=modelMatrix*vec4(surface,1.);
          #ifdef USE_TILES
            worldPosition.xyz+=hopOf(anchor);
          #endif
          vec3 transformedNormal=normalMatrix*objectNormal;
          #include <shadowmap_vertex>
          gl_Position=projectionMatrix*viewMatrix*worldPosition;
      }`,
  });
  let clouds;
  if (voxel) {
    blockMaterial = new THREE.ShaderMaterial({
      uniforms: { ...uniforms, ...wave }, lights: true, vertexShader: waveHead + material.vertexShader,
      fragmentShader: tileShader, defines: { USE_TILES: 1 },
    });
    clouds = makeClouds(radius, uniforms);
    root.add(clouds.mesh, makeSurf(land, radius, uniforms, wave, waveHead));
  }
  const plane = new THREE.PlaneGeometry(2, 2);
  const sky = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    uniforms, depthWrite: false, fragmentShader: spaceShader,
    vertexShader: /* glsl */ `
      varying vec3 ray;
      void main(){
          gl_Position=vec4(position.xy,1.,1.);
          ray=(inverse(projectionMatrix)*gl_Position).xyz*mat3(viewMatrix);
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = 1;
  sky.raycast = () => {};
  root.add(sky);

  const bake = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    defines: voxel ? { VOXEL_FRONTS: 1 } : {},
    uniforms: { time: { value: 0 } },
    depthWrite: false, depthTest: false, fragmentShader: weatherShader,
    vertexShader: /* glsl */ `
      varying vec2 coord;
      void main(){
          coord=uv;
          gl_Position=vec4(position.xy,0.,1.);
      }`,
  }));
  bake.frustumCulled = false;
  const screen = new THREE.Camera();
  const weather = [0, 1].map(() => new THREE.WebGLRenderTarget(1536, 768, {
    depthBuffer: false, wrapS: THREE.RepeatWrapping, format: THREE.RedFormat,
    generateMipmaps: voxel, minFilter: voxel ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter,
  }));
  const interval = .8;
  let last = -1;
  function forecast(tick) {
    bake.material.uniforms.time.value = 21 + interval * tick;
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(weather[tick % 2]);
    renderer.render(bake, screen);
    renderer.setRenderTarget(target);
  }

  let elapsed = 0;
  function update(dt, stage, arrival, scale, surge, fill = 0, closeUp = false) {
    setTerritory(stage);
    uniforms.heat.value = stage === 12 ? THREE.MathUtils.smoothstep(fill, .65, 1) : 0;
    elapsed += dt;
    const tick = Math.floor(elapsed / interval);
    if (last < 0) forecast(tick);
    if (last !== tick) forecast(tick + 1);
    last = tick;
    uniforms.weatherA.value = weather[tick % 2].texture;
    uniforms.weatherB.value = weather[(tick + 1) % 2].texture;
    uniforms.weatherMix.value = elapsed / interval - tick;
    uniforms.time.value = 21 + elapsed;
    uniforms.radius.value = radius * scale;
    uniforms.surge.value = surge;
    uniforms.previous.value = arrival < 1 ? Math.max(9, stage) : stage + 1;
    uniforms.arrival.value = arrival;
    if (clouds) {
      // A tall pump can put the camera outside the usual close-up radius.
      const distance = !closeUp && loaded === maps.length ? camera.position.length() / uniforms.radius.value : 0;
      clouds.update(elapsed, stage, arrival, fill, distance);
    } else {
      uniforms.drift.value = cloudDrift(elapsed);
    }
  }
  // Compile offscreen before expanding Ohio, using the game's actual lights
  // and shadows so the first orbit does not compile a different program.
  function warm() {
    const plain = land?.material;
    if (land) land.material = ocean.material = blockMaterial;
    surface.material = material;
    renderer.compileAsync(root, camera, scene);
    // Three compiles visible materials only. Prepare the animated shadow
    // program now too, before the clouds enter the Ohio pullback.
    if (clouds) {
      const { geometry, customDepthMaterial } = clouds.mesh;
      renderer.compileAsync(new THREE.Mesh(geometry, customDepthMaterial), camera, scene);
    }
    if (land) land.material = ocean.material = plain;
    surface.material = fallback;
    renderer.compileAsync(bake, screen).then(() => {
      if (last < 0) update(0, 8, 0, 1, 0);
    });
  }
  return { root, update, warm };
}
