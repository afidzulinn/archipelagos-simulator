// A single Web Audio graph. No downloads, autoplay or audio capture.
const soundKey='pelagos.sound.v1';
let sound=null,muted=false;
try{muted=localStorage.getItem(soundKey)==='off'}catch{}
const AudioEngine=window.AudioContext||window.webkitAudioContext;
Object.assign(icons,{
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 sky:'<path d="M5 10a5 5 0 1 1 9-2M8 2v1M2 8H1m2-5 1 1m10 0 1-1M8 20a4 4 0 1 1 1-8 5.5 5.5 0 0 1 10.5 1 3.5 3.5 0 0 1 0 7Z"/>'
});
function soundControls(){
 for(const b of document.querySelectorAll('[data-audio]')){
    const enabled=AudioEngine&&!muted;
    b.innerHTML=svg(enabled?'sound':'mute');b.disabled=!AudioEngine;
    b.title=!AudioEngine?'Audio tidak tersedia':(enabled?'Bisukan':'Aktifkan')+' suara';
    b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(!!enabled));
    b.onclick=()=>{
       muted=!muted;
       try{localStorage.setItem(soundKey,muted?'off':'on')}catch{}
       soundControls();startAudio();updateSound(true);
       if(!muted)effect('hello');
       $('scene').focus()
    }
 }
}
function buildSound(ctx){
 const gain=(dest,value=0)=>{
    const g=ctx.createGain();g.gain.value=value;g.connect(dest);return g
 };
 const filter=(dest,type,hz,q=.65)=>{
    const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(dest);return f
 };
 const master=gain(ctx.destination),water=filter(master,'lowpass',16500);
 const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=buffer.getChannelData(0);
 const rand=prng(9714);
 for(let j=0;j<data.length;j++)data[j]=rand()*2-1;
 function noiseLayer(type,hz,rate){
    const level=gain(water),band=filter(level,type,hz),src=ctx.createBufferSource();
    src.buffer=buffer;src.loop=true;src.playbackRate.value=rate;src.connect(band);src.start(0,rand()*2);
    return {volume:level.gain,hz:band.frequency}
 }
 const surf=noiseLayer('bandpass',610,.86),gust=noiseLayer('lowpass',340,1.13);
 const rain=noiseLayer('highpass',2050,.97),wake=noiseLayer('bandpass',1140,1.21);
 const engine=gain(water),motors=[1,2.03,3.01].map((n,j)=>{
    const o=ctx.createOscillator();
    o.type=j===1?'triangle':'sine';o.frequency.value=46*n;
    o.connect(gain(engine,[.55,.31,.13][j]));o.start();
    return o.frequency
 });
 // Short one-shots have finite envelopes. Source nodes stop and disconnect.
 function note(start,seconds,lo,hi,level,type='sine',direct=false){
    const env=gain(direct?master:water);
    let src,param;
    if(type==='noise'){
       src=ctx.createBufferSource();src.buffer=buffer;
       const band=filter(env,'bandpass',lo,.83);param=band.frequency;src.connect(band)
    }else{
       src=ctx.createOscillator();src.type=type;src.connect(env);param=src.frequency
    }
    param.setValueAtTime(lo,start);param.exponentialRampToValueAtTime(hi,start+seconds);
    env.gain.setValueAtTime(.00001,start);
    env.gain.linearRampToValueAtTime(level,start+Math.min(seconds*.17,.052));
    env.gain.exponentialRampToValueAtTime(.00001,start+seconds);
    src.onended=()=>{src.disconnect();env.disconnect()};
    src.start(start);src.stop(start+seconds+.01)
 }
 return {ctx,master:master.gain,water:water.frequency,surf,gust,rain,wake,engine:engine.gain,motors,note,
   tick:-1,step:0,gull:3,breathe:0,sub:false,quiet:true}
}
function startAudio(){
 if(!AudioEngine||muted||document.hidden)return;
 try{
    if(!sound)sound=buildSound(new AudioEngine());
    if(sound.ctx.state!=='running')sound.ctx.resume().catch(()=>{});
    updateSound(true)
 }catch{muted=true;soundControls()}
}
function effect(type){
 if(!sound||muted||atlasMode||document.hidden||paused||bookOpen())return;
 const {ctx,note}=sound,t=ctx.currentTime;
 if(type==='splash'){
    note(t,.46,1900,265,.32,'noise');
    note(t+.035,.13,260,530,.063);note(t+.093,.11,447,718,.036)
 }else if(type==='gull'){
    for(const j of [0,1]){
       const a=t+j*.43,f=940+110*j;
       note(a,.115,f*.68,f,.023,'triangle');note(a+.071,.37,f,f*.52,.022,'triangle')
    }
 }else if(type==='breath'){
    note(t,1.37,730,147,.27,'noise',true);
    for(let j=0;j<11;j++){
       const f=230+Math.random()*420;
       note(t+.091*j,.115,f,f*1.94,.016+Math.random()*.015,'sine',true)
    }
 }else if(type==='cast')note(t,.42,470,2960,.13,'noise');
 else if(type==='bite'){note(t,.24,970,1180,.069);note(t+.13,.32,1370,1100,.043)}
 else if(type==='hello'||type==='catch'){
    const notes=type==='catch'?[523,659,784,1046]:[523,784];
    notes.forEach((f,k)=>note(t+.082*k,.39,f,f,.052))
 }
}
function updateSound(force=false){
 if(!sound)return;
 const s=sound,t=s.ctx.currentTime;
 const quiet=muted||atlasMode||paused||document.hidden||bookOpen()||!!(trip&&!$('tripManual').hidden);
 if(s.quiet!==quiet){
    s.quiet=quiet;s.master.setTargetAtTime(quiet?0:.58,t,quiet?.018:.13)
 }
 if(quiet||!force&&t-s.tick<.055)return;
 s.tick=t;
 const set=(param,v,seconds=.14)=>param.setTargetAtTime(v,t,seconds);
 const dive=!!trip?.sub,sea=U.waveSize.value,air=U.wind.value;
 const distance=cruise?(cruise.coastRange??0)*NAV:Math.abs(local3.coastD(view.position.x,view.position.z));
 const shore=1-smooth(2,43,distance);
 const lap=.48+.29*Math.sin(clock*1.31)+.19*Math.cos(clock*2.31);
 const power=cruise?Math.min(1,Math.abs(cruise.speed)/48):0;
 const turbo=cruise&&(keys.has('Boost')||keys.has('ShiftLeft')||keys.has('ShiftRight'));
 set(s.water,dive?340:16500,.085);
 set(s.surf.volume,(.09+.43*shore)*(.45+sea*.63)*(.49+lap));
 set(s.surf.hz,290+lap*690+sea*155);
 set(s.gust.volume,.18+.24*air+.19*power);set(s.gust.hz,110+air*(170+68*Math.sin(t*.55)));
 set(s.rain.volume,U.storm.value*.082);
 set(s.wake.volume,.25*power);set(s.engine,cruise?.081+.116*power:0,.071);
 const rpm=43+power*(turbo?149:116)+1.1*Math.sin(23*t);
 s.motors.forEach((p,k)=>set(p,rpm*[1,2.03,3.01][k],.083));
 if(dive!==s.sub){s.sub=dive;s.breathe=t;effect('splash')}
 if(dive&&t>=s.breathe){effect('breath');s.breathe=t+3.85;trip.exhale=clock}
 if(!dive&&shore>.42&&U.daytime.value>.43&&t>s.gull&&U.storm.value<.5){
    effect('gull');s.gull=t+14+Math.random()*24
 }
 if(trip&&!cruise&&!dive&&Math.hypot(trip.vx,trip.vz)>.56&&t>s.step){
    const wet=trip.wet&&!trip.onDeck;
    s.note(t,wet?.32:.136,wet?1620:trip.onDeck?550:374,wet?460:102,trip.riding?.032:.13,'noise');
    s.step=t+(trip.riding?.18:wet?.53:Math.hypot(trip.vx,trip.vz)>3?.236:.36)
 }
 if(angler?.holding&&angler.stage==='fight'&&t>s.step){
    s.note(t,.05,1030,664,.026,'triangle');s.step=t+.096
 }
}
const climate=[
 ['Cerah',.39,.75,.8,0],['Berawan',.99,1,1,0],
 ['Hujan tropis',1.15,1.3,1.15,1],['Angin muson',1.04,1.85,1.95,.46]
];
function setWeather(index){
 const [name,clouds,wind,wave,rain]=climate[index];
 U.storm.value=rain;U.cloudiness.value=clouds;U.wind.value=wind;
 if(trip)trip.wave=wave;
 U.waveSize.value=trip?Math.min(1.32,wave):wave;
 rangeMap.height.show(wave);rangeMap.ripples.show(wind);rangeMap.clouds.show(clouds);
 $('climate').value=index;$('tripWeather').title=name+' · Ganti cuaca';
 $('tripWeather').setAttribute('aria-label',$('tripWeather').title);
 dirty=mirrorNeeded=true
}
function setupAmbience(){
 soundControls();
 climate.forEach(([name],k)=>$('climate').add(new Option(name,k)));
 $('climate').onchange=e=>setWeather(+e.target.value);
 $('tripWeather').onclick=()=>{
    const idx=(Number($('climate').value)+1)%climate.length;
    setWeather(idx);boatMessage(climate[idx][0],1500)
 };
 setWeather(0);
 document.addEventListener('visibilitychange',()=>{
    updateSound(true);
    if(document.hidden)sound?.ctx.suspend().catch(()=>{});
    else if(sound&&!atlasMode)startAudio()
 });
 document.addEventListener('pointerdown',()=>{
    if(!atlasMode&&sound?.ctx.state!=='running')startAudio()
 },{passive:true})
}
