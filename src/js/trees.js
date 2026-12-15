// Palm silhouettes on the headlands give the ridges a sense of scale.
function plantPalms(sites){
  const trees=new Batch();
  function palm(x,y,z,height,lean,offset){
    const sway=height*lean,swayZ=height*(random()-.6)*.31;
    const trunk=[.16,.113,.071];
    for(let i=0;i<=8;i++){
      let t=i/8,rad=(.037-.021*t)*height;
      for(let j=0;j<=6;j++){
        let a=j*Math.PI/3;
        const n=trees.vertex(x+sway*(2*t-t*t)+Math.cos(a)*rad,y+height*t,z+swayZ*t+Math.sin(a)*rad,trunk,0);
        if(i*j)trees.quad(n-8,n-1,n,n-7);
      }
    }
    x+=sway;z+=swayZ;y+=height;
    for(let j=0;j<14;j++){
      const a=j*2.39996+offset,dx=Math.cos(a),dz=Math.sin(a);
      const len=height*(.28+random()*.145);
      const sag=.72-.059*j;
      const tint=.68+random()*.42,leaf=[.102*tint,.167*tint,.037*tint];
      const bend=(random()-.5)*.26;
      function point(t,side){
        const width=side*.167*Math.sin(Math.PI*Math.pow(t,.79))*(.68+random()*.48);
        const u=t*(1-.17*Math.max(sag,0))+Math.abs(width)*.27,v=bend*t*t+width;
        const h=(t*.85-t*t*(.51+sag))-.78*Math.abs(width);
        return trees.vertex(x+len*(dx*u-dz*v),y+len*h,z+len*(dz*u+dx*v),leaf,1);
      }
      for(let i=0;i<=10;i++){
        const t=i*.1;
        let p=point(t,-1);point(t,0);point(t,1);
        if(i){trees.quad(p-3,p,p+1,p-2);trees.quad(p-2,p+1,p+2,p-1)}
      }
    }
  }
  for(const [x,y,z] of sites)palm(x,y,z,2.54+random()*1.61,(random()-.5)*.61,random()*6.28);
  return trees.mesh('PALM',T.DoubleSide)
}
