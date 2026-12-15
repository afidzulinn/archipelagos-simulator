// Lightweight passenger launches. Positions are in chart kilometres, hull
// dimensions are exaggerated to match the player's speedboat.
function ojekModel(){
 const m=new Form(),paint=0x057b83,trim=0xfbb849,wood=0x91533b,ivory=0xf5eddb;
 const frames=[[-3.19,.035,.61],[-2.48,.62,.29],[-1.71,.81,.16],[1.68,.84,.097],[2.52,.66,.14]];
 for(const s of [-1,1]){
    const point=(k,h)=>[s*frames[k][1]*(.86+.31*h),h+frames[k][2],frames[k][0]];
    for(let k=1;k<frames.length;k++){
       for(const [lo,hi,col] of [[-.51,.06,wood],[.06,.27,paint],[.27,.34,trim],[.34,.47,ivory],[.47,.53,0xbc4736]])
          m.face(point(k-1,lo),point(k-1,hi),point(k,hi),point(k,lo),col)
    }
    for(let j=-2;j<=2;j++){
       m.box(.665*s,1.12,j*.846,.061,1.02,.056,wood);
       m.box(.67*s,.87,j*.846,.043,.08,.85,paint)
    }
    m.box(.4*s,1.69,0,.83,.12,3.93,paint);
    m.box(.81*s,1.67,0,.08,.149,3.91,ivory)
 }
 m.box(0,.49,.12,1.32,.12,4.58,wood);
 for(let j=-1;j<=2;j++){
    m.box(0,.67,j*.73,1.28,.127,.25,ivory);
    const x=j%2?.31:-.31;
    m.ball(x,1.01,j*.73,.183,.257,.12,j%2?0xcf6327:0x285269);
    m.ball(x,1.34,j*.73,.125,.15,.118,0x9d5d3f)
 }
 m.box(0,.21,2.51,1.24,.87,.08,paint);
 m.box(0,1.84,0,.54,.18,3.95,trim);
 // Cabin windshield, roof lifebuoy, side fenders, and bow/stern lamps.
 m.face([-.62,1.14,-1.72],[.62,1.14,-1.72],[.58,1.62,-1.44],[-.58,1.62,-1.44],0x274c5e);
 m.wheel(0,1.96,-.65,.22,.058,0xf26330,14,'y');
 for(const s of [-1,1])for(const z of [-.9,.7])m.ball(.82*s,.44,z,.09,.14,.14,0x1a2229,6,4);
 m.ball(0,1.94,-1.92,.06,.06,.06,0xfff0b2,6,4);
 m.rod([0,1.77,1.29],[0,2.69,1.29],.027,ivory);
 for(let k=0;k<2;k++)m.box(0,2.41+k*.168,1.575,.029,.17,.56,k?0xe94936:ivory);
 return m.geometry()
}
function updateTraffic(c,dt){
 const chart=oceanChart;
 if(!chart.traffic){
    chart.traffic=new T.InstancedMesh(ojekModel(),solidMaterial('BOAT',T.DoubleSide),4);
    chart.traffic.frustumCulled=false;
    chart.traffic.instanceMatrix.setUsage(T.DynamicDrawUsage);
    chart.scene.add(chart.traffic);chart.lanes=[];chart.rand=prng(382+chosen.id);
    chart.dummy=new T.Object3D()
 }
 const {dummy,traffic,lanes,rand}=chart;
 // Limit searches to one vessel per frame and only on spawn or arrival.
 let count=0,searched=false;
 for(let j=0;j<4;j++){
    let a=lanes[j];
    if(a&&Math.hypot(a.x-c.east,a.z-c.south)>2.45)a=lanes[j]=null;
    if(!a&&!searched){
       searched=true;
       const order=isles.slice().sort((u,v)=>Math.hypot(u.x-c.east,u.z-c.south)-Math.hypot(v.x-c.east,v.z-c.south));
       for(let k=0;k<10;k++){
          const dir=c.dir+(rand()-.5)*(k<6?1.08:TAU),r=.37+rand()*1.07;
          const x=c.east+r*Math.sin(dir),z=c.south-r*Math.cos(dir);
          if(!clearSea(x,z,.072))continue;
          const goal=order[(j+1)%4],heading=compassOf(x,z,[goal.x,goal.z]);
          a=lanes[j]={x,z,dir:heading,goal,rate:.023+rand()*.018};break
       }
    }
    if(!a)continue;
    const distance=Math.hypot(c.east-a.x,c.south-a.z);
    const heading=distance<.117?compassOf(c.east,c.south,[a.x,a.z]):compassOf(a.x,a.z,[a.goal.x,a.goal.z]);
    a.dir+=clamp(deltaAngle(heading-a.dir),-dt,dt);
    const x=a.x+dt*Math.sin(a.dir)*a.rate,z=a.z-dt*Math.cos(a.dir)*a.rate;
    if(clearSea(x,z,.049)){a.x=x;a.z=z}
    else{
       const id=a.goal.id;
       a.goal=isles.reduce((p,q)=>q.id!==id&&(p.id===id||Math.hypot(q.x-x,q.z-z)<Math.hypot(p.x-x,p.z-z))?q:p);
       a.dir+=Math.PI
    }
    const u=a.x*NAV,v=a.z*NAV;
    rigPosition(dummy,u,surface(u,v,clock)*.62,v,-a.dir,.047*Math.sin(clock*1.8+j),.06*Math.cos(clock*1.68+j));
    dummy.scale.setScalar(.79+.096*j);dummy.updateMatrix();traffic.setMatrixAt(count++,dummy.matrix)
 }
 traffic.count=count;traffic.instanceMatrix.needsUpdate=true
}
