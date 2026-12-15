let garden=null,reefPass=null;
function clearGarden(){
 if(!garden)return;
 for(const obj of garden.children){obj.geometry.dispose();if(obj.isInstancedMesh)obj.dispose()}
 world.remove(garden);garden=null;pelagic=null
}
function sitePoints(){
 const city=local3.town,bed=local3.ground,R=local3.L*.5,roll=prng(137*chosen.id);
 const link=city.pier;
 let land=city.center,score=-1e8;
 const list=[city.center,city.mid,...city.spine.map(r=>city.to(r.u,r.v))];
 for(const p of city.ring)for(const f of [.03,.1,.24,.44])list.push([lerp(p[0],city.mid[0],f),lerp(p[1],city.mid[1],f)]);
 for(const pt of list){
    const [x,z]=pt,h=bed(x,z);
    if(h<.01||blockedLand(x,z,.17))continue;
    const cost=Math.abs(h-.56)+.138*Math.hypot(x-(link?link[0]:city.mid)[0],z-(link?link[0]:city.mid)[1]);
    const rank=-cost-.5*(h<.18?1:0);
    if(rank>score){score=rank;land=pt}
 }
 if(!link){
   let best=-Infinity;
   const n=city.ring.length-1;
   for(let j=0;j<n;j+=Math.max(1,Math.floor(n/100))){
      const u=city.ring[j],A=city.ring[(j-1+n)%n],B=city.ring[(j+1)%n],angle=Math.atan2(B[1]-A[1],B[0]-A[0]);
      for(const side of [1,-1]){
         const c=Math.cos(angle),s=Math.sin(angle),dx=-side*s,dz=side*c;
         const sea=bed(u[0]-dx*2.76,u[1]-dz*2.76);
         if(sea>-.09)continue;
         for(const d of [.56,1.09,1.72]){
            const x=u[0]+dx*d,z=u[1]+dz*d,h=bed(x,z);
            if(h<.067||h>1.01||closeEnough(x,z))continue;
            for(const way of [1,-1]){
               const sc=-Math.abs(h-.45)-.00085*Math.hypot(x-city.mid[0],z-city.mid[1])+.32*Math.min(.6,-sea)-Math.abs(bed(x+c*4*way,z+s*4*way)-.35)*.23;
               if(sc>best){
                  best=sc;land=[x,z];local3.shoreLook=[x+c*way*4-dx*.85,z+s*way*4-dz*.85]
               }
            }
         }
      }
   }
 }
 const sites=[];
 for(let n=0;n<360;n++){
    const p=city.ring[Math.floor(roll()*(city.ring.length-1))];
    const phi=TAU*roll(),d=14+roll()*11,x=p[0]+Math.cos(phi)*d,z=p[1]+Math.sin(phi)*d;
    if(Math.max(Math.abs(x),Math.abs(z))>R-9||bed(x,z)>-3)continue;
    const depth=-bed(x,z);
    const margin=Math.min(...Array.from({length:7},(_,j)=>-bed(x+6*Math.sin(j*TAU/7),z+6*Math.cos(j*TAU/7))));
    const grade=-Math.abs(depth-5.85)-Math.max(3.2-margin,0)*3-.019*Math.hypot(x-land[0],z-land[1]);
    sites.push({x,z,depth,grade})
 }
 const spots=[];
 for(const p of sites.sort((a,b)=>b.grade-a.grade)){
   if(spots.every(o=>Math.hypot(o.x-p.x,o.z-p.z)>28))spots.push(p);
   if(spots.length===3)break
 }
 if(!spots.length){
    let q={x:0,z:0,depth:-99};
    for(let z=-R+6;z<=R-6;z+=4)for(let x=-R+6;x<=R-6;x+=4)if(-bed(x,z)>q.depth)q={x,z,depth:-bed(x,z)};
    spots.push(q)
 }
 local3.spots=spots;local3.landing=land;local3.wreck=wreckSite();
}
const gardenVert=`
 attribute vec3 tint;
 attribute vec2 info;
 varying vec3 vPos,vN,vColor;
 varying vec2 vInfo;
 void main(){
   vec3 p=position;
   vec4 wp=instanceMatrix*vec4(p,1.);
   wp.x+=info.y*.055*p.y*p.y*sin(tm*1.22+wp.z*1.6);
   vPos=wp.xyz;vN=mat3(instanceMatrix)*normal;
   vColor=tint*instanceColor;vInfo=info;
   gl_Position=projectionMatrix*viewMatrix*wp;
 }`;
