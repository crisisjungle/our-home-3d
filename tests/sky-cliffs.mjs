import assert from 'node:assert/strict'
import * as T from 'three'
import {createCliffs} from '../web/skylands/cliffs.js'
import {seaLevel} from '../web/skylands/rock-surface.js'

const scene=new T.Scene(),seconds={value:0}
const camera=new T.PerspectiveCamera(62,1.65,.4,16000)
const renderer={getDrawingBufferSize:v=>v.set(1088,660)}
const cliffs=createCliffs(scene,{
  seconds,lightMix:new T.Vector3(1,0,0),sunDir:new T.Vector3(.65,.65,-.45).normalize(),craft:new T.Vector3()
})
for(let z=-120;z<=120;z+=2)for(let x=-120;x<=120;x+=2)assert.equal(cliffs.heightAt(x,z),seaLevel)

const point=new T.Vector3(),m=new T.Matrix4(),checked=new Set()
const solid=['风铃站','扇冠树','雾岸灌丛','流纹岩台地','四道飞瀑']
const total=new Map(solid.map(key=>[key,0]))
const resources=new Set(),disposed=new Set()
const watch=resource=>{
  if(resources.has(resource))return
  resources.add(resource)
  resource.addEventListener('dispose',()=>disposed.add(resource))
}
scene.traverse(o=>{
  if(!o.isMesh&&!o.isPoints)return
  watch(o.geometry);watch(o.material)
  if(o.isInstancedMesh)watch(o)
  for(const u of Object.values(o.material.uniforms))if(u.value?.isTexture)watch(u.value)
})

// Check solid vertices against the height field used by flight and camera.
// Spray, the vertical sheets of falling water, birds and light are permeable.
function sample(mesh){
  const key=mesh.name||mesh.parent?.name
  if(!mesh.isMesh||!total.has(key))return
  const g=mesh.geometry
  const {position,flowData}=g.attributes
  if((flowData||key==='流纹岩台地')&&checked.has(g))return
  checked.add(g)
  let count=0
  for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){
    if(mesh.isInstancedMesh)mesh.getMatrixAt(i,m)
    for(let j=0;j<position.count;j++){
      if(flowData&&flowData.getZ(j)>0){
        // Each free jet needs clear space between its lip and the sea.
        const s=flowData.getY(j)
        if(s>.2&&s<.98){
          const {x,y,z}=point.fromBufferAttribute(position,j)
          assert.ok(cliffs.heightAt(x,z)<y,'水帘在入海前撞到岩台')
        }
        continue
      }
      point.fromBufferAttribute(position,j)
      if(mesh.isInstancedMesh)point.applyMatrix4(m)
      point.applyMatrix4(mesh.matrixWorld)
      const {x,y,z}=point
      if(x*x+z*z>2240**2)continue
      count++
      if(!(cliffs.heightAt(x,z)>=y-.01))assert.fail(`${key} 超出碰撞高度 ${x},${y},${z}`)
    }
  }
  total.set(key,total.get(key)+count)
}
const drawn=new Set()
for(let j=0;j<24;j++){
  const t=j*Math.PI/12
  seconds.value=t/.216
  camera.position.set(0,25,0)
  camera.lookAt(Math.cos(t)*600,40,Math.sin(t)*600);camera.updateMatrixWorld()
  cliffs.update(camera,renderer);scene.updateMatrixWorld()
  scene.traverse(sample)
  const g=scene.getObjectByName('流纹岩台地').geometry
  assert.ok(g.drawRange.count>0&&g.drawRange.count<=g.index.count)
  drawn.add(g.drawRange.count)
}
assert.ok(drawn.size>1)
for(const [key,count] of total)assert.ok(count>0,key)
cliffs.dispose()
assert.equal(scene.children.length,0)
assert.equal(disposed.size,resources.size)
console.log('峡谷起飞净空、旋转叶轮、实体高度、视锥裁切与资源释放通过',Object.fromEntries(total))
