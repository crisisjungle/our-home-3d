// Exercise the public crossing and the steeper private landings against
// the same meshes used for the pedestrian camera.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const mod={exports:{}}
const src=require('esbuild').buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {batch} from '../outside-art.js'
  export {createGround} from './ground.js'
  export {footing} from './footing.js'
  export {saebolVillage} from './saebol.js'
  export {saebolRoads} from './saebol-road.js'
  export {outbound} from './saebol-outbound.js'
  export {roads} from './settlement.js'
  export {through} from './guide.js'
  export {townEN,townUV,rebuilt} from './saebol-plan.js'
  export {approachLots,approachYards} from './saebol-approach.js'
`},bundle:true,write:false,target:'node20',platform:'node',format:'cjs',loader:{'.webp':'empty'}})
new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,require)
const {batch,createGround,footing,saebolVillage,saebolRoads,outbound,roads,through,
  approachLots,townEN,townUV,rebuilt,approachYards}=mod.exports
const ground=createGround(),street=batch(),houses=batch(),yards=batch(),foliage=batch(),paving=batch()
const trees=[],cars=[],treads=[]
const shade={ambient(){},project(){},light(){},tree:(...p)=>trees.push(p),drive(){}}
function obstacle(e,n,w,d,y,c=1,s=0){
  assert([e,n,w,d,y,c,s].every(Number.isFinite)&&w>0&&d>0)
  assert(Math.abs(c*c+s*s-1)<1e-6)
  if(treads.length)cars.push({e,n,c,s,tread:treads.splice(0)})
}
const levels=saebolVillage(houses,ground,shade,[],obstacle,approachLots)
const {quad,facet}=yards
yards.quad=(a,b,c,d,tint,light,...rest)=>{
  if(tint===0x242322&&light===.59)treads.push(a,b,c,d)
  quad(a,b,c,d,tint,light,...rest)
}
yards.facet=(points,tint,light,style)=>{
  if([-808,-809,-810].includes(style))paving.facet(points,tint,light,style)
  facet(points,tint,light,style)
}
approachYards(yards,foliage,ground,shade,obstacle,levels)
roads(street,ground,shade)
saebolRoads(street,ground,shade,obstacle)
outbound(street,ground,shade,obstacle)
const [homes,solid,leaves,pads,road]=[houses,yards,foliage,paving,street].map(b=>b.geometry())
for(const {attributes} of [homes,solid,leaves,pads]){
  for(const {array} of Object.values(attributes))assert(array.every(Number.isFinite))
}
for(const {ids} of approachLots)for(const id of ids)assert(rebuilt.has(id))
assert.equal(levels.size,8)
assert.equal(cars.length,12)
assert(trees.length>=40)
const sampler=rows=>footing(ground,{traverse:cb=>rows.forEach(([geometry,kind,wind])=>
  cb({isMesh:true,userData:{footing:kind,wind},geometry}))})
const paths=sampler([[road,'path'],[homes,'wood'],[solid,'wood'],[leaves,'wood',true]])
const surface=sampler([[pads,'wood'],[road,'path']])
let tyres=0,error=0
for(const {e,n,c,s,tread} of cars){
  const low=[Infinity,Infinity,Infinity,Infinity]
  for(const [x,h,z] of tread){
    const E=-x-e,N=z-n,k=+(E*c+N*s>0)+2*+(N*c-E*s>0)
    low[k]=Math.min(low[k],h-surface.sample(-x,z).h)
  }
  for(const gap of low){
    assert(gap>-.031&&gap<.003,`Tyre at ${townUV(e,n)} misses the court by ${gap} m`)
    tyres++
  }
}
// Verify face centres, not just vertices. A drive spanning a diagonal
// can have all its vertices exactly on grade and still bury its centre.
const pos=pads.attributes.position.array,pat=pads.attributes.pattern.array
for(let i=0;i<pads.index.count;i+=3){
  const idx=pads.index.array,a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2]
  if(pat[a+2]===-810)continue // exposed gravel verges slope down into the turf
  const e=-(pos[a]+pos[b]+pos[c])/3,n=(pos[a+2]+pos[b+2]+pos[c+2])/3
  const h=(pos[a+1]+pos[b+1]+pos[c+1])/3
  const rise=pat[a+2]===-808?.133:.118
  error=Math.max(error,Math.abs(h-ground.elevation(e,n)-rise))
}
assert(error<.0005,`Drive crossing a grade break by ${error} m`)
let steps=0,treeGap=Infinity,riser=0
function walk(points,stride,stairs=false){
  let hit=paths.sample(...points[0])
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[e,n]=points[i]
    const k=Math.ceil(Math.hypot(e-a,n-b)/stride),dx=(e-a)/k,dn=(n-b)/k
    for(let j=1;j<=k;j++){
      const x=a+j*dx,z=b+j*dn,prev=hit
      hit=paths.walk(x,z,prev,dx,dn)
      assert(hit,`Blocked at ${townUV(x,z)}`)
      const jump=Math.abs(hit.h-prev.h)
      if(stairs)riser=Math.max(riser,jump)
      else{
        assert(jump<.081,`Raised road edge at ${townUV(x,z)}`)
        for(const [u,v] of trees)treeGap=Math.min(treeGap,Math.hypot(u-x,v-z))
      }
      steps++
    }
  }
  return hit
}
const route=through.find(t=>t[0]==='coast')[2]
const i=route.findIndex(([e])=>e<2100),j=route.findIndex(([e])=>e<1650)
assert(i>=0&&j-i>=10)
const coast=route.slice(i,j+1)
for(const stride of [.052,.223]){
  walk(coast,stride)
  walk(coast.slice().reverse(),stride)
}
assert(treeGap>1.82)
// A trunk-only check missed a spray at head height just before the
// pedestrian island. Check the canopy above that stretch of pavement.
const canopy=leaves.attributes.position
const branch=coast.findIndex(([e])=>e<1974)
const [a,b]=coast[branch-1],[c,d]=coast[branch]
const length=Math.hypot(c-a,d-b)
let canopyGap=Infinity
for(let k=0;k<canopy.count;k++){
  const e=-canopy.getX(k),n=canopy.getZ(k),[u,v]=townUV(e,n)
  if(Math.abs(u+218)>5||Math.abs(v+98)>6)continue
  canopyGap=Math.min(canopyGap,((d-b)*(e-a)-(c-a)*(n-b))/length)
}
assert(Number.isFinite(canopyGap)&&canopyGap>.60,'Leaves over pavement: '+canopyGap)
const flats=approachLots.filter(({parts})=>parts[0][5]>5)
assert.equal(flats.length,3)
for(const {site,parts} of flats){
  const [x,r,,n]=parts[0],u=(x+r)/2
  for(const step of [.044,.084,.149])for(const side of [-1,1]){
    const route=[townEN(u,-126),townEN(u,n+.91),townEN(u+side*4.5,n+.91)]
    const landing=walk(route,step,true)
    assert(Math.abs(landing.h-levels.get(site)-2.83)<.002)
    const court=walk(route.slice().reverse(),step,true)
    assert(Math.abs(court.h-court.bed-.118)<.002)
  }
}
assert(riser<.185)
console.log('Grundargata',{tyres,error,steps,riser,treeGap,canopyGap,trees:trees.length})
