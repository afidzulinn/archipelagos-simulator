// Each visit is a new local coordinate frame centred on the selected footprint.
// Vertical relief, beaches, tree cover, structures and waves are illustrative.
const UNIT=128;
let field3,local3,landscape=[],rockList=[],shoreAim=0,globeIndex=0;
const floorY=(x,z)=>local3?local3.height(x,z):-1;
// Fit the coastline in the viewport using the actual lens and shoreline vertices.
// Keep the two water-level cameras anchored to the southern end.
function frameIsland(){
   const b=chosen.box, tan=Math.tan(view.fov*Math.PI/360);
   let limit=72;
   for(const [ix,angle] of [[0,[.25,.73,.91]],[2,[.0001,1.16,.105]]]){
      const axis=v3(...angle).normalize(),ux=v3(0,1,0).cross(axis).normalize(),uy=axis.clone().cross(ux);
      const center=v3(...camPresets[ix][2]);
      let d=20;
      for(const [x,z] of chosen.ring){
        const r=v3((x-b.mx)*UNIT,0,(z-b.mz)*UNIT);
        const back=r.dot(axis);
        d=Math.max(d,back+Math.max(Math.abs(r.dot(ux))/(tan*view.aspect*.76),Math.abs(r.dot(uy))/(tan*.67)));
      }
      d=Math.min(1810,d+3.4);
      camPresets[ix][1]=axis.multiplyScalar(d).add(center).toArray();limit=Math.max(limit,d*2.2);
   }
   controls.maxDistance=Math.min(limit,1860)
}
function loadIsland(preview=atlasMode){
   if(globeIndex===chosen.id&&!!local3.preview===preview)return;
   releaseIsland();globeIndex=chosen.id;
   const d=chosen,b=d.box;
   const size=Math.max(b.w,b.h),span=Math.max(13,size*UNIT);
   const data=islandDetail[d.id];
   let side=Math.max(.56,size*1.93);
   for(const line of [...(data?.pier||[]),data?.link||[]])for(const [x,z] of line)side=Math.max(side,.002*Math.max(Math.abs(x),Math.abs(z))+.045);
   if(preview){previewIsland(d,side,span);return}
   field3=localField(b.mx,b.mz,side,864);
   const L=side*UNIT,zoneAt=coastalZones(d);
   seed=17254+d.id*941;
   const maxBeach=Math.min(1.6,span*.064),width=Math.min(4,span/13);
   const coastD=(x,z)=>field3.distance(x/UNIT+b.mx,z/UNIT+b.mz)*UNIT;
   const city=streetPlan(d),deckLines=[...city.piers,city.bridge||[]].flatMap(legs);
   function height(x,z,zone=zoneAt(x,z)){
     if(Math.abs(x)>L*.5||Math.abs(z)>L*.5)return -10;
     const dist=coastD(x,z);
     const t=noise(x*.25+89,z*.25)*.095+.063*noise(x,z);
     if(dist>=0){
       const bat=bathyAt(...geo(x/UNIT+b.mx,z/UNIT+b.mz));
       const shelf=.135*dist+.018*Math.max(dist-8,0)**1.32;
       const batTarget=1.6+6.8*Math.log1p(bat*.14);
       const depth=lerp(shelf,Math.max(shelf,batTarget*smooth(1.5,14,dist)),smooth(2.5,22,dist));
       const bed=Math.max(-22,-depth+t+.47*fbm(x*.139,z*.139,3)*smooth(2,10,dist));
       if(zone==='mangrove')return Math.max(-.56+t,bed);
       if(zone==='reef')return Math.max(-3.4+1.3*t,bed);
       return zone==='beach'?bed*.74:bed;
     }
     // Some coastline polygons already include reclaimed deck surfaces.
     if(deckLines.some(([a,b])=>lineGap(x,z,a,b)<1.06))return Math.min(.54,-dist*.4)+t;
     if(zone==='beach')return Math.min(.62,-dist*.21)+t;
     return Math.min(1.16,-dist*.51)+t+(.34+.42*fbm(x*.111,z*.111,3))*smooth(1,4,-dist)
   }
   local3={height,coastD,L,span,zoneAt};
   U.beach.value=field3.tex;U.fieldSide.value=L;
   const terrain=new Batch(),objects=new Batch(),fringe=new Batch();
   // Refine the beach near the casting point without tessellating the full island.
   const tip=d.ring.reduce((p,q)=>p[1]>q[1]?p:q);
   function gridAt(center){
      const q=Array.from({length:221},(_,i)=>(i/220-.5)*L);
      if(L<168)return q;
      const a=center-16,b=center+16,n=72;
      const v=q.filter(k=>k<=a-.025||k>=b+.025);
      for(let k=0;k<=n;k++)v.push(lerp(a,b,k/n));
      return v.sort((x,z)=>x-z)
   }
   const xs=gridAt((tip[0]-b.mx)*UNIT),zs=gridAt((tip[1]-b.mz)*UNIT),n=xs.length-1;
   for(let j=0;j<zs.length;j++)for(let i=0;i<xs.length;i++){
     const x=xs[i],z=zs[j];
     const dist=coastD(x,z),zone=zoneAt(x,z),y=height(x,z,zone);
     const t=terrain.vertex(x,y,z,[+(zone==='beach'),+(zone==='mangrove'),+(zone==='reef')],1,dist);
     if(i&&j)terrain.quad(t-n-2,t-1,t,t-n-1)
   }
   local3.ground=groundMesh(xs,zs,terrain);
   landDetails(d,city);
   // Bring neighbouring coastlines into the same frame, without joining distant shores.
   for(const other of shapes){
      if(other===d||!touches(other.box,b.mx,b.mz,8))continue;
      const pts=other.ring.slice(0,-1).map(p=>new T.Vector2((p[0]-b.mx)*UNIT,(p[1]-b.mz)*UNIT));
      if(pts.length<3)continue;
      const tri=T.ShapeUtils.triangulateShape(pts,[]),off=fringe.pts.length/3;
      for(const p of pts)fringe.vertex(p.x,.82,p.y,[.055,.128,.044],1,0);
      for(const a of tri)fringe.idx.push(...a.map(i=>i+off));
      for(let j=0;j<pts.length;j++){
         const a=pts[j],q=pts[(j+1)%pts.length];
         const p=fringe.vertex(a.x,-1,a.y,[.28,.30,.13],1,0);
         fringe.vertex(a.x,.85+random()*.17,a.y,[.54,.41,.25],1,0);
         fringe.vertex(q.x,.85+random()*.17,q.y,[.53,.41,.25],1,0);
         fringe.vertex(q.x,-1,q.y,[.24,.23,.121],1,0);
         fringe.quad(p,p+1,p+2,p+3);
      }
   }
   // Multi-lobe organic canopies with vertical light gradient, batched into one mesh.
   function lobe(x,y,z,r,col){
     const hi=col.map(v=>v*1.16),lo=col.map(v=>v*.68);
     const top=objects.vertex(x,y+r*.86,z,hi);
     const h=6;
     for(let a=0;a<h;a++){
        const ang=a/h*TAU,w=r*(.86+random()*.28),cc=Math.cos(ang)*w,ss=Math.sin(ang)*w;
        objects.vertex(x+cc*.70,y+r*(.44+random()*.24),z+ss*.70,hi);
        objects.vertex(x+cc,y-r*(.18+random()*.12),z+ss,col);
        objects.vertex(x+cc*.58,y-r*1.18,z+ss*.62,lo);
     }
     for(let a=0;a<h;a++){
        const p=top+1+a*3,k=top+1+(a+1)%h*3;
        objects.idx.push(top,k,p);objects.quad(p,k,k+1,p+1);objects.quad(p+1,k+1,k+2,p+2)
     }
   }
   function crown(x,y,z,r,col){
     lobe(x,y,z,r,col);
     if(r>.55){
        const ang=random()*TAU;
        lobe(x+Math.cos(ang)*r*.52,y-r*.22,z+Math.sin(ang)*r*.52,r*.68,col.map(v=>v*.92));
        lobe(x-Math.cos(ang+.9)*r*.44,y+r*.18,z-Math.sin(ang+.9)*r*.44,r*.60,col.map(v=>v*1.08));
     }
   }
   const urban=d.settled;
   const colors=[[.41,.14,.073],[.51,.224,.104],[.74,.62,.43],[.36,.41,.39],[.087,.252,.289]];
   function roof(x,y,z,w,l){
     const c=colors[Math.floor(random()*colors.length)],h=.63+random()*.46,cc=[.65,.574,.417];
     const points=[[-w,0,-l],[-w,0,l],[w,0,l],[w,0,-l],[-w,h,-l],[-w,h,l],[w,h,l],[w,h,-l],[0,h+.36,-l*.58],[0,h+.36,l*.58]];
     const v=(p,k)=>objects.vertex(x+p[0],y+p[1],z+p[2],k,0);
     for(let i=0;i<4;i++){
        const j=(i+1)%4;objects.quad(...[i,j,j+4,i+4].map(k=>v(points[k],cc)))
     }
     if(Math.hypot(x-sx,z-sz)<23){
        const window=(cx,y0,y1,half)=>{
          const v0=objects.vertex(x+cx-half,y+y0,z+l+.0075,[.017,.047,.055],0);
          for(const [i,j] of [[half,y0],[half,y1],[-half,y1]])objects.vertex(x+cx+i,y+j,z+l+.0075,[.017,.047,.055],0);
          objects.quad(v0,v0+1,v0+2,v0+3);
        };
        window(-w*.38,.03,h*.75,w*.19);window(w*.35,h*.39,h*.72,w*.195);
     }
     for(const a of [[4,5,9,8],[5,6,9],[6,7,8,9],[7,4,8]]){
       const vs=a.map(k=>v(points[k],c));
       if(vs.length===3)objects.idx.push(...vs);else objects.quad(...vs)
     }
   }
   const clusters=[];local3.trunks=[];
   const south=tip;
   const sx=(south[0]-b.mx)*UNIT,sz=(south[1]-b.mz)*UNIT;
   const spacing=clamp(Math.sqrt(Math.max(1,d.ha)*163/1900),1.12,3.85);
   for(let z=-b.h*UNIT*.5;z<=b.h*UNIT*.5;z+=spacing){
     for(let x=-b.w*UNIT*.5;x<=b.w*UNIT*.5;x+=spacing){
       const dx=x+(random()-.5)*spacing*.62,dz=z+(random()-.5)*spacing*.62;
       const distance=-coastD(dx,dz),h=local3.ground(dx,dz);
       if(h<.14||city.clearRadius&&Math.hypot(dx-city.center[0],dz-city.center[1])<city.clearRadius+(d.id===73?1.6:5.2)||blockedLand(dx,dz,.30)||city.nearRoad(dx,dz).some(([a,b,w])=>lineGap(dx,dz,a,b)<w*.61+.16))continue;
       if(distance<maxBeach*.66||zoneAt(dx,dz)==='beach'||local3.decks.some(d=>lineGap(dx,dz,d.a,d.b)<2.15))continue;
       if(distance<3.2&&Math.hypot(dx-sx,dz-sz)<15){
          if(distance>1.4&&random()>.6)clusters.push([dx,h-.22,dz]);
          if(random()>.08)continue;
       }
       const m=noise(x*.069,z*.069);
       if(random()>(urban?.30:.104)){
          const k=.5+random()*.62+m*.14;
          const r=spacing*(.47+random()*.46)*(.78+.22*smooth(.4,3,distance));
          const base=h+1.46+r*1.27;
          if(random()<.15)crown(dx,h+.16,dz,Math.min(.34,r),[.11*k,.228*k,.051*k]);
          else{
             for(let n=0;n<5;n++){
                const a=TAU*n/5,b=TAU*(n+1)/5;
                const i=objects.pts.length/3;
                for(const [az,y,width] of [[a,h-.16,.073],[a,base,.046],[b,base,.046],[b,h-.16,.073]])objects.vertex(dx+width*Math.cos(az),y,dz+width*Math.sin(az),[.183,.105,.061],0);
                objects.quad(i,i+1,i+2,i+3)
             }
             local3.trunks.push([dx,dz]);
             crown(dx,base,dz,r,[.069*k,.175*k,.039*k])
          }
          if(distance<width*1.25&&random()<.54)clusters.push([dx,h-.26,dz]);
       }
     }
   }
   // On neighbouring islands, limit canopy triangles according to view distance.
   // Scanline intersections keep crowns on land in concave coves.
   let remaining=1320;
   for(const other of isles.slice().sort((a,c)=>Math.hypot(a.x-b.mx,a.z-b.mz)-Math.hypot(c.x-b.mx,c.z-b.mz))){
      if(other===d||!remaining)continue;
      const range=Math.hypot(other.x-b.mx,other.z-b.mz)*UNIT;
      if(range>Math.max(235,span*2.2))continue;
      const step=clamp(range*.018,2.5,6);
      const pts=other.ring.map(p=>[(p[0]-b.mx)*UNIT,(p[1]-b.mz)*UNIT]);
      for(let z=(other.box.z-b.mz)*UNIT+step*.52;z<(other.box.b-b.mz)*UNIT&&remaining;z+=step){
         const edge=[];
         for(let k=1;k<pts.length;k++){
            const [a,t]=pts[k-1],[c,m]=pts[k];
            if((z>t)!==(z>m))edge.push(a+(z-t)*(c-a)/(m-t));
         }
         edge.sort((a,b)=>a-b);
         for(let j=1;j<edge.length;j+=2){
            for(let x=edge[j-1]+step*.76;x<edge[j]-step*.6&&remaining;x+=step){
               const x1=x+(random()-.5)*step*.53,z1=z+(random()-.5)*step*.43;
               const y=Math.max(.8,height(x1,z1));
               if(other.settled&&random()<.44)roof(x1,y-.21,z1,step*.34,step*.39);
               else{
                  const k=.51+.68*random();
                  crown(x1,y+step*.31,z1,step*(.46+random()*.33),[.062*k,.167*k,.037*k])
               }
               remaining--;
            }
         }
      }
   }
   plantCoast(d,city);jakartaHorizon(d);
   const packed=terrain.mesh('FLOOR',T.DoubleSide);
   const things=objects.mesh('FOLIAGE',T.DoubleSide);
   const distant=fringe.mesh('FOLIAGE',T.DoubleSide);
   const palmSites=clusters.map(e=>({pt:e,v:random()+.9*smooth(0,15,Math.hypot(e[0]-sx,e[2]-sz))})).sort((a,b)=>a.v-b.v).slice(0,Math.min(48,Math.floor(span*.48))).map(a=>a.pt);
   local3.trunks.push(...palmSites.map(p=>[p[0],p[2]]));
   palms=plantPalms(palmSites);
   reef={mesh:things,floor:packed};landscape.push(packed,things,distant,palms);
   // Find the southern shore from the actual footprint, including concave islands.
   let site=null;
   for(const t of [0,.4,-.4,.74,-.74]){
      const x=sx+Math.sin(t)*9,z=sz+Math.cos(t)*9,dep=coastD(x,z);
      if(!site||site[2]<dep)site=[x,z,dep]
   }
   sail.position.set(site[0]+1.3,0,site[1]+3);
   sail.scale.setScalar(clamp(span/130,.24,.64));
   const farView=span;
   const head=[sx,0,sz+1.1];
   camPresets=[
      ['Panorama',[farView*.25,farView*.73,farView*.91],[0,.6,0]],
      ['Tepi pantai',[sx+4.7,2.4,sz+12.3],head],
      ['Dari atas',[.03,farView*1.16,farView*.105],[0,.52,0]],
      ['Laut lepas',[sx+1.3,1.76,sz+6.1],[sx+2,0,sz+14]]
   ];
   frameIsland();controls.minDistance=3.1;
   controls.target.fromArray(camPresets[0][2]);view.position.fromArray(camPresets[0][1]);view.lookAt(controls.target);
   controls.update();tween=null;dirty=mirrorNeeded=true;cameraMode=0;updateCam();
   $('isleHeading').textContent=place(chosen);
   islandsFish();
   sitePoints();spawnHumans();
}
