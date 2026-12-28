import * as T from 'three'
import {depthGLSL} from './surface.js'

// Reuse the live rope vertices, including the current lean and cut columns.
// The faint transparent fibre in daylight has no depth of its own. In the
// dark it needs a luminous core connecting the balloon to the roof.
export function filaments(shared){
  const scene=new T.Scene(),cam=new T.Camera(),xf=new T.Matrix4()
  const material=new T.ShaderMaterial({
    uniforms:{...shared,ropeSpace:{value:xf}},
    vertexShader:/*glsl*/`
      attribute vec4 color;
      uniform mat4 ropeSpace;
      uniform vec4 lenses,range;
      uniform float clock;
      varying vec2 pulse;
      void main(){
        vec3 p=(ropeSpace*vec4(position,1.)).xyz;
        float wave=fract(.217*position.y-.33*clock+color.r*.61);
        pulse=vec2(-p.z,(.05+.47*pow(wave,7.))*min(1.,color.a+.21));
        gl_Position=vec4(p.xy/lenses.xy,0.,-p.z);
      }`,
    fragmentShader:/*glsl*/`
      ${depthGLSL}
      varying vec2 pulse;
      uniform vec2 px;
      uniform float reveal;
      void main(){
        if(readZ(gl_FragCoord.xy*px)<pulse.x-.08)discard;
        gl_FragColor=vec4(pulse.y*smoothstep(.39,.64,reveal)*min(2.1,.0015/px.y));
      }`,
    depthWrite:false,depthTest:false,transparent:true,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation
  })
  let fibre=null
  function draw(renderer,eye,cords){
    if(!cords?.visible||!cords.parent?.visible||!cords.geometry.drawRange.count)return
    if(fibre?.geometry!==cords.geometry){
      scene.clear()
      fibre=new T.LineSegments(cords.geometry,material)
      fibre.frustumCulled=false
      scene.add(fibre)
    }
    xf.multiplyMatrices(eye.matrixWorldInverse,cords.matrixWorld)
    const auto=renderer.autoClear
    renderer.autoClear=false
    try{renderer.render(scene,cam)}finally{renderer.autoClear=auto}
  }
  // The airship owns the shared geometry.
  return {draw,dispose(){material.dispose();scene.clear()}}
}
