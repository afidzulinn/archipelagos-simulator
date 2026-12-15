// Figures face +Z. Paired joints carry signed IDs for opposite leg phases.
const figureCache=new Map();
function villager(kind){
 if(figureCache.has(kind))return figureCache.get(kind);
 const m=new Form();
 const cyclist=kind===2||kind===6,visitor=kind===1||kind===4,fisher=kind===3,vendor=kind===5,scarf=kind===4||vendor;
 const skin=[0xbb7551,0xd99664,0xa25d3a,0x955433,0xd99566,0xab5f41,0xd69261][kind];
 const top=[0x147984,0xf8c557,0xeb563d,0x265597,0x40a298,0xcc7045,0x3891bb][kind];
 const pants=[0x213544,0x447a80,0x2d4459,0x303746,0xe3d3aa,0x364951,0x292d38][kind];
 const hair=0x27232a,milk=0xfff2d9,black=0x1b2233,metal=0xbcc8bf;
 const lean=cyclist?.04:0,base=cyclist?-.063:0,headZ=base+lean+.016;
 const y=cyclist?.348:.331;
 // Neck, face, hair and headwear.
 m.rod([0,.512,base+lean],[0,.581,headZ],.033,skin,.029,8);
 m.ball(0,.602,headZ,.049,.065,.053,skin,10,8);
 m.ball(0,.631,headZ-.012,.054,.047,.057,hair,10);
 m.ball(0,.603,headZ+.049,.009,.011,.012,skin,7,4);
 m.box(0,.579,headZ+.048,.022,.004,.004,0x754033);
 for(const s of [-1,1]){
    m.ball(.048*s,.601,headZ-.001,.009,.014,.008,skin,6,4);
    m.ball(.019*s,.611,headZ+.049,.005,.005,.004,hair,6,4);
    m.rod([.009*s,.623,headZ+.049],[.028*s,.624,headZ+.042],.003,hair)
 }
 if(scarf){
   const fabric=vendor?0xffdfa5:0xdc7158;
   m.ball(0,.621,headZ-.018,.059,.066,.055,fabric,12);
   m.rod([0,.617,headZ-.023],[0,.516,headZ-.034],.051,fabric,.089,11);
   for(const s of [-1,1])m.rod([s*.044,.641,headZ+.023],[s*.049,.543,headZ+.003],.013,fabric,.028,7)
 }else if(visitor||fisher){
   m.ball(0,.651,headZ,.108,.009,.1,0xf1c582,17,4);m.ball(0,.672,headZ,.065,.035,.066,0xe6b574);
   m.rod([0,.653,headZ],[0,.666,headZ],.065,0x9b581e,.061,12)
 }else{
   m.ball(0,.645,headZ-.003,.056,.039,.058,cyclist?milk:navyCoat());
   m.ball(0,.639,headZ+.052,.043,.006,.049,top);
 }
 function navyCoat(){return 0x24466a}
 // Shirts taper at the waist and wrap the shoulders.
 const torso=[[y-.007,.067,.054],[y+.071,.062,.048],[.486,.083,.055],[.512,.079,.049],[.533,.037,.038]];
 m.rings(torso.length,12,(i,c,s)=>{const [h,w,r]=torso[i];return [c*w,h,base+lean*i/4+s*r]},top);
 // Belt & shirt collar trim for sharper mid-distance silhouette.
 m.rod([0,y+.006,base],[0,y+.026,base],.065,black,.065,10);
 if(!scarf)m.rod([0,.518,base+lean],[0,.536,base+lean],.042,milk,.038,10);
 m.ball(0,y,base,.068,.048,.052,pants,9,5);
 if(!cyclist&&!scarf){
   for(let j=0;j<3;j++)m.box(0,.426+j*.03,base+.055,.01,.01,.008,milk)
 }
 if(visitor){
    m.box(0,.433,base-.061,.118,.137,.056,0x824e33);
    m.box(0,.42,base-.09,.084,.08,.023,0x9d6948);
    m.box(0,.438,base+.068,.076,.05,.033,black);m.rod([0,.438,base+.072],[0,.438,base+.106],.022,metal,.018,10);
    for(const s of [-1,1])m.rod([s*.042,.521,base+.023],[s*.024,.452,base+.071],.005,black)
 }
 if(fisher||vendor){
    m.box(0,.403,base+.049,.119,.164,.018,vendor?0x054e5e:0xfe9835);
    for(let i of [-1,1])m.rod([.051*i,.513,base+.026],[.043*i,.473,base+.061],.01,milk)
 }
 for(const s of [-1,1]){
    const X=.04*s,anc=[X,y,base],mid=[X,y-.151,base],ankle=[X,y-.30,base];
    m.joint=(vendor||fisher)?0:s;
    m.rod(anc,mid,.037,pants,.028,8);m.ball(...mid,.029,.032,.029,pants,7,4);
    m.joint*=2;
    m.rod(mid,ankle,.027,visitor&&!scarf||cyclist?skin:pants,.02);
    m.ball(X,y-.308,base+.022,.027,.023,.047,visitor?milk:black,8,5);
    m.joint=0;
    let shoulder=[s*.072,.501,base+lean],elbow=[s*.098,.386,base+.009],hand=[s*.092,.292,base+.033];
    if(cyclist){elbow=[s*.108,.401,.063];hand=[s*.102,.394,.167]}
    else if(fisher){elbow=[s*.109,.381,.031];hand=[s*.039,.41,.15+s*.047];m.joint=10}
    else if(vendor){elbow=[s*.092,.391,.014];hand=[s*.041,.389,.112];m.joint=11}
    else m.joint=s*3;
    m.ball(...shoulder,.03,.029,.027,top,7,4);
    m.rod(shoulder,elbow,.032,top,.023,7);m.ball(...elbow,.024,.025,.023,skin,6,4);
    m.rod(elbow,hand,.022,scarf?top:skin,.014,7);m.ball(...hand,.017,.023,.018,skin,6,4)
 }
 if(fisher){
    m.joint=10;
    m.rod([-.051,.371,.071],[.12,.72,1.11],.009,0xcba15e,.0024);
    m.rod([.12,.72,1.11],[.14,-.984,1.325],.0018,0xa0c9bf,.002,4);
    m.ball(.02,.411,.172,.025,.024,.021,black);
 }
 if(cyclist){
   m.joint=0;
   for(const s of [-1,1]){
      const z=.213*s;
      m.joint=4*s;
      m.wheel(0,.129,z,.121,.009,black,24);m.wheel(0,.129,z,.111,.004,metal,24);
      for(let j=0;j<8;j++)m.rod([0,.129,z],[0,.129+.11*Math.cos(j*TAU/8),z+.11*Math.sin(j*TAU/8)],.0016,metal,.0016,3);
      m.joint=0;
      m.rod([0,.129,z],[0,.113,.031],.009,top);
      m.rod([0,.129,z],[0,.265,s>0?.154:-.058],.011,top)
   }
   m.rod([0,.117,.031],[0,.303,-.064],.011,top);
   m.rod([0,.247,-.053],[0,.279,.157],.012,top);
   m.rod([0,.251,.168],[0,.391,.153],.009,metal);
   m.rod([-.121,.39,.154],[.121,.39,.154],.007,black);
   m.ball(0,.297,-.069,.059,.017,.061,black);
   m.box(0,.309,.224,.131,.079,.104,0xb48140);
   m.box(0,.348,.224,.137,.022,.112,0xe0ba78);
   // Bicycle headlamp, chainring, rear fender, and contact shadow under wheels.
   m.ball(0,.296,.295,.022,.022,.024,0xfff2be,7,5);
   m.wheel(.025,.12,.03,.042,.007,metal,12);
   m.ball(0,.008,0,.13,.005,.36,0x101c24,10,3)
 }else{
   // Subtle grounded contact shadow beneath standing/walking feet.
   m.joint=0;m.ball(0,.006,base,.11,.004,.11,0x101c24,10,3)
 }
 const data=m.geometry();
 figureCache.set(kind,data);return data
}
const crowdDummy=new T.Object3D(),crowdTint=new T.Color();
function spawnHumans(){
 if(!chosen.settled&&!local3.town.bridge)return;
 const people=new T.Group();local3.people=people;world.add(people);
 const ct=local3.town,R=prng(chosen.id*591),walkers=[];
 const create=(kind,name,where,angle=0)=>{
    const g=local3.ground(...where),h=Math.max(g,deckHeight(...where));if(h<.008)return null;
    const actor={kind,name,where,x:where[0],y:h+.032,z:where[1],angle,scale:.956+R()*.108,phase:R()*TAU,rate:.86+R()*.28,visible:true,batch:null,slot:0};
    walkers.push(actor);return actor
 };
 function way(route,kind,f,lane,velocity){
    if(route.length<2)return;
    const metric=[0];
    for(let i=1;i<route.length;i++)metric.push(metric.at(-1)+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
    const cycling=kind===2||kind===6;
    const o=create(kind,cycling?'Pesepeda':kind?'Wisatawan':'Warga',route[0]);if(!o)return;
    const rate=cycling?clamp(velocity/1.05,.88,1.15):clamp(velocity/.48,.85,1.18);
    Object.assign(o,{route,metric,length:metric.at(-1),offset:f*metric.at(-1)*2,lane,velocity,rate})
 }
 if(chosen.settled){
    let chunk=[],paths=[];
    const split=()=>{if(chunk.length>1)paths.push(chunk);chunk=[]};
    for(const k of ct.spine){
       const p=ct.to(k.u,k.v);
       if(chunk.length&&Math.hypot(chunk.at(-1)[0]-p[0],chunk.at(-1)[1]-p[1])>ct.step*1.48)split();
       if(local3.ground(...p)<.18||blockedLand(...p,.065)){split();continue}
       chunk.push(p)
    }
    split();
    const dist=p=>Math.hypot(p[0]-ct.center[0],p[1]-ct.center[1]);
    for(const path of paths){
       const persons=clamp(Math.round(path.length*.37),2,32);
       for(let j=0;j<persons;j++){
          const kind=[0,1,2,4,0,6][j%6];
          way(path,kind,(j+.36+R()*.25)/persons*.5+(j%2?.5:0),j%3===2?0:.174,j%3===2?1.113:.438+R()*.102)
       }
    }
    if(paths.length){
       const longest=paths.reduce((a,b)=>a.length>b.length?a:b);
       const center=longest.reduce((a,b)=>dist(a)<dist(b)?a:b),idx=longest.indexOf(center);
       const local=longest.slice(Math.max(0,idx-7),idx+8);
       way(local,1,.125,.192,.462);way(local,2,.664,.034,.973);way(local,0,.85,.166,.515);
       local3.villagePath=local
    }
    if(local3.shops.length)shopFronts();
    for(const shop of local3.shops){
       const {p,dx,dz}=shop;
       create(5,'Penjual',[p[0]+dx*.081,p[1]+dz*.081],Math.atan2(dx,dz));
    }
 }
 if(ct.pier&&local3.decks[0].L>2.1){
    const {a,c,s,L}=local3.decks[0];
    const loc=(t,v)=>[a[0]+c*t-s*v,a[1]+s*t+c*v];
    way([loc(.297,.0),loc(L-.942,.0)],1,.133,.189,.421);
    way([loc(.281,.0),loc(L-.922,.0)],4,.748,.178,.486);
    const fisher=create(3,'Nelayan',loc(L-.546,.354),Math.atan2(-s,c));
    const gear=new Form();
    for(let j=0;j<3;j++){
       const x=-.223+j*.193;
       gear.box(x,.064,0,.169,.128,.183,j%2?0xcb6533:0x149dba);
       gear.box(x,.135,0,.175,.025,.183,0xf1e9d6);
       for(let h=0;h<3;h++)gear.ball(x,.163,(h-1)*.047,.069,.018,.019,0x8cb7c7,6,4)
    }
    gear.rod([.424,.01,0],[.424,.19,0],.079,0x355c75,.094,12);
    gear.ball(.424,.177,0,.091,.013,.091,0x688e93);
    const kits=gear.make();people.add(kits);const q=loc(L-1.478,.315);
    rigPosition(kits,q[0],.827,q[1],-Math.atan2(s,c));
    local3.fisher=fisher
 }
 if(ct.bridge)way(ct.bridge,1,.051,.16,.468);
 // Group NPCs by figure variant (at most 7 InstancedMesh draw calls) and pass (phase, rate) via instanceColor.
 const byKind=new Map(),batches=[];
 for(const w of walkers){
    let list=byKind.get(w.kind);if(!list){list=[];byKind.set(w.kind,list)}
    list.push(w)
 }
 for(const [kind,list] of byKind){
    const mesh=new T.InstancedMesh(villager(kind),solidMaterial(kind===2||kind===6?'RIDER':'CROWD',T.DoubleSide),list.length);
    mesh.userData.shared=true;mesh.frustumCulled=false;
    let moving=false;
    for(let i=0;i<list.length;i++){
       const w=list[i];w.batch=mesh;w.slot=i;
       if(w.route)moving=true;
       crowdTint.setRGB(w.phase,w.rate,0);
       mesh.setColorAt(i,crowdTint)
    }
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    if(moving)mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    people.add(mesh);batches.push(mesh)
 }
 local3.walkers=walkers;local3.crowdBatches=batches;
 animateTown(true)
}
function animateTown(force=false){
 if(!local3.people)return;
 const enabled=!cruise&&!trip?.sub&&!atlasMode&&!angler&&!local3.people.userData.hidden;
 local3.people.visible=enabled;
 if(!enabled&&!force)return;
 const ground=local3.ground,vp=view?.position;
 for(const w of local3.walkers){
   let vis=true;
   const greeting=trip&&clock<w.greetUntil;
   if(w.route&&!greeting){
     const turn=((w.offset+clock*w.velocity)%(w.length*2)+w.length*2)%(w.length*2);
     const along=turn<w.length,sign=along?1:-1,t=along?turn:2*w.length-turn;
     let j=1;
     while(w.metric[j]<t&&j<w.route.length-1)j++;
     const a=w.route[j-1],b=w.route[j],L=w.metric[j]-w.metric[j-1]||.01;
     const u=(t-w.metric[j-1])/L,c=sign*(b[0]-a[0])/L,s=sign*(b[1]-a[1])/L;
     const x=lerp(a[0],b[0],u)-s*w.lane,z=lerp(a[1],b[1],u)+c*w.lane;
     const y=Math.max(ground(x,z),deckHeight(x,z));
     vis=y>0&&(!trip?.shop||Math.hypot(x-trip.x,z-trip.z)>1.92)&&(!trip||Math.hypot(x-trip.x,z-trip.z)>.32);
     w.x=x;w.y=y+.031;w.z=z;w.angle=Math.atan2(c,s)
   }
   if(trip&&vp){
     const dx=w.x-vp.x,dy=w.y-vp.y,dz=w.z-vp.z;
     if(dx*dx+dy*dy+dz*dz>1156)vis=false
   }
   const changed=w.route||force||vis!==w.visible||greeting||w.turning;
   w.turning=!!greeting;
   let angle=w.angle;
   if(greeting){
      const weight=smooth(0,.32,clock-w.greetStart)*smooth(0,.42,w.greetUntil-clock);
      angle+=weight*deltaAngle(Math.atan2(trip.x-w.x,trip.z-w.z)-angle)
   }
   w.visible=vis;
   if(!changed||!w.batch)continue;
   if(vis){
     rigPosition(crowdDummy,w.x,w.y,w.z,angle);
     crowdDummy.scale.setScalar(w.scale)
   }else{
     crowdDummy.position.set(w.x,w.y,w.z);crowdDummy.rotation.set(0,0,0);crowdDummy.scale.setScalar(0)
   }
   crowdDummy.updateMatrix();
   w.batch.setMatrixAt(w.slot,crowdDummy.matrix);
   w.batch.instanceMatrix.needsUpdate=true
 }
}
