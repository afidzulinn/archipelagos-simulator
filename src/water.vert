// Polar projected mesh, with more vertices close to the viewer. Each term
// displaces all three axes. T and B are the exact parametric derivatives.
uniform vec4 waves[WAVE_COUNT]; // unit direction, amplitude (m), wavenumber (rad/m)
uniform vec2 heading;
varying vec3 vWorld,vN;
varying vec2 vBreaker;
varying float vZ;
void main(){
  vec2 axis=vec2(-heading.y,heading.x);
  float phi=position.x;
  float r=position.y;
  vec2 xz=cameraPosition.xz+r*(cos(phi)*heading+sin(phi)*axis);
  vec3 P=vec3(xz.x,0.,xz.y);
  vec3 T=vec3(1.,0.,0.);
  vec3 B=vec3(0.,0.,1.);
  float rnd=0.;
  float range=sqrt(r*r+cameraPosition.y*cameraPosition.y);
  for(int i=0;i<WAVE_COUNT;i++){
    vec4 wave=waves[i];
    vec2 D=wave.xy;
    float k=wave.w;
    float theta=k*dot(D,xz)-sqrt(9.81*k)*tm+float(i)*4.31;
    float amp=wave.z*waveSize*(1.-smoothstep(99.,336.,k*range))*(1.-smoothstep(23.,67.,r));
    float s=sin(theta), c=cos(theta);
    float q=.83*inversesqrt(max(1.,waveSize));
    P+=amp*vec3(q*D.x*c,s,q*D.y*c);
    vec3 J=k*amp*vec3(-q*D.x*s,c,-q*D.y*s);
    T+=J*D.x; B+=J*D.y;
    rnd+=k*amp*s;
  }
  vWorld=P;
  vN=cross(B,T);
  vBreaker=vec2(1.-(T.x*B.z-T.z*B.x),rnd);
  vec4 p=viewMatrix*vec4(P,1.);
  vZ=-p.z;
  gl_Position=projectionMatrix*p;
}
