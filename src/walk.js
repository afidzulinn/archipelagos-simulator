let trip=null;
Object.assign(icons,{
 power:'<path d="M2 13h20l-4 5H6l-4-5Zm4 0 2-6h6l4 6M12 7V4H9M2 21q2-2 5 0t5 0 5 0 5 0"/>',
 pilot:'<circle cx="12" cy="12" r="9"/><path d="m7 17 3-7 7-3-3 7-7 3Z"/>',
 boots:'<circle cx="14" cy="4" r="2"/><path d="m7 22 4-7-1-5-2 1-2 4M4 22h3M9 9l4-2 3 5 4 1M13 8l-1 7 4 2 1 5h3"/>',
 bike:'<circle cx="5.5" cy="16.5" r="4"/><circle cx="18.5" cy="16.5" r="4"/><path d="m5.5 16.5 4-8 3 8h-7m7 0L16 9H9m-2-3h4m8 10.5L15 4h-3"/>',
 kiosk:'<path d="m2 10 3-6h14l3 6q-2 4-5 0-3 4-5 0-3 4-5 0-3 4-5 0Zm2 2v8h16v-8M8 20v-5h5v5"/>',
 hello:'<path d="M20 15a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2zM7 9h9m-9 4h5"/>',
 wreck:'<path d="m2 15 18-5-3 7H6l-4-2Zm5-2-1-5 7-2 2 5M10 6 9 2M2 21q2-2 5 0t5 0 5 0 5 0"/>',
 track:'<circle cx="12" cy="12" r="4"/><path d="M3 9V4h5M16 4h5v5M3 15v5h5m8 0h5v-5"/>',
 tank:'<rect x="7" y="6" width="10" height="16" rx="4"/><path d="M9 2h6m-3 0v4m5 4H7m10 7H7"/>',
 mask:'<path d="M3 7h15v5a4 4 0 0 1-7 2.7L10.5 14l-.7.7A4 4 0 0 1 3 12ZM21 3v13a5 5 0 0 1-5 5h-3l-2-2m-2 0h4M6 10h2m5 0h2"/>',
 up:'<path d="M12 20V4M5 11l7-7 7 7"/>',down:'<path d="M12 4v16m7-7-7 7-7-7"/>'
});
let keys=new Set(),finger={x:0,z:0},lookTouch=null;
function clearMovement(){
 keys.clear();finger.x=finger.z=0;lookTouch=null;
 $('joystick').firstElementChild.style.transform='';
 if(trip){trip.vx=trip.vz=trip.vy=0}
}
function closeEnough(x,z){
 if(deckHeight(x,z)>0)return false;
 for(const b of local3.skiffs||[]){const u=x-b.position.x,v=z-b.position.z,c=Math.cos(b.rotation.y),s=Math.sin(b.rotation.y);if(Math.abs(c*u-s*v)<1.67*b.scale.x&&Math.abs(s*u+c*v)<.52*b.scale.x)return true}
 if(blockedLand(x,z,.113))return true;
 for(const p of local3.trunks)if(Math.abs(x-p[0])<.2&&Math.hypot(x-p[0],z-p[1])<.173)return true;
 return false
}
function safePoint(x,z,land=false){
 for(let n=0;n<351;n++){
    const r=.14*Math.sqrt(n),a=n*2.39996,u=x+r*Math.sin(a),v=z+r*Math.cos(a);
    if(!closeEnough(u,v)&&(!land||Math.max(deckHeight(u,v),local3.ground(u,v))>.011))return [u,v]
 }
 return local3.landing
}
function startTrip(mode){
 if(noMapGPU)return;
 if(atlasMode)openWorld(mode);
 if(paused)pause();if(photoMode)clean();
 showPanel(false);tween=null;controls.enabled=false;
 controls.enableDamping=false;controls.update();controls.enableDamping=true;
 trip={air:100,follow:-1,since:0,emergency:false,x:0,z:0,y:0,heading:0,pitch:0,spot:0,sub:false,vx:0,vz:0,vy:0,time:0,phase:0,mode:'',eye:view.position.clone(),target:controls.target.clone(),wave:U.waveSize.value,glass:U.clarity.value};
 U.waveSize.value=Math.min(1.32,trip.wave);recordVisit(chosen);
 document.body.classList.add('walking');$('ui').hidden=true;$('tripHud').hidden=false;
 $('walkTitle').textContent=innerWidth<450&&chosen.name?chosen.name:place(chosen);$('tripShot').title='Simpan foto (P)';$('placeStory').textContent=place(chosen);
 $('middleName').textContent=local3.town.bridge?([40,61].includes(chosen.id)?'Tanggul':'Jembatan'):local3.monument?(historic[chosen.id]?'Sejarah':chosen.id===48?'Pusat':'Mercusuar'):chosen.settled?'Kampung':'Daratan';
 const city=local3.town;
 $('toPlace').hidden=!local3.places?.length;
 $('story').textContent=tagFor(chosen)+' · '+city.count.toLocaleString('id-ID')+' jejak bangunan terdeteksi. '+(city.pier?'Titik dermaga menjadi acuan sisi kedatangan. ':'')+(city.wardRef?'Bendera kuning pada peta menunjukkan titik acuan Kelurahan Pulau '+chosen.ward+' dari JDIH Jakarta. ':'')+(city.bridge?tagFor(chosen)+' menghubungkan pulau ini dengan '+place(getIsle(islandDetail[chosen.id].to))+'. ':chosen.id===48?'Pulau Pramuka merupakan pusat pemerintahan kabupaten. ':'')+'Jalan dan bangunan mengacu pada data OSM yang tersedia. Bentuk dan ukuran objek disesuaikan untuk simulasi.';
 setResolution(true);sizeTrip();moveTo(mode);warmup=2;last=0;mirrorNeeded=dirty=true;
 $('scene').focus()
}
function endTrip(back=true){
 if(!trip)return;
 setRide(false);stopBoat();saveExploration();$('tripNote').hidden=true;const e=trip;clearMovement();trip=null;
 if(garden)garden.visible=false;
 U.waveSize.value=e.wave;U.clarity.value=e.glass;
 document.body.classList.remove('walking','submersed');$('tripHud').hidden=true;$('tripManual').hidden=true;$('ui').hidden=false;
 if(!back&&!local3)loadIsland(false);
 view.position.copy(e.eye);controls.target.copy(e.target);controls.enabled=true;setResolution(true);frameIsland();controls.update();
 dirty=mirrorNeeded=true;warmup=2;
 if(back)backToMap();else $('scene').focus()
}
function moveTo(mode){
 const a=trip,ct=local3.town;
 $('tripNote').hidden=true;clearMovement();
 if(mode==='boat'){a.mode=mode;depart();return}
 if(a.emergency)return;
 setRide(false);a.shop=null;
 a.follow=-1;a.since=a.time;
 if(mode==='reef'){
    if(a.air<3){boatMessage('Tunggu pengisian tabung di permukaan');return}
    if(a.sub&&a.mode==='reef')a.spot=(a.spot+1)%local3.spots.length;
    const s=local3.spots[a.spot];a.site=s;
    makeGarden();
    a.x=s.x;a.z=s.z;a.y=Math.min(-.79,-s.depth+2.02);
    a.pitch=-.11;a.heading=0;
 }else{
    let p=local3.landing,q=ct.center;
    if(mode==='shore'){
       if(ct.pier){p=ct.pier[1];q=ct.piers[0].at(-2)}
       else if(local3.shoreLook)q=local3.shoreLook;
       else if(Math.hypot(...p.map((x,i)=>x-q[i]))<1.4)q=ct.ring[0];
    }else if(ct.bridge&&local3.decks.length){
       const d=local3.decks.find(d=>d.bridge);p=[d.a[0]+d.c*1.15,d.a[1]+d.s*1.15];q=d.b;
    }else if(local3.monument&&chosen.id!==48){
       q=local3.monument;
       let best=-Infinity;
       const dist=chosen.id===73?4.65:6.94;
       for(let step=0;step<40;step++)for(let k=0;k<3;k++){
          const a=TAU*step/40,dx=Math.cos(a),dz=Math.sin(a),r=dist-.72*k,x=q[0]+dx*r,z=q[1]+dz*r;
          if(closeEnough(x,z)||local3.ground(x,z)<.01)continue;
          let penalty=0;
          for(let t=chosen.id===73?2.1:1.12;t<r;t+=.22){
             const X=q[0]+dx*t,Z=q[1]+dz*t;
             if(closeEnough(X,Z))penalty+=10;
             if(blockedLand(X,Z,.53))penalty++;
          }
          const score=r-penalty;
          if(score>best){best=score;p=[x,z]}
       }
    }else{
       p=ct.center;const near=ct.spine.findIndex(v=>Math.hypot(...ct.to(v.u,v.v).map((x,i)=>x-p[i]))<.05);
       if(near>=0){
          const k=ct.spine[near<ct.spine.length*.58?Math.min(near+3,ct.spine.length-1):Math.max(near-3,0)];q=ct.to(k.u,k.v);
       }else q=ct.ring[0];
    }
    [a.x,a.z]=safePoint(p[0],p[1],true);
    if(mode==='center'&&!ct.bridge&&(!local3.monument||chosen.id===48)&&ct.spine.length>1){
      let best=-Infinity;
      const mid=ct.spine.findIndex(v=>Math.hypot(...ct.to(v.u,v.v).map((x,i)=>x-ct.center[i]))<.05);
      for(let n=Math.max(mid-5,0);n<=Math.min(mid+5,ct.spine.length-1);n++){
         const cur=ct.spine[n],pt=ct.to(cur.u,cur.v);
         if(local3.ground(...pt)<.15||closeEnough(...pt))continue;
         for(const k of [-1,1]){
            const dest=ct.spine[clamp(n+4*k,0,ct.spine.length-1)],t=ct.to(dest.u,dest.v),L=Math.hypot(t[0]-pt[0],t[1]-pt[1]);
            if(L<.6)continue;
            let score=-Math.abs(n-mid)*.28;
            for(let j=.18;j<Math.min(14,L*1.72);j+=.24){
               const x=lerp(pt[0],t[0],j/L),z=lerp(pt[1],t[1],j/L);
               if(closeEnough(x,z)||local3.ground(x,z)<.113)break;
               score+=blockedLand(x,z,.31)?.056:.246
            }
            if(score>best){best=score;[a.x,a.z]=pt;q=t}
         }
      }
    }
    a.heading=Math.atan2(q[0]-a.x,a.z-q[1]);
    a.pitch=mode==='center'&&local3.monument&&chosen.id!==48?(chosen.id===73?.021:.353):-.067;
    a.y=Math.max(.42,local3.ground(a.x,a.z),deckHeight(a.x,a.z))+.605
 }
 a.mode=mode;
 orientTrip(0,true);
}
function orientTrip(dt,force=false){
 const a=trip;const below=a.y<-.058;
 if(force||below!==a.sub){
   a.sub=below;
   document.body.classList.toggle('submersed',below);
   if(below)makeGarden();
   mirrorNeeded=true
 }
 if(a.riding)keepDistance();
 if(a.sub){animateReef(clock);logDive(a)}
 view.position.set(a.x,a.y,a.z);
 const H=a.heading,A=a.pitch;
 controls.target.set(a.x+Math.sin(H)*Math.cos(A),a.y+Math.sin(A),a.z-Math.cos(H)*Math.cos(A));
 view.lookAt(controls.target);
 view.updateMatrixWorld();
 syncBar();refreshTrip(dt,force);
}
function walkFrame(dt){
 if(!$('tripManual').hidden)return;
 const a=trip;
 if(cruise){helmFrame(dt);return}
 a.time+=dt;useAir(dt);
 const k=(...list)=>list.some(key=>keys.has(key))?1:0;
 let v=k('KeyW','ArrowUp')-k('KeyS','ArrowDown')-finger.z,
     u=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')+finger.x;
 if(a.emergency){u=v=0}
 if(a.riding){
    a.steer=lerp(a.steer,clamp(u,-1,1),1-Math.exp(-dt*10));a.heading+=a.steer*dt*1.75;u=0;
    if(v<0)v*=.35;
 }
 const scaleWalk=(a.riding?(k('ShiftLeft','ShiftRight')?7.41:4.806):k('ShiftLeft','ShiftRight')?4.92:2.31)*(a.sub?.93:1)/Math.max(1,Math.hypot(u,v));
 const e=1.-Math.exp(-dt*(a.riding?5.5:12)),c=Math.cos(a.heading),s=Math.sin(a.heading);
 a.vx=lerp(a.vx,(v*s+c*u)*scaleWalk,e);a.vz=lerp(a.vz,(s*u-v*c)*scaleWalk,e);
 const limit=local3.L*.5-.68;
 const valid=(x,z)=>Math.max(Math.abs(x),Math.abs(z))<limit&&(a.sub?local3.ground(x,z)<a.y-.17&&!underwaterBlock(x,z,a.y):!closeEnough(x,z));
 let x=a.x+a.vx*dt,z=a.z+a.vz*dt;
 if(valid(x,a.z))a.x=x;
 if(valid(a.x,z))a.z=z;
 const land=local3.ground(a.x,a.z),dock=deckHeight(a.x,a.z);
 const top=Math.max(land,dock),moving=Math.hypot(a.vx,a.vz);
 a.phase+=moving*dt*5.4;
 const high=a.emergency?1:k('KeyE','Space'),low=a.emergency||a.air<3?0:k('KeyQ'),wet=top<-.32;
 if(wet&&(a.sub||low||a.y<.11)){
    const delta=a.emergency?3.6:(high-low)*1.93+(!low&&!high?v*Math.sin(a.pitch)*1.25:0);
    a.vy=lerp(a.vy,delta,1-Math.exp(-dt*8.2));
    let base=land+.285;
    for(const [X,Z,Y,R] of (local3.coral||[])){
       const d=Math.hypot(a.x-X,a.z-Z);if(d<R)base=Math.max(base,Y+.25-.46*d)
    }
    if(underwaterBlock(a.x,a.z,a.y-.11))base=Math.max(base,a.y+.016);
    if(low&&!a.sub)a.y=-.23;
    a.y=clamp(a.y+a.vy*dt,Math.min(-.09,base),.31);
    if(a.y>-.061&&high){a.y=.28;a.mode='shore'}
 }else{
    a.vy=0;
    const h=Math.max(.425+.065*Math.sin(2.7*clock),top+(a.riding?.622:.605)+.016*Math.sin(a.phase)*Math.min(1,moving));
    a.y=Math.max(top+.34,lerp(a.y,h,1.-Math.exp(-dt*14)));
 }
 a.wet=wet;a.onDeck=dock>land&&dock>0;
 orientTrip(dt);
}
function visitLandmark(){
 const a=trip;if(!a||a.emergency||cruise||a.sub||!local3.places.length)return;
 const spots=local3.places,site=spots[a.placeIndex||0],{p,type}=site;
 a.placeIndex=((a.placeIndex||0)+1)%spots.length;
 const atSea=type==='villa'||type==='cage';
 let best=-Infinity,at;
 for(let j=0;j<32;j++)for(const d of [2.81,4.23,5.76]){
    const angle=j*TAU/32,u=Math.sin(angle),v=Math.cos(angle);
    const x=p[0]+d*u,z=p[1]+d*v;
    if(Math.max(Math.abs(x),Math.abs(z))>=local3.L*.49||closeEnough(x,z))continue;
    const h=Math.max(local3.ground(x,z),deckHeight(x,z));
    if(h<.01&&!atSea&&type!=='beach')continue;
    let score=(h>0?2:0)+v-.35*Math.abs(d-(type==='turtle'?2.81:4.23));
    for(let r=1.55;r<d;r+=.24)if(closeEnough(p[0]+r*u,p[1]+r*v))score-=2;
    if(score>best){best=score;at=[x,z,Math.max(.43,h+.605)]}
 }
 if(!at){boatMessage(site.name+' · Lihat penanda di peta mini');return}
 setRide(false);a.shop=null;a.mode='free';a.follow=-1;
 [a.x,a.z,a.y]=at;a.heading=Math.atan2(p[0]-a.x,a.z-p[1]);
 a.pitch=type==='mosque'?.16:type==='turtle'?-.14:atSea?.044:-.09;
 orientTrip(0,true);boatMessage(site.name,3300)
}
function mapJump(e){
 if(cruise){cruise.zoom=!cruise.zoom;renderRadar(cruise);return}
 if(trip.emergency)return;
 setRide(false);trip.shop=null;
 const m=trip.map;if(!m)return;
 const b=$('compassMap').getBoundingClientRect(),x=(e.clientX-b.x-b.width/2)*m.side/b.width+m.x,z=(e.clientY-b.y-b.height/2)*m.side/b.height+m.z;
 if(Math.hypot(local3.wreck.x-x,local3.wreck.z-z)<m.side*.039){sinkDive();return}
 const near=local3.spots.findIndex(s=>Math.hypot(s.x-x,s.z-z)<m.side*.059);
 if(near>=0){trip.mode='';trip.spot=near;moveTo('reef');return}
 if(Math.max(Math.abs(x),Math.abs(z))>local3.L*.49)return;
 clearMovement();
 [trip.x,trip.z]=safePoint(x,z);
 const h=Math.max(local3.ground(trip.x,trip.z),deckHeight(trip.x,trip.z));
 trip.y=trip.sub&&h<-1?Math.max(h+.7,-2.4):Math.max(.48,h+.605);
 trip.follow=-1;trip.pitch=-.12;trip.mode='free';orientTrip(0,true)
}
function setupTrip(){
 setupHelm();setupTown();$('lookFish').onclick=watchMarine;$('toWreck').onclick=sinkDive;
 $('mapWalk').onclick=$('goWalk').onclick=()=>startTrip('shore');
 $('mapDive').onclick=$('goDive').onclick=()=>startTrip('reef');
 $('tripBack').onclick=()=>endTrip();
 $('toShore').onclick=()=>moveTo('shore');$('toVillage').onclick=()=>moveTo('center');
 $('toReef').onclick=()=>moveTo('reef');$('toView').onclick=()=>endTrip(false);
 $('tripShot').onclick=()=>{dirty=capture=true};
 $('tripSpecies').onclick=()=>showBook('here');
 $('tripSun').onclick=()=>{targetHour=timePresets[(updateSkyIcon()+1)%4][1];autoTime=false;updateTimeUI()};
 $('miniTap').onclick=mapJump;$('toPlace').onclick=visitLandmark;
 const guide=on=>{clearMovement();$('tripManual').hidden=!on};
 $('tripInfo').onclick=()=>guide(true);$('closeManual').onclick=()=>guide(false);
 $('tripManual').onclick=e=>{if(e.target===$('tripManual'))guide(false)};
 const surface=$('scene');
 surface.addEventListener('pointerdown',e=>{
   if(!trip||bookOpen()||!$('tripManual').hidden||!e.isPrimary&&e.pointerType!=='touch')return;
   surface.setPointerCapture(e.pointerId);lookTouch={id:e.pointerId,x:e.clientX,z:e.clientY}
 });
 surface.addEventListener('pointermove',e=>{
    if(!trip||lookTouch?.id!==e.pointerId)return;
    if(cruise){
      cruise.orbit-=(e.clientX-lookTouch.x)*.006;
      cruise.lift=clamp(cruise.lift+(e.clientY-lookTouch.z)*.023,-1.98,7.6);
      lookTouch.x=e.clientX;lookTouch.z=e.clientY;return
    }
    trip.follow=-1;trip.heading-=(e.clientX-lookTouch.x)*.0051;
    trip.pitch=clamp(trip.pitch+(e.clientY-lookTouch.z)*.0046,-1.42,1.39);
    lookTouch.x=e.clientX;lookTouch.z=e.clientY
 });
 surface.addEventListener('lostpointercapture',()=>lookTouch=null);
 const stick=$('joystick');
 const drag=e=>{
   const b=stick.getBoundingClientRect(),x=e.clientX-b.x-b.width*.5,z=e.clientY-b.y-b.height*.5,r=b.width*.35;
   const m=Math.max(r,Math.hypot(x,z));
   finger.x=x/m;finger.z=z/m;stick.firstElementChild.style.transform='translate('+finger.x*r+'px,'+finger.z*r+'px)'
 };
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);drag(e)};
 stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))drag(e)};
 stick.onlostpointercapture=()=>{finger.x=finger.z=0;stick.firstElementChild.style.transform=''};
 for(const [id,key] of [['sink','KeyQ'],['rise','KeyE']]){
    const el=$(id);el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);keys.add(key)};
    el.onlostpointercapture=()=>keys.delete(key)
 }
 window.addEventListener('keydown',e=>{
   if(!trip||bookOpen()||e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.code==='Escape'){if(!$('tripManual').hidden)guide(false);else endTrip();return}
   if(!$('tripManual').hidden)return;
   if(e.code==='KeyP')capture=true;
   if(e.target===$('destinations'))return;
   if(!cruise&&e.code==='KeyB'&&!e.repeat)setRide(!trip.riding);
   if(!cruise&&e.code==='KeyX'&&!e.repeat&&trip.sub)watchMarine();
   if(!cruise&&e.code==='KeyK'&&!e.repeat&&!trip.emergency)sinkDive();
   if(!cruise&&e.code==='KeyR'&&!e.repeat)moveTo('reef');
   if(cruise&&e.code==='KeyF'&&!e.repeat)disembark();
   if(cruise&&e.code==='KeyG'&&!e.repeat)switchPilot();
   if(e.code==='KeyH'&&!e.repeat)guide(true);
   if(['ArrowDown','ArrowRight','ArrowLeft','ArrowUp','Space'].includes(e.code))e.preventDefault();
   keys.add(e.code)
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',clearMovement);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearMovement()})
}
