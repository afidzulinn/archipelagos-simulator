'use strict';
const T=THREE, $=id=>document.getElementById(id);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,x)=>a+(b-a)*x;
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const delay=()=>new Promise(r=>requestAnimationFrame(r));
const v2=(...a)=>new T.Vector2(...a),v3=(...a)=>new T.Vector3(...a);
const COMMON=/*@common.glsl*/;
const shader=(v,f,extra={})=>new T.ShaderMaterial({uniforms:U,vertexShader:COMMON.slice(0,COMMON.indexOf('vec3 finish('))+v,fragmentShader:COMMON+f,...extra});
const shaders={};
function solidMaterial(kind,side){
  return shaders[kind]??(shaders[kind]=shader(/*@solid.vert*/,/*@solid.frag*/,{defines:{[kind]:1},side}));
}
const waveTable=[ // direction clockwise from shore normal, amplitude and wavelength in metres
  [15,.161,12.3],[-28,.094,7.66],[52,.071,5.9],[-6,.061,4.42],
  [87,.039,3.39],[-54,.033,2.42],[30,.028,1.88],[136,.018,1.44],
  [6,.014,1.05],[-42,.008,.78]
].map(([a,h,l])=>new T.Vector4(Math.sin(a*Math.PI/180),Math.cos(a*Math.PI/180),h,2*Math.PI/l));
function surface(x,z,t){
  let y=0;for(let i=0;i<waveTable.length;i++){
    const w=waveTable[i];
    y+=w.z*Math.sin(w.w*(x*w.x+z*w.y)-Math.sqrt(9.81*w.w)*t+i*4.31)
  }
  return y*U.waveSize.value;
}
const near=.078,far=2450;
const U=Object.fromEntries(Object.entries({
   boatVector:new T.Vector4(),wakeSize:0,sailing:0,stallSign:null,jettyLetter:null,angling:0,fieldSide:1,waveSize:1,wind:1,sparks:1.12,bubbles:1.,clarity:1,tm:0,
   viewport:v2(1,1),clipPlanes:v2(near,far),heading:v2(0,-1),waves:waveTable,
   invProjection:new T.Matrix4(),mirrorVP:new T.Matrix4(),mirrorPass:false,useMirror:true,
   rain:Array.from({length:4},()=>v3(0,0,-30)),rainActive:false,finalColor:null,
   lightZ:null,shadowsOn:false,lightVP:new T.Matrix4(),atlas:null,beach:null,weather:null,ripple:null,coast:null,mineral:null,
   background:null,sceneZ:null,reflected:null,cloudiness:.85,storm:0,
   sun:v3(),sunlight:v3(),daytime:1,amber:.5
}).map(([k,value])=>[k,{value}]));
const coasts=[];
let palms,outputRT,postScene,renderer,gl,world,controls,view,refCamera,mainRT,mirrorRT,reef,land,sail,gulls,oceanSurface,sea,composite;
let stopped=false,paused=false,capture=false,dirty=true,frameIndex=0,mirrorNeeded=true,photoMode=false;
let hour=13.8,targetHour=hour,autoTime=false,speed=1,quality='auto',scale=1,detail=1;
let clock=3.8,last=0,secs=0,fpsCount=0,realFPS=0,warmup=2,over=0,under=0;
let camPresets=[
 ['Teluk Karang',[0,2.63,12.5]],
 ['Laut Lepas',[.94,1.33,5.32]],
 ['Laguna',[3.4,12,4.89]],
 ['Gugus Pulau',[-3.87,1.72,5.5]]
];
const timePresets=[['Pagi',7.41,'sunrise'],['Siang',12.5,'sun'],['Senja',17+1/3,'sunset'],['Malam',21,'moon']];
let cameraMode=0,tween=null;
const fallback=reason=>{
 stopped=true; const root=$('loading');
 root.hidden=false; root.classList.add('fail');
 $('status').textContent=reason;
};
function setSun(h){
   const ang=(h-6)*Math.PI/12,al=Math.sin(ang);
   const day=smooth(-.112,.086,al),dusk=1.-smooth(.004,.54,Math.abs(al));
   const y=lerp(.105+.126*Math.abs(al),Math.max(.007,al*.86),day);
   const az=lerp(-.31,.308*Math.cos(ang),day)*Math.min(1,view.aspect*1.18);
   const radius=Math.sqrt(Math.max(.001,1-y*y));
   U.sun.value.set(Math.sin(az)*radius,y,-Math.cos(az)*radius);
   U.daytime.value=day;U.amber.value=dusk;
   U.sunlight.value.set(lerp(.066,1.46+.69*dusk,day),lerp(.11,1.39-.50*dusk,day),lerp(.213,1.24-1.094*dusk,day)).multiplyScalar(1-.53*U.storm.value);
}
function generateOcean(cols,rows){
   const g=new T.BufferGeometry();
   const pos=new Float32Array((cols+1)*(rows+1)*3);
   const index=(cols+1)*(rows+1)<65536?new Uint16Array(cols*rows*6):new Uint32Array(cols*rows*6);
   let k=0,t=0;
   // Symmetric radial mesh supports close-ups as well as overhead views.
   for(let j=0;j<=rows;j++){
      const v=j/rows,rad=.01+1.42*v+47*v*v+2740*Math.pow(v,17);
      for(let i=0;i<=cols;i++){
         const a=(i/cols-.5)*2;
         pos[k++]=a*(1.33+1.812*a*a);pos[k++]=rad;pos[k++]=0;
         if(i*j){
            const p=j*(cols+1)+i;
            index[t++]=p-cols-2;index[t++]=p-1;index[t++]=p;
            index[t++]=p;index[t++]=p-cols-1;index[t++]=p-cols-2;
         }
      }
   }
   g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(index,1));return g;
}
const screenVertex=`
uniform mat4 invProjection;
varying vec3 worldRay;
void main(){
  vec4 p=invProjection*vec4(position.xy,1.,1.);
  worldRay=p.xyz*mat3(viewMatrix);
  gl_Position=vec4(position.xy,.999999,1.);
}`;
function screenMesh(f){
   const m=new T.Mesh(new T.PlaneGeometry(2,2),shader(screenVertex,f,{depthWrite:false,depthTest:false}));
   m.frustumCulled=false;m.renderOrder=-100;return m;
}
function setResolution(force=false){
  const w=atlasMode?566:Math.max(1,innerWidth),h=atlasMode?275:Math.max(1,innerHeight),dpr=Math.min(devicePixelRatio||1,2);
  const ratio=quality==='ultra'?Math.min(Math.max(1.38,dpr),Math.sqrt(4700000/(w*h))):quality==='high'?Math.min(dpr,Math.sqrt(2250000/(w*h))):quality==='low'?Math.min(1,Math.sqrt(590000/(w*h))):Math.min(dpr,Math.sqrt(2073600/(w*h)))*scale;
  const W=Math.round(w*ratio),H=Math.round(h*ratio);
  const level=atlasMode?0:quality==='ultra'?2:(quality==='low'||(quality==='auto'&&scale<.76))?0:1;
  if(force||U.viewport.value.x!==W||U.viewport.value.y!==H||detail!==level){
    if(force||level!==detail){
       const [n,m]=[[178,132],[266,188],[390,268]][level];
       oceanSurface.geometry.dispose();oceanSurface.geometry=generateOcean(n,m);
    }
    detail=level;
    renderer.setSize(W,H,false);U.viewport.value.set(W,H);
    mainRT.setSize(W,H);if(detail>0)outputRT.setSize(W,H);else outputRT.setSize(1,1);
    const r=[.40,.57,.78][detail];mirrorRT.setSize(Math.max(1,Math.round(W*r)),Math.max(1,Math.round(H*r)));
    view.aspect=refCamera.aspect=w/h;
    view.fov=refCamera.fov=trip?(w/h<.9?80:71):(w/h<.9?62:55);
    view.updateProjectionMatrix();refCamera.updateProjectionMatrix();
    U.invProjection.value.copy(view.projectionMatrixInverse);
    dirty=true;mirrorNeeded=true;
    if($('resolution'))$('resolution').textContent=W+' × '+H;
  }
}
function tune(fps){
   if(atlasMode||quality!=='auto'||paused||document.hidden||tween||warmup>0)return;
   // Hysteresis avoids reallocating render targets in response to single slow frames.
   if(fps<52){under++;over=0}
   else if(fps>58.2){over++;under=0}
   else {under=0;over=0}
   if(under>=2&&scale>.48){
      scale=Math.max(.48,scale*clamp(Math.sqrt(fps/58),.76,.938));under=over=0;setResolution();
   }else if(over>=7&&scale<.998){
      scale=Math.min(1.,scale*1.055);over=under=0;setResolution();
   }
}
// Reuse the light-depth pass until the sun changes. The moving hull is well
// outside this short-range shadow frustum. PCF resolves contact under the cliffs.
const lightCam=new T.OrthographicCamera(-22,22,20,-20,.15,104);
const shadowMat=new T.MeshDepthMaterial({side:T.DoubleSide});
const shadowRT=new T.WebGLRenderTarget(1024,1024,{depthBuffer:true});
shadowRT.depthTexture=new T.DepthTexture(1024,1024,T.UnsignedIntType);
shadowRT.depthTexture.compareFunction=T.LessEqualCompare;
shadowRT.depthTexture.minFilter=shadowRT.depthTexture.magFilter=T.LinearFilter;
U.lightZ.value=shadowRT.depthTexture;
const lastSun=v3(0,-2,0);let coastCasters;
function shadow(){
   if(lastSun.distanceToSquared(U.sun.value)<.000018)return;
   lastSun.copy(U.sun.value);
   if(!coastCasters){coastCasters=new T.Scene();coastCasters.add(new T.Mesh(reef.mesh.geometry,shadowMat),new T.Mesh(palms.geometry,shadowMat),new T.Mesh(local3.buildings.geometry,shadowMat))}
   const w=clamp(local3.span*.60,29,270);
   lightCam.left=lightCam.bottom=-w;lightCam.right=lightCam.top=w;lightCam.far=6*w;lightCam.updateProjectionMatrix();
   lightCam.position.copy(U.sun.value).multiplyScalar(2.55*w);
   lightCam.lookAt(0,0,0);lightCam.updateMatrixWorld(true);
   U.lightVP.value.multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse);
   renderer.setRenderTarget(shadowRT);renderer.clear();renderer.render(coastCasters,lightCam)
}
function updateMirror(){
   const p=view.position;
   refCamera.position.set(p.x,-p.y,p.z);
   const target=controls.target;
   refCamera.up.set(0,-1,0);
   refCamera.lookAt(target.x,-target.y,target.z);refCamera.updateMatrixWorld(true);
   U.mirrorVP.value.multiplyMatrices(refCamera.projectionMatrix,refCamera.matrixWorldInverse);
   U.mirrorPass.value=true;
   renderer.setRenderTarget(mirrorRT);renderer.clear();renderer.render(cruise?oceanChart.scene:world,refCamera);
   U.mirrorPass.value=false;mirrorNeeded=false;
}
function draw(){
   const p=view.position;view.updateMatrixWorld();
   U.heading.value.set(controls.target.x-p.x,controls.target.z-p.z).normalize();
   U.shadowsOn.value=!cruise&&!local3.preview;
   setSun(hour);
   if(U.shadowsOn.value){updateFacades();shadow()}
   U.tm.value=clock;
   shoalMesh.visible=!atlasMode&&!cruise;
   const diving=trip&&trip.sub;
   if(garden)garden.visible=!!diving;
   if(shoalMesh.visible){if(diving)reefSchool(clock);else swim(clock)}
   U.rainActive.value=U.rain.value.some(v=>clock-v.z<4.2);
   const x=sail.position.x,z=sail.position.z;
   sail.position.y=surface(x,z,clock)*.61;
   sail.rotation.x=.041*Math.sin(clock*1.39)*U.waveSize.value;
   sail.rotation.z=(surface(x+2,z,clock)-surface(x-2,z,clock))*.132;
   if(!cruise){rockBoats();gulls(clock);animateTown()}
   if(diving){
      renderer.setRenderTarget(mainRT);renderer.clear();renderer.render(cruise?oceanChart.scene:world,view);
   }else if(angler)prepareCastFrame();
   else{
      if(U.useMirror.value&&(mirrorNeeded||detail>0||frameIndex%2===0||paused||tween))updateMirror();
      renderer.setRenderTarget(mainRT);renderer.clear();renderer.render(cruise?oceanChart.scene:world,view);
   }
   renderer.setRenderTarget(detail>0?outputRT:null);renderer.clear();
   if(diving)renderer.render(reefPass,view);else{renderer.render(composite,view);renderer.render(sea,view)}
   if(detail>0){renderer.setRenderTarget(null);renderer.render(postScene,view)}
   if(capture){capture=false;saveShot()}
   frameIndex++;dirty=false
}
function frame(now){
   if(stopped)return;
   requestAnimationFrame(frame);
   const raw=last?Math.max(0,(now-last)*.001):0;
   last=now;
   const dt=Math.min(.075,raw);
   updateSound();
   if(bookOpen())return;
   if(atlasMode){
     if(!mapState.freeze){clock+=speed*dt}
     mapTick(now,dt);
     if((dirty||(!mapState.freeze&&now-lastPreview>67))&&innerWidth>700&&innerHeight>555&&mapState.show){
        loadIsland();
        draw();lastPreview=now;
     }
     return;
   }
   if(!paused){
     clock+=speed*dt;
     if(autoTime){targetHour=(targetHour+dt*.20)%24;hour=targetHour}
   }
   let diff=((targetHour-hour+36)%24)-12;
   if(Math.abs(diff)>.0002){
      hour=(hour+diff*(1.-Math.exp(-dt*5.6))+24)%24;dirty=true;
   }else hour=targetHour;
   if(tween){
     const f=clamp((now-tween.time)/1320,0,1),a=f*f*(3-2*f);
     const s=new T.Spherical(lerp(tween.from.radius,tween.to.radius,a),lerp(tween.from.phi,tween.to.phi,a),lerp(tween.from.theta,tween.to.theta,a));
     controls.target.lerpVectors(tween.a,tween.b,a);view.position.setFromSpherical(s).add(controls.target);
     if(f===1)tween=null;
     dirty=true
   }
   if(trip){walkFrame(dt);}
   else{
   controls.maxPolarAngle=Math.acos(Math.min(.91,(.71+.27*U.waveSize.value)/view.position.distanceTo(controls.target)));
   controls.update();
   // Keep the camera above rocks during a full 360° orbit.
   let yMin=Math.max(.84+.28*U.waveSize.value,floorY(view.position.x,view.position.z)+(local3.coastD(view.position.x,view.position.z)<0?3.6:.94));
   for(const [x,z,sx,sz,y] of rockList){
      if(y<.45)continue;
      const d=Math.hypot((view.position.x-x)/sx,(view.position.z-z)/sz);
      if(d<1.5)yMin=Math.max(yMin,lerp(y+.57,.8,smooth(.91,1.5,d)));
   }
   if(view.position.y<yMin){view.position.y=yMin;view.lookAt(controls.target);dirty=true}
   if(angler)stepFishing(dt);
   }
   if(!paused||dirty||capture||tween){draw();fpsCount++}
   secs+=raw;
   if(secs>=.95){
      realFPS=fpsCount/secs;
      if(warmup>0)warmup--;
      if(!warmup||paused)updateStats();tune(realFPS);fpsCount=0;secs=0;
   }
   if(autoTime)updateTimeUI();
}
async function start(){
   const canvas=$('scene');
   gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
   if(!gl){initMap(true);$('loading').hidden=true;document.body.classList.add('ready');window.addEventListener('resize',()=>resizeMap(false));let last=0;function tick(t){mapTick(t,Math.min(.1,(t-last)*.001));last=t;requestAnimationFrame(tick)}tick(0);return}
   renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false,powerPreference:'high-performance'});
   renderer.autoClear=false;
   renderer.debug.onShaderError=(gl,program,vs,fs)=>{
      console.error(gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs));
      fallback('Shader tidak dapat dikompilasi. Coba perbarui driver grafis atau buka di browser lain.');
   };
   // Allocate the depth comparison texture even when the first view is
   // a lightweight preview or a boat launch, both of which skip shadow().
   renderer.setRenderTarget(shadowRT);renderer.clear();renderer.setRenderTarget(null);
   const loader=new T.TextureLoader();
   await Promise.all(Object.entries(assets).map(async([name,src])=>{
     const tex=await loader.loadAsync(src);tex.flipY=false;tex.wrapS=T.RepeatWrapping;tex.wrapT=name==='weather'?T.ClampToEdgeWrapping:T.RepeatWrapping;
     tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
     tex.colorSpace=T.NoColorSpace;U[name].value=tex;renderer.initTexture(tex)
   }));
   world=new T.Scene();sea=new T.Scene();composite=new T.Scene();
   view=new T.PerspectiveCamera(55,1,near,far);refCamera=view.clone();
   view.position.fromArray(camPresets[0][1]);
   controls=new OrbitControls(view,canvas);
   controls.target.set(0,.16,0);controls.enablePan=false;
   controls.enableDamping=true;controls.dampingFactor=.091;controls.rotateSpeed=.47;
   controls.zoomSpeed=.78;controls.minDistance=2.7;controls.maxDistance=26.5;
   controls.minPolarAngle=.055;controls.maxPolarAngle=1.503;controls.update();
   controls.addEventListener('start',()=>{tween=null;dirty=true});
   controls.addEventListener('change',()=>{dirty=true;mirrorNeeded=true});
   mainRT=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
   mainRT.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
   mirrorRT=new T.WebGLRenderTarget(1,1,{depthBuffer:true,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
   U.background.value=mainRT.texture;U.sceneZ.value=mainRT.depthTexture;U.reflected.value=mirrorRT.texture;
   const sky=screenMesh(/*@sky.frag*/);
   world.add(sky);nauticalSky=sky.clone();
   sail=sailingBoat();gulls=seabirds();makeShoal();if(!mobileMap())loadIsland();
   oceanSurface=new T.Mesh(new T.BufferGeometry(),shader(/*@water.vert*/,/*@water.frag*/,{defines:{WAVE_COUNT:waveTable.length},side:T.DoubleSide}));
   oceanSurface.frustumCulled=false;sea.add(oceanSurface);
   composite.add(screenMesh(`uniform sampler2D background;
      void main(){vec2 uv=gl_FragCoord.xy/viewport; gl_FragColor=vec4(finish(decodeLight(texture2D(background,uv).rgb)),1.);}`));
   outputRT=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
   U.finalColor.value=outputRT.texture;
   postScene=new T.Scene();postScene.add(screenMesh(/*@resolve.frag*/));
   setResolution(true);setupUI();enableRipples(canvas);initMap();
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('Koneksi ke GPU terhenti. Menunggu pemulihan…')});
   canvas.addEventListener('webglcontextrestored',()=>location.reload());
   window.addEventListener('resize',()=>{setResolution();if(atlasMode){if(mobileMap())releaseIsland();resizeMap(false)}else if(trip){sizeTrip()}else{frameIsland();if(angler)sizeRod();else if((cameraMode===0||cameraMode===2)&&!tween)changeCam(cameraMode)}});
   document.addEventListener('visibilitychange',()=>{last=secs=fpsCount=under=over=0;warmup=2;dirty=true});
   if(!mobileMap())draw();mapTick(performance.now(),0);
   if(!stopped){$('loading').hidden=true;document.body.classList.add('ready');requestAnimationFrame(frame)}
}
