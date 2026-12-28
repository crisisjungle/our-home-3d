// Fákafell. Verify the actual roof skins, walls, threshold access and
// flight envelopes, independently of the map's rectangular outlines.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const mod={exports:{}}
const src=require('esbuild').buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {batch} from '../outside-art.js'
  export {createGround} from './ground.js'
  export {footing} from './footing.js'
  export {roads} from './settlement.js'
  export {paddockEN,stableLine} from './saebol-track.js'
  export {ridingMask} from './saebol-court.js'
  export {stableIds,stableFootprints,stables} from './saebol-stable.js'
  export {BufferGeometry} from 'three'
`},bundle:true,write:false,target:'node20',platform:'node',format:'cjs',loader:{'.webp':'empty'}})
new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,require)
const {batch,createGround,footing,roads,paddockEN,stableLine,stableIds,stableFootprints,stables}=mod.exports
const ground=createGround(),houses=batch(),lane=batch(),glows=[],bounds=[],shadows=[]
const shade={project:(...p)=>shadows.push(p),light(){},ambient(){},drive(){}}
stables(houses,ground,shade,glows,(...p)=>bounds.push(p))
roads(lane,ground,shade)
const geo=houses.geometry(),road=lane.geometry()
const {position:p,pattern}=geo.attributes
assert(p.array.every(Number.isFinite)&&pattern.array.every(Number.isFinite))
assert(bounds.every(row=>row.every(Number.isFinite)))
assert(glows.length>=1&&glows.every(row=>row.every(Number.isFinite)))
const map=require('../web/iceland/map.json')
const expected=map.houses.filter(([,e,n])=>e>1420&&e<1670&&n>-665&&n< -475)
assert.equal(expected.length,11)
assert.deepEqual(new Set(expected.map(a=>a[0])),stableIds)
assert.equal(stableFootprints.length,12)
assert.equal(shadows.length,12)
const paths=footing(ground,{traverse:cb=>{
  for(const [geometry,kind] of [[geo,'wood'],[road,'path']])
    cb({isMesh:true,userData:{footing:kind},geometry})
}})
let wallChecks=0,maxGap=0,steps=0
for(const [id,e,n,w,d,a] of stableFootprints){
  const c=Math.cos(a),s=Math.sin(a),base=ground.elevation(e,n),hall=id===223927315&&w>25
  const pt=(x,v)=>[e+c*x-s*v,n+s*x+c*v]
  const roof=paths.sample(e,n).h-base
  assert(hall?roof>5.8&&roof<6.25:roof>3.47&&roof<4.23,`Wrong ridge at ${id}, ${roof}m`)
  const limit=bounds.find(([x,z,W,D])=>Math.hypot(x-e,z-n)<.01&&W>=w&&D>=d)
  assert(limit&&limit[4]>=base+roof-.001,`Flying house can clip ${id}`)
  assert(shadows.some(([x,z,W,D])=>Math.hypot(x-e,z-n)<.01&&Math.abs(w-W)+Math.abs(d-D)<.001))
  for(const sign of [-1,1]){
    const eave=paths.sample(...pt(0,sign*(d/2-.05))).h-base
    assert(hall?Math.abs(eave-3.79)<.05:eave>2.43&&eave<2.72,`Wrong eave at ${id}`)
    if(hall){
      // A pale barrel light covers the middle of the ridge, not the
      // entire hall. Include the high point in the flight envelope.
      const peak=x=>paths.sample(...pt(x*sign,0)).h
      assert(peak(9.93)-peak(10.11)>.15&&peak(9.93)<limit[4]+.001)
    }
  }
  // Check each side, including the shared wall of hall and annex.
  for(const sign of [-1,1])for(const q of [-.38,-.18,0,.18,.38]){
    for(const [x,v] of [[w*q,sign*(d/2-.25)],[sign*(w/2-.25),d*q]]){
      const [u,t]=pt(x,v),h=ground.elevation(u,t)
      maxGap=Math.max(maxGap,Math.abs(base-h))
      assert(paths.sample(u,t,h,.215).wall,`Missing wall at ${id}, ${x}, ${v}`)
      wallChecks++
    }
  }
  if(!hall&&id!==223927224)continue
  // Read the actual extent of the roll-up panel or the clubhouse windows.
  const verts=[]
  for(let i=0;i<p.count;i++){
    if(pattern.getZ(i)!==(hall?-805:-804))continue
    const X=-p.getX(i)-e,Z=p.getZ(i)-n,x=c*X+s*Z,v=c*Z-s*X
    if(Math.abs(x)<w/2&&Math.abs(v)<d/2)verts.push([x,p.getY(i)-base,v])
  }
  const range=k=>Math.max(...verts.map(q=>q[k]))-Math.min(...verts.map(q=>q[k]))
  if(hall){
    assert(Math.abs(w-30.54)<.1&&Math.abs(d-16.48)<.1)
    assert(Math.abs(range(0)-4.07)<.05&&Math.abs(range(1)-3.23)<.05)
    assert(verts.every(([,y,v])=>v>8&&y>.11&&y<3.5))
  }else{
    assert.equal(verts.length,12)
    assert(verts.every(([,y,v])=>v< -4&&y>.9&&y<2.3))
  }
  // From the approach all the way to a closed door: walk to within
  // 40 cm of the wall, then verify the capsule cannot go through.
  for(const [x,face] of hall?[[-2.12,1],[-13.21,1]]:[[-1.91,-1]]){
    let hit=paths.sample(...pt(x,face*(d/2+2.4)))
    for(let j=1;j<=47;j++){
      const [u,t]=pt(x,face*(d/2+2.4-j*.05))
      const next=paths.walk(u,t,hit,u-hit.e,t-hit.n)
      assert(next,`Premature block at ${id}, ${x}, step ${j}`)
      steps++;hit=next
    }
    const [u,t]=pt(x,face*(d/2-.11))
    assert(!paths.walk(u,t,hit,u-hit.e,t-hit.n))
  }
}
assert(maxGap<.086,`Eroded building pad by ${maxGap}m`)
function roundTrip(points,stride,route){
  let count=0,rise=0
  for(const line of [points,points.toReversed()]){
    let hit=paths.sample(...line[0])
    for(let j=1;j<line.length;j++){
      const [u,v]=line[j-1],[x,z]=line[j]
      const n=Math.ceil(Math.hypot(x-u,z-v)/stride),dx=(x-u)/n,dz=(z-v)/n
      for(let i=1;i<=n;i++){
        const prev=hit
        hit=paths.walk(u+i*dx,v+i*dz,hit,dx,dz)
        assert(hit&&!hit.wall,`Blocked ${route} near ${u+i*dx}, ${v+i*dz}`)
        rise=Math.max(rise,Math.abs(hit.h-prev.h))
        count++
      }
    }
  }
  return {count,rise}
}
// A closed exercise pen must not block either through drive.
for(const id of [556951464,1240845602,1240845603]){
  const points=stableLine(id,map.roads.find(q=>q[0]===id)[2])
  steps+=roundTrip(points,.078,id).count
}
const [E,N]=paddockEN(35.99+4.14*Math.cos(.13),9.89+4.06*Math.sin(.13))
assert(paths.sample(E,N,ground.elevation(E,N),.215).wall)

// Points picked on the GRU dark line, with relief relative to the chord
// joining the two shoulders 4 m either side on the seven-strip median.
// The DEM and shoulder position both have uncertainty. Test the broad
// shape, not centimetres or the depth of any standing water.
const foot=[[68,47.2,.32],[76,46.4,.45],[83,45.65,.34],[90,44.3,.37],
  [98,46.3,.50],[106,48.7,.55],[113,49.4,.73],[121,49.3,.61],[127,47.9,.46]]
let bankSteps=0,bankRise=0
function cross(route){
  const {count,rise}=roundTrip(route,.051,'hall bank')
  bankSteps+=count
  bankRise=Math.max(bankRise,rise)
}
const mask=new mod.exports.BufferGeometry()
for(const [u,v,observed] of foot){
  const at=offset=>paddockEN(u,v+offset)
  const h=d=>ground.elevation(...at(d))
  const depth=(h(-4)+h(4))/2-h(0)
  assert(depth>.25&&depth<.74&&Math.abs(depth-observed)<.26,'Wrong bank relief '+[u,depth])
  const sample=[-2,0,2].map(at)
  const vertices=sample.flatMap(([e,n])=>[-e,ground.elevation(e,n),n])
  mod.exports.ridingMask(mask,vertices)
  const a=mask.getAttribute('aprons')
  assert(a.getW(0)<-9&&Math.abs(a.getW(1))<6&&a.getW(2)>9,'Bank texture displaced at '+u)
  cross([at(-11),at(6)])
}
// Follow the raised service lane, then the lower trace, in both directions.
for(const d of [-9.5,0])cross(foot.map(([u,v])=>paddockEN(u,v+d)))
assert(bankRise<.03,'Step at the foot of the hall '+bankRise)
console.log(JSON.stringify({buildings:stableIds.size,roofs:stableFootprints.length,steps,wallChecks,maxGap,bankSteps,bankRise}))
