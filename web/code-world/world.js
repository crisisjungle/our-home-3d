import * as T from 'three'
import {letters} from './letters.js'
import {blur,display,screenVertex,surface} from './surface.js'
import {streams} from './streams.js'
import {filaments} from './rigging.js'
import {footfalls} from './footsteps.js'
import {formation} from './formation.js'

const saveDepth=/*glsl*/`
#include <packing>
varying vec2 v;
uniform sampler2D nearDepth;
void main(){gl_FragColor=packDepthToRGBA(texture2D(nearDepth,v).r);}
`
const unit=value=>({value}),clamp=T.MathUtils.clamp
function lens(uniforms,view,far=false){
  const {near:n,far:f,projectionMatrixInverse:m,matrixWorld}=view
  if(far){
    uniforms.farEye.value.copy(matrixWorld)
    uniforms.range.value.z=n;uniforms.range.value.w=f
    uniforms.lenses.value.z=m.elements[0];uniforms.lenses.value.w=m.elements[5]
  }else{
    uniforms.nearEye.value.copy(matrixWorld)
    uniforms.range.value.x=n;uniforms.range.value.y=f
    uniforms.lenses.value.x=m.elements[0];uniforms.lenses.value.y=m.elements[5]
  }
}
function pipeline(renderer){
  const blank={depthBuffer:false}
  const packed=new T.WebGLRenderTarget(1,1,{...blank,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const marks=new T.WebGLRenderTarget(1,1,blank),haze=new T.WebGLRenderTarget(1,1,blank),halo=haze.clone()
  const font=letters(),feet=footfalls()
  const u={letters:unit(font),picture:unit(null),nearDepth:unit(null),farDepth:unit(packed.texture),
    realImage:unit(null),lit:unit(false),
    steps:unit(feet.marks),walking:unit(false),
    pulses:unit(Array.from({length:8},()=>new T.Vector4(0,0,0,-10))),
    energy:unit(new Float32Array(8)),
    solidToRig:unit(new T.Matrix4()),airship:unit(false),
    waves:unit(null),waveOn:unit(false),waveOrigin:unit(new T.Vector3()),
    range:unit(new T.Vector4()),lenses:unit(new T.Vector4()),nearEye:unit(new T.Matrix4()),farEye:unit(new T.Matrix4()),
    layered:unit(false),px:unit(new T.Vector2()),reveal:unit(0),clock:unit(0),room:unit(true),flying:unit(false),
    centre:unit(new T.Vector3()),heading:unit(new T.Vector3()),seaY:unit(-1e5),skySea:unit(false),arctic:unit(false),
    lettersFrame:unit(marks.texture),source:unit(null),stepSize:unit(new T.Vector2()),halo:unit(halo.texture)}
  const programs=[saveDepth,surface,blur,display].map(fragmentShader=>new T.ShaderMaterial({
    vertexShader:screenVertex,fragmentShader,uniforms:u,depthWrite:false,depthTest:false,blending:T.NoBlending}))
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),programs[0]),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  quad.frustumCulled=false
  function draw(i,target){
    renderer.setRenderTarget(target)
    quad.material=programs[i]
    renderer.render(quad,cam)
  }
  let outer=null,fluid,rig,cords,filament,district,weave
  function remember(target,eye,frame){
    outer=eye
    packed.setSize(target.width,target.height)
    u.nearDepth.value=target.depthTexture
    lens(u,eye,true)
    if(frame)u.farEye.value.copy(frame.matrixWorld).invert().multiply(eye.matrixWorld)
    u.layered.value=true
    draw(0,packed)
    renderer.setRenderTarget(target)
  }
  function finish(target,eye,picture,realImage,shipEye=eye){
    const {width:w,height:h}=target
    u.picture.value=picture||target.texture
    u.lit.value=!!realImage
    u.realImage.value=realImage??null
    u.nearDepth.value=target.depthTexture
    lens(u,eye)
    if(!u.layered.value)lens(u,eye,true)
    u.px.value.set(1/w,1/h)
    marks.setSize(w,h)
    const divisor=clamp(Math.round(h/480),2,4)
    haze.setSize(Math.ceil(w/divisor),Math.ceil(h/divisor))
    halo.setSize(haze.width,haze.height)
    u.airship.value=!!rig?.structure
    if(rig?.structure)u.solidToRig.value.copy(rig.structure.matrixWorld).invert()
    if(u.room.value&&u.reveal.value<.95){
      weave??=formation(u)
      weave.prepare(draw)
    }else if(weave){weave.dispose();weave=null}
    draw(1,marks)
    weave?.draw(renderer,eye)
    if(cords){
      filament??=filaments(u)
      filament.draw(renderer,shipEye,cords)
    }
    fluid?.draw(renderer,outer||eye,marks)
    u.source.value=marks.texture
    u.stepSize.value.set(1.23/haze.width,0)
    draw(2,haze)
    u.source.value=haze.texture
    u.stepSize.value.set(0,1.23/haze.height)
    draw(2,halo)
    draw(3,null)
    u.layered.value=false;outer=null
  }
  function dispose(){
    fluid?.dispose();filament?.dispose();weave?.dispose()
    for(const o of [...programs,quad.geometry,packed,marks,haze,halo,font])o.dispose()
  }
  function advance(dt,f,atlas,root){
    u.walking.value=feet.walk(root,f,u.clock.value)
    const ship=f?.active&&f.external&&!f.cockpit?atlas?.outside?.rig:null
    rig=f?.berth?null:ship
    cords=ship?.cords
    district=atlas?.outside?.district
    if(f?.active&&atlas?.outside?.heightAt)fluid??=streams(u)
    fluid?.update(dt,f,atlas)
  }
  return {u,remember,finish,dispose,advance,get contact(){return fluid?.state},get district(){return district}}
}

