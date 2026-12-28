// Inspect actual emitted triangles for the dry-stone return and the container.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=process.argv[2]||path.resolve(__dirname,'../../../..')
const out=process.argv[3]
const {buildSync}=require('node:module').createRequire(root+'/package.json')('esbuild')
const folder=root+'/web/iceland'
const code=fs.readFileSync(folder+'/gardens.js','utf8')
const bundle=buildSync({stdin:{contents:code+`
 export {stoneWall,junction}
 export {createGround} from './ground.js'
 export {batch} from '../outside-art.js'
 export {settlement} from './settlement.js'
 export {Scene} from 'three'`,resolveDir:folder},format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,settlement,Scene,stoneWall,junction,batch}=js.exports
const scene=new Scene(),ground=createGround()
const uniforms={},town=settlement(scene,uniforms,ground)
const obstacle=[],box=batch(),shades={project(){},ambient(){}}
junction(box,ground,shades,(...r)=>obstacle.push(r))
const geo=box.geometry(),actual=scene.getObjectByName('Hálsaból · 防风林和牧场').geometry
const p=geo.attributes.position,q=geo.attributes.pattern,r=actual.attributes.position
const at=(v,j)=>[-v.getX(j),v.getZ(j),v.getY(j)]
const near=(i,j)=>Math.hypot(p.getX(i)-r.getX(j),p.getY(i)-r.getY(j),p.getZ(i)-r.getZ(j))<.00001
let start=0
while(start<r.count&&(!near(0,start)||!near(p.count-1,start+p.count-1)))start++
assert(start<r.count,'Missing junction')
for(let i=0;i<p.count;i++)assert(near(i,start+i))
let stones=0
while(stones<p.count&&Math.abs(q.getZ(stones)-3.12)<.0001)stones++
assert.equal(stones%84,0)
let shelf=stones
while(shelf<p.count&&Math.abs(q.getZ(shelf)-3.31)>.0001)shelf++
const triangles=[]
for(let i=0;i<geo.index.count;i+=3){
 const A=geo.index.getX(i),B=geo.index.getX(i+1),C=geo.index.getX(i+2)
 const id=A<stones?Math.floor(A/84):A<shelf?-1:A<p.count-42?-2:-3
 const v=[id,...at(p,A),...at(p,B),...at(p,C)]
 assert(v.every(Number.isFinite))
 triangles.push(...v)
}
const [E,N,W,D,top,c,s]=obstacle[0]
const stats={vertices:p.count,stones:stones/84,obstacle:obstacle[0],wallTop:0,axleTop:0,edge:999,clearance:999,buried:0,groundGap:-999,minLane:999}
for(let i=0;i<p.count;i++){
 const [e,n,y]=at(p,i),floor=ground.elevation(e,n)
 if(i<stones){
   stats.wallTop=Math.max(stats.wallTop,y-floor)
   stats.minLane=Math.min(stats.minLane,e+98.6)
 }else if(i<shelf)stats.axleTop=Math.max(stats.axleTop,y-floor)
 else if(i<p.count-42){
   const u=(e-E)*c+(n-N)*s,v=-(e-E)*s+(n-N)*c
   stats.edge=Math.min(stats.edge,.5*W-Math.abs(u),.5*D-Math.abs(v))
   stats.clearance=Math.min(stats.clearance,town.height(e,n)-y)
   if(y<floor)stats.buried++
   if(y<top-2.78)stats.groundGap=Math.max(stats.groundGap,y-floor)
 }
}
assert(stats.stones===187&&stats.wallTop<.8&&stats.axleTop<1.4)
assert(stats.minLane>2.1&&stats.edge>-.0001&&stats.groundGap<0&&stats.clearance>.03)
if(out){
 fs.mkdirSync(out,{recursive:true})
 const grid=[]
 for(let j=0;j<=176;j++)for(let i=0;i<=192;i++){
   const e=-100+i*.125,n=572+j*.125
   grid.push(ground.elevation(e,n))
 }
 fs.writeFileSync(path.join(out,'pieces.bin'),Buffer.from(new Float32Array(triangles).buffer))
 fs.writeFileSync(path.join(out,'hill.bin'),Buffer.from(new Float32Array(grid).buffer))
}
console.log(JSON.stringify(stats,null,1))

