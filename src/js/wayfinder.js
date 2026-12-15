let speckCtx,dotsInWater;
function sizeTrip(){
 const el=$('plankton'),d=Math.min(1.25,devicePixelRatio||1,1220/innerWidth);
 el.width=Math.round(innerWidth*d);el.height=Math.round(innerHeight*d);
 speckCtx=el.getContext('2d');speckCtx.setTransform(d,0,0,d,0,0);
 const r=prng(chosen.id*876);
 dotsInWater=Array.from({length:115},()=>[r(),r(),r(),r()]);
}
function drawSwirl(){
 const w=innerWidth,h=innerHeight,g=speckCtx,t=clock;
 g.clearRect(0,0,w,h);
 if(!trip.sub)return;
 const wrap=v=>v-Math.floor(v);
 for(const [x,y,r,f] of dotsInWater){
    const bubble=f>.883,scale=bubble?1+r*4:.47+r*.91;
    const rise=wrap((t-(trip.exhale??trip.since))/3.85-.17*y);
    const X=bubble?w*(.68+x*.16+rise*.076+Math.sin(t*3+x*33)*.012):w*wrap(x-trip.heading*.54+Math.sin(t*.89+x*43)*.012+t*.0021);
    const Y=bubble?h*(1.06-rise*1.61-.15*trip.pitch):h*wrap(y+trip.pitch*.6-t*(.008+.015*r));
    g.beginPath();g.arc(X,Y,scale,0,TAU);
    if(bubble){g.strokeStyle='#edffff78';g.lineWidth=.68;g.stroke();g.beginPath();g.arc(X-.3*scale,Y-.32*scale,.23*scale,0,TAU)}
    g.fillStyle=bubble?'#fcffffaf':r>.7?'#e1ffff8a':'#dbffff3f';g.fill();
 }
}
function miniChart(){
 const canvas=$('compassMap'),g=canvas.getContext('2d'),a=trip,town=local3.town;
 const side=Math.max(30,Math.min(local3.L*1.04,Math.max(local3.span*1.27,72,Math.hypot(a.x,a.z)*2.48)));
 let x=a.x*.25,z=a.z*.25;
 const focus=a.sub&&local3.span>80;
 if(focus){x=a.x*.55;z=a.z*.55}
 const k=344/side;
 a.map={x,z,side};
 g.clearRect(0,0,344,344);
 const pix=p=>[172+(p[0]-x)*k,172+(p[1]-z)*k];
 const color=g.createRadialGradient(140,125,5,172,172,226);
 color.addColorStop(0,'#145664e8');color.addColorStop(1,'#072638fa');g.fillStyle=color;g.fillRect(0,0,344,344);
 g.beginPath();for(const p of town.ring)g.lineTo(...pix(p));g.closePath();g.lineJoin='round';
 g.strokeStyle='#289897';g.lineWidth=15;g.stroke();g.strokeStyle='#eac490';g.lineWidth=5;g.stroke();g.fillStyle='#638465';g.fill();
 for(const [u,v] of town.roads)path(g,[pix(u),pix(v)],'#efe7cbab',2);
 for(const p of town.homes){const [x,y]=pix(p.p);g.fillStyle='#ebbc96';g.fillRect(x-1.55,y-1.55,3.1,3.1)}
 for(const deck of local3.decks)path(g,[pix(deck.a),pix(deck.b)],'#f6cb91',3);
 for(const o of local3.places)circle(g,...pix(o.p),6,'#84efc9','#133542',2);
 const wreck=local3.wreck,[wx,wz]=pix([wreck.x,wreck.z]);
 g.fillStyle='#ff9767';g.strokeStyle='#fff4d8';g.lineWidth=2;g.beginPath();g.moveTo(wx,wz-10);g.lineTo(wx+10,wz);g.lineTo(wx,wz+10);g.lineTo(wx-10,wz);g.closePath();g.fill();g.stroke();
 for(const spot of local3.spots){const [X,Z]=pix([spot.x,spot.z]);circle(g,X,Z,9,'#09b6d8','#c6faff',2.1)}
 if(town.wardRef)drawPennant(g,...pix(town.wardRef),1.55);
 circle(g,...pix(town.center),6,'#ffac68','#fff4d8',2);
 const [cx,cy]=pix([a.x,a.z]);g.save();g.translate(cx,cy);g.rotate(a.heading);
 g.beginPath();g.moveTo(0,-19);g.lineTo(11,14);g.lineTo(0,9);g.lineTo(-11,14);g.closePath();g.strokeStyle='#002731';g.lineWidth=5;g.stroke();g.fillStyle='white';g.fill();g.restore();
 g.textAlign='center';g.fillStyle='#fff';g.font='bold 19px DM,Arial';g.shadowBlur=6;g.shadowColor='#001822';g.fillText('U',172,27);g.shadowBlur=0
}
function refreshTrip(dt,force){
 const a=trip;
 if(a.sub||force)drawSwirl();
 if(!force&&a.time-(a.lastUI||0)<.080)return;
 a.lastUI=a.time;
 const turn=((a.heading/TAU%1)+1)%1;
 const text=(id,msg)=>{if($(id).textContent!==msg)$(id).textContent=msg};
 text('course',String(Math.round(turn*360)%360).padStart(3,'0')+'°');
 text('bearing',['U','TL','T','TG','S','BD','B','BL'][Math.round(turn*8)%8]);
 const water=local3.ground(a.x,a.z)<-.32&&deckHeight(a.x,a.z)<.0;
 text('walkType',a.sub?'Selam scuba':water?'Berenang':'Jalan kaki');
 text('nearTag',a.sub?'Terumbu '+(a.spot+1)+' / '+local3.spots.length:tagFor(chosen));
 $('heightBox').hidden=!water&&!a.sub;
 $('vertical').firstElementChild.disabled=!a.sub;
 text('depthValue',localNum(Math.max(-a.y,0))+' m');
 text('moveHelp',innerWidth<731?(a.sub?'Seret untuk melihat · Tahan ↑ atau ↓':'Seret layar untuk melihat sekeliling'):a.sub?'WASD  berenang   ·   Q  turun   ·   E  naik   ·   Seret untuk melihat':'WASD  bergerak   ·   Shift  lari   ·   Seret untuk melihat');
 for(const [id,mode] of [['toShore','shore'],['toVillage','center'],['toReef','reef']]){
    const p=String(a.sub?mode==='reef'&&a.mode!=='wreck':a.mode===mode&&mode!=='reef');
    if($(id).getAttribute('aria-pressed')!==p)$(id).setAttribute('aria-pressed',p)
 }
 villageStatus(a,water);showTank(a);miniChart()
}
