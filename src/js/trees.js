// Palm silhouettes on the headlands give the ridges a sense of scale.
function plantPalms(sites){
  const trees=new Batch();
  function palm(x,y,z,height,lean,offset){
    const sway=height*lean,swayZ=height*(random()-.6)*.31;
    const trunk=[.16,.113,.071],crownBark=[.22,.15,.085],nutCol=[.29,.34,.11];
    // Curved ringed trunk with root flare at base.
    for(let i=0;i<=10;i++){
      let t=i/10,flare=i<2?(1.45-i*.25):1,rad=(.039-.021*t)*height*flare;
      const col=i>8?crownBark:trunk;
      for(let j=0;j<=7;j++){
        let a=j*TAU/7;
        const n=trees.vertex(x+sway*(2*t-t*t)+Math.cos(a)*rad,y+height*t,z+swayZ*t+Math.sin(a)*rad,col,0);
        if(i*j)trees.quad(n-9,n-1,n,n-8);
      }
    }
    x+=sway;z+=swayZ;y+=height;
    // Cluster of coconuts tucked beneath the crownshaft.
    for(let k=0;k<5;k++){
      const a=offset+k*TAU/5,nx=x+Math.cos(a)*.11,ny=y-.11-(k%2)*.055,nz=z+Math.sin(a)*.11,nr=.065+.012*(k%2);
      const top=trees.vertex(nx,ny+nr,nz,nutCol,0),bot=trees.vertex(nx,ny-nr,nz,[.19,.24,.07],0);
      for(let j=0;j<5;j++){
        const b=j*TAU/5;
        trees.vertex(nx+Math.cos(b)*nr,ny,nz+Math.sin(b)*nr,nutCol,0);
      }
      for(let j=0;j<5;j++){
        const p=bot+1+j,q=bot+1+(j+1)%5;
        trees.idx.push(top,q,p,bot,p,q);
      }
    }
    // Layered 16-frond crown with V-folded rachis and serrated leaflet silhouette.
    for(let j=0;j<16;j++){
      const a=j*2.39996+offset,dx=Math.cos(a),dz=Math.sin(a);
      const young=j>11;
      const len=height*((young?.23:.31)+random()*.14);
      const sag=young?(.14-.04*(j-12)):(.76-.052*j);
      const tint=.66+random()*.38+(young?.14:0),leaf=[.096*tint,.172*tint,.034*tint],mid=[.145*tint,.195*tint,.045*tint];
      const bend=(random()-.5)*.28;
      function point(t,side,idx){
        const serrate=side?(1-.19*(idx%2)*smooth(.1,.85,t)):1;
        const width=side*.185*Math.sin(Math.PI*Math.pow(t,.76))*serrate*(.74+random()*.36);
        const u=t*(1-.17*Math.max(sag,0))+Math.abs(width)*.26,v=bend*t*t+width;
        const h=(t*.87-t*t*(.50+sag))-.86*Math.abs(width);
        return trees.vertex(x+len*(dx*u-dz*v),y+len*h,z+len*(dz*u+dx*v),side?leaf:mid,1);
      }
      for(let i=0;i<=12;i++){
        const t=i/12;
        let p=point(t,-1,i);point(t,0,i);point(t,1,i);
        if(i){trees.quad(p-3,p,p+1,p-2);trees.quad(p-2,p+1,p+2,p-1)}
      }
    }
  }
  for(const [x,y,z] of sites)palm(x,y,z,2.54+random()*1.61,(random()-.5)*.61,random()*6.28);
  return trees.mesh('PALM',T.DoubleSide)
}
