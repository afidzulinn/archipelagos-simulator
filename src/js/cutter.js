// Hull built from transverse frames, local bow toward −Z.
function launchModel(){
 const m=new Form(),snow=0xecefe9,navy=0x113143,orange=0xf56a36,teal=0x12b9bc,metal=0xb0c6c6,ink=0x162738;
 const frames=[[-2.66,.018,.39],[-2.22,.484,.221],[-1.57,.738,.09],[-.9,.835,.035],[.42,.858,0],[1.62,.803,.012],[2.06,.737,.057]];
 function p(i,f,h){const [z,b,y]=frames[i];return [b*f,y+h,z]}
 for(const s of [-1,1]){
   for(let j=1;j<frames.length;j++){
     for(const [a,b,c,d,t] of [[0,-.34,.75,-.1,navy],[.75,-.1,.91,.147,navy],[.91,.147,.925,.185,orange],[.925,.185,.968,.274,teal],[.968,.274,1,.534,snow],[1,.534,1.014,.585,navy],[1.014,.585,1,.66,snow],[1,.66,.829,.656,snow],[.829,.656,.802,.31,0xd9e0d9],[.802,.31,0,.31,0xb18460]]){
       m.face(p(j-1,s*a,b),p(j-1,s*c,d),p(j,s*c,d),p(j,s*a,b),t)
     }
     if(j<=2)m.face(p(j-1,0,.66),p(j-1,s,.66),p(j,s,.66),p(j,0,.66),snow);
     if(j<=3){
       const edge=i=>p(i,s*.876,.93);
       m.rod(edge(j-1),edge(j),.021,metal);m.rod(edge(j),p(j,s*.876,.655),.018,metal)
     }
   }
   m.box(s*.704,.657,.76,.142,.11,2.12,snow);
   m.box(s*.694,.718,1.025,.101,.015,.813,teal);
   m.box(s*.393,.405,1.372,.427,.186,.46,snow);
   m.box(s*.393,.689,1.566,.451,.413,.158,navy);
   m.box(s*.393,.739,1.649,.419,.038,.014,orange);
   for(const z of [-.789,.72])m.rod([s*.58,.61,z],[s*.614,1.864,z+.107],.032,metal);
   m.rod([s*.612,1.08,-.7],[s*.612,1.718,-.463],.041,navy);
   m.box(.348*s,.401,2.286,.43,.696,.499,ink);
   m.box(.348*s,.71,2.286,.427,.11,.471,0x203951);
   m.box(.348*s,.649,2.54,.405,.052,.016,orange);
   m.box(.348*s,.523,2.542,.258,.026,.012,snow);
   m.box(.348*s,.07,2.345,.177,.624,.252,0x283946);
   // Twin outboard propeller blades and navigation lamps (port red, starboard green).
   for(let b=0;b<3;b++){
      const a=b*TAU/3;
      m.rod([.348*s,-.12,2.47],[.348*s+Math.cos(a)*.11,-.12+Math.sin(a)*.11,2.50],.022,metal,.014,4)
   }
   m.ball(s*.74,1.90,-.86,.042,.042,.05,s<0?0xe83b2c:0x22c870,7,5);
   // Orange lifebuoy mounted on cabin rail & rubber fender along gunwale.
   if(s>0)m.wheel(.82,1.22,.56,.17,.044,orange,14);
   m.rod([s*.86,.42,-1.1],[s*.86,.42,1.1],.045,ink,.045,6)
 }
 // Steering helm wheel, instrument dashboard, throttle lever, and windshield frame.
 m.box(0,1.02,-.42,.74,.14,.22,ink);
 m.wheel(0,1.10,-.22,.16,.022,ink,14,'z');
 for(let k=0;k<4;k++){const a=k*TAU/4;m.rod([0,1.10,-.22],[Math.cos(a)*.15,1.10+Math.sin(a)*.15,-.22],.012,metal,.01,4)}
 m.rod([.26,1.04,-.36],[.29,1.22,-.30],.014,metal,.012,5);
 m.ball(.29,1.24,-.29,.026,.026,.026,orange,6,4);
 for(const s of [-1,1])m.rod([s*.60,1.15,-.82],[s*.62,1.76,-.46],.022,metal,.022,6);
 m.rod([-.62,1.76,-.46],[.62,1.76,-.46],.022,metal,.022,6);
 m.box(0,.287,2.028,1.47,.656,.083,snow);
 m.box(0,.57,2.076,1.462,.054,.032,navy);
 m.box(0,.84,-.634,1.15,.688,.444,snow);
 m.box(0,1.14,-.611,1.179,.118,.5,navy);
 m.face([-.59,1.15,-.82],[.59,1.15,-.82],[.61,1.75,-.46],[-.61,1.75,-.46],0x3c8191);
 m.box(0,1.855,.054,1.573,.092,1.99,snow);
 m.box(0,1.926,.055,1.51,.068,1.94,0x0c5868);
 m.box(0,1.965,.1,.32,.014,1.624,teal);
 m.box(0,1.985,.11,.057,.013,1.657,snow);
 m.box(0,2.063,-.588,.541,.139,.219,snow);
 m.rod([.523,1.973,.75],[.523,2.716,.75],.019,metal);
 for(let n=0;n<2;n++)for(let j=0;j<9;j++){
   const f=(k,l)=>[.523+.052*Math.sin(.71*k),2.32+.177*l-.005*k,.75+.071*k];
   m.face(f(j,n),f(j,n+1),f(j+1,n+1),f(j+1,n),n?0xed302a:snow)
 }
 // Skipper looking forward.
 m.box(0,.679,.431,.65,.676,.121,navy);
 m.ball(0,1.023,.15,.202,.281,.149,orange);
 m.ball(0,1.423,.098,.131,.169,.136,0x9a5a3a);
 m.ball(0,1.52,.088,.144,.109,.154,navy);
 for(const s of [-1,1]){
    m.rod([.144*s,1.192,.09],[.21*s,.99,-.073],.071,orange);
    m.rod([.21*s,.99,-.073],[.145*s,1.12,-.319],.052,0xb77752)
 }
 return m.make()
}
const NAV=128;
let cruise=null,oceanChart=null,nauticalSky=null;
function inRing(x,z,r){
 let inside=false;
 for(let j=1;j<r.length;j++){
   const [a,b]=r[j-1],[u,v]=r[j];
   if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))inside=!inside
 }
 return inside
}
function nearestCoast(x,z,range=3,one=null,includeMainland=false){
 let best=range,answer=null;
 for(const i of one?[one]:includeMainland?shapes:isles){
   if(!touches(i.box,x,z,best))continue;
   const p=nearestPoint([x,z],i.ring),r=Math.hypot(x-p[0],z-p[1]);
   if(r<best){answer={i,p,r};best=r}
 }
 return answer
}
function clearSea(x,z,r=.024){
 if(x< -30.8||x>30.2||z< -54.7||z>44.6)return false;
 for(const i of shapes){
   if(!touches(i.box,x,z,r))continue;
   const p=nearestPoint([x,z],i.ring);
   if(Math.hypot(p[0]-x,p[1]-z)<r||inRing(x,z,i.ring))return false
 }
 return true
}
function findBerth(i,target){
 const aim=[target.x,target.z],near=nearestPoint(aim,i.ring);
 const ang=Math.atan2(aim[1]-near[1],aim[0]-near[0]);
 const first=[near,...i.ring.slice(0,-1).sort((a,b)=>Math.hypot(a[0]-aim[0],a[1]-aim[1])-Math.hypot(b[0]-aim[0],b[1]-aim[1]))];
 for(const p of first)for(const dist of [.094,.058,.036])for(let j=0;j<16;j++){
    const a=ang+(j%2?1:-1)*Math.ceil(j/2)*TAU/16,x=p[0]+Math.cos(a)*dist,z=p[1]+Math.sin(a)*dist;
    if(clearSea(x,z,Math.min(.052,dist*.77)))return [x,z]
 }
 return null
}
function seaIsland(i,level=1){
 const m=new Form(),r=i.ring,city=i.id&&level?streetPlan(i):null,random=prng((i.id||1)*15627);
 const ring=r.slice(0,-1).map(([x,z])=>new T.Vector2(x*NAV,z*NAV)),n=ring.length;
 const sand=0xeac990,greens=[0x457d4a,0x2b6546,0x608541,0x2a693b],roof=[0xb64d2f,0x4f8289,0xe78a52,0x777e80];
 const a=m.pts.length/3;
 for(const p of ring)m.pt([p.x,.56,p.y],0x809a53);
 for(const t of T.ShapeUtils.triangulateShape(ring,[]))m.idx.push(...t.map(k=>a+k));
 const sign=T.ShapeUtils.isClockWise(ring)?1:-1;
 // Adjacent triangles share their shelf endpoints, including on bends.
 const shore=ring.map((p,j)=>{
    const dir=ring[(j+1)%n].clone().sub(p).normalize().add(p.clone().sub(ring[(j+n-1)%n]).normalize()).normalize();
    return (h,r)=>[p.x-sign*dir.y*r,h,p.y+sign*dir.x*r]
 });
 for(let j=0;j<n;j++){
   const A=shore[j],B=shore[(j+1)%n];
   m.face(A(.56,0),B(.56,0),B(-.25,.74),A(-.25,.74),sand);
   m.face(A(-.25,.74),B(-.25,.74),B(-4.2,8),A(-4.2,8),0x9dd2a7)
 }
 if(city){
   const toWorld=([x,z])=>[i.box.mx*NAV+x,i.box.mz*NAV+z];
   const skip=Math.max(1,Math.ceil(city.homes.length/(level===2?450:140)));
   for(let j=0;j<city.homes.length;j+=skip){
      const h=city.homes[j],[x,z]=toWorld(h.p),w=h.w*2.1,b=h.l*2.1,H=j%7?1.02:1.66;
      m.box(x,.51+H*.5,z,w,H,b,j%3?0xffefd6:0xa9d1c3);
      m.box(x,.57+H,z,w+.18,.257,b+.22,roof[j%4])
   }
   if(level===2){
      for(const [a,b,w] of city.roads){
        const [x,z]=toWorld(a),[u,v]=toWorld(b);
        m.rod([x,.59,z],[u,.59,v],w*.5,0xd5c79e,w*.5,4)
      }
      for(const site of city.poi)if(site.type==='mosque'){
        const [x,z]=toWorld(site.p);m.box(x,1.38,z,2,1.74,2,0xfff4ce);m.ball(x,2.36,z,.84,.9,.84,0x2f977a)
      }
   }
   const step=Math.max(1.22,Math.sqrt(i.ha*162/300));
   for(let z=i.box.z*NAV;z<i.box.b*NAV;z+=step)for(let x=i.box.x*NAV;x<i.box.r*NAV;x+=step){
      const u=x+step*random(),v=z+step*random();
      if(!inRing(u/NAV,v/NAV,r)||i.settled&&random()<.62)continue;
      const h=1.98+random()*2.69,w=(.7+.7*random())*Math.min(2.26,step*.73);
      m.rod([u,.52,v],[u,h,v],.135,0x67462d,.068,4);
      m.ball(u,h,v,w,w*(.88+.5*random()),w,greens[Math.floor(random()*4)],6,4)
   }
   for(const path of [...city.piers,...(city.bridge&&i.id<islandDetail[i.id].to?[city.bridge]:[])])for(const link of legs(path)){
      const [x,z]=toWorld(link[0]),[u,v]=toWorld(link[1]);m.rod([x,.75,z],[u,.75,v],.318,0xce9464,.318,5)
   }
   if([39,30].includes(i.id)){
      const [x,z]=toWorld(city.center);
      m.rod([x,.36,z],[x,7.64,z],.806,0xeae9d4,.449,10);m.box(x,7.61,z,1.13,.27,1.13,0x94372b);
      m.ball(x,8.11,z,.41,.46,.41,0xfacf70)
   }
 }
 return m.make()
}
function nauticalScene(){
 if(!oceanChart){
    const scene=new T.Scene();scene.add(nauticalSky);
    const craft=launchModel();scene.add(craft);
    oceanChart={scene,craft,coasts:new Map(),lastX:Infinity,lastZ:Infinity}
 }
 return oceanChart
}
function streamIsles(a){
 const {scene,coasts}=oceanChart;
 if(Math.hypot(a.east-oceanChart.lastX,a.south-oceanChart.lastZ)<.12)return;
 oceanChart.lastX=a.east;oceanChart.lastZ=a.south;
 for(const i of shapes){
    const prev=coasts.get(i),lod=prev?.userData.lod??-1;
    // Separate exit radii avoid rebuilding meshes at a band edge.
    const close=r=>touches(i.box,a.east,a.south,r);
    const next=!close(lod>=0?8:6.8)?-1:!i.id?0:close(lod===2?.72:.51)?2:close(lod>=1?2.65:2.2)?1:0;
    if(lod===next)continue;
    if(prev){tidyGroup(prev);coasts.delete(i)}
    if(next>=0){
       const mesh=seaIsland(i,next);mesh.userData.lod=next;
       coasts.set(i,mesh);scene.add(mesh)
    }
 }
}
function clearSailing(){
 if(!oceanChart)return;
 for(const mesh of oceanChart.coasts.values())tidyGroup(mesh);
 oceanChart.coasts.clear();oceanChart.lastX=Infinity;
 tidyGroup(oceanChart.traffic);oceanChart.traffic=null
}