const gardenFrag=`
 varying vec3 vPos,vN,vColor;
 varying vec2 vInfo;
 void main(){
   vec3 N=normalize(vN);
   if(!gl_FrontFacing)N=-N;
   vec3 V=normalize(cameraPosition-vPos);
   vec2 q=vPos.xz+vec2(.46,.78)*vPos.y;
   vec2 bump=texture2D(ripple,q*.85).rg-.5;
   N=normalize(N+vec3(bump.x,bump.y*.5,-bump.x)*.22);
   float pore=texture2D(coast,q*3.4).b;
   float grain=texture2D(coast,q*.8).b;
   float nl=sat(dot(N,sun));
   float diff=.34+.56*mix(nl,abs(dot(N,sun)),step(.01,vInfo.y))+.12*N.y;
   float sheen=pow(1.-abs(clamp(dot(V,N),-1.,1.)),2.2);
   // Directional sun-aligned underwater caustics on upward-facing reef surfaces.
   vec2 cp=(vPos.xz+sun.xz*vPos.y*.34)*.21;
   vec2 dr=vec2(tm*.019,-tm*.024);
   float ca=texture2D(coast,cp+dr).g*texture2D(coast,cp.yx*1.23-dr*.8).g;
   float caust=pow(sat(ca*1.65),1.8)*daytime*(1.-.65*storm)*max(0.,N.y)*exp(vPos.y*.09);
   vec3 col=vColor*(.50+grain*.62+pore*.36)*diff*vInfo.x*(1.+vec3(.42,.78,.86)*caust*.85);
   // Soft backlit translucency on swaying seagrass, gorgonians, and anemones.
   float sss=step(.01,vInfo.y)*pow(sat(dot(-V,sun)),2.5)*.42;
   col+=vColor*(.22*sheen+sss);
   col*=mix(vec3(.25,.38,.51),vec3(1.),daytime);
   gl_FragColor=vec4(encodeLight(col),1.);
 }`;
