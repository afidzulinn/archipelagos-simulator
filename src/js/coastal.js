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
      // Mosque with stepped veranda, colonnade, reflective arched windows, octagonal drum, and glowing minaret.
      m.box(x,y-.12,z,2.14,.28,2.12,stone);
      m.box(x,y+.38,z,1.82,1.53,1.57,cream);
      m.box(x,y+1.16,z,2.04,.16,1.76,jade);
      m.box(x,y+.96,z+.96,1.86,.10,.46,jade);
      for(let j=-1;j<=1;j++)m.rod([x+j*.74,y+.02,z+1.08],[x+j*.74,y+.96,z+1.08],.052,cream,.046,8);
      m.finish=-1;
      for(const sign of [-1,1])for(let j=-1;j<=1;j++){
         m.box(x+j*.52,y+.44,z+sign*.793,.255,.54,.036,0x19505a);
         m.ball(x+j*.52,y+.70,z+sign*.793,.128,.134,.018,0x19505a,8,4)
      }
      m.finish=0;
      m.rod([x,y+1.22,z],[x,y+1.44,z],.72,cream,.68,8);
      m.ball(x,y+1.44,z,.66,.74,.66,jade,16,10);
      m.rod([x,y+2.14,z],[x,y+2.48,z],.054,bronze,.01,8);
      m.ball(x,y+2.32,z,.074,.08,.074,bronze,8,6);
      const u=x+.92,v=z-.64;
      m.rod([u,y-.37,v],[u,y+2.62,v],.195,cream,.115,10);
      for(const h of [1.65,2.24,2.54])m.rod([u,y+h,v],[u,y+h+.078,v],.215,bronze,.21,10);
      m.finish=-2;m.box(u,y+2.39,v,.14,.16,.14,0xffe09c);m.finish=0;
      m.ball(u,y+2.64,v,.182,.274,.182,jade,12,8);
      m.rod([u,y+2.88,v],[u,y+3.08,v],.024,bronze,.006,6);
      reserve(p,1.08,.96)
   }else if(type==='turtle'){
      m.box(x,y-.15,z,2.72,.54,1.82,stone);
      m.box(x,y+.14,z,2.76,.05,1.86,cream);
      for(const j of [-1,1])for(const k of [-1,1]){
         const u=x+.63*j,v=z+.395*k;
         m.box(u,y+.132,v,1.12,.055,.66,0x1ea6a3);
         m.ball(u,y+.168,v,.136,.042,.156,0x54743e,9,5);
         m.ball(u,y+.172,v+.17,.042,.037,.052,0x91a268,7,4);
         for(const sign of [-1,1])m.ball(u+.128*sign,y+.164,v+.044,.101,.017,.038,0x77895d,6,4)
      }
      for(const j of [-1,1])for(const k of [-1,1])m.box(x+j*1.26,y+.60,z+k*.81,.06,1.22,.06,wood);
      for(const k of [-1,1])m.box(x,y+1.16,z+k*.81,2.62,.06,.06,wood);
      m.box(x,y+1.24,z,2.90,.07,2.04,0x1c6669);
      m.box(x,y+1.31,z,2.94,.04,.16,bronze);
      reserve(p,1.38,.94)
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
    const deckW=cottage?2.05:1.62,deckL=cottage?1.98:1.48;
    for(const s of [-1,1])for(const t of [-1,1])m.box(x+(deckW*.40)*s,y-.22,z+(deckL*.38)*t,.082,2.52,.082,wood);
    m.box(x,y,z,deckW,.12,deckL,wood);
    if(cottage){
       m.box(x,y+.54,z-.22,1.42,1.04,1.12,cream);
       m.box(x,y+.47,z+.35,.40,.86,.038,0x29565c);
       m.finish=-1;
       for(const s of [-1,1])m.box(x+s*.72,y+.61,z-.18,.034,.48,.52,0x29565c);
       m.box(x+.42,y+.58,z+.35,.32,.46,.034,0x29565c);
       m.finish=0;
       // Deck railings, water-access ladder, two sun loungers, and warm terrace lantern.
       for(const s of [-1,1]){
          m.box(x+s*(deckW*.48),y+.34,z+.05,.04,.04,deckL*.92,wood);
          m.box(x+s*(deckW*.48),y+.18,z+.05,.03,.28,.03,wood);
          m.box(x+s*.42,y+.14,z+.66,.34,.06,.52,0xd8c39b);
       }
       for(const r of [0,1,2])m.box(x-.64,y-.14-r*.22,z+deckL*.50,.28,.035,.04,wood);
       for(const s of [-1,1])m.box(x-.64+s*.13,y-.28,z+deckL*.50,.035,.84,.035,wood);
       m.finish=-2;m.box(x-.24,y+.88,z+.38,.07,.09,.07,0xffd78a);m.finish=0;
    }else{
       m.box(x,y+.22,z-.42,1.32,.18,.28,0xbc8749);
       for(const s of [-1,1])m.box(x+s*.54,y+.22,z+.08,.22,.16,.84,0xbc8749);
    }
    m.rod([x,y+1.02,z-(cottage?.18:0)],[x,y+1.76,z-(cottage?.18:0)],cottage?1.52:1.42,0xb15c32,.045,4);
    m.rod([x,y+1.72,z-(cottage?.18:0)],[x,y+1.90,z-(cottage?.18:0)],.098,bronze,.027,6);
    if(cottage&&!local3.places.some(o=>o.type==='villa'))local3.places.push({p:[x,z],type:'villa',name:'Vila panggung · ilustrasi'});
    reserve([x,z],deckW*.48,deckL*.48)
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
          m.rod([x+1.39*s,.019,z+1.36*t],[x+1.39*s,.29,z+1.36*t],.162,0x2483a8,.162,10);
          m.box(x+1.39*s,.446,z+1.36*t,.049,.69,.049,cream);
          for(let j=-6;j<=6;j++)m.box(x+j*.215,-.29,z+1.36*t,.023,.94,.025,0x204847)
       }
    }
    // Guard shed at corner of the floating fish farm.
    m.box(x+1.05,.24,z+1.02,.76,.08,.76,wood);
    for(const s of [-1,1])for(const t of [-1,1])m.box(x+1.05+s*.32,.68,z+1.02+t*.32,.04,.84,.04,wood);
    m.box(x+1.05,1.12,z+1.02,.92,.06,.92,0x1c6669);
    m.finish=-2;m.box(x+1.05,1.02,z+1.02,.06,.06,.06,0xffd78a);m.finish=0;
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
       // Stilt-rooted Rhizophora mangrove with secondary prop roots and layered foliage.
       for(let j=0;j<9;j++){
          const a=TAU*j/9,c=Math.cos(a),s=Math.sin(a),k=[.46*c,.58+.16*(j%2),.46*s];
          m.rod([0,1.08,0],k,.058,0x5a432f,.042,5);
          m.rod(k,[k[0]*1.38,-1.24,k[2]*1.38],.043,0x6e4e34,.032,5);
          if(j%2===0)m.rod([k[0]*.85,.28,k[2]*.85],[k[0]*1.62,-1.18,k[2]*1.62],.028,0x674931,.022,4);
       }
       m.rod([0,.35,0],[0,1.76,0],.115,0x58422f,.064,6);
       for(let j=0;j<3;j++){
          const a=j*TAU/3+.4;
          m.rod([0,1.42,0],[.52*Math.cos(a),1.92,.52*Math.sin(a)],.048,0x5b4531,.028,5);
       }
       m.finish=1;
       for(let j=0;j<7;j++){
          const a=j*2.4,rad=j?(.46+.12*(j%2)):0;
          m.ball(rad*Math.sin(a),1.62+(j?((j%3)*.19):.42),rad*Math.cos(a),.62-(j%2)*.08,.44,.60-(j%2)*.06,[0x2c6e42,0x3c7538,0x498134][j%3],8,5);
       }
       m.finish=0;
    }else if(type===1){
       // Tiered coastal sea almond (Ketapang) with horizontal radiating limbs.
       m.rod([0,-.24,0],[0,3.62,0],.11,0x76513d,.042,7);
       for(let j=0;j<4;j++){
          const y=1.55+j*.56,span=1.34-.20*j;
          for(let b=0;b<3;b++){
             const a=b*TAU/3+j*1.1;
             m.rod([0,y-.14,0],[Math.cos(a)*span*.68,y+.04,Math.sin(a)*span*.68],.034,0x704c38,.018,4);
          }
          m.finish=1;
          m.ball(.12*Math.sin(j*2.4),y+.14,.12*Math.cos(j*2.4),span,.34,span*.96,j%2?0x4f7c33:0x3c6f38,9,5);
          m.ball(-.22*Math.cos(j*2.1),y+.26,.22*Math.sin(j*2.1),span*.66,.26,span*.66,0x5e8b38,7,4);
          m.finish=0;
       }
    }else{
       // Coastal pandanus / sea lettuce rosette blades.
       m.finish=1;
       for(let j=0;j<10;j++){
          const a=j*TAU/10+.25,c=Math.cos(a),s=Math.sin(a),len=.48+.16*(j%3);
          const col=[0x799834,0x4b772d,0x648b31][j%3];
          m.rod([0,.04,0],[c*len*.55,.28+.08*(j%2),s*len*.55],.075,col,.055,4);
          m.rod([c*len*.55,.28+.08*(j%2),s*len*.55],[c*len,.14,s*len],.055,col,.012,4);
       }
       m.ball(0,.26,0,.22,.18,.22,0x85a33b,7,4);
       m.finish=0;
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
