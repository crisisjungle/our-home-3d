// CPU-only route test. Check the real centre strip, the raised grid and
// the dropped pedestrian crossing with the player's own collision code.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {buildSync}=require('esbuild')
const result=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {batch} from '../outside-art.js'
  export {createGround} from './ground.js'
  export {roads} from './settlement.js'
  export {saebolRoads} from './saebol-road.js'
  export {outbound} from './saebol-outbound.js'
  export {footing} from './footing.js'
  export {Scene,Mesh} from 'three'
`},platform:'node',format:'cjs',bundle:true,write:false,loader:{'.webp':'empty'}})
const api={exports:{}}
new Function('module','exports','require',result.outputFiles[0].text)(api,api.exports,require)
const {Scene,Mesh,createGround,roads,saebolRoads,batch,outbound,footing}=api.exports
const scene=new Scene(),terrain=createGround(),shades={drive(){},ambient(){}},limits=[]
function register(part){
  const mesh=new Mesh(part.geometry())
  mesh.userData.footing='path'
  scene.add(mesh)
  return mesh.geometry
}
const base=batch()
roads(base,terrain,shades)
saebolRoads(base,terrain,shades,()=>{})
register(base)
const add=batch()
outbound(add,terrain,shades,(...args)=>limits.push(args))
const geo=register(add)
const data=footing(terrain,scene)
const {position,pattern}=geo.attributes
assert(position.array.every(Number.isFinite))
assert(pattern.array.every(Number.isFinite))
assert(limits.filter(([e,n,w,d,h])=>h-terrain.elevation(e,n)>6).length>=11)
assert.equal(limits.filter(([e,n])=>Math.hypot(e-1615,n+428)<6).length,3)
for(let i=0;i<position.count;i++){
  if(Math.abs(pattern.getZ(i)-1.19)>.0001)continue
  const y=position.getY(i)-terrain.elevation(-position.getX(i),position.getZ(i))
  assert(y>.084&&y<.201,'Incorrect paint or curb elevation '+y)
}
const ways=require('../web/iceland/map.json').roads
const path=id=>ways.find(v=>v[0]===id)[2]
const route=[...path(543484977),...path(543484979).slice(1,5)]
let steps=0,grid=0,refuges=0,gravel=0,maxRise=0
function walk(a,b,offset,footpath=false){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
  const n=Math.ceil(l/.039),de=dx/n,dn=dz/n
  const x=a[0]-offset*dz/l,z=a[1]+offset*dx/l
  let prev=data.sample(x,z)
  for(let i=1;i<=n;i++){
    const e=x+de*i,q=z+dn*i,next=data.walk(e,q,prev,de,dn)
    assert(next,'Outbound crossing blocked at '+[e,q]+' offset '+offset)
    const r=next.h-next.bed
    assert(r>(footpath?-.001:.083)&&r<.214,'Wrong height at '+[e,q,r])
    if(footpath)gravel++
    if(Math.hypot(e-1615,q+428)<1.6&&r>.108)grid++
    if(r>.17)refuges++
    maxRise=Math.max(maxRise,Math.abs(next.h-prev.h))
    prev=next
    steps++
  }
}
for(const offset of [0,-.21,.21]){
  for(let j=1;j<route.length;j++){
    walk(route[j-1],route[j],offset)
    walk(route[j],route[j-1],offset)
  }
}
const theta=Math.atan2(75.7,210.7)
const cross=k=>[1946.45-k*Math.sin(theta),-261.49+k*Math.cos(theta)]
for(const offset of [0,-.62,.62])walk(cross(-4.35),cross(4.35),offset)
// Check both directions on the actual southern footpath. The gate and
// all the lamp poles need to leave a pedestrian's body radius clear.
const foot=path(1591303594)
for(let i=1;i<foot.length;i++){
  walk(foot[i-1],foot[i],0,true)
  walk(foot[i],foot[i-1],0,true)
}
assert(grid>130&&refuges>3100)
console.log(JSON.stringify({steps,triangles:geo.index.count/3,grid,gravel,refuges,maxRise}))
