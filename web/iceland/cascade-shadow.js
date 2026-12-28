import * as T from 'three'
import summer from './summer.json' with {type:'json'}
import sun from './sun.json'
import {maySun} from './spring.js'

// Project the fixed bank, measured overhangs and footbridge parallel to
// the daylight ray onto the water datum. The remaining elevation is
// monotone along that ray. A single depth layer is valid for every eye,
// including both mirrored eyes and a camera inside the house.
const [x,y,z]=sun.day
const chart=`
uniform vec2 bankSkew;
vec3 bankProjection(vec3 pos){
  vec2 foot=pos.xz-pos.y*vec2(${(x/y).toFixed(9)},${(z/y).toFixed(9)});
  foot-=(pos.y-17.)*bankSkew;
  vec2 uv=(foot-vec2(-28.,13.))/vec2(115.2,69.12)+.5;
  return vec3(uv,(40.-pos.y)/48.);
}`

export const shadeSource=chart+`
uniform highp sampler2DShadow bankDepth;
float bankOcclusion(vec3 point,vec3 n){
  if(point.x< -88.||point.x>37.||point.y>37.||point.z>52.||point.z< -40.)return 0.;
  vec3 q=bankProjection(point+.052*n+vec3(0.,.033,0.));
  vec2 far=abs(q.xy-.5);
  float cut=1.-smoothstep(.398,.49,max(far.x,far.y));
  if(cut<.001)return 0.;
  // The normal bias moves sloping faces off their own depth samples.
  // Bilinear depth comparisons give the receiver a soft 6 cm fringe.
  vec2 s=vec2(.74/2560.,.74/1536.);
  float lit=texture(bankDepth,q+vec3(-s.x,.28*s.y,.0))+
            texture(bankDepth,q+vec3( s.x,-.28*s.y,.0))+
            texture(bankDepth,q+vec3(.28*s.x,s.y,.0))+
            texture(bankDepth,q+vec3(-.28*s.x,-s.y,.0));
  return (1.-lit*.25)*cut;
}`

export function riverShadow(scene){
  const depth=new T.DepthTexture(2560,1536,T.UnsignedIntType)
  depth.minFilter=depth.magFilter=T.LinearFilter
  depth.compareFunction=T.LessEqualCompare
  const target=new T.WebGLRenderTarget(2560,1536,{
    format:T.RedFormat,depthTexture:depth,depthBuffer:true,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  const source=new T.Scene(),eye=new T.Camera()
  const skew={value:new T.Vector2()}
  const layer=new T.ShaderMaterial({
    uniforms:{bankSkew:skew},
    side:T.DoubleSide,colorWrite:false,
    vertexShader:chart+`
      void main(){
        vec3 pos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=vec4(bankProjection(pos)*2.-1.,1.);
      }`,
    fragmentShader:`void main(){gl_FragColor=vec4(1.);}`
  })
  const receivers=new Set()
  // These buffers use world coordinates. Do not copy the vertices
  // or ask the depth camera to change any visibility or LOD state.
  scene.traverse(item=>{
    if(item.userData.riverCaster||item.userData.riverReceiver)receivers.add(item.material)
    if(!item.userData.riverCaster)return
    const copy=new T.Mesh(item.geometry,layer)
    copy.frustumCulled=false
    source.add(copy)
  })
  const sampler={value:depth}
  for(const mat of receivers){
    mat.uniforms.bankDepth=sampler
    mat.uniforms.bankSkew=skew
    mat.defines={...mat.defines,BANK_PIXEL:1}
  }
  let ready=false,canvas
  function invalidate(){ready=false}
  // Keep the survey centred on the falls at 17 m. Reuse the same
  // depth target for all cameras and update it only as the sun moves.
  const [w,u,n]=summer.sun
  let previous=0,prevMay=0
  function build(renderer,summerAmount=0,may=0){
    if(previous!==summerAmount||prevMay!==may){
      const yNow=y+(u-y)*summerAmount+(maySun[1]-y)*may
      skew.value.set((x+(w-x)*summerAmount+(maySun[0]-x)*may)/yNow-x/y,
                     (z+(n-z)*summerAmount+(maySun[2]-z)*may)/yNow-z/y)
      previous=summerAmount
      prevMay=may
      ready=false
    }
    if(canvas!==renderer.domElement){
      canvas?.removeEventListener('webglcontextrestored',invalidate)
      canvas=renderer.domElement
      canvas.addEventListener('webglcontextrestored',invalidate)
      ready=false
    }
    if(ready)return
    const saved=renderer.getRenderTarget()
    const face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel()
    const clear=renderer.autoClear
    try{
      renderer.autoClear=false
      renderer.setRenderTarget(target)
      renderer.clearDepth()
      renderer.render(source,eye)
      ready=true
    }finally{
      renderer.setRenderTarget(saved,face,level)
      renderer.autoClear=clear
    }
  }
  function dispose(){
    canvas?.removeEventListener('webglcontextrestored',invalidate)
    source.clear()
    layer.dispose()
    target.dispose()
  }
  return {build,dispose}
}

