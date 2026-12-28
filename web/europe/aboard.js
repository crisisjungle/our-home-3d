import * as T from 'three'
import {airship} from '../outside-ship.js'
import {flightDeck} from '../airship/flightdeck.js'
import {suspension} from '../airship/motion.js'
import {readHome} from '../studio.js'

const {clamp,damp,euclideanModulo}=T.MathUtils
const forward=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI)
const seat=new T.Vector3(2.7,2.31,5.02)
export const bearing=camera=>euclideanModulo(Math.round(-camera.rotation.y*180/Math.PI),360)

// In the two window views, keep the public apartment in its own coordinate
// system and render the city through the exact same projection. No private
// view settings or home location are read by this entry point.
export function aboard(city){
  const {camera,renderer}=city
  const outside=new T.Scene(),inside=new T.Scene(),eye=new T.PerspectiveCamera(),craft=airship()
  const fill=new T.HemisphereLight(0xfff9ee,0xb2a594,1.9),key=new T.DirectionalLight(0xfff1ce,1.25)
  key.position.set(-2,5,4);inside.add(fill,key)
  outside.add(craft.group)
  const deck=flightDeck(),base=new T.Quaternion(),saved=new T.Euler(),offset=new T.Vector3()
  const f={active:false,cockpit:false,external:true,balloons:18,speed:0,turn:0}
  let room=null,ready=false,physics=null
  function load(){
    return room??=readHome(inside).then(({objects})=>{
      const glass=new T.MeshBasicMaterial({color:0xc0defb,side:T.DoubleSide,transparent:true,opacity:.007,depthWrite:false})
      for(const item of objects)if(item){
        if(item.userData.role==='outside')item.visible=false
        if(/三联玻璃|外窗、矮墙|落地窗与插销/.test(item.name)){
          item.traverse(m=>{if(m.isMesh&&m.material?.name==='glass')m.material=glass})
        }
      }
      const bulb=new T.PointLight(0xffd19c,9,6,1.7)
      bulb.position.set(4.3,2.6,1.4);inside.add(bulb)
      ready=true
    })
  }
  function move(dt,mode){
    const {x,y:alt,z}=camera.position,yaw=camera.rotation.y+Math.PI
    const distance=physics?Math.hypot(x-f.x,z-f.z):0
    // Measure the actual displacement after the city's wall/terrain sweep.
    // A jump along the tour scrubber is a cut, never an acceleration.
    if(!physics||Math.hypot(distance,alt-f.alt)>Math.max(3,dt*130)){
      physics?.dispose();physics=suspension()
      f.speed=f.turn=0
    }else if(dt>0){
      const along=(x-f.x)*Math.sin(yaw)+(z-f.z)*Math.cos(yaw)
      f.speed=(along<-.0001?-1:1)*distance/dt
      const delta=yaw-f.yaw
      f.turn=damp(f.turn,clamp(Math.atan2(Math.sin(delta),Math.cos(delta))/(dt*.8),-1,1),8,dt)
    }
    Object.assign(f,{x,z,alt,yaw,active:true,cockpit:mode===4})
    physics.update(dt,f,{showCanopy:mode===1})
  }
  function landscape(dt,t,state,force){
    if(!f.cockpit)return city.render(dt,t,state.sky,force)
    deck.pose(eye,f,dt)
    // The city uses a -Z camera for navigation. Pose the +Z helm relative
    // to it for one render only. The flight path and map stay unperturbed.
    const fov=camera.fov
    saved.copy(camera.rotation)
    base.copy(camera.quaternion).multiply(forward)
    offset.copy(eye.position).sub(seat).applyQuaternion(base)
    camera.position.add(offset)
    camera.quaternion.copy(base).multiply(eye.quaternion)
    camera.fov=eye.fov
    try{city.render(dt,t,state.sky,force)}
    finally{
      camera.position.set(f.x,f.alt,f.z);camera.rotation.copy(saved)
      camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
    }
  }
  function render(dt,t,state,force){
    const {house:mode}=state
    if(f.cockpit&&mode!==4){deck.center(true);deck.dispose()}
    if(mode===1||mode===4)move(dt,mode)
    else if(f.active){
      f.active=f.cockpit=false
      craft.tick(0,t,f,renderer,city.light)
      physics.dispose();physics=null;f.motion=null
    }
    const {ink,rt}=city.output
    ink.cabin=!!(mode&&(f.active||ready))
    ink.update(dt,mode===1?f:{external:!ink.cabin||f.cockpit},{outside:{rig:craft}})
    if(!ink.cabin)return city.render(dt,t,state.sky,force)
    eye.copy(camera)
    eye.near=.028;eye.far=130;eye.updateProjectionMatrix()
    landscape(dt,t,state,force)
    if(f.active){
      eye.layers.enable(4)
      const auto=renderer.autoClear
      renderer.autoClear=true
      try{craft.tick(dt,t,f,renderer,city.light)}finally{renderer.autoClear=auto}
    }
    if(mode===1){
      const aspect=clamp(eye.aspect,.43,1.77)
      // Zoom only the city lens. Keep the whole craft above the controls
      // even on the long-lens survey views or with the nose tilted up.
      eye.fov=clamp(eye.fov,45,72);eye.updateProjectionMatrix()
      const r=(31+6/aspect)*.69/Math.tan(eye.fov*Math.PI/360)
      const h=clamp(.35-camera.rotation.x*.36,.21,.72)
      eye.position.set(2.7+r*(.21-f.motion.follow*.6),6.8+r*h,-.5-r)
      eye.lookAt(2.7,12.6,-.5)
    }else if(!f.cockpit){
      const bay=mode===3
      eye.position.set(...(bay?[4.46,1.58,-2.1]:[4.142,1.58,4.605]))
      eye.rotation.set(clamp(camera.rotation.x,-.84,.48),bay?-Math.PI*.5:Math.PI,0,'YXZ')
      fill.intensity=1.89-city.light.lightMix.z*.91
      key.intensity=1.43-city.light.lightMix.z*1.27
    }
    renderer.setRenderTarget(ink.code.active?rt:null);renderer.clearDepth()
    if(f.active)craft.sort(eye,renderer)
    renderer.render(f.active?outside:inside,eye)
    const lens=f.cockpit?deck.draw(renderer,f,bearing(camera),f.alt-city.ground(f.x,f.z),city.light):eye
    if(ink.code.active)ink.code.finish(rt,lens)
  }
  return {load,render,zoom:deck.zoom,hit:deck.hit,get ready(){return ready},get flight(){return f}}
}
