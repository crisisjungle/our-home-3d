import * as T from 'three'
import {createClouds} from './clouds.js'
import {createCliffs} from './cliffs.js'

export const skylands={
  sea:['云海群岛','穿过积云，去海面追日落'],
  cliffs:['风铃峡谷','飞过风塔与悬瀑，穿行石壁之间']
}
export const isSkyland=id=>Object.hasOwn(skylands,id)
export const skyNames=['晴空','晚霞']
const home=new T.Vector3(2.7,0,-.5),up=new T.Vector3(0,1,0)
const noon=new T.Vector3(.65,.65,-.45).normalize(),sunset=new T.Vector3(.97,.17,.32).normalize()

// All terrain is in a fixed metric frame. The apartment, pilot and exterior
// stay near the origin so small props and knots keep their depth precision.
export function createSkyland(variant){
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(53,1,.38,25000)
  const lightMix=new T.Vector3(1,0,0),sunDir=noon.clone(),craft=new T.Vector3()
  const facing=new T.Quaternion(),seconds={value:0}
  const lowSun=variant==='sea'?new T.Vector3(-.061,.127,.98).normalize():sunset
  const env={variant,seconds,lightMix,sunDir,craft}
  const clouds=createClouds(scene,env)
  const cliffs=variant==='cliffs'?createCliffs(scene,env):null
  const veil=new T.Vector2()
  let sky=0,external=false
  // Integrate the same advected density as the sky between the third-person
  // camera and the timber / latex. Keep the window frame clear in the cabin.
  function mist(height){
    const a=eye.position
    const dx=craft.x-a.x,dy=craft.y+height-a.y,dz=craft.z-a.z
    let sum=0
    for(let i=0;i<8;i++){
      const r=(i+.5)/8
      sum+=clouds.mistAt(a.x+dx*r,a.y+dy*r,a.z+dz*r)
    }
    return Math.min(.68,1-Math.exp(-.019*sum*Math.hypot(dx,dy,dz)/8))
  }
  function setSky(index){
    if(index===0||index===1)sky=index
  }
  function tick(dt,t,f){
    seconds.value+=dt
    const weight=T.MathUtils.damp(lightMix.y,sky,2.65,dt)
    const m=Math.abs(weight-sky)<1e-4?sky:weight
    lightMix.set(1-m,m,0)
    sunDir.lerpVectors(noon,lowSun,m).normalize()
    external=!!(f.active&&f.external)
    craft.set(f.x,f.alt,f.z)
    facing.setFromAxisAngle(up,f.yaw)
    clouds.tick(dt,f)
  }
  function render(renderer,cam){
    eye.position.copy(cam.position).sub(home).applyQuaternion(facing).add(craft)
    eye.quaternion.copy(facing).multiply(cam.quaternion)
    if(eye.fov!==cam.fov||eye.aspect!==cam.aspect||eye.zoom!==cam.zoom){
      eye.aspect=cam.aspect;eye.fov=cam.fov;eye.zoom=cam.zoom;eye.updateProjectionMatrix()
    }
    eye.updateMatrixWorld()
    if(external)veil.set(mist(4),mist(22))
    else veil.set(0,0)
    draw(renderer,eye)
  }
  function draw(renderer,view){
    const dirty=renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate=false
    try{
      clouds.update(view,renderer)
      cliffs?.update(view,renderer)
      renderer.render(scene,view)
    }finally{renderer.shadowMap.needsUpdate=dirty}
  }
  // The small sea renderer has its own scale. Sample the actual clouds and
  // island silhouettes here, without the player, before the descent reaches
  // the waves. Five outward faces cover the sky and its reflection.
  async function skyline(renderer,x,y,z){
    const size=matchMedia('(pointer:coarse)').matches?192:384
    const cube=new T.CubeCamera(.38,25000)
    cube.coordinateSystem=renderer.coordinateSystem
    cube.updateCoordinateSystem()
    cube.position.set(x,y,z)
    cube.updateMatrixWorld(true)
    const target=new T.WebGLRenderTarget(size,size)
    const previous=renderer.getRenderTarget()
    const faces=Array.from({length:6},()=>new Uint8Array(size*size*4))
    const light=sunDir.toArray(),dusk=lightMix.y
    const reads=[]
    try{
      try{
        renderer.setRenderTarget(target)
        for(const i of [0,1,2,4,5]){
          draw(renderer,cube.children[i])
          reads.push(renderer.readRenderTargetPixelsAsync(target,0,0,size,size,faces[i]))
        }
      }finally{renderer.setRenderTarget(previous)}
      await Promise.all(reads)
      return {size,faces,light,dusk}
    }finally{target.dispose()}
  }
  function dispose(){clouds.dispose();cliffs?.dispose();scene.clear()}
  return {base:0,render,tick,skyline,homeCamera:camera=>camera,heightAt:cliffs?.heightAt||(()=>-405),dispose,setSky,lightMix,sunDir,
    craft,scene,eye,veil,cloudField:clouds.field,cloudAt:clouds.coverageAt,get sky(){return sky}}
}
