// CPU validation of the actual lower foreshore mesh and flight controls.
// Run from the game repository root. Construct one in-memory scene.
const {buildSync}=require('esbuild')
const path=require('node:path')
const assert=require('node:assert/strict')
const entry=[
  'export {createGround} from "./ground.js"',
  'export {makeFalls,riverHeight} from "./falls.js"',
  'export {origin} from "./scene.js"',
  'export {pilot} from "./flight.js"',
  'export {riverbank} from "./riparian.js"',
  'export {settlement} from "./settlement.js"',
  'export {basaltShelf} from "./shelf.js"',
  'export {Scene,Vector3,Raycaster,PerspectiveCamera,Triangle,Box3} from "three"'
].join('\n')
const bundle=buildSync({stdin:{contents:entry,resolveDir:path.resolve('web/iceland')},
  format:'cjs',target:'node20',platform:'node',loader:{'.webp':'empty'},write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,makeFalls,riverHeight,origin,pilot,Scene,Vector3,Raycaster,
       settlement,basaltShelf,PerspectiveCamera,Triangle,Box3}=js.exports
const scene=new Scene(),terrain=createGround()
const floor=()=>Array.from({length:81*38},(_,k)=>riverHeight(75+.125*(k%81),4.98+.125*Math.floor(k/81)))
const before=floor()
makeFalls(scene,{},terrain)
if(!scene.getObjectByName('岸边 · 碎石和草根'))js.exports.riverbank(scene,{},terrain)
assert.deepEqual(before,floor())
const stone=scene.getObjectByName('河床 · 玄武岩、苔藓与卵石')
const {attributes:{position:p,weather:w},index:{array:ix}}=stone.geometry
const selected=i=>w.getZ(i)<-14&&w.getW(i)<4&&p.getX(i)<-75&&p.getX(i)>-86
// Weld the coincident hard normals before checking each connected rock.
const points=[],faces=[],locations=new Map(),parent=[]
function root(i){
  while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i]}
  return i
}
function point(i){
  const e=-p.getX(i),n=p.getZ(i),z=p.getY(i)
  const key=[e,n,z].map(x=>Math.round(x*1e5)).join(',')
  if(locations.has(key))return locations.get(key)
  const id=locations.size
  parent.push(id)
  locations.set(key,id)
  points.push(new Vector3(e,n,z))
  return id
}
const delta=new Vector3()
let smallest=1e9,lowest=1e9,crown=0,degenerate=0,tested=0,worst=null
for(let i=0;i<ix.length;i+=3){
  if(!selected(ix[i]))continue
  assert(selected(ix[i+1])&&selected(ix[i+2]))
  const a=point(ix[i]),b=point(ix[i+1]),c=point(ix[i+2])
  parent[root(a)]=root(c)
  parent[root(b)]=root(c)
  const t=new Triangle(points[a],points[b],points[c])
  if(t.getArea()<1e-9)degenerate++
  const box=new Box3().setFromPoints([t.a,t.b,t.c])
  faces.push({a,b,c,material:w.getZ(ix[i]),t,box})
  for(let j=0;j<=4;j++)for(let k=0;k<=4-j;k++){
    delta.copy(t.a).multiplyScalar(1-(j+k)/4).addScaledVector(t.b,j/4).addScaledVector(t.c,k/4)
    const {x:e,y:n,z}=delta
    const spare=Math.max(terrain.elevation(e,n),riverHeight(e,n))-z
    if(spare<smallest){smallest=spare;worst=[e,n,z]}
    if(e>77.65&&e<78.34&&n>8.65&&n<9.32)crown=Math.max(crown,z)
    tested++
  }
}
const groups=new Map()
for(const [i,q] of points.entries()){
  if(!groups.has(root(i)))groups.set(root(i),{low:Infinity,high:-Infinity})
  const group=groups.get(root(i)),distance=q.z-terrain.elevation(q.x,q.y)
  group.low=Math.min(group.low,distance)
  group.high=Math.max(group.high,distance)
}
for(const g of groups.values())lowest=Math.min(lowest,-g.low)
const visible=Array.from(groups.values()).filter(x=>x.high>.003).length
const summary={points:points.length,triangles:faces.length,objects:groups.size,visible,
  minimumEmbed:lowest,crown,degenerate,tested,minimumHeadroom:smallest,worst}

// Check both a point just below the apex and the pore in the side face.
// From all four measured eye positions the first basalt must be this stone.
const ray=new Raycaster(),dir=new Vector3()
const probes=[]
for(const [e,n,z] of [[91.91417,6.5951,5.311],[92.5343,7.5135,4.8879],[88.852,3.352,5.6273],[93.93,8.122,5.9954]]){
  for(const [E,N,H] of [[78.001,8.993,2.866],[78.107,9.021,2.682]]){
    const from=new Vector3(-e,z,n)
    dir.subVectors(new Vector3(-E,H,N),from)
    const distance=dir.length()
    ray.set(from,dir.normalize())
    const hit=ray.intersectObject(stone,false)[0]
    probes.push(hit?{e,miss:hit.distance-distance,code:w.getZ(hit.face.a)}:null)
  }
}

