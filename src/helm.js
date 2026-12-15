// Route finder for the optional autopilot. The same polygon collision check
// governs manual steering, the autopilot and the final approach.
function planLeg(x,z,destination){
 const p=findBerth(destination,{x,z});if(!p)return [];
 const open=(a,b)=>{
   const n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.018));
   for(let j=1;j<n;j++)if(!clearSea(lerp(a[0],b[0],j/n),lerp(a[1],b[1],j/n),.027))return false;
   return true
 };
 let start=[x,z];if(open(start,p))return [p];
 const length=Math.hypot(x-p[0],z-p[1]),step=clamp(length/480,.041,.116);
 const margin=Math.ceil(3.6/step);
 const w=2*margin+Math.ceil(Math.abs(x-p[0])/step),h=2*margin+Math.ceil(Math.abs(z-p[1])/step);
 const X=x-(x>p[0]?w-margin:margin)*step,Z=z-(z>p[1]?h-margin:margin)*step;
 const pos=k=>[X+(k%w)*step,Z+Math.floor(k/w)*step];
 const root=Math.round((x-X)/step)+w*Math.round((z-Z)/step);
 const cost=new Float64Array(w*h).fill(1e8),from=new Int32Array(w*h).fill(-1),closed=new Uint8Array(w*h);
 const heap=[];
 function push(k,g,prev){
   const [a,b]=pos(k),u=Math.abs(a-p[0]),v=Math.abs(b-p[1]);
   const item={k,f:g+1.124*(Math.max(u,v)+.41421356*Math.min(u,v))};
   cost[k]=g;from[k]=prev;let j=heap.length;
   while(j){let par=(j-1)>>1;if(heap[par].f<item.f)break;heap[j]=heap[par];j=par}
   heap[j]=item
 }
 function pop(){
    const {k}=heap[0],v=heap.pop();if(!heap.length)return k;
    let j=0;while(2*j+1<heap.length){
       let n=j*2+1;if(n+1<heap.length&&heap[n+1].f<heap[n].f)n++;
       if(v.f<=heap[n].f)break;heap[j]=heap[n];j=n
    }
    heap[j]=v;return k
 }
 push(root,0,-1);
 for(let n=0;heap.length&&n<122000;n++){
   let k=pop();if(closed[k])continue;closed[k]=1;
   const a=pos(k),d=Math.hypot(a[0]-p[0],a[1]-p[1]);
   if(d<.25&&open(a,p)){
      const way=[p];while(k!==root){way.push(pos(k));k=from[k]}
      way.reverse();const out=[];
      for(let j=0;j<way.length;){
         let l=j;for(let q=way.length-1;q>j;q--){if(open(start,way[q])){l=q;break}}
         out.push(way[l]);start=way[l];j=l+1
      }
      return out
   }
   for(const u of [-1,0,1])for(const v of [-1,0,1]){
      const q=k+v*w+u,g=cost[k]+step*(u*v?1.41421356:1);
      if(q<0||q>=w*h||closed[q]||g>=cost[q]-1e-9||Math.abs((k%w)-(q%w))>1)continue;
      const b=pos(q);
      if(!clearSea(...b,.032)){closed[q]=1;continue}
      if(open(a,b))push(q,g,k)
   }
 }
 return []
}
function compassOf(x,z,b){return Math.atan2(b[0]-x,z-b[1])}
function setGoal(i){
 const c=cruise;c.goal=i;c.route=null;c.auto=false;
 $('destinations').value=i.id;
 c.approach=findBerth(i,{x:c.east,z:c.south})||[i.x,i.z];
 c.hud=-1
}
function depart(){
 const options=isles.filter(i=>i!==chosen).sort((a,b)=>kilometres(chosen,a)-kilometres(chosen,b));
 const goal=chosen.id===48?getIsle(62):options[0];
 const berth=findBerth(chosen,goal);
 if(!berth){boatMessage('Cari pantai lain melalui Peta');return}
 nauticalScene();releaseIsland();
 cruise={east:berth[0],south:berth[1],y:.1,speed:0,wheel:0,orbit:0,lift:0,elapsed:0,hud:-1,auto:false,goal:null};
 const menu=$('destinations');menu.replaceChildren();
 for(const i of [...options,chosen])menu.add(new Option(place(i)+'  ·  '+km(kilometres(chosen,i)),i.id));
 setGoal(goal);
 cruise.dir=compassOf(...berth,cruise.approach);
 toggleClass('sailing',true);$('boatPanel').hidden=false;$('tripSpecies').hidden=true;
 say('walkType','Speedboat');say('walkTitle',place(chosen));
 say('story','Pilih tujuan untuk melihat arahnya. Kendalikan sendiri atau gunakan Kemudi otomatis. Saat menepi, pilih Sandar untuk turun dan menjelajah. Kecepatan perjalanan dipercepat untuk permainan.');
 $('miniTap').title='Ubah jangkauan radar';$('miniTap').setAttribute('aria-label',$('miniTap').title);
 U.sailing.value=1;
 helmFrame(0)
}
function stopBoat(){
 if(!cruise)return;
 saveExploration();clearSailing();cruise=null;toggleClass('sailing',false);U.sailing.value=0;U.wakeSize.value=0;
 $('boatPanel').hidden=true;$('tripSpecies').hidden=false;
 $('miniTap').title='Ketuk peta untuk pindah posisi';$('miniTap').setAttribute('aria-label',$('miniTap').title)
}
function disembark(mode='shore'){
 const c=cruise;
 if(!c||!c.berth)return;
 const i=c.berth.i;
 endTrip(true);selectIsland(i,'near');startTrip(mode);
 boatMessage('Tiba di '+place(i))
}
function switchPilot(){
 const a=cruise;if(!a)return;
 if(a.auto){a.auto=false;a.speed=0;return}
 if(a.berth?.i===a.goal){boatMessage('Kapal sudah dekat. Pilih Sandar.');return}
 a.route=planLeg(a.east,a.south,a.goal);
 a.auto=!!a.route.length;a.wheel=0;a.speed=0;
 if(!a.auto)boatMessage('Jalur sempit. Kemudikan ke laut terbuka lalu coba lagi.');
 a.hud=-1
}
function boatMessage(msg,ms=3000){
 const node=$('tripNote');node.hidden=false;node.textContent=msg;
 clearTimeout(boatMessage.timer);boatMessage.timer=setTimeout(()=>node.hidden=true,ms)
}
function helmFrame(dt){
 const c=cruise,a=trip; c.elapsed+=dt;
 const k=(...v)=>v.some(x=>keys.has(x))?1:0;
 let steer=clamp(k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')+finger.x,-1,1);
 let power=clamp(k('KeyW','ArrowUp')-k('KeyS','ArrowDown')-finger.z,-1,1);
 const brake=k('Space','KeyE'),fast=k('ShiftLeft','ShiftRight','Boost');
 if(Math.abs(steer)+Math.abs(power)>.05||brake)c.auto=false;
 let pilotCourse=null,legLength=Infinity;
 let drive=power*(power>0?(fast?47:16.8):5),target=steer*(1.72-.75*clamp(Math.abs(c.speed)/30,0,1));
 if(c.auto){
    let p=c.route[0],dist=Math.hypot(c.east-p[0],c.south-p[1])*NAV;
    if(dist<.15&&c.route.length>1){c.route.shift();p=c.route[0];dist=Math.hypot(c.east-p[0],c.south-p[1])*NAV}
    pilotCourse=compassOf(c.east,c.south,p);legLength=dist;
    const change=deltaAngle(pilotCourse-c.dir);
    target=clamp(change*4,-2,2);
    drive=clamp(1.28-Math.abs(change)*4.5,0,1)*Math.min(dist*2.35,fast?84:39);
    if(Math.abs(change)>.30)c.speed=0;
    if(Math.abs(change)>.55)c.speed*=Math.exp(-dt*8)
 }
 c.speed=lerp(c.speed,drive,1-Math.exp(-dt*(brake?12:c.auto?5.4:power?2.1:1.46)));
 c.wheel=lerp(c.wheel,target,1-Math.exp(-dt*8));
 c.dir+=c.wheel*dt;
 const sn=Math.sin(c.dir),cs=Math.cos(c.dir);
 const moveDir=pilotCourse??c.dir,forwardX=Math.sin(moveDir),forwardZ=Math.cos(moveDir);
 const step=Math.min(legLength,(c.auto?Math.max(0,c.speed):c.speed)*dt)/NAV;
 const n=Math.ceil(Math.abs(step)/.011);
 for(let j=0;j<n;j++){
    const x=c.east+forwardX*step/n,z=c.south-forwardZ*step/n;
    if(!clearSea(x,z)){
       if(c.auto||Math.abs(c.speed)>1.1)boatMessage('Batas perairan · Mundur atau putar kemudi',1600);
       c.speed=0;c.auto=false;break
    }
    c.east=x;c.south=z
 }
 const nearest=nearestCoast(c.east,c.south,6);
 const goal=nearestCoast(c.east,c.south,130,c.goal);c.distance=goal?.r??0;
 c.berth=c.distance<=.122?goal:nearest?.r<=.122?nearest:null;
 if(c.auto&&c.berth?.i===c.goal){c.auto=false;c.speed=0;boatMessage('Sudah merapat di '+place(c.goal))}
 if(c.auto&&c.route?.length===1&&Math.hypot(c.east-c.route[0][0],c.south-c.route[0][1])<.008){c.auto=false;c.speed=0}
 if(!lookTouch)c.orbit*=Math.exp(-dt*2.15);
 const x=c.east*NAV,z=c.south*NAV,thrust=Math.min(1,Math.abs(c.speed)/18);
 const time=clock,h=surface(x,z,time);
 const pitch=(surface(x-sn*1.8,z+cs*1.8,time)-surface(x+sn*1.8,z-cs*1.8,time))*.195;
 const roll=(surface(x+cs,z+sn,time)-surface(x-cs,z-sn,time))*.26;
 const f=1-Math.exp(-dt*10);
 c.y=lerp(c.y,h*.68+.055*thrust,f);
 c.rx=lerp(c.rx||0,pitch+.051*thrust,f);c.rz=lerp(c.rz||0,roll-.126*c.wheel*thrust,f);
 rigPosition(oceanChart.craft,x,c.y,z,-c.dir,c.rx,c.rz);
 U.boatVector.value.set(x,z,sn,-cs);
 U.wakeSize.value=thrust;
 streamIsles(c);updateTraffic(c,dt);c.coastRange=nearest?.r??6;logSailing(c);
 a.heading=c.dir+c.orbit;a.x=x;a.z=z;a.y=3.65+c.lift;
 const r=(view.aspect<.8?8.4:7.3)+1.05*thrust,t=Math.sin(a.heading),s=Math.cos(a.heading);
 view.position.set(x-t*r,a.y+.68*thrust+c.y*.22,z+s*r);
 controls.target.set(x+t*2.77,.37+c.y*.19,z-s*2.77);
 view.lookAt(controls.target);view.updateMatrixWorld();
 if(c.elapsed-c.hud>.085){
    c.hud=c.elapsed;
    const heading=compassOf(c.east,c.south,c.auto?c.route[0]:c.approach);
    $('routeArrow').style.transform='rotate('+deltaAngle(heading-a.heading)+'rad)';
    say('course',String(Math.round((c.dir/TAU%1+1)*360)%360).padStart(3,'0')+'°');
    say('bearing',['U','TL','T','TG','S','BD','B','BL'][Math.round((c.dir/TAU%1+1)*8)%8]);
    say('helmSpeed',Math.round(100*Math.min(1,Math.abs(c.speed)/47))+'%');
    say('helmState',c.auto?'Otomatis':c.speed<-.18?'Mundur':thrust<.03?'Berhenti':'Tenaga');
    say('legDist',km(c.distance));say('nextPort',place(c.goal));say('nearestSea',nearest?'Dekat '+place(nearest.i):'Laut Jawa');
    say('walkType','Speedboat  ·  Dari');
    say('pilotTitle',c.auto?'Hentikan':'Otomatis');
    $('pilot').setAttribute('aria-pressed',String(c.auto));
    $('dropAnchor').disabled=!c.berth;say('anchorLabel',c.berth?'Sandar · '+place(c.berth.i):'Sandar');
    $('destDive').disabled=!c.berth;
    renderRadar(c)
 }
}
function renderRadar(a){
 const g=$('compassMap').getContext('2d'),span=a.zoom?Math.max(2.25,a.distance*2.19):3.35;
 const project=(x,z)=>[172+(x-a.east)*344/span,172+(z-a.south)*344/span];
 g.fillStyle='#07374b';g.fillRect(0,0,344,344);
 for(const r of [71,146])circle(g,172,172,r,'#0000','#59babb61',1.4);
 for(const i of shapes){
    if(!touches(i.box,a.east,a.south,span*.55))continue;
    g.beginPath();for(const p of i.ring)g.lineTo(...project(...p));g.closePath();
    g.lineWidth=i===a.goal?6:3;g.strokeStyle=i===a.goal?'#ffb457':'#a0d6b8';g.stroke();
    g.fillStyle=i===a.goal?'#eea54f':'#64945b';g.fill()
 }
 for(const boat of oceanChart.lanes||[]){
    if(!boat)continue;
    const [x,z]=project(boat.x,boat.z);
    if(Math.hypot(x-172,z-172)<165)circle(g,x,z,4.1,'#a4eee9','#102b38',1.7)
 }
 const points=a.auto?a.route:[a.approach];
 g.beginPath();g.moveTo(172,172);for(const p of points)g.lineTo(...project(...p));
 g.lineWidth=4;g.setLineDash([8,6]);g.strokeStyle='#ffcc74';g.stroke();g.setLineDash([]);
 g.save();g.translate(172,172);g.rotate(a.dir);
 g.beginPath();g.moveTo(0,-21);g.lineTo(12,15);g.lineTo(0,9);g.lineTo(-12,15);g.closePath();g.fillStyle='white';g.fill();g.restore();
 g.textAlign='center';g.fillStyle='#fff';g.font='bold 21px DM,Arial';g.fillText('U',172,28)
 say('nearTag',km(span)+' · Ketuk untuk zoom')
}
function setupHelm(){
 $('mapBoat').onclick=()=>startTrip('boat');
 $('toBoat').onclick=()=>{endTrip(false);startTrip('boat')};
 $('destinations').onchange=e=>{setGoal(getIsle(+e.target.value));e.target.blur();$('scene').focus()};
 $('pilot').onclick=switchPilot;$('dropAnchor').onclick=()=>disembark();$('destDive').onclick=()=>disembark('reef');
 for(const [id,key] of [['halt','Space'],['boost','Boost']]){
   const el=$(id);el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);keys.add(key)};
   el.onlostpointercapture=()=>keys.delete(key)
 }
}