let gardenMaterial=null;
function makeGarden(){
 if(garden)return;
 garden=new T.Group();world.add(garden);
 if(!gardenMaterial)gardenMaterial=shader(gardenVert,gardenFrag,{side:T.DoubleSide});
 const rr=prng(1571+chosen.id*773),instances=[],ob=new T.Object3D(),V=[1,1,1];
 const palettes=[
   ['#fa8860','#ffc56f','#e27e91','#cb648a','#f4c093','#9d79c8'],
   ['#bc9674','#d6a761','#93b994','#9eb77a','#dd8165','#68aa9c'],
   ['#ae5c9c','#f76c56','#e04e47','#ef954f','#df8883','#9767c1'],
   ['#757565','#776e69','#776858','#818875','#677273'],
   ['#cd6852','#efa979','#d99747','#c56361','#ec9a37'],
   ['#4f9859','#648f4b','#b4a94d','#449870'],
   ['#74c0b5','#aebe78','#d2a780','#c7a5ce','#afbe69'],
   ['#dd5e71','#ef8d5a','#cb609b','#8dc69e']];
 const sample=a=>a[Math.floor(rr()*a.length)];
 const color=s=>new T.Color(s);
 const anemones=[];
 // Templates are instanced, so a colony shares geometry with distant colonies.
 for(let type=0;type<palettes.length;type++){
    const m=new Batch();
    const vertex=(p,l=1,sway=0)=>m.vertex(...p,V,l,sway);
    function branch(a,b,r1,r2,level=1,N=5){
       const axis=b.clone().sub(a).normalize(),u=axis.clone().cross(Math.abs(axis.x)>.86?v3(0,1,0):v3(1,0,0)).normalize(),v=axis.clone().cross(u);
       let start=m.pts.length/3;
       for(let i=0;i<N;i++){
          const d=u.clone().multiplyScalar(Math.cos(TAU*i/N)).addScaledVector(v,Math.sin(TAU*i/N));
          vertex(a.clone().addScaledVector(d,r1).toArray(),level*.77);
          vertex(b.clone().addScaledVector(d,r2).toArray(),level*1.23)
       }
       const tip=vertex(b.toArray(),1.64);
       for(let i=0;i<N;i++){
          const p=start+2*i,q=start+2*((i+1)%N);
          m.quad(p,q,q+1,p+1);m.idx.push(tip,p+1,q+1)
       }
    }
    function lobe(cx,cy,cz,rad,h,N,levels,plate=false){
       let k=m.pts.length/3;
       for(let j=0;j<=levels;j++)for(let i=0;i<N;i++){
          const a=i*TAU/N,phi=(j/levels-.5)*3.12;
          const r=rad*Math.cos(phi)*(1+.1*Math.sin(5*a+cx)+.074*Math.cos(8*a+cy)+.048*(rr()-.5));
          const rise=plate?.084*Math.sin(4*a+cy*9)*r+.19*r:0;
          const y=cy+h*Math.sin(phi)+rise+.034*rad*(rr()-.5);
          const l=.52+.53*j/levels+(plate?.48*Math.cos(phi):0);
          const p=vertex([cx+Math.cos(a)*r,y,cz+Math.sin(a)*r],l);
          if(j){const q=k+j*N+(i+1)%N;m.quad(p-N,p,q,q-N)}
       }
    }
    if(type===0){
       for(let i=0;i<10;i++){
          let a=TAU*i/10,r=.16+rr()*.37;
          const end=v3(r*Math.cos(a),.26+rr()*.35,r*Math.sin(a));
          branch(v3(0,.02,0),end,.077,.048,.74);
          for(let j=0;j<4;j++){
             const k=j*.84+a,h=end.clone().add(v3(.14*Math.cos(k),.11+rr()*.22,.16*Math.sin(k)));
             branch(end,h,.047,.025,1.1);
             if(j%2===0)branch(h,h.clone().add(v3(.11*Math.sin(k),.13,.08*Math.cos(k))),.026,.016,1.54);
          }
       }
    }
    if(type===1)for(let i=0;i<5;i++)lobe(Math.cos(i*2.44)*.28,.14+rr()*.22,Math.sin(i*2.44)*.28,.24+rr()*.22,.29+rr()*.17,11,6);
    if(type===2){
       function fan(p,a,n,l){
          const end=p.clone().add(v3(Math.sin(a)*l,Math.cos(a)*l,(rr()-.5)*l*.54));
          branch(p,end,l*.094,l*.057,1.4-n*.16,4);
          if(n>0)for(const d of [-1,1])fan(end,a*.77+d*(.24+rr()*.49),n-1,l*(.64+rr()*.25))
       }
       fan(v3(),0,5,.323)
    }
    if(type===3)lobe(0,.04,0,.77,.48,13,7);
    if(type===4)for(let j=0;j<7;j++){
       const x=Math.sin(2.4*j)*.29,z=Math.cos(2.4*j)*.3,r=.053+rr()*.092,h=.3+rr()*.48,N=9;
       const k=m.pts.length/3;
       for(const [v,w,l] of [[0,.59,.64],[.77,.995,.90],[1,1,1.5],[1,.72,1.45],[.62,.55,.085]])for(let i=0;i<N;i++){
          const a=TAU*i/N;vertex([x*(.31+v*.98)+Math.cos(a)*r*w,h*v,z*(.31+v*.98)+Math.sin(a)*r*w],l)
       }
       for(let q=0;q<4;q++)for(let i=0;i<N;i++){
          const p=k+q*N+i,t=k+q*N+(i+1)%N;m.quad(p,p+N,t+N,t)
       }
    }
    if(type===5)for(let j=0;j<19;j++){
       const a=rr()*TAU,u=Math.cos(a),v=Math.sin(a),r=rr()*.35,h=.28+rr()*.51;
       for(let i=0;i<=4;i++){
          const t=i*.25,w=(1.05-t)*.046,x=r+t*t*.3;
          const p=vertex([u*x-v*w,h*t,v*x+u*w],.43+t,2.4);
          vertex([u*x+v*w,h*t,v*x-u*w],.43+t,2.4);if(i)m.quad(p-2,p,p+1,p-1)
       }
    }
    if(type===6){
       branch(v3(),v3(0,.67,0),.16,.064);
       for(let j=0;j<5;j++)lobe(Math.sin(j*2.4)*.26,.19+j*.122,Math.cos(j*2.4)*.22,.53-.04*j,.042,18,4,true);
    }
    if(type===7){
       lobe(0,.093,0,.36,.125,10,4);
       for(let j=0;j<23;j++){
          const a=j*2.39996,r=.33*Math.sqrt(j/23),h=.32+rr()*.17;
          for(let k=0;k<5;k++){
             const f=k/4,x=(r+.104*f*f)*Math.sin(a),z=(r+.104*f*f)*Math.cos(a);
             const w=.034*(k===4?1.31:1);
             const p=vertex([x-w,h*f+.08,z],.59+f,3.4);
             vertex([x+w,h*f+.08,z],.59+f,3.4);
             if(k)m.quad(p-2,p,p+1,p-1)
          }
       }
    }
    instances.push({geometry:m.geometry(),arr:[]})
 }
 const placeObj=(type,x,y,z,size,rotation,tint)=>{
    ob.position.set(x,y,z);ob.rotation.set((rr()-.5)*.21,rotation,(rr()-.5)*.18);ob.scale.setScalar(size);ob.updateMatrix();
    const k=color(tint||sample(palettes[type])).multiplyScalar(.74+rr()*.52);
    instances[type].arr.push([ob.matrix.clone(),k]);
 };
 const floor=local3.ground;
 local3.coral=[];
 for(const [group,site] of local3.spots.entries()){
    const M=group?22:44;
    for(let i=0;i<M;i++){
       const a=TAU*(i*.618+.071*rr()),d=2.4+Math.pow(i/M,.73)*12;
       const x=site.x+d*Math.cos(a),z=site.z+d*Math.sin(a),h=floor(x,z);
       if(h> -1.62||h< -18||Math.max(Math.abs(x),Math.abs(z))>local3.L*.49)continue;
       const size=Math.min(-h*.36,.85+rr()*1.46);
       const family=h> -3?[1,5,6]:h>=-12?[0,0,1,2,4,6]:[3,4,6];
       const colony=sample(family);
       placeObj(3,x,h-.13,z,size*1.36,rr()*TAU);
       local3.coral.push([x,z,h+size*.84,size*.69]);
       for(let j=0;j<8;j++){
          const k=j*2.39,r=rr()*size*.93,X=x+r*Math.cos(k),Z=z+r*Math.sin(k);
          const type=j===0?colony:sample(family);
          const b=floor(X,Z),rockTop=h-.11+.60*size*Math.sqrt(Math.max(0,1-r*r/(size*size)));
          const y=Math.max(b,rockTop)-.13*size;
          if(y>-.91)continue;
          placeObj(type,X,y,Z,Math.min(-.72*y,size*(j===0?.88:.27+rr()*.42)),type===2?(rr()-.5)*1.44:rr()*TAU);
       }
    }
    // Anchor anemone hosts to the mid-depth shelf around each dive site.
    for(let j=0,n=0;j<34&&n<5;j++){
       const theta=j*2.39996,r=2.7+j*.27;
       const x=site.x+Math.sin(theta)*r,z=site.z-Math.cos(theta)*r,y=floor(x,z);
       if(y> -3||y< -12||local3.coral.some(([u,v,,R])=>Math.hypot(x-u,z-v)<R+.3))continue;
       placeObj(7,x,y-.05,z,1.14,rr()*TAU);
       anemones.push([x,y+.71,z]);n++
    }
    for(let j=0;j<(group?60:155);j++){
       const a=rr()*TAU,r=2+rr()*14,x=site.x+Math.cos(a)*r,z=site.z+Math.sin(a)*r,h=floor(x,z);
       if(h<-.5&&h>-18)placeObj(h>=-3?5:3,x,h-.035,z,.11+rr()*.49,rr()*TAU)
    }
 }
 // Seed shallow meadows independently of the selected offshore dive sites.
 const ring=local3.town.ring;
 for(let j=0;j<390;j++){
    const p=ring[Math.floor(rr()*(ring.length-1))],a=rr()*TAU,r=3+rr()*12;
    const x=p[0]+Math.cos(a)*r,z=p[1]+Math.sin(a)*r,h=floor(x,z);
    if(h>-.5||h< -3)continue;
    for(let t=0;t<3;t++){
       const u=x+rr()-.5,v=z+rr()-.5,y=floor(u,v);
       if(y<=-.5&&y>=-3)placeObj(t===0&&rr()<.21?1:5,u,y-.035,v,.34+rr()*.48,rr()*TAU)
    }
 }
 local3.colonies=instances.map(t=>t.arr.length);
 if(anemones.length)clownfish(anemones);
 for(const {geometry,arr} of instances){
    if(!arr.length){geometry.dispose();continue}
    const mesh=new T.InstancedMesh(geometry,gardenMaterial,arr.length);
    arr.forEach(([mat,t],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,t)});
    mesh.frustumCulled=false;garden.add(mesh);
 }
 moreSeaLife();oldVessel();
 if(!reefPass){
   reefPass=new T.Scene();
   reefPass.add(screenMesh(/*@lagoon.frag*/));
 }
}
function clownfish(hosts){
 const m=new Form(),orange=0xff7119,black=0x291d22;
 m.rings(15,10,(i,c,s)=>{
    const t=i/14,r=Math.sin(t*Math.PI)**.57;
    return [(t-.5)*.39,r*.105*c,r*.069*s]
 },j=>[3,7,12].includes(j)?0xfff8dc:[2,8,11].includes(j)?black:orange);
 m.ball(-.208,0,0,.062,.076,.018,orange,8,4);
 m.ball(0,.083,0,.089,.042,.016,orange,8,4);
 for(const s of [-1,1])m.ball(.123,.025,s*.054,.016,.018,.011,black,6,4);
 const fish=new T.InstancedMesh(m.geometry(),solidMaterial('CLOWN',T.DoubleSide),hosts.length*2);
 const obj=new T.Object3D();
 hosts.forEach(([x,y,z],k)=>{
    for(const j of [0,1]){
       obj.position.set(x+j*.15,y+.12*j,z+.14*j);
       obj.rotation.y=k*1.43+j*Math.PI;obj.scale.setScalar(1-.34*j);
       obj.updateMatrix();fish.setMatrixAt(2*k+j,obj.matrix)
    }
 });
 fish.frustumCulled=false;garden.add(fish)
}
function reefSchool(t){
 const spots=local3.spots,active=trip.spot;
 for(const a of animals){
    const id=a.j>>3,site=trip.mode==='wreck'&&id<14?local3.wreck:spots[(active+(id<13?0:id))%spots.length],s=a.sp;
    const theta=t*s.freq*.71+s.phase+a.lag*.68,r=2.4+id%6*1.49;
    const xr=Math.cos(id*4.568)*r,zr=Math.sin(id*4.568)*r;
    const x=site.x+xr+a.dx*1.43+Math.cos(theta)*2.41,z=site.z+zr+a.dz*1.5+Math.sin(theta)*1.56;
    const height=local3.ground(x,z);
    const y=clamp(-site.depth+1.41+id%5*.59+.52*Math.sin(t*.64+a.phase),Math.min(-.55,height+1.02),-.51);
    const dir=Math.atan2(-.65*Math.sign(s.freq)*Math.cos(theta),Math.sign(s.freq)*Math.sin(theta));
    shoalOffset.setXYZW(a.j,x,y,z,dir);
 }
 shoalOffset.needsUpdate=true
}
