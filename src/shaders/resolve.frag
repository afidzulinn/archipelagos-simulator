// Local edge-aware resolve. Work in perceptual (display) space here to pick
// up thin rigging, distant silhouettes and bright subpixel sun reflections.
uniform sampler2D finalColor;
float luma(vec3 rgb){return dot(rgb,vec3(.25,.65,.1));}
void main(){
  vec2 px=1./viewport;
  vec2 uv=gl_FragCoord.xy*px;
  vec3 center=texture2D(finalColor,uv).rgb;
  vec3 tl=texture2D(finalColor,uv+vec2(-.75,.75)*px).rgb;
  vec3 tr=texture2D(finalColor,uv+vec2(.75,.75)*px).rgb;
  vec3 bl=texture2D(finalColor,uv+vec2(-.75,-.75)*px).rgb;
  vec3 br=texture2D(finalColor,uv+vec2(.75,-.75)*px).rgb;
  vec4 g=vec4(luma(tl),luma(tr),luma(bl),luma(br));
  float middle=luma(center);
  float lo=min(middle,min(min(g.x,g.y),min(g.z,g.w)));
  float hi=max(middle,max(max(g.x,g.y),max(g.z,g.w)));
  vec3 c=center;
  if(hi-lo>max(.052,hi*.135)){
    vec2 tangent=vec2(g.x+g.y-g.z-g.w,g.x+g.z-g.y-g.w);
    tangent=tangent/(length(tangent)+.001);
    vec2 d=tangent*px*.786;
    vec3 a=.5*(texture2D(finalColor,uv+d).rgb+texture2D(finalColor,uv-d).rgb);
    vec3 b=.25*(tl+tr+bl+br);
    c=mix(center,mix(a,b,.31),.62);
  }
  // Subtle highlight bloom on bright sun glints & warm night lamps (runs only when detail > 0).
  vec2 sp=px*2.35;
  vec3 h0=texture2D(finalColor,uv+vec2(sp.x,sp.y)).rgb;
  vec3 h1=texture2D(finalColor,uv+vec2(-sp.x,sp.y)).rgb;
  vec3 h2=texture2D(finalColor,uv+vec2(sp.x,-sp.y)).rgb;
  vec3 h3=texture2D(finalColor,uv+vec2(-sp.x,-sp.y)).rgb;
  vec3 glow=max(h0-.78,0.)+max(h1-.78,0.)+max(h2-.78,0.)+max(h3-.78,0.);
  c=min(vec3(1.),c+glow*.115);
  gl_FragColor=vec4(c,1.);
}
