// Exploration is local to this browser. Never treat preview selection as a visit.
const explorationKey='pelagos.explore.v1';
function readExploration(){
 const log={visits:[],wildlife:[],depth:0,tracks:[]};
 try{
    const value=JSON.parse(localStorage.getItem(explorationKey));
    if(!value)return log;
    if(Array.isArray(value.visits))log.visits=[...new Set(value.visits.filter(id=>Number.isInteger(id)&&id>0&&id<=isles.length))];
    if(Array.isArray(value.wildlife))log.wildlife=wildlifeNames.filter(n=>value.wildlife.includes(n));
    if(Number.isFinite(value.depth))log.depth=clamp(value.depth,0,100);
    if(Array.isArray(value.tracks))log.tracks=value.tracks.slice(-12).filter(row=>Array.isArray(row)&&row.length<=512&&row.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<60)))
 }catch{}
 return log
}
const exploration=readExploration();
let logDirty=false,sessionLog=false,nextSave=0;
function saveExploration(){
 if(!logDirty)return;
 try{localStorage.setItem(explorationKey,JSON.stringify(exploration));sessionLog=false}
 catch{sessionLog=true}
 logDirty=false
}
function recordVisit(i){
 if(exploration.visits.includes(i.id))return;
 exploration.visits.push(i.id);logDirty=true;saveExploration()
}
function logDive(a){
 const depth=Math.round(-a.y*10)/10;
 if(depth>exploration.depth){exploration.depth=depth;logDirty=true}
 if(a.follow>=0&&pelagic?.[a.follow]?.visible){
    const name=wildlifeNames[a.follow];
    if(!exploration.wildlife.includes(name)){
       exploration.wildlife.push(name);logDirty=true;saveExploration()
    }
 }
 if(logDirty&&clock>=nextSave){nextSave=clock+2;saveExploration()}
}
function logSailing(c){
 const p=[+c.east.toFixed(4),+c.south.toFixed(4)];
 if(!c.trail){c.trail=[p];return}
 const prev=c.trail.at(-1);
 if(Math.hypot(p[0]-prev[0],p[1]-prev[1])<.05)return;
 if(c.trail.length===1){
   exploration.tracks.push(c.trail);
   if(exploration.tracks.length>12)exploration.tracks.shift()
 }
 c.trail.push(p);
 if(c.trail.length>512)c.trail.splice(0,511,...c.trail.slice(0,-2).filter((_,j)=>j%2===0));
 logDirty=true;
 if(clock>=nextSave){saveExploration();nextSave=clock+4}
}
function showExploration(){
 say('visitCount',exploration.visits.length+' / '+isles.length+' pulau');
 say('deepest',localNum(exploration.depth)+' m');
 say('wildlifeLog',exploration.wildlife.join(' · ')||'Belum ada satwa yang diamati');
 say('visitedNames',exploration.visits.map(id=>getIsle(id).name||place(getIsle(id))).join(' · ')||'Mulai dengan Jalan, Kapal, Selam, atau Mancing.');
 say('storageNote',sessionLog?'Tersimpan selama sesi ini':'Tersimpan di browser ini')
}
function setupExploration(){
 window.addEventListener('pagehide',saveExploration);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)saveExploration()});
 showExploration()
}
function depthMap(){
 const texture=new T.DataTexture(bathyGrid,bathyMeta.w,bathyMeta.h,T.RedFormat);
 texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
 const [w,s,e,n]=bathyMeta.box,[x,z]=project(w,n),[u,v]=project(e,s);
 return {depthGrid:texture,depthBounds:new T.Vector4(x,z,u-x,v-z),depthScale:bathyMeta.step*255,showDepth:false}
}
function chartExtras(g,s,boxes){
 const visible=(x,y)=>x>-15&&y>-15&&x<innerWidth+15&&y<innerHeight+15;
 if(s.journey){
    for(const row of exploration.tracks){
       const pos=row.map(p=>pxAt(...p));
       path(g,pos,'#053333bb',3.8);path(g,pos,'#8bffcb',1.9,[5,3])
    }
    for(const id of exploration.visits){
       const i=getIsle(id),[x,y]=pxAt(i.x,i.z);
       if(visible(x,y))circle(g,x,y,i===chosen&&s.show?21:9,'#4cffbd1f','#6cf4b8',2)
    }
 }
 if(s.ports)for(const [id,point] of Object.entries(jettyPoints)){
    const [x,y]=pxAt(...project(...point));
    if(!visible(x,y))continue;
    const r=s.k<28?3.3:8.6;
    circle(g,x,y,r,'#e1fcff','#103951',1.4);
    if(r>4){
       g.save();g.translate(x,y);g.scale(.55,.55);g.translate(-12,-12);g.strokeStyle='#0a4056';g.lineWidth=2.45;g.stroke(new Path2D(anchorPath));g.restore()
    }
    const box=[x-r,y-r,x+r,y+r];labelHits.push({box,i:getIsle(+id),title:'Dermaga · '+place(getIsle(+id))})
 }
 if(!s.landmarks)return;
 for(const i of isles)for(const o of islandPOIs(i)){
    const [x,y]=pxAt(...geographic(i,o.p));
    if(!visible(x,y)||s.k<48&&o.type!=='landmark')continue;
    const text=o.name+(o.illustrative?' · ilustrasi':'');
    g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle=o.illustrative?'#ffbc80':'#a4f4df';
    g.fillRect(-5,-5,10,10);g.strokeStyle='#03394b';g.lineWidth=1.6;g.strokeRect(-5,-5,10,10);g.restore();
    let box=[x-7,y-7,x+7,y+7];
    if(s.k>270&&s.labels&&i===chosen){
       g.font='600 11px DM,Arial';g.textAlign='left';g.textBaseline='middle';
       const end=x+12+g.measureText(o.name).width;
       if(end<innerWidth-5&&!boxes.some(b=>b[0]<end&&b[2]>x&&b[1]<y+9&&b[3]>y-9)){
          g.strokeStyle='#06344a';g.lineWidth=3;g.strokeText(o.name,x+11,y);
          g.fillStyle='#fff';g.fillText(o.name,x+11,y);
          box=[x-7,y-9,end,y+9];boxes.push(box)
       }
    }
    labelHits.push({box,i,title:text})
 }
}
