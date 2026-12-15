// Additional architecture is batched once per island. Only the POI anchors
// and mapped zones are geographic observations; the models are illustrative.
function localLandmarks(i,city,blocks){
 const m=new Form(),height=local3.ground,rand=prng(i.id*2939);
 const cream=0xf6e4bd,bronze=0xe5ae46,jade=0x138777,wood=0x88513d,stone=0x998779;
 local3.places=city.poi.filter(o=>['mosque','beach','turtle'].includes(o.type)).sort((a,b)=>Number(b.type==='turtle')-Number(a.type==='turtle'));
 const reserve=(p,w,l)=>blocks.push({p,c:1,s:0,w,l});
 for(const {type,p} of city.poi){
   const [x,z]=p,y=Math.max(.35,height(x,z));
   if(type==='mosque'){
      m.box(x,y+.35,z,1.82,1.53,1.57,cream);
      m.box(x,y+1.14,z,1.99,.15,1.71,jade);
      for(const sign of [-1,1])for(let j=-1;j<=1;j++){
         m.box(x+j*.52,y+.42,z+sign*.793,.267,.56,.036,0x19505a);
         m.ball(x+j*.52,y+.69,z+sign*.793,.134,.139,.018,0x19505a,8,4)
      }
      m.ball(x,y+1.24,z,.65,.74,.65,jade,14,9);
      m.rod([x,y+1.94,z],[x,y+2.26,z],.054,bronze,.01);
      m.ball(x,y+2.12,z,.071,.077,.071,bronze);
      const u=x+.88,v=z-.61;
      m.rod([u,y-.37,v],[u,y+2.48,v],.189,cream,.113,9);
      for(const h of [1.6,2.18,2.44])m.rod([u,y+h,v],[u,y+h+.072,v],.193,bronze,.19,9);
      m.ball(u,y+2.51,v,.177,.268,.177,jade);
      reserve(p,1.02,.83)
   }else if(type==='turtle'){
      m.box(x,y-.15,z,2.66,.52,1.76,stone);
      for(const j of [-1,1])for(const k of [-1,1]){
         const u=x+.63*j,v=z+.395*k;
         m.box(u,y+.119,v,1.125,.05,.67,0x269c9a);
         m.ball(u,y+.156,v,.136,.041,.156,0x54743e);
         m.ball(u,y+.16,v+.17,.042,.037,.052,0x91a268);
         for(const sign of [-1,1])m.ball(u+.128*sign,y+.152,v+.044,.101,.017,.038,0x77895d)
      }
      for(const j of [-1,1])for(const k of [-1,1])m.box(x+j*1.24,y+.59,z+k*.79,.051,1.18,.051,wood);
      m.box(x,y+1.22,z,2.84,.062,1.96,0x1c6669);reserve(p,1.35,.91)
   }
 }
 let monument=null;
 if([17,85,95].includes(i.id)){
    monument=city.center;
    const [x,z]=monument,y=height(x,z);
    const circular=i.id===95;
    m.finish=.51;
    for(let j=0;j<24;j++){
       const a=j*TAU/24,u=circular?1.52*Math.cos(a):j%8*.43-1.51,v=circular?1.52*Math.sin(a):Math.floor(j/8)*1.22-1.22;
       if(j%6===2||!circular&&j>8&&j<15)continue;
       const h=.63+rand()*(i.id===85?.81:1.32);
       m.box(x+u,y+(h-.42)*.5,z+v,.45,h+.42,.42,j%3?0xa55c41:0xbe8661);
       if(j%6===1)m.box(x+u+.38,y+h,z+v,1.17,.24,.43,stone)
    }
    m.finish=0;reserve(monument,1.81,1.56)
 }
 function shelter(x,y,z,cottage){
    for(const s of [-1,1])for(const t of [-1,1])m.box(x+.64*s,y-.22,z+.56*t,.077,2.48,.077,wood);
    m.box(x,y,z,1.62,.12,1.48,wood);
    if(cottage){
       m.box(x,y+.54,z-.08,1.38,1.02,1.08,cream);
       m.box(x,y+.47,z+.47,.38,.84,.035,0x29565c);
       for(const s of [-1,1])m.box(x+s*.7,y+.61,z,.032,.47,.48,0x398e96)
    }else m.box(x,y+.2,z-.41,1.29,.18,.27,0xbc8749);
    m.rod([x,y+1.02,z],[x,y+1.71,z],1.42,0xb15c32,.045,4);
    m.rod([x,y+1.67,z],[x,y+1.84,z],.098,bronze,.027,6);
    if(cottage&&!local3.places.some(o=>o.type==='villa'))local3.places.push({p:[x,z],type:'villa',name:'Vila panggung · ilustrasi'});
    reserve([x,z],.78,.69)
 }
 // Sample a seaward normal. Avoid putting floating structures on another
 // island or on a pier, even when the shoreline is concave.
 function offshore(count,range,build){
    const placed=[];
    for(let j=0;j<260&&placed.length<count;j++){
       const p=city.ring[Math.floor(rand()*(city.ring.length-1))],a=j*2.39996;
       const x=p[0]+range*Math.cos(a),z=p[1]+range*Math.sin(a);
       if(Math.max(Math.abs(x),Math.abs(z))>local3.L*.5-3||local3.coastD(x,z)<range*.72)continue;
       if(city.piers.some(row=>legs(row).some(([a,b])=>lineGap(x,z,a,b)<3.3))||placed.some(q=>Math.hypot(q[0]-x,q[1]-z)<4.5))continue;
       placed.push([x,z]);build(x,z)
    }
 }
 if(resorts.has(i.id))offshore(5,3.6,(x,z)=>shelter(x,.67,z,true));
 if([48,62,40].includes(i.id))offshore(3,8.3,(x,z)=>{
    if(!local3.places.some(o=>o.type==='cage'))local3.places.push({p:[x,z],type:'cage',name:'Keramba apung · ilustrasi'});
    for(const s of [-1,0,1]){
       m.box(x+1.39*s,.18,z,.131,.147,2.95,wood);m.box(x,.18,z+s*1.37,2.91,.15,.143,wood);
       for(const t of [-1,1]){
          m.rod([x+1.39*s,.019,z+1.36*t],[x+1.39*s,.29,z+1.36*t],.156,0x2483a8);
          m.box(x+1.39*s,.446,z+1.36*t,.049,.69,.049,cream);
          for(let j=-6;j<=6;j++)m.box(x+j*.215,-.29,z+1.36*t,.023,.94,.025,0x204847)
       }
    }
 });
 if(i.settled||resorts.has(i.id)){
    for(const p of city.ring){
       const [x,z]=p.map((q,k)=>lerp(q,city.mid[k],.074)),y=height(x,z);
       if(y<.15||y>1.23||city.nearRoad(x,z).some(([a,b])=>lineGap(x,z,a,b)<1.15)||blocks.some(o=>Math.hypot(o.p[0]-x,o.p[1]-z)<2.1))continue;
       shelter(x,y+.15,z,false);break
    }
 }
 // Revetments near developed shoreline. They are inferred from land use.
 for(const [a,b] of legs(city.ring)){
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.55);
    for(let k=0;k<n;k++){
       const x=lerp(a[0],b[0],k/n),z=lerp(a[1],b[1],k/n);
       if(local3.zoneAt(x,z)!=='residential')continue;
       m.ball(x,.07,z,.38,.26+rand()*.2,.38,rand()<.5?0x847e70:0x625f57,5,3)
    }
 }
 if(m.idx.length)landscape.push(m.mesh('FOLIAGE',T.DoubleSide));
 return monument
}

