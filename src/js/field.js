// Two-pass Euclidean distance transform. Positive on open water, in pixels.
function edt(mask,W,H){
 const m=Math.max(W,H),z=new Float32Array(m+1),v=new Int32Array(m),f=new Float32Array(m),d=new Float32Array(W*H);
 function pass(n,j,s){
   for(let i=0;i<n;i++)f[i]=d[j+i*s];
   let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;
   for(let q=1;q<n;q++){
      let i=v[k],t=((f[q]+q*q)-(f[i]+i*i))/(2*(q-i));
      while(t<=z[k]){k--;i=v[k];t=((f[q]+q*q)-(f[i]+i*i))/(2*(q-i))}
      k++;v[k]=q;z[k]=t;z[k+1]=1e20;
   }
   k=0;
   for(let q=0;q<n;q++){
     while(z[k+1]<q)k++;
     const u=q-v[k];d[j+q*s]=u*u+f[v[k]];
   }
 }
 for(let i=0;i<d.length;i++){
   const p=mask[i],x=i%W;
   d[i]=(x>0&&p!==mask[i-1]||x<W-1&&p!==mask[i+1]||i>=W&&p!==mask[i-W]||i<d.length-W&&p!==mask[i+W])?0:1.e8
 }
 for(let i=0;i<H;i++)pass(W,i*W,1);
 for(let i=0;i<W;i++)pass(H,i,W);
 for(let i=0;i<d.length;i++)d[i]=(mask[i]?-1:1)*(.50+Math.sqrt(d[i]));
 return d;
}
