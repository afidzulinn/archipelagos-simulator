const icons={
 shot:'<path d="M3.5 6.8h3.1l1.8-2.65h7.2l1.8 2.65h3.1c.92 0 1.65.74 1.65 1.66v10.08c0 .91-.73 1.66-1.65 1.66h-17a1.66 1.66 0 0 1-1.65-1.66V8.46c0-.92.73-1.66 1.65-1.66Z"/><circle cx="12" cy="13" r="4.1"/>',
 full:'<path d="M8.5 3.5h-5v5m12-5h5v5m0 7v5h-5m-7 0h-5v-5"/>',
 exit:'<path d="M3 8h5V3m8 0v5h5m0 8h-5v5m-8 0v-5H3"/>',
 settings:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.35"/><circle cx="15" cy="17" r="2.35"/>',
 pause:'<path d="M8.3 5.6v12.8m7.4-12.8v12.8" stroke-width="3.5"/>',
 play:'<path d="M7 4.7a.8.8 0 0 1 1.2-.73l11 7.34a.82.82 0 0 1 0 1.38l-11 7.34a.8.8 0 0 1-1.2-.73Z" fill="currentColor" stroke="none"/>',
 next:'<path d="M4 12h16m-6.5-6.5L20 12l-6.5 6.5"/>',
 prev:'<path d="M20 12H4m6.5-6.5L4 12l6.5 6.5"/>',
 moon:'<path d="M20.83 14.86a9.06 9.06 0 0 1-11.7-11.7 9.06 9.06 0 1 0 11.7 11.7Z"/><path d="M16 3v4m-2-2h4m2 3v2m-1-1h2" stroke-width="1.35"/>',
 sunrise:'<path d="M2 17h20M5 20.5h14M6.8 17a5.2 5.2 0 0 1 10.4 0M12 8.2v-6m-2.6 2.6L12 2.2l2.6 2.6M3.7 8.8l2 2m12.6 0 2-2M2 13l1.5.5m17 0L22 13"/>',
 sunset:'<path d="M2 17h20M5 20.5h14M6.8 17a5.2 5.2 0 0 1 10.4 0M12 2.2v6m-2.6-2.6L12 8.2l2.6-2.6M3.7 8.8l2 2m12.6 0 2-2M2 13l1.5.5m17 0L22 13"/>',
 sun:'<circle cx="12" cy="12" r="4.35"/><path d="M12 1.7v2.5m0 15.6v2.5M1.7 12h2.5m15.6 0h2.5M4.7 4.7l1.8 1.8m11 11 1.8 1.8m0-14.6-1.8 1.8m-11 11-1.8 1.8"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 reset:'<path d="M3.6 11a8.4 8.4 0 1 1 2.2 6.8M3.6 4.6V11h6.3"/>',
 hide:'<path d="M2 2l20 20M9.6 5.5C16 3.7 21.5 10 22 12c-.5 1.1-1.2 2.1-2.4 3.2m-3.3 2.4C10 21 4 16.2 2 12a17 17 0 0 1 4.05-5.1M9.7 9.7a3.25 3.25 0 0 0 4.6 4.6"/>'
};
const svg=id=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[id]+'</svg>';
let timer,hideTimer,rangeMap={};
const fmtHour=h=>{const m=Math.round(60*h)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
function snack(msg){
  clearTimeout(timer);$('snack').textContent=msg;$('snack').hidden=false;timer=setTimeout(()=>$('snack').hidden=true,2400)
}
function updateStats(){
  $('fps').textContent=paused?'JEDA':Math.round(realFPS)+' FPS';
  $('perf').classList.toggle('still',paused)
}
function saveShot(){
  renderer.domElement.toBlob(blob=>{
    if(!blob){snack('Foto gagal dibuat.');return}
    const link=document.createElement('a'),url=URL.createObjectURL(blob);
    link.href=url;link.download=place(chosen).replaceAll(' ','-')+'-'+(trip?(cruise?'Speedboat':trip.sub?'Terumbu':'Jelajah'):camPresets[cameraMode][0]).replace(/ /g,'-')+'-'+fmtHour(hour).replace(':','')+'.png';
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),3000);
    snack('Foto diunduh dalam format PNG')
  },'image/png');
}
function showPanel(open){
   $('panel').hidden=!open;
   $('settings').setAttribute('aria-expanded',String(open))
}
function updateCam(){
  $('vtitle').textContent=camPresets[cameraMode][0];
  $('vnum').innerHTML='0'+(cameraMode+1)+'<b>/</b><span>0'+camPresets.length+'</span>';
}
function changeCam(index){
  cameraMode=(index+camPresets.length)%camPresets.length;
  const from=new T.Spherical().setFromVector3(view.position.clone().sub(controls.target));
  const b=v3(...camPresets[cameraMode][2]);const to=new T.Spherical().setFromVector3(v3(...camPresets[cameraMode][1]).sub(b));
  to.theta=from.theta+Math.atan2(Math.sin(to.theta-from.theta),Math.cos(to.theta-from.theta));
  tween={from,to,a:controls.target.clone(),b,time:performance.now()-(matchMedia('(prefers-reduced-motion: reduce)').matches?1400:0)};
  updateCam();dirty=true
}
function updateTimeUI(){
  const idx=targetHour<5.5||targetHour>=18.4?3:targetHour<10?0:targetHour<15.5?1:2;
  const buttons=$('times').children;
  if($('times').dataset.chosen!==String(idx)){
    for(let i=0;i<buttons.length;i++)buttons[i].setAttribute('aria-pressed',String(i===idx));
    $('times').dataset.chosen=idx
  }
  $('cycle').checked=autoTime;
  if(rangeMap.hours)rangeMap.hours.show(targetHour);
}
function pause(){
   paused=!paused;dirty=true;
   $('play').innerHTML=svg(paused?'play':'pause');
   $('play').setAttribute('aria-label',paused?'Lanjutkan simulasi':'Jeda simulasi');
   $('play').title=$('play').getAttribute('aria-label')+' (Spasi)';
   secs=fpsCount=0;warmup=1;updateStats();
}
function wake(){
  if(!photoMode)return;
  document.body.classList.add('wake');clearTimeout(hideTimer);
  hideTimer=setTimeout(()=>document.body.classList.remove('wake'),2100);
}
function clean(){
  showPanel(false);photoMode=!photoMode;
  document.body.classList.toggle('clean',photoMode);
  $('ui').inert=photoMode;$('restore').hidden=!photoMode;
  if(photoMode){$('scene').focus();wake()}
}
function range(container,key,label,min,max,step,initial,format,onInput){
  const element=document.createElement('div'),id='input-'+key;
  element.innerHTML='<label for="'+id+'">'+label+'<output id="out-'+key+'" for="'+id+'"></output></label>'+
    '<input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'">';
  $(container).appendChild(element);
  const el=$(id),out=$('out-'+key);
  function show(v){
    el.value=v;const text=format(v);
    if(out.textContent!==text)out.textContent=text;
    el.style.setProperty('--fill',100*(v-min)/(max-min)+'%');el.setAttribute('aria-valuetext',text)
  }
  const change=x=>{show(x);onInput(x);dirty=true;mirrorNeeded=true};
  show(initial);el.oninput=()=>change(Number(el.value));
  rangeMap[key]={show,reset:()=>change(initial)}
}
function resetAll(){
  for(const item of Object.values(rangeMap))item.reset();
  for(const key of ['foam','caustics','mirror','boat']){
     $(key).checked=true;$(key).onchange();
  }
  setWeather(0);
  $('quality').value='auto';$('quality').onchange();
  if(paused)pause();
  changeCam(0);snack('Pengaturan awal dipulihkan')
}
function enableRipples(el){
   const cursor=v2(),raycaster=new T.Raycaster();
   let down=null,idx=0;
   el.addEventListener('pointerdown',e=>{down=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null});
   el.addEventListener('pointercancel',()=>down=null);
   el.addEventListener('pointerup',e=>{
      if(atlasMode||trip||angler||bookOpen()||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||paused)return;
      down=null;
      cursor.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
      raycaster.setFromCamera(cursor,view);
      const {origin:o,direction:d}=raycaster.ray;
      if(d.y>-.037)return;
      let r=-o.y/d.y;
      if(r>58)return;
      // Locate the first surface crossing rather than intersecting a flat plane.
      let lo=0,hi=0;
      for(let s=Math.max(.01,r-1.1/Math.abs(d.y));s<r+1.4/Math.abs(d.y);s+=.066){
        if(o.y+d.y*s<surface(o.x+d.x*s,o.z+d.z*s,clock)){hi=s;lo=Math.max(0,s-.066);break}
      }
      if(hi>0)r=(lo+hi)*.5;
      U.rain.value[idx].set(o.x+d.x*r,o.z+d.z*r,clock);
      idx=(idx+1)%4;dirty=true;effect('splash');
   })
}
function setupUI(){
  for(const id of ['full','shot','settings','close','next','prev','reset','hide'])$(id).innerHTML=svg(id);
  $('settings').innerHTML+='<span>Pengaturan</span>';
  $('reset').innerHTML+='Atur ulang';
  $('hide').innerHTML+='Tanpa kontrol';
  $('play').innerHTML=svg('pause');$('play').onclick=pause;
  $('shot').onclick=()=>{dirty=capture=true};
  $('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
      else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();
      else clean()
    }catch(e){snack('Layar penuh dibatasi browser. Coba buka file di tab tersendiri.')}
  };
  document.addEventListener('fullscreenchange',()=>{
    const active=!!document.fullscreenElement;
    $('full').innerHTML=svg(active?'exit':'full');
    $('full').setAttribute('aria-label',active?'Keluar dari layar penuh':'Layar penuh');
    $('full').title=$('full').getAttribute('aria-label')+' (F)';
  });
  $('next').onclick=()=>changeCam(cameraMode+1);$('prev').onclick=()=>changeCam(cameraMode-1);
  $('scene').addEventListener('dblclick',()=>{if(!trip&&!angler&&!bookOpen())changeCam(cameraMode)});
  $('settings').onclick=()=>showPanel($('panel').hidden);
  $('close').onclick=()=>showPanel(false);
  $('hide').onclick=clean;$('restore').onclick=clean;$('reset').onclick=resetAll;
  document.addEventListener('pointerdown',e=>{
     wake();
     if(!e.target.closest('#panel,#settings'))showPanel(false)
  });
  document.addEventListener('pointermove',wake,{passive:true});
  for(const [name,t,id] of timePresets){
    const btn=document.createElement('button');
    btn.innerHTML=svg(id)+'<span>'+name+'</span>';btn.title=name+' · '+fmtHour(t);
    btn.setAttribute('aria-label',name);
    btn.onclick=()=>{autoTime=false;targetHour=t;updateTimeUI();dirty=mirrorNeeded=true};
    $('times').appendChild(btn);
  }
  const pct=x=>Math.round(x*100)+'%';
  const factor=x=>x.toFixed(2).replace('.',',')+'×';
  range('waterRanges','height','Tinggi ombak',0,2.15,.05,1,factor,x=>U.waveSize.value=x);
  range('waterRanges','ripples','Riak angin',0,1.85,.05,1,pct,x=>U.wind.value=x);
  range('waterRanges','clear','Kejernihan',.3,1.8,.05,1,pct,x=>U.clarity.value=1/x);
  range('waterRanges','speed','Kecepatan',.1,2,.05,1,factor,x=>speed=x);
  range('skyRanges','hours','Waktu',0,23.99,.01,13.8,fmtHour,x=>{targetHour=x;autoTime=false;updateTimeUI()});
  range('skyRanges','clouds','Awan',0,1.15,.01,.85,pct,x=>U.cloudiness.value=x);
  $('cycle').onchange=()=>{autoTime=$('cycle').checked;hour=targetHour;dirty=mirrorNeeded=true};
  $('quality').onchange=()=>{quality=$('quality').value;scale=1;warmup=2;under=over=0;setResolution(true)};
  for(const [key,fn] of Object.entries({
    foam:value=>U.bubbles.value=Number(value),caustics:value=>U.sparks.value=value?1.12:0,
    mirror:value=>U.useMirror.value=value,boat:value=>sail.visible=value
  })){
    $(key).onchange=()=>{fn($(key).checked);dirty=mirrorNeeded=true}
  }
  window.addEventListener('keydown',e=>{
    if(atlasMode||trip||angler||bookOpen())return;
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    if(e.key==='Escape'){if(photoMode)clean();else if(!$("panel").hidden)showPanel(false);else backToMap();return}
    if(e.target.matches('input,select'))return;
    const k=e.key.toLowerCase();
    if(k===' '&&e.target.matches('button')&&e.target.matches(':focus-visible')&&e.target.id!=='play')return;
    const actions={' ':pause,'h':clean,'f':()=>$('full').click(),'p':()=>$('shot').click(),'arrowright':()=>changeCam(cameraMode+1),'arrowleft':()=>changeCam(cameraMode-1),'r':()=>changeCam(cameraMode),'s':()=>{if(photoMode)clean();showPanel($('panel').hidden)}};
    if(actions[k]){e.preventDefault();actions[k]()}
  });
  setupAmbience();updateCam();updateTimeUI();
}
