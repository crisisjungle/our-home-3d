import assert from 'node:assert/strict'
import {Matrix4,PerspectiveCamera,Scene,Vector3} from 'three'
import {openLife} from '../web/ocean/open-life.js'
import {habitat} from '../web/ocean/habitat.js'
import {maxDepth,moorings,seafloor,transect} from '../web/ocean/shelf.js'

const scene=new Scene(),camera=new PerspectiveCamera(63,16/9)
const life=openLife(scene,habitat(scene),seafloor)
const root=scene.getObjectByName('连续水层 · 鱼群与漂游生物')
const sites=root.getObjectByName('大陆架至海沟 · 沿途生物')
const mesh=name=>root.getObjectByName(name)

function view(p,q,t=17,dt=0){
  camera.position.set(...p)
  camera.lookAt(...q)
  life.update(t,camera,dt)
  root.updateMatrixWorld(true)
}
function frame(){
  const rows=[]
  root.traverseVisible(o=>{
    if(!o.geometry)return
    const row=[o.id,...o.matrixWorld.elements]
    if(o.isInstancedMesh){
      assert.ok(o.count<=o.instanceMatrix.count,o.name)
      row.push(o.count,o.instanceMatrix.array.slice(0,16*o.count))
      const drift=o.geometry.attributes.drift
      if(drift)row.push(drift.array.slice(0,3*o.count))
    }
    rows.push(row)
  })
  return rows
}

// Revisiting a site at the same time after a long pressure jump restores
// the same individual poses, not a new draw from a random generator.
const pod=[[6,-42,-177],[11,-44,-192]]
view(...pod)
const first=frame()
assert.ok(mesh('岬角 · 座头鲸结伴').visible)
const adult=mesh('座头鲸 · 横越水道'),calf=mesh('座头鲸 · 同行幼鲸')
assert.ok(adult.scale.x>calf.scale.x&&adult.position.distanceTo(calf.position)>3)

view([-2,-86,-284],[-2,-91,-291])
assert.ok(sites.children.filter(o=>o.visible&&o.name.includes('斑纹鳐')).length>=3)
assert.ok(mesh('沙丁鱼').count>360)
view([-12,-279,-495],[-13,-282,-500])
assert.ok(mesh('栉水母').count>24)
view([29,-995,-1011],[18,-1006,-1013])
assert.ok(mesh('峡口 · 管水母摄食螺旋').visible)
view([16,-2146,-1833],[10,-2156,-1839])
assert.ok(mesh('深海带 · 冥河水母的四条口腕').visible)

const ventView=[[2,-2885,-2520],[-5,-2898,-2527]]
view(...ventView)
const field=mesh('热泉 · 矿物烟囱群')
assert.ok(field.count>5&&mesh('热泉 · 沿流扩散的烟羽').visible)
const vent=new Matrix4()
field.getMatrixAt(0,vent)
const [x,y,z]=vent.elements.slice(12)
const top=life.top(x,z)
assert.ok(top>=y+vent.elements[5],'smoker mouth exceeds the collision surface')
const chimneyFrame=frame()

view([21,-3988,-4417],[16,-4003,-4425])
assert.ok(mesh('软泥底 · 海猪群').count>20)
view([-30,-4950,-6801],[-40,-4966,-6813])
assert.ok(mesh('深海平原 · 玻璃海绵林').count>30)
view([13,-5910,-7500],[8.6,-5916,-7503])
assert.ok(mesh('海沟 · 层状断崖').count>0)
assert.ok(mesh('深渊坡脚 · 大耳章鱼').visible)
view([16,-8021,-8617],[14,-8022,-8618])
assert.ok(sites.children.filter(o=>o.visible&&o.name.includes('狮子鱼')).length>=3)
assert.equal(life.top(x,z),top,'collision must persist outside the drawing radius')
assert.equal(field.count,0)
view(...ventView)
assert.deepEqual(frame(),chimneyFrame)
view(...pod)
assert.deepEqual(frame(),first)

const p=new Vector3()
let quiet=0,samples=0
for(let d=0;d<=maxDepth;d+=.5){
  transect(d,p)
  assert.ok(life.top(p.x,p.z)<=seafloor(p.x,p.z),'blocked transect at '+d)
  if(d<3800||d%17!==0)continue
  camera.position.copy(p)
  camera.rotation.set(-.66,.69,0,'YXZ')
  life.update(d,camera,.03)
  const clear=root.children.every(o=>!o.isInstancedMesh||o.count===0)
  if(clear)quiet++
  samples++
  const moving=frame()
  life.update(d,camera,0)
  assert.deepEqual(frame(),moving,'pause changed a moving frame')
}
assert.ok(quiet>samples*.6,'repeating foreground clusters on the abyssal plain')
for(const mark of moorings)assert.equal(life.top(mark.x,mark.z),-Infinity)

// The paired swimmers share some meshes. Each resource has just one owner.
const disposals=new Map()
root.traverse(o=>{
  for(const item of [o.geometry,o.material,o.isInstancedMesh&&o]){
    if(!item||disposals.has(item))continue
    disposals.set(item,0)
    item.addEventListener('dispose',()=>disposals.set(item,disposals.get(item)+1))
  }
})
life.dispose()
assert.equal(root.parent,null)
assert.ok([...disposals.values()].every(n=>n===1))
console.log('Repeated visits, static clearance, pause, disposal and all encounter bands passed.',
  quiet+'/'+samples,'quiet abyssal samples.')

