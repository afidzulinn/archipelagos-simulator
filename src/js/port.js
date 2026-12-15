// Kiosks and painted motorboats in the local coordinate frame of each pier.
function harbor(deck,placeName,gate){
 const {a,c,s}=deck;
 const point=(u,v)=>[a[0]+c*u-s*v,a[1]+s*u+c*v];
 const kit=new Batch(),shutter=[.032,.188,.226],cream=[.86,.81,.68],yellow=[1.,.517,.077],red=[.79,.054,.026];
 const pt=(x,y,z)=>{const r=point(x-2.01+gate,z);return [r[0],y,r[1]]};
 const ctx=document.createElement('canvas');ctx.width=1024;ctx.height=256;
 const g=ctx.getContext('2d');g.fillStyle='#064654';g.fillRect(0,0,1024,256);
 g.strokeStyle='#b7deda';g.lineWidth=5;g.strokeRect(14,14,996,228);g.textAlign='center';
 g.fillStyle='#ffca77';g.font='bold 32px Arial';g.fillText('S E L A M A T   D A T A N G   D I',512,77);
 g.fillStyle='white';g.font='bold 108px Arial';g.fillText(placeName.toUpperCase(),512,192,918);
 const tex=new T.CanvasTexture(ctx);tex.anisotropy=4;U.jettyLetter.value=local3.boardTex=tex;
 const segment=(A,B,C,D,col)=>{const start=kit.pts.length/3;for(const p of [A,B,C,D])kit.vertex(...p,col,0);kit.quad(start,start+1,start+2,start+3)};
 for(const side of [-1,1]){
    const f=2.01+.072*side,v=kit.pts.length/3;
    for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]])kit.vertex(...pt(f,1.998+y*.54,side*(.5-x)*2.16),cream,-4,0,x,y);
    kit.quad(v,v+1,v+2,v+3);
 }
 for(const y of [1.998,2.538])segment(pt(1.938,y,1.08),pt(1.938,y,-1.08),pt(2.082,y,-1.08),pt(2.082,y,1.08),shutter);
 for(const z of [-1.08,1.08])segment(pt(1.938,1.998,z),pt(1.938,2.538,z),pt(2.082,2.538,z),pt(2.082,1.998,z),shutter);
 const board=kit.mesh('FOLIAGE',T.DoubleSide);landscape.push(board);
 local3.skiffs=[];
 for(const side of [-1,1]){
    const [X,Z]=point(Math.max(1.9,deck.L*.7),side<0?-1.76:1.94);
    if(local3.ground(X,Z)>-.075)continue;
    const hull=new Batch(),baseColor=side>0?[.013,.263,.597]:[.01,.337,.267];
    const face=(p,q,r,w,col)=>{
       const o=hull.pts.length/3;for(const v of [p,q,r,w])hull.vertex(...v,col,0);hull.quad(o,o+1,o+2,o+3)
    };
    const cuboid=(x,y,z,w,h,d,color)=>{
       let prev;
       for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1],[-1,-1]]){
         const v=[[x+w*a,y,z+d*b],[x+w*a,y+h,z+d*b]];
         if(prev)face(...prev,v[1],v[0],color);
         prev=v
       }
       face([x-w,y+h,z-d],[x-w,y+h,z+d],[x+w,y+h,z+d],[x+w,y+h,z-d],color)
    };
    const stations=[[-1.57,.013,.255],[-1.22,.331,.101],[-.71,.44,.024],[.77,.437,.0],[1.37,.355,.058]];
    for(let j=1;j<stations.length;j++){
       const slot=(k,h,z)=>[stations[k][0]*(.975+.076*h),h+stations[k][2],z*stations[k][1]*(.88+h*.41)];
       for(const sign of [-1,1]){
         for(const [h1,h2,color] of [[-.21,.043,baseColor],[.043,.137,cream],[.137,.192,red],[.192,.278,baseColor],[.278,.306,yellow]])
           face(slot(j-1,h1,sign),slot(j,h1,sign),slot(j,h2,sign),slot(j-1,h2,sign),color);
         face(slot(j-1,.31,sign),slot(j,.31,sign),slot(j,.275,sign*.83),slot(j-1,.275,sign*.83),cream)
       }
       face(slot(j-1,.182,-1),slot(j-1,.182,1),slot(j,.182,1),slot(j,.182,-1),[.224,.136,.084]);
       if(j===stations.length-1)face(slot(j,-.17,-1),slot(j,-.17,1),slot(j,.298,1),slot(j,.298,-1),baseColor);
    }
    for(const u of [-.76,-.35,.09,.53,.92])cuboid(u,.21,0,.089,.109,.369,cream);
    for(const u of [-.68,.33,1.04])for(const z of [-.319,.319])cuboid(u,.212,z,.019,.766,.019,cream);
    cuboid(.176,.93,0,.992,.084,.436,side>0?baseColor:red);
    cuboid(.176,1.015,0,.962,.02,.4,cream);
    cuboid(1.456,.01,0,.13,.486,.132,[.029,.053,.077]);
    cuboid(1.455,.425,0,.149,.064,.136,red);
    cuboid(.855,.97,.164,.014,.684,.014,cream);
    for(const j of [0,1])cuboid(1.043,1.36+.117*j,.164,.178,.12,.01,j?red:cream);
    // Side rubber fenders, steering console, and safety buoy on moored skiffs.
    for(const s of [-1,1])for(const u of [-.55,.45])cuboid(u,.16,s*.46,.07,.11,.05,[.04,.05,.06]);
    cuboid(-.74,.38,0,.09,.24,.16,cream);
    cuboid(.15,.46,.36,.12,.12,.04,yellow);
    const obj=hull.mesh('BOAT',T.DoubleSide);
    obj.position.set(X,0,Z);obj.rotation.y=-Math.atan2(s,c)+side*.069;obj.scale.setScalar(side>0?.975:.821);
    landscape.push(obj);local3.skiffs.push(obj);
 }
}
function rockBoats(){
 if(!local3.skiffs)return;
 for(const b of local3.skiffs){
   const {x,z}=b.position;
   b.position.y=surface(x,z,clock)*.69;
   b.rotation.x=.052*Math.sin(clock*1.74+x)*U.waveSize.value;
   b.rotation.z=.046*Math.sin(clock*1.22+z)*U.waveSize.value;
 }
}
