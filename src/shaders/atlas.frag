uniform vec2 focus,windowKm,res;
uniform vec3 localBox;
uniform sampler2D distTex,highRes,surface,patterns,stone;
uniform float time;
uniform bool classic,contours,showDepth;
uniform sampler2D depthGrid;
uniform vec4 depthBounds;
uniform float depthScale;
float sat(float x){return clamp(x,0.,1.);}
float bathy(float s,float scale){
 float d=(s*255.-128.)/127.;
 return sign(d)*d*d*scale;
}
float n(vec2 p){return (texture2D(surface,p).b-.5);}
float grain(vec2 p){return texture2D(patterns,p).b-.5;}
void main(){
  vec2 screenuv=gl_FragCoord.xy/res;
  vec2 p=focus+(screenuv-.5)*windowKm*vec2(1.,-1.);
  vec2 at=p/vec2(288.,162.)+.5;
  float wide=bathy(texture2D(distTex,at).r,24.);
  float sd=wide;
  vec2 nearUV=(p-localBox.xy)/max(localBox.z,.0001);
  if(localBox.z>0. && max(abs(nearUV.x),abs(nearUV.y))<.493){
     sd=bathy(texture2D(highRes,nearUV+.5).r,localBox.z);
  }
  float pix=windowKm.x/res.x;
  float range=clamp(windowKm.y*.012,.019,1.);
  float scale=max(.008,range*.89);
  vec2 flow=p*.0045;
  vec2 wind=vec2(.0093,-.017)*time;
  float noise=n(p*.018)+grain(p*.078)*.58+grain(p*.37)*.26;
  float turbulence=n(p*.128+n(p*.026)*.14)+grain(p*.46)*.67+grain(p*2.1)*.53;
  float shelf=sd+min(abs(sd),2.)*(.92*noise+.35*turbulence);
  float dist=max(.0,shelf);
  float shoal=exp(-dist*.53);
  float fringe=exp(-dist*1.69);
  float h=1.-smoothstep(-pix*.78,pix*.78,sd);
  vec3 ocean=mix(vec3(.016,.111,.206),vec3(.015,.253,.357),sat(.41+noise*.64+n(flow)*.76));
  ocean+=vec3(.0,.072,.084)*exp(-dist*.103);
  ocean=mix(ocean,vec3(.008,.442,.526),shoal*.89);
  ocean=mix(ocean,vec3(.091,.755,.735),fringe*.92);
  float reef=grain(p*.39+.08*noise)+.52*grain(p*.098)+.59*grain(p*1.64);
  float dark=1.-smoothstep(.38,2.43,dist+noise);
  ocean*=1.+(.59*reef+turbulence*.26+noise*.18)*dark;
  ocean+=vec3(.03,.066,.07)*(.86*grain(p*.55)+grain(p*.138)+n(p*.034));
  vec2 waveuv=p/(4.9*scale);
  vec2 w0=texture2D(surface,waveuv+wind).rg-.5;
  vec2 w1=texture2D(surface,mat2(.807,.59,-.59,.807)*waveuv*1.87+wind*.58+w0*.041).rg-.5;
  vec2 w=(w0+w1*.73);
  float shimmer=pow(sat(1.-length(w-vec2(.37,.42))),8.);
  float sunpath=exp(-3.1*length((screenuv-vec2(.83,.77))*vec2(1.5,1.)));
  ocean+=vec3(.52,.87,1.)*((w.x*.046+w.y*.067)*(.45+sunpath)+shimmer*(.025+.44*sunpath));
  float fine=grain(p*4.5)+grain(p*18.2)*.56;
  float grit=grain(p*.66)+.58*fine;
  float strand=exp(-2.65*dist);
  ocean=mix(ocean,vec3(.562,.924,.827),strand*.61);
  vec2 cau=p*5.8+w0*.051;
  float caustic=texture2D(patterns,cau+wind).g*texture2D(patterns,cau*1.36-wind).g;
  ocean+=vec3(.51,.82,.72)*(max(0.,caustic-.018)*1.53)*strand;
  float foam=(1.-smoothstep(.0,max(.019,pix*.68),dist))*(.76+w0.y*.37);
  ocean=mix(ocean,vec3(.92,1.,.97),foam);
  vec3 land=mix(vec3(.082,.235,.158),vec3(.385,.542,.302),sat(.43+noise*1.54+grit*1.27));
  float vegetation=texture2D(stone,p*2.36).b;
  land*=.87+vegetation*.34+fine*.48;
  float edge=1.-smoothstep(.009,.048+pix*.55,-sd+.014*fine);
  land=mix(land,vec3(.906,.845,.617)*(.95+grit*.28),edge);
  if(classic){
    ocean=mix(vec3(.034,.18,.278),vec3(.058,.407,.461),sat(.2+shoal*.6));
    land=vec3(.38,.599,.471)+vec3(.39,.24,.25)*edge;
  }
  vec2 gridUV=(p-depthBounds.xy)/depthBounds.zw;
  bool inGrid=max(abs(gridUV.x-.5),abs(gridUV.y-.5))<=.5;
  if(showDepth&&inGrid){
    vec2 dims=vec2(textureSize(depthGrid,0));
    float depth=texture2D(depthGrid,(gridUV*(dims-1.)+.5)/dims).r*depthScale;
    vec3 tone=mix(vec3(.56,.89,.74),vec3(.098,.53,.675),smoothstep(0.,30.,depth));
    tone=mix(tone,vec3(.04,.145,.35),smoothstep(30.,60.,depth));
    float line=abs(fract(depth*.1+.5)-.5);
    float contour=1.-smoothstep(.0,clamp(fwidth(depth)*.095,.006,.16),line);
    ocean=mix(ocean,tone,.72)+.14*contour*step(5.,depth);
  }else if(contours){
    float series=dist/(.66+range*1.31);
    float line=abs(fract(series)-.5);
    float stroke=1.-smoothstep(.0,1.19*max(.014,fwidth(series)),line);
    ocean+=vec3(.41,.75,.81)*stroke*.116*exp(-dist/(5.+2.*range));
  }
  vec3 color=mix(ocean,land,h);
  color*=1.-.54*dot(screenuv-.5,screenuv-.5);
  float limits=smoothstep(69.,126.,abs(p.x))+smoothstep(59.,77.,abs(p.y));
  color=mix(color,vec3(.021,.103,.167),sat(limits));
  gl_FragColor=vec4(color,1.);
}
