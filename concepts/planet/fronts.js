const frontGLSL = `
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

float frontDensity(vec3 world){
    vec3 local=normalize(rotation*world);
    vec3 p=local;
    float height=(length(world)-earthRadius)/(weatherTop-earthRadius);
    float t=time*.022;
    float wind=.095*sin(6.*p.y-.85*t)+.095*sin(time*.018);
    p.xz=mat2(cos(wind),sin(wind),-sin(wind),cos(wind))*p.xz;
    if(cloudStyle==3) {
        // A thin upper layer, stretched by the jet stream. No longitude seam.
        vec3 windField=p*vec3(3.1,4.8,3.1);
        float twist=fbm3(windField+vec3(t,0.,0.))-.44;
        float belt=p.y+.31*twist+.11*sin(5.*p.x+4.*p.z-.4*t);
        vec3 streak=vec3(p.x*11.+t,50.*belt,p.z*11.+.5*t);
        float vapor=fbm5(streak+noise(p*24.)*.88)+.23*(noise(p*132.)-.5);
        return .73*smoothstep(.436,.736,vapor)*smoothstep(.345,.63,fbm3(2.05*windField-.12*t));
    }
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
    float islands=fbm3(eddies*124.+vec3(0.,t,.35*height))-.44;
    float patches=fbm3(p*vec3(21.,62.,21.)+t)-.44;
    // Leave an arid corridor over the Sahara and Arabia.
    float dry=smoothstep(.89,.98,dot(local,vec3(.37,.40,.836)));
    float cover=field+.16*front+.22*patches+.33*islands-.13*dry;
    return smoothstep(.497,.765,cover);
}
vec4 frontClouds(Ray ray,float start,float end){
    vec4 sum=vec4(0);
    float stepSize=max(.0042,(end-start)/24.);
    for(int i=0;i<24;i++){
        float t=end-(float(i)+.5)*stepSize;
        if(t<start)break;
        vec3 p=ray.origin+t*ray.direction;
        float h=(length(p)-earthRadius)/(weatherTop-earthRadius);
        float profile=smoothstep(.08,.35,h)*(1.-smoothstep(.42,.86,h));
        if(cloudStyle==3)profile=smoothstep(.32,.56,h)*(1.-smoothstep(.61,.89,h));
        if(profile<=0.)continue;
        float d=frontDensity(p);
        if(d<.01)continue;
        // Thin cloudlets stay low. Dense patches can build upward.
        if(cloudStyle!=3)profile*=1.-smoothstep(.26+.29*d,.55+.33*d,h);
        float sun=smoothstep(-.40,.6,dot(normalize(p),w_i));
        float wrap=clamp(.65+1.8*(d-frontDensity(p+.005*w_i)),0.,1.);
        vec3 diffuse=mix(vec3(.1,.18,.31),vec3(1.,.99,.97),sun);
        vec3 light=diffuse*(.34+.67*h+.54*wrap)+vec3(.028,.049,.081);
        sum=mix(sum,vec4(light,1.),1.-exp(-d*profile*stepSize*173.));
    }
    return sum;
}
float stageWeather(vec3 p) { return cloudStyle==1 ? weather(p) : frontDensity(p); }
`;
