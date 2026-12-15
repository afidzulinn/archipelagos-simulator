// The lower half-space is shaded from the recovered water path, not a blue overlay.
uniform sampler2D background;
uniform highp sampler2D sceneZ;
uniform vec2 clipPlanes;
varying vec3 worldRay;
void main(){
 vec2 uv=gl_FragCoord.xy/viewport;
 vec3 r=normalize(worldRay);
 float z=texture2D(sceneZ,uv).x;
 float farZ=clipPlanes.y;
 float ray=clipPlanes.x*farZ/(farZ*(1.-z)+clipPlanes.x*z);
 ray/=max(.08,-(mat3(viewMatrix)*r).z);
 float depth=abs(cameraPosition.y),meet=depth/max(.00002,r.y);
 float t=min(min(meet,ray),70.);
 vec3 P=cameraPosition+r*t;
 vec3 tone=mix(vec3(.014,.069,.115),vec3(.53,.94,1.),daytime);
 vec3 body=decodeLight(texture2D(background,uv).rgb);
 vec2 p=P.xz+sun.xz*P.y*.33;
 vec2 dr=vec2(tm*.018,-tm*.027);
 vec2 wobble=texture2D(ripple,p*.046+dr).xy-.5;
 float ca=texture2D(coast,p*.17+wobble*.055+dr).g;
 float cb=texture2D(coast,p.yx*.131-wobble*.044+dr*.77).g;
 float light=pow(sat(ca*.79+cb*.61),2.);
 float bright=sat(.55+.45*r.y);
 vec3 openWater=mix(vec3(.002,.042,.101),vec3(.025,.43,.55),bright*bright)*tone;
 float sunDisc=sat(dot(sun,r));
 openWater+=tone*(pow(sunDisc,21.)*.16+pow(sunDisc,120.)*.57);
 vec3 radiance=body*(.81+light*1.95)*vec3(.96,.99,.98);
 // Snell window, surface ripples and the reflected ocean beyond the critical angle.
 if(meet<=ray&&r.y>.0){
    vec2 q=P.xz*.104;
    vec2 n=texture2D(ripple,q+dr).rg-.5;
    n+=.67*(texture2D(ripple,q.yx*1.41-dr*1.46).rg-.5);
    float k=smoothstep(.57,.74,r.y+n.x*.34);
    float rippleLight=dot(n,vec2(.41,.74));
    float glint=sat(dot(sun,normalize(r+vec3(n.x,0.,n.y)*.45)));
    vec3 sky=tone*(vec3(.27,.78,.95)+1.85*pow(glint,45.)+3.8*pow(glint,510.));
    radiance=mix(openWater*(.84+rippleLight),sky*(1.04+rippleLight),k);
    radiance+=tone*(.10+.44*k)*smoothstep(.09,.44,rippleLight);
 }
 vec3 trans=exp(-vec3(.217,.094,.081)*t);
 vec3 ocean=mix(openWater,radiance,trans);
 // Low-frequency shafts integrated at three positions, tied to world coordinates.
 float glow=.0;
 for(int i=0;i<3;i++){
   vec3 s=cameraPosition+r*t*(.15+.28*float(i));
   vec2 q=(s.xz-s.y*sun.xz*.72)*vec2(.058,.033);
   float a=texture2D(coast,q+.16*dr).b;
   float b=texture2D(coast,q*.45-.11*dr).b;
   glow+=pow(sat(a*b*1.73),3.);
 }
 float daylight=daytime*(1.-.72*storm)*exp(-depth*.041);
 ocean+=daylight*tone*vec3(.119,.212,.19)*glow*(.53+.73*pow(sunDisc,3.))*(1.-exp(-t*.22));
 vec2 pos=uv-.5;
 ocean*=1.-.50*dot(pos,pos);
 gl_FragColor=vec4(finish(ocean),1.);
}
