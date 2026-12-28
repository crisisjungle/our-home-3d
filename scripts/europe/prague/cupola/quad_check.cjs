// Use --survey <external path>/quad first to export the 75652 IPR faces.
// Without arguments check both the painter and the flight height index.
const T=require('three')
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../../../..')
const data=path.join(root,'web/europe/prague')
const {outputFiles:[compiled]}=buildSync({stdin:{resolveDir:data,contents:`
  export {decode,survey} from './survey.js'
  export {cupola} from './cupola/index.js'
  export {relief} from '../fabric/relief.js'
  export {ridgeCaps} from '../fabric/ridges.js'
  export {quadRoof} from './cupola/quad.js'
`},platform:'node',target:'es2022',format:'cjs',bundle:true,write:false,
  external:['three'],loader:{'.webp':'empty','.bin':'binary'}})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,require)
const {decode,survey,cupola,relief,ridgeCaps,quadRoof}=mod.exports
const {meshes,header}=decode(fs.readFileSync(path.join(data,'data/city.bin')))
meshes.surveyRelief=relief(header)
meshes.clayRidge=ridgeCaps(meshes.roofs,header)
const owner=header.features.findIndex(f=>f[0]==='75652')
assert(owner>=0)
const faces={},old=new Map()
for(const [key,m] of Object.entries(meshes)){
  if(!m.owners)continue
  const f=[]
  for(let i=0;i<m.owners.length;i++){
    if(m.owners[i]!==owner)continue
    f.push([0,1,2].map(j=>{
      const k=3*m.indices[i*3+j]
      return Array.from(m.position.slice(k,k+3)).map(v=>+v.toFixed(4))
    }))
  }
  if(f.length){
    faces[key]=f
    old.set(key,m.position.slice())
  }
}
if(process.argv[2]==='--survey'){
  const dest=path.resolve(process.argv[3])
  assert(!dest.startsWith(root+path.sep),'Use an external survey directory')
  fs.mkdirSync(dest,{recursive:true})
  fs.writeFileSync(path.join(dest,'ipr.json'),JSON.stringify(faces))
  process.exit(0)
}
const cap=cupola(meshes,header)
const quad=quadRoof(meshes,header)
const {quad:stats}=quad.group.userData
const raw=require('../../../../web/europe/prague/cupola/quad.json')
const q=survey({...meshes,professedRoof:quad.survey,nicholasCrown:cap.survey},header,[],{pavingMask:false})
const {position,indices,owners}=quad.survey
assert.equal(quad.group.children.length,2)
assert.deepEqual(stats.retired,{roofs:70,wall0:0,wall1:0,wall4:0,wall6:6,wall7:75,clayRidge:182,surveyRelief:166})
assert.equal(stats.stacks,23)
assert.equal(stats.dormers,23)
assert(stats.joins>=18)
for(const [key,values] of old){
  const m=meshes[key]
  if(!key.startsWith('wall'))continue
  for(let i=0;i<m.owners.length;i++){
    if(m.owners[i]===owner)continue
    for(let j=i*3;j<i*3+3;j++){
      const k=3*m.indices[j]+1
      assert.equal(m.position[k],values[k],'Moved adjacent eave in '+key)
    }
  }
}
let small=Infinity
const p=new T.Vector3(),a=p.clone(),b=p.clone()
for(let i=0;i<indices.length;i+=3){
  p.fromArray(position,indices[i]*3)
  a.fromArray(position,indices[i+1]*3).sub(p)
  b.fromArray(position,indices[i+2]*3).sub(p)
  small=Math.min(small,a.cross(b).length())
  assert.equal(owners[i/3],owner)
}
for(const m of quad.group.children){
  for(const attribute of Object.values(m.geometry.attributes))assert(attribute.array.every(Number.isFinite))
}
assert(small>1.e-7,'Degenerate triangle')
const near=(a,b,d)=>assert(Math.abs(a-b)<d,[a,b,d].join('/'))
let caps=0,mouths=0,clearance=0,minimum=Infinity
for(const original of [true,false]){
  q.setOriginal(original)
  for(const [x,z,top] of raw.stacks){
    const a=q.lookup(x,z)
    assert.equal(a.id,'75652')
    near(a.y,top,.001)
    near(q.height(x,z),top,.001)
    caps++
  }
  for(const [side,x,z,rise] of raw.dormers){
    const a=q.lookup(x,z)
    assert.equal(a.id,'75652')
    const cross=side.toLowerCase()==='n'
    const port=d=>q.lookup(x+(cross?d:0),z+(cross?0:d))
    const left=port(-1.66),right=port(1.66)
    // The 2023 maximum is measured above the tilted base. The
    // adjoining courses are less than a tenth of a metre off level.
    const difference=a.y-(left.y+right.y)/2
    near(difference,rise,.21)
    near(q.height(x,z),a.y,.001)
    mouths++
  }
  let low=Infinity,points=0
  for(const [x0,x1,z0,z1] of [[-626.55,-609.18,-182.68,-180.11],[-578.06,-559.62,-182.93,-180.18]]){
    for(let i=0;i<=228;i++){
      const x=x0+(x1-x0)*i/228
      for(let j=0;j<=67;j++){
        const z=z0+(z1-z0)*j/67,{y}=q.lookup(x,z)
        assert(y>=39.3,'Roof leak at '+[x,z,y])
        low=Math.min(low,y)
        points++
      }
    }
  }
  minimum=Math.min(minimum,low)
  clearance+=points
  const ridge=require('./ridge.json')
  for(const {key,eye:[x,y,z]} of ridge)assert(y>q.height(x,z)+1.25,key)
}
console.log(JSON.stringify({...stats,caps,mouths,clearance,minimum,small}))
