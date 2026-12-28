// Offline checks. Both LODs must be collision-free on the advertised
// routes, including the arcade corridors that pass under a roof.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {build} from '../../../web/europe/galleria/model.js'
import {navigation} from '../../../web/europe/galleria/navigation.js'
import {volumes} from '../../../web/europe/galleria/volumes.js'
import atlas from '../../../web/europe/galleria/atlas.json' with {type:'json'}

const base=new URL('../../../web/europe/galleria/',import.meta.url)
const bytes=fs.readFileSync(new URL('atlas.webp',base))
assert.equal(bytes.toString('ascii',8,12),'WEBP')
const [W,H]=atlas.size
for(const [name,[x,y,w,h]] of Object.entries(atlas.patch)){
  assert.ok(x>=6&&y>=6&&x+w<=W-6&&y+h<=H-6&&w>0&&h>0,name)
}
assert.equal(volumes.length,388)
assert.equal(volumes.reduce((n,v)=>n+v.faces.length/3,0),10168)
const grid=navigation(),bounds=new T.Box3(),cast=new T.Raycaster()
const list=[[],[]],triangles=[0,0]
const material=new T.MeshBasicMaterial({side:T.DoubleSide})
let count=0
for(const {name,tier,geometry:g,kind,hinge,sign} of build()){
  count++
  assert.ok(g.index.count>0&&g.index.count%3===0,name)
  for(const a of Object.values(g.attributes)){
    assert.equal(a.count,g.attributes.position.count,name)
    assert.ok(a.array.every(Number.isFinite),name)
  }
  assert.ok(g.index.array.every(i=>i<g.attributes.position.count),name)
  const mesh=new T.Mesh(g,material)
  mesh.name=name
  if(hinge){
    mesh.position.fromArray(hinge)
    mesh.rotation.y=-sign*1.549
    mesh.updateMatrixWorld()
  }
  bounds.union(g.boundingBox.clone().applyMatrix4(mesh.matrixWorld))
  for(const l of [0,1])if(tier<0||l===tier){
    list[l].push(mesh)
    triangles[l]+=g.index.count/3
  }
  grid.register(g,kind,tier,hinge)
}
const routes=[
  ['Galleria sud',-50.2,-54,-50.67,-158],
  ['Galleria nord',-50.67,-158,-51.4,-252],
  ['Scala',-51.4,-252,-51.5,-264],
  ['Ottagono',-96,-158,-6,-158],
  ['Portici sud',-151,65.9,-86,65.9],
  ['Portici nord-ovest',-151,-69.3,-86,-69.3],
  ['Portici nord-est',-14,-70,47,-70],
  ['Arco · passaggio trasversale',-80,-69.35,-20,-69.54],
  ['Palazzo Reale',10,79,33.5,108],
  ['Rinascente',63.9,-69.3,122.5,-69.8],
  ['Passaggio Duomo',-173.46,.2,-204.97,.2],
  ['Via Carlo Maria Martini',183,36,220,35.5],
  ['Piazza Duomo 31',134,-70.5,158,-70.93],
  ['Corso Vittorio Emanuele I',158,-70.93,173,-72.67],
  ['Corso Vittorio Emanuele II',173,-72.67,203,-83.3]
]
let probes=0,casts=0
for(const [id,x,z,u,v] of routes){
  const distance=Math.hypot(u-x,v-z)
  const samples=Math.ceil(distance*6)
  for(let j=0;j<=samples;j++){
    const a=x+(u-x)*j/samples,b=z+(v-z)*j/samples
    probes++
    if(grid.height(a,b)>.65)assert.notEqual(grid.approach(a,b),null,id+' at '+a+', '+b)
  }
  for(const meshes of list)for(const y of [.36,1.77,2.02]){
    cast.set(new T.Vector3(x,y,z),new T.Vector3(u-x,0,v-z).normalize())
    cast.far=distance
    const [hit]=cast.intersectObjects(meshes,false)
    if(hit)assert.fail(id+' at height '+y+' intersects '+hit.object.name+' at '+hit.point.toArray().join(','))
    casts++
  }
}
assert.ok(grid.height(-50.69,-158.13)>48.55)
assert.ok(grid.height(111.86,156.65)>51.54)
assert.equal(grid.height(0,0),0)
assert.equal(grid.height(260,260),0)
assert.equal(grid.approach(260,260),null)
assert.equal(grid.approach(-174,8),null)
assert.ok(bounds.min.x>=-208&&bounds.min.z>=-274&&bounds.max.x<=228&&bounds.max.z<=217)
console.log(JSON.stringify({volumes:volumes.length,geometryBatches:count,triangles,routes:routes.length,probes,casts,atlas:[W,H],bounds:[bounds.min.toArray(),bounds.max.toArray()]}))
