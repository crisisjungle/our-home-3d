// Check the three side roads and the fitted coast route against the same
// clipped triangles and collision probes used by a pedestrian.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {buildSync}=require('esbuild')
const src=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {batch} from '../outside-art.js'
  export {createGround} from './ground.js'
  export {footing} from './footing.js'
  export {roads} from './settlement.js'
  export {roadside} from './road-profile.js'
  export {coastVerge} from './saebol-walk.js'
  export {turnout} from './saebol-turnout.js'
`},platform:'node',format:'cjs',bundle:true,write:false,loader:{'.webp':'empty'}})
const api={exports:{}}
new Function('module','exports','require',src.outputFiles[0].text)(api,api.exports,require)
const {batch,createGround,footing,roads,roadside,coastVerge,turnout}=api.exports
const ground=createGround(),main=batch(),side=batch(),limits=[]
roads(main,ground,{drive(){},ambient(){}})
turnout(side,ground,null,(...args)=>limits.push(args))
const mesh=side.geometry(),index=mesh.index.array
const {position,pattern}=mesh.attributes
assert(position.array.every(Number.isFinite)&&pattern.array.every(Number.isFinite))
let faces=0
for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2]
  if(!pattern.getZ(a))continue // posts and sign faces
  const avg=key=>(position[key](a)+position[key](b)+position[key](c))/3
  const e=-avg('getX'),n=avg('getZ'),h=avg('getY')-ground.elevation(e,n)
  assert(h>-.025&&h<.096,`Floating or buried turn at ${e},${n} by ${h} m`)
  faces++
}
assert(faces>0)
for(const [x,z] of [[1168.27,-486.44],[1378.03,-473.96]]){
  assert(limits.some(([e,n,,,y])=>Math.hypot(e-x,n-z)<.6&&y-ground.elevation(e,n)>1.8),
    `Missing roadside sign at ${x},${z}`)
}
const paths=footing(ground,{traverse:cb=>{
  for(const geometry of [mesh,main.geometry()])cb({isMesh:true,userData:{footing:'path'},geometry})
}})
const point=(s,r)=>roadside(s,r).slice(0,2)
let probes=0,steps=0,maxRise=0
// Inside each interruption of the shoulder, no exposed turf or vertical
// lip should separate the apron from the highway. Check both U entrances.
for(const [low,high,side] of [[884,900.8,-1],[1032.9,1037,-1],[1026.6,1043.8,1],[1068.8,1085.4,1]]){
  for(let s=low+.1;s<high-.1;s+=.12)for(const r of [3.58,3.598,3.603,3.62]){
    const hit=paths.sample(...point(s,side*r))
    assert(hit.h-hit.bed>.055,`Open shoulder at ${s},${r*side}`)
    probes++
  }
}
assert.equal(paths.sample(...point(1056,7)).kind,'grass')
assert.equal(paths.sample(...point(1056,16)).kind,'path')
function walk(points,stride,highway=false){
  let hit=paths.sample(...points[0])
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[e,n]=points[i]
    const count=Math.ceil(Math.hypot(e-a,n-b)/stride),dx=(e-a)/count,dn=(n-b)/count
    for(let k=1;k<=count;k++){
      const x=a+dx*k,z=b+dn*k,old=hit
      hit=paths.walk(x,z,old,dx,dn)
      assert(hit&&!hit.wall,`Blocked at ${x},${z}`)
      assert(highway?hit.kind==='road':hit.kind==='road'||hit.kind==='path',`Off road at ${x},${z}`)
      maxRise=Math.max(maxRise,Math.abs(hit.h-old.h))
      steps++
    }
  }
}
// Independently sampled transverse positions, not the source mesh rows.
const drives=[
  [[892.4,0],[892.4,-7],[891.9,-12],[890.8,-16],[889.4,-21],[888,-24]],
  [[1034.9,0],[1034.9,-3.6],[1032.9,-5.85],[1031,-8.63],[1029,-11.44],[1026.4,-15.76],[1022.26,-20.81]],
  [[1035.2,0],[1035.2,6],[1039.5,11.7],[1043.4,16.5],[1055,16],[1065,15.3],[1071,12],[1075,7],[1077,0]]
]
for(const route of drives){
  const points=route.map(p=>point(...p))
  for(const stride of [.047,.208]){
    walk(points,stride)
    walk(points.toReversed(),stride)
  }
}
// Near the bridge the original OSM bend is up to 2.8 m seaward of the
// orthophoto. A wide bridge taper used to omit 76 m of this walking line.
const coast=coastVerge()
walk(coast,.082,true)
walk(coast.toReversed(),.082,true)
// The map centreline ran directly under the old walking guide from
// the 8 m road bridge towards the north footpath. Project onto the
// guide between its corners, including the bend by the western end.
let nearest=Infinity,outside=0
for(let s=52;s>=-265.5;s-=.25){
  const [e,n,sin,cos]=roadside(s,0)
  let r,gap=Infinity
  for(let i=1;i<coast.length;i++){
    const [x,z]=coast[i-1],dx=coast[i][0]-x,dz=coast[i][1]-z
    const f=Math.min(1,Math.max(0,((e-x)*dx+(n-z)*dz)/(dx*dx+dz*dz)))
    const a=x+f*dx-e,b=z+f*dz-n
    if(a*a+b*b<gap){gap=a*a+b*b;r=b*cos-a*sin}
  }
  assert(r< -2.4&&r> -3.6,'Verge at '+s+' m: '+r)
  if(Math.abs(s)<=4)assert(r> -2.6)
  nearest=Math.min(nearest,-r)
  outside=Math.max(outside,-r)
}
assert(maxRise<.056,`Unexpected step of ${maxRise} m`)
console.log(JSON.stringify({faces,steps,probes,maxRise,signs:2,nearest,outside}))
