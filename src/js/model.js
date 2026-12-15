// Shared vertex-colour meshes. All parts of a figure stay in one draw call.
const swatches=new Map();
function pigment(v){
 if(Array.isArray(v))return v;
 if(!swatches.has(v))swatches.set(v,new T.Color(v).toArray());
 return swatches.get(v)
}
class Form extends Batch{
 constructor(){super();this.joint=0;this.finish=0}
 pt(p,color){return this.vertex(...p,pigment(color),this.finish,this.joint)}
 face(a,b,c,d,t){
   const i=this.pt(a,t);this.pt(b,t);this.pt(c,t);
   if(d){this.pt(d,t);this.quad(i,i+1,i+2,i+3)}else this.idx.push(i,i+1,i+2)
 }
 box(x,y,z,w,h,l,t){
   const a=w*.5,b=h*.5,c=l*.5;
   const u=[[x-a,y-b,z-c],[x-a,y-b,z+c],[x+a,y-b,z+c],[x+a,y-b,z-c]],v=u.map(p=>[p[0],p[1]+h,p[2]]);
   for(let j=0;j<4;j++){const k=(j+1)%4;this.face(u[j],v[j],v[k],u[k],t)}
   this.face(...v,t);this.face(...u.reverse(),t)
 }
 rings(rows,n,point,color){
   const b=this.pts.length/3;
   for(let i=0;i<rows;i++)for(let j=0;j<n;j++){
     const a=j*TAU/n,c=Math.cos(a),s=Math.sin(a);
     this.pt(point(i,c,s),typeof color==='function'?color(i,c,s):color);
     if(i){const f=b+i*n+j,k=b+i*n+(j+1)%n;this.quad(f-n,k-n,k,f)}
   }
 }
 ball(x,y,z,w,h,l,t,n=9,m=6){
   this.rings(m+1,n,(i,c,s)=>{
     const a=(i/m-.5)*Math.PI,r=Math.cos(a);
     return [x+w*r*c,y+h*Math.sin(a),z-l*r*s]
   },t)
 }
 rod(a,b,r,t,q=r,n=6){
   const dir=v3(...b).sub(v3(...a)).normalize();
   const u=dir.clone().cross(Math.abs(dir.y)>.89?v3(1,0,0):v3(0,1,0)).normalize(),v=dir.clone().cross(u);
   this.rings(2,n,(i,c,s)=>(i?b:a).map((e,k)=>e+(i?q:r)*(c*u.getComponent(k)+s*v.getComponent(k))),t)
 }
 section(rows,t,n=16){
   this.rings(rows.length,n,(i,c,s)=>{
      const [z,y,w,h,x=0]=rows[i];return [x+c*w,y+s*h,z]
   },t)
 }
 wheel(x,y,z,R,r,t,n=20,axis='x'){
   this.rings(n+1,5,(i,c,s)=>{
     const a=(R+r*c)*Math.sin(TAU*i/n),b=(R+r*c)*Math.cos(TAU*i/n);
     return axis==='y'?[x+b,y+r*s,z+a]:axis==='z'?[x+b,y+a,z+r*s]:[x+r*s,y+a,z+b]
   },t)
 }
 make(kind='BOAT'){return new T.Mesh(this.geometry(),solidMaterial(kind,T.DoubleSide))}
}
const actualTime=()=>performance.now()*.001;
const deltaAngle=x=>Math.atan2(Math.sin(x),Math.cos(x));
function rigPosition(m,x,y,z,ry,rx=0,rz=0){
 m.position.set(x,y,z);m.rotation.set(rx,ry,rz,'YXZ')
}
function toggleClass(name,val){
 if(document.body.classList.contains(name)!==!!val)document.body.classList.toggle(name,!!val)
}
function say(id,msg){const el=$(id);if(el.textContent!==msg)el.textContent=msg}
function tidyGroup(group){
 if(!group)return;
 group.removeFromParent();
 group.traverse(o=>{if(o.geometry&&!o.userData.shared)o.geometry.dispose();if(o.isInstancedMesh)o.dispose()})
}
