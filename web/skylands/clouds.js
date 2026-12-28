import * as T from 'three'
import {weather,coverageSampler} from './sky-volume.js'
import {cloudInteraction} from './cloud-mist.js'
import {archipelago,islandsVertex} from './sky-ocean.js'
import {vertex,wisps,clouds,landShader} from './sky-shaders.js'

// Two scales for the sky: a low-frequency 3D scattering integral, then a
// full-resolution horizon / sun / high cirrus pass behind scene geometry.
export function createClouds(scene,{variant,seconds,lightMix,sunDir,craft}){
  const cliffs=variant==='cliffs'
  const w=weather(cliffs)
  const cloudPass=new T.Scene()
  const rt=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const uniforms={seconds,sunDir:{value:sunDir},lightMix:{value:lightMix},craft:{value:craft},
    cameraMatrix:{value:null},unproject:{value:null},banks:{value:rt.texture},
    volumeOrigin:{value:w.origin},volumeScale:{value:w.scale},
    grain:{value:w.detail},shape:{value:w.shape}}
  const rect=new T.PlaneGeometry(2,2)
  const mist=cloudInteraction(scene,uniforms,cliffs,coverageSampler(w,cliffs,seconds))
  const defines=cliffs?{}:{SEA:1}
  let islands,atoll
  if(!cliffs){
    atoll=archipelago()
    uniforms.shelf={value:atoll.shelf}
    uniforms.water={value:atoll.water}
    islands=new T.Mesh(atoll.terrain,new T.ShaderMaterial({uniforms,
      vertexShader:islandsVertex,fragmentShader:landShader}))
    islands.name='云下群岛'
    scene.add(islands)
  }
  function plane(shader){
    const mesh=new T.Mesh(rect,new T.ShaderMaterial({uniforms,defines,vertexShader:vertex,
      fragmentShader:shader,depthWrite:false}))
    mesh.frustumCulled=false
    return mesh
  }
  const sky=plane(wisps),puffs=plane(clouds)
  sky.name='层云与天光'
  sky.renderOrder=8
  scene.add(sky)
  cloudPass.add(puffs)
  const size=new T.Vector2()
  // The expensive scattering pass can run at a lower resolution without
  // downsampling the house, the terrain or the sky gradient. Use simulation
  // time to detect sustained slow frames and avoid oscillating on one hiccup.
  const ceiling=globalThis.matchMedia?.('(pointer: coarse)').matches ? 160000 : 365000
  let budget=ceiling,previous=0,slow=0,fast=0
  function update(eye,renderer){
    const target=renderer.getRenderTarget()
    if(target)size.set(target.width,target.height)
    else renderer.getDrawingBufferSize(size)
    const delta=seconds.value-previous
    previous=seconds.value
    if(delta>0&&delta<.1){
      slow=delta>.032?slow+1:Math.max(0,slow-1)
      fast=delta<.021&&budget<ceiling?fast+1:0
      if(slow>=12){
        budget=Math.max(78000,Math.round(budget*.42))
        slow=0
      }else if(fast>=180){
        budget=Math.min(ceiling,budget*2)
        fast=0
      }
    }
    const maxPixels=target?budget:Math.min(125000,budget)
    const scale=Math.min(.65,Math.sqrt(maxPixels/(size.x*size.y)))
    rt.setSize(Math.max(1,Math.round(size.x*scale)),Math.max(1,Math.round(size.y*scale)))
    uniforms.cameraMatrix.value=eye.matrixWorld
    uniforms.unproject.value=eye.projectionMatrixInverse
    try{
      renderer.setRenderTarget(rt)
      renderer.render(cloudPass,eye)
    }finally{
      renderer.setRenderTarget(target)
    }
  }
  function dispose(){
    mist.dispose()
    if(islands){
      islands.removeFromParent()
      islands.material.dispose()
      atoll.water.dispose()
      atoll.shelf.dispose()
      atoll.terrain.dispose()
    }
    sky.removeFromParent()
    cloudPass.clear()
    rect.dispose()
    puffs.material.dispose()
    sky.material.dispose()
    rt.dispose()
    w.shape.dispose()
    w.detail.dispose()
  }
  return {update,dispose,field:mist.field,coverageAt:mist.coverageAt,mistAt:mist.mistAt,tick:mist.tick}
}
