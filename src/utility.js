// Deterministic geometry. Terrain, the tide pool and the boat use real meshes
// so orbiting the camera also moves the silhouettes in the two offscreen passes.
let seed=9872631;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const lut=Float32Array.from({length:65536},()=>random()*2-1);
function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z);
  let a=x-i,b=z-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
  const k=i+j*283;
  return lerp(lerp(lut[k&65535],lut[(k+1)&65535],a),lerp(lut[(k+283)&65535],lut[(k+284)&65535],a),b);
}
function fbm(x,z,n=5,fall=.51){
  let v=0,a=.66;
  for(let j=0;j<n;j++){
    v+=a*noise(x,z);a*=fall;
    [x,z]=[x*1.73+z*1.117+1.5,z*1.73-x*1.117+6.2];
  }
  return v
}
class Batch{
  constructor(){this.pts=[];this.c=[];this.uv=[];this.info=[];this.idx=[]}
  vertex(x,y,z,col=[1,1,1],a=1,b=1,u=0,v=0){
    this.pts.push(x,y,z);this.c.push(...col);this.info.push(a,b);this.uv.push(u,v);
    return this.pts.length/3-1;
  }
  quad(a,b,c,d){this.idx.push(a,b,d,b,c,d)}
  geometry(){
    const g=new T.BufferGeometry();
    for(const [key,val,n] of [['position',this.pts,3],['tint',this.c,3],['uv',this.uv,2],['info',this.info,2]])g.setAttribute(key,new T.Float32BufferAttribute(val,n));
    g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingSphere();return g
  }
  mesh(kind,side=T.FrontSide){
    const m=new T.Mesh(this.geometry(),solidMaterial(kind,side));m.frustumCulled=true;world.add(m);return m
  }
}
