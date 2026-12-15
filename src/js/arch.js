// Local architecture and boardwalks are schematic. XZ are local scene units.
function groundMesh(xs,zs,mesh){
 const pts=mesh.pts;
 const locate=(a,x)=>{let l=0,r=a.length-1;while(r-l>1){const k=(r+l)>>1;if(x<a[k])r=k;else l=k}return l};
 return (x,z)=>{
   if(x<xs[0]||x>xs.at(-1)||z<zs[0]||z>zs.at(-1))return -18;
   const i=locate(xs,x),j=locate(zs,z),u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j]);
   const n=xs.length*3,k=(i+j*xs.length)*3+1;
   return u+v<1?pts[k]*(1-u-v)+pts[k+3]*u+pts[k+n]*v:pts[k+n+3]*(u+v-1)+pts[k+3]*(1-v)+pts[k+n]*(1-u)
 }
}
function lineGap(x,z,a,b){
 const u=b[0]-a[0],v=b[1]-a[1],p=clamp(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1),0,1);
 return Math.hypot(x-a[0]-p*u,z-a[1]-p*v)
}
function landDetails(d,city){
 const shell=new Batch(),tiles=new Map(),rnd=prng(d.id*5711),height=local3.ground;
 let m=shell;
 // Doors, windows and awnings are not needed in a distant panorama.
 // Batch them spatially, keeping the roofs and walls in the shadow pass.
 function facade(x,z){
    if(city.homes.length<80)return shell;
    const key=Math.floor(x/38)*65536+Math.floor(z/38);
    if(!tiles.has(key))tiles.set(key,new Batch());
    return tiles.get(key)
 }
 const blocks=[],decks=[],lots=[],pathways=[];
 const rock=[.4,.39,.344],white=[.81,.78,.68],wood=[.32,.15,.061],ocean=[.022,.21,.26],slate=[.023,.061,.079],ink=[.033,.048,.05];
 const roofs=[[.46,.094,.037],[.58,.17,.076],[.14,.235,.28],[.64,.58,.45],[.048,.197,.231],[.31,.07,.024]];
 const walls=[[.73,.621,.482],[.545,.725,.652],[.792,.735,.574],[.275,.578,.65],[.775,.559,.343],[.628,.744,.79]];
 function face(a,b,c,e,t,code=0,light=0){
    const v=m.vertex(...a,t,code,1+light);for(const p of [b,c,e])m.vertex(...p,t,code,1+light);m.quad(v,v+1,v+2,v+3)
 }
 function box(o,u,v,w,l,b,h,t,cs=city.c,sn=city.s,tag=0,light=0){
    const p=(a,y,z)=>[o[0]+cs*a-sn*z,y,o[1]+sn*a+cs*z];
    const a=[p(u-w,b,v-l),p(u-w,b,v+l),p(u+w,b,v+l),p(u+w,b,v-l)],q=a.map(z=>[z[0],z[1]+h,z[2]]);
    for(let j=0;j<4;j++){const k=(j+1)%4;face(a[j],a[k],q[k],q[j],t,tag)}
    face(q[0],q[1],q[2],q[3],t,tag,light)
 }
 function pole(x,z,lo,hi,r,col,top=r,N=7){
    for(let j=0;j<N;j++){
       const p=(a,y,w)=>[x+Math.cos(a*TAU/N)*w,y,z+Math.sin(a*TAU/N)*w];
       face(p(j,lo,r),p(j,hi,top),p(j+1,hi,top),p(j+1,lo,r),col)
    }
 }
 const lamps=[];
 function pool(x,z){
    let r2=4;
    for(const p of lamps)r2=Math.min(r2,(x-p[0])**2+(z-p[1])**2);
    return (1-r2*.25)**2
 }
 const road=(a,b,w)=>{
   const v=b[1]-a[1],u=b[0]-a[0],L=Math.hypot(u,v);if(L<.01)return;
   const n=Math.ceil(L/.43),r=w*.5/L;
   let A,B;
   for(let j=0;j<=n;j++){
      const x=a[0]+j*u/n,z=a[1]+j*v/n;
      const pt=f=>[x-f*v*r,height(x-f*v*r,z+f*u*r)+.028,z+f*u*r],P=pt(1),Q=pt(-1);
      if(j&&P[1]>.02&&Q[1]>.02)face(A,P,Q,B,j%2?[.46,.412,.331]:[.49,.445,.374],.36,pool(x,z));
      A=P;B=Q
   }
   pathways.push([a,b,w])
 };
 let civic=null;
 local3.shops=[];
 const mainStalls=city.homes.map((slot,i)=>{
    const [x,z]=slot.p,dx=-(slot.s??city.s)*slot.front,dz=(slot.c??city.c)*slot.front;
    const v=slot.l+.531;
    const lane=city.nearRoad(x,z).some(([a,b])=>lineGap(x+dx*v,z+dz*v,a,b)<.65);
    return {id:i,rank:Math.hypot(x-city.center[0],z-city.center[1])+(lane?0:105),ok:i>1&&!slot.civic&&height(x,z)>.31&&height(x+dx*v,z+dz*v)>.22}
 }).filter(o=>o.ok).sort((a,b)=>a.rank-b.rank).reduce((chosen,o)=>{
    const p=city.homes[o.id].p;
    if(d.settled&&chosen.length<5&&chosen.every(v=>Math.hypot(v.p[0]-p[0],v.p[1]-p[1])>12))chosen.push({id:o.id,p});
    return chosen
 },[]);
 for(let j=0;j<city.homes.length;j++){
    const {p,w,l,front:f,c=city.c,s=city.s}=city.homes[j],x=p[0],z=p[1];
    const y=height(x,z);if(y<.2)continue;
    const e=city.homes[j].civic||d.id===48&&j===0,base=y+.043,H=e?1.52:.877+.131*rnd()+(d.settled&&rnd()<.061?.57:0);
    const tone=walls[Math.floor(rnd()*walls.length)],red=e?roofs[1]:roofs[j%roofs.length];
    const add=(u,v,a,b,k,h,color,t=0)=>box(p,u,v,a,b,k,h,color,c,s,t);
    const pt=(u,dy,v)=>[x+c*u-s*v,base+dy,z+s*u+c*v];
    const fill=(u,v,a,b,h,k,col,code=0)=>face(pt(u-a,h,v),pt(u+a,h,v),pt(u+a,k,v),pt(u-a,k,v),col,code);
    add(0,0,w+.017,l+.018,base-.61,.674,rock);
    add(0,0,w,l,base+.05,H-.05,e?white:tone,.2);
    const fine=facade(x,z);
    for(const side of [1,-1]){
       m=fine;
       const zf=l*side;
       fill(0,zf+side*.009,w,0,.04,.137,ocean);
       // 3D door frame, transom vent, and recessed reflective window with sill & sun hood.
       add(-w*.36,zf+side*.016,.132,.018,base+.05,.52,wood);
       fill(-w*.36,zf+side*.027,.086,0,.239,.49,slate,-1);
       fill(-w*.36,zf+side*.026,.115,0,.58,.645,slate);
       add(w*.35,zf+side*.024,w*.30,.028,base+.195,.032,white);
       add(w*.35,zf+side*.030,w*.31,.045,base+.54,.026,ocean);
       fill(w*.35,zf+side*.012,w*.276,0,.217,.535,white);
       for(let k of [-1,1])fill(w*(.35+k*.117),zf+side*.018,w*.102,0,.248,.506,slate,-1);
       const X=w*side*1.01;
       for(let n=0;n<(H>1?2:1);n++){
          const h=.237+n*.55;
          face(pt(X,h,-l*.357),pt(X,h,l*.357),pt(X,h+.266,l*.357),pt(X,h+.266,-l*.357),slate,-1);
       }
       m=shell;
       const y1=H-.024,top=H+.32;
       const t=(u,h,v)=>pt(u,h,v*side);
       face(t(-w-.1,y1,l+.11),t(w+.1,y1,l+.11),t(w*.78,top,0),t(-w*.78,top,0),red,.54);
       face(pt((w+.1)*side,y1,l+.11),pt((w+.1)*side,y1,-l-.11),pt(w*.78*side,top,.002),pt(w*.78*side,top,.0),red,.54);
       fill(0,(l+.111)*side,w+.10,0,y1-.035,y1+.013,white);
       if(side>0)add(0,0,w*.79,.036,base+top-.012,.042,white)
    }
    m=fine;
    const activeShop=mainStalls.some(a=>a.id===j);
    const retail=activeShop||d.settled&&!e&&j%(d.id===1?8:15)===4;
    if(e){
      for(const sign of [-1,1]){
         const v=(l+.018)*sign;
         fill(0,v,w*.86,0,.86,1.32,ocean);
         for(let j=-2;j<=2;j++)fill(w*.321*j,v+.005*sign,w*.126,0,.904,1.273,slate,-1);
         add(0,v,w+.061,.114,base+.775,.066,white)
      }
    }
    if(retail){
       if(activeShop){
          const dx=-s*f,dz=c*f;
          local3.shops.push({p:[x+dx*l,z+dz*l],dx,dz,base,w,index:j});
       }
       const stripe=(j%3)?[.769,.087,.023]:[.01,.392,.401],counter=(l+.129)*f;
       add(0,counter,w*.9,.099,base-.12,.44,wood);
       add(0,counter,w*.95,.117,base+.318,.035,white);
       for(let n=0;n<9;n++){
          const left=(n*2/9-1)*w,right=left+w*2/9,paint=n%2?white:stripe;
          const h=(l+.344)*f;
          face(pt(left,.81,l*f),pt(right,.81,l*f),pt(right,.776,h),pt(left,.776,h),paint);
          fill((left+right)/2,h,w/9,0,.71,.776,paint);
          const bottle=([ocean,[.86,.39,.033],white,[.46,.08,.044]])[(j+n)%4];
          if(!activeShop||Math.abs(n-4)>1)add((n-4)*w*.178,counter,.027,.036,base+.353,.075+n%3*.018,bottle)
       }
       for(const side of [-1,1])add(w*.876*side,(l+.176)*f,.018,.018,base-.11,.84,white)
    }else if(rnd()<.61){
       const v=(l+.12)*f;
       add(0,v,w*.91,.11,base+.715,.039,rnd()>.57?ocean:wood);
       add(0,v,w*.88,.145,base-.147,.194,rock);
       add(-w*.32,v+.157*f,.177,.094,base-.15,.161,white);
       // Porch wooden bench on residential terraces.
       add(w*.34,v+.02*f,w*.24,.065,base+.17,.03,wood);
       add(w*.34,v+.02*f,w*.22,.05,base+.05,.12,wood);
       for(const side of [1,-1])add(w*.79*side,v+.07*f,.021,.021,base-.19,.93,white)
    }
    m=shell;
    if(e||j===1&&d.settled){
       const q=pt(-w*.7,H+.04,l*.62);pole(q[0],q[2],base+H,base+H+.98,.017,white);
       for(let n=0;n<2;n++)box([q[0],q[2]],.19,0,.19,.009,base+H+.72+n*.126,.126,n?[.89,.019,.018]:white,1,0);
       if(e&&d.id===48)civic=p
    }
    blocks.push({p,c,s,w:w+.038,l:l+.038});lots.push(p)
 }
 if(d.settled){
    let prev=null;
    const side=(d.id%2?1:-1);
    for(const sp of city.spine){
       if(sp.k%5!==0)continue;
       const p=city.to(sp.u,sp.v+side*.369),h=height(...p);
       if(h<.32||blocks.some(a=>Math.hypot(a.p[0]-p[0],a.p[1]-p[1])<.59))continue;
       pole(p[0],p[1],h-.154,h+2.024,.032,[.257,.254,.225],.021,6);
       box(p,0,-.129*side,.021,.143,h+1.815,.028,slate);
       box(p,0,-.272*side,.047,.104,h+1.785,.068,slate);
       box(p,0,-.272*side,.045,.092,h+1.759,.027,[.985,.866,.684],city.c,city.s,-2);
       if(prev&&Math.hypot(p[0]-prev[0],p[1]-prev[1])<12.5){
          let A;
          for(let m=0;m<=8;m++){
             const t=m/8,x=lerp(prev[0],p[0],t),z=lerp(prev[1],p[1],t),y=lerp(prev[2],h,t)+1.987-.175*Math.sin(t*Math.PI);
             const B=[x,y,z];if(m)face(A,B,[x,y+.012,z],[A[0],A[1]+.012,A[2]],ink);
             A=B
          }
       }
       lamps.push(p);prev=[...p,h];blocks.push({p,w:.04,l:.04})
    }
 }
 for(const [a,b,w] of city.roads)road(a,b,w);
 function dock(row,w,bridge=false){
    const parts=legs(row),length=parts.reduce((n,[a,b])=>n+Math.hypot(b[0]-a[0],b[1]-a[1]),0);
    const arch=bridge&&(d.id===1||d.id===94);
    let start=0;
    for(const [a,b] of parts){
       const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;
       const c=(b[0]-a[0])/L,s=(b[1]-a[1])/L,offset=start;
       const steps=Math.ceil(L/.40),t=L/steps;
       const h=u=>arch?.84+2.25*Math.pow(Math.sin((offset+u)/length*Math.PI),9):.84;
       for(let j=0;j<steps;j++){
          const v=(j+.5)*t,y=h(v),stone=bridge&&!arch;
          const post=Math.min(Math.floor((steps-1)/12),Math.round(j/12))*12;
          const light=Math.exp(-((j-post)**2)*.091);
          box(a,v,0,t*.51,w,stone?-1:y-.126,stone?1+y:.126,stone?rock:j%2?[.54,.335,.167]:[.483,.287,.15],c,s,0,light);
          for(const side of [-1,1]){
             if(j%3===0){
                const X=a[0]+v*c-side*w*s,Z=a[1]+v*s+side*w*c;
                pole(X,Z,stone?y:Math.min(-.46,height(X,Z)-.16),y+.39,.046,white,.034,5);
                if(j%12===0&&side===(Math.floor(j/12)%2?1:-1)){
                   pole(X,Z,y+.26,y+1.72,.029,slate,.022,5);
                   box([X,Z],0,0,.072,.072,y+1.65,.156,[.94,.78,.53],c,s,-2);
                   box([X,Z],0,0,.103,.103,y+1.806,.046,slate,c,s)
                }
             }
             if(bridge||j<steps*.75)box(a,v,side*w,t*.56,.026,y+.32,.045,arch?[.85,.147,.055]:white,c,s);
             if(arch)box(a,v,side*w,t*.56,.068,y-.24,.15,[.68,.085,.025],c,s);
             // Side stringer beam, iron mooring bollards, and rubber tire fenders on piers.
             if(!stone)box(a,v,side*(w-.04),t*.51,.035,y-.22,.10,wood,c,s);
             if(!bridge&&j>2&&j%6===0){
                const bx=a[0]+v*c-side*(w-.07)*s,bz=a[1]+v*s+side*(w-.07)*c;
                pole(bx,bz,y,y+.18,.038,slate,.045,6);
             }
             if(!bridge&&j>3&&j%4===2){
                box(a,v,side*(w+.055),.095,.042,y-.28,.22,ink,c,s);
             }
          }
       }
       decks.push({a,b,w,L,h,c,s,bridge});
       start+=L
    }
 }
 if(city.pier){
    for(const row of city.piers)dock(row,.478);
    const a=decks[0],gate=Math.min(2.01,a.L*.43);
    for(const side of [-1,1]){
       box(a.a,gate,side*.675,.061,.055,-.55,2.65,white,a.c,a.s);
       box(a.a,gate,side*.675,.084,.084,.51,.57,ocean,a.c,a.s);
       box(a.a,gate,side*.675,.083,.087,1.87,.13,ocean,a.c,a.s);
    }
    harbor(a,place(d),gate)
 }
 if(city.bridge)dock(city.bridge,d.id===40||d.id===61?.69:.46,true);
 let monument=localLandmarks(d,city,blocks);
 if([39,30,73].includes(d.id)){
    const p=city.center,[x,z]=p,y=height(x,z);
    monument=p;
    if(d.id===73){
       // Martello Fort (Kelor): double concentric brick ring, embrasures, and stone plinth.
       pole(x,z,y-.6,y+.08,1.72,rock,1.68,24);
       for(let j=0;j<48;j++){
          const a=TAU*j/48,c=Math.cos(a),s=Math.sin(a),tone=[.385+.1*rnd(),.118+.032*rnd(),.05+.022*rnd()];
          const gap=j%6===0;
          box(p,0,1.46,.119,.20,y-.64,gap?1.028:1.795,tone,c,s,.51);
          box(p,0,1.46,.119,.205,y+.86,.37+.12*rnd(),tone,c,s,.51);
          if(j%3!==0)box(p,0,1.46,.116,.223,y+1.211,.105+.088*rnd(),[.26,.081,.044],c,s,.51);
          box(p,0,1.46,.118,.232,y+.31,.051,[.21,.09,.057],c,s);
          if(j%2===0)box(p,0,1.04,.14,.14,y-.4,1.35,tone,c,s,.51);
          if(gap)box(p,0,1.46,.08,.18,y+.92,.26,ink,c,s);
       }
       blocks.push({p,w:1.58,l:1.58});
    }else{
       const H=d.id===39?5.65:6.7;
       pole(x,z,y-.35,y+H,.77,white,.347,18);
       for(let k=1;k<5;k++)pole(x,z,y+k*H/5,y+k*H/5+.083,.825-.081*k,slate,.83-.085*k,18);
       // Entrance door, vertical tower windows, observation gallery railing, and glowing lantern.
       box(p,0,.76,.19,.08,y-.05,.62,wood,1,0);
       for(let k=1;k<=4;k++){
          const r=lerp(.74,.39,k/5);
          box(p,0,r,.075,.04,y+k*H/5+.22,.22,slate,1,0,-1);
          box(p,0,-r,.075,.04,y+k*H/5+.22,.22,slate,1,0,-1);
       }
       pole(x,z,y+H,y+H+.145,.62,slate,.62,18);
       for(let j=0;j<12;j++){
          const a=j*TAU/12,rx=x+.58*Math.cos(a),rz=z+.58*Math.sin(a);
          pole(rx,rz,y+H+.14,y+H+.48,.018,white,.018,5);
       }
       pole(x,z,y+H+.45,y+H+.49,.59,white,.59,18);
       pole(x,z,y+H+.145,y+H+.68,.31,[1.,.80,.38],.31,14);
       box(p,0,0,.22,.22,y+H+.22,.36,[1.,.86,.52],1,0,-2);
       pole(x,z,y+H+.66,y+H+1.04,.46,[.447,.112,.052],.022,18);
       pole(x,z,y+H+1.02,y+H+1.26,.022,slate,.008,6);
       blocks.push({p,w:.66,l:.66})
    }
 }
 local3.town=city;local3.blocks=blocks;local3.lots=lots;local3.roads=pathways;local3.decks=decks;local3.monument=monument||civic;
 const detail=shell.mesh('FOLIAGE',T.DoubleSide);landscape.push(detail);local3.buildings=detail;
 local3.facades=[];
 for(const batch of tiles.values()){
    const tile=batch.mesh('FOLIAGE',T.DoubleSide);
    tile.visible=false;landscape.push(tile);local3.facades.push(tile)
 }
}
function updateFacades(){
 for(const tile of local3.facades||[]){
    const bounds=tile.geometry.boundingSphere;
    const distance=view.position.distanceTo(bounds.center)-bounds.radius;
    const visible=!trip?.sub&&distance<(detail?70:47)+(tile.visible?15:0);
    // Free GPU buffers on exit. Three.js reuploads the typed arrays on demand.
    if(!visible&&tile.visible)tile.geometry.dispose();
    tile.visible=visible
 }
}
function blockedLand(x,z,pad=.121){
 const t=local3.town;
 for(const o of local3.blocks){
   const u=x-o.p[0],v=z-o.p[1];if(Math.abs(u)>3||Math.abs(v)>3)continue;
   const c=o.c??t.c,s=o.s??t.s;
   if(Math.abs(u*c+v*s)<o.w+pad&&Math.abs(-u*s+v*c)<o.l+pad)return true
 }
 return false
}
function deckHeight(x,z){
 for(const d of local3.decks){
    const u=(x-d.a[0])*d.c+(z-d.a[1])*d.s;
    if(u>=-.08&&u<=d.L+.08&&Math.abs(-(x-d.a[0])*d.s+(z-d.a[1])*d.c)<d.w)return d.h(clamp(u,0,d.L))
 }
 return -18
}
