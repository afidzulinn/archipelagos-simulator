uniform sampler2D background,sceneZ,reflected,beach;
uniform mat4 mirrorVP,invProjection;
uniform vec2 clipPlanes;
uniform float fieldSide,angling,wakeSize;
uniform vec4 boatVector;
uniform float bubbles,sparks,clarity;
uniform bool useMirror,rainActive;
uniform vec3 rain[4];
varying vec3 vWorld,vN;
varying vec2 vBreaker;
varying float vZ;
float viewZ(vec2 p){
  float z=texture2D(sceneZ,p).x;
  return clipPlanes.x*clipPlanes.y/(clipPlanes.y*(1.-z)+clipPlanes.x*z);
}
vec3 worldAt(vec2 uv,float z){
  vec4 v=invProjection*vec4(uv*2.-1.,1.,1.);
  return cameraPosition+(v.xyz*(-z/v.z))*mat3(viewMatrix);
}
float edges(vec2 uv){
  vec2 e=smoothstep(vec2(0.),vec2(.055),.5-abs(uv-.5));
  return e.x*e.y;
}
vec3 specularGGX(vec3 N,vec3 V,float rough){
  vec3 H=normalize(V+sun);
  float nv=max(.008,dot(N,V)), nl=max(.00001,dot(N,sun)),nh=sat(dot(N,H));
  float a=rough*rough, a2=a*a;
  float dist=a2/(PI*sq(nh*nh*(a2-1.)+1.));
  float F=.02038+.97962*pow(1.-sat(dot(V,H)),5.);
  // Height-correlated Smith masking and shadowing.
  float vis=.5/max(.00015,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
  return sunlight*(dist*vis*F*nl);
}
void main(){
  vec2 uv=gl_FragCoord.xy/viewport;
  float origZ=viewZ(uv);
  if(origZ<vZ-.002) discard;
  vec3 V=cameraPosition-vWorld;
  float range=length(V); V/=range;
  vec2 p=vWorld.xz;
  float h=vWorld.y;
  float shade=range<41.?shadowAt(vWorld):1.;
  float detail=1.-smoothstep(64.,285.,range);
  mat2 rot=mat2(.8134,.5818,-.5818,.8134);
  mat2 oblique=mat2(.54,-.8417,.8417,.54);
  vec2 drift=vec2(.11,-.23)*tm;
  vec2 p1=p+vec2(h*.16,h*.21);
  vec3 w0=texture2D(ripple,(p1+drift*1.54)/7.3).rgb-.5;
  vec3 w1=texture2D(ripple,(rot*p1+drift*.93)/3.12+w0.xy*.021).rgb-.5;
  vec3 w2=texture2D(ripple,(oblique*p1+vec2(-.11,-.1)*tm)/1.31+w1.xy*.028).rgb-.5;
  vec2 slope=(w0.xy*.45+(w1.xy*rot)*.364+(w2.xy*oblique)*.234);
  slope*=wind*(.72+.56*detail)*(.89+w2.z*.13);
  // Long ripples resolve the roughness field from an aerial camera.
  float distant=smoothstep(24.,95.,range);
  vec3 swell=texture2D(ripple,(rot*p+drift*3.)*.0407).rgb-.5;
  vec3 chop=texture2D(ripple,(oblique*p-drift*2.3)*.019).rgb-.5;
  slope+=distant*wind*(.41*swell.xy*rot+.29*chop.xy*oblique);
  if(storm>.001&&range<92.){
    vec2 pool=p*2.9;
    float seed=hash12(floor(pool)),age=fract(tm*1.85+seed);
    vec2 drop=fract(pool)-.5;
    float radial=length(drop)-age*.49;
    slope+=drop*storm*exp(-sq(radial/.054))*sin(83.*radial)*(1.-age)*.62*(1.-smoothstep(20.,92.,range));
  }
  if(rainActive){
    for(int i=0;i<4;i++){
      float age=tm-rain[i].z;
      if(age>4.2)continue;
      vec2 off=p-rain[i].xy;
      float r=length(off),phase=r-1.39*age;
      float packet=exp(-sq(phase/(.30+.15*age)))*exp(-.69*age);
      slope+=off/(.015+r)*packet*.54*sin(phase*23.-age*4.)*smoothstep(.0,.05,age)*(1.-smoothstep(3.5,4.2,age));
    }
  }
  vec3 N=normalize(normalize(vN)+vec3(slope.x,0.,slope.y));
  float nv=sat(dot(N,V));
  float f0=.02038; // ((1.333-1)/(1.333+1))²
  float fresnel=f0+(1.-f0)*pow(1.-nv,5.);
  vec3 R=reflect(-V,N);
  R.y=.023+abs(R.y)*.967;
  R=normalize(R);
  vec3 env=atmosphere(R);
  if(useMirror){
    // The reflected camera sees the upper half-space. Blend its parallax
    // projection with the perturbed ray, reducing stretch near the screen edge.
    vec4 mp=mirrorVP*vec4(p.x,0.,p.y,1.);
    vec4 mr=mirrorVP*vec4(R,0.);
    vec2 st=.5+.5*mix(mp.xy/max(.003,mp.w),mr.xy/max(.003,mr.w),.395);
    float lod=clamp(log2(1.+18.*length(fwidth(N)))+.36,1.,3.5);
    vec3 planar=decodeLight(textureLod(reflected,st,lod).rgb);
    env=mix(env,planar,edges(st)*smoothstep(0.,.12,mr.w)*.817);
  }
  // Beer-Lambert attenuation along a screen-space refracted ray. Reject
  // disoccluded samples from foreground rocks and the part of the boat above water.
  float rayLen=max(0.,(origZ-vZ)*range/vZ);
  vec3 original=vWorld-V*rayLen;
  float vertical=max(.0,h-original.y);
  vec3 sn=mat3(viewMatrix)*vec3(N.x,.0,N.z)*(1.-angling*.46);
  vec2 refr=uv-sn.xy*vec2(viewport.y/viewport.x,1.)*(.135*min(3.,rayLen)/max(1.,vZ))*edges(uv);
  float rz=viewZ(refr);
  vec3 hit=worldAt(refr,rz);
  if(rz<=vZ||hit.y>h+.015){refr=uv;hit=original;}
  float through=length(hit-vWorld);
  float depth=clamp(h-hit.y,0.,80.);
  float path=min(through,37.);
  vec3 bed=decodeLight(texture2D(background,refr).rgb);
  // Screen-space caustics projected onto the recovered underwater position,
  // including sloped sand, submerged rocks and the waterline of the hull.
  if(path<16. && sparks>.005){
    vec2 lightFoot=hit.xz+sun.xz*depth*.34;
    vec2 cp=lightFoot*.196+hit.y*.034;
    vec3 distort=texture2D(ripple,cp*.44+vec2(.025,-.029)*tm).rgb-.5;
    vec2 ca=cp+distort.zz*vec2(.056,.089)+w0.z*.029;
    float l1=texture2D(coast,ca+.019*tm).g;
    float l2=texture2D(coast,ca*rot*1.25-.015*tm+distort.xy*.041).g;
    float caustic=pow(sat(l1*.82+l2*.63),2.)*sparks;
    float falloff=smoothstep(.02,.48,depth)*exp(-path*.155)*sat(sun.y*2.6+.38);
    bed*=1.+vec3(.69,.99,1.04)*(caustic*(5.2-angling*3.25)-.14*sparks)*falloff;
  }
  vec3 transmit=exp(-vec3(.58,.205,.13)*path*clarity*(1.-angling*.16));
  float shoal=.5+.5*texture2D(coast,p*.018).b;
  vec3 deep=vec3(.0018,.065,.12)*(1.+distant*(.15*swell.z+.21*chop.z));
  vec3 mid=vec3(.002,.216,.265)*shoal;
  vec3 body=mix(mid,deep,smoothstep(2.,20.,path));
  float uplight=.80+.18*N.y+.24*sat(dot(sun,N));
  float forward=pow(sat(dot(-V,sun)),4.);
  float crest=sat(.23*h+vBreaker.y*.82+.06);
  body+=vec3(.004,.201,.16)*crest*(.4+forward*1.9);
  body*=uplight*mix(vec3(.078,.132,.192),mix(vec3(1.),vec3(1.,.82,.74),amber),daytime);
  vec3 transmitted=bed*transmit+body*(1.-transmit);
  vec3 ocean=mix(transmitted,env,clamp(fresnel*(.75-.24*smoothstep(18.,68.,range)),.0,.88));
  float rough=mix(.32,.172,detail)+.04*wind;
  ocean*=mix(vec3(.72,.82,.887),vec3(1.),shade);
  ocean+=specularGGX(N,V,rough)*(1.16-angling*.66)*shade;
  // Thin amber scatter on the forward-facing crests.
  ocean+=sunlight*vec3(.028,.042,.028)*forward*crest*2.1;
  vec2 shoreUV=p/fieldSide+.5;
  float shoreS=(texture2D(beach,shoreUV).r*255.-128.)/127.;
  float shore=1.-smoothstep(.025,1.06,abs(shoreS*shoreS*fieldSide));
  shore*=edges(shoreUV)*(1.-sailing);
  float breaking=smoothstep(.228,.48,vBreaker.x+.26*vBreaker.y);
  float contact=1.-smoothstep(.037,.61,vertical);
  float edge=1.-smoothstep(.0,.31,rayLen);
  float swash=max(shore*(.94+.135*sin(tm*1.7+p.x*1.42+p.y*.8)),max(contact*.78,edge));
  if(sailing>.5&&wakeSize>.018){
    vec2 dv=p-boatVector.xy;
    float back=-dot(dv,boatVector.zw),side=abs(dot(dv,vec2(boatVector.w,-boatVector.z)));
    float band=.61+max(0.,back+1.56)*.297;
    float thrust=smoothstep(-1.8,.8,back)*(1.-smoothstep(4.,20.,back));
    float wash=exp(-sq((side-band+.12*w0.y)/(.34+max(0.,back)*.072)));
    wash+=smoothstep(1.76,2.44,back)*(1.-smoothstep(.12,band,side))*.95;
    float l=sat(wash*thrust*wakeSize);
    swash=max(swash,l*1.56);
    ocean=mix(ocean,vec3(.36,.72,.71)*(.154+daytime*.81),.62*l);
  }
  if(bubbles>.001&&(swash>.001||breaking>.002)){
    vec2 q=p+vec2(.32,-.23)*sin(tm*1.3)+vec2(w0.z,w1.z)*.206;
    vec3 net=texture2D(coast,q*.292+vN.xz*.087).rgb;
    vec3 fine=texture2D(coast,(rot*q)*.865+tm*.057).rgb;
    float filaments=net.r*.87+fine.r*.66-.252;
    float pockets=.52+w0.z*.81+w1.z*.53;
    float coverage=sat(max(swash*(.73+.59*pockets),breaking*(.42+pockets*.57)));
    float foam=smoothstep(.847,1.023,filaments+coverage*.462+sat(.084-rayLen)*2.32)*smoothstep(.0,.14,coverage);
    foam=sat((foam*.91+coverage*.113)*bubbles);
    vec3 white=mix(vec3(.043,.067,.109),vec3(.47,.59,.66),daytime)+sunlight*(.23+.43*sat(dot(sun,N)));
    white*=(.51+.67*fine.b)*(.68+.32*shade);
    ocean=mix(ocean,white,foam);
  }
  ocean=atmosphereFog(ocean,-V,range*.84);
  gl_FragColor=vec4(finish(ocean),1.);
}
