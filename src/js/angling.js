let floater,rodCtx,lastThrow=-1;
const fishRay=new T.Raycaster();
function buildFloat(){
  const item=new Batch(),red=[1,.042,.009],white=[1,.975,.843],dark=[.022,.047,.054],lime=[.86,1.,.055];
  const ring=[[-.152,.011,dark],[-.079,.011,dark],[-.054,.055,red],[.025,.069,white],[.049,.07,dark],[.076,.067,white],[.123,.053,red],[.16,.016,red],[.214,.011,dark],[.238,.012,lime],[.29,.012,red],[.295,0,red]];
  for(let i=1;i<ring.length;i++)for(let j=0;j<16;j++){
      const a=Math.PI*j/8,b=a+Math.PI/8,p=item.pts.length/3;
      for(const [k,q] of [[i-1,a],[i,a],[i,b],[i-1,b]])item.vertex(Math.cos(q)*ring[k][1],ring[k][0],Math.sin(q)*ring[k][1],ring[i][2],0);
      item.quad(p,p+1,p+2,p+3);
  }
  floater=item.mesh('BOAT',T.DoubleSide);floater.visible=false
}
function sizeRod(){
  const el=$('tackle'),r=Math.min(devicePixelRatio||1,1.6,1340/innerWidth);
  el.width=Math.round(innerWidth*r);el.height=Math.round(innerHeight*r);
  rodCtx=el.getContext('2d');rodCtx.setTransform(r,0,0,r,0,0);
}
function startFishing(){
  const sourceMap=atlasMode;
  if(noMapGPU)return;
  if(sourceMap)openWorld('fish');
  recordVisit(chosen);
  if(paused)pause();if(photoMode)clean();
  showPanel(false);tween=null;controls.enabled=false;
  controls.enableDamping=false;controls.update();controls.enableDamping=true;
  const c=swimCenter;
  angler={sourceMap,stage:'ready',t:0,bob:c.clone(),from:c.clone(),aim:c.clone(),holding:false,
    force:.22,progress:0,catchFish:null,attract:0,
    restore:{eye:view.position.clone(),target:controls.target.clone(),sail:sail.visible,wave:U.waveSize.value,wind:U.wind.value,autoTime,speed}};
  autoTime=false;speed=1;sail.visible=false;
  U.angling.value=1;U.waveSize.value=Math.min(.50,U.waveSize.value);U.wind.value=Math.min(.79,U.wind.value);
  controls.target.set(c.x,.035,c.z-.32);view.position.set(c.x,3.55,c.z+5.4);
  controls.update();view.lookAt(controls.target);
  $('ui').hidden=true;$('fishHud').hidden=false;$('landed').hidden=true;
  document.body.classList.add('fishing');
  $('leaveText').textContent=sourceMap?'Peta':'Kembali';
  $('anglerIsle').textContent=place(chosen);$('fishCluster').replaceChildren();
  const local=fishHere(chosen);
  for(let f of [local[8],local[1],local[0]])$('fishCluster').append(portrait(f,116));
  updateCounts();sizeRod();if(!floater)buildFloat();
  updateSkyIcon();standby();$('scene').focus();
  dirty=mirrorNeeded=true;last=0;warmup=2
}
function updateSkyIcon(){
 let index=0;
 timePresets.forEach((q,i)=>{if(Math.abs(q[1]-targetHour)<Math.abs(timePresets[index][1]-targetHour))index=i});
 $('fishTime').innerHTML=svg(timePresets[index][2])+'<span>'+timePresets[index][0]+'</span>';
 $('fishTime').title='Ganti waktu ke '+timePresets[(index+1)%4][0];return index
}
function quitFishing(toMap=false){
  if(!angler)return;
  const map=toMap||angler.sourceMap,r=angler.restore;
  $('fishHud').hidden=true;$('landed').hidden=true;$('ui').hidden=false;document.body.classList.remove('fishing');
  angler=null;floater.visible=false;controls.enabled=true;
  if(stillTarget)stillTarget.setSize(1,1);
  U.waveSize.value=r.wave;U.wind.value=r.wind;U.angling.value=0;sail.visible=r.sail;autoTime=r.autoTime;speed=r.speed;
  view.position.copy(r.eye);controls.target.copy(r.target);controls.update();mirrorNeeded=dirty=true;
  if(map)backToMap();else $('scene').focus()
}
function statusCast(stage,title,hint,action){
   if(stage==='air')effect('cast');else if(stage==='bite')effect('bite');else if(stage==='result')effect('catch');
   const a=angler;a.stage=stage;a.t=0;a.holding=false;a.tap=0;
   $('fishHud').dataset.stage=stage;$('castTitle').textContent=title;$('castHint').textContent=hint;
   $('castAction').textContent=action;$('castAct').disabled=['air','wait'].includes(stage);
   $('battle').hidden=stage!=='fight';$('castCancel').hidden=!['air','wait','bite','fight'].includes(stage);
   $('castAct').querySelector('i').innerHTML=svg(stage==='fight'?'reset':'hook');
   $('castAct').setAttribute('aria-label',action);$('fishStation').classList.remove('warning');$('castAct').classList.remove('pulling')
}
function standby(why=''){
    const a=angler;a.catchFish=null;a.attract=0;a.progress=0;a.force=.22;a.aim.copy(swimCenter);a.bob.copy(swimCenter);
    floater.visible=false;$('landed').hidden=true;
    statusCast('ready',why||'Pilih titik memancing',why?'Coba lagi. Ketuk air atau gunakan tombol.':'Ketuk air atau lempar ke lingkaran putih.',why?'Lempar lagi':'Lempar umpan')
}
function throwLine(event){
   const a=angler,c=swimCenter;
   if(!a||a.stage!=='ready')return;
   const p=a.aim;p.copy(c);
   if(event){
      const cursor=v2(event.clientX/innerWidth*2-1,1-event.clientY/innerHeight*2);
      fishRay.setFromCamera(cursor,view);
      const {direction:d,origin:o}=fishRay.ray;
      if(d.y>=-.06)return;
      p.copy(o).addScaledVector(d,-o.y/d.y);
      if(p.z<c.z-3.35||p.z>c.z+2.45||Math.abs(p.x-c.x)>6.5||local3.coastD(p.x,p.z)<2.24){
        p.copy(c);$('castTitle').textContent='Pilih air yang lebih dekat';$('castHint').textContent='Coba di sekitar lingkaran putih.';return;
      }
   }
   const options=animals.filter(b=>b.f.play&&b.j<64).map(b=>({b,score:Math.hypot(b.x-p.x,b.z-p.z)+Math.random()*2.32+(lastThrow===b.f.id?1.85:0)})).sort((m,n)=>m.score-n.score);
   a.catchFish=options[0].b;a.wait=2.4+Math.random()*1.55;a.attract=0;
   a.bob.copy(view.position).add(v3(.62,-1.3,-1.32));a.from.copy(a.bob);floater.visible=true;
   statusCast('air','Umpan melayang','Perhatikan pelampung merah.','Melempar…');
}
function splashAt(p){
   effect('splash');
   const slot=U.rain.value.reduce((a,b)=>a.z<b.z?a:b);slot.set(p.x,p.z,clock)
}
function beginPull(){
   if(!angler||angler.stage!=='bite')return;
   const a=angler;a.force=.29;a.progress=.005;a.tough=clamp(a.catchFish.cm/95,.14,1);
   statusCast('fight','Gulung senar','Tahan untuk menggulung, lepas saat tegangan tinggi.','Tahan & gulung');
   a.holding=true;a.tap=.22;splashAt(a.bob)
}
function landFish(){
   const a=angler,{f,cm}=a.catchFish;
   const first=!logbook.some(e=>e.species===f.id),best=Math.max(0,...logbook.filter(e=>e.species===f.id).map(e=>e.cm));
   recordCatch(f,cm);lastThrow=f.id;
   statusCast('result','','','');floater.visible=false;a.attract=0;
   $('catchTitle').textContent=first?'Jenis baru di jurnal':cm>best?'Rekor panjang baru':'Berhasil dipancing';
   $('catchArt').replaceChildren(portrait(f,750));$('catchName').textContent=f.name;$('catchLatin').textContent=f.latin;
   $('catchSize').textContent=cm+' cm';$('catchIsle').textContent=place(chosen);
   $('catchNote').textContent='Ikan dilepas kembali. '+(savedHere?'Tangkapan tercatat di jurnal.':'Jurnal hanya tersedia di sesi ini.');
   $('landed').hidden=false;$('release').focus({preventScroll:true});
}
function castDown(){
  const a=angler;if(!a||bookOpen())return;
  if(a.stage==='ready')throwLine();
  else if(a.stage==='bite')beginPull();
  else if(a.stage==='fight'){a.holding=true;a.tap=.16}
  else if(a.stage==='result')standby()
}
function castUp(){if(angler)angler.holding=false}
function stepFishing(dt){
   const a=angler;a.t+=dt;const t=a.t,c=swimCenter,p=a.bob;
   if(a.stage==='air'){
      const q=clamp(t/.71,0,1);
      p.lerpVectors(a.from,a.aim,q);p.y+=3.45*q*(1-q);
      if(q===1){splashAt(p);statusCast('wait','Menunggu sambaran','Saat pelampung tenggelam, segera sentak.','Tunggu…')}
   }else if(a.stage==='wait'){
      a.attract=smooth(.18,a.wait,t);
      if(t>=a.wait){splashAt(p);statusCast('bite','Umpan disambar!','Tekan sekarang untuk mengaitkan ikan.','Sentak!')}
   }else if(a.stage==='bite'){
      a.attract=1;if(t>3.65)standby('Ikan lolos saat menyambar')
   }else if(a.stage==='fight'){
      a.tap=Math.max(0,a.tap-dt);
      const active=a.holding||a.tap>0;
      a.force=clamp(a.force+dt*((active?.37+.064*a.tough:-.556)+.109*Math.sin(t*4.1)+.048*Math.sin(t*7.6)),.015,1.1);
      a.progress=clamp(a.progress+dt*(active?.344-.075*a.tough:-.036),0,1);
      const q=a.progress;p.lerpVectors(a.aim,c,q*.69);p.z+=q*1.26;
      p.x+=Math.sin(t*3.45)*(.17+.31*a.tough)*(1.-q*.56);p.z+=Math.sin(t*5.84)*.108;
      if(Math.floor(t*2)>Math.floor((t-dt)*2))splashAt(p);
      const alert=a.force>=.718;
      const title=alert?'Lepas sebentar!':!active?'Tahan untuk menggulung':'Terus gulung…';
      if($('castTitle').textContent!==title){
         $('castTitle').textContent=title;
         $('castHint').textContent=alert?'Tunggu tegangan turun, lalu tahan lagi.':'Lepas sebelum tegangan mencapai 100%.';
      }
      $('strainText').textContent=Math.round(Math.min(a.force,1)*100)+'%';
      $('distanceText').textContent=Math.round(q*100)+'%';
      $('strain').firstElementChild.style.width=Math.min(100,a.force*100)+'%';
      $('retrieval').firstElementChild.style.width=100*q+'%';
      $('castAct').classList.toggle('pulling',active);$('fishStation').classList.toggle('warning',alert);
      $('castAction').textContent=alert&&active?'Lepas sebentar':active?'Menggulung…':'Tahan & gulung';
      if(a.force>=1)standby('Senar putus karena terlalu tegang');
      else if(t>19)standby('Ikan terlepas. Gulung lebih cepat.');
      else if(q>=1)landFish();
   }
   if(floater.visible){
      if(a.stage!=='air')p.y=surface(p.x,p.z,clock)+.013-(a.stage==='bite'?.175+.067*Math.sin(t*12):a.stage==='fight'?.08:0);
      floater.position.copy(p);
      floater.rotation.z=.153*Math.sin(4*clock)+(a.stage==='fight'?-.46:a.stage==='bite'?.6:0);
   }
   drawTackle(a)
}
function setupFishing(){
   $('startFish').onclick=$('goFish').onclick=startFishing;
   $('fishExit').onclick=()=>quitFishing();
   $('fishTime').onclick=()=>{targetHour=timePresets[(updateSkyIcon()+1)%4][1];autoTime=false;updateSkyIcon();updateTimeUI()};
   $('localFish').onclick=()=>showBook('here');$('logBtn').onclick=$('catchBook').onclick=()=>showBook('journal');
   $('release').onclick=()=>standby();
   $('castCancel').onclick=()=>standby();
   $('castAct').addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();$('castAct').setPointerCapture(e.pointerId);castDown()}});
   $('castAct').addEventListener('click',e=>{if(e.detail===0){castDown();castUp()}});
   for(const evt of ['lostpointercapture','pointercancel','pointerup'])$('castAct').addEventListener(evt,castUp);
   $('scene').addEventListener('click',e=>{
     if(!angler||bookOpen())return;
     if(angler.stage==='ready')throwLine(e);
     else if(angler.stage==='bite'){beginPull();castUp()}
   });
   window.addEventListener('keydown',e=>{
      if(!angler||bookOpen()||e.metaKey||e.altKey||e.ctrlKey)return;
      if(e.code==='Space'){e.preventDefault();if(!e.repeat)castDown()}
      else if(e.key==='Escape'){if(angler.stage!=='ready')standby();else quitFishing()}
      else if(e.key.toLowerCase()==='j')showBook('journal');
   });
   window.addEventListener('keyup',e=>{if(e.code==='Space')castUp()});
   window.addEventListener('blur',castUp)
}
