varying vec3 worldRay;
void main(){
  vec3 d=normalize(worldRay);
  float h=max(.0001,d.y);
  float t=atan(d.x,-d.z)/(2.*PI)+.5;
  vec2 uv=vec2(t+.166+tm*.00023,(sqrt(.119025+2.62*h)-.345)/1.31);
  vec3 cloud=textureLod(weather,uv,.27).rgb;
  float ds=length(d-sun);
  float s=1.-smoothstep(-.015,.02,-d.y);
  vec3 sky=atmosphere(d);
  float c=sat(cloud.r*cloudiness*1.12)*smoothstep(.018,.094,h);
  float fwd=exp(-ds*4.6);
  float glow=1./(.04+ds*ds);
  vec3 ambient=mix(vec3(.009,.017,.032),mix(vec3(.31,.382,.49),vec3(.215,.168,.183),amber),daytime);
  vec3 lighting=sunlight*(.38+fwd*.64)*cloud.g;
  vec3 cirrus=ambient+sunlight*(.34+.63*fwd);
  sky=mix(sky,cirrus,cloud.b*.19*smoothstep(.04,.14,h)*cloudiness);
  vec3 cumulus=ambient*(.83+.32*smoothstep(.05,.42,h))+lighting;
  cumulus+=sunlight*.5*fwd*(1.-c);
  sky=mix(sky,cumulus,c);
  sky+=sunlight*(.014*glow+.14*exp(-ds*32.))*mix(.98,.29,c)*(.26+.74*amber);
  // Soft solar aureole. The smaller source is kept out of the Fresnel
  // environment map in the water shader when specular reflection is added.
  float disc=1.-smoothstep(.013,.0155,ds);
  sky+=sunlight*(disc*7.0+exp(-ds*41.)*2.65)*s*(1.-.81*c);
  sky+=sunlight*vec3(.48,.233,.031)*exp(-ds*7.)*amber;
  sky+=sunlight*vec3(.146,.13,.12)*disc;
  sky+=sunlight*vec3(1.12,.802,.23)*exp(-ds*23.)*daytime;
  if(daytime<.97 && h>.04){
     vec2 p=vec2(t,asin(h)/(2.*PI))*1750.;
     vec2 ip=floor(p);
     float star=hash12(ip);
     float v=exp(-dot(fract(p)-.5,fract(p)-.5)*13.);
     sky+=vec3(.92,.975,1.)*(1.-daytime)*(1.-c)*smoothstep(.996,1.,star)*v*smoothstep(.08,.25,h);
  }
  sky=mix(sky,ambient*(.73+cloud.g*.45),storm*.84);
  gl_FragColor=vec4(encodeLight(sky),1.);
}
