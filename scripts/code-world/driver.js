// This file is served only to the off-screen capture browser. The household
// and the observer use the same public build and actual camera poses.
import {FramebufferTexture,Mesh,OrthographicCamera,PlaneGeometry,ShaderMaterial,NoBlending} from 'three'
import sequence from './sequence.cjs'

history.replaceState(null,'','#qa')
const raf=requestAnimationFrame.bind(window)
window.requestAnimationFrame=fn=>raf(t=>{if(!window.manualFrames)fn(t)})

function shutter(renderer,w,h){
  const exposures=Array.from({length:3},()=>new FramebufferTexture(w,h))
  const lens=new OrthographicCamera(-1,1,1,-1,0,1)
  const quad=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
    uniforms:{frames:{value:exposures}},
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D frames[3];
      vec3 linearLight(vec3 c){return sRGBTransferEOTF(vec4(c,1.)).rgb;}
      void main(){
        vec3 a=linearLight(texture2D(frames[0],st).rgb);
        vec3 b=linearLight(texture2D(frames[1],st).rgb);
        vec3 c=linearLight(texture2D(frames[2],st).rgb);
        gl_FragColor=sRGBTransferOETF(vec4((a+2.*b+c)*.25,1.));
      }`,
    blending:NoBlending,depthTest:false,depthWrite:false
  }))
  quad.frustumCulled=false
  return k=>{
    renderer.copyFramebufferToTexture(exposures[k])
    if(k===2)renderer.render(quad,lens)
  }
}
window.begin=async config=>{
  while(!window.home||!document.getElementById('boot').hidden)await new Promise(raf)
  const capture=config.board?null:shutter(home.api.studio.renderer,config.width,config.height)
  return sequence(config,capture)
}
window.frame=options=>window.sample(options)
