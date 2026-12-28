// node scripts/europe/prague/westgate/check.cjs
// Local geometry only. The separate svSouth/approach.cjs also checks
// the real city.land API when given a compiled offline file.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {buildSync}=require('esbuild')
const T=require('three')
const {load,root}=require('../svSouth/model.cjs')
const api=load()
const {world,section,doorstep,landings,step,edge,y0,westObstacle,southRail}=api
const {header,meshes}=api.decode(fs.readFileSync(root+'/web/europe/prague/data/city.bin'))
api.westBase(meshes,header)
const dome=api.cupola(meshes,header),south=api.maskSvSouth(meshes,header)
const survey=api.survey({...meshes,nicholasCrown:dome.survey,nicholasAttic:south.survey},header,[],{pavingMask:false})

const script=buildSync({
  stdin:{resolveDir:root,contents:`
    export {edging} from './web/europe/westgate/steps.js'
    export {workshop} from './web/europe/inside/stone.js'`},
  platform:'node',target:'es2022',format:'cjs',external:['three'],bundle:true,write:false
})
const mod={exports:{}}
Function('module','exports','require',script.outputFiles[0].text)(mod,mod.exports,require)
const {edging,workshop}=mod.exports
const group=new T.Group()
const materials={}
for(const key of ['granite','fabric','rock'])materials[key]=new T.MeshBasicMaterial({side:T.DoubleSide})
const k=workshop(materials,'steps')
for(const flight of landings)edging(flight,k,(_,n,m,at)=>k.grid('fabric',n,m,at))
k.finish(group)
group.updateMatrixWorld(true)
let triangles=0
const triangle=new T.Triangle()
for(const o of group.children){
  const g=o.geometry,I=g.index.array,p=g.attributes.position
  assert(p.array.every(Number.isFinite)&&g.attributes.uv.array.every(Number.isFinite))
  for(let i=0;i<I.length;i+=3){
    triangle.setFromAttributeAndIndices(p,I[i],I[i+1],I[i+2])
    assert(triangle.getArea()>1e-8,'Zero area triangle '+[o.name,i])
    triangles++
  }
}

const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
let rays=0,maxDelta=0
function check(u,d){
  const y=doorstep(...world(u,d))
  assert(y!=null,'No walk surface '+[u,d])
  ray.ray.origin.set(u,1,d)
  const hit=ray.intersectObjects(group.children,false)[0]
  assert(hit,'No stone at '+[u,d])
  const delta=Math.abs(hit.point.y+y0-y)
  assert(delta<.0001,'Not on level stone '+[u,d,y,hit.point.y+y0])
  maxDelta=Math.max(maxDelta,delta)
  rays++
}
const axes=[]
for(const f of landings){
  for(let i=0;i<f.n;i++){
    for(let j=-8;j<=8;j++){
      const t=.09*j
      const d=edge(f,step(f,i),t)
      const inside=world(f.x+t,d-.01)
      assert(!southRail(...inside)&&!westObstacle(...inside))
      check(f.x+t,d-.01)
      check(f.x+t,d-.092)
    }
  }
  axes.push([f.x,step(f,f.n-1).d])
}
for(const [u,d]of api.guardEnds){
  check(u,d)
  check(u,d-.167)
}
const view=[-628.9092,-149.1828]
check(...section(...view))
assert(!southRail(...view)&&!westObstacle(...view))
const seen=doorstep(...view)
assert(Math.abs(seen-17.249)<.08,'Return landing vs 2023 surface')

let samples=0,lowestGap=Infinity,maximum=0
function free(u,d){
  const [x,z]=world(u,d)
  if(westObstacle(x,z)||southRail(x,z))return null
  return doorstep(x,z)??survey.walk(x,z)
}
// Exit the return behind the guard, both diagonally and via an upper
// tread. The calibrated viewpoint must connect to the square on foot.
for(const middle of [[[12.4,4.27],[11.3,5.02]],[[12.49,3.229],[10.71,3.229]]]){
  const path=[section(...view),...middle,[10.71,6.2]]
  let last=seen
  for(let j=1;j<path.length;j++){
    const [x,z]=path[j-1],[X,Z]=path[j]
    for(let i=1;i<=100;i++){
      const height=free(x+(X-x)*i/100,z+(Z-z)*i/100)
      assert(height!=null&&Math.abs(height-last)<.20,'Disconnected return')
      last=height
    }
  }
}
// 20 mm lattice across the three approaches. Test the outboard sides
// as well as the doors. A blocked wall must never form a walkable drop.
for(let i=-760;i<=760;i++)for(let j=50;j<=302;j++){
  const u=i/50,d=j/50
  const p=world(u,d)
  const y=doorstep(...p)
  if(y==null||westObstacle(...p)||southRail(...p))continue
  const gap=y-survey.walk(...p)
  assert(gap>=-.001,'Ground protrudes through stone '+[u,d,gap])
  lowestGap=Math.min(lowestGap,gap)
  for(const [a,b]of [[.02,0],[-.02,0],[0,.02],[0,-.02]]){
    const h=free(u+a,d+b)
    if(h==null)continue
    const delta=Math.abs(h-y)
    assert(delta<.20,'Unprotected drop '+[u,d,y,h])
    maximum=Math.max(delta,maximum)
  }
  samples++
}
console.log(JSON.stringify({triangles,rays,maxDelta,axes,samples,lowestGap,maximum,seen,guard:api.guardEnds}))

// Supply exact engine heights and edges to the optional IPR/photo check.
if(process.argv.includes('--profiles')){
  const paths=landings.map(f=>{
    const rows=[]
    for(let i=-10;i<=10;i++)for(let j=0;j<=70;j++){
      const p=world(f.x+i*.1,2.5+j*.05)
      rows.push([p[0],doorstep(...p)??survey.walk(...p),p[1]])
    }
    return rows
  })
  const f=landings[1]
  const arcs=f.rows.slice(2).map(r=>{
    const points=[]
    for(let i=-300;i<=300;i++){
      const d=edge(f,r,i*.02)
      if(!Number.isFinite(d))continue
      const [x,z]=world(f.x+i*.02,d)
      const h=doorstep(...world(f.x+i*.02,d-.02))
      if(h!=null)points.push([x,h,z])
    }
    return points
  })
  const rail=api.guardEnds.map(([u,d])=>{
    const [x,z]=world(u,d)
    return [x,doorstep(x,z),z]
  })
  console.log(JSON.stringify({paths,arcs,rail}))
}
