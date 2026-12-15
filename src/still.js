// The fishing camera is fixed. Cache its opaque terrain and depth; redraw
// only the swimming meshes and float into the restored buffer on each frame.
let stillTarget,restoreLayer,swimLayer,savedAngle=-100;
function prepareCastFrame(){
 const w=mainRT.width,h=mainRT.height;
 if(!stillTarget){
    stillTarget=new T.WebGLRenderTarget(w,h,{depthBuffer:true});
    stillTarget.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
    const mat=new T.ShaderMaterial({
       uniforms:{plate:{value:stillTarget.texture},zPlate:{value:stillTarget.depthTexture}},
       depthTest:true,depthWrite:true,depthFunc:T.AlwaysDepth,
       vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
       fragmentShader:`
       uniform sampler2D plate;
       uniform highp sampler2D zPlate;
       void main(){
          ivec2 p=ivec2(gl_FragCoord.xy);
          gl_FragColor=texelFetch(plate,p,0);
          gl_FragDepth=texelFetch(zPlate,p,0).r;
       }`
    });
    const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;
    restoreLayer=new T.Scene();restoreLayer.add(quad);swimLayer=new T.Scene();
    swimLayer.add(new T.Mesh(shoalMesh.geometry,shoalMesh.material),new T.Mesh(floater.geometry,floater.material));
    swimLayer.children[0].frustumCulled=false
 }
 const refresh=mirrorNeeded||savedAngle!==hour||stillTarget.width!==w||stillTarget.height!==h;
 const visible=floater.visible;
 if(refresh){
   stillTarget.setSize(w,h);
   shoalMesh.visible=floater.visible=false;
   if(U.useMirror.value)updateMirror();
   renderer.setRenderTarget(stillTarget);renderer.clear();renderer.render(world,view);
   shoalMesh.visible=true;floater.visible=visible;savedAngle=hour;mirrorNeeded=false;
 }
 shoalMesh.geometry.instanceCount=numberFish;
 const b=swimLayer.children[1];b.visible=visible;
 b.position.copy(floater.position);b.quaternion.copy(floater.quaternion);
 renderer.setRenderTarget(mainRT);renderer.clear();renderer.render(restoreLayer,view);renderer.render(swimLayer,view);
}
