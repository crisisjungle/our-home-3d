import * as T from 'three'
import {passingLights} from './prague/cihelna/traces.js'
import {glintOrigins,glintLobes,sweepCount} from './prague/riverLights.js'
import {reflectedLamps,ripples} from './prague/cihelna/water.js'
const frag=`
  varying vec3 P;
  varying vec4 viewWater;
  uniform float time,mirrorWeight,terraceExposure;
  uniform vec3 weights, sunDir, haze;
  uniform sampler2D mirror,grain;
  float n(vec2 p){return texture2D(grain,p/256.).r-.5;}
  ${reflectedLamps}
  void main(){
    vec3 d=P-cameraPosition;
    float len=length(d);d/=len;
    vec2 p=P.xz+vec2(-.05,.57)*time;
    mat2 r=mat2(1.46,1.29,-1.29,1.46);
    vec2 q=p*vec2(.92,2.47);
    float a=n(q)+.6*n(q*r+.8*time)+.31*n(q*r*r-vec2(.43,1.)*time);
    float b=n(p*.95)+.64*n(p*2.15+vec2(.29,0.)*time);
    float fine=(n(q*5.1-.27*time)+n(q*8.3+.71*time))*(1.-smoothstep(60.,580.,len));
    vec3 normal=normalize(vec3((b+.51*fine)*.112,1.,(a+.31*fine)*.121));
    vec3 ref=reflect(d,normal);
    vec2 uv=viewWater.xy/viewWater.w*.5+.5;
    float rip=.54+1.34*min(1.,35./len);
    uv+=vec2(normal.x*.115,normal.z*.31)*rip;
    float edge=smoothstep(.0,.033,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
    vec3 reflection=mix(haze,texture2D(mirror,clamp(uv,0.,1.)).rgb,mirrorWeight*edge);
    vec3 base=vec3(.044,.125,.13)*weights.x+vec3(.126,.089,.087)*weights.y+vec3(.006,.014,.025)*weights.z;
    base*=.93+.16*n(p*.071)+.135*b+.06*fine;
    float fresnel=.23+.72*pow(clamp(1.+dot(d,normal),0.,1.),4.);
    vec3 color=mix(base,reflection,fresnel+.066*weights.z);
    float L=max(0.,dot(ref,sunDir));
    color+=vec3(1.,.83,.59)*(1.-weights.z)*(.18*pow(L,100.)+2.5*pow(L,1840.));
    color=mix(color,haze,smoothstep(735.,2070.,len));
    if(terraceExposure>0.){
      float glint=clamp(.713+.49*a+.25*fine+.23*b,.0,1.3);
      vec3 silver=vec3(.289,.504,.655)*(.236+glint*.757);
      vec3 glare=vec3(.329,.475,.739)*smoothstep(.34,.84,reflection.b);
      color=mix(color,reflection*vec3(.689,.864,1.107)+silver*.482+glare*.381,terraceExposure);
    }
    ${ripples}
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`
export function river(scene,prague,light,low){
  const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true})
  const clock={value:0},matrix=new T.Matrix4(),mix={value:0}
  const values=new Uint8Array(256*256)
  for(let i=0,seed=31;i<values.length;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;values[i]=seed>>>24}
  const grain=new T.DataTexture(values,256,256,T.RedFormat)
  grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipMapLinearFilter;grain.generateMipmaps=true
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.needsUpdate=true
  const passing=passingLights(scene,light.bankLight)
  const water=new T.Mesh(prague.waterGeometry,new T.ShaderMaterial({
    defines:{SOURCE_COUNT:sweepCount},
    uniforms:{...passing.uniforms,terraceExposure:light.terraceExposure,bankLight:{value:light.bankLight},lamp:{value:glintOrigins},spread:{value:glintLobes},
      haze:{value:scene.fog.color},sunDir:{value:light.sunDir},weights:{value:light.lightMix},time:clock,
      mirrorWeight:mix,mirror:{value:rt.texture},toMirror:{value:matrix},grain:{value:grain}},
    vertexShader:`varying vec4 viewWater;varying vec3 P;uniform mat4 toMirror;
      void main(){P=position;viewWater=toMirror*vec4(position,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:frag,side:T.DoubleSide
  }))
  water.name='伏尔塔瓦河';scene.add(water)
  const cam=new T.PerspectiveCamera(),dir=new T.Vector3(),plane=new T.Plane(),q=new T.Vector4(),clip=new T.Vector4()
  const view=new T.Frustum(),vp=new T.Matrix4(),sz=new T.Vector2()
  // Test small river spans instead of a single large rectangle. Avoid
  // rendering all the churches twice when the river is behind the lens.
  const bounds=[]
  for(let x=-1280;x<1280;x+=70)for(let z=-800;z<800;z+=70){
    let wet=false
    for(let i=0;i<4&&!wet;i++)for(let j=0;j<4;j++)if(prague.river(x+18*i,z+18*j)!=null){wet=true;break}
    if(wet)bounds.push(new T.Box3(new T.Vector3(x-9,-.3,z-9),new T.Vector3(x+79,1.4,z+79)))
  }
  let last=-1
  function render(renderer,eye,t,force=false){
    clock.value=t
    passing.update(eye)
    view.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
    const at=eye.position
    const close=bounds.some(r=>view.intersectsBox(r)&&r.distanceToPoint(at)<(low?435:850))
    if(!close||at.y<.18){mix.value=0;matrix.identity();return}
    if(!force&&mix.value>0&&t>=last&&t-last<(low?.058:.026))return
    last=t
    renderer.getDrawingBufferSize(sz)
    const scale=Math.min(low?.31:.54,(low?510:970)/sz.x)
    rt.setSize(Math.max(1,Math.round(sz.x*scale)),Math.max(1,Math.round(sz.y*scale)))
    const h=at.z>450?1.04:.04
    cam.copy(eye);cam.layers.disable(1)
    cam.position.y=2*h-at.y
    eye.getWorldDirection(dir);dir.y*=-1
    cam.up.set(0,1,0).applyQuaternion(eye.quaternion);cam.up.y*=-1
    cam.lookAt(dir.add(cam.position));cam.updateMatrixWorld()
    const m=cam.projectionMatrix.elements
    m[0]*=.905;m[5]*=.81
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    plane.setComponents(0,1,0,-h+.055).applyMatrix4(cam.matrixWorldInverse)
    clip.set(...plane.normal,plane.constant)
    q.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(cam.projectionMatrixInverse)
    if(clip.dot(q)<.0001){mix.value=0;return}
    clip.multiplyScalar(2/clip.dot(q))
    m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    const old=renderer.getRenderTarget()
    water.visible=false
    try{
      renderer.setRenderTarget(rt)
      renderer.clear()
      renderer.render(scene,cam)
      mix.value=1
    }finally{
      water.visible=true;renderer.setRenderTarget(old)
    }
  }
  return {render,water}
}
