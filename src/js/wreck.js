// Locate a broad patch of the simulated seabed beside the reef.
// Every island gets a fictional wreck, independent of real-world wreck sites.
function wreckSite(){
 const bed=local3.ground,R=local3.L*.5-6;
 let best=-1e6,res=null;
 const roll=prng(chosen.id*55591);
 for(let j=0;j<660;j++){
   const anchor=local3.spots[j%local3.spots.length],dir=roll()*TAU,r=12+roll()*22;
   const x=anchor.x+Math.cos(dir)*r,z=anchor.z+Math.sin(dir)*r;
   if(Math.max(Math.abs(x),Math.abs(z))>R)continue;
   const h=bed(x,z);if(h>-5)continue;
   const yaw=roll()*TAU,c=Math.cos(yaw),s=Math.sin(yaw);
   const dx=Math.sin(yaw+1.13),dz=Math.cos(yaw+1.13),X=x+6.98*s,Z=z+6.98*c;
   if(Math.max(Math.abs(X),Math.abs(Z))>R+4||bed(X,Z)>h+2)continue;
   const A=bed(x+dx*3.4,z+dz*3.4),B=bed(x-dx*3.4,z-dz*3.4);
   const dist=Math.min(...local3.spots.map(p=>Math.hypot(x-p.x,z-p.z)));
   const score= -Math.abs(h+10.7)*.52-Math.abs(A-B)*.8-Math.abs(A+B-2*h)-Math.max(0,19-dist)*.39-1.7*Math.max(bed(x+s*3,z+c*3)-h,0);
   if(score>best){res={x:X,z:Z,yaw,eye:h+3.01,depth:-h,hull:[x,h,z],dx,dz};best=score}
 }
 if(!res){
   const spot=local3.spots[0],yaw=Math.atan2(spot.x,spot.z),u=Math.sin(yaw),v=Math.cos(yaw);
   const x=spot.x+u*4,z=spot.z+v*4,h=bed(x,z);
   res={x:spot.x,z:spot.z,yaw:yaw+Math.PI,eye:Math.min(-1.5,h+2.91),depth:-h,hull:[x,h,z],dx:Math.cos(yaw),dz:-Math.sin(yaw)}
 }
 return res
}
function oldVessel(){
 const m=new Form(),rnd=prng(chosen.id*1431),wood=0x92533c,rust=0xa45634,brass=0xd29b59,iron=0x354144,green=0x587566;
 const beams=[[-3.64,.96,.19],[-2.85,1.33,.06],[-1.41,1.44,0],[.62,1.41,.15],[2.23,1.027,.47],[3.61,.027,1.23]];
 function at(j,side,h){const [z,w,y]=beams[j];return [side*w*clamp(.63+h*.28,.31,1.1),h+y,z]}
 for(const s of [-1,1]){
    for(let i=1;i<beams.length;i++){
       for(let k=0;k<12;k++){
          if(k>3&&k<10&&((i===3&&k!==5)||rnd()<.093))continue;
          const y=-1.17+k*.225;
          m.face(at(i-1,s,y),at(i-1,s,y+.213),at(i,s,y+.213),at(i,s,y),k===9?green:k===10?brass:[wood,rust,0x663e32][Math.floor(3*rnd())])
       }
       m.rod(at(i-1,s,-.3),at(i-1,s,1.59+rnd()*.39),.058,iron);
       if(i!==2){
          m.rod(at(i-1,s,1.495),at(i,s,1.495),.063,wood);
          m.rod(at(i-1,s,1.906),at(i,s,1.906),.039,rust)
       }
       if(i!==3)m.face(at(i-1,-1,1.273),at(i-1,1,1.273),at(i,1,1.273),at(i,-1,1.273),0x845b44)
    }
    m.box(s*.746,1.888,-2.099,.116,1.13,1.741,green);
    m.box(s*.747,2.81,-2.099,.12,.14,1.862,green);
    for(const z of [-2.913,-2.16,-1.351])m.box(s*.75,2.541,z,.122,.674,.119,wood);
    m.rod([s*.035,4.724,.68],[s*1.046,1.67,-2.8],.024,iron);
    m.rod([s*.014,4.724,.66],[s*.08,2.722,3.51],.019,iron)
 }
 m.box(0,.044,-3.571,1.76,2.906,.155,wood);m.box(0,2.94,-2.128,1.91,.154,2.104,0x745442);
 m.box(0,1.711,-1.35,1.56,.89,.11,0x8a5d42);m.box(0,2.17,-2.896,1.475,1.442,.091,iron);
 m.rod([0,.871,.66],[0,5.06,.66],.095,wood,.047,9);
 m.rod([-1.64,4.03,.66],[1.48,4.03,.66],.059,rust);
 for(let k=0;k<4;k++)m.box(0,1.306,k*.34-.72,2.76,.197,.121,0x75402b);
 for(const x of [-2.091,2.028])for(let j=0;j<2;j++){
   const z=-2.61+j*1.383;
   m.rod([x,-.33,z],[x,.557,z],.334,j?green:rust,.334,12);
   m.ball(x,.541,z,.336,.032,.336,iron);
   for(const y of [.12,.45])m.rod([x,y,z],[x,y+.061,z],.356,brass,.356,12)
 }
 // Ship helm wheel on stern deck, brass portholes along hull, and iron bow anchor with chain.
 m.rod([0,1.25,-2.15],[0,1.95,-2.15],.065,wood,.055,8);
 m.wheel(0,1.98,-1.96,.34,.035,wood,16,'z');
 for(let k=0;k<8;k++){
   const a=k*TAU/8;
   m.rod([0,1.98,-1.96],[Math.cos(a)*.43,1.98+Math.sin(a)*.43,-1.96],.018,brass,.014,5)
 }
 for(const s of [-1,1])for(const z of [-2.3,-1.0,.3]){
   m.wheel(s*1.28,.65,z,.14,.025,brass,10);
   m.ball(s*1.24,.65,z,.02,.12,.12,iron,7,5)
 }
 m.rod([.55,1.28,3.25],[.82,.15,3.72],.038,iron,.038,6);
 m.rod([.62,1.10,3.34],[1.06,1.02,3.44],.032,iron,.032,6);
 m.rod([.45,.22,3.66],[1.18,.28,3.78],.042,iron,.018,6);
 for(let j=0;j<6;j++)m.ball(.52+j*.04,1.32-j*.16,3.20+j*.08,.045,.045,.045,rust,6,4);
 for(let j=0;j<108;j++){
   const u=1+Math.floor(rnd()*4),v=rnd(),side=rnd()>.5?1:-1;
   const y=rnd()*.91+.36,a=at(u-1,side,y),b=at(u,side,y),p=a.map((n,k)=>lerp(n,b[k],v));
   const sz=.061+rnd()*.184;
   m.ball(...p,sz,sz*.65,sz,[0x627740,0x957744,0xd67548,0x475e40][j%4],6,4);
   if(j%4===0)for(let k=0;k<4;k++)m.rod(p,[p[0]+(rnd()-.5)*.442,p[1]+.061+.287*rnd(),p[2]+.103*rnd()],.029,0xed9e60,.048,5)
 }
 const model=m.make('WILDLIFE'),site=local3.wreck;
 const [x,y,z]=site.hull;
 rigPosition(model,x,y+.092,z,site.yaw+1.13,.059,-.183);garden.add(model)
}
function sinkDive(){
 const a=trip;
 if(!a||cruise||a.air<3)return;
 setRide(false);trip.shop=null;$('tripNote').hidden=true;makeGarden();clearMovement();
 const s=local3.wreck;
 a.mode='wreck';a.site=s;a.follow=-1;a.since=a.time;
 a.x=s.x;a.z=s.z;a.y=s.eye;a.pitch=-.159;a.heading=-s.yaw;
 orientTrip(0,true)
}
function underwaterBlock(x,z,y){
 if(!local3.wreck)return false;
 const s=local3.wreck,[u,h,v]=s.hull;
 const f=(x-u)*s.dx+(z-v)*s.dz;
 if(f< -3.75||f>3.67)return false;
 const w=Math.abs((x-u)*s.dz-(z-v)*s.dx);
 return w<1.39-.42*Math.max(0,f-1)&&y<h+(f<-.97&&w<.89?3.21:f>1.35?2.31:1.66)
}
const wildlifeNames=['Penyu','Hiu karang','Pari'];
function watchMarine(){
 const a=trip;if(!a?.sub||!pelagic)return;
 a.follow=a.follow>=2?-1:a.follow+1;a.snapEye=true;
 if(a.follow===-1){a.pitch=-.141;boatMessage('Kamera bebas',1400)}
 else boatMessage(wildlifeNames[a.follow]+' · Seret layar untuk melepas fokus',2100);
 showTank(a)
}
function useAir(dt){
 const a=trip;
 if(a.sub){
   const rate=(.343+Math.max(0,-a.y)*.021)+.048*Math.hypot(a.vx,a.vz)+.026*Math.abs(a.vy);
   a.air=Math.max(0,a.air-rate*dt);
   if(a.air<=15&&!a.warn){a.warn=true;boatMessage('Udara tinggal 15% · Naik dengan E atau tombol Naik',4500)}
   if(a.air<=0&&!a.emergency){a.emergency=true;clearMovement();a.follow=-1;boatMessage('Tabung kosong · Kembali otomatis ke permukaan',5900)}
 }else{
   if(a.air<100)a.air=Math.min(100,a.air+14*dt);
   if(a.air>20)a.warn=false;
   if(a.emergency){a.emergency=false;boatMessage('Di permukaan · Tabung sedang diisi',3000)}
 }
}
function showTank(a){
 $('scubaHud').hidden=!a.sub&&a.air>=99.99;
 $('seaActions').hidden=!a.sub;
 say('tankPct',Math.ceil(a.air)+'%');say('tankCaption',a.sub?'Udara':'Mengisi');
 $('tankLevel').style.transform='scaleX('+(.01*a.air)+')';
 $('scubaHud').classList.toggle('low',a.air<16);
 say('seeName',a.follow>=0?wildlifeNames[a.follow]:'Amati satwa');
 $('lookFish').setAttribute('aria-pressed',String(a.follow>=0));
 $('toWreck').setAttribute('aria-pressed',String(a.mode==='wreck'));
 $('toWreck').disabled=a.emergency;
 if(a.sub&&a.mode==='wreck')say('nearTag','Bangkai kapal');
 if(a.sub&&a.emergency)say('walkType','Naik otomatis')
}
