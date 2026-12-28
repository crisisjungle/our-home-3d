// Both ways around Fákafell, the grass infield, and the route out to
// the road. Exercise the same foot sampler as a player, including posts.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const mod={exports:{}}
const src=require('esbuild').buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {createIceland} from './scene.js'
  export {paddockEN,paddockUV,stableTrack,trackOffset} from './saebol-track.js'
  export {tryMooring,findMooring,en,threshold} from './mooring.js'
  export {chartRoads,chartHouses} from './chart-roads.js'
`},platform:'node',format:'cjs',target:'node20',loader:{'.webp':'empty'},write:false,bundle:true})
new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,require)
globalThis.document={
  createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({width:32})})}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){}})
}
globalThis.window=globalThis
globalThis.location={search:''}
const {createIceland,paddockEN,paddockUV,stableTrack,trackOffset,tryMooring,findMooring,en,threshold,chartRoads,chartHouses}=mod.exports
const {paths,scene}=createIceland()
assert.equal(chartRoads.find(r=>r.id==='Fákafell'),stableTrack)
assert.equal(chartHouses.filter(([id])=>id===223927315).length,2)
let steps=0,length=0,rise=0,gap=0
const loop=stableTrack.coords
assert.deepEqual(loop[0],loop.at(-1))
function inspect(points,stride,onTrack=false){
  let prev=paths.sample(...points[0])
  let total=0
  for(const [x,z] of points.slice(1)){
    const {e,n}=prev,d=Math.hypot(x-e,z-n),N=Math.ceil(d/stride)
    for(let i=1;i<=N;i++){
      const u=e+(x-e)*i/N,v=n+(z-n)*i/N,next=paths.walk(u,v,prev,u-prev.e,v-prev.n)
      assert(next,'Obstruction at '+[u,v])
      if(onTrack){
        assert.equal(next.kind,'path')
        gap=Math.max(gap,Math.abs(next.h-next.bed-.042))
      }
      rise=Math.max(rise,Math.abs(next.h-prev.h));prev=next;steps++
    }
    total+=d
  }
  return total
}
for(const stride of [.054,.217])for(const path of [loop,loop.toReversed()])length=inspect(path,stride,true)
assert(Math.abs(length-265.324)<.03)
assert(gap<.0015)
// The OSM gravel spur used to share a coplanar strip with the oval.
// Test the actual map/mesh way in both directions plus its closest rim.
const spur=chartRoads.find(r=>r.id===64526785)
assert.deepEqual(spur.coords[0],chartRoads.find(r=>r.id===169376942).coords[0])
let clearance=Infinity
for(let j=1;j<spur.coords.length;j++){
  const [e,n]=spur.coords[j-1],[x,z]=spur.coords[j]
  const count=Math.ceil(Math.hypot(x-e,z-n)/.1)
  for(let i=0;i<=count;i++){
    const d=trackOffset(...paddockUV(e+(x-e)*i/count,n+(z-n)*i/count))
    clearance=Math.min(clearance,d-(spur.width+stableTrack.width)/2)
  }
}
assert(clearance>.63&&clearance<.83,'Gravel lane to track gap '+clearance)
for(const route of [spur.coords,spur.coords.toReversed()])inspect(route,.054,true)
assert(gap<.0015)
let masks=0
scene.traverse(mesh=>{
  const a=mesh.geometry?.attributes.aprons
  if(!a)return
  assert.equal(a.itemSize,4)
  assert.equal(a.count,mesh.geometry.attributes.position.count)
  masks+=a.count
})
assert(masks>26000)
let landings=0
for(let u=-117;u<=-42;u+=5)for(let i=0;i<12;i++){
  const [x,z]=paddockEN(u,58.5),yaw=i*Math.PI/6
  const site=tryMooring(paths,x,z,yaw)
  assert(site&&site.pads.length===4,'Land in the ring '+[u,i])
  const gate=en(site,threshold,-site.end-1.2)
  const [U,V]=paddockUV(...gate)
  assert(trackOffset(U,V)<-stableTrack.width/2,'Foot of stairs outside infield at '+[u,i,U,V])
  assert.equal(paths.sample(...gate).kind,'grass')
  assert.equal(findMooring(paths,x,z,yaw).e,x)
  landings++
}
assert(rise<.016)
console.log({length,steps,rise,gap,clearance,masks,landings})
