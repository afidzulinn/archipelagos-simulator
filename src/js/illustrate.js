// Procedurally painted lateral profiles shared by the guide and the animated meshes.
const fw=512,fh=320;
let finAtlas=null;
function paintFish(g,f){
   const [back,side,accent]=f.colors,kind=f.motif,rand=prng(4531+f.id);
   const round=kind==='clown'||kind==='dots'||kind==='tiger'||kind==='three';
   const path=(d,fill,stroke,w=1.2)=>{
      const p=typeof d==='string'?new Path2D(d):d;
      if(fill){g.fillStyle=fill;g.fill(p)} if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke(p)}
   };
   const line=(d,c,w)=>path(d,null,c,w);
   const oval=(x,y,r,ry,c)=>{g.beginPath();g.ellipse(x,y,r,ry,0,0,Math.PI*2);g.fillStyle=c;g.fill()};
   const grad=(x,y,a,b,cols)=>{const p=g.createLinearGradient(x,y,a,b);for(const [s,c] of cols)p.addColorStop(s,c);return p};
   const fin=round?back:accent;
   g.save();g.translate(0,160);g.scale(1,Math.min(1.51,f.ratio));
   g.lineJoin='round';g.lineCap='round';
   const fluke=round?'M376 -17 Q422 -28 471 -58 C504 -44 508 40 476 55 Q424 37 374 18Z':
      'M369 -16 C418 -11 446 -60 502 -84 Q497 -66 452 1 Q478 39 500 79 C450 66 419 20 373 16Z';
   const edge='#26363d91';
   const finpaint=grad(371,0,500,0,[[0,side],[.64,fin],[1,fin+'ee']]);
   path(fluke,finpaint,edge,2);
   g.save();g.clip(new Path2D(fluke));
   for(let j=-12;j<=12;j++)line('M388 '+(j*.47)+' Q441 '+(j*1.51)+' 503 '+(j*7.2),j%2?'#0616203d':'#fff4',1.5);
   if(kind==='clown')line(fluke,'#241b1e',12);
   g.restore();
   const dorsal='M100 -43 L134 -74 L138 -67 L155 -84 L158 -72 L177 -88 Q230 -76 253 -78 Q270 -78 284 -64 Q318 -68 345 -50 L362 -26 L282 -18Z';
   const ventral='M138 44 Q162 79 226 81 L195 45 M233 49 Q280 68 337 47 L352 28 L265 15Z';
   path(dorsal,grad(0,-80,0,-35,[[0,kind==='jack'?accent:back],[1,side]]),edge);
   path(ventral,grad(0,30,0,74,[[0,side],[1,kind==='clown'?back:fin]]),edge);
   g.save();g.clip(new Path2D(dorsal+ventral));
   for(let j=90;j<370;j+=7){line('M'+j+' -34 l32 -60 M'+j+' 28 l30 60',j%2?'#0003':'#fff5',1.6)}
   g.restore();
   const body=new Path2D('M13 2 Q22 -8 39 -17 C99 -65 150 -71 226 -59 C296 -48 333 -16 399 -15 L404 14 C338 15 296 41 238 57 Q127 81 36 22 Q10 15 13 2Z');
   path(body,grad(0,-63,0,62,[[0,back],[.23,back],[.59,side],[.85,side],[1,'#faf6cd']]),edge,2.5);
   g.save();g.clip(body);
   if(kind==='stripe'||kind==='chin'||kind==='thread'||kind==='moon'){
     path('M56 -9 Q200 -24 411 -9 L411 6 Q207 4 58 7 Z',accent);
     if(kind==='thread'||kind==='moon')for(let j=0;j<3;j++)line('M86 '+(28+j*11)+' Q186 '+(34+j*14)+' 371 '+(8+j*5),accent,4);
   }
   if(kind==='saddle'||kind==='yellowback')path('M180 -68 Q309 '+(kind==='saddle'?-38:14)+' 433 -5 L418 -72Z',accent);
   if(kind==='clown'){
      for(const [x,w] of [[91,28],[205,40],[328,19]]){
        path('M'+x+' -80 q-35 48 0 78 q-10 36 7 80 l'+w+' 0 q-20 -52 -6 -77 q-29 -60 4 -81Z','#fff8f0','#252121',7)
      }
      line(body,'#201919',6)
   }
   if(kind==='bars'||kind==='eight'||kind==='tiger'||kind==='band'||kind==='maker'||kind==='pike'){
      const n=kind==='bars'?5:kind==='eight'?8:kind==='tiger'?6:kind==='band'?2:12;
      for(let j=0;j<n;j++){
        const x=(kind==='bars'?100:63)+j*(kind==='bars'?57:kind==='band'?143:302/n);
        const length=n>8?46+rand()*21:n===6?103:158;
        const y=n>8?-78:n===6?-86:-75;
        line('M'+(x+15)+' '+y+' q-23 '+(length*.55)+' -4 '+length,kind==='band'?'#272431de':kind==='tiger'?'#7b2717bd':accent,n===2?29:n===5?23:n===8?8:n===6?24:7)
      }
   }
   if(kind==='parrot'){for(let j=-2;j<3;j++)line('M60 '+(15*j)+' Q170 '+(24*j+19)+' 385 '+(6*j+3),accent,7)}
   if(kind==='dots'||kind==='pearl'||kind==='jack'){
      for(let j=0;j<206;j++){
        let x=20+rand()*375,y=-65+rand()*(kind==='jack'?70:131),r=rand()*2.6+1.6;
        oval(x,y,r+1,r+.55,'#1a28277d');oval(x,y,r,r*.89,accent)
      }
   }
   if(kind==='three')for(const [x,y] of [[55,-26],[157,-37],[300,-24]])oval(x,y,19,16,'#fff');
   if(kind==='ear')oval(110,-9,12,26,accent);
   if(kind==='spot'||kind==='chin')oval(290,-13,18,14,'#1b2330');
   if(kind==='pearl')oval(281,-41,18,15,'#ffe31f');
   if(kind==='blue'||kind==='spot'){
      for(let j=-2;j<3;j++)line('M44 '+j*9+' Q184 '+(j*20-8)+' 392 '+(j*5),kind==='blue'?accent:'#fbd873',kind==='blue'?6:2.6);
      if(kind==='blue')oval(279,-8,11,11,'#142137')
   }
   for(let j=0;j<17;j++)for(let x=112+(j%2)*5;x<395;x+=10){
     const y=-60+j*7.5;g.beginPath();g.arc(x,y,5,-1,1);
     g.strokeStyle=rand()>.5?'#fcfdff28':'#081c2429';g.lineWidth=1;g.stroke()
   }
   path(body,grad(0,-67,0,69,[[0,'#000a1788'],[.23,'#091b231a'],[.43,'#f0fffc3d'],[.57,'#fff0'],[.86,'#fff2'],[1,'#001f384f']]));
   line('M101 -36 Q135 -1 102 51','#1831378a',4);line('M105 -36 Q137 4 108 48','#ffffff7a',2);
   line('M119 -20 C183 -41 282 -14 391 1','#fff5',1.4);
   line('M10 3 Q30 8 50 2','#141d25bc',3);line('M14 7 Q25 11 41 6','#fff9',1.7);
   g.restore();
   path('M121 -4 Q160 -8 202 27 Q152 37 120 15Z',grad(120,4,203,22,[[0,back+'e0'],[1,side+'7a']]),'#13384966');
   for(let j=0;j<6;j++)line('M128 '+(1+j*2)+' L'+(192-5*j)+' '+(22+j*1.5),'#fffbef52',1);
   g.scale(1,1/Math.min(1.51,f.ratio));
   const y=-13*f.ratio;
   oval(64,y,14,14,'#122434');oval(64,y,11.5,11.5,'#f1cd78');oval(64,y,8.5,8.5,'#03111c');
   oval(61,y-3,3.3,3.3,'#fffff9');oval(68,y+4,1.35,1.35,'#bceef8');
   g.restore()
}
function profiles(){
   if(finAtlas)return finAtlas;
   finAtlas=document.createElement('canvas');finAtlas.width=fw*5;finAtlas.height=fh*6;
   const g=finAtlas.getContext('2d');
   for(const f of liveFish){g.save();g.translate(f.id%5*fw,Math.floor(f.id/5)*fh);paintFish(g,f);g.restore()}
   return finAtlas
}
function portrait(f,wide=280){
   const c=document.createElement('canvas');c.width=wide;c.height=Math.round(wide*fh/fw);c.className='specimen';c.setAttribute('aria-hidden','true');
   c.getContext('2d').drawImage(profiles(),f.id%5*fw,Math.floor(f.id/5)*fh,fw,fh,0,0,c.width,c.height);
   return c;
}
