let mapRender,mapScene,mapCamera,mapU,mapContext,ink,mapActive=false,focusField=null,fineTimer=null,lastPreview=-99,clicked=null;
const mapState={x:0,z:0,k:8,minK:4,maxK:3200,show:true,freeze:false,classic:false,measure:false,pins:[],hover:null,line:true,grid:true,contours:true,depth:false,ports:false,landmarks:false,journey:true,fly:null,manual:false,labels:true};
let mapNeedsPaint=true,mapDevice=1,labelHits=[],navKeyboard=-1;
const mobileMap=()=>innerWidth<=700||innerHeight<=555,compact=()=>innerWidth<=700&&innerHeight>555;
const pxAt=(x,z)=>[(x-mapState.x)*mapState.k+innerWidth*.5,(z-mapState.z)*mapState.k+innerHeight*.5];
const worldAt=(u,v)=>[(u-innerWidth*.5)/mapState.k+mapState.x,(v-innerHeight*.5)/mapState.k+mapState.z];
function coords(x,z){
  const [lon,lat]=geo(x,z);return Math.abs(lat).toFixed(4)+'° LS  ·  '+lon.toFixed(4)+'° BT'
}
function mapSize(){
  const w=innerWidth,h=innerHeight,list=$('islandCard').getBoundingClientRect();
  const left=compact()?9:parseFloat(getComputedStyle(document.body).getPropertyValue('--padMap'))||38;
  const margin=compact()?10:(mobileMap()?245:($('finder').getBoundingClientRect().right+18));
  const top=compact()?144:mobileMap()?47:57;
  const base=compact()?h-(mapState.show?Math.max(163,list.height+58):49):h-(mobileMap()?37:w<1370?114:103);
  const side=compact()?12:mobileMap()?43:80;
  const span=Math.max(110,base-top);
  const k=Math.max(.6,Math.min(span/99.8,(w-margin-side-32)/56));
  const mx=(w+margin-side)*.5,my=top+span*.491;
  return {left,margin,base,top,side,mx,my,k}
}
function setMap(newX,newZ,newK){
  const s=mapState;
  s.k=clamp(newK,s.minK,s.maxK);s.x=clamp(newX,-Math.max(42,190/s.k),42);s.z=clamp(newZ,-58,54);
  mapNeedsPaint=true;mapActive=true
}
function jump(x,z,k,ms=515){
  const s=mapState;
  if(ms===0||matchMedia('(prefers-reduced-motion:reduce)').matches){
      s.fly=null;setMap(x,z,k);waitFine();
  }else s.fly={sx:s.x,sz:s.z,sk:s.k,x,z,k:clamp(k,s.minK,s.maxK),stamp:performance.now(),ms}
}
function homeMap(animate=true){
  const {mx,my,k}=mapSize();mapState.minK=k*.95;mapState.manual=false;
  jump(1.7-(mx-innerWidth*.5)/k,-.9-(my-innerHeight*.5)/k,k,animate?560:0)
}
function centreOn(i,k=null){
  const {mx,my,base,top,margin,side}=mapSize();
  const fit=clamp(Math.min((innerWidth-margin-side)*.66/i.box.w,(base-top)*.65/i.box.h),mapState.minK,Math.min(mapState.maxK,1480));
  const scale=k??fit;mapState.manual=true;
  jump((k?i.x:i.box.mx)-(mx-innerWidth*.5)/scale,(k?i.z:i.box.mz)-(my-innerHeight*.5)/scale,scale,650);
}
function zoomBy(f,atX,atY,animate=true){
  const s=mapState;const r=mapSize();const cx=atX??r.mx,cy=atY??r.my;
  const [x,z]=worldAt(cx,cy);const k=clamp(s.k*f,s.minK,s.maxK);s.manual=true;
  if(k<=s.minK*1.05&&f<1){homeMap(animate);return}
  jump(x-(cx-innerWidth*.5)/k,z-(cy-innerHeight*.5)/k,k,animate?200:0);
}
function resizeMap(first){
  const w=innerWidth,h=innerHeight;
  mapDevice=Math.min(devicePixelRatio||1,2.3);
  ink.width=Math.max(1,Math.round(w*mapDevice));ink.height=Math.max(1,Math.round(h*mapDevice));
  mapContext.setTransform(mapDevice,0,0,mapDevice,0,0);
  if(mapRender){
    const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2400000/(w*h)));
    mapRender.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
    mapU.res.value.set(mapRender.domElement.width,mapRender.domElement.height);
  }
  mapState.minK=mapSize().k*.95;
  if(first||!mapState.manual)homeMap(false);else setMap(mapState.x,mapState.z,mapState.k);
  waitFine();mapNeedsPaint=true;
}
function waitFine(){
  if(fineTimer)clearTimeout(fineTimer);
  if(!mapRender)return;
  fineTimer=setTimeout(()=>{
    const s=mapState;
    if(s.fly||!atlasMode)return;
    const span=Math.max(innerWidth,innerHeight)/s.k;
    if(span>56){mapU.localBox.value.z=0;mapActive=true;return}
    if(focusField&&span<focusField.side*.91&&span>focusField.side*.48&&Math.max(Math.abs(s.x-focusField.cx),Math.abs(s.z-focusField.cz)) < (focusField.side-span)*.425)return;
    focusField?.tex.dispose();
    focusField=localField(s.x,s.z,span*1.34,1024);
    mapU.highRes.value=focusField.tex;mapU.localBox.value.set(s.x,s.z,focusField.side);
    mapActive=true;
  },105)
}
function drawSea(){
  const s=mapState;
  if(!mapRender)return;
  mapU.focus.value.set(s.x,s.z);
  mapU.windowKm.value.set(innerWidth/s.k,innerHeight/s.k);
  mapU.showDepth.value=s.depth;mapU.time.value=clock;mapU.contours.value=s.contours;mapU.classic.value=s.classic;
  mapRender.render(mapScene,mapCamera)
}
function mapTick(now,dt){
   const s=mapState;
   if(s.fly){
     const f=s.fly,t=clamp((now-f.stamp)/f.ms,0,1),a=t*t*(3-2*t);
     const k=f.sk*Math.pow(f.k/f.sk,a);
     const blend=Math.abs(f.sk-f.k)>.001?(1/k-1/f.sk)/(1/f.k-1/f.sk):a;
     setMap(lerp(f.sx,f.x,blend),lerp(f.sz,f.z,blend),k);
     if(t>=1){s.fly=null;waitFine()}
   }
   if(!s.freeze&&!s.classic||mapActive){drawSea();mapActive=false}
   if(mapNeedsPaint){paintInk();mapNeedsPaint=false}
}
function path(g,points,color,width=1,dash=[]){
   g.beginPath();for(const p of points)g.lineTo(p[0],p[1]);
   g.setLineDash(dash);g.lineWidth=width;g.strokeStyle=color;g.stroke();g.setLineDash([])
}
function circle(g,x,y,r,fill,stroke=null,width=1){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=fill;g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
function pill(g,x,y,text,dark=false){
   g.save();g.font='650 12px DM, sans-serif';g.textAlign='center';g.textBaseline='middle';
   const w=g.measureText(text).width+22;
   g.beginPath();g.roundRect(x-w/2,y-13,w,26,9);
   g.fillStyle=dark?'rgba(4,27,40,.94)':'#ffc889';g.fill();
   g.strokeStyle=dark?'#ffffff44':'#ffdeb3';g.lineWidth=1;g.stroke();
   g.fillStyle=dark?'#f6f7f3':'#132939';g.fillText(text,x,y+.3);g.restore();return w;
}
function seaWord(g,q,lon,lat,size,spacing,angle=0){
   const [x,y]=pxAt(...project(lon,lat));
   if(y>innerHeight-65||y<40)return;
   const leg=$('legend').getBoundingClientRect();if(x+66>leg.left&&y>leg.top-14&&leg.width>0)return;
   g.save();g.translate(x,y);g.rotate(angle);g.textAlign='center';g.textBaseline='middle';
   g.font='500 '+size+'px DM,Arial';g.fillStyle='#b5e4ec91';
   if('letterSpacing'in g)g.letterSpacing=spacing+'px';
   g.shadowBlur=4;g.shadowColor='#003344cc';g.fillText(q,0,0);g.restore()
}
function mapRatio(k){
  // Representative fraction at CSS 96 DPI (1 CSS px = 0.0254/96 m; 1 world unit = 1 km).
  const raw=3779527.559/Math.max(k,.1);
  const step=raw>=100000?1000:raw>=10000?500:raw>=2000?100:50;
  return '1 : '+Math.max(50,Math.round(raw/step)*step).toLocaleString('id-ID')
}
function paintInk(){
  const s=mapState,g=mapContext,w=innerWidth,h=innerHeight,k=s.k,small=compact(),mob=mobileMap();
  const [x0,z0]=worldAt(0,0),[x1,z1]=worldAt(w,h);
  const [lo,la]=geo(x0,z0),[hi,lb]=geo(x1,z1);
  g.clearRect(0,0,w,h);
  if(!mapRender){
    g.fillStyle='#07364b';g.fillRect(0,0,w,h);
    for(const island of shapes){
       const v=island.box;if(v.x>x1||v.r<x0||v.z>z1||v.b<z0)continue;
       g.beginPath();for(const p of island.ring)g.lineTo(...pxAt(...p));
       g.closePath();g.lineJoin='round';
       for(const [size,c] of [[15,'#086076'],[7,'#138490'],[2,'#9aebce']]){g.strokeStyle=c;g.lineWidth=size;g.stroke()}
       g.fillStyle='#48856b';g.fill();
    }
  }
  if(s.grid){
     const deg=[.0005,.001,.002,.005,.01,.02,.05,.1,.2,.5,1].find(f=>f*k*110>(small?75:115))||1;
     g.font='10px Consolas,monospace';g.fillStyle='#c7e3ec77';g.textBaseline='top';g.textAlign='center';
     const places=deg>=.1?1:deg>=.01?2:deg>=.001?3:4;
     for(let j=Math.ceil(lo/deg);j*deg<hi;j++){
        const x=pxAt(...project(j*deg,0))[0];
        path(g,[[x,0],[x,h]],'#a8dfe32b',.7,[2.5,5]);
        if(!mob&&x>410&&x<w-425)g.fillText((j*deg).toFixed(places)+'° BT',x,15);
     }
     g.textAlign='right';g.textBaseline='middle';
     for(let j=Math.ceil(lb/deg);j*deg<la;j++){
        const y=pxAt(...project(0,j*deg))[1];
        path(g,[[0,y],[w,y]],'#b4dbe828',.7,[2.5,5]);
        if(!mob&&y>106&&y<h-90&&Math.abs(y-h*.47)>142)g.fillText(Math.abs(j*deg).toFixed(places)+'° LS',w-18,y-9)
     }
  }
  if(s.labels&&!small){
    if(k<34){
      seaWord(g,'LAUT JAWA',106.906,-5.485,clamp(1.87*k,13,20),5.5);
      if(k>=14)seaWord(g,'TELUK JAKARTA',106.89,-6.061,11,2.55);
      seaWord(g,'TANGERANG',106.51,-6.079,12,3);
      seaWord(g,'JAKARTA',106.746,-6.163,12.5,3);
      seaWord(g,'BANTEN',106.126,-6.118,13,4);
    }
  }
  const [sx,sy]=pxAt(chosen.x,chosen.z),[ox,oy]=pxAt(refPort.x,refPort.z);
  const active=s.show;
  const boxes=[];labelHits=[];
  const reserve=(el,pad=6)=>{
    const r=$(el).getBoundingClientRect();if(r.width>0)boxes.push([r.x-pad,r.y-pad,r.right+pad,r.bottom+pad])
  };
  reserve('titleArea');reserve('islandCard');reserve('mapNav');reserve('mapTools');reserve('mapBottom');reserve('legend');
  if(s.measure)reserve('meter');
  if(s.line&&active&&!s.measure){
    path(g,[[sx,sy],[ox,oy]],'#071e31a1',2.7,[5,6]);path(g,[[sx,sy],[ox,oy]],'#ffd29bdc',1.35,[5,6]);
    const mx=lerp(sx,ox,.51),my=lerp(sy,oy,.51);
    if(Math.hypot(ox-sx,oy-sy)>142&&!small&&mx>45&&mx<w-42&&my>60&&my<h-47){
      const wi=pill(g,mx,my,km(chosen.distance),true);boxes.push([mx-wi/2-4,my-16,mx+wi/2+4,my+16]);
    }
  }
  if(active)plotInfrastructure(g,chosen,k);
  if(k>150)for(const i of isles){
    if(active&&i===chosen)continue;
    if(i.box.r>=x0&&i.box.b>=z0&&i.box.x<=x1&&i.box.z<=z1)plotInfrastructure(g,i,k)
  }
  if(active&&k*chosen.box.w>12){
     g.beginPath();for(const p of chosen.ring)g.lineTo(...pxAt(...p));g.closePath();g.lineWidth=2;
     g.lineJoin='round';g.strokeStyle='#ffce88';g.fillStyle='#ffdb9320';g.stroke();g.fill()
  }
  chartExtras(g,s,boxes);
  const live=isles.filter(i=>i.settled);
  const dots=[...isles.filter(i=>!i.settled),...live];
  for(const i of dots){
    let [x,y]=pxAt(i.x,i.z);
    if(x< -12||x>w+12||y< -12||y>h+12)continue;
    let r=i.settled?4.5:clamp(k*.168,2,3.6);
    if(s.hover===i)circle(g,x,y,11,'#f6fffb33','#ffffffa6',1.1);
    if(s.show&&i===chosen)continue;
    if(k>245&&i.box.w*k>110)r=3.3;
    circle(g,x,y,r+1.3,'#00253b91');
    circle(g,x,y,r,i.settled?'#ffb96c':'#074051',i.settled?'#fff0cd':'#b3ffef',i.settled?1.25:1.29);
  }
  if(active){
    circle(g,sx,sy,17,'#ffbf7736','#ffc6829b');circle(g,sx,sy,10,'#133542cc','#ffe0a5',1.3);
    circle(g,sx,sy,6.3,'#ffc17e','#fff0d4',1.45)
  }
  if(ox>-17&&oy>-17&&ox<w+17&&oy<h+17){
    circle(g,ox,oy,10.2,'#f1fcfd','#0c4158',1.35);
    g.save();g.translate(ox,oy);g.scale(.63,.63);g.translate(-12,-12);g.strokeStyle='#042d47';g.lineWidth=2.25;g.stroke(new Path2D(anchorPath));g.restore()
  }
  function clear(b){
    return b[0]>4&&b[2]<w-3&&b[1]>6&&b[3]<h-5&&!boxes.some(a=>a[2]>b[0]&&a[0]<b[2]&&a[3]>b[1]&&a[1]<b[3])
  }
  function label(i,sign,dy,l=20,must=false){
     const [x,y]=pxAt(i.x,i.z);
     if(x<0||x>w||y<0||y>h)return;
     const sel=active&&i.id===chosen.id,port=i.port;
     const main=sel||port||i.settled;
     const name=port?'Kali Adem':(i.name?((k>80&&!small)||sel?'Pulau ':'P. ')+i.name:place(i));
     g.font=(sel?'695 ':main?'595 ':'490 ')+(small?(sel?12:11):mob?12:(sel?15:main?13.75:12.6))+'px DM,Arial';
     let width=g.measureText(name).width+(sel?22:0);
     const len=small?12:l;
     const options=[[sign,dy],[-sign,dy],[sign,0],[-sign,0]];
     for(const a of [22,-22,42,-42,63,-63])options.push([sign,a],[-sign,a]);
     for(const [dir,delta] of options){
        const dY=delta*(small?.72:1);
        const tx=x+dir*(len+(Math.abs(dY)>.1?Math.abs(dY)*.68:0)+(sel?6:0)),ty=y+dY;
        const xLeft=tx-(dir<0?width:0),height=sel?17:small?8.2:10.5;
        const box=[xLeft-5,ty-height,xLeft+width+5,ty+height];
        if(!clear(box))continue;
        if(!sel&&dots.some(p=>{if(p===i)return false;const [cx,cy]=pxAt(p.x,p.z);return cx>box[0]-1&&cx<box[2]+1&&cy>box[1]-2&&cy<box[3]+2}))continue;
        const lineColor=sel?'#ffcd8a':main?'#fff3d8bc':'#c1edf7a3';
        const r=sel?12:port?11:i.settled?5:3.2;
        const elbow=tx-dir*7;
        const angle=Math.atan2(dY,elbow-x);
        if(Math.abs(tx-x)>r+7)path(g,[[x+Math.cos(angle)*r,y+Math.sin(angle)*r],[elbow,ty],[tx-dir*(sel?0:3),ty]],lineColor,sel?1.6:.96);
        g.save();g.textBaseline='middle';g.textAlign='left';g.lineJoin='round';
        if(sel){
          g.beginPath();g.roundRect(xLeft,ty-15,width,30,9);g.fillStyle='#ffc484';g.fill();
          g.fillStyle='#122c37';g.fillText(name,xLeft+11,ty+.4)
        }else{
          g.strokeStyle='#032236c4';g.lineWidth=3.4;g.strokeText(name,xLeft,ty+.3);
          g.fillStyle=main?'#fffdf5':'#daf4f6';g.fillText(name,xLeft,ty+.3)
        }
        g.restore();boxes.push(box);labelHits.push({box,i});return
     }
  }
  if(s.labels){
    if(active)label(chosen,1,-8,k*chosen.box.w>120?Math.min(140,chosen.box.w*k*.44):27,true);
    const order=[[39,1,0],[1,-1,-2],[40,1,-11],[61,-1,-7],[42,-1,19],[62,-1,-10],[93,-1,-14],[13,-1,4],[-1,1,1],[9,-1,18],[55,-1,-35],[11,-1,1],[83,-1,-14],[30,1,-10],[64,1,-4],[95,1,14],[56,1,-28],[77,1,2],[110,1,-22],[8,1,-7],[78,-1,14],[108,-1,5],[17,-1,15],[103,1,-6],[94,-1,-16],[60,-1,9],[102,-1,8],[97,-1,-18],[48,1,2],[65,1,-19],[87,-1,0],[29,-1,-19],[96,1,-22]];
    const shown=new Set();
    if(active)shown.add(chosen.id);
    for(const [id,sign,dy] of order){
      const i=getIsle(id);if(shown.has(id))continue;
      if(k<10&&small&&!i.settled&&![11,30,-1,83].includes(id))continue;
      if(k<11&&!i.settled&&!i.port&&![11,83,30,64,95,77,8,56,78].includes(id))continue;
      label(i,sign,k>70?0:dy,k>40?16:22);shown.add(id)
    }
    if(k>=14)for(const i of isles.filter(p=>p.name).sort((a,b)=>b.ha-a.ha)){
       if(!shown.has(i.id))label(i,i.x<-3?-1:1,0,16)
    }
  }
  if(s.measure&&s.pins.length){
    const v=s.pins.map(p=>pxAt(p.x,p.z));
    if(s.cursor&&v.length===1)v.push(s.cursor);
    if(v.length===2)path(g,v,'#ffe5aa',2.3,[7,5]);
    for(const p of v)circle(g,p[0],p[1],5.1,'#f49445','#fff',2)
  }
  const len=[.005,.01,.02,.05,.1,.2,.5,1,2,5,10,20,50].filter(d=>d*k<(small?54:105)).pop()||.005;
  $('scaleRatio').textContent=mapRatio(k);
  $('scaleDist').textContent=len<1?Math.round(len*1000)+' m':len+' km';
  $('scaleBar').lastElementChild.style.width=(len*k)+'px';
  if(!s.hover)$('location').textContent=active?coords(chosen.x,chosen.z):coords(s.x,s.z);
}
