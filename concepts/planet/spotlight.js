// Geographic masks are fixed in planet space. The sun and camera move
// independently, so the selected territory keeps its focus when dragged.
const spotlightGLSL = `
#define GLOBE_STAGES
uniform int stage;
uniform int cloudStyle;
uniform float surroundings;
uniform highp sampler2D worldMask;
uniform highp sampler2D usaMask;
uniform highp sampler2D usaColor;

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
float territory(vec2 uv,float lod){
    if(stage==13)return 1.;
    if(stage==9)return states(uv,lod+1.).r;
    vec2 world=textureLod(worldMask,uv,lod).rg;
    return stage==10?world.g:stage==11?world.r:1.-world.r;
}
float cloudWeight(vec2 uv){
    if(stage==13)return .15+.77*surroundings;
    // With a soft edge at the coast, wisps can still cross state lines.
    float inPlay=smoothstep(.05,.82,territory(uv,stage<11?3.7:2.6));
    float strength=stage<11?.095:stage==11?.34:.35+.22*surroundings;
    return mix(.97*surroundings,strength,inPlay);
}
vec3 spotlight(vec3 c,vec2 uv,vec3 local,float viewCos){
    float region=territory(uv,0.);
    float mask=smoothstep(.39,.61,region);
    float feather=territory(uv,stage<11?4.25:3.65);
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

// The previous stage remains visible without competing with the new
// play area. The Pacific intakes are part of the active water network.
vec3 rackLight(vec3 p,vec3 color){
    if(stage<10) return color;
    float edge=1.-smoothstep(.04,.66,normalize(p).z);
    vec3 v=normalize(rotation*p);
    vec2 uv=vec2(.5+atan(v.x,v.z)/(2.*pi),.5-asin(clamp(v.y,-1.,1.))/pi);
    float outside=stage==13?edge:1.-smoothstep(.13,.8,territory(uv,1.8));
    if(stage==10)outside=.5*smoothstep(.09,.85,states(uv,3.).r);
    if(stage==11)outside=.65*smoothstep(.09,.85,textureLod(worldMask,uv,2.).g);
    float strength=mix(.25,1.,surroundings);
    return color*mix(1.,strength,max(edge*.75,outside));
}
`;
