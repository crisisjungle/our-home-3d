import * as T from 'three'
import {roofScope} from './airship/scope.js'
import {facade} from './airship/finish.js'
import {bouquet} from './airship/bouquet.js'
import {slipstream} from './airship/slipstream.js'
import {bindWeather,craftWeather} from './iceland/craft-light.js'
import {undercarriage} from './iceland/porch.js'

const up=new T.Vector3(0,1,0),sun=new T.Vector3(.65,.65,-.45).normalize()
export function airship(){
  const group=new T.Group(),rig=new T.Group()
  group.position.set(2.7,0,-.5);group.name='飞屋 · 栖风号';group.visible=false
  const wind=slipstream()
  group.add(rig,wind.mesh)
  const clear=new T.Vector2()
  const light={...craftWeather(),veil:{value:clear},sun:{value:sun.clone()},lightMix:{value:new T.Vector3(1,0,0)},
    waterUp:{value:up.clone()},waterGap:{value:999}}
  const inverse=new T.Quaternion()
  let body,canopy,scope,lastWorld=null,feet
  function assemble(){
    if(body)return
    body=facade(light);canopy=bouquet(light)
    feet=undercarriage(body.hull)
    rig.add(body.hull,canopy.group)
    scope=roofScope(group,canopy,light)
    rig.traverse(m=>m.layers.enable(4))
  }
  // The first shadow draw uploads the entire cottage. Do it while loading
  // the Iceland scene, before the player starts steering. Leave physics,
  // lift state and the player's camera unchanged.
  function prepare(renderer,camera,scene,world){
    if(body||!renderer)return
    assemble()
    bindWeather(light,world.skyLight)
    light.sun.value.copy(world.sunDir)
    body.shadow(renderer)
    group.visible=true
    try{renderer.render(scene,camera)}
    finally{group.visible=false}
  }
  function tick(dt,t,f,renderer,world,field){
    group.visible=!!f.active
    if(!f.active){
      feet?.update(null)
      if(lastWorld){canopy.reset();body.reset?.();lastWorld=null;rig.rotation.set(0,0,0);rig.position.y=0}
      if(light.overIceland.value)bindWeather(light,null)
      return
    }
    assemble()
    if(lastWorld&&lastWorld!==world){canopy.reset();body.reset?.()}
    lastWorld=world
    feet.update(f.berth)
    body.hull.visible=!!f.external&&!f.cockpit
    light.veil.value=world?.veil||clear
    bindWeather(light,world?.skyLight)
    if(world?.lightMix)light.lightMix.value.copy(world.lightMix)
    else light.lightMix.value.set(1,0,0)
    light.sun.value.copy(world?.sunDir||sun).applyAxisAngle(up,-f.yaw)
    const m=f.motion
    rig.rotation.set(m?.pitch||0,0,m?.roll||0)
    rig.position.y=m?.heave||0
    light.waterGap.value=Math.min(999,(m?.waterGap??999)+rig.position.y)
    light.waterUp.value.copy(up).applyQuaternion(inverse.copy(rig.quaternion).invert())
    const step=m?.frozen?0:dt
    wind.update(step,f,light.lightMix.value)
    body.tick?.(step,f,field)
    if(body.hull.visible)body.shadow(renderer)
    canopy.tick(step,f)
    canopy.group.visible=!!f.external&&(!f.cockpit||!!canopy.physics.drifting.length)
  }
  function dispose(){
    feet?.dispose();body?.dispose();canopy?.dispose();wind.dispose()
  }
  return {group,tick,prepare,dispose,structure:rig,get cords(){return canopy?.cords},sort(camera,renderer){if(canopy?.group.visible)canopy.sort(camera,renderer.domElement.height)},stow(){canopy?.reset()},get scope(){return scope},get physics(){return canopy?.physics}}
}
