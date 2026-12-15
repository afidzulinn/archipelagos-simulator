let steeringBar=null,stallTexture=null;
function keepDistance(){
 const a=trip;
 if(!a||a.sub||cruise||!chosen.settled)return;
 const y=local3.ground(a.x,a.z);
 const wet=y<-.16&&deckHeight(a.x,a.z)<0;
 if(wet&&a.riding)setRide(false);
 return !wet
}
function makeBar(){
 if(steeringBar)return;
 const m=new Form(),alloy=0xb8ccce,grip=0x26353b;
 m.rod([0,-.229,-.304],[0,-.121,-.289],.012,alloy);
 m.rod([-.136,-.121,-.289],[.136,-.121,-.289],.007,alloy);
 m.box(0,-.122,-.286,.042,.021,.031,grip);
 for(const j of [-1,1]){
   m.rod([j*.136,-.121,-.289],[j*.186,-.094,-.244],.008,alloy);
   m.rod([j*.179,-.098,-.25],[j*.284,-.098,-.241],.0123,grip);
   m.rod([j*.175,-.098,-.251],[j*.266,-.114,-.278],.005,alloy);
   m.ball(j*.222,-.095,-.242,.031,.02,.024,0xb56c40);
   m.rod([j*.222,-.098,-.241],[j*.271,-.244,-.125],.027,0xae663c,.035);
   m.rod([j*.22,-.113,-.228],[j*.231,-.132,-.217],.029,0x123754,.03);
   m.rod([j*.016,-.121,-.293],[j*.111,-.214,-.41],.0028,grip)
 }
 m.ball(.149,-.082,-.266,.019,.013,.019,0xe99e32);
 // Brass bell striker, stem display, and woven front basket rim in first-person view.
 m.rod([.149,-.095,-.266],[.149,-.082,-.266],.006,alloy,.006,6);
 m.box(0,-.106,-.284,.052,.018,.034,0x182a34);
 m.box(0,-.192,-.365,.19,.028,.12,0xb48140);
 steeringBar=m.make();world.add(steeringBar);steeringBar.visible=false
}
function syncBar(){
 if(!steeringBar)return;
 steeringBar.visible=!!(trip?.riding&&!trip.sub&&!cruise);
 if(!steeringBar.visible)return;
 const a=trip;
 steeringBar.quaternion.copy(view.quaternion);
 steeringBar.position.copy(view.position);
 const t=Math.sin(a.phase*.31)*Math.min(1,Math.hypot(a.vx,a.vz)/4);
 steeringBar.translateY(view.aspect<.8?-.037:-.035);
 steeringBar.rotateZ(.025*t);
 if(view.aspect<1.27)steeringBar.scale.set(.71,1,1);else steeringBar.scale.set(1,1,1)
}
function setRide(enabled){
 if(!trip)return;
 if(enabled&&(!chosen.settled||cruise||trip.sub||!keepDistance()))return;
 if(enabled)makeBar();
 trip.riding=!!enabled;trip.steer=0;
 if(enabled)trip.shop=null;
 clearMovement();syncBar();trip.lastUI=-1;
 $('ride').setAttribute('aria-pressed',String(trip.riding));say('rideLabel',enabled?'Turun':'Sepeda');
 if(enabled)boatMessage('A / D atau tuas untuk berbelok',1900)
}
function villageStatus(a,water){
 if(local3.dish&&(!a.shop||a.time-a.dishTime>10)){tidyGroup(local3.dish);local3.dish=null}
 const visible=chosen.settled&&!water&&!a.sub&&!cruise;
 $('villageActions').hidden=!visible;
 if(!visible)return;
 const shopping=a.shop&&Math.hypot(a.x-a.shop.p[0],a.z-a.shop.p[1])<2.18;
 if(!shopping)a.shop=null;
 $('eatHere').hidden=!shopping;
 $('visitShop').hidden=!local3.shops.length||!!shopping;
 $('ride').hidden=!!shopping;
 $('leaveShop').hidden=!shopping;
 let target=null,dist=1.58;
 if(!a.riding&&!shopping)for(const w of local3.walkers||[]){
    if(!w.visible)continue;
    let d=Math.hypot(w.x-a.x,w.z-a.z);
    if(d<dist){target=w;dist=d}
 }
 a.contact=target;
 $('waveHi').hidden=!!shopping||!!a.riding;
 $('waveHi').disabled=!target;
 if(target)say('greet','Sapa '+target.name.toLowerCase());else say('greet','Sapa');
 if(a.riding){say('walkType','Bersepeda');say('moveHelp',innerWidth<731?'Tuas untuk bersepeda · Seret untuk melihat':'W / S   Kayuh & rem    ·    A / D   Belok    ·    B   Turun')}
 if(shopping){say('walkType','Warung pesisir');say('moveHelp','Pilih hidangan atau berjalan untuk meninggalkan warung')}
}
function shopFronts(){
 const m=new Form();
 if(!stallTexture){
   const el=document.createElement('canvas');el.width=768;el.height=144;
   const g=el.getContext('2d');g.fillStyle='#073c3d';g.fillRect(0,0,768,144);
   g.fillStyle='#ffc06d';g.fillRect(1,4,766,5);g.fillRect(1,135,766,5);
   g.textAlign='center';g.fillStyle='#ffebc1';g.font='bold 67px Georgia';g.fillText('Warung Pesisir',384,94);
   g.fillStyle='#ffb85d';for(const i of [60,708]){g.beginPath();g.arc(i,70,13,0,TAU);g.fill()}
   stallTexture=new T.CanvasTexture(el);stallTexture.anisotropy=4
 }
 U.stallSign.value=stallTexture;
 for(const shop of local3.shops){
    const {p,dx,dz,w,base}=shop;
    const pt=(u,y,v)=>[p[0]+dx*v+dz*u,base+y,p[1]+dz*v-dx*u];
    const v=m.pts.length/3;
    for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]])m.vertex(...pt((x-.5)*Math.min(1.03,1.876*w),.798+.148*y,.314),[1,1,1],-5.,0,x,y);
    m.quad(v,v+1,v+2,v+3);
    const dark=0x483329;
    for(const i of [-1,1]){
       m.rod(pt(.309*i,.691,.274),pt(.309*i,.93,.274),.011,dark);
       m.ball(...pt(.297*i,.69,.214),.031,.046,.031,0xffc45b);
       const fruit=pt(.292*i,.398,.225);m.ball(...fruit,.055,.053,.052,0x8fa041,9,6);
       m.rod(fruit,pt(.292*i+.029,.524,.216),.004,0xfdf5ec)
    }
 }
 const sign=m.make('FOLIAGE');local3.people.add(sign)
}
function visitFood(){
 if(!trip||!local3.shops.length||trip.sub||cruise)return;
 const a=trip;setRide(false);$('tripNote').hidden=true;
 let best=Infinity,coord=null;
 for(const shop of local3.shops){
    const {p,dx,dz}=shop;
    for(let r of [1.79,1.58,1.385,1.24,1.046,.881,.734,.604])for(let offset of [0,.13,-.13,.27,-.27]){
       const x=p[0]+dx*r+dz*offset,z=p[1]+dz*r-dx*offset;
       const h=local3.ground(x,z);
       if(h<.18||closeEnough(x,z))continue;
       const score=Math.hypot(x-a.x,z-a.z)*.031+Math.abs(h-shop.base)*3+Math.abs(offset)*.33+Math.abs((view.aspect<.74?1.58:1.24)-r);
       if(score<best){best=score;coord={shop,x,z,h}}
    }
 }
 if(!coord){boatMessage('Ikuti gang utama menuju warung');return}
 const {shop,x,z,h}=coord;
 a.x=x;a.z=z;a.y=h+.605;a.mode='store';a.shop=shop;
 a.heading=Math.atan2(shop.p[0]-x,z-shop.p[1]);a.pitch=Math.atan2(shop.base+.522-a.y,Math.hypot(x-shop.p[0],z-shop.p[1]));
 orientTrip(0,true)
}
function greetings(){
 const npc=trip.contact;if(!npc)return;
 const lines=['Selamat datang di '+place(chosen)+'! Warung ada di gang utama.','Pemandangan dari dermaga bagus sekali saat senja.','Coba naik sepeda untuk keliling kampung.','Tadi ada ikan di dekat perahu. Coba menu Mancing di peta.','Dari pantai, pilih Terumbu untuk melihat penyu.','Ada es kelapa dan ikan bakar. Silakan mampir!','Hati-hati di belokan. Sampai ketemu di pantai!'];
 const previous=Math.max(0,(npc.greetUntil||0)-clock);
 npc.greetStart=clock;npc.greetUntil=clock+3.3;
 if(npc.route)npc.offset-=(npc.greetUntil-clock-previous)*npc.velocity;
 const dist=o=>Math.hypot(o.p[0]-npc.x,o.p[1]-npc.z);
 const poi=local3.town.poi.filter(o=>dist(o)<15&&!o.illustrative).sort((a,b)=>dist(a)-dist(b))[0];
 const hint=poi?'Di dekat sini ada '+poi.name+'.':local3.town.bridge?'Coba lintasi '+tagFor(chosen)+' ke '+place(getIsle(islandDetail[chosen.id].to))+'.':chosen.id===48?'Sudah mampir ke penangkaran penyu di Pramuka?':chosen.id===42?'Ada Pantai Pasir Perawan di sisi utara Pari.':'Selamat datang di '+place(chosen)+'!';
 boatMessage(npc.name+' · '+(npc.kind===5||npc.hello?lines[npc.kind]:hint),4100);
 npc.hello=!npc.hello;effect('hello')
}
function serveDish(drink){
 const a=trip;if(!a?.shop)return;
 if(local3.dish)tidyGroup(local3.dish);
 const {p,dx,dz,base}=a.shop,m=new Form();
 if(drink){
    m.ball(0,.066,0,.072,.076,.075,0x89ad36,13,9);
    m.ball(0,.124,0,.057,.023,.056,0xf5e7ab);
    m.ball(0,.144,0,.04,.007,.041,0xe2f4de);
    m.rod([0,.143,0],[.024,.218,0],.006,0xf35c40);
    m.rod([.024,.218,0],[.053,.226,0],.006,0xf35c40)
 }else{
    m.ball(0,.012,0,.149,.015,.097,0xfff3cb,16,5);
    m.ball(0,.022,0,.131,.007,.08,0x426b32,12);
    m.ball(.024,.032,0,.084,.027,.044,0xbc6b2f,13,7);
    m.face([-.039,.036,.006],[-.111,.043,.037],[-.102,.044,-.037],null,0xa74c24);
    m.ball(.075,.052,.016,.007,.005,.007,0x412a19);
    for(let n=0;n<3;n++)m.rod([-.029+n*.029,.054,-.022],[-.011+n*.029,.054,.02],.004,0x61291e);
    for(let n=0;n<3;n++)m.ball(-.039+n*.038,.037,-.049,.018,.015,.016,[0xd04c2e,0x86bd49,0xf4cb4b][n])
 }
 const model=m.make();local3.dish=model;local3.people.add(model);
 rigPosition(model,p[0]+dx*.166,base+.357,p[1]+dz*.166,Math.atan2(dx,dz));
 a.dishTime=a.time;a.pitch-=a.pitch>-.155?.077:0;
 boatMessage(drink?'Es kelapa siap. Selamat menikmati!':'Ikan bakar dan sambal sudah siap!',2100)
}
function setupTown(){
 $('ride').onclick=()=>setRide(!trip.riding);
 $('visitShop').onclick=visitFood;$('waveHi').onclick=greetings;
 $('leaveShop').onclick=()=>{moveTo('center')};
 $('coconut').onclick=()=>serveDish(true);
 $('lunch').onclick=()=>serveDish(false)
}
