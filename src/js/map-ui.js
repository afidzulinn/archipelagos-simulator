const anchorPath='M12 7v14M8 11h8M3 13c0 5 6 8 9 8s9-3 9-8M1.5 15 3 13l2 2m14 0 2-2 1.5 2M15 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0';
Object.assign(icons,{
 anchor:'<path d="'+anchorPath+'"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/>',
 cube:'<path d="M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/>',
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
 ne:'<path d="M5.5 18.5 18 6M6 6h12v12"/>',
 layers:'<path d="M2 7 12 2l10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 ruler:'<path d="m3 15 12-12 6 6L9 21zM6 12l2.6 2.6M9 9l1.65 1.65M12 6l2.6 2.6"/>',
 focus:'<circle cx="12" cy="12" r="7.2"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m10 7h-3m-7 10v-3M2 12h3"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
 plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',
 fit:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="3"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4"/>',
 x:icons.close,expand:icons.full
});
let currentFilter='all',filtered=[],noMapGPU=false;
function selectIsland(i,motion='auto'){
   if(i.port){snack('Pelabuhan Kali Adem · Muara Angke');return}
   const s=mapState;
   chosen=i;s.show=true;$('islandCard').hidden=false;
   $('iName').textContent=place(i);
   $('category').textContent=i.id===48?'Pusat pemerintahan':i.settled?'Pulau permukiman':i.name?'Kepulauan Seribu':'Nama belum terverifikasi';
   $('category').classList.toggle('home',i.settled);
   $('iWard').textContent=i.ward?'Kel. Pulau '+i.ward+' · Seribu '+i.district:'Kepulauan Seribu · Jakarta';
   $('iArea').textContent=localNum(i.ha,2)+' ha';
   $('iBuildings').textContent=census[i.id-1][0].toLocaleString('id-ID');
   if(featureNames[i.id])$('category').textContent=featureNames[i.id];
   $('iDistance').textContent=km(i.distance);
   $('shareCoord').title=coords(i.x,i.z);
   $('focusIsland').setAttribute('title','Perbesar ke '+place(i));
   closeSearch();hideHover();
   if(!noMapGPU&&!mobileMap()){dirty=mirrorNeeded=true}
   if(motion==='near')centreOn(i,Math.max(s.minK,Math.min(Math.max(34,s.k),220)));
   if(motion==='auto'){
      const [x,y]=pxAt(i.x,i.z),r=mapSize();
      if(x<r.margin+6||x>innerWidth-r.side||y>r.base||y<r.top||compact()&&!s.manual) {
         if(!s.manual)homeMap(true);else centreOn(i,s.k)
      }
   }
   mapNeedsPaint=true;
}
function openWorld(mode='orbit'){
  if(noMapGPU){snack('Tampilan 3D memerlukan WebGL 2.');return}
  closeSearch();hideHover();layers(false);measure(false);loadIsland(mode==='boat');
  atlasMode=false;inPreview=false;startAudio();
  document.body.classList.remove('atlas');
  document.body.insertBefore($('scene'),$('ui'));
  controls.enabled=true;
  if(paused)pause();
  setResolution(true);frameIsland();warmup=2;fpsCount=secs=0;last=0;
  controls.target.fromArray(camPresets[0][2]);view.position.fromArray(camPresets[0][1]);controls.update();
  cameraMode=0;updateCam();
  if(mode==='orbit'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const from=view.position.clone().sub(controls.target);
     from.setLength(Math.min(controls.maxDistance,from.length()*1.65)).applyAxisAngle(v3(0,1,0),-.34);
     view.position.copy(from.add(controls.target));changeCam(0)
  }
  $('scene').focus();dirty=mirrorNeeded=true
}
function backToMap(){
   if(atlasMode)return;
   showPanel(false);if(photoMode)clean();tween=null;
   atlasMode=true;inPreview=true;controls.enabled=false;document.body.classList.add('atlas');
   $('thumb').prepend($('scene'));
   setResolution(true);
   if(mobileMap())releaseIsland();else loadIsland(true);
   dirty=mirrorNeeded=mapNeedsPaint=mapActive=true;resizeMap(false);
}
function results(){
  const q=$('query').value.toLowerCase().replace(/pulau\s+|^p\.\s*/g,'').trim();
  const pop=[48,1,42,40,61,93,39,62,9,13,55,95,17,73,106,108,58];
  const rank=i=>i.name?i.name.toLowerCase()===q?-5:i.name.toLowerCase().startsWith(q)&&q?-2:pop.includes(i.id)?pop.indexOf(i.id):99:100;
  filtered=isles.filter(i=>((place(i)+' '+i.alias+' '+i.id).toLowerCase().includes(q))&&
    (currentFilter==='all'||currentFilter==='people'&&i.settled||i.district===currentFilter)).sort((a,b)=>rank(a)-rank(b)||place(a).localeCompare(place(b),'id'));
  $('found').textContent=filtered.length?filtered.length+' lokasi'+(q?' ditemukan':''):'Tidak ada hasil. Coba nama lain.';
  $('results').replaceChildren();navKeyboard=-1;
  for(const i of filtered){
    const option=document.createElement('button');
    const mark=document.createElement('i');mark.className=i.settled?'solidPt':'openPt';
    const label=document.createElement('span');label.append(place(i));
    const loc=document.createElement('small');loc.textContent=i.ward?'Kel. Pulau '+i.ward+' · '+i.district:'Nama belum terverifikasi';label.appendChild(loc);
    option.append(mark,label);option.insertAdjacentHTML('beforeend',svg('ne'));option.onclick=()=>selectIsland(i,'near');$('results').append(option)
  }
  $('results').scrollTop=0;
  for(const item of document.querySelectorAll('[data-filter]'))item.setAttribute('aria-pressed',String(item.dataset.filter===currentFilter));
}
function showSearch(){
  $('matches').hidden=false;$('openList').innerHTML=svg('x');$('openList').setAttribute('aria-label','Tutup daftar');
  layers(false);results();
}
function closeSearch(){
  $('query').blur();$('query').value='';$('matches').hidden=true;$('openList').innerHTML='<kbd>/</kbd>';
  $('openList').setAttribute('aria-label','Daftar pulau');currentFilter='all'
}
function hideHover(){
  $('hoverInfo').hidden=true;mapState.hover=null;mapNeedsPaint=true
}
function hover(i,x,y){
  if(mapState.measure)return;
  if(i!==mapState.hover){mapNeedsPaint=true;mapState.hover=i}
  const el=$('hoverInfo');el.hidden=!i;
  ink.style.cursor=i?'pointer':'grab';
  if(i){
    const pin=labelHits.find(h=>h.i===i&&h.title&&x>=h.box[0]&&x<=h.box[2]&&y>=h.box[1]&&y<=h.box[3]);
    el.replaceChildren(document.createTextNode(pin?.title||(i.port?'Pelabuhan Kali Adem':place(i))));
    const sub=document.createElement('span');sub.textContent=i.port?'Muara Angke · Jakarta Utara':localNum(i.ha,2)+' ha · '+km(i.distance)+' dari Kali Adem';el.appendChild(sub);
    el.style.left=clamp(x+14,8,innerWidth-el.offsetWidth-12)+'px';el.style.top=clamp(y+17,8,innerHeight-el.offsetHeight-11)+'px';
  }
  $('location').textContent=i?coords(i.x,i.z):mapState.show?coords(chosen.x,chosen.z):coords(...worldAt(x,y));
}
function targetAt(x,y,touch=false,raw=false){
  const hit=labelHits.find(({box:[a,b,c,d]})=>x>=a&&x<=c&&y>=b&&y<=d);
  if(hit&&!raw)return hit.i;
  let best=touch?15:9,pick=null;
  const [u,v]=worldAt(x,y);
  for(const i of [refPort,...isles]){
     const d=Math.hypot(i.x-u,i.z-v)*mapState.k;
     if(d<best){pick=i;best=d}
     if(!i.port&&i.box.w*mapState.k>6&&u>=i.box.x&&u<=i.box.r&&v>=i.box.z&&v<=i.box.b){
        let c=false,p=i.ring;
        for(let j=0,k=p.length-1;j<p.length;k=j++){
           let [a,b]=p[j],[r,z]=p[k];if((b>v)!==(z>v)&&u<(r-a)*(v-b)/(z-b)+a)c=!c
        }
        if(c)return i
     }
  }
  return pick
}
function measure(go){
  const s=mapState;s.measure=go;s.pins=[];s.cursor=null;hideHover();layers(false);
  ink.style.cursor=go?'crosshair':'grab';
  $('meter').hidden=!go;$('measure').setAttribute('aria-pressed',String(go));
  $('meterLabel').textContent='Pilih titik awal di peta';
  mapNeedsPaint=true
}
function addPin(x,y,touch){
  const s=mapState;
  if(s.pins.length===2)s.pins=[];
  const [u,v]=worldAt(x,y),[lon,lat]=geo(u,v);
  const picked=targetAt(x,y,touch);
  s.pins.push(picked||{x:u,z:v,lon,lat});s.cursor=null;
  $('meterLabel').textContent=s.pins.length===1?'Pilih titik tujuan':'Jarak lurus  ·  '+km(kilometres(...s.pins));mapNeedsPaint=true
}
function layers(on){if(on)showExploration();$('layers').setAttribute('aria-pressed',String(on));$('layersPanel').hidden=!on}
function info(on){
  $('infoPane').hidden=!on;
  if(on){closeSearch();layers(false);$('closeInfo').focus()}else $('about').focus();
}
function exportMapData(){
 const features=isles.map(i=>({type:'Feature',geometry:{type:'Polygon',coordinates:[i.poly]},properties:{id:i.id,nama:i.name?place(i):null,kelurahan:i.ward?'Pulau '+i.ward:null,kecamatan:i.district?'Kepulauan Seribu '+i.district:null,luas_ha_osm:i.ha,jejak_bangunan_v3:census[i.id-1][0],luas_jejak_m2:census[i.id-1][1],dermaga_lonlat:jettyPoints[i.id]||null,permukiman_bappeda:i.settled,lon:i.lon,lat:i.lat}}));
 const a=document.createElement('a');a.download='Kepulauan-Seribu.geojson';
 const url=URL.createObjectURL(new Blob([JSON.stringify({type:'FeatureCollection',license:'ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/',attribution:'Google Open Buildings v3 (CC BY 4.0), © OpenStreetMap contributors. Pido 2026, doi:10.5281/zenodo.24453200. Nama: Yulius dkk. (2022). Kelurahan: idn-area-boundary. Permukiman: Bappeda DKI Jakarta.',features})],{type:'application/geo+json'}));
 a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function initMap(noGPU=false){
  noMapGPU=noGPU;
  const s=mapState;
  setupExploration();setupBook();setupFishing();setupTrip();
  ink=$('ink');mapContext=ink.getContext('2d');
  if(noGPU){document.body.classList.add('noGPU');$('depthLayer').disabled=$('motion').disabled=$('isoband').disabled=true;snack('Mode peta dasar aktif. Aktifkan WebGL 2 untuk tampilan 3D.')}
  else{
    controls.enabled=false;
    $('thumb').prepend($('scene'));$('scene').tabIndex=-1;
    mapRender=new T.WebGLRenderer({canvas:$('chart'),alpha:false,powerPreference:'high-performance'});
    const dist=U.atlas.value;
    dist.wrapT=dist.wrapS=T.ClampToEdgeWrapping;dist.minFilter=T.LinearFilter;dist.needsUpdate=true;
    mapU=Object.fromEntries(Object.entries({...depthMap(),focus:v2(),windowKm:v2(),res:v2(),localBox:v3(),distTex:dist,highRes:dist,surface:U.ripple.value,patterns:U.coast.value,stone:U.mineral.value,time:0,classic:false,contours:true}).map(([k,value])=>[k,{value}]));
    mapCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);mapScene=new T.Scene();
    mapScene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:mapU,vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:/*@atlas.frag*/,depthWrite:false,depthTest:false})));
  }
  for(const el of document.querySelectorAll('[data-ico]'))el.innerHTML=svg(el.dataset.ico);
  $('backMap').innerHTML=svg('prev')+' Peta';$('backMap').onclick=backToMap;
  $('query').onfocus=showSearch;$('query').oninput=results;
  $('openList').onclick=()=>{if($('matches').hidden)$('query').focus();else closeSearch()};
  for(const item of document.querySelectorAll('[data-filter]'))item.onclick=()=>{currentFilter=item.dataset.filter;results()};
  $('query').addEventListener('keydown',e=>{
     if(!filtered.length)return;
     if(['ArrowDown','ArrowUp'].includes(e.key)){
       e.preventDefault();navKeyboard=clamp(navKeyboard+(e.key==='ArrowDown'?1:-1),0,filtered.length-1);
       const list=$('results').children;for(let i=0;i<list.length;i++)list[i].classList.toggle('on',i===navKeyboard);
       list[navKeyboard].scrollIntoView({block:'nearest'})
     }
     if(e.key==='Enter'){e.preventDefault();selectIsland(filtered[Math.max(navKeyboard,0)],'near')}
  });
  $('thumb').onclick=$('visit').onclick=()=>openWorld();
  $('focusIsland').onclick=()=>centreOn(chosen);
  $('dismiss').onclick=()=>{s.show=false;if(!noMapGPU)releaseIsland();$('islandCard').hidden=true;mapNeedsPaint=true;if(!s.manual)homeMap()};
  $('shareCoord').onclick=async()=>{
    const c=chosen.lat.toFixed(6)+', '+chosen.lon.toFixed(6);
    try{await navigator.clipboard.writeText(c);snack('Koordinat disalin · '+c)}
    catch{snack('Koordinat · '+c)}
  };
  $('layers').onclick=()=>layers($('layersPanel').hidden);
  $('about').onclick=$('sourceBtn').onclick=()=>info(true);$('closeInfo').onclick=()=>info(false);$('infoPane').onclick=e=>{if(e.target===$('infoPane'))info(false)};
  $('exportGeo').onclick=exportMapData;
  for(const [id,prop] of [['depthLayer','depth'],['portLayer','ports'],['poiLayer','landmarks'],['journeyLayer','journey'],['placeNames','labels'],['graticule','grid'],['kali','line'],['isoband','contours'],['motion','freeze']]){
     $(id).onchange=()=>{if(prop==='depth')$('depthKey').hidden=!$(id).checked;s[prop]=id==='motion'?!$(id).checked:$(id).checked;mapNeedsPaint=mapActive=true}
  }
  for(const [id,b] of [['seaStyle',false],['chartStyle',true]])$(id).onclick=()=>{
     s.classic=b;$('seaStyle').setAttribute('aria-pressed',!b);$('chartStyle').setAttribute('aria-pressed',b);mapActive=true
  };
  $('measure').onclick=()=>measure(!s.measure);$('clearLine').onclick=()=>measure(true);$('endMeasure').onclick=()=>measure(false);
  $('mapFull').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{snack('Mode layar penuh tidak tersedia di tab ini.')}};
  document.addEventListener('fullscreenchange',()=>$('mapFull').innerHTML=svg(document.fullscreenElement?'exit':'expand'));
  $('fit').onclick=$('north').onclick=()=>{homeMap();hideHover()};
  $('plus').onclick=()=>zoomBy(1.77);$('minus').onclick=()=>zoomBy(1/1.77);
  document.addEventListener('pointerdown',e=>{
    if(!atlasMode)return;
    if(!e.target.closest('#finder'))closeSearch();
    if(!e.target.closest('#layersPanel,#layers'))layers(false)
  });
  document.addEventListener('keydown',e=>{
    if(!atlasMode||bookOpen()||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key==='Escape'){
       if(!$('infoPane').hidden)info(false);
       else if(!$('matches').hidden)closeSearch();
       else if(!$('layersPanel').hidden)layers(false);
       else if(s.measure)measure(false);
       else homeMap();return
    }
    if(e.target.matches('input,select')||!$('infoPane').hidden)return;
    if(e.key==='/'){e.preventDefault();$('query').focus()}
    if(e.key==='+'||e.key==='=')zoomBy(1.75);
    if(e.key==='-')zoomBy(1/1.75);
    if(e.key==='Home')homeMap();
    if(e.key.toLowerCase()==='m')measure(!s.measure);
    if(e.key.toLowerCase()==='f')$('mapFull').click();
    if(e.key.includes('Arrow')){
       const x={ArrowRight:1,ArrowLeft:-1}[e.key]||0,z={ArrowUp:-1,ArrowDown:1}[e.key]||0;
       s.manual=true;jump(s.x+x*90/s.k,s.z+z*90/s.k,s.k,100)
    }
  });
  const pointers=new Map();
  let down,travel=0,drag=false;
  ink.onpointerdown=e=>{
    if(e.button!==0)return;
    hideHover();ink.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pointers.size===1){down=[e.clientX,e.clientY];travel=0;drag=false}else drag=true;
    s.fly=null;
  };
  const sep=()=>{const [p,q]=pointers.values();return [Math.max(1,Math.hypot(q[0]-p[0],q[1]-p[1])),(p[0]+q[0])*.5,(p[1]+q[1])*.5]};
  ink.onpointermove=e=>{
    const x=e.clientX,y=e.clientY;
    if(!pointers.has(e.pointerId)){
       if(s.measure){if(s.pins.length===1){s.cursor=[x,y];mapNeedsPaint=true}}
       else if(e.pointerType!=='touch')hover(targetAt(x,y),x,y);return
    }
    const p=pointers.get(e.pointerId),was=pointers.size===2?sep():null;
    pointers.set(e.pointerId,[x,y]);travel=Math.max(travel,Math.hypot(x-down[0],y-down[1]));
    if(travel>4)drag=true;if(!drag)return;
    s.manual=true;
    if(was){
      const [len,mx,my]=sep(),[u,v]=worldAt(was[1],was[2]),k=clamp(s.k*len/was[0],s.minK,s.maxK);
      setMap(u-(mx-innerWidth*.5)/k,v-(my-innerHeight*.5)/k,k)
    }else setMap(s.x-(x-p[0])/s.k,s.z-(y-p[1])/s.k,s.k)
  };
  ink.onpointerup=e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.delete(e.pointerId);
    const x=e.clientX,y=e.clientY,touch=e.pointerType==='touch';
    if(!drag&&pointers.size===0){
      if(s.measure){addPin(x,y,touch);return}
      const i=targetAt(x,y,touch);if(i){selectIsland(i,'pin');if(!i.port)centreOn(i)}
    }
    waitFine()
  };
  ink.onpointercancel=e=>{pointers.delete(e.pointerId);drag=true;waitFine()};
  ink.onpointerleave=hideHover;
  ink.ondblclick=e=>{if(!s.measure)zoomBy(2,e.clientX,e.clientY)};
  ink.onwheel=e=>{e.preventDefault();hideHover();zoomBy(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?13:1),-275,275)*.0028),e.clientX,e.clientY,false)};
  selectIsland(chosen,'initial');resizeMap(true);
  document.fonts.ready.then(()=>{mapNeedsPaint=true;if(!s.manual)homeMap(false)});
}
