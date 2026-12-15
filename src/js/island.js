// Decode only the active island. One map kilometre = UNIT scene units.
const islandMetres=([x,z])=>[x*UNIT/1000,z*UNIT/1000];
const legs=line=>line.slice(1).map((p,k)=>[line[k],p]);
const resorts=new Set([7,58,84,92,96,103,106]);
const historic={17:'Reruntuhan Onrust',73:'Benteng Martello',85:'Reruntuhan Cipir / Kahyangan',95:'Benteng Bidadari'};
function islandPOIs(i){
 const list=(islandDetail[i.id]?.poi||[]).map(([type,x,z,name])=>({type,p:islandMetres([x,z]),name}));
 const landmark=historic[i.id]||([30,39,48].includes(i.id)?featureNames[i.id]:null);
 if(landmark)list.push({type:'landmark',p:metrical(i,[i.x,i.z]),name:landmark,illustrative:true});
 if(resorts.has(i.id))list.push({type:'villa',p:metrical(i,jettyPoints[i.id]?project(...jettyPoints[i.id]):i.ring[0]),name:'Vila panggung',illustrative:true});
 return list
}
function roadIndex(roads){
 const cells=new Map(),key=(x,z)=>x*65536+z;
 for(const segment of roads){
    const [a,b]=segment;
    for(let x=Math.floor((Math.min(a[0],b[0])-2)/4);x<=Math.floor((Math.max(a[0],b[0])+2)/4);x++)
    for(let z=Math.floor((Math.min(a[1],b[1])-2)/4);z<=Math.floor((Math.max(a[1],b[1])+2)/4);z++){
      const k=key(x,z);if(!cells.has(k))cells.set(k,[]);
      cells.get(k).push(segment)
    }
 }
 const empty=[];
 return (x,z)=>cells.get(key(Math.floor(x/4),Math.floor(z/4)))||empty
}
function mappedStreets(data,roads,spine,from,step){
 roads.length=spine.length=0;
 for(const row of data.roads){
   const pts=row.map(islandMetres);
   for(const [a,b] of legs(pts))roads.push([a,b,.42])
 }
 // Resample the connected main route for smooth walking, lights and NPCs.
 const push=p=>{
    const [u,v]=from(...p);spine.push({u,v,k:spine.length,w:5})
 };
 const pts=data.main.map(islandMetres);
 push(pts[0]);
 for(const [a,b] of legs(pts)){
   const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/step);
   for(let j=1;j<=n;j++)push([lerp(a[0],b[0],j/n),lerp(a[1],b[1],j/n)])
 }
}
function mappedHomes(encoded,nearRoad){
 if(!encoded)return [];
 const bytes=Uint8Array.from(atob(encoded),v=>v.charCodeAt(0));
 const raw=new DataView(bytes.buffer),out=[];
 for(let k=0;k<bytes.length;k+=7){
   const p=islandMetres([raw.getInt16(k,true),raw.getInt16(k+2,true)]),[x,z]=p;
   const angle=bytes[k+6]*Math.PI/255,c=Math.cos(angle),s=Math.sin(angle);
   const w=clamp(bytes[k+4]*UNIT/4000,.28,1.43),l=clamp(bytes[k+5]*UNIT/4000,.29,1.45);
   let front=1,dist=Infinity;
   for(const [a,b] of nearRoad(x,z)){
     const d=lineGap(x,z,a,b);
     if(d<dist){dist=d;front=((a[1]+b[1]-2*z)*c-(a[0]+b[0]-2*x)*s)<0?-1:1}
   }
   if(dist<Math.min(w,l)*.72+.16)continue;
   out.push({p,w,l,c,s,front,mapped:true})
 }
 return out
}
function coastalZones(i){
 const zones=(islandDetail[i.id]?.zones||[]).map(([type,row])=>{
   const ring=row.map(islandMetres);
   return {type,ring,box:bounds(ring)}
 });
 return (x,z)=>{
    for(const zone of zones){
      if(touches(zone.box,x,z,0)&&inRing(x,z,zone.ring))return zone.type
    }
    return ''
 }
}
function releaseIsland(){
 clearGarden();tidyGroup(local3?.people);
 if(local3?.boardTex){local3.boardTex.dispose();U.jettyLetter.value=null}
 for(const obj of landscape)tidyGroup(obj);
 landscape=[];field3?.tex.dispose();field3=null;U.beach.value=null;
 coastCasters=null;lastSun.set(0,-2,0);
 local3=null;reef=null;palms=null;globeIndex=0
}
// Preview uses the sailing mesh and a small shoreline field. No streets,
// detailed buildings, people, dive garden or pier textures on the overview.
function previewIsland(i,side,span){
 const b=i.box;
 field3=localField(b.mx,b.mz,side,256);
 U.beach.value=field3.tex;U.fieldSide.value=side*UNIT;
 local3={span,preview:true,town:streetPlan(i),coastD:(x,z)=>field3.distance(b.mx+x/UNIT,b.mz+z/UNIT)*UNIT};
 const mesh=seaIsland(i,1);
 mesh.position.set(-b.mx*NAV,0,-b.mz*NAV);
 world.add(mesh);landscape.push(mesh);
 camPresets[0][2]=[0,.6,0];camPresets[2][2]=[0,.52,0];
 frameIsland();controls.target.fromArray(camPresets[0][2]);view.position.fromArray(camPresets[0][1]);
 controls.update();view.lookAt(controls.target);
 sail.position.set(0,0,b.h*UNIT*.5+6);sail.scale.setScalar(clamp(span/130,.24,.64));
 dirty=mirrorNeeded=true
}
