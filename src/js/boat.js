function sailingBoat(){
  const m=new Batch();
  const cream=[.812,.774,.641],white=[1.,.97,.84],blue=[.01,.03,.048],wood=[.21,.083,.033],rope=[.074,.066,.045],rust=[.69,.131,.029];
  function plate(a,b,c,d,tint){
    m.quad(...[a,b,c,d].map(([x,y,z])=>m.vertex(x,y,z,tint,0.)))
  }
  function line(a,b,r,col){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),dir=B.clone().sub(A).normalize();
    const x=new T.Vector3(0,0,1).cross(dir);
    if(x.length()<.01)x.set(1,0,0);
    x.normalize().multiplyScalar(r);
    const y=dir.clone().cross(x);
    for(let j=0;j<=5;j++){
      const v=j*2*Math.PI/5,off=x.clone().multiplyScalar(Math.cos(v)).addScaledVector(y,Math.sin(v));
      let p=m.vertex(...off.clone().add(A).toArray(),col,0);
      m.vertex(...off.clone().add(B).toArray(),col,0);
      if(j)m.quad(p-2,p-1,p+1,p);
    }
  }
  function width(t){return 1.18*(.79+.32*Math.sin(t*3.47)-.694*t**3)}
  function hull(t,y,s){return [-3.61+t*7.82+y*.34,y+.218*(2*t-1)**2,s*width(t)*(.81+y*.26)]}
  for(let k=0;k<26;k++){
     const a=k/26,b=(k+1)/26;
     for(const s of [-1,1]){
       for(const [low,high,tint] of [[-.51,.18,blue],[.18,.58,cream],[.58,.656,blue],[.656,.72,wood]]){
          plate(hull(a,low,s),hull(b,low,s),hull(b,high,s),hull(a,high,s),tint)
       }
     }
     plate(hull(a,.72,-1),hull(b,.72,-1),hull(b,.72,1),hull(a,.72,1),wood)
  }
  plate(hull(0,-.41,-1),hull(0,-.41,1),hull(0,.72,1),hull(0,.72,-1),cream)
  for(const s of [-1,1]){
    plate([-2.19,.77,s*.73],[1.65,.77,s*.73],[1.38,1.23,s*.56],[-1.88,1.23,s*.56],white)
    for(let k=0;k<4;k++){
      const x=k*.822-1.86;
      plate([x,.93,s*.70],[x+.61,.93,s*.70],[x+.58,1.134,s*.636],[x+.064,1.134,s*.636],blue)
    }
  }
  plate([-1.88,1.23,.58],[1.38,1.23,.58],[1.38,1.23,-.58],[-1.88,1.23,-.58],white)
  // Deck hatch, helm pedestal, and perimeter lifeline stanchions.
  plate([1.95,.76,-.34],[2.65,.76,-.34],[2.65,.84,.34],[1.95,.84,.34],wood);
  line([-2.65,.72,0],[-2.65,1.26,0],.042,wood);
  line([-2.65,1.26,-.26],[-2.65,1.26,.26],.018,rope);
  for(const s of [-1,1]){
    for(const x of [-2.4,-.5,1.4,3.1])line([x,.72,s*.78],[x,1.12,s*.78],.014,white);
    line([-2.4,1.08,s*.78],[3.1,1.08,s*.78],.009,white);
  }
  line([.20,.74,0],[.20,10.09,0],.052,rope)
  line([.20,1.68,0],[-3.54,1.42,.61],.049,wood)
  line([.20,9.94,0],[4.43,.93,0],.014,rope)
  line([.20,9.94,0],[-3.41,.86,0],.011,rope)
  line([.20,9.94,0],[.24,.86,1.13],.012,rope)
  line([.20,6.38,-.64],[.20,6.38,.64],.024,rope)
  line([-3.4,.91,.0],[-3.61,1.91,0],.021,rope)
  plate([-3.51,1.9,0],[-4.25,1.86,.13],[-4.20,1.51,.17],[-3.55,1.56,0],rust);
  function sail(x0,y0,x1,y1,tx,ty,z,color){
    for(let j=0;j<=18;j++)for(let i=0;i<=12;i++){
      const u=i/12,v=j/18,r=(1-v),k=Math.sin(Math.PI*u)*r**.7;
      const x=lerp(lerp(x0,x1,u),tx,v)+Math.sin(v*Math.PI)*.227*u*Math.sign(x1-x0);
      const y=lerp(lerp(y0,y1,u),ty,v)-.14*k;
      const p=m.vertex(x,y,r*z*u+k*.70,color,1,0,u,v);
      if(i*j)m.quad(p-14,p-1,p,p-13)
    }
  }
  sail(.074,1.80,-3.62,1.51,.065,9.75,.63,cream);
  sail(.74,1.45,4.30,1.05,.36,9.52,.03,white);
  const b=m.mesh('BOAT',T.DoubleSide);
  b.position.set(18,0,-64);b.rotation.y=-.29;return b;
}
// Small, time-varying V silhouettes. Wings pivot about the body in 3D.
function seabirds(){
  const flock=new Batch(),spec=[];
  for(let i=0;i<8;i++){
    const x=random()*23-10,y=6+random()*6.7,z=-64+random()*12;
    spec.push([x,y,z,random()*4]);
    for(const s of [-1,1]){
      const p=flock.vertex(0,0,0,[.4,.4,.48]);
      for(let j=1;j<5;j++)flock.vertex(0,0,0,[.46,.45,.5]);
      flock.idx.push(p,p+1,p+3,p+1,p+2,p+3,p+2,p+4,p+3)
    }
  }
  const birds=flock.mesh('GULL',T.DoubleSide);birds.frustumCulled=false;
  const a=birds.geometry.attributes.position;
  return t=>{
    let k=0;
    for(const [x,y,z,offset] of spec){
      const cx=x+12*Math.sin(t*.072+offset*.32)-5,cy=y+.65*Math.sin(t*.6+offset*3),cz=z+3*Math.cos(t*.12);
      const h=.115+.26*Math.sin(5*t+offset*3.1)*smooth(.01,.58,Math.cos(t*.94+offset));
      for(const s of [-1,1]){
        a.setXYZ(k++,cx,cy-.051,cz-.16);a.setXYZ(k++,cx,cy+.08,cz+.16);
        a.setXYZ(k++,cx+s*.34,cy+h*.8+.048,cz+.115);a.setXYZ(k++,cx+s*.31,cy+h*.8-.059,cz-.099);
        a.setXYZ(k++,cx+s*.78,cy+h-.17,cz-.078);
      }
    }
    a.needsUpdate=true
  }
}
