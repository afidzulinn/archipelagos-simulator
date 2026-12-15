// Axial animal models. +Z is forward. Joint codes control flippers, fins and tail.
let pelagic=null;
function turtleModel(){
 const m=new Form(),skin=0xb1a564,rim=0xead396,ink=0x19262b;
 m.ball(0,-.04,0,.394,.172,.523,rim,22,10);
 m.ball(0,.008,0,.422,.195,.52,0x44452c,24,11);
 // Raised scutes follow the curvature of the carapace.
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const dx=i*.145,dz=(j+.37*(Math.abs(i)%2))*.19;
    if((dx/.395)**2+(dz/.502)**2>.87)continue;
    const at=(a,r)=>{
       const x=dx+Math.cos(a)*.091*r,z=dz+Math.sin(a)*.102*r;
       return [x,.024+.197*Math.sqrt(Math.max(0,1-(x/.423)**2-(z/.523)**2)),z]
    };
    for(let k=0;k<6;k++)m.face(at(0,0),at(k*TAU/6,.948),at((k+1)*TAU/6,.948),null,[0x9e7b3c,0x847032,0xb18f50,0x7e612f][Math.abs(i+2*j)%4])
 }
 // Marginal scutes ringing the outer carapace rim.
 for(let k=0;k<18;k++){
    const a=k*TAU/18;
    m.ball(Math.cos(a)*.415,-.006,Math.sin(a)*.515,.046,.024,.048,k%2?0x685a2d:0x887439,7,4)
 }
 m.rod([0,-.033,.34],[0,.014,.588],.124,skin,.101,10);
 m.ball(0,.005,.623,.135,.127,.187,skin,14,8);
 m.ball(0,-.051,.703,.115,.057,.118,rim,12);
 for(const s of [-1,1]){
   m.ball(.108*s,.036,.704,.028,.032,.028,ink,10);
   m.ball(.126*s,.05,.719,.009,.009,.009,0xf7ffff,7);
   m.rod([s*.097,-.042,.755],[s*.01,-.044,.819],.005,ink);
   for(let j=0;j<4;j++)m.ball(s*(.048+.046*(j%2)),.112-.023*(j%2),.544+.072*Math.floor(j/2),.032,.014,.031,0x5a542b);
   m.joint=s;
   const path=[[.237,-.03,.26,.16],[.45,-.051,.324,.156],[.655,-.105,.325,.123],[.86,-.189,.244,.08],[1.00,-.222,.157,.009]];
   m.rings(path.length,9,(j,c,q)=>{let [x,y,z,w]=path[j];return [x*s,y+q*w*.348,z+w*c]},(j,c,q)=>q<-.32?rim:skin);
   for(let j=0;j<6;j++){
      const u=j/6;m.ball(s*(.411+u*.539),-.005-u*.18,.357-.106*u,.037,.009,.047,0x5e602c,6,4)
   }
   m.joint=2*s;
   m.section([[-.726,-.06,.012,.01,s*.338],[-.591,-.05,.094,.045,s*.328],[-.347,-.049,.086,.053,s*.237]],skin,9)
 }
 m.joint=0;m.rod([0,-.08,-.44],[0,-.09,-.647],.045,skin,.002);
 return m.make('WILDLIFE')
}
function reefSharkModel(){
 const m=new Form(),pale=0xe4debd,top=0x68798a,dark=0x233344;
 m.joint=3;
 m.section([[-1.17,.02,.054,.075],[-.94,.015,.084,.101],[-.692,0,.118,.145],[-.32,.004,.211,.235],[.09,.019,.262,.284],[.491,.01,.238,.248],[.80,-.005,.17,.159],[.99,-.003,.082,.086],[1.066,.005,.008,.015]],(i,c,s)=>s<-.13?pale:s<.26?0x94a3a8:top,24);
 function fin(a,b,c,d,col){
    const e=a.map((v,k)=>(v+b[k]+c[k]+d[k])/4+(k===0?.027:0));
    for(const [u,v] of [[a,b],[b,c],[c,d],[d,a]])m.face(u,v,e,null,col)
 }
 fin([0,.228,.211],[0,.617,-.085],[0,.544,-.126],[0,.19,-.351],top);
 fin([0,.542,-.129],[0,.685,-.097],[0,.671,-.051],[0,.54,-.02],dark);
 fin([0,.095,-.693],[0,.256,-.82],[0,.222,-.841],[0,.087,-.936],top);
 fin([0,.017,-1.035],[0,.455,-1.619],[0,.293,-1.575],[0,-.056,-1.19],top);
 fin([0,-.031,-1.14],[0,-.339,-1.446],[0,-.328,-1.307],[0,-.068,-1.002],top);
 fin([0,.358,-1.56],[0,.521,-1.71],[0,.452,-1.704],[0,.298,-1.563],dark);
 // Anal fin beneath caudal peduncle.
 fin([0,-.102,-.66],[0,-.228,-.83],[0,-.185,-.85],[0,-.084,-.88],0xb0bab8);
 for(const s of [-1,1]){
    fin([s*.194,-.079,.458],[s*.719,-.199,-.089],[s*.63,-.212,-.139],[s*.179,-.16,.002],top);
    fin([s*.63,-.207,-.138],[s*.787,-.222,-.16],[s*.738,-.207,-.093],[s*.654,-.191,-.02],dark);
    fin([s*.078,-.094,-.52],[s*.203,-.148,-.73],[s*.157,-.188,-.706],[s*.064,-.084,-.702],0xbcc3c0);
    m.ball(s*.159,.03,.859,.027,.024,.031,0x101a23,10);
    m.ball(s*.171,.04,.871,.01,.008,.01,0xf5f3ce);
    m.rod([s*.133,-.108,.815],[s*.025,-.106,.942],.009,dark);
    for(let k=0;k<5;k++){
      const z=.392+k*.039;
      m.rod([s*(.248-.007*k),.061,z],[s*(.226-.007*k),-.084,z-.035],.008,dark,.004)
    }
 }
 return m.make('WILDLIFE')
}
function rayModel(){
 const m=new Form(),t=0x8c9164;
 m.joint=4;
 for(const s of [-1,1]){
   m.rings(14,18,(j,c,q)=>{
      const u=j/13,w=.69*Math.pow(1-u,.81);
      return [s*u*.993,.109*q*(1-u)+.005,c*w-.035*u-.164*Math.sin(Math.PI*u*.72)]
   },(j,c,q)=>q<-.1?0xe1d6bd:t);
   const r=prng(963+7*s);
   for(let j=0;j<38;j++){
      const dx=.033+r()*.69,w=.66*Math.pow(1-dx,.81),z=w*(r()*1.78-.89),sz=.012+r()*.031;
      const y=.109*(1-dx)*Math.sqrt(1-(z/w)**2)+.009;
      m.ball(s*dx,y,z-.035*dx-.164*Math.sin(Math.PI*dx*.72),sz,.011,sz,0x287baf,7,4)
   }
   m.ball(s*.123,.091,.315,.05,.044,.074,0x5c684f);m.ball(s*.132,.117,.337,.022,.022,.026,0x152630);
   // Spiracle behind eye and trailing pelvic fins.
   m.ball(s*.142,.084,.21,.026,.016,.032,0x3a4332,6,4);
   m.ball(s*.19,.002,-.53,.14,.024,.15,t,7,4)
 }
 for(let j=0;j<14;j++){
    const z=-.51-j*.097;
    m.rod([0,.006,z],[0,.006,z-.097],.052-j*.003,0x62725e,.049-j*.003);
    if(j<11)for(const s of [-1,1])m.rod([s*(.046-j*.0025),.01,z],[s*(.044-j*.0025),.01,z-.097],.012,0x2784bd,.011,4)
 }
 // Venomous dorsal tail barb.
 m.rod([0,.032,-.78],[0,.085,-1.04],.012,0xd8d3b8,.003,5);
 return m.make('WILDLIFE')
}
function animateReef(t){
 if(!pelagic||!trip?.sub)return;
 const a=trip,s=a.site||local3.spots[a.spot],time=a.time-(a.since||0);
 const yaw=s.yaw||0,cs=Math.cos(yaw),sn=Math.sin(yaw);
 for(const [i,animal] of pelagic.entries()){
   const phase=[-.29,.26,.41][i]+time*[.282,-.284,.254][i],r=[3.04,5.07,3.218][i];
   const k=i===1?-1:1;
   const X=r*Math.sin(phase),Z=[-4.81,-7.67,-4.81][i]+[1.67,1.79,1.3][i]*Math.cos(phase);
   const x=s.x+X*cs+Z*sn,z=s.z-X*sn+Z*cs,bed=local3.ground(x,z);
   const cy=(s.eye??(-s.depth+2.02))+[.024,.684,-.557][i]+Math.sin(time*.66+i)*.234;
   const rot=yaw+Math.atan2(k*r*Math.cos(phase),-k*[1.67,1.79,1.30][i]*Math.sin(phase));
   let elevation=bed+.81;
   for(const [X,Z,Y,R] of local3.coral){
      if((X-x)**2+(Z-z)**2<(R+1.24)**2)elevation=Math.max(elevation,Y+.79)
   }
   const target=clamp(Math.max(cy,elevation),-16,-.42);
   const y=animal.userData.since===a.since?lerp(animal.position.y,target,.083):target;
   animal.userData.since=a.since;
   rigPosition(animal,x,y,z,rot,.061*Math.sin(1.18*time+i),(i===2?-.434:-.047)+.082*Math.sin(.81*time+i*2));
   animal.visible=bed<-.63;
 }
 if(a.follow>=0){
    const obj=pelagic[a.follow];if(!obj.visible)return;
    const v=obj.position;const dx=v.x-a.x,dz=v.z-a.z;
    const followRate=a.snapEye?1:.116;
    a.heading+=deltaAngle(Math.atan2(dx,-dz)-a.heading)*followRate;
    a.pitch=lerp(a.pitch,clamp(Math.atan2(v.y-a.y,Math.hypot(dx,dz)),-1.32,1.3),followRate);a.snapEye=false;
 }
}
function moreSeaLife(){
 pelagic=[turtleModel(),reefSharkModel(),rayModel()];
 pelagic[0].scale.setScalar(.768);pelagic[1].scale.setScalar(.96);pelagic[2].scale.setScalar(.788);
 for(const m of pelagic){m.frustumCulled=false;garden.add(m)}
}
