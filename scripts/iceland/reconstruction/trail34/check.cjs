// Lower trail, soil contact, rendered geometry and player clearance.
const {buildSync}=require('esbuild')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const entry=[
  'export {createGround} from "./ground.js"',
  'export {riverHeight} from "./falls.js"',
  'export {origin} from "./scene.js"',
  'export {pilot} from "./flight.js"',
  'export {settlement} from "./settlement.js"',
  'export {basaltShelf} from "./shelf.js"',
  'export {batch} from "../outside-art.js"',
  'export {eastSteps,stairCeiling} from "./east-steps.js"',
  'export {cornerSurface} from "./sod-return.js"',
  'export {Scene,Vector3,PerspectiveCamera,Triangle} from "three"'
].join('\n')
const bundle=buildSync({stdin:{contents:entry,resolveDir:path.resolve(process.env.R||'.','web/iceland')},
  format:'cjs',target:'node20',platform:'node',loader:{'.webp':'empty'},write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,riverHeight,origin,pilot,Scene,Vector3,PerspectiveCamera,Triangle,
  settlement,basaltShelf,batch,eastSteps,stairCeiling,cornerSurface}=js.exports
const terrain=createGround(),b=batch(),scene=new Scene()
const unchanged=()=>Array.from({length:161*81},(_,k)=>{
  const e=69+(k%161)*.125,n=-7.75+Math.floor(k/161)*.125
  return [terrain.elevation(e,n),riverHeight(e,n)]
})
const before=unchanged()
const town=settlement(scene,{},terrain)
const shelf=basaltShelf(new Scene(),{},terrain)
const outside={heightAt(x,z){
  const e=-origin.x-x,n=origin.z+z
  return Math.max(0,terrain.elevation(e,n),town.height(e,n),riverHeight(e,n),shelf(e,n))-origin.y
}}
const crown=cornerSurface(terrain)
const corner=scene.getObjectByName('步道下方 · 裂沟与悬草').geometry
eastSteps(b,terrain)
const steps=b.geometry()
assert.deepEqual(before,unchanged())
const point=(p,i)=>new Vector3(-p.getX(i),p.getZ(i),p.getY(i))
function geometry(g,stair){
 const p=g.attributes.position,pattern=g.attributes.pattern||g.attributes.cover
 const t=new Triangle(),at=new Vector3()
 const side=new Map(),levels=new Set(),drops=new Set(),tris=[]
 let hMin=1e5,hMax=-1e5,flat=1e5,tested=0,unprotected=0,zero=0,foot=1e5
 for(const v of Object.values(g.attributes))assert(v.array.every(Number.isFinite))
 for(let k=0;k<g.index.count;k+=3){
  const ids=[g.index.getX(k),g.index.getX(k+1),g.index.getX(k+2)]
  const [a,b,c]=ids.map(i=>point(p,i))
  const grass=stair?pattern.getZ(ids[0])>3.51:pattern.getX(ids[0])>1.5
  if(grass)continue
  if(!stair){
    for(let j=0;j<3;j++){
      const x=ids[j],y=ids[(j+1)%3],key=p.count*Math.min(x,y)+Math.max(x,y)
      side.set(key,(side.get(key)||0)+1)
    }
    tris.push(...a.toArray(),...b.toArray(),...c.toArray())
  }
  const area=t.set(a,b,c).getArea()
  if(area<1.e-10)zero++
  let tread=stair&&Math.abs(pattern.getZ(ids[0])-.31)<1e-4
  if(tread){
   if(a.z===b.z&&a.z===c.z)levels.add(a.z)
   else {drops.add(Math.max(a.z,b.z,c.z));tread=false}
  }
  const samples=tread?42:5
  for(let u=0;u<=samples;u++)for(let v=0;v<=samples-u;v++){
    at.copy(a).multiplyScalar(1-(u+v)/samples).addScaledVector(b,u/samples).addScaledVector(c,v/samples)
    const {x:e,y:n,z:h}=at
    const bed=terrain.elevation(e,n),top=stair?stairCeiling(e,n):crown.height(e,n)
    if(tread)flat=Math.min(flat,h-bed)
    if(h>top+.001||h>town.height(e,n)+.001)unprotected++
    hMin=Math.min(hMin,h-bed);hMax=Math.max(hMax,h-bed)
    tested++
  }
 }
 let boundary=0
 for(const [key,count] of side){
   assert(count===1||count===2)
   if(count===2)continue
   for(let j of [Math.floor(key/p.count),key%p.count]){
    const {x,y,z}=point(p,j)
    foot=Math.min(foot,terrain.elevation(x,y)-z)
   }
   boundary++
 }
 if(!stair&&process.env.CORNER_OUT){
  fs.writeFileSync(path.join(process.env.CORNER_OUT,'corner.bin'),new Float32Array(tris))
  const grid=[]
  for(let j=0;j<=48;j++)for(let i=0;i<=64;i++){
    const e=62+i*.5,n=9-j*.5
    grid.push(e,n,terrain.elevation(e,n))
  }
  fs.writeFileSync(path.join(process.env.CORNER_OUT,'terrain.bin'),new Float32Array(grid))
 }
 return {vertices:p.count,triangles:g.index.count/3,levels:levels.size,drops:drops.size,
    tested,unprotected,zero,boundary,minEmbed:stair?undefined:foot,treadMargin:stair?flat:undefined,hMin,hMax}
}
const edge=JSON.parse(fs.readFileSync(path.resolve(process.env.TURN_LINE||
 'web/iceland/turning-loop.json'),'utf8'))
assert.equal(edge.length,14)
for(const [e,n] of edge){
  const y=terrain.elevation(e,n)
  assert.equal(riverHeight(e,n),0)
  assert(stairCeiling(e,n)>y+.63)
  assert(town.height(e,n)>y+.63)
}
const results={bank:geometry(corner,false),steps:geometry(steps,true),unchanged:before.length,passes:[]}
const f={},control=pilot(f,outside),camera=new PerspectiveCamera(67,16/9,.022,1750)
for(const [E,N] of [[73.42,-4.23],[75.45,-3.8],[84.7,.4],[89.474,2.455],[92.19,8.08],[95.3,5.17]])for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const startE=E+9*Math.sin(yaw),startN=N-9*Math.cos(yaw)
  Object.assign(f,{x:-startE-origin.x,z:startN-origin.z,alt:17-origin.y,yaw})
  control.reset()
  let under=1e4,eye=1e4,distance=1e4,frames=0
  for(let i=0;i<258;i++){
    const dt=1/60
    control.move(dt,0,i>=72?.236:0,-1,false)
    const {x,z,alt}=f,c=Math.cos(yaw),s=Math.sin(yaw)
    for(let dx=-4.2;dx<=4.7;dx+=1.48)for(let dz=-8.6;dz<=6.6;dz+=1.9){
      under=Math.min(under,alt-1.47-outside.heightAt(x+c*dx+s*dz,z+c*dz-s*dx))
    }
    distance=Math.min(distance,Math.hypot(x+origin.x+E,origin.z+z-N))
    control.cameraPose(camera,i*dt,dt)
    const dx=camera.position.x-2.7,dz=camera.position.z+.5
    eye=Math.min(eye,camera.position.y+alt-outside.heightAt(x+c*dx+s*dz,z+c*dz-s*dx))
    frames++
  }
  results.passes.push({E,N,yaw,under,eye,distance,frames})
}
console.log(JSON.stringify(results,null,1))
for(const q of [results.bank,results.steps]){
 assert.equal(q.unprotected,0)
 assert.equal(q.zero,0)
}
assert(results.bank.minEmbed>.04)
assert(results.steps.levels===9&&results.steps.drops===9&&results.steps.treadMargin>.025)
assert(results.passes.every(x=>x.under>1.58&&x.eye>.45&&x.distance<.22))
