varying vec3 vPos,vNormal,vTint;
varying vec2 vInfo,vUv;
#ifdef FOLIAGE
uniform sampler2D jettyLetter,stallSign;
#endif
vec3 airLight(){ return mix(vec3(.006,.012,.023),mix(vec3(.183,.27,.381),vec3(.17,.212,.285),amber),daytime); }
void main(){
  if(mirrorPass&&vPos.y<-.055) discard;
  vec3 ray=vPos-cameraPosition;
  float d=length(ray);
  ray/=d;
  vec3 n=normalize(vNormal);
  vec3 sky=airLight();
  vec3 col=vec3(0);
  float al=0.;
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
    sand*=1.-.28*exp(-abs(vPos.y)*4.);
    float illumination=(.44+.67*max(dot(n,sun),0.));
    float oc=shadowAt(vPos+vec3(0.,.025,0.));
    col=sand*(sky+sunlight*illumination*.72*(.24+.76*oc))*vInfo.x;
  #endif
  #ifdef FOLIAGE
    if(!gl_FrontFacing)n=-n;
    float leaves=vInfo.x;
    float oc=shadowAt(vPos+vec3(0.,.05,0.));
    float lam=sat(dot(n,sun));
    float grain=texture2D(coast,vPos.xz*.235+vPos.y*.136).b;
    vec3 surface=vTint*(1.+(grain-.45)*abs(leaves)*1.86);
    if(leaves>.35&&leaves<.38){
       vec2 grid=vec2(vPos.x+vPos.z,vPos.z-vPos.x)*5.;
       grid.x+=mod(floor(grid.y*1.55),2.)*.5;
       vec2 gap=abs(fract(grid*vec2(1.,1.55))-.5);
       surface*=1.-.19*smoothstep(.453,.5,max(gap.x,gap.y));
    }
    if(leaves>.53&&leaves<.58)surface*=.87+.15*sin((vPos.x+vPos.z)*98.)+.08*sin(vPos.y*126.);
    if(leaves>.501&&leaves<.522){
       vec2 brick=vec2((vPos.x+vPos.z)*5.,vPos.y*10.);
       brick.x+=mod(floor(brick.y),2.)*.5;
       vec2 edge=abs(fract(brick)-.5);
       surface*=1.-.26*smoothstep(.424,.498,max(edge.y,edge.x));
    }
    if(leaves>.8)surface*=.84+.45*texture2D(coast,(vPos.xz+vPos.y*.42)*1.8).b;
    col=surface*(sky*(.76+.32*n.y)+sunlight*(.043+.79*lam*oc));
    float lamps=max(1.-daytime,amber*.83);
    col+=max(vInfo.y-1.,0.)*lamps*vTint*vec3(.57,.313,.102);
    if(leaves< -4.5)col=pow(texture2D(stallSign,vUv).rgb,vec3(2.2))*(sky+vec3(.49)+sunlight*(.34+.27*lam*oc));
    else if(leaves< -3.)col=pow(texture2D(jettyLetter,vUv).rgb,vec3(2.2))*(sky+vec3(.22)+sunlight*(.40+.40*lam*oc));
    else if(leaves< -1.95)col+=vec3(2.71,1.12,.24)*lamps;
    else if(leaves<-.9)col+=vec3(.88,.46,.108)*(1.-daytime)*(.18+step(.4,fract(vPos.x*.088+vPos.z*.092))*.41);
  #endif
  #ifdef BOAT
    if(!gl_FrontFacing)n=-n;
    float l=sat(dot(n,sun));
    vec3 kd=vTint;
    if(vInfo.x>.5){
       float line=smoothstep(.469,.5,abs(fract(vUv.y*9.8)-.5));
       kd*=.98-.13*line+.023*sin(vUv.y*62.);
       l=.45+.43*abs(dot(n,sun))+.23*sat(dot(sun,ray));
    }
    col=kd*(sky*(.84+.28*n.y)+sunlight*(l+.092));
    col+=sunlight*.24*pow(sat(dot(n,normalize(sun-ray))),28.);
  #endif
  #ifdef PALM
    float lambert=abs(dot(n,sun));
    vec3 sunCol=sunlight*(.045+.83*lambert);
    col=vTint*(sky+sunCol)*mix(.45,.88,vInfo.x);
  #endif
  #if defined(CROWD) || defined(RIDER)
    if(!gl_FrontFacing)n=-n;
    float cloth=1.+.05*sin(vPos.y*104.);
    col=vTint*cloth*(sky*1.27+sunlight*(.13+.74*sat(dot(n,sun))*shadowAt(vPos+vec3(0,.035,0))));
  #endif
  #if defined(WILDLIFE) || defined(CLOWN)
    float l=.50+.57*abs(dot(n,sun))+.15*n.y;
    float grain=.85+.34*texture2D(coast,vPos.xz*.76+vPos.y*.352).b;
    float rim=pow(1.-abs(clamp(dot(n,ray),-1.,1.)),3.);
    col=(vTint*grain*l+vec3(.037,.074,.079)*rim)*mix(vec3(.22,.35,.51),vec3(1.18,1.09,1.),daytime);
  #endif
  #ifdef GULL
    col=vTint*(.93*sky+.063*sunlight);
  #endif
  gl_FragColor=vec4(encodeLight(atmosphereFog(col,ray,d)),1.);
}