function plantCoast(i,city){
 const random=prng(1071*i.id),sets=[[],[],[]];
 for(const [type,row] of islandDetail[i.id]?.zones||[]){
    if(type!=='mangrove')continue;
    const b=bounds(row.map(islandMetres));
    for(let j=0;j<180&&sets[0].length<115;j++){
       const x=b.x+random()*b.w,z=b.z+random()*b.h;
       if(local3.zoneAt(x,z)==='mangrove'&&local3.ground(x,z)>-3.3)sets[0].push([x,Math.max(-.61,local3.ground(x,z)),z])
    }
 }
 for(let j=0;j<180;j++){
    const p=city.ring[Math.floor(random()*(city.ring.length-1))],a=j*2.39996,r=.6+3.2*random();
    const x=p[0]+Math.cos(a)*r,z=p[1]+Math.sin(a)*r,h=local3.ground(x,z);
    if(h<.2||blockedLand(x,z,.39)||deckHeight(x,z)>0||city.nearRoad(x,z).some(([a,b])=>lineGap(x,z,a,b)<.53))continue;
    const type=h>.68&&random()<.38?1:2;
    if(type===1)local3.trunks.push([x,z]);
    sets[type].push([x,h-.09,z])
 }
 const dummy=new T.Object3D();
 for(const [type,positions] of sets.entries()){
    if(!positions.length)continue;
    const m=new Form();
    if(type===0){
       for(let j=0;j<7;j++){
          const a=TAU*j/7,k=[.48*Math.cos(a),.64,.48*Math.sin(a)];
          m.rod([0,1.1,0],k,.062,0x604933,.046,4);
          m.rod(k,[k[0]*1.29,-1.22,k[2]*1.29],.047,0x735337,.036,4)
       }
       m.rod([0,.4,0],[0,1.72,0],.112,0x5d4632,.067);
       for(let j=0;j<4;j++)m.ball(.354*Math.sin(j*2.4),1.59+j*.14,.356*Math.cos(j*2.4),.69,.55,.68,j%2?0x337648:0x456f32,7,4)
    }else if(type===1){
       m.rod([0,-.22,0],[0,3.54,0],.081,0x805842,.036);
       for(let j=0;j<4;j++)m.ball(.14*Math.sin(j*2.4),1.61+j*.57,0,1.31-.22*j,.46,1.27-.21*j,j%2?0x598135:0x44773a,8,4)
    }else{
       for(let j=0;j<4;j++)m.ball(.26*Math.sin(j*2.4),.19+.05*j,.21*Math.cos(j*2.4),.3,.3,.35,j%2?0x89a038:0x527b30,6,4)
    }
    const mesh=new T.InstancedMesh(m.geometry(),solidMaterial('FOLIAGE',T.DoubleSide),positions.length);
    positions.forEach((p,k)=>{
       dummy.position.fromArray(p);dummy.scale.setScalar(.66+random()*.64);
       dummy.rotation.y=random()*TAU;dummy.updateMatrix();mesh.setMatrixAt(k,dummy.matrix)
    });
    world.add(mesh);landscape.push(mesh)
 }
}
function jakartaHorizon(i){
 if(![17,73,85,93,95,103].includes(i.id))return;
 const m=new Form(),rand=prng(421);
 for(const shore of mainland){
    for(const q of shore.ring){
       const [lon,lat]=geo(...q);
       if(lon<106.73||lon>106.9||lat< -6.135||lat> -6.04||rand()>.116)continue;
       const [x,z]=metrical(i,q),h=4+rand()**3*23,w=2.7+rand()*5.3;
       if(Math.hypot(x,z)>2110)continue;
       m.box(x,h*.5-1,z,w,h+2,w,rand()<.6?0x537083:0x7b9098);
       m.box(x,h+.55,z,w*.64,1.12,w*.64,0x718598);
       m.finish=-2;
       for(let j=0;j<3;j++)m.box(x,h*(.4+.21*j),z-w*.51,w*.76,.48,.062,0xf6b666);
       m.finish=0
    }
 }
 if(m.idx.length)landscape.push(m.mesh('FOLIAGE',T.DoubleSide))
}
