// Verify the geometry that actually reaches Three.js in both versions.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const source=path.resolve(process.argv[2]||__dirname+"/../../../.."),out=process.argv[3]
const load=require('module').createRequire(source+'/package.json')
const {buildSync}=load('esbuild')
const mod={exports:{}}
const sourceCode=buildSync({stdin:{resolveDir:source+'/web/iceland',contents:`
  export {createGround} from './ground.js'
  export {settlement} from './settlement.js'
  export {Scene} from 'three'
`},platform:'node',format:'cjs',target:'node20',write:false,bundle:true})
new Function('module','exports','require',sourceCode.outputFiles[0].text)(mod,mod.exports,load)
const {createGround,settlement,Scene}=mod.exports
const scene=new Scene(),uniforms={},ground=createGround()
const town=settlement(scene,uniforms,ground)
const H=(e,n)=>Math.max(ground.elevation(e,n),town.height(e,n))
const hash=a=>crypto.createHash('sha256').update(Buffer.from(a.buffer)).digest('hex')
const get=n=>scene.getObjectByName(n).geometry
const glass=scene.children.find(t=>t.geometry?.attributes.room).geometry
const trees=get('Hálsaból · 防风林和牧场').attributes
const walls=get('Hálsaból · 两座木屋与白色农舍')
const patch=scene.getObjectByName('Kirkjufellsfoss · 北坡低草')
let treeCount=0,lowPass=0,clearance=1e4,unprotected=0,tip=[0,0,0],crown=0
const others=[]
for(let i=0;i<trees.position.count;i++){
 const x=trees.position.getX(i),y=trees.position.getY(i),n=trees.position.getZ(i)
 const z=trees.pattern.getZ(i)
 if(x<60||x>142||n<676||n>711){
  others.push(x,y,n);continue
 }
 if(z<5.3)continue
 const margin=Math.min(...[-.046,.046,0].map(w=>H(-x+w,n)-y))
 if(margin<clearance){clearance=margin;tip=[-x,n,y]}
 if(margin<-.0001)unprotected++
 if(margin< -2.85)lowPass++
 if(z>5.3)crown++
 treeCount++
}
let roots=0,arms=0,high=0,rootError=0
patch?.traverse(o=>{
 if(!o.geometry)return
 const g=o.geometry,r=g.attributes.root
 arms+=g.index.count/3*g.instanceCount
 for(let i=0;i<r.count;i++){
  const e=-r.getX(i),n=r.getZ(i),off=r.getY(i)-ground.elevation(e,n)
  assert(e>1&&e<12&&n>32&&n<49)
  rootError=Math.max(rootError,Math.abs(off));high=Math.max(high,r.getW(i));roots++
 }
})
const road=require(source+'/web/iceland/walks.json')
const route=[],trail=[]
for(const [id,steps] of Object.entries(road.splices)){
 for(const [x,z] of steps[3]){
  if(x< -10||x>28||z<7||z>52)continue
  route.push(x,z,H(x,z))
 }
}
for(let n=15;n<29;n+=.125)for(let e=0;e<14;e+=.125)trail.push(H(e,n))
const stay=[]
for(let n=611;n<664;n+=.25)for(let e=-118;e< -49;e+=.25)stay.push(H(e,n))
const raw=[],terrain=[],green=get('溪畔草丛')
for(let n=30;n<=53;n+=.5)for(let e=-1;e<=13;e+=.5){
 terrain.push(ground.elevation(e,n))
 raw.push(ground.scatterHeight(e,n))
}
const report={
 glass:{panes:glass.attributes.position.count/4,position:hash(glass.attributes.position.array),local:hash(glass.attributes.local.array)},
 homes:{footprintSamples:stay.length,clearance:hash(new Float32Array(stay)),faces:walls.index.count/3},
 trees:{treeCount,crown,clearance,tip,unprotected,lowPass,plots:hash(new Float32Array(others))},
 grassyRise:{roots,arms,high,rootError,mesh:hash(new Float32Array(terrain))},
 path:{centre:hash(new Float32Array(route)),rims:hash(new Float32Array(trail)),rimsTested:trail.length,centreSamples:route.length/3},
 seed:{grassFaces:green.index.count/3,tint:hash(green.attributes.tint.array),ground:hash(new Float32Array(raw))}
}
console.log(JSON.stringify(report,null,1))
if(out)fs.writeFileSync(out,JSON.stringify(report,null,1)+'\n')
assert(crown>0 && !unprotected)
assert(patch && rootError<.0001)
assert.equal(roots,1326)
assert(high<.37)
if(process.argv[4]){
 const old=JSON.parse(fs.readFileSync(process.argv[4]))
 assert.deepEqual(report.glass,old.glass)
 assert.deepEqual(report.seed,old.seed)
 assert.deepEqual(report.path,old.path)
 assert.equal(report.homes.clearance,old.homes.clearance)
 assert.equal(report.trees.plots,old.trees.plots)
}
