// All lighting calculations are in linear radiance. Store a square-root-encoded
// 0..4 range in the intermediate buffers to stay compatible with RGBA8 hardware.
uniform vec3 sun, sunlight;
uniform float daytime, amber, tm, wind, waveSize, cloudiness, storm;
uniform sampler2D weather, ripple, coast, mineral;
uniform vec2 viewport;
uniform bool mirrorPass,shadowsOn;
uniform highp sampler2DShadow lightZ;
uniform mat4 lightVP;
uniform float sailing;
float shadowAt(vec3 P){
   if(!shadowsOn)return 1.;
   vec3 q=(lightVP*vec4(P,1.)).xyz*.5+.5;
   if(max(abs(q.x-.5),abs(q.y-.5))>.496)return 1.;
   q.z-=.00073;
   vec2 offset=vec2(.00079,.00032);
   return .25*(texture(lightZ,vec3(q.xy+offset,q.z))+texture(lightZ,vec3(q.xy-offset,q.z))+
               texture(lightZ,vec3(q.xy+vec2(-offset.y,offset.x),q.z))+texture(lightZ,vec3(q.xy+vec2(offset.y,-offset.x),q.z)));
}
const float PI=3.14159265;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash12(vec2 p){
   vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
}
vec3 encodeLight(vec3 c){return sqrt(max(vec3(0),c)*.25);}
vec3 decodeLight(vec3 c){return 4.*c*c;}
vec3 finish(vec3 c){
   if(storm>.001&&cameraPosition.y>0.){
      vec2 rainUV=gl_FragCoord.xy/viewport.y;
      rainUV.x+=rainUV.y*.14*wind;
      vec2 cell=rainUV*vec2(143.,9.);
      float column=hash12(vec2(floor(cell.x),11.));
      cell.y+=column*17.+tm*(7.+column*3.);
      float id=hash12(floor(cell));
      float streak=1.-smoothstep(.0,.115,abs(fract(cell.x)-.5));
      c+=vec3(.18,.24,.26)*storm*streak*step(.76,id)*(1.-smoothstep(.0,.27,abs(fract(cell.y)-.5)))*(.32+.68*daytime);
   }
   // Filmic curve with a soft highlight rolloff, then display transfer.
   c=max(vec3(0.),c*mix(1.32,.83,daytime)-.0016);
   vec3 t=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
   vec2 p=gl_FragCoord.xy/viewport-.5;
   float mask=1.-.53*dot(p,p)*(1.-smoothstep(.8,3.,c.r));
   return pow(clamp(t*mask,0.,1.),vec3(.454545))+(hash12(gl_FragCoord.xy)-.5)*.004;
}
vec3 horizon(vec3 d){
   float m=sat(dot(sun,d));
   vec3 tint=mix(vec3(.31,.56,.81),vec3(1.43,.57,.139),amber*(.38+.62*pow(m,6.)));
   tint+=sunlight*pow(m,18.)*(.069+.255*amber);
   return mix(vec3(.025,.047,.089),tint,daytime);
}
vec3 atmosphere(vec3 d){
   float y=max(d.y,0.);
   vec3 zenith=mix(vec3(.0008,.0022,.009),mix(vec3(.013,.154,.45),vec3(.018,.085,.23),amber),daytime);
   vec3 base=mix(zenith,horizon(d),exp(-y*8.65));
   base+=vec3(.011,.06,.085)*daytime*exp(-sq((y-.27)*4.));
   float ds=length(d-sun);
   base+=sunlight*(.113+.123*amber)*exp(-ds*7.);
   return base;
}
vec3 atmosphereFog(vec3 c,vec3 ray,float r){
   float a=1.-exp(-r*mix(.0013,.00063,daytime)/(1.+abs(cameraPosition.y)*.0065));
   vec3 haze=mix(horizon(ray),mix(vec3(.034,.052,.078),vec3(.31,.42,.48),daytime),storm);
   a=1.-(1.-a)*exp(-storm*r*.0065);
   return mix(c,haze,a);
}
