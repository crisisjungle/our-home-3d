import * as T from 'three'
import {whaleMotion} from './pod.js'

// A small overscanned reflection pass for the whale alone. Reuse the
// geometry and the current pose, without drawing the whole sea a second time.
const border=.82
export const mirrorLight=`
  uniform sampler2D mirror;
  uniform float mirrorOn;
  vec4 whaleLight(vec3 ray,vec3 r,float range){
    vec2 uv=(gl_FragCoord.xy*texel-.5)*${border}+.5;
    vec3 flatRay=vec3(ray.x,-ray.y,ray.z);
    vec2 dr=(mat3(viewMatrix)*(r-flatRay)).xy;
    uv-=dr*vec2(texel.x/texel.y,1.)*vec2(.23,.32);
    vec4 sampleColor=texture2D(mirror,uv);
    vec2 edge=min(uv,1.-uv);
    return sampleColor*smoothstep(.0,.035,min(edge.x,edge.y))*(1.-smoothstep(22.,55.,range));
  }
`
export function whaleMirror(u){
  u.mirror={value:null}
  u.mirrorOn={value:0}
  const layer=new T.Scene(),size=new T.Vector2(),clear=new T.Color()
  let target,proxy
  function reflect(renderer,camera,body){
    u.mirrorOn.value=0
    if(!body||camera.position.y<.01||camera.position.y>25)return
    if(!target){
      target=new T.WebGLRenderTarget(1,1)
      u.mirror.value=target.texture
      const skin=new T.ShaderMaterial({
        uniforms:{oceanTime:{value:0},flukes:{value:new T.Vector4()}},
        vertexColors:true,side:T.DoubleSide,
        vertexShader:whaleMotion+`
          varying vec3 tone;
          varying float height;
          void main(){
            float slope=bend(position.x);
            vec4 p=modelMatrix*vec4(swimPoint(position,slope),1.);
            height=p.y;
            p.y=-height;
            gl_Position=projectionMatrix*viewMatrix*p;
            gl_Position.xy*=${border};
            tone=color*.61+vec3(.017,.033,.048);
          }
        `,
        fragmentShader:`
          varying vec3 tone;
          varying float height;
          void main(){
            if(height<0.)discard;
            float edge=smoothstep(0.,.18,height);
            gl_FragColor=vec4(tone*edge,edge);
          }
        `
      })
      proxy=new T.Mesh(body.geometry,skin)
      proxy.frustumCulled=proxy.matrixAutoUpdate=false
      layer.add(proxy)
    }
    renderer.getDrawingBufferSize(size)
    const k=Math.min(.55,640/Math.max(size.x,size.y))
    target.setSize(Math.max(1,Math.round(size.x*k)),Math.max(1,Math.round(size.y*k)))
    body.updateWorldMatrix(true,false)
    proxy.matrix.copy(body.matrixWorld)
    proxy.geometry=body.geometry
    proxy.material.uniforms.oceanTime.value=body.pose.clock.value
    proxy.material.uniforms.flukes.value.copy(body.pose.swim.value)
    const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
    renderer.getClearColor(clear)
    try{
      renderer.setRenderTarget(target)
      renderer.setClearColor(0,0)
      renderer.render(layer,camera)
      u.mirrorOn.value=1
    }finally{
      renderer.setRenderTarget(previous)
      renderer.setClearColor(clear,alpha)
    }
  }
  function dispose(){
    target?.dispose()
    proxy?.material.dispose()
    target=proxy=u.mirror.value=null
    u.mirrorOn.value=0
    layer.clear()
  }
  return {reflect,dispose}
}
