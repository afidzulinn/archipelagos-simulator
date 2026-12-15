varying vec3 vPos,vNormal,vTint;
varying vec2 vInfo,vUv;
#ifdef FOLIAGE
uniform sampler2D jettyLetter,stallSign;
#endif
vec3 airLight(){ return mix(vec3(.006,.012,.023),mix(vec3(.183,.27,.381),vec3(.17,.212,.285),amber),daytime); }
vec3 seaBounce(){ return mix(vec3(.004,.014,.02),mix(vec3(.048,.138,.154),vec3(.078,.098,.094),amber),daytime); }
// Microfacet GGX specular + Schlick Fresnel, matching water.frag energy conventions.
vec3 pbrSpec(vec3 N,vec3 V,float rough,float f0){
  vec3 H=normalize(V+sun);
  float nv=max(.02,dot(N,V)),nl=max(0.,dot(N,sun)),nh=sat(dot(N,H));
  float a=max(.045,rough*rough),a2=a*a;
  float dist=a2/(PI*sq(nh*nh*(a2-1.)+1.));
  float F=f0+(1.-f0)*pow(1.-sat(dot(V,H)),5.);
  float vis=.25/max(.004,nv*nl+.06);
  return sunlight*(dist*vis*F*nl);
}
vec3 envRefl(vec3 N,vec3 V,float rough,float f0){
  float nv=sat(dot(N,V));
  float F=f0+(1.-f0)*pow(1.-nv,5.);
  vec3 R=reflect(-V,N);
  vec3 skyEnv=mix(atmosphere(vec3(R.x,max(R.y,.03),R.z)),airLight(),rough*.72);
  vec3 env=mix(seaBounce(),skyEnv,smoothstep(-.22,.28,R.y));
  return env*(F*(1.-rough*.58));
}
vec3 microBump(vec3 N,vec3 wp,float freq,float amp){
  if(amp<.001)return N;
  vec2 uv=abs(N.y)>.62?wp.xz:vec2(wp.x+wp.z,wp.y);
  vec2 g=texture2D(ripple,uv*freq).rg-.5;
  vec3 t=abs(N.y)>.62?vec3(g.x,0.,g.y):vec3(g.x*N.z,g.y,-g.x*N.x);
  return normalize(N+t*amp);
}
float subCaustic(vec3 wp){
  vec2 p=(wp.xz+sun.xz*wp.y*.34)*.19;
  vec2 dr=vec2(tm*.019,-tm*.024);
  vec2 wob=texture2D(ripple,p*.45+dr).rg-.5;
  float a=texture2D(coast,p+wob*.05+dr).g;
  float b=texture2D(coast,p.yx*1.24-wob*.04-dr*.8).g;
  return pow(sat(a*.8+b*.62),2.)*daytime*(1.-.65*storm)*smoothstep(-.02,-.32,wp.y)*exp(wp.y*.09);
}
void main(){
  if(mirrorPass&&vPos.y<-.055) discard;
  vec3 ray=vPos-cameraPosition;
  float d=max(length(ray),.0001);
  ray/=d;
  vec3 V=-ray;
  vec3 n=normalize(vNormal);
  vec3 sky=airLight();
  vec3 hemi=mix(seaBounce(),sky,sat(.52+.48*n.y));
  float nearD=mirrorPass?0.:(1.-smoothstep(16.,72.,d));
  vec3 col=vec3(0);
  #ifdef FLOOR
    vec2 p=vPos.xz;
    vec2 g=p*.17;
    vec3 f=texture2D(coast,g).rgb;
    float fine=texture2D(coast,p*.6).b;
    float open=texture2D(coast,g*.28).b;
    float l=sin(30.*(p.y*.55+p.x*.19)+f.b*3.5+open*11.5+sin(p.x*3.));
    float mottled=smoothstep(.34,.62,open*.79+f.b*.21);
    vec3 sand=mix(vec3(.70,.53,.32),vec3(.44,.33,.189),mottled);
    sand*=.85+.31*f.b+.21*(fine-.5)+.073*l;
    float veg=(1.-smoothstep(.17,.29,open*.66+f.b*.34));
    sand=mix(sand,vec3(.067,.114,.061),veg);
    float cover=smoothstep(.86,2.98,-vInfo.y+.94*(fine-.35));
    sand=mix(sand,vec3(.124,.209,.049)*(.61+open),cover);
    sand=mix(sand,vec3(.89,.79,.57)*(.81+.31*fine),vTint.r);
    sand=mix(sand,vec3(.103,.134,.06)*(.77+.46*open),vTint.g);
    sand=mix(sand,vec3(.23,.28,.15)*(.53+fine),vTint.b);
    float wetBand=smoothstep(.34,-.02,vPos.y)*smoothstep(-.38,-.01,vPos.y)*(1.-cover*.85);
    float rainWet=storm*smoothstep(-.05,.25,vPos.y)*max(0.,n.y);
    float wet=sat(max(wetBand,rainWet*.58));
    sand*=1.-.34*wetBand-.14*rainWet;
    n=microBump(n,vPos,mix(.55,.28,wetBand),(.24+.14*(1.-wet))*nearD);
    float oc=shadowAt(vPos+vec3(0.,.025,0.));
    float nl=max(dot(n,sun),0.);
    float illumination=.40+.70*nl;
    col=sand*(mix(seaBounce(),sky,sat(.55+.45*n.y))+sunlight*illumination*.72*(.24+.76*oc))*vInfo.x;
    if(wet>.02&&vPos.y>-.08){
      float rough=mix(.64,.15,wet);
      col+=pbrSpec(n,V,rough,.03)*(.25+.75*oc)*wet;
      col+=envRefl(n,V,rough,.028)*wet*.72;
    }
    if(vPos.y<-.06&&cameraPosition.y<0.){
      col*=1.+vec3(.45,.78,.86)*subCaustic(vPos)*max(0.,n.y)*.85;
    }
  #endif
  #ifdef FOLIAGE
    if(!gl_FrontFacing)n=-n;
    float leaves=vInfo.x;
    float oc=shadowAt(vPos+vec3(0.,.05,0.));
    float grain=texture2D(coast,vPos.xz*.235+vPos.y*.136).b;
    vec3 surface=vTint*(1.+(grain-.45)*abs(leaves)*1.86);
    float rough=.78,f0=.035,bumpAmp=.12,bumpFreq=.65;
    bool isGlass=leaves>-1.95&&leaves<-.9;
    bool isCanopy=leaves>.8;
    if(leaves>.35&&leaves<.38){
       vec2 grid=vec2(vPos.x+vPos.z,vPos.z-vPos.x)*5.;
       grid.x+=mod(floor(grid.y*1.55),2.)*.5;
       vec2 gap=abs(fract(grid*vec2(1.,1.55))-.5);
       surface*=1.-.22*smoothstep(.44,.5,max(gap.x,gap.y));
       rough=.64;bumpAmp=.22;bumpFreq=.95;
    }else if(leaves>.53&&leaves<.58){
       float rib=sin((vPos.x+vPos.z)*98.);
       surface*=.87+.15*rib+.08*sin(vPos.y*126.);
       rough=.40;f0=.05;bumpAmp=.16;bumpFreq=1.1;
    }else if(leaves>.501&&leaves<.522){
       vec2 brick=vec2((vPos.x+vPos.z)*5.,vPos.y*10.);
       brick.x+=mod(floor(brick.y),2.)*.5;
       vec2 edge=abs(fract(brick)-.5);
       surface*=1.-.28*smoothstep(.42,.498,max(edge.y,edge.x));
       rough=.86;bumpAmp=.32;bumpFreq=1.15;
    }else if(isCanopy){
       surface*=.84+.45*texture2D(coast,(vPos.xz+vPos.y*.42)*1.8).b;
       rough=.62;f0=.025;bumpAmp=.30;bumpFreq=.9;
    }else if(isGlass){
       rough=.07;f0=.065;bumpAmp=.0;
    }else if(leaves>.15&&leaves<.25){
       rough=.80;bumpAmp=.16;bumpFreq=.85;
    }
    // Tidal moss & dampness near waterline on pilings, seawalls, and shoreline masonry.
    float tide=smoothstep(.38,-.06,vPos.y)*smoothstep(-.75,-.02,vPos.y)*(1.-float(isGlass));
    if(tide>.01&&leaves>=0.&&!isCanopy){
       surface=mix(surface,surface*vec3(.52,.62,.48),tide*.52);
       rough=mix(rough,.24,tide*.7);
    }
    float rainFilm=storm*smoothstep(-.05,.3,n.y)*(1.-float(isCanopy)*.65);
    rough=mix(rough,min(rough,.20),rainFilm*.72);
    n=microBump(n,vPos,bumpFreq,bumpAmp*nearD);
    float lam=sat(dot(n,sun));
    // Soft ground/canopy height AO keeps bases grounded without darkening bright roofs.
    float baseAO=isCanopy?(.76+.24*sat(n.y*.5+.5)):(.86+.14*smoothstep(.0,.55,vPos.y));
    vec3 envA=mix(seaBounce(),sky,sat(.52+.48*n.y));
    col=surface*(envA*(.78+.28*n.y)*baseAO+sunlight*(.043+.80*lam*oc));
    if(isCanopy){
       float back=pow(sat(dot(ray,sun)),3.)*(.35+.65*oc);
       col+=surface*sunlight*vec3(.32,.46,.12)*back*.62;
    }else if(leaves>-1.95){
       col+=pbrSpec(n,V,rough,f0)*(.22+.78*oc)*(isGlass?1.15:.65);
       col+=envRefl(n,V,rough,f0)*(isGlass?.95:(.35+rainFilm*.45));
    }
    float lamps=max(1.-daytime,amber*.83);
    col+=max(vInfo.y-1.,0.)*lamps*vTint*vec3(.57,.313,.102);
    if(leaves< -4.5)col=pow(texture2D(stallSign,vUv).rgb,vec3(2.2))*(sky+vec3(.49)+sunlight*(.34+.27*lam*oc));
    else if(leaves< -3.)col=pow(texture2D(jettyLetter,vUv).rgb,vec3(2.2))*(sky+vec3(.22)+sunlight*(.40+.40*lam*oc));
    else if(leaves< -1.95)col+=vec3(2.71,1.12,.24)*lamps;
    else if(isGlass)col+=vec3(.92,.50,.13)*(1.-daytime)*(.18+step(.4,fract(vPos.x*.088+vPos.z*.092))*.44);
  #endif
  #ifdef BOAT
    if(!gl_FrontFacing)n=-n;
    vec3 kd=vTint;
    bool isSail=vInfo.x>.5;
    if(isSail){
       float line=smoothstep(.469,.5,abs(fract(vUv.y*9.8)-.5));
       kd*=.98-.13*line+.023*sin(vUv.y*62.);
       float l=.42+.45*abs(dot(n,sun));
       float trans=pow(sat(dot(ray,sun)),2.5)*.38;
       col=kd*(hemi*(.84+.24*n.y)+sunlight*(l+.08+trans));
    }else{
       float wetHull=smoothstep(.24,-.04,vPos.y);
       kd*=1.-.18*wetHull;
       float rough=mix(.24,.12,max(wetHull,storm*.65));
       n=microBump(n,vPos,.85,.045*nearD);
       float l=sat(dot(n,sun));
       col=kd*(hemi*(.82+.28*n.y)+sunlight*(l*.84+.08));
       col+=pbrSpec(n,V,rough,.048)*1.05;
       col+=envRefl(n,V,rough,.048)*.78;
    }
  #endif
  #ifdef PALM
    if(!gl_FrontFacing)n=-n;
    float leaf=vInfo.x;
    float bark=1.-leaf;
    vec3 tintC=vTint;
    if(leaf>.5){
       float rib=.88+.16*sin((vPos.x+vPos.z)*26.+vPos.y*14.);
       tintC*=rib;
       n=microBump(n,vPos,1.2,.20*nearD);
    }else{
       float rings=.86+.18*sin(vPos.y*28.+texture2D(coast,vPos.xz*.7).b*3.);
       tintC*=rings;
       n=microBump(n,vPos,1.4,.28*nearD);
    }
    float lambert=mix(sat(dot(n,sun)),abs(dot(n,sun)),leaf);
    float oc=shadowAt(vPos+vec3(0.,.06,0.));
    vec3 sunCol=sunlight*(.045+.84*lambert*(.35+.65*oc));
    col=tintC*(hemi+sunCol)*mix(.52,.92,leaf);
    if(leaf>.5){
       float sss=pow(sat(dot(ray,sun)),3.)*(.38+.62*oc);
       col+=tintC*sunlight*vec3(.38,.52,.11)*sss*.78;
       col+=pbrSpec(n,V,mix(.44,.22,storm),.032)*(.28+.72*oc)*.55;
    }
  #endif
  #if defined(CROWD) || defined(RIDER)
    if(!gl_FrontFacing)n=-n;
    float cloth=1.+.05*sin(vPos.y*104.);
    float oc=shadowAt(vPos+vec3(0,.035,0));
    float wrap=sat((dot(n,sun)+.22)/1.22);
    float rim=pow(1.-sat(dot(n,V)),3.)*.22;
    col=vTint*cloth*(hemi*1.12+sunlight*(.11+.74*wrap*oc))+sunlight*rim*(.25+.75*oc);
    #ifdef RIDER
      col+=pbrSpec(n,V,.34,.045)*(.25+.75*oc)*.45;
    #else
      col+=pbrSpec(n,V,.58,.028)*(.25+.75*oc)*.22;
    #endif
  #endif
  #if defined(WILDLIFE) || defined(CLOWN)
    n=microBump(n,vPos,1.1,.16*nearD);
    float l=.46+.58*abs(dot(n,sun))+.16*n.y;
    float grain=.85+.34*texture2D(coast,vPos.xz*.76+vPos.y*.352).b;
    float rim=pow(1.-abs(clamp(dot(n,ray),-1.,1.)),3.);
    float caust=subCaustic(vPos)*max(0.,n.y);
    vec3 specW=pbrSpec(n,V,.28,.038)*smoothstep(-.05,-1.,vPos.y)*.55;
    col=(vTint*grain*l*(1.+vec3(.48,.82,.90)*caust*.95)+vec3(.04,.082,.088)*rim+specW)*mix(vec3(.22,.35,.51),vec3(1.18,1.09,1.),daytime);
  #endif
  #ifdef GULL
    float wingBack=pow(sat(dot(ray,sun)),2.5)*.22;
    col=vTint*(.90*sky+(.08+wingBack)*sunlight);
  #endif
  gl_FragColor=vec4(encodeLight(atmosphereFog(col,ray,d)),1.);
}