// Exposed intersections of disjoint triangles. Closed support courses
// can meet underground. Weld hard normals and skip common vertices.
const axis=new Vector3(),hit=new Vector3()
const onEdge=(a,b,t)=>{
  const len=axis.subVectors(b,a).length()
  if(!len)return false
  ray.ray.set(a,axis.normalize())
  if(!ray.ray.intersectTriangle(t.a,t.b,t.c,false,hit))return false
  const distance=hit.distanceTo(a)
  return distance>1e-6&&distance<len-1e-6&&hit.z>terrain.elevation(hit.x,hit.y)+.003
}
const pierce=(a,b)=>onEdge(a.a,a.b,b)||onEdge(a.b,a.c,b)||onEdge(a.c,a.a,b)
faces.sort((a,b)=>a.box.min.x-b.box.min.x)
const collisions={}
let testedPairs=0
for(let j=0;j<faces.length;j++){
  const a=faces[j]
  for(let k=j+1;k<faces.length&&faces[k].box.min.x<=a.box.max.x;k++){
    const b=faces[k]
    if(!a.box.intersectsBox(b.box))continue
    if([b.a,b.b,b.c].some(q=>q===a.a||q===a.b||q===a.c))continue
    testedPairs++
    if(!pierce(a.t,b.t)&&!pierce(b.t,a.t))continue
    const key=[a.material,b.material].sort().join('/')+(root(a.a)===root(b.a)?'#same':'')
    collisions[key]=(collisions[key]||0)+1
  }
}



// Compare against existing river gravel and surveyed shore clasts.
const old=[]
for(const o of [stone,scene.getObjectByName('岸边 · 碎石和草根')]){
  assert(o)
  const {attributes:{position:r,cover},index:{array:x}}=o.geometry
  for(let i=0;i<x.length;i+=3){
    if(o===stone&&selected(x[i])||cover&&cover.getX(x[i])===2)continue
    const a=x[i],b=x[i+1],c=x[i+2]
    if(Math.max(r.getX(a),r.getX(b),r.getX(c))<-85||Math.min(r.getX(a),r.getX(b),r.getX(c))>-74.9||
       Math.max(r.getZ(a),r.getZ(b),r.getZ(c))<4||Math.min(r.getZ(a),r.getZ(b),r.getZ(c))>10)continue
    const vec=j=>new Vector3(-r.getX(x[i+j]),r.getZ(x[i+j]),r.getY(x[i+j]))
    const t=new Triangle(vec(0),vec(1),vec(2))
    const box=new Box3().setFromPoints([t.a,t.b,t.c])
    old.push({t,box,kind:o===stone?'rock':'shore'})
  }
}
const into={}
let oldPairs=0
for(const a of faces)for(const b of old){
  if(!a.box.intersectsBox(b.box))continue
  oldPairs++
  if(!pierce(a.t,b.t)&&!pierce(b.t,a.t))continue
  const key=b.kind+'/'+a.material
  const rise=hit.z-terrain.elevation(hit.x,hit.y)
  if(!(key in into))into[key]=[0,0]
  into[key][0]++
  into[key][1]=Math.max(into[key][1],rise)
}


// Fly across the measured crown while holding descent. The swept
// underside and the orbit camera are checked independently of the
// survey lenses, which use nearby photographic eye positions.
const town=settlement(new Scene(),{},terrain)
const shelf=basaltShelf(new Scene(),{},terrain)
const outside={heightAt(x,z){
  const e=-origin.x-x,n=origin.z+z
  return Math.max(0,terrain.elevation(e,n),town.height(e,n),riverHeight(e,n),shelf(e,n))-origin.y
}}
const f={},control=pilot(f,outside),camera=new PerspectiveCamera(67,16/9,.022,1750)
const passes=[]
for(const [startE,startN,yaw] of [[94,8.87,Math.PI/2],[70,8.87,-Math.PI/2],[78.11,-6,0],[78.11,20,Math.PI]]){
  Object.assign(f,{x:-startE-origin.x,z:startN-origin.z,alt:17-origin.y,yaw})
  control.reset()
  let under=1e4,eye=1e4,distance=1e4,frames=0
  for(let i=0;i<258;i++){
    const dt=1/60
    control.move(dt,0,i>=72 ? .236 : 0,-1,false)
    const {x,z,alt}=f,c=Math.cos(yaw),s=Math.sin(yaw)
    for(let dx=-4.2;dx<=4.7;dx+=1.48)for(let dz=-8.6;dz<=6.6;dz+=1.9){
      under=Math.min(under,alt-1.47-outside.heightAt(x+c*dx+s*dz,z+c*dz-s*dx))
    }
    distance=Math.min(distance,Math.hypot(x+origin.x+78,origin.z+z-8.99))
    control.cameraPose(camera,i*dt,dt)
    const dx=camera.position.x-2.7,dz=camera.position.z+.5
    eye=Math.min(eye,camera.position.y+alt-outside.heightAt(x+c*dx+s*dz,z+c*dz-s*dx))
    frames++
  }
  passes.push({startE,startN,under,eye,distance,frames})
}

console.log(JSON.stringify({summary,probes,testedPairs,collisions,oldPairs,into,passes},null,1))
assert(summary.objects>520&&summary.visible===summary.objects)
assert(testedPairs>5000&&oldPairs>0)
assert.deepEqual(collisions,{})
assert.deepEqual(into,{})
assert(summary.minimumEmbed>.018&&summary.minimumHeadroom>.026&&!degenerate)
assert(Math.abs(crown-2.875)<.001)
assert(probes.every(h=>h&&h.code===-15&&Math.abs(h.miss)<.007))
assert(passes.every(x=>x.under>1.65&&x.eye>.48&&x.distance<.22))
