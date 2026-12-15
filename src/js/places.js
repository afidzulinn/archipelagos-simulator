// P.P.S. Pido, doi:10.5281/zenodo.24453200, ODbL. Counts and area in m²
// from Open Buildings V3, confidence >= .70. Piers from OSM, Sebira approximate.
const census=[[1384,165070],[0,0],[0,0],[1,116],[0,0],[0,0],[0,0],[0,0],[53,6698],[2,232],[68,19709],[124,22291],[604,57574],[4,500],[0,0],[0,0],[17,2115],[0,0],[0,0],[0,0],[5,929],[6,1027],[6,1414],[0,0],[0,0],[6,1048],[15,3785],[0,0],[2,381],[14,1341],[2,454],[3,575],[0,0],[5,536],[0,0],[0,0],[0,0],[4,594],[81,7114],[418,45279],[19,3308],[429,46342],[0,0],[3,386],[0,0],[0,0],[0,0],[492,67440],[0,0],[0,0],[13,1581],[8,2109],[0,0],[0,0],[144,14057],[1,203],[0,0],[0,0],[1,243],[0,0],[1253,124066],[830,81319],[0,0],[5,789],[0,0],[3,354],[0,0],[0,0],[0,0],[0,0],[1,138],[0,0],[9,417],[8,915],[1,38],[0,0],[0,0],[3,351],[1,139],[6,661],[3,153],[0,0],[1,101],[10,2757],[2,687],[2,489],[0,0],[0,0],[6,1119],[0,0],[0,0],[49,6918],[747,65709],[11,1594],[39,4089],[1,50],[0,0],[0,0],[0,0],[1,52],[3,382],[2,133],[22,5343],[6,981],[0,0],[4,846],[0,0],[1,83],[1,44],[0,0]];
const jettyPoints=geoExtra.jetties;
const wardCoordinates={"1":[106.49906560884284,-5.798666537283355],"13":[106.58379542603814,-5.927396864036517],"40":[106.57822163952837,-5.652480480991292],"61":[106.57155423952842,-5.653233274493168],"62":[106.60313130884235,-5.74104396901335],"93":[106.7063374935009,-5.978529125369738]};
const featureNames={...geoExtra.features,40:'Tanggul Harapan–Kelapa',61:'Tanggul Harapan–Kelapa',1:'Jembatan Cinta',94:'Jembatan Cinta',39:'Mercusuar Sebira',30:'Mercusuar Damar',73:'Benteng Martello',48:'Pusat pemerintahan',102:'Suaka burung',65:'Cagar alam',11:'Fasilitas lepas pantai',17:'Reruntuhan Onrust',85:'Cipir / Kahyangan',95:'Benteng Bidadari',42:'Pantai & kampung',62:'Kampung pesisir'};
const tagFor=i=>featureNames[i.id]||(i.settled?'Pulau permukiman':census[i.id-1][0]?'Pesisir & bangunan':'Pesisir alami');
const TAU=2*Math.PI;
function metrical(i,p){return [(p[0]-i.box.mx)*UNIT,(p[1]-i.box.mz)*UNIT]}
function geographic(i,p){return [p[0]/UNIT+i.box.mx,p[1]/UNIT+i.box.mz]}
function nearestPoint(p,ring){
 let d=Infinity,r;
 for(let k=1;k<ring.length;k++){
    const [x,z]=ring[k-1],u=ring[k][0]-x,v=ring[k][1]-z,t=clamp(((p[0]-x)*u+(p[1]-z)*v)/(u*u+v*v||1),0,1);
    const a=x+u*t,b=z+v*t,h=(a-p[0])**2+(b-p[1])**2;if(h<d){d=h;r=[a,b]}
 }
 return r
}
function streetPlan(i){
 if(i.town)return i.town;
 const [count,sqm]=census[i.id-1],ring=i.ring.map(p=>metrical(i,p)),mid=metrical(i,[i.x,i.z]);
 const roll=prng(i.id*298532+9107);
 const aim=p=>ring.reduce((a,q)=>(p[0]-a[0])**2+(p[1]-a[1])**2>(p[0]-q[0])**2+(p[1]-q[1])**2?a:q);
 const right=aim(mid),left=aim(right),direction=Math.atan2(right[1]-left[1],right[0]-left[0]);
 const c=Math.cos(direction),s=Math.sin(direction),to=(x,z)=>[c*x-s*z,s*x+c*z],from=(x,z)=>[c*x+s*z,-s*x+c*z];
 const profile=ring.map(p=>from(...p)),boundsP=bounds(profile);
 const [uc,vc]=from(...mid);
 const step=clamp(Math.sqrt(sqm/(count||1))*.155,1.38,2.55);
 const docks=jettyPoints[i.id],port=docks?metrical(i,project(...docks)):null;
 const data=islandDetail[i.id]||{},poi=islandPOIs(i);
 const homes=[],roads=[],candidates=[],spine=[];
 function sections(u){
    const a=[];
    for(let j=1;j<profile.length;j++){
        const [x,y]=profile[j-1],[v,z]=profile[j];
        if((x>u)!==(v>u))a.push(y+(u-x)*(z-y)/(v-x));
    }
    a.sort((x,y)=>x-y);let n=0,wide=null;
    for(let j=1;j<a.length;j+=2)if(a[j]-a[j-1]>n){n=a[j]-a[j-1];wide=[a[j-1],a[j]]}
    return wide
 }
 const k0=Math.ceil((boundsP.x-uc)/step),k1=Math.floor((boundsP.r-uc)/step);
 if(count&&!data.main){
    for(let k=k0;k<=k1;k++){
       const u=uc+k*step,E=sections(u),A=sections(u-step*.41),B=sections(u+step*.41);
       if(!E||!A||!B)continue;
       const lo=Math.max(E[0],A[0],B[0]),hi=Math.min(E[1],A[1],B[1]);
       if(hi-lo<1.36)continue;
       const delta=(lo+hi)*.5-vc;
       const v=clamp(vc+delta*.35+.14*Math.sin(k*.23),lo+Math.min(1.69,(hi-lo)*.5),hi-Math.min(1.69,(hi-lo)*.5));
       const prev=spine[spine.length-1];
       if(prev&&k===prev.k+1&&Math.abs(prev.v-v)<step*1.25&&(count>8||i.id===73)){
           roads.push([to(prev.u,prev.v),to(u,v),.67])
       }
       spine.push({u,v,k,w:hi-lo});
       if(count>14&&k%6===3||count>14&&k%6===-3){
          roads.push([to(u,lo+.6),to(u,hi-.6),.55]);continue
       }
       for(const side of [-1,1])for(let row=0;row<100;row++){
          const y=v+side*step*(.726+row);
          if(y<lo+step*.53||y>hi-step*.53)break;
          const p=to(u,y);
          const pri=roll()*.67+Math.abs(u-uc)/Math.max(4,boundsP.w)*1.36+.139*row+Math.sin(.25*k)*.11;
          candidates.push({p,pri,front:-side,w:step*(.31+roll()*.105),l:step*(.305+roll()*.085)})
       }
    }
    candidates.sort((a,b)=>a.pri-b.pri);

 }
 if(data.main)mappedStreets(data,roads,spine,from,step);
 const main=spine.length?spine.reduce((a,b)=>Math.abs(a.u-uc)<Math.abs(b.u-uc)?a:b):null;
 let center=main?to(main.u,main.v):mid;
 if([30,39,73].includes(i.id)){
   const wide=spine.slice().sort((a,b)=>(Math.min(b.w,9)-.31*Math.abs(b.u-uc))-(Math.min(a.w,9)-.31*Math.abs(a.u-uc)))[0];
   if(wide)center=to(wide.u,wide.v)
 }
 let pier=null;
 const piers=(data.pier||[]).map(row=>row.map(islandMetres));
 if(piers.length)pier=[piers[0][0],piers[0].at(-1)];
 else if(port){
   const a=nearestPoint(port,ring),e=a;
   let z0=-1,dx=1,dz=0;
   for(let j=0;j<32;j++){
      const angle=j*TAU/32,x=Math.cos(angle),z=Math.sin(angle);
      const q=[e[0]+3*x,e[1]+3*z],l=nearestPoint(q,ring);
      const ab=from(...q),boundsS=sections(ab[0]);
      if(boundsS&&ab[1]>boundsS[0]&&ab[1]<boundsS[1])continue;
      const forward=Math.hypot(q[0]-l[0],q[1]-l[1])+.4*((e[0]-mid[0])*x+(e[1]-mid[1])*z)/(Math.hypot(e[0]-mid[0],e[1]-mid[1])||1);
      if(forward>z0){z0=forward;dx=x;dz=z}
   }
   pier=[[a[0]-dx*1.5,a[1]-dz*1.5],[a[0]+dx*5.9,a[1]+dz*5.9]]
 }
 if(pier&&!piers.length)piers.push(pier);
 const bridge=data.link?.map(islandMetres)||null;
 const clearRadius=historic[i.id]?2.65:[39,30].includes(i.id)?2.15:0;
 if(pier&&!data.roads){
    const j=spine.slice().sort((a,b)=>Math.hypot(...to(a.u,a.v).map((v,k)=>v-pier[0][k]))-Math.hypot(...to(b.u,b.v).map((v,k)=>v-pier[0][k])))[0];
    if(j)roads.push([pier[0],to(j.u,j.v),.62])
 }
 const nearRoad=roadIndex(roads);
 const plazas=poi.filter(p=>p.type==='mosque'||p.type==='turtle');
 const pierLegs=piers.flatMap(legs);
 const mapped=mappedHomes(data.houses,nearRoad);
 const parcels=mapped.length?mapped:candidates;
 const cap=Math.min(count,Math.max(1,Math.ceil(i.ha*19)));
 for(const o of parcels){
    const [x,z]=o.p;
    if(clearRadius&&Math.hypot(x-center[0],z-center[1])<clearRadius+Math.hypot(o.l,o.w))continue;
    if(plazas.some(a=>Math.hypot(a.p[0]-x,a.p[1]-z)<Math.max(o.w,o.l)+1.07))continue;
    if(!o.mapped&&nearRoad(x,z).some(([a,b,w])=>lineGap(x,z,a,b)<Math.max(o.w,o.l)+.49*w+.047))continue;
    if(pierLegs.some(([a,b])=>lineGap(x,z,a,b)<Math.hypot(o.w,o.l)+.46))continue;
    homes.push(o);if(!o.mapped&&homes.length>=cap)break
 }
 const wardRef=wardCoordinates[i.id]?metrical(i,project(...wardCoordinates[i.id])):null;
 if(wardRef&&homes.length){
   const delta=p=>Math.hypot(p[0]-wardRef[0],p[1]-wardRef[1]);
   const civic=homes.reduce((a,b)=>delta(a.p)<delta(b.p)?a:b);civic.civic=true
 }
 return i.town={wardRef,clearRadius,count,sqm,ring,center,to,from,c,s,step,homes,roads,nearRoad,port,pier,piers,bridge,spine,mid,poi}
}
function drawPennant(ctx,x,y,s){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.lineJoin='round';ctx.lineCap='round';
 ctx.strokeStyle='#083044';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-18);ctx.stroke();
 ctx.strokeStyle='#fff';ctx.lineWidth=1.65;ctx.stroke();
 ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(15,-13);ctx.lineTo(0,-8);ctx.closePath();ctx.lineWidth=1.5;ctx.strokeStyle='#0a3c51';ctx.fillStyle='#ffca46';ctx.fill();ctx.stroke();ctx.restore()
}
function plotInfrastructure(ctx,i,scale){
 if(scale<16)return;
 const city=streetPlan(i),px=p=>pxAt(...geographic(i,p));
 ctx.save();
 if(scale>115){
    for(const [a,b,w] of city.roads)path(ctx,[px(a),px(b)],'#efdca4bc',clamp(w*scale/UNIT,.88,14));
    const c=city.c,s=city.s,k=scale/UNIT;
    for(let j=0;j<city.homes.length;j++){
       const h=city.homes[j],[x,y]=px(h.p);
       if(x< -10||x>innerWidth+10||y< -10||y>innerHeight+10)continue;
       ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(h.s??s,h.c??c));
       ctx.fillStyle=['#dc925f','#edcc96','#af7152','#8cb7b1','#b1afa4'][j%5];
       ctx.shadowColor='#08151ca0';ctx.shadowOffsetY=1.5;ctx.shadowBlur=1.2;
       ctx.fillRect(-h.w*k,-h.l*k,2*h.w*k,2*h.l*k);ctx.restore()
    }
 }
 if(city.wardRef&&scale>140){
   drawPennant(ctx,...px(city.wardRef),1);
 }
 if(city.bridge){path(ctx,city.bridge.map(px),'#593c33',3.6);path(ctx,city.bridge.map(px),'#ffbd7b',1.8)}
 if(mapState.ports&&scale>=36)for(const row of city.piers)path(ctx,row.map(px),'#eed8af',Math.max(1,scale*.006));
 ctx.restore()
}
