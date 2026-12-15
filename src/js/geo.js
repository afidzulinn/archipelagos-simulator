// Project geographic longitude/latitude into a local kilometre grid. Distances
// use WGS84 positions on a mean-radius sphere, independent of the map projection.
const project=(lon,lat)=>[(lon-106.61)*110.77,-(lat+5.66)*110.59];
const geo=(x,z)=>[106.61+x/110.77,-5.66-z/110.59];
const bathyMeta=geoExtra.bathy;
const bathyGrid=Uint8Array.from(atob(bathyMeta.data),c=>c.charCodeAt(0));
function bathyAt(lon,lat){
  const [w,s,e,n]=bathyMeta.box,gw=bathyMeta.w,gh=bathyMeta.h;
  const fx=clamp((lon-w)/(e-w)*(gw-1),0,gw-1.001),fy=clamp((n-lat)/(n-s)*(gh-1),0,gh-1.001);
  const i=fx|0,j=fy|0,k=i+j*gw;
  return lerp(lerp(bathyGrid[k],bathyGrid[k+1],fx-i),lerp(bathyGrid[k+gw],bathyGrid[k+gw+1],fx-i),fy-j)*bathyMeta.step;
}
const ang=Math.PI/180;
function kilometres(a,b){
  const f=Math.sin(ang*(a.lat-b.lat)*.5)**2+Math.cos(ang*a.lat)*Math.cos(ang*b.lat)*Math.sin(ang*(a.lon-b.lon)*.5)**2;
  return 12742.0176*Math.asin(Math.min(1,Math.sqrt(f)))
}
const place=i=>i.name?'Pulau '+i.name:'Daratan '+String(i.id).padStart(3,'0');
const localNum=(v,n=1)=>Number(v).toFixed(n).replace('.',',');
const km=v=>v<1?Math.round(v*1000)+' m':localNum(v)+' km';
const refPort={name:'Kali Adem',port:true,id:-1,lat:-6.1047,lon:106.7715};
function bounds(a){
  let x=Math.min(...a.map(p=>p[0])),z=Math.min(...a.map(p=>p[1])),r=Math.max(...a.map(p=>p[0])),b=Math.max(...a.map(p=>p[1]));
  return {x,z,r,b,mx:(x+r)/2,mz:(z+b)/2,w:r-x,h:b-z}
}
const isles=source.map(i=>{
  const ring=i.poly.map(p=>project(...p)),box=bounds(ring),[x,z]=project(i.lon,i.lat);
  return {...i,x,z,box,ring,distance:kilometres(i,refPort)}
});
const mainland=shorelines.map(r=>{const ring=r.map(v=>project(...v));return {ring,box:bounds(ring)}});
[refPort.x,refPort.z]=project(refPort.lon,refPort.lat);
const getIsle=id=>id===-1?refPort:isles[id-1];
const shapes=[...isles,...mainland];
let chosen=getIsle(48),atlasMode=true,inPreview=true,showLabels=true;
function touches(b,x,z,half){
  return b.x<=x+half&&b.r>=x-half&&b.z<=z+half&&b.b>=z-half
}
function localField(cx,cz,side,n){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   const unit=side/n,H=n/2;
   ctx.fillStyle='#fff';
   for(const s of shapes){
      if(!touches(s.box,cx,cz,side*.5))continue;
      ctx.beginPath();
      for(const p of s.ring)ctx.lineTo(H+(p[0]-cx)/unit,H+(p[1]-cz)/unit);
      ctx.closePath();ctx.fill()
   }
   const data=ctx.getImageData(0,0,n,n).data;
   let mask=new Uint8Array(n*n);
   for(let i=0;i<mask.length;i++)mask[i]=data[i*4+3]>103?1:0;
   const sdf=edt(mask,n,n);
   for(let i=0;i<sdf.length;i++){
      sdf[i]*=unit;
      mask[i]=Math.round(128+Math.sign(sdf[i])*127*Math.min(1,Math.sqrt(Math.abs(sdf[i])/side)));
   }
   const tex=new T.DataTexture(mask,n,n,T.RedFormat);
   tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
   function distance(x,z){
     const u=clamp(H+(x-cx)/unit-.5,0,n-1.01),v=clamp(H+(z-cz)/unit-.5,0,n-1.01);
     const i=u|0,j=v|0,k=i+j*n;
     return lerp(lerp(sdf[k],sdf[k+1],u-i),lerp(sdf[k+n],sdf[k+n+1],u-i),v-j)
   }
   return {cx,cz,side,tex,distance}
}
