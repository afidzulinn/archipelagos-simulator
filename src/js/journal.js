Object.assign(icons,{
 fish:'<path d="M2.1 6.6 7 9.8c2.9-3 9.8-5.4 15 2.2-5.2 7.6-12.1 5.2-15 2.2l-4.9 3.2L3.7 12zM16.2 7.3c-2.6 3.1-2.5 6.3 0 9.4"/><circle cx="18.2" cy="11.5" r=".65" fill="currentColor"/>',
 hook:'<circle cx="13" cy="4" r="2.3"/><path d="M13 6.3v10a5.3 5.3 0 0 1-10.6 0v-4l3.7 3.5M20 4v5m-2.5 0h5m-4 3h3"/>',
 journal:'<path d="M6 3.5h13a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6zM3.5 7h4m-4 5h4m-4 5h4M11 8h5m-5 4h3"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'
});
const journalKey='pelagos.seribu.catches.v1';
let logbook=[],savedHere=true,tabMode='guide',catchableOnly=false;
const bookOpen=()=>$('fishBook').open;
function readLog(){
 try{
    let entries=JSON.parse(localStorage.getItem(journalKey)||'[]');
    if(Array.isArray(entries))logbook=entries.filter(e=>e&&Number.isInteger(e.species)&&liveFish[e.species]?.play&&Number.isInteger(e.area)&&isles[e.area-1]&&Number.isFinite(e.cm)&&Number.isFinite(e.at)&&e.at>0&&e.at<9e12).slice(0,500)
 }catch{savedHere=false}
}
function recordCatch(f,cm){
 const it={species:f.id,area:chosen.id,cm,at:Date.now()};
 logbook.unshift(it);logbook=logbook.slice(0,500);
 try{localStorage.setItem(journalKey,JSON.stringify(logbook));savedHere=true}catch{savedHere=false}
 updateCounts();
}
function updateCounts(){
   $('catchNum').textContent=$('tabCount').textContent=logbook.length;
   const n=new Set(logbook.filter(a=>a.area===chosen.id).map(a=>a.species)).size;
   $('localCount').textContent=n? n+' dari 8 jenis terpancing':'8 bisa dipancing';
}
function showBook(tab='guide'){
 if(trip)clearMovement();if(angler)angler.holding=false;
 closeSearch();layers(false);hideHover();
 $('findSpecies').value='';catchableOnly=false;tabMode=tab;
 $('refPane').hidden=true;
 if(!bookOpen())$('fishBook').showModal();
 showEntries();$('bookClose').focus({preventScroll:true})
}
const obisTag=f=>!f.obis?'':f.obis.u&&f.obis.s?'OBIS · '+f.obis.n+' (U '+f.obis.u+'/S '+f.obis.s+')':f.obis.u?'OBIS · '+f.obis.n+' (Utara)':'OBIS · '+f.obis.n+' (Selatan)';
function bookList(){
   const q=$('findSpecies').value.trim().toLowerCase();
   const isLog=tabMode==='journal',here=fishHere(chosen);
   const data=isLog?logbook.map(h=>({...liveFish[h.species],log:h})):tabMode==='all'?records:tabMode==='here'?here:liveFish;
   const display=data.filter(f=>(!catchableOnly||f.play)&&[f.name,f.latin,fishSources[f.ref][0],obisTag(f),f.log?place(getIsle(f.log.area)):''].join(' ').toLowerCase().includes(q));
   if(!isLog)display.sort((a,b)=>tabMode==='all'?a.latin.localeCompare(b.latin):Number(b.play)-Number(a.play)||a.name.localeCompare(b.name,'id'));
   return display;
}
const stamp=epoch=>new Date(epoch).toLocaleString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB';
function fishCSV(){
    const logs=tabMode==='journal',nearby=tabMode==='here';
    const data=logs?bookList():nearby?bookList():[...records].sort((a,b)=>a.latin.localeCompare(b.latin));
    const head=logs?['Waktu (WIB)','Lokasi simulasi','Nama','Nama ilmiah','Panjang simulasi (cm)']:['Nama ilmiah','Nama umum / label','Dalam permainan','Catatan OBIS (Utara/Selatan)','Sumber data regional','URL sumber'];
    if(nearby)head.push('Lokasi simulasi');
    const lines=data.map(f=>{
       if(logs)return [stamp(f.log.at),place(getIsle(f.log.area)),f.name,f.latin,f.log.cm];
       const row=[f.latin,f.name,f.play?'Bisa dipancing':f.art?'Hanya amati':'Referensi',f.obis?f.obis.u+' / '+f.obis.s:'-',fishSources[f.ref][1],fishSources[f.ref][2]];
       if(nearby)row.push(place(chosen));return row
    });
    const csv=[head,...lines].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8;'})),a=document.createElement('a');
    a.href=url;a.download=logs?'Jurnal-Mancing-Seribu.csv':nearby?'Simulasi-'+place(chosen).replaceAll(' ','-')+'.csv':'Ikan-Kepulauan-Seribu.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2500)
}
function showEntries(){
 const isLog=tabMode==='journal',all=tabMode==='all',local=tabMode==='here',group=$('specList');
 const data=bookList(),here=fishHere(chosen);
 $('bookTitle').textContent=isLog?'Jurnal tangkapan':local?place(chosen):'Katalog ikan';
 $('fishCSV').title=isLog?'Unduh tangkapan yang ditampilkan':local?'Unduh simulasi pulau ini':'Unduh 150 jenis ikan';
 $('fishCSV').disabled=(isLog||local)&&!data.length;
 $('fishCSV').querySelector('span').textContent=(isLog||local)?'Unduh CSV':'CSV · 150 ikan';
 for(const el of document.querySelectorAll('[data-tab]'))el.setAttribute('aria-pressed',el.dataset.tab===tabMode);
 $('onlyCatch').hidden=isLog;$('onlyCatch').setAttribute('aria-pressed',catchableOnly);
 $('findSpecies').placeholder=isLog?'Cari ikan atau pulau…':'Cari nama atau nama ilmiah…';
 const n=new Set(logbook.map(e=>e.species)).size;
 const desc=isLog?n+' dari 20 jenis pernah terpancing · '+(savedHere?'Tersimpan di browser ini':'Hanya tersimpan selama sesi ini'):local?'Simulasi di '+place(chosen)+' · 8 target dan 4 ikan hias':all?'Catatan kawasan dari dua publikasi · Nama umum dapat merujuk pada kelompok ikan.':'20 jenis bisa dipancing. Warna dan lokasi merupakan ilustrasi permainan.';
 $('bookSummary').textContent=data.length+(isLog?' tangkapan':' jenis')+'  ·  '+desc;
 group.replaceChildren();group.className=all?'asList':'asCards';group.scrollTop=0;
 if(!data.length){
    const row=document.createElement('div');row.className='emptyLog';
    row.innerHTML=svg('fish')+(isLog&&!logbook.length?'<b>Belum ada tangkapan</b><span>Lempar umpan dari mode Mancing. Setiap ikan yang berhasil ditarik akan tercatat di sini.</span>':'<b>Ikan tidak ditemukan</b><span>Coba nama lain atau ubah filter.</span>');
    group.append(row);return;
 }
 const frag=document.createDocumentFragment();
 for(const f of data){
    const item=document.createElement('article');
    if(all){
       const ref=fishSources[f.ref],ob=obisTag(f);
       item.innerHTML='<div><b>'+f.latin+'</b><small>'+f.name+(ob?' · '+ob:'')+'</small></div><span>'+(f.play?'Bisa dipancing':f.art?'Amati':'Referensi')+'</span><a target="_blank" rel="noopener" href="'+ref[2]+'">'+ref[0]+' ↗</a>';
    }else{
       const status=f.log?f.log.cm+' cm':f.play?'Bisa dipancing':'Amati';
       const ob=obisTag(f);
       const footer=f.log?stamp(f.log.at):(ob||fishSources[f.ref][0])+' · '+(here.includes(f)?'Ada di simulasi ini':'Contoh lokasi simulasi');
       const island=f.log?getIsle(f.log.area):here.includes(f)?chosen:homeFor(f)[0];
       item.innerHTML='<div class="specTop"><span class="'+(f.play?'can':'watch')+'">'+svg(f.play?'hook':'eye')+status+'</span>'+(logbook.some(c=>c.species===f.id)&&!isLog?'<i title="Pernah terpancing">'+svg('check')+'</i>':'')+'</div><div class="specImage"></div><b>'+f.name+'</b><em>'+f.latin+'</em><small>'+footer+'</small><button class="fromIsland">'+svg('pin')+place(island)+svg('ne')+'</button>';
       item.querySelector('.specImage').append(portrait(f,380));
       const btn=item.querySelector('button');btn.title='Lihat di peta · '+place(island);
       btn.onclick=()=>{
           $('fishBook').close();if(trip)endTrip(true);else if(angler)quitFishing(true);else if(!atlasMode)backToMap();
           selectIsland(island,'near')
       };
    }
    frag.appendChild(item)
 }
 group.append(frag);
}
function setupBook(){
 readLog();updateCounts();
 $('mapGuide').onclick=()=>showBook('guide');
 $('bookClose').onclick=()=>$('fishBook').close();
 $('fishBook').addEventListener('close',()=>{last=0;dirty=mirrorNeeded=mapNeedsPaint=mapActive=true;warmup=1});
 $('fishBook').addEventListener('click',e=>{if(e.target===$('fishBook')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}});
 $('findSpecies').oninput=showEntries;
 $('onlyCatch').onclick=()=>{catchableOnly=!catchableOnly;showEntries()};
 $('fishCSV').onclick=fishCSV;
 $('citeBtn').onclick=()=>{$('refPane').hidden=false;$('refPane').scrollTop=0;$('backBook').focus()};
 $('backBook').onclick=()=>{$('refPane').hidden=true;$('citeBtn').focus()};
 for(const el of document.querySelectorAll('[data-tab]'))el.onclick=()=>{
    tabMode=el.dataset.tab;$('findSpecies').value='';catchableOnly=false;showEntries()
 };
 $('fishBook').addEventListener('cancel',e=>{if(!$('refPane').hidden){e.preventDefault();$('backBook').click()}})
}
