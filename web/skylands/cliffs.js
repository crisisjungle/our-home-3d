import * as T from 'three'
import {terns} from './rock-birds.js'
import {flightView} from './rock-view.js'
import {plantCanyon,windStation} from './rock-grove.js'
import {shadowAtlas} from './rock-shadow.js'
import {addWater} from './rock-water.js'
import {buildMesas} from './rock-mesas.js'
import {canopyMap,grain,strata} from './rock-surface.js'

export function createCliffs(scene,{seconds,lightMix,sunDir,craft}){
  const world=new T.Group(),size=new T.Vector2()
  world.name='风铃峡谷';scene.add(world)
  const map=canopyMap()
  const {geometry,trees,mesas}=buildMesas(map)
  const uniforms={seconds,lightMix:{value:lightMix},sunDir:{value:sunDir},craft:{value:craft},
    screenHeight:{value:800},grain:{value:grain()},relief:{value:null}}
  uniforms.relief.value=map.relief()
  const {tick:rotateSails,shade}=windStation(world,uniforms,map)
  const {leaves,show}=plantCanyon(world,uniforms,trees,map)
  Object.assign(uniforms,shadowAtlas(geometry,leaves,shade))
  shade.dispose()
  const rocks=new T.Mesh(geometry,strata(uniforms))
  rocks.name='流纹岩台地';world.add(rocks)
  addWater(world,uniforms,map)
  const birds=terns(world,uniforms)
  const visible=flightView(geometry,mesas,show)
  function update(eye,renderer){
    visible(eye)
    birds(seconds.value)
    rotateSails(seconds.value)
    uniforms.screenHeight.value=renderer.getDrawingBufferSize(size).y
  }
  function dispose(){
    world.removeFromParent()
    const materials=new Set(),geometries=new Set()
    world.traverse(o=>{
      if(o.material)materials.add(o.material)
      if(o.geometry)geometries.add(o.geometry)
      if(o.isInstancedMesh)o.dispose()
    })
    materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose())
    uniforms.lightGrid.value.dispose();uniforms.grain.value.dispose();uniforms.relief.value.dispose()
    world.clear()
  }
  return {heightAt:map.heightAt,update,dispose}
}
