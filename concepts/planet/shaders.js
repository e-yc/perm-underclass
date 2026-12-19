// WebGL 2 adaptation of Morgan McGuire's supplied planet ray tracer (@CasualEffects,
// https://casual-effects.com). The shader uses the noise functions from
// https://www.shadertoy.com/view/4dS3Wd cited in the supplied Common pass.
// All colors reaching the final pass are linear. Surface alpha is eye distance.
const planetShaders = {
common: `
precision highp float;
precision highp int;
uniform vec3 iResolution;
uniform float iTime;
uniform vec4 iMouse;
uniform bool showClouds;
uniform bool autoRotate;
uniform bool showBackground;
uniform bool earth;
uniform float cloudScale;
uniform float eyeZ;
uniform mat3 rotation;
const bool showPlanet = true;
const bool debugMaterials = false;
#define time (iTime)
#define Vector2 vec2
#define Point3 vec3
#define Vector3 vec3
#define Color3 vec3
#define Radiance3 vec3
#define Radiance4 vec4
#define Irradiance3 vec3
#define Power3 vec3
#define Biradiance3 vec3
const float pi=3.1415926535;
const float degrees=pi/180.0;
const float inf=1.0/1e-10;
float square(float x){return x*x;}
float pow3(float x){return x*square(x);}
float pow4(float x){return square(square(x));}
float pow8(float x){return square(pow4(x));}
float pow5(float x){return x*square(square(x));}
float infIfNegative(float x){return x>=0.0?x:inf;}
struct Ray {Point3 origin; Vector3 direction;};
struct Material {Color3 color; float metal; float smoothness;};
struct Surfel {Point3 position; Vector3 normal; Material material;};
struct Sphere {Point3 center; float radius; Material material;};
bool intersectSphere(Point3 C, float r, Ray R, inout float nearDistance, inout float farDistance){
    Vector3 v=R.origin-C;
    float b=2.0*dot(R.direction,v), c=dot(v,v)-square(r), d=square(b)-4.0*c;
    if(d<0.0)return false;
    float h=sqrt(d);
    float t0=infIfNegative((-b-h)*0.5),t1=infIfNegative((-b+h)*0.5);
    nearDistance=min(t0,t1); farDistance=max(t0,t1);
    return nearDistance<inf;
}
float hash(float p){p=fract(p*.011);p*=p+7.5;p*=p+p;return fract(p);}
float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.13);
    p3+=dot(p3,p3.yzx+3.333);
    return fract((p3.x+p3.y)*p3.z);
}
float noise(float x){
    float i=floor(x),f=fract(x);
    return mix(hash(i),hash(i+1.),f*f*(3.-2.*f));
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
#define DEFINE_FBM(name,OCTAVES) float name(vec3 x){float v=0.,a=.5;for(int i=0;i<OCTAVES;++i){v+=a*noise(x);x=x*2.+vec3(100);a*=.5;}return v;}
DEFINE_FBM(fbm3,3)
DEFINE_FBM(fbm5,5)
DEFINE_FBM(fbm6,6)
uniform float verticalFieldOfView;
const Vector3 w_i=Vector3(1.,1.3,.6)/1.7464;
const Biradiance3 B_i=Biradiance3(2.9);
const Point3 planetCenter=Point3(0);
const float planetMaxRadius=1.;
const float cloudMinRadius=.85;
const Radiance3 atmosphereColor=Color3(.3,.6,1.)*1.6;
float cloudDensity(Point3 X,float t){
    Point3 p=X*vec3(1.5,2.5,2.);
    return fbm5(p+1.5*fbm3(p-t*.047)-t*vec3(.03,.01,.01))-.42;
}
// Thin, wind-sheared fronts follow the globe as it turns. Both the sun
// and camera rays sample this field so the shadows travel with the clouds.
const float earthRadius=.85;
const float weatherTop=.872;
float weather(vec3 world){
    vec3 p=rotation*world;
    float angle=.13*sin(p.y*8.)+.28*fbm3(4.2*p+time*.009)+.006*time;
    p.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xz;
    vec3 q=p*vec3(6.,10.,6.);
    float curl=fbm3(q*1.43-time*.019);
    float bands=fbm5(q+2.4*curl+vec3(0.,.035*time,0.));
    return smoothstep(.505,.76,bands+.32*(fbm3(q*15.)-.44));
}
Color3 shadowedAtmosphereColor(vec2 fragCoord,vec3 size,float minVal){
    vec2 rel=.65*(fragCoord.xy-size.xy*.5)/size.y;
    float a=min(1.,pow(max(0.,1.-dot(rel,rel)*6.5),2.4)+
        max(abs(rel.x-rel.y)-.35,0.)*12.+max(0.,.2+dot(rel,vec2(2.75))));
    return atmosphereColor*mix(minVal,1.,a);
}
Ray primaryRay(vec2 coord){
    return Ray(vec3(0.,0.,eyeZ), normalize(vec3(coord-iResolution.xy*.5,
        iResolution.y/(-2.*tan(verticalFieldOfView*.5)))));
}
`,
machine: `
uniform highp sampler2D hardware;

// The exposed heat shield has staggered plates and glowing service trenches.
vec3 shield(vec3 n){
    vec3 v=rotation*n;
    float row=(asin(clamp(v.y,-1.,1.))/pi+.5)*24.;
    float count=max(4.,floor(.5+49.*cos(pi*((floor(row)+.5)/24.-.5))));
    vec2 tile=vec2((atan(v.x,v.z)/(2.*pi)+.5)*count + hash(floor(row)),row);
    vec2 edge=abs(fract(tile)-.5);
    float seam=smoothstep(.41,.48,max(edge.x,edge.y));
    vec3 steel=vec3(.022,.023,.025)*(.55+.65*hash(floor(tile)))*(.75+.38*n.y);
    float heat=.18+.92*smoothstep(.32,.7,noise(v*4.+.055*time));
    return steel+vec3(.73,.195,.018)*heat*(seam+.13*pow(seam,.33));
}

// Faceted moon from a small set of tangent planes, fixed in the game sky.
vec3 sky(vec2 coord){
    vec3 c=vec3(.842,.883,.896);
    vec2 uv=((coord-iResolution.xy*.5)/iResolution.y-vec2(.561,.074))/.057;
    if(dot(uv,uv)>1.08)return c;
    vec3 n=normalize(vec3(uv,sqrt(max(0.,1.-dot(uv,uv)))));
    vec3 face=n;
    float best=-1.;
    for(int i=0;i<54;++i){
        float z=(float(i)+.5)/27.-1., a=2.3999632*float(i);
        vec3 v=vec3(vec2(cos(a),sin(a))*sqrt(1.-z*z),z);
        float d=dot(v,n);
        if(d>best){best=d;face=v;}
    }
    if(length(uv)*best>.961)return c;
    float lit=dot(face,normalize(vec3(-.25,.8,.59)));
    return vec3(.862,.801,.656)*(.61+.33*lit);
}
void mainImage(out vec4 fragColor,in vec2 coord){
    Ray ray=primaryRay(coord);
    float t=8., farD=8.;
    vec4 rack=texelFetch(hardware,ivec2(coord),0);
    bool hit=intersectSphere(vec3(0),.85,ray,t,farD);
    if(rack.a>0. && rack.a<t)fragColor=rack;
    else if(hit)fragColor=vec4(shield(normalize(ray.origin+t*ray.direction)),t);
    else fragColor=vec4(sky(coord),8.);
}
`,
surface: `
uniform highp samplerCube iChannel0;
uniform highp sampler2D hardware;
uniform highp sampler2D rackDepth;
uniform highp sampler2D earthColor;
uniform highp sampler2D earthHeight;
uniform highp sampler2D earthDepth;
uniform bool useHardware;

// Soft contact shadows cast by the meshes onto the ray-traced world.
float rackVisibility(vec3 p){
    vec3 sun=normalize(w_i);
    vec3 right=normalize(cross(vec3(0,1,0),sun));
    vec2 uv=.5+.4*vec2(dot(p,right),dot(p,cross(sun,right)));
    float z=.5-.4*dot(p,sun);
    float vis=0.;
    for (int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        float depth=texture(rackDepth,uv+vec2(i,j)/vec2(textureSize(rackDepth,0))).r;
        vis+=smoothstep(-.002,.003,depth-z+.0015);
    }
    return vis/9.;
}

// NASA Blue Marble, north at the top. Longitude zero points along local +Z,
// matching the game's globe. Explicit LOD avoids a blurry date-line seam.
bool renderEarth(Ray ray, out vec3 light, out vec3 point){
    float nearT=0.,farT=0.;
    if(!intersectSphere(planetCenter,earthRadius,ray,nearT,farT))return false;
    point=ray.origin+nearT*ray.direction;
    vec3 n=normalize(point),v=-ray.direction;
    vec3 local=rotation*n;
    vec2 uv=vec2(.5+atan(local.x,local.z)/(2.*pi),.5-asin(clamp(local.y,-1.,1.))/pi);
    float viewCos=clamp(dot(n,v),0.,1.);
    float footprint=2.*nearT*tan(.5*verticalFieldOfView)/(earthRadius*iResolution.y*2.*pi);
    float lod=log2(footprint*float(textureSize(earthColor,0).x)/max(viewCos,.1));
    vec3 map=textureLod(earthColor,uv,max(0.,lod-.45)).rgb;
    #ifdef GLOBE_STAGES
    if(stage<=10)map=nationalDetail(uv,map,lod);
    #endif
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
    vec3 landNormal=normalize(n-transpose(rotation)*(east*gradient.x+north*gradient.y)*1.42);
    vec3 sun=normalize(w_i);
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
    vec3 waveNormal=normalize(n+transpose(rotation)*(.099*wind*east+.025*swell*north));
    float shine=max(0.,dot(waveNormal,normalize(sun+v)));
    sea+=vec3(1.,.92,.76)*daylight*(.42*pow(shine,145.)+.83*pow(shine,850.));
    sea+=vec3(.006,.026,.064)*pow3(1.-viewCos);
    light=mix(land,sea,wet);
    #ifdef GLOBE_STAGES
    light=spotlight(light,uv,local,viewCos);
    if(showClouds)light*=1.-.38*cloudWeight(uv)*stageWeather(point+.015*sun);
    #else
    if(showClouds)light*=1.-.38*weather(point+.015*sun);
    #endif
    if(useHardware)light*=mix(1.,rackVisibility(point),.73*smoothstep(0.,.35,dot(n,sun)));
    // Rayleigh-blue limb, kept narrow enough to read the real coastlines.
    float limb=1.-viewCos;
    vec3 haze=mix(vec3(.038,.148,.41),vec3(.22,.57,1.),daylight);
    light=light*(1.-.40*pow3(limb))+haze*(.025+.23*square(limb)+.86*pow5(limb));
    return true;
}

// Planet implicit surface ray tracer
// by Morgan McGuire, @CasualEffects, http://casual-effects.com
//
// Prototype for a new Graphics Codex programming project.
//
// The key functions are the scene() distance estimator in Buf A and
// the renderClouds() shading in Buf B. Everything else is relatively
// standard ray marching infrastructure.

mat3 planetRotation;

const Material ROCK = Material(Color3(0.50, 0.35, 0.15), 0.0, 0.0);
const Material TREE = Material(Color3(0.05, 1.15, 0.10), 0.2, 0.1);
const Material SAND = Material(Color3(1.00, 1.00, 0.85), 0.0, 0.0);
const Material ICE  = Material(Color3(0.85, 1.00, 1.20), 0.2, 0.6);

/**
 Conservative distance estimator for the entire scene. Returns true if
 the surface is closer than distance. Always updates distance and material.
 The material code compiles out when called from a context that ignores it.
*/
bool scene(Point3 X, inout float distance, inout Material material, const bool shadow) {
    Material planetMaterial = ROCK;

    // Move to the planet's reference frame (ideally, we'd just trace in the
    // planet's reference frame and avoid these operations per distance
    // function evaluation, but this makes it easy to integrate with a
    // standard framework)
    X = planetRotation * (X - planetCenter);
    Point3 surfaceLocation = normalize(X);

    // Compute t = distance estimator to the planet surface using a spherical height field,
    // in which elevation = radial distance
    //
	// Estimate *conservative* distance as always less than that to the bounding sphere
    // (i.e., push down). Work on range [0, 1], and then scale by planet radius at the end

	float mountain = clamp(1.0 - fbm6(surfaceLocation * 4.0) + (max(abs(surfaceLocation.y) - 0.6, 0.0)) * 0.03, 0.0, 1.0);
    mountain = pow3(mountain) * 0.25 + 0.8;

    const float water = 0.85;
    float elevation = mountain;

    Vector3 normal = normalize(cross(dFdx(surfaceLocation * mountain), dFdy(surfaceLocation * mountain)));

    // Don't pay for fine details in the shadow tracing pass
	if (! shadow) {
        if (elevation < water) {
            float relativeWaterDepth = min(1.0, (water - mountain) * 30.0);
            const float waveMagnitude = 0.0014;
            const float waveLength = 0.01;

            // Create waves. Shallow-water waves conform to coasts. Deep-water waves follow global wind patterns.
            Color3 shallowWaterColor = useHardware ? Color3(.08,1.2,1.42) : Color3(0.4, 1.0, 1.9);
            // How much the waves conform to beaches
            const float shallowWaveRefraction = 4.0;
            float shallowWavePhase = (surfaceLocation.y - mountain * shallowWaveRefraction) * (1.0 / waveLength);

            Color3 deepWaterColor = useHardware ? Color3(.004,.18,.61) : Color3(0, 0.1, 0.7);
            float deepWavePhase    = (atan(surfaceLocation.z, surfaceLocation.x) + noise(surfaceLocation * 15.0) * 0.075) * (1.5 / waveLength);

            // This is like a lerp, but it gives a large middle region in which both wave types are active at nearly full magnitude
            float wave =  (cos(shallowWavePhase + time * 1.5) * sqrt(1.0 - relativeWaterDepth) +
                           cos(deepWavePhase + time * 2.0) * 2.5 * (1.0 - abs(surfaceLocation.y)) * square(relativeWaterDepth)) *
                waveMagnitude;

            elevation = water + wave;

            // Set material, making deep water darker
            planetMaterial = Material(mix(shallowWaterColor, deepWaterColor, pow(relativeWaterDepth, 0.4)), 0.5 * relativeWaterDepth, 0.7);

            // Lighten polar water color
            planetMaterial.color = mix(planetMaterial.color, Color3(0.7, 1.0, 1.2), square(clamp((abs(surfaceLocation.y) - 0.65) * 3.0, 0.0, 1.0)));
        } else {
            float materialNoise = noise(surfaceLocation * 200.0);

            float slope = clamp(2.0 * (1.0 - dot(normal, surfaceLocation)), 0.0, 1.0);

            bool iceCap     = abs(surfaceLocation.y) + materialNoise * 0.2 > 0.98;
            bool rock       = (elevation + materialNoise * 0.1 > 0.94) || (slope > 0.3);
            bool mountainTop = (elevation + materialNoise * 0.05 - slope * 0.05) > (planetMaxRadius * 0.92);

            // Beach
            bool sand        = (elevation < water + 0.006) && (noise(surfaceLocation * 8.0) > 0.3);

            // Equatorial desert
            sand = sand || (elevation < 0.89) &&
                (noise(surfaceLocation * 1.5) * 0.15 + noise(surfaceLocation * 73.0) * 0.25 > abs(surfaceLocation.y));

            if (rock) {
                // Rock
                planetMaterial = ROCK;
            } else {
                // Trees
                planetMaterial = TREE;
            }

            if (iceCap || mountainTop) {
                // Ice (allow to slightly exceed physical conservation in the blue channel
                // to simulate subsurface effects)
                planetMaterial = ICE;
            } else if (! rock && sand) {
                planetMaterial = SAND;
            } else if (! rock && (iResolution.x > 420.0)) {
                // High frequency bumps for trees when in medium resolution
                elevation += noise(surfaceLocation * 150.0) * 0.02;
            }

            // Add high-frequency material detail
            if (! sand && ! iceCap) {
                planetMaterial.color *= mix(noise(surfaceLocation * 256.0), 1.0, 0.4);
            }

        }
    }

    elevation *= planetMaxRadius;

    float sampleElevation = length(X);
    float t = sampleElevation - elevation;

    // Be a little more conservative because a radial heightfield is not a great
    // distance estimator.
    t *= 0.8;

    // Compute output variables
    bool closer = (t < distance);
    distance = closer ? t : distance;
    if (closer) { material = planetMaterial; }
    return closer;
}


// Version that ignores materials
bool scene(Point3 X, inout float distance) {
    Material ignoreMaterial;
    return scene(X, distance, ignoreMaterial, true);
}

float distanceEstimator(Point3 X) {
    float d = inf;
    Material ignoreMaterial;
    scene(X, d, ignoreMaterial, false);
    return d;
}

// Weird structure needed because WebGL does not support BREAK in a FOR loop
bool intersectSceneLoop(Ray R, float minDist, float maxDist, inout Surfel surfel) {
    const int maxIterations = 75;

    // Making this too large causes bad results because we use
    // screen-space derivatives for normal estimation.

    const float closeEnough = 0.0011;
    const float minStep = closeEnough;
    float closest = inf;
    float tForClosest = 0.0;
    float t = minDist;

    for (int i = 0; i < maxIterations; ++i) {
        surfel.position = R.direction * t + R.origin;

        float dt = inf;
        scene(surfel.position, dt);
        // In the combined view a rack footing meets the ocean at sea level.
        // Clamp the eye ray only. Water must not shadow itself.
        if(useHardware) dt=min(dt,(length(surfel.position)-.85)*.8);
        if (dt < closest) {
	        closest = dt;
            tForClosest = t;
        }

        t += max(dt, minStep);
        if (dt < closeEnough) {
            return true;
        } else if (t > maxDist) {
            return false;
        }
    }

    // "Screen space" optimization from Mercury for shading a reasonable
    // point in the event of failure due to iteration count
    if (closest < closeEnough * 5.0) {
        surfel.position = R.direction * tForClosest + R.origin;
        return true;
    }

    return false;
}


bool intersectScene(Ray R, float minDist, float maxDist, inout Surfel surfel) {
    if (intersectSceneLoop(R, minDist, maxDist, surfel)) {
        const float eps = 0.0001;

        float d = inf;
        scene(surfel.position, d, surfel.material, false);
        surfel.normal =
            normalize(Vector3(distanceEstimator(surfel.position + Vector3(eps, 0, 0)),
                              distanceEstimator(surfel.position + Vector3(0, eps, 0)),
                              distanceEstimator(surfel.position + Vector3(0, 0, eps))) -
                              d);
        return true;
    } else {
        return false;
    }
}


bool shadowed(Ray R, float minDist, float maxDist) {
    const int maxIterations = 30;
    const float closeEnough = 0.0011 * 4.0;
    const float minStep = closeEnough;
    float t = 0.0;

    for (int i = 0; i < maxIterations; ++i) {
        float dt = inf;
        scene(R.direction * t + R.origin, dt);
        t += max(dt, minStep);
        if (dt < closeEnough) {
            return true;
        } else if (t > maxDist) {
            return false;
        }
    }

    return false;
}



void computeReflectivities(Material material, out Color3 p_L, out Color3 p_G, out float glossyExponent) {
	p_L = mix(material.color, Color3(0.0), material.metal);
	p_G = mix(Color3(0.04), material.color, material.metal);
	glossyExponent = exp2(material.smoothness * 15.0);
}


Radiance3 shade(Surfel surfel, Vector3 w_i, Vector3 w_o, Biradiance3 B_i) {
	Vector3 n   = surfel.normal;

    float cos_i = dot(n, w_i);
    if (cos_i < 0.0) {
        // Backface, don't bother shading or shadow casting
        return Radiance3(0.0);
    }

    // Cast a shadow ray
    Ray shadowRay = Ray(surfel.position + (surfel.normal + w_o) * 0.003, w_i);
    float shadowDist=0., ignore=0.;
    // Find the outer bounding sphere on the atmosphere and trace shadows up to it
    intersectSphere(planetCenter, planetMaxRadius, shadowRay, shadowDist, ignore);
    if (shadowed(shadowRay, 0.0, shadowDist)) {
        return Radiance3(0.0);
    }

	Color3 p_L, p_G;
	float glossyExponent;
	computeReflectivities(surfel.material, p_L, p_G, glossyExponent);

	// Compute the light contribution from the directional source
	Vector3 w_h = normalize(w_i + w_o);
	return cos_i * B_i *
		// Lambertian
		(p_L * (1.0 / pi) +

		// Glossy
        pow(max(0.0, dot(n, w_h)), glossyExponent) * p_G * (glossyExponent + 8.0) / (14.0 * pi));
}


/** Returns true if the world-space ray hits the planet */
bool renderPlanet(Ray eyeRay, float minDistanceToPlanet, float maxDistanceToPlanet, inout Radiance3 L_o, inout Point3 hitPoint) {
    Surfel surfel;

    if (intersectScene(eyeRay, minDistanceToPlanet, maxDistanceToPlanet, surfel)) {
        // Render the planet
        Radiance3 L_directOut = shade(surfel, w_i, -eyeRay.direction, B_i);

        // Clouds vary fairly slowly in elevation, so we can just measure at the
        // surface as an estimate of the density above the surface
        float cloudShadow = showClouds ? pow4(1.0 - clamp(cloudDensity(surfel.position, time), 0.0, 1.0)) : 1.0;

        // "Ambient"
        Irradiance3 E_indirectIn = max(Irradiance3(0), Irradiance3(0.4) - 0.4 * Irradiance3(surfel.normal.yxx));
        Radiance3 L_indirectOut =
            mix(E_indirectIn * surfel.material.color,
                mix(Color3(1.0), surfel.material.color, surfel.material.metal) * texture(iChannel0, reflect(w_i, surfel.normal)).rgb * 2.7, surfel.material.smoothness) * (1.0 / pi);

        hitPoint = surfel.position;
        L_o = (L_directOut + L_indirectOut) * cloudShadow;
        if(useHardware && surfel.material.smoothness>.65){
            L_o += vec3(.02,.22,.215)*surfel.material.color;
        }
        if(useHardware) L_o*=mix(.28,1.,rackVisibility(surfel.position));

        if (debugMaterials) {
            L_o = surfel.material.color;
        }

        return true;
    } else {
        // Missed the bounding sphere or final ray-march
        return false;
    }
}



void mainImage(out vec4 fragColor, in vec2 fragCoord) {
	// Rotate over time
	float yaw   = -((iMouse.x / iResolution.x) * 2.5 - 1.25) + (autoRotate ? -time * 0.015 : 0.0);
	float pitch = ((iMouse.y > 0.0 ? iMouse.y : iResolution.y * 0.3) / iResolution.y) * 2.5 - 1.25;
	planetRotation =
		mat3(cos(yaw), 0, -sin(yaw), 0, 1, 0, sin(yaw), 0, cos(yaw)) *
		mat3(1, 0, 0, 0, cos(pitch), sin(pitch), 0, -sin(pitch), cos(pitch));


    Vector2 invResolution = 1.0 / iResolution.xy;

	// Outgoing light
	Radiance3 L_o = vec3(0);

	Surfel surfel;

    Ray eyeRay = primaryRay(fragCoord);

    Point3 hitPoint;
    float minDistanceToPlanet=8.0, maxDistanceToPlanet=8.0;

    bool hitBounds = (showClouds || showPlanet) && intersectSphere(planetCenter, planetMaxRadius, eyeRay, minDistanceToPlanet, maxDistanceToPlanet);

    Color3 shadowedAtmosphere = shadowedAtmosphereColor(fragCoord, iResolution, 0.5);

    bool hitSurface = hitBounds && (earth ? renderEarth(eyeRay,L_o,hitPoint)
        : renderPlanet(eyeRay, minDistanceToPlanet, maxDistanceToPlanet, L_o, hitPoint));
    if (hitSurface) {
        // Tint planet with atmospheric scattering
        if(!earth)L_o = mix(L_o, shadowedAtmosphere, min(0.8, square(1.0 - (hitPoint.z - planetCenter.z) * (1.0 / planetMaxRadius))));
        // Update distance
        maxDistanceToPlanet = min(maxDistanceToPlanet, dot(eyeRay.direction, hitPoint - eyeRay.origin));
    } else if (showBackground) {
        // Background starfield
        float galaxyClump = (pow(noise(fragCoord.xy * (30.0 * invResolution.x)), 3.0) * 0.5 +
            pow(noise(100.0 + fragCoord.xy * (15.0 * invResolution.x)), 5.0)) / 1.5;
        L_o = Color3(galaxyClump * pow(hash(fragCoord.xy), 1500.0) * 80.0);

        // Color stars
        L_o.r *= sqrt(noise(fragCoord.xy) * 1.2);
        L_o.g *= sqrt(noise(fragCoord.xy * 4.0));

        // Twinkle
        L_o *= noise(time * 0.5 + fragCoord.yx * 10.0);
        vec2 delta = (fragCoord.xy - iResolution.xy * 0.5) * invResolution.y * 1.1;
        float atmosphereRadialAttenuation = min(1.0, 0.06 * pow8(max(0.0, 1.0 - (length(delta) - 0.9) / 0.9)));
        if (useHardware) {
            // Keep the rim visible through the industrial silhouette.
            float r = length(delta)*tan(verticalFieldOfView*.5)/tan(12.5*degrees);
            atmosphereRadialAttenuation = .85*exp(-max(0.,r-.42)*20.)+.023*exp(-r*2.);
        }

        if (earth) {
            float impact=length(cross(eyeRay.origin,eyeRay.direction));
            float height=max(0.,impact-earthRadius);
            vec3 tangent=normalize(eyeRay.origin-eyeRay.direction*dot(eyeRay.origin,eyeRay.direction));
            float day=smoothstep(-.55,.6,dot(tangent,normalize(w_i)));
            L_o*=.32;
            L_o+=mix(vec3(.032,.11,.35),vec3(.24,.63,1.2),day)
                *(.84*exp(-height*72.)+.18*exp(-height*14.)+.018*exp(-height*3.));
        }else{
            float radialNoise = mix(1.0, noise(normalize(delta) * 40.0 + iTime * 0.5), 0.14);
            L_o += radialNoise * atmosphereRadialAttenuation * shadowedAtmosphere;
        }
    }

	fragColor.xyz = L_o;
    fragColor.a = maxDistanceToPlanet;
    // The hardware pass uses the same camera. Do not composite the far side
    // through the landscape or put all the clouds behind the roofs.
    if (useHardware) {
        vec4 rack = texelFetch(hardware, ivec2(fragCoord), 0);
        // On a grazing ray, a rack may be *behind* the outer cloud shell.
        // Only solid terrain can occlude it. B clamps to the shell exit.
        if (rack.a > 0.0 && (!hitSurface || rack.a < fragColor.a)) {
            vec3 p = eyeRay.origin+eyeRay.direction*rack.a;
            float rim = pow3(1.-max(0.,normalize(p).z));
            rack.rgb = mix(rack.rgb,shadowedAtmosphere,min(.26,rim*.16));
            #ifdef GLOBE_STAGES
            rack.rgb = rackLight(p,rack.rgb);
            #endif
            fragColor = rack;
        }
    }
}
`,
clouds: `
// Cloud ray march adapted from Buffer B, Morgan McGuire.
uniform highp sampler2D iChannel0;
vec4 earthClouds(Ray ray,float start,float end){
    vec4 sum=vec4(0);
    // March from back to front between the roof/terrain and the cloud top.
    float stepSize=max(.004,(end-start)/30.);
    for(int i=0;i<30;i++){
        float t=end-(float(i)+.5)*stepSize;
        if(t<start)break;
        vec3 p=ray.origin+t*ray.direction;
        float h=(length(p)-earthRadius)/(weatherTop-earthRadius);
        float profile=smoothstep(.10,.44,h)*(1.-smoothstep(.48,.92,h));
        if(profile<=0.)continue;
        float d=weather(p);
        if(d<.01)continue;
        float sun=smoothstep(-.32,.75,dot(normalize(p),w_i));
        float wrap=clamp(.64+1.8*(d-weather(p+.007*w_i)),0.,1.);
        vec3 diffuse=mix(vec3(.075,.147,.245),vec3(1.,.99,.96),sun);
        vec3 light=diffuse*(.55+.31*h+.46*wrap)+vec3(.032,.056,.091);
        sum=mix(sum,vec4(light,1.),1.-exp(-d*profile*stepSize*150.));
    }
    return sum;
}
Radiance4 renderClouds(Ray eyeRay,float minDist,float maxDist,Color3 shadowedAtmosphere) {
    const int maxSteps=80;
    const float stepSize=.012;
    const vec3 cloudColor=vec3(.95),ambient=vec3(.9,1.,1.);
    float planetShadow=clamp(.4+dot(w_i,normalize(eyeRay.origin+eyeRay.direction*minDist)),.25,1.);
    vec4 result=vec4(0);
    float t=maxDist;
    for(int i=0;i<maxSteps;++i){
        if(t<=minDist)break;
        vec3 X=(eyeRay.direction*t+eyeRay.origin-planetCenter)/planetMaxRadius;
        float density=cloudDensity(X,time);
        if(density>0.){
            float diff=(cloudDensity(X+w_i*stepSize,time)-density)/stepSize;
            float wrapShading=clamp(-diff,-1.,1.)*.5+.5;
            float AO=pow8((dot(X,X)-.5)*2.);
            vec3 L=cloudColor*(B_i*planetShadow*wrapShading*mix(1.,AO,.5)+ambient*AO);
            L=mix(L,shadowedAtmosphere,min(.5,square(max(0.,1.-X.z))));
            density*=square(1.-abs(2.*length(X-planetCenter)-(cloudMinRadius+planetMaxRadius))/(planetMaxRadius-cloudMinRadius));
            result=mix(result,vec4(L,1.),density);
            t-=stepSize;
        }else t-=3.*stepSize;
    }
    return result;
}
void mainImage(out vec4 fragColor,in vec2 px){
    vec2 coord=(px-.5)*cloudScale+.5;
    Ray eyeRay=primaryRay(coord);
    float lo=0.,hi=0.;
    fragColor=vec4(0);
    if(showClouds&&intersectSphere(planetCenter,earth?weatherTop:planetMaxRadius,eyeRay,lo,hi)){
        hi=min(hi,texture(iChannel0,coord/iResolution.xy).a);
        if(earth){
            #ifdef GLOBE_STAGES
            vec3 p = rotation*normalize(eyeRay.origin+lo*eyeRay.direction);
            vec2 uv = vec2(.5+atan(p.x,p.z)/(2.*pi),.5-asin(clamp(p.y,-1.,1.))/pi);
            float weight=cloudWeight(uv);
            fragColor=weight*(cloudStyle==1 ? earthClouds(eyeRay,lo,hi) : frontClouds(eyeRay,lo,hi));
            #else
            fragColor=earthClouds(eyeRay,lo,hi);
            #endif
            return;
        }
        vec3 sky=1.1*shadowedAtmosphereColor(coord,iResolution,.08);
        fragColor=renderClouds(eyeRay,lo,hi,sky);
    }
}
`,
temporal: `
// Buffer C, Morgan McGuire. Previous-frame radiance lives in the opposite texture.
uniform highp sampler2D iChannel0;
uniform highp sampler2D iChannel1;
uniform highp sampler2D iChannel2;
uniform bool resetHistory;
uniform bool moving;
uniform bool useHardware;
void mainImage(out vec4 fragColor,in vec2 coord){
    float dx=iMouse.x-texelFetch(iChannel2,ivec2(0),0).a;
    float hysteresis=resetHistory ? 0. : (moving || abs(dx)>1.) ? .05 : (earth || useHardware) ? .23 :
        (iResolution.x>800. ? .8 : .9);
    float spatialBlur=(earth || useHardware) ? .13 : iResolution.x>900.?.7:.9;
    vec2 inv=1./iResolution.xy;
    vec3 planet=texture(iChannel0,(coord+spatialBlur*.5)*inv).rgb;
    vec4 clouds=showClouds?texture(iChannel1,((coord-.5)/cloudScale+.5)/vec2(textureSize(iChannel1,0))):vec4(0);
    #ifndef GLOBE_STAGES
    if(useHardware)clouds*=.62;
    #endif
    vec3 dst=texture(iChannel2,coord*inv).rgb;
    fragColor=vec4(mix(planet*(1.-clouds.a)+clouds.rgb,dst,hysteresis),iMouse.x);
}
`,
image: `
// Final bloom pass, Morgan McGuire.
uniform highp sampler2D iChannel0;
uniform bool bloom;
float square(int x){return float(x*x);}
void mainImage(out vec4 fragColor,in vec2 coord){
    const int radius=5;
    const float variance=.1*float(radius*radius);
    vec2 inv=1./iResolution.xy;
    vec4 sum=vec4(texture(iChannel0,coord*inv).rgb*13.,13.);
    if(bloom){
        for(int x=-radius;x<=radius;x+=2){
            for(int y=-radius;y<=radius;y+=2){
                vec3 src=texture(iChannel0,(coord+vec2(x,y)+.5)*inv).rgb;
                float weight=exp2(-(square(x)+square(y))/variance);
                sum+=vec4(src,1.)*weight;
            }
        }
    }
    vec3 radiance=max(sum.rgb/sum.a,vec3(0));
    // Roll off the snow and cloud highlights without crushing ocean blues.
    if(earth) {
        vec3 excess=max(radiance-.64,vec3(0));
        radiance=min(radiance,vec3(.64))+.36*(1.-exp(-excess/.36));
    }
    fragColor=vec4(pow(radiance,vec3(.65)),1.);
}
`
};
