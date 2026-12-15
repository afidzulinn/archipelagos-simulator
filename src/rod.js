// Project the line onto the three-dimensional float in the player's view.
function drawTackle(a){
 const g=rodCtx,w=innerWidth,h=innerHeight;
 g.clearRect(0,0,w,h);if(a.stage==='result')return;
 const q=a.stage==='fight'?a.force:0,cast=a.stage==='air'?Math.sin(Math.min(a.t/.71,1)*Math.PI):0,
   idle=a.stage==='ready',narrow=w<640;
 const p=(idle?a.aim:a.bob).clone();
 if(idle)p.y=surface(p.x,p.z,clock);else p.y+=.262;
 p.project(view);let fx=(1+p.x)*.5*w,fy=(1-p.y)*.5*h;
 const hot=a.stage==='bite';
 if(idle||hot){
     const pulse=.5+.5*Math.sin(clock*(hot?9:2.7));
     const r=(narrow?21:28)+pulse*5;
     g.save();g.translate(fx,fy);g.scale(1,.58);
     g.beginPath();g.arc(0,0,r,0,Math.PI*2);
     g.strokeStyle=hot?'#ffc074':'#ffffffdf';g.lineWidth=hot?4:2;g.setLineDash(hot?[]:[8,6]);g.stroke();
     g.fillStyle=hot?'#ffa45137':'#ffffff16';g.fill();g.setLineDash([]);
     g.beginPath();g.arc(0,0,3,0,Math.PI*2);g.fillStyle='#fff';g.fill();g.restore()
 }
 const sx=w*(narrow?1.13:.94),sy=h*1.07;
 const x1=w*(narrow?.81:.76)-cast*w*.021-q*w*.061,y1=h*(.49-.15*cast-.168*q);
 const tx=w*(narrow?.69:.62)+.009*w*Math.sin(clock*.69)-cast*w*.087-.066*w*q;
 const ty=h*(.29+.009*Math.cos(clock*.80)-.141*cast+.015*q+.034*Math.sin(clock*7)*q);
 const pt=t=>{const k=1-t;return [k*k*sx+2*k*t*x1+t*t*tx,k*k*sy+2*k*t*y1+t*t*ty]};
 const radius=clamp(Math.min(w,h)*.017,6.4,15.3);
 function segment(t0,t1,col,mul,offset=0){
     let [ax,ay]=pt(t0),[bx,by]=pt(t1);
     const r=radius*(1.08-.97*t0);
     g.lineWidth=Math.max(.56,r*mul);g.strokeStyle=col;g.beginPath();
     g.moveTo(ax+offset*r,ay);g.lineTo(bx+offset*r,by);g.stroke()
 }
 g.save();g.lineCap='round';
 for(let i=0;i<68;i++){
    const v=i/68,u=(i+1.1)/68;
    segment(v,u,'#08111b',1.18);segment(v,u,v<.233?'#ad7753':'#245063',.79);
    segment(v,u,v<.233?'#e4ba8e':'#7097a1',.28,.19);
 }
 for(const t of [.156,.162,.222,.24,.248,.35,.52,.665,.79,.882,.95,.998]){
    g.lineCap='butt';segment(t-.011,t,'#11202a',1.38);segment(t-.009,t-.003,'#ffb46c',1.18);g.lineCap='round';
    if(t>.3){
       const [x,y]=pt(t),r=radius*(1.08-t)*.67+1.5;
       g.beginPath();g.ellipse(x-r*1.2,y+r*.6,r,r*.68,-.39,0,Math.PI*2);
       g.strokeStyle='#152129';g.lineWidth=Math.max(1.35,r*.48);g.stroke();
       g.strokeStyle='#d2e0e9';g.lineWidth=.77;g.stroke()
    }
 }
 g.lineWidth=.86;g.strokeStyle='#f1fbffc8';g.beginPath();
 for(const t of [0,.35,.52,.665,.79,.882,.95,.998]){
    const [x,y]=pt(t),r=radius*(1.08-t)*.67+1.5;g.lineTo(x-r*1.34,y+r*.6)
 }
 if(!idle)g.quadraticCurveTo((tx+fx)*.50,(ty+fy)*.5+h*(.039*(1-q)+cast*.08),fx,fy);
 g.stroke();g.restore()
}