// The mode is local to this viewer. No edits to materials, bodies, clocks,
// the other pilot's flight packets or saved room settings are required.
export function codeWorld(renderer,camera){
  function hud(active){
    const node=renderer.domElement?.getRootNode()
    const host=node?.host||node?.body
    host?.classList.toggle('code-world',active)
  }
  let pass=null,target=false,progress=0,clock=0,delay=0,mini,monitor
  function initialise(){
    if(pass)return
    hud(true)
    pass=pipeline(renderer)
    const {centre,heading}=pass.u
    centre.value.copy(camera.position)
    camera.getWorldDirection(heading.value)
  }
  function set(value){
    if(!(value>0)){dispose();return}
    initialise()
    progress=clamp(value,0,1)
    target=!!progress;delay=0
    pass.u.reveal.value=progress
  }
  function toggle(on=!target,wait=0){
    if(on&&!progress)initialise()
    target=on;delay=wait
    return on
  }
  function update(dt,f,atlas,root){
    if(!pass)return
    if(delay>0){delay=Math.max(0,delay-dt);return}
    progress=clamp(progress+dt*(target?1/9.2:-1/3.3),0,1)
    if(progress===0&&!target){dispose();return}
    const u=pass.u
    if(!f?.active||!f.motion?.frozen)clock+=dt
    u.clock.value=clock
    u.reveal.value=progress
    u.room.value=!f?.external
    u.flying.value=!!f?.external
    const id=atlas?.id
    u.seaY.value=id==='cliffs'?-245:id==='sea'?-405:['iceland','alpine','coast'].includes(id)?0:-1e5
    u.skySea.value=id==='sea'
    u.arctic.value=id==='iceland'
    pass.advance(dt,f,atlas,root)
  }
  // The roof mirror has its own projection and viewport. Avoid resizing
  // the main targets on every frame or clearing the view outside its scissor.
  function inset(group,eye,w,h){
    mini??=pipeline(renderer)
    monitor??=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)})
    const ratio=renderer.getPixelRatio()
    monitor.setSize(Math.round(w*ratio),Math.round(h*ratio))
    renderer.setRenderTarget(monitor)
    renderer.render(group,eye)
    mini.u.clock.value=clock
    mini.u.reveal.value=progress
    mini.u.room.value=false;mini.u.flying.value=true
    mini.finish(monitor,eye)
  }
  function dispose(){
    hud(false)
    mini?.dispose();monitor?.dispose();mini=monitor=null
    pass?.dispose();pass=null;progress=clock=delay=0;target=false
  }
  return {set,toggle,update,dispose,inset,get district(){return pass?.district},
    get contact(){return pass?.contact},
    remember:(...args)=>pass.remember(...args),finish:(...args)=>pass.finish(...args),
    get active(){return progress>0},get enabled(){return target},get progress(){return progress}}
}
