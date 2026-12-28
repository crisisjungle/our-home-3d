import * as T from 'three'
import {instrumentCabin} from './console.js'

const {clamp,damp,smoothstep}=T.MathUtils
const eyeAnchor=new T.Vector3(0,2.31,5.52),origin=new T.Vector3(2.7,0,-.5)
const forward=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI)
const day=new T.Vector3(1,0,0),sun=new T.Vector3(.65,.65,-.45).normalize()

// View rotation is relative to the helm. The route keeps following the ship
// heading when the pilot looks through a side window. The instrument pass has
// its own centimetre near plane and never changes the sky/terrain projection.
export function flightDeck(){
  const eye=new T.PerspectiveCamera(62,1,.018,6),body=new T.Quaternion(),seat=new T.Euler()
  const ray=new T.Raycaster(),ndc=new T.Vector2()
  const light=sun.clone(),up=new T.Vector3(0,1,0)
  let cabin=null,aspect=0,pan=0,tilt=0,angle=0,nod=0,lens=0,incline=0
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  function center(reset=false){
    pan=tilt=lens=0
    if(reset)angle=nod=incline=0
  }
  function look(x,y){
    pan=clamp(pan-x*.0039,-1.21,1.21)
    tilt=clamp(tilt-y*.0034,-.46,.52)
  }
  function zoom(v){lens=clamp(lens+v*.016,-15,7)}
  function hit(x,y){
    if(!cabin)return false
    ray.setFromCamera(ndc.set(x*2-1,1-y*2),eye)
    return ray.intersectObject(cabin.grip,false).length>0
  }
  function pose(cam,f,dt){
    const m=f.motion,calm=reduced?.matches?.23:1
    const rush=smoothstep(m.airSpeed,21,83)*calm
    const shake=(m.impact*.0038+.0019*rush)*calm
    const yaw=pan+calm*(m.follow*.24+.00033*m.ax)
    angle=damp(angle,yaw,11,dt)
    nod=damp(nod,tilt+calm*.011*Math.tanh(m.az/17),12,dt)
    eye.rotation.set(nod+Math.sin(28*m.time)*shake,angle,calm*.074*m.roll,'YXZ')
    eye.position.set(.025*Math.sin(angle)+calm*.00034*m.ax,
      -.018*Math.sin(nod)+calm*.00038*m.ay,.00029*calm*m.az)
    const base=61+5*clamp(1-cam.aspect,0,1)
    eye.aspect=cam.aspect;eye.fov=base+.35*lens+2.7*rush;eye.updateProjectionMatrix()
    seat.set(m.pitch,0,m.roll,'XYZ');body.setFromEuler(seat)
    cam.position.copy(eye.position).applyQuaternion(forward).add(eyeAnchor).applyQuaternion(body).add(origin)
    cam.position.y+=m.heave
    seat.set(m.pitch*(.74*calm),0,m.roll*(.71*calm),'XYZ')
    cam.quaternion.setFromEuler(seat).multiply(forward)
    // Look a few degrees into the climb or dive without moving the
    // instruments under the driver's fingers. Ease back on touchdown.
    incline=damp(incline,.126*calm*Math.tanh(m.vertical/19),4.8,dt)
    cam.rotateX(-.107+incline)
    cam.quaternion.multiply(eye.quaternion)
    cam.fov=base+lens+5.3*rush;cam.updateProjectionMatrix()
  }
  function draw(renderer,f,bearing,altitude,world){
    if(!cabin||aspect!==eye.aspect){
      cabin?.dispose()
      aspect=eye.aspect;cabin=instrumentCabin(aspect)
    }
    light.copy(world?.sunDir||sun).applyAxisAngle(up,-f.yaw)
    cabin.update(f,bearing,altitude,world?.lightMix||day,light,renderer.domElement.clientHeight||innerHeight)
    const auto=renderer.autoClear,dirty=renderer.shadowMap.needsUpdate
    try{
      renderer.autoClear=false
      renderer.shadowMap.needsUpdate=false
      renderer.clearDepth()
      renderer.render(cabin.scene,eye)
      return eye
    }finally{
      renderer.shadowMap.needsUpdate=dirty;renderer.autoClear=auto
    }
  }
  return {center,look,zoom,pose,draw,hit,dispose(){cabin?.dispose();cabin=null}}
}

// Drag the model itself, even after panning the head or changing the lens.
// A second pointer may still look around. Releasing the yoke vents throttle.
export function yoke(helm,available){
  let drag=null
  const control={turn:0,gas:0,begin,move,release}
  function over(e){
    const rect=e.currentTarget.getBoundingClientRect()
    return helm.hit((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height)
  }
  function begin(e){
    if(drag||e.button!==0||!available()||!over(e))return false
    e.currentTarget.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,range:clamp(e.currentTarget.clientHeight*.13,44,108)}
    document.body.classList.add('drag-yoke')
    return true
  }
  function move(e){
    if(!drag){
      if(e.pointerType==='mouse'&&available()&&!e.buttons)document.body.classList.toggle('over-yoke',over(e))
      return false
    }
    if(drag.id!==e.pointerId)return false
    if(!available())return release()
    const axis=value=>Math.sign(value)*clamp((Math.abs(value)-2)/drag.range,0,1)
    control.turn=axis(drag.x-e.clientX)
    control.gas=axis(drag.y-e.clientY)
    return true
  }
  function release(e){
    if(e&&drag?.id!==e.pointerId)return false
    drag=null;control.turn=control.gas=0
    document.body.classList.remove('drag-yoke','over-yoke')
    return true
  }
  return control
}
