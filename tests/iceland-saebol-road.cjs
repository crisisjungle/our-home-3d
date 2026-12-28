// The town road panels and the map must agree with the same triangle sampler.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {buildSync}=require('esbuild')
const mod={exports:{}}
const src=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {batch} from '../outside-art.js'
  export {createGround} from './ground.js'
  export {footing} from './footing.js'
  export {outbound} from './saebol-outbound.js'
  export {roads} from './settlement.js'
  export {through} from './guide.js'
  export {roadsideEN} from './saebol-walk.js'
  export * from './saebol-road.js'
  export * from './saebol-plan.js'
`},platform:'node',format:'cjs',target:'node20',loader:{'.webp':'empty'},write:false,bundle:true})
new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,require)
const {batch,createGround,footing,saebolRoads,outbound,replaceRoad,saebolChart,townEN,townUV,roadsideEN}=mod.exports
const ground=createGround(),b=batch(),posts=[]
saebolRoads(b,ground,null,(...row)=>posts.push(row))
const geometry=b.geometry(),p=geometry.attributes.position.array
const style=geometry.attributes.pattern.array,index=geometry.index.array
const outside=batch()
mod.exports.roads(outside,ground,{drive(){},ambient(){}})
outbound(outside,ground,{},(...row)=>posts.push(row))
const approach=outside.geometry()
const surface=mesh=>footing(ground,{traverse:fn=>{
  for(const g of [mesh,approach])fn({isMesh:true,userData:{footing:'path'},geometry:g})
}})
const paths=surface(geometry),baseIndex=[]
let error=0,count=0
for(let i=0;i<index.length;i+=3){
  const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3
  const paint=style[a+2]>1.17&&geometry.attributes.tint.getX(index[i])>.53
  if(!paint)baseIndex.push(index[i],index[i+1],index[i+2])
  if(style[a+2]<1.14||Math.abs(style[a+2]-1.148)<.0001)continue
  count++
  const e=-(p[a]+p[b]+p[c])/3,n=(p[a+2]+p[b+2]+p[c+2])/3
  const delta=(p[a+1]+p[b+1]+p[c+1])/3-ground.elevation(e,n)
  // Zebra markings are 8 mm above the asphalt.
  if(style[a+2]>1.17)error=Math.max(error,Math.abs(delta-(paint ? .100 : .092)))
  const [u,v]=townUV(e,n)
  const turnout=Math.abs(style[a+2]-1.145)<.0001&&v> -3&&u< -71
  assert(delta>(turnout ? .003 : .055)&&delta<.185,`Floating paving at ${e},${n}: ${delta}`)
}
assert(error<.0005,`Asphalt crossed a terrain diagonal, height error ${error}`)
assert(p.every(Number.isFinite)&&style.every(Number.isFinite))
for(const [u,v] of [[5.26,7.63],[4.13,-13.51],[4.13,-37.37],[4.13,-63.41],[4.13,-89.42]]){
  const [E,N]=townEN(u,v)
  assert(posts.some(([e,n,,,H])=>Math.hypot(e-E,n-N)<.05&&H-ground.elevation(e,n)>5))
}
const locate=(u,v)=>paths.sample(...townEN(u,v))
for(const [u,v] of [[1,38],[1,6],[-35,5.5],[-2.2,-95.4],[14,.5],[57.9,32],[-80,-62],[72,-69],[-210,-106.4]]){
  const hit=locate(u,v)
  assert.equal(hit.kind,'road',`No road at ${u},${v}`)
}
for(const [u,v] of [[-8,45],[-59,5.1],[-8,-45],[3.6,-64],[28,6.83],[-24.4,-106.26]]){
  assert.equal(locate(u,v).kind,'path',`Missing footpath at ${u},${v}`)
}
assert.equal(locate(-21.7,-106.26).kind,'road')
// The broken asphalt end, turnout and narrowing coastal track.
for(const [u,v] of [[-90.7,6.18],[-84.2,8.13],[-81.4,4.13],[-80.1,-.32],[-75.2,4.75]]){
  assert.equal(locate(u,v).kind,'path',`Missing gravel at ${u},${v}`)
}
assert.equal(locate(-82.76,.5).kind,'road')
assert.equal(locate(-90.7,1.5).kind,'grass')
assert.equal(locate(-75.28,6.52).kind,'grass')
const center=locate(-81.36,4.13)
assert(Math.abs(center.h-center.bed-.078)<.0005)
for(const [u,v] of [[-83.69,8.83],[-78.7,7.89],[-74.71,5.94]]){
  const hit=locate(u,v)
  assert(hit.kind==='path'&&hit.h-hit.bed<.012,`Exposed gravel edge at ${u},${v}`)
}
for(const i of [3,4,5,6,7,8])assert.equal(replaceRoad(543484979,i),i>=4&&i<=7)
const survey=require('../web/iceland/map.json').roads
const chart=saebolChart(survey.map(([id,width,coords])=>({id,width,coords})))
assert.deepEqual(chart.find(r=>r.id===1270227790).coords.at(-1),[2176.8,-176.7])
let steps=0
function walk(points,step,roadOnly=false,inspect){
  let hit=paths.sample(...points[0])
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[e,n]=points[i]
    const N=Math.ceil(Math.hypot(e-x,n-z)/step),de=(e-x)/N,dn=(n-z)/N
    for(let j=1;j<=N;j++){
      const E=x+j*de,S=z+j*dn
      const previous=hit
      hit=paths.walk(E,S,hit,de,dn)
      assert(hit,`Blocked at ${E},${S} in town frame ${townUV(E,S)}`)
      if(roadOnly)assert.equal(hit.kind,'road',`Gap at ${E},${S}`)
      inspect?.(hit,Math.hypot(de,dn),Math.abs(hit.h-previous.h))
      steps++
    }
  }
}
// Check the streets approaching the western refuge and the bend. Their
// mouths span both the flared shoulder and the incoming mitre.
for(const id of [51857859,51857860,51857862,203730946,203730998,51857861]){
  assert(replaceRoad(id,1))
  const [,,points]=survey.find(r=>r[0]===id)
  const [a,z]=id===203730946||id===203730998?points.slice().reverse():points
  const f=10/Math.hypot(z[0]-a[0],z[1]-a[1]),end=a.map((x,i)=>x+f*(z[i]-x))
  walk([a,end],.036,true)
  walk([end,a],.036,true)
}
// In the GRU orthophoto the west crossing straddles the E1824.1 bend.
// Measure it in the same straight frame on both sides. Changing normals
// at the bend would widen one bar and conceal a missing wedge of tarmac.
const [x,z]=roadsideEN(470,0),[X,Z]=roadsideEN(471,0)
const seaward=(s,r)=>[x+(s-470)*(X-x)-r*(Z-z),z+(s-470)*(Z-z)+r*(X-x)]
// Remove the paint from the walk surface. A floating bar passes a
// height-only test even if a section of the actual road is absent.
const bare=surface({attributes:geometry.attributes,index:{array:baseIndex}})
let checks=0
for(const [lo,hi,r,tip,triangles] of [[459.30,466.94,4.48,7.38,3],[533.61,541.18,5.53,6.96,4]]){
  for(let s=lo;s<hi;s+=.04)for(let y=r-1.35;y<=r+1.29;y+=.04){
    const hit=bare.sample(...seaward(s,y))
    assert(hit.kind==='road'&&Math.abs(hit.h-hit.bed-.092)<.0005,`Exposed turf at ${s},${y}`)
    checks++
  }
  // Sample two sections through the bars and the broad and narrow
  // ends of each give-way triangle. Reject collapsed or skewed paint.
  for(const [offset,n,width] of [[r-.85,8,.492],[r+.85,8,.492],[tip+.08,triangles,.465],[tip+.45,triangles,.136]]){
    const runs=[]
    let length=0
    for(let s=lo;s<=hi+.04;s+=.02){
      const hit=paths.sample(...seaward(s,offset))
      if(Math.abs(hit.h-hit.bed-.1)<.0005)length+=.02
      else if(length){runs.push(length);length=0}
    }
    assert(runs.length===n&&runs.every(w=>Math.abs(w-width)<.024),`Crossing ${lo},${offset}: ${runs}`)
  }
}
// Continue west instead of crossing the island. Round both dropped
// kerbs, cross each side road and turn north into the last street.
const shore=[[598,5.69],[592.37,5.69],[591.6,5.22],[583.9,5.24],[575,5.22],[560,5.2],
  [550,5.24],[546,5.34],[545,5.4],[544,6.04],[543.1,6.8],[542.25,6.65],[540.8,5.53],
  [534,5.53],[533.4,6.64],[532.45,6.78],[532,6.52],[531,5.84],[530,5.4],[529,5.2],
  [525,5.16],[510,5.16],[500,5.06],[495,5.36],[480,5.28],[470,5.02],[469,5],
  [468.42,5.59],[468,5.48],[466.48,4.48],[459.54,4.48],[462.3,8],[463.5,15]]
let kerb=0
for(const d of [-.25,0,.25]){
  const points=shore.map(([s,r])=>seaward(s,r+d))
  for(const stride of [.03,.243])for(const course of [points,points.slice().reverse()]){
    walk(course,stride,false,({e,n,kind},distance,rise)=>{
      assert(kind==='road'||kind==='path',`Missing seaward pavement at ${e},${n}`)
      kerb=Math.max(kerb,rise)
      assert(rise<.075,`Raised kerb at ${e},${n}: ${rise}`)
    })
  }
}
const village=require('../web/iceland/itineraries.json').find(t=>t[0]==='village')[2]
const route=mod.exports.through.find(t=>t[0]==='coast')[2]
// Meet the next road section on the inland verge, not its centreline.
const [joinE,joinN]=roadsideEN(0,-3.45)
const end=route.findIndex(([e,n])=>Math.hypot(e-joinE,n-joinN)<.01)
assert(end>=10)
assert(Math.abs(Math.hypot(route[end][0]-1400.8,route[end][1]+476.2)-3.45)<.01)
const coast=route.slice(0,end+1)
// Once on the public pavement, reach the farm lane via the actual cut in
// the refuge and the OSM path. The old centreline climbed three islands.
const [east,north]=roadsideEN(593.6,0)
const [se,sn]=townEN(-7.99,2.07)
const start=coast.findIndex(([e,n])=>Math.hypot(e-se,n-sn)<.01)
assert(start>0)
let offRoad=0,gap=Infinity,lamp=Infinity
const lamps=posts.filter(([e,n,,,h])=>h-ground.elevation(e,n)>5)
walk(coast.slice(start),.057,false,({e,n,kind},stride,rise)=>{
  assert(kind==='road'||kind==='path',`Gap at ${e},${n}`)
  assert(rise<.075,`Unexpected kerb at ${e},${n}`)
  if(kind==='path')offRoad+=stride
  gap=Math.min(gap,Math.hypot(e-east,n-north))
  for(const [x,z] of lamps)lamp=Math.min(lamp,Math.hypot(e-x,n-z))
})
assert(offRoad>780&&gap<.04&&lamp>.6,`Bad coast walk ${[offRoad,gap,lamp]}`)
const crossings=[[[-21.74,-99.7],[-21.74,-111.5]],[[-10,-94.85],[6,-94.85]],
  [[-80.12,-8],[-80.12,3.7],[-85.6,5.97],[-90.7,6.18],[-93,8.53]],
  [[-8,-86],[-8,-10]],[[3.44,-84],[3.44,-14]],[[69.9,7.88],[69.9,-6.2]]]
for(const points of [village,coast,...crossings.map(a=>a.map(p=>townEN(...p)))]){
  for(const step of [.049,.243]){
    walk(points,step)
    walk(points.slice().reverse(),step)
  }
}
console.log('Sæból', {triangles:index.length/3,paving:count,error,steps,checks,kerb,posts:posts.length,offRoad,gap,lamp})
