// All individuals share a single draw call. The fusiform trunk has a rounded
// section, a flexible caudal peduncle and separate fin surfaces.
let shoalMesh,shoalOffset,shoalData,animals=[],swimCenter,swimSpots=[],angler=null;
function makeShoal(){
   const tex=new T.CanvasTexture(profiles());
   tex.flipY=false;tex.anisotropy=2;U.pigment={value:tex};
   const geo=new T.InstancedBufferGeometry(),pos=[],uv=[],idx=[];
   const knot=[[.026,.003,.006],[.045,.036,.026],[.105,.068,.05],[.2,.106,.073],[.32,.123,.08],[.43,.12,.073],[.55,.098,.058],[.66,.056,.034],[.742,.031,.019],[.79,.026,.009]];
   const sections=10;
   for(let i=0;i<knot.length;i++){
      const [x,h,w]=knot[i];
      for(let j=0;j<=sections;j++){
        const a=j*2*Math.PI/sections,y=h*Math.cos(a)-.002,p=pos.length/3;
        pos.push(x,y,w*Math.sin(a));uv.push(x,.5-y*fw/fh);
        const n=p-sections-1;
        if(i*j)idx.push(n-1,n,p-1,n,p,p-1);
      }
   }
   function fin(ax,bx,ay,by,side=0){
      const v=pos.length/3;
      for(let j=0;j<=4;j++)for(const y of [ay,by]){
         const x=lerp(ax,bx,j*.25);pos.push(x,y,side*(.047+.138*j*.25));uv.push(x,.5-y*fw/fh)
      }
      for(let i=v;i<v+8;i+=2)idx.push(i,i+1,i+2,i+1,i+2,i+3);
   }
   fin(.036,.99,-.19,.19);fin(.237,.391,.012,-.048,1);fin(.237,.391,.012,-.048,-1);
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setIndex(idx);
   const inst=()=>new T.InstancedBufferAttribute(new Float32Array(numberFish*4),4).setUsage(T.DynamicDrawUsage);
   shoalOffset=inst();shoalData=inst();
   geo.setAttribute('pose',shoalOffset);geo.setAttribute('marking',shoalData);
   geo.instanceCount=numberFish;
   const material=shader(`
     attribute vec4 pose,marking;
     varying vec2 coord;
     varying vec3 fi;
     varying float tilt;
     void main(){
       float size=marking.x,species=marking.y,off=marking.z,h=marking.w;
       vec3 p=position;
       float u=p.x;
       float a=tm*(6.7+2.7*fract(off*7.)+1.4/size)+off;
       float flex=sin(a-u*6.2);
       p.z+=flex*(.011+.174*u*u*u)+.014*sin(a*.65)*(1.-u);
       p.x-=.431+.022*flex*flex*smoothstep(.6,1.,u);
       p.y*=h;
       float c=cos(pose.w),s=sin(pose.w);
       vec2 delta=mat2(c,s,-s,c)*p.xz;
       fi=pose.xyz+vec3(delta.x,p.y,.0+delta.y)*size;
       fi.y+=.145*size*position.z*sin(2.2*tm+off);
       coord=(vec2(mod(species,5.),floor(species*.2))+vec2(uv.x,.5+(uv.y-.5)*h))/vec2(5.,6.);
       tilt=.5+.5*sin(1.7*tm+off);
       gl_Position=projectionMatrix*viewMatrix*vec4(fi,1.);
     }`,`
     uniform sampler2D pigment;
     varying vec2 coord;
     varying vec3 fi;
     varying float tilt;
     void main(){
       if(mirrorPass)discard;
       vec4 paint=texture2D(pigment,coord);
       if(paint.a<.52)discard;
       vec3 n=normalize(cross(dFdx(fi),dFdy(fi)));
       if(!gl_FrontFacing)n=-n;
       vec3 v=normalize(cameraPosition-fi);
       float nl=max(.0,dot(n,sun));
       float ca=texture2D(coast,(fi.xz+sun.xz*fi.y*.34)*.30+.025*tm).g;
       float rim=pow(1.-sat(dot(n,v)),2.6);
       float glow=.70+.44*nl+.10*tilt+.38*ca*ca*max(.2,n.y);
       vec3 rgb=pow(paint.rgb,vec3(2.14))*glow;
       // Iridescent scale sheen and sharp sun glint on turning fish bodies.
       rgb+=.34*pow(max(.0,dot(n,normalize(v+sun))),32.)*vec3(.65,.88,1.);
       rgb+=mix(vec3(.22,.62,.68),vec3(.88,.76,.46),tilt)*rim*.18;
       rgb*=mix(vec3(.12,.22,.37),mix(vec3(.99,1.,1.),vec3(1.,.73,.52),amber),daytime);
       gl_FragColor=vec4(encodeLight(rgb),1.);
     }`,{side:T.DoubleSide});
   shoalMesh=new T.Mesh(geo,material);shoalMesh.frustumCulled=false;world.add(shoalMesh);
   shoalMesh.onBeforeRender=()=>{geo.instanceCount=U.mirrorPass.value?0:numberFish}
}
function islandsFish(){
    const {box:b,ring}=chosen;
    const seedFish=prng(531+chosen.id*2021),pool=fishHere(chosen);
    const south=ring.reduce((a,v)=>a[1]>v[1]?a:v);
    const x=(south[0]-b.mx)*UNIT,z=(south[1]-b.mz)*UNIT;
    // Pick a clear section of water outside the actual shoreline contour.
    let best=-1e6;
    for(let i=0;i<42;i++){
       const tx=x+(i===0?0:(seedFish()-.5)*18),tz=z+6.55+(i===0?0:seedFish()*7);
       const depth=local3.coastD(tx,tz);
       const margin=Math.min(local3.coastD(tx-3.2,tz),local3.coastD(tx+3.2,tz),local3.coastD(tx,tz+5.7),local3.coastD(tx,tz-1.8));
       const score=Math.min(margin,4.2)*3-Math.abs(depth-6.6)-.34*Math.abs(tx-x)-.3*Math.abs(tz-z-6.6);
       if(score>best){best=score;swimCenter=v3(tx,0,tz)}
    }
    const c=swimCenter;
    swimSpots=[];
    // Eight shoals move around the fishing shelf, sixteen follow the outer coast.
    for(let j=0;j<24;j++){
      let sx,sz,r;
      if(j<8){
        sx=c.x+(j%4-1.5)*1.89;
        sz=c.z+(j<4?-1.07:1.08)+.29*(seedFish()-.5);
        r=.81+seedFish()*.73
      }else{
        let top=-1e8;
        for(let it=0;it<15;it++){
           const q=ring[Math.floor(seedFish()*ring.length)],a=seedFish()*2*Math.PI,rad=4+seedFish()*7;
           const tx=UNIT*(q[0]-b.mx)+Math.cos(a)*rad,tz=UNIT*(q[1]-b.mz)+Math.sin(a)*rad;
           const d=local3.coastD(tx,tz);
           const score=-Math.abs(d-7)+Math.min(3,Math.hypot(tx-c.x,tz-c.z)*.22);
           if(score>top){top=score;sx=tx;sz=tz}
        }
        if(local3.coastD(sx,sz)<3){sx=c.x+seedFish()*8-4;sz=c.z+3+seedFish()*2}
        r=1.34+seedFish()*1.16
      }
      swimSpots.push({x:sx,z:sz,r,phase:seedFish()*6.28,freq:(.33+.26*seedFish())*(seedFish()<.5?-1:1)})
    }
    animals=[];
    for(let j=0;j<numberFish;j++){
       const school=j>>3,sp=swimSpots[school],idx=school<8?(school<4?8+school:school-4):school%12;
       const f=pool[school<8&&j%8===0?(school+4)%8:idx];
       const cm=Math.round(lerp(f.min,f.max,seedFish()));
       const size=clamp(.258+cm*.0107,.33,.98)*(.9+.15*seedFish());
       const a={j,sp,f,cm,size,x:0,z:0,y:0,dir:0,phase:seedFish()*6.28,lag:(seedFish()-.5)*1.15,
          dx:((j%4)-1.5)*.43+.18*(seedFish()-.5),dz:(Math.floor((j%8)/4)-.5)*.72+.29*(seedFish()-.5),depth:.37+seedFish()*.44};
       animals.push(a);
       shoalData.setXYZW(j,size,f.id,a.phase,Math.min(f.ratio,1.51));
    }
    shoalData.needsUpdate=true;swim(clock);
}
function swim(t){
   for(const a of animals){
      const s=a.sp,k=s.freq*t+s.phase+a.lag,sign=Math.sign(s.freq),v=a.phase+t*1.07;
      let x=s.x+a.dx+s.r*Math.cos(k)+.13*Math.cos(v);
      let z=s.z+a.dz+s.r*.61*Math.sin(k)+.135*Math.sin(v*.87);
      let dir=Math.atan2(-.61*sign*Math.cos(k),sign*Math.sin(k));
      let depth=a.depth+.078*Math.sin(v);
      if(angler&&angler.catchFish===a&&angler.attract>0){
         const f=angler,delta=f.attract,r=f.bob;
         const d=Math.atan2(z-r.z,x-r.x);
         dir+=Math.atan2(Math.sin(d-dir),Math.cos(d-dir))*delta;
         x=lerp(x,r.x+Math.cos(d)*a.size*.30,delta);
         z=lerp(z,r.z+Math.sin(d)*a.size*.30,delta);
         depth=lerp(depth,.30+.045*Math.sin(t*6),delta)
      }
      let floor=local3.coastD(x,z);
      if(floor<1.85){
         const fac=smooth(.15,1.85,floor);
         x=lerp(s.x,x,fac);z=lerp(s.z,z,fac);floor=local3.coastD(x,z)
      }
      const maxD=Math.max(.23,Math.min(floor*.147-.035,1.25));
      a.x=x;a.z=z;a.y=-Math.min(maxD,depth);a.dir=dir;
      shoalOffset.setXYZW(a.j,x,a.y,z,dir)
   }
   shoalOffset.needsUpdate=true;
}
