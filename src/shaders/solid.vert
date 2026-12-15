attribute vec3 tint;
attribute vec2 info;
varying vec3 vPos,vNormal,vTint;
varying vec2 vInfo,vUv;
void main(){
  vec3 shaped=position;
#if defined(CROWD) || defined(RIDER)
  float bone=abs(info.y),sg=sign(info.y);
  float phase=0.,rate=1.;
  #ifdef USE_INSTANCING_COLOR
    phase=instanceColor.r;
    rate=instanceColor.g;
  #endif
  float pace=tm*6.1*rate+phase;
  #ifdef RIDER
    if(bone>.2&&bone<2.5){
       vec2 hip=vec2(.348,-.063);
       vec2 foot=vec2(.131,.041)+sg*.057*vec2(cos(pace),sin(pace));
       vec2 d=foot-hip;
       float l=clamp(length(d),.02,.3008);
       vec2 knee=hip+.5*d+normalize(vec2(d.y,-d.x))*sqrt(max(.00001,.151*.151-l*l*.25));
       vec2 r=bone<1.5?knee-hip:foot-knee;
       float a=atan(r.y,-r.x);
       vec2 start=hip-vec2(bone<1.5?.0:.151,0.);
       vec2 end=bone<1.5?hip:knee;
       shaped.yz=end+mat2(cos(a),-sin(a),sin(a),cos(a))*(shaped.yz-start);
    }else if(bone>3.5){
       vec2 hub=vec2(.129,.213*sg);
       float a=tm*8.57*rate+phase;
       shaped.yz=hub+mat2(cos(a),sin(a),-sin(a),cos(a))*(shaped.yz-hub);
    }
  #else
    if(bone>.5&&bone<3.5){
       vec2 pivot=bone>2.5?vec2(.501,0.):vec2(.331,0.);
       float a=sg*sin(pace)*(bone>2.5?-.39:.393);
       if(bone>1.5&&bone<2.5){
          float knee=-.705*max(0.,sg*cos(pace))-.046;
          vec2 center=vec2(.18,0.);
          shaped.yz=center+mat2(cos(knee),-sin(knee),sin(knee),cos(knee))*(shaped.yz-center);
       }
       shaped.yz=pivot+mat2(cos(a),-sin(a),sin(a),cos(a))*(shaped.yz-pivot);
    }else if(bone>9.5&&bone<10.5){
       vec2 pivot=vec2(.49,0.);
       float a=.048*sin(tm*1.8*rate+phase)+.373*pow(.5+.5*sin(tm*1.13*rate+phase),9.);
       shaped.yz=pivot+mat2(cos(a),sin(a),-sin(a),cos(a))*(shaped.yz-pivot);
    }else if(bone>10.5){
       shaped.y+=.053*smoothstep(.018,.102,position.z)*sin(tm*2.72*rate+phase+position.x*11.);
    }
    shaped.y+=.005*cos(2.*pace);
  #endif
#endif

  #ifdef PALM
   float bend=smoothstep(.7,3.4,position.y);
   float breeze=.45+.65*wind+storm*.85;
   float gust=sin(tm*(1.35+.45*wind)+position.x*.18+position.z*.15);
   float flutter=info.x*sin(tm*(3.4+wind)+position.x*1.7-position.z*1.5)*.022;
   float dx=(.085*gust*bend+flutter)*breeze;
   shaped.x+=dx;
   shaped.z+=dx*.65;
   shaped.y-=abs(dx)*.16*info.x;
  #endif
  #ifdef CLOWN
   float phase=tm*2.1+instanceMatrix[3].x*1.62+instanceMatrix[3].z;
   shaped.z+=.036*sin(phase*6.+position.x*11.)*(1.-smoothstep(-.2,.1,position.x));
   shaped.xy+=vec2(.31*sin(phase),.081*cos(phase*1.38));
  #endif
  #ifdef WILDLIFE
   float code=abs(info.y);
   if(code>.5&&code<2.5){
      float j=code<1.5?.274:.15;
      float angle=.69*sin(tm*2.67+(code<1.5?0.:1.94))*(code<1.5?1.:.42);
      float s=sign(shaped.x);
      vec2 p=vec2(abs(shaped.x)-j,shaped.y+.027);
      shaped.xy=vec2(s*(j+p.x*cos(angle)-p.y*sin(angle)),p.x*sin(angle)+p.y*cos(angle)-.027);
   }else if(code>2.5&&code<3.5){
      shaped.x+=sin(tm*4.55+shaped.z*2.29)*(.033+.362*pow(smoothstep(-.39,1.72,-shaped.z),1.7));
   }else if(code>3.5){
      float u=abs(shaped.x);
      shaped.y+=.36*pow(u,1.65)*sin(tm*3.46+shaped.z*2.65-1.05*u);
      shaped.x+=smoothstep(.58,1.86,-shaped.z)*.145*sin(tm*2.14+shaped.z*2.);
   }
  #endif
#ifdef USE_INSTANCING
  vec4 wp=modelMatrix*instanceMatrix*vec4(shaped,1.);
  vNormal=mat3(modelMatrix)*mat3(instanceMatrix)*normal;
#else
  vec4 wp=modelMatrix*vec4(shaped,1.);
  vNormal=mat3(modelMatrix)*normal;
#endif
  vPos=wp.xyz;
  vTint=tint; vInfo=info; vUv=uv;
  gl_Position=projectionMatrix*viewMatrix*wp;
}
